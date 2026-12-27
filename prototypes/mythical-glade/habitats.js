// The four habitats. Each one paints its layers and lists what stands in it.
const W = CONFIG.worldWidth, H = CONFIG.worldHeight, HZ = CONFIG.horizon, BW = 600; // BW: the painted distance is narrower than the land, because it moves less

// A thing standing in the habitat. Its painting is anchored at the middle of its base.
function thing(x, y, w, h, draw, o = {}) {
  h += 6; y += 6; // room for a rounded foot below the base line
  const p = new Paint(w, h); reseed(x * 131 + (y - 6) * 17 + w); draw(p, w >> 1, h - 7);
  let glow = null;
  if (o.glow) { glow = new Paint(w, h); o.glow(glow, p, w >> 1, h - 7); }
  return { x, y, w, h, p, glowPaint: glow, sway: 0, tap: null, ...o };
}
// Copies the brighter pixels of a painting whose colour passes a test, so that they can shine at night.
const shine = test => (g, p) => { for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3] && test(p.d[i], p.d[i + 1], p.d[i + 2])) { g.d[i] = p.d[i]; g.d[i + 1] = p.d[i + 1]; g.d[i + 2] = p.d[i + 2]; g.d[i + 3] = 255; } };

// Ground with patches, a bank where it meets water, and grass drawn from back to front.
const ground = o => atOnce(groundSteps(o));
function* groundSteps(o) {
  const H = o.bottom || CONFIG.worldHeight, p = o.on || new Paint(W, H); reseed(o.seed); if (o.on) turn(p);
  const wet = (x, y) => o.water ? o.water(x, y) : -1;
  for (let x = 0; x < W; x++) {
    if (x % 24 === 0) yield;
    const top = o.top(x) | 0;
    for (let y = top; y < H; y++) {
      const w = wet(x, y); if (w > 0) { if (o.on) { p.clear(x, y); note(p, x, y, 0); } continue; }
      if (o.on) note(p, x, y, 250);
      const near = 70 * Math.log(Math.max(6, y - 215)), z = clamp((y - top) / 60);
      let r = o.ramp, v = .52 + (fbm(x / 34, near / 9) - .5) * .75 + (1 - z) * .16 + (fbm(x / 5, near / 2) - .5) * .16;
      const path = o.path ? o.path(x, y) : 0;
      if (path > 0) { r = o.pathRamp; v = .45 + (fbm(x / 9, near / 3) - .5) * .7 + Math.min(.2, path * .1); }
      if (wet(x, y + 5) > 0 && w <= 0) { r = o.bank; v = .5 - (wet(x, y + 2) > 0 ? .25 : 0) + (hash(x >> 1, y) - .5) * .4; }
      else if (wet(x, y - 3) > 0) { r = o.shore || r; v = .85; }
      p.put(x, y, r, v, .7);
    }
  }
  const dots = [];
  for (let i = 0; i < (o.blades || 0); i++) { const x = rr(0, W), t = o.top(x | 0); dots.push([x, t + 2 + Math.pow(R(), 1.35) * (H - t)]); }
  dots.sort((a, b) => a[1] - b[1]);
  let drawn = 0;
  for (const [x, y] of dots) {
    if (drawn++ % 300 === 0) yield;
    if (wet(x | 0, y | 0) > -.02 || wet(x | 0, y - 5 | 0) > 0 || (o.path && o.path(x | 0, y | 0) > 0)) continue;
    const n = fbm(x / 34, 70 * Math.log(Math.max(6, y - 215)) / 9);
    if (n < (o.sparse || 0)) continue;
    p.blade(x, y, 2 + (y - HZ) / 38 + R() * 2, o.bladeRamp || o.ramp, .3 + (n - .5) * .8 + rr(-.05, .15), rr(-2, 2));
  }
  yield; if (o.extra) o.extra(p, wet);
  return p;
}
const oval = (cx, cy, rx, ry) => (x, y) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry) + (fbm(x / 13, y / 7) - .5) * .28;

