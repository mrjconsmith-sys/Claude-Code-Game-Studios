// node tools/smooth.js [folder]  -> does the game run smoothly while the other habitats are built after the start? About a minute. Run it alone.
// Prints the longest pauses on a slowed-down computer (4 times slower, like a modest phone), and opens a habitat that is not finished yet.
const { chromium } = require('playwright'),
  path = require('path');
const dir = path.resolve(process.argv[2] || '.');
(async () => {
  const b = await chromium.launch();
  let bad = 0;
  const say = (ok, s) => {
    if (!ok) bad++;
    console.log(ok ? 'PASS' : 'FAIL', s);
  };
  const open = async (hash, slow, save) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const p = await c.newPage();
    p.errs = [];
    p.on('pageerror', e => p.errs.push(e.message));
    await p.addInitScript(save => {
      if (save) localStorage.setItem('mythical-glade', save);
      window.pauses = [];
      new PerformanceObserver(l => l.getEntries().forEach(e => window.pauses.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] });
    }, save);
    if (slow > 1) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow });
    await p.goto('file://' + dir + '/index.html?light=count' + hash);
    await p.waitForFunction(() => window.glade, null, { timeout: 40000 });
    p.from = await p.evaluate(() => performance.now());
    return p;
  };
  const all = p => p.waitForFunction(() => Object.keys(World.ready).length === 4, null, { timeout: 100000 });
  // what a habitat is made of, as one number per part
  const sum = p =>
    p.evaluate(() => {
      glade.stop();
      const H = d => d.reduce((h, v) => Math.imul(h ^ v, 16777619), 2166136261) >>> 0;
      return Object.keys(World.ready).sort().map(id => {
        const h = World.ready[id];
        return [id, H(h.paints.far.d), H(h.paints.mid.d), H(h.paints.ground.d), H(h.paints.deepC.whole().d), h.things.length, h.finds.map(f => [f.key, f.x, f.y]).join(), h.paths.length].join(' ');
      });
    });

  await Promise.all(
    ['', '#watercolour'].map(async hash => {
      const p = await open(hash, 4),
        name = hash.slice(1) || 'pixel';
      await all(p);
      const r = await p.evaluate(from => ({ took: Math.round(performance.now() - from), l: window.pauses.filter(q => q[0] > from + 1500).map(q => q[1]) }), p.from);
      say(Math.max(0, ...r.l) < 250, `${name}: on a slow phone the others are built in ${(r.took / 1000).toFixed(1)} s, longest pause ${Math.max(0, ...r.l)} ms, ${r.l.length} over 50 ms`);
      say(!p.errs.length, `${name}: no errors ${p.errs.slice(0, 2).join(' | ')}`);
      await p.context().close();
    }),
  );

  const quiet = await open('', 1);
  await all(quiet);
  const whole = await sum(quiet);
  const p = await open('', 1);
  await p.waitForTimeout(900);
  const early = await p.evaluate(() => {
    const before = Object.keys(World.ready).length,
      t = performance.now();
    glade.jump('mesa');
    return { before, now: glade.info().cur.id, ms: Math.round(performance.now() - t) };
  });
  say(early.before < 4 && early.now === 'mesa', `a habitat opens before it is finished (${early.before} were, ${early.ms} ms)`);
  await all(p);
  say(JSON.stringify(await sum(p)) === JSON.stringify(whole), 'the land is the same whichever way it was built');

  // a save with everything done: the ruins stand and the events have happened
  const save = await quiet.evaluate(() => {
    for (const id in World.ready) {
      glade.save.ruin[id] = glade.save.changed[id] = 1;
      for (const e of World.ready[id].events) glade.save.land[e.id] = 2;
    }
    return JSON.stringify(glade.save);
  });
  const q = await open('', 1, save);
  await all(q);
  const late = await q.evaluate(() => ({ parts: Object.values(World.ready).map(h => (h.parts || []).length), n: Object.values(World.ready).map(h => h.events.length + 1) }));
  say(late.parts.join() === late.n.join() && !q.errs.length, `restored ruins and past events are there from the start: ${late.parts} ${q.errs.slice(0, 2)}`);
  // closed again before the others were built: the time away is still counted the next time
  const old = JSON.stringify({ ...JSON.parse(save), seen: Date.now() - 6 * 3600e3 }),
    s = await open('', 1, old),
    kept = await s.evaluate(() => (dispatchEvent(new Event('pagehide')), [Object.keys(World.ready).length, (Date.now() - JSON.parse(localStorage.getItem('mythical-glade')).seen) / 3600e3]));
  await all(s);
  await s.waitForTimeout(300);
  const then = await s.evaluate(() => (dispatchEvent(new Event('pagehide')), (Date.now() - JSON.parse(localStorage.getItem('mythical-glade')).seen) / 3600e3));
  say(kept[0] < 4 && kept[1] > 5.9 && then < 0.1, `time away is not lost when you close the game early: ${kept[1].toFixed(1)} h kept, ${then.toFixed(1)} h after the greeting`);
  const l = await q.evaluate(from => window.pauses.filter(q => q[0] > from + 300).map(q => q[1]), q.from);
  console.log('     its longest pauses here, at full speed:', l.sort((a, b) => b - a).slice(0, 5).join(', ') || 'none over 50', 'ms');
  await b.close();
  console.log(bad ? `${bad} FAILED` : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})();
