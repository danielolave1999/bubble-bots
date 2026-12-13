'use strict';

const canvas = document.querySelector('#game');
const fullscreen = document.querySelector('#fullscreen');
const gamePage = canvas.closest('main');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#start');
const skipScene = document.querySelector('#skip-scene');
const roundPanel = document.querySelector('#round-panel');
const headerActions = button.parentElement;
const status = document.querySelector('#status');
const { width, height } = canvas;
const playerColors = ['#78eadf', '#ffa5d3'];
const playerNames = ['Daniel', 'Daniela'];
const mission = document.querySelector('#mission');
const defaults = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyF', 'KeyQ', 'KeyE', 'KeyR', 'KeyS'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyL', 'KeyP', 'KeyO', 'KeyI', 'ArrowDown'],
];
const keys = new Set();
const pressed = new Set();
const bufferedEdges = [0, 0];
const physicsStep = 1 / 60;
let accumulator = 0;
const inputActions = ['left', 'right', 'jump', 'fire', 'ability', 'dash', 'overdrive', 'drop'];
const inputBits = Object.fromEntries(inputActions.map((action, index) => [action, 1 << index]));
const touchPointers = new Map();
const lastDevice = ['keyboard', 'keyboard'];
let touchEdges = 0;
const touchControls = document.querySelector('#touch-controls');
const touchLayout = matchMedia('(pointer: coarse) and (orientation: landscape)');
const touchButtons = Object.fromEntries([...touchControls.querySelectorAll('button')]
  .map(key => [key.dataset.action, key]));
const touchIcons = {
  left:[8,24,63,127,63,24,8], right:[8,12,126,127,126,12,8], drop:[8,8,73,107,62,28,8],
  jump:[8,28,62,107,8,8,62], fire:[28,34,81,81,65,34,28], dash:[72,36,18,9,18,36,72],
  overdrive:[6,12,24,62,12,24,16], ability:[8,28,42,93,42,28,8], pause:[54,54,54,54,54,54,54],
};
for (const [action, key] of Object.entries({...touchButtons, pause: document.querySelector('#open-guide')})) {
  const icon = document.createElement('canvas');
  icon.width = icon.height = 7;
  icon.className = 'touch-icon';
  icon.setAttribute('aria-hidden', 'true');
  const ink = icon.getContext('2d');
  ink.fillStyle = {fire:'#70ffdc', dash:'#70ffdc', ability:'#ff96c8', overdrive:'#ffdc72'}[action] || '#e4efff';
  touchIcons[action].forEach((bits, y) => {
    for (let x = 0; x < 7; x++) if (bits & (64 >> x)) ink.fillRect(x, y, 1, 1);
  });
  key.append(icon);
}
const directions = inputBits.left | inputBits.right | inputBits.drop;
function holdTouch(id, bit, cancel = false) {
  const previous = touchPointers.get(id);
  if (previous === bit) return;
  if (bit === undefined) touchPointers.delete(id);
  else touchPointers.set(id, bit);
  let held = 0;
  for (const value of touchPointers.values()) held |= value;
  if (cancel && previous && !(held & previous)) {
    touchEdges &= ~previous;
    bufferedEdges[lan.isGuest() ? 1 : 0] &= ~previous;
  }
  if (bit) touchEdges |= bit;
  for (const action of inputActions) {
    touchButtons[action].toggleAttribute('data-held', !!(held & inputBits[action]));
  }
}
touchControls.addEventListener('pointerdown', event => {
  const key = event.target.closest('[data-action]');
  if (!key || state !== 'playing' || guide.open || presentation.active()) return;
  event.preventDefault();
  key.setPointerCapture(event.pointerId);
  lastDevice[lan.isGuest() ? 1 : 0] = 'touch';
  holdTouch(event.pointerId, inputBits[key.dataset.action]);
});
touchControls.addEventListener('pointermove', event => {
  const bit = touchPointers.get(event.pointerId);
  if (bit === undefined || (bit && !(bit & directions))) return;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-action]');
  // El cero mantiene la captura al pasar por el espacio entre flechas.
  holdTouch(event.pointerId, inputBits[target?.dataset.action] & directions, true);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  touchControls.addEventListener(type, event => holdTouch(event.pointerId, undefined, type !== 'pointerup'));
}
function clearTouch() {
  for (const id of touchPointers.keys()) holdTouch(id, undefined, true);
  touchEdges = 0;
}
touchLayout.addEventListener('change', clearTouch);
window.addEventListener('blur', clearTouch);
document.addEventListener('visibilitychange', clearTouch);
document.querySelector('#pressure-at').textContent = combat.highPressureAt;
const levels = combat.levels;
const greenhouseStart = levels.findIndex(level => level.stage === 'greenhouse');
const stages = [
  { name: 'Fábrica', start: 0, end: greenhouseStart },
  { name: 'Invernadero desbordado', start: greenhouseStart, end: levels.length },
];
const guide = document.querySelector('#guide');
let replaying = false;
const albumButtons = [...document.querySelectorAll('#album button')];
const guideTitle = document.querySelector('#guide-title');
const guideMission = document.querySelector('#guide-mission');
const closeGuide = document.querySelector('#close-guide');
const overdriveKeys = document.querySelector('#overdrive-keys');
const practice = document.querySelector('#practice');
const practiceLevel = document.querySelector('#practice-level');
const modeSummary = document.querySelector('#mode-summary');
const playMode = document.querySelector('#play-mode');
const stageStart = document.querySelector('#stage-start');
const stageLock = document.querySelector('#stage-lock');
const startingLives = document.querySelector('#starting-lives');
const pausedSettings = document.querySelector('#paused-settings');
const exitDialog = document.querySelector('#confirm-exit');
const exitAccept = document.querySelector('#exit-accept');
const exitCancel = document.querySelector('#exit-cancel');
let pendingExit = null;
document.querySelector('#end-round').addEventListener('click', () => {
  if (state === 'paused' && !lan.isGuest()) confirmEndRound(preparePractice);
});

function cancelExit() {
  pendingExit = null;
  exitDialog.close();
}
exitCancel.addEventListener('click', cancelExit);
// Una sola pulsación debe volver a la pausa, sin cerrar también el menú.
exitDialog.addEventListener('keydown', event => {
  if (event.key !== 'Escape' && event.code !== 'Escape') return;
  event.preventDefault();
  event.stopPropagation();
  cancelExit();
});
exitDialog.addEventListener('cancel', event => {
  event.preventDefault();
  cancelExit();
});
exitAccept.addEventListener('click', () => {
  if (!exitDialog.open || !guide.open) return;
  const action = pendingExit;
  cancelExit();
  action?.();
});
function confirmEndRound(action, label = 'Abandonar') {
  if (state !== 'paused' && state !== 'playing') {
    action();
    return;
  }
  if (exitDialog.open) return;
  document.querySelector('#exit-detail').textContent = lan.isGuest()
    ? 'Saldrás de la sala y se interrumpirá la partida en red.'
    : lan.isHost() ? 'Ambos jugadores perderán el avance de esta partida.'
      : 'Perderás el avance de esta partida. Tus récords y medallas anteriores se conservan.';
  exitAccept.textContent = label;
  pendingExit = action;
  exitDialog.showModal();
}
function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The game can still run when storage is unavailable. */ }
}
let greenhouseUnlocked = readLocal('bubble-bots-greenhouse-unlocked', false) === true;
music.restoreSettings();
const lightGraphics = document.querySelector('#light-graphics');
lightGraphics.checked = readLocal('bubble-bots-light-graphics', false) === true;
function resizeDrawingSurface() {
  const scale = lightGraphics.checked ? 0.75 : 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
resizeDrawingSurface();
lightGraphics.addEventListener('change', () => {
  writeLocal('bubble-bots-light-graphics', lightGraphics.checked);
  resizeDrawingSurface();
  nextDraw = 0;
});

fullscreen.hidden = !document.fullscreenEnabled || !gamePage.requestFullscreen;
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement === gamePage) await document.exitFullscreen();
    else await gamePage.requestFullscreen();
  } catch {
    fullscreen.textContent = 'Reintentar pantalla completa';
  }
});
document.addEventListener('fullscreenchange', () => {
  const active = document.fullscreenElement === gamePage;
  fullscreen.textContent = active ? 'Salir de pantalla completa' : 'Pantalla completa';
  fullscreen.setAttribute('aria-pressed', String(active));
});
const savedLives = readLocal('bubble-bots-starting-lives', '3');
if (Array.from(startingLives.options).some(option => option.value === savedLives)) {
  startingLives.value = savedLives;
}
let lifeLimit = 3;