// A flower you can double tap. open: 0 closed bud, 1 full bloom.
function bloomFrame(k, open) {
  const p = new Paint(34, 40), cx = 17, base = 39, h = k.h; reseed(k.seed);
  for (let i = 0; i < h; i++) p.put(cx + Math.sin(i / 7) * 1.4, base - i, k.leaf, .45), p.put(cx + 1 + Math.sin(i / 7) * 1.4, base - i, k.leaf, .2);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 3 - i / 4; j++) p.put(cx + s * i, base - 3 - i * .8 + j + (i * i) / 14, k.leaf, (s < 0 ? .75 : .45) - j * .18);
  const y0 = base - h, n = k.petals, L = lerp(5, k.size, open);
  const petals = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .3; petals.push([a, Math.sin(a)]); }
  petals.sort((a, b) => a[1] - b[1]);
  for (const [a] of petals) {
    const sx = Math.cos(a) * lerp(.22, 1, open), sy = Math.sin(a) * lerp(.05, .55, open) - lerp(1, .28, open);
    for (let i = 0; i < L; i += .5) {
      const t = i / L, w = Math.sin(Math.pow(t, k.point) * 3.0) * k.width * lerp(.6, 1, open) + .5;
      for (let j = -w; j <= w; j += .5) p.put(cx + sx * i - sy * j * .7, y0 + sy * i + sx * j * .6, k.rmp, .3 + t * .5 - Math.cos(a) * .16 - Math.sin(a) * .08 + (j < 0 ? .08 : -.05), .25);
    }
  }
  if (open > .5) for (let i = 0; i < 9; i++) { const a = i * 2.4, q = Math.sqrt(i) * .9; p.rgb(cx + Math.cos(a) * q, y0 - 1 + Math.sin(a) * q * .6, i < 4 ? [255, 250, 205] : k.heart); }
  return p;
}
const FLOWERS = {
  sunbell:   { name: 'Sunbell', by: 'day', rmp: RAMP.gold, leaf: RAMP.grass, petals: 8, size: 11, width: 2.6, point: 1.1, h: 19, seed: 3, heart: [214, 120, 50], spark: '#ffe48a' },
  moonpetal: { name: 'Moonpetal', by: 'night', rmp: RAMP.ice, leaf: RAMP.leafB, petals: 6, size: 13, width: 2.8, point: 1.5, h: 21, seed: 4, heart: [190, 240, 255], spark: '#a5f0ff' },
  seapink:   { name: 'Sea pink', by: 'day', rmp: RAMP.shell, leaf: RAMP.palm, petals: 11, size: 9, width: 1.8, point: .9, h: 17, seed: 5, heart: [255, 214, 120], spark: '#ffc3b4' },
  tidestar:  { name: 'Tidestar', by: 'night', rmp: ramp('0f5f73 168f98 2fc4b8 86efd0 e6fff0'), leaf: RAMP.palm, petals: 9, size: 12, width: 1.5, point: 1.8, h: 15, seed: 6, heart: [220, 255, 220], spark: '#8cffdc' },
  snowcup:   { name: 'Snowcup', by: 'day', rmp: ramp('8c84b8 b9b4da dedcf2 f6f3ff ffffff'), leaf: RAMP.meadow, petals: 6, size: 11, width: 3.1, point: .9, h: 15, seed: 7, heart: [250, 200, 80], spark: '#ffffff' },
  frostlily: { name: 'Frost lily', by: 'night', rmp: RAMP.violet, leaf: RAMP.pine, petals: 7, size: 13, width: 2.2, point: 1.7, h: 20, seed: 8, heart: [240, 225, 255], spark: '#d8b8ff' },
  emberpoppy:{ name: 'Ember poppy', by: 'day', rmp: ramp('7c2036 b5343c e25a3e fb8f4a ffd07a'), leaf: RAMP.cactus, petals: 5, size: 11, width: 3.6, point: .8, h: 18, seed: 9, heart: [90, 40, 60], spark: '#ffb066' },
  dusklamp:  { name: 'Dusklamp', by: 'night', rmp: ramp('8c3f6d cf5f86 f594a0 ffd0b8 fff6e0'), leaf: RAMP.cactus, petals: 10, size: 13, width: 1.9, point: 1.5, h: 16, seed: 10, heart: [255, 240, 170], spark: '#ffd0dc' },
};

