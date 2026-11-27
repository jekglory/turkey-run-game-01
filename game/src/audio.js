// Synthesised sound for Giblet's Great Escape.
//
// No audio files: every effect is a few oscillators through one
// WebAudio context, created on the first key press or click so the
// browser's autoplay rule is never fought. M toggles mute.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol || 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function warble(freqs, step, type, vol) {
  if (muted || !ensureAudio()) return;
  freqs.forEach((f, i) => {
    setTimeout(() => tone(f, step * 0.9, type, vol), i * step * 1000);
  });
}

export function soundJump() {
  tone(280, 0.16, 'square', 0.08, 560);
}

export function soundLand() {
  tone(140, 0.08, 'triangle', 0.1, 70);
}

export function soundPickup() {
  warble([660, 880, 990], 0.07, 'sine', 0.12);
}

export function soundGravy() {
  warble([392, 523, 659, 784], 0.09, 'triangle', 0.12);
}

export function soundPie() {
  warble([523, 659, 784, 1046], 0.11, 'sine', 0.12);
}

export function soundGobble() {
  warble([320, 240, 300, 210, 280], 0.09, 'sawtooth', 0.07);
}

export function soundStumble() {
  tone(180, 0.25, 'sawtooth', 0.14, 60);
}

export function soundAlarm() {
  warble([440, 440, 440], 0.12, 'square', 0.07);
}

export function soundCaught() {
  warble([392, 330, 262, 196], 0.22, 'sawtooth', 0.13);
}

export function soundEscape() {
  warble([523, 659, 784, 1046, 1318], 0.14, 'triangle', 0.13);
}

export function soundHide() {
  tone(520, 0.12, 'sine', 0.08, 780);
}

export function soundClick() {
  tone(700, 0.05, 'square', 0.06);
}
