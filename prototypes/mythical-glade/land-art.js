// The builder also notes what each spot of a painting is, so that a style can shade it: p.part, one number per pixel.
// 0 nothing known; 230 a way, 231 the bank beside it; 1 to 100 a top to stand on, from its back to its front edge; 101 to 200 a face, by pixels below the lip; 250 open ground.
const note = (p, x, y, v) => { const m = p.part || (p.part = new Uint8Array(p.w * p.h)), i = Math.floor(x) - p.ox, j = Math.floor(y) - p.oy; if (i >= 0 && j >= 0 && i < p.w && j < p.h) { m[j * p.w + i] = v; if (p.wood) { p.wood[j * p.w + i] = 0; p.layer[j * p.w + i] = p.z; } } };
// Wood keeps a map of its own (p.wood) and every shape its turn (p.layer), so that standOut can tell what stands in front of what.
const turn = p => { if (!p.wood) { p.wood = new Uint8Array(p.w * p.h); p.layer = new Uint16Array(p.w * p.h); p.z = 0; } return ++p.z; };
const timber = (p, x, y) => { const i = Math.floor(x) - p.ox, j = Math.floor(y) - p.oy; if (i < 0 || j < 0 || i >= p.w || j >= p.h) return; const k = j * p.w + i; p.wood[k] = 1; p.timber = true; p.layer[k] = p.z; if (p.part) p.part[k] = 0; };
// The land builder: the tools that carve hillsides, hollows, trails and roots into one continuous mass.
// Each *-land-art.js file uses these to shape one habitat. Coordinates are world pixels.
const LAND_TOP = CONFIG.highest, CRUST = 508, LAND = { made: {} };
// Heavy tools work in steps (…Steps, with a yield after each few milliseconds), so that a habitat can be painted while
// another one is played: see World.buildMore. The plain name does all of it at once.
const atOnce = steps => { let r; do r = steps.next(); while (!r.done); return r.value; };

// A line through points, with its corners rounded off. Read it with line(x).
function via(pts, soft = 6) {
  const a = -80, n = W + 160, raw = new Float32Array(n), out = new Float32Array(n); let k = 0;
  for (let i = 0; i < n; i++) { const x = a + i; while (k < pts.length - 2 && pts[k + 1][0] <= x) k++; const [x0, y0] = pts[k], [x1, y1] = pts[Math.min(k + 1, pts.length - 1)]; raw[i] = x <= x0 ? y0 : x >= x1 ? y1 : lerp(y0, y1, (x - x0) / (x1 - x0)); }
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - soft); j <= Math.min(n - 1, i + soft); j++) { s += raw[j]; c++; } out[i] = s / c; }
  const f = x => out[clamp(Math.round(x) - a, 0, n - 1)]; f.x0 = pts[0][0]; f.x1 = pts[pts.length - 1][0]; return f;
}
const asLine = v => typeof v === 'number' ? () => v : Array.isArray(v) ? via(v) : v;
// A ramp seen through haze: things further back are paler and closer to one colour.
const hazed = (r, h, k) => { const c = hex(h); return r.map(q => q.map((v, i) => lerp(v, c[i], k))); };

// What the side of the land is made of. Each gives a shade 0..1 for a point; k = pixels below the lip.
const swell = (x, y, s, w) => { const u = x / w + noise(y / 80, s) * 1.5, a = noise(u - .16, s + y / 230), b = noise(u + .16, s + y / 230); return (b - a) * 1.5; }; // buttresses, lit from the left
const MAT = {
  bark: (x, y, s) => { const w = x + (noise(y / 26, s) - .5) * 9, f = Math.abs(noise(w / 5.5, y / 75 + s) - .5); return .5 + swell(x, y, s, 24) * .9 + (fbm(w * .5, y * .05) - .5) * .5 - (f < .045 ? .22 : 0); },
  earth: (x, y, s) => { const m = clamp((fbm(x / 46 + s, y / 34) - .36) * 5); return .47 + swell(x, y, s, 34) * .9 + (m ? cell(x / 19, y / 14, s) * .95 * m : 0) + (m < 1 ? (fbm(x / 9, y / 5) - .5) * .5 * (1 - m) : 0) + (noise(x / 50, y / 11 + s) - .5) * .28; },
  strata: (x, y, s) => { const t = y + (noise(x / 60, s) - .5) * 10 - x * .03; const b = noise(t / 7, 3), e = noise(t / 7 - .3, 3) - b; return .52 + swell(x, y, s, 34) * .5 + cell(x / 25 + Math.floor(t / 26) * .37, t / 9, 2) * .62 + (b - .5) * .3 + e * .5 + (noise(t / 1.7, 7) - .5) * .1 + (fbm(x / 5 + noise(y / 30, s) * 3, y / 60) - .5) * .24; },
  crag: (x, y, s) => .5 + swell(x, y, s, 40) * .7 + cell(x / 24 + noise(y / 30, 1), y / 28, s) * 1.15 + cell(x / 9, y / 11, s + 1) * .35,
  ice: (x, y, s) => .56 + swell(x, y, s, 22) * .7 + cell(x / 13, y / 40, s) * .8 + (noise(x / 3, y / 30) - .5) * .2,
  sand: (x, y, s) => .55 + swell(x, y, s, 46) * .5 + (noise(x / 26 + y / 9, y / 5) - .5) * .28,
};

