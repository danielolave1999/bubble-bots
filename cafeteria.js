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
const art = {
  room: new Image(),
  people: new Image(),
  stations: new Image(),
};
art.room.src = 'assets/cafe-interior.jpg';
art.people.src = 'assets/cafe-personajes.png';
art.stations.src = 'assets/cafe-estaciones.png';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const keys = new Set(), pressed = new Set();
const validKeys = new Set([...controls.flat(), 'Enter', 'Escape']);
let state, players, stations, tickets, queue, shiftIndex, remaining, score, served, freeplay = false;
let artTime = 0;
let serviceGlow = [0, 0];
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
    x, y: 324, i, carrying: null, notice: '', noticeTime: 0, walk: 0, face: i ? -1 : 1, gesture: 0,
  }));
  stations = layouts.map(layout => ({ ...layout, seconds: 0, mode: 'idle' }));
  tickets = traySpots.map(() => nextTicket());
  serviceGlow = [0, 0];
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
    serviceGlow[index] = 0.75;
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
  const across = nearest.target.x - player.x;
  if (Math.abs(across) > 4) player.face = Math.sign(across);
  player.gesture = 0.28;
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
  artTime += dt;
  serviceGlow = serviceGlow.map(time => Math.max(0, time - dt));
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
    if (dx) player.face = dx;
    player.walk = dx || dy ? player.walk + dt * 8 : 0;
    player.gesture = Math.max(0, player.gesture - dt);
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

function shadow(x, y, width, height) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width, height);
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, '#241226a0');
  shade.addColorStop(1, '#24122600');
  box(shade, -1, -1, 2, 2);
  ctx.restore();
}

function frameArt(image, columns, rows, column, row, x, y, width, height) {
  if (!image.complete || !image.naturalWidth) return false;
  const cellWidth = image.naturalWidth / columns;
  const cellHeight = image.naturalHeight / rows;
  ctx.drawImage(image, column * cellWidth, row * cellHeight, cellWidth, cellHeight, x, y, width, height);
  return true;
}

function steam(x, y) {
  if (reduceMotion.matches) return;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const age = (artTime * 1.15 + i / 3) % 1;
    const rise = age * 32;
    const sway = Math.sin(age * 4 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(x + i * 6 - 6 + sway, y - rise);
    ctx.quadraticCurveTo(x + sway + 8, y - rise - 7, x + sway, y - rise - 16);
    ctx.lineWidth = 2 + age * 3;
    ctx.strokeStyle = `rgba(255, 243, 216, ${Math.sin(age * Math.PI) * 0.52})`;
    ctx.stroke();
  }
  ctx.restore();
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
  box('#291b25a0', x + 3, 65, 304, 84, 8);
  const paper = ctx.createLinearGradient(0, 60, 0, 144);
  paper.addColorStop(0, '#fff5dc');
  paper.addColorStop(1, '#eed5ae');
  box(paper, x, 60, 304, 84, 8);
  box('#c48669', x + 11, 69, 41, 64, 5);
  text(label, x + 32, 91, 12, '#302027');
  text(ticket ? ticket.number : '—', x + 32, 120, 26, '#302027');
  for (let y = 71; y < 134; y += 7) box('#ba9879', x + 62, y, 1, 4);
  if (!ticket) {
    text('Bandeja libre', x + 183, 112, 17, '#644452');
    return;
  }
  ticket.recipe.forEach((key, i) => {
    const column = x + 122 + i * 119;
    item(key, column, 92, 1.15);
    text(`${ticket.placed[i] ? '✓ ' : ''}${products[key].label}`, column, 125, 15,
      ticket.placed[i] ? '#286c56' : '#553744');
  });
}

function drawStation(station) {
  const { x, y, mode, product } = station;
  const index = layouts.findIndex(layout => layout.product === product);
  shadow(x, y + 20, 73, 13);
  if (!frameArt(art.stations, 2, 2, index % 2, Math.floor(index / 2), x - 88, y - 74, 176, 94)) {
    box('#81515d', x - 43, y - 32, 86, 57, 10);
    item(product, x, y - 7, 1.3);
  }
  box('#33202bea', x - 46, y + 11, 92, 20, 6);
  text(products[product].label, x, y + 26, 13);
  if (mode === 'ready') {
    box('#184234', x - 27, y - 80, 54, 22, 8);
    text('✓ Listo', x, y - 64, 13, '#e8ffe8');
  }
  if (mode === 'cooking') {
    const progress = 1 - station.seconds / products[product].duration;
    steam(x, y - 48);
    box('#402937', x - 30, y - 73, 60, 6, 3);
    box('#ffd99d', x - 30, y - 73, 60 * progress, 6, 3);
  }
}

