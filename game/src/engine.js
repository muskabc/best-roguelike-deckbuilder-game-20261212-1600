// Run and combat rules for EMBERFOLD. Pure state transitions: no DOM here,
// so the whole climb can be driven from a test script. Visual feedback is
// queued as `state.fx` entries ({target, text, cls, delay, sound}) that the
// renderer turns into floating numbers, flashes and noises.

import { makeRng } from './rng.js';
import { CARDS, STARTER_DECK, cardView, poolByRarity } from './cards.js';
import { ENEMIES, ENCOUNTERS, bandForFloor } from './enemies.js';
import { RELICS, POTIONS, EVENTS } from './relics.js';
import { generateMap } from './mapgen.js';

export const STATUS_INFO = {
  scorched: { name: 'Scorched', glyph: 'S', color: '#ff7a3c', desc: 'Takes 50% more attack damage.' },
  dulled: { name: 'Dulled', glyph: 'D', color: '#9db4c8', desc: 'Deals 25% less attack damage.' },
  smolder: { name: 'Smolder', glyph: 'Sm', color: '#ffb03a', desc: 'Burns at the start of its turn, then fades by 1.' },
  might: { name: 'Might', glyph: 'M', color: '#ff5d5d', desc: 'Every attack hit lands harder.' },
  grace: { name: 'Grace', glyph: 'G', color: '#7fe0c3', desc: 'Block cards guard for more.' },
  briar: { name: 'Briar', glyph: 'B', color: '#a8e063', desc: 'Attackers take damage back.' },
  mending: { name: 'Mending', glyph: 'Me', color: '#8be28b', desc: 'Heals at the start of your turn.' },
  hearthguard: { name: 'Hearthguard', glyph: 'H', color: '#ffd76a', desc: 'Block no longer melts between turns.' },
};

let uidCounter = 1;
const nextUid = () => uidCounter++;

export function newState() {
  return {
    screen: 'title',
    seed: 0,
    rng: makeRng(1),
    run: null,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    treasure: null,
    overlay: null, // {kind:'help'|'deck'|'pile'|'upgrade'|'remove', ...}
    fx: [],
    shake: 0,
    startedAt: 0,
  };
}

function fx(state, target, text, cls = '', delay = 0, sound = null) {
  state.fx.push({ target, text, cls, delay, sound });
}

export function startRun(state, seed) {
  state.seed = seed;
  state.rng = makeRng(seed);
  state.fx = [];
  state.combat = null;
  state.reward = null;
  state.shop = null;
  state.event = null;
  state.treasure = null;
  state.overlay = null;
  state.startedAt = Date.now();
  state.run = {
    hp: 80,
    maxHp: 80,
    gold: 99,
    deck: STARTER_DECK.map((id) => ({ uid: nextUid(), id, up: false })),
    relics: [],
    potions: [null, null, null],
    map: generateMap(state.rng),
    currentNodeId: null,
    floor: 0,
    removeCost: 75,
    secondHeartUsed: false,
    stats: { kills: 0, turns: 0, cards: 0, goldEarned: 0, fights: 0 },
  };
  state.screen = 'map';
  return state;
}

export const hasRelic = (state, id) => state.run.relics.includes(id);

export function availableNodes(state) {
  const { run } = state;
  if (!run.currentNodeId) return run.map.floors[0];
  const current = run.map.byId[run.currentNodeId];
  return current.next.map((id) => run.map.byId[id]);
}

// ---------- travelling ----------

export function travelTo(state, nodeId) {
  const node = state.run.map.byId[nodeId];
  if (!node) return false;
  if (!availableNodes(state).some((n) => n.id === nodeId)) return false;
  node.visited = true;
  state.run.currentNodeId = nodeId;
  state.run.floor = node.floor;
  state.fx = [];
  switch (node.type) {
    case 'battle':
    case 'elite':
    case 'boss':
      startCombat(state, node.type);
      break;
    case 'rest':
      state.screen = 'rest';
      break;
    case 'shop':
      openShop(state);
      break;
    case 'event': {
      const def = state.rng.pick(EVENTS);
      state.event = { def, outcome: null };
      state.screen = 'event';
      break;
    }
    case 'treasure': {
      const relicId = grantRandomRelic(state);
      const gold = gainGold(state, state.rng.int(25, 45));
      state.treasure = { relicId, gold };
      state.screen = 'treasure';
      break;
    }
    default:
      state.screen = 'map';
  }
  return true;
}

