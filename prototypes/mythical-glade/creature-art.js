// The creatures, eggs and small items, all painted by code. Each creature is built from rounded forms lit from the upper left,
// then given a coloured outline so that it stands out on any ground. Nothing is painted until it is asked for.
{
const BABY = { w: 50, h: 50, foot: 44 }, GROWN = { w: 88, h: 80, foot: 70 }, TAU = Math.PI * 2;
const C = {
  fur: ramp('3a1d24 5e3029 8a4a30 b56f42 d99a5f f2c58c'), cream: ramp('8a6558 b48c70 d8b48e f0d6ae fdf0d2 fffbec'),
  hide: ramp('33232c 50363a 74504a 98715e bd977a dcbf9c'), moss: ramp('1c3f34 2d5e3c 4a8446 74a953 a6cb68 dcea92'), plate: ramp('2e2430 4d3a3e 6f564e 927662 b69c7e d6c29e'),
  seal: ramp('3f5572 587596 7c9bb8 a5c0d2 cbdee4 f0f8f4'), belly: ramp('8fa0b0 b3c1c8 d2dbd8 e9ece2 f8f6ea ffffff'), coral: ramp('7c3050 b04a62 dc7274 f5a088 ffcfa6 fff0d0'),
  ink: ramp('17142c 25223f 383658 525478 747a9c a2aabf'), white: ramp('8d9ab6 b3bfd2 d3dce4 ebf0ee fbfbf4 ffffff'), beak: ramp('8c2f2c c44c2c ee7a34 fba84a ffd272 fff0b0'),
  wool: ramp('7483ac 9dafcc c3d3e2 e0eaf0 f5f8f6 ffffff'), slate: ramp('1f2440 323a5c 4a567c 6a789c 8f9fba b8c6d6'), ice: ramp('2e5fa8 4a8fd0 76c0ea a8e2f6 d8f8ff ffffff'),
  velvet: ramp('231a44 382a66 53408c 735cb0 987fce c2aee8'), paw: ramp('8a3f5c b96076 e08a92 f7b6ac ffdcc8 fff2e2'), star: ramp('c23f8c ee6cae ff9ccc ffcfe4 fff4fa ffffff'),
  tawny: ramp('4a2238 74343c a5523f d07c4c eeaa68 fbd79a'), ember: ramp('b8322c ea5a2c ff8f3c ffc45c ffeb9c fffbe0'),
  skink: ramp('123f4c 1d6064 2f8a7e 56b295 90d4a8 ccf0c0'), sand: ramp('9c6a56 c08e6a e0b586 f2d4a4 fce9c4 fff8e2'), sail: ramp('5a2a72 943a80 d4557a f78858 ffbf58 fff09c'),
};
const DARK = [27, 20, 38], HOLE = ramp('100c1c 1c1630 2e2440');

// The drawing table for one frame. (0, 0) is the ground under the middle of the creature; up is negative.
class Rig {
  constructor(size) { Object.assign(this, size); this.p = new Paint(this.w, this.h); this.g = new Paint(this.w, this.h); this.cx = this.w >> 1; this.a = 0; this.px = 0; this.py = 0; this.dx = 0; this.dy = 0; this.lit = false; }
  turn(a, px, py) { this.a = a; this.px = px; this.py = py; return this; }
  move(dx, dy) { this.dx = dx; this.dy = dy; return this; }
  at(x, y) { const c = Math.cos(this.a), s = Math.sin(this.a), i = x - this.px, j = y - this.py; return [this.px + i * c - j * s + this.dx + this.cx, this.py + i * s + j * c + this.dy + this.foot]; }
  dot(X, Y, c, glow) { X = Math.floor(X); Y = Math.floor(Y); this.p.rgb(X, Y, c); if (glow) { this.g.rgb(X, Y, c); this.lit = true; } else this.g.clear(X, Y); }
  shade(X, Y, r, v, glow) { this.dot(X, Y, r[clamp(Math.floor(v * r.length + BAYER[(Y & 3) * 4 + (X & 3)] * .22), 0, r.length - 1)], glow); }
  // One art pixel, whatever the size of the table: a style with a finer table fills the whole square.
  touch(X, Y, c, glow) { this.dot(X, Y, c, glow); }
  // An area painted point by point: f(x, y) gives [ramp, shade] or nothing.
  area(x0, y0, x1, y1, f, n = 1) { for (let j = y0 * n; j <= y1 * n; j++) for (let i = x0 * n; i <= x1 * n; i++) { const q = f(i / n, j / n); if (!q) continue; const [X, Y] = this.at(i / n, j / n); this.dot(X * n, Y * n, q[0][clamp(Math.floor(q[1] * q[0].length), 0, q[0].length - 1)]); } }
  wash(X, Y, r, v, glow) { this.shade(Math.floor(X), Math.floor(Y), r, v, glow); }
  // A rounded form. tex can change the colours or the shade: it gets positions from -1 to 1 and returns [ramp, shade change] or nothing.
  ball(x, y, rx, ry, r, o = {}) {
    const [cx, cy] = this.at(x, y), a = (o.rot || 0) + this.a, c = Math.cos(a), s = Math.sin(a), m = Math.max(rx, ry) + 1, soft = 1.6 / Math.min(rx, ry);
    for (let Y = Math.floor(cy - m); Y <= cy + m; Y++) for (let X = Math.floor(cx - m); X <= cx + m; X++) {
      const i = X + .5 - cx, j = Y + .5 - cy, u = (i * c + j * s) / rx, w = (-i * s + j * c) / ry, q = u * u + w * w; if (q > 1) continue;
      const nx = u * c - w * s, ny = u * s + w * c, over = o.line !== 0 && q > 1 - soft && this.p.has(X, Y) && (nx > -.2 || ny > .2); let v = .5 - nx * .2 - ny * .36 + Math.sqrt(1 - q) * .14 + (o.v || 0), R0 = r, gl = o.glow;
      if (o.tex) { const t = o.tex(u, w, X, Y); if (t === 0) continue; if (t) { R0 = t[0] || r; v += t[1] || 0; if (t[2] !== undefined) gl = t[2]; } }
      this.shade(X, Y, R0, over ? v - .26 : v, gl);
    }
    return this;
  }
  // A tapering limb through points.
  limb(pts, r0, r1, r, o = {}) {
    const q = []; for (let i = 0; i < pts.length - 1; i++) { const P = k => pts[clamp(k, 0, pts.length - 1)], [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.max(2, Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.5 | 0); for (let j = 0; j < n; j++) { const t = j / n, g = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); q.push([g(0), g(1)]); } } q.push(pts[pts.length - 1]);
    const done = new Map(); // each pixel belongs to its nearest point, so the shading runs smoothly along the limb
    q.forEach(([x, y], n) => { const t = n / (q.length - 1), w = lerp(r0, r1, t), [cx, cy] = this.at(x, y); for (let Y = Math.floor(cy - w - 1); Y <= cy + w + 1; Y++) for (let X = Math.floor(cx - w - 1); X <= cx + w + 1; X++) { const i = X + .5 - cx, j = Y + .5 - cy, d = Math.hypot(i, j) / Math.max(.6, w); if (d > 1) continue; const k = Y * 1000 + X, old = done.get(k); if (!old || d < old[0]) done.set(k, [d, i / w, j / w, t, X, Y]); } });
    const had = new Set(); for (const [k, e] of done) if (this.p.has(e[4], e[5])) had.add(k);
    for (const [k, [d, nx, ny, t, X, Y]] of done) { let v = .5 - nx * .2 - ny * .34 + (1 - d) * .12 + (o.v || 0), R0 = r, gl = o.glow; if (o.tex) { const e = o.tex(t, nx, ny); if (e) { R0 = e[0] || r; v += e[1] || 0; if (e[2] !== undefined) gl = e[2]; } } if (o.line !== 0 && d > .62 && had.has(k) && (nx > .1 || ny > .2)) v -= .22; this.shade(X, Y, R0, v, gl); }
    return this;
  }
  spot(x, y, c, w = 1, h = 1, glow) { const [X, Y] = this.at(x, y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(X + i, Y + j, c, glow); return this; }
  // Eyes carry the feeling. mood: open, half, shut, happy, sleep.
  eye(x, y, w, h, mood, iris, o = {}) {
    let [X, Y] = this.at(x, y); X = Math.round(X - w / 2); Y = Math.round(Y - h / 2); const line = o.line || DARK;
    if (mood === 'happy') { for (let i = 0; i < w + 1; i++) this.dot(X + i, Y + (h >> 1) - (i > 0 && i < w ? 1 : 0), line); return this; }
    if (mood === 'shut' || mood === 'sleep') { for (let i = 0; i < w + 1; i++) this.dot(X + i, Y + (h >> 1) + (i > 0 && i < w ? 1 : 0), line); return this; }
    if (w < 4) X--; const top = mood === 'half' ? h >> 1 : 0, dim = iris.map(v => v * .8 + 20);
    for (let j = top; j < h; j++) for (let i = 0; i < w; i++) { if (w > 2 && (i === 0 || i === w - 1) && (j === 0 || j === h - 1)) { if (o.ring) this.dot(X + i, Y + j, o.ring); continue; } this.dot(X + i, Y + j, w > 2 && j === h - 2 && i > 0 && i < w - 1 ? dim : line); }
    if (!top) { const hx = w > 2 ? 1 : 0; this.dot(X + hx, Y + 1, [255, 255, 255]); if (w > 3 && h > 4) { this.dot(X + 2, Y + 1, [255, 255, 255]); this.dot(X + 1, Y + 2, [255, 255, 255]); } }
    return this;
  }
  // The coloured outline, taken from the neighbouring colour.
  finish() {
    const p = this.p, add = []; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { if (p.has(x, y)) continue; let c = null; for (const [i, j] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (p.has(x + i, y + j)) { const k = ((y + j) * p.w + x + i) * 4; c = [p.d[k], p.d[k + 1], p.d[k + 2]]; if (this.g.has(x + i, y + j)) { c = c.map(v => v * 1.5 + 30); } break; } if (c) add.push([x, y, c]); }
    for (const [x, y, c] of add) p.rgb(x, y, [c[0] * .3 + 8, c[1] * .26 + 6, c[2] * .34 + 16]); return this;
  }
}

// ---- how each pose moves. t runs from 0 to 1 through the frames. ----
const POSES = { idle: [10, 6], walk: [12, 12], climb: [12, 12], sleep: [12, 2.4], happy: [10, 13], eat: [8, 8], settle: [9, 5], held: [8, 7] };
// How each kind walks. stride: ground covered in one full cycle, [grown, baby]. duty: the part of the cycle that a foot stands.
// lift: how high it swings. at: when each foot lands, as a part of the cycle (h hind, f fore; n near, f far).
const GAIT = {
  mossback: { stride: [15, 8.4], duty: .7, lift: [4.6, 2.8], at: { hn: 0, fn: .25, hf: .5, ff: .75 } }, // slow, four beats
  wickertail: { stride: [20, 10], duty: .58, lift: [4.6, 2.8], at: { hn: 0, ff: .02, hf: .5, fn: .52 } }, // a light trot, corner to corner
  shellop: { stride: [13, 7.6], duty: .6, lift: [4.4, 2.6], at: { fn: 0, ff: .1 } }, // both flippers pull, the belly follows
  skerrit: { stride: [13, 7.6], duty: .62, lift: [4, 2.6], at: { hn: 0, hf: .5 } }, // two feet
  frostram: { stride: [18, 9], duty: .64, lift: [5, 3], at: { hn: 0, fn: .25, hf: .5, ff: .75 } },
  glimmole: { stride: [14, 8.4], duty: .6, lift: [4.6, 2.8], at: { fn: 0, hf: .12, ff: .5, hn: .62 } },
  emberlope: { stride: [27, 14], duty: .42, front: .32, lift: [5, 3], at: { hn: 0, hf: .03, fn: .6, ff: .54 } }, // hind feet push together, fore feet land
  sailskink: { stride: [18, 9.6], duty: .62, lift: [3.4, 2.2], at: { hn: 0, ff: .03, hf: .5, fn: .53 } },
};
const strideOf = (id, stage) => GAIT[id].stride[stage === 'baby' ? 1 : 0];
// Where each foot is: [x, y, lifted 0 to 1], from its place at rest. On the ground it goes back at the speed of the land; in the air it swings forward.
const steps = (q, id, b) => {
  const G = GAIT[id], k = b ? 1 : 0; q.feet = {};
  return leg => {
    if (!q.go) return q.foot(leg);
    const d = leg[0] === 'f' && G.front || G.duty, p = (q.t - G.at[leg] + 1) % 1, R = G.stride[k] * d / 2;
    let r; if (p < d) r = [R - G.stride[k] * p, 0, 0]; else { const u = (p - d) / (1 - d), up = Math.sin(Math.PI * Math.pow(u, .85)); r = [-R + 2 * R * u * u * (3 - 2 * u), -up * G.lift[k], up]; }
    q.feet[leg] = r; return r;
  };
};
// The middle joint of a leg of length L between hip and foot. way: 1 bends forward, -1 back.
const joint = (hx, hy, fx, fy, L, way) => { const i = fx - hx, j = fy - hy, d = Math.hypot(i, j) || 1, o = Math.sqrt(Math.max(0, L * L - d * d)) / 2; return [(hx + fx) / 2 + way * o * j / d, (hy + fy) / 2 - way * o * i / d]; };
function motion(pose, i, n) {
  const t = i / n, s = Math.sin(t * TAU), c = Math.cos(t * TAU), q = { pose, t, s, c, hop: 0, sq: 0, head: 0, nod: 0, eye: 'open', mouth: 0, tail: s, ear: 0, foot: () => [0, 0, 0], breath: 0, up: 0, twitch: 0, face: 1, go: false, held: false, low: 0 };
  if (pose === 'idle') { q.breath = s * .5 + .5; q.head = Math.round(-q.breath * .8 - .1); q.eye = i === 6 ? 'half' : i === 7 ? 'shut' : 'open'; q.ear = i === 3 || i === 4 ? 1 : 0; }
  if (pose === 'walk' || pose === 'climb') { q.go = true; const w = Math.cos(t * TAU * 2 - .9); q.hop = -.6 - w * .6; q.head = w * .55; q.ear = s * .5; }
  if (pose === 'sleep') { q.breath = Math.sin(t * TAU * 2) * .5 + .5; q.eye = 'sleep'; q.tail = 0; q.twitch = i === 8 ? 1 : i === 9 ? -.6 : 0; }
  if (pose === 'happy') { const u = t * n; q.sq = u < 2 ? u / 1 * .7 : u > 8 ? .7 : u < 8 ? -.35 : 0; q.hop = u >= 2 && u <= 8 ? -Math.sin((u - 2) / 6 * Math.PI) * 11 : 0; q.eye = 'happy'; q.mouth = 1; q.ear = q.hop < -6 ? -1 : 1; q.tail = Math.sin(t * TAU * 2); q.foot = () => q.hop < -2 ? [0, 1.6, 0] : [0, 0, 0]; q.head = q.hop < -5 ? -1 : 0; }
  if (pose === 'eat') { q.nod = 1; q.mouth = i % 4 < 2 ? 1 : 0; q.head = i % 4 < 2 ? 0 : 1; q.eye = i < 6 ? 'open' : 'happy'; q.tail = s * .7; }
  // carried by the scruff: it hangs, swings a little and paddles now and then
  if (pose === 'held') { q.held = true; q.sway = s; q.mouth = 1; q.sq = -.6; q.ear = -.8; q.tail = c * .7; q.foot = leg => { const k = { hn: 0, fn: 1.7, hf: 3.1, ff: 4.6 }[leg] || 0; return [-2.4 - c * 1.2, Math.sin(t * TAU + k) * .9 - 2, .8]; }; }
  // once round on the spot, down, and into the first frame of sleep
  if (pose === 'settle') {
    q.pose = 'idle'; q.tail = c; q.head = 1;
    q.face = [1, .62, -.62, -1, -.62, .62, 1, 1, 1][i]; q.low = [0, .1, .2, .25, .3, .45, 1, 0, 0][i]; q.eye = i < 6 ? 'open' : 'shut';
    if (i < 6) q.foot = leg => { const up = Math.max(0, Math.sin(i * 2.1 + ({ hn: 0, ff: .3, hf: 3.1, fn: 3.4 }[leg] || 0))); return [0, -up * 2, up]; };
    if (i > 6) { q.pose = 'sleep'; q.tail = 0; q.head = 0; q.breath = i === 7 ? .9 : .5; q.up = i === 7 ? 1 : 0; q.eye = 'sleep'; }
  }
  return q;
}
// Paint through a table that can be turned about: 1 looks right, -1 left, and between them the creature is seen partly from the front.
const facing = (S, f) => {
  const w = Math.abs(f), m = f < 0 ? -1 : 1, at = S.at, ball = S.ball, spot = S.spot;
  S.at = (x, y) => at.call(S, x * f, y);
  S.ball = (x, y, rx, ry, r, o = {}) => ball.call(S, x, y, rx * (w + (1 - w) * .55), ry, r, { ...o, rot: (o.rot || 0) * m, tex: o.tex && ((u, v, X, Y) => o.tex(u * m, v, X, Y)) });
  S.spot = (x, y, c, a, h, g) => spot.call(S, m < 0 ? x + ((a || 1) - 1) / w : x, y, c, a, h, g);
};
const crumbs = (S, x, y, q, r) => { if (q.pose !== 'eat') return; S.ball(x, y - 2, 3.2, 2.6, r || C.beak); S.spot(x, y - 5.5, [96, 150, 70], 1, 1); if (q.mouth) { S.spot(x - 3, y - 4 - q.t * 3 % 2, [255, 210, 120]); S.spot(x + 4, y - 3, [255, 190, 100]); } };
const blush = (S, x, y, c = [240, 132, 118], w = 2) => S.spot(x, y, c, w, 1);

// ---- the eight. b is true for a baby. ----
const KIN = {
  // A broad old soul with a garden on its back.
  mossback(S, q, b) {
    const z = (g, k) => b ? k : g, H = C.hide, sl = q.pose === 'sleep', by = q.hop + q.low * z(4, 2) - q.breath * .7, step = steps(q, 'mossback', b);
    const garden = (sy, br) => {
    // the shell: old plates below, living moss above
    const rx = z(21, 10.5), ry = z(15.5, 8) - q.sq + br;
    S.ball(z(-3, -2), sy, rx, ry, C.moss, { tex: (u, w, X, Y) => { if (w > .52 + Math.abs(u) * .1) return 0; const rim = w > .2 + Math.sin(u * 9) * .08; if (rim) { const cr = Math.abs((u * 3.4 + 8) % 1 - .5) < .08; return [C.plate, cr ? -.3 : .16]; } return [null, (noise(X / 2.4, Y / 2.2) - .5) * .42 + .06]; } });
    // its garden
    const top = x => sy - ry * Math.sqrt(Math.max(0, 1 - ((x + 3) / rx) ** 2)), sw = q.tail * .8;
    if (b) { const y = top(-2); S.limb([[-2, y + 1], [-2 + sw * .4, y - 3], [-2 + sw, y - 6]], .8, .6, C.moss); S.ball(-4.4 + sw, y - 7, 2.7, 1.6, C.moss, { rot: .5, v: .14 }); S.ball(.6 + sw, y - 7.6, 2.7, 1.6, C.moss, { rot: -.5, v: .22 }); S.spot(-7, top(-7), [255, 236, 190]); S.spot(4, top(4) + 1, [250, 170, 190]); }
    else {
      const tx = -9, y = top(tx); S.limb([[tx, y + 2], [tx - 1, y - 5], [tx + sw, y - 10]], 1.4, .8, C.plate); S.ball(tx - 3 + sw, y - 11, 4.6, 3.6, RAMP.bloom); S.ball(tx + 3 + sw, y - 12, 4.2, 3.6, RAMP.bloom, { v: .05 }); S.ball(tx + sw, y - 15, 4.4, 3.4, RAMP.bloom, { v: .12 });
      for (const [x, h, c] of [[2, 5, [255, 232, 140]], [6, 4, [255, 250, 240]], [-17, 4, [255, 180, 190]]]) { const yy = top(x); S.limb([[x, yy + 1], [x + sw * .5, yy - h + 1]], .6, .6, C.moss); const X = x + sw * .5; S.spot(X - 1, yy - h, c, 3, 1).spot(X, yy - h - 1, c, 1, 3).spot(X, yy - h, [240, 150, 60]); }
      const my = top(11); S.limb([[11, my + 2], [11, my - 2]], 1, 1, C.cream); S.ball(11, my - 3.4, 3.4, 2.4, ramp('1b7a88 2fb3b0 6fe2cc b8fff0'), { glow: 1 });
    }
    };
    const legs = far => { for (const [n, x, f] of [['fn', z(11, 5), 0], ['hn', z(-13, -6), 0], ['ff', z(15, 7), 1], ['hf', z(-8, -3), 1]]) if (f === far) {
      const [fx, fy] = step(n), hh = q.pose === 'happy' ? q.hop : 0, X = x + fx, Y = z(-2.8, -1.9) + fy + hh, hind = n[0] === 'h', top = [x + (hind ? 1 : -1), z(-12, -7) + by], [jx, jy] = joint(...top, X, Y, z(10.6, 6), hind ? 1 : -1);
      S.limb([top, [jx, jy], [X, Y]], z(hind ? 5.2 : 4.6, 3), z(3.8, 2.4), H, { v: far ? -.24 : -.02 }); if (!far) for (let i = 0; i < 3; i++) S.spot(X - z(1, .6) + i * z(2, 1.2), Y + z(1.4, .5), [240, 218, 178]); } };
    if (sl) { // shut up in its shell: a mossy mound with a nose
      const br = q.breath * .8, hx = z(14, 7.4) + q.up * 2, hy = z(-6, -4.4) - q.up * 3;
      S.limb([[z(-17, -8), z(-4, -3)], [z(-23, -11.6), z(-2.4, -2)], [z(-19, -9.6) + q.twitch * 2, z(-1.4, -1.2) - Math.abs(q.twitch) * 2]], z(2.6, 1.7), 1, H);
      S.ball(z(-2, -1), z(-5, -3.6), z(18, 9), z(5, 3.6), H, { v: -.14 }); S.ball(hx, hy, z(8, 6.6), z(6, 4.6), H, { v: .04 }); S.ball(hx + z(6.6, 4.8), hy + z(1.6, 1.4), z(4.4, 3.2), z(3.6, 2.8), H, { v: .16 }); S.ball(hx + z(9.8, 7), hy + z(.6, .8), z(2, 1.4), z(2.2, 1.6), C.paw);
      S.eye(hx + z(3, 1.6), hy + z(.6, .4), z(4, 3), 4, q.eye, [122, 82, 46]); blush(S, hx + z(.4, 0), hy + z(3.4, 2.4)); for (const x of [z(3, 1), z(-12, -7)]) S.ball(x, z(-1.8, -1.5), z(4, 2.4), z(1.9, 1.5), H, { v: .04 });
      garden(z(-15, -9) - br, br); return;
    }
    S.limb([[z(-19, -9), z(-12, -7) + by], [z(-24, -12), z(-13, -8) + by + q.tail * 1.5], [z(-26, -13), z(-17, -11) + by + q.tail * 2]], z(2.6, 1.6), 1, H);
    legs(1); S.ball(z(-1, -1), z(-14, -8) + by, z(20, 9.5), z(9, 5.5) + q.sq, H, { v: -.04 }); legs(0);
    garden(z(-20, -11.5) + by, 0);
    // head: broad, kind, small tusks
    const hx = z(20, 9), hy = z(-16, -9.5) + by + q.head + q.nod * z(5, 2.5), r = z(8.6, 7.6);
    S.ball(hx - z(4, 3), hy - z(7, 6), z(3.6, 3), z(2.4, 2), H, { rot: -.7 + q.ear * .4, v: -.05 }); S.ball(hx, hy, r, r * .9, H, { v: .04 });
    S.ball(hx + z(3, 2), hy - z(7.4, 6.4), z(2.6, 2.4), z(3.2, 2.8), H, { rot: .5 - q.ear * .4, v: .05 });
    S.ball(hx + z(7, 5.2), hy + z(2.6, 2.4), z(5, 3.6), z(4.2, 3.1), H, { v: .16 }); S.ball(hx + z(10.6, 7.8), hy + z(1.4, 1.6), z(2.2, 1.6), z(2.6, 1.9), C.paw, { v: -.02 });
    S.spot(hx + z(11, 8), hy + z(1, 1.4), DARK); if (!b) { S.limb([[hx + 6, hy + 6], [hx + 8, hy + 4.6], [hx + 8.6, hy + 2.6]], 1.1, .6, C.cream, { v: .2 }); S.ball(hx - 1, hy - 5.4, 5, 1.8, C.moss, { v: .05 }); }
    S.eye(hx + z(1.6, .6), hy - z(1.2, .6), 4, z(4, 5), q.eye, [122, 82, 46]); S.eye(hx + z(7.4, 6), hy - z(1.6, 1), z(2, 3), z(4, 5), q.eye, [122, 82, 46]); blush(S, hx - z(1, 2), hy + z(2.6, 2.8));
    if (q.mouth) S.spot(hx + z(5, 3.4), hy + z(6, 5), [122, 48, 58], z(3, 2), 1);
    crumbs(S, z(32, 17), 0, q, C.beak);
  },

  // A lantern bearer of the high boughs.
  wickertail(S, q, b) {
    const z = (g, k) => b ? k : g, F = C.fur, sl = q.pose === 'sleep', lan = [255, 208, 96];
    const lamp = (x, y) => { const R0 = z(4.6, 3.4); S.ball(x, y, R0, R0 * 1.12, C.ember, { v: .3, glow: 1, tex: (u, w) => [null, Math.abs(Math.abs(u) - .55) < .13 ? -.5 : 0] }); S.ball(x, y - R0, R0 * .7, 1.4, C.plate); S.spot(x, y + R0 * 1.1, C.plate[1], 1, 2); };
    const weave = t => [Math.floor(t * z(13, 9)) % 2 ? C.cream : null, t < .1 ? 0 : -.02];
    if (sl) { // a ring of fox, the striped tail over its nose and the lamp for a night light
      const br = q.breath * .7, hx = z(7, 3.4), hy = z(-9, -7) - q.up * z(5, 3), e = q.twitch * .35;
      S.ball(z(-2, -1), z(-9, -6) - br * .5, z(15, 8.8), z(9, 6) + br, F); S.ball(z(-8, -5), z(-7.4, -5) - br * .3, z(8.4, 5), z(7, 4.6) + br * .5, F, { v: .05 });
      S.ball(hx - z(5, 5), hy - z(4.6, 5), z(3, 2.8), z(4, 3.4), F, { rot: -.7 - e, v: -.05 }); S.ball(hx, hy, z(7.2, 6.8), z(6, 5.6), F, { v: .06 }); S.ball(hx + z(1.6, 2), hy - z(5.6, 5.4), z(2.8, 2.6), z(4, 3.4), F, { rot: .2 + e, v: .1 }); S.ball(hx + z(2, 2.2), hy - z(5, 4.8), z(1.3, 1.2), z(2.4, 2), C.paw, { rot: .2 + e, line: 0 });
      S.ball(hx + z(4.6, 3.4), hy + z(2.4, 2), z(4, 3.2), z(3, 2.6), C.cream, { line: 0 }); S.spot(hx + z(8, 5.6), hy + z(1, .8), DARK, 2, 1); S.eye(hx + z(2, 1.4), hy, z(4, 3), 4, q.eye, [232, 160, 52]); blush(S, hx - z(1.4, 1.4), hy + z(2.4, 2.4));
      S.limb([[z(-15, -8.6), z(-7, -4.6)], [z(-13, -7.6), z(-3, -2.2)], [z(-2, -1), z(-2.8, -2)], [z(9, 5), z(-2.8, -2)], [z(16, 9), z(-5, -3.4)], [z(17, 9.6) + q.twitch, z(-9, -6.4)]], z(3.2, 2.2), z(2.6, 1.8), F, { tex: weave }); lamp(z(20, 12), z(-11, -8.4)); return;
    }
    const step = steps(q, 'wickertail', b), by = q.hop * (q.go ? 1.5 : 1) + q.low * z(5, 2.6) - q.breath * .5, tw = q.tail * z(2.4, 1.6), up = q.pose === 'happy' && q.hop < -2 ? -2 : 0;
    const tail = b ? [[-6, -7 + by], [-11, -8 + by], [-14 + tw * .3, -14 + by], [-12 + tw, -20 + by + up]] : [[-10, -13 + by], [-19, -12 + by], [-27 + tw * .3, -20 + by], [-27 + tw * .7, -32 + by], [-19 + tw, -39 + by + up]];
    const end = tail[tail.length - 1]; S.limb(tail, z(3.4, 2.2), z(2, 1.5), F, { tex: weave }); lamp(end[0] + z(4, 2.4), end[1] + z(4, 1.6));
    const legs = far => { for (const [n, x, f] of [['fn', z(8, 4), 0], ['hn', z(-9, -4), 0], ['ff', z(11, 6), 1], ['hf', z(-6, -2), 1]]) if (f === far) {
      const [fx, fy, up] = step(n), hh = q.pose === 'happy' ? q.hop : 0, X = x + fx, Y = z(-1.8, -1.5) + fy + hh, v = far ? -.24 : 0, tex = t => t > .62 ? [C.fur, -.22] : null;
      if (n[0] === 'h') { const hip = [x - z(.5, 0), z(-11, -6.6) + by], hock = [X - z(2.4, 1.2) - up * z(1.6, .8), Y - z(4, 2.2) + up], [kx, ky] = joint(...hip, ...hock, z(8.6, 4.6), 1); S.ball(hip[0] + z(.6, .3), hip[1] + z(1, .6), z(4.6, 2.8), z(4.8, 2.9), F, { v }); S.limb([hip, [kx, ky], hock, [X, Y]], z(3, 2), z(1.8, 1.4), F, { v, tex }); }
      else { const hip = [x, z(-11, -6.6) + by], [kx, ky] = joint(...hip, X, Y, z(9.8, 5.4), -1); S.limb([hip, [kx, ky], [X - up * z(1.4, .7), Y - z(1.4, .8)], [X, Y]], z(2.8, 2), z(1.8, 1.4), F, { v, tex }); }
      S.ball(X + .8, Y + z(.4, .3), z(2.4, 1.8), z(1.5, 1.3), F, { v: v - .2, rot: up * .5 }); } };
    legs(1); S.limb([[z(-9, -4.5), z(-12.5, -7) + by], [z(0, 0), z(-13.5, -7.5) + by + q.sq], [z(9, 4), z(-14, -8) + by]], z(6.2, 4.6), z(6, 4.8), F); S.limb([[z(-7, -3), z(-9, -4.6) + by], [z(9, 4), z(-10, -5) + by]], z(2.6, 1.8), z(3, 2), C.cream, { line: 0 }); legs(0);
    const hx = z(16, 7), hy = z(-24, -15) + by + q.head + q.nod * z(11, 6); S.limb([[z(9, 4), z(-15, -8) + by], [z(13, 6), (z(-19, -11) + by + hy) / 2 + 1], [hx - 1, hy + 2]], z(5, 4), z(4.4, 4), F, { line: 0 }); S.ball(z(12, 6), (z(-15, -8) + by + hy) / 2 + z(1, 0), z(3, 2.4), z(5, 3), C.cream, { rot: .4 });
    const ear = (x, y, rot, v) => { S.ball(x, y, z(3.4, 3.2), z(4.8, 4.4), F, { rot, v }); S.ball(x + .6, y + .8, z(1.6, 1.6), z(2.8, 2.6), C.paw, { rot, v: .02, line: 0 }); };
    ear(hx - z(5, 5.4), hy - z(6.4, 6), -.5 - q.ear * .3, -.06); const r = z(7.4, 7.8); S.ball(hx, hy, r, r * .86, F, { v: .05, tex: (u, w) => w < -.1 && Math.abs(u - .15) < .13 ? [C.cream, 0] : null }); ear(hx + z(2.6, 2.6), hy - z(7.4, 7.2), .28 + q.ear * .3, .08);
    S.ball(hx + z(5.4, 4.2), hy + z(2.4, 2.6), z(4.6, 4), z(3.2, 3), C.cream, { v: .04, line: 0 }); S.spot(hx + z(8.6, 7), hy + z(.6, 1), DARK, 2, z(2, 1)); if (q.mouth) S.spot(hx + z(6, 4.6), hy + z(4, 4), [150, 56, 66], 2, 1);
    S.eye(hx + z(1.4, .8), hy - z(.4, 0), z(4, 4), z(4, 5), q.eye, [232, 160, 52]); S.eye(hx + z(6.6, 6), hy - z(.8, .4), z(2, 2), z(4, 5), q.eye, [232, 160, 52]); blush(S, hx - z(1, 1.6), hy + z(3, 3.4));
    crumbs(S, z(28, 15), 0, q, C.ember);
  },

  // A seal pup that borrowed a spiral shell and never gave it back.
  shellop(S, q, b) {
    const z = (g, k) => b ? k : g, F = C.seal, sl = q.pose === 'sleep', shuf = q.go ? Math.cos(q.t * TAU) : 0, step = steps(q, 'shellop', b), heave = q.go ? Math.max(0, Math.sin((q.t - .06) * TAU)) : 0, sq = q.sq + shuf * .5, by = (q.go ? -heave * z(2.2, 1.2) : q.hop) + q.low * z(2, 1);
    const shell = (x, y, r) => { S.ball(x, y, r, r * .93, C.coral, { tex: (u, w) => { const a = Math.atan2(w, u), d = Math.hypot(u, w), sp = (d * z(2.5, 1.6) - a / TAU + 4) % 1; return [null, sp < z(.16, .2) ? -.34 : sp > .82 ? .16 : (!b && Math.sin(a * 11) > .55 && d > .5 ? -.1 : .04)]; } }); S.spot(x + r * .02, y, [255, 246, 222]); };
    if (sl) { // gone home: only a face and folded flippers in the door of the shell
      const br = q.breath * .7, hx = z(8, 4.6) + q.up * 2, hy = z(-7.4, -5.4) - q.up * 2; shell(z(-3, -2), z(-15, -9.4) - br * .6, z(15.6, 9.6) + br * .4);
      S.ball(z(8, 4.6), z(-7, -5), z(10, 6.4), z(7.2, 5) + br * .4, HOLE, { v: -.2 }); S.ball(z(-13, -7.6), z(-2, -1.6) - Math.max(0, q.twitch) * 2, z(5, 3), z(2, 1.5), F, { rot: q.twitch * .3, v: -.08 });
      S.ball(hx, hy, z(8.4, 6), z(6.2, 4.8), F, { v: .05 }); S.ball(hx + z(4, 2.8), hy + z(2.2, 1.8), z(4.6, 3.4), z(3.2, 2.6), C.belly, { line: 0 }); S.spot(hx + z(6.4, 4.6), hy + z(.4, .4), DARK, 2, 1); S.eye(hx + z(1, .6), hy - z(.6, .4), z(4, 3), 4, q.eye, [70, 112, 160]); blush(S, hx - z(1.8, 1.6), hy + z(2, 1.6), [246, 150, 150]);
      S.ball(z(13.6, 8.2), z(-2.2, -1.8), z(5, 3), z(2, 1.6), F, { rot: -.2, v: -.06 }); S.ball(z(7, 4), z(-1.9, -1.5), z(6, 3.6), z(2, 1.6), F, { rot: .12, v: .06 }); return;
    }
    const fy = q.pose === 'happy' ? q.hop : q.held ? by * .8 : 0, [nx, ny, nu] = step('fn'), [gx, gy, gu] = step('ff'), hang = q.held ? 1.1 + q.sway * .2 : 0, flap = q.pose === 'happy' ? Math.sin(q.t * TAU * 3) * 3 : 0;
    S.ball(z(-19, -9.5) - shuf * 1.4, z(-3.4, -2.4) + fy + q.tail, z(5.6, 3.2), z(2.4, 1.7), F, { rot: -.35 + q.tail * .15, v: -.12 }); S.ball(z(-18, -9) - shuf * 1.4, z(-6, -4) + fy + q.tail, z(5.4, 3), z(2.2, 1.6), F, { rot: .5 + q.tail * .15 });
    S.limb([[z(7, 3.4), z(-9, -5.6) + by], [z(11, 5.6) + gx * .5, z(-6, -4) + fy + gy * .7]], z(3.4, 2.2), z(2, 1.4), F, { v: -.2 }); S.ball(z(13, 6.6) + gx, z(-2.4, -1.8) + gy + (q.held ? 0 : fy), z(5, 3.2), z(1.9, 1.4), F, { v: -.24, rot: hang || .1 - gu * .5 });
    S.ball(z(-3, -1.5), z(-10.4, -6.6) + by, z(17, 9.4) + shuf, z(10, 6.6) - sq * .8, F); S.ball(z(1, .5), z(-6, -4) + by, z(14, 7.6), z(5.6, 3.8) - sq * .4, C.belly, { line: 0, v: -.04 });
    shell(z(-8, -4.4), z(-19, -11.4) + by + sq * .6 - q.breath * .5, z(13, 7.4));
    const hx = z(11, 5) + shuf * 1.4, hy = z(-19, -12.6) + by + q.head + q.nod * z(8, 4.6), r = z(10, 8.4); S.ball(hx, hy, r, r * .9 - q.sq * .5, F, { v: .05 }); S.ball(hx + z(5, 3.8), hy + z(3.4, 2.8), z(5.6, 4.6), z(4, 3.4), C.belly, { v: .02, line: 0 });
    for (const [i, j] of [[-3, -7], [-6, -4], [0, -8.4]]) S.spot(hx + i * z(1, .8), hy + j * z(1, .8), C.seal[1], z(2, 1), 1);
    S.spot(hx + z(7.4, 6), hy + z(.6, .6), DARK, z(3, 2), z(2, 2)); S.spot(hx + z(3, 2), hy + z(3.6, 3), C.seal[1]).spot(hx + z(5, 4), hy + z(4.6, 4), C.seal[1]); for (const j of [0, 2]) S.spot(hx + z(10.6, 8.4), hy + z(2.6, 2) + j, [250, 250, 245], z(3, 2), 1);
    if (q.mouth) S.spot(hx + z(6, 4.6), hy + z(6, 5), [168, 66, 84], z(3, 2), z(2, 1));
    S.eye(hx + z(1.4, .8), hy - z(1.4, .8), z(4, 4), z(5, 5), q.eye, [70, 112, 160]); S.eye(hx + z(8, 6.6), hy - z(1.8, 1.2), z(3, 2), z(5, 5), q.eye, [70, 112, 160]); blush(S, hx - z(1.6, 2), hy + z(2.8, 2.8), [246, 150, 150]);
    S.limb([[z(3, 1.4), z(-9, -5.6) + by], [z(5, 2.4) + nx * .5, z(-5.6, -3.8) + fy + ny * .7]], z(4, 2.6), z(2.4, 1.6), F, { line: 0 }); S.ball(z(8, 4) + nx, z(-2.5, -1.9) + ny + (q.held ? 0 : fy) - Math.abs(flap), z(6.4, 3.8), z(2.4, 1.7), F, { rot: hang || .12 - nu * .6 - flap * .16, v: .04 });
    crumbs(S, z(28, 16), 0, q, ramp('1c6f8a 2fa8ae 74dccb d2ffee'));
  },

  // Half puffin, half kitten, wholly sure that it can fly.
  skerrit(S, q, b) {
    const z = (g, k) => b ? k : g, K = C.ink, sl = q.pose === 'sleep', step = steps(q, 'skerrit', b), roll = q.go && !S.a ? Math.cos((q.t - .31) * TAU) : 0, by = q.hop * 1.3 + q.low * z(5, 2.6) - q.breath * .5 - z(2.4, 1.2);
    const beak = (x, y, open) => { const L = z(8.4, 5.4), h = z(4.6, 3.4); for (let i = 0; i < L; i++) { const t = i / L, hh = h * Math.pow(1 - t, .75), dr = t * t * z(2.6, 1.4); for (let j = -hh; j < hh * .55; j++) { const col = t < .22 ? [72, 92, 138] : t < .36 ? [255, 226, 130] : t < .82 ? [238, 104, 48] : [255, 168, 74]; const [X, Y] = S.at(x + i, y + j + dr); S.touch(X, Y, col.map(v => v * (j < -hh * .3 ? 1.12 : j > hh * .1 ? .74 : 1))); } } if (open) for (let i = 0; i < L * .6; i++) S.spot(x + i, y + h * .55 + 1.4 + i * .1, [214, 84, 44], 1, z(2, 1)); };
    const face = (hx, hy, r, mood, open) => { S.ball(hx, hy, r, r * .92, K, { tex: (u, w) => ((u - .34) / .72) ** 2 + ((w - .1) / .74) ** 2 < 1 ? [C.white, .02] : null }); beak(hx + r * .84, hy + z(1, .8), open); for (const [i, j, L] of [[-3, -.86, 7], [-5, -.6, 6], [0, -.96, 5]]) S.limb([[hx + i * z(1, .8), hy + j * r], [hx + i * z(1, .8) - L * z(.7, .5), hy + j * r - L * z(.42, .4) - q.ear]], z(1.3, 1), .6, C.beak, { v: .12 }); S.eye(hx + z(2.4, 1.8), hy - z(1, .6), z(4, 4), z(4, 5), mood, [86, 132, 190], { ring: C.white[4] }); S.spot(hx + z(-1.4, -2), hy + z(-1.4, -1.2), DARK, z(2, 2), 1); blush(S, hx + z(.6, 0), hy + z(3, 3.2), [250, 160, 140]); };
    const ring = t => [t > .82 ? K : Math.floor(t * 8) % 2 ? C.cream : C.fur, 0];
    if (sl) { // a feather ball: beak under the wing, ringed tail round the feet
      const br = q.breath * .8, hx = z(3, 1.4), hy = z(-15, -9.6) - br * .5 - q.up * z(4, 2.4);
      S.ball(z(-2, -1), z(-9.4, -6.2) - br * .4, z(13, 7.8), z(9.4, 6) + br, C.fur, { tex: (u, w) => u > -.15 - w * .3 ? [K, 0] : null }); S.ball(z(6, 3.4), z(-6.6, -4.6), z(7, 4.4), z(6, 4), C.white, { v: -.04 });
      face(hx, hy, z(7.8, 6.6), q.eye, 0);
      S.ball(z(9, 5.4), z(-9.6, -6) - br * .5 + q.up * 2, z(8, 5), z(5.4, 3.6), K, { rot: -.5 + q.twitch * .16, v: .05, tex: (u, w) => [w > .1 && u < .6 ? C.slate : null, Math.abs((u * 3 + 6) % 1 - .5) < .14 && w > -.1 ? -.2 : .08] });
      S.limb([[z(-13, -7.6), z(-6, -4)], [z(-12, -7), z(-2.6, -2)], [z(0, 0), z(-2.4, -1.8)], [z(12, 7), z(-2.6, -2)], [z(16, 9.4), z(-5, -3.4) - q.twitch]], z(2.6, 1.8), z(2.7, 1.9), C.fur, { tex: ring }); return;
    }
    const flap = q.pose === 'happy' ? Math.sin(q.t * TAU * 3) : q.go ? roll * .22 : q.held ? .3 + q.sway * .15 : 0, hh = q.pose === 'happy' ? q.hop : 0;
    S.limb(b ? [[-6, -6 + by], [-10, -7 + by], [-12, -12 + by + q.tail]] : [[-10, -9 + by], [-18, -8 + by], [-23, -14 + by + q.tail], [-21, -21 + by + q.tail * 2]], z(2.4, 1.6), z(2.8, 1.9), C.fur, { tex: ring });
    const leg = (n, x, v) => { const [fx, fy, up] = step(n), hip = [x - z(1, .6), z(-8, -5) + by], X = x + fx, Y = z(-1.5, -1.2) + fy + hh, [kx, ky] = joint(...hip, X - 1, Y, z(10, 5.8), -1); S.ball(hip[0], hip[1], z(5, 3.2), z(4.8, 3.2), C.fur, { v }); S.limb([hip, [kx, ky], [X - z(1, .6), Y]], z(2.2, 1.5), z(1.5, 1.1), C.beak, { v }); S.ball(X + z(1.4, .8), Y, z(4, 2.5), z(1.6, 1.3), C.beak, { v: v + .04, rot: up * .55 }); };
    const tilt = on => { if (!roll) return; if (on) S.turn(roll * .1, 0, -3); else S.turn(0, 0, 0); };
    leg('hf', z(4, 2), -.24); tilt(1);
    S.ball(z(-3, -2), z(-11, -7) + by, z(11.5, 7), z(8.4, 5.4) - q.sq, C.fur); S.ball(z(4, 2), z(-14, -8.6) + by, z(9.4, 6), z(9, 6) - q.sq, K, { tex: (u, w) => u > .05 + w * .1 ? [C.white, -.02] : null, line: 0 });
    tilt(0); leg('hn', z(-1, -.6), .02); tilt(1);
    S.ball(z(-3, -2) - flap * z(3, 2), z(-14, -8.6) + by - Math.abs(flap) * z(6, 4), z(9.6, 5.4), z(5, 3.2), K, { rot: .35 + flap * 1.1, v: .06, tex: (u, w) => u < -.35 && w > -.3 ? [C.slate, Math.abs((u * 6 + 9) % 1 - .5) < .2 ? -.12 : .1] : null });
    face(z(9, 4.6), z(-25, -16) + by + q.head + q.nod * z(9, 5), z(8.8, 7.8), q.eye, q.mouth); tilt(0);
    crumbs(S, z(28, 16), 0, q, ramp('4a6c8c 7ea6bc b9d6dc f2ffff'));
  },

  // A cloud with opinions and ice for horns.
  frostram(S, q, b) {
    const z = (g, k) => b ? k : g, F = C.slate, sl = q.pose === 'sleep', step = steps(q, 'frostram', b), by = q.hop + q.low * z(6, 3) - q.breath * .5, hh = q.pose === 'happy' ? q.hop : 0;
    const wool = (x, y, rx, ry, seed = 0) => { const n = z(11, 8); S.ball(x, y, rx * .84, ry * .84, C.wool); for (let i = 0; i < n; i++) { const a = i / n * TAU + .3, e = z(5, 3.3); S.ball(x + Math.cos(a) * (rx - e * .75), y + Math.sin(a) * (ry - e * .75), e, e * .92, C.wool, { v: -Math.sin(a) * .1 - Math.cos(a) * .04 }); } S.ball(x - 1, y - 1, rx * .62, ry * .6, C.wool, { v: .08, line: 0 }); for (const [i, j] of [[-.45, -.1], [.1, -.4], [.35, .1], [-.1, .35], [-.55, .4]]) { S.spot(x + i * rx, y + j * ry, C.wool[2], z(3, 2), 1); S.spot(x + i * rx - 1, y + j * ry - 1, C.wool[2]); } };
    const horn = (x, y, v, far) => { if (b) { S.limb([[x, y], [x - 1.4, y - 3], [x - 1, y - 5.4]], 1.7, .7, C.ice, { v: v + .1, glow: 1 }); return; } S.limb([[x, y], [x - 4, y - 6], [x - 10, y - 6.5], [x - 13, y - 1], [x - 10, y + 4], [x - 6.6, y + 3]], 3, 1.1, C.ice, { v: v + .04, glow: 1, tex: t => [null, Math.floor(t * 11) % 2 ? .16 : -.08] }); };
    const head = (hx, hy, mood, open) => {
      S.ball(hx - z(6, 5.4), hy + z(0, .4), z(4, 3), z(2, 1.7), F, { rot: -.35 - q.ear * .4, v: -.06 }); horn(hx + z(2.6, 2), hy - z(6, 5.6), -.18); const r = z(6.6, 6.6); S.ball(hx, hy, r, r * .98, F, { v: .1 }); S.ball(hx + z(4.4, 3.4), hy + z(3.4, 2.8), z(4.6, 3.8), z(3.6, 3), F, { v: .22, line: 0 });
      S.ball(hx - z(1, 1), hy - z(5.6, 5.4), z(5, 4.6), z(3, 2.8), C.wool, { v: .06 }); S.ball(hx + z(3, 2.4), hy - z(5, 4.8), z(3, 2.6), z(2.2, 2), C.wool, { v: .12 }); horn(hx - z(2, 1.8), hy - z(6, 6), .1); S.spot(hx + z(7.6, 6), hy + z(2, 1.8), DARK, z(2, 1), 1);
      if (!b && !sl) S.limb([[hx + 3, hy + 6], [hx + 3, hy + 8], [hx + 1.6, hy + 9.4]], 2, .7, C.wool, { v: -.08 }); if (open) S.spot(hx + z(5, 4), hy + z(5.4, 4.8), [214, 118, 140], 2, 1);
      S.eye(hx + z(1.4, .8), hy + z(0, .2), z(4, 4), z(4, 5), mood, [120, 196, 236], { ring: F[4], line: [14, 14, 34] }); S.eye(hx + z(6.4, 5.4), hy - z(.4, .1), z(2, 2), z(4, 5), mood, [120, 196, 236], { line: [14, 14, 34] }); if (mood !== 'open' && mood !== 'half') { } blush(S, hx - z(.4, 1.4), hy + z(3, 3.4), [226, 132, 160]);
    };
    if (sl) { // a ball of wool with its face tucked in
      const br = q.breath; wool(z(-3, -2), z(-12, -7.8) - br * .4, z(15, 9) + br * .3, z(12, 7.6) + br * .5); S.ball(z(-16, -9.6), z(-7, -4.6) - Math.abs(q.twitch) * 1.6, z(3.4, 2.3), z(3, 2.1), C.wool, { v: .04 });
      head(z(8, 3.8), z(-8.4, -6.8) - q.up * z(6, 3), q.eye, 0); S.limb([[z(-4, -2), z(-2, -1.7)], [z(5, 3), z(-1.8, -1.5)], [z(12, 7), z(-2.2, -1.7)]], z(2, 1.5), z(2, 1.5), F); S.ball(z(13, 7.8), z(-2, -1.6), z(2.2, 1.6), z(1.5, 1.2), C.ice, { v: -.1 });
      for (const [x, y] of [[-9, -2.6], [-3, -3.4], [3, -2.8]]) S.ball(z(x, x * .6), z(y, y * .7), z(4.4, 2.8), z(3, 2), C.wool, { v: -.04 }); return;
    }
    const leg = (n, x, v) => { const [fx, fy, up] = step(n), X = x + fx, Y = z(-2, -1.6) + fy + hh, hip = [x, z(-14, -8) + by]; let mid; // hind legs carry the hock behind, fore legs fold at the knee in front
      if (n[0] === 'h') mid = [joint(...hip, X - z(2, 1) - up, Y - z(5, 2.6), z(8.4, 4.4), 1), [X - z(2, 1) - up * z(1.4, .7), Y - z(5, 2.6)]]; else mid = [joint(...hip, X, Y, z(12.6, 7) + up, 1)];
      S.limb([hip, ...mid, [X, Y]], z(n[0] === 'h' ? 3 : 2.5, 1.8), z(1.7, 1.4), F, { v }); S.ball(X + .4, Y + z(.7, .5), z(2.3, 1.8), z(1.5, 1.2), C.ice, { v: v - .1, rot: up * .5 }); };
    leg('ff', z(9, 4.6), -.2); leg('hf', z(-7, -3), -.2); S.ball(z(-17, -9), z(-19, -10) + by + q.tail * .8, z(3.6, 2.4), z(3, 2.2), C.wool); wool(z(-2, -1.2), z(-19, -10.6) + by, z(16.4, 9), z(11, 6.8) - q.sq); leg('fn', z(5, 2.4), .04); leg('hn', z(-11, -5.2), .04); for (const x of [z(4, 2), z(-11, -5.4)]) S.ball(x, z(-14.6, -8.2) + by, z(4.6, 2.8), z(3.6, 2.4), C.wool, { line: 0, v: -.06 });
    head(z(17, 7), z(-26, -15.4) + by + q.head + q.nod * z(12, 6), q.eye, q.mouth); crumbs(S, z(31, 16), 0, q, ramp('4a8fd0 76c0ea b0e6f7 eaffff'));
  },

  // A velvet digger that sees with a star.
  glimmole(S, q, b) {
    const z = (g, k) => b ? k : g, F = C.velvet, sl = q.pose === 'sleep', step = steps(q, 'glimmole', b), by = q.hop + q.low * z(3, 1.6) - q.breath * .5, hh = q.pose === 'happy' ? q.hop : q.held ? by * .45 : 0;
    const star = (x, y, R0) => { const tw = 1 + Math.sin(q.t * TAU) * .1; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35 + Math.sin(q.t * TAU + i) * .08; S.limb([[x, y], [x + Math.cos(a) * R0 * tw, y + Math.sin(a) * R0 * tw]], 1.2, .7, C.star, { v: .12, glow: 1, line: 0 }); } S.ball(x, y, z(1.9, 1.5), z(1.9, 1.5), ramp('54e0d8 a4fff0 ffffff'), { v: .2, glow: 1, line: 0 }); };
    const paw = (x, y, rot, v) => { S.ball(x, y, z(5.4, 3.6), z(3.8, 2.7), C.paw, { rot, v }); for (let i = 0; i < 4; i++) { const a = rot - .75 + i * .5; S.limb([[x + Math.cos(a) * z(4, 2.6), y + Math.sin(a) * z(3, 2)], [x + Math.cos(a) * z(7.4, 4.8), y + Math.sin(a) * z(5.6, 3.8)]], z(1, .8), .6, C.cream, { v: .18 }); } };
    const sheen = (u, w, X, Y) => [null, (noise(X / 1.8, Y / 3) - .5) * .16 + (Math.hypot(u + .3, w + .45) < .3 ? .16 : 0)];
    if (sl) { // a velvet ball, both great paws over its star
      const br = q.breath * .8, hx = z(8, 4.6), hy = z(-8.4, -6) - q.up * z(4, 2.4);
      S.ball(z(-3, -1.6), z(-11, -7.4) - br * .5, z(14.6, 9), z(11, 7.4) + br, F, { tex: sheen }); S.ball(hx, hy, z(8.4, 6.6), z(7, 5.6), F, { v: .06, tex: sheen }); S.ball(hx - z(4, 3.4), hy - z(5, 4.4), z(2.2, 1.8), z(1.8, 1.5), C.paw, { v: -.1 }); star(hx + z(8, 5.6), hy + z(2.6, 2), z(4, 2.8));
      S.eye(hx + z(1.4, .6), hy - z(.6, .4), z(4, 3), 4, q.eye, [150, 120, 255], { line: [16, 8, 36], ring: F[5] }); blush(S, hx - z(1.6, 1.6), hy + z(2, 1.8), [232, 120, 170]);
      S.limb([[z(-15, -9), z(-6, -4)], [z(-14, -8), z(-2, -1.6)], [z(-3, -2), z(-1.6, -1.3)], [z(3, 1.6), z(-1.6, -1.3) - Math.abs(q.twitch)]], z(1.9, 1.3), z(1, .8), C.paw); S.ball(z(-8, -5), z(-2.4, -1.8), z(4, 2.5), z(1.8, 1.4), C.paw, { v: -.04 });
      paw(hx + z(4, 2.6), z(-2.8, -2.2) + q.up, -.35, -.06); paw(hx + z(6.4, 4.4), z(-5.4, -4) + q.twitch * 1.2 + q.up * 2, -.75, .06); return;
    }
    const [ax, ay, au] = step('fn'), [cx, cy, cu] = step('ff'), [ex, ey, eu] = step('hn'), [gx, gy, gu] = step('hf'), wave = q.pose === 'happy' && q.hop < -2 ? -z(9, 5) : 0;
    const back = (x, y, up, v) => { const X = z(-9, -4.6) + x, Y = z(-1.8, -1.4) + y + hh, [kx, ky] = joint(X - x, z(-7, -4.6) + by, X, Y, z(6.4, 4), 1); S.limb([[X - x, z(-7, -4.6) + by], [kx, ky], [X, Y]], z(3.4, 2.2), z(1.8, 1.3), F, { v }); S.ball(X + 1, Y, z(4, 2.5), z(1.7, 1.4), C.paw, { v, rot: up * .5 }); };
    const arm = (sx, x, y, v) => S.limb([[sx, z(-10, -6.4) + by], [sx + z(2, 1) + x * .4, z(-7, -4.6) + by * .5 + y * .5], [x + sx + z(3, 1.6), y]], z(4, 2.6), z(3, 2), F, { v });
    S.limb([[z(-15, -8), z(-6, -4) + by], [z(-21, -11.5), z(-6, -4) + by + q.tail * 1.6], [z(-24, -13), z(-9, -6) + by + q.tail * 2.4]], z(2, 1.4), z(1.2, .9), C.paw);
    back(gx + z(3, 1.6), gy, gu, -.22); arm(z(9, 4.6), cx, z(-3.4, -2.6) + cy + hh + wave * .8, -.2); paw(z(12, 6.4) + cx, z(-3, -2.4) + cy + hh + wave * .8, .15 - cu * .7 + wave * .08, -.22);
    S.ball(z(-3, -2), z(-12.4, -8) + by, z(16, 9), z(12, 7.8) - q.sq, F, { tex: sheen }); S.ball(z(-2, -1), z(-5.6, -3.8) + by, z(11, 6), z(4, 2.7), F, { v: .1, line: 0 });
    const hx = z(9, 4) , hy = z(-15, -10.4) + by + q.head + q.nod * z(6, 3.6), r = z(9.4, 8); S.ball(hx, hy, r, r * .9, F, { v: .05, tex: sheen }); S.limb([[hx + z(5, 4), hy + z(1.8, 1.6)], [hx + z(9.6, 7.4), hy + z(2, 1.8)]], z(4, 3.2), z(2.8, 2.2), F, { v: .14, line: 0 }); star(hx + z(12, 9), hy + z(1.8, 1.7), z(4.6, 3.2));
    S.ball(hx - z(4, 3.6), hy - z(6, 5.6), z(2.4, 2), z(1.9, 1.7), C.paw, { v: -.1 });
    S.eye(hx + z(1, .4), hy - z(1.8, 1.2), 4, 5, q.eye, [150, 120, 255], { ring: F[5], line: [16, 8, 36] }); S.eye(hx + z(6.6, 5), hy - z(2.6, 1.8), 2, z(4, 4), q.eye, [150, 120, 255], { line: [16, 8, 36] }); blush(S, hx - z(1, 1.4), hy + z(2.4, 2.6), [232, 120, 170]); if (q.mouth) S.spot(hx + z(5, 3.6), hy + z(6, 5), [240, 130, 160], 2, 1);
    back(ex, ey, eu, .02); arm(z(3, 1.4), ax, z(-3.4, -2.6) + ay + hh + wave, .02); paw(z(6, 3) + ax, z(-3, -2.4) + ay + hh + wave, .2 - au * .8 + wave * .1, .04); crumbs(S, z(29, 17), 0, q, C.beak);
  },

  // Quick as a spark, with a banked fire between its ears.
  emberlope(S, q, b) {
    const z = (g, k) => b ? k : g, F = C.tawny, sl = q.pose === 'sleep', run = q.go, step = steps(q, 'emberlope', b), bump = (m, w) => { const d = Math.abs(((q.t - m + 1.5) % 1) - .5) / w; return d < 1 ? .5 + .5 * Math.cos(d * Math.PI) : 0; };
    // a bound: up off the hind feet, over, down on the fore feet, and the hind feet swing in under it
    const air = -bump(.48, .3) * z(7, 3.6) - bump(.93, .12) * z(1.6, .8) + bump(.12, .18) * z(1.4, .7), by = (run ? air : q.hop + q.low * z(3, 1.4)) - q.breath * .5, hh = q.pose === 'happy' ? q.hop : 0, pitch = run ? -.17 * Math.sin((q.t - .14) * TAU) : 0, ext = run ? bump(.46, .3) : 0;
    const antler = (x, y, d, v) => { const A = (pts, r0) => S.limb(pts, r0, .7, C.ember, { v: v + .06, glow: 1, tex: t => [null, t * .34 - .12] }); if (b) return A([[x, y], [x + d * 1.4, y - 3.4]], 1.4); A([[x, y], [x + d * 1.5, y - 5], [x + d * .6 + 1, y - 11]], 1.8); A([[x + d * 1.2, y - 4.4], [x + d * 1.2 + 4, y - 7.6]], 1.2); A([[x + d * 1.1, y - 7], [x + d * 1.1 - 3, y - 10]], 1); };
    const ear = (x, y, a, v) => { const L = z(17, 11) * (sl ? .74 : 1), ex = x + Math.sin(a) * L, ey = y - Math.cos(a) * L, m = [(x + ex) / 2 + Math.cos(a) * z(1.6, 1), (y + ey) / 2 + Math.sin(a) * z(1.6, 1)]; S.limb([[x, y], m, [ex, ey]], z(2.8, 2.4), z(2, 1.8), F, { v, tex: (t, nx) => t > .78 ? [C.fur, -.2] : nx > -.1 && t > .12 && t < .74 ? [C.paw, -.04] : null }); };
    const head = (hx, hy, mood, open, back) => { const e = back + q.ear * .16; ear(hx - z(3.4, 3), hy - z(4, 4), -.62 - e, -.1); antler(hx + z(2.6, 2), hy - z(5, 5.4), 1, -.1); const r = z(7, 7.4); S.ball(hx, hy, r, r * .9, F, { v: .04 }); S.ball(hx + z(4.6, 3.6), hy + z(2.4, 2.4), z(4.4, 3.8), z(3.4, 3), C.cream, { line: 0, v: .02 }); antler(hx - z(.6, .4), hy - z(6, 6.2), -.6, .1); ear(hx - z(5.4, 4.8), hy - z(3.4, 3.4), -.95 - e * 1.4, .08); S.spot(hx + z(8, 6.6), hy + z(.8, 1), [196, 84, 92], z(2, 1), 1); if (open) S.spot(hx + z(6, 4.6), hy + z(4.4, 4.2), [150, 50, 62], 2, 1); S.eye(hx + z(1.6, .8), hy - z(.6, .2), z(4, 4), z(4, 5), mood, [236, 120, 48]); S.eye(hx + z(6.6, 5.8), hy - z(1, .5), 2, z(4, 5), mood, [236, 120, 48]); blush(S, hx - z(.8, 1.6), hy + z(2.8, 3.2), [240, 120, 104]); };
    if (sl) { // curled like a fawn: head laid back on its own flank, ears folded down
      const br = q.breath * .8, hx = z(3, 1.4), hy = z(-10.6, -7.4) - br * .4 - q.up * z(6, 3); S.ball(z(0, 0), z(-8, -5.4) - br * .3, z(14, 8.6), z(8, 5.4) + br * .6, F); S.ball(z(-8, -4.8), z(-7, -4.8), z(6, 4), z(6.4, 4.4), C.cream, { v: -.06 });
      S.ball(z(14.4, 9), z(-5, -3.6) - Math.abs(q.twitch) * 1.4, z(4, 2.8), z(3.8, 2.7), C.white, { v: .04 }); q.ear = q.twitch; head(hx, hy, q.eye, 0, .88 - q.up * .7);
      S.ball(z(8.6, 5.4), z(-6, -4.2) - br * .2, z(6.6, 4), z(5.6, 3.8) + br * .3, F, { v: .05 }); S.limb([[z(9, 5.6), z(-1.8, -1.5)], [z(1, .6), z(-1.6, -1.3)]], z(1.9, 1.5), z(1.6, 1.3), C.cream); S.limb([[z(-11, -7), z(-2, -1.6)], [z(-3, -2), z(-1.7, -1.4)]], z(1.8, 1.4), z(1.6, 1.2), C.cream, { v: -.06 }); return;
    }
    const hind = (n, x, v) => { const [fx, fy, up] = step(n), hy = z(-10, -6) + by - x * pitch, X = x + fx, Y = z(-1.5, -1.2) + fy + hh, hock = [X - z(4.6, 2.4), Y - z(2.4, 1.3) - up * z(1.6, .8)], hip = [x - 1, hy + 1], [kx, ky] = joint(...hip, ...hock, z(10, 5.6), 1); S.ball(x, hy, z(6.6, 4) + ext * .6, z(6.8, 4.2) - ext, F, { v, rot: -.3 + pitch }); S.limb([hip, [kx, ky], hock], z(3.4, 2.2), z(1.9, 1.4), F, { v }); S.limb([hock, [X + z(3, 1.6), Y]], z(1.8, 1.3), z(1.5, 1.2), C.cream, { v: v - .02 }); };
    const fore = (n, x, v) => { const [fx, fy, up] = step(n), hip = [x, z(-12, -7.4) + by + x * pitch], X = x + 1 + fx, Y = z(-1.7, -1.4) + fy + hh, [kx, ky] = joint(...hip, X, Y, z(11, 6.4), -1); S.limb([hip, [kx, ky], [X, Y]], z(2.4, 1.8), z(1.5, 1.2), F, { v, tex: t => t > .68 ? [C.cream, 0] : null }); S.ball(X + .8, Y + .3, z(2, 1.5), z(1.3, 1), C.cream, { v, rot: up * .6 }); };
    hind('hf', z(-6, -3), -.22); fore('ff', z(9, 4.4), -.2); S.ball(z(-15, -8), z(-14, -8) + by + q.tail * .5 - pitch * z(-15, -8) * -1, z(4, 2.8), z(3.8, 2.7), C.white, { v: .04 });
    S.ball(z(0, 0), z(-14, -8.4) + by, z(13.6, 7.6) + ext, z(7.6, 5.2) - q.sq - ext * .5, F, { rot: pitch }); S.ball(z(2, 1), z(-10, -6) + by, z(9, 5), z(3.4, 2.4), C.cream, { line: 0 }); S.ball(z(9, 4.4), z(-15, -9) + by, z(5.4, 4), z(6, 4.2), C.cream, { v: -.04 }); hind('hn', z(-9, -4.6), .02); fore('fn', z(6, 3), .02);
    const dip = pitch * z(12, 6); S.limb([[z(9, 4), z(-17, -10) + by + dip], [z(13, 6), z(-23, -13) + by + dip + q.nod * z(4, 2)]], z(5, 4), z(4.4, 3.8), F, { line: 0 }); head(z(15, 6.6), z(-27, -16) + by + dip * .7 + q.nod * z(13, 7), q.eye, q.mouth, run ? .1 + bump(.6, .4) * .5 - bump(.1, .2) * .2 : q.pose === 'happy' && q.hop < -5 ? .35 : -.1); crumbs(S, z(29, 16), 0, q, ramp('8c2f4a c85050 f58a5a ffd08a'));
  },

  // It wears the sunset, so that you know when to come home.
  sailskink(S, q, b) {
    const z = (g, k) => b ? k : g, F = C.skink, sl = q.pose === 'sleep', step = steps(q, 'sailskink', b), by = q.hop * .7 + q.low * z(3, 1.6) - q.breath * .4, hh = q.pose === 'happy' ? q.hop : 0, bend = q.go ? Math.cos((q.t - .3) * TAU) : 0, way = q.go ? Math.sin((q.t - .3) * TAU) : q.tail * .4;
    const spots = (u, w, X, Y) => noise(X / 2.6 + 9, Y / 2.2) > .7 && w < .2 ? [null, -.2] : null;
    const sail = (x0, x1, y0, H0, up) => { const n = z(7, 5); for (let X = x0; X <= x1; X += .5) { const u = (X - x0) / (x1 - x0), a = Math.pow(Math.sin(Math.PI * Math.pow(u, .8)), .75), ray = (u * n) % 1, hgt = H0 * a * (1 - .16 * Math.sin(ray * Math.PI)) * up; for (let j = -2; j < hgt; j += .5) { const t = j / (H0 || 1), lean = -j * .32 + Math.sin(q.t * TAU + u * 5) * t * 1.2; const [PX, PY] = S.at(X + lean, y0 - j); S.wash(PX, PY, C.sail, clamp(.06 + t * 1.02 - (ray < .16 ? .2 : 0) + (hgt - j < 1.4 ? .16 : 0)), t > .5 && ray >= .16); } } };
    const face = (hx, hy, mood, open) => { const r = z(7.4, 7.2); S.ball(hx, hy, r, r * .82, F, { v: .06, tex: spots }); S.ball(hx + z(4.6, 3.6), hy + z(1.6, 1.6), z(6, 4.4), z(3.9, 3.5), F, { v: .14, line: 0 }); S.ball(hx + z(3.4, 2.6), hy + z(4, 3.8), z(6.4, 4.8), z(2.2, 2), C.sand, { line: 0 }); for (let i = 0; i < z(8, 6); i++) S.spot(hx + z(2, 1.4) + i, hy + z(3.2, 3) + (i < 1 ? -1 : 0) + (i > z(5, 3) ? -.6 : 0), F[0]); if (open) S.spot(hx + z(4, 3), hy + z(4, 3.8), [196, 70, 88], z(5, 3), z(2, 1)); S.spot(hx + z(9.6, 7), hy + z(.2, .4), F[0]); S.ball(hx + z(1, .4), hy - z(3.2, 2.6), z(4, 3.6), z(3.6, 3.4), F, { v: .12 }); S.eye(hx + z(1.6, 1), hy - z(2.8, 2), z(4, 4), z(4, 5), mood, [255, 176, 66]); S.eye(hx + z(7, 5.6), hy - z(3, 2.4), 2, z(3, 4), mood, [255, 176, 66]); blush(S, hx - z(1.4, 2), hy + z(1.6, 2), [255, 150, 110]); };
    const band = (t, nx, ny) => [ny > .45 ? C.sand : null, Math.floor(t * z(9, 6)) % 2 ? -.12 : .06];
    if (sl) { // wound into a ring, chin on the tip of its tail, sail folded
      const br = q.breath * .7, hx = z(5, 2.6), hy = z(-9.6, -7) - q.up * z(5, 2.6); sail(z(-13, -7.6), z(5, 2.6), z(-12, -7.6) - br * .5, z(8, 4.6), .8); S.ball(z(-3, -1.8), z(-8, -5.4) - br * .4, z(13.6, 8.2), z(7.6, 5.2) + br, F, { tex: spots }); S.ball(z(-8, -5), z(-6, -4), z(6.4, 4), z(5, 3.4) + br * .3, F, { v: .06 });
      face(hx, hy, q.eye, 0); S.limb([[z(-14, -8.6), z(-7, -4.6)], [z(-13, -8), z(-3.4, -2.6)], [z(-3, -2), z(-2.8, -2.2)], [z(9, 5), z(-2.8, -2.1)], [z(17, 10), z(-4, -2.8)], [z(20, 12), z(-9, -6)], [z(17, 10.4) + q.twitch, z(-12.6, -8.6)]], z(3.4, 2.4), z(1, .8), F, { v: .1, tex: (t, nx, ny) => [ny > .45 ? C.sand : t > .8 ? C.sail : null, Math.floor(t * z(12, 8)) % 2 ? -.16 : .06] }); return;
    }
    S.limb(b ? [[-7, -5.4 + by], [-12, -4 + by * .6], [-17, -3.4 + way], [-20, -5 + way * 2]] : [[-12, -9 + by], [-20, -7 + by * .7], [-28, -4 + way * 1.5], [-35, -5 - way * 2]], z(4.6, 3), .8, F, { tex: band });
    const leg = (n, x, v, d) => { const [fx, fy, up] = step(n), X = x + d * z(2, 1) + fx, Y = z(-1.6, -1.3) + fy + hh, hip = [x, z(-9, -5.6) + by], [kx, ky] = joint(...hip, X, Y, z(10.4, 6), n[0] === 'h' ? 1 : -1); S.limb([hip, [kx, ky - up], [X, Y]], z(3, 2.1), z(1.7, 1.2), F, { v }); S.ball(X + z(1, .6), Y + .2, z(2.8, 1.8), z(1.2, 1), F, { v, rot: up * .5 }); for (let i = 0; i < 3; i++) S.spot(X + i * z(1.5, 1), Y + z(.6, .3), C.sand[v < 0 ? 1 : 3]); };
    leg('ff', z(9, 4.4), -.22, 1); leg('hf', z(-7, -3), -.22, -1);
    sail(z(-13, -7), z(10, 5), z(-13, -8) + by, z(20, 10.4), q.pose === 'happy' ? 1.12 : q.pose === 'eat' ? .85 : .95 + q.breath * .08); S.ball(z(-8, -4.6) + bend * .8, z(-9.6, -6.2) + by - way * .7, z(7.4, 4.4), z(5.8, 4.2) - q.sq * .5, F); S.ball(z(8, 3.6) + bend * .8, z(-10.4, -6.6) + by + way * .7, z(7, 4.4), z(6, 4.4) - q.sq * .5, F); S.ball(z(-1, -1), z(-10, -6.4) + by, z(13.4, 7.6), z(6.2, 4.7) - q.sq * .7, F, { tex: spots, rot: way * .07, line: 0 }); S.ball(z(0, 0), z(-6.8, -4.2) + by, z(12, 6.4), z(3, 2.2), C.sand, { line: 0, v: -.04 }); leg('fn', z(6, 3), .04, 1); leg('hn', z(-10, -5), .04, -1);
    const hx = z(17, 7) + bend * z(1.2, .6), hy = z(-15, -10.6) + by + q.head + way * .5 + q.nod * z(6, 3); S.limb([[z(10, 4), z(-11, -7) + by], [hx - 2, hy + 1]], z(5.4, 4), z(5, 4), F, { line: 0 }); face(hx, hy, q.eye, q.mouth); crumbs(S, z(32, 17), 0, q, ramp('6a8c3c 9cbc58 cfe08a f8ffd0'));
  },
};

// Turning about, and hanging from a hand, are the same for all.
for (const id in KIN) { const own = KIN[id]; KIN[id] = (S, q, b) => {
  if (q.face !== 1) facing(S, q.face);
  if (q.held) { q.hop = b ? -3.4 : -6.5; S.turn(-.3 + q.sway * .08, 0, b ? -10 : -18); const eye = S.eye; S.eye = (x, y, w, h, m, c, o) => eye.call(S, x, y, w, h + 1, m, c, o); }
  own(S, q, b);
}; }

// For the styles: the same forms, movements and drawing table, to be painted another way.
window.creatureKit = { Rig, KIN, POSES, motion, BABY, GROWN, drawEgg: (S, id) => drawEgg(S, id), GAIT };
window.creatureStride = (id, stage) => GAIT[id] ? strideOf(id, stage) : 0; // the same number for every style

// ---- the painter: one creature, one stage, one pose, kept once painted ----
const kept = {};
function paintAll(id, stage, pose) {
  const key = id + stage + pose; if (kept[key]) return kept[key]; const kin = KIN[id], b = stage === 'baby', size = b ? BABY : GROWN; if (!kin) return null; if (!POSES[pose]) pose = 'idle';
  const [n, fps] = POSES[pose], frames = [], glows = []; let lit = false;
  for (let i = 0; i < n; i++) { const S = new Rig(size), q = motion(pose, i, n); if (pose === 'climb') S.turn(-.72, b ? -5 : -9, b ? -3 : -4).move(b ? 3 : 7, b ? -2 : -5); kin(S, q, b); S.finish(); frames.push(S.p); glows.push(S.g); lit = lit || S.lit; }
  return kept[key] = { frames, glows: lit ? glows : null, fps, w: size.w, h: size.h, foot: size.foot, stride: pose === 'walk' || pose === 'climb' ? strideOf(id, stage) : 0 };
}
window.creaturePaint = (id, stage, pose) => { const k = paintAll(id, stage, pose); return k && { frames: k.frames, fps: k.fps, w: k.w, h: k.h, foot: k.foot, stride: k.stride }; };
window.creatureGlow = (id, stage, pose) => { const k = paintAll(id, stage, pose); return k && k.glows; };
window.creatureIds = Object.keys(KIN);

// The journal portrait: head and shoulders, close up, on a soft wash of the creature's own colour.
const WASH = { mossback: '#8fb868', wickertail: '#e0a45c', shellop: '#f0a596', skerrit: '#8fc4dc', frostram: '#a5c8ec', glimmole: '#9a7fd0', emberlope: '#f29a64', sailskink: '#7fcab0' };
window.portraitPaint = (id, stage) => { const k = paintAll(id, stage, 'idle'); if (!k) return null; const p = new Paint(40, 40), f = k.frames[0], c = hex(WASH[id]); p.portrait = [id, stage, c]; // for the styles: whose picture this is, and the colour behind it
  let x1 = 0, y0 = 99; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.has(x, y)) { x1 = Math.max(x1, x); if (x > f.w * .5) y0 = Math.min(y0, y); }
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const d = Math.hypot(x - 19.5, y - 19.5); if (d > 19.8) continue; const v = clamp(.62 + (18 - d) / 60 - y / 130 + BAYER[(y & 3) * 4 + (x & 3)] * .1), q = Math.floor(v * 7) / 7; p.rgb(x, y, d > 18.4 ? c.map(e => e * .45) : c.map(e => e * (.72 + q * .5))); }
  const sx = Math.min(f.w - 40, Math.max(0, stage === 'baby' ? 3 : x1 - 36)), sy = Math.max(0, stage === 'baby' ? k.foot - 36 : y0 - 6); for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (f.has(x + sx, y + sy) && Math.hypot(x - 19.5, y - 19.5) < 18.4) { const i = ((y + sy) * f.w + x + sx) * 4; p.rgb(x, y, [f.d[i], f.d[i + 1], f.d[i + 2]]); } return p; };

