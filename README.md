# SMASH STONE: One Charged Stone Shatters the House — Cava Sake Town Curling, 8 Ends, 16 Stones per End, 4 AI Shot Calls, 3 Difficulties, Sweep Physics, Hammer Rules

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/3dyulun/cava-curling-01/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/3dyulun/cava-curling-01/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Cava Sake Town Curling — 8 Ends, AI Skip, Sweep Physics, Smash Stone is a Three.js 3D curling game set on a sake town rink at dusk. The tuxedo cat team (Cava) faces the shark team over **8 ends** with **8 stones per team** per end. The **hammer** goes to the team that did not score in the previous end, so the hammer team throws last.

Features:

- **AI Skip** — the shark skip reads the house and calls Draw, Takeout, Guard or Freeze, at Easy, Normal or Hard difficulty from the menu screen.
- **Sweep Physics** — hold Sweep while your stone travels to cut friction and curl, with brooms scrubbing either side and ice spray particles over a bold brush trail.
- **Smash Stone** — once per match, hold to charge and arm a smash stone that blasts opponent stones off the button with a shockwave burst and slow motion.
- Drag aiming with a dotted curl trajectory, target ring and power bar; stone collisions, curl, end scoring and an end-by-end scoreboard results screen.
- Bilingual English and Chinese HUD: End, Hammer, Score and Sweep are always on screen.
- Bright top-down ice sheet filling the frame, vivid house rings, granite stones, sake storehouses, barrels, paper lanterns and noren banners framing the rink, with the Cava cat and shark mascots at the edges.

Code layout under `game/js/`: `physics.js` (friction, curl, collisions, scoring), `ai.js` (difficulty, shot calls, throw planning), `render.js` (scene, ice, house, town, stones, trail, particles), `audio.js` (WebAudio clack, sweep and smash sounds), `ui.js` (bilingual HUD, menu and results screens) and `main.js` (game flow, input, camera, screenshot staging via `?screen=cover`, `aim`, `smash`, `menu` or `results`).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
