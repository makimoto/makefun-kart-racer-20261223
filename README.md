# makefun-kart-racer-20261223
[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/makimoto/makefun-kart-racer-20261223/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/makimoto/makefun-kart-racer-20261223/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**SUNSET DOCKS GP — Harbour Kart Rush** — an original pseudo-3D chase-view
kart racer in plain JavaScript + Canvas 2D (no engine, no libraries, no
network). Eight karts race 3 laps of a working container harbour at sunset:
gantry cranes, stacked containers, a lighthouse and the sea.

- **Grid start** with 3-2-1 lights; a clean launch matters.
- **Drift-boost**: hold drift into a curve to charge blue sparks, then
  orange — release for a mini-turbo with flames and a speed jump.
- **Items** from glowing crates on the racing line (one held at a time,
  named in the HUD slot): **Pepper Turbo** (boost), **Firework** (homing
  spark — the kart ahead spins exactly once), **Oil Drum** (a slick that
  spins whoever touches it, exactly once). AI karts pick up and use the
  same items, and drop rates favour karts running 5th or lower, so
  comebacks stay live.
- **Pier shortcut**: on the hairpin, a gap in the barriers leads onto
  firm pier planks that cut the hairpin tip — faster if you hold the
  narrow line, and shown as a chord on the minimap.
- Permanent HUD: position, lap counter, item slot, speed and a minimap
  with the whole field. Finish crossing shows the results panel with
  lap times.

Controls: Arrows / WASD drive · Shift or Space drift · E or Enter use
item. Sounds are WebAudio synth only (engine, drift screech, boost,
firework pop, spin sting, countdown, fanfare).

## Run it

```
MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
node serve.ts                          # serve ./game on http://127.0.0.1:8080
```

Deterministic screenshot states: `?shot=1` (grid), `?shot=2` (drift +
items), `?shot=3` (firework spin on the final lap), `?shot=4` (finish
1st + results); each is a real in-race frame with the full HUD and sets
`window.__shotReady` when settled.

## Layout

`game/src/` is split one job per file: `config` (laps, item weights,
timings), `track` (the harbour circuit + pier band + minimap outline),
`physics` (speed, drift charge, off-road, spin-once), `ai` (racing
lines, rubber-banding, AI item use), `items` (crates, the three items,
projectiles and slicks), `render-road` (pseudo-3D road, scenery,
gantry, crates), `render-karts` (kart sprites and states),
`render-hud` (position, lap, item slot, speed, minimap, banners,
results), `audio` (synth sounds), `input` (keyboard), `shots`
(staged screenshot scenes), `main` (race orchestration).
