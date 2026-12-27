// Mesa: Emberstone Canyon. Two layered canyon walls with a slot between them, a great carved drum of rock, an old town in an alcove and a green shelf high in the red.
LAND.mesa = () => {
  const p = new Paint(W, CRUST + 12 - LAND_TOP, 0, LAND_TOP), lit = litPaint(p), D = RAMP.dune, RR = RAMP.red, CA = RAMP.cactus, GO = RAMP.gold;
  const plum = ramp('3a1a38 5a2944 7f3d4e a85d56 cf8a68 eebd8c'), pale = ramp('7c4a4c a8695a cd8f6a e6b684 f6d9a8 fff0cc'), worn = ramp('b87850 d09868 e8bc88 f8dcac fdeccb');
  const paint = (x, y) => { const t = y + (noise(x / 60, 3) - .5) * 12 - x * .03, k = ((t % 118) + 118) % 118; return k < 11 ? pale : k > 58 && k < 74 ? plum : k > 88 && k < 92 ? pale : null; }; // bands of colour that run through the whole canyon
  const land = (f, d, o) => terrace(p, { f, d, top: D, face: RR, mat: 'strata', drip: 0, bands: paint, path: worn, rough: 4, ...o });
  const tufts = (T0, n) => { for (let i = 0; i < n; i++) { const x = rr(Math.max(0, T0.x0) + 10, Math.min(W, T0.x1) - 10); p.tuft(x, T0.y(x, rr(.05, .3)), rr(3, 7), pick([GO, CA, GO]), .42); } };
  reseed(4001);

  // the far wall of the canyon, pale with distance
  const farR = hazed(RR, '#d59c98', .42), farD = hazed(D, '#ebbba6', .4);
  terrace(p, { f: [[170, -30], [214, 4], [250, 64], [276, 160], [300, 60], [340, 0], [420, -20], [500, 10], [560, -10], [600, -20]], d: 10, top: farD, face: farR, mat: 'strata', drip: 0, rough: 7, foot: 420 });

  // the left wall: the rim, the ledge under it, and the Hanging Oasis
  const R1 = land([[-5, -194], [60, -204], [140, -198], [186, -186], [206, -130], [214, -70]], [[-5, 28], [186, 26]]);
  const rimd = land([[14, -120], [60, -128], [110, -118]], 12, { under: 20, bands: null, path: null });
  const R2 = land([[-5, -74], [70, -66], [130, -78], [190, -72], [214, -40], [226, 10]], 30);
  const z1 = trail(p, [[28, -80], [70, -112], [120, -152], [166, -196]], { mat: 'strata', top: worn, face: RR, w: 11, h: 8, steps: 7 });
  const cave1 = hollow(p, { roof: [[36, 24], [46, -14], [90, -32], [142, -20], [160, 26]], floor: [[36, 28], [160, 28]], d: 10, wall: ramp('2a1230 552338 8c3e40 c4704a eeaa66 ffdc9a'), floorR: CA, floorV: .4, mat: 'strata', rim: D, lit, light: [98, 4, 60] });
  const OA = land([[-5, 58], [60, 64], [130, 60], [190, 50], [224, 70], [240, 120]], [[-5, 46], [190, 40]], { top: ramp('2c5a42 47804c 7ba458 b9c46c e6d88c f6eab0'), grass: 1.6, blade: CA, drip: 9 });
  pool(p, 96, 38, 58, 11, ramp('0f6478 1a8f94 3cc0ac 8fe8cc e4fcdc'), CA);
  vines(p, 6, 200, x => OA.f(x) + 2, 26, 46, CA, .45);

  const L4 = land([[-5, 196], [60, 188], [140, 196], [196, 208], [226, 244]], 34);
  const z2 = trail(p, [[132, 190], [170, 150], [204, 110], [220, 74]].sort((a, b) => a[0] - b[0]), { mat: 'strata', top: worn, face: RR, w: 11, h: 8, steps: 7 });
  const store = hollow(p, { roof: [[18, 168], [28, 132], [64, 118], [104, 134], [116, 170]], floor: [[18, 172], [116, 174]], d: 12, wall: ramp('2a1230 552338 8c3e40 c4704a eeaa66 ffdc9a'), floorR: D, floorV: .42, mat: 'strata', rim: D, lit, light: [66, 158, 50] });
  for (const [x, h] of [[36, 13], [48, 17], [92, 15]]) for (let j = 0; j < h; j++) { const w = 5.4 * Math.sin((j + 2) / (h + 2) * 2.7) + 1; for (let k = -w; k <= w; k++) p.put(x + k, 170 - j, j % 6 === 3 ? pale : RR, .8 - k / w * .3); }
  const L5 = land([[-5, 304], [60, 296], [120, 308], [170, 338], [204, 380], [214, 404]], [[-5, 38], [120, 34], [204, 12]]);
  const z3 = trail(p, [[28, 194], [58, 240], [96, 280], [128, 308]], { mat: 'strata', top: worn, face: RR, w: 11, h: 8, steps: 7 });

  // the right wall: the hoodoo rim, the alcove town, and the lower terrace
  const W1 = land([[556, 30], [574, -30], [600, -60], [660, -68], [725, -58]], [[556, 8], [610, 32], [725, 32]]);
  const W2 = land([[500, 214], [560, 196], [640, 200], [725, 188]], 36);
  const town = hollow(p, { roof: [[560, 176], [566, 90], [590, 34], [640, 16], [694, 22], [725, 44]], floor: [[560, 180], [725, 174]], d: 16, wall: ramp('2a1230 4c1f3c 7c3442 b45a48 e08a5a f6c48a'), floorR: D, floorV: .42, mat: 'strata', rim: D, lit, light: [650, 130, 96] });
  const house = (x, y, w, h, doorsAt, r = pale) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.put(x + i, y - j, r, .74 - i / w * .34 + (fbm((x + i) / 4, (y - j) / 3) - .5) * .4 - (j % 7 === 0 ? .1 : 0) - (j < 3 ? .12 : 0) + (j > h - 3 ? .16 : 0), .4); for (let k = 0; k < 4; k++) for (let j = 0; j < h; j++) p.dim(x + w + k, y - j, .72 + k * .05); for (let i = 3; i < w - 2; i += 6) { p.put(x + i, y - h + 4, RR, .1); p.put(x + i, y - h + 3, D, .9); } for (const [dx, dy, a, b] of doorsAt) for (let j = 0; j < b; j++) for (let i = -a; i <= a; i++) { const X = x + dx + i, Y = y - dy - j, edge = Math.abs(i) === a || j === b - 1; p.rgb(X, Y, edge ? [90, 38, 50] : [255, 196 - j * 5, 96 - j * 3]); if (!edge) lit.copy(p, X, Y); } };
  house(618, 104, 34, 42, [[10, 6, 3, 10], [25, 20, 3, 8]]); house(656, 100, 26, 56, [[13, 34, 3, 9], [8, 10, 2, 8]], RR); house(686, 112, 40, 40, [[12, 8, 3, 10], [30, 18, 3, 8]]);
  house(580, 150, 36, 38, [[12, 0, 4, 13], [28, 18, 3, 8]]); house(620, 156, 42, 50, [[12, 26, 3, 9], [28, 0, 4, 15]], RR); house(668, 154, 34, 36, [[16, 0, 4, 13]]); 
  for (const [x, y, h] of [[642, 108, 30], [610, 114, 22]]) { for (const s of [-3, 3]) for (let j = 0; j < h; j++) p.put(x + s, y + j - 2, RAMP.dirt, .9); for (let j = 2; j < h; j += 5) for (let k = -3; k < 4; k++) p.put(x + k, y + j - 2, RAMP.dirt, .75); }
  const W3 = land([[478, 366], [510, 330], [570, 306], [650, 312], [725, 296]], [[478, 10], [570, 38], [725, 40]]);

  // the Drum: a round tower of rock with a wide ramp cut round it
  const cx = 384, rings = [];
  const ring = (hw, a, b, d, o = {}) => { const f = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1; f.push([cx + u * hw, lerp(a, b, i / 12) + Math.sqrt(1 - u * u) * 9 - 6 + (Math.abs(u) === 1 ? 6 : 0)]); } const T0 = terrace(p, { f, d, top: worn, face: RR, mat: 'strata', drip: 0, bands: paint, rough: 3, lift: 0, ...o }); for (let x = cx - hw; x < cx + hw - 11; x++) { const u = (x - cx) / hw, sh = u > 0 ? 1 - u * u * .5 : 1 + 0 * u; if (sh < 1) for (let y = T0.f(x) + 3 | 0; y < CRUST; y++) p.dim(x, y, sh, sh + .06); } rings.push(T0); return T0; };
  const C0 = ring(62, -150, -150, 26, { path: worn, top: D });
  const C1 = ring(80, -66, -100, 20), C2 = ring(98, -18, 30, 22), C3 = ring(114, 128, 82, 24), C4 = ring(128, 178, 224, 26), C5 = ring(142, 326, 278, 28);
  const j0 = trail(p, [[430, -140], [446, -126], [458, -104]], { mat: 'strata', top: worn, face: RR, w: 10, h: 6, steps: 5 }), j1 = trail(p, [[296, -20], [304, -42], [312, -66]], { mat: 'strata', top: worn, face: RR, w: 10, h: 6, steps: 5 }), j2 = trail(p, [[462, 34], [474, 56], [484, 80]], { mat: 'strata', top: worn, face: RR, w: 10, h: 6, steps: 5 }), j3 = trail(p, [[262, 176], [272, 152], [282, 130]], { mat: 'strata', top: worn, face: RR, w: 10, h: 6, steps: 5 }), j4 = trail(p, [[490, 230], [502, 252], [510, 274]], { mat: 'strata', top: worn, face: RR, w: 10, h: 6, steps: 5 });
  // carved suns and lamps on the drum
  lit.rects.push([372, -4, 397, 21], [342, 152, 363, 173], [407, 245, 434, 272]);
  for (const [x, y, r] of [[384, 8, 11], [352, 162, 9], [420, 258, 12]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = Math.hypot(i, j), a = Math.atan2(j, i), ray = q > r * .62 && Math.cos(a * 8) > .1, core = q < r * .42; if (q > r || !(ray || core || Math.abs(q - r * .55) < .8)) continue; p.rgb(x + i, y + j, core ? [255, 206, 120] : [246, 150, 84]); lit.copy(p, x + i, y + j); }
  const hut = hollow(p, { roof: [[330, 322], [338, 296], [360, 286], [384, 296], [392, 324]], floor: [[330, 326], [392, 328]], d: 8, wall: ramp('2a1230 552338 8c3e40 c4704a eeaa66 ffdc9a'), floorR: D, mat: 'strata', rim: D, lit, light: [362, 316, 40] });

  // the Needle Arch from the left wall to the top of the drum
  tube(p, [[184, -78], [214, -126], [262, -164], [306, -166], [334, -152]], 13, 9, RR, { moss: D, tip: 12 });

  // the canyon floor
  const pond = oval(300, 438, 60, 17), lip = via([[0, 404], [90, 408], [170, 400], [220, 378], [250, 366], [276, 368], [300, 394], [390, 400], [470, 388], [560, 372], [650, 362], [720, 358]], 10);
  ground({ on: p, bottom: CRUST + 12, seed: 81, top: x => lip(x) + noise(x / 12, 8) * 4, water: pond, ramp: D, bank: RR, shore: CA, blades: 0, extra: () => {
    for (let i = 0; i < 90; i++) { let x = rr(0, W), y = rr(400, 512), a = rr(0, 6.28); for (let j = 0; j < rr(10, 34); j++) { x += Math.cos(a); y += Math.sin(a) * .4; a += rr(-.4, .4); if (y > lip(x) + 6 && pond(x, y) < -.3) { p.put(x, y, D, .02, .2); p.put(x, y + 1, D, .85, .2); } } }
    for (let i = 0; i < 120; i++) { const x = rr(0, W), y = rr(404, 512); if (y > lip(x) + 8 && pond(x, y) < -.3) p.rock(x, y, rr(3, 10), rr(2, 6), RR); }
    for (let i = 0; i < 1500; i++) { const a = rr(0, 6.283), q = rr(1.08, 1.5), x = 300 + Math.cos(a) * 60 * q, y = 438 + Math.sin(a) * 17 * q; if (pond(x, y) < -.03 && pond(x, y - 4) < 0 && y > lip(x) + 3) p.blade(x, y, rr(3, 8), CA, rr(.25, .6), rr(-2, 2)); }
    for (let i = 0; i < 70; i++) { const x = rr(0, W), y = rr(400, 512); if (y > lip(x) + 6 && pond(x, y) < -.4) p.tuft(x, y, rr(4, 8), GO, .45); }
  } });
  for (const T0 of [R1, R2, L4, L5, W1, W2, W3]) tufts(T0, 9);

  const pt = (T0, x, q) => at(T0, x, q);
  const saguaro = (x, y, h) => thing(x, y, 64, h + 8, (q, c, b) => { const z = clamp(h / 80, .6, 1), col = (X, y0, L, w) => { for (let i = 0; i < L; i++) { const ww = i > L - w ? Math.sqrt(Math.max(0, w * w - (i - L + w) ** 2)) : w; for (let k = -ww; k <= ww; k++) q.put(X + k, y0 - i, CA, .82 - (k / w + 1) * .36 + (((k + 20) | 0) % 3 === 0 ? -.2 : 0), .2); } };
    col(c, b, h, 6 * z); for (const [s, u, L] of [[-1, .34, .34], [1, .48, .3]]) { const y0 = b - h * u; for (let i = 0; i < 17 * z; i++) for (let k = -4 * z; k <= 4 * z; k++) q.put(c + s * (i + 3), y0 + k, CA, .7 - (k + 4) * .07, .2); col(c + s * 18 * z, y0 + 4, h * L, 4 * z); q.flower(c + s * 18 * z, y0 - h * L + 4, 1, [250, 150, 160]); } q.flower(c, b - h, 1, [255, 200, 120]); }, { tap: 'stone' });
  const hoodoo = (x, y, h, w, cap) => thing(x, y, w * 3.4, h + 26, (q, c, b) => { const s = x; for (let i = 0; i < h; i++) { const t = i / h, hw = w * (.62 + .7 * Math.pow(1 - t, 2.2) + (noise(i / 6, s) - .5) * .5); for (let k = -hw; k <= hw; k++) q.put(c + k, b - i, i % 23 < 5 ? pale : t > .62 ? plum : RR, .82 - (k / hw + 1) * .32 + (noise(i / 2.6, s) - .5) * .34, .35); } q.rock(c + (cap ? 2 : 0), b - h + 5, w * (cap || 2.7), w * 1.15 + 6, plum, { pow: 3 }); }, { tap: 'stone' });
  const datePalm = (x, y, h, lean) => thing(x, y, 90, h + 30, (q, c, b) => { const tx = c + lean, ty = b - h; for (let i = 0; i < h; i++) { const t = i / h; for (let k = -2; k <= 2; k++) q.put(c + lean * t * t + k, b - i, RAMP.dirt, .75 - k * .12 - (i % 5 < 1 ? .25 : 0), .3); } for (const [a, m] of [[-2.9, 27], [-.2, 27], [-2.3, 25], [-.85, 25], [2.7, 20], [.4, 20], [-1.57, 17]]) for (let i = 0; i < m; i++) { const t = i / m, l = Math.sin(t * 2.9 + .2) * 6; for (let j = 0; j < l; j++) q.put(tx + Math.cos(a) * i, ty + Math.sin(a) * i * .8 + t * t * 18 + j, CA, .9 - j / 10 - (i % 3 === 0 ? .2 : 0), .3); } }, { sway: 1, tap: 'leaves', leaf: '#9cc67c' });
  const cairn = thing(...pt(R1, 96, .4), 74, 92, (q, c, b) => { q.rock(c, b, 26, 22, RR, { pow: 5 }); q.rock(c + 3, b - 18, 14, 16, plum, { pow: 5 }); q.rock(c - 1, b - 28, 58, 34, RR, { facets: 26, pow: 3 }); q.rock(c + 5, b - 58, 28, 17, pale, { pow: 3 }); q.rock(c + 2, b - 73, 13, 10, RR, { pow: 3 }); }, { tap: 'stone' });
  const things = [...shineLayer(p, lit), cairn, saguaro(...pt(R1, 28, .2), 46), T.tuft(...pt(R1, 156, .3), 9, GO), T.crystals(...pt(R2, 200, .2), RAMP.violet, AMBER, '#c89aff'), saguaro(...pt(R2, 150, .15), 48), T.bush(...pt(R2, 60, .1), RAMP.bloom, .7), T.crystals(140, 24, AMBER, RAMP.violet, '#ff9a5a'),
    datePalm(...pt(OA, 24, .15), 62, 12), datePalm(...pt(OA, 172, .1), 70, -14), datePalm(...pt(OA, 192, .3), 46, 12), T.bush(...pt(OA, 6, .2), CA, .9), T.bush(...pt(OA, 156, .1), RAMP.bloom, .8), T.tuft(...pt(OA, 206, .5), 10, CA), T.tuft(40, 34, 10, CA),
    saguaro(...pt(L4, 10, .1), 58), T.bush(...pt(L4, 150, .1), CA, .8), T.crystals(...pt(L4, 196, .3), AMBER, RAMP.violet, '#ff9a5a'), saguaro(...pt(L5, 14, .1), 70), T.bush(...pt(L5, 74, .1), RAMP.bloom, .9), T.rock(...pt(L5, 150, .2), 34, 22, RR),
    hoodoo(620, -78, 50, 8), hoodoo(596, -66, 30, 6, 3.2), hoodoo(650, -82, 86, 10), hoodoo(676, -72, 40, 9, 3.4), hoodoo(702, -80, 66, 8), hoodoo(716, -64, 24, 7), T.tuft(640, -66, 9, GO), 
    T.crystals(384, -158, AMBER, RAMP.violet, '#ff9a5a'), T.bush(...pt(C0, 350, .3), CA, .7), T.tuft(...pt(C2, 330, .1), 8, GO), T.tuft(...pt(C3, 450, .1), 9, CA), T.crystals(...pt(C4, 300, .15), RAMP.violet, AMBER, '#c89aff'), T.bush(...pt(C4, 450, .1), RAMP.bloom, .7), T.tuft(...pt(C5, 440, .1), 10, CA),
    saguaro(...pt(W2, 536, .2), 56), T.bush(...pt(W2, 716, .5), CA, .8), T.crystals(...pt(W3, 528, .3), AMBER, RAMP.violet, '#ff9a5a'), saguaro(...pt(W3, 690, .1), 76), T.bush(...pt(W3, 610, .1), CA, .9), T.rock(...pt(W3, 566, .1), 30, 22, RR), T.tuft(...pt(W3, 650, .2), 11, GO),
    saguaro(20, 432, 88), saguaro(210, 412, 60), saguaro(708, 424, 92), saguaro(520, 420, 66), saguaro(450, 416, 44), T.rock(120, 420, 44, 28, RR), T.rock(410, 422, 48, 32, RR), T.rock(46, 484, 46, 26, RR), T.rock(660, 484, 50, 28, RR), T.tuft(236, 444, 16, CA), T.tuft(364, 452, 17, CA), T.tuft(290, 472, 13, CA), T.bush(340, 416, CA, .8), T.bush(170, 420, RAMP.bloom, .8), T.crystals(76, 432, AMBER, RAMP.violet, '#ff9a5a'), T.crystals(400, 474, RAMP.violet, AMBER, '#c89aff'), T.crystals(548, 466, AMBER, RAMP.violet, '#ff9a5a'), hoodoo(258, 392, 52, 7), hoodoo(238, 396, 28, 6, 3.2),
    twinkle(96, 38, 58, 11, { n: 18 }), waterfall(218, 62, 376, 4, 9, { ramp: '1a8f94 3cc0ac 8fe8cc f0fff0', lean: 26, z: -300 }), lamp(98, 10, 40, '#ffb765', { z: 0 }), lamp(650, 120, 66, '#ff9d5c', { z: 0 }), lamp(66, 156, 34, '#ffb765'), lamp(362, 312, 28, '#ffb765')];

  // ---- the Buried Stepwell ----
  const wl = ramp('2a1230 4c1f3c 7c3442 b45a48 e89458'), glint = (q, x, y, c) => q.rgb(x, y, c);
  let s1, s2, s3, r1, r2, r3, fall;
  const deep = { seed: 72, gap: 214, gapW: 34, roof: [[0, 556], [120, 550], [260, 552], [420, 532], [560, 548], [720, 556]], glow: [420, 660, 260, 180], mat: 'strata', crust: RR, wall: wl, lip: D, pool: [420, 798, 74, 14], drips: 22, build(q, roof) {
    reseed(111);
    // columns and the great sun door in the back wall
    for (const x of [262, 316, 524, 578, 660]) for (let y = 540; y < 776; y++) for (let k = -11; k <= 11; k++) { const u = k / 11; if (y < roof(x + k) - 2) continue; q.put(x + k, y, hazed(RR, '#4c1f3c', .3), .66 - (u + 1) * .22 - (y % 26 < 2 ? .22 : 0) + (Math.abs(k) % 5 === 2 ? -.1 : 0) + (fbm(k / 4, y / 7) - .5) * .3 - (y > 700 ? .1 : 0), .5); }
    for (let y = -74; y <= 74; y++) for (let x = -74; x <= 74; x++) { const r = Math.hypot(x, y), a = Math.atan2(y, x); if (r > 72) continue; const X = 420 + x, Y = 652 + y, ray = r > 30 && r < 60 && Math.cos(a * 12) > .35 - (60 - r) / 60, ringed = Math.abs(r - 64) < 2.2 || Math.abs(r - 27) < 1.6, eye = r < 20; q.put(X, Y, eye || ray || ringed ? AMBER : RR, eye ? .98 - r / 40 : ray ? .78 - r / 170 : ringed ? .7 : .4 - x / 300 + (fbm(X / 6, Y / 6) - .5) * .4 + (r > 68 ? .22 : 0), .35); }
    const st = (f, d) => terrace(q, { f, d, top: D, face: pale, mat: 'strata', drip: 0, rough: 1, soft: 1, foot: CONFIG.lowest, lift: .02 });
    // a drift of sand under the mouth
    fall = terrace(q, { f: [[60, 612], [120, 584], [170, 540], [200, 512], [220, 512], [244, 560], [264, 640], [290, 740], [330, 790]], d: 16, top: D, face: ramp('8a4440 b0603f cf8450 e5a868 f3c988 fbe3b0'), mat: 'sand', drip: 0, foot: CONFIG.lowest });
    // the steps, wide at the top and narrow at the water
    s1 = st([[-5, 640], [150, 640], [151, 672], [152, 700]], 24); s2 = st([[-5, 694], [214, 694], [215, 720], [216, 750]], 22); s3 = st([[-5, 742], [286, 742], [287, 760], [288, 790]], 20);
    r1 = st([[646, 700], [647, 672], [648, 630], [725, 630]], 24); r2 = st([[588, 750], [589, 720], [590, 686], [725, 686]], 22); r3 = st([[538, 790], [539, 760], [540, 738], [725, 738]], 20);
    for (const [T0, a, b, x, dir] of [[s1, 640, 694, 118, 1], [s2, 694, 742, 180, 1], [s3, 742, 790, 250, 1], [r1, 630, 686, 682, -1], [r2, 686, 738, 622, -1], [r3, 738, 788, 574, -1]]) for (let i = 0; i < b - a; i++) { const n0 = (i / 6 | 0), xx = x + dir * n0 * 5; for (let k = -15; k <= 15; k++) q.put(xx + k, a + i, worn, i % 6 < 2 ? .92 : .46 - k / 90, .3); for (let k = 16; k < 21; k++) q.dim(xx + k * dir, a + i, .74); }
    for (const [x, y] of [[40, 672], [86, 672], [40, 724], [110, 724], [60, 770], [140, 770], [690, 664], [650, 716], [702, 716], [630, 768], [696, 768]]) for (let j = 0; j < 12; j++) for (let i = -5; i <= 5; i++) { if (j > 8 && Math.abs(i) > 12 - j) continue; q.rgb(x + i, y + 8 - j, Math.abs(i) === 5 || j === 11 ? [90, 38, 50] : [255, 190 - j * 7, 96 - j * 4]); }
    terrace(q, { f: [[-5, 846], [725, 846]], d: via([[0, 62], [286, 64], [330, 74], [520, 74], [560, 64], [720, 62]]), top: D, face: RR, foot: 846, drip: 0 });
    pool(q, 420, 798, 74, 14, ramp('0f6478 1fa39c 6edcc0 d8f8dc'), pale);
  } };
  things.push(...under(T.crystals(24, 636, AMBER, RAMP.violet, '#ff9a5a'), T.crystals(700, 624, AMBER, AMBER, '#ff9a5a'), T.crystals(18, 738, RAMP.violet, AMBER, '#c89aff'), T.crystals(706, 734, RAMP.violet, AMBER, '#c89aff'), T.crystals(330, 790, AMBER, RAMP.violet, '#ff9a5a'), T.tuft(312, 802, 12, CA), T.tuft(516, 804, 12, CA), T.tuft(346, 812, 9, CA), T.bush(560, 806, CA, .8), T.rock(120, 800, 44, 24, RR), T.rock(662, 804, 38, 20, RR), hoodoo(224, 794, 34, 6), lamp(420, 652, 90, '#ffb765'), lamp(420, 790, 66, '#6ff2d8'), T.tuft(90, 596, 9, GO)));

  const Q = (a, b, pts, kind) => [a, b, kind, { pts }];
  const n = {
    g1: [180, 436], g2: [96, 444], g3: [250, 408], g4: [224, 488], g5: [470, 456], g6: [610, 470], hole: [206, 510], l1: pt(L5, 100), l2: pt(L5, 40), l3: pt(L4, 60), l4: pt(L4, 170), l5: [74, 170],
    o1: pt(OA, 200, .6), o2: pt(OA, 90, .85), o3: [90, 26], u1: pt(R2, 50), u2: pt(R2, 170), u3: pt(R1, 60), u4: pt(R1, 164), c0: pt(C0, 384, .6), c1: pt(C1, 330), c2: pt(C2, 384), c3: pt(C3, 390), c4: pt(C4, 390), c5: pt(C5, 400),
    w1: pt(W1, 640, .7), w2: pt(W2, 530, .7), w3: pt(W2, 690, .6), w4: [640, 172], w5: pt(W3, 540), w6: pt(W3, 680, .7),
    d1: [110, 584], d2: [60, 632], d3: [60, 686], d4: [120, 734], d5: [300, 784], d6: [500, 786], d7: [660, 732], d8: [690, 680], d9: [690, 622],
  };
  const links = [
    Q('g1', 'g2', [[140, 440]]), Q('g1', 'g3', [[214, 424]]), Q('g1', 'g4', [[200, 464]]), Q('g4', 'hole', []), Q('g4', 'g5', [[290, 482], [360, 478], [420, 466]]), Q('g5', 'g6', [[540, 464]]),
    Q('g1', 'l1', [[196, 404], [186, 368], [160, 334], [130, 312]]), Q('l1', 'l2', along(L5, 100, 40)), Q('l1', 'l3', [[118, 302], ...z3.slice(1, -1).reverse()]), Q('l3', 'l4', along(L4, 60, 170)), Q('l3', 'l5', [[64, 176]]), Q('l4', 'o1', [[136, 188], [170, 151], [204, 111], [219, 78]]), Q('o1', 'o2', along(OA, 200, 90, .85)), Q('o2', 'o3', [[34, 52], [30, 34], [56, 26]]),
    Q('o1', 'u2', [[212, 20], [208, -30], [194, -80]], 'climb'), Q('u1', 'u2', along(R2, 50, 170)), Q('u1', 'u4', z1.slice(1, -1)), Q('u3', 'u4', along(R1, 60, 164, .75)), Q('u2', 'c0', [[190, -94], [216, -136], [262, -174], [306, -175], [340, -162]]),
    Q('c0', 'c1', [[426, -144], [446, -126], [456, -104], ...along(C1, 450, 330)]), Q('c1', 'c2', [[314, -68], [304, -42], [298, -22], ...along(C2, 300, 384)]), Q('c2', 'c3', [...along(C2, 384, 462), [474, 56], [484, 78], ...along(C3, 480, 390)]), Q('c3', 'c4', [...along(C3, 390, 284), [272, 152], [264, 172], ...along(C4, 268, 390)]), Q('c4', 'c5', [...along(C4, 390, 492), [502, 252], [510, 272], ...along(C5, 508, 400)]), Q('c5', 'g3', [...along(C5, 400, 256), [244, 350], [246, 380]]),
    Q('c4', 'w2', [...along(C4, 390, 500), [512, 206]]), Q('w2', 'w3', along(W2, 530, 690, .7)), Q('w2', 'w4', [[570, 186], [604, 176]]), Q('w4', 'w1', [[646, 140], [650, 90], [700, 60], [704, 0], [690, -50]], 'climb'), Q('w5', 'w6', along(W3, 540, 680, .7)), Q('w5', 'g5', [[510, 334], [488, 366], [476, 410]]), Q('w6', 'g6', [[704, 310], [690, 360], [650, 420]]), Q('w3', 'w6', [[716, 200], [714, 250]], 'climb'), Q('c5', 'w5', [[470, 292], [506, 296], [526, 312]]),
    Q('hole', 'd1', [[190, 522], [160, 548]]), Q('d1', 'd2', [[80, 604]]), Q('d2', 'd3', [[116, 636], [140, 666], [150, 684], [100, 686]]), Q('d3', 'd4', [[170, 688], [196, 714], [212, 732], [170, 736]]), Q('d4', 'd5', [[240, 736], [262, 756], [280, 778]]), Q('d5', 'd6', [[340, 776], [420, 774], [470, 778]]), Q('d6', 'd7', [[546, 778], [566, 754], [580, 734]]), Q('d7', 'd8', [[606, 728], [620, 696], [640, 680]]), Q('d8', 'd9', [[660, 676], [676, 640]]),
  ];
  return { ground: p, things, deep, nodes: n, links, spots: [
    ['emberpoppy', 146, 430], ['dusklamp', 128, 474], ['emberpoppy', 214, 462], ['dusklamp', 196, 422], ['emberpoppy', 330, 474], ['dusklamp', 262, 482], ['emberpoppy', ...pt(L5, 60, .85)], ['dusklamp', ...pt(L5, 124, .8)], ['emberpoppy', ...pt(L4, 100, .85)], ['dusklamp', ...pt(L4, 36, .8)], ['emberpoppy', 90, 482], ['dusklamp', 360, 430], ['emberpoppy', ...pt(C5, 330, .8)],
    ['dusklamp', ...pt(OA, 140, .8)], ['emberpoppy', ...pt(OA, 40, .9)], ['dusklamp', ...pt(R2, 96, .8)], ['emberpoppy', ...pt(R1, 130, .7)], ['dusklamp', ...pt(C0, 410, .8)], ['emberpoppy', ...pt(C2, 420, .7)], ['dusklamp', ...pt(C3, 350, .7)], ['emberpoppy', ...pt(W2, 600, .85)], ['dusklamp', ...pt(W3, 630, .85)], ['emberpoppy', ...pt(W1, 690, .85)], ['emberpoppy', 510, 480], ['dusklamp', 690, 456],
    ['dusklamp', 100, 634, 634, 1], ['dusklamp', 44, 738, 738, 1], ['dusklamp', 180, 800, 800, 1], ['dusklamp', 662, 682, 682, 1], ['dusklamp', 600, 792, 792, 1]],
    regions: [{ id: 'floor', name: 'The Slot', x0: 0, y0: 100, x1: 400, y1: 508 }, { id: 'town', name: 'Lamplight Alcove', x0: 400, y0: 10, x1: 720, y1: 508 }, { id: 'oasis', name: 'The Hanging Oasis', x0: 0, y0: -350, x1: 270, y1: 100 }, { id: 'drum', name: 'The Drum', x0: 270, y0: -350, x1: 720, y1: 100 }, { id: 'well', name: 'The Buried Stepwell', x0: 0, y0: 508, x1: 720, y1: 840 }] };
};
