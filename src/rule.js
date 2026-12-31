// What a team's ship rule earns, tried on a lot of simulated tests.
// Plain functions with no DOM, so the page and the tests run the same code.
import { below, facts, normal, random } from './engine.js';
import { pack, review, unpack } from './check.js';
import { flagship } from './stores.js';

export const TESTS = 200000;
const LOOKS = 14;

export const bars = [0, 80, 90, 95, 99]; // the confidence a testing tool shows
export const looks = ['once', 'daily'];
export const wins = [5, 12, 25, 36]; // clear wins per 100 tests
export const start = { bar: 95, look: 'once', wins: 12, cost: 5000, test: null };

const reach = bar => bar ? normal(0.5 + bar / 200) : 0;
const clear = reach(95);

/* ---------- The shop the changes land in ---------- */

// Everything is per point: one more order in every 100 people, for a year.
export function shop(test) {
  if (test) {
    const r = review(test);
    const { a, b } = test;
    return {
      error: 100 * Math.sqrt(r.rate.a * (1 - r.rate.a) * (1 / a.people + 1 / b.people)),
      point: r.month * 365 / 30 / 100 * r.perOrder,
      people: a.people + b.people, currency: test.currency,
    };
  }
  const f = facts(flagship);
  return {
    error: 100 * Math.sqrt(2 * f.rate.old * (1 - f.rate.old) / flagship.carts),
    point: f.perDay * 365 / 100 * f.perOrder(flagship.usual),
    people: 2 * flagship.carts, currency: '$',
  };
}

// How big a team's real effects are, worked back from how often its tests clearly win.
// Chance alone gives 2.5 in 100, so anything above that is the ideas.
export function spread(wins, error) {
  const z = clear / normal(1 - wins / 100);
  return error * Math.sqrt(Math.max(0, z * z - 1));
}

// The rule that earns the most when the truth is hidden: ship if what's left of the
// measured gain, once you allow for luck, earns back what the change costs to keep.
export function best({ wins, cost }, { error, point }) {
  const wide = spread(wins, error);
  const trust = wide ** 2 / (wide ** 2 + error ** 2);
  const least = cost / point / trust;
  return { trust, least, bar: Math.max(0, 2 * below(least / error) - 1) };
}

/* ---------- The simulated tests ---------- */

function gauss(next) {
  let spare = null;
  return () => {
    if (spare !== null) { const value = spare; spare = null; return value; }
    let u, v, s;
    do { u = next() * 2 - 1; v = next() * 2 - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
    const m = Math.sqrt(-2 * Math.log(s) / s);
    spare = v * m;
    return u * m;
  };
}

// Runs in batches, so a slow phone can draw between them.
export function lab(rule, seed = 7) {
  const { error, point } = shop(rule.test);
  const wide = spread(rule.wins, error);
  const { least } = best(rule, { error, point });
  const roll = gauss(random(seed));
  const noise = error / Math.sqrt(LOOKS);
  const edge = Array.from({ length: LOOKS }, (_, day) => error * Math.sqrt(LOOKS / (day + 1)));
  const mine = reach(rule.bar);
  const names = ['yours', 'best', 'any', 'first', 'wait', 'old', 'truth'];
  const sums = Object.fromEntries(names.map(name => [name, { ships: 0, losers: 0, caught: 0, seen: 0, real: 0, value: 0 }]));
  let tests = 0;
  let worthwhile = 0;

  function add(name, truth, seen, net) {
    const sum = sums[name];
    sum.ships++;
    sum.seen += seen;
    sum.real += truth;
    sum.value += net;
    if (net < 0) sum.losers++; else sum.caught++;
  }

  return {
    get done() { return tests; },
    run(batch) {
      for (let i = 0; i < batch; i++) {
        const truth = wide * roll();
        let total = 0;
        let daily = null; // what the page showed on the first day it passed your bar
        let early = null; // the same, for 95%
        for (let day = 0; day < LOOKS; day++) {
          total += truth / LOOKS + noise * roll();
          const now = total * LOOKS / (day + 1);
          if (early === null && now > clear * edge[day]) early = now;
          if (daily === null && now > mine * edge[day]) daily = now;
        }
        const net = truth * point - rule.cost;
        const yours = rule.look === 'daily' ? daily : total > mine * error ? total : null;
        if (yours !== null) add('yours', truth, yours, net);
        if (total > least) add('best', truth, total, net);
        if (total > 0) add('any', truth, total, net);
        if (early !== null) add('first', truth, early, net);
        if (total > clear * error) add('wait', truth, total, net);
        if (total - clear * error >= 1) add('old', truth, total, net);
        if (net > 0) { add('truth', truth, truth, net); worthwhile++; }
      }
      tests += batch;
    },
    result() {
      const top = sums.truth.value;
      return Object.fromEntries(names.map(name => {
        const { ships, losers, caught, seen, real, value } = sums[name];
        return [name, {
          share: top ? value / top : 0,
          value: value / tests, // per test, in a year
          ships: 100 * ships / tests, // per 100 tests, like the rest
          losers: 100 * losers / tests,
          caught: 100 * caught / tests,
          missed: 100 * (worthwhile - caught) / tests,
          overstated: real > 0 ? seen / real - 1 : null,
        }];
      }));
    },
  };
}

export function trial(rule, tests = TESTS, seed) {
  const running = lab(rule, seed);
  running.run(tests);
  return running.result();
}

/* ---------- Links that carry a rule ---------- */

export const write = ({ bar, look, wins, cost, test }) =>
  ['rule', [bar, look, wins, cost].join('-'), ...(test ? [pack({ ...test, name: '' })] : [])].join('/');

export function readRule(text = '', packed) {
  const [bar, look, clearWins, cost] = text.split('-');
  const rule = { bar: Number(bar), look, wins: Number(clearWins), cost: Number(cost), test: null };
  if (!text || !bars.includes(rule.bar) || !looks.includes(look) || !wins.includes(rule.wins)
    || !/^\d{1,9}$/.test(cost)) return null;
  const test = packed ? unpack(packed) : null;
  return packed && !usable(test) ? null : { ...rule, test };
}

// A rule can only be priced on a sound test, in a shop where an ordinary order makes money.
export function usable(test) {
  if (!test) return false;
  const { perOrder, rate, split } = review(test);
  return perOrder > 0 && rate.a < 1 && !split.off;
}
