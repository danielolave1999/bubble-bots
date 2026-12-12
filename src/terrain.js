'use strict';

const terrain = (() => {
  const warning = 0.92;
  const styles = {
    flame: { glow: '#ff592d', edge: '#ffaf42', core: '#ffe68a', w: 48, h: 30 },
    jet: { glow: '#f95185', edge: '#ffb36d', core: '#fff3ba', w: 33, h: 97 },
    pollen: { glow: '#a264f7', edge: '#8cedb3', core: '#eaff9e', w: 48, h: 33 },
  };
  let devices = [], pads = [];
  let stopped = false;

  function reset(room) {
    devices = (room.devices ?? []).map(device => ({ ...device, time: -device.delay, phase: 'idle', cooled: -1 }));
    pads = room.pads ?? [];
    stopped = false;
  }

  function step(dt) {
    if (stopped) return;
    for (const device of devices) {
      device.box = null;
      if (!ascent.deviceActive(device.y)) {
        device.phase = 'idle';
        continue;
      }
      device.time += dt;
      const lap = Math.floor(device.time / device.period);
      const beat = device.time % device.period;
      const activeFor = device.kind === 'jet' ? 0.93 : device.period - 2.05;
      device.lap = lap;
      device.phase = 'idle';
      if (beat < 0 || lap === device.cooled) continue;
      const forwards = lap % 2 === 0;
      const end = device.to ?? device.x;
      const endY = device.toY ?? device.y;
      const amount = Math.min(1, Math.max(0, (beat - warning) / activeFor));
      const along = forwards ? amount : 1 - amount;
      const x = device.x + (end - device.x) * along;
      const y = device.y + (endY - device.y) * along;
      const { w, h } = styles[device.kind];
      const previous = device.marker?.progress;
      device.direction = (Math.sign(end - device.x) || 1) * (forwards ? 1 : -1);
      device.marker = { x, y, progress: beat / warning };
      if (beat < warning) {
        device.phase = 'warning';
        if ((previous === undefined || previous > 1) && y >= ascent.top() && y <= ascent.top() + height) {
          music.effect('trapWarn');
        }
      } else if (beat < warning + activeFor) {
        device.phase = 'active';
        device.box = { x: x - w / 2, y: y - h, w, h };
      }
    }
  }

  function intercept(shot) {
    const device = devices.find(item => item.kind !== 'jet' && item.box && overlaps(shot, item.box));
    if (!device) return false;
    burst(device.box, device.kind === 'flame' ? '#89f9ef' : '#f6a9ff', 16, true);
    device.cooled = device.lap;
    device.phase = 'idle';
    device.box = null;
    music.effect('quench');
    return true;
  }

  function jumpSpeed(player) {
    const pad = pads.find(item => Math.abs(item.x - player.x - player.w / 2) < 34 &&
      Math.abs(item.y - player.y - player.h) < 3);
    if (!pad) return -590;
    burst(player, '#8efbea', 13, true);
    music.effect('spring');
    return -720;
  }

  function drawRail(device, accent) {
    const { x, y, to, toY = y } = device;
    if (to === undefined) {
      rect('#201a2d', x - 24, y - 9, 48, 9);
      for (let i = -16; i < 20; i += 8) rect(`${accent}8c`, x + i, y - 7, 4, 4);
      return;
    }
    const count = Math.ceil(Math.abs(x - to) / 26);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const mark = x + (to - x) * t;
      const floor = y + (toY - y) * t;
      rect(`${accent}45`, mark - 3, floor - 6, 7, 3);
    }
    rect(`${accent}a8`, x - 11, y - 5, 22, 4);
    rect(`${accent}a8`, to - 11, toY - 5, 22, 4);
  }

  function polygon(color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.closePath();
    ctx.fill();
  }

  function drawWarning(device, { edge, core }) {
    const { x, y, progress } = device.marker;
    const lift = device.kind === 'jet' ? 24 : 21;
    const size = 19 + progress * 13;
    rect('#24162d', x - size / 2 - 2, y - lift - 23, size + 4, 24);
    rect(edge, x - size / 2, y - lift - 21, size, 20);
    rect('#30192a', x - 1, y - lift - 18, 3, 8);
    rect('#30192a', x - 1, y - lift - 8, 3, 3);
    rect(core, x - size / 2, y - lift - 24, size * progress, 3);
  }

  function drawActive(device, style) {
    const { x, y, w, h } = device.box;
    const { glow, edge, core } = style;
    const flicker = reduceMotion.matches ? 0 : Math.floor(clock * 23) % 4;
    const center = x + w / 2;
    const glowY = y + h / 2;
    const radius = device.kind === 'jet' ? 57 : 44;
    const halo = ctx.createRadialGradient(center, glowY, 4, center, glowY, radius);
    halo.addColorStop(0, `${edge}9a`);
    halo.addColorStop(1, `${glow}00`);
    rect(halo, center - radius, glowY - radius, radius * 2, radius * 2);
    if (device.kind === 'jet') {
      const base = y + h;
      polygon(glow, [[x - 5, base], [x + 2, y + 22], [center - 2, y - flicker * 2],
        [x + w - 4, y + 28], [x + w + 5, base]]);
      polygon(edge, [[x + 1, base], [center - 8, y + 37], [center + 3, y + 14], [x + w - 3, base]]);
      polygon(core, [[center - 8, base], [center, y + 42], [center + 9, base]]);
      return;
    }
    if (device.kind === 'pollen') {
      const half = w / 2;
      polygon('#26142e', [[center - half - 2, glowY - 5], [x + 10, y], [x + w - 10, y],
        [center + half + 2, glowY - 5], [center + half - 3, glowY + 11], [x + w - 13, y + h],
        [x + 11, y + h], [center - half + 3, glowY + 11]]);
      polygon(glow, [[x + 3, glowY - 4], [x + 13, y + 3], [x + w - 12, y + 3],
        [x + w - 3, glowY - 4], [x + w - 8, glowY + 10], [x + w - 14, y + h - 3],
        [x + 13, y + h - 3], [x + 7, glowY + 10]]);
      rect(edge, center - 11, glowY - 8, 22, 16);
      rect(core, center - 5, glowY - 5, 10, 10);
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? -1 : 1;
        rect(i % 2 ? edge : glow, center + side * (25 + flicker * 2 + i * 2), glowY - 12 + i * 7, 5, 4);
      }
      return;
    }
    ctx.save();
    ctx.translate(center, glowY);
    ctx.scale(device.direction, 1);
    polygon('#26142e', [[-28, -8], [-10, -18], [12, -18], [25, -8], [25, 9], [12, 17], [-13, 17], [-28, 8]]);
    polygon(glow, [[-42 - flicker * 3, 4], [-19, -12], [12, -14], [22, -7], [22, 7], [10, 14], [-15, 13]]);
    polygon(edge, [[-29, 4], [-8, -8], [14, -9], [20, 0], [12, 9], [-9, 9]]);
    rect(core, -4, -4, 19, 8);
    rect(edge, -42 - flicker * 3, -12, 9, 3);
    rect(glow, -47, 9, 9, 4);
    ctx.restore();
  }

  function draw(top) {
    for (const pad of pads) {
      if (pad.y < top - 8 || pad.y > top + height + 8) continue;
      const band = reduceMotion.matches ? 0 : Math.floor(clock * 12) % 3;
      rect('#163745', pad.x - 31, pad.y - 8, 62, 8);
      rect('#7af9df', pad.x - 31, pad.y - 10, 62, 3);
      for (let i = -20; i <= 20; i += 20) {
        polygon(i === (band - 1) * 20 ? '#fff5a4' : '#8df8ec',
          [[pad.x + i - 6, pad.y - 14], [pad.x + i, pad.y - 20], [pad.x + i + 6, pad.y - 14]]);
      }
    }
    for (const device of devices) {
      const endY = device.toY ?? device.y;
      if (Math.max(device.y, endY) < top || Math.min(device.y, endY) > top + height + 120) continue;
      const style = styles[device.kind];
      drawRail(device, style.edge);
      if (device.phase === 'warning') drawWarning(device, style);
      if (device.box) drawActive(device, style);
    }
  }

  return { reset, step, intercept, jumpSpeed, draw,
    view: () => devices,
    show(view) { devices = view; },
    hitPlayer: player => devices.some(device => device.box && overlaps(player, device.box)),
    stop() {
      stopped = true;
      for (const device of devices) {
        device.box = null;
        device.phase = 'idle';
      }
    },
  };
})();
