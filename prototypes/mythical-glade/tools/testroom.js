// node tools/testroom.js [folder] [pictures folder]  -> the test room, steps that follow the ground, the open world and its switch,
// carrying a friend, and where burrows stand. Prints PASS or FAIL lines. Under a minute.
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
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text()));
    if (save) await p.addInitScript(t => localStorage.getItem('mythical-glade') || localStorage.setItem('mythical-glade', t), JSON.stringify(save));
    await p.goto('file://' + dir + '/index.html' + q);
    await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
    return p;
  };
  const pic = (p, n) => out && p.screenshot({ path: path.join(out, n + '.png') });

  // ---- the room ----
  const room = async () => {
    const p = await open('#test');
    await p.waitForFunction(() => TestRoom.POSES.every(q => !Sprites.knows(q) || q === 'happy' || q === 'eat' || document.querySelector(`[data-of="mossback.${q}"]`)));
    const r = await p.evaluate(() => ({
      rows: document.querySelectorAll('#test tbody tr').length,
      cols: document.querySelectorAll('#test thead th').length,
      dash: [...document.querySelectorAll('#test td')].filter(t => t.textContent === '-').length,
      missing: TestRoom.POSES.filter(q => !Sprites.knows(q)).length,
      stopped: !G.run,
      small: [...document.querySelectorAll('#test button')].filter(b => !b.hidden && b.getBoundingClientRect().height < 44).length,
    }));
    say(r.rows === 8 && r.cols === 9 && r.dash === r.missing * 8, `room: ${r.rows} rows, ${r.cols - 1} movements, ${r.dash} dashes for ${r.missing} poses that do not exist yet`);
    say(r.stopped && !r.small, 'room: the game rests behind it, buttons are 44px');
    const frames = () => p.evaluate(() => document.querySelector('[data-of="mossback.walk"]').dataset.frame);
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      seen.add(await frames());
      await p.waitForTimeout(110);
    }
    say(seen.size > 3, `room: the walk plays (${seen.size} pictures seen)`);
    await p.click('#tPace');
    await p.click('#tPace');
    await p.waitForTimeout(100);
    const f = await frames();
    await p.waitForTimeout(500);
    const g = await frames();
    for (let i = 0; i < 4; i++) await p.click('#tStep');
    await p.waitForTimeout(150);
    say(f === g && (await frames()) !== g, 'room: step by step waits for you');
    const s = await p.evaluate(async () => {
      const a = document.querySelector('#test .all');
      a.scrollTo(200, 150);
      await new Promise(r => setTimeout(r, 100));
      const n = document.querySelectorAll('#test tbody th')[3].getBoundingClientRect(),
        t = document.querySelector('#test thead th:nth-child(5)').getBoundingClientRect(),
        r = a.getBoundingClientRect();
      return { x: a.scrollLeft, y: a.scrollTop, name: Math.abs(n.left - r.left) < 1, head: Math.abs(t.top - r.top) < 1 };
    });
    say(s.x > 100 && s.y > 50 && s.name && s.head, 'room: scrolls both ways, names and headings stay');
    await p.click('#tStage');
    await p.click('#tNight');
    await p.waitForTimeout(700);
    await pic(p, 'room-baby-night');
    await p.click('#tClose');
    await p.waitForTimeout(100);
    say(await p.evaluate(() => G.run && !document.getElementById('test')), 'room: closes, and the game goes on');
    await p.context().close();
  };

  // ---- steps ----
  const steps = async () => {
    const p = await open('?light=count');
    const r = await p.evaluate(() => {
      G.run = false;
      for (const stage of ['baby', 'grown']) Sprites.creature('mossback', stage, 'walk'); // painted, as it would be on the screen
      const real = Sprites.stride;
      Sprites.stride = (a, b, pose) => (pose === 'walk' ? 24 : undefined); // stands in for the artist's number
      const id = glade.debug.add('mossback', 'gentle'),
        b = glade.debug.beast(id),
        h = G.cur,
        p = h.paths.filter(p => !p.kind && World.usable(h, p)).sort((a, b) => b.len - a.len)[0];
      b.li = p.i;
      b.s = 0;
      b.steps = 0;
      b.stir = 99;
      const go = to => Critters.go(b, h, { li: p.i, s: to, x: 0, y: 0 }, 'errand', () => (b.t = 99));
      go(p.len);
      let first = null,
        most = 0,
        slip = 0,
        n = 0;
      while (b.route && n++ < 4000) {
        const s = b.s,
          k = b.steps;
        Critters.update(h, 1 / 30);
        if (!b.route) break;
        const d = b.s - s;
        if (first === null) first = d;
        most = Math.max(most, d);
        if (b.pose === 'walk') slip = Math.max(slip, Math.abs((((b.steps - k + 1.5) % 1) - 0.5) * 24 - d));
      }
      const face = b.show;
      go(0);
      const turn = [];
      for (let i = 0; i < 12; i++) {
        Critters.update(h, 1 / 30);
        turn.push(b.show);
      }
      Sprites.stride = real;
      return { first, most, slip, face, turn, given: !!real('mossback', 'grown', 'walk') };
    });
    say(r.slip < 0.01, `steps: the feet follow the ground (off by ${r.slip.toFixed(4)} pixels at most)`);
    say(r.first < r.most * 0.5, `steps: sets off gently (${r.first.toFixed(2)} then ${r.most.toFixed(2)} pixels a picture)`);
    say(r.turn.some(v => Math.abs(v) < 0.8) && Math.abs(r.turn[11]) === 1 && Math.sign(r.turn[11]) !== Math.sign(r.face), 'steps: turns round by degrees');
    console.log(`     (the artist ${r.given ? 'gives' : 'does not give'} a stride at the moment)`);
    await p.context().close();
  };

  // ---- the open world, on an old save ----
  const world = async () => {
    const old = { v: 2, light: 3, hinted: true, seen: Date.now(), open: { coastal: { r1: 1 } }, mist: {}, found: { 'forest:heap': 1, 'coastal:burrow:1': 1 }, count: 5, beasts: [{ id: 'b1', sp: 'mossback', name: 'Bramble', bond: 3, x: 200, y: 398, hab: 'forest', known: {}, tried: { berry: 1 }, love: { food: 'fig', flower: 'sunbell' } }], eggs: [{ sp: 'skerrit', hab: 'coastal', x: 184, y: 430, warm: 0.5, grow: 0.2 }] };
    let p = await open('', old);
    const look = () =>
      p.evaluate(() => ({
        gone: Object.values(World.ready).map(h => h.mistGone),
        shut: Object.values(World.ready).map(h => h.regions.filter(r => r.gone < 0.5).length),
        open: JSON.stringify(G.save.open),
        mist: JSON.stringify(G.save.mist),
        eggs: G.save.eggs.length,
        kinds: new Set(G.save.beasts.filter(b => Critters.stageOf(b) === 'grown').map(b => b.sp)).size,
        names: G.save.beasts.map(b => b.name),
        lost: G.save.beasts.filter(b => {
          const c = Critters.find(b.id) || Critters.herd(b.hab).find(c => c.d === b);
          return !c || World.mistAt(World.ready[b.hab], c.x, c.y);
        }).length,
        blocked: Object.values(World.ready).filter(h => h.regions.some(r => World.mistAt(h, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2))).length,
        goal: Goals.now().text,
        button: document.getElementById('fog').textContent,
      }));
    const a = await look();
    say(a.blocked === 0 && a.gone.every(v => v === 1), 'open world: no mist anywhere');
    say(a.kinds === 8 && a.eggs === 0 && !a.lost && a.names.every(Boolean) && new Set(a.names).size === a.names.length, `open world: eight kinds grown up, no egg waits (${a.names.join(', ')})`);
    say(!/mist/i.test(a.goal), `open world: the goal makes sense ("${a.goal}")`);
    await p.click('#time');
    await p.click('#fog');
    const c = await look();
    say(c.open === JSON.stringify(old.open) && c.mist === '{}' && c.gone.every(v => v === 0) && c.shut[0] > 3 && c.button === 'Fog is on', 'fog on: every mist is as it was before');
    say(c.names.length === 2 && c.names.includes('Bramble') && !c.lost, `fog on: only your own friends are left, none in the mist (${c.names.join(', ')})`);
    // what the game wrote, opened anew (a quick reload of a file:// page does not always see the storage yet)
    const text = await p.evaluate(() => (Save.keep(), localStorage.getItem('mythical-glade')));
    await p.context().close();
    p = await open('', JSON.parse(text));
    const d = await look();
    say(d.gone.every(v => v === 0) && d.names.length === 2, `fog on: still so after loading again (${d.names.join(', ')}; mist gone ${d.gone})`);
    await p.click('#time');
    await p.click('#fog');
    const e = await look();
    say(e.kinds === 8 && e.names.length === a.names.length && !e.lost, `fog off again: the others come back, and nobody twice (${e.names.join(', ')}; ${e.kinds} kinds, ${e.lost} lost)`);
    await p.context().close();
    const q = await open('?light=count');
    say(await q.evaluate(() => !OpenWorld.on() && !G.save.beasts.length && G.cur.finds.some(f => f.kind === 'heap') && G.cur.mistGone === 0), 'light=count: the real game, with its mist and its first egg');
    await q.context().close();
  };

  // ---- picking up ----
  const carry = async () => {
    const p = await open('');
    await p.evaluate(() => {
      glade.hour(11);
      const b = glade.debug.beast('mossback');
      Critters.settle(b, G.cur, ...G.cur.start);
      b.route = null;
      b.act = 'pause';
      b.t = 99;
      G.save.hinted = true;
      glade.debug.look(b.x, b.y);
      Critters.greet(b);
    });
    await p.click('#shPick');
    await p.waitForTimeout(300);
    await pic(p, 'held');
    const cam = await p.evaluate(() => G.cam);
    const c = await p.context().newCDPSession(p),
      touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', 60, 250);
    for (let i = 1; i <= 6; i++) await touch('touchMove', 60 + i * 15, 250);
    await touch('touchEnd');
    await p.waitForTimeout(300);
    const a = await p.evaluate(() => ({ held: !!G.held && !!G.held.to, cam: G.cam, bar: document.getElementById('hand').classList.contains('on') }));
    say(a.held && a.bar && Math.abs(a.cam - cam) > 10, 'hand: the land moves while a friend is held, and a place for it is marked');
    await p.click('[data-h=mesa]');
    await p.waitForFunction(() => G.cur.id === 'mesa' && G.veil < 0.05);
    const over = await p.evaluate(() => ({ hab: glade.debug.beast('mossback').d.hab, held: !!G.held, n: Critters.herd('mesa').length, f: Critters.herd('forest').some(b => b.d.sp === 'mossback') }));
    say(over.held && over.hab === 'mesa' && !over.f && over.n === 3, 'hand: comes along to another habitat');
    await p.touchscreen.tap(200, 400);
    await p.waitForTimeout(200);
    const s = await p.evaluate(() => {
      G.run = false;
      const b = glade.debug.beast('mossback'),
        x = b.x,
        y = b.y,
        free = !G.held && !document.getElementById('hand').classList.contains('on');
      let far = 0,
        walked = 0;
      for (let i = 0; i < 30 * 120; i++) {
        G.clock += 1 / 30;
        const w = b.x;
        Critters.update(G.cur, 1 / 30);
        walked += Math.abs(b.x - w);
        far = Math.max(far, Math.hypot(b.x - x, b.y - y));
      }
      G.run = true;
      return { free, far, walked };
    });
    say(s.free && s.far < 110, `hand: a tap sets it down, and two minutes later it is still about there (at most ${s.far.toFixed(0)} pixels off, ${s.walked.toFixed(0)} walked)`);
    const back = await p.evaluate(() => {
      const b = glade.debug.beast('emberlope') || 0,
        x = b.x;
      Input.take(b);
      Input.putBack();
      return Math.abs(b.x - x) < 8 && !G.held;
    });
    say(back, 'hand: Put back returns it to its place');
    await p.context().close();
  };

  // ---- burrows ----
  const burrows = async () => {
    const p = await open('?light=count', { v: 2, seen: Date.now(), found: { 'forest:burrow:1': 1, 'coastal:burrow:1': 1, 'alpine:burrow:1': 1, 'mesa:burrow:1': 1 } });
    const l = await p.evaluate(() =>
      Object.values(World.ready).flatMap(h => {
        const key = h.finds.find(f => f.kind === 'burrow').key;
        return h.finds.filter(f => f.kind === 'burrow').map(f => {
          const way = h.paths.find(p => p.kind === 'burrow'),
            A = World.nearest(h, ...h.start, { all: true });
          for (const r of h.regions) r.gone = 1;
          return { id: h.id, x: f.x, y: f.y, room: Finds.roomAt(h, f.x, f.y, key), way: !!way && !!World.route(h, A, World.nearest(h, f.x, f.y)) };
        });
      }),
    );
    say(l.length === 8 && l.every(q => q.room >= -1.5), `burrows: clear of doors, ruins, flowers and finds, also in an old save (${l.map(q => `${q.id} ${q.x},${q.y}: ${q.room.toFixed(0)}`).join('; ')})`);
    say(l.every(q => q.way), 'burrows: every mouth can be walked to');
    await p.context().close();
  };
  // ---- how they walk: five minutes for all eight, half by day and half by night ----
  const facing = async () => {
    const p = await open('', undefined);
    const r = await p.evaluate(() => {
      G.run = false;
      const out = [];
      for (const id in HABITATS) {
        glade.jump(id);
        const h = G.cur,
          l = Critters.herd(id),
          m = l.map(b => ({ sp: b.d.sp, n: 0, back: 0, stops: 0 }));
        for (const hour of [11, 23]) {
          glade.hour(hour);
          for (let i = 0; i < 30 * 150; i++) {
            const was = l.map(b => [b.x, b.pose, b.route && b.act, b.y]);
            G.clock += 1 / 30;
            Critters.update(h, 1 / 30);
            l.forEach((b, k) => {
              const dx = b.x - was[k][0],
                dy = b.y - was[k][3];
              if (b.gone || Math.abs(dx) > 8) return;
              if (b.sp.gait === 'flop' && b.route && was[k][2] === b.act && was[k][1] === 'walk' && b.pose === 'idle') m[k].stops++;
              if (Math.abs(dx) < 0.02 || Math.abs(dx) < Math.abs(dy) * 0.1 || b.pose === 'climb') return; // straight up or down has no forwards
              m[k].n++;
              if (dx * b.show < 0) m[k].back++;
            });
          }
        }
        out.push(...m);
      }
      return out;
    });
    say(new Set(r.map(q => q.sp)).size === 8 && r.every(q => q.n > 50 && !q.back), `walking: nobody goes backwards in five minutes (${r.map(q => `${q.sp} ${q.back} of ${q.n}`).join(', ')})`);
    say(r.every(q => !q.stops), 'walking: a Shellop keeps one movement until it stops');
    await p.context().close();
  };
  await Promise.all([room(), steps(), facing()]);
  await Promise.all([world(), carry(), burrows()]);
  say(!errs.length, `no errors ${errs.slice(0, 3).join(' | ')}`);
  await b.close();
  console.log(bad ? `${bad} FAILED` : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})();
