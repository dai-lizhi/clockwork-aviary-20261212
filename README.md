# The Clockwork Aviary

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dai-lizhi/clockwork-aviary-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dai-lizhi/clockwork-aviary-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![Referral](https://make.fun/badge/referral/x88ww8ma)](https://make.fun/r/x88ww8ma)

A complete, original **roguelike deckbuilder** for the make.fun bounty
**best-roguelike-deckbuilder-game-20261212-1600** ("Make the best roguelike
deckbuilder game"). Vanilla JavaScript, no libraries, no network — every file
the page loads lives under `game/`, all art is inline SVG drawn from
primitives, and every sound is synthesized with WebAudio.

You are the **Keeper** of a brass tower of mechanical birds. Climb **13 floors**
of branching roosts, build your deck card by card, read every enemy's
**intent** before it acts — and silence **The Chrono-Owl** at the top before it
winds your heart down.

## The run

- **Branching map** — each floor offers a choice of rooms: battles, elites
  (relic guardians), shops, rest sites, mystery events, and the boss crowning
  floor 13. A rest site always waits before the Owl.
- **Turn-based card combat** — draw 5, spend **3 Energy**, discard the rest.
  Draw / discard / exhaust piles, Block, Strength, Vulnerable, Weak, Rust
  (poison) and Thorns all interact; enemy intents (⚔ damage, ⬢ block, ▲ buff,
  ✦ hex) are telegraphed so every turn is a planning problem.
- **Deckbuilding** — win a battle, choose **1 of 3 cards** (or skip to stay
  lean). 24 cards across attacks, skills and powers, every one upgradeable.
- **Relics & economy** — 10 relics bend the rules (extra draw, free first card,
  thorns, gold…); shops sell cards, relics and card removal; rest sites heal
  30% or upgrade a card; events gamble, forge and bless.
- **Nine clockwork enemies** — Cog Wasps, Rust Hounds, Boiler Toads, Mirror
  Magpies, Bell Gargoyles, Loom Spiders, two elites and the Chrono-Owl, each
  with its own move set and intent labels.
- Seeded runs (`?seed=`), damage numbers, battle log, deck viewer, help
  overlay, victory/defeat stats, synthesized sound with mute.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder
(`node serve.ts`, then http://localhost:8080). No network requests are made.

| Control | What it does |
| --- | --- |
| Click a glowing room | Climb to that room |
| Click a card | Play it (attacks then ask for a target) |
| 1–9 | Play the card in that hand slot |
| Enter / Space | End turn — enemies act on their intents |
| Esc | Cancel targeting / close overlay |
| H / M | Help / mute |

## Screenshots

Real renders of the game's own code, staged through `?shot=` with seed 7
(see `shots.json` for the exact URLs):

| Shot | Scene |
| --- | --- |
| `1-battle.jpg` | Floor 5 battle — 7-card hand, 3/3 Energy, deck piles, two telegraphed intents |
| `2-map.jpg` | The branching tower map, mid-climb, next rooms glowing |
| `3-reward.jpg` | Elite felled — gold, a relic, and a choice of 3 cards |
| `4-boss.jpg` | Floor 13 — The Chrono-Owl, vulnerable, winding its heart |

## How it is built

```
game/
  index.html      the page (loads style.css + src/main.js, nothing else)
  style.css       brass, teal glass and lamplight
  src/data.js     24 cards, 9 enemies, 10 relics, 4 events — all data, no logic
  src/state.js    the run: keeper, deck, gold, relics, branching map generator
  src/battle.js   combat engine: draw/energy/play/discard, intents, statuses
  src/art.js      original inline-SVG creatures (keeper, enemies, tower)
  src/render.js   every screen: title, map, battle, reward, shop, rest, event, endings
  src/sounds.js   WebAudio-synthesized effects, no audio files
  src/rng.js      seeded randomness — every run and screenshot is reproducible
  src/main.js     screen flow, clicks/keys, ?shot= screenshot staging
main.ts           hands game/ + screenshots/ to /output with dossier.json
vendor/           makefun-game.ts from the kit, unchanged
```

Verified by playing it: a greedy-AI simulation completes full 13-floor runs
through the same engine, and headless Chrome click-throughs (title → map →
battle → play cards → target → end turn → deck viewer) run with zero console
errors.
