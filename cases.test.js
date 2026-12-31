import test from 'node:test';
import assert from 'node:assert/strict';
import { list, nextCase, openStore } from './src/cases.js';
import { choices } from './src/engine.js';
import { comparison, csv, stages, tests } from './src/experiment.js';
import { read } from './src/link.js';
import { study } from './src/study.js';

const cases = Object.fromEntries(list.map(({ id }) => [id, openStore(id)]));
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

test('no habit wins: each call is the best one in two of the six cases', () => {
  const best = Object.values(cases).map(store => study(store).worth.best);
  assert.deepEqual(best, ['hold', 'change', 'ship', 'change', 'ship', 'hold']);
});

test('one case has a good call that loses, so results don’t stand in for judgment', () => {
  const { worth, actual } = study(cases.cod);
  assert.ok(worth.ship.value > 0 && actual.ship < 0);
});

test('the cash case breaks even where its own figures say it does', () => {
  const [orders, money] = cases.cod.sheets.map(({ rows }) => rows);
  const figure = (row, version) => Number(row[version].replace(/[₹%]/g, ''));
  const moved = figure(orders[1], 'old') - figure(orders[1], 'tap');
  const cash = figure(orders[0], 'tap') - figure(orders[1], 'tap');
  const refusedOnline = figure(money[0], 'old') / 100;
  const paid = (1 - refusedOnline) * figure(money[1], 'old') - refusedOnline * figure(money[2], 'old');
  const limit = (figure(money[1], 'tap') - moved * paid / cash) / (figure(money[1], 'tap') + figure(money[2], 'tap'));
  assert.match(cases.cod.outcome.ship, new RegExp(`over about ${Math.round(100 * limit)}% loses money`));
});

test('what happened is one of the futures the case said were possible', () => {
  for (const store of Object.values(cases).filter(store => store.settle)) {
    const { worth, actual } = study(store);
    for (const choice of choices) {
      const reach = 1.5 * (worth[choice].high - worth[choice].low) + 1;
      assert.ok(Math.abs(actual[choice] - worth[choice].value) <= reach, `${store.id} ${choice}`);
    }
  }
});

test('every case opens from its own link, and shows the record on its card', () => {
  for (const { id, record } of list) {
    assert.equal(read('#' + id).id, id);
    assert.equal(openStore(id).id, id);
    assert.equal(openStore(id).record, record);
  }
});

test('the next case is always one you haven’t played', () => {
  assert.equal(nextCase('one-tap', ['one-tap']).id, 'orders');
  assert.equal(nextCase('analyst', ['analyst', 'one-tap']).id, 'orders');
  assert.equal(nextCase('orders', list.map(({ id }) => id)), undefined);
});

test('the first test lost orders without the bank turning anyone down', () => {
  const [first, second] = tests.map(({ rows }) => comparison(rows));
  assert.equal(first.control.orders - first.variant.orders, 1900);
  close(first.approval.delta, 0);
  close(first.conversion.delta, -7.6);
  close(second.conversion.delta, 4.18);
  close(comparison(tests[0].rows, 'Desktop').visibility.delta, 0);
  for (const row of tests.flatMap(({ rows }) => rows)) {
    const counts = stages.map(key => row[key]);
    assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
  }
});

test('the download holds the same counts as the page', () => {
  const [, ...records] = csv().trim().split(/\r?\n/);
  assert.equal(records.length, 8);
  for (const line of records) {
    const [name, device, arm, ...counts] = line.split(',');
    const row = tests.find(test => test.name === name).rows.find(row => row.device === device && row.arm === arm);
    assert.deepEqual(counts.map(Number), stages.map(key => row[key]));
  }
});
