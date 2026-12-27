// Coastal: Pearl Cove. A wide headland that climbs to the right, folded into coves, pools and tide terraces, with an arm of rock reaching out over the sea.
LAND.coastal = function* () {
  const p = new Paint(W, CRUST + 12 - LAND_TOP, 0, LAND_TOP), lit = litPaint(p), P = RAMP.palm, C = ramp('3c3150 6b4b60 9c6a68 c48c74 ddb18c f0d8ae'), S = RAMP.sand, B = RAMP.bark, SEA = ramp('0f4f6c 1a7f98 35b0b4 7fe0cc d8fff0'), wetR = ramp('1f3040 2f4c58 48706f 6f978a 9dbba0'), turf = ramp('1d4a44 2c6a4f 4a8c58 78ae5e b2cf74 e2e896');
  const tide = (x, y) => y > 330 + noise(x / 14, 2) * 26 ? wetR : null; // rock below the tide line is dark and green
  const land = (f, d, o) => terraceSteps(p, { f, d, top: turf, face: C, mat: 'strata', grass: 1.6, drip: 10, path: S, bands: tide, patch: P, patchAt: .74, ...o });
  reseed(2001);

  // the crest and the gull meadow
  const H1 = yield* land([[528, -96], [552, -158], [584, -186], [640, -194], [700, -182], [725, -170]], [[528, 20], [600, 32], [725, 32]]);
  nooks(p, [[610, -140, 26], [690, -128, 28]], { top: turf, face: C, mat: 'strata', grass: 2, drip: 10 });
  const H2 = yield* land([[404, 20], [436, -30], [470, -54], [540, -72], [620, -66], [680, -84], [725, -90]], 34);
  const t1 = trail(p, [[694, -84], [650, -112], [602, -140], [566, -172]], { mat: 'strata', top: S, face: C, w: 10, h: 7, steps: 8, grass: .4, blade: turf });
  const kit = hollow(p, { roof: [[596, -22], [612, -52], [652, -56], [676, -26]], floor: [[596, -18], [676, -20]], d: 10, wall: ramp('2a2338 4a3d50 6d5a62 9a8076 cdb48e f3e2b4'), floorR: S, floorV: .5, mat: 'strata', lit, light: [636, -34, 40] });

  // the high shelf: the arm, the slope up from it, and the Sky Lagoon
  const H3 = yield* land([[-5, 92], [50, 72], [120, 88], [184, 84], [238, 48], [290, 30], [400, 34], [500, 26], [580, 42], [660, 34], [725, 44]], [[0, 30], [250, 30], [300, 46], [440, 48], [500, 32], [725, 34]]);
  pool(p, 372, 14, 72, 13, SEA, S);
  const t2 = trail(p, [[452, 16], [492, -14], [540, -46], [566, -68]], { mat: 'strata', top: S, face: C, w: 10, h: 7, steps: 8, grass: .4, blade: turf });

  // the wreck of the Little Heron, wedged in the cliff; the rock behind it is dark and calm
  yield; calm(p, [[566, 60, 140, 128, .8]]);
  const wood = ramp('2a1c26 43303a 6a4c48 93705a bd9a72 dcc296'), deck = x => 96 - (x - 470) * .1 - Math.max(0, x - 610) * .22, keel = x => { const t = (x - 470) / 196; return deck(x) + 10 + 62 * Math.pow(Math.sin(Math.PI * clamp(.1 + t * .86)), .6); };
  tube(p, [[566, 90], [560, 20], [548, -34]], 4, 3, wood); tube(p, [[528, 6], [560, -6], [602, -16]], 2, 2, wood);
  for (let y = -4; y < 62; y++) { const a = 532 + y * .1 + Math.sin(y / 9) * 2, b = 598 - Math.max(0, y - 30) * .9 + (noise(y / 5, 9) - .5) * 12; for (let x = a; x < b; x++) if (fbm(x / 7, y / 8 + 40) < .7) p.put(x, y - (x - 560) * .16, S, .8 - (x - a) / 150 + Math.sin(x / 7 + y / 18) * .16 - (Math.abs(x - 560) < 2 ? .2 : 0), .4); }
  yield; for (let x = 470; x <= 666; x++) { const a = deck(x), b = keel(x) + (noise(x / 5, 5) - .5) * 3; for (let y = a - 5; y < b; y++) { const k = (y - a) / 9, gap = (y - a + x * .02) % 9 < 1.2, hole = x > 640 + noise(y / 4, 3) * 26; if (hole && (x + y) % 9 > 4) continue; p.put(x, y, y < a + 1 ? S : wood, y < a + 1 ? .5 + (y - a) * .04 : .82 - (y - a) / 84 - (gap ? .24 : 0) + (noise(x / 22, k | 0) - .5) * .4 - (x % 34 < 1.4 ? .2 : 0), .4); } for (let k = 0; k < 9; k++) p.dim(x, b + k, .7 + k * .03); }
  const cabin = hollow(p, { roof: [[504, 136], [512, 110], [570, 104], [604, 128]], floor: [[504, 138], [604, 132]], d: 10, wall: ramp('1f1420 3d2430 6b3d38 a86a45 e2a75e ffe09a'), floorR: wood, floorV: .5, mat: 'bark', rim: wood, lit, light: [548, 116, 52] });
  lit.rects.push([476, 112, 489, 125], [620, 104, 633, 117]);
  for (const x of [482, 626]) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 12) { p.rgb(x + i, 118 + j - (x > 600 ? 8 : 0), i * i + j * j < 6 ? [255, 214, 130] : [106, 76, 72]); if (i * i + j * j < 6) lit.copy(p, x + i, 118 + j - (x > 600 ? 8 : 0)); }

  // the middle shelf with the spilling basin
  const H4 = yield* land([[196, 232], [228, 206], [290, 200], [360, 214], [430, 196], [500, 178], [580, 184], [660, 200], [725, 188]], [[196, 24], [290, 40], [430, 34], [725, 36]]);
  pool(p, 322, 190, 36, 10, SEA, C);
  const t3 = trail(p, [[214, 206], [186, 176], [158, 138], [128, 92]], { mat: 'strata', top: S, face: C, w: 10, h: 7, steps: 7, grass: .3, blade: turf });
  const t4 = trail(p, [[694, 176], [712, 130], [690, 84], [668, 46]].sort((a, b) => a[0] - b[0]), { mat: 'strata', top: S, face: C, w: 9 });

  // the window under the arm: open sea
  yield; const sea = hollow(p, { roof: [[20, 420], [30, 220], [58, 160], [104, 138], [150, 152], [184, 214], [206, 420]], floor: [[20, 422], [206, 422]], wall: C, through: 17, mat: 'strata', rim: C });
  vines(p, 44, 172, x => 142 + Math.abs(x - 104) * .42, 20, 36, P, .4);

  // the tide terraces: broad pools that spill one into the next, and the Pearl Grotto under them
  const H5 = yield* land([[206, 372], [240, 328], [290, 300], [370, 290], [450, 296], [520, 276], [600, 262], [660, 280], [725, 272]], [[206, 18], [290, 38], [450, 42], [725, 40]], { top: S, blade: P, grass: .5, drip: 5, path: null });
  const pl = [[346, 276, 38, 9], [432, 280, 30, 8], [598, 246, 34, 8]]; for (const q of pl) { pool(p, ...q, SEA, C); }
  yield; const grot = hollow(p, { roof: [[372, 380], [388, 340], [430, 318], [492, 314], [530, 336], [548, 380]], floor: [[372, 386], [548, 386]], d: 20, wall: ramp('0d2438 124560 1a7488 3cabaa 8ce2cc e4fff0'), floorR: S, floorV: .42, mat: 'strata', rim: C, lit, light: [462, 366, 78] });
  pool(p, 458, 380, 44, 7, SEA, S);
  const t5 = trail(p, [[232, 336], [262, 292], [300, 240], [330, 212]], { mat: 'strata', top: S, face: C, w: 10, h: 7, steps: 8, grass: .3, blade: P });

  // dunes and the beach
  const dune = yield* terraceSteps(p, { f: [[540, 420], [580, 390], [620, 352], [670, 326], [725, 316]], d: [[540, 10], [640, 34], [725, 40]], top: S, face: ramp('8d6a62 b08a70 d0a982 e6c898 f4deb0'), mat: 'sand', grass: .5, blade: P, drip: 0 });
  const shore = via([[0, 400], [60, 402], [120, 396], [180, 384], [216, 372], [260, 360], [380, 372], [560, 384], [640, 372], [720, 366]], 12), pools = [oval(150, 456, 32, 10), oval(360, 446, 38, 11)], pw = (x, y) => Math.max(...pools.map(f => f(x, y)));
  yield* groundSteps({ on: p, bottom: CRUST + 12, seed: 41, top: x => shore(x) + noise(x / 10, 5) * 4, water: pw, ramp: S, bank: C, shore: ramp('b98a70 cba07e d9b48c'), blades: 0, extra: () => {
    for (let x = 0; x < 236; x++) for (let y = shore(x) | 0; y < shore(x) + 12; y++) if (p.has(x, y)) p.put(x, y, ramp('a37a68 b98f74 cfa884 e0bf95'), .15 + (y - shore(x)) / 13, .8);
    for (let i = 0; i < 280; i++) { const x = rr(0, W), y = rr(400, 520); if (pw(x, y) < -.08) p.put(x, y, pick([RAMP.shell, RAMP.stone, S]), rr(.3, 1)), p.put(x + 1, y, S, .15); }
    for (let i = 0; i < 12; i++) { const x = rr(10, W - 10), y = rr(410, 490); if (pw(x, y) > -.1) continue; for (let a = 0; a < 5; a++) for (let q = 0; q < 5; q++) { p.put(x + Math.cos(a * 1.257) * q, y + Math.sin(a * 1.257) * q * .7, RAMP.shell, .75 - q * .1); p.put(x + Math.cos(a * 1.257) * q + 1, y + Math.sin(a * 1.257) * q * .7, RAMP.shell, .5 - q * .08); } }
    for (const [cx, cy, rx, ry] of [[150, 456, 32, 10], [360, 446, 38, 11]]) for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + rr(-.1, .1); p.rock(cx + Math.cos(a) * rx * 1.08, cy + Math.sin(a) * ry * 1.2 + 4, rr(8, 18), rr(5, 11), C, { cap: R() < .4 ? P : null, pow: 1.7 }); }
    tube(p, [[240, 470], [270, 462], [316, 474], [340, 470]], 5, 2, ramp('55403f 7f6a62 a89684 cfc0a8 ece2cc'));
  } });

  const pt = (T, x, q) => at(T, x, q), green = '#a6cc6c';
  const palm = (x, y, h, lean) => thing(x, y, 120, h + 46, (q, c, b) => {
    const tx = c + lean, ty = b - h; for (let i = 0; i < h; i++) { const t = i / h, px = c + lean * t * t, w = 4.2 - t * 1.8 + Math.exp(-i / 6) * 3; for (let k = -w; k <= w; k++) q.put(px + k, b - i, RAMP.dirt, (k < 1 - w ? 1.1 : .9) - (k / w + 1) * .36 - (i % 6 < 1.4 ? .25 : 0), .3); }
    const z = clamp(h / 100, .6, 1); for (const [a, L0] of [[-2.9, 46], [-.2, 46], [-2.45, 43], [-.7, 43], [-1.9, 35], [-1.25, 35], [2.75, 35], [.4, 35]]) { const L = L0 * z; for (let i = 0; i < L; i++) { const t = i / L, px = tx + Math.cos(a) * i, py = ty + Math.sin(a) * i * .8 + t * t * 32 * z, l = Math.sin(t * 2.9 + .2) * 10; for (let j = 0; j < l; j++) q.put(px + j * .25 * Math.sign(Math.cos(a)), py + j, P, .78 - j / 17 - (a > -1.5 && a < 1.5 ? .12 : 0) - (i % 3 === 0 ? .22 : 0), .3); q.put(px, py, P, .95); } }
    for (const d of [-4, 1, 5]) q.clump(tx + d, ty + 5, 3.5, RAMP.dirt, .45); }, { sway: 1, tap: 'leaves', leaf: green });
  // the Gull Lamp, an old beacon on the crest
  const beacon = thing(...pt(H1, 640, .4), 54, 104, (q, c, b) => { const st = RAMP.shell.slice(2).concat([[255, 255, 250]]); for (let i = 0; i < 66; i++) { const w = 15 - i * .11; for (let k = -w; k <= w; k++) { const u = (k / w + 1) / 2, red = (i / 13 | 0) % 2; q.put(c + k, b - i, red ? RAMP.red : ramp('8a7f8e b5aab0 d8d0cc f2ece0 fffdf4'), .86 - u * .6 + (fbm((c + k) / 4, i / 3) - .5) * .4 - (i % 7 < 1 ? .12 : 0), .4); } } for (let i = 0; i < 4; i++) for (let k = -13; k <= 13; k++) q.put(c + k, b - 66 - i, wood, .8 - k / 30 - i * .1); for (let i = 0; i < 13; i++) for (let k = -7; k <= 7; k++) q.rgb(c + k, b - 70 - i, Math.abs(k) === 7 || k === 0 ? [90, 64, 66] : [255, 232, 160]); for (let i = 0; i < 9; i++) for (let k = -10 + i; k <= 10 - i; k++) q.put(c + k, b - 83 - i, RAMP.red, .8 - k / 20); for (let i = 0; i < 13; i++) for (let k = -4; k <= 4; k++) if (i < 10 || Math.abs(k) < 3) q.rgb(c + k - 2, b - i, [67, 48, 58]); }, { tap: 'stone', glow: shine((r, g, b) => r > 250 && g === 232 && b === 160), halo: [0, -76, 60, '#ffe2a0'] });
  const cr = (T, x, r, c2, h) => T_CR(...pt(T, x, .25), r, c2, h), T_CR = T.coastal.crystals, S2 = T.coastal;
  let shoreX = null; const surf = alive(118, 420, 240, 60, (a, q, t, gx, oy, L) => { shoreX = shoreX || Array.from({ length: 240 }, (_, x) => shore(x) + noise(x / 10, 5) * 4); const glow = window.glade && glade.save.ruin.coastal ? L.night : L.night * .35;
    if (Style.now.smooth) { // brushed: two thin washes that slide up the sand, and a broken line of foam
      const e = x => shoreX[x] + ((Math.sin(t * .55 + x * .012) * .5 + .5) * 9 + Math.sin(x * .11 + t * .8) * 1.6) * Math.min(1, (238 - x) / 40) + oy;
      for (const [k, c] of [[1, 'rgba(120,205,205,.38)'], [.5, 'rgba(96,186,194,.34)']]) { a.fillStyle = c; a.beginPath(); a.moveTo(gx, shoreX[0] - 5 + oy); for (let x = 0; x < 238; x += 4) a.lineTo(x + gx, lerp(shoreX[x] - 3 + oy, e(x), k)); for (let x = 236; x >= 0; x -= 4) a.lineTo(x + gx, shoreX[x] - 5 + oy); a.fill(); }
      a.lineCap = 'round'; a.strokeStyle = glow > .3 ? 'rgba(176,255,240,.85)' : 'rgba(255,253,246,.85)';
      for (let x = 0; x < 228; x += 9) { const n = noise(x / 9, t * .25); if (n < .3) continue; a.lineWidth = .7 + n * 1.5; a.beginPath(); a.moveTo(x + gx, e(x)); a.quadraticCurveTo(x + 5 + gx, e(x + 5) + .8, x + 10 + gx, e(x + 9)); a.stroke(); }
      return;
    } for (let x = 0; x < 238; x++) { const sx = x + gx; if (sx < 0 || sx >= a.canvas.width) continue; const b = shoreX[x], r = (Math.sin(t * .55 + x * .012) * .5 + .5) * 9 + Math.sin(x * .11 + t * .8) * 1.6, e = b + r + oy | 0, fade = x > 206 ? (238 - x) / 32 : 1; if (R2(x) > fade) continue; a.fillStyle = 'rgba(80,205,205,.5)'; a.fillRect(sx, b - 2 + oy | 0, 1, Math.max(0, e - (b - 2 + oy | 0))); a.fillStyle = 'rgba(190,245,235,.55)'; a.fillRect(sx, e - 3, 1, 3); a.fillStyle = glow > .3 ? '#a8fff0' : '#ffffff'; if (noise(x / 3, t * .7) > .22) a.fillRect(sx, e, 1, noise(x / 5, t) > .6 ? 2 : 1); if (noise(x / 6, t * .3 + 4) > .55 && b > 384) a.fillRect(sx, b - 9 + Math.sin(t * .8 + x * .03) * 4 + oy | 0, 1, 1); } }, { z: -1500 }), R2 = x => hash(x, 8);
  // the blowhole: every few seconds the sea comes up through the terrace
  const [bx, by] = pt(H5, 520, .45), blow = alive(bx, by + 6, 60, 120, (a, q, t, gx, oy) => { const k = (t % 7) / 7, on = k < .34 ? Math.sin(k / .34 * 3.14) : 0; a.fillStyle = 'rgba(24,48,64,.85)'; a.fillRect(bx - 6 + gx, by + oy - 1, 13, 3); a.fillRect(bx - 4 + gx, by + oy - 2, 9, 5); if (on <= 0) return; const h = 92 * on; for (let j = 0; j < h; j += 2) { const u = j / h, w = 2 + u * u * 9; a.fillStyle = u > .8 ? 'rgba(255,255,255,.75)' : noise(j / 4 - t * 30, 1) > .5 ? 'rgba(232,252,255,.9)' : 'rgba(150,226,228,.85)'; a.fillRect(bx - w + Math.sin(j / 7 + t * 9) * 1.4 + gx | 0, by - j + oy | 0, w * 2, 2); } for (let i = 0; i < 22; i++) { const f = (t * 1.1 + hash(i, 1)) % 1, s = hash(i, 2) - .5; a.fillStyle = `rgba(240,255,255,${1 - f})`; a.fillRect(bx + s * 44 * f + gx | 0, by - h + f * f * 90 - 6 + oy | 0, 2, 2); } }, { z: by + 1 });

  const things = [...shineLayer(p, lit), surf, blow, beacon,
    ...(yield, []), S2.tuft(...pt(H1, 592, .3), 9, P), S2.bush(...pt(H1, 700, .15), P, .8), S2.tuft(...pt(H2, 470, .3), 10, P), palm(...pt(H2, 706, .15), 58, -12), S2.bush(...pt(H2, 580, .1), RAMP.bloom, .7), S2.crystals(652, -20, AMBER, PINK, '#ffb765'),
    ...(yield, []), palm(...pt(H3, 28, .2), 70, 14), palm(...pt(H3, 470, .1), 74, -16), palm(...pt(H3, 296, .1), 62, 12), S2.bush(...pt(H3, 92, .1), P), S2.tuft(...pt(H3, 206, .3), 11, P), S2.bush(...pt(H3, 700, .15), RAMP.bloom, .8), S2.crystals(...pt(H3, 426, .85), TEAL, PINK, '#74f0d8'), S2.tuft(...pt(H3, 330, .92), 7, P),
    ...(yield, []), palm(...pt(H4, 262, .15), 72, -14), S2.bush(...pt(H4, 396, .1), P), S2.crystals(...pt(H4, 468, .2), PINK, TEAL, '#ff9fb0'), palm(...pt(H4, 640, .1), 66, 14), S2.tuft(...pt(H4, 560, .2), 12, P), S2.bush(...pt(H4, 712, .15), RAMP.bloom, .8),
    ...(yield, []), S2.crystals(...pt(H5, 300, .15), TEAL, PINK, '#74f0d8'), coral(...pt(H5, 556, .2), PINK, '#ff9fb0'), palm(...pt(H5, 690, .1), 68, -14), coral(...pt(H5, 396, .2), AMBER, '#ff9a5a'), S2.tuft(...pt(H5, 640, .2), 10, P),
    ...(yield, []), coral(396, 384, RAMP.violet, '#c4a0ff'), S2.crystals(524, 384, TEAL, RAMP.violet, '#74f0d8'),
    ...(yield, []), palm(30, 440, 112, 26), palm(224, 414, 92, -22), palm(706, 420, 104, -28), palm(572, 446, 90, 16), S2.rock(206, 398, 36, 24, C, P), S2.rock(520, 418, 34, 22, C, P), S2.tuft(60, 450, 17, P), S2.tuft(236, 424, 14, P), S2.tuft(300, 476, 18, P), S2.tuft(470, 440, 15, P), S2.crystals(110, 436, PINK, TEAL, '#ff9fb0'), S2.crystals(420, 442, TEAL, PINK, '#74f0d8'), S2.tuft(664, 376, 15, P), S2.tuft(700, 350, 13, P),
    ...(yield, []), thing(216, 474, 60, 40, (q, c, b) => { for (let y = 0; y < 32; y++) for (let x = -26; x <= 26; x++) { const a = Math.atan2(-y, x), d = Math.hypot(x, y); const e = 27 + Math.sin(a * 14) * 1.6; if (d > e || y < 1) continue; q.put(c + x, b - y, RAMP.shell, .35 + d / 42 - x / 110 + Math.cos(a * 14) * .17, .3); } }, { tap: 'crystal', glow: shine((r, g) => g > 225), halo: [0, -12, 24, '#ffc8c0'] }),
    ...(yield, []), waterfall(322, 28, 186, 11, 16, { ramp: '35b0b4 7fe0cc d8fff0 ffffff' }), waterfall(330, 206, 270, 8, 12, { ramp: '35b0b4 7fe0cc d8fff0 ffffff', z: -100 }), waterfall(330, 298, 368, 7, 11, { ramp: '35b0b4 7fe0cc d8fff0 ffffff', z: -90 }),
    ...(yield, []), twinkle(372, 14, 72, 13, { n: 22 }), twinkle(322, 190, 36, 10), ...pl.map(q => twinkle(...q)), twinkle(458, 380, 44, 7), lamp(548, 122, 40, '#ffb765', { z: 0 }), lamp(458, 360, 60, '#6ff2d8'), lamp(636, -34, 26, '#ffc873', { z: 0 })];

  // ---- the Drowned Grotto ----
  const bone = ramp('6f7f92 97a6b0 bcc7c4 dfe2d2 f8f6e6'), F2 = ramp('5d7f90 86a69c b7c6a4 e0dcb0 fdf3cc'), wall2 = ramp('0c2c52 125078 1c7a9c 34a9b8 7fdcd2'), reef = ramp('3b2f5a 5c4678 8a6292 b98aa0 e0b9ac'), weed = ramp('0f4a50 1a6b60 349071 6bb986 b4dfa0');
  let spine;
  const deep = { seed: 32, gap: 214, gapW: 34, roof: [[0, 548], [120, 552], [260, 556], [400, 604], [500, 580], [620, 548], [720, 566]], glow: [430, 700, 270, 170], mat: 'strata', crust: C, wall: wall2, lip: S, pool: [300, 806, 60, 8], drips: 40, *build(q, roof) {
    reseed(88); for (let i = 0; i < 9; i++) { yield; q.rock(i * 86 + rr(-20, 20), 776, rr(50, 100), rr(40, 120), ramp('125078 1c7a9c 2b94ae 4fbcc0')); }
    const t = (f, d, o) => terraceSteps(q, { f, d, top: F2, face: reef, mat: 'crag', grass: .7, blade: weed, drip: 5, foot: CONFIG.lowest, ...o });
    // reef steps on the left, a sand fall from the mouth, and a tall reef on the right with a shell-lined room
    yield* t([[-5, 610], [36, 606], [70, 630], [92, 676], [120, 720]], 26);
    yield* t([[-5, 700], [60, 690], [120, 704], [160, 742], [200, 776]], [[-5, 30], [120, 28], [200, 12]]);
    yield* t([[600, 770], [612, 700], [632, 654], [672, 634], [725, 628]], 28);
    hollow(q, { roof: [[640, 716], [652, 684], [690, 672], [725, 676]], floor: [[640, 720], [725, 718]], d: 14, wall: ramp('4a2f5a 7a4672 b06a86 e09aa0 ffd2c0 fff0e0'), floorR: F2, light: [690, 700, 46], rim: reef });
    yield* t([[488, 790], [530, 752], [580, 730], [650, 736], [725, 722]], 28);
    yield* terraceSteps(q, { f: [[156, 500], [200, 540], [250, 584], [300, 616], [338, 632]], d: 17, under: 46, top: F2, face: C, mat: 'strata', grass: .5, blade: weed, drip: 5 });
    // the bones of a sleeping giant: its spine is a road
    yield; for (let i = 0; i < 9; i++) { const u = i / 8, x = 346 + u * 186, y = 634 - Math.sin(u * 3.14) * 34 + u * 6, L = 60 + Math.sin(u * 3.14) * 62; tube(q, [[x, y], [x - 16 - u * 6, y + L * .4], [x - 10, y + L * .8], [x + 8, y + L]], 4.5, 1.6, bone); }
    yield; spine = tube(q, [[316, 632], [350, 626], [440, 596], [530, 620], [580, 650], [616, 664]], 10, 6, bone, { moss: weed });
    for (let i = 0; i < 22; i++) { const [x, y] = spine[(i + .5) / 22 * spine.length | 0]; for (let j = 0; j < 7; j++) for (let k = -2; k <= 2; k++) q.put(x + k + j * .4, y - j + 3, bone, .9 - j * .05 - k * .1); }
    yield* terraceSteps(q, { f: [[-5, 846], [725, 846]], d: via([[0, 70], [200, 72], [330, 84], [480, 70], [720, 64]]), top: F2, face: C, foot: 846, grass: .4, blade: weed });
    for (let x = 0; x < W; x += 1) for (let i = 0; i < 9; i++) { const y = 778 + i * 8 + Math.sin(x / 11 + i * 1.7) * 1.6; if (noise(x / 20, i) > .5) q.dim(x, y, .88); }
    // the great clam and its pearl
    const cx = 300, cy = 784; for (const [s, k0] of [[1, .55], [-1, .8]]) for (let x = -44; x <= 44; x++) { const u = x / 44, e = Math.sqrt(1 - u * u), rib = Math.sin(u * 17); for (let j = 0; j < (s > 0 ? 15 : 34) * e + rib * 2; j++) q.put(cx + x, s > 0 ? cy + j : cy - 5 - j - 6 * e, s > 0 ? reef : RAMP.shell, k0 - j / 60 + rib * .13 - u * .15 - (s < 0 && j < 6 ? .4 : 0), .4); }
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) if (x * x + y * y < 66) q.put(cx + x, cy - 8 + y, ramp('8fb8d0 bfe0e4 e8f8f0 ffffff'), .75 - x * .04 - y * .06);
  } };
  things.push(...under(kelp(20, 690, 74), kelp(146, 790, 92), kelp(236, 800, 60), kelp(468, 800, 96), kelp(706, 720, 60), kelp(560, 740, 48), coral(44, 604, PINK, '#ff9fb0'), coral(100, 702, AMBER, '#ff9a5a'), coral(700, 630, RAMP.violet, '#c4a0ff'), coral(620, 732, PINK, '#ff9fb0'), coral(380, 800, TEAL, '#74f0d8'), coral(530, 802, AMBER, '#ff9a5a'), S2.crystals(676, 714, PINK, TEAL, '#ff9fb0'), S2.crystals(60, 800, TEAL, RAMP.violet, '#74f0d8'), S2.crystals(660, 800, RAMP.violet, TEAL, '#c4a0ff'), lamp(300, 776, 50, '#d8fff8'), twinkle(300, 806, 60, 8)));

  const n = {
    g1: [184, 430], g2: [84, 430], g3: [262, 440], g4: [220, 490], g5: [440, 462], g6: [600, 470], hole: [206, 510], u1: pt(dune, 660), u2: [470, 396],
    m1: pt(H5, 270), m2: pt(H5, 390, .85), m3: pt(H5, 500), m4: pt(H5, 660), k1: pt(H4, 236), k2: pt(H4, 390), k3: pt(H4, 520), k4: pt(H4, 690),
    a1: pt(H3, 60), a2: pt(H3, 150), a3: pt(H3, 270), a4: pt(H3, 460, .7), a5: pt(H3, 660), s1: [540, 88], s2: [560, 128], c1: pt(H2, 560), c2: pt(H2, 690), c3: [640, -24], e1: pt(H1, 590), e2: pt(H1, 690),
    d1: [330, 626], d2: [440, 592], d3: [660, 626], d4: [600, 728], d5: [250, 780], d6: [440, 786], d7: [60, 684], d8: [30, 598], door: [296, 371],
  };
  const Q = (a, b, pts, kind) => [a, b, kind, { pts }];
  const links = [
    Q('g3', 'door', [[276, 408], [290, 388]]), Q('g1', 'g2', [[150, 424], [110, 424]]), Q('g1', 'g3', [[220, 436]]), Q('g1', 'g4', [[196, 460]]), Q('g4', 'hole', []), Q('g4', 'g5', [[280, 486], [350, 478], [400, 470]]), Q('g3', 'u2', [[310, 414], [380, 410], [430, 402]]), Q('u2', 'g5', [[466, 430]]), Q('g5', 'g6', [[500, 470], [550, 474]]), Q('g6', 'u1', [[590, 430], [604, 396], [630, 356]]),
    Q('g3', 'm1', [[244, 400], [226, 372], [240, 336]]), Q('m1', 'm2', along(H5, 270, 390, .85)), Q('m2', 'm3', along(H5, 390, 500, .8)), Q('m3', 'm4', along(H5, 500, 660, .8)), Q('m4', 'u1', [[690, 290], [712, 310], [690, 320]]),
    Q('m1', 'k1', [[256, 296], [290, 248], [312, 214], [270, 192]]), Q('k1', 'k2', along(H4, 236, 390, .85)), Q('k2', 'k3', along(H4, 390, 520)), Q('k3', 'k4', along(H4, 520, 690)), Q('k1', 'a2', [...t3.slice(1, -1)]), Q('m3', 'k3', [[bx, by], [bx, by - 60], [bx, 170]], 'lift'),
    Q('a1', 'a2', along(H3, 60, 150)), Q('a2', 'a3', along(H3, 150, 270)), Q('a3', 'a4', along(H3, 270, 460, .85)), Q('a4', 'a5', along(H3, 460, 660, .8)), Q('k4', 'a5', t4.slice(1, -1).reverse()), Q('a5', 's1', [[640, 56], [620, 74], [580, 84]]), Q('s1', 's2', [[504, 92], [494, 116], [520, 130]]),
    Q('a4', 'c1', t2.slice(1, -1)), Q('c1', 'c2', along(H2, 560, 690)), Q('c1', 'c3', [[590, -60], [596, -30], [612, -24]]), Q('c2', 'e1', t1.slice(1, -1).sort((a, b) => b[0] - a[0])), Q('e1', 'e2', along(H1, 590, 690)),
    Q('hole', 'd1', [[214, 536], [250, 570], [292, 600]]), Q('d1', 'd2', [[360, 614], [400, 598]]), Q('d2', 'd3', [[490, 598], [540, 616], [580, 640], [616, 652], [636, 636]]), Q('d3', 'd4', [[630, 650], [612, 690]]), Q('d4', 'd6', [[560, 730], [524, 750], [490, 776]]), Q('d5', 'd6', [[270, 766], [330, 764], [380, 776]]), Q('d5', 'd7', [[206, 768], [160, 730], [120, 692]]), Q('d7', 'd8', [[100, 680], [80, 640], [60, 612]]), Q('d1', 'd5', [[322, 660], [300, 720], [262, 760]], 'climb'),
  ];
  // the drowned road: at high tide only the heads of its posts show in the window under the arm
  const post = (q, x, b, h, w) => { for (let i = 0; i < h; i++) for (let k = -w; k <= w; k++) q.put(x + k + i * .06, b - i, i > h - 3 ? S : wood, .7 - k / w * .25 + (noise(k, i / 6) - .5) * .4 - (i < h * .4 ? .15 : 0), .3); };
  const posts = [[62, 398, 34, 4], [118, 374, 28, 3.4], [76, 350, 23, 3], [134, 331, 18, 2.4]];
  things.push(...posts.map(([x, y, h, w]) => thing(x, y - h * .55, 16, 20, (q, c, b) => { post(q, c, b, h * .45, w); for (let k = -6; k <= 6; k++) q.rgb(c + k, b + (Math.abs(k) > 3 ? 0 : 1), [214, 246, 240]); }, { z: -1600, noShade: true })));
  const road = y => 96 + Math.sin((y - 318) / 90 * 5.2) * 30, ebb = x => 312 + noise(x / 26, 14) * 12, wetSand = ramp('3f5a72 5c7a86 86988c b0a488 d4c09a');
  const conch = thing(168, 366, 62, 52, (q, c, b) => { for (let y = -23; y <= 23; y++) for (let x = -27; x <= 27; x++) { const r = Math.hypot(x / 1.12, y), a = Math.atan2(y, x), e = 15 + (a + 3.14) / 6.28 * 8; if (r > e) continue; const k = ((Math.log(r + 1) * 2.1 - a / 6.283) % 1 + 1) % 1; q.put(c + x, b - 21 + y, RAMP.shell, .74 - k * .62 - y / 60 + Math.cos(a * 16) * .06, .3); } for (let y = 0; y < 15; y++) for (let x = -7; x <= 7; x++) if (x * x / 49 + (15 - y) ** 2 / 225 < 1) q.put(c - 15 + x, b - y, ramp('5a2f4a 8a4a60 c8788a'), y / 15, .4); }, { tap: 'crystal', glow: shine((r, g) => r > 240 && g > 190), halo: [0, -20, 38, '#ffc8c0'] });
  const ebbSurf = alive(112, 330, 190, 30, (a, q, t, gx, oy, L) => { for (let x = 24; x < 204; x += 2) { const y = ebb(x) + 1 + Math.sin(t * .6 + x * .05) * 2; if (p.has(x, y)) continue; a.fillStyle = L && L.night > .5 ? 'rgba(168,255,240,.8)' : 'rgba(255,255,250,.85)'; a.fillRect(x + gx, y + oy, 3, 1.5); if (noise(x / 9, t * .3) > .55) a.fillRect(x + gx, y - 7 + oy, 4, 1); } }, { z: -1390 });
  const after = {
    id: 'ebb-road', name: 'The Ebb Road', says: 'The bell calls the tide out. An old road lies bare on the sea floor.', x: 112, y: 350,
    overlay: { x: 14, y: 306, w: 204, h: 120, z: -1400, paint: () => {
      const q = new Paint(204, 120, 14, 306); reseed(2777);
      for (let x = 14; x < 218; x++) for (let y = ebb(x) | 0; y < shore(x) + 9 + noise(x / 7, 3) * 9; y++) {
        if (p.has(x, y) && (y < shore(x) - 2 || x > 200)) continue;
        const d = (y - 306) / 110, w = 7 + d * 14, c = Math.abs(x - road(y)) + (noise(x / 5, y / 4) - .5) * 5, rip = Math.sin(y * (1.5 - d * .7) + Math.sin(x / 13) * 2.4 + noise(x / 18, y / 9) * 5);
        const film = fbm(x / 20 + 7, y / 6) > .6 && c > w + 3;
        q.put(x, y, c < w ? S : film ? SEA : wetSand, c < w ? .62 + (c > w - 2 ? -.3 : 0) + (cell(x / 8, y / 4, 6)) * .5 : film ? .62 + rip * .1 : .5 + rip * .13 + (fbm(x / 22, y / 8) - .5) * .5, .5);
      }
      for (const [x, y, rx, ry] of [[44, 372, 15, 5], [150, 392, 19, 6], [172, 338, 13, 4], [52, 336, 10, 3]]) { pool(q, x, y, rx, ry, SEA, C); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; q.rock(x + Math.cos(a) * rx * 1.1, y + Math.sin(a) * ry * 1.2 + 2, rr(4, 9), rr(3, 6), wetR, { cap: i % 3 ? null : P }); } }
      for (let i = 0; i < 40; i++) { const x = rr(28, 198), y = rr(326, 398); if (!q.has(x, y) || Math.abs(x - road(y)) < 14) continue; const r = pick([RAMP.shell, PINK, AMBER]); if (i % 3) for (let a = 0; a < 5; a++) for (let k = 0; k < 4; k++) q.put(x + Math.cos(a * 1.257) * k, y + Math.sin(a * 1.257) * k * .6, r, .7 - k * .08); else for (let a = 0; a < 3.1; a += .2) for (let k = 0; k < 4; k++) q.put(x + Math.cos(a) * k, y - Math.sin(a) * k, r, .4 + k * .12); }
      return q;
    } },
    things: [ebbSurf, conch, ...posts.map(([x, y, h, w], i) => thing(x, y, 20, h + 8, (q, c, b) => { post(q, c, b, h, w); for (let j = 0; j < h * .5; j++) q.put(c - w + noise(j, i) * 2 * w, b - j, P, .5); }, { tap: 'stone' })),
      coral(188, 398, PINK, '#ff9fb0'), coral(38, 364, AMBER, '#ff9a5a'), coral(100, 334, RAMP.violet, '#c4a0ff'), T.tuft(146, 402, 8, P), T.tuft(32, 396, 11, P), twinkle(150, 392, 19, 6), twinkle(44, 372, 15, 5), lamp(168, 346, 40, '#ffd0c0')],
    spots: [['tidestar', 90, 390], ['tidestar', 182, 376], ['seapink', 56, 384]],
    nodes: { x1: [road(376) | 0, 376], x2: [road(348) | 0, 348], x3: [152, 368] },
    links: [Q('g2', 'x1', [[96, 408], [road(392) | 0, 392]]), Q('x1', 'x2', [[road(362) | 0, 362]]), Q('x1', 'x3', [[110, 376]]), Q('x3', 'g1', [[158, 390], [166, 410]])],
  };
  // ---- marks that permanent events leave (h.events): each has the shape of h.after and works alone, in any order ----
  const SH = ramp('4a3a80 7454a8 a474c4 d49ad0 f4c4d0 ffe8dc'), brass = ramp('3a2028 6c3c28 a86428 dc9a38 ffd470');
  const CR = ramp('6c1c50 a8306c dc5480 f88a94 ffc4b4'), CO = ramp('7c2c30 b84c34 e87c40 fcb060 ffe0a0');
  // a tall whale shell, wound like a horn and set upright in the sand
  const singer = (x, y, h, r) => thing(x, y, h * .62 + 14, h + 12, (q, c, b) => { for (let i = 0; i < h; i++) { const t = i / h, turn = Math.pow(1 - t, .8) * 7, f = turn % 1, w = (h * .2 * Math.pow(1 - t, .8) + 1.4) * (.8 + .32 * Math.sin(f * 3.14)), m = c + Math.sin(t * 2.4) * h * .07; for (let k = -w; k <= w; k += .5) q.put(m + k, b - i + k * .24, r, .56 - k / w * .28 + (f < .16 ? -.34 : 0) + f * .16, .3); }
    const w = h * .15, my = b - h * .17; for (let j = -w * 1.25; j <= w * 1.25; j++) for (let k = -w; k <= w; k++) { const d = Math.hypot(k / w, j / w / 1.25); if (d < 1) q.put(c + w * .5 + k, my + j, d > .72 ? SH : ramp('2a2050 4c3a7c 7a5cae'), d > .72 ? .98 : .7 - d * .6, .3); }
  }, { tap: 'crystal', glow: shine((a, g, b) => b > 200 || g > 205), halo: [0, -h * .5, h * .5, '#7a50b0'] });
  const shells = [[452, 432, 34], [476, 422, 52], [508, 420, 74], [542, 426, 56], [564, 436, 36]];
  // their song: rings of pale light that open above them, one shell after the other
  const song = alive(508, 460, 200, 130, (a, q, t, gx, oy, L) => { a.lineWidth = 1.4; shells.forEach(([x, y, h], i) => { const k = (t * .32 + i * .2) % 1; for (const o of [0, .16]) { const u = k - o; if (u <= 0 || u > .8) continue; const r = 5 + u * 32; a.strokeStyle = `rgba(${L && L.night > .5 ? '226,200,255' : '255,252,255'},${.85 * (1 - u / .8)})`; a.beginPath(); a.ellipse(x + gx, y - h - 2 + oy, r, r * .42, 0, 0, 6.3); a.stroke(); } }); }, { z: 445 });
  // the lamp of the Little Heron and the small lights along her ropes
  const sagged = (a, b, s, n) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(t * 3.14) * s]; }), ropes = [[[549, -34], [474, 90], 16, 7], [[549, -34], [662, 74], 20, 8]];
  const events = [
    { id: 'whale-song', name: 'The Singing Shells', says: 'A whale sang to the cove and left five tall shells. They still hum her song.', x: 508, y: 410, moment: 'whale',
      overlay: { x: 420, y: 396, w: 176, h: 72, z: -3000, paint: () => {
        const q = new Paint(176, 72, 420, 396); reseed(5303); const wetS = ramp('6c5c88 947c9c bc9ca8 dcc0b4 f0dcc4');
        for (let y = 396; y < 468; y++) for (let x = 420; x < 596; x++) { const d = Math.hypot((x - 508) / 84, (y - 432) / 32) + (noise(x / 10, y / 6) - .5) * .1; if (d < 1 && p.has(x, y)) q.put(x, y, wetS, .72 + Math.sin(d * 26) * .2 - (d > .92 ? .25 : 0), .5); }
        for (let i = 0; i < 26; i++) { const a = rr(0, 6.283), k = rr(.5, 1); for (let j = 0; j < 3; j++) q.put(508 + Math.cos(a) * 80 * k + j, 434 + Math.sin(a) * 30 * k, SH, rr(.5, 1)); }
        return q;
      } },
      paintThings: () => [...shells.map(([x, y, h], i) => singer(x, y, h, [TEAL, SH, PINK, SH, TEAL][i])), song, motes(508, 440, 80, 90, '236,214,255', { n: 12, z: 446 }), lamp(508, 440, 60, '#5a3c90')],
      spots: [['tidestar', 436, 452], ['tidestar', 582, 458]],
      nodes: { ws1: [508, 446] },
      links: [Q('g5', 'ws1', [[474, 454]]), Q('ws1', 'g6', [[540, 456], [570, 466]])] },
    { id: 'wreck-light', name: 'The Heron\'s Lamp', says: 'The lamp of the old wreck burns again. Climb the mast and look out.', x: 566, y: 30, moment: 'storm',
      overlay: { x: 466, y: -46, w: 204, h: 142, z: -3000, paint: () => {
        const q = new Paint(204, 142, 466, -46);
        for (const [a, b, s] of ropes) for (let i = 0; i < 400; i++) for (let e = 0; e < 2; e++) { const t = (i >> 1) / 200; q.put(e + lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(t * 3.14) * s, wood, .25, .3); }
        // a lookout basket round the mast
        for (let j = 0; j < 17; j++) { const w = 19 - j * .32; for (let k = -w; k <= w; k++) q.put(556 + k, 2 + j, wood, .8 - (k / w + 1) * .22 - (j % 5 === 4 ? .28 : 0) + (j < 2 ? .2 : 0), .3); }
        return q;
      } },
      paintThings: () => [thing(550, -14, 46, 58, (q, c, b) => { // the great lamp on the mast head
          for (let j = 0; j < 44; j++) { const t = j / 43, w = j < 5 ? 11 : j < 32 ? 12 + Math.sin((j - 5) / 27 * 3.14) * 4 : (44 - j) * 1.05; for (let k = -w; k <= w; k++) { const glass = j >= 5 && j < 32, bar = Math.abs(k) > w - 1.6 || Math.abs(k) < .8; q.put(c + k, b - j, glass && !bar ? ramp('d8561c f08428 ffb43c ffdc78') : brass, glass && !bar ? .95 - Math.hypot(k / 15, (j - 17) / 17) : .75 - k / w * .3, .3); } }
        }, { tap: 'crystal', glow: shine((a, g) => a > 235 && g > 150), halo: [0, -20, 92, '#ffc05a'] }),
        ...ropes.flatMap(([a, b, s, n]) => sagged(a, b, s, n).map(([x, y], i) => hung(x, y + 13, 1, 5, i % 2 ? brass : PINK, i % 2 ? '#ffc05a' : '#ff9fb0'))),
        alive(550, 90, 460, 200, (a, q, t, gx, oy, L) => { const n = L ? L.night : 0, turn = Math.sin(t * .22) * .5; for (const s of [-1, 1]) { const g = a.createLinearGradient(550 + gx, 0, 550 + s * 190 + gx, 0); g.addColorStop(0, `rgba(255,226,150,${.16 + n * .34})`); g.addColorStop(1, 'rgba(255,226,150,0)'); a.fillStyle = g; a.beginPath(); a.moveTo(550 + gx, -40 + oy); a.lineTo(550 + s * 190 + gx, -66 + s * turn * 46 + oy); a.lineTo(550 + s * 190 + gx, -8 + s * turn * 46 + oy); a.lineTo(550 + gx, -30 + oy); a.fill(); } }, { z: -20 }),
        lamp(566, 64, 80, '#ffb765', { z: 0 })],
      spots: [],
      nodes: { wl1: [560, 4] },
      links: [Q('s1', 'wl1', [[562, 86], [562, 40]], 'climb')] },
    { id: 'coral-spring', name: 'The Coral Fountain', says: 'A spring broke through the sea floor, and coral grew around it in a day.', x: 66, y: 656, moment: 'quake',
      overlay: { x: 12, y: 664, w: 110, h: 46, z: -3000, deep: true, paint: () => {
        const q = new Paint(110, 46, 12, 664); reseed(5909); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; q.rock(66 + Math.cos(a) * 42, 687 + Math.sin(a) * 11 + 4, rr(11, 18), rr(7, 12), i % 2 ? CR : CO); } for (let y = 672; y < 702; y++) for (let x = 24; x < 108; x++) { const d = Math.hypot((x - 66) / 39, (y - 686) / 9); if (d < 1) q.put(x, y, SEA, .8 - d * .5 + Math.sin(d * 22) * .12, .4); } return q;
      } },
      paintThings: () => under(thing(66, 690, 110, 96, (q, c, b) => { // branching coral that holds three bowls of light, one above the other
          for (const [x, y, w] of [[0, -58, 4], [-28, -34, 3], [27, -44, 3], [-42, -14, 2], [42, -18, 2], [-14, -66, 2], [16, -74, 2]]) { tube(q, [[c + x * .1, b], [c + x * .9, b + y * .45], [c + x, b + y]], w + 2, w, x < 0 ? CR : CO); if (w === 2) for (const d of [-1, 1]) tube(q, [[c + x, b + y + 6], [c + x + d * 5, b + y], [c + x + d * 6, b + y - 8]], 1.8, 1, x < 0 ? CR : CO); }
          for (const [x, y, w] of [[-28, -36, 12], [27, -46, 13], [0, -64, 17]]) { for (let j = 0; j < w * .7; j++) { const e = w * Math.sqrt(1 - (j / (w * .7)) ** 2); for (let k = -e; k <= e; k++) q.put(c + x + k, b + y + j, x > 0 ? CO : CR, .72 - k / e * .22 - j / w * .4, .3); } for (let k = -w; k <= w; k++) for (let j = -2; j <= 2; j++) if ((k / w) ** 2 + (j / 2.6) ** 2 < 1) q.put(c + x + k, b + y + j, SEA, .75 - j * .06, .3); }
        }, { tap: 'crystal', glow: shine((a, g, b) => g > 185 && b > 170), halo: [0, -46, 56, '#c05878'] }),
        ...[[0, 66, 15], [-28, 38, 9], [27, 48, 9]].map(([dx, up, w]) => motes(66 + dx, 690 - up, w, 44, '200,255,244', { n: 9, z: 691 })), lamp(66, 650, 60, '#b04c70')),
      spots: [['tidestar', 116, 700, 700, 1]],
      nodes: { cs1: [96, 697] }, links: [Q('d7', 'cs1', [[76, 698]])] },
  ].map(paintedLate);
  calm(p, [[256, 128, 58, 66, .8], [650, 158, 46, 56, .7]]);
  yield* standOutSteps(p); const way = { tread: ramp('b98a66 d9b084 f0d2a0 fce8c0 fff6de'), deep: { tread: ramp('6a7a88 90a4a4 b8c8b8 dce4cc f4f4e0') }, worn: [.86, .78, .68] }; yield* layWaysSteps(p, n, links, deep, way);
  doorstep(p, [[296, 371], [290, 388], [276, 408], [265, 432]], S, RAMP.stone, { r: 8, plain: 1 });
  // ---- the old keeper's sea cave: a carved stone rolled across its mouth (see h.mystery) ----
  things.push(prop(296, 364, 54, 50, S => {
    S.ball(0, -20, 24, 21, KEEP.iron, { v: -.2 }); S.ball(1, -20, 20, 19, ramp('6a5870 947e88 bfa89c e0cbb0 f6e6c8 fff8e4'), { v: .02, tex: (u, w) => { const d = Math.hypot(u, w), t = (d * 2.6 - Math.atan2(w, u) / 6.283 + 4) % 1; return [null, d < .86 && t < .2 ? -.42 : 0]; } });
    S.limb([[-21, -22], [-8, -15], [8, -15], [21, -22]], 1.7, 1.7, KEEP.cloth, { tex: t => [Math.floor(t * 16) % 2 ? KEEP.cream : null, 0] }); S.ball(0, -13, 3.6, 3, KEEP.cloth, { v: .1 }); S.ball(-17, -2, 6, 3.4, RAMP.stone); S.ball(16, -2, 7, 4, RAMP.stone, { v: .06 });
  }, { id: 'keeper-door', z: -2000 }));
  const mystery = {
    clues: [
      clue('bottle', 220, 498, 26, 16, S => { const g = ramp('1c5a5c 2f8f86 62c4b0 a8ecd8 effff8'); S.ball(-2, -5, 7.6, 4.4, g, { rot: -.12, v: .04 }); S.limb([[4, -5.6], [9, -6.4]], 1.8, 1.6, g, { v: .1 }); S.ball(10, -6.6, 1.6, 1.9, KEEP.wood, { v: .2 }); S.limb([[-6, -4.6], [2, -5.4]], 1.7, 1.7, KEEP.cream, { v: .14 }); S.spot(-2.5, -6.4, [190, 60, 70], 1.4, 3); S.spot(-6, -8, [255, 255, 255], 3, 1); }),
      clue('oar', 568, 173, 30, 22, S => { S.limb([[-12, -2], [5, -12]], 1.2, 1.2, KEEP.wood, { v: .16 }); S.ball(9, -14.4, 5.6, 2.9, KEEP.cloth, { rot: -.55, tex: u => Math.abs(u) < .25 ? [KEEP.cream, .1] : null }); S.ball(-12.4, -1.8, 1.8, 1.4, KEEP.wood); }),
      clue('bellrope', 582, -163, 22, 24, S => { S.limb([[-7, -2], [-2, -1], [5, -2.4], [6, -7], [0, -9], [0, -14]], 1.5, 1.3, KEEP.cloth, { tex: t => [Math.floor(t * 12) % 2 ? KEEP.cream : null, 0] }); S.ball(0, -16, 3.6, 3.2, KEEP.brass, { v: .1 }); S.ball(0, -18.6, 1.4, 1.3, KEEP.brass); }),
      clue('chart', 508, 755, 26, 18, S => { S.ball(0, -6.4, 9, 5, KEEP.cream, { v: .08, line: 0 }); S.limb([[-9, -10], [-9, -3]], 1.8, 1.8, KEEP.cream, { v: -.12 }); S.limb([[9, -10], [9, -3]], 1.8, 1.8, KEEP.cream, { v: -.16 }); S.ball(-3, -7, 3, 2, KEEP.blue, { v: .1, line: 0 }); dots(S, [176, 52, 58], [1, -5], [3, -6], [5, -7.4], [5.6, -9, 2, 2]); }),
    ],
    door: { x: 276, y: 323, w: 40, h: 38 },
    secret: paintedLate({ removes: ['keeper-door'], id: 'keeper-cave', name: 'The Keeper\'s Harbour', says: 'The stone rolls away. A hammock, a tide pool, and a lantern that never went out.', x: 316, y: 340,
      overlay: { x: 256, y: 294, w: 130, h: 80, z: -3000, paint: () => {
        const q = new Paint(130, 80, 256, 294), wall = ramp('142a54 1f4a78 2f789a 56aeb4 9cdcc8 e6f8dc'); reseed(6202);
        hollow(q, { roof: [[262, 356], [274, 318], [300, 302], [340, 302], [368, 316], [382, 350]], floor: [[262, 362], [320, 367], [382, 358]], d: 18, wall, floorR: RAMP.sand, floorV: .7, mat: 'sand', rim: RAMP.sand, light: [356, 336, 50] });
        for (let i = 0; i <= 60; i++) for (let j = 0; j < 4; j++) { const t = i / 60; if ((i + j * 3) % 6 < 2) q.put(284 + i * 1.3, 309 + Math.sin(t * 3.14) * 9 + j * 3, KEEP.cream, .6, 0); } // a net along the roof
        for (let y = 355; y < 367; y++) for (let x = 338; x < 376; x++) { const d = Math.hypot((x - 357) / 17, (y - 361) / 4.4); if (d < 1) q.put(x, y, d > .8 ? KEEP.cream : ramp('1b8a98 3cc0bc 96ecd8 e8fff4'), .8 - d * .4, .3); }
        return q;
      } },
      paintThings: () => [prop(312, 352, 64, 34, S => { for (const s of [-1, 1]) S.limb([[s * 28, -27], [s * 19, -15]], .8, 1, KEEP.cream); S.limb([[-20, -15], [-10, -8], [0, -6], [10, -8], [20, -15]], 2.4, 2.4, KEEP.blue, { tex: t => [Math.floor(t * 14) % 2 ? KEEP.cream : null, 0] }); S.ball(-10, -12, 5, 2.8, KEEP.cloth, { rot: .4, v: .12 }); }),
        prop(340, 364, 18, 14, S => { S.ball(0, -4, 6, 4.4, RAMP.shell, { tex: u => [null, Math.abs((u * 3 + 9) % 1 - .5) < .14 ? -.24 : .06] }); }), wateringCan(286, 366), ...keeperLantern(366, 336, 8, 342), twinkle(357, 360, 13, 3, { n: 6 })],
      nodes: { ks1: [306, 366] }, links: [Q('door', 'ks1', [])] }),
  };
  HABITATS.coastal.mystery = mystery;
  laterWays(p, n, [after, ...events, mystery.secret], way);
  const beds = [{ id: 'shellop-bed-1', for: 'shellop', x: 458, y: 381 }, { id: 'shellop-bed-2', for: 'shellop', x: 600, y: 775 }, { id: 'skerrit-bed-1', for: 'skerrit', x: 604, y: -94 }, { id: 'skerrit-bed-2', for: 'skerrit', x: 602, y: 142 }]; // where the creatures of this habitat curl up, just behind the ways
  return { beds, after, events, mystery, ground: p, things, deep, wetDeep: 1, water: true, nodes: n, links, spots: [
    ['seapink', 128, 428], ['tidestar', 92, 470], ['seapink', 288, 464], ['tidestar', 206, 420], ['seapink', 52, 486], ['tidestar', 300, 440], ['seapink', ...pt(H5, 250, .15)], ['tidestar', ...pt(H4, 290, .92)], ['seapink', ...pt(H4, 220, .15)], ['tidestar', ...pt(H3, 120, .8)], ['seapink', ...pt(H3, 60, .85)], ['tidestar', ...pt(H3, 240, .7)], ['seapink', 330, 484],
    ['seapink', ...pt(H4, 440, .8)], ['tidestar', ...pt(H4, 600, .8)], ['tidestar', ...pt(H5, 470, .85)], ['seapink', ...pt(H5, 640, .8)], ['tidestar', 500, 450], ['seapink', 540, 480], ['tidestar', ...pt(H3, 520, .8)], ['seapink', ...pt(H2, 510, .7)], ['tidestar', ...pt(H2, 650, .75)], ['seapink', ...pt(H1, 672, .85)], ['seapink', ...pt(dune, 700, .8)],
    ['tidestar', 90, 690, 690, 1], ['tidestar', 344, 632, 632, 1], ['tidestar', 640, 742, 742, 1], ['tidestar', 180, 792, 792, 1], ['tidestar', 420, 796, 796, 1]],
    regions: [{ id: 'cove', name: 'Pearl Beach', x0: 0, y0: 110, x1: 390, y1: 508 }, { id: 'tides', name: 'The Tide Terraces', x0: 390, y0: 150, x1: 720, y1: 508 }, { id: 'lagoon', name: 'The Sky Lagoon', x0: 0, y0: -350, x1: 460, y1: 110 }, { id: 'heron', name: 'Heron Head', x0: 460, y0: -350, x1: 720, y1: 150 }, { id: 'grotto', name: 'The Drowned Grotto', x0: 0, y0: 508, x1: 720, y1: 840 }] };
};
