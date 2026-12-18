# ECLIPSE HAND — every trick the moon turns and trump rotates; on eclipse tricks the whole table inverts and low cards win: 600 illustrated cards (5 suits x 12 ranks x 3 finishes x 3 moon phases + 60 named specials), 24 rivals, 48 relics, 36 round events, 9 mechanics (rotating trump, suit chains, burn-to-draw, guard, poison, steal, moon phases + resonance, perfect trick, overkill spill)

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Ash9at/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Ash9at/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

An original trick-taking card game for the [make.fun](https://make.fun) "best card game" bounty
(`best-card-game-20261218-0000`).

## The hook

Every trick, **the moon turns and trump rotates** to the next of the 5 suits
(☾ Moon · ★ Star · ≋ Tide · ✿ Thorn · ◉ Eye). Trump cards get +6 power — but only until the
moon moves on. Every 5th trick is an **eclipse**: the whole table inverts (pale felt, black
sun, red corona, dark cards), **low power wins**, and the trump bonus becomes a curse that
raises your card. The 1s and 2s you were about to burn become your best weapons.

## What's in the game (all counts are real data in `game/src/data.js`)

- **600 illustrated cards** — 5 suits × 12 ranks × 3 finishes × 3 moon phases = 540, plus 60 named specials (20 names × 3 phases)
  (The First Eclipse, Corona Thief, Mirror Saint, Final Umbra, …), each with its own effect.
  Finishes matter: Plain doubles suit-chain power, Gilt heals 2 when it wins a trick,
  Void poisons the foe. Phases matter: Waxing +2 while trump, Full heals 1 on a win,
  Waning −3 power in an eclipse; same phase twice triggers phase resonance (+3 / −3).
- **24 rivals** on a portrait ladder, from Mira the Dealer past UMBRA to PENUMBRA, the Second Eclipse —
  each with a trait (poison, guard, stealing, eclipse power, hand-reading AI…) and a
  favoured suit their deck leans toward.
- **48 relics** — draft 1 of 3 after every rival you beat; they stack up the ladder.
- **36 round events** — Blood Moon, Frozen Trump, Venom Rain, The Table Turns… one twists
  every round.
- **9 mechanics** — rotating trump, suit chains, burn-to-draw, guard, poison ticks, steal,
  moon phases + phase resonance, perfect trick (margin 10+: guard + draw), overkill spill —
  plus the eclipse inversion itself.

## How to play

Open `game/index.html` in desktop Chrome (no network, no build step), or run
`node serve.ts` and visit http://localhost:8080.

- Click a card (or keys 1–9, arrows + Enter) to play it. Win tricks to deal damage
  (2 + half the power margin); empty the rival's life before yours runs out.
- **B** or right-click: burn-to-draw (discard a card, draw 2; 3 burns per round).
- **T**: The Turning Key relic jumps trump one suit, once per round.
- **C** collection (all 600 cards) · **L** rival ladder · **H** help.
- Screens: title, ladder, table (both hands face-up, moon dial, life totals), eclipse
  table, collection, relic draft, help, win screen, loss screen.

## Layout

- `game/` — the static game (`index.html` + `src/data.js`, `src/engine.js`,
  `src/render.js`, `src/main.js`, `src/style.css`). No dependencies, no network.
- `screenshots/` — 4 real renders: title, table, eclipse, 600-card collection
  (staging via `?shot=title|table|eclipse|collection`, see `shots.json`).
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `MAKEFUN_OUTPUT_DIR`
  (else `/output`) and writes `dossier.json` via the kit's `vendor/makefun-game.ts`.
- `?selftest=1` runs the rules checks in-page (counts, trump rotation, eclipse judging,
  burn/guard/steal, all 12 rival matches settling on autopilot).

MIT licensed; see `LICENSE`.