const savedControls = readLocal('bubble-bots-keys', null);
const validCode = /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Control(Left|Right)|Numpad([0-9]|Add|Subtract|Multiply|Divide|Decimal)|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash)$/;
const validBindings = Array.isArray(savedControls) && savedControls.length === 2 &&
  savedControls.every(row => Array.isArray(row) && row.length >= 4 && row.length <= defaults[0].length &&
    row.every(code => typeof code === 'string' && validCode.test(code)) &&
    new Set(row).size === row.length);
const controls = validBindings ? savedControls : defaults.map(row => [...row]);
for (const [i, row] of controls.entries()) {
  while (row.length < defaults[i].length) {
    const fallback = Array.from('QPERTOIUYBNMCVXZGHJKSWADF').map(letter => `Key${letter}`);
    const otherDefaults = defaults[1 - i].slice(controls[1 - i].length);
    row.push([defaults[i][row.length], ...fallback].find(code =>
      !controls.flat().includes(code) && !otherDefaults.includes(code)));
  }
}
let record;
let players, robots, shots, platforms, particles, state, levelIndex, score, bestCombo;
let elapsed = 0, passes = 0;
let clock = 0;
let shake = 0;
let feedback;
let localSettings;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function body(x, y, w, h) {
  return { x, y: y - h, w, h, vx: 0, vy: 0, grounded: true };
}

let victoryData;
function setState(next, message, label, victory = null) {
  victoryData = victory;
  arcadeUI.celebrate(victory);
  if (state !== next) {
    if (exitDialog.open) cancelExit();
    accumulator = 0;
    bufferedEdges.fill(0);
  }
  if (next !== 'playing') clearTouch();
  if (state !== next) mission.textContent = next === 'won' && !practice.checked
    ? '¡Manchita a salvo!' : 'Rescata a Manchita';
  state = next;
  gamePage.dataset.state = next;
  const albumLocked = next === 'paused' || next === 'playing' || lan.inRoom();
  for (const item of albumButtons) item.disabled = albumLocked;
  document.querySelector('#album-lock').hidden = !albumLocked;
  const locationForButton = next === 'ready' ? roundPanel : headerActions;
  if (button.parentElement !== locationForButton) locationForButton.append(button);
  roundPanel.hidden = next === 'playing';
  document.querySelector('#result-dog').hidden = practice.checked || (next !== 'won' && next !== 'lost');
  music.setPlaying(next === 'playing', next === 'won' || next === 'lost');
  status.hidden = next === 'playing' || Boolean(victory);
  status.textContent = message;
  button.textContent = label;
  closeGuide.textContent = next === 'paused' ? 'Continuar' : 'Volver';
  guideTitle.textContent = next === 'paused' ? 'Pausa' : 'Menú de juego';
  guideMission.textContent = mission.textContent;
  button.disabled = lan.inRoom() && (lan.isGuest() || !lan.connected());
  const activeRound = next === 'playing' || next === 'paused';
  pausedSettings.hidden = next !== 'paused' || lan.isGuest();
  practice.disabled = practiceLevel.disabled = startingLives.disabled = activeRound || lan.isGuest();
  if (carom.active()) startingLives.disabled = true;
  playMode.disabled = activeRound || lan.inRoom();
  stageStart.disabled = activeRound || practiceLevel.value !== '' || lan.isGuest();
  refreshStageLock();
}

function stageOf(index) {
  return index >= greenhouseStart ? stages[1] : stages[0];
}

function isBossKind(kind) {
  return Object.hasOwn(bosses.designs, kind);
}

const crew = [...document.querySelectorAll('#crew button')];
for (const choice of crew) {
  choice.addEventListener('click', () => {
    if (playMode.disabled || choice.dataset.mode === playMode.value) return;
    playMode.value = choice.dataset.mode;
    playMode.dispatchEvent(new Event('change'));
  });
}

function showRoute() {
  const drill = carom.active() && carom.selected();
  const stage = stageOf(levelIndex);
  const room = levels[levelIndex];
  const count = drill ? carom.drills.length : stage.end - stage.start;
  const number = drill ? Number(drill.number) : levelIndex - stage.start + 1;
  const place = drill ? 'Jugadas de maestro' : stage.name;
  document.querySelector('#route').style.backgroundImage =
    `linear-gradient(90deg, #0b0c23f5, #11122db0 55%, #10132820), url("assets/${scenery.backdrop(room)}")`;
  document.querySelector('#route-place').textContent = `${place} · ${number} / ${count}`;
  document.querySelector('#route-name').textContent = drill ? drill.title : room.name;
  document.querySelector('#route-steps').replaceChildren(...Array.from({length: count}, (_, i) => {
    const step = document.createElement('span');
    step.classList.toggle('chosen', i === number - 1);
    return step;
  }));
}

function refreshStageLock() {
  for (const choice of crew) {
    choice.disabled = playMode.disabled;
    choice.setAttribute('aria-pressed', String(choice.dataset.mode === playMode.value));
  }
  if (levels[levelIndex]) showRoute();
  stageStart.options[1].disabled = !greenhouseUnlocked;
  stageLock.hidden = greenhouseUnlocked || lan.isGuest() || practice.checked || practiceLevel.value !== '';
  modeSummary.textContent = carom.active()
    ? carom.goal + ' Práctica sin límite de vidas ni guardado. Elige otra sala para salir.'
    : practice.checked
    ? 'Práctica · Una sala, energía al máximo y vidas infinitas para J1 o el técnico solista. Sin récords, medallas ni desbloqueos.'
    : practiceLevel.value !== ''
      ? 'Inicio libre · Juega desde esta sala y avanza a las siguientes sin desbloquear etapas. Elige «Primero de la etapa» para volver a campaña.'
      : 'Campaña · Rescata a Manchita. En Nivel inicial también puedes elegir una sala o entrenar en Jugadas de maestro.';
}

function unlockGreenhouse() {
  if (practice.checked || practiceLevel.value !== '' || greenhouseUnlocked) return;
  greenhouseUnlocked = true;
  writeLocal('bubble-bots-greenhouse-unlocked', true);
  refreshStageLock();
}

function isSolo() {
  return !lan.inRoom() && playMode.value !== 'coop';
}

function joinsRound(index) {
  return !isSolo() || playMode.value === `solo-${index + 1}`;
}

function inputSlot(index) {
  return isSolo() ? 0 : index;
}

function isLocalPlayer(index) {
  return !lan.inRoom() || index === (lan.isGuest() ? 1 : 0);
}

function recordKey() {
  return ['bubble-bots-record-v2', isSolo() ? 'solo' : 'coop',
    practiceLevel.value === '' ? 'campaign' : 'free',
    levels[initialLevel()].id, startingLives.value].join(':');
}

function initialLevel() {
  if (carom.active()) return carom.selected().level;
  if (practiceLevel.value !== '') return Number(practiceLevel.value);
  return greenhouseUnlocked && Number(stageStart.value) === greenhouseStart ? greenhouseStart : 0;
}

function medalKey() {
  return isSolo() ? 'bubble-bots-medals-solo' : 'bubble-bots-medals-coop';
}

function medalResults() {
  const saved = readLocal(medalKey(), {});
  if (!Array.isArray(saved)) return typeof saved === 'object' && saved !== null ? saved : {};
  const oldOrder = ['assembly', 'belts', 'foreman', 'seedbeds', 'channels', 'mother'];
  return Object.fromEntries(oldOrder.map((id, index) => [id, saved[index]]));
}

