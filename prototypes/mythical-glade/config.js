// Every value worth tuning lives here. Distances are in art pixels, times in seconds or hours.
const CONFIG = {
  artHeight: 420,        // how many art pixels fit the screen's height, roughly
  maxAspect: 1.05,       // widest view on tablets and computers (width / height)
  worldWidth: 560,       // length of a habitat; a phone shows about a third at once
  worldHeight: 560,
  horizon: 250,
  fps: 30,
  drag: { friction: 0.93, edgeSpring: 0.18 },
  parallax: { far: 0.22, mid: 0.5, height: 0.35 }, // height: how far the view behind moves when you look up or down
  mistSeconds: 0.9,      // the drift of mist when you change habitat
  windSpeed: 0.9,
  nightLights: 1.0,      // strength of mushrooms, crystals and lanterns after dark
  startHabitat: 'forest',
  highest: -350,         // how far up and down a habitat reaches
  lowest: 840,
  levels: { high: -210, deep: 500 }, // where the High and Deep buttons take you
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

// The first small loop: wake flowers, lift the mist, restore what you find.
Object.assign(CONFIG, {
  flowerRestSeconds: 60,  // how long a flower rests after giving its light (short, for this first version)
  mistCost: 5,            // lights needed to lift a habitat's mist
  ruinCost: 10,           // lights needed to restore a ruin
  mistStartsAt: 402,      // everything right of this is hidden at first
  dayFlowers: { open: [5.8, 7.6], close: [18.2, 19.8] },
  fireflies: 38,
  doubleTapMs: 400,
});
