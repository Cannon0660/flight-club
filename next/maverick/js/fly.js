// Rainbow Valley free flight, made for a three year old.
// Touch anywhere: nose up. The two big arrow buttons, the arrow keys or a controller stick steer up and down.
// Rainbow rings colour the trail. The trail is the score; no numbers are shown.
import { S, save, design, adventureOpen } from './save.js';
import { launch, step } from './flight.js';
import { makeWorld, LAUNCH, LAUNCH2, STARS, LANTERNS, GATE_X, ground } from './world.js';
import { view, sx, sy, drawSky, drawWorld, drawLantern, drawRing, drawSnow, drawTrail, RAINBOW } from './scene.js';
import { drawPlane } from './plane.js';
import { U, C, button, panel, fit, icon, pulse } from './ui.js';
import { go, celebrate, flightUnlocks, CONFIG } from './app.js';
import { sfx, setWind, hush } from './audio.js';

const F = { phase: 'ready', site: 0, s: null, ctl: 0, key: 0, charge: 0, charging: false, trail: [], got: new Set(), colors: [], world: null, lit: 0, cheer: '', newBest: false, t: 0, landedAt: 0, session: 0, pops: [] };
const start = () => (F.site === 1 && adventureOpen() ? LAUNCH2 : LAUNCH);
const ringColor = i => RAINBOW[i % 7];

function ready() {
  F.phase = 'ready'; F.ctl = 0; F.key = 0; F.charge = 0; F.charging = false; F.trail = []; F.got = new Set(); F.colors = []; F.newBest = false; F.pops = [];
  F.world = makeWorld(adventureOpen());
  const L = start();
  F.s = launch(design().shape, L.x, L.y + 1.5, 0.8); F.s.vx = F.s.vy = 0; F.s.th = 0.2;
}
function doThrow(power) {
  const L = start();
  F.s = launch(design().shape, L.x, L.y + 1.5, power);
  F.phase = 'air'; F.ctl = 0; sfx.throw();
}
function land() {
  const d = design(), x = F.s.x, before = S.flights;
  F.phase = 'landed'; F.landedAt = F.t; hush(); F.s.hard ? sfx.boing() : sfx.land();
  S.flights++; F.session++;
  const fromHill = !(F.site === 1 && adventureOpen());
  if (fromHill) {
    F.newBest = x > S.best + 0.5; if (F.newBest) S.best = x;
    S.flags = [...S.flags.filter(f => !(f.best && F.newBest)), { x, best: F.newBest }].slice(-6);
  }
  if (!S.exp.shapesFlown.includes(d.shape)) S.exp.shapesFlown.push(d.shape);
  F.cheer = CONFIG.cheers[S.flights % CONFIG.cheers.length];
  if (F.newBest || F.colors.length >= 3) sfx.cheer();
  F.reward = flightUnlocks(before);
  if (!S.rainbowDone && S.lanterns.every(Boolean)) {
    S.rainbowDone = true; if (!S.collectibles.includes('rainbow')) S.collectibles.push('rainbow');
    celebrate({ icon: 'heart', title: 'You lit the rainbow!', sub: 'Rainbow Wings are in Our Fleet. Now build a real plane and fly it.', action: { icon: 'box', label: 'Build', fn: () => go('kit') } });
  }
           // short sessions: the game sends him out to fly for real
  save();
}
function pad() {                                   // a controller stick or button, if one is plugged in
  try {
    for (const g of navigator.getGamepads ? navigator.getGamepads() : []) {
      if (!g) continue;
      const y = g.axes[1] || 0, x = g.axes[0] || 0, a = g.buttons[0] && g.buttons[0].pressed;
      if (y < -0.4 || x < -0.4 || a) return 1;
      if (y > 0.4 || x > 0.4) return -1;
    }
  } catch { /* no controller support */ }
  return 0;
}
const downBtn = () => { const r = Math.min(104, U.W * 0.26); return { x: 14, y: U.H - r - 16, w: r, h: r }; };
const upBtn = () => { const r = Math.min(104, U.W * 0.26); return { x: U.W - r - 14, y: U.H - r - 16, w: r, h: r }; };
const inside = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

