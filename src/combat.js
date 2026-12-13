'use strict';

const combat = (() => {
  const { mapWidth, mapHeight, ground, levels } = campaign;
  const hitColors = {
    turret: '#ed7eff', shield: '#ffca70', hopper: '#9cf493',
    seed: '#ffc27a', snapper: '#ffac86', snail: '#9df4c9', fungus: '#e2adff',
    piston: '#ffad56', dona: '#f7a7ff',
  };
  const guardians = {
    piston: { name: 'Pistón Chueco', width: 48, height: 47, capacity: 14 },
    dona: { name: 'Doña Espora', width: 52, height: 49, capacity: 20 },
  };
  const lootValues = [75, 125, 175, 325];
  const bonusValues = [150, 250, 400, 600];
  const highPressureAt = 25;
  const overdriveDuration = 7;
  const challenges = {
    assembly: ['Encadena 3 impactos después de un pase cooperativo.', 'Encadena 2 impactos después de un rebote de pared.'],
    belts: ['Golpea a dos alturas distintas con la misma cadena.'],
    foreman: ['Golpea dos veces al capataz con burbujas que hayan recibido un pase.',
      'Golpea al capataz con una burbuja que haya rebotado en una pared.'],
  };
  const moduleBay = { x: 238, y: 388, w: 20, h: 20 };
  const captureDuration = 5.5;
  let time, bolts, cells, combo, roomChain, challengeComplete, passedBossHits, moduleReturnsAt;
  let paidBlocks;
  let headline;
  let hitLabels, rescue, rescued, bonus, lootIndex, relayDone;

  function reset() {
    time = 0;
    bolts = [];
    cells = [];
    combo = null;
    roomChain = 0;
    challengeComplete = false;
    relayDone = false;
    passedBossHits = 0;
    moduleReturnsAt = 0;
    headline = null;
    hitLabels = [];
    rescue = null;
    rescued = false;
    bonus = null;
    lootIndex = paidBlocks = 0;
    greenhouse.reset();
    bosses.reset();
  }

  function objective(level) {
    const alternatives = challenges[level.id];
    return level.challenge ?? (isSolo() ? alternatives[1] ?? alternatives[0] : alternatives[0]);
  }

  function challengeStatus() {
    if (carom.active()) return carom.goal;
    const level = levels[levelIndex];
    const description = objective(level);
    const relay = level.id !== 'assembly' ? '' : relayDone ? '\n★ Doble relevo conseguido'
      : '\nOpcional · Doble relevo · Activa otras dos burbujas con un solo lanzamiento.';
    return `${challengeComplete ? 'Reto cumplido' : 'Reto pendiente'} · ${description}${relay}`;
  }

  function roomMetrics() {
    return { time, chain: roomChain, challenge: challengeComplete };
  }

  function beginBonus() {
    const collectors = players.filter(player => player.lives > 0);
    if (!collectors.length) return false;
    const values = bonusValues.slice(0, levels[levelIndex].boss ? 4 : 3);
    bonus = { left: 7, points: 0 };
    stopThreats();
    feature('¡BONUS!', '#ffae46', 5, levels[levelIndex].boss ? 3.05 : 1.2);
    music.setTrack('bonus');
    for (const [index, value] of values.entries()) {
      const player = collectors[index % collectors.length];
      const center = player.x + player.w / 2;
      const offset = center < 170 ? 62 + index * 51 : center > mapWidth - 170 ? -62 - index * 51
        : [-78, 78, -145, 145][index];
      const size = prizes.sizes[index];
      const x = Math.max(size / 2 + 4, Math.min(mapWidth - size / 2 - 4, center + offset));
      const feet = player.y + player.h;
      const floor = platforms.reduce((nearest, deck) => {
        if (x < deck.x || x > deck.x + deck.w) return nearest;
        const top = surface(deck, x);
        return top >= feet - 18 || deck.solid ? Math.min(nearest, top) : nearest;
      }, ground);
      const prize = body(x - size / 2, floor - 24 - index * 5, size, size);
      cells.push({ ...prize, value, vy: -130 - index * 19, ttl: bonus.left, colorIndex: index, bonusPrize: true });
      burst(prize, prizes.colors[index], 12, true);
    }
    const result = roomChain >= 2 ? ` · Mejor cadena ×${roomChain}` : '';
    announce(`¡Sala despejada!${result} · Recoge los premios`, '#fff28a');
    music.effect('bonusStart');
    return true;
  }

  function stopThreats() {
    bolts = [];
    greenhouse.reset();
    bosses.reset();
    terrain.stop();
  }

  function stepBonus(dt) {
    bonus.left = Math.max(0, bonus.left - dt);
    ageScorePopups(dt);
    stepCells(dt);
    if (!cells.some(cell => cell.bonusPrize)) bonus.left = 0;
    return bonus.left <= 0;
  }

  function bonusSummary() {
    return bonus ? `\nPremios de la sala · +${bonus.points} puntos` : '';
  }

  function dropReward(robot) {
    const type = guardians[robot.kind] ? 3 : lootIndex++ % 3;
    const size = type === 3 ? 46 : prizes.sizes[type] * 0.67;
    const x = Math.max(0, Math.min(mapWidth - size, robot.x + (robot.w - size) / 2));
    const prize = body(x, robot.y + robot.h - 1, size, size);
    cells.push({ ...prize, value: lootValues[type], vy: -235, ttl: 8.5, colorIndex: type, pickupDelay: 0.2 });
    burst(prize, prizes.colors[type], type === 3 ? 17 : 7, true);
  }

  function startRescue(player) {
    if (isSolo() || rescued || rescue || !players.some(other => other.lives > 0)) return;
    const x = player.x + player.w / 2;
    const y = player.y + player.h;
    const floor = platforms.reduce((nearest, platform) => {
      const top = surface(platform, x);
      return x >= platform.x && x <= platform.x + platform.w && top >= y - 1
        ? Math.min(nearest, top) : nearest;
    }, ground);
    const beacon = body(x - 14, floor, 28, 34);
    const offset = x < mapWidth / 2 ? 110 : -110;
    const drop = [x + offset, x - offset, 35, mapWidth - 35]
      .map(center => body(Math.max(24, Math.min(mapWidth - 40, center - 8)), ascent.checkpoint(), 16, 16))
      .find(cell => !platforms.some(p => p.solid && overlaps(cell, p)));
    if (!drop) return;
    cells.push({ ...drop, ttl: Infinity, rescue: true });
    rescue = { player, beacon, carrier: null };
    announce(`J${player.i + 1} caído · Recoge la celda celeste y llévala a la baliza`, '#a6f5ff');
  }

  function tryRescue() {
    if (!rescue?.carrier?.lives || !overlaps(rescue.carrier, rescue.beacon)) return;
    const { player, beacon } = rescue;
    Object.assign(player, { x: beacon.x, y: beacon.y + beacon.h - player.h, lives: 1,
      shield: 2.5, vx: 0, vy: 0, grounded: false, platform: null });
    rescue = null;
    rescued = true;
    burst(player, '#a6f5ff', 14);
    music.effect('generator');
    announce(`J${player.i + 1} reactivado · Una vida recuperada`, '#a6f5ff');
  }

  function moveRescueTo(y) {
    bolts = [];
    greenhouse.reset();
    cells = cells.filter(cell => cell.rescue || cell.y + cell.h <= y + 1);
    if (!rescue) return;
    rescue.beacon.y = y - rescue.beacon.h;
    const cell = cells.find(item => item.rescue);
    if (cell) {
      cell.y = y - cell.h;
      cell.vy = 0;
      cell.platform = null;
    }
  }

  function nearbyBubble(player) {
    let nearest = null;
    let best = Infinity;
    for (const robot of robots) {
      if (robot.mode !== 'trapped' ||
        Math.abs(player.y + player.h / 2 - robot.y - robot.h / 2) > 25) continue;
      const distance = gap(player, robot);
      if (distance <= 44 && distance < best) {
        best = distance;
        nearest = robot;
      }
    }
    return nearest;
  }

  function markLaunch(robot, player) {
    ctx.save();
    ctx.translate(robot.x + robot.w / 2, robot.y + robot.h / 2);
    const color = playerColors[player.i];
    const radius = player.i ? 26 : 22;
    ctx.beginPath();
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      ctx.moveTo(dx * (radius - 7), dy * radius);
      ctx.lineTo(dx * radius, dy * radius);
      ctx.lineTo(dx * radius, dy * (radius - 7));
    }
    ctx.translate(0, player.i ? 6 : -6);
    ctx.scale(player.face, 1);
    ctx.moveTo(23, -4);
    ctx.lineTo(29, 0);
    ctx.lineTo(23, 4);
    ctx.strokeStyle = '#101329';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  function launchNearby(player) {
    const robot = nearbyBubble(player);
    if (!robot) return false;
    startRoll(robot, player, player.face);
    if (!carom.active() && levels[levelIndex].id === 'assembly') robot.chain.relays = 0;
    robot.magnetic = player.magnetReady;
    player.magnetReady = false;
    music.effect('launch');
    return true;
  }

  function bounce(player, previousFeet) {
    if (player.vy < 0 || player.dash || player.dropTimer || !player.jumpBuffer) return false;
    const feet = player.y + player.h;
    const center = player.x + player.w / 2;
    let top = Infinity;
    for (const robot of robots) {
      if (robot.mode !== 'trapped' || Math.abs(center - robot.x - robot.w / 2) > 21) continue;
      const surfaceY = robot.y + robot.h / 2 - 18;
      if (previousFeet <= surfaceY + 1 && feet >= surfaceY) top = Math.min(top, surfaceY);
    }
    if (!Number.isFinite(top)) return false;
    player.y = top - player.h;
    player.vy = -700;
    player.grounded = false;
    player.platform = null;
    player.jumpBuffer = 0;
    burst({ x: player.x, y: top - 4, w: player.w, h: 8 }, '#a6f5ff', 7);
    music.effect('redirect');
    return true;
  }

  function curveOnBelt(robot) {
    if (!robot.magnetic || robot.mode !== 'rolling' || !robot.grounded || !robot.platform?.belt) return;
    robot.magnetic = false;
    robot.vy = -565;
    robot.timer = Math.max(robot.timer, 1.25);
    robot.curvedUntil = clock + 0.52;
    announce('El módulo desvía la burbuja hacia arriba', '#a6f5ff');
    burst(robot, '#a6f5ff', 12);
    music.effect('redirect');
  }

  function configure(robot) {
    robot.attack = 1.25 + (Math.floor(robot.x / 34) % 6) * 0.34;
    robot.windup = robot.recovery = robot.stunned = robot.coating = robot.coatTimer = 0;
    robot.capacity = guardians[robot.kind]?.capacity ??
      (['hopper', 'turret', 'shield', 'snapper', 'snail', 'fungus'].includes(robot.kind) ? 2 : 1);
    return robot;
  }

  // Un solo aviso protagonista, independiente de las pistas breves de feedback.
  function feature(text, color, priority, duration) {
    if (headline?.until > clock && headline.priority > priority) return;
    headline = { text, color, priority, start: clock, until: clock + duration };
  }

  function announce(text, color = '#ffe0a1') {
    feedback = { text, color, until: clock + 1.7 };
  }

  function closest(robot, verticalWeight = 1.7) {
    let target;
    let distance = Infinity;
    for (const player of players) {
      if (!player.lives) continue;
      const dx = player.x + player.w / 2 - robot.x - robot.w / 2;
      const dy = player.y + player.h / 2 - robot.y - robot.h / 2;
      const gap = Math.hypot(dx, dy * verticalWeight);
      if (gap < distance) {
        distance = gap;
        target = { dx, dy, gap };
      }
    }
    return target;
  }

  function markAttack(robot, dx, dy, duration) {
    robot.direction = Math.sign(dx) || robot.direction;
    robot.aim = Math.atan2(dy, dx);
    robot.windup = duration;
  }

  function fireBolt(robot, angle, speed, { size = 13, gravity = 0, low = false } = {}) {
    const x = robot.x + robot.w / 2;
    const y = low ? robot.y + robot.h - size * 0.5 : robot.y + robot.h * 0.45;
    bolts.push({
      x: x - size / 2, y: y - size / 2, w: size, h: size,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      ttl: 1.65, color: time>=highPressureAt && ['piston','turret'].includes(robot.kind)
        ? '#ff994d' : hitColors[robot.kind], gravity,
    });
  }

  function fireAttack(robot) {
    const rush = time >= highPressureAt;
    if (robot.kind === 'piston') {
      if (robot.ram) {
        robot.ramLeft = 0.35;
        robot.attack = 2.8;
        robot.recovery = 1.2;
        robot.ram = false;
        music.effect('bossLaunch');
        return;
      }
      robot.nextRam = true;
      for (const angle of [0, Math.PI]) fireBolt(robot, angle, rush ? 270 : 221, { size: 26, low: true });
      robot.attack = 2.45;
      robot.recovery = 0.65;
      shake = Math.max(shake, 0.22);
      burst(robot, hitColors.piston, 17, true);
      music.effect('bossLaunch');
    } else if (robot.kind === 'dona') {
      if (robot.cloud) {
        bolts.push({...robot.cloud, cloud:true, ttl:1.2, vx:0, vy:0, gravity:0, color:'#dd96ff'});
        robot.cloud = null;
        robot.seedCloud = false;
      } else {
        robot.seedCloud = true;
        for (const speed of [160, 205, 252]) {
          fireBolt(robot, robot.direction > 0 ? -0.73 : -Math.PI + 0.73, speed, { gravity: 235, size: 20 });
        }
      }
      robot.attack = 2.85;
      robot.recovery = 0.7;
      robot.retreat = -robot.direction;
      burst(robot, hitColors.dona, 13, true);
      music.effect('quench');
    } else if (robot.kind === 'shield') {
      robot.recovery = 0.96;
      robot.attack = 2.8;
    } else if (robot.kind === 'hopper') {
      robot.vy = -565;
      robot.recovery = 0.8;
      robot.attack = 2.9;
      music.effect('jump');
    } else if (robot.kind === 'turret') {
      fireBolt(robot, robot.aim, rush ? 305 : 248);
      robot.attack = rush ? 2.0 : 3.0;
      music.effect('shotTwo');
    } else greenhouse.fireAttack(robot);
  }

  function patrol(robot, target, speed) {
    const platform = robot.platform;
    const left = platform?.x ?? 0;
    const right = (platform ? platform.x + platform.w : mapWidth) - robot.w;
    const near = target && Math.abs(target.dx) < 340 && Math.abs(target.dy) < 74;
    if (near && Math.abs(target.dx) > 8) robot.direction = Math.sign(target.dx);
    if (robot.x <= left && robot.direction < 0 || robot.x >= right && robot.direction > 0) {
      if (near) return 0;
      robot.direction *= -1;
    }
    return robot.direction * (near ? speed * 1.34 : speed);
  }

  function walk(robot, dt) {
    const { kind } = robot;
    const target = closest(robot, kind === 'turret' ? 1 : 1.7);
    robot.attack -= dt * (greenhouse.isCreature(kind) && time >= highPressureAt ? 1.3 : 1);
    robot.recovery = Math.max(0, robot.recovery - dt);
    robot.stunned = Math.max(0, robot.stunned - dt);
    robot.coatTimer -= dt;
    if (robot.coatTimer <= 0) robot.coating = 0;
    robot.vx = 0;
    if (robot.ramLeft > 0 && robot.platform?.sentry) {
      const deck = robot.platform;
      const to = Math.max(deck.x+12, Math.min(deck.x+deck.w-robot.w-12,
        robot.x + robot.direction*260*Math.min(dt, robot.ramLeft)));
      robot.vx = (to - robot.x)/dt;
      robot.ramLeft = Math.max(0, robot.ramLeft-dt);
    } else if (robot.stunned && !guardians[kind]) {
      robot.windup = 0;
    } else if (robot.windup > 0) {
      robot.windup -= dt;
      if (robot.windup <= 0) fireAttack(robot);
    } else if (guardians[kind]) {
      const deck = robot.platform;
      if (deck?.sentry) {
        const left = deck.x + 12, right = deck.x + deck.w - robot.w - 12;
        if (kind === 'piston' && !robot.recovery) {
          robot.patrolDir ??= robot.direction;
          if (robot.x <= left || robot.x >= right) robot.patrolDir = robot.x <= left ? 1 : -1;
          // Mantener la distancia de aviso si el jugador ocupa la misma pasarela.
          const close = target && Math.abs(target.dy)<45 && Math.abs(target.dx)<74;
          if (close && robot.patrolDir*target.dx>0) robot.patrolDir *= -1;
          const blocked = robot.patrolDir < 0 ? robot.x <= left : robot.x >= right;
          if (!blocked) robot.vx = 42 * robot.patrolDir;
        } else if (kind === 'dona' && robot.recovery && robot.retreat) {
          if (robot.x <= left || robot.x >= right) robot.retreat = robot.x <= left ? 1 : -1;
          robot.vx = robot.retreat * 104;
        }
      }
      if (target && target.gap < 470) {
        robot.direction = Math.sign(target.dx) || robot.direction;
        if (robot.attack <= 0 && robot.grounded && Math.abs(target.dy) < 120) {
          robot.vx = 0;
          if (kind === 'piston') {
            const room = deck?.sentry && (robot.direction > 0 ?
              deck.x+deck.w-robot.x-robot.w : robot.x-deck.x);
            robot.ram = Boolean(robot.nextRam && room > 55);
            if (robot.ram) robot.nextRam = false;
          }
          if (kind === 'dona' && robot.seedCloud && deck?.sentry && Math.abs(target.dy)<55) {
            const center = Math.max(deck.x+50, Math.min(deck.x+deck.w-50,robot.x+robot.w/2+target.dx));
            robot.cloud = {x:center-38,y:deck.y-42,w:76,h:42};
          }
          markAttack(robot, target.dx, 0, robot.ram ? 0.8 : kind === 'piston' ? 0.85 : 0.94);
        }
      }
    } else if (kind === 'turret') {
      if (target && target.gap < 510 && robot.attack <= 0) markAttack(robot, target.dx, target.dy, 0.68);
      else if (target) robot.direction = Math.sign(target.dx) || robot.direction;
    } else if (kind === 'shield') {
      if (robot.recovery > 0.59) robot.vx = robot.direction * 335;
      else if (robot.recovery === 0) {
        if (target && Math.abs(target.dy) < 50 && Math.abs(target.dx) < 234 && robot.attack <= 0) {
          markAttack(robot, target.dx, 0, 0.58);
        } else robot.vx = patrol(robot, target, 74);
      }
    } else if (kind === 'hopper' && robot.recovery > 0) {
      robot.vx = robot.direction * 200;
    } else if (kind === 'hopper' && robot.grounded && robot.attack <= 0 &&
      target && Math.abs(target.dx) < 246 && Math.abs(target.dy) < 160) {
      markAttack(robot, target.dx, 0, 0.37);
    } else if (greenhouse.isCreature(kind)) {
      greenhouse.plan(robot, target, patrol, markAttack);
    } else {
      robot.vx = patrol(robot, target, time >= highPressureAt ? 110 : 81);
    }
    move(robot, dt);
    if (robot.hitWall) robot.direction *= -1;
    robot.x = Math.max(0, Math.min(mapWidth - robot.w, robot.x));
  }

  function startDash(player) {
    if (player.dashCooldown > 0) return;
    player.dash = 0.18;
    player.dashCooldown = player.overdrive ? 0.58 : 1.2;
    player.vy = 0;
    burst(player, playerColors[player.i], 7);
    music.effect('redirect');
  }

  function charge(player, amount) {
    if (!player?.lives || player.overdrive || player.energy >= 100) return;
    player.energy = Math.min(100, player.energy + amount);
    if (player.energy === 100) player.readyUntil = clock + 1.2;
  }

  function overload(player) {
    if (player.overdrive > 0) {
      announce(`J${player.i + 1} · Sobrecarga activa: ${Math.ceil(player.overdrive)} s`, '#ffdf79');
      return;
    }
    if (player.energy < 100) {
      announce(`J${player.i + 1} · Energía ${Math.floor(player.energy)}/100. Atrapa robots y encadena golpes.`);
      return;
    }
    player.energy = 0;
    player.readyUntil = 0;
    player.overdrive = overdriveDuration;
    player.overdriveFlash = 0.52;
    player.shield = Math.max(player.shield, 1.05);
    player.dashCooldown = 0;
    const color = '#ffdf79';
    const chain = { hits: 0, until: 0 };
    for (const robot of robots) {
      if (isBossKind(robot.kind) || robot.arrivesAt !== undefined || gap(player, robot) > 155) continue;
      if (robot.mode === 'trapped') {
        const side = Math.sign(robot.x + robot.w / 2 - player.x - player.w / 2) || player.face;
        startRoll(robot, player, side, chain);
      } else if (robot.mode === 'walking') {
        capture(robot, color, true, guardians[robot.kind] ? robot.capacity / 2 : robot.capacity);
      }
    }
    clearBolts(player, 155);
    announce(`J${player.i + 1} · ¡Sobrecarga! · 7 s de disparos pesados`, color);
    burst(player, color, 24);
    music.effect('overload');
  }

  function capture(robot, color, heavy, strength) {
    robot.coating += strength;
    robot.coatTimer = 2.0;
    robot.stunned = Math.max(robot.stunned, 0.17);
    if (!guardians[robot.kind]) robot.windup = 0;
    burst(robot, color, 6);
    if (robot.coating < robot.capacity) {
      music.effect('hit');
      return false;
    }
    robot.windup = robot.ramLeft = 0;
    robot.ram = false;
    robot.cloud = null;
    robot.mode = 'trapped';
    robot.timer = captureDuration;
    robot.trapColor = color;
    robot.heavy = heavy;
    robot.coating = 0;
    music.effect('capture');
    return true;
  }

  function hitByShot(robot, shot) {
    const guarding = robot.kind === 'piston' && robot.windup > 0.2 && !robot.ram;
    if (guarding && !shot.heavy && Math.sign(shot.vx) !== robot.direction) {
      robot.blockUntil = clock + 0.18;
      burst(shot, '#fff69a', 5);
      music.effect('hit');
      return;
    }
    const guarded = robot.kind === 'shield' && !robot.stunned && (!robot.recovery || robot.recovery > 0.59);
    if (isBossKind(robot.kind) || greenhouse.blocksShot(robot, shot) ||
      (guarded && !shot.heavy && Math.sign(shot.vx) !== robot.direction)) {
      burst(shot, '#ffdb9a', 5);
      music.effect('hit');
      return;
    }
    if (capture(robot, shot.color, shot.heavy, shot.heavy ? 2 : 1)) charge(players[shot.owner], 8);
  }

  function hitGuardian(robot, roller) {
    return capture(robot, playerColors[roller.owner], roller.heavy, roller.heavy || roller.passed ? 3 : 2);
  }

  function gap(a, b, verticalScale = 1) {
    return Math.hypot(a.x + a.w / 2 - b.x - b.w / 2,
      (a.y + a.h / 2 - b.y - b.h / 2) * verticalScale);
  }

  function clearBolts(player, radius) {
    for (const bolt of bolts) {
      if (bolt.ttl > 0 && gap(player, bolt) < radius) {
        bolt.ttl = 0;
        burst(bolt, bolt.color, 4);
      }
    }
  }

  function pulse(player) {
    const color = playerColors[player.i];
    let hits = 0;
    const shield = robots.filter(r => r.kind === 'shield' && r.mode === 'walking' && r.arrivesAt === undefined)
      .sort((a,b) => gap(player,a,1.25) - gap(player,b,1.25))[0];
    for (const robot of robots) {
      if (robot.mode !== 'walking' || robot.arrivesAt !== undefined || isBossKind(robot.kind)) continue;
      if (gap(player, robot, 1.25) > 115) continue;
      if (capture(robot, color, false, robot === shield ? 2 : 1)) charge(player, 8);
      robot.stunned = 0.72;
      robot.pulseUntil = clock + 0.24;
      hits++;
    }
    clearBolts(player, 126);
    player.ability = 2.55;
    player.pulse = 0.25;
    if (hits) announce(`Pulso magnético · ${hits} ${hits === 1 ? 'robot' : 'robots'}`, color);
    music.effect('redirect');
  }

  function addHit(roller, target) {
    const chain = roller.chain;
    chain.hits++;
    chain.until = clock + 2.4;
    combo = chain;
    roomChain = Math.max(roomChain, chain.hits);
    charge(players[roller.owner], roller.passed ? 23 : 17);
    if (!carom.active() && (chain.hits === 2 || chain.hits === 4 || chain.hits === 6)) {
      const cell = body(target.x + target.w / 2 - 8, target.y + 7, 16, 16);
      cells.push({ ...cell, vy: -205, ttl: 10 });
    }
    return chain.hits;
  }

  function scorePopup(target, points, owner, comboCount = 0, passed = false, pickup = false) {
    const center = target.x + target.w / 2;
    if (pickup) {
      const group=hitLabels.find(item=>item.collector===owner && item.ttl>.86 &&
        Math.abs(item.center-center)<90 && Math.abs(item.y-target.y)<70);
      if (group) {
        group.value+=points;
        group.text='+'+group.value;
        group.ttl=1.05;
        return;
      }
    }
    if (hitLabels.length>=12) hitLabels.shift();
    const recent = hitLabels.filter(label => Math.abs(label.center - center) < 50 && label.ttl > 0.78).length;
    const offset = recent ? (recent % 2 ? 1 : -1) * (14 + Math.floor(recent / 2) * 9) : 0;
    hitLabels.push({
      center, x: center + offset, y: target.y - 7 - Math.min(recent, 3) * 10,
      collector: pickup ? owner : undefined, value: points,
      text: pickup ? '+'+points : comboCount>1 ? '×'+comboCount+'  +'+points : String(points),
      color: pickup || passed ? '#ffe46f' : owner ? '#ff9fda' : '#98ffe7',
      size: comboCount > 1 || isBossKind(target.kind) ? 29 : 24,
      ttl: 1.05,
    });
  }

  function checkChallenge(roller, target) {
    const chain = roller.chain;
    // Solo las cadenas iniciadas con Lanzar pueden conseguir el relevo.
    if (!relayDone && target.mode === 'trapped' && chain.relays !== undefined && ++chain.relays === 2) {
      relayDone = true;
      announce('★ Doble relevo · ¡Dos burbujas activadas!', '#a1fbe4');
    }
    if (challengeComplete) return;
    if (roller.passed) chain.passedHits = (chain.passedHits ?? 0) + 1;
    if (chain.rebounded) chain.wallHits = (chain.wallHits ?? 0) + 1;
    const y = target.y + target.h;
    chain.highest = Math.min(chain.highest ?? y, y);
    chain.lowest = Math.max(chain.lowest ?? y, y);
    if (target.kind === 'boss' && roller.passed) passedBossHits++;
    const solo = isSolo();
    if (target.kind === 'snapper') chain.caughtSnapper = true;
    const level = levels[levelIndex];
    const rules = {
      assembly: solo ? chain.wallHits >= 2 : chain.passedHits >= 3,
      belts: chain.lowest - chain.highest >= 82,
      height: chain.lowest - chain.highest >= 82,
      foreman: solo ? target.kind === 'boss' && chain.rebounded : passedBossHits >= 2,
      plant: chain.hits >= 3 && chain.caughtSnapper,
      water: chain.irrigated,
      mother: target.kind === 'root' && target.hp < target.maxHp / 2 && chain.irrigated,
      wall: chain.wallHits >= 2,
      four: chain.hits >= 4,
    };
    const done = rules[level.rule ?? level.id];
    if (!done) return;
    challengeComplete = true;
    awardPoints(roller.owner, 300);
    feature('¡RETO! +300','#72ffca',2,1);
    music.effect('generator');
  }

  function reflect(robot) {
    if (!robot.rebounds) return false;
    robot.rebounds--;
    robot.direction *= -1;
    robot.timer = Math.max(1.55, robot.timer);
    robot.chain.rebounded = true;
    robot.reboundUntil = clock + 0.8;
    burst(robot, '#a6f5ff', 7);
    music.effect('rebound');
    return true;
  }

  function step(dt) {
    const previous = time;
    time += dt;
    greenhouse.step(dt);
    bosses.step(dt);
    ageScorePopups(dt);
    if (!carom.active() && previous < highPressureAt && time >= highPressureAt) {
      feature('¡MODO FRENESÍ!', '#ff6957', 4, 1.1);
      music.effect('frenzy');
    }
    if (levels[levelIndex].module && time >= moduleReturnsAt) {
      const collector = players.find(player => player.lives && !player.magnetReady && overlaps(player, moduleBay));
      if (collector) {
        collector.magnetReady = true;
        moduleReturnsAt = time + 12;
        announce(`J${collector.i + 1} · Módulo magnético recogido`, '#a6f5ff');
        burst(moduleBay, '#a6f5ff', 10);
        music.effect('generator');
      }
    }
    for (const bolt of bolts) {
      const previousX = bolt.x;
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      bolt.vy += bolt.gravity * dt;
      bolt.ttl -= dt;
      if (clampWallSide(bolt, previousX)) bolt.ttl = 0;
    }
    const ceiling = levels[levelIndex].ascent ? ascent.top() - 120 : 55;
    bolts = bolts.filter(bolt => bolt.ttl > 0 && bolt.x + bolt.w > 0 && bolt.x < mapWidth &&
      bolt.y + bolt.h > ceiling && bolt.y < mapHeight);
    stepCells(dt);
  }

  function ageScorePopups(dt) {
    for (const label of hitLabels) label.ttl -= dt;
    hitLabels = hitLabels.filter(label => label.ttl > 0);
  }

  function stepCells(dt) {
    for (const cell of cells) {
      move(cell, dt);
      cell.ttl -= dt;
      if (cell.ttl <= 0) continue;
      if (cell.value && cell.grounded && !cell.bounced) {
        cell.bounced = true;
        cell.vy = -185;
        burst(cell, prizes.colors[cell.colorIndex], 6, true);
      }
      if (cell.pickupDelay > 0) {
        cell.pickupDelay -= dt;
        continue;
      }
      const collector = players.find(player => player.lives && overlaps(player, cell));
      if (!collector) continue;
      if (cell.value) {
        awardPoints(collector.i, cell.value);
        if (cell.bonusPrize) bonus.points += cell.value;
        scorePopup(cell, cell.value, collector.i, 2, false, true);
        burst(cell, prizes.colors[cell.colorIndex], cell.bonusPrize ? 23 : 13, true);
        music.effect('bonusPickup', cell.colorIndex + 1);
      } else if (cell.rescue) {
        rescue.carrier = collector;
        announce('Celda de rescate recogida · Llévala a la baliza', '#a6f5ff');
      } else {
        charge(collector, 34);
        awardPoints(collector.i, 125);
        scorePopup(cell, 125, collector.i, 0, false, true);
      }
      cell.ttl = 0;
      if (!cell.value) {
        burst(cell, '#ffdf79', 8);
        music.effect('generator');
      }
    }
    cells = cells.filter(cell => cell.ttl > 0);
    tryRescue();
  }

  function intercept(shot) {
    const bolt = bolts.find(item => item.ttl > 0 && overlaps(item, shot));
    if (!bolt) return false;
    bolt.ttl = 0;
    burst(bolt, bolt.color, 5);
    charge(players[shot.owner], 5);
    // Los proyectiles reaparecen sin límite. La defensa sigue cargando energía.
    if (paidBlocks < 20) {
      paidBlocks++;
      awardPoints(shot.owner, 25);
    }
    music.effect('hit');
    return true;
  }

  function hitPlayer(player) {
    const bolt = bolts.find(item => item.ttl > 0 && overlaps(player, item));
    if (!bolt) return greenhouse.hitPlayer(player) || bosses.hitPlayer(player);
    bolt.ttl = 0;
    return true;
  }

  function drawWarnings() {
    for (const robot of robots) {
      const x = robot.x + robot.w / 2;
      if (robot.mode === 'trapped') {
        const fill = Math.max(0, Math.min(1, robot.timer / captureDuration));
        rect('#19263d', x - 16, robot.y - 10, 32, 5);
        rect(fill < 0.28 ? '#ff9d6c' : '#a6f5ff', x - 15, robot.y - 9, 30 * fill, 3);
      }
      if (robot.mode !== 'walking' || robot.arrivesAt !== undefined) continue;
      if (isBossKind(robot.kind)) {
        bosses.drawTarget(robot);
        continue;
      }
      const elite = guardians[robot.kind];
      if (time>=highPressureAt && !carom.active() &&
          (['worker','turret','piston','hopper'].includes(robot.kind) || greenhouse.isCreature(robot.kind))) {
        pixelIcon([72,36,18,9,18,36,72],robot.x+robot.w+2,robot.y,'#ffae55');
      }
      if (elite) combatLabel(elite.name, x, robot.y - 28, hitColors[robot.kind]);
      if (elite || robot.coating > 0) {
        const barY = robot.y - (elite ? 24 : 9);
        const span = elite ? 50 : 20;
        rect('#172137', x-span/2, barY, span, 5);
        rect(robot.coatTimer<0.55?'#ffb167':'#a6f5ff',x-span/2,barY,span*robot.coating/robot.capacity,5);
        if (elite && robot.recovery>0 && !robot.ramLeft) pixelIcon([28,34,65,65,65,34,28],robot.x-18,robot.y,'#95ffdc');
      }
      if (robot.kind === 'piston' && robot.windup > 0) {
        ctx.save();
        ctx.translate(x, robot.y+20);
        ctx.scale(robot.direction,1);
        if (robot.ram) {
          for (const dx of [30,43,56]) {
            rect('#ffb75d',dx,-5,4,11);
            rect('#ffed90',dx+4,-2,4,5);
          }
        } else if (robot.windup > 0.2) {
          rect('#292446',22,-22,11,43);
          rect(robot.blockUntil>clock?'#fff':'#ffe89b',24,-20,7,39);
          rect('#718eb3',25,-14,5,26);
        }
        ctx.restore();
      }
      if (robot.cloud && robot.windup > 0) drawCloud(robot.cloud, true);
      if (robot.windup <= 0) continue;
      const y = robot.y - (elite ? 45 : 16);
      const color = hitColors[robot.kind];
      ctx.beginPath();
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x + 7, y);
      ctx.lineTo(x, y + 8);
      ctx.lineTo(x - 7, y);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      rect('#251731', x - 1, y - 4, 2, 5);
      rect('#251731', x - 1, y + 2, 2, 2);
      if (!elite && !['hopper', 'seed', 'snail'].includes(robot.kind)) {
        const length = robot.kind === 'shield' ? 116 : 70;
        const center = robot.y + robot.h * 0.45;
        ctx.beginPath();
        ctx.moveTo(x, center);
        ctx.lineTo(x + Math.cos(robot.aim) * length, center + Math.sin(robot.aim) * length);
        ctx.strokeStyle = `${color}a0`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  function drawCloud(zone, warning) {
    ctx.save();
    ctx.translate(zone.x,zone.y);
    if (warning) {
      rect('#371339b0',0,5,76,37);
      for (const side of [0,73]) rect('#ffe09e',side,6,3,34);
      pixelIcon([8,8,8,8,8,0,8],28,8,'#ffe09e',3);
    }
    rect(warning?'#ffe09e':'#ea8dff',0,39,76,3);
    for (let i=0;i<7;i++) {
      const y = warning ? 32 : 9 + (i*13 + (reduceMotion.matches ? 0 : Math.floor(clock*22)))%26;
      rect(warning?'#ffd288':'#efaaff',3+i*11,y,6,6);
    }
    if (!warning) rect('#bf48df59',0,0,76,39);
    ctx.restore();
  }

  function draw() {
    bosses.drawHazards();
    greenhouse.drawHazards();
    drawWarnings();
    if (levels[levelIndex].module && time >= moduleReturnsAt) {
      const { x, y, w, h } = moduleBay;
      rect('#173145', x, y, w, h);
      rect('#9df4ff', x, y, w, 2);
      rect('#9df4ff', x, y + h - 2, w, 2);
      rect('#9df4ff', x + 5, y + 5, 3, 9);
      rect('#9df4ff', x + 12, y + 5, 3, 9);
      rect('#9df4ff', x + 5, y + 12, 10, 3);
    }
    for (const robot of robots) {
      if (robot.magnetic || robot.curvedUntil > clock) {
        ctx.strokeStyle = '#9df4ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(robot.x + robot.w / 2, robot.y + robot.h / 2, 23, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (robot.mode === 'rolling' && robot.reboundUntil > clock) {
        ctx.strokeStyle = '#a6f5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(robot.x + robot.w / 2, robot.y + robot.h / 2, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const bolt of bolts) {
      if (bolt.ttl <= 0) continue;
      if (bolt.cloud) { drawCloud(bolt,false); continue; }
      const x = bolt.x + bolt.w / 2;
      const y = bolt.y + bolt.h / 2;
      const glow = ctx.createRadialGradient(x, y, 1, x, y, bolt.w);
      glow.addColorStop(0, '#fff1bb');
      glow.addColorStop(0.32, bolt.color);
      glow.addColorStop(1, `${bolt.color}00`);
      rect(glow, x - bolt.w, y - bolt.h, bolt.w * 2, bolt.h * 2);
    }
    for (const cell of cells) drawCell(cell);
    if (rescue) {
      const { beacon, carrier } = rescue;
      const x = beacon.x + beacon.w / 2;
      const y = beacon.y + beacon.h;
      rect('#214258', x - 14, y - 7, 28, 7);
      rect('#94f6ff', x - 10, y - 6, 20, 2);
      rect('#94f6ff', x - 2, y - 28, 4, 21);
      combatLabel('Baliza de rescate', x, y - 32, '#a6f5ff');
      if (carrier) combatLabel('◆', carrier.x + carrier.w / 2, carrier.y - 20, '#a6f5ff');
    }
    if (state==='playing') for (const label of hitLabels) drawScorePopup(label);
    for (const player of players) {
      if (!player.lives) continue;
      const x = player.x + player.w / 2;
      const y = player.y + player.h / 2;
      if (player.magnetReady) rect('#9df4ff', x - 3, player.y - 20, 6, 6);
      const nearby = nearbyBubble(player);
      if (nearby && state === 'playing') markLaunch(nearby, player);
      if (nearby && state === 'playing' && isLocalPlayer(player.i)) {
        const crowded = player.i && players[0].lives && gap(player, players[0]) < 105 && !lan.inRoom();
        combatLabel(launchHint(player.i), Math.max(65, Math.min(mapWidth - 65, x)),
          player.y - (crowded ? 45 : 28), playerColors[player.i]);
      }
      if (player.overdriveFlash > 0) {
        const progress = 1 - player.overdriveFlash / 0.52;
        const radius = reduceMotion.matches ? 135 : 28 + 127 * progress;
        ctx.save();
        ctx.globalAlpha = 0.82 * (1 - progress);
        ctx.strokeStyle = '#ffde80';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (player.pulse > 0 || player.overdrive) {
        const radius = player.pulse > 0 ? reduceMotion.matches ? 56 : 115 * (1 - player.pulse / 0.28) : 25;
        bubble(x, y, radius, player.overdrive ? '#ffda81' : playerColors[player.i]);
      }
    }
  }

  function drawScorePopup(label) {
    const age = 1.05 - label.ttl;
    const drift = reduceMotion.matches ? 0 : 68 * age - 15 * age * age;
    const punch = reduceMotion.matches || lightGraphics.checked ? 1 : 1 + 0.48 * Math.max(0, 1 - age / 0.22);
    const x = Math.max(52, Math.min(mapWidth - 52, label.x));
    const aboveNotice = players.some(p=>p.lives && (p.lifeFlash>0 || p.readyUntil>clock)
      && Math.abs(p.x-x)<130 && Math.abs(p.y-label.y)<90);
    const y = Math.max(ascent.top()+96, label.y - drift - (aboveNotice?86:0));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(punch, punch);
    ctx.globalAlpha = Math.min(1, label.ttl / 0.23);
    ctx.font = arcadeFont(label.size);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#171027';
    ctx.strokeText(label.text, 0, 0);
    const shine = ctx.createLinearGradient(0, -label.size, 0, 0);
    shine.addColorStop(0, '#fffdec');
    shine.addColorStop(0.55, label.color);
    ctx.fillStyle = shine;
    ctx.fillText(label.text, 0, 0);
    ctx.restore();
  }

  function drawCell(cell) {
    if (cell.value) {
      prizes.draw(cell);
      combatLabel(String(cell.value), cell.x + cell.w / 2, cell.y - 5, prizes.colors[cell.colorIndex]);
      return;
    }
    const x = cell.x + cell.w / 2;
    const y = cell.y + cell.h / 2;
    const organic = Boolean(levels[levelIndex].stage);
    const tint = cell.rescue ? '#82eaff' : organic ? '#ddff76' : '#ffd16f';
    const shadow = cell.rescue ? '#237ea3' : organic ? '#638923' : '#d27927';
    const bob = reduceMotion.matches ? 0 : Math.sin(clock * 6 + x * 0.07) * 2;
    ctx.save();
    ctx.translate(x, y - 2 + bob);
    ctx.globalAlpha = Math.min(1, 0.5 + cell.ttl * 0.4);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 21);
    glow.addColorStop(0, `${tint}c9`);
    glow.addColorStop(1, `${tint}00`);
    rect(glow, -21, -21, 42, 42);
    const fill = ctx.createLinearGradient(-6, -11, 5, 11);
    fill.addColorStop(0, '#fffbe4');
    fill.addColorStop(0.4, tint);
    fill.addColorStop(1, shadow);
    ctx.beginPath();
    if (organic && !cell.rescue) {
      ctx.moveTo(1, -12);
      ctx.bezierCurveTo(13, -8, 13, 9, 0, 11);
      ctx.bezierCurveTo(-13, 9, -12, -4, 1, -12);
    } else {
      ctx.moveTo(0, -12);
      ctx.lineTo(10, -5);
      ctx.lineTo(8, 7);
      ctx.lineTo(0, 11);
      ctx.lineTo(-8, 7);
      ctx.lineTo(-10, -5);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#203044';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.lineTo(3, -7);
    ctx.strokeStyle = '#fffbe4';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (cell.rescue) {
      rect('#ecffff', -1, -2, 2, 8);
      rect('#ecffff', -4, 1, 8, 2);
    }
    ctx.restore();
    if (cell.rescue) combatLabel('Celda de rescate', x, y - 19, '#a6f5ff');
  }

  function combatLabel(text, x, y, color, font = 'bold 12px system-ui') {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#142137';
    ctx.lineWidth = 3;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawHud(mobile = false) {
    for (const player of players) {
      if (!joinsRound(player.i)) continue;
      const margin = mobile ? 116 : 20;
      const x = player.i ? mapWidth - margin - 182 : margin;
      const energy = player.overdrive ? player.overdrive / overdriveDuration * 100 : player.energy;
      const ready = player.energy >= 100;
      const fill = Math.round(182 * energy / 100);
      const start = player.i ? x + 182 - fill : x;
      rect('#101329', x - 2, 55, 186, 12);
      rect('#414568', x, 57, 182, 8);
      rect(ready || player.overdrive ? '#ffd46d' : playerColors[player.i], start, 57, fill, 8);
      rect('#ffffff94', start, 57, fill, 2);
      for (let n = 1; n < 10; n++) rect('#101329', x + Math.round(n * 18.2), 57, 2, 8);
      ctx.fillStyle = ready ? '#ffdc8e' : '#b4cbdb';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = player.i ? 'right' : 'left';
      const activate = mobile || !isLocalPlayer(player.i) ? 'Sobrecarga lista' : overdriveHint(player.i);
      const label = player.overdrive ? `Sobrecarga · ${Math.ceil(player.overdrive)} s` : ready ? activate
        : Math.floor(player.energy)+'%';
      if (!ready && !player.overdrive) {
        pixelIcon([6,12,24,62,12,24,16],x+(player.i?122:46),70,playerColors[player.i]);
        pixelIcon([72,36,18,9,18,36,72],x+(player.i?44:124),70,player.dashCooldown>0?'#8790ad':'#98ffe7');
        if(player.dashCooldown>0) rect('#ffce78',x+(player.i?44:124),86,14*player.dashCooldown/1.2,2);
      }
      const anchor = player.i ? mapWidth - margin : margin;
      ctx.strokeStyle = '#0e1026';
      ctx.lineWidth = 4;
      ctx.strokeText(label, anchor, 81, 215);
      ctx.fillText(label, anchor, 81, 215);
    }
    const victoryAge = 7 - (bonus?.left ?? 0);
    if (state !== 'playing' || presentation.active()) return;
    if (levels[levelIndex].boss && victoryAge < 1.85) presentation.drawVictory(victoryAge);
    else if (headline?.until > clock) presentation.drawVictory(clock-headline.start,headline);
  }

  function comboLabel() {
    if (bonus) return bonus.left > 0 ? ` · Premios ${Math.ceil(bonus.left)} s · +${bonus.points}` : '';
    const chain = combo?.until > clock && combo.hits >= 2 ? '  ×'+combo.hits : '';
    const pressure = time < highPressureAt ? `Frenesí en ${Math.ceil(highPressureAt - time)} s` : 'Frenesí';
    return pressure+chain;
  }

  function view() {
    return { time, headline, bolts, cells, combo, roomChain, challengeComplete, relayDone, moduleReturnsAt, hitLabels, bonus,
      rescue: rescue && { beacon: rescue.beacon, carrier: rescue.carrier?.i } };
  }

  function show(view) {
    ({ time, headline, bolts, cells, combo, roomChain, challengeComplete, relayDone, moduleReturnsAt, hitLabels, bonus } = view);
    rescue = view.rescue && { beacon: view.rescue.beacon, carrier: players[view.rescue.carrier] };
    for (const cell of cells) if (cell.rescue) cell.ttl = Infinity;
  }

  return { mapWidth, mapHeight, ground, levels, highPressureAt, captureDuration, reset, stopThreats, moveRescueTo, configure, walk, startDash, overload, pulse,
    bonusInfo: () => bonus,
    view, show, feature, currentFeature: () => headline?.until > clock ? headline : null,
    guardian: kind => guardians[kind], hitGuardian, dropReward,
    hitByShot, addHit, reflect, step, intercept, hitPlayer, draw, drawHud, comboLabel,
    nearbyBubble, launchNearby, bounce, curveOnBelt, checkChallenge, objective, challengeStatus, roomMetrics, startRescue,
    scorePopup, beginBonus, stepBonus, bonusSummary,
    bonusActive: () => bonus?.left > 0 };
})();
