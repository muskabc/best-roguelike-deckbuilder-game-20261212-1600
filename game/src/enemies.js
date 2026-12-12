// Paper beasts of the folding mountain. Each one cycles a short list of moves;
// `art` picks an origami silhouette and palette for the renderer, `tier` says
// how high on the mountain it starts showing up.
//
// Move kinds: attack (dmg, hits), defend (block), buff (might / briar),
// debuff (applies a status to the keeper), mixed (attack plus a rider).

export const ENEMIES = {
  ash_mouse: {
    name: 'Ash Mouse', hp: [24, 30], tier: 1, art: { shape: 'mouse', hue: 28 },
    moves: [
      { kind: 'attack', dmg: 5, label: 'Nibble' },
      { kind: 'attack', dmg: 4, hits: 2, label: 'Double Nibble' },
      { kind: 'defend', block: 6, label: 'Curl Up' },
    ],
  },
  cinder_frog: {
    name: 'Cinder Frog', hp: [30, 38], tier: 1, art: { shape: 'frog', hue: 95 },
    moves: [
      { kind: 'attack', dmg: 7, label: 'Tongue Snap' },
      { kind: 'debuff', status: 'dulled', amt: 1, label: 'Ash Croak' },
      { kind: 'attack', dmg: 9, label: 'Belly Flop' },
    ],
  },
  paper_fox: {
    name: 'Paper Fox', hp: [32, 40], tier: 1, art: { shape: 'fox', hue: 18 },
    moves: [
      { kind: 'attack', dmg: 8, label: 'Pounce' },
      { kind: 'buff', might: 2, label: 'Sharpen Folds' },
      { kind: 'attack', dmg: 6, hits: 2, label: 'Twin Bites' },
    ],
  },
  soot_bat: {
    name: 'Soot Bat', hp: [22, 28], tier: 1, art: { shape: 'bat', hue: 262 },
    moves: [
      { kind: 'attack', dmg: 4, hits: 3, label: 'Wing Slaps' },
      { kind: 'debuff', status: 'scorched', amt: 1, label: 'Ember Screech' },
      { kind: 'attack', dmg: 8, label: 'Dive' },
    ],
  },
  kiln_tortoise: {
    name: 'Kiln Tortoise', hp: [48, 56], tier: 2, art: { shape: 'tortoise', hue: 150 },
    moves: [
      { kind: 'defend', block: 12, label: 'Shell Up' },
      { kind: 'attack', dmg: 11, label: 'Head Ram' },
      { kind: 'mixed', dmg: 6, block: 8, label: 'Rolling Slam' },
    ],
  },
  origami_wolf: {
    name: 'Origami Wolf', hp: [44, 54], tier: 2, art: { shape: 'wolf', hue: 215 },
    moves: [
      { kind: 'attack', dmg: 9, label: 'Lunge' },
      { kind: 'attack', dmg: 5, hits: 3, label: 'Maul' },
      { kind: 'buff', might: 3, label: 'Howl' },
    ],
  },
  lantern_moth: {
    name: 'Lantern Moth', hp: [36, 44], tier: 2, art: { shape: 'moth', hue: 45 },
    moves: [
      { kind: 'debuff', status: 'smolder', amt: 3, label: 'Pollen of Sparks' },
      { kind: 'attack', dmg: 9, label: 'Wing Buffet' },
      { kind: 'defend', block: 9, label: 'Fold Wings' },
    ],
  },
  clay_golem: {
    name: 'Clay Golem', hp: [56, 66], tier: 3, art: { shape: 'golem', hue: 8 },
    moves: [
      { kind: 'attack', dmg: 12, label: 'Clay Fist' },
      { kind: 'buff', might: 2, label: 'Fire Itself' },
      { kind: 'attack', dmg: 8, hits: 2, label: 'Double Pound' },
      { kind: 'defend', block: 14, label: 'Harden' },
    ],
  },
  crane_duelist: {
    name: 'Crane Duelist', hp: [43, 51], tier: 3, art: { shape: 'crane', hue: 335 },
    moves: [
      { kind: 'attack', dmg: 7, hits: 2, label: 'Beak Flurry' },
      { kind: 'mixed', dmg: 12, block: 6, label: 'Riposte Fold' },
      { kind: 'debuff', status: 'dulled', amt: 2, label: 'Mocking Bow' },
    ],
  },
  ember_serpent: {
    name: 'Ember Serpent', hp: [50, 59], tier: 3, art: { shape: 'serpent', hue: 0 },
    moves: [
      { kind: 'attack', dmg: 11, label: 'Coil Strike' },
      { kind: 'debuff', status: 'smolder', amt: 4, label: 'Breath of Coals' },
      { kind: 'attack', dmg: 6, hits: 3, label: 'Triple Snap' },
    ],
  },

  // ---- elites: bigger, meaner, carrying relics ----
  grand_fox: {
    name: 'The Grand Fox', hp: [79, 88], tier: 2, elite: true, art: { shape: 'fox', hue: 275 },
    moves: [
      { kind: 'attack', dmg: 13, label: 'Regal Pounce' },
      { kind: 'buff', might: 3, label: 'Nine Tails Rise' },
      { kind: 'attack', dmg: 7, hits: 3, label: 'Tail Storm' },
      { kind: 'debuff', status: 'scorched', amt: 2, label: 'Foxfire' },
    ],
  },
  kiln_warden: {
    name: 'Kiln Warden', hp: [93, 104], tier: 3, elite: true, art: { shape: 'golem', hue: 200 },
    moves: [
      { kind: 'defend', block: 18, label: 'Seal the Door' },
      { kind: 'attack', dmg: 14, label: 'Warden Slam' },
      { kind: 'mixed', dmg: 9, block: 10, label: 'Brace and Strike' },
      { kind: 'buff', might: 2, label: 'Stoke the Kiln' },
    ],
  },
  moth_matriarch: {
    name: 'Moth Matriarch', hp: [73, 82], tier: 2, elite: true, art: { shape: 'moth', hue: 160 },
    moves: [
      { kind: 'debuff', status: 'smolder', amt: 5, label: 'Sparkfall' },
      { kind: 'attack', dmg: 8, hits: 2, label: 'Dust Wings' },
      { kind: 'buff', might: 2, label: 'Gather the Swarm' },
      { kind: 'attack', dmg: 15, label: 'Lantern Crash' },
    ],
  },

  // ---- the summit ----
  summit_dragon: {
    name: 'Vesskar, the Summit Fold', hp: [148, 158], tier: 4, boss: true,
    art: { shape: 'dragon', hue: 350 },
    moves: [
      { kind: 'attack', dmg: 13, label: 'Wing Shear' },
      { kind: 'debuff', status: 'scorched', amt: 2, label: 'Cinder Roar' },
      { kind: 'attack', dmg: 8, hits: 3, label: 'Claw Triptych' },
      { kind: 'defend', block: 20, label: 'Fold Inward' },
    ],
    // Below half health the dragon unfolds: hotter, faster, angrier.
    phase2Moves: [
      { kind: 'attack', dmg: 16, label: 'Unfolded Wrath' },
      { kind: 'attack', dmg: 6, hits: 4, label: 'Paper Tempest' },
      { kind: 'buff', might: 3, label: 'Heart of the Kiln' },
      { kind: 'debuff', status: 'smolder', amt: 5, label: 'Breath of the Summit' },
    ],
  },
};

