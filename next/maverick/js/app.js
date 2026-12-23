// Shared state for all screens: which screen is up, the pop-up queue, experiments and unlocks.
import { S, save, uid, today, design, adventureOpen } from './save.js';
import { starter, sheet, forget, keep } from './plane.js';
import { CONFIG } from './config.js';
import { sfx, voice } from './audio.js';

export const app = { screen: null, name: '', screens: {}, queue: [], confetti: [] };
export function go(name, params = {}) {
  app.screen?.leave?.();
  app.name = name; app.screen = app.screens[name];
  app.screen.enter?.(params);
  const hash = { fleet: '#fleet', fly: '#valley', kit: '#kit' }[name] || '#';
  try { history.replaceState(null, '', hash === '#' ? location.pathname + location.search : hash); } catch { /* file:// or a locked-down browser */ }
}

const A = ['Rainbow', 'Moon', 'Star', 'Snow', 'Comet', 'Sky', 'Thunder', 'Golden', 'Silver', 'Aurora', 'Frost', 'Sunny', 'Midnight', 'Turbo'];
const B = ['Rocket', 'Glider', 'Dragon', 'Arrow', 'Falcon', 'Whisper', 'Dancer', 'Racer', 'Wing', 'Flash', 'Owl', 'Zoomer'];
export const rollName = () => A[Math.floor(Math.random() * A.length)] + ' ' + B[Math.floor(Math.random() * B.length)];
export function cleanName(t) { return String(t || '').replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 18); }
export function askName(current) {
  let typed = null;
  try { typed = window.prompt('Name this plane. The name stays on this device.', current); } catch { typed = null; }
  return cleanName(typed) || current;
}

export function newDesign(shape = 'dart', opts = {}) {
  const d = { id: uid(), name: opts.name || rollName(), shape, paper: '#f7f3ea', tex: null, colors: [], strokes: 0, real: opts.real || null, created: today() };
  S.designs.push(d); S.current = d.id;
  sheet(d);
  if (opts.starter) { starter(d); keep(d); }
  save();
  return d;
}
export function removeDesign(id) {
  if (S.designs.length <= 1) return;
  S.designs = S.designs.filter(d => d.id !== id); forget(id);
  if (S.current === id) S.current = S.designs[0].id;
  save();
}
export function ensureDesign() { if (!design()) newDesign('dart', { starter: true, name: 'Rainbow Rocket' }); if (!S.current) S.current = S.designs[0].id; }

