// Mindspark: the Classic / New design switch (design.js) and the wiring of the two designs.
// Classic (the original design) is the app root, New is in new/. Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix } from 'node:path';
import vm from 'node:vm';
import { fakeStorage } from './helpers.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KEY = 'mindspark.design';

/** Run design.js on a fake page. Returns where it navigated (null = stayed) and the storage. */
function runDesign({ page, design, saved, storage = fakeStorage(), broken = false }) {
  if (saved !== undefined) storage.setItem(KEY, saved);
  const attrs = { 'data-design': design };
  const listeners = {};
  const buttons = ['classic', 'new'].map((d) => ({
    attrs: { 'data-design-choice': d },
    getAttribute(n) {
      return this.attrs[n] ?? null;
    },
    setAttribute(n, v) {
      this.attrs[n] = String(v);
    },
    addEventListener(type, fn) {
      this.click = () => fn({ currentTarget: this });
    }
  }));
  const loc = new URL(page);
  const out = { replaced: null, history: null };
  const ctx = {
    URL,
    URLSearchParams,
    location: {
      get href() {
        return loc.href;
      },
      get search() {
        return loc.search;
      },
      get hash() {
        return loc.hash;
      },
      replace(u) {
        out.replaced = u;
      }
    },
    history: { state: null, replaceState: (s, t, u) => (out.history = u) },
    localStorage: broken
      ? {
          getItem() {
            throw new Error('blocked');
          },
          setItem() {
            throw new Error('blocked');
          }
        }
      : storage,
    window: { addEventListener: (t, fn) => (listeners[t] = fn) },
    document: {
      readyState: 'complete',
      documentElement: { style: {}, getAttribute: (n) => attrs[n] ?? null },
      querySelectorAll: () => buttons,
      addEventListener() {}
    }
  };
  vm.runInNewContext(read('design.js'), ctx);
  return Object.assign(out, { storage, buttons, hidden: ctx.document.documentElement.style.visibility === 'hidden' });
}

const APP = 'https://lance6x5.github.io/memory-cascade/';

test('a first-time visitor on the app address goes to the New design', () => {
  const r = runDesign({ page: APP, design: 'classic' });
  assert.equal(r.replaced, `${APP}new/`);
  assert.equal(r.hidden, true);
  assert.equal(r.storage.getItem(KEY), null, 'nothing is saved until the player switches');
});

test('New without a saved choice stays on New', () => {
  const r = runDesign({ page: `${APP}new/`, design: 'new' });
  assert.equal(r.replaced, null);
  assert.equal(r.hidden, false);
  assert.deepEqual(r.buttons.map((b) => b.attrs['aria-pressed']), ['false', 'true']);
});

test('the saved choice opens the matching page (and never bounces)', () => {
  assert.equal(runDesign({ page: APP, design: 'classic', saved: 'new' }).replaced, `${APP}new/`);
  assert.equal(runDesign({ page: `${APP}index.html`, design: 'classic', saved: 'new' }).replaced, `${APP}new/`);
  assert.equal(runDesign({ page: `${APP}new/`, design: 'new', saved: 'new' }).replaced, null);
  assert.equal(runDesign({ page: APP, design: 'classic', saved: 'classic' }).replaced, null);
  assert.equal(runDesign({ page: APP, design: 'classic', saved: 'weird' }).replaced, `${APP}new/`, 'unknown values mean New');
  assert.equal(runDesign({ page: `${APP}new/`, design: 'new', saved: 'weird' }).replaced, null);
  assert.equal(runDesign({ page: `${APP}new/`, design: 'new', saved: 'classic' }).replaced, APP);
});

test('the buttons save the choice and switch at once', () => {
  const r = runDesign({ page: APP, design: 'classic' });
  r.buttons[1].click();
  assert.equal(r.storage.getItem(KEY), 'new');
  assert.equal(r.replaced, `${APP}new/`);
  const n = runDesign({ page: `${APP}new/#x`, design: 'new', saved: 'new' });
  assert.deepEqual(n.buttons.map((b) => b.attrs['aria-pressed']), ['false', 'true']);
  n.buttons[1].click();
  assert.equal(n.replaced, null, 'choosing the current design does nothing');
  n.buttons[0].click();
  assert.equal(n.storage.getItem(KEY), 'classic');
  assert.equal(n.replaced, `${APP}#x`, 'the hash is kept');
});

