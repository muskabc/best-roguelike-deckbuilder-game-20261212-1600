// Builds the branching climb: twelve floors of paper ledges, from the ash
// flats at the bottom to the summit fold at the top. Every node knows its
// children on the floor above, and every route can reach the boss.

export const FLOORS = 12; // floors 0..11, boss alone on 11

const NODE_WEIGHTS = [
  ['battle', 46],
  ['event', 16],
  ['rest', 14],
  ['shop', 10],
  ['elite', 13],
];

export function generateMap(rng) {
  const floors = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    if (floor === FLOORS - 1) {
      floors.push([makeNode(floor, 0, 0.5, 'boss')]);
      continue;
    }
    if (floor === 0) {
      floors.push([0.22, 0.5, 0.78].map((x, i) => makeNode(floor, i, x, 'battle')));
      continue;
    }
    const count = rng.int(3, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0.5 : i / (count - 1);
      const x = 0.12 + spread * 0.76 + (rng.next() - 0.5) * 0.07;
      nodes.push(makeNode(floor, i, clamp(x, 0.08, 0.92), typeFor(rng, floor, i)));
    }
    floors.push(nodes);
  }

  // Wire each floor to the next: a node reaches the ledges nearest its own x,
  // then patch any orphan so no route dead-ends and nothing is unreachable.
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const here = floors[floor];
    const above = floors[floor + 1];
    for (const node of here) {
      const sorted = [...above].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      const reach = above.length === 1 ? 1 : rng.chance(0.55) ? 2 : 1;
      node.next = sorted.slice(0, reach).map((n) => n.id).sort();
    }
    for (const target of above) {
      const hasParent = here.some((n) => n.next.includes(target.id));
      if (!hasParent) {
        const nearest = [...here].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next = [...new Set([...nearest.next, target.id])].sort();
      }
    }
  }

  const byId = {};
  for (const floorNodes of floors) for (const node of floorNodes) byId[node.id] = node;
  return { floors, byId };
}

function makeNode(floor, index, x, type) {
  return { id: `f${floor}n${index}`, floor, index, x, type, next: [], visited: false };
}

function typeFor(rng, floor, index) {
  if (floor === 5 && index === 1) return 'treasure'; // one quiet ledge halfway up
  if (floor === FLOORS - 2) return 'rest'; // breathe before the summit
  let type = rng.weighted(NODE_WEIGHTS);
  if (type === 'elite' && floor < 3) type = 'battle';
  if (type === 'rest' && floor < 2) type = 'battle';
  return type;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export const NODE_LABELS = {
  battle: 'Battle',
  elite: 'Elite',
  rest: 'Rest Site',
  shop: 'Shop',
  event: 'Shrine',
  treasure: 'Treasure',
  boss: 'The Summit',
};
