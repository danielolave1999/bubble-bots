'use strict';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const start = document.querySelector('#start');
const status = document.querySelector('#status');
const timed = document.querySelector('#timed');
const practice = document.querySelector('#practice');
const recordKey = 'cafeteria-record';
const products = {
  coffee: { label: 'Café', color: '#6f3d48', duration: 1.1 },
  cocoa: { label: 'Chocolate', color: '#a35952', duration: 1.45 },
  tart: { label: 'Tarta', color: '#dc628d', duration: 1.55 },
  cookie: { label: 'Galleta', color: '#d39153', duration: 1.05 },
};
const shifts = [
  { name: 'Turno de tarde', seconds: 90, orders: [
    ['coffee', 'tart'], ['cocoa', 'cookie'], ['coffee', 'cookie'],
    ['cocoa', 'tart'], ['coffee', 'tart'],
  ] },
  { name: 'Hora punta', seconds: 75, orders: [
    ['cocoa', 'tart'], ['coffee', 'cookie'], ['cocoa', 'cookie'], ['coffee', 'tart'],
    ['coffee', 'cookie'], ['cocoa', 'tart'], ['cocoa', 'cookie'],
  ] },
];
const layouts = [
  { x: 93, y: 260, role: 0, product: 'coffee' },
  { x: 93, y: 389, role: 0, product: 'cocoa' },
  { x: 867, y: 260, role: 1, product: 'tart' },
  { x: 867, y: 389, role: 1, product: 'cookie' },
];
const sinks = [{ x: 286, y: 444 }, { x: 674, y: 444 }];
const traySpots = [{ x: 480, y: 260 }, { x: 480, y: 390 }];
const controls = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyL'],
];
const colors = ['#9ae9d7', '#ffa5d3'];
const keys = new Set(), pressed = new Set();
const validKeys = new Set([...controls.flat(), 'Enter', 'Escape']);
let state, players, stations, tickets, queue, shiftIndex, remaining, score, served, freeplay = false;
let record = 0;
try { record = Math.max(0, Number(localStorage.getItem(recordKey)) || 0); }
catch { /* Scores are optional when storage is unavailable. */ }

function setState(next, message, label) {
  state = next;
  status.hidden = state === 'playing';
  status.textContent = message;
  start.textContent = label;
  timed.disabled = practice.disabled = state === 'playing' || state === 'paused';
  music.setPlaying(state === 'playing', ['between', 'won', 'lost'].includes(state));
}

function loadShift(index) {
  shiftIndex = index;
  queue = 0;
  served = 0;
  remaining = shifts[index].seconds;
  players = [305, 655].map((x, i) => ({
    x, y: 324, i, carrying: null, notice: '', noticeTime: 0, walk: 0,
  }));
  stations = layouts.map(layout => ({ ...layout, seconds: 0, mode: 'idle' }));
  tickets = traySpots.map(() => nextTicket());
}

function nextTicket() {
  const recipe = shifts[shiftIndex].orders[queue];
  if (!recipe) return null;
  return { number: ++queue, recipe, placed: [false, false] };
}

function reset() {
  music.rewind();
  score = 0;
  loadShift(0);
}

function ready() {
  const mode = freeplay ? 'Practiquen sin reloj' : 'Completen dos turnos';
  setState('ready', `${mode}\nPreparen ambos productos y llévenlos a la bandeja del mismo número.`, 'Abrir cafetería');
}

function toggle() {
  if (state === 'playing') {
    setState('paused', 'Pausa', 'Continuar');
  } else {
    if (state === 'between') loadShift(shiftIndex + 1);
    else if (state !== 'paused') reset();
    setState('playing', '', 'Pausar');
  }
}

function chooseMode(practiceMode) {
  freeplay = practiceMode;
  timed.setAttribute('aria-pressed', String(!freeplay));
  practice.setAttribute('aria-pressed', String(freeplay));
  reset();
  ready();
}

timed.addEventListener('click', () => chooseMode(false));
practice.addEventListener('click', () => chooseMode(true));
start.addEventListener('click', () => {
  start.blur();
  toggle();
});
window.addEventListener('keydown', event => {
  const code = event.code;
  if (!validKeys.has(code) || event.ctrlKey || event.metaKey || event.altKey) return;
  if (code === 'Enter' && event.target instanceof HTMLElement && event.target.closest('button, a')) return;
  event.preventDefault();
  if (!keys.has(code)) {
    pressed.add(code);
    if (code === 'Enter' || (code === 'Escape' && ['playing', 'paused'].includes(state))) toggle();
  }
  keys.add(code);
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  pressed.clear();
  if (state === 'playing') toggle();
});

function notify(player, message) {
  player.notice = message;
  player.noticeTime = 1.7;
}

