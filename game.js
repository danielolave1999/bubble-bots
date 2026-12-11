'use strict';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const query = new URLSearchParams(location.search);
const worldCanvas = document.querySelector('#world3d');
const viewNotice = document.querySelector('#view-notice');
const viewLink = document.querySelector('#view-mode');
let worldRenderer;
if (query.get('vista') === '3d') {
  const use2D = () => {
    worldRenderer = null;
    worldCanvas.hidden = true;
    viewNotice.textContent = 'La vista 3D no está disponible en esta sesión. Puedes jugar con la vista 2D.';
    viewNotice.hidden = false;
  };
  viewLink.textContent = 'Volver a la vista 2D';
  viewLink.href = 'index.html?mision=azoteas';
  try {
    worldRenderer = createBots3D(worldCanvas);
    worldCanvas.hidden = !worldRenderer;
    if (!worldRenderer) use2D();
  } catch {
    use2D();
  }
  worldCanvas.addEventListener('webglcontextlost', use2D);
}
const button = document.querySelector('#start');
const status = document.querySelector('#status');
const { width, height } = canvas;
const defaults = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyF', 'KeyQ'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyL', 'KeyP'],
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
const rooftops = [
  {
    name: 'Azotea de emergencia',
    story: 'La torre quedó a oscuras. Lanza una burbuja contra cada generador.',
    platforms: [
      { x: 0, y: 502, w: 960 },
      { x: 80, y: 397, w: 310 }, { x: 570, y: 397, w: 310 },
      { x: 325, y: 292, w: 310 },
    ],
    robots: [[175, 502, 1], [765, 502, -1], [130, 397, 1], [740, 397, -1]],
    generators: [[745, 502], [280, 397]],
  },
  {
    name: 'Puentes de enlace',
    story: 'Los escudos bloquean el paso. Un pase de burbuja al generador alto despliega un puente.',
    platforms: [
      { x: 0, y: 502, w: 960 },
      { x: 60, y: 399, w: 250 }, { x: 650, y: 399, w: 250 },
      { x: 400, y: 395, w: 145, travel: 128 },
      { x: 230, y: 295, w: 195 }, { x: 535, y: 295, w: 195 },
      { x: 260, y: 190, w: 420 },
    ],
    robots: [[160, 502, 1, 'shield'], [730, 502, -1], [125, 399, 1],
      [715, 399, 1, 'shield'], [300, 295, 1], [610, 295, -1], [380, 190, 1, 'shield']],
    generators: [[755, 502], [550, 190, true]],
    shortcut: { x: 415, y: 295, w: 130 },
  },
  {
    name: 'Torre del Vigía',
    story: 'VIGÍA: «Detecté una falla y cerré la red». Restaura el generador y golpéalo por lados alternados.',
    platforms: [
      { x: 0, y: 502, w: 960 },
      { x: 60, y: 394, w: 295 }, { x: 605, y: 394, w: 295 },
      { x: 335, y: 284, w: 290 },
    ],
    robots: [[145, 502, 1], [795, 502, -1], [210, 394, -1], [435, 502, 1, 'boss']],
    generators: [[120, 394]],
  },
];
const classicButton = document.querySelector('#classic');
const rooftopButton = document.querySelector('#rooftops');
const restartMission = document.querySelector('#new-mission');
const missionTip = document.querySelector('#mission-tip');
const checkpointKey = 'bubble-bots-rooftops-checkpoint';
const missionRecordKey = 'bubble-bots-rooftops-record';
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
const validBindings = Array.isArray(savedControls) && savedControls.length === 2 &&
  savedControls.every(row => Array.isArray(row) && [4, 5].includes(row.length) &&
    row.every(code => typeof code === 'string' && validCode.test(code))) &&
  new Set(savedControls.flat()).size === savedControls.flat().length;
