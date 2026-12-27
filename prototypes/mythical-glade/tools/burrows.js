// node tools/burrows.js [folder]  -> where burrows open, over twenty fresh saves and an old one, measured on the pictures of things.
// Prints PASS or FAIL lines. Under a minute.
const { chromium } = require('playwright'),
  path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
let bad = 0;
const say = (ok, s) => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', s);
};
(async () => {
  const b = await chromium.launch(),
    errs = [];
  const open = async (q, save) => {
    const c = await b.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }),
      p = await c.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(t => localStorage.setItem('mythical-glade', t), JSON.stringify({ hinted: true, handHint: true, ...save }));
    await p.goto('file://' + dir + '/index.html' + q);
    await p.waitForFunction(() => window.glade && Object.keys(World.ready).length === 4);
    return p;
  };
  const mouths = async () => {
    const old = { v: 2, seen: Date.now(), light: 5, ruin: { forest: 1, coastal: 1, alpine: 1, mesa: 1 }, changed: { forest: 1, coastal: 1, alpine: 1, mesa: 1 }, land: { 'star': 2 }, beasts: [{ id: 'b1', sp: 'mossback', name: 'Bramble', bond: 3, x: 200, y: 398, hab: 'forest', known: {}, tried: {}, love: { food: 'fig', flower: 'sunbell' } }], eggs: [] },
      found = { 'forest:burrow:1': 1, 'coastal:burrow:1': 1, 'alpine:burrow:1': 1, 'mesa:burrow:1': 1 },
      one = async i => {
        const p = await open(i % 2 ? '?light=count' : '', i ? { v: 2, seen: Date.now(), found } : { ...old, found });
        const l = await p.evaluate(() => Object.values(World.ready).flatMap(h => {
          const dens = h.finds.filter(f => f.kind === 'burrow'),
            pic = Sprites.mark('burrow', h.id),
            door = h.mystery.door,
            box = (x, y, w, t) => ({ x0: x - w / 2, x1: x + w / 2, y0: y - t, y1: y }),
            hit = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
          return dens.map(f => {
            const me = box(f.x, f.y + 1, Style.w(pic) - 2, Style.h(pic) - 4),
              over = [];
            for (const o of h.finds) if (o !== f && !o.food && hit(me, box(o.x, o.y, o.kind === 'secret' ? 28 : 14, o.kind === 'secret' ? 22 : 16)) > 0) over.push(o.key);
            for (const c of h.clues) if (hit(me, box(c.x, c.y, c.w, c.up)) > 0) over.push(c.id);
            for (const q of h.beds) if (hit(me, box(q.x, q.y + 6, 56, 26)) > 0) over.push(q.id);
            for (const t of h.things) if (t.flower && !t.planted && hit(me, box(t.x, t.y, 12, FLOWERS[t.flower].h + 4)) > 0) over.push(t.flower);
            for (const o of (G.save.forage[h.id] || { list: [] }).list) if (hit(me, box(o.x, o.y, 12, 12)) > 0) over.push(o.food);
            const steps = h.steps.length ? Math.min(...h.steps.map(s => Math.hypot(s[0] - f.x, s[1] - f.y))) : 999,
              view = Math.abs(door.x + door.w / 2 - f.x) < G.VW / 2 && Math.abs(door.y + door.h / 2 - f.y) < CONFIG.burrow.view[1];
            return { at: h.id + ' ' + f.x + ',' + f.y, over, ...Finds.hindered(h, f.x, f.y), steps, view };
          });
        }));
        await p.context().close();
        return l;
      },
      all = [];
    for (let i = 0; i < 21; i += 3) all.push(...(await Promise.all([i, i + 1, i + 2].map(one))));
    const flat = all.flat(),
      wrong = flat.filter(q => q.over.length || q.n || q.air || q.view || q.steps < 80);
    say(all.length === 21 && all.every(l => l.length === 8) && !wrong.length, `burrows: 21 saves, every mouth in plain sight, on earth, away from doors and their stones ${JSON.stringify([...new Set(wrong.map(q => JSON.stringify(q)))].slice(0, 6))}`);
    say(all.every(l => l.map(q => q.at).join() === all[0].map(q => q.at).join()), `burrows: always the same places (${all[0].map(q => q.at).join('; ')})`);
  };
  await mouths();
  say(!errs.length, `no errors ${errs.slice(0, 3).join(' | ')}`);
  await b.close();
  console.log(bad ? `${bad} FAILED` : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})();
