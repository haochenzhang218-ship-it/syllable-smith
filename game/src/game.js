// The round itself for Syllable Smith: pure state, no DOM, so the whole game
// can be driven and tested without a browser. The render layer reads this
// state and draws it; the input layer calls these functions.
//
// A round lasts 90 seconds. The rack holds 8 letter-chunks. Click chunks to
// snap them into a word and forge it: a real word scores, a fake word breaks
// the combo. Forged words are replaced on the rack, so the round keeps going
// until the clock runs out.
import { WORDS } from './words.js';
import { makeRng } from './random.js';
import { MAX_BUILD_LETTERS, buildRack, ensureSolvable } from './rack.js';
import { scoreWord } from './score.js';
import { CHUNKS } from './words.js';

export const ROUND_MS = 90000;

export function createGame(seed) {
  return {
    phase: 'title',
    seed: seed >>> 0,
    rng: makeRng(seed >>> 0),
    rack: [],
    build: [],
    found: new Map(),
    score: 0,
    combo: 0,
    bestStreak: 0,
    submitted: 0,
    validCount: 0,
    timeLeftMs: ROUND_MS,
    endsAt: 0,
    bestWord: null,
    longestWord: null,
    message: { kind: 'info', text: 'Click chunks to build a word, then Forge it.' },
  };
}

export function startRound(game, now) {
  const { rack } = buildRack(game.rng);
  game.rack = ensureSolvable(rack, game.rng, null);
  game.build = [];
  game.found = new Map();
  game.score = 0;
  game.combo = 0;
  game.bestStreak = 0;
  game.submitted = 0;
  game.validCount = 0;
  game.timeLeftMs = ROUND_MS;
  game.endsAt = now + ROUND_MS;
  game.bestWord = null;
  game.longestWord = null;
  game.phase = 'playing';
  game.message = { kind: 'info', text: 'Forge a real word from the chunks!' };
  return game;
}

export function buildWord(game) {
  return game.build.map((i) => game.rack[i]).join('');
}

export function buildLetters(game) {
  return buildWord(game).length;
}

// Tap a rack tile: add it to the word, or take it back out if it is already
// in. A tile already in the word cannot be added twice.
export function toggleChunk(game, rackIndex) {
  if (game.phase !== 'playing') return false;
  const at = game.build.indexOf(rackIndex);
  if (at !== -1) {
    game.build.splice(at, 1);
    return true;
  }
  if (buildLetters(game) + game.rack[rackIndex].length > MAX_BUILD_LETTERS) {
    game.message = { kind: 'warn', text: 'No real word here is longer than 10 letters.' };
    return false;
  }
  game.build.push(rackIndex);
  return true;
}

export function clearBuild(game) {
  game.build = [];
}

function refillRack(game) {
  const used = new Set(game.build);
  const next = game.rack.slice();
  for (const i of used) next[i] = game.rng.pick(CHUNKS);
  game.rack = ensureSolvable(next, game.rng, null);
  game.build = [];
}

// Forge the built word. Returns what happened so the render layer can show
// it: { ok, word, points, reason }.
export function submit(game) {
  if (game.phase !== 'playing') return { ok: false, reason: 'not-playing' };
  const word = buildWord(game);
  if (word.length === 0) {
    game.message = { kind: 'warn', text: 'Build a word first — click some chunks.' };
    return { ok: false, reason: 'empty', word };
  }
  game.submitted += 1;
  if (word.length < 3 || !WORDS.has(word)) {
    game.combo = 0;
    game.message = {
      kind: 'bad',
      text: word.length < 3 ? `"${word.toUpperCase()}" is too short to be a word.` : `"${word.toUpperCase()}" is not a real word. Combo lost.`,
    };
    clearBuild(game);
    return { ok: false, reason: 'not-word', word };
  }
  if (game.found.has(word)) {
    game.message = { kind: 'warn', text: `You already forged "${word.toUpperCase()}". Try another one.` };
    clearBuild(game);
    return { ok: false, reason: 'already', word };
  }
  const streak = game.combo + 1;
  const scored = scoreWord(word, game.build.length, streak);
  game.score += scored.points;
  game.combo = streak;
  game.bestStreak = Math.max(game.bestStreak, streak);
  game.validCount += 1;
  game.found.set(word, { points: scored.points, chunks: game.build.length });
  if (!game.bestWord || scored.points > game.bestWord.points) {
    game.bestWord = { word, points: scored.points };
  }
  if (!game.longestWord || word.length > game.longestWord.length) {
    game.longestWord = { word, length: word.length };
  }
  const mult = scored.multiplier > 1 ? ` ×${scored.multiplier}` : '';
  game.message = {
    kind: 'good',
    text: `"${word.toUpperCase()}" forged! +${scored.points} points${mult}.`,
  };
  refillRack(game);
  return { ok: true, reason: 'ok', word, points: scored.points };
}

// Swap the whole rack for a fresh solvable one. Costs the combo, nothing else.
export function newRack(game) {
  if (game.phase !== 'playing') return false;
  const { rack } = buildRack(game.rng);
  game.rack = ensureSolvable(rack, game.rng, null);
  game.build = [];
  game.combo = 0;
  game.message = { kind: 'info', text: 'Fresh rack — combo reset.' };
  return true;
}

export function finishRound(game) {
  game.phase = 'over';
  game.build = [];
  game.timeLeftMs = 0;
  game.message = { kind: 'info', text: 'Time! The forge cools down.' };
  return game;
}

// Advance the clock. Returns true the moment the round ends.
export function tick(game, now) {
  if (game.phase !== 'playing') return false;
  game.timeLeftMs = Math.max(0, game.endsAt - now);
  if (game.timeLeftMs <= 0) {
    finishRound(game);
    return true;
  }
  return false;
}

export function accuracy(game) {
  if (game.submitted === 0) return 100;
  return Math.round((game.validCount / game.submitted) * 100);
}
