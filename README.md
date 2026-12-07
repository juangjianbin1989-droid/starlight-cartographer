# Starlight Cartographer

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/juangjianbin1989-droid/starlight-cartographer/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/juangjianbin1989-droid/starlight-cartographer/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game, built for make.fun's
[“Make the best space exploration game” bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
It plays offline in a desktop browser from static files — no network requests,
keyboard and mouse.

## The mission

You pilot the survey skiff *Lantern* across a hand-placed star map, charting
nine unknown systems before your fuel and mission clock run out. Charting a
system reveals its planets; landing surveys earn Data, the resource that
scores. Deeper systems pay more but cost more fuel to reach — route planning
is the decision.

## How to play

- **Fly** with `WASD` / arrow keys — thrust has real drift and inertia.
  Click anywhere to set a survey target.
- **Scan** a planet with `E` (or the Scan button) when you are close: a scan
  ring expands, the planet is revealed, and the discovery is written to the
  log. Each planet type (Verdant, Ember, Frost, Ocean, Ruin) pays different
  Data.
- **Mind your fuel** — thrust and jumps burn it. Refuel only at Haven Station
  or the two fuel-depot systems. Run dry away from a depot and you are
  stranded.
- **Watch for Anomalies** — two hidden systems double your next survey — and
  a derelict station that will trade 30 Data for a full tank, once.
- Unvisited systems show as `?` until you scan from an adjacent system.

Keys: `WASD` / arrows thrust, `E` scan, `P` pause, `M` mute, `R` restart.

## Play it

```sh
node serve.ts
# then open http://localhost:8080
```

## Files

- `game/` — the game itself (static files, no build step)
- `screenshots/` — real renders of the game
- `main.ts` — hands game/ + screenshots/ to make.fun and writes dossier.json
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
