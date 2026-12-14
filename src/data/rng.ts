// ---------------------------------------------------------------------------
// Seeded random (zoals Slay the Spire / PokeRogue): elke run heeft één seed,
// en alles wat aan het begin van een wave of op het reward-scherm gerold wordt
// komt uit seed + wave. Save & Quit en terugkomen geeft dus precies dezelfde
// vijand, rival, zone-boss en rewards. Geluk in het gevecht (crits, ontwijken)
// blijft gewoon Math.random.
// ---------------------------------------------------------------------------

/** Kleine, snelle PRNG (mulberry32): zelfde seed = zelfde reeks. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Losse stromen per wave, zodat de ene (bv. rewards) de andere (de vijand) niet verschuift. */
export const STREAM = { wave: 1, waveStart: 2, waveEnd: 3, relics: 4, rewards: 5, route: 6 } as const;

export function streamFor(seed: number, wave: number, stream: number): () => number {
  let h = (seed ^ Math.imul(wave + 1, 0x9e3779b1) ^ Math.imul(stream + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  return mulberry32(h);
}

export function newSeed(): number { return (Math.random() * 4294967296) >>> 0; }

export function pickWith<T>(arr: readonly T[], rng: () => number): T { return arr[Math.floor(rng() * arr.length)]; }

export function shuffleWith<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
