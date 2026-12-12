// Mindspark: the card art. Pure data + string builders (no DOM), so Node tests can check it.
// Every emblem is line work drawn on a 48 x 48 grid in one stroke weight; `tone` names the jewel
// colour it is inked in (teal, garnet, ochre or sage; style.css maps tones to colours per theme).
// The card back and card face are Art Nouveau tarot cards drawn on a 120 x 190 grid.

const W = 'fill="currentColor" fill-opacity=".16"'; // translucent wash inside the lines
const D = 'fill="currentColor" stroke="none"'; // solid dot

const f = (n) => Math.round(n * 100) / 100;

/** Rays around (cx, cy) from rIn to rOut. */
function rays(cx, cy, rIn, rOut, n, offset = 0) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = offset + (i * Math.PI * 2) / n;
    d += `M${f(cx + Math.cos(a) * rIn)} ${f(cy + Math.sin(a) * rIn)}L${f(cx + Math.cos(a) * rOut)} ${f(cy + Math.sin(a) * rOut)}`;
  }
  return d;
}

/** A star polygon with `n` points alternating radius rIn / rOut. */
function star(cx, cy, rIn, rOut, n, offset = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = offset + (i * Math.PI) / n;
    const r = i % 2 ? rOut : rIn;
    d += `${i ? 'L' : 'M'}${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}`;
  }
  return `${d}z`;
}

const dots = (pts, r = 1.4) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" ${D}/>`).join('');

