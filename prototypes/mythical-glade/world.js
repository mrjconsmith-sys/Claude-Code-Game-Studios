'use strict';
// Builds a habitat from the artist's data and answers questions about it:
// where can one stand, how does one get there, what is under the mist.
{
  const { mk, dist } = G,
    ready = {},
    trialEvents = {},
    trial = {}, // new places being tried out by the tools
    blooms = {};
  const DEEP_AT = () => (typeof DEEP_TOP === 'number' ? DEEP_TOP : 496) + 12;
  const bloomFrames = kind =>
    blooms[kind] ||
    (blooms[kind] = [0, 0.2, 0.4, 0.6, 0.8, 1].map(o => (Style.now.bloom && Style.now.bloom(kind, o)) || Style.picture(bloomFrame(FLOWERS[kind], o))));

  // ---- pictures, made again when the style changes. The land itself does not change. ----
  const dress = h => atOnce(dressSteps(h));
  function* dressSteps(h) {
    if (h.dressed === Style.name) return;
    h.dressed = Style.name;
    for (const k of ['far', 'mid', 'ground']) {
      h[k] = Style.picture(h.paints[k], k, h.id);
      yield;
    }
    let deep;
    Object.defineProperty(h, 'deepC', { get: () => deep || (deep = Style.picture(h.paints.deepC.whole(), 'deep', h.id)), configurable: true, enumerable: true });
    h.deepNow = () => deep; // only if it is already painted
  }
  // The painting of the depths, made when somebody looks down there or a little at a time before that.
  // Shadows that fall into it earlier wait until it is there.
  function laterDeep(v) {
    const steps = deepSteps(v),
      wait = [];
    let p = null,
      at = 0;
    const step = () => {
      const was = seed;
      seed = at;
      const r = steps.next();
      at = seed;
      seed = was;
      if (!r.done) return;
      p = r.value;
      for (const s of wait.splice(0)) p.shade(...s);
    };
    return {
      shade: (...s) => (p ? p.shade(...s) : wait.push(s)),
      step: () => !p && (step(), true),
      whole() {
        while (!p) step();
        return p;
      },
    };
  }
  // One small piece of work on the pictures of the land that nobody needs yet. False when there is none left.
  function paintMore(h) {
    if (h.ground.more && h.ground.more()) return true;
    if (h.paints.deepC.step()) return true;
    if (!h.deepNow()) return !!h.deepC;
    return !!(h.deepNow().more && h.deepNow().more());
  }
  // Things get their picture when they first come into view, or in a quiet moment before that.
  function dressed(t, id) {
    if (t.dressed !== Style.name) dressThing(t, id);
    return t;
  }
  function dressMore(h) {
    if (h.dressed !== Style.name) return dress(h), true;
    const t = h.things.find(t => t.dressed !== Style.name);
    if (t) dressThing(t, h.id);
    return !!t || paintMore(h);
  }
  function dressThing(t, id) {
    t.dressed = Style.name;
    if (t.flower) return void (t.frames = bloomFrames(t.flower));
    if (t.ruin) {
      t.frames = [Style.picture(t.paints[0], 'ruin', id)];
      t.whole = Style.picture(t.paints[1], 'ruin', id);
      t.wholeGlow = Style.picture(t.paints[2], 'glow', id);
      return;
    }
    const base = Style.picture(t.px, t.what || 'thing', id),
      q = base.q || 1;
    t.frames = [base];
    if (t.sway && !Style.now.smooth)
      for (const s of [-2, -1, 1, 2]) {
        const c = mk(base.width, base.height),
          g = c.getContext('2d');
        c.q = base.q;
        for (let y = 0; y < c.height; y++)
          g.drawImage(base, 0, y, c.width, 1, Math.round(s * q * Math.pow(1 - y / c.height, 1.4) * t.sway), y, c.width, 1);
        t.frames.push(c);
      }
    t.glowC = t.glowPx && Style.picture(t.glowPx, 'glow', id);
  }
  function restyle() {
    for (const k in blooms) delete blooms[k];
  }

  // ---- building ----
  // A habitat is built in small steps. build(id) takes them all at once; buildMore(id) takes one, so that the others can be
  // made while the player looks at the first. What the builders share is put back after every step.
  const making = {}; // habitats that are not finished: { steps, seed, climbs, stones, out, busy }
  function build(id) {
    const m = making[id];
    if (m && m.busy) return m.out; // asked for while it is being put together
    if (!ready[id]) while (!stepOf(id));
    dress(ready[id]);
    return ready[id];
  }
  // One small piece of work on a habitat and its small picture. False when there is none left.
  function buildMore(id) {
    if (!ready[id]) return stepOf(id), true;
    if (ready[id].dressed !== Style.name) return dress(ready[id]), true;
    const t = inThumb(ready[id]).find(t => t.dressed !== Style.name);
    if (t) dressThing(t, id);
    return !!t;
  }
  function stepOf(id) {
    const m = making[id] || (making[id] = { seed, climbs: [], stones: [], out: null }),
      was = seed,
      climbs = Paint.climbs,
      real = window.doorstep;
    m.steps = m.steps || buildSteps(id, m);
    seed = m.seed;
    Paint.climbs = m.climbs;
    if (m.out) ready[id] = m.out;
    window.doorstep = (p, pts, ...o) => (m.stones.push(...pts), real(p, pts, ...o)); // remembers where the stones to a door lie
    m.busy = true;
    let done = false;
    try {
      done = m.steps.next().done;
    } finally {
      m.busy = false;
      m.seed = seed;
      m.climbs = Paint.climbs;
      window.doorstep = real;
      Paint.climbs = climbs;
      seed = was;
      if (done) delete making[id];
      else delete ready[id]; // others see it when it is whole
    }
    return done;
  }
  function* buildSteps(id, m) {
    const h = HABITATS[id],
      steps = m.stones,
      r = yield* h.paint();
    yield;
    Paint.climbs = [];
    const v = LEVELS[id]();
    r.things = r.things.filter(t => !v.drop || !v.drop(t)).concat(v.things);
    const deep = laterDeep(v.deep);
    const events = trialEvents[id] || v.events || h.events || [],
      past = events.filter(e => G.save.land[e.id] === 2), // these happened on an earlier day
      lost = new Set(past.flatMap(e => e.removes || []));
    for (const t of r.things) if (!lost.has(t.id)) contactShadow(t, r.ground, deep);
    yield;
    const ruinAt = v.ruin || h.ruin;
    r.ground.shade(ruinAt.x + 3, ruinAt.y - 3, 46, 8);
    const out = {
      ...h,
      ruin: { ...h.ruin, ...v.ruin },
      id,
      paints: { far: r.far, mid: r.mid, ground: r.ground, deepC: deep },
      groundY: r.ground.oy || 0,
      pool: v.deep.pool,
      gap: v.deep.gap,
      wet: v.water,
      steps, // the stepping stones in front of a door, [x, y]
      nodes: { ...v.nodes },
      links: v.links.slice(),
    };
    out.paths = v.links.filter(l => v.nodes[l[0]] && v.nodes[l[1]]).map(l => pathOf(l, v.nodes, out));
    out.paths.forEach((p, i) => (p.i = i));
    yield;
    out.isWater = v.isWater || waterMap(r.ground, out);
    out.things = r.things.map(aThing);
    out.masses = out.things.filter(t => t.mass && !t.deep);
    (r.spots || []).concat(v.spots || []).forEach(([k, x, y, z, dp], i) => out.things.push(flowerThing(k, x, y, z, !!dp, id + i)));
    for (const f of G.save.planted[id] || []) out.things.push(plantedThing(out, f));
    yield;
    const paints = [ruinPaint(id, false)[0]];
    yield;
    paints.push(...ruinPaint(id, true));
    out.things.push({
      x: out.ruin.x,
      y: out.ruin.y,
      z: out.ruin.z,
      w: 96,
      h: 124,
      ruin: true,
      frames: [],
      paints,
      shake: 0,
      ph: 0,
      rise: G.save.ruin[id] ? 1 : 0,
    });
    sortThings(out);
    out.regions = makeRegions(id, v, out);
    out.mistGone = OpenWorld.on() ? 1 : 0; // tools set this to 1 to look at the land without any mist
    out.start = v.start || startOf(out);
    out.wisps = [];
    for (let i = 0; i < CONFIG.wisps; i++) out.wisps.push({ at: null, to: null, k: 0, trail: [] });
    yield;
    ready[id] = m.out = out;
    out.after = trial[id] || v.after || h.after;
    out.fadeIn = 1;
    out.events = events;
    out.beds = v.beds || h.beds || [];
    out.mystery = v.mystery || h.mystery;
    yield* Finds.layoutSteps(out); // before any change, so that finds stay where they were
    out.waiting = [];
    yield;
    if (G.save.ruin[id] && out.after) change(out);
    for (const e of past) {
      yield;
      join(out, e, { fade: 1 });
    }
    yield;
    Mysteries.place(out, v.mystery || h.mystery, t => contactShadow(t, r.ground, deep));
    Mysteries.joined(out);
    Eggs.apart(out);
    yield* dressSteps(out); // last, so that the shadows of new things are in the picture
  }
  const aThing = (t, i) => {
    const o = { ...t, frames: [], glowPx: t.glowPaint, px: t.p, ph: i * 1.7, shake: 0 };
    delete o.p;
    delete o.glowPaint;
    return o;
  };

  // ---- what changes the land for good: a restored ruin (h.after) and the events (h.events) ----
  // Joins a new part to the land: its things, flowers, ground, water and ways, and takes away what it removes.
  // part.fade runs from 0 to 1 while it appears. Parts may come in any order.
  function join(h, a, part) {
    h.parts = h.parts || [];
    h.covers = h.covers || [];
    h.waiting = h.waiting || []; // ways that lead to a place another part brings
    part.a = a;
    h.parts.push(part);
    const add = [],
      gone = new Set(a.removes || []);
    if (part.fade < 1 && h.dressed) part.shades = { ground: [], deep: [], on: h.ground, under: h.deepNow && h.deepNow(), done: 0 };
    for (const t of a.things || []) contactShadow(t, h.paints.ground, h.paints.deepC, part.shades);
    (a.things || []).forEach((t, i) => add.push(aThing(t, i + 0.5)));
    (a.spots || []).forEach(([k, x, y, z, dp], i) => add.push(flowerThing(k, x, y, z, !!dp, h.id + (a === h.after ? 'after' : a.id + '-') + i)));
    const o = a.overlay;
    if (o) {
      const px = o.paint(),
        w = o.w || px.w,
        hh = o.h || px.h;
      h.covers.push((x, y) => px.has(x - o.x + px.ox, y - o.y + px.oy));
      add.push({ x: o.x + w / 2, y: o.y + hh, w, h: hh, z: o.z ?? -1e6, deep: o.deep || isDeep(o.y) || undefined, px, what: 'ground', cover: true, frames: [], ph: 0, shake: 0 });
    }
    if (a.pool) h.pool = a.pool; // the water of the depths, [x, y, reach across, reach up and down]
    if (a.water) h.newWater = (h.newWater || []).concat(a.water); // more still water, a list of the same
    for (const t of add) {
      t.late = true;
      t.part = part;
    }
    h.things.push(...add);
    for (const p of h.parts) for (const id of p.a.removes || []) gone.add(id);
    for (const t of h.things) if (t.id && gone.has(t.id) && !t.leaves) t.leaves = h.parts.find(p => (p.a.removes || []).includes(t.id));
    clear(h);
    for (const t of h.things) if (t.planted) t.z = standZ(h, t.x, t.y) + 0.1;
    sortThings(h);
    Object.assign(h.nodes, a.nodes);
    h.waiting = h.waiting.concat(a.links || []).filter(l => {
      if (!h.nodes[l[0]] || !h.nodes[l[1]]) return true;
      const p = pathOf(l, h.nodes, h);
      p.i = h.paths.length; // only ever added at the end: creatures remember ways by number
      h.links.push(l);
      h.paths.push(p);
      return false;
    });
    return part;
  }
  // Things that a part took away leave the list once they have faded.
  function clear(h) {
    h.things = h.things.filter(t => !t.leaves || t.leaves.fade < 1);
    h.masses = h.things.filter(t => t.mass && !t.deep);
  }
  // How much of a thing can be seen while the land changes, 0 to 1.
  const shown = t => (t.part ? t.part.fade : 1) * (t.leaves ? 1 - t.leaves.fade : 1);
  // New shadows darken the picture of the ground a little at a time, so that it need not be painted again.
  function shadeIn(h, part) {
    const s = part.shades;
    if (!s) return;
    const upTo = Math.floor(part.fade * CONFIG.land.shadeSteps);
    for (; s.done < upTo; s.done++)
      for (const [list, pic, now, x0, y0] of [
        [s.ground, s.on, h.ground, 0, h.groundY],
        [s.deep, s.under, h.deepNow(), 0, DEEP_TOP],
      ]) {
        if (!pic || pic !== now) continue; // painted anew since then: the shadow is already in it
        if (pic.need) pic.need();
        const c = Style.pen(pic);
        c.save();
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = `rgba(30,34,74,${CONFIG.land.shade / CONFIG.land.shadeSteps})`;
        for (const [x, y, rx, ry] of list)
          for (const k of [1, 0.75]) {
            c.beginPath();
            c.ellipse(x - x0, y - y0, Math.max(1, rx * k), Math.max(1, ry * k), 0, 0, 7);
            c.fill();
          }
        c.restore();
      }
    if (part.fade >= 1) part.shades = null;
  }
  function change(h) {
    if (!h.after || h.changed) return;
    h.changed = true;
    h.fadeIn = G.save.changed[h.id] ? 1 : 0;
    h.showAt = G.clock + (G.cur === h ? CONFIG.change.delay : CONFIG.change.delayLoaded);
    join(h, h.after, {
      get fade() {
        return h.fadeIn;
      },
    });
  }
  // A restored ruin always shows what it did: the mist over that place leaves with it.
  function openOver(h, x, y) {
    if (h.mistGone >= 1) return;
    const r = h.regions.find(r => r.gone < 0.01 && inside(r, x, y));
    if (!r || !mistAt(h, x, y)) return;
    (G.save.open[h.id] = G.save.open[h.id] || {})[r.id] = 1;
    if (r.ruin) G.save.mist[h.id] = 1;
    r.gone = 0.01;
    Save.keep();
  }
  // Once a second: brings the change about, and shows it the first time the player can see it.
  function changes(h) {
    if (!h.after || !G.save.ruin[h.id]) return;
    change(h);
    const a = h.after,
      s = G.save.changed;
    if (!s[h.id]) {
      openOver(h, a.x, a.y);
      if (G.clock < h.showAt || G.held || G.next || UI.busy() || LandEvents.running() || mistAt(h, a.x, a.y)) return;
      s[h.id] = 1;
      G.hush();
      h.goSee = true;
      G.look(a.x, a.y);
      G.burst(a.x, a.y, '#fff2b8', 40, { w: 80, h: 40, up: 1.2, glow: true });
      [0, 2, 3, 5].forEach((n, i) => setTimeout(() => Sound.chime(n), i * 190));
      UI.say(`${a.name}. ${a.says}`, 6500, (a.overlay ? a.overlay.y + a.overlay.h : a.y) > G.goalY + G.VH * 0.7); // the words keep off a place that lies low in the view
      Save.keep();
    }
    if (h.goSee && h.fadeIn >= 1 && Critters.goSee(h, a.x, a.y)) h.goSee = false;
  }
  const fade = (h, dt) => {
    if (h.fadeIn < 1 && G.save.changed[h.id]) h.fadeIn = Math.min(1, h.fadeIn + dt / CONFIG.change.fade);
    for (const p of h.parts || []) {
      if (p.a !== h.after && p.fade < 1) {
        p.fade = Math.min(1, p.fade + dt / CONFIG.change.fade);
        if (p.fade >= 1) clear(h);
      }
      shadeIn(h, p);
    }
  };
  // later: also lists the shadow there, for a picture that is already painted
  function contactShadow(t, ground, deep, later) {
    const dark = (into, x, y, rx, ry) => {
      into.shade(x, y, rx, ry);
      if (later) later[into === deep ? 'deep' : 'ground'].push([x, y, rx, ry]);
    };
    if (t.noShade || (t.z && !t.mass && !t.deep)) return;
    if (t.mass) {
      if (t.foot) dark(ground, t.foot[0] + 5, Math.round(t.z) + 4, t.foot[1] | 0, 7);
      return;
    }
    let l = t.w,
      m = 0;
    for (let y = t.h - 14; y < t.h; y++)
      for (let x = 0; x < t.w; x++)
        if (t.p.has(x, y)) {
          l = Math.min(l, x);
          m = Math.max(m, x);
        }
    if (m > l) dark(t.deep ? deep : ground, t.x - t.w / 2 + (l + m) / 2 + 3, t.y - 5, (m - l) / 2 + 5, Math.max(3, Math.min(10, (m - l) / 7)));
  }
  // A link as a line of points a creature can follow. A fourth entry {pts} gives the line itself.
  function pathOf([from, to, kind, how], nodes, out) {
    const a = nodes[from],
      b = nodes[to];
    let pts = [a.slice(0, 2)];
    if (how && how.pts) pts = pts.concat(how.pts.map(p => p.slice(0, 2)));
    else {
      if (kind === 'climb' && Paint.climbs.length) {
        let best = null,
          bd = 1e9;
        for (const c of Paint.climbs)
          for (const q of [c, [c[1], c[0]]]) {
            const d = dist(a, q[0]) + dist(b, q[1]);
            if (d < bd) {
              bd = d;
              best = q;
            }
          }
        if (bd < 90) pts.push(...best);
        out.worst = Math.max(out.worst || 0, bd);
      }
      const sag = typeof how === 'number' ? how : how && how.sag;
      if (sag)
        for (let i = 1; i < 12; i++) {
          const t = i / 12;
          pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * sag]);
        }
    }
    pts.push(b.slice(0, 2));
    pts = pts.filter((p, i) => !i || dist(p, pts[i - 1]) > 0.5);
    if (pts.length < 2) pts.push(b.slice(0, 2));
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + dist(pts[i - 1], pts[i]));
    return { from, to, kind, pts, at, len: Math.max(1, at[at.length - 1]) };
  }
  const flowerThing = (kind, x, y, z, deep, key) => ({
    x,
    y,
    z,
    deep,
    w: 34,
    h: 40,
    flower: kind,
    key,
    frames: bloomFrames(kind),
    shake: 0,
    spin: 0,
    ph: (x * 7 + y) % 9,
  });
  const plantedThing = (h, f) => ({ ...flowerThing(f.k, f.x, f.y, standZ(h, f.x, f.y) + 0.1, isDeep(f.y), f.key), planted: true });
  const sortThings = h => h.things.sort((a, b) => (a.z ?? a.y) - (b.z ?? b.y));
  function startOf(h) {
    const r = h.regions[0],
      n = Object.values(h.nodes).filter(([x, y]) => inside(r, x, y) && !isDeep(y));
    if (!n.length) return [190, 380];
    const mid = [n.reduce((s, p) => s + p[0], 0) / n.length, CONFIG.homeY];
    return n.sort((a, b) => dist(a, mid) - dist(b, mid))[0].slice(0, 2);
  }
  // Remembers roughly where the ground has water, in squares of eight pixels.
  function waterMap(ground, h) {
    const set = new Set(),
      y0 = Math.max(h.waterY[0], HZ + 24),
      y1 = Math.min(h.waterY[1], DEEP_AT() - 12);
    for (let y = y0; y < y1; y += 8) for (let x = 0; x < W; x += 8) if (!ground.has(x, y)) set.add((x >> 3) + ',' + (y >> 3));
    const dry = (x, y) => (h.covers || []).some(has => has(x, y)); // ground that came later
    return (x, y) =>
      [h.pool, ...(h.newWater || [])].some(([px, py, rx, ry]) => Math.hypot((x - px) / rx, (y - py) / ry) < 1) || (set.has((x >> 3) + ',' + (y >> 3)) && !dry(x, y));
  }

  // ---- regions and mist ----
  function makeRegions(id, v, h) {
    let list = v.regions;
    if (!list || !list.length) {
      // no regions yet: cut the habitat up by height and side
      const m = CONFIG.mistStartsAt,
        a = CONFIG.highest,
        b = CONFIG.lowest,
        d = DEEP_AT();
      list = [
        { x0: 0, y0: -40, x1: m, y1: d },
        { x0: m, y0: 236, x1: W + 40, y1: d },
        { x0: 262, y0: -40, x1: W + 40, y1: 236 },
        { x0: -40, y0: d, x1: 285, y1: b },
        { x0: -40, y0: a + 60, x1: 270, y1: -40 },
        { x0: 285, y0: d, x1: W + 40, y1: b },
        { x0: 270, y0: a + 60, x1: W + 40, y1: -40 },
      ].map((r, i) => ({ id: 'r' + i, ...r }));
    }
    list = list.flatMap((r, i) => {
      // a very wide mist becomes two, the side nearer the way in first
      const most = CONFIG.mistWidest;
      if (!i || r.open || r.x1 - r.x0 <= most) return [r];
      const o = v.after && v.after.overlay,
        mid = (r.x0 + r.x1) / 2,
        // not through the place that the ruin opens: beside it, on the side nearer the middle
        cut = o && o.x < mid && o.x + o.w > mid && inside(r, v.after.x, v.after.y) ? (mid - o.x < o.x + o.w - mid ? o.x - 6 : o.x + o.w + 6) : mid,
        m = clamp(cut, r.x0 + 120, r.x1 - 120),
        a = { ...r, x1: m },
        b = { ...r, x0: m },
        two = h.gap === undefined || h.gap < m ? [a, b] : [b, a];
      return [
        two[0],
        {
          ...two[1],
          id: (r.id || 'r' + i) + '-far',
          name: r.name && r.name.replace(/^The /, 'Beyond the ') + (/^The /.test(r.name) ? '' : ', the far side'),
        },
      ];
    });
    const S = STORY[id],
      entries = S.mists.map((m, i) => ({ ...m, holds: m.holds.slice(), n: i + 1 })),
      first = r => inside(r, h.ruin.x, h.ruin.y - 6);
    list = list.map((r, i) => ({ ...r, id: r.id || 'r' + i, name: r.name || S.names[i] || 'The far mist', i, home: i === 0 || !!r.open, gone: 0 }));
    const fogs = list.filter(r => !r.home),
      ruined = fogs.find(first);
    if (ruined) {
      ruined.ruin = true;
      fogs.splice(fogs.indexOf(ruined), 1);
      fogs.unshift(ruined);
    }
    fogs.forEach((r, i) => {
      const e = entries[i];
      r.n = i + 1;
      r.lift = e ? { ...e.lift } : { by: ['light', 'lead'][i % 2] };
      r.holds = e ? e.holds : ['seed:' + h.day];
      if (r.ruin && r.lift.by === 'ruin') r.lift = { by: 'light' };
    });
    if (fogs.length) for (const e of entries.slice(fogs.length)) fogs[fogs.length - 1].holds.push(...e.holds); // fewer regions than planned: nothing is lost
    for (const r of list) if (isOpen(id, r)) r.gone = 1;
    return list;
  }
  const inside = (r, x, y) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1;
  const isOpen = (id, r) => r.home || !!(G.save.open[id] || {})[r.id] || !!(r.ruin && G.save.mist[id]);
  // The closed region that covers a place, or null.
  function mistAt(h, x, y) {
    if (h.mistGone >= 1) return null;
    let shut = null;
    for (const r of h.regions)
      if (inside(r, x, y)) {
        if (r.gone > 0.5) return null;
        shut = shut || r;
      }
    return shut;
  }
  const isDeep = y => y > DEEP_AT();
  const levelOf = y => (isDeep(y) ? 'deep' : y < HZ - 14 ? 'high' : 'ground');

  // ---- finding the way ----
  function at(p, s) {
    // a place along a path: [x, y, slope x, slope y]
    s = clamp(s, 0, p.len);
    let i = 1;
    while (i < p.at.length - 1 && p.at[i] < s) i++;
    const a = p.pts[i - 1],
      b = p.pts[i],
      L = Math.max(0.01, p.at[i] - p.at[i - 1]),
      u = clamp((s - p.at[i - 1]) / L);
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), (b[0] - a[0]) / L, (b[1] - a[1]) / L];
  }
  function usable(h, p) {
    const a = p.pts[0],
      b = p.pts[p.pts.length - 1],
      m = at(p, p.len / 2);
    return !mistAt(h, a[0], a[1]) && !mistAt(h, b[0], b[1]) && (p.kind === 'burrow' || !mistAt(h, m[0], m[1]));
  }
  // Makes a new place on a way, so that something can join there. The way becomes two.
  function split(h, li, s, name) {
    const p = h.paths[li],
      q = at(p, s).slice(0, 2),
      i = p.at.findIndex(a => a > s),
      cut = i < 0 ? p.pts.length - 1 : i,
      make = (from, to, pts) => {
        const d = [0];
        for (let k = 1; k < pts.length; k++) d.push(d[k - 1] + dist(pts[k - 1], pts[k]));
        return { from, to, kind: p.kind, pts, at: d, len: Math.max(1, d[d.length - 1]) };
      };
    h.nodes[name] = q;
    const l = h.links.findIndex(l => l[0] === p.from && l[1] === p.to && l[2] === p.kind);
    if (l >= 0) h.links.splice(l, 1, [p.from, name, p.kind], [name, p.to, p.kind]); // the list of links says the same
    h.paths[li] = { ...make(p.from, name, [...p.pts.slice(0, cut), q]), i: li };
    h.paths.push({ ...make(name, p.to, [q, ...p.pts.slice(cut)]), i: h.paths.length });
  }
  // The nearest place on any open path. Steep parts are no place to be set down.
  function nearest(h, x, y, o = {}) {
    let best = null,
      bd = 1e9;
    for (const p of h.paths) {
      if (p.kind === 'burrow' || (!o.all && !usable(h, p))) continue;
      for (let i = 1; i < p.pts.length; i++) {
        const a = p.pts[i - 1],
          b = p.pts[i],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          L2 = dx * dx + dy * dy || 1,
          steep = Math.abs(dy) > Math.abs(dx) * 1.6;
        let u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L2);
        if (steep && !o.steep) u = u < 0.5 ? 0 : 1;
        const X = a[0] + dx * u,
          Y = a[1] + dy * u,
          d = Math.hypot(X - x, (Y - y) * 1.15);
        if (d < bd) {
          bd = d;
          best = { li: p.i, s: p.at[i - 1] + (p.at[i] - p.at[i - 1]) * u, x: X, y: Y, d };
        }
      }
    }
    return best;
  }
  // The way between two places on paths: a list of { li, a, b }, or null. from and to are { li, s }.
  function route(h, from, to) {
    if (from.li === to.li) return [{ li: from.li, a: from.s, b: to.s }];
    const A = h.paths[from.li],
      B = h.paths[to.li],
      cost = {},
      via = {},
      open = new Set();
    const reach = (n, c, v) => {
      if (cost[n] === undefined || c < cost[n]) {
        cost[n] = c;
        via[n] = v;
        open.add(n);
      }
    };
    reach(A.from, from.s, { li: A.i, a: from.s, b: 0 });
    reach(A.to, A.len - from.s, { li: A.i, a: from.s, b: A.len });
    while (open.size) {
      let n = null;
      for (const k of open) if (n === null || cost[k] < cost[n]) n = k;
      open.delete(n);
      for (const p of h.paths) {
        if ((p.from !== n && p.to !== n) || !usable(h, p)) continue;
        const fwd = p.from === n;
        reach(fwd ? p.to : p.from, cost[n] + (p.kind === 'burrow' ? 30 : p.len), { li: p.i, a: fwd ? 0 : p.len, b: fwd ? p.len : 0, prev: n });
      }
    }
    const a = cost[B.from] === undefined ? 1e9 : cost[B.from] + to.s,
      b = cost[B.to] === undefined ? 1e9 : cost[B.to] + B.len - to.s;
    if (Math.min(a, b) >= 1e9) return null;
    const out = [{ li: B.i, a: a <= b ? 0 : B.len, b: to.s }];
    let n = a <= b ? B.from : B.to;
    while (n) {
      const v = via[n];
      out.unshift({ li: v.li, a: v.a, b: v.b });
      n = v.prev;
    }
    return out.filter(l => Math.abs(l.a - l.b) > 0.2);
  }
  const routeLength = r => r.reduce((s, l) => s + Math.abs(l.a - l.b), 0);
  function anywhere(h, level) {
    // some place on an open, gentle path; prefers a level
    const ps = h.paths.filter(p => p.kind !== 'burrow' && p.kind !== 'climb' && usable(h, p));
    if (!ps.length) return null;
    let best = null,
      steep = null; // better than nowhere, when every try was on a steep way
    for (let i = 0; i < 6; i++) {
      const p = G.any(ps),
        s = Math.random() * p.len,
        q = at(p, s),
        o = { li: p.i, s, x: q[0], y: q[1] };
      if (Math.abs(q[3]) > 0.8) {
        steep = steep || o;
        continue;
      }
      if (levelOf(q[1]) === level) return o;
      best = best || o;
    }
    return best || steep;
  }
  // Standing places inside a region, always in the same order for the same land.
  function spots(h, r) {
    const list = [];
    for (const p of h.paths) {
      if (p.kind === 'burrow' || p.kind === 'climb') continue;
      for (let s = Math.min(14, p.len / 2); s <= p.len; s += 22) {
        const q = at(p, s);
        if (
          Math.abs(q[3]) < 0.75 &&
          q[0] > 16 &&
          q[0] < W - 16 &&
          inside(r, q[0], q[1]) &&
          !h.regions.some(o => o !== r && o.i < r.i && inside(o, q[0], q[1]))
        )
          list.push([Math.round(q[0]), Math.round(q[1])]);
      }
    }
    if (!list.length) for (const n of Object.values(h.nodes)) if (inside(r, n[0], n[1])) list.push(n.slice(0, 2));
    if (!list.length) {
      const q = nearest(h, clamp((r.x0 + r.x1) / 2, 20, W - 20), (r.y0 + r.y1) / 2, { all: true });
      if (q) list.push([Math.round(q.x), Math.round(q.y)]);
    }
    const clearOf = list.filter(q => q[1] <= CONFIG.lowest - CONFIG.reveal.low); // nothing is hidden where the row of buttons would cover it
    return clearOf.length ? clearOf : list;
  }
  // Takes the free spot that a word points at, keeping clear of those already taken.
  function spot(h, r, word, taken, gap = 34) {
    const l = spots(h, r);
    if (!l.length) return null;
    const from = (G.word(h.id + word) * l.length) | 0;
    let best = l[from],
      far = -1;
    for (let i = 0; i < l.length; i++) {
      const p = l[(from + i * 7) % l.length],
        d = taken.reduce((m, t) => Math.min(m, dist(t, p)), 1e9);
      if (d > gap) {
        best = p;
        break;
      }
      if (d > far) {
        far = d;
        best = p;
      }
    }
    taken.push(best);
    return best;
  }
  // How far forward something standing here is drawn: in front of the crag that carries it.
  function standZ(h, x, y) {
    let z = y;
    for (const m of h.masses) {
      const X = x - m.x + m.w / 2,
        Y = y - m.y + m.h;
      if (X < 0 || Y < -2 || X >= m.w || Y >= m.h) continue;
      for (let k = 0; k < 7; k += 3)
        if (m.px.has(X + m.px.ox, Y + k + m.px.oy)) {
          z = Math.max(z, m.z + 0.35);
          break;
        }
    }
    return z;
  }
  // The nearest place on a way where nothing small rests yet, so that each can be seen and tapped. me: who is asking.
  // Returns q itself when that is free, or when the whole land is full.
  function freeSpot(h, q, me) {
    const F = CONFIG.apart,
      taken = Eggs.here(h.id)
        .filter(e => e !== me)
        .map(e => [e.x, e.y, F.egg])
        .concat((Critters.herds[h.id] || []).filter(b => b !== me && !b.route && !b.fly && !b.gone && !(G.held && G.held.beast === b)).map(b => [b.x, b.y, F.beast]))
        .concat(Finds.totemsOf(h.id).map(t => [t.x, t.y, F.egg])),
      mine = me && me.sp && me.d ? F.beast : 0,
      free = (x, y) => taken.every(t => Math.abs(t[0] - x) >= Math.max(t[2], mine) || Math.abs(t[1] - y) >= F.above);
    // mostly behind something that stands in front of it
    const behind = (x, y) =>
      h.things.some(t => {
        if (t.cover || !!t.deep !== isDeep(y) || t.y <= y || t.y - t.h > y || Math.abs(t.x - x) > t.w / 2 + 8) return false;
        if (t.flower) return Math.abs(t.x - x) < 10 && t.y - y < 22;
        if (!t.px) return false;
        let n = 0;
        for (let i = -8; i <= 8; i += 4) for (let j = 2; j <= 18; j += 4) if (t.px.has(x + i - t.x + t.w / 2 + t.px.ox, y - j - t.y + t.h + t.px.oy)) n++;
        return n > 5 && (!t.mass || t.z > standZ(h, x, y));
      });
    if (free(q.x, q.y)) return q;
    let best = null,
      far = 1e9;
    for (const p of h.paths) {
      if (p.kind === 'burrow' || p.kind === 'climb' || !usable(h, p)) continue;
      for (let s = 0; s <= p.len; s += 3) {
        const [x, y, , dy] = at(p, s),
          d = Math.abs(x - q.x) + Math.abs(y - q.y) * F.level;
        if (d >= far || Math.abs(dy) > 0.8 || x < 14 || x > W - 14 || mistAt(h, x, y) || !free(x, y) || behind(x, y)) continue;
        far = d;
        best = { li: p.i, s, x, y, d: 0 };
      }
    }
    return best || q;
  }
  const nearWater = (h, x, y, r = 34) => {
    for (const [i, j] of [
      [0, 0],
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
      [r * 0.7, -r * 0.7],
      [-r * 0.7, -r * 0.7],
    ])
      if (h.isWater(x + i, y + j)) return true;
    return false;
  };
  const flowersNear = (h, x, y, r = 46) => h.things.filter(t => t.flower && Math.abs(t.x - x) < r && Math.abs(t.y - y) < r * 0.8);

  const THUMB = { forest: 130, coastal: 240, alpine: 170, mesa: 175 }, // the small picture of a habitat: its left side
    THUMB_Y = 170;
  const inThumb = h =>
    h.things.filter(t => {
      const x0 = THUMB[h.id];
      return !t.flower && !t.ruin && !t.deep && shown(t) >= 1 && t.x + t.w / 2 > x0 && t.x - t.w / 2 < x0 + 215 && t.y > THUMB_Y && t.y - t.h < THUMB_Y + 156;
    });
  function thumb(id) {
    const h = ready[id] || HABITATS[id], // only its sky while it is not built
      c = document.querySelector(`[data-h=${id}] canvas`),
      x0 = THUMB[id],
      y0 = THUMB_Y;
    c.width = 132;
    c.height = 96;
    const g = Style.pen(c),
      k = 0.62;
    g.scale(k, k);
    g.imageSmoothingEnabled = true;
    const s = g.createLinearGradient(0, 0, 0, 110);
    s.addColorStop(0, h.sky.top);
    s.addColorStop(0.7, h.sky.mid);
    s.addColorStop(1, h.sky.hor);
    g.fillStyle = s;
    g.fillRect(0, 0, 300, 300);
    if (!ready[id]) return;
    g.drawImage(h.far, -x0 * 0.3, -y0);
    g.drawImage(h.mid, -x0 * 0.5, -y0);
    g.fillStyle = h.water;
    g.fillRect(0, h.waterY[0] - y0, 300, 200);
    if (h.ground.need) h.ground.need(y0 - h.groundY, y0 - h.groundY + 96 / k);
    g.drawImage(h.ground, -x0, h.groundY - y0);
    for (const t of inThumb(h)) g.drawImage(dressed(t, id).frames[0], t.x - t.w / 2 - x0, t.y - t.h - y0);
  }

  window.World = {
    build,
    buildMore,
    restyle,
    dressed,
    dressMore,
    thumb,
    ready,
    trial,
    trialEvents,
    join,
    shown,
    at,
    nearest,
    route,
    routeLength,
    anywhere,
    usable,
    spots,
    spot,
    standZ,
    freeSpot,
    mistAt,
    inside,
    isOpen,
    isDeep,
    levelOf,
    nearWater,
    flowersNear,
    plantedThing,
    sortThings,
    pathOf,
    split,
    change,
    changes,
    fade,
  };
}
