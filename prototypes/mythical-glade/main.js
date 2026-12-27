// Runs the glade: light, weather, touch, mist and ruins.
{
const $ = id => document.getElementById(id), cv = $('view'), ctx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

let save = { light: 0, mist: {}, ruin: {}, rest: {}, sound: false };
try { save = { ...save, ...JSON.parse(localStorage.getItem('mythical-glade') || '{}') }; } catch (e) {}
const keep = () => { try { localStorage.setItem('mythical-glade', JSON.stringify(save)); } catch (e) {} };

let VW = 200, VH = 420, S = 2, top = 70, home = 70, cam = 60, vel = 0, velY = 0, goalY = null, clock = 0, cur = null, hourSet = null, veil = 1, veilTo = 0, next = null;
let A = mk(1, 1), B = mk(1, 1), sky = mk(1, 1), skyKey = '', hinted = save.light > 0 || Object.keys(save.mist).length > 0;
const ready = {}, parts = [], halos = {};

function size() {
  const dpr = Math.min(devicePixelRatio || 1, 4), h = innerHeight, w = Math.min(innerWidth, h * CONFIG.maxAspect);
  S = Math.max(1, Math.round(h * dpr / CONFIG.artHeight)); VW = Math.min(W, Math.ceil(w * dpr / S)); VH = Math.min(H, Math.ceil(h * dpr / S));
  cv.width = VW; cv.height = VH; cv.style.width = VW * S / dpr + 'px'; cv.style.height = VH * S / dpr + 'px';
  $('stage').style.width = w + 'px';
  A = mk(VW, VH); B = mk(VW, VH); sky = mk(VW, VH); skyKey = '';
  const was = top - home; home = clamp(Math.round(Math.max(HZ - VH * .4, 458 - (VH - 98 * dpr / S))), 0, H - VH); // keeps every ground flower above the buttons
  top = clamp(home + was, CONFIG.highest, CONFIG.lowest - VH); cam = clamp(cam, 0, W - VW);
}

// ---- light ----
const nowHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
function light(hour) {
  let i = 0; while (i < DAY.length - 2 && DAY[i + 1][0] <= hour) i++;
  const a = DAY[i], b = DAY[i + 1], t = clamp((hour - a[0]) / (b[0] - a[0])), m = k => mix(hex(a[k]), hex(b[k]), t);
  const noon = smooth(7, 10.5, hour) * (1 - smooth(15.5, 18, hour)), s = cur ? cur.sky : null;
  const g = { top: m(1), mid: m(2), hor: m(3), land: m(4), haze: m(5), fog: lerp(a[6], b[6], t), night: 1 - smooth(5.2, 7, hour) * (1 - smooth(18.2, 20, hour)), hour, noon };
  if (s) { g.top = mix(g.top, hex(s.top), noon); g.mid = mix(g.mid, hex(s.mid), noon); g.hor = mix(g.hor, hex(s.hor), noon); }
  return g;
}
const partOfDay = h => h < 5 ? 'Night' : h < 7.5 ? 'Dawn' : h < 11.5 ? 'Morning' : h < 14 ? 'Midday' : h < 17.5 ? 'Afternoon' : h < 20.2 ? 'Dusk' : h < 22 ? 'Evening' : 'Night';
function flowerOpen(kind, hour) {
  const c = CONFIG.dayFlowers, early = cur.id === 'mesa' && save.ruin.mesa ? 2.5 : 0;
  const d = off => smooth(c.open[0], c.open[1], hour) * (1 - smooth(c.close[0] - off, c.close[1] - off, hour));
  return FLOWERS[kind].by === 'day' ? d(0) : 1 - d(early);
}

function drawSky(L) {
  const key = [cur.id, L.hour.toFixed(2)].join(); if (key === skyKey) return; skyKey = key;
  const x = sky.getContext('2d'), im = x.createImageData(VW, VH), hz = HZ - top + 10;
  for (let y = 0; y < VH; y++) for (let i = 0; i < VW; i++) {
    const q = Math.floor(clamp(y / hz) * 34 + BAYER[(y & 3) * 4 + (i & 3)] * .9) / 34, t = clamp(q);
    const c = t < .55 ? mix(L.top, L.mid, t / .55) : mix(L.mid, L.hor, (t - .55) / .45), k = (y * VW + i) * 4;
    im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
}
// A soft light in a few flat steps, so that it belongs with the pixels.
function halo(c, x, y, r, col, a) {
  if (a <= .01 || x < -r || x > VW + r) return; r |= 0; const key = col + r;
  if (!halos[key]) { const h = mk(r * 2, r * 2), g = h.getContext('2d'), im = g.createImageData(r * 2, r * 2), k = hex(col); for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const d = 1 - Math.hypot(i - r + .5, j - r + .5) / r, v = d > 0 ? Math.floor(d * d * 7 + (BAYER[(j & 3) * 4 + (i & 3)] + .47) * .9) / 7 : 0, n = (j * r * 2 + i) * 4; im.data[n] = k[0]; im.data[n + 1] = k[1]; im.data[n + 2] = k[2]; im.data[n + 3] = v * 200; } g.putImageData(im, 0, 0); halos[key] = h; }
  c.globalAlpha = Math.min(1, a); c.drawImage(halos[key], x - r | 0, y - r | 0); c.globalAlpha = 1;
}
function grade(c, col) { // multiply by the light of the hour, keeping what is see-through see-through
  const b = B.getContext('2d'), g = c.getContext('2d'); b.clearRect(0, 0, VW, VH); b.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = css(col); g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(B, 0, 0); g.globalCompositeOperation = 'source-over';
}

// ---- building a habitat ----
const clouds = [], stars = []; let puffs = [];
function common() {
  reseed(900); for (let i = 0; i < 11; i++) { const w = 50 + i % 3 * 26, p = new Paint(w * 2 + 20, 60), c = w + 10; for (let k = 0; k < 9; k++) { const u = rr(-1, 1); p.foliage(c + u * w * .75, 40 - (1 - u * u) * rr(4, 16), w * .3, 8, RAMP.cloud, { clump: 7, lift: .28, fill: 3 }); } for (let y = 47; y < 60; y++) for (let x = 0; x < p.w; x++) p.clear(x, y); clouds.push({ c: p.canvas(), x: rr(0, 700), y: i < 7 ? rr(86, 190) : rr(-60, 80), v: rr(1.2, 3), a: rr(.55, .95) }); }
  for (let i = 0; i < 420; i++) { const band = R() < .5, x = rr(0, W); stars.push([x, band ? 80 + x * .22 + rr(-26, 26) : rr(0, 360), R(), rr(1, 5)]); }
  for (let k = 0; k < 3; k++) { const n = 104, c = mk(n, n), g = c.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = 1 - Math.hypot(x - 52, (y - 52) * 1.25) / (40 + fbm(x / 15 + k * 40, y / 15) * 22), v = clamp(d * 2.2), q = Math.floor(v * 4 + BAYER[(y & 3) * 4 + (x & 3)]) / 4, i = (y * n + x) * 4, l = clamp(.55 + (52 - y) / 120 + fbm(x / 11, y / 11 + k * 9) * .35); im.data[i] = lerp(150, 236, l); im.data[i + 1] = lerp(172, 244, l); im.data[i + 2] = lerp(206, 250, l); im.data[i + 3] = clamp(q) * 215; } g.putImageData(im, 0, 0); puffs.push(c); }
}
const blooms = {};
function bloomFrames(kind) { return blooms[kind] || (blooms[kind] = [0, .2, .4, .6, .8, 1].map(o => bloomFrame(FLOWERS[kind], o).canvas())); }
function build(id) {
  if (ready[id]) return ready[id];
  const h = HABITATS[id], r = h.paint(), v = (Paint.climbs = [], LEVELS[id]());
  r.things = r.things.filter(t => !v.drop(t)).concat(v.things); const deep = deepPaint(v.deep);
  for (const t of r.things) {
    if (t.noShade || (t.z && !t.mass && !t.deep)) continue;
    if (t.mass) { if (t.foot) r.ground.shade(t.foot[0] + 5, Math.round(t.z) + 4, t.foot[1] | 0, 7); continue; } let l = t.w, m = 0; for (let y = t.h - 14; y < t.h; y++) for (let x = 0; x < t.w; x++) if (t.p.has(x, y)) { l = Math.min(l, x); m = Math.max(m, x); } if (m > l) (t.deep ? deep : r.ground).shade(t.x - t.w / 2 + (l + m) / 2 + 3, t.y - 5, (m - l) / 2 + 5, Math.max(3, Math.min(10, (m - l) / 7))); }
  r.ground.shade(h.ruin.x + 3, h.ruin.y - 3, 46, 8);
  const out = { ...h, id, far: r.far.canvas(), mid: r.mid.canvas(), ground: r.ground.canvas(), deepC: deep.canvas(), pool: v.deep.pool, gap: v.deep.gap, wet: v.water, nodes: v.nodes, links: v.links };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  out.paths = v.links.map(([from, to, kind, sag]) => { // each way as a line of points a creature can follow
    const a = v.nodes[from], b = v.nodes[to], pts = [a];
    if (kind === 'climb') { let best = null, bd = 1e9; for (const c of Paint.climbs) for (const q of [c, [c[1], c[0]]]) { const d = dist(a, q[0]) + dist(b, q[1]); if (d < bd) { bd = d; best = q; } } pts.push(...best); out.worst = Math.max(out.worst || 0, bd); }
    if (sag) for (let i = 1; i < 12; i++) { const t = i / 12; pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * sag]); }
    pts.push(b); const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + dist(pts[i - 1], pts[i])); return { from, to, pts, at, len: at[at.length - 1] };
  });
  out.wisps = []; for (let i = 0; i < CONFIG.wisps; i++) out.wisps.push({ at: ['g2', 'b2', 'd3'][i % 3], to: null, k: 0, from: null, trail: [] });
  out.things = r.things.map((t, i) => {
    const base = t.p.canvas(), frames = [base]; 
    if (t.sway) for (const s of [-2, -1, 1, 2]) { const c = mk(t.w, t.h), g = c.getContext('2d'); for (let y = 0; y < t.h; y++) g.drawImage(base, 0, y, t.w, 1, Math.round(s * Math.pow(1 - y / t.h, 1.4) * t.sway), y, t.w, 1); frames.push(c); }
    const o = { ...t, frames, glowC: t.glowPaint && t.glowPaint.canvas(), px: t.p, ph: i * 1.7, shake: 0 }; delete o.p; delete o.glowPaint; return o;
  });
  r.spots.concat(v.spots).forEach(([k, x, y, z, dp], i) => out.things.push({ x, y, z, deep: !!dp, w: 34, h: 40, flower: k, key: id + i, frames: bloomFrames(k), shake: 0, spin: 0, ph: i * 2.1 }));
  const b = ruinPaint(id, false)[0].canvas(), [wp, wg] = ruinPaint(id, true);
  out.things.push({ x: h.ruin.x, y: h.ruin.y, w: 96, h: 124, ruin: true, frames: [b], whole: wp.canvas(), wholeGlow: wg.canvas(), shake: 0, ph: 0, rise: save.ruin[id] ? 1 : 0 });
  out.things.sort((a, b) => (a.z ?? a.y) - (b.z ?? b.y));
  reseed(5); out.mist = []; for (let i = 0; i < 64; i++) out.mist.push([CONFIG.mistStartsAt + 14 + Math.pow(R(), .8) * 190, 205 + (i / 64) * 330, i % 3, R() * 9]);
  out.mistGone = save.mist[id] ? 1 : 0;
  return ready[id] = out;
}
function thumb(id) {
  const h = ready[id], c = document.querySelector(`[data-h=${id}] canvas`), g = c.getContext('2d'), x0 = { forest: 60, coastal: 20, alpine: 170, mesa: 20 }[id], y0 = 170; c.width = 132; c.height = 96;
  const k = .62; g.scale(k, k); g.imageSmoothingEnabled = true;
  const s = g.createLinearGradient(0, 0, 0, 110); s.addColorStop(0, h.sky.top); s.addColorStop(.7, h.sky.mid); s.addColorStop(1, h.sky.hor); g.fillStyle = s; g.fillRect(0, 0, 300, 300);
  g.drawImage(h.far, -x0 * .3, -y0); g.drawImage(h.mid, -x0 * .5, -y0); g.fillStyle = h.water; g.fillRect(0, h.waterY[0] - y0, 300, 200); g.drawImage(h.ground, -x0, -y0);
  for (const t of h.things) if (!t.flower && !t.ruin && !t.deep) g.drawImage(t.frames[0], t.x - t.w / 2 - x0, t.y - t.h - y0);
}

