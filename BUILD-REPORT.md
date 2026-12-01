# BUILD-REPORT — Sunpetal Acres r1 (best-gardening-game-20261201-2200)

Built 2026-12-01 ~22:07–23:00 UTC, in one session, all game code fresh.
Headless verification with chrome-headless-shell (Playwright cache) over CDP;
the local server was `node serve.ts --port 8080` on 127.0.0.1.

## Playtest (CDP driver, seed 7) — 21 checks, all passed

- Title → Space → `play`; click pouch 1 picks Lettuce; click plot 0 plants
  it (seeds 3 → 2); click again waters it (moisture 50 → 100).
- `N` ends day 1 → day 2; lettuce is READY after one watered day.
- Click harvests: coins 20 → 32 (spring star lettuce pays double, $12),
  score 22, combo ×1, harvest basket Lettuce ×1.
- `P` pauses and resumes; `M` mutes and unmutes.
- Forced wilt path: hearts set to 1, a wilted tomato forced on plot 1,
  click clears it → hearts 0, screen `over`, best score 22 saved to
  localStorage; Space restarts with score 0.
- Zero console errors, zero failed requests, zero external requests — the
  only URLs fetched were the 9 local files (index.html + 8 src modules).

## Bugs found by looking at the renders and the playtest, and fixed

1. Cover staging planted nothing: the autopilot planted before it harvested,
   so freed plots waited a day, and it always bought the cheapest seed first
   (a lettuce monoculture). Reordered to harvest-then-plant and rotate the
   planting preference by plot.
2. A wilted crop cleared with the last heart never ended the game: the
   game-over event was swallowed inside `clearWilted`/`endDay` and the click
   path never reached `endGame`. The event now propagates from `loseHeart`
   through `growCrop`/`endDay`/`clearWilted`, and the N key and End Day button
   go through one helper that ends the game on it. The playtest caught this;
   it is a real soft-lock a player could have hit.
3. Hearts and coins crowded each other in the top bar — re-spaced, and a
   small weather glyph added beside the day line (the sky sun was hidden
   behind the top bar in play).
4. Seed pouches read ×0 in every play shot (the autopilot buys only when
   planting). The staging now stocks two seeds of each crop for the camera.
5. Star thresholds were trivially beaten (350/800/1500 against a 28-day
   autopilot score of 37,732); raised to 1000/2500/5000.

## Screenshots (real renders of this code, 1280×720, JPEG q82)

- `1-cover.jpg` (59,977 B) — title over a garden four days grown: ready
  lettuce, tomato and sunflower with gold READY rings, sprouts and
  near-ripe crops behind the panel.
- `2-watering.jpg` (106,072 B) — Spring day 6, score 823, combo ×14: the
  watering can pouring on Bed C, droplets falling, two PEST! aphids on the
  beds, calendar on day 6, basket with 5 crops.
- `3-harvest.jpg` (107,203 B) — Summer day 8, score 2423, coins 517: ten
  ready crops with gold rings, +$22 popup, basket full (6 crops), combo ×5.
- `4-results.jpg` (45,490 B) — Harvest Festival, final score 37732, 3 stars,
  119 crops harvested, best combo ×119, 28 days gardened.

All four ≤ 256 KiB; `shots.json` matches the files on disk.

## Handover check

`MAKEFUN_OUTPUT_DIR=out node main.ts` — passed: "Sunpetal Acres handed in:
10 game entries, 4 screenshots, dossier 494,084 bytes, cover 0." Dossier
494,084 B is under the 1.5 MiB gate; all 4 screenshots under 256 KiB.
`node --check` passes on every game module; main.ts runs clean under Node 24
(type stripping).

## Balance, measured by the staging autopilot (perfect play, seed 7)

- Day 5 (cover): score 260, 6 harvested, hearts 3.
- Day 6 (watering): score 823, 14 harvested, combo ×14.
- Day 8 (harvest): score 2423, 27 harvested, coins 517.
- Day 28 (results): score 37,732, 119 harvested, best combo ×119, hearts 3.
  A human player scores far less; the combo is the arcade hook, and the
  three-star bar (5000) sits well below perfect play but above a casual year.

## What is NOT in this entry

No network calls, no library, no model calls, no audio files (all sound is
synthesised WebAudio), no copied art or assets — everything is drawn in code
for this competition. The game was not submitted by this worker (hand-up only
if the transcript gate needs the parent to re-bundle: usage rows land only
after this run ends).

## Weakest points (honest)

- Crops are flat vector drawings; at 1280×720 the READY rings and labels do
  most of the readability work.
- Difficulty is one fixed 28-day curve; weather is a daily die roll, and the
  only long-term choice is which crop to plant against the season stars.
- No persistent progression beyond the local best score.
