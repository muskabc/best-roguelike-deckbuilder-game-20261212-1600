// Rendering: turns engine state into one HTML string per frame. All buttons
// carry data-action attributes; main.js owns the single click/keyboard
// listener that interprets them. No state lives here.

import { cardView } from './cards.js';
import { RELICS, POTIONS } from './relics.js';
import { NODE_LABELS } from './mapgen.js';
import {
  STATUS_INFO, availableNodes, canPlay, cardCost, currentMove, intentInfo,
  runSummary,
} from './engine.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

// ---------- little inline icons (drawn, not emoji) ----------

const ICONS = {
  sword: '<path d="M4 20 L16 8 M14 4 l6 6 -3 1 -4 -4 z M6 14 l4 4 M3 21 l2 -2" />',
  shield: '<path d="M12 3 l7 3 v6 c0 4 -3 7 -7 9 c-4 -2 -7 -5 -7 -9 V6 z" />',
  up: '<path d="M12 20 V6 M6 11 l6 -6 6 6" />',
  down: '<path d="M12 4 v14 M6 13 l6 6 6 -6" />',
  flame: '<path d="M12 3 c2 4 6 6 6 11 a6 6 0 1 1 -12 0 c0 -3 2 -5 3 -7 c1 2 2 3 3 3 c-1 -3 -1 -5 0 -7 z" />',
  coin: '<circle cx="12" cy="12" r="8" /><path d="M12 8 v8 M9.5 10 h4 a1.8 1.8 0 0 1 0 3.6 h-3 a1.8 1.8 0 0 0 0 3.6 h4" />',
  heart: '<path d="M12 20 C6 15 4 12 4 9 a4.5 4.5 0 0 1 8 -3 a4.5 4.5 0 0 1 8 3 c0 3 -2 6 -8 11 z" />',
  crown: '<path d="M4 18 L3 8 l6 4 3 -7 3 7 6 -4 -1 10 z M4 21 h16" />',
  gem: '<path d="M7 4 h10 l4 6 -9 10 L3 10 z M3 10 h18 M12 20 L8.5 10 L12 4 l3.5 6 z" />',
  question: '<path d="M9 9 a3 3 0 1 1 4.6 2.3 c-1 .5 -1.6 1.2 -1.6 2.7 M12 18 h.01" />',
  skull: '<path d="M12 3 a8 8 0 0 1 8 8 c0 3 -2 4 -2 7 H6 c0 -3 -2 -4 -2 -7 a8 8 0 0 1 8 -8 z M9 12 h.01 M15 12 h.01" />',
  bag: '<path d="M6 8 h12 l1 12 H5 z M9 8 a3 3 0 0 1 6 0" />',
  flask: '<path d="M10 3 h4 M11 3 v6 l-5 9 a2 2 0 0 0 2 3 h8 a2 2 0 0 0 2 -3 l-5 -9 V3" />',
  deck: '<rect x="6" y="4" width="12" height="16" rx="2" /><path d="M9 9 l3 -2 3 2 -3 6 z" />',
  sound: '<path d="M4 10 v4 h3 l5 4 V6 l-5 4 z M15 9 a4 4 0 0 1 0 6 M18 6 a8 8 0 0 1 0 12" />',
  mute: '<path d="M4 10 v4 h3 l5 4 V6 l-5 4 z M16 9 l6 6 M22 9 l-6 6" />',
};

export function icon(name, size = 18) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true">${ICONS[name] || ICONS.question}</svg>`;
}

const NODE_ICONS = {
  battle: 'sword', elite: 'crown', rest: 'flame', shop: 'bag',
  event: 'question', treasure: 'gem', boss: 'skull',
};

// ---------- origami beast silhouettes ----------

