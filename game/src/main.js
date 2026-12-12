// Boot and input wiring. The engine decides what happens; this file decides
// what a click or a key press means, re-renders, and plays the sounds the
// engine queued in state.fx.

import { seedFromText } from './rng.js';
import { cardView } from './cards.js';
import {
  newState, startRun, setupScene, travelTo, playCard, endTurn, usePotion,
  chooseRewardCard, restHeal, upgradeCardInDeck, buyShopItem,
  removeCardFromDeck, chooseEventOption, backToMap, canPlay,
} from './engine.js';
import { render } from './view.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const state = newState();
const ui = {
  selected: null,
  muted: false,
  seedText: params.get('seed') || '',
};

const app = document.getElementById('app');
let lastFxPlayed = null;
let lastScreen = state.screen;

function paint() {
  app.innerHTML = render(state, ui);
  if (state.fx !== lastFxPlayed) {
    lastFxPlayed = state.fx;
    for (const entry of state.fx) {
      if (!entry.sound || !sfx[entry.sound]) continue;
      if (entry.delay > 0) setTimeout(() => sfx[entry.sound](), entry.delay * 1000);
      else sfx[entry.sound]();
    }
  }
  if (state.screen === 'defeat' && lastScreen !== 'defeat') sfx.defeat();
  if (state.screen === 'victory' && lastScreen !== 'victory') sfx.victory();
  lastScreen = state.screen;
}

function freshSeed() {
  const input = document.getElementById('seed-input');
  const text = input ? input.value.trim() : ui.seedText;
  ui.seedText = text;
  return seedFromText(text || null);
}

function beginRun() {
  ui.selected = null;
  startRun(state, freshSeed());
  sfx.turn();
  paint();
}

function tryPlayHandCard(index) {
  const c = state.combat;
  if (!c || state.screen !== 'combat') return;
  const inst = c.hand[index];
  if (!inst) return;
  if (!canPlay(state, inst)) {
    sfx.click();
    return;
  }
  const view = cardView(inst.id, inst.up);
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (view.target === 'enemy' && alive.length > 1 && ui.selected !== index) {
    ui.selected = index;
    sfx.card();
    paint();
    return;
  }
  ui.selected = null;
  playCard(state, index, null);
  paint();
}

const actions = {
  'new-run': beginRun,
  'to-title': () => { state.screen = 'title'; state.overlay = null; ui.selected = null; paint(); },
  'open-help': () => { state.overlay = { kind: 'help' }; paint(); },
  'close-overlay': () => { state.overlay = null; paint(); },
  'toggle-mute': () => {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    paint();
  },
  travel: (el) => { travelTo(state, el.dataset.uid); ui.selected = null; sfx.click(); paint(); },
  'hand-card': (el) => tryPlayHandCard(Number(el.dataset.index)),
  'target-enemy': (el) => {
    if (ui.selected == null) return;
    const index = ui.selected;
    ui.selected = null;
    playCard(state, index, Number(el.dataset.uid));
    paint();
  },
  'end-turn': () => { ui.selected = null; endTurn(state); paint(); },
  potion: (el) => { usePotion(state, Number(el.dataset.index)); paint(); },
  'open-deck': () => { state.overlay = { kind: 'deck' }; paint(); },
  'open-pile': (el) => { state.overlay = { kind: 'pile', pile: el.dataset.uid }; paint(); },
  'reward-card': (el) => { chooseRewardCard(state, Number(el.dataset.index)); sfx.card(); paint(); },
  'reward-skip': () => { chooseRewardCard(state, null); paint(); },
  'rest-heal': () => { restHeal(state); paint(); },
  'rest-upgrade': () => { state.overlay = { kind: 'upgrade', after: 'rest' }; paint(); },
  'pick-upgrade': (el) => {
    const after = state.overlay?.after;
    if (upgradeCardInDeck(state, Number(el.dataset.uid))) sfx.power();
    state.overlay = null;
    if (after === 'rest') backToMap(state);
    paint();
  },
  buy: (el) => { buyShopItem(state, Number(el.dataset.index)); paint(); },
  'shop-remove': () => { state.overlay = { kind: 'remove' }; paint(); },
  'pick-remove': (el) => {
    if (removeCardFromDeck(state, Number(el.dataset.uid))) sfx.coin();
    state.overlay = null;
    paint();
  },
  'leave-shop': () => { backToMap(state); paint(); },
  'event-choice': (el) => { chooseEventOption(state, Number(el.dataset.index)); paint(); },
  'event-continue': () => { backToMap(state); paint(); },
  'treasure-continue': () => { backToMap(state); sfx.coin(); paint(); },
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) {
    if (ui.selected != null) { ui.selected = null; paint(); }
    return;
  }
  const name = el.dataset.action;
  // Clicks inside an overlay panel should not fall through to its backdrop.
  if (name === 'close-overlay' && event.target.closest('[data-stop]')
      && !event.target.closest('button')) return;
  if (el.disabled) return;
  const handler = actions[name];
  if (handler) handler(el, event);
});

document.addEventListener('keydown', (event) => {
  if (event.target.tagName === 'INPUT') {
    if (event.key === 'Enter' && state.screen === 'title') beginRun();
    return;
  }
  if (event.key === 'Escape') {
    if (state.overlay) state.overlay = null;
    else ui.selected = null;
    paint();
    return;
  }
  if (state.screen !== 'combat' || state.overlay) return;
  if (event.key >= '1' && event.key <= '9') {
    tryPlayHandCard(Number(event.key) - 1);
  } else if (event.key === 'e' || event.key === 'E') {
    ui.selected = null;
    endTurn(state);
    paint();
  }
});

// Deterministic showcase scenes for screenshots: ?scene=combat&seed=7
const scene = params.get('scene');
if (scene) {
  setupScene(state, scene, seedFromText(params.get('seed') || '7'));
} else if (params.get('seed')) {
  ui.seedText = params.get('seed');
}

window.__emberfold = { state, ui };
paint();
