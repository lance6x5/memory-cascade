// Mindspark logic tests for the Classic design at the root (plain Node: node --test). The New design's rules are in logic.new.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  makeRng, shuffle, THEMES, THEME_IDS, MEMORY_SETTINGS, buildDeck, isMatch, matchPoints, timeBonus,
  memoryFinalScore, tickTimer, createMemory, flipCard, hideMismatch, moveCursor,
  TILE_COUNT, TILE_NOTES, replayTiming, extendSequence, checkStep, createSimon, pressTile, nextRound, simonScore, KEY_TILE
} from '../logic.js';

// ---------------------------------------------------------------- shuffling

test('shuffle keeps every item, does not mutate, and is deterministic per seed', () => {
  const src = Array.from({ length: 20 }, (_, i) => i);
  const a = shuffle(src, makeRng(7));
  assert.deepEqual([...a].sort((x, y) => x - y), src);
  assert.deepEqual(src, Array.from({ length: 20 }, (_, i) => i), 'input unchanged');
  assert.deepEqual(shuffle(src, makeRng(7)), a, 'same seed, same order');
  assert.notDeepEqual(shuffle(src, makeRng(8)), a, 'different seed, different order');
});

test('shuffle is roughly uniform (each item visits every position)', () => {
  const rng = makeRng(42);
  const counts = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  const N = 8000;
  for (let n = 0; n < N; n++) shuffle([0, 1, 2, 3], rng).forEach((v, pos) => counts[v][pos]++);
  for (const row of counts) for (const c of row) assert.ok(Math.abs(c - N / 4) < N * 0.04, `count ${c}`);
});

// ---------------------------------------------------------------- pairing

test('themes use plain single-code-point emoji and have enough for the Pro board', () => {
  assert.deepEqual(THEME_IDS, ['animals', 'space', 'food']);
  const proPairs = (MEMORY_SETTINGS.pro.cols * MEMORY_SETTINGS.pro.rows) / 2;
  for (const id of THEME_IDS) {
    const { emoji } = THEMES[id];
    assert.ok(emoji.length >= proPairs, `${id} has ${emoji.length}`);
    assert.equal(new Set(emoji).size, emoji.length, `${id} has duplicates`);
    for (const e of emoji) {
      assert.equal([...e].length, 1, `${id}: ${e} should be one code point`);
      assert.match(e, /\p{Extended_Pictographic}/u);
    }
  }
});

test('boards are Kid 4x3 and Pro 6x4, with a more generous Kid timer', () => {
  assert.equal(MEMORY_SETTINGS.kid.cols * MEMORY_SETTINGS.kid.rows, 12);
  assert.equal(MEMORY_SETTINGS.pro.cols * MEMORY_SETTINGS.pro.rows, 24);
  const perPair = (m) => MEMORY_SETTINGS[m].time / ((MEMORY_SETTINGS[m].cols * MEMORY_SETTINGS[m].rows) / 2);
  assert.ok(perPair('kid') > perPair('pro') * 2, 'kid has much more time per pair');
});

test('buildDeck makes exactly two of each face with unique ids', () => {
  for (const id of THEME_IDS) {
    for (const pairs of [6, 12]) {
      const deck = buildDeck(id, pairs, makeRng(pairs));
      assert.equal(deck.length, pairs * 2);
      assert.deepEqual(deck.map((c) => c.id), deck.map((_, i) => i));
      const byPair = new Map();
      for (const c of deck) {
        assert.ok(THEMES[id].emoji.includes(c.face));
        byPair.set(c.pairId, [...(byPair.get(c.pairId) || []), c]);
      }
      assert.equal(byPair.size, pairs);
      for (const [, cs] of byPair) {
        assert.equal(cs.length, 2);
        assert.equal(cs[0].face, cs[1].face);
      }
      assert.equal(new Set(deck.map((c) => c.face)).size, pairs, 'faces are distinct between pairs');
    }
  }
  assert.throws(() => buildDeck('food', 99));
});

test('isMatch needs two different cards of the same pair', () => {
  const [a, b, c] = [{ id: 0, pairId: 1 }, { id: 1, pairId: 1 }, { id: 2, pairId: 2 }];
  assert.equal(isMatch(a, b), true);
  assert.equal(isMatch(a, a), false);
  assert.equal(isMatch(a, c), false);
  assert.equal(isMatch(a, null), false);
});

