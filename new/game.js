// Mindspark: Memory Match & Pattern Cascade. Screens, input and kit wiring.
// Pure rules live in ./logic.js and the card art in ./emblems.js (both unit-tested). Two games:
//   Memory Match    turn over tarot cards to find the pairs (Kid 4x3, Pro 6x4), timed or untimed
//   Pattern Cascade repeat a growing sequence of four musical arcana (Simon-style)
// The table is plain HTML: every card and arcanum is a real <button>, so mouse, touch, keyboard
// and screen readers all work the same way. The flip is a CSS 3D turn (instant under reduced motion).
import config from './arcade.config.js';
import { bootArcade } from '../shared/arcade.js';
import { advance, STEP } from '../shared/engine.js';
import {
  THEMES, THEME_IDS, memorySettings, buildDeck, createMemory, flipCard, hideMismatch, moveCursor,
  memoryFinalScore, timeBonus, tickTimer, TILE_COUNT, TILE_NOTES, replayTiming, createSimon, pressTile,
  nextRound, simonScore, simonSettings, KEY_TILE, normalizeClock, tickElapsed, readRecord, updateRecords,
  formatClock, formatRecordTime
} from './logic.js';
import { EMBLEMS, emblemSvg, cardBackSvg, cardFaceSvg } from './emblems.js';

const kit = bootArcade(config);
registerRootServiceWorker();
const { ui, audio, scores, store } = kit;
const root = document.getElementById('game');
const announcer = document.getElementById('announce');
const btnPause = document.getElementById('btn-pause');
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionQuery.matches;
motionQuery.addEventListener?.('change', (e) => (reduced = e.matches));

const GAMES = { memory: 'Memory Match', simon: 'Pattern Cascade' };
/** The four Pattern arcana, clockwise from the top (tile 1 = Sun ... tile 4 = Leaf). */
const ARCANA = ['sun', 'moon', 'star', 'leaf'];
const ARROW_PATHS = ['M12 19V5m-6 6 6-6 6 6', 'M5 12h14m-6-6 6 6-6 6', 'M12 5v14m-6-6 6 6 6-6', 'M19 12H5m6-6-6 6 6 6'];
const CARD_BACK = cardBackSvg();
const MENU_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------------------------------------------------------------- state
let state = 'ready'; // ready | playing | over
let game = store.get('game') === 'simon' ? 'simon' : 'memory';
let themeId = THEME_IDS.includes(store.get('theme')) ? store.get('theme') : 'animals';
let clockStyle = normalizeClock(store.get('clock'));
let mem = null; // Memory run
let sim = null; // Pattern run
let paused = false;
let els = {}; // live element references for the current screen

// ---------------------------------------------------------------- small helpers
function h(tag, attrs = {}, html = '') {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  if (html) e.innerHTML = html;
  return e;
}

let lastAnnounce = '';
function announce(msg) {
  if (!announcer || !msg) return;
  // Re-announce identical messages by toggling a trailing space.
  announcer.textContent = msg === lastAnnounce ? `${msg} ` : msg;
  lastAnnounce = msg;
}

function bestFor(g) {
  return g === 'simon' ? scores.getBest(ui.mode, 'simon') : scores.getBest(ui.mode);
}

function memoryRecords(mode = ui.mode) {
  return { moves: readRecord(store.get(`record:moves:${mode}`)), time: readRecord(store.get(`record:time:${mode}`)) };
}

function modeLabel() {
  return ui.mode === 'pro' ? 'Pro Mode' : 'Kid Mode';
}

function memorySummary() {
  const s = memorySettings(ui.mode);
  const parts = [`${s.cols * s.rows} cards`, clockStyle === 'untimed' ? 'untimed' : `${formatClock(s.time)} on the clock`];
  parts.push(s.peek > 0 ? 'a short peek first' : 'no peek');
  return parts.join(' · ');
}

function simonSummary() {
  return ui.mode === 'pro' ? 'Quick replay that speeds up · no spare tries' : 'Slow replay · one spare try per game';
}

function setState(s) {
  state = s;
  if (btnPause) btnPause.disabled = s !== 'playing';
}

function stat(label, key, value) {
  return `<div class="stat"><span class="stat-label">${label}</span><span class="stat-value" data-${key}>${value}</span></div>`;
}

function menuButton() {
  return h('button', { type: 'button', class: 'btn hud-menu', 'aria-label': 'Back to the start screen (M)', title: 'Back to the start screen (M)', onclick: () => toMenu() }, `${MENU_ICON}<span class="hud-menu-label">Menu</span>`);
}

// ---------------------------------------------------------------- screens
function show(screen) {
  root.replaceChildren(screen);
  root.dataset.screen = state === 'ready' ? 'lobby' : game;
}

