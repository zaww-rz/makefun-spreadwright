// audio.js — tiny procedural WebAudio sounds: find chime, false buzz, bank clink,
// spread squelch, hint ping. No files, no network; starts on first user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  env.gain.setValueAtTime(gain, ac.currentTime);
  env.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(env).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function playFind(multiplier) {
  tone(620 + multiplier * 70, 0.16, 'sine', 0.16, 980 + multiplier * 90);
  tone(1240 + multiplier * 80, 0.1, 'triangle', 0.07);
}

export function playFalse() { tone(180, 0.28, 'sawtooth', 0.12, 90); }
export function playBank() { tone(880, 0.12, 'triangle', 0.14); setTimeout(() => tone(1320, 0.18, 'triangle', 0.14), 70); }
export function playHint() { tone(1046, 0.2, 'sine', 0.1, 1568); }
export function playSpread() { tone(320, 0.4, 'sawtooth', 0.1, 110); }
export function playWin() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.14), i * 110)); }
export function playLose() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 150)); }
export function playClick() { tone(700, 0.05, 'square', 0.04); }
