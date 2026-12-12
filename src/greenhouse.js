'use strict';

const greenhouse = (() => {
  const creatures = new Set(['seed', 'snapper', 'snail', 'fungus']);
  const palette = {
    sky: '#142b27', edge: '#7da891', floor: '#385a46', trim: '#b3efb3', suit: '#247c83',
  };
  const iris = '#8df7dc';
  const spore = '#e2adff';
  let hazards = [];


  function makeHazard(shape, x, y, w, h, ttl) {
    hazards.push({ shape, x, y, w, h, ttl });
  }

  function fireAttack(actor) {
    const { kind } = actor;
    if (kind === 'seed') {
      actor.vy = actor.leapHigh ? -603 : -520;
      actor.recovery = 0.86;
      actor.attack = 2.1;
      music.effect('jump');
    } else if (kind === 'snapper') {
      actor.recovery = 1.05;
      actor.attack = 2.3;
      const x = actor.direction > 0 ? actor.x + actor.w : actor.x - 36;
      makeHazard('bite', x, actor.y + 6, 36, 20, 0.23);
      music.effect('hit');
    } else if (kind === 'snail') {
      actor.recovery = 1.4;
      actor.attack = 3;
    } else if (kind === 'fungus') {
      actor.recovery = 0.7;
      actor.attack = 3.45;
      const center = actor.x + actor.w / 2 + actor.direction * 61;
      makeHazard('spores', center - 49, actor.y + actor.h - 53, 98, 54, 2.6);
      music.effect('charge');
    }
  }

  function plan(actor, target, patrol, mark) {
    const dx = target?.dx ?? Infinity;
    const dy = target?.dy ?? Infinity;
    const near = Math.abs(dy) < 55;
    const ready = actor.attack <= 0 && actor.grounded;
    if (actor.kind === 'seed') {
      if (ready && Math.abs(dx) < 248 && Math.abs(dy) < 165) {
        actor.leapHigh = dy < -40;
        mark(actor, dx, dy, 0.34);
      } else actor.vx = actor.recovery ? actor.direction * 222 : patrol(actor, target, 84);
    } else if (actor.kind === 'snapper') {
      if (ready && near && Math.abs(dx) < 115) mark(actor, dx, 0, 0.48);
      else actor.vx = actor.recovery > 0.7 ? actor.direction * 165 : patrol(actor, target, 50);
    } else if (actor.kind === 'snail') {
      if (ready && near && Math.abs(dx) < 130) mark(actor, dx, 0, 0.4);
      else if (!actor.recovery) actor.vx = patrol(actor, target, 39);
    } else if (actor.kind === 'fungus') {
      if (ready && near && Math.abs(dx) < 176) mark(actor, dx, 0, 0.68);
      else if (!actor.recovery) actor.vx = patrol(actor, target, 32);
    }
  }

  function blocksShot(actor, shot) {
    if (actor.stunned || Math.sign(shot.vx) === actor.direction) return false;
    return (actor.kind === 'snapper' && actor.windup <= 0 && actor.recovery <= 0) ||
      (actor.kind === 'snail' && actor.recovery > 0 && !shot.heavy);
  }

  function applyCurrent(actor) {
    if (actor.mode !== 'rolling') return;
    const current = activeCurrents().find(p => overlaps(actor, p));
    if (!current) {
      actor.lastCurrent = null;
      return;
    }
    if (current === actor.lastCurrent) return;
    actor.lastCurrent = current;
    if (actor.vy < -440) return;
    actor.vy = -640;
    actor.timer = Math.max(actor.timer, 1.35);
    actor.chain.irrigated = true;
    actor.curvedUntil = clock + 0.65;
    burst(actor, iris, 9);
    music.effect('redirect');
  }

  function activeCurrents() {
    const room = levels[levelIndex];
    if (room.area === 'roots' && !robots.some(actor =>
      actor.kind === 'root' && actor.mode === 'walking' && actor.hp <= actor.maxHp / 2)) return [];
    return room.currents ?? [];
  }

  function step(dt) {
    for (const hazard of hazards) {
      hazard.ttl -= dt;
    }
    hazards = hazards.filter(hazard => hazard.ttl > 0);
  }

  function hitPlayer(player) {
    return hazards.some(hazard => overlaps(hazard, player));
  }

  function drawCurrents() {
    for (const { x, y, w, h } of activeCurrents()) {
      const glow = ctx.createLinearGradient(x, 0, x + w, 0);
      glow.addColorStop(0, '#6affd200');
      glow.addColorStop(0.5, '#8df7dc2b');
      glow.addColorStop(1, '#6affd200');
      rect(glow, x, y, w, h);
      rect('#63d8b387', x + 7, y + h - 5, w - 14, 5);
      const cutoff = reduceMotion.matches ? 0 : clock * 44;
      for (let i = 0; i < 5; i++) {
        const px = x + w / 2 + (i % 2 ? -11 : 11);
        const py = y + h - 12 - ((i * 38 + cutoff) % (h - 20));
        ctx.beginPath();
        ctx.moveTo(px - 6, py + 4);
        ctx.lineTo(px, py - 4);
        ctx.lineTo(px + 6, py + 4);
        ctx.strokeStyle = '#b2ffe0ac';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  function drawHazards() {
    for (const { shape, x, y, w, h, ttl } of hazards) {
      if (shape === 'spores') {
        const glow = ctx.createRadialGradient(x + w / 2, y + h * 0.6, 4, x + w / 2, y + h * 0.6, w / 2);
        glow.addColorStop(0, '#e2adff98');
        glow.addColorStop(1, '#b264d800');
        ctx.save();
        ctx.globalAlpha = Math.min(1, ttl * 3);
        rect(glow, x, y, w, h);
        for (let i = 0; i < 7; i++) {
          const shift = reduceMotion.matches ? 0 : Math.sin(clock * 3 + i) * 4;
          rect(spore, x + 15 + i * 11, y + 12 + i * 7 % 32 + shift, 3, 3);
        }
        ctx.restore();
        continue;
      }
      rect('#ffd29c84', x, y + 4, w, h - 8);
    }
  }

  return {
    palette, isCreature: kind => creatures.has(kind), blocksShot, fireAttack, plan,
    applyCurrent, hitPlayer, step, drawCurrents, drawHazards,
    view: () => hazards,
    show(view) { hazards = view; },
    reset() { hazards = []; },
  };
})();