/** Emblem id -> { name, tone, art } where art is SVG markup for a 48 x 48 viewBox. */
export const EMBLEMS = {
  // ---------------------------------------------------------------- Animals
  owl: {
    name: 'Owl',
    tone: 'ochre',
    art: `<path d="M14 21c0-7 4-11 10-11s10 4 10 11v8c0 7-4 11-10 11s-10-4-10-11z" ${W}/><path d="M14.5 16 12 8.5l6.5 3.5M33.5 16 36 8.5 29.5 12"/><circle cx="19" cy="21" r="4"/><circle cx="29" cy="21" r="4"/>${dots([[19, 21], [29, 21]], 1.6)}<path d="m22 26 2 3 2-3z"/><path d="m19 33 2 1.6 2-1.6m2 0 2 1.6 2-1.6M20 40v2.5m8-2.5v2.5"/>`
  },
  fox: {
    name: 'Fox',
    tone: 'garnet',
    art: `<path d="m7 11 9 5h16l9-5-3.5 14L24 39 10.5 25z" ${W}/><path d="m11.5 14.5 4 7m21-7-4 7M17 25l3.5 1.2m10.5-1.2-3.5 1.2M18 31.5l6 2.5 6-2.5"/>${dots([[24, 34]], 1.9)}`
  },
  cat: {
    name: 'Cat',
    tone: 'teal',
    art: `<path d="M12 23c0-6 5-10 12-10s12 4 12 10v3c0 8-5 13-12 13s-12-5-12-13z" ${W}/><path d="m13 18.5-1.5-10.5 8.5 5.5M35 18.5l1.5-10.5-8.5 5.5"/><ellipse cx="19" cy="25" rx="2" ry="3"/><ellipse cx="29" cy="25" rx="2" ry="3"/><path d="M22.5 30h3L24 32z"/><path d="m9 30 8 1.2M9 34.5l8-1.5M39 30l-8 1.2m8 3.3-8-1.5"/>`
  },
  hare: {
    name: 'Hare',
    tone: 'sage',
    art: `<path d="M13 41c-2.5-8 1.5-15.5 10-16.5 6.5-.5 10.5 3.5 10.5 9.5 0 4.5-2 7-5.5 7z" ${W}/><circle cx="30" cy="20" r="6" ${W}/><path d="M28 14.5c-2.5-5.5-2-10 .5-11 2.5 1.5 2.5 6.5 1 11m2-.5c1-6 4-9.5 6.5-9.5 1 2-1 7.5-4.5 10.5M35.5 22l3 1"/>${dots([[32, 19]], 1.3)}<circle cx="12.5" cy="36.5" r="2.5"/>`
  },
  fish: {
    name: 'Fish',
    tone: 'teal',
    art: `<path d="M7 24c6.5-8.5 19-10.5 29 0-10 10-22.5 8.5-29 0z" ${W}/><path d="m36 24 6.5-6.5v13zM19.5 18.5c2 3.5 2 7.5 0 11M24 20.5c1.6 2.2 1.6 4.8 0 7m4.5-6.5c1.2 1.8 1.2 4.2 0 6"/>${dots([[14, 22.5]], 1.5)}`
  },
  swallow: {
    name: 'Swallow',
    tone: 'garnet',
    art: `<path d="M5 17c9 .5 13.5 4.5 16.5 9l3-3c3-5.5 8.5-8.5 15-8.5-4.5 3-6.5 6.5-7.5 10.5l7.5 9.5c-5.5 0-8.5-2-10.5-4.5-3.5 3.5-7.5 4.5-12 3.5 3.5-2 5-4.5 6-6.5-5.5-3-12-5.5-18-10z" ${W}/>${dots([[32, 20]], 1.3)}<path d="m38 21.5 3.5-1"/>`
  },
  butterfly: {
    name: 'Butterfly',
    tone: 'ochre',
    art: `<path d="M24 17c-3-6.5-12-10.5-15.5-6.5s2.5 12.5 15.5 14.5c-13 2-14.5 10-10.5 12.5s9.5-3 10.5-10c1 7 6.5 12.5 10.5 10S37 27 24 25c13-2 19-10.5 15.5-14.5S27 10.5 24 17z" ${W}/><path d="M24 15.5v20M24 15.5c-1-4-3-6.5-5.5-7.5m5.5 7.5c1-4 3-6.5 5.5-7.5"/>`
  },
  snail: {
    name: 'Snail',
    tone: 'sage',
    art: `<circle cx="21" cy="26" r="10.5" ${W}/><path d="M21 26a4.5 4.5 0 1 1 4.5 4.5 7.5 7.5 0 0 1-7.5-7.5"/><path d="M6 38.5h30c4 0 7-3 7-7v-5.5M43 26l-2.5-7.5M43 26l3.5-6.5"/>`
  },
  bee: {
    name: 'Bee',
    tone: 'ochre',
    art: `<ellipse cx="16" cy="19" rx="6" ry="3.8" transform="rotate(-30 16 19)" ${W}/><ellipse cx="32" cy="19" rx="6" ry="3.8" transform="rotate(30 32 19)" ${W}/><ellipse cx="24" cy="29" rx="7.5" ry="10" ${W}/><circle cx="24" cy="15.5" r="4"/><path d="M17 26h14M16.8 32h14.4M24 39v4M22 12c-1-2.5-2.5-4-4.5-4.5M26 12c1-2.5 2.5-4 4.5-4.5"/>`
  },
  swan: {
    name: 'Swan',
    tone: 'teal',
    art: `<path d="M7 31c4 6.5 12 9.5 22 9s15-6.5 13-12.5c-4.5 3-10.5 4-14.5 2" ${W}/><path d="M7 31h21.5m0-1c-4.5-4.5-4.5-10.5-.5-14.5s2.5-10.5-2.5-9.5c-2.5.5-3.5 3-3 5.5L18 13"/>${dots([[25, 9]], 1.2)}<path d="M15 35.5c4 1.5 9 1.5 13-.5"/>`
  },
  stag: {
    name: 'Stag',
    tone: 'garnet',
    art: `<path d="M18 23c0-3 3-5.5 6-5.5s6 2.5 6 5.5L28 35c-1 3-2 4.5-4 4.5S21 38 20 35z" ${W}/><path d="M20 18.5c-3.5-3-5.5-7-5.5-12.5M15 10.5 10.5 8M16 14.5l-5.5 1M28 18.5c3.5-3 5.5-7 5.5-12.5M33 10.5 37.5 8M32 14.5l5.5 1M18.5 22.5l-5.5-1.5m21.5 1.5 5.5-1.5"/>${dots([[21.5, 25], [26.5, 25], [24, 36.5]], 1.3)}`
  },
  turtle: {
    name: 'Turtle',
    tone: 'sage',
    art: `<path d="M10 29c0-8 6-14.5 14-14.5S38 21 38 29z" ${W}/><path d="M7.5 29h33M17 29l3-8.5h8l3 8.5M20 20.5l4-6 4 6M38.5 26.5c3 0 5 1 5 3s-2 2.5-5 1.5M14 29l-2.5 5.5M34 29l2.5 5.5"/>`
  },

  // ---------------------------------------------------------------- Celestial (repo theme id: space)
  sun: {
    name: 'Sun',
    tone: 'ochre',
    art: `<circle cx="24" cy="24" r="8.5" ${W}/><path d="${rays(24, 24, 12, 18, 12)}"/><path d="M20.5 22.5h2m3 0h2m-6.5 4.5c1.8 1.5 4.2 1.5 6 0"/>`
  },
  moon: {
    name: 'Moon',
    tone: 'teal',
    art: `<path d="M29 7a17 17 0 1 0 12 27A13.5 13.5 0 1 1 29 7z" ${W}/>${dots([[36, 14], [40, 21]], 1.3)}<path d="${star(37.5, 9, 2.6, 1, 4)}"/>`
  },
  star: {
    name: 'Star',
    tone: 'garnet',
    art: `<path d="${star(24, 25, 17, 7, 5)}" ${W}/><path d="${star(24, 25, 8, 3.3, 5)}"/>`
  },
  comet: {
    name: 'Comet',
    tone: 'ochre',
    art: `<circle cx="32" cy="16" r="5.5" ${W}/><path d="M27.5 20.5 8 40m21.5-17L15 37.5M25 18 11.5 31.5M34 9.5l1-3m3.5 6.5 3-1"/>`
  },
  planet: {
    name: 'Planet',
    tone: 'sage',
    art: `<circle cx="24" cy="24" r="9.5" ${W}/><ellipse cx="24" cy="24" rx="19" ry="5.5" transform="rotate(-20 24 24)"/><path d="M17 21.5c3-1 7-1 11 .5"/>`
  },
  eclipse: {
    name: 'Eclipse',
    tone: 'garnet',
    art: `<circle cx="24" cy="24" r="9.5" fill="currentColor" fill-opacity=".5"/><path d="${rays(24, 24, 12.5, 16, 16)}"/><path d="${rays(24, 24, 18.5, 20, 8, Math.PI / 8)}"/>`
  },
  constellation: {
    name: 'Constellation',
    tone: 'teal',
    art: `<path d="M8 35 17 22.5l11 4L36 11l5 18.5-13-3"/>${dots([[8, 35], [17, 22.5], [28, 26.5], [36, 11], [41, 29.5]], 2.3)}${dots([[12, 12], [40, 41], [22, 40]], 1)}`
  },
  cloud: {
    name: 'Cloud',
    tone: 'sage',
    art: `<path d="M14 34h22a7 7 0 0 0 0-14 10 10 0 0 0-19-2 8 8 0 0 0-3 16z" ${W}/><path d="M17 39.5l-1.5 3m8.5-3-1.5 3m8.5-3-1.5 3"/>`
  },
  lightning: {
    name: 'Lightning',
    tone: 'ochre',
    art: `<path d="M27.5 5.5 13 27h10.5L20 42.5 35.5 20H25z" ${W}/>`
  },
  rainbow: {
    name: 'Rainbow',
    tone: 'teal',
    art: `<path d="M6 37a18 18 0 0 1 36 0" ${W}/><path d="M11.5 37a12.5 12.5 0 0 1 25 0M17 37a7 7 0 0 1 14 0M4 37h40"/>`
  },
  galaxy: {
    name: 'Galaxy',
    tone: 'garnet',
    art: `<path d="M24 24c0-2.5 3.5-3 4.5-.5s-1.5 6-6 5.5S16 24 18.5 19.5s9.5-6 14 -2.5 5 11.5-1 16-16 4-20-2"/>${dots([[24, 24]], 2)}${dots([[10, 12], [38, 38], [40, 10], [8, 38]], 1)}`
  },
  compass: {
    name: 'Compass Star',
    tone: 'sage',
    art: `<path d="${star(24, 24, 19, 4.5, 4)}" ${W}/><path d="${star(24, 24, 10, 3, 4, -Math.PI / 4)}"/>`
  },

  // ---------------------------------------------------------------- Orchard (repo theme id: food)
  apple: {
    name: 'Apple',
    tone: 'garnet',
    art: `<path d="M24 15c-4-3-14-3-14 9 0 9 6 17 14 15 8 2 14-6 14-15 0-12-10-12-14-9z" ${W}/><path d="M24 15c0-4 1-6.5 3-8.5m-2 4c3-3 7-3 9.5-1-3 3-7 3-9.5 1z"/>`
  },
  cherries: {
    name: 'Cherries',
    tone: 'garnet',
    art: `<circle cx="15.5" cy="34" r="6" ${W}/><circle cx="32.5" cy="34" r="6" ${W}/><path d="M15.5 28c2-8 6-14 12.5-18.5M32.5 28c-1-8-2-14-4.5-18.5m0 0c4-2 9-1.5 11.5 2-4 2-8.5 1.5-11.5-2z"/>`
  },
  strawberry: {
    name: 'Strawberry',
    tone: 'garnet',
    art: `<path d="M24 42c-8-4-14-12-14-20 0-4 4-6 14-6s14 2 14 6c0 8-6 16-14 20z" ${W}/><path d="m15.5 16.5 3.5-4.5 5 3 5-3 3.5 4.5M24 15V9.5"/>${dots([[18, 23], [24, 22], [30, 23], [21, 29], [27, 29], [24, 35]], 1.1)}`
  },
  lemon: {
    name: 'Lemon',
    tone: 'ochre',
    art: `<path d="M7 26c0-2 1.5-3 3-3 3-7 10-11 17-9 5 1 9 5 10 9 1.5 0 3 1 3 3s-1.5 3-3 3c-3 7-10 11-17 9-5-1-9-5-10-9-1.5 0-3-1-3-3z" ${W}/><path d="M28 14c1-3 3.5-5 7-5.5-.5 3.5-3 5.5-7 5.5z"/>`
  },
  acorn: {
    name: 'Acorn',
    tone: 'ochre',
    art: `<path d="M14 21c0 10 4 18 10 20.5 6-2.5 10-10.5 10-20.5" ${W}/><path d="M11 21c0-6 6-9.5 13-9.5s13 3.5 13 9.5zM24 11.5V6m-8.5 11.5h17"/>`
  },
  wheat: {
    name: 'Wheat',
    tone: 'ochre',
    art: `<path d="M24 43V11"/>${[14, 21, 28, 35].map((y) => `<ellipse cx="19.5" cy="${y}" rx="2.6" ry="5.2" transform="rotate(-38 19.5 ${y})" ${W}/><ellipse cx="28.5" cy="${y}" rx="2.6" ry="5.2" transform="rotate(38 28.5 ${y})" ${W}/>`).join('')}<ellipse cx="24" cy="8" rx="2.4" ry="4.6" ${W}/>`
  },
  grapes: {
    name: 'Grapes',
    tone: 'teal',
    art: `${[[17, 17], [24, 17], [31, 17], [20.5, 24], [27.5, 24], [17, 31], [24, 31], [31, 31], [20.5, 38], [27.5, 38]].filter((p, i) => i !== 5 && i !== 7).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.8" ${W}/>`).join('')}<path d="M24 13V6m0 2c3-3 8-3 10.5 0-3 2.5-7.5 2.5-10.5 0z"/>`
  },
  plum: {
    name: 'Plum',
    tone: 'teal',
    art: `<circle cx="24" cy="27.5" r="13" ${W}/><path d="M24 14.5c-3 6.5-3 19.5 0 26M24 14.5c0-3 1-5.5 3-7.5m-1.5 3.5c3.5-2.5 7.5-2 9.5.5-3.5 2.5-7 2-9.5-.5z"/>`
  },
  bluebell: {
    name: 'Bluebell',
    tone: 'teal',
    art: `<path d="M11 43c0-18 8-30 25-34"/>${[[16, 25], [23, 16], [32, 12]].map(([x, y]) => `<path d="M${x} ${y}c-3.5 0-4.5 3.5-4.5 7.5h9c0-4-1-7.5-4.5-7.5zm-4.5 7.5-1 1.5m10-1.5 1 1.5" ${W}/>`).join('')}`
  },
  pear: {
    name: 'Pear',
    tone: 'sage',
    art: `<path d="M24 11c-3 0-4 4-4 8 0 3-6 6-6 13 0 6 5 10 10 10s10-4 10-10c0-7-6-10-6-13 0-4-1-8-4-8z" ${W}/><path d="M24 11c0-2 1-4 3-5.5"/>`
  },
  olive: {
    name: 'Olive',
    tone: 'sage',
    art: `<path d="M8 41C18 31 28 20 41 7"/>${[[16, 31, -50], [22, 26, 40], [29, 18, -50], [33, 15, 40]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="6" transform="rotate(${r} ${x} ${y})" ${W}/>`).join('')}<circle cx="15" cy="38" r="3" ${W}/><circle cx="29" cy="26" r="3" ${W}/>`
  },
  peapod: {
    name: 'Pea Pod',
    tone: 'sage',
    art: `<path d="M7 31c8-10 24-16 33-14-4 10-21 18-33 14z" ${W}/><circle cx="16.5" cy="27" r="3"/><circle cx="23.5" cy="24" r="3"/><circle cx="30.5" cy="21" r="3"/><path d="M40 17c1.5-3 4-4.5 6-4.5"/>`
  },

  // ---------------------------------------------------------------- Pattern Cascade arcana
  leaf: {
    name: 'Leaf',
    tone: 'sage',
    art: `<path d="M24 43c-12-8-14-25 0-36 14 11 12 28 0 36z" ${W}/><path d="M24 43V13m0 9-5-4m5 11-6.5-5m6.5 12-6-5m6-8 5-4m-5 11 6.5-5m-6.5 12 6-5"/>`
  }
};

