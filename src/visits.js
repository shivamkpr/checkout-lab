// A two-week count for people I ask to try this. It starts only if they say yes, stays in their browser,
// and knows nothing about their calls or their numbers. Why I'm asking is in EVIDENCE.md.
import { isExample, pack } from './check.js';
import { iso } from './format.js';
import { calls, store } from './saved.js';

const key = 'ship-or-hold.visits';
export const weeks = 2;
const length = 7 * weeks;

const noon = day => new Date(day + 'T12:00');
const since = (day, now) => Math.round((noon(iso(now)) - noon(day)) / 864e5);
function after(day, days) {
  const date = noon(day);
  date.setDate(date.getDate() + days);
  return iso(date);
}

// The name in the link, whoever typed it and however their chat app escaped it.
export function named(text = '') {
  let name = text;
  try { name = decodeURIComponent(text); } catch { /* A stray % is fine. */ }
  return name.replace(/[^\p{L}\p{M}\p{N}.’'-]+/gu, ' ').trim().slice(0, 30).trim();
}

export function visits(now = new Date()) {
  const kept = store(key);
  if (!kept || typeof kept.name !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(kept.start)
    || !Array.isArray(kept.days) || !Array.isArray(kept.cases)) return null;
  const day = since(kept.start, now);
  const ready = after(kept.start, length + 1);
  const tests = calls().filter(({ made, test }) => made >= kept.start && made < ready && !isExample(test));
  return { ...kept, day, ready, over: day > length, tests: new Set(tests.map(({ test }) => pack({ ...test, name: '' }))).size };
}

export const begin = (name, now = new Date()) => store(key, { name, start: iso(now), days: [], cases: [] });
export const stop = () => store(key, null);

function add(list, item, now) {
  const kept = visits(now);
  if (!kept || kept.over || kept.day < 0 || kept[list].includes(item)) return;
  const { name, start, days, cases } = { ...kept, [list]: [...kept[list], item] };
  store(key, { name, start, days, cases });
}

// Opening the page isn't enough. A day counts once you tap, type or scroll, and the first day doesn't count.
export function used(now = new Date()) {
  const day = visits(now)?.day;
  if (day > 0) add('days', day, now);
}
export const finished = (id, now = new Date()) => add('cases', id, now);

const many = (n, one) => n ? `${n} ${one}${n === 1 ? '' : 's'}` : `no ${one}s`;
export const soFar = ({ days, cases, tests }) => 'So far you’ve ' + (days.length ? `come back on ${many(days.length, 'day')}, ` : '')
  + `finished ${many(cases.length, 'case')} and checked ${many(tests, 'test')}.`;

export const others = ['Nobody', 'One', 'Two', 'Three or more'];
export function summary({ name, days, cases, tests }, brought) {
  return `Two-week count from ${name || 'someone'}: `
    + (days.length ? `came back on ${many(days.length, 'day')}` : 'didn’t come back after the first day')
    + `, finished ${many(cases.length, 'case')}, checked ${many(tests, 'test')} and brought `
    + (brought ? `${others[brought].toLowerCase()} ${brought === 1 ? 'person' : 'people'} who finished a case.` : 'nobody else.');
}
