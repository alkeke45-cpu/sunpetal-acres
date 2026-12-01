// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over. A click on a plot does the obvious thing for that
// plot: plant the picked seed, water a thirsty crop, harvest a ready one, pull
// a weed, shoo a pest, clear a wilted one.
//
// ?seed=N fixes the garden. ?shot=cover|water|harvest|results (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROP_ORDER, DAY_SECONDS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_HARVEST, EVENT_OVER, EVENT_PEST, EVENT_PLANT, EVENT_SHOO, EVENT_WATER, EVENT_WEED, EVENT_WILT } from './world.js';
import { ACTION_COMPOST, ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, endDayRect, plotRect, pointToPlot, pointToPouch } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

window.__gardenError = null;
window.addEventListener('error', (event) => {
  window.__gardenError = String(event.message || event.error || 'error');
});

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  try {
    const scene = stageShot(name, world);
    let painted = 0;
    function paint() {
      renderer.draw(world.state, scene.screen, scene.best, scene.ui);
      painted += 1;
      if (painted < 2) requestAnimationFrame(paint);
      else window.__shotReady = true;
    }
    requestAnimationFrame(paint);
  } catch (err) {
    window.__gardenError = String(err && err.message ? err.message : err);
  }
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let selectedCrop = 'lettuce';
  let compostMode = false;
  let wateringUntil = 0;
  const popups = [];
  const ui = { mouse: { x: -1, y: -1 }, selectedCrop, watering: false, popups };

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    selectedCrop = 'lettuce';
    compostMode = false;
    popups.length = 0;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Plant seeds, water the beds, harvest when ready.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    audio.over();
    announce(`Game over. Final score ${world.state.score}. Best ${best}.`);
  }

  /** Playfield coordinates (1280x720) from the pointer's CSS pixels. */
  function toField(cssX, cssY) {
    const ratio = window.devicePixelRatio || 1;
    const view = renderer.view;
    return {
      x: (cssX * ratio - view.x) / view.scale,
      y: (cssY * ratio - view.y) / view.scale,
    };
  }

  function popupAtPlot(index, text, color) {
    const r = plotRect(index);
    popups.push({ x: r.x + r.w / 2, y: r.y + 10, text, color, life: 1 });
  }

  function handlePlotClick(index) {
    const state = world.state;
    const plot = state.plots[index];
    if (!plot) return;
    if (compostMode) {
      const done = world.compostPlot(index);
      if (done) {
        compostMode = false;
        say('Compost spread — soil fed.');
      }
      return;
    }
    if (plot.weed) {
      if (world.pullWeed(index)) {
        audio.weed();
        popupAtPlot(index, '+2', '#e8f5d8');
      }
      return;
    }
    if (plot.pest) {
      if (world.shooPest(index)) {
        audio.pest();
        popupAtPlot(index, '+5', '#ffd94d');
      }
      return;
    }
    if (plot.stage === 5) {
      const ev = world.clearWilted(index);
      if (ev) {
        audio.wilt();
        if (ev & EVENT_OVER) endGame();
      }
      return;
    }
    if (plot.crop !== null && plot.stage === 4) {
      if (world.harvestPlot(index)) {
        audio.harvest();
        popupAtPlot(index, `+$${state.lastHarvestValue}`, '#ffd94d');
      }
      return;
    }
    if (plot.crop !== null) {
      if (world.waterPlot(index)) {
        audio.water();
        wateringUntil = performance.now() + 450;
      }
      return;
    }
    // Empty plot: plant the picked seed, buying one first when the pouch is empty.
    if (state.seeds[selectedCrop] <= 0) {
      const bought = world.buySeed(selectedCrop);
      if (!bought) return;
      audio.buy();
    }
    if (world.plantPlot(index, selectedCrop)) audio.plant();
  }

  function endDayNow() {
    const events = world.endDay();
    audio.dayEnd();
    if (events & EVENT_OVER) endGame();
  }

  function say(text) {
    world.state.message = text;
    world.state.messageTime = 3;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_END_DAY) {
      endDayNow();
    }
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      say(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_COMPOST) {
      compostMode = !compostMode;
      say(compostMode ? 'Compost mode: click a bed to feed its soil.' : 'Compost mode off.');
    }
    const picked = input.takeSeedPick();
    if (picked >= 0) {
      selectedCrop = CROP_ORDER[picked];
      say(`Picked ${selectedCrop} seed.`);
    }
    const click = input.takeClick();
    if (click !== null) {
      const f = toField(click.x, click.y);
      const b = endDayRect();
      if (f.x >= b.x && f.x < b.x + b.w && f.y >= b.y && f.y < b.y + b.h) {
        endDayNow();
        return;
      }
      const pouch = pointToPouch(f.x, f.y);
      if (pouch >= 0) {
        selectedCrop = CROP_ORDER[pouch];
        say(`Picked ${selectedCrop} seed.`);
        return;
      }
      const plot = pointToPlot(f.x, f.y);
      if (plot >= 0) handlePlotClick(plot);
    }
  }

  function react(events) {
    if (events & EVENT_DAY) audio.dayEnd();
    if (events & EVENT_WILT) audio.wilt();
    if (events & EVENT_PEST) audio.pest();
    if (events & EVENT_OVER) endGame();
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const events = world.step(STEP, true);
    react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // The pointer is the watering can: keep its playfield position fresh.
    const ratio = window.devicePixelRatio || 1;
    const view = renderer.view;
    ui.mouse.x = input.mouse.x < 0 ? -1 : (input.mouse.x * ratio - view.x) / view.scale;
    ui.mouse.y = input.mouse.y < 0 ? -1 : (input.mouse.y * ratio - view.y) / view.scale;
    ui.selectedCrop = selectedCrop;
    ui.watering = now < wateringUntil || (input.mouse.down && screen === SCREEN_PLAY);
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      popups[i].life -= 1 / 60;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, ui);
  }

  // Leaving the tab pauses a running game rather than letting a day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Debug handle for the maker's own playtests (not part of the game): the
  // world and the current screen, so a headless driver can drive days and
  // read state without poking at internals.
  window.__garden = {
    world,
    get screen() {
      return screen;
    },
    get best() {
      return best;
    },
  };

  announce('Sunpetal Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
