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
    chainHit: ['triangle', 420, 650, 0.17, 0.14],
    bubblePop: ['sine', 920, 260, 0.105, 0.14],
    frenzy: ['square', 294, 587, 0.29, 0.06],
    oneUp: ['triangle', 659, 659, 0.1, 0.14],
    manchita: ['triangle', 392, 392, 0.16, 0.13],
    bossPhase: ['sawtooth', 115, 290, 0.32, 0.12],
    bossDown: ['triangle', 510, 95, 0.42, 0.19],
    bossIntro: ['square', 98, 196, 0.58, 0.12],
    bossWindup: ['triangle', 110, 420, 0.55, 0.19],
    bossLaunch: ['square', 340, 91, 0.35, 0.12],
    bossBreak: ['sawtooth', 210, 38, 0.32, 0.082],
    roomClear: ['square', 523, 784, 0.21, 0.065],
    bonusStart: ['triangle', 392, 523, 0.22, 0.13],
    bonusPickup: ['square', 784, 1175, 0.11, 0.085],
    rebound: ['sine', 620, 305, 0.13, 0.16],
    damage: ['sawtooth', 230, 75, 0.22, 0.06],
    charge: ['triangle', 140, 280, 0.34, 0.18],
    overload: ['triangle', 155, 880, 0.58, 0.22],
    redirect: ['sine', 850, 460, 0.17, 0.20],
    generator: ['sine', 330, 990, 0.38, 0.23],
    gateOpen: ['triangle', 235, 940, 0.46, 0.17],
    trapWarn: ['triangle', 390, 550, 0.15, 0.067],
    quench: ['sine', 955, 185, 0.16, 0.16],
    spring: ['square', 205, 640, 0.16, 0.05],
  };
  // Each index marks one sixteenth note in a four-beat bar.
  const rhythms = {
    drive: { kick: [0, 6, 8, 11], snare: [4, 12], hat: [2, 5, 7, 10, 13, 15] },
    bounce: { kick: [0, 3, 8, 10], snare: [4, 12], hat: [2, 6, 7, 9, 11, 14, 15] },
    climb: { kick: [0, 4, 7, 8, 11, 14], snare: [4, 12], hat: [2, 5, 6, 9, 10, 13, 15] },
    charge: { kick: [0, 2, 5, 8, 10, 14], snare: [4, 12], hat: [1, 3, 6, 7, 9, 11, 13, 15] },
    syncopated: { kick: [0, 3, 6, 8, 11, 14], snare: [4, 12], hat: [1, 2, 5, 7, 9, 10, 13, 15] },
    rush: { kick: [0, 2, 4, 7, 8, 10, 12, 14], snare: [4, 12, 15], hat: [1, 3, 5, 6, 9, 11, 13, 15] },
  };
  let track = musicTracks.assembly;
  let trackName = 'assembly', effectObserver;
  let context, output, effectsOutput, menuOutput, nextTime = 0, step = 0;
  let trackOutput, noise;
  let enabled = true;
  let effectsEnabled = true;
  let playing = false;
  let allowEffectTail = false;

  function adjustVolume() {
    if (!context) return;
    output.gain.setTargetAtTime(playing && enabled ? 0.25 : 0, context.currentTime, 0.015);
    const effectsAudible = effectsEnabled && (playing || allowEffectTail);
    effectsOutput.gain.setTargetAtTime(effectsAudible ? 0.65 : 0, context.currentTime, 0.015);
    menuOutput.gain.setTargetAtTime(effectsEnabled ? 0.5 : 0, context.currentTime, 0.01);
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
      menuOutput = context.createGain();
      menuOutput.connect(context.destination);
      adjustVolume();
    }
    if (context.state === 'suspended') {
      context.resume().catch(() => {
        // The next user gesture can retry if audio is blocked.
      });
    }
  }

  function tone(type, frequency, endFrequency, time, duration, level, destination, sustain = false) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    if (frequency !== endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
    }
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + 0.008);
    if (sustain) envelope.gain.linearRampToValueAtTime(level * 0.72, time + duration * 0.45);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(time + duration);
  }

  function note(midi, type, time, duration, level) {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    tone(type, frequency, frequency, time, duration, level, trackOutput, true);
  }

  function noiseHit(time, duration, frequency, level) {
    if (!noise) {
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.14), context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noise;
    filter.type = 'highpass';
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + 0.002);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(trackOutput);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    source.start(time);
    source.stop(time + duration);
  }

  function playDrums(rhythm, beat, time, fill) {
    if (rhythm.kick.includes(beat)) tone('sine', 120, 48, time, 0.11, 0.35, trackOutput);
    if (rhythm.snare.includes(beat) || (fill && beat === 14)) {
      noiseHit(time, 0.079, 1150, beat === 14 || beat === 15 ? 0.16 : 0.24);
      tone('triangle', 174, 103, time, 0.053, 0.09, trackOutput);
    }
    if (rhythm.hat.includes(beat)) noiseHit(time, 0.027, 6100, beat % 2 ? 0.12 : 0.17);
  }

  function scheduleStep(time, duration) {
    const bar = Math.floor(step / 16);
    const beat = step % 16;
    const pitch = track.melody[bar][beat];
    if (pitch) note(pitch, track.lead, time, duration * 0.81, track.lead === 'square' ? 0.13 : 0.25);
    if (beat % 2 === 0) {
      const low = track.bass[bar][beat / 2];
      if (low) note(low, track.drums ? 'triangle' : 'sine', time, duration * 1.48, 0.38);
    }
    if (track.chords) {
      const racing = track.arp === 'racing';
      if (racing ? beat % 2 === 1 : beat % 4 === 2) {
        const chord = track.chords[bar];
        const chordTone = Math.floor(beat / 2) + bar;
        note(chord[chordTone % chord.length] + (racing ? 12 : 0), 'triangle',
          time, duration * 0.64, racing ? 0.11 : 0.13);
      }
    }
    if (track.drums) playDrums(rhythms[track.drums], beat, time, bar % 4 === 3);
    step = (step + 1) % (track.melody.length * 16);
  }

  function clearScheduledMusic() {
    nextTime = 0;
    if (!trackOutput) return;
    const oldTrack = trackOutput;
    const now = context.currentTime;
    oldTrack.gain.setValueAtTime(1, now);
    oldTrack.gain.linearRampToValueAtTime(0, now + 0.022);
    setTimeout(() => oldTrack.disconnect(), 60);
    trackOutput = null;
  }

  function rewind() {
    step = (track?.entryBar ?? 0) * 16;
    clearScheduledMusic();
  }

  button.disabled = !Audio;
  effectsButton.disabled = !Audio;
  if (!Audio) {
    button.textContent = 'Música no disponible';
    button.setAttribute('aria-pressed', 'false');
    effectsButton.textContent = 'Efectos no disponibles';
    effectsButton.setAttribute('aria-pressed', 'false');
  }
  function showSettings() {
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = enabled ? 'Música activada' : 'Música silenciada';
    effectsButton.setAttribute('aria-pressed', String(effectsEnabled));
    effectsButton.textContent = effectsEnabled ? 'Efectos activados' : 'Efectos silenciados';
  }
  button.addEventListener('click', () => {
    enabled = !enabled;
    writeLocal('bubble-bots-music', enabled);
    showSettings();
    if (playing) unlock();
    if (!enabled) clearScheduledMusic();
    adjustVolume();
  });
  effectsButton.addEventListener('click', () => {
    effectsEnabled = !effectsEnabled;
    writeLocal('bubble-bots-effects', effectsEnabled);
    showSettings();
    if (playing) unlock();
    adjustVolume();
  });

  return {
    // Las pulsaciones del menú son locales, incluso con la partida pausada.
    select() {
      if (!effectsEnabled) return;
      unlock();
      if (context) tone('sine', 523, 784, context.currentTime, 0.085, 0.082, menuOutput);
    },
    restoreSettings() {
      if (!Audio) return;
      enabled = readLocal('bubble-bots-music', true) !== false;
      effectsEnabled = readLocal('bubble-bots-effects', true) !== false;
      showSettings();
    },
    setPlaying(active, finishEffects) {
      if (!active && playing) clearScheduledMusic();
      playing = active;
      allowEffectTail = finishEffects;
      if (active) unlock();
      adjustVolume();
    },
    rewind,
    prime: unlock,
    trackName: () => trackName,
    observeEffects(observer) { effectObserver = observer; },
    setTrack(name) {
      if (track === musicTracks[name]) return;
      track = musicTracks[name];
      trackName = name;
      rewind();
    },
    effect(name, combo = 1) {
      if (!Object.hasOwn(effects, name)) return;
      effectObserver?.(name, combo);
      if (!playing || !effectsEnabled || context?.state !== 'running') return;
      const [type, start, end, duration, level] = effects[name];
      const pitch = 2 ** (Math.min(combo - 1, 8) / 6);
      const now = context.currentTime;
      tone(type, start * pitch, end * pitch, now, duration, level, effectsOutput);
      if (name === 'oneUp') {
        for (const [i,hz] of [831,988,1319,988].entries()) {
          tone('triangle', hz, hz, now + (i+1)*0.095, i===3 ? 0.27 : 0.11, 0.12, effectsOutput);
        }
        tone('sine', 659, 659, now + 0.38, 0.26, 0.055, effectsOutput);
      } else if (name === 'manchita') {
        // Sol, do y mi, las tres primeras notas del tema de historia.
        tone('triangle', 523, 523, now + 0.15, 0.18, 0.13, effectsOutput);
        tone('triangle', 659, 659, now + 0.3, 0.35, 0.12, effectsOutput);
      } else if (name === 'chainHit') {
        tone('sine', start * pitch * 2.01, end * pitch * 1.5, now + 0.014, 0.11, 0.075, effectsOutput);
      } else if (name === 'bossPhase') {
        tone('square', 300, 615, now + 0.12, 0.21, 0.08, effectsOutput);
        tone('triangle', 435, 930, now + 0.23, 0.27, 0.1, effectsOutput);
      } else if (name === 'bossDown') {
        tone('sine', 784, 523, now + 0.09, 0.27, 0.13, effectsOutput);
      } else if (name === 'bossIntro') {
        tone('triangle', 196, 392, now + 0.18, 0.44, 0.22, effectsOutput);
        tone('sawtooth', 49, 42, now + 0.41, 0.42, 0.1, effectsOutput);
      } else if (name === 'bonusStart') {
        tone('triangle', 523, 659, now + 0.11, 0.19, 0.12, effectsOutput);
        tone('sine', 784, 1047, now + 0.23, 0.25, 0.14, effectsOutput);
      } else if (name === 'bonusPickup') {
        tone('sine', 880 * pitch, 1320 * pitch, now + 0.05, 0.16, 0.13, effectsOutput);
      }
    },
    tick() {
      if (!track || !playing || !enabled || context?.state !== 'running') return;
      if (!trackOutput) {
        trackOutput = context.createGain();
        trackOutput.connect(output);
      }
      const stepDuration = 60 / track.bpm / 4;
      const now = context.currentTime;
      if (nextTime <= now) nextTime = now + 0.015;
      while (nextTime < now + 0.09) {
        scheduleStep(nextTime, stepDuration);
        nextTime += stepDuration;
      }
    },
  };
})();