function renderLobby() {
  const best = bestFor(game);
  const screen = h('section', { class: 'lobby', 'aria-labelledby': 'lobby-title' });

  // The spread: two game cards standing on the table.
  const spread = h('div', { class: 'spread', role: 'group', 'aria-label': 'Choose a game' });
  const icon = THEMES[themeId].icon;
  const memArt = `<span class="mini-fan" aria-hidden="true"><span class="mini mini-l">${CARD_BACK}</span><span class="mini mini-c">${cardFaceSvg(icon)}</span><span class="mini mini-r">${CARD_BACK}</span></span>`;
  const simArt = `<span class="mini-cross" aria-hidden="true">${ARCANA.map((id, i) => `<span class="mini-arcanum tone-${EMBLEMS[id].tone} a${i}">${emblemSvg(id, 'emblem')}</span>`).join('')}</span>`;
  for (const [g, art, line] of [
    ['memory', memArt, 'Turn two cards at a time and find every pair.'],
    ['simon', simArt, 'Watch the arcana light up, then play the tune back.']
  ]) {
    spread.append(
      h('button', { type: 'button', class: 'game-card', 'data-game': g, 'aria-pressed': String(game === g), onclick: () => selectGame(g) },
        `<span class="game-art">${art}</span><span class="game-name">${GAMES[g]}</span><span class="game-line">${line}</span>`)
    );
  }

  // The reading panel: options, records and the one primary action.
  const panel = h('div', { class: 'lobby-panel' });
  panel.append(
    h('h2', { id: 'lobby-title', class: 'lobby-title', text: GAMES[game] }),
    h('p', { class: 'lobby-summary', text: `${modeLabel()} · ${game === 'memory' ? memorySummary() : simonSummary()}` })
  );
  if (game === 'memory') {
    const deck = h('div', { class: 'option', role: 'group', 'aria-labelledby': 'deck-label' }, '<span class="option-label" id="deck-label">Deck</span>');
    const chips = h('div', { class: 'chips' });
    for (const id of THEME_IDS) {
      chips.append(h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === themeId), onclick: () => selectTheme(id) }, `${emblemSvg(THEMES[id].icon, 'chip-icon')}<span>${THEMES[id].name}</span>`));
    }
    deck.append(chips);
    const clock = h('div', { class: 'option', role: 'group', 'aria-labelledby': 'clock-label' }, '<span class="option-label" id="clock-label">Clock</span>');
    const clockChips = h('div', { class: 'chips' });
    for (const [id, name] of [['timed', 'Timed'], ['untimed', 'Untimed']]) {
      clockChips.append(h('button', { type: 'button', class: 'chip chip-text', 'aria-pressed': String(id === clockStyle), onclick: () => selectClock(id) }, `<span>${name}</span>`));
    }
    clock.append(clockChips);
    panel.append(deck, clock);
    if (clockStyle === 'untimed') panel.append(h('p', { class: 'option-note', text: 'No countdown: play at your own pace. Untimed games set move and time records but not the best score.' }));
  } else {
    panel.append(h('p', { class: 'option-note', text: 'Each arcanum sings its own note. Watch and listen, then press them in the same order. Every round adds one more.' }));
  }

  // Records
  const rec = h('dl', { class: 'records', 'aria-label': `Your records, ${modeLabel()}` });
  const rows = [];
  if (game === 'memory') {
    const r = memoryRecords();
    rows.push(['Best score', best ?? '—'], ['Fewest moves', r.moves ?? '—'], ['Fastest clear', r.time ? formatRecordTime(r.time) : '—']);
    if (best === null && !r.moves) rec.dataset.empty = 'Clear a board to set your first records.';
  } else {
    rows.push(['Best', best ? `${best} ${best === 1 ? 'round' : 'rounds'}` : '—']);
    if (!best) rec.dataset.empty = 'Repeat your first pattern to set a record.';
  }
  rec.innerHTML = rows.map(([k, v]) => `<div class="record"><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  panel.append(rec);
  if (rec.dataset.empty) panel.append(h('p', { class: 'records-empty', text: rec.dataset.empty }));

  panel.append(
    h('button', { type: 'button', class: 'btn btn-primary btn-play', onclick: () => start() }, `<span>Play ${GAMES[game]}</span>`),
    h('p', { class: 'lobby-keys', text: game === 'memory' ? 'Keyboard: Enter plays · ← → choose a game · ↑ ↓ choose a deck' : 'Keyboard: Enter plays · ← → choose a game' })
  );
  screen.append(spread, panel);
  show(screen);
}

// ---------------------------------------------------------------- flow
function toMenu() {
  setState('ready');
  mem = null;
  sim = null;
  renderLobby();
  ui.focusGame();
}

function selectGame(g) {
  if (g === game) return;
  game = g;
  store.set('game', g);
  audio.sfx.click();
  renderLobby();
  root.querySelector(`.game-card[data-game="${g}"]`)?.focus({ preventScroll: true });
}

function selectTheme(id) {
  if (id === themeId) return;
  themeId = id;
  store.set('theme', id);
  audio.sfx.click();
  const focusedIdx = [...root.querySelectorAll('.chip')].indexOf(document.activeElement);
  renderLobby();
  if (focusedIdx >= 0) root.querySelectorAll('.chip')[focusedIdx]?.focus({ preventScroll: true });
}

function selectClock(id) {
  if (id === clockStyle) return;
  clockStyle = id;
  store.set('clock', id);
  audio.sfx.click();
  const focusedIdx = [...root.querySelectorAll('.chip')].indexOf(document.activeElement);
  renderLobby();
  if (focusedIdx >= 0) root.querySelectorAll('.chip')[focusedIdx]?.focus({ preventScroll: true });
}

function start(g = game) {
  game = g;
  store.set('game', g);
  paused = false;
  setState('playing');
  if (g === 'memory') startMemory();
  else startSimon();
  audio.sfx.start();
  ui.focusGame();
}

function finish() {
  if (state !== 'playing') return;
  setState('over');
  let score;
  let result;
  let title;
  let details;
  if (game === 'memory') {
    const g = mem.g;
    const won = g.matches === g.pairs;
    const timed = mem.clock === 'timed';
    score = memoryFinalScore({ points: g.points, won, timeLeft: timed ? mem.timeLeft : 0 });
    if (timed) result = scores.submit(score, ui.mode); // familyArcade:memory-cascade:best:<kid|pro>
    else result = { best: scores.getBest(ui.mode), isNew: false };
    const prev = memoryRecords();
    const rec = updateRecords(prev, { won, moves: g.moves, seconds: mem.elapsed });
    if (rec.newMoves) store.set(`record:moves:${ui.mode}`, String(rec.moves));
    if (rec.newTime) store.set(`record:time:${ui.mode}`, String(rec.time));
    title = won ? 'Board cleared!' : "Time's up!";
    details = [
      ['Deck', THEMES[mem.theme].name],
      ['Pairs found', `${g.matches} of ${g.pairs}`],
      ['Moves', rec.newMoves ? `${g.moves} · new record` : g.moves],
      ['Time', won ? `${formatRecordTime(mem.elapsed)}${rec.newTime ? ' · new record' : ''}` : formatClock(mem.elapsed)]
    ];
    if (timed) details.push(['Time bonus', won ? timeBonus(mem.timeLeft) : 0]);
    else details.push(['Clock', 'Untimed (best score counts timed games)']);
    details.push(['Best streak', g.bestStreak]);
    if (!rec.newMoves && rec.moves) details.push(['Fewest moves', rec.moves]);
    if (!rec.newTime && rec.time) details.push(['Fastest clear', formatRecordTime(rec.time)]);
  } else {
    score = simonScore(sim.s);
    result = scores.submit(score, ui.mode, 'simon'); // familyArcade:memory-cascade:best:simon:<kid|pro>
    title = 'Pattern ended';
    details = [
      ['Rounds completed', sim.s.rounds],
      ['Longest pattern', `${sim.s.rounds} ${sim.s.rounds === 1 ? 'note' : 'notes'}`]
    ];
  }
  result.isNew ? audio.sfx.highScore() : audio.sfx.gameOver();
  ui.showGameOver({ score, best: result.best, isNew: result.isNew, title, details, onPlayAgain: () => start(game) });
}

// ---------------------------------------------------------------- Memory Match
function boardShape() {
  const s = memorySettings(ui.mode);
  const b = els.board;
  const portrait = b ? b.clientWidth < b.clientHeight : innerWidth < innerHeight;
  return { cols: portrait ? s.rows : s.cols, rows: portrait ? s.cols : s.rows };
}

function layoutBoard() {
  const b = els.board;
  if (!b || !mem) return;
  const { cols, rows } = boardShape();
  const W = b.clientWidth;
  const H = b.clientHeight;
  const gap = Math.max(6, Math.min(16, Math.round(Math.min(W, H) / 50)));
  const ratio = 120 / 190;
  const cw = Math.max(40, Math.floor(Math.min((W - gap * (cols - 1)) / cols, ((H - gap * (rows - 1)) / rows) * ratio, 170)));
  b.style.setProperty('--cols', cols);
  b.style.setProperty('--cw', `${cw}px`);
  b.style.setProperty('--gap', `${gap}px`);
  b.setAttribute('aria-label', `Cards, ${cols} across and ${rows} down`);
  mem.cols = cols;
  mem.rows = rows;
}

function cardLabel(i) {
  const c = mem.g.cards[i];
  const name = EMBLEMS[c.face].name;
  if (c.matched) return `Card ${i + 1}: ${name}, matched`;
  if (c.faceUp || mem.phase === 'peek' || mem.phase === 'lost') return `Card ${i + 1}: ${name}, face up`;
  return `Card ${i + 1}: face down`;
}

function startMemory() {
  const s = memorySettings(ui.mode);
  const g = createMemory(buildDeck(themeId, (s.cols * s.rows) / 2));
  const n = g.cards.length;
  const stagger = Math.min(0.035, 0.5 / n);
  const dealTime = reduced ? 0 : (n - 1) * stagger + 0.45;
  mem = {
    g,
    theme: themeId,
    clock: clockStyle,
    timeLimit: s.time,
    timeLeft: s.time,
    elapsed: 0,
    phase: dealTime > 0 ? 'deal' : s.peek > 0 ? 'peek' : 'play',
    t: dealTime > 0 ? dealTime : s.peek,
    peek: s.peek,
    hideT: 0,
    cursor: 0,
    cols: s.cols,
    rows: s.rows,
    lastSec: -1,
    shown: ''
  };

  const timed = clockStyle === 'timed';
  const screen = h('section', { class: 'screen board-screen', 'aria-label': `Memory Match, ${THEMES[themeId].name} deck` });
  const hud = h('div', { class: 'hud' });
  hud.append(menuButton());
  hud.append(h('div', { class: 'hud-stats' }, stat('Pairs', 'pairs', `0 of ${g.pairs}`) + stat('Moves', 'moves', '0') + stat('Score', 'score', '0')));
  hud.append(h('div', { class: `hud-clock${timed ? '' : ' is-untimed'}` }, `<span class="stat-label">${timed ? 'Time left' : 'Time'}</span><span class="clock" data-clock>${timed ? formatClock(s.time) : '0:00'}</span>${timed ? '<span class="clock-bar" aria-hidden="true"><span class="clock-fill" data-fill></span></span>' : ''}`));
  const note = h('div', { class: 'hud-note' });
  const board = h('div', { class: `board${dealTime > 0 ? ' is-dealing' : ''}`, role: 'group' });
  g.cards.forEach((c, i) => {
    const card = h('button', { type: 'button', class: 'card', 'data-i': i, tabindex: i === 0 ? '0' : '-1', 'aria-label': `Card ${i + 1}: face down`, onclick: () => cardPressed(i) },
      `<span class="card-turn"><span class="card-side card-back">${CARD_BACK}</span><span class="card-side card-face">${cardFaceSvg(c.face)}</span></span><span class="card-gild" aria-hidden="true"></span>`);
    card.style.setProperty('--d', `${(i * stagger).toFixed(3)}s`);
    card.style.setProperty('--i', i);
    board.append(card);
  });
  screen.append(hud, note, board);
  els = {
    screen,
    board,
    note,
    cards: [...board.children],
    pairs: hud.querySelector('[data-pairs]'),
    moves: hud.querySelector('[data-moves]'),
    score: hud.querySelector('[data-score]'),
    clockWrap: hud.querySelector('.hud-clock'),
    clock: hud.querySelector('[data-clock]'),
    fill: hud.querySelector('[data-fill]')
  };
  show(screen);
  layoutBoard();
  if (dealTime > 0) {
    // Every card flies in from the deck at the bottom centre of the table.
    const br = board.getBoundingClientRect();
    els.cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--dx', `${Math.round(br.left + br.width / 2 - (r.left + r.width / 2))}px`);
      card.style.setProperty('--dy', `${Math.round(br.bottom - (r.top + r.height / 2))}px`);
      card.style.setProperty('--rot', `${((i % 5) - 2) * 6}deg`);
    });
  }
  syncMemory();
  setNote();
  announce(s.peek > 0 ? `${THEMES[themeId].name} deck dealt. Remember the cards before they turn over.` : `${THEMES[themeId].name} deck dealt, ${g.cards.length} cards. Find the pairs.`);
}

function setNote(msg, cls = '') {
  if (!els.note) return;
  if (mem?.phase === 'peek') {
    els.note.className = 'hud-note is-peek';
    els.note.innerHTML = `<span>Remember the cards · <span data-peek>${Math.max(1, Math.ceil(mem.t))}</span></span>`;
    els.note.append(h('button', { type: 'button', class: 'btn btn-small', onclick: () => endPeek() }, 'Start now'));
    return;
  }
  els.note.className = `hud-note ${cls}`;
  els.note.textContent = msg ?? (mem?.phase === 'deal' ? 'Dealing…' : mem?.g.moves === 0 && mem?.g.first === null ? 'Turn over any two cards.' : '');
}

function endPeek() {
  if (!mem || mem.phase !== 'peek') return;
  mem.phase = 'play';
  syncMemory();
  setNote();
  announce('The cards are face down. Find the pairs.');
}

function cardPressed(i) {
  if (state !== 'playing' || !mem || ui.paused) return;
  mem.cursor = i;
  memoryFlip(i);
}

function floatPoints(i, text) {
  const card = els.cards[i];
  if (!card || !els.screen) return;
  const sr = els.screen.getBoundingClientRect();
  const r = card.getBoundingClientRect();
  const f = h('span', { class: 'float-points', 'aria-hidden': 'true', text });
  f.style.left = `${r.left - sr.left + r.width / 2}px`;
  f.style.top = `${r.top - sr.top + r.height * 0.2}px`;
  els.screen.append(f);
  setTimeout(() => f.remove(), 900);
}

function memoryFlip(i) {
  if (!mem) return;
  if (mem.phase === 'peek') return endPeek();
  if (mem.phase !== 'play') return;
  const r = flipCard(mem.g, i);
  if (r.type === 'ignored') return;
  mem.cursor = i;
  const name = EMBLEMS[mem.g.cards[i].face].name;
  if (r.type === 'first') {
    audio.sfx.flip(true);
    mem.hideT = 0;
    setNote('Now turn over a second card.');
    announce(`${name}.`);
  } else if (r.type === 'match') {
    audio.sfx.match(1 + Math.min(r.streak - 1, 6) * 0.06);
    for (const k of [r.a, r.b]) {
      const el = els.cards[k];
      el.classList.remove('is-gilding');
      void el.offsetWidth; // restart the settle animation
      el.classList.add('is-gilding');
    }
    floatPoints(r.b, `+${r.points}`);
    const streakText = r.streak > 1 ? ` · ${r.streak} in a row` : '';
    setNote(`A pair of ${name.toLowerCase()} cards · +${r.points}${streakText}`, 'is-match');
    announce(`Match: ${name}. ${mem.g.matches} of ${mem.g.pairs} pairs.${r.streak > 1 ? ` ${r.streak} in a row.` : ''}`);
    if (r.done) {
      mem.phase = 'won';
      mem.t = reduced ? 0.8 : 1.4;
      els.board.classList.add('is-won');
      setNote('Every pair found', 'is-match');
      audio.sfx.levelUp();
    }
  } else if (r.type === 'mismatch') {
    audio.tone({ freq: 330, to: 220, dur: 0.18, type: 'triangle', vol: 0.3 });
    mem.hideT = memorySettings(ui.mode).mismatchDelay;
    const other = EMBLEMS[mem.g.cards[r.a].face].name;
    setNote(`${other} and ${name} don't match. Remember where they are.`, 'is-miss');
    announce(`${name}. No match with ${other}.`);
  }
  syncMemory();
}

