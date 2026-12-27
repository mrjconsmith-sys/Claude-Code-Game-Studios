// node tools/events.js [folder] [picture folder]  -> moments that happen once and change the land for good.
// Uses small stand-ins, and then whatever events the habitats bring themselves.
const { chromium } = require('playwright'),
  path = require('path'),
  dir = path.resolve(process.argv[2] || '.'),
  pics = process.argv[3];
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 390, height: 760 } }),
    errs = [];
  let bad = 0;
  const say = (ok, s) => {
      if (!ok) bad++;
      console.log(ok ? 'PASS' : 'FAIL', s);
    },
    ev = (f, a) => p.evaluate(f, a),
    pic = async n => {
      if (!pics) return;
      await ev(() => glade.draw());
      await p.screenshot({ path: `${pics}/${n}.png` });
    };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  // Loads the game. The stand-ins must be there before the land is built, as a habitat's own events are.
  const start = async (save, own) => {
    await ev(() => window.Save && (Save.off = true)).catch(() => {});
    await p.goto('file://' + dir + '/index.html?light=count');
    await ev(s => {
      Save.off = true;
      s === null ? localStorage.clear() : localStorage.setItem('mythical-glade', s);
    }, save);
    await p.goto('about:blank');
    await p.goto('file://' + dir + '/index.html?light=count');
    await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
    await ev(own => {
      glade.stop();
      glade.debug.event('none');
      glade.hour(11);
      window.go = s => {
        for (let i = 0; i < s * 20; i++) glade.step(0.05);
      };
      window.said = () => document.getElementById('say').textContent;
      // a coloured post on a new ledge, reached from a home node
      window.standIn = (hab, id, moment, dx, rgb, more) => {
        const h = World.build(hab),
          [n, at] = Object.entries(h.nodes).find(([, q]) => World.inside(h.regions[0], q[0], q[1]) && q[0] > 60 && q[0] < 300 && !World.isDeep(q[1])),
          x = at[0] + dx,
          y = at[1] - 30,
          post = new Paint(20, 40);
        for (let i = 6; i < 14; i++) for (let j = 0; j < 40; j++) post.rgb(i, j, rgb);
        return {
          id, name: 'The ' + id, says: 'It was not here before.', x, y, moment,
          things: [{ id: id + '-post', x, y, w: 20, h: 40, p: post }],
          spots: [['sunbell', x - 14, y + 2]],
          nodes: { [id]: [x, y] },
          links: [[n, id]],
          overlay: { x: x - 30, y: y - 4, w: 60, h: 10, z: y - 20, paint: () => {
            const o = new Paint(60, 10);
            for (let i = 0; i < 60; i++) for (let j = 0; j < 10; j++) o.rgb(i, j, rgb);
            return o;
          } },
          ...more,
        };
      };
      if (!own) for (const k in World.ready) World.ready[k].events = [];
      window.ready2play = () => {
        glade.save.played = 9999;
        glade.save.landAt = 0;
      };
    }, own);
  };
  await start(null);
  const none = await ev(() => {
    const h = G.cur, n = [h.things.length, h.paths.length];
    glade.debug.add('mossback');
    glade.debug.add('wickertail');
    glade.hour(23);
    ready2play();
    go(20);
    return h.things.length === n[0] && h.paths.length === n[1] && !LandEvents.running() && !Object.keys(glade.save.land).length;
  });
  say(none, 'a habitat that brings no events changes nothing');

  await start(null);
  const early = await ev(() => {
    glade.debug.events('forest', [standIn('forest', 'fallen-star', 'star', 60, [230, 120, 80]), standIn('forest', 'elder-bloom', 'sprout', -50, [120, 190, 90], { removes: ['fallen-star-post'], links: [['fallen-star', 'elder-bloom']] })]);
    glade.hour(23);
    window.a = glade.debug.add('mossback');
    go(20);
    const one = glade.save.land['fallen-star'];
    glade.debug.add('wickertail');
    go(20);
    return { one, earned: glade.save.land['fallen-star'], run: LandEvents.running() };
  });
  say(!early.one && early.earned === 1 && !early.run, 'it is earned by the second friend, and waits through the first minutes');
  const waits = await ev(() => {
    ready2play();
    glade.jump('mesa');
    go(20);
    const away = !LandEvents.running();
    glade.jump('forest');
    glade.hour(11);
    go(15);
    const day = !LandEvents.running();
    glade.hour(23);
    window.paths0 = G.cur.paths.length;
    for (let i = 0; i < 400 && !LandEvents.running(); i++) go(0.1);
    return { away, day, now: LandEvents.playing(), cue: said() };
  });
  say(waits.away && waits.day && waits.now && waits.now.id === 'fallen-star', 'it waits while you are away, and for the night');
  say(waits.cue.includes('One star is brighter'), 'the player is told where to look');
  const left = await ev(() => {
    go(4.5);
    const early = G.cur.paths.length === paths0 && glade.save.land['fallen-star'] === 1;
    glade.jump('mesa');
    go(1);
    const stop = !LandEvents.running() && glade.save.land['fallen-star'] === 1;
    glade.jump('forest');
    for (let i = 0; i < 400 && !LandEvents.running(); i++) go(0.1);
    return { early, stop, runs: LandEvents.running(), land: glade.save.land, played: glade.save.played };
  });
  say(left.early && left.stop && left.runs, 'leaving before the land changes loses nothing: it plays again ' + JSON.stringify(left));
  await ev(() => go(5));
  await pic('star');
  const kept = await ev(() => {
    go(1.5);
    const part = G.cur.things.find(t => t.id === 'fallen-star-post').part, mid = part.fade;
    go(6);
    return { mid, land: glade.save.land['fallen-star'], fade: part.fade, ways: G.cur.paths.length - paths0, text: said(), end: !LandEvents.running() };
  });
  say(kept.mid > 0 && kept.mid < 1 && kept.land === 2 && kept.fade === 1 && kept.ways === 1 && kept.end && kept.text.includes('The fallen-star'), `the land changes and is named (${JSON.stringify(kept)})`);
  await pic('star-after');
  const visit = await ev(() => {
    const e = G.cur.events[0];
    for (let i = 0; i < 200; i++) {
      go(0.5);
      if (Critters.herd('forest').some(b => Math.hypot(b.x - e.x, b.y - e.y) < 9)) return i / 2;
    }
    return -1;
  });
  say(visit >= 0, `a friend goes to look (${visit} s)`);
  const gap = await ev(() => {
    glade.debug.bond(a, 99);
    go(30);
    const held = glade.save.land['elder-bloom'] === 1 && !LandEvents.running();
    ready2play();
    for (let i = 0; i < 400 && !LandEvents.running(); i++) go(0.1);
    go(5);
    return { held, id: (LandEvents.playing() || {}).id };
  });
  say(gap.held && gap.id === 'elder-bloom', 'a second one keeps its distance');
  await pic('sprout');
  const second = await ev(() => {
    go(9);
    ready2play();
    go(30);
    Journal.show('notes');
    const n = G.cur.things.filter(t => t.id === 'fallen-star-post').length;
    return { gone: n === 0, once: !LandEvents.running(), ways: G.cur.paths.length - paths0, page: document.body.innerText.includes('The fallen-star') && document.body.innerText.includes('The elder-bloom') };
  });
  say(second.gone && second.once && second.ways === 2 && second.page, `it can take a thing away, each happens once, both have a page (${JSON.stringify(second)})`);
  // any order, and the same land after loading
  const order = await ev(() => {
    Journal.close();
    const L = World.ready.forest.events, look = () => {
      delete World.ready.forest;
      const h = World.build('forest');
      return { t: h.things.filter(t => t.late).length, n: !!h.nodes['fallen-star'] && !!h.nodes['elder-bloom'], w: h.waiting.length, p: h.paths.length, post: h.things.some(t => t.id === 'fallen-star-post'), f: JSON.stringify(h.finds.map(f => [f.key, f.x, f.y])) };
    };
    glade.save.ruin.forest = 1; // with the ruin's own change as well
    World.trialEvents.forest = L;
    const one = look();
    World.trialEvents.forest = L.slice().reverse();
    const two = look();
    glade.save.ruin.forest = 0;
    glade.save.land = {};
    const bare = look();
    return { one, same: JSON.stringify(one) === JSON.stringify(two), finds: one.f === bare.f, bare: bare.t === 0 };
  });
  say(order.same && order.one.n && !order.one.w && !order.one.post && order.finds && order.bare, `after loading the land is the same in either order, and finds stay put (${order.one.t} new things)`);
  const saved = await ev(() => {
    const s = Save.load(JSON.stringify({ light: 3, land: 'x', beasts: [] })), t = Save.load(JSON.stringify({ land: { 'fallen-star': 2 }, played: 77 }));
    return s.light === 3 && !Object.keys(s.land).length && t.land['fallen-star'] === 2 && t.played === 77;
  });
  say(saved, 'old and broken saves load');
  const shadow = await ev(() => {
    glade.jump('coastal');
    const h = G.cur, at = Object.values(h.nodes).find(([x, y]) => !World.isDeep(y) && h.paints.ground.has(x + 3, y - 5) && World.inside(h.regions[0], x, y)),
      sum = () => {
        const q = h.ground.q || 1, d = h.ground.getContext('2d').getImageData((at[0] - 5) * q, (at[1] - 8 - h.groundY) * q, 16 * q, 6 * q).data;
        return d.reduce((s, v, i) => s + (i % 4 < 3 ? v : 0), 0);
      },
      before = sum(), e = standIn('coastal', 'x', 'star', 0, [90, 90, 90]);
    Object.assign(e, { x: at[0], y: at[1], overlay: null, links: [], nodes: {} });
    e.things[0].x = at[0];
    e.things[0].y = at[1];
    const part = World.join(h, e, { fade: 0 }), joined = sum();
    go(4);
    return { ok: joined === before && sum() < before * 0.95 && part.fade === 1, was: before, now: sum() };
  });
  say(shadow.ok, `a new thing gets its shadow while it fades in, without loading again (${shadow.was} to ${shadow.now})`);
  // every kind of moment, for looking at
  for (const [i, kind] of ['storm', 'whale', 'migration', 'quake'].entries()) {
    const r = await ev(([kind, i]) => {
      const hab = ['mesa', 'coastal', 'alpine', 'mesa'][i], id = ['first-flood', 'whale-song', 'sky-lanterns', 'sun-gate'][i];
      glade.debug.events(hab, [standIn(hab, id, kind, 60, [240, 180, 90])]);
      glade.jump(hab);
      glade.hour(kind === 'migration' ? 21 : 11);
      go(2);
      glade.debug.landEvent(id);
      go(CONFIG.land.lead + CONFIG.land.lasts[kind] * (CONFIG.land.lands[kind] - 0.02));
      return LandEvents.playing().landed === false;
    }, [kind, i]);
    await pic(kind);
    const done = await ev(() => {
      const id = LandEvents.playing().id;
      go(9);
      return !LandEvents.running() && glade.save.land[id] === 2;
    });
    say(r && done, `${kind} plays and leaves its mark`);
  }
  // the ones the habitats bring themselves
  await start(null, true);
  for (const hab of ['forest', 'coastal', 'alpine', 'mesa']) {
    const ids = await ev(hab => (glade.debug.unlock(hab), glade.jump(hab), [World.build(hab).events.map(e => e.id), Object.keys(LandEvents.EARNED[hab])]), hab);
    if (!ids[0].length) console.log(`NOTE ${hab}: brings no events yet`);
    for (const id of ids[0]) {
      const r = await ev(([hab, id]) => {
        const e = G.cur.events.find(e => e.id === id), n = G.cur.paths.length;
        glade.debug.landEvent(id);
        go(CONFIG.land.lead + CONFIG.land.lasts[LandEvents.playing() ? e.moment : 'whale'] + 4);
        const from = World.nearest(G.cur, ...G.cur.start),
          miss = Object.keys(e.nodes || {}).filter(k => { const q = World.nearest(G.cur, ...e.nodes[k]); return q.d > 3 || !World.route(G.cur, from, q); });
        glade.debug.look(e.x, e.y);
        return { name: e.name, done: glade.save.land[id] === 2, ways: G.cur.paths.length - n, want: (e.links || []).length, miss, waiting: G.cur.waiting.length };
      }, [hab, id]);
      say(ids[1].includes(id) && r.done && r.ways === r.want && !r.miss.length, `${hab}: ${id} ${JSON.stringify(r)}`);
      await pic('own-' + id);
    }
  }
  say(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 3).join(' | '));
  await b.close();
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', e.message.split('\n').slice(0, 4).join(' '));
  process.exit(1);
});