function renderMedals() {
  const results = medalResults();
  let earned = 0;
  const oldKey = isSolo() ? 'bubble-bots-record-solo' : 'bubble-bots-record';
  const history = stages.map((stage, i) => {
    const value = readLocal(oldKey + (i ? '-greenhouse' : ''), 0);
    return Number.isFinite(value) && value > 0 ? stage.name + ' · ' + value : '';
  }).filter(Boolean);
  document.querySelector('#legacy-records').textContent = history.length
    ? 'Récords anteriores (nivel y vidas desconocidos) · ' + history.join(' / ') : '';
  document.querySelector('#medal-mode').textContent = isSolo() ? 'Récords en solitario' : 'Récords cooperativos';
  const { node, token } = arcadeUI;
  const shelf = document.querySelector('#medal-results');
  const detail = document.querySelector('#medal-detail');
  detail.textContent = 'Elige una medalla para ver la marca y la meta.';
  shelf.replaceChildren();
  for (const stage of stages) {
    const group = node('div',undefined,'world-medals');
    group.append(node('h3',stage.name));
    for (const level of levels.slice(stage.start,stage.end)) {
      const { time, chain, challenge } = results[level.id] ?? {};
      const row = node('div',undefined,'room-medals');
      row.append(node('span',level.name));
      const options = [
        ['Tiempo', Number.isFinite(time) && time <= level.medalTime,
          'Mejor ' + (Number.isFinite(time) ? time.toFixed(1)+' s' : '—') + ' · Meta '+level.medalTime+' s'],
        ['Cadena', Number.isFinite(chain) && chain >= level.medalChain,
          'Mejor ' + (Number.isFinite(chain) ? '×'+chain : '—') + ' · Meta ×'+level.medalChain],
        ['Reto', challenge, combat.objective(level)]
      ];
      options.forEach(([label,on,info],i) => {
        const item = node('button',undefined,on ? 'earned' : 'pending');
        item.type = 'button';
        const text = level.name+' · '+label+(on ? ' · Conseguida' : ' · Pendiente')+' · '+info;
        item.setAttribute('aria-label',text);
        item.append(token(i,on));
        const reveal = () => {
          detail.textContent = text;
          shelf.querySelector('[aria-current]')?.removeAttribute('aria-current');
          item.setAttribute('aria-current','true');
        };
        item.addEventListener('focus',reveal);
        item.addEventListener('click',reveal);
        row.append(item);
        if (on) earned++;
      });
      group.append(row);
    }
    shelf.append(group);
  }
  document.querySelector('#collection').value = earned;
  document.querySelector('#medal-progress').textContent = `${earned} / ${levels.length * 3} medallas`;
}

function saveMedals() {
  if (practice.checked) return;
  const results = medalResults();
  const id = levels[levelIndex].id;
  const previous = results[id];
  const metrics = combat.roomMetrics();
  results[id] = {
    time: Math.min(Number.isFinite(previous?.time) ? previous.time : Infinity, metrics.time),
    chain: Math.max(Number.isFinite(previous?.chain) ? previous.chain : 0, metrics.chain),
    challenge: Boolean(previous?.challenge || metrics.challenge),
  };
  writeLocal(medalKey(), results);
}

function roomMedalSummary() {
  const { time, chain, challenge } = combat.roomMetrics();
  const { medalTime, medalChain } = levels[levelIndex];
  const earned = Number(time <= medalTime) + Number(chain >= medalChain) + Number(challenge);
  return `Medallas de la sala ${earned}/3 · ${time.toFixed(1)} s · Cadena ×${chain}`;
}

function readyMessage() {
  if (lan.awaitingChoice()) {
    setState('ready', 'Crea una sala o únete para jugar en red.', 'Abrir menú de partida');
    return;
  }
  if (carom.active()) {
    setState('ready', 'Jugadas de maestro · ' + carom.selected().number + '\n' + carom.title, 'Empezar jugada');
    return;
  }
  if (practice.checked) {
    setState('ready', `Práctica · ${stageOf(levelIndex).name}\n${levels[levelIndex].name}`, 'Empezar práctica');
    return;
  }
  const mode = practiceLevel.value === '' ? 'Campaña' : 'Inicio libre';
  const lives = startingLives.selectedOptions[0].textContent;
  const team = isSolo() ? playerNames.find((_, i) => joinsRound(i)) : 'Daniel y Daniela';
  setState('ready', `${mode} · ${levels[levelIndex].name}\n${team} · ${lives}\nRécord local: ${record}`, 'Empezar');
}

function preparePractice() {
  reset();
  readyMessage();
}
practice.addEventListener('change', () => {
  if (!practice.checked && carom.selected()) practiceLevel.value = '';
  preparePractice();
});
practiceLevel.addEventListener('change', () => {
  if (carom.selected()) practice.checked = true;
  preparePractice();
});
stageStart.addEventListener('change', preparePractice);
playMode.addEventListener('change', () => {
  preparePractice();
  drawBindings();
});
function reset() {
  presentation.clear();
  music.rewind();
  score = bestCombo = passes = elapsed = 0;
  if (carom.active()) {
    carom.prepare();
    return;
  }
  record = Math.max(0, Number(readLocal(recordKey(), 0)) || 0);
  lifeLimit = startingLives.value === 'unlimited' ? Infinity : Number(startingLives.value);
  if (practice.checked) loadLevel(initialLevel(), [Infinity, isSolo() ? Infinity : lifeLimit], [100, 100]);
  else loadLevel(initialLevel(), [lifeLimit, lifeLimit]);
}

startingLives.addEventListener('change', () => {
  writeLocal('bubble-bots-starting-lives', startingLives.value);
  if (state === 'ready') preparePractice();
});

function makeRobot(x, y, direction, kind = 'worker') {
  const boss = bosses.designs[kind];
  const design = boss ?? combat.guardian(kind);
  const hp = boss?.hp ?? 1;
  const robot = {
    ...body(x, y, design?.width ?? 30, design?.height ?? 28),
    direction, kind, mode: 'walking', timer: 0, hp, maxHp: hp,
  };
  return boss ? bosses.configure(robot) : combat.configure(robot);
}

function loadLevel(index, lives, energy = [0, 0], points = [0, 0]) {
  levelIndex = index;
  const level = levels[index];
  labelRoom(level);
  music.setTrack(roomTrack());
  platforms = level.platforms.map(platform => ({
    ...platform, homeX: platform.x, homeY: platform.y, shift: 0, shiftY: 0,
  }));
  ascent.reset(level);
  terrain.reset(level);
  const spawns = level.spawns ?? (index === greenhouseStart - 1 ? [437, 825] : [525, 725]);
  players = spawns.map((x, i) => ({
    ...body(x, combat.ground, 28, 36), i, face: i ? -1 : 1, lives: joinsRound(i) ? lives[i] : 0,
    shield: index ? 1.5 : 0, cooldown: 0, firing: 0, landing: 0, ability: 0, charge: 0,
    energy: energy[i], dash: 0, dashCooldown: 0, overdrive: 0, overdriveFlash: 0, pulse: 0,
    dropTimer: 0, jumpBuffer: 0, edgeTime: 0, magnetReady: false, points: points[i],
  }));
  robots = (level.ascent?.[0].robots ?? level.robots).map(args => {
    const actor = makeRobot(...args);
    return level.boss && !isBossKind(actor.kind) ? bosses.fromCeiling(actor) : actor;
  });
  shots = [];
  particles = [];
  shake = 0;
  feedback = null;
  combat.reset();
}

function labelRoom(level) {
  gamePage.dataset.world = level.stage ? 'greenhouse' : 'factory';
  canvas.setAttribute('aria-label', `Bubble Bots · ${carom.active() ? carom.title : level.name}`);
  document.body.style.setProperty('--room-accent', scenery.accent(level));
}

function networkFrame() {
  return {
    levelIndex, state, victoryData, message: status.textContent, practice: practice.checked, lifeSetting: startingLives.value,
    startRoom: practiceLevel.value, startStage: stageStart.value,
    clock, shake, feedback, score, bestCombo, passes, players, robots, shots, platforms, particles,
    track: music.trackName(), ascent: ascent.view(), combat: combat.view(), bosses: bosses.view(),
    greenhouse: greenhouse.view(), terrain: terrain.view(), presentation: presentation.view(),
  };
}