// Ruins: painted broken, then whole. The whole one keeps its glow.
function ruinPaint(kind, whole) {
  const p = new Paint(96, 124), g = new Paint(96, 124), cx = 48, b = 122; reseed(kind.length * 77 + 5);
  const lit = (x, y, c) => { p.rgb(x, y, c); if (whole) g.rgb(x, y, c); };
  const slab = (x, y, w, h, r, lean = 0) => { for (let i = 0; i < h; i++) for (let k = -w; k <= w; k++) { const u = (k / w + 1) / 2; const edge = whole ? 0 : noise(k / 3, 9) * 9; if (i > h - edge) continue; const joint = i % 14 < 1 || (Math.abs(k - (i / 14 | 0) % 2 * 5) < .6 && i % 14 > 1); const m = fbm((x + k) / 6, (y - i) / 7) + (h - i) / h * .12 > (whole ? .74 : .6); p.put(x + k + lean * i, y - i, m ? RAMP.meadow : r, .78 - u * .5 + (fbm(k / 3, i / 4) - .5) * .4 - (joint ? .22 : 0) + (k < -w + 1.2 ? .15 : 0), .3); } };
  const rune = (x, y, pts, c) => { for (const [a, q] of pts) { lit(x + a, y + q, whole ? c : [70, 74, 92]); lit(x + a + 1, y + q, whole ? c : [92, 98, 116]); } };
  const zig = []; for (let i = 0; i < 9; i++) zig.push([Math.round(Math.sin(i * .8) * 3), i]);
  if (kind === 'forest') { // the lantern gate
    slab(22, b, 8, whole ? 84 : 58, RAMP.stone, whole ? 0 : .05); slab(73, b, 8, whole ? 84 : 30, RAMP.stone);
    if (whole) { for (let x = 8; x < 88; x++) { const y = 38 - Math.sin((x - 8) / 80 * 3.14) * 16; for (let i = 0; i < 12; i++) p.put(x, y + i, fbm(x / 7, i / 5) > .64 ? RAMP.leaf : RAMP.stone, .85 - i * .055 + (hash(x >> 3, 2) - .5) * .2, .3); }
      p.limb(48, 34, 48, 52, 1, 1, RAMP.bark); for (let y = 0; y < 17; y++) for (let x = -7; x <= 7; x++) if (Math.abs(x) + Math.abs(y - 8) * .5 < 9) { const bar = Math.abs(x) === 7 || y < 2 || y > 14; if (bar) p.put(cx + x, 52 + y, RAMP.bark, .5); else lit(cx + x, 52 + y, [255, 214 + (y & 3) * 6, 120 + Math.max(0, 90 - Math.hypot(x, y - 8) * 14)]); } }
    else { p.rock(50, b, 30, 15, RAMP.stone); p.rock(34, b + 1, 18, 9, RAMP.stone); }
    rune(21, 70, zig, [140, 255, 214]); if (whole) rune(72, 70, zig, [140, 255, 214]);
  } else if (kind === 'coastal') { // the tide bell
    slab(48, b, 30, 14, RAMP.cliff); slab(24, b - 13, 6, whole ? 70 : 44, RAMP.cliff, whole ? 0 : -.08); slab(72, b - 13, 6, whole ? 70 : 24, RAMP.cliff);
    if (whole) slab(48, 40, 34, 11, RAMP.cliff); 
    const by = whole ? 44 : 92, bx = whole ? 48 : 54;
    for (let i = 0; i < 28; i++) { const hw = 5 + Math.pow(i / 28, 1.8) * 12 + (i > 24 ? 2 : 0) + Math.min(4, i); for (let k = -hw; k <= hw; k++) { const u = (k / hw + 1) / 2; p.put(bx + k + (whole ? 0 : (i - 14) * .5), by + i, ramp('17404f 1f6a70 379a8d 74c9a8 d2f2c8'), .82 - u * .6 + (i % 9 < 1 ? .2 : 0) + (fbm(k / 3, i / 3) - .5) * .35); if (whole && (i === 9 || i === 18) ) lit(bx + k, by + i, [150, 255, 225]); } }
    if (whole) for (let i = 0; i < 8; i++) for (let k = -2; k <= 2; k++) lit(48 + k, 72 + i, [255, 240, 180]);
    p.tuft(14, b, 9, RAMP.palm); p.tuft(82, b, 8, RAMP.palm);
  } else if (kind === 'alpine') { // the aurora stone
    p.rock(48, b, 70, 18, RAMP.slate, { cap: RAMP.snow });
    if (whole) { p.crystal(48, b - 12, 88, 12, 0, RAMP.ice); p.crystal(30, b - 8, 46, 7, -.14, RAMP.violet); p.crystal(66, b - 8, 54, 8, .13, RAMP.ice); p.crystal(78, b - 4, 24, 5, .25, RAMP.violet); p.crystal(17, b - 4, 26, 5, -.25, RAMP.ice); }
    else { p.crystal(48, b - 12, 22, 12, 0, RAMP.slate); p.crystal(30, b - 8, 16, 6, -.2, RAMP.slate); p.crystal(70, b - 6, 20, 7, .4, RAMP.slate); p.rock(62, b, 18, 8, RAMP.slate); for (let i = 0; i < 24; i++) for (let k = 0; k < 9; k++) p.rgb(12, 0, [0, 0, 0]), p.clear(12, 0); }
    if (whole) shine((r, gg, bb) => bb > 190 && r < 235)(g, p);
    rune(40, b - 13, zig.map(([a, q]) => [q * 2, a / 2 | 0]), [190, 235, 255]);
  } else { // the rain totem
    const face = (y, r, c) => { slab(48, y, 15, 26, r); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) lit(48 + s * 7 + i - 2, y - 17 + j, whole ? c : [60, 36, 48]); } for (let i = -7; i <= 7; i++) for (let j = 0; j < 2; j++) p.rgb(48 + i, y - 7 + j + (Math.abs(i) > 4 ? -1 : 0), [74, 31, 51]); };
    slab(48, b, 24, 12, RAMP.red); face(b - 11, RAMP.red, [255, 220, 120]);
    if (whole) { face(b - 38, ramp('1d4a5a 27737a 3da092 84cdb0 d8f0cc'), [140, 255, 236]); face(b - 65, RAMP.dune, [255, 180, 120]);
      for (const s of [-1, 1]) for (let i = 0; i < 28; i++) for (let j = 0; j < 12 - i * .3; j++) p.put(48 + s * (15 + i), b - 74 - i * .7 + j + (i % 5 > 3 ? 3 : 0), j < 3 ? RAMP.gold : ramp('1d4a5a 27737a 3da092 84cdb0 d8f0cc'), .8 - j * .05 - (s > 0 ? .2 : 0), .3);
      for (let i = 0; i < 16; i++) for (let k = -6 + i * .35; k <= 6 - i * .35; k++) lit(48 + k, b - 92 - i, [120 + i * 6, 225, 255]); }
    else { p.rock(76, b, 28, 20, RAMP.red); p.rock(18, b, 22, 13, RAMP.dune); }
  }
  return [p, g];
}

