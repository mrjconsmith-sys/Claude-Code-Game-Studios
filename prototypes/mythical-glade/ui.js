'use strict';
// The interface around the view: light, goal, clock, bag, and the one panel that opens at the bottom.
{
  const { $ } = G;
  let sayT,
    open = null; // open: { kind, q } while the panel shows something that changes
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const pic = (c, size, cls = '') => {
    const o = el('canvas', 'pic ' + cls);
    o.width = c.width;
    o.height = c.height;
    o.style.width = size + 'px';
    o.style.height = (size * c.height) / c.width + 'px';
    o.getContext('2d').drawImage(c, 0, 0);
    return o;
  };
  const hearts = lv => {
    const w = el('span', 'hearts');
    w.setAttribute('aria-label', CONFIG.bond.names[lv]);
    w.innerHTML = [1, 2, 3, 4]
      .map(
        i =>
          `<svg width="18" height="16" viewBox="0 0 9 8" aria-hidden="true" class="${i <= lv ? 'full' : ''}"><path d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z"/></svg>`,
      )
      .join('');
    return w;
  };
  const button = (text, on, o = {}) => {
    const b = el('button', o.quiet ? 'quiet' : 'main', text);
    b.disabled = !!o.off;
    b.onclick = on;
    if (o.id) b.id = o.id;
    return b;
  };

  function say(s, ms = 3600, high = false) {
    $('say').classList.toggle('high', high);
    $('hint').classList.remove('on');
    $('say').textContent = s;
    $('say').classList.add('on');
    clearTimeout(sayT);
    sayT = setTimeout(() => $('say').classList.remove('on'), ms);
  }
  function hint(on) {
    if (!on) G.save.hinted = true;
    $('hint').textContent = 'Drag to look around.';
    if (on && !G.save.beasts.length && !G.save.eggs.length) return; // the goal line already says what to do
    $('hint').classList.toggle('on', on);
  }
  let nudges = 0;
  function nudge() {
    if (Goals.needsLight() && !Light.has(1) && ++nudges % 3 === 0) say('Tap the flower twice, quickly.');
  }
  function hud(pop) {
    $('lightN').textContent = Light.free() ? '\u221e' : G.save.light;
    const n = Object.values(G.save.bag).reduce((a, b) => a + b, 0);
    $('bagN').textContent = n;
    $('bagN').hidden = !n;
    if (pop && !G.calm) $('light').animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 260);
    if ($('tray').classList.contains('on')) fillBag();
    goal();
  }

  // ---- the panel ----
  function sheet(parts, kind, q) {
    const s = $('sheet');
    s.replaceChildren(...parts.filter(Boolean));
    s.classList.add('on');
    hint(false);
    $('say').classList.remove('on');
    $('tray').classList.remove('on');
    open = { kind, q };
  }
  function closeSheet() {
    $('sheet').classList.remove('on');
    open = null;
    raised = 0;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  // Moves the view just enough that a thing is in sight above the panel. x, y: the middle of its foot; h: its height.
  let raised = 0;
  function reveal(x, y, h = 24) {
    const view = $('view').getBoundingClientRect(),
      k = G.VH / view.height, // art pixels per screen pixel
      from = ($('under').getBoundingClientRect().bottom - view.top + 8) * k,
      to = ($('sheet').offsetTop + $('dock').offsetTop - 16) * k, // where it comes to rest, not where it is while it slides in
      top = G.goalY ?? G.top,
      cam = G.goalX ?? G.cam;
    let t = top;
    if (y - h < t + from) t = y - h - from;
    if (y + 4 > t + to) t = y + 4 - to; // the foot matters most when there is no room for all of it
    const c = clamp(x < cam + 24 || x > cam + G.VW - 24 ? x - G.VW / 2 : cam, 0, W - G.VW);
    if (Math.abs(t - top) < 1 && Math.abs(c - cam) < 1) return;
    raised = Math.max(0, t - (CONFIG.lowest - G.VH));
    G.follow = null;
    G.goalX = c;
    G.goalY = Math.max(t, CONFIG.highest);
    G.vel = G.velY = 0;
    if (G.calm) {
      G.cam = G.goalX;
      G.top = G.goalY;
    }
  }
  const row = (...b) => {
    const r = el('div', 'row');
    r.append(...b.filter(Boolean));
    return r;
  };
  const close = (t = 'Close') => button(t, closeSheet, { quiet: true, id: 'shNo' });
  const head = (c, title, extra) => {
    const h = el('div', 'head'),
      t = el('div');
    t.append(el('h2', '', title));
    if (extra) t.append(extra);
    if (c) h.append(pic(c, 64));
    h.append(t);
    return h;
  };

  // The bar at the bottom while a friend is in your hand. Null takes it away.
  function hand(b, egg) {
    const s = $('hand');
    s.classList.toggle('on', !!(b || egg));
    $('wellBtn').hidden = !!(b || egg);
    if (!b && !egg) return;
    closeSheet();
    bag(false);
    hint(false);
    $('say').classList.remove('on');
    const t = el('p', '', 'Move the land under it, or tap where it should go.');
    s.replaceChildren(
      egg ? head(Sprites.egg(egg.sp), 'You hold an egg', t) : head(Sprites.portrait(b.d.sp, Critters.stageOf(b.d)), `You hold ${b.d.name}`, t),
      row(button('Set down here', () => Input.setDown(), { id: 'handGo' }), G.held && G.held.fresh ? null : button('Put back', () => Input.putBack(), { quiet: true, id: 'handNo' })),
    );
  }
  // Where its bed is, once it has slept in one.
  const bedText = d => {
    const h = World.ready[d.hab],
      bed = h && h.beds.find(q => q.id === d.nest);
    return bed ? `Its bed is ${{ high: 'up high', ground: 'on open ground', deep: 'down deep' }[World.levelOf(bed.y)]}.` : '';
  };
  function card(b, told) {
    // a creature you know
    const d = b.d,
      lv = Critters.levelOf(d),
      line = el('p', 'doing'),
      top = el('div'),
      h = head(Sprites.portrait(d.sp, Critters.stageOf(d)), d.name, top),
      loves = [d.known.food && FOODS[d.love.food].name.toLowerCase(), d.known.flower && FLOWERS[d.love.flower].name.toLowerCase()]
        .filter(Boolean)
        .join(' and ');
    top.append(hearts(lv), line);
    line.textContent = `${d.known.trait ? b.tr.name + ' ' : ''}${d.known.trait ? b.sp.name.toLowerCase() : b.sp.name}. ${d.name} ${Critters.doing(b)}.`;
    const wish = Critters.wishText(d),
      mist = Finds.leadable(G.cur, b);
    sheet(
      [
        h,
        told ? el('p', 'told', told) : null,
        wish ? el('p', '', wish) : null,
        loves || d.nest ? el('p', 'small', [loves && `Loves ${loves}.`, bedText(d)].filter(Boolean).join(' ')) : null,
        row(
          button(
            'Give food',
            () => {
              closeSheet();
              bag(true, b);
            },
            { id: 'shGo' },
          ),
          b.work
            ? null
            : button(
                'Pick up',
                () => {
                  closeSheet();
                  Input.take(b);
                },
                { id: 'shPick', quiet: true },
              ),
          mist
            ? button(
                `Ask ${d.name} to lead you into the mist`,
                () => {
                  closeSheet();
                  Finds.lead(G.cur, mist, b);
                },
                { id: 'shLead', quiet: true },
              )
            : null,
          button(
            'Journal',
            () => {
              closeSheet();
              Journal.show('friends', d.id);
            },
            { quiet: true },
          ),
          close(),
        ),
      ],
      'card',
      b,
    );
    reveal(b.x, b.y);
  }
  function wildCard(b) {
    const n = G.save.wild[b.d.sp] || 0;
    sheet(
      [
        head(Sprites.portrait(b.d.sp, 'baby'), 'A wild creature'),
        el(
          'p',
          '',
          n
            ? 'It remembers your food. Put some more down and give it room.'
            : 'It is wary of you. Drag food out of your bag, set it down nearby, and wait.',
        ),
        row(
          button(
            'Open the bag',
            () => {
              closeSheet();
              bag(true);
            },
            { id: 'shGo' },
          ),
          close(),
        ),
      ],
      'wild',
      b,
    );
    reveal(b.x, b.y);
  }
  function nameSheet(b, text) {
    const i = el('input');
    i.id = 'nameIn';
    i.maxLength = 12;
    i.value = b.d.name;
    i.setAttribute('aria-label', 'Its name');
    i.autocomplete = 'off';
    const from = performance.now(),
      done = e => {
      if (e && e.isTrusted && e.type === 'click' && i.value === b.d.name && performance.now() - from < CONFIG.apart.sure) return; // the last tap on the egg may land here, unless a name was typed
      const n = i.value.trim().slice(0, 12);
      if (n) b.d.name = n;
      Save.keep();
      closeSheet();
      say(`Welcome, ${b.d.name}.`);
      goal();
    };
    i.onkeydown = e => {
      if (e.key === 'Enter') done(e);
    };
    sheet(
      [head(Sprites.portrait(b.d.sp, Critters.stageOf(b.d)), text || `Rename ${b.d.name}`), i, row(button('Keep this name', done, { id: 'shGo' }))],
      'name',
      b,
    );
  }
  // Where an egg's warmth lies on its bar, 0 to 1. The comfortable part is always in the middle.
  const warmAt = e => clamp(0.5 + (e.warm - SPECIES[e.sp].egg.warm) * CONFIG.egg.barScale, 0.04, 0.96);
  // One sentence and one thing to do. The bar shows warmth until that is right, then growth.
  function eggSheet(e, first, from) {
    const w = Eggs.next(World.build(e.hab), e),
      temp = w.do === 'warm' || w.do === 'cool',
      bar = el('div', temp || from !== undefined ? 'bar warmth' : 'bar'),
      fill = el('i');
    if (temp || from !== undefined) {
      const ok = el('b');
      ok.style.left = (0.5 - CONFIG.egg.band * CONFIG.egg.barScale) * 100 + '%';
      ok.style.width = CONFIG.egg.band * CONFIG.egg.barScale * 200 + '%';
      bar.append(ok);
      fill.style.left = warmAt(e) * 100 + '%';
      bar.setAttribute('aria-label', 'How warm it is');
    } else {
      fill.style.width = e.grow * 100 + '%';
      bar.setAttribute('aria-label', 'How far it has grown');
    }
    bar.append(fill);
    bar.setAttribute('role', 'img');
    const care = way => {
      const was = warmAt(e);
      Eggs.rub(e, way);
      eggSheet(e, false, was);
    };
    sheet(
      [
        head(Sprites.egg(e.sp), first ? 'You found an egg' : from !== undefined && !temp ? 'Just right!' : w.title, w.do === 'tap' ? null : bar),
        el('p', 'mood', first && temp ? `${w.title}. ${w.text}` : w.text),
        row(
          w.do === 'warm' ? button('Warm it', () => care(1), { id: 'eggWarm' }) : null,
          w.do === 'cool' ? button('Cool it', () => care(-1), { id: 'eggCool' }) : null,
          w.do === 'tap'
            ? null
            : button(
                'Pick up',
                () => {
                  closeSheet();
                  Input.takeEgg(e, true);
                },
                { id: 'eggPick', quiet: true },
              ),
          close(),
        ),
      ],
      'egg',
      e,
    );
    open.does = w.do;
    goal();
    if (from !== undefined && !G.calm) {
      fill.animate([{ left: from * 100 + '%' }, { left: warmAt(e) * 100 + '%' }], { duration: 420, easing: 'ease-out' });
      const p = $('sheet').querySelector('.head .pic');
      p.animate([{ transform: 'scale(1.22) rotate(-7deg)' }, { transform: 'scale(1.12) rotate(6deg)' }, { transform: 'none' }], 420);
    }
    reveal(e.x, e.y);
  }
  function mistSheet(r, x, y) {
    const h = G.cur,
      a = Finds.asks(h, r),
      guide = r.lift.by === 'lead' ? Finds.leader(h) : null;
    sheet(
      [
        head(null, r.name),
        el('p', '', Finds.teaseOf(r)),
        el('p', '', a.text),
        row(
          a.button
            ? button(
                a.button,
                () => {
                  closeSheet();
                  Finds.lift(h, r);
                },
                { id: 'shGo', off: !a.ok },
              )
            : guide
              ? button(
                  `Ask ${guide.d.name} to come`,
                  () => {
                    closeSheet();
                    Finds.lead(h, r, guide);
                  },
                  { id: 'shGo' },
                )
              : null,
          close(),
        ),
      ],
      'mist',
      r,
    );
    if (y !== undefined) reveal(x, y);
  }
  function secretSheet(f) {
    const h = G.cur,
      a = ABLE[f.able],
      b = Critters.helper(h, f.able),
      who = Object.values(SPECIES).find(s => s.able === f.able),
      known = G.save.beasts.some(d => SPECIES[d.sp] === who);
    const text = b ? `${b.d.name} ${a.name}.` : known ? `Your ${who.name} could, once it trusts you.` : 'You do not know anyone who can. Not yet.';
    sheet(
      [
        head(Sprites.mark(f.able), a.mark),
        el('p', '', `${a.look} ${text}`),
        row(
          b
            ? button(
                `Ask ${b.d.name} to ${a.ask}`,
                () => {
                  closeSheet();
                  const r = Finds.send(h, f);
                  say(
                    r === 'far'
                      ? `${b.d.name} can not find a way there. Carry it closer.`
                      : r === 'dark'
                        ? 'The disc needs daylight.'
                        : r === 'nobody'
                          ? 'Nobody here can do that yet.'
                          : `${b.d.name} is on its way.`,
                  );
                },
                { id: 'shGo' },
              )
            : null,
          close(),
        ),
      ],
      'secret',
      f,
    );
    reveal(f.x, f.y);
  }
  function ruinSheet() {
    const r = G.cur.ruin,
      id = G.cur.id,
      s = G.save,
      whole = s.ruin[id],
      cost = CONFIG.ruinCost,
      enough = Light.has(cost);
    if (!s.sawRuin[id]) {
      s.sawRuin[id] = 1;
      Save.keep();
    }
    const mend = () => {
      Light.spend(cost);
      closeSheet();
      s.ruin[id] = 1;
      G.hush();
      const h = G.cur,
        q = h.things.find(q => q.ruin);
      q.rise = 0.01;
      G.burst(q.x, q.y - 40, '#fff2b8', 50, { w: 70, h: 90, up: 1.4, glow: true });
      [0, 2, 3, 5].forEach((n, i) => setTimeout(() => Sound.chime(n), i * 190));
      Finds.ruinEgg(h);
      setTimeout(() => say(r.done, 5000), 2400);
      Save.keep();
      hud();
    };
    sheet(
      [
        head(null, r.name),
        el('p', '', whole ? r.effect : `${r.broken} Restored: ${Finds.lower(r.effect)}`),
        row(
          whole
            ? null
            : button(enough ? `Restore it (${cost} light)` : `Needs ${cost} light. You have ${s.light}.`, mend, { id: 'shGo', off: !enough }),
          close(),
        ),
      ],
      'ruin',
    );
    reveal(G.cur.ruin.x, G.cur.ruin.y, 100);
  }
  function totemSheet(t) {
    const s = STORY[t.id].totem;
    sheet(
      [
        head(Sprites.mark('totem', t.id), s.name),
        el('p', '', `${s.effect} Hold and drag to move it.`),
        row(
          button(
            'Put it in the bag',
            () => {
              delete G.save.totems[t.id];
              closeSheet();
              Finds.give('totem:' + t.id);
              Save.keep();
            },
            { id: 'shGo' },
          ),
          close(),
        ),
      ],
      'totem',
      t,
    );
    reveal(t.x, t.y);
  }
  function note(hab, i) {
    sheet(
      [head(Sprites.item('note'), 'A page from a field book'), el('p', 'hand', STORY[hab].notes[i] || STORY[hab].notes[0]), row(close('Keep it'))],
      'note',
    );
  }
  // An old thing lying on the land, and the place that a habitat's four of them lead to.
  function clueSheet(c, art, title, text) {
    sheet([head(art, title), el('p', '', text), row(close('Leave it here'))], 'clue', c);
    reveal(c.x, c.y, c.up + 4);
  }
  function secretPlace(a, end, door) {
    sheet([head(null, a.name), el('p', '', a.says), el('p', 'hand', end), row(close('Look around'))], 'secretPlace', a);
    reveal(a.x, Math.max(a.y, door.y + door.h) + 14, 80);
  }
  // Looks at a place, in this habitat or another one.
  function show({ hab, x, y }) {
    const there = () => G.look(x, y - 10);
    if (hab === G.cur.id) return there();
    go(hab);
    setTimeout(there, CONFIG.mistSeconds * 1000 + 500);
  }
  function awaySheet(words, lines) {
    const l = el('ul');
    let shown = false;
    lines.forEach(t => {
      const li = el('li', '', t.text);
      if (t.at && !shown) {
        shown = true;
        li.append(
          row(
            button(
              'Show me',
              () => {
                closeSheet();
                show(t.at);
              },
              { id: 'shShow' },
            ),
          ),
        );
      }
      l.append(li);
    });
    hint(false);
    sheet([head(null, `You were away ${words}`), l, row(button('Good to be back', closeSheet, { id: 'shGo', quiet: true }))], 'away');
  }

  // ---- the bag ----
  let feeding = null;
  function bag(on, b = null) {
    if (on) Input.letGo();
    feeding = b;
    $('tray').classList.toggle('on', on);
    $('bag').setAttribute('aria-expanded', on);
    if (on) {
      closeSheet();
      hint(false);
      fillBag();
    }
  }
  function fillBag() {
    const l = $('items'),
      all = Object.entries(G.save.bag).filter(([k]) => !feeding || FOODS[k]);
    l.replaceChildren();
    $('trayText').textContent = !all.length
      ? feeding
        ? 'No food yet. Look for it on the land.'
        : OpenWorld.on() ? 'Empty. Food grows on the land.' : 'Empty. Food grows on the land, and mist hides the rest.'
      : feeding
        ? `What will ${feeding.d.name} like?`
        : 'Pull something up onto the land.';
    for (const [k, n] of all) {
      const c = el('button', 'item'),
        name = Finds.itemName(k);
      c.dataset.item = k;
      const seed = k.startsWith('seed:');
      c.append(
        pic(seed ? Sprites.item('flower:' + k.slice(5)) : k.startsWith('totem:') ? Sprites.mark('totem', k.slice(6)) : Sprites.item(k), 40),
        el('b', '', n),
        el('span', '', name),
      );
      const d = feeding && feeding.d.tried[k];
      if (d) c.classList.add('t' + d);
      c.setAttribute('aria-label', `${name}, ${n}`);
      Input.fromBag(c, k, () => {
        if (feeding) {
          const b = feeding;
          if (Finds.feed(b, k)) bag(false);
        } else if (FOODS[k]) {
          Finds.putDown(G.cur, k, G.cam + G.VW / 2, G.top + G.VH * 0.55);
          bag(false);
        } else say('Pull it up onto the land to place it.');
      });
      l.append(c);
    }
  }
  // Something small flies from the land to the bag or to the light.
  function fly(x, y, item, then, c) {
    const to = $(item === 'light' ? 'light' : 'bag').getBoundingClientRect(),
      r = $('view').getBoundingClientRect(),
      k = G.VW / r.width;
    G.parts.push({
      x,
      y,
      x0: x,
      y0: y,
      to: [(to.left + (item === 'light' ? 16 : to.width / 2) - r.left) * k, (to.top + 16 - r.top) * k],
      t: 0,
      life: item === 'light' ? 1 : 0.8,
      c: c || (FOODS[item] ? FOODS[item].c : '#ffe48a'),
      s: 2,
      glow: true,
      done: then,
    });
  }

  // ---- goal, clock, habitats ----
  function goal() {
    if (!G.cur) return;
    const g = Goals.now();
    $('goalT').textContent = g.text;
    $('goal').onclick = () => {
      closeSheet();
      bag(false);
      if (g.hab && g.hab !== G.cur.id) return go(g.hab);
      if (g.x !== undefined) G.look(g.x, g.y);
    };
  }
  function timeText() {
    const h = G.viewHour(),
      m = Math.floor(h * 60) % 1440;
    $('clock').textContent = String((m / 60) | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    if (G.cur) $('sub').textContent = `${HABITATS[G.next || G.cur.id].label}, ${G.part(h % 24).toLowerCase()}`;
    if (G.viewSet === null) $('hour').value = h;
    $('live').hidden = G.viewSet === null;
  }
  function closeDial() {
    $('dial').classList.remove('on');
    $('time').setAttribute('aria-expanded', false);
  }
  function go(id) {
    closeDial();
    if (G.next) return;
    if (G.cur && id === G.cur.id) {
      G.look(G.cur.start[0], 0);
      G.goalY = G.home;
      return;
    }
    G.next = id;
    G.veilTo = 1;
    closeSheet();
    bag(false);
    mark(id);
  }
  function mark(id) {
    document.querySelectorAll('[data-h]').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === id));
    $('place').textContent = HABITATS[id].name;
    timeText();
  }
  function tick() {
    // once a second
    timeText();
    goal();
    handHint();
    if (!open) return;
    const k = open.kind,
      q = open.q;
    if (k === 'egg') {
      if (!G.save.eggs.includes(q)) return;
      if (Eggs.next(World.build(q.hab), q).do !== open.does) return eggSheet(q);
      const f = $('sheet').querySelector('.bar i');
      if (f && f.parentNode.classList.contains('warmth')) f.style.left = warmAt(q) * 100 + '%';
      else if (f) f.style.width = q.grow * 100 + '%';
    }
    if (k === 'card') {
      const p = document.querySelector('.doing');
      if (p) p.textContent = p.textContent.split('. ')[0] + `. ${q.d.name} ${Critters.doing(q)}.`;
    }
  }
  // Said once, at a quiet moment, when a friend is in sight.
  function handHint() {
    const s = G.save;
    if (s.handHint || !s.hinted || s.played < CONFIG.put.hintAfter || open || G.held || G.next || G.isQuiet() || LandEvents.running() || document.querySelector('.low.on')) return;
    if (!Critters.herd(G.cur.id).some(b => !b.wild && !b.gone && b.x > G.cam && b.x < G.cam + G.VW && b.y > G.top + 60 && b.y < G.top + G.VH - 80)) return;
    s.handHint = true;
    say('Hold a friend to pick it up.', 5200);
  }
  function init() {
    $('time').onclick = () => {
      const o = $('dial').classList.toggle('on');
      $('time').setAttribute('aria-expanded', o);
    };
    $('hour').oninput = e => {
      G.viewSet = +e.target.value;
      timeText();
    };
    $('live').onclick = () => {
      G.viewSet = null;
      timeText();
    };
    const sound = () => {
      $('sound').setAttribute('aria-pressed', G.save.sound);
      $('soundT').textContent = G.save.sound ? 'Sound is on' : 'Sound is off';
    };
    sound();
    $('sound').onclick = () => {
      G.save.sound = !G.save.sound;
      sound();
      Save.keep();
      Sound.audio();
      Sound.chime(3);
    };
    const lightText = () => ($('endless').textContent = 'Endless flower light is ' + (Light.free() ? 'on' : 'off'));
    lightText();
    $('endless').onclick = () => {
      G.save.endless = Light.free() ? 'off' : 'on';
      lightText();
      hud();
      Save.keep();
    };
    const growText = () => ($('grow').textContent = 'Fast growing is ' + (Growth.fast() ? 'on' : 'off'));
    growText();
    $('grow').onclick = () => {
      G.save.fastGrow = Growth.fast() ? 'off' : 'on';
      growText();
      goal();
      Save.keep();
    };
    const fogText = () => ($('fog').textContent = OpenWorld.on() ? 'Fog is off' : 'Fog is on');
    fogText();
    $('fog').onclick = () => {
      OpenWorld.turn();
      fogText();
    };
    // the time panel goes away as soon as anything else is touched
    document.addEventListener('pointerdown', e => {
      if (!e.target.closest('#dial, #time')) closeDial();
    });
    const look = () => ($('look').textContent = 'Look: ' + (Style.now.label || Style.name));
    look();
    $('look').onclick = () => {
      const all = Object.keys(Style.list);
      G.save.style = all[(all.indexOf(Style.name) + 1) % all.length];
      $('look').textContent = 'Painting…';
      setTimeout(() => {
        glade.style(G.save.style);
        look();
        Save.keep();
      }, 60);
    };
    $('bag').onclick = () => bag(!$('tray').classList.contains('on'));
    $('book').onclick = () => Journal.show();
    document.querySelectorAll('[data-h]').forEach(b => (b.onclick = () => go(b.dataset.h)));
    setInterval(tick, 1000);
  }
  window.UI = {
    init,
    say,
    hint,
    nudge,
    hud,
    closeSheet,
    naming: () => !!open && open.kind === 'name', // it waits for its name
    busy: () => !!open, // a panel is open
    card,
    hand,
    wildCard,
    nameSheet,
    eggSheet,
    mistSheet,
    secretSheet,
    ruinSheet,
    clueSheet,
    secretPlace,
    lift: () => (open ? raised : 0),
    totemSheet,
    note,
    awaySheet,
    bag,
    fly,
    goal,
    go,
    show,
    mark,
    timeText,
    tick,
    el,
    pic,
    hearts,
    button,
    open: () => open,
  };
}