const controls = validBindings ? savedControls : defaults.map(row => [...row]);
for (const [i, row] of controls.entries()) {
  if (row.length === 4) {
    const fallback = Array.from('QPERTOIUYBNM').map(letter => `Key${letter}`);
    row.push([defaults[i][4], ...fallback].find(code => !controls.flat().includes(code)));
  }
}
let record = Math.max(0, Number(readLocal('bubble-bots-record', 0)) || 0);
let players, robots, shots, platforms, particles, state, levelIndex, score, bestCombo;
let currentLevels = levels;
let generators = [], nextSupply = 0, elapsed = 0, passes = 0, bestMission = null;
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
  classicButton.disabled = rooftopButton.disabled = next === 'playing';
  restartMission.hidden = currentLevels !== rooftops || !['ready', 'lost', 'won'].includes(next);
}

function checkpoint() {
  const save = readLocal(checkpointKey, null);
  if (!save || !Number.isInteger(save.level) || save.level < 1 || save.level >= rooftops.length ||
      !Array.isArray(save.lives) || save.lives.length !== 2 ||
      save.lives.some(lives => !Number.isInteger(lives) || lives < 1 || lives > 3) ||
      [save.score, save.combo, save.elapsed, save.passes].some(value => !Number.isFinite(value) || value < 0)) {
    return null;
  }
  return save;
}

function readyMessage() {
  if (currentLevels === levels) {
    setState('ready', `Bubble Bots\nPulsa Empezar o Enter\nRécord local: ${record}`, 'Empezar');
    return;
  }
  const saved = checkpoint();
  const stage = rooftops[levelIndex];
  const detail = bestMission?.time ? `\nMejor tiempo: ${formatTime(bestMission.time)}` : '';
  setState('ready', `Apagón en las azoteas · ${stage.name}\n${stage.story}${detail}`,
    saved ? 'Retomar misión' : 'Empezar misión');
}

function chooseCampaign(campaign) {
  currentLevels = campaign;
  const mission = campaign === rooftops;
  classicButton.setAttribute('aria-pressed', String(!mission));
  rooftopButton.setAttribute('aria-pressed', String(mission));
  missionTip.hidden = !mission;
  if (mission) {
    theme.choose('heroes');
    bestMission = readLocal(missionRecordKey, null);
  }
  reset();
  readyMessage();
}
classicButton.addEventListener('click', () => chooseCampaign(levels));
rooftopButton.addEventListener('click', () => chooseCampaign(rooftops));
restartMission.addEventListener('click', () => {
  writeLocal(checkpointKey, null);
  reset();
  readyMessage();
});

function reset() {
  music.rewind();
  const save = currentLevels === rooftops ? checkpoint() : null;
  score = save?.score ?? 0;
  bestCombo = save?.combo ?? 0;
  passes = save?.passes ?? 0;
  elapsed = save?.elapsed ?? 0;
  loadLevel(save?.level ?? 0, save?.lives ?? [3, 3]);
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
  const level = currentLevels[index];
  platforms = level.platforms.map(platform => ({ ...platform, homeX: platform.x, shift: 0 }));
  generators = (level.generators ?? []).map(([x, y, bridge]) => ({
    ...body(x, y, 42, 34), powered: false, bridge: Boolean(bridge),
  }));
  nextSupply = 0;
  music.setPower(0);
  const spawns = index === 2 ? [280, 650] : [410, 518];
  players = spawns.map((x, i) => ({
    ...body(x, 502, 28, 36), i, face: i ? -1 : 1, lives: lives[i],
    shield: index ? 1.5 : 0, cooldown: 0, firing: 0, landing: 0, ability: 0, charge: 0,
  }));
  robots = level.robots.map(args => makeRobot(...args));
  shots = [];
  particles = [];
  shake = 0;
  feedback = null;
}