test('?design= saves the choice and is removed from the address', () => {
  const r = runDesign({ page: `${APP}?design=new&x=1`, design: 'classic' });
  assert.equal(r.storage.getItem(KEY), 'new');
  assert.equal(r.replaced, `${APP}new/?x=1`);
  const s = runDesign({ page: `${APP}new/?design=new`, design: 'new' });
  assert.equal(s.replaced, null);
  assert.equal(s.history, `${APP}new/`);
});

test('blocked storage stays on the current page without throwing', () => {
  assert.equal(runDesign({ page: APP, design: 'classic', broken: true }).replaced, null);
  assert.equal(runDesign({ page: `${APP}new/`, design: 'new', broken: true }).replaced, null);
});

// ---------------------------------------------------------------- page wiring

for (const [page, design, prefix] of [['index.html', 'classic', './'], ['new/index.html', 'new', '../']]) {
  test(`${page} loads the switch first and shows "Design: Classic | New"`, () => {
    const html = read(page);
    assert.match(html, new RegExp(`<html lang="en" data-design="${design}">`));
    const head = html.slice(0, html.indexOf('</head>'));
    const firstAsset = head.search(/<(script|link)\b/);
    assert.equal(head.slice(firstAsset).indexOf(`<script src="${prefix}design.js"></script>`), 0, 'design.js is the first asset in <head>');
    assert.match(html, /class="mode-toggle design-toggle" role="group" aria-label="Design"/);
    assert.match(html, />Design:</);
    for (const d of ['classic', 'new']) {
      assert.match(html, new RegExp(`data-design-choice="${d}" aria-pressed="${d === design}"`));
    }
    assert.match(html, /© 2026 Silverlight DevTech/);
  });

  test(`${page}: every local link and script exists (relative paths only)`, () => {
    const html = read(page);
    assert.doesNotMatch(html, /(src|href)="\/(?!\/)/, 'no root-absolute paths');
    const dir = posix.dirname(page);
    for (const [, url] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      if (/^https?:/.test(url)) continue;
      assert.ok(existsSync(join(ROOT, posix.join(dir, url))), `${page}: missing ${url}`);
    }
  });
}

test('the New design uses the root kit, version and service worker', () => {
  for (const f of ['new/game.js', 'new/arcade.config.js']) {
    for (const [, spec] of read(f).matchAll(/from '(\.{1,2}\/[^']+)'/g)) {
      assert.ok(existsSync(join(ROOT, posix.join('new', spec))), `${f}: missing import ${spec}`);
    }
  }
  assert.match(read('new/arcade.config.js'), /from '\.\.\/version\.js'/);
  assert.match(read('new/arcade.config.js'), /serviceWorker: false/);
  assert.match(read('new/game.js'), /register\('\.\.\/sw\.js', \{ scope: '\.\.\/' \}\)/);
  assert.ok(!existsSync(join(ROOT, 'new/sw.js')), 'one service worker for both designs');
  assert.ok(!existsSync(join(ROOT, 'new/manifest.json')), 'one manifest for both designs');
});

test('the service worker precaches every file of the New design', () => {
  const sw = read('sw.js');
  const assets = [...(/const ASSETS = \[([\s\S]*?)\];/.exec(sw)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const walk = (d) => readdirSync(join(ROOT, d)).flatMap((f) => (statSync(join(ROOT, d, f)).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`]));
  for (const f of walk('new')) assert.ok(assets.includes(`./${f}`), `sw.js ASSETS is missing ./${f}`);
  for (const a of ['./new/', './design.js']) assert.ok(assets.includes(a), a);
  assert.match(sw, /'\.\/new\/index\.html' : '\.\/index\.html'/, 'each design page is cached under its own address');
});