function syncMemory() {
  const m = mem;
  if (!m || !els.cards) return;
  const pending = new Set(m.g.pending || []);
  m.g.cards.forEach((c, i) => {
    const el = els.cards[i];
    const up = c.faceUp || c.matched || m.phase === 'peek' || m.phase === 'lost';
    el.classList.toggle('is-up', up);
    el.classList.toggle('is-matched', c.matched);
    el.classList.toggle('is-miss', pending.has(i));
    el.setAttribute('aria-label', cardLabel(i));
    if (c.matched) el.setAttribute('aria-disabled', 'true');
    else el.removeAttribute('aria-disabled');
  });
  els.pairs.textContent = `${m.g.matches} of ${m.g.pairs}`;
  els.moves.textContent = String(m.g.moves);
  els.score.textContent = String(m.g.points);
  els.board.classList.toggle('is-lost', m.phase === 'lost');
}

function focusCursor() {
  if (!mem || !els.cards) return;
  els.cards.forEach((el, i) => el.setAttribute('tabindex', i === mem.cursor ? '0' : '-1'));
  els.cards[mem.cursor]?.focus({ preventScroll: true });
}

function updateClockText() {
  const m = mem;
  const timed = m.clock === 'timed';
  const shown = timed ? formatClock(m.timeLeft) : formatClock(Math.floor(m.elapsed));
  if (shown !== m.shown) {
    m.shown = shown;
    els.clock.textContent = shown;
  }
  if (timed && els.fill) {
    els.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, m.timeLeft / m.timeLimit)).toFixed(4)})`;
    const low = m.timeLeft <= 10 && m.phase === 'play';
    if (els.clockWrap.classList.contains('is-low') !== low) els.clockWrap.classList.toggle('is-low', low);
  }
}

function updateMemory(dt) {
  const m = mem;
  if (m.phase === 'deal') {
    m.t -= dt;
    if (m.t <= 0) {
      els.board.classList.remove('is-dealing');
      m.phase = m.peek > 0 ? 'peek' : 'play';
      m.t = m.peek;
      syncMemory();
      setNote();
    }
  } else if (m.phase === 'peek') {
    const before = Math.ceil(m.t);
    m.t -= dt;
    if (m.t <= 0) endPeek();
    else if (Math.ceil(m.t) !== before) {
      const p = els.note.querySelector('[data-peek]');
      if (p) p.textContent = String(Math.ceil(m.t));
    }
  } else if (m.phase === 'play') {
    m.elapsed = tickElapsed(m.elapsed, dt);
    if (m.clock === 'timed') {
      const r = tickTimer(m.timeLeft, dt);
      m.timeLeft = r.timeLeft;
      const sec = Math.ceil(m.timeLeft);
      if (sec !== m.lastSec) {
        m.lastSec = sec;
        if (sec <= 10 && sec > 0) audio.tone({ freq: 1250, dur: 0.035, type: 'square', vol: 0.12 });
        if (sec === 10) announce('10 seconds left.');
      }
      if (r.expired) {
        m.phase = 'lost';
        m.t = 1.6;
        hideMismatch(m.g);
        audio.sfx.hit();
        setNote("Time's up. Here is where every card was.", 'is-miss');
        announce("Time's up.");
        syncMemory();
      }
    }
    if (m.hideT > 0) {
      m.hideT -= dt;
      if (m.hideT <= 0 && hideMismatch(m.g)) syncMemory();
    }
  } else {
    m.t -= dt;
    if (m.t <= 0) finish();
  }
  updateClockText();
}

// ---------------------------------------------------------------- Pattern Cascade
function startSimon() {
  sim = { s: createSimon(ui.mode), phase: 'show', t: -0.8, step: -1, showLit: -1, press: -1, pressT: 0, hint: -1, lastIndex: 0, litMask: '' };
  const screen = h('section', { class: 'screen pattern-screen', 'aria-label': 'Pattern Cascade' });
  const hud = h('div', { class: 'hud' });
  hud.append(menuButton());
  const kid = simonSettings(ui.mode).mistakes > 0;
  hud.append(h('div', { class: 'hud-stats' }, stat('Round', 'round', '1') + stat('Best', 'best', String(bestFor('simon') ?? 0)) + (kid ? stat('Spare try', 'spare', '1 left') : '')));
  hud.append(h('div', { class: 'hud-clock is-empty', 'aria-hidden': 'true' }));
  const board = h('div', { class: 'pattern', role: 'group', 'aria-label': 'Arcana' });
  ARCANA.forEach((id, i) => {
    const e = EMBLEMS[id];
    board.append(
      h('button', { type: 'button', class: `arcanum t${i} tone-${e.tone}`, 'data-tile': i, 'aria-label': `${e.name} (key ${i + 1})`, onpointerdown: (ev) => { if (ev.button === 0) { ev.preventDefault(); simonPress(i); } }, onclick: (ev) => { if (ev.detail === 0) simonPress(i); } },
        `<span class="arcanum-frame">${emblemSvg(id, 'arcanum-emblem')}<span class="arcanum-name">${e.name}</span><span class="arcanum-key" aria-hidden="true"><span>${i + 1}</span><svg viewBox="0 0 24 24" focusable="false"><path d="${ARROW_PATHS[i]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>`)
    );
  });
  board.append(h('div', { class: 'pattern-core', 'aria-hidden': 'true' }, '<span class="core-msg" data-msg>Watch</span><span class="core-sub" data-sub>1 note</span>'));
  screen.append(hud, h('div', { class: 'hud-note', text: '' }), board);
  els = {
    screen,
    board,
    note: screen.querySelector('.hud-note'),
    tiles: [...board.querySelectorAll('.arcanum')],
    msg: board.querySelector('[data-msg]'),
    sub: board.querySelector('[data-sub]'),
    round: hud.querySelector('[data-round]'),
    best: hud.querySelector('[data-best]'),
    spare: hud.querySelector('[data-spare]')
  };
  show(screen);
  layoutPattern();
  syncSimonText();
}

