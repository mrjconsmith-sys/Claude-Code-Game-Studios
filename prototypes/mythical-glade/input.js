'use strict';
// Touch and keys. A quick swipe looks around, a tap says hello, holding something for a moment picks it up.
{
  const cv = G.$('view'),
    px = () => G.VW / cv.getBoundingClientRect().width; // art pixels per screen pixel
  let ptr = null,
    holding = 0,
    lastTap = { t: 0, x: 0, y: 0 };

  // ---- what is under a finger ----
  function targets(wx, wy) {
    // everything small that can be tapped, nearest first
    const h = G.cur,
      reach = Math.max(12, CONFIG.touch.reach * px()),
      l = [],
      add = (kind, q, x, y, r, bonus = 0) => {
        const d = Math.hypot(x - wx, y - wy) / r;
        if (d < 1) l.push({ kind, q, d: d - bonus });
      };
    for (const b of Critters.herd(h.id)) {
      if (b.gone && !b.moment && !b.under) continue;
      const s = Sprites.creature(b.d.sp, Critters.stageOf(b.d), b.pose);
      add('beast', b, b.x, b.gone ? b.y - 5 : b.y - b.hop - s.foot * 0.42, Math.max(reach, s.foot * 0.6), 0.25);
      if (b.moment) add('beast', b, b.x, Critters.headOf(b) - 14, reach, 0.5);
    }
    for (const e of Eggs.here(h.id)) add('egg', e, e.x, e.y - 9, reach, 0.25);
    for (const f of Finds.shown(h)) add('find', f, f.x, f.y - 8, reach, 0.1);
    for (const c of h.clues || []) add('clue', c, c.x, c.y - c.up / 2, Math.max(reach, c.up * 0.6), 0.15);
    const F = G.save.forage[h.id];
    if (F) for (const f of F.list) add('food', f, f.x, f.y - 7, reach);
    for (const t of Finds.totemsOf(h.id)) add('totem', t, t.x, t.y - 9, reach);
    for (const q of h.things) if (q.flower && !World.mistAt(h, q.x, q.y)) add('flower', q, q.x, q.y - FLOWERS[q.flower].h + 2, Math.max(17, reach));
    return l.filter(t => t.kind === 'beast' || !World.mistAt(h, t.q.x, t.q.y - 4)).sort((a, b) => a.d - b.d);
  }
  function thingAt(wx, wy) {
    const h = G.cur;
    for (let i = h.things.length; i--;) {
      const q = h.things[i];
      if (q.flower || (!q.tap && !q.ruin) || (q.deep !== undefined && q.deep !== World.isDeep(wy))) continue;
      const lx = (wx - q.x + q.w / 2) | 0,
        ly = (wy - q.y + q.h) | 0;
      if (lx < 0 || ly < 0 || lx >= q.w || ly >= q.h) continue;
      if (q.ruin ? Math.abs(wx - q.x) < 36 && ly > 26 : q.px.has(lx + q.px.ox, ly + q.px.oy)) return q;
    }
    return null;
  }

  // ---- tapping ----
  function tap(cx, cy) {
    const [wx, wy] = G.toWorld(cx, cy),
      h = G.cur,
      now = performance.now(),
      twice = now - lastTap.t < CONFIG.doubleTapMs && Math.hypot(cx - lastTap.x, cy - lastTap.y) < 34,
      first = lastTap.on;
    lastTap = { t: twice ? 0 : now, x: cx, y: cy };
    if (UI.naming()) return; // only its own button closes the naming card
    UI.closeSheet();
    let t = targets(wx, wy)[0];
    if (twice && first && first.kind === 'flower') t = first;
    // straight on a shut door: flowers and food in front of it do not get in the way
    if (t && !['beast', 'clue'].includes(t.kind) && !World.mistAt(h, wx, wy) && Mysteries.doorAt(h, wx, wy)) return Mysteries.knock(h);
    lastTap.on = t;
    if (t) {
      if (t.kind === 'beast') return Critters.greet(t.q);
      if (t.kind === 'egg') return Eggs.tap(t.q);
      if (t.kind === 'food') return Finds.pickFood(h, t.q);
      if (t.kind === 'clue') return Mysteries.take(h, t.q);
      if (t.kind === 'find') return Finds.take(h, t.q);
      if (t.kind === 'totem') return UI.totemSheet(t.q);
      return flower(t.q, twice);
    }
    const r = World.mistAt(h, wx, wy);
    if (r) return UI.mistSheet(r, wx, wy);
    if (Mysteries.doorAt(h, wx, wy, CONFIG.touch.reach * px())) return Mysteries.knock(h);
    const q = thingAt(wx, wy);
    if (!q) {
      if (h.isWater(wx, wy)) {
        G.burst(wx, wy, '#dffcff', 9, { v: 1.8, up: 1.1, g: 0.06 });
        Sound.chime(0, 0.5);
      }
      return;
    }
    if (q.ruin) return UI.ruinSheet();
    touch(q, wx, wy);
  }
  function flower(q, twice) {
    const F = FLOWERS[q.flower],
      s = G.save;
    q.shake = 0.6;
    if (!twice) return UI.nudge();
    if (Render.resting(q)) return UI.say(`This ${F.name.toLowerCase()} is resting. Its light comes back soon.`);
    if (G.viewSet !== null && q.open >= 0.7 && Render.openNow(q) < 0.7)
      return UI.say('You are only looking at another hour. Go back to the real time to wake it.');
    if (Render.openNow(q) < 0.7) return UI.say(F.by === 'day' ? `${F.name} is asleep. It opens with the sun.` : `${F.name} is asleep. It opens after dark.`);
    q.spin = 1.05;
    s.rest[q.key] = G.now() + Finds.flowerRest(G.cur, q) * 1000 + 1000;
    s.light += 1 + (Pairs.near(G.cur, q.x, q.y, 'bloom+food') ? CONFIG.pair.extraLight : 0);
    const w = (s.wakes[G.cur.id] = s.wakes[G.cur.id] || {});
    w[F.by] = (w[F.by] || 0) + 1;
    UI.hint(false);
    G.burst(q.x, q.y - F.h, F.spark, 22, { v: 2.4, up: 1.7, glow: true });
    Sound.chime(s.light % 6);
    UI.fly(q.x, q.y - F.h, 'light', () => UI.hud(true), F.spark);
    Critters.flowerWoken(G.cur, q);
    Save.keep();
  }
  function touch(q, wx, wy) {
    // leaves fall, crystals ring
    q.shake = 1;
    const b = G.burst,
      c = Sound.chime;
    if (q.tap === 'leaves') b(wx, wy, q.leaf || G.cur.leaf, 9, { w: 26, h: 14, up: 0.1, g: 0.012, v: 0.8 });
    else if (q.tap === 'snow') b(wx, wy, '#ffffff', 18, { w: 24, up: 0.1, g: 0.04 });
    else if (q.tap === 'spores') {
      b(q.x, q.y - 18, q.halo ? q.halo[3] : '#9cf0dc', 20, { w: 22, up: 1, g: -0.004, glow: true });
      c(3, 0.7);
    } else if (q.tap === 'crystal') {
      b(q.x, q.y - 22, q.halo ? q.halo[3] : '#d8f4ff', 12, { w: 16, glow: true });
      c(5, 0.9);
      setTimeout(() => c(2, 0.6), 120);
    } else b(wx, wy, '#cbb8a4', 5, { up: 0.3, g: 0.06 });
  }

  // ---- carrying ----
  function pick(what) {
    letGo();
    G.save.handHint = true;
    G.held = { ...what, cx: 0, cy: 0 };
    if (navigator.vibrate)
      try {
        navigator.vibrate(12);
      } catch (e) {}
    UI.closeSheet();
    Sound.chime(1, 0.5);
  }
  function carry(cx, cy) {
    const q = G.held;
    q.cx = cx;
    q.cy = cy;
    [q.x, q.y] = G.toWorld(cx, cy - 24);
    q.to = World.nearest(G.cur, q.x, q.y + 10);
  }
  // ---- in the hand without a finger on it: it hangs in the view, and the land moves under it ----
  function take(b) {
    const from = { hab: b.d.hab, x: b.x, y: b.y, bed: b.d.bed, nest: b.inBed };
    pick({ beast: b, wait: true, from });
    b.route = b.fly = b.then = null;
    b.gone = 0;
    G.follow = null;
    wait();
    UI.hand(b);
  }
  // An egg goes the same way. known: it lay on the land already, so it can be put back.
  function takeEgg(e, known) {
    pick({ egg: e, wait: true, fresh: !known, from: { hab: e.hab, x: e.x, y: e.y } });
    G.follow = null;
    wait();
    UI.hand(null, e);
  }
  // Where it hangs while it waits.
  function wait() {
    const q = G.held;
    q.drag = false;
    q.x = G.cam + G.VW / 2;
    q.y = G.top + G.VH * CONFIG.put.high;
    q.to = World.nearest(G.cur, q.x, q.y + 10);
  }
  // An egg can not be left where it is crowded already.
  function noRoom(q) {
    if (!q.egg || !Summon.full(G.cur.id, q.egg) || q.from.hab === G.cur.id) return false;
    UI.say(`${HABITATS[G.cur.id].label} is full and happy. Try another habitat for this egg.`, 4600, true);
    return true;
  }
  function setDown(x, y) {
    const q = G.held;
    if (!q || !q.wait || G.next) return;
    if (noRoom(q)) return;
    if (x !== undefined) [q.x, q.y, q.to] = [x, y - 10, World.nearest(G.cur, x, y)];
    drop(true);
  }
  function putBack(always) {
    const q = G.held;
    if (!q || !q.wait || (G.next && always !== true)) return;
    G.held = null;
    UI.hand(null);
    const h = World.build(q.from.hab);
    if (q.egg) {
      [q.egg.hab, q.egg.x, q.egg.y] = [q.from.hab, q.from.x, q.from.y];
      return Save.keep();
    }
    if (q.beast.d.hab !== h.id) Critters.bringTo(q.beast, h);
    q.beast.d.bed = q.from.bed;
    const { nest } = q.from; // lifted out of its nest, it goes back in, unless somebody else lies there now
    if (nest && !Critters.herd(h.id).some(b => b !== q.beast && b.nest === nest)) Critters.layIn(q.beast, h, nest, CONFIG.bed.back);
    else Critters.settle(q.beast, h, q.from.x, q.from.y);
    Save.keep();
  }
  // Nothing may stay in the hand: something else begins.
  function letGo() {
    if (!G.held || !G.held.wait) return;
    if (G.held.egg && (G.next || Summon.full(G.cur.id, G.held.egg))) putBack(true);
    else setDown();
  }
  function drop(ok) {
    const q = G.held,
      h = G.cur;
    if (q && q.wait && (!ok || noRoom(q))) return wait();
    G.held = null;
    UI.hand(null);
    if (!q || !ok) return;
    const p = q.to;
    if (q.beast) {
      Critters.setDown(q.beast, h, q.to ? q.to.x : q.x, q.to ? q.to.y : q.y + 10);
      Finds.led(h, q.beast);
    } else if (q.egg && p) {
      const at = World.freeSpot(h, p, q.egg); // never on top of another one
      q.egg.hab = h.id;
      q.egg.x = Math.round(at.x);
      q.egg.y = Math.round(at.y);
      q.egg.shake = 1;
      UI.eggSheet(q.egg);
      Save.keep();
    } else if (q.totem && p) {
      q.totem.x = Math.round(p.x);
      q.totem.y = Math.round(p.y);
      Save.keep();
    } else if (q.item) Finds.putDown(h, q.item, q.x, q.y + 8);
  }
  function begin(e) {
    if (G.held && G.held.wait) {
      // a finger on the friend in your hand takes it along; anywhere else moves the land
      const [x, y] = G.toWorld(e.clientX, e.clientY);
      G.held.drag = Math.hypot(x - G.held.x, y - G.held.y + 8) < Math.max(26, CONFIG.touch.reach * px());
      return;
    }
    const t = targets(...G.toWorld(e.clientX, e.clientY)).find(
      t => (t.kind === 'beast' && !t.q.wild && !t.q.work && !t.q.gone) || (t.kind === 'egg' && !Eggs.isReady(t.q)) || t.kind === 'totem',
    );
    clearTimeout(holding);
    if (UI.naming()) return;
    if (t)
      holding = setTimeout(() => {
        if (!ptr || ptr.moved > CONFIG.touch.slop) return;
        pick({ [t.kind]: t.q });
        carry(ptr.last, ptr.lastY);
        ptr.moved = 99;
      }, CONFIG.touch.holdMs);
  }
  cv.addEventListener('pointerdown', e => {
    if (ptr) return;
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, lastY: e.clientY, moved: 0 };
    G.vel = G.velY = 0;
    G.goalX = G.goalY = null;
    G.follow = null;
    Finds.quietReveal(); // your finger decides where to look
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (x) {}
    if (G.save.sound) Sound.audio();
    begin(e);
  });
  cv.addEventListener('pointermove', e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const k = px(),
      dx = (e.clientX - ptr.last) * k,
      dy = (e.clientY - ptr.lastY) * k;
    ptr.last = e.clientX;
    ptr.lastY = e.clientY;
    ptr.moved = Math.max(ptr.moved, Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y));
    if (G.held && !G.held.wait) return carry(e.clientX, e.clientY);
    if (ptr.moved <= CONFIG.touch.slop) return;
    if (G.held && G.held.drag) return carry(e.clientX, e.clientY);
    clearTimeout(holding);
    const outX = G.cam < 0 || G.cam > W - G.VW,
      outY = G.top < CONFIG.highest || G.top > CONFIG.lowest - G.VH;
    G.cam -= dx * (outX ? 0.35 : 1);
    G.vel = -dx;
    G.top -= dy * (outY ? 0.35 : 1);
    G.velY = -dy;
    ptr.at = performance.now();
  });
  const up = e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    clearTimeout(holding);
    const p = ptr;
    ptr = null;
    if (G.held && !G.held.wait) return drop(e.type === 'pointerup');
    if (G.held && G.held.drag && p.moved > CONFIG.touch.slop) return drop(e.type === 'pointerup');
    if (G.held && p.moved <= CONFIG.touch.slop) {
      if (e.type !== 'pointerup' || G.veil > 0.4) return;
      if (G.held.drag) setDown(); // a tap on the friend itself: right here
      else setDown(...G.toWorld(e.clientX, e.clientY));
      return;
    }
    if (p.moved <= CONFIG.touch.slop && e.type === 'pointerup' && G.veil < 0.4) tap(e.clientX, e.clientY);
    else if (performance.now() - (p.at || 0) > 90) G.vel = G.velY = 0;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('dblclick', e => e.preventDefault());
  cv.addEventListener('contextmenu', e => e.preventDefault());
  // Something dragged out of the bag. Swiping sideways scrolls the bag, pulling up takes the item out.
  function fromBag(el, item, tapped) {
    let s = null;
    el.addEventListener('pointerdown', e => {
      s = { x: e.clientX, y: e.clientY };
      try {
        el.setPointerCapture(e.pointerId);
      } catch (x) {}
    });
    el.addEventListener('pointermove', e => {
      if (!s) return;
      if (!G.held && s.y - e.clientY > 14) {
        pick({ item });
        UI.bag(false);
      }
      if (G.held) carry(e.clientX, e.clientY);
    });
    const end = e => {
      if (!s) return;
      const was = G.held,
        still = Math.hypot(e.clientX - s.x, e.clientY - s.y) < 10;
      s = null;
      if (was) return drop(e.type === 'pointerup');
      if (still && e.type === 'pointerup') tapped();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  addEventListener('keydown', e => {
    if (e.target.matches('input')) return;
    const k = e.key;
    if (k === 'Escape') {
      putBack();
      UI.closeSheet();
      UI.bag(false);
      Journal.close();
    }
    if (k === 'ArrowLeft') G.vel = -6;
    if (k === 'ArrowRight') G.vel = 6;
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      G.goalY = null;
      G.velY = k === 'ArrowUp' ? -8 : 8;
    }
    const i = '1234'.indexOf(k);
    if (i >= 0) UI.go(Object.keys(HABITATS)[i]);
  });
  cv.addEventListener(
    'wheel',
    e => {
      G.follow = null;
      G.goalX = G.goalY = null;
      G.velY = clamp(e.deltaY * 0.12, -14, 14);
      G.vel = clamp(e.deltaX * 0.12, -14, 14);
    },
    { passive: true },
  );

  // Moves the view each step: glides after a swipe, springs back at the edges, follows a carried thing.
  function step() {
    const f = CONFIG.drag,
      limX = W - G.VW,
      lo = CONFIG.highest,
      hi = CONFIG.lowest - G.VH + UI.lift(); // a panel may push the view past the lower edge, which lies behind it
    if (G.held && G.held.wait && !(G.held.drag && ptr && ptr.moved > CONFIG.touch.slop)) wait();
    else if (G.held && G.held.cx !== undefined) {
      const r = cv.getBoundingClientRect(),
        t = CONFIG.touch,
        q = G.held;
      let mx = 0,
        my = 0;
      if (q.cx < r.left + t.edge) mx = -1;
      if (q.cx > r.right - t.edge) mx = 1;
      if (q.cy < r.top + t.edge * 3.6) my = -1;
      if (q.cy > r.bottom - t.edge * 3.4) my = 1;
      if (mx || my) {
        G.cam = clamp(G.cam + mx * t.edgeSpeed, 0, limX);
        G.top = clamp(G.top + my * t.edgeSpeed, lo, hi);
        carry(q.cx, q.cy);
      }
      return;
    }
    if (ptr) return;
    if (G.follow) {
      if (!G.follow.route && !G.follow.fly) G.follow = null;
      else G.look(G.follow.x, G.follow.y - 10);
    }
    if (G.goalX !== null) {
      G.cam += (G.goalX - G.cam) * 0.12;
      if (Math.abs(G.goalX - G.cam) < 0.6) {
        G.cam = G.goalX;
        G.goalX = null;
      }
    } else {
      G.cam += G.vel;
      G.vel *= f.friction;
      if (G.cam < 0) G.cam -= G.cam * f.edgeSpring;
      else if (G.cam > limX) G.cam += (limX - G.cam) * f.edgeSpring;
      if (G.cam > -0.4 && G.cam < 0) G.cam = 0;
    }
    if (G.goalY !== null) {
      G.top += (G.goalY - G.top) * 0.12;
      if (Math.abs(G.goalY - G.top) < 0.6) {
        G.top = G.goalY;
        G.goalY = null;
      }
    } else {
      G.top += G.velY;
      G.velY *= f.friction;
      if (G.top < lo) G.top += (lo - G.top) * f.edgeSpring;
      else if (G.top > hi) G.top += (hi - G.top) * f.edgeSpring;
    }
  }
  window.Input = { take, takeEgg, setDown, putBack, letGo, step, targets, fromBag, tap };
}