// Design experiments. Each one is something to try, and each one opens a new material or shape.
export const EXPS = [
  { id: 'painted', icon: 'brush', label: 'Paint a plane. Fly it.', reward: { material: 'glitter', icon: 'star', label: 'Glitter paint' } },
  { id: 'colors', icon: 'dot', label: 'Use 3 colours.', reward: { stamps2: true, icon: 'snow', label: 'Snow and moon stamps' } },
  { id: 'shapes', icon: 'plane', label: 'Fly 2 shapes.', reward: { shape: 'stunt', icon: 'plane', label: 'Stunt plane' } },
  { id: 'far', icon: 'next', label: 'Fly to the frozen lake.', reward: { material: 'rainbow', icon: 'heart', label: 'Rainbow brush' } },
  { id: 'warm', icon: 'lantern', label: 'Ride the warm air.', reward: { material: 'glow', icon: 'moon', label: 'Glow paint' } },
  { id: 'stars', icon: 'star', label: 'Catch 30 stars.', reward: { shape: 'arrow', icon: 'plane', label: 'Arrow plane' } },
];
export const FAR_X = 180;
export const STAR_GOAL = 30, WARM_GOAL = 6;
function met(id) {
  const e = S.exp;
  return { painted: e.painted, colors: e.colors, shapes: e.shapesFlown.length >= 2, far: e.far, warm: e.warm, stars: e.stars >= STAR_GOAL }[id];
}
export function progress(id) {
  if (id === 'shapes') return Math.min(2, S.exp.shapesFlown.length) + ' / 2';
  if (id === 'stars') return Math.min(STAR_GOAL, S.exp.stars) + ' / ' + STAR_GOAL;
  return '';
}
function grant(r) {
  if (r.material && !S.materials.includes(r.material)) S.materials.push(r.material);
  if (r.shape && !S.shapes.includes(r.shape)) S.shapes.push(r.shape);
  if (r.stamps2) S.stamps2 = true;
}
export function checkExperiments() {
  const wasOpen = adventureOpen();
  for (const x of EXPS) {
    if (!S.expDone.includes(x.id) && met(x.id)) {
      S.expDone.push(x.id); grant(x.reward);
      celebrate({ icon: x.reward.icon, title: 'New: ' + x.reward.label, sub: 'Experiment done: ' + x.label });
    }
  }
  if (!wasOpen && adventureOpen()) {
    celebrate({ icon: 'moon', title: 'The Moon Gate is open!', sub: CONFIG.briefings.adventure.text, audio: CONFIG.briefings.adventure.audio, from: 'Mission Control' });
  }
  save();
}
export function celebrate(item) { app.queue.push(item); }
// What is open in the workshop. Flights open stickers, colours and a second shape; real builds open more.
export function has(kind, id) {
  if (kind === 'stamp') return S.flights >= 1 || S.stamps2 || S.expDone.length > 0;
  if (kind === 'material') return S.materials.includes(id) || (id === 'gold' ? S.builds.length >= 1 : S.flights >= 2);
  if (kind === 'shape') return id === 'dart' || S.shapes.includes(id) || (id === 'glider' ? S.flights >= 3 : id === 'stunt' ? S.builds.length >= 1 : S.builds.length >= 2);
  return true;
}
export function flightUnlocks(before) {
  const now = S.flights, hit = n => before < n && now >= n;
  if (hit(1) && !S.stamps2) celebrate({ icon: 'star', title: 'New stickers!', sub: 'Stars, hearts and more are in the workshop.', action: { icon: 'brush', label: 'Build', fn: () => go('studio') } });
  if (hit(2)) celebrate({ icon: 'heart', title: 'New paint!', sub: 'Glitter, rainbow and glow paint are in the workshop.', action: { icon: 'brush', label: 'Build', fn: () => go('studio') } });
  if (hit(3) && !S.shapes.includes('glider')) celebrate({ icon: 'plane', title: 'A new plane shape!', sub: 'The Glider floats slowly. Try it in the workshop.', action: { icon: 'brush', label: 'Build', fn: () => go('studio') } });
}
// Every session ends by sending him out to the real thing.
export function goFlyCard() {
  const b = CONFIG.briefings.goFly || { text: 'Go fly! Build a real paper plane from the kit and throw it. Then come back and add it to Our Fleet.' };
  celebrate({ icon: 'hand', title: 'Go fly a real plane!', sub: b.text, audio: b.audio, from: 'Mission Control', action: { icon: 'box', label: 'Build', fn: () => go('kit') } });
}
export function shown() {              // called when a pop-up comes to the front
  const q = app.queue[0]; if (!q || q.shown) return;
  q.shown = true;
  if (!q.quiet) { sfx.unlock(); burst(); }
  if (q.audio) voice(q.audio);
}
export function burst(n = 70) {
  for (let i = 0; i < n; i++) app.confetti.push({ x: 0.5 + (Math.random() - 0.5) * 0.5, y: 0.35, vx: (Math.random() - 0.5) * 0.9, vy: -0.5 - Math.random() * 0.8, c: ['#ff5a4d', '#ffd23f', '#4ddc7a', '#3fc8f0', '#b06bff', '#6ff3cd'][i % 6], r: Math.random() * 7, life: 2.4 });
}
export function hub() { location.href = CONFIG.hubUrl; }
export { CONFIG };
