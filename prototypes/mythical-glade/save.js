'use strict';
// Reads, repairs and writes the save. Save.load takes any older or broken text and always gives a full save back.
const Save = {
  KEY: 'mythical-glade',
  VERSION: 2,

  fresh() {
    return {
      v: Save.VERSION,
      light: 0,
      sound: false,
      endless: '', // 'on' or 'off' once chosen in the clock panel; empty means CONFIG.endlessLight
      fastGrow: '', // 'on' or 'off' once chosen in the clock panel; empty means CONFIG.growUp.fast
      visits: 1, // how often you came by: a while away begins a new one
      fog: '', // 'on' or 'off' once chosen in the clock panel; empty means CONFIG.openWorld
      lent: [], // friends that are only there while the fog is off; they wait here while it is on
      handHint: false, // was told once how to pick a friend up
      style: '', // the look chosen in the clock panel; empty means CONFIG.style
      hinted: false,
      seen: 0,
      skew: 0,
      mist: {}, // habitat -> 1: the mist over its ruin is gone (the first version kept only this)
      open: {}, // habitat -> { region id: 1 }
      ruin: {},
      sawRuin: {}, // habitat -> 1: the player has opened the card of its ruin
      changed: {}, // habitat -> 1: the player has been shown what the ruin opened
      pairs: {}, // stones that work together, once found
      land: {}, // events that change the land: id -> 1 earned and waiting, 2 happened
      clues: {}, // habitat -> { clue id: 1 }: old things that were looked at
      secrets: {}, // habitat -> 1: its secret place is open
      landAt: 0, // when the last one happened
      played: 0, // seconds spent in the glade
      sky: {}, // habitat -> { rain: 1, stars: 1, bloom: 1 }: the weather seen there
      rest: {},
      bag: { ...CONFIG.startBag },
      relic: {},
      notes: [],
      found: {},
      wakes: {},
      planted: {},
      totems: {},
      traces: {},
      forage: {},
      burrows: {},
      eggs: [],
      beasts: [],
      wild: {},
      met: {},
      count: 0,
      last: 'forest',
    };
  },

  // text -> save. Unknown fields are kept, wrong ones are replaced, nothing earned is dropped.
  load(text) {
    let old = {};
    try {
      old = JSON.parse(text || '{}');
    } catch (e) {}
    if (!old || typeof old !== 'object' || Array.isArray(old)) old = {};
    const s = { ...old },
      base = Save.fresh();
    for (const k in base) {
      const want = base[k],
        got = old[k];
      const ok = Array.isArray(want)
        ? Array.isArray(got)
        : typeof want === 'object'
          ? got && typeof got === 'object' && !Array.isArray(got)
          : typeof got === typeof want && got === got;
      if (!ok) s[k] = want;
    }
    s.light = Math.max(0, Math.floor(s.light));
    s.v = Save.VERSION;
    const mend = l => l
      .filter(b => b && SPECIES[b.sp])
      .map(b => ({
        trait: 'gentle',
        bond: 0,
        known: {},
        tried: {},
        love: {},
        x: 100,
        y: 380,
        hab: SPECIES[b.sp].habitat,
        ...b,
        name: String(b.name || SPECIES[b.sp].name).slice(0, 12),
      }));
    s.beasts = mend(s.beasts);
    s.lent = mend(s.lent);
    s.eggs = s.eggs.filter(e => e && SPECIES[e.sp]).map(e => ({ warm: 0.5, grow: 0, x: 100, y: 380, hab: SPECIES[e.sp].habitat, taps: 0, ...e }));
    return s;
  },

  read() {
    let t = null;
    try {
      t = localStorage.getItem(Save.KEY);
    } catch (e) {}
    return Save.load(t);
  },
  keep() {
    if (!G.save || Save.off) return;
    if (!G.owed) G.save.seen = G.now();
    try {
      localStorage.setItem(Save.KEY, JSON.stringify(G.save));
    } catch (e) {}
  },
};

// Growing up: d.young is the visit in which a creature came, and is dropped once it may grow. Creatures of older saves have none.
const Growth = {
  fast: () => (G.save.fastGrow ? G.save.fastGrow === 'on' : CONFIG.growUp.fast),
  may: d => d.young === undefined || Growth.fast() || G.save.visits > d.young,
};

// Flower light: what things cost, and whether it runs out. ?light=count in the address always counts it (the tests use this).
const Light = {
  free() {
    if (/[?&]light=count/.test(location.search)) return false;
    return G.save.endless ? G.save.endless === 'on' : CONFIG.endlessLight;
  },
  has: n => Light.free() || G.save.light >= n,
  spend(n) {
    if (!Light.free()) G.save.light -= n;
  },
};
