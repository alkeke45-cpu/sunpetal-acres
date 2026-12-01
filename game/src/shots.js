// The screenshot scenes behind ?shot=cover|water|harvest|results. Each one plays
// the real rules forward from a fresh world for a fixed number of days, steered
// by a simple gardener (harvest what is ready, shoo pests, pull weeds, plant
// empty plots with the season's star crops first, water everything thirsty),
// so every frame is what a real game looks like and the same seed always gives
// the same frame.
import { CROP_ORDER, SEASON_STARS, STAGE } from './config.js';
import { plotRect, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** One autopilot day: clear trouble and harvest first, then plant the freed plots. */
function tendDay(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.weed) world.pullWeed(i);
    if (plot.pest) world.shooPest(i);
    if (plot.stage === STAGE.WILTED) world.clearWilted(i);
    if (plot.crop !== null && plot.stage === STAGE.READY) world.harvestPlot(i);
    if (plot.crop !== null) world.waterPlot(i);
  }
  // Plant: star crops first, rotated by plot so the beds are not a monoculture.
  const stars = SEASON_STARS[state.season] || [];
  const order = [...stars, ...CROP_ORDER.filter((k) => !stars.includes(k))];
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop !== null || plot.weed) continue;
    const start = i % order.length;
    const rotated = [...order.slice(start), ...order.slice(0, start)];
    for (const cropKey of rotated) {
      if (state.seeds[cropKey] > 0) {
        world.plantPlot(i, cropKey);
        break;
      }
      if (world.buySeed(cropKey)) {
        world.plantPlot(i, cropKey);
        break;
      }
    }
  }
}

function runDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    tendDay(world);
    if (world.state.over) break;
    world.endDay();
  }
  tendDay(world);
}

/**
 * Dress the garden for a screenshot: plant whatever is empty, water, let one
 * day pass so the beds show every stage at once — and harvest nothing, so the
 * ready crops stay standing for the camera.
 */
function dressGarden(world) {
  const state = world.state;
  const stars = SEASON_STARS[state.season] || [];
  const order = [...stars, ...CROP_ORDER.filter((k) => !stars.includes(k))];
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop !== null || plot.weed) continue;
    const start = i % order.length;
    const rotated = [...order.slice(start), ...order.slice(0, start)];
    for (const cropKey of rotated) {
      if (state.seeds[cropKey] > 0) {
        world.plantPlot(i, cropKey);
        break;
      }
      if (world.buySeed(cropKey)) {
        world.plantPlot(i, cropKey);
        break;
      }
    }
    if (state.plots[i].crop !== null) world.waterPlot(i);
  }
  world.endDay();
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null) world.waterPlot(i);
  }
  // Stock two seeds of each crop for the camera: the pouches read as an
  // inventory, not an empty shelf.
  for (const cropKey of CROP_ORDER) {
    while (state.seeds[cropKey] < 2 && world.buySeed(cropKey)) {
      // Buy until the pouch holds two.
    }
  }
}

/** Set `world` to the named scene and return the screen, best score and UI to draw. */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'results') {
    runDays(world, 28);
    if (!state.over) {
      // A tidy gardener finishes the year; force the festival if the hearts held.
      while (!state.over) world.endDay();
    }
    return { screen: SCREEN_OVER, best: state.score, ui: { mouse: { x: -1, y: -1 }, selectedCrop: 'tomato', watering: false, popups: [] } };
  }
  if (name === 'harvest') {
    runDays(world, 6);
    dressGarden(world);
    // A healthy combo, and a harvest popup over a ready crop for the camera.
    state.combo = 5;
    state.bestCombo = 5;
    let ready = -1;
    for (let i = 0; i < state.plots.length; i += 1) {
      if (state.plots[i].stage === STAGE.READY) {
        ready = i;
        break;
      }
    }
    const r = plotRect(ready >= 0 ? ready : 5);
    return {
      screen: SCREEN_PLAY,
      best: state.score,
      ui: {
        mouse: { x: r.x + r.w / 2, y: r.y + r.h / 2 },
        selectedCrop: 'tomato',
        watering: false,
        popups: [{ x: r.x + r.w / 2, y: r.y + 6, text: '+$22', color: '#ffd94d', life: 0.9 }],
      },
    };
  }
  if (name === 'water') {
    runDays(world, 4);
    dressGarden(world);
    state.dayTime = 32;
    // One aphid on a tomato for the shot, and the can pouring on the next bed.
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      if (plot.crop === 'tomato' && plot.stage !== STAGE.READY && plot.stage !== STAGE.WILTED) {
        plot.pest = true;
        break;
      }
    }
    const r = plotRect(9);
    return {
      screen: SCREEN_PLAY,
      best: state.score,
      ui: {
        mouse: { x: r.x + r.w / 2, y: r.y + r.h / 2 },
        selectedCrop: 'tomato',
        watering: true,
        popups: [],
      },
    };
  }
  // Cover: the title over a garden four days grown, beds full at every stage.
  runDays(world, 3);
  dressGarden(world);
  state.dayTime = 18;
  return {
    screen: SCREEN_TITLE,
    best: 0,
    ui: { mouse: { x: -1, y: -1 }, selectedCrop: 'lettuce', watering: false, popups: [] },
  };
}
