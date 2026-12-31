import assert from 'node:assert/strict';
import test from 'node:test';
import { reminder } from './src/calendar.js';
import { calibration, example, kinds, lookAgain, mistakes, pack, review, scored, unpack } from './src/check.js';
import { changeMind, ending, note, pattern, reading, text, worth } from './src/checkwords.js';
import { sealCall, sealResult, unsealCall, unsealResult } from './src/link.js';
import { calls, carry, forget, keep, open, restore } from './src/saved.js';

const change = (test, part) => ({ ...test, ...part });
const call = part => ({ id: 'abcd12', made: '2027-01-04', due: '2027-02-01', test: example, choice: 'hold', sure: 70, why: 'If returns settle at 8.9% or less, ship it.', ...part });

test('the limit is the rate where both versions earn the same', () => {
  for (const [usual, earn, cost] of [[8, 6.39, 18.61], [0, 12, 40], [22, 30, 9], [3, 400, 0]]) {
    const r = review(change(example, { usual, earn, cost }));
    assert.ok(Math.abs(r.profit(r.limit)) < 1e-6 * r.month * earn);
    assert.ok(r.limit > r.usual && r.limits[0] < r.limit && r.limit < r.limits[1]);
    // Work it out again the long way: orders kept, minus what the undone ones cost.
    const month = (orders, back) => orders * (1 - back) * earn - orders * back * cost;
    assert.ok(Math.abs(month(example.b.orders, r.limit) - month(example.a.orders, usual / 100)) < 1e-6 * example.b.orders * earn);
  }
  assert.equal(reading(example).headline, 'This win survives returns up to 8.9%. You’re at 8.0%.');
});

test('each kind of result gets its own answer', () => {
  const state = part => review(change(example, part)).state;
  assert.equal(state({}), 'won');
  assert.equal(state({ b: { people: 25000, orders: 19400 } }), 'unclear');
  assert.equal(state({ b: { people: 25000, orders: 19000 } }), 'lost');
  assert.equal(state({ b: { people: 23800, orders: 19300 } }), 'split');
  assert.equal(state({ usual: 40 }), 'unprofitable');
  // A 1.5-point gap in head count is luck at this size. A 5-point gap isn't.
  assert.equal(review(change(example, { b: { people: 24800, orders: 20000 } })).split.off, false);
  assert.equal(state({ b: { people: 12500, orders: 10165 }, uneven: true }), 'won');
  assert.match(reading(change(example, { days: 10 })).weeks, /10 days/);
  assert.equal(reading(example).weeks, '');
});

test('money is shown in the currency you picked', () => {
  for (const currency of ['$', '€', '£', '₹']) {
    const checked = change(example, { currency });
    const said = JSON.stringify([reading(checked), worth(checked, 0.1), note(call({ test: checked })), ending(call({ test: checked, result: { back: 9, on: '2027-02-01' } }))]);
    assert.deepEqual([...new Set(said.match(/[$€£₹]/g))], [currency]);
  }
});

test('bad numbers are named, not guessed at', () => {
  assert.deepEqual(mistakes(example), {});
  const wrong = part => Object.keys(mistakes(change(example, part)));
  assert.deepEqual(wrong({ a: { people: 100, orders: 200 } }), ['a.orders']);
  assert.deepEqual(wrong({ a: { people: 99.5, orders: NaN } }), ['a.people', 'a.orders']);
  assert.deepEqual(wrong({ usual: 100, earn: 0, cost: -1, days: 0, weeks: 0 }), ['usual', 'earn', 'cost', 'days', 'weeks']);
});

test('a test travels in its link, and a damaged link opens nothing', () => {
  const named = change(example, { name: 'Pay-now button / v2 “50% off”', currency: '₹', kind: 'refused', usual: 12.5, uneven: true });
  assert.deepEqual(unpack(pack(named)), named);
  assert.ok(!pack(named).includes('/'));
  for (const text of ['', 'x', pack(named).slice(0, 20), '1-2-3-4-5-6-7-8-9-9-9-0', pack(change(example, { usual: 400 }))]) assert.equal(unpack(text), null);
  for (const [choice, sure] of [['ship', 5], ['hold', 70], ['change', 95]]) {
    const sealed = sealCall(pack(named), choice, sure);
    assert.match(sealed, /^[a-z0-9]{5}$/);
    assert.deepEqual(unsealCall(pack(named), sealed), { choice, sure });
    assert.equal(unsealCall(pack(example), sealed), null);
  }
  for (const back of [0, 9.6, 100]) assert.equal(unsealResult(pack(named), sealResult(pack(named), back)), back);
  assert.equal(unsealResult(pack(named), undefined), null);
});