// ---- drawing ----
const fogged = (x, y) => x > CONFIG.mistStartsAt && y > 236 && y < 506 && cur.mistGone < .5;
function draw() {
  const t = clock, L = light(hourSet ?? nowHour()), N = L.night, a = A.getContext('2d'), h = cur; draw.L = L;
  ctx.imageSmoothingEnabled = a.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const P = CONFIG.parallax, fx = Math.round(-cam * P.far), mx = Math.round(-cam * P.mid), gx = Math.round(-cam), T0 = Math.round(top), up = home - T0, oy = -T0, by = Math.round(-home + up * P.height), sy = Math.round(-home + up * .06), below = Math.max(0, DEEP_TOP - T0 + 12);
  drawSky(L); ctx.drawImage(sky, 0, 0);
  if (N > .05) for (const [x, y, b, tw] of stars) { const sx = (x - cam * .06) | 0; if (sx > VW || sx < 0) continue; const k = N * (.25 + b * .75) * (.75 + .25 * Math.sin(t * tw + x)); ctx.fillStyle = `rgba(${b > .7 ? '200,225,255' : '255,246,226'},${k})`; ctx.fillRect(sx, y + sy | 0, 1, 1); if (b > .965) { ctx.fillStyle = `rgba(255,255,255,${k * .5})`; ctx.fillRect(sx - 1, y + sy | 0, 3, 1); ctx.fillRect(sx, (y + sy | 0) - 1, 1, 3); } }
  // sun and moon
  const sunT = (L.hour - 5.6) / 13.8, moonT = ((L.hour + 24 - 18.8) % 24) / 11; let lx = VW / 2, lc = L.hor;
  const orb = (q, r, body, rim, glow, ga) => { const x = VW * (.14 + .72 * q), y = HZ + sy - Math.sin(q * Math.PI) * Math.min(150, VH * .33) + 6; lx = x; ctx.globalCompositeOperation = 'lighter'; halo(ctx, x, y, r * 6, glow, ga); ctx.globalCompositeOperation = 'source-over'; for (let j = -r; j <= r; j++) { const w = Math.sqrt(r * r - j * j + 1) | 0; ctx.fillStyle = rim; ctx.fillRect(x - w | 0, y + j | 0, w * 2 + 1, 1); ctx.fillStyle = body; if (w > 1) ctx.fillRect((x - w | 0) + 1, y + j | 0, w * 2 - 2, 1); } return [x | 0, y | 0]; };
  if (sunT > 0 && sunT < 1) orb(sunT, 9, '#fff8dc', '#ffe6a0', L.noon > .5 ? '#ffe9b8' : '#ff9d5c', .75);
  else if (moonT < 1) { const [x, y] = orb(moonT, 10, '#f3f1e2', '#cfd8ee', '#8fb0ff', .6); ctx.fillStyle = '#d3d6dc'; for (const [i, j, w] of [[-4, -3, 4], [2, 2, 5], [-2, 5, 3], [3, -5, 2]]) ctx.fillRect(x + i, y + j, w, Math.max(1, w - 2)); }
  if (h.id === 'alpine' && save.ruin.alpine && N > .2) { ctx.globalCompositeOperation = 'lighter'; for (let b = 0; b < 3; b++) for (let x = 0; x < VW; x += 2) { const u = (x + cam * .1) / 60, y = 104 + b * 20 + Math.sin(u + t * .13 + b * 2) * 16 + Math.sin(u * 2.3 - t * .2) * 6 + sy + up * .1, l = 26 + noise(u * 5 + t * .4, b) * 46; const g = N * (.1 + noise(u * 3 - t * .3, b + 5) * .3); for (let k = 0; k < 5; k++) { ctx.fillStyle = css(mix([70, 255, 180], [160, 90, 255], k / 4), g * (1 - k / 5.5)); ctx.fillRect(x, y - l * (k + 1) / 5 | 0, 2, l / 5 + 1); } } ctx.globalCompositeOperation = 'source-over'; }
  // clouds, coloured by the sky
  a.clearRect(0, 0, VW, VH); for (const c of clouds) { const x = ((c.x + t * c.v - cam * .12) % 760 + 760) % 760 - 190; a.globalAlpha = c.a * (1 - N * .55); a.drawImage(c.c, x | 0, c.y + by | 0); } a.globalAlpha = 1;
  grade(A, mix(mix(L.hor, [255, 255, 255], .55), L.mid, N * .8)); ctx.drawImage(A, 0, 0);
  // far and middle distance
  a.clearRect(0, 0, VW, VH); a.drawImage(h.far, fx, by); a.globalCompositeOperation = 'source-atop'; a.fillStyle = css(L.haze, L.fog * 1.25); a.fillRect(0, 0, VW, VH); a.globalCompositeOperation = 'source-over';
  a.drawImage(h.mid, mx, by); a.globalCompositeOperation = 'source-atop'; const hz = a.createLinearGradient(0, 120 + by, 0, 300 + by); hz.addColorStop(0, css(L.haze, 0)); hz.addColorStop(1, css(L.haze, L.fog * 1.2)); a.fillStyle = hz; a.fillRect(0, 0, VW, VH); a.globalCompositeOperation = 'source-over';
  grade(A, L.land); ctx.drawImage(A, 0, 0);
  if (h.id === 'forest' && N < .8) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const x = i * 74 - cam * .45 + 20, al = (1 - N) * (.05 + .045 * Math.sin(t * .35 + i * 2)); ctx.fillStyle = css(mix([255, 236, 170], L.hor, .4), al); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 20, 0); ctx.lineTo(x - 48, 330 + Math.max(oy, -home)); ctx.lineTo(x - 92, 330 + Math.max(oy, -home)); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; }
  water(L, t, lx, oy, gx, by);
  // land and everything on it
  a.clearRect(0, 0, VW, VH); a.drawImage(h.ground, gx, oy); if (h.surf) surf(a, L, t, gx, oy);
  for (const q of h.things) { if (!q.deep) stand(a, q, t, gx, oy, L); }
  mist(a, t, gx, oy);
  grade(A, L.land); ctx.drawImage(A, 0, 0);
  if (below < VH) { // the depths keep their own light
    ctx.drawImage(h.deepC, gx, DEEP_TOP + oy); const g = ctx.createLinearGradient(0, below - 6, 0, below + 90); g.addColorStop(0, `rgba(12,16,52,${N * .6})`); g.addColorStop(1, 'rgba(12,16,52,0)'); ctx.fillStyle = g; ctx.save(); ctx.beginPath(); ctx.rect(0, below + 6, VW, VH); ctx.clip(); ctx.fillRect(0, below + 6, VW, 90);
    ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = h.gap + gx, w = 16 - i * 4, al = (.2 - N * .15) * (.8 + .2 * Math.sin(t * .4 + i)); const s = ctx.createLinearGradient(0, 510 + oy, 0, 770 + oy); s.addColorStop(0, css(mix(L.hor, [255, 255, 255], .4), al)); s.addColorStop(1, css(L.hor, 0)); ctx.fillStyle = s; ctx.beginPath(); ctx.moveTo(x - w, 508 + oy); ctx.lineTo(x + w, 508 + oy); ctx.lineTo(x + w * 3.6 + 20, 770 + oy); ctx.lineTo(x - w * 2.6 + 20, 770 + oy); ctx.fill(); }
    if (h.wet) for (let y = 560; y < 800; y += 3) for (let x = 0; x < VW; x += 3) { const n = noise((x - gx) / 17 + t * .25, y / 9 - t * .2) + noise((x - gx) / 11 - t * .2, y / 7 + t * .15); if (Math.abs(n - 1) < .035) { ctx.fillStyle = 'rgba(150,240,235,.13)'; ctx.fillRect(x, y + oy, 3, 1); } }
    ctx.globalCompositeOperation = 'source-over'; const [px, py, rx, ry] = h.pool; for (let i = 0; i < 26; i++) { const a = hash(i, 1) * 6.28, q = Math.sqrt(hash(i, 2)) * .85, tw = Math.sin(t * (1 + hash(i, 4)) + i * 2); if (tw > 0) { ctx.fillStyle = `rgba(225,255,250,${tw * .6})`; ctx.fillRect(px + Math.cos(a) * rx * q + gx | 0, py + Math.sin(a) * ry * q + oy | 0, 2 + hash(i, 3) * 6 | 0, 1); } }
    for (const q of h.things) if (q.deep) stand(ctx, q, t, gx, oy, L); ctx.restore();
  }
  wisps(t, gx, oy, N);
  glows(L, t, gx, oy, N); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, Math.max(0, below)); ctx.clip(); weather(L, t, oy); ctx.restore(); if (below < VH) drift(t, gx, oy);
  finish(L, lx, by, below);
}
function stand(a, q, t, gx, oy, L) {
    if (q.y + oy < 0 || q.y - q.h + oy > VH) return;
    q.shake *= .93; const x = Math.round(q.x - q.w / 2 + gx), y = q.y - q.h + oy; if (x > VW || x + q.w < 0) return;
    if (q.flower) return flowerDraw(a, q, x, y, L);
    if (q.ruin) { if (q.rise < 1) a.drawImage(q.frames[0], x, y); if (q.rise > 0) { const c = Math.round(q.h * q.rise); a.drawImage(q.whole, 0, q.h - c, q.w, c, x, y + q.h - c, q.w, c); } return; }
    let f = 0; if (q.sway) { const s = calm ? 0 : Math.sin(t * CONFIG.windSpeed + q.ph + q.x * .02) * 1.25 + Math.sin(t * 13) * q.shake * 2.4, k = clamp(Math.round(s), -2, 2); f = [1, 2, 0, 3, 4][k + 2]; }
    a.drawImage(q.frames[f], x + (q.sway ? 0 : Math.round(Math.sin(t * 40) * q.shake)), y);
    if (q.fall) for (const [fx, f0, f1, fw] of [[q.fall.dx, q.fall.top, q.fall.bottom, q.fall.w], [q.fall.dx - 6, q.fall.bottom + 6, 352, q.fall.w + 5]]) for (let j = 0; j < f1 - f0; j++) { const Y = f0 + j + oy; if (Y < 0 || Y > VH) continue; const w = fw + j * .05; for (let k = -w; k < w; k++) { const v = noise(k * .7 + 50, (j - t * 85) / 11) + (Math.abs(k) > w - 2 ? .1 : 0) - .1; if (v > .3) { a.fillStyle = v > .62 ? '#ffffff' : v > .45 ? '#c4e4f6' : '#86b8e0'; a.fillRect(fx + gx + k | 0, Y, 1, 1); } } }
  }
