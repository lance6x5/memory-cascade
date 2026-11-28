// Mindspark: pure game rules (no DOM, no audio). Unit-tested in tests/logic.test.mjs.
// Memory Match: decks, shuffling, pairing, flipping, timer scoring.
// Pattern Cascade (Simon-style): sequences, replay timing, input checking, mistakes.

// ------------------------------------------------------------------ shared

/** Small seeded PRNG (mulberry32) so tests and replays are deterministic. Returns floats in [0, 1). */
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle into a NEW array (the input is not changed). */
export function shuffle(items, rng = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ------------------------------------------------------------------ Memory Match

/**
 * Themes use only single-code-point standard Unicode emoji (no images, no ZWJ sequences, no
 * variation selectors), so they render as colour emoji everywhere. Each theme has at least 12
 * (the Pro board needs 12 pairs).
 */
export const THEMES = {
  animals: { name: 'Animals', icon: '🐶', emoji: ['🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐧', '🐢'] },
  space: { name: 'Space', icon: '🚀', emoji: ['🚀', '🌙', '⭐', '🪐', '🌞', '🌍', '🛸', '👽', '🌠', '🔭', '🌌', '🌕', '🌟', '💫', '🌑', '🌈'] },
  food: { name: 'Food', icon: '🍕', emoji: ['🍎', '🍌', '🍇', '🍓', '🍉', '🍒', '🍍', '🥕', '🌽', '🍕', '🍔', '🍩', '🍪', '🧁', '🍦', '🥨'] }
};
export const THEME_IDS = Object.keys(THEMES);

/** Board size, timer and pacing per difficulty. Kid: 4x3, generous. Pro: 6x4, tight. */
export const MEMORY_SETTINGS = {
  kid: { cols: 4, rows: 3, time: 120, peek: 2.5, mismatchDelay: 1.1 },
  pro: { cols: 6, rows: 4, time: 75, peek: 0, mismatchDelay: 0.6 }
};

export function memorySettings(mode) {
  return MEMORY_SETTINGS[mode] || MEMORY_SETTINGS.kid;
}

/**
 * Build a shuffled deck of `pairs` pairs from a theme's emoji.
 * Each card: { id, face, pairId }. Every face appears exactly twice.
 */
export function buildDeck(themeId, pairs, rng = Math.random) {
  const theme = THEMES[themeId] || THEMES.animals;
  if (pairs > theme.emoji.length) throw new Error(`theme ${themeId} has only ${theme.emoji.length} emoji`);
  const faces = shuffle(theme.emoji, rng).slice(0, pairs);
  const cards = [];
  faces.forEach((face, pairId) => {
    cards.push({ face, pairId });
    cards.push({ face, pairId });
  });
  return shuffle(cards, rng).map((c, id) => ({ id, ...c }));
}

/** Two different cards with the same pair id. */
export function isMatch(a, b) {
  return !!a && !!b && a.id !== b.id && a.pairId === b.pairId;
}

/** Points for a match; each extra match in a row adds a streak bonus (capped). */
export function matchPoints(streak) {
  return 100 + 25 * Math.min(Math.max(streak - 1, 0), 8);
}

/** Time bonus for finishing: 10 points per whole second left (rounded up). */
export function timeBonus(timeLeft) {
  return Math.max(0, Math.ceil(timeLeft)) * 10;
}

/** Final Memory score: match points, plus the time bonus only when the board is cleared. */
export function memoryFinalScore({ points, won, timeLeft }) {
  return points + (won ? timeBonus(timeLeft) : 0);
}

/** Count down the Memory timer. Returns { timeLeft, expired }. */
export function tickTimer(timeLeft, dt) {
  const t = Math.max(0, timeLeft - dt);
  return { timeLeft: t, expired: t <= 0 };
}

/** Fresh Memory game state for a deck. */
export function createMemory(deck) {
  return {
    cards: deck.map((c) => ({ ...c, faceUp: false, matched: false })),
    pairs: deck.length / 2,
    first: null, // index of the single face-up unmatched card
    pending: null, // [a, b] mismatched pair waiting to be turned back over
    moves: 0,
    matches: 0,
    streak: 0,
    bestStreak: 0,
    points: 0
  };
}

/** Turn a pending mismatched pair face down again. */
export function hideMismatch(g) {
  if (!g.pending) return false;
  for (const i of g.pending) g.cards[i].faceUp = false;
  g.pending = null;
  return true;
}

/**
 * Flip card `i`. Mutates `g`. Flipping while a mismatch is still showing hides it first (so fast
 * players never wait). Returns { type: 'ignored' | 'first' | 'match' | 'mismatch', ... }.
 */
export function flipCard(g, i) {
  const card = g.cards[i];
  if (!card || card.matched || card.faceUp) return { type: 'ignored' };
  hideMismatch(g);
  card.faceUp = true;
  if (g.first === null) {
    g.first = i;
    return { type: 'first', index: i };
  }
  const a = g.first;
  g.first = null;
  g.moves++;
  if (isMatch(g.cards[a], card)) {
    g.cards[a].matched = card.matched = true;
    g.matches++;
    g.streak++;
    g.bestStreak = Math.max(g.bestStreak, g.streak);
    const points = matchPoints(g.streak);
    g.points += points;
    return { type: 'match', a, b: i, points, streak: g.streak, done: g.matches === g.pairs };
  }
  g.streak = 0;
  g.pending = [a, i];
  return { type: 'mismatch', a, b: i };
}

/** Move a keyboard cursor on a cols x rows grid (clamped at the edges). */
export function moveCursor(index, dir, cols, rows) {
  let x = index % cols;
  let y = Math.floor(index / cols);
  if (dir === 'left') x = Math.max(0, x - 1);
  if (dir === 'right') x = Math.min(cols - 1, x + 1);
  if (dir === 'up') y = Math.max(0, y - 1);
  if (dir === 'down') y = Math.min(rows - 1, y + 1);
  return y * cols + x;
}

// ------------------------------------------------------------------ Pattern Cascade (Simon)

export const TILE_COUNT = 4;
/** One note per tile (an E-major arpeggio, so any sequence sounds pleasant). */
export const TILE_NOTES = ['E4', 'G#4', 'B4', 'E5'];

/** Replay pacing per difficulty (seconds). Kid: slower, one mistake allowed. Pro: faster, speeds up. */
export const SIMON_SETTINGS = {
  kid: { on: 0.65, off: 0.25, minOn: 0.45, speedup: 0.01, mistakes: 1 },
  pro: { on: 0.45, off: 0.14, minOn: 0.22, speedup: 0.02, mistakes: 0 }
};

export function simonSettings(mode) {
  return SIMON_SETTINGS[mode] || SIMON_SETTINGS.kid;
}

/** How long each tile lights (`on`) and the gap after it (`off`) for a sequence of `length`. */
export function replayTiming(mode, length) {
  const s = simonSettings(mode);
  const on = Math.max(s.minOn, s.on - s.speedup * Math.max(0, length - 1));
  return { on, off: s.off * (on / s.on) };
}

/** Add one random tile to a sequence (returns a new array). */
export function extendSequence(seq, rng = Math.random) {
  return [...seq, Math.floor(rng() * TILE_COUNT) % TILE_COUNT];
}

/** Check press `tile` at position `index`: 'correct' | 'complete' (last step) | 'wrong'. */
export function checkStep(seq, index, tile) {
  if (index < 0 || index >= seq.length || tile !== seq[index]) return 'wrong';
  return index === seq.length - 1 ? 'complete' : 'correct';
}

/** Fresh Pattern game: the first sequence has one tile. */
export function createSimon(mode, rng = Math.random) {
  return { seq: extendSequence([], rng), index: 0, rounds: 0, mistakesLeft: simonSettings(mode).mistakes };
}

/**
 * Handle a tile press. Mutates `s`. Returns:
 *  'correct'  keep going
 *  'complete' the whole sequence was repeated (rounds + 1); call nextRound()
 *  'retry'    wrong, but a spare mistake was used; replay the same sequence
 *  'over'     wrong and no mistakes left
 */
export function pressTile(s, tile) {
  const r = checkStep(s.seq, s.index, tile);
  if (r === 'correct') {
    s.index++;
    return 'correct';
  }
  if (r === 'complete') {
    s.index = 0;
    s.rounds++;
    return 'complete';
  }
  s.index = 0;
  if (s.mistakesLeft > 0) {
    s.mistakesLeft--;
    return 'retry';
  }
  return 'over';
}

/** Grow the sequence for the next round. */
export function nextRound(s, rng = Math.random) {
  s.seq = extendSequence(s.seq, rng);
  s.index = 0;
  return s;
}

/** Pattern score = number of rounds completed (the longest sequence repeated). */
export function simonScore(s) {
  return s.rounds;
}

/** Which tile a key action maps to in Pattern mode (1-4 clockwise from the top; arrows by direction). */
export const KEY_TILE = { tile1: 0, tile2: 1, tile3: 2, tile4: 3, up: 0, right: 1, down: 2, left: 3 };
