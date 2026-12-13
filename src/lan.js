'use strict';

const lan = (() => {
  const create = document.querySelector('#lan-create');
  const joinForm = document.querySelector('#lan-join');
  const codeInput = document.querySelector('#lan-code');
  const leave = document.querySelector('#lan-leave');
  const local = document.querySelector('#lan-local');
  const message = document.querySelector('#lan-status');
  const invite = document.querySelector('#lan-invite');
  const indicator = document.querySelector('#lan-indicator');
  const panel = document.querySelector('#lan-controls');
  const served = location.protocol === 'http:' || location.protocol === 'https:';
  const inviteCode = new URL(location.href).searchParams.get('sala')?.toUpperCase();
  let localSelected = !served;
  let session, stream, online, other, operation, lostAt;
  let nextFrame, received, sounds = [];
  let pendingFrame = false, pendingInput = false;
  let remoteHeld = 0, remotePressed = 0, remoteTime = 0;
  let sentHeld = 0, localPressed = 0, sentTime = 0;

  const inRoom = () => Boolean(session);
  const isGuest = () => session?.role === 'guest';
  const isHost = () => session?.role === 'host';
  const connected = () => Boolean(online && other);
  const awaitingChoice = () => !session && !localSelected;
  const address = (room, action) => `/lan/${room.code}/${action}`;

  function updateControls(text) {
    message.textContent = text;
    message.closest('.lan-panel').dataset.link = connected() ? 'connected' : session || operation ? 'waiting' : 'offline';
    panel.hidden = !served;
    create.disabled = Boolean(session || operation);
    joinForm.hidden = Boolean(session);
    joinForm.querySelector('button').disabled = Boolean(operation);
    leave.hidden = !session;
    local.hidden = Boolean(session || localSelected);
    local.disabled = Boolean(operation);
    indicator.hidden = !session;
    indicator.dataset.short = connected() ? 'LAN ' + (isGuest() ? 'J2' : 'J1') : 'LAN …';
    if (session) indicator.textContent = `Red local · ${isGuest() ? 'J2' : 'J1'} · ${session.code}`;
  }

  function announce() {
    if (!online) {
      updateControls('Reconectando con el anfitrión…');
    } else if (isHost()) {
      updateControls(other ? 'J2 conectado. Cierra el menú para iniciar o continuar.'
        : `Sala ${session.code} · Copia y comparte el enlace con J2.`);
    } else {
      updateControls(other ? 'Eres J2. El anfitrión inicia y pausa la partida.'
        : 'Esperando que se reconecte el anfitrión…');
    }
    lanPresenceChanged();
  }

  async function post(url, data, room, keepalive = false) {
    const headers = {};
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    if (room) headers.Authorization = `Bearer ${room.token}`;
    const response = await fetch(url, { method: 'POST', headers, keepalive,
      body: data === undefined ? undefined : JSON.stringify(data, omitPhysics) });
    if (response.status === 204) return;
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Abre el juego desde «Jugar en red.cmd».');
    return result;
  }

  function omitPhysics(key, value) {
    // The guest draws each frame from the host. Collision references stay on the host.
    return key === 'platform' || key === 'dropThrough' || key === 'lastCurrent' || key === 'chain' ? undefined : value;
  }

  function resetInput() {
    remoteHeld = remotePressed = remoteTime = localPressed = sentHeld = sentTime = 0;
  }

  function leaveRoom(text, notify) {
    if (!session) return;
    const room = session;
    session = null;
    stream?.close();
    stream = null;
    localSelected = false;
    online = other = false;
    received = null;
    sounds = [];
    resetInput();
    invite.replaceChildren();
    if (notify) void post(address(room, 'leave'), undefined, room, true).catch(() => {});
    updateControls(text);
    lanModeChanged(false);
  }

  function watch(room) {
    const channel = new EventSource(`${address(room, 'events')}?token=${room.token}`);
    stream = channel;
    channel.addEventListener('presence', event => {
      if (stream !== channel) return;
      online = true;
      lostAt = 0;
      other = JSON.parse(event.data).other;
      nextFrame = 0;
      if (!other) {
        resetInput();
        received = null;
        sounds = [];
      }
      announce();
    });
    channel.addEventListener('input', event => {
      if (stream !== channel || !isHost() || !connected()) return;
      const packet = JSON.parse(event.data);
      remoteHeld = packet.held;
      remoteTime = performance.now();
      if (state === 'playing' && !presentation.active()) remotePressed |= packet.pressed;
    });
    channel.addEventListener('frame', event => {
      if (stream !== channel || !isGuest() || !connected()) return;
      const packet = JSON.parse(event.data);
      if (packet.version !== 1) return;
      received = packet;
      sounds.push(...packet.sounds);
      if (sounds.length > 40) sounds.splice(0, sounds.length - 40);
    });
    channel.addEventListener('ended', event => {
      if (stream === channel) leaveRoom(JSON.parse(event.data).message, false);
    });
    channel.onerror = () => {
      if (stream !== channel) return;
      if (channel.readyState === EventSource.CLOSED) {
        leaveRoom('La conexión con la sala terminó.', false);
        return;
      }
      online = other = false;
      lostAt ||= performance.now();
      resetInput();
      received = null;
      sounds = [];
      announce();
    };
  }

  async function connect(action) {
    if (!served || session || operation) return;
    music.prime();
    const code = codeInput.value.trim().toUpperCase();
    if (action === 'join' && !/^[0-9A-F]{6}$/.test(code)) {
      updateControls('Escribe los seis caracteres del código.');
      return;
    }
    operation = true;
    updateControls('Conectando…');
    try {
      session = await post(action === 'create' ? '/lan/create' : `/lan/${code}/join`);
      online = other = false;
      pendingFrame = pendingInput = false;
      nextFrame = 0;
      lostAt = performance.now();
      resetInput();
      const links = session.invite.map(url => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = link.textContent = url;
        link.target = '_blank';
        link.rel = 'noopener';
        item.append(link);
        return item;
      });
      invite.replaceChildren(...links);
      lanModeChanged(true);
      watch(session);
    } catch (error) {
      session = null;
      message.textContent = error.message || 'No se pudo contactar al servidor.';
    } finally {
      operation = false;
      updateControls(session ? 'Conectando con la sala…' : message.textContent);
    }
  }

  function takeInput() {
    if (!connected() || performance.now() - remoteTime > 400) resetInput();
    const input = { held: remoteHeld, pressed: remotePressed };
    remotePressed = 0;
    return input;
  }

  function tick(now) {
    if (!session) return;
    if (!online && lostAt && now - lostAt > 28_000) {
      leaveRoom('No se pudo recuperar la conexión con la sala.', false);
      return;
    }
    if (!connected()) return;
    const room = session;
    if (isGuest()) {
      if (received) {
        applyNetworkFrame(received);
        received = null;
        for (const [effect, combo] of sounds) music.effect(effect, combo);
        sounds = [];
      }
      const input = state === 'playing' && !guide.open ? sampleInput(1, 0) : { held: 0, pressed: 0 };
      localPressed = state === 'playing' && !guide.open ? localPressed | input.pressed : 0;
      if (pendingInput || (input.held === sentHeld && !localPressed && now - sentTime < 110)) return;
      pendingInput = true;
      sentHeld = input.held;
      sentTime = now;
      const packet = { held: input.held, pressed: localPressed };
      localPressed = 0;
      void post(address(room, 'input'), packet, room).catch(() => {}).finally(() => {
        if (session === room) pendingInput = false;
      });
    } else if (!pendingFrame && now >= nextFrame) {
      nextFrame = now + (state === 'playing' ? 31 : 145);
      pendingFrame = true;
      const packet = { ...networkFrame(), version: 1, sounds };
      sounds = [];
      void post(address(room, 'frame'), packet, room).catch(() => {}).finally(() => {
        if (session !== room) return;
        pendingFrame = false;
        // La pestaña oculta puede dejar de recibir requestAnimationFrame.
        if (document.hidden && state === 'paused' && packet.state === 'playing') {
          nextFrame = 0;
          tick(performance.now());
        }
      });
    }
  }

  function init() {
    updateControls(served ? 'Crea una sala o escribe el código de tu anfitrión.'
      : 'Para jugar desde dos PC, abre «Jugar en red.cmd» en el PC anfitrión.');
    if (!served) return;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden || !isHost() || state !== 'playing') return;
      keys.clear();
      pressed.clear();
      resetInput();
      setState('paused', 'Pausa · El anfitrión cambió de pestaña', 'Continuar');
      nextFrame = 0;
      tick(performance.now());
    });
    create.addEventListener('click', () => {
      confirmEndRound(() => connect('create'), 'Abandonar y crear');
    });
    joinForm.addEventListener('submit', event => {
      event.preventDefault();
      confirmEndRound(() => connect('join'), 'Abandonar y unirme');
    });
    leave.addEventListener('click', () => {
      confirmEndRound(() => leaveRoom('Saliste de la partida en red.', true), 'Salir de la sala');
    });
    local.addEventListener('click', () => {
      localSelected = true;
      updateControls('Modo en este PC. Puedes crear una sala o unirte para jugar por red.');
      preparePractice();
      guide.close();
    });
    window.addEventListener('pagehide', () => {
      if (session) void post(address(session, 'leave'), undefined, session, true).catch(() => {});
    });
    music.observeEffects((effect, combo) => {
      if (isHost() && connected() && sounds.length < 40) sounds.push([effect, combo]);
    });
    if (inviteCode && /^[0-9A-F]{6}$/.test(inviteCode)) {
      codeInput.value = inviteCode;
      openGuide();
      updateControls(`Invitación a la sala ${inviteCode}. Pulsa Unirse para jugar como J2.`);
      joinForm.querySelector('button').focus();
    }
  }

  return { init, inRoom, isGuest, isHost, connected, awaitingChoice, takeInput, tick };
})();
