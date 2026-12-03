# Syllable Smith

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/haochenzhang218-ship-it/syllable-smith/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/haochenzhang218-ship-it/syllable-smith/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Forge real words from chunks.** A 90-second word game for the
[make.fun "Build a Word Game People Want to Play" bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

You don't get letters — you get **chunks** like `UN`, `BREAK` and `ABLE`.
Snap them together to forge a real English word: `UN + BREAK + ABLE =
UNBREAKABLE`. Longer words pay more, and forging words in a row without a
miss builds a combo multiplier up to ×2. Every word is checked against a
built-in dictionary of 550 real, familiar words, and the game runs fully
offline — no network, no account, just the forge.

## How to play

1. **Click chunks** on the rack to snap them into the forge. Click a chunk
   again to take it back out.
2. Press **FORGE IT** (or `Enter`). A real word scores; a fake word breaks
   your combo. Forged words are replaced on the rack, so play never stalls.
3. **Scoring:** 10 points a letter, +15 for every chunk past the second.
   A streak of valid words multiplies the next word up to ×2.
4. **90 seconds.** Forge as many words as you can before the forge cools.

Controls: mouse or keys `1`–`8` pick chunks, `Enter` forges, `Backspace`
removes the last chunk, `Esc` clears, `N` swaps in a fresh rack.

## Run it

The game is plain static files under `game/` — serve them with any static
server, no build step:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Deterministic rounds for testing and screenshots: `?seed=N` fixes the racks;
`?shot=start`, `?shot=play` and `?shot=end` render the title screen, a round
in progress, and the game-over screen.

## Layout

- `game/` — the game: `index.html`, `style.css`, `src/` (one file per job:
  `words.js` the dictionary, `rack.js` the rack, `game.js` the round,
  `score.js` the scoring, `render.js` the face, `random.js` the seeded RNG,
  `main.js` the wiring).
- `screenshots/` — renders of the game in a browser: how-to-play, a round in
  progress, game over. The first by name is the cover.
- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with the
  vendored make.fun library in `vendor/makefun-game.ts`.
- `LICENSE` — MIT.

Build the hand-in locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
