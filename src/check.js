// What a finished test can afford. For real numbers, typed in by whoever ran it.
// Plain functions, and nothing here touches the network.
import { below } from './engine.js';

export const example = {
  name: '', a: { people: 25000, orders: 19285 }, b: { people: 25000, orders: 20330 },
  uneven: false, kind: 'return', usual: 8, earn: 6.39, cost: 18.61, currency: '$', days: 14, weeks: 4,
};

export const isExample = test => pack({ ...test, name: '' }) === pack(example);

// What can undo an order after it's counted.
export const kinds = {
  return: { one: 'return', many: 'returns' },
  refund: { one: 'refund', many: 'refunds' },
  cancellation: { one: 'cancellation', many: 'cancellations' },
  chargeback: { one: 'chargeback', many: 'chargebacks' },
  refused: { one: 'refused parcel', many: 'refused parcels' },
};
export const currencies = ['$', '€', '£', '₹'];

// The first thing wrong with each field, in words.
export function mistakes({ a, b, usual, earn, cost, days, weeks }) {
  const found = {};
  const whole = value => Number.isInteger(value) && value >= 0;
  for (const [key, arm] of Object.entries({ a, b })) {
    if (!whole(arm.people) || arm.people < 100) found[key + '.people'] = 'Enter a whole number, 100 or more.';
    if (!whole(arm.orders)) found[key + '.orders'] = 'Enter a whole number.';
    else if (whole(arm.people) && arm.orders > arm.people) found[key + '.orders'] = 'There can’t be more orders than people.';
    else if (whole(arm.people) && arm.orders < 10) found[key + '.orders'] = 'Too few orders to say anything. You need at least 10.';
  }
  if (!(usual >= 0 && usual < 100)) found.usual = 'Enter a percentage from 0 to 99.';
  if (!(earn > 0)) found.earn = 'Enter what an order earns after its costs.';
  if (!(cost >= 0)) found.cost = 'Enter 0 or more.';
  if (!(whole(days) && days >= 1 && days <= 365)) found.days = 'Enter 1 to 365 days.';
  if (!(weeks > 0 && weeks <= 52)) found.weeks = 'Enter 1 to 52 weeks.';
  return found;
}

export function review(test) {
  const { a, b, earn, cost, days } = test;
  const usual = test.usual / 100;
  const people = a.people + b.people;
  const z = (b.people - a.people) / Math.sqrt(people);
  const chance = 2 * below(-Math.abs(z));
  const split = { chance, off: !test.uneven && chance < 0.001 };
  const rate = { a: a.orders / a.people, b: b.orders / b.people };
  const lift = rate.b - rate.a;
  const error = Math.sqrt(rate.a * (1 - rate.a) / a.people + rate.b * (1 - rate.b) / b.people);
  const swing = earn + cost;
  const perOrder = back => earn - swing * back;
  const base = rate.a * perOrder(usual);
  // The share of orders that can come undone before the new version earns no more than the old one.
  const limit = gain => rate.a + gain > 0 ? (earn - base / (rate.a + gain)) / swing : 0;
  const month = people / days * 30;
  const [low, high] = [lift - 1.96 * error, lift + 1.96 * error];
  const profit = (back, gain = lift) => month * ((rate.a + gain) * perOrder(back) - base);
  return {
    split,
    rate, lift, low, high, swing, usual, month, profit, perOrder: perOrder(usual),
    limit: limit(lift), limits: [limit(low), limit(high)],
    fullWeeks: days % 7 === 0,
    state: split.off ? 'split' : perOrder(usual) <= 0 ? 'unprofitable' : lift <= 0 ? 'lost' : low <= 0 ? 'unclear' : 'won',
  };
}

// The first weekday by which the last orders in the test have had their chance to come undone.
export function lookAgain(weeks, from = new Date()) {
  const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + Math.round(7 * weeks));
  while ([0, 6].includes(day.getDay())) day.setDate(day.getDate() + 1);
  return day;
}

/* ---------- Did it go the way you said? ---------- */

// A forecast below 50% is a bet on the other side, so 30% sure it holds is 70% sure it won't.
export function scored(call) {
  const held = call.result.back / 100 <= review(call.test).limit + 1e-9;
  const said = call.sure / 100;
  return { held, right: said >= 0.5 ? held : !held, sure: Math.max(said, 1 - said) };
}

export function calibration(calls) {
  const done = calls.filter(call => call.result && !isExample(call.test)).map(scored);
  if (!done.length) return null;
  const right = done.filter(call => call.right).length;
  const said = done.reduce((sum, call) => sum + call.sure, 0) / done.length;
  const spread = Math.sqrt(done.reduce((sum, { sure }) => sum + sure * (1 - sure), 0));
  const gap = right - said * done.length;
  return {
    done: done.length, right, said, share: right / done.length,
    // Only call it a pattern once there's enough to go on, and luck wouldn't explain it.
    pattern: done.length < 20 ? 'early' : gap < -1.645 * spread ? 'over' : gap > 1.645 * spread ? 'under' : 'fits',
  };
}

/* ---------- Links that carry a test ---------- */

// Everything sits after the # in the address, which browsers never send to a server.
const order = Object.keys(kinds);

export function pack({ name, a, b, uneven, kind, usual, earn, cost, currency, days, weeks }) {
  return [a.people, a.orders, b.people, b.orders, usual, earn, cost, days, weeks,
    order.indexOf(kind), currencies.indexOf(currency), Number(uneven)].join('-') + (name ? '-' + encodeURIComponent(name).replaceAll('-', '%2D') : '');
}

export function unpack(text = '') {
  const [aPeople, aOrders, bPeople, bOrders, usual, earn, cost, days, weeks, kind, currency, uneven, name = ''] = text.split('-');
  const test = {
    name: '', a: { people: Number(aPeople), orders: Number(aOrders) }, b: { people: Number(bPeople), orders: Number(bOrders) },
    uneven: uneven === '1', kind: order[kind], usual: Number(usual), earn: Number(earn), cost: Number(cost),
    currency: currencies[currency], days: Number(days), weeks: Number(weeks),
  };
  try { test.name = decodeURIComponent(name).slice(0, 80); } catch { /* A clipped link loses its name, not its numbers. */ }
  if (!test.kind || !test.currency || Object.keys(mistakes(test)).length) return null;
  return test;
}