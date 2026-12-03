// Syllable Smith — boot and wiring. The rules live in game.js, the face in
// render.js; this file only connects them to the page and the player.
//
// URL modes (for players, tests and screenshots):
//   ?seed=N            deterministic racks (default: random)
//   ?shot=start        title / how-to-play screen
//   ?shot=play         a round already in progress, seeded
//   ?shot=end          the game-over screen, seeded
import { createGame, startRound, toggleChunk, clearBuild, submit, newRack, tick } from './game.js';
import { rackHasWord } from './rack.js';
import { SPLITS } from './words.js';
import { renderAll, renderClock, shakeBuild, loadBest, saveBest } from './render.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || ((Math.random() * 2 ** 31) | 0);
const shot = params.get('shot') || '';

const game = createGame(seed);
let best = loadBest();

// Test and screenshot hook: window.__smith exposes the live state.
window.__smith = { game, params };

function refresh() {
  renderAll(game, best);
}

function afterSubmit(result) {
  if (!result.ok && result.reason === 'not-word') shakeBuild();
  refresh();
}

// ---- input: clicks (delegated; tiles are re-created on every render) ----
function tileIndex(event, containerId) {
  const tile = event.target.closest('.tile');
  if (!tile || !tile.closest(`#${containerId}`)) return -1;
  return Number(tile.dataset.idx);
}

document.getElementById('rack').addEventListener('click', (event) => {
  const idx = tileIndex(event, 'rack');
  if (idx < 0 || game.phase !== 'playing') return;
  toggleChunk(game, idx);
  refresh();
});

document.getElementById('build').addEventListener('click', (event) => {
  const idx = tileIndex(event, 'build');
  if (idx < 0 || game.phase !== 'playing') return;
  toggleChunk(game, idx);
  refresh();
});

document.getElementById('btn-forge').addEventListener('click', () => afterSubmit(submit(game)));
document.getElementById('btn-clear').addEventListener('click', () => {
  clearBuild(game);
  refresh();
});
document.getElementById('btn-newrack').addEventListener('click', () => {
  newRack(game);
  refresh();
});

// ---- input: keyboard ----
document.addEventListener('keydown', (event) => {
  if (game.phase === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    startPlaying();
    return;
  }
  if (game.phase !== 'playing') return;
  if (event.key >= '1' && event.key <= '8') {
    toggleChunk(game, Number(event.key) - 1);
    refresh();
  } else if (event.key === 'Enter') {
    afterSubmit(submit(game));
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    game.build.pop();
    refresh();
  } else if (event.key === 'Escape') {
    clearBuild(game);
    refresh();
  } else if (event.key === 'n' || event.key === 'N') {
    newRack(game);
    refresh();
  }
});

// ---- screens ----
function startPlaying() {
  startRound(game, Date.now());
  refresh();
}

document.getElementById('btn-play').addEventListener('click', startPlaying);
document.getElementById('btn-again').addEventListener('click', () => {
  startPlaying();
});

// ---- deterministic shot states for screenshots ----
// Forge a word straight from the rack, the way a player would: find the
// rack's guaranteed word, click its chunks, submit.
function forgeRackWord() {
  const word = rackHasWord(game.rack);
  if (!word) return false;
  const used = new Set();
  for (const chunk of SPLITS.get(word)) {
    const idx = game.rack.findIndex((c, i) => c === chunk && !used.has(i));
    if (idx === -1) return false;
    used.add(idx);
    toggleChunk(game, idx);
  }
  return submit(game).ok;
}

function buildPartialWord() {
  const word = rackHasWord(game.rack);
  if (!word) return;
  const split = SPLITS.get(word);
  if (split.length < 2) return;
  const used = new Set();
  const chunk = split[0];
  const idx = game.rack.findIndex((c, i) => c === chunk && !used.has(i));
  if (idx !== -1) toggleChunk(game, idx);
}

if (shot === 'play' || shot === 'end') {
  startRound(game, Date.now());
  forgeRackWord();
  forgeRackWord();
  forgeRackWord();
  if (shot === 'play') {
    buildPartialWord();
    // ~47 seconds left on the clock, mid-round.
    game.endsAt = Date.now() + 47000;
    game.timeLeftMs = 47000;
  } else {
    game.endsAt = Date.now();
    game.timeLeftMs = 0;
    game.phase = 'over';
  }
}

refresh();

// ---- clock loop: the timer is the only thing that moves every frame ----
function loop() {
  if (game.phase === 'playing') {
    if (tick(game, Date.now())) {
      if (game.score > best) {
        best = game.score;
        saveBest(best);
      }
      refresh();
    } else {
      renderClock(game);
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