// A stretch of land: a broad top to stand on, seen a little from above, and the face below it.
// f: points along the front edge. Gentle stretches become walkable, steep ones become cliff. d: how deep the top is.
// foot: where the face ends (a line or a number). under: the face curls back in below, like an overhang.
const terrace = (p, o) => atOnce(terraceSteps(p, o));
function* terraceSteps(p, o) {
  turn(p);
  const f = via(o.f, o.soft ?? 6), D = asLine(o.d ?? 28), foot = asLine(o.foot ?? CRUST + 3), s = o.seed ?? (o.f[0][1] * .37 + o.f[0][0] * .11 + 50), mat = MAT[o.mat || 'earth'], x0 = Math.max(p.ox, f.x0), x1 = Math.min(p.ox + p.w - 1, f.x1), drip = o.drip ?? 7;
  const dep = new Float32Array(W + 160), edge = new Float32Array(W + 160), rough = o.rough ?? 3;
  for (let x = x0; x <= x1; x++) {
    if (x % 8 === 0) yield;
    const sl = Math.abs(f(x + 5) - f(x - 5)) / 10, e = Math.min(1, Math.min(x - f.x0 + (f.x0 <= p.ox ? 99 : 0), f.x1 - x + (f.x1 >= p.ox + p.w - 1 ? 99 : 0)) / 16);
    const d = D(x) * Math.sqrt(Math.max(0, e)) * clamp(1.75 - sl * 1.1), y1 = f(x) + (fbm(x / 8, s) - .5) * (rough + sl * 2.5), y0 = y1 - d * (.94 + noise(x / 13, s + 3) * .12); dep[x + 80] = d; edge[x + 80] = y1;
    const end = o.under ? y1 + 4 + o.under * Math.pow(Math.max(0, Math.sin(Math.PI * clamp((x - x0) / (x1 - x0 + 1)))), .55) * (.55 + .75 * noise(x / 9, s + 4)) : foot(x);
    const cap = o.cap ? noise(x / 5, s + 11) * o.cap : 0, hang = noise(x / 2.7, s + 8) * noise(x / 17, s + 2) * 2.4 * drip, ragL = f.x0 > p.ox && x - f.x0 < 11, ragR = f.x1 < p.ox + p.w - 1 && f.x1 - x < 11;
    for (let y = Math.floor(y1); y <= end; y++) {
      if ((ragL || ragR) && y > y1 + 2 && (ragL && x - f.x0 < noise(y / 9, s) * 8 + noise(y / 3, s) * 3 || ragR && f.x1 - x < noise(y / 9, s + 5) * 8 + noise(y / 3, s) * 3)) continue; // ends that stop inside the picture are ragged
      const k = y - y1; let r = o.face, v = mat(x, y, s) + (o.lift || 0) - clamp(k / 190) * .2; if (o.calm) v = .46 + (v - .5) * o.calm;
      if (o.bands) { const b = o.bands(x, y); if (b) r = b; }
      if (k < 7) v -= .26 * (1 - k / 7); if (o.under) v -= k / (end - y1 + 1) * .28;
      if (o.patch && fbm(x / 13 + s, y / 8) > (o.patchAt ?? .66)) { r = o.patch; v += .1; }
      if (k < hang) { r = o.top; v = .5 - k * .025; } else if (k < cap) { r = o.top; v = .82 - k * .03; }
      p.put(x, y, r, v, .4); note(p, x, y, 101 + Math.min(99, k));
    }
    const behind = d > 3 && p.has(x, y0 - 3), tilt = clamp((f(x + 4) - f(x - 4)) / 8, -1, 1) * .13; // light comes from the left
    if (d > 1) for (let y = Math.floor(y0); y <= y1; y++) {
      const q = (y - y0) / d; let r = o.top, v = .6 - tilt + (fbm(x / 26, y / 7) - .5) * .62 + (fbm(x / 5, y / 2) - .5) * .14 + q * .06;
      if (behind && y - y0 < 8) v -= .3 * (1 - (y - y0) / 8);
      if (y > y1 - 1.6) v += .2;
      p.put(x, y, r, v, .6); note(p, x, y, o.quiet ? 0 : 1 + clamp(q) * 99);
    }
  }
  yield; if (o.grass) { const a = [], n = (x1 - x0) * o.grass; for (let i = 0; i < n; i++) { const x = rr(x0, x1) | 0, d = dep[x + 80]; if (d > 4) a.push([x, edge[x + 80] - d * R()]); } a.sort((q, w) => q[1] - w[1]); for (const [x, y] of a) { const m = fbm(x / 26, y / 7); p.blade(x, y, rr(2, 5), o.blade || o.top, .28 + (m - .5) * .8 + rr(-.06, .16), rr(-2, 2)); } }
  const T = { f, x0: f.x0, x1: f.x1, y: (x, q = .5) => f(x) - dep[clamp(Math.round(x) + 80, 0, W + 159)] * (1 - q) }; return T;
}
// Points along a terrace between two places, without the ends.
const along = (T, a, b, q = .5) => { const n = Math.max(1, Math.round(Math.abs(b - a) / 14)), out = []; for (let i = 1; i < n; i++) { const x = lerp(a, b, i / n); out.push([Math.round(x), Math.round(T.y(x, q))]); } return out; };
const at = (T, x, q = .5) => [Math.round(x), Math.round(T.y(x, q))];