const T = { // small standing things shared by the habitats
  bush: (x, y, r, s = 1) => thing(x, y, 44 * s, 34 * s, (p, c, b) => p.foliage(c, b - 13 * s, 15 * s, 10 * s, r, { clump: 5 }), { sway: 1, tap: 'leaves' }),
  rock: (x, y, w, h, r, cap) => thing(x, y, w + 6, h + 4, (p, c, b) => { p.rock(c, b, w, h, r, { cap }); }, { tap: 'stone' }),
  tuft: (x, y, h, r) => thing(x, y, h * 3, h * 1.6, (p, c, b) => { for (let i = 0; i < 4; i++) p.tuft(c + rr(-h * .5, h * .5), b, h, r, .42); }, { sway: 2, tap: 'leaves' }),
  fern: (x, y, h) => thing(x, y, h * 3, h * 1.8, (p, c, b) => p.fern(c, b, h, RAMP.leafB), { sway: 1, tap: 'leaves' }),
  shrooms: (x, y, r, test) => thing(x, y, 40, 32, (p, c, b) => { p.mushroom(c - 9, b - 1, 8, 6, r); p.mushroom(c + 11, b, 6, 5, r); p.mushroom(c + 1, b, 14, 9, r); }, { tap: 'spores', glow: shine(test), halo: [0, -15, 22, '#6ff0dc'] }),
  crystals: (x, y, r, c2, halo) => thing(x, y, 48, 46, (p, c, b) => { p.crystal(c - 8, b, 22, 4, -.2, c2); p.crystal(c + 10, b, 18, 4, .3, r); p.crystal(c, b, 36, 6, .03, r); p.crystal(c + 5, b, 13, 3.5, .1, c2); }, { tap: 'crystal', glow: shine((a, g, b) => b > 170), halo: [0, -18, 26, halo] }),
  pine: (x, y, h, w, snow) => thing(x, y, w + 14, h + 10, (p, c, b) => p.pine(c, b, h, w, RAMP.pine, snow), { sway: 1, tap: snow ? 'snow' : 'leaves' }),
};
// The same places hold a different kind of stone and of glowing growth in each habitat. Same arguments, same size, so the
// layout never changes. T itself keeps the ice crystals, and pointed rock goes to Alpine.
{
  const glowing = o => ({ tap: 'crystal', glow: shine((a, g, b) => Math.max(a, g, b) > 200), ...o });
  // one rounded form, lit from the upper left; tex(u, w) may change the shade
  const lump = (p, cx, cy, rx, ry, r, v = 0, tex) => {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const u = x / rx, w = y / ry, q = u * u + w * w; if (q <= 1) p.put(cx + x, cy + y, r, .52 - u * .22 - w * .34 + (1 - q) * .1 + v + (tex ? tex(u, w) : 0), .3); }
  };
  const branch = (p, x, y, a, L, w, r, deep) => { // coral: arms that fork and end in round pale tips
    const X = x + Math.sin(a) * L, Y = y - Math.cos(a) * L; p.limb(x, y, X, Y, w + .7, w * .8 + .7, r.map(q => q.map((v, i) => v * [.72, .6, .7][i])).slice(0, 3)); p.limb(x, y, X, Y, w * .7, w * .6, r);
    if (deep) { branch(p, X, Y, a - rr(.35, .6), L * .72, w * .8, r, deep - 1); branch(p, X, Y, a + rr(.35, .6), L * .66, w * .8, r, deep - 1); } else lump(p, X, Y, w + .8, w + .8, r, .4);
  };
  // Forest: a round stone split open, with a hollow of light inside, and its other half lying by it.
  T.forest = { ...T,
    crystals: (x, y, r, c2, halo) => thing(x, y, 48, 46, (p, c, b) => {
      lump(p, c + 13, b - 5, 8, 6, RAMP.stone, 0, (u, w) => (noise(u * 4 + 9, w * 4 + 9) - .5) * .4); lump(p, c - 3, b - 13, 14, 14, RAMP.stone, 0, (u, w) => (noise(u * 5 + 20, w * 5 + 20) - .5) * .45);
      for (let j = -9; j <= 9; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i / 7, j / 9), n = noise(Math.atan2(j, i) * 3 + 20, 3) * .25; if (d > 1 - n * .5) continue; p.put(c - 2 + i, b - 13 + j, d > .74 ? c2 : r, d > .74 ? .35 : 1.05 - d * .8 + (Math.abs(Math.sin(Math.atan2(j, i) * 5)) < .3 ? -.25 : 0), .2); }
      for (let i = -12; i < 7; i++) for (let k = 0; k < 3 + noise(i / 3, 5) * 4; k++) if (Math.abs(i + 3) < 11) p.put(c + i, b - 13 - Math.sqrt(Math.max(0, 196 - (i + 3) ** 2)) + k, RAMP.meadow, .8 - k * .12);
    }, glowing({ halo: [0, -14, 26, halo] })),
    // a low boulder, round as a loaf, under a cushion of moss
    rock: (x, y, w, h, r, cap) => thing(x, y, w + 6, h + 4, (p, c, b) => { const n = (u, v) => (fbm(u * 3 + 9, v * 3 + 9) - .5) * .6; lump(p, c + w * .3, b - h * .24, w * .2, h * .26, r, -.06, n); lump(p, c - w * .06, b - h * .46, w * .42, h * .5, r, 0, n); for (let i = -w * .4; i < w * .34; i++) { const u = (i + w * .06) / (w * .42), top = b - h * .46 - h * .5 * Math.sqrt(Math.max(0, 1 - u * u)); if (Math.abs(u) < .86) for (let k = 0; k < h * (.2 + noise(i / 4, 7) * .3); k++) p.put(c + i, top + k, cap || RAMP.meadow, .86 - k / h - u * .15); } }, { tap: 'stone' }),
  };
  // Coastal: branching coral, and banded stones the sea has rolled smooth.
  T.coastal = { ...T,
    crystals: (x, y, r, c2, halo) => thing(x, y, 48, 46, (p, c, b) => { branch(p, c + 9, b, .35, 9, 2, c2, 1); branch(p, c - 9, b, -.35, 10, 2, c2, 1); branch(p, c, b, .03, 13, 2.6, r, 2); }, glowing({ halo: [0, -18, 26, halo] })),
    rock: (x, y, w, h, r, cap) => thing(x, y, w + 6, h * 1.2 + 4, (p, c, b) => {
      const band = (u, v) => Math.abs(Math.sin(v * 5 + u * 1.4)) < .28 ? -.2 : .04; // pale bands, as in a stone rolled by the tide
      lump(p, c + w * .3, b - h * .2, w * .2, h * .22, RAMP.sand, -.12); lump(p, c - w * .08, b - h * .48, w * .4, h * .5, r, .04, band); lump(p, c + w * .06, b - h * .92, w * .16, h * .17, RAMP.sand, -.08, band);
      lump(p, c - w * .4, b - h * .1, w * .1, h * .13, RAMP.shell, .1); lump(p, c - w * .27, b - h * .07, w * .07, h * .1, RAMP.shell, .2);
    }, { tap: 'stone' }),
  };
  // Alpine: ice crystals, and slabs that frost has split into upright blades.
  T.alpine = { ...T,
    rock: (x, y, w, h, r, cap) => thing(x, y, w + 6, h * 1.5 + 4, (p, c, b) => { for (const [d, k, ww, lean] of [[.16, .85, .1, .12], [-.2, 1.1, .11, -.1], [.36, .55, .1, .3], [-.4, .5, .09, -.3], [.0, 1.45, .12, .03]]) { const H = h * k, W0 = w * ww; for (let i = 0; i < H; i++) for (let e = -W0; e <= W0; e++) { const u = e / W0, top = H * (u < -.2 ? 1 + (u + .2) * .35 : 1 - (u + .2) * .5); if (i > top) continue; const snowy = cap && top - i < 2 + noise((c + e) / 2, d * 9 + 9) * 3; p.put(c + d * w + e + lean * i, b - i, snowy ? cap : r, snowy ? .95 - u * .2 : (u < -.2 ? .85 : u < .75 ? .36 : .1) - (1 - i / H) * .14, .3); } } }, { tap: 'stone' }),
  };
  // Mesa: desert roses, whorls of flat blades, and flat stones stacked by the wind.
  T.mesa = { ...T,
    crystals: (x, y, r, c2, halo) => thing(x, y, 48, 46, (p, c, b) => { const rose = (X, Y, R0, q) => { for (const [n, k, v] of [[6, 1, -.12], [5, .62, .14]]) for (let i = 0; i < n; i++) { const a = .2 + (Math.PI - .4) * i / (n - 1), L = R0 * k * (1 - .16 * (i % 2)), ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j < L; j += .4) { const t = j / L, W0 = (t < .55 ? .5 + t * .9 : (1 - t) * 2.2) * R0 * .105 + .4; for (let e = -W0; e <= W0; e += .4) p.put(X + ca * j - sa * e, Y - sa * j - ca * e, q, (e < 0 ? .3 : .62) + v + t * .16, .1); } } }; rose(c + 13, b, 13, c2); rose(c - 4, b, 26, r); }, glowing({ halo: [0, -12, 26, halo] })),
    rock: (x, y, w, h, r, cap) => thing(x, y, w + 6, h + 4, (p, c, b) => { let Y = b; const n = Math.max(3, Math.round(h / 7)), H = h / n; for (let i = 0; i < n; i++) { const hw = w * .5 * (1 - i / n * .42) * rr(.82, 1), o = rr(-.05, .05) * w * i; for (let j = 0; j < H; j++) { const e = hw - (j < 1 || j > H - 2 ? 2 : 0); for (let k = -e; k <= e; k++) p.put(c + o + k, Y - j, i % 2 ? RAMP.dune : r, .34 + j / H * .42 - k / hw * .16 - (j < 1 ? .2 : 0) + (noise((k + i * 9) / 5, j) - .5) * .2, .3); } Y -= H; } }, { tap: 'stone' }),
  };
}
// Shared by the places a restored ruin brings (h.after in the *-land-art.js files).
// A lamp of paper and wood on a cord. y: where the cord is tied. dark: not lit yet, painted straight into the land.
function lanternPaint(p, x, y, len, r, rmp) {
  for (let i = 0; i < len; i++) p.put(x + Math.sin(i / 8) * .8, y + i, RAMP.bark, .3);
  for (let j = 0; j < r * 2.2; j++) { const u = j / r - 1.1, w = r * Math.sqrt(Math.max(.12, 1 - u * u * .8)), cap = j < 2 || j > r * 2.2 - 3; for (let k = -w; k <= w; k++) p.put(x + k, y + len + j, cap ? RAMP.bark : rmp, cap ? .45 - k / 30 : .74 - (k / w + 1) * .24 + Math.max(0, .3 - Math.hypot(k, j - r) / r * .3) - (Math.abs(k + .5) % 4 < 1 ? .16 : 0), .3); }
}
const hung = (x, y, len, r, rmp, col) => { const h = Math.ceil(len + r * 2.2) + 2; return thing(x, y + h, r * 2 + 8, h + 2, (p, c, b) => lanternPaint(p, c, b - h + 1, len, r, rmp), { tap: 'spores', glow: shine((a, g, b) => a + g + b > 520), halo: [0, -r, r * 5, col] }); };
// A flower that sits on the water, on its own leaves.
const lily = (x, y, s, rmp, col) => thing(x, y, 46 * s, 34 * s, (p, c, b) => {
  for (const [dx, dy, w] of [[-9, -5, 9], [10, -4, 10], [0, 0, 13]]) for (let j = -w * .36; j <= w * .36; j += .5) for (let i = -w; i <= w; i += .5) { const q = Math.hypot(i / w, j / (w * .36)); if (q < 1 && !(i > 0 && Math.abs(j) < i * .12)) p.put(c + (dx + i) * s, b - 4 * s + (dy + j) * s, RAMP.cactus, .78 - q * .2 - i / w * .15, .3); }
  for (const [n, L, lift, v] of [[7, 15, .4, .12], [6, 14, .9, .3], [5, 11, 1.6, .46]]) for (let k = 0; k < n; k++) { const a = Math.PI * (k + .5) / n; for (let i = 0; i < L; i += .4) { const t = i / L, w = Math.sin(t * 3) * 2.3 + .4; for (let e = -w; e <= w; e += .5) p.put(c + (Math.cos(a) * i + e * .8) * s, b - (6 + Math.sin(a) * i * lift + t * t * 3) * s, rmp, v + t * .3 - (e / w) * .1 - (Math.abs(e) > w - .6 ? .16 : 0), .2); } }
}, { tap: 'spores', glow: shine((a, g, b) => a > 225 && b > 150), halo: [0, -12 * s, 26 * s, col] });

