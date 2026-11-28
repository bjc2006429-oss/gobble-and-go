# gobble-and-go

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=gobble-and-go)
[![rank](https://make.fun/badge/turkey-run-game-01/bjc2006429-oss/gobble-and-go/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=gobble-and-go)
[![reward](https://make.fun/badge/turkey-run-game-01/bjc2006429-oss/gobble-and-go/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=gobble-and-go)

**GOBBLE & GO — The Great Thanksgiving Escape**: a turkey runner in a desktop browser. Giblet the turkey has 1000 metres to run — from the farmyard, through the barnyard, and out of the kitchen past the oven — with Farmer Jed on his tail the whole way. Outrun the farmer, jump the hay bales and fences, duck the washing lines, dodge the falling carving knives, and grab corn and pumpkin pie to buy yourself distance. Get caught and you're dinner; reach the forest gate and you're free.

## How it plays

- **Sprint and slow**: hold → / D to sprint (the farmer falls behind, but obstacles come faster); hold ← / A to slow down (the farmer gains). The farmer gap in metres is live in the HUD — under 15 m and the banner warns "HE'S RIGHT BEHIND YOU!".
- **Jump and duck**: ↑ / W / Space (or click) jumps hay bales, fences, puddles and the oven; ↓ / S ducks under washing lines and thrown knives. A stumble costs a life and 25 m of gap; three lives.
- **Pickups**: corn +10 points and +8 m of gap, pumpkin pie +25 points and +12 m. A near-miss on an obstacle is +5.
- **Three stages, one run**: Farmyard (0–350 m), Barnyard (350–700 m — washing lines, thrown knives, falling knives, pie), Kitchen (700–1000 m — the big glowing oven, knives falling thick, the forest gate visible from 950 m). Score is 1 point per metre plus pickups, 100 per stage change, and an escape bonus (100 per life left plus 5 per second under 3:00).
- **Screens**: animated title with the chase in miniature, play with HUD (score, stage, distance bar, farmer gap, hearts), pause (P / Esc), caught ("CAUGHT FOR DINNER") and escaped ("ESCAPED! FREE AT LAST"), both with restart. Best score and best distance are saved in localStorage.
- **Sound**: fully synthesised WebAudio — gobbles, jump, corn, pie, stumble, stage jingles, caught and escaped stings. M to mute.

## Run it

Static files, no network, no build step:

```sh
node serve.ts        # then open http://localhost:8080
```

or open `game/index.html` directly from any static server. Desktop keyboard + mouse.

Screenshots are staged deterministically for the dossier: `game/index.html?shot=start|play|end|escaped&seed=1` (see `shots.json`).

## Files

| File | Job |
| --- | --- |
| `game/index.html` | The 1280×720 stage, nothing else |
| `game/src/main.js` | Boot, game loop, screens, shot staging |
| `game/src/config.js` | Tuning, stages, palette |
| `game/src/world.js` | Simulation: turkey, farmer, obstacles, knives, pickups, scoring |
| `game/src/render.js` | All drawing: farmyard, barnyard, kitchen, turkey, farmer, HUD, panels |
| `game/src/input.js` | Keyboard + mouse |
| `game/src/audio.js` | WebAudio sound effects |
| `game/src/random.js` | Seeded RNG (deterministic runs) |
| `game/src/shots.js` | Screenshot staging + autopilot |
| `main.ts` | Builds `dossier.json` from `game/` and `screenshots/` (Node 22, stdlib only) |

## Verification

- Simulated autopilot (seed 1): title stages, play reaches the kitchen alive with 3 lives, reckless play is caught at ~86 m, and a full run escapes at 1000 m — the game is winnable, not a death march.
- Four screenshots taken in headless Chromium at 1280×720 and inspected: title, kitchen gameplay with HUD, caught, escaped.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` builds `dossier.json` cleanly (exit 0, no gate refusals): 9 source files, 52,079 bytes; 4 screenshots, each under 256 KiB.

<sub>Entered on [make.fun](https://make.fun/?ref=wjabc6q2&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