// A room cut into the land, open to the view. roof and floor are lines that meet at both ends.
function hollow(p, o) {
  turn(p);
  const roof = via(o.roof, 4), floor = via(o.floor, 4), x0 = roof.x0, x1 = roof.x1, s = x0 * .3 + 7, d = o.d ?? 12, L = o.light, inside = (x, y) => y > roof(x) + (noise(x / 5, s) - .5) * 5 && y < floor(x);
  if (o.lit) { let a = 1e9, b = -1e9; for (let x = x0; x <= x1; x++) { a = Math.min(a, roof(x)); b = Math.max(b, floor(x)); } o.lit.rects.push([Math.max(0, x0), Math.floor(a) - 4, Math.min(W, x1 + 1), Math.ceil(b) + 4]); }
  for (let x = x0; x <= x1; x++) {
    const a = roof(x) + (noise(x / 5, s) - .5) * 5, b = floor(x) + (noise(x / 9, s + 2) - .5) * 2; if (b - a < 2) continue;
    const e = Math.min(x - x0, x1 - x), dd = Math.min(d, (b - a) * .6);
    for (let y = Math.floor(a); y <= b; y++) {
      note(p, x, y, b - y < dd ? 1 + 99 * (1 - (b - y) / dd) : 0);
      const g = L ? Math.max(0, 1 - Math.hypot((x - L[0]) * .8, y - L[1]) / L[2]) : 0, k = y - a, t = b - y;
      if (o.through && t > 2) { const th = o.through; if (k > th * .5 && x < x1 - th * (.6 + .4 * noise(y / 9, s))) { p.clear(x, y); continue; } p.put(x, y, o.wall, .3 + (fbm(x / 6, y / 9) - .5) * .4, .4); continue; }
      if (t < dd) { p.put(x, y, o.floorR || o.wall, (o.floorV ?? .5) + g * .42 + (fbm(x / 14, y / 4) - .5) * .45 - clamp(1 - (dd - t) / 5) * .22 - clamp(1 - e / 14) * .16 + (t < 1.5 ? .22 : 0), .6); if (o.lit && g > .35) o.lit.copy(p, x, y); continue; }
      let v = .16 + g * .72 + (MAT[o.mat || 'earth'](x * 1.3, y * 1.3, s + 5) - .5) * (.42 + g * .35) + (t < 26 ? .06 : 0);
      v -= clamp(1 - k / 12) * .22 + clamp(1 - e / 9) * .14; p.put(x, y, o.wall, v, .6); if (o.lit && v > .42) o.lit.copy(p, x, y);
    }
    for (let i = 1; i < 3; i++) if (o.rim) { p.put(x, a - i, o.rim, .72 - i * .13 + (x < (x0 + x1) / 2 ? -.12 : .12), .3); p.put(x, b + i, o.rim, 1 - i * .2, .3); }
  }
  return { x0, x1, inside, y: (x, q = .5) => floor(x) - Math.min(d, (floor(x) - roof(x)) * .6) * (1 - q) };
}

// A trail worn, carved or grown across a face: a bright tread with a lip under it and shade above.
function trail(p, pts, o) {
  const [a, b] = [pts[0], pts[pts.length - 1]], rev = a[0] > b[0], g = via(rev ? [...pts].reverse() : pts, 9), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), w = (o.w ?? 8) * 1.15, h = o.h ?? 6, s = x0 + a[1], mat = MAT[o.mat || 'earth'];
  const f = x => g(x) + (noise(x / 34, s) - .5) * 7 * Math.min(1, Math.min(x - x0, x1 - x) / 18);
  for (let x = x0; x <= x1; x++) {
    const e = Math.sqrt(clamp(Math.min(x - x0, x1 - x) / 9 + .1)), y = f(x), t = w * e * .52, sl = clamp((f(x + 3) - f(x - 3)) / 6, -1, 1);
    for (let k = 1; k < 9; k++) p.dim(x, y - t - k, 1 - .34 * (1 - k / 9));
    const L = (h + 9 + 9 * noise(x / 24, s + 3)) * e; for (let k = 1; k < L; k++) { const q = k / L; note(p, x, y + t + k + .6, 101 + k); p.put(x, y + t + k + .6, o.face, .62 - sl * .1 + (mat(x, y + t + k, s) - .5) * .7 - q * .36 - (k < 3 ? .14 : 0), .35); }
    for (let k = -t; k <= t; k++) { let v = .62 - sl * .1 + (fbm(x / 7, k / 2 + s) - .5) * .5 + k / w * .12; if (o.steps && (x + (k * .4 | 0)) % o.steps < 1.2) v -= .2; p.put(x, y + k, o.top, v, .4); note(p, x, y + k, 72 + 28 * (k + t) / (2 * t + .1)); }
    p.put(x, y + t + .6, o.top, 1, .1);
    if (o.grass && R() < o.grass) p.blade(x, y - t + 1, rr(2, 5), o.blade || o.top, rr(.3, .6), rr(-2, 2));
    if (hash(x, s | 0) < .05) p.rock(x, y + t + 1, rr(4, 8), rr(3, 5), o.face);
  }
  const out = []; const n = Math.max(2, Math.round((x1 - x0) / 12)); for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n); out.push([Math.round(x), Math.round(f(x) + 1)]); }
  return out;
}

// A round limb, root or arch through points. Its upper side can carry moss. Returns the line along its top.
function tube(p, pts, w0, w1, rmp, o = {}) {
  if (!o.over) turn(p); const P = i => pts[clamp(i, 0, pts.length - 1)], line = [], s = pts[0][0] * .7 + pts[0][1] + 40; let len = 0, last = null; const all = [];
  for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.6 | 0; for (let j = 0; j < n; j++) { const t = j / n, g = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); all.push([g(0), g(1)]); } }
  all.push(P(pts.length - 1));
  for (let i = 0; i < all.length; i++) {
    const [x, y] = all[i], n = all[Math.min(i + 3, all.length - 1)], m = all[Math.max(0, i - 3)], q = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1; let nx = -(n[1] - m[1]) / q, ny = (n[0] - m[0]) / q; if (ny < 0 || ny < .02 && nx > 0) { nx = -nx; ny = -ny; }
    if (last) len += Math.hypot(x - last[0], y - last[1]); last = [x, y]; const t = i / all.length, w = lerp(w0, w1, Math.pow(t, o.pow || 1)) * (.9 + .22 * noise(len / 13, s)) * (o.tip ? Math.sqrt(clamp(.12 + i / o.tip / 1.6)) : 1) * (o.tail ? Math.sqrt(clamp(.12 + (all.length - i) / o.tail / 1.6)) : 1);
    for (let k = -w; k <= w; k += .6) {
      const u = k / w, X = x + nx * k, Y = y + ny * k; let v = .6 - u * .42 * Math.max(.35, ny) - nx * u * .3 + (fbm(len * .09 + s, u * w * .42 + 60) - .5) * .55 - (u > .8 ? .1 : 0), r = rmp;
      if (o.moss && ny > .3 && u < -.45 + (fbm(len / 9, s + 5) - .5) * 1.5) { r = o.moss; v = .62 - (u + 1) * .24 + (hash(X | 0, Y | 0) - .5) * .2; }
      if (!o.over || p.has(X, Y)) { p.put(X, Y, r, v, .35); if (!o.over) timber(p, X, Y); }
    }
    if (o.moss && ny > .5 && R() < .12) p.blade(x - nx * w, y - ny * w + 1, rr(2, 4), o.moss, rr(.35, .6), rr(-2, 2));
    if (o.shade && ny > .3) for (let k = 1; k < o.shade; k++) p.dim(x + nx * (w + k), y + ny * (w + k), .955);
    line.push([Math.round(x - nx * w * .75), Math.round(y - ny * w * .75)]);
  }
  return line;
}
// Thins a long line to a point every few pixels, and cuts it between two x positions if asked.
const thin = (l, n = 16) => l.filter((_, i) => i && i < l.length - 1 && i % n === 0);
const cut = (l, a, b, n = 14) => { const near = x => l.reduce((m, q, i) => Math.abs(q[0] - x) < Math.abs(l[m][0] - x) ? i : m, 0), i = near(a), j = near(b), s = i < j ? l.slice(i, j) : l.slice(j, i).reverse(); return thin(s, n); };

