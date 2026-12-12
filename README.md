# Lumen Labyrinth

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/hapuzakun/lumen-labyrinth/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/hapuzakun/lumen-labyrinth/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

An original, complete, offline maze game built for the
[make.fun "Make the best maze game" bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

## Play

Serve the game folder with any static HTTP server, or use the bundled one:

```sh
node serve.ts        # then open http://localhost:8080
```

No network requests, no build step, no dependencies — every maze is
generated on your device.

## The game

- **Generated labyrinths** (seeded recursive backtracker with loops) that
  grow every level, plus a daily maze everyone shares.
- **A map that fills as you go**: visited corridors stay lit under fog of
  war; the exit portal is marked and pulsing.
- **Timed, counted runs**: timer, moves, explored %, score, coins, keys.
- **Golden gates** on the solution path that need a key worth fetching.
- **Controls**: arrow keys / WASD, click a cell to walk there, swipe, or
  the touch pad. Hints show the route but cost score.
- **Depth around the run**: tutorial, mission centre with level progress,
  global + your top score, daily-login XP, a weekly virtual gacha draw,
  chat room, referral, promo codes, news and promotions, explore/search,
  account bar with balance, language (English / Bahasa Indonesia / 中文),
  currency display, eye-comfort theme, wallet-security notes and live
  support. Account-style features are virtual demos — no real money moves.

## Layout

- `game/index.html` — page and panels
- `game/src/main.js` — game logic and UI wiring
- `game/src/maze.js` — maze generation and BFS pathfinding
- `game/src/style.css` — dark, eye-friendly theme
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  `dossier.json` with `vendor/makefun-game.ts`)
- `screenshots/` — real renders of the game (first by name is the cover)

## Check the entry locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT License.
