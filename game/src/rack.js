// The chunk rack for Syllable Smith: eight letter-chunks the player snaps
// together into real words. A rack is always solvable: it is seeded from one
// real word's own chunk split, and after every refill the rack is checked and
// fixed until at least one word can be forged from it.
import { CHUNKS, SPLITS, WORDS } from './words.js';

export const RACK_SIZE = 8;
export const MAX_BUILD_LETTERS = 10;

// A word is playable from a rack when the rack holds every chunk of the
// word's recorded split (multiset: two ING tiles can serve two ING slots).
export function splitFitsRack(split, rack) {
  const have = new Map();
  for (const c of rack) have.set(c, (have.get(c) || 0) + 1);
  for (const c of split) {
    const n = have.get(c) || 0;
    if (n === 0) return false;
    have.set(c, n - 1);
  }
  return true;
}

export function rackHasWord(rack) {
  for (const word of WORDS) {
    if (splitFitsRack(SPLITS.get(word), rack)) return word;
  }
  return null;
}

// Pick a target word to seed a rack: 5-9 letters, so its split leaves room
// for filler chunks and the rack is not solved at a glance.
export function pickTargetWord(rng) {
  const candidates = [...WORDS].filter((w) => w.length >= 5 && w.length <= 9);
  return rng.pick(candidates);
}

export function buildRack(rng) {
  const target = pickTargetWord(rng);
  const rack = [...SPLITS.get(target)];
  while (rack.length < RACK_SIZE) rack.push(rng.pick(CHUNKS));
  const shuffled = rng.shuffle(rack);
  return { rack: shuffled, target };
}

// After a refill, swap filler chunks until the rack holds a playable word.
// Only swaps chunks that are not part of the rack's seed word, so a fix
// never takes the seed away. Bounded: a fresh rebuild is the fallback.
export function ensureSolvable(rack, rng, seedSplit) {
  const fixed = rack.slice();
  const protectedIdx = new Set();
  if (seedSplit) {
    const need = new Map();
    for (const c of seedSplit) need.set(c, (need.get(c) || 0) + 1);
    fixed.forEach((c, i) => {
      if ((need.get(c) || 0) > 0) {
        need.set(c, need.get(c) - 1);
        protectedIdx.add(i);
      }
    });
  }
  for (let tries = 0; tries < 40; tries++) {
    if (rackHasWord(fixed)) return fixed;
    const swappable = fixed.map((_, i) => i).filter((i) => !protectedIdx.has(i));
    if (swappable.length === 0) break;
    const i = rng.pick(swappable);
    const donor = rng.pick([...WORDS].filter((w) => w.length >= 4 && w.length <= 8));
    fixed[i] = rng.pick(SPLITS.get(donor));
  }
  if (rackHasWord(fixed)) return fixed;
  return buildRack(rng).rack;
}
