// The height of each habitat: what rises above the ground, what lies below it, and the paths between.
const DEEP_TOP = 496, DEEP_H = CONFIG.lowest - DEEP_TOP;

// A large painted structure. z decides what it stands in front of; things on its ledges use z + a little.
function mass(x0, y0, w, h, z, draw, o = {}) {
  const p = new Paint(w, h, x0, y0); reseed(x0 * 31 + h * 7 + w); draw(p);
  return { x: x0 + w / 2, y: y0 + h, w, h, z, p, mass: true, tap: 'stone', ...o };
}
const on = (z, ...ts) => ts.map(t => ({ ...t, z }));
// Stacked ledges, highest at the back. tiers: [centre, height, half width], lowest first.
function crag(base, tiers, o, extra) {
  const x0 = Math.min(...tiers.map(t => t[0] - t[2])) - 26, x1 = Math.max(...tiers.map(t => t[0] + t[2])) + 26, top = Math.min(...tiers.map(t => t[1])) - 20;
  return mass(x0, top, x1 - x0, base + 8 - top, base, p => {
    for (let i = tiers.length; i--;) { const [cx, y, hw] = tiers[i]; p.tier(cx, y, hw, 17 - i * 1.6, { ...o, base: i ? tiers[i - 1][1] : base, grass: o.grass }); if (i) p.tier(cx, y, hw + 11, 19 - i * 1.4, { ...o, taper: 17, grass: o.grass }); } // a broad lip gives room to roam
    if (extra) extra(p);
  }, { foot: [tiers[0][0], tiers[0][2] + 6] });
}
const span = (z, x0, y0, x1, y1, sag, rmp, rail, o = {}) => { const t = Math.min(y0, y1) - 18, h = Math.max(y0, y1) + sag + 12 - t; return mass(x0 - 4, t, x1 - x0 + 8, h, z, p => p.bridge(x0, y0, x1, y1, sag, rmp, rail), { tap: null, ...o }); };
const crown = (z, x, y, rx, ry, r, leaf) => ({ ...thing(x, y + ry * 1.5, rx * 2.7, ry * 3.1, (p, c, b) => { const cy = b - ry * 1.4; p.foliage(c, cy + ry * .15, rx * .95, ry * .75, r, { lift: -.08, clump: 7 }); p.foliage(c - rx * .5, cy - ry * .1, rx * .55, ry * .6, r, { clump: 7 }); p.foliage(c + rx * .5, cy, rx * .52, ry * .55, r, { clump: 7, lift: -.08 }); p.foliage(c, cy - ry * .45, rx * .62, ry * .55, r, { clump: 7, lift: .07 }); }, { sway: 1, tap: 'leaves', leaf }), z, noShade: true });