function applyNetworkFrame(view) {
  if (!levels[view.levelIndex]) return;
  if (levelIndex !== view.levelIndex) {
    levelIndex = view.levelIndex;
    labelRoom(levels[levelIndex]);
    ascent.reset(levels[levelIndex]);
    terrain.reset(levels[levelIndex]);
  }
  ({ clock, shake, feedback, score, bestCombo, passes, players, robots, shots, platforms, particles } = view);
  for (const player of players) if (player.lives === null) player.lives = Infinity;
  ascent.show(view.ascent);
  combat.show(view.combat);
  bosses.show(view.bosses);
  greenhouse.show(view.greenhouse);
  terrain.show(view.terrain);
  presentation.show(view.presentation);
  if (practice.checked !== view.practice) {
    practice.checked = view.practice;
  }
  if (view.lifeSetting !== undefined && startingLives.value !== view.lifeSetting) {
    startingLives.value = view.lifeSetting;
  }
  const startRoom = view.startRoom ?? String(levelIndex);
  const startStage = view.startStage ?? '0';
  const startChanged = practiceLevel.value !== startRoom || stageStart.value !== startStage;
  if (startChanged) {
    practiceLevel.value = startRoom;
    stageStart.value = startStage;
  }
  music.setTrack(view.track);
  if (startChanged) labelRoom(levels[levelIndex]);
  const message = view.state === 'ready' ? `${view.practice ? 'Práctica' : startRoom === '' ? 'Campaña' : 'Inicio libre'} · ${carom.active() ? carom.title : levels[levelIndex].name}\nEsperando que J1 empiece` : view.message;
  if (startChanged || state !== view.state || status.textContent !== message) setState(view.state, message, 'Invitado · J2', view.victoryData);
}

function lanModeChanged(active) {
  if (exitDialog.open) cancelExit();
  keys.clear();
  pressed.clear();
  if (active) {
    localSettings = { mode: playMode.value, practice: practice.checked, level: practiceLevel.value, stage: stageStart.value };
    if (lan.isGuest()) localSettings.lifeSetting = startingLives.value;
    playMode.value = 'coop';
  } else if (localSettings) {
    playMode.value = localSettings.mode;
    practice.checked = localSettings.practice;
    practiceLevel.value = localSettings.level;
    stageStart.value = localSettings.stage;
    if (localSettings.lifeSetting !== undefined) startingLives.value = localSettings.lifeSetting;
    localSettings = null;
  }
  preparePractice();
  drawBindings();
  lanPresenceChanged();
}

function lanPresenceChanged() {
  if (lan.isGuest()) {
    if (!lan.connected()) setState('paused', 'Esperando la conexión con J1', 'Invitado · J2');
  } else if (lan.isHost()) {
    if (!lan.connected() && state === 'playing') {
      keys.clear();
      pressed.clear();
      setState('paused', 'J2 se desconectó. Continúa cuando vuelva a la sala.', 'Continuar');
    } else if (state === 'ready') {
      if (lan.connected()) readyMessage();
      else setState('ready', 'Sala de red · Comparte el enlace con J2 desde el menú', 'Esperando a J2');
    }
  }
  button.disabled = lan.inRoom() && (lan.isGuest() || !lan.connected());
}

function roomTrack() {
  return levels[levelIndex].id;
}

function roomIntro() {
  const level = levels[levelIndex];
  if (!level.boss) return;
  const kind = level.stage ? 'root' : 'boss';
  music.effect('bossIntro');
  presentation.start('room', 3.6, { boss: true, kind, name: bosses.designs[kind].name,
    color: bosses.designs[kind].color }, () => {});
}

function storyScene(panel, done, fromFactory = false, replay = false) {
  if (!replay) music.setTrack('story');
  const color = ['#ffcd74', '#8becdf', '#fff387'][panel];
  const offset = panel === 1 && !fromFactory ? presentation.greenhouseEntry : 0;
  presentation.start('story', presentation.storyDuration(panel) - offset, { panel, color, offset, replay }, done);
}

function finish(won) {
  const challenge = `\n${combat.challengeStatus()}`;
  const prizes = won ? combat.bonusSummary() : '';
  if (practice.checked) {
    const title = won ? 'Nivel completado' : 'Se acabaron las vidas';
    setState(won ? 'won' : 'lost',
      `Práctica · ${levels[levelIndex].name}\n${title} · ${score} puntos · Mejor combo ×${bestCombo}${prizes}${challenge}`,
      'Repetir nivel');
    return;
  }
  const newRecord = score > record;
  if (newRecord) {
    record = score;
    writeLocal(recordKey(), record);
  }
  const title = won ? '¡Manchita está a salvo!' : 'Se acabaron las vidas\n¡Manchita aún te espera!';
  const medals = won ? `\n${roomMedalSummary()}` : '';
  setState(won ? 'won' : 'lost',
    `${title}\nPuntos: ${score} · Mejor combo ×${bestCombo}\n${newRecord ? '¡Nuevo récord!' : 'Récord local'} · ${record}${medals}${prizes}${challenge}`,
    won ? 'Jugar de nuevo' : 'Reintentar', won ? {
      total: score, best: bestCombo, mark: record, fresh: newRecord,
      metrics: combat.roomMetrics(), bonus: combat.view().bonus?.points ?? 0,
      objective: combat.challengeStatus().split(' · ').slice(1).join(' · ')
    } : {
      lost:true, total:score, best:bestCombo, mark:record, fresh:newRecord,
      metrics:combat.roomMetrics(), bonus:0, objective:combat.challengeStatus()
    });
}

function toggle() {
  if (lan.awaitingChoice()) {
    openGuide();
    return;
  }
  if (lan.isGuest() || (lan.isHost() && !lan.connected())) return;
  if (state === 'playing') {
    setState('paused', 'Pausa', 'Continuar');
  } else if (state === 'paused') {
    setState('playing', '', 'Pausar');
  } else {
    const retry = state === 'lost';
    reset();
    setState('playing', '', 'Pausar');
    if (!retry && !practice.checked && practiceLevel.value === '' &&
        (levelIndex === 0 || levelIndex === greenhouseStart)) {
      storyScene(levelIndex === greenhouseStart ? 1 : 0, () => music.setTrack(roomTrack()));
    } else roomIntro();
  }
}

const keyNames = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
  Space: 'Espacio', ShiftLeft: 'Mayús izq.', ShiftRight: 'Mayús der.' };
const actions = ['Izquierda', 'Derecha', 'Saltar', 'Disparar', 'Habilidad', 'Impulso', 'Sobrecarga', 'Bajar'];
const bindings = document.querySelector('#bindings');
const bindingStatus = document.querySelector('#binding-status');
let rebind = null;

function drawBindings() {
  const visiblePlayers = lan.isGuest() ? [1] : isSolo() || lan.isHost() ? [0] : [0, 1];
  const displayPlayer = index => index + 1;
  document.querySelector('#pass-guide').hidden = isSolo();
  document.querySelector('#rescue-guide').hidden = isSolo();
  overdriveKeys.textContent = visiblePlayers.map(player =>
    isSolo() ? keyLabel(controls[player][6]) : `J${displayPlayer(player)} · ${keyLabel(controls[player][6])}`).join(' / ');
  const fireKeys = visiblePlayers.map(player => keyLabel(controls[player][3])).join('/');
  document.querySelector('#launch-guide').textContent =
    `Dispara hasta atrapar a un robot. Acércate, mira hacia donde quieras enviarlo y pulsa ${fireKeys} para lanzar.`;
  bindings.replaceChildren(...visiblePlayers.map(player => {
    const group = document.createElement('fieldset');
    group.dataset.player = player;
    const legend = document.createElement('legend');
    legend.textContent = isSolo() ? playerNames.find((_, i) => joinsRound(i)) : `J${displayPlayer(player)} · ${playerNames[player]}`;
    group.append(legend);
    controls[player].forEach((code, action) => {
      const name = keyLabel(code);
      const technician = isSolo() ? Number(playMode.value === 'solo-2') + 1 : displayPlayer(player);
      const label = action === 4 ? (technician === 2 ? 'Pulso magnético' : 'Tiro cargado') : actions[action];
      const option = document.createElement('button');
      option.type = 'button';
      option.setAttribute('aria-pressed', 'false');
      option.textContent = `${label} · ${name}`;
      option.addEventListener('click', () => {
        if (state === 'playing') toggle();
        bindings.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        option.setAttribute('aria-pressed', 'true');
        rebind = { player, action };
        bindingStatus.textContent = `${label}. Pulsa una tecla o Esc para cancelar.`;
      });
      group.append(option);
    });
    return group;
  }));
}

function keyLabel(code) {
  return keyNames[code] ?? code.replace(/^(Key|Digit)/, '');
}

