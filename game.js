'use strict';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#start');
const status = document.querySelector('#status');
const { width, height } = canvas;
const controls = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyF'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyL'],
];
const colors = ['#78eadf', '#ffc084'];
const keys = new Set();
const pressed = new Set();
const platforms = [
  { x: 0, y: 502, w: 960 },
  { x: 85, y: 402, w: 255 }, { x: 620, y: 402, w: 255 },
  { x: 350, y: 302, w: 260 },
  { x: 95, y: 202, w: 245 }, { x: 620, y: 202, w: 245 },
  { x: 375, y: 110, w: 210 },
];
let players, robots, shots, state;

function body(x, y, w, h) {
  return { x, y: y - h, w, h, vx: 0, vy: 0, grounded: true };
}

function setState(next, message, label) {
  state = next;
  music.setPlaying(next === 'playing', next === 'won' || next === 'lost');
  status.hidden = next === 'playing';
  status.textContent = message;
  button.textContent = label;
}

function reset() {
  music.rewind();
  players = [410, 518].map((x, i) => ({
    ...body(x, 502, 28, 36), i, face: i ? -1 : 1, lives: 3, shield: 0, cooldown: 0,
  }));
  robots = [
    [140, 402, 1], [755, 402, -1], [405, 302, 1], [215, 202, -1],
    [720, 202, 1], [440, 110, 1], [90, 502, 1], [805, 502, -1],
  ].map(([x, y, direction]) => ({
    ...body(x, y, 30, 28), direction, mode: 'walking', timer: 0, platform: null,
  }));
  shots = [];
}

function toggle() {
  if (state === 'playing') {
    setState('paused', 'Pausa', 'Continuar');
  } else {
    if (state !== 'paused') reset();
    setState('playing', '', 'Pausar');
  }
}

button.addEventListener('click', () => {
  button.blur();
  toggle();
});
window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (![...controls.flat(), 'Enter', 'Escape'].includes(code)) return;
  if (code === 'Enter' && event.target instanceof HTMLButtonElement) return;
  event.preventDefault();
  if (!keys.has(code)) {
    pressed.add(code);
    if (code === 'Enter' || (code === 'Escape' && ['playing', 'paused'].includes(state))) {
      toggle();
    }
  }
  keys.add(code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  pressed.clear();
  if (state === 'playing') toggle();
});