export function backToMap(state) {
  state.combat = null;
  state.reward = null;
  state.shop = null;
  state.event = null;
  state.treasure = null;
  state.overlay = null;
  state.screen = 'map';
}

// ---------- gold, relics, potions ----------

function gainGold(state, amount) {
  if (hasRelic(state, 'gilded_fold')) amount = Math.round(amount * 1.5);
  state.run.gold += amount;
  state.run.stats.goldEarned += amount;
  return amount;
}

export function addRelic(state, id) {
  if (!id || state.run.relics.includes(id)) return null;
  state.run.relics.push(id);
  if (id === 'thick_skin') {
    state.run.maxHp += 14;
    heal(state, 14, true);
  }
  return id;
}

function grantRandomRelic(state) {
  const owned = new Set(state.run.relics);
  const choices = Object.keys(RELICS).filter((id) => !owned.has(id));
  if (!choices.length) {
    gainGold(state, 60);
    return null;
  }
  return addRelic(state, state.rng.pick(choices));
}

function grantRandomPotion(state) {
  const slot = state.run.potions.indexOf(null);
  if (slot === -1) return null;
  const id = state.rng.pick(Object.keys(POTIONS));
  state.run.potions[slot] = id;
  return id;
}

export function heal(state, amount, silent = false) {
  const before = state.run.hp;
  state.run.hp = Math.min(state.run.maxHp, state.run.hp + amount);
  const healed = state.run.hp - before;
  if (healed > 0 && !silent) fx(state, 'player', `+${healed}`, 'heal');
  return healed;
}

// ---------- combat setup ----------

export function startCombat(state, kind, forcedIds = null) {
  const { run, rng } = state;
  const band = kind === 'boss' ? 'boss' : kind === 'elite' ? 'elite' : bandForFloor(run.floor);
  const pack = forcedIds || rng.pick(ENCOUNTERS[band]);
  const enemies = pack.map((defId) => {
    const def = ENEMIES[defId];
    const hp = rng.int(def.hp[0], def.hp[1]);
    return {
      uid: nextUid(),
      defId,
      name: def.name,
      hp,
      maxHp: hp,
      block: 0,
      status: {},
      moveIndex: rng.int(0, def.moves.length - 1),
      art: def.art,
      elite: !!def.elite,
      boss: !!def.boss,
      phase2: false,
    };
  });
  const draw = rng.shuffle(run.deck.map((c) => ({ ...c })));
  state.combat = {
    kind,
    enemies,
    hand: [],
    draw,
    discard: [],
    exhaustPile: [],
    energy: 0,
    maxEnergy: 3 + (hasRelic(state, 'kiln_heart') ? 1 : 0),
    playerBlock: hasRelic(state, 'tortoise_shell') ? 10 : 0,
    playerStatus: {},
    turn: 0,
    over: false,
    cardsThisFight: 0,
    freshDebuffs: new Set(),
    log: [],
  };
  run.stats.fights++;
  if (hasRelic(state, 'ember_charm')) applyStatus(state.combat.playerStatus, 'might', 1);
  if (hasRelic(state, 'briar_ring')) applyStatus(state.combat.playerStatus, 'briar', 3);
  if (hasRelic(state, 'iron_crease')) applyStatus(state.combat.playerStatus, 'grace', 1);
  if (hasRelic(state, 'smolder_jar')) {
    for (const e of enemies) applyStatus(e.status, 'smolder', 3);
  }
  state.screen = 'combat';
  beginPlayerTurn(state, true);
  log(state, kind === 'boss' ? 'The summit unfolds before you.' : 'Paper beasts block the ledge!');
  return state.combat;
}

function log(state, line) {
  if (state.combat) {
    state.combat.log.push(line);
    if (state.combat.log.length > 5) state.combat.log.shift();
  }
}

function applyStatus(statusObj, status, amt) {
  if (status === 'hearthguard') statusObj[status] = 1;
  else statusObj[status] = (statusObj[status] || 0) + amt;
}

function drawCards(state, count) {
  const c = state.combat;
  for (let i = 0; i < count; i++) {
    if (c.hand.length >= 10) return;
    if (!c.draw.length) {
      if (!c.discard.length) return;
      c.draw = state.rng.shuffle(c.discard);
      c.discard = [];
      log(state, 'Discard pile reshuffled into the deck.');
    }
    c.hand.push(c.draw.pop());
  }
}

