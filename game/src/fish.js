// Tideledger Cove — the cove's inhabitants, spots, light and tackle.
// Every name here is invented for this game; weights and prices are tuned so a
// careful day in the shallows funds the first upgrade, and the Moonpool at
// night is where the ledger gets interesting.

export const PHASES = [
  { id: 'dawn',  label: 'Dawn',  sky: ['#ffd9a0', '#ffb27d', '#7fb8ad'], sun: '#fff3c4', sunY: 0.30, water: ['#3d8b84', '#175f63', '#0b3d47'], dark: 0 },
  { id: 'noon',  label: 'Noon',  sky: ['#bfeaf2', '#8fd4e2', '#5fb3ad'], sun: '#fffbe8', sunY: 0.14, water: ['#37a3a0', '#177a7d', '#0c4a55'], dark: 0 },
  { id: 'dusk',  label: 'Dusk',  sky: ['#f7b267', '#e2703a', '#5d7d8c'], sun: '#ffd9a0', sunY: 0.42, water: ['#2e7d80', '#14555e', '#082f3d'], dark: 0.18 },
  { id: 'night', label: 'Night', sky: ['#1c2f4a', '#274b63', '#2e6b6b'], sun: '#f4f1d8', sunY: 0.18, water: ['#1d5f66', '#0f424e', '#062630'], dark: 0.45 },
];

export const WEATHER = [
  { id: 'calm',   label: 'Calm water',   bite: 1.0,  rare: 1.0 },
  { id: 'breeze', label: 'Soft breeze',  bite: 0.85, rare: 1.15 },
  { id: 'rain',   label: 'Warm rain',    bite: 0.7,  rare: 1.35 },
  { id: 'mist',   label: 'Low mist',     bite: 1.15, rare: 1.2 },
];

// depth: 0 shallows edge .. 1 the far deep. Spots shift which depths a cast
// of a given length reaches, so power choice is a real decision.
export const SPOTS = [
  { id: 'reeds', label: 'Reed Shallows', depthBias: -0.22, blurb: 'Safe water, quick bites, small silver.' },
  { id: 'arch',  label: 'Stone Arch',    depthBias: 0.05,  blurb: 'Shade and current. Honest mid-weight fish.' },
  { id: 'moon',  label: 'Moonpool Deep', depthBias: 0.34,  blurb: 'Cold and dark. Rare, strong, slow to bite.' },
];

export const RARITIES = [
  { id: 'common',    label: 'Common',    color: '#7d9b76' },
  { id: 'uncommon',  label: 'Uncommon',  color: '#2e8b8b' },
  { id: 'rare',      label: 'Rare',      color: '#4a6fd4' },
  { id: 'epic',      label: 'Epic',      color: '#9b4ad4' },
  { id: 'legendary', label: 'Legendary', color: '#e8a33d' },
];

// weight: [minKg, maxKg]; price: coins per kg; strength: fight power 1..10;
// depth: preferred depth 0..1; phases/spots: where it is found (weight x3 there).
export const SPECIES = [
  { id: 'dace',     name: 'Pale Dace',        rarity: 0, weight: [0.08, 0.4],  price: 14,  strength: 1,   depth: 0.12, body: '#c9d6c5', fin: '#8fae94', pattern: 'plain',   phases: ['dawn', 'noon'], spots: ['reeds'], flavor: 'Silver as a dropped coin, and about as heavy.' },
  { id: 'perch',    name: 'Reed Perch',       rarity: 0, weight: [0.2, 0.9],   price: 18,  strength: 2,   depth: 0.25, body: '#a8bf6a', fin: '#e2703a', pattern: 'stripes', phases: ['dawn', 'noon', 'dusk'], spots: ['reeds', 'arch'], flavor: 'Striped like a barber pole, twice as proud.' },
  { id: 'roach',    name: 'Copper Roach',     rarity: 0, weight: [0.15, 0.7],  price: 16,  strength: 1.5, depth: 0.3,  body: '#d9a05b', fin: '#b34a2e', pattern: 'scales',  phases: ['noon', 'dusk'], spots: ['reeds', 'arch'], flavor: 'The cove pays in copper more often than gold.' },
  { id: 'bream',    name: 'Ledger Bream',     rarity: 1, weight: [0.6, 2.2],   price: 26,  strength: 3,   depth: 0.45, body: '#b8a888', fin: '#7d6a45', pattern: 'scales',  phases: ['dusk', 'night'], spots: ['arch'], flavor: 'Flat as a page, and the page is worth reading.' },
  { id: 'pike',     name: 'Arch Pike',        rarity: 1, weight: [0.8, 3.4],   price: 34,  strength: 5,   depth: 0.5,  body: '#5d8a5a', fin: '#2e5d3a', pattern: 'spots',   phases: ['dawn', 'dusk'], spots: ['arch'], flavor: 'It was watching your bobber long before you were.' },
  { id: 'catfish',  name: 'Whisker Catfish',  rarity: 1, weight: [1.2, 4.5],   price: 30,  strength: 4.5, depth: 0.65, body: '#6b7d8c', fin: '#3d4a56', pattern: 'whiskers', phases: ['night', 'dusk'], spots: ['arch', 'moon'], flavor: 'Tastes the whole cove through six long whiskers.' },
  { id: 'trout',    name: 'Ember Trout',      rarity: 2, weight: [0.5, 1.8],   price: 58,  strength: 4,   depth: 0.4,  body: '#e88a5b', fin: '#c24a3a', pattern: 'spots',   phases: ['dawn'], spots: ['arch', 'reeds'], flavor: 'Only at first light, and only for the patient.' },
  { id: 'eel',      name: 'Glass Eel',        rarity: 2, weight: [0.4, 1.6],   price: 44,  strength: 3.5, depth: 0.75, body: '#a8d8d0', fin: '#5fb3ad', pattern: 'long',    phases: ['night'], spots: ['moon'], flavor: 'You can see the hook through it. It does not mind.' },
  { id: 'koi',      name: 'Inkspot Koi',      rarity: 2, weight: [1.0, 3.0],   price: 74,  strength: 3,   depth: 0.35, body: '#f4ead8', fin: '#e2603f', pattern: 'ink',     phases: ['noon', 'dawn'], spots: ['reeds', 'arch'], flavor: 'Someone\'s escaped garden treasure, still signing its work.' },
  { id: 'sturgeon', name: 'Stoneback Sturgeon', rarity: 3, weight: [3.5, 9.0], price: 48,  strength: 7.5, depth: 0.85, body: '#7d8a94', fin: '#4a565e', pattern: 'ridges',  phases: ['dusk', 'night'], spots: ['moon'], flavor: 'Older than the arch. Older than the ledger. Nearly.' },
  { id: 'moonfish', name: 'Moonpool Lanternfish', rarity: 3, weight: [0.9, 2.6], price: 72, strength: 5.5, depth: 0.9, body: '#4a6fd4', fin: '#9fd8e8', pattern: 'glow', phases: ['night'], spots: ['moon'], flavor: 'Carries its own small moon, and resents sharing it.' },
  { id: 'cove-king', name: 'The Cove King',   rarity: 4, weight: [6.0, 14.0],  price: 150, strength: 10,  depth: 0.95, body: '#e8c33d', fin: '#b97c22', pattern: 'crown',   phases: ['night', 'dusk'], spots: ['moon'], flavor: 'Every ledger in the cove has one blank line, waiting.' },
];