function finish(L, lx, by, below) {
  // warm wash from a low sun
  const low = smooth(5.4, 6.8, L.hour) * (1 - smooth(7.5, 9.5, L.hour)) + smooth(16, 18.4, L.hour) * (1 - smooth(19, 20.2, L.hour));
  if (low > .02 && below > 0) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(lx, HZ + by - 20, 5, lx, HZ + by, VH * .7); g.addColorStop(0, `rgba(255,140,70,${low * .24})`); g.addColorStop(1, 'rgba(255,120,80,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, Math.min(VH, below)); ctx.globalCompositeOperation = 'source-over'; }
  if (veil > .01) { ctx.fillStyle = css(mix(L.haze, L.hor, .5), Math.min(1, veil * 1.1)); ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = Math.min(1, veil * 1.3); for (let i = 0; i < 14; i++) ctx.drawImage(puffs[i % 3], (i * 53 % (VW + 100)) - 80 + Math.sin(clock + i) * 8, (i * 91 % (VH + 60)) - 60); ctx.globalAlpha = 1; }
}
function water(L, t, lx, oy, gx, by) {
  const h = cur, y0 = h.waterY[0] + (h.waterY[0] < 300 ? by : oy), y1 = Math.min(VH, h.waterY[1] + oy); if (y0 >= VH || y1 <= y0 || y1 < 0) return;
  for (let y = y0; y < y1; y++) { const d = y - y0, src = y0 - 1 - d * .92; if (src < 0) break; const s = Math.sin(y * .85 + t * 1.7) * (1 + d / 34) + Math.sin(y * .31 - t) * (d / 40); ctx.drawImage(cv, 0, src | 0, VW, 1, Math.round(s) - 4, y, VW + 8, 1); }
  const g = ctx.createLinearGradient(0, y0, 0, y1), c1 = mix(hex(h.water).map((v, i) => v * L.land[i] / 255), L.mid, .3), c2 = hex(h.water2).map((v, i) => v * L.land[i] / 255);
  g.addColorStop(0, css(c1, h.id === 'alpine' ? .4 : .28)); g.addColorStop(.45, css(c1, .6)); g.addColorStop(1, css(c2, .86)); ctx.fillStyle = g; ctx.fillRect(0, y0, VW, y1 - y0);
  if (h.id !== 'forest' && h.id !== 'mesa') { ctx.fillStyle = css(mix(L.hor, [255, 255, 255], .3), .55); ctx.fillRect(0, y0, VW, 1); }
  const glowSea = h.id === 'coastal' && save.ruin.coastal ? L.night : 0;
  for (let i = 0; i < 230; i++) { const z = hash(i, 7), y = y0 + 1 + z * z * (y1 - y0 - 2) | 0, x = ((hash(i, 3) * 640 + t * (2 + z * 5) - cam * (.5 + z * .5)) % 640 + 640) % 640 - 40, tw = Math.sin(t * (1 + hash(i, 5) * 2) + i * 3); if (tw < .25 || x > VW) continue; const near = Math.exp(-Math.abs(x - lx) / 26), w = 2 + z * 7 + near * 3; ctx.fillStyle = glowSea > .1 && i % 2 ? `rgba(90,255,225,${tw * glowSea * .75})` : css(mix(L.hor, [255, 255, 255], .5), (tw - .2) * (.22 + near * .7)); ctx.fillRect(x | 0, y, w | 0, 1); }
}
function surf(a, L, t, gx, oy) {
  const sh = x => 352 + Math.sin(x / 62) * 12 + (noise(x / 26, 1) - .5) * 9, glow = save.ruin.coastal ? L.night : L.night * .35;
  for (let sx = 0; sx < VW; sx++) { const x = sx - gx, b = sh(x), r = (Math.sin(t * .55 + x * .012) * .5 + .5) * 11 + Math.sin(x * .11 + t * .8) * 1.6; const e = b + r + oy | 0;
    a.fillStyle = 'rgba(80,205,205,.5)'; a.fillRect(sx, b - 3 + oy | 0, 1, e - (b - 3 + oy | 0)); a.fillStyle = 'rgba(190,245,235,.55)'; a.fillRect(sx, e - 3, 1, 3); a.fillStyle = glow > .3 ? '#a8fff0' : '#ffffff'; if (noise(x / 3, t * .7) > .22) a.fillRect(sx, e, 1, 1 + (noise(x / 5, t) > .6)); if (noise(x / 6, t * .3 + 4) > .55) a.fillRect(sx, b - 9 + Math.sin(t * .8 + x * .03) * 4 + oy | 0, 1, 1); }
}
const resting = q => (save.rest[q.key] || 0) > Date.now();
function flowerDraw(a, q, x, y, L) {
  let o = q.deep ? 1 : flowerOpen(q.flower, L.hour); if (resting(q)) o = Math.min(o, .45); q.open = o;
  if (q.spin > 0) { q.spin -= 1 / CONFIG.fps; o = clamp(o - Math.abs(Math.sin(q.spin * 9)) * .75); }
  const s = calm ? 0 : Math.round(Math.sin(clock * 1.1 + q.ph) * .8 + Math.sin(clock * 15) * q.shake * 3), f = q.frames[Math.round(o * 5)], hop = q.spin > 0 ? Math.abs(Math.sin(q.spin * 9)) * 4 | 0 : 0; q.f = f; q.dx = s; q.hop = hop;
  a.drawImage(f, 0, 0, 34, 28, x + s, y - hop, 34, 28); a.drawImage(f, 0, 28, 34, 12, x, y + 28 - hop, 34, 12 + hop);
}
function glows(L, t, gx, oy, N) {
  const h = cur, str0 = N * CONFIG.nightLights * (h.id === 'forest' && save.ruin.forest ? 1.35 : 1);
  for (const q of h.things) {
    const cx = q.x + gx; if (cx < -110 || cx > VW + 110 || q.y + oy < -40 || q.y - q.h + oy > VH + 40) continue; const hid = q.x > CONFIG.mistStartsAt && q.y > 236 && q.y < 506 && !q.mass ? cur.mistGone : 1, str = q.deep ? Math.max(.8, str0) : str0, pulse = .82 + .18 * Math.sin(t * 1.3 + q.ph), x = Math.round(q.x - q.w / 2 + gx), y = q.y - q.h + oy;
    if (q.glowC && hid > .1) { ctx.globalAlpha = clamp(str * pulse * hid + q.shake * .8); ctx.drawImage(q.glowC, x, y); ctx.globalAlpha = 1; }
    if (q.halo) { ctx.globalCompositeOperation = 'lighter'; halo(ctx, cx + q.halo[0], q.y + q.halo[1] + oy, q.halo[2] * 1.7, q.halo[3], (str * .55 * pulse + q.shake * .5) * hid); ctx.globalCompositeOperation = 'source-over'; }
    if (q.flower && hid > .1) { const F = FLOWERS[q.flower], g = F.by === 'night' ? str * q.open * pulse : 0; if (g > .05) { ctx.globalAlpha = clamp(g * .85 * hid); ctx.drawImage(q.f, 0, 0, 34, 28, x + q.dx, y - q.hop, 34, 28); ctx.globalAlpha = 1; } const readyNow = q.open > .7 && !resting(q); ctx.globalCompositeOperation = 'lighter'; halo(ctx, cx, q.y - F.h + oy, 24, F.spark, (g * .5 + (q.spin > 0 ? .7 : 0)) * hid); ctx.globalCompositeOperation = 'source-over'; if (readyNow) { const k = (t * .7 + q.ph) % 2.4; if (k < 1) { ctx.fillStyle = css(hex(F.spark), Math.sin(k * 3.14)); const px = cx + Math.sin(q.ph * 5 + k * 3) * 7 | 0, py = q.y - F.h - 6 - k * 10 + oy | 0; ctx.fillRect(px - 1, py, 3, 1); ctx.fillRect(px, py - 1, 1, 3); } } }
    if (q.ruin && q.rise > 0) { if (q.rise < 1) q.rise = Math.min(1, q.rise + .012); ctx.globalAlpha = clamp((.35 + N * .65) * pulse * q.rise); const c = Math.round(q.h * q.rise); ctx.drawImage(q.wholeGlow, 0, q.h - c, q.w, c, x, y + q.h - c, q.w, c); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter'; halo(ctx, cx, q.y - 60 + oy, 76, { forest: '#ffc873', coastal: '#6ff2d8', alpine: '#8fd0ff', mesa: '#7fe6e0' }[h.id], (.12 + N * .4) * pulse * q.rise); ctx.globalCompositeOperation = 'source-over'; }
    if (q.ruin && cur.mistGone < .5) { ctx.globalCompositeOperation = 'lighter'; halo(ctx, cx, q.y - 50 + oy, 44, '#ffe2a0', .1 + .09 * Math.sin(t * 1.6)); ctx.globalCompositeOperation = 'source-over'; }
  }
  // fireflies
  const ff = clamp(N * 1.2 - .1 + (h.id === 'forest' && save.ruin.forest ? .85 : 0)); if (ff > .05) for (let i = 0; i < CONFIG.fireflies; i++) { const x = hash(i, 1) * W + Math.sin(t * .3 + i * 2) * 24 + Math.sin(t * .83 + i) * 9 + gx, y = (i % 2 ? 262 + hash(i, 2) * 180 : -280 + hash(i, 2) * 560) + Math.sin(t * .47 + i * 3) * 15 + oy, b = Math.pow(Math.max(0, Math.sin(t * (.7 + hash(i, 3)) + i * 5)), 1.5) * ff; if (b < .05 || x < -9 || x > VW + 9) continue; ctx.globalCompositeOperation = 'lighter'; halo(ctx, x, y, 9, h.firefly, b * .8); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = css(mix(hex(h.firefly), [255, 255, 255], .5), b); ctx.fillRect(x | 0, y | 0, 1, 1); }
  for (let i = parts.length; i--;) { const p = parts[i]; p.t += 1 / CONFIG.fps; if (p.t > p.life) { parts.splice(i, 1); if (p.done) p.done(); continue; } if (p.to) { const k = smooth(0, 1, p.t / p.life); p.x = lerp(p.x0, p.to[0] - gx, k) + Math.sin(k * 6) * 7; p.y = lerp(p.y0, p.to[1] - oy, k * k); } else { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .98; } const al = p.to ? 1 : 1 - p.t / p.life; if (p.glow) { ctx.globalCompositeOperation = 'lighter'; halo(ctx, p.x + gx, p.y + oy, 8, p.c, al * .7); ctx.globalCompositeOperation = 'source-over'; } ctx.fillStyle = css(hex(p.c), al); ctx.fillRect(p.x + gx | 0, p.y + oy | 0, p.s, p.s); }
}
// Little lights that follow the paths between levels, as creatures will later.
function wisps(t, gx, oy, N) {
  const h = cur, dt = 1 / CONFIG.fps; for (const w of h.wisps) {
    if (!w.to) { const ways = h.paths.filter(l => l.from === w.at || l.to === w.at), l = ways.length > 1 ? ways.filter(l => l !== w.link)[Math.random() * (ways.length - (w.link ? 1 : 0)) | 0] : ways[0]; w.link = l; w.to = l.from === w.at ? l.to : l.from; w.k = 0; }
    const l = w.link; w.k = Math.min(1, w.k + dt * CONFIG.wispSpeed / l.len); const s = l.len * (l.from === w.at ? w.k : 1 - w.k); let i = 1; while (i < l.at.length - 1 && l.at[i] < s) i++;
    const a = l.pts[i - 1], b = l.pts[i], u = (s - l.at[i - 1]) / Math.max(1, l.at[i] - l.at[i - 1]), x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) - 9 - Math.abs(Math.sin(t * 3)) * 3; w.x = x; w.y = y; w.trail.unshift([x, y]); w.trail.length = Math.min(w.trail.length, 22); if (w.k >= 1) { w.at = w.to; w.to = null; }
    if (fogged(x, y)) continue; ctx.globalCompositeOperation = 'lighter'; halo(ctx, x + gx, y + oy, 15, '#fff0b0', .5 + N * .3); w.trail.forEach(([i, j], n) => { if (n % 3 === 0) { ctx.fillStyle = `rgba(255,236,160,${.55 * (1 - n / 22)})`; ctx.fillRect(i + gx | 0, j + oy + Math.sin(n + t * 4) | 0, 1, 1); } }); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#fffbe4'; ctx.fillRect((x + gx | 0) - 1, (y + oy | 0) - 1, 3, 3); ctx.fillStyle = '#ffdf7e'; ctx.fillRect((x + gx | 0) - 2, y + oy | 0, 1, 1); ctx.fillRect((x + gx | 0) + 2, y + oy | 0, 1, 1); ctx.fillRect(x + gx | 0, (y + oy | 0) - 2, 1, 1); ctx.fillRect(x + gx | 0, (y + oy | 0) + 2, 1, 1);
  }
}
// Spores, bubbles and dust in the depths.
function drift(t, gx, oy) {
  const h = cur, c = hex(h.firefly); for (let i = 0; i < 46; i++) { const x = hash(i, 11) * W + Math.sin(t * .5 + i) * 8 + gx, y = 575 + ((hash(i, 12) * 215 - t * (h.wet ? 14 : 4) * (.5 + hash(i, 13))) % 215 + 215) % 215 + oy; if (x < 0 || x > VW || y > VH) continue; const al = .25 + .45 * Math.max(0, Math.sin(t * .9 + i * 2)); ctx.fillStyle = css(h.wet ? [215, 250, 255] : c, al); if (h.wet && i % 3 === 0) { ctx.fillRect(x + 1 | 0, y | 0, 2, 1); ctx.fillRect(x + 1 | 0, y + 3 | 0, 2, 1); ctx.fillRect(x | 0, y + 1 | 0, 1, 2); ctx.fillRect(x + 3 | 0, y + 1 | 0, 1, 2); } else ctx.fillRect(x | 0, y | 0, 1, 1); }
}
function weather(L, t, oy) {
  const h = cur; if (calm) return;
  if (h.snow) for (let i = 0; i < 90; i++) { const z = .4 + hash(i, 1) * .9, x = ((hash(i, 2) * 300 + Math.sin(t * .6 + i) * 9 + t * 5 * z - cam * z) % 300 + 300) % 300 - 20, y = (hash(i, 3) * 460 + t * 16 * z) % 460; ctx.fillStyle = css(mix([255, 255, 255], L.land, .35), .35 + z * .45); ctx.fillRect(x | 0, y | 0, z > 1.1 ? 2 : 1, z > 1.1 ? 2 : 1); }
  else if (h.id !== 'coastal') for (let i = 0; i < 18; i++) { const z = .6 + hash(i, 1) * .8, x = ((hash(i, 2) * 320 + t * (h.dust ? 9 : -6) * z + Math.sin(t + i * 2) * 12 - cam * z) % 320 + 320) % 320 - 30, y = (hash(i, 3) * 440 + t * (h.dust ? -3 : 11) * z + 4400) % 440; ctx.fillStyle = css(mix(hex(h.leaf), L.land, .4), h.dust ? .4 : .75 * (1 - L.night * .5)); ctx.fillRect(x | 0, y | 0, h.dust ? 1 : 2, 1); }
  if (h.id === 'mesa' && save.ruin.mesa) { const k = Math.max(smooth(4.6, 5.6, L.hour) * (1 - smooth(7.4, 8.4, L.hour)), smooth(17.4, 18.4, L.hour) * (1 - smooth(20, 21, L.hour))); if (k > .02) { ctx.fillStyle = `rgba(200,232,255,${k * .5})`; for (let i = 0; i < 120; i++) { const y = (hash(i, 3) * 470 + t * 330) % 470, x = (hash(i, 2) * 330 - y * .12 + 330) % 330; ctx.fillRect(x | 0, y | 0, 1, 7); } } }
  if (L.night > .7) { const k = t % 17; if (k < .8) { const s = Math.floor(t / 17), x = hash(s, 1) * VW + k * 120, y = 14 + hash(s, 2) * 60 + k * 46; for (let i = 0; i < 16; i++) { ctx.fillStyle = `rgba(255,255,255,${(1 - i / 16) * Math.sin(k / .8 * 3.14)})`; ctx.fillRect(x - i * 2 | 0, y - i * .77 | 0, 2, 1); } } }
}
function mist(a, t, gx, oy) {
  const h = cur, g = h.mistGone; if (g > 0 && g < 1) h.mistGone = Math.min(1, g + .009); if (g >= 1) return;
  for (const [x, y, k, ph] of h.mist) { const e = smooth(ph / 20, .55 + ph / 20, g), sx = x - 52 + gx + Math.sin(t * .22 + ph * 3) * 9 + e * 120, sy = y - 52 + oy + Math.cos(t * .17 + ph) * 5 - e * 40; if (sx > VW || sx < -110) continue; a.globalAlpha = (1 - e) * .93; a.drawImage(puffs[k], sx | 0, sy | 0); } a.globalAlpha = 1;
}

// ---- sound ----
let ac, amb, master;
function audio() {
  if (!save.sound) { if (master) master.gain.setTargetAtTime(0, ac.currentTime, .2); return; }
  if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination); const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; const g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); s.connect(f).connect(g).connect(master); l.connect(lg).connect(g.gain); s.start(); l.start(); amb = { f, g, l, lg }; }
  ac.resume(); master.gain.setTargetAtTime(.9, ac.currentTime, .4); const s = cur.sound; amb.f.frequency.value = s.low; amb.f.Q.value = s.q; amb.g.gain.value = s.vol; amb.l.frequency.value = s.waves ? .0875 : .13; amb.lg.gain.value = s.vol * (s.waves ? .8 : .45);
}
function chime(n = 0, soft = 1) { if (!save.sound || !ac) return; const f = cur.sound.note * [1, 1.125, 1.25, 1.5, 1.667, 2][n % 6], t = ac.currentTime; for (const [m, v] of [[1, .16], [2.01, .05], [3.98, .02]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * soft, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5 / m); o.connect(g).connect(master); o.start(t); o.stop(t + 1.6); } }