function changeBinding(code) {
  const { player, action } = rebind;
  if (code === 'Escape') {
    bindings.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    bindingStatus.textContent = 'Cambio cancelado.';
  } else if (!validCode.test(code)) {
    bindingStatus.textContent = 'Pulsa una letra, número, flecha, signo, Espacio, Mayús o Ctrl.';
    return;
  } else {
    const otherAction = controls[player].indexOf(code);
    const swap = otherAction !== -1 && otherAction !== action;
    const previous = controls[player][action];
    if (swap) controls[player][otherAction] = previous;
    controls[player][action] = code;
    writeLocal('bubble-bots-keys', controls);
    drawBindings();
    bindings.querySelector(`[data-player="${player}"]`).querySelectorAll('button')[action].focus();
    bindingStatus.textContent = swap
      ? `Tecla ${keyLabel(code)} guardada. ${actions[otherAction]} pasó a ${keyLabel(previous)}.`
      : `Tecla ${keyLabel(code)} guardada.`;
  }
  rebind = null;
}

document.querySelector('#restore').addEventListener('click', () => {
  rebind = null;
  for (const group of bindings.children) {
    const player = Number(group.dataset.player);
    controls[player] = [...defaults[player]];
  }
  writeLocal('bubble-bots-keys', controls);
  drawBindings();
  bindingStatus.textContent = 'Teclas originales restauradas.';
});
const menuSections = [...guide.querySelectorAll('.menu-sections button')];
guide.addEventListener('click', event => {
  if (event.isTrusted && event.target.closest('.menu-sections button, #crew button')) music.select();
});
for (const selected of menuSections) {
  selected.addEventListener('click', () => {
    rebind = null;
    bindings.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    bindingStatus.textContent = '';
    for (const section of menuSections) {
      section.setAttribute('aria-pressed', String(section === selected));
      document.getElementById(section.getAttribute('aria-controls')).hidden = section !== selected;
    }
    document.querySelector('#guide-stats').textContent = `${score} puntos · Mejor combo ×${bestCombo} · ${passes} pases`;
    document.querySelector('#guide-challenge').textContent = combat.challengeStatus();
    if (selected.getAttribute('aria-controls') === 'menu-manual') fieldGuide.show();
    if (selected.getAttribute('aria-controls') === 'menu-medals') renderMedals();
  });
}

function openGuide() {
  if (replaying) {
    presentation.complete();
    return;
  }
  if (guide.open) return;
  clearTouch();
  if (state === 'playing') toggle();
  keys.clear();
  pressed.clear();
  const initialTab = lan.awaitingChoice() ? document.querySelector('#network-tab') : menuSections[0];
  initialTab.click();
  if (touchLayout.matches && !fullscreen.hidden) document.querySelector('#menu-game').prepend(fullscreen);
  guide.showModal();
  guide.scrollTop = 0;
}
document.querySelector('#open-guide').addEventListener('click', openGuide);
guide.addEventListener('close', () => {
  if (guide.contains(fullscreen)) headerActions.insertBefore(fullscreen, document.querySelector('#open-guide'));
  if (exitDialog.open) cancelExit();
  rebind = null;
  bindings.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  bindingStatus.textContent = '';
  keys.clear();
  pressed.clear();
  if (state === 'paused') toggle();
});
drawBindings();

for (const item of albumButtons) {
  item.addEventListener('click', () => {
    if (replaying || lan.inRoom() || presentation.active() || item.disabled) return;
    replaying = true;
    gamePage.dataset.replay = '';
    guide.close();
    skipScene.textContent = 'Volver';
    storyScene(Number(item.dataset.panel), () => {
      replaying = false;
      delete gamePage.dataset.replay;
      skipScene.textContent = 'Omitir';
      guide.showModal();
      item.focus();
    }, true, true);
  });
}

function canSkipScene() {
  return replaying || state === 'playing' && !guide.open && !lan.isGuest() &&
    (!lan.isHost() || lan.connected()) && presentation.canSkip();
}

function skipCurrentScene() {
  if (!canSkipScene()) return;
  skipScene.hidden = true;
  pressed.clear();
  bufferedEdges.fill(0);
  clearTouch();
  presentation.complete();
}
skipScene.addEventListener('click', skipCurrentScene);

button.addEventListener('click', () => {
  rebind = null;
  button.blur();
  if (state === 'playing') openGuide();
  else toggle();
});
window.addEventListener('keydown', event => {
  if (!rebind) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!event.repeat) changeBinding(event.code);
}, true);
window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (guide.open) return;
  if (replaying && (code === 'Enter' || code === 'Escape')) {
    event.preventDefault();
    if (!event.repeat) skipCurrentScene();
    return;
  }
  if ((event.ctrlKey && !code.startsWith('Control')) || event.metaKey || event.altKey) return;
  if (code === 'Enter' && event.repeat) {
    event.preventDefault();
    return;
  }
  if (code === 'Enter' && !(event.target instanceof HTMLButtonElement) && canSkipScene()) {
    event.preventDefault();
    skipCurrentScene();
    return;
  }
  if (code === 'Escape') {
    event.preventDefault();
    if (!event.repeat) openGuide();
    return;
  }
  if (![...controls.flat(), 'Enter'].includes(code)) return;
  controls.forEach((row, i) => {
    if (row.includes(code)) lastDevice[i] = 'keyboard';
  });
  if (code === 'Enter' && event.target instanceof HTMLButtonElement) return;
  event.preventDefault();
  if (!keys.has(code)) {
    pressed.add(code);
    if (code === 'Enter') {
      if (state === 'playing') openGuide();
      else toggle();
    }
  }
  keys.add(code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  bufferedEdges.fill(0);
  keys.clear();
  pressed.clear();
  if (state === 'playing' && !lan.inRoom()) toggle();
});

const padSlots = [null, null];
function actionHint(index, binding, padLabel, action, touchLabel) {
  const slot = inputSlot(index);
  if (lastDevice[slot] === 'touch') return touchLabel;
  const pad = lan.isGuest() ? 0 : slot;
  const label = lastDevice[slot] === 'pad' && padSlots[pad] !== null
    ? padLabel : keyLabel(controls[slot][binding]);
  return label + ' · ' + action;
}
function overdriveHint(index) {
  return actionHint(index, 6, 'RB / R1', 'Activar sobrecarga', 'Toca Sobrecarga');
}
function launchHint(index) {
  return actionHint(index, 3, 'X / □', 'Lanzar', 'Toca Disparar');
}
const padInputs = [{}, {}];
const padsStatus = document.querySelector('#pads');
function sampleInput(slot, padSlot = slot) {
  const pad = padInputs[padSlot];
  let held = 0, edges = 0;
  for (const [i, action] of inputActions.entries()) {
    const code = controls[slot][i];
    const bit = inputBits[action];
    if (keys.has(code) || pad[action]) held |= bit;
    if (pressed.has(code) || pad[`${action}Pressed`]) edges |= bit;
  }
  if (slot === (lan.isGuest() ? 1 : 0)) {
    for (const bit of touchPointers.values()) held |= bit;
    edges |= touchEdges;
  }
  return { held, pressed: edges | bufferedEdges[slot] };
}

