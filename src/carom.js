'use strict';

// Ejercicio de práctica. No ocupa un índice de campaña ni crea registros.
const carom = (() => {
  const drills = [
    { id: 'carom', number: '01', level: 0, title: 'La carambola perfecta',
      goal: 'Golpea a los dos robots con un solo lanzamiento.',
      hint: 'Acércate a la burbuja, mira a la derecha y pulsa Disparar.' },
    { id: 'bank', number: '02', level: 0, title: 'De vuelta',
      goal: 'Rebota en la pared antes de golpear a los dos robots.',
      hint: 'Acércate a la burbuja y lánzala hacia la pared izquierda.' },
    { id: 'loft', number: '03', level: 1, title: 'Dos pisos',
      goal: 'Golpea a los dos robots con una burbuja magnética.',
      hint: 'Salta dos veces para recoger el módulo azul sobre las plataformas.' },
  ];
  const selected = () => drills.find(d => d.id === practiceLevel.value);
  const active = () => practice.checked && !!selected();
  let ball, launches;

  function prepare() {
    const { id, level } = selected();
    loadLevel(level, [Infinity, Infinity]);
    platforms = platforms.filter(deck => deck.y === combat.ground);
    let targets = [[760, 610], [1030, 610]];
    if (id === 'bank') {
      platforms.push({ x: 245, y: 535, w: 38, h: 75, solid: true });
      targets = [[600, 610], [830, 610]];
    } else if (id === 'loft') {
      platforms = [{ x: 0, y: 610, w: 625 }, { x: 625, y: 610, w: 150, belt: 90 },
        { x: 775, y: 610, w: 505 }, { x: 100, y: 510, w: 240 },
        { x: 100, y: 408, w: 240 }, { x: 740, y: 500, w: 270 }];
      targets = [[525, 610], [850, 500]];
    }
    players.forEach(p => {
      p.x = p.i && !isSolo() ? (id === 'carom' ? 570 : 475) : (id === 'loft' ? 234 : 300);
      p.face = 1;
    });
    ball = makeRobot(400, combat.ground, 1);
    Object.assign(ball, { mode: 'trapped', timer: combat.captureDuration,
      trapColor: playerColors[players.find(p => p.lives).i], practiceBall: true });
    robots = [ball, ...targets.map(([x, y]) => makeRobot(x, y, -1))];
    launches = 0;
  }

  function checkResult() {
    if (!launches) return;
    const valid = launches === 1 && ball.mode !== 'trapped';
    if (valid && ball.combo !== 2 && ball.mode === 'rolling') return;
    const { id } = selected();
    const technique = id === 'bank' ? ball.afterWall === 2 : id === 'loft' ? !!ball.curvedUntil : true;
    const success = valid && ball.combo === 2 && technique;
    const result = success ? (passes ? '¡Carambola en equipo!' : '¡Carambola perfecta!')
      : !valid ? 'Usa solo la burbuja preparada.'
      : id === 'bank' ? 'Primero lanza hacia la pared izquierda.'
      : id === 'loft' ? 'Recoge el módulo y lanza hacia la derecha.'
      : ball.combo ? 'Faltó un impacto. Mantén la trayectoria.' : 'La burbuja se agotó. Apunta a la derecha.';
    if (success) music.effect('roomClear');
    setState(success ? 'won' : 'lost', result + '\n' +
      (ball.combo || 0) + '/2 impactos · ' + score + ' puntos', 'Repetir jugada');
  }

  function drawHud() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = arcadeFont(23);
    ctx.fillStyle = '#ffda80';
    const { number, title, goal, hint: instruction, id } = selected();
    ctx.fillText('Jugadas de maestro  ·  ' + number, width / 2, 30);
    if (state === 'playing') {
      const rolling = robots.find(r => r.practiceBall && r.mode === 'rolling');
      ctx.save();
      if (id === 'loft') ctx.translate(0, -85);
      rect('#0e142de8', 256, 160, 768, 176);
      rect('#74ebd5', 256, 160, 768, 4);
      ctx.fillStyle = '#fff1d5';
      ctx.font = arcadeFont(38);
      ctx.fillText(title, 640, 212);
      ctx.font = 'bold 24px system-ui';
      ctx.fillStyle = '#a1fbe4';
      ctx.fillText(rolling ? 'Impactos  ·  ' + rolling.combo + ' / 2' : goal, 640, 258);
      ctx.font = '600 19px system-ui';
      ctx.fillStyle = '#d8e4ff';
      const hint = rolling ? (rolling.passed ? '¡Pase conseguido! Puntos ×2' : '¡Sigue la trayectoria!')
        : id === 'loft' && players.some(p => p.magnetReady)
          ? '¡Módulo listo! Baja dos pisos y lanza la burbuja hacia la derecha.' : instruction;
      ctx.fillText(hint, 640, 301);
      if (!isSolo() && !passes) {
        rect('#0e142de8', 310, 350, 660, 46);
        ctx.fillStyle = '#ffc3e3';
        ctx.fillText('Pase opcional · Pulsa Disparar cuando la burbuja llegue a ti.', 640, 380);
      }
      ctx.restore();
      for (const robot of robots) {
        if (robot.practiceBall) continue;
        const x = robot.x + robot.w / 2;
        for (let i = 0; i < 4; i++) rect('#ffda80', x - 10 + i * 2, robot.y - 35 + i * 3, 20 - i * 4, 3);
      }
    }
    ctx.restore();
  }

  return { drills, selected, get title() { return selected().title; }, get goal() { return selected().goal; },
    active, prepare, checkResult, drawHud,
    hit(roller) {
      if (roller === ball && roller.chain.rebounded) ball.afterWall = (ball.afterWall || 0) + 1;
    },
    launched() { launches++; } };
})();
