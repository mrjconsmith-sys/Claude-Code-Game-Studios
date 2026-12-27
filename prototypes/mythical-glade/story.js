// What the mist hides and how each mist lifts. Regions of a habitat take these entries in play order;
// the region that holds the ruin always takes the first one, so nothing can lock itself in.
/* lift.by: 'light' pay flower light | 'lead' set a friend down at its edge | 'bloom' wake flowers (when: day, night or any)
            'hour' come at the right time | 'help' a trusted friend uses its gift | 'ruin' restore the ruin
   holds:   egg:<species> relic note seed:<flower> burrow */
const STORY = {
  forest: {
    mists: [
      { lift: { by: 'light' }, holds: ['relic', 'note', 'seed:moonpetal'] },
      { lift: { by: 'lead' }, holds: ['relic', 'burrow'] },
      { lift: { by: 'help', able: 'lantern' }, holds: ['egg:wickertail', 'note'] },
      { lift: { by: 'hour', from: 5, to: 9, word: 'early morning' }, holds: ['relic', 'seed:sunbell'] },
      { lift: { by: 'ruin' }, holds: ['egg:mossback', 'note'] },
    ],
    names: ['The near trail', 'The gate path', 'The leaning wood', 'The blind hollow', 'The dawn canopy', 'The lantern rows'],
    notes: ['"It comes down the bark after dark, tail first. I left a glowcap out and it stayed for the crumbs."', '"An egg turns toward the place it wants. Watch which way it leans."', '"The Mossbacks were here before the trees. Ask one to dig and it will remember something."'],
    foods: ['berry', 'nutcap'], ables: ['dig', 'lantern'],
    totem: { name: 'Bloom post', effect: 'Flowers near it rest for less than half the time.', does: 'bloom', c: '#ffd87a' },
  },
  coastal: {
    mists: [
      { lift: { by: 'light' }, holds: ['relic', 'note'] },
      { lift: { by: 'hour', from: 17, to: 21.5, word: 'dusk' }, holds: ['egg:skerrit', 'burrow'] },
      { lift: { by: 'help', able: 'dive' }, holds: ['relic', 'seed:tidestar'] },
      { lift: { by: 'bloom', n: 4, when: 'night' }, holds: ['relic', 'note'] },
      { lift: { by: 'lead' }, holds: ['egg:shellop', 'seed:seapink'] },
    ],
    names: ['The landing', 'The bell shallows', 'The evening ledges', 'The drowned steps', 'The glowing pools', 'The far strand'],
    notes: ['"Sit still. The round one comes back if you put the food down and take your hand away."', '"A Skerrit egg wants wind and height. Mine hatched the hour I carried it up."', '"They all have one flower they love best. Plant it where they sleep."'],
    foods: ['kelp', 'clam'], ables: ['dive', 'glide'],
    totem: { name: 'Shell bowl', effect: 'Food grows near it, and creatures like to gather there.', does: 'food', c: '#8ff0dc' },
  },
  alpine: {
    mists: [
      { lift: { by: 'light' }, holds: ['egg:frostram', 'note'] },
      { lift: { by: 'bloom', n: 3, when: 'night' }, holds: ['relic', 'seed:frostlily'] },
      { lift: { by: 'help', able: 'ram' }, holds: ['relic', 'burrow'] },
      { lift: { by: 'ruin' }, holds: ['note', 'seed:snowcup'] },
      { lift: { by: 'help', able: 'tunnel' }, holds: ['relic', 'egg:glimmole'] },
    ],
    names: ['The snow camp', 'The humming slope', 'The violet shelf', 'The locked fall', 'The aurora field', 'The old burrows'],
    notes: ['"Do not warm a Frostram egg by the fire. It wants the cold it was laid in."', '"When three night flowers were awake, the snow moved, and a star came up out of it."', '"The stone hums a little louder for every friend that sleeps near it."'],
    foods: ['frostmoss', 'pinenut'], ables: ['ram', 'tunnel'],
    totem: { name: 'Hush stone', effect: 'Creatures near it feel at ease. Kindness counts double there.', does: 'calm', c: '#a9c8ff' },
  },
  mesa: {
    mists: [
      { lift: { by: 'light' }, holds: ['relic', 'note'] },
      { lift: { by: 'help', able: 'warm' }, holds: ['relic', 'burrow'] },
      { lift: { by: 'ruin' }, holds: ['seed:emberpoppy', 'note'] },
      { lift: { by: 'hour', from: 11, to: 15.5, word: 'midday' }, holds: ['relic', 'seed:dusklamp'] },
      { lift: { by: 'help', able: 'flash' }, holds: ['egg:emberlope', 'note'] },
    ],
    names: ['The pond bank', 'The totem ground', 'The cold kiln', 'The rain terrace', 'The noon wall', 'The mirror gate'],
    notes: ['"Long ears at dusk. It smells the ember seeds before it sees you."', '"The rain washed the sand from an egg. It was hot to the touch, and glad of it."', '"Hold the disc to the noon sun and the whole wall answers."'],
    foods: ['fig', 'emberseed'], ables: ['warm', 'flash'],
    totem: { name: 'Hearth stone', effect: 'Warms the ground around it. Good for eggs that like heat.', does: 'warm', c: '#ff9e5e' },
  },
};
// Two stones close together, by what each does (in the order of the alphabet). Told only once the player has found it.
const PAIRS = {
  'bloom+calm': { name: 'The endless hour', says: 'Between these two stones, every flower stays open, day and night.', c: '#d9c2ff' },
  'food+warm': { name: 'The supper fire', says: 'A small fire wakes between the stones. Friends come to sit by it.', c: '#ffb066' },
  'calm+warm': { name: 'The warm mist', says: 'Warm mist rises between the stones. Eggs grow faster here.', c: '#ffc9ba' },
  'bloom+food': { name: 'The butterfly ring', says: 'Butterflies found this spot. Flowers here give more light.', c: '#ffe08a' },
};
// What you can make out through a mist, by what it holds.
const TEASE = {
  egg: 'Something round and warm is pulsing in there.', relic: 'A carved edge catches the light.', note: 'Paper flutters somewhere inside.',
  seed: 'It smells of flowers.', burrow: 'A draught comes from far away.', ruin: 'A tall shape glimmers behind it.',
};
