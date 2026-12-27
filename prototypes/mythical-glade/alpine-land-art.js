// Alpine: Starfall Heights. A broad snowy massif: a horn with a switchback trail, a glacier leaning off its shoulder, a frozen cascade in the middle and warm springs on the far side.
LAND.alpine = function* () {
  const p = new Paint(W, CRUST + 12 - LAND_TOP, 0, LAND_TOP), lit = litPaint(p), N = RAMP.snow, K = ramp('252c4e 38456e 53668f 7488ab 9aaac2 c3cfda'), I = ramp('2a55a0 3f7cc4 66aee2 9dd8f3 d2f2fb ffffff'), IT = ramp('6fa8dc 98cbee bfe4f7 dcf3fb f4fdff ffffff'), packed = ramp('7f93bb a0b4d2 bccde2 d3e0ee'), GR = ramp('2f5a56 47795f 6a9869 93b479 bccd8c');
  const land = (f, d, o) => terraceSteps(p, { f, d, top: N, face: K, mat: 'crag', cap: 16, drip: 0, path: packed, ...o }), ice = (f, d, o) => terraceSteps(p, { f, d, top: IT, face: I, mat: 'ice', cap: 7, drip: 0, rough: 4, ...o });
  const icicles = (q, x0, x1, y, n, len) => { const Y = asLine(y); for (let i = 0; i < n; i++) { const x = rr(x0, x1), h = len * rr(.3, 1.1), w = rr(1.2, 3.6), y0 = Y(x) - 1; for (let j = 0; j < h; j++) { const k = w * (1 - j / h); for (let e = -k; e <= k; e++) q.put(x + e, y0 + j, I, .9 - (e / w + 1) * .26, .2); } } };
  reseed(3001);

  // the Horn, and the saddle behind the glacier
  const hornR = hazed(K, '#7fa0d0', .16);
  yield* terraceSteps(p, { f: [[20, 40], [52, -40], [84, -110], [112, -190], [140, -252], [168, -296], [190, -276], [220, -216], [256, -160], [310, -140], [380, -136], [430, -110], [500, -40], [560, 30]], d: 8, top: N, face: hornR, mat: 'crag', cap: 46, drip: 0, rough: 6, soft: 4, patch: N, patchAt: .64 });
  const seat = yield* land([[128, -226], [166, -236], [212, -222]], 17, { under: 14, cap: 6 });
  yield; const z1 = trail(p, [[104, -144], [160, -152], [220, -140], [276, -122]], { mat: 'crag', top: packed, face: K, w: 10, h: 8 }), z2 = trail(p, [[104, -148], [150, -166], [204, -194]], { mat: 'crag', top: packed, face: K, w: 9, h: 7 }), z3 = trail(p, [[178, -226], [196, -212], [208, -196]], { mat: 'crag', top: packed, face: K, w: 8, h: 6 });

  // the high shoulder
  const S1 = yield* land([[-5, -34], [50, -50], [110, -40], [170, -54], [240, -86], [300, -112], [360, -110], [420, -92]], 32);
  const z4 = trail(p, [[20, -48], [56, -92], [104, -142]], { mat: 'crag', top: packed, face: K, w: 10, h: 8 });
  // the Needle's Eye, a hole worn right through the mountain
  const S2 = yield* land([[-5, 72], [50, 58], [120, 64], [190, 84], [246, 108]], 32);

  // the Sleeping Glacier
  const G = yield* ice([[296, -98], [370, -78], [450, -36], [530, 4], [604, 46], [650, 92], [676, 150]], [[296, 24], [380, 46], [530, 50], [640, 30], [676, 6]], { foot: 220, rough: 5 });
  for (const [x, w] of [[402, 26], [452, 34], [506, 30], [560, 34], [608, 22]]) for (let i = 0; i < w; i++) { const X = x + i, y = G.y(X, .14 + i / w * .6), t = Math.sin(i / w * 3.14) * 3.4; for (let k = -t; k <= t; k++) p.put(X, y + k, I, k < 0 ? .06 : .3, .3); p.put(X, y + t + 1, N, 1); p.put(X, y - t - 1, IT, .5); }
  yield; const blue = hollow(p, { roof: [[452, 142], [466, 92], [506, 58], [560, 66], [598, 112], [612, 142]], floor: [[452, 148], [612, 138]], d: 18, wall: ramp('12286a 1f4c9c 347fce 62b4ec a6e2fa f0feff'), floorR: IT, floorV: .4, mat: 'ice', rim: IT, lit, light: [530, 104, 78] });
  icicles(p, 470, 596, x => 60 + Math.abs(x - 530) * .7, 22, 22);

  // the frozen cascade: broad ice steps you can walk
  const I1 = yield* ice([[226, 112], [250, 96], [310, 90], [390, 98], [444, 128]], 30);
  const I2 = yield* ice([[196, 204], [226, 184], [300, 172], [370, 184], [436, 222]], 32);
  const I3 = yield* ice([[182, 296], [216, 276], [290, 258], [356, 268], [416, 306]], 34);
  for (const [T0, a, b, n, l] of [[I1, 236, 430, 34, 40], [I2, 206, 424, 40, 46], [I3, 196, 404, 40, 40]]) icicles(p, a, b, x => T0.f(x) + 3, n, l);
  const w1 = trail(p, [[396, 98], [420, 140], [414, 172], [388, 186]].sort((a, b) => a[0] - b[0]), { mat: 'ice', top: IT, face: I, w: 11, h: 7 });
  const w2 = trail(p, [[204, 262], [224, 226], [262, 178]], { mat: 'ice', top: IT, face: I, w: 11, h: 7 });

  // the warm springs: cream terraces that hold hot water
  const cream = ramp('6d5a6a 957a78 bf9f88 dfc6a4 f4e6c8 fffaea'), hot = ramp('0f6f8c 1fa0a8 57d0c0 a8f0dc f0fff4'), spring = (f, d, o) => terraceSteps(p, { f, d, top: cream, face: cream, mat: 'sand', drip: 0, rough: 5, bands: (x, y) => noise(x / 4, y / 60) > .62 ? N : null, ...o });
  const P1 = yield* spring([[452, 164], [500, 150], [580, 142], [660, 128], [725, 118]], [[452, 16], [580, 34], [725, 36]]);
  const P2 = yield* spring([[422, 252], [470, 230], [560, 222], [650, 206], [725, 198]], [[422, 14], [560, 40], [725, 38]]);
  const P3 = yield* spring([[396, 342], [440, 318], [520, 304], [620, 296], [725, 282]], [[396, 14], [520, 42], [725, 40]]);
  const hp = [[636, 122, 34, 8], [700, 108, 22, 6], [520, 214, 40, 9], [620, 200, 30, 8], [566, 290, 42, 9], [676, 276, 34, 8]]; for (const q of hp) pool(p, ...q, hot, cream);
  const q1 = trail(p, [[470, 226], [500, 196], [540, 170], [566, 146]], { mat: 'sand', top: cream, face: cream, w: 11, h: 7 }), q2 = trail(p, [[600, 284], [640, 256], [690, 226], [712, 204]], { mat: 'sand', top: cream, face: cream, w: 11, h: 7 });

  // the near slopes on the left, with the wind-carved shelter
  const S3 = yield* land([[-5, 188], [60, 180], [130, 190], [180, 210], [216, 246]], 34);
  yield; const nook = hollow(p, { roof: [[36, 156], [48, 118], [92, 100], [146, 112], [172, 168]], floor: [[36, 160], [100, 164], [172, 174]], d: 14, wall: ramp('1a1830 33284a 5b3d50 96604c d99a58 ffdc94'), floorR: packed, floorV: .3, mat: 'crag', rim: N, lit, light: [104, 146, 60] });
  const z5 = trail(p, [[178, 82], [204, 128], [196, 166], [170, 196]].sort((a, b) => a[0] - b[0]), { mat: 'crag', top: packed, face: K, w: 10, h: 8 });
  const S4 = yield* land([[-5, 296], [50, 288], [110, 306], [160, 336], [200, 376], [216, 400]], [[-5, 36], [110, 34], [216, 10]]);
  const z6 = trail(p, [[20, 194], [44, 232], [86, 270], [120, 306]], { mat: 'crag', top: packed, face: K, w: 11, h: 8 });
  const eye = hollow(p, { roof: [[4, 22], [14, -8], [34, -18], [58, -6], [70, 26]], floor: [[4, 26], [70, 30]], wall: K, through: 9, mat: 'crag', rim: N });

  // the snowfield
  const lip = via([[0, 400], [80, 404], [160, 398], [210, 380], [280, 360], [360, 362], [420, 376], [520, 372], [640, 356], [720, 352]], 12);
  yield* groundSteps({ on: p, bottom: CRUST + 12, seed: 61, top: x => lip(x) + noise(x / 12, 4) * 4, water: null, ramp: N, bank: RAMP.slate, blades: 0, extra: () => {
    const pts = []; for (let i = 0; i < 5200; i++) pts.push([rr(0, W), rr(372, 516)]); pts.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of pts) if (y > lip(x) + 8 && fbm(x / 30, y / 13) > .53) p.blade(x, y, rr(3, 7), RAMP.meadow, rr(.2, .55), rr(-2, 2));
    for (let i = 0; i < 260; i++) { const x = rr(0, W), y = rr(384, 500); if (y > lip(x) + 8 && fbm(x / 30, y / 13) > .56) p.flower(x, y, rr(3, 6), pick([[170, 180, 250], [250, 250, 255], [230, 170, 225]])); }
    pool(p, 318, 414, 78, 16, I, N); for (let i = 0; i < 9; i++) { let x = 318 + rr(-50, 50), y = 414 + rr(-8, 8); for (let j = 0; j < 22; j++) { x += 1; y += rr(-.7, .7); if (((x - 318) / 74) ** 2 + ((y - 414) / 13) ** 2 < 1) p.put(x, y, IT, .98); } }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; p.rock(318 + Math.cos(a) * 82, 418 + Math.sin(a) * 18, rr(8, 20), rr(5, 10), RAMP.slate, { cap: N, pow: .9 }); }
  } });
  const w3 = trail(p, [[226, 390], [262, 352], [320, 312], [346, 272]], { mat: 'ice', top: IT, face: I, w: 13, h: 8 });

  const pt = (T, x, q) => at(T, x, q), Pn = (T0, x, h, w, q = .1) => T.pine(...at(T0, x, q), h, w, true);
  const fire = thing(112, 170, 26, 24, (q, c, b) => { for (const [a, k] of [[-1, 0], [1, 1]]) for (let i = -8; i <= 8; i++) for (let j = 0; j < 3; j++) q.put(c + i, b - j - (i * a + 8) * .25, RAMP.bark, .7 - j * .2); for (let i = 0; i < 13; i++) { const w = 4.6 * Math.sin((i + 2) / 15 * 3.14) + .5; for (let k = -w; k <= w; k++) q.rgb(c + k + Math.sin(i / 2) * 1.2, b - 4 - i, Math.abs(k) < w * .5 && i < 8 ? [255, 246, 190] : i < 8 ? [255, 190, 90] : [246, 128, 70]); } }, { tap: 'crystal', glow: shine((r, g, b) => r > 240 && g > 120), halo: [0, -8, 40, '#ffb765'] });
  const things = [...shineLayer(p, lit), fire,
    ...(yield, []), T.crystals(148, -238, RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(...pt(S1, 330, .15), RAMP.violet, RAMP.ice, '#c4a0ff'), Pn(S1, 104, 52, 26), Pn(S1, 140, 40, 20, .3), Pn(S1, 14, 58, 28), Pn(S1, 226, 34, 18),
    ...(yield, []), Pn(S2, 100, 66, 32), Pn(S2, 134, 48, 24, .25), Pn(S2, 224, 50, 24), T.tuft(...pt(S2, 90, .7), 9, GR),
    ...(yield, []), Pn(G, 660, 40, 20, .2), T.crystals(...pt(G, 474, .2), RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(572, 138, RAMP.ice, RAMP.ice, '#86c8ff'), T.crystals(478, 142, RAMP.violet, RAMP.ice, '#c4a0ff'),
    ...(yield, []), T.crystals(...pt(I1, 290, .2), RAMP.ice, RAMP.ice, '#86c8ff'), T.crystals(...pt(I2, 324, .2), RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(...pt(I3, 238, .25), RAMP.violet, RAMP.ice, '#c4a0ff'), T.alpine.rock(...pt(I1, 250, .4), 26, 16, RAMP.slate, N),
    ...(yield, []), Pn(P1, 486, 40, 20, .1), T.alpine.rock(...pt(P1, 590, .1), 30, 18, RAMP.slate, N), Pn(P2, 706, 52, 26, .05), T.alpine.rock(...pt(P2, 440, .3), 30, 20, RAMP.slate, N), T.bush(...pt(P2, 572, .05), GR, .8), Pn(P3, 706, 70, 34, .02), T.bush(...pt(P3, 484, .1), GR, .9), T.tuft(...pt(P3, 640, .1), 10, GR), T.tuft(...pt(P2, 666, .1), 9, GR),
    ...(yield, []), Pn(S3, 6, 78, 36), Pn(S3, 194, 46, 24, .3), T.tuft(...pt(S3, 30, .6), 9, GR), Pn(S4, 18, 96, 42, .05), Pn(S4, 142, 58, 28, .1), T.alpine.rock(...pt(S4, 74, .1), 34, 20, RAMP.slate, N),
    ...(yield, []), T.pine(28, 420, 104, 46, true), T.pine(64, 412, 78, 36, true), T.pine(444, 398, 92, 42, true), T.pine(478, 406, 120, 52, true), T.pine(694, 414, 118, 52, true), T.pine(716, 432, 96, 44, true), T.pine(650, 384, 70, 34, true),
    ...(yield, []), T.crystals(140, 428, RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(408, 432, RAMP.violet, RAMP.ice, '#c4a0ff'), T.crystals(540, 408, RAMP.ice, RAMP.violet, '#86c8ff'), T.alpine.rock(200, 404, 40, 25, RAMP.slate, N), T.alpine.rock(66, 474, 48, 27, RAMP.slate, N), T.alpine.rock(470, 474, 42, 24, RAMP.slate, N), T.tuft(170, 462, 12, RAMP.meadow), T.tuft(296, 470, 12, RAMP.meadow), T.tuft(560, 480, 14, RAMP.meadow),
    ...(yield, []), ...hp.map(q => twinkle(...q)), ...hp.map(q => steam(q[0], q[1], q[2] * .8, 56, { z: q[1] + 4 })), waterfall(520, 224, 286, 7, 10, { ramp: '57d0c0 a8f0dc d8fff0 ffffff', z: -90 }), waterfall(636, 130, 194, 6, 9, { ramp: '57d0c0 a8f0dc d8fff0 ffffff', z: -100 }), waterfall(566, 300, 372, 8, 12, { ramp: '57d0c0 a8f0dc d8fff0 ffffff', z: -80 }),
    ...(yield, []), lamp(530, 104, 54, '#86c8ff', { z: 0 }), lamp(106, 146, 46, '#ffb765', { z: 0 })];

  // ---- the Star Geode ----
  const ck = ramp('263a72 3a5a98 5f88c4 93bfe4 d0ecfa'), wl = ramp('101c4c 1a3474 27589e 4287c4 86c4e8');
  let g1, g2, rimT;
  const deep = { seed: 52, gap: 214, gapW: 34, roof: [[0, 552], [150, 548], [300, 556], [420, 548], [540, 540], [720, 556]], glow: [500, 690, 280, 170], mat: 'crag', crust: ck, wall: wl, lip: N, pool: [270, 802, 74, 11], drips: 20, *build(q, roof) {
    reseed(99); for (const [x, w, h] of [[300, 20, 150], [352, 13, 96], [60, 16, 120], [700, 18, 170]]) for (let j = 0; j < h; j++) { if (j % 40 === 0) yield; const hw = w * Math.pow(1 - j / h, .7) + 2; for (let k = -hw; k <= hw; k++) q.put(x + k, 776 - j, hazed(I, '#1a3474', .5), .5 - k / hw * .3 + (noise(j / 9, x) - .5) * .3, .5); }
    const t = (f, d, o) => terraceSteps(q, { f, d, top: N, face: ck, mat: 'crag', cap: 9, drip: 0, foot: CONFIG.lowest, ...o });
    // the ice slide: a long chute that folds back under itself
    const chute = function* (f) { const T1 = yield* terraceSteps(q, { f, d: 21, under: 34, top: IT, face: I, mat: 'ice', cap: 6, drip: 0 }); icicles(q, f[0][0] + 14, f[f.length - 1][0] - 14, x => T1.f(x) + 22, 16, 26); return T1; };
    g1 = yield* chute([[24, 634], [60, 618], [120, 580], [176, 530], [206, 500]]); 
    yield* t([[-5, 646], [30, 650], [52, 690], [66, 750]], 20);
    g2 = yield* chute([[30, 646], [80, 662], [140, 690], [190, 726], [226, 762]]);
    // the geode, cracked open, as wide as a house
    const cx = 516, cy = 688, rx = 150, ry = 92; for (let y = -ry; y <= ry; y++) { if (y % 20 === 0) yield; for (let x = -rx; x <= rx; x++) { const a = Math.atan2(y / ry, x / rx), r = Math.hypot(x / rx, y / ry) + (noise(a * 5 + 20, 3) - .5) * .1; if (r > 1) continue; const X = cx + x, Y = cy + y; if (r > .9) q.put(X, Y, ck, .56 - x / 340 - y / 260 + cell(X / 12, Y / 11, 3) * .9, .4); else if (r > .86) q.put(X, Y, RAMP.violet, .95 - x / 500); else q.put(X, Y, ramp('1c0f48 33206c 54389c 7f5cc8 b592ee e6d2ff'), .2 + (1 - Math.min(1, Math.hypot(x / 110, (y - 24) / 66))) * .6 + cell(X / 17, Y / 15, 5) * .7, .6); } }
    for (let i = 0; i < 54; i++) { const a = i / 54 * 6.283 + rr(-.05, .05), big = i % 3 === 0; if (Math.sin(a) > .86) continue; shard(q, cx + Math.cos(a) * rx * .88, cy + Math.sin(a) * ry * .88, Math.atan2(-Math.sin(a) * ry, -Math.cos(a) * rx) + rr(-.3, .3), big ? rr(26, 42) : rr(12, 22), big ? 5 : 3, i % 5 === 0 ? I : i % 4 === 0 ? PINK : RAMP.violet); }
    for (const [x, L, a, r] of [[470, 50, -1.9, RAMP.violet], [492, 74, -1.65, I], [520, 58, -1.4, RAMP.violet], [560, 40, -1.2, PINK]]) shard(q, x, 768, a, L, 9, r);
    for (let x = 392; x < 640; x++) for (let y = 752 + Math.abs(x - 516) * .02 | 0; y < 776; y++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < .8) q.put(x, y, RAMP.violet, .62 + (fbm(x / 9, y / 3) - .5) * .7 - (y - 752) / 70, .5);
    rimT = yield* t([[392, 640], [420, 620], [470, 602], [540, 596], [600, 606], [644, 632]], 17, { under: 9, foot: undefined });
    yield* t([[650, 790], [664, 700], [684, 640], [725, 628]], 24);
    yield* terraceSteps(q, { f: [[-5, 846], [725, 846]], d: via([[0, 74], [230, 78], [400, 70], [560, 66], [720, 80]]), top: N, face: ck, foot: 846 });
    pool(q, 270, 802, 74, 11, ramp('1b3f7e 2d6fae 5aa9dc b8ecfa'), N); icicles(q, 0, 180, x => roof(x) - 3, 16, 26); icicles(q, 250, 720, x => roof(x) - 3, 42, 30);
  } };
  things.push(...under(T.crystals(18, 640, RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(120, 790, RAMP.violet, RAMP.ice, '#c4a0ff'), T.crystals(20, 790, RAMP.ice, RAMP.ice, '#86c8ff'), T.crystals(360, 788, RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(700, 634, RAMP.violet, RAMP.ice, '#c4a0ff'), T.crystals(690, 798, RAMP.ice, RAMP.violet, '#86c8ff'), T.crystals(480, 598, RAMP.ice, RAMP.ice, '#86c8ff'), T.alpine.rock(424, 800, 40, 20, RAMP.slate, N), T.crystals(600, 772, PINK, RAMP.violet, '#ff9fd0'), lamp(516, 700, 110, '#b08cff'), lamp(500, 740, 50, '#e6d2ff')));

  const Q = (a, b, pts, kind) => [a, b, kind, { pts }];
  const n = {
    g1: [190, 430], g2: [90, 440], g3: [226, 392], g4: [226, 486], g5: [420, 460], g6: [640, 470], hole: [206, 510], l1: pt(S4, 100), l2: pt(S4, 30), m1: pt(S3, 40), m2: pt(S3, 150), m3: [92, 158],
    h1: pt(S2, 40), h2: pt(S2, 170), i1: pt(I3, 340), i2: pt(I3, 210), i3: pt(I2, 270), i4: pt(I2, 380), i5: pt(I1, 380), i6: pt(I1, 252), u1: pt(S1, 30), u2: pt(S1, 190), u3: pt(S1, 300), u4: [168, -238], v1: pt(G, 430, .6), v2: pt(G, 580, .6),
    p1: pt(P3, 470), p2: pt(P3, 620, .85), p3: pt(P2, 468, .7), p4: pt(P2, 690, .7), p5: pt(P1, 560, .7), p6: pt(P1, 690, .85), b1: [520, 138],
    d1: [140, 566], d2: [44, 624], d3: [150, 690], d4: [236, 774], d5: [430, 784], d6: [460, 764], d7: [620, 792], d8: [530, 590], d9: [692, 632],
  };
  const links = [
    Q('g1', 'g2', [[140, 440]]), Q('g1', 'g3', [[214, 410]]), Q('g1', 'g4', [[206, 460]]), Q('g4', 'hole', []), Q('g4', 'g5', [[280, 474], [350, 466]]), Q('g5', 'g6', [[500, 460], [560, 466]]),
    Q('g2', 'l1', [[150, 412], [178, 380], [160, 334], [132, 318]]), Q('l1', 'l2', along(S4, 100, 30)), Q('l1', 'm1', [...z6.slice(1, -1).reverse()]), Q('m1', 'm2', along(S3, 40, 150, .8)), Q('m1', 'm3', [[60, 168]]), Q('m2', 'h2', [[176, 196], [198, 164], [204, 128], [186, 92]]), Q('h1', 'h2', along(S2, 40, 170)), Q('h2', 'i6', [[210, 88], [236, 96]]),
    Q('g3', 'i1', [[262, 350], [300, 326], [330, 292]]), Q('i1', 'i2', along(I3, 340, 210)), Q('i2', 'i3', [[214, 240], [236, 206], [256, 180]]), Q('i3', 'i4', along(I2, 270, 380)), Q('i4', 'i5', [[412, 176], [418, 140], [400, 104]]), Q('i5', 'i6', along(I1, 380, 252)), Q('i2', 'm2', [[196, 250], [184, 214]]),
    Q('h1', 'u1', [[74, 30], [80, -10], [56, -44]], 'climb'), Q('u1', 'u2', along(S1, 30, 190)), Q('u2', 'u3', along(S1, 190, 300)), Q('u1', 'u4', [[40, -76], [104, -146], [150, -166], [204, -196], [196, -214]]), Q('u3', 'u4', [[276, -122], [220, -142], [160, -154], [110, -148], [150, -166], [204, -196], [196, -214]]),
    Q('u3', 'v1', [[340, -104], [390, -84]]), Q('v1', 'v2', along(G, 430, 580, .6)), Q('v2', 'p6', [[628, 60], [660, 100]]), Q('p6', 'p5', along(P1, 690, 560, .9)), Q('p5', 'b1', [[540, 144]]), Q('b1', 'i5', [[470, 146], [436, 118]]),
    Q('p5', 'p3', q1.slice(1, -1).reverse()), Q('p3', 'p4', along(P2, 468, 690, .92)), Q('p4', 'p2', q2.slice(1, -1).reverse()), Q('p2', 'p1', along(P3, 620, 470, .92)), Q('p1', 'g5', [[430, 326], [412, 360], [414, 420]]), Q('p2', 'g6', [[680, 320], [686, 370], [668, 430]]),
    Q('hole', 'd1', [[186, 520], [164, 542]]), Q('d1', 'd2', [[116, 582], [80, 606]]), Q('d2', 'd3', [[60, 648], [100, 668]]), Q('d3', 'd4', [[180, 716], [210, 750]]), Q('d4', 'd5', [[300, 778], [370, 780]]), Q('d5', 'd6', [[444, 774]]), Q('d5', 'd7', [[500, 792], [560, 794]]), Q('d7', 'd9', [[656, 760], [664, 690], [680, 646]]), Q('d9', 'd8', [[650, 630], [610, 606], [570, 594]]), Q('d8', 'd5', [[470, 598], [412, 624], [370, 680], [380, 750]], 'climb'),
  ];
  // a sleeping tree by the frozen pool: bare until the Aurora Stone warms the ground
  const bare = (q, c, b, r) => { q.trunk(c, b, 34, 4.5, 2.5, r, { bend: 3 }); for (const [a, L] of [[-2.5, 26], [-2.05, 30], [-1.55, 34], [-1.1, 30], [-.65, 26]]) { const X = c + 2 + Math.cos(a) * L, Y = b - 26 + Math.sin(a) * L; q.limb(c + 2, b - 26, X, Y, 1.8, .7, r, 3); q.limb((c + X) / 2, b - 26 + Math.sin(a) * L * .5, X + Math.cos(a) * 3 - 6, Y + 6, 1, .5, r); } };
  things.push(thing(284, 408, 84, 72, (q, c, b) => { bare(q, c, b, RAMP.slate); for (let i = 0; i < 80; i++) { const x = rr(c - 32, c + 36), y = rr(b - 66, b - 26); if (q.has(x, y) && !q.has(x, y - 1)) q.put(x, y, N, 1); } }, { tap: 'snow' }));
  const moss = ramp('2f5a4a 4a7f52 72a55c a6c86e dcea9c'), warmth = (x, y) => 1.62 - Math.hypot((x - 318) / 84, (y - 415) / 25) + (fbm(x / 13, y / 7) - .5) * .7;
  const after = {
    id: 'thaw-spring', name: 'The Waking Spring', says: 'The ice sighs and melts. Warm water rises and the banks turn green.', x: 318, y: 404,
    water: [[318, 415, 80, 18]],
    overlay: { x: 186, y: 366, w: 264, h: 104, z: -3000, paint: () => {
      const q = new Paint(264, 104, 186, 366); reseed(3777);
      for (let y = 366; y < 470; y++) for (let x = 186; x < 450; x++) { const w = warmth(x, y); if (w <= 0 || y < lip(x) + 5) continue; q.put(x, y, w < .1 ? packed : moss, w < .1 ? .8 : .42 + (fbm(x / 17, y / 6) - .5) * .7 + (y < 415 ? .06 : -.04), .5); }
      for (let i = 0; i < 520; i++) { const x = rr(190, 446), y = rr(382, 466); if (warmth(x, y) > .12 && q.has(x, y)) q.blade(x, y, rr(3, 7), moss, rr(.35, .7), rr(-2, 2)); }
      pool(q, 318, 415, 80, 18, ramp('0f6f8c 1f9aa8 4fc8bc 9cecd8 ecfff4'), cream);
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; q.rock(318 + Math.cos(a) * 84, 419 + Math.sin(a) * 20, rr(9, 19), rr(5, 10), i % 3 ? cream : RAMP.slate, { cap: i % 2 ? moss : null }); }
      for (const [x, y, w] of [[262, 410, 15], [288, 417, 16], [318, 413, 26], [348, 419, 16], [374, 414, 14]]) { for (let k = 0; k < 4; k++) for (let i = -w * .6; i < w * .6; i++) q.put(x + i, y + 3 + k, cream, .25); q.rock(x, y + 4, w, 7, cream, { cap: x === 318 ? moss : null }); }
      for (let i = 0; i < 110; i++) { const x = rr(196, 440), y = rr(384, 464); if (warmth(x, y) > .2 && Math.hypot((x - 318) / 92, (y - 416) / 24) > 1) q.flower(x, y, rr(4, 7), pick([[255, 190, 200], [255, 226, 130], [190, 170, 250]])); }
      return q;
    } },
    things: [thing(284, 408.5, 96, 86, (q, c, b) => { const bl = ramp('b0607c d98a9c f4b4bc ffdcd8 fff6ee'); bare(q, c, b, RAMP.bark); for (const [x, y, a, e] of [[-20, -44, 16, 10], [22, -46, 16, 10], [0, -58, 20, 12], [-6, -44, 13, 8], [12, -40, 11, 7]]) q.foliage(c + x + 2, b + y, a, e, bl, { clump: 5 }); }, { sway: 1, tap: 'leaves', leaf: '#ffc8d0', glow: shine((a, g) => a > 250 && g > 215), halo: [0, -46, 40, '#ffc0d0'] }),
      waterfall(384, 284, 404, 6, 10, { ramp: '57d0c0 a8f0dc d8fff0 ffffff', z: -78 }), steam(300, 412, 60, 60, { z: 426 }), steam(350, 414, 40, 46, { z: 428 }), twinkle(318, 415, 78, 16, { n: 24, z: -2900 }), lamp(318, 412, 86, '#8ff0e0'),
      T.bush(404, 404, moss, .8), T.fern(228, 428, 13), T.fern(396, 446, 14), T.tuft(276, 446, 10, moss)],
    spots: [['snowcup', 212, 420], ['frostlily', 420, 420], ['snowcup', 340, 450], ['frostlily', 292, 454]],
    nodes: { x1: [318, 410], x2: [330, 388], x3: [306, 448] },
    links: [Q('g3', 'x1', [[240, 408], [262, 406], [288, 413]]), Q('g3', 'x2', [[258, 394], [294, 388]]), Q('x1', 'g5', [[348, 415], [374, 410], [402, 424]]), Q('g4', 'x3', [[262, 466]]), Q('x3', 'g5', [[350, 448], [390, 454]])],
  };
  // ---- marks that permanent events leave (h.events): each has the shape of h.after and works alone, in any order ----
  const sky3 = [[ramp('a8402c d86a34 f39a3c ffc85c fff0b0'), '#ffb050'], [ramp('a03c6c d8648c f79aa8 ffd0c4 fff2e4'), '#ff9fb8'], [ramp('8c6a2c c8a03c f0d060 fff0a0 fffce0'), '#ffe07a']];
  // a paper sky lantern, wide above and open below, with its small flame
  const paper = (x, y, r, k, lean = 0) => thing(x, y, r * 2.6 + 6, r * 2.8 + 4, (q, c, b) => { const [rm] = sky3[k], h = r * 2.5; for (let j = 0; j < h; j++) { const t = j / h, w = r * (.62 + .42 * Math.sin(Math.min(1, t * 1.25) * 2.1)) * Math.sqrt(Math.min(1, (1 - t) * 5)); for (let e = -w; e <= w; e++) { const rib = Math.abs(Math.abs(e / w) - .5) < .06; q.put(c + e + (j - h / 2) * lean, b - j, j < 2 ? RAMP.bark : rm, j < 2 ? .5 : 1 - t * .5 - Math.abs(e / w) * .22 - (rib ? .16 : 0), .3); } } }, { tap: 'spores', glow: shine((a, g, b) => a > 200 && g > 90), halo: [0, -r * 1.1, r * 3.6, sky3[k][1]] });
  const bellR = ramp('4c48b0 6e6cd4 9498ec bcc4fa e4ecff');
  const events = [
    { id: 'sky-lanterns', name: 'The Lantern Pines', says: 'Lights drifted down from the night sky and settled in the pines.', x: 470, y: 350, moment: 'migration',
      overlay: { x: 450, y: 384, w: 84, h: 62, z: -3000, paint: () => {
        const q = new Paint(84, 62, 450, 384), warm = ramp('b890a8 dcb4a8 f4d4a8 ffecc4 fffaea'); reseed(5404);
        for (let y = 384; y < 446; y++) for (let x = 450; x < 534; x++) { const d = Math.hypot((x - 492) / 44, (y - 416) / 24) + (noise(x / 9, y / 6) - .5) * .3; if (d < 1 && p.has(x, y)) q.put(x, y, d > .86 ? packed : warm, d > .86 ? .75 : .98 - d * .42 + (fbm(x / 9, y / 4) - .5) * .3, .6); }
        return q;
      } },
      paintThings: () => [paper(436, 360, 8, 0), paper(456, 384, 7, 2), paper(446, 330, 7, 1), paper(470, 318, 9, 2), paper(494, 344, 9, 0), paper(462, 352, 9, 0), paper(488, 380, 8, 1), paper(480, 292, 8, 1), paper(476, 262, 7, 0), paper(434, 392, 7, 1),
        paper(512, 420, 17, 0, .12), motes(470, 410, 50, 130, '255,214,140', { n: 16, z: 424 }), lamp(470, 350, 100, '#ffb860', { z: 380 })].map(t => t.p && t.w < 30 ? { ...t, z: 412 } : t),
      spots: [['frostlily', 444, 432]],
      nodes: { sl1: [480, 428] }, links: [Q('g5', 'sl1', [[446, 440]])] },
    { id: 'ice-fall', name: 'The Blue Hall', says: 'A wall of ice fell away. Behind it, a blue hall was waiting.', x: 246, y: 30, moment: 'quake',
      overlay: { x: 176, y: -50, w: 144, h: 146, z: -3000, paint: () => {
        const q = new Paint(144, 146, 176, -50); reseed(5505); const deepI = ramp('0c1c5c 15409a 2a7cd0 58b8f0 a4e8fc f2ffff');
        hollow(q, { roof: [[186, 72], [194, 16], [214, -22], [244, -40], [276, -24], [298, 18], [308, 72]], floor: [[186, 76], [246, 80], [308, 78]], d: 24, wall: deepI, floorR: IT, floorV: .5, mat: 'ice', rim: IT, light: [246, 44, 50] });
        for (const [x, y, a, L, w] of [[206, 70, -1.75, 44, 6], [292, 72, -1.35, 50, 7], [222, 64, -1.6, 30, 5], [274, 66, -1.5, 34, 5]]) shard(q, x, y, a, L, w, deepI);
        icicles(q, 196, 300, x => -38 + Math.abs(x - 246) * .9, 24, 34);
        for (let j = 0; j < 7; j++) for (let k = -26; k <= 26; k++) if (Math.hypot(k / 26, (j - 3) / 3.6) < 1) q.put(246 + k, 64 + j, deepI, .72 + Math.sin(k / 3 + j) * .14, .4);
        for (const [x, y, w, h] of [[196, 88, 26, 15], [300, 90, 28, 17], [214, 93, 13, 8], [284, 93, 12, 7]]) q.rock(x, y, w, h, I, { cap: N });
        return q;
      } },
      paintThings: () => [motes(246, 70, 44, 90, '196,236,255', { n: 14, z: 90 }), lamp(246, 34, 80, '#3c98e8', { z: 0 })],
      spots: [['frostlily', 222, 82], ['frostlily', 272, 82]],
      nodes: { if1: [246, 74] }, links: [Q('h2', 'if1', [[196, 86], [220, 82]]), Q('if1', 'i6', [[254, 82]])] },
    { id: 'snow-bell', name: 'The Great Snowbell', says: 'One snowbell never stopped growing. It rings softly when the wind turns.', x: 66, y: 240, moment: 'sprout',
      overlay: { x: 26, y: 256, w: 96, h: 44, z: -3000, paint: () => {
        const q = new Paint(96, 44, 26, 256); reseed(5606); for (let i = 0; i < 260; i++) { const a = rr(0, 6.283), k = Math.sqrt(rr(0, 1)), x = 72 + Math.cos(a) * 42 * k, y = 280 + Math.sin(a) * 11 * k; q.blade(x, y, rr(4, 9), moss, rr(.3, .7), rr(-3, 3)); if (i % 9 === 0) q.flower(x, y, rr(5, 8), pick([[255, 255, 255], [206, 204, 255]])); } return q;
      } },
      paintThings: () => [thing(74, 286, 96, 112, (q, c, b) => {
          for (let i = 0; i < 150; i++) { const t = i / 150, a = t * 3.5, X = c + 22 - 26 * Math.sin(a * .5) * t - t * 16, Y = b - Math.sin(t * 2.35) * 100; for (let k = -3; k <= 3; k += .5) q.put(X + k * (1 - t * .4), Y, RAMP.leafB, .72 - k * .1, .3); }
          for (const [d, L] of [[-1, 40], [1, 30]]) for (let i = 0; i < L; i++) { const t = i / L, w = Math.sin(t * 3.1) * 5; for (let k = -w; k <= w; k += .5) q.put(c + 22 + d * i * .8 + k * .5, b - Math.sin(t * 2.5) * 34 + k * .6, RAMP.leafB, .8 - k / w * .2 - (Math.abs(k) < .6 ? .2 : 0), .3); }
          const bx = c - 16, by = b - 76; for (let j = 0; j < 44; j++) { const t = j / 43, w = 5 + Math.pow(t, .7) * 16 + Math.max(0, t - .8) * 24; for (let k = -w; k <= w; k += .5) { const lobe = Math.cos(k / w * 7.5) * 4 * t; if (j > 39 + lobe) continue; q.put(bx + k, by + j, bellR, .84 - (k / w + 1) * .27 - (Math.abs(Math.sin(k / w * 3.75)) < .12 ? .14 : 0) + t * .1, .3); } }
          for (let j = -4; j <= 4; j++) for (let k = -4; k <= 4; k++) if (j * j + k * k < 18) q.put(bx + k, by + 43 + j, RAMP.gold, .9 - k * .05, .2);
        }, { sway: 1, tap: 'crystal', glow: shine((a, g, b) => b > 215 && a > 100), halo: [-16, -52, 50, '#6a70d0'] }),
        motes(58, 262, 34, 60, '226,230,255', { n: 10, down: 1, z: 290 }), lamp(58, 234, 46, '#5c64c0', { z: 1 })],
      spots: [['snowcup', 98, 292]],
      nodes: { sb1: [52, 284] }, links: [Q('l2', 'sb1', []), Q('sb1', 'l1', [[76, 288]])] },
  ].map(paintedLate);
  // ---- the old keeper's window: a round pane frozen over, with a light behind it (see h.mystery) ----
  things.push(prop(320, 226, 54, 54, S => {
    S.area(-21, -42, 21, -1, (x, y) => { const d = Math.hypot(x, y + 21); if (d > 21) return null; if (d > 16.5) return [KEEP.wood, .62 - x / 80 - (y + 21) / 70]; if (d > 15.4) return [KEEP.iron, 0]; if (Math.abs(x) < 1.4 || Math.abs(y + 21) < 1.4) return [KEEP.wood, .3]; return noise((x + 60) / 4, (y + 60) / 4) + d / 40 > .86 ? [I, .78 + noise(x / 2, y / 2) * .2] : [KEEP.glass, .92 - d / 28]; });
    S.limb([[-19, -36], [-10, -43], [0, -45], [10, -43], [19, -36]], 3.4, 3.4, N, { v: .1 }); for (const [x, l] of [[-14, 7], [-8, 5], [5, 6], [13, 8]]) S.limb([[x, -40], [x, -40 + l]], 1.5, .5, I, { v: .16 }); S.ball(0, -1, 19, 3, N, { v: .1 });
  }, { id: 'keeper-door', z: -2000 }), lamp(320, 204, 34, '#ffc06a', { id: 'keeper-door', z: -1999 }));
  const mystery = {
    clues: [
      clue('mitten', 244, 490, 20, 20, S => { S.ball(-4.8, -7.4, 2.4, 3.6, KEEP.cloth, { rot: -.6 }); S.ball(.6, -9, 5, 6, KEEP.cloth, { v: .06, tex: (u, w) => Math.abs(w + .05) < .16 ? [KEEP.cream, .1] : null }); S.limb([[-3.4, -2.4], [4.4, -2.4]], 2, 2, KEEP.cream, { v: .12 }); }),
      clue('sled', 358, -89, 30, 20, S => { S.limb([[-11, -1.4], [6, -1.4], [11, -4], [11, -8]], 1, 1, KEEP.iron, { v: .1 }); for (const x of [-7, 4]) S.limb([[x, -2], [x, -6]], .9, .9, KEEP.wood); S.limb([[-10, -7.4], [8, -7.4]], 1.9, 1.9, KEEP.cloth, { v: .1 }); S.limb([[9, -8], [12, -12], [6, -14]], .6, .6, KEEP.cream); }),
      clue('lens', 189, -212, 22, 22, S => { S.limb([[2.6, -7], [8, -1.4]], 1.6, 1.6, KEEP.wood, { v: .1 }); S.ball(-2, -11, 6.6, 6.6, KEEP.brass, { v: .06 }); S.ball(-2, -11, 4.6, 4.6, KEEP.blue, { v: .3, line: 0 }); S.limb([[-4.6, -11.4], [-2.4, -13.8]], .7, .7, KEEP.cream, { v: .5, line: 0 }); }),
      clue('thermos', 600, 468, 18, 24, S => { S.limb([[0, -3], [0, -12]], 4, 4, KEEP.can, { tex: t => t > .35 && t < .6 ? [KEEP.cream, .1] : null }); S.limb([[0, -16], [0, -18]], 3, 2.8, KEEP.iron, { v: .16 }); S.limb([[4, -12], [6.6, -9], [4, -5]], .8, .8, KEEP.iron); }),
    ],
    door: { x: 300, y: 185, w: 40, h: 40 },
    secret: paintedLate({ removes: ['keeper-door'], id: 'keeper-lookout', name: 'The Keeper\'s Lookout', says: 'The ice lets go of the window. Inside, a telescope still points at the brightest star.', x: 322, y: 204,
      overlay: { x: 260, y: 164, w: 136, h: 78, z: -3000, paint: () => {
        const q = new Paint(136, 78, 260, 164), wall = ramp('1c1c54 2c3280 4a58b0 7c8cd4 b8c2f0 eef0ff'); reseed(6303);
        hollow(q, { roof: [[266, 220], [278, 190], [304, 174], [344, 174], [374, 190], [390, 222]], floor: [[266, 230], [328, 236], [390, 230]], d: 16, wall, floorR: KEEP.wood, floorV: .78, mat: 'ice', rim: N, light: [350, 206, 56] });
        for (let j = -5; j <= 5; j++) for (let i = -30; i <= 30; i++) { const d = Math.hypot(i / 30, j / 4.6); if (d < 1) q.put(326 + i, 231 + j, d > .75 ? KEEP.cream : KEEP.blue, .7 - (Math.floor(d * 8) % 2) * .18, .2); }
        return q;
      } },
      paintThings: () => [prop(312, 206, 56, 34, S => { const l = [[-22, -6], [-13, -17], [-2, -12], [8, -22], [21, -17]]; for (let i = 1; i < 5; i++) S.limb([l[i - 1], l[i]], .5, .5, KEEP.blue, { v: .2 }); for (const [x, y] of l) S.ball(x, y, 2.3, 2.3, KEEP.glass, { v: .3 }); }, { z: 200 }), // a map of stars, pinned to the wall
        prop(298, 231, 44, 42, S => { for (const x of [-9, 0, 9]) S.limb([[0, -17], [x, 0]], 1.1, .9, KEEP.wood, { v: x ? .1 : -.1 }); S.limb([[-11, -13], [2, -20]], 2.6, 3, KEEP.brass, { v: .04 }); S.limb([[2, -20], [13, -26]], 3.6, 4.4, KEEP.brass, { v: .12 }); S.ball(14.4, -26.8, 2, 4.4, KEEP.blue, { rot: -.5, v: .3 }); }),
        prop(330, 232, 26, 26, S => { S.limb([[-6, -9], [-7, -19]], 2, 2.2, KEEP.cloth); S.ball(0, -7, 8, 4.4, KEEP.cloth, { v: .1 }); S.ball(7, -9, 2.4, 3.6, KEEP.cloth, { v: .04 }); for (const x of [-6, 6]) S.limb([[x, -3], [x, 0]], 1, 1, KEEP.wood); }),
        potted(377, 229, KEEP.blue, S => { S.limb([[0, -7], [1, -14], [4, -17]], .8, .7, RAMP.leafB); S.ball(5, -14, 3, 3, KEEP.cream, { v: .24 }); }), wateringCan(358, 234), ...keeperLantern(350, 204, 10, 204), motes(326, 230, 40, 44, '226,230,255', { n: 7, z: 236 })],
      nodes: { ks1: [326, 234] }, links: [Q('i1', 'ks1', [])] }),
  };
  HABITATS.alpine.mystery = mystery;
  calm(p, [[198, 370, 46, 44, .75], [65, 236, 46, 38, .75]]);
  yield* standOutSteps(p); const way = { tread: ramp('4c5b86 64759f 8093b8 a3b3cf cdd8ea'), worn: [.58, .65, .78], rub: .7, lift: 1.12, edge: .3 }; yield* layWaysSteps(p, n, links, deep, way);
  laterWays(p, n, [after, ...events, mystery.secret], way);
  const beds = [{ id: 'frostram-bed-1', for: 'frostram', x: 280, y: -146 }, { id: 'frostram-bed-2', for: 'frostram', x: 523, y: 125 }, { id: 'glimmole-bed-1', for: 'glimmole', x: 612, y: 591 }, { id: 'glimmole-bed-2', for: 'glimmole', x: 486, y: 776 }]; // where the creatures of this habitat curl up, just behind the ways
  return { beds, after, events, mystery, ground: p, things, deep, nodes: n, links, spots: [
    ['snowcup', 112, 430], ['frostlily', 164, 440], ['snowcup', 250, 448], ['frostlily', 98, 478], ['snowcup', 340, 452], ['frostlily', 376, 484], ['snowcup', ...pt(S4, 50, .15)], ['frostlily', ...pt(S3, 80, .15)], ['snowcup', ...pt(I3, 300, .7)], ['frostlily', ...pt(I2, 236, .7)], ['snowcup', ...pt(S3, 10, .8)], ['snowcup', 218, 452], ['frostlily', ...pt(S4, 124, .15)],
    ['frostlily', ...pt(S2, 62, .8)], ['snowcup', ...pt(S1, 70, .8)], ['frostlily', ...pt(S1, 256, .7)], ['snowcup', ...pt(I1, 330, .7)], ['frostlily', 190, -232], ['frostlily', ...pt(G, 530, .85)], ['snowcup', ...pt(P1, 610, .95)], ['frostlily', ...pt(P2, 580, .9)], ['snowcup', ...pt(P3, 510, .95)], ['snowcup', 510, 456], ['frostlily', 670, 460],
    ['frostlily', 90, 670, 670, 1], ['frostlily', 180, 786, 786, 1], ['frostlily', 560, 594, 594, 1], ['frostlily', 550, 768, 768, 1], ['frostlily', 640, 792, 792, 1]],
    regions: [{ id: 'field', name: 'Snowbell Field', x0: 0, y0: 120, x1: 400, y1: 508 }, { id: 'springs', name: 'The Warm Springs', x0: 400, y0: 160, x1: 720, y1: 508 }, { id: 'glacier', name: 'The Sleeping Glacier', x0: 280, y0: -350, x1: 720, y1: 160 }, { id: 'horn', name: 'The Star Horn', x0: 0, y0: -350, x1: 280, y1: 120 }, { id: 'geode', name: 'The Star Geode', x0: 0, y0: 508, x1: 720, y1: 840 }] };
};
