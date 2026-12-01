// Keyboard and pointer input. Held keys steer nothing here — the garden is
// played with the pointer — but one-shot presses (start, pause, end day, tool
// keys) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice. Pointer moves and clicks
// are reported with their playfield coordinates.
import { CROP_ORDER } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;
export const ACTION_COMPOST = 16;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const END_DAY = new Set(['KeyN']);
const MUTE = new Set(['KeyM']);
const COMPOST = new Set(['KeyC']);
const SEED_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'];

export function createInput(canvas) {
  let actions = 0;
  let seedAction = -1;
  const mouse = { x: -1, y: -1, down: false, clicked: false, clickX: 0, clickY: 0 };

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (END_DAY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (COMPOST.has(event.code)) {
      if (!event.repeat) actions |= ACTION_COMPOST;
    } else if (SEED_KEYS.includes(event.code)) {
      seedAction = SEED_KEYS.indexOf(event.code);
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    mouse.down = false;
  });

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  });
  canvas.addEventListener('pointerup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.x = -1;
    mouse.y = -1;
    mouse.down = false;
  });

  return {
    mouse,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The seed pouch the player just picked with keys 1-6, or -1. */
    takeSeedPick() {
      const picked = seedAction;
      seedAction = -1;
      return picked;
    },
    /** The click since the last call, as playfield CSS pixels, or null. */
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    seedKey(index) {
      return CROP_ORDER[index];
    },
  };
}