// ---- touch ----
const burst = (x, y, c, n, o = {}) => { for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - .5) * (o.w || 6), y: y + (Math.random() - .5) * (o.h || 6), vx: (Math.random() - .5) * (o.v || 1.4), vy: -Math.random() * (o.up ?? 1.2), g: o.g ?? .02, t: 0, life: .7 + Math.random() * .9, c, s: Math.random() < .3 ? 2 : 1, glow: o.glow }); };
function findAt(wx, wy) {
  let best = null, bd = 17; for (const q of cur.things) if (q.flower && !fogged(q.x, q.y)) { const d = Math.hypot(q.x - wx, q.y - FLOWERS[q.flower].h - wy + 2); if (d < bd) { bd = d; best = q; } } if (best) return best;
  if (fogged(wx, wy)) return { mist: true };
  for (let i = cur.things.length; i--;) { const q = cur.things[i]; if (q.flower || !q.tap && !q.ruin || q.deep !== undefined && q.deep !== wy > DEEP_TOP + 12) continue; const lx = wx - q.x + q.w / 2 | 0, ly = wy - q.y + q.h | 0; if (lx < 0 || ly < 0 || lx >= q.w || ly >= q.h) continue; if (q.ruin ? Math.abs(wx - q.x) < 36 && ly > 26 : q.px.has(lx + q.px.ox, ly + q.px.oy)) return q; }
  return null;
}
let lastTap = { t: 0 };
function tap(cx, cy) {
  const r = cv.getBoundingClientRect(), wx = (cx - r.left) / r.width * VW + cam, wy = (cy - r.top) / r.height * VH + top, q = findAt(wx, wy), now = performance.now();
  const twice = now - lastTap.t < CONFIG.doubleTapMs && Math.hypot(cx - lastTap.x, cy - lastTap.y) < 34; lastTap = { t: twice ? 0 : now, x: cx, y: cy }; closeSheet();
  if (!q) { if (wy > cur.waterY[0] && wy < cur.waterY[1] || Math.hypot((wx - cur.pool[0]) / cur.pool[2], (wy - cur.pool[1]) / cur.pool[3]) < 1) { burst(wx, wy, '#dffcff', 9, { v: 1.8, up: 1.1, g: .06 }); chime(0, .5); } return; }
  if (q.mist) return sheet('mist'); if (q.ruin) return sheet('ruin');
  if (q.flower) {
    const F = FLOWERS[q.flower]; q.shake = .6; if (!twice) return;
    if (resting(q)) return say(`This ${F.name.toLowerCase()} is resting. Its light comes back soon.`);
    if (q.open < .7) return say(F.by === 'day' ? `${F.name} is asleep. It opens with the sun.` : `${F.name} is asleep. It opens after dark.`);
    q.spin = 1.05; save.rest[q.key] = Date.now() + CONFIG.flowerRestSeconds * 1000 + 1000; burst(q.x, q.y - F.h, F.spark, 22, { v: 2.4, up: 1.7, glow: true }); chime(save.light % 6); hint(false);
    const to = $('light').getBoundingClientRect(); parts.push({ x: q.x, y: q.y - F.h, x0: q.x, y0: q.y - F.h, to: [(to.left + 16 - r.left) / r.width * VW, (to.top + 16 - r.top) / r.height * VH], t: 0, life: 1, c: F.spark, s: 2, glow: true, done: () => { save.light++; keep(); hud(true); } }); keep(); return;
  }
  q.shake = 1; const y = q.y - q.h * .6;
  if (q.tap === 'leaves') burst(wx, wy, q.leaf || cur.leaf, 9, { w: 26, h: 14, up: .1, g: .012, v: .8 });
  else if (q.tap === 'snow') burst(wx, wy, '#ffffff', 18, { w: 24, up: .1, g: .04 });
  else if (q.tap === 'spores') { burst(q.x, q.y - 18, q.halo[3], 20, { w: 22, up: 1, g: -.004, glow: true }); chime(3, .7); }
  else if (q.tap === 'crystal') { burst(q.x, q.y - 22, q.halo[3], 12, { w: 16, glow: true }); chime(5, .9); setTimeout(() => chime(2, .6), 120); }
  else burst(wx, wy, '#cbb8a4', 5, { up: .3, g: .06 });
}
let ptr = null;
cv.addEventListener('pointerdown', e => { ptr = { x: e.clientX, y: e.clientY, last: e.clientX, lastY: e.clientY, moved: 0, t: performance.now() }; vel = velY = 0; goalY = null; cv.setPointerCapture(e.pointerId); if (save.sound) audio(); });
cv.addEventListener('pointermove', e => { if (!ptr) return; const k = VW / cv.getBoundingClientRect().width, d = (e.clientX - ptr.last) * k; const dy = (e.clientY - ptr.lastY) * k; ptr.last = e.clientX; ptr.lastY = e.clientY; ptr.moved = Math.max(ptr.moved, Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y)); if (ptr.moved > 7) { const out = cam < 0 || cam > W - VW; cam -= d * (out ? .35 : 1); vel = -d; const outY = top < CONFIG.highest || top > CONFIG.lowest - VH; top -= dy * (outY ? .35 : 1); velY = -dy; } });
const up = e => { if (ptr && ptr.moved <= 7 && e.type === 'pointerup' && veil < .4) tap(e.clientX, e.clientY); ptr = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('dblclick', e => e.preventDefault());
addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowLeft') vel = -6; if (e.key === 'ArrowRight') vel = 6; if (e.key === 'ArrowUp') { goalY = null; velY = -8; } if (e.key === 'ArrowDown') { goalY = null; velY = 8; } const i = '1234'.indexOf(e.key); if (i >= 0) go(Object.keys(HABITATS)[i]); });

// ---- the interface ----
let sayT; function say(s) { $('say').textContent = s; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), 3400); }
function hint(on) { if (!on) hinted = true; $('hint').classList.toggle('on', on); }
function hud(pop) { $('lightN').textContent = save.light; if (pop && !calm) $('light').animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 260); }
function closeSheet() { $('sheet').classList.remove('on'); }
function sheet(kind) {
  const r = cur.ruin, id = cur.id, whole = save.ruin[id], cost = kind === 'mist' ? CONFIG.mistCost : CONFIG.ruinCost, enough = save.light >= cost;
  $('shTitle').textContent = kind === 'mist' ? 'Something waits in the mist' : r.name;
  $('shText').textContent = kind === 'mist' ? 'A shape glimmers behind it. Flower light will clear the way.' : whole ? r.effect : `${r.broken} Restored: ${r.effect[0].toLowerCase()}${r.effect.slice(1)}`;
  const b = $('shGo'); b.hidden = kind === 'ruin' && whole; b.disabled = !enough; b.textContent = enough ? (kind === 'mist' ? `Lift the mist (${cost} light)` : `Restore it (${cost} light)`) : `Needs ${cost} light. You have ${save.light}.`;
  b.onclick = () => { save.light -= cost; closeSheet(); if (kind === 'mist') { save.mist[id] = 1; cur.mistGone = .01; [0, 2, 3].forEach((n, i) => setTimeout(() => chime(n), i * 160)); setTimeout(() => say(`You found ${r.name.replace('The', 'the')}. Tap it to look closer.`), 2600); } else { save.ruin[id] = 1; const q = cur.things.find(q => q.ruin); q.rise = .01; burst(q.x, q.y - 40, '#fff2b8', 50, { w: 70, h: 90, up: 1.4, glow: true }); [0, 2, 3, 5].forEach((n, i) => setTimeout(() => chime(n), i * 190)); setTimeout(() => say(r.done), 2400); } keep(); hud(); };
  $('sheet').classList.add('on');
}
function go(id) { if (cur && (id === cur.id || next)) return; next = id; veilTo = 1; closeSheet(); mark(id); }
function mark(id) { document.querySelectorAll('[data-h]').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === id)); $('place').textContent = HABITATS[id].name; $('sub').textContent = HABITATS[id].label; }
const levelY = k => k === 'high' ? CONFIG.levels.high : k === 'deep' ? Math.min(CONFIG.levels.deep, CONFIG.lowest - VH) : home;
let shown = ''; function level() { const k = top < (home + CONFIG.levels.high) / 2 ? 'high' : top > (home + levelY('deep')) / 2 ? 'deep' : 'ground'; if (k !== shown) { shown = k; document.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === k)); } }
document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { velY = 0; goalY = levelY(b.dataset.l); if (calm) top = goalY; closeSheet(); });
function timeText() { const h = hourSet ?? nowHour(), m = Math.floor(h * 60) % 1440; $('clock').textContent = String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); $('part').textContent = partOfDay(h % 24); if (hourSet === null) $('hour').value = h; $('live').hidden = hourSet === null; }
$('time').onclick = () => { const o = $('dial').classList.toggle('on'); $('time').setAttribute('aria-expanded', o); };
$('hour').oninput = e => { hourSet = +e.target.value; timeText(); };
$('live').onclick = () => { hourSet = null; timeText(); };
$('sound').onclick = () => { save.sound = !save.sound; $('sound').setAttribute('aria-pressed', save.sound); $('sound').setAttribute('aria-label', save.sound ? 'Turn sound off' : 'Turn sound on'); keep(); audio(); chime(3); };
$('shNo').onclick = closeSheet;
document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => go(b.dataset.h));

