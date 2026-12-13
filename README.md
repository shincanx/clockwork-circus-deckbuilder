# The Clockwork Circus — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/shincanx/clockwork-circus-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/shincanx/clockwork-circus-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Your clockwork troupe has wound itself rogue. As the Ringmaster, tour nine stops
of a branching route poster — show tents, the Strongman Ring, the Fortune Teller,
the Popcorn Stand, the Rest Wagon — drafting circus-act cards into your deck,
reading each performer's telegraphed intent, and spending Spotlight energy and
crowd Applause to survive. The road ends at the Grand Finale, where the Grand
Automaton conducts its last act.

**How it plays**

- Turn-based card combat: draw 5, spend Spotlight, click a card to perform it,
  click an enemy to target it. Enemy intent banners show the exact attack,
  defend, buff or debuff coming next — plan your Block around them.
- 24 acts to draft (Juggling Knives, Human Cannonball, Encore!, Dropped Anvil…),
  with synergies: Applause boosts your next attack, Dazzle makes enemies take
  +50% damage, Tangle weakens them, Rust eats their gears each turn.
- Between fights: choose 1 of 3 reward cards, buy acts and healing at the
  Popcorn Stand, rest or upgrade a card in the Rest Wagon, gamble with the
  Fortune Teller, and collect relics from elite Strongman Ring wins.
- A full run is 9 stops ending in a boss fight; win and lose screens close the
  show. Every run is seeded (`?seed=42`), so the same seed is the same show.

**Controls** — mouse: click cards, enemies and map stops. Keys: `1`–`9` play a
card, `E` ends the turn, `Tab` switches target, `D` views your deck.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

The game is static files under `game/` with no build step and no network
requests; any static HTTP server works. `main.ts` (Node 22) hands the entry in:
it copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
with the vendored make.fun library.

Source layout: `game/src/cards.js` (the act catalogue), `enemies.js` (the rogue
troupe and their intent patterns), `map.js` (the route poster), `combat.js`
(turns, statuses, intents resolving), `render.js` (all canvas drawing),
`main.js` (screens and input), `audio.js` (synthesized calliope bleeps).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
