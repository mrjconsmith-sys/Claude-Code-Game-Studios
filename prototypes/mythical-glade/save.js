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
      style: '', // the look chosen in the clock panel; empty means CONFIG.style
      hinted: false,
      seen: 0,
      skew: 0,
      mist: {}, // habitat -> 1: the mist over its ruin is gone (the first version kept only this)
      open: {}, // habitat -> { region id: 1 }
      ruin: {},
      changed: {}, // habitat -> 1: the player has been shown what the ruin opened
      pairs: {}, // stones that work together, once found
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
    s.beasts = s.beasts
      .filter(b => b && SPECIES[b.sp])
      .map(b => ({
        trait: 'gentle',
        bond: 0,
        known: {},
        love: {},
        x: 100,
        y: 380,
        hab: SPECIES[b.sp].habitat,
        ...b,
        name: String(b.name || SPECIES[b.sp].name).slice(0, 12),
      }));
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
    G.save.seen = G.now();
    try {
      localStorage.setItem(Save.KEY, JSON.stringify(G.save));
    } catch (e) {}
  },
};