function deliver(player, index) {
  const ticket = tickets[index];
  if (!ticket) {
    notify(player, 'Bandeja libre');
    return;
  }
  if (!player.carrying || player.carrying !== ticket.recipe[player.i] || ticket.placed[player.i]) {
    notify(player, ticket.placed[player.i] ? 'Tu parte ya está servida' : `Hace falta: ${products[ticket.recipe[player.i]].label}`);
    return;
  }
  ticket.placed[player.i] = true;
  player.carrying = null;
  if (ticket.placed.every(Boolean)) {
    score += 100;
    served += 1;
    tickets[index] = nextTicket();
    music.effect('serve');
    notify(player, '¡Pedido servido!');
  } else {
    music.effect('tray');
    notify(player, 'Dejado en la bandeja');
  }
}

function useStation(player, station) {
  const product = products[station.product];
  if (station.mode === 'idle') {
    station.mode = 'cooking';
    station.seconds = product.duration;
    music.effect('brew');
    notify(player, `Preparando: ${product.label}`);
  } else if (station.mode === 'cooking') {
    notify(player, 'Todavía se está preparando');
  } else if (player.carrying) {
    notify(player, 'Tienes las manos ocupadas');
  } else {
    player.carrying = station.product;
    station.mode = 'idle';
    music.effect('pickup');
    notify(player, product.label);
  }
}

function interact(player) {
  const targets = [
    ...stations.filter(station => station.role === player.i),
    ...traySpots.map((spot, index) => ({ ...spot, index })),
    { ...sinks[player.i], sink: true },
  ];
  const nearest = targets.map(target => ({
    target, distance: Math.hypot(player.x - target.x, player.y - target.y),
  })).sort((a, b) => a.distance - b.distance)[0];
  if (nearest.distance > 68) {
    notify(player, 'Acércate a una estación');
    return;
  }
  const { target } = nearest;
  if (target.sink) {
    player.carrying = null;
    music.effect('tray');
    notify(player, 'Manos libres');
  } else if (target.product) {
    useStation(player, target);
  } else {
    deliver(player, target.index);
  }
}

function endShift(complete) {
  if (complete && !freeplay) score += Math.floor(remaining) * 2;
  if (complete && shiftIndex < shifts.length - 1) {
    setState('between', `¡Turno completo!\nSiguiente: ${shifts[shiftIndex + 1].name}`, 'Empezar segundo turno');
    return;
  }
  if (!freeplay && score > record) {
    record = score;
    try { localStorage.setItem(recordKey, String(record)); }
    catch { /* The session still shows the new score. */ }
  }
  const title = complete ? '¡Cafetería cerrada con todos los pedidos servidos!' : 'Se acabó el turno';
  const result = freeplay ? 'Práctica completada' : `${score} puntos · Récord: ${record}`;
  setState(complete ? 'won' : 'lost', `${title}\n${result}`, 'Volver a jugar');
}

function update(dt) {
  if (!freeplay) remaining = Math.max(0, remaining - dt);
  for (const station of stations) {
    if (station.mode !== 'cooking') continue;
    station.seconds -= dt;
    if (station.seconds <= 0) station.mode = 'ready';
  }
  for (const player of players) {
    const [left, right, up, down, action] = controls[player.i];
    const dx = Number(keys.has(right)) - Number(keys.has(left));
    const dy = Number(keys.has(down)) - Number(keys.has(up));
    const speed = 210 * dt / (dx && dy ? Math.SQRT2 : 1);
    const low = player.i ? 516 : 34;
    const high = player.i ? 926 : 444;
    player.x = Math.max(low, Math.min(high, player.x + dx * speed));
    player.y = Math.max(225, Math.min(454, player.y + dy * speed));
    player.walk = dx || dy ? player.walk + dt * 22 : 0;
    player.noticeTime -= dt;
    if (pressed.has(action)) interact(player);
  }
  if (served === shifts[shiftIndex].orders.length) endShift(true);
  else if (!freeplay && !remaining) endShift(false);
}

