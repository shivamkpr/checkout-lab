// The working for a shop, done once and kept, because the same numbers feed every screen.
import { compare, DRAWS, facts, happened, ranges, weigh } from './engine.js';

const kept = new WeakMap();

// A case with its own model: play out its futures, and note what they average.
function play({ possible, settle }) {
  const averages = {};
  const worth = compare(DRAWS, u => {
    const future = possible(u);
    for (const key in future) averages[key] = (averages[key] || 0) + future[key] / DRAWS;
    return settle(future);
  });
  return { ...worth, averages };
}

export function study(store) {
  if (!kept.has(store)) {
    let worth, spread, actual;
    const own = Boolean(store.settle);
    const f = own ? null : facts(store);
    kept.set(store, {
      f,
      get worth() { return worth ??= own ? play(store) : weigh(store, undefined, f); },
      get spread() { return spread ??= own ? null : ranges(store, undefined, f); },
      get actual() { return actual ??= own ? store.settle(store.truth) : happened(store); },
    });
  }
  return kept.get(store);
}