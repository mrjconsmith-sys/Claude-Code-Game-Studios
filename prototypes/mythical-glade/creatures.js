'use strict';
// How creatures live: what they choose to do, how they move, what they think of food, and how they come to trust you.
// Saved facts sit in beast.d (from the save); everything else on a beast is only for this visit.
{
  const { dist, any, span, burst } = G,
    herds = {};
  const say = (...a) => UI.say(...a),
    chime = (...a) => Sound.chime(...a);
  const C = () => CONFIG.creature,
    B = () => CONFIG.bond;
  const levelOf = d => {
    let n = 0;
    B().levels.forEach((v, i) => {
      if (d.bond >= v) n = i;
    });
    return d.young === undefined ? n : Math.min(n, B().helpAt - 1);
  };
  // Trusts you enough, and only waits for your next visit. (or: is ready now, and waits for a hello)
  const ripe = d => d.young !== undefined && d.bond >= B().levels[B().helpAt];
  const readyToGrow = d => ripe(d) && Growth.may(d);
  const stageOf = d => (levelOf(d) >= B().helpAt ? 'grown' : 'baby');
  const isAwake = b => G.within(G.hour(), b.sp.awake);

  // ---- making and placing ----
  function newData(sp, x, y, o = {}) {
    const s = SPECIES[sp],
      used = G.save.beasts.concat(G.save.lent).map(b => b.name),
      kin = G.save.beasts.filter(b => b.sp === sp).map(b => b.trait),
      traits = Object.keys(TRAITS).filter(t => !kin.includes(t));
    if (!traits.length) traits.push(...Object.keys(TRAITS));
    const flowers = [HABITATS[s.habitat].day, HABITATS[s.habitat].night].concat(Object.keys(FLOWERS));
    return {
      id: 'b' + ++G.save.count,
      sp,
      hab: o.hab || s.habitat,
      name: s.names.concat(MORE_NAMES).find(n => !used.includes(n)) || `${s.name.slice(0, 9)} ${kin.length + 1}`,
      trait: o.trait || any(traits),
      bond: 0,
      born: G.now(),
      young: G.save.visits,
      x,
      y,
      love: { food: any(s.foods), flower: any(flowers.slice(0, 5)) },
      known: {},
      tried: {},
      bed: null,
      fed: 0,
      greeted: 0,
    };
  }
  function wake(d, h, o = {}) {
    // data -> a living beast in its habitat
    if (typeof d.x !== 'number') {
      const p = World.anywhere(h, SPECIES[d.sp].level) || { x: h.start[0], y: h.start[1] };
      d.x = Math.round(p.x);
      d.y = Math.round(p.y);
    }
    const b = {
      d,
      sp: SPECIES[d.sp],
      tr: TRAITS[d.trait],
      x: d.x,
      y: d.y,
      li: 0,
      s: 0,
      z: 0,
      face: Math.random() < 0.5 ? 1 : -1,
      pose: 'idle',
      act: 'pause',
      t: Math.random() * 2,
      route: null,
      hop: 0,
      gone: 0,
      ph: Math.random() * 9,
      tilt: null, // set by lean()
      air: 0, // how long a burrower may stay under
      bubble: null,
      moment: null,
      nextMoment: C().firstMoment + Math.random() * 8,
      ...o,
    };
    settle(b, h, d.x, d.y);
    return b;
  }
  function settle(b, h, x, y) {
    const q = World.nearest(h, x, y);
    b.inBed = b.nest = null;
    if (!q) return false;
    b.li = q.li;
    b.s = q.s;
    put(b, h, q.x, q.y);
    return true;
  }
  function put(b, h, x, y) {
    b.x = x;
    b.y = y;
    b.d.x = Math.round(x);
    b.d.y = Math.round(y);
    b.z = World.standZ(h, x, y);
  }
  const herd = id => herds[id] || (herds[id] = G.save.beasts.filter(d => d.hab === id).map(d => wake(d, World.build(id))));
  // Brings the living creatures of a habitat in step with the save, and puts everyone on a way they can use.
  function recount(h) {
    if (!herds[h.id]) return;
    const old = herds[h.id];
    herds[h.id] = G.save.beasts.filter(d => d.hab === h.id).map(d => old.find(b => b.d === d) || wake(d, h));
    for (const b of herds[h.id]) {
      const p = h.paths[b.li],
        at = p && World.at(p, b.s);
      if (at && World.usable(h, p) && !World.mistAt(h, at[0], at[1])) continue;
      b.route = b.fly = b.then = null;
      b.gone = 0;
      settle(b, h, b.x, b.y);
    }
  }
  // Moves a friend to another habitat.
  function bringTo(b, h) {
    const from = herd(b.d.hab),
      to = herd(h.id);
    if (from === to) return;
    from.splice(from.indexOf(b), 1);
    b.route = b.fly = b.then = b.with = null;
    b.gone = 0;
    b.legOn = -1;
    b.d.hab = h.id;
    b.d.bed = b.d.nest = null; // it will choose a new one
    b.d.put = null;
    settle(b, h, ...h.start);
    to.push(b);
    Save.keep();
  }
  // Set down by hand a while ago: it still stays about there. { x, y } or null.
  const staysAt = b => (b.d.put && b.d.put.until > G.now() ? b.d.put : null);
  const byChoice = ['wander', 'visit', 'chase', 'look', 'bed', 'shelter'];
  const heldPose = () => (Sprites.knows('held') ? 'held' : 'happy');
  const find = id => {
    for (const h in herds) for (const b of herds[h]) if (b.d.id === id) return b;
    return null;
  };

  // ---- choosing ----
  function choose(b, h) {
    const others = herd(h.id).filter(o => o !== b && !o.wild && !o.gone && o.act !== 'sleep'),
      t = b.tr;
    b.pose = 'idle';
    b.hop = 0;
    b.with = null;
    if (!isAwake(b) && !b.wild) {
      if (b.act === 'sleep' && Math.random() < 0.35) {
        b.stir = span(C().stir);
      } else if (!(b.stir > 0)) return toBed(b, h);
    }
    const rain = Finds.event(h.id) === 'rain' && !World.isDeep(b.y);
    if (rain && b.sp.rain === 'hide' && !b.wild && Math.random() < 0.7) return shelter(b, h);
    const w = {
      pause: 3 * (t.pause || 1),
      wander: 3 * (t.wander || 1),
      sniff: 1.3 * (t.sniff || 1),
      own: 0.9,
      greet: others.length ? 0.7 * (t.greet || 1) : 0,
      play: others.length ? 0.3 * (t.play || 0) : 0,
      sit: others.length ? 0.5 * (t.sit || 0) : 0,
      look: 0.25 * (t.look || 1),
      nap: 0.1 * (t.nap || 1),
      rain: rain && b.sp.rain === 'love' ? 5 : 0,
      fire: b.wild || !Pairs.active(h).some(p => p.key === 'food+warm') ? 0 : CONFIG.pair.gather,
    };
    if (b.wild || (t.shy && levelOf(b.d) < 2)) w.greet = w.play = w.sit = 0;
    if (b.wild) w.own = w.look = 0;
    const k = G.weigh(w);
    return (DO[k] || DO.pause)(b, h, others) || DO.pause(b, h);
  }
  const rest = (b, act, t, pose = 'idle') => {
    b.act = act;
    b.t = t;
    b.pose = pose;
    return true;
  };
  const DO = {
    pause: b => {
      if (Math.random() < 0.3) b.face *= -1;
      return rest(b, 'pause', span(C().pause) * (b.tr.pause || 1));
    },
    wander: (b, h) => {
      const far = 170 * (b.tr.far || 1),
        home = staysAt(b),
        N = CONFIG.put.near;
      for (let i = 0; i < 6; i++) {
        const p = home
          ? World.nearest(h, home.x + (Math.random() * 2 - 1) * N, home.y + (Math.random() - 0.5) * N)
          : World.anywhere(h, Math.random() < 0.7 ? b.sp.level : null);
        if (p && Math.abs(p.x - b.x) + Math.abs(p.y - b.y) > (home ? 12 : 24) && go(b, h, p, 'wander', null, far)) return true;
      }
      return false;
    },
    sniff: (b, h) => {
      const f = h.things.filter(q => q.flower && !World.mistAt(h, q.x, q.y) && Math.hypot(q.x - b.x, q.y - b.y) < 190);
      return f.length && toFlower(b, h, any(f));
    },
    own: (b, h) => {
      const f = h.things.filter(q => q.flower === b.d.love.flower && !World.mistAt(h, q.x, q.y));
      return f.length && toFlower(b, h, any(f));
    },
    greet: (b, h, o) => {
      const pal = o.find(q => q.d.id === friendOf(b)) && Math.random() < 0.6 ? o.find(q => q.d.id === friendOf(b)) : any(o);
      return (
        pal &&
        go(
          b,
          h,
          pal,
          'visit',
          () => {
            meet(b, pal);
          },
          420,
        )
      );
    },
    play: (b, h, o) => {
      const pal = any(o);
      return (
        pal &&
        go(
          b,
          h,
          pal,
          'chase',
          () => {
            rest(b, 'happy', C().happy * 1.6, 'happy');
            if (pal.act !== 'sleep' && !pal.route) DO.wander(pal, h);
          },
          420,
        )
      );
    },
    sit: (b, h, o) => {
      const pal = any(o);
      return (
        pal &&
        go(
          b,
          h,
          pal,
          'visit',
          () => {
            b.with = pal;
            rest(b, 'sit', 9);
          },
          420,
        )
      );
    },
    look: (b, h) => {
      const q = Finds.hint(h, b);
      return (
        q &&
        go(
          b,
          h,
          q,
          'look',
          () => {
            rest(b, 'look', 5);
            b.face = q.x < b.x ? -1 : 1;
            bubble(b, 'light', 5);
            q.seen = 1;
          },
          400,
        )
      );
    },
    nap: (b, h) => intoBed(b, h, span(C().nap), CONFIG.bed.nap) || rest(b, 'sleep', span(C().nap), 'sleep'),
    fire: (b, h) => {
      const p = Pairs.active(h).find(p => p.key === 'food+warm'),
        to = p && World.nearest(h, p.x + (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 16), p.y);
      return (
        to &&
        go(b, h, to, 'visit', () => {
          rest(b, 'sit', 9, 'idle');
          b.face = p.x < b.x ? -1 : 1;
        })
      );
    },
    rain: b => {
      rest(b, 'rain', 5, 'happy');
      offer(b, 'rain', 'rain');
      return true;
    },
  };
  function toFlower(b, h, f) {
    const q = World.nearest(h, f.x, f.y);
    if (!q || q.d > C().flowerReach) return false;
    return go(
      b,
      h,
      q,
      'visit',
      () => {
        rest(b, 'sniff', C().sniff, 'eat');
        b.face = f.x < b.x ? -1 : 1;
        f.shake = 0.5;
        if (f.flower === b.d.love.flower) {
          b.t += 4;
          offer(b, 'flower', 'flower:' + f.flower);
        }
      },
      500,
    );
  }
  function meet(b, pal) {
    b.face = pal.x < b.x ? -1 : 1;
    rest(b, 'greet', C().greet, 'happy');
    b.with = pal;
    if (!pal.route && pal.act !== 'sleep' && pal.act !== 'work') {
      pal.face = -b.face;
      rest(pal, 'greet', C().greet, 'happy');
      pal.with = b;
    }
    if (pal.d.id === friendOf(b)) offer(b, 'friend', 'friend');
  }
  // ---- beds: a few nests on the land, one sleeper in each ----
  const freeBed = (b, h, q) => !herd(h.id).some(o => o !== b && o.nest === q);
  // Its bed from last time, else one made for its kind, else the nearest that is free.
  function bedsFor(b, h) {
    if (b.wild) return [];
    const home = staysAt(b),
      rank = q => (q.id === b.d.nest ? 0 : q.for === b.d.sp ? 1 : 2);
    return h.beds
      .filter(q => freeBed(b, h, q) && !World.mistAt(h, q.x, q.y) && (!home || Math.hypot(q.x - home.x, q.y - home.y) <= CONFIG.put.near))
      .map(q => ({ q, r: rank(q), d: Math.hypot(q.x - b.x, q.y - b.y) }))
      .sort((a, c) => a.r - c.r || a.d - c.d)
      .map(o => o.q);
  }
  // Walks to a bed and sleeps in it for t seconds. False when there is none it can get to.
  function intoBed(b, h, t, most) {
    const sleep = () => {
      rest(b, 'sleep', t, 'sleep');
      if (!staysAt(b)) offer(b, 'bed', 'sleep');
      return true;
    };
    if (b.inBed) return sleep();
    for (const q of bedsFor(b, h)) {
      const near = World.nearest(h, q.x, q.y);
      if (!near || near.d > CONFIG.bed.reach) continue;
      const climbIn = () => stepOver(b, q, () => {
        b.inBed = q;
        put(b, h, q.x, q.y);
        sleep();
      });
      if (!go(b, h, near, 'bed', climbIn, most)) continue;
      b.nest = q;
      b.d.nest = q.id;
      b.d.bed = [q.x, q.y];
      Save.keep();
      return true;
    }
    return false;
  }
  // Asleep in a bed at once, without walking there.
  function layIn(b, h, bed, t) {
    settle(b, h, bed.x, bed.y);
    b.inBed = b.nest = bed;
    b.d.nest = bed.id;
    b.d.bed = [bed.x, bed.y];
    put(b, h, bed.x, bed.y);
    rest(b, 'sleep', t, 'sleep');
    b.lay = -99;
  }
  // A few steps beside the path: into a bed, or out of it. wait: seconds until it has got up.
  function stepOver(b, to, then, wait = 0) {
    b.route = null;
    b.fly = { walk: true, x0: b.x, y0: b.y, q: to, k: 0, len: Math.max(1, Math.hypot(to.x - b.x, to.y - b.y)), wait, end: then };
  }
  // Out of its bed and back on the path, before anything else. Then it goes on with what it was about to do.
  function getUp(b, h, then) {
    const p = World.at(h.paths[b.li], b.s);
    stepOver(b, { x: p[0], y: p[1], li: b.li, s: b.s }, then, Sprites.knows('settle') ? settleLasts(b) : 0);
  }
  const settleLasts = b => {
    const s = Sprites.creature(b.d.sp, stageOf(b.d), 'settle');
    return s.frames.length / s.fps;
  };
  function toBed(b, h) {
    if (intoBed(b, h, span(C().sleepBout), CONFIG.bed.night)) return true;
    if (h.beds.length && staysAt(b)) {
      rest(b, 'sleep', span(C().sleepBout), 'sleep'); // you put it here, and there is no bed near: it lies down where it is
      return true;
    }
    if (!b.d.bed) {
      const p = World.anywhere(h, b.sp.level) || b;
      b.d.bed = [Math.round(p.x), Math.round(p.y)];
    }
    const q = World.nearest(h, ...b.d.bed),
      lie = () => {
        rest(b, 'sleep', span(C().sleepBout), 'sleep');
        if (!b.wild && !staysAt(b)) offer(b, 'bed', 'sleep');
      };
    if (!q || !go(b, h, q, 'bed', lie, 900)) lie();
    return true;
  }
  function shelter(b, h) {
    // under something big, or just curled up
    const big = h.things
        .filter(t => !t.flower && !t.deep && t.h > 60 && !World.mistAt(h, t.x, t.y))
        .sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0],
      q = big && World.nearest(h, big.x, big.y);
    const wait = () => {
      rest(b, 'shelter', 8, 'sleep');
      offer(b, 'rain', 'rain');
    };
    if (!q || !go(b, h, q, 'shelter', wait, 300)) wait();
    return true;
  }
  // Everyone with company has a best friend, always the same one.
  function friendOf(b) {
    const o = G.save.beasts.filter(d => d.hab === b.d.hab && d.id !== b.d.id);
    if (!o.length) return null;
    if (!o.some(d => d.id === b.d.love.friend)) b.d.love.friend = o[(G.word(b.d.id + 'pal') * o.length) | 0].id;
    return b.d.love.friend;
  }

  // ---- moving ----
  function go(b, h, to, act, then, most = 1e9) {
    const q = to.li !== undefined ? to : World.nearest(h, to.x, to.y);
    if (!q) return false;
    const home = byChoice.includes(act) && staysAt(b);
    if (home && Math.hypot(q.x - home.x, q.y - home.y) > CONFIG.put.near) return false;
    if (b.sp.gait === 'glide' && !b.inBed && canGlide(b, q)) {
      b.route = null;
      b.fly = { x0: b.x, y0: b.y, q, k: 0, len: Math.hypot(q.x - b.x, q.y - b.y) };
      b.act = act;
      b.then = then;
      return true;
    }
    const r = World.route(h, b, q);
    if (!r || World.routeLength(r) > most) return false;
    b.route = r;
    b.leg = 0;
    b.act = act;
    b.then = then;
    b.under = false;
    b.far = b.sp.gait === 'burrow' && World.routeLength(r) > CONFIG.dig.from;
    if (b.inBed) getUp(b, h, () => (r.length ? (b.route = r) : arrive(b, h)));
    else if (!r.length) arrive(b, h);
    return true;
  }
  // Still looking the other way: it turns round before it takes a step.
  const turning = b => (b.show || b.face) * b.face <= 0;
  const canGlide = (b, q) => q.y > b.y + 26 && Math.abs(q.x - b.x) < 240 && Math.abs(q.x - b.x) > 24 && World.isDeep(b.y) === World.isDeep(q.y);
  function arrive(b, h) {
    const f = b.then;
    b.route = b.fly = null;
    b.then = null;
    b.hop = 0;
    b.gone = 0;
    b.under = false;
    b.pose = 'idle';
    if (f) f();
    else DO.pause(b, h);
  }
  function move(b, h, dt) {
    if (b.fly) {
      const f = b.fly;
      if (f.walk) {
        if (f.wait > 0) {
          f.wait -= dt;
          b.pose = 'sleep'; // uncurls first: look() plays the settling backwards
          return;
        }
        b.inBed = null;
        if (Math.abs(f.q.x - f.x0) > 0.3) b.face = f.q.x < f.x0 ? -1 : 1;
        b.pose = 'walk';
        b.hop = 0;
        if (turning(b)) return;
        f.k = Math.min(1, f.k + (dt * CONFIG.bed.step) / f.len);
        const n = Sprites.has(b.d.sp, stageOf(b.d), 'walk') && Sprites.stride(b.d.sp, stageOf(b.d), 'walk');
        if (n) b.steps = ((b.steps || 0) + (dt * CONFIG.bed.step) / n) % 1;
        put(b, h, lerp(f.x0, f.q.x, f.k), lerp(f.y0, f.q.y, f.k));
        if (f.k >= 1) {
          b.fly = null;
          b.pose = 'idle';
          f.end();
        }
        return;
      }
      b.face = f.q.x < f.x0 ? -1 : 1;
      if (turning(b)) return;
      f.k = Math.min(1, f.k + (dt * 62) / f.len);
      const e = smooth(0, 1, f.k);
      put(b, h, lerp(f.x0, f.q.x, f.k), lerp(f.y0, f.q.y, e * f.k));
      b.pose = 'happy'; // wings out
      b.hop = Math.sin(f.k * 3.14) * 16 + Math.sin(G.clock * 7) * 2;
      if (f.k >= 1) {
        b.li = f.q.li;
        b.s = f.q.s;
        arrive(b, h);
      }
      return;
    }
    const leg = b.route[b.leg],
      p = h.paths[leg.li],
      q0 = World.at(p, b.leg === b.legOn ? b.s : leg.a),
      steep = Math.abs(q0[3]) > 0.8,
      g = b.sp.gait,
      T = G.clock + b.ph;
    if (b.legOn !== b.leg) {
      b.legOn = b.leg;
      b.s = leg.a;
    }
    let v = b.sp.speed * b.tr.speed * (stageOf(b.d) === 'baby' ? 0.85 : 1) * (b.act === 'chase' || b.act === 'flee' || b.act === 'food' || b.act === 'see' ? 1.6 : b.act === 'lead' ? C().leadSpeed : 1),
      hop = 0;
    if (b.far) b.under = b.under ? b.air > 0 : b.air > CONFIG.dig.start;
    if (p.kind === 'burrow') {
      v = 90;
      b.gone = 1;
    } else if (b.under) {
      v *= 1.5;
      b.gone = 1;
      if (Math.random() < 0.3) burst(b.x, b.y, '#b99a78', 1, { up: 0.5, g: 0.05 });
    } else {
      b.gone = 0;
      if (g === 'scamper') v *= Math.sin(T * 2.2) > -0.45 ? 1.25 : 0.08;
      else if (g === 'dash') v *= T % 1.5 < 0.9 ? 1.5 : 0;
      else if (g === 'flop') {
        const u = Math.max(0, Math.sin(T * 6));
        v *= u * 2;
        hop = u * 3;
      } else if (g === 'hop') hop = Math.abs(Math.sin(T * 8)) * 7;
      else if (g === 'leap') {
        const u = Math.abs(Math.sin(T * (steep ? 4 : 6)));
        hop = steep ? u * 7 : u * 3;
        v *= steep ? 0.3 + u * 1.3 : 1;
      }
      if (steep) hop *= CONFIG.stand.slopeHop;
      if (steep && g !== 'leap' && g !== 'scamper') v *= 0.7;
    }
    const way = Math.sign(leg.b - b.s) || 1,
      K = CONFIG.walk,
      going = World.at(p, b.s + way * 0.01)[2] * way; // sideways, for each pixel of the way
    if (Math.abs(going) > K.sideways) b.face = going < 0 ? -1 : 1;
    if (!b.gone) {
      // it sets off gently, slows down before it stops, and waits until it has turned round
      b.pace = Math.min(1, (b.pace || 0) + dt / K.easeIn);
      let left = Math.abs(leg.b - b.s);
      for (let i = b.leg + 1; i < b.route.length && left < K.slowFrom; i++) left += Math.abs(b.route[i].a - b.route[i].b);
      v *= Math.max(K.slowest, Math.min(b.pace, left / K.slowFrom) * Math.max(0, (b.show || b.face) * b.face));
      if (turning(b)) v = 0;
    }
    let step = Math.min(v * dt, Math.abs(leg.b - b.s));
    // where the way bends back under its feet it stops, and turns before it goes on
    const bend = way > 0 ? p.at.find(a => a > b.s + 1e-6) : p.at.findLast(a => a < b.s - 1e-6);
    if (!b.gone && bend !== undefined && Math.abs(bend - b.s) < step && World.at(p, bend + way * 0.01)[2] * way * b.face < 0) step = Math.abs(bend - b.s);
    b.s += way * step;
    const over = (b.s - leg.b) * way >= 0;
    if (over) b.s = leg.b;
    const q = World.at(p, b.s);
    b.li = leg.li;
    b.pose = hanging(b, h) ? 'climb' : v > 0.5 || g === 'flop' || turning(b) ? 'walk' : 'idle'; // a flop rests between two pushes, and is still on its way
    b.hop = hop;
    const cycle = !b.gone && Sprites.has(b.d.sp, stageOf(b.d), b.pose) && Sprites.stride(b.d.sp, stageOf(b.d), b.pose);
    if (cycle) b.steps = ((b.steps || 0) + step / cycle) % 1; // the feet follow the ground, not the clock
    put(b, h, q[0], q[1]);
    if (over && ++b.leg >= b.route.length) {
      b.legOn = -1;
      arrive(b, h);
    }
  }

  // Only a link marked climb is climbed; everywhere else the creature stands on its feet.
  function hanging(b, h) {
    const p = h.paths[b.li];
    return !b.fly && !b.inBed && p.kind === 'climb' && Math.abs(World.at(p, b.s)[3]) > CONFIG.stand.hang;
  }
  const heavy = b => b.sp.gait === 'plod';
  const leanFor = (a, most) => clamp(a, -most, most) * lerp(1, CONFIG.stand.faded, smooth(...CONFIG.stand.level, Math.abs(a)));
  // The body leans with the ground under it, a little late and never too far.
  function lean(b, h, dt) {
    const S = CONFIG.stand,
      p = h.paths[b.li];
    let to = 0;
    if (!b.fly && !b.inBed && !hanging(b, h)) {
      const q = World.at(p, b.s - S.reach),
        r = World.at(p, b.s + S.reach),
        dx = r[0] - q[0],
        dy = r[1] - q[1];
      // straight up or down there is no left or right: keep the lean it has
      to = Math.abs(dx) < Math.abs(dy) * 0.12 ? b.tilt || 0 : leanFor(Math.atan(dy / (dx || 1e-6)), heavy(b) ? S.heavyTilt : S.tilt);
    }
    b.tilt = b.tilt === null ? to : lerp(b.tilt, to, 1 - Math.exp(-S.ease * dt));
  }

  // ---- moments: small telling things, there to be noticed ----
  const facts = {
    trait: 'what it is like',
    food: 'favourite food',
    flower: 'favourite flower',
    bed: 'where it sleeps',
    friend: 'best friend',
    rain: 'how it takes the rain',
  };
  // Fed, but nothing about it is known yet.
  const unread = b => !b.wild && !Object.keys(b.d.known).length && !!Object.keys(b.d.tried).length;
  function offer(b, fact, icon) {
    if (b.wild || b.moment || (b.nextMoment > 0 && b.d.known[fact])) return;
    b.moment = { fact, icon, t: C().momentLasts };
    b.nextMoment = span(C().momentEvery);
  }
  const bubble = (b, icon, t = 2.6) => {
    b.bubble = { icon, t };
  };
  function factText(d, f) {
    const n = d.name,
      s = SPECIES[d.sp],
      h = HABITATS[d.hab];
    if (f === 'trait') return `${n} is ${TRAITS[d.trait].name.toLowerCase()}: ${TRAITS[d.trait].about}.`;
    if (f === 'food') return `${n} loves ${FOODS[d.love.food].name.toLowerCase()} best.`;
    if (f === 'flower') return `${n} always goes back to the ${FLOWERS[d.love.flower].name.toLowerCase()}.`;
    if (f === 'bed') {
      const w = World.ready[d.hab],
        r = w && d.bed && w.regions.find(r => World.inside(r, ...d.bed));
      return `${n} sleeps in the same spot${r ? ', by ' + r.name[0].toLowerCase() + r.name.slice(1) : ''}.`;
    }
    if (f === 'friend') {
      const p = G.save.beasts.find(b => b.id === d.love.friend);
      return p ? `${n} is happiest near ${p.name}.` : `${n} is looking for a friend.`;
    }
    return s.rain === 'love' ? `${n} loves the ${h.snow ? 'snowfall' : 'rain'}.` : `${n} hides when it ${h.snow ? 'snows hard' : 'rains'}.`;
  }
  // What a telling bubble says. Returns the sentence; quiet leaves showing it to the caller.
  function notice(b, quiet) {
    const m = b.moment,
      d = b.d,
      isNew = !d.known[m.fact];
    b.moment = null;
    d.known[m.fact] = 1;
    burst(b.x, b.y - 22, '#ffe48a', 14, { v: 1.8, up: 1.2, glow: true });
    chime(4);
    bond(b, B().notice);
    const text = isNew ? `You noticed: ${factText(d, m.fact)}` : `${factText(d, m.fact)} Still true.`;
    if (!quiet) say(text);
    Save.keep();
    return text;
  }

  // ---- bond ----
  function bond(b, n) {
    const d = b.d,
      was = levelOf(d),
      waited = ripe(d);
    if (Finds.totemNear(d.hab, b.x, b.y, 'calm')) n *= 2;
    d.bond += n;
    if (readyToGrow(d)) delete d.young;
    const is = levelOf(d);
    if (ripe(d) && !waited) setTimeout(() => say(`${d.name} trusts you, and is almost grown up. Come back in a while.`, 5200), 3200);
    if (is === was) return;
    chime(5);
    setTimeout(() => chime(3), 180);
    burst(b.x, b.y - 16, '#ff9ab0', 26, { w: 20, v: 2, up: 1.8, glow: true });
    const gain = {
      1: `${d.name} is your friend now. It would follow you ${OpenWorld.on() ? 'anywhere' : 'into the mist'}.`,
      2: `${d.name} has grown up and trusts you. It ${ABLE[b.sp.able].name}.`,
      3: `${d.name} is dear to you now. It will bring you gifts while you are away.`,
      4: `${d.name} is your kindred. It works by itself while you are away.`,
    }[was < B().helpAt ? Math.min(is, B().helpAt) : is];
    setTimeout(() => say(gain, 5200), 900);
  }
  const awakeEnough = b => b.act !== 'sleep';
  function greet(b) {
    // a tap
    if (b.wild) {
      UI.wildCard(b);
      if (b.act !== 'food' && b.act !== 'eat') flee(b, G.cur);
      return;
    }
    const d = b.d,
      told = b.moment ? notice(b, true) : ''; // one tap gives the hello and the fact
    b.under = false;
    if (!d.greeted && !b.work) {
      // the first hello is always a warm one, whatever its temper
      settleHere(b);
      b.route = b.fly = null;
      b.then = null;
      b.gone = 0;
      b.stir = Math.max(b.stir || 0, 20);
      rest(b, 'happy', C().happy * 2, 'happy');
      bubble(b, 'heart', 3);
      chime(4);
      burst(b.x, b.y - 24, '#ff9ab0', 7, { w: 26, v: 2, up: 1.6 });
      bondDaily(b);
      return UI.card(b, told);
    }
    if (b.act === 'work') return UI.card(b, told);
    if (!awakeEnough(b)) {
      bubble(b, 'sleep');
      return UI.card(b, told);
    }
    if (b.tr.shy && levelOf(d) < 1) {
      rest(b, 'hide', 2.5, 'sleep');
      b.route = null;
      UI.card(b, told);
      bondDaily(b);
      return;
    }
    if (!b.route || b.act !== 'food') {
      b.route = b.fly = null;
      b.then = null;
      b.gone = 0;
      settleHere(b);
      rest(b, 'happy', C().happy, 'happy');
    }
    chime(1 + (d.sp.length % 4), 0.8);
    burst(b.x, b.y - 20, '#ff9ab0', 5, { up: 1, glow: true });
    bondDaily(b);
    UI.card(b, told);
  }
  const settleHere = b => {
    if (b.fly) settle(b, G.cur, b.x, b.y);
  };
  function bondDaily(b) {
    if (G.now() - b.d.greeted < B().greetEvery * 1000 && !readyToGrow(b.d)) return;
    b.d.greeted = G.now();
    bond(b, B().greet);
    Save.keep();
  }
  function flee(b, h) {
    b.route = b.fly = null;
    settle(b, h, b.x, b.y);
    let best = null,
      bd = 0;
    for (let i = 0; i < 8; i++) {
      const p = World.anywhere(h, null);
      if (!p) break;
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d > bd && d < 260) {
        bd = d;
        best = p;
      }
    }
    if (best) go(b, h, best, 'flee', null, 700);
  }

  // ---- food ----
  function eat(b, food) {
    // food: a word from FOODS
    const d = b.d,
      fav = d.love.food === food,
      like = b.sp.foods.includes(food);
    b.route = b.fly = null;
    b.stir = Math.max(b.stir || 0, 20); // the smell of food wakes anyone
    settleHere(b);
    rest(b, 'eat', C().eat, 'eat');
    setTimeout(() => {
      bubble(b, fav ? 'heart' : food, 3);
      chime(fav ? 5 : 2);
      burst(b.x, b.y - 14, fav ? '#ff9ab0' : FOODS[food].c, fav ? 22 : 8, { v: 1.8, up: 1.4, glow: fav });
      if (b.wild) return trust(b, fav || like);
      d.fed = G.now();
      tryWish(b, G.cur, food);
      d.tried[food] = fav ? 3 : like ? 2 : 1;
      const first = fav && !d.known.food;
      if (fav) d.known.food = 1;
      bond(b, fav ? B().loves : like ? B().likes : B().food);
      say(
        fav
          ? `${d.name} loves ${FOODS[food].name.toLowerCase()}${first ? '. You found its favourite!' : '!'}`
          : like
            ? `${d.name} likes that, but it is not the favourite.`
            : `${d.name} eats it to be polite.`,
      );
      Save.keep();
    }, C().eat * 600);
  }
  const full = d => G.now() - d.fed < B().hungryAfter * 1000;
  function trust(b, good) {
    const sp = b.d.sp,
      n = (G.save.wild[sp] = (G.save.wild[sp] || 0) + 1);
    Save.keep();
    if (n >= CONFIG.wild.trust) {
      const d = b.d;
      d.young = G.save.visits;
      b.wild = false;
      delete b.d.wild;
      G.save.beasts.push(d);
      G.save.met[sp] = 1;
      rest(b, 'happy', 4, 'happy');
      bond(b, B().loves);
      chime(5);
      UI.nameSheet(b, `The ${b.sp.name} comes right up to you. It wants to stay.`);
      Save.keep();
    } else say(good ? 'It liked that. It looks at you a little longer.' : 'It eats, watching you the whole time.');
  }

  // ---- wishes: one friend at a time wants a place, a taste or some company ----
  function newWish() {
    const s = G.save,
      h = G.cur;
    if (s.wish && G.now() - s.wish.at > C_WISH().lasts * 60000) s.wish = null;
    if (s.wish || G.now() - (s.wishAt || 0) < C_WISH().minutes * 60000) return;
    const l = herd(h.id).filter(b => !b.wild && levelOf(b.d) > 0 && b.act !== 'sleep');
    if (!l.length) return;
    const b = any(l),
      d = b.d,
      pal = l.find(o => o.d.id === friendOf(b)),
      can = [],
      here = World.levelOf(b.y);
    for (const lv of ['high', 'ground', 'deep'])
      if (lv !== here) {
        const p = World.anywhere(h, lv);
        if (p && World.levelOf(p.y) === lv) can.push('place:' + lv);
      }
    const f = d.known.food ? d.love.food : b.sp.foods.find(f => !d.tried[f]);
    if (f) can.push('food:' + f);
    if (pal && Math.hypot(pal.x - b.x, pal.y - b.y) > 90) can.push('friend');
    if (can.length) {
      s.wish = { id: d.id, want: any(can), at: G.now() };
      Save.keep();
    }
  }
  const C_WISH = () => CONFIG.wish,
    wishOf = b => (G.save.wish && G.save.wish.id === b.d.id ? G.save.wish.want : null);
  const wishIcon = w => (w === 'friend' ? 'friend' : w.startsWith('food:') ? w.slice(5) : w.slice(6));
  function wishText(d) {
    const w = G.save.wish && G.save.wish.id === d.id && G.save.wish.want;
    if (!w) return '';
    const pal = G.save.beasts.find(b => b.id === d.love.friend);
    return w === 'friend'
      ? `It misses ${pal ? pal.name : 'company'}. Carry it over.`
      : w.startsWith('food:')
        ? `It is dreaming of ${FOODS[w.slice(5)].name.toLowerCase()}.`
        : {
            high: 'It keeps looking up. Carry it to the heights.',
            ground: 'It wants to feel the open ground again.',
            deep: 'It is listening to something below. Carry it down.',
          }[w.slice(6)];
  }
  function tryWish(b, h, food) {
    const w = wishOf(b);
    if (!w) return;
    const pal = w === 'friend' && herd(h.id).find(o => o.d.id === b.d.love.friend);
    if (!(food ? w === 'food:' + food : w === 'place:' + World.levelOf(b.y) || (pal && Math.hypot(pal.x - b.x, pal.y - b.y) < 60))) return;
    G.save.wish = null;
    G.save.wishAt = G.now();
    if (pal) meet(b, pal);
    else if (!food) rest(b, 'happy', 4, 'happy');
    setTimeout(
      () => {
        bond(b, C_WISH().bond);
        Finds.give('light', C_WISH().light);
        burst(b.x, b.y - 16, '#ffe48a', 30, { w: 20, v: 2.4, up: 2, glow: true });
        chime(5);
        say(`${b.d.name} got its wish. ${C_WISH().light} light for you.`, 4600);
        Save.keep();
      },
      food ? 1500 : 500,
    );
  }

  // ---- errands ----
  // Sends a friend to use its gift at a place. Returns false when there is no way there.
  function errand(b, h, x, y, done) {
    const q = World.nearest(h, x, y);
    if (!q) return false;
    const over = () => {
      const w = b.work;
      b.work = null;
      b.gone = 0;
      b.beam = 0;
      b.d.jobs = (b.d.jobs || 0) + 1;
      bond(b, B().errand);
      rest(b, 'happy', C().happy, 'happy');
      if (w) w.done();
    };
    const work = () => {
      rest(b, 'work', C().errandSeconds, ['ram', 'dig', 'tunnel'].includes(b.sp.able) ? 'eat' : 'happy');
      b.face = x < b.x ? -1 : 1;
      b.then = over;
    };
    b.d.put = null;
    b.work = { done, x, y };
    if (b.act === 'sleep') bubble(b, 'light');
    b.stir = 60;
    b.fly = b.route = null;
    if (!b.inBed) settle(b, h, b.x, b.y);
    if (go(b, h, q, 'errand', work)) return true;
    b.work = null;
    b.act = 'pause';
    return false;
  }
  // Someone walks over to look at a place that was not there before: an awake friend first, else whoever is about.
  function goSee(h, x, y, who) {
    const rank = b => (b.wild ? 2 : 0) + (b.act === 'sleep' ? 1 : 0),
      l = herd(h.id)
        .filter(b => (!who || b === who) && !b.work && !b.gone && b.act !== 'eat' && !(G.held && G.held.beast === b))
        .sort((a, b) => rank(a) - rank(b) || Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)),
      q = World.nearest(h, x, y);
    if (!q) return null;
    for (const b of l) {
      b.stir = Math.max(b.stir || 0, 40);
      const there = () => {
        rest(b, 'look', CONFIG.change.stay, 'happy');
        bubble(b, 'heart', 4);
      };
      if (go(b, h, q, 'see', there)) return b;
    }
    return null;
  }
  // Walks to a mist by itself, and the view goes along. Returns false when there is no way.
  function leadTo(b, h, q, then) {
    b.d.put = null;
    b.stir = 60;
    b.route = b.fly = null;
    b.gone = 0;
    if (!b.inBed) settle(b, h, b.x, b.y);
    if (!go(b, h, q, 'lead', () => {
      if (G.follow === b) G.follow = null;
      rest(b, 'happy', C().happy, 'happy');
      then();
    })) return false;
    if (b.route || b.fly) G.follow = b;
    return true;
  }
  function working(b) {
    const a = b.sp.able,
      w = b.work,
      X = w ? w.x : b.x,
      Y = w ? w.y : b.y;
    if (a === 'dive' || a === 'tunnel') b.gone = 1;
    if (a === 'lantern') b.beam = Math.min(1, (b.beam || 0) + 0.02);
    if (a === 'flash') b.beam = 1;
    if (a === 'glide') b.hop = 14 + Math.sin(G.clock * 6) * 6;
    if (Math.random() < 0.35) {
      const c = {
        dig: '#a9825c',
        tunnel: '#9aa4b8',
        dive: '#cffcff',
        ram: '#d8f4ff',
        warm: '#ffab5c',
        flash: '#fff0b0',
        lantern: '#ffd87a',
        glide: '#ffffff',
      }[a];
      burst(X, Y - 6, c, 2, { w: 14, up: 1.4, g: a === 'warm' || a === 'lantern' ? -0.01 : 0.06, glow: ['warm', 'flash', 'lantern'].includes(a) });
    }
  }
  function helper(h, able) {
    return (
      herd(h.id)
        .filter(b => !b.wild && b.sp.able === able && levelOf(b.d) >= B().helpAt && !b.work)
        .sort((a, b) => b.d.bond - a.d.bond)[0] || null
    );
  }
  function finishAll(id) {
    for (const b of herds[id] || [])
      if (b.work) {
        const w = b.work;
        b.work = null;
        b.then = null;
        b.route = b.fly = null;
        b.act = 'pause';
        b.gone = 0;
        b.beam = 0;
        w.done();
      }
  }

  // ---- visitors who may stay ----
  let lookIn = 2;
  function visitors(h, dt) {
    if ((lookIn -= dt) > 0 || LandEvents.running() || G.isQuiet()) return; // one thing at a time
    lookIn = CONFIG.wild.lookEvery;
    const here = herd(h.id);
    for (const sp in SPECIES) {
      const s = SPECIES[sp],
        a = s.arrive;
      if (a.by !== 'wild' || s.habitat !== h.id || G.save.beasts.some(d => d.sp === sp)) continue;
      const old = here.find(b => b.wild && b.d.sp === sp),
        can = ready(sp);
      if (!can && old && old.act !== 'food' && old.act !== 'eat') {
        burst(old.x, old.y - 8, '#ffffff', 8);
        here.splice(here.indexOf(old), 1);
      }
      if (can && !old) {
        const p = World.anywhere(h, s.level);
        if (!p) continue;
        const b = wake({ ...newData(sp, p.x, p.y), wild: 1 }, h, { wild: true });
        here.push(b);
        G.save.met[sp] = G.save.met[sp] || 0;
        if (!G.save.seenWild || !G.save.seenWild[sp]) {
          (G.save.seenWild = G.save.seenWild || {})[sp] = 1;
          say(`Something new is moving in ${G.placeName(h.id)}. Leave some food out for it.`, 5200);
        }
      }
    }
  }
  function ready(sp) {
    const s = SPECIES[sp],
      a = s.arrive,
      h = s.habitat;
    if (!G.within(G.hour(), a.hours)) return false;
    if (a.open && !(World.ready[h] && World.ready[h].regions.filter(r => !r.home && r.gone).length >= a.open)) return false;
    if (a.wakes && ((G.save.wakes[h] || {})[a.wakes[0]] || 0) < a.wakes[1]) return false;
    return true;
  }

  // ---- every step ----
  let wishIn = 3;
  function update(h, dt) {
    visitors(h, dt);
    if ((wishIn -= dt) < 0) {
      wishIn = 3;
      newWish();
      const w = G.save.wish && herd(h.id).find(b => wishOf(b));
      if (w && w.act !== 'sleep' && !w.bubble && !w.moment) bubble(w, wishIcon(wishOf(w)), 2.4);
    }
    for (const b of herd(h.id)) {
      const was = b.pose;
      live(b, h, dt);
      lean(b, h, dt);
      if (!b.route) b.pace = 0;
      if (b.pose === 'sleep' && was !== 'sleep') b.lay = G.clock; // it curls up first
      const turn = (dt * 2) / CONFIG.walk.turn;
      b.show = clamp(b.face, (b.show || b.face) - turn, (b.show || b.face) + turn) || b.face * 0.01;
      if (b.sp.gait === 'burrow') b.air = clamp(b.air + (b.gone ? -dt : dt * CONFIG.dig.regain), -9, CONFIG.dig.most);
      if (!b.route) b.under = false;
      if (hanging(b, h) && !(G.held && G.held.beast === b)) b.pose = 'climb';
    }
  }
  function live(b, h, dt) {
    if (b.bubble && (b.bubble.t -= dt) <= 0) b.bubble = null;
    if (b.moment && (b.moment.t -= dt) <= 0) b.moment = null;
    b.nextMoment -= dt;
    b.stir = Math.max(0, (b.stir || 0) - dt);
    if (G.held && G.held.beast === b) {
      b.inBed = b.nest = null;
      b.pose = heldPose();
      return;
    }
    if (unread(b)) {
      // the goal is to learn something about it, so it does not keep you waiting, awake or asleep
      b.nextMoment = Math.min(b.nextMoment, C().goalMoment);
      if (b.nextMoment <= 0 && !b.moment && !b.gone && b.act !== 'eat') offer(b, b.act === 'sleep' ? 'bed' : 'trait', b.act === 'sleep' ? 'sleep' : 'light');
    }
    if (!b.work && b.act !== 'eat' && !b.route && !b.fly && Finds.lure(h, b)) return;
    if (b.route || b.fly) {
      move(b, h, dt);
      return;
    }
    if (b.inBed && b.act !== 'sleep') {
      // woken: up first, and then what it meant to do
      const pose = b.pose;
      return getUp(b, h, () => (b.pose = pose));
    }
    if (b.nest && !b.inBed && b.act !== 'bed') b.nest = null;
    if (b.act === 'work') working(b);
    if (b.act === 'greet' || b.act === 'happy') b.hop = Math.abs(Math.sin(G.clock * 9 + b.ph)) * 4 * (heavy(b) ? CONFIG.stand.heavyHop : 1);
    else if (b.act !== 'work') b.hop = 0;
    if (!b.wild && !b.d.known.trait && b.nextMoment <= 0 && b.act !== 'sleep') {
      b.nextMoment = 0;
      offer(b, 'trait', 'light');
    }
    if ((b.t -= dt) <= 0) {
      const f = b.then;
      b.then = null;
      if (f) f();
      else choose(b, h);
    }
  }
  // A flower was woken: those who care come to see.
  function flowerWoken(h, f) {
    for (const b of herd(h.id))
      if (
        !b.wild &&
        !b.route &&
        !b.fly &&
        !b.work &&
        b.act !== 'sleep' &&
        b.act !== 'eat' &&
        Math.hypot(b.x - f.x, b.y - f.y) < (b.d.love.flower === f.flower ? 260 : b.d.trait === 'curious' ? 150 : 0)
      )
        toFlower(b, h, f);
  }
  function setDown(b, h, x, y) {
    // after being carried
    b.route = b.fly = null;
    b.then = null;
    b.gone = 0;
    b.hop = 0;
    if (!settle(b, h, x, y)) return;
    const q = World.freeSpot(h, { x: b.x, y: b.y, li: b.li, s: b.s }, b); // never on top of an egg or of someone who rests there
    b.li = q.li;
    b.s = q.s;
    put(b, h, q.x, q.y);
    b.d.put = { x: b.d.x, y: b.d.y, until: G.now() + CONFIG.put.minutes * 60000 };
    b.act = 'pause';
    b.t = 1.6;
    b.stir = Math.max(b.stir || 0, 12);
    burst(b.x, b.y, '#ffffff', 5, { up: 0.5 });
    tryWish(b, h);
    const f = h.things.find(q => q.flower === b.d.love.flower && Math.hypot(q.x - b.x, q.y - b.y) < 44);
    if (f && b.act === 'pause') toFlower(b, h, f);
    Save.keep();
  }
  function doing(b) {
    const n = b.with && b.with.d.name;
    if (b.work) return ABLE[b.sp.able].doing + (b.act === 'errand' ? ' soon, on its way' : '');
    return (
      {
        sleep: 'is asleep',
        sniff: 'is sniffing a flower',
        greet: n ? `is greeting ${n}` : 'is saying hello',
        sit: n ? `is keeping ${n} company` : 'is sitting still',
        eat: 'is eating',
        food: 'smells food',
        see: 'is off to see the new place',
        lead: 'is leading the way',
        bed: 'is off to bed',
        look: 'is staring at something',
        chase: 'is chasing a friend',
        rain: 'is dancing in the weather',
        shelter: 'is keeping out of the weather',
        wander: 'is wandering',
        visit: 'has somewhere to be',
        hide: 'is shy, but it peeks at you',
        happy: 'is glad to see you',
        flee: 'is keeping its distance',
      }[b.act] || 'is looking around'
    );
  }
  // Come back to a habitat, or to the game, after some time.
  function resettle(h, minutes) {
    for (const b of herd(h.id)) {
      if (b.wild || b.work) continue;
      b.route = b.fly = null;
      b.then = null;
      b.gone = 0;
      const home = staysAt(b),
        p = minutes < 1 ? null : home ? World.nearest(h, home.x, home.y) : !isAwake(b) && b.d.bed ? World.nearest(h, ...b.d.bed) : World.anywhere(h, b.sp.level);
      if (p) settle(b, h, p.x, p.y);
      const bed = minutes >= 1 && !isAwake(b) && !(b.stir > 0) && bedsFor(b, h)[0];
      if (bed && !(G.held && G.held.beast === b)) {
        // it went to bed while nobody looked
        layIn(b, h, bed, span(C().sleepBout) * Math.random());
        continue;
      }
      b.act = 'pause';
      b.t = Math.random() * 2;
    }
  }
  function join(d, h) {
    G.save.beasts.push(d);
    G.save.met[d.sp] = 1;
    const b = wake(d, h);
    if (herds[h.id]) herds[h.id].push(b);
    else herd(h.id);
    return find(d.id) || b;
  }

  // ---- pictures ----
  const frameOf = (b, set, pose) =>
    pose === 'settle'
      ? Math.min(set.frames.length - 1, Math.floor((G.clock - b.lay) * set.fps))
      : (pose === 'walk' || pose === 'climb') && Sprites.stride(b.d.sp, stageOf(b.d), pose)
        ? Math.floor((b.steps || 0) * set.frames.length) % set.frames.length
        : byClock(b, set);
  const byClock = (b, set) => (set.frames.length > 1 ? Math.floor((G.clock + b.ph) * set.fps) % set.frames.length : 0);
  function look(b) {
    let pose = b.pose,
      set = Sprites.creature(b.d.sp, stageOf(b.d), pose);
    if (pose === 'sleep' && b.lay !== undefined && Sprites.knows('settle')) {
      const down = Sprites.creature(b.d.sp, stageOf(b.d), 'settle');
      if (G.clock - b.lay < down.frames.length / down.fps) [pose, set] = ['settle', down];
    }
    let i = frameOf(b, set, pose);
    if (b.fly && b.fly.wait > 0) {
      const up = Sprites.creature(b.d.sp, stageOf(b.d), 'settle');
      set = up;
      i = clamp(Math.floor(b.fly.wait * up.fps), 0, up.frames.length - 1);
    }
    return { set, i, x: Math.round(b.x - set.w / 2), y: Math.round(b.y - set.foot - b.hop) };
  }
  // Draws around the feet, leaning with the ground.
  function onFeet(c, b, gx, oy, pic, x, y) {
    let a = b.tilt || 0;
    if (!Style.now.smooth) a = Math.round(a * 14) / 14; // pixels shimmer less in a few fixed steps
    const thin = Math.max(CONFIG.walk.thin, Math.abs(b.show ?? 1)); // half way round it is seen from the front
    if (Math.abs(a) < 0.03 && thin > 0.97) return void c.drawImage(pic, x + gx, y + oy);
    c.save();
    c.translate(Math.round(b.x) + gx, Math.round(b.y) + oy);
    c.rotate(a);
    c.scale(thin, 1);
    c.drawImage(pic, x - Math.round(b.x), y - Math.round(b.y));
    c.restore();
  }
  const star = (c, x, y) => {
    c.fillStyle = '#ff9ad6';
    c.fillRect(x - 3, y - 1, 7, 2);
    c.fillRect(x - 1, y - 3, 2, 7);
    c.fillStyle = '#fff0fa';
    c.fillRect(x - 1, y - 1, 2, 2);
  };
  // A burrower on its way: a hump of earth that moves along, with its nose shining through.
  function mound(c, b, gx, oy) {
    const x = Math.round(b.x) + gx,
      y = Math.round(b.y) + oy,
      k = Math.sin(G.clock * 11 + b.ph) > 0 ? 1 : 0;
    c.save();
    c.translate(x, y);
    c.rotate(b.tilt || 0);
    c.scale(1.35, 1.35);
    [['#332c4e', 13, 12 + k, 0], ['#6b5f8e', 12, 11 + k, 0], ['#8d81b0', 9, 9 + k, -1], ['#b3a8d0', 5, 9 + k, -2]].forEach(([col, w, tall, dx], i) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(dx, i > 1 ? -1 - (i - 1) * 2 : 2, w, tall - (i > 1 ? (i - 1) * 3 : 0), 0, Math.PI, 0);
      c.fill();
    });
    star(c, b.face * 7, -4 - k);
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#7b709c';
      c.fillRect(-b.face * (12 + i * 6), -1 - ((i + k) % 2), 3, 2);
    }
    c.restore();
  }
  function draw(c, b, gx, oy) {
    if (b.gone) return b.under ? mound(c, b, gx, oy) : undefined;
    const { set, i, x, y } = look(b);
    if (b.hop > 3) {
      c.fillStyle = 'rgba(20,20,50,.25)';
      c.fillRect(Math.round(b.x) - 5 + gx, Math.round(b.y) + oy, 10, 2);
    }
    onFeet(c, b, gx, oy, ((b.show || b.face) < 0 ? set.flip : set.frames)[i], x, y);
  }
  function glow(c, b, gx, oy, night) {
    if (b.gone && b.under) {
      c.save();
      c.translate(Math.round(b.x) + gx, Math.round(b.y) + oy);
      c.rotate(b.tilt || 0);
      c.scale(1.35, 1.35);
      star(c, b.face * 7, -4 - (Math.sin(G.clock * 11 + b.ph) > 0 ? 1 : 0));
      c.restore();
    }
    if (b.gone) return;
    const { set, i, x, y } = look(b),
      g = set.glow && ((b.show || b.face) < 0 ? set.glowFlip : set.glow)[i];
    if (night < 0.05) return;
    c.globalAlpha = clamp(night) * 0.32;
    onFeet(c, b, gx, oy, ((b.show || b.face) < 0 ? set.flip : set.frames)[i], x, y);
    c.globalAlpha = 1;
    if (!g) return; // some moonlight, so that nobody is lost in the dark
    c.globalAlpha = clamp(night);
    onFeet(c, b, gx, oy, g, x, y);
    c.globalAlpha = 1;
  }
  const headOf = b => b.y - Sprites.creature(b.d.sp, stageOf(b.d), b.pose).foot - b.hop;

  window.Critters = {
    layIn,
    herd,
    herds,
    recount,
    bringTo,
    heldPose,
    staysAt,
    find,
    newData,
    join,
    update,
    greet,
    eat,
    full,
    errand,
    helper,
    goSee,
    leadTo,
    finishAll,
    setDown,
    flowerWoken,
    doing,
    resettle,
    levelOf,
    stageOf,
    ripe,
    readyToGrow,
    factText,
    facts,
    bond,
    bubble,
    go,
    settle,
    bedsFor,
    intoBed,
    put,
    draw,
    glow,
    headOf,
    ready,
    isAwake,
    offer,
    wishText,
    wishOf,
  };
}
