// The pixel painter. Everything on screen is drawn by this code: there are no image files.
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const ramp = s => s.split(' ').map(h => hex('#' + h));
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const RAMP = {
  leaf:   ramp('12302f 1b4a3a 2a6842 43884a 6fa852 a5c75e d8e27e'),
  leafB:  ramp('10303c 184c50 24695c 3b8a68 65ab74 9dcb86'),
  bloom:  ramp('35214f 573470 814c91 b06fac d99bc2 f7cbd9'),
  gold:   ramp('4c2a2f 7c4436 b06c3c d99a48 f2c762 fdeb9a'),
  bark:   ramp('231a26 3a2a33 55403f 77594a 9c7a5a c4a071'),
  grass:  ramp('1c4038 2a5c40 3f7a45 5f994b 8bb857 bcd46c'),
  meadow: ramp('24504a 34705a 4f9064 7bad6c aac87c d6e29a'),
  stone:  ramp('2a2d42 434960 626b80 8a94a2 b4bec2 dbe2dc'),
  cliff:  ramp('3a3447 5a4f5e 80706f a69585 c9b99b e8dcb8'),
  dirt:   ramp('3d2c33 5c4340 80604f a58362 c7a87c'),
  sand:   ramp('a87860 c89a78 e0ba8c f0d4a4 fae7bf fff5dc'),
  snow:   ramp('53689a 7b94c0 a5bfdd cbdff0 e8f3fa ffffff'),
  slate:  ramp('2b3358 40507a 5d7198 8497b4 aebdcc'),
  pine:   ramp('11283a 1a3d48 265751 3a7560 5b9670'),
  red:    ramp('4a1f33 742f3a a04740 c96a48 e69258 f6bd7c'),
  dune:   ramp('8a4440 b0603f cf8450 e5a868 f3c988 fbe3b0'),
  cactus: ramp('173f3c 25604c 3d8258 66a567 9cc67c'),
  ice:    ramp('2e5fa8 4a8fd0 76c0ea b0e6f7 eaffff'),
  violet: ramp('4a2f8c 7350c0 a582e6 d5bcfa ffffff'),
  shell:  ramp('a84f6b d97a86 f5aa9f ffd6c0 fff4e6'),
  palm:   ramp('14403f 1f6350 35875a 66ab5e a6cc6c dfe88c'),
  cloud:  ramp('b9c9e2 d3dff0 e9f0f8 ffffff'),
};

let seed = 1;
const reseed = s => { seed = s >>> 0; };
const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + R() * (b - a);
const pick = a => a[R() * a.length | 0];
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const NOISE = new Float32Array(65536); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) NOISE[j << 8 | i] = hash(i, j); // looked up millions of times while painting
const noise = (x, y = 0) => {
  const i = Math.floor(x), j = Math.floor(y), a = i & 255, b = i + 1 & 255, r = (j & 255) << 8, q = (j + 1 & 255) << 8; let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const m = NOISE[r | a], n = NOISE[q | a], t = m + (NOISE[r | b] - m) * u;
  return t + (n + (NOISE[q | b] - n) * u - t) * v;
};
const fbm = (x, y = 0) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1 + 5) * .3 + noise(x * 4.3 + 3, y * 4.3 + 7) * .15;
// Rock facets: a tone for the nearest cell, darker along the cracks between cells.
// The nine cells around a point are remembered, because neighbouring pixels ask for the same ones.
const CELLS = new Float64Array(2048 * 27), CELL_AT = new Int32Array(2048 * 3).fill(0x7fffffff);
const cell = (x, y, s) => {
  const i = Math.floor(x), j = Math.floor(y), k = s * 7 | 0, slot = (Math.imul(i, 31) + Math.imul(j, 131) + Math.imul(k, 57)) & 2047, w = slot * 3; let a = 9, b = 9, t = 0, c = slot * 27;
  if (CELL_AT[w] !== i || CELL_AT[w + 1] !== j || CELL_AT[w + 2] !== k) {
    CELL_AT[w] = i; CELL_AT[w + 1] = j; CELL_AT[w + 2] = k; let e = c;
    for (let n = -1; n < 2; n++) for (let m = -1; m < 2; m++) { const p = i + m, q = j + n; CELLS[e++] = p + hash(p + k, q); CELLS[e++] = q + hash(p, q + k + 31); CELLS[e++] = hash(p + k + 5, q + 9) - .5; }
  }
  for (const end = c + 27; c < end; c += 3) { const dx = CELLS[c] - x, dy = CELLS[c + 1] - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; t = CELLS[c + 2] - dx * .35; } else if (d < b) b = d; }
  return t * .42 - (Math.sqrt(b) - Math.sqrt(a) < .07 ? .2 : 0);
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);