/** Draw an emblem as a standalone <svg> (sized by CSS). */
export function emblemSvg(id, cls = 'emblem') {
  const e = EMBLEMS[id];
  if (!e) return '';
  return `<svg class="${cls} tone-${e.tone}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${e.art}</g></svg>`;
}

// ---------------------------------------------------------------- tarot card back and face (120 x 190)

// One quarter of the back's ornament (top-left). The other three are mirrored copies, so the
// back is symmetric both ways, like a real tarot back that has no "up".
const BACK_QUARTER = [
  // whiplash curve from the medallion to the corner, ending in a curl
  'M60 66c0-12-9-14-15-19s-8-14-2-19 13 0 11 6-7 6-8 2',
  // second, finer whiplash
  'M50 70c-10-2-18-8-20-17s1-17 7-19',
  // corner fan inside the inner rule
  'M12 26c0-8 6-14 14-14M12 34c0-12 10-22 22-22',
  // side tendril beside the medallion
  'M36 95c-9 0-15-6-15-14s7-12 11-8-1 9-4 6',
  // lily bud on the centre line
  'M60 13c-4.5 4-4.5 11 0 15'
].join('');

const BACK_DOTS = [[60, 34], [60, 41], [22, 95], [17, 95], [26, 52]];

/** The card back: deep teal field, gilt double border, whiplash curves, sun-and-moon medallion. */
export function cardBackSvg() {
  const q = `<path d="${BACK_QUARTER}"/>${BACK_DOTS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" class="cb-dot"/>`).join('')}`;
  const mirrored = [
    q,
    `<g transform="matrix(-1 0 0 1 120 0)">${q}</g>`,
    `<g transform="matrix(1 0 0 -1 0 190)">${q}</g>`,
    `<g transform="matrix(-1 0 0 -1 120 190)">${q}</g>`
  ].join('');
  // sun rays: long straight and short wavy, alternating
  let longRays = '';
  let shortRays = '';
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const c = Math.cos(a);
    const s = Math.sin(a);
    if (i % 2 === 0) longRays += `M${f(60 + c * 24)} ${f(95 + s * 24)}L${f(60 + c * 33)} ${f(95 + s * 33)}`;
    else shortRays += `M${f(60 + c * 24)} ${f(95 + s * 24)}Q${f(60 + c * 27 - s * 2)} ${f(95 + s * 27 + c * 2)} ${f(60 + c * 29)} ${f(95 + s * 29)}`;
  }
  return `<svg class="card-art" viewBox="0 0 120 190" aria-hidden="true" focusable="false">
