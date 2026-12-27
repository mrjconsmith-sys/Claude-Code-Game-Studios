'use strict';
// Everything there is to find: what the mist hides and how it lifts, buried and frozen things, food on the land,
// stones you can place, seeds you can plant, and the rain, stars and blooms that come by.
{
  const { any, burst } = G,
    say = (...a) => UI.say(...a),
    chime = (...a) => Sound.chime(...a);
  const S = () => G.save,
    story = id => STORY[id],
    minutes = ms => ms / 60000;
  const inWords = { food: f => FOODS[f].name, seed: f => FLOWERS[f].name + ' seed', totem: h => STORY[h].totem.name };
  const itemName = id => {
    const [k, w] = id.split(':');
    return k === 'seed' || k === 'totem' ? inWords[k](w) : k === 'light' ? 'light' : inWords.food(k);
  };
  const lower = s => s[0].toLowerCase() + s.slice(1);

  // ---- laying out a habitat's finds: the same land always hides them in the same places ----
  function* layoutSteps(h) {
    const taken = [[h.ruin.x, h.ruin.y]],
      dens = [],
      count = {},
      put = [];
    h.finds = put;
    h.finished = 0;
    const add = (hold, r, o = {}) => {
      const [kind, what] = hold.split(':'),
        n = (count[hold] = (count[hold] || 0) + 1),
        key = `${h.id}:${hold}:${n}`,
        at = World.spot(h, r, key, taken);
      if (!at) return null;
      const f = { key, kind, what, n, x: at[0], y: at[1], r, ...o };
      if (!S().found[key] || kind === 'burrow') put.push(f);
      return f;
    };
    for (const r of h.regions)
      if (!r.home)
        for (const hold of r.holds) {
          const f = add(hold, r);
          if (f && f.kind === 'burrow') {
            f.at = taken[taken.length - 1]; // only its own place: a full region may give the same one twice
            dens.push(f);
          }
        }
    heaps(h, taken);
    if (S().ruin[h.id]) ruinEgg(h);
    const homes = h.regions,
      prizes = ['light:6', 'seed', 'glowcap', 'light:10'];
    prizes.forEach((prize, i) => {
      const able = story(h.id).ables[i % 2],
        r = homes[i % homes.length],
        key = `${h.id}:secret:${i}`;
      let at = null;
      if (able === 'dive') {
        const wet = World.spots(h, r).filter(p => World.nearWater(h, p[0], p[1], 26) && !taken.some(t => G.dist(t, p) < 24));
        if (wet.length) {
          at = wet[(G.word(key) * wet.length) | 0];
          taken.push(at);
        }
      }
      at = at || World.spot(h, r, key, taken);
      if (!at || S().found[key]) return;
      put.push({ key, kind: 'secret', able, prize, r, x: at[0], y: at[1] - (able === 'glide' ? 42 : 0), foot: at });
    });
    h.taken = taken.filter(t => !dens.some(f => f.at === t)); // also what was found long ago, so that a burrow never moves
    for (const f of dens) yield* burrow(h, f, f.r); // last, when everything it must keep away from has its place
  }
  // The rustling leaves with the first egg. Also after the fog was switched on or off, when they may come or go.
  function heaps(h, taken = []) {
    const old = h.finds.findIndex(f => f.kind === 'heap');
    if (old >= 0) h.finds.splice(old, 1);
    for (const sp in SPECIES) {
      const s = SPECIES[sp];
      if (s.habitat !== h.id || !s.arrive.start) continue;
      const l = World.spots(h, h.regions[0])
          .filter(p => !World.isDeep(p[1]))
          .sort((a, b) => Math.hypot(a[0] - h.start[0] + 34, a[1] - h.start[1]) - Math.hypot(b[0] - h.start[0] + 34, b[1] - h.start[1])),
        p = l[0] || h.start;
      taken.push(p);
      if (S().found[`${h.id}:heap`] || S().beasts.some(b => b.sp === sp) || S().eggs.some(e => e.sp === sp)) continue;
      h.finds.push({ key: `${h.id}:heap`, kind: 'heap', what: sp, x: p[0], y: p[1], r: h.regions[0] });
    }
  }
  function ruinEgg(h) {
    for (const sp in SPECIES) {
      const s = SPECIES[sp],
        key = `${h.id}:ruinegg`;
      if (s.habitat !== h.id || !s.arrive.ruin || S().found[key] || h.finds.some(f => f.key === key)) continue;
      const q = World.nearest(h, h.ruin.x - 40, h.ruin.y + 6, { all: true });
      if (q) h.finds.push({ key, kind: 'egg', what: sp, x: Math.round(q.x), y: Math.round(q.y), r: null });
    }
  }
  // How much room a burrow would have at a place: 0 or more is enough, less is too near something.
  function roomAt(h, x, y, not) {
    // not: the key of the burrow itself
    const B = CONFIG.burrow,
      far = (list, d) => list.reduce((m, q) => Math.min(m, Math.hypot(q[0] - x, q[1] - y) - d), 1e9),
      apart = (list, more = 0) => list.reduce((m, q) => Math.min(m, Math.max(Math.abs(q[0] - x) - B.find[0] - more, Math.abs(q[1] - y) - B.find[1])), 1e9), // pictures side by side, or one above the other
      door = h.mystery && h.mystery.door,
      marks = [[h.ruin.x, h.ruin.y], h.start, ...Mysteries.landmarks(h.id), ...(h.events || []).map(e => [e.x, e.y])],
      xy = q => [q.x, q.y];
    if (h.after) marks.push([h.after.x, h.after.y]);
    let room = Math.min(
      far(marks, B.clear),
      far(h.things.filter(t => t.flower && !t.planted).map(xy), B.flower),
      apart(h.taken.filter(t => !not || t[2] !== not)),
      apart(((h.mystery && h.mystery.clues) || []).map(xy)),
    );
    room = Math.min(room, far(h.steps || [], B.door), apart((h.beds || []).map(xy), 12));
    if (door) room = Math.min(room, Math.hypot(Math.max(door.x - x, 0, x - door.x - door.w), Math.max(door.y - y, 0, y - door.y - door.h)) - B.door, Math.max(Math.abs(door.x + door.w / 2 - x) - B.view[0], Math.abs(door.y + door.h / 2 - y) - B.view[1]));
    return room;
  }
  // What stands in the way of a burrow's picture: how many of its pixels a thing covers or is covered by, and how much earth
  // is missing under it. An arch, a bough or a rim has air below. The land's own painting carries it, or a mass with a way on top.
  function hindered(h, x, y) {
    const B = CONFIG.burrow,
      X0 = Math.round(x) - B.half - B.edge,
      X1 = Math.round(x) + B.half + B.edge,
      Y0 = Math.round(y) - B.tall - B.edge,
      Y1 = Math.round(y) + 1,
      deep = World.isDeep(y),
      z = World.standZ(h, x, y),
      earth = [h.paints.ground, deep && h.paints.deepC.whole()].filter(Boolean);
    let n = 0;
    const list = h.things.concat(...[h.after, ...(h.events || []), h.mystery && h.mystery.secret].filter(Boolean).map(a => (a.things || []).map(t => ({ ...t, px: t.p || t.px }))));
    for (const t of list) {
      if (t.flower || t.ruin || t.cover || !t.px || !!t.deep !== deep) continue;
      if (t.mass && (t.z ?? t.y) < z) continue; // the crag it stands on, or one behind it
      const l = t.x - t.w / 2,
        u = t.y - t.h;
      for (let j = Math.max(Y0, Math.floor(u)); j <= Math.min(Y1, t.y); j++) for (let i = Math.max(X0, Math.floor(l)); i <= Math.min(X1, l + t.w); i++) if (t.px.has(i - l + t.px.ox, j - u + t.px.oy)) n++;
    }
    let air = 0;
    const solid = (i, j) => earth.some(p => p.has(i, j)) || h.masses.some(m => m.px.has(i - m.x + m.w / 2 + m.px.ox, j - m.y + m.h + m.px.oy));
    for (let i = -B.half + 2; i <= B.half - 2; i += 3) for (let j = 5; j <= B.ground; j += 3) if (!solid(x + i, y + j) || h.isWater(x + i, y + j)) air++;
    return { n, air };
  }
  // The best place for a mouth of a burrow in a region: enough room, then the first by order. { li, s, x, y } or null.
  function* denSpot(h, r, order) {
    const l = [],
      B = CONFIG.burrow;
    for (const p of h.paths) {
      if (p.kind) continue; // only on plain ground: not on bridges, climbs or other burrows
      for (let s = B.every; s < p.len - 2; s += B.every) {
        const [x, y, , dy] = World.at(p, s);
        if (Math.abs(dy) > B.steepest || x < 20 || x > W - 20 || y > CONFIG.lowest - CONFIG.reveal.low || !World.inside(r, x, y)) continue;
        if (h.regions.some(o => o !== r && o.i < r.i && World.inside(o, x, y))) continue;
        if (l.length % 6 === 0) yield;
        const bad = hindered(h, x, y);
        l.push({ li: p.i, s, x, y, room: Math.min(0, roomAt(h, x, y)) - bad.n - bad.air * 3, by: order(x, y) });
      }
    }
    return l.sort((a, b) => b.room - a.room || a.by - b.by)[0] || null;
  }
  function* burrow(h, f, r) {
    // one mouth in the mist, the other at the far side of the home ground
    const x = f.x,
      y = f.y,
      order = (a, b) => Math.hypot(a - x, b - y);
    let near = yield* denSpot(h, r, order);
    if (!near || near.room < 0)
      for (const o of h.regions) {
        // no good place there: another mist hides it instead
        const q = !o.home && o !== r && (yield* denSpot(h, o, order));
        if (q && (!near || q.room > near.room || (q.room === near.room && q.by < near.by))) [near, f.r] = [q, o];
      }
    if (f.r !== r) {
      r.holds.splice(r.holds.indexOf('burrow'), 1);
      f.r.holds.push('burrow');
    }
    if (near) {
      World.split(h, near.li, near.s, f.key);
      f.x = Math.round(near.x);
      f.y = Math.round(near.y);
      h.taken.push([f.x, f.y, f.key]);
    }
    const far = near && (yield* denSpot(h, h.regions[0], (a, b) => -Math.hypot(a - x, b - y)));
    if (!far) {
      h.finds.splice(h.finds.indexOf(f), 1);
      return;
    }
    World.split(h, far.li, far.s, f.key + ':end');
    f.ends = [f.key, f.key + ':end'];
    f.far = [Math.round(far.x), Math.round(far.y)];
    h.taken.push([...f.far, f.key]);
    if (S().found[f.key]) openBurrow(h, f);
  }
  function openBurrow(h, f) {
    f.open = true;
    const p = World.pathOf([f.ends[0], f.ends[1], 'burrow'], h.nodes, h);
    p.i = h.paths.length;
    h.paths.push(p);
    h.finds.push({ ...f, x: f.far[0], y: f.far[1], far: [f.x, f.y], key: f.key + ':end', r: null });
  }
  const visible = (h, f) => !f.r || f.r.gone > 0.5 || h.mistGone >= 1;
  const shown = h => h.finds.filter(f => visible(h, f)).concat(S().traces[h.id] ? S().traces[h.id].list : []);

  // ---- picking up ----
  function give(item, n = 1, quiet) {
    if (item === 'light') S().light += n;
    else S().bag[item] = (S().bag[item] || 0) + n;
    if (!quiet) UI.hud(true);
  }
  function fly(x, y, item, n) {
    give(item, n, true);
    UI.fly(x, y, item, () => UI.hud(true));
  } // yours at once, shown when it lands
  function prize(f, x, y) {
    // the reward of a secret or a trace
    let [k, n] = (f.prize || any(['light:3', 'light:4', 'glowcap', 'food', 'seed'])).split(':');
    n = +n || 1;
    if (k === 'seed') k = 'seed:' + any(Object.keys(FLOWERS));
    if (k === 'food') {
      k = any(Object.keys(FOODS));
      n = 2;
    }
    fly(x, y, k, n);
    say(k === 'light' ? `${n} light was hidden here.` : `You found ${n > 1 ? n + ' x ' : 'a '}${lower(itemName(k))}.`);
  }
  function done(h, f) {
    S().found[f.key] = 1;
    h.finds = h.finds.filter(q => q !== f);
  }
  function take(h, f) {
    chime(3);
    burst(f.x, f.y - 8, '#ffe9a8', 14, { v: 2, up: 1.3, glow: true });
    if (f.kind === 'heap') {
      burst(f.x, f.y - 6, h.leaf, 26, { w: 26, v: 2.4, up: 1.6, g: 0.05 });
      done(h, f);
      const e = Eggs.add(f.what, h.id, f.x, f.y);
      UI.eggSheet(e, true);
    } else if (f.kind === 'egg') {
      done(h, f);
      const e = Eggs.add(f.what, h.id, f.x, f.y);
      say('You found an egg.');
      UI.eggSheet(e, true);
    } else if (f.kind === 'relic') {
      done(h, f);
      const n = (S().relic[h.id] = (S().relic[h.id] || 0) + 1),
        t = story(h.id).totem;
      if (n >= CONFIG.relicPieces) {
        give('totem:' + h.id);
        say(`The pieces fit: a ${lower(t.name)}! Place it from your bag. ${t.effect}`, 7000);
        chime(5);
      } else say(`A piece of old carving. ${n} of ${CONFIG.relicPieces}.`);
    } else if (f.kind === 'note') {
      done(h, f);
      const i = f.n - 1;
      S().notes.push([h.id, i]);
      UI.note(h.id, i);
    } else if (f.kind === 'seed') {
      done(h, f);
      fly(f.x, f.y - 8, 'seed:' + f.what, 1);
      say(`A ${lower(itemName('seed:' + f.what))}. Plant it from your bag.`);
    } else if (f.kind === 'burrow') {
      if (!f.open) {
        S().found[f.key] = 1;
        openBurrow(h, f);
        say('An old burrow. It comes out by the home ground, and your creatures can use it.', 5200);
      } else {
        G.look(...f.far);
      }
    } else if (f.kind === 'glint') {
      S().traces[h.id].list = S().traces[h.id].list.filter(q => q !== f);
      prize(f, f.x, f.y - 8);
    } else if (f.kind === 'gift') {
      S().traces[h.id].list = S().traces[h.id].list.filter(q => q !== f);
      const [k, w] = f.prize.split(':'),
        n = k === 'light' ? +w : 1,
        item = k === 'light' ? k : f.prize;
      fly(f.x, f.y - 8, item, n);
      say(k === 'light' ? `${f.from} left you ${n} light.` : `${f.from} left you a ${lower(itemName(item))}.`);
    } else if (f.kind === 'secret') return UI.secretSheet(f);
    Save.keep();
  }
  // Asks a friend to deal with a secret or a trace. Returns the friend, or a word for why not.
  function send(h, f) {
    const a = ABLE[f.able],
      b = Critters.helper(h, f.able);
    if (!b) return 'nobody';
    if (a.day && (G.hour() < 7 || G.hour() > 19)) return 'dark';
    const at = f.foot || [f.x, f.y],
      ok = Critters.errand(b, h, at[0], at[1], () => {
        if (h.finds.includes(f)) done(h, f);
        else S().traces[h.id].list = S().traces[h.id].list.filter(q => q !== f);
        chime(4);
        burst(f.x, f.y - 8, '#ffe9a8', 20, { v: 2, up: 1.6, glow: true });
        prize(f, f.x, f.y - 8);
        Save.keep();
      });
    return ok ? b : 'far';
  }

  // ---- mist ----
  const edge = (r, x, y) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.y0 - y, 0, y - r.y1));
  const teaseOf = r => {
    const kinds = r.holds.map(t => t.split(':')[0]),
      k = r.ruin ? 'ruin' : ['egg', 'relic', 'burrow', 'note', 'seed'].find(k => kinds.includes(k));
    return TEASE[k] || TEASE.seed;
  };
  // What a mist asks for right now: { text, ok, button }.
  function asks(h, r) {
    const l = r.lift,
      s = S();
    if (l.by === 'light')
      return {
        ok: Light.has(CONFIG.mistCost),
        text: Light.has(CONFIG.mistCost) ? 'Flower light will clear the way.' : 'Flower light will clear it. Tap an open flower twice to gather some.',
        button: Light.has(CONFIG.mistCost) ? `Lift the mist (${CONFIG.mistCost} light)` : `Needs ${CONFIG.mistCost} light. You have ${s.light}.`,
      };
    if (l.by === 'lead') return { ok: false, text: leader(h) ? 'This mist gives way to a friend who knows the land.' : 'This mist gives way to a friend who knows the land. Win the trust of someone here first.' };
    if (l.by === 'bloom') {
      const w = s.wakes[h.id] || {},
        n = Math.min(l.n, l.when === 'any' ? (w.day || 0) + (w.night || 0) : w[l.when] || 0);
      return {
        ok: n >= l.n,
        text: `This mist drinks ${l.when === 'night' ? 'moonlit' : l.when === 'day' ? 'sunlit' : ''} flowers. Wake ${l.n} ${l.when === 'any' ? '' : l.when + ' '}flowers here. ${n} so far.`,
        button: n >= l.n ? 'Let the light through' : null,
      };
    }
    if (l.by === 'hour') {
      const ok = G.within(G.hour(), [l.from, l.to]);
      return {
        ok,
        text: ok
          ? 'It is thin enough to walk through now.'
          : `This one only thins in the ${l.word}.`.replace('in the midday', 'at midday').replace('in the dusk', 'at dusk'),
        button: ok ? 'Walk into it' : null,
      };
    }
    if (l.by === 'ruin') {
      const ok = !!s.ruin[h.id];
      return {
        ok,
        text: ok ? `${h.ruin.name} pushes it back.` : `It hangs there as long as ${h.ruin.name.replace('The', 'the')} is broken.`,
        button: ok ? 'Follow its light' : null,
      };
    }
    const a = ABLE[l.able],
      b = Critters.helper(h, l.able),
      who = Object.values(SPECIES).find(p => p.able === l.able);
    return {
      ok: !!b,
      text: b ? `${b.d.name} ${a.name}. This is a place for it.` : `Too thick for you. It takes a friend that ${a.name}, one that trusts you.`,
      button: b ? `Ask ${b.d.name} to ${a.ask.replace(' here', '')}` : null,
      who,
    };
  }
  function lift(h, r) {
    // the player said yes
    const l = r.lift;
    if (!asks(h, r).ok) return;
    if (l.by === 'light') Light.spend(CONFIG.mistCost);
    if (l.by === 'help') {
      const b = Critters.helper(h, l.able),
        q = World.nearest(h, clamp(b.x, r.x0, r.x1), clamp(b.y, r.y0, r.y1));
      if (!q || !Critters.errand(b, h, q.x, q.y, () => open(h, r, b))) say(`${b.d.name} can not find a way there. Carry it closer.`);
      else {
        G.follow = b; // the view stays with it until it stops
        say(`${b.d.name} is on its way.`);
      }
      return;
    }
    open(h, r);
  }
  // The best thing to tap in a mist that has just gone: { x, y, find }.
  function treat(h, r) {
    if (r.ruin) return { x: h.ruin.x, y: h.ruin.y - 40, ruin: true };
    const rank = ['egg', 'relic', 'note', 'seed', 'burrow'],
      here = q => World.inside(r, q.x, q.y) && !World.mistAt(h, q.x, q.y - 4),
      f = h.finds.filter(f => f.r === r && rank.includes(f.kind)).sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind))[0],
      q = f || (h.clues || []).find(c => here(c) && !(S().clues[h.id] || {})[c.id]) || ((S().forage[h.id] || {}).list || []).find(here);
    return q ? { x: q.x, y: q.y - 8, find: q } : null;
  }
  let reveal = null; // { h, r, b, still }: the view still has to go to what this mist hid; b: the friend who opened it
  function showTreat(h) {
    if (!reveal || reveal.h !== h) return void (reveal = null);
    const { r, b, still } = reveal;
    if (r.gone < CONFIG.reveal.at) return;
    reveal = null;
    const t = treat(h, r);
    if (!t) return say(`${r.name}. The mist is gone.`, 4600);
    if (!still && !G.held && !G.next && !UI.busy()) {
      G.follow = null;
      G.look(t.x, t.y);
      if (b && t.find && Math.hypot(b.x - t.x, b.y - t.y) > CONFIG.reveal.near) Critters.goSee(h, t.x, t.y, b); // it comes along, instead of wandering off
    }
    say(t.ruin ? `${r.name}. You found ${h.ruin.name.replace('The', 'the')}. Tap it to look closer.` : `${r.name}. Something is here. Tap it.`, 4600);
  }
  function open(h, r, b = null) {
    (S().open[h.id] = S().open[h.id] || {})[r.id] = 1;
    if (r.ruin) S().mist[h.id] = 1;
    r.gone = Math.max(r.gone, 0.01);
    [0, 2, 3].forEach((n, i) => setTimeout(() => chime(n), i * 160));
    UI.hud();
    Save.keep();
    reveal = { h, r, b };
  }
  // How near a friend must be set down. Where the open land ends further off, the nearest standing place counts.
  function leadReach(h, r) {
    let m = 1e9;
    for (const p of h.paths) if (p.kind !== 'burrow' && World.usable(h, p)) for (const q of p.pts) m = Math.min(m, edge(r, q[0], q[1]));
    return Math.max(CONFIG.leadDistance, m + 30);
  }
  // Where a friend can stand to lead the way into a mist: the open, reachable place nearest its edge. Null when there is none.
  function leadSpot(h, r, b) {
    let best = null,
      bd = leadReach(h, r);
    for (const p of h.paths)
      if (p.kind !== 'burrow' && p.kind !== 'climb' && World.usable(h, p))
        for (const q of p.pts) {
          const d = edge(r, q[0], q[1]);
          if (d < bd && !World.mistAt(h, q[0], q[1])) {
            bd = d;
            best = q;
          }
        }
    const to = best && World.nearest(h, best[0], best[1]);
    return to && edge(r, to.x, to.y) <= leadReach(h, r) && World.route(h, b, to) ? to : null;
  }
  // The mist that this friend could lead you to now, or null.
  const leadable = (h, b) =>
    (h.mistGone < 1 && !b.wild && !b.work && Critters.levelOf(b.d) > 0 && h.regions.find(r => !r.home && r.gone < 0.01 && r.lift.by === 'lead' && leadSpot(h, r, b))) || null;
  const leader = h => Critters.herd(h.id).filter(b => !b.wild && !b.work && Critters.levelOf(b.d) > 0).sort((a, b) => b.d.bond - a.d.bond)[0] || null;
  function lead(h, r, b) {
    const q = leadSpot(h, r, b);
    if (!q || !Critters.leadTo(b, h, q, () => led(h, b))) return say(`${b.d.name} can not find a way there. Carry it closer.`);
    say(`${b.d.name} sets off for the mist.`);
  }
  function led(h, b) {
    if (h.mistGone >= 1) return;
    for (const r of h.regions)
      if (r.gone < 0.01 && r.lift.by === 'lead' && edge(r, b.x, b.y) <= leadReach(h, r)) {
        if (Critters.levelOf(b.d) < 1) {
          say(`${b.d.name} does not know you well enough yet. Make friends first.`);
          return;
        }
        const q = World.nearest(h, b.x, b.y);
        Critters.bubble(b, 'light', 4);
        say(`${b.d.name} knows the way. The mist follows it.`);
        if (q) open(h, r, b);
        return;
      }
  }

  // ---- food on the land, traces ----
  const inMouth = (h, p) => h.finds.some(f => f.kind === 'burrow' && Math.hypot(f.x - p.x, f.y - p.y) < CONFIG.burrow.flower); // nothing lies in front of a burrow
  function grow(h, away = 0) {
    // brings food and traces up to date
    const s = S(),
      t = G.now(),
      F = (s.forage[h.id] = s.forage[h.id] || { at: 0, list: [] }),
      bowl = Object.values(s.totems).some(q => q.hab === h.id && q.does === 'food'),
      every = CONFIG.forage.minutes * (bowl ? 0.5 : 1);
    if (!F.at) {
      F.at = t - every * 60000 * 3;
    }
    F.list = F.list.filter(q => !inMouth(h, q));
    let n = Math.floor(minutes(t - F.at) / every);
    if (n > 0) F.at = t;
    for (n = Math.min(n, CONFIG.forage.most - F.list.length); n > 0; n--) {
      const p = World.anywhere(h, null);
      if (!p || F.list.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 40) || inMouth(h, p)) continue;
      const f = story(h.id).foods,
        food = World.isDeep(p.y) || (G.L && G.L.night > 0.7 && Math.random() < 0.3) ? 'glowcap' : any(f);
      F.list.push({ food, x: Math.round(p.x + (Math.random() - 0.5) * 8), y: Math.round(p.y + 2) });
    }
    const T = (s.traces[h.id] = s.traces[h.id] || { at: t, list: [] });
    n = Math.floor(minutes(t - T.at) / CONFIG.traces.minutes);
    if (n > 0) T.at = t;
    for (n = Math.min(n, CONFIG.traces.most - T.list.filter(f => f.kind !== 'gift').length); n > 0; n--) addTrace(h);
  }
  function addTrace(h, o = {}) {
    const T = (S().traces[h.id] = S().traces[h.id] || { at: G.now(), list: [] }),
      p = World.anywhere(h, null);
    if (!p || h.finds.concat(T.list).some(q => Math.hypot(q.x - p.x, q.y - p.y) < 30) || inMouth(h, p)) return;
    const able = any(story(h.id).ables),
      can = Critters.helper(h, able) && !['dive', 'glide'].includes(able) && Math.random() < 0.7;
    T.list.push({
      key: 't' + ++S().count,
      kind: can ? 'secret' : 'glint',
      able: can ? able : undefined,
      x: Math.round(p.x),
      y: Math.round(p.y),
      ...o,
    });
  }
  function pickFood(h, f) {
    const F = S().forage[h.id];
    F.list = F.list.filter(q => q !== f);
    fly(f.x, f.y - 6, f.food, 1);
    chime(1, 0.8);
    Save.keep();
  }

  // ---- putting things down ----
  function putDown(h, item, x, y) {
    // from the bag onto the land. True when it was used.
    const [k, w] = item.split(':'),
      bag = S().bag;
    if (!bag[item]) return false;
    if (World.mistAt(h, x, y)) {
      say('Not into the mist.');
      return false;
    }
    const use = () => {
      if (--bag[item] <= 0) delete bag[item];
      UI.hud();
      Save.keep();
      return true;
    };
    if (FOODS[k]) {
      const b = Critters.herd(h.id).filter(b => !b.wild && !b.gone && Math.hypot(b.x - x, b.y - 9 - y) < 20)[0];
      // a friend who is full lets it fall to the ground when a visitor is about, who may be hungry
      if (b && !(Critters.full(b.d) && Critters.herd(h.id).some(o => o.wild))) return feed(b, item);
      const q = World.nearest(h, x, y);
      if (!q) return false;
      (h.drops = h.drops || []).push({ food: k, x: q.x, y: q.y, since: G.clock, fall: Math.min(60, Math.max(0, q.y - y)) });
      return use();
    }
    const q = World.nearest(h, x, y);
    if (!q) return false;
    const X = Math.round(q.x),
      Y = Math.round(q.y);
    if (k === 'seed') {
      const f = { k: w, x: clamp(X + (x > X ? 7 : -7), 12, W - 12), y: Y + 3, key: 'p' + ++S().count };
      (S().planted[h.id] = S().planted[h.id] || []).push(f);
      const t = World.plantedThing(h, f);
      t.spin = 1;
      h.things.push(t);
      World.sortThings(h);
      burst(f.x, f.y - 6, FLOWERS[w].spark, 16, { up: 1.4, glow: true });
      chime(3);
      say(`A ${lower(FLOWERS[w].name)} grows here now.`);
      return use();
    }
    if (k === 'totem') {
      const t = story(w).totem;
      S().totems[w] = { hab: h.id, x: X, y: Y, does: t.does };
      burst(X, Y - 10, t.c, 30, { w: 30, up: 1.6, glow: true });
      chime(4);
      say(`${t.name}. ${t.effect}`, 5200);
      return use();
    }
    return false;
  }
  function feed(b, item) {
    if (Critters.full(b.d)) {
      say(`${b.d.name} is full for now.`);
      return false;
    }
    const bag = S().bag;
    if (!bag[item]) return false;
    if (--bag[item] <= 0) delete bag[item];
    UI.hud();
    Critters.eat(b, item);
    Save.keep();
    return true;
  }
  // Food nobody ate goes back into the bag when you leave.
  function tidy(h) {
    for (const f of h.drops || []) give(f.food, 1, true);
    h.drops = [];
  }
  function lure(h, b) {
    // does this one smell something?
    const l = h.drops;
    if (!l || !l.length || b.act === 'work' || (!b.wild && Critters.full(b.d))) return false;
    if ((b.smellIn = (b.smellIn || 0) - 1) > 0) return false;
    b.smellIn = 12;
    const guest = !b.wild && Critters.herd(h.id).some(o => o.wild),
      near = l
      .filter(f => (!f.by || f.by === b) && !(guest && G.clock - f.since < CONFIG.wild.firstBite))
      .map(f => [f, Math.hypot(f.x - b.x, f.y - b.y)])
      .sort((p, q) => p[1] - q[1])[0];
    if (!near) return false;
    const [f, d] = near;
    if (b.act === 'sleep' && d > 60) return false;
    const bite = () => {
      if (!l.includes(f)) return;
      l.splice(l.indexOf(f), 1);
      Critters.eat(b, f.food);
    };
    if (d < 7) {
      bite();
      return true;
    }
    if (!Critters.go(b, h, f, 'food', bite, CONFIG.creature.smell * (b.wild ? 3 : 1))) return false;
    f.by = b;
    Critters.bubble(b, f.food, 2);
    return true;
  }
  function hint(h, b) {
    // something the player has not opened yet, for curious noses
    const l = h.finds
      .filter(f => visible(h, f) && f.kind !== 'burrow')
      .concat((S().traces[h.id] || { list: [] }).list, (S().forage[h.id] || { list: [] }).list);
    return l.length
      ? l.sort((p, q) => (p.seen || 0) - (q.seen || 0) || Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]
      : null;
  }
  const totemNear = (hab, x, y, does) =>
    Object.values(S().totems).some(t => t.hab === hab && t.does === does && Math.hypot(t.x - x, t.y - y) < CONFIG.totem.reach);
  const flowerRest = (h, q) => CONFIG.flowerRestSeconds * (totemNear(h.id, q.x, q.y, 'bloom') ? CONFIG.totem.flowerRest : 1);

  // ---- rain, falling stars, a sudden bloom ----
  let forced = null;
  const told = {};
  let toldAt = -99; // when the weather was last talked about
  function event(id) {
    if (forced) return forced;
    if (!S().beasts.length) return null; // the first egg has the stage to itself
    const c = CONFIG.event,
      m = minutes(G.now()),
      slot = Math.floor(m / c.every),
      i = Object.keys(HABITATS).indexOf(id);
    if (hash(slot, i + 40) > c.chance || ((m / c.every) % 1) * c.every > c.lasts) return null;
    const night = G.hour() > 20.5 || G.hour() < 5;
    return hash(slot, i + 80) < 0.5 ? 'rain' : night ? 'stars' : 'bloom';
  }
  function events(h) {
    const e = event(h.id),
      key = h.id;
    if (e === told[key] || G.isQuiet()) return;
    const was = told[key];
    told[key] = e;
    if (e) toldAt = G.clock;
    if (e === 'rain')
      say(h.snow ? 'Snow comes down thick. Watch who dances and who hides.' : 'Rain is coming in. Watch who dances and who hides.', 4600);
    if (e === 'stars') {
      say('Stars are falling. One landed close by.', 4600);
      addTrace(h, { kind: 'glint', able: undefined, prize: 'light:5' });
    }
    if (e === 'bloom') say('Every flower opens at once. It will not last long.', 4600);
    if (was === 'rain' && S().forage[h.id]) {
      S().forage[h.id].at -= CONFIG.forage.minutes * 60000;
    }
  }
  let clock = 0;
  function update(h, dt) {
    for (const r of h.regions) if (r.gone > 0 && r.gone < 1) r.gone = Math.min(1, r.gone + dt * 0.27);
    showTreat(h);
    World.fade(h, dt);
    for (const f of h.drops || []) f.fall *= 0.8;
    LandEvents.update(h, dt);
    Mysteries.update(h, dt);
    if ((clock += dt) < 1) return;
    clock = 0;
    grow(h);
    events(h);
    Pairs.update(h);
    World.changes(h);
    LandEvents.check(h);
  }

  // ---- pictures ----
  function draw(c, f, gx, oy) {
    const t = G.clock,
      X = Math.round(f.x) + gx,
      Y = Math.round(f.y) + oy,
      spr = p => c.drawImage(p, Math.round(X - Style.w(p) / 2), Math.round(Y - Style.h(p) + 2)),
      small = (id, up = 0) => c.drawImage(Sprites.item(id), X - 8, Math.round(Y - 15 - up));
    if (f.food) return small(f.food, f.fall || 0);
    if (f.does) return spr(Sprites.mark('totem', f.id));
    if (f.kind === 'heap') return leafHeap(c, X, Y, t);
    if (f.kind === 'egg') return spr(Sprites.egg(f.what));
    if (f.kind === 'burrow') return spr(Sprites.mark('burrow', G.cur.id));
    if (f.kind === 'secret') return spr(Sprites.mark(f.able));
    if (f.kind === 'glint') {
      c.fillStyle = '#fff3c0';
      c.fillRect(X - 1, Y - 5, 3, 3);
      return;
    }
    if (f.kind === 'gift') {
      // what is inside lies there to be seen
      const [k] = f.prize.split(':');
      return small(k === 'seed' ? 'flower:' + f.prize.slice(5) : k, Math.sin(t * 2 + f.x) * 1.5 + 1);
    }
    small(f.kind, Math.sin(t * 2 + f.x) * 1.5 + 1);
  }
  // Small stars over things worth a tap, so that they show at night too.
  function glow(c, f, gx, oy, halo) {
    const t = G.clock + f.x,
      X = Math.round(f.x) + gx,
      Y = Math.round(f.y) + oy;
    if (f.kind === 'burrow' || f.food || (f.kind === 'secret' && !Critters.helper(G.cur, f.able))) return; // no sparkle on what nobody here can reach yet
    const col = f.does ? STORY[f.id].totem.c : f.kind === 'egg' ? '#ffc27a' : '#ffe9a8';
    c.globalCompositeOperation = 'lighter';
    halo(c, X, Y - 9, f.does ? 30 : 20, col, 0.3 + 0.14 * Math.sin(t * 2));
    c.globalCompositeOperation = 'source-over';
    if (f.does) return;
    const k = (t * 0.8) % 2;
    if (k < 1) {
      const s = (Math.sin(k * 3.14) * 3) | 0;
      c.fillStyle = '#fffbe0';
      const x = X + Math.round(Math.sin(f.x + Math.floor(t * 0.4)) * 7),
        y = Y - 14;
      c.fillRect(x - s, y, s * 2 + 1, 1);
      c.fillRect(x, y - s, 1, s * 2 + 1);
    }
  }
  const teaser = r => {
    const o = ['egg', 'relic', 'note', 'burrow', 'seed'];
    return o.find(k => r.holds.some(q => q.startsWith(k)));
  };
  const totemsOf = id =>
    Object.entries(S().totems)
      .filter(([, t]) => t.hab === id)
      .map(([k, t]) => Object.assign(t, { id: k }));

  window.Finds = {
    heaps,
    roomAt,
    hindered,
    layoutSteps,
    ruinEgg,
    shown,
    take,
    give,
    send,
    itemName,
    asks,
    lift,
    open,
    led,
    leadable,
    leader,
    lead,
    leadReach,
    edge,
    teaseOf,
    teaser,
    grow,
    addTrace,
    pickFood,
    putDown,
    tidy,
    feed,
    lure,
    hint,
    totemNear,
    totemsOf,
    flowerRest,
    event,
    update,
    toldAt: () => toldAt,
    draw,
    glow,
    quietReveal: () => {
      if (reveal) reveal.still = true;
    },
    force: e => {
      forced = e;
    },
    lower,
  };
}
