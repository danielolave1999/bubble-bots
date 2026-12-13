'use strict';

const bosses = (() => {
  const designs = {
    boss: { width: 336, height: 292, hp: 6, color: '#ff9fdb', name: 'Capataz' },
    root: { width: 388, height: 346, hp: 6, color: '#d3ff8f', name: 'Raíz Madre' },
  };
  let hazards = [];
  const defeatDuration = 1.85;
  const vulnerableDuration = 3.45;

  function high(boss) {
    return boss.hp <= boss.maxHp / 2;
  }

  function configure(boss) {
    Object.assign(boss, { attack: 1.8, recovery: 0, windup: 0, restock: 2, side: -1 });
    return boss;
  }

  function core(boss) {
    const lanes = levels[levelIndex].boss;
    if (boss.kind === 'boss') {
      const center = boss.side < 0 ? boss.x + 8 : boss.x + boss.w - 8;
      const deck = high(boss) ? lanes.upper : lanes.lower;
      return { x: center - 40, y: deck - 54, w: 80, h: 62 };
    }
    const y = high(boss) ? lanes.upper : lanes.lower - 14;
    return { x: boss.x + boss.w / 2 - 64, y: y - 45, w: 128, h: 90 };
  }

  function collision(boss, roller) {
    if (overlaps(core(boss), roller)) return boss.recovery > 0 ? 'core' : 'armor';
    if (boss.kind === 'boss' && overlaps(boss, roller)) return 'armor';
    // The broad roots are scenery and attack lanes. Only the trunk can stop a bubble.
    const trunk = { x: boss.x + boss.w / 2 - 42, y: boss.y + 28, w: 84, h: boss.h - 28 };
    return boss.kind === 'root' && overlaps(trunk, roller) ? 'armor' : null;
  }

  function floorBelow(x, feet) {
    return platforms.reduce((floor, deck) => {
      const y = surface(deck, x);
      return x >= deck.x && x <= deck.x + deck.w && y >= feet - 2 ? Math.min(floor, y) : floor;
    }, campaign.ground);
  }

  function strike(type, x, floor, w, h, warning, hold, vx = 0) {
    hazards.push({ type, x, y: floor - h, w, h, warning, left: warning + hold, vx, reach: vx * hold });
  }

  function telegraph(boss) {
    const advanced = high(boss);
    const lanes = levels[levelIndex].boss;
    boss.windup = advanced ? 1.12 : 1.32;
    music.effect('bossWindup');
    if (boss.kind === 'boss') {
      const left = boss.side < 0;
      strike('electric', left ? 380 : 824, advanced ? lanes.upper : lanes.lower, 76, 46,
        boss.windup, advanced ? 1.74 : 2.16, boss.side * 150);
      if (advanced) {
        strike('electric', left ? 824 : 380, lanes.lower, 76, 46, boss.windup + 0.54, 2.16, -boss.side * 150);
      }
    } else {
      for (const player of players) {
        if (!player.lives) continue;
        const x = Math.max(40, Math.min(campaign.mapWidth - 40, player.x + player.w / 2));
        const feet = player.y + player.h;
        strike('roots', x - 49, floorBelow(x, feet), 98, 86, boss.windup, 0.58);
        if (advanced) {
          const flank = Math.max(35, Math.min(campaign.mapWidth - 35, x + player.face * 114));
          strike('roots', flank - 36, floorBelow(flank, feet), 72, 72, boss.windup + 0.29, 0.45);
        }
      }
      if (advanced) {
        const center = boss.x + boss.w / 2;
        for (const side of [-1, 1]) {
          strike('spore', center + side * 88 - 35, lanes.lower, 70, 52, boss.windup + 0.67, 2.65, side * 123);
        }
      }
    }
  }

  function fromCeiling(actor) {
    actor.arrivesAt = actor.y + actor.h;
    actor.y = -actor.h - 12;
    actor.grounded = false;
    return actor;
  }

  function supply(boss) {
    if (boss.restock > 0) return;
    boss.restock = 2.25;
    const lane = levels[levelIndex].boss;
    const deck = boss.kind === 'boss' && high(boss) ? lane.upper : lane.lower;
    const sides = boss.kind === 'boss' ? [boss.side] : [-1, 1];
    for (const side of sides) {
      const left = side < 0;
      const center = boss.x + boss.w / 2;
      const ready = robots.some(actor => !designs[actor.kind] && actor.mode !== 'gone' &&
        actor.mode !== 'rolling' && Math.abs((actor.arrivesAt ?? actor.y + actor.h) - deck) < 21 &&
        (left ? actor.x < center : actor.x > center));
      if (ready) continue;
      const x = boss.kind === 'boss' ? (left ? 302 : 914) : (left ? 337 : 906);
      const reinforcement = fromCeiling(makeRobot(x, deck, left ? 1 : -1, boss.kind === 'boss' ? 'worker' : 'seed'));
      // Mantener munición ilimitada, con cuatro refuerzos premiados por fase.
      boss.supplied = (boss.supplied ?? 0) + 1;
      reinforcement.ammoOnly = boss.supplied > 4;
      robots.push(reinforcement);
    }
  }

  function update(boss, dt) {
    if (boss.mode === 'defeating') {
      boss.defeatLeft -= dt;
      if (boss.defeatLeft <= 0) {
        burst(boss, designs[boss.kind].color, 42, true);
        shake = 0.36;
        boss.mode = 'gone';
      } else if (boss.defeatLeft < boss.breakAt) {
        const spread = { x: boss.x + Math.random() * boss.w, y: boss.y + Math.random() * boss.h, w: 0, h: 0 };
        burst(spread, boss.kind === 'boss' ? '#ffab59' : '#cfff77', 16, true);
        boss.breakAt -= 0.27;
        music.effect('bossBreak');
      }
      return;
    }
    boss.restock -= dt;
    supply(boss);
    if (boss.windup > 0) {
      boss.windup -= dt;
      if (boss.windup <= 0) {
        boss.recovery = vulnerableDuration;
        music.effect('bossLaunch');
      }
      return;
    }
    if (boss.recovery > 0) {
      boss.recovery = Math.max(0, boss.recovery - dt);
      return;
    }
    boss.attack -= dt;
    if (boss.attack <= 0) telegraph(boss);
  }

  function defeat(boss) {
    boss.mode = 'defeating';
    boss.defeatLeft = defeatDuration;
    boss.breakAt = defeatDuration - 0.12;
    boss.windup = boss.recovery = 0;
    for (const actor of robots) {
      if (actor !== boss) actor.mode = 'gone';
    }
    combat.stopThreats();
    music.setTrack('silence');
    music.effect('bossDown');
  }

  function damage(boss) {
    boss.hitUntil = clock + 0.28;
    boss.recovery = boss.windup = 0;
    boss.attack = 1.12;
    if (boss.kind === 'boss') boss.side *= -1;
    // A successful hit ends this attack, including any delayed strikes.
    hazards = [];
    if (boss.hp !== boss.maxHp / 2) return;
    boss.supplied = 0;
    boss.phasePulseUntil = clock + 0.85;
    boss.restock = 0;
    const text = boss.kind === 'boss' ? '¡Válvulas superiores! Sube a la galería alta'
      : '¡El bulbo subió! Lanza hacia la corriente desde un balcón';
    feedback = { text, color: designs[boss.kind].color, until: clock + 2.2 };
    burst(boss, designs[boss.kind].color, 25, true);
    music.setTrack(boss.kind === 'boss' ? 'bossRush' : 'rootRush');
    music.effect('bossPhase');
  }

  function step(dt) {
    for (const hazard of hazards) {
      hazard.warning -= dt;
      hazard.left -= dt;
      hazard.x += hazard.vx * Math.max(0, Math.min(dt, -hazard.warning));
    }
    hazards = hazards.filter(hazard => hazard.left > 0);
  }

  function hitPlayer(player) {
    return hazards.some(hazard => {
      if (hazard.warning > 0 || !overlaps(hazard, player)) return false;
      if (!hazard.vx) return true;
      const { x, y, w, h } = hazard;
      const nx = (Math.max(player.x, Math.min(player.x + player.w, x + w / 2)) - x - w / 2) / (w / 2);
      const ny = (Math.max(player.y, Math.min(player.y + player.h, y + h / 2)) - y - h / 2) / (h / 2);
      return nx * nx + ny * ny <= 1;
    });
  }

  function drawHazards() {
    for (const { type, x, y, w, h, warning, vx, reach } of hazards) {
      const electric = type === 'electric';
      const accent = electric ? '#ff9bdb' : type === 'spore' ? '#ffee82' : '#ffbd80';
      if (warning > 0) {
        const left = x + Math.min(0, reach);
        const length = w + Math.abs(reach);
        rect(`${accent}46`, left, y + h - 10, length, 10);
        rect(accent, left, y + h - 3, length, 3);
        for (let tick = left + 6; tick < left + length - 5; tick += 22) {
          rect(accent, tick, y + h - 14, 4, 4);
        }
        continue;
      }
      if (vx) {
        drawPulse(x, y, w, h, Math.sign(vx), accent, electric);
        continue;
      }
      ctx.save();
      ctx.fillStyle = '#864535d7';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      const teeth = 4;
      for (let i = 0; i < teeth; i++) {
        const tip = x + ((i + 0.5) * w) / teeth;
        ctx.lineTo(tip - 7, y + h * 0.55);
        ctx.lineTo(tip + 2, y + (i % 3) * 4);
        ctx.lineTo(tip + 8, y + h);
      }
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPulse(x, y, w, h, direction, accent, electric) {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(direction, 1);
    ctx.fillStyle = electric ? '#c339a9' : '#e59325';
    ctx.strokeStyle = '#241234';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-w * 0.82, 0);
    ctx.lineTo(-w * 0.46, -h * 0.23);
    ctx.lineTo(-w * 0.18, -h * 0.47);
    ctx.lineTo(w * 0.26, -h * 0.47);
    ctx.lineTo(w * 0.48, -h * 0.20);
    ctx.lineTo(w * 0.48, h * 0.2);
    ctx.lineTo(w * 0.26, h * 0.47);
    ctx.lineTo(-w * 0.24, h * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    rect(accent, -w * 0.27, -h * 0.29, w * 0.53, h * 0.57);
    rect('#fff8b5', -w * 0.02, -h * 0.18, w * 0.37, h * 0.34);
    rect(accent, -w * 0.93, -3, w * 0.22, 6);
    ctx.restore();
  }

  function drawTarget(boss) {
    const target = core(boss);
    const x = target.x + target.w / 2;
    const y = target.y + target.h / 2;
    const open = boss.recovery > 0;
    const plant = boss.kind === 'root';
    const radius = (plant ? 39 : 32) * (reduceMotion.matches || !open ? 1 : 1 + Math.sin(clock * 11) * 0.065);
    const accent = open ? designs[boss.kind].color : '#ffb36b';
    ctx.save();
    const halo = ctx.createRadialGradient(x, y, 6, x, y, radius * 2);
    halo.addColorStop(0, open ? `${accent}d9` : '#231d37c4');
    halo.addColorStop(1, `${accent}00`);
    rect(halo, x - radius * 2, y - radius * 2, radius * 4, radius * 4);
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.68, 0, 0, Math.PI * 2);
    ctx.fillStyle = open ? '#26394c' : '#30243f';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = open ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    if (plant) {
      ctx.moveTo(x, y - 16);
      ctx.quadraticCurveTo(x + 28, y - 3, x + 9, y + 13);
      ctx.quadraticCurveTo(x - 12, y + 21, x - 15, y + 2);
      ctx.quadraticCurveTo(x - 16, y - 6, x, y - 16);
    } else {
      ctx.rect(x - 16, y - 9, 32, 18);
    }
    ctx.fill();
    if (open) {
      rect('#161425', x - 24, y + 14, 48, 6);
      rect('#fffde8', x - 23, y + 15, 46 * boss.recovery / vulnerableDuration, 4);
      rect('#fffde8', x - 12, y - 5, 24, 3);
      rect('#fffde8', x - 4, y - 11, 3, 14);
    }
    ctx.font = '800 14px system-ui';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#161425';
    const label = open ? '¡LANZA!' : plant ? 'BULBO CERRADO' : 'VÁLVULA CERRADA';
    ctx.strokeText(label, x, y - radius * 0.79 - 6);
    ctx.fillStyle = accent;
    ctx.fillText(label, x, y - radius * 0.79 - 6);
    ctx.restore();
  }

  return { designs, defeatDuration, configure, fromCeiling, update, damage, defeat, core, collision, step,
    hitPlayer, drawHazards, drawTarget,
    view: () => hazards,
    show(view) { hazards = view; },
    reset() { hazards = []; } };
})();
