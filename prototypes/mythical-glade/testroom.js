'use strict';
// The animal test room: every creature in a row of its own, one column for each movement. Opened by the button in the
// clock panel, or by #test in the address. It uses the creatures exactly as the game draws them, in the look of the moment.
{
  const POSES = ['idle', 'walk', 'climb', 'sleep', 'settle', 'held', 'happy', 'eat'],
    CELL = { w: 84, h: 70, foot: 58 }, // art pixels
    { el } = UI,
    set = { stage: 'grown', pace: 'normal', night: false, size: null };
  let room = null, // the elements, once opened
    clock = 0,
    last = 0,
    ran = false; // was the game running behind it

  const css = `
#test{position:absolute;inset:0;z-index:5;background:#143036;color:#fdf6e3;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}
#test .ctl{display:flex;flex-wrap:wrap;gap:6px;padding:10px 10px 8px}
#test .ctl button{flex:1 0 auto;min-height:44px;min-width:44px;padding:0 10px;border-radius:6px;background:#2b5a5c;color:#fdf6e3;font-size:15px}
#test .ctl .main{background:#ffdc83;color:#33260f;font-weight:700}
#test .all{flex:1;overflow:auto;overscroll-behavior:contain;touch-action:pan-x pan-y}
#test table{border-collapse:separate;border-spacing:0}
#test th{background:#17383f;font-size:14px;line-height:1.2;text-align:left;padding:6px 8px;box-shadow:inset -1px -1px 0 #4d7a78}
#test thead th{position:sticky;top:0;z-index:1}
#test tbody th{position:sticky;left:0;z-index:1;width:94px;min-width:94px;max-width:94px;overflow-wrap:anywhere}
#test thead th:first-child{left:0;z-index:2}
#test td{padding:0;box-shadow:inset -1px -1px 0 #4d7a78;text-align:center}
#test canvas{display:block}`;

  function open() {
    if (room) return;
    if (!document.getElementById('testCss')) {
      const s = el('style');
      s.id = 'testCss';
      s.textContent = css;
      document.head.append(s);
    }
    ran = G.run;
    G.run = false;
    UI.closeSheet();
    const box = el('section');
    box.id = 'test';
    box.setAttribute('aria-label', 'Animal test room');
    const all = el('div', 'all'),
      table = el('table'),
      top = el('tr'),
      body = el('tbody'),
      cells = [];
    top.append(el('th', '', 'Animal'), ...POSES.map(p => el('th', '', p[0].toUpperCase() + p.slice(1))));
    const thead = el('thead');
    thead.append(top);
    for (const sp in SPECIES) {
      const row = el('tr');
      row.append(el('th', '', SPECIES[sp].name));
      for (const pose of POSES) {
        const td = el('td');
        if (Sprites.knows(pose)) {
          const c = Style.sheet(CELL.w, CELL.h);
          c.dataset.of = sp + '.' + pose;
          td.append(c);
          cells.push({ sp, pose, c, pen: Style.pen(c) });
        } else td.append(el('span', '', '-'));
        row.append(td);
      }
      body.append(row);
    }
    table.append(thead, body);
    all.append(table);
    box.append(controls(), all);
    G.$('stage').append(box);
    room = { box, all, cells };
    if (set.size === null) set.size = CONFIG.testRoom.size;
    sized();
    last = 0;
    requestAnimationFrame(frame);
  }
  function close() {
    if (!room) return;
    room.box.remove();
    room = null;
    G.run = ran;
  }
  function controls() {
    const bar = el('div', 'ctl'),
      add = (id, text, on) => {
        const b = el('button', '', text());
        b.id = id;
        b.onclick = () => {
          on();
          b.textContent = text();
          step.hidden = set.pace !== 'step';
        };
        bar.append(b);
        return b;
      },
      next = { normal: 'slow', slow: 'step', step: 'normal' };
    add('tStage', () => (set.stage === 'grown' ? 'Grown' : 'Baby'), () => (set.stage = set.stage === 'grown' ? 'baby' : 'grown'));
    add('tPace', () => ({ normal: 'Normal speed', slow: 'Slow', step: 'Step by step' })[set.pace], () => (set.pace = next[set.pace]));
    const step = el('button', '', 'Next step');
    step.id = 'tStep';
    step.hidden = set.pace !== 'step';
    step.onclick = () => (clock += 1 / 12);
    bar.append(step);
    add('tNight', () => (set.night ? 'Night' : 'Day'), () => (set.night = !set.night));
    add('tLess', () => 'Smaller', () => size(-1));
    add('tMore', () => 'Bigger', () => size(1));
    add('tClose', () => 'Close', close).className = 'main';
    return bar;
  }
  function size(d) {
    const n = CONFIG.testRoom.sizes.length;
    set.size = clamp(set.size + d, 0, n - 1);
    sized();
  }
  function sized() {
    const k = CONFIG.testRoom.sizes[set.size];
    for (const { c } of room.cells) {
      c.style.width = CELL.w * k + 'px';
      c.style.height = CELL.h * k + 'px';
      c.style.imageRendering = Style.now.smooth ? 'auto' : 'pixelated';
    }
  }

  function frame(ts) {
    if (!room) return;
    requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
    if (last && dt < 1 / CONFIG.fps - 0.004) return;
    last = ts;
    if (set.pace !== 'step') clock += dt * (set.pace === 'slow' ? CONFIG.testRoom.slow : 1);
    const r = room.all.getBoundingClientRect(),
      from = performance.now();
    for (const q of room.cells) {
      const b = q.c.getBoundingClientRect();
      if (b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom) continue;
      // the first time a movement is shown it has to be painted: only a few at once, so that you can go on scrolling
      const ready = Sprites.has(q.sp, set.stage, q.pose);
      if (!ready && performance.now() - from > CONFIG.testRoom.budget) continue;
      draw(q);
    }
  }
  // Which picture of a movement to show, and how far the ground has gone by.
  function at(sp, pose, t) {
    const s = Sprites.creature(sp, set.stage, pose),
      n = s.frames.length,
      stride = Sprites.stride(sp, set.stage, pose),
      pace = SPECIES[sp].speed * (set.stage === 'baby' ? 0.85 : 1) * (pose === 'climb' && !['leap', 'scamper'].includes(SPECIES[sp].gait) ? 0.7 : 1),
      gone = pose === 'walk' || pose === 'climb' ? t * pace : 0;
    let i = Math.floor(t * s.fps) % n;
    if (gone && stride) i = Math.floor((gone / stride) * n) % n; // the same rule as in the game
    if (pose === 'settle') {
      const once = n / s.fps;
      i = Math.min(n - 1, Math.floor((t % (once + CONFIG.testRoom.rest)) * s.fps));
    }
    return { s, i, gone };
  }
  function draw({ sp, pose, c, pen }) {
    const { s, i, gone } = at(sp, pose, clock),
      { w, h, foot } = CELL,
      x = Math.round(w / 2 - s.w / 2),
      y = Math.round(foot - s.foot),
      night = set.night;
    c.dataset.frame = i;
    pen.globalAlpha = 1;
    pen.fillStyle = night ? '#1b2750' : '#b7d9dc';
    pen.fillRect(0, 0, w, h);
    const land = night ? '#2c4a5c' : '#86ad62',
      mark = night ? '#5f86a0' : '#4c7038';
    pen.fillStyle = land;
    if (pose === 'climb') pen.fillRect(w - 26, 0, 26, h);
    else if (pose !== 'held') pen.fillRect(0, foot, w, h - foot);
    pen.fillStyle = mark;
    // marks on the ground, moving by as fast as the creature walks: a foot that stands must stay on its mark
    if (pose === 'walk') for (let k = -(gone % 12); k < w; k += 12) pen.fillRect(Math.round(k), foot + 1, 2, 6);
    else if (pose === 'climb') for (let k = (gone % 12) - 12; k < h; k += 12) pen.fillRect(w - 26, Math.round(k), 7, 2);
    pen.drawImage(s.frames[i], x, y);
    if (!night) return;
    pen.globalAlpha = 0.45;
    pen.fillStyle = '#141b4a';
    pen.fillRect(0, 0, w, h);
    pen.globalAlpha = 0.32; // some moonlight, as in the game
    pen.drawImage(s.frames[i], x, y);
    pen.globalAlpha = 1;
    if (s.glow && s.glow[i]) pen.drawImage(s.glow[i], x, y);
  }
  function init() {
    G.$('room').onclick = open;
    addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
    });
    const asked = () => /[#&]test\b/.test(location.hash) && open();
    addEventListener('hashchange', asked);
    asked();
  }
  window.TestRoom = { init, open, close, at, set, POSES };
}
