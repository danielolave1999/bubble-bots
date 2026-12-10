'use strict';

const theme = (() => {
  const presets = {
    factory: {
      name: 'Fábrica / Cueva', scene: 'factory', player: '#78eadf', sky: '#191e34',
      far: '#252e49', detail: '#3b4965', wall: '#38334f', edge: '#617297', floor: '#303955',
      rock: '#725f77', crack: '#ffd1ae', trim: '#9cbbdb', suit: '#247c83',
    },
    blocks: {
      name: 'Bosque de bloques', scene: 'blocks', player: '#baed86', sky: '#192f3b',
      far: '#294b43', detail: '#416650', wall: '#3e5446', edge: '#8bbd70', floor: '#5d4738',
      rock: '#79604e', crack: '#ffe3af', trim: '#b2d48a', suit: '#486d46',
    },
    arcane: {
      name: 'Santuario arcano', scene: 'arcane', player: '#afcdff', sky: '#1e193b',
      far: '#352958', detail: '#695890', wall: '#463a67', edge: '#9e85cb', floor: '#453460',
      rock: '#76609a', crack: '#e8d5ff', trim: '#d4b6ff', suit: '#594e9a',
    },
    love: {
      name: 'Jardín de corazones', scene: 'love', player: '#a4eadf', sky: '#391d37',
      far: '#623751', detail: '#8b4e69', wall: '#634050', edge: '#d98fa8', floor: '#654457',
      rock: '#985d76', crack: '#ffe1ea', trim: '#ffc4d2', suit: '#467c76',
    },
    cosmic: {
      name: 'Arena cósmica', scene: 'cosmic', player: '#ffd17e', sky: '#241a38',
      far: '#463453', detail: '#796883', wall: '#514752', edge: '#d99d6a', floor: '#64465a',
      rock: '#865e68', crack: '#ffe2af', trim: '#ffd18b', suit: '#976133',
    },
    bricks: {
      name: 'Taller de piezas', scene: 'bricks', player: '#b0d5ff', sky: '#222b49',
      far: '#344c73', detail: '#537496', wall: '#455c7c', edge: '#7da8d3', floor: '#3c547c',
      rock: '#7a506c', crack: '#ffcedb', trim: '#ffe3a0', suit: '#436ca5',
    },
    heroes: {
      name: 'Ciudad de superhéroes', scene: 'heroes', player: '#91d9ff', sky: '#14283f',
      far: '#223d57', detail: '#496079', wall: '#314960', edge: '#7096b2', floor: '#3e556b',
      rock: '#626982', crack: '#dcecff', trim: '#ffda8c', suit: '#335b95',
    },
  };
  const select = document.querySelector('#theme');
  let active = 'factory';
  const requested = new URLSearchParams(location.search).get('tema');
  try {
    const stored = localStorage.getItem('bubble-bots-theme');
    if (Object.hasOwn(presets, stored)) active = stored;
  } catch { /* Themes can be used without storage. */ }
  if (Object.hasOwn(presets, requested)) active = requested;
  for (const [id, palette] of Object.entries(presets)) {
    select.add(new Option(palette.name, id));
  }

  function apply(id) {
    active = id;
    select.value = id;
    document.documentElement.style.setProperty('--player-one', presets[id].player);
    for (const link of document.querySelectorAll('.game-link')) {
      const target = new URL(link.href);
      target.searchParams.set('tema', id);
      link.href = target.href;
    }
  }
  apply(active);
  select.addEventListener('change', () => {
    if (!Object.hasOwn(presets, select.value)) return;
    apply(select.value);
    try { localStorage.setItem('bubble-bots-theme', active); }
    catch { /* The selected theme still applies to this page. */ }
    if (requested) {
      const url = new URL(location.href);
      url.searchParams.set('tema', active);
      try { history.replaceState(null, '', url); }
      catch { /* Links still carry the selected theme. */ }
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === 'bubble-bots-theme' && Object.hasOwn(presets, event.newValue)) apply(event.newValue);
  });

  function paint(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function heart(ctx, x, y, size, color) {
    paint(ctx, color, x - size * 2, y - size * 2, size * 2, size);
    paint(ctx, color, x + size, y - size * 2, size * 2, size);
    paint(ctx, color, x - size * 2, y - size, size * 5, size);
    paint(ctx, color, x - size, y, size * 3, size);
    paint(ctx, color, x, y + size, size, size);
  }

  function scenery(ctx, width, height, clock, power = 0) {
    const p = presets[active];
    paint(ctx, p.sky, 0, 0, width, height);
    for (let x = 30, i = 0; x < width + 80; x += 84, i++) {
      const top = 110 + (i * 53) % 180;
      if (active === 'heroes') {
        paint(ctx, p.far, x - 32, top, 64, height - top);
        paint(ctx, p.detail, x - 28, top + 6, 56, 3);
        for (let y = top + 22; y < height; y += 26) {
          paint(ctx, p.detail, x - 22, y, 9, 10);
          const lit = power > 0 && (power >= 2 || i < 6) && (i + y) % 3 !== 1;
          paint(ctx, lit ? '#e6b27b' : p.detail, x + 10, y, 9, 10);
        }
      } else if (active === 'blocks') {
        paint(ctx, p.far, x - 30, top, 60, 48);
        paint(ctx, p.detail, x - 21, top - 18, 42, 25);
        paint(ctx, '#51493e', x - 8, top + 45, 16, height - top - 45);
      } else if (active === 'arcane') {
        paint(ctx, p.far, x - 26, top + 16, 52, height - top);
        ctx.save();
        ctx.translate(x, top);
        ctx.rotate(Math.PI / 4);
        paint(ctx, p.detail, -13, -13, 26, 26);
        paint(ctx, p.sky, -8, -8, 16, 16);
        ctx.restore();
      } else if (active === 'love') {
        heart(ctx, x, top + Math.sin(clock + i) * 5, 7 + i % 3, p.far);
        paint(ctx, p.far, x + 8, top + 20, 2, 75);
        paint(ctx, p.detail, x + 5, top + 77, 8, 12);
      } else if (active === 'cosmic') {
        paint(ctx, p.detail, x - 16, top - 82, 3, 3);
        paint(ctx, p.detail, x + 20, top + 58, 4, 4);
        paint(ctx, p.far, x - 35, top + 130, 80, height - top - 130);
        paint(ctx, p.detail, x - 29, top + 130, 70, 4);
      } else if (active === 'bricks') {
        const y = top + 32;
        paint(ctx, p.far, x - 30, y, 77, 40);
        for (let peg = x - 23; peg < x + 36; peg += 23) paint(ctx, p.detail, peg, y - 6, 14, 6);
        paint(ctx, p.detail, x - 26, y + 32, 66, 3);
      } else {
        paint(ctx, p.far, x - 17, 100, 5, height);
        paint(ctx, p.far, x, top - 30, 44, 200);
        for (let y = top - 5; y < top + 150; y += 28) paint(ctx, p.detail, x + 8, y, 28, 3);
      }
    }
    if (active === 'cosmic') {
      ctx.beginPath();
      ctx.arc(width * 0.76, 148, 56, 0, Math.PI * 2);
      ctx.fillStyle = p.far;
      ctx.fill();
      paint(ctx, p.detail, width * 0.76 - 74, 150, 148, 5);
    }
  }

  function costume(ctx, player, x, y, face = 1) {
    if (active === 'factory') return;
    const p = presets[active];
    const main = player === 0 ? p.player : '#ffa5d3';
    const dark = player === 0 ? p.suit : '#aa4e88';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(face, 1);
    if (active === 'heroes') {
      paint(ctx, dark, -14, 13, 8, 19);
      paint(ctx, main, -11, 5, 23, 6);
      paint(ctx, p.trim, -1, 17, 4, 6);
    } else if (active === 'blocks') {
      paint(ctx, main, -10, 0, 20, 6);
      paint(ctx, dark, -10, 14, 6, 11);
      paint(ctx, p.trim, 3, 18, 4, 4);
    } else if (active === 'arcane') {
      paint(ctx, dark, -12, 15, 10, 13);
      paint(ctx, main, -10, 1, 18, 4);
      paint(ctx, p.trim, 0, -3, 5, 5);
    } else if (active === 'love') {
      heart(ctx, -1, 17, 2, main);
      paint(ctx, main, -12, 3, 7, 5);
    } else if (active === 'cosmic') {
      paint(ctx, main, -13, 5, 23, 4);
      paint(ctx, dark, -16, 8, 8, 4);
      paint(ctx, p.trim, 4, 17, 6, 3);
    } else if (active === 'bricks') {
      paint(ctx, main, -9, -3, 7, 4);
      paint(ctx, main, 3, -3, 7, 4);
      paint(ctx, p.trim, -4, 16, 7, 5);
    }
    ctx.restore();
  }

  return {
    get palette() { return presets[active]; },
    get playerColors() { return [presets[active].player, '#ffa5d3']; },
    scenery,
    costume,
    choose(id) {
      if (Object.hasOwn(presets, id)) {
        select.value = id;
        select.dispatchEvent(new Event('change'));
      }
    },
  };
})();