// Hanging vines, roots or moss from a line down.
function vines(p, x0, x1, y, n, len, rmp, v = .5) { const Y = asLine(y); for (let i = 0; i < n; i++) { const x = rr(x0, x1), L = len * rr(.3, 1.1), q = rr(0, 9), y0 = Y(x); for (let j = 0; j < L; j++) { const X = x + Math.sin(j / 9 + q) * 1.6; p.put(X, y0 + j, rmp, v - j / L * .15, .3); if ((j + q | 0) % 4 < 2) p.put(X + ((j >> 2) % 2 ? 1 : -1), y0 + j, rmp, v + .22 - j / L * .15, .3); } } }
// Still water lying in the land.
function pool(p, cx, cy, rx, ry, rmp, bank) { for (let y = cy - ry - 3; y <= cy + ry + 3; y++) for (let x = cx - rx - 4; x <= cx + rx + 4; x++) { const q = Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise(x / 9, y / 4) - .5) * .16; if (q < 1) p.put(x, y, rmp, .34 + (1 - q) * .28 + (noise(x / 14, y / 2.4) - .5) * .5 + (q > .9 && y > cy ? .2 : 0), .6), note(p, x, y, 0); else if (q < 1.12 && bank) p.put(x, y, bank, y < cy ? .3 : .85, .3); } }

// ---- things that move. They have no painting of their own: live() draws them each frame. ----
const alive = (x, y, w, h, live, o = {}) => ({ ...thing(x, y - 6, 1, 1, () => {}), w, h, live, tap: null, noShade: true, ...o });
// Falling water, from a painted strip that scrolls. pts: a line for the middle of the fall. w: half width at the top and foot.
const FALLS = {};
function fallStrip(r) { return FALLS[r] || (FALLS[r] = (() => { const p = new Paint(64, 128), c = ramp(r); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const t = y / 128, n = lerp(noise(x * .55 + 50, y / 13), noise(x * .55 + 50, (y - 128) / 13), t), v = (n - .28) * 1.75; if (v > .12) p.put(x, y, c, v, .25); } return p.canvas(); })()); }
const waterfall = (x, y0, y1, w0, w1, o = {}) => { const r = o.ramp || '4a8fc0 86c4e8 c4e8f6 ffffff', sp = o.speed || 80; let c; return alive(x + (o.lean || 0) / 2, y1 + 6, Math.max(w0, w1) * 2 + 40 + Math.abs(o.lean || 0) * 2, y1 - y0 + 20, (a, q, t, gx, oy) => {
  c = c || fallStrip(r); const H0 = y1 - y0; if (Style.now.fall) Style.now.fall(a, x + gx, y0 + oy, y1 + oy, w0, w1, o.lean || 0, t, sp); else for (let j = 0; j < H0; j += 2) { const Y = y0 + j + oy; if (Y < -2) continue; if (Y > a.canvas.height) break; const k = j / H0, w = lerp(w0, w1, k * k), src = (((j * .8 - t * sp) % 126) + 126) % 126 | 0; a.drawImage(c, 32 - w, src, w * 2, 2, Math.round(x + (o.lean || 0) * Math.sqrt(k) - w + gx), Y, Math.round(w * 2), 2); }
  if (o.foam !== 0) for (let i = 0; i < 14; i++) { const k = (t * 1.3 + hash(i, 3)) % 1, s = (hash(i, 4) - .5) * 2; a.fillStyle = `rgba(240,252,255,${.8 * (1 - k)})`; a.fillRect(x + (o.lean || 0) + s * (w1 + k * 9) + gx | 0, y1 + oy - Math.sin(k * 3.1) * 7 * hash(i, 5) | 0, 2, 1); } }, { z: o.z ?? y0 - 400 }); };
