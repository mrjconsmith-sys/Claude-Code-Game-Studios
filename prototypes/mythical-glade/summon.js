'use strict';
// The Keeper's Well of Lights: one place, outside every habitat, where eggs are called. Choose a bowl, pour flower light,
// watch the egg rise, carry it home. The painting comes from window.wellPaint; until then a plain stand-in is drawn here.
{
  const S = () => CONFIG.summon,
    { el } = UI;
  let well = null, // everything on the screen while it is open
    kept = null; // the painting, for one size and one look

  // ---- rules ----
  const kindsOf = hab => Object.keys(SPECIES).filter(k => SPECIES[k].habitat === hab);
  // How many live in a habitat, eggs too. but: an egg that does not count, because it is in your hand.
  const living = (hab, but) => G.save.beasts.filter(b => b.hab === hab).length + G.save.eggs.filter(e => e.hab === hab && e !== but).length;
  const full = (hab, but) => living(hab, but) >= S().most;
  // Any kind of the habitat; one you have none of comes more easily. A friend that is only lent does not count.
  function kindFor(hab) {
    const have = sp => G.save.beasts.some(b => b.sp === sp && !b.lent) || G.save.eggs.some(e => e.sp === sp);
    return G.weigh(Object.fromEntries(kindsOf(hab).map(sp => [sp, have(sp) ? 1 : S().newKind])));
  }
  // Pays and makes the egg. It lies safe at the way in of its habitat until you put it somewhere. Null when it can not be.
  function call(hab) {
    if (full(hab) || !Light.has(S().cost)) return null;
    Light.spend(S().cost);
    const e = Eggs.add(kindFor(hab), hab, ...World.build(hab).start);
    e.called = 1;
    e.warm = SPECIES[e.sp].egg.warm; // the well kept it cosy
    Save.keep();
    UI.hud();
    return e;
  }

  // ---- the painting ----
  function standIn(w, h) {
    const p = new Paint(w, h),
      cx = w / 2,
      cy = h * 0.6,
      rx = Math.min(w * 0.27, h * 0.3),
      ry = rx * 0.36,
      R0 = RAMP.stone;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const d = Math.hypot((x - cx) / w, (y - cy) / h);
        p.put(x, y, RAMP.leafB, clamp(0.34 - d * 0.55 + (fbm(x / 26, y / 20) - 0.5) * 0.35), 0.25);
      }
    const oval = (X, Y, a, b, r, v) => {
      for (let y = -b; y <= b; y++) for (let x = -a, e; x <= a; x++) if ((e = (x / a) ** 2 + (y / b) ** 2) <= 1) p.put(X + x, Y + y, r, v(x / a, y / b, e, X + x, Y + y), 0.3);
    };
    // ground, the basin's side, its rim, and the dark inside
    oval(cx, cy + ry * 2.1, rx * 2.1, ry * 1.6, RAMP.grass, (x, y, e, X, Y) => 0.5 - e * 0.45 + noise(X / 3, Y / 2) * 0.2);
    for (let y = 0; y < ry * 2; y++) {
      const a = rx * (1.12 - (y / (ry * 2)) * 0.2);
      for (let x = -a; x <= a; x++) {
        const Y = cy + y + Math.sqrt(1 - (x / a) ** 2) * ry,
          crack = Math.abs(((x + 200 + ((y / 9) | 0) * 9) % 19) - 1) < 1 || y % 9 < 1;
        const moss = noise((cx + x) / 6, Y / 5) > 0.66;
        p.put(cx + x, Y, moss ? RAMP.leaf : R0, 0.55 - (x / a) * 0.28 - (crack ? 0.2 : 0) - y / (ry * 9), 0.3);
      }
    }
    oval(cx, cy, rx * 1.16, ry * 1.25, R0, (x, y, e, X, Y) => 0.78 - x * 0.2 + noise(X / 4, Y / 3) * 0.14);
    oval(cx, cy, rx, ry, RAMP.slate, (x, y) => 0.16 + y * 0.1);
    const ids = Object.keys(HABITATS),
      gap = Math.min(w * 0.235, 56),
      ramps = { forest: RAMP.leaf, coastal: RAMP.ice, alpine: RAMP.snow, mesa: RAMP.dune },
      bowls = ids.map((hab, i) => ({ hab, x: cx + (i - 1.5) * gap, y: cy + ry * 3.6 + (i === 0 || i === 3 ? -7 : 3), r: 13 }));
    for (const b of bowls) {
      for (let y = 0; y < 14; y++) for (let x = -(12 - y * 0.45); x <= 12 - y * 0.45; x++) p.put(b.x + x, b.y + y, R0, 0.6 - x / 34 - y / 40, 0.3);
      oval(b.x, b.y, 13, 5, R0, x => 0.85 - x * 0.2);
      oval(b.x, b.y, 10, 3.4, ramps[b.hab], (x, y) => 0.55 + y * 0.2);
    }
    return { back: p, water: { x: cx, y: cy, rx, ry }, bowls, egg: { x: cx, y: cy - ry * 1.5 } };
  }
  function painting(w, h) {
    const key = [w, h, Style.name, !!window.wellPaint].join();
    if (kept && kept.key === key) return kept;
    let p = null;
    if (typeof window.wellPaint === 'function')
      try {
        p = window.wellPaint(w, h);
      } catch (e) {
        console.warn('wellPaint', e);
      }
    p = p || standIn(w, h);
    return (kept = { ...p, key, pic: p.back.canvas ? Style.picture(p.back, 'thing') : p.back });
  }

  // ---- the scene ----
  const css = `
#well{position:absolute;inset:0;z-index:4;background:#143036;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}
#wellView{flex:1;min-height:0;position:relative;overflow:hidden}
#wellView canvas{display:block;image-rendering:pixelated;touch-action:manipulation;width:100%;height:100%}
.smooth #wellView canvas{image-rendering:auto}
#wellTop{position:absolute;right:12px;top:12px}
#wellBar{flex:none;min-height:214px;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));background:var(--panel);box-shadow:inset 0 2px 0 var(--line);max-width:100%}
#wellBar p{margin:6px 0 0;font-size:15px;line-height:1.3;min-height:39px}
#wellBar .bowls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:8px}
#wellBar .bowls button{min-height:44px;border-radius:6px;background:#2b5a5c;font-size:15px;padding:0 2px}
.smooth #wellBar .bowls button{background:var(--paper2)}
#wellBar .bowls button[aria-pressed=true]{box-shadow:inset 0 0 0 3px var(--gold);color:var(--gold)}`;

  function open() {
    if (well || G.next) return;
    if (!G.$('wellCss')) {
      const s = el('style');
      s.id = 'wellCss';
      s.textContent = css;
      document.head.append(s);
    }
    Input.letGo();
    UI.closeSheet();
    UI.bag(false);
    const box = el('section'),
      view = el('div'),
      bar = el('div'),
      shut = UI.button('Close', close, { id: 'wellClose' });
    box.id = 'well';
    box.setAttribute('aria-label', 'The Well of Lights');
    view.id = 'wellView';
    bar.id = 'wellBar';
    shut.className = 'chip';
    const top = el('div');
    top.id = 'wellTop';
    top.append(shut);
    view.append(top);
    box.append(view, bar);
    G.$('stage').append(box);
    well = { box, view, bar, shut, hab: null, egg: null, step: 'choose', t: 0, from: 0, was: G.run, last: 0, motes: [] };
    G.run = false; // the land rests meanwhile
    choose(HABITATS[G.cur.id] ? G.cur.id : 'forest');
    sized();
    addEventListener('resize', sized);
    requestAnimationFrame(frame);
  }
  function sized() {
    if (!well) return;
    const r = well.view.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 4),
      k = Math.max(1, G.S / dpr),
      w = Math.max(80, Math.round(r.width / k)),
      h = Math.max(80, Math.round(r.height / k));
    if (well.c) well.c.remove();
    well.c = Style.sheet(w, h);
    well.pen = Style.pen(well.c);
    well.w = w;
    well.h = h;
    well.view.prepend(well.c);
    well.p = painting(w, h);
    well.c.onclick = e => {
      if (well.step === 'rise') return skip();
      if (well.step !== 'choose') return;
      const q = well.c.getBoundingClientRect(),
        x = ((e.clientX - q.left) / q.width) * w,
        y = ((e.clientY - q.top) / q.height) * h,
        near = well.p.bowls.map(b => ({ b, d: Math.hypot(b.x - x, b.y - y) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d < Math.max(near.b.r, 24 / k)) choose(near.b.hab);
    };
  }
  function close() {
    if (!well) return;
    if (well.step === 'egg' || well.step === 'rise') return home(); // a called egg is never left behind
    end();
  }
  function end() {
    removeEventListener('resize', sized);
    well.box.remove();
    G.run = well.was;
    well = null;
  }
  function choose(hab) {
    well.hab = hab;
    const row = el('div', 'bowls'),
      cost = S().cost,
      packed = full(hab),
      rich = Light.has(cost);
    for (const id in HABITATS) {
      const b = el('button', '', HABITATS[id].name);
      b.dataset.bowl = id;
      b.setAttribute('aria-pressed', id === hab);
      b.onclick = () => (id === hab ? 0 : choose(id));
      row.append(b);
    }
    const go = el('div', 'row');
    go.append(UI.button(rich ? `Pour in ${cost} light` : `Needs ${cost} light. You have ${G.save.light}.`, pour, { id: 'wellGo', off: packed || !rich }));
    well.bar.replaceChildren(
      el('h2', '', 'The Well of Lights'),
      el(
        'p',
        '',
        packed ? `${cap(G.placeName(hab))} is full and happy: ${living(hab)} live there. Try another bowl.` : 'Choose a bowl and pour in flower light. An egg from that place will rise.',
      ),
      row,
      go,
    );
    Sound.chime(Object.keys(HABITATS).indexOf(hab), 0.4);
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function pour() {
    if (!well || well.step !== 'choose') return;
    const e = call(well.hab);
    if (!e) return choose(well.hab);
    well.egg = e;
    Sprites.egg(e.sp);
    well.step = 'rise';
    well.from = well.t;
    well.shut.hidden = true;
    well.bar.replaceChildren(el('h2', '', 'Something stirs'), el('p', '', 'Tap to skip.'));
    setTimeout(() => well && well.step === 'rise' && (well.bar.onclick = skip)); // not the tap that began it
    if (G.calm) skip();
    else [0, 2, 3, 5].forEach((c, i) => setTimeout(() => well && well.step === 'rise' && Sound.chime(c), 250 + i * 750));
  }
  function skip() {
    if (well && well.step === 'rise') shown();
  }
  function shown() {
    well.step = 'egg';
    well.from = well.t;
    well.bar.onclick = null;
    const go = el('div', 'row');
    go.append(UI.button('Carry it home', home, { id: 'wellHome' }));
    well.bar.replaceChildren(el('h2', '', 'An egg'), el('p', '', `It comes from ${G.placeName(well.hab)}. Who may be inside? You can put it down anywhere you like.`), go);
    Sound.chime(5);
  }
  function home() {
    const e = well.egg;
    end();
    Input.takeEgg(e);
    if (G.cur.id !== e.hab) UI.go(e.hab);
  }

  // ---- moving pictures ----
  function frame(ts) {
    if (!well) return;
    requestAnimationFrame(frame);
    if (well.last && ts - well.last < 30) return;
    well.t += well.last ? Math.min(0.1, (ts - well.last) / 1000) : 0;
    well.last = ts;
    if (well.step === 'rise' && well.t - well.from >= S().seconds) shown();
    draw();
  }
  function draw() {
    const { pen: c, w, h, p, t, hab } = well,
      col = hex(S().glow[hab]),
      { x, y, rx, ry } = p.water,
      T = well.step === 'choose' ? 0 : well.step === 'egg' ? 1 : clamp((t - well.from) / S().seconds),
      full = smooth(0.12, 0.5, T), // how much light is in the water
      up = smooth(0.6, 0.95, T); // how far the egg has come
    c.globalAlpha = 1;
    c.clearRect(0, 0, w, h);
    c.drawImage(p.pic, 0, 0);
    // what lies in the bowls, drawn again so that it stays sharp in every look; the chosen one hops a little
    for (const b of p.bowls) {
      if (!b.thing) continue;
      const q = (b.pic = b.pic || Style.picture(b.thing, 'sprite')),
        k = b.big || 1;
      c.drawImage(q, b.x - 17 * k, b.foot - 26 * k - (b.hab === hab && !G.calm ? Math.abs(Math.sin(t * 2.4)) * 2 : 0), 34 * k, 30 * k);
    }
    const glow = (X, Y, r, a) => {
      const g = c.createRadialGradient(X, Y, 0, X, Y, r);
      g.addColorStop(0, G.css(col, a));
      g.addColorStop(1, G.css(col, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(X, Y, r, 0, 7);
      c.fill();
    };
    // the water: still and dim at first, then it fills with colour and turns
    c.save();
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.clip();
    c.fillStyle = G.css(col, 0.16 + full * 0.5);
    c.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    for (let arm = 0; arm < 3; arm++)
      for (let i = 0; i < 26; i++) {
        const k = i / 26,
          a = arm * 2.09 + k * 4.4 - t * (0.35 + full * 2.2),
          X = Math.round(x + Math.cos(a) * rx * k),
          Y = Math.round(y + Math.sin(a) * ry * k);
        c.fillStyle = `rgba(255,255,240,${(0.1 + full * 0.55) * (1 - k * 0.6)})`;
        c.fillRect(X, Y, 1 + (i % 3 === 0), 1);
      }
    c.restore();
    c.globalCompositeOperation = 'lighter';
    if (full) glow(x, y - ry * 0.4, rx * (1.3 + 0.08 * Math.sin(t * 3)), 0.5 * full);
    const b = p.bowls.find(q => q.hab === hab);
    if (b) glow(b.x, b.y, b.r * (1.7 + 0.12 * Math.sin(t * 3)), 0.6);
    // light pours from the chosen bowl in an arc
    if (b && T > 0 && T < 0.55)
      for (let i = 0; i < 34; i++) {
        const k = (T / 0.42) * 1.5 - (i / 34) * 0.9;
        if (k <= 0 || k >= 1) continue;
        const X = lerp(b.x, x + (hash(i, 3) - 0.5) * rx * 0.7, k) + (hash(i, 1) - 0.5) * 7,
          Y = lerp(b.y, y, k) - Math.sin(k * 3.14) * (26 + hash(i, 2) * 20);
        glow(X, Y, 5, 0.35);
        c.fillStyle = '#fff6cc';
        c.fillRect(Math.round(X), Math.round(Y), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
      }
    // motes drift up from the water
    const n = 7 + Math.round(full * 20);
    for (let i = 0; i < n; i++) {
      const k = (t * (0.16 + hash(i, 5) * 0.16) + hash(i, 6)) % 1,
        X = x + (hash(i, 7) - 0.5) * rx * 1.7 + Math.sin(t * 1.4 + i) * 3;
      c.fillStyle = G.css(i % 3 ? col : [255, 246, 204], Math.sin(k * 3.14) * 0.85);
      c.fillRect(Math.round(X), Math.round(y - k * ry * 5), 1 + (i % 4 === 0), 1 + (i % 4 === 0));
    }
    c.globalCompositeOperation = 'source-over';
    if (well.egg && up > 0) {
      const pic = Sprites.egg(well.egg.sp),
        s = S().eggSize,
        ew = Style.w(pic) * s,
        eh = Style.h(pic) * s,
        X = Math.round(p.egg.x),
        Y = Math.round(lerp(y + eh * 0.7, p.egg.y, up) + Math.sin(t * 1.8) * 2 * up);
      c.save();
      if (up < 1) {
        // only what is above the water can be seen
        c.beginPath();
        c.rect(0, 0, w, y + ry * 0.3);
        c.clip();
      }
      c.globalCompositeOperation = 'lighter';
      glow(X, Y, eh * 0.95, 0.65 * up);
      c.globalCompositeOperation = 'source-over';
      c.imageSmoothingEnabled = Style.now.smooth;
      c.drawImage(pic, 0, 0, Style.w(pic), Style.h(pic), Math.round(X - ew / 2), Math.round(Y - eh / 2), ew, eh);
      c.restore();
    }
  }
  function init() {
    G.$('wellBtn').onclick = open;
  }
  window.Summon = { init, open, close, call, kindFor, living, full, state: () => well && { step: well.step, hab: well.hab, egg: well.egg, bowls: well.p.bowls, w: well.w, h: well.h } };
}