function finish(won) {
  if (currentLevels === rooftops) {
    const title = won ? '¡Ciudad iluminada! El Vigía vuelve a proteger la red.' : 'La ciudad sigue a oscuras.';
    if (won) {
      writeLocal(checkpointKey, null);
      bestMission = {
        time: Math.min(elapsed, bestMission?.time || Infinity),
        passes: Math.max(passes, bestMission?.passes ?? 0),
        score: Math.max(score, bestMission?.score ?? 0),
      };
      writeLocal(missionRecordKey, bestMission);
    }
    const medals = won ? `\n${passes >= 2 ? '✓' : '○'} Dos pases · ${elapsed <= 240 ? '✓' : '○'} Menos de 4 min` : '';
    setState(won ? 'won' : 'lost',
      `${title}\n${score} puntos · ${passes} pases · ${formatTime(elapsed)}${medals}`,
      won ? 'Repetir misión' : 'Reintentar sala');
    return;
  }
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
const actions = ['Izquierda', 'Derecha', 'Saltar', 'Disparar', 'Habilidad'];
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
    const index = player * actions.length + action;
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
    const ability = down(1);
    const previous = padInputs[i];
    padInputs[i] = {
      left: down(14) || pad?.axes[0] < -0.35, right: down(15) || pad?.axes[0] > 0.35,
      jump, start, fire, ability, abilityPressed: ability && !previous.ability,
      jumpPressed: jump && !previous.jump, firePressed: fire && !previous.fire,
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
  const carry = actor.grounded && actor.vy >= 0 ? actor.platform?.shift ?? 0 : 0;
  actor.x += (actor.vx + belt) * dt + carry;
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

function formatTime(seconds) {
  const rounded = Math.floor(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
}

function launchShot(player, heavy = false) {
  const size = heavy ? 22 : 12;
  shots.push({
    ...body(player.x + (player.w - size) / 2, player.y + 17 + size / 2, size, size),
    vx: player.face * (heavy ? 385 : 480), timer: heavy ? 0.82 : 0.62,
    color: theme.playerColors[player.i], heavy,
  });
  player.firing = heavy ? 0.22 : 0.13;
  music.effect(heavy ? 'launch' : player.i === 0 ? 'shotOne' : 'shotTwo');
}

function takePass(robot, player, airborne) {
  robot.owner = player.i;
  robot.direction = player.face;
  robot.timer = 1.25;
  robot.passDelay = 0.24;
  robot.passed = true;
  if (airborne) robot.vy = -240;
  passes += 1;
  feedback = { text: airborne ? '¡Desvío aéreo! · Puntos ×2' : '¡Pase! · Puntos ×2',
    color: theme.playerColors[player.i], until: clock + 1.2 };
  burst(robot, theme.playerColors[player.i], 12);
  music.effect(airborne ? 'redirect' : 'launch', 3);
}

function activateAbility(player) {
  if (player.ability > 0) return;
  if (player.i === 0) {
    player.charge = 0.38;
    player.ability = 1.6;
    music.effect('charge');
    return;
  }
  const target = robots.filter(robot => robot.mode === 'rolling' && robot.passDelay <= 0 &&
    (robot.owner !== player.i || !players[0].lives))
    .map(robot => {
      const dx = robot.x + robot.w / 2 - player.x - player.w / 2;
      const dy = robot.y + robot.h / 2 - player.y - player.h / 2;
      return { robot, gap: Math.hypot(dx, dy), dx };
    })
    .filter(({ gap, dx }) => gap < 170 && Math.abs(dx) < 140)
    .sort((a, b) => a.gap - b.gap)[0];
  if (target) {
    player.ability = 1.15;
    takePass(target.robot, player, true);
  } else {
    feedback = { text: 'Acércate a una burbuja rodante', color: theme.playerColors[player.i], until: clock + 0.8 };
  }
}

function updatePlayer(player, dt) {
  const [left, right, jump, fire, ability] = controls[player.i];
  const pad = padInputs[player.i];
  player.vx = (Number(keys.has(right) || Boolean(pad.right)) -
    Number(keys.has(left) || Boolean(pad.left))) * 245;
  if (player.vx) player.face = Math.sign(player.vx);
  if (player.grounded && (pressed.has(jump) || pad.jumpPressed)) {
    player.vy = -590;
    music.effect('jump');
  }
  const falling = !player.grounded && player.vy > 60;
  move(player, dt);
  player.landing = Math.max(0, player.landing - dt);
  if (falling && player.grounded) {
    player.landing = 0.1;
    burst(player, theme.palette.trim, 4);
  }
  player.x = Math.max(0, Math.min(width - player.w, player.x));
  player.shield -= dt;
  player.cooldown -= dt;
  player.firing -= dt;
  if (currentLevels === rooftops) {
    player.ability -= dt;
    if (player.charge > 0) {
      player.charge -= dt;
      if (player.charge <= 0) launchShot(player, true);
    }
    if (pressed.has(ability) || pad.abilityPressed) activateAbility(player);
  }
  if (keys.has(fire) || pressed.has(fire) || pad.fire || pad.firePressed) {
    const nearby = robots.find(robot => robot.mode === 'rolling' && robot.owner !== player.i &&
      robot.passDelay <= 0 && Math.abs(robot.x + robot.w / 2 - player.x - player.w / 2) < 54 &&
      Math.abs(robot.y + robot.h / 2 - player.y - player.h / 2) < 32);
    if (nearby) {
      player.cooldown = 0.24;
      player.firing = 0.13;
      takePass(nearby, player, false);
      return;
    }
    if (player.cooldown > 0) return;
    player.cooldown = 0.24;
    player.firing = 0.13;
    launchShot(player);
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
        vx: -robot.direction * 55, vy: -20, life: 0.22, color: theme.playerColors[robot.owner], radius: 7, trail: true });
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
  robot.vx = { walking: robot.kind === 'shield' ? 73 : 92, trapped: 0, rolling: robot.heavy ? 500 : 440 }[robot.mode] * robot.direction;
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

function powerGenerators(roller) {
  for (const generator of generators) {
    if (!overlaps(roller, generator)) continue;
    const level = currentLevels[levelIndex];
    if (generator.bridge && roller.passed && !platforms.some(platform => platform.shortcut)) {
      platforms.push({ ...level.shortcut, shortcut: true });
      feedback = { text: '¡Puente desplegado!', color: '#a8d6ff', until: clock + 2 };
    }
    if (generator.powered) continue;
    generator.powered = true;
    score += roller.passed ? 400 : 200;
    burst(generator, '#fff0ad', 18);
    music.setPower(generators.filter(item => item.powered).length);
    music.effect('generator');
    feedback ??= { text: 'Generador encendido', color: '#fff0ad', until: clock + 1.5 };
    if (feedback.until <= clock) {
      feedback = { text: 'Generador encendido', color: '#fff0ad', until: clock + 1.5 };
    }
  }
}

function supplyRobots(dt) {
  nextSupply -= dt;
  if (nextSupply > 0) return;
  for (const generator of generators) {
    if (generator.powered) continue;
    const feet = generator.y + generator.h;
    const platform = platforms.find(item => item.y === feet && generator.x >= item.x &&
      generator.x < item.x + item.w);
    if (!platform || robots.some(robot => robot.kind !== 'boss' &&
        robot.x + robot.w > platform.x && robot.x < platform.x + platform.w &&
        Math.abs(robot.y + robot.h - feet) < 24)) continue;
    const right = generator.x - platform.x < 100;
    const x = generator.x + (right ? 90 : -90);
    robots.push(makeRobot(x, feet, right ? -1 : 1));
    nextSupply = 2.2;
    return;
  }
}

function update(dt) {
  elapsed += dt;
  for (const platform of platforms) {
    if (!platform.travel) continue;
    const nextX = platform.homeX + Math.sin(elapsed * 1.15) * platform.travel;
    platform.shift = nextX - platform.x;
    platform.x = nextX;
  }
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
      if (hit.kind === 'boss' || (hit.kind === 'shield' && !shot.heavy && Math.sign(shot.vx) !== hit.direction)) {
        burst(shot, '#ffdb9a', 5);
        music.effect('hit');
        continue;
      }
      hit.mode = 'trapped';
      hit.timer = 5;
      hit.trapColor = shot.color;
      hit.heavy = shot.heavy;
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
    robot.timer = robot.heavy ? 1.45 : 1.15;
    robot.combo = 0;
    robot.owner = kicker.i;
    robot.passDelay = 0.1;
    robot.passed = false;
    music.effect('launch');
  }
  for (const robot of robots) {
    if (robot.mode !== 'rolling') continue;
    powerGenerators(robot);
    for (const other of robots) {
      if (other !== robot && ['walking', 'trapped'].includes(other.mode) && overlaps(robot, other)) {
        if (other.kind === 'boss') {
          const side = -robot.direction;
          if (side !== other.lastSide && generators.every(generator => generator.powered)) {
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
      player.charge = 0;
      music.effect('damage');
    }
  }
  if (!robots.length && generators.every(generator => generator.powered)) {
    if (levelIndex === currentLevels.length - 1) finish(true);
    else {
      const next = currentLevels[levelIndex + 1];
      const tip = next.story ?? (levelIndex === 0 ? 'Ataca a los robots con escudo por detrás.'
        : 'Golpea al capataz con burbujas desde lados alternados.');
      if (currentLevels === rooftops) {
        writeLocal(checkpointKey, { level: levelIndex + 1,
          lives: players.map(player => Math.min(3, player.lives + 1)),
          score, combo: bestCombo, elapsed, passes });
      }
      setState('between', `${next.name}\n${tip}`, 'Siguiente nivel');
    }
  } else if (players.every((player) => player.lives === 0)) {
    finish(false);
  } else {
    supplyRobots(dt);
  }
}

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
  const color = theme.playerColors[i];
  const stride = grounded && vx ? Math.sin(clock * 24) * 4 : 0;
  const tuck = grounded ? 0 : 3;
  const bob = stride ? Math.abs(stride) * 0.25 : 0;
  ctx.save();
  ctx.translate(x + 14, y + bob);
  ctx.scale(face, 1);
  if (player.landing > 0) {
    ctx.translate(0, 3);
    ctx.scale(1.12, 0.92);
  }
  ctx.globalAlpha = shield > 0 && Math.floor(shield * 14) % 2 ? 0.35 : 1;
  if (botsArt.player(ctx, player, theme.palette.scene, clock, reduceMotion.matches)) {
    if (player.charge > 0) bubble(21, 20, 5 + (0.38 - player.charge) * 24, color);
    ctx.restore();
    return;
  }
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
  if (player.charge > 0) bubble(21, 20, 5 + (0.38 - player.charge) * 24, color);
  ctx.restore();
}

function drawRobot(robot) {
  const { w, h, direction, mode, timer, kind, owner } = robot;
  const trapped = mode === 'trapped';
  const x = robot.x + (trapped ? Math.sin(clock * 29) * 2 : 0);
  const y = robot.y;
  const plating = kind === 'boss' ? '#be8dff' : kind === 'shield' ? '#e4aa58' : '#f06488';
  if (!botsArt.robot(ctx, { ...robot, x }, currentLevels === rooftops, clock, reduceMotion.matches)) {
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
  }
  if (kind === 'boss') {
    rect('#151929', x - 1, y - 18, w + 2, 8);
    for (let i = 0; i < 4; i++) rect(i < robot.hp ? '#ffcf88' : '#614c77', x + 4 + i * 18, y - 16, 14, 4);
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
  if (worldRenderer) {
    ctx.clearRect(0, 0, width, height);
    worldRenderer.draw({
      players, robots, platforms, shots, generators, particles, clock, levelIndex,
      rooftop: currentLevels === rooftops,
      palette: theme.palette, colors: theme.playerColors,
      shake: reduceMotion.matches ? 0 : shake,
      reducedMotion: reduceMotion.matches,
    });
    drawHud();
    return;
  }
  const palette = theme.palette;
  const power = generators.filter(item => item.powered).length;
  const cityPower = power && currentLevels === rooftops && levelIndex === 2 ? 2 : power;
  const illustrated = botsArt.background(ctx, palette.scene, cityPower, clock);
  if (!illustrated) theme.scenery(ctx, width, height, clock, power);
  ctx.save();
  if (shake && !reduceMotion.matches) {
    ctx.translate(Math.sin(clock * 160) * shake * 22, Math.cos(clock * 190) * shake * 16);
  }
  for (const x of !illustrated && palette.scene === 'factory' ? [150, 480, 810] : []) {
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
    const steel = ctx.createLinearGradient(0, y, 0, y + 18);
    steel.addColorStop(0, palette.edge);
    steel.addColorStop(0.27, palette.floor);
    steel.addColorStop(0.82, '#172035');
    steel.addColorStop(1, palette.floor);
    rect('#101524b0', x + 4, y + 5, w - 4, 17);
    rect(steel, x, y, w, 18);
    rect(palette.trim, x, y, w, 2);
    const offset = belt ? ((clock * belt) % 25 + 25) % 25 : 0;
    for (let bolt = x + 8 + offset; bolt < x + w - 8; bolt += belt ? 25 : 35) {
      rect('#11172b', bolt - 1, y + 8, belt ? 10 : 5, 5);
      rect(belt ? '#e4aa58' : palette.trim, bolt, y + 9, belt ? 8 : 3, 2);
    }
  }
  for (const platform of platforms) {
    if (platform.travel || platform.shortcut) {
      rect('#8ed9ec', platform.x + 4, platform.y + 10, platform.w - 8, 3);
    }
  }
  for (const generator of generators) {
    const { x, y, w, h, powered } = generator;
    if (powered) {
      const glow = ctx.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, 52);
      glow.addColorStop(0, '#ffdfa86b');
      glow.addColorStop(1, '#ffdfa800');
      rect(glow, x - 40, y - 40, w + 80, h + 80);
    }
    rect('#12182b', x, y, w, h);
    rect(powered ? '#fff0ad' : '#d784a6', x + 4, y + 4, w - 8, 5);
    rect('#58718d', x + 7, y + 13, w - 14, 14);
    rect(powered ? '#fff0ad' : '#8c586f', x + 17, y + 15, 7, 10);
  }
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life * 2.5);
    if (particle.trail) {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius * Math.min(1, particle.life * 7), 0, Math.PI * 2);
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 1.4;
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
  for (const robot of robots) drawRobot(robot);
  for (const shot of shots) bubble(shot.x + shot.w / 2, shot.y + shot.h / 2, shot.w / 2, shot.color);
  for (const player of players) if (player.lives) drawPlayer(player);
  ctx.restore();
  drawHud();
}

function drawHud() {
  const power = generators.filter(item => item.powered).length;
  const hudShade = ctx.createLinearGradient(0, 0, 0, 61);
  hudShade.addColorStop(0, '#101426');
  hudShade.addColorStop(0.75, '#101426e8');
  hudShade.addColorStop(1, '#10142600');
  rect(hudShade, 0, 0, width, 61);
  rect('#42566d', 16, 45, width - 32, 1);
  ctx.font = 'bold 19px system-ui';
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.playerColors[0];
  ctx.fillText(`J1  ·  ${players[0].lives} vidas`, 20, 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = theme.playerColors[1];
  ctx.fillText(`J2  ·  ${players[1].lives} vidas`, width - 20, 32);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d7def8';
  ctx.fillText(`${levelIndex + 1}/${currentLevels.length} · ${currentLevels[levelIndex].name}`, width / 2, 21);
  ctx.font = '14px system-ui';
  const objective = currentLevels === rooftops ? ` · Energía ${power}/${generators.length} · ${formatTime(elapsed)}` : '';
  ctx.fillText(`${robots.length} robots · ${score} puntos · Combo máx. ×${bestCombo}${objective}`, width / 2, 41);
  if (feedback && feedback.until > clock) {
    ctx.font = 'bold 16px system-ui';
    const boxWidth = ctx.measureText(feedback.text).width + 22;
    rect('#12172a', (width - boxWidth) / 2, 57, boxWidth, 25);
    ctx.fillStyle = feedback.color;
    ctx.fillText(feedback.text, width / 2, 75);
  }
}

if (query.get('mision') === 'azoteas' || query.get('vista') === '3d') {
  chooseCampaign(rooftops);
} else {
  reset();
  readyMessage();
}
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