function layoutPattern() {
  const b = els.board;
  if (!b || !sim) return;
  const W = b.clientWidth;
  const H = b.clientHeight;
  const gap = Math.max(8, Math.min(18, Math.round(Math.min(W, H) / 40)));
  const ratio = 3 / 4; // arcana are tall cards
  const tw = Math.max(64, Math.floor(Math.min((W - gap * 2) / 3, ((H - gap * 2) / 3) * ratio, 190)));
  b.style.setProperty('--tw', `${tw}px`);
  b.style.setProperty('--th', `${Math.round(tw / ratio)}px`);
  b.style.setProperty('--tg', `${gap}px`);
}

function playNote(i, dur) {
  audio.tone({ freq: TILE_NOTES[i], dur, type: 'triangle', vol: 0.5, attack: 0.01 });
  audio.tone({ freq: TILE_NOTES[i], dur: dur * 0.8, type: 'sine', vol: 0.18, attack: 0.01 });
}

function simonPress(tile) {
  if (state !== 'playing' || !sim || sim.phase !== 'input' || ui.paused || paused) return;
  sim.press = tile;
  sim.pressT = 0.28;
  const r = pressTile(sim.s, tile);
  if (r === 'over') {
    audio.tone({ freq: 150, to: 80, dur: 0.4, type: 'sawtooth', vol: 0.25 });
    sim.hint = sim.s.seq[sim.lastIndex ?? 0];
    sim.phase = 'fail';
    sim.t = 1.6;
    els.tiles[tile].classList.add('is-wrong');
    announce(`Not ${EMBLEMS[ARCANA[tile]].name}. The next one was ${EMBLEMS[ARCANA[sim.hint]].name}.`);
  } else {
    playNote(tile, 0.3);
    sim.lastIndex = sim.s.index;
    if (r === 'complete') {
      sim.phase = 'success';
      sim.t = 0.85;
      audio.sfx.coin(1 + Math.min(sim.s.rounds, 12) * 0.03);
      announce(`Round ${sim.s.rounds} complete.`);
    } else if (r === 'retry') {
      audio.tone({ freq: 260, to: 200, dur: 0.25, type: 'triangle', vol: 0.3 });
      sim.phase = 'retry';
      sim.t = 1.4;
      els.tiles[tile].classList.add('is-wrong');
      announce('Not quite. You used your spare try: watch the same pattern again.');
    }
  }
  syncSimonText();
  syncSimonLit();
}