function beginPlayerTurn(state, first = false) {
  const c = state.combat;
  c.turn++;
  state.run.stats.turns++;
  if (!first && !c.playerStatus.hearthguard) c.playerBlock = 0;
  // Smolder burns before you act; Mending soothes after.
  const smolder = c.playerStatus.smolder || 0;
  if (smolder > 0) {
    c.playerStatus.smolder = smolder - 1;
    if (!c.playerStatus.smolder) delete c.playerStatus.smolder;
    damagePlayer(state, smolder, null, true);
    fx(state, 'player', `-${smolder} burn`, 'burn');
    if (state.screen === 'defeat') return;
  }
  if (c.playerStatus.mending) heal(state, c.playerStatus.mending);
  c.energy = c.maxEnergy;
  let draw = 5 + (hasRelic(state, 'wide_sleeves') ? 1 : 0);
  if (first && hasRelic(state, 'paper_crown')) draw += 2;
  drawCards(state, draw);
}

// ---------- damage ----------

function attackDamage(base, attackerStatus, defenderStatus) {
  let dmg = base + (attackerStatus.might || 0);
  if (attackerStatus.dulled) dmg = Math.floor(dmg * 0.75);
  if (defenderStatus.scorched) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function damageEnemy(state, enemy, raw, delay = 0) {
  if (enemy.hp <= 0) return;
  const blocked = Math.min(enemy.block, raw);
  enemy.block -= blocked;
  const through = raw - blocked;
  enemy.hp -= through;
  if (through > 0) fx(state, enemy.uid, `-${through}`, 'dmg', delay, 'hit');
  else fx(state, enemy.uid, 'Blocked', 'blocked', delay, 'block');
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    state.run.stats.kills++;
    fx(state, enemy.uid, 'Unfolded!', 'death', delay + 0.1, 'death');
    log(state, `${enemy.name} comes apart into blank pages.`);
  } else if (enemy.boss && !enemy.phase2 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase2 = true;
    enemy.moveIndex = 0;
    applyStatus(enemy.status, 'might', 2);
    fx(state, enemy.uid, 'IT UNFOLDS!', 'phase', delay + 0.15, 'power');
    log(state, 'Vesskar tears its own folds open. The heat doubles.');
  }
}

function damagePlayer(state, raw, sourceEnemy = null, ignoresBlock = false, delay = 0) {
  const c = state.combat;
  let through = raw;
  if (!ignoresBlock && c) {
    const blocked = Math.min(c.playerBlock, raw);
    c.playerBlock -= blocked;
    through = raw - blocked;
    if (blocked > 0 && through === 0) fx(state, 'player', 'Blocked', 'blocked', delay, 'block');
  }
  if (through > 0) {
    state.run.hp -= through;
    state.shake++;
    fx(state, 'player', `-${through}`, 'hurt', delay, 'hurt');
  }
  if (sourceEnemy && c && c.playerStatus.briar && sourceEnemy.hp > 0) {
    damageEnemy(state, sourceEnemy, c.playerStatus.briar, delay + 0.12);
  }
  if (state.run.hp <= 0) {
    if (hasRelic(state, 'second_heart') && !state.run.secondHeartUsed) {
      state.run.secondHeartUsed = true;
      state.run.hp = 12;
      fx(state, 'player', 'Second Heart!', 'heal', delay + 0.1, 'power');
      log(state, 'Your second heart catches fire and beats again.');
    } else {
      state.run.hp = 0;
      state.screen = 'defeat';
      if (c) c.over = true;
    }
  }
  return through;
}

// ---------- playing cards ----------

export function cardCost(state, inst) {
  const view = cardView(inst.id, inst.up);
  if (view.cost === 'X') return 'X';
  if (state.combat && state.combat.turn === 1 && state.combat.cardsThisFight === 0
      && hasRelic(state, 'crane_feather')) return 0;
  return view.cost;
}

export function canPlay(state, inst) {
  const c = state.combat;
  if (!c || c.over || state.screen !== 'combat') return false;
  const cost = cardCost(state, inst);
  if (cost === 'X') return c.energy >= 1;
  return c.energy >= cost;
}

