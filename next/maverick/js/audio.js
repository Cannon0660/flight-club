// Sounds are made in the browser, so there are no sound files to load.
// Dad's recorded voice, when it arrives, plays through voice().
import { S } from './save.js';
let ac = null, wind = null, clip = null;
function ctx() {
  if (S.muted) return null;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; }
  return ac;
}
function tone(freq, t0, dur, type = 'sine', gain = 0.14, slide = 0) {
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];
export const sfx = {
  tap: () => tone(660, 0, 0.07, 'triangle', 0.08),
  no: () => tone(200, 0, 0.16, 'sawtooth', 0.05, 0.7),
  throw: () => tone(260, 0, 0.3, 'sawtooth', 0.06, 3),
  star: n => tone(SCALE[n % SCALE.length], 0, 0.22, 'triangle', 0.12),
  lantern: () => { [0, 2, 4, 7].forEach((k, i) => tone(SCALE[k], i * 0.09, 0.4, 'sine', 0.13)); },
  land: () => tone(180, 0, 0.18, 'sine', 0.12, 0.5),
  boing: () => tone(300, 0, 0.3, 'square', 0.05, 2.2),
  stall: () => tone(420, 0, 0.35, 'sine', 0.06, 0.4),
  paint: () => tone(880 + Math.random() * 300, 0, 0.04, 'sine', 0.025),
  stamp: () => tone(700, 0, 0.1, 'square', 0.05, 1.6),
  cheer: () => { [0, 2, 4, 5, 7].forEach((k, i) => tone(SCALE[k], i * 0.1, 0.35, 'triangle', 0.12)); },
  unlock: () => { [0, 4, 2, 5, 4, 7].forEach((k, i) => tone(SCALE[k], i * 0.11, 0.42, 'triangle', 0.13)); },
};
export function setWind(speed) {      // a soft whoosh that follows the plane's speed
  const a = ctx();
  if (!a) { if (wind) { wind.g.gain.value = 0; } return; }
  if (!wind) {
    const len = a.sampleRate, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
    const g = a.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(a.destination); src.start();
    wind = { f, g };
  }
  wind.f.frequency.value = 300 + speed * 60;
  wind.g.gain.value = Math.min(0.07, speed * 0.004);
}
export function voice(path) {         // Mission Control's recorded voice, if a file was provided
  if (!path || S.muted) return false;
  try { if (clip) clip.pause(); clip = new Audio(path); clip.play().catch(() => {}); return true; } catch { return false; }
}
export function hush() { if (wind) wind.g.gain.value = 0; if (clip) { try { clip.pause(); } catch { /* nothing */ } } }