function solved(deck) {
  // index pairs by pairId
  const m = new Map();
  deck.forEach((c, i) => m.set(c.pairId, [...(m.get(c.pairId) || []), i]));
  return [...m.values()];
}

test('flipCard: match, mismatch, ignore, streaks and finishing the board', () => {
  const deck = buildDeck('animals', 6, makeRng(3));
  const g = createMemory(deck);
  const pairs = solved(deck);
  const [p0, p1] = pairs;

  assert.equal(flipCard(g, p0[0]).type, 'first');
  assert.equal(flipCard(g, p0[0]).type, 'ignored', 'already face up');
  const m = flipCard(g, p0[1]);
  assert.equal(m.type, 'match');
  assert.equal(m.points, 100);
  assert.equal(flipCard(g, p0[1]).type, 'ignored', 'matched cards stay put');

  // second match in a row earns a streak bonus
  flipCard(g, p1[0]);
  assert.equal(flipCard(g, p1[1]).points, 125);
  assert.equal(g.streak, 2);

  // a mismatch resets the streak and stays visible until the next flip
  const [p2, p3] = [pairs[2], pairs[3]];
  flipCard(g, p2[0]);
  const mm = flipCard(g, p3[0]);
  assert.equal(mm.type, 'mismatch');
  assert.equal(g.streak, 0);
  assert.ok(g.cards[p2[0]].faceUp && g.cards[p3[0]].faceUp);
  assert.deepEqual(g.pending, [p2[0], p3[0]]);
  // flipping another card hides the mismatch first
  assert.equal(flipCard(g, p2[1]).type, 'first');
  assert.equal(g.cards[p2[0]].faceUp, false);
  assert.equal(g.cards[p3[0]].faceUp, false);
  assert.equal(hideMismatch(g), false, 'nothing pending');
  flipCard(g, p3[1]); // mismatch again (p2[1] vs p3[1])

  // solve the rest
  let last;
  for (const [a, b] of pairs.slice(2)) {
    flipCard(g, a);
    last = flipCard(g, b);
    assert.equal(last.type, 'match');
  }
  assert.equal(last.done, true);
  assert.equal(g.matches, 6);
  assert.equal(g.moves, 8, '6 matches + 2 mismatches');
  assert.ok(g.cards.every((c) => c.matched));
  assert.equal(g.bestStreak, 4);
});

// ---------------------------------------------------------------- timer scoring

test('matchPoints grows with the streak and is capped', () => {
  assert.equal(matchPoints(1), 100);
  assert.equal(matchPoints(2), 125);
  assert.equal(matchPoints(4), 175);
  assert.equal(matchPoints(9), 300);
  assert.equal(matchPoints(50), 300);
  assert.equal(matchPoints(0), 100);
});

test('time bonus: 10 per second left, rounded up, never negative', () => {
  assert.equal(timeBonus(30), 300);
  assert.equal(timeBonus(12.1), 130);
  assert.equal(timeBonus(0), 0);
  assert.equal(timeBonus(-5), 0);
});

test('final score adds the time bonus only for a cleared board', () => {
  assert.equal(memoryFinalScore({ points: 700, won: true, timeLeft: 20.4 }), 910);
  assert.equal(memoryFinalScore({ points: 300, won: false, timeLeft: 20 }), 300);
  assert.ok(memoryFinalScore({ points: 700, won: true, timeLeft: 40 }) > memoryFinalScore({ points: 700, won: true, timeLeft: 10 }), 'faster is better');
});

test('tickTimer counts down at a fixed step and expires exactly once at zero', () => {
  let t = MEMORY_SETTINGS.pro.time;
  let expired = false;
  let steps = 0;
  while (!expired) {
    ({ timeLeft: t, expired } = tickTimer(t, 1 / 60));
    steps++;
  }
  assert.equal(t, 0);
  assert.ok(Math.abs(steps - MEMORY_SETTINGS.pro.time * 60) <= 1, `steps ${steps}`);
  assert.deepEqual(tickTimer(0.01, 0.5), { timeLeft: 0, expired: true });
});

