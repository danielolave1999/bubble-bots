'use strict';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#start');
const status = document.querySelector('#status');
const { width, height } = canvas;
const defaults = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyF'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyL'],
];
const keys = new Set();
const pressed = new Set();
const firstPlatforms = [
  { x: 0, y: 502, w: 960 },
  { x: 85, y: 402, w: 255 }, { x: 620, y: 402, w: 255 },
  { x: 350, y: 302, w: 260 },
  { x: 95, y: 202, w: 245 }, { x: 620, y: 202, w: 245 },
  { x: 375, y: 110, w: 210 },
];
const levels = [
  {
    name: 'Línea de montaje', platforms: firstPlatforms,
    robots: [[140, 402, 1], [755, 402, -1], [405, 302, 1], [215, 202, -1],
      [720, 202, 1], [440, 110, 1], [90, 502, 1], [805, 502, -1]],
  },
  {
    name: 'Cintas de carga',
    platforms: [
      { x: 0, y: 502, w: 960 }, { x: 65, y: 422, w: 240, belt: 95 },
      { x: 300, y: 422, w: 120, rise: 65 }, { x: 410, y: 357, w: 265, belt: -95 },
      { x: 710, y: 421, w: 190, belt: -80 }, { x: 165, y: 265, w: 240 },
      { x: 495, y: 250, w: 285, belt: 85 }, { x: 345, y: 155, w: 230 },
    ],
    robots: [[82, 422, 1], [508, 357, -1, 'shield'], [805, 421, -1],
      [190, 265, 1, 'shield'], [670, 250, -1], [405, 155, 1], [75, 502, 1], [766, 502, -1, 'shield']],
  },
  {
    name: 'Sala del capataz',
    platforms: [
      { x: 0, y: 502, w: 960 }, { x: 75, y: 387, w: 270 },
      { x: 615, y: 387, w: 270 }, { x: 340, y: 288, w: 280 },
    ],
    robots: [[140, 502, 1], [800, 502, -1], [435, 502, 1, 'boss']],
  },
];
function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The game can still run when storage is unavailable. */ }
}

const savedControls = readLocal('bubble-bots-keys', null);
const validCode = /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/;
const controls = Array.isArray(savedControls) && savedControls.length === 2 &&
  savedControls.every(row => Array.isArray(row) && row.length === 4 &&
    row.every(code => typeof code === 'string' && validCode.test(code))) &&
  new Set(savedControls.flat()).size === 8 ? savedControls : defaults.map(row => [...row]);
let record = Math.max(0, Number(readLocal('bubble-bots-record', 0)) || 0);
let players, robots, shots, platforms, particles, state, levelIndex, score, bestCombo;
let clock = 0;
let shake = 0;
let feedback;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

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
  score = bestCombo = 0;
  loadLevel(0, [3, 3]);
}

function makeRobot(x, y, direction, kind = 'worker') {
  const boss = kind === 'boss';
  return {
    ...body(x, y, boss ? 76 : 30, boss ? 55 : 28),
    direction, kind, mode: 'walking', timer: 0, hp: boss ? 4 : 1, lastSide: 0,
  };
}

function loadLevel(index, lives) {
  levelIndex = index;
  const level = levels[index];
  platforms = level.platforms;
  const spawns = index === 2 ? [280, 650] : [410, 518];
  players = spawns.map((x, i) => ({
    ...body(x, 502, 28, 36), i, face: i ? -1 : 1, lives: lives[i],
    shield: index ? 1.5 : 0, cooldown: 0, firing: 0,
  }));
  robots = level.robots.map(args => makeRobot(...args));
  shots = [];
  particles = [];
  shake = 0;
  feedback = null;
}

function finish(won) {
  if (score > record) {
    record = score;
    writeLocal('bubble-bots-record', record);
  }
  const title = won ? '¡Fábrica despejada!' : 'Se acabaron las vidas';
  setState(won ? 'won' : 'lost',
    `${title}\nPuntos: ${score} · Mejor combo: ${bestCombo}\nRécord local: ${record}`,
    won ? 'Jugar de nuevo' : 'Reintentar');
}

function toggle() {
  if (state === 'playing') {
    setState('paused', 'Pausa', 'Continuar');
  } else {
    if (state === 'between') {
      loadLevel(levelIndex + 1, players.map(player => Math.min(3, player.lives + 1)));
    } else if (state !== 'paused') reset();
    setState('playing', '', 'Pausar');
  }
}

const keyNames = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
  Space: 'Espacio', ShiftLeft: 'Mayús izq.', ShiftRight: 'Mayús der.' };