export function playCard(state, handIndex, targetUid = null) {
  const c = state.combat;
  if (!c || c.over) return { ok: false, reason: 'no combat' };
  const inst = c.hand[handIndex];
  if (!inst) return { ok: false, reason: 'no card' };
  const view = cardView(inst.id, inst.up);
  if (!canPlay(state, inst)) return { ok: false, reason: 'not enough energy' };

  let target = null;
  if (view.target === 'enemy') {
    target = c.enemies.find((e) => e.uid === targetUid && e.hp > 0)
      || c.enemies.find((e) => e.hp > 0);
    if (!target) return { ok: false, reason: 'no target' };
  }

  state.fx = [];
  const cost = cardCost(state, inst);
  const spent = cost === 'X' ? c.energy : cost;
  c.energy -= spent;
  c.hand.splice(handIndex, 1);
  c.cardsThisFight = (c.cardsThisFight || 0) + 1;
  state.run.stats.cards++;
  fx(state, 'center', view.displayName, 'cardname', 0, view.type === 'power' ? 'power' : 'card');
  log(state, `You fold ${view.displayName}.`);

  const foes = view.target === 'all'
    ? c.enemies.filter((e) => e.hp > 0)
    : target ? [target] : [];

  if (view.dmg != null) {
    const hits = view.cost === 'X' ? spent : (view.hits || 1);
    for (const foe of foes) {
      for (let h = 0; h < hits; h++) {
        if (foe.hp <= 0) break;
        let base = view.dmg;
        if (view.dmgPerSmolder) base += view.dmgPerSmolder * (foe.status.smolder || 0);
        const dmg = attackDamage(base, c.playerStatus, foe.status);
        damageEnemy(state, foe, dmg, h * 0.16);
      }
    }
  }
  if (view.block != null || view.blockPerCard != null) {
    const base = view.blockPerCard != null
      ? view.blockPerCard * Math.max(1, c.hand.length)
      : view.block;
    const gained = base + (c.playerStatus.grace || 0);
    c.playerBlock += gained;
    fx(state, 'player', `+${gained} Block`, 'blockgain', 0.05, 'block');
  }
  if (view.apply) {
    const { status, amt, to } = view.apply;
    if (to === 'self') {
      applyStatus(c.playerStatus, status, amt);
      fx(state, 'player', `+${amt} ${STATUS_INFO[status].name}`, 'buff', 0.08);
    } else {
      for (const foe of foes) {
        if (foe.hp <= 0) continue;
        applyStatus(foe.status, status, amt);
        if (status === 'scorched' || status === 'dulled') {
          c.freshDebuffs.add(`${foe.uid}:${status}`);
        }
        fx(state, foe.uid, `+${amt} ${STATUS_INFO[status].name}`, 'debuff', 0.08);
      }
    }
  }
  if (view.energy) {
    c.energy += view.energy;
    fx(state, 'energy', `+${view.energy} Energy`, 'buff', 0.05);
  }
  if (view.heal) heal(state, view.heal);
  if (view.draw) drawCards(state, view.draw);

  if (view.exhaust || view.type === 'power') c.exhaustPile.push(inst);
  else c.discard.push(inst);

  checkCombatEnd(state);
  return { ok: true };
}

export function usePotion(state, slot) {
  const { run } = state;
  const id = run.potions[slot];
  if (!id) return { ok: false };
  const def = POTIONS[id];
  if (def.needsCombat && state.screen !== 'combat') return { ok: false, reason: 'needs combat' };
  state.fx = [];
  run.potions[slot] = null;
  fx(state, 'center', def.name, 'cardname', 0, 'potion');
  const c = state.combat;
  switch (id) {
    case 'ember_draught': c.energy += 2; fx(state, 'energy', '+2 Energy', 'buff'); break;
    case 'stone_tonic': c.playerBlock += 14; fx(state, 'player', '+14 Block', 'blockgain'); break;
    case 'phoenix_tea': heal(state, 14); break;
    case 'wildfire_vial':
      for (const e of c.enemies.filter((x) => x.hp > 0)) damageEnemy(state, e, 12);
      break;
    case 'might_elixir':
      applyStatus(c.playerStatus, 'might', 2);
      fx(state, 'player', '+2 Might', 'buff');
      break;
    case 'swift_ink': drawCards(state, 3); break;
    default: break;
  }
  if (state.screen === 'combat') checkCombatEnd(state);
  return { ok: true };
}

// ---------- enemy turn ----------

