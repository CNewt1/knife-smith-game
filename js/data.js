export const STEELS = [
  { id: '1084', name: '1084 carbon', kind: 'mono', cost: 18, hard: 60, tough: 70, edge: 50, crack: 0.5, temp: [800, 840], tint: [150, 150, 152], prestige: 1, price: 0, rep: 0, note: 'Forgiving and cheap. Great for learning.' },
  { id: '1095', name: '1095 high carbon', kind: 'mono', cost: 26, hard: 65, tough: 55, edge: 62, crack: 0.8, temp: [790, 820], tint: [140, 142, 146], prestige: 1.1, price: 150, rep: 3, note: 'Holds an edge longer, cracks easier in water.' },
  { id: '52100', name: '52100 bearing steel', kind: 'mono', cost: 40, hard: 68, tough: 60, edge: 75, crack: 0.75, temp: [820, 850], tint: [132, 136, 142], prestige: 1.3, price: 450, rep: 10, note: 'Very fine grain. Narrow heat window.' },
  { id: 'aeb', name: 'AEB-L stainless', kind: 'mono', cost: 46, hard: 62, tough: 78, edge: 60, crack: 0.35, temp: [1040, 1080], tint: [178, 182, 186], prestige: 1.35, price: 600, rep: 14, note: 'Stainless, tough, needs a hot forge.', hot: true },
  { id: 'magna', name: 'Powder super steel', kind: 'mono', cost: 95, hard: 66, tough: 72, edge: 92, crack: 0.45, temp: [1060, 1100], tint: [160, 166, 172], prestige: 1.8, price: 1800, rep: 30, note: 'Elite edge retention. Collectors pay well.', hot: true },
  { id: 'd1', name: '1084 + 15N20 Damascus', kind: 'dam', cost: 45, hard: 61, tough: 72, edge: 54, crack: 0.55, temp: [800, 840], tint: [140, 140, 142], prestige: 1.5, price: 0, rep: 0, note: 'Classic contrast. The starter pattern steel.' },
  { id: 'd2', name: '1095 + 15N20 Damascus', kind: 'dam', cost: 60, hard: 64, tough: 62, edge: 64, crack: 0.75, temp: [790, 820], tint: [136, 136, 140], prestige: 1.7, price: 400, rep: 8, note: 'Darker darks, sharper contrast.' },
  { id: 'd3', name: 'Nickel + 52100 Damascus', kind: 'dam', cost: 90, hard: 67, tough: 66, edge: 74, crack: 0.7, temp: [820, 850], tint: [150, 150, 154], prestige: 2.1, price: 1200, rep: 20, note: 'Bright pure nickel lines. High-end.' },
  { id: 'd4', name: 'Meteorite Damascus', kind: 'dam', cost: 240, hard: 62, tough: 68, edge: 60, crack: 0.6, temp: [800, 840], tint: [128, 126, 124], prestige: 3.2, price: 3500, rep: 40, note: 'Iron from space. Collectors go wild.' },
];

export const PATTERNS = [
  { id: 'random', name: 'Random', beauty: 50, price: 0, rep: 0, note: 'Fold and forge. Organic flowing lines.' },
  { id: 'ladder', name: 'Ladder', beauty: 66, price: 120, rep: 4, note: 'Press grooves where you choose. Rungs across the blade.' },
  { id: 'raindrop', name: 'Raindrop', beauty: 70, price: 200, rep: 6, note: 'Drill spots of your choosing into rings.' },
  { id: 'twist', name: 'Twist', beauty: 74, price: 350, rep: 10, note: 'Twist the bar. Star and feather shapes.' },
  { id: 'mosaic', name: 'Mosaic', beauty: 88, price: 900, rep: 18, note: 'Cut tiles, flip the ones you like, then wave die.', needsPress: true },
];

export const GRINDS = [
  { id: 'flat', name: 'Flat', sharp: 0.9, tough: 0.9, beauty: 0, note: 'Balanced all-rounder.' },
  { id: 'hollow', name: 'Hollow', sharp: 1.0, tough: 0.75, beauty: 3, note: 'Very keen, thinner behind the edge.' },
  { id: 'convex', name: 'Convex', sharp: 0.78, tough: 1.1, beauty: 2, note: 'Robust. Great for choppers.' },
  { id: 'scandi', name: 'Scandi', sharp: 0.95, tough: 0.95, beauty: 2, note: 'Single wide bevel. Woodworking favourite.' },
  { id: 'chisel', name: 'Chisel', sharp: 0.97, tough: 0.85, beauty: 0, note: 'One side only. Very sharp, odd to steer.' },
];

