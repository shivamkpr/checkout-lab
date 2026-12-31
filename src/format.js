const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const minus = '\u2212';

// An invisible joiner stops a line breaking between the sign and the money. Text that leaves the page drops it.
const joiner = '\u2060';
export const loose = text => text.replaceAll(joiner, '');

export const count = value => whole.format(value);

// Estimates are rounded so they don't look more exact than they are.
export function rough(value) {
  const step = Math.abs(value) >= 10000 ? 1000 : 100;
  return Math.round(value / step) * step || 0;
}

export function dollars(value, plus = true, sign = '$') {
  const amount = sign + whole.format(Math.abs(value));
  return value < 0 ? minus + joiner + amount : plus && value > 0 ? '+' + joiner + amount : amount;
}

export const about = (value, sign) => dollars(rough(value), true, sign);
export const size = (value, sign) => dollars(Math.abs(rough(value)), false, sign);
export const cents = (value, sign = '$') => sign + value.toFixed(2);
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

// "Thu 21 Jan 2027", from a date or from "2027-01-21".
export const dated = value => new Intl.DateTimeFormat('en-US',
  { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(typeof value === 'string' ? new Date(value + 'T12:00') : value);
export const iso = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');