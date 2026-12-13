'use strict';

const botsArt = (() => {
  function load(name) {
    const image = new Image();
    image.src = `assets/${name}`;
    return image;
  }

  const images = {
    factory: load('bots-fabrica.jpg'),
    technicians: load('bots-tecnicos.png'),
    arcadeTechnicians: load('bots-tecnicos-arcade.png'),
    machines: load('bots-maquinas.png'),
    glasshouse: load('bots-invernadero.png'),
    roots: load('bots-raices.png'),
    creatures: load('bots-criaturas.png'),
    guardians: load('bots-guardianes.png'),
  };
  // Trimmed source rectangles keep each illustrated pose aligned with the same physics body.
  const technicianFrames = [
    [[87, 31, 309, 383], [503, 31, 355, 377], [975, 14, 283, 333], [1375, 42, 379, 371]],
    [[84, 461, 314, 392], [507, 463, 350, 392], [971, 451, 288, 326], [1357, 479, 396, 374]],
  ];
  const arcadeFrames = [
    [[73, 0, 270, 385], [431, 20, 296, 366], [837, 0, 257, 308], [1142, 29, 332, 354], [1653, 0, 293, 384]],
    [[52, 398, 290, 395], [429, 414, 304, 379], [819, 384, 267, 315], [1140, 428, 338, 365], [1627, 384, 319, 409]],
  ];
  const guardianFrames = {
    piston: [[37, 74, 562, 512], [636, 25, 568, 561]],
    dona: [[68, 675, 501, 521], [634, 679, 590, 519]],
  };
  const masks = new WeakMap();
  const machineFrames = {
    worker: [[73, 46, 277, 291], [75, 463, 283, 282]],
    hopper: [[448, 9, 258, 326], [444, 405, 261, 277]],
    turret: [[799, 25, 330, 312], [760, 438, 350, 306]],
    shield: [[1179, 31, 351, 310], [1129, 467, 432, 281]],
    boss: [[1575, 9, 402, 323], [1568, 401, 402, 344]],
  };
  const machineHeights = { worker: 34, hopper: 39, turret: 36, shield: 37, boss: 62 };
  const creatureFrames = {
    seed: [[5, 39, 255, 303], [45, 429, 217, 249]],
    snapper: [[334, 79, 353, 257], [334, 451, 343, 295]],
    snail: [[719, 81, 367, 255], [719, 509, 321, 227]],
    fungus: [[1130, 123, 285, 215], [1118, 475, 295, 267]],
    root: [[1463, 1, 519, 335], [1473, 377, 491, 375]],
  };
  const creatureHeights = { seed: 37, snapper: 38, snail: 30, fungus: 34, root: 79 };

  function ready(image) {
    return Boolean(image?.complete && image.naturalWidth);
  }

  function drawOutlined(ctx, image, source, x, y, w, h, edge = 2.2) {
    let mask = masks.get(source);
    if (!mask) {
      mask = document.createElement('canvas');
      mask.width = Math.ceil(100 * source[2] / source[3]);
      mask.height = 100;
      const ink = mask.getContext('2d');
      ink.drawImage(image, ...source, 0, 0, mask.width, mask.height);
      ink.globalCompositeOperation = 'source-in';
      ink.fillStyle = '#161026';
      ink.fillRect(0, 0, mask.width, mask.height);
      masks.set(source, mask);
    }
    ctx.drawImage(mask, x - edge, y, w, h);
    ctx.drawImage(mask, x + edge, y, w, h);
    ctx.drawImage(mask, x, y - edge, w, h);
    ctx.drawImage(mask, x, y + edge, w, h);
    ctx.drawImage(image, ...source, x, y, w, h);
  }

  function background(ctx, time, area = 'factory') {
    const image = images[area];
    if (!ready(image)) return false;
    const { width, height } = ctx.canvas;
    ctx.drawImage(image, 0, 0, width, height);
    if (area !== 'factory') return true;
    ctx.save();
    ctx.globalAlpha = 0.28 + Math.sin(time * 1.6) * 0.11;
    ctx.fillStyle = '#8ce7f0';
    ctx.fillRect(width * 0.352, height * 0.735, 3, 2);
    ctx.fillRect(width * 0.366, height * 0.834, 3, 2);
    ctx.restore();
    return true;
  }

  function technician(ctx, actor, time, reducedMotion) {
    const arcade = ready(images.arcadeTechnicians);
    const image = arcade ? images.arcadeTechnicians : images.technicians;
    if (!ready(image)) return false;
    const cheering = arcade && (actor.celebrating ?? combat.bonusActive());
    const frame = actor.firing > 0 ? 3 : !actor.grounded ? 2 : actor.vx ? 1 : cheering ? 4 : 0;
    const poses = (arcade ? arcadeFrames : technicianFrames)[actor.i];
    const source = poses[frame];
    const scale = (arcade ? 60 : 53) / poses[0][3];
    const w = source[2] * scale;
    const h = source[3] * scale;
    const step = frame === 1 && !reducedMotion ? Math.sin(time * 21) : 0;
    const anchor = frame === 3 ? 0.44 : 0.48;
    ctx.save();
    ctx.translate(0, actor.h - Math.abs(step) * 3);
    if (!reducedMotion) {
      const recoil = frame === 3 ? Math.min(1, actor.firing / 0.13) : 0;
      const stretch = frame === 2 ? (actor.vy < 0 ? 0.12 : -0.07) : 0;
      ctx.translate(-recoil * 3.5, 0);
      ctx.rotate(step * 0.09 - recoil * 0.095 + (actor.dash ? 0.13 : 0));
      ctx.scale(1 - stretch * 0.7 + recoil * 0.07, 1 + stretch - recoil * 0.04);
    }
    drawOutlined(ctx, image, source, -w * anchor, -h, w, h, 2.5);
    ctx.restore();
    return true;
  }

  function enemy(ctx, actor, time, reducedMotion) {
    const organic = Boolean(creatureFrames[actor.kind]);
    const guardian = guardianFrames[actor.kind];
    const poses = guardian ?? (organic ? creatureFrames[actor.kind] : machineFrames[actor.kind]);
    const image = guardian ? images.guardians : organic ? images.creatures : images.machines;
    if (!poses || !ready(image)) return false;
    const defeating = actor.mode === 'defeating';
    const walking = actor.mode === 'walking' || defeating;
    const cycle = reducedMotion ? 0 : time * 16 + actor.x * 0.02;
    const active = guardian ? actor.windup > 0 || actor.recovery > 0.4 :
      actor.kind === 'root' ? actor.recovery <= 0 || actor.hp > actor.maxHp / 2 : actor.windup > 0 ||
      (['hopper', 'seed'].includes(actor.kind) && !actor.grounded) ||
      (['snapper', 'snail', 'fungus'].includes(actor.kind) && actor.recovery > 0) ||
      (actor.kind === 'shield' && actor.recovery > 0.59) ||
      (actor.kind === 'worker' && actor.vx && !reducedMotion && Math.sin(cycle) > 0);
    const source = poses[Number(defeating || (walking && active))];
    const boss = actor.kind === 'root' || actor.kind === 'boss';
    const normalScale = (boss ? actor.h * 0.94 : guardian ? 65
      : organic ? creatureHeights[actor.kind] : machineHeights[actor.kind]) / poses[0][3];
    const scale = walking ? normalScale : Math.min(normalScale, 32 / Math.max(source[2], source[3]));
    const w = source[2] * scale;
    const h = source[3] * scale;
    ctx.save();
    const bob = walking && actor.vx && !reducedMotion ? Math.abs(Math.sin(cycle)) * (boss ? 3 : 2.3) : 0;
    ctx.translate(actor.x + actor.w / 2, actor.y + (walking ? actor.h : actor.h / 2) - bob);
    if (actor.mode === 'rolling') ctx.rotate(cycle * actor.direction);
    ctx.scale(actor.direction, 1);
    if (defeating) {
      const left = Math.max(0, actor.defeatLeft / bosses.defeatDuration);
      ctx.globalAlpha = Math.min(1, left * 2.8);
      if (!reducedMotion) {
        const fall = Math.max(0, 1 - left * 1.65);
        const machine = actor.kind === 'boss';
        ctx.rotate((machine ? 0.28 : -0.12) * fall);
        ctx.scale(1 + fall * 0.13, 1 - fall * (machine ? 0.62 : 0.83));
      }
    } else if (walking && !reducedMotion) {
      const anticipation = actor.windup > 0 ? (boss ? 0.14 : 0.09) : 0;
      const recoiling = boss ? Math.max(0, (actor.hitUntil ?? 0) - time) / 0.28 : 0;
      const pulse = boss && actor.hp <= actor.maxHp / 2 ? Math.sin(time * 10) * 0.035 : 0;
      ctx.rotate(-anticipation * 0.7 + recoiling * 0.14);
      ctx.scale(1 + anticipation + pulse - recoiling * 0.09, 1 - anticipation + pulse + recoiling * 0.13);
    }
    drawOutlined(ctx, image, source, -w / 2, walking ? -h : -h / 2, w, h, boss ? 3 : 1.9);
    ctx.restore();
    return true;
  }

  return { background, technician, enemy };
})();
