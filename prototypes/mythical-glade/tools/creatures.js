// Contact sheets of the creatures, enlarged with hard pixels.
// node tools/creatures.js out.png [grown|baby|items] [id,id]   rows: creatures. columns: poses, with a few frames each. Items also shows eggs and portraits.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), dir = path.resolve(__dirname, '..');
const [out, what = 'grown', ids] = process.argv.slice(2);
(async () => { const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n')[1]));
  await p.setContent('<canvas></canvas>'); for (const f of ['config.js', 'paint.js', 'creature-art.js']) await p.addScriptTag({ path: path.join(dir, f) });
  const u = await p.evaluate(([what, ids]) => { const K = 4, list = ids ? ids.split(',') : creatureIds, t0 = performance.now(), c = document.createElement('canvas'), g = c.getContext('2d'), put = (q, x, y) => g.drawImage(q.canvas(), x, y);
    const back = (w, h) => { c.width = w; c.height = h; g.fillStyle = '#7bad6c'; g.fillRect(0, 0, w, h); };
    if (what === 'items') { back(16 * 20, 150); list.forEach((id, i) => { put(eggPaint(id), i * 40 + 6, 4); put(portraitPaint(id, 'baby'), i * 40, 40); put(portraitPaint(id, 'grown'), i * 40, 82); }); itemIds.forEach((id, i) => put(itemPaint(id), i * 18 + 2, 128)); }
    else { const cols = [['idle', 0], ['idle', 7], ['walk', 0], ['walk', 2], ['walk', 4], ['walk', 6], ['climb', 1], ['climb', 5], ['sleep', 1], ['happy', 1], ['happy', 5], ['eat', 1]], w = what === 'baby' ? 50 : 88, h = what === 'baby' ? 50 : 80; back(cols.length * w, list.length * h); list.forEach((id, j) => cols.forEach(([pose, f], i) => put(creaturePaint(id, what, pose).frames[f], i * w, j * h))); }
    const o = document.createElement('canvas'); o.width = c.width * K; o.height = c.height * K; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, o.width, o.height); return [o.toDataURL(), Math.round(performance.now() - t0)]; }, [what, ids]);
  fs.writeFileSync(out, Buffer.from(u[0].split(',')[1], 'base64')); console.log('painted in', u[1], 'ms'); await b.close(); })();
