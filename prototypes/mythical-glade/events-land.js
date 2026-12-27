'use strict';
// Moments that happen once in a save and change the land for good. A habitat brings what they leave behind (h.events:
// name, says, x, y, moment and the same lists as h.after). What earns each one is the table below.
{
  /* need (all of it): friends: that many live there | trust: one of them trusts you this much | ruin: it is restored | mists: that many are open
       woken: flowers woken there | known: facts learned about friends there | pairs: stone pairs found anywhere | sky: weather you have seen there
     hours: only between these hours | quiet: no weather at that moment
     cue: said while the view glides to the place */
  const EARNED = {
    forest: {
      'fallen-star': { need: { friends: 2 }, hours: [20, 5], quiet: true, moment: 'star', cue: 'Look. One star is brighter than the rest.' },
      'storm-trunk': { need: { ruin: 1, sky: 'rain' }, moment: 'storm', cue: 'The wind is rising. Something old is creaking.' },
      'elder-bloom': { need: { trust: 3 }, moment: 'sprout', cue: 'The ground is warm here. Something wants to grow.' },
    },
    coastal: {
      'whale-song': { need: { friends: 1, known: 3 }, moment: 'whale', cue: 'Listen. Someone very big is singing.' },
      'wreck-light': { need: { mists: 3 }, moment: 'storm', cue: 'The wind is up at sea. Something is coming ashore.' },
      'coral-spring': { need: { woken: 10 }, moment: 'quake', cue: 'The sea floor is humming. The water turns pink.' },
    },
    alpine: {
      'sky-lanterns': { need: { pairs: 1 }, moment: 'migration', cue: 'Lights are drifting over the ridge.' },
      'ice-fall': { need: { ruin: 1, trust: 2 }, moment: 'quake', cue: 'The old ice is humming.' },
      'snow-bell': { need: { woken: 8, sky: 'rain' }, moment: 'sprout', cue: 'Something is pushing up through the snow.' },
    },
    mesa: {
      'sun-gate': { need: { mists: 2, known: 3 }, moment: 'star', cue: 'Something bright is falling toward the rocks.' },
      'ember-rain': { need: { trust: 3 }, moment: 'star', cue: 'Warm sparks are falling from the sky.' },
      'first-flood': { need: { ruin: 1, sky: 'rain' }, moment: 'storm', cue: 'Dark clouds, and the smell of water.' },
    },
  };
  const C = () => CONFIG.land,
    S = () => G.save;
  let now = null, // { h, e, kind, t, landed }
    see = null, // a friend still has to go and look
    still = 0,
    was = [0, 0];

  const weather = h => (['rain', 'stars', 'bloom'].includes(Finds.event(h.id)) ? Finds.event(h.id) : null);
  function met(h, need) {
    const s = S(),
      friends = s.beasts.filter(b => b.hab === h.id && !b.lent),
      w = s.wakes[h.id] || {},
      n = {
        friends: () => friends.length,
        trust: () => Math.max(0, ...friends.map(Critters.levelOf)),
        ruin: () => s.ruin[h.id] || 0,
        mists: () => h.regions.filter(r => !r.home && r.gone >= 1).length,
        woken: () => (w.day || 0) + (w.night || 0),
        known: () => friends.reduce((k, b) => k + Object.keys(b.known).length, 0),
        pairs: () => Object.keys(s.pairs).length,
      };
    return Object.keys(need).every(k => (k === 'sky' ? (s.sky[h.id] || {})[need.sky] : n[k]() >= need[k]));
  }
  const rule = (h, e) => (EARNED[h.id] || {})[e.id] || { need: { ruin: 1 }, cue: 'Something is about to happen over there.' };
  const timely = (h, r) => (!r.hours || G.within(G.hour(), r.hours)) && (!r.quiet || !weather(h));

  // Once a second.
  function check(h) {
    const s = S(),
      sky = weather(h);
    if (sky) (s.sky[h.id] = s.sky[h.id] || {})[sky] = 1;
    // earned anywhere, also where you are not: it waits there for you
    for (const id in World.ready) for (const e of World.ready[id].events || []) if (!s.land[e.id] && met(World.ready[id], rule(World.ready[id], e).need)) s.land[e.id] = 1;
    if (see && see.part.fade >= 1 && see.h === h && Critters.goSee(h, see.e.x, see.e.y)) see = null;
    if (now || s.played < C().firstMinutes * 60 || G.now() - s.landAt < C().gapMinutes * 60000) return;
    if (G.clock - Finds.toldAt() < C().calmSeconds) return; // let the weather finish its sentence
    if (still < C().calmSeconds || G.held || G.next || UI.busy() || !G.$('journal').hidden || h.fadeIn < 1) return;
    if (h.after && s.ruin[h.id] && !s.changed[h.id] && !World.mistAt(h, h.after.x, h.after.y)) return; // the ruin's own gift comes first
    const e = (h.events || []).find(e => s.land[e.id] === 1 && timely(h, rule(h, e)) && !World.mistAt(h, e.x, e.y));
    if (e) start(h, e);
  }
  function start(h, e) {
    const r = rule(h, e);
    now = { h, e, kind: C().lasts[e.moment] ? e.moment : r.moment || 'sprout', t: -C().lead, landed: false };
    see = null;
    G.hush();
    UI.say(r.cue, C().lead * 1000 + 1500);
    Sound.chime(0, 0.6);
    G.look(e.x, e.y);
  }
  // The land changes here, and from now on it is kept.
  function land() {
    const { h, e, kind } = now,
      s = S();
    now.landed = true;
    s.land[e.id] = 2;
    s.landAt = G.now();
    see = { h, e, part: World.join(h, e, { fade: 0, grows: kind === 'sprout' }) };
    G.burst(e.x, e.y - 6, kind === 'quake' ? '#d8c4a8' : '#fff2b8', 34, { w: 70, h: 16, v: 1.6, up: 1.1, glow: kind !== 'quake' });
    [0, 2, 4, 5].forEach((n, i) => setTimeout(() => Sound.chime(n, 0.9), i * 210));
    Save.keep();
  }
  function update(h, dt) {
    S().played += dt;
    const moved = Math.abs(G.cam - was[0]) + Math.abs(G.top - was[1]) > 0.5;
    was = [G.cam, G.top];
    still = moved ? 0 : still + dt;
    if (!now) return;
    const n = now,
      long = C().lasts[n.kind],
      before = n.t;
    n.t += dt;
    G.hush();
    if (n.kind === 'whale') for (const [at, tone] of [[1, 0], [2.4, 3], [4.2, 1], [6, 4]]) if (before < at && n.t >= at) Sound.chime(tone, 0.8);
    if (!n.landed && n.t >= long * C().lands[n.kind]) land();
    if (n.t >= long) {
      now = null;
      UI.say(`${n.e.name}. ${n.e.says}`, 6500);
    }
  }
  // Going away before the land has changed: it waits, and plays again next time.
  function leave() {
    now = see = null;
    still = 0;
  }
  function force(id) {
    for (const hab in EARNED) {
      const h = World.build(hab),
        e = h.events.find(e => e.id === id);
      if (!e) continue;
      if (S().land[id] === 2) return `${id} has already happened in this save.`;
      if (G.cur !== h) glade.jump(hab);
      start(h, e);
      return e.name;
    }
    return 'No such event. There are: ' + (Object.keys(EARNED).flatMap(k => World.build(k).events.map(e => e.id)).join(', ') || 'none yet');
  }
  const pages = () => Object.keys(HABITATS).flatMap(hab => World.build(hab).events.filter(e => S().land[e.id] === 2).map(e => ({ hab, name: e.name, says: e.says })));

  // ---- what you see while it happens ----
  const dot = (c, x, y, w, hh, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), w, hh);
  };
  const lit = (c, f) => {
    c.globalCompositeOperation = 'lighter';
    f();
    c.globalCompositeOperation = 'source-over';
  };
  // k runs from 0 to 1, up is where it swells and fades; X, Y is the place on the screen.
  const SHOW = {
    star(c, k, X, Y, t, halo) {
      const at = C().lands.star,
        q = Math.min(1, k / at),
        fall = q * q,
        x = X - (1 - fall) * 120,
        y = Y - (1 - fall) * 260;
      if (k < at) {
        for (let i = 26; i > 0; i--) dot(c, x - i * 2.2, y - i * 4.8, i < 9 ? 3 : 2, 4, `rgba(255,236,176,${(1 - i / 27) * 0.7})`);
        lit(c, () => halo(c, x, y, 34, '#ffe9a8', 0.9));
        dot(c, x - 2, y - 2, 5, 5, '#fffbe6');
      } else {
        const g = (k - at) / (1 - at);
        lit(c, () => halo(c, X, Y - 6, 46 + g * 60, '#ffe9a8', 0.8 * (1 - g)));
      }
    },
    storm(c, k, X, Y, t, halo, up) {
      c.fillStyle = `rgba(18,24,52,${C().dark * up})`;
      c.fillRect(0, 0, G.VW, G.VH);
      for (let i = 0; i < 170; i++) {
        const y = (hash(i, 3) * 470 + t * 300) % 470,
          x = (((hash(i, 2) * 380 - y * 0.35) % 380) + 380) % 380;
        dot(c, x, y, 1, 9, `rgba(214,234,255,${0.62 * up})`);
      }
      for (let i = 0; i < 16; i++) {
        const x = (hash(i, 7) * 400 + t * (120 + 60 * hash(i, 8))) % 400;
        dot(c, x - 40, hash(i, 9) * G.VH + Math.sin(t * 3 + i) * 10, 4, 2, `rgba(190,205,150,${0.6 * up})`);
      }
      const f = (k - C().lands.storm + 0.06) / 0.16; // one slow, soft light. never a flicker
      if (f > 0 && f < 1 && !G.calm) {
        c.fillStyle = `rgba(226,232,255,${C().flash * Math.sin(f * 3.1416)})`;
        c.fillRect(0, 0, G.VW, G.VH);
      }
    },
    whale(c, k, X, Y, t, halo, up) {
      const w = 150,
        x = lerp(-w, G.VW + w, k),
        y = clamp(Y - 95, 70, G.VH * 0.45) + Math.sin(k * 6.28) * 10,
        beat = Math.sin(t * 1.3);
      c.save();
      c.globalAlpha = 0.74 * up;
      c.translate(x, y);
      c.rotate(Math.cos(k * 6.28) * 0.06);
      c.fillStyle = '#4a74b0';
      c.beginPath(); // the long back, the head to the right, the tail lifted
      c.moveTo(98, 4);
      c.bezierCurveTo(88, -30, 24, -40, -24, -18);
      c.quadraticCurveTo(-64, -4, -92, -6 - beat * 8);
      c.quadraticCurveTo(-112, -24 - beat * 12, -126, -22 - beat * 14);
      c.quadraticCurveTo(-112, -6 - beat * 10, -118, 10 - beat * 12);
      c.quadraticCurveTo(-104, 4 - beat * 9, -92, 2 - beat * 8);
      c.quadraticCurveTo(-40, 26, 30, 27);
      c.quadraticCurveTo(88, 27, 98, 4);
      c.fill();
      c.fillStyle = '#c9def0';
      c.beginPath(); // the pale throat
      c.moveTo(97, 6);
      c.quadraticCurveTo(52, 14, 2, 24);
      c.quadraticCurveTo(80, 34, 97, 6);
      c.fill();
      c.fillStyle = '#375a92';
      c.beginPath(); // a slow fin
      c.moveTo(38, 14);
      c.quadraticCurveTo(22, 34 + beat * 8, -4, 44 + beat * 12);
      c.quadraticCurveTo(2, 24, 18, 14);
      c.fill();
      c.fillStyle = '#20345c';
      c.beginPath();
      c.arc(70, 2, 1.8, 0, 7);
      c.fill();
      c.restore();
      for (let i = 0; i < 4; i++) {
        const r = ((t * 0.35 + i / 4) % 1) * 90; // rings of song
        c.strokeStyle = `rgba(190,240,255,${0.35 * up * (1 - r / 90)})`;
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(x + 90, y, r, r * 0.6, 0, -0.8, 0.8);
        c.stroke();
      }
    },
    migration(c, k, X, Y, t, halo, up) {
      lit(c, () => {
        for (let i = 0; i < 34; i++) {
          const settles = i % 3 === 0,
            q = clamp(k * 1.5 - hash(i, 1) * 0.5),
            far = -40 + q * (G.VW + 80),
            y0 = Y - 30 - hash(i, 2) * 150 + Math.sin(t * 1.4 + i) * 8,
            e = settles ? smooth(0.35, 0.95, q) : 0,
            x = lerp(far, X + (hash(i, 4) - 0.5) * 80, e),
            y = lerp(y0, Y - 4 - hash(i, 5) * 34, e);
          halo(c, x, y, 13, i % 2 ? '#ffd98a' : '#a8f0ff', up * 0.85);
          dot(c, x, y, 2, 2, `rgba(255,252,230,${up})`);
        }
      });
    },
    quake(c, k, X, Y, t, halo, up) {
      for (let i = 0; i < 30; i++) {
        const q = (k * 2 + hash(i, 1)) % 1,
          a = Math.sin(q * 3.14) * up,
          r = 3 + hash(i, 4) * 6 + q * 6;
        c.fillStyle = `rgba(222,206,184,${a * 0.42})`;
        c.beginPath();
        c.arc(X + (hash(i, 2) - 0.5) * 130, Y - q * 30 - hash(i, 3) * 6, r, 0, 7);
        c.fill();
        if (i % 3 === 0) dot(c, X + (hash(i, 6) - 0.5) * 110, Y - 70 + q * 72, 2, 2, `rgba(110,88,76,${a})`);
      }
    },
    sprout(c, k, X, Y, t, halo, up) {
      lit(c, () => {
        halo(c, X, Y - 10, 60, '#c8f59a', 0.6 * up);
        for (let i = 0; i < 24; i++) {
          const q = (k * 1.6 + hash(i, 1)) % 1,
            a = q * 7 + i * 2.4;
          dot(c, X + Math.cos(a) * (34 - q * 18), Y - q * 74, 2, 2, `rgba(226,255,170,${Math.sin(q * 3.14) * up})`);
        }
      });
    },
  };
  function draw(c, h, t, gx, oy, halo) {
    if (!now || now.h !== h || now.t < 0) return;
    const k = clamp(now.t / C().lasts[now.kind]);
    SHOW[now.kind](c, k, now.e.x + gx, now.e.y + oy, t, halo, smooth(0, 0.2, k) * (1 - smooth(0.8, 1, k)));
    c.globalAlpha = 1;
  }
  // The gentle trembling of the ground, in art pixels.
  function shake() {
    if (!now || now.kind !== 'quake' || now.t < 0 || G.calm) return 0;
    return Math.round(Math.sin(now.t * 16) * C().shake * Math.sin(clamp(now.t / C().lasts.quake) * 3.1416));
  }
  window.LandEvents = { EARNED, check, update, leave, force, draw, shake, pages, running: () => !!now, playing: () => now && { id: now.e.id, t: now.t, landed: now.landed } };
}
