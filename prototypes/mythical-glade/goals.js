'use strict';
// One short line that always names a next step, first for the place you are in. Tapping it looks there.
const Goals = {
  // Every goal the game can show is made here, so that tools/goals.js can measure them all.
  words: {
    ready: () => 'An egg is ready. Tap it.',
    leaves: () => 'Tap the rustling leaves',
    rustle: place => `Something rustles in ${place}`,
    look: ruin => `Look at ${ruin}`,
    restore: ruin => `Restore ${ruin}`,
    save: (ruin, n, of) => `Restore ${ruin}: ${n} of ${of} light`,
    clicked: () => 'See what clicked',
    cold: () => 'The egg is cold. Warm it.',
    hot: () => 'The egg is too warm. Cool it.',
    move: () => 'Move the egg to a place it likes',
    egg: () => 'The egg is growing. Look around.',
    found: place => `Tap the egg in ${place}`,
    guest: () => 'Leave food out for the visitor',
    feed: name => `Offer food to ${name}`,
    bubble: name => `Tap the bubble over ${name}`,
    watch: name => `Watch for a bubble over ${name}`,
    grow: name => `${name} can grow up. Say hello.`,
    wait: name => `${name} will grow by your next visit`,
    mist: mist => `${mist}: the mist can lift`,
    have: (name, food) => `Give your ${food} to ${name}`,
    pick: (name, food) => `Pick ${food} for ${name}`,
    carry: (name, pal) => (name.length + pal.length < 15 ? `Carry ${name} to ${pal}` : `${name} wants to see its best friend`),
    high: name => `${name} wants to go up high`,
    ground: name => `${name} wants to go to open ground`,
    deep: name => `${name} wants to go down deep`,
    light: (n, of) => `Wake flowers: ${n} of ${of} light`,
    flower: () => 'Tap an open flower twice for light',
    trust: name => `Win the trust of ${name}`,
    lead: name => `Go to the mist with ${name}`,
    friends: () => 'Make friends to pass the mist',
    bloom: when => `Wake ${when === 'any' ? '' : when + ' '}flowers for the mist`,
    hour: word => `See the mist in the ${word}`.replace('in the midday', 'at midday').replace('in the dusk', 'at dusk'),
    help: able => `Find one who ${ABLE[able].name}`,
    into: () => 'Look into the mist',
    seek: sp => SPECIES[sp].seek,
    all: () => 'All eight are home. Enjoy the glade.',
  },
  // Flower light is only talked about once there is a friend and a mist to use it on.
  needsLight: () => G.save.beasts.length > 0,
  // A wish that can be granted at this moment, in words that say what it is. Null when it can not.
  wish(h, mine) {
    const s = G.save,
      d = s.wish && mine.find(b => b.id === s.wish.id),
      b = d && Critters.find(d.id);
    if (!b) return null;
    const [k, w] = s.wish.want.split(':');
    if (k === 'food') {
      if (Critters.full(d)) return null;
      const food = FOODS[w].name.toLowerCase(),
        F = s.forage[h.id],
        f = F && F.list.find(f => f.food === w && !World.mistAt(h, f.x, f.y));
      if (s.bag[w]) return { d, text: Goals.words.have(d.name, food) };
      return f ? { d, text: Goals.words.pick(d.name, food), at: [f.x, f.y] } : null;
    }
    if (k === 'friend') {
      const pal = mine.find(q => q.id === d.love.friend);
      return pal ? { d, text: Goals.words.carry(d.name, pal.name) } : null;
    }
    return { d, text: Goals.words[w](d.name) };
  },
  now() {
    const T = Goals.words,
      s = G.save,
      h = G.cur,
      id = h.id,
      mine = s.beasts.filter(b => b.hab === id),
      eggs = s.eggs.filter(e => e.hab === id);
    const on = (text, hab, x, y) => ({ text, hab, x, y }),
      at = b => {
        const c = Critters.find(b.id);
        return c ? [c.x, c.y] : [b.x, b.y];
      },
      mid = r => [clamp((r.x0 + r.x1) / 2, 0, W), (r.y0 + r.y1) / 2];

    const ready = s.eggs.find(e => Eggs.isReady(e));
    if (ready) return on(T.ready(), ready.hab, ready.x, ready.y);
    if (!s.beasts.length && !s.eggs.length) {
      const f = World.ready.forest && World.ready.forest.finds.find(f => f.kind === 'heap');
      if (f) return on(id === 'forest' ? T.leaves() : T.rustle(G.placeName('forest')), 'forest', f.x, f.y);
    }
    // a ruin just found comes before the rest: look at it, then restore it as soon as that is possible
    const ruin = h.ruin.name.replace('The', 'the'),
      clearSky = h.mistGone >= 1, // the whole glade is open: no mist to talk about
      found = !s.ruin[id] && (clearSky || !h.regions.some(r => r.ruin && r.gone < 0.01));
    if (found && !s.sawRuin[id]) return on(T.look(ruin), id, h.ruin.x, h.ruin.y - 40);
    if (found && Light.has(CONFIG.ruinCost)) return on(T.restore(ruin), id, h.ruin.x, h.ruin.y - 40);
    const door = Mysteries.calling(h);
    if (door) return on(T.clicked(), id, ...door);
    const wrong = eggs.find(e => Eggs.feels(e) !== 'right');
    if (wrong) return on(Eggs.feels(wrong) === 'cold' ? T.cold() : T.hot(), id, wrong.x, wrong.y);
    const lost = eggs.find(e => Eggs.likes(h, e) < 2);
    if (lost) return on(T.move(), id, lost.x, lost.y);
    if (eggs.length && !s.beasts.length) return on(T.egg(), id, eggs[0].x, eggs[0].y);
    const guest = Critters.herd(id).find(b => b.wild);
    if (guest) return on(T.guest(), id, guest.x, guest.y);
    const grow = mine.find(Critters.readyToGrow);
    if (grow) return on(T.grow(grow.name), id, ...at(grow));
    const hungry = mine.find(b => !Object.keys(b.tried).length);
    if (hungry) return on(T.feed(hungry.name), id, ...at(hungry));
    const blank = mine.find(b => !Object.keys(b.known).length);
    if (blank) {
      const b = Critters.find(blank.id);
      return on(b && b.moment ? T.bubble(blank.name) : T.watch(blank.name), id, ...at(blank));
    }

    const shut = h.regions.filter(r => !clearSky && !r.home && r.gone < 0.01).sort((a, b) => a.n - b.n),
      can = shut.find(r => Finds.asks(h, r).ok);
    if (can) return on(T.mist(can.name), id, ...mid(can));
    const wish = Goals.wish(h, mine);
    if (wish) return on(wish.text, id, ...(wish.at || at(wish.d)));
    const next = shut[0];
    if (next && next.lift.by === 'light')
      return on(s.light ? T.light(s.light, CONFIG.mistCost) : T.flower(), id);
    const shy = mine.find(b => Critters.levelOf(b) < CONFIG.bond.helpAt && !Critters.ripe(b));
    if (shy) return on(T.trust(shy.name), id, ...at(shy));
    if (!s.ruin[id])
      return on(
        Light.has(CONFIG.ruinCost) ? T.restore(ruin) : T.save(ruin, s.light, CONFIG.ruinCost),
        id,
        h.ruin.x,
        h.ruin.y - 40,
      );
    if (next)
      return on(
        {
          lead: Finds.leader(h) ? T.lead(Finds.leader(h).d.name) : T.friends(),
          bloom: T.bloom(next.lift.when),
          hour: T.hour(next.lift.word),
          help: T.help(ABLE[next.lift.able] ? next.lift.able : 'dig'),
        }[next.lift.by] || T.into(),
        id,
        ...mid(next),
      );
    // everyone still missing: an egg that lies in the open, else the ones from here first, by a time or a place
    const missing = Object.keys(SPECIES)
      .filter(k => !s.beasts.some(b => b.sp === k) && !s.eggs.some(e => e.sp === k))
      .sort((a, b) => (SPECIES[b].habitat === id) - (SPECIES[a].habitat === id));
    for (const k of missing) {
      const land = World.ready[SPECIES[k].habitat],
        f = land && Finds.shown(land).find(f => f.kind === 'egg' && f.what === k);
      if (f) return on(T.found(G.placeName(land.id)), land.id, f.x, f.y);
    }
    if (missing.length) return on(T.seek(missing[0]), SPECIES[missing[0]].habitat);
    const ripe = mine.find(Critters.ripe);
    if (ripe) return on(T.wait(ripe.name), id, ...at(ripe));
    if (s.eggs.length) return on(T.egg(), s.eggs[0].hab, s.eggs[0].x, s.eggs[0].y);
    return on(T.all(), id);
  },
};
