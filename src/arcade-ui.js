'use strict';

// Símbolos de siete píxeles compartidos por resultados y vitrina.
const arcadeUI = (() => {
  const shapes = [
    [28,42,73,77,65,34,28], [0,14,17,42,68,56,0],
    [28,34,93,85,93,34,28], [34,20,127,73,127,73,127]
  ];
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function token(index, earned) {
    const icon = node('canvas', undefined, 'arcade-token');
    icon.width = icon.height = 15;
    icon.setAttribute('aria-hidden', 'true');
    const ink = icon.getContext('2d');
    const bands = [3,4,5,6,6,7,7,7,7,7,6,6,5,4,3];
    bands.forEach((r,y) => {
      ink.fillStyle = earned ? y < 7 ? '#fff5ab' : '#df8329' : '#7384a5';
      ink.fillRect(7-r,y,2*r+1,1);
      if (y && y<14) {
        ink.fillStyle = earned ? '#ffcf55' : '#171d35';
        ink.fillRect(8-r,y,2*r-1,1);
      }
    });
    ink.fillStyle = earned ? '#562646' : '#a0afcc';
    shapes[index].forEach((bits,y) => {
      for(let x=0;x<7;x++) if(bits & (64>>x)) ink.fillRect(x+4,y+4,1,1);
    });
    if (earned) {
      ink.fillStyle = '#fff';
      ink.fillRect(2,3,3,1);
      ink.fillRect(3,2,1,3);
    } else ink.clearRect(6,12,3,3);
    return icon;
  }

  function celebrate(data) {
    const box = document.querySelector('#celebration');
    box.hidden = !data;
    box.replaceChildren();
    if (!data) return;
    const { total, best, mark, fresh, metrics, bonus, objective } = data;
    const level = levels[levelIndex];
    const ribbon = node('div', undefined, 'prize-ribbon');
    const values = [
      [0,'Tiempo',metrics.time.toFixed(1)+' s',metrics.time <= level.medalTime],
      [1,'Cadena','×'+metrics.chain,metrics.chain >= level.medalChain],
      [2,'Reto',metrics.challenge ? 'Logrado' : 'Pendiente',metrics.challenge],
      [3,'Premios','+'+bonus,bonus>0]
    ];
    for (const [i,name,value,on] of values) {
      const item = node('div');
      item.append(token(i,on),node('small',name),node('b',value));
      ribbon.append(item);
    }
    const scoreText = node('div',total.toLocaleString('es-CL'),'total-score');
    const title = data.lost ? '¡Manchita aún te espera!' : '¡Manchita está a salvo!';
    box.append(node('strong',title), scoreText,
      node('b',fresh ? '¡Nuevo récord!' : 'Récord · '+mark,'record-badge'),
      node('span','Mejor combo ×'+best));
    if (data.lost) box.append(node('div','Sin vidas · '+level.name,'room-caption'));
    else box.append(node('div','Última sala · '+level.name,'room-caption'),ribbon);
    box.append(node('small',objective));
    if (!reduceMotion.matches && !lightGraphics.checked && scoreText.animate) {
      scoreText.animate([{transform:'scale(.88)',color:'#ffd568'}, {transform:'scale(1)',color:'#fff'}],
        {duration:340,easing:'ease-out'});
    }
  }
  return { node, token, celebrate };
})();

