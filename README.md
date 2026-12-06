[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![make.fun · rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Khamami13/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![make.fun · reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Khamami13/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Astraea — Chart the Veil

A complete 2D space exploration game, built for make.fun's **"Make the best space exploration game"** bounty ($175 in USDC). You are the cartographer-pilot of the survey ship *Astraea*, charting the Veil Reach: five star systems, fifteen planets, six sleeping Echo Relics — and one tank of fuel that has to carry you home.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit http://localhost:8080). No build step, no network — everything is plain static files.

| Key | Action |
| --- | --- |
| W / ↑ | Thrust (burns fuel) |
| A D / ← → | Steer |
| S / ↓ | Brake |
| E | Scan a nearby world or star |
| F | Land / dock / undock |
| Click | Select a planet or star (nav line + info card) |
| P | Pause |
| M | Sound on/off |
| R | Fly again after the end |

**Win:** chart all 5 systems (scan their stars), recover all 6 Echo Relics (scan a planet to locate one, then land on it), and dock at Hearth Station.

**Lose:** hull destroyed (asteroids, star heat, storms) — or fuel exhausted and left drifting adrift.

Fuel makes every route a decision: thrusting burns it, landing on icy worlds refines more, and Hearth Station refuels you — if you can get back. Relics change the next move: 2 relics tune the drive (fuel burn −35%), 4 double your scan range, all 6 wrap the hull in an Aegis Shield.

## What is in the game

- **A living map:** a seeded, procedurally built Reach — 5 systems with orbiting planets, two drifting asteroid belts, nebulae, and a parallax starfield. The same seed always builds the same Reach.
- **Thrust-and-drift flight:** inertia, braking, engine flame and particles you can see and feel.
- **Scanning that answers:** every scan reports what a world holds — minerals, fuel ice, storms, or a relic signature — and every finding lands in the Discovery Log.
- **A real economy of fuel, hull, minerals, relics and time:** the HUD shows all of them, the minimap shows the whole Reach, and the mission clock (Sol) keeps score honest.
- **Synthesised sound:** all tones are built with WebAudio — no audio files.
- **Original everything:** names, fiction, art drawn in code, and sound. Nothing copied from another game.

## Structure

`game/` is plain static files; `game/src/` is split into one file per job:

- `config.js` — tunable numbers and fiction constants
- `random.js` — seeded random source
- `world.js` — the Veil Reach: systems, planets, relics, asteroids, nebulae
- `ship.js` — thrust/drift physics, fuel, hull
- `input.js` — keyboard and mouse
- `scan.js` — scanning, findings, charting a system
- `log.js` — the discovery log
- `audio.js` — synthesised WebAudio sound
- `render.js` — all canvas drawing: space, ship, HUD, minimap, screens
- `main.js` — game state, the loop, docking, win/lose
- `shots.js` — screenshot scenes (`?shot=cover|scan|win`)

`main.ts` (repo root, Node 22, standard library only) hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
