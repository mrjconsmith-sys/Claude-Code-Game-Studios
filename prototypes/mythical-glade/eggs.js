'use strict';
// Eggs: each wants a certain warmth and a certain kind of place. It shows you how it feels; you find it a spot.
{
  const E = () => CONFIG.egg;
  // How warm a place is, 0 cold to 1 hot. Height, hour, water, flowers, a hearth stone and a warm friend all count.
  function warmthAt(h, x, y, hour = G.hour()) {
    const w = CONFIG.warmth,
      lv = World.levelOf(y),
      day = hour > 8 && hour < 18;
    let v = w.habitat[h.id] || 0.5;
    if (lv === 'high') v += w.high;
    if (lv === 'deep') v += w.deep;
    else v += day ? w.day : hour > 20 || hour < 6 ? w.night : 0;
    if (World.nearWater(h, x, y)) v += w.water;
    if (World.flowersNear(h, x, y).length) v += w.flowers;
    if (Finds.totemNear(h.id, x, y, 'warm')) v += w.hearth;
    if ((Critters.herds[h.id] || []).some(b => !b.wild && b.sp.able === 'warm' && Math.hypot(b.x - x, b.y - y) < 60)) v += w.ember;
    return clamp(v, 0.05, 0.98);
  }
  function likes(h, e) {
    // 0, 1 or 2 wishes met
    const want = SPECIES[e.sp].egg;
    let n = World.levelOf(e.y) === want.level ? 1 : 0;
    if (!want.near) n += n;
    else if (want.near === 'water' ? World.nearWater(h, e.x, e.y) : World.flowersNear(h, e.x, e.y).length > 0) n++;
    return n;
  }
  const feels = e => {
    const d = e.warm - SPECIES[e.sp].egg.warm;
    return Math.abs(d) <= E().band ? 'right' : d < 0 ? 'cold' : 'hot';
  };
  const isReady = e => e.grow >= 1;
  const quick = () => OpenWorld.on() && CONFIG.summon.quickSeconds; // while we test nobody waits long
  function speed(h, e) {
    return (feels(e) === 'right' ? 1 : E().poor) * lerp(1, E().likedPlace, likes(h, e) / 2) * (Pairs.near(h, e.x, e.y, 'calm+warm') ? CONFIG.pair.eggSpeed : 1);
  }

  function grow(h, e, seconds, away) {
    const at = warmthAt(h, e.x, e.y),
      k = 1 - Math.exp(-E().drift * seconds);
    e.warm = lerp(e.warm, at, k);
    let v = speed(h, e);
    if (away) v = Math.max(v, CONFIG.creature.awayCaredFor); // kind to eggs left alone
    if (quick()) v = Math.max(v, (E().minutes * 60) / quick());
    const was = isReady(e);
    e.grow = Math.min(1, e.grow + (v * seconds) / (E().minutes * 60));
    if (!was && isReady(e)) {
      e.told = 0;
      Save.keep();
      return true;
    }
    return false;
  }
  let clock = 0;
  function update(dt) {
    if ((clock += dt) < 0.5) return;
    const s = clock;
    clock = 0;
    for (const e of G.save.eggs) {
      const h = World.ready[e.hab];
      if (!h || (G.held && G.held.egg === e)) continue;
      if (grow(h, e, s)) UI.say(`The egg in ${G.placeName(h.id)} is ready. Tap it.`, 5200);
    }
  }
  // What an egg asks for right now: one thing. do: 'tap' | 'warm' | 'cool' | 'move' | 'wait'.
  function next(h, e) {
    if (isReady(e)) return { do: 'tap', title: 'It is ready', text: 'Tap the egg to help it out.' };
    const f = feels(e),
      want = SPECIES[e.sp].egg,
      lv = World.levelOf(e.y);
    if (f === 'cold') return { do: 'warm', title: 'It is cold', text: 'Warm it with your hands.' };
    if (f === 'hot') return { do: 'cool', title: 'It is too warm', text: 'Blow on it to cool it.' };
    if (likes(h, e) === 2) return { do: 'wait', title: 'It is happy here', text: 'It is growing. You can look around while you wait.' };
    const to =
      lv !== want.level
        ? { high: 'up to a high place', deep: 'down into the dark', ground: lv === 'high' ? 'down to open ground' : 'up into the daylight' }[want.level]
        : want.near === 'water'
          ? 'closer to water'
          : 'closer to flowers';
    return { do: 'move', title: 'It is warm and cosy', text: `Hold the egg and drag it ${to}.` };
  }
  const leanOf = (h, e) => {
    const want = SPECIES[e.sp].egg.level,
      lv = World.levelOf(e.y);
    if (lv === want) return 0;
    return want === 'high' || (lv === 'deep' && want === 'ground') ? -1 : 1;
  };
  function rub(e, way) {
    e.warm = clamp(e.warm + way * E().touch, 0.02, 0.98);
    e.shake = 1;
    Sound.chime(way > 0 ? 2 : 0, 0.6);
    G.burst(e.x, e.y - 12, way > 0 ? '#ffb066' : '#cfeaff', 7, { up: way > 0 ? 1 : 0.3, w: 14, glow: way > 0 });
    Save.keep();
  }
  function tap(e) {
    if (!isReady(e)) {
      e.shake = 1;
      Sound.chime(1, 0.5);
      return UI.eggSheet(e);
    }
    e.taps = (e.taps || 0) + 1;
    e.shake = 1.6;
    Sound.chime(e.taps);
    G.burst(e.x, e.y - 10, '#fff2cc', 10, { v: 2, up: 1.4 });
    if (e.taps >= E().taps) hatch(e);
  }
  // Hatches without any fuss: used when the whole glade is opened for testing.
  function quietly(e) {
    G.save.met[e.sp] = 1;
    G.save.beasts.push(Critters.newData(e.sp, e.x, e.y, { hab: e.hab }));
  }
  function hatch(e) {
    const h = World.build(e.hab);
    G.save.eggs.splice(G.save.eggs.indexOf(e), 1);
    const n = likes(h, e),
      d = Critters.newData(e.sp, e.x, e.y, { hab: e.hab, trait: null });
    d.bond = n; // a well kept egg starts out fonder of you
    const b = Critters.join(d, h);
    b.act = 'happy';
    b.pose = 'happy';
    b.t = 6;
    b.nextMoment = 9;
    b.stir = 240; // too much to see to go straight to bed, even at the wrong hour
    G.burst(e.x, e.y - 10, '#fff2cc', 40, { w: 20, v: 3, up: 2.2, glow: true });
    [0, 2, 3, 5].forEach((c, i) => setTimeout(() => Sound.chime(c), i * 140));
    UI.nameSheet(b, `${/^[AEIOU]/.test(b.sp.name) ? 'An' : 'A'} ${b.sp.name} has hatched.`);
    Save.keep();
  }
  function add(sp, hab, x, y) {
    const h = World.build(hab),
      q = World.nearest(h, x, y, { all: true }) || { x, y };
    const at = World.freeSpot(h, q);
    const e = {
      id: 'e' + ++G.save.count,
      sp,
      hab,
      x: Math.round(at.x),
      y: Math.round(at.y),
      warm: SPECIES[sp].egg.warm + (SPECIES[sp].egg.warm > 0.4 ? -1 : 1) * E().found,
      grow: 0,
      taps: 0,
    };
    G.save.eggs.push(e);
    G.save.met[sp] = G.save.met[sp] || 0;
    Save.keep();
    return e;
  }
  // Eggs that lie on top of each other, in an older save, move apart.
  function apart(h) {
    here(h.id).forEach((e, i, l) => {
      if (!l.slice(0, i).some(o => Math.abs(o.x - e.x) < CONFIG.apart.egg && Math.abs(o.y - e.y) < CONFIG.apart.above)) return;
      const q = World.freeSpot(h, e, e);
      [e.x, e.y] = [Math.round(q.x), Math.round(q.y)];
    });
  }
  const here = id => G.save.eggs.filter(e => e.hab === id);

  function draw(c, e, gx, oy) {
    const p = Sprites.egg(e.sp),
      h = G.cur,
      t = G.clock;
    e.shake = (e.shake || 0) * 0.9;
    const f = feels(e),
      ready = isReady(e);
    const wob =
        Math.sin(t * 38) * e.shake * 2 +
        (ready
          ? Math.sin(t * 20) * (t % 2 < 0.5 ? 1.4 : 0)
          : f === 'cold'
            ? Math.sin(t * 34) * (t % 3 < 0.6 ? 0.8 : 0)
            : f === 'hot'
              ? Math.sin(t * 3) * 2
              : 0),
      lean = leanOf(h, e) * (t % 4 < 1.4 ? 1 : 0);
    const x = Math.round(e.x - Style.w(p) / 2 + wob + gx),
      y = Math.round(e.y - Style.h(p) + 2 + oy + (lean < 0 ? -2 : lean > 0 ? 1 : 0));
    c.fillStyle = 'rgba(60,40,40,.35)';
    c.fillRect(Math.round(e.x) - 8 + gx, Math.round(e.y) - 1 + oy, 16, 3);
    c.drawImage(p, x, y);
    if (ready) {
      c.fillStyle = '#4b3340';
      const n = 3 + (e.taps || 0) * 3;
      for (let i = 0; i < n; i++) c.fillRect(x + 3 + i, (y + Style.h(p) * 0.45 + (i % 2) * 2) | 0, 1, 2);
    }
  }
  window.Eggs = { apart, quietly, warmthAt, likes, feels, isReady, grow, update, next, rub, tap, hatch, add, here, draw, leanOf };
}