export function currentMove(enemy) {
  const def = ENEMIES[enemy.defId];
  const moves = enemy.phase2 && def.phase2Moves ? def.phase2Moves : def.moves;
  return moves[enemy.moveIndex % moves.length];
}

// What the intent pill should promise, with Might/Dulled already folded in.
export function intentInfo(state, enemy) {
  const move = currentMove(enemy);
  const info = { ...move };
  if (move.dmg != null) {
    info.displayDmg = attackDamage(move.dmg, enemy.status, state.combat.playerStatus);
  }
  return info;
}

export function endTurn(state) {
  const c = state.combat;
  if (!c || c.over || state.screen !== 'combat') return;
  state.fx = [];
  // Hand melts away, except Retain folds.
  const kept = [];
  for (const inst of c.hand) {
    if (cardView(inst.id, inst.up).retain) kept.push(inst);
    else c.discard.push(inst);
  }
  c.hand = kept;
  // Debuffs tick down at the end of your turn, sparing ones just applied.
  for (const e of c.enemies) {
    for (const status of ['scorched', 'dulled']) {
      if (!e.status[status]) continue;
      const key = `${e.uid}:${status}`;
      if (c.freshDebuffs.has(key)) c.freshDebuffs.delete(key);
      else {
        e.status[status]--;
        if (!e.status[status]) delete e.status[status];
      }
    }
  }
  for (const status of ['scorched', 'dulled']) {
    if (!c.playerStatus[status]) continue;
    const key = `player:${status}`;
    if (c.freshDebuffs.has(key)) c.freshDebuffs.delete(key);
    else {
      c.playerStatus[status]--;
      if (!c.playerStatus[status]) delete c.playerStatus[status];
    }
  }

  let delay = 0.15;
  for (const enemy of c.enemies) {
    if (state.screen === 'defeat') return;
    if (enemy.hp <= 0) continue;
    enemy.block = 0; // yesterday's guard crumbles as it moves
    const smolder = enemy.status.smolder || 0;
    if (smolder > 0) {
      enemy.status.smolder = smolder - 1;
      if (!enemy.status.smolder) delete enemy.status.smolder;
      damageEnemy(state, enemy, smolder, delay);
      fx(state, enemy.uid, `-${smolder} burn`, 'burn', delay);
      if (enemy.hp <= 0) { delay += 0.3; continue; }
    }
    const move = currentMove(enemy);
    enemy.moveIndex++;
    fx(state, enemy.uid, move.label, 'movename', delay);
    if (move.block) {
      enemy.block += move.block;
      fx(state, enemy.uid, `+${move.block} Block`, 'blockgain', delay + 0.05, 'block');
    }
    if (move.might) {
      applyStatus(enemy.status, 'might', move.might);
      fx(state, enemy.uid, `+${move.might} Might`, 'buff', delay + 0.05, 'power');
    }
    if (move.kind === 'debuff' && move.status) {
      applyStatus(c.playerStatus, move.status, move.amt);
      if (move.status === 'scorched' || move.status === 'dulled') {
        c.freshDebuffs.add(`player:${move.status}`);
      }
      fx(state, 'player', `+${move.amt} ${STATUS_INFO[move.status].name}`, 'debuff', delay + 0.05);
    }
    if (move.dmg != null) {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        if (state.screen === 'defeat' || enemy.hp <= 0) break;
        const dmg = attackDamage(move.dmg, enemy.status, c.playerStatus);
        damagePlayer(state, dmg, enemy, false, delay + h * 0.18);
      }
    }
    delay += 0.55;
  }
  if (state.screen === 'defeat') return;
  if (checkCombatEnd(state)) return;
  beginPlayerTurn(state);
  fx(state, 'center', `Turn ${c.turn}`, 'turnbanner', delay, 'turn');
}

function checkCombatEnd(state) {
  const c = state.combat;
  if (!c || c.over) return false;
  if (!c.enemies.every((e) => e.hp <= 0)) return false;
  c.over = true;
  if (c.kind === 'boss') {
    state.screen = 'victory';
    fx(state, 'center', 'The summit folds shut!', 'cardname', 0, 'victory');
    return true;
  }
  const elite = c.kind === 'elite';
  const gold = gainGold(state, elite ? state.rng.int(45, 70) : state.rng.int(14, 28));
  const relicId = elite ? grantRandomRelic(state) : null;
  const potionId = state.rng.chance(elite ? 0.65 : 0.42) ? grantRandomPotion(state) : null;
  if (hasRelic(state, 'ash_locket')) heal(state, 6, true);
  state.reward = {
    gold,
    relicId,
    potionId,
    elite,
    cards: rollCardChoices(state, elite),
  };
  state.screen = 'reward';
  fx(state, 'center', 'Victory!', 'cardname', 0, 'coin');
  return true;
}

