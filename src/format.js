const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const minus = '\u2212';

export const count = value => whole.format(value);

// Estimates are rounded so they don't look more exact than they are.
export function rough(value) {
  const step = Math.abs(value) >= 10000 ? 1000 : 100;
  return Math.round(value / step) * step || 0;
}

export function dollars(value, plus = true) {
  const amount = '$' + whole.format(Math.abs(value));
  return value < 0 ? minus + amount : plus && value > 0 ? '+' + amount : amount;
}

export const about = value => dollars(rough(value));
export const size = value => dollars(Math.abs(rough(value)), false);
export const cents = value => '$' + value.toFixed(2);
export const tenth = value => value.toFixed(1).replace('-', minus);
export const percent = (value, digits = 1) =>
  String(Number((100 * value).toFixed(digits))).replace('-', minus) + '%';

// Whole numbers if that's honest for all of them, otherwise one decimal.
export function plain(...values) {
  const honest = values.every(value => Math.abs(value - Math.round(value)) < 0.2 && Math.round(value));
  return values.map(value => honest ? count(value) : tenth(value));
}

// Two rates being compared shouldn't round to the same number.
export function apart(a, b) {
  let digits = 1;
  while (digits < 3 && percent(a, digits) === percent(b, digits)) digits++;
  return [percent(a, digits), percent(b, digits)];
}
