// What a winning test is worth once its returns are in.
// Plain functions with no DOM, so the page and the tests run the same code.

export const choices = ['ship', 'hold', 'change'];
export const HORIZON = 90; // days of orders that count

const CARD = { rate: 0.029, fixed: 0.3 };
export const DRAWS = 16384;

/* ---------- Math helpers ---------- */

// Seeded, so the same link always opens the same shop.
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Share of a normal curve below z (Abramowitz and Stegun 26.2.17).
export function below(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = 0.3989422804 * Math.exp(-z * z / 2) * t * (0.31938153 + t * (-0.356563782
    + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - tail : tail;
}

// The reverse: the z that has a share p of the curve below it (Acklam's approximation).
export function normal(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const q = Math.min(Math.max(p, 1e-9), 1 - 1e-9);
  if (q < 0.02425 || q > 0.97575) {
    const r = Math.sqrt(-2 * Math.log(q < 0.5 ? q : 1 - q));
    const x = (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) /
      ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
    return q < 0.5 ? x : -x;
  }
  const s = q - 0.5;
  const r = s * s;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * s /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// Evenly spread points instead of random ones (the R sequence, in seven dimensions).
// The answer settles faster, and everyone who opens a shop gets the same one.
const strides = (() => {
  let g = 1;
  for (let i = 0; i < 60; i++) g = Math.pow(1 + g, 1 / 8);
  return Array.from({ length: 7 }, (_, k) => Math.pow(g, -(k + 1)));
})();
const point = i => strides.map(s => (0.5 + s * (i + 1)) % 1);

/* ---------- Money ---------- */

export function margins({ price, cost, postage, label, handling, lost }) {
  const fee = price * CARD.rate + CARD.fixed;
  const keep = price - cost - fee - postage;
  const lose = fee + postage + label + handling + lost;
  return { fee, keep, lose, swing: keep + lose };
}

/* ---------- When returns arrive ---------- */

// Lognormal: a few come straight back, most land in the middle, some trail in late.
// About 95% land inside the usual window, and the last one within half as long again.
// `sooner` of 1.5 means they arrive one and a half times as fast.
export function arrivals(window, sooner = 1) {
  const median = 0.375 * window / sooner;
  const last = 1.5 * window;
  const reach = days => below(Math.log(days / median) / 0.6);
  const all = reach(last);
  return days => days <= 0 ? 0 : days >= last ? 1 : reach(days) / all;
}

// Share already back, for orders placed evenly between `from` and `to` days ago.
export function landedShare(landed, from, to) {
  const steps = 200;
  let sum = 0;
  for (let i = 0; i < steps; i++) sum += landed(from + (to - from) * (i + 0.5) / steps);
  return sum / steps;
}

/* ---------- What the test tells you ---------- */

export function facts(store) {
  const { carts, days, orders, back, usual } = store;
  const money = margins(store.money);
  const window = store.weeks * 7;
  const landed = arrivals(window);
  const early = landedShare(landed, 0, days);
  const rate = { old: orders.old / carts, tap: orders.tap / carts };
  const lift = rate.tap - rate.old;
  const liftError = Math.sqrt((rate.old * (1 - rate.old) + rate.tap * (1 - rate.tap)) / carts);
  const perOrder = returns => money.keep - money.swing * returns;
  const base = rate.old * perOrder(usual);
  const running = (back.tap / orders.tap) / (back.old / orders.old);
  const perDay = 2 * carts / days;
  return {
    money, window, rate, lift, liftError, perOrder, base, running, perDay,
    low: lift - 1.96 * liftError,
    high: lift + 1.96 * liftError,
    carts90: perDay * HORIZON,
    sales: perDay * HORIZON * lift * store.money.price,
    soFar: { old: back.old / orders.old, tap: back.tap / orders.tap },
    runningError: Math.sqrt(1 / back.old + 1 / back.tap),
    landed: early,
    // Faster returns and more returns look the same this early. If one-tap orders come back
    // faster, this is how far the count so far overstates them, from no faster to fastest.
    inflated: Array.from({ length: 9 }, (_, i) =>
      landedShare(arrivals(window, 1 + store.sooner * i / 8), 0, days) / early),
    landedAfterHold: landedShare(landed, store.hold, store.hold + days),
    // One week to build it, two to run it and one to wait.
    landedAfterRetest: landedShare(landed, 7, 7 + days),
    // The return rate at which the win is gone.
    afford: (money.keep - base / rate.tap) / money.swing,
    // Where returns end up if they stay this far above the old checkout.
    pace: usual * running,
  };
}

/* ---------- Every future that fits the evidence ---------- */

// One possible truth. `u` is seven numbers between 0 and 1.
function possible(store, f, u) {
  const lift = f.lift + f.liftError * normal(u[0]);
  const sooner = 1 + store.sooner * u[1];
  const step = Math.min(7, Math.floor(u[1] * 8));
  const inflated = f.inflated[step] + (f.inflated[step + 1] - f.inflated[step]) * (u[1] * 8 - step);
  const returns = Math.min(0.9, Math.max(0.001,
    store.usual * f.running * (1 + f.runningError * normal(u[2])) / inflated));
  // After the hold most returns are in, but it is still a sample, so the second look can be wrong.
  const seen = returns * (1 + normal(u[3]) / Math.sqrt(store.orders.tap * returns * f.landedAfterHold));
  const changed = {
    lift: lift * (0.65 + 0.3 * u[4]),
    returns: store.usual * (1 + 0.12 * u[5]),
  };
  // The retest is a sample too, in its orders as well as its returns.
  const noise = Math.hypot(f.money.keep * f.liftError, f.money.swing * f.rate.tap *
    Math.sqrt(changed.returns / (store.orders.tap * f.landedAfterRetest)));
  return { lift, sooner, returns, seen, changed, retest: noise * normal(u[6]) };
}

const gain = (f, lift, returns) => (f.rate.old + lift) * f.perOrder(returns) - f.base; // per cart

// What each choice earns, compared with keeping the old checkout for good.
function settle(store, f, truth) {
  const ship = gain(f, truth.lift, truth.returns);
  const change = gain(f, truth.changed.lift, truth.changed.returns);
  const holdShips = gain(f, f.lift, truth.seen) > 0;
  const changeShips = change + truth.retest > 0;
  return {
    ship: f.carts90 * ship,
    hold: holdShips ? f.perDay * (HORIZON - store.hold) * ship : 0,
    change: (changeShips ? f.perDay * (HORIZON - store.retest.days) * change : 0) - store.retest.cost,
    holdShips, changeShips,
  };
}

/* ---------- What each choice is worth on the day ---------- */

export function weigh(store, draws = DRAWS, f = facts(store)) {
  let returns = 0;
  const worth = compare(draws, u => {
    const truth = possible(store, f, u);
    returns += truth.returns / draws;
    return settle(store, f, truth);
  });
  return { ...worth, returns };
}

// Plays out every future once for each choice. `play` turns seven numbers into what each one earns.
export function compare(draws, play) {
  const values = Object.fromEntries(choices.map(choice => [choice, new Float64Array(draws)]));
  const first = { ship: 0, hold: 0, change: 0 };
  for (let i = 0; i < draws; i++) {
    const result = play(point(i));
    for (const choice of choices) values[choice][i] = result[choice];
    first[choices.reduce((top, choice) => result[choice] > result[top] ? choice : top)]++;
  }
  const worth = {};
  for (const choice of choices) {
    const sorted = values[choice].sort();
    let sum = 0;
    let up = 0;
    for (const value of sorted) { sum += value; if (value > 0) up++; }
    worth[choice] = {
      value: sum / draws,
      odds: up / draws,
      first: first[choice] / draws, // how often it comes out on top
      low: sorted[Math.floor(0.05 * draws)],
      high: sorted[Math.floor(0.95 * draws)],
    };
  }
  const ranked = [...choices].sort((a, b) => worth[b].value - worth[a].value);
  return { ...worth, best: ranked[0], ranked };
}

/* ---------- Day by day ---------- */

// Running total of profit against the old checkout. Extra sales count the day they happen.
// Extra returns count the day they land, which is why a bad launch looks good at first.
function runningTotal(store, f, end, { start, lift, returns, sooner = 1 }) {
  const usual = arrivals(f.window);
  const fresh = arrivals(f.window, sooner);
  const sums = { usual: [0], fresh: [0] };
  for (let d = 0; d < end; d++) {
    sums.usual.push(sums.usual[d] + usual(d + 0.5));
    sums.fresh.push(sums.fresh[d] + fresh(d + 0.5));
  }
  const rate = f.rate.old + lift;
  return Array.from({ length: end + 1 }, (_, day) => {
    const open = Math.max(0, Math.min(day, HORIZON) - start);
    if (!open) return 0;
    const landed = sum => sum[day - start] - sum[day - start - open];
    return f.perDay * (open * lift * f.money.keep - f.money.swing *
      (rate * returns * landed(sums.fresh) - f.rate.old * store.usual * landed(sums.usual)));
  });
}

export const lastDay = store => HORIZON + Math.ceil(1.5 * store.weeks * 7);

export function paths(store, truth, f = facts(store)) {
  const end = lastDay(store);
  const result = settle(store, f, truth);
  const flat = new Array(end + 1).fill(0);
  const launched = { lift: truth.lift, returns: truth.returns, sooner: truth.sooner };
  const spent = day => store.retest.cost * Math.min(1, day / store.retest.days);
  const changed = result.changeShips
    ? runningTotal(store, f, end, { start: store.retest.days, ...truth.changed }) : flat;
  return {
    ship: runningTotal(store, f, end, { start: 0, ...launched }),
    hold: result.holdShips ? runningTotal(store, f, end, { start: store.hold, ...launched }) : flat,
    change: changed.map((value, day) => value - spent(day)),
  };
}

// The middle 90% of futures and their average, day by day, for the chart.
export function ranges(store, samples = 320, f = facts(store)) {
  const all = Array.from({ length: samples }, (_, i) => paths(store, possible(store, f, point(i)), f));
  return Object.fromEntries(choices.map(choice => [choice, all[0][choice].map((_, day) => {
    const sorted = Float64Array.from(all, path => path[choice][day]).sort();
    return {
      low: sorted[Math.floor(0.05 * samples)],
      high: sorted[Math.floor(0.95 * samples)],
      mean: sorted.reduce((sum, value) => sum + value, 0) / samples,
    };
  })]));
}

/* ---------- What happened ---------- */

// Each shop's truth comes from the same futures its odds are based on, so the odds are honest.
export function draw(store, next) {
  return possible(store, facts(store), Array.from({ length: 7 }, next));
}

export function happened(store) {
  return { ...settle(store, facts(store), store.truth), paths: paths(store, store.truth) };
}

/* ---------- Judgment, kept apart from luck ---------- */

export function judge(worth, actual, choice) {
  const { best, ranked } = worth;
  const bet = worth[choice].value;
  const scale = Math.max(worth[best].value - worth[ranked[2]].value, Math.abs(worth[best].value));
  const missed = worth[best].value - bet;
  const luck = actual[choice] - bet;
  return {
    bet, missed, luck,
    call: choice === best ? 'best' : missed < 0.15 * scale ? 'close' : bet < 0 ? 'losing' : 'cautious',
    fortune: Math.abs(luck) < 0.15 * scale ? 'even' : luck > 0 ? 'good' : 'bad',
  };
}