function rollCardChoices(state, elite = false) {
  const picks = [];
  const seen = new Set();
  while (picks.length < 3) {
    const rarity = state.rng.weighted(elite
      ? [['common', 35], ['uncommon', 45], ['rare', 20]]
      : [['common', 60], ['uncommon', 32], ['rare', 8]]);
    const id = state.rng.pick(poolByRarity(rarity));
    if (seen.has(id)) continue;
    seen.add(id);
    picks.push(id);
  }
  return picks;
}

export function chooseRewardCard(state, index) {
  if (state.screen !== 'reward' || !state.reward) return;
  if (index != null && state.reward.cards[index]) {
    state.run.deck.push({ uid: nextUid(), id: state.reward.cards[index], up: false });
  }
  backToMap(state);
}

// ---------- rest, shop, events ----------

export function restHeal(state) {
  const amount = Math.round(state.run.maxHp * 0.35);
  state.fx = [];
  heal(state, amount);
  backToMap(state);
}

export function upgradeCardInDeck(state, uid) {
  const card = state.run.deck.find((c) => c.uid === uid);
  if (!card || card.up) return false;
  card.up = true;
  return true;
}

function openShop(state) {
  const { rng } = state;
  const discount = hasRelic(state, 'merchant_seal') ? 0.75 : 1;
  const price = (base) => Math.round(base * discount);
  const items = [];
  const seen = new Set();
  while (items.filter((i) => i.kind === 'card').length < 4) {
    const rarity = rng.weighted([['common', 45], ['uncommon', 40], ['rare', 15]]);
    const id = rng.pick(poolByRarity(rarity));
    if (seen.has(id)) continue;
    seen.add(id);
    const base = rarity === 'rare' ? rng.int(135, 165) : rarity === 'uncommon' ? rng.int(68, 88) : rng.int(42, 58);
    items.push({ kind: 'card', id, price: price(base), sold: false });
  }
  const unowned = Object.keys(RELICS).filter((id) => !state.run.relics.includes(id));
  if (unowned.length) {
    items.push({ kind: 'relic', id: rng.pick(unowned), price: price(rng.int(140, 165)), sold: false });
  }
  items.push({ kind: 'potion', id: rng.pick(Object.keys(POTIONS)), price: price(48), sold: false });
  state.shop = { items };
  state.screen = 'shop';
}

export function buyShopItem(state, index) {
  const item = state.shop?.items[index];
  if (!item || item.sold || state.run.gold < item.price) return false;
  if (item.kind === 'potion' && !state.run.potions.includes(null)) return false;
  state.run.gold -= item.price;
  item.sold = true;
  state.fx = [];
  fx(state, 'center', 'Sold!', 'cardname', 0, 'coin');
  if (item.kind === 'card') state.run.deck.push({ uid: nextUid(), id: item.id, up: false });
  else if (item.kind === 'relic') addRelic(state, item.id);
  else {
    const slot = state.run.potions.indexOf(null);
    state.run.potions[slot] = item.id;
  }
  return true;
}

export function removeCardFromDeck(state, uid) {
  const idx = state.run.deck.findIndex((c) => c.uid === uid);
  if (idx === -1 || state.run.gold < state.run.removeCost) return false;
  state.run.gold -= state.run.removeCost;
  state.run.removeCost += 25;
  state.run.deck.splice(idx, 1);
  return true;
}