function step(dt) {
  clock += dt; if (!ptr) { cam += vel; vel *= CONFIG.drag.friction; const lim = W - VW; if (cam < 0) cam += -cam * CONFIG.drag.edgeSpring; else if (cam > lim) cam += (lim - cam) * CONFIG.drag.edgeSpring; if (cam > -.4 && cam < 0) cam = 0;
    if (goalY !== null) { top += (goalY - top) * .12; if (Math.abs(goalY - top) < .6) { top = goalY; goalY = null; } } else { top += velY; velY *= CONFIG.drag.friction; const lo = CONFIG.highest, hi = CONFIG.lowest - VH; if (top < lo) top += (lo - top) * CONFIG.drag.edgeSpring; else if (top > hi) top += (hi - top) * CONFIG.drag.edgeSpring; } }
  level();
  const k = dt / CONFIG.mistSeconds; veil += clamp(veilTo - veil, -k, k * 1.6);
  if (next && veil >= .999) { cur = build(next); next = null; veilTo = 0; cam = Math.max(0, Math.min(W - VW, 190 - VW / 2)); top = home; vel = velY = 0; goalY = null; skyKey = ''; parts.length = 0; if (save.sound) audio(); }
}
let last = 0, acc = 0, run = true;
function frame(ts) { requestAnimationFrame(frame); if (!run || document.hidden) return; const d = Math.min(.1, (ts - last) / 1000); last = ts; acc += d; if (acc < 1 / CONFIG.fps - .004) return; const s = Math.min(acc, .08); acc = 0; step(s); draw(); }

size(); addEventListener('resize', size); common(); $('sound').setAttribute('aria-pressed', save.sound); hud(); timeText(); setInterval(timeText, 1000);
const first = HABITATS[CONFIG.startHabitat] ? CONFIG.startHabitat : 'forest'; mark(first); cur = build(first); cam = Math.max(0, Math.min(W - VW, 190 - VW / 2)); thumb(first); requestAnimationFrame(frame); if (!hinted) setTimeout(() => hint(true), 1500);
const rest = Object.keys(HABITATS).filter(h => h !== first); (function more() { const id = rest.shift(); if (!id) return; setTimeout(() => { build(id); thumb(id); more(); }, 350); })();
window.glade = { go, step, draw, save, hour: h => { hourSet = h; timeText(); }, pan: (x, y) => { cam = x; vel = 0; if (y !== undefined) { top = y === null ? home : y; velY = 0; goalY = null; } }, stop: () => { run = false; }, jump: id => { cur = build(id); mark(id); veil = veilTo = 0; next = null; skyKey = ''; }, info: () => ({ id: cur.id, cam, VW, VH, S, top, home, veil, things: cur.things, cur }) };
}