const SHAPES = {
  mouse: ['M14 78 L34 44 L52 30 L66 44 L88 52 L72 66 L78 82 L40 84 Z', 'M34 44 L26 22 L46 32 Z', 'M88 52 L98 40 L92 62 Z'],
  frog: ['M16 82 L26 50 L44 34 L72 34 L88 52 L92 82 Z', 'M36 36 L30 16 L50 28 Z', 'M66 34 L76 14 L84 36 Z'],
  fox: ['M20 84 L34 40 L22 12 L46 30 L62 30 L84 12 L74 42 L88 84 L54 70 Z', 'M34 40 L54 70 L74 42 L60 84 L40 84 Z', 'M88 84 L98 58 L82 66 Z'],
  bat: ['M50 34 L62 18 L64 36 L94 22 L86 52 L70 48 L72 78 L56 62 L44 62 L30 78 L32 48 L16 52 L8 22 L38 36 L40 18 Z', 'M44 62 L56 62 L50 84 Z'],
  tortoise: ['M12 80 L22 46 L50 28 L80 42 L90 80 Z', 'M80 42 L96 34 L94 54 L86 62 Z', 'M30 78 L44 50 L62 78 Z'],
  wolf: ['M16 84 L28 38 L18 10 L40 28 L64 26 L86 40 L96 58 L78 62 L84 84 L58 68 L40 84 Z', 'M28 38 L58 68 L40 84 Z'],
  moth: ['M50 40 L14 14 L22 52 L8 74 L42 62 L46 88 L54 88 L58 62 L92 74 L78 52 L86 14 Z', 'M42 62 L58 62 L50 40 Z'],
  golem: ['M30 88 L26 40 L40 18 L64 18 L78 40 L76 88 L58 88 L54 60 L46 60 L42 88 Z', 'M26 40 L8 56 L20 74 L28 60 Z', 'M78 40 L94 54 L84 74 L76 60 Z'],
  crane: ['M30 88 L44 52 L30 20 L58 34 L84 12 L76 40 L92 52 L62 58 L58 88 Z', 'M44 52 L62 58 L50 76 Z'],
  serpent: ['M18 86 C30 60 78 66 74 42 C71 24 44 22 40 8 L62 16 L50 30 C74 34 92 48 84 70 C76 90 40 92 18 86 Z', 'M40 8 L26 2 L34 18 Z'],
  dragon: ['M50 30 L16 6 L26 40 L6 34 L30 58 L36 90 L50 74 L64 90 L70 58 L94 34 L74 40 L84 6 Z', 'M38 44 L50 30 L62 44 L56 70 L44 70 Z', 'M50 74 L42 96 L58 96 Z'],
};

function beastArt(art, big = false) {
  const parts = SHAPES[art.shape] || SHAPES.fox;
  const shades = [52, 38, 64, 30];
  const polys = parts.map((d, i) =>
    `<path d="${d}" fill="hsl(${art.hue} 62% ${shades[i % shades.length]}%)"
      stroke="hsl(${art.hue} 70% 22%)" stroke-width="1.6" stroke-linejoin="round"/>`).join('');
  return `<svg class="beast ${big ? 'beast-big' : ''}" viewBox="0 0 100 100" aria-hidden="true">
    ${polys}
    <circle cx="46" cy="46" r="3" fill="#fff7e6"/><circle cx="46" cy="46" r="1.5" fill="#241a12"/>
    <circle cx="60" cy="46" r="3" fill="#fff7e6"/><circle cx="60" cy="46" r="1.5" fill="#241a12"/>
  </svg>`;
}

function keeperArt() {
  return `<svg class="keeper" viewBox="0 0 100 110" aria-hidden="true">
    <path d="M50 6 L86 34 L14 34 Z" fill="#e8b04b" stroke="#8a5a1d" stroke-width="2" stroke-linejoin="round"/>
    <path d="M50 6 L64 34 L36 34 Z" fill="#f4c96b"/>
    <circle cx="50" cy="46" r="13" fill="#f2d7b6" stroke="#8a5a1d" stroke-width="1.6"/>
    <circle cx="45" cy="45" r="1.8" fill="#33241a"/><circle cx="55" cy="45" r="1.8" fill="#33241a"/>
    <path d="M45 53 Q50 56 55 53" stroke="#33241a" fill="none" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M32 104 L38 60 L62 60 L70 104 Z" fill="#b5452f" stroke="#6e2718" stroke-width="2" stroke-linejoin="round"/>
    <path d="M38 60 L50 104 L62 60 L50 72 Z" fill="#d95f3d"/>
    <path d="M62 66 L82 56" stroke="#8a5a1d" stroke-width="3" stroke-linecap="round"/>
    <rect x="78" y="44" width="15" height="19" rx="3" fill="#ffd76a" stroke="#8a5a1d" stroke-width="2"/>
    <path d="M85 48 c2 3 3 4 3 7 a3 3 0 1 1 -6 0 c0 -3 1 -4 3 -7z" fill="#ff7a3c"/>
  </svg>`;
}

// ---------- cards ----------

const TYPE_GLYPH = {
  attack: 'M20 62 L50 14 L80 62 L50 48 Z',
  skill: 'M50 12 L82 26 L76 62 L50 86 L24 62 L18 26 Z',
  power: 'M50 8 C60 26 78 34 78 56 A28 28 0 1 1 22 56 C22 40 34 32 40 20 C44 28 48 32 52 34 C48 24 48 15 50 8 Z',
};

