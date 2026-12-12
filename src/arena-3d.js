'use strict';

function createBotsAnimation(width, height) {
  const {
    BoxGeometry, Color, Group, HemisphereLight, Mesh, MeshStandardMaterial,
    OrthographicCamera, Scene, ShaderMaterial, SphereGeometry, TorusGeometry, WebGLRenderer,
  } = BubbleThree;
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(width, height, false);
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const bubbleScene = new Scene();
  const camera = new OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 1, 500);
  camera.position.set(width / 2, height / 2, 260);
  bubbleScene.add(new HemisphereLight(0xcfeaff, 0x5c4978, 1.75));

  const ball = new SphereGeometry(1, 24, 16);
  const box = new BoxGeometry(1, 1, 1);
  function piece(parent, geometry, material, x, y, z, w, h, d) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const block = (parent, material, x, y, z, w, h, d) =>
    piece(parent, box, material, x, y, z, w, h, d);

  function overlayMaterial(uniforms, fragmentShader) {
    return new ShaderMaterial({
      uniforms, fragmentShader, transparent: true, depthWrite: false,
      vertexShader: `
        varying vec2 faceUV;
        void main() {
          faceUV = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
    });
  }

  const softLight = overlayMaterial({
    tint: { value: new Color() }, strength: { value: 1 }, clip: { value: [0, 1] },
  }, `
    varying vec2 faceUV;
    uniform vec3 tint;
    uniform float strength;
    uniform vec2 clip;
    void main() {
      if (faceUV.x < clip.x || faceUV.x > clip.y) discard;
      vec2 p = faceUV * 2.0 - 1.0;
      float glow = max(0.0, 1.0 - dot(p, p));
      gl_FragColor = vec4(tint, strength * glow * glow);
      #include <colorspace_fragment>
    }
  `);

  const glass = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new Color() }, fade: { value: 1 }, phase: { value: 0 } },
    vertexShader: `
      varying vec3 surface;
      void main() {
        surface = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float fade;
      uniform float phase;
      varying vec3 surface;
      void main() {
        vec3 normal = normalize(surface);
        float edge = pow(1.0 - max(0.0, normal.z), 1.62);
        vec2 highlight = (normal.xy - vec2(-0.42, 0.48)) * vec2(2.9, 5.6);
        float shine = exp(-6.4 * dot(highlight, highlight));
        float bounce = pow(max(0.0, dot(normal, vec3(0.59, -0.57, 0.57))), 42.0);
        float film = 5.0 * normal.x - 4.8 * normal.y + sin(normal.y * 4.0 + phase) * 0.7;
        vec3 spectrum = 0.54 + 0.42 * cos(film + vec3(0.0, 2.1, 4.2));
        vec3 color = mix(tint, spectrum, 0.24 + edge * 0.28);
        color = mix(color, vec3(1.0, 0.99, 0.91), max(shine, bounce * 0.55));
        gl_FragColor = vec4(color, fade * min(1.0, 0.055 + 0.87 * edge + shine * 0.88 + bounce * 0.32));
        #include <colorspace_fragment>
      }
    `,
  });
  const ring = new TorusGeometry(0.96, 0.022, 6, 36, Math.PI * 1.28);
  const ringPaint = new MeshStandardMaterial({ color: 0xc7faff, emissive: 0x43839a,
    transparent: true, opacity: 0.62, depthWrite: false });

  function panel(material, order) {
    const group = block(scene, material.clone(), 0, 0, 0, 1, 1, 0.01);
    group.renderOrder = order;
    return { group, uniforms: group.material.uniforms };
  }

  function bubble() {
    const group = new Group();
    const halo = block(group, softLight.clone(), 0, 0, -1.1, 3.45, 3.45, 0.01);
    halo.renderOrder = 1;
    const shell = piece(group, ball, glass.clone(), 0, 0, 0, 1, 1, 1);
    shell.renderOrder = 2;
    const arc = piece(group, ring, ringPaint, 0, 0, 0, 1, 1, 1);
    arc.renderOrder = 3;
    bubbleScene.add(group);
    return { group, shell, arc, halo };
  }

  // Reuse the scene objects as enemies and projectiles enter and leave the arena.
  function pool(make) {
    const objects = [];
    let count = 0;
    return {
      next() {
        const object = objects[count] ?? (objects[count] = make());
        count++;
        object.group.visible = true;
        return object;
      },
      finish() {
        for (let index = count; index < objects.length; index++) objects[index].group.visible = false;
        count = 0;
      },
    };
  }

  const shadows = pool(() => panel(softLight, -1));
  const bubbles = pool(bubble);

  function drawShadow(actor, platforms) {
    const x = actor.x + actor.w / 2;
    const feet = actor.y + actor.h;
    let floor = null;
    let top = Infinity;
    for (const platform of platforms) {
      if (x < platform.x || x > platform.x + platform.w) continue;
      const y = platform.y - (platform.rise ?? 0) * (x - platform.x) / platform.w;
      if (feet <= y + 2 && y < top) {
        top = y;
        floor = platform;
      }
    }
    if (!floor || top - feet > 96) return;
    const gap = Math.max(0, top - feet);
    const size = actor.w * (0.95 + gap * 0.006);
    const { group, uniforms } = shadows.next();
    group.position.set(x, height - top - 1.7, -62);
    group.rotation.z = Math.atan2(floor.rise ?? 0, floor.w);
    group.scale.set(size, 6 + gap * 0.025, 0.01);
    uniforms.tint.value.set(0x070d1a);
    uniforms.strength.value = 0.66 * (1 - gap / 96);
    uniforms.clip.value[0] = (floor.x - x) / size + 0.5;
    uniforms.clip.value[1] = (floor.x + floor.w - x) / size + 0.5;
  }

  function placeBubble(x, y, z, radius, color, cycle, rolling, opacity, reducedMotion, charged = false) {
    const { group, shell, arc, halo } = bubbles.next();
    const ripple = reducedMotion ? 0 : Math.sin(cycle * 1.6) * 0.05;
    group.position.set(x, height - y, z);
    group.scale.set(radius * (1 + ripple), radius * (1 - ripple), radius);
    const tint = charged ? 0xffcd73 : color;
    shell.material.uniforms.tint.value.set(tint);
    shell.material.uniforms.fade.value = opacity;
    shell.material.uniforms.phase.value = reducedMotion ? 0 : cycle * 0.24;
    halo.material.uniforms.tint.value.set(tint);
    halo.material.uniforms.strength.value = (rolling ? 0.3 : 0.23) * opacity;
    arc.visible = rolling && !reducedMotion;
    if (arc.visible) arc.rotation.set(0.48, cycle * 0.72, -cycle);
  }

  function renderArena({ players, robots, platforms, viewTop = 0 }) {
    if (renderer.getContext().isContextLost()) return null;
    camera.position.y = height / 2 - viewTop;


    for (const player of players) {
      if (player.lives) drawShadow(player, platforms);
    }
    for (const robot of robots) drawShadow(robot, platforms);

    shadows.finish();
    renderer.render(scene, camera);
    return renderer.domElement;
  }

  function renderBubbles({ robots, shots, colors, clock, reducedMotion, viewTop = 0 }) {
    if (renderer.getContext().isContextLost()) return null;
    camera.position.y = height / 2 - viewTop;
    let visible = shots.length > 0;
    for (const robot of robots) {
      const { x, y, w, h, mode, timer, direction } = robot;
      if (mode !== 'trapped' && mode !== 'rolling') continue;
      const trapped = mode === 'trapped';
      const cycle = reducedMotion ? 0 : clock * 16 + x * 0.02;
      const wobble = trapped ? Math.sin(cycle * 1.8) * 1.5 : 0;
      const fade = trapped && timer < 1.6 && Math.floor(timer * 12) % 2 && !reducedMotion ? 0.35 : 1;
      placeBubble(x + w / 2 + wobble, y + h / 2, 2, 20, trapped ? robot.trapColor : colors[robot.owner],
        cycle * direction, mode === 'rolling', fade, reducedMotion, robot.passed);
      visible = true;
    }
    for (const shot of shots) {
      placeBubble(shot.x + shot.w / 2, shot.y + shot.h / 2, 30, shot.w / 2,
        shot.color, clock * 18, false, 1, reducedMotion);
    }
    bubbles.finish();
    if (!visible) return null;
    renderer.render(bubbleScene, camera);
    return renderer.domElement;
  }

  return { renderArena, renderBubbles };
}
