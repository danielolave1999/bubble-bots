'use strict';

const ascentLayouts = (() => {
  const checkpoints = [190, -230, -650];
  const gates = (...heights) => heights.map((y, index) => ({ x: 0, y, w: 1280, gate: index }));
  const gateDecks = gates(...checkpoints);
  return {
    pressure: {
      medalTime: 142,
      ascent: [
        { y: 190, name: 'Válvulas bajas', color: '#ffb477', robots: [
          [170, 610, 1], [1095, 610, -1, 'shield'], [568, 514, 1, 'hopper'], [300, 402, 1], [993, 405, -1], [143, 301, 1], [860, 301, -1, 'turret'],
        ] },
        { y: -230, name: 'Pistón de presión', color: '#ff83bb', robots: [
          [225, 190, 1, 'shield'], [1030, 190, -1, 'hopper'], [398, 84, 1], [1020, 85, -1], [874, -23, -1, 'turret'], [610, -130, -1, 'piston'],
        ] },
      ],
      decks: [
        ...gates(190, -230),
        { x: 330, y: 537, w: 48, h: 73, solid: true }, { x: 914, y: 527, w: 54, h: 83, solid: true },
        { x: 80, y: 514, w: 241 }, { x: 415, y: 514, w: 444 }, { x: 980, y: 513, w: 227 },
        { x: 196, y: 402, w: 333, belt: 38 }, { x: 766, y: 405, w: 337 },
        { x: 76, y: 301, w: 301 }, { x: 475, y: 338, w: 230, travelY: 38 },
        { x: 770, y: 301, w: 399 },
        { x: 102, y: 84, w: 428 }, { x: 784, y: 85, w: 367 },
        { x: 334, y: -23, w: 632 }, { x: 78, y: -18, w: 210, travelY: 30 },
        { x: 485, y: -130, w: 315, sentry: true },
      ],
      devices: [
        { kind: 'jet', x: 537, y: 514, period: 5.4, delay: 1.4 },
        { kind: 'jet', x: 737, y: 514, period: 5.4, delay: 3.8 },
        { kind: 'flame', x: 960, to: 350, y: -23, period: 6.1, delay: 2.9 },
      ],
      pads: [{ x: 990, y: 190 }],
    },
    cistern: {
      medalTime: 145,
      ascent: [
        { y: 190, name: 'Depósito de lluvia', color: '#85f0e4', robots: [
          [165, 610, 1, 'snail'], [1085, 610, -1, 'seed'], [506, 507, -1, 'snapper'],
          [320, 403, 1, 'fungus'], [973, 297, -1, 'seed'], [173, 298, 1, 'seed'],
        ] },
        { y: -230, name: 'Vivero suspendido', color: '#da9bfd', robots: [
          [159, 190, 1, 'seed'], [1074, 190, -1, 'snail'], [302, 83, 1, 'snapper'], [1056, 84, -1, 'seed'], [580, -23, 1, 'seed'],
          [910, -23, -1, 'fungus'], [616, -132, -1, 'dona'],
        ] },
      ],
      decks: [
        ...gates(190, -230),
        { x: 92, y: 506, w: 273 }, { x: 449, y: 507, w: 360 }, { x: 928, y: 510, w: 275 },
        { x: 224, y: 403, w: 331 }, { x: 729, y: 414, w: 299, travelY: 30 },
        { x: 80, y: 298, w: 312 }, { x: 498, y: 304, w: 270, travel: 54 }, { x: 890, y: 297, w: 314 },
        { x: 125, y: 83, w: 380 }, { x: 770, y: 84, w: 398 },
        { x: 387, y: -23, w: 572 }, { x: 103, y: -26, w: 208, travelY: 26 },
        { x: 460, y: -132, w: 348, sentry: true },
      ],
      currents: [{ x: 363, y: 292, w: 90, h: 318 }, { x: 794, y: 287, w: 90, h: 323 },
        { x: 478, y: -142, w: 80, h: 209 }, { x: 748, y: -140, w: 79, h: 202 }],
      devices: [{ kind: 'pollen', x: 273, to: 995, y: 513, toY: 425, period: 6.1, delay: 1.7 },
        { kind: 'pollen', x: 950, to: 395, y: -23, period: 5.9, delay: 2.1 }],
      pads: [{ x: 965, y: 190 }],
    },
    elevators: {
      medalTime: 175,
      spawns: [358, 898],
      ascent: [
        { y: checkpoints[0], name: 'Calderas', color: '#ffad58', robots: [
          [187, 610, 1], [1048, 610, -1], [410, 515, 1, 'shield'], [872, 409, -1, 'hopper'], [638, 303, -1, 'turret'], [177, 304, 1], [1060, 304, -1],
        ] },
        { y: checkpoints[1], name: 'Eje de carga', color: '#ff81c8', robots: [
          [192, 190, 1], [1084, 190, -1, 'shield'], [260, 87, 1, 'hopper'], [562, -18, 1], [956, 87, -1], [136, -14, 1],
          [946, -124, -1, 'shield'], [260, -124, 1, 'turret'],
        ] },
        { y: checkpoints[2], name: 'Baliza de la grúa', color: '#fff082', robots: [
          [166, -230, 1, 'shield'], [1085, -230, -1, 'shield'], [466, -333, 1], [744, -333, -1], [1110, -326, -1],
          [230, -439, 1, 'turret'], [962, -439, -1, 'turret'], [628, -546, 1, 'piston'],
        ] },
      ],
      decks: [
        ...gateDecks,
        { x: 92, y: 515, w: 418, belt: 48 }, { x: 770, y: 515, w: 408, belt: -48 },
        { x: 310, y: 409, w: 314, travelY: 23 }, { x: 662, y: 409, w: 321 },
        { x: 103, y: 304, w: 291 }, { x: 445, y: 303, w: 387, travel: 38 }, { x: 880, y: 304, w: 294 },
        { x: 143, y: 87, w: 385 }, { x: 741, y: 87, w: 378 },
        { x: 410, y: -18, w: 471, belt: 55 }, { x: 56, y: -14, w: 229 }, { x: 1015, y: -14, w: 210 },
        { x: 117, y: -124, w: 395 }, { x: 768, y: -124, w: 399 },
        { x: 295, y: -333, w: 690, belt: -56 }, { x: 52, y: -326, w: 214 }, { x: 1014, y: -326, w: 218 },
        { x: 117, y: -439, w: 405 }, { x: 751, y: -439, w: 410 },
        { x: 402, y: -546, w: 478, sentry: true }, { x: 53, y: -521, w: 214, travelY: 34 },
      ],
      devices: [
        { kind: 'flame', x: 94, to: 1179, y: 610, period: 6.4, delay: 1.2 },
        { kind: 'jet', x: 753, y: 409, period: 5, delay: 1.8 },
        { kind: 'flame', x: 872, to: 413, y: -18, period: 5.7, delay: 0.9 },
        { kind: 'jet', x: 967, y: -124, period: 5.1, delay: 2.7 },
        { kind: 'flame', x: 322, to: 929, y: -333, period: 5.7, delay: 1.1 },
        { kind: 'jet', x: 800, y: -546, period: 5, delay: 2.3 },
      ],
      pads: [{ x: 330, y: 610 }, { x: 955, y: 190 }, { x: 420, y: -230 }],
    },
    canopy: {
      medalTime: 175,
      spawns: [290, 974],
      ascent: [
        { y: checkpoints[0], name: 'Raíces bajas', color: '#98ed83', robots: [
          [160, 610, 1, 'seed'], [1103, 610, -1, 'snail'], [307, 504, 1, 'snapper'],
          [710, 400, -1, 'seed'], [943, 504, -1, 'seed'], [1032, 300, -1, 'fungus'],
        ] },
        { y: checkpoints[1], name: 'Polen nocturno', color: '#d69cf7', robots: [
          [296, 190, 1, 'snail'], [1014, 190, -1, 'seed'], [227, 87, 1, 'fungus'], [929, 91, -1, 'snapper'],
          [630, -17, 1, 'seed'], [350, -17, 1, 'seed'], [989, -125, -1, 'seed'], [281, -123, 1, 'fungus'],
        ] },
        { y: checkpoints[2], name: 'Faro de cristal', color: '#79f2dc', robots: [
          [139, -230, 1, 'snail'], [1106, -230, -1, 'snapper'], [260, -334, 1, 'seed'],
          [889, -334, -1, 'fungus'], [570, -440, 1, 'snapper'], [170, -436, 1, 'seed'], [810, -440, -1, 'seed'], [774, -546, -1, 'dona'],
          [291, -545, 1, 'seed'],
        ] },
      ],
      decks: [
        ...gateDecks,
        { x: 112, y: 504, w: 414 }, { x: 730, y: 504, w: 443 },
        { x: 336, y: 400, w: 576 }, { x: 104, y: 404, w: 206 },
        { x: 101, y: 299, w: 330 }, { x: 510, y: 306, w: 251 }, { x: 829, y: 300, w: 348 },
        { x: 66, y: 87, w: 324 }, { x: 480, y: 83, w: 305, travel: 28 }, { x: 859, y: 91, w: 349 },
        { x: 259, y: -17, w: 727 },
        { x: 98, y: -123, w: 371 }, { x: 802, y: -125, w: 384 },
        { x: 106, y: -334, w: 387 }, { x: 733, y: -334, w: 447 },
        { x: 339, y: -440, w: 624 }, { x: 47, y: -436, w: 234 },
        { x: 129, y: -545, w: 396, travelY: 22 }, { x: 737, y: -546, w: 411, sentry: true },
      ],
      devices: [
        { kind: 'pollen', x: 480, to: 890, y: 400, period: 5.8, delay: 1.8 },
        { kind: 'pollen', x: 202, to: 1075, y: 190, period: 6.5, delay: 1.8 },
        { kind: 'pollen', x: 980, to: 260, y: -17, period: 5.8, delay: 1.1 },
        { kind: 'pollen', x: 468, to: 877, y: -440, toY: -493, period: 6, delay: 1.4 },
      ],
      pads: [{ x: 801, y: 610 }, { x: 547, y: 190 }, { x: 798, y: -230 }],
    },
  };
})();
