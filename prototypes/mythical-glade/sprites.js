'use strict';
// Hands out pictures: the artist's when they exist, a simple stand-in when they don't.
{
  const cache = {},
    { mk } = G;
  const flipped = c => {
    const o = mk(c.width, c.height),
      g = o.getContext('2d');
    o.q = c.q;
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    return o;
  };
  const once = (key, make) => (key in cache ? cache[key] : (cache[key] = make()));
  const attempt = f => {
    try {
      return f();
    } catch (e) {
      return null;
    }
  };
  const shades = c => {
    const k = hex(c),
      dark = [40, 30, 60];
    return [0.62, 0.42, 0.2, 0].map(t => k.map((v, i) => lerp(v, dark[i], t))).concat([k.map(v => lerp(v, 255, 0.4))]);
  };

  // ---- creatures ----
  function standIn(sp, stage, pose) {
    const s = SPECIES[sp],
      r = shades(s.tint),
      grown = stage === 'grown',
      k = grown ? 1 : 0.68,
      w = 34,
      h = 30,
      frames = [];
    const n = pose === 'walk' || pose === 'climb' ? 4 : 2,
      low = { mossback: 1.25, shellop: 1.15, glimmole: 1.1 }[sp] || 0.85,
      long = { wickertail: 1.35, sailskink: 1.4 }[sp] || 1;
    for (let f = 0; f < n; f++) {
      const p = new Paint(w, h),
        foot = 27,
        ph = (f / n) * 6.283,
        asleep = pose === 'sleep',
        bob = pose === 'happy' ? f * 3 : asleep ? 0 : f % 2;
      const bw = 8 * k * low * long,
        bh = 5.5 * k * low * (asleep ? 0.8 : 1),
        cx = 15,
        cy = foot - bh - (asleep ? 0 : 3 * k) - bob;
      const blob = (X, Y, rx, ry, rm, v = 0.55) => {
        for (let y = -ry; y <= ry; y++)
          for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) p.put(X + x, Y + y, rm, v - (y / ry) * 0.3 - (x / rx) * 0.1, 0.3);
      };
      if (!asleep)
        for (const [i, o] of [
          [-0.6, 0],
          [-0.3, 3.1],
          [0.35, 3.1],
          [0.65, 0],
        ]) {
          const st = n === 4 ? Math.sin(ph + o) * 2 : 0;
          for (let j = 0; j < 4 * k; j++) {
            p.put(cx + i * bw + st, foot - j, r, 0.15);
            p.put(cx + i * bw + st + 1, foot - j, r, 0.3);
          }
        }
      if (sp === 'wickertail') {
        p.limb(cx - bw, cy, cx - bw - 6 * k, cy - 8 * k, 1.5, 1, r);
        blob(cx - bw - 6 * k, cy - 9 * k, 2, 2.4, [
          [255, 190, 90],
          [255, 240, 180],
        ]);
      }
      if (sp === 'sailskink') {
        for (let i = -7; i <= 7; i++)
          for (let j = 0; j < 9 * k - Math.abs(i) * 0.8; j++)
            p.put(
              cx + i * k,
              cy - bh - j + 2,
              [
                [190, 60, 60],
                [240, 130, 70],
                [255, 210, 120],
              ],
              j / 9,
            );
        p.limb(cx - bw, cy + 1, cx - bw - 7 * k, cy + 3, 1.6, 0.5, r);
      }
      blob(cx, cy, bw, bh, r);
      if (sp === 'mossback') for (let i = 0; i < 9; i++) blob(cx - bw * 0.7 + i * bw * 0.17, cy - bh * 0.8 - (i % 3), 2, 1.8, RAMP.meadow, 0.6);
      if (sp === 'shellop') {
        blob(cx - 2, cy - bh * 0.5, bw * 0.7, bh * 0.8, RAMP.shell);
        for (let a = 0; a < 9; a += 0.25) p.put(cx - 2 + Math.cos(a) * a * 0.5 * k, cy - bh * 0.5 + Math.sin(a) * a * 0.45 * k, RAMP.shell, 0.1);
      }
      if (sp === 'skerrit')
        blob(cx - 2, cy - (pose === 'climb' ? 5 : 0), 5 * k, 3 * k, [
          [52, 60, 84],
          [84, 96, 126],
        ]);
      const hx = cx + bw * 0.95,
        hy = cy - bh * (asleep ? -0.1 : 0.75) + (pose === 'eat' ? f * 3 + 2 : 0),
        hr = 4.6 * k + (grown ? 0 : 1);
      blob(hx, hy, hr, hr * 0.92, r, 0.62);
      if (sp === 'emberlope') {
        p.limb(hx - 1, hy - hr, hx - 5 * k, hy - hr - 9 * k, 1.2, 1, r);
        p.limb(hx + 1, hy - hr, hx + 3, hy - hr - 5 * k, 0.6, 0.5, ramp('ff9440 ffd98a'));
      } else if (sp === 'frostram') {
        p.limb(hx - 1, hy - hr + 1, hx - 5 * k, hy - hr - 4 * k, 1.4, 0.6, RAMP.ice);
        blob(cx, cy - 1, bw * 0.8, bh * 0.9, RAMP.snow, 0.7);
      } else if (sp === 'glimmole')
        blob(hx + hr, hy, 1.6, 1.6, [
          [190, 160, 255],
          [250, 240, 255],
        ]);
      else if (sp === 'skerrit') {
        p.limb(hx + hr - 1, hy, hx + hr + 3 * k, hy + 1, 1.6, 0.5, ramp('d05a3a f59a4a ffd08a'));
        p.put(hx - 2, hy - hr, r, 0.2);
        p.put(hx - 2, hy - hr - 1, r, 0.2);
      } else {
        p.put(hx - 1, hy - hr, r, 0.25);
        p.put(hx - 2, hy - hr - 1, r, 0.3);
        p.put(hx - 2, hy - hr, r, 0.3);
      }
      if (asleep || pose === 'happy') {
        p.rgb(hx, hy, [40, 30, 50]);
        p.rgb(hx + 1, hy + (asleep ? 0 : -1), [40, 30, 50]);
        p.rgb(hx + 2, hy, [40, 30, 50]);
      } else {
        p.rgb(hx + 1, hy - 1, [30, 24, 44]);
        p.rgb(hx + 1, hy, [30, 24, 44]);
        p.rgb(hx + 2, hy - 1, [255, 255, 255]);
      }
      frames.push(p);
    }
    return { frames, fps: pose === 'walk' || pose === 'climb' ? 8 : pose === 'sleep' ? 1 : pose === 'idle' ? 1.5 : 5, w, h, foot: 28 };
  }
  function standInGlow(sp, set) {
    const test = {
      wickertail: (r, g, b) => r > 245 && g > 185,
      glimmole: (r, g, b) => b > 250 && r > 180,
      emberlope: (r, g, b) => r > 250 && g > 140 && b < 145,
      frostram: (r, g, b) => b > 240 && r < 200,
    }[sp];
    if (!test) return null;
    return set.frames.map(p => {
      const g = new Paint(p.w, p.h);
      shine(test)(g, p);
      return g;
    });
  }
  const creature = (sp, stage, pose) =>
    once(`c.${sp}.${stage}.${pose}`, () => {
      const drawn = Style.now.creature && Style.now.creature(sp, stage, pose);
      if (drawn) return drawn;
      const own = typeof creaturePaint === 'function' && attempt(() => creaturePaint(sp, stage, pose)),
        set = own && own.frames && own.frames.length ? own : standIn(sp, stage, pose);
      const glow = set === own ? typeof creatureGlow === 'function' && attempt(() => creatureGlow(sp, stage, pose)) : standInGlow(sp, set);
      const frames = set.frames.map(p => Style.picture(p, 'beast')),
        shining = glow && glow.map(p => p && Style.picture(p, 'glow'));
      return {
        frames,
        flip: frames.map(flipped),
        glow: shining,
        glowFlip: shining && shining.map(c => c && flipped(c)),
        fps: set.fps || 4,
        stride: set.stride,
        w: set.w,
        h: set.h,
        foot: set.foot,
      };
    });

  // Ground covered in one full cycle of walk or climb, in art pixels; undefined when the artist gives none.
  const strides = {};
  const stride = (sp, stage, pose) => {
    const own = creature(sp, stage, pose).stride,
      k = sp + stage + pose;
    if (own || !['walk', 'climb'].includes(pose)) return own;
    if (!(k in strides)) strides[k] = (typeof creaturePaint === 'function' && (attempt(() => creaturePaint(sp, stage, pose)) || {}).stride) || undefined;
    return strides[k];
  };
  // The artist may add poses later: until then the game does without.
  const knows = pose => ['idle', 'walk', 'climb', 'sleep', 'happy', 'eat'].includes(pose) || !!(window.creatureKit && creatureKit.POSES[pose]);

  // ---- eggs, portraits, items ----
  const egg = sp =>
    once('e.' + sp, () => {
      if (Style.now.egg) return Style.now.egg(sp);
      const own = typeof eggPaint === 'function' && attempt(() => eggPaint(sp));
      if (own) return Style.picture(own);
      const p = new Paint(18, 22),
        r = shades(SPECIES[sp].tint);
      for (let y = -9; y <= 9; y++) {
        const w = Math.sqrt(1 - (y / 9.5) ** 2) * (y < 0 ? 6 + y * 0.14 : 7);
        for (let x = -w; x <= w; x++) p.put(9 + x, 11 + y, r, 0.72 - x / 16 - y / 34 + (noise((x + 20) / 3, (y + 20) / 3) > 0.62 ? -0.3 : 0), 0.3);
      }
      return Style.picture(p);
    });
  // A nest in two halves, { back, front, w, h, foot }: the sleeper lies between them.
  const bed = sp =>
    once('b.' + sp, () => {
      const own = typeof window.bedPaint === 'function' && attempt(() => bedPaint(sp));
      if (own) return { ...own, back: Style.picture(own.back), front: Style.picture(own.front) };
      const w = 46,
        h = 22,
        foot = 15,
        back = new Paint(w, h),
        front = new Paint(w, h),
        lining = shades(SPECIES[sp] ? SPECIES[sp].tint : '#a58362');
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const X = (x - w / 2 + 0.5) / 22,
            Y = (y - 12) / 8,
            e = X * X + Y * Y,
            inner = X * X * 1.75 + (Y + 0.12) ** 2 * 2.4 < 1,
            straw = noise(x / 2.2 + y, y * 1.3 + 7) * 0.45;
          if (e > 1 + (noise(x / 2, y / 2) - 0.5) * 0.3) continue;
          if (inner) back.put(x, y, lining, 0.3 + straw * 0.7 + Y * 0.1, 0.3);
          else (Y > 0.1 ? front : back).put(x, y, RAMP.dirt, 0.42 + straw - Y * 0.18 - X * 0.12 - (e > 0.88 ? 0.25 : 0), 0.3);
        }
      return { back: Style.picture(back), front: Style.picture(front), w, h, foot };
    });
  const portrait = (sp, stage = 'grown') =>
    once(`p.${sp}.${stage}`, () => {
      const own = typeof portraitPaint === 'function' && attempt(() => portraitPaint(sp, stage));
      if (own) return Style.picture(own);
      const c = mk(40, 40),
        s = creature(sp, stage, 'idle');
      c.getContext('2d').drawImage(s.frames[0], (20 - s.w / 2) | 0, 34 - s.foot);
      return c;
    });
  const RED = ramp('7a2140 b83a55 ea6a6a ffb7a0'),
    PAPER = ramp('8a6a4c c9a878 f0dcb0 fff6dc');
  const DRAW = {
    berry: p => {
      for (const [x, y] of [
        [5, 10],
        [10, 11],
        [8, 7],
      ])
        dot(p, x, y, 3, ramp('5e1c4a 95306a c2477a f096ae'));
      p.limb(8, 5, 11, 2, 0.6, 0.4, RAMP.grass);
    },
    nutcap: p => {
      dot(p, 8, 10, 4, RAMP.bark);
      for (let x = -5; x <= 5; x++) for (let y = 0; y < 4 - Math.abs(x) * 0.4; y++) p.put(8 + x, 7 - y, RAMP.bark, 0.75 + y * 0.06 - x * 0.03);
      p.limb(8, 4, 9, 2, 0.6, 0.4, RAMP.bark);
    },
    kelp: p => {
      for (const [x, l] of [
        [5, 9],
        [8, 12],
        [11, 8],
      ])
        for (let i = 0; i < l; i++) for (let k = 0; k < 2; k++) p.put(x + Math.sin(i / 2) * 1.2 + k, 14 - i, RAMP.palm, 0.4 + i / 20 + k * 0.1);
    },
    clam: p => {
      for (let y = 0; y < 8; y++)
        for (let x = -6; x <= 6; x++)
          if (Math.hypot(x, (y - 7) * 0.9) < 6.5) p.put(8 + x, 5 + y, RAMP.shell, 0.8 - (Math.abs(x) % 3 === 0 ? 0.35 : 0) - y * 0.03);
    },
    frostmoss: p => {
      for (let i = 0; i < 26; i++) p.blade(3 + i * 0.4, 14 - Math.abs(i - 13) * 0.1, 4 + hash(i, 1) * 7, RAMP.ice, 0.3 + hash(i, 2) * 0.4, 1);
    },
    pinenut: p => {
      for (let y = 0; y < 11; y++) {
        const w = Math.sin(((y + 1) / 12) * 3.14) * 4.5;
        for (let x = -w; x <= w; x++) p.put(8 + x, 3 + y, RAMP.bark, 0.85 - (((x + y + 20) | 0) % 3 === 0 ? 0.4 : 0) - x * 0.04);
      }
    },
    fig: p => {
      dot(p, 8, 9, 5, RED);
      for (let i = 0; i < 4; i++) p.put(6 + i * 1.4, 3 + (i & 1), RAMP.cactus, 0.7);
      p.rgb(6, 8, [255, 220, 200]);
      p.rgb(10, 10, [120, 30, 60]);
    },
    emberseed: p => {
      for (let y = 0; y < 11; y++) {
        const w = Math.sin(Math.pow((y + 1) / 12, 1.4) * 3.14) * 4;
        for (let x = -w; x <= w; x++) p.put(8 + x, 3 + y, ramp('8c2f2a d4502f ff9440 ffdc8a'), 0.95 - Math.hypot(x, y - 6) / 8);
      }
    },
    glowcap: p => {
      p.mushroom(8, 14, 6, 6, ramp('1b5f78 258f9a 48c4bd 9cf0dc'));
    },
    relic: p => {
      p.rock(8, 14, 12, 11, RAMP.stone);
      for (const [x, y] of [
        [6, 7],
        [7, 8],
        [8, 9],
        [9, 8],
        [10, 7],
        [8, 11],
      ])
        p.rgb(x, y, [150, 255, 225]);
    },
    note: p => {
      for (let y = 3; y < 14; y++)
        for (let x = 3; x < 13; x++) p.put(x + (y > 8 ? 1 : 0), y, PAPER, y > 4 && y < 12 && y % 2 && x > 4 && x < 11 ? 0.3 : 0.8);
    },
    seed: p => {
      dot(p, 8, 10, 4, RAMP.gold);
      p.limb(8, 6, 10, 2, 0.7, 0.5, RAMP.grass);
      p.put(11, 3, RAMP.grass, 0.8);
      p.put(12, 3, RAMP.grass, 0.8);
    },
    heart: p => {
      for (let y = 0; y < 9; y++)
        for (let x = -5; x <= 5; x++) {
          const u = x / 4.6,
            v = (4 - y) / 4.6;
          if ((u * u + v * v - 0.85) ** 3 - u * u * v ** 3 < 0) p.put(8 + x, 4 + y, RED, 0.8 - y * 0.06 - x * 0.03);
        }
    },
    light: p => {
      for (let i = -5; i <= 5; i++) {
        p.rgb(8 + i, 8, [255, 228, 138]);
        p.rgb(8, 8 + i, [255, 228, 138]);
      }
      dot(p, 8, 8, 2, ramp('ffe48a fff6dc'));
    },
    totem: p => {
      for (let y = 0; y < 13; y++) for (let x = -3; x <= 3; x++) p.put(8 + x, 14 - y, RAMP.stone, 0.8 - (x + 3) * 0.09 - (y % 5 === 0 ? 0.3 : 0));
      p.rgb(7, 6, [255, 230, 150]);
      p.rgb(9, 6, [255, 230, 150]);
    },
    egg: p => {
      for (let y = -6; y <= 6; y++) {
        const w = Math.sqrt(1 - (y / 6.5) ** 2) * 4.6;
        for (let x = -w; x <= w; x++) p.put(8 + x, 8 + y, PAPER, 0.85 - x * 0.05 - y * 0.03);
      }
    },
    sleep: p => {
      for (const [x, y, n] of [
        [3, 7, 6],
        [9, 2, 4],
      ])
        for (let i = 0; i < n; i++) {
          p.rgb(x + i, y, [120, 130, 190]);
          p.rgb(x + i, y + n, [120, 130, 190]);
          p.rgb(x + n - 1 - i, y + i, [120, 130, 190]);
        }
    },
    rain: p => {
      for (const [x, y] of [
        [4, 4],
        [8, 8],
        [11, 3],
      ]) {
        p.limb(x, y, x - 1, y + 4, 0.8, 0.8, ramp('3f86c8 7cc4ee'));
      }
    },
    friend: p => {
      DRAW.heart(p);
    },
    high: p => arrow(p, -1),
    deep: p => arrow(p, 1),
    ground: p => {
      for (let x = 2; x < 14; x++) for (let y = 0; y < 4; y++) p.put(x, 10 + y, RAMP.grass, 0.8 - y * 0.18);
      p.tuft(8, 10, 6, RAMP.grass);
    },
  };
  const arrow = (p, way) => {
    for (let i = 0; i < 6; i++) for (let x = -i; x <= i; x++) p.put(8 + x, way < 0 ? 3 + i : 13 - i, ramp('3f6f86 5fa0b4'), 0.6);
    for (let i = 0; i < 5; i++) for (let x = -2; x <= 1; x++) p.put(8 + x + (x < 0 ? 0 : 1), way < 0 ? 9 + i : 3 + i, ramp('3f6f86 5fa0b4'), 0.6);
  };
  const dot = (p, X, Y, r, rm) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 0.5) p.put(X + x, Y + y, rm, 0.62 - ((x * 0.5 + y * 0.8) / r) * 0.4, 0.3);
  };
  const item = id =>
    once('i.' + id, () => {
      const [kind, what] = id.split(':');
      if (kind === 'flower') {
        const c = Style.sheet(16, 16),
          F = FLOWERS[what],
          f = (Style.now.bloom && Style.now.bloom(what, 1)) || Style.picture(bloomFrame(F, 1));
        Style.pen(c).drawImage(f, 9, 39 - F.h - 8, 16, 16, 0, 0, 16, 16);
        return c;
      }
      const own =
        typeof itemPaint === 'function' &&
        !(kind in { sleep: 1, rain: 1, friend: 1, light: 1, high: 1, deep: 1, ground: 1 }) &&
        attempt(() => itemPaint(kind));
      if (own) return Style.picture(own);
      const p = new Paint(16, 16);
      (DRAW[kind] || DRAW.relic)(p);
      return Style.picture(p);
    });

  // ---- things only a creature can deal with, burrows and totems, as they stand on the land ----
  const MARK = {
    dig: (p, c, b) => {
      p.rock(c, b, 26, 8, RAMP.dirt);
      for (let i = 0; i < 9; i++) p.put(c - 12 + i * 3, b - 2 - hash(i, 3) * 7, RAMP.dirt, 0.9);
      p.tuft(c + 9, b - 3, 5, RAMP.grass);
    },
    lantern: (p, c, b) => hole(p, c, b, RAMP.bark),
    burrow: (p, c, b) => hole(p, c, b, RAMP.dirt),
    dive: (p, c, b) => {
      for (let x = -13; x <= 13; x++)
        for (let y = -4; y <= 4; y++)
          if ((x / 13) ** 2 + (y / 4) ** 2 < 1) p.put(c + x, b - 5 + y, ramp('1f6f8c 3aa0b4 7fd8d8 d8fff6'), 0.5 - y / 14 + (hash(x, y) - 0.5) * 0.4);
      for (const [x, y] of [
        [-4, 11],
        [3, 15],
        [6, 9],
      ]) {
        p.rgb(c + x, b - y, [220, 255, 250]);
        p.rgb(c + x + 1, b - y, [160, 230, 235]);
        p.rgb(c + x, b - y + 1, [160, 230, 235]);
      }
    },
    glide: (p, c, b) => {
      p.rock(c, b, 24, 9, RAMP.cliff);
      for (let i = -5; i <= 5; i++) {
        p.rgb(c + i, b - 14, [255, 240, 170]);
        p.rgb(c, b - 14 + i, [255, 240, 170]);
      }
      p.rgb(c, b - 14, [255, 255, 255]);
    },
    ram: (p, c, b) => {
      p.crystal(c - 6, b, 15, 5, -0.1, RAMP.ice);
      p.crystal(c + 6, b, 17, 6, 0.1, RAMP.ice);
      p.rgb(c, b - 6, [90, 70, 120]);
      p.rgb(c + 1, b - 6, [90, 70, 120]);
      p.rgb(c, b - 7, [90, 70, 120]);
    },
    tunnel: (p, c, b) => {
      p.rock(c - 7, b, 15, 11, RAMP.slate);
      p.rock(c + 7, b, 14, 9, RAMP.slate);
      p.rock(c, b - 7, 13, 9, RAMP.slate);
    },
    warm: (p, c, b) => {
      p.limb(c - 6, b, c, b - 8, 1, 1, RAMP.bark);
      p.limb(c + 6, b, c, b - 8, 1, 1, RAMP.bark);
      for (let y = 0; y < 5; y++) for (let x = -8 + y; x <= 8 - y; x++) p.put(c + x, b - 9 + y - 3, RAMP.stone, 0.7 - x * 0.04 - y * 0.08);
      for (let x = -5; x <= 5; x += 2) p.put(c + x, b - 13, RAMP.stone, 0.1);
    },
    flash: (p, c, b) => {
      for (let y = -9; y <= 9; y++)
        for (let x = -9; x <= 9; x++) {
          const d = Math.hypot(x, y);
          if (d < 9) p.put(c + x, b - 11 + y, d > 7 ? RAMP.bark : RAMP.gold, 0.75 - (x + y) / 22, 0.4);
        }
      p.rock(c, b, 14, 5, RAMP.red);
    },
    totem: (p, c, b, k) => {
      const t = STORY[k].totem,
        r = shades(t.c),
        f = { forest: RAMP.bark, coastal: RAMP.shell, alpine: RAMP.slate, mesa: RAMP.red }[k];
      for (let y = 0; y < 17; y++) {
        const w = 5 - (y > 12 ? (y - 12) * 0.7 : 0);
        for (let x = -w; x <= w; x++) p.put(c + x, b - y, f, 0.8 - ((x + w) / (w * 2)) * 0.5 - (y % 6 === 0 ? 0.2 : 0), 0.3);
      }
      for (const [x, y] of [
        [-2, 10],
        [2, 10],
        [0, 7],
        [-1, 14],
        [1, 14],
        [0, 15],
      ]) {
        p.rgb(c + x, b - y, r[4]);
        p.rgb(c + x, b - y - 1, r[3]);
      }
      p.rock(c, b, 18, 4, f);
    },
  };
  const hole = (p, c, b, r) => {
    for (let y = -8; y <= 0; y++)
      for (let x = -12; x <= 12; x++) {
        const d = Math.hypot(x / 12, y / 9);
        if (d < 1) p.put(c + x, b + y, d > 0.74 ? r : ramp('0c0a18 1a1428 2c2036'), d > 0.74 ? 0.7 - y / 30 - x / 40 : 0.3 + y / 30, 0.4);
      }
  };
  const mark = (id, what) =>
    once('m.' + id + (what || ''), () => {
      const own = typeof markPaint === 'function' && attempt(() => markPaint(id, what));
      if (own) return Style.picture(own);
      const p = new Paint(32, 26);
      reseed(id.length * 91 + 3);
      MARK[id](p, 16, 24, what);
      return Style.picture(p);
    });
  window.Sprites = { stride, knows, has: (sp, stage, pose) => `c.${sp}.${stage}.${pose}` in cache, creature, egg, bed, portrait, item, mark, restyle: () => Object.keys(cache).forEach(k => delete cache[k]) };
}
