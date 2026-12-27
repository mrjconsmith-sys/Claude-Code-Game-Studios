'use strict';
// Watercolour. White paper, transparent washes that darken where they overlap, pigment that gathers at the edges,
// colours that run into each other, and the grain of the paper. Every picture is opaque paper plus paint inside its shape.
{
  const Q = CONFIG.watercolour.res,
    N = 512,
    PAPER = [253, 250, 242];
  // Ready-made fields, looked up millions of times: tooth of the paper, a slow wobble, and pools where water dried.
  let tooth, wob, wob2, pool;
  const EXP = new Float32Array(4097);
  for (let i = 0; i <= 4096; i++) EXP[i] = Math.exp(-i / 512);
  function fields() {
    if (tooth) return;
    const tile = f => {
      const a = new Float32Array(N * N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] = f(x, y);
      return a;
    };
    // noise that repeats every N, so that tiles meet
    const loop = (x, y, s, k) => {
      const m = N / s - 1,
        i = (x / s) | 0,
        j = (y / s) | 0,
        i1 = (i + 1) & m,
        r0 = (((j & m) + k * 37) & 255) << 8,
        r1 = ((((j + 1) & m) + k * 37) & 255) << 8,
        c = k * 91;
      let u = x / s - i,
        v = y / s - j;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      const p = NOISE[r0 | ((i + c) & 255)],
        q = NOISE[r1 | ((i + c) & 255)],
        t = p + (NOISE[r0 | ((i1 + c) & 255)] - p) * u;
      return t + (q + (NOISE[r1 | ((i1 + c) & 255)] - q) * u - t) * v;
    };
    tooth = tile((x, y) => loop(x, y, 2, 1) * 0.55 + loop(x, y, 4, 2) * 0.3 + hash(x, y) * 0.15 - 0.5);
    wob = tile((x, y) => loop(x, y, 32, 3) * 0.6 + loop(x, y, 8, 4) * 0.28 + loop(x, y, 4, 5) * 0.12 - 0.5);
    wob2 = tile((x, y) => loop(x, y, 32, 6) * 0.6 + loop(x, y, 8, 7) * 0.28 + loop(x, y, 4, 8) * 0.12 - 0.5);
    // a bloom: water pushed the pigment outward and left a crinkled dark line
    pool = tile((x, y) => {
      const f = loop(x, y, 128, 9) * 0.62 + loop(x, y, 32, 10) * 0.26 + loop(x, y, 8, 11) * 0.12,
        k = (f * 5) % 1;
      return (f - 0.5) * 1.5 + (k > 0.8 ? (k - 0.8) * 1.6 : 0) - 0.05;
    });
  }
  // A soft average of a field, weighted so that the empty parts around a shape do not leak in.
  let rough = new Float32Array(0);
  function blur(a, w, h, r) {
    const n = Math.max(1, r | 0),
      o = new Float32Array(a.length);
    if (rough.length < a.length) rough = new Float32Array(a.length);
    const t = rough, // every place in it is written before it is read
      f = Math.fround;
    for (let y = 0; y < h; y++) {
      let s = 0;
      const R0 = y * w,
        end = R0 + w;
      for (let i = R0 - n; i < end; i++) {
        if (i + n < end) s += a[i + n];
        if (i - n - 1 >= R0) s -= a[i - n - 1];
        if (i >= R0) t[i] = s;
      }
    }
    const k = 1 / (2 * n + 1) ** 2,
      s = new Float32Array(w);
    for (let y = -n; y < h; y++) {
      const add = (y + n) * w,
        sub = (y - n - 1) * w,
        to = y * w;
      if (sub >= 0 && y + n < h) {
        for (let x = 0; x < w; x++) {
          const v = f(f(s[x] + t[add + x]) - t[sub + x]);
          s[x] = v;
          o[to + x] = v * k;
        }
        continue;
      }
      if (y + n < h) for (let x = 0; x < w; x++) s[x] += t[add + x];
      if (sub >= 0) for (let x = 0; x < w; x++) s[x] -= t[sub + x];
      if (y >= 0) for (let x = 0; x < w; x++) o[to + x] = s[x] * k;
    }
    return o;
  }

  const KINDS = {
    ground: { gap: 1, fine: 1, broad: 4, hue: 3, warp: 2.4, load: 0.92, lift: 0.045, sober: 0.8 },
    deep: { fine: 1, broad: 5, hue: 4, warp: 2.4, load: 0.72, lift: 0.08, sober: 0.3 },
    far: { res: 1, fine: 2, broad: 5, hue: 6, warp: 3, load: 0.42, lift: 0.1, sober: 0 },
    mid: { res: 1, fine: 1, broad: 4, hue: 5, warp: 2.6, load: 0.6, lift: 0.05, sober: 0 },
    thing: { fine: 1, broad: 2, hue: 2, warp: 1.1, load: 0.95, lift: 0.0, gap: 1, rim: -0.1, sober: 0.5 },
    cloud: { res: 1, fine: 1, broad: 4, hue: 6, warp: 3, load: 0.3, lift: 0.0, sober: 0, sheer: 0.8 },
    mist: { res: 1, fine: 2, broad: 5, hue: 6, warp: 4, load: 0.4, lift: 0.12, sober: 0, sheer: 0.9 },
    glow: { fine: 1, broad: 2, hue: 2, warp: 1.1, load: 0.5, lift: 0.1, sober: 0, gap: 1 },
    lamp: { fine: 2, broad: 3, hue: 4, warp: 0.7, load: 0.55, lift: 0.1, sober: 0, gap: 1 },
    sprite: { fine: 1, broad: 1, hue: 1, warp: 0.5, load: 1, sober: 0.5, gap: 1 },
    food: { fine: 1, broad: 2, hue: 2, warp: 0.2, load: 1.35, lift: -0.04, sober: 0.3, rim: 0.4, gap: 1 },
    beast: { fine: 2, broad: 4, hue: 6, warp: 0.35, load: 1.3, lift: -0.06, sober: 0.4, rim: 0.25, gap: 1 },
  };
  // Darkness at which each wash begins, and how much pigment it lays down.
  const WASHES = [
    [0.3, 0.34],
    [0.46, 0.42],
    [0.6, 0.5],
    [0.74, 0.6],
    [0.86, 0.5],
  ];

  // The land is washed in bands: need(from, to) makes sure of these rows (in art pixels), more() washes one that is still missing.
  const BIG = 6e5,
    BAND = 24;
  function inBands(c, rows) {
    const g = c.getContext('2d'),
      todo = new Set();
    for (let y = 0; y < c.height; y += BAND) todo.add(y);
    const wash = y => {
      const y1 = Math.min(c.height, y + BAND),
        out = new ImageData(c.width, y1 - y);
      rows(out, y, y1);
      g.putImageData(out, 0, y);
      todo.delete(y);
      if (!todo.size) c.need = c.more = rows = null;
    };
    c.need = (from = 0, to = 1e9) => {
      for (const y of [...todo]) if (y < to * c.q + 2 && y + BAND > from * c.q - 2) wash(y);
    };
    c.more = () => {
      for (const y of todo) return wash(y), true;
      return false;
    };
    return c;
  }

  // Repaints a w by h picture as washes. s: how many painted pixels one source pixel becomes.
  function washes(src, w, h, s, kind, seed = 0, q = Q) {
    fields();
    const o = KINDS[kind] || KINDS.sprite,
      n = w * h,
      A = new Float32Array(n),
      D = new Float32Array(n),
      C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    for (let i = 0, k = 0; i < n; i++, k += 4) {
      const a = src[k + 3] / 255;
      if (!a) continue;
      A[i] = a;
      D[i] = (1 - (src[k] * 0.32 + src[k + 1] * 0.52 + src[k + 2] * 0.16) / 255) * a;
      C[0][i] = src[k] * a;
      C[1][i] = src[k + 1] * a;
      C[2][i] = src[k + 2] * a;
    }
    const af = blur(A, w, h, o.fine),
      ab = blur(A, w, h, o.broad),
      ah = blur(A, w, h, o.hue),
      df = blur(blur(D, w, h, o.fine), w, h, o.fine),
      af2 = blur(af, w, h, o.fine),
      db = blur(D, w, h, o.broad),
      [c0, c1, c2] = C.map(c => blur(c, w, h, o.hue));
    // how strongly each of red, green and blue is swallowed by the pigment
    const gx = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      if (ab[i] < 0.004) {
        df[i] = -1;
        continue;
      }
      df[i] = (af2[i] > 0.004 ? df[i] / af2[i] : 0.5) - (o.lift || 0);
      db[i] = db[i] / ab[i] - (o.lift || 0);
      const grey = (c0[i] + c1[i] + c2[i]) * 0.09 + ah[i] * 9, // earthier than a screen: real pigments are never pure
        m = 1 / (Math.max(c0[i], c1[i], c2[i]) + grey + 1e-3);
      c0[i] = -Math.log(Math.min(1, (c0[i] + grey) * m)) * 0.98 + 0.21;
      c1[i] = -Math.log(Math.min(1, (c1[i] + grey) * m)) * 0.98 + 0.2;
      c2[i] = -Math.log(Math.min(1, (c2[i] + grey) * m)) * 0.98 + 0.17;
      const k = smooth(0.62, 0.86, db[i] + (o.lift || 0)) * o.sober; // the darkest paint is one quiet blue-grey, whatever was there
      c0[i] += (0.5 - c0[i]) * k;
      c1[i] += (0.49 - c1[i]) * k;
      c2[i] += (0.41 - c2[i]) * k;
    }
    // carry colours a little past the edge, where the brush wobbles outside
    for (let i = 0; i < n; i++) if (df[i] < 0 && df[i] === -1) {
      const j = i % w && df[i - 1] !== -1 ? i - 1 : i >= w && df[i - w] !== -1 ? i - w : -1;
      if (j >= 0) { df[i] = df[j]; db[i] = db[j]; c0[i] = c0[j]; c1[i] = c1[j]; c2[i] = c2[j]; }
      else df[i] = 0.5;
    }
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        gx[i] = Math.abs(df[i + 1] - df[i - 1]) + Math.abs(df[i + w] - df[i - w]) + (0.035 * s) / q;
      }
    const ww = Math.round(w * s),
      hh = Math.round(h * s),
      zoom = s === 1 ? 1 : q / 2,
      sx0 = (seed * 173) & 511,
      sy0 = (seed * 311) & 511,
      edgeW = s === q ? 1.5 : 0.8,
      load = o.load,
      sheer = 255 * (o.sheer || 1);
    const rows = (out, y0, y1) => {
    const px = out.data;
    for (let y = y0; y < y1; y++) {
      const ty = y / zoom + sy0;
      for (let x = 0; x < ww; x++) {
        const at = ((ty & 511) << 9) | ((x / zoom + sx0) & 511),
          a = wob[at],
          b = wob2[at];
        // where the brush really went
        let u = (x + 0.5) / s - 0.5 + (a * o.warp * q) / s,
          v = (y + 0.5) / s - 0.5 + (b * o.warp * q) / s;
        if (u < 0) u = 0;
        else if (u > w - 1.01) u = w - 1.01;
        if (v < 0) v = 0;
        else if (v > h - 1.01) v = h - 1.01;
        const i = u | 0,
          j = v | 0,
          e = j * w + i;
        u -= i;
        v -= j;
        const k0 = (1 - u) * (1 - v),
          k1 = u * (1 - v),
          k2 = (1 - u) * v,
          k3 = u * v,
          al = af2[e] * k0 + af2[e + 1] * k1 + af2[e + w] * k2 + af2[e + w + 1] * k3;
        if (al < 0.3) continue;
        const f = df[e] * k0 + df[e + 1] * k1 + df[e + w] * k2 + df[e + w + 1] * k3,
          g = db[e] * k0 + db[e + 1] * k1 + db[e + w] * k2 + db[e + w + 1] * k3,
          sl = gx[e] * k0 + gx[e + 1] * k1 + gx[e + w] * k2 + gx[e + w + 1] * k3,
          big = pool[(((ty >> 1) & 511) << 9) | (((x / zoom) >> 1) + sx0) & 511];
        let d = 0.2 + big * 0.22 + f * 0.25;
        const wet = big > 0.04 ? 1 + (big - 0.04) * 26 : 1; // where the paper was still wet, edges are lost
        for (let z = 0; z < 5; z++) {
          const F = z < 2 ? f * 0.45 + g * 0.55 : f,
            t = F - WASHES[z][0] - a * 0.07;
          if (t <= 0) break;
          const far = (t / sl) * 2 * (s / q); // steps inside the edge of this wash
          d += WASHES[z][1] * (far * 3 < wet ? (far * 3) / wet : 1) * (1 + big * 0.35);
          if (far < edgeW && wet < 2) d += WASHES[z][1] * 0.55 * (1 - far / edgeW) * (0.6 + b);
        }
        // the outline of the whole shape: a sliver of bare paper here and there, then pooled pigment
        let alpha = (al - 0.4) * (s === 1 ? 4 : 6);
        if (al < 0.97) {
          if (al < 0.6 && b > (o.gap ?? -0.02)) d *= 0.2;
          else if (al < 0.86) d += 0.42 + (o.rim || 0);
        }
        d *= load * (1 + tooth[at] * 0.5);
        if (d < 0.02) d = 0.02;
        if (alpha > 1) alpha = 1;
        else if (alpha <= 0) continue;
        const r0 = c0[e] * k0 + c0[e + 1] * k1 + c0[e + w] * k2 + c0[e + w + 1] * k3,
          r1 = c1[e] * k0 + c1[e + 1] * k1 + c1[e + w] * k2 + c1[e + w + 1] * k3,
          r2 = c2[e] * k0 + c2[e + 1] * k1 + c2[e + w] * k2 + c2[e + w + 1] * k3,
          p = ((y - y0) * ww + x) * 4,
          cool = d > 1 ? (d - 1) * 0.06 : 0, // deep shadows lean to indigo
          run = b * 0.16, // warm runs into cool
          dd = d * 512;
        let m = dd * (r0 + cool + run);
        px[p] = PAPER[0] * EXP[m > 4096 ? 4096 : m < 0 ? 0 : m | 0];
        m = dd * (r1 + cool * 0.5);
        px[p + 1] = PAPER[1] * EXP[m > 4096 ? 4096 : m | 0];
        m = dd * (r2 - cool * 0.6 - run);
        px[p + 2] = PAPER[2] * EXP[m > 4096 ? 4096 : m < 0 ? 0 : m | 0];
        px[p + 3] = alpha * sheer;
      }
    }
    };
    const c = document.createElement('canvas');
    c.width = ww;
    c.height = hh;
    c.q = q;
    if (ww * hh > BIG && s === q) return inBands(c, rows);
    const out = new ImageData(ww, hh);
    rows(out, 0, hh);
    c.getContext('2d').putImageData(out, 0, 0);
    return c;
  }

  // Shade laid in before the washes, from what the land builder noted about each spot (p.part, see land-art.js).
  // Shelves keep a clean, light front edge and sink into shade at the back; faces nobody can stand on stay quieter.
  // Snow is white paper, so its form comes only from blue-violet shade: drifts, the hollow under a lip, flutes in ice.
  const SHADE = {
    snow: { back: 0.62, drift: 0.5, lip: 0.75, face: 0.34, flute: 0.5, front: 0.75, field: 0.62 },
    land: { back: 0.2, drift: 0, lip: 0.3, face: 0.2, flute: 0, front: 0.34, field: 0 },
    violet: [146, 150, 214], // shade on snow
    ice: [92, 160, 224], // the body of ice
    warm: [214, 160, 160], // shade on the cream springs
    way: { forest: [214, 170, 122], coastal: [210, 158, 116], alpine: [184, 188, 220], mesa: [232, 176, 126] }, // pigment left bare on a worn way, so that it is not lost on pale ground
    ledge: { forest: [236, 214, 176, 0.26], coastal: [250, 226, 184, 0.3], alpine: [168, 178, 222, 0.78], mesa: [252, 220, 176, 0.32] }, // the colour a ledge leans to, and how far
    timber: [222, 184, 158], // warm bark against cool rock
    quiet: [196, 184, 204], // over faces in the other habitats
  };
  function relief(p, habitat) {
    const snowy = habitat === 'alpine',
      S = snowy ? SHADE.snow : SHADE.land,
      d = new Uint8ClampedArray(p.d),
      m = p.part;
    for (let y = 0, i = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++, i++) {
        const v = m[i],
          k = i * 4;
        if (!d[k + 3]) continue;
        if (v === 229 || v === 230) { // a way: a track on open ground turns into the lit top of a ledge little by little
          const a = p.along ? p.along[i] / 255 : v === 229 ? 1 : 0,
            top = SHADE.ledge[habitat],
            way = SHADE.way[habitat],
            side = snowy && y > 2 && (m[i - p.w * 2] < 229 || m[i - p.w * 2] > 230) ? 0.5 : 1; // on snow its far side lies in shade
          for (let j = 0; j < 3; j++) d[k + j] = lerp((d[k + j] * way[j]) / 255, lerp(d[k + j], top[j], top[3]), a) * side;
          continue;
        }
        const flat = !v && p.wood && p.wood[i] ? SHADE.timber : null;
        if (flat) for (let j = 0; j < 3; j++) d[k + j] = (d[k + j] * flat[j]) / 255;
        if (flat || !v) continue;
        const r = d[k],
          b = d[k + 2],
          warm = r > b + 6,
          pale = snowy ? smooth(120, 225, d[k + 1]) : 1; // dark rock keeps its own shade
        let t = 0,
          light = 0,
          c = snowy ? (warm ? SHADE.warm : SHADE.violet) : SHADE.quiet;
        if (v === 250) {
          if (!S.field) continue;
          t = S.field * smooth(0.47, 0.6, fbm(x / 58 + y / 40, y / 15));
        } else if (v <= 100) {
          const q = v / 100;
          t = S.back * (1 - smooth(0.05, 0.62, q)) + (S.drift && q < 0.8 && S.drift * smooth(0.5, 0.62, fbm(x / 34, y / 8)) * (1 - smooth(0.6, 0.8, q)));
          light = S.front * smooth(0.62, 0.84, q);
        } else {
          const n = v - 101;
          t = S.face + S.lip * Math.max(0, 1 - n / 15);
          if (snowy && !warm && pale) {
            if (n > 12) c = SHADE.ice;
            t += S.flute * smooth(0.48, 0.64, noise(x / 9, y / 70 + 3));
          }
        }
        t = Math.min(1, t * pale);
        for (let j = 0; j < 3; j++) d[k + j] = lerp(d[k + j] * (1 + (c[j] / 255 - 1) * t), 255, light);
      }
    return d;
  }

  // ---- creatures: the same forms as ever, laid down smoothly at full size, then washed; faces are drawn by brush ----
  const { Rig, KIN, POSES, motion, BABY, GROWN, drawEgg } = creatureKit;
  const INK = '#33283d';
  const shadeAt = (r, v) => {
    const f = clamp(v) * (r.length - 1),
      i = Math.min(r.length - 2, f | 0),
      t = f - i;
    return [0, 1, 2].map(k => lerp(r[i][k], r[i + 1][k], t));
  };
  // How far friends stand out: strength of the careful layer, contrast, richness, and the line and bare paper around them.
  const FRIEND = { over: 0.74, contrast: 1.3, rich: 1.22, tone: 0.96, rim: 0.62, line: 0.6, reach: 4.5, paper: 0.9, ink: [44, 26, 46], dark: 0.66 };
  // Eggs, doors and the keeper's things: a thinner line of brown pigment, so that they sit in the land and are still found.
  const SOFT = { ...FRIEND, line: 0.42, reach: 2.4, paper: 0.5, ink: [112, 74, 54], dark: 0.6 };
  // Dark lines drawn for the pixel look become warm brown pigment.
  const warmDark = (S, k) => {
    const d = S.p.d;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const m = clamp((115 - (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11)) / 90) * k;
      for (let j = 0; j < 3; j++) d[i + j] = lerp(d[i + j], [146, 104, 82][j], m);
    }
    return S;
  };
  // The true colours with stronger light and dark, darker towards the edge where the pigment dried.
  function careful(p) {
    const n = p.w * p.h,
      a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = p.d[i * 4 + 3] ? 1 : 0;
    const near = blur(a, p.w, p.h, Math.max(1, Math.round(Q * 0.8))),
      out = new Paint(p.w, p.h);
    for (let i = 0; i < n; i++) {
      if (!a[i]) continue;
      const k = i * 4,
        r = p.d[k],
        g = p.d[k + 1],
        b = p.d[k + 2],
        m = r * 0.32 + g * 0.52 + b * 0.16,
        v = 128 + (m - 128) * FRIEND.contrast,
        t = lerp(FRIEND.rim, 1, smooth(0.55, 0.95, near[i])) * FRIEND.tone * (1 - Math.max(0, tooth[((((i / p.w) | 0) & 511) << 9) | (i % p.w & 511)]) * 0.18);
      out.d[k] = (v + (r - m) * FRIEND.rich) * t;
      out.d[k + 1] = (v + (g - m) * FRIEND.rich) * t;
      out.d[k + 2] = (v + (b - m) * FRIEND.rich) * t + (1 - t) * 14;
      out.d[k + 3] = 255 * smooth(0.2, 0.6, near[i]);
    }
    return out.canvas();
  }
  // The picture in the journal: the face, large, on a light wash of one colour.
  function portrait(id, stage, tint) {
    const b = stage === 'baby',
      size = b ? BABY : GROWN,
      S = new Brush(size),
      o = Style.sheet(40, 40, Q),
      g = o.getContext('2d');
    KIN[id](S, motion('idle', 0, POSES.idle[0]), b);
    const c = S.paint(G.word(id) * 400),
      [ex, ey] = S.face || [size.w * 0.6, size.foot - 20],
      z = b ? 1.12 : 0.92;
    g.scale(Q, Q);
    g.beginPath();
    g.arc(20, 20, 19, 0, 7);
    g.save();
    g.clip();
    const s = g.createRadialGradient(17, 14, 3, 20, 20, 21);
    s.addColorStop(0, G.css(PAPER));
    s.addColorStop(0.5, G.css(G.mix(PAPER, tint, 0.3)));
    s.addColorStop(1, G.css(G.mix(PAPER, tint, 0.85)));
    g.fillStyle = s;
    g.fillRect(0, 0, 40, 40);
    g.drawImage(c, 23 - ex * z, 21 - ey * z, size.w * z, size.h * z);
    g.restore();
    g.strokeStyle = G.css(tint.map(v => v * 0.55), 0.9);
    g.lineWidth = 1;
    g.stroke();
    return o;
  }
  class Brush extends Rig {
    constructor(size) {
      super({ w: size.w, h: size.h, foot: size.foot });
      this.p = new Paint(size.w * Q, size.h * Q);
      this.g = new Paint(size.w * Q, size.h * Q);
      this.late = []; // small touches, painted last
    }
    shade(X, Y, r, v, glow) {
      this.dot(X, Y, shadeAt(r, v + 0.06), glow);
    }
    area(x0, y0, x1, y1, f) {
      super.area(x0, y0, x1, y1, f, Q);
    }
    touch(X, Y, c, glow) {
      for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) this.dot(X * Q + i, Y * Q + j, c, glow);
    }
    wash(X, Y, r, v, glow) {
      for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) this.shade(X * Q + i, Y * Q + j, r, v, glow);
    }
    ball(x, y, rx, ry, r, o = {}) {
      let [cx, cy] = this.at(x, y);
      cx *= Q;
      cy *= Q;
      rx *= Q;
      ry *= Q;
      const a = (o.rot || 0) + this.a,
        c = Math.cos(a),
        s = Math.sin(a),
        m = Math.max(rx, ry) + 1,
        soft = (1.5 * Q) / Math.min(rx, ry);
      for (let Y = Math.floor(cy - m); Y <= cy + m; Y++)
        for (let X = Math.floor(cx - m); X <= cx + m; X++) {
          const i = X + 0.5 - cx,
            j = Y + 0.5 - cy,
            u = (i * c + j * s) / rx,
            w = (-i * s + j * c) / ry,
            q = u * u + w * w;
          if (q > 1) continue;
          const nx = u * c - w * s,
            ny = u * s + w * c;
          let v = 0.5 - nx * 0.2 - ny * 0.36 + Math.sqrt(1 - q) * 0.14 + (o.v || 0),
            R0 = r,
            gl = o.glow;
          if (o.tex) {
            const t = o.tex(u, w, X / Q, Y / Q);
            if (t === 0) continue;
            if (t) {
              R0 = t[0] || r;
              v += t[1] || 0;
              if (t[2] !== undefined) gl = t[2];
            }
          }
          if (o.line !== 0 && q > 1 - soft && this.p.has(X, Y) && (nx > -0.2 || ny > 0.2)) v -= 0.3 * ((q - 1 + soft) / soft);
          this.shade(X, Y, R0, v, gl);
        }
      return this;
    }
    limb(pts, r0, r1, r, o = {}) {
      const q = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const P = k => pts[clamp(k, 0, pts.length - 1)],
          [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)],
          n = Math.max(2, (Math.hypot(c[0] - b[0], c[1] - b[1]) * 2) | 0);
        for (let j = 0; j < n; j++) {
          const t = j / n,
            g = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
          q.push([g(0), g(1)]);
        }
      }
      q.push(pts[pts.length - 1]);
      const w = this.p.w,
        best = new Map();
      q.forEach(([x, y], n) => {
        const t = n / (q.length - 1),
          e = Math.max(0.55, lerp(r0, r1, t)) * Q;
        let [cx, cy] = this.at(x, y);
        cx *= Q;
        cy *= Q;
        for (let Y = Math.floor(cy - e); Y <= cy + e; Y++)
          for (let X = Math.floor(cx - e); X <= cx + e; X++) {
            const i = (X + 0.5 - cx) / e,
              j = (Y + 0.5 - cy) / e,
              d = i * i + j * j;
            if (d > 1) continue;
            const k = Y * w + X,
              old = best.get(k);
            if (!old || d < old[0]) best.set(k, [d, i, j, t, X, Y, old ? old[6] : this.p.has(X, Y)]);
          }
      });
      for (const [d, nx, ny, t, X, Y, over] of best.values()) {
        let v = 0.5 - nx * 0.2 - ny * 0.34 + (1 - d) * 0.12 + (o.v || 0),
          R0 = r,
          gl = o.glow;
        if (o.tex) {
          const e = o.tex(t, nx, ny);
          if (e) {
            R0 = e[0] || r;
            v += e[1] || 0;
            if (e[2] !== undefined) gl = e[2];
          }
        }
        if (o.line !== 0 && over && d > 0.5 && (nx > 0.1 || ny > 0.2)) v -= 0.25 * (d - 0.5) * 2;
        this.shade(X, Y, R0, v, gl);
      }
      return this;
    }
    spot(x, y, c, w = 1, h = 1) {
      const [X, Y] = this.at(x, y);
      this.late.push(g => {
        g.globalAlpha = 0.85;
        g.fillStyle = G.css(c);
        g.beginPath();
        g.ellipse(X + w / 2, Y + h / 2, w / 2 + 0.25, h / 2 + 0.2, 0, 0, 7);
        g.fill();
        g.globalAlpha = 1;
      });
      return this;
    }
    eye(x, y, w, h, mood, iris) {
      const [X, Y] = this.at(x, y);
      this.face = this.face || [X, Y];
      this.late.push(g => {
        g.lineCap = 'round';
        g.strokeStyle = g.fillStyle = INK;
        if (mood === 'happy' || mood === 'shut' || mood === 'sleep') {
          const up = mood === 'happy' ? 1 : -1;
          g.lineWidth = 0.85;
          g.beginPath();
          g.moveTo(X - w * 0.55, Y + up * h * 0.12);
          g.quadraticCurveTo(X, Y - up * h * 0.4, X + w * 0.55, Y + up * h * 0.12);
          g.stroke();
          return;
        }
        const rx = Math.max(1.05, w * 0.47),
          ry = h * (mood === 'half' ? 0.3 : 0.5),
          cy = Y + (mood === 'half' ? h * 0.18 : 0);
        g.beginPath();
        g.ellipse(X, cy, rx, ry, 0, 0, 7);
        g.fill();
        g.fillStyle = G.css(iris, 0.8); // light gathers at the bottom of the eye
        g.beginPath();
        g.ellipse(X, cy + ry * 0.48, rx * 0.66, ry * 0.36, 0, 0, 7);
        g.fill();
        if (mood === 'half') return;
        g.fillStyle = '#fffdf6';
        g.beginPath();
        g.ellipse(X - rx * 0.25, cy - ry * 0.4, rx * 0.4, ry * 0.32, 0, 0, 7);
        g.ellipse(X + rx * 0.4, cy + ry * 0.2, rx * 0.17, ry * 0.13, 0, 0, 7);
        g.fill();
      });
      return this;
    }
    // Washes first, then a careful layer of the true colour, then the small touches of the brush.
    // Under it all: a dark line of dried pigment, and a patch of paper left bare, so that a friend never sinks into the ground.
    paint(seed, kind = 'beast', edge = FRIEND) {
      const c = washes(this.p.d, this.p.w, this.p.h, 1, kind, seed),
        g = c.getContext('2d'),
        own = careful(this.p);
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = FRIEND.over;
      g.drawImage(own, 0, 0);
      const o = document.createElement('canvas'),
        k = o.getContext('2d');
      o.width = c.width;
      o.height = c.height;
      o.q = c.q;
      const line = document.createElement('canvas'),
        l = line.getContext('2d'),
        r = edge.line * Q;
      line.width = c.width;
      line.height = c.height;
      for (let i = 0; i < 12; i++) l.drawImage(own, Math.cos(i * 0.5236) * r, Math.sin(i * 0.5236) * r);
      l.globalCompositeOperation = 'source-atop';
      l.fillStyle = G.css(edge.ink, edge.dark);
      l.fillRect(0, 0, line.width, line.height);
      k.shadowColor = G.css(PAPER, edge.paper);
      k.shadowBlur = edge.reach * Q;
      k.drawImage(line, 0, 0);
      k.drawImage(line, 0, 0);
      k.shadowColor = 'transparent';
      k.drawImage(c, 0, 0);
      k.setTransform(Q, 0, 0, Q, 0, 0);
      for (const f of this.late) f(k);
      k.setTransform(1, 0, 0, 1, 0, 0);
      return o;
    }
    shine(seed) {
      const c = washes(this.g.d, this.g.w, this.g.h, 1, 'lamp', seed);
      return c;
    }
  }
  const turned = c => {
    const o = document.createElement('canvas');
    o.width = c.width;
    o.height = c.height;
    o.q = c.q;
    const g = o.getContext('2d');
    g.setTransform(-1, 0, 0, 1, c.width, 0);
    g.drawImage(c, 0, 0);
    return o;
  };
  // A list that paints each frame the first time it is asked for, so that nothing stops for a whole movement.
  const slow = (n, make) => {
    const a = new Array(n).fill(null);
    for (let i = 0; i < n; i++) {
      let c;
      Object.defineProperty(a, i, { get: () => c || (c = make(i)), enumerable: true });
    }
    return a;
  };
  function creature(id, stage, pose) {
    const kin = KIN[id],
      b = stage === 'baby',
      size = b ? BABY : GROWN;
    if (!kin) return null;
    if (!POSES[pose]) pose = 'idle';
    const [n, fps] = POSES[pose],
      seed = G.word(id) * 400,
      rig = i => {
        const S = new Brush(size),
          q = motion(pose, i, n);
        if (pose === 'climb') S.turn(-0.72, b ? -5 : -9, b ? -3 : -4).move(b ? 3 : 7, b ? -2 : -5);
        kin(S, q, b);
        return S;
      };
    const lit = rig(0).lit,
      frames = slow(n, i => rig(i).paint(seed)),
      glow = lit ? slow(n, i => rig(i).shine(seed)) : null;
    return { frames, flip: slow(n, i => turned(frames[i])), glow, glowFlip: glow && slow(n, i => turned(glow[i])), fps, w: size.w, h: size.h, foot: size.foot };
  }
  function egg(id) {
    const S = new Brush({ w: 26, h: 32, foot: 29 });
    drawEgg(S, id);
    return warmDark(S, 0.6).paint(G.word(id) * 300, 'beast', SOFT);
  }

  // Foods and finds: smooth forms and small brush touches, so that they can be named at the size of a thumbnail.
  function item(id) {
    const small = typeof id === 'object',
      [what, mark, hab] = small ? [] : id.split(':'),
      S = small ? new Brush(id) : new Brush(what === 'mark' ? { w: 32, h: 26, foot: 24 } : { w: 16, h: 16, foot: 15 });
    if (small) {
      id.draw(S);
      return warmDark(S, 0.75).paint(id.w * 9, 'beast', SOFT);
    }
    if (what === 'mark') drawMark(S, mark, hab);
    else drawItem(S, id);
    const late = S.late;
    S.late = [];
    const c = washes(S.p.d, S.p.w, S.p.h, 1, 'food', small ? id.w * 9 : G.word(id) * 300),
      g = c.getContext('2d'),
      p = S.p;
    // over the washes, a second careful layer of the true colour, with a darker line where it dried at the edge
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        if (!p.has(x, y)) continue;
        let rim = 0;
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!p.has(x + i, y + j)) rim = 1;
        const k = (y * p.w + x) * 4,
          v = (rim ? 0.42 : 0.9) * (1 - Math.max(0, tooth[(y << 9) | x]) * 0.22);
        for (let j = 0; j < 3; j++) p.d[k + j] *= v + (j === 2 && rim ? 0.08 : 0);
      }
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 0.72;
    g.drawImage(p.canvas(), 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.setTransform(Q, 0, 0, Q, 0, 0);
    for (const f of late) f(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return c;
  }

  // ---- flowers, one petal at a time ----
  const petal = (g, L, w, c, dark) => {
    const s = g.createLinearGradient(0, 0, L, 0);
    s.addColorStop(0, G.css(dark, 0.95));
    s.addColorStop(0.45, G.css(c, 0.8));
    s.addColorStop(0.82, G.css(c, 0.6));
    s.addColorStop(1, G.css(dark, 0.8));
    const line = () => {
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(L * 0.3, -w * 1.5, L * 0.85, -w * 1.25, L, -w * 0.1);
      g.bezierCurveTo(L * 0.9, w * 1.15, L * 0.35, w * 1.4, 0, 0);
    };
    line();
    g.fillStyle = 'rgba(255,253,246,.8)';
    g.fill();
    g.fillStyle = s;
    g.fill();
    g.strokeStyle = G.css(dark, 0.55);
    g.lineWidth = 0.5;
    g.stroke();
  };
  function bloom(kind, open) {
    const k = FLOWERS[kind],
      c = Style.sheet(34, 40, Q),
      g = c.getContext('2d'),
      cx = 17,
      top = 39 - k.h,
      n = k.rmp.length,
      col = k.rmp[n - 2],
      dark = k.rmp[Math.max(1, n - 4)].map((v, i) => lerp(v, k.rmp[n - 3][i], 0.6));
    reseed(k.seed);
    g.scale(Q, Q);
    g.lineCap = 'round';
    const leaf = k.leaf[3],
      deep = k.leaf[1];
    g.strokeStyle = G.css(leaf, 0.9);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx, 39);
    g.quadraticCurveTo(cx + 2.2, 39 - k.h * 0.5, cx, top);
    g.stroke();
    for (const s of [-1, 1]) {
      g.save();
      g.translate(cx + s * 0.4, 37);
      g.rotate(s < 0 ? Math.PI + 0.5 : -0.62);
      petal(g, s < 0 ? 10 : 8.5, 2, leaf, deep);
      g.restore();
    }
    const L = lerp(6, k.size + 0.5, open),
      list = [];
    for (let i = 0; i < k.petals; i++) {
      const a = (i / k.petals) * 6.283 + 0.3 + rr(-0.12, 0.12);
      list.push([a, rr(0.88, 1.1)]);
    }
    list.sort((p, q) => Math.sin(p[0]) - Math.sin(q[0]));
    for (const [a, z] of list) {
      const X = Math.cos(a) * lerp(0.22, 1, open),
        Y = Math.sin(a) * lerp(0.05, 0.55, open) - lerp(1, 0.28, open);
      g.save();
      g.translate(cx, top);
      g.rotate(Math.atan2(Y, X));
      petal(g, L * z * Math.min(1.1, Math.hypot(X, Y)), k.width * lerp(0.5, 0.95, open), col, dark);
      g.restore();
    }
    if (open > 0.5)
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4,
          q = Math.sqrt(i) * 0.85;
        g.fillStyle = G.css(i % 3 ? k.heart.map(v => v * 0.8) : [255, 250, 215], 0.85);
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * q, top - 1 + Math.sin(a) * q * 0.6, 0.55, 0.5, 0, 0, 7);
        g.fill();
      }
    return c;
  }

  // ---- sky and light ----
  let skin;
  // One sheet of uneven colour: where the wash ran thick and thin.
  function sheet() {
    if (skin) return skin;
    fields();
    const im = new ImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255;
      im.data[i * 4 + 3] = clamp(0.2 + pool[i] * 0.45 + tooth[i] * 0.16) * 255;
    }
    skin = document.createElement('canvas');
    skin.width = skin.height = N;
    skin.getContext('2d').putImageData(im, 0, 0);
    return skin;
  }
  // The colour of the glaze laid over everything: clear at noon, rose at dusk, indigo at night.
  const glazeOf = L => L.land.map((v, i) => clamp(lerp(v, 255, [0.1, 0.12, 0.2][i]), 0, 255));
  let skyC,
    skyKey = '';
  function sky(ctx, L, hz) {
    const key = [G.cur.id, L.hour.toFixed(1), Math.round(hz / 6), G.VW, G.VH].join();
    if (key !== skyKey) {
      skyKey = key;
      skyC = Style.sheet(G.VW, G.VH, Math.min(Q, 2));
      const g = skyC.getContext('2d'),
        z = glazeOf(L),
        q = skyC.q,
        ink = (c, t) => G.css(c.map((v, i) => clamp((lerp(v, PAPER[i], t * (1 - L.night * 0.8)) * 255) / z[i], 0, 253)));
      g.scale(q, q);
      const s = g.createLinearGradient(0, 0, 0, Math.max(40, hz));
      s.addColorStop(0, ink(L.top, 0.2));
      s.addColorStop(0.55, ink(L.mid, 0.35));
      s.addColorStop(1, ink(L.hor, 0.55));
      g.fillStyle = s;
      g.fillRect(0, 0, G.VW, G.VH);
      g.globalAlpha = 0.75 - L.night * 0.5;
      g.drawImage(sheet(), 0, 0, 430, 430);
      g.globalAlpha = 1;
    }
    ctx.drawImage(skyC, 0, 0);
  }
  // Night is a wash like any other: indigo over the whole sheet, lifted out with a wet brush wherever something shines.
  const lifts = {};
  function lift(r) {
    if (lifts[r]) return lifts[r];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      s = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    s.addColorStop(0, 'rgba(0,0,0,.95)');
    s.addColorStop(0.35, 'rgba(0,0,0,.7)');
    s.addColorStop(0.7, 'rgba(0,0,0,.25)');
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, 64, 64);
    return (lifts[r] = c);
  }
  function glaze(ctx, own, L, lights, below) {
    const c = glazeOf(L);
    if (Math.min(...c) > 246) return;
    const g = own.getContext('2d'),
      w = own.width,
      h = own.height;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, w, h);
    g.fillStyle = G.css(c);
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.16;
    const gx = -((G.cam % N) + N) % N,
      gy = -((G.top % N) + N) % N;
    for (let y = gy; y < h; y += N) for (let x = gx; x < w; x += N) g.drawImage(sheet(), x, y);
    g.globalCompositeOperation = 'destination-out';
    if (below < h) {
      g.globalAlpha = 0.45; // the depths keep some light of their own
      g.fillRect(0, Math.max(0, below + 6), w, h);
    }
    for (const [x, y, r, a] of lights) {
      if (x < -r || x > w + r || y < -r || y > h + r || a < 0.03) continue;
      g.globalAlpha = Math.min(1, a);
      g.drawImage(lift(1), x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(own, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
  function water(ctx, L, y0, y1, h, t) {
    const pale = G.mix(hex(h.water), [205, 240, 236], 0.72),
      far = h.waterY[0] < 300, // the open sea; ponds inside the land hide their own edge
      soft = far ? 16 : 0,
      g = ctx.createLinearGradient(0, y0 - soft * 0.4, 0, y1);
    // the far edge was laid on wet paper: it fades into the sky and wanders, there is no ruled line
    g.addColorStop(0, G.css(pale, far ? 0 : 1));
    if (far) {
      g.addColorStop(Math.min(0.2, 5 / (y1 - y0)), G.css(pale, 0.5));
      g.addColorStop(Math.min(0.4, 22 / (y1 - y0)), G.css(pale, 0.95));
    }
    g.addColorStop(1, G.css(G.mix(hex(h.water), [150, 205, 215], 0.45)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, y1);
    for (let x = 0; x <= G.VW + 8; x += 8) ctx.lineTo(x, y0 - (far ? 6 * noise((x + G.cam * 0.5) / 26, 4) : 0));
    ctx.lineTo(G.VW + 8, y1);
    ctx.fill();
    // long brush strokes: broad blue ones first, then slivers of bare paper, all tapering to nothing
    for (let i = 0; i < 44; i++) {
      const z = hash(i, 7),
        y = y0 + 6 + z * z * (y1 - y0 - 8),
        w = (7 + z * 26) * (0.7 + 0.3 * Math.sin(t * 0.7 + i)),
        x = ((((hash(i, 3) * 640 + t * (1 + z * 3) - G.cam * (0.5 + z * 0.5)) % 640) + 640) % 640) - 40,
        thick = (i % 3 ? 0.5 : 1.1) + z * 0.9;
      if (x - w > G.VW || x + w < 0) continue;
      ctx.fillStyle = i % 3 ? 'rgba(255,253,246,.5)' : 'rgba(40,120,150,.2)';
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x - w * 0.2, y - thick * 1.6, x + w, y + 0.4);
      ctx.quadraticCurveTo(x + w * 0.1, y + thick * 0.9, x - w, y);
      ctx.fill();
    }
  }

  // Falling water. Three sheets of streaks are painted once and slide down at different speeds; the shape of the fall is
  // a soft mask with a wandering edge, worn thin by the tooth of the paper, that does not move. It fades into its pool.
  let streaks;
  function streakSheets() {
    if (streaks) return streaks;
    fields();
    const W = 128,
      H = 256;
    streaks = [
      [[108, 168, 200], 0.44, 0.75, 6, 0],
      [[52, 118, 164], 0.57, 0.55, 5, 90],
      [[255, 253, 246], 0.55, 1, 4, 170],
    ].map(([c, from, most, fine, k]) => {
      const im = new ImageData(W, H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = y / H, // blended with itself so that the sheet repeats
            f = w => noise(x / fine + k, w / 46 + k) * 0.65 + noise(x / (fine * 0.45) + k, w / 22) * 0.35,
            n = lerp(f(y), f(y - H), v),
            i = (y * W + x) * 4;
          im.data[i] = c[0];
          im.data[i + 1] = c[1];
          im.data[i + 2] = c[2];
          im.data[i + 3] = 255 * most * smooth(from, from + 0.2, n + tooth[((y & 511) << 9) | x] * 0.12);
        }
      const o = document.createElement('canvas');
      o.width = W;
      o.height = H;
      o.getContext('2d').putImageData(im, 0, 0);
      return o;
    });
    return streaks;
  }
  const falls = new Map();
  function fallMask(H0, w0, w1, lean) {
    const key = [H0, w0, w1, lean].join();
    if (falls.has(key)) return falls.get(key);
    fields();
    const q = Math.min(Q, 2),
      pad = Math.max(w0, w1) + 8,
      W = Math.ceil((pad * 2 + Math.abs(lean)) * q),
      H = Math.ceil((H0 + 8) * q),
      im = new ImageData(W, H),
      left = pad + Math.max(0, -lean);
    for (let y = 0; y < H; y++) {
      const k = clamp(y / q / H0),
        c = left + lean * Math.sqrt(k),
        w = lerp(w0, w1, k * k),
        ends = smooth(0, 4, y / q) * (1 - smooth(H0 - 5, H0 + 6, y / q));
      for (let x = 0; x < W; x++) {
        const at = (((y + (H0 | 0) * 3) & 511) << 9) | (x & 511),
          far = w - Math.abs(x / q - c + wob[at] * 4) + wob2[at] * 7, // the sides wander, and thin out in places
          v = smooth(-1.6, 3.2, far) * ends * (0.9 + tooth[at] * 0.7);
        im.data[(y * W + x) * 4 + 3] = 255 * clamp(v);
      }
    }
    const mask = document.createElement('canvas'),
      own = document.createElement('canvas');
    mask.width = own.width = W;
    mask.height = own.height = H;
    own.q = q;
    mask.getContext('2d').putImageData(im, 0, 0);
    const m = { mask, own, left, q };
    falls.set(key, m);
    return m;
  }
  function fall(a, x, y0, y1, w0, w1, lean, t, speed) {
    if (y1 < -10 || y0 > G.VH + 10) return;
    const { mask, own, left, q } = fallMask(y1 - y0, w0, w1, lean),
      g = own.getContext('2d'),
      W = own.width,
      H = own.height;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(206,232,238,.72)'; // the rock behind shows through a little
    g.fillRect(0, 0, W, H);
    streakSheets().forEach((s, i) => {
      const down = (t * speed * q * [0.55, 0.75, 0.95][i]) % 256;
      for (let y = down - 256; y < H; y += 256) for (let X = -((i * 37) % 60); X < W; X += 128) g.drawImage(s, X, y);
    });
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(mask, 0, 0);
    a.drawImage(own, x - left, y0, W / q, H / q);
    // spray where it lands: soft puffs of bare paper
    for (let i = 0; i < 7; i++) {
      const k = (t * (0.35 + hash(i, 31) * 0.3) + hash(i, 32)) % 1,
        r = 2 + k * 5;
      a.fillStyle = `rgba(255,253,246,${0.42 * Math.sin(k * 3.14)})`;
      a.beginPath();
      a.ellipse(x + lean + (hash(i, 33) - 0.5) * w1 * 2.4, y1 - 1 - k * 7, r, r * 0.7, 0, 0, 7);
      a.fill();
    }
  }

  // A small fire, painted wet: each tongue is a wash of colour that fades into the paper, warm red outside and bare paper within.
  // Twelve sheets are painted once. It is narrow and low, so that a stone on either side stays in view.
  let flames;
  function fire(ctx, x, y, t) {
    fields();
    const q = Q,
      W = 34,
      H = 36,
      N0 = 12;
    flames = flames || slow(N0, n => {
      const im = new ImageData(W * q, H * q),
        ph = (n / N0) * 6.283;
      for (let Y = 0; Y < H * q; Y++)
        for (let X = 0; X < W * q; X++) {
          const at = ((Y + 40) << 9) | (X + n * 7),
            u = X / q - W / 2 + wob[at] * 2,
            up = (H - 5 - Y / q) / 24; // 0 at the embers, 1 at the highest tip
          if (up < -0.1) continue;
          let v = 0;
          for (const [cx, h, w, k] of [[0, 1, 5.4, 0], [-4.4, 0.62, 3.6, 2], [4.6, 0.7, 3.5, 4]]) {
            const e = h * (0.9 + 0.12 * Math.sin(ph + k)),
              s = up / e;
            if (s > 1.05) continue;
            const sway = Math.sin(ph + k + up * 5) * 2.4 * up,
              half = w * Math.pow(Math.max(0, 1 - s), 0.62) * (0.62 + 0.75 * Math.sin(Math.min(1, s * 1.6 + 0.35) * 2.2));
            v = Math.max(v, (half - Math.abs(u - cx - sway)) / w);
          }
          v = v * smooth(-0.1, 0.06, up) + (wob2[at] * 0.1);
          if (v <= 0.02) continue;
          const c = v < 0.3 ? G.mix([206, 74, 52], [240, 128, 58], v / 0.3) : v < 0.6 ? G.mix([240, 128, 58], [253, 204, 104], (v - 0.3) / 0.3) : G.mix([253, 204, 104], PAPER, Math.min(1, (v - 0.6) / 0.3)),
            i = (Y * W * q + X) * 4;
          for (let j = 0; j < 3; j++) im.data[i + j] = c[j] * (1 - Math.max(0, tooth[at]) * 0.18);
          im.data[i + 3] = 255 * smooth(0.02, 0.2, v) * (0.92 + tooth[at] * 0.35);
        }
      const c = document.createElement('canvas');
      c.width = W * q;
      c.height = H * q;
      c.q = q;
      c.getContext('2d').putImageData(im, 0, 0);
      return c;
    });
    // two small logs and the embers under them
    ctx.lineCap = 'round';
    for (const [a, b, c, w] of [[-7, 6, '#5b4048', 3], [6, -7, '#765348', 2.6]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x + a, y);
      ctx.quadraticCurveTo(x, y - 3.4, x + b, y - 2);
      ctx.stroke();
    }
    const at = t * 9,
      n = Math.floor(at) % N0,
      k = at % 1;
    ctx.drawImage(flames[n], x - W / 2, y - H + 3, W, H);
    ctx.globalAlpha = k; // one sheet melts into the next
    ctx.drawImage(flames[(n + 1) % N0], x - W / 2, y - H + 3, W, H);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const z = (t * 0.3 + hash(i, 2)) % 1;
      ctx.fillStyle = `rgba(240,150,70,${0.8 * (1 - z)})`;
      ctx.beginPath();
      ctx.ellipse(x + Math.sin(t + i * 2) * (3 + z * 5), y - 18 - z * 30, 0.9, 0.9, 0, 0, 7);
      ctx.fill();
    }
  }

  Style.add('watercolour', {
    label: 'watercolour',
    fall,
    fire,
    res: Q,
    smooth: true,
    veil: 0.62, // thinner mist: pale paint hides more than dark pixels do
    shine: 0.4, // how strongly lights bloom: most of the glow is bare paper, not added light
    roundDots: true,
    washes,
    picture(p, what, habitat) {
      if (p.item) return item(p.item);
      if (p.small) return item(p.small);
      if (p.portrait) return portrait(...p.portrait);
      const kind = KINDS[what] ? what : 'thing',
        q = Math.min(Q, KINDS[kind].res || Q); // the distance is soft anyway, so it needs fewer pixels
      const c = washes(p.part ? relief(p, habitat) : p.d, p.w, p.h, q, kind, p.w * 7 + p.h, q);
      if (q === Q) return c;
      const o = Style.sheet(p.w, p.h, Q); // enlarged once here, so that drawing it later is a plain copy
      o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
      return o;
    },
    creature,
    egg,
    bloom,
    sky,
    glaze,
    water,
  });
}