const steam = (x, y, w, h, o = {}) => alive(x, y, w * 2 + 30, h + 10, (a, q, t, gx, oy) => { for (let i = 0; i < 12; i++) { const k = (t * (.07 + hash(i, 1) * .05) + hash(i, 2)) % 1, r = 3 + k * 8 | 0, X = x + (hash(i, 3) - .5) * w * 2 + Math.sin(t * .7 + i + k * 4) * 6 + gx, Y = y - k * h + oy; a.fillStyle = `rgba(${o.c || '240,248,255'},${(o.a || .2) * Math.sin(k * 3.14)})`; a.fillRect(X - r | 0, Y - r / 2 | 0, r * 2, r); a.fillRect(X - r / 2 | 0, Y - r | 0, r, r * 2); } }, { z: o.z ?? y });
const twinkle = (cx, cy, rx, ry, o = {}) => alive(cx, cy + ry, rx * 2, ry * 2, (a, q, t, gx, oy) => { for (let i = 0; i < (o.n || 14); i++) { const an = hash(i, 1) * 6.28, d = Math.sqrt(hash(i, 2)) * .8, tw = Math.sin(t * (1 + hash(i, 4)) + i * 2); if (tw > 0) { a.fillStyle = `rgba(230,255,250,${tw * .7})`; a.fillRect(cx + Math.cos(an) * rx * d + gx | 0, cy + Math.sin(an) * ry * d + oy | 0, 2 + hash(i, 3) * 5 | 0, 1); } } }, { z: cy - ry - 300 });
// A small lamp or a glow in a room: only its light, nothing to draw.
const lamp = (x, y, r, col, o = {}) => ({ ...alive(x, y, 1, 1, () => {}), halo: [0, 0, r, col], ...o });
// Everything in the land that shines after dark, as one picture laid over it. Pixels that were painted over later do not shine.
function litPaint(p) { const l = new Paint(p.w, p.h, p.ox, p.oy); l.rects = []; return l; }
function shineLayer(p, lit) { for (let i = 0; i < lit.d.length; i += 4) if (lit.d[i + 3] && (lit.d[i] !== p.d[i] || lit.d[i + 1] !== p.d[i + 1] || lit.d[i + 2] !== p.d[i + 2])) lit.d[i + 3] = 0;
  return lit.rects.map(([x0, y0, x1, y1]) => { const w = x1 - x0, h = y1 - y0, g = new Paint(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, b = ((y + y0 - lit.oy) * lit.w + x + x0 - lit.ox) * 4; for (let k = 0; k < 4; k++) g.d[a + k] = lit.d[b + k]; } return alive(x0 + w / 2, y1, w, h, () => {}, { glowPaint: g, z: -2000, ph: x0 }); }); }
// Small ledges that break up a tall face. list: [x, y, half width]
const nooks = (p, list, o) => { for (const [x, y, w, d] of list) terrace(p, { f: [[x - w, y + 3], [x - w * .2, y], [x + w, y + 4]], d: d || 13, under: w * .8 + 6, rough: 2, quiet: 1, ...o }); };
// A crystal shard growing from a point in any direction.
function shard(p, x, y, a, L, w, rmp, o = {}) { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < L; i += .6) { const t = i / L, hw = t > .7 ? w * (1 - t) / .3 : w * (.75 + t * .35); for (let k = -hw; k <= hw; k += .6) { const u = k / w * (c < 0 ? 1 : -1); const X = x + c * i - s * k, Y = y + s * i + c * k; p.put(X, Y, rmp, (u < -.25 ? .8 : u < .3 ? .98 - t * .2 : .36) - (1 - t) * .24 + (t > .7 ? .1 : 0), .25); if (o.lit) o.lit.copy(p, X, Y); } } }
// A short worn way of flat stones to a door. pts: from the door outwards; each stone is a little bigger than the one before.
function doorstep(p, pts, worn, stone, o = {}) {
  const line = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 24; k++) line.push([lerp(pts[i][0], pts[i + 1][0], k / 24), lerp(pts[i][1], pts[i + 1][1], k / 24)]);
  if (!o.plain) line.forEach(([x, y], i) => { const w = lerp(o.w || 11, (o.w || 11) + 5, i / line.length); for (let b = -6; b <= 6; b++) for (let a = -w; a <= w; a++) { const d = Math.hypot(a / w, b / 6) + (noise((x + a) / 5, (y + b) / 4) - .5) * .5; if (d < .9) p.put(x + a, y + b, worn, .74 - d * .16 + (noise((x + a) / 7, (y + b) / 3) - .5) * .3, .4); } });
  let at = 0, side = 1; for (let i = 0; i < line.length; i++) { const l = i ? Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) : 0; at -= l; if (at > 0) continue; const t = i / line.length, rx = lerp(o.r || 9, (o.r || 9) + 2, t), ry = rx * .4, x = line[i][0] + (i ? side * 2.5 : 0), y = line[i][1]; side = -side; at = ry * 2 + 5;
    for (let b = -ry; b <= ry + 3; b++) for (let a = -rx; a <= rx; a++) { const u = a / rx, e = Math.sqrt(Math.max(0, 1 - u * u)) * ry * (.9 + noise((x + a) / 4, y) * .25); if (b < -e || b > e + 2.6) continue; p.put(x + a, y + b, stone, b > e ? .26 : .84 - u * .12 - (b + ry) / ry * .06 + (noise((x + a) / 3, (y + b) / 2) - .5) * .2, .3); note(p, x + a, y + b, 231); } }
}

// Wood against what is behind it: a clean dark line round every trunk, root and bough, and the soft shadow it throws.
// Call it when the land is finished and before the ways are painted.
const standOut = p => atOnce(standOutSteps(p));
function* standOutSteps(p) {
  if (!p.timber) return; const { w, h, wood, layer, part } = p, k = new Float32Array(w * h).fill(1);
  const over = (i, j, l) => i >= 0 && j >= 0 && i < w && j < h && wood[j * w + i] && layer[j * w + i] > l;
  const gw = (w >> 4) + 3, near = new Uint8Array(gw * ((h >> 4) + 3)); // squares of 16 pixels with wood in or beside them: only there is anything to do
  for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n++) if (wood[n]) { const g = ((j >> 4) + 1) * gw + (i >> 4) + 1; if (near[g] < 2) { near[g] = 2; for (const e of [-gw - 1, -gw, 1 - gw, -1, 1, gw - 1, gw, gw + 1]) near[g + e] = near[g + e] || 1; } }
  yield;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!i && j % 16 === 0) yield;
    if (!near[((j >> 4) + 1) * gw + (i >> 4) + 1]) { i |= 15; continue; }
    const n = j * w + i; if (!p.d[n * 4 + 3]) continue; const l = layer[n], top = part && part[n] && (part[n] < 101 || part[n] === 250);
    if (over(i - 1, j, l) || over(i + 1, j, l) || over(i, j - 1, l) || over(i, j + 1, l)) { k[n] = top ? .6 : .34; continue; }
    let v = 1; for (let d = 2; d < 11; d++) if (over(i - (d * .6 | 0), j - d, l) || over(i - d, j, l) || d < 7 && over(i + d, j, l)) { v = lerp(.52, 1, (d - 2) / 9); break; }
    k[n] = top ? (1 + v) / 2 : v;
  }
  yield; for (let n = 0; n < k.length; n++) if (k[n] < 1) { p.d[n * 4] *= k[n]; p.d[n * 4 + 1] *= k[n]; p.d[n * 4 + 2] *= lerp(k[n], 1, .12); }
}

