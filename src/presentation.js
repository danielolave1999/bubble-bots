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

  function start(kind, duration, details, done) {
    scene = { kind, duration, details, done, elapsed: 0 };
  }

  function step(dt) {
    scene.elapsed += dt;
    if (scene.elapsed < scene.duration) return;
    const done = scene.done;
    scene = null;
    done();
  }

  function caption(label, y, size, color) {
    ctx.font = `900 ${size}px "Courier New", monospace`;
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

  function drawRoom(progress, { name, boss, color }) {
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
    caption(boss ? 'BOSS STAGE' : 'SALA DESPEJADA',
      center + (boss ? 1 : 5), boss ? 81 : 53, color);
    if (name) caption(name, center + 51, 29, '#fff1d4');
  }

  function drawStory(progress, { panel, color }) {
    rect('#131736', 0, 0, width, height);
    for (let row = 0; row < 18; row++) {
      for (let col = 0; col < 35; col++) {
        if ((col * 3 + row * 7) % 13 > 2) continue;
        const wave = reduceMotion.matches ? 0 : Math.floor(progress * 9);
        rect((col + row + wave) % 4 ? '#293461' : color, 18 + col * 37, 18 + row * 37, 4, 4);
      }
    }
    const size = 490;
    const x = (width - size) / 2;
    const y = 46;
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
    drawRoute(panel, progress, y + size + 52, color);
    ctx.textAlign = 'center';
    ctx.font = '900 23px system-ui';
    ctx.fillStyle = '#fff2d2';
    ctx.fillText(['¡Ayuda a Daniel y Daniela a rescatar a Manchita!', '¡Manchita está en el Invernadero!',
      '¡De nuevo juntos, Manchita!'][panel], width / 2, 632);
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

  function draw() {
    if (!scene) return;
    const { kind, details, duration, elapsed } = scene;
    const progress = elapsed / duration;
    ctx.save();
    if (kind === 'story') drawStory(progress, details);
    else drawRoom(progress, details);
    if (!reduceMotion.matches) {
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

  function drawVictory(age) {
    const label = '¡ETAPA SUPERADA!';
    const colors = ['#ffdf6b', '#fa8caf', '#8af2e2', '#bcaaff'];
    const spacing = 29;
    const left = width / 2 - (label.length - 1) * spacing / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1.85 - age) * 3.5);
    ctx.font = '900 43px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'bevel';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#19122d';
    for (const [i, glyph] of [...label].entries()) {
      const lift = !reduceMotion.matches ? Math.sin(age * 9 - i * 0.49) * Math.max(3, 11 - age * 6) : 0;
      const x = left + i * spacing;
      const y = 148 + lift;
      ctx.strokeText(glyph, x, y);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillText(glyph, x, y - 1);
    }
    if (!reduceMotion.matches) {
      for (let i = 0; i < 44; i++) {
        const side = i % 2 ? -1 : 1;
        const x = width / 2 + side * (210 + i * 2.9 + age * (17 + i % 7));
        const y = 91 + ((i * 19 + age * (55 + i % 13)) % 122);
        rect(colors[i % colors.length], Math.round(x), Math.round(y), 4 + i % 5, 3);
      }
    }
    ctx.restore();
  }

  return { start, step, draw, drawVictory, drawManchita, active: () => Boolean(scene), clear() { scene = null; },
    view: () => scene,
    show(view) { scene = view; },
  };
})();
