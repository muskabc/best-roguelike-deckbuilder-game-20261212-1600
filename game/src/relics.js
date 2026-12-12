// Relics, potions and the strange little shrines between fights.
// Engine code checks relic ids at the moments named in each description.

export const RELICS = {
  ember_charm: {
    name: 'Ember Charm', icon: 'flame',
    text: 'Start each fight with 1 Might.',
  },
  paper_crown: {
    name: 'Paper Crown', icon: 'crown',
    text: 'Draw 2 extra cards on the first turn of each fight.',
  },
  kiln_heart: {
    name: 'Kiln Heart', icon: 'heart',
    text: 'Gain 1 extra Energy every turn.',
  },
  ash_locket: {
    name: 'Ash Locket', icon: 'locket',
    text: 'Heal 6 HP after every fight.',
  },
  briar_ring: {
    name: 'Briar Ring', icon: 'ring',
    text: 'Start each fight with 3 Briar.',
  },
  gilded_fold: {
    name: 'Gilded Fold', icon: 'coin',
    text: 'Enemies drop half again as much gold.',
  },
  tortoise_shell: {
    name: 'Tortoise Shell', icon: 'shell',
    text: 'Start each fight with 10 Block.',
  },
  crane_feather: {
    name: 'Crane Feather', icon: 'feather',
    text: 'Your first card each fight costs 0.',
  },
  smolder_jar: {
    name: 'Smolder Jar', icon: 'jar',
    text: 'ALL enemies start each fight with 3 Smolder.',
  },
  wide_sleeves: {
    name: 'Wide Sleeves', icon: 'sleeve',
    text: 'Draw 1 extra card every turn.',
  },
  iron_crease: {
    name: 'Iron Crease', icon: 'crease',
    text: 'Start each fight with 1 Grace.',
  },
  second_heart: {
    name: 'Second Heart', icon: 'heart2',
    text: 'The first time you would die, survive at 12 HP instead.',
  },
  merchant_seal: {
    name: 'Merchant Seal', icon: 'seal',
    text: 'Shop prices are a quarter lower.',
  },
  thick_skin: {
    name: 'Thick Skin', icon: 'skin',
    text: 'Raise Max HP by 14 and heal 14.',
  },
};

export const POTIONS = {
  ember_draught: {
    name: 'Ember Draught', icon: 'flask', text: 'Gain 2 Energy.', needsCombat: true,
  },
  stone_tonic: {
    name: 'Stone Tonic', icon: 'flask', text: 'Gain 14 Block.', needsCombat: true,
  },
  phoenix_tea: {
    name: 'Phoenix Tea', icon: 'flask', text: 'Heal 14 HP.', needsCombat: false,
  },
  wildfire_vial: {
    name: 'Wildfire Vial', icon: 'flask',
    text: 'Deal 12 damage to ALL enemies.', needsCombat: true,
  },
  might_elixir: {
    name: 'Might Elixir', icon: 'flask', text: 'Gain 2 Might.', needsCombat: true,
  },
  swift_ink: {
    name: 'Swift Ink', icon: 'flask', text: 'Draw 3 cards.', needsCombat: true,
  },
};

// Shrine events: a paragraph, then choices. `apply` names an engine verb so
// this file stays pure data; engine.js carries out the named effect and
// returns the outcome line shown afterwards.
export const EVENTS = [
  {
    id: 'folding_shrine',
    title: 'The Folding Shrine',
    body: 'A waist-high shrine of layered paper hums in the ash wind. ' +
      'Someone has left a neat stack of blank sheets and a stub of charcoal. ' +
      'The mountain, it seems, accepts offerings of creases.',
    choices: [
      { label: 'Fold an offering', hint: 'Upgrade a random card', apply: 'upgrade_random' },
      { label: 'Take the blank sheets', hint: 'Gain 45 gold', apply: 'gold45' },
      { label: 'Rest in its lee', hint: 'Heal 14 HP', apply: 'heal14' },
    ],
  },
  {
    id: 'ash_merchant',
    title: 'The Ash Merchant',
    body: 'A figure in a soot-grey cloak unfolds a tray of stoppered bottles. ' +
      '"For the climb," they rasp. "Everything priced to move, keeper. ' +
      'The summit does not wait, and neither do I."',
    choices: [
      { label: 'Buy a mystery bottle (30 gold)', hint: 'Gain a random potion', apply: 'buy_potion', cost: 30 },
      { label: 'Trade a memory', hint: 'Remove a random card from your deck', apply: 'remove_random' },
      { label: 'Bow and move on', hint: 'Nothing happens', apply: 'nothing' },
    ],
  },
  {
    id: 'cracked_kiln',
    title: 'The Cracked Kiln',
    body: 'An abandoned kiln still breathes heat through a crack in its belly. ' +
      'Inside, something glints among the coals — a relic, maybe, ' +
      'if you are willing to reach in and take the burn.',
    choices: [
      { label: 'Reach into the coals', hint: 'Lose 9 HP, gain a relic', apply: 'burn_relic' },
      { label: 'Warm your hands', hint: 'Heal 10 HP', apply: 'heal10' },
      { label: 'Leave it be', hint: 'Nothing happens', apply: 'nothing' },
    ],
  },
  {
    id: 'paper_rain',
    title: 'Paper Rain',
    body: 'The sky opens and sheds a slow rain of paper cranes, each one ' +
      'folded from a page of somebody\'s old ledger. They settle on your ' +
      'shoulders, light as ash, smelling faintly of ink and rain.',
    choices: [
      { label: 'Catch a crane', hint: 'Add a random rare card', apply: 'rare_card' },
      { label: 'Gather the fallen pages', hint: 'Gain 60 gold', apply: 'gold60' },
      { label: 'Walk on through it', hint: 'Heal 8 HP', apply: 'heal8' },
    ],
  },
  {
    id: 'old_keeper',
    title: 'The Old Keeper',
    body: 'An old kiln-keeper sits by a cold fire, folding and refolding the ' +
      'same sheet. "You climb to fold the summit shut, eh? Then take my ' +
      'lesson, child. It cost me forty years. It will cost you less."',
    choices: [
      { label: 'Take the lesson (lose 6 HP)', hint: 'Upgrade 2 random cards', apply: 'lesson' },
      { label: 'Share your rations', hint: 'Lose 25 gold, heal 20 HP', apply: 'rations', cost: 25 },
      { label: 'Nod and climb', hint: 'Nothing happens', apply: 'nothing' },
    ],
  },
];
