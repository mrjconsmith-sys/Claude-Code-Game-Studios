// The four habitats. Each one paints its layers and lists what stands in it.
const W = CONFIG.worldWidth, H = CONFIG.worldHeight, HZ = CONFIG.horizon;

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
function ground(o) {
  const p = new Paint(W, H); reseed(o.seed);
  const wet = (x, y) => o.water ? o.water(x, y) : -1;
  for (let x = 0; x < W; x++) {
    const top = o.top(x) | 0;
    for (let y = top; y < H; y++) {
      const w = wet(x, y); if (w > 0) continue;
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
  for (const [x, y] of dots) {
    if (wet(x | 0, y | 0) > -.02 || wet(x | 0, y - 5 | 0) > 0 || (o.path && o.path(x | 0, y | 0) > 0)) continue;
    const n = fbm(x / 34, 70 * Math.log(Math.max(6, y - 215)) / 9);
    if (n < (o.sparse || 0)) continue;
    p.blade(x, y, 2 + (y - HZ) / 38 + R() * 2, o.bladeRamp || o.ramp, .3 + (n - .5) * .8 + rr(-.05, .15), rr(-2, 2));
  }
  if (o.extra) o.extra(p, wet);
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
const TREE = (x, y, h, rmp, o = {}) => { const cr = o.crown || h * .3; return thing(x, y, cr * 2.9, h + cr * .5, (p, c, b) => {
  const k = h * .06, top = p.trunk(c, b, h * .7, k, k * .55, RAMP.bark, { moss: RAMP.meadow, bend: o.bend || 3 });
  p.limb(c, b - h * .45, c - cr * .8, b - h * .7, k * .4, 1, RAMP.bark); p.limb(c, b - h * .5, c + cr * .8, b - h * .72, k * .4, 1, RAMP.bark);
  const cy = b - h * .8; p.foliage(c, cy, cr * .95, cr * .55, rmp, { lift: -.08 }); p.foliage(c - cr * .55, cy + cr * .2, cr * .6, cr * .4, rmp); p.foliage(c + cr * .6, cy + cr * .15, cr * .55, cr * .38, rmp, { lift: -.1 }); p.foliage(c, cy - cr * .25, cr * .7, cr * .42, rmp, { lift: .07 });
}, { sway: 1, tap: 'leaves', leaf: o.leaf || '#a5c75e' }); };

const HABITATS = {
  forest: {
    name: 'Forest', label: 'The Elderwood', sound: { low: 420, q: .5, vol: .05, note: 392 }, leaf: '#a5c75e', firefly: '#e8ff9a',
    sky: { top: '#3f96b8', mid: '#8fd0c4', hor: '#e2f2c4' }, water: '#1f6f7c', water2: '#12445e', waterY: [318, 500], mirror: 318, day: 'sunbell', night: 'moonpetal',
    ruin: { name: 'The Lantern Gate', broken: 'A fallen gate, wrapped in moss. Its lantern is cold.', effect: 'Fireflies stay out all day, and the whole wood glows brighter after dark.', done: 'The lantern is lit. Fireflies now stay all day.', x: 468, y: 352 },
    paint() {
      reseed(11); const far = new Paint(W, H), mid = new Paint(W, H);
      const hz = ramp('3f7f86 559a93 75b59c 9ccdaa c5e2b8'), hz2 = ramp('1d4f58 2b6b66 3f8a70 62a878 94c786');
      for (let i = 0; i < 26; i++) far.trunk(rr(0, W), 285, 190, rr(2, 5), rr(1, 3), hz, { bend: rr(-6, 6), flare: .5 });
      for (let i = 0; i < 20; i++) far.foliage(i * 30 + rr(-9, 9), rr(108, 150), rr(24, 38), rr(18, 28), hz, { clump: 7, fill: 1.5 });
      for (let i = 0; i < 24; i++) far.foliage(i * 25, rr(250, 262), 24, 13, hz, { clump: 6, lift: -.1 });
      for (let i = 0; i < 9; i++) { const x = i * 66 + rr(-14, 14), k = rr(6, 10); mid.trunk(x, 292, 215, k, k * .6, ramp('1d3f4a 2c565a 44746a 6a977c 96b98f'), { bend: rr(-8, 8), moss: hz2 }); mid.foliage(x, rr(82, 104), 44, 26, hz2, { clump: 7, fill: 1.6 }); }
      for (let i = 0; i < 26; i++) mid.foliage(i * 23, rr(262, 272), 19, 12, hz2, { clump: 5, lift: rr(-.12, .04) });
      for (let x = 0; x < W; x++) for (let y = 276 + noise(x / 20, 2) * 8 | 0; y < H; y++) mid.put(x, y, hz2, .5 + (fbm(x / 26, y / 9) - .5) * .7 + (y - 276) / 900, .7);
      for (let i = 0; i < 90; i++) mid.foliage(rr(0, W), 296 + i * 2.8, rr(12, 22), rr(7, 12), hz2, { clump: 5, lift: rr(-.1, .1) });
      const pond = oval(255, 356, 78, 30), creek = (x, y) => y > 366 ? .3 - Math.abs(x - (248 - (y - 366) * .5 + Math.sin(y / 21) * 15)) / (34 + (y - 366) * .22) + (noise(x / 9, y / 9) - .5) * .1 : -1;
      const water = (x, y) => Math.max(pond(x, y), creek(x, y));
      const path = (x, y) => .5 - Math.abs(x - (420 + Math.sin(y / 32) * 26 + (y - 340) * .25)) / (10 + (y - 262) * .13) + (noise(x / 7, y / 5) - .5) * .5;
      const g = ground({ seed: 21, top: x => 266 + noise(x / 40, 3) * 9, water, path, ramp: RAMP.grass, pathRamp: RAMP.dirt, bank: RAMP.dirt, blades: 7600, extra: (p) => {
        for (let i = 0; i < 230; i++) { const x = rr(0, W), y = rr(285, 500); if (water(x, y + 4) < -.05 && noise(x / 30, y / 18) > .52) p.flower(x, y, rr(3, 6), pick([[250, 240, 230], [240, 190, 215], [250, 215, 110], [190, 170, 240]])); }
        for (let i = 0; i < 10; i++) p.rock(126 + i * 18, 482 + (i % 2) * 3, 15, 6, RAMP.stone, { pow: 5 }); // stepping stones over the stream
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = 255 + Math.cos(a) * 82, y = 358 + Math.sin(a) * 34; if (Math.sin(a) > -.3 && water(x, y) < .1) p.rock(x, y + 3, rr(8, 17), rr(5, 9), RAMP.stone); }
        for (let i = 0; i < 9; i++) { const x = 225 + rr(-20, 60), y = 350 + rr(-9, 14); for (let a = -5; a <= 5; a++) for (let b = -1.6; b <= 1.6; b++) if ((a / 5) ** 2 + (b / 1.8) ** 2 < 1 && !(a > 0 && Math.abs(b) < .6)) p.put(x + a, y + b, RAMP.leaf, .7 - b * .15); if (i % 3 === 0) p.flower(x, y, 1, [245, 180, 210]); }
      } });
      const oak = thing(112, 338, 230, 300, (p, c, b) => {
        p.trunk(c, b, 200, 25, 15, RAMP.bark, { moss: RAMP.meadow, bend: 7, flare: 1.25 });
        for (const [dx, dy, l] of [[-78, -196, 6], [74, -205, 6], [-52, -238, 5], [48, -250, 5]]) p.limb(c, b - 140, c + dx, b + dy, l, 2, RAMP.bark, -8);
        for (let y = 0; y < 40; y++) for (let x = -14; x <= 14; x++) if ((x / 12) ** 2 + ((y - 20) / 20) ** 2 < 1) { const e = (x / 12) ** 2 + ((y - 20) / 20) ** 2; p.put(c + 1 + x, b - 8 - y, e > .72 ? RAMP.bark : ramp('140f1c 2a1a26 5a3427 9a5a30'), e > .72 ? .85 - (x + 12) / 40 : .5 - y / 46, .5); }
        for (const [x, y, a, d, l] of [[0, -205, 92, 38, -.06], [-62, -192, 42, 27, 0], [62, -198, 42, 27, -.1], [-30, -236, 50, 29, .07], [34, -244, 46, 27, .02], [0, -262, 38, 20, .1]]) p.foliage(c + x, b + y, a, d, RAMP.leaf, { lift: l, clump: 7 });
        for (let i = 0; i < 16; i++) { const x = c + rr(-86, 86), y = b - rr(164, 180); for (let j = 0; j < rr(10, 28); j++) p.put(x + Math.sin(j / 4), y + j, RAMP.leaf, .45 - j / 90); }
      }, { sway: 1, tap: 'leaves', leaf: '#a5c75e', halo: [1, -27, 24, '#ffb765'] });
      const things = [oak, TREE(30, 292, 128, RAMP.leafB), TREE(214, 284, 116, RAMP.bloom, { leaf: '#f7cbd9' }), TREE(312, 290, 134, RAMP.leaf), TREE(384, 283, 112, RAMP.leafB), TREE(446, 292, 138, RAMP.gold, { leaf: '#f2c762' }), TREE(540, 296, 146, RAMP.bloom, { leaf: '#f7cbd9' }),
        T.shrooms(168, 350, ramp('1b5f78 258f9a 48c4bd 9cf0dc'), (r, g, b) => g > 135 && r < 175), T.shrooms(58, 372, ramp('1b5f78 258f9a 48c4bd 9cf0dc'), (r, g, b) => g > 135 && r < 175), T.shrooms(372, 322, ramp('5b3f9c 8a62cc bf98ee ecd6ff'), (r, g, b) => b > 195 && g < 220), T.shrooms(516, 330, ramp('5b3f9c 8a62cc bf98ee ecd6ff'), (r, g, b) => b > 195 && g < 220),
        T.bush(16, 334, RAMP.leaf), T.bush(352, 350, RAMP.leafB), T.bush(530, 404, RAMP.leaf, 1.2), T.fern(150, 372, 17), T.fern(338, 396, 19), T.fern(30, 420, 24), T.fern(408, 306, 13), T.rock(336, 334, 36, 23, RAMP.stone, RAMP.meadow), T.rock(140, 440, 44, 26, RAMP.stone, RAMP.meadow)];
      const spots = [['sunbell', 192, 398], ['sunbell', 92, 396], ['sunbell', 322, 374], ['sunbell', 366, 418], ['sunbell', 22, 384], ['sunbell', 500, 398], ['moonpetal', 128, 402], ['moonpetal', 340, 442], ['moonpetal', 184, 432], ['moonpetal', 62, 432], ['moonpetal', 306, 408], ['moonpetal', 420, 404]];
      return { far, mid, ground: g, things, spots };
    },
  },
  coastal: {
    name: 'Coastal', label: 'Pearl Cove', sound: { low: 700, q: .3, vol: .1, note: 523.3, waves: true }, leaf: '#a6cc6c', firefly: '#9affe2',
    sky: { top: '#2f8fdc', mid: '#82cdf0', hor: '#dcf6ee' }, water: '#22a0b4', water2: '#5fd6c4', waterY: [250, 442], mirror: 250, day: 'seapink', night: 'tidestar', surf: true,
    ruin: { name: 'The Tide Bell', broken: 'A drowned bell, green with salt, tipped from its frame.', effect: 'The sea glows with every wave at night, and the bell calls light into the shallows.', done: 'The bell rings again. The waves carry its light at night.', x: 470, y: 392 },
    paint() {
      reseed(31); const far = new Paint(W, H), mid = new Paint(W, H);
      const isle = ramp('5d93b4 76aabf 95c3c6 b9dacd');
      for (const [x, w, h] of [[70, 74, 26], [330, 120, 34], [505, 60, 44]]) { far.mesa(x, 251, w * .3, w * .6, h, isle, { cliff: .5 }); far.foliage(x, 251 - h, w * .3, 6, isle, { clump: 4 }); }
      const stack = (x, y, w, h) => { mid.mesa(x, y, w * .42, w * .55, h, RAMP.cliff, { cliff: .18 }); mid.foliage(x, y - h + 1, w * .4, 7, RAMP.palm, { clump: 4, fill: 3 }); for (let i = 0; i < 7; i++) { const a = x + rr(-w * .35, w * .35); for (let j = 0; j < rr(6, 20); j++) mid.put(a + Math.sin(j / 3), y - h + 3 + j, RAMP.palm, .5 - j / 70); } };
      stack(96, 268, 56, 104); stack(162, 262, 30, 62); stack(300, 264, 44, 84); stack(470, 272, 66, 122); stack(408, 263, 26, 50);
      for (let x = 100; x < 166; x++) { const t = (x - 100) / 66, y = 178 + t * 34 - Math.sin(t * 3.14) * 17; for (let i = 0; i < 17; i++) mid.put(x, y + i, i < 3 ? RAMP.palm : RAMP.cliff, .82 - i * .035 + (fbm(x / 4, i / 3) - .5) * .5); }
      const shore = x => 352 + Math.sin(x / 62) * 12 + (noise(x / 26, 1) - .5) * 9;
      const pools = [oval(152, 430, 34, 11), oval(318, 424, 40, 12)], water = (x, y) => y < shore(x) ? 1 : Math.max(...pools.map(f => f(x, y)));
      const g = ground({ seed: 41, top: () => 330, water: (x, y) => y < shore(x) ? 1 : Math.max(...pools.map(f => f(x, y))) , ramp: RAMP.sand, bank: RAMP.cliff, shore: ramp('b98a70 cba07e d9b48c'), blades: 0, extra: p => {
        for (let x = 0; x < W; x++) for (let y = shore(x) | 0; y < shore(x) + 9; y++) if (p.has(x, y)) p.put(x, y, ramp('a37a68 b98f74 cfa884 e0bf95'), .2 + (y - shore(x)) / 10, .8);
        for (let i = 0; i < 260; i++) { const x = rr(0, W), y = rr(372, 520); if (water(x, y) < -.08) p.put(x, y, pick([RAMP.shell, RAMP.stone, RAMP.sand]), rr(.3, 1)), p.put(x + 1, y, RAMP.sand, .15); }
        for (let i = 0; i < 9; i++) { const x = rr(10, W - 10), y = rr(384, 470); if (water(x, y) > -.1) continue; for (let a = 0; a < 5; a++) for (let q = 0; q < 5; q++) { p.put(x + Math.cos(a * 1.257) * q, y + Math.sin(a * 1.257) * q * .7, RAMP.shell, .75 - q * .1); p.put(x + Math.cos(a * 1.257) * q + 1, y + Math.sin(a * 1.257) * q * .7, RAMP.shell, .5 - q * .08); } }
        for (const [cx, cy, rx, ry] of [[152, 430, 34, 11], [318, 424, 40, 12]]) for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + rr(-.1, .1); p.rock(cx + Math.cos(a) * rx * 1.08, cy + Math.sin(a) * ry * 1.2 + 4, rr(8, 18), rr(5, 11), RAMP.cliff, { cap: R() < .4 ? RAMP.palm : null }); }
      } });
      const palm = (x, y, h, lean) => thing(x, y, 130, h + 50, (p, c, b) => {
        const tx = c + lean, ty = b - h; for (let i = 0; i < h; i++) { const t = i / h, px = c + lean * t * t, w = 4.6 - t * 2 + Math.exp(-i / 6) * 3; for (let k = -w; k <= w; k++) p.put(px + k, b - i, RAMP.dirt, .9 - (k / w + 1) * .36 - (i % 6 < 1.4 ? .25 : 0), .3); }
        for (const [a, L] of [[-2.9, 50], [-.2, 50], [-2.45, 46], [-.7, 46], [-1.9, 38], [-1.25, 38], [2.75, 38], [.4, 38]]) for (let i = 0; i < L; i++) { const t = i / L, px = tx + Math.cos(a) * i, py = ty + Math.sin(a) * i * .8 + t * t * 34, l = Math.sin(t * 2.9 + .2) * 11; for (let j = 0; j < l; j++) { p.put(px + j * .25 * Math.sign(Math.cos(a)), py + j, RAMP.palm, .78 - j / 17 - (a > -1.5 && a < 1.5 ? .12 : 0) - (i % 3 === 0 ? .22 : 0), .3); } p.put(px, py, RAMP.palm, .95); }
        for (const d of [-4, 1, 5]) p.clump(tx + d, ty + 5, 3.5, RAMP.dirt, .45);
      }, { sway: 1, tap: 'leaves', leaf: '#a6cc6c' });
      const things = [palm(34, 408, 128, 26), palm(12, 432, 96, -10), palm(236, 388, 104, -20), palm(392, 396, 122, 22), palm(540, 414, 134, -30), T.rock(168, 372, 42, 27, RAMP.cliff, RAMP.palm), T.rock(194, 378, 24, 15, RAMP.cliff), T.rock(374, 366, 38, 26, RAMP.cliff), T.rock(520, 378, 36, 22, RAMP.cliff, RAMP.palm),
        T.tuft(58, 418, 17, RAMP.palm), T.tuft(214, 402, 15, RAMP.palm), T.tuft(258, 396, 13, RAMP.palm), T.tuft(414, 412, 17, RAMP.palm), T.tuft(236, 456, 18, RAMP.palm),
        T.crystals(134, 398, ramp('a84f7c e07a94 ffb0a8 ffe0d0 ffffff'), ramp('1c6f8a 2fa8ae 74dccb d2ffee'), '#ff9fb0'), T.crystals(346, 402, ramp('1c6f8a 2fa8ae 74dccb d2ffee'), ramp('a84f7c e07a94 ffb0a8 ffe0d0 ffffff'), '#74f0d8'),
        thing(276, 446, 60, 40, (p, c, b) => { for (let y = 0; y < 32; y++) for (let x = -26; x <= 26; x++) { const a = Math.atan2(-y, x), q = Math.hypot(x, y); const e = 27 + Math.sin(a * 14) * 1.6; if (q > e || y < 1) continue; p.put(c + x, b - y, RAMP.shell, .35 + q / 42 - x / 110 + Math.cos(a * 14) * .17, .3); } }, { tap: 'crystal', glow: shine((r, g) => g > 225), halo: [0, -12, 24, '#ffc8c0'] })];
      const spots = [['seapink', 74, 440], ['seapink', 196, 420], ['seapink', 366, 440], ['seapink', 250, 414], ['seapink', 26, 446], ['seapink', 508, 420], ['tidestar', 112, 444], ['tidestar', 226, 442], ['tidestar', 330, 452], ['tidestar', 178, 398], ['tidestar', 54, 404], ['tidestar', 430, 430]];
      return { far, mid, ground: g, things, spots };
    },
  },
  alpine: {
    name: 'Alpine', label: 'Starfall Heights', sound: { low: 260, q: .9, vol: .09, note: 659.3 }, leaf: '#ffffff', firefly: '#bfe0ff', snow: true,
    sky: { top: '#3a78d0', mid: '#84b8ee', hor: '#e0effa' }, water: '#3f86c4', water2: '#23579a', waterY: [290, 372], mirror: 290, day: 'snowcup', night: 'frostlily',
    ruin: { name: 'The Aurora Stone', broken: 'Shattered crystal, grey as ash. Something hums underneath.', effect: 'The northern lights cross the sky every night.', done: 'The stone hums. The northern lights return every night.', x: 466, y: 390 },
    paint() {
      reseed(51); const far = new Paint(W, H), mid = new Paint(W, H);
      far.peaks([[40, 176, .8], [150, 128, 1.15], [236, 172, .85], [330, 138, 1.05], [430, 170, .9], [540, 150, .95]], 300, ramp('4d6296 6379a8 8296bd a8b8d2'), ramp('7f97c8 9fb4da c1d2ea e2edf8 ffffff'), { snow: .5, reach: 150 });
      mid.peaks([[10, 226, .5], [120, 246, .42], [250, 232, .5], [370, 244, .4], [470, 222, .5], [560, 236, .5]], 296, ramp('34497c 48608f 647da6 8ea4c2'), RAMP.snow, { snow: .42, reach: 90 });
      for (let i = 0; i < 74; i++) { const x = rr(0, W), y = 280 + i / 74 * 13; mid.pine(x, y, rr(20, 36), rr(10, 15), ramp('1c3a5c 28506c 3b6b7c 5c8c90'), true); }
      const lake = x => 356 + Math.sin(x / 48) * 8 + (noise(x / 20, 4) - .5) * 9;
      const water = (x, y) => y < lake(x) && y > 290 ? 1 : -1;
      const g = ground({ seed: 61, top: x => lake(x), water: null, ramp: RAMP.snow, bank: RAMP.slate, blades: 0, extra: p => {
        for (let x = 0; x < W; x++) { const l = lake(x) | 0; for (let i = 0; i < 5; i++) p.put(x, l + i, i < 2 ? RAMP.snow : RAMP.slate, i < 2 ? .95 : .5 - i * .06 + (hash(x >> 1, i) - .5) * .3); }
        const pts = []; for (let i = 0; i < 5200; i++) pts.push([rr(0, W), rr(364, 560)]); pts.sort((a, b) => a[1] - b[1]);
        for (const [x, y] of pts) if (fbm(x / 30, y / 13) > .53) p.blade(x, y, rr(3, 7), RAMP.meadow, rr(.2, .55), rr(-2, 2));
        for (let i = 0; i < 260; i++) { const x = rr(0, W), y = rr(374, 500); if (fbm(x / 30, y / 13) > .56) p.flower(x, y, rr(3, 6), pick([[170, 180, 250], [250, 250, 255], [230, 170, 225]])); }
        for (let i = 0; i < 20; i++) { const x = rr(0, W); p.rock(x, lake(x) + rr(3, 9), rr(8, 22), rr(6, 12), RAMP.slate, { cap: RAMP.snow }); }
      } });
      const fall = thing(238, 352, 108, 156, (p, c, b) => { p.rock(c, b, 100, 146, RAMP.slate, { cap: RAMP.snow, pow: 4, facets: 90 }); p.rock(c - 38, b, 34, 58, RAMP.slate, { cap: RAMP.snow }); p.rock(c + 36, b, 36, 74, RAMP.slate, { cap: RAMP.snow }); p.pine(c - 34, b - 100, 34, 20, RAMP.pine, true); p.pine(c + 33, b - 108, 40, 22, RAMP.pine, true); }, { fall: { x: 0, top: -140, w: 9 }, tap: 'stone' });
      const things = [fall, T.pine(26, 384, 148, 62, true), T.pine(70, 372, 104, 46, true), T.pine(4, 404, 118, 54, true), T.pine(152, 376, 88, 40, true), T.pine(336, 374, 112, 48, true), T.pine(372, 384, 146, 60, true), T.pine(532, 384, 140, 58, true), T.pine(556, 402, 110, 50, true), T.pine(412, 370, 82, 38, true),
        T.crystals(112, 396, RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(308, 402, RAMP.violet, RAMP.ice, '#c4a0ff'), T.crystals(524, 416, RAMP.ice, RAMP.violet, '#86c8ff'), T.rock(186, 394, 46, 30, RAMP.slate, RAMP.snow), T.rock(50, 440, 52, 30, RAMP.slate, RAMP.snow), T.rock(398, 420, 40, 24, RAMP.slate, RAMP.snow), T.tuft(140, 420, 12, RAMP.meadow), T.tuft(270, 414, 12, RAMP.meadow), T.tuft(352, 432, 14, RAMP.meadow)];
      const spots = [['snowcup', 92, 424], ['snowcup', 218, 412], ['snowcup', 166, 440], ['snowcup', 346, 408], ['snowcup', 296, 436], ['snowcup', 504, 436], ['frostlily', 132, 446], ['frostlily', 246, 442], ['frostlily', 72, 402], ['frostlily', 326, 448], ['frostlily', 200, 446], ['frostlily', 430, 440]];
      return { far, mid, ground: g, things, spots };
    },
  },
  mesa: {
    name: 'Mesa', label: 'Emberstone Canyon', sound: { low: 330, q: .4, vol: .06, note: 440 }, leaf: '#fbe3b0', firefly: '#ffcf8a', dust: true,
    sky: { top: '#2f86c8', mid: '#8cc8dc', hor: '#fce4bc' }, water: '#1fa39c', water2: '#0f6478', waterY: [352, 420], mirror: 352, day: 'emberpoppy', night: 'dusklamp',
    ruin: { name: 'The Rain Totem', broken: 'One carved face, half buried. Its eyes are shut tight.', effect: 'Soft rain drifts through at dawn and dusk, and night flowers open early.', done: 'All three faces wake. Soft rain comes at dawn and dusk.', x: 468, y: 384 },
    paint() {
      reseed(71); const far = new Paint(W, H), mid = new Paint(W, H);
      const hz = ramp('9a6a86 b98290 d59c98 ebbba6 f8d8ba'), hz2 = ramp('6a3350 95485a be6458 de8a62 f2b47c');
      for (const [x, a, b, h] of [[46, 34, 62, 92], [150, 17, 40, 70], [262, 48, 84, 108], [392, 22, 46, 84], [506, 44, 76, 100]]) far.mesa(x, 278, a, b, h, hz);
      for (const [x, a, b, h] of [[88, 40, 76, 134], [330, 30, 62, 118], [478, 46, 84, 146], [206, 11, 34, 86]]) mid.mesa(x, 292, a, b, h, hz2);
      for (let x = 0; x < W; x++) for (let y = 272 + noise(x / 30, 2) * 12 | 0; y < H; y++) mid.put(x, y, hz2, .62 + (fbm(x / (12 + (y - 272) / 6), y / (3 + (y - 272) / 30)) - .5) * .5, .7);
      const pond = oval(262, 384, 74, 23);
      const g = ground({ seed: 81, top: x => 284 + noise(x / 34, 8) * 9, water: pond, ramp: RAMP.dune, bank: RAMP.red, shore: RAMP.cactus, blades: 0, extra: p => {
        for (let i = 0; i < 90; i++) { let x = rr(0, W), y = rr(300, 520), a = rr(0, 6.28); for (let j = 0; j < rr(10, 34); j++) { x += Math.cos(a); y += Math.sin(a) * .4; a += rr(-.4, .4); if (pond(x, y) < -.3) { p.put(x, y, RAMP.dune, .02, .2); p.put(x, y + 1, RAMP.dune, .85, .2); } } }
        for (let i = 0; i < 130; i++) { const x = rr(0, W), y = rr(300, 520); if (pond(x, y) < -.3) p.rock(x, y, rr(3, 10), rr(2, 6), RAMP.red); }
        for (let i = 0; i < 1500; i++) { const a = rr(0, 6.283), q = rr(1.08, 1.5), x = 262 + Math.cos(a) * 74 * q, y = 384 + Math.sin(a) * 23 * q; if (pond(x, y) < -.03 && pond(x, y - 4) < 0) p.blade(x, y, rr(3, 8), RAMP.cactus, rr(.25, .6), rr(-2, 2)); }
        for (let i = 0; i < 60; i++) { const x = rr(0, W), y = rr(300, 520); if (pond(x, y) < -.4) p.tuft(x, y, rr(4, 8), RAMP.gold, .45); }
      } });
      const saguaro = (x, y, h) => thing(x, y, 64, h + 8, (p, c, b) => { const col = (cx, y0, L, w) => { for (let i = 0; i < L; i++) { const ww = i > L - w ? Math.sqrt(Math.max(0, w * w - (i - L + w) ** 2)) : w; for (let k = -ww; k <= ww; k++) p.put(cx + k, y0 - i, RAMP.cactus, .82 - (k / w + 1) * .36 + (((k + 20) | 0) % 3 === 0 ? -.2 : 0), .2); } };
        col(c, b, h, 6); for (const [s, q, L] of [[-1, .34, .34], [1, .48, .3]]) { const y0 = b - h * q; for (let i = 0; i < 17; i++) for (let k = -4; k <= 4; k++) p.put(c + s * (i + 3), y0 + k, RAMP.cactus, .7 - (k + 4) * .07, .2); col(c + s * 18, y0 + 4, h * L, 4); p.flower(c + s * 18, y0 - h * L + 4, 1, [250, 150, 160]); } p.flower(c, b - h, 1, [255, 200, 120]); }, { tap: 'stone' });
      const arch = thing(98, 348, 190, 150, (p, c, b) => { for (let y = 0; y < 146; y++) for (let x = -90; x <= 90; x++) { const n = (fbm((x + 300) / 13, y / 11) - .5) * 15, o = Math.hypot(x / 86, y / 138) + n / 95, i = Math.hypot((x - 6) / 47, y / 94) + n / 60; if (o > 1 || i < 1) continue; const st = (noise(y / 4.4, 7) - .5) * .5 + (noise(y / 1.5, 3) - .5) * .18, inn = clamp((1.25 - i) * 2.4); p.put(c + x, b - y, RAMP.red, .62 - x / 260 + st + (fbm(x / 4, y / 24) - .5) * .45 + (o > .93 && y > 60 ? .2 : 0) - inn * .42 * (x < 0 ? 1 : .15), .4); } }, { tap: 'stone' });
      const things = [arch, saguaro(20, 372, 84), saguaro(210, 356, 66), saguaro(352, 372, 92), saguaro(538, 386, 88), saguaro(402, 334, 48), T.rock(172, 380, 44, 27, RAMP.red), T.rock(380, 352, 54, 40, RAMP.red), T.rock(520, 344, 60, 46, RAMP.red), T.rock(46, 440, 52, 28, RAMP.red), T.rock(340, 442, 36, 20, RAMP.red),
        T.tuft(196, 398, 16, RAMP.cactus), T.tuft(330, 402, 17, RAMP.cactus), T.tuft(250, 414, 13, RAMP.cactus), T.bush(300, 366, RAMP.cactus, .8), T.bush(136, 392, RAMP.bloom, .8),
        T.crystals(80, 384, ramp('8c2f4a c85050 f58a5a ffd08a fff4d0'), RAMP.violet, '#ff9a5a'), T.crystals(388, 408, RAMP.violet, ramp('8c2f4a c85050 f58a5a ffd08a fff4d0'), '#c89aff'), T.crystals(512, 420, ramp('8c2f4a c85050 f58a5a ffd08a fff4d0'), RAMP.violet, '#ff9a5a')];
      const spots = [['emberpoppy', 112, 418], ['emberpoppy', 214, 430], ['emberpoppy', 364, 406], ['emberpoppy', 304, 424], ['emberpoppy', 26, 410], ['emberpoppy', 500, 398], ['dusklamp', 160, 428], ['dusklamp', 262, 444], ['dusklamp', 320, 398], ['dusklamp', 78, 440], ['dusklamp', 186, 446], ['dusklamp', 424, 424]];
      return { far, mid, ground: g, things, spots };
    },
  },
};
