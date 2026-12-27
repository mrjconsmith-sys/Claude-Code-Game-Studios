// node tools/goals.js [folder] [picture folder]  -> measures every goal the game can show on a 360 wide phone, in both looks, and checks
// the last round's small rules: the time panel, what clicked, finds after a mist, quiet moments, growing up. Under a minute.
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
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${pics}/${n}.png` });
    };
  const open = async (look = 'watercolour', w = 360, h = 640) => {
    if (p) await p.close();
    p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(`file://${dir}/index.html?light=count${look === 'pixel' ? '' : '&' + look}`);
    await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
    await ev(look => {
      glade.stop();
      if (glade.style() !== look) glade.style(look);
      glade.debug.event('none');
      glade.hour(11);
      window.go = s => {
        for (let i = 0; i < s * 20; i++) glade.step(0.05);
      };
      window.said = () => document.getElementById('say').textContent;
    }, look);
  };
  for (const look of ['watercolour', 'pixel']) {
    await open(look);
    const r = await ev(() => {
      const H = Object.values(World.ready),
        // twelve letters is the most a name can have; two shapes of it, as one word and as two
        names = ['WWWWWWWWWWWW', 'Marmalade II', 'MMMMM MMMMMM'].concat(Object.values(SPECIES).flatMap(s => s.names)),
        foods = Object.values(FOODS).map(f => f.name.toLowerCase()),
        ruins = H.map(h => h.ruin.name.replace('The', 'the')),
        lifts = Object.values(STORY).flatMap(s => s.mists.map(m => m.lift)),
        mists = [...new Set(H.flatMap(h => h.regions.map(r => r.name)).concat(Object.values(STORY).flatMap(s => s.names)))],
        places = H.map(h => G.placeName(h.id)),
        N = names.map(n => [n]),
        A = {
          rustle: places.map(x => [x]), found: places.map(x => [x]), look: ruins.map(x => [x]), restore: ruins.map(x => [x]),
          save: ruins.map(x => [x, CONFIG.ruinCost - 1, CONFIG.ruinCost]), mist: mists.map(x => [x]), light: [[CONFIG.mistCost - 1, CONFIG.mistCost]],
          have: names.flatMap(n => foods.map(f => [n, f])), pick: names.flatMap(n => foods.map(f => [n, f])), carry: names.slice(0, 5).flatMap(n => names.map(m => [n, m])),
          bloom: ['day', 'night', 'any'].map(x => [x]), hour: lifts.filter(l => l.word).map(l => [l.word]), help: Object.keys(ABLE).map(x => [x]), seek: Object.keys(SPECIES).map(x => [x]),
        };
      for (const k of ['feed', 'bubble', 'watch', 'grow', 'wait', 'high', 'ground', 'deep', 'trust', 'lead']) A[k] = N;
      const t = document.getElementById('goalT'),
        g = document.getElementById('goal'),
        out = [],
        unknown = [];
      document.getElementById('lightN').textContent = '9999';
      let n = 0,
        lines = 0;
      for (const k in Goals.words) {
        if (!A[k] && Goals.words[k].length) unknown.push(k);
        for (const a of A[k] || [[]]) {
          t.textContent = Goals.words[k](...a);
          n++;
          const range = document.createRange();
          range.selectNodeContents(t);
          const w = range.getBoundingClientRect(),
            q = g.getBoundingClientRect(),
            l = Math.round(w.height / (parseFloat(getComputedStyle(g).fontSize) * 1.2));
          lines = Math.max(lines, l);
          if (/undefined|null/.test(t.textContent) || l > 2 || q.right > innerWidth - 8 || w.right > q.right - 4 || w.left < q.left || w.bottom > q.bottom + 1 || parseFloat(getComputedStyle(g).fontSize) < 14) out.push(t.textContent);
        }
      }
      // no goal is made anywhere else than in the table
      const loose = /on\(\s*['"`]|text: ['"`{]/.test(Goals.now.toString() + Goals.wish.toString());
      return { n, lines, out, unknown, loose };
    });
    say(!r.out.length && !r.unknown.length && !r.loose && r.n > 200, `${look}: all ${r.n} goals fit at 360 wide, on ${r.lines} lines at most ${JSON.stringify(r.out.slice(0, 5))} ${r.unknown}`);
    await ev(() => (document.getElementById('goalT').textContent = Goals.words.mist('Beyond the Root Cathedral')));
    await pic('goal-' + look);
  }
  // the time panel
  await open();
  const shown = () => ev(() => document.getElementById('dial').classList.contains('on'));
  await p.tap('#time');
  const on = await shown();
  await pic('dial');
  await p.touchscreen.tap(180, 420);
  const land = await shown();
  await p.tap('#time');
  await p.tap('[data-h=coastal]');
  say(on && !land && !(await shown()), 'a tap on the land or on a habitat closes the time panel');
  // growing up, with the switch
  await open();
  let r = await ev(() => {
    const S = glade.save,
      add = () => {
        S.beasts.length = 0;
        Critters.herd('forest').length = 0;
        S.eggs.length = 0;
        const e = Eggs.add('mossback', 'forest', ...G.cur.start);
        e.grow = 1;
        e.taps = 2;
        Eggs.tap(e);
        UI.closeSheet();
        const b = Critters.herd('forest').find(b => !b.wild);
        Critters.bond(b, 40);
        return b;
      },
      o = { off: document.getElementById('grow').textContent };
    let b = add();
    o.first = [Critters.stageOf(b.d), Critters.levelOf(b.d)];
    glade.debug.skip(5);
    Critters.bond(b, 1);
    o.short = Critters.stageOf(b.d);
    o.lines = glade.debug.skip(CONFIG.growUp.awayMinutes + 5);
    b.d.tried.berry = b.d.known.trait = 1;
    o.goal = Goals.now().text;
    Critters.greet(b);
    o.second = Critters.stageOf(b.d);
    UI.closeSheet();
    b = add();
    document.getElementById('grow').onclick();
    o.on = document.getElementById('grow').textContent;
    Critters.greet(b);
    o.fast = Critters.stageOf(b.d);
    const old = Save.load(JSON.stringify({ beasts: [{ sp: 'mossback', bond: 20, name: 'Old' }] }));
    o.old = Critters.stageOf(old.beasts[0]);
    Save.keep();
    o.kept = Save.read().fastGrow;
    return o;
  });
  say(r.off === 'Fast growing is off' && r.first[0] === 'baby' && r.first[1] === 1 && r.short === 'baby', `a new friend stays small on its first visit (${JSON.stringify(r)})`);
  say(/ready to grow up/.test(r.lines[0]) && /can grow up/.test(r.goal) && r.second === 'grown', 'after a while away it is told, and a hello makes it grow');
  say(r.on === 'Fast growing is on' && r.fast === 'grown' && r.kept === 'on', 'the switch makes it grow at once, and is saved');
  say(r.old === 'grown', 'a creature already grown in an old save stays grown');
  // what clicked, and someone new
  for (const id of ['forest', 'coastal', 'alpine', 'mesa']) {
    const q = await ev(id => {
      glade.jump(id);
      glade.debug.unlock(id);
      const S = glade.save, h = G.cur;
      S.ruin[id] = 1;
      S.clues[id] = Object.fromEntries(h.clues.map(c => [c.id, 1]));
      const g = Goals.now();
      G.look(g.x, g.y);
      go(4);
      const d = h.mystery.door, [x, y] = G.toPage(d.x + d.w / 2, d.y + d.h / 2);
      S.secrets[id] = 1;
      return { text: g.text, x, y };
    }, id);
    say(q.text === 'See what clicked' && q.x > 0 && q.x < 360 && q.y > 100 && q.y < 545, `${id}: with all clues found the goal says "${q.text}" and shows the door (${Math.round(q.x)}, ${Math.round(q.y)})`);
  }
  const seek = await ev(() => Object.values(SPECIES).map(s => s.seek));
  say(seek.every(s => /Elderwood|Pearl Cove|Starfall|Canyon|Totem|dark|day|dusk/.test(s)), 'everyone missing has a time or a place');
  // after a mist: something to tap within three seconds, for every mist of every habitat
  await open('watercolour', 390, 760);
  for (const id of ['forest', 'coastal', 'alpine', 'mesa']) {
    const q = await ev(id => {
      glade.jump(id);
      const h = G.cur, o = [];
      Finds.grow(h);
      for (const r of h.regions.filter(r => !r.home && r.gone < 0.01).sort((a, b) => a.n - b.n)) {
        G.cam = 0;
        G.top = CONFIG.highest;
        Finds.open(h, r);
        go(3);
        const seen = (x, y) => (([x, y]) => x > 8 && x < 382 && y > 115 && y < 660)(G.toPage(x, y)),
          l = r.ruin ? [h.ruin] : Finds.shown(h).filter(f => f.r === r).concat(h.clues, glade.save.forage[id].list),
          tap = l.some(f => World.inside(r, f.x, f.y) && seen(f.x, f.y - 8));
        if (!tap && !/The mist is gone/.test(said())) o.push(`${r.name}: "${said()}" ${l.filter(f => World.inside(r, f.x, f.y)).map(f => [f.kind || f.id || f.food, f.x, f.y, ...G.toPage(f.x, f.y).map(Math.round)])}`);
      }
      return { o, n: h.regions.length - 1 };
    }, id);
    say(!q.o.length, `${id}: each of ${q.n} mists shows something to tap within 3 seconds ${q.o}`);
  }
  await pic('after-mist');
  // a friend that opened one: the view stays until it stops, then shows the find, and the friend comes along
  await open('watercolour', 390, 760);
  r = await ev(() => {
    const h = G.cur, b = glade.debug.beast(glade.debug.add('mossback', 'bold')), m = h.regions.find(r => r.lift && r.lift.by === 'lead');
    b.d.bond = 7;
    Critters.settle(b, h, ...h.start);
    for (const r of h.regions) if (r.n && r.n < m.n) glade.debug.unlock('forest', r.id);
    Finds.lead(h, m, b);
    let t = 0, off = 0;
    while (m.gone < 0.01 && t < 180) {
      go(0.5);
      t += 0.5;
      const [x, y] = G.toPage(b.x, b.y);
      if (t > 3 && (x < 0 || x > 390 || y < 60 || y > 700)) off++;
    }
    const f = h.finds.filter(f => f.r === m).map(f => [f.x, f.y]);
    go(3);
    const at = [G.cam + G.VW / 2, G.top + G.VH / 2], d = Math.min(...f.map(q => Math.hypot(q[0] - at[0], q[1] - at[1])));
    let come = -1;
    for (let i = 0; i < 60 && come < 0; i++) {
      const [x, y] = G.toPage(b.x, b.y);
      if (x > 0 && x < 390 && y > 60 && y < 700) come = i / 2;
      else go(0.5);
    }
    return { t, off, open: m.gone, d, come };
  });
  say(r.open > 0 && !r.off && r.d < 110 && r.come >= 0, `the view stays with the friend, then shows the find, and the friend joins it (${JSON.stringify(r)})`);
  await pic('friend-find');
  // quiet: rain and visitors wait
  r = await ev(() => {
    glade.jump('coastal');
    const o = {}, S = glade.save, h = G.cur, talk = () => /Rain is|Something new|Stars are|Every flower/.test(said());
    S.light = 20;
    S.beasts.length = 0;
    glade.debug.add('skerrit');
    glade.debug.unlock('coastal');
    go(1);
    UI.ruinSheet();
    document.getElementById('shGo').onclick();
    document.getElementById('say').textContent = '';
    glade.debug.event('rain');
    S.seenWild = {};
    o.early = 0;
    for (let i = 0; i < 28; i++) go(0.5), (o.early += talk());
    // the ruin's own result is a big moment too, so the quiet runs on from there
    o.at = 0;
    while (!talk() && o.at < 40) go(0.5), (o.at += 0.5);
    o.text = said();
    return o;
  });
  say(!r.early && r.at < 40, `no weather or visitor message for 15 seconds after a ruin, then it is told (${JSON.stringify(r)})`);
  await p.close();
  say(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 3).join(' | '));
  await b.close();
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', e.message.split('\n').slice(0, 4).join(' '));
  process.exit(1);
});