export const FINISHES = [
  { id: 'etched', name: 'Etched', beauty: 6, price: 0, note: 'Acid bath brings out the layers.' },
  { id: 'satin', name: 'Satin', beauty: 4, price: 0, note: 'Fine brushed lines along the blade.' },
  { id: 'mirror', name: 'Mirror', beauty: 10, price: 150, rep: 5, note: 'Polished to a reflection. Hides patterns.' },
  { id: 'stonewash', name: 'Stonewash', beauty: 3, price: 80, rep: 2, note: 'Tumbled. Hides scratches, rugged look.' },
  { id: 'black', name: 'Forge black', beauty: 5, price: 0, note: 'Keeps the forge scale on the spine.' },
];

export const GUARD_STYLES = [
  { id: 'none', name: 'None' },
  { id: 'straight', name: 'Straight bar' },
  { id: 'scurve', name: 'S-curve' },
  { id: 'finger', name: 'Finger guard' },
  { id: 'bolster', name: 'Bolster' },
];

export const METALS = [
  { id: 'steel', name: 'Steel', col: [150, 154, 160], cost: 4, beauty: 2, price: 0 },
  { id: 'brass', name: 'Brass', col: [214, 170, 72], cost: 8, beauty: 6, price: 0 },
  { id: 'copper', name: 'Copper', col: [196, 108, 64], cost: 10, beauty: 7, price: 90, rep: 2 },
  { id: 'bronze', name: 'Silicon bronze', col: [170, 120, 66], cost: 14, beauty: 8, price: 180, rep: 5 },
  { id: 'damsteel', name: 'Damascus', col: [120, 122, 126], cost: 30, beauty: 12, price: 500, rep: 12, pattern: true },
  { id: 'silver', name: 'Sterling silver', col: [220, 224, 230], cost: 60, beauty: 15, price: 1200, rep: 22 },
];

export const HANDLE_SHAPES = [
  { id: 'straight', name: 'Straight' },
  { id: 'coke', name: 'Coke bottle' },
  { id: 'hook', name: 'Hook pommel' },
  { id: 'wa', name: 'Octagon wa' },
  { id: 'coffin', name: 'Coffin' },
];

export const HANDLES = [
  { id: 'walnut', name: 'Walnut', base: [92, 60, 38], vein: [60, 38, 22], kind: 'wood', cost: 8, beauty: 5, weight: 0.7, grip: 0.7, price: 0 },
  { id: 'micarta', name: 'Canvas micarta', base: [70, 72, 58], vein: [52, 54, 44], kind: 'flat', cost: 10, beauty: 3, weight: 0.9, grip: 0.95, price: 0 },
  { id: 'maple', name: 'Curly maple', base: [196, 150, 96], vein: [150, 100, 58], kind: 'curl', cost: 14, beauty: 7, weight: 0.65, grip: 0.7, price: 60, rep: 1 },
  { id: 'cord', name: 'Paracord wrap', base: [40, 52, 40], vein: [26, 34, 26], kind: 'wrap', cost: 5, beauty: 2, weight: 0.4, grip: 1, price: 30 },
  { id: 'ebony', name: 'Ebony', base: [36, 28, 24], vein: [20, 16, 14], kind: 'wood', cost: 22, beauty: 9, weight: 1.1, grip: 0.65, price: 160, rep: 4 },
  { id: 'bone', name: 'Stag bone', base: [214, 200, 170], vein: [150, 130, 100], kind: 'bone', cost: 26, beauty: 9, weight: 0.9, grip: 0.8, price: 220, rep: 6 },
  { id: 'turq', name: 'Turquoise resin', base: [42, 160, 160], vein: [130, 80, 50], kind: 'burl', cost: 34, beauty: 12, weight: 0.8, grip: 0.75, price: 380, rep: 9 },
  { id: 'burl', name: 'Amboyna burl', base: [168, 76, 44], vein: [98, 36, 20], kind: 'burl', cost: 48, beauty: 13, weight: 0.8, grip: 0.75, price: 700, rep: 14 },
  { id: 'mammoth', name: 'Mammoth ivory', base: [226, 214, 190], vein: [120, 140, 150], kind: 'bone', cost: 140, beauty: 18, weight: 1, grip: 0.7, price: 2400, rep: 30 },
];

