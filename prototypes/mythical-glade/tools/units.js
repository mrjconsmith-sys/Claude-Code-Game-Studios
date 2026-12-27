// node tools/units.js  -> checks the save, the egg rules and the story data without a browser. PASS and FAIL lines.
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  dir = path.resolve(__dirname, '..');
const box = {
  console,
  Date,
  Math,
  JSON,
  localStorage: {
    v: {},
    getItem(k) {
      return this.v[k] ?? null;
    },
    setItem(k, s) {
      this.v[k] = s;
    },
  },
};
vm.createContext(box);
for (const f of ['config', 'paint', 'species', 'story', 'core', 'save'])
  vm.runInContext(fs.readFileSync(path.join(dir, f + '.js'), 'utf8'), box, { filename: f });
let bad = 0;
const ok = (t, s) => {
    if (!t) bad++;
    console.log(t ? 'PASS' : 'FAIL', s);
  },
  run = s => vm.runInContext(s, box),
  load = o => {
    box.text = typeof o === 'string' ? o : JSON.stringify(o);
    return run('JSON.parse(JSON.stringify(Save.load(text)))');
  };

let s = load({ light: 7, mist: { forest: 1 }, ruin: { forest: 1 }, rest: { forest3: 99 }, sound: true });
ok(
  s.light === 7 && s.mist.forest === 1 && s.ruin.forest === 1 && s.rest.forest3 === 99 && s.sound === true,
  'a save from the first version keeps light, mist, ruin, resting flowers and sound',
);
ok(s.v === 2 && Array.isArray(s.beasts) && s.bag.berry > 0, 'and gains the new parts, with food in the bag');
ok(load('').light === 0 && load('not json').light === 0 && load('null').light === 0 && load('[1]').light === 0, 'empty and broken saves start fresh');
s = load({ light: 'many', beasts: { a: 1 }, eggs: 5, bag: [], notes: null, mist: 3 });
ok(
  s.light === 0 && Array.isArray(s.beasts) && Array.isArray(s.eggs) && !Array.isArray(s.bag) && s.mist && typeof s.mist === 'object',
  'fields of the wrong kind are replaced',
);
s = load({
  beasts: [{ id: 'b1', sp: 'mossback', name: 'A very long name indeed', bond: 20 }, { sp: 'gone' }, null],
  eggs: [{ sp: 'skerrit' }, { sp: 'x' }],
});
ok(
  s.beasts.length === 1 &&
    s.beasts[0].name.length <= 12 &&
    s.beasts[0].bond === 20 &&
    s.beasts[0].hab === 'forest' &&
    s.eggs.length === 1 &&
    s.eggs[0].hab === 'coastal',
  'creatures and eggs are repaired, unknown kinds are left out',
);
box.text = JSON.stringify(s);
ok(JSON.stringify(run('Save.load(text)')) === box.text, 'loading twice changes nothing');
ok(load({ light: 3, later: { a: 1 } }).later.a === 1, 'fields from a later version survive');
run('G.save = Save.fresh(); G.save.light = 12; Save.keep()');
ok(run('Save.read().light') === 12, 'what is written can be read');

const data = run('({ SPECIES, TRAITS, FOODS, ABLE, STORY, CONFIG })'),
  sp = Object.values(data.SPECIES);
ok(sp.length === 8 && new Set(sp.map(x => x.able)).size === 8 && sp.every(x => data.ABLE[x.able]), 'eight species, eight different gifts');
ok(
  sp.every(x => x.foods.every(f => data.FOODS[f])),
  'every liked food exists',
);
const holds = Object.values(data.STORY).map(x => x.mists.flatMap(m => m.holds));
ok(
  holds.every(h => h.filter(x => x === 'relic').length === data.CONFIG.relicPieces),
  'every habitat hides exactly the pieces its stone needs',
);
ok(
  Object.values(data.STORY).every(x => x.mists.flatMap(m => m.holds).filter(h => h === 'note').length <= x.notes.length),
  'there is a page for every note',
);
ok(
  Object.entries(data.SPECIES).every(
    ([k, x]) => x.arrive.by === 'wild' || x.arrive.start || x.arrive.ruin || data.STORY[x.habitat].mists.some(m => m.holds.includes('egg:' + k)),
  ),
  'every species can be found',
);
for (const [id, st] of Object.entries(data.STORY)) {
  // play it on paper: can every mist be lifted?
  const have = new Set(
    Object.entries(data.SPECIES)
      .filter(([, x]) => x.habitat === id && (x.arrive.start || x.arrive.ruin || x.arrive.by === 'wild'))
      .map(([k]) => k),
  );
  let left = st.mists.slice(),
    n;
  do {
    n = left.length;
    left = left.filter(m => {
      const can = m.lift.by !== 'help' || [...have].some(k => data.SPECIES[k].able === m.lift.able);
      if (can) m.holds.forEach(h => h.startsWith('egg:') && have.add(h.slice(4)));
      return !can;
    });
  } while (left.length < n);
  ok(!left.length, `${id}: every mist can be lifted with creatures from there`);
}
ok(
  run(`['forest', 'x'].every(w => G.word(w) >= 0 && G.word(w) < 1)`) &&
    run('G.within(23, [18, 6]) && G.within(2, [18, 6]) && !G.within(12, [18, 6]) && G.within(9, [8, 10])'),
  'hours may pass midnight',
);
const text = ['species.js', 'story.js', 'ui.js', 'finds.js', 'journal.js', 'creatures.js', 'eggs.js', 'goals.js', 'away.js', 'index.html'].filter(f =>
  /[\u2013\u2014]/.test(fs.readFileSync(path.join(dir, f), 'utf8')),
);
ok(!text.length, 'no dashes in the words the player reads ' + text);
console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
process.exit(bad ? 1 : 0);
