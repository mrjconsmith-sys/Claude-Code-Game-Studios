// node tools/summon.js [folder] [pictures folder]  -> calling eggs at the well, carrying them, picking them up again, and beds.
// Prints PASS or FAIL lines. Under a minute.
const { chromium } = require('playwright'),
  path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')),
  out = process.argv[3];
let bad = 0;
const say = (ok, s) => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', s);
};
(async () => {
  const b = await chromium.launch(),
    errs = [];
  const open = async (q, save, w = 390, h = 760) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }),
      p = await c.newPage();
    p.setDefaultTimeout(20000);
    p.on('pageerror', e => errs.push(e.message));
    if (save) await p.addInitScript(t => localStorage.getItem('mythical-glade') || localStorage.setItem('mythical-glade', t), JSON.stringify({ v: 2, hinted: true, handHint: true, seen: Date.now(), ...save }));
    await p.goto('file://' + dir + '/index.html' + q);
    await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4, null, { timeout: 60000 }); // built in small steps: slow on a busy machine
    return p;
  };
  const pic = (p, n) => out && p.screenshot({ path: path.join(out, n + '.png') });

  // ---- the whole way, by touch ----
  const way = async (w, h) => {
    const p = await open('', { light: 0 }, w, h),
      T = `${w}x${h}`;
    await p.evaluate(() => glade.hour(11));
    await pic(p, `main-${w}`);
    await p.tap('#wellBtn');
    await p.waitForTimeout(400);
    const fit = await p.evaluate(() => {
      const l = [...document.querySelectorAll('#well button')].map(b => b.getBoundingClientRect()),
        q = document.getElementById('wellBar');
      return { small: l.filter(r => r.width < 44 || r.height < 44).length, off: l.filter(r => r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).length, over: q.scrollWidth > q.clientWidth, rest: !G.run, top: document.querySelector('#wellBtn').getBoundingClientRect().height };
    });
    say(!fit.small && !fit.off && !fit.over && fit.rest && fit.top >= 44, `${T}: the well fits, every button is 44px, the land rests`);
    const at = await p.evaluate(() => {
      const s = Summon.state(),
        r = document.querySelector('#wellView canvas').getBoundingClientRect(),
        b = s.bowls.find(b => b.hab === 'mesa');
      return [r.left + (b.x / s.w) * r.width, r.top + (b.y / s.h) * r.height];
    });
    await p.touchscreen.tap(...at);
    say((await p.evaluate(() => Summon.state().hab)) === 'mesa', `${T}: a bowl can be touched in the picture`);
    await pic(p, `well-${w}`);
    await p.tap('#wellGo');
    await p.waitForTimeout(w === 390 ? 1700 : 300);
    await pic(p, `pour-${w}`);
    const during = await p.evaluate(() => Summon.state().step);
    if (w === 390) {
      await p.waitForFunction(() => Summon.state().step === 'egg');
      say(during === 'rise', `${T}: the moment plays, and the egg rises by itself`);
    } else {
      await p.touchscreen.tap(w / 2, 200);
      say((await p.evaluate(() => Summon.state().step)) === 'egg' && during === 'rise', `${T}: a tap skips the moment`);
    }
    await p.waitForTimeout(150);
    await pic(p, `egg-${w}`);
    const told = await p.evaluate(() => {
      const t = document.getElementById('wellBar').textContent;
      return Object.values(SPECIES).some(s => t.includes(s.name));
    });
    say(!told, `${T}: the words do not say which kind it is`);
    await p.tap('#wellHome');
    await p.waitForFunction(() => G.cur.id === 'mesa' && G.veil < 0.05);
    const held = await p.evaluate(() => ({ egg: !!(G.held && G.held.egg), run: G.run, bar: document.getElementById('hand').textContent, sp: G.held && SPECIES[G.held.egg.sp].habitat }));
    say(held.egg && held.run && /egg/.test(held.bar) && held.sp === 'mesa', `${T}: it is in your hand, in its own habitat`);
    await pic(p, `held-${w}`);
    await p.tap('[data-h=alpine]');
    await p.waitForFunction(() => G.cur.id === 'alpine' && G.veil < 0.05);
    await p.touchscreen.tap(w / 2, 330);
    await p.waitForTimeout(500);
    const down = await p.evaluate(() => {
      const e = G.save.eggs[0],
        q = World.nearest(G.cur, e.x, e.y);
      return { n: G.save.eggs.length, hab: e.hab, free: !G.held, on: q.d, mood: document.querySelector('#sheet .mood').textContent, pick: !!document.getElementById('eggPick') };
    });
    say(down.n === 1 && down.hab === 'alpine' && down.free && down.on < 3, `${T}: put down in another habitat, on a path`);
    say(down.mood.length > 8 && down.pick, `${T}: its card says how it likes the place ("${down.mood}") and can pick it up`);
    await p.waitForTimeout(300);
    await pic(p, `down-${w}`);
    await p.tap('#eggPick');
    const was = await p.evaluate(() => [G.save.eggs[0].x, G.save.eggs[0].y, !!G.held]);
    await p.tap('[data-h=coastal]');
    await p.waitForFunction(() => G.cur.id === 'coastal' && G.veil < 0.05);
    await p.tap('#handNo');
    const back = await p.evaluate(() => [G.save.eggs[0].x, G.save.eggs[0].y, G.save.eggs[0].hab, !!G.held]);
    say(was[2] && back[0] === was[0] && back[1] === was[1] && back[2] === 'alpine' && !back[3], `${T}: picked up again, and Put back returns it`);
    // hatching, soon while we test
    const hatch = await p.evaluate(() => {
      G.run = false;
      const e = G.save.eggs[0],
        n = G.save.beasts.length;
      let s = 0;
      for (; s < 90 && !Eggs.isReady(e); s += 0.5) Eggs.update(0.5);
      glade.jump(e.hab);
      for (let i = 0; i < 3; i++) Eggs.tap(e);
      const d = G.save.beasts[G.save.beasts.length - 1];
      return { s, more: G.save.beasts.length - n, eggs: G.save.eggs.length, hab: d.hab, name: d.name, twice: G.save.beasts.filter(b => b.name === d.name).length };
    });
    say(hatch.s <= 32 && hatch.more === 1 && !hatch.eggs && hatch.hab === 'alpine' && hatch.twice === 1, `${T}: ready after ${hatch.s} seconds, hatches where it lies, with its own name (${hatch.name})`);
    await p.context().close();
  };

  // ---- the rules ----
  const rules = async () => {
    let p = await open('?light=count', { light: 20 });
    const r = await p.evaluate(() => {
      const cost = CONFIG.summon.cost,
        a = Summon.call('coastal'),
        paid = 20 - G.save.light,
        lone = a.sp,
        n = { shellop: 0, skerrit: 0 };
      for (let i = 0; i < 600; i++) n[Summon.kindFor('coastal')]++;
      G.save.light = cost - 1;
      const poor = Summon.call('coastal'),
        light = G.save.light;
      G.save.light = 9999;
      let made = 1;
      while (Summon.call('coastal') && made < 99) made++;
      const spent = G.save.light,
        none = Summon.call('coastal');
      // plenty of one kind: everyone gets a name and a temper
      for (let i = 0; i < 45; i++) glade.debug.add('mossback');
      const l = G.save.beasts;
      return { paid, cost, other: n[lone === 'shellop' ? 'skerrit' : 'shellop'] / 600, poor, light, made, most: CONFIG.summon.most, none, same: G.save.light === spent, names: new Set(l.map(b => b.name)).size, n: l.length, long: Math.max(...l.map(b => b.name.length)), tempers: new Set(l.map(b => b.trait)).size, slow: (e => (Eggs.grow(World.build(e.hab), e, 25), e.grow))(G.save.eggs[0]) };
    });
    say(r.paid === r.cost && r.poor === null && r.light === r.cost - 1, `rules: an egg costs ${r.cost} light, and nothing is taken when there is too little`);
    say(r.other > 0.65 && r.other < 0.95, `rules: a kind you have none of comes more often (${Math.round(r.other * 100)}%)`);
    say(r.made === r.most && !r.none && r.same, `rules: no more than ${r.most} in one habitat`);
    say(r.names === r.n && r.long <= 12 && r.tempers > 3, `rules: ${r.n} of one kind, ${r.names} names, ${r.tempers} tempers`);
    say(r.slow < 0.9, 'rules: in the real game an egg takes its time');
    await p.evaluate(() => (glade.jump('coastal'), Summon.open()));
    await p.waitForTimeout(200);
    const f = await p.evaluate(() => ({ off: document.getElementById('wellGo').disabled, t: document.querySelector('#wellBar p').textContent }));
    say(f.off && /full/.test(f.t), `rules: a full habitat says so ("${f.t}")`);
    await pic(p, 'full');
    // a called egg may not go into a full habitat either, and is never lost
    const q = await p.evaluate(() => {
      Summon.close();
      const e = Summon.call('mesa');
      Input.takeEgg(e);
      Input.setDown();
      const still = !!G.held;
      Input.letGo();
      return { still, gone: !G.held, hab: e.hab, there: G.save.eggs.includes(e) };
    });
    say(q.still && q.gone && q.hab === 'mesa' && q.there, 'rules: a full habitat takes no egg from your hand, and it goes back to its own');
    await p.context().close();
    // an old save, and an egg from the well across a reload while the fog is off
    p = await open('', { eggs: [{ sp: 'skerrit', hab: 'coastal', x: 184, y: 430 }, { sp: 'mossback', hab: 'mesa', x: 200, y: 400, called: 1, grow: 0.3 }], beasts: [{ id: 'b1', sp: 'mossback', name: 'Bramble', bond: 3, x: 200, y: 398, bed: [210, 400], love: { food: 'fig', flower: 'sunbell' } }] });
    const s = await p.evaluate(() => ({ e: G.save.eggs.map(e => e.sp + e.hab), b: G.save.beasts.some(b => b.sp === 'skerrit' && !b.lent), l: Object.values(HABITATS).length }));
    say(s.e.join() === 'mossbackmesa' && s.b, 'rules: an old save loads, and an egg from the well still waits for you after loading');
    const mist = await p.evaluate(async () => {
      const seen = new Set();
      for (const id in HABITATS) {
        glade.jump(id);
        seen.add(Goals.now().text);
        UI.bag(true);
        seen.add(document.getElementById('trayText').textContent);
        for (const b of Critters.herd(id)) {
          UI.card(b);
          seen.add(document.getElementById('sheet').textContent);
        }
      }
      for (const t of ['friends', 'places', 'notes']) {
        Journal.show(t);
        seen.add(document.getElementById('page').textContent);
      }
      for (const d of G.save.beasts) for (const f in Critters.facts) seen.add(Critters.factText(d, f));
      return [...seen].filter(t => /\bmists?\b|\bfog\b/i.test(t)).map(t => (/.{0,50}\b(mist|fog).{0,30}/i.exec(t) || [t])[0]);
    });
    say(!mist.length, `fog off: goals, cards, bag and journal do not speak of mist ${mist.slice(0, 4).join(' | ')}`);
    await p.context().close();
  };

  // ---- beds ----
  const beds = async () => {
    const p = await open('', { light: 0 });
    const r = await p.evaluate(() => {
      G.run = false;
      glade.hour(23);
      const h = G.cur,
        on = lv => {
          for (let i = 0; i < 90; i++) {
            const q = World.anywhere(h, lv);
            if (q && World.levelOf(q.y) === lv) return q;
          }
        },
        m = glade.debug.beast('mossback'),
        near = World.nearest(h, m.x + 60, m.y);
      const a = { id: 't1', for: 'mossback', x: Math.round(near.x), y: Math.round(near.y) + 9 },
        o = World.nearest(h, m.x - 20, m.y),
        c = { id: 't2', for: 'wickertail', x: Math.round(o.x), y: Math.round(o.y) + 7 };
      glade.debug.beds('forest', [a, c]);
      m.stir = 0;
      const run = (n, until) => {
        for (let i = 0; i < n * 30; i++) {
          G.clock += 1 / 30;
          Critters.update(h, 1 / 30);
          if (until && until()) return i / 30;
        }
        return -1;
      };
      Critters.settle(m, h, m.x, m.y);
      m.route = m.fly = m.then = null;
      let jump = 0,
        lx = m.x,
        ly = m.y;
      Critters.intoBed(m, h, 20, 9999);
      const walked = run(120, () => {
        jump = Math.max(jump, Math.hypot(m.x - lx, m.y - ly));
        [lx, ly] = [m.x, m.y];
        return m.inBed;
      });
      const first = { walked, own: m.inBed === a, jump, at: m.x === a.x && m.y === a.y, pose: m.pose, says: Critters.doing(m) };
      // another one of its kind has to take the other bed, a third finds none
      const k = [glade.debug.add('mossback'), glade.debug.add('mossback')].map(glade.debug.beast);
      const got = k.map(b => (Critters.settle(b, h, m.x, m.y), Critters.intoBed(b, h, 60, 9999) && b.nest));
      run(90, () => k[0].inBed);
      const two = { got: got.map(q => q && q.id), one: k[0].inBed === c, unique: new Set(Critters.herd('forest').filter(b => b.nest).map(b => b.nest)).size === Critters.herd('forest').filter(b => b.nest).length };
      // woken by food: up first, then eats beside the bed
      Critters.eat(m, 'berry');
      Critters.update(h, 1 / 30);
      const wait = !!(m.fly && m.fly.walk);
      const up = run(20, () => !m.inBed && !m.fly);
      const woke = { wait, up, act: m.act, pose: m.pose, off: World.nearest(h, m.x, m.y).d };
      // set down by hand, far from every bed: it lies down where it is
      const far = on('high') || h.start;
      Critters.setDown(k[1], h, far.x, far.y);
      k[1].stir = 0;
      const [fx, fy] = [k[1].x, k[1].y];
      run(90, () => k[1].act === 'sleep');
      const put = { asleep: k[1].act === 'sleep', off: Math.hypot(k[1].x - fx, k[1].y - fy), bed: !!k[1].inBed };
      glade.debug.look(c.x, c.y);
      UI.card(k[0]);
      const card = document.getElementById('sheet').textContent;
      G.run = true;
      return { first, two, woke, put, card };
    });
    say(r.first.walked > 0 && r.first.own && r.first.at && r.first.pose === 'sleep' && r.first.jump < 4, `beds: walks to its own bed and sleeps in it (${r.first.walked.toFixed(1)} s, never moves more than ${r.first.jump.toFixed(1)} pixels at once)`);
    say(r.two.got[0] === 't2' && r.two.one && !r.two.got[1] && r.two.unique, `beds: one sleeper in each, the next takes a free one (${r.two.got})`);
    say(r.woke.wait && r.woke.up > 0 && r.woke.act === 'eat' && r.woke.pose === 'eat' && r.woke.off < 2, `beds: woken, it gets up first (${r.woke.up.toFixed(1)} s), then does what it was woken for`);
    say(r.put.asleep && !r.put.bed && r.put.off < 60, `beds: put down far from a bed, it naps where it is (${r.put.off.toFixed(0)} pixels off)`);
    say(/Its bed is/.test(r.card), 'beds: the card says where its bed is');
    await p.waitForTimeout(700);
    await pic(p, 'beds-night');
    await p.evaluate(() => (glade.hour(12), UI.closeSheet()));
    await p.waitForTimeout(400);
    await pic(p, 'beds-day');
    const own = await p.evaluate(() => Object.values(World.ready).map(h => (h.id === 'forest' ? '' : `${h.id} ${h.beds.length}`)).join(' '));
    console.log(`     (beds on the land at the moment:${own}; painted by the artist: ${await p.evaluate(() => [!!window.bedPaint, !!window.wellPaint].join(', '))} (bed, well))`);
    await p.context().close();
  };
  // ---- ten eggs, and friends, set down on one spot ----
  const heap = async () => {
    const p = await open('', { light: 0 });
    const l = await p.evaluate(async () => {
      G.run = false;
      glade.jump('forest');
      const h = G.cur,
        x = 330,
        y = World.nearest(h, 330, 420).y;
      for (let i = 0; i < 10; i++) {
        const e = Eggs.add('mossback', 'forest', ...h.start);
        e.called = 1;
        glade.debug.look(x, y);
        Input.takeEgg(e);
        Input.setDown(x, y);
      }
      UI.closeSheet();
      const eggs = Eggs.here('forest'),
        near = Math.min(...eggs.flatMap((a, i) => eggs.slice(i + 1).map(b => Math.max(Math.abs(a.x - b.x) / 24, Math.abs(a.y - b.y) / 16)))),
        tapped = eggs.filter(e => (Input.targets(e.x, e.y - 9).find(t => t.kind === 'egg') || {}).q === e).length,
        off = Math.max(...eggs.map(e => World.nearest(h, e.x, e.y).d)),
        far = Math.max(...eggs.map(e => Math.hypot(e.x - x, e.y - y)));
      glade.debug.look(x, y);
      return { n: eggs.length, near, tapped, off, far };
    });
    say(l.n === 10 && l.near >= 0.95 && l.tapped === 10 && l.off < 3, `together: ten eggs set down on one spot are ten eggs, each under its own finger (at most ${l.far.toFixed(0)} pixels off)`);
    await p.waitForTimeout(500);
    await pic(p, 'ten-eggs');
    const f = await p.evaluate(() => {
      const h = G.cur,
        s = glade.debug.look(330, 420),
        l = [0, 1, 2, 3].map(() => glade.debug.beast(glade.debug.add('mossback'))),
        q = World.nearest(h, 200, 398);
      for (const b of l) {
        Input.take(b);
        Input.setDown(q.x, q.y);
        b.route = b.fly = null;
      }
      return Math.min(...l.flatMap((a, i) => l.slice(i + 1).map(b => Math.max(Math.abs(a.x - b.x) / 30, Math.abs(a.y - b.y) / 16))));
    });
    say(f >= 0.95, 'together: four friends set down on one spot stand beside each other');
    // hatch one by touch, and go on tapping
    const at = await p.evaluate(() => {
      const e = Eggs.here('forest')[4];
      e.grow = 1;
      G.goalX = G.goalY = null;
      glade.debug.look(e.x, e.y);
      UI.closeSheet();
      G.run = true;
      const r = document.getElementById('view').getBoundingClientRect();
      return [r.left + ((e.x - G.cam) / G.VW) * r.width, r.top + ((e.y - 9 - G.top) / G.VH) * r.height];
    });
    for (let i = 0; i < 7; i++) {
      await p.touchscreen.tap(...at);
      await p.waitForTimeout(60);
    }
    const n = await p.evaluate(() => ({ eggs: Eggs.here('forest').length, open: (UI.open() || {}).kind, card: document.getElementById('sheet').classList.contains('on') }));
    say(n.eggs === 9 && n.open === 'name' && n.card, `together: tapping on after it hatched leaves the naming card open (${n.eggs} eggs left, ${n.open})`);
    await pic(p, 'naming');
    await p.waitForTimeout(400);
    await p.tap('#shGo');
    say(await p.evaluate(() => !UI.open()), 'together: its button closes it');
    await p.context().close();
    // an old save with a pile of eggs
    const q = await open('', { eggs: [1, 2, 3, 4].map(i => ({ id: 'e' + i, sp: 'mossback', hab: 'forest', x: 200, y: 398, called: 1, grow: 0.1 })) });
    say((await q.evaluate(() => new Set(Eggs.here('forest').map(e => e.x + ',' + e.y)).size)) === 4, 'together: a pile in an old save comes apart');
    await q.context().close();
  };
  await Promise.all([way(390, 760), rules(), heap()]);
  await Promise.all([way(360, 640), beds()]);
  say(!errs.length, `no errors ${errs.slice(0, 3).join(' | ')}`);
  await b.close();
  console.log(bad ? `${bad} FAILED` : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', e.message);
  process.exit(1);
});
