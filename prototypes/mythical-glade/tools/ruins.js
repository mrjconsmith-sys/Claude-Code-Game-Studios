// node tools/ruins.js [folder] [picture folder]  -> what a restored ruin opens, and stones that work together.
// Uses a small stand-in place of its own, so it does not depend on what the habitats bring.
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
      await ev(() => {
        G.parts.length = 0;
        glade.draw();
      });
      await p.screenshot({ path: `${pics}/${n}.png` });
    };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const start = async fresh => {
    if (fresh) {
      await ev(() => {
        Save.off = true;
        localStorage.clear();
      });
      await p.goto('about:blank');
    }
    await p.goto('file://' + dir + '/index.html?light=count');
    await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
    await ev(() => {
      glade.stop();
      glade.debug.event('none');
      glade.hour(11);
      window.go = s => {
        for (let i = 0; i < s * 20; i++) glade.step(0.05);
      };
      // a plank path up into the air from the first home node, with a post at its end
      window.standIn = id => {
        const h = World.build(id),
          [n, at] = Object.entries(h.nodes).find(([, q]) => World.inside(h.regions[0], q[0], q[1]) && q[0] > 60 && q[0] < 300 && !World.isDeep(q[1])),
          x = at[0] + 70,
          y = at[1] - 70;
        const post = new Paint(20, 40);
        for (let i = 6; i < 14; i++) for (let j = 0; j < 40; j++) post.rgb(i, j, [230, 120, 80]);
        return {
          id: 'try', name: 'The Trial Step', says: 'A way that was not here before.', x, y,
          things: [{ x, y, w: 20, h: 40, p: post }],
          spots: [['sunbell', x - 14, y + 2]],
          nodes: { try1: [x, y], try2: [x + 40, y] },
          links: [[n, 'try1', undefined, { pts: [[at[0] + 35, at[1] - 30]] }], ['try1', 'try2']],
          overlay: { x: x - 40, y: y - 4, w: 100, h: 14, z: y - 20, paint: () => {
            const o = new Paint(100, 14);
            for (let i = 0; i < 100; i++) for (let j = 0; j < 14; j++) o.rgb(i, j, [70, 190, 200]);
            return o;
          } },
        };
      };
    });
  };
  await start();
  const plain = await ev(() => {
    const D = glade.debug;
    glade.jump('mesa');
    const h = World.ready.mesa;
    delete h.after;
    const n = [h.things.length, h.paths.length];
    glade.save.ruin.mesa = 1;
    go(12);
    const same = h.things.length === n[0] && h.paths.length === n[1] && !glade.save.changed.mesa;
    D.add('emberlope');
    return same;
  });
  say(plain, 'a ruin that opens nothing changes nothing');
  await ev(() => {
    const D = glade.debug;
    glade.jump('forest');
    window.id1 = D.add('mossback', 'curious');
    D.beast(id1).stir = 9999;
    D.after('forest', standIn('forest'));
    window.was = [G.cur.things.length, G.cur.paths.length];
    glade.save.light = 20;
    D.unlock('forest', G.cur.regions.find(r => r.ruin).id);
    UI.ruinSheet();
    document.getElementById('shGo').onclick();
    go(2);
  });
  const early = await ev(() => ({ shown: !!glade.save.changed.forest, late: G.cur.things.filter(t => t.late).length, fade: G.cur.fadeIn }));
  say(!early.shown && early.late === 3 && early.fade === 0, 'the new place joins the land, and waits until the ruin has risen');
  await ev(() => go(5.2));
  const mid = await ev(() => ({ shown: !!glade.save.changed.forest, fade: G.cur.fadeIn, text: document.getElementById('say').textContent, dx: Math.abs(G.goalX + G.VW / 2 - G.cur.after.x), goal: G.goalX }));
  say(mid.shown && mid.fade < 1 && mid.text.includes('The Trial Step') && mid.text.includes('not here before'), `it is named while it fades in (${mid.fade.toFixed(2)})`);
  await ev(() => go(1.2));
  await pic('fading');
  const end = await ev(async () => {
    let met = 0;
    for (let i = 0; i < 120 && !met; i++) {
      go(0.5);
      const b = glade.debug.beast(id1);
      if (Math.hypot(b.x - G.cur.after.x, b.y - G.cur.after.y) < 8) met = i / 2 + 0.5;
    }
    const a = G.cur.after, view = Math.hypot(G.cam + G.VW / 2 - a.x, 0) < 60 || G.cam < 1;
    return { met, view, fade: G.cur.fadeIn };
  });
  say(end.view && end.fade === 1, 'the view goes there and the place is whole');
  say(end.met > 0, `a friend walks over to look (after ${end.met} s)`);
  await pic('opened');
  const uses = await ev(() => {
    let n = 0;
    for (let i = 0; i < 400; i++) if (World.anywhere(G.cur, null).li >= was[1]) n++;
    const q = World.nearest(G.cur, G.cur.after.x + 40, G.cur.after.y), r = World.route(G.cur, glade.debug.beast(id1), q);
    return n > 0 && q.li >= was[1] && !!r;
  });
  say(uses, 'creatures use the new ways afterwards');
  await ev(() => Journal.show('notes'));
  say(await ev(() => document.body.innerText.includes('The Trial Step')), 'the journal has a page for it');
  await pic('journal');
  // the same save, loaded again
  const again = await ev(() => {
    Journal.close();
    const a = World.ready.forest.after, places = h => JSON.stringify(h.finds.map(f => [f.key, f.x, f.y]));
    delete World.ready.forest;
    glade.save.ruin.forest = 0;
    const finds = places(World.build('forest')); // the same save on land without the new place
    glade.save.ruin.forest = 1;
    delete World.ready.forest;
    glade.jump('forest');
    const h = G.cur;
    UI.say('-');
    go(8);
    return { live: !!h.nodes.try1 && h.things.filter(t => t.late).length === 3, whole: h.fadeIn === 1, quiet: document.getElementById('say').textContent === '-', finds: finds === places(h) };
  });
  say(again.live && again.whole && again.quiet, 'after loading, the place is there at once and is not announced again');
  say(again.finds, 'finds stay where they were');
  const misty = await ev(() => {
    const h = World.ready.alpine, r = h.regions.find(r => !r.home), a = standIn('alpine');
    glade.jump('alpine');
    a.x = (Math.max(0, r.x0) + Math.min(W, r.x1)) / 2;
    a.y = (r.y0 + r.y1) / 2;
    h.after = a;
    const shut = !!World.mistAt(h, a.x, a.y);
    glade.save.ruin.alpine = 1;
    go(10);
    return shut && !World.mistAt(h, a.x, a.y) && glade.save.changed.alpine === 1;
  });
  say(misty, 'a new place under mist is shown within ten seconds, and the mist over it goes');

  // ---- two stones ----
  await p.waitForTimeout(2600); // the words about the ruin come on a real timer
  const pair = await ev(() => {
    glade.jump('forest');
    glade.hour(23);
    go(8); // the first visitor of the night is announced before the stones are set down
    const S = glade.save, [x, y] = G.cur.start, set = (k, x) => (S.totems[k] = { hab: 'forest', x, y, does: STORY[k].totem.does });
    set('forest', x - 20);
    set('alpine', x + 20 + CONFIG.pair.within);
    go(2);
    const far = !Object.keys(S.pairs).length;
    S.totems.alpine.x = x + 20;
    const f = G.cur.things.find(q => q.flower && FLOWERS[q.flower].by === 'day' && !q.deep);
    const was = Render.openNow(f);
    f.x = x; f.y = y;
    go(2);
    return { far, near: !!S.pairs['bloom+calm'], open: was < 0.3 && Render.openNow(f) === 1, text: document.getElementById('say').textContent };
  });
  say(pair.far && pair.near && pair.text.includes('The endless hour'), `two stones do nothing far apart; close together they are found and named (${JSON.stringify(pair)})`);
  say(pair.open, 'a day flower between them stays open at night');
  for (const [k, l] of [['bloom+calm', ['forest', 'alpine']], ['food+warm', ['coastal', 'mesa']], ['calm+warm', ['alpine', 'mesa']], ['bloom+food', ['forest', 'coastal']]]) {
    const ok = await ev(([k, l]) => {
      const S = glade.save, [x, y] = G.cur.start;
      for (const t in S.totems) delete S.totems[t];
      l.forEach((t, i) => (S.totems[t] = { hab: 'forest', x: x - 20 + i * 40, y, does: STORY[t].totem.does }));
      glade.hour(k === 'bloom+food' ? 11 : 20.5);
      go(k === 'food+warm' ? 25 : 3);
      glade.debug.look(x, y - 20);
      return Pairs.active(G.cur).length === 1 && S.pairs[k] === 1;
    }, [k, l]);
    say(ok, k + ' works and is remembered');
    await pic('pair-' + k.replace('+', '-'));
  }
  say(await ev(() => {
    glade.jump('mesa');
    glade.save.beasts.length = glade.save.eggs.length = 0;
    const away = Goals.now().text;
    glade.jump('forest');
    G.cur.finds.push({ kind: 'heap', x: 100, y: 380 });
    const home = Goals.now().text;
    glade.jump('mesa');
    return !/^Tap/.test(Goals.now().text) && Goals.now().text.includes('Elderwood') && home === 'Tap the rustling leaves';
  }), 'the first goal only says to tap leaves where there are leaves');
  // both looks can paint it
  await ev(() => {
    glade.jump('forest');
    glade.hour(11);
    glade.style('watercolour');
    glade.debug.look(G.cur.after.x, G.cur.after.y);
  });
  await pic('watercolour');
  await ev(() => glade.style('pixel'));
  // the places the habitats bring themselves
  for (const id of ['forest', 'coastal', 'alpine', 'mesa']) {
    await start(true);
    const r = await ev(async id => {
      const D = glade.debug, sp = Object.keys(SPECIES).find(k => SPECIES[k].habitat === id), S = glade.save;
      glade.jump(id);
      if (!G.cur.after) return null;
      S.changed = glade.save.changed = {};
      S.ruin[id] = 0;
      S.beasts.length = 0;
      Critters.herd(id).length = 0;
      D.unlock(id);
      const b = D.beast(D.add(sp, 'curious')), n = G.cur.paths.length, a = G.cur.after;
      b.stir = 9999;
      S.ruin[id] = 1;
      let there = 0;
      for (let i = 0; i < 400 && !there; i++) {
        go(0.5);
        if (Math.hypot(b.x - World.nearest(G.cur, a.x, a.y).x, b.y - World.nearest(G.cur, a.x, a.y).y) < 9) there = i / 2;
      }
      await new Promise(f => setTimeout(f, 50));
      const miss = Object.keys(a.nodes).filter(k => { const q = World.nearest(G.cur, ...a.nodes[k]); return q.d > 3 || !World.route(G.cur, b, q); });
      D.look(a.x, a.y);
      return { name: a.name, there, miss, ways: G.cur.paths.length - n, want: a.links.length };
    }, id);
    if (!r) {
      console.log(`NOTE ${id}: its ruin opens no new place yet`);
      continue;
    }
    say(r.there > 0 && !r.miss.length && r.ways === r.want, `${id}: ${r.name} opens, a friend is there after ${r.there} s, ${r.ways} new ways ${r.miss}`);
    await pic('place-' + id);
  }
  await start(true);
  // food by a full friend, with a visitor about
  say(await ev(() => {
    glade.jump('forest');
    const D = glade.debug, id = D.add('mossback'), b = D.beast(id), h = G.cur;
    D.unlock('forest'); // a visitor only comes once some mist has lifted
    glade.hour(22);
    glade.save.wakes.forest = { day: 9, night: 9 };
    go(8);
    const w = Critters.herd('forest').find(q => q.wild);
    if (!w) return false;
    b.d.fed = G.now();
    glade.save.bag.berry = 1;
    h.drops = [];
    return Finds.putDown(h, 'berry', b.x, b.y) && h.drops.length === 1;
  }), 'food set down by a full friend stays on the ground for a visitor');
  say(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 3).join(' | '));
  await b.close();
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', e.message.split('\n').slice(0, 4).join(' '));
  process.exit(1);
});