function pollPads() {
  let pads;
  try { pads = Array.from(navigator.getGamepads?.() ?? []).filter(pad => pad?.mapping === 'standard'); }
  catch { pads = []; }
  let startPressed = false, skipPressed = false;
  for (let i = 0; i < padSlots.length; i++) {
    if (!pads.some(pad => pad.index === padSlots[i])) padSlots[i] = null;
  }
  for (const pad of pads) {
    const free = padSlots.indexOf(null);
    if (free >= 0 && !padSlots.includes(pad.index)) padSlots[free] = pad.index;
  }
  const shownPads = lan.inRoom() ? padSlots.slice(0, 1) : padSlots;
  const label = shownPads.map((slot, i) => `J${lan.isGuest() ? 2 : i + 1}: ${slot === null ? 'sin mando' : 'mando conectado'}`).join(' · ');
  if (padsStatus.textContent !== label) padsStatus.textContent = label;
  for (let i = 0; i < padSlots.length; i++) {
    const pad = pads.find(item => item.index === padSlots[i]);
    const down = index => Boolean(pad?.buttons[index]?.pressed);
    const jump = down(0);
    const start = down(9);
    const skip = down(8);
    const fire = down(2) || down(7);
    const ability = down(1);
    const dash = down(4);
    const overdrive = down(5);
    const drop = down(13) || pad?.axes[1] > 0.55;
    const previous = padInputs[i];
    padInputs[i] = {
      left: down(14) || pad?.axes[0] < -0.35, right: down(15) || pad?.axes[0] > 0.35,
      jump, start, skip, fire, ability, abilityPressed: ability && !previous.ability,
      dash, overdrive, dashPressed: dash && !previous.dash,
      overdrivePressed: overdrive && !previous.overdrive,
      drop, dropPressed: drop && !previous.drop,
      jumpPressed: jump && !previous.jump, firePressed: fire && !previous.fire,
    };
    if (guide.open && !exitDialog.open && !rebind && pad) {
      const input = padInputs[i];
      const tab = menuSections.findIndex(s => s.getAttribute('aria-pressed') === 'true');
      const step = Number(input.overdrivePressed) - Number(input.dashPressed);
      if (step) {
        const section = menuSections[(tab + step + menuSections.length) % menuSections.length];
        section.click();
        section.focus();
      }
      const panel = document.getElementById(menuSections[tab]?.getAttribute('aria-controls'));
      if (panel?.matches('#menu-medals, #menu-manual')) {
        const items = [...panel.querySelectorAll('button:enabled, summary')].filter(el => el.getClientRects().length);
        const index = items.indexOf(document.activeElement);
        const stride = panel.id === 'menu-medals' ? 3 : 1;
        const moveBy = input.left && !previous.left ? -1 : input.right && !previous.right ? 1 :
          input.dropPressed ? stride : down(12) && !previous.up ? -stride : 0;
        if (moveBy && items.length) {
          const next = items[index < 0 ? 0 : (index+moveBy+items.length)%items.length];
          next.focus();
          // En una ventana sin foco Chrome cambia activeElement sin emitir focus.
          if (panel.id === 'menu-medals' && !next.hasAttribute('aria-current')) next.click();
        }
        if (input.jumpPressed && index >= 0) items[index].click();
      }
      input.up = down(12);
    }
    startPressed ||= start && !previous.start;
    if (i === 0 || !isSolo() && !lan.inRoom()) skipPressed ||= skip && !previous.skip;
    if (inputActions.some(action => padInputs[i][action] && !previous[action])) {
      lastDevice[lan.isGuest() ? 1 : i] = 'pad';
    }
  }
  if (startPressed && !rebind && document.hasFocus()) {
    if (replaying) skipCurrentScene();
    else if (exitDialog.open) cancelExit();
    else if (guide.open) guide.close();
    else if (state === 'playing' || state === 'paused') openGuide();
    else toggle();
  } else if (skipPressed && !rebind && document.hasFocus()) {
    skipCurrentScene();
  }
}

function surface(platform, center) {
  return platform.y - (platform.rise ?? 0) *
    Math.max(0, Math.min(1, (center - platform.x) / platform.w));
}

function move(actor, dt) {
  const previousY = actor.y;
  const previousFeet = actor.y + actor.h;
  const previousX = actor.x + actor.w / 2;
  const support = actor.grounded && actor.vy >= 0 && !(actor.dropTimer > 0 &&
    actor.platform === actor.dropThrough) ? actor.platform : null;
  actor.x += (actor.vx + (support?.belt ?? 0)) * dt + (support?.shift ?? 0);
  actor.y += support?.shiftY ?? 0;
  actor.hitWall = clampWallSide(actor, previousX - actor.w / 2);
  const center = actor.x + actor.w / 2;
  const wasGrounded = actor.grounded && actor.vy >= 0;
  actor.vy += 1300 * dt;
  actor.y += actor.vy * dt;
  actor.grounded = false;
  actor.platform = null;
  if (actor.vy < 0) {
    ascent.clampRising(actor, previousY);
    for (const wall of platforms) {
      const bottom = wall.y + wall.h;
      if (wall.solid && actor.x < wall.x + wall.w && actor.x + actor.w > wall.x &&
        previousY >= bottom && actor.y < bottom) {
        actor.y = bottom;
        actor.vy = 0;
      }
    }
    return;
  }
  for (const platform of platforms) {
    if (actor.dropTimer > 0 && platform === actor.dropThrough) continue;
    const top = surface(platform, center);
    const previousTop = surface(platform, previousX + (platform.shift ?? 0)) - (platform.shiftY ?? 0);
    const crossing = previousFeet <= previousTop + 0.01 && actor.y + actor.h >= top;
    const followingSlope = wasGrounded && (platform.rise || platform === support) &&
      Math.abs(previousFeet - previousTop) < 0.01;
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

function clampWallSide(actor, previousX) {
  const advance = actor.x - previousX;
  if (!advance) return false;
  const proposed = actor.x;
  for (const wall of platforms) {
    if (!wall.solid || actor.y >= wall.y + wall.h || actor.y + actor.h <= wall.y) continue;
    if (advance > 0 && previousX + actor.w <= wall.x && actor.x + actor.w > wall.x) {
      actor.x = wall.x - actor.w;
    } else if (advance < 0 && previousX >= wall.x + wall.w && actor.x < wall.x + wall.w) {
      actor.x = wall.x + wall.w;
    }
  }
  return actor.x !== proposed;
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
    a.y < b.y + b.h && a.y + a.h > b.y;
}

function launchShot(player, heavy = false, special = false) {
  const size = heavy ? 22 : 12;
  shots.push({
    ...body(player.x + (player.w - size) / 2, player.y + 17 + size / 2, size, size),
    vx: player.face * (heavy ? 385 : 480), timer: heavy ? 1.12 : 0.76,
    color: player.overdrive > 0 ? '#ffdf79' : playerColors[player.i], heavy, special, owner: player.i,
  });
  player.firing = heavy ? 0.22 : 0.13;
  music.effect(heavy ? 'launch' : player.i === 0 ? 'shotOne' : 'shotTwo');
}

function takePass(robot, player, airborne) {
  const teammate = robot.owner !== player.i;
  robot.owner = player.i;
  robot.direction = player.face;
  robot.timer = 1.75;
  robot.passDelay = 0.24;
  robot.passed ||= teammate;
  if (airborne) robot.vy = -240;
  if (teammate) passes += 1;
  const label = airborne ? '¡Desvío aéreo!' : '¡Pase!';
  feedback = { text: robot.passed ? `${label} · Puntos ×2` : label,
    color: playerColors[player.i], until: clock + 1.2 };
  burst(robot, playerColors[player.i], 12);
  music.effect(airborne ? 'redirect' : 'launch', 3);
}

function activateAbility(player) {
  if (player.ability > 0) return;
  if (player.i === 0) {
    player.charge = 0.28;
    player.ability = 1.85;
    music.effect('charge');
    return;
  }
  const target = robots.filter(robot => robot.mode === 'rolling' && robot.passDelay <= 0)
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
    combat.pulse(player);
  }
}

function updatePlayer(player, dt) {
  const input = lan.isHost() && player.i === 1 ? lan.takeInput() : sampleInput(inputSlot(player.i));
  const wantsOverdrive = input.pressed & inputBits.overdrive;
  const wantsJump = input.pressed & inputBits.jump;
  player.vx = (Number(Boolean(input.held & inputBits.right)) - Number(Boolean(input.held & inputBits.left))) * 272;
  if (player.vx && !player.dash) player.face = Math.sign(player.vx);
  player.dash = Math.max(0, player.dash - dt);
  if (!player.dash) player.dashTrail = null;
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.overdrive = Math.max(0, player.overdrive - dt);
  player.overdriveFlash = Math.max(0, player.overdriveFlash - dt);
  player.pulse = Math.max(0, player.pulse - dt);
  player.dropTimer = Math.max(0, player.dropTimer - dt);
  player.jumpBuffer = wantsJump ? 0.18 : Math.max(0, player.jumpBuffer - dt);
  if (wantsOverdrive) combat.overload(player);
  if (input.pressed & inputBits.dash) combat.startDash(player);
  if (player.dash > 0) {
    const trail = player.dashTrail ??= [];
    trail.unshift({ x: player.x, y: player.y });
    if (trail.length > 4) trail.pop();
    player.vx = player.face * 640;
    player.vy = player.grounded ? 0 : -1300 * dt;
  } else if (player.grounded && !player.platform?.solid && player.platform?.gate === undefined &&
    player.platform?.y < combat.ground &&
    (input.pressed & inputBits.drop)) {
    player.dropThrough = player.platform;
    player.dropTimer = 0.28;
  }
  // De los 180 ms reservados al rebote, solo los primeros 100 sirven en suelo.
  const groundRequest = wantsJump || (player.jumpBuffer >= 0.08 - 1e-9 && !player.dash);
  player.edgeTime = player.dash || player.dropTimer ? 0 : Math.max(0, player.edgeTime - dt);
  if ((player.grounded || player.edgeTime > 0) && !player.dropTimer && groundRequest) {
    player.vy = terrain.jumpSpeed(player);
    player.jumpBuffer = 0;
    music.effect('jump');
  }
  const fallSpeed = !player.grounded ? player.vy : 0;
  const previousFeet = player.y + player.h;
  const canLeaveEdge = player.grounded && player.vy === 0 && !player.dash && !player.dropTimer;
  move(player, dt);
  if (canLeaveEdge && !player.grounded) player.edgeTime = 0.08;
  if (combat.bounce(player, previousFeet) || player.grounded || player.vy < 0) player.edgeTime = 0;
  player.landing = Math.max(0, player.landing - dt);
  if (fallSpeed > 60 && player.grounded) {
    player.landing = Math.min(0.11, 0.04 + fallSpeed / 9000);
    burst(player, factoryPalette.trim, fallSpeed > 400 ? 5 : 2);
  }
  player.x = Math.max(0, Math.min(width - player.w, player.x));
  player.shield -= dt;
  player.hurt = Math.max(0, (player.hurt ?? 0) - dt);
  player.cooldown -= dt;
  player.firing -= dt;
  player.ability -= dt;
  if (player.charge > 0) {
    player.charge -= dt;
    if (player.charge <= 0) {
      launchShot(player, true, true);
      player.cooldown = Math.max(player.cooldown, 0.16);
    }
  }
  if (input.pressed & inputBits.ability) activateAbility(player);
  if ((input.pressed & inputBits.fire) && combat.launchNearby(player)) {
    player.cooldown = 0.24;
    player.firing = 0.13;
    return;
  }
  if ((input.held | input.pressed) & inputBits.fire) {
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
    player.cooldown = player.overdrive > 0 ? 0.16 : 0.24;
    player.firing = 0.13;
    launchShot(player, player.overdrive > 0);
  }
}

function updateRobot(robot, dt) {
  if (carom.active() && robot.mode !== 'rolling') return;
  if (isBossKind(robot.kind)) {
    bosses.update(robot, dt);
    return;
  }
  if (robot.arrivesAt !== undefined) {
    robot.y = Math.min(robot.arrivesAt - robot.h, robot.y + 246 * dt);
    if (robot.y + robot.h >= robot.arrivesAt) {
      delete robot.arrivesAt;
      robot.grounded = true;
      burst(robot, '#ffda88', 9);
    }
    return;
  }
  if (robot.mode === 'walking') {
    combat.walk(robot, dt);
    return;
  }
  robot.timer -= dt;
  if (robot.mode === 'rolling') {
    robot.passDelay -= dt;
    if (robot.timer > 0 && Math.floor(clock * 45) !== robot.trailTick) {
      robot.trailTick = Math.floor(clock * 45);
      particles.push({ x: robot.x + robot.w / 2, y: robot.y + robot.h / 2,
        vx: -robot.direction * 55, vy: -20, life: 0.22, color: playerColors[robot.owner], radius: 7, trail: true });
    }
  }
  if (robot.mode === 'trapped' && robot.timer <= 0) {
    robot.mode = 'walking';
    return;
  }
  if (robot.mode === 'rolling' && robot.timer <= 0) {
    popRobot(robot);
    return;
  }
  robot.vx = (robot.mode === 'trapped' ? 0 : robot.heavy ? 500 : 440) * robot.direction;
  move(robot, dt);
  if (robot.hitWall && robot.mode === 'rolling') {
    if (!combat.reflect(robot)) popRobot(robot);
    return;
  }
  combat.curveOnBelt(robot);
  greenhouse.applyCurrent(robot);
  if (robot.x < 0 || robot.x + robot.w > width) {
    robot.x = Math.max(0, Math.min(width - robot.w, robot.x));
    if (robot.mode === 'rolling') {
      if (combat.reflect(robot)) return;
      popRobot(robot);
    }
    robot.direction = robot.x === 0 ? 1 : -1;
  }
}

function burst(actor, color, count, flare = false) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (45 + Math.random() * 150) * (flare ? 1.5 : 1);
    particles.push({ x: actor.x + actor.w / 2, y: actor.y + actor.h / 2,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: (flare ? 0.38 : 0.22) + Math.random() * 0.18,
      radius: flare ? 5 + Math.random() * 5 : 3, color: flare && i % 3 === 0 ? '#fff4ba' : color, flare });
  }
}

