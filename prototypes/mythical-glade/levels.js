// The depths under each habitat, and what stands down there. The land above is shaped in the *-land-art.js files.
const DEEP_TOP = 496, DEEP_H = CONFIG.lowest - DEEP_TOP;
const crown = (z, x, y, rx, ry, r, leaf) => ({ ...thing(x, y + ry * 1.5, rx * 2.7, ry * 3.1, (p, c, b) => { const cy = b - ry * 1.4; p.foliage(c, cy + ry * .15, rx * .95, ry * .75, r, { lift: -.08, clump: 7 }); p.foliage(c - rx * .5, cy - ry * .1, rx * .55, ry * .6, r, { clump: 7 }); p.foliage(c + rx * .5, cy, rx * .52, ry * .55, r, { clump: 7, lift: -.08 }); p.foliage(c, cy - ry * .45, rx * .62, ry * .55, r, { clump: 7, lift: .07 }); }, { sway: 1, tap: 'leaves', leaf }), z, noShade: true });

// The world under the ground: a crust with a mouth at o.gap, a back wall with its own light, then whatever o.build shapes in it.
// Painted in steps, so that it can be done in quiet moments: see World. A step may start with any seed.
function* deepSteps(o) {
  const p = new Paint(W, DEEP_H, 0, DEEP_TOP); reseed(o.seed);
  const gap = o.gap, gw = o.gapW || 30, line = via(o.roof, 10), edge = x => CRUST + noise(x / 22, o.seed) * 9 + noise(x / 5, 2) * 3, m = MAT[o.mat || 'earth'];
  const roof = x => Math.max(edge(x) + 9, line(x) + (fbm(x / 26, o.seed) - .5) * 22 + Math.pow(noise(x / 7, o.seed + 3), 3) * (o.drips ?? 34) - Math.max(0, 1 - Math.abs(x - gap) / (gw + 26)) * 60);
  const [lx, ly, lrx, lry] = o.glow;
  for (let x = 0; x < W; x++) {
    if (x % 24 === 23) yield;
    const e = edge(x), r = roof(x), open = Math.abs(x - gap) < gw + (noise(x, 6) - .5) * 5;
    for (let y = e | 0; y < CONFIG.lowest; y++) {
      if (!open && y < r) { const k = y - e; p.put(x, y, k < 3 ? o.lip : o.crust, k < 3 ? .8 - k * .12 : m(x, y, o.seed) + .1 - k / 260 - (r - y < 6 ? .22 : 0), .4); }
      else { const d = Math.hypot((x - lx) / lrx, (y - ly) / lry), shaft = Math.max(0, 1 - Math.abs(x - gap) / 70) * .22 * (1 - (y - 510) / 330); p.put(x, y, o.wall, .7 - d * .5 + shaft + (fbm(x / 40, y / 24) - .5) * .5 + (m(x * .7, y * .7, o.seed + 9) - .5) * .4 - (y - r < 14 && !open ? .18 : 0), .7); }
    }
  }
  yield; yield* o.build(p, roof); return p;
}
// Things that stand in the depths.
const under = (...ts) => ts.map(t => ({ ...t, deep: true }));
const kelp = (x, y, h) => ({ ...thing(x, y, 34, h + 6, (p, c, b) => { for (const [dx, k] of [[-6, .8], [0, 1], [6, .65]]) for (let i = 0; i < h * k; i++) { const X = c + dx + Math.sin(i / 9 + dx) * 3; p.put(X, b - i, RAMP.palm, .45 + i / h * .2); p.put(X + 1, b - i, RAMP.palm, .25); if (i % 7 < 4) for (let j = 1; j < 6 - i % 7; j++) p.put(X + (i % 14 < 7 ? j : -j), b - i - j * .5, RAMP.palm, .75 - j * .06); } }, { sway: 2, tap: 'leaves', leaf: '#a6cc6c' }) });
const coral = (x, y, r, col) => thing(x, y, 48, 44, (p, c, b) => { const grow = (X, Y, a, L, w) => { if (L < 4) return; for (let i = 0; i < L; i++) { X += Math.cos(a); Y += Math.sin(a); for (let k = -w; k <= w; k++) p.put(X + k, Y, r, .5 - k * .13, .2); } grow(X, Y, a - rr(.3, .6), L * .72, w * .75); grow(X, Y, a + rr(.3, .6), L * .72, w * .75); }; grow(c, b, -1.57, 13, 2.4); }, { tap: 'crystal', glow: shine((a, g, B) => Math.max(a, B) > 215), halo: [0, -20, 26, col] });
const glowCap = { t: ramp('1b5f78 258f9a 48c4bd 9cf0dc'), v: ramp('5b3f9c 8a62cc bf98ee ecd6ff') };
const capT = (r, g, b) => g > 135 && r < 175, capV = (r, g, b) => b > 195 && g < 220;
const AMBER = ramp('8c2f4a c85050 f58a5a ffd08a fff4d0'), TEAL = ramp('1c6f8a 2fa8ae 74dccb d2ffee'), PINK = ramp('a84f7c e07a94 ffb0a8 ffe0d0 ffffff');
const doors = (p, list) => { for (const [x, y, w, h] of list) for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) { if (j > h - 3 && Math.abs(i) > w - 1) continue; const rim = Math.abs(i) === w || j === h - 1; p.rgb(x + i, y - j, rim ? [246, 189, 124] : j < h * .45 ? [226, 128, 66] : [74, 31, 51]); } };


// The game asks for each habitat's land in two steps: HABITATS[id].paint() shapes it, then LEVELS[id]() hands over the rest.
const LEVELS = {};
for (const id of ['forest', 'coastal', 'alpine', 'mesa']) LEVELS[id] = () => (HABITATS[id].after = LAND.made[id].after, HABITATS[id].beds = LAND.made[id].beds, { ...LAND.made[id], things: [], spots: [], drop: () => false });