// The world under the ground: a crust, a hollow with a back wall, ledges, and a floor.
function deepPaint(o) {
  const p = new Paint(W, DEEP_H, 0, DEEP_TOP); reseed(o.seed);
  const edge = x => 508 + noise(x / 22, o.seed) * 9 + noise(x / 5, 2) * 3, gap = o.gap;
  const roof = x => 556 + fbm(x / 30, o.seed) * 34 + Math.pow(noise(x / 7, o.seed + 3), 3) * 46 - Math.max(0, 1 - Math.abs(x - gap) / 54) * 70;
  for (let x = 0; x < W; x++) {
    const e = edge(x), r = roof(x), open = Math.abs(x - gap) < 21 + (noise(x, 6) - .5) * 4;
    for (let y = e | 0; y < CONFIG.lowest; y++) {
      if (!open && y < r) { const k = y - e; p.put(x, y, k < 3 ? o.lip : o.crust, k < 3 ? .8 - k * .12 : .62 - k / 170 + (noise(y / 5 + noise(x / 40, 1) * 3, 3) - .5) * .4 + cell(x / 15, y / 11, 4) - (r - y < 4 ? .25 : 0) + (r - y < 1.5 ? .5 : 0), .4); }
      else { const d = Math.hypot((x - o.glow[0]) / 230, (y - o.glow[1]) / 150), shaft = Math.max(0, 1 - Math.abs(x - gap) / 60) * .22 * (1 - (y - 510) / 330); p.put(x, y, o.wall, .74 - d * .5 + shaft + (fbm(x / 24, y / 15) - .5) * .5 + cell(x / 30, y / 24, 8) * .4 - (y - r < 14 && !open ? .18 : 0), .7); }
    }
  }
  for (let i = 0; i < 13; i++) { const x = rr(0, W), w = rr(5, 13), b = 770, h = rr(24, 105); for (let j = 0; j < h; j++) { const hw = w * Math.pow(1 - j / h, .6) + 1; for (let k = -hw; k <= hw; k++) p.put(x + k, b - j, o.wall, .5 - k / hw * .14 + j / h * .1 + (noise((x + k) / 3, j / 6) - .5) * .2, .6); } }
  if (o.behind) o.behind(p, roof);
  for (let x = 0; x < W; x++) { const f = 752 + noise(x / 28, o.seed + 9) * 11; for (let y = f | 0; y < CONFIG.lowest; y++) p.put(x, y, o.floor, .62 + (fbm(x / 26, y / 8) - .5) * .75 - (y - f) / 260 + (y - f < 2 ? .22 : 0), .6); }
  const [px, py, rx, ry] = o.pool; for (let y = py - ry; y <= py + ry; y++) for (let x = px - rx; x <= px + rx; x++) { const q = Math.hypot((x - px) / rx, (y - py) / ry) + (noise(x / 9, y / 4) - .5) * .16; if (q < 1) p.put(x, y, o.poolRamp, .35 + (1 - q) * .3 + (noise(x / 14, y / 2.5) - .5) * .5, .7); else if (q < 1.1) p.put(x, y, o.floor, .9); }
  for (const [cx, y, hw] of o.ledges) p.tier(cx, y, hw, 14, { top: o.floor, face: o.crust, style: o.style, base: 768, taper: hw < 40 ? 34 : 0, grass: o.grass, drip: o.grass ? 6 : 1 });
  for (const c of o.climbs) p.climb(...c);
  if (o.front) o.front(p, roof);
  return p;
}
const kelp = (x, y, h) => ({ ...thing(x, y, 34, h + 6, (p, c, b) => { for (const [dx, k] of [[-6, .8], [0, 1], [6, .65]]) for (let i = 0; i < h * k; i++) { const X = c + dx + Math.sin(i / 9 + dx) * 3; p.put(X, b - i, RAMP.palm, .45 + i / h * .2); p.put(X + 1, b - i, RAMP.palm, .25); if (i % 7 < 4) for (let j = 1; j < 6 - i % 7; j++) p.put(X + (i % 14 < 7 ? j : -j), b - i - j * .5, RAMP.palm, .75 - j * .06); } }, { sway: 2, tap: 'leaves', leaf: '#a6cc6c' }) });
const coral = (x, y, r, col) => thing(x, y, 48, 44, (p, c, b) => { const grow = (X, Y, a, L, w) => { if (L < 4) return; for (let i = 0; i < L; i++) { X += Math.cos(a); Y += Math.sin(a); for (let k = -w; k <= w; k++) p.put(X + k, Y, r, .5 - k * .13, .2); } grow(X, Y, a - rr(.3, .6), L * .72, w * .75); grow(X, Y, a + rr(.3, .6), L * .72, w * .75); }; grow(c, b, -1.57, 13, 2.4); }, { tap: 'crystal', glow: shine((a, g, B) => Math.max(a, B) > 215), halo: [0, -20, 26, col] });
const glowCap = { t: ramp('1b5f78 258f9a 48c4bd 9cf0dc'), v: ramp('5b3f9c 8a62cc bf98ee ecd6ff') };
const capT = (r, g, b) => g > 135 && r < 175, capV = (r, g, b) => b > 195 && g < 220;
const AMBER = ramp('8c2f4a c85050 f58a5a ffd08a fff4d0'), TEAL = ramp('1c6f8a 2fa8ae 74dccb d2ffee'), PINK = ramp('a84f7c e07a94 ffb0a8 ffe0d0 ffffff');
const doors = (p, list) => { for (const [x, y, w, h] of list) for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) { if (j > h - 3 && Math.abs(i) > w - 1) continue; const rim = Math.abs(i) === w || j === h - 1; p.rgb(x + i, y - j, rim ? [246, 189, 124] : j < h * .45 ? [226, 128, 66] : [74, 31, 51]); } };

/* Each habitat adds: things (with z), spots for flowers [kind, x, y, z, deep], the deep, and its paths.
   nodes are places a creature can stand; links are the ways between them: [from, to, kind, sag]. */
