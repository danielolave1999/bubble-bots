'use strict';

function createBots3D(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) return null;

  const vertexSource = `
    attribute vec3 aPoint;
    attribute vec3 aNormal;
    uniform vec3 uPosition;
    uniform vec3 uSize;
    uniform vec2 uRotation;
    uniform vec2 uShake;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec3 vLocal;

    vec3 rotate(vec3 p) {
      return vec3(p.x * uRotation.x + p.z * uRotation.y, p.y,
        -p.x * uRotation.y + p.z * uRotation.x);
    }

    void main() {
      vWorld = rotate(aPoint * uSize) + uPosition;
      vLocal = aPoint;
      vNormal = normalize(rotate(aNormal / max(uSize, vec3(0.001))));
      vec3 p = vWorld - vec3(480.0, 270.0, 0.0);
      vec3 wide = vec3(0.998, 0.0, -0.055);
      vec3 up = vec3(-0.010, 0.983, -0.180);
      vec3 eye = vec3(0.054, 0.180, 0.982);
      gl_Position = vec4((dot(p, wide) + uShake.x) / 505.0,
        (dot(p, up) + uShake.y) / 293.0, -dot(p, eye) / 1250.0, 1.0);
    }
  `;
  const fragmentSource = `
    precision mediump float;
    uniform vec3 uColor;
    uniform float uAlpha;
    uniform float uMaterial;
    uniform vec3 uLampA;
    uniform vec3 uLampB;
    uniform vec3 uFog;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec3 vLocal;

    float lamp(vec3 source) {
      vec3 ray = source - vWorld;
      float light = max(dot(normalize(ray), normalize(vNormal)), 0.12);
      return light / (1.0 + dot(ray, ray) * 0.0009);
    }

    void main() {
      vec3 n = normalize(vNormal);
      vec3 eye = vec3(0.054, 0.180, 0.982);
      float diffuse = max(dot(n, normalize(vec3(-0.45, 0.8, 0.62))), 0.0);
      if (uMaterial > 3.5) {
        float fade = 1.0 - smoothstep(0.18, 1.0, length(vLocal.xz));
        gl_FragColor = vec4(uColor, fade * uAlpha);
      } else if (uMaterial > 2.5) {
        float height = clamp((vWorld.y + 165.0) / 420.0, 0.0, 1.0);
        vec3 horizon = vec3(0.32, 0.39, 0.57);
        vec2 band = vec2(vWorld.x * 0.011, vWorld.y * 0.023);
        float cloud = sin(band.x + sin(band.y * 1.4) * 1.1) + sin(band.x * 1.7 - band.y);
        float wisps = smoothstep(0.85, 1.8, cloud) * smoothstep(0.12, 0.5, height) * (1.0 - height);
        gl_FragColor = vec4(mix(horizon, uColor, height) + wisps * vec3(0.08, 0.052, 0.10), 1.0);
      } else if (uMaterial > 1.5) {
        float rim = pow(1.0 - abs(dot(n, eye)), 2.0);
        float glint = pow(max(dot(n, normalize(vec3(-0.36, 0.54, 0.78))), 0.0), 15.0);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), glint * 0.82),
          min(0.9, (0.055 + rim * 0.7 + glint * 0.43) * uAlpha));
      } else {
        float specular = pow(max(dot(n, normalize(vec3(-0.18, 0.42, 0.88))), 0.0), 18.0);
        vec3 illumination = vec3(0.38, 0.42, 0.55) + diffuse * vec3(0.62, 0.62, 0.60);
        vec3 rgb = uColor * illumination + vec3(0.15) * specular
          + vec3(1.0, 0.62, 0.28) * (lamp(uLampA) + lamp(uLampB)) * 0.45;
        if (uMaterial > 0.5) rgb = uColor;
        float fog = clamp((-vWorld.z - 95.0) / 900.0, 0.0, 0.75);
        gl_FragColor = vec4(mix(rgb, uFog, fog), uAlpha);
      }
    }
  `;

  function compile(type, text) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  const program = gl.createProgram();
  const shaders = [compile(gl.VERTEX_SHADER, vertexSource), compile(gl.FRAGMENT_SHADER, fragmentSource)];
  for (const shader of shaders) {
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const point = gl.getAttribLocation(program, 'aPoint');
  const normal = gl.getAttribLocation(program, 'aNormal');
  const uniform = {};
  for (const name of ['Position', 'Size', 'Rotation', 'Shake', 'Color', 'Alpha', 'Material', 'LampA', 'LampB', 'Fog']) {
    uniform[name] = gl.getUniformLocation(program, `u${name}`);
  }

  function mesh(vertices) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    return { buffer, count: vertices.length / 6 };
  }

  function makeBox() {
    const corners = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    ];
    const faces = [
      [[4, 5, 6, 7], [0, 0, 1]], [[1, 0, 3, 2], [0, 0, -1]],
      [[0, 4, 7, 3], [-1, 0, 0]], [[5, 1, 2, 6], [1, 0, 0]],
      [[0, 1, 5, 4], [0, -1, 0]], [[7, 6, 2, 3], [0, 1, 0]],
    ];
    return mesh(faces.flatMap(([quad, direction]) =>
      [0, 1, 2, 0, 2, 3].flatMap(index => [...corners[quad[index]], ...direction])));
  }

  function makeSphere() {
    const vertices = [];
    const rings = 10;
    const sides = 16;
    const corner = (row, column) => {
      const latitude = row / rings * Math.PI;
      const longitude = column / sides * Math.PI * 2;
      return [Math.sin(latitude) * Math.cos(longitude), Math.cos(latitude),
        Math.sin(latitude) * Math.sin(longitude)];
    };
    for (let row = 0; row < rings; row++) {
      for (let column = 0; column < sides; column++) {
        const a = corner(row, column), b = corner(row + 1, column);
        const c = corner(row, column + 1), d = corner(row + 1, column + 1);
        for (const vertex of [a, b, c, c, b, d]) vertices.push(...vertex, ...vertex);
      }
    }
    return mesh(vertices);
  }

  const cube = makeBox();
  const sphere = makeSphere();
  const contact = mesh([
    -1, 0, -1, 0, 1, 0,  1, 0, -1, 0, 1, 0,  1, 0, 1, 0, 1, 0,
    -1, 0, -1, 0, 1, 0,  1, 0, 1, 0, 1, 0,  -1, 0, 1, 0, 1, 0,
  ]);
  let bound;
  const colorCache = new Map();
  function color(hex) {
    if (!colorCache.has(hex)) {
      const packed = parseInt(hex.slice(1, 7), 16);
      colorCache.set(hex, [(packed >> 16) / 255, ((packed >> 8) & 255) / 255, (packed & 255) / 255]);
    }
    return colorCache.get(hex);
  }

  function model(shape, x, y, z, w, h, d, hex, angle = 0, material = 0, alpha = 1) {
    if (shape !== bound) {
      gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer);
      gl.enableVertexAttribArray(point);
      gl.enableVertexAttribArray(normal);
      gl.vertexAttribPointer(point, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
      bound = shape;
    }
    gl.uniform3f(uniform.Position, x, y, z);
    gl.uniform3f(uniform.Size, w / 2, h / 2, d / 2);
    gl.uniform2f(uniform.Rotation, Math.cos(angle), Math.sin(angle));
    gl.uniform3fv(uniform.Color, color(hex));
    gl.uniform1f(uniform.Material, material);
    gl.uniform1f(uniform.Alpha, alpha);
    gl.drawArrays(gl.TRIANGLES, 0, shape.count);
  }
  const box = (...args) => model(cube, ...args);
  const ball = (...args) => model(sphere, ...args);

  const skyline = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let building = 0; building < 13; building++) {
      const x = building * 91 - 75 + layer * 28;
      const height = 146 + (building * 67 + layer * 41) % 213;
      const z = -690 + layer * 145;
      const base = -134 - layer * 24;
      skyline.push({ x, height, z, base, width: 52 + (building * 19) % 32, layer, building });
    }
  }

  function drawSky(power, rooftop) {
    const sky = rooftop ? '#283659' : '#172a3b';
    box(480, 270, -1110, 1520, 1150, 1, sky, 0, 3);
    if (rooftop) {
      ball(811, 318, -880, 72, 72, 12, '#c3cdf5', 0, 1);
      ball(824, 326, -868, 44, 28, 6, '#8f9fd7', 0, 1);
      ball(801, 302, -866, 24, 15, 6, '#a2b4ea', 0, 1);
      for (let i = 0; i < 24; i++) {
        const x = (i * 47 + 26) % 960;
        const y = 255 + (i * 53) % 94;
        box(x, y, -1000, i % 5 ? 1.5 : 2.4, 1.5, 1, '#a6bddb', 0, 1);
      }
    }
    for (const item of skyline) {
      const { x, height, z, base, width, layer, building } = item;
      const roof = base + height;
      const shades = rooftop ? ['#38486d', '#2a395d', '#263550'] : ['#32495b', '#243e51', '#1d3547'];
      box(x, base + height / 2, z, width, height, 42, shades[layer]);
      box(x, roof - 1, z, width + 8, 6, 46, shades[layer]);
      if (building % 3 === 0) {
        box(x - 12, roof + 12, z - 8, 19, 22, 23, '#3b4c69');
        box(x - 12, roof + 23, z - 8, 22, 4, 25, '#677496');
      }
      if (layer > 0 && building % 3 === 1) {
        box(x - 13, roof + 15, z - 7, 2, 30, 3, '#526589');
        box(x - 13, roof + 25, z - 6, 21, 2, 3, '#526589');
        if (rooftop && power) box(x - 13, roof + 31, z - 6, 4, 3, 3, '#ff9b87', 0, 1);
      }
      if (layer === 0) continue;
      const columns = layer === 1 ? 2 : 3;
      const rows = layer === 1 ? 2 : 4;
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const lit = rooftop && (power >= 2 || (power === 1 && building < 7)) &&
            (column + row * 3 + building) % 4 !== 1;
          const wx = x + (column - (columns - 1) / 2) * 14;
          box(wx, roof - 19 - row * 18, z + 22, 5, 8, 1, lit ? '#edac73' : '#1d2a45', 0, Number(lit));
        }
      }
    }
  }

  function drawPlatform(platform, palette, time) {
    const { x, y, w, rise, belt, travel, shortcut } = platform;
    const center = x + w / 2;
    const floor = 540 - y;
    const trim = belt ? '#d9a360' : travel || shortcut ? '#74edfd' : palette.edge;
    const pieces = rise ? 10 : 1;
    for (let i = 0; i < pieces; i++) {
      const part = w / pieces;
      const at = x + part * (i + 0.5);
      const top = floor + (rise || 0) * (i + 0.5) / pieces;
      box(at, top - 8, -5, part, 16, 71, palette.floor);
      box(at, top - 1, 32, part, 2, 4, trim, 0, 1);
    }
    if (rise) return;
    box(center, floor - 12, 32, w, 4, 5, '#172537');
    if (w < 100) return;
    for (let bolt = x + 16; bolt < x + w - 10; bolt += 50) {
      box(bolt, floor - 6, 32, 4, 3, 2, '#98a8bb');
    }
    if (belt || travel) {
      const offset = ((time * (belt || 44)) % 24 + 24) % 24;
      for (let light = x + 10 + offset; light < x + w - 13; light += 24) {
        box(light, floor + 0.2, 12, 9, 0.6, 17, trim, 0, 1);
      }
    }
    if (y < 500) {
      for (const brace of [x + 23, x + w - 23]) {
        box(brace, floor - 22, -19, 12, 25, 13, '#2d3e55');
      }
    }
  }

  function drawPlayer(player, color, time, reduced) {
    const x = player.x + player.w / 2;
    const y = 540 - player.y - player.h;
    const face = player.face;
    const phase = reduced ? 0 : Math.sin(time * 19 + player.i);
    const step = Math.abs(player.vx) > 1 && player.grounded ? phase * 5 : 0;
    const jump = player.grounded ? 0 : 2;
    const jacket = player.i ? '#b84784' : '#268f97';
    const turn = face * 0.35;
    ball(x - 6 + step, y + 4 + jump, 6, 11, 9, 14, '#273b57', turn);
    ball(x + 6 - step, y + 4 + jump, -5, 11, 9, 14, '#273b57', turn);
    ball(x, y + 14 + jump, 0, 20, 20, 16, jacket, turn);
    box(x, y + 12 + jump, 8, 14, 3, 3, '#E8B97A');
    ball(x, y + 28 + jump, 0, 24, 22, 19, color, turn);
    ball(x + face * 5, y + 28 + jump, 7, 17, 11, 8, '#234760', turn);
    box(x + face * 6, y + 29 + jump, 11, 10, 2.3, 1, '#BEEBFB', turn, 1);
    if (player.i) {
      ball(x - 6, y + 33 + jump, 8, 7, 6, 5, '#f6bedd');
      ball(x + 4, y + 34 + jump, 9, 7, 6, 5, '#f6bedd');
      ball(x - face * 11, y + 26 + jump, -2, 9, 12, 9, '#ad3870');
    }
    const hand = x + face * (player.firing > 0 ? 16 : 13);
    ball(hand, y + 16 + jump, 9, 8, 8, 8, '#d6cfbf');
    box(hand + face * 4, y + 19 + jump, 11, 14, 7, 7, jacket, turn);
    ball(hand + face * 9, y + 19 + jump, 12, 5, 5, 5, color, 0, 1);
    if (player.charge > 0) {
      const size = 5 + (0.39 - player.charge) * 22;
      ball(hand + face * 15, y + 19 + jump, 12, size, size, size, color, 0, 1);
    }
  }

  function drawRobot(robot, rooftop, time, reduced) {
    const { x, y, w, h, kind, direction, mode } = robot;
    const center = x + w / 2;
    const floor = 540 - y - h;
    const boss = kind === 'boss';
    const body = kind === 'shield' ? '#da9a3d' : boss ? (rooftop ? '#656baf' : '#9061a9') : '#ea695c';
    const shift = mode === 'walking' && !reduced ? Math.sin(time * 12 + x / 13) * 2 : 0;
    const angle = direction * 0.25;
    ball(center - w * 0.22 + shift, floor + 4, 4, w * 0.35, 8, 14, '#392f48');
    ball(center + w * 0.22 - shift, floor + 4, -4, w * 0.35, 8, 14, '#392f48');
    box(center, floor + h * 0.42, 0, w * 0.77, h * 0.55, boss ? 36 : 17, body, angle);
    ball(center + direction * 2, floor + h * 0.77, 2, w * 0.76, h * 0.51, boss ? 36 : 18, body, angle);
    box(center + direction * w * 0.12, floor + h * 0.77, boss ? 21 : 12, w * 0.45, h * 0.19, 3, '#372b41', angle);
    box(center + direction * w * 0.16, floor + h * 0.78, boss ? 23 : 14, w * 0.28, h * 0.08, 2, '#ffe079', angle, 1);
    if (kind === 'shield') {
      box(center + direction * 15, floor + 13, 7, 10, 26, 15, '#6b4c40', angle);
      box(center + direction * 16, floor + 13, 16, 7, 20, 2, '#ffcb70', angle);
    }
    if (boss) {
      box(center - 21, floor + h + 3, 0, 3, 11, 3, '#504064');
      ball(center - 21, floor + h + 10, 0, 6, 6, 6, '#ffe079', 0, 1);
      for (let i = 0; i < 4; i++) {
        box(x + 10 + i * 18, floor + h + 16, 15, 13, 4, 3, i < robot.hp ? '#ffd68a' : '#443957', 0, 1);
      }
      if (robot.lastSide) box(center - robot.lastSide * (w / 2 + 8), floor + 26, 22, 5, 8, 5, '#ffd68a', 0, 1);
    }
  }

  function drawGenerator(item, time, reduced) {
    const { x, y, w, h, powered } = item;
    const center = x + w / 2;
    const floor = 540 - y - h;
    const light = powered ? '#ffca82' : '#b36595';
    box(center, floor + 4, 0, 43, 8, 34, '#2b3347');
    box(center, floor + 18, 0, 36, 29, 27, '#516682');
    box(center, floor + 22, 15, 26, 14, 3, '#292844');
    box(center, floor + 22, 17, 13, 6, 2, light, 0, 1);
    const pulse = reduced ? 0 : Math.sin(time * 5) * 0.8;
    ball(center, floor + 35, -3, 9 + pulse, 9 + pulse, 9 + pulse, light, 0, 1);
  }

  function drawContact(actor, platforms) {
    const x = actor.x + actor.w / 2;
    const feet = actor.y + actor.h;
    let ground = Infinity;
    for (const platform of platforms) {
      if (x < platform.x || x > platform.x + platform.w) continue;
      const fraction = (x - platform.x) / platform.w;
      const y = platform.y - (platform.rise || 0) * fraction;
      if (y + 1 >= feet) ground = Math.min(ground, y);
    }
    const gap = ground - feet;
    if (gap > 135) return;
    const width = actor.w * 0.95 + gap * 0.11;
    model(contact, x, 540 - ground + 0.5, 0, width, 1, 25, '#081222', 0, 4, 0.47 - gap * 0.003);
  }

  function draw(scene) {
    const { players, robots, platforms, shots, generators, particles, clock, palette, colors, rooftop, shake, reducedMotion } = scene;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.10, 0.13, 0.22, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.uniform2f(uniform.Shake, Math.sin(clock * 130) * shake * 22, Math.cos(clock * 160) * shake * 17);
    gl.uniform3fv(uniform.Fog, color(rooftop ? '#495779' : '#3b5164'));
    const enabled = generators.filter(generator => generator.powered);
    for (const [i, name] of ['LampA', 'LampB'].entries()) {
      const lamp = enabled[i];
      if (lamp) gl.uniform3f(uniform[name], lamp.x + lamp.w / 2, 540 - lamp.y + 13, 35);
      else gl.uniform3f(uniform[name], -800, 900, -600);
    }
    const power = rooftop && enabled.length && scene.levelIndex === 2 ? 2 : enabled.length;
    drawSky(power, rooftop);
    for (const platform of platforms) drawPlatform(platform, palette, clock);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const actor of [...players.filter(player => player.lives), ...robots]) drawContact(actor, platforms);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    for (const generator of generators) drawGenerator(generator, clock, reducedMotion);
    for (const robot of robots) drawRobot(robot, rooftop, clock, reducedMotion);
    for (const player of players) if (player.lives) drawPlayer(player, colors[player.i], clock, reducedMotion);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const player of players) {
      if (player.lives && player.shield > 0 && (reducedMotion || Math.floor(player.shield * 12) % 2)) {
        ball(player.x + player.w / 2, 540 - player.y - 18, 3, 38, 43, 31, colors[player.i], 0, 2, 0.75);
      }
    }
    for (const shot of shots) {
      const radius = shot.w * 1.15;
      ball(shot.x + shot.w / 2, 540 - shot.y - shot.h / 2, 11, radius, radius, radius, shot.color, 0, 2);
    }
    for (const robot of robots) {
      if (!['rolling', 'trapped'].includes(robot.mode)) continue;
      const color = robot.mode === 'rolling' ? colors[robot.owner] : robot.trapColor ?? '#93e7fd';
      const alpha = robot.mode === 'trapped' && robot.timer < 1.6 && !reducedMotion &&
        Math.floor(robot.timer * 10) % 2 ? 0.35 : 1;
      ball(robot.x + robot.w / 2, 540 - robot.y - robot.h / 2, 4, 43, 43, 38, color, 0, 2, alpha);
    }
    for (const p of particles.slice(-85)) {
      const alpha = Math.min(0.85, p.life * 2.5);
      const size = Math.max(1, p.radius * (p.trail ? 1 : 0.8));
      ball(p.x, 540 - p.y, p.trail ? 5 : 20, size, size, size, p.color, 0, 1, alpha);
    }
    gl.depthMask(true);
  }

  return { draw };
}
