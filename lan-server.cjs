'use strict';

const http = require('node:http');
const { createReadStream } = require('node:fs');
const { realpath, stat } = require('node:fs/promises');
const path = require('node:path');
const { networkInterfaces } = require('node:os');
const { randomBytes } = require('node:crypto');
const { execFile } = require('node:child_process');

const port = Number(process.env.BUBBLE_BOTS_PORT ?? 5178);
const bind = process.env.BUBBLE_BOTS_BIND ?? '0.0.0.0';
const root = __dirname;
const rooms = new Map();
const grace = 25_000;
const maxFrame = 256 * 1024;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.ttf': 'font/ttf',
  '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
};

function networkUrls() {
  const addresses = Object.values(networkInterfaces()).flat()
    .filter(address => !address.internal && address.family === 'IPv4');
  const chosen = addresses.filter(address => !address.address.startsWith('169.254.'));
  return (chosen.length ? chosen : addresses).map(address => `http://${address.address}:${port}/`);
}

function reply(response, status, data) {
  if (data === undefined) {
    response.writeHead(status).end();
    return;
  }
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
  }).end(JSON.stringify(data));
}

function emit(peer, name, data) {
  if (!peer?.stream || peer.stream.destroyed || peer.stream.writableEnded) return false;
  if (name === 'frame' && peer.stream.writableNeedDrain) return false;
  peer.stream.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
  return true;
}

function makePeer(role) {
  return { role, token: randomBytes(24).toString('hex'), stream: null, expires: Date.now() + grace };
}

function sendPresence(room) {
  emit(room.host, 'presence', { other: Boolean(room.guest?.stream) });
  emit(room.guest, 'presence', { other: Boolean(room.host.stream) });
}

function closeRoom(room) {
  rooms.delete(room.code);
  emit(room.guest, 'ended', { message: 'El anfitrión cerró la sala.' });
  room.host.stream?.end();
  room.guest?.stream?.end();
}

function removeGuest(room) {
  const guest = room.guest;
  room.guest = null;
  guest.stream?.end();
  sendPresence(room);
}

function streamRoom(request, response, room, peer) {
  response.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
  });
  response.write('retry: 1000\n\n');
  const previous = peer.stream;
  peer.stream = response;
  previous?.end();
  request.socket.setNoDelay(true);
  sendPresence(room);
  response.on('close', () => {
    if (peer.stream !== response) return;
    peer.stream = null;
    peer.expires = Date.now() + grace;
    sendPresence(room);
  });
}

function readJson(request, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let length = 0;
    request.on('data', chunk => {
      length += chunk.length;
      if (length <= limit) chunks.push(chunk);
      else reject(new Error('Mensaje demasiado grande.'));
    });
    request.on('error', reject);
    request.on('end', () => {
      if (length > limit) return;
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new Error('Mensaje inválido.')); }
    });
  });
}

function sendCredentials(response, room, peer) {
  const invite = peer.role === 'host' ? networkUrls().map(url => `${url}?sala=${room.code}`) : [];
  reply(response, 200, { role: peer.role, code: room.code, token: peer.token, invite });
}

async function api(request, response, url) {
  const { pathname } = url;
  if (request.method === 'POST' && request.headers.origin !== url.origin) {
    return reply(response, 403, { error: 'Abre Bubble Bots desde el servidor de la sala.' });
  }
  if (request.method === 'POST' && pathname === '/lan/create') {
    if (rooms.size >= 12) return reply(response, 503, { error: 'El servidor tiene demasiadas salas activas.' });
    let code;
    do { code = randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(code));
    const room = { code, host: makePeer('host'), guest: null };
    rooms.set(code, room);
    return sendCredentials(response, room, room.host);
  }
  const match = /^\/lan\/([0-9A-F]{6})\/(join|events|frame|input|leave)$/.exec(pathname);
  const room = match && rooms.get(match[1]);
  if (!room) return reply(response, 404, { error: 'La sala no está disponible. Revisa el código.' });
  const action = match[2];
  if (request.method === 'POST' && action === 'join') {
    if (!room.host.stream) return reply(response, 409, { error: 'Espera a que el anfitrión abra la sala.' });
    if (room.guest && (room.guest.stream || room.guest.expires > Date.now())) {
      return reply(response, 409, { error: 'La sala ya tiene un invitado.' });
    }
    room.guest = makePeer('guest');
    return sendCredentials(response, room, room.guest);
  }

  const token = action === 'events' ? url.searchParams.get('token') : request.headers.authorization?.slice(7);
  const peer = [room.host, room.guest].find(item => item && item.token === token);
  if (!peer) return reply(response, 403, { error: 'Esta conexión ya no pertenece a la sala.' });
  if (request.method === 'GET' && action === 'events') return streamRoom(request, response, room, peer);
  if (request.method !== 'POST') return reply(response, 405);
  if (action === 'leave') {
    if (peer === room.host) closeRoom(room);
    else removeGuest(room);
    return reply(response, 204);
  }
  if (action === 'frame' && peer === room.host) {
    const guest = room.guest;
    const frame = await readJson(request, maxFrame);
    if (!frame || !Array.isArray(frame.players) || frame.players.length !== 2) return reply(response, 400);
    if (room.guest === guest) emit(guest, 'frame', frame);
    return reply(response, 204);
  }
  if (action === 'input' && peer === room.guest) {
    const input = await readJson(request, 512);
    if (![input?.held, input?.pressed].every(mask => Number.isInteger(mask) && mask >= 0 && mask <= 255)) {
      return reply(response, 400);
    }
    if (room.guest === peer) emit(room.host, 'input', { held: input.held, pressed: input.pressed });
    return reply(response, 204);
  }
  return reply(response, 405);
}

async function asset(request, response, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return reply(response, 405);
  const file = pathname === '/' ? '/index.html' : pathname;
  if (!/^\/(?:index\.html|style\.css|(?:src|assets|vendor)\/[\w.-]+)$/.test(file)) return reply(response, 404);
  const type = types[path.extname(file)];
  if (!type) return reply(response, 404);
  const target = await realpath(path.join(root, file.slice(1)));
  const relative = path.relative(root, target);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return reply(response, 404);
  const info = await stat(target);
  if (!info.isFile()) return reply(response, 404);
  response.writeHead(200, {
    'Content-Type': type, 'Content-Length': info.size, 'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
  });
  if (request.method === 'HEAD') return response.end();
  createReadStream(target).on('error', () => response.destroy()).pipe(response);
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);
    if (url.pathname.startsWith('/lan/')) await api(request, response, url);
    else await asset(request, response, decodeURIComponent(url.pathname));
  } catch (error) {
    if (!response.headersSent) reply(response, error.code === 'ENOENT' ? 404 : 400, { error: 'No se pudo procesar la solicitud.' });
    else response.end();
  }
});

setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (!room.host.stream && room.host.expires <= now) closeRoom(room);
    else if (room.guest && !room.guest.stream && room.guest.expires <= now) removeGuest(room);
    for (const peer of [room.host, room.guest]) {
      if (peer?.stream && !peer.stream.writableNeedDrain) peer.stream.write(': bubble-bots\n\n');
    }
  }
}, 5000).unref();

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `El puerto ${port} ya está en uso.` : error.message);
  process.exitCode = 1;
});
server.listen(port, bind, () => {
  console.log(`Bubble Bots en red local: http://localhost:${port}/`);
  if (bind === '0.0.0.0') {
    for (const url of networkUrls()) console.log(`Dirección para el otro PC: ${url}`);
  }
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    execFile('explorer.exe', [`http://localhost:${port}/`], { windowsHide: true }, () => {});
  }
});
