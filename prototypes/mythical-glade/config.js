// Every value worth tuning lives here. Distances are in art pixels, times in seconds or hours.
const CONFIG = {
  artHeight: 420,        // how many art pixels fit the screen's height, roughly
  maxAspect: 1.05,       // widest view on tablets and computers (width / height)
  worldWidth: 720,       // length of a habitat; a phone shows about a quarter at once
  worldHeight: 560,
  horizon: 250,
  fps: 30,
  drag: { friction: 0.93, edgeSpring: 0.18 },
  parallax: { far: 0.22, mid: 0.5, height: 0.35 }, // height: how far the view behind moves when you look up or down
  mistSeconds: 0.9,      // the drift of mist when you change habitat
  windSpeed: 0.9,
  nightLights: 1.0,      // strength of mushrooms, crystals and lanterns after dark
  startHabitat: 'forest',
  endlessLight: true,    // while we test: flower light never runs out. The clock panel can turn it off. Set to false for release.
  openWorld: true,       // while we test: no mist, and one grown friend of every kind. The clock panel can turn it off. Set to false for release.
  quietMs: 5,            // how long one small piece of painting may take in a quiet moment
  buildMs: 16,           // the same while the other habitats are built, just after the start
  buildGap: 4,           // and the pause between two such pieces
  firstPaint: 0.25,      // seconds before the first creature is painted, so that the land is there at once
  homeY: 385,            // the height a visit starts at, when the habitat names no start of its own
  highest: -350,         // how far up and down a habitat reaches
  lowest: 840,
  wisps: 3,              // little lights that wander the paths between levels
  wispSpeed: 15,
};

// Light through the day: [hour, sky top, sky middle, sky at the horizon, light on the land, haze, haze strength]
const DAY = [
  [0,    '#0b1033', '#1b2458', '#33457f', '#5b72bc', '#5b74c4', .30],
  [4.6,  '#141a48', '#33346f', '#6a5590', '#5c66ac', '#8a7fc0', .34],
  [6,    '#3b4a8c', '#a5709f', '#f7a98c', '#c39bb8', '#f0b3b0', .32],
  [7.5,  '#5b93cf', '#a9cfe0', '#ffe0b0', '#f4dcc4', '#ffe3c4', .34],
  [11,   '#3f8fd8', '#86c5ec', '#d6f0ee', '#ffffff', '#cfeaf2', .26],
  [15.5, '#4590d2', '#93c8e6', '#eeeed2', '#fff8e6', '#e4ecdc', .26],
  [18,   '#5268b0', '#e59a86', '#ffcf7d', '#ffcb9c', '#ffbf8c', .42],
  [19.3, '#36356f', '#99558c', '#f58a72', '#b382a8', '#d98a9c', .42],
  [20.6, '#151c4c', '#33377a', '#6d5596', '#5f68b0', '#7a72b8', .32],
  [24,   '#0b1033', '#1b2458', '#33457f', '#5b72bc', '#5b74c4', .30],
];

// How it looks. 'pixel' or 'watercolour'; glade.style(name) switches while playing. res: painted pixels per art pixel.
Object.assign(CONFIG, {
  style: 'pixel',
  watercolour: { res: 2 },
});

// The first small loop: wake flowers, lift the mist, restore what you find.
Object.assign(CONFIG, {
  flowerRestSeconds: 60,  // how long a flower rests after giving its light (short, for this first version)
  mistVeil: [0.52, 0.36], // how thick the two sheets of mist are: thin enough to guess at the land behind
  mistCost: 5,            // lights needed where a mist asks for light
  ruinCost: 10,           // lights needed to restore a ruin
  mistWidest: 520,        // a mist wider than this is split in two
  mistStartsAt: 402,      // only used when a habitat brings no regions of its own
  dayFlowers: { open: [5.8, 7.6], close: [18.2, 19.8] },
  fireflies: 38,
  doubleTapMs: 400,
});

// Touch. Reach is in screen pixels, so it feels the same on every phone.
Object.assign(CONFIG, {
  touch: { reach: 26, slop: 8, holdMs: 170, edge: 34, edgeSpeed: 3.2 }, // hold a creature this long to lift it; near the edge the view follows
});