// Quiet, darker rock behind something that would melt into it: [x, y, half width, half height, how strong]. Before the ways.
function calm(p, list) {
  const { w, h, d, part, wood } = p;
  for (const [X, Y, rx, ry, k] of list) {
    const x0 = Math.max(0, X - rx - p.ox | 0), x1 = Math.min(w - 1, X + rx - p.ox), y0 = Math.max(0, Y - ry - p.oy | 0), y1 = Math.min(h - 1, Y + ry - p.oy), m = [0, 0, 0]; let c = 0;
    const rock = n => d[n * 4 + 3] && !(wood && wood[n]) && part && part[n] > 100 && part[n] < 201;
    for (let j = y0; j <= y1; j += 3) for (let i = x0; i <= x1; i += 3) { const n = j * w + i; if (rock(n)) { for (let q = 0; q < 3; q++) m[q] += d[n * 4 + q]; c++; } }
    if (c) for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const n = j * w + i; if (!rock(n)) continue; const t = k * (1 - smooth(.55, 1, Math.hypot((i + p.ox - X) / rx, (j + p.oy - Y) / ry) + (BAYER[(j & 3) * 4 + (i & 3)]) * .12)); for (let q = 0; q < 3; q++) d[n * 4 + q] = lerp(d[n * 4 + q], m[q] / c, t * .6) * (1 - t * (q < 2 ? .5 : .38)); }
  }
}

// A line of points with its corners rounded: even steps, then a soft average along the way. Both ends stay where they are.
function glide(pts, step = 7, soft = 11) {
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = at[at.length - 1]; if (L < 12) return pts; const on = s => { let i = 1; while (i < at.length - 1 && at[i] < s) i++; const t = clamp((s - at[i - 1]) / (at[i] - at[i - 1] || 1)); return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]; };
  const n = Math.max(2, Math.round(L / step)), out = [];
  for (let i = 0; i <= n; i++) { const s = L * i / n, r = Math.min(soft * 1.8, s, L - s); let x = 0, y = 0, c = 0; for (let k = -6; k <= 6; k++) { const q = Math.exp(-k * k / 14), a = on(s + r * k / 6); x += a[0] * q; y += a[1] * q; c += q; } out.push([Math.round(x / c * 10) / 10, Math.round(y / c * 10) / 10]); }
  return out;
}