// Shared by the marks of permanent events (h.events).
// The things of a mark are only painted when somebody asks for them, so that marks not yet earned cost nothing at load.
// ---- the old keeper of the glade: four clues, a shut door and what lies behind it, in every habitat (h.mystery) ----
const KEEP = { can: ramp('123a34 1f6a50 35985f 63c481 a8e6a4 e8fbd2'), brass: ramp('5a3428 8f5a34 c98c44 f0c266 ffe9a4'), wood: ramp('3d2630 66412f 946244 c08c5c e2ba86'), cloth: ramp('7c2f45 b04c58 dc7a6c f5b092 ffe0c4'), cream: ramp('8f7258 bf9f78 e2c79c f7e6c2 fffaea'), blue: ramp('24406c 3a6a9c 5e9cc4 98cbe0 dcf3f4'), iron: ramp('232236 3f4058 65687e 9599a8 ced0d2'), glass: ramp('d8803a f4ac4c ffd27a ffeeb4 fffbe6') };
// Something small standing in the land: draw(S) as in smallPaint.
const prop = (x, y, w, h, draw, o = {}) => { const p = smallPaint(w, h, h - 4, draw); return { x, y: y + 4, z: y, w, h, p, glowPaint: null, sway: 0, tap: null, noShade: true, ...o }; };
const clue = (id, x, y, w, h, draw) => ({ id, x, y, z: y + .2, deep: y > CRUST || undefined, foot: h - 3, paint: () => smallPaint(w, h, h - 3, draw) });
const dots = (S, c, ...l) => { for (const [x, y, w, h] of l) S.spot(x, y, c, w || 1, h || 1); };
// The green watering can: the one thing that all four places share.
const wateringCan = (x, y, z) => prop(x, y, 32, 24, S => { const c = KEEP.can; S.limb([[-3, -11], [-10, -14], [-12, -6], [-6, -2]], 1.1, 1.1, c, { v: .05 }); S.limb([[4, -4], [9, -8], [12, -14]], 1.8, 1.1, c, { v: .12 }); S.ball(12.6, -14.6, 2.8, 1.5, c, { rot: .7, v: .28 }); S.ball(-1, -6, 6.6, 6, c, { tex: (u, w) => w > .86 ? 0 : [null, Math.abs(w - .3) < .1 ? -.22 : .06] }); S.ball(-1, -11.4, 4.6, 1.5, c, { v: -.24 }); S.limb([[-4, -12], [-1, -16], [3, -12]], .9, .9, c, { v: .2 }); }, z === undefined ? {} : { z });
// Its lantern, still lit: hanging (len > 0) or standing.
const keeperLantern = (x, y, len = 0, z = y) => [prop(x, y, 18, 26 + len, S => { if (len) S.limb([[0, -17 - len], [0, -17]], .6, .6, KEEP.iron); S.limb([[-3, -14], [0, -18], [3, -14]], .7, .7, KEEP.brass); S.ball(0, -7, 4.8, 6, KEEP.glass, { v: -.06, tex: (u, w) => [null, Math.abs(Math.abs(u) - .5) < .1 ? -.5 : 0] }); S.ball(0, -13, 4, 1.6, KEEP.brass); S.ball(0, -1.4, 4.6, 1.5, KEEP.brass); S.spot(-.5, -8, [255, 252, 232], 2, 3); }, { z }), lamp(x, y - 8, 64, '#ffc06a', { z })];
const potted = (x, y, r, draw) => prop(x, y, 20, 28, S => { draw(S); S.ball(0, -4, 5, 4.6, r, { tex: (u, w) => w < -.7 || w > .85 ? 0 : [null, w < -.4 ? .16 : 0] }); });
const paintedLate = e => { let made = null; return Object.defineProperty(e, 'things', { enumerable: true, get: () => made || (made = e.paintThings()) }); };
// Specks of light that rise and drift from a place. c: colour as 'r,g,b'. down: they fall instead.
const motes = (x, y, w, h, c, o = {}) => alive(x, y, w * 2 + 20, h + 10, (a, q, t, gx, oy, L) => { const n = o.n || 12; for (let i = 0; i < n; i++) { const k = (t * (.06 + hash(i, 1) * .06) + hash(i, 2)) % 1, r = 1.1 + hash(i, 5) * 1.5, X = x + (hash(i, 3) - .5) * w * 2 + Math.sin(t * .8 + i * 2 + k * 5) * 5 + gx, Y = y - (o.down ? 1 - k : k) * h + oy; for (const [m, v] of [[2.6, .22], [1, .9]]) { a.fillStyle = `rgba(${c},${v * Math.sin(k * 3.14)})`; if (Style.now.smooth) { a.beginPath(); a.arc(X, Y, r * m, 0, 6.3); a.fill(); } else a.fillRect(X - r * m | 0, Y - r * m | 0, Math.ceil(r * m * 2), Math.ceil(r * m * 2)); } } }, { z: o.z ?? y });
// A flower as big as a grown creature, three rounds of petals tilted to the viewer. s: size.
const greatBloom = (x, y, s, rmp, col) => thing(x, y, 104 * s, 84 * s, (p, c, b) => {
  const cy = b - 34 * s; p.trunk(c, b, 30 * s, 6 * s, 4 * s, RAMP.grass, { bend: 0 });
  for (const d of [-1, 1]) for (let i = 0; i < 40 * s; i++) { const t = i / (40 * s), w = Math.sin(t * 3.1) * 7 * s; for (let k = -w; k <= w; k++) p.put(c + d * i, b - 5 * s - Math.sin(t * 2.6) * 13 * s + k * .6, RAMP.leafB, .6 - k / w * .25 - (Math.abs(k) < 1 ? .15 : 0), .3); }
  for (const [n, L, w0, v, up, o] of [[9, 45, 11, .22, 0, .2], [8, 34, 10, .42, 5, 0], [6, 22, 8, .62, 10, .4]]) for (const a of Array.from({ length: n }, (_, i) => (i + o) / n * 6.283).sort((a, q) => Math.sin(a) - Math.sin(q))) for (let i = 0; i < L * s; i += .5) { const t = i / (L * s), w = Math.sin(Math.pow(t, .8) * 3) * w0 * s + .6, X = c + Math.cos(a) * i, Y = cy - up * s + Math.sin(a) * i * .52 - t * t * 9 * s; for (let k = -w; k <= w; k += .5) p.put(X - Math.sin(a) * k, Y + Math.cos(a) * k * .55, rmp, v + t * .34 - Math.cos(a) * .07 - (Math.abs(k) > w - 1 ? .16 : 0) - (Math.abs(k) < .6 ? .07 : 0), .25); }
  for (let i = 0; i < 40; i++) { const a = i * 2.4, q = Math.sqrt(i) * 1.5 * s; for (let k = 0; k < 2; k++) p.put(c + Math.cos(a) * q + k, cy - 13 * s + Math.sin(a) * q * .55, RAMP.gold, .95 - q / 40, .2); }
}, { sway: 1, tap: 'spores', leaf: col, glow: shine((a, g, b) => a > 235 && g > 195), halo: [0, -46 * s, 74 * s, col] });