// Creatures. Seconds unless it says minutes. This version runs fast so that it can be tried in one sitting.
Object.assign(CONFIG, {
  bond: {
    levels: [0, 6, 16, 34, 60],                       // points for: new here, friend, trusted, dear, kindred
    names: ['New here', 'Friend', 'Trusted', 'Dear', 'Kindred'],
    helpAt: 2, giftsAt: 3, soloAt: 4,                 // helps you, brings gifts, finds things alone
    greet: 1, food: 1, likes: 2, loves: 5, notice: 3, errand: 2, home: 1,
    greetEvery: 45, hungryAfter: 40,
  },
  creature: {
    pause: [1.4, 4.5], sniff: 3.6, greet: 2.6, eat: 2.8, happy: 1.5, nap: [16, 34], stir: [14, 26], sleepBout: [50, 90],
    smell: 260,             // how far off dropped food is noticed, along the path
    shyDistance: 70, momentEvery: [16, 34], momentLasts: 11, firstMoment: 7,
    errandSeconds: 3.2, goalMoment: 6, // goalMoment: at most this long to the next telling bubble while the goal asks for one
    leadSpeed: 2.6,         // times its usual pace, when it walks to a mist you asked it to
    flowerReach: 46, awayCaredFor: .5,
  },
  stand: {
    heavyTilt: .15, heavyHop: .35, // a broad, slow body leans less (about 9 degrees) and barely leaves the ground when it is glad
    tilt: .5,               // most a body leans with a slope, in radians (about 29 degrees)
    level: [.95, 1.35],     // ways steeper than this lead up a broad face, not over a slope: between these the lean fades
    faded: .3,              // to this share of itself
    ease: 9,                // how quickly it leans, per second
    reach: 7,               // how far before and behind the feet the ground is felt
    slopeHop: .45,          // hops are this much lower on steep ground
    hang: .5,               // on a climb link, steeper than this counts as climbing
  },
  dig: { from: 80, start: 1.4, most: 2.2, regain: .3 }, // a burrower on a way longer than from goes under once it was seen for a while; regain: seconds under earned per second in sight
  wish: { minutes: 3, lasts: 60, bond: 6, light: 2 },            // now and then one friend wishes for something
  wild: { trust: 2, lookEvery: 6, firstBite: 12 },    // meals before a wild creature stays; seconds that friends leave food on the ground to a visitor
  egg: {
    minutes: 1.5,           // comfortable minutes until it is ready
    band: .13,              // how near the wanted warmth counts as right
    drift: .012,            // how fast an egg takes on the warmth of its place, per second
    touch: .09,             // what one rub or one breath changes
    likedPlace: 1.6,        // speed when it lies where it likes to lie
    poor: .25,              // speed when it is not comfortable: slow, never zero
    taps: 3,
    barScale: 1.45,         // how wide the warmth bar spreads a change
    found: .26,             // how far from comfortable an egg is when you find it
  },
  warmth: { habitat: { forest: .5, coastal: .5, alpine: .34, mesa: .62 }, high: -.12, deep: -.04, day: .1, night: -.1, water: -.1, flowers: .05, ember: .2, hearth: .2 },
});

// Moving a creature by hand, and how its walk starts, ends and turns.
Object.assign(CONFIG, {
  put: { minutes: 6, near: 46, high: 0.5, hintAfter: 25 }, // it stays this near where you set it down, for so long; high: where a friend in your hand hangs in the view, as a share of its height; hintAfter: seconds before the one hint about it
  walk: { easeIn: 0.45, slowFrom: 9, slowest: 0.3, turn: 0.26, thin: 0.35, sideways: 0.02 }, // seconds to full pace; it slows down over this many pixels, to this share of its pace; seconds to turn round, and how thin it gets half way; sideways: on a way steeper than this it keeps looking where it looked
  testRoom: { sizes: [1, 1.5, 2, 3, 4], size: 1, slow: 0.25, rest: 0.9, budget: 14 }, // sizes on the screen for one art pixel; slow: speed of slow; rest: seconds between two goes of what plays once; budget: milliseconds of painting per picture
  apart: { egg: 24, beast: 30, above: 16, level: 2.5, sure: 350 }, // an egg or a friend set down keeps this far from the others, side by side or one above the other; level: how much rather it stays at the same height; sure: milliseconds before the naming card takes a tap
  // how far a burrow keeps from ruins, landmarks, events and the start; from a door and its stepping stones; view: half of what a phone shows between its buttons, so that no burrow is in sight when a door is in the middle; from flowers; from other finds, clues and nests, sideways and up and down.
  // half, tall: the size of its picture; ground: this much solid earth under it; edge: a little air around its picture
  burrow: { clear: 64, door: 80, view: [114, 138], flower: 26, find: [36, 28], steepest: 0.45, every: 4, half: 16, tall: 24, ground: 26, edge: 0 },
});

