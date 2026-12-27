'use strict';
// The journal: who you met and what you learned by watching, what the mist still hides, and the pages you found.
{
  const { $ } = G,
    el = (...a) => UI.el(...a);
  let tab = 'friends';
  function show(t, id) {
    if (t) tab = t;
    UI.closeSheet();
    UI.bag(false);
    $('journal').hidden = false;
    $('book').setAttribute('aria-expanded', 'true');
    document.querySelectorAll('[data-tab]').forEach(b => {
      b.setAttribute('aria-selected', b.dataset.tab === tab);
      b.onclick = () => show(b.dataset.tab);
    });
    $('jClose').onclick = close;
    const p = $('page');
    p.replaceChildren(...PAGES[tab]());
    p.scrollTop = 0;
    const at = id && p.querySelector(`[data-id="${id}"]`);
    if (at) at.scrollIntoView();
  }
  const shade = k => {
    const f = el('span', 'framed');
    f.append(UI.pic(Sprites.creature(k, 'grown', 'idle').frames[0], 64, 'shade'));
    return f;
  };
  function close() {
    $('journal').hidden = true;
    $('book').setAttribute('aria-expanded', 'false');
  }
  const PAGES = {
    friends() {
      const out = [],
        s = G.save;
      for (const d of s.beasts) {
        const lv = Critters.levelOf(d),
          sp = SPECIES[d.sp],
          c = el('article', 'friend'),
          top = el('div', 'head'),
          t = el('div'),
          next = CONFIG.bond.levels[lv + 1];
        c.dataset.id = d.id;
        t.append(
          el('h3', '', d.name),
          UI.hearts(lv),
          el('p', 'small', `${sp.name}, ${CONFIG.bond.names[lv].toLowerCase()}, ${HABITATS[d.hab].name}`),
        );
        top.append(UI.pic(Sprites.portrait(d.sp, Critters.stageOf(d)), 72, 'framed'), t);
        c.append(top, el('p', '', sp.about));
        const l = el('ul', 'facts');
        for (const f in Critters.facts) if (d.known[f]) l.append(el('li', 'known', Critters.factText(d, f)));
        c.append(l.children.length ? l : el('p', 'small', 'Watch it, and tap the bubbles over its head.'));
        const tried = Object.entries(d.tried);
        if (tried.length) {
          const r = el('div', 'tried');
          r.append(el('span', 'small', 'Tasted:'));
          for (const [f, n] of tried) {
            const i = UI.pic(Sprites.item(f), 32, 't' + n);
            i.setAttribute('role', 'img');
            i.setAttribute('aria-label', `${FOODS[f].name}: ${['', 'polite', 'liked', 'loved'][n]}`);
            r.append(i);
          }
          c.append(r);
        }
        c.append(el('p', 'small', lv >= CONFIG.bond.helpAt ? `It ${ABLE[sp.able].name}.` : Critters.ripe(d) ? 'Almost grown up. It takes another visit.' : 'It will help you once it trusts you.'));
        if (next) {
          const b = el('div', 'bar'),
            i = el('i'),
            from = CONFIG.bond.levels[lv];
          i.style.width = Math.min(1, (d.bond - from) / (next - from)) * 100 + '%';
          b.append(i);
          c.append(b);
        }
        const r = el('div', 'row');
        r.append(
          UI.button('Visit', () => {
            close();
            visit(d);
          }),
          UI.button(
            'Rename',
            () => {
              close();
              visit(d);
              const b = Critters.find(d.id);
              if (b) UI.nameSheet(b);
            },
            { quiet: true },
          ),
        );
        c.append(r);
        out.push(c);
      }
      const rest = Object.keys(SPECIES).filter(k => !s.beasts.some(d => d.sp === k));
      if (rest.length) out.push(el('h3', 'part', 'Not met yet'));
      for (const k of rest) {
        const c = el('article', 'friend unknown'),
          h = el('div', 'head'),
          t = el('div');
        t.append(
          el('h3', '', k in s.met ? SPECIES[k].name : 'Unknown'),
          el('p', 'small', s.eggs.some(e => e.sp === k) ? 'Still in its egg.' : SPECIES[k].clue),
        );
        h.append(shade(k), t);
        c.append(h);
        out.push(c);
      }
      return out;
    },
    places() {
      return Object.keys(HABITATS).map(id => {
        const s = G.save,
          h = World.build(id),
          c = el('article', 'friend'),
          n = s.relic[id] || 0,
          l = el('ul', 'facts');
        c.append(el('h3', '', HABITATS[id].name));
        for (const r of h.regions)
          if (!r.home && r.gone) l.append(el('li', 'known', r.name + (h.finds.some(f => f.r === r && f.kind !== 'burrow') ? ': something is still there' : ': explored')));
        l.append(
          el('li', s.ruin[id] ? 'known' : '', s.ruin[id] ? `${h.ruin.name}: restored` : `${h.ruin.name}: broken`),
          ...(s.changed[id] && h.after ? [el('li', 'known', `${h.after.name}: opened by ${h.ruin.name.replace('The', 'the')}`)] : []),
          el(
            'li',
            n >= CONFIG.relicPieces ? 'known' : '',
            n >= CONFIG.relicPieces
              ? `${STORY[id].totem.name}: whole. ${STORY[id].totem.effect}`
              : `Old carving: ${n} of ${CONFIG.relicPieces} pieces`,
          ),
        );
        c.append(l);
        return c;
      });
    },
    notes() {
      const s = G.save;
      const own = (title, text, where) => {
          const c = el('article', 'friend');
          c.append(el('h3', '', title), el('p', '', text), el('p', 'small', where));
          return c;
        },
        mine = Object.keys(HABITATS)
          .filter(id => s.changed[id] && World.build(id).after)
          .map(id => own(World.ready[id].after.name, World.ready[id].after.says, HABITATS[id].name))
          .concat(LandEvents.pages().map(e => own(e.name, e.says, HABITATS[e.hab].name)))
          .concat(Object.keys(PAIRS).filter(k => s.pairs[k]).map(k => own(PAIRS[k].name, PAIRS[k].says, 'Two stones, close together')));
      // what the old things tell, in the order of the story, with a quiet gap wherever something is missing
      const tales = Mysteries.pages().map(t => {
        const c = el('article', 'friend tale');
        c.append(el('h3', '', t.title));
        let gap = false;
        for (const q of t.parts) {
          if (q) {
            const d = el('div', 'scrap');
            d.append(UI.pic(q.pic, 40), el('p', '', q.text));
            c.append(d);
          } else if (!gap) c.append(el('p', 'gap'));
          gap = !q;
        }
        if (t.end) c.append(el('p', 'hand', t.end));
        c.append(el('p', 'small', HABITATS[t.hab].name));
        return c;
      });
      mine.unshift(...tales);
      if (!s.notes.length && !mine.length) return [el('p', 'empty', 'No pages yet. Someone kept a field book here once, and the wind took it ' + (OpenWorld.on() ? 'away.' : 'into the mist.'))];
      return mine.concat(s.notes.map(([id, i]) => {
        const c = el('article', 'friend');
        c.append(el('p', 'hand', STORY[id].notes[i]), el('p', 'small', HABITATS[id].name));
        return c;
      }));
    },
  };
  function visit(d) {
    const b = Critters.find(d.id) || d;
    UI.show({ hab: d.hab, x: b.x, y: b.y });
  }
  window.Journal = { show, close };
}
