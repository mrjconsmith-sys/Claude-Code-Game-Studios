// Forest: the Elderwood. One colossal old trunk whose roots, boughs and hollows are the land, with a fallen giant beside it.
LAND.forest = function* () {
  const p = new Paint(W, CRUST + 12 - LAND_TOP, 0, LAND_TOP), M = RAMP.meadow, G = RAMP.grass, B = WOOD, D = RAMP.dirt, soil = ramp('1b2435 283445 364554 465862 586d70 70867f'), rockMoss = ramp('1c3a40 24494a 2e5a54 3c6c5e'), room = ramp('150f1d 291a27 4a2c2d 7d4a2c b9772f edb353 ffe29a');
  const lit = litPaint(p), back = ramp('163c44 1f5552 2d6f5c 45896a 66a578'), wall = (f, d, o) => terraceSteps(p, { f, d, top: M, face: soil, mat: 'earth', grass: 1.7, drip: 9, patch: rockMoss, patchAt: .64, calm: .62, ...o });
  reseed(1001);
  // thicket behind everything, so that the wood feels deep
  for (const [x, y, a, b] of [[60, 60, 60, 40], [150, 96, 60, 44], [330, 70, 70, 46], [430, 96, 60, 40], [560, 80, 70, 40], [680, 52, 60, 40]]) { yield; p.foliage(x, y, a, b, back, { clump: 8, fill: 1.5, lift: -.06 }); }

  // the high shoulders on each side of the trunk
  const A = yield* wall([[-5, 22], [50, 30], [100, 50], [150, 60], [186, 66]], 32, { path: D });
  const E = yield* wall([[300, 126], [350, 104], [400, 74], [470, 62], [560, 72], [640, 46], [725, 22]], [[300, 24], [420, 38], [725, 32]], { path: D });

  const nk = { top: M, face: soil, calm: .62, grass: 2, drip: 8 };
  yield; nooks(p, [[34, 104, 30], [112, 128, 24], [604, 116, 26], [690, 104, 30, 16], [412, 150, 20]], nk);
  // the Elder Trunk
  turn(p); const half = via([[-240, 66], [-120, 74], [50, 86], [200, 100], [290, 116], [340, 142], [372, 178]], 14), cx = y => 236 + Math.sin(y / 90) * 5;
  const rim = x => -222 - noise(x / 9, 4) * 26 - Math.max(0, Math.sin((x - 150) / 26)) * 14;
  for (let y = -270; y < 372; y++) { if (y % 32 === 0) yield; const h = half(y), c = cx(y); for (let x = -h; x <= h; x++) {
    const X = c + x; if (y < rim(X)) continue; const u = (x / h + 1) / 2; let v = MAT.bark(X, y, 5) + .22 - u * .44, r = B;
    if (fbm(X / 11, y / 17 + 3) + (1 - u) * .16 > .73) { r = M; v += .12; } if (u < .03) v += .15; if (u > .93) v -= .1; if (y - rim(X) < 3) v += .25; p.put(X, y, r, v, .4); timber(p, X, y); } }
  // the attic: the broken top is a mossy bowl
  hollow(p, { roof: [[176, -206], [206, -226], [270, -226], [298, -206]], floor: [[176, -204], [298, -204]], d: 18, wall: room, floorR: M, floorV: .4, mat: 'bark', light: [236, -200, 60] });
  yield; for (const [a, w] of [[[[186, -170], [150, -222], [100, -256], [60, -270]], 17], [[[288, -176], [330, -226], [384, -248], [430, -250]], 18], [[[176, -196], [158, -250], [150, -300]], 11], [[[296, -200], [308, -250], [300, -304]], 12], [[[208, -216], [214, -260], [232, -310]], 9]]) tube(p, a, w, 5, B, { moss: M, tip: 16 });
  const top = yield* terraceSteps(p, { f: [[168, -196], [236, -190], [306, -198]], d: 26, top: M, face: B, mat: 'bark', foot: -188, grass: 2, drip: 12 });
  // the Lantern Gallery: a sloping room that climbs through the trunk
  const gal = hollow(p, { roof: [[158, 48], [180, 22], [230, 24], [290, 46], [318, 98]], floor: [[158, 56], [200, 66], [270, 92], [318, 106]], d: 13, wall: room, floorR: room, floorV: .62, mat: 'bark', rim: B, lit, light: [226, 56, 74] });
  // the Lookout: a small round room up high
  const look = hollow(p, { roof: [[196, -92], [214, -120], [252, -120], [274, -90]], floor: [[196, -84], [274, -84]], d: 11, wall: room, floorR: room, floorV: .62, mat: 'bark', rim: B, lit, light: [240, -98, 46] });
  // the Great Hollow at the foot
  yield; const hall = hollow(p, { roof: [[172, 330], [184, 280], [212, 250], [256, 246], [290, 274], [304, 330]], floor: [[172, 338], [236, 346], [304, 338]], d: 22, wall: room, floorR: room, floorV: .56, mat: 'bark', rim: B, lit, light: [240, 298, 92] });
  for (const [x, y, r] of [[190, 0, 6], [284, -40, 7], [214, -152, 5], [292, 150, 6]]) hollow(p, { roof: [[x - r, y], [x, y - r * 2.4], [x + r, y]], floor: [[x - r, y], [x, y + r], [x + r, y]], d: 0, wall: room, mat: 'bark', rim: B, lit, light: [x, y, r * 4] });
  // strands of root wound round the trunk: the way up
  yield; const s1 = tube(p, [[112, 206], [160, 196], [236, 166], [306, 122], [344, 104]], 11, 9, B, { moss: M, shade: 9, tip: 26, tail: 10 });
  const s2 = tube(p, [[146, 60], [170, 42], [232, 4], [292, -40], [312, -58]], 9, 9, B, { moss: M, shade: 8, tip: 22 });

  // boughs
  const bL = tube(p, [[186, -56], [140, -92], [80, -108], [-8, -100]], 15, 7, B, { moss: M });
  yield; const bR = tube(p, [[288, -44], [344, -80], [420, -86], [484, -52], [520, -8], [534, 18]], 15, 6, B, { moss: M });
  const gard = yield* terraceSteps(p, { f: [[-5, -112], [40, -106], [92, -110], [138, -118]], d: 24, top: M, face: soil, mat: 'earth', under: 26, grass: 2, drip: 10 });
  vines(p, 2, 130, -92, 26, 62, RAMP.leaf, .42);
  // bracket fungus: four odd shelves up to the bowl
  const shelf = (x, y, w, h) => { for (let j = -h; j <= h * 2.2; j++) for (let i = -w; i <= w; i++) { const u = i / w, e = Math.sqrt(1 - u * u), t = -h * e * .8, b = h * .5 * e, k = j - b; if (j < t || k > h * 1.5 * e * e * (.75 + .4 * noise(i / 3, y))) continue; const c = j < b; p.put(x + i, y + j, c ? RAMP.gold : RAMP.shell, c ? .4 + (noise((j - t) * .7 / (e + .2), 2) - .5) * .5 + (j - t) / (b - t) * .4 - u * .1 : .7 - k / h * .5 - u * .2 - (i % 4 === 0 ? .12 : 0), .3); note(p, x + i, y + j, 0); } for (let i = -w; i < w; i++) for (let k = 0; k < 6; k++) p.dim(x + i, y + h * 1.5 * Math.sqrt(1 - (i / w) ** 2) + k, .84); return [x, y]; };
  turn(p); const f1 = shelf(306, -98, 24, 10), f2 = shelf(278, -130, 18, 8), f3 = shelf(306, -156, 22, 9), f4 = shelf(282, -182, 15, 7);

  // the Fallen Giant: a hollow log across the right shoulder, with its root plate in the air
  for (const [dx, dy, w] of [[-34, -88, 6], [-8, -112, 8], [24, -100, 7], [44, -64, 6], [-46, -46, 5], [40, -18, 6], [14, -122, 4]]) tube(p, [[676, -14], [676 + dx * .5, -14 + dy * .6], [676 + dx * 1.1, -8 + dy]], w, 1.5, B, { moss: M });
  yield; const log = tube(p, [[402, 34], [500, 26], [600, 8], [684, -12]], 33, 40, B, { moss: M });
  for (let y = -48; y < 48; y++) for (let x = -30; x < 30; x++) { const q = Math.hypot(x / 24, y / 42) + (noise(x / 6, y / 6) - .5) * .2; if (q < 1) p.put(684 + x, -12 + y, q < .5 ? room : B, q < .5 ? .5 - q * .7 : .5 + Math.sin(q * 26) * .16 - x / 90, .4); }
  for (let y = -34; y < 34; y++) for (let x = -14; x < 14; x++) { const q = Math.hypot(x / 12, y / 32); if (q < 1) p.put(403 + x, 34 + y, q > .74 ? D : room, q > .74 ? .85 - x / 50 : .2 + y / 60, .4); }
  const inlog = hollow(p, { roof: [[436, 40], [452, 14], [520, 4], [610, -10], [634, 12]], floor: [[436, 50], [470, 50], [560, 38], [634, 20]], d: 13, wall: room, floorR: M, floorV: .42, mat: 'bark', rim: B, lit, light: [540, 20, 80] });

  // the middle terraces
  const C = yield* wall([[-5, 168], [40, 174], [84, 196], [130, 212], [152, 240]], 34, { path: D });
  tube(p, [[118, 200], [84, 150], [44, 112], [18, 66], [-6, 26]], 10, 7, B, { moss: M, shade: 7 });
  const F = yield* wall([[316, 268], [350, 232], [392, 206], [440, 196], [520, 206], [590, 176], [660, 182], [725, 162]], [[316, 20], [420, 40], [725, 36]], { path: D });
  yield; const grot = hollow(p, { roof: [[436, 166], [452, 116], [500, 96], [548, 104], [580, 154]], floor: [[436, 172], [510, 178], [580, 156]], d: 22, wall: ramp('0f2030 173a44 236058 3d8a6c 6fb884 b9e49a'), floorR: M, floorV: .4, mat: 'earth', rim: M, lit, light: [508, 150, 64] });
  vines(p, 446, 574, x => 100 + Math.abs(x - 508) * .5, 16, 34, RAMP.leaf, .4);
  pool(p, 512, 186, 34, 9, ramp('0f3f5a 1b6f82 2f9ba2 74d2c4 d2fff0'), G);

  yield; nooks(p, [[20, 244, 22], [118, 280, 20], [566, 250, 28], [446, 268, 24], [660, 236, 24]], nk);
  // the lower terraces, sloping into the meadow
  const L = yield* wall([[-5, 292], [50, 300], [96, 330], [136, 372], [168, 408]], [[-5, 38], [110, 34], [168, 14]], { path: D });
  trail(p, [[16, 176], [40, 214], [84, 268], [104, 312]], { mat: 'earth', top: D, face: soil, w: 11, h: 7, steps: 9, grass: .5, blade: M });
  const N = yield* wall([[330, 424], [372, 384], [420, 344], [480, 322], [550, 326], [620, 298], [725, 290]], [[330, 12], [440, 40], [725, 40]], { path: D });
  const slope = tube(p, [[300, 200], [338, 226], [368, 280], [382, 338], [398, 386]], 17, 6, B, { moss: M, shade: 6, tip: 30 });
  // behind the Lantern Gate: a hollow choked with roots, its lamps cold. h.after opens it.
  const dell = { roof: [[508, 290], [522, 240], [560, 212], [620, 196], [682, 204], [714, 262]], floor: [[508, 292], [560, 291], [620, 268], [714, 264]] }, cold = ramp('2a2d42 4a4b5c 6d6c74 8f8a88');
  yield; hollow(p, { ...dell, d: 14, wall: ramp('0d1220 172034 22304a 34465c'), floorR: soil, floorV: .3, mat: 'earth', rim: D });
  yield; for (const [x, y, x1, y1, w] of [[520, 236, 566, 294, 7], [560, 208, 528, 292, 6], [588, 200, 610, 276, 8], [640, 194, 588, 284, 6], [664, 196, 700, 268, 7], [702, 226, 646, 270, 6]]) tube(p, [[x, y], [(x + x1) / 2 + 8, (y + y1) / 2 - 4], [x1, y1]], w, w * .6, B, { moss: G });
  for (const [x, y, l] of [[546, 218, 22], [672, 202, 26]]) lanternPaint(p, x, y, l, 7, cold);
  const up = tube(p, [[716, 292], [676, 252], [628, 214], [596, 172]], 9, 6, B, { moss: M, shade: 7 });

  // the great roots of the trunk running into the meadow
  tube(p, [[150, 300], [118, 344], [66, 388], [10, 410]], 20, 4, B, { moss: M, shade: 5, tip: 24 });
  tube(p, [[178, 336], [160, 372], [126, 402], [92, 432]], 15, 3, B, { moss: M, shade: 5, tip: 20 });
  tube(p, [[304, 326], [326, 366], [366, 392], [420, 402]], 16, 3, B, { moss: M, shade: 5, tip: 20 });

  // the meadow
  const lip = via([[0, 408], [70, 416], [130, 396], [170, 356], [236, 346], [306, 356], [350, 392], [430, 398], [540, 374], [640, 352], [720, 348]], 12);
  const pond = oval(330, 432, 66, 20), run = (x, y) => y > 436 ? .3 - Math.abs(x - (322 - (y - 436) * .6 + Math.sin(y / 15) * 8)) / (28 + (y - 436) * .2) + (noise(x / 9, y / 9) - .5) * .1 : -1, wet = (x, y) => Math.max(pond(x, y), run(x, y));
  yield* groundSteps({ on: p, bottom: CRUST + 12, seed: 21, top: x => lip(x) + noise(x / 12, 3) * 4, water: wet, ramp: G, bank: D, blades: 6200, extra: () => {
    for (let i = 0; i < 230; i++) { const x = rr(0, W), y = rr(360, 500); if (y > lip(x) + 8 && wet(x, y + 4) < -.05 && noise(x / 30, y / 18) > .52) p.flower(x, y, rr(3, 6), pick([[250, 240, 230], [240, 190, 215], [250, 215, 110], [190, 170, 240]])); }
    for (let i = 0; i < 9; i++) p.rock(236 + i * 17, 482 + (i % 2) * 3, 15, 6, RAMP.stone, { pow: 5 });
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, x = 330 + Math.cos(a) * 70, y = 434 + Math.sin(a) * 23; if (wet(x, y) < .1) p.rock(x, y + 3, rr(8, 17), rr(5, 9), RAMP.stone); }
    for (let i = 0; i < 9; i++) { const x = 330 + rr(-44, 44), y = 430 + rr(-9, 9); for (let a = -5; a <= 5; a++) for (let b = -1.6; b <= 1.6; b++) if ((a / 5) ** 2 + (b / 1.8) ** 2 < 1 && !(a > 0 && Math.abs(b) < .6)) p.put(x + a, y + b, RAMP.leaf, .7 - b * .15); if (i % 3 === 0) p.flower(x, y, 1, [245, 180, 210]); }
  } });

  const pt = (T, x, q) => at(T, x, q), S = T.forest, leaf = '#a5c75e', capA = (x, y) => S.shrooms(x, y, glowCap.t, capT), capB = (x, y) => S.shrooms(x, y, glowCap.v, capV);
  const cr = (x, y, a, b, r, lf) => { const t = crown(y + 400, x, y, a, b, r, lf || leaf); t.z = -900 + y; return t; };
  const things = [ ...shineLayer(p, lit),
    ...(yield, []), cr(96, -168, 74, 40, RAMP.leaf), cr(8, -146, 46, 30, RAMP.leafB, '#9dcb86'), cr(232, -300, 92, 40, RAMP.leafB, '#9dcb86'), ...(yield, []), cr(92, -272, 84, 42, RAMP.leaf), cr(168, -300, 70, 34, RAMP.leaf), cr(322, -296, 80, 38, RAMP.leaf), ...(yield, []), cr(408, -262, 80, 40, RAMP.leaf), cr(392, -134, 40, 24, RAMP.leafB, '#9dcb86'), cr(476, -104, 46, 26, RAMP.leaf),
    ...(yield, []), ...[[30, 16], [128, 44]].map(([x]) => S.fern(...pt(A, x, .1), 13)), TREE(...pt(A, 58, .05), 96, RAMP.bloom, { leaf: '#f7cbd9' }), S.bush(...pt(A, 100, .1), RAMP.leafB, .8),
    ...(yield, []), TREE(...pt(E, 364, .1), 92, RAMP.leafB), S.bush(...pt(E, 700, .1), RAMP.leaf), S.fern(...pt(E, 660, .3), 13), capB(...pt(E, 340, .2)),
    ...(yield, []), capA(...pt(gard, 100, .4)), S.fern(...pt(gard, 20, .2), 12), S.bush(...pt(gard, 60, .1), RAMP.bloom, .7), capB(272, -192), S.fern(196, -196, 11),
    ...(yield, []), TREE(...pt(C, 34, .05), 88, RAMP.leafB), S.bush(...pt(C, 82, .1), RAMP.leaf), capA(...pt(C, 118, .3)),
    ...(yield, []), TREE(...pt(F, 408, .1), 84, RAMP.gold, { leaf: '#f2c762' }), TREE(...pt(F, 640, .05), 104, RAMP.bloom, { leaf: '#f7cbd9' }), capA(...pt(F, 462, .15)), S.fern(...pt(F, 560, .2), 15), S.bush(...pt(F, 705, .1), RAMP.leafB), capB(536, 170),
    ...(yield, []), TREE(...pt(L, 20, .05), 104, RAMP.gold, { leaf: '#f2c762' }), S.fern(...pt(L, 66, .15), 14), capA(...pt(L, 100, .25)),
    ...(yield, []), TREE(...pt(N, 700, .05), 96, RAMP.leaf), S.bush(...pt(N, 440, .1), RAMP.leaf), S.fern(...pt(N, 520, .1), 16), S.bush(...pt(N, 580, .05), RAMP.bloom, .9),
    ...(yield, []), capB(192, 342), capA(286, 344), S.crystals(268, 329, RAMP.gold, TEAL, '#ffd98a'),
    ...(yield, []), S.fern(24, 432, 20), S.rock(196, 470, 38, 22, RAMP.stone, M), S.bush(446, 420, RAMP.leafB), capA(66, 452), capB(420, 470), S.fern(268, 474, 18), S.rock(560, 482, 46, 26, RAMP.stone, M), S.bush(690, 410, RAMP.leaf, 1.2), S.fern(660, 470, 22), capA(520, 432),
    ...(yield, []), lamp(238, 300, 60, '#ffb765'), lamp(226, 52, 42, '#ffb765', { z: -300 }), lamp(238, -100, 30, '#ffb765'), lamp(540, 18, 44, '#ffc873'),
    ...(yield, []), waterfall(514, 70, 184, 5, 8, { ramp: '2f9ba2 74d2c4 bdf0e2 ffffff' }), waterfall(486, 208, 306, 6, 8, { ramp: '2f9ba2 74d2c4 bdf0e2 ffffff', z: -100 }), twinkle(512, 186, 34, 9),
  ];
  yield; pool(p, 478, 312, 30, 8, ramp('0f3f5a 1b6f82 2f9ba2 74d2c4 d2fff0'), G);

  // ---- the Root Cathedral ----
  let dl, dr1, dr2, arch, ramp1, floorT;
  const wallR = ramp('0d1524 14233a 1d3a50 2a5a66 3f8580'), F2 = ramp('173a3c 23564a 38775a 5c9c68 95c57e'), cr2 = ramp('1c1620 33242c 513a38 77563f a07a50');
  const deep = { seed: 12, gap: 214, gapW: 32, roof: [[0, 566], [120, 560], [300, 548], [420, 560], [560, 552], [720, 580]], glow: [410, 690, 260, 170], mat: 'earth', crust: cr2, wall: wallR, lip: D, pool: [372, 800, 84, 13], *build(q, roof) {
    reseed(77); const far = hazed(B, '#1d3a50', .62), nearer = hazed(B, '#14233a', .4);
    for (const [x, w, b] of [[330, 9, 10], [470, 13, -14], [560, 8, 6], [120, 10, 10], [650, 12, -8]]) { yield; tube(q, [[x, 540], [x + b, 610], [x - b, 690], [x + b * .6, 775]], w, w * 1.5, far); }
    yield; for (const [x, w, b] of [[420, 5, 20], [286, 4, -16], [610, 6, 24]]) tube(q, [[x, 545], [x + b, 600], [x - b * .4, 680], [x + b, 775]], w, w * .7, nearer);
    const t = (f, d, o) => terraceSteps(q, { f, d, top: F2, face: cr2, mat: 'earth', grass: 1.5, drip: 8, foot: CONFIG.lowest, ...o });
    dr1 = yield* t([[548, 760], [566, 664], [604, 634], [660, 626], [725, 610]], 26);
    const nur = hollow(q, { roof: [[640, 712], [660, 668], [700, 660], [725, 664]], floor: [[640, 716], [725, 712]], d: 14, wall: wallR, floorR: F2, light: [690, 696, 50], rim: cr2 });
    dl = yield* t([[-5, 634], [50, 624], [118, 646], [172, 690], [226, 742], [262, 774]], [[-5, 30], [172, 26], [262, 16]]);
    hollow(q, { roof: [[8, 736], [22, 688], [60, 672], [104, 690], [122, 738]], floor: [[8, 742], [122, 744]], d: 16, wall: wallR, floorR: F2, light: [62, 720, 60], rim: cr2 });
    // the Old Glowcap, a mushroom as big as a house
    turn(q); for (let y = 640; y < 786; y++) { const w = 13 + Math.pow((y - 640) / 146, 3) * 12, c = 404 + Math.sin(y / 50) * 5; for (let x = -w; x <= w; x++) q.put(c + x, y, RAMP.shell, .56 - x / w * .22 + (fbm((c + x) / 3, y / 40) - .5) * .4 - (y < 676 ? .3 * (1 - (y - 640) / 36) : 0), .4), note(q, c + x, y, 0); }
    yield; for (let x = -74; x <= 74; x++) { const u = x / 74, e = Math.sqrt(1 - u * u), a = 636 - 26 * e + Math.abs(u) * 6, b = 640 + 12 * e + Math.abs(u) * 9; for (let y = a; y < b; y++) { const k = (y - a) / (b - a); q.put(404 + x, y, k > .8 ? glowCap.t : ramp('1b5f78 258f9a 48c4bd 9cf0dc'), k > .8 ? .2 + Math.abs(Math.sin(x * .55)) * .3 : .8 - u * .22 - k * .45 + (noise((x + 90) / 9, y / 6) > .72 ? .3 : 0), .5), note(q, 404 + x, y, 0); } }
    arch = tube(q, [[456, 634], [500, 606], [548, 610], [590, 634]], 8, 9, B, { moss: F2 });
    ramp1 = tube(q, [[182, 500], [222, 548], [268, 592], [318, 612], [352, 628]], 13, 7, B, { moss: F2 });
    dr2 = yield* t([[478, 784], [520, 738], [566, 716], [640, 728], [725, 704]], 28);
    floorT = yield* terraceSteps(q, { f: [[-5, 846], [725, 846]], d: via([[0, 84], [240, 80], [420, 70], [520, 66], [720, 78]]), top: F2, face: cr2, foot: 846, grass: 2 });
    pool(q, 372, 800, 84, 13, ramp('0f3f5a 176a80 2fa5a8 86e8d4'), F2);
    for (let i = 0; i < 24; i++) { let x = rr(0, W); if (Math.abs(x - 214) < 40) continue; let y = roof(x) - 6, a = 1.57 + rr(-.3, .3); const n = rr(18, 80), w0 = rr(1, 3); for (let j = 0; j < n; j++) { a += rr(-.14, .14); x += Math.cos(a) * .8; y += .9; const w = w0 * (1 - j / n) + .5; for (let k = -w; k <= w; k++) q.put(x + k, y, B, .66 - (k / w + 1) * .25, .3); } }
  } };
  const D0 = { l: x => [x, 0] };
  things.push(...under(capA(36, 622), capB(150, 660), capA(700, 604), S.crystals(60, 734, RAMP.violet, TEAL, '#c4a0ff'), S.crystals(690, 706, TEAL, RAMP.violet, '#74f0d8'), capB(600, 706), S.fern(560, 704, 13), S.crystals(280, 784, TEAL, RAMP.violet, '#74f0d8'), S.fern(120, 790, 16), capA(486, 796), S.crystals(700, 780, RAMP.violet, TEAL, '#c4a0ff'), capB(24, 792), S.fern(620, 616, 12), lamp(404, 640, 80, '#6ff0dc'), lamp(372, 796, 60, '#6ff0dc'), S.fern(330, 776, 13)));

  const n = {
    g1: [200, 398], g2: [96, 448], g3: [250, 336], g4: [226, 488], g5: [440, 452], g6: [600, 440], hole: [206, 506],
    l1: pt(L, 70), l2: pt(C, 40), l3: pt(C, 116), a1: pt(A, 40), a2: pt(A, 140), t1: [238, 74], t2: pt(E, 350), t3: [236, -88], t4: [236, -200], h1: pt(gard, 60), b1: [390, -94],
    r1: pt(E, 520), r2: pt(E, 690), r3: [540, 32], r4: pt(F, 430), r5: pt(F, 610), r6: pt(F, 700), r7: pt(N, 500), r8: pt(N, 660),
    d1: [404, 620], d2: [60, 612], d3: [650, 614], d4: [610, 706], d5: [280, 770], d6: [530, 778], d7: [90, 736], door: [44, 385],
  };
  const W0 = (a, b, pts, kind) => [a, b, kind, { pts }];
  const links = [
    W0('g2', 'door', [[70, 420], [52, 402]]), W0('g1', 'g2', [[170, 420], [130, 440]]), W0('g1', 'g3', [[222, 366]]), W0('g1', 'g4', [[212, 440]]), W0('g4', 'hole', []), W0('g4', 'g5', [[260, 482], [320, 484], [380, 482], [410, 468]]), W0('g5', 'g6', [[500, 440], [550, 436]]),
    W0('g2', 'l1', [[128, 408], [120, 370], ...along(L, 122, 70)]), W0('l1', 'l2', [[100, 306], [84, 268], [40, 214], [18, 180]]), W0('l2', 'l3', along(C, 40, 116)), W0('l3', 'a1', [[104, 178], [84, 144], [44, 104], [22, 62]]), W0('a1', 'a2', along(A, 40, 140)),
    W0('l3', 't2', cut(s1, 126, 344)), W0('t2', 't1', [[322, 104], [300, 98], [270, 84]]), W0('t1', 'a2', [[200, 60], [172, 54]]), W0('a2', 't3', [...cut(s2, 160, 310), [300, -70], [270, -88]]), W0('t3', 'b1', [[276, -72], [310, -72], ...cut(bR, 330, 390)]), W0('b1', 'r3', [...cut(bR, 390, 520)]),
    W0('t3', 'h1', [[190, -78], ...cut(bL, 176, 100)]), W0('a1', 'h1', [[14, 0], [12, -60], [20, -106]], 'climb'), ['t3', 't4', undefined, { bare: true, pts: [[290, -86], f1, f2, f3, f4, [276, -196]] }],
    W0('t2', 'r1', along(E, 350, 520)), W0('r1', 'r2', along(E, 520, 690, .7)), W0('r1', 'r3', [[450, 48], [480, 42]]), W0('r3', 'r2', [[590, 20], [630, 14], [668, 30]]),
    W0('r4', 'r5', along(F, 430, 610, .72)), W0('r5', 'r6', along(F, 610, 700)), W0('r6', 'r8', [[676, 178], [600, 178], ...cut(up, 604, 706)]), W0('r2', 'r6', [[716, 60], [712, 110]], 'climb'),
    W0('t2', 'r4', [[330, 190], [356, 214], ...along(F, 370, 430)]), W0('r4', 'g5', [[360, 226], ...cut(slope, 356, 396), [412, 420]]), W0('g5', 'r7', [...along(N, 380, 500)]), W0('r7', 'r8', along(N, 500, 660)), W0('r8', 'g6', [[690, 300], [716, 340], [690, 400]]),
    W0('hole', 'd1', [[214, 526], [240, 558], [268, 580], [300, 598], [340, 614]]), W0('d1', 'd3', [[450, 626], [500, 598], [548, 602], [592, 624]]), W0('d3', 'd4', [[584, 640], [560, 680]]), W0('d4', 'd6', [[560, 706], [524, 730], [500, 764]]), W0('d5', 'd6', [[300, 768], [400, 770], [460, 772]]), W0('d5', 'd2', [[240, 742], [180, 684], [120, 636]]), W0('d5', 'd7', [[200, 764], [130, 760]]),
  ];
  const AM = ramp('a8402c d86a34 f39a3c ffc85c fff0b0'), TL = ramp('166a80 2a98a0 58c8bc a8f0dc'), VI = ramp('5f3aa8 8a5cd0 b488ec e4ccff');
  const after = {
    id: 'lantern-garden', name: 'The Lantern Garden', says: 'The roots draw back. Behind the gate, a garden of lanterns wakes.', x: 612, y: 262,
    overlay: { x: 496, y: 150, w: 224, h: 152, z: -3000, paint: () => {
      const q = new Paint(224, 152, 496, 150); reseed(1777);
      hollow(q, { ...dell, d: 26, wall: ramp('0b1c3a 14365a 1d5a72 2f8a88 6cc0a0 c8ecb0'), floorR: ramp('1c4a48 2f7058 58a068 9ccc78 e0f0a0'), floorV: .3, mat: 'earth', rim: M, light: [606, 250, 78] });
      // pale trees far inside, then a shelf to climb to
      for (const [x, h, w] of [[584, 60, 3], [636, 66, 4], [664, 52, 3]]) { const r = ramp('2a6a80 4f9c9c 8accb4 c8f0cc'); tube(q, [[x, 276], [x + 4, 276 - h * .5], [x - 3, 274 - h]], w, 1.5, r); q.foliage(x, 278 - h, 15, 8, r, { clump: 4 }); }
      terrace(q, { f: [[514, 262], [540, 252], [584, 256]], d: 13, under: 15, top: M, face: soil, grass: 1.5, drip: 9, rough: 2 });
      vines(q, 524, 704, x => 210 + Math.abs(x - 620) * .2, 20, 26, RAMP.leaf, .5);
      for (let i = 0; i < 80; i++) { const x = rr(520, 706), y = rr(262, 290); if (q.has(x, y) && q.has(x, y + 4)) q.flower(x, y, rr(3, 7), pick([[255, 206, 120], [150, 240, 220], [214, 180, 255]])); }
      tube(q, [[716, 292], [676, 252], [628, 214], [596, 172]], 9, 6, B, { moss: M, shade: 7 });
      return q;
    } },
    things: [hung(534, 214, 10, 7, AM, '#ffb765'), hung(560, 208, 24, 6, VI, '#c4a0ff'), hung(590, 204, 10, 10, AM, '#ffb765'), hung(652, 198, 14, 10, AM, '#ffb765'), hung(686, 212, 18, 7, TL, '#6ff0dc'), hung(618, 198, 24, 6, TL, '#6ff0dc'),
      capA(526, 288), capB(692, 270), S.shrooms(580, 280, glowCap.v, capV), S.fern(704, 274, 12), lamp(612, 262, 74, '#ffcf8a')],
    spots: [['moonpetal', 536, 280], ['moonpetal', 660, 264], ['moonpetal', 530, 254]],
    nodes: { x1: [556, 288], x2: [552, 249], x3: [676, 266] },
    links: [W0('r7', 'x1', [[520, 312]]), W0('x1', 'x2', [[584, 274], [582, 254]], 'climb'), W0('x1', 'x3', [[590, 280], [620, 270]]), W0('x3', 'r8', [[668, 274]])],
  };
  // ---- marks that permanent events leave (h.events): each has the shape of h.after and works alone, in any order ----
  const star = ramp('2c3a94 2f6cc4 2fa6dc 5cd8e0 b4f4e4 fff6c8'), scorch = ramp('1c1a34 33304e 4c4a66 6f6a80 98a09a'), petal = ramp('84307a bc4a94 e8709c fb9cac ffcfc0 fff0dc');
  const fallen = tube(new Paint(1, 1), [[176, 66], [150, 34], [112, -14], [72, -64], [44, -108]], 17, 11, B); // the line along the top of the storm trunk
  const i2 = x => x > 100 ? RAMP.leaf : RAMP.leafB;
  // a shelf of glowing fungus on the fallen trunk
  const amberCap = ramp('8c4a2c c87a34 f5b04c ffe08a fff6cc'), bracket = (x, y, w) => thing(x, y, w * 2 + 6, w + 10, (q, c, b) => { for (let j = 0; j < w * .7; j++) for (let k = -w; k <= w; k++) { const e = Math.sqrt(1 - (k / w) ** 2), t = w * .32 * (1 - e), h = w * .3 * e + 2; if (j < t || j > t + h) continue; q.put(c + k, b - w * .5 + j, amberCap, .92 - (j - t) / h * .6 - k / w * .1, .3); } }, { tap: 'spores', glow: shine((a, g) => a > 225 && g > 150), halo: [0, -w * .4, w * 1.6, '#ffc66a'] });
  const events = [
    { id: 'fallen-star', name: 'The Star Crater', says: 'A star came down in the meadow. It is still warm, and it still shines.', x: 654, y: 440, moment: 'star',
      overlay: { x: 574, y: 408, w: 146, h: 84, z: -3000, paint: () => {
        const q = new Paint(146, 84, 574, 408); reseed(5101); const cx = 654, cy = 450;
        for (let y = 408; y < 492; y++) for (let x = 574; x < 720; x++) { const dx = (x - cx) / 58, dy = (y - cy) / 25, d = Math.hypot(dx, dy) + (noise(x / 7, y / 5) - .5) * .16, a = Math.atan2(dy, dx), ray = d > 1 && d < 1.38 && Math.cos(a * 9 + 1) > .45 + (d - 1) * 1.4;
          if (d > 1 && !ray) continue; if (ray) { q.put(x, y, scorch, .62 - (d - 1) * .4, .5); continue; }
          if (d > .84) { q.put(x, y, D, dy < 0 ? .95 - (1 - d) * 2 : .5 + (1 - d) * 2, .4); continue; }
          const w = d / .84; q.put(x, y, w < .5 ? star : scorch, w < .5 ? .78 - w * 1.1 : (dy < 0 ? .2 : .5) + (1 - w) * .5 + (fbm(x / 6, y / 4) - .5) * .4, .5); }
        for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; q.rock(cx + Math.cos(a) * 58, cy + Math.sin(a) * 25 + 4, rr(8, 16), rr(6, 11), soil, { cap: i % 3 ? M : null }); }
        for (let i = 0; i < 34; i++) { const a = rr(0, 6.283), k = rr(1.12, 1.4); q.flower(cx + Math.cos(a) * 58 * k, cy + Math.sin(a) * 25 * k + 3, rr(4, 8), pick([[180, 242, 236], [255, 250, 220], [150, 200, 250]])); }
        return q;
      } },
      paintThings: () => [thing(650, 456, 84, 78, (q, c, b) => { for (const [a, L, w] of [[-2.75, 25, 6], [-.35, 27, 6], [-2.1, 40, 8], [-1.0, 38, 8], [-1.5, 60, 12]]) shard(q, c, b - 5, a, L, w, star); q.rock(c - 9, b, 24, 11, scorch); q.rock(c + 12, b + 1, 20, 9, scorch); }, { tap: 'crystal', glow: shine((a, g, b) => g > 180), halo: [0, -30, 60, '#58c8e8'] }),
        motes(650, 452, 34, 84, '190,250,240', { n: 14, z: 470 }), lamp(652, 448, 80, '#4fb8e0', { z: 380 })],
      spots: [['moonpetal', 600, 474], ['moonpetal', 704, 476]],
      nodes: { fs1: [624, 452], fs2: [686, 456] },
      links: [W0('g6', 'fs1', [[610, 446]]), W0('fs1', 'fs2', [[634, 464], [660, 468]])] },
    { id: 'storm-trunk', name: 'The Storm Trunk', says: 'The storm laid down an old tree. It leans on the hanging garden now, a new way up.', x: 112, y: -20, moment: 'storm',
      overlay: { x: 6, y: -168, w: 206, h: 256, z: -3000, paint: () => {
        const q = new Paint(206, 256, 6, -168); reseed(5202); const wood = ramp('4a2c30 7a4a3a b07848 dca866 f6d898');
        for (const [x, y, w] of [[206, 22, 5], [208, 54, 7], [198, 82, 6], [168, 86, 5], [186, 14, 4], [146, 78, 4]]) tube(q, [[176, 60], [(176 + x) / 2 + 4, (60 + y) / 2 - 3], [x, y]], w, 1.2, B);
        tube(q, [[176, 66], [150, 34], [112, -14], [72, -64], [44, -108]], 17, 11, B, { moss: M });
        for (const [x, y, x1, y1] of [[132, 10, 176, -24], [92, -40, 128, -78], [84, -48, 46, -40]]) { tube(q, [[x, y], [(x + x1) / 2, (y + y1) / 2 + 4], [x1, y1]], 6, 2, B, { moss: M }); q.foliage(x1, y1 - 3, 17, 10, i2(x1), { clump: 4 }); }
        for (const [a, L] of [[-2.6, 26], [-2.2, 34], [-1.9, 38], [-1.5, 30], [-1.15, 22]]) shard(q, 44, -106, a, L, 5, wood);
        for (let j = -15; j <= 15; j++) for (let k = -20; k <= 20; k++) { const d = Math.hypot(j / 15, k / 20); if (d < 1) q.put(178 + k * .72 + j * .5, 66 + k * .5 - j * .8, d > .8 ? B : wood, d > .8 ? .4 : .35 + Math.sin(d * 24) * .16 + (1 - d) * .3, .4); }
        return q;
      } },
      paintThings: () => [bracket(122, 8, 20), bracket(96, -22, 17), bracket(138, 34, 15), motes(110, 10, 60, 80, '214,255,170', { n: 10, z: 70 }), S.fern(150, 40, 9), S.fern(78, -60, 9), lamp(112, -8, 46, '#ffc66a')],
      spots: [['sunbell', 190, 84]],
      nodes: { st1: [104, -32] },
      links: [W0('a2', 'st1', [[156, 54], ...cut(fallen, 152, 110)]), W0('st1', 'h1', cut(fallen, 96, 52))] },
    { id: 'elder-bloom', name: 'The Elder Bloom', says: 'After a hundred years, the old tree flowers at its very top.', x: 238, y: -226, moment: 'sprout',
      paintThings: () => [greatBloom(238, -192, 1, petal, '#ffc4d8'), motes(238, -200, 60, 74, '255,214,226', { n: 16, z: -150 }), lamp(238, -226, 90, '#ffb8d0', { z: -250 })],
      spots: [['moonpetal', 184, -192], ['sunbell', 294, -194]],
      nodes: { eb1: [212, -196] }, links: [W0('t4', 'eb1', [])] },
  ].map(paintedLate);
  yield* standOutSteps(p); const way = { tread: ramp('6b4a3a 8f6a4a b08a5e cfae7c e6cd9c'), deep: { tread: ramp('3f5a58 5f8074 86a78c b0cca4 d4e6bc') } }; yield* layWaysSteps(p, n, links, deep, way);
  doorstep(p, [[44, 386], [50, 400], [66, 416], [88, 436]], D, RAMP.stone, { plain: 1 });
  // ---- the old keeper's burrow: a small round door between two roots, shut (see h.mystery) ----
  things.push(prop(44, 380, 54, 54, S => {
    S.area(-21, -42, 21, -1, (x, y) => { const d = Math.hypot(x, y + 21); return d > 21 ? null : d > 16.4 ? [RAMP.stone, .74 - x / 70 - (y + 21) / 60 - (Math.floor(Math.atan2(y + 21, x) * 3.2 + 20) % 2 ? .18 : 0)] : d > 15 ? [KEEP.iron, 0] : [KEEP.wood, .7 - ((x + 40) % 7 < 1 ? .4 : 0) - (y + 21) / 80 - x / 90]; });
    S.ball(0, -27, 4.6, 4.6, KEEP.brass); S.ball(0, -27, 3, 3, KEEP.glass, { v: .1, line: 0 }); S.limb([[0, -30], [0, -24]], .6, .6, KEEP.wood, { line: 0 }); S.ball(10, -19, 2, 2, KEEP.brass, { v: .1 });
    for (const y of [-30, -12]) S.limb([[-14, y], [-6, y]], 1.1, .8, KEEP.iron, { v: .1 });
    for (const k of [-1, 1]) S.limb([[k * 5, -44], [k * 17, -39], [k * 23, -26], [k * 21, -10], [k * 24, -1]], 2.2, 3, B, { v: k * -.08 }); S.ball(-14, -39, 8, 3.2, M, { rot: -.5, v: .06 }); S.ball(12, -40, 9, 3, M, { rot: .5, v: .1 });
  }, { id: 'keeper-door', z: -2000 }));
  const mystery = {
    clues: [
      clue('cup', 309, 476, 20, 18, S => { S.limb([[4, -9], [8, -8], [7, -4], [4, -3]], 1, 1, KEEP.cloth); S.ball(0, -6, 5.4, 6, KEEP.cream, { tex: (u, w) => w < -.6 ? 0 : w > -.1 && w < .3 ? [KEEP.cloth, .1] : null }); S.ball(0, -10, 4.8, 1.4, KEEP.wood, { v: -.1 }); }),
      clue('ribbon', 281, -140, 22, 20, S => { const c = KEEP.cloth; S.limb([[0, -9], [-3, -4], [-6, 0]], 1.7, 1.2, c); S.limb([[0, -9], [4, -5], [5, 0]], 1.7, 1.2, c, { v: -.08 }); S.ball(-4.6, -11, 4.6, 3, c, { rot: .4, v: .08 }); S.ball(4.6, -11, 4.6, 3, c, { rot: -.4, v: .02 }); S.ball(0, -10, 2, 2.2, c, { v: .2 }); }),
      clue('bootprint', 571, 430, 24, 16, S => { const m = ramp('241a24 38282c 543c38 785848 a08060'); S.ball(0, -5, 10, 5.4, m, { v: .16 }); S.ball(2.6, -5.4, 5.2, 3.2, m, { v: -.36, line: 0 }); S.ball(-5.6, -4.6, 2.4, 2.4, m, { v: -.36, line: 0 }); dots(S, m[3], [0, -7, 1, 3], [2.4, -7, 1, 3], [4.8, -7, 1, 3], [-6, -5, 1, 2]); }),
      clue('songbook', 406, 778, 24, 18, S => { S.ball(-4.6, -5.6, 5.4, 4.2, KEEP.can, { v: -.1, rot: .16 }); S.ball(4.8, -5.6, 5.4, 4.2, KEEP.can, { v: -.1, rot: -.16 }); S.ball(-4.2, -6.6, 4.6, 3.4, KEEP.cream, { rot: .16, v: .16 }); S.ball(4.4, -6.6, 4.6, 3.4, KEEP.cream, { rot: -.16, v: .16 }); dots(S, [70, 50, 70], [-7, -7, 5, .6], [-6.4, -5, 4, .6], [2, -7, 5, .6], [2.4, -5, 4, .6], [-5, -8.4], [4, -8.6], [6, -6.4]); S.limb([[0, -3], [1.4, 0]], .7, .7, KEEP.cloth); }),
    ],
    door: { x: 25, y: 343, w: 38, h: 34 },
    secret: paintedLate({ removes: ['keeper-door'], id: 'keeper-burrow', name: 'The Keeper\'s Burrow', says: 'The little door swings in. Someone slept here, and left the lantern lit for you.', x: 48, y: 350,
      overlay: { x: 0, y: 302, w: 112, h: 92, z: -3000, paint: () => {
        const q = new Paint(112, 92, 0, 302), wall = ramp('2c1a26 4a2c30 74483a a87048 d8a468 f4d49a'); reseed(6101);
        hollow(q, { roof: [[0, 336], [16, 316], [46, 308], [76, 316], [96, 344]], floor: [[0, 384], [44, 383], [70, 375], [96, 350]], d: 16, wall, floorR: KEEP.wood, floorV: .66, mat: 'earth', rim: M, light: [50, 338, 62] });
        for (let j = -7; j <= 7; j++) for (let i = -28; i <= 28; i++) { const d = Math.hypot(i / 28, j / 4.4); if (d < 1) q.put(46 + i, 379 + j, d > .72 ? KEEP.cream : KEEP.cloth, .72 - (Math.floor(d * 7) % 2) * .16, .2); }
        return q;
      } },
      paintThings: () => [prop(24, 377, 44, 30, S => { S.limb([[-17, -2], [-17, -17]], 1.6, 1.6, KEEP.wood, { v: .1 }); S.limb([[17, -2], [17, -10]], 1.6, 1.6, KEEP.wood); S.limb([[-16, -5], [16, -5]], 2.6, 2.6, KEEP.wood); S.ball(-10, -11, 6, 3.6, KEEP.cream, { v: .1 }); S.ball(4, -9.4, 12.6, 5, KEEP.blue, { tex: (u, w) => [[KEEP.cloth, KEEP.blue, KEEP.brass, KEEP.can][(Math.floor(u * 4 + 8) + Math.floor(w * 2 + 4)) & 3], .08] }); }),
        prop(74, 346, 34, 22, S => { [KEEP.cloth, KEEP.blue, KEEP.brass, KEEP.can, KEEP.cloth].forEach((r, i) => S.limb([[-9 + i * 4.4, -4], [-9 + i * 4.4, -[11, 13, 10, 12, 9][i]]], 1.7, 1.7, r, { v: .06 })); S.limb([[-13, -2], [13, -2]], 1.4, 1.4, KEEP.wood, { v: .1 }); }, { z: 340 }), // a shelf of books
        potted(77, 367, KEEP.cloth, S => { S.limb([[0, -7], [0, -15]], .8, .6, RAMP.leafB); S.ball(-3, -16, 3, 1.7, RAMP.leafB, { rot: .5, v: .2 }); S.ball(3, -18, 3, 1.7, RAMP.leafB, { rot: -.5, v: .25 }); }), wateringCan(58, 381), ...keeperLantern(46, 338, 12, 330), motes(50, 376, 34, 50, '255,226,170', { n: 7, z: 384 })],
      nodes: { ks1: [44, 382] }, links: [W0('door', 'ks1', [])] }),
  };
  HABITATS.forest.mystery = mystery;
  laterWays(p, n, [after, ...events, mystery.secret], way);
  const beds = [{ id: 'mossback-bed-1', for: 'mossback', x: 608, y: 404 }, { id: 'mossback-bed-2', for: 'mossback', x: 604, y: 146 }, { id: 'wickertail-bed-1', for: 'wickertail', x: 254, y: 64 }, { id: 'wickertail-bed-2', for: 'wickertail', x: 222, y: -98 }]; // where the creatures of this habitat curl up, just behind the ways
  return { beds, after, events, mystery, ground: p, things, deep, nodes: n, links, spots: [
    ['sunbell', 124, 405], ['moonpetal', 124, 470], ['sunbell', 284, 408], ['moonpetal', 234, 424], ['sunbell', 60, 480], ['moonpetal', 398, 440], ['sunbell', ...pt(L, 44, .15)], ['moonpetal', ...pt(C, 58, .15)], ['sunbell', ...pt(C, 100, .15)], ['moonpetal', 214, 338], ['sunbell', ...pt(E, 384, .7)], ['moonpetal', ...pt(F, 380, .8)],
    ['sunbell', ...pt(A, 84, .8)], ['moonpetal', ...pt(gard, 84, .8)], ['sunbell', 232, -192], ['moonpetal', 404, -92], ['sunbell', ...pt(E, 600, .8)], ['moonpetal', ...pt(F, 676, .8)], ['sunbell', ...pt(N, 560, .1)], ['moonpetal', 480, 470], ['sunbell', 640, 476],
    ['moonpetal', 372, 624, 624, 1], ['moonpetal', 86, 622, 622, 1], ['moonpetal', 646, 712, 712, 1], ['moonpetal', 230, 786, 786, 1], ['moonpetal', 580, 790, 790, 1]],
    regions: [{ id: 'foot', name: 'Elderfoot Meadow', x0: 0, y0: 90, x1: 420, y1: 508 }, { id: 'spring', name: 'Fernspring', x0: 420, y0: 90, x1: 720, y1: 508 }, { id: 'giant', name: 'The Fallen Giant', x0: 350, y0: -350, x1: 720, y1: 90 }, { id: 'crown', name: 'The Lantern Trunk', x0: 0, y0: -350, x1: 350, y1: 90 }, { id: 'roots', name: 'The Root Cathedral', x0: 0, y0: 508, x1: 720, y1: 840 }] };
};
