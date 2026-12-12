// rng.js — seeded randomness so a run (and every screenshot) is reproducible.

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    chance: (p) => next() < p,
  };
}

export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const s = Number(q.get("seed"));
  return Number.isFinite(s) && s > 0 ? Math.floor(s) : Math.floor(Math.random() * 1e9) + 1;
}
