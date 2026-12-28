// ============================================================================
// deeds: what there is to do besides finding wonders, as data and pure functions
// ============================================================================
// No DOM and no game state, so test/deeds.test.mjs runs this file. activities.js plays it, finds.js models the things.
// The hamlet's five lanterns come first; lighting them wakes the keepers, who mark their lost things on your map.
const NLAMP = 5;
// the keepers' lost things: name, where to look. The first four lie near the start, then one in each region of wonders
const LOST = [
  ['Message in a bottle', 'Downstream of the hamlet'], ['Ship’s bell', 'Below the sunken ship'],
  ['Brass compass', 'By the stone whale tail'], ['Spyglass', 'In the purple grotto'],
  ['Oil lamp', 'Egypt & Africa'], ['Wine jar', 'Greece & Rome'], ['Pocket watch', 'Western Europe'], ['Copper kettle', 'Eastern Europe & the Near East'],
  ['Brass bowl', 'South Asia'], ['Painted teapot', 'East Asia'], ['Diver’s helmet', 'North America'], ['Keepsake chest', 'Mesoamerica & the Pacific'],
];
// animals to photograph: key, name, length in metres (at scale 1), how far off one can be taken, a line for the album.
// In the order of creatures.js's kinds, then the mantas
const ANIMALS = [
  ['whale', 'Humpback whale', 14, 80, 'Only the males sing, and all in one ocean sing the same song.'],
  ['shark', 'Shark', 3, 45, 'Sharks were in the sea before there were trees on land.'],
  ['ray', 'Stingray', 2.8, 40, 'Its eyes are on top and its mouth is underneath, so it never sees what it eats.'],
  ['turtle', 'Sea turtle', 1.8, 35, 'Females swim back to the beach where they hatched to lay their own eggs.'],
  ['seahorse', 'Seahorse', 0.55, 14, 'The father carries the eggs and gives birth.'],
  ['jelly', 'Jellyfish', 1.6, 35, 'It has no brain, no heart and no bones.'],
  ['manta', 'Manta ray', 2, 60, 'Every manta’s belly has its own pattern of spots, like a fingerprint.'],
];
// stars for a photograph: fill = the animal's length as a share of the picture's height, off = how far from the middle
// (0 centre .. 1 edge). 0 is no photograph: too far, or out of the frame
const photoStars = (fill, off) => (!(fill >= 0.05) || !(off <= 0.85) ? 0 : 1 + (fill >= 0.16 ? 1 : 0) + (fill >= 0.1 && off <= 0.3 ? 1 : 0));
// keeping a whale company: seconds within FOLLOW_R metres add up to FOLLOW_T; falling behind loses them slowly
const FOLLOW_R = 50, FOLLOW_T = 60;
const followStep = (t, dist, dt) => Math.min(FOLLOW_T, Math.max(0, t + (dist <= FOLLOW_R ? dt : -dt / 2)));
// saves, cleaned up: anything damaged or unknown is dropped
const okBits = (v, n) => (Number.isInteger(v) && v > 0 ? v & ((1 << n) - 1) : 0);
const okLost = (v) => (Array.isArray(v) ? LOST.map((l) => l[0]).filter((n) => v.includes(n)) : []);
const okAlbum = (v) => {
  const out = {};
  for (const [k] of ANIMALS) {
    const p = v && typeof v === 'object' ? v[k] : null;
    if (p && [1, 2, 3].includes(p.s)) out[k] = { s: p.s, img: typeof p.img === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.img) ? p.img : '' };
  }
  return out;
};
const countBits = (b) => { let n = 0; for (; b; b &= b - 1) n++; return n; };