<rect class="cb-field" x="0" y="0" width="120" height="190" rx="9"/>
<g class="cb-line" fill="none" stroke-linecap="round" stroke-linejoin="round">
<rect x="4.5" y="4.5" width="111" height="181" rx="6.5" stroke-width="1.6"/>
<rect x="8.5" y="8.5" width="103" height="173" rx="4" stroke-width=".8"/>
<g stroke-width="1.2">${mirrored}</g>
<path d="${longRays}" stroke-width="1.4"/><path d="${shortRays}" stroke-width="1"/>
<circle class="cb-medallion" cx="60" cy="95" r="21" stroke-width="1.6"/>
<circle cx="60" cy="95" r="16.5" stroke-width=".8"/>
</g>
<path class="cb-moon" d="M64 83a13 13 0 1 0 0 24 10.5 10.5 0 1 1 0-24z"/>
</svg>`;
}

/** The card face: ivory field, gilt rule, an arched window holding the emblem, and a title plate. */
export function cardFaceSvg(id) {
  const e = EMBLEMS[id];
  if (!e) return '';
  return `<svg class="card-art tone-${e.tone}" viewBox="0 0 120 190" aria-hidden="true" focusable="false">
<rect class="cf-field" x="0" y="0" width="120" height="190" rx="9"/>
<g class="cf-line" fill="none" stroke-linecap="round">
<rect x="5" y="5" width="110" height="180" rx="5.5" stroke-width="1.3"/>
<path class="cf-window" d="M18 150V62a42 42 0 0 1 84 0v88z" stroke-width=".9"/>
<path d="M60 14c-3 3-3 7 0 10 3-3 3-7 0-10zM44 21c6-2 11-2 16 3 5-5 10-5 16-3" stroke-width=".9"/>
</g>
<g transform="translate(23 61) scale(1.55)" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${e.art}</g>
<g class="cf-plate"><path class="cf-line" fill="none" d="M18 158h84M18 177h84" stroke-width=".9"/><text x="60" y="171.5" text-anchor="middle" class="cf-title">${e.name.toUpperCase()}</text></g>
</svg>`;
}
