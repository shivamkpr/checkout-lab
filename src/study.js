// The working for a shop, done once and kept, because the same numbers feed every screen.
import { facts, happened, ranges, weigh } from './engine.js';

const kept = new WeakMap();

export function study(store) {
  if (!kept.has(store)) {
    let worth, spread, actual;
    const f = facts(store);
    kept.set(store, {
      f,
      get worth() { return worth ??= weigh(store, undefined, f); },
      get spread() { return spread ??= ranges(store, undefined, f); },
      get actual() { return actual ??= happened(store); },
    });
  }
  return kept.get(store);
}
