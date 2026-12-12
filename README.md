# EMBERFOLD

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/muskabc/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/muskabc/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder of paper and fire. You are the kiln-keeper, climbing a
folding-paper volcano whose slopes are patrolled by origami beasts. Crease your
deck into a weapon, read what each beast intends to do next, gather relics from
elites and quiet ledges, and fold the summit shut — before Vesskar, the Summit
Fold, unfolds you. Death is permanent; the mountain keeps every crease.

![Mid-climb combat: a fanned hand, the energy orb, and two paper beasts telegraphing their next moves](screenshots/1-combat.jpg)

## The climb

- **Twelve floors, branching ledges.** Battles, elites, rest sites, shops,
  shrines with strange choices, a treasure ledge halfway up, and the boss
  alone at the top. The map shows the road ahead and the trail behind you.
- **38 folds to draft.** Attacks, skills and powers across common, uncommon
  and rare, every one upgradeable. Build around Scorched (+50% damage taken),
  Smolder (burning damage over time), Might, Grace, Briar, Hearthguard block
  retention, multi-hit flurries, an X-cost Thousand Cranes, and more.
- **Beasts with intentions.** Fourteen paper creatures — ash mice, a crane
  duelist, a kiln warden, a moth matriarch — each cycling its own move
  pattern, with the intended move and its numbers shown above its head.
  The summit dragon tears its own folds open at half health and gets meaner.
- **Relics and potions.** Fourteen relics that bend the rules (extra energy,
  a second heart, a feather that makes your first card free…) and six
  potions on your belt.
- **Seeded runs.** Type a seed on the title screen or pass `?seed=` in the
  address: the same seed folds the same mountain, every time.

## How to play

Pick a glowing ledge on the map to travel. In a fight you draw 5 cards and
gain 3 Energy each turn; click a card to play it, and if it needs a target,
click the beast. The pill above each enemy is its intent — plan your Block
around it. Win to earn gold and choose 1 of 3 new cards (or skip). Rest to
heal or upgrade a card; shop to buy cards, relics and potions or burn a card
out of your deck. Reach floor 12 and beat the summit fold to win the run.

Controls: mouse, or keys **1–9** to select cards, **E** to end the turn,
**Esc** to cancel. Click the draw/discard piles or the Deck button to inspect
your cards. Sound is synthesized live (no audio files) and can be muted from
the top bar.

Showcase scenes for screenshots: `?scene=combat&seed=7`, `?scene=map&seed=7`,
`?scene=reward&seed=7`, `?scene=boss&seed=7` — each loads a real mid-run state.

## Run it locally

The game is plain static files — no build step, no libraries, no network
requests. Serve the `game/` folder any way you like, for example:

```sh
node serve.ts   # then open the localhost address it prints
```

`main.ts` is the entry program: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun library.
Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Layout

- `game/index.html` — the page shell
- `game/style.css` — the paper-and-ember presentation
- `game/src/rng.js` — seeded random generator
- `game/src/cards.js` — the 38-card fold pool and upgrades
- `game/src/enemies.js` — paper beasts, move patterns, encounter tables
- `game/src/relics.js` — relics, potions and shrine events
- `game/src/mapgen.js` — the branching twelve-floor climb
- `game/src/engine.js` — run and combat rules (no DOM; fully simulatable)
- `game/src/view.js` — renders every screen from engine state
- `game/src/audio.js` — synthesized sound effects
- `game/src/main.js` — boot, input wiring, screenshot scenes
- `screenshots/` — real browser renders of the game
- `vendor/makefun-game.ts` — the make.fun dossier library, copied as-is

## License

MIT — see [LICENSE](LICENSE).
