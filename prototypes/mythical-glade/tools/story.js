// node tools/story.js [folder]  -> plays the whole of every habitat at high speed on the real land: every mist, find, visitor, gift and stone.
// Run it after the land changes: it fails when something can not be reached. No touches; tools/play.js does those.
const { chromium } = require('playwright'),
  path = require('path'),
  dir = path.resolve(process.argv[2] || '.');
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 390, height: 760 } }),
    errs = [];
  let bad = 0;
  const say = (ok, s) => {
    if (!ok) bad++;
    console.log(ok ? 'PASS' : 'FAIL', s);
  };
  p.on('pageerror', e => errs.push(e.stack.split('\n').slice(0, 3).join(' ')));
  await p.goto('file://' + dir + '/index.html?light=count');
  await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
  for (const id of ['forest', 'coastal', 'alpine', 'mesa']) {
    const r = await p.evaluate(async id => {
      glade.stop();
      const D = glade.debug,
        S = glade.save,
        log = [],
        miss = [],
        nap = ms => new Promise(f => setTimeout(f, ms)),
        run = async (test, secs = 90) => {
          for (let i = 0; i < secs * 20; i++) {
            if (test()) return true;
            glade.step(0.05);
            if (i % 200 === 199) await nap(1);
          }
          return test();
        };
      D.event('none');
      glade.jump(id);
      const h = glade.info().cur,
        mine = () => Critters.herd(id).filter(b => !b.wild),
        tend = async b => {
          D.bond(b.d.id, 40);
          b.stir = 9999;
        };
      const collect = async () => {
        for (let n = 0; n < 40; n++) {
          const f = D.finds().find(f => f.kind !== 'secret' && f.kind !== 'glint' && !(f.kind === 'burrow' && f.open));
          if (!f) break;
          Finds.take(h, f);
          await nap(5);
        }
        for (const e of S.eggs.filter(e => e.hab === id)) {
          e.grow = 1;
          e.taps = 2;
          Eggs.tap(e);
          UI.closeSheet();
        }
        for (const b of mine()) await tend(b);
      };
      const meet = async () => {
        for (const sp in SPECIES) {
          const s = SPECIES[sp];
          if (s.habitat !== id || s.arrive.by !== 'wild' || S.beasts.some(d => d.sp === sp)) continue;
          glade.hour((s.arrive.hours[0] + 1) % 24);
          const came = await run(() => D.wild().some(w => w.sp === sp), 20);
          if (!came) continue;
          for (let i = 0; i < 4 && !S.beasts.some(d => d.sp === sp); i++) {
            const w = D.wild()[0],
              q = World.nearest(h, w.x + 30, w.y);
            S.bag.berry = 1;
            Finds.putDown(h, 'berry', q.x, q.y);
            await run(() => !h.drops.length, 40);
            await nap(CONFIG.creature.eat * 600 + 60);
          }
          if (S.beasts.some(d => d.sp === sp)) log.push(sp + ' stayed');
          else miss.push(sp + ' never trusted you');
          UI.closeSheet();
        }
      };
      Finds.take && (await collect());
      S.wakes[id] = { day: 9, night: 9 };
      S.light = 99;
      await meet();
      await collect();
      for (let turn = 0; turn < 12; turn++) {
        const shut = h.regions.filter(r => r.gone < 1);
        if (!shut.length) break;
        let any = 0;
        for (const r of shut) {
          const l = r.lift;
          if (l.by === 'hour') glade.hour((l.from + 0.5) % 24);
          else glade.hour(11);
          if (l.by === 'ruin' && !h.regions.some(q => q.ruin && q.gone < 1)) {
            S.ruin[id] = 1;
            Finds.ruinEgg(h);
            await collect();
          }
          if (l.by === 'lead') {
            const b = mine()[0],
              q = World.nearest(h, (Math.max(0, r.x0) + Math.min(CONFIG.worldWidth, r.x1)) / 2, (r.y0 + r.y1) / 2);
            if (b && Finds.edge(r, q.x, q.y) <= Finds.leadReach(h, r)) {
              Critters.setDown(b, h, q.x, q.y);
              Finds.led(h, b);
            } else if (b) log.push(`${r.name}: no open path within reach`);
          } else if (Finds.asks(h, r).ok) {
            if (l.by === 'help') {
              const b = Critters.helper(h, l.able),
                q = World.nearest(h, (Math.max(0, r.x0) + Math.min(CONFIG.worldWidth, r.x1)) / 2, (r.y0 + r.y1) / 2);
              Critters.setDown(b, h, q.x, q.y);
              b.stir = 9999;
            }
            Finds.lift(h, r);
            await run(() => r.gone > 0, 60);
          }
          if (r.gone > 0) {
            await run(() => r.gone >= 1, 8);
            any++;
            log.push(`${l.by}${l.able ? ' ' + l.able : ''}`);
            await collect();
            await meet();
            await collect();
          }
        }
        if (!any) break;
      }
      const left = h.regions.filter(r => r.gone < 1).map(r => `${r.name} (${r.lift.by})`);
      glade.hour(11);
      const secrets = D.finds().filter(f => f.kind === 'secret' && h.finds.includes(f));
      let solved = 0;
      for (const f of secrets) {
        const b = Critters.helper(h, f.able);
        if (!b) {
          miss.push('nobody for ' + f.able);
          continue;
        }
        b.stir = 9999;
        Critters.setDown(b, h, ...f.foot);
        const r = Finds.send(h, f);
        if (typeof r === 'string') {
          miss.push(`${f.able}: ${r}`);
          continue;
        }
        (await run(() => S.found[f.key], 60)) ? solved++ : miss.push(f.able + ' never finished');
        UI.closeSheet();
      }
      const far = h.regions.map(r => (r.n && World.spots(h, r).length < 3 ? r.name : 0)).filter(Boolean),
        walk = Critters.herd(id).filter(
          b =>
            !Object.values(h.nodes).every(n => {
              const q = World.nearest(h, n[0], n[1]);
              return q && World.route(h, b, q);
            }),
        ).length;
      const stone = !!S.bag['totem:' + id];
      if (stone) Finds.putDown(h, 'totem:' + id, ...h.start);
      const seed = Object.keys(S.bag).find(k => k.startsWith('seed:')),
        n0 = h.things.length;
      if (seed) Finds.putDown(h, seed, ...h.start);
      return {
        log,
        miss,
        left,
        left2: h.finds.filter(f => !f.open && f.kind !== 'burrow').map(f => f.kind),
        solved,
        secrets: secrets.length,
        far,
        walk,
        stone: stone && Finds.totemNear(id, ...h.start, STORY[id].totem.does),
        planted: h.things.length > n0,
        sp: [...new Set(S.beasts.filter(b => b.hab === id).map(b => b.sp))].length,
        notes: S.notes.filter(n => n[0] === id).length,
      };
    }, id);
    say(!r.left.length, `${id}: every mist lifts (${r.log.join(', ')}) ${r.left.length ? 'STILL SHUT: ' + r.left.join(', ') : ''}`);
    say(r.sp === 2 && !r.miss.length, `${id}: both species came to stay ${r.miss.join(', ')}`);
    say(r.solved === r.secrets && r.secrets > 0, `${id}: friends dealt with ${r.solved} of ${r.secrets} hidden things`);
    say(!r.left2.length && r.notes > 0, `${id}: every find can be picked up, ${r.notes} pages ${r.left2}`);
    say(r.stone && r.planted, `${id}: the stone works where it stands, a seed grows`);
    say(!r.walk, `${id}: creatures can walk to every place`);
    if (r.far.length) console.log(`NOTE ${id}: little standing room in ${r.far.join(', ')}`);
  }
  say(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 3).join(' | '));
  await b.close();
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', e.message.split('\n').slice(0, 4).join(' '));
  process.exit(1);
});