class Paint {
  // ox, oy: where the painting's top left corner sits in the habitat
  constructor(w, h, ox = 0, oy = 0) { this.w = w |= 0; this.h = h |= 0; this.ox = ox; this.oy = oy; this.d = new Uint8ClampedArray(w * h * 4); this.q = new Uint32Array(this.d.buffer); }
  rgb(x, y, c) {
    x = Math.floor(x) - this.ox; y = Math.floor(y) - this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255;
  }
  // Shade 0..1 along a colour ramp, with ordered dithering between steps.
  put(x, y, r, v, dither = .5) {
    x = Math.floor(x); y = Math.floor(y); const i = x - this.ox, j = y - this.oy; if (i < 0 || j < 0 || i >= this.w || j >= this.h) return;
    const k = r.packed || (r.packed = r.map(c => (255 << 24 | Math.round(c[2]) << 16 | Math.round(c[1]) << 8 | Math.round(c[0])) >>> 0)), n = Math.floor(v * r.length + BAYER[(y & 3) * 4 + (x & 3)] * dither);
    this.q[j * this.w + i] = k[n < 0 ? 0 : n >= r.length ? r.length - 1 : n | 0];
  }
  has(x, y) { x = Math.floor(x) - this.ox; y = Math.floor(y) - this.oy; return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
  clear(x, y) { x = Math.floor(x) - this.ox; y = Math.floor(y) - this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[(y * this.w + x) * 4 + 3] = 0; }
  copy(p, x, y) { const i = ((Math.floor(y) - this.oy) * this.w + Math.floor(x) - this.ox) * 4; for (let k = 0; k < 4; k++) this.d[i + k] = p.d[i + k]; } // the same pixel from another painting of the same size
  // Darkens or warms what is already painted there.
  dim(x, y, k, b = k) { x = Math.floor(x) - this.ox; y = Math.floor(y) - this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; this.d[i] *= k; this.d[i + 1] *= k; this.d[i + 2] *= Math.min(1, b + .04); }
  canvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c;
  }

