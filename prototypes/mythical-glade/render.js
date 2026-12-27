'use strict';
// Draws a habitat: sky, distance, water, land, the depths, then lights, weather and signs.
{
  const { mk, css, mix, calm } = G,
    cv = G.$('view');
  let ctx = cv.getContext('2d'),
    glaze = mk(1, 1);
  // the view's pen again, when the style has changed
  const fresh = c => {
    const g = c.getContext('2d');
    for (const k of ['artPen', 'drawImage', 'fillRect']) delete g[k];
    g.setTransform(1, 0, 0, 1, 0, 0);
    return Style.pen(c);
  };
  let A = mk(1, 1),
    B = mk(1, 1),
    sky = mk(1, 1),
    skyKey = '';
  const halos = {},
    fogs = {};

  let QQ = 1; // painted pixels per art pixel
  function size() {
    QQ = Style.now.res;
    const dpr = Math.min(devicePixelRatio || 1, 4),
      h = innerHeight,
      w = Math.min(innerWidth, h * CONFIG.maxAspect),
      was = G.top - G.home;
    G.S = Math.max(1, Math.round((h * dpr) / CONFIG.artHeight));
    G.VW = Math.min(W, Math.ceil((w * dpr) / G.S));
    G.VH = Math.min(H, Math.ceil((h * dpr) / G.S));
    cv.width = G.VW * QQ;
    cv.height = G.VH * QQ;
    cv.q = QQ;
    ctx = fresh(cv);
    cv.style.width = (G.VW * G.S) / dpr + 'px';
    cv.style.height = (G.VH * G.S) / dpr + 'px';
    G.$('stage').style.width = w + 'px';
    A = Style.sheet(G.VW, G.VH);
    B = Style.sheet(G.VW, G.VH);
    sky = mk(G.VW, G.VH);
    glaze = mk(G.VW, G.VH);
    skyKey = '';
    G.home = clamp(Math.round(Math.max(HZ - G.VH * 0.4, 458 - (G.VH - (98 * dpr) / G.S))), 0, H - G.VH); // keeps every ground flower above the buttons
    G.top = clamp(G.home + was, CONFIG.highest, CONFIG.lowest - G.VH);
    G.cam = clamp(G.cam, 0, W - G.VW);
  }

  // ---- light ----
  function light(hour) {
    let i = 0;
    while (i < DAY.length - 2 && DAY[i + 1][0] <= hour) i++;
    const a = DAY[i],
      b = DAY[i + 1],
      t = clamp((hour - a[0]) / (b[0] - a[0])),
      m = k => mix(hex(a[k]), hex(b[k]), t);
    const noon = smooth(7, 10.5, hour) * (1 - smooth(15.5, 18, hour)),
      s = G.cur ? G.cur.sky : null;
    const g = {
      top: m(1),
      mid: m(2),
      hor: m(3),
      land: m(4),
      haze: m(5),
      fog: lerp(a[6], b[6], t),
      night: 1 - smooth(5.2, 7, hour) * (1 - smooth(18.2, 20, hour)),
      hour,
      noon,
    };
    if (G.cur && Finds.event(G.cur.id) === 'rain') {
      g.land = mix(g.land, [112, 132, 176], 0.28);
      g.hor = mix(g.hor, [150, 168, 196], 0.35);
    }
    if (s) {
      g.top = mix(g.top, hex(s.top), noon);
      g.mid = mix(g.mid, hex(s.mid), noon);
      g.hor = mix(g.hor, hex(s.hor), noon);
    }
    return g;
  }
  function flowerOpen(kind, hour, q) {
    if (Finds.event(G.cur.id) === 'bloom' || (q && Pairs.near(G.cur, q.x, q.y, 'bloom+calm'))) return 1;
    const c = CONFIG.dayFlowers,
      early = G.cur.id === 'mesa' && G.save.ruin.mesa ? 2.5 : 0;
    const d = off => smooth(c.open[0], c.open[1], hour) * (1 - smooth(c.close[0] - off, c.close[1] - off, hour));
    return FLOWERS[kind].by === 'day' ? d(0) : 1 - d(early);
  }

  function drawSky(L) {
    const key = [G.cur.id, L.hour.toFixed(2)].join();
    if (key === skyKey) return;
    skyKey = key;
    const x = sky.getContext('2d'),
      im = x.createImageData(G.VW, G.VH),
      hz = HZ - G.top + 10;
    for (let y = 0; y < G.VH; y++)
      for (let i = 0; i < G.VW; i++) {
        const q = Math.floor(clamp(y / hz) * 34 + BAYER[(y & 3) * 4 + (i & 3)] * 0.9) / 34,
          t = clamp(q);
        const c = t < 0.55 ? mix(L.top, L.mid, t / 0.55) : mix(L.mid, L.hor, (t - 0.55) / 0.45),
          k = (y * G.VW + i) * 4;
        im.data[k] = c[0];
        im.data[k + 1] = c[1];
        im.data[k + 2] = c[2];
        im.data[k + 3] = 255;
      }
    x.putImageData(im, 0, 0);
  }
  // A soft light in a few flat steps, so that it belongs with the pixels.
  function halo(c, x, y, r, col, a) {
    if (a <= 0.01 || x < -r || x > G.VW + r) return;
    r |= 0;
    const key = col + r;
    if (!halos[key]) {
      const h = mk(r * 2, r * 2),
        g = h.getContext('2d'),
        im = g.createImageData(r * 2, r * 2),
        k = hex(col);
      for (let j = 0; j < r * 2; j++)
        for (let i = 0; i < r * 2; i++) {
          const d = 1 - Math.hypot(i - r + 0.5, j - r + 0.5) / r,
            v = Style.now.smooth ? Math.max(0, d) ** 2 * 0.8 : d > 0 ? Math.floor(d * d * 7 + (BAYER[(j & 3) * 4 + (i & 3)] + 0.47) * 0.9) / 7 : 0,
            n = (j * r * 2 + i) * 4;
          im.data[n] = k[0];
          im.data[n + 1] = k[1];
          im.data[n + 2] = k[2];
          im.data[n + 3] = v * 200;
        }
      g.putImageData(im, 0, 0);
      halos[key] = h;
    }
    c.globalAlpha = Math.min(1, a * (Style.now.shine || 1));
    c.drawImage(halos[key], (x - r) | 0, (y - r) | 0);
    c.globalAlpha = 1;
  }
  function grade(c, col) {
    // multiply by the light of the hour, keeping what is see-through see-through
    if (Style.now.glaze) return; // painted light goes over the whole picture later
    const b = Style.pen(B),
      g = Style.pen(c);
    b.clearRect(0, 0, G.VW, G.VH);
    b.drawImage(c, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = css(col);
    g.fillRect(0, 0, G.VW, G.VH);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(B, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }

  // ---- clouds, stars and puffs of mist ----
  const clouds = [],
    stars = [];
  let soft;
  const puffs = [];
  function common() {
    clouds.length = stars.length = puffs.length = 0;
    for (const o of [halos, fogs]) for (const k in o) delete o[k];
    skyKey = '';
    reseed(900);
    for (let i = 0; i < 11; i++) {
      const w = 50 + (i % 3) * 26,
        p = new Paint(w * 2 + 20, 60),
        c = w + 10;
      for (let k = 0; k < 9; k++) {
        const u = rr(-1, 1);
        p.foliage(c + u * w * 0.75, 40 - (1 - u * u) * rr(4, 16), w * 0.3, 8, RAMP.cloud, { clump: 7, lift: 0.28, fill: 3 });
      }
      for (let y = 47; y < 60; y++) for (let x = 0; x < p.w; x++) p.clear(x, y);
      let c0 = null;
      clouds.push({ get c() { return c0 || (c0 = Style.picture(p, 'cloud')); }, w: p.w, x: rr(0, 700), y: i < 7 ? rr(86, 190) : rr(-60, 80), v: rr(1.2, 3), a: rr(0.55, 0.95) });
    }
    for (let i = 0; i < 420; i++) {
      const band = R() < 0.5,
        x = rr(0, W);
      stars.push([x, band ? 80 + x * 0.22 + rr(-26, 26) : rr(0, 360), R(), rr(1, 5)]);
    }
    const M = ramp('8ba3cc a9bddd c6d6eb dfeaf6 f4f9fd'); // puffs of mist: billows with a lit crown
    for (let k = 0; k < 4; k++) {
      const p = new Paint(104, 84);
      for (const [x, y, q] of [
        [34, 50, 1],
        [70, 52, 0.96],
        [52, 34 + k * 2, 1.1],
        [48 + k * 4, 58, 0.9],
      ])
        p.foliage(x, y, 24 * q, 15 * q, M, { clump: 13, fill: 2.6, lift: (k % 2) * 0.06 - 0.02 });
      puffs.push(Style.picture(p, 'mist'));
    }
    soft = mk(96, 72);
    const g = soft.getContext('2d'),
      im = g.createImageData(96, 72);
    for (let y = 0; y < 72; y++)
      for (let x = 0; x < 96; x++) {
        const d = 1 - Math.hypot((x - 48) / 48, (y - 36) / 36),
          i = (y * 96 + x) * 4,
          v = Style.now.smooth ? clamp(d * 1.5) * 0.7 : Math.floor(clamp(d * 1.7) * 5 + BAYER[(y & 3) * 4 + (x & 3)]) / 5;
        im.data[i] = 206;
        im.data[i + 1] = 220;
        im.data[i + 2] = 240;
        im.data[i + 3] = clamp(v) * 190;
      }
    g.putImageData(im, 0, 0);
  }
  // ---- drawing ----
  function draw() {
    const t = G.clock,
      L = light(G.viewHour()),
      N = L.night,
      own = !!Style.now.glaze,
      a = own ? ctx : Style.pen(A),
      h = G.cur;
    G.L = L;
    ctx.imageSmoothingEnabled = a.imageSmoothingEnabled = Style.now.smooth;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const P = CONFIG.parallax,
      fine = v => Math.round(v * QQ) / QQ,
      fx = fine(-G.cam * P.far),
      mx = fine(-G.cam * P.mid),
      gx = fine(-G.cam),
      T0 = fine(G.top),
      up = G.home - T0,
      oy = -T0 + LandEvents.shake(),
      by = fine(-G.home + up * P.height),
      sy = Math.round(-G.home + up * 0.06),
      below = Math.max(0, DEEP_TOP - T0 + 12);
    if (Style.now.sky) Style.now.sky(ctx, L, HZ - G.top + 10);
    else {
      drawSky(L);
      ctx.drawImage(sky, 0, 0);
    }
    if (N > 0.05)
      for (const [x, y, b, tw] of stars) {
        const sx = (x - G.cam * 0.06) | 0;
        if (sx > G.VW || sx < 0) continue;
        const k = N * (0.25 + b * 0.75) * (0.75 + 0.25 * Math.sin(t * tw + x));
        ctx.fillStyle = `rgba(${b > 0.7 ? '200,225,255' : '255,246,226'},${k})`;
        ctx.fillRect(sx, (y + sy) | 0, 1, 1);
        if (b > 0.965) {
          ctx.fillStyle = `rgba(255,255,255,${k * 0.5})`;
          ctx.fillRect(sx - 1, (y + sy) | 0, 3, 1);
          ctx.fillRect(sx, ((y + sy) | 0) - 1, 1, 3);
        }
      }
    // sun and moon
    const sunT = (L.hour - 5.6) / 13.8,
      moonT = ((L.hour + 24 - 18.8) % 24) / 11;
    let lx = G.VW / 2,
      lc = L.hor;
    const orb = (q, r, body, rim, glow, ga) => {
      const x = G.VW * (0.14 + 0.72 * q),
        y = HZ + sy - Math.sin(q * Math.PI) * Math.min(150, G.VH * 0.33) + 6;
      lx = x;
      ctx.globalCompositeOperation = 'lighter';
      halo(ctx, x, y, r * 6, glow, ga);
      ctx.globalCompositeOperation = 'source-over';
      if (Style.now.smooth) {
        ctx.fillStyle = rim;
        ctx.beginPath();
        ctx.arc(x, y, r + 0.6, 0, 7);
        ctx.fill();
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(x - 0.6, y - 0.6, r - 1, 0, 7);
        ctx.fill();
        return [x, y];
      }
      for (let j = -r; j <= r; j++) {
        const w = Math.sqrt(r * r - j * j + 1) | 0;
        ctx.fillStyle = rim;
        ctx.fillRect((x - w) | 0, (y + j) | 0, w * 2 + 1, 1);
        ctx.fillStyle = body;
        if (w > 1) ctx.fillRect(((x - w) | 0) + 1, (y + j) | 0, w * 2 - 2, 1);
      }
      return [x | 0, y | 0];
    };
    if (sunT > 0 && sunT < 1) orb(sunT, 9, '#fff8dc', '#ffe6a0', L.noon > 0.5 ? '#ffe9b8' : '#ff9d5c', 0.75);
    else if (moonT < 1) {
      const [x, y] = orb(moonT, 10, '#f3f1e2', '#cfd8ee', '#8fb0ff', 0.6);
      ctx.fillStyle = '#d3d6dc';
      for (const [i, j, w] of [
        [-4, -3, 4],
        [2, 2, 5],
        [-2, 5, 3],
        [3, -5, 2],
      ])
        ctx.fillRect(x + i, y + j, w, Math.max(1, w - 2));
    }
    if (h.id === 'alpine' && G.save.ruin.alpine && N > 0.2) {
      ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 3; b++)
        for (let x = 0; x < G.VW; x += 2) {
          const u = (x + G.cam * 0.1) / 60,
            y = 104 + b * 20 + Math.sin(u + t * 0.13 + b * 2) * 16 + Math.sin(u * 2.3 - t * 0.2) * 6 + sy + up * 0.1,
            l = 26 + noise(u * 5 + t * 0.4, b) * 46;
          const g = N * (0.1 + noise(u * 3 - t * 0.3, b + 5) * 0.3);
          for (let k = 0; k < 5; k++) {
            ctx.fillStyle = css(mix([70, 255, 180], [160, 90, 255], k / 4), g * (1 - k / 5.5));
            ctx.fillRect(x, (y - (l * (k + 1)) / 5) | 0, 2, l / 5 + 1);
          }
        }
      ctx.globalCompositeOperation = 'source-over';
    }
    // clouds, coloured by the sky
    if (!own) a.clearRect(0, 0, G.VW, G.VH);
    for (const c of clouds) {
      const x = ((((c.x + t * c.v - G.cam * 0.12) % 760) + 760) % 760) - 190;
      a.globalAlpha = c.a * (1 - N * 0.55);
      if (x < G.VW && x + c.w > -1) a.drawImage(c.c, x | 0, (c.y + by) | 0);
    }
    a.globalAlpha = 1;
    grade(A, mix(mix(L.hor, [255, 255, 255], 0.55), L.mid, N * 0.8));
    if (!own) ctx.drawImage(A, 0, 0);
    // far and middle distance
    if (!own) a.clearRect(0, 0, G.VW, G.VH);
    a.drawImage(h.far, fx, by);
    if (!own) {
      a.globalCompositeOperation = 'source-atop';
      a.fillStyle = css(L.haze, L.fog * 1.25);
      a.fillRect(0, 0, G.VW, G.VH);
      a.globalCompositeOperation = 'source-over';
    }
    a.drawImage(h.mid, mx, by);
    if (!own) a.globalCompositeOperation = 'source-atop';
    const hz = a.createLinearGradient(0, 120 + by, 0, 300 + by);
    hz.addColorStop(0, css(L.haze, 0));
    hz.addColorStop(1, css(L.haze, L.fog * 1.2));
    a.fillStyle = hz;
    if (!own) a.fillRect(0, 0, G.VW, G.VH);
    a.globalCompositeOperation = 'source-over';
    grade(A, L.land);
    if (!own) ctx.drawImage(A, 0, 0);
    if (h.id === 'forest' && N < 0.8 && !own) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const x = i * 74 - G.cam * 0.45 + 20,
          al = (1 - N) * (0.05 + 0.045 * Math.sin(t * 0.35 + i * 2));
        ctx.fillStyle = css(mix([255, 236, 170], L.hor, 0.4), al);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 20, 0);
        ctx.lineTo(x - 48, 330 + Math.max(oy, -G.home));
        ctx.lineTo(x - 92, 330 + Math.max(oy, -G.home));
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    water(L, t, lx, oy, gx, by);
    // land and everything on it
    if (!own) a.clearRect(0, 0, G.VW, G.VH);
    if (h.ground.need) h.ground.need(-oy - h.groundY, G.VH - oy - h.groundY);
    a.drawImage(h.ground, gx, oy + h.groundY);
    if (h.surf) surf(a, L, t, gx, oy);
    const crowd = gather(h);
    standAll(a, h.things, crowd, false, t, gx, oy, L);
    mist(a, h, false, t, gx, oy);
    grade(A, L.land);
    if (!own) ctx.drawImage(A, 0, 0);
    if (below < G.VH) {
      // the depths keep their own light
      const deepC = h.deepC;
      if (deepC.need) deepC.need(-oy - DEEP_TOP, G.VH - oy - DEEP_TOP);
      ctx.drawImage(deepC, gx, DEEP_TOP + oy);
      const g = ctx.createLinearGradient(0, below - 6, 0, below + 90);
      g.addColorStop(0, `rgba(12,16,52,${N * 0.6})`);
      g.addColorStop(1, 'rgba(12,16,52,0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, below + 6, G.VW, G.VH);
      ctx.clip();
      if (!own) ctx.fillRect(0, below + 6, G.VW, 90);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const x = h.gap + gx,
          w = 16 - i * 4,
          al = (0.2 - N * 0.15) * (0.8 + 0.2 * Math.sin(t * 0.4 + i));
        const s = ctx.createLinearGradient(0, 510 + oy, 0, 770 + oy);
        s.addColorStop(0, css(mix(L.hor, [255, 255, 255], 0.4), al));
        s.addColorStop(1, css(L.hor, 0));
        ctx.fillStyle = s;
        ctx.beginPath();
        ctx.moveTo(x - w, 508 + oy);
        ctx.lineTo(x + w, 508 + oy);
        ctx.lineTo(x + w * 3.6 + 20, 770 + oy);
        ctx.lineTo(x - w * 2.6 + 20, 770 + oy);
        ctx.fill();
      }
      if (h.wet)
        for (let y = 560; y < 800; y += 3)
          for (let x = 0; x < G.VW; x += 3) {
            const n = noise((x - gx) / 17 + t * 0.25, y / 9 - t * 0.2) + noise((x - gx) / 11 - t * 0.2, y / 7 + t * 0.15);
            if (Math.abs(n - 1) < 0.035) {
              ctx.fillStyle = 'rgba(150,240,235,.13)';
              ctx.fillRect(x, y + oy, 3, 1);
            }
          }
      ctx.globalCompositeOperation = 'source-over';
      const [px, py, rx, ry] = h.pool;
      for (let i = 0; i < 26; i++) {
        const a = hash(i, 1) * 6.28,
          q = Math.sqrt(hash(i, 2)) * 0.85,
          tw = Math.sin(t * (1 + hash(i, 4)) + i * 2);
        if (tw > 0) {
          ctx.fillStyle = `rgba(225,255,250,${tw * 0.6})`;
          ctx.fillRect((px + Math.cos(a) * rx * q + gx) | 0, (py + Math.sin(a) * ry * q + oy) | 0, (2 + hash(i, 3) * 6) | 0, 1);
        }
      }
      standAll(ctx, h.things, crowd, true, t, gx, oy, L);
      ctx.restore();
      mist(ctx, h, true, t, gx, oy);
    }
    if (own) Style.now.glaze(ctx, glaze, L, lights(h, crowd, gx, oy, N, t), below);
    wisps(t, gx, oy, N);
    glows(L, t, gx, oy, N, crowd);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, G.VW, Math.max(0, below));
    ctx.clip();
    weather(L, t, oy);
    ctx.restore();
    LandEvents.draw(ctx, h, t, gx, oy, halo);
    if (below < G.VH) drift(t, gx, oy);
    signs(h, crowd, t, gx, oy);
    finish(L, lx, by, below);
    rail(h);
  }
  // Where light is lifted out of the night, for styles that glaze: [x, y, reach, strength]
  function lights(h, crowd, gx, oy, N, t) {
    const o = [];
    for (const q of h.things) {
      const x = q.x + gx;
      if (x < -90 || x > G.VW + 90 || q.y + oy < -90 || q.y - q.h + oy > G.VH + 90) continue;
      const a = N * (1 - veiled(h, q.x, q.y - 8)) * (0.88 + 0.12 * Math.sin(t * 1.3 + q.ph));
      if (q.halo) o.push([x + q.halo[0], q.y + q.halo[1] + oy, q.halo[2] * 1.5, a]);
      else if (q.flower && FLOWERS[q.flower].by === 'night') o.push([x, q.y - FLOWERS[q.flower].h + oy, 30, a * (q.open || 0)]);
      else if (q.ruin && q.rise > 0) o.push([x, q.y - 60 + oy, 90, a * q.rise]);
    }
    for (const c of crowd) if (c.b && (!c.b.gone || c.b.under)) o.push([c.b.x + gx, c.b.y - 16 + oy, 34, N * 0.6]);
    if (G.held) o.push([G.held.x + gx, G.held.y + oy, 40, N * 0.8]);
    return o;
  }
  // What a restored ruin brought fades in when the player first sees it.
  function stand(a, q, t, gx, oy, L) {
    const k = World.shown(q);
    if (k <= 0) return;
    if (k >= 1) return standing(a, q, t, gx, oy, L);
    a.save();
    a.globalAlpha = k;
    if (q.part && q.part.grows) {
      // grows up out of the ground
      const up = smooth(0, 1, k);
      a.globalAlpha = Math.min(1, k * 3);
      a.translate(q.x + gx, q.y + oy);
      a.scale(0.6 + 0.4 * up, Math.max(0.05, up));
      a.translate(-q.x - gx, -q.y - oy);
    }
    standing(a, q, t, gx, oy, L);
    a.restore();
  }
  function standing(a, q, t, gx, oy, L) {
    if (q.y + oy < 0 || q.y - q.h + oy > G.VH) return;
    if (q.dressed !== Style.name) World.dressed(q, G.cur.id);
    q.shake *= 0.93;
    const x = Math.round(q.x - q.w / 2 + gx),
      y = q.y - q.h + oy;
    if (x > G.VW || x + q.w < 0) return;
    if (q.live) return q.live(a, q, t, gx, oy, L);
    if (q.flower) return flowerDraw(a, q, x, y, L);
    if (q.ruin) {
      if (q.rise < 1) a.drawImage(q.frames[0], x, y);
      if (q.rise > 0) {
        const c = Math.round(q.h * q.rise);
        a.drawImage(q.whole, 0, q.h - c, q.w, c, x, y + q.h - c, q.w, c);
      }
      return;
    }
    if (q.sway && Style.now.smooth) {
      const s = calm ? 0 : Math.sin(t * CONFIG.windSpeed + q.ph + q.x * 0.02) * 1.1 + Math.sin(t * 13) * q.shake * 2.4;
      return leaning(a, q.frames[0], x, y, q.h, s * q.sway);
    }
    let f = 0;
    if (q.sway) {
      const s = calm ? 0 : Math.sin(t * CONFIG.windSpeed + q.ph + q.x * 0.02) * 1.25 + Math.sin(t * 13) * q.shake * 2.4,
        k = clamp(Math.round(s), -2, 2);
      f = [1, 2, 0, 3, 4][k + 2];
    }
    a.drawImage(q.frames[f], x + (q.sway ? 0 : Math.round(Math.sin(t * 40) * q.shake)), y);
    if (q.fall)
      for (const [fx, f0, f1, fw] of [
        [q.fall.dx, q.fall.top, q.fall.bottom, q.fall.w],
        [q.fall.dx - 6, q.fall.bottom + 6, 352, q.fall.w + 5],
      ])
        for (let j = 0; j < f1 - f0; j++) {
          const Y = f0 + j + oy;
          if (Y < 0 || Y > G.VH) continue;
          const w = fw + j * 0.05;
          for (let k = -w; k < w; k++) {
            const v = noise(k * 0.7 + 50, (j - t * 85) / 11) + (Math.abs(k) > w - 2 ? 0.1 : 0) - 0.1;
            if (v > 0.3) {
              a.fillStyle = v > 0.62 ? '#ffffff' : v > 0.45 ? '#c4e4f6' : '#86b8e0';
              a.fillRect((fx + gx + k) | 0, Y, 1, 1);
            }
          }
        }
  }
  function finish(L, lx, by, below) {
    // warm wash from a low sun
    const low = smooth(5.4, 6.8, L.hour) * (1 - smooth(7.5, 9.5, L.hour)) + smooth(16, 18.4, L.hour) * (1 - smooth(19, 20.2, L.hour));
    if (low > 0.02 && below > 0) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(lx, HZ + by - 20, 5, lx, HZ + by, G.VH * 0.7);
      g.addColorStop(0, `rgba(255,140,70,${low * 0.24})`);
      g.addColorStop(1, 'rgba(255,120,80,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, G.VW, Math.min(G.VH, below));
      ctx.globalCompositeOperation = 'source-over';
    }
    if (G.veil > 0.01) {
      ctx.fillStyle = css(mix(L.haze, L.hor, 0.5), Math.min(1, G.veil * 1.1));
      ctx.fillRect(0, 0, G.VW, G.VH);
      ctx.globalAlpha = Math.min(1, G.veil * 1.3);
      for (let i = 0; i < 14; i++)
        ctx.drawImage(puffs[i % 4], ((i * 53) % (G.VW + 100)) - 80 + Math.sin(G.clock + i) * 8, ((i * 91) % (G.VH + 60)) - 60);
      ctx.globalAlpha = 1;
    }
  }
  function water(L, t, lx, oy, gx, by) {
    const h = G.cur,
      y0 = h.waterY[0] + (h.waterY[0] < 300 ? by : oy),
      y1 = Math.min(G.VH, h.waterY[1] + oy);
    if (y0 >= G.VH || y1 <= y0 || y1 < 0) return;
    if (Style.now.water) return Style.now.water(ctx, L, y0, y1, h, t);
    for (let y = y0; y < y1; y++) {
      const d = y - y0,
        src = y0 - 1 - d * 0.92;
      if (src < 0) break;
      const s = Math.sin(y * 0.85 + t * 1.7) * (1 + d / 34) + Math.sin(y * 0.31 - t) * (d / 40);
      ctx.drawImage(cv, 0, src | 0, G.VW, 1, Math.round(s) - 4, y, G.VW + 8, 1);
    }
    const g = ctx.createLinearGradient(0, y0, 0, y1),
      c1 = mix(
        hex(h.water).map((v, i) => (v * L.land[i]) / 255),
        L.mid,
        0.3,
      ),
      c2 = hex(h.water2).map((v, i) => (v * L.land[i]) / 255);
    g.addColorStop(0, css(c1, h.id === 'alpine' ? 0.4 : 0.28));
    g.addColorStop(0.45, css(c1, 0.6));
    g.addColorStop(1, css(c2, 0.86));
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, G.VW, y1 - y0);
    if (h.id !== 'forest' && h.id !== 'mesa') {
      ctx.fillStyle = css(mix(L.hor, [255, 255, 255], 0.3), 0.55);
      ctx.fillRect(0, y0, G.VW, 1);
    }
    const glowSea = h.id === 'coastal' && G.save.ruin.coastal ? L.night : 0;
    for (let i = 0; i < 230; i++) {
      const z = hash(i, 7),
        y = (y0 + 1 + z * z * (y1 - y0 - 2)) | 0,
        x = ((((hash(i, 3) * 640 + t * (2 + z * 5) - G.cam * (0.5 + z * 0.5)) % 640) + 640) % 640) - 40,
        tw = Math.sin(t * (1 + hash(i, 5) * 2) + i * 3);
      if (tw < 0.25 || x > G.VW) continue;
      const near = Math.exp(-Math.abs(x - lx) / 26),
        w = 2 + z * 7 + near * 3;
      ctx.fillStyle =
        glowSea > 0.1 && i % 2 ? `rgba(90,255,225,${tw * glowSea * 0.75})` : css(mix(L.hor, [255, 255, 255], 0.5), (tw - 0.2) * (0.22 + near * 0.7));
      ctx.fillRect(x | 0, y, w | 0, 1);
    }
  }
  function surf(a, L, t, gx, oy) {
    const sh = x => 352 + Math.sin(x / 62) * 12 + (noise(x / 26, 1) - 0.5) * 9,
      glow = G.save.ruin.coastal ? L.night : L.night * 0.35;
    for (let sx = 0; sx < G.VW; sx++) {
      const x = sx - gx,
        b = sh(x),
        r = (Math.sin(t * 0.55 + x * 0.012) * 0.5 + 0.5) * 11 + Math.sin(x * 0.11 + t * 0.8) * 1.6;
      const e = (b + r + oy) | 0;
      a.fillStyle = 'rgba(80,205,205,.5)';
      a.fillRect(sx, (b - 3 + oy) | 0, 1, e - ((b - 3 + oy) | 0));
      a.fillStyle = 'rgba(190,245,235,.55)';
      a.fillRect(sx, e - 3, 1, 3);
      a.fillStyle = glow > 0.3 ? '#a8fff0' : '#ffffff';
      if (noise(x / 3, t * 0.7) > 0.22) a.fillRect(sx, e, 1, 1 + (noise(x / 5, t) > 0.6));
      if (noise(x / 6, t * 0.3 + 4) > 0.55) a.fillRect(sx, (b - 9 + Math.sin(t * 0.8 + x * 0.03) * 4 + oy) | 0, 1, 1);
    }
  }
  // A picture that bends from its foot, without steps.
  function leaning(c, p, x, y, h, s) {
    c.save();
    c.transform(1, 0, -s / h, 1, x + s, y);
    c.drawImage(p, 0, 0);
    c.restore();
  }
  // How open a flower really is, whatever hour the view shows.
  const openNow = q => (q.deep ? 1 : flowerOpen(q.flower, G.hour(), q));
  const resting = q => (G.save.rest[q.key] || 0) > G.now();
  function flowerDraw(a, q, x, y, L) {
    let o = q.deep ? 1 : flowerOpen(q.flower, L.hour, q);
    if (resting(q)) o = Math.min(o, 0.45);
    q.open = o;
    if (q.spin > 0) {
      q.spin -= 1 / CONFIG.fps;
      o = clamp(o - Math.abs(Math.sin(q.spin * 9)) * 0.75);
    }
    const s = calm ? 0 : (Style.now.smooth ? v => v : Math.round)(Math.sin(G.clock * 1.1 + q.ph) * 0.8 + Math.sin(G.clock * 15) * q.shake * 3),
      f = q.frames[Math.round(o * 5)],
      hop = q.spin > 0 ? (Math.abs(Math.sin(q.spin * 9)) * 4) | 0 : 0;
    q.f = f;
    q.dx = s;
    q.hop = hop;
    if (Style.now.smooth) return leaning(a, f, x, y - hop, 40, s);
    a.drawImage(f, 0, 0, 34, 28, x + s, y - hop, 34, 28);
    a.drawImage(f, 0, 28, 34, 12, x, y + 28 - hop, 34, 12 + hop);
  }
  function glows(L, t, gx, oy, N, crowd) {
    const h = G.cur,
      str0 = N * CONFIG.nightLights * (h.id === 'forest' && G.save.ruin.forest ? 1.35 : 1);
    for (const q of h.things) {
      const cx = q.x + gx;
      if (cx < -110 - q.w / 2 || cx > G.VW + 110 + q.w / 2 || q.y + oy < -40 || q.y - q.h + oy > G.VH + 40) continue;
      const seen = World.shown(q);
      if (seen <= 0) continue;
      const hid = (1 - veiled(h, q.x, q.y - 8)) * seen,
        str = q.deep ? Math.max(0.8, str0) : str0,
        pulse = 0.82 + 0.18 * Math.sin(t * 1.3 + q.ph), // the picture exists: stand() came first, except for lights with no body
        x = Math.round(q.x - q.w / 2 + gx),
        y = q.y - q.h + oy;
      if (q.glowPx && hid > 0.1 && str > 0.02) {
        World.dressed(q, h.id);
        ctx.globalAlpha = clamp(str * pulse * hid + q.shake * 0.8);
        ctx.drawImage(q.glowC, x, y);
        ctx.globalAlpha = 1;
      }
      if (q.halo) {
        ctx.globalCompositeOperation = 'lighter';
        halo(ctx, cx + q.halo[0], q.y + q.halo[1] + oy, q.halo[2] * 1.7, q.halo[3], (str * 0.55 * pulse + q.shake * 0.5) * hid);
        ctx.globalCompositeOperation = 'source-over';
      }
      if (q.flower && hid > 0.1) {
        const F = FLOWERS[q.flower],
          g = F.by === 'night' ? str * q.open * pulse : 0;
        if (g > 0.05) {
          ctx.globalAlpha = clamp(g * 0.85 * hid);
          if (Style.now.smooth) leaning(ctx, q.f, x, y - q.hop, 40, q.dx);
          else ctx.drawImage(q.f, 0, 0, 34, 28, x + q.dx, y - q.hop, 34, 28);
          ctx.globalAlpha = 1;
        }
        const readyNow = q.open > 0.7 && !resting(q);
        ctx.globalCompositeOperation = 'lighter';
        halo(ctx, cx, q.y - F.h + oy, 24, F.spark, (g * 0.5 + (q.spin > 0 ? 0.7 : 0)) * hid);
        ctx.globalCompositeOperation = 'source-over';
        if (readyNow) {
          const k = (t * 0.7 + q.ph) % 2.4;
          if (k < 1) {
            ctx.fillStyle = css(hex(F.spark), Math.sin(k * 3.14));
            const px = (cx + Math.sin(q.ph * 5 + k * 3) * 7) | 0,
              py = (q.y - F.h - 6 - k * 10 + oy) | 0;
            ctx.fillRect(px - 1, py, 3, 1);
            ctx.fillRect(px, py - 1, 1, 3);
          }
        }
      }
      if (q.ruin && q.rise > 0) {
        if (q.rise < 1) q.rise = Math.min(1, q.rise + 0.012);
        ctx.globalAlpha = clamp((0.35 + N * 0.65) * pulse * q.rise);
        const c = Math.round(q.h * q.rise);
        ctx.drawImage(World.dressed(q, G.cur.id).wholeGlow, 0, q.h - c, q.w, c, x, y + q.h - c, q.w, c);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
        halo(
          ctx,
          cx,
          q.y - 60 + oy,
          76,
          { forest: '#ffc873', coastal: '#6ff2d8', alpine: '#8fd0ff', mesa: '#7fe6e0' }[h.id],
          (0.12 + N * 0.4) * pulse * q.rise,
        );
        ctx.globalCompositeOperation = 'source-over';
      }
      if (q.ruin && hid < 0.5) {
        ctx.globalCompositeOperation = 'lighter';
        halo(ctx, cx, q.y - 50 + oy, 44, '#ffe2a0', 0.1 + 0.09 * Math.sin(t * 1.6));
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    Pairs.draw(ctx, h, t, gx, oy, halo);
    for (const c of crowd) c.glow(ctx, gx, oy, c.deep ? Math.max(0.7, str0) : N);
    // fireflies
    const ff = clamp(N * 1.2 - 0.1 + (h.id === 'forest' && G.save.ruin.forest ? 0.85 : 0));
    if (ff > 0.05)
      for (let i = 0; i < CONFIG.fireflies; i++) {
        const x = hash(i, 1) * W + Math.sin(t * 0.3 + i * 2) * 24 + Math.sin(t * 0.83 + i) * 9 + gx,
          y = (i % 2 ? 262 + hash(i, 2) * 180 : -280 + hash(i, 2) * 560) + Math.sin(t * 0.47 + i * 3) * 15 + oy,
          b = Math.pow(Math.max(0, Math.sin(t * (0.7 + hash(i, 3)) + i * 5)), 1.5) * ff;
        if (b < 0.05 || x < -9 || x > G.VW + 9) continue;
        ctx.globalCompositeOperation = 'lighter';
        halo(ctx, x, y, 9, h.firefly, b * 0.8);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = css(mix(hex(h.firefly), [255, 255, 255], 0.5), b);
        ctx.fillRect(x | 0, y | 0, 1, 1);
      }
    for (let i = G.parts.length; i--;) {
      const p = G.parts[i];
      p.t += 1 / CONFIG.fps;
      if (p.t > p.life) {
        G.parts.splice(i, 1);
        if (p.done) p.done();
        continue;
      }
      if (p.to) {
        const k = smooth(0, 1, p.t / p.life);
        p.x = lerp(p.x0, p.to[0] - gx, k) + Math.sin(k * 6) * 7;
        p.y = lerp(p.y0, p.to[1] - oy, k * k);
      } else {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.g;
        p.vx *= 0.98;
      }
      const al = p.to ? 1 : 1 - p.t / p.life;
      if (p.glow) {
        ctx.globalCompositeOperation = 'lighter';
        halo(ctx, p.x + gx, p.y + oy, 8, p.c, al * 0.7);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.fillStyle = css(hex(p.c), al);
      ctx.fillRect((p.x + gx) | 0, (p.y + oy) | 0, p.s, p.s);
    }
  }
  // Little lights that follow the paths between levels.
  function wisps(t, gx, oy, N) {
    const h = G.cur,
      dt = 1 / CONFIG.fps;
    for (const w of h.wisps) {
      if (!w.at) w.at = G.any(Object.keys(h.nodes));
      if (!w.to) {
        const ways = h.paths.filter(l => l.kind !== 'burrow' && (l.from === w.at || l.to === w.at));
        if (!ways.length) {
          w.at = null;
          continue;
        }
        const l = ways.length > 1 ? ways.filter(l => l !== w.link)[(Math.random() * (ways.length - (w.link ? 1 : 0))) | 0] : ways[0];
        w.link = l;
        w.to = l.from === w.at ? l.to : l.from;
        w.k = 0;
      }
      const l = w.link;
      w.k = Math.min(1, w.k + (dt * CONFIG.wispSpeed) / l.len);
      const s = l.len * (l.from === w.at ? w.k : 1 - w.k);
      let i = 1;
      while (i < l.at.length - 1 && l.at[i] < s) i++;
      const a = l.pts[i - 1],
        b = l.pts[i],
        u = (s - l.at[i - 1]) / Math.max(1, l.at[i] - l.at[i - 1]),
        x = lerp(a[0], b[0], u),
        y = lerp(a[1], b[1], u) - 9 - Math.abs(Math.sin(t * 3)) * 3;
      w.x = x;
      w.y = y;
      w.trail.unshift([x, y]);
      w.trail.length = Math.min(w.trail.length, 22);
      if (w.k >= 1) {
        w.at = w.to;
        w.to = null;
      }
      if (World.mistAt(h, x, y)) continue;
      ctx.globalCompositeOperation = 'lighter';
      halo(ctx, x + gx, y + oy, 15, '#fff0b0', 0.5 + N * 0.3);
      w.trail.forEach(([i, j], n) => {
        if (n % 3 === 0) {
          ctx.fillStyle = `rgba(255,236,160,${0.55 * (1 - n / 22)})`;
          ctx.fillRect((i + gx) | 0, (j + oy + Math.sin(n + t * 4)) | 0, 1, 1);
        }
      });
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fffbe4';
      ctx.fillRect(((x + gx) | 0) - 1, ((y + oy) | 0) - 1, 3, 3);
      ctx.fillStyle = '#ffdf7e';
      ctx.fillRect(((x + gx) | 0) - 2, (y + oy) | 0, 1, 1);
      ctx.fillRect(((x + gx) | 0) + 2, (y + oy) | 0, 1, 1);
      ctx.fillRect((x + gx) | 0, ((y + oy) | 0) - 2, 1, 1);
      ctx.fillRect((x + gx) | 0, ((y + oy) | 0) + 2, 1, 1);
    }
  }
  // Spores, bubbles and dust in the depths.
  function drift(t, gx, oy) {
    const h = G.cur,
      c = hex(h.firefly);
    for (let i = 0; i < 46; i++) {
      const x = hash(i, 11) * W + Math.sin(t * 0.5 + i) * 8 + gx,
        y = 575 + ((((hash(i, 12) * 215 - t * (h.wet ? 14 : 4) * (0.5 + hash(i, 13))) % 215) + 215) % 215) + oy;
      if (x < 0 || x > G.VW || y > G.VH) continue;
      const al = 0.25 + 0.45 * Math.max(0, Math.sin(t * 0.9 + i * 2));
      ctx.fillStyle = css(h.wet ? [215, 250, 255] : c, al);
      if (h.wet && i % 3 === 0) {
        ctx.fillRect((x + 1) | 0, y | 0, 2, 1);
        ctx.fillRect((x + 1) | 0, (y + 3) | 0, 2, 1);
        ctx.fillRect(x | 0, (y + 1) | 0, 1, 2);
        ctx.fillRect((x + 3) | 0, (y + 1) | 0, 1, 2);
      } else ctx.fillRect(x | 0, y | 0, 1, 1);
    }
  }
  function weather(L, t, oy) {
    const h = G.cur;
    if (calm) return;
    const wet = Finds.event(h.id) === 'rain',
      starry = Finds.event(h.id) === 'stars';
    if (h.snow)
      for (let i = 0; i < (wet ? 240 : 90); i++) {
        const z = 0.4 + hash(i, 1) * 0.9,
          x = ((((hash(i, 2) * 300 + Math.sin(t * 0.6 + i) * 9 + t * 5 * z - G.cam * z) % 300) + 300) % 300) - 20,
          y = (hash(i, 3) * 460 + t * 16 * z) % 460;
        ctx.fillStyle = css(mix([255, 255, 255], L.land, 0.35), 0.35 + z * 0.45);
        ctx.fillRect(x | 0, y | 0, z > 1.1 ? 2 : 1, z > 1.1 ? 2 : 1);
      }
    else if (h.id !== 'coastal')
      for (let i = 0; i < 18; i++) {
        const z = 0.6 + hash(i, 1) * 0.8,
          x = ((((hash(i, 2) * 320 + t * (h.dust ? 9 : -6) * z + Math.sin(t + i * 2) * 12 - G.cam * z) % 320) + 320) % 320) - 30,
          y = (hash(i, 3) * 440 + t * (h.dust ? -3 : 11) * z + 4400) % 440;
        ctx.fillStyle = css(mix(hex(h.leaf), L.land, 0.4), h.dust ? 0.4 : 0.75 * (1 - L.night * 0.5));
        ctx.fillRect(x | 0, y | 0, h.dust ? 1 : 2, 1);
      }
    if (!h.snow && (wet || (h.id === 'mesa' && G.save.ruin.mesa))) {
      const k = wet
        ? 1
        : Math.max(smooth(4.6, 5.6, L.hour) * (1 - smooth(7.4, 8.4, L.hour)), smooth(17.4, 18.4, L.hour) * (1 - smooth(20, 21, L.hour)));
      if (k > 0.02) {
        ctx.fillStyle = `rgba(200,232,255,${k * 0.5})`;
        for (let i = 0; i < 120; i++) {
          const y = (hash(i, 3) * 470 + t * 330) % 470,
            x = (hash(i, 2) * 330 - y * 0.12 + 330) % 330;
          ctx.fillRect(x | 0, y | 0, 1, 7);
        }
      }
    }
    if (L.night > 0.7 || starry) {
      const T = starry ? 2.2 : 17,
        k = t % T;
      if (k < 0.8) {
        const s = Math.floor(t / T),
          x = hash(s, 1) * G.VW + k * 120,
          y = 14 + hash(s, 2) * 60 + k * 46;
        for (let i = 0; i < 16; i++) {
          ctx.fillStyle = `rgba(255,255,255,${(1 - i / 16) * Math.sin((k / 0.8) * 3.14)})`;
          ctx.fillRect((x - i * 2) | 0, (y - i * 0.77) | 0, 2, 1);
        }
      }
    }
  }
  // ---- mist over the regions ----
  // Two sheets of cloud for one region, painted once.
  function fogLayers(h, r, deep) {
    const key = h.id + r.id + deep;
    if (fogs[key]) return fogs[key];
    const m = 60,
      x0 = Math.max(-30, r.x0),
      x1 = Math.min(W + 30, r.x1),
      w = x1 - x0 + m * 2,
      hh = r.y1 - r.y0 + m * 2,
      set = [];
    for (let k = 0; k < 2; k++) {
      const c = Style.sheet(w, hh, Math.min(Style.now.res, 1.5)),
        g = Style.pen(c);
      for (let y = m + 6 + k * 14, n = k; y < hh - m + 12; y += 27, n++)
        for (let x = m - 4 + (n % 2) * 24; x < w - m + 24; x += 48) {
          const j = hash(x + k * 7, y + r.i * 13),
            q = hash(y + k, x + 3);
          g.drawImage(puffs[((j * 97) | 0) % puffs.length], (x - 52 + (j - 0.5) * 22) | 0, (y - 42 + (q - 0.5) * 18) | 0);
        }
      g.globalCompositeOperation = 'source-atop';
      for (let y = m + 34; y < hh - m - 20; y += 30)
        for (let x = m + 38; x < w - m - 20; x += 44) {
          const j = hash(x, y + r.i + k);
          g.drawImage(soft, (x - 48 + j * 20) | 0, (y - 36 + j * 12) | 0);
        } // calmer toward the middle
      if (deep) {
        g.fillStyle = 'rgba(28,30,72,.5)';
        g.fillRect(0, 0, w, hh);
      }
      set.push(c);
    }
    return (fogs[key] = { set, x: x0 - m, y: r.y0 - m, w, h: hh });
  }
  function mist(c, h, deep, t, gx, oy) {
    if (h.mistGone >= 1) return;
    const line = DEEP_TOP + 12;
    for (const r of h.regions) {
      if (r.gone >= 1 || (deep ? r.y1 <= line : r.y0 >= line - 10)) continue;
      const f = fogLayers(h, r, deep),
        g = r.gone,
        x = f.x + gx,
        y = f.y + oy;
      if (x > G.VW || x + f.w < 0 || y > G.VH || y + f.h < 0) continue;
      const s = calm ? 0 : t;
      f.set.forEach((p, k) => {
        const way = k ? 1 : -1;
        c.globalAlpha = clamp((1 - g) * CONFIG.mistVeil[k] * (Style.now.veil || 1));
        c.drawImage(
          p,
          Math.round(x + Math.sin(s * 0.2 + r.i * 2 + k * 2) * 6 + way * g * 46),
          Math.round(y + Math.cos(s * 0.16 + r.i + k) * 4 - g * 34),
        );
      });
      c.globalAlpha = 1;
      tease(c, h, r, deep, t, gx, oy);
    }
  }
  // A hint of what waits inside: a slow glow and a faint shape.
  function tease(c, h, r, deep, t, gx, oy) {
    const kind = Finds.teaser(r),
      it = kind && h.finds.find(q => q.r === r && q.kind === kind);
    if (!it || World.isDeep(it.y) !== deep) return;
    const u = 0.5 + 0.5 * Math.sin(t * 1.5 + r.i),
      X = it.x + gx,
      Y = it.y + oy,
      left = 1 - r.gone,
      p = kind === 'egg' ? Sprites.egg(it.what) : Sprites.item(kind === 'burrow' ? 'relic' : kind);
    c.globalCompositeOperation = 'lighter';
    halo(c, X, Y - 8, (26 + u * 4) | 0, kind === 'egg' ? '#ffb066' : '#ffe2a0', (0.6 + u * 0.4) * left);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = (0.5 + u * 0.35) * left;
    c.drawImage(p, Math.round(X - Style.w(p) / 2), Math.round(Y - Style.h(p)));
    c.globalAlpha = 1;
  }
  // 1 where mist hides a place, 0 where it is clear, between while it lifts.
  function veiled(h, x, y) {
    if (h.mistGone >= 1) return 0;
    let v = 0;
    for (const r of h.regions)
      if (World.inside(r, x, y)) {
        if (r.gone >= 1) return 0;
        v = Math.max(v, 1 - r.gone);
      }
    return v;
  }

  let nap = null; // a small sheet for whoever sleeps in a nest
  // ---- creatures, eggs and finds, in among the flowers and stones ----
  const depths = new WeakMap();
  const zOf = (h, o) => {
    const k = o.x + ',' + o.y;
    let d = depths.get(o);
    if (!d || d.k !== k) depths.set(o, (d = { k, z: World.standZ(h, o.x, o.y) }));
    return d.z;
  };
  const shine = (c, x, y, r, col, a) => {
    c.globalCompositeOperation = 'lighter';
    halo(c, x, y, r, col, a);
    c.globalCompositeOperation = 'source-over';
  };
  function gather(h) {
    const l = [],
      held = G.held,
      seen = y => y + 60 > G.top && y - 60 < G.top + G.VH;
    let painted = G.clock < CONFIG.firstPaint; // nobody is painted for the very first pictures, and then one at a time
    const waits = b => {
      if (b.drawn || Sprites.has(b.d.sp, Critters.stageOf(b.d), b.pose)) return !(b.drawn = true);
      if (painted) return true;
      painted = b.drawn = true;
      return false;
    };
    const beds = new Map(h.beds.filter(q => seen(q.y) && !World.mistAt(h, q.x, q.y)).map(q => [q, null]));
    for (const b of Critters.herd(h.id)) if (b.inBed && beds.has(b.inBed) && (!held || held.beast !== b) && !waits(b)) beds.set(b.inBed, b);
    // a nest: its back, whoever sleeps in it, its near rim
    for (const [q, b] of beds) {
      const n = Sprites.bed(q.for),
        half = (c, p, gx, oy) => c.drawImage(p, Math.round(q.x - n.w / 2) + gx, Math.round(q.y - n.foot) + oy),
        // The light of a cave lies behind the sleeper, not on it: the sleeper and the near rim once more, in the light of the hour.
        asleep = (c, gx, oy) => {
          const X = Math.round(q.x) - 48,
            Y = Math.round(q.y) - 76;
          if (!nap || nap.res !== Style.now.res) (nap = Style.sheet(96, 96)).res = Style.now.res;
          const g = Style.pen(nap);
          g.globalCompositeOperation = 'source-over';
          g.clearRect(0, 0, 96, 96);
          Critters.draw(g, b, -X, -Y);
          half(g, n.front, -X, -Y);
          g.fillStyle = css(G.L.land);
          g.globalCompositeOperation = 'multiply';
          g.fillRect(0, 0, 96, 96);
          if (!nap.cut) nap.cut = Style.sheet(96, 96);
          const m = Style.pen(nap.cut);
          m.clearRect(0, 0, 96, 96);
          Critters.draw(m, b, -X, -Y);
          half(m, n.front, -X, -Y);
          g.globalCompositeOperation = 'destination-in';
          g.drawImage(nap.cut, 0, 0);
          c.drawImage(nap, X + gx, Y + oy);
        };
      l.push({
        b,
        z: zOf(h, q) + 0.15,
        deep: World.isDeep(q.y),
        draw: (c, gx, oy) => {
          half(c, n.back, gx, oy);
          if (b) Critters.draw(c, b, gx, oy);
          half(c, n.front, gx, oy);
        },
        glow: (c, gx, oy, n) => {
          if (!b) return;
          if (!World.isDeep(q.y) && n > 0.05) asleep(c, gx, oy);
          c.save(); // its light stays behind the rim
          c.beginPath();
          c.rect(0, 0, c.canvas.width, q.y - 3 + oy);
          c.clip();
          Critters.glow(c, b, gx, oy, n);
          c.restore();
        },
      });
    }
    for (const b of Critters.herd(h.id))
      if ((!held || held.beast !== b) && !(b.inBed && beds.has(b.inBed)) && seen(b.y) && !waits(b))
        l.push({
          b,
          z: b.z + 0.3,
          deep: World.isDeep(b.y),
          draw: (c, gx, oy) => Critters.draw(c, b, gx, oy),
          glow: (c, gx, oy, n) => {
            Critters.glow(c, b, gx, oy, n);
            if (b.gone && b.under) shine(c, b.x + gx, b.y - 4 + oy, 30, '#f0a0ff', 0.55 + 0.15 * Math.sin(G.clock * 5));
            if (b.beam) shine(c, b.x + gx, b.y - 14 + oy, 70, '#ffdc8a', b.beam * 0.8);
          },
        });
    for (const e of Eggs.here(h.id))
      if ((!held || held.egg !== e) && seen(e.y))
        l.push({
          z: zOf(h, e) + 0.2,
          deep: World.isDeep(e.y),
          draw: (c, gx, oy) => Eggs.draw(c, e, gx, oy),
          glow: (c, gx, oy) =>
            shine(
              c,
              e.x + gx,
              e.y - 10 + oy,
              24,
              '#ffc27a',
              (Eggs.isReady(e) ? 0.7 : lerp(0.05, 0.42, clamp(1 - Math.abs(e.warm - SPECIES[e.sp].egg.warm) / 0.3))) + 0.1 * Math.sin(G.clock * 2),
            ),
        });
    const F = G.save.forage[h.id];
    for (const f of Finds.shown(h).concat(F ? F.list : [], h.drops || [], Finds.totemsOf(h.id)))
      if ((!held || held.totem !== f) && seen(f.y))
        l.push({
          z: zOf(h, f) + 0.1,
          deep: World.isDeep(f.y),
          draw: (c, gx, oy) => Finds.draw(c, f, gx, oy),
          glow: (c, gx, oy) => Finds.glow(c, f, gx, oy, halo),
        });
    for (const q of Mysteries.seen(h))
      if (seen(q.y))
        l.push({
          z: q.z ?? zOf(h, q) + 0.05,
          deep: World.isDeep(q.y),
          draw: (c, gx, oy) => Mysteries.draw(c, q, gx, oy),
          glow: (c, gx, oy) => Mysteries.glow(c, q, gx, oy),
        });
    return l.sort((p, q) => p.z - q.z);
  }
  function standAll(c, things, crowd, deep, t, gx, oy, L) {
    const mine = crowd.filter(q => q.deep === deep);
    let i = 0;
    for (const q of things) {
      if (!!q.deep !== deep) continue;
      const z = q.z ?? q.y;
      while (i < mine.length && mine[i].z <= z) mine[i++].draw(c, gx, oy);
      stand(c, q, t, gx, oy, L);
    }
    while (i < mine.length) mine[i++].draw(c, gx, oy);
  }
  // Thought bubbles, and whatever is in your hand. Drawn last so that nothing hides them.
  function signs(h, crowd, t, gx, oy) {
    for (const { b } of crowd) {
      const m = b && (b.moment || b.bubble);
      if (m) thought(Math.round(b.x + gx), Math.round(Critters.headOf(b) - 1 + oy + (b.moment ? Math.sin(t * 4) * 1.5 : 0)), m.icon, !!b.moment);
    }
    const q = G.held;
    if (!q) return;
    const X = Math.round(q.x + gx),
      Y = Math.round(q.y + oy);
    if (q.to) {
      const x = Math.round(q.to.x + gx),
        y = Math.round(q.to.y + oy);
      // a soft pool of light where it will land, and a few dots that lead down to it
      for (const [w, a] of [[17, 0.16], [12, 0.24], [7, 0.3]]) {
        ctx.fillStyle = `rgba(255,240,180,${a})`;
        ctx.beginPath();
        ctx.ellipse(x + 0.5, y + 0.5, w + Math.sin(t * 4), w / 3, 0, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(255,246,205,${0.65 + 0.3 * Math.sin(t * 6)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x + 0.5, y + 0.5, 12, 4, 0, 0, 7);
      ctx.stroke();
      const dx = x - X,
        dy = y - Y - 10,
        long = Math.hypot(dx, dy);
      ctx.fillStyle = 'rgba(255,246,205,.75)';
      for (let s = 12 + ((t * 10) % 9); s < long - 6; s += 9) ctx.fillRect(Math.round(X + (dx * s) / long), Math.round(Y + 10 + (dy * s) / long), 2, 2);
    }
    if (q.beast) Critters.draw(ctx, { ...q.beast, x: q.x, y: q.y + 8, hop: 4, tilt: 0, pose: Critters.heldPose(), gone: 0 }, gx, oy);
    else {
      const p = q.egg ? Sprites.egg(q.egg.sp) : q.totem ? Sprites.mark('totem', q.totem.id) : Sprites.item(q.item);
      ctx.drawImage(p, X - (Style.w(p) >> 1), Y - (Style.h(p) >> 1));
    }
  }
  // The pictures in bubbles get a dark rim, so that pale ones can be read on the pale ground.
  const rims = new Map();
  function rimmed(icon) {
    const key = Style.name + icon;
    if (rims.has(key)) return rims.get(key);
    const p = Sprites.item(icon),
      k = p.width / Style.w(p),
      dark = G.mk(p.width, p.height),
      o = G.mk(p.width, p.height),
      d = dark.getContext('2d');
    d.drawImage(p, 0, 0);
    d.globalCompositeOperation = 'source-in';
    d.fillStyle = '#5a3a1c';
    d.fillRect(0, 0, p.width, p.height);
    const c = o.getContext('2d');
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(dark, x * k, y * k);
    c.drawImage(p, 0, 0);
    if (icon === 'light') {
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = '#e8a040';
      c.fillRect(0, 0, p.width, p.height);
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(p, 0, 0);
      c.globalCompositeOperation = 'destination-over';
      for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(dark, x * k, y * k);
    }
    rims.set(key, o);
    return o;
  }
  // Signs drawn as bold shapes, because the painted ones are too soft to read this small.
  const SIGN_INK = { light: '#e59a2c', sleep: '#7f86c8', rain: '#4f9ac4', high: '#7db35c', ground: '#c8944e', deep: '#8a70b8' },
    arrow = (c, x, y, d) => {
      for (const [i, j] of [[0, -7], [6, 0], [2.5, 0], [2.5, 6], [-2.5, 6], [-2.5, 0], [-6, 0]]) c.lineTo(x + i, y + j * d);
      c.closePath();
    },
    SIGNS = {
      light: (c, x, y) => {
        for (let i = 0; i < 8; i++) c.lineTo(x + Math.cos((i * Math.PI) / 4) * (i % 2 ? 2.4 : 7), y + Math.sin((i * Math.PI) / 4) * (i % 2 ? 2.4 : 7));
        c.closePath();
      },
      sleep: (c, x, y) => {
        c.arc(x, y, 6.5, 0.2, 4.5);
        c.quadraticCurveTo(x + 0.5, y + 2.5, x + 6.4, y + 1.3);
        c.closePath();
      },
      rain: (c, x, y) => {
        for (const [i, j] of [[-4, -2], [3.5, -3], [0.5, 4]]) {
          c.moveTo(x + i, y + j - 4);
          c.quadraticCurveTo(x + i + 4, y + j + 3, x + i, y + j + 3);
          c.quadraticCurveTo(x + i - 4, y + j + 3, x + i, y + j - 4);
        }
      },
      high: (c, x, y) => arrow(c, x, y, 1),
      deep: (c, x, y) => arrow(c, x, y, -1),
      ground: (c, x, y) => {
        c.moveTo(x - 7, y + 4);
        c.quadraticCurveTo(x - 2, y - 7, x + 7, y + 4);
        c.closePath();
      },
    };
  function thought(x, y, icon, gold) {
    const w = 22,
      h = 20,
      X = clamp(x - 11, 1, G.VW - w - 1),
      Y = y - h - 3;
    if (Style.now.smooth) {
      ctx.beginPath();
      ctx.roundRect(X + 0.5, Y + 0.5, w - 1, h - 1, 8);
      ctx.moveTo(x - 3, y - 4);
      ctx.lineTo(x, y - 0.5);
      ctx.lineTo(x + 3, y - 4);
      ctx.fillStyle = gold ? '#fff3cf' : '#fdfaf0';
      ctx.fill();
      ctx.strokeStyle = gold ? 'rgba(200,135,40,.8)' : 'rgba(70,110,115,.6)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      if (SIGNS[icon]) {
        ctx.beginPath();
        SIGNS[icon](ctx, X + 11, Y + 10);
        ctx.fillStyle = SIGN_INK[icon];
        ctx.fill();
        ctx.strokeStyle = '#4a3420';
        ctx.lineWidth = 1.1;
        return void ctx.stroke();
      }
      return void ctx.drawImage(rimmed(icon), X + 3, Y + 2, 16, 16);
    }
    ctx.fillStyle = gold ? '#e0a23c' : '#4d7a78';
    ctx.fillRect(X + 2, Y, w - 4, h);
    ctx.fillRect(X, Y + 2, w, h - 4);
    ctx.fillRect(x - 3, y - 4, 6, 3);
    ctx.fillRect(x - 2, y - 1, 4, 2);
    ctx.fillStyle = gold ? '#fff3cf' : '#fdf6e3';
    ctx.fillRect(X + 2, Y + 1, w - 4, h - 2);
    ctx.fillRect(X + 1, Y + 2, w - 2, h - 4);
    ctx.fillRect(x - 2, y - 5, 4, 3);
    ctx.fillRect(x - 1, y - 2, 2, 2);
    ctx.drawImage(rimmed(icon), X + 3, Y + 2, 16, 16);
  }
  // A thin mark at the edge while you move up or down: where you are, and where your creatures are. It takes no touches.
  let railFor = 0,
    railTop = null;
  function rail(h) {
    if (railTop !== null && Math.abs(railTop - G.top) > 0.6) railFor = 1.6;
    railTop = G.top;
    if (railFor <= 0) return;
    railFor -= 1 / CONFIG.fps;
    const a = CONFIG.highest,
      tall = G.VH * 0.42,
      k = tall / (CONFIG.lowest - a),
      y0 = (G.VH * 0.28) | 0,
      x = G.VW - 5,
      al = Math.min(1, railFor * 1.6);
    ctx.globalAlpha = al * 0.55;
    ctx.fillStyle = '#143036';
    ctx.fillRect(x - 1, y0, 4, tall | 0);
    ctx.globalAlpha = al;
    ctx.fillStyle = '#ffdc83';
    ctx.fillRect(x, (y0 + (G.top - a) * k) | 0, 2, (G.VH * k) | 0);
    for (const b of Critters.herd(h.id))
      if (!b.wild) {
        ctx.fillStyle = b.sp.tint;
        ctx.fillRect(x - 3, (y0 + (b.y - a) * k) | 0, 3, 3);
      }
    ctx.globalAlpha = 1;
  }
  window.Render = { draw, size, common, light, flowerOpen, openNow, resting, layers: () => ({ A, B }) };
}
