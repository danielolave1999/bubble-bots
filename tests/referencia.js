// Se ejecuta en una copia temporal del HTML con los scripts originales.
window.addEventListener('load', async () => {
  const report = document.createElement('pre');
  report.id = 'resultado';
  document.body.append(report);
  const log = line => report.textContent += line + '\n';
  const check = (ok, message) => { if (!ok) throw Error(message); };
  const key = (code, down) => window.dispatchEvent(new KeyboardEvent(
    down ? 'keydown' : 'keyup', { code, cancelable: true }));
  const tick = () => {
    clock += 1 / 60;
    update(1 / 60);
    pressed.clear();
  };
  try {
    if (sessionStorage.getItem('reload-records')) {
      check(document.querySelector('#music').getAttribute('aria-pressed') === 'false' &&
        document.querySelector('#effects').getAttribute('aria-pressed') === 'true', 'Audio al recargar');
      check(readLocal(recordKey(), 0) === 310 && readLocal('bubble-bots-record', 0) === 990,
        'Persistencia de récords');
      report.textContent = sessionStorage.getItem('reload-records') + 'P04 · recarga OK';
      return;
    }
    check(levels.length === 12, 'Se esperaban 12 salas');
    const font = await document.fonts.load('700 18px "Pixelify Sans"', '¿Dónde está Manchita? ¡Sí! Ñ');
    check(font.length === 1 && font[0].status === 'loaded', 'Fuente arcade local');
    for (const choice of crew) {
      choice.click();
      check(playMode.value === choice.dataset.mode && choice.getAttribute('aria-pressed') === 'true'
        && crew.filter(el => el.getAttribute('aria-pressed') === 'true').length === 1, 'Equipo seleccionado');
    }
    log('A02–A04 · Fuente local y elección de equipo');
    for (const mode of ['solo-1', 'solo-2', 'coop']) {
      playMode.value = mode;
      preparePractice();
      button.click();
      const snapshot = () => JSON.stringify({clock, score, players, robots, shots,
        metrics: combat.roomMetrics(), storage: localStorage});
      const before = snapshot();
      const duration = presentation.view().duration;
      simulateFrame(0.1);
      check(presentation.view().elapsed > 0 && snapshot() === before, 'Reloj durante la historia');
      toggle();
      skipCurrentScene();
      check(state === 'paused' && presentation.active(), 'Omisión en pausa');
      toggle();
      if (mode === 'solo-1') {
        key('Enter', true);
        key('Enter', false);
      } else if (mode === 'solo-2') skipScene.click();
      else presentation.step(duration);
      check(!presentation.active() && snapshot() === before, 'Salida de la historia ' + mode);
      let calls = 0;
      presentation.start('room', 1.6, {boss:true}, () => calls++);
      skipCurrentScene();
      skipCurrentScene();
      check(calls === 1 && snapshot() === before, 'Transición única');
      preparePractice();
    }
    log('C03 · Omitir, reproducir y pausar sin tiempo de combate ni doble cierre');
    openGuide();
    for (const tab of menuSections) {
      tab.click();
      check(!document.getElementById(tab.getAttribute('aria-controls')).hidden, 'Sección ' + tab.textContent);
    }
    document.querySelector('[aria-controls="menu-manual"]').click();
    document.querySelector('#album').open = true;
    const albumState = () => JSON.stringify([state, clock, players, robots, score, localStorage]);
    const beforeAlbum = albumState();
    for (const item of albumButtons) {
      item.click();
      check(replaying && !guide.open && presentation.active(), 'Inicio de capítulo');
      const duration = presentation.view().duration;
      for (let step = 0; step < duration; step++) {
        draw();
        if (step + 1 < duration) presentation.step(1);
      }
      if (item.dataset.panel === '1') skipCurrentScene();
      else presentation.step(duration);
      check(!replaying && guide.open && albumState() === beforeAlbum, 'El álbum alteró la partida');
    }
    document.querySelector('#album').open = false;
    guide.close();
    log('A10 · Menú y tres capítulos con estado intacto');
    playMode.value = 'solo-1';
    practice.checked = true;
    for (let i = 0; i < levels.length; i++) {
      practiceLevel.value = String(i);
      reset();
      readyMessage();
      draw();
      check(roundPanel.contains(button) && !roundPanel.hidden, 'Portada ' + i);
      setState('playing', '', 'Pausar');
      check(headerActions.contains(button) && roundPanel.hidden, 'Tablero ' + i);
      check(levelIndex === i && robots.length, 'Carga de sala ' + i);
      for (let frame = 0; frame < 3600; frame++) tick();
      check(Number.isFinite(players[0].y), 'Posición inválida en ' + levels[i].id);
      draw();
    }
    log('Simulación en navegador · 12 salas, 60 s cada una, J1 quieto, dibujo final');
    practiceLevel.value = '0';
    for (const hz of [30, 60, 120, 144]) {
      reset();
      const p = players[0], start = p.y;
      p.shield = 2; // Aislar el salto de los golpes del patrullero del piso superior.
      setState('playing', '', 'Pausar');
      accumulator = 0;
      let peak = 0;
      pressed.add('KeyW');
      for (let n = 0; n < hz; n++) {
        simulateFrame(1 / hz);
        pressed.clear();
        peak = Math.max(peak, start - p.y);
        if (peak && p.grounded) break;
      }
      check(Math.abs(peak - 129) <= 1 && p.grounded, 'Salto a ' + hz + ' ' + [peak,p.y,p.grounded, state, levelIndex]);
      log(hz + ' Hz · ' + peak.toFixed(2) + ' px');
      for (const room of [1, 4]) {
        loadLevel(room, [Infinity, 0]);
        accumulator = 0;
        const startTime = clock;
        pressed.add('KeyE');
        for (let i = 0; i < hz; i++) {
          simulateFrame(1 / hz);
          pressed.clear();
        }
        check(Math.abs(clock - startTime - 1) < 1e-6 &&
          Math.abs(players[0].dashCooldown - 0.21667) < 0.001, 'Impulso a ' + hz);
      }
    }
    function fallingPlayer(distance) {
      reset();
      const p = players[0];
      p.grounded = false;
      p.y -= distance;
      p.vy = 200;
      pressed.add('KeyW');
      updatePlayer(p, physicsStep);
      pressed.clear();
      return p;
    }
    const early = fallingPlayer(8);
    for (let i = 0; i < 5; i++) updatePlayer(early, physicsStep);
    check(early.vy < 0 && !early.jumpBuffer, 'Salto anticipado');
    const expired = fallingPlayer(55);
    for (let i = 0; i < 16; i++) updatePlayer(expired, physicsStep);
    check(expired.grounded && !expired.vy, 'Salto vencido');
    const bounce = fallingPlayer(45);
    const target = makeRobot(bounce.x, 610, 1);
    target.mode = 'trapped';
    robots = [target];
    for (let i = 0; i < 4; i++) updatePlayer(bounce, physicsStep);
    check(bounce.vy < -590 && !bounce.jumpBuffer, 'Rebote independiente');
    log('P06 · anticipación, caducidad y rebote');
    for (const delay of [2, 6]) {
      reset();
      const p = players[0];
      Object.assign(p, { x: 363, y: 515 - p.h, platform: platforms[1] });
      keys.add('KeyD');
      updatePlayer(p, physicsStep);
      keys.clear();
      check(!p.grounded && p.edgeTime > 0, 'Salida del borde');
      for (let n = 1; n < delay; n++) updatePlayer(p, physicsStep);
      pressed.add('KeyW');
      updatePlayer(p, physicsStep);
      check((p.vy < 0) === (delay === 2), 'Margen de borde');
      const vy = p.vy;
      updatePlayer(p, physicsStep);
      check(p.vy > vy, 'Segundo salto involuntario');
      pressed.clear();
    }
    log('P07 · borde, caducidad y bloqueo de doble salto');
    loadLevel(1, [3, 0]);
    const wall = platforms.find(p => p.solid);
    for (const dir of [-1, 1]) {
      const edge = dir > 0 ? wall.x - 12 : wall.x + wall.w;
      const shot = body(edge + dir * 6, 600, 12, 12);
      check(clampWallSide(shot, edge - dir * 2) && shot.x === edge, 'Cruce de muro');
      const ramp = platforms.find(p => p.rise);
      const actor = body(400, surface(ramp, 414), 28, 36);
      actor.vx = dir * 272;
      move(actor, physicsStep);
      check(actor.platform === ramp, 'Pendiente en Cintas');
    }
    const below = body(162, 463, 28, 36);
    loadLevel(5, [3, 0]);
    below.y = 430;
    below.vy = -590;
    move(below, physicsStep);
    check(below.y === 428 && below.vy === 0, 'Techo del Capataz');
    loadLevel(3, [3, 0]);
    const lift = platforms.find(p => p.travelY);
    const rider = body(lift.x + 40, lift.y, 28, 36);
    rider.platform = lift;
    for (const shift of [-1, 1]) {
      lift.shiftY = shift;
      lift.y += shift;
      move(rider, physicsStep);
      check(rider.platform === lift && rider.y + rider.h === lift.y, 'Elevador');
    }
    log('P08 · muro, pendiente, techo y elevador');
    // P10 · Comparar dos pasos suspendidos con un impacto sin pausa global.
    playMode.value = 'coop';
    for (const room of [0, 5]) {
      const samples = [];
      for (const freeze of [0, 2]) {
        loadLevel(room, [3, 3]);
        const roller = makeRobot(100, 610, 1);
        startRoll(roller, players[0], 1);
        roller.chain.hits = 2;
        impact(roller, robots[0]);
        keys.add('ArrowRight');
        for (let n = freeze; n < 6; n++) tick();
        keys.clear();
        samples.push([players[1].x, combat.roomMetrics().time]);
      }
      log('P10 · sala ' + (room + 1) + ' diferencia J2 ' +
        (samples[0][0] - samples[1][0]).toFixed(2) + ' px, reloj ' +
        (samples[0][1] - samples[1][1]).toFixed(3) + ' s');
    }
    loadLevel(0, [3, 0]);
    { // P28
      const mode = playMode.value;
      practice.checked = false;
      playMode.value = 'coop';
      lifeLimit = 3;
      loadLevel(0,[3,3]);
      score = 9999;
      awardPoints(1,1);
      check(players[1].lives === 4, '1-UP empate');
      awardPoints(1,20001);
      check(players[0].lives === 4 && players[1].lives === 5, 'Umbrales múltiples');
      draw();
      const frame = JSON.parse(JSON.stringify(networkFrame(), (k,v) => k === 'platform' ? undefined : v));
      applyNetworkFrame(frame);
      applyNetworkFrame(frame);
      check(players[1].lives === 5, 'Estado duplicado');
      for (let i = 0; i < 30; i++) {
        combat.view().bolts.push({ x:0,y:0,w:10,h:10,ttl:1,color:'#fff' });
        combat.intercept({ x:0,y:0,w:10,h:10,owner:0 });
      }
      check(score === 30501, 'Intercepciones repetibles');
      practice.checked = true;
      awardPoints(0,10000);
      check(players[0].lives === 4,'Práctica');
      score = 0;
      playMode.value = mode;
    }
    loadLevel(0,[3,0]);
    { // P29
      const p = players[0];
      robots = [makeRobot(p.x+80,610,-1,'shield'),makeRobot(p.x+40,610,-1,'shield'),makeRobot(p.x,610,1,'boss')];
      combat.pulse(p);
      check(robots[1].mode === 'trapped' && robots[0].coating === 1 && robots[2].hp === 6,'Pulso selectivo');
    }
    loadLevel(0,[3,0]);
    { // P30
      launchShot(players[0],true,true);
      launchShot(players[0],true);
      check(shots[0].special && shots[0].w === 22 && Math.abs(shots[0].vx) === 385 && !shots[1].special,'Tiro cargado');
      draw();
    }
    loadLevel(0,[3,0]);
    { // P31
      const p = players[0];
      robots = [makeRobot(p.x+40,610,-1,'hopper'),makeRobot(p.x+200,610,-1)];
      combat.pulse(p);
      check(robots[0].pulseUntil > clock && !robots[1].pulseUntil,'Límite del impacto');
      draw();
    }
    loadLevel(0,[3,0]);
    { // P32
      const mode = playMode.value;
      for (const i of [0,1]) {
        playMode.value = 'solo-' + (i+1);
        loadLevel(0,[3,3]);
        const p = players[i];
        robots = [makeRobot(p.x,610,1,'piston')];
        pressed.add(controls[0][5]);
        for (let step=0; step<11; step++) {
          robots[0].x = p.x;
          tick();
          check(p.lives === 3 && p.dash > 0,'Impulso activo ' + i + '/' + step);
        }
        robots[0].x = p.x;
        pressed.add(controls[0][5]);
        tick();
        check(p.dash === 0 && p.lives === 2 && p.dashCooldown > 0 && p.shield === 1.5,'Fin del impulso');
      }
      playMode.value = mode;
    }
    loadLevel(0,[3,0]);
    { // P33
      const p = players[0];
      combat.startDash(p);
      for (let step=0;step<5;step++) updatePlayer(p,physicsStep);
      check(p.dashTrail.length === 4,'Historial acotado');
      draw();
      for (let step=0;step<7;step++) updatePlayer(p,physicsStep);
      check(!p.dashTrail,'Limpieza de estela');
    }
    loadLevel(0,[3,0]);
    { // P34
      for (const kind of ['piston','dona']) {
        const p = players[0];
        p.energy = 100;
        p.overdrive = 0;
        const r = makeRobot(p.x+40,610,-1,kind);
        robots = [r];
        combat.overload(p);
        check(r.mode === 'walking' && r.coating === r.capacity / 2,'Sobrecarga en guardián');
        for(let j=0;j<r.capacity/2;j++) combat.hitByShot(r,{owner:0,color:'#fff',vx:480});
        check(r.mode === 'trapped','Guardián capturable');
      }
    }
    loadLevel(0,[3,0]);
    { // P35
      for (const room of [2,3,4,8,9,10]) {
        loadLevel(room,[3,0]);
        const deck = platforms.find(p => p.sentry);
        const r = makeRobot(deck.x + 70,deck.y,1,room<5?'piston':'dona');
        const p = players[0];
        p.x = deck.x + 180; p.y = deck.y - p.h;
        let distance = 0;
        for (let j=0;j<720;j++) {
          const x = r.x;
          combat.walk(r,physicsStep);
          distance += Math.abs(x-r.x);
          check(r.x >= deck.x && r.x+r.w <= deck.x+deck.w && r.y+r.h <= deck.y+1,'Borde '+room);
        }
        check(distance>20,'Guardián inmóvil '+room);
      }
    }
    loadLevel(0,[3,0]);
    { // P36
      for (const [room,counts] of [[3,'7,6'],[4,'7,8,8'],[9,'6,7'],[10,'6,8,9']]) {
        const level = levels[room];
        check(level.ascent.map(a=>a.robots.length).join() === counts,'Distribución '+room);
        for (const wave of level.ascent) for (const [x,y] of wave.robots) {
          check(level.platforms.some(p=>p.y===y && x>=p.x && x+30<=p.x+p.w),'Apoyo '+room+' '+x+' '+y);
        }
      }
    }
    loadLevel(0,[3,0]);
    { // C11
      check([0,1,2].map(p=>presentation.storyDuration(p)).join() === '11.8,8.2,16','Duración narrativa');
    }
    loadLevel(0,[3,0]);
    { // A11
      const data = { total:27000, best:6, fresh:true, metrics:{time:90,chain:5,challenge:true}, bonus:400, objective:'Prueba' };
      arcadeUI.celebrate(data);
      check(document.querySelectorAll('.prize-ribbon canvas').length === 4 && document.querySelector('#celebration').textContent.includes('+400'),'Premios');
      arcadeUI.celebrate(null);
    }
    loadLevel(0,[3,0]);
    { // A12
      renderMedals();
      const medals = document.querySelectorAll('#medal-results button');
      check(medals.length === 36,'Colección');
      medals[35].click();
      check(document.querySelector('#medal-detail').textContent.includes(levels[11].name),'Detalle');
    }
    loadLevel(0,[3,0]);
    { // A13
      const manual = document.querySelector('#menu-manual');
      const before = JSON.stringify(localStorage);
      manual.hidden = false;
      for(let i=0;i<9;i++) {
        fieldGuide.show(i);
        fieldGuide.draw(performance.now()+1600);
        check(document.querySelector('#lesson-name').textContent.startsWith(String(i+1)),'Lección '+i);
      }
      fieldGuide.show(0);
      manual.hidden = true;
      check(before === JSON.stringify(localStorage),'Manual sin guardado');
    }
    loadLevel(0,[3,0]);
    { // A14
      const mode = playMode.value;
      practice.checked = false;
      playMode.value = 'solo-1';
      loadLevel(0,[3,0]);
      lifeLimit = 3;
      score = 9999;
      awardPoints(0,1);
      const oldMedals = localStorage.getItem(medalKey());
      completeLevel();
      presentation.complete();
      presentation.complete();
      check(players[0].lives === 4 && players[0].lifeFlash > 0,'Conservar vida extra');
      if(oldMedals === null) localStorage.removeItem(medalKey());
      else localStorage.setItem(medalKey(),oldMedals);
      practice.checked = true;
      playMode.value = mode;
      score = 0;
    }
    loadLevel(0,[3,0]);
    { // P37
      const original = playMode.value;
      const initial = startingLives.value;
      practice.checked = false;
      for (const mode of ['solo-1','solo-2','coop']) {
        playMode.value = mode;
        for (const setting of ['3','5','10','20','50','unlimited']) {
          startingLives.value = setting;
          reset();
          const i = mode === 'solo-2' ? 1 : 0;
          awardPoints(i,9999);
          check(players[i].lives === lifeLimit,'Antes del umbral');
          awardPoints(i,1);
          check(players[i].lives === lifeLimit+1 && !!players[i].lifeFlash === Number.isFinite(lifeLimit),'Vida '+setting);
          reset();
          check(!score && !players[i].lifeFlash && players[i].lives === lifeLimit,'Reinicio '+mode);
        }
        for (const room of [2,8]) {
          loadLevel(room,[3,3]);
          const r = robots.find(r=>combat.guardian(r.kind));
          robots = [r];
          for (const p of players) {
            p.x = r.x - 110 + p.i*10;
            p.y = r.y + r.h - p.h;
            p.face = 1;
          }
          keys.add(controls[0][3]);
          keys.add(controls[1][3]);
          for (let n=0;n<400 && r.mode==='walking';n++) tick();
          keys.clear();
          const shooter = players.find(p=>p.lives);
          shooter.x = r.x-26;
          check(combat.launchNearby(shooter),'Captura del guardián '+mode);
          for(let n=0;n<400 && robots.includes(r);n++) tick();
          check(r.mode==='gone','Derrota del guardián '+room);
        }
      }
      playMode.value = original;
      startingLives.value = initial;
      practice.checked = true;
      reset();
      log('P28–P37 · Vidas, habilidades, guardianes y ascensos · C11 y A11–A14');
    }
    loadLevel(0,[3,0]);
    { // P38
      check(combat.guardian('piston').capacity===14 && combat.guardian('dona').capacity===20,'Resistencias locales');
      const walker=makeRobot(100,610,1);
      const plant=makeRobot(100,610,1,'seed');
      combat.show({...combat.view(),time:combat.highPressureAt - .01});
      combat.walk(walker,physicsStep);
      check(walker.vx===81,'Patrulla inicial');
      combat.step(physicsStep);
      const a=plant.attack;
      combat.walk(walker,physicsStep);
      combat.walk(plant,physicsStep);
      check(walker.vx===110 && Math.abs(a-plant.attack-1.3*physicsStep)<1e-6,'Frenesí');
    }
    loadLevel(0,[3,0]);
    { // P39
      const r=makeRobot(400,610,1,'piston');
      r.windup=.85;
      combat.hitByShot(r,{vx:-480,x:400,y:600,w:12,h:12});
      check(!r.coating && r.blockUntil>clock,'Guardia frontal');
      combat.hitByShot(r,{vx:-385,heavy:true});
      combat.hitByShot(r,{vx:480});
      check(r.coating===3 && r.windup>0,'Contraguardia');
    }
    loadLevel(0,[3,0]);
    { // P40
      loadLevel(8,[3,0]);
      const r=robots.find(r=>r.kind==='dona');
      const p=players[0];
      p.x=r.x-90; p.y=r.y+r.h-p.h;
      combat.walk(r,physicsStep);
      r.attack=0;r.seedCloud=true;
      combat.walk(r,physicsStep);
      check(r.cloud && r.windup>0,'Preaviso de nube');
      for(let j=0;j<58;j++)combat.walk(r,physicsStep);
      check(combat.view().bolts.some(b=>b.cloud),'Nube activa');
      combat.step(1.21);
      check(!combat.view().bolts.some(b=>b.cloud),'Nube vencida');
    }
    loadLevel(0,[3,0]);
    { // P41
      loadLevel(2,[3,0]);
      const r=robots.find(r=>r.kind==='piston');
      combat.walk(r,physicsStep);
      r.nextRam=true; r.attack=0;
      players[0].x=r.x+115; players[0].y=r.y+r.h-36;
      combat.walk(r,physicsStep);
      check(r.ram && r.windup>0,'Aviso de embestida');
      const x=r.x;
      for(let j=0;j<72;j++)combat.walk(r,physicsStep);
      check(r.x>x+88 && r.x<=x+91.01 && r.recovery>0,'Recorrido de embestida');
    }
    loadLevel(0,[3,0]);
    { // A15
      combat.feature('A','#fff',3,1);
      combat.feature('B','#fff',1,1);
      check(combat.currentFeature().text==='A','Prioridad');
      loadLevel(0,[3,0]);
      check(!combat.currentFeature(),'Avisos reiniciados');
    }
    loadLevel(0,[3,0]);
    { // A18
      const p=players[0];
      p.energy=98;
      const r=makeRobot(400,610,1);
      combat.hitByShot(r,{owner:0,vx:480,color:'#fff'});
      check(p.readyUntil>clock && p.energy===100,'Energía completa');
      const end=p.readyUntil;
      tick();
      combat.hitByShot(makeRobot(410,610,1),{owner:0,vx:480,color:'#fff'});
      check(p.readyUntil===end,'Sin repetición');
      combat.overload(p);
      check(!p.readyUntil,'Activar');
    }
    loadLevel(0,[3,0]);
    { // A21
      robots=[];
      combat.beginBonus();
      check(combat.bonusInfo().left===7 && combat.currentFeature().text==='¡BONUS!','Inicio BONUS');
      draw();
    }
    loadLevel(0,[3,0]);
    { // A22
      combat.show({...combat.view(),time:combat.highPressureAt - .005});
      combat.step(physicsStep);
      const first=combat.currentFeature();
      combat.step(physicsStep);
      check(first?.text==='¡MODO FRENESÍ!' && combat.currentFeature()===first,'Frenesí único');
      draw();
    }
    loadLevel(0,[3,0]);
    { // A24
      const p=players[0];
      const previous=score;
      for (const amount of [150,250]) combat.scorePopup(p,amount,0,2,false,true);
      check(combat.view().hitLabels.length===1 && combat.view().hitLabels[0].text==='+400' && score===previous,'Agrupación visual');
    }
    loadLevel(0,[3,0]);
    { // A25
      arcadeUI.celebrate({lost:true,total:1200,mark:2000,best:2,metrics:combat.roomMetrics(),bonus:0,objective:'Reto'});
      check(!document.querySelector('.prize-ribbon') && document.querySelector('#celebration').textContent.includes('Sin vidas'),'Derrota sin premios');
      arcadeUI.celebrate(null);
    }
    loadLevel(0,[3,0]);
    { // P42
      const oldScore=score;
      const beforeTime=combat.roomMetrics().time;
      combat.feature('¡BONUS!', '#ffd65a',5,1.2);
      draw(); draw();
      check(score===oldScore && combat.roomMetrics().time===beforeTime,'Dibujo independiente');
      const stamp=clock;
      clock+=1.21;
      check(!combat.currentFeature(),'Caducidad');
      clock=stamp;
      loadLevel(0,[3,0]);
      const r=makeRobot(270,610,1,'piston');
      combat.hitByShot(r,{owner:0,vx:480,color:'#fff'});
      combat.walk(r,1.99);
      check(r.coating===1,'Conserva acumulación');
      combat.walk(r,.02);
      check(r.coating===0,'Caduca a los 2 segundos');
    }
    loadLevel(0,[3,0]);
    { // MOB12a
      const before = score;
      popRobot({...makeRobot(270,610,1), owner:0, ammoOnly:true});
      check(score === before, 'El refuerzo de munición no puntúa');
      popRobot({...makeRobot(270,610,1), owner:0});
      check(score === before + 50, 'El robot normal sí puntúa');
      for (const [id, action] of ['right','jump','fire','dash'].entries()) holdTouch(id, inputBits[action]);
      const mask = inputBits.right | inputBits.jump | inputBits.fire | inputBits.dash;
      check((sampleInput(0).held & mask) === mask, 'Cuatro dedos simultáneos');
      holdTouch(4, inputBits.fire);
      holdTouch(2, undefined, true);
      check(sampleInput(0).held & inputBits.fire, 'Segundo dedo sobre disparo');
      bufferedEdges[0] = sampleInput(0).pressed;
      clearTouch();
      check(!((sampleInput(0).held | sampleInput(0).pressed) & mask), 'Sin acciones tras cancelar');
      holdTouch(1, inputBits.jump);
      holdTouch(1, undefined);
      check(sampleInput(0).pressed & inputBits.jump, 'Pulsación breve');
      clearTouch();
    }
    loadLevel(0,[3,0]);
    const victim = players[0];
    robots = [makeRobot(victim.x, 610, 1)];
    tick();
    check(victim.lives === 2 && victim.shield === 1.5 && victim.hurt > 0, 'Daño');
    draw();
    for (let i = 0; i < 72; i++) tick();
    check(victim.shield > 0 && victim.shield < 0.45 && !victim.hurt, 'Fin de escudo');
    draw();
    const landings = [150, 520].map(speed => {
      victim.grounded = false;
      victim.y = 610 - victim.h - 1;
      victim.vy = speed;
      updatePlayer(victim, physicsStep);
      return victim.landing;
    });
    check(landings[0] < landings[1], 'Intensidad de caída');
    for (const passed of [false, true]) {
      reset();
      const ball = robots[0];
      startRoll(ball, players[0], 1);
      if (passed) takePass(ball, players[1], false);
      for (let i = 1; i <= 5; i++) {
        impact(ball, robots[i]);
        if (i === 2) check(score === (passed ? 600 : 300), 'Puntos por pase');
        if (i === 5) check(feedback.text.includes('★'), 'Cadena de cinco');
      }
      robots = [];
      tick();
      check(combat.bonusActive() && feedback.text.includes('×5'), 'Resumen de cadena');
      draw();
    }
    playMode.value = 'solo-1';
    for (const room of [5, 11]) {
      selectBoss(room);
      const boss = robots[0];
      const samples = [];
      for (let n = 0; n < 7200; n++) {
        if (players[0].grounded && players[0].y + 36 > levels[room].boss.lower + 5) pressed.add('KeyW');
        if (n % 5 === 0 && boss.recovery < 0.23 && boss.windup > 0.65) pressed.add('KeyF');
        tick();
        if (n % 600 === 599) samples.push(score + '/' + boss.hp);
      }
      log('P13 · puntos/vida ' + room + ' ' + samples.join(' '));
      check(boss.hp === 6 && boss.supplied > 4 && score > 0 && samples[10] === samples[11],
        'Refuerzos sin límite en ' + room);
      boss.hp = 3;
      bosses.damage(boss);
      check(boss.supplied === 0, 'Renovar premios al cambiar de fase');
    }
    function selectBoss(room) {
      practiceLevel.value = String(room);
      reset();
    }
    practiceLevel.value = '0';
    for (const room of [0, 1, 6]) {
      for (const id of [0, 1]) {
        playMode.value = 'solo-' + (id + 1);
        selectBoss(room);
        const p = players[id];
        let hits = 0, uses = 0, captures = 0;
        for (let n = 0; n < 1800; n++) {
          if (n % 10 === 0) pressed.add('KeyF');
          if (n % 120 === 0) pressed.add('KeyQ');
          if (n % 90 === 0) pressed.add('KeyW');
          const previousShield = p.shield, cooldown = p.ability;
          const walking = robots.filter(r => r.mode === 'walking');
          tick();
          if (p.shield > previousShield) hits++;
          if (p.ability > cooldown) uses++;
          captures += walking.filter(r => r.mode === 'trapped').length;
        }
        log('P14 · ' + levels[room].id + ' J' + (id + 1) + ' daño/usos/capturas/cadena ' +
          [hits, uses, captures, bestCombo].join('/'));
        check(uses > 0, 'Habilidad sin uso');
      }
    }
    practiceLevel.value = '0';
    playMode.value = 'solo-1';
    loadLevel(0, [3, 0]);
    for (const kind of ['shield', 'turret', 'fungus', 'piston', 'dona']) {
      const actor = makeRobot(450, 610, 1, kind);
      robots = [actor];
      actor.attack = 0;
      combat.walk(actor, physicsStep);
      check(actor.windup > 0, 'Aviso ' + kind);
      draw();
      for (let i = 0; i < 62 && actor.windup > 0; i++) combat.walk(actor, physicsStep);
      check(actor.windup <= 0 && actor.attack > 0, 'Recuperación ' + kind);
    }
    for (const room of [5, 11]) for (const hp of [6, 3]) {
      loadLevel(room, [3, 0]);
      const boss = robots[0];
      boss.hp = hp;
      boss.attack = 0;
      bosses.update(boss, physicsStep);
      check(boss.windup > 1 && bosses.collision(boss, bosses.core(boss)) === 'armor', 'Blindaje');
      for (let i = 0; i < 90; i++) bosses.update(boss, physicsStep);
      check(bosses.collision(boss, bosses.core(boss)) === 'core', 'Ventana vulnerable');
      draw();
    }
    log('P15 · cinco avisos y dos fases de cada jefe');
    lastDevice[0] = 'touch';
    check(overdriveHint(0).includes('Toca'), 'Ayuda táctil');
    lastDevice[0] = 'pad';
    padSlots[0] = 0;
    check(overdriveHint(0).includes('R1'), 'Ayuda de mando');
    padSlots[0] = null;
    key('KeyD', true);
    key('KeyD', false);
    pressed.clear();
    check(overdriveHint(0).startsWith('R '), 'Ayuda de teclado');
    for (const mode of ['solo-1', 'coop']) {
      playMode.value = mode;
      for (const [i, room] of levels.entries()) {
        loadLevel(i, [3, 3]);
        if (mode === 'coop') {
          players[1].lives = 0;
          combat.startRescue(players[1]);
          const cell = combat.view().cells.find(c => c.rescue);
          check(cell, 'Celda de rescate ' + room.id);
          players[0].x = cell.x;
          combat.step(physicsStep);
          players[0].x = combat.view().rescue.beacon.x;
          combat.step(physicsStep);
          check(players[1].lives === 1, 'Rescate ' + room.id);
        }
        for (const gate of room.ascent ?? []) {
          robots = [];
          players[0].x = 630;
          players[0].y = gate.y - players[0].h;
          ascent.advance();
          if (mode === 'coop') check(players[1].y + players[1].h === gate.y, 'Reunión ' + room.id);
        }
        robots = [];
        tick();
        check(combat.bonusActive(), 'Premios ' + room.id);
        for (let n = 0; n < 425 && combat.bonusActive(); n++) tick();
        check(state === 'won', 'Cierre ' + room.id);
      }
    }
    log('P16 · cierres simulados, reuniones y rescates');
    for (const mode of ['solo-1', 'coop']) {
      playMode.value = mode;
      playMode.dispatchEvent(new Event('change'));
      button.click();
      check(state === 'playing' && Boolean(players[1].lives) === (mode === 'coop'), mode);
      const p = players[0], x = p.x;
      key('KeyD', true);
      key('KeyW', true);
      tick();
      key('KeyD', false);
      key('KeyW', false);
      check(p.x > x && p.vy < 0, 'Movimiento y salto');
      draw();
      // Formación controlada para aislar los puntos de impacto de los premios.
      reset();
      players[1].x = 1000;
      robots = [560, 630, 720].map(x => makeRobot(x, 610, 1));
      for (const action of ['captura', 'lanzamiento']) {
        key('KeyF', true);
        tick();
        key('KeyF', false);
        if (action === 'captura') {
          for (let n = 0; n < 5 && robots[0].mode === 'walking'; n++) tick();
        }
        check(robots[0].mode === (action === 'captura' ? 'trapped' : 'rolling'), action);
        draw();
      }
      for (let n = 0; n < 30; n++) tick();
      check(bestCombo === 2 && score === 300 && !passes, 'Cadena · ' + score);
      button.click();
      check(state === 'paused', 'Pausa');
      await new Promise(resolve => {
        guide.addEventListener('close', resolve, { once: true });
        closeGuide.click();
      });
      check(state === 'playing' && score === 300, 'Continuar');
      document.querySelector('#open-guide').click();
      const snapshot = () => JSON.stringify({ levelIndex, players, score, bestCombo, robots, clock });
      const before = snapshot();
      const settings = [practice, practiceLevel, startingLives, playMode, stageStart, ...crew];
      check(settings.every(el => el.disabled), 'Ajuste disponible durante la pausa');
      practice.click();
      lightGraphics.click();
      check(lightGraphics.checked, 'Gráficos bloqueados');
      lightGraphics.click();
      const end = document.querySelector('#end-round');
      end.click();
      check(exitDialog.open && document.activeElement === exitCancel, 'Foco seguro al abandonar');
      exitCancel.dispatchEvent(new KeyboardEvent('keydown', {code:'Escape', bubbles:true, cancelable:true}));
      check(!exitDialog.open && guide.open && before === snapshot(), 'Esc cerró la pausa');
      end.click();
      exitCancel.click();
      check(state === 'paused' && practice.checked && before === snapshot(), 'Cancelar alteró la partida');
      end.click();
      exitAccept.click();
      check(state === 'ready' && score === 0 && !practice.disabled, 'Abandono confirmado');
      practiceLevel.value = '';
      practiceLevel.dispatchEvent(new Event('change'));
      check(settings.every(el => !el.disabled), 'Ajuste bloqueado al volver al menú');
      log(mode + ' · movimiento, salto, cadena ×2, pausa, continuación, cancelación y abandono confirmado');
      guide.close();
      practice.checked = true;
    }
    const select = (field, value) => {
      field.value = String(value);
      field.dispatchEvent(new Event('change'));
    };
    check(!greenhouseUnlocked && stageStart.options[1].disabled, 'Perfil nuevo');
    const beforeDrill = JSON.stringify(localStorage);
    for (const mode of ['solo-1', 'solo-2', 'coop']) {
      select(playMode, mode);
      for (const face of [-1, 1]) {
        reset();
        setState('playing', '', 'Pausar');
        robots = [470, 505, 540].map(x => makeRobot(x, 610, 1));
        for (const robot of robots) combat.hitByShot(robot, {owner:0, vx:480, color:'#fff'});
        for (const p of players) Object.assign(p, {x:500, face:p.i ? -face : face});
        draw();
        for (const p of players.filter(p => p.lives)) {
          const selected = combat.nearbyBubble(p);
          check(selected && combat.launchNearby(p) && selected.mode === 'rolling' &&
            selected.direction === p.face, 'Selección y lanzamiento');
        }
      }
      preparePractice();
    }
    log('P23 · tres burbujas, dos orientaciones y selección compartida');
    const previousFire = controls[0][3];
    controls[0][3] = 'KeyG';
    lastDevice[0] = 'keyboard';
    lastDevice[1] = 'touch';
    check(launchHint(0) === 'G · Lanzar' && launchHint(1) === 'Toca Disparar', 'Ayudas locales');
    lastDevice[0] = 'pad';
    padSlots[0] = 0;
    check(launchHint(0).includes('□'), 'Lanzamiento con mando');
    padSlots[0] = null;
    check(launchHint(0).startsWith('G '), 'Desconexión del mando');
    controls[0][3] = previousFire;
    lastDevice.fill('keyboard');
    log('P24 · reasignación, mando, desconexión y táctil simulados');
    for (const mode of ['solo-1', 'solo-2', 'coop']) {
      select(playMode, mode);
      select(practiceLevel, 'carom');
      check(carom.active() && practice.checked && startingLives.disabled, 'Entrada al ejercicio');
      for (let attempt = 0; attempt < 10; attempt++) {
        button.click();
        const p = players.find(player => player.lives);
        check(state === 'playing' && p.x === 300 && robots.length === 3 && !score, 'Reinicio');
        if (!attempt) for (let i = 0; i < 360; i++) tick();
        check(robots[0].mode === 'trapped' && robots[1].x === 760, 'Formación estable');
        key('KeyD', true);
        for (let i = 0; i < 16; i++) tick();
        key('KeyD', false);
        if (attempt === 1) key('KeyA', true);
        key('KeyF', true);
        tick();
        key('KeyF', false);
        key('KeyA', false);
        check(robots[0].mode === 'rolling', 'Lanzamiento preparado');
        if (attempt === 2) {
          combat.hitByShot(robots[1], {owner:p.i, heavy:false, vx:480, color:'#ffffff'});
          p.x = 730;
          pressed.add('KeyF');
        }
        if (mode === 'coop' && attempt === 3) {
          for (let i = 0; i < 20; i++) tick();
          pressed.add('KeyL');
        }
        for (let i = 0; i < 220 && state === 'playing'; i++) tick();
        keys.clear();
        const fail = attempt === 1 || attempt === 2;
        check(state === (fail ? 'lost' : 'won') && !combat.bonusActive(), 'Resultado ' + mode + attempt);
        if (!fail) check(bestCombo === 2 && score === (mode === 'coop' && attempt === 3 ? 600 : 300),
          'Puntuación de práctica ' + score);
        draw();
      }
      practice.click();
      check(!carom.active() && state === 'ready' && robots.length === 12, 'Salida a campaña');
    }
    for (const mode of ['solo-1', 'solo-2', 'coop']) {
      select(playMode, mode);
      for (const id of ['bank', 'loft']) {
        select(practiceLevel, id);
        check(document.querySelector('#route-name').textContent === carom.title &&
          document.querySelectorAll('#route-steps span').length === 3, 'Ruta de práctica');
        for (const win of [false, true, true]) {
          button.click();
          const p = players.find(player => player.lives);
          if (win && id === 'loft') {
            for (const code of ['KeyW', 'KeyW', 'KeyS', 'KeyS']) {
              pressed.add(code);
              for (let i = 0; i < 55; i++) tick();
            }
            check(p.magnetReady && p.y === 574, 'Recoger y bajar ' + p.y);
          }
          key('KeyD', true);
          for (let i = 0; i < (id === 'bank' ? 16 : 31); i++) tick();
          key('KeyD', false);
          if (win && id === 'bank') key('KeyA', true);
          pressed.add('KeyF');
          tick();
          key('KeyA', false);
          for (let i = 0; i < 200 && state === 'playing'; i++) tick();
          check(state === (win ? 'won' : 'lost'), [id, mode, win, state, p.x, score, status.textContent].join(' '));
          if (win) check(score === 300, 'Dos impactos');
        }
        practice.click();
        check(!carom.active() && state === 'ready', 'Salida de ' + id);
      }
    }
    log('P25 · Rebote y altura en tres modos');
    for (const mode of ['solo-1', 'solo-2', 'coop']) {
      select(playMode, mode);
      practice.click();
      select(practiceLevel, 0);
      button.click();
      const p = players.find(player => player.lives);
      Object.assign(p, {x: 530, face: 1});
      robots = [560, 700, 860].map(x => Object.assign(makeRobot(x, 610, 1),
        {mode: 'trapped', timer: 5, trapColor: '#fff'}));
      const trapped = robots[1];
      combat.checkChallenge({chain: {}, passed: false}, trapped);
      for (let i = 0; i < 2; i++) combat.checkChallenge({chain: {relays: 0}}, trapped);
      check(!combat.view().relayDone && combat.launchNearby(p), 'Sin acumular lanzamientos');
      for (let i = 0; i < 20; i++) tick();
      check(!combat.view().relayDone && score === 100, 'Un relevo');
      for (let i = 0; i < 22; i++) tick();
      check(combat.view().relayDone && score === 300 && !combat.roomMetrics().challenge,
        'Doble relevo independiente ' + mode + ' ' + score);
      const original = {chain: {rebounded:true}, passed: true, owner:p.i};
      for (let i = 0; i < 3; i++) combat.checkChallenge(original, robots[0]);
      check(combat.roomMetrics().challenge && score === 600, 'Reto original con sus puntos');
      preparePractice();
      check(!combat.view().relayDone, 'Reinicio de relevo');
      if (practice.checked) practice.click();
    }
    log('P26 · Doble relevo y reto original independientes');
    check(beforeDrill === JSON.stringify(localStorage), 'El ejercicio alteró registros');
    log('P22 · 30 intentos, pase, fallos, salida y guardado');
    practice.click();
    select(practiceLevel, greenhouseStart - 1);
    const stored = JSON.stringify(localStorage);
    completeLevel();
    check(state === 'won' && !greenhouseUnlocked && JSON.stringify(localStorage) === stored,
      'Práctica modificó el progreso');
    practice.click();
    for (let i = 0; i < levels.length; i++) {
      select(practiceLevel, i);
      check(levelIndex === i && stageStart.disabled && status.textContent.startsWith('Inicio libre'),
        'Inicio libre ' + i);
    }
    select(practiceLevel, greenhouseStart - 1);
    completeLevel();
    check(!greenhouseUnlocked && stageStart.options[1].disabled && medalResults().foreman,
      'Inicio libre debe conservar medallas sin desbloquear etapas');
    select(practiceLevel, '');
    check(levelIndex === 0 && status.textContent.startsWith('Campaña'), 'Volver a campaña');
    // Simular el cierre de las salas sin jugar los combates.
    for (let i = 0; i < greenhouseStart; i++) {
      check(levelIndex === i && !greenhouseUnlocked, 'Progresión de Fábrica ' + i);
      completeLevel();
      for (let t = 0; t < 1200 && presentation.active(); t++) presentation.step(1 / 60);
    }
    check(levelIndex === greenhouseStart && !stageStart.options[1].disabled &&
      readLocal('bubble-bots-greenhouse-unlocked', false), 'Desbloqueo de campaña');
    select(stageStart, greenhouseStart);
    check(initialLevel() === greenhouseStart, 'Inicio en Invernadero');
    select(stageStart, 0);
    for (const mode of ['solo-1', 'coop']) {
      select(playMode, mode);
      button.click();
      for (let i = 0; i < levels.length; i++) {
        for (let n = 0; n < 1200 && presentation.active(); n++) presentation.step(physicsStep);
        check(levelIndex === i && state === 'playing', 'Transición ' + i);
        completeLevel();
      }
      check(presentation.view().details.panel === 2, 'Falta el reencuentro');
      if (mode === 'coop') skipCurrentScene();
      else for (let n = 0; n < 1200 && presentation.active(); n++) presentation.step(physicsStep);
      check(state === 'won' && levels.every(level => medalResults()[level.id]), 'Victoria y medallas');
      button.click();
      presentation.clear();
      players.forEach(p => p.lives = 0);
      tick();
      check(state === 'lost', 'Derrota');
      button.click();
      check(state === 'playing' && !presentation.active(), 'Reintento sin repetir el inicio');
      preparePractice();
    }
    log('P21 · transiciones, victoria, medallas, reinicio y derrota simulados en ambos modos');
    log('P03 · práctica sin guardado, 12 inicios libres y desbloqueo de campaña');
    writeLocal('bubble-bots-record', 990);
    renderMedals();
    const medalCount = document.querySelectorAll('#medal-results button.earned').length;
    check(medalCount > 0 && document.querySelector('#medal-progress').textContent ===
      medalCount + ' / 36 medallas', 'Total de medallas');
    check(document.querySelector('#legacy-records').textContent.includes('990'), 'Histórico');
    select(stageStart, 0);
    for (const [mode, room, lives, points] of [['coop','','3',310], ['coop','','unlimited',800],
      ['coop',0,'3',500], ['coop',1,'3',600], ['solo-1','','3',750]]) {
      select(playMode, mode);
      select(practiceLevel, room);
      select(startingLives, lives);
      reset();
      check(record === 0, 'Récord mezclado');
      score = points;
      finish(false);
      check(status.textContent.includes('¡Nuevo récord!'), 'Aviso de récord');
      finish(false);
      check(!status.textContent.includes('¡Nuevo récord!'), 'Récord repetido');
      reset();
      check(record === points, 'Récord sin guardar');
    }
    document.querySelector('#music').click();
    document.querySelector('#effects').click();
    check(readLocal('bubble-bots-effects', true) === false, 'Silencio de efectos');
    document.querySelector('#effects').click();
    sessionStorage.setItem('reload-records', report.textContent);
    location.reload();
  } catch (error) {
    log(error.stack);
  }
});