// The ways of a habitat: rounds the walking lines and works one continuous path into the ground under them. All lines go into
// one field, so ways that meet flow into each other, and a sharp meeting gets a small trodden place. What a way looks like
// follows from what it crosses: a worn track on open ground, a ledge with a shaded front on rock, only light on bark.
// o: tread (ramp of the bare soil), edge: how dark its sides are (on snow), w: half the width of a level way, seen from the side it is SQUASH as deep.
// Ways of a special kind (climb, lift) keep their line and get no path, and neither do water, air or plants.
const SQUASH = .62;
const roundWays = (nodes, links) => { for (const l of links) if (!l[2] && l[3] && l[3].pts && nodes[l[0]] && nodes[l[1]]) l[3].pts = glide([nodes[l[0]], ...l[3].pts, nodes[l[1]]]).slice(1, -1); };
function wayLines(nodes, links) {
  const ends = {}, lines = links.map(l => { const pts = [nodes[l[0]], ...l[3].pts, nodes[l[1]]]; for (const [id, q] of [[l[0], pts], [l[1], [...pts].reverse()]]) (ends[id] = ends[id] || []).push(q); return { pts, l }; });
  for (const k of lines) { k.a = ends[k.l[0]].length < 2; k.b = ends[k.l[1]].length < 2; }
  for (const id in ends) { // the direction of every way that leaves this place
    const [x, y] = nodes[id], dir = ends[id].map(q => { const t = q.find(a => Math.hypot(a[0] - x, a[1] - y) > 16) || q[q.length - 1], l = Math.hypot(t[0] - x, t[1] - y) || 1; return [(t[0] - x) / l, (t[1] - y) / l]; });
    dir.forEach((a, i) => dir.slice(i + 1).forEach(b => { const c = a[0] * b[0] + a[1] * b[1]; if (c < .2) return; const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1, s = 9 + c * 9; lines.push({ pts: [[x, y], [x + (a[0] + b[0]) / l * s, y + (a[1] + b[1]) / l * s]], wide: 1.3 }); }));
  }
  return lines;
}
function* layWaysSteps(p, nodes, links, deep, o) {
  roundWays(nodes, links);
  const paint = (q, under) => wayPaintSteps(q, wayLines(nodes, links.filter(l => !l[2] && !l[3].bare && (under || nodes[l[0]][1] < CRUST + 20 || nodes[l[1]][1] < CRUST + 20))), { ...o, ...(under && o.deep) });
  yield* paint(p); const build = deep.build; deep.build = function* (q, roof) { yield* build(q, roof); yield* standOutSteps(q); yield* paint(q, true); };
}
// The ways that a ruin, an event or a secret adds later: rounded like the others, and painted when they come, as part of the
// ground they bring. What they cross is copied from the land as it is, and
// a picture the event lays on the ground (marked 255 here: rings, a crater) is left alone. Ways in the depths are only rounded.
function laterWays(p, nodes, parts, o) {
  const all = Object.assign({}, nodes, ...parts.map(a => a && a.nodes));
  for (const a of parts) {
    if (!a || !a.links) continue; roundWays(all, a.links);
    const links = a.links.filter(l => !l[2] && l[3] && !l[3].bare && all[l[0]] && all[l[1]] && all[l[0]][1] < CRUST - 10 && all[l[1]][1] < CRUST - 10); if (!links.length || !a.overlay || a.overlay.deep) continue;
    const v = a.overlay, draw = v.paint;
    v.paint = () => {
      const q = draw(), lines = wayLines(all, links), xs = lines.flatMap(l => l.pts.map(b => b[0])), ys = lines.flatMap(l => l.pts.map(b => b[1])), x0 = Math.max(0, Math.min(q.ox, ...xs) - 16 | 0), y0 = Math.min(q.oy, ...ys) - 16 | 0, x1 = Math.min(p.w, Math.max(q.ox + q.w, ...xs) + 16), y1 = Math.min(CRUST - 4, Math.max(q.oy + q.h, ...ys) + 20);
      const g = new Paint(x1 - x0, Math.max(y1, q.oy + q.h) - y0, x0, y0); g.part = new Uint8Array(g.w * g.h); g.wood = new Uint8Array(g.w * g.h);
      const own = new Uint8Array(g.w * g.h);
      for (let j = 0, n = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, n++) { const X = i + x0, Y = j + y0, a = q.has(X, Y), s = a ? q : p; if (!a && !p.has(X, Y)) continue; const m = (Y - s.oy) * s.w + X - s.ox; own[n] = a ? 1 : 0; for (let c = 0; c < 4; c++) g.d[n * 4 + c] = s.d[m * 4 + c]; g.part[n] = s.part ? s.part[m] : a ? 255 : 0; if (s.wood) g.wood[n] = s.wood[m]; }
      const was = g.q.slice(); wayPaint(g, lines, o); for (let n = 0; n < was.length; n++) if (!own[n] && g.q[n] === was[n]) g.q[n] = 0;
      g.part.forEach((k, n) => { if (k === 255) g.part[n] = 0; });
      v.x = x0; v.y = y0; v.w = g.w; v.h = g.h; return g;
    };
  }
}
const wayPaint = (p, lines, o) => atOnce(wayPaintSteps(p, lines, o));
function* wayPaintSteps(p, lines, o) {
  const { w, h, ox, oy } = p, N = w * h, F = new Float32Array(N).fill(-9), S = new Float32Array(N), I = new Uint16Array(N), G = new Float32Array(N), Q = [], W0 = o.w || 7.5, part = p.part, wd = p.wood, spots = [null];
  const idx = (x, y) => { const i = Math.floor(x) - ox, j = Math.floor(y) - oy; return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i; };
  const face = n => n < 0 || !part || part[n] > 100 && part[n] < 201 || !part[n] ? 1 : 0;
  for (const { pts, a, b, wide } of lines) {
    yield;
    const seen = []; let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const list = [];
    let s = 0; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.hypot(x1 - x0, y1 - y0) || 1; for (let t = 0; t < l; t += 2) list.push({ x: lerp(x0, x1, t / l), y: lerp(y0, y1, t / l), s: s + t, dx: (x1 - x0) / l, dy: (y1 - y0) / l }); s += l; }
    // what lies on both sides of the way: rock or open ground, and its colour, averaged along the way
    for (const q of list) { const c = q.c = [0, 0, 0, 0]; q.f = 0; for (const e of [-15, -11, 11, 15]) { const n = idx(q.x - q.dy * e, q.y + q.dx * e * .85); q.f += face(n) / 4; if (n >= 0 && p.d[n * 4 + 3] && !(wd && wd[n])) { for (let k = 0; k < 3; k++) c[k] += p.d[n * 4 + k]; c[3]++; } } }
    list.forEach((q, i) => { const c = [0, 0, 0, 0]; let f = 0, m = 0, st = 0; for (let k = -12; k <= 12; k++) { const r = list[i + k]; if (!r) continue; for (let j = 0; j < 4; j++) c[j] += r.c[j]; f += r.f; st += Math.abs(r.dy); m++; }
      const g = c[3] ? c.slice(0, 3).map(v => v / c[3]) : o.tread[1]; q.rock = smooth(.4, .75, f / m); q.steep = st / m; q.green = smooth(1.02, 1.16, g[1] / (Math.max(g[0], g[2]) + 1)); q.mean = g; q.at = spots.length; spots.push(q); });
    for (const { x: X, y: Y, s, at, rock } of list) {
      const e = Math.min(a ? s : 99, b ? L - s : 99), n0 = idx(X, Y), far = oy > 300 ? 1 : lerp(.74, 1.16, smooth(-300, 470, Y)), hw = W0 * far * (wide || .92 + noise(s / 38, L) * .18) * (1 - rock * .14) * (.35 + .65 * smooth(0, 26, e)), R0 = hw * 1.85;
      for (let j = Math.max(0, Math.floor(Y - R0 * SQUASH) - oy); j <= Math.min(h - 1, Y + R0 * SQUASH - oy); j++) for (let i = Math.max(0, Math.floor(X - R0) - ox); i <= Math.min(w - 1, X + R0 - ox); i++) {
        const dx = i + ox + .5 - X, dy = (j + oy + .5 - Y) / SQUASH, v = 1 - Math.sqrt(dx * dx + dy * dy) / hw, n = j * w + i; if (v < -.8) continue;
        if (!G[n]) { G[n] = -9; seen.push(n); } if (v > G[n]) { G[n] = v; if (v > F[n]) { S[n] = (dy * .9 + dx * .45) / hw; I[n] = at; } } }
    }
    for (const n of seen) { const g = G[n], f = F[n]; G[n] = 0; if (f < -8) { F[n] = g; Q.push(n); } else { const k = Math.max(.4 - Math.abs(f - g), 0) / .4; F[n] = Math.max(f, g) + k * k * .1; } }
  }
  const ok = n => p.d[n * 4 + 3] && !(part && part[n] === 255) && (part && part[n] || wd && wd[n]), mid = o.tread, edge = o.edge || 0, along = p.along = p.along || new Uint8Array(N), tufts = [], lip = [], green = n => p.d[n * 4 + 1] > p.d[n * 4] * 1.04;
  // each spot's own colour of worn ground: the soil of the habitat, more or less mixed with what lies there
  for (const q of spots) if (q) { const soil = [0, 1, 2].map(k => lerp(mid[1][k], mid[2][k], .35)), rub = q.mean.map((v, k) => lerp(v, mid[2][k], o.rub || .55) * (o.lift || 1.17)), worn = q.mean.map((v, k) => v * (o.worn || [.8, .76, .74])[k]); q.tone = [0, 1, 2].map(k => lerp(lerp(worn[k], soil[k], q.green), rub[k], q.rock)); }
  const put = (n, c, v, x, y) => { const t = Math.round((v + (BAYER[(y & 3) * 4 + (x & 3)]) * .07) * 14) / 14; for (let k = 0; k < 3; k++) p.d[n * 4 + k] = c[k] * t; };
  let turns = 0; yield;
  for (const n of Q) { if (++turns % 1500 === 0) yield; if (!ok(n)) continue; const i = n % w, j = n / w | 0, x = i + ox, y = j + oy, q = spots[I[n]], low = S[n] > 0, soft = 1 - q.rock;
    if (wd && wd[n] && !(part && part[n])) { const k = smooth(-.1, .75, F[n]); if (k > 0) { const m = 1 + (green(n) ? .16 : .42) * k; p.d[n * 4] = p.d[n * 4] * m + 12 * k; p.d[n * 4 + 1] = p.d[n * 4 + 1] * m + 8 * k; p.d[n * 4 + 2] *= 1 + .3 * k; } continue; } // bark: the light on its upper side
    const v = F[n] += (noise(x / 4.5, y / 3) - .5) * (.26 + .14 * soft) + (q.rock > .5 && q.steep > .76 ? (hash(Math.floor(y / 13), 7) - .5) * .3 : 0); // open ground frays at the edge
    if (v <= 0) { if (q.rock > .4 && !low) { const k = smooth(-.7, 0, v) * .3 * q.rock; for (let c = 0; c < 3; c++) p.d[n * 4 + c] *= 1 - k; } // the rock behind a ledge
      else if (v > -.3 && q.green > .4 && soft > .4 && hash(x, y) < .2) tufts.push([x, y, low, [p.d[n * 4], p.d[n * 4 + 1], p.d[n * 4 + 2]]]); continue; }
    let t = .97 + (fbm(x / 11, y / 4) - .5) * (.24 + .3 * q.rock) + Math.min(v, .5) * .16; // worn palest in the middle
    if (!low) t -= .2 * soft * (1 - smooth(.06, .4, v)); else t += (.07 * soft + .2 * q.rock) * (1 - smooth(.08, .3, v)) - .1 * q.rock * smooth(.2, .8, S[n]); // sunk into soft ground; a ledge has a lit front edge
    if (q.rock > .5 && q.steep > .76) { const a = y + noise(x / 9, y / 20) * 7, m = ((a % 12) + 12) % 12, k = smooth(.42, .62, noise(x / 6, Math.floor(a / 12) * 3.7)); t += m < 3 ? .09 * k : m > 9.6 ? -.24 * k : 0; } // cut steps
    if (edge) t -= edge * (low ? .7 * (1 - smooth(.04, .16, v)) * soft : 1 - smooth(.08, .34, v)); // trodden snow: a shaded side at the back, a thin line in front
    if (hash(x * 3 + 1, y * 7) < .012) t -= .13;
    put(n, q.tone, t, x, y); if (part) { part[n] = q.rock > .5 ? 229 : 230; along[n] = q.rock * 255; }
    const d = n + w; if (j < h - 1 && F[d] + (noise(x / 4.5, (y + 1) / 3) - .5) * (.26 + .14 * soft) <= 0) lip.push([n, x, y, q]); }
  for (const [n, x, y, q] of lip) { if (++turns % 300 === 0) yield; // the thickness of a ledge, its shaded front, and the shade it leaves on the rock below
    if (q.rock < .25) { const m = n + w; if (ok(m) && q.green < .4) for (let c = 0; c < 3; c++) p.d[m * 4 + c] = Math.min(255, p.d[m * 4 + c] * 1.07); continue; }
    const T = (5 + noise(x / 7, y / 30) * 5) * q.rock * (.85 + q.steep * .5), all = T + 7 * q.rock; for (let k = 1; k < all; k++) { const m = n + k * w; if (m >= N || !ok(m) || part[m] === 230 || part[m] === 229 || wd && wd[m] && !part[m]) break;
      if (k < T) { const c = q.mean; put(m, c, .66 - k / T * .24 + (hash(x >> 2, (y + k) >> 2) - .5) * .16 + (k < 2 ? .1 : 0), x, y + k); part[m] = 101 + k; } else { const z = .62 + .38 * (k - T) / (all - T); for (let c = 0; c < 3; c++) p.d[m * 4 + c] *= z; } } }
  for (const [x, y, low, c] of tufts) { const L = 3 + hash(y, x) * 4 | 0, lean = hash(x + 9, y) < .5 ? -1 : 1, up = low ? 0 : -2; for (let i = 0; i < L; i++) p.rgb(x + (i > 2 ? lean : 0), y - i - up, c.map(q => Math.min(255, q * (.78 + i * .13)))); }
}
