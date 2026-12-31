// Your calls, kept in this browser and nowhere else.
import { mistakes } from './check.js';
import { choices } from './engine.js';
import { known, levels } from './link.js';

const key = 'ship-or-hold.calls';

// Storage can be switched off, full or edited by hand, so never trust it to be there or to be right.
export function store(name, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(name));
    if (value === null) localStorage.removeItem(name);
    else localStorage.setItem(name, JSON.stringify(value));
    return true;
  } catch { return value === undefined ? null : false; }
}

const day = /^\d{4}-\d\d-\d\d$/;
export const sound = call => Boolean(call && /^[a-z0-9]{4,20}$/.test(call.id) && day.test(call.made) && day.test(call.due)
  && choices.includes(call.choice) && call.sure >= 0 && call.sure <= 100 && typeof call.why === 'string'
  && call.test?.a && call.test?.b && call.test.kind && call.test.currency && !Object.keys(mistakes(call.test)).length
  && (!call.result || (call.result.back >= 0 && call.result.back <= 100 && day.test(call.result.on))));

export function calls() {
  const list = store(key);
  return Array.isArray(list) ? list.filter(sound) : [];
}

export function keep(call) {
  const others = calls().filter(({ id }) => id !== call.id);
  return store(key, [call, ...others]);
}

export const forget = id => store(key, calls().filter(call => call.id !== id));

// Put a backup's calls next to the ones already here. The one with a result wins.
export function restore(text) {
  let list;
  try { list = JSON.parse(text); } catch { return null; }
  if (!Array.isArray(list)) return null;
  const merged = new Map(calls().map(call => [call.id, call]));
  const good = list.filter(sound);
  for (const call of good) if (!merged.get(call.id)?.result) merged.set(call.id, call);
  return store(key, [...merged.values()].sort((a, b) => b.made.localeCompare(a.made))) ? good.length : null;
}

/* ---------- The calls made on the invented shops ---------- */

const logKey = 'ship-or-hold.log';
const played = entry => Boolean(entry && known(String(entry.id))
  && choices.includes(entry.choice) && choices.includes(entry.best) && levels[entry.sure]);

export function log() {
  const list = store(logKey);
  return Array.isArray(list) ? list.filter(played) : [];
}
export const keepLog = list => store(logKey, list);

export const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');

/* ---------- One call as text, for the reminder's link ---------- */

export const carry = call => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(call))))
  .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

export function open(text = '') {
  try {
    const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), letter => letter.charCodeAt(0));
    const call = JSON.parse(new TextDecoder().decode(bytes));
    return sound(call) ? call : null;
  } catch { return null; }
}
