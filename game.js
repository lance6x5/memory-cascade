// Mindspark: Emoji Memory & Pattern Cascade. Rendering, input and kit wiring.
// Pure rules live in ./logic.js (unit-tested). Two games:
//   Memory Match    flip cards to find emoji pairs before the timer runs out (Kid 4x3, Pro 6x4)
//   Pattern Cascade Simon-style: repeat a growing sequence of 4 musical tiles
import config from './arcade.config.js';
import { bootArcade } from './shared/arcade.js';
import { clamp, prefersReducedMotion } from './shared/fx.js';
import {
  THEMES, THEME_IDS, memorySettings, buildDeck, createMemory, flipCard, hideMismatch, moveCursor,
  memoryFinalScore, timeBonus, tickTimer, TILE_COUNT, TILE_NOTES, replayTiming, createSimon, pressTile,
  nextRound, simonScore, simonSettings, KEY_TILE
} from './logic.js';

const kit = bootArcade(config);
const { ui, audio, fx, scores, store } = kit;
const C = config.theme;
const canvas = document.getElementById('game');
const reduced = prefersReducedMotion();

const UI_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
const TILE_COLORS = ['#ff8a1f', '#3ee0a0', '#3fb8ff', '#c08cff'];
const TILE_ARROWS = ['↑', '→', '↓', '←'];
const GAMES = { memory: 'Memory Match', simon: 'Pattern Cascade' };

// ---------------------------------------------------------------- state
let state = 'ready'; // ready | playing | over
let game = store.get('game') === 'simon' ? 'simon' : 'memory';
let themeId = THEME_IDS.includes(store.get('theme')) ? store.get('theme') : 'animals';
let mem = null; // Memory run
let sim = null; // Pattern run
let kbd = false; // show the keyboard cursor after arrow keys are used
let clock = 0; // for idle animations
let VIEW = { width: 450, height: 600 }; // the engine's logical view (set on every render)

const engine = kit.createEngine({ canvas, container: document.getElementById('stage'), height: 600, minAspect: 0.6, maxAspect: 16 / 9, update, render });
const input = kit.createInput({
  element: canvas,
  keys: {
    up: ['ArrowUp', 'KeyW'],
    right: ['ArrowRight', 'KeyD'],
    down: ['ArrowDown', 'KeyS'],
    left: ['ArrowLeft', 'KeyA'],
    select: ['Enter', 'Space', 'NumpadEnter'],
    tile1: ['Digit1', 'Numpad1'],
    tile2: ['Digit2', 'Numpad2'],
    tile3: ['Digit3', 'Numpad3'],
    tile4: ['Digit4', 'Numpad4'],
    menu: ['KeyM']
  },
  toLogical: engine.toLogical,
  isBlocked: () => ui.isBlocking() || ui.paused
});

