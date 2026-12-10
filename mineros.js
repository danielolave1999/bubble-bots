'use strict';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#start');
const status = document.querySelector('#status');
const fog = document.createElement('canvas');
fog.width = canvas.width;
fog.height = canvas.height;
const shadow = fog.getContext('2d');
const tileSize = 48;
const hudHeight = 60;
const columns = 20;
const rows = 10;
const lightRadius = 115;
const lampLimit = 4;
const hiddenPassages = [[5, 4], [10, 2], [15, 6]];
const exit = { x: 18, y: 8 };
const gems = [[3, 7], [7, 2], [12, 7], [17, 2]];
const controls = [
  { move: { KeyW: [0, -1], KeyA: [-1, 0], KeyS: [0, 1], KeyD: [1, 0] }, action: 'KeyF' },
  { move: { ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowRight: [1, 0] }, action: 'KeyL' },
];
const gameKeys = new Set(controls.flatMap(({ move, action }) => [...Object.keys(move), action]));
const held = new Set();
const pressed = new Set();
let grid, players, lamps, crystals, particles, state, elapsed, bestTime;
let notice = '', noticeUntil = 0;

function createCave() {
  const map = Array.from({ length: rows }, (_, y) => Array.from({ length: columns }, (_, x) =>
    x === 0 || x === columns - 1 || y === 0 || y === rows - 1 ? 'wall' : 'floor'));
  for (const [x, openings] of [[5, [2, 7]], [10, [3, 6]], [15, [2, 5, 8]]]) {
    for (let y = 1; y < rows - 1; y++) map[y][x] = openings.includes(y) ? 'rock' : 'wall';
  }
  for (const [x, y] of [[2, 4], [3, 4], [7, 4], [8, 4], [11, 4], [12, 4], [13, 4],
    [12, 6], [13, 6], [17, 4], [18, 4], [17, 5]]) map[y][x] = 'wall';
  for (const [x, y] of [[3, 6], [4, 7], [6, 2], [7, 3], [11, 7], [13, 7], [16, 2], [17, 3]]) {
    map[y][x] = 'rock';
  }
  for (const [x, y] of hiddenPassages) map[y][x] = 'veil';
  return map;
}

function reset() {
  music.rewind();
  grid = createCave();
  players = [2, 3].map((y, i) => ({
    x: 1, y, drawX: 1, drawY: y, dx: 1, dy: 0, i, cooldown: 0, swing: 0,
  }));
  lamps = [];
  crystals = gems.map(([x, y]) => ({ x, y, collected: false }));
  particles = [];
  elapsed = 0;
  notice = '';
  noticeUntil = 0;
}

function setState(next, message, label) {
  state = next;
  status.hidden = state === 'playing';
  status.textContent = message;
  button.textContent = label;
  music.setPlaying(next === 'playing', next === 'won');
}

function toggle() {
  if (state === 'playing') {
    setState('paused', 'Pausa', 'Continuar');
    return;
  }
  if (state !== 'paused') reset();
  setState('playing', '', 'Pausar');
}

button.addEventListener('click', () => {
  button.blur();
  toggle();
});
window.addEventListener('keydown', event => {
  const code = event.code;
  if (event.target instanceof HTMLSelectElement) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (code === 'Enter' && event.target instanceof HTMLElement &&
      event.target.closest('button, a')) return;
  if (!gameKeys.has(code) && code !== 'Enter' && code !== 'Escape') return;
  event.preventDefault();
  if (!held.has(code)) {
    pressed.add(code);
    if (code === 'Enter' || (code === 'Escape' && ['playing', 'paused'].includes(state))) toggle();
  }
  held.add(code);
});
window.addEventListener('keyup', event => held.delete(event.code));
window.addEventListener('blur', () => {
  held.clear();
  pressed.clear();
  if (state === 'playing') toggle();
});

function center(x, y) {
  return { x: (x + 0.5) * tileSize, y: hudHeight + (y + 0.5) * tileSize };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function lit(crystal) {
  return lamps.some(lamp => distance(crystal, lamp) * tileSize < lightRadius);
}

function tell(message) {
  notice = message;
  noticeUntil = elapsed + 2;
}

function burst(x, y, color, count) {
  const point = center(x, y);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    particles.push({ ...point, color, life: 0.2 + Math.random() * 0.3,
      vx: Math.cos(angle) * 68, vy: Math.sin(angle) * 68 });
  }
}

