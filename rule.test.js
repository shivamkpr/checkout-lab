import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { faded, results, tests } from './src/asos.js';
import { example, pack } from './src/check.js';
import { bars, looks, readRule, start, trial, usable, wins, write } from './src/rule.js';
import { fadedWords, ruleReading } from './src/rulewords.js';

const rule = part => ({ ...start, ...part });
const readme = readFileSync(new URL('./README.md', import.meta.url), 'utf8');

test('the README quotes the rules correctly', () => {
  for (const cost of [5000, 20000]) {
    const { any, first, wait, best } = trial(rule({ cost }));
    const shares = [any, first, wait, best].map(({ share }) => share < 0 ? 'Loses money' : Math.round(100 * share) + '%');
    const row = `| $${cost.toLocaleString('en-US')} | ${shares.join(' | ')} |`;
    assert.ok(readme.includes(row), row);
  }
  // "turns down three in four of the changes worth shipping" and "keeps 2% in the cheap case"
  const { wait, old } = trial(start);
  assert.ok(Math.abs(wait.missed / (wait.missed + wait.caught) - 0.75) < 0.02 && Math.round(100 * old.share) === 2);
  const { all, passed, back } = faded(95);
  for (const quote of [`${tests} real tests`, `${passed} of ${all}`, `${back} of those`]) assert.ok(readme.includes(quote), quote);
});

test('no other rule beats the best one, whatever the tests and the cost', () => {
  for (const clear of wins) for (const cost of [0, 5000, 20000]) {
    const result = trial(rule({ wins: clear, cost }), 60000);
    for (const name of ['yours', 'any', 'first', 'wait', 'old']) {
      assert.ok(result[name].share <= result.best.share + 0.01, `${name} at ${clear} wins and ${cost}`);
    }
    assert.ok(result.best.share < 1 && result.truth.share === 1);
  }
});

test('the simulated tests clearly win as often as you said', () => {
  for (const clear of wins) assert.ok(Math.abs(trial(rule({ wins: clear })).wait.ships - clear) < 0.5, String(clear));
  const daily = trial(rule({ look: 'daily', wins: 5, cost: 0 }));
  assert.ok(daily.yours.ships > 2 * daily.wait.ships, 'looking every day passes far more changes');
});

test('a rule travels in its link, and a damaged link opens nothing', () => {
  const mine = { ...example, name: '', currency: '₹', b: { people: 25000, orders: 19700 } };
  for (const bar of bars) for (const look of looks) for (const given of [null, mine]) {
    const sent = rule({ bar, look, wins: 25, cost: 0, test: given });
    assert.deepEqual(readRule(...write(sent).split('/').slice(1)), sent);
  }
  for (const text of [undefined, '', '95', '95-once-12', '94-once-12-5000', '95-never-12-5000', '95-once-13-5000', '95-once-12-5e3', '95-once-12--5']) assert.equal(readRule(text), null);
  assert.equal(readRule('95-once-12-5000', 'nonsense'), null);
  assert.equal(readRule('95-once-12-5000', pack({ ...mine, usual: 40 })), null, 'orders that lose money can’t price a rule');
  assert.equal(usable({ ...mine, b: { people: 23000, orders: 19300 } }), false, 'nor can a lopsided test');
});

test('the ASOS results are counted from the data', () => {
  assert.equal(results.length, 381);
  for (const bar of bars.slice(1)) {
    const { all, passed, back, stayed } = faded(bar);
    assert.ok(all === 381 && back + stayed === passed && results.every(([peak, end]) => peak >= Math.abs(end) - 0.002));
  }
  assert.deepEqual([faded(95).passed, faded(95).back], [225, 120]);
});

test('every sentence about a rule reads right', () => {
  const wrong = /undefined|NaN|Infinity|\$-|−−|  | \.|--|null|\[object|\bpp\b|100% of the profit|(?<![\d.])1 (tests|times)/;
  const rupees = { ...example, currency: '₹', b: { people: 25000, orders: 19700 } };
  for (const bar of bars) for (const look of looks) for (const clear of wins) for (const [cost, given] of [[0, null], [5000, null], [900000, null], [40000, rupees]]) {
    const tried = rule({ bar, look, wins: clear, cost, test: given });
    const { name, says, lede, rows, bars: list } = ruleReading(tried, trial(tried, 4000));
    const { headline, lede: found, note } = fadedWords(tried, faded(bar || 95));
    const lines = [name + says.join(''), lede, headline, found, note, ...rows.flatMap(row => [row.label, row.value, row.note || '', row.how]), ...list.flatMap(({ label, text }) => [label, text])];
    for (const line of lines) assert.doesNotMatch(line, wrong, line);
    if (given) assert.ok(!lines.some(line => line.includes('$')), 'your currency, not dollars');
  }
});
