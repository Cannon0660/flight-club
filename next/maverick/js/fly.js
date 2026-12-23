// Rainbow Valley free flight. One control: hold to lift the nose, let go to glide.
import { S, save, design, adventureOpen } from './save.js';
import { launch, step, SHAPES } from './flight.js';
import { makeWorld, LAUNCH, LAUNCH2, STARS, LANTERNS, GATE_X, air, ground } from './world.js';
import { view, sx, sy, drawSky, drawWorld, drawLantern, drawStar, drawSnow, drawTrail } from './scene.js';
import { drawPlane } from './plane.js';
import { U, C, button, panel, text, fit, icon, pulse } from './ui.js';
import { app, go, checkExperiments, celebrate, FAR_X, WARM_GOAL, CONFIG } from './app.js';
import { sfx, setWind, hush } from './audio.js';

const F = { phase: 'ready', site: 0, s: null, hold: false, charge: 0, charging: false, trail: [], got: new Set(), world: null, warm: 0, lit: 0, cheer: '', newBest: false, t: 0, caught: 0, shake: 0 };
const start = () => (F.site === 1 && adventureOpen() ? LAUNCH2 : LAUNCH);

function ready() {
  F.phase = 'ready'; F.hold = false; F.charge = 0; F.charging = false; F.trail = []; F.got = new Set(); F.warm = 0; F.caught = 0; F.newBest = false;
  F.world = makeWorld(adventureOpen());
  const L = start();
  F.s = launch(design().shape, L.x, L.y + 1.5, 0.8); F.s.vx = F.s.vy = 0; F.s.th = 0.2;
}
function doThrow(power) {
  const L = start();
  F.s = launch(design().shape, L.x, L.y + 1.5, power);
  F.phase = 'air'; F.hold = false; sfx.throw();
}
function land() {
  const d = design(), x = F.s.x;
  F.phase = 'landed'; hush(); F.s.hard ? sfx.boing() : sfx.land();
  S.flights++;
  const fromHill = !(F.site === 1 && adventureOpen());
  if (fromHill) {
    F.newBest = x > S.best + 0.5; if (F.newBest) S.best = x;
    S.flags = [...S.flags.filter(f => !(f.best && F.newBest)), { x, best: F.newBest }].slice(-6);
  }
  if (d.strokes > 0) S.exp.painted = true;
  if ((d.colors || []).length >= 3 && d.strokes > 0) S.exp.colors = true;
  if (!S.exp.shapesFlown.includes(d.shape)) S.exp.shapesFlown.push(d.shape);
  if (fromHill && x >= FAR_X) S.exp.far = true;
  if (F.warm >= WARM_GOAL) S.exp.warm = true;
  S.exp.stars += F.caught;
  F.cheer = CONFIG.cheers[S.flights % CONFIG.cheers.length];
  if (F.newBest || F.caught >= 3) sfx.cheer();
  checkExperiments();
  if (!S.rainbowDone && S.lanterns.every(Boolean)) {
    S.rainbowDone = true; if (!S.collectibles.includes('rainbow')) S.collectibles.push('rainbow');
    celebrate({ icon: 'heart', title: 'You lit the rainbow!', sub: 'Rainbow Wings are in Our Fleet.' });
  }
  save();
}