// Encounter tables by mountain band. Floor picks the band; the run's rng
// picks a line from it, so two runs rarely meet the same pack twice.
export const ENCOUNTERS = {
  early: [
    ['ash_mouse', 'ash_mouse'],
    ['cinder_frog'],
    ['paper_fox'],
    ['soot_bat', 'soot_bat'],
    ['ash_mouse', 'soot_bat'],
    ['cinder_frog', 'ash_mouse'],
  ],
  middle: [
    ['kiln_tortoise'],
    ['origami_wolf', 'ash_mouse'],
    ['lantern_moth', 'soot_bat'],
    ['paper_fox', 'paper_fox'],
    ['origami_wolf'],
    ['kiln_tortoise', 'lantern_moth'],
  ],
  late: [
    ['clay_golem'],
    ['crane_duelist', 'lantern_moth'],
    ['ember_serpent'],
    ['origami_wolf', 'origami_wolf'],
    ['clay_golem', 'soot_bat'],
    ['crane_duelist', 'ember_serpent'],
  ],
  elite: [['grand_fox'], ['kiln_warden'], ['moth_matriarch']],
  boss: [['summit_dragon']],
};

export function bandForFloor(floor) {
  if (floor <= 3) return 'early';
  if (floor <= 7) return 'middle';
  return 'late';
}
