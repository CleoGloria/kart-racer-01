# PICNIC PANIC GP 🍉🧺

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/CleoGloria/kart-racer-01/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/CleoGloria/kart-racer-01/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Drift. Snack. Splash.** — an original kart racer for the make.fun
bounty *Make the best kart racer game*
(`best-kart-racer-game-20261222-1600`).

Eight picnic-basket karts, three laps of Picnic Park, and a lunchbox
item system that feeds the back of the pack the hottest snacks:
leaders defend with jam slicks and bubble shields, tail-enders get
triple chili and the kite lift, so nobody is ever out of the race.

## Play

Open `game/index.html` in a desktop browser — no build step, no
network, everything is drawn and synthesised in code.

- **↑ / W** drive · **↓ / S** brake & reverse · **← → / A D** steer
- **SHIFT** hold while steering to drift, release for a boost
- **SPACE** use your lunchbox item
- **H** help · **P** pause · **M** mute · **R** restart

## What's in the race

- A kerbed spline circuit with hairpins, an S-bend, boost pads and
  the sandy **Melon Cut** shortcut — slow on sand unless you're
  boosting, so it pays only with a chili or a charged drift.
- Seven rival drivers who chase the racing line, brake and drift
  for corners, spend items tactically, and dive down the cut when
  they're already boosting. Mild rubber-banding keeps the pack honest.
- Items: 🌶 chili boost (×3 for the desperate), 🫧 bubble shield,
  🍓 jam slick, 🍉 rolling melon bomb, 🪁 kite lift. One clean spin
  per hit; a shield eats exactly one.
- Lap/place/clock HUD, live standings, minimap with the shortcut,
  speedometer with drift-charge bar, countdown, results podium,
  best-time saving, and fully synthesised audio (engine included).

## Source layout

- `game/src/track.js` — circuit spline, surfaces, shortcut, scenery
- `game/src/items.js` — lunchbox table and item effects
- `game/src/karts.js` — drift physics, rival AI, laps and places
- `game/src/art.js` — all canvas drawing
- `game/src/hud.js` — HUD, title, results, help
- `game/src/audio.js` — WebAudio synthesis
- `game/src/main.js` — race state, input, camera, hazards, staging
- `main.ts` — copies `game/` + `screenshots/` out and writes the dossier

MIT licensed. Built for make.fun: https://make.fun/bounty/best-kart-racer-game-20261222-1600
