// Contact sheets of the creatures, enlarged with hard pixels.
// node tools/creatures.js out.png [grown|baby|items|marks] [id,id] [pose|check] [enlargement]
// Rows: creatures. Columns: poses with a few frames each, or, when a pose is named, every frame of it. "items" shows eggs, portraits and foods; "marks" the burrows.
// "check" as the pose measures the walk: where each foot is in every frame, and whether a standing foot goes back at exactly the stride speed.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), dir = path.resolve(__dirname, '..');
const [out, what = 'grown', ids, pose, big] = process.argv.slice(2);
(async () => { const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n')[1]));
  await p.setContent('<canvas></canvas>'); for (const f of ['config.js', 'paint.js', 'creature-art.js']) await p.addScriptTag({ path: path.join(dir, f) });
  if (pose === 'check') {
    const rows = await p.evaluate(([what, ids]) => { const { KIN, Rig, GAIT, POSES, motion, BABY, GROWN } = creatureKit, baby = what === 'baby', n = POSES.walk[0], o = [];
      for (const id of ids ? ids.split(',') : creatureIds) { const all = Array.from({ length: n }, (_, i) => { const q = motion('walk', i, n); KIN[id](new Rig(baby ? BABY : GROWN), q, baby); return q.feet; }), st = creaturePaint(id, what, 'walk').stride;
        for (const leg of Object.keys(all[0])) { let ground = 0, bad = 0, fwd = 0, air = 0; const x = all.map(f => f[leg]);
          for (let i = 0; i < n; i++) { const a = x[i], c = x[(i + 1) % n], d = c[0] - a[0]; if (a[1] === 0 && c[1] === 0) { ground++; if (Math.abs(d + st / n) > 1e-6) bad++; } if (a[1] < 0 && c[1] < 0) { air++; if (d > 0) fwd++; } }
          o.push(`${bad || fwd < air || !ground ? 'FAIL' : 'ok  '} ${id} ${leg} stride ${st}: ${ground} ground steps, ${bad} off speed; ${air} air steps, ${fwd} forward | ` + x.map(f => f[0].toFixed(1) + (f[1] < 0 ? '^' + (-f[1]).toFixed(1) : '')).join(' ')); } } return o; }, [what, ids]);
    console.log(rows.join('\n')); await b.close(); return;
  }
  const u = await p.evaluate(([what, ids, pose, big]) => { const K = big || 4, list = ids && ids !== 'all' ? ids.split(',') : creatureIds, t0 = performance.now(), c = document.createElement('canvas'), g = c.getContext('2d'), put = (q, x, y) => g.drawImage(q.canvas(), x, y);
    const back = (w, h) => { c.width = w; c.height = h; g.fillStyle = '#7bad6c'; g.fillRect(0, 0, w, h); };
    if (what === 'marks') { back(160, 32); ['forest', 'coastal', 'alpine', 'mesa'].forEach((h, i) => put(markPaint('burrow', h), 4 + i * 40, 3)); }
    else if (what === 'items') { back(16 * 20, 150); list.forEach((id, i) => { put(eggPaint(id), i * 40 + 6, 4); put(portraitPaint(id, 'baby'), i * 40, 40); put(portraitPaint(id, 'grown'), i * 40, 82); }); itemIds.forEach((id, i) => put(itemPaint(id), i * 18 + 2, 128)); }
    else { const cols = pose ? creatureKit.POSES[pose][0] : 0, few = pose ? Array.from({ length: cols }, (_, i) => [pose, i]) : [['idle', 0], ['idle', 7], ['walk', 0], ['walk', 3], ['walk', 6], ['walk', 9], ['climb', 1], ['climb', 7], ['sleep', 0], ['held', 1], ['happy', 5], ['eat', 1]], w = what === 'baby' ? 50 : 88, h = what === 'baby' ? 50 : 80; back(few.length * w, list.length * h); list.forEach((id, j) => few.forEach(([pose, f], i) => put(creaturePaint(id, what, pose).frames[f], i * w, j * h))); }
    const o = document.createElement('canvas'); o.width = c.width * K; o.height = c.height * K; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, o.width, o.height); return [o.toDataURL(), Math.round(performance.now() - t0)]; }, [what, ids, pose, +big]);
  fs.writeFileSync(out, Buffer.from(u[0].split(',')[1], 'base64')); console.log('painted in', u[1], 'ms'); await b.close(); })();
