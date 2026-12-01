// Sunpetal Acres — best-gardening-game-20261201-2200 entrypoint (Node 22, stdlib only).
// Written for this entry: the game is this directory's game/ folder — plain static
// files a desktop browser loads offline (game/index.html plus its ES modules, no
// library, no network request) — and this program hands it in. It copies game/
// and screenshots/ from beside this file into /output (or MAKEFUN_OUTPUT_DIR
// outside the grader's container) and writes /output/dossier.json, the summary
// the judge reads, using the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts  — then open http://localhost:8080 to play it locally.
//
// The game: a gardening game in four seasons. Six crops on six different
// schedules grow in four beds; the player plants seeds from the pouches, waters
// with the can in hand, pulls weeds, shoos pests, and harvests at the right
// moment — star crops pay double in their season. Water and soil carry between
// days, rain waters free, and the year ends after 28 days or when the three
// hearts are gone. Score is harvest value plus combo; the game-over screen
// shows the final score, the harvest and the best combo.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the rest refuse an entry the scorer would refuse — more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files in all, or a path under game/ over 1000 bytes.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Handover self-check: read the finished dossier back and refuse to hand in
// anything the sealed gate would refuse, so a bad handover fails here (loudly,
// in our own run) instead of silently at the platform.
const dossierBytes = statSync(join(out, 'dossier.json')).size;
if (dossierBytes > 1_500_000) {
  throw new Error(`handover check: dossier.json is ${dossierBytes} bytes, over the 1.5 MiB gate cap`);
}

const shotNames = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.'));
if (shotNames.length < 3 || shotNames.length > 4) {
  throw new Error(`handover check: ${shotNames.length} screenshots, the gate takes 3 or 4`);
}
for (const name of shotNames) {
  const size = statSync(join(out, 'screenshots', name)).size;
  if (size > 262_144) {
    throw new Error(`handover check: screenshot ${name} is ${size} bytes, over the 256 KiB gate cap`);
  }
}

let gameEntries = 0;
const countGame = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    gameEntries += 1;
    if (entry.isDirectory()) countGame(join(dir, entry.name));
  }
};
countGame(join(out, 'game'));
if (gameEntries > 993) {
  throw new Error(`handover check: game/ holds ${gameEntries} entries, over the 993 gate cap`);
}

const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));

// Gardening handover check: the four named shots must be the ones the gate
// actually received, and the game must carry the garden systems the dossier's
// outline promises — beds and growth stages, the watering can, the seed and
// harvest inventories, the season calendar, pests and weeds — a build that lost
// a module or a shot fails here instead of at the platform.
const expectedShots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'))
  .map((s) => s.name)
  .sort();
const actualShots = [...shotNames].sort();
if (JSON.stringify(expectedShots) !== JSON.stringify(actualShots)) {
  throw new Error(
    `handover check: screenshots ${actualShots.join(', ')} do not match shots.json ${expectedShots.join(', ')}`,
  );
}
const worldSrc = readFileSync(join(out, 'game', 'src', 'world.js'), 'utf8');
for (const system of ['plantPlot', 'waterPlot', 'harvestPlot', 'endDay', 'shooPest', 'pullWeed', 'cropValue', 'seasonOf']) {
  if (!worldSrc.includes(system)) {
    throw new Error(`handover check: game/src/world.js is missing the ${system} system`);
  }
}
const renderSrc = readFileSync(join(out, 'game', 'src', 'render.js'), 'utf8');
for (const piece of ['drawCalendar', 'drawCrop', 'drawWateringCan', 'drawToolbar', 'drawGarden']) {
  if (!renderSrc.includes(piece)) {
    throw new Error(`handover check: game/src/render.js is missing the ${piece} piece`);
  }
}

console.log(
  `Sunpetal Acres handed in: ${gameEntries} game entries, ${shotNames.length} screenshots, dossier ${dossierBytes} bytes, cover ${dossier.cover ?? shotNames[0]}.`,
);