function move(actor, dt) {
  const previousFeet = actor.y + actor.h;
  actor.x += actor.vx * dt;
  actor.vy += 1300 * dt;
  actor.y += actor.vy * dt;
  actor.grounded = false;
  actor.platform = null;
  if (actor.vy < 0) return;
  for (const platform of platforms) {
    if (actor.x < platform.x + platform.w && actor.x + actor.w > platform.x &&
        previousFeet <= platform.y && actor.y + actor.h >= platform.y &&
        (!actor.platform || platform.y < actor.platform.y)) {
      actor.platform = platform;
    }
  }
  if (actor.platform) {
    actor.y = actor.platform.y - actor.h;
    actor.vy = 0;
    actor.grounded = true;
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
    a.y < b.y + b.h && a.y + a.h > b.y;
}

function updatePlayer(player, dt) {
  const [left, right, jump, fire] = controls[player.i];
  player.vx = (Number(keys.has(right)) - Number(keys.has(left))) * 245;
  if (player.vx) player.face = Math.sign(player.vx);
  if (player.grounded && pressed.has(jump)) {
    player.vy = -590;
    music.effect('jump');
  }
  move(player, dt);
  player.x = Math.max(0, Math.min(width - player.w, player.x));
  player.shield -= dt;
  player.cooldown -= dt;
  if ((keys.has(fire) || pressed.has(fire)) && player.cooldown <= 0) {
    shots.push({
      ...body(player.x + player.w / 2 - 6, player.y + 23, 12, 12),
      vx: player.face * 480, timer: 0.62, color: colors[player.i],
    });
    player.cooldown = 0.24;
    music.effect(player.i === 0 ? 'shotOne' : 'shotTwo');
  }
}

function updateRobot(robot, dt) {
  robot.timer -= dt;
  if (robot.mode === 'trapped' && robot.timer <= 0) robot.mode = 'walking';
  if (robot.mode === 'rolling' && robot.timer <= 0) {
    robot.mode = 'gone';
    return;
  }
  if (robot.mode === 'walking' && robot.platform) {
    const { x, w } = robot.platform;
    if (robot.x <= x && robot.direction < 0) robot.direction = 1;
    if (robot.x + robot.w >= x + w && robot.direction > 0) robot.direction = -1;
  }
  robot.vx = { walking: 92, trapped: 0, rolling: 440 }[robot.mode] * robot.direction;
  move(robot, dt);
  if (robot.x < 0 || robot.x + robot.w > width) {
    if (robot.mode === 'rolling') robot.mode = 'gone';
    robot.x = Math.max(0, Math.min(width - robot.w, robot.x));
    robot.direction = robot.x === 0 ? 1 : -1;
  }
}

function update(dt) {
  const activePlayers = players.filter((player) => player.lives > 0);
  for (const player of activePlayers) updatePlayer(player, dt);
  for (const robot of robots) updateRobot(robot, dt);
  for (const shot of shots) {
    shot.x += shot.vx * dt;
    shot.timer -= dt;
    const hit = robots.find((robot) => robot.mode === 'walking' && overlaps(shot, robot));
    if (hit && shot.timer > 0) {
      hit.mode = 'trapped';
      hit.timer = 5;
      shot.timer = 0;
      music.effect('capture');
    }
  }
  shots = shots.filter((shot) => shot.timer > 0 && shot.x < width && shot.x + shot.w > 0);
  for (const robot of robots) {
    if (robot.mode !== 'trapped') continue;
    const kicker = activePlayers.find((player) => overlaps(player, robot));
    if (!kicker) continue;
    robot.direction = kicker.x + kicker.w / 2 <= robot.x + robot.w / 2 ? 1 : -1;
    robot.mode = 'rolling';
    robot.timer = 1.15;
    robot.combo = 0;
    music.effect('launch');
  }
  for (const robot of robots) {
    if (robot.mode !== 'rolling') continue;
    for (const other of robots) {
      if (other !== robot && ['walking', 'trapped'].includes(other.mode) && overlaps(robot, other)) {
        other.mode = 'gone';
        robot.combo += 1;
        music.effect('hit', robot.combo);
      }
    }
  }
  robots = robots.filter((robot) => robot.mode !== 'gone');
  for (const player of activePlayers) {
    if (player.shield > 0) continue;
    if (robots.some((robot) => robot.mode === 'walking' && overlaps(player, robot))) {
      player.lives -= 1;
      player.shield = 1.5;
      player.vy = -300;
      music.effect('damage');
    }
  }
  if (!robots.length) setState('won', '¡Fábrica despejada!', 'Jugar de nuevo');
  else if (players.every((player) => player.lives === 0)) {
    setState('lost', 'Se acabaron las vidas', 'Reintentar');
  }
}

function rect(color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function bubble(x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#7ffbef30';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - radius * 0.2, y - radius * 0.2, radius * 0.48, 3.7, 4.9);
  ctx.stroke();
}

function draw() {
  rect('#191e34', 0, 0, width, height);
  for (let x = 24; x < width; x += 80) {
    rect('#222941', x, 66, 5, 435);
    rect('#252e49', x + 9, 120, 44, 218);
    for (let y = 144; y < 330; y += 42) rect('#313c5b', x + 17, y, 28, 3);
  }
  for (const { x, y, w } of platforms) {
    rect('#303955', x, y, w, 18);
    rect('#60708d', x, y, w, 4);
    for (let bolt = x + 10; bolt < x + w - 6; bolt += 35) rect('#8192ae', bolt, y + 9, 3, 3);
  }
  for (const { x, y, w, h, direction, mode } of robots) {
    rect('#f06488', x + 2, y + 6, w - 4, h - 12);
    rect('#9d3a69', x + 4, y + 22, 7, 5);
    rect('#9d3a69', x + 19, y + 22, 7, 5);
    rect('#472845', x + (direction > 0 ? 12 : 4), y + 9, 14, 8);
    rect('#ffec9e', x + (direction > 0 ? 20 : 7), y + 11, 4, 4);
    if (mode !== 'walking') bubble(x + w / 2, y + h / 2, 20, '#9af8f4');
  }
  for (const shot of shots) bubble(shot.x + 6, shot.y + 6, 6, shot.color);
  for (const { x, y, w, face, lives, shield, i } of players) {
    if (!lives) continue;
    ctx.globalAlpha = shield > 0 && Math.floor(shield * 14) % 2 ? 0.35 : 1;
    rect(colors[i], x + 4, y + 2, w - 8, 27);
    rect('#323b59', x + 3, y + 28, 9, 8);
    rect('#323b59', x + 16, y + 28, 9, 8);
    rect('#171e34', x + (face > 0 ? 11 : 4), y + 7, 13, 9);
    rect('#fff', x + (face > 0 ? 18 : 6), y + 9, 3, 4);
    rect(colors[i], x + (face > 0 ? 22 : -1), y + 17, 7, 7);
    ctx.globalAlpha = 1;
  }
  rect('#12172a', 0, 0, width, 50);
  ctx.font = 'bold 19px system-ui';
  ctx.textAlign = 'left';
  ctx.fillStyle = colors[0];
  ctx.fillText(`J1  ·  ${players[0].lives} vidas`, 20, 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = colors[1];
  ctx.fillText(`J2  ·  ${players[1].lives} vidas`, width - 20, 32);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d7def8';
  ctx.fillText(`Robots restantes  ·  ${robots.length}`, width / 2, 32);
}

reset();
setState('ready', 'Pulsa Empezar o Enter', 'Empezar');
let lastTime = 0;
function frame(time) {
  const dt = Math.min((time - lastTime) / 1000, 1 / 30);
  lastTime = time;
  if (state === 'playing') update(dt);
  music.tick();
  pressed.clear();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