export function cardHtml(inst, opts = {}) {
  const view = cardView(inst.id, inst.up);
  const cost = opts.cost != null ? opts.cost : view.cost;
  const classes = [
    'card', `rarity-${view.rarity}`, `type-${view.type}`,
    opts.playable === false ? 'unplayable' : '',
    opts.selected ? 'selected' : '',
    opts.small ? 'card-small' : '',
  ].join(' ');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const action = opts.action
    ? ` data-action="${opts.action}" data-index="${opts.index ?? ''}" data-uid="${inst.uid ?? ''}"`
    : '';
  const key = opts.keyHint != null ? `<span class="card-key">${opts.keyHint}</span>` : '';
  return `<button type="button" class="${classes}"${style}${action}
      title="${esc(view.displayName)} — ${esc(view.displayText)}">
    <span class="card-cost ${cost === 'X' ? 'cost-x' : ''}">${cost}</span>${key}
    <span class="card-name">${esc(view.displayName)}</span>
    <span class="card-art">
      <svg viewBox="0 6 100 88" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="${TYPE_GLYPH[view.type]}" class="card-glyph"/>
        <path d="M8 88 L92 88" class="card-foldline"/>
      </svg>
    </span>
    <span class="card-type">${view.type} · ${view.rarity}</span>
    <span class="card-text">${esc(view.displayText)}</span>
  </button>`;
}

function statusChips(status) {
  const entries = Object.entries(status).filter(([, amt]) => amt > 0);
  if (!entries.length) return '';
  return `<span class="chips">${entries.map(([key, amt]) => {
    const info = STATUS_INFO[key];
    return `<span class="chip" style="--chip:${info.color}" title="${info.name}: ${info.desc}">${info.glyph} ${amt}</span>`;
  }).join('')}</span>`;
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return `<span class="hpbar ${cls}"><span class="hpfill" style="width:${pct}%"></span>
    <span class="hptext">${hp} / ${maxHp}</span></span>`;
}

function fxFor(state, target) {
  return state.fx.filter((f) => f.target === target).map((f) =>
    `<span class="floater fx-${f.cls}" style="animation-delay:${f.delay}s">${esc(f.text)}</span>`).join('');
}

// ---------- chrome ----------

function topBar(state, ui) {
  const { run } = state;
  if (!run || state.screen === 'title') return '';
  const relics = run.relics.map((id) => {
    const r = RELICS[id];
    return `<span class="relic" title="${esc(r.name)}: ${esc(r.text)}">${icon(r.icon === 'heart2' ? 'heart' : r.icon, 17)}</span>`;
  }).join('');
  const potions = run.potions.map((id, i) => id
    ? `<button type="button" class="potion" data-action="potion" data-index="${i}"
         title="${esc(POTIONS[id].name)}: ${esc(POTIONS[id].text)}">${icon('flask', 17)}</button>`
    : '<span class="potion empty" title="Empty potion slot"></span>').join('');
  return `<header class="topbar">
    <span class="brand">EMBERFOLD</span>
    <span class="top-hp">${icon('heart', 16)} ${hpBar(run.hp, run.maxHp, 'hpbar-top')}</span>
    <span class="top-gold" title="Gold">${icon('coin', 16)} ${run.gold}</span>
    <span class="top-floor" title="Floor">Floor ${Math.min(12, run.floor + 1)} / 12</span>
    <span class="top-relics">${relics || '<span class="top-none">no relics yet</span>'}</span>
    <span class="top-potions">${potions}</span>
    <button type="button" class="top-btn" data-action="open-deck" title="View your deck">
      ${icon('deck', 16)} Deck ${run.deck.length}</button>
    <button type="button" class="top-btn" data-action="toggle-mute" title="Sound on/off">
      ${icon(ui.muted ? 'mute' : 'sound', 16)}</button>
    <span class="top-seed" title="Run seed">seed ${state.seed}</span>
  </header>`;
}

function embers() {
  let spans = '';
  for (let i = 0; i < 26; i++) {
    const left = (i * 37.7) % 100;
    const delay = (i * 1.37) % 9;
    const dur = 7 + ((i * 2.9) % 6);
    const size = 2 + (i % 3);
    spans += `<span class="ember" style="left:${left}%;width:${size}px;height:${size}px;animation-delay:-${delay}s;animation-duration:${dur}s"></span>`;
  }
  return `<div class="embers" aria-hidden="true">${spans}</div>`;
}

