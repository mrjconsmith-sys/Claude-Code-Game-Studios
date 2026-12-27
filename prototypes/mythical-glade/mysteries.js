'use strict';
// One small mystery per habitat. A habitat brings the pictures and places (h.mystery: four clues, a door and the secret
// behind it, which has the same format as h.after). The words are here. The player is never told how many clues there are.
{
  // Landmarks by name, so that a clue always names the real place where the next one lies, wherever that is put.
  const PLACES = {
    forest: [
      ['the lily pond in the meadow', 333, 429], ['the Great Hollow at the foot of the old tree', 236, 310], ['the Lantern Gallery, halfway up the old trunk', 238, 60],
      ['the round Lookout, high in the old trunk', 236, -100], ['the mossy bowl at the top of the old tree', 236, -215], ['the hollow log of the Fallen Giant', 530, 25],
      ['the roots of the Fallen Giant, up in the air', 690, -20], ['the green cave behind the falls at Fernspring', 520, 150], ['the lower falls at Fernspring', 490, 300],
      ['the Lantern Gate', 600, 390], ['the shelf mushrooms, high on the old trunk', 285, -140], ['the thick roots left of the old tree', 80, 400], ['the hanging garden, up on the long bough', 60, -120], ['the root steps, left of the old tree', 80, 280],
      ['the Old Glowcap, down under the meadow', 410, 680], ['the mossy den under the meadow', 60, 690], ['the deep den to the right of the Old Glowcap', 660, 690],
    ],
    coastal: [
      ['the Sky Lagoon', 370, 5], ['the great window in the cliff', 110, 250], ['the wreck of the Little Heron', 580, 90], ['the Gull Lamp', 640, -210],
      ['the gull meadow', 650, -60], ['the basin where the falls spill over', 320, 188], ['the Tide Terraces', 420, 275], ['the Pearl Grotto', 470, 355],
      ['the Tide Bell', 640, 436], ['the rock pools on the beach', 370, 450], ['the striped shell on the beach', 216, 465], ['the blowhole', 520, 245],
      ['the great clam on the sea floor', 300, 775], ["the giant's bones under the sea", 480, 610], ["the sea floor below the giant's bones", 500, 765], ['the foot of the long falls, behind the beach', 318, 385], ['the reef steps under the sea', 70, 640],
    ],
    alpine: [
      ['the top of the Star Horn', 168, -230], ["the Needle's Eye", 35, 10], ['the fire in the wind shelter', 100, 150], ['the frozen cascade', 270, 200],
      ['the back of the Sleeping Glacier', 400, -60], ['the blue cave under the glacier', 520, 110], ['the Warm Springs', 560, 260], ['the old tree by the pool', 262, 400],
      ['the Aurora Stone', 590, 444], ['the Star Geode, under the snow', 510, 680], ['the ice slide, under the snow', 130, 630], ['the dark pool under the ice', 270, 785],
    ],
    mesa: [
      ['the Rain Totem', 600, 440], ['the green pond on the canyon floor', 300, 430], ['the old kiln under the Long Ramp', 268, 350], ['the Long Ramp', 370, 280],
      ['the Hanging Oasis', 100, 35], ['the round window in the Drum', 340, 10], ['the Needle Arch', 285, -200], ['the balanced rock on the rim', 95, -225],
      ['the little town in the Alcove', 640, 130], ['the stone pillars above the Alcove', 640, -80], ['the small cave below the oasis', 60, 160],
      ['the bare shelf below the Alcove', 610, 290], ['the ledges between the Drum and the Alcove', 490, 175], ['the great round well, under the canyon', 320, 735], ['the rock wall left of the green pond', 115, 415], ['the sun door, under the canyon', 420, 640], ['the old steps, under the canyon', 100, 610], ['the far steps, under the canyon', 680, 640],
    ],
  };
  // In the order of the story. {place} becomes the landmark nearest to the next clue; after the last one, to the door.
  const STORIES = {
    forest: {
      title: 'A path for small feet',
      clues: {
        ribbon: ['A red ribbon', 'Faded red silk, tied low, where a small hand could find it. The other end once ran to {place}.'],
        cup: ['A tin cup', 'A tin cup with two handles, so that two could share it. Supper was a picnic most nights, and the best ones were at {place}.'],
        bootprint: ['Old bootprints', 'One big boot and one little boot, side by side in clay that dried long ago. The toes point to {place}.'],
        songbook: ['A songbook', 'Songs for putting a wood to sleep, with one voice written small. A note beside the last one says: "Sounds best by {place}."'],
      },
      end: 'A child learned every song of the wood here, then grew up and went to see the world. The keeper who planted these trees went on lighting the lanterns, for whoever came next.',
    },
    coastal: {
      title: 'Letters to a ship',
      clues: {
        bottle: ['A letter in a bottle', '"The little tree is taller than you now," it says. "I send this with the tide, and then I sit by {place} and watch it go."'],
        oar: ['One oar', 'One oar, worn smooth by the same two hands. Every evening they rowed home past {place}.'],
        bellrope: ['A bell rope', 'It was mended so often that it is mostly knots, one for each evening of waiting. The loose end still smells of salt from {place}.'],
        chart: ['A sea chart', 'It shows no treasure, only quiet places to drop an anchor. Someone drew a small heart beside {place}.'],
      },
      end: 'One evening an answer came: a ship, and on it the child from the wood, all grown up. The same keeper who planted the glade rang the bell all night, and left a lantern here for whoever came next.',
    },
    alpine: {
      title: 'Counting the lights',
      clues: {
        mitten: ['A lost mitten', 'One big mitten, darned at the thumb with red silk. Its twin once marked the way to {place}.'],
        sled: ['A small sled', 'It carried lamp oil, blankets and a bag of seeds, never anything to sell. Its old tracks ran past {place}.'],
        lens: ['A glass lens', 'It was ground by hand, for finding small lights that are very far away. It has a scratch from the stones by {place}.'],
        thermos: ['A dented flask', 'It still smells a little of cocoa. Scratched in the lid: "Long night, clear sky. Rest by {place}."'],
      },
      end: 'Every winter the keeper counted lights from this mountain: one in the wood, one by the sea, one on a ship far out. All of them were lit by the same hand, and left burning for whoever came next.',
    },
    mesa: {
      title: 'The fourth picture',
      clues: {
        sandal: ['A mended sandal', 'A new strap on a very old sole. Its owner walked slowly by then, and liked to stop at {place}.'],
        brush: ['A paint brush', 'Its tip is blue like the sea, though the sea is far from here. There are drops of the same blue near {place}.'],
        tile: ['A painted tile', 'It shows a wood, a shore and a white mountain, with one corner left empty. It was painted near {place}.'],
        sundial: ['A pocket sundial', 'One hour is rubbed bright: the hour for putting work down. At that hour its shadow points to {place}.'],
      },
      end: 'Here the picture is whole: a wood, a shore, a mountain and this canyon, one glade, planted by one keeper. The work was done, the evenings were long, and the lanterns were left for whoever came next. That is you.',
    },
  };
  const S = () => G.save,
    trial = {},
    pics = new WeakMap();
  let hush = 0, // seconds until a friend looks up
    after = null, // what is told once the secret place has appeared
    called = null; // the habitat where a friend has shown the way during this stay

  const has = (h, id) => !!(S().clues[h.id] || {})[id];
  const middle = d => [d.x + d.w / 2, d.y + d.h];
  const order = h => Object.keys(STORIES[h.id].clues).map(id => h.clues.find(c => c.id === id)).filter(Boolean);
  const all = h => h.clues.length > 0 && h.clues.every(c => has(h, c.id));
  const isOpen = h => S().secrets[h.id] === 1;
  function placeAt(hab, x, y) {
    return PLACES[hab].reduce((a, b) => (Math.hypot(a[1] - x, a[2] - y) <= Math.hypot(b[1] - x, b[2] - y) ? a : b))[0];
  }
  const landmarks = hab => PLACES[hab].map(p => p.slice(1));
  function words(h, c) {
    const l = order(h),
      next = l[l.indexOf(c) + 1],
      at = next ? [next.x, next.y] : middle(h.mystery.door);
    return STORIES[h.id].clues[c.id][1].replace('{place}', placeAt(h.id, ...at));
  }

  // ---- the land ----
  function place(h, own, shadow) {
    h.mystery = trial[h.id] || own || null;
    h.clues = [];
    if (!h.mystery) return;
    for (const c of h.mystery.clues) {
      if (!STORIES[h.id].clues[c.id]) continue;
      const p = c.paint(),
        o = { ...c, clue: true, p, w: p.w, h: p.h, up: (c.foot ?? p.h - 1) + 1, deep: World.isDeep(c.y) || undefined };
      h.clues.push(o);
      if (shadow) shadow({ ...o, z: undefined, y: c.y + p.h - o.up + 1 });
    }
  }
  const joined = h => {
    if (h.mystery && isOpen(h)) World.join(h, h.mystery.secret, { fade: 1 });
  };
  function picture(h, c) {
    const k = pics.get(c);
    if (k && k.style === Style.name) return k.pic;
    const pic = Style.picture(c.p, 'thing', h.id);
    pics.set(c, { style: Style.name, pic });
    return pic;
  }
  const seen = h => (h.clues || []).filter(c => !World.mistAt(h, c.x, c.y - 4));
  function draw(c, q, gx, oy) {
    const pic = picture(G.cur, q);
    c.drawImage(pic, Math.round(q.x + gx - q.w / 2), Math.round(q.y + oy - q.up));
  }
  // Only a small twinkle now and then, until it has been looked at.
  function glow(c, q, gx, oy) {
    if (has(G.cur, q.id)) return;
    const k = ((G.clock + q.x) / CONFIG.mystery.twinkle) % 1;
    if (k > 0.24) return;
    const s = Math.round(Math.sin((k / 0.24) * 3.14) * 4),
      x = Math.round(q.x + gx + q.w * 0.2),
      y = Math.round(q.y + oy - q.up * 0.7);
    c.fillStyle = '#fffbe0';
    c.fillRect(x - s, y, s * 2 + 1, 1);
    c.fillRect(x, y - s, 1, s * 2 + 1);
  }

  // ---- finding ----
  function take(h, c) {
    const first = !has(h, c.id);
    if (first) {
      (S().clues[h.id] = S().clues[h.id] || {})[c.id] = 1;
      Sound.chime(2, 0.7);
      G.burst(c.x, c.y - 8, '#ffe9a8', 10, { v: 1.4, up: 1, glow: true });
      if (all(h)) hush = CONFIG.mystery.hush;
      Save.keep();
    }
    UI.clueSheet(c, picture(h, c), STORIES[h.id].clues[c.id][0], words(h, c));
  }
  // The shut door under a finger, if there is one.
  function doorAt(h, x, y, reach = 0) {
    const d = h.mystery && !isOpen(h) && h.mystery.door;
    if (!d) return false;
    const px = Math.max(0, reach - d.w / 2),
      py = Math.max(0, reach - d.h / 2);
    return x > d.x - px && x < d.x + d.w + px && y > d.y - py && y < d.y + d.h + py;
  }
  function knock(h) {
    if (all(h)) return open(h);
    const c = order(h).find(c => !has(h, c.id));
    Sound.chime(0, 0.5);
    UI.say(`It is shut, and has been for a long time. Whoever came here also liked ${placeAt(h.id, c.x, c.y)}.`, 6000);
  }
  function open(h) {
    if (!h.mystery || isOpen(h)) return;
    const m = h.mystery,
      [x, y] = middle(m.door);
    S().secrets[h.id] = 1;
    G.hush();
    G.follow = null;
    World.join(h, m.secret, { fade: 0 });
    G.look(m.secret.x, m.secret.y - 10);
    G.burst(x, y - m.door.h / 2, '#fff2b8', 36, { w: m.door.w, h: m.door.h, v: 1.6, up: 1.1, glow: true });
    [0, 2, 3, 5].forEach((n, i) => setTimeout(() => Sound.chime(n, 0.9), i * 230));
    after = { h, t: CONFIG.change.fade + CONFIG.mystery.pause, see: true };
    Save.keep();
  }
  // Once everything here has been found, somebody looks up and goes to the door. Again on every visit until it is open.
  function show(h) {
    const d = h.mystery.door,
      [x, y] = middle(d),
      b = Critters.goSee(h, x, y);
    called = h;
    G.hush();
    if (!b) return UI.say(`Something clicked softly, near ${placeAt(h.id, x, y)}.`, 6000);
    Critters.bubble(b, 'light', 3);
    G.follow = b;
    UI.say(b.wild ? 'Someone looks up, as if a door had clicked.' : `${b.d.name} looks up, as if a door had clicked.`, 5200);
  }
  // Every old thing here was looked at and the door can be reached: the middle of the door, or null.
  function calling(h) {
    if (!h.mystery || isOpen(h) || !all(h)) return null;
    const d = h.mystery.door,
      at = [d.x + d.w / 2, d.y + d.h / 2];
    return World.mistAt(h, ...at) ? null : at;
  }
  function update(h, dt) {
    if (after) {
      if (after.h !== h) after = null;
      else if ((after.t -= dt) <= 0) {
        if (after.see) Critters.goSee(h, h.mystery.secret.x, h.mystery.secret.y);
        after = null;
        G.hush();
        UI.secretPlace(h.mystery.secret, STORIES[h.id].end, h.mystery.door);
      }
    }
    if (!h.mystery || isOpen(h) || called === h || !all(h)) return;
    if (UI.busy() || G.held || G.next || LandEvents.running() || !G.$('journal').hidden) return;
    if ((hush -= dt) <= 0) show(h);
  }
  function leave() {
    called = after = null;
    hush = CONFIG.mystery.hush;
  }

  // ---- the journal ----
  // One story per habitat: what was found, in its order, and null where something is still missing.
  const pages = () =>
    Object.keys(STORIES).map(id => World.build(id)).filter(h => h.clues.some(c => has(h, c.id))).map(h => ({
      hab: h.id,
      title: STORIES[h.id].title,
      parts: order(h).map(c => (has(h, c.id) ? { text: words(h, c), pic: picture(h, c) } : null)),
      end: isOpen(h) ? STORIES[h.id].end : '',
    }));

  // ---- for the tools ----
  function find(id) {
    for (const hab in STORIES)
      if (STORIES[hab].clues[id]) {
        const h = World.build(hab),
          c = h.clues.find(c => c.id === id);
        if (!c) return `${hab} brings no ${id} yet.`;
        if (G.cur !== h) glade.jump(hab);
        glade.debug.look(c.x, c.y);
        take(h, c);
        return words(h, c);
      }
    return 'No such clue. There are: ' + Object.values(STORIES).flatMap(s => Object.keys(s.clues)).join(', ');
  }
  function secret(hab = G.cur.id) {
    const h = World.build(hab);
    if (!h.mystery) return `${hab} brings no mystery yet.`;
    if (isOpen(h)) return 'It is open already.';
    if (G.cur !== h) glade.jump(hab);
    S().clues[hab] = Object.fromEntries(h.clues.map(c => [c.id, 1]));
    open(h);
    return h.mystery.secret.name;
  }
  window.Mysteries = { landmarks, trial, STORIES, PLACES, place, joined, seen, draw, glow, take, doorAt, knock, update, leave, pages, words, placeAt, isOpen, calling, find, secret };
}
