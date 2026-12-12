// Tiny synthesized sound kit: no audio files, just oscillators and filtered
// noise shaped into paper-and-ember noises. Created lazily on first use so
// browsers that demand a user gesture stay happy.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
}
export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, { gain = 0.1, freq = 1200, delay = 0 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() {
    noiseBurst(0.12, { gain: 0.08, freq: 2400 });
    tone(520, 0.08, { type: 'triangle', gain: 0.05, slide: 160 });
  },
  hit(big = false) {
    noiseBurst(big ? 0.25 : 0.14, { gain: big ? 0.2 : 0.13, freq: big ? 500 : 800 });
    tone(big ? 90 : 140, big ? 0.28 : 0.16, { type: 'sine', gain: 0.16, slide: -50 });
  },
  block() {
    tone(220, 0.12, { type: 'square', gain: 0.05 });
    tone(330, 0.14, { type: 'square', gain: 0.04, delay: 0.04 });
  },
  hurt() {
    tone(180, 0.22, { type: 'sawtooth', gain: 0.09, slide: -90 });
    noiseBurst(0.18, { gain: 0.1, freq: 600 });
  },
  death() {
    noiseBurst(0.5, { gain: 0.14, freq: 900 });
    tone(392, 0.4, { type: 'triangle', gain: 0.08, slide: -260 });
  },
  coin() {
    tone(988, 0.09, { type: 'square', gain: 0.05 });
    tone(1319, 0.16, { type: 'square', gain: 0.05, delay: 0.07 });
  },
  turn() {
    tone(440, 0.1, { type: 'triangle', gain: 0.06 });
    tone(587, 0.12, { type: 'triangle', gain: 0.06, delay: 0.08 });
  },
  power() {
    tone(330, 0.3, { type: 'sine', gain: 0.09, slide: 330 });
    tone(660, 0.34, { type: 'sine', gain: 0.06, slide: 220, delay: 0.06 });
  },
  potion() {
    tone(700, 0.16, { type: 'sine', gain: 0.08, slide: -350 });
    noiseBurst(0.2, { gain: 0.05, freq: 3000, delay: 0.05 });
  },
  victory() {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(f, 0.34, { type: 'triangle', gain: 0.1, delay: i * 0.13 }));
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) =>
      tone(f, 0.4, { type: 'triangle', gain: 0.09, delay: i * 0.16 }));
  },
  click() {
    tone(660, 0.05, { type: 'triangle', gain: 0.04 });
  },
};