export function chooseEventOption(state, index) {
  const ev = state.event;
  if (!ev || ev.outcome) return;
  const choice = ev.def.choices[index];
  if (!choice) return;
  if (choice.cost && state.run.gold < choice.cost) return;
  if (choice.cost) state.run.gold -= choice.cost;
  state.fx = [];
  const { rng, run } = state;
  let outcome = '';
  switch (choice.apply) {
    case 'upgrade_random': {
      const plain = run.deck.filter((c) => !c.up);
      if (plain.length) {
        const card = rng.pick(plain);
        card.up = true;
        outcome = `The shrine creases your ${CARDS[card.id].name} into something sharper. It is now ${CARDS[card.id].name}+.`;
      } else outcome = 'Every fold you own is already perfect. The shrine approves.';
      break;
    }
    case 'gold45': outcome = `The blank sheets turn out to be old banknotes. +${gainGold(state, 45)} gold.`; break;
    case 'gold60': outcome = `Ink, rain and other people's ledgers: +${gainGold(state, 60)} gold.`; break;
    case 'heal14': outcome = `You breathe. The ash settles. Healed ${heal(state, 14, true)} HP.`; break;
    case 'heal10': outcome = `Warmth seeps back into your fingers. Healed ${heal(state, 10, true)} HP.`; break;
    case 'heal8': outcome = `The cranes brush the soot from your coat. Healed ${heal(state, 8, true)} HP.`; break;
    case 'buy_potion': {
      const id = grantRandomPotion(state);
      outcome = id
        ? `The merchant presses a ${POTIONS[id].name} into your hand and is gone.`
        : 'Your belt is already full of bottles. The merchant shrugs and refunds nothing.';
      break;
    }
    case 'remove_random': {
      if (run.deck.length > 5) {
        const [gone] = run.deck.splice(rng.int(0, run.deck.length - 1), 1);
        outcome = `A memory uncreases and blows away. ${CARDS[gone.id].name} leaves your deck.`;
      } else outcome = 'Your deck is too thin to spare a memory.';
      break;
    }
    case 'burn_relic': {
      damagePlayer(state, 9, null, true);
      if (state.screen !== 'defeat') {
        const id = grantRandomRelic(state);
        outcome = id
          ? `It burns. It is worth it. You pull out the ${RELICS[id].name}.`
          : 'It burns, and the glint was only glass. The mountain keeps its secrets.';
      }
      break;
    }
    case 'rare_card': {
      const id = rng.pick(poolByRarity('rare'));
      run.deck.push({ uid: nextUid(), id, up: false });
      outcome = `The crane unfolds itself into a ${CARDS[id].name} and joins your deck.`;
      break;
    }
    case 'lesson': {
      damagePlayer(state, 6, null, true);
      const plain = rng.shuffle(run.deck.filter((c) => !c.up));
      const upgraded = plain.slice(0, 2);
      for (const card of upgraded) card.up = true;
      outcome = upgraded.length
        ? `Her hands move faster than the eye. ${upgraded.map((c) => CARDS[c.id].name + '+').join(' and ')} now sit in your deck.`
        : 'She nods at your already-perfect folds and says nothing.';
      break;
    }
    case 'rations':
      outcome = `She eats slowly, tells you where the ledges are kind. Healed ${heal(state, 20, true)} HP.`;
      break;
    default:
      outcome = 'The mountain watches you pass, and says nothing.';
  }
  ev.outcome = outcome;
}

// ---------- screenshot scenes: real states, dressed for the camera ----------

function dressRun(state, { hp, gold, relics, potions, extraCards }) {
  state.run.hp = hp;
  state.run.gold = gold;
  for (const id of relics) addRelic(state, id);
  potions.forEach((id, i) => { state.run.potions[i] = id; });
  for (const [id, up] of extraCards) {
    state.run.deck.push({ uid: nextUid(), id, up: !!up });
  }
}

function walkToFloor(state, targetFloor) {
  // Follow first-available ledges so the map shows an honest visited trail.
  while (state.run.floor < targetFloor) {
    const options = availableNodes(state);
    const node = options[Math.floor(options.length / 2)];
    node.visited = true;
    state.run.currentNodeId = node.id;
    state.run.floor = node.floor;
    if (node.floor >= targetFloor) break;
  }
}

