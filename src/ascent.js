'use strict';

const ascent = (() => {
  const gateDepth = 23;
  let route, section, open, summit, cameraTop;

  function reset(level) {
    route = level.ascent;
    section = 0;
    open = summit = false;
    cameraTop = 0;
  }

  function checkpoint() {
    return route && section > 0 ? route[section - 1].y : campaign.ground;
  }

  function cameraTravel() {
    return route ? 310 - route.at(-1).y : 0;
  }

  function updateCamera(dt) {
    if (!route) return;
    const alive = players.filter(player => player.lives > 0);
    if (!alive.length) return;
    const leader = Math.min(...alive.map(player => player.y));
    const back = Math.max(...alive.map(player => player.y + player.h));
    const desired = Math.min(0, Math.max(-cameraTravel(), leader - 285, back - height + 45));
    cameraTop += (desired - cameraTop) * Math.min(1, dt * 7);
    if (Math.abs(desired - cameraTop) < 0.5) cameraTop = desired;
  }

  function clampRising(actor, previousY) {
    if (!route || open || summit) return;
    const underside = route[section].y + gateDepth;
    if (actor.y >= underside || previousY < underside) return;
    actor.y = underside;
    actor.vy = 0;
  }

  function advance() {
    if (!route || summit) return true;
    if (robots.length) return false;
    const gate = route[section];
    if (!open) {
      open = true;
      const message = section === route.length - 1 ? '¡Baliza desbloqueada! Sube y acércate al centro'
        : '¡Compuerta abierta! Sube al siguiente tramo';
      feedback = { text: message, color: gate.color, until: clock + 2.6 };
      music.effect('gateOpen');
      for (let x = 150; x < width; x += 154) burst({ x, y: gate.y, w: 0, h: 0 }, gate.color, 6, true);
    }
    const last = section === route.length - 1;
    const leader = players.find(player => player.lives && player.grounded && player.y + player.h <= gate.y + 1 &&
      (!last || Math.abs(player.x + player.w / 2 - width / 2) <= 185));
    if (!leader) return false;
    for (const player of players) {
      if (!player.lives || player.y + player.h <= gate.y + 1) continue;
      const offset = leader.x < width / 2 ? 72 : -72;
      Object.assign(player, { x: leader.x + offset, y: gate.y - player.h, vy: 0,
        vx: 0, shield: Math.max(player.shield, 1.5), dash: 0, dashTrail: null, dropTimer: 0,
        grounded: true, platform: null });
      burst(player, playerColors[player.i], 16, true);
    }
    combat.moveRescueTo(gate.y);
    if (last) {
      summit = true;
      return true;
    }
    section++;
    open = false;
    robots = route[section].robots.map(args => makeRobot(...args));
    feedback = { text: route[section].name, color: route[section].color, until: clock + 1.4 };
    return false;
  }

  function deviceActive(y) {
    return !route || (!summit && y > route[section].y && y <= checkpoint());
  }

  function drawGates(top) {
    if (!route) return;
    for (const [i, gate] of route.entries()) {
      if (gate.y < top - 80 || gate.y > top + height + 24) continue;
      const closed = i > section || (i === section && !open);
      const accent = closed ? gate.color : '#adffce';
      rect('#16172c', 0, gate.y + 3, width, gateDepth - 3);
      rect(accent, 0, gate.y, width, 4);
      const pulse = reduceMotion.matches ? 0 : Math.floor(clock * 22);
      for (let x = 12; x < width - 16; x += 32) {
        rect(closed ? `${accent}75` : '#417269', x, gate.y + 9, 19, 6);
        if (closed && ((x + pulse) >> 5) % 4 === 0) rect('#fff5cb', x + 6, gate.y + 9, 7, 4);
      }
      if (i === section && open && !summit) {
        for (let x = 112; x < width; x += 176) {
          const rise = reduceMotion.matches ? 0 : pulse % 17;
          rect('#abeec7', x - 2, gate.y - 20 - rise, 4, 9);
          rect('#d8ffcf', x - 5, gate.y - 23 - rise, 10, 3);
          rect('#d8ffcf', x - 2, gate.y - 26 - rise, 4, 3);
        }
      }
    }
    const last = route.at(-1);
    if (last.y < top - 35 || last.y > top + height + 75) return;
    const accent = section === route.length - 1 && open ? last.color : '#5d607d';
    const x = width / 2;
    rect('#19162f', x - 47, last.y - 13, 94, 13);
    rect(accent, x - 43, last.y - 10, 86, 5);
    rect('#202542', x - 10, last.y - 70, 20, 58);
    rect(accent, x - 16, last.y - 73, 32, 18);
    rect('#fff7d1', x - 8, last.y - 68, 16, 7);
  }

  function label() {
    if (!route || summit) return '';
    const gate = route[section];
    const target = open ? (section === route.length - 1 ? 'Baliza abierta ↑' : 'Compuerta abierta ↑')
      : `${robots.length} por derrotar`;
    return `Tramo ${section + 1}/${route.length} · ${gate.name} · ${target}`;
  }

  return { reset, advance, clampRising, checkpoint, updateCamera, cameraTravel, deviceActive, drawGates, label,
    view: () => ({ section, open, summit, cameraTop }),
    show(view) { ({ section, open, summit, cameraTop } = view); },
    top: () => Math.round(cameraTop ?? 0) };
})();
