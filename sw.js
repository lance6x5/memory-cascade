// Family Arcade service worker (kit template). Per game, change ONLY:
//   GAME_ID        = the repo/folder name (same as arcade.config.js id)
//   CACHE_VERSION  = version.js VERSION (bump on every release so players get the update)
//   ASSETS         = every file the game needs offline (tests/kit.test.mjs checks the list)
// Everything else stays as-is. It precaches the game, serves it cache-first, and on activate
// deletes ONLY this game's old caches ("familyArcade-<id>-*"): other apps share this origin.
// Cross-origin requests (e.g. the anonymous visit counter) are never cached or intercepted.
// Mindspark has two designs served by this one worker (scope = the app root): Classic at ./ and
// New in ./new/ (which registers ../sw.js with scope ../). ASSETS lists the files of both, and each
// page is cached under its own address so neither design ever opens the other one offline.

const GAME_ID = 'memory-cascade';
const CACHE_VERSION = '1.2.0';
const CACHE_PREFIX = `familyArcade-${GAME_ID}-`;
const CACHE = `${CACHE_PREFIX}v${CACHE_VERSION}`;

const ASSETS = [
  // Shared by both designs
  './',
  './index.html',
  './design.js',
  './version.js',
  './manifest.json',
  './style.base.css',
  './shared/arcade.js',
  './shared/audio.js',
  './shared/engine.js',
  './shared/feedback.js',
  './shared/fx.js',
  './shared/input.js',
  './shared/install.css',
  './shared/install.js',
  './shared/scores.js',
  './shared/ui.js',
  './shared/visits.js',
  './icons/silverlight-mark.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  // Classic design (the app root)
  './style.css',
  './game.js',
  './logic.js', // list EVERY game-specific module and asset (tests/kit.test.mjs checks)
  './arcade.config.js',
  './icons/logo.svg',
  './icons/logo-dark.svg',
  './icons/mark.svg',
  './icons/favicon.svg',
  './icons/maskable.svg',
  // New design (new/; tests/design.test.mjs checks this list)
  './new/',
  './new/index.html',
  './new/style.css',
  './new/game.js',
  './new/logic.js',
  './new/emblems.js',
  './new/arcade.config.js',
  './new/icons/favicon.svg',
  './new/icons/icon-192.png',
  './new/icons/sunburst.svg',
  './new/fonts/italiana-latin-400-normal.woff2',
  './new/fonts/proza-libre-latin-400-normal.woff2',
  './new/fonts/proza-libre-latin-600-normal.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch cross-origin (visit counter)
  if (!url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;

  if (req.mode === 'navigate') {
    // Network first for the page so updates arrive quickly; fall back to the cached page offline.
    // Each design's page is cached under its own address (./index.html or ./new/index.html).
    const scopePath = new URL('./', self.registration.scope).pathname;
    const page = url.pathname.startsWith(`${scopePath}new/`) ? './new/index.html' : './index.html';
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic' && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(page, copy));
          }
          return res;
        })
        .catch(() => caches.match(page, { ignoreSearch: true }).then((r) => r || caches.match(page === './index.html' ? './' : './new/')))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
    )
  );
});
