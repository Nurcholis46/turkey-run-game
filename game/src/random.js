// Seeded pseudo-random generator (a xorshift variant): one seed always deals
// the same corn spots and knife timings, which keeps screenshot scenes and
// ?seed= games repeatable.

export function createRandom(seed) {
  let state = (seed | 0) || 0x9e3779b9;
  return function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) / 4294967296);
  };
}

/** Random value in [min, max) from a seeded generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}
