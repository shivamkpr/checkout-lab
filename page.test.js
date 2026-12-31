import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brand, site } from './src/brand.js';
import { list, openStore } from './src/cases.js';
import { choices, judge, random, weigh } from './src/engine.js';
import { about, loose } from './src/format.js';
import { alphabet, levels, read, seal } from './src/link.js';
import { markdown, record } from './src/record.js';
import { flagship, makeStore } from './src/stores.js';
import { study } from './src/study.js';
import { before, calls, captions, colleague, confidence, crate, equation, evidence, lesson, opening, outcome, spread, sum, tally, verdict, whole } from './src/words.js';

const next = random(2);
const ids = Array.from({ length: 80 }, () =>
  Array.from({ length: 5 }, () => alphabet[Math.floor(32 * next())]).join(''));
const shops = [flagship, openStore('wait'), ...ids.map(makeStore)];
const own = ['orders', 'winners', 'cod', 'analyst'].map(openStore);

const words = store => JSON.stringify(store, (key, value) => typeof value === 'number' ? Number.isFinite(value) ? 0 : 'NaN' : value);

const written = store => {
  const { f, worth, actual } = study(store);
  return store.settle ? [words(store), ...store.lesson.sum(worth)] : [
    JSON.stringify(evidence(store, f)), JSON.stringify(captions(store, actual)),
    ...Object.values(lesson(store, f)), ...sum(store, worth, f),
  ];
};

test('every sentence makes sense for any shop and any call', () => {
  const wrong = /undefined|NaN|Infinity|null|\[object|−\$0\b|\$-|\d\.\d{4}|(?<![\d.])1(\.0)? (more|fewer) (orders|returns)|0\.0 (more|fewer)/;
  for (const store of [...shops, ...own]) {
    const { f, worth, actual } = study(store);
    const lines = [
      JSON.stringify(calls(store)), ...written(store).filter(Boolean),
      ...choices.flatMap(choice => [
        opening(store, worth, choice), before(store, worth, choice), outcome(store, f, actual, choice),
        verdict(worth, actual, judge(worth, actual, choice), choice, store.wrong), confidence(worth, choice, 1, store),
        ...choices.map(theirs => colleague(worth, { choice: theirs, sure: 2 }, choice, store)),
        markdown(record(store, choice, 3), 'https://example.com/#' + store.id),
      ]),
    ];
    assert.ok(!lines.at(-1).includes('\u2060'), 'nothing invisible in a copied record');
    for (const line of lines) {
      assert.equal(typeof line, 'string', store.id);
      assert.doesNotMatch(line, wrong, store.id);
    }
  }
});

test('the rounded figures on the page still add up', () => {
  const amount = text => Number(loose(text).replace('−', '-').replace(/[+$₹,]/g, ''));
  const total = parts => parts.reduce((sum, part) => sum + part, 0);
  for (const store of [...shops, ...own]) {
    const { f, worth, actual } = study(store);
    const { sign } = store;
    for (const choice of choices) {
      const { bet, luck, result } = equation(worth, actual, choice, sign);
      assert.equal(amount(bet) + amount(luck), amount(result), `${store.id}: ${bet} + ${luck} = ${result}`);
      assert.deepEqual([bet, result], [about(worth[choice].value, sign), about(actual[choice], sign)]);
    }
    const crates = store.settle ? [store.figure, store.lesson.figure].flatMap(({ crates }) => crates || []).map(({ parts }) => whole(parts))
      : [crate(f.rate.tap, store.truth.returns)];
    for (const parts of crates) assert.equal(total(parts), 100, store.id);
  }
});

test('when Hold and the second test end on the same day, the playback says how both went', () => {
  const store = shops.find(shop => shop.hold === shop.retest.days);
  const { actual } = study(store);
  const both = captions(store, actual).filter(([day]) => day === store.hold);
  assert.equal(both.length, 1);
  assert.match(both[0][1], actual.holdShips ? /Hold ships it/ : /too high for Hold/);
  assert.match(both[0][1], actual.changeShips ? /second test passes/ : /second test fails/);
});

test('a shared link carries the call, scrambled, and survives being mistyped', () => {
  for (const { id } of [...shops, ...own]) {
    for (const choice of choices) {
      for (const sure of levels.keys()) {
        assert.deepEqual(read(`#${id}-${seal(id, choice, sure)}`), { id, theirs: { choice, sure } });
      }
    }
  }
  assert.ok(new Set(shops.map(({ id }) => seal(id, 'ship', 3))).size > 70, 'the same call looks different in each shop');
  assert.deepEqual(read('#one-tap-zzz'), { id: 'one-tap', theirs: null });
  assert.deepEqual(read('#K3M9X'), { id: 'k3m9x', theirs: null });
  for (const hash of ['', '#', '#nonsense', '#k3m9', '#k3m9x-']) assert.equal(read(hash).id, 'one-tap');
});

test('the record says what would change this call, not just any call', () => {
  const plan = choice => record(flagship, choice, 2).sections.find(({ title }) => title === 'What would change this').lines[0];
  assert.match(plan('ship'), /settle above 8\.9%, turn it off/);
  assert.match(plan('hold'), /settle at 8\.9% or less, ship it/);
  assert.match(plan('change'), /settle at 8\.9% or less, it pays without the undo/);
});

test('the tally compares how sure you were with how often you were right', () => {
  const log = [
    { choice: 'ship', sure: 3, best: 'hold' }, { choice: 'hold', sure: 3, best: 'hold' },
    { choice: 'change', sure: 3, best: 'ship' }, { choice: 'ship', sure: 3, best: 'change' },
  ];
  assert.equal(tally(log), '4 calls so far, 1 the best of the three. Always holding would have got 2. ' +
    'You expected to be right 95% of the time, and you were right 25%.');
});

test('the README quotes the model correctly', () => {
  const readme = readFileSync(new URL('./README.md', import.meta.url), 'utf8').replaceAll("'", '’');
  const { f, worth, actual } = study(flagship);
  for (const { id, title, line } of list) {
    const store = openStore(id);
    const { worth, actual } = study(store);
    const best = [title, calls(store)[worth.best].name, about(worth[worth.best].value, store.sign), about(actual[worth.best], store.sign)];
    for (const row of [[`[${title}](${site}#${id})`, line], best]) assert.ok(readme.includes(loose(`| ${row.join(' | ')} |`)), row.join(' | '));
  }
  for (const choice of choices) {
    const row = [calls(flagship)[choice].name, about(worth[choice].value), spread(worth[choice]), about(actual[choice])];
    assert.ok(readme.includes(loose(`| ${row.join(' | ')} |`)), row.join(' | '));
  }
  const { kept, returned } = evidence(flagship, f);
  for (const quote of ['# ' + brand, site, kept.value, returned.value]) assert.ok(readme.includes(quote), quote);

  // "This shop keeps about one more in every 100 carts, and shipping still loses money."
  const { lift, returns } = flagship.truth;
  const kept100 = 100 * ((f.rate.old + lift) * (1 - returns) - f.rate.old * (1 - flagship.usual));
  assert.ok(Math.round(kept100) === 1 && actual.ship < 0);

  // "At 0%, changing it is the best call. Above about 60%, shipping pays on average."
  const faster = sooner => weigh({ ...flagship, sooner });
  assert.equal(faster(0).best, 'change');
  assert.ok(faster(0.55).ship.value < 0 && faster(0.7).ship.value > 0);
});