export const fly = {
  enter(p) { if (p.site !== undefined) F.site = p.site; if (!adventureOpen()) F.site = 0; ready(); },
  leave() { hush(); },
  down() { if (F.phase === 'ready') { F.charging = true; F.charge = 0; } else if (F.phase === 'air') F.hold = true; },
  up() { if (F.phase === 'ready' && F.charging) { F.charging = false; doThrow(0.45 + 0.55 * Math.min(1, F.charge / 0.8)); } F.hold = false; },
  key(down, code) {
    if (code === 'Escape') { if (down) go('home'); return; }
    if (down) { if (F.phase === 'landed') ready(); else this.down(); } else this.up();
  },
  update(dt) {
    F.t += dt;
    if (F.charging) F.charge += dt;
    F.lit = Math.max(0, F.lit - dt);
    if (F.phase !== 'air') return;
    const s = F.s, n = 4;
    for (let i = 0; i < n && !s.landed; i++) {
      const y0 = s.y, lifting = air(s.x, s.y) > 0.8;
      const wasStall = s.stall > 0;
      step(s, dt / n, F.hold, F.world);
      if (lifting && s.y > y0) F.warm += s.y - y0;
      if (!wasStall && s.stall > 0) sfx.stall();
    }
    F.trail.push([s.x, s.y]); if (F.trail.length > 42) F.trail.shift();
    STARS.forEach((p, i) => {
      if (!F.got.has(i) && Math.hypot(p[0] - s.x, p[1] - s.y) < 2.4) { F.got.add(i); F.caught++; sfx.star(F.caught); }
    });
    if (adventureOpen()) LANTERNS.forEach((l, i) => {
      if (!S.lanterns[i] && Math.hypot(l.x - s.x, l.y - s.y) < 3.2) { S.lanterns[i] = 1; sfx.lantern(); F.lit = 1.2; save(); }
    });
    setWind(Math.hypot(s.vx, s.vy));
    if (s.landed) land();
  },
  draw() {
    const { W, H, t } = U, c = U.ctx, s = F.s, d = design(), open = adventureOpen();
    const cam = view(W, H, s.x, Math.max(s.y, ground(s.x) + 6));
    if (F.phase === 'landed') cam.y -= Math.min(190, H * 0.3) / cam.s;      // lift the view so the result card does not hide the plane
    const lit = S.lanterns.filter(Boolean).length;
    drawSky(cam, t, open ? lit : 0, S.rainbowDone);
    drawWorld(cam, t, { open, flags: S.flags });
    STARS.forEach((p, i) => { if (!F.got.has(i) && (open || p[0] < GATE_X - 20)) drawStar(cam, p[0], p[1], t, i); });
    if (open) LANTERNS.forEach((l, i) => drawLantern(cam, l, !!S.lanterns[i], t, i));
    drawTrail(cam, F.trail, t);
    const size = Math.max(84, cam.s * 6.5);
    const px = sx(cam, s.x), py = sy(cam, s.y);
    if (F.phase !== 'ready') { c.fillStyle = 'rgba(10,25,50,0.25)'; c.beginPath(); c.ellipse(sx(cam, s.x), sy(cam, ground(s.x)) + 3, size * 0.3, size * 0.06, 0, 0, 7); c.fill(); }
    const wob = F.phase === 'air' ? Math.sin(t * 3) * 0.08 : 0;
    const back = F.charging ? Math.min(1, F.charge / 0.8) * size * 0.25 : 0;
    drawPlane(c, d, px - back, py - (F.phase === 'landed' ? size * 0.08 : 0), size, F.phase === 'landed' ? (s.hard ? -0.5 : 0.05) : s.th, wob, { glow: (d.colors || []).includes('glow') ? '#7dffb0' : null });
    if (F.phase === 'ready') {         // the hand that holds the plane
      c.fillStyle = '#f2c9a0'; c.beginPath(); c.ellipse(px - back - size * 0.12, py + size * 0.16, size * 0.13, size * 0.09, -0.3, 0, 7); c.fill();
    }
    drawSnow(cam, t);

    // heads-up: stars caught on this flight, lanterns when the adventure is open
    button({ x: 8, y: 8, w: 56, h: 56, icon: 'back', fn: () => go('home') });
    panel(W - 118, 8, 110, 56, C.dark, 18); icon('star', W - 92, 36, 28, C.sun); text(String(F.caught), W - 68, 37, 24, C.white);
    if (open) { panel(W - 236, 8, 110, 56, C.dark, 18); icon('lantern', W - 210, 36, 28, C.sun); text(lit + '/7', W - 190, 37, 22, C.white); }
    if (F.lit > 0) { panel(W / 2 - 150, 78, 300, 56, C.dark, 18); fit('Lantern lit!', W / 2, 106, 280, 24, C.sun); }

    if (F.phase === 'ready') {
      const bw = Math.min(300, W - 40);
      if (F.charging) { panel(W / 2 - bw / 2, H - 150, bw, 22, C.blue, 11); panel(W / 2 - bw / 2 + 3, H - 147, (bw - 6) * Math.min(1, F.charge / 0.8), 16, C.mint, 8); }
      button({ x: W / 2 - bw / 2, y: H - 112, w: bw, h: 88, icon: 'plane', label: 'Fly', active: true, glow: true, fn: () => doThrow(0.82) });
      if (open) button({ x: W - 96, y: 76, w: 88, h: 88, icon: F.site ? 'home' : 'moon', label: F.site ? 'Valley' : 'Moon', small: true, fn: () => { F.site = F.site ? 0 : 1; ready(); } });
    } else if (F.phase === 'air') {
      if (S.flights < 4) {             // show the one control with a picture, not a sentence
        const a = 0.55 + 0.45 * pulse(3);
        c.globalAlpha = a; panel(W / 2 - 120, H - 108, 240, 84, C.dark, 22); icon('hand', W / 2 - 74, H - 66, 44, F.hold ? C.mint : C.white); icon('plane', W / 2 + 6, H - 70 - (F.hold ? 12 : 0), 40, C.sun); fit('Hold: up', W / 2 + 70, H - 44, 96, 16, C.white); c.globalAlpha = 1;
      }
      if (F.world.wall(s.x) > 0.2) { panel(W / 2 - 150, 78, 300, 56, C.dark, 18); icon('lock', W / 2 - 118, 106, 26, C.sun); icon('flask', W / 2 - 80, 106, 26, C.mint); fit(S.expDone.length + ' / 3', W / 2 + 30, 106, 160, 22, C.white); }
    } else {
      const pw = Math.min(W - 16, 520), px0 = (W - pw) / 2, py0 = H - 196;
      panel(px0, py0, pw, 188, C.dark, 24);
      if (F.newBest) icon('star', px0 + 34, py0 + 34, 34, C.sun);
      fit(F.newBest ? 'New best flight!' : F.cheer, W / 2, py0 + 34, pw - 110, 24, F.newBest ? C.sun : C.white);
      const bw = (pw - 48) / 3;
      button({ x: px0 + 12, y: py0 + 68, w: bw, h: 108, icon: 'again', label: 'Again', active: true, glow: true, fn: ready });
      button({ x: px0 + 24 + bw, y: py0 + 68, w: bw, h: 108, icon: 'brush', label: 'Paint', glow: S.flights <= 2 && !S.exp.painted, fn: () => go('studio') });
      button({ x: px0 + 36 + bw * 2, y: py0 + 68, w: bw, h: 108, icon: 'home', label: 'Valley', fn: () => go('home') });
    }
  },
};
