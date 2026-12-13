'use strict';

const scenery = (() => {
  const backgrounds = {
    factory: 'bots-arte-fabrica.png',
    glasshouse: 'bots-arte-invernadero.png',
    roots: 'bots-arte-raices.png',
    elevator: 'bots-arte-torre-fabrica.png',
    canopy: 'bots-arte-torre-invernadero.png',
  };
  const steel = {
    cap: '#f9ce8e', rim: '#b9654b', edge: '#293453', face: '#49567a', light: '#68789d',
    seam: '#353653', dark: '#1b2039', lamp: '#ffbd6e',
  };
  const garden = {
    cap: '#e4f59d', rim: '#729046', edge: '#355454', face: '#9a645e', light: '#c18671',
    seam: '#734950', dark: '#382c47', lamp: '#acdba9',
  };
  const workshop = { background: 'factory', material: steel, tint: '#1c2550', accent: '#ffba73', crop: 0.25 };
  const plants = { background: 'glasshouse', material: garden, tint: '#0b3743', accent: '#b9ef98', crop: 0.5 };
  const looks = {
    assembly: workshop,
    belts: { ...workshop, crop: 0.88, accent: '#f2d594' },
    furnace: { ...workshop, tint: '#4b253c', accent: '#ffc278', material: {
      ...steel, rim: '#cf7149', face: '#754958', light: '#a56d64',
    } },
    pressure: { ...workshop, background: 'elevator', tint: '#292854', accent: '#ff9db3' },
    elevators: { ...workshop, background: 'elevator' },
    foreman: { ...workshop, crop: 0.62, tint: '#3f254f', accent: '#fcaad4', closer: 1.14 },
    seedbeds: plants,
    channels: { ...plants, crop: 0.15, tint: '#124357', accent: '#7debd0', material: {
      ...garden, cap: '#bcf8e2', rim: '#528d7f', face: '#527680', light: '#78a4a6', seam: '#3a596e',
    } },
    terraces: { ...plants, crop: 1, tint: '#2b3746', accent: '#ffb8a1', closer: 1.05 },
    cistern: { ...plants, background: 'canopy', tint: '#19384e', accent: '#8be9bf' },
    canopy: { ...plants, background: 'canopy', accent: '#c9f3a5' },
    mother: { ...plants, background: 'roots', tint: '#312346', accent: '#f5a3d2', material: {
      ...garden, cap: '#efe79d', rim: '#969b59', face: '#706088', light: '#9c77a0', seam: '#4f435f',
    } },
  };
  const images = new Map();
  const tiles = new Map();
  const lamps = new Map();

  // El halo se comparte entre los extremos de todas las pasarelas del mismo material.
  function lampGlow(color) {
    if (!lamps.has(color)) {
      const light = document.createElement('canvas');
      light.width = light.height = 64;
      const ink = light.getContext('2d');
      const glow = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
      glow.addColorStop(0, color + 'bb');
      glow.addColorStop(0.3, color + '40');
      glow.addColorStop(1, color + '00');
      ink.fillStyle = glow;
      ink.fillRect(0, 0, 64, 64);
      lamps.set(color, light);
    }
    return lamps.get(color);
  }

  function getBackdrop(name) {
    if (!images.has(name)) {
      const art = new Image();
      art.decoding = 'async';
      art.src = `assets/${backgrounds[name]}`;
      images.set(name, art);
    }
    return images.get(name);
  }

  function drawBackground(room, top) {
    const look = looks[room.id];
    const image = getBackdrop(look.background);
    const ready = image.complete && image.naturalWidth > 0;
    if (ready) {
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * (look.closer ?? 1);
      const span = Math.ceil(image.naturalWidth * scale);
      const cameraTravel = ascent.cameraTravel();
      const travel = cameraTravel ? Math.min(1, -top / cameraTravel) : 0.48;
      const position = room.ascent?.length === 2 ? 0.86 - travel * 0.66 : 1 - travel;
      const tall = Math.max(height, Math.ceil(image.naturalHeight * scale * (room.ascent ? 0.81 : 1)));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, Math.floor((width - span) * look.crop),
        Math.floor((height - tall) * position), span, tall);
      ctx.imageSmoothingEnabled = true;
    } else if (lightGraphics.checked || !botsArt.background(ctx, clock, room.area)) {
      rect(look.tint, 0, 0, width, height);
    }

    rect(`${look.tint}34`, 0, 0, width, height);
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, '#120f2b26');
    shade.addColorStop(0.23, '#160e2510');
    shade.addColorStop(0.74, '#0c152327');
    shade.addColorStop(1, '#120d25a1');
    rect(shade, 0, 0, width, height);
    const center = ctx.createLinearGradient(0, 0, width, 0);
    center.addColorStop(0, '#160f2700');
    center.addColorStop(0.18, '#160f272c');
    center.addColorStop(0.82, '#160f272c');
    center.addColorStop(1, '#160f2700');
    rect(center, 0, 0, width, height);

    if (!lightGraphics.checked) drawMotes(room, look, top);
  }

  function drawMotes(room, look, top) {
    const time = reduceMotion.matches ? 0 : clock;
    for (let i = 0; i < 35; i++) {
      const seed = i * 113 + 37;
      const x = (seed * 89) % width + Math.sin(time * 0.51 + i * 1.4) * 15;
      const travel = time * (7 + i % 8) * (room.stage ? 1 : -1) - top * 0.68;
      const y = ((seed + travel) % height + height) % height;
      const bright = (Math.floor(time * 3 + seed) % 8) < 2;
      const paint = i % 4 === 0 ? '#e1fbee' : look.accent;
      rect(`${paint}${bright ? 'b0' : '53'}`, Math.round(x), Math.round(y), bright ? 3 : 2, 2);
      if (bright) rect(`${paint}38`, Math.round(x) - 2, Math.round(y) - 1, 7, 4);
    }
  }

  function tileSheet(material, organic) {
    if (tiles.has(material)) return tiles.get(material);
    const sheet = document.createElement('canvas');
    sheet.width = 96;
    sheet.height = 20;
    const ink = sheet.getContext('2d');
    const fill = (color, x, y, w, h) => {
      ink.fillStyle = color;
      ink.fillRect(x, y, w, h);
    };
    fill(material.dark, 0, 0, 96, 20);
    fill(material.edge, 0, 3, 96, 14);
    fill(material.cap, 0, 0, 96, 2);
    fill(material.rim, 0, 2, 96, 4);
    for (let x = 0; x < 96; x += 24) {
      fill(material.seam, x + 2, 7, 21, 8);
      fill(material.face, x + 3, 6, 18, 8);
      fill(material.light, x + 3, 6, 18, 2);
      fill(material.face, x + 4, 17, 16, 1);
      if (organic) {
        fill(material.rim, x + 3, 4, 5, 4);
        fill(material.rim, x + 13, 4, 4, 3);
        fill(material.light, x + 10, 10 + (x % 5), 5, 2);
        fill(material.cap, x + 5, 1, 8, 1);
      } else {
        fill(material.dark, x + 4, 9, 4, 3);
        fill(material.cap, x + 5, 9, 2, 1);
        fill(material.seam, x + 10, 11, 9, 1);
      }
    }
    tiles.set(material, sheet);
    return sheet;
  }

  function drawBrace(platform, material, organic) {
    const base = Math.max(platform.y, platform.y - platform.rise) + 12;
    for (let offset = 0; offset < platform.w; offset += 8) {
      const x = platform.x + offset;
      const span = Math.min(8, platform.w - offset);
      const y = Math.floor((surface(platform, x + span / 2) + 12) / 3) * 3;
      const tall = base - y;
      if (tall < 2) continue;
      rect(organic ? '#423844' : '#252a45', x, y, span, tall);
      if (offset % 32 < 8) rect(material.seam, x, y, span, tall);
      if (offset % 48 < 16 && tall > 16) rect(material.light, x, y + 7, span, 3);
      rect(material.dark, x, base - 3, span, 3);
    }
  }

  function drawWall(w, h, palette) {
    rect(palette.dark, 0, 0, w, h);
    rect(palette.edge, 3, 2, w - 6, h - 4);
    for (let y = 5; y < h - 7; y += 17) {
      const span = Math.min(14, h - y - 3);
      rect(palette.face, 5, y, w - 10, span);
      rect(palette.light, 5, y, w - 10, 2);
      rect(palette.dark, 7, y + 5, 3, 3);
      rect(palette.rim, w - 10, y + 5, 3, 3);
    }
    rect(palette.cap, 0, 0, w, 2);
    rect(palette.rim, 1, 2, w - 2, 2);
    rect('#110f27', -2, 1, 2, h);
    rect('#110f27', w, 1, 2, h);
    rect(palette.rim, 1, 5, 3, h - 8);
    rect(palette.rim, w - 4, 5, 3, h - 8);
    rect(palette.cap, 1, 6, 1, h - 11);
    rect(palette.cap, w - 2, 6, 1, h - 11);
  }

  function drawPlatform(platform, material, tile, organic) {
    const { x, y, w, h, rise, belt, solid, travel, travelY, sentry } = platform;
    const depth = w === width ? 28 : 20;
    ctx.save();
    ctx.transform(1, -(rise ?? 0) / w, 0, 1, x, y);
    if (solid) {
      drawWall(w, h, material);
      ctx.restore();
      return;
    }
    ctx.imageSmoothingEnabled = false;
    for (let start = 0; start < w; start += tile.width) {
      const span = Math.min(tile.width, w - start);
      ctx.drawImage(tile, 0, 0, span, tile.height, start, 0, span, depth);
    }
    rect('#14122d', 0, -2, w, 2);
    rect(sentry ? '#ffc1f4' : '#fff0cf', 0, 0, w, 2);
    rect(sentry ? '#fb8ed6' : material.cap, 0, 2, w, 2);
    if (w !== width) {
      for (const cap of [2, w - 13]) {
        rect(material.dark, cap, 5, 11, depth - 8);
        rect(material.rim, cap + 1, 6, 9, depth - 10);
        rect(material.lamp, cap + 3, 8, 5, 3);
        if (!lightGraphics.checked) {
          ctx.drawImage(lampGlow(material.lamp), cap - 26, -22);
          rect('#fff9d4', cap + 4, 8, 3, 2);
        }
      }
    }
    if (belt) {
      const motion = reduceMotion.matches ? 0 : Math.floor(clock * belt * 0.48);
      const phase = (motion % 24 + 24) % 24;
      rect(material.dark, 14, 7, w - 28, 9);
      for (let mark = 16 + phase; mark < w - 24; mark += 24) {
        const tip = mark + (belt > 0 ? 4 : 0);
        rect(material.lamp, mark, 10, 6, 2);
        rect(material.lamp, tip, 8, 2, 6);
      }
    } else if (travel || travelY) {
      const on = reduceMotion.matches || Math.floor(clock * 3) % 3 !== 0;
      rect(on ? material.lamp : material.rim, 18, depth - 5, w - 36, 2);
      if (travelY) {
        const x = w / 2;
        rect('#fff3c5', x - 2, 7, 4, 2);
        rect(material.lamp, x - 5, 9, 10, 2);
        rect(material.lamp, x - 5, 12, 10, 2);
        rect('#fff3c5', x - 2, 14, 4, 2);
      }
    } else if (sentry) {
      for (let x = 22; x < w - 20; x += 37) {
        rect('#fb8ed6', x, depth - 6, 10, 3);
        rect('#fff3d1', x + 2, depth - 6, 3, 2);
      }
    } else if (organic && w > 170 && w !== width) {
      rect(material.rim, 18, depth - 1, 3, 11);
      rect(material.cap, 16, depth + 1, 6, 3);
      rect(material.rim, w - 23, depth, 3, 7);
    }
    ctx.restore();
  }

  function drawPlatforms(room, top, decks = platforms) {
    const { material } = looks[room.id];
    const tile = tileSheet(material, Boolean(room.stage));
    const visible = decks.filter(({ y, rise, h, gate }) => gate === undefined &&
      Math.max(y, y - (rise ?? 0)) + (h ?? 35) >= top &&
      Math.min(y, y - (rise ?? 0)) <= top + height + 8);
    for (const platform of visible) {
      if (Math.abs(platform.rise ?? 0) >= 80) drawBrace(platform, material, Boolean(room.stage));
      if (platform.travelY) {
        const x = platform.homeX + platform.w / 2;
        const y = platform.homeY - platform.travelY;
        rect('#17172da8', x - 9, y - 4, 18, platform.travelY * 2 + 26);
        rect(`${material.cap}8f`, x - 3, y, 2, platform.travelY * 2 + 18);
        rect(`${material.cap}8f`, x + 2, y, 2, platform.travelY * 2 + 18);
      }
    }
    for (const platform of visible) drawPlatform(platform, material, tile, Boolean(room.stage));
  }

  return { drawBackground, drawPlatforms, accent: room => looks[room.id].accent,
    backdrop: room => backgrounds[looks[room.id].background] };
})();
