'use strict';
// Shared state and small helpers. Everything the files pass between them lives on G.
const G = {
  VW: 200,
  VH: 420,
  S: 2, // size of the view in art pixels, and screen pixels per art pixel
  cam: 60,
  top: 70,
  home: 70, // left and top edge of the view; home = the ground view
  vel: 0,
  velY: 0,
  goalX: null,
  goalY: null,
  clock: 0,
  viewSet: null, // an hour chosen on the dial: it changes what you see, never what happens
  hourSet: null, // an hour forced by the tools: it changes everything
  L: null, // seconds since start, the light right now
  cur: null,
  next: null,
  veil: 1,
  veilTo: 0,
  parts: [],
  save: null,
  run: true,
  held: null,
  follow: null, // a friend the view goes along with, until you touch the land
  calm: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,

  $: id => document.getElementById(id),
  mk: (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  },
  css: (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`,
  mix: (a, b, t) => a.map((v, i) => lerp(v, b[i], t)),
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  any: a => a[(Math.random() * a.length) | 0],
  span: a => a[0] + Math.random() * (a[1] - a[0]),
  // Picks a key of {name: weight} by its weight.
  weigh: o => {
    let n = 0;
    for (const k in o) n += Math.max(0, o[k]);
    let r = Math.random() * n;
    for (const k in o) {
      r -= Math.max(0, o[k]);
      if (r <= 0) return k;
    }
    return Object.keys(o)[0];
  },
  // A steady number 0..1 for a word, so that places and finds stay put between visits.
  word: s => {
    let h = 7;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  },

  // Game time in milliseconds. skew only moves when a test skips ahead.
  now: () => Date.now() + (G.save ? G.save.skew : 0),
  hour: () => {
    if (G.hourSet !== null) return G.hourSet;
    const d = new Date(G.now());
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  },
  viewHour: () => (G.viewSet !== null ? G.viewSet : G.hour()),
  within: (h, [a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b),
  part: h =>
    h < 5
      ? 'Night'
      : h < 7.5
        ? 'Dawn'
        : h < 11.5
          ? 'Morning'
          : h < 14
            ? 'Midday'
            : h < 17.5
              ? 'Afternoon'
              : h < 20.2
                ? 'Dusk'
                : h < 22
                  ? 'Evening'
                  : 'Night',

  placeName: id => HABITATS[id].label.replace(/^The /, 'the '), // 'the Elderwood', 'Pearl Cove'

  // Big moments keep small talk away for a while.
  quiet: -1,
  hush: () => {
    G.quiet = G.clock + CONFIG.quiet;
  },
  isQuiet: () => G.clock < G.quiet,

  // Little bits of light and leaf that fly off things, in world positions.
  burst: (x, y, c, n, o = {}) => {
    for (let i = 0; i < n; i++)
      G.parts.push({
        x: x + (Math.random() - 0.5) * (o.w || 6),
        y: y + (Math.random() - 0.5) * (o.h || 6),
        vx: (Math.random() - 0.5) * (o.v || 1.4),
        vy: -Math.random() * (o.up ?? 1.2),
        g: o.g ?? 0.02,
        t: 0,
        life: 0.7 + Math.random() * 0.9,
        c,
        s: Math.random() < 0.3 ? 2 : 1,
        glow: o.glow,
      });
  },
  // World to page pixels and back.
  toPage: (x, y) => {
    const r = G.$('view').getBoundingClientRect();
    return [r.left + ((x - G.cam) / G.VW) * r.width, r.top + ((y - G.top) / G.VH) * r.height];
  },
  toWorld: (px, py) => {
    const r = G.$('view').getBoundingClientRect();
    return [((px - r.left) / r.width) * G.VW + G.cam, ((py - r.top) / r.height) * G.VH + G.top];
  },
  // Glides the view so that a place is in the middle.
  look: (x, y) => {
    G.goalX = clamp(x - G.VW / 2, 0, W - G.VW);
    G.goalY = clamp(y - G.VH * 0.5, CONFIG.highest, CONFIG.lowest - G.VH);
    G.vel = G.velY = 0;
    if (G.calm) {
      G.cam = G.goalX;
      G.top = G.goalY;
    }
  },
};
