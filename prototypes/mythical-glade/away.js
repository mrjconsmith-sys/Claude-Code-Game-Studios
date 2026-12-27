'use strict';
// What went on while you were gone. Always kind: eggs keep growing, friends leave gifts, nothing is lost.
const Away = {
  // Plays `minutes` in one go and returns a few short lines about them, best news first: { text, at }.
  // at: { hab, x, y } is something that stands on the land because of it.
  run(minutes) {
    const s = G.save,
      m = Math.min(minutes, CONFIG.away.most),
      news = [],
      small = [],
      gifts = [];
    if (minutes >= CONFIG.growUp.awayMinutes) s.visits++;
    for (const e of s.eggs) {
      const h = World.build(e.hab);
      for (let left = m * 60, was = Eggs.isReady(e); left > 0; left -= 60)
        if (Eggs.grow(h, e, Math.min(60, left), true) && !was) news.push({ text: `The egg in ${G.placeName(h.id)} is ready to hatch.`, at: e });
    }
    for (const d of s.beasts) {
      const lv = Critters.levelOf(d),
        h = World.build(d.hab),
        b = Critters.find(d.id) || Critters.herd(d.hab).find(b => b.d === d);
      if (!b) continue;
      if (lv >= CONFIG.bond.giftsAt && gifts.length < CONFIG.away.gifts && (d.gift = (d.gift || 0) + m) >= CONFIG.away.giftEvery) {
        d.gift = 0;
        gifts.push([b, G.any([d.love.food, 'glowcap', ...STORY[d.hab].foods, ...(lv >= CONFIG.bond.soloAt ? ['seed:' + h.day, 'seed:' + h.night] : [])])]);
      }
      if (lv >= CONFIG.bond.soloAt) {
        const T = s.traces[d.hab],
          f = T && T.list.find(f => f.able === b.sp.able);
        if (f) {
          // what it brought up lies where it worked
          T.list = T.list.filter(q => q !== f);
          const did = { dig: 'dug', dive: 'dived', glide: 'flew', tunnel: 'tunnelled' }[b.sp.able] || 'worked';
          news.push({ text: `${d.name} ${did} alone and left you what it found.`, at: Away.leave(h, d, Light.free() ? 'seed:' + h.day : 'light:' + CONFIG.away.workLight, f) });
        }
      }
      const pal = s.beasts.find(q => q.id === d.love.friend && q.hab === d.hab);
      if (pal && !small.some(t => t.text.includes(d.name))) small.push({ text: `${d.name} and ${pal.name} kept each other company.` });
    }
    for (const id in World.ready) {
      Finds.grow(World.ready[id]);
      Critters.resettle(World.ready[id], m < 3 ? 0 : m);
    }
    // someone always leaves a little something, unless an older gift still lies there
    if (m >= CONFIG.away.from && s.beasts.length && !gifts.length && !news.some(t => t.at)) {
      const old = Object.entries(s.traces).flatMap(([hab, T]) => T.list.filter(f => f.kind === 'gift').map(f => ({ ...f, hab })))[0],
        d = s.beasts.find(d => d.hab === G.cur.id) || s.beasts[0],
        b = Critters.herd(d.hab).find(b => b.d === d);
      if (old) news.push({ text: `The gift from ${old.from} is still waiting.`, at: old });
      else if (b) gifts.push([b, G.any(STORY[d.hab].foods)]);
    }
    for (const [b, item] of gifts) news.push({ text: `${b.d.name} left a gift for you.`, at: Away.leave(World.build(b.d.hab), b.d, item, { x: b.x + CONFIG.away.aside * b.face, y: b.y }) });
    if (!s.beasts.length) return news;
    const grown = s.beasts.find(Critters.readyToGrow);
    if (grown) news.unshift({ text: `${grown.name} is ready to grow up. Say hello.`, at: grown });
    return news.concat(small).slice(0, 3);
  },
  // Puts a gift on the land, to be picked up with a tap.
  leave(h, d, prize, { x, y }) {
    const T = (G.save.traces[h.id] = G.save.traces[h.id] || { at: G.now(), list: [] }),
      q = World.nearest(h, x, y) || { x, y };
    T.list.push({ key: 't' + ++G.save.count, kind: 'gift', prize, from: d.name, x: Math.round(q.x), y: Math.round(q.y) });
    return { hab: h.id, x: q.x, y: q.y };
  },
  words: m => (m < 90 ? `${Math.round(m)} minutes` : m < 60 * 36 ? `${Math.round(m / 60)} hours` : `${Math.round(m / 1440)} days`),
  greet(minutes) {
    if (minutes < 0.1) return;
    const l = Away.run(minutes);
    Save.keep();
    UI.hud();
    if (minutes >= CONFIG.away.from && l.length) UI.awaySheet(Away.words(minutes), l);
  },
};
