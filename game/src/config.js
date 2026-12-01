// Sunpetal Acres — every tuning number, crop, season and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// One fixed simulation step: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// A day lasts this long in real seconds; the player may end it early.
export const DAY_SECONDS = 60;
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 28 days = one year

export const START_HEARTS = 3;
export const START_COINS = 20;
export const START_SEEDS = 3;
export const START_COMPOST = 2;

// Growth stages every crop passes through. READY is the harvest window; a crop
// left ready for a whole day past its prime wilts.
export const STAGE = { SEED: 0, SPROUT: 1, GROWING: 2, NEAR: 3, READY: 4, WILTED: 5 };
export const STAGE_NAMES = ['seed', 'sprout', 'growing', 'nearly ripe', 'ready', 'wilted'];

// Moisture: watered soil holds it, sun and time drain it. A crop only grows on a
// day that ends with enough moisture left in its plot.
export const WATER = { perClick: 60, drainPerDay: 30, rainBonus: 45, growthNeeds: 30, dryWiltDays: 2 };
export const SOIL = { start: 100, perHarvest: 20, weakBelow: 30, compostBoost: 40 };

// Six crops on six different schedules: the choice is what to plant now against
// what the season rewards. Each season stars two crops that pay double.
export const CROPS = {
  lettuce:    { name: 'Lettuce',    days: 1, value: 6,  seedCost: 2, seasons: [0],       regrows: false, color: '#7bc96f', fruit: '#a8e063' },
  carrot:     { name: 'Carrot',     days: 2, value: 12, seedCost: 3, seasons: [2],       regrows: false, color: '#e8823a', fruit: '#f2a65a' },
  tomato:     { name: 'Tomato',     days: 3, value: 22, seedCost: 5, seasons: [1],       regrows: false, color: '#d94f3d', fruit: '#ef6a52' },
  strawberry: { name: 'Strawberry', days: 2, value: 18, seedCost: 4, seasons: [0],       regrows: true,  color: '#e5486f', fruit: '#ff6b8a' },
  sunflower:  { name: 'Sunflower',  days: 3, value: 26, seedCost: 5, seasons: [1],       regrows: false, color: '#f2c230', fruit: '#ffd94d' },
  pumpkin:    { name: 'Pumpkin',    days: 4, value: 40, seedCost: 8, seasons: [2],       regrows: false, color: '#e07b28', fruit: '#f08c3a' },
};
export const CROP_ORDER = ['lettuce', 'carrot', 'tomato', 'strawberry', 'sunflower', 'pumpkin'];

// Winter stars nothing new: the greenhouse keeps the year honest, and the
// winter crop is whatever the player saved seed for.
export const SEASON_STARS = { 0: ['lettuce', 'strawberry'], 1: ['tomato', 'sunflower'], 2: ['carrot', 'pumpkin'], 3: [] };

// Pests and weeds: the garden's two troubles, both cleared with a click.
export const PEST = { chancePerCropPerDay: 0.22, eatPerDay: 1, shooPoints: 5 };
export const WEED = { chancePerEmptyPlotPerDay: 0.3, pullPoints: 2, compostYield: 1 };

// The garden: 4 beds of 4 plots. Beds are laid out 2 across, 2 down.
export const BEDS = { cols: 2, rows: 2, plotsPerBedCols: 4, plotsPerBedRows: 1, plot: 96, gap: 14, bedGap: 26 };
export const GARDEN = { x: 24, y: 84, width: 940, height: 470 };
export const CALENDAR = { x: 992, y: 84, width: 264, height: 250 };
export const TOOLBAR = { x: 24, y: 576, width: 1232, height: 128 };

export const PALETTE = {
  sky: '#a8d8ea',
  skyWarm: '#f6d9a0',
  grass: '#8fce6e',
  grassDark: '#79bd5c',
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilWet: '#4e3a24',
  bed: '#7a5233',
  bedEdge: '#5d3d24',
  panel: '#fff8e7',
  panelEdge: '#d9c48f',
  ink: '#3a2c1c',
  muted: '#7a6a52',
  gold: '#f2c230',
  red: '#d94f3d',
  green: '#4e9e4a',
  water: '#4fa8dd',
  white: '#fffdf6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunpetal-acres.best';
