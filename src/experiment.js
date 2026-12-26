// Counts at successive milestones. Each eligible cart enters once and can attempt payment once.
export const stages = ['eligible', 'visible', 'attempts', 'orders'];
export const devices = ['Mobile', 'Desktop'];
export const tests = [
  {
    name: 'One-tap checkout',
    rows: [
      { device: 'Mobile',  arm: 'Control', eligible: 15000, visible: 14940, attempts: 12000, orders: 11400 },
      { device: 'Mobile',  arm: 'Variant', eligible: 15000, visible: 11400, attempts: 9600,  orders: 9120 },
      { device: 'Desktop', arm: 'Control', eligible: 10000, visible: 9960,  attempts: 8400,  orders: 7980 },
      { device: 'Desktop', arm: 'Variant', eligible: 10000, visible: 9960,  attempts: 8800,  orders: 8360 },
    ],
  },
  {
    name: 'After the repair',
    rows: [
      { device: 'Mobile',  arm: 'Control', eligible: 15000, visible: 14955, attempts: 11920, orders: 11324 },
      { device: 'Mobile',  arm: 'Variant', eligible: 15000, visible: 14955, attempts: 12620, orders: 11989 },
      { device: 'Desktop', arm: 'Control', eligible: 10000, visible: 9970,  attempts: 8380,  orders: 7961 },
      { device: 'Desktop', arm: 'Variant', eligible: 10000, visible: 9970,  attempts: 8780,  orders: 8341 },
    ],
  },
];

export const policy = { minBenefit: 1, maxVisibilityDrop: 0.5, maxApprovalDrop: 1 };
export const reasons = ['No Pay button', 'No attempt', 'Payment declined', 'Order placed'];

export function outcomes({ eligible, visible, attempts, orders }) {
  return [eligible - visible, visible - attempts, attempts - orders, orders];
}

function pool(rows, arm) {
  const subset = rows.filter(row => row.arm === arm);
  if (!subset.length) throw new Error('Missing arm: ' + arm);
  return Object.fromEntries(stages.map(key => [
    key, subset.reduce((total, row) => total + row[key], 0),
  ]));
}

export function comparison(rows, device = 'All') {
  const subset = device === 'All' ? rows : rows.filter(row => row.device === device);
  const control = pool(subset, 'Control');
  const variant = pool(subset, 'Variant');

  function difference(numerator, denominator) {
    if (!control[denominator] || !variant[denominator]) return null;
    const a = control[numerator] / control[denominator];
    const b = variant[numerator] / variant[denominator];
    const delta = (b - a) * 100;
    const se = Math.sqrt(a * (1 - a) / control[denominator] + b * (1 - b) / variant[denominator]);
    const margin = 1.96 * se * 100;
    return { a: a * 100, b: b * 100, delta, low: delta - margin, high: delta + margin };
  }

  return {
    control, variant,
    conversion: difference('orders', 'eligible'),
    approval: difference('orders', 'attempts'),
    visibility: difference('visible', 'eligible'),
    orderGap: variant.orders - control.orders,
  };
}

// Avoid rejecting an exact boundary (e.g. 99.5% - 100%) due to binary rounding.
const meets = (value, floor) => value >= floor - 1e-10;

// Never rescore a release on a filtered slice. Each device must pass independently.
export function evaluate(rows) {
  const seen = new Set();
  for (const row of rows) {
    if (!devices.includes(row.device) || !['Control', 'Variant'].includes(row.arm)
        || stages.some((key, i) => !Number.isSafeInteger(row[key]) || row[key] < 0
          || (i > 0 && row[key] > row[stages[i - 1]]))) {
      throw new Error('Invalid cart counts or segment');
    }
    const key = row.device + ':' + row.arm;
    if (seen.has(key)) throw new Error('Duplicate segment: ' + key);
    seen.add(key);
  }
  const all = comparison(rows);
  const segments = devices.map(device => ({ device, ...comparison(rows, device) }));
  if (segments.some(s => s.control.eligible !== s.variant.eligible)) {
    throw new Error('This case requires equal arm sizes within each device');
  }
  const primaryPass = all.conversion !== null && meets(all.conversion.low, policy.minBenefit);
  const guardrails = segments.map(({ device, visibility, approval }) => ({
    device, visibility, approval,
    visibleOK: visibility !== null && meets(visibility.delta, -policy.maxVisibilityDrop),
    approvalOK: approval !== null && meets(approval.delta, -policy.maxApprovalDrop),
  }));
  const safe = guardrails.every(x => x.visibleOK && x.approvalOK);
  return { all, segments, guardrails, primaryPass, safe, advance: primaryPass && safe };
}

export function csv() {
  const columns = ['device', 'arm', ...stages];
  const lines = ['test,' + columns.join(',')];
  for (const test of tests) {
    for (const row of test.rows) lines.push([test.name, ...columns.map(k => row[k])].join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