function popRobot(robot) {
  robot.mode = 'gone';
  if (!robot.ammoOnly && !carom.active()) {
    combat.dropReward(robot);
    awardPoints(robot.owner, 50);
    combat.scorePopup(robot, 50, robot.owner, 0, robot.passed);
  }
  burst(robot, playerColors[robot.owner], 10, true);
  music.effect('bubblePop');
}

function awardPoints(owner, amount) {
  const previous = score;
  score += amount;
  if (!practice.checked && !carom.active() && Number.isFinite(lifeLimit) && !lan.isGuest()) {
    const earned = Math.floor(score / 10000) - Math.floor(previous / 10000);
    for (let i = 0; i < earned; i++) {
      const recipient = players.filter(p => p.lives > 0 && Number.isFinite(p.lives))
        .sort((a, b) => a.lives - b.lives || Number(b.i === owner) - Number(a.i === owner))[0];
      if (!recipient) break;
      recipient.lives++;
      recipient.lifeCount = recipient.lifeFlash > 0 ? recipient.lifeCount + 1 : 1;
      recipient.lifeFlash = 1.45;
    }
    if (earned) music.effect('oneUp');
  }
  players[owner].points += amount;
}

function impact(roller, target) {
  roller.combo = combat.addHit(roller, target);
  bestCombo = Math.max(bestCombo, roller.combo);
  const points = 100 * roller.combo * (roller.passed ? 2 : 1);
  awardPoints(roller.owner, points);
  combat.scorePopup(target, points, roller.owner, roller.combo, roller.passed);
  const bossHit = isBossKind(target.kind);
  burst(target, roller.passed ? '#ffcc67' : playerColors[roller.owner], bossHit ? 24 : 17, true);
  if (roller.combo >= 2 || bossHit) shake = bossHit ? 0.28 : 0.18;
  if (roller.combo >= 2) {
    const multiplier = roller.passed ? ' · Pase ×2' : '';
    const milestone = roller.combo >= 5 ? '★ ' : '';
    feedback = {
      text: `${milestone}Cadena ×${roller.combo}${multiplier} · +${points}`,
      color: roller.passed || milestone ? '#ffdf79' : playerColors[roller.owner], until: clock + 1.2,
    };
  }
  music.effect('chainHit', roller.combo);
  if (carom.active()) carom.hit(roller);
  else combat.checkChallenge(roller, target);
}

function startRoll(robot, player, direction, chain, passed = false) {
  if (!chain && carom.active()) carom.launched();
  robot.direction = direction;
  robot.mode = 'rolling';
  robot.timer = robot.heavy ? 2.05 : 1.8;
  robot.combo = 0;
  robot.owner = player.i;
  robot.passDelay = 0.16;
  robot.passed = passed;
  robot.chain = chain ?? { hits: 0, until: 0 };
  robot.rebounds = chain ? 0 : 1;
}

