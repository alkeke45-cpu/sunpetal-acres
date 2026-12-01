# Sunpetal Acres — best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/alkeke45-cpu/sunpetal-acres/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/alkeke45-cpu/sunpetal-acres/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A gardening game in four seasons: plant six crops on six different schedules
in four beds, water with the can in hand, pull weeds, shoo pests, and harvest
at the right moment — star crops pay double in their season. Water and soil
carry between days, rain waters free, and the year ends after 28 days or when
the three hearts are gone. Score is harvest value plus combo; the game-over
screen shows the final score, the harvest and the best combo.

## The game

- **Four beds, sixteen plots** — crops grow through five visible stages
  (seed, sprout, growing, nearly ripe, ready) and wilt if left unharvested.
- **Six crops, six schedules** — Lettuce (1 day, $6), Carrot (2 days, $12),
  Tomato (3 days, $22), Strawberry (2 days, $18, regrows once), Sunflower
  (3 days, $26), Pumpkin (4 days, $40). Each season stars two crops that pay
  double: Spring Lettuce & Strawberry, Summer Tomato & Sunflower, Autumn
  Carrot & Pumpkin.
- **Water and soil carry between days** — a crop only grows on a day that ends
  with enough moisture; rain waters every plot free; harvests drain fertility,
  compost feeds it back.
- **Pests and weeds** — aphids chew a stage off a crop a day (click to shoo,
  +5), weeds creep into empty plots (click to pull, +1 compost, +2).
- **Arcade shape** — SCORE top centre, three hearts and coins top-right,
  season and day top-left with the season calendar beside the beds; a day
  timer, an End Day button, and a game-over screen with final score, stars,
  harvest stats and best score.
- **Sound** — all synthesised WebAudio: water splash, plant plip, harvest
  arpeggio, pest buzz, weed pop, day chime. M mutes.

## Controls

- **Mouse** — the watering can follows the pointer; click a plot to plant the
  picked seed, water a thirsty crop, harvest a ready one, pull a weed, shoo a
  pest, or clear a wilted one. Click a seed pouch to pick it.
- **Keys 1–6** pick a seed · **N** ends the day · **C** compost mode ·
  **P** pause · **M** mute · **Space** start / play again.

## Files

- `game/` — the game, plain static files (ES modules, no library, no
  network). `src/` holds config, random, world, render, input, audio,
  shots, main — one clear job each.
- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` (vendored make.fun library), with a handover
  self-check that also verifies the four named shots match `shots.json` and
  that the game carries the garden systems.
- `shots.json` — the four staged screenshots: cover, watering, harvest, results.
- `serve.ts` — local static server for playtesting (`node serve.ts`, port 8080).

## How it was verified

Headless-browser playthrough (CDP, chrome-headless-shell) of a full
plant–water–harvest cycle plus the failure paths — see BUILD-REPORT.md for the
measured numbers. `node --check` passes on every game module; the handover
run writes a 494,084-byte dossier under the 1.5 MiB gate with 4 screenshots
under 256 KiB. All four screenshots are real renders of this code.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 to play it in desktop Chrome. No network
request is made by the game; all art is drawn in code and all sound is
synthesised — an original game, never a copy of a commercial one.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