function drawWorker(player) {
  const { x, y, i, carrying, walk, face, gesture, notice, noticeTime } = player;
  const height = 69 + (y - 225) * 0.065;
  const column = carrying || gesture > 0 ? 3 : walk && !reduceMotion.matches ? 1 + Math.floor(walk) % 2 : 0;
  shadow(x, y + 13, 23, 8);
  ctx.save();
  ctx.translate(x, y + 13);
  ctx.scale(face, 1);
  if (!frameArt(art.people, 4, 2, column, i, -height / 2, -height, height, height)) {
    box(colors[i], -12, -33, 24, 23, 7);
    box('#ffe0bc', -9, -48, 18, 17, 6);
  }
  if (carrying) item(carrying, height * 0.29, -height * 0.47, 0.9);
  ctx.restore();
  box(i ? '#793a59' : '#235751', x - 14, y + 15, 28, 17, 7);
  text(`J${i + 1}`, x, y + 27, 11, '#fff6eb');
  if (noticeTime > 0) {
    const labelX = Math.max(112, Math.min(848, x));
    box('#302030ed', labelX - 105, y - height - 17, 210, 22, 7);
    text(notice, labelX, y - height - 2, 13, colors[i]);
  }
}

function draw() {
  box('#513646', 0, 0, canvas.width, canvas.height);
  if (art.room.complete && art.room.naturalWidth) {
    ctx.drawImage(art.room, 0, 0, canvas.width, canvas.height);
    box('#35213328', 0, 0, canvas.width, canvas.height);
  }
  shadow(480, 461, 60, 15);
  const walnut = ctx.createLinearGradient(450, 0, 510, 0);
  walnut.addColorStop(0, '#694033');
  walnut.addColorStop(0.18, '#ab6743');
  walnut.addColorStop(0.52, '#c08757');
  walnut.addColorStop(1, '#75482e');
  box('#552d27', 445, 188, 70, 278, 12);
  box(walnut, 448, 181, 64, 279, 10);
  box('#e0a76d', 453, 190, 2, 258, 1);
  for (const [i, spot] of traySpots.entries()) {
    const ticket = tickets[i];
    const servedRecently = serviceGlow[i] > 0;
    if (servedRecently) {
      const size = 31 + (0.75 - serviceGlow[i]) * (reduceMotion.matches ? 0 : 20);
      box('#ffedbcb0', spot.x - size, spot.y - size, size * 2, size * 2, 13);
    }
    box('#53332e', spot.x - 28, spot.y - 28, 56, 56, 10);
    box('#ad886e', spot.x - 24, spot.y - 24, 48, 48, 8);
    box('#6b4945', spot.x - 20, spot.y - 20, 40, 40, 6);
    text(i === 0 ? 'A' : 'B', spot.x, spot.y - 5, 14);
    text(ticket ? ticket.number : '—', spot.x, spot.y + 14, 17, '#ffe6ac');
    ticket?.placed.forEach((placed, index) => {
      if (placed) item(ticket.recipe[index], spot.x + (index ? 14 : -14), spot.y + 32, 0.78);
    });
    if (servedRecently) text('✓', spot.x, spot.y - 34, 22, '#fff6d7');
  }
  for (const sink of sinks) {
    shadow(sink.x, sink.y + 15, 48, 8);
    box('#673e38', sink.x - 41, sink.y - 15, 82, 30, 7);
    box('#c59671', sink.x - 38, sink.y - 14, 76, 22, 6);
    box('#5f686c', sink.x - 20, sink.y - 12, 40, 15, 5);
    text('Fregadero', sink.x, sink.y + 14, 12);
  }
  for (const actor of [...stations, ...players].sort((a, b) => a.y - b.y)) {
    if (actor.product) drawStation(actor);
    else drawWorker(actor);
  }
  const header = ctx.createLinearGradient(0, 0, 0, 70);
  header.addColorStop(0, '#2f1b2ef7');
  header.addColorStop(1, '#2f1b2e00');
  box(header, 0, 0, 960, 70);
  text(shifts[shiftIndex].name, 38, 32, 21, '#fff3eb', 'left');
  text(freeplay ? 'Sin reloj' : `${Math.ceil(remaining)} s`, 922, 32, 21,
    remaining < 15 && !freeplay ? '#ffa5ad' : '#fff3eb', 'right');
  text(`${served}/${shifts[shiftIndex].orders.length} pedidos`, 480, 32, 18);
  drawTicket(tickets[0], 112, 'A');
  drawTicket(tickets[1], 544, 'B');
  box('#2d1c2af2', 0, 484, 960, 56);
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