// Living wood is warm and light, so that it stands clear of the cool rock behind it.
const WOOD = ramp('2c1a22 4e3032 7a5040 a57450 cb9c68 ebca90');
const TREE = (x, y, h, rmp, o = {}) => { const cr = o.crown || h * .3; return thing(x, y, cr * 2.9, h + cr * .5, (p, c, b) => {
  const k = h * .06, top = p.trunk(c, b, h * .7, k, k * .55, WOOD, { moss: RAMP.meadow, bend: o.bend || 3 });
  p.limb(c, b - h * .45, c - cr * .8, b - h * .7, k * .4, 1, WOOD); p.limb(c, b - h * .5, c + cr * .8, b - h * .72, k * .4, 1, WOOD);
  const cy = b - h * .8; p.foliage(c, cy, cr * .95, cr * .55, rmp, { lift: -.08 }); p.foliage(c - cr * .55, cy + cr * .2, cr * .6, cr * .4, rmp); p.foliage(c + cr * .6, cy + cr * .15, cr * .55, cr * .38, rmp, { lift: -.1 }); p.foliage(c, cy - cr * .25, cr * .7, cr * .42, rmp, { lift: .07 });
}, { sway: 1, tap: 'leaves', leaf: o.leaf || '#a5c75e' }); };

const HABITATS = {
  forest: {
    name: 'Forest', label: 'The Elderwood', sound: { low: 420, q: .5, vol: .05, note: 392 }, leaf: '#a5c75e', firefly: '#e8ff9a',
    sky: { top: '#3f96b8', mid: '#8fd0c4', hor: '#e2f2c4' }, water: '#1f6f7c', water2: '#12445e', waterY: [318, 500], mirror: 318, day: 'sunbell', night: 'moonpetal',
    ruin: { name: 'The Lantern Gate', broken: 'A fallen gate, wrapped in moss. Its lantern is cold.', effect: 'Fireflies stay out all day, and the whole wood glows brighter after dark.', done: 'The lantern is lit. Fireflies now stay all day.', x: 610, y: 344 },
    *paint() {
      reseed(11); const far = new Paint(BW, H), mid = new Paint(BW, H);
      const hz = ramp('3f7f86 559a93 75b59c 9ccdaa c5e2b8'), hz2 = ramp('1d4f58 2b6b66 3f8a70 62a878 94c786');
      yield; for (let i = 0; i < 26; i++) far.trunk(rr(0, BW), 285, 190, rr(2, 5), rr(1, 3), hz, { bend: rr(-6, 6), flare: .5 });
      for (let i = 0; i < 20; i++) { if (i % 5 === 0) yield; far.foliage(i * 30 + rr(-9, 9), rr(108, 150), rr(24, 38), rr(18, 28), hz, { clump: 7, fill: 1.5 }); }
      yield; for (let i = 0; i < 24; i++) far.foliage(i * 25, rr(250, 262), 24, 13, hz, { clump: 6, lift: -.1 });
      for (let i = 0; i < 9; i++) { if (i % 3 === 0) yield; const x = i * 66 + rr(-14, 14), k = rr(6, 10); mid.trunk(x, 292, 215, k, k * .6, ramp('1d3f4a 2c565a 44746a 6a977c 96b98f'), { bend: rr(-8, 8), moss: hz2 }); mid.foliage(x, rr(82, 104), 44, 26, hz2, { clump: 7, fill: 1.6 }); }
      yield; for (let i = 0; i < 26; i++) mid.foliage(i * 23, rr(262, 272), 19, 12, hz2, { clump: 5, lift: rr(-.12, .04) });
      for (let x = 0; x < BW; x++) { if (x % 100 === 0) yield; for (let y = 276 + noise(x / 20, 2) * 8 | 0; y < H; y++) mid.put(x, y, hz2, .5 + (fbm(x / 26, y / 9) - .5) * .7 + (y - 276) / 900, .7); }
      for (let i = 0; i < 90; i++) { if (i % 20 === 0) yield; mid.foliage(rr(0, BW), 296 + i * 2.8, rr(12, 22), rr(7, 12), hz2, { clump: 5, lift: rr(-.1, .1) }); }
      return { far, mid, ...(LAND.made.forest = yield* LAND.forest()) };
    },
  },
  coastal: {
    name: 'Coastal', label: 'Pearl Cove', sound: { low: 700, q: .3, vol: .1, note: 523.3, waves: true }, leaf: '#a6cc6c', firefly: '#9affe2',
    sky: { top: '#2f8fdc', mid: '#82cdf0', hor: '#dcf6ee' }, water: '#22a0b4', water2: '#5fd6c4', waterY: [250, 480], mirror: 250, day: 'seapink', night: 'tidestar',
    ruin: { name: 'The Tide Bell', broken: 'A drowned bell, green with salt, tipped from its frame.', effect: 'The sea glows with every wave at night, and the bell calls light into the shallows.', done: 'The bell rings again. The waves carry its light at night.', x: 640, y: 436 },
    *paint() {
      reseed(31); const far = new Paint(BW, H), mid = new Paint(BW, H);
      const isle = ramp('5d93b4 76aabf 95c3c6 b9dacd');
      for (const [x, w, h] of [[70, 74, 26], [330, 120, 34], [505, 60, 44]]) { far.mesa(x, 251, w * .3, w * .6, h, isle, { cliff: .5 }); far.foliage(x, 251 - h, w * .3, 6, isle, { clump: 4 }); }
      const stack = (x, y, w, h) => { mid.mesa(x, y, w * .42, w * .55, h, RAMP.cliff, { cliff: .18 }); mid.foliage(x, y - h + 1, w * .4, 7, RAMP.palm, { clump: 4, fill: 3 }); for (let i = 0; i < 7; i++) { const a = x + rr(-w * .35, w * .35); for (let j = 0; j < rr(6, 20); j++) mid.put(a + Math.sin(j / 3), y - h + 3 + j, RAMP.palm, .5 - j / 70); } };
      stack(96, 268, 56, 104); stack(162, 262, 30, 62); stack(300, 264, 44, 84); stack(470, 272, 66, 122); stack(408, 263, 26, 50);
      for (let x = 100; x < 166; x++) { const t = (x - 100) / 66, y = 178 + t * 34 - Math.sin(t * 3.14) * 17; for (let i = 0; i < 17; i++) mid.put(x, y + i, i < 3 ? RAMP.palm : RAMP.cliff, .82 - i * .035 + (fbm(x / 4, i / 3) - .5) * .5); }
      return { far, mid, ...(LAND.made.coastal = yield* LAND.coastal()) };
    },
  },
  alpine: {
    name: 'Alpine', label: 'Starfall Heights', sound: { low: 260, q: .9, vol: .09, note: 659.3 }, leaf: '#ffffff', firefly: '#bfe0ff', snow: true,
    sky: { top: '#3a78d0', mid: '#84b8ee', hor: '#e0effa' }, water: '#3f86c4', water2: '#23579a', waterY: [290, 372], mirror: 290, day: 'snowcup', night: 'frostlily',
    ruin: { name: 'The Aurora Stone', broken: 'Shattered crystal, grey as ash. Something hums underneath.', effect: 'The northern lights cross the sky every night.', done: 'The stone hums. The northern lights return every night.', x: 590, y: 444 },
    *paint() {
      reseed(51); const far = new Paint(BW, H), mid = new Paint(BW, H);
      far.peaks([[40, 176, .8], [150, 128, 1.15], [236, 172, .85], [330, 138, 1.05], [430, 170, .9], [540, 150, .95]], 300, ramp('4d6296 6379a8 8296bd a8b8d2'), ramp('7f97c8 9fb4da c1d2ea e2edf8 ffffff'), { snow: .5, reach: 150 });
      yield; mid.peaks([[10, 226, .5], [120, 246, .42], [250, 232, .5], [370, 244, .4], [470, 222, .5], [560, 236, .5]], 296, ramp('34497c 48608f 647da6 8ea4c2'), RAMP.snow, { snow: .42, reach: 90 });
      for (let i = 0; i < 74; i++) { if (i % 25 === 0) yield; const x = rr(0, BW), y = 280 + i / 74 * 13; mid.pine(x, y, rr(20, 36), rr(10, 15), ramp('1c3a5c 28506c 3b6b7c 5c8c90'), true); }
      return { far, mid, ...(LAND.made.alpine = yield* LAND.alpine()) };
    },
  },
  mesa: {
    name: 'Mesa', label: 'Emberstone Canyon', sound: { low: 330, q: .4, vol: .06, note: 440 }, leaf: '#fbe3b0', firefly: '#ffcf8a', dust: true,
    sky: { top: '#2f86c8', mid: '#8cc8dc', hor: '#fce4bc' }, water: '#1fa39c', water2: '#0f6478', waterY: [396, 480], mirror: 396, day: 'emberpoppy', night: 'dusklamp',
    ruin: { name: 'The Rain Totem', broken: 'One carved face, half buried. Its eyes are shut tight.', effect: 'Soft rain drifts through at dawn and dusk, and night flowers open early.', done: 'All three faces wake. Soft rain comes at dawn and dusk.', x: 600, y: 440 },
    *paint() {
      reseed(71); const far = new Paint(BW, H), mid = new Paint(BW, H);
      const hz = ramp('9a6a86 b98290 d59c98 ebbba6 f8d8ba'), hz2 = ramp('6a3350 95485a be6458 de8a62 f2b47c');
      yield; for (const [x, a, b, h] of [[46, 34, 62, 92], [150, 17, 40, 70], [262, 48, 84, 108], [392, 22, 46, 84], [506, 44, 76, 100]]) far.mesa(x, 278, a, b, h, hz);
      yield; for (const [x, a, b, h] of [[88, 40, 76, 134], [330, 30, 62, 118], [478, 46, 84, 146], [206, 11, 34, 86]]) mid.mesa(x, 292, a, b, h, hz2);
      for (let x = 0; x < BW; x++) { if (x % 100 === 0) yield; for (let y = 272 + noise(x / 30, 2) * 12 | 0; y < H; y++) mid.put(x, y, hz2, .62 + (fbm(x / (12 + (y - 272) / 6), y / (3 + (y - 272) / 30)) - .5) * .5, .7); }
      return { far, mid, ...(LAND.made.mesa = yield* LAND.mesa()) };
    },
  },
};
