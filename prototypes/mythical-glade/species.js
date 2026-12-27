// Who lives in the glade, what they eat, how they differ, and what each kind can do for you.

// awake: [from, to] in hours, may pass midnight. level: where it likes to be. egg: what its egg wants.
// clue: the journal's hint. seek: the goal line's, short, with a place or a time.
// arrive: how the first one is met. 'egg' = an egg lies somewhere; 'wild' = it visits and has to trust you.
const SPECIES = {
  mossback: {
    name: 'Mossback', habitat: 'forest', level: 'ground', awake: [6, 20.5], gait: 'plod', speed: 13, able: 'dig', rain: 'love',
    foods: ['berry', 'nutcap', 'fig'], egg: { warm: .55, level: 'ground', near: 'flowers' }, names: ['Bramble', 'Tuft', 'Moss', 'Barley', 'Clover'],
    arrive: { by: 'egg', start: true }, seek: 'Look under the leaves in the Elderwood', clue: 'Something hides under the leaves in the Forest.', about: 'Slow and broad, with a garden on its back.', tint: '#7fa650',
  },
  wickertail: {
    name: 'Wickertail', habitat: 'forest', level: 'high', awake: [18.5, 6.5], gait: 'scamper', speed: 34, able: 'lantern', rain: 'hide',
    foods: ['glowcap', 'berry', 'pinenut'], egg: { warm: .42, level: 'high', near: null }, names: ['Wisp', 'Tallow', 'Fennel', 'Ember', 'Quill'],
    arrive: { by: 'wild', hours: [18.5, 6.5], open: 1 }, seek: 'Look for a small lantern in the Elderwood, after dark', clue: 'A small lantern moves in the Forest after dark, once some mist has lifted.', about: 'A slender climber. A seed glows at the end of its tail.', tint: '#d58a4a',
  },
  shellop: {
    name: 'Shellop', habitat: 'coastal', level: 'ground', awake: [6, 21], gait: 'flop', speed: 15, able: 'dive', rain: 'love',
    foods: ['kelp', 'clam', 'berry'], egg: { warm: .42, level: 'ground', near: 'water' }, names: ['Pebble', 'Dollop', 'Moon', 'Bobbin', 'Pearl'],
    arrive: { by: 'wild', hours: [6, 21] }, seek: 'Look for round prints in Pearl Cove, by day', clue: 'By day, round prints cross the Coastal sand.', about: 'A round pup with a spiral shell to hide in.', tint: '#a9b8cc',
  },
  skerrit: {
    name: 'Skerrit', habitat: 'coastal', level: 'high', awake: [5.5, 20], gait: 'glide', speed: 22, able: 'glide', rain: 'hide',
    foods: ['clam', 'fig', 'kelp'], egg: { warm: .5, level: 'high', near: null }, names: ['Pip', 'Gust', 'Biscuit', 'Skye', 'Tern'],
    arrive: { by: 'egg' }, seek: 'An egg waits in the Pearl Cove mist that thins at dusk', clue: 'An egg waits in the Coastal mist that goes out at dusk.', about: 'Half seabird, half cat, wholly sure of itself.', tint: '#e9a65c',
  },
  frostram: {
    name: 'Frostram', habitat: 'alpine', level: 'high', awake: [6, 20], gait: 'leap', speed: 24, able: 'ram', rain: 'love',
    foods: ['frostmoss', 'pinenut', 'nutcap'], egg: { warm: .28, level: 'high', near: null }, names: ['Flint', 'Juniper', 'Nim', 'Burr', 'Snow'],
    arrive: { by: 'egg' }, seek: 'An egg waits in the first mist of Starfall Heights', clue: 'An egg lies in the first Alpine mist.', about: 'A woolly kid with horns of clear ice.', tint: '#cfe2f2',
  },
  glimmole: {
    name: 'Glimmole', habitat: 'alpine', level: 'deep', awake: [18, 7], gait: 'burrow', speed: 17, able: 'tunnel', rain: 'hide',
    foods: ['glowcap', 'frostmoss', 'emberseed'], egg: { warm: .45, level: 'deep', near: null }, names: ['Opal', 'Thimble', 'Dot', 'Velvet', 'Umber'],
    arrive: { by: 'wild', hours: [18, 7], wakes: ['night', 3] }, seek: 'Wake 3 night flowers in Starfall Heights and wait', clue: 'Wake three night flowers in the Alpine dark and wait.', about: 'A velvet mole. Its star of a nose lights the way.', tint: '#7d6bb0',
  },
  emberlope: {
    name: 'Emberlope', habitat: 'mesa', level: 'ground', awake: [16.5, 8.5], gait: 'hop', speed: 36, able: 'warm', rain: 'hide',
    foods: ['emberseed', 'fig', 'berry'], egg: { warm: .72, level: 'ground', near: null }, names: ['Cinder', 'Saffron', 'Dash', 'Rusk', 'Marigold'],
    arrive: { by: 'wild', hours: [16.5, 8.5] }, seek: 'Look for long ears in Emberstone Canyon, at dusk', clue: 'It crosses the Mesa from dusk until early morning.', about: 'A long-eared hare. Its small antlers never cool.', tint: '#d9763f',
  },
  sailskink: {
    name: 'Sailskink', habitat: 'mesa', level: 'high', awake: [7, 19], gait: 'dash', speed: 30, able: 'flash', rain: 'hide',
    foods: ['fig', 'emberseed', 'clam'], egg: { warm: .78, level: 'high', near: null }, names: ['Sol', 'Paprika', 'Vane', 'Copper', 'Tansy'],
    arrive: { by: 'egg', ruin: true }, seek: 'Restore the Rain Totem. An egg lies there.', clue: 'The Mesa ruin guards it. Wake the ruin.', about: 'It basks all morning and wears the sunset on its back.', tint: '#e0a04a',
  },
};