export const fly = {
  enter(p) { if (p.site !== undefined) F.site = p.site; if (!adventureOpen()) F.site = 0; ready(); },
  cancel() { F.charging = false; F.charge = F.key = F.ctl = 0; },
  leave() { this.cancel(); hush(); },
  down(x, y) {
    if (F.phase === 'ready') { F.charging = true; F.charge = 0; }
    else if (F.phase === 'air') F.ctl = inside(downBtn(), x, y) ? -1 : 1;
    else if (F.t - F.landedAt > 0.7) ready();      // tap anywhere to go again
  },
  up() { if (F.phase === 'ready' && F.charging) { F.charging = false; doThrow(0.5 + 0.5 * Math.min(1, F.charge / 0.8)); } F.ctl = 0; },
  key(down, code) {
    if (code === 'Escape') { if (down) go('home'); return; }
    const dir = code === 'ArrowDown' || code === 'ArrowRight' ? -1 : 1;
    if (!down) { F.key = 0; if (F.phase === 'ready' && F.charging) this.up(); return; }
    if (F.phase === 'landed') ready();
    else if (F.phase === 'ready') { F.charging = true; F.charge = 0.5; }
    else F.key = dir;
  },
  update(dt) {
    F.t += dt;
    if (F.charging) F.charge += dt;
    F.lit = Math.max(0, F.lit - dt);
    for (const p of F.pops) p.life -= dt;
    F.pops = F.pops.filter(p => p.life > 0);
    const g = pad();
    if (F.phase === 'ready' && g === 1 && !F.charging) doThrow(0.85);
    if (F.phase === 'landed' && g === 1 && F.t - F.landedAt > 1) ready();
    if (F.phase !== 'air') return;
    const s = F.s, n = 4, ctl = F.ctl || F.key || g;
    for (let i = 0; i < n && !s.landed; i++) {
      const wasStall = s.stall > 0;
      step(s, dt / n, ctl, F.world);
      if (!wasStall && s.stall > 0) sfx.stall();
    }
    F.trail.push([s.x, s.y]); if (F.trail.length > 46) F.trail.shift();
    STARS.forEach((p, i) => {
      if (!F.got.has(i) && Math.hypot(p[0] - s.x, p[1] - s.y) < 2.8) {
        F.got.add(i); const c = ringColor(i);
        if (!F.colors.includes(c)) F.colors.push(c);
        sfx.star(F.got.size); F.pops.push({ x: p[0], y: p[1], c, life: 0.6 });
      }
    });
    if (adventureOpen()) LANTERNS.forEach((l, i) => {
      if (!S.lanterns[i] && Math.hypot(l.x - s.x, l.y - s.y) < 3.4) { S.lanterns[i] = 1; sfx.lantern(); F.lit = 1.2; save(); }
    });
    setWind(Math.hypot(s.vx, s.vy));
    if (s.landed) land();
  },
  draw() {
    const { W, H, t } = U, c = U.ctx, s = F.s, d = design(), open = adventureOpen();
    const cam = view(W, H, s.x, Math.max(s.y, ground(s.x) + 6));
    if (F.phase === 'landed') cam.y -= Math.min(190, H * 0.3) / cam.s;
    const lit = S.lanterns.filter(Boolean).length;
    drawSky(cam, t, open ? lit : 0, S.rainbowDone);
    drawWorld(cam, t, { open, flags: S.flags });
    STARS.forEach((p, i) => { if (!F.got.has(i) && (open || p[0] < GATE_X - 20)) drawRing(cam, p[0], p[1], ringColor(i), t, i); });
    for (const p of F.pops) {                        // a ring bursts into sparkles when the plane flies through
      const k = 1 - p.life / 0.6; c.strokeStyle = p.c; c.globalAlpha = 1 - k; c.lineWidth = 5;
      c.beginPath(); c.arc(sx(cam, p.x), sy(cam, p.y), cam.s * (1.6 + k * 4), 0, 7); c.stroke(); c.globalAlpha = 1;
    }
    if (open) LANTERNS.forEach((l, i) => drawLantern(cam, l, !!S.lanterns[i], t, i));
    drawTrail(cam, F.trail, t, F.colors);
    const size = Math.max(92, cam.s * 6.5);
    const px = sx(cam, s.x), py = sy(cam, s.y);
    if (F.phase !== 'ready') { c.fillStyle = 'rgba(10,25,50,0.25)'; c.beginPath(); c.ellipse(px, sy(cam, ground(s.x)) + 3, size * 0.3, size * 0.06, 0, 0, 7); c.fill(); }
    const wob = F.phase === 'air' ? Math.sin(t * 3) * 0.08 : 0;
    const back = F.charging ? Math.min(1, F.charge / 0.8) * size * 0.25 : 0;
    drawPlane(c, d, px - back, py - (F.phase === 'landed' ? size * 0.08 : 0), size, F.phase === 'landed' ? (s.hard ? -0.5 : 0.05) : s.th, wob, { glow: (d.colors || []).includes('glow') ? '#7dffb0' : null });
    if (F.phase === 'ready') { c.fillStyle = '#f2c9a0'; c.beginPath(); c.ellipse(px - back - size * 0.12, py + size * 0.16, size * 0.13, size * 0.09, -0.3, 0, 7); c.fill(); }
    drawSnow(cam, t);

    button({ x: 8, y: 8, w: 56, h: 56, icon: 'home', fn: () => go('home') });
    // the colours he has collected on this flight, as dots: the trail is the score
    F.colors.forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(W - 26 - i * 26, 34, 10, 0, 7); c.fill(); });
    if (F.lit > 0) { panel(W / 2 - 60, 76, 120, 64, C.dark, 20); icon('lantern', W / 2, 108, 40, C.sun); }

    if (F.phase === 'ready') {
      const bw = Math.min(320, W - 40);
      if (F.charging) { panel(W / 2 - bw / 2, H - 156, bw, 22, C.blue, 11); panel(W / 2 - bw / 2 + 3, H - 153, (bw - 6) * Math.min(1, F.charge / 0.8), 16, C.mint, 8); }
      button({ x: W / 2 - bw / 2, y: H - 122, w: bw, h: 104, icon: 'plane', active: true, glow: true, fn: () => doThrow(0.85) });
      if (open) button({ x: W - 96, y: 76, w: 88, h: 88, icon: F.site ? 'home' : 'moon', fn: () => { F.site = F.site ? 0 : 1; ready(); } });
    } else if (F.phase === 'air') {
      const ctl = F.ctl || F.key;
      for (const [b, dir] of [[downBtn(), -1], [upBtn(), 1]]) {      // two big arrows: down and up
        c.globalAlpha = ctl === dir ? 1 : 0.72; panel(b.x, b.y, b.w, b.h, ctl === dir ? C.mint : C.dark, b.w / 2);
        c.save(); c.translate(b.x + b.w / 2, b.y + b.h / 2); c.rotate(dir === 1 ? -Math.PI / 2 : Math.PI / 2); icon('next', 0, 0, b.w * 0.5, ctl === dir ? C.ink : C.white); c.restore(); c.globalAlpha = 1;
      }
      if (S.flights < 3) { const b = upBtn(); c.globalAlpha = 0.5 + 0.5 * pulse(3); icon('hand', b.x + b.w / 2, b.y - 34, 44, C.sun); c.globalAlpha = 1; }
      if (F.world.wall(s.x) > 0.2) { panel(W / 2 - 80, 76, 160, 64, C.dark, 20); icon('lock', W / 2 - 36, 108, 30, C.sun); icon('box', W / 2 + 30, 108, 36, C.mint); }
    } else {
      const pw = Math.min(W - 16, 520), px0 = (W - pw) / 2, py0 = H - 206;
      panel(px0, py0, pw, 198, C.dark, 24);
      if (F.newBest) icon('star', px0 + 34, py0 + 30, 34, C.sun);
      fit(F.newBest ? 'New best flight!' : F.cheer, W / 2, py0 + 30, pw - 110, 22, F.newBest ? C.sun : C.white);
      const bw = (pw - 40) / 3;
      fit((F.reward ? F.reward + '  ' : '') + 'Go fly a paper plane!', W / 2, py0 + 61, pw - 16, 18, C.mint);
      button({ x:px0+20+bw, y:py0+82, w:bw, h:104, icon:'book', label:'Kit', color:C.sun, fn:()=>go('kit') });
      button({ x: px0 + 12, y: py0 + 82, w: bw, h: 104, icon: 'again', active: true, glow: true, fn: ready });
      button({ x: px0 + 28 + bw * 2, y: py0 + 82, w: bw, h: 104, icon: 'brush', color: C.sun, fn: () => go('studio') });
    }
  },
};