export const TEMPLATES = [
  { id: 'chef', name: 'Chef', L: 21, spine: [2.0, 2.0, 1.95, 1.75, 1.3], edge: [-2.6, -2.6, -2.45, -2.0, -1.0], tip: 0.7, thick: 2.5, grind: 'flat', guard: 'bolster', handle: 'wa', hl: 13 },
  { id: 'bowie', name: 'Bowie', L: 24, spine: [1.6, 1.7, 1.7, 1.3, 0.45], edge: [-2.2, -2.3, -2.35, -2.0, -1.1], tip: 0.15, thick: 6, grind: 'flat', guard: 'straight', handle: 'coke', hl: 12 },
  { id: 'hunter', name: 'Hunter', L: 11, spine: [1.3, 1.4, 1.4, 1.2, 0.75], edge: [-1.4, -1.5, -1.5, -1.3, -0.75], tip: 0.05, thick: 4, grind: 'scandi', guard: 'finger', handle: 'coke', hl: 11 },
  { id: 'cleaver', name: 'Cleaver', L: 19, spine: [4.0, 4.0, 4.0, 4.0, 3.9], edge: [-4.2, -4.2, -4.2, -4.2, -4.0], tip: -1.0, thick: 5, grind: 'convex', guard: 'bolster', handle: 'straight', hl: 12 },
  { id: 'tanto', name: 'Tanto', L: 18, spine: [1.5, 1.5, 1.5, 1.5, 1.45], edge: [-1.5, -1.5, -1.5, -1.5, -1.45], tip: 1.2, thick: 5, grind: 'flat', guard: 'scurve', handle: 'wa', hl: 13 },
  { id: 'dagger', name: 'Dagger', L: 17, spine: [1.4, 1.3, 1.1, 0.8, 0.4], edge: [-1.4, -1.3, -1.1, -0.8, -0.4], tip: 0, thick: 5, grind: 'hollow', guard: 'straight', handle: 'coffin', hl: 12 },
  { id: 'fillet', name: 'Fillet', L: 18, spine: [1.1, 1.0, 0.9, 0.75, 0.5], edge: [-1.0, -0.9, -0.8, -0.6, -0.3], tip: 0.25, thick: 2, grind: 'hollow', guard: 'finger', handle: 'straight', hl: 12 },
  { id: 'blank', name: 'Blank bar', L: 18, spine: [1.6, 1.6, 1.6, 1.6, 1.6], edge: [-1.6, -1.6, -1.6, -1.6, -1.6], tip: 0, thick: 4, grind: 'flat', guard: 'none', handle: 'straight', hl: 12 },
];

export const UPGRADES = [
  { id: 'forge', name: 'Forge', levels: [
    { name: 'Coal forge', price: 0, note: 'Reaches about 1000\u00B0C, temperature drifts.' },
    { name: 'Gas forge', price: 300, note: 'Steadier heat, faster reheats, reaches 1150\u00B0C.' },
    { name: 'Induction forge', price: 1400, note: 'Precise digital control, near-instant reheats.' },
  ] },
  { id: 'press', name: 'Press', levels: [
    { name: 'Hand hammer only', price: 0, note: 'Up to 3 folds. Tight timing.' },
    { name: 'Fly press', price: 400, note: 'Up to 5 folds, wider weld window.' },
    { name: 'Hydraulic press', price: 1600, note: 'Up to 8 folds and mosaic work.' },
  ] },
  { id: 'hammer', name: 'Hammer', levels: [
    { name: '1 kg cross peen', price: 0, note: 'Light blows.' },
    { name: '1.5 kg rounding hammer', price: 180, note: 'More steel moved per strike.' },
    { name: 'Power hammer', price: 1100, note: 'Big moves, cleaner shaping.' },
  ] },
  { id: 'grinder', name: 'Grinder', levels: [
    { name: 'Bench belt sander', price: 0, note: 'Slow, heats the blade quickly.' },
    { name: '2x72 belt grinder', price: 350, note: 'Faster, cooler cutting.' },
    { name: 'Variable speed 2x72', price: 1300, note: 'Fast and gentle on the temper.' },
  ] },
  { id: 'quench', name: 'Quench', levels: [
    { name: 'Bucket of oil', price: 0, note: 'Oil and water quench.' },
    { name: 'Heated quench tank', price: 260, note: 'Warm oil, fewer cracks. Unlocks brine.' },
    { name: 'Parks 50 tank', price: 900, note: 'Fast oil. Water-level hardness, oil safety.' },
  ] },
  { id: 'stones', name: 'Sharpening', levels: [
    { name: 'Combo stone', price: 0, note: 'Gets it sharp enough.' },
    { name: 'Water stone set', price: 220, note: 'Wider angle window, finer edge.' },
    { name: 'Guided system', price: 800, note: 'Rock steady angle, razor edge.' },
  ] },
  { id: 'acid', name: 'Etch tank', levels: [
    { name: 'Vinegar', price: 0, note: 'Slow, low contrast.' },
    { name: 'Ferric chloride', price: 240, note: 'Proper contrast.' },
    { name: 'Ferric + instant coffee', price: 700, note: 'Deep dark etch.' },
  ] },
  { id: 'wall', name: 'Showcase', levels: [
    { name: '3 display slots', price: 0, note: '' },
    { name: '6 display slots', price: 200, note: '' },
    { name: '12 display slots', price: 700, note: '' },
  ] },
];