function syncSimonText() {
  const s = sim;
  const n = s.s.seq.length;
  const msg = { show: 'Watch', input: 'Your turn', success: 'Yes!', retry: 'Once more', fail: 'Not quite' }[s.phase];
  const sub = {
    show: `${n} ${n === 1 ? 'note' : 'notes'}`,
    input: `${s.s.index} of ${n}`,
    success: 'One more note next',
    retry: 'Same pattern again',
    fail: `It was the ${EMBLEMS[ARCANA[s.hint]]?.name ?? ''}`
  }[s.phase];
  if (els.msg.textContent !== msg) els.msg.textContent = msg;
  if (els.sub.textContent !== sub) els.sub.textContent = sub;
  els.board.dataset.phase = s.phase;
  els.round.textContent = String(n);
  if (els.spare) els.spare.textContent = s.s.mistakesLeft > 0 ? '1 left' : 'used';
}

function syncSimonLit() {
  const s = sim;
  let mask = '';
  for (let i = 0; i < TILE_COUNT; i++) {
    const lit = s.showLit === i || (s.press === i && s.pressT > 0);
    mask += lit ? '1' : '0';
  }
  mask += s.phase === 'fail' ? `h${s.hint}` : '';
  if (mask === s.litMask) return;
  s.litMask = mask;
  els.tiles.forEach((t, i) => {
    t.classList.toggle('is-lit', mask[i] === '1');
    t.classList.toggle('is-hint', s.phase === 'fail' && s.hint === i);
  });
}

