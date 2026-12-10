'use strict';

const points = new Intl.NumberFormat('es');

function readScore(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function timeLabel(seconds) {
  const rounded = Math.floor(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
}

function positive(value) {
  return Number.isFinite(value) && value > 0;
}

function refresh() {
  const arcade = readScore('bubble-bots-record');
  const rooftops = readScore('bubble-bots-rooftops-record');
  const checkpoint = readScore('bubble-bots-rooftops-checkpoint');
  const mine = readScore('mineros-mejor-tiempo');
  const cafe = readScore('cafeteria-record');
  document.querySelector('#factory-record').textContent =
    positive(arcade) ? `Récord: ${points.format(arcade)} puntos` : 'Sin récord';
  document.querySelector('#rooftop-record').textContent =
    positive(rooftops?.time) ? `Mejor tiempo: ${timeLabel(rooftops.time)}` : 'Sin récord';
  document.querySelector('#mine-record').textContent =
    positive(mine) ? `Mejor tiempo: ${timeLabel(mine)}` : 'Sin récord';
  document.querySelector('#cafe-record').textContent =
    positive(cafe) ? `Récord: ${points.format(cafe)} puntos` : 'Sin récord';
  document.querySelector('#rooftop-play').textContent =
    [1, 2].includes(checkpoint?.level) ? 'Retomar Apagón en las azoteas' : 'Jugar Apagón en las azoteas';
}

const preferredTheme = new URLSearchParams(location.search).get('tema');
if (preferredTheme) {
  for (const link of document.querySelectorAll('.play')) {
    const target = new URL(link.href);
    if (!target.pathname.endsWith('/cafeteria.html')) target.searchParams.set('tema', preferredTheme);
    link.href = target.href;
  }
}
window.addEventListener('pageshow', refresh);
window.addEventListener('storage', refresh);
refresh();
