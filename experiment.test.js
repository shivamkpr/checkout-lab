import test from 'node:test';
import assert from 'node:assert/strict';
import { comparison, csv, evaluate, outcomes, stages, tests } from './src/experiment.js';
import { choices, note } from './src/first-test/display.js';

const launch = tests[0].rows;
const repaired = tests[1].rows;
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-5, actual + ' != ' + expected);

test('approval omits every cart that never reached Pay', () => {
  const { all, segments, advance } = evaluate(launch);
  const [mobile, desktop] = segments;
  assert.deepEqual(outcomes(mobile.variant), [3600, 1800, 480, 9120]);
  assert.equal(mobile.orderGap, -2280);
  assert.equal(desktop.orderGap, 380);
  assert.equal(all.orderGap, -1900);
  close(all.approval.delta, 0);
  close(all.conversion.delta, -7.6);
  close(all.conversion.low, -8.368744);
  assert.equal(advance, false);
});

test('compare the repair against its own control, not launch cohorts', () => {
  const { all, advance } = evaluate(repaired);
  assert.equal(all.control.orders, 19285);
  assert.equal(all.variant.orders, 20330);
  close(all.conversion.delta, 4.18);
  close(all.conversion.low, 3.469790);
  close(all.conversion.high, 4.890210);
  assert.equal(advance, true);
  assert.equal(comparison(repaired, 'Desktop').orderGap, 380);
});

test('positive aggregate lift cannot overrule a hidden mobile regression', () => {
  const rows = repaired.map(row => row.device === 'Mobile' && row.arm === 'Variant'
    ? { ...row, visible: 13700, attempts: 11800, orders: 11210 } : row);
  const result = evaluate(rows);
  assert.ok(result.all.conversion.delta > 1);
  assert.ok(result.segments[0].conversion.delta < 0);
  assert.equal(result.safe, false);
  assert.equal(result.advance, false);

  const largerDesktopGain = rows.map(row => row.device === 'Desktop' && row.arm === 'Variant'
    ? { ...row, attempts: 9500, orders: 9025 } : row);
  const masked = evaluate(largerDesktopGain);
  assert.equal(masked.primaryPass, true);
  assert.equal(masked.guardrails[0].visibleOK, false);
  assert.equal(masked.advance, false);
});

test('a point estimate that clears the target is not enough on its own', () => {
  const rows = repaired.map(row => row.arm === 'Variant' && row.device === 'Mobile'
    ? { ...row, attempts: 11800, orders: 11210 } : row);
  const result = evaluate(rows);
  assert.ok(result.all.conversion.delta > 1);
  assert.ok(result.all.conversion.low < 1);
  assert.equal(result.safe, true);
  assert.equal(result.advance, false);
});

test('the visibility tolerance is inclusive; even one additional hidden cart matters', () => {
  const rows = repaired.map(row => row.device === 'Desktop' && row.arm === 'Variant'
    ? { ...row, visible: 9920 } : { ...row });
  assert.equal(evaluate(rows).advance, true);
  rows.find(row => row.device === 'Desktop' && row.arm === 'Variant').visible--;
  assert.equal(evaluate(rows).advance, false);
});

test('no attempts means unknown approval and a blocked rollout, not 0% or 100%', () => {
  const rows = repaired.map(row => {
    if (row.device === 'Mobile') return { ...row, attempts: 0, orders: 0 };
    return row.arm === 'Variant' ? { ...row, attempts: 9500, orders: 9025 } : row;
  });
  const result = evaluate(rows);
  assert.equal(result.guardrails[0].approval, null);
  assert.equal(result.primaryPass, true);
  assert.equal(result.advance, false);
  const empty = rows.map(row => ({ ...row, eligible: 0, visible: 0, attempts: 0, orders: 0 }));
  assert.equal(evaluate(empty).all.conversion, null);
  assert.equal(evaluate(empty).advance, false);
});

test('an approval regression blocks expansion even if completion and visibility pass', () => {
  const rows = repaired.map(row => row.device === 'Desktop' && row.arm === 'Variant'
    ? { ...row, attempts: 9200 } : row);
  const result = evaluate(rows);
  assert.equal(result.primaryPass, true);
  assert.equal(result.guardrails[1].visibleOK, true);
  assert.equal(result.guardrails[1].approvalOK, false);
  assert.equal(result.advance, false);
});

test('invalid, incomplete, duplicated or unbalanced segments are rejected', () => {
  for (const bad of [{ attempts: -1 }, { orders: 12001 }, { visible: 1.5 }, { device: 'Other' }]) {
    assert.throws(() => evaluate([{ ...launch[0], ...bad }, ...launch.slice(1)]), /Invalid/);
  }
  assert.throws(() => evaluate(launch.slice(1)), /Missing arm/);
  assert.throws(() => evaluate([...launch, launch[0]]), /Duplicate/);
  assert.throws(() => evaluate([{ ...launch[0], eligible: 15500 }, ...launch.slice(1)]), /equal arm/);
});

test('export preserves the raw counts and distinguishes a choice from the rule', () => {
  const [, ...records] = csv().trim().split(/\r?\n/);
  assert.equal(records.length, 8);
  for (const line of records) {
    const [testName, device, arm, ...counts] = line.split(',');
    const row = tests.find(t => t.name === testName).rows.find(r => r.device === device && r.arm === arm);
    assert.deepEqual(counts.map(Number), stages.map(key => row[key]));
  }
  const memo = note(tests[0], evaluate(launch), choices[2]);
  assert.match(memo, /Your call: Expand gradually/);
  assert.match(memo, /Rule: Pause/);
  assert.match(memo, /1,900 fewer orders/);
});