// A trait changes what a creature does. Numbers multiply the usual weights in creatures.js.
const TRAITS = {
  bold:    { name: 'Bold', about: 'goes further than the rest, and always first', far: 3, wander: 1.5, speed: 1.15, pause: .7 },
  shy:     { name: 'Shy', about: 'keeps away from the others until it knows you well', far: .7, greet: .1, wander: 1, speed: 1, pause: 1.1, shy: true },
  sleepy:  { name: 'Sleepy', about: 'naps at any hour, anywhere soft', nap: 7, wander: .6, speed: .8, pause: 1.7 },
  curious: { name: 'Curious', about: 'sniffs everything and points out what is hidden', sniff: 2.6, look: 4, speed: 1, pause: .9 },
  playful: { name: 'Playful', about: 'hops, spins and chases its friends', greet: 2.4, play: 5, speed: 1.2, pause: .6 },
  gentle:  { name: 'Gentle', about: 'sits with whoever is alone', greet: 3.4, wander: .7, sit: 3, speed: .9, pause: 1.3 },
};

const FOODS = {
  berry:     { name: 'Dewberry', from: 'forest', c: '#c2477a' },
  nutcap:    { name: 'Nutcap', from: 'forest', c: '#a8713f' },
  kelp:      { name: 'Sweet kelp', from: 'coastal', c: '#3f9a6c' },
  clam:      { name: 'Clam', from: 'coastal', c: '#f0b9a8' },
  frostmoss: { name: 'Frost moss', from: 'alpine', c: '#9fd8e6' },
  pinenut:   { name: 'Pine nut', from: 'alpine', c: '#8c5a3c' },
  fig:       { name: 'Cactus fig', from: 'mesa', c: '#d6486a' },
  emberseed: { name: 'Ember seed', from: 'mesa', c: '#ff9440' },
  glowcap:   { name: 'Glowcap', from: 'deep', c: '#5fe0d0' }, // grows in the depths, and after dark
};

// What a trusted friend can do. mark: what you see on the land. ask: the button. doing: while it works.
const ABLE = {
  dig:     { name: 'digs up buried things', mark: 'Turned earth', look: 'Something is buried here. A strong snout could dig it up.', ask: 'dig here', doing: 'is digging' },
  lantern: { name: 'lights dark hollows', mark: 'A dark hollow', look: 'Too dark to see inside. It needs a small, steady light.', ask: 'light the way', doing: 'is lighting the way' },
  dive:    { name: 'dives for sunken things', mark: 'Bubbles', look: 'Something lies under the water. A good diver could reach it.', ask: 'dive', doing: 'is diving' },
  glide:   { name: 'glides to ledges out of reach', mark: 'A glint out of reach', look: 'It shines on a ledge with no way up. Wings would do it.', ask: 'fly up', doing: 'is gliding over' },
  ram:     { name: 'breaks ice', mark: 'A block of ice', look: 'Something is frozen inside. A good knock would crack it.', ask: 'crack the ice', doing: 'is taking a run at it' },
  tunnel:  { name: 'tunnels through rubble', mark: 'Fallen rubble', look: 'There is air behind these stones. Someone small could dig through.', ask: 'tunnel through', doing: 'is tunnelling' },
  warm:    { name: 'warms cold things awake', mark: 'A cold brazier', look: 'The coals are cold. A warm friend could wake them.', ask: 'warm it', doing: 'is warming it' },
  flash:   { name: 'catches the sun and throws it', mark: 'A sun disc', look: 'A polished disc, waiting for a bright beam. It works by day.', ask: 'catch the sun', doing: 'is catching the sun', day: true },
};

// Names for when a kind has used up its own.
const MORE_NAMES = ['Acorn', 'Bean', 'Button', 'Clem', 'Dew', 'Fig', 'Fern', 'Hazel', 'Ivy', 'Jam', 'Kit', 'Lark', 'Maple', 'Minnow', 'Mochi', 'Nettle', 'Olive', 'Peach', 'Pumpkin', 'Rowan', 'Sage', 'Sesame', 'Sorrel', 'Teasel', 'Thistle', 'Toast', 'Truffle', 'Willow', 'Yarrow', 'Zinnia'];