// Eggs. Each one hints at who is inside.
window.eggPaint = id => { if (kept['egg' + id]) return kept['egg' + id]; const S = new Rig({ w: 26, h: 32, foot: 29 }); drawEgg(S, id); S.finish(); return kept['egg' + id] = S.p; };
const drawEgg = (S, id) => {
  const spec = { mossback: [C.plate, (u, w, X, Y) => w < -.1 + Math.sin(u * 7) * .16 ? [C.moss, (noise(X / 2, Y / 2) - .5) * .3] : null], wickertail: [C.fur, (u, w) => [Math.floor((w + 1) * 5 + (Math.floor((u + 1) * 4) % 2) * .5) % 2 ? C.cream : null, 0]], shellop: [C.coral, (u, w) => { const a = Math.atan2(w, u), d = Math.hypot(u, w); return [null, (d * 2.6 - a / TAU + 4) % 1 < .2 ? -.3 : .06]; }], skerrit: [C.white, (u, w, X, Y) => noise(X / 2.4, Y / 2 + 7) > .62 ? [C.ink, .1] : null], frostram: [C.wool, (u, w) => Math.abs(w - .2 - Math.abs(((u * 2.4 + 9) % 1) - .5) * .7) < .1 ? [C.ice, 0, 1] : null], glimmole: [C.velvet, (u, w, X, Y) => hash(X, Y) > .93 && w < .7 ? [C.star, .3, 1] : null], emberlope: [C.tawny, (u, w, X, Y) => Math.abs(noise(X / 4, Y / 4 + 3) - .5) < .055 ? [C.ember, .1, 1] : null], sailskink: [C.skink, (u, w) => { const t = w + Math.sin(u * 5) * .1; return t > -.3 && t < .3 ? [C.sail, t * 1.1] : null; }] }[id] || [C.cream, () => null];
  S.ball(0, -11.6, 9.4, 11.6, spec[0], { tex: (u, w, X, Y) => w < -.2 && u * u > (1 - w * w) * (.78 + (w + 1) * .2) ? 0 : spec[1](u, w, X, Y) }); S.spot(-4, -18, [255, 255, 250], 2, 2).spot(-5, -16, [255, 255, 250], 1, 2); };

