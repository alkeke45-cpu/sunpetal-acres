// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Every plant is drawn in code, recognisable at every
// stage; the beds are the hero and the panels stay tidy around them.
import { BEDS, CALENDAR, CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_SECONDS, FIELD, FONT, GARDEN, PALETTE, SEASONS, SEASON_STARS, STAGE, TOOLBAR, WATER } from './config.js';
import { WEATHER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Bed and plot geometry, shared with the pointer hit-test in main.js. */
export function bedRect(bed) {
  const bedW = BEDS.plotsPerBedCols * BEDS.plot + (BEDS.plotsPerBedCols - 1) * BEDS.gap + 24;
  const bedH = BEDS.plotsPerBedRows * BEDS.plot + 24;
  const col = bed % BEDS.cols;
  const row = Math.floor(bed / BEDS.cols);
  return {
    x: GARDEN.x + col * (bedW + BEDS.bedGap),
    y: GARDEN.y + 8 + row * (bedH + 34),
    w: bedW, h: bedH,
  };
}

export function plotRect(index) {
  const perBed = BEDS.plotsPerBedCols * BEDS.plotsPerBedRows;
  const bed = Math.floor(index / perBed);
  const slot = index % perBed;
  const b = bedRect(bed);
  const col = slot % BEDS.plotsPerBedCols;
  const row = Math.floor(slot / BEDS.plotsPerBedCols);
  return {
    x: b.x + 12 + col * (BEDS.plot + BEDS.gap),
    y: b.y + 12 + row * (BEDS.plot + BEDS.gap),
    w: BEDS.plot, h: BEDS.plot,
  };
}

/** Which plot, if any, a playfield point falls on. */
export function pointToPlot(x, y) {
  for (let i = 0; i < 16; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

/** Which seed pouch (0..5) a playfield point falls on, or -1. */
export function pointToPouch(x, y) {
  const pw = 108;
  const ph = 96;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const px = TOOLBAR.x + 16 + i * (pw + 10);
    const py = TOOLBAR.y + 16;
    if (x >= px && x < px + pw && y >= py && y < py + ph) return i;
  }
  return -1;
}

/** The End Day button's rectangle, for the pointer hit-test. */
export function endDayRect() {
  return { x: TOOLBAR.x + TOOLBAR.width - 216, y: TOOLBAR.y + 16, w: 200, h: 44 };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function panel(x, y, w, h) {
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
  }

  function heart(x, y, size, filled) {
    context.fillStyle = filled ? '#e5486f' : '#d8cdb8';
    context.beginPath();
    context.moveTo(x, y + size * 0.35);
    context.bezierCurveTo(x - size * 0.55, y - size * 0.25, x - size * 0.25, y - size * 0.6, x, y - size * 0.15);
    context.bezierCurveTo(x + size * 0.25, y - size * 0.6, x + size * 0.55, y - size * 0.25, x, y + size * 0.35);
    context.fill();
  }

  function coinIcon(x, y, r) {
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c8931a';
    context.lineWidth = 2;
    context.stroke();
    text('$', x, y + r * 0.55, Math.round(r * 1.1), '#8a6410', 'center', true);
  }

  function drawSky(state) {
    const season = state.season;
    const warm = season === 1 || season === 2;
    context.fillStyle = warm ? PALETTE.skyWarm : PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun or rain cloud, by today's weather.
    if (state.weather === WEATHER.RAIN) {
      context.fillStyle = '#8fa8b8';
      context.beginPath();
      context.ellipse(1140, 44, 90, 26, 0, 0, Math.PI * 2);
      context.ellipse(1090, 56, 60, 20, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.water;
      context.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        const rx = 1080 + i * 34;
        context.beginPath();
        context.moveTo(rx, 78);
        context.lineTo(rx - 6, 96);
        context.stroke();
      }
    } else {
      context.fillStyle = '#ffd94d';
      context.beginPath();
      context.arc(1150, 46, 30, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#f2c230';
      context.lineWidth = 4;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        context.beginPath();
        context.moveTo(1150 + Math.cos(a) * 38, 46 + Math.sin(a) * 38);
        context.lineTo(1150 + Math.cos(a) * 50, 46 + Math.sin(a) * 50);
        context.stroke();
      }
      if (state.weather === WEATHER.CLOUD) {
        context.fillStyle = 'rgba(255,255,255,0.85)';
        context.beginPath();
        context.ellipse(180, 40, 70, 18, 0, 0, Math.PI * 2);
        context.ellipse(230, 50, 50, 14, 0, 0, Math.PI * 2);
        context.fill();
      }
    }
    // Grass.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 64, FIELD.width, FIELD.height - 64);
    context.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 173) % FIELD.width;
      const gy = 420 + ((i * 97) % 280);
      context.fillRect(gx, gy, 26, 4);
    }
  }

  function drawTopBar(state) {
    context.fillStyle = 'rgba(58,44,28,0.92)';
    context.fillRect(0, 0, FIELD.width, 64);
    // Season and day, top-left: the round number of this arcade-shaped game.
    const dayInSeason = ((state.day - 1) % DAYS_PER_SEASON) + 1;
    text(`${SEASONS[state.season].toUpperCase()} · DAY ${dayInSeason} OF ${DAYS_PER_SEASON}`, 20, 26, 20, '#ffe9a8', 'left', true);
    text(`Day ${state.day} of ${28} · ${state.weather === WEATHER.RAIN ? 'Rain — free watering!' : state.weather === WEATHER.CLOUD ? 'Cloudy' : 'Sunny'}`, 20, 50, 14, '#d8cdb8');
    // Score, top-centre, big.
    text('SCORE', 640, 22, 14, '#d8cdb8', 'center', true);
    text(String(state.score), 640, 54, 32, '#ffffff', 'center', true);
    // Hearts and coins, top-right corner, with room to breathe.
    for (let i = 0; i < 3; i += 1) heart(1092 + i * 30, 26, 26, i < state.hearts);
    coinIcon(1198, 24, 13);
    text(String(state.coins), 1218, 30, 20, '#ffffff', 'left', true);
    // Today's weather, as a small glyph beside the day line.
    if (state.weather === WEATHER.RAIN) {
      context.strokeStyle = '#bfe3f5';
      context.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        const rx = 336 + i * 12;
        context.beginPath();
        context.moveTo(rx, 22);
        context.lineTo(rx - 3, 34);
        context.stroke();
      }
    } else if (state.weather === WEATHER.CLOUD) {
      context.fillStyle = '#e8eef2';
      context.beginPath();
      context.ellipse(348, 28, 16, 8, 0, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = '#ffd94d';
      context.beginPath();
      context.arc(348, 28, 9, 0, Math.PI * 2);
      context.fill();
    }
    // The day's clock: a thin bar under the top bar.
    const frac = Math.min(1, state.dayTime / DAY_SECONDS);
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.fillRect(0, 64, FIELD.width, 6);
    context.fillStyle = PALETTE.gold;
    context.fillRect(0, 64, FIELD.width * frac, 6);
  }

  function drawCalendar(state) {
    const { x, y, width, height } = CALENDAR;
    panel(x, y, width, height);
    text('SEASON CALENDAR', x + 14, y + 24, 15, PALETTE.ink, 'left', true);
    const cell = 28;
    const gap = 4;
    for (let s = 0; s < 4; s += 1) {
      const rowY = y + 40 + s * (cell + 8);
      text(SEASONS[s].slice(0, 3).toUpperCase(), x + 14, rowY + 20, 13, s === state.season ? PALETTE.ink : PALETTE.muted, 'left', true);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNum = s * DAYS_PER_SEASON + d + 1;
        const cx = x + 62 + d * (cell + gap);
        const isCurrent = dayNum === state.day;
        const isPast = dayNum < state.day;
        context.fillStyle = isCurrent ? PALETTE.gold : isPast ? '#cfe3b8' : '#efe6cf';
        roundRect(cx, rowY, cell, cell, 6);
        context.fill();
        if (isCurrent) {
          context.strokeStyle = '#8a6410';
          context.lineWidth = 2;
          context.stroke();
        }
        text(String(d + 1), cx + cell / 2, rowY + 20, 13, PALETTE.ink, 'center', isCurrent);
      }
    }
    const stars = SEASON_STARS[state.season] || [];
    text(
      stars.length > 0
        ? `★ ${stars.map((k) => CROPS[k].name).join(' & ')} pay double`
        : '★ Winter: plant what you saved',
      x + 14, y + height - 14, 13, '#8a6410', 'left', true,
    );
  }

  function drawCropIcon(cropKey, cx, cy, size) {
    const crop = CROPS[cropKey];
    if (cropKey === 'lettuce') {
      context.fillStyle = crop.color;
      context.beginPath();
      context.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#a8e063';
      context.beginPath();
      context.arc(cx - size * 0.14, cy - size * 0.1, size * 0.2, 0, Math.PI * 2);
      context.arc(cx + size * 0.16, cy + size * 0.08, size * 0.16, 0, Math.PI * 2);
      context.fill();
    } else if (cropKey === 'carrot') {
      context.fillStyle = '#5da24a';
      context.beginPath();
      context.moveTo(cx, cy - size * 0.4);
      context.lineTo(cx - size * 0.18, cy - size * 0.05);
      context.lineTo(cx + size * 0.18, cy - size * 0.05);
      context.closePath();
      context.fill();
      context.fillStyle = crop.color;
      context.beginPath();
      context.moveTo(cx - size * 0.2, cy - size * 0.05);
      context.lineTo(cx + size * 0.2, cy - size * 0.05);
      context.lineTo(cx, cy + size * 0.4);
      context.closePath();
      context.fill();
    } else if (cropKey === 'tomato') {
      context.fillStyle = '#5da24a';
      context.beginPath();
      context.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = crop.color;
      context.beginPath();
      context.arc(cx - size * 0.14, cy + size * 0.05, size * 0.16, 0, Math.PI * 2);
      context.arc(cx + size * 0.16, cy - size * 0.02, size * 0.16, 0, Math.PI * 2);
      context.fill();
    } else if (cropKey === 'strawberry') {
      context.fillStyle = '#5da24a';
      context.beginPath();
      context.arc(cx, cy, size * 0.3, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = crop.color;
      context.beginPath();
      context.moveTo(cx, cy + size * 0.28);
      context.bezierCurveTo(cx - size * 0.3, cy, cx - size * 0.12, cy - size * 0.22, cx, cy - size * 0.05);
      context.bezierCurveTo(cx + size * 0.12, cy - size * 0.22, cx + size * 0.3, cy, cx, cy + size * 0.28);
      context.fill();
    } else if (cropKey === 'sunflower') {
      context.fillStyle = crop.color;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        context.beginPath();
        context.ellipse(cx + Math.cos(a) * size * 0.26, cy + Math.sin(a) * size * 0.26, size * 0.16, size * 0.09, a, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = '#7a5233';
      context.beginPath();
      context.arc(cx, cy, size * 0.2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = crop.color;
      context.beginPath();
      context.ellipse(cx, cy + size * 0.06, size * 0.36, size * 0.3, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#c25e14';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(cx, cy - size * 0.2);
      context.quadraticCurveTo(cx + size * 0.1, cy - size * 0.32, cx + size * 0.16, cy - size * 0.2);
      context.stroke();
    }
  }

  function drawToolbar(state, selectedCrop) {
    const { x, y, width, height } = TOOLBAR;
    panel(x, y, width, height);
    text('SEED POUCHES — click or press 1–6 to pick, then click a bed to plant', x + 16, y + 15, 12, PALETTE.muted, 'left', true);
    const pw = 108;
    const ph = 96;
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      const crop = CROPS[key];
      const px = x + 16 + i * (pw + 10);
      const py = y + 16;
      const selected = selectedCrop === key;
      context.fillStyle = selected ? '#ffe9a8' : '#f3ead2';
      roundRect(px, py, pw, ph, 10);
      context.fill();
      context.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
      context.lineWidth = selected ? 3 : 2;
      context.stroke();
      drawCropIcon(key, px + pw / 2, py + 34, 44);
      text(crop.name, px + pw / 2, py + 66, 13, PALETTE.ink, 'center', true);
      text(`×${state.seeds[key]}  ·  $${crop.seedCost}`, px + pw / 2, py + 86, 12, state.seeds[key] > 0 ? PALETTE.muted : '#c0392b', 'center');
      text(String(i + 1), px + 8, py + 16, 11, PALETTE.muted);
    }
    // Harvest basket: what the season has paid so far.
    const bx = x + 16 + 6 * (pw + 10) + 8;
    text('HARVEST BASKET', bx, y + 15, 12, PALETTE.muted, 'left', true);
    let hx = bx;
    for (const key of CROP_ORDER) {
      if (state.harvest[key] > 0) {
        drawCropIcon(key, hx + 10, y + 44, 24);
        text(`×${state.harvest[key]}`, hx + 22, y + 49, 13, PALETTE.ink, 'left', true);
        hx += 44;
      }
    }
    if (state.harvestedCount === 0) text('Nothing yet — plant, water, harvest!', bx, y + 50, 13, PALETTE.muted);
    text(`Combo ×${state.combo}  ·  Best ×${state.bestCombo}`, bx, y + 78, 13, PALETTE.ink, 'left', true);
    text('W water · C compost · N end day · P pause · M mute', bx, y + 100, 12, PALETTE.muted);
    // End Day button.
    const b = endDayRect();
    context.fillStyle = '#4e9e4a';
    roundRect(b.x, b.y, b.w, b.h, 10);
    context.fill();
    text('END DAY  (N)', b.x + b.w / 2, b.y + 29, 16, '#ffffff', 'center', true);
  }

  function drawCrop(plot, rect) {
    const cx = rect.x + rect.w / 2;
    const ground = rect.y + rect.h - 14;
    const crop = CROPS[plot.crop];
    const stage = plot.stage;
    if (stage === STAGE.WILTED) {
      context.strokeStyle = '#8a6a3b';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx - 12, ground);
      context.quadraticCurveTo(cx - 18, ground - 18, cx - 26, ground - 8);
      context.moveTo(cx + 10, ground);
      context.quadraticCurveTo(cx + 16, ground - 14, cx + 24, ground - 6);
      context.stroke();
      text('✕', cx, ground - 26, 22, '#8a6a3b', 'center', true);
      return;
    }
    if (stage === STAGE.SEED) {
      context.fillStyle = '#3a2c1c';
      context.beginPath();
      context.arc(cx - 8, ground - 4, 3, 0, Math.PI * 2);
      context.arc(cx + 6, ground - 6, 3, 0, Math.PI * 2);
      context.arc(cx + 14, ground - 3, 3, 0, Math.PI * 2);
      context.fill();
      return;
    }
    const size = stage === STAGE.SPROUT ? 18 : stage === STAGE.GROWING ? 30 : stage === STAGE.NEAR ? 40 : 52;
    // Stem and leaves, growing with the stage.
    context.strokeStyle = '#4e9e4a';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx, ground);
    context.lineTo(cx, ground - size * 0.7);
    context.stroke();
    context.fillStyle = '#5da24a';
    context.beginPath();
    context.ellipse(cx - size * 0.28, ground - size * 0.35, size * 0.24, size * 0.12, -0.5, 0, Math.PI * 2);
    context.ellipse(cx + size * 0.28, ground - size * 0.45, size * 0.24, size * 0.12, 0.5, 0, Math.PI * 2);
    context.fill();
    if (stage === STAGE.SPROUT) return;
    // The crop itself, recognisable at every stage.
    const topY = ground - size * 0.7;
    if (plot.crop === 'lettuce') {
      context.fillStyle = stage === STAGE.READY ? crop.fruit : crop.color;
      context.beginPath();
      context.arc(cx, topY - size * 0.18, size * 0.42, 0, Math.PI * 2);
      context.fill();
    } else if (plot.crop === 'carrot') {
      context.fillStyle = crop.color;
      context.beginPath();
      context.moveTo(cx - size * 0.16, topY + 2);
      context.lineTo(cx + size * 0.16, topY + 2);
      context.lineTo(cx, topY + size * 0.5);
      context.closePath();
      context.fill();
    } else if (plot.crop === 'tomato') {
      context.fillStyle = crop.color;
      const n = stage === STAGE.NEAR ? 1 : 3;
      for (let i = 0; i < n; i += 1) {
        context.beginPath();
        context.arc(cx - size * 0.2 + i * size * 0.2, topY - size * 0.1 + (i % 2) * size * 0.12, size * 0.16, 0, Math.PI * 2);
        context.fill();
      }
    } else if (plot.crop === 'strawberry') {
      context.fillStyle = crop.color;
      const n = stage === STAGE.NEAR ? 1 : 3;
      for (let i = 0; i < n; i += 1) {
        const sx = cx - size * 0.2 + i * size * 0.2;
        context.beginPath();
        context.moveTo(sx, topY + size * 0.18);
        context.bezierCurveTo(sx - size * 0.14, topY, sx - size * 0.05, topY - size * 0.12, sx, topY - size * 0.02);
        context.bezierCurveTo(sx + size * 0.05, topY - size * 0.12, sx + size * 0.14, topY, sx, topY + size * 0.18);
        context.fill();
      }
    } else if (plot.crop === 'sunflower') {
      drawCropIcon('sunflower', cx, topY - size * 0.2, size * 0.9);
    } else {
      context.fillStyle = crop.color;
      context.beginPath();
      context.ellipse(cx, topY, size * 0.34, size * 0.28, 0, 0, Math.PI * 2);
      context.fill();
    }
    if (stage === STAGE.READY) {
      context.strokeStyle = 'rgba(242,194,48,0.95)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(cx, ground - size * 0.45, size * 0.62, 0, Math.PI * 2);
      context.stroke();
      text('READY', cx, rect.y + 14, 11, '#8a6410', 'center', true);
    }
  }

  function drawGarden(state) {
    // Picket fence along the garden's bottom edge.
    context.fillStyle = '#e8dcc0';
    for (let x = GARDEN.x; x < GARDEN.x + GARDEN.width; x += 34) {
      context.fillRect(x, GARDEN.y + GARDEN.height - 8, 20, 26);
      context.beginPath();
      context.moveTo(x, GARDEN.y + GARDEN.height - 8);
      context.lineTo(x + 10, GARDEN.y + GARDEN.height - 18);
      context.lineTo(x + 20, GARDEN.y + GARDEN.height - 8);
      context.closePath();
      context.fill();
    }
    const bedNames = ['Bed A — Sunny Row', 'Bed B — Shady Row', 'Bed C — Sunny Row', 'Bed D — Shady Row'];
    for (let bed = 0; bed < 4; bed += 1) {
      const b = bedRect(bed);
      context.fillStyle = PALETTE.bed;
      roundRect(b.x, b.y, b.w, b.h, 12);
      context.fill();
      context.strokeStyle = PALETTE.bedEdge;
      context.lineWidth = 3;
      context.stroke();
      text(bedNames[bed], b.x + 12, b.y + b.h + 20, 13, '#4a3a26', 'left', true);
      const perBed = BEDS.plotsPerBedCols * BEDS.plotsPerBedRows;
      for (let slot = 0; slot < perBed; slot += 1) {
        const index = bed * perBed + slot;
        const plot = state.plots[index];
        const r = plotRect(index);
        context.fillStyle = plot.moisture >= WATER.growthNeeds ? '#4e3a24' : PALETTE.soil;
        roundRect(r.x, r.y, r.w, r.h, 8);
        context.fill();
        context.strokeStyle = PALETTE.soilDark;
        context.lineWidth = 2;
        context.stroke();
        // Furrow lines.
        context.strokeStyle = 'rgba(0,0,0,0.18)';
        context.lineWidth = 2;
        for (let f = 1; f <= 2; f += 1) {
          context.beginPath();
          context.moveTo(r.x + 8, r.y + (r.h / 3) * f);
          context.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * f);
          context.stroke();
        }
        if (plot.weed) {
          context.strokeStyle = '#3f7d33';
          context.lineWidth = 3;
          for (let w = -1; w <= 1; w += 1) {
            context.beginPath();
            context.moveTo(r.x + r.w / 2 + w * 14, r.y + r.h - 12);
            context.quadraticCurveTo(r.x + r.w / 2 + w * 20, r.y + r.h - 44, r.x + r.w / 2 + w * 10, r.y + r.h - 52);
            context.stroke();
          }
          text('weed — click to pull', r.x + r.w / 2, r.y + 14, 10, '#e8f5d8', 'center', true);
        } else if (plot.crop !== null) {
          drawCrop(plot, r);
          if (plot.pest) {
            context.fillStyle = '#2b2b2b';
            context.beginPath();
            context.arc(r.x + r.w - 16, r.y + 16, 6, 0, Math.PI * 2);
            context.fill();
            context.strokeStyle = '#2b2b2b';
            context.lineWidth = 2;
            for (let l = 0; l < 3; l += 1) {
              context.beginPath();
              context.moveTo(r.x + r.w - 20 + l * 4, r.y + 20);
              context.lineTo(r.x + r.w - 24 + l * 4, r.y + 28);
              context.stroke();
            }
            text('PEST!', r.x + r.w / 2, r.y + 14, 11, '#ffd94d', 'center', true);
          }
          if (plot.moisture < WATER.growthNeeds && plot.stage !== STAGE.READY) {
            context.fillStyle = PALETTE.water;
            context.beginPath();
            context.moveTo(r.x + 14, r.y + r.h - 30);
            context.quadraticCurveTo(r.x + 6, r.y + r.h - 18, r.x + 14, r.y + r.h - 12);
            context.quadraticCurveTo(r.x + 22, r.y + r.h - 18, r.x + 14, r.y + r.h - 30);
            context.fill();
            text('thirsty', r.x + 30, r.y + r.h - 14, 11, '#bfe3f5', 'left', true);
          }
        } else {
          text('empty', r.x + r.w / 2, r.y + r.h / 2 + 5, 12, 'rgba(255,248,231,0.55)', 'center');
        }
      }
    }
  }

  /** The watering can in hand, following the pointer; tilts and drips while watering. */
  function drawWateringCan(ui) {
    if (!ui || ui.mouse.x < 0) return;
    const { x, y } = ui.mouse;
    const tilt = ui.watering ? -0.5 : -0.15;
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    context.fillStyle = '#4fa8dd';
    roundRect(-26, -14, 44, 28, 8);
    context.fill();
    context.strokeStyle = '#2f7fb0';
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = '#6fc3ef';
    roundRect(-30, -20, 10, 12, 4);
    context.fill();
    context.strokeStyle = '#2f7fb0';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(18, -4);
    context.lineTo(44, 8);
    context.stroke();
    context.fillStyle = '#2f7fb0';
    context.beginPath();
    context.arc(46, 10, 5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    if (ui.watering) {
      context.fillStyle = 'rgba(79,168,221,0.9)';
      const t = (performance.now() / 90) % 1;
      for (let i = 0; i < 3; i += 1) {
        const dy = ((t + i / 3) % 1) * 46;
        context.beginPath();
        context.arc(x + 44 + i * 4, y + 16 + dy, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawPopups(ui) {
    if (!ui || !ui.popups) return;
    for (const p of ui.popups) {
      const alpha = Math.max(0, Math.min(1, p.life));
      context.globalAlpha = alpha;
      text(p.text, p.x, p.y - (1 - p.life) * 30, 20, p.color || '#ffffff', 'center', true);
      context.globalAlpha = 1;
    }
  }

  function drawMessage(state) {
    if (!state.message || state.messageTime <= 0) return;
    const alpha = Math.min(1, state.messageTime);
    context.globalAlpha = alpha;
    context.font = `15px ${FONT}`;
    const tw = context.measureText(state.message).width;
    context.fillStyle = 'rgba(58,44,28,0.9)';
    roundRect(640 - tw / 2 - 16, 78, tw + 32, 30, 15);
    context.fill();
    text(state.message, 640, 99, 15, '#fff8e7', 'center');
    context.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    drawSky(state);
    drawGarden(state);
    context.fillStyle = 'rgba(40,30,16,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 150, 600, 400);
    text('SUNPETAL ACRES', 640, 218, 52, '#3f7d33', 'center', true);
    text('A garden game in four seasons', 640, 252, 20, PALETTE.muted, 'center');
    text('Plant seeds · Water the beds · Harvest at the right moment', 640, 292, 17, PALETTE.ink, 'center');
    text('28 days · 6 crops · pests, weeds and weather · star crops pay double', 640, 322, 15, PALETTE.muted, 'center');
    text('Keys 1–6 pick a seed · Click a plot to plant, water or harvest', 640, 352, 15, PALETTE.ink, 'center');
    text('N ends the day · C composts · P pauses · M mutes', 640, 378, 15, PALETTE.ink, 'center');
    context.fillStyle = '#4e9e4a';
    roundRect(490, 410, 300, 56, 12);
    context.fill();
    text('PRESS SPACE OR CLICK TO START', 640, 445, 17, '#ffffff', 'center', true);
    if (best > 0) text(`Best score: ${best}`, 640, 500, 17, PALETTE.ink, 'center', true);
    text('Original game — grown from seed, drawn in code.', 640, 528, 13, PALETTE.muted, 'center');
  }

  function drawPaused() {
    context.fillStyle = 'rgba(40,30,16,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 280, 400, 140);
    text('PAUSED', 640, 330, 36, PALETTE.ink, 'center', true);
    text('Press P or click to keep gardening.', 640, 368, 16, PALETTE.muted, 'center');
  }

  function drawOver(state, best) {
    drawSky(state);
    drawGarden(state);
    context.fillStyle = 'rgba(40,30,16,0.5)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(330, 110, 620, 500);
    text(state.yearDone ? 'HARVEST FESTIVAL!' : 'THE GARDEN RESTS', 640, 168, 40, '#3f7d33', 'center', true);
    text(state.yearDone ? 'One full year of gardening, done.' : 'Out of hearts — the weeds win this year.', 640, 200, 17, PALETTE.muted, 'center');
    text('FINAL SCORE', 640, 246, 15, PALETTE.muted, 'center', true);
    text(String(state.score), 640, 300, 56, PALETTE.ink, 'center', true);
    const stars = state.score >= 5000 ? 3 : state.score >= 2500 ? 2 : state.score >= 1000 ? 1 : 0;
    let sx = 640 - (stars * 40) / 2;
    for (let i = 0; i < 3; i += 1) {
      text('★', sx + 20, 340, 36, i < stars ? PALETTE.gold : '#d8cdb8', 'center');
      sx += 40;
    }
    const rows = [
      ['Coins in purse', `$${state.coins}`],
      ['Crops harvested', String(state.harvestedCount)],
      ['Best combo', `×${state.bestCombo}`],
      ['Weeds pulled', String(state.weedsPulled)],
      ['Pests shooed', String(state.pestsShooed)],
      ['Days gardened', String(Math.min(state.day, 28))],
    ];
    let ry = 386;
    for (const [label, value] of rows) {
      text(label, 420, ry, 16, PALETTE.muted);
      text(value, 860, ry, 16, PALETTE.ink, 'right', true);
      ry += 28;
    }
    text(`Best score: ${best}`, 640, 566, 16, PALETTE.ink, 'center', true);
    text('Press SPACE to play again', 640, 592, 16, '#4e9e4a', 'center', true);
  }

  function draw(state, screen, best, ui) {
    resize();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#11141b';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawSky(state);
    drawTopBar(state);
    drawGarden(state);
    drawCalendar(state);
    drawToolbar(state, ui ? ui.selectedCrop : CROP_ORDER[0]);
    drawMessage(state);
    drawPopups(ui);
    if (screen === SCREEN_PLAY) drawWateringCan(ui);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, view };
}
