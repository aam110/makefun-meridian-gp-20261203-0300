# Meridian Grand Prix — 5 circuits, 12 rivals, 3 championships

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/aam110/makefun-meridian-gp-20261203-0300/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/aam110/makefun-meridian-gp-20261203-0300/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A top-down 2D grand prix racer for the make.fun bounty — https://make.fun/bounty/best-racing-game-20261202-2000

Race 5 named circuits — Meridian Bay, Ember Ridge, Neon Harbor (night rain), Dune Valley, Frostpine — against 12 named rivals (Vega Storm, Kira Tanaka, Marco Bellini, Ada Kowalski, Felix Duarte, Noor Haddad, Sven Lindqvist, Rosa Mendes, Tomás Ferreira, Hana Sato, Ivan Petrov, Zara Ahmed) across 3 championships (Rookie Cup, Pro Series, Grand Championship) with a points table and standings.

## How to play

- **Arrows / WASD** — drive · **Space** — Nitro · **2** — Shield · **3** — Repair
- **P** — pause · **M** — sound on/off · **Enter** — start from the menu
- Brake early into the named hairpins, ride the boost pads, dodge the oil slicks, and use the slipstream to stay in the pack — the rivals rubber-band, so the field stays close for the whole race.
- Pick a championship and a circuit on the menu, then race 3 laps. Finish in the points to climb the championship standings.

## What is in the game

- `game/src/tracks.js` — 5 circuits: centreline, corners, boost pads, oil slicks, checkpoints
- `game/src/cars.js` — player car + 12 rivals + rubber-band AI
- `game/src/render.js` — canvas drawing: terrain, track, kerbs, cars, light, smoke, rain
- `game/src/hud.js` — side panel: position tower, lap, speed, minimap, sectors, gaps, standings
- `game/src/audio.js` — WebAudio engine / skid / pickup sounds
- `game/src/shots.js` — the 4 staged screenshot states (`?shot=cover|start|night|ridge`)
- `game/src/main.js` — boot, game loop, physics, lap counting, race flow

All art is procedural Canvas 2D and all sound is WebAudio oscillators — no external assets, no network. Open `game/index.html` in a desktop browser and play.