function useTool(player) {
  player.swing = 0.2;
  if (player.i === 0) {
    const x = player.x + player.dx;
    const y = player.y + player.dy;
    if (grid[y]?.[x] === 'rock') {
      grid[y][x] = 'floor';
      burst(x, y, '#b598a4', 10);
      music.effect('dig');
    } else if (['wall', 'veil'].includes(grid[y]?.[x])) {
      music.effect('stone');
      tell(grid[y][x] === 'veil' ? 'Una lámpara puede revelar este paso.' : 'Busca la roca agrietada.');
    }
    return;
  }
  const existing = lamps.findIndex(lamp => lamp.x === player.x && lamp.y === player.y);
  if (existing !== -1) {
    lamps.splice(existing, 1);
  } else {
    if (lamps.length === lampLimit) lamps.shift();
    lamps.push({ x: player.x, y: player.y });
    burst(player.x, player.y, '#ffe49a', 7);
    if (hiddenPassages.some(([x, y]) => distance(player, { x, y }) * tileSize < lightRadius)) {
      tell('La luz revela un pasadizo');
    }
  }
  music.effect('lamp');
}

function updatePlayer(player, dt) {
  const { move, action } = controls[player.i];
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.swing = Math.max(0, player.swing - dt);
  const directions = [...held].filter(code => Object.hasOwn(move, code));
  const tap = [...pressed].reverse().find(code => Object.hasOwn(move, code));
  const direction = move[tap ?? directions.at(-1)];
  if (direction && (!player.cooldown || tap)) {
    [player.dx, player.dy] = direction;
    const x = player.x + player.dx;
    const y = player.y + player.dy;
    const tile = grid[y]?.[x];
    if (tile === 'floor' || (tile === 'veil' && lit({ x, y }))) {
      player.x = x;
      player.y = y;
    }
    player.cooldown = 0.13;
  }
  if (pressed.has(action)) useTool(player);
  const interpolate = Math.min(1, dt * 18);
  player.drawX += (player.x - player.drawX) * interpolate;
  player.drawY += (player.y - player.drawY) * interpolate;
}

function finish() {
  music.effect('caveWin');
  if (!bestTime || elapsed < bestTime) {
    bestTime = elapsed;
    try { localStorage.setItem('mineros-mejor-tiempo', String(bestTime)); }
    catch { /* Play still works without storage. */ }
  }
  setState('won', `¡Salieron juntos!\nTiempo: ${formatTime(elapsed)} · Récord: ${formatTime(bestTime)}`, 'Volver a jugar');
}

function update(dt) {
  elapsed += dt;
  for (const player of players) updatePlayer(player, dt);
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  particles = particles.filter(particle => particle.life > 0);
  const scout = players[1];
  const crystal = crystals.find(item => !item.collected && item.x === scout.x && item.y === scout.y);
  if (crystal && lit(crystal)) {
    crystal.collected = true;
    burst(crystal.x, crystal.y, '#dcb7ff', 14);
    music.effect('crystal', crystals.filter(item => item.collected).length);
    tell('Cristal recuperado');
  } else if (crystal && !notice) {
    tell('Coloca una luz con L para recoger el cristal.');
  }
  if (elapsed >= noticeUntil) notice = '';
  if (crystals.every(item => item.collected) &&
      players.some(player => distance(player, exit) === 0) &&
      players.every(player => distance(player, exit) <= 1)) finish();
}