function updateSimon(dt) {
  const s = sim;
  if (s.pressT > 0) s.pressT -= dt;
  const prevPhase = s.phase;
  if (s.phase === 'show') {
    s.t += dt;
    s.showLit = -1;
    if (s.t >= 0) {
      const { on, off } = replayTiming(ui.mode, s.s.seq.length);
      const step = Math.floor(s.t / (on + off));
      const within = s.t - step * (on + off);
      if (step >= s.s.seq.length) {
        s.phase = 'input';
        s.lastIndex = 0;
        announce('Your turn.');
      } else if (within < on) {
        const tile = s.s.seq[step];
        s.showLit = tile;
        if (step !== s.step) {
          s.step = step;
          playNote(tile, on * 0.95);
        }
      }
    }
  } else if (s.phase === 'success') {
    s.t -= dt;
    if (s.t <= 0) {
      nextRound(s.s);
      s.phase = 'show';
      s.t = -0.35;
      s.step = -1;
      announce(`Watch: ${s.s.seq.length} notes.`);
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
    if (s.t <= 0) finish();
  }
  if (s.phase !== prevPhase) {
    els.tiles.forEach((t) => s.phase !== 'fail' && t.classList.remove('is-wrong'));
    syncSimonText();
  } else if (s.phase === 'input') syncSimonText();
  syncSimonLit();
}

// ---------------------------------------------------------------- keyboard
const DIRS = { ArrowUp: 'up', KeyW: 'up', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left' };
const TILE_KEYS = { Digit1: 'tile1', Numpad1: 'tile1', Digit2: 'tile2', Numpad2: 'tile2', Digit3: 'tile3', Numpad3: 'tile3', Digit4: 'tile4', Numpad4: 'tile4' };
const SELECT = new Set(['Enter', 'Space', 'NumpadEnter']);

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (t?.closest?.('.arcade-header, .arcade-footer, dialog')) return; // those controls keep their own keys
  if (ui.isBlocking() || ui.paused) return;
  const onControl = !!t && (t.tagName === 'BUTTON' || t.tagName === 'A');
  const dir = DIRS[e.code];
  if (state === 'ready') {
    if (dir === 'left' || dir === 'right') {
      e.preventDefault();
      selectGame(dir === 'left' ? 'memory' : 'simon');
    } else if ((dir === 'up' || dir === 'down') && game === 'memory') {
      e.preventDefault();
      const i = THEME_IDS.indexOf(themeId);
      selectTheme(THEME_IDS[(i + (dir === 'down' ? 1 : THEME_IDS.length - 1)) % THEME_IDS.length]);
    } else if (SELECT.has(e.code) && !onControl) {
      e.preventDefault();
      start();
    }
    return;
  }
  if (state !== 'playing') return;
  if (e.code === 'KeyM') {
    e.preventDefault();
    toMenu();
    return;
  }
  if (game === 'memory' && mem) {
    if (dir) {
      e.preventDefault();
      mem.cursor = moveCursor(mem.cursor, dir, mem.cols, mem.rows);
      focusCursor();
    } else if (SELECT.has(e.code) && (!onControl || t.classList.contains('card'))) {
      // Cards handle Enter/Space here (not as a native click) so every keyboard path behaves alike.
      e.preventDefault();
      if (e.repeat) return;
      if (t?.classList?.contains('card')) mem.cursor = Number(t.dataset.i);
      if (mem.phase === 'peek') endPeek();
      else {
        memoryFlip(mem.cursor);
        focusCursor();
      }
    }
  } else if (game === 'simon' && sim) {
    const action = TILE_KEYS[e.code] || dir;
    if (action && KEY_TILE[action] !== undefined) {
      e.preventDefault();
      if (!e.repeat) simonPress(KEY_TILE[action]);
    }
  }
});

