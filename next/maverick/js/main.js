// Start-up, the frame loop, input, and the pop-up cards (unlocks and Mission Control).
import { load, save, S, full } from './save.js';
import { U, C, begin, button, panel, fit, wrap, icon } from './ui.js';
import { app, go, ensureDesign, shown } from './app.js';
import { fly } from './fly.js';
import { studio } from './studio.js';
import { home, lab, kit, mission, fleet } from './screens.js';
import { hush } from './audio.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
let W = 0, H = 0, last = 0, clock = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); window.addEventListener('orientationchange', resize);

function popup() {
  const q = app.queue[0]; if (!q) return;
  shown();
  U.hits = [];                                   // nothing behind the card can be pressed
  ctx.fillStyle = 'rgba(6,12,34,0.7)'; ctx.fillRect(0, 0, W, H);
  const w = Math.min(W - 20, 480), h = Math.min(H - 20, 400), x = (W - w) / 2, y = (H - h) / 2;
  panel(x, y, w, h, C.dark, 28);
  if (q.from) fit(q.from.toUpperCase(), W / 2, y + 26, w - 30, 16, C.mint, 'center', 800);
  icon(q.icon || 'star', W / 2, y + h * 0.27, Math.min(96, h * 0.26), C.sun);
  fit(q.title, W / 2, y + h * 0.48, w - 30, 25, C.white);
  if (q.sub) wrap(q.sub, W / 2, y + h * 0.48 + 36, w - 44, 17, C.sub, 'center');
  const close = () => { app.queue.shift(); hush(); };
  if (q.action) {                                 // a picture button that takes him to the next real thing, and a tick to stay
    const bw = (w - 52) / 2;
    button({ x: x + 20, y: y + h - 96, w: bw, h: 80, icon: q.action.icon, color: C.sun, glow: true, fn: () => { close(); q.action.fn(); } });
    button({ x: x + 32 + bw, y: y + h - 96, w: bw, h: 80, icon: 'check', active: true, fn: close });
  } else button({ x: x + 20, y: y + h - 96, w: w - 40, h: 80, icon: 'check', active: true, glow: true, fn: close });
}
function confetti(dt) {
  for (const p of app.confetti) { p.vy += 1.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); ctx.fillRect(p.x * W, p.y * H, 6 + p.r, 6 + p.r); }
  ctx.globalAlpha = 1; app.confetti = app.confetti.filter(p => p.life > 0 && p.y < 1.1);
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; clock += dt;
  if (!app.queue.length) app.screen.update?.(dt);
  begin(ctx, W, H, clock);
  app.screen.draw();
  popup(); confetti(dt);
  if (full) {
    const width = Math.min(390, W - 16);
    button({x:(W-width)/2,y:72,w:width,h:58,label:'Not saved. Tap to retry.',color:C.sun,fn:save});
  }
  requestAnimationFrame(frame);
}

// Input: a press on a button belongs to the button; any other press goes to the screen (paint, hold to climb).
const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const find = (x, y) => { for (let i = U.hits.length - 1; i >= 0; i--) { const h = U.hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; };
let active = null, screenHas = false;
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (active !== null) return;
  active = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch { /* older browsers */ }
  const [x, y] = pos(e); U.px = x; U.py = y;
  const h = find(x, y);
  if (h) { U.press = h; return; }
  if (!app.queue.length) { screenHas = true; app.screen.down?.(x, y); }
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== active) return;
  const [x, y] = pos(e); U.px = x; U.py = y;
  if (screenHas) for (const ev of (e.getCoalescedEvents?.() || [e])) { const p = pos(ev); app.screen.move?.(p[0], p[1]); }
});
function release(e, cancel) {
  if (e.pointerId !== active) return;
  active = null;
  const [x, y] = pos(e);
  if (U.press) { const h = U.press; U.press = null; if (!cancel && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { sfx.tap(); h.fn(); } }
  else if (screenHas) { if (cancel && app.screen.cancel) app.screen.cancel(); else app.screen.up?.(x, y); }
  screenHas = false;
}
canvas.addEventListener('pointerup', e => release(e, false));
canvas.addEventListener('pointercancel', e => release(e, true));
canvas.addEventListener('contextmenu', e => e.preventDefault());
const KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape'];
window.addEventListener('keydown', e => {
  if (!KEYS.includes(e.code) || e.repeat) { if (KEYS.includes(e.code)) e.preventDefault(); return; }
  e.preventDefault();
  if (app.queue.length) { if (e.code !== 'Escape') { app.queue.shift(); hush(); } return; }
  app.screen.key?.(true, e.code);
});
window.addEventListener('keyup', e => { if (KEYS.includes(e.code) && !app.queue.length) app.screen.key?.(false, e.code); });
function cancelInput() {
  if (active !== null) release({pointerId:active,clientX:U.px,clientY:U.py},true);
  app.screen.cancel?.(); hush();
}
window.addEventListener('blur',cancelInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelInput(); if (app.name === "studio") save(); } });
window.addEventListener('beforeunload', e => { if (full) { e.preventDefault(); e.returnValue = ''; } });

// the follow-along video player
const box = document.getElementById('video');
document.getElementById('video-close').addEventListener('click', () => { const v = box.querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); box.hidden = true; });

Object.assign(app.screens, { home, studio, fly, lab, kit, mission, fleet });
load(); if (!document.body.hasAttribute('data-fleet')) ensureDesign();
if (!document.body.hasAttribute('data-fleet')) { S.visits++; save(); }
resize();
const route = { '#fleet': 'fleet', '#valley': 'fly', '#kit': 'kit', '#studio': 'studio' }[location.hash];
go(document.body.hasAttribute('data-fleet') ? 'fleet' : route || 'home');                                  // his start screen: his plane, FLY and BUILD
window.addEventListener('hashchange', () => { const r = { '#fleet': 'fleet', '#valley': 'fly', '#kit': 'kit', '#studio': 'studio' }[location.hash]; if (r && r !== app.name) go(r); });

requestAnimationFrame(frame);
