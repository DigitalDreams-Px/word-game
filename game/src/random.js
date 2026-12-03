// A tiny seeded random source (mulberry32) so a ?seed=N game always deals the
// same starter word and bonus letter, and the screenshots are reproducible.
export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** An integer from 0 (inclusive) to `max` (exclusive). */
    int(max) {
      return Math.floor(next() * max);
    },
    /** One element of `items`, uniformly at random. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
  };
}
