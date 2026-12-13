'use strict';

const factoryPalette = { trim: '#9cbbdb', suit: '#247c83' };
let classicAnimation;

function rect(color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function bubble(x, y, radius, color) {
  const glass = ctx.createRadialGradient(x - radius * 0.32, y - radius * 0.4, 0, x, y, radius);
  glass.addColorStop(0, '#e9fbff14');
  glass.addColorStop(0.68, '#bafcff0a');
  glass.addColorStop(1, `${color}7a`);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = radius > 15 ? 2 : 1.35;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.76, 3.6, 4.8);
  ctx.strokeStyle = '#fff9';
  ctx.lineWidth = Math.max(1, radius * 0.1);
  ctx.stroke();
}

function drawPlayer(player) {
  const { x, y, face, shield, grounded, vx, i, firing } = player;
  const color = playerColors[i];
  const stride = grounded && vx ? Math.sin(clock * 24) * 4 : 0;
  const tuck = grounded ? 0 : 3;
  const bob = stride ? Math.abs(stride) * 0.25 : 0;
  ctx.save();
  ctx.translate(x + player.w / 2, y + bob);
  if (grounded) {
    // Luz de equipo sobre el suelo, con la misma referencia que el retrato.
    ctx.beginPath();
    ctx.ellipse(0, player.h, 22, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = color + '57';
    ctx.fill();
    rect(color, -12, player.h, 24, 2);
  }
  if (player.hurt > 0 || (shield > 0 && shield < 0.45)) {
    ctx.strokeStyle = player.hurt > 0 ? '#ff8578' : '#b5ffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const remaining = player.hurt > 0 ? 1 : shield / 0.45;
    ctx.arc(0, 18, 24, -Math.PI / 2, Math.PI * (2 * remaining - 0.5));
    ctx.stroke();
  }
  ctx.scale(face, 1);
  if (player.landing > 0) {
    const squash = reduceMotion.matches ? 0 : player.landing * 1.9;
    ctx.translate(0, player.h * squash);
    ctx.scale(1 + squash, 1 - squash);
  }
  if (shield > 0 && Math.floor(shield * 14) % 2) ctx.globalAlpha *= 0.66;
  if (botsArt.technician(ctx, player, clock, reduceMotion.matches)) {
    if (player.charge > 0) bubble(21, 20, 5 + (0.38 - player.charge) * 24, color);
    ctx.restore();
    return;
  }
  rect('#101728', -13 + stride, 27 - tuck, 11, 9);
  rect('#101728', 2 - stride, 27 - tuck, 11, 9);
  rect(i ? '#aa4e88' : factoryPalette.suit, -11, 15, 22, 15);
  rect(color, -10, 23, 20, 4);
  if (i === 0) {
    rect('#327b8b', -10, 2, 20, 15);
    rect(color, -7, 0, 14, 18);
    rect('#defff7', -5, 2, 9, 3);
    rect('#18293d', 1, 7, 12, 8);
  } else {
    rect('#914973', -11, 4, 22, 12);
    rect(color, -9, 0, 15, 6);
    rect('#ffdbad', -7, 7, 16, 12);
    rect('#3c2942', -4, 7, 17, 7);
    rect('#fff0c9', -2, 8, 4, 4);
  }
  rect('#fff', 7, 9, 3, 3);
  rect(color, 8 + (firing > 0 ? 3 : 0), 18, 10, 6);
  if (firing > 0) rect('#fff1ce', 21, 19, 4, 3);
  if (player.charge > 0) bubble(21, 20, 5 + (0.38 - player.charge) * 24, color);
  ctx.restore();
}

function drawBossAura(boss) {
  const enraged = boss.hp <= boss.maxHp / 2;
  const phase = Math.max(0, (boss.phasePulseUntil ?? 0) - clock);
  const hit = Math.max(0, (boss.hitUntil ?? 0) - clock);
  const moving = !reduceMotion.matches;
  if (!enraged && boss.windup <= 0 && !hit) return;
  const x = boss.x + boss.w / 2;
  const y = boss.y + boss.h / 2;
  const color = bosses.designs[boss.kind].color;
  const pulse = moving ? 1 + Math.sin(clock * 12) * 0.075 : 1;
  const radius = boss.w * 0.74 * pulse;
  const mist = ctx.createRadialGradient(x, y, 3, x, y, radius);
  mist.addColorStop(0, `${color}5a`);
  mist.addColorStop(1, `${color}00`);
  rect(mist, x - radius, y - radius, radius * 2, radius * 2);
  ctx.save();
  if (phase) {
    ctx.globalAlpha = Math.min(0.9, phase / 0.6);
    const ring = moving ? boss.w * (0.55 + (0.85 - phase) * 1.12) : boss.w * 0.8;
    ctx.beginPath();
    ctx.ellipse(x, y, ring, ring * 0.65, 0, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawRobot(robot, renderedBubble) {
  const { w, h, direction, mode, timer, kind, owner } = robot;
  const trapped = mode === 'trapped';
  const wobble = Math.sin((clock * 16 + robot.x * 0.02) * 1.8) * 1.5;
  const x = robot.x + (trapped && !reduceMotion.matches ? wobble : 0);
  const y = robot.y;
  if (isBossKind(kind)) drawBossAura(robot);
  if (robot.arrivesAt !== undefined) {
    const center = x + w / 2;
    const pod = levels[levelIndex].stage ? '#beef72' : '#ffc276';
    rect('#191632', center - 19, y - 22, 38, 17);
    rect(pod, center - 15, y - 19, 30, 8);
    rect(pod, center - 12, y - 11, 3, 12);
    rect(pod, center + 9, y - 11, 3, 12);
    rect('#fff2c7', center - 7, y - 20, 14, 4);
    rect('#1b172c', center - 23, robot.arrivesAt - 3, 46, 5);
    rect(pod, center - 19, robot.arrivesAt - 5, 38, 3);
  }
  const plating = { boss: '#be8dff', shield: '#e4aa58', hopper: '#70dd9d', turret: '#db8af4',
    root: '#9a6049', seed: '#ef9453', snapper: '#69ab71', snail: '#68caad', fungus: '#c38dcb',
    piston: '#ff9a43', dona: '#e488f4' }[kind] ?? '#f06488';
  if (!botsArt.enemy(ctx, { ...robot, x }, clock, reduceMotion.matches)) {
    rect('#241e39', x, y + 5, w, h - 7);
    rect(plating, x + 3, y + 6, w - 6, h - 12);
    rect('#fff0bb', x + 5, y + 6, w - 10, 2);
    const visor = x + (direction > 0 ? w * 0.42 : 4);
    rect('#472845', visor, y + 10, w * 0.46, 9);
    rect('#ffec9e', visor + 5, y + 12, 5, 4);
    const step = mode === 'walking' ? Math.sin(clock * 20 + x) * 2 : 0;
    rect('#62557b', x + 4 + step, y + h - 5, 9, 5);
    rect('#62557b', x + w - 13 - step, y + h - 5, 9, 5);
    if (kind === 'shield') rect('#ffd892', x + (direction > 0 ? w - 3 : -2), y + 6, 5, 19);
    if (kind === 'hopper') {
      rect('#b9fad2', x + 5, y + 1, 4, 7);
      rect('#b9fad2', x + w - 9, y + 1, 4, 7);
    } else if (kind === 'turret') {
      rect('#8685ac', x + (direction > 0 ? w - 5 : -6), y + 8, 11, 6);
    }
  }
  if (!renderedBubble && (trapped || mode === 'rolling')) {
    ctx.globalAlpha = trapped && timer < 1.6 && Math.floor(timer * 12) % 2 ? 0.35 : 1;
    bubble(x + w / 2, y + h / 2, 20, trapped ? robot.trapColor : robot.passed ? '#ffcd73' : playerColors[owner]);
    ctx.globalAlpha = 1;
  }
}

function renderClassicLayer(layer, viewTop) {
  if (lightGraphics.checked) return null;
  try {
    if (classicAnimation === undefined) classicAnimation = createBotsAnimation(width, height);
    return classicAnimation?.[layer]({
      players, robots, platforms, shots, clock, viewTop, colors: playerColors,
      reducedMotion: reduceMotion.matches,
    });
  } catch {
    classicAnimation = null;
    return null;
  }
}

// Letras de cinco columnas. Se dibujan en la resolución lógica del tablero.
const titleGlyphs = {
  B: [30, 17, 17, 30, 17, 17, 30], U: [17, 17, 17, 17, 17, 17, 14],
  L: [16, 16, 16, 16, 16, 16, 31], E: [31, 16, 16, 30, 16, 16, 31],
  O: [14, 17, 17, 17, 17, 17, 14], T: [31, 4, 4, 4, 4, 4, 4],
  S: [15, 16, 16, 14, 1, 1, 30],
};

function titleWord(word, top, unit, colors) {
  const left = (width - (word.length * 6 - 1) * unit) / 2;
  const fill = ctx.createLinearGradient(0, top, 0, top + unit * 7);
  for (const [i, stop] of [0, 0.51, 0.52, 1].entries()) fill.addColorStop(stop, colors[i]);
  for (const [ink, pad, offset] of [['#0d102a', 10, 12], ['#0d102a', 9, 0], [colors[4], 3, 10], [fill, 2, 0]]) {
    for (let i = 0; i < word.length; i++) {
      titleGlyphs[word[i]].forEach((bits, row) => {
        for (let col = 0; col < 5; col++) {
          if (!(bits & (16 >> col))) continue;
          const x = left + (6 * i + col) * unit;
          const y = top + row * unit + offset;
          rect(ink, x - pad, y - pad, unit + pad * 2, unit + pad * 2);
          if (ink === fill && !row) rect('#fffefa', x - 2, y - 2, unit + 4, 4);
        }
      });
    }
  }
}

// Adorno de portada. Nunca se añade a shots ni consume tiempo de simulación.
function drawRescueBubbles(t) {
  for (const side of [-1, 1]) {
    const age = (t + (side < 0 ? 0 : 2.4)) % 4.8;
    const u = Math.min(1, age / 1.45);
    const x = Math.round(640 + side * (257 - u * 163));
    const y = Math.round(334 + u * 49 - Math.sin(u * Math.PI) * 22);
    if (u < 1) {
      bubble(x, y, 6 + u * 13, playerColors[side < 0 ? 0 : 1]);
    } else if (age < 1.8) {
      const r = 12 + (age - 1.45) * 40;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        rect(i % 2 ? '#fff2d2' : '#ffda80', Math.round(x + Math.cos(a) * r) - 2,
          Math.round(y + Math.sin(a) * r) - 2, 4, 4);
      }
    }
  }
}

function drawTitle(room) {
  const animated = !reduceMotion.matches && !lightGraphics.checked;
  const t = animated ? performance.now() / 1000 : 0;
  const glow = ctx.createRadialGradient(640, 310, 90, 640, 320, 710);
  glow.addColorStop(0, '#121035ba');
  glow.addColorStop(0.65, '#15133736');
  glow.addColorStop(1, '#090d24a8');
  rect(glow, 0, 0, width, height);
  scenery.drawPlatforms(room, 0, [{ x: 0, y: 494, w: 354 }, { x: 926, y: 494, w: 354 }]);
  for (let i = 0; i < 2; i++) {
    const beat = (t + (i ? 2.4 : 0)) % 4.8;
    const celebrating = animated && beat > 1.54 && beat < 2.28;
    ctx.save();
    ctx.translate(i ? 1050 : 230, 494);
    ctx.scale(i ? -5 : 5, 5);
    ctx.imageSmoothingEnabled = false;
    botsArt.technician(ctx, { i, h: 0, grounded: true, celebrating,
      firing: !animated || beat < 1.54 || beat > 4.38 }, 0, true);
    ctx.restore();
  }
  for (const [x, y, r, i] of [[90,110,48,0],[264,93,19,1],[386,243,35,0],
    [1190,146,56,1],[991,66,22,0],[899,272,36,1],[77,392,21,1],[1195,420,15,0]]) {
    const cy = y + Math.sin(t * 1.35 + x) * 8;
    if (r > 40) {
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(1.85, 1.85);
      const kind = room.stage ? (i ? 'fungus' : 'seed') : (i ? 'hopper' : 'worker');
      botsArt.enemy(ctx, {kind, x: 0, y: 0, w: 0, h: 0, direction: i ? -1 : 1, mode: 'trapped'}, 0, true);
      ctx.restore();
    }
    bubble(x, cy, r, playerColors[i]);
  }
  for (let i = 0; i < 22; i++) {
    const x = (i * 193 + 41) % width;
    const y = (i * 137 + 28) % 581;
    const size = 4 + Math.round(3 * Math.sin(i + t * 2));
    rect('#fff6bd', x - size, y, size * 2, 2);
    rect('#fff6bd', x - 1, y - size, 3, size * 2);
  }
  titleWord('BUBBLE', 29, 16, ['#fffbe3','#ffe6a5','#ffbc62','#ff924d','#ac495c']);
  titleWord('BOTS', 173, 17, ['#e7ffff','#acffea','#58eccc','#35bddd','#33518e']);
  presentation.drawManchita(width / 2, 383, 65);
  if (animated) drawRescueBubbles(t);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 30px "Pixelify Sans", monospace';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#10112a';
  for (const [i, x] of [230, 1050].entries()) {
    rect('#0d102a', x - 88, 516, 176, 46);
    rect('#262540', x - 84, 520, 168, 38);
    rect(playerColors[i], x - 84, 520, 168, 3);
    for (const dx of [-74, 70]) rect(playerColors[i], x + dx, 538, 5, 5);
    ctx.fillStyle = playerColors[i];
    ctx.strokeText(playerNames[i], x, 549);
    ctx.fillText(playerNames[i], x, 549);
  }
  ctx.restore();
}

function draw() {
  if (replaying) {
    presentation.draw();
    return;
  }
  const room = levels[levelIndex];
  const viewTop = ascent.top();
  if (state === 'ready') {
    scenery.drawBackground(room, 0);
    drawTitle(room);
    return;
  }
  const shadowFrame = renderClassicLayer('renderArena', viewTop);
  scenery.drawBackground(room, viewTop);
  ctx.save();
  ctx.translate(0, -viewTop);
  if (shake && !reduceMotion.matches) {
    ctx.translate(Math.sin(clock * 160) * shake * 22, Math.cos(clock * 190) * shake * 16);
  }
  presentation.drawTrail(room, viewTop);
  scenery.drawPlatforms(room, viewTop);
  ascent.drawGates(viewTop);
  if (shadowFrame) ctx.drawImage(shadowFrame, 0, viewTop);
  greenhouse.drawCurrents();
  terrain.draw(viewTop);
  for (const particle of particles) {
    if (lightGraphics.checked && (particle.trail || particle.flare)) continue;
    ctx.globalAlpha = Math.min(1, particle.life * 2.5);
    if (particle.trail) {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius * Math.min(1, particle.life * 7), 0, Math.PI * 2);
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (particle.flare && !reduceMotion.matches) {
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      ctx.lineTo(particle.x - particle.vx * 0.045, particle.y - particle.vy * 0.045);
      ctx.stroke();
    } else {
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y - 2);
      ctx.lineTo(particle.x + particle.radius, particle.y);
      ctx.lineTo(particle.x, particle.y + 2);
      ctx.lineTo(particle.x - particle.radius, particle.y);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  const bubbleFrame = renderClassicLayer('renderBubbles', viewTop);
  for (const robot of robots) drawRobot(robot, Boolean(bubbleFrame));
  if (bubbleFrame) {
    ctx.drawImage(bubbleFrame, 0, viewTop);
  } else {
    for (const shot of shots) bubble(shot.x + shot.w / 2, shot.y + shot.h / 2, shot.w / 2, shot.color);
  }
  // Sobre ambas capas de burbujas. El radio físico permanece en 11.
  for (const shot of shots) if (shot.special) {
    ctx.save();
    ctx.translate(shot.x + shot.w / 2, shot.y + shot.h / 2);
    const shine = reduceMotion.matches || lightGraphics.checked ? 0 : Math.sin(clock * 18);
    ctx.strokeStyle = '#66ffe9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    rect('#eaffff', -2, -7, 4, 14);
    rect('#eaffff', -6, -2, 12, 4);
    ctx.scale(Math.sign(shot.vx), 1);
    for (const y of [-6, 4]) rect('#64ffdd', -22 + shine * 2, y, 8, 2);
    ctx.restore();
  }
  for (const robot of robots) {
    if (robot.pulseUntil > clock) {
      ctx.save();
      const remaining = robot.pulseUntil - clock;
      const quiet = reduceMotion.matches || lightGraphics.checked;
      ctx.strokeStyle = robot.mode === 'trapped' ? '#fff1fb' : '#ff88ce';
      ctx.lineWidth = 3;
      ctx.globalAlpha = quiet ? 0.85 : Math.min(1, remaining * 8);
      ctx.beginPath();
      ctx.arc(robot.x + robot.w/2, robot.y + robot.h/2, quiet ? 20 : 29 - 57*remaining, 0, Math.PI*2);
      ctx.stroke();
      ctx.restore();
    }
    const trapped = robot.mode === 'trapped';
    if (!trapped && robot.mode !== 'rolling') continue;
    const remaining = trapped ? robot.timer - combat.captureDuration + 0.22 : robot.passDelay;
    if (!(remaining > 0)) continue;
    ctx.save();
    ctx.translate(robot.x + robot.w / 2, robot.y + robot.h / 2);
    ctx.strokeStyle = trapped ? '#eaffff' : '#ffe7a2';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = Math.min(1, remaining * 9);
    ctx.beginPath();
    if (trapped) {
      ctx.arc(0, 0, reduceMotion.matches ? 23 : 30 - remaining * 40, 0, 2 * Math.PI);
    } else {
      ctx.scale(robot.direction, 1);
      ctx.moveTo(20, -7);
      ctx.lineTo(27, 0);
      ctx.lineTo(20, 7);
    }
    ctx.stroke();
    ctx.restore();
  }
  for (const player of players) {
    if (!player.lives || !player.dash) continue;
    ctx.save();
    if (!reduceMotion.matches && !lightGraphics.checked) {
      for (const index of [3, 1]) {
        const point = player.dashTrail?.[index];
        if (!point) continue;
        ctx.globalAlpha = index === 3 ? 0.17 : 0.36;
        drawPlayer({ ...player, ...point });
      }
    }
    ctx.globalAlpha = 1;
    ctx.translate(player.x + player.w/2, player.y + 18);
    ctx.scale(player.face, 1);
    const tint = playerColors[player.i];
    if (reduceMotion.matches) {
      ctx.strokeStyle = tint;
      ctx.lineWidth = 2;
      ctx.strokeRect(-16,-20,32,40);
    } else {
      rect(tint,-30,-6,17,3);
      rect(tint,-36,4,22,3);
      rect('#fff',-21,4,7,2);
    }
    ctx.restore();
  }
  for (const player of players) if (player.lives) drawPlayer(player);
  combat.draw();
  ctx.restore();
  drawHud();
  presentation.draw();
}

function drawPilotBadge(player) {
  ctx.save();
  ctx.translate(player.i ? width - 39 : 39, 32);
  const color = playerColors[player.i];
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.fillStyle = '#202041';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  if (!player.lives) ctx.globalAlpha = 0.38;
  ctx.scale(player.i ? -1.4 : 1.4, 1.4);
  botsArt.technician(ctx, { i: player.i, h: 45, grounded: true }, 0, true);
  ctx.restore();
}

function arcadeFont(size) {
  return `700 ${size}px "Pixelify Sans", monospace`;
}

function pixelIcon(rows,x,y,color,scale=2) {
  for (let j=0; j<rows.length; j++) for(let k=0;k<7;k++) {
    if(rows[j] & (64 >> k)) rect(color, Math.round(x+k*scale), Math.round(y+j*scale), scale, scale);
  }
}
const lifeHeart = [54,127,127,62,28,8];

function personalNote(player,text,icon,color,left) {
  const still = reduceMotion.matches || lightGraphics.checked;
  const x = Math.max(75,Math.min(width-75,player.x+player.w/2));
  const y = player.y-ascent.top();
  const other = players[1-player.i];
  const paired = player.i && other.lives && Math.abs(player.x-other.x)<155 && Math.abs(y-(other.y-ascent.top()))<85;
  const anchor = y < 170 ? y+79 : y-56;
  const shift = paired ? (anchor < 190 ? 44 : -44) : 0;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(Math.max(108,Math.min(height-27,anchor+shift+(still?0:left*12)))));
  ctx.globalAlpha = still ? 1 : Math.min(1,left*6);
  rect('#130f29e8',-62,-19,124,37);
  rect(playerColors[player.i],-60,16,120,3);
  pixelIcon(icon,-53,-10,color,3);
  ctx.textAlign='center';
  ctx.fillStyle='#ffdf79';
  ctx.font=arcadeFont(25);
  ctx.fillText(text,12,8,81);
  if (!still) for(const side of [-1,1]) {
    const dx=side*67, dy=Math.round(Math.sin(left*6)*9);
    rect('#fff2b4',dx-4,dy,11,3);
    rect('#fff2b4',dx,dy-4,3,11);
  }
  ctx.restore();
}

function drawHud() {
  const mobile = touchLayout.matches && state === 'playing';
  const room = levels[levelIndex];
  const accent = scenery.accent(room);
  const hudShade = ctx.createLinearGradient(0, 0, 0, 86);
  hudShade.addColorStop(0, '#131226');
  hudShade.addColorStop(0.68, '#15172cde');
  hudShade.addColorStop(1, '#15172c00');
  rect(hudShade, 0, 0, width, 86);
  rect(`${accent}7e`, 0, 0, width, 2);
  rect(accent, 0, 0, 32, 3);
  rect(accent, width - 32, 0, 32, 3);
  for (const player of players) {
    if (!joinsRound(player.i)) continue;
    ctx.save();
    if (mobile) ctx.translate(player.i ? -96 : 96, 0);
    drawPilotBadge(player);
    ctx.textAlign = player.i ? 'right' : 'left';
    ctx.font = arcadeFont(mobile ? 22 : 18);
    ctx.fillStyle = playerColors[player.i];
    const lives = player.lives === Infinity ? '∞' : String(player.lives);
    const name = isSolo() ? playerNames[player.i] : `J${player.i + 1} ${playerNames[player.i]}`;
    const x = player.i ? width - 72 : 72;
    ctx.fillText(name, x, 21);
    const edge = x + (player.i ? -1 : 1) * (ctx.measureText(name).width+10);
    pixelIcon(lifeHeart,player.i ? edge-14 : edge,9,'#ff7795');
    ctx.fillStyle = player.lifeFlash>0 ? '#ffdb74' : '#fff4d6';
    ctx.fillText(lives, edge+(player.i?-20:20),21);
    ctx.font = arcadeFont(31);
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#101323';
    ctx.fillStyle = player.i ? '#ffa8dd' : '#83ffdb';
    const points = String(player.points).padStart(6, '0');
    ctx.strokeText(points, x, 49);
    ctx.fillText(points, x, 49);
    ctx.restore();
    if (state === 'playing' && player.lives && player.lifeFlash>0) {
      const label=player.lifeCount>1 ? '+'+player.lifeCount+' UP!' : '1-UP!';
      personalNote(player,label,lifeHeart,'#ff739c',player.lifeFlash);
    } else if (state === 'playing' && player.lives && player.energy===100 && player.readyUntil>clock) {
      personalNote(player,'¡LISTA!',[6,12,24,62,12,24,16],playerColors[player.i],player.readyUntil-clock);
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  if (carom.active()) {
    carom.drawHud();
    return;
  }
  ctx.font = arcadeFont(22);
  const stage = stageOf(levelIndex);
  const boss = robots.find(actor => isBossKind(actor.kind));
  const heading = `${stage.name} · ${levelIndex - stage.start + 1}/${stage.end - stage.start} · ${room.name}`;
  ctx.fillText(mobile ? room.name.toUpperCase() : heading, width / 2, 21, mobile ? 560 : width);
  const roomOffset = Math.ceil(ctx.measureText(heading).width / 2) + 15;
  for (let i = stage.start; !mobile && i < stage.end; i++) {
    const selected = i === levelIndex;
    const x = width / 2 + roomOffset + (i - stage.start) * 11;
    rect(selected ? '#fff6dd' : i < levelIndex ? accent : '#565674', x, selected ? 9 : 12, 8, selected ? 11 : 5);
  }
  if (boss) {
    const { color, name } = bosses.designs[boss.kind];
    ctx.font = arcadeFont(20);
    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.fillText(boss.hp ? name.toUpperCase() : '¡JEFE DERROTADO!', width / 2 - 60, 47);
    const barX = width / 2 - 49;
    rect('#161225', barX - 4, 32, 244, 18);
    rect(color, barX - 7, 32, 3, 18);
    rect(color, barX + 239, 32, 3, 18);
    for (let i = 0; i < boss.maxHp; i++) {
      rect(i < boss.hp ? color : '#594467', barX + i * 40, 36, 35, 10);
      if (i < boss.hp) rect('#fff0e6', barX + i * 40, 36, 35, 2);
    }
  } else if (combat.bonusActive()) {
    const {left,points} = combat.bonusInfo();
    const tint = left<=2 ? '#ff937a' : '#ffde82';
    pixelIcon([28,42,73,77,65,34,28],width/2-139,31,tint);
    pixelIcon([34,20,127,73,127,73,127],width/2+31,31,'#ffde82');
    ctx.font=arcadeFont(22);
    ctx.fillStyle=tint;
    ctx.fillText(Math.ceil(left)+' s',width/2-94,46);
    ctx.fillStyle='#ffde82';
    ctx.fillText('BONUS',width/2-17,46);
    ctx.fillText('+'+points,width/2+93,46);
  } else {
    const route = ascent.label();
    ctx.font = arcadeFont(mobile ? 21 : 17);
    ctx.fillStyle = '#e0e6fc';
    if (!route) pixelIcon([8,62,127,85,127,34,34],width/2-298,32,accent);
    ctx.fillText(route || String(robots.length),width/2-(route?181:261),45,302);
    if (!isSolo()) {
      ctx.fillStyle='#ffe493';
      ctx.fillText('Equipo '+score,width/2+47,45,146);
    }
    ctx.fillStyle='#ffd19c';
    ctx.fillText(combat.comboLabel(),width/2+233,45,211);
  }
  combat.drawHud(mobile);
  if (state === 'playing' && !combat.currentFeature() && !combat.bonusActive() && feedback && feedback.until > clock) {
    ctx.font = arcadeFont(19);
    ctx.textAlign = 'center';
    const boxWidth = Math.min(760, Math.ceil(ctx.measureText(feedback.text).width) + 30);
    const left = Math.floor((width - boxWidth) / 2);
    rect('#12172a', left, 55, boxWidth, 28);
    rect(feedback.color, left, 57, 4, 24);
    rect(feedback.color, left + boxWidth - 4, 57, 4, 24);
    ctx.fillStyle = feedback.color;
    ctx.fillText(feedback.text, width / 2, 75, boxWidth - 20);
  }
}

