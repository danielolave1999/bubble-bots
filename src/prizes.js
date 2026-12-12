'use strict';

const prizes = (() => {
  const colors = ['#ff8cda', '#7affdd', '#ffcd63', '#cf9fff'];
  const sizes = [37, 45, 54, 63];
  const ink = '#1e163b';

  function donut() {
    rect(ink, -16, -10, 32, 21);
    rect(ink, -12, -15, 24, 31);
    rect('#eda458', -14, -8, 28, 17);
    rect('#eb6fb4', -11, -12, 22, 26);
    rect('#ff91cd', -14, -7, 28, 13);
    rect('#572640', -5, -4, 10, 9);
    rect('#1e163b', -3, -3, 6, 6);
    for (const [x, y, color] of [
      [-9, -9, '#fff19f'], [4, -10, '#92fbea'], [8, 5, '#fff19f'], [-9, 6, '#8fffe2'], [0, 10, '#fff9e9'],
    ]) rect(color, x, y, 3, 2);
  }

  function soda() {
    rect(ink, -12, -14, 24, 20);
    rect(ink, -9, 6, 18, 11);
    rect('#5aa6b3', -10, -12, 20, 16);
    rect('#49cbab', -8, 2, 16, 13);
    rect('#88ffe4', -12, -14, 24, 4);
    rect(ink, 2, -20, 7, 11);
    rect('#ff80bc', 4, -19, 3, 8);
    rect('#f7ffb3', -6, -7, 8, 8);
    rect('#fa90c5', -5, 4, 3, 3);
    rect('#113747', -5, -4, 2, 3);
    rect('#113747', -1, -4, 2, 3);
    rect('#fffbe7', 4, -7, 2, 13);
  }

  function toast() {
    rect(ink, -15, -12, 30, 28);
    rect(ink, -11, -17, 22, 5);
    rect('#b85c4a', -13, -10, 26, 24);
    rect('#ffbd67', -11, -13, 22, 25);
    rect('#ffe99c', -9, -10, 18, 20);
    rect('#e780a1', -7, 6, 14, 4);
    rect(ink, -7, -3, 3, 5);
    rect(ink, 4, -3, 3, 5);
    rect('#925050', -3, 3, 6, 4);
    rect('#ffdc6e', -2, 3, 4, 1);
    rect('#fff8ca', -7, -7, 9, 2);
  }

  function trophy() {
    rect(ink, -18, -14, 36, 21);
    rect(ink, -13, -18, 26, 29);
    rect('#fa9556', -16, -12, 32, 15);
    rect('#fddf69', -11, -16, 22, 24);
    rect('#fff4a4', -9, -14, 4, 16);
    rect('#35274d', -7, -9, 14, 10);
    rect('#9effe1', -5, -6, 4, 3);
    rect('#9effe1', 1, -6, 4, 3);
    rect('#ff96db', -2, -3, 4, 2);
    rect(ink, -5, 8, 10, 5);
    rect(ink, -12, 13, 24, 6);
    rect('#ce92ff', -10, 14, 20, 3);
    rect('#fff4bd', -3, 9, 6, 6);
  }

  const icons = [donut, soda, toast, trophy];

  function draw(cell) {
    const { colorIndex: type } = cell;
    const tint = colors[type];
    const size = cell.w / 36;
    const phase = clock * 5.4 + type * 2;
    const bob = reduceMotion.matches ? 0 : Math.sin(phase) * 2.5;
    const x = cell.x + cell.w / 2;
    const y = cell.y + cell.h / 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(size, size);
    ctx.globalAlpha = Math.min(1, 0.45 + cell.ttl);
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 27);
    halo.addColorStop(0, `${tint}b8`);
    halo.addColorStop(1, `${tint}00`);
    rect(halo, -27, -27, 54, 54);
    ctx.rotate(reduceMotion.matches ? 0 : Math.sin(phase * 0.7) * 0.11);
    icons[type]();
    rect('#fff9df', -22, -12, 3, 7);
    rect('#fff9df', -24, -10, 7, 3);
    rect(tint, 20, -17, 4, 4);
    ctx.restore();
  }

  return { draw, sizes, colors };
})();
