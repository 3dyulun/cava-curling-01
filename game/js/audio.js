// audio.js — small WebAudio sound effects, created on first user gesture:
// stone clack, sweeping brush noise, smash boom and UI clicks.

let audioCtx = null;

export function ensureAudioContext() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { /* audio is optional */ }
  return audioCtx;
}

function tone(freq, dur, type, gainValue, slideTo) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, filterFreq, gainValue) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const gain = ctx.createGain(); gain.gain.value = gainValue;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export function playStoneClack(strength = 1) {
  tone(1900 + Math.random() * 500, 0.09, 'triangle', Math.min(0.25, 0.08 * strength), 900);
  noiseBurst(0.05, 3200, Math.min(0.18, 0.06 * strength));
}

export function playSweepSound() {
  noiseBurst(0.16, 1400, 0.05);
}

export function playSmashBoom() {
  tone(160, 0.55, 'sine', 0.4, 42);
  noiseBurst(0.4, 500, 0.3);
}

export function playUiClick() {
  tone(880, 0.06, 'sine', 0.08, 660);
}