const actions = ['Izquierda', 'Derecha', 'Saltar', 'Disparar'];
const bindings = document.querySelector('#bindings');
const bindingStatus = document.querySelector('#binding-status');
let rebind = null;

function drawBindings() {
  bindings.replaceChildren(...controls.map((row, player) => {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = `Jugador ${player + 1}`;
    group.append(legend);
    const display = [];
    row.forEach((code, action) => {
      const name = keyNames[code] ?? code.replace(/^(Key|Digit)/, '');
      display.push(`${name} ${actions[action].toLowerCase()}`);
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = `${actions[action]} · ${name}`;
      option.addEventListener('click', () => {
        if (state === 'playing') toggle();
        rebind = { player, action };
        bindingStatus.textContent = `J${player + 1} · ${actions[action]}. Pulsa una tecla o Esc para cancelar.`;
      });
      group.append(option);
    });
    document.querySelector(`#keys-${player + 1}`).textContent = display.join(' · ');
    return group;
  }));
}

function changeBinding(code) {
  const { player, action } = rebind;
  if (code === 'Escape') {
    bindingStatus.textContent = 'Cambio cancelado.';
  } else if (!validCode.test(code) || controls.some((row, i) =>
    row.some((key, j) => key === code && (i !== player || j !== action)))) {
    bindingStatus.textContent = 'Elige una letra, número, flecha, Espacio o Mayús que esté libre.';
    return;
  } else {
    controls[player][action] = code;
    writeLocal('bubble-bots-keys', controls);
    const index = player * 4 + action;
    drawBindings();
    bindings.querySelectorAll('button')[index].focus();
    bindingStatus.textContent = 'Tecla guardada.';
  }
  rebind = null;
}

document.querySelector('#restore').addEventListener('click', () => {
  rebind = null;
  defaults.forEach((row, i) => controls[i] = [...row]);
  writeLocal('bubble-bots-keys', controls);
  drawBindings();
  bindingStatus.textContent = 'Teclas originales restauradas.';
});
document.querySelector('details').addEventListener('toggle', (event) => {
  if (!event.target.open) {
    rebind = null;
    bindingStatus.textContent = '';
  }
});
drawBindings();

