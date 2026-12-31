import assert from 'node:assert/strict';
import test from 'node:test';
import { example } from './src/check.js';
import { keep } from './src/saved.js';
import { begin, finished, named, soFar, stop, summary, used, visits } from './src/visits.js';

// The clocks go forward on 14 March 2027 in New York, in the middle of the count below.
process.env.TZ = 'America/New_York';
const kept = new Map();
globalThis.localStorage = { getItem: key => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: key => kept.delete(key) };
const at = (day, time = '12:00') => new Date(`2027-03-${day}T${time}`);

test('a tester’s count covers the two weeks after the first day, and nothing else', () => {
  used(at('10'));
  finished('one-tap', at('10'));
  assert.equal(visits(at('10')), null, 'nothing is counted until they say yes');

  begin('Priya', at('10', '23:50'));
  used(at('10', '23:55'));
  assert.deepEqual(visits(at('10', '23:59')).days, [], 'the first day isn’t coming back');
  for (const [day, time] of [['11', '00:05'], ['11', '22:00'], ['15', '00:30'], ['24', '23:59'], ['25', '00:01'], ['30', '12:00']]) used(at(day, time));
  assert.deepEqual(visits(at('30')).days, [1, 5, 14]);
  assert.deepEqual([visits(at('24', '23:59')).over, visits(at('25', '00:01')).over, visits(at('11')).ready], [false, true, '2027-03-25']);
  used(at('02'));
  assert.equal(visits(at('24')).days.length, 3, 'a clock set back adds nothing');

  finished('cod', at('12'));
  finished('cod', at('13'));
  finished('wait', at('26'));
  assert.deepEqual(visits(at('24')).cases, ['cod']);

  const call = (id, made, part) => keep({ id, made, due: '2027-05-01', test: { ...example, ...part }, choice: 'hold', sure: 70, why: '' });
  call('before1', '2027-03-09', { days: 9 });
  call('example', '2027-03-12', {});
  call('mine1', '2027-03-12', { days: 21, name: 'Guest checkout' });
  call('mine2', '2027-03-13', { days: 21, name: 'Guest checkout, again' });
  call('mine3', '2027-03-24', { days: 28 });
  call('after1', '2027-03-25', { days: 35 });
  assert.equal(visits(at('25')).tests, 2);

  assert.equal(summary(visits(at('25')), 1),
    'Two-week count from Priya: came back on 3 days, finished 1 case, checked 2 tests and brought one person who finished a case.');
  stop();
  assert.equal(visits(at('25')), null);
  assert.ok(!kept.has('ship-or-hold.visits'), 'deleting it leaves nothing behind');
});

test('a count with nothing in it still reads as an answer', () => {
  const none = { name: '', days: [], cases: [], tests: 0 };
  assert.equal(summary(none, 0), 'Two-week count from someone: didn’t come back after the first day, finished no cases, checked no tests and brought nobody else.');
  assert.equal(soFar(none), 'So far you’ve finished no cases and checked no tests.');
});

test('a name survives the ways a chat app can change a link', () => {
  assert.equal(named('Priya%20S'), 'Priya S');
  assert.equal(named('Zo%C3%AB'), 'Zoë');
  assert.equal(named('O’Brien'), 'O’Brien');
  assert.equal(named('%E0%A4%A'), 'E0 A4 A');
  assert.equal(named('%3Cb%3Ehi'), 'b hi');
  assert.equal(named(), '');
});
