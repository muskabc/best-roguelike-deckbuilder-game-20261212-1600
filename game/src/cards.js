// The fold pool: every card the kiln-keeper can crease into the deck.
// Effects are plain data; engine.js interprets them. `up` holds the values
// that change when a card is upgraded at a rest site or by an event.
//
// Status words used below (all defined in engine.js):
//   Scorched  - takes half again as much attack damage, for N turns
//   Dulled    - deals a quarter less attack damage, for N turns
//   Smolder   - burns for N at the start of its turn, then drops by 1
//   Might     - every attack hit lands N harder, lasts the fight
//   Grace     - every Block card guards N more, lasts the fight
//   Briar     - attackers take N back whenever they hit you
//   Hearthguard - your Block no longer melts away between turns
//   Mending   - heals N at the start of your turn

export const CARDS = {
  // ---- the ten folds you start the climb with ----
  crease_strike: {
    name: 'Crease Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy',
    dmg: 6, text: 'Deal {dmg} damage.', up: { dmg: 9 },
  },
  paper_guard: {
    name: 'Paper Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self',
    block: 5, text: 'Gain {block} Block.', up: { block: 8 },
  },
  ember_toss: {
    name: 'Ember Toss', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy',
    dmg: 5, apply: { status: 'smolder', amt: 2, to: 'enemy' },
    text: 'Deal {dmg} damage. Apply {amt} Smolder.', up: { dmg: 7, amt: 3 },
  },

  // ---- commons ----
  twin_fangs: {
    name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    dmg: 4, hits: 2, text: 'Deal {dmg} damage twice.', up: { dmg: 5 },
  },
  ash_sweep: {
    name: 'Ash Sweep', cost: 1, type: 'attack', rarity: 'common', target: 'all',
    dmg: 5, text: 'Deal {dmg} damage to ALL enemies.', up: { dmg: 7 },
  },
  fold_step: {
    name: 'Fold Step', cost: 0, type: 'skill', rarity: 'common', target: 'self',
    block: 3, draw: 1, text: 'Gain {block} Block. Draw 1 card.', up: { block: 5 },
  },
  warm_hands: {
    name: 'Warm Hands', cost: 1, type: 'skill', rarity: 'common', target: 'self',
    block: 7, text: 'Gain {block} Block.', up: { block: 10 },
  },
  spark_lash: {
    name: 'Spark Lash', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    dmg: 7, apply: { status: 'scorched', amt: 1, to: 'enemy' },
    text: 'Deal {dmg} damage. Apply 1 Scorched.', up: { dmg: 9, amt: 2 },
  },
  soot_veil: {
    name: 'Soot Veil', cost: 1, type: 'skill', rarity: 'common', target: 'enemy',
    apply: { status: 'dulled', amt: 2, to: 'enemy' }, draw: 1,
    text: 'Apply {amt} Dulled. Draw 1 card.', up: { amt: 3 },
  },
  kindling: {
    name: 'Kindling', cost: 0, type: 'skill', rarity: 'common', target: 'self',
    energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' },
  },
  quick_crease: {
    name: 'Quick Crease', cost: 0, type: 'skill', rarity: 'common', target: 'self',
    draw: 2, text: 'Draw 2 cards.', up: { draw: 3, text: 'Draw 3 cards.' },
  },
  coal_chunk: {
    name: 'Coal Chunk', cost: 2, type: 'attack', rarity: 'common', target: 'enemy',
    dmg: 13, text: 'Deal {dmg} damage.', up: { dmg: 17 },
  },
  kiln_wall: {
    name: 'Kiln Wall', cost: 2, type: 'skill', rarity: 'common', target: 'self',
    block: 12, text: 'Gain {block} Block.', up: { block: 16 },
  },
  cinder_bite: {
    name: 'Cinder Bite', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    dmg: 4, apply: { status: 'smolder', amt: 3, to: 'enemy' },
    text: 'Deal {dmg} damage. Apply {amt} Smolder.', up: { dmg: 6, amt: 4 },
  },
  fan_the_coals: {
    name: 'Fan the Coals', cost: 1, type: 'skill', rarity: 'common', target: 'all',
    apply: { status: 'smolder', amt: 2, to: 'all' },
    text: 'Apply {amt} Smolder to ALL enemies.', up: { amt: 3 },
  },

  // ---- uncommons ----
  crane_dive: {
    name: 'Crane Dive', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy',
    dmg: 10, draw: 1, text: 'Deal {dmg} damage. Draw 1 card.', up: { dmg: 13 },
  },
  briar_coat: {
    name: 'Briar Coat', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
    apply: { status: 'briar', amt: 3, to: 'self' },
    text: 'Gain {amt} Briar.', up: { amt: 5 },
  },
  stoke: {
    name: 'Stoke', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
    apply: { status: 'might', amt: 2, to: 'self' },
    text: 'Gain {amt} Might.', up: { amt: 3 },
  },
  light_fingers: {
    name: 'Light Fingers', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
    apply: { status: 'grace', amt: 2, to: 'self' },
    text: 'Gain {amt} Grace.', up: { amt: 3 },
  },
  backdraft: {
    name: 'Backdraft', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all',
    dmg: 8, apply: { status: 'scorched', amt: 1, to: 'all' },
    text: 'Deal {dmg} damage to ALL. Apply 1 Scorched to ALL.',
    up: { dmg: 11 },
  },
  paper_storm: {
    name: 'Paper Storm', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy',
    dmg: 3, hits: 4, text: 'Deal {dmg} damage 4 times.', up: { dmg: 4 },
  },
  second_wind: {
    name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
    block: 6, heal: 3, exhaust: true,
    text: 'Gain {block} Block. Heal {heal}. Exhaust.', up: { block: 9, heal: 5 },
  },
  ashfall: {
    name: 'Ashfall', cost: 2, type: 'skill', rarity: 'uncommon', target: 'all',
    apply: { status: 'dulled', amt: 2, to: 'all' }, block: 6,
    text: 'Apply {amt} Dulled to ALL. Gain {block} Block.',
    up: { amt: 3, block: 9 },
  },
  held_breath: {
    name: 'Held Breath', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
    block: 8, retain: true, text: 'Retain. Gain {block} Block.', up: { block: 11 },
  },
  ember_dance: {
    name: 'Ember Dance', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy',
    dmg: 6, energy: 1, text: 'Deal {dmg} damage. Gain 1 Energy.', up: { dmg: 9 },
  },
  glaze: {
    name: 'Glaze', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
    blockPerCard: 2, text: 'Gain {blockPerCard} Block for each card in hand.',
    up: { blockPerCard: 3 },
  },
  smoldering_heart: {
    name: 'Smoldering Heart', cost: 2, type: 'power', rarity: 'uncommon', target: 'self',
    apply: { status: 'mending', amt: 2, to: 'self' },
    text: 'Gain {amt} Mending.', up: { amt: 3 },
  },
  double_fold: {
    name: 'Double Fold', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
    draw: 2, energy: 1, exhaust: true,
    text: 'Draw 2 cards. Gain 1 Energy. Exhaust.',
    up: { cost: 0, text: 'Draw 2 cards. Gain 1 Energy. Exhaust.' },
  },

  // ---- rares ----
  volcano_heart: {
    name: 'Volcano Heart', cost: 3, type: 'power', rarity: 'rare', target: 'self',
    apply: { status: 'hearthguard', amt: 1, to: 'self' }, block: 10,
    text: 'Gain {block} Block. Hearthguard: Block stops melting.',
    up: { block: 14 },
  },
  eruption: {
    name: 'Eruption', cost: 3, type: 'attack', rarity: 'rare', target: 'all',
    dmg: 16, apply: { status: 'smolder', amt: 3, to: 'all' },
    text: 'Deal {dmg} damage to ALL. Apply {amt} Smolder to ALL.',
    up: { dmg: 21, amt: 4 },
  },
  thousand_cranes: {
    name: 'Thousand Cranes', cost: 'X', type: 'attack', rarity: 'rare', target: 'enemy',
    dmg: 5, text: 'Deal {dmg} damage X times. X is your Energy.',
    up: { dmg: 7 },
  },
  master_fold: {
    name: 'Master Fold', cost: 2, type: 'power', rarity: 'rare', target: 'self',
    apply: { status: 'might', amt: 3, to: 'self' }, draw: 2,
    text: 'Gain {amt} Might. Draw 2 cards.', up: { amt: 4 },
  },
  phoenix_crease: {
    name: 'Phoenix Crease', cost: 2, type: 'skill', rarity: 'rare', target: 'self',
    heal: 12, exhaust: true, text: 'Heal {heal}. Exhaust.', up: { heal: 18 },
  },
  inferno_waltz: {
    name: 'Inferno Waltz', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy',
    dmg: 9, hits: 2, apply: { status: 'scorched', amt: 2, to: 'enemy' },
    text: 'Deal {dmg} damage twice. Apply 2 Scorched.', up: { dmg: 12 },
  },
  eternal_kiln: {
    name: 'Eternal Kiln', cost: 2, type: 'power', rarity: 'rare', target: 'self',
    apply: { status: 'briar', amt: 4, to: 'self' }, block: 8,
    text: 'Gain {block} Block and {amt} Briar.', up: { block: 12, amt: 6 },
  },
  ash_phoenix: {
    name: 'Ash Phoenix', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy',
    dmg: 24, heal: 6, text: 'Deal {dmg} damage. Heal {heal}.', up: { dmg: 30, heal: 9 },
  },
  paper_moon: {
    name: 'Paper Moon', cost: 1, type: 'skill', rarity: 'rare', target: 'self',
    draw: 3, energy: 1, text: 'Draw 3 cards. Gain 1 Energy.',
    up: { draw: 4, text: 'Draw 4 cards. Gain 1 Energy.' },
  },
  final_crease: {
    name: 'Final Crease', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy',
    dmg: 8, dmgPerSmolder: 2,
    text: 'Deal {dmg} damage, +{dmgPerSmolder} per Smolder on target.',
    up: { dmg: 11, dmgPerSmolder: 3 },
  },
};

export const STARTER_DECK = [
  'crease_strike', 'crease_strike', 'crease_strike', 'crease_strike',
  'paper_guard', 'paper_guard', 'paper_guard', 'paper_guard',
  'ember_toss', 'ember_toss',
];

// Merge a card definition with its upgraded values when needed.
export function cardView(id, upgraded) {
  const def = CARDS[id];
  if (!def) return null;
  const view = { ...def, id, upgraded: !!upgraded };
  if (upgraded && def.up) {
    for (const [key, value] of Object.entries(def.up)) {
      if (key === 'amt' && def.apply) view.apply = { ...def.apply, amt: value };
      else view[key] = value;
    }
  }
  view.displayName = def.name + (upgraded ? '+' : '');
  view.displayText = fillText(view);
  return view;
}

function fillText(view) {
  return view.text.replace(/\{(\w+)\}/g, (whole, key) => {
    if (key === 'amt' && view.apply) return String(view.apply.amt);
    return view[key] != null ? String(view[key]) : whole;
  });
}

export function poolByRarity(rarity) {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity);
}
