// node tools/mysteries.js [folder] [picture folder]  -> four old things and a shut place, tapped open.
// Uses small stand-ins in every habitat, then whatever mysteries the habitats bring themselves.
const { chromium } = require('playwright'),
  path = require('path'),
  dir = path.resolve(process.argv[2] || '.'),
  pics = process.argv[3];
const IDS = { forest: ['ribbon', 'cup', 'bootprint', 'songbook'], coastal: ['bottle', 'oar', 'bellrope', 'chart'], alpine: ['mitten', 'sled', 'lens', 'thermos'], mesa: ['sandal', 'brush', 'tile', 'sundial'] };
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
      await p.waitForTimeout(250);
      await p.screenshot({ path: `${pics}/${n}.png` });
    };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const start = async (save, own) => {
    await ev(() => window.Save && (Save.off = true)).catch(() => {});
    await p.goto('file://' + dir + '/index.html?watercolour&light=count');
    await ev(s => {
      Save.off = true;
      s === null ? localStorage.clear() : localStorage.setItem('mythical-glade', s);
    }, save);
    await p.goto('about:blank');
    await p.goto('file://' + dir + '/index.html?watercolour&light=count');
    await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
    await ev(([own, IDS]) => {
      glade.stop();
      glade.debug.event('none');
      glade.hour(11);
      window.go = s => {
        for (let i = 0; i < s * 20; i++) glade.step(0.05);
      };
      // Where a world point is on the page, and whether the panel, the header or the edge hides it.
      window.clear = (x, y) => {
        const [px, py] = G.toPage(x, y), s = document.getElementById('sheet').getBoundingClientRect();
        return px > 0 && px < innerWidth && py > 60 && (!document.getElementById('sheet').classList.contains('on') || py <= s.top);
      };
      // four coloured blocks on nodes of the first region, a door at a fifth, a room behind it
      window.standIn = hab => {
        const h = World.build(hab), box = (w, hh, c) => {
            const q = new Paint(w, hh);
            for (let i = 0; i < w; i++) for (let j = 0; j < hh; j++) q.rgb(i, j, c);
            return q;
          },
          l = Object.entries(h.nodes).filter(([, q]) => World.inside(h.regions[0], ...q)).map(([n, q]) => [n, ...q]),
          m = {
            clues: IDS[hab].map((id, i) => ({ id, x: l[i][1] + 14, y: l[i][2], foot: 13, paint: () => box(16, 14, [200, 60 + i * 40, 90]) })),
            door: { x: l[4][1] - 12, y: l[4][2] - 34, w: 24, h: 32 },
            secret: { id: hab + '-secret', name: 'The Test Room', says: 'It was here all along.', x: l[4][1], y: l[4][2], nodes: { sec1: [l[4][1] + 20, l[4][2] - 20] }, links: [[l[4][0], 'sec1']],
              things: [{ id: hab + '-room', x: l[4][1], y: l[4][2], w: 30, h: 36, p: box(30, 36, [250, 220, 120]) }], spots: [['sunbell', l[4][1] + 24, l[4][2] + 2]] },
          };
        glade.debug.mystery(hab, m);
        return m;
      };
      window.tapAt = (x, y) => {
        glade.debug.look(x, y);
        Input.tap(...G.toPage(x, y));
      };
      if (!own) for (const k in World.ready) Mysteries.place(World.ready[k], null);
    }, [own, IDS]);
  };
  await start(null);
  const none = await ev(() => {
    const n = [G.cur.things.length, G.cur.paths.length];
    go(5);
    Journal.show('notes');
    const empty = document.querySelector('#page .empty');
    Journal.close();
    return !G.cur.clues.length && !!empty && G.cur.things.length === n[0] && G.cur.paths.length === n[1] && Mysteries.find('cup').includes('no cup');
  });
  say(none, 'a habitat without a mystery is as it was');
  for (const hab of Object.keys(IDS)) {
    await ev(hab => {
      window.m = standIn(hab);
      glade.jump(hab);
      window.friend = glade.debug.add({ forest: 'mossback', coastal: 'shellop', alpine: 'frostram', mesa: 'emberlope' }[hab]);
      go(1);
      Critters.herd(hab).forEach(b => (b.moment = null, b.x = b.d.x = G.cur.start[0] + 60, b.y = b.d.y = G.cur.start[1]));
      window.ways = G.cur.paths.length;
    }, hab);
    const shut = await ev(() => {
      tapAt(m.door.x + 12, m.door.y + 14);
      return { said: document.getElementById('say').textContent, open: Mysteries.isOpen(G.cur) };
    });
    say(!shut.open && shut.said.includes('shut'), `${hab}: the door is shut. "${shut.said}"`);
    const got = [];
    for (const i of [2, 0, 3, 1]) {
      const r = await ev(i => {
        const c = G.cur.clues[i];
        Critters.herd(G.cur.id).forEach(b => (b.moment = null));
        glade.debug.look(c.x, c.y - 100); // low on the screen, where the panel comes up
        Input.tap(...G.toPage(c.x, c.y - 6));
        const text = document.getElementById('sheet').textContent;
        go(3);
        return { id: c.id, text, place: Object.values(Mysteries.PLACES[G.cur.id]).some(q => text.includes(q[0])), clear: clear(c.x, c.y - 1) && clear(c.x, c.y - 12), kept: !!glade.save.clues[G.cur.id][c.id] };
      }, i);
      got.push(r);
      if (i === 0) await pic(hab + '-clue');
      await ev(() => UI.closeSheet());
      if (i === 0) {
        const gap = await ev(() => {
          Journal.show('notes');
          const t = [...document.querySelectorAll('.tale')].pop(), r = { scraps: t.querySelectorAll('.scrap').length, gaps: t.querySelectorAll('.gap').length, digits: /\d/.test(t.textContent) };
          return r;
        });
        if (hab === 'forest') await pic('journal-gaps');
        await ev(() => Journal.close());
        say(gap.scraps === 2 && gap.gaps === 2 && !gap.digits, `${hab}: the journal page has two scraps and quiet gaps, no numbers`);
      }
    }
    say(got.every(r => r.kept && r.place && r.clear), `${hab}: each opens a card that names a landmark and stays in sight above it ${got.filter(r => !(r.kept && r.place && r.clear)).map(r => JSON.stringify(r)).join()}`);
    const lead = await ev(() => {
      const [x, y] = [m.door.x + 12, m.door.y + 32], b = Critters.find(friend), d0 = Math.hypot(b.x - x, b.y - y);
      let best = d0;
      go(2);
      const said = document.getElementById('say').textContent;
      for (let i = 0; i < 160 && best > 14; i++) { go(0.25); best = Math.min(best, Math.hypot(b.x - x, b.y - y)); }
      return { said, from: Math.round(d0), to: Math.round(best) };
    });
    say(lead.said.includes('looks up') && lead.to <= 14, `${hab}: a friend looks up and walks there ${JSON.stringify(lead)}`);
    const opened = await ev(() => {
      Critters.herd(G.cur.id).forEach(b => { b.x = b.d.x = G.cur.start[0]; b.y = b.d.y = G.cur.start[1]; b.route = null; b.moment = null; });
      tapAt(m.door.x + 12, m.door.y + 14);
      const part = G.cur.parts[G.cur.parts.length - 1], early = part.fade;
      go(6);
      return { early, fade: part.fade, ways: G.cur.paths.length - ways, saved: glade.save.secrets[G.cur.id], text: document.getElementById('sheet').textContent, clear: clear(m.secret.x, m.secret.y) };
    });
    await pic(hab + '-open');
    say(opened.early < 0.1 && opened.fade === 1 && opened.ways === 1 && opened.saved === 1 && opened.clear && /The Test Room/.test(opened.text) && /keeper/.test(opened.text) && /whoever came next/.test(opened.text), `${hab}: it opens for good, with its own way in and the end of the story`);
    const again = await ev(() => {
      UI.closeSheet();
      const id = G.cur.id;
      delete World.ready[id];
      const h = World.build(id);
      return h.things.filter(t => t.id === id + '-room').length === 1 && !!h.nodes.sec1 && h.clues.length === 4 && !Mysteries.doorAt(h, m.door.x + 12, m.door.y + 14, 20);
    });
    say(again, `${hab}: after loading it is still open`);
  }
  const mist = await ev(() => {
    const h = World.build('forest'), r = h.regions[1], q = Object.values(h.nodes).find(q => World.mistAt(h, ...q));
    glade.jump('forest');
    h.clues[0].x = q[0]; h.clues[0].y = q[1];
    return Mysteries.seen(h).length === 3 && !Input.targets(q[0], q[1] - 5).some(t => t.kind === 'clue');
  });
  say(mist, 'mist hides a clue and keeps it from being tapped');
  const old = await ev(() => {
    const s = Save.load(JSON.stringify({ light: 4, beasts: [] })), t = Save.load(JSON.stringify({ clues: 'x', secrets: [1] })), u = Save.load(JSON.stringify({ clues: { mesa: { tile: 1 } }, secrets: { mesa: 1 } }));
    return s.light === 4 && !Object.keys(s.clues).length && !Object.keys(t.clues).length && !Array.isArray(t.secrets) && u.clues.mesa.tile === 1 && u.secrets.mesa === 1;
  });
  say(old, 'old and broken saves load');
  const low = await ev(() => {
    glade.jump('forest');
    glade.debug.unlock('forest');
    const y = CONFIG.lowest - 62;
    glade.debug.look(280, y);
    UI.totemSheet({ id: 'forest', x: 280, y });
    go(3);
    const ok = clear(280, y);
    UI.closeSheet();
    go(4);
    return ok && G.top <= CONFIG.lowest - G.VH + 1;
  });
  say(low, 'a card also makes room for something at the very bottom, and the view comes back after it');
  await ev(() => {
    glade.jump('forest');
    glade.save.traces.forest = { at: G.now(), list: ['berry', 'seed:sunbell', 'light:3'].map((prize, i) => ({ key: 'g' + i, kind: 'gift', from: 'Moss', prize, x: 170 + i * 26, y: 440 })) };
    glade.debug.look(196, 420);
  });
  await pic('gifts');
  // the ones the habitats bring themselves
  await start(null, true);
  for (const hab of Object.keys(IDS)) {
    if (!(await ev(hab => !!World.build(hab).mystery, hab))) {
      console.log(`NOTE ${hab}: brings no mystery yet`);
      continue;
    }
    // the place that answers a tap is the middle of the door's own picture
    const off = await ev(hab => {
      const h = World.build(hab), t = h.things.find(t => t.id === 'keeper-door'), d = h.mystery.door;
      return t ? Math.hypot(d.x + d.w / 2 - t.x, d.y + d.h / 2 - (t.y - t.h / 2)) : 999;
    }, hab);
    say(off < 8, `${hab}: the door answers where it is drawn (${off.toFixed(1)} off)`);
    const r = await ev(hab => {
      glade.debug.unlock(hab);
      glade.jump(hab);
      go(1);
      const h = G.cur, from = World.nearest(h, ...h.start), near = (x, y) => { const q = World.nearest(h, x, y); return q.d < 60 && !!World.route(h, from, q); },
        far = h.clues.filter(c => !near(c.x, c.y)).map(c => c.id), d = h.mystery.door;
      if (!near(d.x + d.w / 2, d.y + d.h)) far.push('door');
      const n = h.paths.length;
      glade.debug.secret(hab);
      go(6);
      const s = h.mystery.secret, miss = Object.keys(s.nodes || {}).filter(k => { const q = World.nearest(h, ...s.nodes[k]); return q.d > 3 || !World.route(h, from, q); });
      h.clues.forEach(c => { const q = Mysteries.PLACES[hab].map(q => Math.hypot(q[1] - c.x, q[2] - c.y)); if (Math.min(...q) > 110) far.push(c.id + ' is not at a landmark'); });
      return { ids: h.clues.map(c => c.id).sort().join(), far, miss, ways: h.paths.length - n, want: (s.links || []).length, words: h.clues.map(c => Mysteries.words(h, c)) };
    }, hab);
    say(r.ids === IDS[hab].slice().sort().join() && !r.far.length && !r.miss.length && r.ways === r.want, `${hab}: its own mystery ${JSON.stringify(r)}`);
    await pic('own-' + hab);
    await ev(() => { UI.closeSheet(); const c = G.cur.clues[1]; glade.debug.look(c.x, c.y); Input.tap(...G.toPage(c.x, c.y - 6)); go(2); });
    await pic('own-clue-' + hab);
  }
  say(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 3).join(' | '));
  await b.close();
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', e.message.split('\n').slice(0, 6).join(' '));
  process.exit(1);
});