// ---- food, finds and icons, 16 by 16 ----
const F = {
  berry: ramp('4a1238 8a1f4c c93458 ec5f6c ffa092 ffd8c4'), nut: ramp('6a3a24 95582e c08040 e0a75c f4cd88 ffeec0'), cap: ramp('2c1a20 4a2c28 6b4230 8a5a3c a87850 c89a6c'),
  kelp: ramp('123c34 1d5a40 2f7c48 55a04c 8cc258 cfe486'), clam: ramp('8a4a6c b8688a e094a8 f6bcc0 ffdcd4 fff4ea'), mouth: ramp('3a1a38 5a2a4c 7c3c5c'), moss: ramp('1c4a52 2a6a68 44907c 72b496 a8d4b4 dcf2dc'),
  cone: ramp('3c2028 5c3428 80502f a4703e c89458 e8bf84'), fig: ramp('4a1450 7c1f6c b4307c dc5490 f58cac ffc8cc'), coal: ramp('1c1424 2e1f30 48303c 64444a 84605c'), glow: ramp('0f4a6c 167a94 28aab4 5cd6cc a0f2e0 e4fff6'), gill: ramp('6ab8b8 a4e0d4 dcfff4'),
};
const ITEMS = {
  // The nine foods. Each has its own outline first, then its own colour, because they are read at the size of a thumbnail.
  berry(S) { S.limb([[-3, -6], [0, -13], [3, -7]], .7, .7, C.moss); S.ball(2.6, -13, 3.4, 1.7, C.moss, { rot: -.35, v: .16 }); S.ball(-3.6, -4, 3.7, 3.7, F.berry); S.ball(3.6, -4.2, 3.7, 3.7, F.berry, { v: .05 }); S.ball(0, -7.6, 3.6, 3.6, F.berry, { v: .1 }); for (const [x, y] of [[-5, -6], [2, -6], [-1, -10]]) S.spot(x, y, [255, 240, 224]); },
  nutcap(S) { S.ball(0, -5, 4.6, 5.2, F.nut, { v: .1 }); S.ball(0, -.6, 1, 1, F.nut, { v: -.2 }); S.ball(0, -9.4, 6.4, 3.4, F.cap, { tex: (u, w, X, Y) => w > .5 ? 0 : [null, (Math.floor(X * .5 + Y * .5) + Math.floor(X * .5 - Y * .5 + 40)) % 2 ? -.12 : .1] }); S.limb([[0, -12], [.6, -13.4], [2, -14.4]], 1, .8, F.cap); S.spot(-3, -6, [255, 244, 214], 1, 3); },
  kelp(S) { for (const [x, h, v] of [[-4.6, 11, -.1], [4.6, 11.4, -.04], [0, 14, .1]]) S.limb([[x * .3, 0], [x * .8 - 1.5, -h * .28], [x + 1.4, -h * .52], [x - 1.4, -h * .77], [x + .8, -h]], 1.6, .8, F.kelp, { v, line: 0, tex: (t, nx) => Math.abs(nx) < .3 ? [null, .16] : null }); for (const [x, y] of [[-6.4, -6], [6.6, -7]]) S.ball(x, y, 1.3, 1.3, F.kelp, { v: .3 }); S.ball(0, -.6, 3, 1.3, F.cap); },
  clam(S) { const rib = (u, w) => [null, Math.sin(Math.atan2(w - 1, u) * 15) * .17 + .1]; S.ball(0, -7.4, 7.4, 6.8, F.clam, { tex: (u, w) => w > .42 ? 0 : rib(u, w) }); S.ball(0, -4.2, 7, 2.6, F.mouth, { line: 0, v: -.1 }); S.ball(0, -2.4, 7.2, 3, F.clam, { tex: (u, w) => w < -.35 + u * u * .3 ? 0 : [null, Math.sin(u * 11) * .15 + .06] }); S.ball(0, -5, 2.1, 2.1, C.white, { line: 0, v: .12 }); S.spot(-1, -6, [255, 255, 255]); },
  frostmoss(S) { S.ball(-4, -3, 3.6, 3, F.moss); S.ball(4, -3, 3.6, 3, F.moss, { v: .04 }); S.ball(0, -4.4, 5, 4.4, F.moss, { v: .06 }); S.ball(-4, -5, 2.8, 1.3, C.wool, { v: .1 }); S.ball(4.2, -5, 2.6, 1.2, C.wool, { v: .1 }); S.ball(0, -7.8, 4, 1.8, C.wool, { v: .14 }); for (const [a, b, c, d] of [[0, -9, 0, -15], [-2.6, -13.6, 2.6, -10.4], [2.6, -13.6, -2.6, -10.4]]) S.limb([[a, b], [c, d]], .6, .6, C.ice, { v: .2, line: 0 }); },
  pinenut(S) { S.ball(0, -6.4, 5.4, 6.4, F.cap, { v: -.2 }); S.limb([[0, -12], [0, -14.4]], .9, .8, C.moss); for (let i = 4; i >= 0; i--) { const y = -2.4 - i * 2.4, w = [3.6, 5.2, 5.2, 4.2, 2.2][i], n = [2, 3, 2, 3, 1][i]; for (let k = 0; k < n; k++) { const e = n < 2 ? 0 : (k / (n - 1)) * 2 - 1; S.ball(e * w * .68, y, 1.75, 1.35, F.cone, { v: .12 - e * .14, line: 0 }); } } },
  fig(S) { S.ball(-3.6, -3.6, 4, 3.6, RAMP.cactus, { rot: -.5 }); S.spot(-6, -4, [240, 246, 200]).spot(-4, -2, [240, 246, 200]); S.ball(1.4, -7, 4.7, 6.2, F.fig, { rot: .2 }); for (const [x, y] of [[-1, 0], [1, -.6], [3, 0]]) S.limb([[2.4 + x * .5, -12.2], [2.2 + x, -14.4 + y * .2]], .9, .6, RAMP.cactus, { v: .2 }); for (const [x, y] of [[0, -10], [3, -9], [-1, -6], [2, -5], [4, -6]]) S.spot(x, y, [255, 238, 170]); },
  emberseed(S) { S.limb([[0, -6], [-2, -10], [.6, -14.4]], 3.6, .7, C.ember, { v: .02, glow: 1 }); S.limb([[2.4, -7], [3.8, -9.6], [3.2, -11.8]], 1.7, .6, C.ember, { v: -.04, glow: 1 }); S.ball(0, -4.4, 5.4, 4.4, F.coal, { tex: (u, w) => Math.abs(u - Math.sin(w * 5) * .16) < .13 || Math.abs(w - .1 - Math.sin(u * 6) * .2) < .12 ? [C.ember, .24, 1] : null }); S.limb([[0, -8], [0, -10.6]], 1.2, .6, C.cream, { line: 0, glow: 1, v: .2 }); },
  glowcap(S) { S.limb([[0, -7], [-.4, 0]], 1.7, 2.2, C.cream); S.ball(0, -7.4, 7.2, 1.8, F.gill, { glow: 1 }); S.ball(0, -8, 7.4, 6.4, F.glow, { tex: (u, w) => w > .12 ? 0 : null, glow: 1, v: .04 }); for (const [x, y, r] of [[-3, -10.4, 1.2], [1.4, -12, 1.3], [4, -9.6, 1]]) S.ball(x, y, r, r * .8, C.white, { line: 0, glow: 1, v: .2 }); },
  // A seed is small, in soil, and already growing: the two leaves tell it from the nutcap.
  seed(S) { S.ball(0, -1.8, 6.4, 1.9, C.hide); S.ball(0, -4, 3.4, 3.6, F.nut, { tex: u => Math.abs(u) < .12 ? [null, -.24] : null }); S.limb([[0, -7], [.4, -9], [0, -11]], .9, .8, C.moss, { v: .1 }); S.ball(-3.2, -12, 3.6, 1.8, C.moss, { rot: .5, v: .14 }); S.ball(3.4, -12.4, 3.6, 1.8, C.moss, { rot: -.5, v: .24 }); },
  shell(S) { S.ball(0, -5, 7, 6.4, C.coral, { tex: (u, w) => w > .55 ? 0 : [null, Math.sin(Math.atan2(w - .7, u) * 13) * .2 + .1] }); S.ball(0, -1.6, 2.6, 1.4, C.coral, { v: .1 }); },
  kelpcurl(S) { S.limb([[-3, -1], [-4, -6], [-1, -11], [4, -10], [4, -6], [1, -6]], 2.2, 1, C.moss, { v: .06 }); for (const [x, y] of [[-6, -5], [-4, -10], [2, -13]]) S.ball(x, y, 2, 1.3, C.moss, { v: .16 }); S.spot(-4, -5, [226, 240, 150]).spot(0, -11, [226, 240, 150], 2, 1); },
  snowmoss(S) { S.ball(-3, -4, 4, 3.6, RAMP.meadow); S.ball(3, -3.6, 4, 3.4, RAMP.meadow, { v: .05 }); S.ball(0, -7, 4.6, 3.8, RAMP.meadow, { v: .06 }); S.ball(0, -9.4, 3.8, 2, C.wool, { v: .1 }); S.ball(-4, -6, 2, 1.2, C.wool, { v: .1 }); S.spot(3, -11, [190, 170, 250]).spot(-3, -3, [250, 250, 255]); },
  icefruit(S) { S.ball(0, -5.6, 5.4, 5.6, C.ice, { tex: (u, w) => Math.abs(u) < .1 || Math.abs(u - .55) < .1 || Math.abs(u + .55) < .1 ? [null, -.14] : null, glow: 1 }); S.limb([[0, -10.6], [1, -13]], .9, .7, C.plate); S.ball(3.4, -12.4, 2.8, 1.4, C.moss, { rot: -.4, v: .2 }); S.spot(-3, -8, [255, 255, 255], 2, 2); },
  pricklepear(S) { S.ball(0, -5.6, 4.8, 5.8, ramp('5a1f4a 94305c cf4c6c f27c74 ffb48c'), { rot: .2 }); S.ball(.8, -11, 3, 1.3, C.moss, { v: .1 }); for (const [x, y] of [[-2, -8], [2, -7], [-1, -4], [3, -4]]) S.spot(x, y, [255, 240, 190]); S.spot(2, -13, [255, 170, 190], 2, 1); },
  sunroot(S) { S.limb([[0, -9], [0, -4], [1.4, 0]], 4, .7, C.beak, { tex: t => [null, Math.floor(t * 6) % 2 ? -.12 : .04] }); for (const [a, b] of [[-3, -14], [0, -15], [3.4, -13.6]]) S.limb([[0, -9], [a, b]], 1.2, .8, C.moss, { v: .12 }); S.spot(-2, -9, [255, 246, 200], 1, 2); },
  egg(S) { S.ball(0, -6.4, 5, 6.3, C.cream, { tex: (u, w, X, Y) => noise(X / 2, Y / 2 + 4) > .66 ? [C.seal, .1] : null }); S.spot(-3, -10, [255, 255, 255], 1, 2); },
  relic(S) { S.ball(0, -6.6, 6.2, 6.4, RAMP.stone, { tex: (u, w) => { const d = Math.hypot(u, w), a = Math.atan2(w, u); if (u > .3 && w < -.35 && u - w > 1.05) return 0; return Math.abs(d - .55) < .1 || d < .2 || d < .5 && Math.cos(a * 4) > .86 ? [ramp('3f9c94 7fe8cc d8fff0'), .1, 1] : null; } }); },
  feather(S) { S.limb([[-5, -1], [0, -7], [5, -13]], 1.8, 1.2, C.seal, { v: .1 }); S.ball(1, -8.6, 6, 2.8, C.seal, { rot: -.9, v: .06, tex: (u, w) => Math.abs(w) < .16 ? [C.white, .1] : u > .5 ? [C.coral, .1] : null }); S.limb([[-6, 0], [-3, -4]], .6, .6, C.cream); },
  // A folded letter with writing and a wax seal.
  note(S) { for (let x = -6; x <= 6; x += .5) for (let y = -13; y <= -1; y += .5) { if (x > 3 && y < -13 + (x - 2)) continue; S.spot(x, y, x > 5 || y > -2 ? [206, 168, 124] : [253, 238, 206]); } S.spot(3, -13, [216, 180, 138], 1, 3).spot(4, -11, [216, 180, 138], 2, 1); for (const [y, w] of [[-11, 6], [-8, 9], [-5, 4]]) for (let i = 0; i < w; i++) S.spot(-4 + i, y, [96, 62, 78]); S.spot(1, -5, [200, 52, 84], 4, 4).spot(2, -4, [246, 150, 150], 1, 1); },
  heart(S) { const o = { line: 0 }; S.limb([[-3, -9], [0, -2]], 3.7, .8, F.berry, o); S.limb([[3, -9], [0, -2]], 3.7, .8, F.berry, o); S.ball(0, -7.4, 3.2, 3.2, F.berry, { ...o, v: .08 }); S.ball(-3.2, -9.6, 3.9, 3.7, F.berry, { ...o, v: .1 }); S.ball(3.2, -9.6, 3.9, 3.7, F.berry, { ...o, v: .06 }); S.spot(-5, -12, [255, 246, 236], 2, 2); },
  // A small standing stone with a face: what you place on the land.
  totem(S) { S.ball(0, -1.2, 6.4, 1.8, RAMP.stone, { v: -.1 }); S.limb([[0, -2], [0, -11]], 4.4, 3.8, RAMP.stone, { v: .02 }); for (const d of [-1, 1]) S.limb([[d * 3, -11], [d * 6.4, -14]], 1.7, .9, RAMP.stone, { v: d < 0 ? .1 : -.06 }); for (const x of [-3, 1]) S.spot(x, -10, [255, 214, 104], 2, 2, 1); S.spot(-1, -7, [84, 78, 104], 2, 2).spot(-2, -4, [84, 210, 188], 4, 1, 1); },
  bag(S) { S.ball(0, -5, 6.4, 5.4, C.fur); S.ball(0, -9.6, 3.4, 1.8, C.fur, { v: .14 }); S.limb([[-3, -8.6], [0, -8], [3.4, -8.6]], .9, .9, C.beak, { v: .16 }); S.ball(0, -12, 3.8, 1.8, C.fur, { v: .04 }); S.spot(-1, -6, [255, 220, 130], 3, 3).spot(0, -5, [180, 90, 50]); },
  journal(S) { for (let y = -13; y < 0; y++) for (let x = -6; x <= 6; x++) { const page = y > -3 && x > -4; S.spot(x, y, page ? (y === -2 ? [253, 240, 210] : [214, 190, 150]) : x < -3 ? [78, 42, 62] : x === 6 || y === -13 ? [178, 92, 84] : [146, 62, 74]); } S.ball(1.4, -8, 2.8, 2.8, C.moss, { line: 0, v: .16 }); S.spot(1, -8, [255, 232, 140], 1, 1); S.spot(3, -1, [255, 206, 110], 2, 1); },
  spark(S) { for (let i = -6; i <= 6; i++) { const w = Math.max(0, 2.3 - Math.abs(i) * .42); for (let k = -w; k <= w; k++) { S.spot(k, -7 + i, [255, 226, 130], 1, 1, 1); S.spot(i, -7 + k, [255, 226, 130], 1, 1, 1); } } S.spot(-1, -8, [255, 255, 236], 3, 3, 1).spot(-5, -12, [255, 240, 180], 1, 1, 1).spot(4, -3, [255, 240, 180], 1, 1, 1); },
  pouch(S) { S.ball(0, -5, 5.6, 5, C.hide); S.ball(0, -10, 3, 1.6, C.hide, { v: .1 }); S.limb([[-3, -9], [3, -9]], .8, .8, C.cream); },
};
// Anything small that must be read at a glance, drawn on the same table as the creatures. draw(S): (0, 0) is the ground under its middle.
window.smallPaint = (w, h, foot, draw) => { const S = new Rig({ w, h, foot }); draw(S); S.finish(); S.p.small = { w, h, foot, draw }; return S.p; };
window.itemPaint = id => { const k = 'item' + id; if (kept[k]) return kept[k]; const S = new Rig({ w: 16, h: 16, foot: 15 }); (ITEMS[id] || ITEMS.pouch)(S); S.finish(); S.p.item = id; return kept[k] = S.p; };
window.drawItem = (S, id) => (ITEMS[id] || ITEMS.pouch)(S); // for the styles: the same item on another drawing table
window.itemIds = Object.keys(ITEMS);

