// Per-game configuration for the Family Arcade kit (shared/*.js reads only this object).
// This is the New design (the Art Nouveau tarot table) in new/; the Classic design at the root has
// its own arcade.config.js. Both share one version, one storage prefix and one service worker.
import { VERSION } from '../version.js';

export default {
  id: 'memory-cascade', // repo/folder name; storage prefix becomes familyArcade:memory-cascade:
  brand: 'Mindspark',
  tagline: 'Flip, match, remember. Light up your brain.',
  version: VERSION,
  repo: 'lance6x5/memory-cascade', // feedback links + license link
  // The root ../sw.js covers this folder too; game.js registers it with scope ../ (the kit would use ./).
  serviceWorker: false,
  counter: { owner: 'lance6x5' }, // visit counter key: lance6x5.github.io/memory-cascade (false to disable)
  // Keys the smoke test presses: Enter starts the selected game (Memory by default), the rest play it.
  smoke: { keys: ['Enter', 'ArrowRight', 'ArrowDown', 'Enter', 'ArrowLeft', 'Space', 'Digit1', 'Digit2', 'Digit3', 'Digit4'] },
  // No theme block: the colours live in style.css, which has a light (parlour tablecloth) and a dark
  // (green baize) table chosen by the system setting. A theme here would pin one set inline.
  howToPlay: {
    goal: 'Pick a game! In Memory Match, turn over two tarot cards at a time and find every matching pair. Play against the clock, or choose Untimed to play at your own pace. In Pattern Cascade, watch the four arcana light up, listen to their notes, then play the pattern back. It gets one note longer every round!',
    keyboard: [
      ['← → then Enter', 'Choose a game on the start screen'],
      ['↑ ↓', 'Choose a Memory deck (Animals, Celestial, Orchard)'],
      ['Arrows + Enter / Space', 'Memory: move between the cards and turn one over'],
      ['1 2 3 4 or ↑ → ↓ ←', 'Pattern: press an arcanum (Sun, Moon, Star, Leaf)'],
      ['M', 'Back to the start screen'],
      ['P / Esc', 'Pause']
    ],
    touch: [
      ['Tap a game, a deck, then Play', 'Start a game'],
      ['Tap a card', 'Turn it over'],
      ['Tap an arcanum', 'Play its note'],
      ['Menu button', 'Back to the start screen'],
      ['Pause button', 'Pause']
    ],
    kid: 'Memory uses 12 cards, shows them all for a moment before they turn over, and gives you 2 minutes. Pattern plays slower and lets you make one mistake per game.',
    pro: 'Memory uses 24 cards, no peek and 75 seconds. Pattern plays faster and gets quicker every round. One mistake ends the game.',
    tips: [
      'Memory: pairs in a row earn bonus points, and every second left on the clock is worth 10 more.',
      'Your fewest moves and fastest clear are kept for Kid and Pro, timed or untimed.',
      'Pattern: hum the notes! Each arcanum always sings the same note.',
      'Best scores are saved on this device for each game and each mode.'
    ]
  }
};
