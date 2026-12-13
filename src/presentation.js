'use strict';

const presentation = (() => {
  const story = new Image();
  story.src = 'assets/bots-manchita.png';

  function drawManchita(x, y, radius) {
    if (!story.complete || !story.naturalWidth) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#121229';
    ctx.lineWidth = 15;
    ctx.stroke();
    ctx.strokeStyle = '#ffda80';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.clip();
    ctx.drawImage(story, 1690, 160, 248, 248, x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }
  let scene;

  // Las pistas se dibujan sobre el fondo, antes de plataformas y personajes.
  const trails = {
    belts: [67, 570], pressure: [95, 235], elevators: [92, 363],
    channels: [1090, 564], cistern: [1060, 228], canopy: [1062, 356],
  };
  const paw = ['0010100', '1010101', '1000001', '0011100', '0111110', '0110110'];
  function drawTrail(room, top) {
    const origin = trails[room.id];
    if (!origin || practice.checked || practiceLevel.value !== '') return;
    const [x, y] = origin;
    const age = combat.roomMetrics().time;
    const still = reduceMotion.matches || lightGraphics.checked;
    const visible = still ? 3 : Math.min(3, Math.floor(age * 2.5));
    ctx.save();
    ctx.globalAlpha = age < 5 ? 0.94 : 0.54;
    for (let i = 0; i < visible; i++) {
      const left = x + 32 * i;
      const base = y - (i % 2) * 9;
      for (let row = 0; row < paw.length; row++) {
        for (let col = 0; col < paw[row].length; col++) {
          if (paw[row][col] === '1') rect('#ffda80', left + col * 3, base + row * 3, 3, 3);
        }
      }
    }
    if (room.id === 'canopy' && top < -300) {
      drawManchita(1168, -436, 39);
      rect('#81e8ea38', 1128, -476, 80, 80);
      for (const dx of [-46, 40]) rect('#4b6771', 1168 + dx, -485, 6, 96);
    }
    ctx.restore();
  }

  function start(kind, duration, details, done) {
    scene = { kind, duration, details, done, elapsed: 0 };
  }

  function step(dt) {
    const previous = scene.elapsed;
    scene.elapsed += dt;
    if (scene.kind === 'story') {
      for (const cue of scripts[scene.details.panel]) {
        const at = cue.at - (scene.details.offset || 0);
        if (!scene.details.replay && cue.sound && previous < at && scene.elapsed >= at) music.effect(cue.sound);
      }
    }
    if (scene.elapsed < scene.duration) return;
    complete();
  }

  // El invitado solo recibe datos de dibujo. Solo el anfitrión tiene la continuación.
  function complete() {
    if (!scene?.done) return;
    const done = scene.done;
    scene = null;
    done();
  }

  function caption(label, y, size, color) {
    ctx.font = arcadeFont(size);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'bevel';
    ctx.lineWidth = Math.max(4, size * 0.13);
    ctx.strokeStyle = '#151024';
    ctx.strokeText(label, width / 2, y + 6);
    ctx.fillStyle = '#151024';
    ctx.fillText(label, width / 2, y + 6);
    ctx.strokeText(label, width / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(label, width / 2, y);
  }

  function drawEntrance(kind, progress, boss) {
    const still = reduceMotion.matches || lightGraphics.checked;
    const h = boss ? 155 : 100;
    const rise = still ? 0 : Math.round((1 - Math.min(1, progress * 3)) ** 2 * 75);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(0, kind === 'root' || kind === 'dona' ? rise : -rise);
    botsArt.enemy(ctx, { kind, x: boss ? 243 : 265, y: height / 2 - h / 2, w: 0, h,
      direction: 1, mode: 'walking', grounded: true, hp: 1, maxHp: 2,
      recovery: progress < 0.45 ? 0.25 : 0, windup: !still && progress > 0.45 ? 1 : 0 }, 0, true);
    ctx.restore();
  }

  function drawRoom(progress, { name, boss, color, kind, guardian }) {
    const center = height / 2;
    const band = boss ? 208 : 151;
    const edge = Math.floor((center - band / 2) / 8) * 8;
    const pixels = reduceMotion.matches ? 0 : 3;
    rect('#100b25b0', 0, 0, width, height);
    rect('#251939', 0, edge, width, band);
    rect(color, 0, edge, width, 5);
    rect(color, 0, edge + band - 5, width, 5);
    for (let i = 0; i < 18; i++) {
      const x = (i * 81 + Math.floor(progress * 38) * pixels) % width;
      rect(i % 2 ? '#4b3059' : color, x, edge + 12, 26, 5);
      rect(i % 2 ? color : '#4b3059', width - x - 26, edge + band - 17, 26, 5);
    }
    if (kind || guardian) drawEntrance(kind || guardian, progress, boss);
    if (boss) {
      ctx.save();
      ctx.translate(90, 0);
      caption(name.toUpperCase(), center, 67, color);
      caption(kind === 'root' ? 'Corazón del Invernadero' : 'Guardián de la Fábrica', center + 51, 30, '#fff1d4');
      ctx.restore();
    } else {
      caption('SALA DESPEJADA', center + 5, 53, color);
      const next = guardian ? name + ' · ' + combat.guardian(guardian).name : name;
      if (next) caption(next, center + 51, 27, '#fff1d4');
    }
  }

  const scripts = [
    [
      { at: 0, shot: 'workshop', speaker: 1, text: 'Manchita, ¿otra burbuja?' },
      { at: 4.1, sound: 'bubblePop', speaker: 0, text: '¡Manchita! ¡La puerta se cerró!' },
      { at: 7.8, sound: 'manchita', speaker: 1, text: 'Hay otro camino. ¡Vamos a rescatarlo!' },
    ],
    [
      { at: 0, shot: 'gate', speaker: 0, text: '¡Se abrió la puerta de servicio!' },
      { at: 3.6, sound: 'manchita', speaker: 1, text: '¡Ahí está! Sigamos por el Invernadero.' },
    ],
    [
      { at: 0, shot: 'search', speaker: 1, text: 'Espera… ¿Manchita?' },
      { at: 3.1, shot: 'search', sound: 'manchita', speaker: 0, text: '¡Ahí estás, pequeño!' },
      { at: 6.2, speaker: 1, text: 'De nuevo juntos, Manchita.' },
      { at: 11.5, shot: 'home', speaker: 0, text: 'Esta vez la atrapamos nosotros.' },
    ],
  ];
  const greenhouseEntry = scripts[1][1].at;
  const storyDuration = panel => [11.8, greenhouseEntry + 4.6, 16][panel];

  function drawSearch(time) {
    const still = reduceMotion.matches || lightGraphics.checked;
    const found = time >= scripts[2][1].at;
    const approach = still ? Number(found) : Math.max(0, Math.min(1, (time - scripts[2][1].at) / 2.15));
    const room = levels.at(-1);
    scenery.drawBackground(room, 0);
    rect(found ? '#ffce6520' : '#10102b80', 0, 0, width, height);
    scenery.drawPlatforms(room, 0, [{ x: 52, y: 461, w: 1176 }]);
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      ctx.save();
      ctx.translate(640 + side * Math.round(415 - 200 * approach), 461);
      ctx.scale(-side * 3.8, 3.8);
      botsArt.technician(ctx, {i, h: 0, grounded: true, celebrating: approach === 1,
        vx: approach > 0 && approach < 1 ? 1 : 0},
        time, still);
      ctx.restore();
    }
    if (found) {
      drawManchita(640, 332, 114);
      caption('¡Manchita!', 141, 53, '#ffda80');
    } else {
      for (let i = 0; i < 3; i++) {
        const shift = still ? 0 : Math.floor(4 * Math.sin(time * 3 + i));
        bubble(581 + 55 * i, 353 - 30 * i + shift, 11 + 5 * i, '#ffda80');
      }
    }
  }

  function drawGate(time) {
    scenery.drawBackground(levels[greenhouseStart], 0);
    const open = reduceMotion.matches || lightGraphics.checked ? 1 : Math.min(1, time / 2.2);
    const edge = 640 - Math.round((0.5 - Math.cos(open * Math.PI) / 2) * 560);
    for (const x of [edge - 640, width - edge]) {
      rect('#131736', x, 0, 640, 648);
      for (let y = 0; y < 648; y += 74) {
        rect('#39405a', x + 6, y, 628, 68);
        rect('#667192', x + 6, y, 628, 4);
        for (const dx of [16, 616]) rect('#adb7ca', x + dx, y + 30, 8, 8);
      }
    }
    for (const x of [edge - 10, width - edge]) {
      rect('#10132b', x, 0, 10, 648);
      for (let y = 0; y < 648; y += 44) rect('#ffbc62', x, y, 10, 24);
    }
    caption('Invernadero', 268, 56, '#b9ef98');
  }

  function drawWorkshop(time, home) {
    const room = levels[0];
    const still = reduceMotion.matches || lightGraphics.checked;
    const t = still ? 1.2 : time;
    scenery.drawBackground(room, 0);
    rect('#16102645', 0, 0, width, height);
    scenery.drawPlatforms(room, 0, [{x: 72, y: 462, w: 1136}]);
    caption(home ? 'De vuelta en casa' : 'Una noche en el taller', 95, 42, '#ffda80');
    if (home) caption('Daniel, Daniela y Manchita · Gracias por jugar', 149, 26, '#fff2d2');
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(i ? 951 : 311, 462);
      ctx.scale(i ? -4.5 : 4.5, 4.5);
      const celebrating = home && t > 2.2 + i * 0.25;
      botsArt.technician(ctx, {i, h: 0, grounded: true, celebrating,
        firing: home ? t > 1 && !celebrating : !i && t < 1.3}, 0, true);
      ctx.restore();
    }
    drawManchita(640, 358, 91);
    if (home) {
      const spread = Math.round(185 * Math.max(0, 1 - t / 2.2));
      if (spread) for (const side of [-1, 1]) bubble(640 + spread * side, 213, 23, playerColors[side < 0 ? 0 : 1]);
      else caption('♥', 232, 38, '#ffa5d3');
      return;
    }
    const progress = Math.min(1, Math.max(0, (t - 0.5) / 3.3));
    if (progress > 0) bubble(449 + 191 * progress, 309 - Math.sin(progress * Math.PI) * 104 - progress * 60,
      9 + progress * 20, playerColors[0]);
    if (!still && t > 2.98) {
      const depth = Math.min(512, Math.floor((t - 2.98) * 1280 / 16) * 16);
      rect('#17142c', 0, 0, width, depth);
      for (let x = 0; x < width; x += 48) rect('#ffbe65', x, depth - 12, 24, 10);
    }
  }

  const compact = matchMedia('(pointer: coarse) and (max-width: 960px), (pointer: coarse) and (max-height: 540px)');
  const subtitle = document.querySelector('#subtitle');
  function currentLine() {
    const time = scene.elapsed + (scene.details.offset || 0);
    return scripts[scene.details.panel].findLast(cue => cue.at <= time);
  }
  function syncSubtitle() {
    const line = scene?.kind === 'story' && (state === 'playing' || scene.details.replay) ? currentLine() : null;
    const text = line ? playerNames[line.speaker] + ' · ' + line.text : '';
    if (subtitle.textContent !== text) subtitle.textContent = text;
  }

  function drawDialogue({ speaker, text }) {
    if (compact.matches && (state === 'playing' || scene.details.replay)) return;
    const color = playerColors[speaker];
    ctx.save();
    rect('#080c23', 206, 516, 868, 122);
    rect(color, 210, 520, 860, 110);
    rect('#17142c', 214, 524, 852, 102);
    ctx.translate(277, 575);
    ctx.scale(1.72, 1.72);
    ctx.translate(speaker ? 39 - width : -39, -32);
    drawPilotBadge({ i: speaker, lives: 1 });
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.font = arcadeFont(28);
    ctx.fillStyle = color;
    ctx.fillText(playerNames[speaker], 342, 562);
    ctx.fillStyle = '#fff2d2';
    ctx.font = 'bold 28px system-ui';
    ctx.fillText(text, 342, 600, 700);
  }

  function drawStory(progress, { panel, color }) {
    const line = currentLine();
    if (line.shot) {
      if (line.shot === 'gate') drawGate(scene.elapsed);
      else if (line.shot === 'search') drawSearch(scene.elapsed);
      else drawWorkshop(scene.elapsed - line.at, line.shot === 'home');
      drawDialogue(line);
      return;
    }
    rect('#131736', 0, 0, width, height);
    for (let row = 0; row < 18; row++) {
      for (let col = 0; col < 35; col++) {
        if ((col * 3 + row * 7) % 13 > 2) continue;
        const wave = reduceMotion.matches ? 0 : Math.floor(progress * 9);
        rect((col + row + wave) % 4 ? '#293461' : color, 18 + col * 37, 18 + row * 37, 4, 4);
      }
    }
    const size = 428;
    const x = (width - size) / 2;
    const y = 66;
    rect('#080c23', x - 16, y - 12, size + 38, size + 36);
    rect('#a75936', x - 12, y - 12, size + 24, size + 24);
    rect(color, x - 8, y - 8, size + 16, size + 16);
    rect('#17142c', x - 4, y - 4, size + 8, size + 8);
    if (story.complete && story.naturalWidth) {
      const panelWidth = story.naturalWidth / 3;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(story, panelWidth * panel + 4, 4, panelWidth - 8, story.naturalHeight - 8,
        x, y, size, size);
    }
    drawRoute(panel, progress, 33, color);
    if (panel === 2) {
      for (let i = 0; i < 20; i++) {
        const side = i % 2 ? 1 : -1;
        const x = 640 + side * (261 + i * 43 % 297);
        const t = reduceMotion.matches || lightGraphics.checked ? 0 : scene.elapsed;
        const y = 488 - Math.floor((i * 119 + t * (26 + i)) % 435);
        bubble(x, y, 9 + i % 5 * 4, i % 3 ? playerColors[i % 2] : color);
      }
    }
    drawDialogue(line);
  }

  function drawRoute(panel, progress, y, color) {
    const mid = width / 2;
    const start = mid - 102;
    const end = mid + 102;
    for (let x = start + 30; x < end - 26; x += 11) rect('#57648d', x, y - 7, 6, 3);
    rect('#c57558', start - 23, y - 20, 48, 23);
    rect('#ffe092', start - 19, y - 31, 8, 20);
    rect('#d99369', start - 2, y - 25, 8, 17);
    rect('#333252', start - 6, y - 10, 6, 7);
    rect('#333252', start + 6, y - 10, 6, 7);
    rect('#333252', start + 18, y - 10, 6, 7);
    rect('#456d66', end - 24, y - 16, 48, 18);
    rect('#72bb94', end - 18, y - 24, 36, 12);
    rect('#abebac', end - 12, y - 30, 24, 6);
    rect('#243b4d', end - 2, y - 23, 4, 25);
    rect('#243b4d', end - 19, y - 15, 38, 3);
    const position = panel === 1 ? (reduceMotion.matches ? 0.67 : Math.min(1, progress * 1.24)) : Number(panel === 2);
    const marker = start + Math.round(position * (end - start) / 4) * 4;
    rect('#100e28', marker - 7, y + 10, 14, 11);
    rect(color, marker - 5, y + 8, 10, 9);
    rect('#fff7d4', marker - 2, y + 9, 4, 4);
  }

  // Dos sellos de 32 píxeles. La cortinilla solo lee el tiempo de la viñeta.
  const shells = [];
  function shell(i) {
    if (shells[i]) return shells[i];
    const tile = document.createElement('canvas');
    tile.width = tile.height = 32;
    const ink = tile.getContext('2d');
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const distance = Math.hypot(x - 15.5, y - 15.5);
        if (distance > 16) continue;
        ink.fillStyle = distance > 15 ? '#100f2b' : distance > 14 ? playerColors[i]
          : distance > 12 ? (i ? '#854774' : '#20647e')
          : y < 14 ? '#28345f' : '#1b2148';
        ink.fillRect(x, y, 1, 1);
      }
    }
    ink.fillStyle = '#fff2d2';
    ink.fillRect(7, 8, 4, 3);
    ink.fillRect(10, 6, 4, 2);
    ink.fillRect(6, 12, 2, 2);
    ink.fillStyle = playerColors[i];
    ink.fillRect(19, 25, 4, 1);
    ink.fillRect(23, 23, 2, 2);
    shells[i] = tile;
    return tile;
  }

  function drawCurtain(edgeTime) {
    if (edgeTime >= 0.36) return;
    ctx.imageSmoothingEnabled = false;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 9; col++) {
        const delay = ((col + 2 * row) % 5) * 0.028;
        const amount = Math.min(1, (0.36 - edgeTime - delay) / 0.22);
        if (amount <= 0) continue;
        const radius = 2 * Math.ceil(56 * amount);
        const x = col * 160 + (row % 2) * 80;
        ctx.drawImage(shell((row + col) % 2), x - radius, row * 162 - radius, radius * 2, radius * 2);
      }
    }
  }

  function draw() {
    if (!scene) return;
    const { kind, details, duration, elapsed } = scene;
    const progress = elapsed / duration;
    ctx.save();
    if (kind === 'story') drawStory(progress, details);
    else drawRoom(progress, details);
    if (!reduceMotion.matches && kind === 'story' && !lightGraphics.checked) {
      drawCurtain(Math.min(elapsed, duration - elapsed));
    } else if (!reduceMotion.matches && kind === 'room') {
      // The stepped shutters briefly cover the cut between rooms.
      const sweep = Math.max(0, 1 - Math.min(progress, 1 - progress) * 7);
      for (let i = 0; i < 24; i++) {
        const span = Math.min(width, Math.max(0, Math.floor((sweep * 1.3 - (i % 5) * 0.08) * width / 24) * 24));
        if (!span) continue;
        const x = i % 2 ? width - span : 0;
        rect('#181333', x, i * 27, span, 27);
        rect(details.color, i % 2 ? x : span - 8, i * 27, 8, 27);
      }
    }
    ctx.restore();
  }

  function drawVictory(age, notice) {
    const label = notice?.text ?? '¡ETAPA SUPERADA!';
    const colors = notice ? [notice.color, '#fff095'] : ['#ffdf6b', '#fa8caf', '#8af2e2', '#bcaaff'];
    const quiet = reduceMotion.matches || lightGraphics.checked;
    const crowded = players.some(p => p.lives && Math.abs(p.x-width/2)<265 && Math.abs(p.y-ascent.top()-145)<84)
      || robots.some(r => r.mode === 'walking' && Math.abs(r.x-width/2)<270 && Math.abs(r.y-ascent.top()-145)<94);
    const spacing = 29;
    const left = width / 2 - (label.length - 1) * spacing / 2;
    ctx.save();
    if (crowded) {
      ctx.translate(width/2, 88);
      ctx.scale(.62,.62);
      ctx.translate(-width/2,-148);
    }
    ctx.globalAlpha = Math.min(1, (notice ? notice.until-clock : 1.85-age)*5);
    ctx.font = arcadeFont(43);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'bevel';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#19122d';
    for (const [i, glyph] of [...label].entries()) {
      const lift = !quiet ? Math.sin(age * 9 - i * 0.49) * Math.max(3, 11 - age * 6) : 0;
      const x = left + i * spacing;
      const y = 148 + lift;
      ctx.strokeText(glyph, x, y);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillText(glyph, x, y - 1);
    }
    if (!quiet) {
      for (let i = 0; i < (notice ? 16 : 44); i++) {
        const side = i % 2 ? -1 : 1;
        const x = width / 2 + side * (210 + i * 2.9 + age * (17 + i % 7));
        const y = 91 + ((i * 19 + age * (55 + i % 13)) % 122);
        rect(colors[i % colors.length], Math.round(x), Math.round(y), 4 + i % 5, 3);
      }
    }
    ctx.restore();
  }

  return { start, step, complete, storyDuration, greenhouseEntry, syncSubtitle, draw, drawTrail, drawVictory, drawManchita, active: () => Boolean(scene),
    canSkip: () => Boolean(scene?.done && (scene.kind === 'story' || scene.details.boss)),
    clear() { scene = null; },
    view: () => scene,
    show(view) { scene = view; },
  };
})();
