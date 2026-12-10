'use strict';

const music = (() => {
  const button = document.querySelector('#music');
  const Audio = window.AudioContext || window.webkitAudioContext;
  const stepDuration = 60 / 120 / 4;
  const melody = [
    [64, 0, 67, 69, 0, 67, 64, 0, 60, 0, 64, 67, 0, 64, 62, 0],
    [65, 0, 69, 72, 0, 69, 67, 0, 65, 0, 64, 60, 0, 62, 64, 0],
    [67, 0, 72, 76, 0, 72, 71, 0, 67, 0, 64, 67, 0, 69, 67, 0],
    [62, 0, 67, 71, 0, 67, 65, 0, 62, 0, 65, 67, 0, 71, 67, 0],
  ];
  const bass = [
    [45, 45, 52, 43], [41, 41, 48, 40],
    [48, 48, 55, 45], [43, 43, 50, 47],
  ];
  let context, output, nextTime = 0, step = 0;
  let enabled = true;
  let playing = false;

  function adjustVolume() {
    if (!context) return;
    output.gain.setTargetAtTime(playing && enabled ? 0.22 : 0, context.currentTime, 0.015);
  }

  function unlock() {
    if (!Audio || !enabled) return;
    if (!context) {
      context = new Audio();
      output = context.createGain();
      output.gain.value = 0;
      output.connect(context.destination);
      adjustVolume();
    }
    if (context.state === 'suspended') {
      context.resume().catch(() => {
        // The next user gesture can retry if audio is blocked.
      });
    }
  }

  function note(midi, type, time, duration, level) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(output);
    oscillator.start(time);
    oscillator.stop(time + duration);
  }

  button.disabled = !Audio;
  if (!Audio) {
    button.textContent = 'Música no disponible';
    button.setAttribute('aria-pressed', 'false');
  }
  button.addEventListener('click', () => {
    enabled = !enabled;
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = enabled ? 'Música activada' : 'Música silenciada';
    if (playing) unlock();
    adjustVolume();
  });

  return {
    setPlaying(active) {
      playing = active;
      if (active) unlock();
      adjustVolume();
    },
    rewind() {
      step = 0;
      nextTime = 0;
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
        step = (step + 1) % (melody.length * 16);
        nextTime += stepDuration;
      }
    },
  };
})();
