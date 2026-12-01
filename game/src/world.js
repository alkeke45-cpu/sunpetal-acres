// Sunpetal Acres — the garden's rules and state, with no drawing and no browser
// in it: beds and plots, growth, moisture and soil, seasons and days, pests and
// weeds, the seed and harvest inventories, coins, score, hearts and the combo.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react (sound, announcements) without the world knowing about
// screens or sound. Nothing here allocates after createWorld returns.
import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_SECONDS, PEST, SEASONS, SEASON_STARS,
  SOIL, STAGE, START_COINS, START_COMPOST, START_HEARTS, START_SEEDS, TOTAL_DAYS,
  WATER, WEED,
} from './config.js';
import { pick } from './random.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_WILT = 8;
export const EVENT_PEST = 16;
export const EVENT_WEED = 32;
export const EVENT_DAY = 64;
export const EVENT_OVER = 128;
export const EVENT_SHOO = 256;
export const EVENT_BUY = 512;
export const EVENT_COMPOST = 1024;

export const WEATHER = { SUN: 'sun', RAIN: 'rain', CLOUD: 'cloud' };

/** Plot geometry: bed b (0..3), slot s (0..3) inside the bed. */
export function plotCount() {
  return BEDS.cols * BEDS.rows * BEDS.plotsPerBedCols * BEDS.plotsPerBedRows;
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < plotCount(); i += 1) {
    plots.push({
      crop: null, stage: STAGE.SEED, age: 0, readyDays: 0, dryDays: 0,
      moisture: 50, fertility: SOIL.start, weed: false, pest: false,
    });
  }
  const seeds = {};
  const harvest = {};
  for (const key of CROP_ORDER) {
    seeds[key] = START_SEEDS;
    harvest[key] = 0;
  }
  const state = {
    plots, seeds, harvest,
    score: 0, coins: START_COINS, hearts: START_HEARTS, combo: 0, bestCombo: 0,
    day: 1, season: 0, dayTime: 0, weather: WEATHER.SUN,
    compost: START_COMPOST, harvestedCount: 0, plantedCount: 0,
    wateredCount: 0, weedsPulled: 0, pestsShooed: 0, wiltedCount: 0,
    over: false, yearDone: false, lastHarvestValue: 0, lastHarvestName: '',
    message: '', messageTime: 0,
  };

  function seasonOf(day) {
    return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  }

  function isStarCrop(cropKey) {
    return (SEASON_STARS[state.season] || []).includes(cropKey);
  }

  function cropValue(cropKey) {
    const base = CROPS[cropKey].value;
    return isStarCrop(cropKey) ? base * 2 : base;
  }

  function reset() {
    for (const plot of plots) {
      plot.crop = null; plot.stage = STAGE.SEED; plot.age = 0; plot.readyDays = 0;
      plot.dryDays = 0; plot.moisture = 50; plot.fertility = SOIL.start;
      plot.weed = false; plot.pest = false;
    }
    for (const key of CROP_ORDER) {
      state.seeds[key] = START_SEEDS;
      state.harvest[key] = 0;
    }
    state.score = 0; state.coins = START_COINS; state.hearts = START_HEARTS;
    state.combo = 0; state.bestCombo = 0; state.day = 1; state.season = 0;
    state.dayTime = 0; state.weather = WEATHER.SUN; state.compost = START_COMPOST;
    state.harvestedCount = 0; state.plantedCount = 0; state.wateredCount = 0;
    state.weedsPulled = 0; state.pestsShooed = 0; state.wiltedCount = 0;
    state.over = false; state.yearDone = false; state.lastHarvestValue = 0;
    state.lastHarvestName = ''; state.message = ''; state.messageTime = 0;
  }

  function say(text) {
    state.message = text;
    state.messageTime = 3;
  }

  /** Plant the selected seed in an empty, weed-free plot. Returns an event flag. */
  function plantPlot(index, cropKey) {
    const plot = plots[index];
    if (!plot || plot.crop !== null || plot.weed) return 0;
    if (state.seeds[cropKey] <= 0) return 0;
    state.seeds[cropKey] -= 1;
    plot.crop = cropKey;
    plot.stage = STAGE.SEED;
    plot.age = 0; plot.readyDays = 0; plot.dryDays = 0; plot.pest = false;
    state.plantedCount += 1;
    say(`Planted ${CROPS[cropKey].name}.`);
    return EVENT_PLANT;
  }

  /** Water a plot: the can in hand, one click, soil drinks it at once. */
  function waterPlot(index) {
    const plot = plots[index];
    if (!plot || plot.crop === null) return 0;
    plot.moisture = Math.min(100, plot.moisture + WATER.perClick);
    plot.dryDays = 0;
    state.wateredCount += 1;
    return EVENT_WATER;
  }

  /** Harvest a ready crop: coins and score, the combo grows, strawberries regrow. */
  function harvestPlot(index) {
    const plot = plots[index];
    if (!plot || plot.crop === null || plot.stage !== STAGE.READY) return 0;
    const cropKey = plot.crop;
    const value = cropValue(cropKey);
    state.coins += value;
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    const points = value + (state.combo - 1) * 5;
    state.score += points;
    state.harvest[cropKey] += 1;
    state.harvestedCount += 1;
    state.lastHarvestValue = value;
    state.lastHarvestName = CROPS[cropKey].name;
    plot.fertility = Math.max(0, plot.fertility - SOIL.perHarvest);
    if (CROPS[cropKey].regrows) {
      plot.stage = STAGE.GROWING;
      plot.age = 0; plot.readyDays = 0;
      say(`${CROPS[cropKey].name} regrows — one more harvest coming.`);
    } else {
      plot.crop = null;
      plot.stage = STAGE.SEED;
      plot.age = 0; plot.readyDays = 0; plot.pest = false;
    }
    return EVENT_HARVEST;
  }

  /** Pull a weed from an empty plot: compost for the pile, a few points. */
  function pullWeed(index) {
    const plot = plots[index];
    if (!plot || !plot.weed) return 0;
    plot.weed = false;
    state.compost += WEED.compostYield;
    state.weedsPulled += 1;
    state.score += WEED.pullPoints;
    say('Weed pulled — +1 compost.');
    return EVENT_WEED;
  }

  /** Shoo a pest off a crop before it eats a stage. */
  function shooPest(index) {
    const plot = plots[index];
    if (!plot || !plot.pest) return 0;
    plot.pest = false;
    state.pestsShooed += 1;
    state.score += PEST.shooPoints;
    say('Pest shooed away!');
    return EVENT_SHOO;
  }

  /** Clear a wilted crop: it costs a heart, and the combo breaks. */
  function clearWilted(index) {
    const plot = plots[index];
    if (!plot || plot.stage !== STAGE.WILTED) return 0;
    plot.crop = null;
    plot.stage = STAGE.SEED;
    plot.age = 0; plot.readyDays = 0; plot.pest = false;
    return EVENT_WILT | loseHeart('A wilted crop cost a heart.');
  }

  function loseHeart(why) {
    state.hearts -= 1;
    state.combo = 0;
    state.wiltedCount += 1;
    say(why);
    if (state.hearts <= 0) {
      state.over = true;
      return EVENT_OVER;
    }
    return 0;
  }

  /** Buy one seed of a crop with coins (auto-buy when planting with none left). */
  function buySeed(cropKey) {
    const cost = CROPS[cropKey].seedCost;
    if (state.coins < cost) {
      say(`Need ${cost} coins for ${CROPS[cropKey].name} seed.`);
      return 0;
    }
    state.coins -= cost;
    state.seeds[cropKey] += 1;
    return EVENT_BUY;
  }

  /** Spread compost on a plot: fertility back up, growth unblocked. */
  function compostPlot(index) {
    const plot = plots[index];
    if (!plot || plot.crop === null || state.compost <= 0) return 0;
    if (plot.fertility >= SOIL.start) return 0;
    state.compost -= 1;
    plot.fertility = Math.min(SOIL.start, plot.fertility + SOIL.compostBoost);
    return EVENT_COMPOST;
  }

  function drawWeather() {
    const roll = random();
    if (roll < 0.25) return WEATHER.RAIN;
    if (roll < 0.55) return WEATHER.CLOUD;
    return WEATHER.SUN;
  }

  /** Grow one crop through its stages for the day that just ended. */
  function growCrop(plot) {
    if (plot.crop === null) return 0;
    const crop = CROPS[plot.crop];
    if (plot.stage === STAGE.WILTED) return 0;
    if (plot.stage === STAGE.READY) {
      plot.readyDays += 1;
      if (plot.readyDays >= 2) {
        plot.stage = STAGE.WILTED;
        return loseHeart(`${crop.name} wilted unharvested.`);
      }
      return 0;
    }
    if (plot.moisture < WATER.growthNeeds) {
      plot.dryDays += 1;
      if (plot.dryDays >= WATER.dryWiltDays) {
        plot.stage = STAGE.WILTED;
        return loseHeart(`${crop.name} dried out and wilted.`);
      }
      return 0;
    }
    plot.dryDays = 0;
    const fertile = plot.fertility >= SOIL.weakBelow;
    plot.age += fertile ? 1 : 0.5;
    const stageAt = Math.min(STAGE.READY, Math.floor((plot.age / crop.days) * STAGE.READY));
    plot.stage = Math.max(plot.stage, stageAt);
    if (plot.stage === STAGE.READY) plot.readyDays = 0;
    return 0;
  }

  /** Pests chew a stage off a crop they sit on; weeds creep into empty plots. */
  function spreadTrouble() {
    for (const plot of plots) {
      if (plot.crop !== null && plot.stage !== STAGE.WILTED && plot.stage !== STAGE.READY) {
        if (!plot.pest && random() < PEST.chancePerCropPerDay) plot.pest = true;
        if (plot.pest) {
          plot.stage = Math.max(STAGE.SEED, plot.stage - PEST.eatPerDay);
          plot.age = Math.max(0, plot.age - 1);
          if (plot.stage === STAGE.SEED) plot.pest = false;
        }
      } else if (plot.crop === null && !plot.weed && random() < WEED.chancePerEmptyPlotPerDay) {
        plot.weed = true;
      }
    }
  }

  /** End the day: rain waters, moisture drains, crops grow, trouble spreads. */
  function endDay() {
    let events = EVENT_DAY;
    for (const plot of plots) {
      if (state.weather === WEATHER.RAIN) {
        plot.moisture = Math.min(100, plot.moisture + WATER.rainBonus);
      }
      plot.moisture = Math.max(0, plot.moisture - WATER.drainPerDay);
      events |= growCrop(plot);
      if (state.over) break;
    }
    if (!state.over) spreadTrouble();
    state.day += 1;
    state.season = seasonOf(state.day);
    state.dayTime = 0;
    state.weather = drawWeather();
    if (state.day > TOTAL_DAYS) {
      state.yearDone = true;
      state.over = true;
      events |= EVENT_OVER;
      say('The year is done — what a garden!');
    } else {
      const starNames = (SEASON_STARS[state.season] || []).map((k) => CROPS[k].name).join(' & ');
      say(
        starNames
          ? `${SEASONS[state.season]}, day ${state.day}. Star crops pay double: ${starNames}.`
          : `${SEASONS[state.season]}, day ${state.day}.`,
      );
    }
    state.score += 10;
    return events;
  }

  /**
   * One fixed step. `action` is the player's current tool use for this step
   * (handled by the caller through the plot functions); the clock is what the
   * world owns: the day timer runs down and the day ends on its own.
   */
  function step(dt, autoEnd) {
    if (state.over) return 0;
    let events = 0;
    state.dayTime += dt;
    if (state.messageTime > 0) state.messageTime = Math.max(0, state.messageTime - dt);
    if (state.dayTime >= DAY_SECONDS && autoEnd) {
      events |= endDay();
    }
    return events;
  }

  reset();
  return {
    state, reset, step, endDay,
    plantPlot, waterPlot, harvestPlot, pullWeed, shooPest, clearWilted,
    buySeed, compostPlot, cropValue, isStarCrop, seasonOf,
  };
}
