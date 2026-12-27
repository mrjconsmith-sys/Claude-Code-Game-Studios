'use strict';
// The whole glade open, for testing: no mist anywhere, and one grown friend of every kind.
// Nothing of it reaches the rest of the save: which mists are lifted stays as it was, and the friends that were only
// lent (d.lent) step aside into save.lent when it is switched off, and come back when it is switched on again.
const OpenWorld = {
  // ?light=count in the address always plays the real game (the tests use this).
  on() {
    if (/[?&]light=count/.test(location.search)) return false;
    return G.save.fog ? G.save.fog === 'off' : CONFIG.openWorld;
  },
  // Before the first habitat is built, and after every switch.
  start() {
    if (OpenWorld.on()) OpenWorld.bring();
    else OpenWorld.send();
  },
  bring() {
    const s = G.save,
      grown = sp => s.beasts.some(b => b.sp === sp && Critters.stageOf(b) === 'grown');
    const called = s.eggs.filter(e => e.called); // eggs from the well are for you to place and hatch
    for (const e of s.eggs.splice(0, s.eggs.length, ...called).filter(e => !e.called)) Eggs.quietly(e); // these are yours: they stay when the mist comes back
    const waiting = s.lent.splice(0);
    for (const d of waiting) (grown(d.sp) ? s.lent : s.beasts).push(d);
    for (const sp in SPECIES) {
      if (grown(sp)) continue;
      const d = Critters.newData(sp, null, null); // no place yet: it gets one when its habitat is there
      delete d.young;
      d.lent = 1;
      d.bond = CONFIG.bond.levels[CONFIG.bond.helpAt];
      d.known.trait = 1;
      d.tried[SPECIES[sp].foods[0]] = 2;
      s.beasts.push(d);
    }
  },
  send() {
    const s = G.save;
    s.lent.push(...s.beasts.filter(b => b.lent));
    s.beasts = s.beasts.filter(b => !b.lent);
    if (s.wish && !s.beasts.some(b => b.id === s.wish.id)) s.wish = null;
  },
  // The button in the clock panel.
  turn() {
    Input.letGo();
    for (const id in Critters.herds) Critters.finishAll(id);
    G.save.fog = OpenWorld.on() ? 'on' : 'off';
    OpenWorld.start();
    const open = OpenWorld.on();
    for (const id in World.ready) {
      const h = World.ready[id];
      h.mistGone = open ? 1 : 0;
      Finds.heaps(h);
      Critters.recount(h);
      if (open) continue;
      // nobody and nothing is left standing in the mist
      for (const q of G.save.eggs.concat(Finds.totemsOf(id)).filter(q => q.hab === id && World.mistAt(h, q.x, q.y))) {
        const p = World.nearest(h, q.x, q.y);
        if (p) [q.x, q.y] = [Math.round(p.x), Math.round(p.y)];
      }
    }
    Save.keep();
    UI.hud();
  },
};