const LEVELS = {
  forest() {
    const M = RAMP.meadow, o = (y) => ({ top: M, face: RAMP.bark, style: 'wood', taper: 20, grass: true, drip: 9 });
    const tree = (x, base, h, w0, w1, shelves, climbs, hollow) => mass(x - 100, base - h - 10, 200, h + 20, base, p => {
      p.trunk(x, base, h, w0, w1, RAMP.bark, { moss: M, bend: 3, flare: 1.2 });
      for (const [cx, y, hw] of shelves) p.limb(x, y + 34, cx + (cx - x) * .3, y + 8, 6, 3, RAMP.bark);
      for (const [cx, y, hw] of shelves) p.tier(cx, y, hw, 15, o());
      for (const c of climbs) p.climb(...c);
      for (const [hx, hy, r] of hollow) for (let y = -r * 1.5; y <= r * 1.5; y++) for (let k = -r; k <= r; k++) { const e = (k / r) ** 2 + (y / r / 1.5) ** 2; if (e < 1) p.put(hx + k, hy + y, e > .66 ? RAMP.bark : ramp('140f1c 2a1a26 7a4427 d08a42'), e > .66 ? .85 - (k + r) / r * .22 : .42 + y / r * .3, .5); }
    }, { foot: [x, w0 * 2.1] });
    const rope = [RAMP.dirt, true], L = [[158, 192, 38], [68, 84, 36], [152, -28, 36], [108, -152, 50]], C = [[352, 152, 33], [284, 32, 33], [338, -96, 36]], Rr = [[508, 142, 33], [562, 22, 30], [514, -90, 34]];
    const things = [
      crown(337.8, 52, 128, 48, 26, RAMP.leaf, '#a5c75e'), crown(337.8, 170, 108, 46, 25, RAMP.leaf, '#a5c75e'), crown(337.8, 104, 20, 62, 32, RAMP.leaf, '#a5c75e'), crown(337.8, 48, -84, 50, 28, RAMP.leafB, '#9dcb86'), crown(337.7, 110, -226, 104, 52, RAMP.leaf, '#a5c75e'), crown(337.8, 176, -130, 44, 24, RAMP.leaf, '#a5c75e'),
      tree(112, 338, 540, 25, 11, L, [[178, 344, 178, 192, ...rope], [126, 188, 96, 86, RAMP.bark], [92, 80, 124, -24, RAMP.bark], [134, -34, 122, -144, RAMP.bark]], [[113, 304, 14], [116, 60, 7], [109, -96, 7]]),
      crown(291.7, 300, 96, 38, 21, RAMP.bloom, '#f7cbd9'), crown(291.7, 346, 62, 40, 22, RAMP.bloom, '#f7cbd9'), crown(291.7, 318, -168, 78, 42, RAMP.bloom, '#f7cbd9'), crown(291.8, 282, -52, 36, 20, RAMP.bloom, '#f7cbd9'),
      tree(318, 292, 440, 15, 8, C, [[340, 298, 340, 152, ...rope], [328, 148, 308, 34, RAMP.bark], [306, 26, 324, -90, RAMP.bark]], [[318, 98, 6], [319, -30, 5]]),
      crown(295.7, 552, 86, 40, 22, RAMP.gold, '#f2c762'), crown(295.7, 540, -164, 76, 42, RAMP.gold, '#f2c762'), crown(295.8, 484, -20, 36, 20, RAMP.gold, '#f2c762'),
      tree(538, 296, 420, 15, 8, Rr, [[520, 302, 520, 142, ...rope], [528, 138, 548, 24, RAMP.bark], [550, 16, 528, -86, RAMP.bark]], [[538, 84, 6]]),
      span(338.1, 186, -28, 252, 32, 9, RAMP.dirt, RAMP.leafB), span(338.1, 384, 152, 476, 142, 13, RAMP.dirt, RAMP.leafB), span(338.1, 372, -96, 482, -90, 15, RAMP.dirt, RAMP.leafB), span(338.1, 156, -152, 304, -96, 17, RAMP.dirt, RAMP.leafB),
      ...on(338.3, T.shrooms(142, 189, glowCap.t, capT), T.fern(48, 84, 12), T.shrooms(168, -30, glowCap.v, capV), T.fern(76, -152, 12), T.shrooms(140, -154, glowCap.t, capT)), ...on(292.3, T.fern(372, 152, 11), T.shrooms(268, 32, glowCap.v, capV), T.fern(356, -96, 11)), ...on(296.3, T.fern(490, 142, 11), T.fern(530, -90, 11)),
      ...on(790, T.shrooms(66, 636, glowCap.t, capT), T.shrooms(486, 672, glowCap.v, capV), T.shrooms(290, 772, glowCap.t, capT), T.shrooms(28, 780, glowCap.v, capV), T.crystals(430, 784, RAMP.violet, TEAL, '#c4a0ff'), T.crystals(546, 778, TEAL, RAMP.violet, '#74f0d8'), T.fern(140, 784, 15), T.fern(384, 780, 13)).map(t => ({ ...t, deep: true, z: 700 + t.y / 10 }))];
    const deep = { seed: 12, gap: 214, glow: [330, 700], crust: ramp('1c1620 33242c 513a38 77563f a07a50'), wall: ramp('0d1524 14233a 1d3a50 2a5a66 3f8580'), floor: ramp('173a3c 23564a 38775a 5c9c68 95c57e'), lip: RAMP.dirt, style: 'wood', grass: true, pool: [350, 792, 62, 12], poolRamp: ramp('0f3f5a 176a80 2fa5a8 86e8d4'), ledges: [[72, 638, 50], [204, 676, 38], [474, 674, 56], [360, 640, 30]], climbs: [[206, 506, 206, 676, RAMP.dirt, true], [178, 680, 118, 642, RAMP.bark], [226, 684, 258, 768, RAMP.bark], [234, 672, 334, 642, RAMP.bark], [388, 642, 424, 672, RAMP.bark], [448, 684, 420, 768, RAMP.bark]],
      front(p, roof) { for (let i = 0; i < 26; i++) { let x = rr(0, W), y = 520, a = 1.57 + rr(-.3, .3); const n = rr(50, 150), w0 = rr(1, 4); for (let j = 0; j < n; j++) { a += rr(-.12, .12); x += Math.cos(a) * .8; y += .9; const w = w0 * (1 - j / n) + .5; for (let k = -w; k <= w; k++) p.put(x + k, y, RAMP.bark, .72 - (k / w + 1) * .25, .3); } } } };
    return { drop: q => q.x === 112 || (q.w > 60 && (Math.abs(q.x - 312) < 2 || Math.abs(q.x - 540) < 2)), things, deep,
      spots: [['sunbell', 84, -150, 338.4], ['moonpetal', 120, -150, 338.4], ['sunbell', 82, 86, 338.4], ['moonpetal', 334, 154, 292.4], ['sunbell', 322, -94, 292.4], ['moonpetal', 176, 194, 338.4], ['moonpetal', 104, 640, 770, 1], ['moonpetal', 358, 642, 770, 1], ['moonpetal', 456, 676, 770, 1], ['moonpetal', 198, 778, 790, 1]],
      nodes: { g1: [70, 384], g2: [176, 384], g3: [340, 312], g4: [420, 330], g5: [522, 318], s1: [112, 474], s2: [206, 478], s3: [300, 472], hole: [208, 508], a1: [172, 192], a2: [80, 84], a3: [150, -28], a4: [112, -152], b1: [340, 152], b2: [296, 32], b3: [334, -96], c1: [518, 142], c2: [556, 22], c3: [520, -90], d1: [204, 676], d2: [90, 638], d3: [360, 640], d4: [470, 674], d5: [262, 772], d6: [410, 774] },
      links: [['g1', 'g2'], ['g1', 's1'], ['s1', 's2'], ['s2', 's3'], ['s2', 'hole'], ['s3', 'g4'], ['g3', 'g4'], ['g4', 'g5'], ['g2', 'a1', 'climb'], ['a1', 'a2', 'climb'], ['a2', 'a3', 'climb'], ['a3', 'a4', 'climb'], ['g3', 'b1', 'climb'], ['b1', 'b2', 'climb'], ['b2', 'b3', 'climb'], ['g5', 'c1', 'climb'], ['c1', 'c2', 'climb'], ['c2', 'c3', 'climb'], ['a3', 'b2', 'bridge', 9], ['b1', 'c1', 'bridge', 13], ['b3', 'c3', 'bridge', 15], ['a4', 'b3', 'bridge', 17], ['hole', 'd1', 'climb'], ['d1', 'd2', 'climb'], ['d1', 'd3', 'climb'], ['d3', 'd4', 'climb'], ['d1', 'd5', 'climb'], ['d5', 'd6'], ['d6', 'd4', 'climb']] };
  },
  coastal() {
    const o = { top: RAMP.palm, face: RAMP.cliff, style: 'strata', grass: true, drip: 10 }, S = RAMP.sand;
    const L = [[56, 300, 64], [40, 186, 47], [60, 66, 33], [68, -58, 23]], C = [[306, 214, 39], [314, 92, 29], [306, -32, 21]], Rr = [[536, 258, 46], [548, 118, 33], [534, -22, 24]];
    const mini = (x, y, h, lean) => thing(x, y, 90, h + 34, (p, c, b) => { const tx = c + lean, ty = b - h; for (let i = 0; i < h; i++) { const t = i / h; for (let k = -2; k <= 2; k++) p.put(c + lean * t * t + k, b - i, RAMP.dirt, .75 - k * .12 - (i % 5 < 1 ? .25 : 0), .3); } for (const [a, n] of [[-2.9, 30], [-.2, 30], [-2.3, 27], [-.85, 27], [2.7, 22], [.4, 22]]) for (let i = 0; i < n; i++) { const t = i / n, l = Math.sin(t * 2.9 + .2) * 7; for (let j = 0; j < l; j++) p.put(tx + Math.cos(a) * i, ty + Math.sin(a) * i * .8 + t * t * 20 + j, RAMP.palm, .85 - j / 11 - (i % 3 === 0 ? .2 : 0), .3); } }, { sway: 1, tap: 'leaves', leaf: '#a6cc6c' });
    const things = [
      crag(404, L, o, p => { p.climb(106, 408, 96, 304, S); p.climb(98, 296, 74, 190, S); p.climb(22, 182, 38, 72, S); p.climb(78, 62, 80, -52, S); }), crag(350, C, o, p => { p.climb(274, 352, 284, 220, S); p.climb(280, 208, 296, 98, S); p.climb(334, 88, 318, -26, S); }), crag(360, Rr, o, p => { p.climb(556, 366, 566, 264, S); p.climb(508, 254, 528, 124, S); p.climb(558, 114, 546, -16, S); }),
      span(404.1, 92, 66, 288, 92, 20, RAMP.dirt, RAMP.sand), span(360.1, 326, -32, 512, -22, 20, RAMP.dirt, RAMP.sand), span(404.1, 90, -58, 287, -32, 22, RAMP.dirt, RAMP.sand),
      ...on(404.3, mini(20, 300, 60, 12), mini(8, 186, 52, -8), mini(48, -60, 44, -12), T.crystals(56, 184, PINK, TEAL, '#ff9fb0'), T.tuft(44, 66, 9, RAMP.palm)), ...on(350.3, mini(326, 214, 48, 10), T.crystals(306, 90, TEAL, PINK, '#74f0d8'), T.tuft(294, -32, 8, RAMP.palm)), ...on(360.3, mini(562, 118, 46, -10), T.crystals(530, -24, PINK, TEAL, '#ff9fb0')),
      ...[kelp(20, 780, 92), kelp(160, 784, 70), kelp(300, 780, 84), kelp(548, 782, 100), kelp(404, 786, 56), kelp(120, 640, 46), kelp(520, 674, 52), coral(60, 642, PINK, '#ff9fb0'), coral(474, 676, AMBER, '#ff9a5a'), coral(246, 784, RAMP.violet, '#c4a0ff'), coral(356, 642, PINK, '#ff9fb0'), coral(500, 786, PINK, '#ff9fb0'), coral(84, 788, TEAL, '#74f0d8'), T.crystals(438, 784, TEAL, RAMP.violet, '#74f0d8')].map(t => ({ ...t, deep: true, z: 700 + t.y / 10 }))];
    const deep = { seed: 32, gap: 214, glow: [300, 640], crust: RAMP.cliff, wall: ramp('0c2c52 125078 1c7a9c 34a9b8 7fdcd2'), floor: ramp('5d7f90 86a69c b7c6a4 e0dcb0 fdf3cc'), lip: RAMP.sand, style: 'strata', pool: [330, 800, 40, 7], poolRamp: ramp('2fa8ae 74dccb d2ffee'), ledges: [[78, 640, 54], [206, 680, 37], [486, 674, 58], [350, 640, 33]], climbs: [[206, 508, 206, 680, RAMP.sand, true], [180, 682, 126, 646, S], [226, 688, 262, 768, S], [234, 676, 324, 644, S], [378, 644, 436, 672, S], [456, 684, 420, 768, S]], behind(p) { for (let i = 0; i < 7; i++) p.rock(i * 90 + rr(-20, 20), 772, rr(50, 90), rr(30, 80), ramp('125078 1c7a9c 2b94ae 4fbcc0')); } };
    return { things, deep, water: true, drop: q => q.x === 34 || q.x === 12,
      spots: [['seapink', 80, 302, 404.4], ['tidestar', 26, 188, 404.4], ['seapink', 72, 68, 404.4], ['tidestar', 72, -56, 404.4], ['seapink', 296, 216, 350.4], ['tidestar', 312, -30, 350.4], ['tidestar', 100, 642, 770, 1], ['tidestar', 336, 642, 770, 1], ['tidestar', 494, 676, 770, 1], ['tidestar', 196, 780, 790, 1]],
      nodes: { g1: [112, 410], g2: [208, 406], g3: [280, 372], g4: [400, 390], g5: [530, 392], hole: [208, 512], a1: [92, 300], a2: [50, 186], a3: [66, 66], a4: [74, -58], b1: [292, 214], b2: [306, 92], b3: [308, -32], c1: [536, 258], c2: [546, 118], c3: [534, -22], d1: [206, 680], d2: [90, 640], d3: [350, 640], d4: [480, 674], d5: [266, 772], d6: [414, 774] },
      links: [['g1', 'g2'], ['g2', 'g3'], ['g3', 'g4'], ['g4', 'g5'], ['g2', 'hole'], ['g1', 'a1', 'climb'], ['a1', 'a2', 'climb'], ['a2', 'a3', 'climb'], ['a3', 'a4', 'climb'], ['g3', 'b1', 'climb'], ['b1', 'b2', 'climb'], ['b2', 'b3', 'climb'], ['g5', 'c1', 'climb'], ['c1', 'c2', 'climb'], ['c2', 'c3', 'climb'], ['a3', 'b2', 'bridge', 20], ['b3', 'c3', 'bridge', 20], ['a4', 'b3', 'bridge', 22], ['hole', 'd1', 'climb'], ['d1', 'd2', 'climb'], ['d1', 'd3', 'climb'], ['d3', 'd4', 'climb'], ['d1', 'd5', 'climb'], ['d5', 'd6'], ['d6', 'd4', 'climb']] };
  },
  alpine() {
    const o = { top: RAMP.snow, face: RAMP.slate, style: 'cell', grass: false, drip: 9 }, S = RAMP.snow, wood = RAMP.bark;
    const L = [[48, 288, 62], [30, 156, 46], [54, 30, 32], [42, -92, 22]], C = [[234, 208, 58], [250, 78, 40], [236, -52, 27]], Rr = [[534, 246, 50], [546, 104, 36], [532, -66, 25]];
    const things = [
      crag(366, L, o, p => { p.climb(98, 368, 90, 292, S); p.climb(90, 284, 66, 160, S); p.climb(14, 152, 32, 36, S); p.climb(66, 26, 54, -86, S); }), { ...crag(356, C, o, p => { p.climb(286, 358, 282, 214, S); p.climb(192, 204, 220, 84, S); p.climb(268, 74, 254, -46, S); }), fall: { x: 0, dx: 240, top: 84, bottom: 206, w: 6 } }, crag(358, Rr, o, p => { p.climb(562, 362, 568, 252, S); p.climb(500, 242, 522, 110, S); p.climb(566, 100, 546, -60, S); }),
      span(366.1, 85, 30, 212, 78, 15, wood, RAMP.snow), span(366.1, 262, -52, 508, -66, 24, wood, RAMP.snow), span(366.1, 63, -92, 210, -52, 18, wood, RAMP.snow),
      ...on(366.3, T.pine(14, 288, 74, 34, true), T.pine(56, 154, 52, 26, true), T.pine(2, 156, 62, 30, true), T.crystals(48, 28, RAMP.ice, RAMP.violet, '#86c8ff'), T.pine(34, -94, 40, 20, true)), ...on(356.3, T.pine(256, 206, 50, 25, true), T.pine(280, 206, 38, 20, true), T.crystals(246, 76, RAMP.violet, RAMP.ice, '#c4a0ff'), T.pine(222, -54, 42, 21, true)), ...on(358.3, T.pine(530, 244, 56, 28, true), T.pine(552, 102, 46, 24, true), T.crystals(526, -68, RAMP.ice, RAMP.violet, '#86c8ff')),
      ...[T.crystals(34, 784, RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(60, 640, RAMP.violet, RAMP.ice, '#c4a0ff'), T.crystals(150, 788, RAMP.ice, RAMP.ice, '#86c8ff'), T.crystals(300, 780, RAMP.violet, RAMP.ice, '#c4a0ff'), T.crystals(492, 672, RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(540, 786, RAMP.violet, RAMP.ice, '#c4a0ff'), T.crystals(374, 640, RAMP.ice, RAMP.ice, '#86c8ff'), T.rock(446, 790, 40, 22, RAMP.slate, RAMP.snow),
        thing(400, 778, 80, 120, (p, c, b) => { p.crystal(c - 14, b, 66, 9, -.16, RAMP.violet); p.crystal(c + 16, b, 78, 10, .14, RAMP.ice); p.crystal(c, b, 108, 13, 0, RAMP.ice); }, { tap: 'crystal', glow: shine((a, g, b) => b > 200), halo: [0, -50, 46, '#86c8ff'] })].map(t => ({ ...t, deep: true, z: 700 + t.y / 10 }))];
    const deep = { seed: 52, gap: 214, glow: [380, 690], crust: ramp('33508c 4d74b0 7ba4d4 b2d6f0 effaff'), wall: ramp('101c4c 1a3474 27589e 4287c4 86c4e8'), floor: RAMP.snow, lip: RAMP.snow, style: 'cell', pool: [330, 796, 56, 10], poolRamp: ramp('1b3f7e 2d6fae 5aa9dc b8ecfa'), ledges: [[76, 638, 54], [204, 678, 37], [482, 672, 56], [356, 640, 32]], climbs: [[206, 508, 206, 678, wood, true], [180, 680, 124, 644, S], [226, 686, 260, 768, S], [234, 674, 330, 644, S], [384, 644, 432, 670, S], [454, 682, 424, 768, S]],
      front(p, roof) { for (let i = 0; i < 40; i++) { const x = rr(0, W), y = roof(x) - 3, h = rr(8, 44), w = rr(1.5, 5); if (Math.abs(x - 214) < 44) continue; for (let j = 0; j < h; j++) { const k = w * (1 - j / h); for (let q = -k; q <= k; q++) p.put(x + q, y + j, RAMP.ice, .85 - (q / w + 1) * .3, .2); } } } };
    return { things, deep, drop: q => q.fall || q.x === 26 || q.x === 4,
      spots: [['snowcup', 72, 290, 366.4], ['frostlily', 34, 158, 366.4], ['snowcup', 64, 32, 366.4], ['frostlily', 48, -90, 366.4], ['snowcup', 204, 210, 356.4], ['frostlily', 246, -50, 356.4], ['frostlily', 98, 640, 770, 1], ['frostlily', 348, 642, 770, 1], ['frostlily', 470, 674, 770, 1], ['frostlily', 204, 780, 790, 1]],
      nodes: { g1: [104, 384], g2: [208, 398], g3: [290, 380], g4: [390, 394], g5: [536, 398], hole: [208, 512], a1: [84, 288], a2: [40, 156], a3: [58, 30], a4: [48, -92], b1: [226, 208], b2: [240, 78], b3: [242, -52], c1: [522, 246], c2: [540, 104], c3: [534, -66], d1: [204, 678], d2: [88, 638], d3: [356, 640], d4: [478, 672], d5: [264, 772], d6: [418, 776] },
      links: [['g1', 'g2'], ['g2', 'g3'], ['g3', 'g4'], ['g4', 'g5'], ['g2', 'hole'], ['g1', 'a1', 'climb'], ['a1', 'a2', 'climb'], ['a2', 'a3', 'climb'], ['a3', 'a4', 'climb'], ['g3', 'b1', 'climb'], ['b1', 'b2', 'climb'], ['b2', 'b3', 'climb'], ['g5', 'c1', 'climb'], ['c1', 'c2', 'climb'], ['c2', 'c3', 'climb'], ['a3', 'b2', 'bridge', 15], ['b3', 'c3', 'bridge', 24], ['a4', 'b3', 'bridge', 18], ['hole', 'd1', 'climb'], ['d1', 'd2', 'climb'], ['d1', 'd3', 'climb'], ['d3', 'd4', 'climb'], ['d1', 'd5', 'climb'], ['d5', 'd6'], ['d6', 'd4', 'climb']] };
  },
  mesa() {
    const o = { top: RAMP.dune, face: RAMP.red, style: 'strata', grass: false, drip: 1 }, S = RAMP.dune;
    const L = [[42, 214, 54], [28, 92, 42], [50, -28, 32], [40, -132, 22]], C = [[304, 198, 42], [314, 66, 32], [304, -62, 23]], Rr = [[534, 236, 50], [546, 96, 37], [532, -46, 25]];
    const litDoors = { glow: shine((r, g, b) => r > 220 && g > 120 && g < 135 && b < 72) };
    const crg = (b, t, f) => { const m = crag(b, t, o, f), g = new Paint(m.w, m.h); litDoors.glow(g, m.p); return { ...m, glowPaint: g }; };
    const things = [mass(130, 214, 60, 146, 354.5, p => p.climb(172, 352, 146, 222, S), { tap: null }),
      crg(338, L, p => { doors(p, [[8, 170, 5, 15], [30, 170, 5, 15], [54, 32, 5, 14]]); p.climb(62, 208, 58, 98, S); p.climb(12, 88, 30, -22, S); p.climb(64, -32, 52, -126, S); }), crg(330, C, p => { doors(p, [[312, 290, 6, 18], [316, 160, 5, 15], [304, 24, 5, 13]]); p.climb(282, 334, 276, 204, S); p.climb(336, 194, 332, 72, S); p.climb(296, 60, 298, -56, S); }), crg(352, Rr, p => { doors(p, [[532, 268, 4, 11], [552, 196, 5, 15], [534, 60, 5, 14]]); p.climb(566, 356, 570, 242, S); p.climb(504, 232, 524, 102, S); p.climb(566, 92, 546, -40, S); }),
      span(348.1, 82, -28, 284, 66, 18, RAMP.dirt, RAMP.gold), span(352.1, 326, -62, 508, -46, 20, RAMP.dirt, RAMP.gold), span(338.1, 62, -132, 282, -62, 22, RAMP.dirt, RAMP.gold),
      ...on(338.3, T.tuft(22, 214, 10, RAMP.cactus), T.bush(8, 92, RAMP.cactus, .7), T.crystals(40, -30, AMBER, RAMP.violet, '#ff9a5a'), T.tuft(32, -132, 8, RAMP.gold)), ...on(330.3, T.bush(288, 196, RAMP.bloom, .7), T.tuft(326, 66, 9, RAMP.cactus), T.crystals(312, -64, RAMP.violet, AMBER, '#c89aff')), ...on(352.3, T.bush(520, 234, RAMP.cactus, .8), T.crystals(556, 94, AMBER, RAMP.violet, '#ff9a5a'), T.tuft(524, -46, 9, RAMP.gold)),
      ...[T.crystals(40, 784, AMBER, RAMP.violet, '#ff9a5a'), T.crystals(62, 638, AMBER, AMBER, '#ff9a5a'), T.crystals(300, 778, RAMP.violet, AMBER, '#c89aff'), T.crystals(496, 672, AMBER, RAMP.violet, '#ff9a5a'), T.crystals(544, 784, RAMP.violet, AMBER, '#c89aff'), T.crystals(370, 640, AMBER, AMBER, '#ff9a5a'), T.rock(150, 786, 46, 26, RAMP.red), T.rock(450, 788, 38, 20, RAMP.red), T.tuft(262, 792, 12, RAMP.cactus), T.tuft(408, 794, 12, RAMP.cactus)].map(t => ({ ...t, deep: true, z: 700 + t.y / 10 }))];
    const deep = { seed: 72, gap: 214, glow: [320, 690], crust: RAMP.red, wall: ramp('2a1230 4c1f3c 7c3442 b45a48 e89458'), floor: RAMP.dune, lip: RAMP.dune, style: 'strata', pool: [336, 796, 66, 12], poolRamp: ramp('0f6478 1fa39c 6edcc0 d8f8dc'), ledges: [[78, 636, 54], [204, 676, 37], [484, 672, 58], [354, 640, 32]], climbs: [[206, 508, 206, 676, RAMP.dirt, true], [180, 678, 126, 642, S], [226, 684, 260, 768, S], [234, 672, 328, 644, S], [382, 644, 434, 670, S], [456, 682, 424, 768, S]] };
    return { things, deep, drop: () => false,
      spots: [['emberpoppy', 76, 216, 348.4], ['dusklamp', 40, 94, 338.4], ['emberpoppy', 62, -26, 338.4], ['dusklamp', 46, -130, 338.4], ['dusklamp', 316, 200, 330.4], ['emberpoppy', 304, 68, 330.4], ['dusklamp', 100, 638, 770, 1], ['dusklamp', 346, 642, 770, 1], ['dusklamp', 472, 674, 770, 1], ['dusklamp', 200, 780, 790, 1]],
      nodes: { g1: [146, 368], g2: [186, 410], g3: [290, 346], g4: [386, 388], g5: [540, 380], hole: [208, 512], w1: [130, 216], a1: [70, 214], a2: [48, 92], a3: [52, -28], a4: [46, -132], b1: [300, 198], b2: [312, 66], b3: [304, -62], c1: [530, 236], c2: [544, 96], c3: [534, -46], d1: [204, 676], d2: [90, 636], d3: [354, 640], d4: [480, 672], d5: [264, 772], d6: [418, 776] },
      links: [['g1', 'g2'], ['g1', 'g3'], ['g3', 'g4'], ['g4', 'g5'], ['g2', 'hole'], ['g1', 'w1', 'climb'], ['w1', 'a1'], ['a1', 'a2', 'climb'], ['a2', 'a3', 'climb'], ['a3', 'a4', 'climb'], ['g3', 'b1', 'climb'], ['b1', 'b2', 'climb'], ['b2', 'b3', 'climb'], ['g5', 'c1', 'climb'], ['c1', 'c2', 'climb'], ['c2', 'c3', 'climb'], ['a3', 'b2', 'bridge', 18], ['b3', 'c3', 'bridge', 20], ['a4', 'b3', 'bridge', 22], ['hole', 'd1', 'climb'], ['d1', 'd2', 'climb'], ['d1', 'd3', 'climb'], ['d3', 'd4', 'climb'], ['d1', 'd5', 'climb'], ['d5', 'd6'], ['d6', 'd4', 'climb']] };
  },
};
