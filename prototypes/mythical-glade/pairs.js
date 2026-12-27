'use strict';
// Two stones placed close together do a third thing. The game never explains it beforehand; the journal keeps it once found.
// What they are called is in story.js (PAIRS), the numbers are in config.js (CONFIG.pair).
{
  // Every pair at work in a habitat: { key, name, says, c, x, y }, the place being halfway between the two stones.
  function active(h) {
    const l = Finds.totemsOf(h.id),
      out = [];
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length; j++) {
        const a = l[i],
          b = l[j],
          key = [a.does, b.does].sort().join('+');
        if (PAIRS[key] && Math.hypot(a.x - b.x, a.y - b.y) <= CONFIG.pair.within) out.push({ key, ...PAIRS[key], x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      }
    return out;
  }
  // Is this place inside the ring of a pair of this kind?
  const near = (h, x, y, key) => active(h).some(p => p.key === key && Math.hypot(p.x - x, p.y - y) < CONFIG.pair.reach);
  function update(h) {
    for (const p of active(h)) {
      if (G.save.pairs[p.key] || World.mistAt(h, p.x, p.y)) continue;
      G.save.pairs[p.key] = 1;
      G.burst(p.x, p.y - 14, p.c, 40, { w: 60, h: 20, v: 2, up: 1.8, glow: true });
      [0, 2, 4, 5].forEach((n, i) => setTimeout(() => Sound.chime(n), i * 150));
      UI.say(`${p.name}. ${p.says}`, 6000);
      G.hush();
      Save.keep();
    }
  }
  const dot = (c, x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const DRAW = {
    // an endless flower hour: petals of light turn slowly in the air
    'bloom+calm': (c, p, x, y, t) => {
      const R = CONFIG.pair.reach * 0.8;
      for (let i = 0; i < 26; i++) {
        const a = t * 0.25 + (i / 26) * 6.283,
          r = R * (0.55 + 0.45 * hash(i, 3)),
          up = 10 + 34 * hash(i, 4) + Math.sin(t * 0.8 + i) * 5;
        dot(c, x + Math.cos(a) * r, y - up + Math.sin(a) * r * 0.25, 3, 2, i % 3 ? p.c : '#ffffff');
      }
    },
    // a small fire that never burns anything
    'food+warm': (c, p, x, y, t, halo) => {
      for (let i = 0; i < 9; i++) dot(c, x - 11 + (i % 9) * 2.5, y - 1 - (i % 2), 3, 3, i % 2 ? '#8b8076' : '#6d635c');
      for (let i = -7; i <= 7; i++) {
        const w = 1 - Math.abs(i) / 8,
          hh = w * (15 + 6 * Math.sin(t * 9 + i * 1.7) + 4 * Math.sin(t * 14 + i));
        dot(c, x + i, y - 2 - hh, 1, Math.max(1, hh), '#ff8a3c');
        if (hh > 7) dot(c, x + i, y - 2 - hh * 0.55, 1, hh * 0.55, '#ffe08a');
      }
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.4 + hash(i, 2)) % 1;
        dot(c, x + Math.sin(t + i * 2) * 7, y - 16 - k * 38, 1, 1, `rgba(255,210,120,${1 - k})`);
      }
    },
    // warm mist close to the ground
    'calm+warm': (c, p, x, y, t, halo) => {
      for (let i = 0; i < 16; i++) {
        const k = (t * 0.06 + hash(i, 5)) % 1,
          X = x + (hash(i, 6) - 0.5) * CONFIG.pair.reach * 1.5 + Math.sin(t * 0.4 + i) * 6;
        halo(c, X, y - 4 - k * 30, 23, '#ffd9cf', 0.75 * Math.sin(k * 3.14));
      }
    },
    // butterflies
    'bloom+food': (c, p, x, y, t) => {
      for (let i = 0; i < 9; i++) {
        const a = t * (0.35 + hash(i, 1) * 0.3) + i * 1.9,
          X = x + Math.cos(a) * CONFIG.pair.reach * (0.3 + 0.5 * hash(i, 2)) + Math.sin(t * 2 + i) * 4,
          Y = y - 22 - hash(i, 3) * 26 + Math.sin(a * 2.3) * 9,
          open = Math.sin(t * 13 + i * 2) > 0 ? 3 : 1,
          col = ['#ffb45e', '#8fd8ff', '#ff9ab8'][i % 3];
        dot(c, X - open, Y - 2, open, 3, col);
        dot(c, X + 1, Y - 2, open, 3, col);
        dot(c, X, Y - 1, 1, 3, '#3a2a3c');
      }
    },
  };
  function draw(c, h, t, gx, oy, halo) {
    for (const p of active(h)) {
      const x = p.x + gx,
        y = p.y + oy,
        R = CONFIG.pair.reach;
      if (x < -R || x > G.VW + R || y < -R || y > G.VH + R || World.mistAt(h, p.x, p.y)) continue;
      c.globalCompositeOperation = 'lighter';
      halo(c, x, y - 10, 46, p.c, 0.3 + 0.08 * Math.sin(t * 1.5));
      c.globalCompositeOperation = 'source-over';
      if (p.key === 'food+warm' && Style.now.fire) Style.now.fire(c, x, y, t);
      else DRAW[p.key](c, p, x, y, t, halo);
    }
  }
  window.Pairs = { active, near, update, draw };
}