  clump(cx, cy, r, rmp, base, gain = .5) {
    const a0 = R() * 9;
    for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
      const q = Math.sqrt(x * x + y * y * 1.2544); if (q > r * 1.1 || q > r * .78 && q > r * (.78 + .32 * noise(Math.atan2(y, x) * 2.6 + a0 + 20, r))) continue;
      const l = (-y * .8 - x * .5) / r;
      this.put(cx + x, cy + y, rmp, base + l * gain * .5 + (hash(cx + x | 0, cy + y | 0) - .5) * .12, .35);
    }
  }
  // A mass of leaves: shingled clumps, lit from the upper left.
  foliage(cx, cy, rx, ry, rmp, o = {}) {
    const c = o.clump || 6, n = Math.max(5, rx * ry / (c * c) * (o.fill || 2.1)) | 0, pts = [];
    for (let i = 0; i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()); pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
    for (const [x, y] of pts) this.clump(cx + x * rx * .9 | 0, cy + y * ry * .9 + 2 | 0, c * .95, rmp, .06, .12);
    pts.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of pts) this.clump(cx + x * rx | 0, cy + y * ry | 0, c * rr(.65, 1.1), rmp, clamp(.46 - y * .27 - x * .2 + rr(-.08, .08) + (o.lift || 0)), .5);
  }
  trunk(cx, base, h, w0, w1, rmp, o = {}) {
    const bend = o.bend || 0, flare = o.flare ?? 1, s = R() * 99;
    for (let i = 0; i < h; i++) {
      const t = i / h, y = base - i, c = cx + Math.sin(t * 2.4) * bend;
      const w = lerp(w0, w1, t) * (1 + flare * Math.exp(-i / (w0 * .55)) * (.8 + .5 * noise(s, i / 4)));
      for (let x = -w; x <= w; x++) {
        const u = (x / w + 1) / 2;
        let v = .82 - u * .72 + (fbm((x + s) * .45, y * .07) - .5) * .75;
        const moss = o.moss && fbm((cx + x) / 7, y / 9 + s) + (1 - u) * .22 - t * .5 > .62;
        const foot = Math.sqrt(1 - (x / w) ** 2 * .98) * Math.min(5, w * .3) * Math.max(0, 1 - i / 9);
        for (let k = foot > 0 ? 1 : 0; k >= 0; k--) this.put(c + x, y + foot - k, moss ? o.moss : rmp, moss ? v + .12 : v, .35);
      }
    }
    return cx + Math.sin(2.4) * bend;
  }
  limb(x0, y0, x1, y1, w0, w1, rmp, sag = 0) {
    const n = Math.hypot(x1 - x0, y1 - y0) * 1.3 | 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t) + Math.sin(t * Math.PI) * sag, w = lerp(w0, w1, t);
      for (let k = -w; k <= w; k++) this.put(x + k * .3, y + k, rmp, .62 - (k / (w + .1)) * .32 + (hash(x | 0, k | 0) - .5) * .2, .3);
    }
  }
  // Faceted rock: each pixel takes the tone of its nearest facet.
  rock(cx, base, w, h, rmp, o = {}) {
    const f = [], n = o.facets || Math.max(5, w * h / 55 | 0), s = R() * 99;
    for (let i = 0; i < n; i++) { const x = rr(-1, 1), y = R(); f.push([x, y, .5 - x * .3 + (y - .5) * .5 + rr(-.13, .13)]); }
    for (let y = 0; y < h; y++) {
      const t = y / h, hw = w / 2 * Math.pow(1 - Math.pow(t, o.pow || 2.4), .55) * (.86 + .28 * noise(s, y / 5));
      for (let x = -hw; x <= hw; x++) {
        const nx = x / (w / 2); let b = 9, v = 0, b2 = 9;
        for (const q of f) { const d = (q[0] - nx) ** 2 * 1.2 + (q[1] - t) ** 2 * 1.6; if (d < b) { b2 = b; b = d; v = q[2]; } else if (d < b2) b2 = d; }
        if (Math.sqrt(b2) - Math.sqrt(b) < .035) v -= .14;
        if (hw - Math.abs(x) < 1.3 && x < 0) v += .15;
        const cap = o.cap && t > .58 + noise((cx + x) / 5, s) * .28;
        const foot = Math.sqrt(1 - nx * nx * .98) * Math.min(5, w * .09) * Math.max(0, 1 - y / (h * .4));
        for (let k = foot > 0 ? 1 : 0; k >= 0; k--) this.put(cx + x, base - y + foot - k, cap ? o.cap : rmp, cap ? v + .22 : v - (t < .12 ? .16 : 0), .3);
      }
    }
  }
  pine(cx, base, h, w, rmp, snow) {
    this.trunk(cx, base, h * .3, Math.max(1, h / 34), 1, RAMP.bark, { flare: .4 });
    const tiers = Math.max(4, h / 11 | 0);
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, y0 = base - h * .13 - t * h * .8, tw = w / 2 * Math.pow(1 - t, .85) + 1.5, th = h / tiers * 1.75;
      for (let y = 0; y < th; y++) {
        const q = y / th, e = tw * (1 - q) ;
        for (let x = -e; x <= e; x++) {
          const fr = noise((cx + x) * .8, i * 7) * 4 * (1 - q);
          const yy = y0 - y + fr + Math.abs(x) * .16, u = (x / (tw + .1) + 1) / 2;
          const isSnow = snow && q > .16 + noise((x + cx) / 2.4, i * 3) * .55 && u < .86;
          this.put(cx + x, yy, isSnow ? RAMP.snow : rmp, isSnow ? .95 - u * .6 : .72 - u * .6 + q * .22 - (q < .16 ? .24 : 0) + (hash(x | 0, y | 0) - .5) * .15, .35);
        }
      }
    }
  }
  peaks(list, floor, rock, snow, o = {}) {
    for (let x = 0; x < this.w; x++) {
      let top = 1e9, p = null;
      for (const q of list) { const y = q[1] + Math.abs(x - q[0]) * q[2] * (.86 + .3 * noise(x / 17, q[0])) + (fbm(x / 9, q[0]) - .5) * 15; if (y < top) { top = y; p = q; } }
      for (let y = Math.max(0, top | 0); y < floor; y++) {
        const dy = y - p[1], wob = (fbm(y / 19, p[0]) - .5) * dy * 1.3;
        const side = x - p[0] - wob, rib = fbm((x + dy * .5 * Math.sign(side || 1)) / 15, y / 46 + p[0]);
        let v = (side < 0 ? .74 : .32) + (rib - .5) * .5 * clamp(dy / 25);
        const line = (o.snow ?? .5) + clamp(dy / (o.reach || 170)) * .42;
        const bare = fbm((x + dy * .5 * Math.sign(side || 1)) / 9, y / 26 + 40) + (side < 0 ? .02 : .06) + line * .42 > .82;
        this.put(x, y, bare ? rock : snow, bare ? v * .9 : v + .12, .45);
      }
    }
  }
  mesa(cx, base, top, foot, h, rmp, o = {}) {
    const s = cx * 3.7, cliff = o.cliff || .36;
    for (let i = 0; i < h; i++) {
      const t = i / h, y = base - i;
      const ledge = (noise(i / 7, s) - .5) * 7 + (noise(i / 2.2, s) - .5) * 2.5;
      const hw = t > cliff ? top * (1.06 - (t - cliff) * .12) + ledge : lerp(foot, top * 1.06, Math.pow(t / cliff, .62)) + ledge * .4;
      const strata = (noise(i / 4.2, s + 5) - .5) * .5 + (noise(i / 1.4, s) - .5) * .16;
      for (let x = -hw; x <= hw; x++) {
        const edge = noise(x / 6, s + i / 40) * 5; if (t > .97 - edge / h) continue;
        const u = (x / hw + 1) / 2, crack = fbm((x + cx) / 3.4, y / 42);
        let v = .74 - u * .5 + (t > cliff ? strata + (crack - .5) * .8 : (crack - .5) * .4 - .05);
        if (t > .985 - edge / h) v += .25;
        this.put(cx + x, y, rmp, v, .4);
      }
    }
  }
  // A place to stand: a flat top seen from slightly above, with a face below it.
  // With o.taper the underside curves back in, like a shelf on a tree. Otherwise the face runs down to o.base.
  tier(cx, y, hw, d, o) {
    const s = cx * 1.7 + y * .31;
    for (let x = -hw; x <= hw; x++) {
      const u = x / hw, e = Math.pow(Math.max(0, 1 - u * u), .32), X = cx + x;
      const y0 = y - d * .5 * e, y1 = y + d * .5 * e + (noise(X / 6, s) - .5) * 3;
      const end = o.taper ? y1 + 3 + o.taper * Math.pow(1 - u * u, .7) * (.6 + .6 * noise(X / 7, s + 4)) : o.base + 5 * e;
      for (let Y = y1; Y < end; Y++) {
        if (!o.taper && Math.abs(x) > hw * (.9 + .12 * noise(Y / 8, s + Math.sign(x)))) continue;
        const k = Y - y1; let v = .8 - (u + 1) / 2 * .56;
        if (o.style === 'strata') v += (noise(Y / 4.2, s) - .5) * .5 + (noise(Y / 1.5, s) - .5) * .14 + (fbm(X / 3.6, Y / 40) - .5) * .7;
        else if (o.style === 'wood') v += (fbm(X / 8, Y / 2.2) - .5) * .6;
        else v += cell(X / 13, Y / 17, s);
        if (k < 4) v -= .22 - k * .05;
        if (o.taper) v -= k / (end - y1 + 1) * .3;
        const vine = k < noise(X / 2.6, s + 8) * (o.drip || 6) - 1;
        this.put(X, Y, vine ? o.top : o.face, vine ? .42 - k * .02 : v, .35);
      }
      for (let Y = y0; Y <= y1; Y++) this.put(X, Y, o.top, .68 + (fbm(X / 11, Y / 4) - .5) * .5 - (Y > y1 - 1.2 ? -.16 : 0) - u * .06, .5);
    }
    if (o.grass) for (let i = 0; i < hw * 1.5; i++) { const u = rr(-.95, .95); this.blade(cx + u * hw, y + rr(-d * .35, d * .5) * Math.sqrt(1 - u * u), rr(2, 5), o.top, rr(.35, .6), rr(-2, 2)); }
  }
  // Stepping stones or rungs up a face, from one level to the next.
  climb(x0, y0, x1, y1, rmp, rope) {
    Paint.climbs.push([[x0, y0], [x1, y1]]); // remembered, so that paths follow the steps as drawn
    const n = Math.max(2, Math.round(Math.abs(y1 - y0) / (rope ? 6 : 7)));
    if (rope) for (const s of [-5, 5]) for (let i = 0; i <= n * 6; i++) { const t = i / n / 6; this.put(lerp(x0, x1, t) + s, lerp(y0, y1, t), rmp, .75); }
    for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), w = rope ? 5 : 6; for (let k = -w; k <= w; k++) { this.put(x + k, y, rmp, .98 - k / w * .1, .1); this.put(x + k, y + 1, rmp, .62 - k / w * .15, .1); if (!rope) { this.put(x + k, y + 2, rmp, .3, .1); this.put(x + k, y + 3, rmp, .08, .1); } } }
  }
  bridge(x0, y0, x1, y1, sag, rmp, rail) {
    const at = x => { const t = (x - x0) / (x1 - x0); return lerp(y0, y1, t) + Math.sin(t * Math.PI) * sag; };
    for (let x = x0; x <= x1; x++) { const y = at(x), gap = (x - x0) % 6 === 5; for (let k = -4; k <= 3; k++) if (!gap) this.put(x, y + k, rmp, k === 3 ? .2 : .75 - (k + 4) * .035 + (hash((x - x0) / 6 | 0, 4) - .5) * .3, .2); this.put(x, y + 4, rmp, .05); }
    for (const [dy, v] of [[-4, .4], [3, .8]]) for (let x = x0; x <= x1; x++) { const y = at(x) + dy, post = (x - x0) % 24 < 2; const h = 10 - Math.sin(((x - x0) % 24) / 24 * Math.PI) * 3; this.put(x, y - h, rail, v); if (post) for (let j = 0; j < h; j++) this.put(x, y - j, rail, v - .1); }
  }
  blade(x, y, h, rmp, v, lean = 0) { for (let i = 0; i < h; i++) this.put(x + lean * i / h, y - i, rmp, v + i / h * .3, .2); }
  tuft(x, y, h, rmp, v = .4) { const n = 3 + h / 2 | 0; for (let i = 0; i < n; i++) this.blade(x + rr(-h * .35, h * .35), y, h * rr(.5, 1), rmp, v + rr(-.12, .12), rr(-h * .4, h * .4)); }
  shade(x, y, rx, ry) { // a soft contact shadow
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const q = Math.hypot(i / rx, j / ry), X = x + i | 0, Y = y + j | 0; if (q > 1 || !this.has(X, Y) || 1.15 - q < BAYER[(Y & 3) * 4 + (X & 3)] + .5) continue; const k = ((Y - this.oy) * this.w + X - this.ox) * 4; this.d[k] *= .62; this.d[k + 1] *= .66; this.d[k + 2] *= .78; }
  }
  fern(x, y, h, rmp) {
    for (let k = 0; k < 7; k++) {
      const a = lerp(-1.25, 1.25, k / 6) + rr(-.1, .1), L = h * rr(.8, 1.1);
      for (let i = 0; i < L; i++) {
        const t = i / L, px = x + Math.sin(a) * i, py = y - Math.cos(a) * i * .95 + t * t * h * .5 * Math.abs(a), s = Math.sin(t * 3) * h * .13 + .5;
        this.put(px, py, rmp, .3);
        if (i % 2) for (let j = 1; j <= s; j++) { this.put(px + j * .8, py + j * .6 - 1, rmp, .5 + t * .3); this.put(px - j * .8, py + j * .6 - 1, rmp, .66 + t * .3); }
      }
    }
  }
  flower(x, y, h, c, stem = RAMP.grass) {
    this.blade(x, y, h, stem, .3); y -= h; const [r, g, b] = c, l = [r + 40, g + 40, b + 40], d = [r * .7, g * .65, b * .8];
    this.rgb(x - 1, y, l); this.rgb(x + 1, y, d); this.rgb(x, y - 1, l); this.rgb(x, y + 1, d); this.rgb(x, y, [255, 240, 170]);
  }
  crystal(cx, base, h, w, lean, rmp) {
    for (let i = 0; i < h; i++) {
      const t = i / h, hw = t > .74 ? w * (1 - t) / .26 : w * (.8 + t * .27), c = cx + lean * i;
      for (let x = -hw; x <= hw; x++) { const u = x / w; this.put(c + x, base - i, rmp, (u < -.3 ? .74 : u < .28 ? .95 - t * .25 : .3) + (t > .74 ? .1 : 0) - (1 - t) * .22, .25); }
    }
  }
  mushroom(x, y, h, w, rmp) {
    for (let i = 0; i < h; i++) for (let k = -w * .2 - .5; k <= w * .2 + .5; k++) this.put(x + k, y - i, RAMP.shell, .85 - (k + 1) * .14 - i / h * .1, .2);
    const ch = w * .75;
    for (let i = 0; i <= ch; i++) { const hw = w * Math.sqrt(1 - (i / ch) ** 2 * .96); for (let k = -hw; k <= hw; k++) this.put(x + k, y - h - i + 1, rmp, i < 1 ? .1 : .5 - k / w * .3 + i / ch * .35, .25); }
    for (let k = 0; k < w / 1.6; k++) this.rgb(x + rr(-w * .6, w * .5), y - h - rr(1, ch * .75), [255, 250, 235]);
  }
}
Paint.climbs = [];
