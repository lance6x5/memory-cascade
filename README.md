<p align="center"><img src="icons/logo.svg" alt="Mindspark" width="420" /></p>

# Mindspark

**Flip, match, remember. Light up your brain.** A two-in-one emoji memory and musical pattern game for kids and grown-ups. Flip cards to find emoji pairs before the clock runs out, or watch four glowing tiles and repeat their growing tune.

A **Silverlight DevTech** project · © 2026 Silverlight DevTech. Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

More apps: https://lance6x5.github.io/

![Visits](https://abacus.jasoncameron.dev/get/lance6x5.github.io/memory-cascade/shield)

_Repository: `memory-cascade` ("Emoji Memory & Pattern Cascade"). Game 3 of the Family Arcade._

**Play it:** https://lance6x5.github.io/memory-cascade/

## How to play

Pick a game on the start screen, then press **Play**.

### Memory Match

Flip two cards at a time. Same emoji? They stay up. Different? They flip back, so remember where they were! Clear the board before the timer runs out. Choose a theme: **Animals** 🐶, **Space** 🚀 or **Food** 🍕 (standard Unicode emoji only, no images).

- **Score** = 100 points per pair, +25 for every extra match in a row (up to +200), plus **10 points per second left** when you clear the board. If time runs out you keep your match points.
- **Kid Mode**: 4×3 board (6 pairs), 2 minutes, a 2.5-second peek at every card before the clock starts, and mismatches stay visible a little longer.
- **Pro Mode**: 6×4 board (12 pairs), 75 seconds, no peek.

### Pattern Cascade

Four glowing tiles, each with its own synthesized note. Watch and listen as they light up, then repeat the pattern. Every round adds one more step.

- **Score** = rounds completed (the longest pattern you repeated).
- **Kid Mode**: slower replay and one spare mistake per game (the same pattern is replayed).
- **Pro Mode**: faster replay that speeds up every round; one mistake ends the game.

### Controls

| | Keyboard | Touch / mouse |
| --- | --- | --- |
| Choose a game (start screen) | ← Memory, → Pattern | Tap a game card |
| Choose a Memory theme | ↑ / ↓ | Tap Animals, Space or Food |
| Start | Enter or Space | Tap **Play** (or tap the selected game again) |
| Memory: move / flip | Arrow keys (or WASD), then Enter or Space | Tap a card |
| Pattern: press a tile | **1 2 3 4**, or ↑ → ↓ ← (tile 1 is at the top, then clockwise) | Tap a tile |
| Back to the start screen | M | ☰ Menu button |
| Pause / resume | P or Esc | Pause button |

Best scores are saved **per game and per difficulty** on your device: Memory Kid, Memory Pro, Pattern Kid and Pattern Pro. Switching Kid/Pro returns to the start screen. How to Play opens automatically on your first visit and any time from the **?** button. The game pauses by itself when you switch tabs. The mute button mutes every Family Arcade game on this site.

## Features

- Zero dependencies, no build step: plain HTML, CSS and ES modules, Canvas 2D graphics, emoji from the system font, and Web Audio sound.
- Flip animations, particle bursts on matches, streak bonuses, a ticking last-10-seconds timer, and glowing musical tiles (an E-major arpeggio, so every pattern sounds pleasant).
- Fixed-timestep game loop, so timers and replays run at the same speed on 60 Hz and 120 Hz screens; crisp on high-DPI screens. The board adapts to the screen: on a portrait phone the Memory grid turns sideways (3×4 / 4×6) so the cards stay big.
- Works offline after the first visit (great for car trips) and can be installed as an app: an **Install app** button appears in the header when your browser supports it (on iPhone/iPad it shows the Share > Add to Home Screen steps).
- Respects `prefers-reduced-motion` (no card bounce, gentler shake, fewer particles, no flashing).
- Kid-safe: no ads, no accounts, no links out except the homepage, feedback and license links.

## Run locally

No install needed. Serve the **parent** folder so relative paths are tested from a subfolder, just like on GitHub Pages:

```bash
cd ..            # the folder that contains memory-cascade/
python -m http.server 8000
# open http://localhost:8000/memory-cascade/
```

Tests (Node 22+, no npm packages):

```bash
node --test                                                  # logic + kit unit tests
node tests/smoke.mjs http://localhost:8000/memory-cascade/   # headless Chrome/Edge smoke test
```

`tests/logic.test.mjs` covers shuffling (permutation, determinism, uniformity), deck building and pairing, flipping/matching/streaks, timer scoring, the countdown, keyboard cursor movement, and Pattern sequence growth, step checking, Kid's spare mistake and replay timing. The smoke test checks for console errors, How to Play, keyboard/touch/mouse input, the Kid/Pro toggle, pause/resume, a forced game over with the high score saved, no page scroll at 375px and 1100px, and an offline reload through the service worker.

## Deployment

GitHub Pages serves the `main` branch root as-is (`.nojekyll` is present). Every path is relative, so the game works at `https://lance6x5.github.io/memory-cascade/`. The service worker cache is named `familyArcade-memory-cascade-v<version>`; bump `CACHE_VERSION` in `sw.js` with `version.js` on each release so players get the update.

## Project layout

| Path | What it is |
| --- | --- |
| `index.html`, `style.css` | The game page and its game-specific styles |
| `game.js` | Start screen, both games' rendering, input and wiring to the kit |
| `logic.js` | Pure game rules: themes, shuffling, decks, matching, scoring, timer, Pattern sequences (unit-tested) |
| `arcade.config.js` | Per-game kit configuration (id, brand, version, repo, colours, How to Play text) |
| `version.js` | The version shown in the footer and pause menu |
| `shared/` | The **Family Arcade kit** (unchanged copy): `arcade.js`, `install.js` + `install.css`, `audio.js`, `scores.js`, `input.js`, `ui.js`, `fx.js`, `engine.js`, `feedback.js`, `visits.js` |
| `style.base.css` | Kit base styles (header, dialogs, footer) |
| `sw.js`, `manifest.json`, `icons/` | PWA files |
| `tests/` | `logic.test.mjs`, `kit.test.mjs`, `helpers.mjs`, `smoke.mjs` |

### Saved data

All keys start with `familyArcade:memory-cascade:` (the kit store): `difficulty`, `seenHelp`, `game` (last chosen game), `theme` (last Memory theme), `best:kid` / `best:pro` (Memory Match), `best:simon:kid` / `best:simon:pro` (Pattern Cascade). The global mute is `familyArcade:muted`, shared by all arcade games.

## Privacy & analytics

Your scores and settings stay on your device (browser storage, keys starting with `familyArcade:`). There's no backend, no accounts and no ads.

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

The current version is shown in the footer and the pause menu ("Mindspark v1.0.0"). All changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

Mindspark is **source-available**, not open source in the OSI sense. It is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE.md) (SPDX: `PolyForm-Noncommercial-1.0.0`).

- **Free for noncommercial use:** personal, educational, research, nonprofit and other noncommercial use is allowed under the license terms.
- **Commercial use needs a separate license:** this includes selling it, hosting it as a paid service, or using it inside a business product. Commercial licenses are available from Silverlight DevTech; to ask, open a [GitHub issue on this repo](https://github.com/lance6x5/memory-cascade/issues).
- **Redistribution:** anyone who shares a copy must keep [LICENSE.md](LICENSE.md) and its `Required Notice:` line.

There are no third-party dependencies; all code, art and sound are original. Emoji are drawn with your device's own emoji font.

## Trademarks

Mindspark and its logo are trademarks of Silverlight DevTech. The license covers the code only, not the names or logos, so forks must use a different name and logo.