function update(dt) {
  elapsed += dt;
  for (const p of players) if (p.lifeFlash > 0) p.lifeFlash -= dt;
  terrain.step(dt);
  const swing = Math.sin(elapsed * 1.15);
  for (const platform of platforms) {
    if (!platform.travel && !platform.travelY) continue;
    const nextX = platform.homeX + swing * (platform.travel ?? 0);
    const nextY = platform.homeY + swing * (platform.travelY ?? 0);
    platform.shift = nextX - platform.x;
    platform.shiftY = nextY - platform.y;
    platform.x = nextX;
    platform.y = nextY;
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
  ascent.updateCamera(dt);
  if (combat.bonusActive()) {
    shots.length = 0;
    if (combat.stepBonus(dt)) completeLevel();
    return;
  }
  for (const robot of robots) updateRobot(robot, dt);
  combat.step(dt);
  for (const shot of shots) {
    const previousX = shot.x;
    shot.x += shot.vx * dt;
    shot.timer -= dt;
    if (clampWallSide(shot, previousX)) {
      shot.timer = 0;
      burst(shot, shot.color, 4);
      continue;
    }
    if (shot.timer > 0 && (terrain.intercept(shot) || combat.intercept(shot))) {
      shot.timer = 0;
      continue;
    }
    const hit = robots.find(robot => robot.mode === 'walking' && robot.arrivesAt === undefined && overlaps(shot, robot));
    if (hit && shot.timer > 0) {
      shot.timer = 0;
      combat.hitByShot(hit, shot);
    }
  }
  shots = shots.filter((shot) => shot.timer > 0 && shot.x < width && shot.x + shot.w > 0);
  for (const robot of robots) {
    if (robot.mode !== 'rolling') continue;
    for (const other of robots) {
      if (other === robot || other.arrivesAt !== undefined ||
          (other.mode !== 'walking' && other.mode !== 'trapped')) continue;
      if (isBossKind(other.kind)) {
        const contact = bosses.collision(other, robot);
        if (!contact) continue;
        if (contact === 'core') {
          other.hp -= 1;
          impact(robot, { ...bosses.core(other), kind: other.kind, hp: other.hp, maxHp: other.maxHp });
          if (other.hp) bosses.damage(other);
          else bosses.defeat(other);
        } else {
          burst(robot, '#ffdb9a', 7);
          music.effect('hit');
        }
        popRobot(robot);
        break;
      }
      if (!overlaps(robot, other)) continue;
      if (other.mode === 'walking' && combat.guardian(other.kind) && !combat.hitGuardian(other, robot)) {
        popRobot(robot);
        break;
      }
      if (!other.ammoOnly) impact(robot, other);
      else burst(other, playerColors[robot.owner], 8, true);
      if (other.mode === 'trapped') {
        startRoll(other, players[robot.owner], robot.direction, robot.chain, robot.passed);
        other.vy = -175;
      } else {
        other.mode = 'gone';
        if (!other.ammoOnly && !carom.active()) combat.dropReward(other);
      }
    }
  }
  robots = robots.filter((robot) => robot.mode !== 'gone');
  if (carom.active()) {
    carom.checkResult();
    return;
  }
  for (const player of activePlayers) {
    // Solo el desplazamiento activo protege. La recarga no prolonga la evasión.
    if (player.shield > 0 || player.dash > 0) continue;
    if (terrain.hitPlayer(player) || combat.hitPlayer(player) ||
      robots.some(robot => robot.mode === 'walking' && robot.arrivesAt === undefined &&
        !isBossKind(robot.kind) && overlaps(player, robot))) {
      player.lives -= 1;
      player.hurt = 0.18;
      player.shield = 1.5;
      player.vy = -300;
      player.edgeTime = 0;
      player.jumpBuffer = 0;
      player.charge = 0;
      music.effect('damage');
      if (player.lives === 0) {
        player.dashTrail = null;
        player.readyUntil = player.lifeFlash = 0;
        combat.startRescue(player);
      }
    }
  }
  if (players.every(player => player.lives === 0)) {
    finish(false);
  } else if (!robots.length && ascent.advance()) {
    if (!combat.beginBonus()) completeLevel();
  }
}

function completeLevel() {
  if (levelIndex === greenhouseStart - 1) unlockGreenhouse();
  saveMedals();
  if (practice.checked) {
    finish(true);
    return;
  }
  const nextIndex = levelIndex + 1;
  const nextRoom = () => {
    const awards = players.map(({lifeFlash, lifeCount}) => ({lifeFlash, lifeCount}));
    loadLevel(nextIndex, players.map(player => player.lives < lifeLimit ? player.lives + 1 : player.lives),
      players.map(player => player.energy), players.map(player => player.points));
    players.forEach((player,i) => Object.assign(player, awards[i]));
    roomIntro();
  };
  if (nextIndex === levels.length) {
    storyScene(2, () => finish(true));
  } else if (nextIndex === greenhouseStart) {
    storyScene(1, nextRoom, true);
  } else {
    music.setTrack('silence');
    music.effect('roomClear');
    const guardian = { furnace: 'piston', terraces: 'dona' }[levels[nextIndex].id];
    presentation.start('room', 1.05, { name: levels[nextIndex].name, guardian, color: '#85f4ed' }, nextRoom);
  }
}

stageStart.options[1].value = greenhouseStart;
practiceLevel.replaceChildren(new Option('Primero de la etapa', ''), ...stages.map(stage => {
  const group = document.createElement('optgroup');
  group.label = stage.name;
  for (let i = stage.start; i < stage.end; i++) {
    const level = levels[i];
    const type = level.boss ? 'Jefe · ' : level.ascent ? 'Ascenso · ' : '';
    group.append(new Option(type + level.name, i));
  }
  return group;
}));
const masterGroup = document.createElement('optgroup');
masterGroup.label = 'Jugadas de maestro · Práctica';
for (const drill of carom.drills) masterGroup.append(new Option(drill.number + ' · ' + drill.title, drill.id));
practiceLevel.append(masterGroup);
refreshStageLock();
preparePractice();
lan.init();

let lastTime = 0;
let nextDraw = 0;
let drawInterval = 0;
function simulateFrame(dt) {
  // Limitar la recuperación tras una pestaña suspendida a seis pasos.
  accumulator += Math.min(dt, 0.1);
  if (accumulator + 1e-9 < physicsStep) {
    for (let i = 0; i < 2; i++) bufferedEdges[i] = sampleInput(i).pressed;
    return;
  }
  while (accumulator + 1e-9 >= physicsStep && state === 'playing') {
    accumulator -= physicsStep;
    if (presentation.active()) presentation.step(physicsStep);
    else {
      clock += physicsStep;
      update(physicsStep);
    }
    bufferedEdges.fill(0);
    pressed.clear();
    touchEdges = 0;
    for (const pad of padInputs) {
      for (const action of inputActions) pad[action + 'Pressed'] = false;
    }
  }
}

// La recarga observada incluye las variantes de Daniela y de Sobrecarga.
function showRecharge(key, remaining) {
  if (!remaining && !key.hasAttribute('data-charging')) return;
  key.toggleAttribute('data-charging', remaining > 0);
  key.peak = remaining > 0 ? Math.max(key.peak || 0, remaining) : 0;
  const progress = key.peak ? Math.round(32 * (1 - remaining / key.peak)) : 32;
  if (progress === key.progress) return;
  key.progress = progress;
  key.style.setProperty('--progress', progress / 32 + 'turn');
}

function syncTouchHud() {
  if (!touchLayout.matches || state !== 'playing' || gamePage.hasAttribute('data-scene')) return;
  const player = players[lan.isGuest() || !joinsRound(0) ? 1 : 0];
  if (!player) return;
  showRecharge(touchButtons.dash, player.dashCooldown);
  showRecharge(touchButtons.ability, player.ability);
  showRecharge(touchButtons.fire, player.cooldown);
  touchButtons.fire.toggleAttribute('data-ready', !!combat.nearbyBubble(player));
  touchButtons.overdrive.toggleAttribute('data-ready', player.energy >= 100 || player.overdrive > 0);
}

function frame(time) {
  const dt = lastTime ? (time - lastTime) / 1000 : physicsStep;
  lastTime = time;
  pollPads();
  if (replaying) presentation.step(Math.min(dt, 0.1));
  else if (state === 'playing' && !lan.isGuest()) simulateFrame(dt);
  lan.tick(time);
  const scene = presentation.active();
  if (scene && touchPointers.size) clearTouch();
  gamePage.toggleAttribute('data-scene', !!scene);
  syncTouchHud();
  presentation.syncSubtitle();
  const showSkip = canSkipScene();
  if (skipScene.hidden === showSkip) skipScene.hidden = !showSkip;
  music.tick();
  touchEdges = 0;
  pressed.clear();
  const interval = state === 'playing' || replaying ? (lightGraphics.checked ? 1000 / 30 : 0) : 100;
  if (drawInterval !== interval) {
    drawInterval = interval;
    nextDraw = time;
  }
  if (time >= nextDraw) {
    draw();
    if (guide.open) fieldGuide.draw(time);
    nextDraw = interval ? time + interval - Math.min(interval, (time - nextDraw) % interval) : time;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
