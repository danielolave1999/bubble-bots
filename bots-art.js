'use strict';

const botsArt = (() => {
  function load(name) {
    const image = new Image();
    image.src = `assets/${name}`;
    return image;
  }

  const images = {
    factory: load('bots-fabrica.jpg'),
    heroes: load('bots-azoteas.jpg'),
    players: load('bots-personajes.png'),
    robots: load('bots-robots.png'),
  };
  const litWindows = [
    [[184, 255, 3, 4], [236, 290, 4, 3], [286, 359, 4, 3], [331, 354, 3, 3], [394, 448, 4, 2]],
    [[536, 251, 3, 4], [566, 274, 3, 3], [641, 228, 4, 4], [724, 298, 3, 2],
      [773, 410, 4, 3], [915, 431, 4, 3]],
  ];

  function ready(image) {
    return Boolean(image?.complete && image.naturalWidth);
  }

  function background(ctx, scene, power, time) {
    const image = images[scene];
    if (!ready(image)) return false;
    const { width, height } = ctx.canvas;
    ctx.drawImage(image, 0, 0, width, height);
    if (scene === 'heroes' && power > 0) {
      ctx.save();
      ctx.scale(width / 960, height / 540);
      ctx.shadowColor = '#ffb868';
      ctx.shadowBlur = 7;
      for (const group of litWindows.slice(0, power)) {
        for (const [x, y, columns, rows] of group) {
          for (let col = 0; col < columns; col++) {
            for (let row = 0; row < rows; row++) {
              if ((row * 7 + col + x) % 5 === 0) continue;
              ctx.fillStyle = (x + row + col) % 3 ? '#ffc681c2' : '#e9a970a5';
              ctx.fillRect(x + col * 5, y + row * 7, 2, 4);
            }
          }
        }
      }
      ctx.restore();
    } else if (scene === 'factory') {
      ctx.save();
      ctx.globalAlpha = 0.28 + Math.sin(time * 1.6) * 0.11;
      ctx.fillStyle = '#8ce7f0';
      ctx.fillRect(width * 0.352, height * 0.735, 3, 2);
      ctx.fillRect(width * 0.366, height * 0.834, 3, 2);
      ctx.restore();
    }
    return true;
  }

  function sprite(ctx, image, grid, col, row, x, y, w, h) {
    const sw = image.naturalWidth / grid;
    const sh = image.naturalHeight / 2;
    ctx.drawImage(image, col * sw, row * sh, sw, sh, x, y, w, h);
  }

  function player(ctx, actor, scene, time, reducedMotion) {
    const image = images.players;
    if (!ready(image) || !['factory', 'heroes'].includes(scene)) return false;
    const frame = actor.firing > 0 ? 3 : !actor.grounded ? 2 : actor.vx ? 1 : 0;
    const bounce = actor.vx && actor.grounded && !reducedMotion ? Math.abs(Math.sin(time * 17)) * 1.8 : 0;
    if (scene === 'heroes') {
      const tail = reducedMotion ? 0 : Math.sin(time * 10) * 2;
      ctx.fillStyle = actor.i ? '#af4a86' : '#397e91';
      ctx.beginPath();
      ctx.moveTo(-7, 11);
      ctx.quadraticCurveTo(-15, 17, -22 - tail, 27);
      ctx.lineTo(-8, 26);
      ctx.closePath();
      ctx.fill();
    }
    sprite(ctx, image, 4, frame, actor.i, -27, -8 - bounce, 54, 49);
    return true;
  }

  function robot(ctx, actor, rooftop, time, reducedMotion) {
    const image = images.robots;
    if (!ready(image)) return false;
    const { kind, w, h, direction, mode } = actor;
    const boss = kind === 'boss';
    const col = boss ? Number(rooftop) : Number(kind === 'shield');
    const width = boss ? 86 : 53;
    const height = boss ? 67 : 41;
    const bob = mode === 'walking' && !reducedMotion ? Math.abs(Math.sin(time * 13 + actor.x)) * 1.4 : 0;
    ctx.save();
    ctx.translate(actor.x + w / 2, actor.y + h + 1 - bob);
    ctx.scale(direction, 1);
    const transparentPadding = boss ? 3 : 8;
    sprite(ctx, image, 2, col, Number(boss), -width / 2, -height + transparentPadding, width, height);
    ctx.restore();
    return true;
  }

  return { background, player, robot };
})();
