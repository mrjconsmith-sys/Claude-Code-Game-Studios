// Mesa: Emberstone Canyon. One broad wall with a long shelf, a great round hollow (the Drum) you walk through, an old town in an alcove and a green oasis high in the red.
LAND.mesa = function* () {
  const p = new Paint(W, CRUST + 12 - LAND_TOP, 0, LAND_TOP), lit = litPaint(p), D = RAMP.dune, RR = RAMP.red, CA = RAMP.cactus, GO = RAMP.gold;
  const plum = ramp('3a1a38 5a2944 7f3d4e a85d56 cf8a68 eebd8c'), pale = ramp('7c4a4c a8695a cd8f6a e6b684 f6d9a8 fff0cc'), rose = ramp('6a3242 93473f bb6349 d98459 eba772 f4c48e'), worn = ramp('b87850 d09868 e8bc88 f8dcac fdeccb');
  const paint = (x, y) => { const t = y + (noise(x / 60, 3) - .5) * 12 - x * .03, k = ((t % 118) + 118) % 118; const thin = fbm(x / 44 + 5, t / 30); return k < 4 + thin * 9 && thin > .42 ? rose : k > 58 && k < 74 ? plum : k > 88 && k < 91 && thin > .52 ? rose : null; }; // bands of colour that run through the whole canyon
  const land = (f, d, o) => terraceSteps(p, { f, d, top: D, face: RR, mat: 'strata', drip: 0, bands: paint, path: worn, rough: 4, ...o });
  const tufts = (T0, n) => { for (let i = 0; i < n; i++) { const x = rr(Math.max(0, T0.x0) + 10, Math.min(W, T0.x1) - 10); p.tuft(x, T0.y(x, rr(.05, .3)), rr(3, 7), pick([GO, CA, GO]), .42); } };
  reseed(4001);

  // the far wall of the canyon, pale with distance
  const farR = hazed(RR, '#d59c98', .42), farD = hazed(D, '#ebbba6', .4);
  yield* terraceSteps(p, { f: [[170, -30], [214, 4], [250, 64], [276, 160], [300, 60], [340, 0], [420, -20], [500, 10], [560, -10], [600, -20]], d: 10, top: farD, face: farR, mat: 'strata', drip: 0, rough: 7, foot: 420 });

  // the great wall: one long rim that comes down over a shoulder on the right
  const RM = yield* land([[-5, -180], [50, -200], [130, -204], [200, -182], [270, -160], [340, -156], [392, -128], [436, -76], [470, -20], [500, 30], [522, 60]], [[-5, 28], [340, 30], [392, 14], [522, 12]]);
  const NL = yield* land([[34, -84], [100, -74], [170, -84], [222, -72], [248, -44]], 26, { under: 34 });
  const z1 = trail(p, [[206, -84], [226, -124], [252, -170]], { mat: 'strata', top: worn, face: RR, w: 11, h: 8, steps: 7 });
  const sh = trail(p, [[372, -146], [420, -92], [456, -36], [486, 40]], { mat: 'strata', top: worn, face: RR, w: 12, h: 8, steps: 7 });
  const cave1 = hollow(p, { roof: [[36, 24], [46, -14], [90, -32], [142, -20], [160, 26]], floor: [[36, 28], [160, 28]], d: 10, wall: ramp('2a1230 552338 8c3e40 c4704a eeaa66 ffdc9a'), floorR: CA, floorV: .4, mat: 'strata', rim: D, lit, light: [98, 4, 60] });
  // the Drum: a round hall in the rock, with a sun cut clean through its back wall
  yield; hollow(p, { roof: [[236, 40], [242, -20], [262, -70], [300, -108], [350, -112], [398, -74], [432, -14], [448, 40]], floor: [[236, 42], [448, 40]], d: 18, wall: ramp('1e0e2a 3a1836 602a42 93434a c8704f f0b070'), floorR: D, floorV: .5, mat: 'strata', rim: D, lit, light: [338, -20, 92] });
  for (let j = -44; j <= 44; j++) for (let i = -44; i <= 44; i++) { const a = Math.atan2(j, i), q = Math.hypot(i, j) + (noise(a * 2 + 9, 4) - .5) * 5, X = 338 + i, Y = -34 + j; if (q < 31) p.clear(X, Y); else if (q < 35) { p.put(X, Y, AMBER, i + j > 0 ? .95 : .55, .3); lit.copy(p, X, Y); } else if (Math.abs(q - 40) < 1.4 && Math.cos(a * 14) > 0) { p.put(X, Y, AMBER, .6, .3); lit.copy(p, X, Y); } }
  // the long shelf: a green end with water, then bare rock through the Drum and out to the edge
  const LS = yield* land([[214, 74], [260, 60], [330, 54], [410, 56], [470, 50], [500, 66], [514, 120], [524, 240]], [[214, 30], [330, 36], [470, 34], [524, 10]]);
  const OA = yield* land([[-5, 58], [60, 64], [130, 60], [190, 54], [236, 62], [262, 92], [280, 150]], [[-5, 46], [190, 40], [236, 26]], { top: ramp('2c5a42 47804c 7ba458 b9c46c e6d88c f6eab0'), grass: 1.6, blade: CA, drip: 9 });
  pool(p, 96, 38, 58, 11, ramp('0f6478 1a8f94 3cc0ac 8fe8cc e4fcdc'), CA);
  vines(p, 6, 236, x => OA.f(x) + 2, 30, 46, CA, .45);

  // the right wall: the hoodoo rim, the alcove town, and the lower terrace
  const W1 = yield* land([[556, 30], [574, -30], [600, -60], [660, -68], [725, -58]], [[556, 8], [610, 32], [725, 32]]);
  const W2 = yield* land([[398, 206], [440, 184], [500, 196], [560, 200], [640, 200], [725, 188]], 36);
  yield; const town = hollow(p, { roof: [[560, 176], [566, 90], [590, 34], [640, 16], [694, 22], [725, 44]], floor: [[560, 180], [725, 174]], d: 16, wall: ramp('2a1230 4c1f3c 7c3442 b45a48 e08a5a f6c48a'), floorR: D, floorV: .42, mat: 'strata', rim: D, lit, light: [650, 130, 96] });
  const house = (x, y, w, h, doorsAt, r = pale) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.put(x + i, y - j, r, .74 - i / w * .34 + (fbm((x + i) / 4, (y - j) / 3) - .5) * .4 - (j % 7 === 0 ? .1 : 0) - (j < 3 ? .12 : 0) + (j > h - 3 ? .16 : 0), .4); for (let k = 0; k < 4; k++) for (let j = 0; j < h; j++) p.dim(x + w + k, y - j, .72 + k * .05); for (let i = 3; i < w - 2; i += 6) { p.put(x + i, y - h + 4, RR, .1); p.put(x + i, y - h + 3, D, .9); } for (const [dx, dy, a, b] of doorsAt) for (let j = 0; j < b; j++) for (let i = -a; i <= a; i++) { const X = x + dx + i, Y = y - dy - j, edge = Math.abs(i) === a || j === b - 1; p.rgb(X, Y, edge ? [90, 38, 50] : [255, 196 - j * 5, 96 - j * 3]); if (!edge) lit.copy(p, X, Y); } };
  house(618, 104, 34, 42, [[10, 6, 3, 10], [25, 20, 3, 8]]); house(656, 100, 26, 56, [[13, 34, 3, 9], [8, 10, 2, 8]], RR); house(686, 112, 40, 40, [[12, 8, 3, 10], [30, 18, 3, 8]]);
  house(580, 150, 36, 38, [[12, 0, 4, 13], [28, 18, 3, 8]]); house(620, 156, 42, 50, [[12, 26, 3, 9], [28, 0, 4, 15]], RR); house(668, 154, 34, 36, [[16, 0, 4, 13]]); 
  for (const [x, y, h] of [[642, 108, 30], [610, 114, 22]]) { for (const s of [-3, 3]) for (let j = 0; j < h; j++) p.put(x + s, y + j - 2, RAMP.dirt, .9); for (let j = 2; j < h; j += 5) for (let k = -3; k < 4; k++) p.put(x + k, y + j - 2, RAMP.dirt, .75); }
  // broken ledges and swallow holes in the bare middle of the wall
  yield; nooks(p, [[318, 118, 24], [382, 146, 17, 10], [170, 262, 20, 10], [338, 214, 26]], { top: D, face: RR, mat: 'strata', bands: paint, drip: 0 });
  for (const [x, y, r] of [[430, 104, 4], [446, 112, 5], [462, 102, 4], [440, 126, 4], [458, 124, 5], [474, 118, 3]]) for (let j = -r; j <= r; j++) for (let i = -r * .8; i <= r * .8; i++) if (Math.hypot(i / .8, j) < r) p.put(x + i, y + j, plum, j < 0 ? .02 : .2, .1);
  const j2 = trail(p, [[476, 52], [500, 92], [520, 150], [544, 198]], { mat: 'strata', top: worn, face: RR, w: 11, h: 7, steps: 6 });

  // the Long Ramp: one slow slope from the canyon floor up across the whole wall
  const LR = yield* land([[-5, 196], [60, 188], [130, 192], [200, 214], [270, 254], [340, 304], [400, 352], [440, 384], [470, 410]], [[-5, 36], [130, 34], [270, 28], [470, 24]]);
  const z2 = trail(p, [[128, 184], [164, 150], [196, 112], [214, 70]], { mat: 'strata', top: worn, face: RR, w: 11, h: 8, steps: 7 });
  pool(p, 262, 239, 17, 5, ramp('0f6478 1a8f94 3cc0ac 8fe8cc e4fcdc'), CA);
  const store = hollow(p, { roof: [[18, 162], [28, 126], [64, 112], [100, 128], [112, 162]], floor: [[18, 164], [112, 166]], d: 12, wall: ramp('2a1230 552338 8c3e40 c4704a eeaa66 ffdc9a'), floorR: D, floorV: .42, mat: 'strata', rim: D, lit, light: [66, 152, 50] });
  for (const [x, h] of [[36, 13], [48, 17], [92, 15]]) for (let j = 0; j < h; j++) { const w = 5.4 * Math.sin((j + 2) / (h + 2) * 2.7) + 1; for (let k = -w; k <= w; k++) p.put(x + k, 162 - j, j % 6 === 3 ? pale : RR, .8 - k / w * .3); }
  const W3 = yield* land([[448, 392], [480, 352], [516, 324], [570, 306], [650, 312], [725, 296]], [[448, 8], [516, 26], [570, 38], [725, 40]]);
  // the kiln, a low warm room under the ramp
  const kiln = hollow(p, { roof: [[222, 372], [232, 332], [262, 310], [298, 326], [316, 374]], floor: [[222, 376], [316, 380]], d: 10, wall: ramp('2a1230 552338 8c3e40 c4704a eeaa66 ffdc9a'), floorR: D, mat: 'strata', rim: D, lit, light: [268, 366, 44] });
  const L5 = yield* land([[-5, 310], [60, 300], [112, 312], [160, 350], [192, 384], [204, 404]], [[-5, 38], [112, 34], [204, 12]]);

  // the Needle Arch, a thin span standing on the rim with the open sky behind it
  yield; const na = tube(p, [[214, -186], [232, -232], [272, -262], [318, -254], [350, -212], [362, -158]], 13, 9, RR, { moss: D });

  // the canyon floor
  const pond = oval(300, 438, 60, 17), lip = via([[0, 404], [90, 408], [170, 400], [220, 378], [250, 366], [276, 368], [300, 394], [390, 400], [470, 388], [560, 372], [650, 362], [720, 358]], 10);
  yield* groundSteps({ on: p, bottom: CRUST + 12, seed: 81, top: x => lip(x) + noise(x / 12, 8) * 4, water: pond, ramp: D, bank: RR, shore: CA, blades: 0, extra: () => {
    for (let i = 0; i < 90; i++) { let x = rr(0, W), y = rr(400, 512), a = rr(0, 6.28); for (let j = 0; j < rr(10, 34); j++) { x += Math.cos(a); y += Math.sin(a) * .4; a += rr(-.4, .4); if (y > lip(x) + 6 && pond(x, y) < -.3) { p.put(x, y, D, .02, .2); p.put(x, y + 1, D, .85, .2); } } }
    for (let i = 0; i < 120; i++) { const x = rr(0, W), y = rr(404, 512); if (y > lip(x) + 8 && pond(x, y) < -.3) p.rock(x, y, rr(3, 10), rr(2, 6), RR, { pow: 9 }); }
    for (let i = 0; i < 1500; i++) { const a = rr(0, 6.283), q = rr(1.08, 1.5), x = 300 + Math.cos(a) * 60 * q, y = 438 + Math.sin(a) * 17 * q; if (pond(x, y) < -.03 && pond(x, y - 4) < 0 && y > lip(x) + 3) p.blade(x, y, rr(3, 8), CA, rr(.25, .6), rr(-2, 2)); }
    for (let i = 0; i < 70; i++) { const x = rr(0, W), y = rr(400, 512); if (y > lip(x) + 6 && pond(x, y) < -.4) p.tuft(x, y, rr(4, 8), GO, .45); }
  } });
  for (const T0 of [RM, NL, LS, LR, L5, W1, W2, W3]) tufts(T0, 9);

  const pt = (T0, x, q) => at(T0, x, q);
  const saguaro = (x, y, h) => thing(x, y, 64, h + 8, (q, c, b) => { const z = clamp(h / 80, .6, 1), col = (X, y0, L, w) => { for (let i = 0; i < L; i++) { const ww = i > L - w ? Math.sqrt(Math.max(0, w * w - (i - L + w) ** 2)) : w; for (let k = -ww; k <= ww; k++) q.put(X + k, y0 - i, CA, .82 - (k / w + 1) * .36 + (((k + 20) | 0) % 3 === 0 ? -.2 : 0), .2); } };
    col(c, b, h, 6 * z); for (const [s, u, L] of [[-1, .34, .34], [1, .48, .3]]) { const y0 = b - h * u; for (let i = 0; i < 17 * z; i++) for (let k = -4 * z; k <= 4 * z; k++) q.put(c + s * (i + 3), y0 + k, CA, .7 - (k + 4) * .07, .2); col(c + s * 18 * z, y0 + 4, h * L, 4 * z); q.flower(c + s * 18 * z, y0 - h * L + 4, 1, [250, 150, 160]); } q.flower(c, b - h, 1, [255, 200, 120]); }, { tap: 'stone' });
  const hoodoo = (x, y, h, w, cap) => thing(x, y, w * 3.4, h + 26, (q, c, b) => { const s = x; for (let i = 0; i < h; i++) { const t = i / h, hw = w * (.62 + .7 * Math.pow(1 - t, 2.2) + (noise(i / 6, s) - .5) * .5); for (let k = -hw; k <= hw; k++) q.put(c + k, b - i, i % 23 < 5 ? pale : t > .62 ? plum : RR, .82 - (k / hw + 1) * .32 + (noise(i / 2.6, s) - .5) * .34, .35); } q.rock(c + (cap ? 2 : 0), b - h + 5, w * (cap || 2.7), w * 1.15 + 6, plum, { pow: 3 }); }, { tap: 'stone' });
  const datePalm = (x, y, h, lean) => thing(x, y, 90, h + 30, (q, c, b) => { const tx = c + lean, ty = b - h; for (let i = 0; i < h; i++) { const t = i / h; for (let k = -2; k <= 2; k++) q.put(c + lean * t * t + k, b - i, RAMP.dirt, .75 - k * .12 - (i % 5 < 1 ? .25 : 0), .3); } for (const [a, m] of [[-2.9, 27], [-.2, 27], [-2.3, 25], [-.85, 25], [2.7, 20], [.4, 20], [-1.57, 17]]) for (let i = 0; i < m; i++) { const t = i / m, l = Math.sin(t * 2.9 + .2) * 6; for (let j = 0; j < l; j++) q.put(tx + Math.cos(a) * i, ty + Math.sin(a) * i * .8 + t * t * 18 + j, CA, .9 - j / 10 - (i % 3 === 0 ? .2 : 0), .3); } }, { sway: 1, tap: 'leaves', leaf: '#9cc67c' });
  const cairn = thing(...pt(RM, 96, .4), 74, 92, (q, c, b) => { q.rock(c, b, 26, 22, RR, { pow: 5 }); q.rock(c + 3, b - 18, 14, 16, plum, { pow: 5 }); q.rock(c - 1, b - 28, 58, 34, RR, { facets: 26, pow: 3 }); q.rock(c + 5, b - 58, 28, 17, pale, { pow: 3 }); q.rock(c + 2, b - 73, 13, 10, RR, { pow: 3 }); }, { tap: 'stone' });
  const things = [...shineLayer(p, lit), cairn, saguaro(...pt(RM, 28, .2), 46), T.tuft(...pt(RM, 156, .3), 9, GO), T.mesa.crystals(...pt(NL, 214, .2), RAMP.violet, AMBER, '#c89aff'), saguaro(...pt(NL, 150, .1), 42), T.bush(318, 112, CA, .7), T.tuft(380, 142, 9, GO), T.tuft(346, 208, 10, CA), T.bush(...pt(NL, 60, .1), RAMP.bloom, .7), T.mesa.crystals(140, 24, AMBER, RAMP.violet, '#ff9a5a'),
    ...(yield, []), datePalm(...pt(OA, 24, .15), 62, 12), datePalm(...pt(OA, 172, .1), 70, -14), datePalm(...pt(OA, 192, .3), 46, 12), T.bush(...pt(OA, 6, .2), CA, .9), T.bush(...pt(OA, 156, .1), RAMP.bloom, .8), T.tuft(...pt(OA, 206, .5), 10, CA), T.tuft(40, 34, 10, CA),
    ...(yield, []), saguaro(...pt(LR, 10, .1), 58), T.bush(...pt(LR, 300, .1), CA, .8), T.mesa.crystals(...pt(LR, 176, .15), AMBER, RAMP.violet, '#ff9a5a'), saguaro(...pt(L5, 14, .1), 70), T.bush(...pt(L5, 74, .1), RAMP.bloom, .9), T.mesa.rock(...pt(L5, 150, .2), 34, 22, RR),
    ...(yield, []), hoodoo(620, -78, 50, 8), hoodoo(596, -66, 30, 6, 3.2), hoodoo(650, -82, 86, 10), hoodoo(676, -72, 40, 9, 3.4), hoodoo(702, -80, 66, 8), hoodoo(716, -64, 24, 7), T.tuft(640, -66, 9, GO), 
    ...(yield, []), T.mesa.crystals(...pt(RM, 330, .2), AMBER, RAMP.violet, '#ff9a5a'), T.bush(...pt(RM, 300, .1), CA, .7), T.tuft(...pt(LS, 284, .1), 8, GO), T.tuft(...pt(LS, 462, .1), 9, CA), T.mesa.crystals(...pt(LS, 408, .1), RAMP.violet, AMBER, '#c89aff'), T.bush(...pt(W2, 452, .1), RAMP.bloom, .7), T.tuft(...pt(LR, 250, .1), 10, CA),
    ...(yield, []), saguaro(...pt(W2, 536, .2), 56), T.bush(...pt(W2, 716, .5), CA, .8), T.mesa.crystals(...pt(W3, 528, .3), AMBER, RAMP.violet, '#ff9a5a'), saguaro(...pt(W3, 690, .1), 76), T.bush(...pt(W3, 610, .1), CA, .9), T.mesa.rock(...pt(W3, 566, .1), 30, 22, RR), T.tuft(...pt(W3, 650, .2), 11, GO),
    ...(yield, []), saguaro(20, 432, 88), saguaro(210, 412, 60), saguaro(708, 424, 92), saguaro(520, 420, 66), saguaro(450, 416, 44), T.mesa.rock(146, 408, 44, 28, RR), T.mesa.rock(410, 422, 48, 32, RR), T.mesa.rock(46, 484, 46, 26, RR), T.mesa.rock(660, 484, 50, 28, RR), T.tuft(236, 444, 16, CA), T.tuft(364, 452, 17, CA), T.tuft(290, 472, 13, CA), T.bush(340, 416, CA, .8), T.bush(170, 420, RAMP.bloom, .8), T.mesa.crystals(48, 424, AMBER, RAMP.violet, '#ff9a5a'), T.mesa.crystals(400, 474, RAMP.violet, AMBER, '#c89aff'), T.mesa.crystals(548, 466, AMBER, RAMP.violet, '#ff9a5a'), hoodoo(338, 398, 34, 7), T.mesa.rock(208, 392, 26, 18, RR),
    ...(yield, []), twinkle(96, 38, 58, 11, { n: 18 }), waterfall(250, 78, 239, 4, 6, { ramp: '1a8f94 3cc0ac 8fe8cc f0fff0', lean: 12, z: -300 }), lamp(98, 10, 40, '#ffb765', { z: 0 }), lamp(338, 26, 40, '#ffc06a', { z: 0 }), lamp(650, 120, 66, '#ff9d5c', { z: 0 }), lamp(66, 150, 34, '#ffb765'), lamp(268, 362, 30, '#ffb765')];

  // ---- the Buried Stepwell ----
  const wl = ramp('2a1230 4c1f3c 7c3442 b45a48 e89458'), glint = (q, x, y, c) => q.rgb(x, y, c);
  let s1, s2, s3, r1, r2, r3, fall;
  const basin = (x, y) => 1 - Math.hypot((x - 420) / 122, (y - 748) / 32) + (noise(x / 14, y / 7) - .5) * .12;
  const deep = { seed: 72, gap: 214, gapW: 34, roof: [[0, 556], [120, 550], [260, 552], [420, 532], [560, 548], [720, 556]], glow: [420, 660, 260, 180], mat: 'strata', crust: RR, wall: wl, lip: D, pool: [420, -4000, 1, 1], drips: 22, *build(q, roof) {
    reseed(111);
    // columns and the great sun door in the back wall
    for (const x of [262, 316, 524, 578, 660]) { yield; for (let y = 540; y < 776; y++) for (let k = -11; k <= 11; k++) { const u = k / 11; if (y < roof(x + k) - 2) continue; q.put(x + k, y, hazed(RR, '#4c1f3c', .3), .66 - (u + 1) * .22 - (y % 26 < 2 ? .22 : 0) + (Math.abs(k) % 5 === 2 ? -.1 : 0) + (fbm(k / 4, y / 7) - .5) * .3 - (y > 700 ? .1 : 0), .5); } }
    for (let y = -74; y <= 74; y++) for (let x = -74; x <= 74; x++) { const r = Math.hypot(x, y), a = Math.atan2(y, x); if (r > 72) continue; const X = 420 + x, Y = 652 + y, ray = r > 30 && r < 60 && Math.cos(a * 12) > .35 - (60 - r) / 60, ringed = Math.abs(r - 64) < 2.2 || Math.abs(r - 27) < 1.6, eye = r < 20; q.put(X, Y, eye || ray || ringed ? AMBER : RR, eye ? .98 - r / 40 : ray ? .78 - r / 170 : ringed ? .7 : .4 - x / 300 + (fbm(X / 6, Y / 6) - .5) * .4 + (r > 68 ? .22 : 0), .35); }
    const st = (f, d) => terraceSteps(q, { f, d, top: D, face: pale, mat: 'strata', drip: 0, rough: 1, soft: 1, foot: CONFIG.lowest, lift: .02 });
    // a drift of sand under the mouth
    fall = yield* terraceSteps(q, { f: [[60, 612], [120, 584], [170, 540], [200, 512], [220, 512], [244, 560], [264, 640], [290, 740], [330, 790]], d: 16, top: D, face: ramp('8a4440 b0603f cf8450 e5a868 f3c988 fbe3b0'), mat: 'sand', drip: 0, foot: CONFIG.lowest });
    // the steps, wide at the top and narrow at the water
    s1 = yield* st([[-5, 640], [150, 640], [151, 672], [152, 700]], 24); s2 = yield* st([[-5, 694], [214, 694], [215, 720], [216, 750]], 22); s3 = yield* st([[-5, 742], [286, 742], [287, 760], [288, 790]], 20);
    r1 = yield* st([[646, 700], [647, 672], [648, 630], [725, 630]], 24); r2 = yield* st([[588, 750], [589, 720], [590, 686], [725, 686]], 22); r3 = yield* st([[538, 790], [539, 760], [540, 738], [725, 738]], 20);
    for (const [T0, a, b, x, dir] of [[s1, 640, 694, 118, 1], [s2, 694, 742, 180, 1], [s3, 742, 790, 250, 1], [r1, 630, 686, 682, -1], [r2, 686, 738, 622, -1], [r3, 738, 788, 574, -1]]) for (let i = 0; i < b - a; i++) { const n0 = (i / 6 | 0), xx = x + dir * n0 * 5; for (let k = -15; k <= 15; k++) q.put(xx + k, a + i, worn, i % 6 < 2 ? .92 : .46 - k / 90, .3); for (let k = 16; k < 21; k++) q.dim(xx + k * dir, a + i, .74); }
    for (const [x, y] of [[40, 672], [86, 672], [40, 724], [110, 724], [60, 770], [140, 770], [690, 664], [650, 716], [702, 716], [630, 768], [696, 768]]) for (let j = 0; j < 12; j++) for (let i = -5; i <= 5; i++) { if (j > 8 && Math.abs(i) > 12 - j) continue; q.rgb(x + i, y + 8 - j, Math.abs(i) === 5 || j === 11 ? [90, 38, 50] : [255, 190 - j * 7, 96 - j * 4]); }
    yield* terraceSteps(q, { f: [[-5, 846], [725, 846]], d: via([[0, 62], [286, 64], [330, 74], [520, 74], [560, 64], [720, 62]]), top: D, face: RR, foot: 846, drip: 0 });
    // the round court in front of the sun door, raised so that the well is seen above the buttons
    yield* terraceSteps(q, { f: [[240, 800], [330, 806], [420, 808], [510, 806], [602, 800]], d: 88, top: D, face: pale, mat: 'strata', foot: 846, drip: 0, rough: 2 });
    for (let k = 0; k < 4; k++) for (let x = 372 - k * 8; x <= 468 + k * 8; x++) for (let j = 0; j < 9; j++) q.put(x, 809 + k * 9 + j, worn, j < 4 ? .9 : .42, .3);
    // the basin: bone dry, cracked mud with a pale line where the water once stood
    const mud = ramp('5c3440 7e4c4a a46c58 c49474 dcb894'), crack = (x, y) => Math.abs(noise(x / 13 + noise(y / 6, 2), y / 6) - .5) < .05 || Math.abs(noise(x / 9 + 40, y / 9 + 7) - .5) < .04; for (let y = 712; y < 786; y++) for (let x = 296; x < 548; x++) { const e = basin(x, y); if (e <= 0) continue; const u = x / 15, v = y / 7, c = cell(u, v, 4); q.put(x, y, e < .07 ? pale : mud, e < .07 ? .3 : .24 + e * .22 + c * 1.5 - (y < 726 ? .1 : 0) - (crack(x, y) ? .34 : 0), .4); }
    for (let k = 0; k < 6; k++) for (let x = 294; x < 544; x += 1) if (noise(x / 5, k) > .45) q.dim(x, 716 + k * .3, .8);
    q.rock(362, 752, 13, 6, RR); q.rock(470, 762, 17, 8, RR);
  } };
  things.push(...under(T.mesa.crystals(24, 636, AMBER, RAMP.violet, '#ff9a5a'), T.mesa.crystals(700, 624, AMBER, AMBER, '#ff9a5a'), T.mesa.crystals(18, 738, RAMP.violet, AMBER, '#c89aff'), T.mesa.crystals(706, 734, RAMP.violet, AMBER, '#c89aff'), T.mesa.crystals(330, 736, AMBER, RAMP.violet, '#ff9a5a'), T.tuft(284, 752, 10, GO), T.tuft(552, 750, 10, GO), T.mesa.rock(120, 800, 44, 24, RR), T.mesa.rock(662, 804, 38, 20, RR), hoodoo(224, 794, 34, 6), lamp(420, 652, 90, '#ffb765'), T.tuft(90, 596, 9, GO)));

  const Q = (a, b, pts, kind) => [a, b, kind, { pts }];
  const n = {
    g1: [180, 436], g2: [96, 444], g3: [250, 408], g4: [224, 488], g5: [470, 456], g6: [610, 470], hole: [206, 510], k1: [268, 372], l1: pt(L5, 100), l2: pt(L5, 40), l3: pt(LR, 50), l4: pt(LR, 136), l5: [70, 162], r1: pt(LR, 230), r2: pt(LR, 330), r3: pt(LR, 410),
    o1: pt(OA, 200, .6), o2: pt(OA, 90, .85), o3: [90, 26], u1: pt(NL, 66), u2: pt(NL, 176), u3: pt(RM, 50), u4: pt(RM, 180), a1: na[Math.round(na.length * .5)], c0: pt(RM, 372, .6), c1: pt(LS, 280, .6), c2: pt(LS, 350, .5), c3: pt(LS, 440),
    w0: pt(W2, 446, .6), w1: pt(W1, 640, .7), w2: pt(W2, 552, .7), w3: pt(W2, 690, .6), w4: [640, 172], w5: pt(W3, 540), w6: pt(W3, 680, .7),
    d1: [110, 584], d2: [60, 632], d3: [60, 686], d4: [120, 734], d5: [300, 730], d6: [500, 732], d7: [660, 732], d8: [690, 680], d9: [690, 622], door: [92, 398],
  };
  const links = [
    Q('g2', 'door', [[96, 416]]), Q('g1', 'g2', [[140, 440]]), Q('g1', 'g3', [[214, 424]]), Q('g1', 'g4', [[200, 464]]), Q('g4', 'hole', []), Q('g4', 'g5', [[290, 482], [360, 478], [420, 466]]), Q('g5', 'g6', [[540, 464]]),
    Q('g1', 'l1', [[196, 404], [178, 372], [152, 340], [128, 318]]), Q('l1', 'l2', along(L5, 100, 40)), Q('g3', 'k1', [[256, 388]]),
    Q('g3', 'r3', [[300, 420], [380, 424], [428, 400]]), Q('g5', 'r3', [[456, 424], [436, 394]]), Q('r3', 'r2', along(LR, 410, 330)), Q('r2', 'r1', along(LR, 330, 230)), Q('r1', 'l4', along(LR, 230, 136)), Q('l4', 'l3', along(LR, 136, 50)), Q('l3', 'l5', [[62, 168]]), Q('l4', 'o1', [...z2.slice(0, -1)]),
    Q('o1', 'o2', along(OA, 200, 90, .85)), Q('o2', 'o3', [[34, 52], [30, 34], [56, 26]]), Q('o1', 'u2', [[196, 20], [190, -30]], 'climb'), Q('u1', 'u2', along(NL, 66, 176)), Q('u2', 'u4', [...z1.slice(0, -1), [240, -178], [212, -190]]), Q('u3', 'u4', along(RM, 50, 180, .6)),
    Q('u4', 'a1', [[208, -198], ...thin(na.slice(0, Math.round(na.length * .5)), 18)]), Q('a1', 'c0', [...thin(na.slice(Math.round(na.length * .5)), 18), [364, -158]]), Q('u4', 'c0', along(RM, 180, 372, .7)),
    Q('o1', 'c1', [...along(OA, 200, 236, .6), [254, 54]]), Q('c1', 'c2', along(LS, 280, 350)), Q('c2', 'c3', along(LS, 350, 440)), Q('c0', 'c3', [...sh.slice(1), [472, 42]]),
    Q('c3', 'w2', [[462, 42], ...j2.slice(0, -1)]), Q('w0', 'w2', along(W2, 446, 552, .6)), Q('w2', 'w3', along(W2, 552, 690, .7)), Q('w2', 'w4', [[580, 188], [604, 176]]), Q('w4', 'w1', [[646, 140], [650, 90], [700, 60], [704, 0], [690, -50]], 'climb'), Q('w5', 'w6', along(W3, 540, 680, .7)), Q('w5', 'g5', [[510, 326], [482, 352], [460, 384], [464, 420]]), Q('w6', 'g6', [[704, 310], [690, 360], [650, 420]]), Q('w3', 'w6', [[716, 200], [714, 250]], 'climb'),
    Q('hole', 'd1', [[190, 522], [160, 548]]), Q('d1', 'd2', [[80, 604]]), Q('d2', 'd3', [[116, 636], [140, 666], [150, 684], [100, 686]]), Q('d3', 'd4', [[170, 688], [196, 714], [212, 732], [170, 736]]), Q('d4', 'd5', [[240, 736], [270, 732]]), Q('d5', 'd6', [[340, 722], [420, 720], [470, 724]]), Q('d6', 'd7', [[540, 732], [580, 732]]), Q('d7', 'd8', [[606, 728], [620, 696], [640, 680]]), Q('d8', 'd9', [[660, 676], [676, 640]]),
  ];
  const WA = ramp('0c4a68 14788a 2aa8a4 70dcc4 dcfbe4'), lotus = ramp('8c2458 c23c74 e8708e ffa8a8 ffe0c8'), blueL = ramp('3c3a98 5c5cc8 8a90ea bcc8fc f0f4ff');
  const after = {
    id: 'full-well', pool: [420, 746, 118, 32], name: 'The Flowering Well', says: 'Water climbs the old steps, and flowers open across it.', x: 420, y: 686,
    overlay: { x: 286, y: 698, w: 268, h: 88, z: -3000, deep: true, paint: () => {
      const q = new Paint(268, 88, 286, 698); reseed(4777);
      for (let y = 698; y < 786; y++) for (let x = 286; x < 554; x++) { const e = 1.06 - Math.hypot((x - 420) / 128, (y - 745) / 38) + (noise(x / 14, y / 7) - .5) * .08; if (e <= 0) continue; const sun = Math.exp(-(((x - 420) / 40) ** 2)) * .22; q.put(x, y, e < .05 ? CA : e < .08 ? pale : WA, e < .05 ? .6 : e < .08 ? .9 : .3 + (1 - Math.min(1, e * 1.4)) * .3 + sun + (noise(x / 20, y / 2.4) - .5) * .42, .5); }
      // stones that carry the old way across, and the round stage in the middle
      const slab = (x, y, w, h) => { for (let j = -h; j <= h + 5; j++) for (let i = -w; i <= w; i++) { const e = Math.sqrt(1 - (i / w) ** 2) * h; if (j < -e || j > e + 5) continue; q.put(x + i, y + j, j > e ? RR : pale, j > e ? .4 - i / w * .2 : .74 + (fbm((x + i) / 5, (y + j) / 3) - .5) * .4, .3); } };
      for (const x of [312, 342, 376, 412, 446, 478, 510]) slab(x, 726 + Math.sin(x) * 1.5, 13, 4); slab(420, 758, 34, 9); slab(420, 743, 9, 3);
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; q.put(420 + Math.cos(a) * 25, 758 + Math.sin(a) * 6, AMBER, .9); }
      for (let i = 0; i < 46; i++) { const a = rr(0, 6.283), x = 420 + Math.cos(a) * 126, y = 746 + Math.sin(a) * 37; q.tuft(x, y + 3, rr(4, 10), CA, .5); }
      return q;
    } },
    things: under(waterfall(508, 546, 718, 5, 10, { ramp: '1a8f94 3cc0ac 8fe8cc f0fff0', z: 700 }), waterfall(334, 604, 714, 4, 8, { ramp: '1a8f94 3cc0ac 8fe8cc f0fff0', z: 701 }), twinkle(420, 746, 120, 32, { n: 34 }),
      lily(362, 754, 1.1, lotus, '#ff9fc0'), lily(478, 752, 1.1, blueL, '#a8b8ff'), lily(330, 744, .8, blueL, '#a8b8ff'), lily(512, 746, .85, lotus, '#ff9fc0'), lily(392, 778, 1.2, lotus, '#ff9fc0'), lily(456, 778, .95, lotus, '#ff9fc0'),
      T.tuft(300, 746, 15, CA), T.tuft(544, 746, 15, CA), T.bush(562, 752, RAMP.bloom, .8), T.fern(282, 754, 14), lamp(420, 742, 96, '#6ff2d8')),
    spots: [['dusklamp', 270, 758, 758, 1], ['dusklamp', 566, 764, 764, 1]],
    nodes: { x1: [420, 754] },
    links: [Q('d5', 'x1', [[342, 724], [376, 726], [412, 728], [420, 740]]), Q('x1', 'd6', [[446, 728], [478, 728]])],
  };
  // ---- marks that permanent events leave (h.events): each has the shape of h.after and works alone, in any order ----
  const inlay = ramp('a85820 d8842c f8b040 ffd468 fff0a8'), glassR = ramp('1a1024 32203c 54385a 8a6684 d8b8c0'), coal = ramp('8c1c3c c83434 f06430 ff9c3c ffd06c');
  const events = [
    { id: 'sun-gate', name: 'The Sun Mark', says: 'The sun found the round window, and its light has stayed on the floor.', x: 348, y: 0, moment: 'star',
      overlay: { x: 296, y: 24, w: 152, h: 40, z: -3000, paint: () => {
        const q = new Paint(152, 40, 296, 24);
        // a sun laid into the floor where the beam falls
        for (let y = 26; y < 64; y++) for (let x = 296; x < 448; x++) { const dx = (x - 372) / 66, dy = (y - 43) / 13.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r > 1) continue; const gold = r < .3 || Math.abs(r - .92) < .08 || Math.abs(r - .4) < .05 || r > .45 && r < .84 && Math.cos(a * 12) > (r - .45) * 2; q.put(x, y, gold ? inlay : plum, gold ? .72 - r * .2 : .2 + noise(x / 8, y / 3) * .2, .3); }
        return q;
      } },
      paintThings: () => [thing(338, 24, 118, 122, (q, c, b) => { // the ring of the window turns to gold, with tongues of light round it
          const cy = b - 58; for (let y = -57; y <= 57; y++) for (let x = -57; x <= 57; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x), tip = 40 + Math.pow(Math.abs(Math.cos(a * 6)), 3) * 14; if (d > 32 && d < tip) q.put(c + x, cy + y, inlay, d < 37 ? .85 : .62 - (d - 37) / 40, .3); }
        }, { z: -1, tap: 'crystal', noShade: true, glow: shine((a, g) => a > 200) }),
        alive(372, 58, 200, 150, (a, q, t, gx, oy, L) => { // the beam itself: gold by day, pale by night
          const n = L ? L.night : 0, c = n > .5 ? '206,220,255' : '255,232,150', g = a.createLinearGradient(338 + gx, -34 + oy, 376 + gx, 48 + oy), v = .5 + Math.sin(t * .6) * .06; g.addColorStop(0, `rgba(${c},${v + .15})`); g.addColorStop(1, `rgba(${c},${v * .16})`); a.fillStyle = g;
          a.beginPath(); a.moveTo(310 + gx, -30 + oy); a.lineTo(312 + gx, 42 + oy); a.quadraticCurveTo(372 + gx, 66 + oy, 432 + gx, 42 + oy); a.lineTo(362 + gx, -53 + oy); a.arc(338 + gx, -34 + oy, 31, -.66, 3.14, true); a.closePath(); a.fill(); }, { z: 0 }),
        motes(372, 50, 48, 84, '255,240,180', { n: 18, z: 62 }), lamp(372, 40, 66, '#e89a3c', { z: 0 })],
      spots: [['emberpoppy', 306, 62], ['dusklamp', 436, 60]],
      nodes: { sg1: [372, 46] }, links: [Q('c1', 'sg1', [[316, 44]]), Q('sg1', 'c3', [[410, 44]])] },
    { id: 'ember-rain', name: 'The Ember Tree', says: 'Embers rained on the high rock, and one of them took root.', x: 164, y: -236, moment: 'star',
      overlay: { x: 122, y: -216, w: 88, h: 34, z: -3000, paint: () => {
        const q = new Paint(88, 34, 122, -216); reseed(5707); for (let y = -216; y < -182; y++) for (let x = 122; x < 210; x++) { const d = Math.hypot((x - 164) / 42, (y + 197) / 12) + (noise(x / 6, y / 4) - .5) * .3; if (d > 1 || !p.has(x, y)) continue; const crack = Math.abs(noise(x / 8, y / 5) - .5) < .07; q.put(x, y, crack ? coal : glassR, crack ? .8 : .3 + (fbm(x / 6, y / 3) - .5) * .5, .4); } return q;
      } },
      paintThings: () => [thing(162, -194, 96, 106, (q, c, b) => {
          tube(q, [[c + 4, b], [c - 3, b - 24], [c + 4, b - 46], [c, b - 62]], 7, 4, glassR); for (const [x, y] of [[-34, -58], [34, -62], [-18, -84], [20, -88]]) tube(q, [[c, b - 34], [c + x * .5, b + y * .72], [c + x, b + y]], 4, 1.5, glassR);
          for (const d of [-1, 1]) tube(q, [[c, b - 6], [c + d * 10, b - 1], [c + d * 20, b + 1]], 4, 1, glassR);
          for (const [x, y, a, e] of [[0, -66, 24, 14], [-28, -62, 17, 11], [29, -64, 17, 11], [-14, -82, 17, 11], [17, -84, 16, 10]]) q.foliage(c + x, b + y, a, e, coal, { clump: 4.5, lift: .08 });
        }, { sway: 1, tap: 'leaves', leaf: '#ffb060', glow: shine((a, g) => a > 225 && g > 85), halo: [0, -66, 78, '#ff8a44'] }),
        motes(162, -200, 46, 74, '255,170,80', { n: 18, down: 1, z: -180 }), lamp(162, -200, 60, '#ff8a4a', { z: -240 })],
      spots: [['dusklamp', 130, -192]],
      nodes: { er1: [142, -190] }, links: [Q('u3', 'er1', along(RM, 50, 142, .8)), Q('er1', 'u4', [[166, -186]])] },
    { id: 'first-flood', name: 'The First Flood', says: 'Water came down the dry canyon for the first time, and some of it stayed.', x: 604, y: 270, moment: 'storm',
      water: [[596, 292, 52, 11]],
      overlay: { x: 520, y: 264, w: 156, h: 54, z: -3000, paint: () => {
        const q = new Paint(156, 54, 520, 264); reseed(5808);
        for (let i = 0; i < 300; i++) { const a = rr(0, 6.283), k = rr(.95, 1.3), x = 596 + Math.cos(a) * 56 * k, y = 293 + Math.sin(a) * 13 * k; if (p.has(x, y)) q.blade(x, y, rr(3, 8), CA, rr(.35, .8), rr(-2, 2)); }
        pool(q, 596, 292, 52, 11, WA, CA);
        for (let i = 0; i < 24; i++) { const a = rr(0, 6.283), x = 596 + Math.cos(a) * 62, y = 294 + Math.sin(a) * 14; q.flower(x, y, rr(5, 9), pick([[255, 240, 200], [255, 170, 190], [170, 190, 255]])); }
        return q;
      } },
      paintThings: () => [waterfall(591, 198, 290, 9, 14, { ramp: '1a8f94 3cc0ac 8fe8cc f0fff0', z: 200 }), twinkle(596, 292, 50, 11, { n: 20 }), lily(626, 299, .7, blueL, '#a8b8ff'), T.tuft(544, 304, 14, CA), T.tuft(650, 300, 13, CA), motes(591, 294, 18, 26, '236,255,250', { n: 9, z: 291 }), lamp(600, 284, 60, '#6ff2d8')],
      spots: [['emberpoppy', 664, 306]],
      nodes: { ff1: [590, 306] }, links: [Q('w5', 'ff1', [[556, 306]]), Q('ff1', 'w6', [[620, 306], [654, 302]])] },
  ].map(paintedLate);
  calm(p, [[337, 372, 48, 52, .8]]);
  yield* standOutSteps(p); const way = { tread: ramp('b06a48 d49468 f0be88 fcdcac fff0cc'), worn: [.84, .74, .7] }; yield* layWaysSteps(p, n, links, deep, way);
  doorstep(p, [[92, 399], [96, 414], [94, 434]], RAMP.dune, RR, { w: 14, r: 10, plain: 1 });
  // ---- the old keeper's kiln: an arch of brick, sealed with clay and a hand print (see h.mystery) ----
  things.push(prop(92, 393, 58, 52, S => {
    S.area(-25, -46, 25, -1, (x, y) => { const out = Math.hypot(x / 25, Math.min(0, y + 23) / 23), inn = Math.hypot(x / 17, Math.min(0, y + 21) / 16); if (out > 1) return null; if (inn > 1) { const row = Math.floor((y + 60) / 6); return [KEEP.cloth, (y + 60) % 6 < 1 || (x + 60 + (row % 2) * 5) % 10 < 1 ? .05 : .5 - x / 90 + (row % 3) * .06]; } return inn > .9 ? [KEEP.cloth, 0] : [KEEP.cream, .74 - x / 70 - (y + 21) / 90 + (noise(x / 5, y / 5) - .5) * .3]; });
    const h = KEEP.blue, o = { line: 0, v: -.12 }; S.ball(0, -14, 4.6, 5, h, o); for (const [x, y] of [[-4.6, -23], [-1.6, -25.4], [1.8, -25], [4.8, -22.4]]) S.limb([[x * .7, -16], [x, y]], 1.4, 1.2, h, o); S.limb([[3, -12], [8, -16]], 1.5, 1.2, h, o);
  }, { id: 'keeper-door', z: -2000 }));
  const mystery = {
    clues: [
      clue('sandal', 362, 486, 28, 18, S => { S.limb([[-9, -3], [0, -2.6], [9, -3.4]], 2.4, 3, KEEP.wood, { v: -.05 }); S.limb([[-9, -4.6], [0, -4.2], [9, -5]], 1.6, 2, KEEP.cream, { line: 0, v: .1 }); S.limb([[1, -4], [4, -10], [8.6, -9.4], [10, -4.6]], 1.7, 1.7, KEEP.blue, { v: .08 }); S.limb([[-10, -4.4], [-9.4, -11], [-5, -9.6], [-3.6, -4]], 1.2, 1.2, KEEP.blue); }),
      clue('brush', 487, 171, 26, 22, S => { S.limb([[-10, -2], [3, -11]], 1.3, 1.5, KEEP.wood, { v: .16 }); S.limb([[3, -11], [6, -13]], 2.2, 2.4, KEEP.iron, { v: .14 }); S.limb([[7, -14], [11, -17.4]], 2.6, .7, KEEP.blue, { v: .1 }); }),
      clue('tile', 240, 728, 22, 20, S => { S.limb([[-5, -4], [5, -4]], 3.4, 3.4, KEEP.blue); S.limb([[-5, -11], [5, -11]], 3.4, 3.4, KEEP.blue, { line: 0 }); S.limb([[-5, -7.5], [5, -7.5]], 3.4, 3.4, KEEP.blue, { line: 0 }); S.ball(0, -7.6, 4.8, 4.8, KEEP.cream, { v: .14, line: 0 }); S.ball(0, -7.6, 2.2, 2.2, KEEP.cloth, { line: 0 }); }),
      clue('sundial', 252, 62, 26, 24, S => { S.limb([[-5, -2], [5, -2]], 2, 2, RAMP.stone); S.ball(0, -9, 10, 6.4, RAMP.stone, { v: .12 }); S.ball(0, -9.6, 7.6, 4.6, KEEP.cream, { line: 0, v: .06 }); for (let i = 0; i < 8; i++) { const a = i * .785; S.spot(Math.cos(a) * 6 - .5, -10 + Math.sin(a) * 3.5, [90, 50, 60], 1.2, 1.2); } S.limb([[0, -9], [-4, -16], [-2.4, -8.6]], 1.1, 1.1, KEEP.brass, { v: .1 }); }),
    ],
    door: { x: 69, y: 350, w: 46, h: 40 },
    secret: paintedLate({ removes: ['keeper-door'], id: 'keeper-kiln', name: 'The Keeper\'s Pot Garden', says: 'The clay cracks and falls. Seedlings are still growing here, one in every painted pot.', x: 92, y: 364,
      overlay: { x: 32, y: 320, w: 122, h: 82, z: -3000, paint: () => {
        const q = new Paint(122, 82, 32, 320), wall = ramp('5a2038 8c3a40 c0603f e89a58 f8cc88 fff0c4'); reseed(6404);
        hollow(q, { roof: [[38, 388], [44, 348], [66, 330], [116, 330], [140, 350], [146, 388]], floor: [[38, 390], [92, 395], [146, 391]], d: 14, wall, floorR: RAMP.dune, floorV: .62, mat: 'strata', rim: RAMP.dune, light: [92, 352, 44] });
        return q;
      } },
      paintThings: () => [prop(92, 352, 78, 22, S => S.area(-34, -16, 34, -1, (x, y) => { const i = Math.floor((x + 34) / 8.6), j = Math.floor((y + 16) / 8), u = (x + 34) % 8.6 - 4.3, v = (y + 16) % 8 - 4, b = (i + j) % 2; return Math.abs(u) > 3.7 || Math.abs(v) > 3.5 ? [KEEP.cloth, .3] : Math.hypot(u, v) < 2 ? [b ? KEEP.cream : KEEP.cloth, .6] : [b ? KEEP.blue : KEEP.cream, .55]; }), { z: 340 }), // painted tiles
        prop(92, 374, 82, 10, S => S.limb([[-37, -2], [37, -2]], 1.6, 1.6, KEEP.wood, { v: .12 }), { z: 368 }),
        ...[[64, KEEP.blue, 0], [80, KEEP.cream, 1], [104, KEEP.cloth, 2], [120, KEEP.blue, 3]].map(([x, r, n]) => potted(x, 370, r, S => { S.limb([[0, -7], [n % 2 ? 1 : -1, -12 - n]], .8, .6, RAMP.leaf); if (n % 2) { S.ball(-3, -13 - n, 3, 1.6, RAMP.leaf, { rot: .5, v: .16 }); S.ball(4, -14 - n, 3, 1.6, RAMP.leaf, { rot: -.5, v: .2 }); } else S.ball(-1, -14 - n, 3.2, 3, n ? KEEP.brass : KEEP.cloth, { v: .16 }); })),
        prop(120, 393, 26, 26, S => { S.ball(0, -7, 7, 7.4, KEEP.cloth, { tex: (u, w) => w < -.84 || w > .9 ? 0 : Math.abs(w + .1) < .2 ? [Math.sin(u * 14) > 0 ? KEEP.cream : KEEP.blue, .1] : null }); S.ball(0, -13.4, 4.4, 1.6, KEEP.cloth, { v: -.24 }); }),
        prop(62, 393, 30, 18, S => { S.limb([[-9, -8], [9, -8]], 1.8, 1.8, KEEP.wood, { v: .14 }); for (const x of [-7, 7]) S.limb([[x, -7], [x, 0]], 1.2, 1.2, KEEP.wood); S.ball(1, -10.6, 5, 2.4, KEEP.can, { v: -.05 }); }), wateringCan(94, 395), ...keeperLantern(92, 352, 6, 368)],
      nodes: { ks1: [92, 394] }, links: [Q('door', 'ks1', [])] }),
  };
  HABITATS.mesa.mystery = mystery;
  laterWays(p, n, [after, ...events, mystery.secret], way);
  const beds = [{ id: 'emberlope-bed-1', for: 'emberlope', x: 289, y: 383 }, { id: 'emberlope-bed-2', for: 'emberlope', x: 48, y: 153 }, { id: 'sailskink-bed-1', for: 'sailskink', x: 180, y: -208 }, { id: 'sailskink-bed-2', for: 'sailskink', x: 666, y: 164 }]; // where the creatures of this habitat curl up, just behind the ways
  return { beds, after, events, mystery, ground: p, things, deep, nodes: n, links, spots: [
    ['emberpoppy', 146, 430], ['dusklamp', 128, 474], ['emberpoppy', 214, 462], ['dusklamp', 196, 422], ['emberpoppy', 330, 474], ['dusklamp', 262, 482], ['emberpoppy', ...pt(L5, 60, .15)], ['dusklamp', ...pt(L5, 124, .15)], ['emberpoppy', ...pt(LR, 104, .15)], ['dusklamp', ...pt(LR, 180, .15)], ['emberpoppy', 90, 482], ['dusklamp', 360, 430], ['emberpoppy', ...pt(LR, 290, .85)],
    ['dusklamp', ...pt(OA, 140, .8)], ['emberpoppy', ...pt(OA, 40, .9)], ['dusklamp', ...pt(NL, 110, .8)], ['emberpoppy', ...pt(RM, 130, .7)], ['dusklamp', ...pt(RM, 268, .8)], ['emberpoppy', ...pt(LS, 400, .8)], ['dusklamp', ...pt(LS, 312, .8)], ['emberpoppy', ...pt(W2, 600, .85)], ['dusklamp', ...pt(W3, 630, .85)], ['emberpoppy', ...pt(W1, 690, .85)], ['emberpoppy', 510, 480], ['dusklamp', 690, 456],
    ['dusklamp', 100, 634, 634, 1], ['dusklamp', 44, 738, 738, 1], ['dusklamp', 180, 800, 800, 1], ['dusklamp', 662, 682, 682, 1], ['dusklamp', 600, 792, 792, 1]],
    regions: [{ id: 'floor', name: 'The Slot', x0: 0, y0: 100, x1: 400, y1: 508 }, { id: 'town', name: 'Lamplight Alcove', x0: 400, y0: 10, x1: 720, y1: 508 }, { id: 'oasis', name: 'The Hanging Oasis', x0: 0, y0: -350, x1: 270, y1: 100 }, { id: 'drum', name: 'The Drum', x0: 270, y0: -350, x1: 720, y1: 100 }, { id: 'well', name: 'The Buried Stepwell', x0: 0, y0: 508, x1: 720, y1: 840 }] };
};