function volcanoBackdrop() {
  let stars = '';
  for (let i = 0; i < 42; i++) {
    const x = (i * 173) % 1280;
    const y = (i * 67) % 300;
    const r = 1 + (i % 3) * 0.7;
    stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="#f7ecd9" opacity="${0.25 + (i % 5) * 0.13}"/>`;
  }
  return `<svg class="backdrop" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    ${stars}
    <circle cx="1120" cy="118" r="52" fill="#f4e3c2" opacity="0.92"/>
    <circle cx="1102" cy="104" r="46" fill="#2b1a38" opacity="0.28"/>
    <path d="M-40 800 L260 470 L470 560 L700 430 L960 560 L1320 440 L1320 800 Z" fill="#241633"/>
    <path d="M120 800 L400 330 L545 205 L600 158 L682 158 L738 205 L900 340 L1160 800 Z" fill="#2e1d3d"/>
    <path d="M400 330 L545 205 L600 158 L641 158 L560 420 L430 560 Z" fill="#3a2749"/>
    <path d="M738 205 L900 340 L820 580 L641 158 L682 158 Z" fill="#261836"/>
    <path d="M545 205 L600 158 L641 158 L600 250 L545 300 Z" fill="#e9d3a8" opacity="0.26"/>
    <path d="M682 158 L738 205 L700 300 L641 158 Z" fill="#d9c8ab" opacity="0.18"/>
    <path d="M600 158 L682 158 L664 184 L618 184 Z" fill="#ff7a3c"/>
    <path d="M618 184 L641 184 L632 330 L616 262 Z" fill="#ff9a3c" opacity="0.9"/>
    <path d="M652 184 L664 184 L682 300 L660 250 Z" fill="#ff6a2c" opacity="0.75"/>
    <path d="M-40 800 L300 600 L620 680 L940 600 L1320 800 Z" fill="#1c1226"/>
    <path d="M300 600 L620 680 L500 800 L140 800 Z" fill="#251737"/>
  </svg>`;
}

// ---------- screens ----------

function titleScreen(state, ui) {
  return `<section class="screen title-screen">
    ${volcanoBackdrop()}${embers()}
    <div class="title-card">
      <p class="title-kicker">A roguelike deckbuilder of paper and fire</p>
      <h1 class="game-title">EMBER<span>FOLD</span></h1>
      <p class="title-sub">You are the kiln-keeper. Climb the folding-paper volcano,
        crease your deck into a weapon, and fold the summit shut —
        before its paper beasts unfold you.</p>
      <div class="title-actions">
        <button type="button" class="btn btn-big btn-primary" data-action="new-run">New Run</button>
        <button type="button" class="btn btn-big" data-action="open-help">How to Play</button>
      </div>
      <label class="seed-row">Seed
        <input id="seed-input" type="text" value="${esc(ui.seedText)}" placeholder="random"
          autocomplete="off" spellcheck="false">
        <span class="seed-hint">same seed, same mountain</span>
      </label>
      <p class="title-controls">Mouse or keys: 1–9 play cards · E end turn · Esc cancel</p>
    </div>
  </section>`;
}

function mapScreen(state) {
  const { run } = state;
  const available = new Set(availableNodes(state).map((n) => n.id));
  const y = (floor) => 4 + ((11 - floor) / 11) * 92;
  let lines = '';
  for (const floorNodes of run.map.floors) {
    for (const node of floorNodes) {
      for (const childId of node.next) {
        const child = run.map.byId[childId];
        const isRoute = node.id === run.currentNodeId && available.has(childId);
        const isTrail = node.visited && child.visited;
        lines += `<line x1="${node.x * 100}" y1="${y(node.floor)}" x2="${child.x * 100}" y2="${y(child.floor)}"
          class="map-line ${isRoute ? 'route' : ''} ${isTrail ? 'trail' : ''}"/>`;
      }
    }
  }
  let nodes = '';
  for (const floorNodes of run.map.floors) {
    for (const node of floorNodes) {
      const isCurrent = node.id === run.currentNodeId;
      const isAvailable = available.has(node.id);
      const cls = [
        'map-node', `node-${node.type}`,
        node.visited ? 'visited' : '',
        isCurrent ? 'current' : '',
        isAvailable ? 'available' : '',
      ].join(' ');
      const label = NODE_LABELS[node.type];
      nodes += `<button type="button" class="${cls}"
          style="left:${node.x * 100}%;top:${y(node.floor)}%"
          ${isAvailable ? `data-action="travel" data-uid="${node.id}"` : 'disabled'}
          title="${label} — floor ${node.floor + 1}">
          ${icon(NODE_ICONS[node.type], node.type === 'boss' ? 30 : 21)}
          ${(isAvailable || isCurrent || node.type === 'boss')
            ? `<span class="node-label">${label}</span>` : ''}
        </button>`;
    }
  }
  const legend = Object.entries(NODE_LABELS).map(([type, label]) =>
    `<span class="legend-item node-${type}">${icon(NODE_ICONS[type], 14)} ${label}</span>`).join('');
  return `<section class="screen map-screen">
    ${volcanoBackdrop()}${embers()}
    <div class="map-head">
      <h2>The Folding Mountain</h2>
      <p>${run.currentNodeId
        ? 'Choose your next ledge. The summit waits at the top.'
        : 'Pick a ledge to begin the climb.'}</p>
    </div>
    <div class="map-board">
      <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </section>`;
}

function intentPill(state, enemy) {
  const move = intentInfo(state, enemy);
  let inner = '';
  let cls = move.kind;
  if (move.kind === 'attack' || move.kind === 'mixed') {
    inner = `${icon('sword', 16)} <b>${move.displayDmg}${move.hits > 1 ? `×${move.hits}` : ''}</b>`;
    if (move.kind === 'mixed') inner += ` ${icon('shield', 15)} <b>${move.block}</b>`;
  } else if (move.kind === 'defend') {
    inner = `${icon('shield', 16)} <b>${move.block}</b>`;
  } else if (move.kind === 'buff') {
    inner = `${icon('up', 16)} <b>+${move.might} Might</b>`;
  } else if (move.kind === 'debuff') {
    const info = STATUS_INFO[move.status];
    inner = `${icon('down', 16)} <b>${move.amt} ${info.name}</b>`;
  }
  return `<span class="intent intent-${cls}" title="Next move: ${esc(move.label)}">${inner}
    <span class="intent-label">${esc(move.label)}</span></span>`;
}

function combatScreen(state, ui) {
  const c = state.combat;
  const { run } = state;
  const selected = ui.selected != null ? c.hand[ui.selected] : null;
  const targeting = selected && cardView(selected.id, selected.up).target === 'enemy';
  const playerFx = fxFor(state, 'player');
  const hurt = state.fx.some((f) => f.cls === 'hurt');
  const enemies = c.enemies.map((enemy) => {
    const dead = enemy.hp <= 0;
    const flash = state.fx.some((f) => f.target === enemy.uid && f.cls === 'dmg');
    const lunge = state.fx.some((f) => f.target === enemy.uid && f.cls === 'movename');
    return `<div class="enemy ${dead ? 'dead' : ''} ${enemy.boss ? 'boss' : ''} ${enemy.elite ? 'elite' : ''}
        ${targeting && !dead ? 'targetable' : ''} ${flash ? 'flash' : ''} ${lunge ? 'lunge' : ''}"
        ${!dead ? `data-action="target-enemy" data-uid="${enemy.uid}" role="button" tabindex="0"` : ''}>
      ${dead ? '' : intentPill(state, enemy)}
      <div class="enemy-art">${beastArt(enemy.art, enemy.boss)}</div>
      <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' <span class="elite-tag">ELITE</span>' : ''}</div>
      <div class="enemy-hp">${enemy.block > 0
        ? `<span class="block-badge" title="Block">${icon('shield', 14)} ${enemy.block}</span>` : ''}
        ${hpBar(enemy.hp, enemy.maxHp)}</div>
      ${statusChips(enemy.status)}
      <span class="fx-anchor">${fxFor(state, enemy.uid)}</span>
    </div>`;
  }).join('');

  const mid = (c.hand.length - 1) / 2;
  const hand = c.hand.map((inst, i) => {
    const rot = (i - mid) * 3.4;
    const lift = Math.abs(i - mid) * 7;
    return cardHtml(inst, {
      action: 'hand-card',
      index: i,
      cost: cardCost(state, inst),
      playable: canPlay(state, inst),
      selected: ui.selected === i,
      keyHint: i + 1,
      style: `--rot:${rot}deg;--ty:${lift}px;z-index:${i + 1}`,
    });
  }).join('');

  const centerFx = fxFor(state, 'center');
  const energyFx = fxFor(state, 'energy');
  const logLines = c.log.map((line) => `<div>${esc(line)}</div>`).join('');

  return `<section class="screen combat-screen ${hurt ? 'shake' : ''}">
    ${volcanoBackdrop()}${embers()}
    <div class="combat-stage">
      <div class="player-side">
        <div class="player-art">${keeperArt()}
          <span class="fx-anchor">${playerFx}</span>
        </div>
        <div class="player-name">The Kiln-Keeper</div>
        <div class="player-hp">${c.playerBlock > 0
          ? `<span class="block-badge" title="Block">${icon('shield', 14)} ${c.playerBlock}</span>` : ''}
          ${hpBar(run.hp, run.maxHp)}</div>
        ${statusChips(c.playerStatus)}
      </div>
      <div class="enemy-side">${enemies}</div>
      <div class="center-fx">${centerFx}</div>
    </div>
    <div class="combat-log">${logLines}</div>
    <div class="combat-bottom">
      <div class="pile-col">
        <button type="button" class="pile" data-action="open-pile" data-uid="draw"
          title="Draw pile — click to view">${icon('deck', 22)}<b>${c.draw.length}</b><span>Draw</span></button>
        <div class="energy-orb" title="Energy: spend it to play cards">
          <span class="energy-num">${c.energy}</span><span class="energy-max">/ ${c.maxEnergy}</span>
          <span class="fx-anchor energy-fx">${energyFx}</span>
        </div>
      </div>
      <div class="hand">${hand || '<div class="hand-empty">No cards in hand</div>'}</div>
      <div class="pile-col">
        <button type="button" class="pile" data-action="open-pile" data-uid="discard"
          title="Discard pile — click to view">${icon('deck', 22)}<b>${c.discard.length}</b><span>Discard</span></button>
        <button type="button" class="pile pile-small" data-action="open-pile" data-uid="exhaust"
          title="Exhausted cards — gone for this fight"><b>${c.exhaustPile.length}</b><span>Exhaust</span></button>
        <button type="button" class="btn btn-primary end-turn" data-action="end-turn">
          End Turn <span class="key-hint">E</span></button>
        <span class="turn-label">Turn ${c.turn}</span>
      </div>
    </div>
    ${targeting ? '<div class="target-hint">Choose a target — click an enemy, or Esc to cancel</div>' : ''}
  </section>`;
}

function rewardScreen(state) {
  const r = state.reward;
  const gains = [
    `<span class="gain">${icon('coin', 18)} +${r.gold} gold</span>`,
    r.relicId ? `<span class="gain" title="${esc(RELICS[r.relicId].text)}">${icon('gem', 18)} ${esc(RELICS[r.relicId].name)}</span>` : '',
    r.potionId ? `<span class="gain" title="${esc(POTIONS[r.potionId].text)}">${icon('flask', 18)} ${esc(POTIONS[r.potionId].name)}</span>` : '',
  ].join('');
  const cards = r.cards.map((id, i) =>
    cardHtml({ uid: `reward-${i}`, id, up: false }, { action: 'reward-card', index: i })).join('');
  return `<section class="screen panel-screen">
    ${volcanoBackdrop()}${embers()}
    <div class="panel reward-panel">
      <h2>${r.elite ? 'Elite Unfolded!' : 'Victory!'}</h2>
      <div class="gains">${gains}</div>
      <p class="panel-sub">Choose a fold to add to your deck — or leave them all in the ash.</p>
      <div class="reward-cards">${cards}</div>
      <button type="button" class="btn" data-action="reward-skip">Skip — take nothing</button>
    </div>
  </section>`;
}

function restScreen(state) {
  const healAmt = Math.round(state.run.maxHp * 0.35);
  const upgradable = state.run.deck.some((c) => !c.up);
  return `<section class="screen panel-screen">
    ${volcanoBackdrop()}${embers()}
    <div class="panel">
      <h2>${icon('flame', 26)} Rest Site</h2>
      <p class="panel-sub">A sheltered ledge, a small fire, a moment to breathe.
        The paper mountain folds a little quieter here.</p>
      <div class="choice-row">
        <button type="button" class="choice-card" data-action="rest-heal">
          ${icon('heart', 34)}<b>Rest</b><span>Heal ${healAmt} HP (35% of max)</span>
        </button>
        <button type="button" class="choice-card" data-action="rest-upgrade" ${upgradable ? '' : 'disabled'}>
          ${icon('up', 34)}<b>Refold</b><span>Upgrade a card in your deck</span>
        </button>
      </div>
    </div>
  </section>`;
}

function shopScreen(state) {
  const { run } = state;
  const items = state.shop.items.map((item, i) => {
    const afford = run.gold >= item.price && !item.sold;
    let body = '';
    if (item.kind === 'card') {
      body = cardHtml({ uid: `shop-${i}`, id: item.id, up: false }, { small: true });
    } else if (item.kind === 'relic') {
      const r = RELICS[item.id];
      body = `<div class="shop-thing">${icon(r.icon === 'heart2' ? 'heart' : r.icon, 40)}
        <b>${esc(r.name)}</b><span>${esc(r.text)}</span><em>Relic</em></div>`;
    } else {
      const p = POTIONS[item.id];
      body = `<div class="shop-thing">${icon('flask', 40)}
        <b>${esc(p.name)}</b><span>${esc(p.text)}</span><em>Potion</em></div>`;
    }
    return `<div class="shop-item ${item.sold ? 'sold' : ''}">${body}
      <button type="button" class="btn price-btn" data-action="buy" data-index="${i}" ${afford ? '' : 'disabled'}>
        ${item.sold ? 'Sold' : `${icon('coin', 15)} ${item.price}`}</button></div>`;
  }).join('');
  return `<section class="screen panel-screen">
    ${volcanoBackdrop()}${embers()}
    <div class="panel shop-panel">
      <h2>${icon('bag', 26)} The Ash Merchant's Stall</h2>
      <p class="panel-sub">"Everything priced to move, keeper." You carry
        <b class="gold-text">${run.gold} gold</b>.</p>
      <div class="shop-grid">${items}</div>
      <div class="shop-foot">
        <button type="button" class="btn" data-action="shop-remove"
          ${run.gold >= run.removeCost ? '' : 'disabled'}>
          Remove a card — ${icon('coin', 15)} ${run.removeCost}</button>
        <button type="button" class="btn btn-primary" data-action="leave-shop">Leave</button>
      </div>
    </div>
  </section>`;
}

function eventScreen(state) {
  const ev = state.event;
  const body = ev.outcome
    ? `<p class="event-outcome">${esc(ev.outcome)}</p>
       <button type="button" class="btn btn-primary btn-big" data-action="event-continue">Climb on</button>`
    : `<div class="event-choices">${ev.def.choices.map((choice, i) => {
        const disabled = choice.cost && state.run.gold < choice.cost;
        return `<button type="button" class="choice-card wide" data-action="event-choice"
          data-index="${i}" ${disabled ? 'disabled' : ''}>
          <b>${esc(choice.label)}</b><span>${esc(choice.hint)}</span></button>`;
      }).join('')}</div>`;
  return `<section class="screen panel-screen">
    ${volcanoBackdrop()}${embers()}
    <div class="panel event-panel">
      <h2>${icon('question', 26)} ${esc(ev.def.title)}</h2>
      <p class="event-body">${esc(ev.def.body)}</p>
      ${body}
    </div>
  </section>`;
}

function treasureScreen(state) {
  const t = state.treasure;
  const relic = t.relicId ? RELICS[t.relicId] : null;
  return `<section class="screen panel-screen">
    ${volcanoBackdrop()}${embers()}
    <div class="panel">
      <h2>${icon('gem', 26)} A Quiet Ledge</h2>
      <p class="panel-sub">Halfway up the mountain, someone left a folded cache
        tucked under a warm stone. Finders keepers, keeper.</p>
      <div class="gains">
        ${relic ? `<span class="gain big-gain">${icon(relic.icon === 'heart2' ? 'heart' : relic.icon, 22)}
          <span><b>${esc(relic.name)}</b><br><small>${esc(relic.text)}</small></span></span>` : ''}
        <span class="gain">${icon('coin', 18)} +${t.gold} gold</span>
      </div>
      <button type="button" class="btn btn-primary btn-big" data-action="treasure-continue">Take it and climb</button>
    </div>
  </section>`;
}

function endScreen(state, won) {
  const s = runSummary(state);
  const stats = [
    ['Floors climbed', s.floor],
    ['Fights won', s.fights],
    ['Paper beasts unfolded', s.kills],
    ['Cards in deck', s.cards],
    ['Relics carried', s.relics],
    ['Gold earned', s.goldEarned],
    ['Turns taken', s.turns],
    ['Time on the mountain', `${s.minutes}:${String(s.seconds).padStart(2, '0')}`],
  ].map(([label, value]) => `<div class="stat"><span>${label}</span><b>${value}</b></div>`).join('');
  return `<section class="screen panel-screen">
    ${volcanoBackdrop()}${embers()}
    <div class="panel end-panel">
      <h2 class="${won ? 'win-title' : 'lose-title'}">${won ? 'The Summit Folds Shut' : 'Unfolded'}</h2>
      <p class="panel-sub">${won
        ? 'Vesskar comes apart into ten thousand blank pages, and the mountain settles with a sound like a closing book. The kiln can cool at last. You did that, keeper.'
        : 'The ash takes another keeper. Your folds scatter on the wind — but the mountain keeps every crease, and the next climb starts wiser.'}</p>
      <div class="stats-grid">${stats}</div>
      <p class="seed-line">Seed ${state.seed}</p>
      <div class="title-actions">
        <button type="button" class="btn btn-big btn-primary" data-action="new-run">Climb Again</button>
        <button type="button" class="btn btn-big" data-action="to-title">Title Screen</button>
      </div>
    </div>
  </section>`;
}

// ---------- overlays ----------

function helpOverlay() {
  const statuses = Object.values(STATUS_INFO).map((info) =>
    `<div class="help-status"><span class="chip" style="--chip:${info.color}">${info.glyph}</span>
      <span><b>${info.name}</b> — ${info.desc}</span></div>`).join('');
  return `<div class="overlay" data-action="close-overlay">
    <div class="overlay-panel help-panel" data-stop="1">
      <h2>How to Play</h2>
      <div class="help-cols">
        <div>
          <h3>The climb</h3>
          <p>Pick a ledge on the map and climb twelve floors to the summit.
            Battles earn gold and a choice of new cards. Elites and treasure
            ledges carry relics. Rest sites heal or upgrade a card; shops sell
            cards, relics and potions, and will burn a card out of your deck
            for a fee. Death is permanent — the run ends where you fall.</p>
          <h3>Fighting</h3>
          <p>Each turn you draw 5 cards and gain 3 Energy. Click a card to play
            it; cards that need a target then ask you to click an enemy.
            The pill above each beast is its intent — what it will do when you
            end your turn. Block absorbs damage and melts away each turn.
            Keys <b>1–9</b> select cards, <b>E</b> ends the turn, <b>Esc</b> cancels.</p>
        </div>
        <div>
          <h3>Words the mountain uses</h3>
          ${statuses}
          <p class="help-note"><b>Exhaust</b> cards leave the fight after one use.
            <b>Retain</b> cards stay in hand at end of turn. Powers stay in
            effect for the whole fight. Upgraded cards carry a <b>+</b>.</p>
        </div>
      </div>
      <button type="button" class="btn btn-primary" data-action="close-overlay">Back</button>
    </div>
  </div>`;
}

function deckOverlay(state, overlay) {
  let title = 'Your Deck';
  let cards = state.run.deck;
  let action = null;
  if (overlay.kind === 'pile') {
    const c = state.combat;
    title = { draw: 'Draw Pile', discard: 'Discard Pile', exhaust: 'Exhausted' }[overlay.pile];
    cards = c ? { draw: c.draw, discard: c.discard, exhaust: c.exhaustPile }[overlay.pile] : [];
  } else if (overlay.kind === 'upgrade') {
    title = 'Choose a card to upgrade';
    cards = state.run.deck.filter((c) => !c.up);
    action = 'pick-upgrade';
  } else if (overlay.kind === 'remove') {
    title = `Choose a card to remove (${state.run.removeCost} gold)`;
    action = 'pick-remove';
  }
  const sorted = [...cards].sort((a, b) =>
    cardView(a.id, a.up).displayName.localeCompare(cardView(b.id, b.up).displayName));
  const grid = sorted.length
    ? sorted.map((inst, i) => cardHtml(inst, {
        small: true, action, index: i,
      })).join('')
    : '<p class="panel-sub">Nothing here.</p>';
  return `<div class="overlay" data-action="close-overlay">
    <div class="overlay-panel deck-panel" data-stop="1">
      <h2>${title} <span class="deck-count">(${cards.length})</span></h2>
      <div class="deck-grid">${grid}</div>
      <button type="button" class="btn btn-primary" data-action="close-overlay">
        ${action ? 'Cancel' : 'Close'}</button>
    </div>
  </div>`;
}

// ---------- root ----------

export function render(state, ui) {
  let screen = '';
  switch (state.screen) {
    case 'title': screen = titleScreen(state, ui); break;
    case 'map': screen = mapScreen(state); break;
    case 'combat': screen = combatScreen(state, ui); break;
    case 'reward': screen = rewardScreen(state); break;
    case 'rest': screen = restScreen(state); break;
    case 'shop': screen = shopScreen(state); break;
    case 'event': screen = eventScreen(state); break;
    case 'treasure': screen = treasureScreen(state); break;
    case 'victory': screen = endScreen(state, true); break;
    case 'defeat': screen = endScreen(state, false); break;
    default: screen = titleScreen(state, ui);
  }
  let overlay = '';
  if (state.overlay?.kind === 'help') overlay = helpOverlay();
  else if (state.overlay) overlay = deckOverlay(state, state.overlay);
  return `${topBar(state, ui)}<main class="stage">${screen}</main>${overlay}`;
}