export const SHOWCASE_SLOTS = [3, 6, 12];

export const CUSTOMERS = [
  {
    id: 'chef', title: 'Head chef', names: ['Marisol', 'Teo', 'Ines', 'Hiro', 'Dana', 'Paolo'],
    lines: ['My line cooks keep stealing my knife. I need one only I will want.', 'Something that glides through onions and looks good on the pass.', 'Thin, sharp, light in the hand. That is all I ask.'],
    want: { len: [17, 27], stats: { slicing: [55, 80], sharpness: [55, 85] }, maxThick: 3.5 },
    likes: ['ebony', 'walnut', 'micarta', 'wa', 'hollow', 'flat', 'mirror', 'random', 'ladder'],
    budget: [140, 320],
  },
  {
    id: 'hunter', title: 'Hunting guide', names: ['Ray', 'Bodil', 'Kurt', 'Aiyana', 'Wes', 'Juno'],
    lines: ['Season opens next week. I need something to dress game, small and stout.', 'A skinner that will not slip when my hands are cold.', 'Short blade, good belly, holds an edge all day.'],
    want: { len: [8, 15], stats: { durability: [50, 75], slicing: [35, 60] } },
    likes: ['bone', 'micarta', 'cord', 'scandi', 'convex', 'finger', 'stonewash', 'satin'],
    budget: [110, 260],
  },
  {
    id: 'camper', title: 'Bushcrafter', names: ['Sam', 'Oksana', 'Tobi', 'Freya', 'Lou', 'Arlo'],
    lines: ['I want to baton firewood and still carve a spoon after.', 'Something that will not break if I abuse it. Because I will.', 'Big enough to chop, small enough to carry.'],
    want: { len: [14, 26], stats: { durability: [60, 85], chopping: [45, 75] }, minThick: 4 },
    likes: ['cord', 'micarta', 'walnut', 'convex', 'scandi', 'black', 'stonewash'],
    budget: [130, 300],
  },
  {
    id: 'collector', title: 'Collector', names: ['Mr. Aldane', 'Ms. Vey', 'Count Orsini', 'Dr. Halvorsen', 'Mme. Bastide'],
    lines: ['Function is not my concern. I want a piece that stops the room.', 'Show me what you can really do. Pattern steel, fine fittings.', 'My cabinet has one empty spot. Make it worthy.'],
    want: { stats: { beauty: [60, 90] }, dam: true },
    likes: ['mosaic', 'twist', 'raindrop', 'turq', 'burl', 'mammoth', 'silver', 'bronze', 'damsteel', 'etched'],
    budget: [400, 1400],
  },
  {
    id: 'butcher', title: 'Butcher', names: ['Gus', 'Rosa', 'Bram', 'Yusuf', 'Nell'],
    lines: ['I go through bone all day. I need weight and a blade that will not chip.', 'Big, heavy, and honest.', 'Something that splits a rib in one go.'],
    want: { len: [15, 26], stats: { chopping: [60, 85], durability: [55, 80] } },
    likes: ['micarta', 'walnut', 'bolster', 'convex', 'satin', 'straight'],
    budget: [140, 340],
  },
  {
    id: 'fisher', title: 'Fishing captain', names: ['Kai', 'Morwenna', 'Sven', 'Lupe', 'Anders'],
    lines: ['Long, thin and flexible. I fillet a hundred fish a day.', 'Salt water eats my knives. Make me one that lasts.', 'Thin as you dare, but do not let it snap.'],
    want: { len: [15, 26], stats: { slicing: [55, 85], piercing: [45, 75] }, maxThick: 3 },
    likes: ['aeb', 'micarta', 'cord', 'bone', 'hollow', 'satin', 'mirror'],
    budget: [130, 300],
  },
  {
    id: 'reenact', title: 'Re-enactor', names: ['Sir Collins', 'Brigid', 'Lord Fenwick', 'Astrid'],
    lines: ['I need a proper fighting knife for the summer fair. Something with presence.', 'A long blade with a real guard. Make it look the part.', 'Pointy end, shiny guard, that is the brief.'],
    want: { len: [20, 32], stats: { piercing: [55, 85], beauty: [40, 70] }, guard: true },
    likes: ['brass', 'bronze', 'straight', 'scurve', 'coffin', 'twist', 'ladder', 'bone', 'ebony'],
    budget: [220, 600],
  },
];

export const STAT_NAMES = {
  sharpness: 'Sharpness',
  durability: 'Durability',
  slicing: 'Slicing',
  chopping: 'Chopping',
  piercing: 'Piercing',
  balance: 'Balance',
  beauty: 'Beauty',
};