test('moveCursor walks the grid and clamps at the edges', () => {
  assert.equal(moveCursor(0, 'left', 4, 3), 0);
  assert.equal(moveCursor(0, 'up', 4, 3), 0);
  assert.equal(moveCursor(0, 'right', 4, 3), 1);
  assert.equal(moveCursor(0, 'down', 4, 3), 4);
  assert.equal(moveCursor(11, 'right', 4, 3), 11);
  assert.equal(moveCursor(11, 'down', 4, 3), 11);
  assert.equal(moveCursor(5, 'up', 6, 4), 5, 'top row stays');
  assert.equal(moveCursor(7, 'up', 6, 4), 1);
});

// ---------------------------------------------------------------- sequence checking

test('each tile has its own note and keys map 1-4 / arrows to tiles', () => {
  assert.equal(TILE_NOTES.length, TILE_COUNT);
  assert.equal(new Set(TILE_NOTES).size, TILE_COUNT);
  assert.deepEqual([KEY_TILE.tile1, KEY_TILE.tile2, KEY_TILE.tile3, KEY_TILE.tile4], [0, 1, 2, 3]);
  assert.deepEqual([KEY_TILE.up, KEY_TILE.right, KEY_TILE.down, KEY_TILE.left], [0, 1, 2, 3]);
});

test('extendSequence grows by exactly one valid tile and keeps the prefix', () => {
  const rng = makeRng(5);
  let seq = [];
  for (let n = 1; n <= 50; n++) {
    const next = extendSequence(seq, rng);
    assert.equal(next.length, n);
    assert.deepEqual(next.slice(0, -1), seq);
    assert.ok(Number.isInteger(next.at(-1)) && next.at(-1) >= 0 && next.at(-1) < TILE_COUNT);
    seq = next;
  }
  assert.equal(new Set(seq).size, TILE_COUNT, 'all tiles appear');
  assert.deepEqual(extendSequence([], () => 0.9999999), [3]);
});

test('checkStep: correct, complete and wrong', () => {
  const seq = [2, 0, 3];
  assert.equal(checkStep(seq, 0, 2), 'correct');
  assert.equal(checkStep(seq, 1, 0), 'correct');
  assert.equal(checkStep(seq, 2, 3), 'complete');
  assert.equal(checkStep(seq, 1, 1), 'wrong');
  assert.equal(checkStep(seq, 3, 3), 'wrong', 'past the end');
  assert.equal(checkStep([1], 0, 1), 'complete');
});

test('pressTile: Pro ends on the first mistake', () => {
  const s = createSimon('pro', makeRng(1));
  assert.equal(s.seq.length, 1);
  assert.equal(s.mistakesLeft, 0);
  assert.equal(pressTile(s, s.seq[0]), 'complete');
  assert.equal(s.rounds, 1);
  nextRound(s, makeRng(2));
  assert.equal(s.seq.length, 2);
  assert.equal(pressTile(s, s.seq[0]), 'correct');
  assert.equal(pressTile(s, (s.seq[1] + 1) % 4), 'over');
  assert.equal(simonScore(s), 1);
});

test('pressTile: Kid gets exactly one retry per game, then the same sequence again', () => {
  const s = createSimon('kid', makeRng(9));
  pressTile(s, s.seq[0]);
  nextRound(s, makeRng(10));
  const seq = [...s.seq];
  assert.equal(pressTile(s, (seq[0] + 1) % 4), 'retry');
  assert.equal(s.mistakesLeft, 0);
  assert.equal(s.index, 0, 'start the sequence again');
  assert.deepEqual(s.seq, seq, 'sequence unchanged after a retry');
  assert.equal(pressTile(s, seq[0]), 'correct');
  assert.equal(pressTile(s, seq[1]), 'complete');
  assert.equal(s.rounds, 2);
  nextRound(s, makeRng(11));
  assert.equal(pressTile(s, (s.seq[0] + 1) % 4), 'over', 'second mistake ends the game');
  assert.equal(simonScore(s), 2);
});

test('replay timing: Kid is slower than Pro and both speed up with length, within limits', () => {
  for (const len of [1, 5, 10, 30]) {
    assert.ok(replayTiming('kid', len).on > replayTiming('pro', len).on, `len ${len}`);
  }
  assert.ok(replayTiming('pro', 10).on < replayTiming('pro', 1).on);
  assert.ok(replayTiming('pro', 200).on >= 0.22);
  assert.ok(replayTiming('kid', 200).on >= 0.45);
  assert.ok(replayTiming('kid', 3).off > 0);
});