// ---- what stands on the land for a friend to deal with, burrows, and the four stones you place: 32 by 26, feet at the bottom but one ----
const den = (S, r, light) => { S.ball(0, -7, 13, 9.6, r, { tex: (u, w) => w > .72 ? 0 : [null, (noise(u * 6 + 9, w * 6 + 9) - .5) * .4] }); S.ball(0, -5.6, 8.6, 7.4, HOLE, { line: 0, tex: (u, w) => w > .75 ? 0 : null }); if (light) S.ball(0, -5, 2.6, 2.6, C.ice, { glow: 1, v: .2, line: 0 }); };
const MARKS = {
  dig(S) { S.ball(0, -2.6, 13, 3.6, C.hide); S.ball(-5, -5, 6, 4.4, C.hide, { v: .06 }); S.ball(5, -4.4, 6, 3.8, C.hide, { v: .1 }); S.ball(0, -7, 5.4, 4, C.hide, { v: .14 }); for (const [x, y] of [[-8, -5], [3, -9], [8, -4], [-2, -4]]) S.ball(x, y, 1.6, 1.3, RAMP.stone, { v: .2 }); S.limb([[0, -10], [1, -13], [4, -15]], .9, .6, C.moss, { v: .1 }); S.ball(4, -15, 2.6, 1.3, C.moss, { rot: -.4, v: .2 }); },
  lantern(S) { den(S, RAMP.bark, 0); S.limb([[0, -14], [0, -11]], .7, .7, C.fur); S.ball(0, -7.6, 3.2, 3.6, C.hide, { tex: (u, w) => Math.abs(w) < .6 && Math.abs(u) < .7 ? [HOLE, 0] : null }); S.limb([[-2.6, -11], [2.6, -11]], .9, .9, C.fur, { v: .2 }); },
  burrow(S, hab) {
    // a low bank with its brow hanging over a crooked mouth; every line is drawn from points, so that nothing is round
    const L = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return 9; };
    const k = { forest: [C.hide, C.moss], coastal: [C.sand, RAMP.cliff], alpine: [C.slate, C.wool], mesa: [RAMP.red, RAMP.red] }[hab] || [C.hide, C.moss], [soil, turf] = k, mesa = hab === 'mesa', ice = hab === 'alpine';
    const top = mesa ? [[-15.5, 0], [-14.4, -8], [-11, -9], [-10, -15.4], [-2, -16.4], [-.8, -12.4], [6, -12.8], [7.4, -8.4], [12.6, -7.4], [15.5, 0]] : (ice ? [[-15.8, 0], [-14.6, -6], [-12, -8], [-9, -14], [-4, -16], [0, -13.6], [5, -13], [9, -8], [13, -6.6], [15.6, 0]] : [[-15.8, 0], [-14, -7], [-11.6, -13], [-7, -16], [-2, -15], [3, -11.6], [8, -10.6], [12, -6], [15.6, 0]]);
    const brow = [[-15.8, -1], [-13, -5], [-10.4, -6], [-7.4, -10.4], [-3, -9.4], [1, -7.4], [6, -7.6], [9.4, -4], [12.6, -4.2], [15.6, -.6]], roof = [[-10, 1], [-9.4, -4.4], [-7, -9.4], [-3, -8.6], [1, -6.8], [6, -6.8], [9.4, -3.4], [10.4, 1]], floor = x => -1.6 + (x + 8) * -.06;
    S.area(-16, -18, 16, 1, (x, y) => {
      const t = L(top, x), w = L(brow, x) + (noise(x * .9 + 5, 3) - .5) * 2.6, r = L(roof, x), n = noise(x / 1.7 + 20, y / 1.5 + 20) - .5; if (y < t || y > .2) return null;
      if (y < w && y < t + 7) return [turf, clamp(.78 - (y - t) * .075 + n * .34 - x * .008 - (w - y < 1.2 ? .22 : 0))]; // the brow
      if (y > r && y < floor(x) && x > -9.6 && x < 10.4) { const up = floor(x) - y; return up > 1.8 ? [HOLE, clamp(.75 - up * .16 - (x > 3 ? .1 : 0))] : [C.hide, clamp(.2 - up * .1 + n * .1)]; } // dark under the brow, a little light on the floor inside
      if (y >= floor(x) && x > -9.6 && x < 10) return [soil, .5 + n * .2]; return [soil, clamp(.52 - x * .012 + n * .34 - (y - w < 1.6 ? .2 : 0) + (mesa && Math.abs((y * .5 + x * .06 + 20) % 1 - .5) < .1 ? -.2 : 0))];
    });
    S.area(-13, -3, 9, 1, (x, y) => { const v = (y + 3) / 4, a = -6.6 - v * 5.4, b = 7.6 - v * 3; if (x < a + noise(y, 4) || x > b - noise(y, 9)) return null; return [soil, clamp(.46 + v * .32 + (noise(x / 2.4 + 3, y * 1.4) - .5) * .24 - (Math.abs(x - lerp(1, -4, v)) < 1.4 ? .1 : 0))]; }); // the way in, worn by feet
    if (hab === 'coastal') { S.limb([[-13.4, -9], [-6, -10.8], [4, -8.4], [14, -7.4]], 2.1, 1.3, C.plate, { v: .16 }); S.limb([[3, -9], [6.6, -14.4]], 1, .5, C.plate, { v: .2 }); S.limb([[9.8, -7], [10.6, -1]], 1.3, 1, C.plate, { v: .06 }); for (const [x, h] of [[-9, 5], [-7, 7], [-5.6, 4]]) S.limb([[x, -12], [x + 1.6, -12 - h]], .7, .4, C.moss, { v: .16 }); S.ball(-11, -1.4, 1.8, 1.2, C.coral, { v: .2 }); }
    else if (ice) { S.limb([[-14.4, -5.6], [-11, -8.4], [-7, -12.6], [-3, -12.6], [1, -10.6], [7, -10.4], [11, -6]], 1.9, 1.4, C.wool, { v: .16, line: 0 }); for (const [x, y, h] of [[-6, -10, 4.4], [-3, -9.4, 2.4], [5, -8, 3]]) S.limb([[x, y], [x, y + h]], 1, .4, C.ice, { v: .16 }); S.ball(-12, -1.4, 3.4, 1.7, C.wool); S.ball(12.4, -1, 2.8, 1.4, C.wool, { v: -.04 }); }
    else if (mesa) { S.limb([[-5, -13], [-3.4, -11], [-5, -9.4]], .6, .5, HOLE, { line: 0 }); S.limb([[6, -11], [8, -8], [7.4, -6.4]], .6, .5, HOLE, { line: 0 }); S.limb([[-12, -6], [-10.6, -3]], .6, .4, HOLE, { line: 0 }); S.ball(12, -1, 2.6, 1.6, RAMP.red, { v: .12 }); S.ball(-12.6, -.8, 1.8, 1.2, RAMP.red, { v: .04 }); }
    else { for (const p of [[[-6, -11], [-7, -7], [-10, -4], [-9.6, -1]], [[-1, -10], [.6, -7], [-.6, -4.6]], [[6, -9], [8.8, -5.6], [8.4, -3], [11, 0]]]) S.limb(p, 1.2, .5, RAMP.bark, { v: .2 }); for (const [x, h] of [[-11, 3], [-8.6, 4], [-1, 3], [5, 4], [7, 3]]) { const y = L(top, x); S.limb([[x, y + 1], [x + .8, y - h + 1]], .7, .4, C.moss, { v: .2 }); } S.spot(-12, -7, [255, 232, 140], 2, 1); S.ball(12, -1, 1.8, 1.3, RAMP.stone, { v: .1 }); }
  },
  dive(S) { const w = ramp('1f6f8c 3aa0b4 7fd8d8 d8fff6'); S.ball(0, -4.4, 14, 4.4, w, { tex: (u, v) => { const d = Math.hypot(u, v); return [null, Math.abs(d - .62) < .09 ? .4 : d < .3 ? -.3 : 0]; } }); for (const [x, y, r] of [[-4, -10, 2.4], [3, -14, 3], [6, -8, 1.7], [-1, -18, 1.7]]) { S.ball(x, y, r, r, w, { v: .24 }); S.spot(x - 1, y - 1, [255, 255, 255]); } },
  glide(S) { S.ball(0, -3, 11, 3.6, RAMP.cliff); for (const [y, d, L] of [[-10, 0, 12], [-15, 3, 10], [-20, -1, 8]]) S.limb([[d - L, y + 2], [d - 3, y - 1], [d + L - 3, y], [d + L - 1, y - 3], [d + L - 5, y - 3.4]], .8, 1.2, C.wool, { v: .12, line: 0 }); },
  ram(S) { for (const [x, h, w, v] of [[-8, 14, 4, -.06], [8, 15, 4.2, -.1], [0, 21, 5, .06]]) S.limb([[x, 0], [x * 1.05, -h * .55], [x * 1.16, -h]], w, .8, C.ice, { v, tex: (t, nx) => nx > .2 ? [null, -.2] : null }); S.limb([[-1, -15], [1.4, -11], [-1.6, -8], [1, -3]], .7, .7, C.velvet, { line: 0 }); },
  tunnel(S) { for (const [x, y, r, v] of [[-8, -5, 6, 0], [8, -4.6, 6, -.06], [0, -4.4, 5.4, .04], [-3.6, -12.4, 5.6, .06], [4.6, -12, 5, 0]]) S.ball(x, y, r, r * .86, C.slate, { v }); S.spot(-1, -8, HOLE[0], 3, 2); },
  warm(S) { S.ball(0, -2, 10, 2.4, C.slate); for (const [a, b] of [[-8, 5], [8, -5], [0, 0]]) S.limb([[a, -3], [b, -11]], 1.6, 1.3, RAMP.bark, { v: .1 }); S.ball(0, -15, 9, 4, C.wool, { v: .06, tex: (u, w) => w > .45 ? 0 : null }); S.ball(-5, -11.4, 1, 2, C.ice, { v: .2 }); S.ball(5, -11, 1, 2.4, C.ice, { v: .2 }); },
  flash(S) { S.limb([[0, 0], [0, -6]], 5.4, 2.6, RAMP.red); S.ball(0, -14, 9.6, 9.6, C.beak, { v: -.1 }); S.ball(0, -14, 7.2, 7.2, C.white, { line: 0, tex: (u, w) => Math.abs(u + w * .8 - .1) < .16 ? [C.seal, -.05] : [null, -.04] }); },
  totem: {
    forest(S) { S.ball(0, -1, 7, 1.8, RAMP.stone); S.limb([[0, -1], [0, -12]], 3.6, 3, RAMP.bark, { tex: t => Math.abs(t - .45) < .09 ? [C.beak, .1] : null }); for (let i = 0; i < 6; i++) S.ball(Math.sin(i * 1.047) * 4.6, -17 - Math.cos(i * 1.047) * 4.4, 2.9, 2.8, C.beak, { v: .14 }); S.ball(0, -17, 2.8, 2.7, F.cap, { v: .1, glow: 1 }); },
    coastal(S) { S.ball(0, -1.4, 6, 1.9, RAMP.cliff); S.limb([[0, -2], [0, -8]], 3, 2.4, RAMP.cliff); S.ball(0, -13, 11.4, 7.4, F.clam, { tex: (u, w) => w < -.12 ? 0 : [null, Math.sin(u * 13) * .16] }); S.ball(0, -13.6, 10.6, 2.6, F.mouth, { line: 0 }); for (const [x, r] of [[-5, F.berry], [0, C.moss], [5, C.beak]]) S.ball(x, -15, 2.7, 2.5, r, { v: .1 }); },
    alpine(S) { S.ball(0, -1, 8, 2, C.wool); S.ball(0, -10, 7, 10, C.slate, { v: .04 }); for (const x of [-3.2, 3.2]) S.limb([[x - 1.8, -12], [x, -11], [x + 1.8, -12]], .7, .7, C.wool, { v: .2, line: 0 }); S.limb([[-1.4, -7], [0, -6.4], [1.4, -7]], .6, .6, C.wool, { v: .2, line: 0 }); S.ball(0, -18.6, 5.6, 2, C.wool, { v: .12 }); },
    mesa(S) { S.ball(0, -1, 9, 2, RAMP.red, { v: -.1 }); S.ball(0, -9, 8.4, 9, RAMP.red, { v: .02 }); S.ball(0, -7, 5, 5.2, HOLE, { line: 0 }); S.ball(0, -5, 3.6, 3, C.ember, { glow: 1, v: .1, line: 0 }); S.ball(0, -8, 1.8, 3, C.ember, { glow: 1, v: .2, line: 0 }); S.ball(0, -18, 4, 2, RAMP.red, { v: .1 }); },
  },
};
const markOf = (id, hab) => id === 'totem' ? MARKS.totem[hab] : MARKS[id];
window.markPaint = (id, hab) => { const k = 'mark' + id + (hab || ''); if (kept[k]) return kept[k]; const draw = markOf(id, hab); if (!draw) return null; const S = new Rig({ w: 32, h: 26, foot: 24 }); draw(S, hab); S.finish(); S.p.item = 'mark:' + id + ':' + (hab || ''); return kept[k] = S.p; };
window.drawMark = (S, id, hab) => markOf(id, hab)(S, hab);
}