export const GEAR = {
  rod: {
    label: 'Rod', tiers: [
      { name: 'Bamboo Rod',     price: 0,   cast: 1.0,  blurb: 'Reach 100%' },
      { name: 'Ashwood Rod',    price: 90,  cast: 1.18, blurb: 'Reach 118% — deeper water' },
      { name: 'Carbon Rod',     price: 240, cast: 1.38, blurb: 'Reach 138% — the far deep' },
      { name: 'Tideglass Rod',  price: 520, cast: 1.6,  blurb: 'Reach 160% — anywhere it swims' },
    ],
  },
  line: {
    label: 'Line', tiers: [
      { name: 'Twine Line',     price: 0,   strain: 1.0,  blurb: 'Strain tolerance 100%' },
      { name: 'Braided Line',   price: 80,  strain: 1.45, blurb: 'Strain tolerance 145%' },
      { name: 'Silksteel Line', price: 220, strain: 2.0,  blurb: 'Strain tolerance 200%' },
      { name: 'Moonthread Line', price: 480, strain: 2.8, blurb: 'Strain tolerance 280%' },
    ],
  },
  lure: {
    label: 'Lure', tiers: [
      { name: 'Bread Crust',    price: 0,   luck: 1.0,  blurb: 'Rare fish odds 100%' },
      { name: 'Copper Spoon',   price: 70,  luck: 1.5,  blurb: 'Rare fish odds 150%' },
      { name: 'Ember Fly',      price: 200, luck: 2.2,  blurb: 'Rare fish odds 220%' },
      { name: 'Lantern Lure',   price: 450, luck: 3.2,  blurb: 'Rare fish odds 320%' },
    ],
  },
};

export const BAIT = { name: 'Glow Bait (x3 casts)', price: 25, luck: 1.8, casts: 3 };

export const GOAL_COINS = 500;
export const CASTS_PER_DAY = 12;

// Weighted species pick for a cast that landed at `depth` (0..1).
// rng: () => 0..1. luck multiplies rare+ weights.
export function pickSpecies(rng, depth, phaseId, spotId, luck) {
  let total = 0;
  const rarityBase = [10, 4.2, 1.1, 0.28, 0.07]; // tuned by simulation: shallows ~9, arch ~35, deep ~90 coins a cast
  const weights = SPECIES.map((s) => {
    const depthFit = Math.max(0.02, 1 - Math.abs(s.depth - depth) * 1.9);
    let w = depthFit * depthFit * rarityBase[s.rarity];
    if (s.phases.includes(phaseId)) w *= 3; else w *= 0.22;
    if (s.spots.includes(spotId)) w *= 2.6; else w *= 0.3;
    if (s.rarity >= 2) w *= luck;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.weight;
  // Skew small: most fish are ordinary, the big ones are stories.
  const t = Math.pow(rng(), 1.6);
  return lo + (hi - lo) * t;
}

export function fishValue(species, kg) {
  return Math.max(1, Math.round(species.price * kg));
}