// ---------------------------------------------------------------- kit hooks
ui.bind({
  canPause: () => state === 'playing',
  onPause: () => {
    paused = true;
    root.classList.add('is-paused');
  },
  onResume: () => {
    paused = false;
    last = 0;
    acc = 0;
    root.classList.remove('is-paused');
  },
  onRestart: () => start(game),
  onModeChange: () => toMenu()
});

kit.expose({
  getState: () => ({
    state,
    game,
    theme: themeId,
    clock: clockStyle,
    mode: ui.mode,
    score: game === 'memory' ? mem?.g.points ?? 0 : sim ? simonScore(sim.s) : 0,
    phase: (game === 'memory' ? mem?.phase : sim?.phase) ?? null,
    timeLeft: mem ? Math.round(mem.timeLeft * 10) / 10 : null,
    elapsed: mem ? Math.round(mem.elapsed * 10) / 10 : null,
    moves: mem ? mem.g.moves : null,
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

// ---------------------------------------------------------------- loop + layout
let acc = 0;
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = last ? (now - last) / 1000 : 0;
  last = now;
  if (paused || ui.paused || state !== 'playing') return;
  const r = advance(acc, dt);
  acc = r.acc;
  for (let i = 0; i < r.steps && state === 'playing'; i++) {
    if (game === 'memory' && mem) updateMemory(STEP);
    else if (game === 'simon' && sim) updateSimon(STEP);
  }
}

new ResizeObserver(() => {
  if (state === 'ready') return;
  if (game === 'memory') layoutBoard();
  else layoutPattern();
}).observe(root);

setState('ready');
renderLobby();
requestAnimationFrame(frame);

/** One service worker serves both designs: register the root ../sw.js for the whole app (scope ../). */
function registerRootServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  const go = () => navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch((e) => console.info('[arcade] service worker not registered:', e?.message));
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}
