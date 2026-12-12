<p align="center"><img src="icons/logo.svg" alt="Mindspark" width="420" /></p>

# Mindspark

**Flip, match, remember. Light up your brain.** A two-in-one memory and musical pattern game for kids and grown-ups: flip cards to find the pairs before the clock runs out, or watch four tiles light up and repeat their growing tune.

**Two designs.** Mindspark opens in its original **Classic** design (bright emoji cards on a night-blue board). The **New** design lays the same games out like a tarot table: Art Nouveau cards on green baize (or a cream parlour tablecloth in light mode), with an untimed clock and personal records. Switch any time with **Design: Classic | New** in the header; your choice is remembered on the device, and both designs share the same scores and settings.

A **Silverlight DevTech** project · © 2026 Silverlight DevTech. Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

More apps: https://lance6x5.github.io/

![Visits](https://abacus.jasoncameron.dev/get/lance6x5.github.io/memory-cascade/shield)

_Repository: `memory-cascade` ("Memory & Pattern Cascade"). Game 3 of the Family Arcade._

**Play it:** https://lance6x5.github.io/memory-cascade/

## How to play

Pick a game on the start screen, then press **Play**. The rules and scores are the same in both designs; the sections below describe the New design, and Classic differs where noted.

### Memory Match

Turn over two cards at a time. Same emblem? They stay up and settle into a gilded frame. Different? They show a garnet edge and turn back, so remember where they were! Clear the board before the timer runs out. Choose a deck: **Animals**, **Celestial** or **Orchard** (twelve hand-drawn line emblems each, no images or emoji). In Classic the themes are **Animals**, **Space** and **Food**, drawn with standard emoji; your choice carries over between designs.

- **Score** = 100 points per pair, +25 for every extra match in a row (up to +200), plus **10 points per second left** when you clear the board. If time runs out you keep your match points.
- **Kid Mode**: 4×3 board (6 pairs), 2 minutes, a 2.5-second peek at every card before the clock starts, and mismatches stay visible a little longer.
- **Pro Mode**: 6×4 board (12 pairs), 75 seconds, no peek.
- **Clock: Timed or Untimed** (New design). Untimed games have no countdown (the clock counts up instead) and no time bonus, so they don't change your best score; they still count for your records.
- **Records** (New design): your **fewest moves** and **fastest clear** are kept for Kid and Pro and shown on the start screen and after each game. The HUD shows pairs found, moves and score as you play.

### Pattern Cascade

Four arcana (Sun, Moon, Star and Leaf; four coloured tiles in Classic), each with its own synthesized note. Watch and listen as they light up, then repeat the pattern. Every round adds one more step.

- **Score** = rounds completed (the longest pattern you repeated).
- **Kid Mode**: slower replay and one spare mistake per game (the same pattern is replayed).
- **Pro Mode**: faster replay that speeds up every round; one mistake ends the game.

### Controls

| | Keyboard | Touch / mouse |
| --- | --- | --- |
| Choose a game (start screen) | ← Memory, → Pattern | Tap a game card |
| Choose a Memory deck | ↑ / ↓ | Tap Animals, Celestial or Orchard |
| Timed or untimed | Tab to the Clock buttons | Tap Timed or Untimed |
| Start | Enter or Space | Tap **Play** |
| Memory: move / flip | Arrow keys (or WASD), then Enter or Space | Tap a card |
| Memory: skip the Kid peek | Enter or Space | Tap **Start now** or any card |
| Pattern: press an arcanum | **1 2 3 4**, or ↑ → ↓ ← (Sun is at the top, then clockwise) | Tap an arcanum |
| Back to the start screen | M | **Menu** button |
| Pause / resume | P or Esc | Pause button |
| Switch design | Tab to **Design: Classic / New** | Tap **Classic** or **New** in the header |

Best scores are saved **per game and per difficulty** on your device: Memory Kid, Memory Pro, Pattern Kid and Pattern Pro. Switching Kid/Pro returns to the start screen. How to Play opens automatically on your first visit and any time from the **?** button. The game pauses by itself when you switch tabs. The mute button mutes every Family Arcade game on this site.

## Features

- Two complete designs with one switch: Classic (a canvas board with emoji cards) and New (inline SVG tarot cards). The switch takes effect at once and is remembered on the device.
- Zero dependencies, no build step: plain HTML, CSS and ES modules, Web Audio sound, and in the New design inline SVG card art and two self-hosted fonts (Italiana for headings, Proza Libre for everything else).
- New design: every card and arcanum is a real button: mouse, touch, keyboard and screen readers all work, with spoken updates for flips, matches and turns.
- New design: a real 3D card turn, a deal from the deck at the start of each game, gilded frames and a sheen on matched pairs, a garnet edge and small shake on a mismatch, streak bonuses, and a ticking last-10-seconds timer. The arcana sing an E-major arpeggio, so every pattern sounds pleasant.
- New design: light and dark tables that follow your system setting.
- Fixed-timestep game loop, so timers and replays run at the same speed on 60 Hz and 120 Hz screens. The board adapts to the screen: on a portrait phone the Memory grid turns sideways (3×4 / 4×6) so the cards stay big. Both designs work offline.
- Works offline after the first visit (great for car trips) and can be installed as an app: an **Install app** button appears in the header when your browser supports it (on iPhone/iPad it shows the Share > Add to Home Screen steps).
- Respects `prefers-reduced-motion`: cards turn instantly, there is no deal, shake, sheen or pulsing, and the Kid peek still works.
- Kid-safe: no ads, no accounts, no links out except the homepage, feedback and license links.

## Run locally

No install needed. Serve the **parent** folder so relative paths are tested from a subfolder, just like on GitHub Pages:

```bash
cd ..            # the folder that contains memory-cascade/
python -m http.server 8000
# open http://localhost:8000/memory-cascade/      (Classic)
# open http://localhost:8000/memory-cascade/new/  (New: follows the saved choice; add ?design=new to switch)
```

Tests (Node 22+, no npm packages):

```bash
node --test                                                                 # logic, design switch + kit unit tests
node tests/smoke.mjs http://localhost:8000/memory-cascade/                  # smoke test, Classic
node tests/smoke.mjs "http://localhost:8000/memory-cascade/new/?design=new" # smoke test, New
```

`tests/logic.test.mjs` covers the Classic rules and `tests/logic.new.test.mjs` the New design's: shuffling (permutation, determinism, uniformity), deck building and pairing, (New) that every deck face has drawn emblem art, the clock styles, move and time records, flipping/matching/streaks, timer scoring, the countdown, keyboard cursor movement, and Pattern sequence growth, step checking, Kid's spare mistake and replay timing. The smoke test checks for console errors, How to Play, keyboard/touch/mouse input, the Kid/Pro toggle, pause/resume, a forced game over with the high score saved, no page scroll at 375px and 1100px, an offline reload through the service worker, and that switching design and back keeps the saved data. `tests/design.test.mjs` covers the switch itself (first visit gets Classic, the saved choice, no bouncing, `?design=`, blocked storage) and that both pages, the New design's imports and the service worker's file list fit together.

## Deployment

GitHub Pages serves the `main` branch root as-is (`.nojekyll` is present). Every path is relative, so the game works at `https://lance6x5.github.io/memory-cascade/` (Classic) and `.../memory-cascade/new/` (New). The service worker cache is named `familyArcade-memory-cascade-v<version>`; bump `CACHE_VERSION` in `sw.js` with `version.js` on each release so players get the update. One service worker (scope: the app root) precaches both designs.

## Project layout

| Path | What it is |
| --- | --- |
| `index.html`, `style.css`, `game.js`, `logic.js`, `arcade.config.js` | The **Classic** design (the default): page, styles, canvas screens and input, pure rules (unit-tested), kit configuration with its colours and How to Play text |
| `new/` | The **New** design: `index.html`, `style.css` (light and dark tables), `game.js`, `logic.js` (adds clock styles and records), `emblems.js` (37 line emblems, the card back and face), `arcade.config.js`, `fonts/` (Italiana and Proza Libre, SIL Open Font License; see THIRD-PARTY-NOTICES.md), `icons/` |
| `design.js` | The **Design: Classic / New** switch, loaded first by both pages |
| `version.js` | The version shown in the footer and pause menu (both designs) |
| `shared/` | The **Family Arcade kit**, used by both designs: `arcade.js`, `install.js` + `install.css`, `audio.js`, `scores.js`, `input.js`, `ui.js`, `fx.js`, `engine.js`, `feedback.js`, `visits.js` |
| `style.base.css` | Kit base styles (header, dialogs, footer) and the design switch |
| `sw.js`, `manifest.json`, `icons/` | PWA files (one service worker and one manifest for both designs) |
| `tests/` | `logic.test.mjs` (Classic), `logic.new.test.mjs` (New), `design.test.mjs`, `kit.test.mjs`, `helpers.mjs`, `smoke.mjs` |

### Saved data

Both designs read and write the same keys, so switching never loses anything. All game keys start with `familyArcade:memory-cascade:` (the kit store): `difficulty`, `seenHelp`, `game` (last chosen game), `theme` (last Memory deck: `animals`, `space` = Celestial, `food` = Orchard; the ids are unchanged from 1.0), `clock` (`timed` or `untimed`, New only), `best:kid` / `best:pro` (Memory Match, timed games), `record:moves:kid` / `record:moves:pro` and `record:time:kid` / `record:time:pro` (fewest moves and fastest clear in seconds, New only; Classic leaves them untouched), `best:simon:kid` / `best:simon:pro` (Pattern Cascade). The global mute is `familyArcade:muted`, shared by all arcade games. The design choice is `mindspark.design` (`classic` or `new`; missing means Classic).

## Privacy & analytics

Your scores and settings stay on your device (browser storage, keys starting with `familyArcade:`, plus `mindspark.design` for the design you picked). There's no backend, no accounts and no ads.

The only outside request is an anonymous visit counter, shown in the footer:

- One anonymous page-load count per browser session, via the open-source [Abacus](https://github.com/JasonLovesDoggo/abacus) counter. Later loads in the same session only read the total.
- The request is always the same fixed URL (`/hit/lance6x5.github.io/memory-cascade`). It **never** includes scores, settings or anything about how you play. It is sent without cookies or credentials and with `referrerPolicy: no-referrer`. No cookies are set and no personal data is stored.
- [Do Not Track](https://developer.mozilla.org/docs/Web/HTTP/Headers/DNT) and [Global Privacy Control](https://globalprivacycontrol.org/) are respected (nothing is counted), and local development is never counted.
- Like any web request, the call reveals your IP address to the counter service.
- The count is approximate (it includes bots and is not unique visitors) and public (see the badge above).
- The page's Content Security Policy only allows connections to the site itself and the counter, and the service worker never caches or intercepts the counter request.

## Feedback & issues

Found a bug or have an idea? Use the **Feedback** menu in the game footer or pause menu, or go to the [Issues page](https://github.com/lance6x5/memory-cascade/issues):

- [Report a bug](https://github.com/lance6x5/memory-cascade/issues/new?template=bug_report.yml)
- [Request a feature](https://github.com/lance6x5/memory-cascade/issues/new?template=feature_request.yml)

The in-app links open a pre-filled GitHub issue form. They include only the game version and your browser, never your scores. A free GitHub account is required. See [CONTRIBUTING.md](CONTRIBUTING.md) for how issues are triaged.

## Versioning

Mindspark follows [Semantic Versioning](https://semver.org/):

- **MAJOR**: a breaking change to saved data (e.g. stored scores or settings need migration or are reset).
- **MINOR**: new features (new themes, games, options).
- **PATCH**: bug fixes.

The current version is shown in the footer and the pause menu ("Mindspark v1.2.0"). All changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

Mindspark is **source-available**, not open source in the OSI sense. It is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE.md) (SPDX: `PolyForm-Noncommercial-1.0.0`).

- **Free for noncommercial use:** personal, educational, research, nonprofit and other noncommercial use is allowed under the license terms.
- **Commercial use needs a separate license:** this includes selling it, hosting it as a paid service, or using it inside a business product. Commercial licenses are available from Silverlight DevTech; to ask, open a [GitHub issue on this repo](https://github.com/lance6x5/memory-cascade/issues).
- **Redistribution:** anyone who shares a copy must keep [LICENSE.md](LICENSE.md) and its `Required Notice:` line.

There are no third-party code dependencies; all code, art and sound are original. The two fonts of the New design are bundled under the SIL Open Font License 1.1 (see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)).

## Trademarks

Mindspark and its logo are trademarks of Silverlight DevTech. The license covers the code only, not the names or logos, so forks must use a different name and logo.
