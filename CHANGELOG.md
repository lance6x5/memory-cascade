# Changelog

All notable changes to Mindspark are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/lance6x5/memory-cascade/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/lance6x5/memory-cascade/releases/tag/v1.0.0