button.addEventListener('click', () => {
  rebind = null;
  button.blur();
  toggle();
});
window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (event.target instanceof HTMLSelectElement) return;
  if (rebind && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    if (!event.repeat) changeBinding(code);
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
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

const padSlots = [null, null];
const padInputs = [{}, {}];
const padsStatus = document.querySelector('#pads');
function pollPads() {
  let pads;
  try { pads = Array.from(navigator.getGamepads?.() ?? []).filter(pad => pad?.mapping === 'standard'); }
  catch { pads = []; }
  let startPressed = false;
  for (let i = 0; i < padSlots.length; i++) {
    if (!pads.some(pad => pad.index === padSlots[i])) padSlots[i] = null;
  }
  for (const pad of pads) {
    const free = padSlots.indexOf(null);
    if (free >= 0 && !padSlots.includes(pad.index)) padSlots[free] = pad.index;
  }
  const label = padSlots.map((slot, i) => `J${i + 1}: ${slot === null ? 'sin mando' : 'mando conectado'}`).join(' · ');
  if (padsStatus.textContent !== label) padsStatus.textContent = label;
  for (let i = 0; i < padSlots.length; i++) {
    const pad = pads.find(item => item.index === padSlots[i]);
    const down = index => Boolean(pad?.buttons[index]?.pressed);
    const jump = down(0);
    const start = down(9);
    const fire = down(2) || down(7);
    const previous = padInputs[i];
    padInputs[i] = {
      left: down(14) || pad?.axes[0] < -0.35, right: down(15) || pad?.axes[0] > 0.35,
      jump, start, fire, jumpPressed: jump && !previous.jump, firePressed: fire && !previous.fire,
    };
    startPressed ||= start && !previous.start;
  }
  if (startPressed && !rebind && document.hasFocus()) toggle();
}

function surface(platform, center) {
  return platform.y - (platform.rise ?? 0) *
    Math.max(0, Math.min(1, (center - platform.x) / platform.w));
}

function move(actor, dt) {
  const previousFeet = actor.y + actor.h;
  const previousX = actor.x + actor.w / 2;
  const belt = actor.grounded && actor.vy >= 0 ? actor.platform?.belt ?? 0 : 0;
  actor.x += (actor.vx + belt) * dt;
  const center = actor.x + actor.w / 2;
  const wasGrounded = actor.grounded && actor.vy >= 0;
  actor.vy += 1300 * dt;
  actor.y += actor.vy * dt;
  actor.grounded = false;
  actor.platform = null;
  if (actor.vy < 0) return;
  for (const platform of platforms) {
    const top = surface(platform, center);
    const previousTop = surface(platform, previousX);
    const crossing = previousFeet <= previousTop + 0.01 && actor.y + actor.h >= top;
    const followingSlope = wasGrounded && platform.rise && Math.abs(previousFeet - previousTop) < 0.01;
    if (actor.x < platform.x + platform.w && actor.x + actor.w > platform.x &&
        (crossing || followingSlope) &&
        (!actor.platform || top < surface(actor.platform, center))) {
      actor.platform = platform;
    }
  }
  if (actor.platform) {
    actor.y = surface(actor.platform, center) - actor.h;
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
  const pad = padInputs[player.i];
  player.vx = (Number(keys.has(right) || Boolean(pad.right)) -
    Number(keys.has(left) || Boolean(pad.left))) * 245;
  if (player.vx) player.face = Math.sign(player.vx);
  if (player.grounded && (pressed.has(jump) || pad.jumpPressed)) {
    player.vy = -590;
    music.effect('jump');
  }
  move(player, dt);
  player.x = Math.max(0, Math.min(width - player.w, player.x));
  player.shield -= dt;
  player.cooldown -= dt;
  player.firing -= dt;
  if (keys.has(fire) || pressed.has(fire) || pad.fire || pad.firePressed) {
    const nearby = robots.find(robot => robot.mode === 'rolling' && robot.owner !== player.i &&
      robot.passDelay <= 0 && Math.abs(robot.x + robot.w / 2 - player.x - player.w / 2) < 54 &&
      Math.abs(robot.y + robot.h / 2 - player.y - player.h / 2) < 32);
    if (nearby) {
      player.cooldown = 0.24;
      player.firing = 0.13;
      nearby.owner = player.i;
      nearby.direction = player.face;
      nearby.timer = 1.25;
      nearby.passDelay = 0.24;
      nearby.passed = true;
      feedback = { text: '¡Pase! · Puntos ×2', color: theme.playerColors[player.i], until: clock + 1.2 };
      burst(nearby, theme.playerColors[player.i], 12);
      music.effect('launch', 3);
      return;
    }
    if (player.cooldown > 0) return;
    player.cooldown = 0.24;
    player.firing = 0.13;
    shots.push({
      ...body(player.x + player.w / 2 - 6, player.y + 23, 12, 12),
      vx: player.face * 480, timer: 0.62, color: theme.playerColors[player.i],
    });
    music.effect(player.i === 0 ? 'shotOne' : 'shotTwo');
  }
}

function updateRobot(robot, dt) {
  robot.timer -= dt;
  if (robot.kind === 'boss') {
    if (robot.x < 385) robot.direction = 1;
    if (robot.x > 505) robot.direction = -1;
    robot.vx = robot.direction * 60;
    move(robot, dt);
    if (robot.timer <= 0 && robots.filter(item => item.kind !== 'boss' && item.mode !== 'gone').length < 2) {
      const left = robot.lastSide === 1 || (robot.lastSide === 0 &&
        !robots.some(item => item !== robot && item.mode !== 'gone' && item.x < robot.x));
      robots.push(makeRobot(left ? 45 : 885, 502, left ? 1 : -1));
      robot.timer = 1.8;
    }
    return;
  }
  if (robot.mode === 'rolling') {
    robot.passDelay -= dt;
    if (robot.timer > 0 && Math.floor(clock * 45) !== robot.trailTick) {
      robot.trailTick = Math.floor(clock * 45);
      particles.push({ x: robot.x + robot.w / 2, y: robot.y + robot.h / 2,
        vx: -robot.direction * 55, vy: -20, life: 0.22, color: theme.playerColors[robot.owner], radius: 6 });
    }
  }
  if (robot.mode === 'trapped' && robot.timer <= 0) robot.mode = 'walking';
  if (robot.mode === 'rolling' && robot.timer <= 0) {
    popRobot(robot);
    return;
  }
  if (robot.mode === 'walking' && robot.platform) {
    const { x, w } = robot.platform;
    if (robot.x <= x && robot.direction < 0) robot.direction = 1;
    if (robot.x + robot.w >= x + w && robot.direction > 0) robot.direction = -1;
  }
  robot.vx = { walking: robot.kind === 'shield' ? 73 : 92, trapped: 0, rolling: 440 }[robot.mode] * robot.direction;
  move(robot, dt);
  if (robot.x < 0 || robot.x + robot.w > width) {
    if (robot.mode === 'rolling') popRobot(robot);
    robot.x = Math.max(0, Math.min(width - robot.w, robot.x));
    robot.direction = robot.x === 0 ? 1 : -1;
  }
}

function burst(actor, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 45 + Math.random() * 150;
    particles.push({ x: actor.x + actor.w / 2, y: actor.y + actor.h / 2,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.22 + Math.random() * 0.18, radius: 3, color });
  }
}

function popRobot(robot) {
  robot.mode = 'gone';
  score += 50;
  burst(robot, theme.playerColors[robot.owner], 8);
}

function impact(roller, target) {
  roller.combo += 1;
  bestCombo = Math.max(bestCombo, roller.combo);
  score += 100 * roller.combo * (roller.passed ? 2 : 1);
  burst(target, theme.playerColors[roller.owner], 14);
  if (roller.combo >= 2 || target.kind === 'boss') shake = 0.18;
  if (roller.combo >= 2) {
    const multiplier = roller.passed ? ' · Puntos ×2' : '';
    feedback = { text: `Combo ×${roller.combo}${multiplier}`, color: theme.playerColors[roller.owner], until: clock + 1.2 };
  }
  music.effect('hit', roller.combo);
}

function update(dt) {
  shake = Math.max(0, shake - dt);
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  particles = particles.filter(particle => particle.life > 0);
  const activePlayers = players.filter((player) => player.lives > 0);
  for (const player of activePlayers) updatePlayer(player, dt);
  for (const robot of robots) updateRobot(robot, dt);
  for (const shot of shots) {
    shot.x += shot.vx * dt;
    shot.timer -= dt;
    const hit = robots.find((robot) => robot.mode === 'walking' && overlaps(shot, robot));
    if (hit && shot.timer > 0) {
      shot.timer = 0;
      if (hit.kind === 'boss' || (hit.kind === 'shield' && Math.sign(shot.vx) !== hit.direction)) {
        burst(shot, '#ffdb9a', 5);
        music.effect('hit');
        continue;
      }
      hit.mode = 'trapped';
      hit.timer = 5;
      hit.trapColor = shot.color;
      burst(hit, shot.color, 6);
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
    robot.owner = kicker.i;
    robot.passDelay = 0.1;
    robot.passed = false;
    music.effect('launch');
  }
  for (const robot of robots) {
    if (robot.mode !== 'rolling') continue;
    for (const other of robots) {
      if (other !== robot && ['walking', 'trapped'].includes(other.mode) && overlaps(robot, other)) {
        if (other.kind === 'boss') {
          const side = -robot.direction;
          if (side !== other.lastSide) {
            other.lastSide = side;
            other.hp -= 1;
            impact(robot, other);
            if (!other.hp) other.mode = 'gone';
          } else {
            burst(other, '#ffdb9a', 7);
            music.effect('hit');
          }
          popRobot(robot);
          break;
        }
        other.mode = 'gone';
        impact(robot, other);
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
  if (!robots.length) {
    if (levelIndex === levels.length - 1) finish(true);
    else {
      const next = levels[levelIndex + 1];
      const tip = levelIndex === 0 ? 'Ataca a los robots con escudo por detrás.'
        : 'Golpea al capataz con burbujas desde lados alternados.';
      setState('between', `${next.name}\n${tip}`, 'Siguiente nivel');
    }
  } else if (players.every((player) => player.lives === 0)) {
    finish(false);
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

function drawPlayer(player) {
  const { x, y, face, shield, grounded, vx, i, firing } = player;
  const color = theme.playerColors[i];
  const stride = grounded && vx ? Math.sin(clock * 24) * 4 : 0;
  const tuck = grounded ? 0 : 3;
  const bob = stride ? Math.abs(stride) * 0.25 : 0;
  ctx.save();
  ctx.translate(x + 14, y + bob);
  ctx.scale(face, 1);
  ctx.globalAlpha = shield > 0 && Math.floor(shield * 14) % 2 ? 0.35 : 1;
  rect('#101728', -13 + stride, 27 - tuck, 11, 9);
  rect('#101728', 2 - stride, 27 - tuck, 11, 9);
  rect(i ? '#aa4e88' : theme.palette.suit, -11, 15, 22, 15);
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
  theme.costume(ctx, i, 0, 0);
  rect('#fff', 7, 9, 3, 3);
  rect(color, 8 + (firing > 0 ? 3 : 0), 18, 10, 6);
  if (firing > 0) rect('#fff1ce', 21, 19, 4, 3);
  ctx.restore();
}

function drawRobot(robot) {
  const { w, h, direction, mode, timer, kind, owner } = robot;
  const trapped = mode === 'trapped';
  const x = robot.x + (trapped ? Math.sin(clock * 29) * 2 : 0);
  const y = robot.y;
  const plating = kind === 'boss' ? '#be8dff' : kind === 'shield' ? '#e4aa58' : '#f06488';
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
  if (kind === 'boss') {
    for (let i = 0; i < 4; i++) rect(i < robot.hp ? '#ffcf88' : '#614c77', x + 4 + i * 18, y - 8, 14, 4);
    if (robot.lastSide) {
      const arrowX = x + (robot.lastSide > 0 ? -15 : w + 12);
      rect('#ffcf88', arrowX, y + 23, 5, 5);
    }
  }
  if (mode !== 'walking') {
    ctx.globalAlpha = trapped && timer < 1.6 && Math.floor(timer * 12) % 2 ? 0.35 : 1;
    bubble(x + w / 2, y + h / 2, 20, trapped ? robot.trapColor : theme.playerColors[owner]);
    ctx.globalAlpha = 1;
  }
}

function draw() {
  const palette = theme.palette;
  theme.scenery(ctx, width, height, clock);
  ctx.save();
  if (shake && !reduceMotion.matches) {
    ctx.translate(Math.sin(clock * 160) * shake * 22, Math.cos(clock * 190) * shake * 16);
  }
  for (const x of palette.scene === 'factory' ? [150, 480, 810] : []) {
    ctx.save();
    ctx.translate(x, 234);
    ctx.rotate(clock * 0.7 + x);
    for (let blade = 0; blade < 4; blade++) {
      rect('#333c59', 4, -7, 28, 14);
      ctx.rotate(Math.PI / 2);
    }
    rect('#495575', -6, -6, 12, 12);
    ctx.restore();
    rect(Math.sin(clock * 2 + x) > 0 ? '#6c8d9e' : '#3c4e6b', x - 3, 294, 6, 4);
  }
  for (const { x, y, w, belt, rise } of platforms) {
    if (rise) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y - rise);
      ctx.lineTo(x + w, y - rise + 14);
      ctx.lineTo(x, y + 14);
      ctx.closePath();
      ctx.fillStyle = palette.edge;
      ctx.fill();
      continue;
    }
    rect(palette.floor, x, y, w, 18);
    rect(palette.edge, x, y, w, 4);
    const offset = belt ? ((clock * belt) % 25 + 25) % 25 : 0;
    for (let bolt = x + 8 + offset; bolt < x + w - 8; bolt += belt ? 25 : 35) {
      rect(belt ? '#e4aa58' : palette.trim, bolt, y + 9, belt ? 8 : 3, 3);
    }
  }
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life * 2.5);
    rect(particle.color, particle.x, particle.y, particle.radius, particle.radius);
  }
  ctx.globalAlpha = 1;
  for (const robot of robots) drawRobot(robot);
  for (const shot of shots) bubble(shot.x + 6, shot.y + 6, 6, shot.color);
  for (const player of players) if (player.lives) drawPlayer(player);
  ctx.restore();
  rect('#12172a', 0, 0, width, 50);
  ctx.font = 'bold 19px system-ui';
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.playerColors[0];
  ctx.fillText(`J1  ·  ${players[0].lives} vidas`, 20, 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = theme.playerColors[1];
  ctx.fillText(`J2  ·  ${players[1].lives} vidas`, width - 20, 32);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d7def8';
  ctx.fillText(`${levelIndex + 1}/${levels.length} · ${levels[levelIndex].name}`, width / 2, 21);
  ctx.font = '14px system-ui';
  ctx.fillText(`${robots.length} robots · ${score} puntos · Combo máx. ×${bestCombo}`, width / 2, 41);
  if (feedback && feedback.until > clock) {
    ctx.font = 'bold 16px system-ui';
    const boxWidth = ctx.measureText(feedback.text).width + 22;
    rect('#12172a', (width - boxWidth) / 2, 57, boxWidth, 25);
    ctx.fillStyle = feedback.color;
    ctx.fillText(feedback.text, width / 2, 75);
  }
}

reset();
setState('ready', `Bubble Bots\nPulsa Empezar o Enter\nRécord local: ${record}`, 'Empezar');
let lastTime = 0;
function frame(time) {
  const dt = Math.min((time - lastTime) / 1000, 1 / 30);
  lastTime = time;
  pollPads();
  if (state === 'playing') {
    clock += dt;
    update(dt);
  }
  music.tick();
  pressed.clear();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
