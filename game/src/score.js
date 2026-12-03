// Scoring for Syllable Smith. One clear rule, shown on screen:
// longer words pay more, words built from more chunks pay a bonus, and
// forging several words in a row without a miss builds a combo multiplier.
export const POINTS_PER_LETTER = 10;
export const BONUS_PER_EXTRA_CHUNK = 15;
export const COMBO_STEP = 0.25;
export const COMBO_MAX = 2;

export function comboMultiplier(streak) {
  // streak counts the word being scored (1 = first word in a row).
  const capped = Math.min(Math.max(streak, 1), 1 + (COMBO_MAX - 1) / COMBO_STEP);
  return 1 + (capped - 1) * COMBO_STEP;
}

export function scoreWord(word, chunkCount, streak) {
  const base = word.length * POINTS_PER_LETTER;
  const chunkBonus = Math.max(0, chunkCount - 2) * BONUS_PER_EXTRA_CHUNK;
  const points = Math.round((base + chunkBonus) * comboMultiplier(streak));
  return { base, chunkBonus, multiplier: comboMultiplier(streak), points };
}
