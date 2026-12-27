'use strict';
// What went on while you were gone. Always kind: eggs keep growing, friends leave gifts, nothing is lost.
const Away = {
  // Plays `minutes` in one go and returns a few short lines about them, best news first.
  run(minutes) {
    const s = G.save,
      m = Math.min(minutes, CONFIG.away.most),
      news = [],
      small = [];
    for (const e of s.eggs) {
      const h = World.build(e.hab);
      for (let left = m * 60, was = Eggs.isReady(e); left > 0; left -= 60)
        if (Eggs.grow(h, e, Math.min(60, left), true) && !was) news.push(`The egg in ${G.placeName(h.id)} is ready to hatch.`);
    }
    let gifts = 0;
    for (const d of s.beasts) {
      const lv = Critters.levelOf(d),
        h = World.build(d.hab),
        b = Critters.find(d.id) || Critters.herd(d.hab).find(b => b.d === d);
      if (!b) continue;
      if (lv >= CONFIG.bond.giftsAt && gifts < CONFIG.away.gifts && (d.gift = (d.gift || 0) + m) >= CONFIG.away.giftEvery) {
        d.gift = 0;
        gifts++;
        const g = G.any([d.love.food, 'glowcap', ...STORY[d.hab].foods, ...(lv >= CONFIG.bond.soloAt ? ['seed:' + h.day, 'seed:' + h.night] : [])]);
        s.bag[g] = (s.bag[g] || 0) + 1;
        news.push(`${d.name} left you a ${Finds.lower(Finds.itemName(g))}.`);
      }
      if (lv >= CONFIG.bond.soloAt) {
        const T = s.traces[d.hab],
          f = T && T.list.find(f => f.able === b.sp.able);
        if (f) {
          T.list = T.list.filter(q => q !== f);
          s.light += 4;
          news.push(
            `${d.name} ${{ dig: 'dug', dive: 'dived', glide: 'flew', tunnel: 'tunnelled' }[b.sp.able] || 'worked'} alone and brought back 4 light.`,
          );
        }
      }
      const pal = s.beasts.find(q => q.id === d.love.friend && q.hab === d.hab);
      small.push(
        pal
          ? `${d.name} and ${pal.name} kept each other company.`
          : d.trait === 'sleepy'
            ? `${d.name} slept through most of it.`
            : d.trait === 'bold'
              ? `${d.name} walked the whole length of ${G.placeName(h.id)}.`
              : d.trait === 'curious'
                ? `${d.name} found something to sniff in every corner.`
                : `${d.name} watched for you.`,
      );
    }
    for (const id in World.ready) {
      Finds.grow(World.ready[id]);
      Critters.resettle(World.ready[id], m < 3 ? 0 : m);
    }
    const n = Object.values(s.forage).reduce((t, f) => t + f.list.length, 0);
    if (n > 2) small.push('Fresh food has grown.');
    if (!s.beasts.length) return news;
    return news
      .slice(0, 3)
      .concat(small.sort(() => Math.random() - 0.5))
      .slice(0, 3);
  },
  words: m => (m < 90 ? `${Math.round(m)} minutes` : m < 60 * 36 ? `${Math.round(m / 60)} hours` : `${Math.round(m / 1440)} days`),
  greet(minutes) {
    if (minutes < 0.1) return;
    const l = Away.run(minutes);
    Save.keep();
    if (minutes >= CONFIG.away.from && l.length) UI.awaySheet(Away.words(minutes), l);
  },
};