export function setupScene(state, scene, seed) {
  startRun(state, seed);
  if (scene === 'map') {
    dressRun(state, {
      hp: 54, gold: 163,
      relics: ['ember_charm', 'gilded_fold', 'ash_locket'],
      potions: ['stone_tonic', 'phoenix_tea', null],
      extraCards: [['twin_fangs', true], ['stoke', false], ['backdraft', false], ['warm_hands', true]],
    });
    walkToFloor(state, 6);
    state.screen = 'map';
  } else if (scene === 'reward') {
    dressRun(state, {
      hp: 49, gold: 187,
      relics: ['ember_charm', 'paper_crown'],
      potions: ['ember_draught', null, null],
      extraCards: [['twin_fangs', true], ['briar_coat', false], ['crane_dive', false]],
    });
    walkToFloor(state, 4);
    state.reward = {
      gold: 64, elite: true, relicId: 'smolder_jar', potionId: 'wildfire_vial',
      cards: ['eruption', 'paper_moon', 'inferno_waltz'],
    };
    addRelic(state, 'smolder_jar');
    state.run.potions[1] = 'wildfire_vial';
    state.screen = 'reward';
  } else if (scene === 'boss') {
    dressRun(state, {
      hp: 47, gold: 212,
      relics: ['kiln_heart', 'ember_charm', 'wide_sleeves', 'briar_ring'],
      potions: ['phoenix_tea', 'might_elixir', null],
      extraCards: [
        ['inferno_waltz', true], ['volcano_heart', false], ['paper_storm', true],
        ['master_fold', false], ['kiln_wall', true], ['backdraft', false],
      ],
    });
    walkToFloor(state, 10);
    const bossNode = state.run.map.floors[11][0];
    bossNode.visited = true;
    state.run.currentNodeId = bossNode.id;
    state.run.floor = 11;
    startCombat(state, 'boss');
    const c = state.combat;
    const boss = c.enemies[0];
    boss.hp = 84;
    boss.phase2 = true;
    boss.block = 12;
    boss.status = { scorched: 2, smolder: 5, might: 3 };
    boss.moveIndex = 1; // Paper Tempest: 7x4, a scary readable intent
    c.turn = 6;
    c.playerBlock = 11;
    c.playerStatus = { might: 3, briar: 3, hearthguard: 1 };
    c.energy = 4;
    c.hand = [
      { uid: nextUid(), id: 'inferno_waltz', up: true },
      { uid: nextUid(), id: 'volcano_heart', up: false },
      { uid: nextUid(), id: 'paper_storm', up: true },
      { uid: nextUid(), id: 'warm_hands', up: true },
      { uid: nextUid(), id: 'ember_toss', up: true },
      { uid: nextUid(), id: 'kindling', up: false },
    ];
    c.discard = c.draw.splice(0, 5);
    log(state, 'Vesskar tears its own folds open. The heat doubles.');
  } else {
    // Default scene: a mid-climb fight with everything on the table.
    dressRun(state, {
      hp: 58, gold: 137,
      relics: ['ember_charm', 'paper_crown', 'gilded_fold'],
      potions: ['stone_tonic', 'ember_draught', null],
      extraCards: [['twin_fangs', true], ['stoke', false], ['backdraft', false], ['briar_coat', false]],
    });
    walkToFloor(state, 4);
    startCombat(state, 'battle', ['paper_fox', 'lantern_moth']);
    const c = state.combat;
    c.enemies[0].hp = 23;
    c.enemies[0].status = { scorched: 2, smolder: 3 };
    c.enemies[0].moveIndex = 0; // Pounce
    c.enemies[1].hp = 31;
    c.enemies[1].block = 6;
    c.enemies[1].moveIndex = 1; // Wing Buffet
    c.turn = 3;
    c.playerBlock = 8;
    c.playerStatus = { might: 2, briar: 3 };
    c.energy = 3;
    c.hand = [
      { uid: nextUid(), id: 'crane_dive', up: false },
      { uid: nextUid(), id: 'twin_fangs', up: true },
      { uid: nextUid(), id: 'warm_hands', up: false },
      { uid: nextUid(), id: 'spark_lash', up: false },
      { uid: nextUid(), id: 'kindling', up: false },
    ];
    c.discard = c.draw.splice(0, 4);
    c.exhaustPile = [{ uid: nextUid(), id: 'stoke', up: false }];
    log(state, 'The fox circles left; the moth beats sparks from its wings.');
  }
  state.fx = [];
  return state;
}

export function runSummary(state) {
  const { run } = state;
  const seconds = Math.max(0, Math.round((Date.now() - state.startedAt) / 1000));
  return {
    floor: run.floor + 1,
    kills: run.stats.kills,
    cards: run.deck.length,
    gold: run.gold,
    goldEarned: run.stats.goldEarned,
    turns: run.stats.turns,
    fights: run.stats.fights,
    relics: run.relics.length,
    minutes: Math.floor(seconds / 60),
    seconds: seconds % 60,
  };
}