// Calling eggs at the Well of Lights, and the beds creatures sleep in.
Object.assign(CONFIG, {
  summon: {
    cost: 8,                // flower light for one egg
    most: 14,               // how many may live in one habitat, eggs too, before the well sends no more there
    newKind: 4,             // a kind you have none of comes this many times as often as one you have
    seconds: 4.4,           // the light pours, the water turns, the egg rises
    eggSize: 2,             // how large the egg is shown there
    quickSeconds: 25,       // while we test (CONFIG.openWorld): any egg is ready this soon, wherever it lies
    glow: { forest: '#a4e07a', coastal: '#62d6ee', alpine: '#c3c0ff', mesa: '#ffa552' },
  },
  bed: { nap: 420, night: 1400, step: 15, reach: 60, back: 40 }, // how far a creature walks to its bed for a nap and for the night; its pace on the last bit, off the path; a bed further from every path than reach is not used; back: seconds it sleeps on after you put it back
});

// Exploring.
Object.assign(CONFIG, {
  forage: { most: 4, minutes: 1.2 },
  traces: { most: 2, minutes: 2.5 },
  relicPieces: 3,
  leadDistance: 90,         // how close to a mist you must set a friend down for it to lead the way
  totem: { reach: 95, flowerRest: .4 },
  growUp: { fast: false, awayMinutes: 20 }, // growing up waits for a second visit: this long away counts as one. fast: no waiting (the clock panel can switch it)
  quiet: 15,                // seconds without weather or visitor messages around a ruin, an event or a door
  reveal: { at: .5, near: 60, low: 64 }, // the share of a mist that is gone when the view goes to a find; near: how close a friend must be to it to stay put; low: no find lies this near the lower end of the land
  pair: { within: 70, reach: 62, eggSpeed: 1.5, extraLight: 1, gather: 1.6 }, // two stones this near each other do a third thing; gather: how much friends like to sit by its fire
  change: { delay: 5.5, delayLoaded: 2.5, fade: 2.6, stay: 6 },   // a new place after a ruin: seconds before the view goes there, to fade in, and that a friend stays to look
  land: {                   // moments that happen once and change the land; what earns them is in events-land.js
    firstMinutes: 4, gapMinutes: 4,   // none before this much play, and this long between two
    calmSeconds: 6, lead: 3.2,        // the view has rested this long first; seconds between the words and the moment
    lasts: { star: 5, storm: 8, whale: 10, migration: 8, quake: 5, sprout: 4 },
    lands: { star: .5, storm: .5, whale: .55, migration: .6, quake: .5, sprout: .25 }, // the share of it after which the land changes
    dark: .54, flash: .22, shake: 1.6, // how dark a storm gets, how bright its one flash, how far the view trembles in a quake
    shade: .34, shadeSteps: 4,        // new ground shadows
  },
  mystery: { hush: 1.6, pause: .8, twinkle: 5 }, // seconds: from the last card to a friend looking up, from the secret place to its card, between twinkles
  event: { every: 6, lasts: 1.6, chance: .75 },       // minutes: rain, falling stars, a bloom
  away: { from: 10, most: 720, giftEvery: 45, gifts: 3, workLight: 4, aside: 26 }, // minutes
  startBag: { berry: 2 },
});