test('a forecast is scored on what it said, not on what you did', () => {
  const at = (sure, back) => scored(call({ sure, result: { back, on: '2027-02-01' } }));
  assert.deepEqual(at(70, 8.5), { held: true, right: true, sure: 0.7 });
  assert.deepEqual(at(70, 9.6), { held: false, right: false, sure: 0.7 });
  assert.deepEqual(at(30, 9.6), { held: false, right: true, sure: 0.7 });
  assert.match(ending(call({ result: { back: 9.6, on: '2027-02-01' } })).headline, /didn’t hold.*9\.6%/);
});

test('your confidence is only judged once there’s enough to go on', () => {
  const real = change(example, { days: 28 });
  const run = (right, wrong, sure) => [...Array(right).fill(8.1), ...Array(wrong).fill(12)].map(back => call({ test: real, sure, result: { back, on: '2027-02-01' } }));
  assert.equal(calibration(run(3, 9, 90)).pattern, 'early');
  assert.equal(calibration(run(11, 9, 90)).pattern, 'over');
  assert.equal(calibration(run(18, 2, 90)).pattern, 'fits');
  assert.equal(calibration(run(20, 0, 60)).pattern, 'under');
  assert.equal(pattern([call({ result: { back: 8, on: '2027-02-01' } })]), null, 'the example isn’t a real test');
});

test('the look-again date lands on a weekday', () => {
  for (let day = 1; day <= 7; day++) {
    const due = lookAgain(4, new Date(2027, 0, day));
    assert.ok(![0, 6].includes(due.getDay()));
    assert.ok(Math.round((due - new Date(2027, 0, day)) / 864e5) >= 28);
  }
});

test('the reminder is a valid calendar file, and its link brings the call back', () => {
  const mine = call({ test: change(example, { name: 'Señor’s one-tap test; phase 2, '.repeat(2).trim() }) });
  const link = `https://example.com/#calls/${mine.id}/${carry(mine)}`;
  const file = reminder({ id: mine.id, day: '2027-02-28', title: 'Check the returns: a, b; c', note: 'Line one\nLine two', link }, new Date('2027-01-04T10:00:00Z'));
  assert.ok(file.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  const flat = file.replaceAll('\r\n ', '');
  assert.match(flat, /DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301/);
  assert.match(flat, /SUMMARY:Check the returns: a\\, b\\; c\r\n/);
  assert.match(flat, /CLASS:PRIVATE/);
  assert.deepEqual(open(flat.match(/URL:.*#calls\/abcd12\/(\S+)/)[1]), mine);
  assert.equal(open('nonsense'), null);
});

test('calls survive a full, missing or tampered store', () => {
  assert.deepEqual(calls(), []);
  assert.equal(keep(call({})), false);
  const kept = new Map();
  globalThis.localStorage = { getItem: key => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  keep(call({}));
  keep(call({ id: 'second1' }));
  keep(call({ result: { back: 9.6, on: '2027-02-01' } }));
  assert.deepEqual(calls().map(({ id }) => id), ['abcd12', 'second1']);
  const backup = JSON.stringify(calls());
  forget('second1');
  assert.equal(calls().length, 1);
  assert.equal(restore(JSON.stringify([call({}), call({ id: 'second1' }), { id: 'broken' }])), 2);
  assert.equal(calls().find(({ id }) => id === 'abcd12').result.back, 9.6, 'an old backup can’t erase a result');
  assert.equal(restore('not a backup'), null);
  assert.equal(restore(backup), 2);
  kept.set('ship-or-hold.calls', '{"a":1}');
  assert.deepEqual(calls(), []);
  delete globalThis.localStorage;
});

test('every sentence about a real test reads right', () => {
  const wrong = /undefined|NaN|Infinity|\$-|−−|  | \.|--|null|\[object|[a-z]\.[A-Z]|1 refused parcels|\bpp\b/;
  let read = 0;
  for (const kind of Object.keys(kinds)) for (const currency of ['$', '₹']) for (const usual of [0, 2.5, 8, 60]) for (const orders of [19000, 19285, 19400, 20330, 24000]) {
    const checked = change(example, { kind, currency, usual, days: 10, b: { people: 25000, orders } });
    const { headline, lede, rows, weeks } = reading(checked);
    const lines = [headline, lede, weeks, ...rows.flatMap(row => [row.label, row.note || '', row.how, row.old, row.tap]), worth(checked, 0.1)];
    for (const choice of ['ship', 'hold', 'change']) {
      const made = call({ test: checked, choice, why: changeMind(checked, choice), result: { back: 9, on: '2027-02-01' } });
      const { heading, summary, sections } = note(made);
      const end = ending(made);
      lines.push(heading, summary, ...sections.flatMap(section => section.lines), end.headline, end.lede, end.said, ...end.sums.flat(), text(made).replaceAll('\n', ' ').replaceAll('  ', ' '));
    }
    for (const line of lines) assert.doesNotMatch(line, wrong, line);
    read += lines.length;
  }
  assert.ok(read > 5000);
});