// ---- the rustling leaves: a pile as big as the soil mound, with someone under it. leafHeap(c, X, Y, t): X, Y is the ground under its middle ----
{
  const LEAF = [ramp('6a2418 a83c20 dc6428 f49a40 ffd07a'), ramp('74401a b46c1e e8a42c fccf54 fff0a4'), ramp('24482c 3c7a3c 68a848 a4d068 dcf09c'), ramp('5a2030 943044 cc5450 ee8a70 ffc4a0')];
  // one leaf with its rib and stalk: a is the way it points
  const leaf = (S, x, y, a, L, r, v = 0) => { const c = Math.cos(a), s = Math.sin(a); S.ball(x, y, L, L * .5, r, { rot: a, v: v + .06 }); S.limb([[x - c * L * 1.3, y - s * L * 1.3], [x + c * L * .7, y + s * L * .7]], .45, .35, r, { v: -.3, line: 0 }); };
  const pile = S => { for (let i = 0; i < 52; i++) { const k = i / 52, side = (hash(i, 3) * 2 - 1) * (1 - k * .35), up = 19 * (1 - side * side); leaf(S, side * 18, -3 - up * clamp(k * 1.15 - .2 * hash(i, 5)), side * .8 + (hash(i, 7) - .5) * 1.8, 3.6 + hash(i, 9) * 1.4, LEAF[(hash(i, 11) * 4) | 0], k * .22 - .08); } };
  let look = null, pics = null;
  const make = () => { look = Style.now; pics = [smallPaint(50, 36, 32, pile), ...LEAF.map((r, i) => smallPaint(16, 12, 8, S => leaf(S, 0, -2, [-.5, .4, -.2, .7][i], 5, r, .08)))].map(p => Style.picture(p, 'sprite')); };
  window.leafHeap = (c, X, Y, t) => {
    if (look !== Style.now) make();
    const soft = Style.now.smooth, k = t % 2.6, on = k < 1.3 ? Math.sin(k / 1.3 * 3.14) : 0, sx = Math.sin(t * 26) * on, round = soft ? v => v : Math.round, w = Style.w(pics[0]), h = Style.h(pics[0]);
    const swell = soft ? 1 + .1 * on + .02 * Math.sin(t * 2) : 1; // it breathes, and swells when it stirs
    c.save(); c.translate(X + round(sx * 1.4), Y + 1 - (soft ? 0 : round(on * 1.4))); if (soft) c.transform(1, 0, sx * -.05, swell, 0, 0); c.drawImage(pics[0], -w / 2, -32, w, h); c.restore();
    for (let i = 0; i < 6; i++) { // leaves thrown up each time, and two that never lie quite still
      const u = i < 4 ? k / 1.5 - i * .07 : 0, p = pics[1 + i % 4], a = (hash(i, 21) - .5) * 2, x = i < 4 ? a * (8 + 22 * u) : (i === 4 ? -12 : 13) + Math.sin(t * 3 + i) * 1.5, y = i < 4 ? -17 - Math.sin(clamp(u) * 3.14) * (13 + hash(i, 23) * 9) + clamp(u) * 9 : -13 + Math.sin(t * 5 + i * 2) * 1.2;
      if (i < 4 && (u <= 0 || u >= 1)) continue; const pw = Style.w(p), ph = Style.h(p);
      c.save(); c.translate(X + round(x), Y + round(y)); if (soft) c.rotate(i < 4 ? u * 5 * a : Math.sin(t * 4 + i) * .25); c.drawImage(p, -pw / 2, -ph / 2, pw, ph); c.restore();
    }
  };
}