function box(color, x, y, w, h, radius = 0) {
  ctx.fillStyle = color;
  if (!radius) {
    ctx.fillRect(x, y, w, h);
    return;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function text(value, x, y, size, color = '#fff3eb', align = 'center') {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.font = `bold ${size}px system-ui`;
  ctx.fillText(value, x, y);
}

function item(icon, x, y, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  if (icon === 'coffee' || icon === 'cocoa') {
    box('#fff2da', -10, -8, 18, 17, 4);
    box('#fff2da', 5, -5, 9, 9, 3);
    box(products[icon].color, -7, -7, 12, 4, 2);
    box('#e4af8c', -13, 8, 25, 3, 1);
  } else {
    box('#fff2da', -14, 4, 28, 7, 4);
    if (icon === 'tart') {
      box('#dc628d', -9, -7, 18, 14, 4);
      box('#ffe7c8', -7, 0, 14, 3, 1);
    } else {
      box('#d39153', -10, -9, 20, 17, 7);
      box('#744551', -5, -5, 3, 3, 1);
      box('#744551', 3, 1, 3, 3, 1);
    }
  }
  ctx.restore();
}

function drawTicket(ticket, x, label) {
  box('#fff0db', x, 64, 392, 104, 13);
  box('#d88b8e', x + 14, 78, 47, 76, 10);
  text(label, x + 37, 105, 12, '#412737');
  text(ticket ? ticket.number : '—', x + 37, 137, 28, '#412737');
  if (!ticket) {
    text('Bandeja libre', x + 222, 124, 18, '#644452');
    return;
  }
  ticket.recipe.forEach((key, i) => {
    const column = x + 145 + i * 144;
    item(key, column, 102, 1.05);
    text(`${ticket.placed[i] ? '✓ ' : ''}${products[key].label}`, column, 141, 15, '#553744');
  });
}

function drawStation(station) {
  const { x, y, mode, product } = station;
  box('#472c3d', x - 46, y - 32, 92, 69, 11);
  box('#81515d', x - 43, y - 32, 86, 57, 10);
  item(product, x, y - 7, 1.3);
  text(products[product].label, x, y + 22, 13);
  if (mode === 'ready') text('Listo', x, y - 40, 14, '#ace7ca');
  if (mode === 'cooking') {
    const progress = 1 - station.seconds / products[product].duration;
    box('#402937', x - 30, y - 44, 60, 5, 2);
    box('#ffd99d', x - 30, y - 44, 60 * progress, 5, 2);
  }
}

function draw() {
  box('#392838', 0, 0, canvas.width, canvas.height);
  for (let y = 190; y < 478; y += 38) {
    for (let x = 0; x < canvas.width; x += 48) {
      const alternate = (x / 48 + (y - 190) / 38) % 2;
      box(alternate ? '#704c5e' : '#7e5565', x, y, 48, 38);
    }
  }
  box('#382737', 447, 186, 66, 292);
  box('#a66c6f', 450, 186, 60, 284);
  for (const station of stations) drawStation(station);
  for (const [i, spot] of traySpots.entries()) {
    const ticket = tickets[i];
    box('#52364a', spot.x - 28, spot.y - 27, 56, 54, 8);
    text(i === 0 ? 'A' : 'B', spot.x, spot.y - 10, 16);
    text(ticket ? ticket.number : '—', spot.x, spot.y + 12, 19, '#ffd6ac');
  }
  for (const sink of sinks) {
    box('#624457', sink.x - 44, sink.y - 15, 88, 31, 5);
    text('Fregadero', sink.x, sink.y + 5, 13);
  }
  for (const player of players) {
    const { x, y, i, carrying, walk, notice, noticeTime } = player;
    const stride = Math.sin(walk) * 3;
    box('#382739', x - 13, y + 7, 26, 14, 4);
    box('#271b2b', x - 10, y + 13 + stride, 7, 7, 2);
    box('#271b2b', x + 3, y + 13 - stride, 7, 7, 2);
    box(colors[i], x - 12, y - 5, 24, 17, 5);
    box(i ? '#a45477' : '#3e7e73', x - 11, y - 17, 22, 15, 6);
    box('#ffe0bc', x - 7, y - 10, 14, 8, 3);
    if (carrying) item(carrying, x + 20, y + 6, 0.8);
    if (noticeTime > 0) {
      const labelX = Math.max(112, Math.min(848, x));
      box('#302030', labelX - 108, y - 48, 216, 23, 7);
      text(notice, labelX, y - 32, 13, colors[i]);
    }
  }
  text(shifts[shiftIndex].name, 38, 32, 21, '#fff3eb', 'left');
  text(freeplay ? 'Sin reloj' : `${Math.ceil(remaining)} s`, 922, 32, 21,
    remaining < 15 && !freeplay ? '#ffa5ad' : '#fff3eb', 'right');
  text(`${served}/${shifts[shiftIndex].orders.length} pedidos`, 480, 32, 18);
  drawTicket(tickets[0], 68, 'A');
  drawTicket(tickets[1], 500, 'B');
  box('#392838', 0, 478, 960, 62);
  text(`J1 · ${players[0].carrying ? products[players[0].carrying].label : 'Manos libres'}`, 30, 518, 19, colors[0], 'left');
  text(`J2 · ${players[1].carrying ? products[players[1].carrying].label : 'Manos libres'}`, 930, 518, 19, colors[1], 'right');
  text(`${score} puntos`, 480, 518, 19);
}

reset();
ready();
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
