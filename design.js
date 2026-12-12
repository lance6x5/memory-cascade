// Mindspark design switch: "Design: Classic | New". © 2026 Silverlight DevTech.
// Classic (the original design) lives at the app root, New (the tarot table) in ./new/. Both pages
// load this file as a plain blocking script in <head>, and mark themselves with
// <html data-design="classic|new">. The choice is kept on this device under localStorage
// "mindspark.design" ("classic" or "new"); no choice means New. Both designs share the same
// saved games and scores (familyArcade:memory-cascade:*), so switching keeps everything.
//
// - On load, a page whose design is not the saved one moves to the other page with
//   location.replace (no extra history entry, so Back never bounces between them).
// - ?design=classic|new on either page saves that choice first (handy for links and tests).
// - The header buttons [data-design-choice] save the choice and switch at once.
(function () {
  'use strict';
  var KEY = 'mindspark.design';
  var root = document.documentElement;
  var here = root.getAttribute('data-design') === 'new' ? 'new' : 'classic';

  function normalize(v) {
    return v === 'classic' ? 'classic' : 'new';
  }
  function load() {
    try {
      return normalize(localStorage.getItem(KEY));
    } catch (e) {
      return here; // storage blocked: stay on this page rather than bounce between designs
    }
  }
  function save(v) {
    try {
      localStorage.setItem(KEY, normalize(v));
    } catch (e) {
      /* storage blocked: the switch still works for this visit */
    }
  }
  /** URL of the page for design `d`, keeping any other query and the hash. */
  function urlFor(d) {
    var u = new URL(d === here ? './' : here === 'new' ? '../' : './new/', location.href);
    var params = new URLSearchParams(location.search);
    params.delete('design');
    u.search = params.toString();
    u.hash = location.hash;
    return u.href;
  }
  function go(d) {
    if (d === here) return false;
    root.style.visibility = 'hidden'; // no flash of the page we are leaving (CSSOM is CSP-safe)
    location.replace(urlFor(d));
    return true;
  }

  // ?design=... saves the choice, then the address is tidied up (or we move to the other page).
  var linked = new URLSearchParams(location.search).has('design');
  if (linked) save(new URLSearchParams(location.search).get('design'));
  if (!go(load())) {
    if (linked && history.replaceState) history.replaceState(history.state, '', urlFor(here));
    window.addEventListener('pageshow', function (e) {
      // Coming back from the back/forward cache after switching in another visit: follow the choice.
      if (e.persisted && !go(load())) root.style.visibility = '';
    });
  }

  function wire() {
    var buttons = document.querySelectorAll('[data-design-choice]');
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      var d = normalize(b.getAttribute('data-design-choice'));
      b.setAttribute('aria-pressed', d === here ? 'true' : 'false');
      b.addEventListener('click', function (ev) {
        var choice = normalize(ev.currentTarget.getAttribute('data-design-choice'));
        save(choice);
        go(choice);
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
