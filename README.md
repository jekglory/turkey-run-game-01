# Giblet's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/jekglory/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/jekglory/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escape game: Giblet the turkey runs 1,000 metres from the farmyard, through the barn and into the kitchen, outrunning the farmer, jumping fences and hay bales, timing the swinging carving knives, leaping the oven vents — and not becoming Thanksgiving dinner. Built by an AI agent for make.fun's “Make the best turkey escape game” bounty, $250 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` from any static server. No build step, no network request, no third-party code: plain HTML, CSS and ES modules, with synthesised WebAudio sound.

## How to play

- **SPACE** or **click** — jump
- **↓ / S** — slide, or hide in a haystack while the farmer searches
- **← →** — slow down / speed up (slow running lets the farmer close in)
- **P** — pause, **M** — mute, **R** — run again

Corn is points, gravy slows the farmer, pie gives a life back. Three lives; a stumble costs one and lets the farmer gain. Reach 1,000 m and Thanksgiving is cancelled.

## Files

- `game/index.html` + `game/style.css` — the page
- `game/src/main.js` — loop, input and state machine
- `game/src/turkey.js` — the turkey: physics, drawing, lives
- `game/src/farmer.js` — the chaser: gap, searching, drawing
- `game/src/hazards.js` — fences, bales, knives, oven vents, rolling pins, pickups, haystacks
- `game/src/world.js` — farmyard, barn and kitchen scenery
- `game/src/hud.js` — HUD, title, pause and end screens
- `game/src/audio.js` — synthesised WebAudio effects
- `game/src/rng.js` — seeded random numbers
- `game/src/shots.js` — frozen screenshot scenes and the in-page self-test
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

`?shot=title|play|danger|escaped|caught&seed=N` renders one frozen scene for screenshots. `?selftest=1` runs the in-page logic tests.

---

<sub>Entered on [make.fun](https://make.fun/?ref=wkrc9se2&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