// Escenas ilustrativas independientes de los actores y del reloj de la partida.
const fieldGuide = (() => {
  const pages = [
    ['Movimiento','Corre y salta para alcanzar una pasarela.',[0,1,2]],
    ['Captura','Dispara hasta cerrar la burbuja. Los resistentes necesitan varios impactos.',[3]],
    ['Lanzamiento','Acércate a la captura, mira al objetivo y vuelve a disparar.',[3],'carom'],
    ['Cadena','Golpea dos robots con una burbuja. Prueba también el rebote de pared.',[3],'bank'],
    ['Impulso','Cruza al enemigo mientras dura la estela. Termina fuera de su alcance.',[5]],
    ['Daniel','Carga una burbuja pesada para atravesar el escudo amarillo.',[4]],
    ['Daniela','El pulso captura al escudo más cercano y aturde al grupo. Cerca de una burbuja rodante la desvía.',[4],'loft'],
    ['1-UP!','Cada 10.000 puntos del equipo ganas una vida. La recibe quien tenga menos vidas, o quien anotó en empate. Sin premio en práctica ni con vidas infinitas.',[]],
    ['Pase','El compañero dispara al paso de la burbuja. Los siguientes impactos valen el doble.',[3],'carom']
  ];
  const panel = document.querySelector('#menu-manual');
  const screen = document.querySelector('#lesson');
  const ink = screen.getContext('2d');
  const train = document.querySelector('#train');
  let current = 0, start = 0;
  function show(page = current) {
    current = (page + pages.length) % pages.length;
    start = performance.now();
    const [title, tip, keys, drill] = pages[current];
    document.querySelector('#lesson-name').textContent = (current+1)+' / '+pages.length+' · '+title;
    document.querySelector('#lesson-tip').textContent = tip;
    const pad = ['←','→','A / ×','X / □','B / ○','LB / L1'];
    const touch = ['←','→','Saltar','Disparar','Habilidad','Impulso'];
    const index = current === 6 || current === 8 ? 1 : 0;
    const slot = lan.inRoom() || isSolo() ? 0 : index;
    const device = lastDevice[lan.isGuest() ? 1 : slot];
    const keycaps = keys.map(k => arcadeUI.node('kbd',device === 'touch' ? touch[k] :
      device === 'pad' ? pad[k] : keyLabel(controls[lan.isGuest() ? 1 : slot][k])));
    document.querySelector('#lesson-keys').replaceChildren(...keycaps);
    train.hidden = !drill || state !== 'ready' || lan.inRoom() || lan.awaitingChoice();
    if (!train.hidden) train.textContent = 'Practicar · '+carom.drills.find(d=>d.id===drill).title;
    draw(start);
  }
  train.onclick = () => {
    if (train.hidden || state !== 'ready' || lan.inRoom()) return;
    practiceLevel.value = pages[current][3];
    practiceLevel.dispatchEvent(new Event('change'));
    menuSections[0].click();
    practiceLevel.focus();
  };
  document.querySelector('#lesson-prev').onclick = () => show(current-1);
  document.querySelector('#lesson-next').onclick = () => show(current+1);
  function draw(now) {
    if (panel.hidden) return;
    const still = reduceMotion.matches || lightGraphics.checked;
    const t = still ? 0.69 : Math.min(1,(Math.max(0,now-start)%3200)/2550);
    const time = t*2.55;
    ink.imageSmoothingEnabled = false;
    const box = (c,x,y,w,h) => { ink.fillStyle=c; ink.fillRect(Math.round(x),Math.round(y),w,h); };
    const text = (s,x,y) => {
      ink.fillStyle='#ffdf79'; ink.font=arcadeFont(22); ink.textAlign='center'; ink.fillText(s,x,y);
    };
    const hero = (x,i=0,y=108,alpha=1) => {
      ink.save();
      ink.translate(x,y);
      ink.globalAlpha = alpha;
      botsArt.technician(ink,{i,h:0,grounded:y===108,vx:current===0?1:0,firing:current!==0&&t<0.3?0.1:0,celebrating:current===7},time,still);
      ink.restore();
    };
    const enemy = (x,kind='worker') => botsArt.enemy(ink,{x:x-15,y:80,w:30,h:28,kind,vx:0,direction:-1,mode:'walking',grounded:true},time,still);
    const ring = (x,r,color='#74ffef') => {
      ink.beginPath(); ink.arc(x,84,r,0,Math.PI*2); ink.strokeStyle=color; ink.lineWidth=3; ink.stroke();
      box('#fff',x-r*.65,82-r*.7,5,4);
    };
    box('#12132c',0,0,480,128);
    for(let x=0;x<480;x+=32) {
      box('#202649',x,26,24,68);
      box('#444e79',x,108,30,15);
      box('#7ad5cd',x,108,30,3);
    }
    if (current===0) {
      box('#81ffea',290,74,160,5);
      const jump = Math.min(1, Math.max(0, (t - .36) / .5));
      hero(52+t*340,0,108 - 34*jump - 21*Math.sin(jump*Math.PI));
    } else if (current===4) {
      enemy(230);
      const x = 62+Math.min(1,t*1.5)*340;
      if(t<.67 || still) { hero(x-56,0,108,.2); hero(x-30,0,108,.45); }
      hero(x);
    } else if (current===7) {
      hero(100); text(t<.5?'9.950 + 50':'10.000     1-UP!',282,74);
    } else if (current===6) {
      hero(215,1);
      enemy(305,'shield'); enemy(136,'hopper');
      ring(215,16+100*Math.min(1,t*1.6),'#ff90d6');
      if(t>.45) ring(305,29,'#ffb7e5');
    } else if (current===1 || current===5) {
      hero(66); enemy(331,current===5?'shield':'hopper');
      const heavy=current===5;
      if(t<.6) ring(96+235*(heavy?t/.6:t%.3/.3),heavy?14:7);
      if(t>=.6) ring(331,29);
      else if(!heavy && t>.3) box('#7ad5cd',316,43,15,4);
    } else {
      hero(50);
      const pass=current===8;
      if(pass) hero(188,1);
      const x=93+t*335;
      for(const target of current===2?[329]:[265,371]) {
        if (x<target-15) enemy(target);
        else text(pass?'×2':target===371?'+200':'+100',target,44);
      }
      ring(x,22,pass && x>188?'#ffdf79':'#74ffef');
    }
  }
  return { show, draw };
})();
