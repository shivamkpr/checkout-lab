// The shop everyone starts with, and an endless supply of others running the same test.
import { choices, draw, facts, random, weigh } from './engine.js';
import { tests } from './experiment.js';
import { alphabet, number } from './link.js';

const total = arm => tests[1].rows.filter(row => row.arm === arm)
  .reduce((sum, row) => sum + row.orders, 0);

export const flagship = {
  id: 'one-tap',
  record: 'Low Tide',
  format: '12-inch LP',
  days: 14,
  carts: 25000, // in each half of the test
  orders: { old: total('Control'), tap: total('Variant') },
  back: { old: 432, tap: 683 }, // sent back by the time the test ended
  usual: 0.08, // share of orders that normally come back
  weeks: 4, // how long that normally takes
  money: { price: 28, cost: 16, postage: 4.5, label: 5, handling: 2, lost: 6 },
  hold: 21,
  retest: { days: 28, cost: 8000 },
  sooner: 0.4, // one-tap orders may come back up to this much faster than usual
};

// One of the futures the evidence allows, picked by hand and worse than average.
flagship.truth = {
  lift: facts(flagship).lift, returns: 0.114, seen: 0.114, sooner: 1.04,
  changed: { lift: facts(flagship).lift * 0.8, returns: 0.085 }, retest: 0,
};

const formats = [
  { format: '7-inch single', carts: [20, 40], price: [9, 14], cost: [0.36, 0.48], postage: [2, 3], label: [2.5, 3.5], handling: [1, 1.5], lost: [0.2, 0.7] },
  { format: '12-inch LP', carts: [16, 36], price: [22, 34], cost: [0.46, 0.6], postage: [3.5, 5], label: [4, 6], handling: [1.5, 2.5], lost: [0.15, 0.6] },
  { format: 'double LP', carts: [12, 28], price: [34, 48], cost: [0.48, 0.62], postage: [4.5, 6], label: [5, 7], handling: [2, 3], lost: [0.15, 0.6] },
  { format: 'box set', carts: [8, 18], price: [80, 160], cost: [0.5, 0.64], postage: [8, 12], label: [9, 13], handling: [3, 5], lost: [0.08, 0.4] },
];

const records = ['Night Bus', 'Glass Harbor', 'Slow Signal', 'Copper Rain', 'Quiet Engines',
  'Salt Radio', 'Small Weather', 'Velvet Static', 'Tin Moon', 'Paper Lions', 'Long Shadow', 'Blue Hour'];

export const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(5)),
  byte => alphabet[byte % 32]).join('');

export function makeStore(id) {
  const next = random(number(id));
  const between = (low, high, step) => {
    const value = low + (high - low) * next();
    return step ? Math.round(value / step) * step : value;
  };
  const pick = list => list[Math.floor(next() * list.length)];

  function evidence() {
    const kind = pick(formats);
    const price = between(...kind.price, 1);
    const cost = Math.round(price * between(...kind.cost) * 2) / 2;
    const money = {
      price, cost,
      postage: between(...kind.postage, 0.5),
      label: between(...kind.label, 0.5),
      handling: between(...kind.handling, 0.5),
      lost: Math.round(cost * between(...kind.lost) * 2) / 2,
    };
    const carts = 1000 * between(...kind.carts, 1);
    const rate = between(0.6, 0.82);
    const weeks = Math.round(between(2, 6));
    const store = {
      id, record: pick(records), format: kind.format, days: 14, carts, money, weeks,
      orders: { old: Math.round(carts * rate), tap: Math.round(carts * (rate + between(0.012, 0.055))) },
      usual: between(0.04, 0.14, 0.01),
      hold: 7 * (weeks - 1),
      retest: { days: 28, cost: between(4000, 16000, 1000) },
      sooner: flagship.sooner,
      back: { old: 1, tap: 1 },
    };
    const { landed } = facts(store);
    const soFar = store.usual * landed;
    store.back.old = Math.round(store.orders.old * soFar * between(0.95, 1.05));
    store.back.tap = Math.round(store.orders.tap * soFar * between(0.85, 1.75));
    return store;
  }

  // Each call is right about a third of the time, so no habit beats reading the evidence.
  const target = pick(choices);
  for (;;) {
    const store = evidence();
    const f = facts(store);
    if (f.money.keep < 0.1 * store.money.price || f.lift < 2.5 * f.liftError) continue;
    const worth = weigh(store, 1024, f);
    const [first, second, last] = worth.ranked.map(choice => worth[choice].value);
    if (worth.best !== target || first < 3000 || first - second < 0.15 * Math.max(first - last, first)) continue;
    store.truth = draw(store, next);
    return store;
  }
}

export const openStore = id => id === flagship.id ? flagship : makeStore(id);
