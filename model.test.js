import test from 'node:test';
import assert from 'node:assert/strict';
import { choices, draw, facts, happened, judge, random, weigh } from './src/engine.js';
import { alphabet } from './src/link.js';
import { flagship, makeStore } from './src/stores.js';

const next = random(1);
const ids = Array.from({ length: 90 }, () =>
  Array.from({ length: 5 }, () => alphabet[Math.floor(32 * next())]).join(''));
const shops = ids.map(makeStore);
const mean = list => list.reduce((sum, value) => sum + value, 0) / list.length;
const close = (actual, expected, room) =>
  assert.ok(Math.abs(actual - expected) <= room, `${actual} is not within ${room} of ${expected}`);

test('the win is gone at exactly the return rate the page says it can afford', () => {
  const { afford, lift } = facts(flagship);
  const ship = returns => happened({ ...flagship, truth: { ...flagship.truth, lift, returns } }).ship;
  close(ship(afford), 0, 1);
  assert.ok(ship(afford - 0.005) > 5000);
  assert.ok(ship(afford + 0.005) < -5000);
});

test('the lines on the chart end where the totals say they do', () => {
  for (const store of [flagship, ...shops.slice(0, 20)]) {
    const actual = happened(store);
    for (const choice of choices) close(actual.paths[choice].at(-1), actual[choice], 0.01);
  }
});

test('a bad launch looks good at first, because returns arrive late', () => {
  const { ship } = happened(flagship).paths;
  assert.ok(ship[7] > 0);
  assert.ok(ship.at(-1) < -100000);
  assert.ok(ship.at(-1) < ship[90], 'returns keep landing after the last order that counts');
});

test('played out thousands of times, each call earns what the page said it was worth', () => {
  const next = random(5);
  const worth = weigh(flagship);
  const runs = Array.from({ length: 4000 }, () => happened({ ...flagship, truth: draw(flagship, next) }));
  for (const choice of choices) {
    const results = runs.map(run => run[choice]);
    const average = mean(results);
    const error = Math.sqrt(mean(results.map(value => (value - average) ** 2)) / results.length);
    close(average, worth[choice].value, 4 * error);
    close(mean(results.map(value => value > 0)), worth[choice].odds, 0.03);
  }
});

test('the call is judged on what was known that day, whatever happened next', () => {
  const worth = weigh(flagship);
  const unlucky = judge(worth, { hold: -50000 }, 'hold');
  assert.deepEqual([unlucky.call, unlucky.fortune], ['best', 'bad']);
  const lucky = judge(worth, { ship: 200000 }, 'ship');
  assert.deepEqual([lucky.call, lucky.fortune], ['losing', 'good']);
});

test('a link opens the same shop for everyone', () => {
  for (const id of ids.slice(0, 5)) assert.deepEqual(makeStore(id), makeStore(id));
  assert.notDeepEqual(shops[0].money, shops[1].money);
});

test('no fixed habit beats reading the evidence', () => {
  const worths = shops.map(store => weigh(store, 1024));
  for (const choice of choices) {
    const share = mean(worths.map(worth => worth.best === choice));
    assert.ok(share > 0.2 && share < 0.47, `${choice} is best ${share} of the time`);
  }
  const reading = mean(worths.map(worth => worth[worth.best].value));
  const habits = choices.map(choice => mean(worths.map(worth => worth[choice].value)));
  assert.ok(reading > 1.25 * Math.max(...habits), `${reading} against ${habits}`);
});
