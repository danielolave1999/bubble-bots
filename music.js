'use strict';

const music = (() => {
  const button = document.querySelector('#music');
  const effectsButton = document.querySelector('#effects');
  const Audio = window.AudioContext || window.webkitAudioContext;
  const effects = {
    jump: ['triangle', 210, 490, 0.12, 0.12],
    shotOne: ['square', 760, 260, 0.09, 0.042],
    shotTwo: ['triangle', 410, 910, 0.11, 0.12],
    capture: ['sine', 330, 1050, 0.16, 0.15],
    launch: ['triangle', 460, 105, 0.17, 0.14],
    hit: ['square', 280, 520, 0.12, 0.065],
    damage: ['sawtooth', 230, 75, 0.22, 0.06],
    dig: ['triangle', 175, 47, 0.14, 0.22],
    lamp: ['sine', 210, 365, 0.11, 0.18],
    crystal: ['sine', 820, 1440, 0.25, 0.21],
    stone: ['square', 129, 95, 0.07, 0.08],
    caveWin: ['triangle', 330, 660, 0.48, 0.19],
    charge: ['triangle', 140, 280, 0.34, 0.18],
    redirect: ['sine', 850, 460, 0.17, 0.20],
    generator: ['sine', 330, 990, 0.38, 0.23],
    brew: ['triangle', 162, 77, 0.24, 0.14],
    pickup: ['sine', 460, 690, 0.10, 0.14],
    tray: ['triangle', 580, 390, 0.11, 0.17],
    serve: ['sine', 883, 1175, 0.3, 0.21],
  };
  const cafe = document.body.classList.contains('cafe');
  const stepDuration = 60 / (cafe ? 100 : 120) / 4;
  const cave = document.body.classList.contains('cave');
  const melody = cafe ? [
    [69, 0, 0, 72, 0, 67, 0, 64, 0, 0, 67, 0, 0, 64, 0, 0],
    [66, 0, 0, 69, 0, 64, 0, 62, 0, 0, 66, 0, 69, 0, 0, 0],
    [65, 0, 0, 69, 0, 67, 0, 65, 0, 0, 62, 0, 0, 65, 0, 0],
    [64, 0, 0, 67, 0, 69, 0, 71, 0, 0, 67, 0, 0, 64, 0, 0],
  ] : cave ? [
    [57, 0, 0, 64, 0, 0, 69, 0, 0, 0, 62, 0, 64, 0, 0, 0],
    [60, 0, 0, 67, 0, 0, 72, 0, 0, 0, 67, 0, 64, 0, 0, 0],
    [59, 0, 0, 65, 0, 0, 69, 0, 0, 0, 65, 0, 62, 0, 0, 0],
    [55, 0, 0, 62, 0, 0, 67, 0, 0, 0, 64, 0, 59, 0, 0, 0],
  ] : [
    [64, 0, 67, 69, 0, 67, 64, 0, 60, 0, 64, 67, 0, 64, 62, 0],
    [65, 0, 69, 72, 0, 69, 67, 0, 65, 0, 64, 60, 0, 62, 64, 0],
    [67, 0, 72, 76, 0, 72, 71, 0, 67, 0, 64, 67, 0, 69, 67, 0],
    [62, 0, 67, 71, 0, 67, 65, 0, 62, 0, 65, 67, 0, 71, 67, 0],
  ];
  const bass = cafe ? [
    [48, 55, 52, 55], [47, 54, 50, 57],
    [50, 57, 53, 57], [43, 50, 47, 55],
  ] : cave ? [
    [45, 45, 52, 45], [48, 48, 55, 48],
    [50, 50, 53, 50], [43, 43, 50, 43],
  ] : [
    [45, 45, 52, 43], [41, 41, 48, 40],
    [48, 48, 55, 45], [43, 43, 50, 47],
  ];
  let context, output, effectsOutput, nextTime = 0, step = 0;
  let enabled = true;
  let effectsEnabled = true;
  let playing = false;
  let allowEffectTail = false;
  let power = 0;

  function adjustVolume() {
    if (!context) return;
    output.gain.setTargetAtTime(playing && enabled ? 0.22 : 0, context.currentTime, 0.015);
    const effectsAudible = effectsEnabled && (playing || allowEffectTail);
    effectsOutput.gain.setTargetAtTime(effectsAudible ? 0.65 : 0, context.currentTime, 0.015);
  }

  function unlock() {
    if (!Audio || (!enabled && !effectsEnabled)) return;
    if (!context) {
      context = new Audio();
      output = context.createGain();
      output.gain.value = 0;
      output.connect(context.destination);
      effectsOutput = context.createGain();
      effectsOutput.gain.value = 0;
      effectsOutput.connect(context.destination);
      adjustVolume();
    }
    if (context.state === 'suspended') {
      context.resume().catch(() => {
        // The next user gesture can retry if audio is blocked.
      });
    }
  }

  function tone(type, frequency, endFrequency, time, duration, level, destination) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    if (frequency !== endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
    }
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.start(time);
    oscillator.stop(time + duration);
  }

  function note(midi, type, time, duration, level) {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    tone(type, frequency, frequency, time, duration, level, output);
  }

  button.disabled = !Audio;
  effectsButton.disabled = !Audio;
  if (!Audio) {
    button.textContent = 'Música no disponible';
    button.setAttribute('aria-pressed', 'false');
    effectsButton.textContent = 'Efectos no disponibles';
    effectsButton.setAttribute('aria-pressed', 'false');
  }
  button.addEventListener('click', () => {
    enabled = !enabled;
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = enabled ? 'Música activada' : 'Música silenciada';
    if (playing) unlock();
    adjustVolume();
  });
  effectsButton.addEventListener('click', () => {
    effectsEnabled = !effectsEnabled;
    effectsButton.setAttribute('aria-pressed', String(effectsEnabled));
    effectsButton.textContent = effectsEnabled ? 'Efectos activados' : 'Efectos silenciados';
    if (playing) unlock();
    adjustVolume();
  });

  return {
    setPlaying(active, finishEffects) {
      playing = active;
      allowEffectTail = finishEffects;
      if (active) unlock();
      adjustVolume();
    },
    rewind() {
      step = 0;
      nextTime = 0;
    },
    setPower(value) {
      power = value;
    },
    effect(name, combo = 1) {
      if (!playing || !effectsEnabled || context?.state !== 'running') return;
      const [type, start, end, duration, level] = effects[name];
      const pitch = 2 ** (Math.min(combo - 1, 6) / 6);
      tone(type, start * pitch, end * pitch, context.currentTime, duration, level, effectsOutput);
    },
    tick() {
      if (!playing || !enabled || context?.state !== 'running') return;
      const now = context.currentTime;
      if (nextTime < now) nextTime = now + 0.015;
      while (nextTime < now + 0.09) {
        const bar = Math.floor(step / 16);
        const beat = step % 16;
        const pitch = melody[bar][beat];
        if (pitch) note(pitch, 'triangle', nextTime, stepDuration * 0.95, 0.3);
        if (beat % 4 === 0) note(bass[bar][beat / 4], 'sine', nextTime, stepDuration * 1.8, 0.5);
        if (power >= 1 && beat % 4 === 2) {
          note(bass[bar][Math.floor(beat / 4)] + 12, 'triangle', nextTime, 0.09, 0.20);
        }
        if (power >= 2 && beat % 8 === 4) {
          note(bass[bar][Math.floor(beat / 4)] + 19, 'sine', nextTime, 0.19, 0.16);
        }
        step = (step + 1) % (melody.length * 16);
        nextTime += stepDuration;
      }
    },
  };
})();
