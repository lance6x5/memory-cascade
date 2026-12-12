# Changelog

All notable changes to Mindspark are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.1] - 2026-12-12

### Changed

- The new design is now what first-time visitors see. If you picked Classic, it stays your choice, and the Design switch is still there to change it any time.

## [1.2.0] - 2026-12-11

### Added

- **Design: Classic | New.** The original design is back as the default; the new design is one tap away under Design: New. The switch sits in the header next to More games in both designs, takes effect at once and is remembered on this device. Your best scores, records and settings (including your theme or deck) are shared by both designs, so you can switch back and forth without losing anything.

### Changed

- Mindspark opens in the **Classic** design again: emoji cards on the night-blue board, the Animals, Space and Food themes, and the original logo and app icon. The Art Nouveau tarot table from 1.1.0, with its untimed clock and personal records, is now the **New** design.
- Both designs work offline and update together.

### Fixed

- Classic keeps the 1.1.0 fixes: no stray "null" line on the results card, and the Pattern Cascade results say "Pattern ended".

## [1.1.0] - 2026-12-11

### Added

- **Untimed play** for Memory Match: pick Clock: Untimed on the start screen to play at your own pace. The clock counts up instead of down; untimed games don't change your best score but do count for your records.
- **Personal records** for Memory Match: your fewest moves and fastest clear, kept separately for Kid and Pro, shown on the start screen and in the results (with "new record" when you beat one).
- A live **Moves** count next to Pairs and Score while you play.
- A **Start now** button during the Kid peek, and spoken updates for screen readers (each card you turn, matches, misses, the last 10 seconds and every Pattern turn).

### Changed

- **A new look: an Art Nouveau tarot table.** Cards have an ornate card back (whiplash curves, a sun-and-moon medallion, a gilt border) and ivory faces with hand-drawn line emblems in teal, garnet, ochre and sage. The table is green baize in dark mode and a cream parlour tablecloth in light mode, following your system setting. Headings are set in Italiana and everything else in Proza Libre, both bundled with the game so it still works offline.
- Cards now **turn over in real 3D**, are **dealt from the deck** at the start of each game, and matched pairs **settle into a gilded frame** with a brief sheen. A mismatch shows a garnet edge and a small shake before the cards turn back, and the line above the board says which two cards didn't match.
- The decks are now **Animals, Celestial and Orchard**, twelve drawn emblems each instead of emoji. Your saved deck choice carries over (Space becomes Celestial, Food becomes Orchard).
- **Pattern Cascade** now uses four arcana cards (Sun, Moon, Star and Leaf) around a medallion that tells you when to watch and when it's your turn, and names the card you missed.
- The start screen shows both games as cards on the table, with the deck, clock, your records and one Play button beside them. On a phone everything fits on one screen with Play at the bottom.
- The Kid peek countdown sits above the board instead of covering the cards you are trying to remember.
- Every card and arcanum is now a real button, so you can Tab to the board, move with the arrow keys and turn cards with Enter or Space; touch targets are at least 44 px.
- The pause button is greyed out on the start screen, where there is nothing to pause.
- New tarot-card app icon and logo.

### Fixed

- The results card no longer shows a stray "null" line above the score when you don't beat your best.
- The Pattern Cascade results title said "Pattern complete" when the game had ended; it now says "Pattern ended".

## [1.0.0] - 2026-11-27

### Added

- Mindspark, a two-in-one brain game with a start screen to pick the game (and the Memory theme).
- Memory Match: a timed card-flipping memory grid with Animals, Space and Food themes using standard Unicode emoji. Kid Mode: 4×3 board, 2-minute timer, a short peek at all cards first. Pro Mode: 6×4 board, 75-second timer. Score = 100 per pair + streak bonuses + 10 per second left on a cleared board.
- Pattern Cascade: a Simon-style musical sequence game with 4 glowing tiles, each with its own synthesized note; the pattern grows by one every round. Kid Mode replays slower and allows one mistake per game; Pro Mode is faster and speeds up each round. Score = rounds completed.
- Controls: keys 1–4 or arrow keys for the tiles, arrows + Enter/Space for the cards, M for the menu, plus tap/click everywhere. Best scores saved per game and per difficulty (Memory Kid/Pro, Pattern Kid/Pro).
- How to Play dialog (shown on first visit, any time via "?"), pause/resume with P, Esc or the pause button, auto-pause when the tab is hidden, and a game-over screen with score, best score, a "New high score!" celebration and Play again.
- Synthesized sound effects and tile notes (Web Audio, no audio files) with a global mute shared by all Family Arcade games; card flips, particles and gentle shake that respect `prefers-reduced-motion`.
- Fixed-timestep loop, crisp high-DPI canvas that adapts to portrait and landscape screens (the Memory grid turns sideways on phones), 48px touch targets, no page scroll or pinch-zoom inside the game.
- "Install app" button in the header, installable offline-capable PWA with a hand-written service worker (`familyArcade-memory-cascade-v1.0.0`) that only ever deletes its own old caches and never touches the visit counter request.
- Branding: Mindspark logo and mark (two memory cards, one flipped to reveal a spark, over four pattern dots), favicon, SVG + PNG PWA icons, ink-blue/spark-orange/mint palette.
- In-app Feedback menu (footer and pause menu) that opens pre-filled GitHub issue forms, issue templates, and CONTRIBUTING.md with the triage flow.
- Anonymous visit counter in the footer via [Abacus](https://github.com/JasonLovesDoggo/abacus): one hit per browser session, no game data, skipped on localhost and with Do Not Track / Global Privacy Control.
- Studio credit in the footer (Silverlight DevTech mark, copyright, license link and "More apps" link to https://lance6x5.github.io/), a "More games" link in the header, `LICENSE.md` (PolyForm Noncommercial 1.0.0), README License and Trademarks sections.
- Built on the Family Arcade kit (`shared/`, unchanged). Plain-Node tests (`node --test`) for shuffling/pairing, timer scoring and sequence checking plus the kit, and a dependency-free headless-browser smoke test (`tests/smoke.mjs`).

[Unreleased]: https://github.com/lance6x5/memory-cascade/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/lance6x5/memory-cascade/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/lance6x5/memory-cascade/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/lance6x5/memory-cascade/releases/tag/v1.0.0
