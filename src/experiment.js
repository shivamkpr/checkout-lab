// The shop's first two one-tap tests, as the carts left at each step.
// A cart enters once and can try to pay once.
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

// How many carts got no further than each step.
export const stopped = ({ eligible, visible, attempts, orders }) =>
  [eligible - visible, visible - attempts, attempts - orders];

const pool = (rows, arm) => Object.fromEntries(stages.map(key =>
  [key, rows.reduce((total, row) => total + (row.arm === arm ? row[key] : 0), 0)]));

export function comparison(rows, device = 'All') {
  const some = device === 'All' ? rows : rows.filter(row => row.device === device);
  const control = pool(some, 'Control');
  const variant = pool(some, 'Variant');
  function difference(numerator, denominator) {
    const a = 100 * control[numerator] / control[denominator];
    const b = 100 * variant[numerator] / variant[denominator];
    return { a, b, delta: b - a };
  }
  return {
    control, variant,
    conversion: difference('orders', 'eligible'),
    approval: difference('orders', 'attempts'),
    visibility: difference('visible', 'eligible'),
  };
}

export function csv() {
  const columns = ['device', 'arm', ...stages];
  const lines = ['test,' + columns.join(',')];
  for (const test of tests) {
    for (const row of test.rows) lines.push([test.name, ...columns.map(k => row[k])].join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
