// node tools/play.js [folder] [shots folder]  -> plays a first session with real touches at 390x760. Prints PASS and FAIL lines, under a minute.
const { chromium } = require('playwright'),
  path = require('path'),
  dir = path.resolve(process.argv[2] || '.'),
  shots = process.argv[3];
(async () => {
  const b = await chromium.launch(),
    c = await b.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }),
    p = await c.newPage(),
    errs = [];
  let bad = 0,
    n = 0;
  const say = (ok, s) => {
      if (!ok) bad++;
      console.log(ok ? 'PASS' : 'FAIL', s);
    },
    wait = ms => p.waitForTimeout(ms),
    ev = (f, a) => p.evaluate(f, a),
    pic = async s => shots && p.screenshot({ path: `${shots}/${String(++n).padStart(2, '0')}-${s}.png` });
  p.on('pageerror', e => errs.push(e.stack.split('\n').slice(0, 2).join(' ')));
  p.on('console', m => {
    if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text());
  });
  const cdp = await c.newCDPSession(p),
    touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const drag = async (from, to, hold = 0) => {
    await touch('touchStart', ...from);
    await wait(hold);
    for (let i = 1; i <= 10; i++) {
      await touch('touchMove', from[0] + ((to[0] - from[0]) * i) / 10, from[1] + ((to[1] - from[1]) * i) / 10);
      await wait(16);
    }
    await wait(60);
    await touch('touchEnd');
    await wait(60);
  };
  const tap = async ([x, y]) => {
      await p.touchscreen.tap(x, y);
      await wait(60);
    },
    at = (x, y) => ev(([x, y]) => glade.debug.page(x, y), [x, y]),
    press = s => p.tap(s);
  const start = async () => {
      await p.goto('file://' + dir + '/index.html?light=count');
      await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
      await ev(() => {
        glade.hour(11);
        glade.debug.event('none');
      });
      await wait(300);
    },
    until = async (f, a, ms = 6000) => {
      try {
        await p.waitForFunction(f, a, { timeout: ms });
        return true;
      } catch (e) {
        return false;
      }
    };
  const still = () =>
      ev(() => {
        for (const b of Critters.herd(glade.info().id)) {
          b.route = b.fly = null;
          b.then = null;
          b.act = 'pause';
          b.pose = 'idle';
          b.t = 9;
          b.gone = b.hop = 0;
        }
      }),
    me = () =>
      ev(() => {
        const b = glade.debug.beast(glade.save.beasts[0].id);
        return { x: b.x, y: b.y, page: glade.debug.page(b.x, b.y - 10), bond: b.d.bond, act: b.act };
      });
  const see = async (x, y) => {
    await ev(([x, y]) => glade.debug.look(x, y), [x, y]);
    await wait(80);
  };

  await start();
  say(
    await ev(() => document.getElementById('goalT').textContent.length > 5),
    'a first goal is on screen: ' + (await ev(() => document.getElementById('goalT').textContent)),
  );
  await pic('start');
  // find
  const heap = await ev(() => glade.debug.finds().find(f => f.kind === 'heap'));
  await tap(await at(heap.x, heap.y - 6));
  say(await ev(() => glade.save.eggs.length === 1 && document.querySelector('#sheet').classList.contains('on')), 'tapping the leaves finds an egg');
  await wait(500);
  await pic('egg');
  const w0 = await ev(() => glade.save.eggs[0].warm);
  await press('#eggWarm');
  say(await ev(w => glade.save.eggs[0].warm > w, w0), 'warming the egg warms it');
  await tap([195, 250]);
  await wait(200);
  let e = await ev(() => {
    const e = glade.save.eggs[0];
    return { x: e.x, y: e.y };
  });
  await see(e.x, e.y);
  let q = await at(e.x, e.y - 8);
  await drag(q, [q[0] - 90, q[1] + 10], 260);
  const e2 = await ev(() => ({ ...glade.save.eggs[0] }));
  say(Math.abs(e2.x - e.x) > 8, `holding and dragging moves the egg (${e.x},${e.y} to ${e2.x},${e2.y})`);
  await pic('egg-moved');
  // hatch
  await ev(() => glade.debug.skip(4));
  say(await ev(() => glade.save.eggs[0].grow === 1), 'the egg grows while time passes');
  await ev(() => UI.closeSheet());
  await see(e2.x, e2.y);
  for (let i = 0; i < 3; i++) await tap(await at(e2.x, e2.y - 8));
  say(await ev(() => glade.save.beasts.length === 1 && !glade.save.eggs.length), 'three taps hatch it');
  await wait(200);
  await pic('hatched');
  await p.fill('#nameIn', 'Nettle');
  await press('#shGo');
  say(await ev(() => glade.save.beasts[0].name === 'Nettle'), 'it can be named');
  await wait(100);
  // bond and feed
  await still();
  let m = await me();
  await see(m.x, m.y);
  m = await me();
  await tap(m.page);
  await wait(150);
  let m2 = await me();
  say(m2.bond > m.bond && (await ev(() => !!document.querySelector('.doing'))), 'a tap greets it and opens its card');
  await wait(500);
  await pic('card');
  await press('#shGo');
  await wait(100);
  await press('[data-item=berry]');
  await wait(2600);
  say(
    await ev(() => Object.keys(glade.save.beasts[0].tried).includes('berry') && glade.save.bag.berry === 1),
    'food from the bag is eaten, and what it thinks of it is kept',
  );
  await ev(() => {
    glade.save.beasts[0].fed = 0;
    UI.closeSheet();
  });
  await still();
  m = await me();
  await see(m.x, m.y - 20);
  m = await me();
  await press('#bag');
  await wait(250);
  await pic('bag');
  const box = await p.locator('[data-item=berry]').boundingBox();
  await drag([box.x + 40, box.y + 40], [Math.max(60, m.page[0] - 70), m.page[1] + 10]);
  const down = await ev(() => (glade.info().cur.drops || []).length);
  say(down === 1 || (await ev(() => !glade.save.bag.berry)), 'food dragged out of the bag lands on the ground');
  say(await until(() => !(glade.info().cur.drops || []).length, null, 9000), 'the creature follows its nose and eats it');
  await wait(2000);
  await ev(() => UI.closeSheet());
  await still();
  m = await me();
  await see(m.x, m.y);
  m = await me();
  await drag(m.page, [m.page[0] < 195 ? m.page[0] + 120 : m.page[0] - 120, m.page[1] + 10], 260);
  m2 = await me();
  say(Math.abs(m2.x - m.x) > 12, 'it can be picked up and set down somewhere else');
  await still();
  await ev(() => glade.debug.moment('Nettle', 'trait'));
  m = await me();
  await see(m.x, m.y);
  await pic('moment');
  m = await me();
  await tap(m.page);
  say(await ev(() => !!glade.save.beasts[0].known.trait), 'tapping it at a telling moment teaches you something');
  // look around, wake a flower
  const top = await ev(() => glade.info().top);
  await drag([200, 300], [200, 520]);
  await wait(300);
  say(await ev(t => glade.info().top < t - 40, top), 'swiping down looks up');
  await ev(() => {
    UI.closeSheet();
    UI.bag(false);
  });
  const fl = await ev(() => {
    const h = glade.info().cur,
      o = Critters.herd(h.id).concat(glade.debug.finds(), glade.save.forage[h.id].list),
      q = h.things
        .filter(q => q.flower && FLOWERS[q.flower].by === 'day' && !World.mistAt(h, q.x, q.y) && !World.isDeep(q.y))
        .sort((a, b) => {
          const d = q => Math.min(...o.map(p => Math.hypot(p.x - q.x, p.y - q.y)));
          return d(b) - d(a);
        })[0];
    glade.debug.look(q.x, q.y);
    return { x: q.x, y: q.y - FLOWERS[q.flower].h };
  });
  await wait(200);
  const l0 = await ev(() => glade.save.light);
  q = await at(fl.x, fl.y);
  await p.touchscreen.tap(...q);
  await wait(90);
  await p.touchscreen.tap(...q);
  say(await until(l => glade.save.light === l + 1, l0, 3000), 'a double tap on an open flower gives light');
  // mist
  await ev(() => {
    glade.debug.give('light', 20);
    const r = glade.debug.regions().find(r => r.lift && r.lift.by === 'light'),
      b = r.box;
    glade.debug.look((Math.max(0, b[0]) + Math.min(CONFIG.worldWidth, b[2])) / 2, (b[1] + b[3]) / 2);
  });
  await wait(200);
  await pic('mist');
  await tap(
    await ev(() => {
      const b = glade.debug.regions().find(r => r.lift && r.lift.by === 'light').box;
      return glade.debug.page((Math.max(0, b[0]) + Math.min(CONFIG.worldWidth, b[2])) / 2, (b[1] + b[3]) / 2);
    }),
  );
  await wait(200);
  await pic('mist-asks');
  await press('#shGo');
  await wait(4300);
  await pic('mist-lifted');
  say(
    await ev(() => glade.debug.regions().some(r => r.lift && r.gone === 1) && Object.keys(glade.save.open.forest).length === 1),
    'flower light lifts a mist',
  );
  const seen = await ev(() =>
    glade.debug
      .finds()
      .filter(f => f.r && f.r.n === 1)
      .map(f => f.kind),
  );
  say(seen.length > 0, `and shows what it hid (${seen.join(', ')})`);
  const relic = await ev(() => {
    const f = glade.debug.finds().find(f => f.kind === 'relic');
    if (f) glade.debug.look(f.x, f.y);
    return f && { x: f.x, y: f.y };
  });
  if (relic) {
    await wait(100);
    await tap(await at(relic.x, relic.y - 8));
    say(await ev(() => glade.save.relic.forest === 1), 'a piece of carving can be picked up');
  }
  // gift
  await ev(() => {
    UI.closeSheet();
    glade.debug.bond('Nettle', 20);
    glade.debug.beast('Nettle').stir = 60;
    const f = glade.info().cur.finds.find(f => f.able === 'dig' && !World.mistAt(glade.info().cur, f.x, f.y));
    glade.debug.look(f.x, f.y);
    window.dig = f;
  });
  await wait(1300);
  await tap(await ev(() => glade.debug.page(dig.x, dig.y - 8)));
  await wait(200);
  await pic('buried');
  const asks = await ev(() => (document.getElementById('shGo') || {}).textContent);
  say(/Nettle/.test(asks), `a grown friend offers its gift: "${asks}"`);
  if (/Nettle/.test(asks)) {
    await press('#shGo');
    await wait(200);
    await ev(() => {
      for (let i = 0; i < 900 && glade.debug.beast('Nettle').act !== 'work'; i++) glade.step(0.05);
    });
    await wait(700);
    await pic('digging');
    say(await until(() => !!glade.save.found[dig.key], null, 9000), 'it walks there, digs, and brings something up');
  }
  // journal and reload
  await wait(900);
  await ev(() => UI.closeSheet());
  await press('#book');
  await wait(200);
  await pic('journal');
  say(
    await ev(() => document.getElementById('page').textContent.includes('Nettle') && document.querySelectorAll('.friend').length >= 8),
    'the journal shows the friend, what is known, and who is still missing',
  );
  await press('[data-tab=places]');
  await wait(80);
  say(await ev(() => /explored|still there/.test(document.getElementById('page').textContent)), 'and the places');
  await press('#jClose');
  const keep = () =>
    ev(() => {
      const s = glade.save,
        b = s.beasts[0];
      return JSON.stringify([b.name, b.trait, b.known, b.tried, b.bond, b.love.food, s.open, s.relic, s.found, s.light, s.mist]);
    });
  const before = await keep();
  await ev(() => Save.keep());
  await start();
  say((await keep()) === before, 'everything is kept after a reload');
  say(
    await ev(() => glade.debug.creatures()[0].level >= 2 && glade.debug.regions().some(r => r.lift && r.gone === 1)),
    'the friend is still there and the mist is still gone',
  );
  await ev(() => {
    Save.off = true;
    const s = JSON.parse(localStorage.getItem(Save.KEY));
    s.seen -= 5 * 3600000;
    localStorage.setItem(Save.KEY, JSON.stringify(s));
  });
  await p.goto('about:blank');
  await start();
  await wait(300);
  const back = await ev(() => document.getElementById('sheet').textContent);
  say(/You were away 5 hours/.test(back) && /Nettle/.test(back), 'after five hours it tells what happened: ' + back.slice(0, 120));
  await pic('back');
  // standing on the ground, over time
  const stood = await ev(() => {
    glade.debug.event('none');
    const out = [];
    for (const sp in SPECIES) {
      const a = SPECIES[sp].awake,
        id = glade.debug.add(sp, 'curious');
      glade.debug.unlock(SPECIES[sp].habitat);
      glade.jump(SPECIES[sp].habitat);
      glade.hour((a[0] + 1.5) % 24);
      const b = glade.debug.beast(id),
        h = glade.info().cur;
      let bad = 0,
        gone = 0,
        lost = 0,
        n = 0;
      for (let i = 0; i < 30 * 60; i++) {
        glade.step(1 / 30);
        if (b.act === 'sleep' || b.inBed) continue; // a nest stands beside the path, and it may sit up in it before it gets out
        n++;
        const p = h.paths[b.li],
          q = World.at(p, b.s);
        if (!b.fly && Math.hypot(q[0] - b.x, q[1] - b.y) > 1) bad++;
        if (b.pose === 'climb' && p.kind !== 'climb') bad++;
        if (Math.abs(b.tilt) > CONFIG.stand.tilt + 0.01) bad++;
        if (b.gone) gone++;
        if (b.gone && !b.under && p.kind !== 'burrow') lost++;
      }
      out.push({ sp, bad, lost, seen: n ? 1 - gone / n : 1 });
    }
    return out;
  });
  say(
    stood.every(s => !s.bad),
    'for a minute each, all eight keep their feet on the ground and climb only on climbs ' + stood.filter(s => s.bad).map(s => s.sp + ' ' + s.bad),
  );
  const mole = stood.find(s => s.sp === 'glimmole');
  say(mole.seen >= 2 / 3 && !mole.lost, `Glimmole is in sight ${Math.round(mole.seen * 100)}% of its waking time, and a mound shows the rest`);
  say(
    await ev(() => {
      glade.hour(11);
      const i = document.getElementById('hour');
      i.value = 22;
      i.oninput({ target: i });
      const ok = G.hour() === 11 && G.viewHour() === 22;
      document.getElementById('live').onclick();
      return ok && G.viewHour() === 11;
    }),
    'the hour slider changes the view and nothing else',
  );
  // an old save
  await ev(() => {
    Save.off = true;
    localStorage.setItem(Save.KEY, '{"light":9,"mist":{"forest":1,"mesa":1},"ruin":{"forest":1},"rest":{},"sound":false}');
  });
  await p.goto('about:blank');
  await start();
  say(
    await ev(
      () =>
        glade.save.light === 9 &&
        glade.info().cur.regions.some(r => r.ruin && r.gone === 1) &&
        glade.info().things.find(t => t.ruin).rise === 1 &&
        glade.info().cur.finds.some(f => f.kind === 'heap'),
    ),
    'a save from the first version opens with its light, mist and ruin',
  );
  say(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 3).join(' | '));
  await b.close();
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', e.message.split('\n')[0]);
  process.exit(1);
});
