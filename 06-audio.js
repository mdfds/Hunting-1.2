'use strict';

// =========================================================================
// 5. ПРОЦЕДУРНИЙ ЗВУК ПРИРОДИ, КРОКІВ, ЗАТВОРІВ, ПОСТРІЛІВ І ATV
// =========================================================================
function createNoiseBuffer(seconds = 2) {
  if (!audioCtx) return null;
  const sr = audioCtx.sampleRate;
  const len = Math.floor(sr * seconds);
  const buf = audioCtx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    data[i] = (lastOut + 0.04 * white) / 1.04;
    lastOut = data[i];
    data[i] *= 2.8;
  }
  return buf;
}

function startAmbientNatureAudio() {
  if (!settings.soundEnabled || !audioCtx || ambientStarted) return;
  ambientStarted = true;
  try {
    const windBuf = createNoiseBuffer(4);
    if (windBuf) {
      const src = audioCtx.createBufferSource();
      src.buffer = windBuf;
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.6;

      const gain = audioCtx.createGain();
      gain.gain.value = 0.025;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start();
    }

    atvEngineOsc = audioCtx.createOscillator();
    atvEngineOsc.type = 'sawtooth';
    atvEngineOsc.frequency.value = 42;
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 160;
    atvEngineGain = audioCtx.createGain();
    atvEngineGain.gain.value = 0.0001;
    atvEngineOsc.connect(lp);
    lp.connect(atvEngineGain);
    atvEngineGain.connect(audioCtx.destination);
    atvEngineOsc.start();

    setInterval(() => {
      if (!settings.soundEnabled || !audioCtx || audioCtx.state !== 'running') return;
      if (Math.random() > 0.62) return;
      const now = audioCtx.currentTime;
      const notes = 2 + Math.floor(Math.random() * 3);
      for (let n = 0; n < notes; n++) {
        const t = now + n * 0.13;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        const f1 = 2300 + Math.random() * 1400;
        osc.frequency.setValueAtTime(f1, t);
        osc.frequency.exponentialRampToValueAtTime(f1 * (0.75 + Math.random() * 0.45), t + 0.09);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.018, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.11);
      }
    }, 4200);
  } catch (_) {}
}

function unlockAudio() {
  if (!settings.soundEnabled) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    if (audioCtx && audioCtx.state === 'running') startAmbientNatureAudio();
  } catch (_) {}
}

function playSound(type) {
  if (!settings.soundEnabled || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    if (type === 'rifle' || type === 'shotgun' || type === 'heavy') {
      const nBuf = createNoiseBuffer(type === 'heavy' ? 0.55 : 0.35);
      if (nBuf) {
        const nSrc = audioCtx.createBufferSource();
        nSrc.buffer = nBuf;
        const flt = audioCtx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(type === 'shotgun' ? 1400 : 2100, now);
        flt.frequency.exponentialRampToValueAtTime(180, now + 0.32);
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(type === 'heavy' ? 0.55 : 0.4, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (type === 'heavy' ? 0.5 : 0.32));
        nSrc.connect(flt);
        flt.connect(g);
        g.connect(audioCtx.destination);
        nSrc.start(now);
      }
      const sub = audioCtx.createOscillator();
      const sg = audioCtx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(type === 'heavy' ? 135 : 175, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.22);
      sg.gain.setValueAtTime(0.35, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      sub.connect(sg);
      sg.connect(audioCtx.destination);
      sub.start(now);
      sub.stop(now + 0.25);
    } else if (type === 'suppressed' || type === 'bow') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type === 'bow' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(type === 'bow' ? 240 : 150, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'bolt' || type === 'reload' || type === 'shell') {
      const tones = type === 'shell' ? [920] : [520, 780];
      tones.forEach((freq, i) => {
        const offset = i * 0.09;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.075, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.06);
      });
    } else if (type === 'step') {
      const nBuf = createNoiseBuffer(0.09);
      if (nBuf) {
        const src = audioCtx.createBufferSource();
        src.buffer = nBuf;
        const flt = audioCtx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.value = state.activeTowerId ? 480 : 290;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(flt);
        flt.connect(g);
        g.connect(audioCtx.destination);
        src.start(now);
      }
    } else if (type === 'call') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.linearRampToValueAtTime(380, now + 0.36);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'coin') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.setValueAtTime(1020, now + 0.08);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    }
  } catch (_) {}
}