function formatTime(seconds) {
  const rounded = Math.floor(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
}

function rect(color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function drawTiles() {
  const palette = theme.palette;
  theme.scenery(ctx, canvas.width, canvas.height, elapsed);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const left = x * tileSize;
      const top = hudHeight + y * tileSize;
      const tile = grid[y][x];
      const detail = (x * 37 + y * 61) % 27;
      if (tile === 'floor' || (tile === 'veil' && lit({ x, y }))) {
        ctx.globalAlpha = (x + y) % 2 ? 0.71 : 0.77;
        rect(palette.floor, left, top, tileSize, tileSize);
        ctx.globalAlpha = 1;
        rect(palette.detail, left + 5 + detail, top + 9 + detail, 4, 3);
        if (tile === 'veil') {
          rect(palette.trim, left + 3, top + 4, 42, 2);
          rect(palette.trim, left + 3, top + 42, 42, 2);
        }
        continue;
      }
      rect(tile === 'rock' ? palette.rock : palette.wall, left, top, tileSize, tileSize);
      rect(palette.sky, left, top + 36, tileSize, 12);
      rect(palette.edge, left + 4, top + 5, 36, 3);
      if (tile === 'veil') {
        rect(palette.detail, left + 21, top + 15, 6, 14);
        rect(palette.detail, left + 15, top + 19, 18, 6);
      }
      if (tile === 'rock') {
        ctx.beginPath();
        ctx.moveTo(left + 26, top + 3);
        ctx.lineTo(left + 18, top + 14);
        ctx.lineTo(left + 30, top + 22);
        ctx.lineTo(left + 21, top + 36);
        ctx.strokeStyle = palette.crack;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
}

function glow(x, y, radius) {
  const light = shadow.createRadialGradient(x, y, radius * 0.28, x, y, radius);
  light.addColorStop(0, 'rgba(0,0,0,1)');
  light.addColorStop(1, 'rgba(0,0,0,0)');
  shadow.fillStyle = light;
  shadow.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawFog() {
  shadow.clearRect(0, 0, fog.width, fog.height);
  shadow.fillStyle = 'rgba(9,8,23,0.77)';
  shadow.fillRect(0, hudHeight, fog.width, fog.height - hudHeight);
  shadow.globalCompositeOperation = 'destination-out';
  for (const lamp of lamps) {
    const { x, y } = center(lamp.x, lamp.y);
    glow(x, y, lightRadius + 18);
  }
  for (const player of players) {
    const { x, y } = center(player.drawX, player.drawY);
    glow(x, y, player.i ? 91 : 67);
  }
  shadow.globalCompositeOperation = 'source-over';
  ctx.drawImage(fog, 0, 0);
}

function drawPlayer(player) {
  const position = center(player.drawX, player.drawY);
  const close = distance(players[0], players[1]) === 0;
  const x = position.x + (close ? (player.i === 0 ? -9 : 9) : 0);
  const y = position.y;
  const color = theme.playerColors[player.i];
  const moving = distance({ x: player.drawX, y: player.drawY }, player) > 0.04;
  const stride = moving ? Math.sin(elapsed * 42) * 3 : 0;
  rect('#181731', x - 12, y + 5, 24, 12);
  rect('#100f24', x - 10, y + 12 + stride, 7, 7);
  rect('#100f24', x + 3, y + 12 - stride, 7, 7);
  rect(color, x - 10, y - 3, 20, 14);
  rect(player.i ? '#aa4e88' : theme.palette.suit, x - 11, y - 12, 22, 10);
  rect(color, x - 8, y - 14, 16, 5);
  theme.costume(ctx, player.i, x, y - 14, player.dx || 1);
  const toolX = x + player.dx * 15;
  const toolY = y + player.dy * 12;
  if (player.i === 0) {
    rect('#a67772', toolX - 2, toolY - 2, 4, 13);
    rect('#d5ebf8', toolX - 6, toolY - 6 - player.swing * 20, 12, 5);
  } else {
    rect('#db79af', toolX - 4, toolY - 5, 8, 9);
    rect('#ffe49a', toolX - 3, toolY - 4, 6, 5);
  }
}

function draw() {
  drawTiles();
  const count = crystals.filter(item => item.collected).length;
  const lift = center(exit.x, exit.y);
  rect('#1f1d34', lift.x - 19, lift.y - 21, 38, 42);
  rect(count === gems.length ? '#83dccc' : '#826579', lift.x - 15, lift.y - 16, 30, 35);
  rect('#2a2840', lift.x - 1, lift.y - 16, 2, 35);
  for (const crystal of crystals) {
    if (crystal.collected) continue;
    const { x, y } = center(crystal.x, crystal.y);
    const top = y - 16 + Math.sin(elapsed * 4 + x) * 2;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + 10, top + 13);
    ctx.lineTo(x, top + 26);
    ctx.lineTo(x - 10, top + 13);
    ctx.closePath();
    ctx.fillStyle = lit(crystal) ? '#e1baff' : '#ad80dd';
    ctx.fill();
    rect('#f4dcff', x - 2, top + 5, 3, 10);
  }
  drawFog();
  for (const lamp of lamps) {
    const { x, y } = center(lamp.x, lamp.y);
    rect('#a47662', x - 5, y + 5, 10, 5);
    rect('#fff0a8', x - 3, y - 4, 6, 10);
  }
  for (const player of players) drawPlayer(player);
  for (const { x, y, color, life } of particles) {
    ctx.globalAlpha = Math.min(1, life * 3);
    rect(color, x, y, 4, 4);
  }
  ctx.globalAlpha = 1;
  rect('#151528', 0, 0, canvas.width, hudHeight);
  ctx.font = 'bold 18px system-ui';
  ctx.fillStyle = '#eadcff';
  ctx.textAlign = 'left';
  ctx.fillText(`Cristales ${count}/${gems.length}`, 20, 36);
  ctx.textAlign = 'right';
  ctx.fillText(formatTime(elapsed), canvas.width - 20, 36);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe49a';
  if (notice) ctx.fillText(notice, canvas.width / 2, 35);
  else if (count === gems.length) ctx.fillText('Ascensor abierto · Vayan juntos al este →', canvas.width / 2, 35);
  else ctx.fillText(`Luces colocadas ${lamps.length}/${lampLimit}`, canvas.width / 2, 35);
}

try { bestTime = Number(localStorage.getItem('mineros-mejor-tiempo')) || 0; }
catch { bestTime = 0; }
reset();
setState('ready', 'Cueva de la veta violeta\nPulsa Empezar o Enter', 'Empezar');
let previousTime = 0;
function frame(time) {
  const dt = Math.min((time - previousTime) / 1000, 1 / 30);
  previousTime = time;
  if (state === 'playing') update(dt);
  music.tick();
  pressed.clear();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
