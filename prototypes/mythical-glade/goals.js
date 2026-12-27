'use strict';
// One short line that always names a next step, first for the place you are in. Tapping it looks there.
const Goals = {
  // Flower light is only talked about once there is a friend and a mist to use it on.
  needsLight: () => G.save.beasts.length > 0,
  now() {
    const s = G.save,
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
    if (ready) return on('An egg is ready. Tap it.', ready.hab, ready.x, ready.y);
    if (!s.beasts.length && !s.eggs.length) {
      const f = World.ready.forest && World.ready.forest.finds.find(f => f.kind === 'heap');
      if (f) return on(id === 'forest' ? 'Tap the rustling leaves' : `Something rustles in ${G.placeName('forest')}`, 'forest', f.x, f.y);
    }
    const wrong = eggs.find(e => Eggs.feels(e) !== 'right');
    if (wrong) return on(Eggs.feels(wrong) === 'cold' ? 'The egg is cold. Warm it.' : 'The egg is too warm. Cool it.', id, wrong.x, wrong.y);
    const lost = eggs.find(e => Eggs.likes(h, e) < 2);
    if (lost) return on('Move the egg to a place it likes', id, lost.x, lost.y);
    if (eggs.length && !s.beasts.length) return on('The egg is growing. Look around.', id, eggs[0].x, eggs[0].y);
    const guest = Critters.herd(id).find(b => b.wild);
    if (guest) return on('Leave food out for the visitor', id, guest.x, guest.y);
    const hungry = mine.find(b => !Object.keys(b.tried).length);
    if (hungry) return on(`Give ${hungry.name} something to eat`, id, ...at(hungry));
    const blank = mine.find(b => !Object.keys(b.known).length);
    if (blank) return on(`Watch ${blank.name}. What is it like?`, id, ...at(blank));

    const shut = h.regions.filter(r => !r.home && r.gone < 0.01).sort((a, b) => a.n - b.n),
      can = shut.find(r => Finds.asks(h, r).ok);
    if (can) return on(`${can.name}: the mist can lift`, id, ...mid(can));
    const wish = s.wish && mine.find(b => b.id === s.wish.id);
    if (wish) return on(`${wish.name} wishes for something`, id, ...at(wish));
    const next = shut[0];
    if (next && next.lift.by === 'light')
      return on(s.light ? `Wake flowers: ${s.light} of ${CONFIG.mistCost} light` : 'Tap an open flower twice for light', id);
    const shy = mine.find(b => Critters.levelOf(b) < CONFIG.bond.helpAt);
    if (shy) return on(`Win the trust of ${shy.name}`, id, ...at(shy));
    if (!s.ruin[id])
      return on(
        `Restore ${h.ruin.name.replace('The', 'the')}${!Light.has(CONFIG.ruinCost) ? `: ${s.light} of ${CONFIG.ruinCost} light` : ''}`,
        id,
        h.ruin.x,
        h.ruin.y - 40,
      );
    if (next)
      return on(
        {
          lead: 'Lead a friend to the mist',
          bloom: `Wake ${next.lift.when} flowers for the mist`,
          hour: `See the mist in the ${next.lift.word}`.replace('in the midday', 'at midday').replace('in the dusk', 'at dusk'),
          help: `Find one who ${(ABLE[next.lift.able] || ABLE.dig).name}`,
        }[next.lift.by] || 'Look into the mist',
        id,
        ...mid(next),
      );
    const sp = Object.keys(SPECIES).find(k => !s.beasts.some(b => b.sp === k));
    if (sp) return on(`Someone new lives in ${G.placeName(SPECIES[sp].habitat)}`, SPECIES[sp].habitat);
    return on('All eight are home. Enjoy the glade.', id);
  },
};
