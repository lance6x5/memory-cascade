// Per-game configuration for the Family Arcade kit (shared/*.js reads only this object).
import { VERSION } from './version.js';

export default {
  id: 'memory-cascade', // repo/folder name; storage prefix becomes familyArcade:memory-cascade:
  brand: 'Mindspark',
  tagline: 'Flip, match, remember. Light up your brain.',
  version: VERSION,
  repo: 'lance6x5/memory-cascade', // feedback links + license link
  counter: { owner: 'lance6x5' }, // visit counter key: lance6x5.github.io/memory-cascade (false to disable)
  // Keys the smoke test presses: Enter starts the selected game (Memory by default), the rest play it.
  smoke: { keys: ['Enter', 'ArrowRight', 'ArrowDown', 'Enter', 'ArrowLeft', 'Space', 'Digit1', 'Digit2', 'Digit3', 'Digit4'] },
  theme: {
    bg: '#0d1b2a',
    bg2: '#132a40',
    surface: '#1b3a57',
    text: '#f4f8ff',
    muted: '#b6c8dc',
    accent: '#ff8a1f', // spark orange
    accent2: '#3ee0a0', // mint
    accent3: '#ffe14d', // bulb yellow
    danger: '#ff5470'
  },
  howToPlay: {
    goal: 'Pick a game! In Memory Match, flip two cards at a time and find all the matching emoji pairs before the clock runs out. In Pattern Cascade, watch the glowing tiles, listen to their notes, then copy the pattern. It gets one step longer every round!',
    keyboard: [
      ['← → then Enter', 'Choose a game on the start screen'],
      ['↑ ↓', 'Choose a Memory theme (Animals, Space, Food)'],
      ['Arrows + Enter / Space', 'Memory: move around the cards and flip one'],
      ['1 2 3 4 or ↑ → ↓ ←', 'Pattern: press a tile'],
      ['M', 'Back to the start screen'],
      ['P / Esc', 'Pause']
    ],
    touch: [
      ['Tap a game, a theme, then Play', 'Start a game'],
      ['Tap a card', 'Flip it'],
      ['Tap a tile', 'Play its note'],
      ['Menu button', 'Back to the start screen'],
      ['Pause button', 'Pause']
    ],
    kid: 'Memory uses 12 cards, a peek at all cards before you start, and lots of time. Pattern plays slower and lets you make one mistake per game.',
    pro: 'Memory uses 24 cards and a tight timer. Pattern plays faster and gets quicker every round. One mistake ends the game.',
    tips: [
      'Memory: matches in a row earn bonus points, and every second left on the clock is worth 10 more.',
      'Pattern: hum the notes! Each tile always plays the same note.',
      'Best scores are saved for each game and each mode.'
    ]
  }
};
