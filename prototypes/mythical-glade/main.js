'use strict';
// Starts the glade and keeps it running. What each file does is listed in index.html.
const wake = () => {
  G.save = Save.read();
  OpenWorld.start();
  const firstVisit = !G.save.seen,
    awayFor = G.save.seen ? (G.now() - G.save.seen) / 60000 : 0;
  G.owed = !firstVisit; // the time away has not been counted yet: closing the game now must not lose it

  function step(dt) {
    G.clock += dt;
    Input.step();
    const h = G.cur;
    Critters.update(h, dt);
    Eggs.update(dt);
    Finds.update(h, dt);
    const k = dt / CONFIG.mistSeconds;
    G.veil += clamp(G.veilTo - G.veil, -k, k * 1.6);
    if (G.next && G.veil >= 0.999) {
      const id = G.next;
      G.next = null;
      G.veilTo = 0;
      enter(id);
    }
  }
  function enter(id) {
    LandEvents.leave();
    Mysteries.leave();
    const guest = G.held && (G.held.beast || G.held.egg) && G.held.wait ? G.held : null; // a friend or an egg in your hand comes along
    if (G.cur) {
      Critters.finishAll(G.cur.id);
      Finds.tidy(G.cur);
    }
    G.cur = World.build(id);
    G.save.last = id;
    G.held = G.follow = null;
    G.vel = G.velY = 0;
    G.goalX = G.goalY = null;
    G.parts.length = 0;
    G.cam = clamp(G.cur.start[0] - G.VW / 2, 0, W - G.VW);
    G.top = G.home;
    if (guest) {
      if (guest.beast) Critters.bringTo(guest.beast, G.cur);
      G.held = guest;
    }
    Critters.resettle(G.cur, 2);
    if (G.save.sound) Sound.audio();
    UI.timeText();
    UI.goal();
  }
  let last = 0,
    acc = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!G.run || document.hidden) return;
    acc += Math.min(0.1, (ts - last) / 1000);
    last = ts;
    if (acc < 1 / CONFIG.fps - 0.004) return;
    const s = Math.min(acc, 0.08);
    acc = 0;
    step(s);
    Render.draw();
  }

  // Changes how everything is painted. Where things are, and what they do, stays as it is.
  function style(name) {
    if (!name) return Style.name;
    if (!Style.use(name)) return 'Styles: ' + Object.keys(Style.list).join(', ');
    document.body.classList.toggle('smooth', Style.now.smooth);
    Sprites.restyle();
    World.restyle();
    Render.common();
    Render.size();
    if (G.cur) {
      World.build(G.cur.id);
      World.thumb(G.cur.id);
    }
    return Style.name;
  }
  if (!Style.use(Style.first())) Style.use('pixel');
  document.body.classList.toggle('smooth', Style.now.smooth);
  Render.size();
  addEventListener('resize', Render.size);
  Render.common();
  UI.init();
  Summon.init();
  TestRoom.init();
  const first = HABITATS[G.save.last] ? G.save.last : CONFIG.startHabitat;
  enter(first);
  UI.mark(first);
  if (Style.now.res === 1) World.thumb(first);
  else setTimeout(() => World.thumb(first), 120);
  UI.hud();
  requestAnimationFrame(frame);
  if (!G.save.hinted) setTimeout(() => UI.hint(true), 1500);
  // Builds the other habitats a few milliseconds at a time, so that the first one runs smoothly meanwhile.
  const later = Object.keys(HABITATS).filter(h => h !== first);
  later.forEach(World.thumb);
  (function more() {
    if (G.clock < CONFIG.firstPaint && G.run && !document.hidden) return void setTimeout(more, 50); // the first pictures come first
    const id = later[0];
    if (!id) {
      G.owed = false;
      if (!firstVisit) Away.greet(awayFor);
      Save.keep();
      return;
    }
    if (!quietly(World.buildMore, id, CONFIG.buildMs)) {
      World.thumb(id);
      later.shift();
    }
    setTimeout(more, CONFIG.buildGap);
  })();

  // Saves when you leave; when you come back to an open page, the time away counts too.
  let left = 0;
  setInterval(() => {
    if (!document.hidden) Save.keep();
  }, 5000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      Save.keep();
      left = G.now();
    } else if (left) {
      Away.greet((G.now() - left) / 60000);
      left = 0;
    }
  });
  addEventListener('pagehide', () => {
    if (!Save.off) Finds.tidy(G.cur);
    Save.keep();
  });
  // Small pieces of work, one after the other, for a few milliseconds.
  function quietly(work, h, ms = CONFIG.quietMs) {
    const t = performance.now();
    let any = false;
    while (performance.now() - t < ms && work(h)) any = true;
    return any;
  }
  // Paints the next picture a creature here will need, a little at a time, so that nothing stutters later.
  setInterval(() => {
    if (!G.run || document.hidden || G.clock < CONFIG.firstPaint || quietly(World.dressMore, G.cur)) return;
    const next = Critters.herd(G.cur.id)
      .map(b => [b.d.sp, Critters.stageOf(b.d)])
      .concat(Eggs.here(G.cur.id).map(e => [e.sp, 'baby']));
    for (const [sp, stage] of next)
      for (const pose of ['idle', 'walk', 'climb', 'sleep', 'happy', 'eat', 'held', 'settle'].filter(Sprites.knows))
        if (!Sprites.has(sp, stage, pose)) return void Sprites.creature(sp, stage, pose);
    for (const id in World.ready) if (quietly(World.dressMore, World.ready[id])) return; // then the other habitats
  }, 60);

  // ---- for the tools and for testing by hand ----
  const open = r => {
    (G.save.open[G.cur.id] = G.save.open[G.cur.id] || {})[r.id] = 1;
    if (r.ruin) G.save.mist[G.cur.id] = 1;
    r.gone = 1;
  };
  const beast = k =>
    G.save.beasts.map(d => Critters.herd(d.hab).find(b => b.d === d)).find(b => b && (b.d.name === k || b.d.sp === k || b.d.id === k));
  const debug = {
    skip(min) {
      G.save.skew += min * 60000;
      const l = Away.run(min);
      Save.keep();
      UI.hud();
      return l.map(t => t.text);
    }, // jump ahead; returns the summary lines
    give(item, n = 1) {
      Finds.give(item, n);
      return { ...G.save.bag };
    }, // 'berry', 'seed:moonpetal', 'totem:forest', 'light'
    unlock(id = G.cur.id, region) {
      const h = World.build(id),
        was = G.cur;
      G.cur = h;
      h.regions.filter(r => region === undefined || r.id === region || r.i === region).forEach(open);
      G.cur = was;
      Save.keep();
    }, // all regions, or one
    creatures: () =>
      G.save.beasts.map(d => {
        const b = beast(d.id);
        return {
          id: d.id,
          name: d.name,
          sp: d.sp,
          hab: d.hab,
          trait: d.trait,
          bond: d.bond,
          level: Critters.levelOf(d),
          act: b && b.act,
          x: d.x,
          y: d.y,
          love: d.love,
          known: { ...d.known },
        };
      }),
    wild: () =>
      Critters.herd(G.cur.id)
        .filter(b => b.wild)
        .map(b => ({ sp: b.d.sp, x: b.x, y: b.y, act: b.act })),
    add(sp, trait) {
      const id = SPECIES[sp].habitat,
        h = World.build(id),
        p = World.anywhere(h, SPECIES[sp].level);
      const d = Critters.newData(sp, p.x, p.y, { trait });
      delete d.young; // an old friend, as in a save that has been played for days
      Critters.join(d, h);
      Save.keep();
      return d.id;
    },
    bond(who, n) {
      const b = beast(who);
      if (!b) return;
      delete b.d.young;
      Critters.bond(b, n);
    },
    egg(sp) {
      const h = World.build(SPECIES[sp].habitat);
      return Eggs.add(sp, h.id, ...h.start);
    },
    hatch() {
      for (const e of G.save.eggs) e.grow = 1;
    },
    event: k => Finds.force(k),
    moment(who, fact, icon) {
      const b = beast(who);
      b.moment = null;
      b.nextMoment = 0;
      Critters.offer(b, fact, icon || 'light');
    },
    regions: () => G.cur.regions.map(r => ({ id: r.id, name: r.name, lift: r.lift, holds: r.holds, gone: r.gone, box: [r.x0, r.y0, r.x1, r.y1] })),
    after(id, what) {
      // tries out a new place: the same shape as h.after in a habitat
      World.trial[id] = World.build(id).after = what;
    },
    events(id, list) {
      // tries out events: the same shape as h.events in a habitat
      World.trialEvents[id] = World.build(id).events = list;
    },
    beds(id, list) {
      // tries out beds: the same shape as h.beds in a habitat
      World.build(id).beds = list;
      Critters.resettle(World.ready[id], 0);
    },
    landEvent: id => LandEvents.force(id), // plays one now, if its habitat has it
    clue: id => Mysteries.find(id), // looks at one old thing, by its name
    secret: id => Mysteries.secret(id), // opens the shut place of a habitat
    mystery(id, m) {
      // tries out a mystery: the same shape as h.mystery in a habitat
      Mysteries.trial[id] = m;
      Mysteries.place(World.build(id), m);
    },
    finds: () => Finds.shown(G.cur),
    goal: () => Goals.now(),
    beast,
    page: G.toPage,
    look: (x, y) => {
      G.look(x, y);
      G.cam = G.goalX;
      G.top = G.goalY;
      G.goalX = G.goalY = null;
    },
    reset() {
      Save.off = true;
      localStorage.removeItem(Save.KEY);
      location.reload();
    },
  };
  window.glade = {
    go: UI.go,
    style,
    step,
    draw: Render.draw,
    save: G.save,
    debug,
    hour: h => {
      G.hourSet = h;
      G.viewSet = null;
      UI.timeText();
    },
    stop: () => {
      G.run = false;
    },
    pan: (x, y) => {
      G.cam = x;
      G.vel = 0;
      G.goalX = null;
      if (y !== undefined) {
        G.top = y === null ? G.home : y;
        G.velY = 0;
        G.goalY = null;
      }
    },
    jump: id => {
      enter(id);
      UI.mark(id);
      G.veil = G.veilTo = 0;
      G.next = null;
    },
    info: () => ({ id: G.cur.id, cam: G.cam, VW: G.VW, VH: G.VH, S: G.S, top: G.top, home: G.home, veil: G.veil, things: G.cur.things, cur: G.cur }),
  };
  document.getElementById('opening').remove();
};
{
  // The opening picture is shown first; a page in the background gets no frames, so the clock starts it there.
  let woken = false;
  const once = () => {
    if (woken) return;
    woken = true;
    wake();
  };
  requestAnimationFrame(() => setTimeout(once, 0));
  setTimeout(once, 60);
}