// ---------------------------------------------------------------- helpers
// (Function declarations, not consts: the engine renders once while it is being created.)
function W() {
  return VIEW.width;
}
function H() {
  return VIEW.height;
}
/** In-game "Menu" button (back to the start screen); icon-only on narrow boards. */
function menuBtn() {
  return { x: 10, y: 10, w: W() < 520 ? 54 : 104, h: 50 };
}
function hit(r, x, y) {
  return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

function spark(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const d = i % 2 === 0 ? r : r * 0.32;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

function text(ctx, str, x, y, { size = 20, weight = 800, color = C.text, align = 'center', base = 'middle', font = UI_FONT } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(str, x, y);
}

function emoji(ctx, ch, x, y, size) {
  ctx.font = `${Math.round(size)}px ${EMOJI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000';
  ctx.fillText(ch, x, y + size * 0.04);
}

function fmtTime(t) {
  const s = Math.max(0, Math.ceil(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function bestFor(g) {
  return g === 'simon' ? scores.getBest(ui.mode, 'simon') : scores.getBest(ui.mode);
}

// ---------------------------------------------------------------- layouts (shared by render + hit tests)
function titleLayout() {
  const w = W();
  const wide = w >= 700;
  const cards = {};
  let y = 92;
  if (wide) {
    const cw = Math.min(320, (w - 72) / 2);
    const x0 = w / 2 - cw - 12;
    cards.memory = { x: x0, y, w: cw, h: 214 };
    cards.simon = { x: x0 + cw + 24, y, w: cw, h: 214 };
    y += 214;
  } else {
    const cw = w - 40;
    cards.memory = { x: 20, y, w: cw, h: 118 };
    cards.simon = { x: 20, y: y + 130, w: cw, h: 118 };
    y += 248;
  }
  y += 28;
  const chipW = Math.min(150, (w - 64) / 3);
  const chips = THEME_IDS.map((id, i) => ({ id, x: w / 2 - (chipW * 3 + 24) / 2 + i * (chipW + 12), y, w: chipW, h: 56 }));
  y += 56 + 26;
  const play = { x: w / 2 - 120, y, w: 240, h: 66 };
  return { wide, cards, chips, play, chipsY: y - 82 };
}

function boardLayout() {
  const s = memorySettings(ui.mode);
  const portrait = W() < H() * 1.0;
  const cols = portrait ? s.rows : s.cols;
  const rows = portrait ? s.cols : s.rows;
  const bx = 12;
  const by = 94;
  const bw = W() - 24;
  const bh = H() - by - 12;
  const gap = cols * rows > 12 ? 8 : 12;
  const cw = (bw - gap * (cols - 1)) / cols;
  const ch = (bh - gap * (rows - 1)) / rows;
  const cardW = Math.min(cw, ch / 1.12, 150);
  const cardH = cardW * 1.12;
  const gw = cardW * cols + gap * (cols - 1);
  const gh = cardH * rows + gap * (rows - 1);
  const ox = bx + (bw - gw) / 2;
  const oy = by + (bh - gh) / 2;
  const rect = (i) => ({ x: ox + (i % cols) * (cardW + gap), y: oy + Math.floor(i / cols) * (cardH + gap), w: cardW, h: cardH });
  return { cols, rows, cardW, cardH, rect };
}

function simonLayout() {
  const top = 84;
  const cx = W() / 2;
  const cy = top + (H() - top) / 2;
  const s = Math.min(W() - 24, H() - top - 16) / 3.2;
  const d = s * 1.08;
  const pos = [
    [cx, cy - d],
    [cx + d, cy],
    [cx, cy + d],
    [cx - d, cy]
  ];
  return { cx, cy, s, tiles: pos.map(([x, y]) => ({ x: x - s / 2, y: y - s / 2, w: s, h: s, cx: x, cy: y })) };
}

// ---------------------------------------------------------------- flow
function resumeEngine() {
  if (engine.paused) engine.resume();
}

function toMenu() {
  state = 'ready';
  mem = null;
  sim = null;
  fx.clear();
  resumeEngine();
}

function selectGame(g) {
  if (g === game) return;
  game = g;
  store.set('game', g);
  audio.sfx.click();
}

function selectTheme(id) {
  themeId = id;
  store.set('theme', id);
  audio.sfx.click();
}

function start(g = game) {
  game = g;
  store.set('game', g);
  fx.clear();
  resumeEngine();
  kbd = false;
  if (g === 'memory') startMemory();
  else startSimon();
  state = 'playing';
  audio.sfx.start();
}

function finish() {
  if (state !== 'playing') return;
  state = 'over';
  let score;
  let result;
  let title;
  let details;
  if (game === 'memory') {
    const g = mem.g;
    const won = g.matches === g.pairs;
    score = memoryFinalScore({ points: g.points, won, timeLeft: mem.timeLeft });
    result = scores.submit(score, ui.mode); // familyArcade:memory-cascade:best:<kid|pro>
    title = won ? 'Board cleared!' : "Time's up!";
    details = [
      ['Game', `Memory · ${THEMES[mem.theme].name}`],
      ['Pairs found', `${g.matches} / ${g.pairs}`],
      ['Moves', g.moves],
      ['Time bonus', won ? timeBonus(mem.timeLeft) : 0],
      ['Best streak', g.bestStreak]
    ];
  } else {
    score = simonScore(sim.s);
    result = scores.submit(score, ui.mode, 'simon'); // familyArcade:memory-cascade:best:simon:<kid|pro>
    title = 'Pattern complete';
    details = [
      ['Game', 'Pattern Cascade'],
      ['Rounds', sim.s.rounds],
      ['Longest pattern', sim.s.rounds]
    ];
  }
  result.isNew ? audio.sfx.highScore() : audio.sfx.gameOver();
  ui.showGameOver({ score, best: result.best, isNew: result.isNew, title, details, onPlayAgain: () => start(game) });
}

// ---------------------------------------------------------------- Memory Match
function startMemory() {
  const s = memorySettings(ui.mode);
  const g = createMemory(buildDeck(themeId, (s.cols * s.rows) / 2));
  mem = {
    g,
    theme: themeId,
    timeLimit: s.time,
    timeLeft: s.time,
    phase: s.peek > 0 ? 'peek' : 'play',
    t: s.peek,
    hideT: 0,
    cursor: 0,
    anim: g.cards.map(() => 0),
    pop: g.cards.map(() => 0),
    lastSec: Math.ceil(s.time)
  };
}

function memoryFlip(i) {
  if (!mem) return;
  if (mem.phase === 'peek') {
    mem.phase = 'play';
    return;
  }
  if (mem.phase !== 'play') return;
  const r = flipCard(mem.g, i);
  if (r.type === 'ignored') return;
  mem.cursor = i;
  const L = boardLayout();
  if (r.type === 'first') {
    audio.sfx.flip(true);
    mem.hideT = 0;
  } else if (r.type === 'match') {
    audio.sfx.match(1 + Math.min(r.streak - 1, 6) * 0.06);
    for (const k of [r.a, r.b]) {
      const c = L.rect(k);
      mem.pop[k] = 1;
      fx.burst(c.x + c.w / 2, c.y + c.h / 2, { count: 14, colors: [C.accent3, C.accent2, '#ffffff'], speed: 180, size: 5, gravity: 120 });
    }
    const c = L.rect(r.b);
    fx.floatText(c.x + c.w / 2, c.y, `+${r.points}`, { color: C.accent3, size: r.streak > 1 ? 26 : 22 });
    if (r.done) {
      mem.phase = 'won';
      mem.t = 1.1;
      audio.sfx.levelUp();
      for (let k = 0; k < 6; k++) fx.burst(40 + Math.random() * (W() - 80), 140 + Math.random() * (H() - 220), { count: 18, colors: [C.accent, C.accent2, C.accent3], speed: 240 });
    }
  } else if (r.type === 'mismatch') {
    audio.tone({ freq: 330, to: 220, dur: 0.18, type: 'triangle', vol: 0.3 });
    mem.hideT = memorySettings(ui.mode).mismatchDelay;
  }
}

function updateMemory(dt) {
  const m = mem;
  if (m.phase === 'peek') {
    m.t -= dt;
    if (m.t <= 0) m.phase = 'play';
  } else if (m.phase === 'play') {
    const r = tickTimer(m.timeLeft, dt);
    m.timeLeft = r.timeLeft;
    const sec = Math.ceil(m.timeLeft);
    if (sec !== m.lastSec) {
      m.lastSec = sec;
      if (sec <= 10 && sec > 0) audio.tone({ freq: 1250, dur: 0.035, type: 'square', vol: 0.12 });
    }
    if (r.expired) {
      m.phase = 'lost';
      m.t = 1.3;
      hideMismatch(m.g);
      audio.sfx.hit();
      fx.shake(6, 0.3);
    }
    if (m.hideT > 0) {
      m.hideT -= dt;
      if (m.hideT <= 0) hideMismatch(m.g);
    }
  } else {
    m.t -= dt;
    if (m.t <= 0) finish();
  }
  const speed = reduced ? 12 : 5.5;
  m.g.cards.forEach((c, i) => {
    const target = c.faceUp || c.matched || m.phase === 'peek' || m.phase === 'lost' ? 1 : 0;
    m.anim[i] = target > m.anim[i] ? Math.min(1, m.anim[i] + dt * speed) : Math.max(0, m.anim[i] - dt * speed);
    m.pop[i] = Math.max(0, m.pop[i] - dt * 2.5);
  });
}

function drawCard(ctx, r, card, a, pop, focused) {
  const shown = a > 0.5;
  const sx = Math.max(0.04, Math.abs(Math.cos(a * Math.PI)));
  const bump = reduced ? 1 : 1 + 0.12 * Math.sin(pop * Math.PI);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const rad = Math.max(8, r.w * 0.14);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sx * bump, bump);
  ctx.translate(-r.w / 2, -r.h / 2);
  // drop shadow
  ctx.fillStyle = 'rgb(0 0 0 / 30%)';
  rr(ctx, 2, 5, r.w, r.h, rad);
  ctx.fill();
  if (!shown) {
    const g = ctx.createLinearGradient(0, 0, r.w, r.h);
    g.addColorStop(0, '#2a5a86');
    g.addColorStop(1, '#173455');
    ctx.fillStyle = g;
    rr(ctx, 0, 0, r.w, r.h, rad);
    ctx.fill();
    ctx.strokeStyle = 'rgb(255 255 255 / 18%)';
    ctx.lineWidth = 2;
    rr(ctx, 5, 5, r.w - 10, r.h - 10, rad * 0.7);
    ctx.stroke();
    spark(ctx, r.w / 2, r.h / 2, r.w * 0.24, C.accent3);
    spark(ctx, r.w * 0.24, r.h * 0.22, r.w * 0.08, C.accent2);
    spark(ctx, r.w * 0.78, r.h * 0.8, r.w * 0.07, C.accent);
  } else {
    ctx.fillStyle = card.matched ? '#e9fff5' : '#fff8ec';
    rr(ctx, 0, 0, r.w, r.h, rad);
    ctx.fill();
    if (card.matched) {
      ctx.strokeStyle = C.accent2;
      ctx.lineWidth = 4;
      rr(ctx, 2, 2, r.w - 4, r.h - 4, rad - 1);
      ctx.stroke();
    }
    emoji(ctx, card.face, r.w / 2, r.h / 2, r.w * 0.58);
  }
  ctx.restore();
  if (focused) {
    ctx.strokeStyle = C.accent3;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    rr(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, rad + 4);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function renderMemory(ctx) {
  const m = mem;
  const L = boardLayout();
  const theme = THEMES[m.theme];
  // HUD
  const w = W();
  text(ctx, w < 520 ? `${theme.name} ${m.g.matches}/${m.g.pairs}` : `${theme.name} · ${m.g.matches}/${m.g.pairs} pairs`, w / 2, 26, { size: w < 520 ? 19 : 22 });
  text(ctx, `Score ${m.g.points}`, w / 2, 54, { size: 16, weight: 700, color: C.muted });
  const low = m.timeLeft <= 10 && m.phase === 'play';
  text(ctx, fmtTime(m.timeLeft), w - 18, 34, { size: 30, align: 'right', color: low ? C.danger : C.text });
  // timer bar
  const frac = clamp(m.timeLeft / m.timeLimit, 0, 1);
  ctx.fillStyle = 'rgb(255 255 255 / 12%)';
  rr(ctx, 12, 72, w - 24, 10, 5);
  ctx.fill();
  ctx.fillStyle = low ? C.danger : frac < 0.4 ? C.accent : C.accent2;
  rr(ctx, 12, 72, Math.max(10, (w - 24) * frac), 10, 5);
  ctx.fill();

  m.g.cards.forEach((card, i) => drawCard(ctx, L.rect(i), card, m.anim[i], m.pop[i], kbd && i === m.cursor && m.phase === 'play'));

  if (m.phase === 'peek') banner(ctx, `Remember them! ${Math.ceil(m.t)}`, 'Tap any card to start now');
  else if (m.phase === 'won') banner(ctx, 'All pairs found! ✨');
  else if (m.phase === 'lost') banner(ctx, "Time's up!");
}

function banner(ctx, title, sub) {
  const w = Math.min(W() - 40, 460);
  const h = sub ? 92 : 70;
  const x = W() / 2 - w / 2;
  const y = H() / 2 - h / 2;
  ctx.fillStyle = 'rgb(13 27 42 / 88%)';
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = C.accent3;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, title, W() / 2, y + (sub ? 34 : h / 2), { size: 28 });
  if (sub) text(ctx, sub, W() / 2, y + 66, { size: 16, weight: 600, color: C.muted });
}

// ---------------------------------------------------------------- Pattern Cascade
function startSimon() {
  sim = { s: createSimon(ui.mode), phase: 'show', t: -0.8, step: -1, lit: [0, 0, 0, 0], hint: -1, msg: '' };
}

function playNote(i, dur) {
  audio.tone({ freq: TILE_NOTES[i], dur, type: 'triangle', vol: 0.5, attack: 0.01 });
  audio.tone({ freq: TILE_NOTES[i], dur: dur * 0.8, type: 'sine', vol: 0.18, attack: 0.01 });
}

function simonPress(tile) {
  if (!sim || sim.phase !== 'input') return;
  sim.lit[tile] = 1;
  const r = pressTile(sim.s, tile);
  const T = simonLayout().tiles[tile];
  if (r === 'over') {
    audio.tone({ freq: 150, to: 80, dur: 0.4, type: 'sawtooth', vol: 0.25 });
    fx.shake(8, 0.35);
    sim.hint = sim.s.seq[sim.lastIndex ?? 0];
    sim.phase = 'fail';
    sim.t = 1.4;
    return;
  }
  playNote(tile, 0.3);
  sim.lastIndex = sim.s.index;
  if (r === 'complete') {
    fx.burst(T.cx, T.cy, { count: 16, colors: [TILE_COLORS[tile], '#ffffff', C.accent3], speed: 200, gravity: 80 });
    fx.floatText(simonLayout().cx, simonLayout().cy - 70, `${sim.s.rounds}!`, { color: C.accent3, size: 30 });
    sim.phase = 'success';
    sim.t = 0.85;
    audio.sfx.coin(1 + Math.min(sim.s.rounds, 12) * 0.03);
  } else if (r === 'retry') {
    audio.tone({ freq: 260, to: 200, dur: 0.25, type: 'triangle', vol: 0.3 });
    fx.shake(4, 0.2);
    sim.phase = 'retry';
    sim.t = 1.4;
  }
}

function updateSimon(dt) {
  const s = sim;
  for (let i = 0; i < TILE_COUNT; i++) s.lit[i] = Math.max(0, s.lit[i] - dt * 3.2);
  if (s.phase === 'show') {
    s.t += dt;
    if (s.t < 0) return;
    const { on, off } = replayTiming(ui.mode, s.s.seq.length);
    const step = Math.floor(s.t / (on + off));
    const within = s.t - step * (on + off);
    if (step >= s.s.seq.length) {
      s.phase = 'input';
      s.lastIndex = 0;
      return;
    }
    const tile = s.s.seq[step];
    if (within < on) {
      s.lit[tile] = 1;
      if (step !== s.step) {
        s.step = step;
        playNote(tile, on * 0.95);
      }
    }
  } else if (s.phase === 'success') {
    s.t -= dt;
    if (s.t <= 0) {
      nextRound(s.s);
      s.phase = 'show';
      s.t = -0.35;
      s.step = -1;
    }
  } else if (s.phase === 'retry') {
    s.t -= dt;
    if (s.t <= 0) {
      s.phase = 'show';
      s.t = -0.2;
      s.step = -1;
    }
  } else if (s.phase === 'fail') {
    s.t -= dt;
    if (s.hint >= 0) s.lit[s.hint] = 0.55 + 0.45 * Math.abs(Math.sin(s.t * 6));
    if (s.t <= 0) finish();
  }
}

function renderSimon(ctx) {
  const s = sim;
  const L = simonLayout();
  const w = W();
  const mode = simonSettings(ui.mode);
  text(ctx, `Round ${s.s.seq.length}`, w / 2, 26, { size: w < 560 ? 20 : 24 });
  text(ctx, `Best ${bestFor('simon') ?? 0}`, w / 2, 54, { size: 16, weight: 700, color: C.muted });
  if (mode.mistakes > 0) {
    const left = s.s.mistakesLeft;
    text(ctx, left > 0 ? 'Spare try' : 'No spare', w - 18, 26, { size: 15, weight: 700, color: C.muted, align: 'right' });
    text(ctx, left > 0 ? '💛' : '🤍', w - 18, 54, { size: 22, align: 'right', font: EMOJI_FONT });
  }

  L.tiles.forEach((T, i) => {
    const lit = s.lit[i];
    const grow = reduced ? 0 : lit * 6;
    const x = T.x - grow / 2;
    const y = T.y - grow / 2;
    const sz = T.w + grow;
    ctx.save();
    if (lit > 0.05) {
      ctx.shadowColor = TILE_COLORS[i];
      ctx.shadowBlur = 30 * lit;
    }
    ctx.fillStyle = TILE_COLORS[i];
    ctx.globalAlpha = 0.32 + 0.68 * lit;
    rr(ctx, x, y, sz, sz, sz * 0.22);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = TILE_COLORS[i];
    ctx.lineWidth = 3;
    rr(ctx, x, y, sz, sz, sz * 0.22);
    ctx.stroke();
    if (lit > 0.3) {
      ctx.fillStyle = `rgb(255 255 255 / ${Math.round(lit * 35)}%)`;
      rr(ctx, x + sz * 0.12, y + sz * 0.1, sz * 0.76, sz * 0.22, sz * 0.11);
      ctx.fill();
    }
    text(ctx, String(i + 1), T.cx, T.cy - T.w * 0.06, { size: T.w * 0.36, color: lit > 0.4 ? '#0d1b2a' : '#ffffff' });
    text(ctx, TILE_ARROWS[i], T.cx, T.cy + T.w * 0.28, { size: T.w * 0.18, weight: 700, color: lit > 0.4 ? '#0d1b2a' : 'rgb(255 255 255 / 75%)' });
  });

  // centre status
  const r = L.s * 0.48;
  ctx.fillStyle = 'rgb(13 27 42 / 92%)';
  ctx.beginPath();
  ctx.arc(L.cx, L.cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgb(255 255 255 / 20%)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const msg = { show: 'Watch', input: 'Your turn', success: 'Yes!', retry: 'Oops!', fail: 'Oh no!' }[s.phase];
  const sub = {
    show: `${s.s.seq.length} note${s.s.seq.length > 1 ? 's' : ''}`,
    input: `${s.s.index} / ${s.s.seq.length}`,
    success: 'One more…',
    retry: 'Try again',
    fail: 'This one'
  }[s.phase];
  const fs = Math.max(14, r * 0.34);
  text(ctx, msg, L.cx, L.cy - fs * 0.35, { size: fs, color: s.phase === 'fail' ? C.danger : s.phase === 'input' ? C.accent2 : C.text });
  text(ctx, sub, L.cx, L.cy + fs * 0.7, { size: fs * 0.62, weight: 600, color: C.muted });
}

// ---------------------------------------------------------------- title screen
function renderTitle(ctx) {
  const L = titleLayout();
  const w = W();
  text(ctx, 'Choose a game', w / 2, 40, { size: 30 });
  text(ctx, ui.mode === 'pro' ? 'Pro Mode' : 'Kid Mode', w / 2, 72, { size: 16, weight: 700, color: ui.mode === 'pro' ? C.accent : C.accent2 });

  for (const g of ['memory', 'simon']) {
    const r = L.cards[g];
    const sel = game === g;
    ctx.save();
    if (sel) {
      ctx.shadowColor = C.accent;
      ctx.shadowBlur = 22;
    }
    ctx.fillStyle = sel ? '#21486b' : 'rgb(27 58 87 / 70%)';
    rr(ctx, r.x, r.y, r.w, r.h, 20);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = sel ? C.accent : 'rgb(255 255 255 / 18%)';
    ctx.lineWidth = sel ? 4 : 2;
    rr(ctx, r.x, r.y, r.w, r.h, 20);
    ctx.stroke();

    const best = bestFor(g);
    const s = memorySettings(ui.mode);
    const desc = g === 'memory' ? `${s.cols}×${s.rows} cards · ${fmtTime(s.time)}` : ui.mode === 'pro' ? 'Fast · no spare tries' : 'Slower · 1 spare try';
    if (L.wide) {
      drawGameIcon(ctx, g, r.x + r.w / 2, r.y + 70, 54);
      text(ctx, GAMES[g], r.x + r.w / 2, r.y + 138, { size: 24 });
      text(ctx, desc, r.x + r.w / 2, r.y + 166, { size: 15, weight: 600, color: C.muted });
      text(ctx, `Best: ${best ?? '—'}`, r.x + r.w / 2, r.y + 192, { size: 16, weight: 800, color: C.accent3 });
    } else {
      drawGameIcon(ctx, g, r.x + 62, r.y + r.h / 2, 40);
      const tx = r.x + 124;
      text(ctx, GAMES[g], tx, r.y + 34, { size: 21, align: 'left' });
      text(ctx, desc, tx, r.y + 62, { size: 14, weight: 600, color: C.muted, align: 'left' });
      text(ctx, `Best: ${best ?? '—'}`, tx, r.y + 90, { size: 15, weight: 800, color: C.accent3, align: 'left' });
    }
  }

  const dim = game !== 'memory';
  ctx.globalAlpha = dim ? 0.45 : 1;
  text(ctx, 'Memory theme', w / 2, L.chips[0].y - 14, { size: 14, weight: 700, color: C.muted });
  for (const c of L.chips) {
    const sel = c.id === themeId;
    ctx.fillStyle = sel ? C.accent3 : 'rgb(255 255 255 / 10%)';
    rr(ctx, c.x, c.y, c.w, c.h, 28);
    ctx.fill();
    const th = THEMES[c.id];
    const narrow = c.w < 120;
    emoji(ctx, th.icon, c.x + (narrow ? c.w / 2 : 30), c.y + (narrow ? 20 : c.h / 2), narrow ? 22 : 26);
    text(ctx, th.name, narrow ? c.x + c.w / 2 : c.x + 52, narrow ? c.y + 44 : c.y + c.h / 2, { size: narrow ? 13 : 17, align: narrow ? 'center' : 'left', color: sel ? '#0d1b2a' : C.text });
  }
  ctx.globalAlpha = 1;

  const p = L.play;
  const pulse = reduced ? 0 : Math.sin(clock * 3) * 3;
  const grd = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
  grd.addColorStop(0, C.accent);
  grd.addColorStop(1, '#ff5f6d');
  ctx.fillStyle = grd;
  rr(ctx, p.x - pulse, p.y - pulse / 2, p.w + pulse * 2, p.h + pulse, 33);
  ctx.fill();
  text(ctx, `Play ${game === 'memory' ? 'Memory' : 'Pattern'}`, p.x + p.w / 2, p.y + p.h / 2, { size: 24, color: '#1a0d00' });
  if (H() - (p.y + p.h) > 40) text(ctx, 'Enter to play · ← → game · ↑ ↓ theme', w / 2, p.y + p.h + 26, { size: 13, weight: 600, color: C.muted });
}

function drawGameIcon(ctx, g, x, y, size) {
  if (g === 'memory') {
    const cw = size * 0.62;
    const chh = cw * 1.12;
    [-1, 0, 1].forEach((k, i) => {
      ctx.save();
      ctx.translate(x + k * cw * 0.72, y + Math.abs(k) * 4);
      ctx.rotate(k * 0.18);
      ctx.fillStyle = i === 1 ? '#fff8ec' : '#2a5a86';
      rr(ctx, -cw / 2, -chh / 2, cw, chh, 8);
      ctx.fill();
      if (i === 1) emoji(ctx, THEMES[themeId].icon, 0, 0, cw * 0.62);
      else spark(ctx, 0, 0, cw * 0.26, C.accent3);
      ctx.restore();
    });
  } else {
    const s = size * 0.42;
    const d = s * 1.08;
    [[0, -d], [d, 0], [0, d], [-d, 0]].forEach(([dx, dy], i) => {
      const lit = Math.floor(clock * 2.2) % 4 === i && !reduced;
      ctx.fillStyle = TILE_COLORS[i];
      ctx.globalAlpha = lit ? 1 : 0.55;
      rr(ctx, x + dx - s / 2, y + dy - s / 2, s, s, s * 0.24);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- input
function onDir(dir) {
  if (state === 'ready') {
    if (dir === 'left' || dir === 'right') selectGame(dir === 'left' ? 'memory' : 'simon');
    else {
      const i = THEME_IDS.indexOf(themeId);
      selectTheme(THEME_IDS[(i + (dir === 'down' ? 1 : THEME_IDS.length - 1)) % THEME_IDS.length]);
    }
    return;
  }
  if (state !== 'playing') return;
  if (game === 'memory' && mem) {
    kbd = true;
    const L = boardLayout();
    mem.cursor = moveCursor(mem.cursor, dir, L.cols, L.rows);
  } else if (game === 'simon') simonPress(KEY_TILE[dir]);
}

for (const d of ['up', 'down', 'left', 'right']) input.on(d, () => onDir(d));
input.on('select', () => {
  if (state === 'ready') start();
  else if (state === 'playing' && game === 'memory') {
    kbd = true;
    memoryFlip(mem.cursor);
  }
});
for (let i = 1; i <= 4; i++) {
  input.on(`tile${i}`, () => {
    if (state === 'playing' && game === 'simon') simonPress(KEY_TILE[`tile${i}`]);
  });
}
input.on('menu', () => {
  if (state === 'playing') toMenu();
});

input.on('pointerdown', ({ x, y }) => {
  if (state === 'ready') {
    const L = titleLayout();
    if (hit(L.play, x, y)) return start();
    for (const g of ['memory', 'simon']) {
      if (hit(L.cards[g], x, y)) {
        if (game === g) return start();
        return selectGame(g);
      }
    }
    for (const c of L.chips) {
      if (hit(c, x, y)) {
        selectGame('memory');
        return selectTheme(c.id);
      }
    }
    return;
  }
  if (state !== 'playing') return;
  if (hit(menuBtn(), x, y)) return toMenu();
  if (game === 'memory' && mem) {
    kbd = false;
    const L = boardLayout();
    for (let i = 0; i < mem.g.cards.length; i++) {
      if (hit(L.rect(i), x, y)) return memoryFlip(i);
    }
    if (mem.phase === 'peek') mem.phase = 'play';
  } else if (game === 'simon') {
    const L = simonLayout();
    L.tiles.forEach((T, i) => hit(T, x, y) && simonPress(i));
  }
});

// ---------------------------------------------------------------- kit hooks
ui.bind({
  canPause: () => state === 'playing',
  onPause: () => engine.pause(),
  onResume: () => engine.resume(),
  onRestart: () => start(game),
  onModeChange: () => toMenu()
});

kit.expose({
  getState: () => ({
    state,
    game,
    theme: themeId,
    mode: ui.mode,
    score: game === 'memory' ? mem?.g.points ?? 0 : sim ? simonScore(sim.s) : 0,
    phase: (game === 'memory' ? mem?.phase : sim?.phase) ?? null,
    timeLeft: mem ? Math.round(mem.timeLeft * 10) / 10 : null,
    pairs: mem ? `${mem.g.matches}/${mem.g.pairs}` : null,
    sequence: sim ? sim.s.seq.length : null
  }),
  forceGameOver: () => {
    if (state === 'ready') start();
    if (state !== 'playing') return false;
    finish();
    return true;
  }
});

// ---------------------------------------------------------------- loop
function update(dt) {
  clock += dt;
  fx.update(dt);
  if (state === 'playing' || state === 'over') {
    if (game === 'memory' && mem) {
      if (state === 'playing') updateMemory(dt);
    } else if (sim && state === 'playing') updateSimon(dt);
  }
}

function render(ctx, view) {
  VIEW = view;
  const g = ctx.createLinearGradient(0, 0, view.width * 0.4, view.height);
  g.addColorStop(0, C.bg2);
  g.addColorStop(1, C.bg);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.width, view.height);
  // soft background sparks
  for (let i = 0; i < 9; i++) {
    const px = ((i * 137.5) % 100) / 100;
    const py = ((i * 61.8 + 23) % 100) / 100;
    const tw = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.8 + i);
    ctx.globalAlpha = 0.08 + 0.08 * tw;
    spark(ctx, px * view.width, py * view.height, 10 + (i % 3) * 6, i % 2 ? C.accent2 : C.accent3);
  }
  ctx.globalAlpha = 1;

  const o = fx.shakeOffset();
  ctx.save();
  ctx.translate(o.x, o.y);
  if (state === 'ready') renderTitle(ctx);
  else if (game === 'memory' && mem) renderMemory(ctx);
  else if (sim) renderSimon(ctx);
  if (state !== 'ready') {
    // Menu button (back to the start screen)
    const b = menuBtn();
    ctx.fillStyle = 'rgb(255 255 255 / 12%)';
    rr(ctx, b.x, b.y, b.w, b.h, 14);
    ctx.fill();
    text(ctx, b.w > 80 ? '☰ Menu' : '☰', b.x + b.w / 2, b.y + b.h / 2, { size: b.w > 80 ? 17 : 24, weight: 700 });
  }
  fx.draw(ctx);
  ctx.restore();
}

engine.start();
