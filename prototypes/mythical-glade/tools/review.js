// node tools/review.js [folder] [picture folder]  -> what the second review asked for: ruin results, telling bubbles, the goal line,
// coming back, the start lawn, and friends that walk to a mist. Under a minute.
const { chromium } = require('playwright'),
  path = require('path'),
  dir = path.resolve(process.argv[2] || '.'),
  pics = process.argv[3];
(async () => {
  const b = await chromium.launch(),
    errs = [];
  let bad = 0,
    p;
  const say = (ok, s) => {
      if (!ok) bad++;
      console.log(ok ? 'PASS' : 'FAIL', s);
    },
    ev = (f, a) => p.evaluate(f, a),
    pic = async n => {
      if (!pics) return;
      await ev(() => glade.draw());
      await p.waitForTimeout(350);
      await p.screenshot({ path: `${pics}/${n}.png` });
    };
  const open = async (q = '?light=count', w = 390, h = 760, look = '') => {
    p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text()));
    await p.goto('file://' + dir + '/index.html' + q + look);
    await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
    await ev(() => {
      glade.stop();
      glade.debug.event('none');
      glade.hour(11);
      window.go = s => {
        for (let i = 0; i < s * 20; i++) glade.step(0.05);
      };
      window.goal = () => Goals.now().text;
      window.moss = (bond = 0) => {
        glade.save.eggs.length = 0;
        const b = glade.debug.beast(glade.debug.add('mossback', 'bold'));
        b.d.bond = bond;
        b.stir = 9999;
        Critters.settle(b, G.cur, ...G.cur.start);
        return b;
      };
    });
  };
  // the ruin in the Mesa, alone, with the other mists still there
  for (const [w, h] of [[390, 760], [360, 640]]) {
    await open('?watercolour&light=count', w, h);
    const r = await ev(() => {
      glade.jump('mesa');
      glade.debug.unlock('mesa', G.cur.regions.find(r => r.ruin).id);
      glade.debug.look(G.cur.ruin.x, G.cur.ruin.y);
      const a = G.cur.after,
        shut = !!World.mistAt(G.cur, a.x, a.y);
      glade.save.light = 10;
      UI.ruinSheet();
      document.getElementById('shGo').onclick();
      let t = 0;
      while (!glade.save.changed.mesa && t < 30) go(0.5), (t += 0.5);
      go(3);
      const s = document.getElementById('say').getBoundingClientRect(),
        o = a.overlay,
        top = document.getElementById('goal').getBoundingClientRect().bottom,
        low = document.querySelector('[data-h]').getBoundingClientRect().top,
        clear = s.top > 380 ? [top, s.top] : [s.bottom, low],
        water = [G.toPage(o.x, o.y)[1], G.toPage(o.x, o.y + o.h)[1]],
        veil = [0, 0.25, 0.5, 0.75, 1].filter(k => World.mistAt(G.cur, G.cam + 2 + k * (G.VW - 4), a.y)).length;
      return { shut, t, clear, water, veil, at: G.toPage(a.x, a.y)[1], open: !World.mistAt(G.cur, a.x, a.y), says: document.getElementById('say').textContent };
    });
    say(r.shut && r.open && r.t <= 10, `${w}x${h}: the Mesa ruin shows its result after ${r.t} s, though it lay under mist`);
    const mid = (r.clear[0] + r.clear[1]) / 2;
    say(Math.abs(r.at - mid) < 60 && r.water[0] > r.clear[0] && r.water[1] < r.clear[1] && !r.veil, `and it is whole, in the middle of the clear part (${Math.round(r.at)}, middle ${Math.round(mid)}, water ${r.water.map(Math.round)} within ${r.clear.map(Math.round)}, ${r.veil} of 5 places veiled)`);
    await pic(`mesa-${w}`);
    await p.close();
  }
  // the telling bubble
  await open('?watercolour&light=count', 390, 760);
  let r = await ev(() => {
    const b = moss();
    b.d.tried.berry = 1;
    window.m = b;
    const first = goal();
    let t = 0;
    while (!b.moment && t < 30) go(0.25), (t += 0.25);
    return { first, t, then: goal() };
  });
  say(/bubble/.test(r.first) && /^Tap the bubble/.test(r.then) && r.t <= 10, `the goal asks for the bubble (${r.first} / ${r.then}), which comes after ${r.t} s`);
  await ev(() => (UI.goal(), glade.debug.look(m.x, m.y - 20)));
  await pic('bubble');
  r = await ev(() => {
    Critters.greet(m);
    return { known: Object.keys(m.d.known), hello: m.act === 'happy' && m.d.greeted > 0, card: document.getElementById('sheet').textContent };
  });
  say(r.known.length === 1 && r.hello && /You noticed/.test(r.card), 'one tap, the first one ever, gives the hello and the fact');
  await pic('told');
  r = await ev(() => {
    UI.closeSheet();
    m.d.known = {};
    m.moment = null;
    m.nextMoment = 30;
    m.stir = 0;
    m.act = 'sleep';
    m.t = 60;
    let t = 0;
    while (!m.moment && t < 30) go(0.25), (t += 0.25);
    const s = [t, m.act, m.moment && m.moment.fact];
    m.d.known.trait = 1;
    m.moment = null;
    return s;
  });
  say(r[0] <= 10 && r[2], `it also comes while the friend sleeps (${r})`);
  // the goal line
  r = await ev(() => {
    const S = glade.save,
      o = [];
    S.wish = { id: m.d.id, want: 'food:nutcap', at: G.now() };
    S.forage.forest.list = [];
    m.d.fed = 0;
    o.push(goal());
    S.bag.nutcap = 1;
    o.push(goal());
    S.light = 10;
    glade.debug.unlock('forest', G.cur.regions.find(r => r.ruin).id);
    o.push(goal());
    UI.ruinSheet();
    UI.closeSheet();
    o.push(goal());
    S.light = 0;
    o.push(goal());
    S.endless = 'on';
    return o;
  });
  say(!/nutcap|wish/i.test(r[0]) && /nutcap/.test(r[1]), `a wish leads only when it can be granted (${r[0]} / ${r[1]})`);
  say(/^Look at the/.test(r[2]) && /^Restore the/.test(r[3]) && /nutcap/.test(r[4]), `a ruin just found comes first, then the rest (${r.slice(2).join(' / ')})`);
  await p.close();
  await open('', 390, 760);
  r = await ev(() => {
    const b = moss(),
      o = [];
    b.d.tried.berry = b.d.known.trait = 1;
    o.push(goal());
    glade.debug.unlock('forest', G.cur.regions.find(r => r.ruin).id);
    glade.save.sawRuin.forest = 1;
    o.push(goal());
    glade.save.ruin.forest = 1;
    o.push(goal());
    return { o, free: Light.free(), light: glade.save.light };
  });
  say(r.free && !r.light && !r.o.some(t => /light/i.test(t)), `with endless light no goal asks for light (${r.o.join(' / ')})`);
  await p.close();
  // coming back
  await open('?watercolour&light=count', 390, 760);
  for (const bond of [6, 60]) {
    r = await ev(async bond => {
      const S = glade.save;
      S.beasts.length = 0;
      Critters.herd('forest').length = 0;
      const b = moss(bond),
        n = (S.traces.forest = { at: G.now(), list: [] }).list;
      if (bond === 60) n.push({ key: 'x', kind: 'secret', able: 'dig', x: G.cur.start[0], y: G.cur.start[1] });
      S.light = 3;
      Away.greet(480);
      const text = document.getElementById('sheet').textContent,
        shown = +document.getElementById('lightN').textContent,
        btn = document.getElementById('shShow');
      window.back = { text, right: shown === S.light, btn: !!btn };
      return back;
    }, bond);
    await pic('back-' + bond);
    const f = await ev(async () => {
      document.getElementById('shShow').onclick();
      go(4);
      const f = glade.debug.finds().find(f => f.kind === 'gift');
      return f && { at: G.toPage(f.x, f.y), n: glade.debug.finds().filter(f => f.kind === 'gift').length };
    });
    await pic('gift-' + bond);
    say(r.right && r.btn && f && f.at[0] > 0 && f.at[0] < 390 && f.at[1] > 100 && f.at[1] < 640, `after 8 hours (bond ${bond}) the count is right and Show me leads to a gift on the land: ${r.text}`);
    const t = await ev(() => {
      const f = glade.debug.finds().find(f => f.kind === 'gift'),
        was = JSON.stringify([glade.save.bag, glade.save.light]);
      Finds.take(G.cur, f);
      return was !== JSON.stringify([glade.save.bag, glade.save.light]) && !glade.debug.finds().includes(f);
    });
    say(t, 'and a tap picks it up');
  }
  // the start lawn
  r = await ev(() => {
    const S = glade.save;
    S.beasts.length = 0;
    Critters.herd('forest').length = 0;
    const b = moss();
    let tilt = 0,
      climb = 0,
      hop = 0,
      n = 0;
    for (let i = 0; i < 60 * 30; i++) {
      glade.step(1 / 30);
      tilt = Math.max(tilt, Math.abs(b.tilt));
      if (b.pose === 'climb' && Math.hypot(b.x - G.cur.start[0], b.y - G.cur.start[1]) < 120) climb++;
      hop = Math.max(hop, b.hop);
      n++;
    }
    return { tilt: (tilt * 180) / Math.PI, climb, hop };
  });
  say(r.tilt < 10 && !r.climb && r.hop < 3, `Mossback stays level for a minute: most lean ${r.tilt.toFixed(1)} degrees, climb pose ${r.climb}, highest hop ${r.hop.toFixed(1)}`);
  await ev(() => {
    const b = Critters.herd('forest')[0];
    Critters.settle(b, G.cur, G.cur.start[0] - 40, G.cur.start[1] + 22);
    b.route = null;
    go(0.3);
    glade.debug.look(b.x, b.y - 10);
  });
  await pic('lawn');
  // asking a friend to a mist
  for (const id of ['forest', 'coastal']) {
    r = await ev(id => {
      glade.jump(id);
      const S = glade.save,
        sp = id === 'forest' ? 'mossback' : 'shellop',
        h = G.cur,
        m = h.regions.find(r => r.lift && r.lift.by === 'lead');
      S.beasts.length = 0;
      Critters.herd(id).length = 0;
      const b = glade.debug.beast(glade.debug.add(sp, 'bold'));
      b.d.bond = 7;
      Critters.settle(b, h, ...h.start);
      for (const r of h.regions) if (r.n && r.n < m.n) glade.debug.unlock(id, r.id);
      UI.card(b);
      const btn = document.getElementById('shLead');
      if (!btn) return { text: 'no button' };
      window.led = b;
      window.mist = m;
      const y0 = b.y;
      btn.onclick();
      let t = 0,
        off = 0,
        top = y0;
      while (m.gone < 0.01 && t < 180) {
        go(0.5);
        t += 0.5;
        const [x, y] = G.toPage(b.x, b.y);
        if (t > 3 && (x < 0 || x > 390 || y < 60 || y > 700)) off++;
        top = Math.min(top, b.y);
        if (t === 12) window.half = 1;
      }
      return { text: btn.textContent, t, off, up: Math.round(y0 - top), gone: m.gone };
    }, id);
    say(r.gone > 0 && !r.off, `${id}: "${r.text}": it walks there itself in ${r.t} s, ${r.up} up, never out of view (${r.off}), and the mist opens`);
    await pic('led-' + id);
  }
  await ev(() => Journal.show('friends'));
  await pic('journal');
  say(await ev(() => !/mystery|under mist/i.test(document.getElementById('page').textContent)), 'the journal lists only what is known');
  await p.close();
  say(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 3).join(' | '));
  await b.close();
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', e.message.split('\n').slice(0, 4).join(' '));
  process.exit(1);
});
