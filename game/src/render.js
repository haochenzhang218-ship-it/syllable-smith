// The face of Syllable Smith: reads the pure game state and draws it.
// Nothing in here decides the rules — it only shows them, so the game can
// be tested without a browser and the screen can be re-rendered any time.
import { ROUND_MS, accuracy } from './game.js';
import { comboMultiplier } from './score.js';

const BEST_KEY = 'syllable-smith-best';

export function loadBest() {
  try {
    const n = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode or file:// with no storage: best score just does not persist.
  }
}

function fmtTime(ms) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function el(id) {
  return document.getElementById(id);
}

function makeTile(text, className, rackIndex) {
  const t = document.createElement('button');
  t.type = 'button';
  t.className = `tile ${className}`.trim();
  t.textContent = text;
  // The index on the rack. main.js listens for clicks on the containers and
  // reads this back, so tiles never need their own handlers.
  t.dataset.idx = String(rackIndex);
  return t;
}

// ---- the clock: cheap, runs every animation frame ----
export function renderClock(game) {
  el('hud-time').textContent = fmtTime(game.timeLeftMs);
  el('timerfill').style.width = `${(game.timeLeftMs / ROUND_MS) * 100}%`;
  const low = game.phase === 'playing' && game.timeLeftMs <= 10000;
  el('hud-time-box').classList.toggle('low', low);
  el('timerbar').classList.toggle('low', low);
}

// ---- everything else: runs after an action or a phase change ----
export function renderAll(game, best) {
  // HUD
  el('hud-score').textContent = String(game.score);
  const mult = comboMultiplier(game.combo + 1);
  el('hud-combo').textContent = `×${mult.toFixed(1)}`;
  el('hud-combo-box').classList.toggle('hot', mult >= 1.5);
  el('hud-words').textContent = String(game.found.size);
  renderClock(game);

  // The word being built, as tiles; click one to take it back out.
  const buildEl = el('build');
  buildEl.innerHTML = '';
  if (game.build.length === 0) {
    const p = document.createElement('span');
    p.className = 'placeholder';
    p.textContent = game.phase === 'playing' ? 'Your word appears here…' : '—';
    buildEl.appendChild(p);
  } else {
    game.build.forEach((rackIndex) => {
      buildEl.appendChild(makeTile(game.rack[rackIndex], 'built', rackIndex));
    });
  }

  // The rack: used tiles dim and stop responding.
  const rackEl = el('rack');
  rackEl.innerHTML = '';
  const used = new Set(game.build);
  game.rack.forEach((chunk, i) => {
    rackEl.appendChild(makeTile(chunk, used.has(i) ? 'used' : '', i));
  });

  // Forged words, newest first, with their points.
  const foundEl = el('found');
  foundEl.innerHTML = '';
  if (game.found.size === 0) {
    const p = document.createElement('span');
    p.className = 'empty';
    p.textContent = 'Nothing forged yet — your words will land here.';
    foundEl.appendChild(p);
  } else {
    [...game.found.entries()].reverse().forEach(([word, info]) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.innerHTML = '';
      chip.appendChild(document.createTextNode(`${word.toUpperCase()} `));
      const b = document.createElement('b');
      b.textContent = `+${info.points}`;
      chip.appendChild(b);
      foundEl.appendChild(chip);
    });
  }

  // Feedback line
  const fb = el('feedback');
  fb.textContent = game.message.text;
  fb.className = `feedback ${game.message.kind}`;

  // Screens
  el('screen-title').hidden = game.phase !== 'title';
  el('screen-over').hidden = game.phase !== 'over';
  if (game.phase === 'over') {
    el('final-score').textContent = String(game.score);
    el('stat-words').textContent = String(game.found.size);
    el('stat-best').textContent = game.bestWord ? game.bestWord.word.toUpperCase() : '—';
    el('stat-longest').textContent = game.longestWord ? game.longestWord.word.toUpperCase() : '—';
    el('stat-accuracy').textContent = `${accuracy(game)}%`;
    el('stat-streak').textContent = String(game.bestStreak);
    el('stat-best-score').textContent = String(Math.max(best, game.score));
  }
  if (game.phase === 'title') {
    el('best-line').hidden = best <= 0;
    el('best-score').textContent = String(best);
  }
}

// Shake the built tiles: the visible "no" when a word is not real.
export function shakeBuild() {
  document.querySelectorAll('#build .tile').forEach((t) => {
    t.classList.remove('shake');
    void t.offsetWidth;
    t.classList.add('shake');
  });
}
