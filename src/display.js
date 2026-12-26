import { policy } from './experiment.js';

const numbers = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const count = value => numbers.format(value);
export const pct = value => count(value) + '%';
export const pp = value => (value > 0 ? '+' : '') + count(value) + ' pp';
export const interval = ({ low, high }) => count(low) + ' to ' + count(high) + ' pp';
export const gap = value => value === 0
  ? 'The same number of orders'
  : count(Math.abs(value)) + (value < 0 ? ' fewer orders' : ' more orders');

export const choices = ['Hold', 'Fix & retest', 'Expand gradually'];

export function consequence(result, choice) {
  if (result.advance) {
    if (choice === 'Hold') return 'Keeping the old flow avoids new risks, but the new test cleared every check. Name a specific risk before delaying the rollout.';
    if (choice === 'Fix & retest') return 'Both devices cleared the checks. A third test needs a new question, such as whether people order by mistake.';
    return 'Start with a small share of traffic. Check duplicate orders and refunds before expanding further.';
  }
  if (choice === 'Hold') return 'Holding protects mobile shoppers. Before restarting, reproduce the missing button and test a fallback.';
  if (choice === 'Fix & retest') return 'Keep the old checkout live. Give shoppers a standard Pay button if one-tap fails, then compare against a fresh control.';
  return 'More mobile shoppers would be exposed to a checkout with no way to pay. The gain on desktop does not offset that loss.';
}

export const rule = 'Advance only if the lower end of the 95% interval for checkout lift is at least +' +
  policy.minBenefit + ' percentage point. On each device, button visibility can fall by at most ' +
  policy.maxVisibilityDrop + ' points and payment approval by at most ' + policy.maxApprovalDrop + ' point.';

export function note(test, result, choice) {
  const { conversion, approval, orderGap, control } = result.all;
  return [
    '# Checkout Lab: ' + test.name, '',
    'Fictional record store. Synthetic carts only. No estimate of real sales.', '',
    'Your call: ' + choice + '.',
    consequence(result, choice),
    'Rule: ' + (result.advance ? 'Expand gradually.' : 'Pause the rollout.'), '',
    rule, '',
    '## All devices',
    '- ' + gap(orderGap) + ' in the variant with ' + count(control.eligible) + ' eligible carts per arm.',
    '- Orders / eligible carts: ' + pct(conversion.a) + ' to ' + pct(conversion.b) +
      ' (' + pp(conversion.delta) + '; approximate 95% interval ' + interval(conversion) + ').',
    '- Orders / attempted payments: ' + pct(approval.a) + ' to ' + pct(approval.b) + '.', '',
    '## Per-device checks (variant minus control)',
    ...result.segments.map(s => '- ' + s.device + ': button visibility ' + pp(s.visibility.delta) +
      ', approval ' + pp(s.approval.delta) + ', checkout completion ' + pp(s.conversion.delta) + '.'),
    '', '## Next step',
    result.advance
      ? 'Expand in stages. Continue measuring visibility, orders, duplicate charges and refunds. Pause if a guardrail breaks.'
      : 'Keep the current checkout. Verify mobile button rendering, add a fallback, then test again against a fresh control.',
    '', 'Each test uses a new cohort. The comparison is within a test, not between the two variants.',
  ].join('\n');
}

export function saveFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
