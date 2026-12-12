'use strict';

const campaign = (() => {
  const mapWidth = 1280;
  const ground = 610;
  const floor = { x: 0, y: ground, w: mapWidth };
  function climb(id) {
    const { decks, ...layout } = ascentLayouts[id];
    return { id, ...layout, platforms: [floor, ...decks] };
  }
  const levels = [
    {
      id: 'assembly', name: 'Línea de montaje',
      medalTime: 70, medalChain: 3,
      platforms: [
        floor, { x: 64, y: 515, w: 300 }, { x: 430, y: 509, w: 420 }, { x: 918, y: 515, w: 298 },
        { x: 224, y: 409, w: 302 }, { x: 754, y: 409, w: 302 },
        { x: 36, y: 306, w: 236 }, { x: 486, y: 305, w: 308 }, { x: 1008, y: 306, w: 236 },
        { x: 234, y: 205, w: 297 }, { x: 749, y: 205, w: 297 }, { x: 484, y: 109, w: 312 },
      ],
      robots: [
        [132, 610, 1], [378, 610, 1], [873, 610, -1, 'hopper'], [1144, 610, -1],
        [164, 515, 1], [566, 509, -1], [1033, 515, -1, 'hopper'],
        [330, 409, 1, 'hopper'], [914, 409, -1], [135, 306, 1, 'turret'],
        [1105, 306, -1, 'turret'], [632, 109, -1, 'turret'],
      ],
    },
    {
      id: 'belts', name: 'Cintas de carga', module: true,
      medalTime: 85, medalChain: 3,
      platforms: [
        floor, { x: 812, y: 539, w: 39, h: 71, solid: true },
        { x: 70, y: 520, w: 280, belt: 95 }, { x: 348, y: 520, w: 138, rise: 64 },
        { x: 480, y: 456, w: 302, belt: -85 }, { x: 865, y: 514, w: 341, belt: -85 },
        { x: 124, y: 408, w: 246 }, { x: 716, y: 355, w: 266, travel: 54 },
        { x: 1020, y: 403, w: 219 }, { x: 324, y: 303, w: 260, belt: 75 },
        { x: 79, y: 304, w: 170 }, { x: 454, y: 202, w: 303 },
        { x: 907, y: 252, w: 285, belt: 95 }, { x: 754, y: 150, w: 277 },
      ],
      robots: [
        [120, 610, 1], [370, 610, 1, 'shield'], [904, 610, -1, 'shield'], [1161, 610, -1],
        [177, 520, 1, 'hopper'], [582, 456, -1, 'shield'], [959, 514, -1, 'hopper'],
        [219, 408, 1, 'turret'], [825, 355, -1, 'shield'], [1110, 403, -1, 'turret'],
        [419, 303, 1, 'hopper'], [131, 304, 1], [593, 202, 1, 'turret'],
        [1060, 252, -1, 'shield'], [844, 150, -1, 'turret'],
      ],
    },
    {
      id: 'furnace', name: 'Tolvas de fundición', medalTime: 100, medalChain: 3,
      challenge: 'Conecta dos alturas con la misma cadena.', rule: 'height',
      devices: [
        { kind: 'flame', x: 97, to: 1181, y: 610, period: 6.8, delay: 1.5 },
        { kind: 'flame', x: 735, to: 501, y: 418, period: 5.2, delay: 2.4 },
      ],
      platforms: [
        floor, { x: 42, y: 520, w: 221 }, { x: 263, y: 520, w: 237, rise: 102 }, { x: 497, y: 418, w: 275 },
        { x: 770, y: 418, w: 255, rise: -108 }, { x: 1024, y: 526, w: 223 },
        { x: 62, y: 408, w: 222 }, { x: 968, y: 414, w: 254 },
        { x: 241, y: 305, w: 238 }, { x: 803, y: 308, w: 233 }, { x: 470, y: 219, w: 340, sentry: true },
        { x: 552, y: 340, w: 169, travelY: 34 },
      ],
      robots: [[120, 610, 1], [997, 610, -1, 'hopper'], [109, 520, 1], [556, 418, -1, 'shield'],
        [1120, 526, -1], [138, 408, 1, 'turret'], [1110, 414, -1, 'hopper'],
        [311, 305, 1, 'hopper'], [874, 308, 1, 'shield'], [601, 219, -1, 'piston']],
    },
    {
      ...climb('pressure'), name: 'Cámara de presión', medalChain: 3,
      challenge: 'Consigue dos impactos en una cadena que haya rebotado.', rule: 'wall',
    },
    {
      ...climb('elevators'), name: 'Montacargas', medalChain: 4,
      challenge: 'Haz una cadena de cuatro impactos.', rule: 'four',
    },
    {
      id: 'foreman', name: 'Sala del capataz',
      medalTime: 140, medalChain: 2,
      spawns: [249, 1003],
      boss: { lower: 428, upper: 315 },
      platforms: [
        floor, { x: 465, y: 520, w: 350 }, { x: 352, y: 574, w: 103, travelY: 23 },
        { x: 43, y: 521, w: 296 }, { x: 941, y: 521, w: 296 },
        { x: 155, y: 428, w: 300 }, { x: 825, y: 428, w: 300 },
        { x: 237, y: 315, w: 218 }, { x: 825, y: 315, w: 218 },
        { x: 162, y: 378, w: 32, h: 50, solid: true }, { x: 1086, y: 378, w: 32, h: 50, solid: true },
        { x: 244, y: 265, w: 32, h: 50, solid: true }, { x: 1004, y: 265, w: 32, h: 50, solid: true },
      ],
      robots: [
        [472, 520, 1, 'boss'], [288, 428, 1], [961, 428, -1],
        [140, 521, 1, 'hopper'], [1093, 521, -1, 'shield'],
      ],
    },

    {
      stage: 'greenhouse', area: 'glasshouse',
      id: 'seedbeds', name: 'Semilleros', medalTime: 85, medalChain: 3,
      challenge: 'Encadena 3 impactos e incluye una planta carnívora.', rule: 'plant',
      platforms: [
        floor, { x: 399, y: 530, w: 39, h: 80, solid: true }, { x: 851, y: 546, w: 38, h: 64, solid: true },
        { x: 60, y: 514, w: 296 }, { x: 457, y: 508, w: 354 }, { x: 919, y: 515, w: 300 },
        { x: 219, y: 404, w: 295 }, { x: 758, y: 410, w: 294 },
        { x: 549, y: 416, w: 180, travelY: 28 },
        { x: 67, y: 300, w: 250 }, { x: 493, y: 301, w: 300 }, { x: 969, y: 303, w: 250 },
        { x: 264, y: 208, w: 262 }, { x: 743, y: 202, w: 278 }, { x: 482, y: 109, w: 312 },
      ],
      robots: [
        [130, 610, 1, 'seed'], [350, 610, 1, 'snapper'], [904, 610, -1, 'seed'],
        [1106, 610, -1, 'snapper'], [172, 514, 1, 'seed'], [563, 508, 1, 'snapper'],
        [1018, 515, -1, 'seed'], [303, 404, 1, 'snapper'], [894, 410, -1, 'seed'],
        [199, 300, 1, 'snapper'], [1048, 303, -1, 'snapper'], [625, 109, -1, 'seed'],
      ],
    },
    {
      stage: 'greenhouse', area: 'glasshouse',
      id: 'channels', name: 'Canales de riego', medalTime: 100, medalChain: 3,
      challenge: 'Golpea a un enemigo con una burbuja elevada por la corriente.', rule: 'water',
      platforms: [
        floor, { x: 191, y: 451, w: 36, h: 68, solid: true }, { x: 1092, y: 447, w: 37, h: 71, solid: true },
        { x: 72, y: 519, w: 276 }, { x: 471, y: 516, w: 322 }, { x: 923, y: 518, w: 285 },
        { x: 214, y: 415, w: 265 }, { x: 799, y: 414, w: 267 },
        { x: 65, y: 313, w: 268 }, { x: 492, y: 311, w: 279, travel: 48 }, { x: 939, y: 314, w: 289 },
        { x: 253, y: 211, w: 286 }, { x: 734, y: 212, w: 287 }, { x: 498, y: 116, w: 289 },
      ],
      currents: [{ x: 358, y: 420, w: 87, h: 190 }, { x: 837, y: 420, w: 87, h: 190 }],
      robots: [
        [176, 610, 1, 'seed'], [268, 610, 1, 'snail'], [619, 610, -1, 'fungus'], [987, 610, -1, 'seed'],
        [141, 519, 1, 'snail'], [518, 516, -1, 'fungus'], [763, 516, 1, 'snail'],
        [1028, 518, -1, 'snapper'], [286, 415, 1, 'fungus'], [443, 415, -1, 'snapper'], [905, 414, -1, 'snail'],
        [192, 313, 1, 'fungus'], [1034, 314, -1, 'fungus'], [625, 116, -1, 'snapper'],
      ],
    },
    {
      stage: 'greenhouse', area: 'glasshouse', id: 'terraces',
      name: 'Terrazas inclinadas', medalTime: 110, medalChain: 3,
      challenge: 'Conecta dos alturas con la misma cadena.', rule: 'height',
      platforms: [
        floor, { x: 45, y: 405, w: 188 }, { x: 228, y: 405, w: 356, rise: -115 }, { x: 579, y: 520, w: 145 },
        { x: 724, y: 520, w: 344, rise: 115 }, { x: 1065, y: 405, w: 180 },
        { x: 62, y: 511, w: 188 }, { x: 1042, y: 511, w: 184 }, { x: 433, y: 414, w: 414 },
        { x: 189, y: 297, w: 305 }, { x: 786, y: 296, w: 303 }, { x: 439, y: 188, w: 402, sentry: true },
        { x: 543, y: 313, w: 193, travelY: 25 },
      ],
      robots: [[149, 610, 1, 'snail'], [425, 610, 1, 'seed'], [861, 610, -1, 'seed'], [1110, 610, -1, 'snapper'],
        [99, 511, 1, 'seed'], [620, 520, -1, 'snapper'], [1147, 511, -1, 'snail'],
        [146, 405, 1, 'fungus'], [1118, 405, -1, 'fungus'], [587, 414, -1, 'snail'],
        [350, 297, 1, 'snapper'], [884, 296, -1, 'seed'], [635, 188, -1, 'dona']],
    },
    {
      ...climb('cistern'), stage: 'greenhouse', area: 'glasshouse',
      name: 'Cisterna', medalChain: 3,
      challenge: 'Golpea a un enemigo con una burbuja elevada por la corriente.', rule: 'water',
    },
    {
      ...climb('canopy'), stage: 'greenhouse', area: 'glasshouse',
      name: 'Dosel de esporas', medalChain: 4,
      challenge: 'Haz una cadena de cuatro impactos.', rule: 'four',
    },
    {
      stage: 'greenhouse', area: 'roots', id: 'mother',
      name: 'Corazón de raíces', medalTime: 125, medalChain: 2,
      challenge: 'Golpea el bulbo elevado con una burbuja impulsada por el riego.', rule: 'mother',
      spawns: [295, 954],
      boss: { lower: 487, upper: 346 },
      platforms: [
        floor, { x: 47, y: 553, w: 293, travel: 22 }, { x: 940, y: 553, w: 293 },
        { x: 142, y: 487, w: 448 }, { x: 690, y: 487, w: 448 },
        { x: 88, y: 379, w: 237 }, { x: 955, y: 379, w: 237 },
      ],
      currents: [{ x: 420, y: 285, w: 86, h: 215 }, { x: 774, y: 285, w: 86, h: 215 }],
      robots: [
        [446, 610, 1, 'root'], [337, 487, 1, 'seed'], [906, 487, -1, 'seed'],
        [167, 379, 1, 'fungus'], [1030, 379, -1, 'fungus'],
      ],
    },
  ];

  return { mapWidth, mapHeight: 648, ground, levels };
})();
