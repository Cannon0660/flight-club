// Draws Rainbow Valley: a winter night with a full moon, a lit village and a rainbow that grows.
// The look follows Maverick's poster. Everything is drawn; no picture files.
import { ground, UPDRAFTS, HOUSES, LANTERNS, GATE_X, WORLD_END, LAUNCH, LAUNCH2 } from './world.js';
import { C, U } from './ui.js';
import { star } from './plane.js';
import { ART, cover } from './art.js';

const rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const LIGHTS = ['#ff5a4d', '#ffd23f', '#4ddc7a', '#3fc8f0', '#b06bff'];
export const RAINBOW = LANTERNS.map(l => l.color);

// cam: { x, y, s } — world point at the screen centre-left and pixels per metre.
export function view(W, H, fx, fy) {
  const tall = H > W;                // a phone held upright: zoom in and lift the snow line clear of the buttons
  const s = Math.max(7.5, Math.min(W / (tall ? 30 : 46), H / 30));
  const visH = H / s;
  const y = Math.max(visH * (tall ? 0.2 : 0.36), Math.min(fy, 70));
  return { s, x: fx - (W * 0.34) / s, y, W, H, top: y + visH * 0.56 };
}
export const sx = (cam, x) => (x - cam.x) * cam.s;
export const sy = (cam, y) => cam.H * 0.56 - (y - cam.y) * cam.s;

export function drawSky(cam, t, lit = 0, done = false) {
  const c = U.ctx, { W, H } = cam;
  if (ART.valley.ok) {               // the painted backdrop drifts slowly as the plane crosses the valley
    cover(c, ART.valley, W, H, (cam.x + 30) / (WORLD_END + 30), 1.12);
    rainbow(cam, t, lit, done);
    return;
  }
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#060b24'); g.addColorStop(0.55, '#12265a'); g.addColorStop(1, '#274a86');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const x = (rnd(i) * 1.6 * W - cam.x * 0.6 + 1e5 * W) % (W * 1.6) - W * 0.3, y = rnd(i + 200) * H * 0.7;
    c.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * (0.6 + rnd(i + 9)) + i));
    c.fillStyle = '#fff'; c.fillRect(x, y, 1.6 + rnd(i + 5) * 1.6, 1.6 + rnd(i + 5) * 1.6);
  }
  c.globalAlpha = 1;
  // aurora ribbons
  for (let k = 0; k < 3; k++) {
    c.beginPath();
    for (let x = 0; x <= W; x += 24) { const y = H * (0.2 + k * 0.07) + Math.sin(x * 0.006 + t * 0.25 + k * 2 + cam.x * 0.004) * H * 0.05; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.strokeStyle = ['rgba(111,243,205,0.10)', 'rgba(120,140,255,0.10)', 'rgba(200,110,255,0.08)'][k]; c.lineWidth = H * 0.07; c.stroke();
  }
  // the full moon
  const mx = W * 0.8 - cam.x * 0.25, my = H * 0.17, mr = Math.min(W, H) * 0.1;
  const mxx = ((mx % (W * 1.8)) + W * 1.8) % (W * 1.8) - W * 0.2;
  const halo = c.createRadialGradient(mxx, my, mr * 0.6, mxx, my, mr * 3);
  halo.addColorStop(0, 'rgba(210,225,255,0.35)'); halo.addColorStop(1, 'rgba(210,225,255,0)');
  c.fillStyle = halo; c.fillRect(mxx - mr * 3, my - mr * 3, mr * 6, mr * 6);
  c.fillStyle = '#eef1f7'; c.beginPath(); c.arc(mxx, my, mr, 0, 7); c.fill();
  c.fillStyle = 'rgba(150,165,195,0.45)';
  for (const [a, b, q] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.16], [0.35, -0.35, 0.12], [-0.2, 0.4, 0.1]]) { c.beginPath(); c.arc(mxx + a * mr, my + b * mr, q * mr, 0, 7); c.fill(); }
  rainbow(cam, t, lit, done);
}
// the rainbow: one band for every lantern that is lit
function rainbow(cam, t, lit, done) {
  const c = U.ctx, { W, H } = cam;
  if (lit > 0) {
    const cx = W * 0.5 - cam.x * 0.4 % 1, cy = H * 0.9, R = Math.max(W, H) * 0.62, bw = Math.max(5, H * 0.014);
    for (let i = 0; i < 7; i++) {
      if (!done && i >= lit) break;
      c.beginPath(); c.arc(cx, cy, R - i * bw, Math.PI, 0);
      c.strokeStyle = RAINBOW[i]; c.globalAlpha = (done ? 0.5 : 0.36) + 0.08 * Math.sin(t * 2 + i); c.lineWidth = bw; c.stroke();
    }
    c.globalAlpha = 1;
  }
}

function ridge(cam, par, base, amp, color, seed) {
  const c = U.ctx, { W, H } = cam;
  c.beginPath(); c.moveTo(0, H);
  for (let px = 0; px <= W + 20; px += 20) {
    const wx = px + cam.x * cam.s * par;
    const y = H * base - (Math.sin(wx * 0.004 + seed) * 0.5 + Math.sin(wx * 0.011 + seed * 2) * 0.3 + Math.sin(wx * 0.027 + seed * 3) * 0.2) * H * amp - (cam.y - 12) * cam.s * par * -0.3;
    c.lineTo(px, y);
  }
  c.lineTo(W, H); c.closePath(); c.fillStyle = color; c.fill();
}

function pine(c, x, y, h, lights, t, i) {
  c.fillStyle = '#0e2a3c';
  for (let k = 0; k < 3; k++) { const w = h * (0.42 - k * 0.1), yy = y - h * (0.18 + k * 0.26); c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - h * 0.42); c.lineTo(x + w, yy); c.closePath(); c.fill(); }
  c.fillStyle = 'rgba(235,244,255,0.85)';
  for (let k = 0; k < 3; k++) { const w = h * (0.2 - k * 0.05), yy = y - h * (0.5 + k * 0.26); c.beginPath(); c.moveTo(x - w, yy + h * 0.1); c.lineTo(x, yy - h * 0.1); c.lineTo(x + w, yy + h * 0.1); c.closePath(); c.fill(); }
  if (lights) for (let k = 0; k < 6; k++) {
    const yy = y - h * (0.2 + rnd(i * 7 + k) * 0.6), w = h * 0.3 * (1 - (y - yy) / h);
    c.fillStyle = LIGHTS[(i + k) % 5]; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3 + k + i);
    c.beginPath(); c.arc(x + (rnd(i * 3 + k) - 0.5) * 2 * w, yy, Math.max(1.5, h * 0.035), 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}

export function drawWorld(cam, t, st) {
  const c = U.ctx, { W, H, s } = cam;
  if (!ART.valley.ok) {               // placeholder mountains until the painted backdrop arrives
    ridge(cam, 0.08, 0.62, 0.2, '#1b2f5e', 1.3);
    ridge(cam, 0.18, 0.7, 0.14, '#162a52', 4.1);
    ridge(cam, 0.4, 0.8, 0.07, '#10223f', 7.7);
  }
  const x0 = cam.x - 4, x1 = cam.x + W / s + 4;
  // warm air: soft rising light so a child can see where the air lifts
  for (const u of UPDRAFTS) {
    if (u.x < x0 - 20 || u.x > x1 + 20) continue;
    const bx = sx(cam, u.x), by = sy(cam, ground(u.x) + (u.kind === 'chimney' ? 7 : 1)), ty = sy(cam, u.top);
    const g = c.createLinearGradient(0, by, 0, ty);
    const col = u.kind === 'vent' ? '160,120,255' : '255,196,110';
    g.addColorStop(0, `rgba(${col},0.30)`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(bx - u.w * s * 0.45, by); c.lineTo(bx - u.w * s * 0.9, ty); c.lineTo(bx + u.w * s * 0.9, ty); c.lineTo(bx + u.w * s * 0.45, by); c.closePath(); c.fill();
    for (let k = 0; k < 7; k++) {
      const p = (t * 0.35 + k / 7) % 1, yy = by + (ty - by) * p, xx = bx + Math.sin(p * 9 + k * 2) * u.w * s * 0.5 * (0.4 + p);
      c.globalAlpha = (1 - p) * 0.8; c.fillStyle = u.kind === 'vent' ? '#c9a8ff' : '#ffe0a8';
      c.beginPath(); c.moveTo(xx, yy - 5); c.lineTo(xx - 5, yy + 3); c.lineTo(xx + 5, yy + 3); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }
  // far pines behind the snow line
  for (let i = Math.floor(x0 / 7); i < x1 / 7; i++) {
    const x = i * 7 + rnd(i) * 4; if (x < 8) continue;
    pine(c, sx(cam, x), sy(cam, ground(x)) + 2, (3.4 + rnd(i + 50) * 3.2) * s * 0.8, false, t, i);
  }
  // the snow
  c.beginPath(); c.moveTo(0, H);
  for (let px = -10; px <= W + 10; px += 10) c.lineTo(px, sy(cam, ground(cam.x + px / s)));
  c.lineTo(W, H); c.closePath();
  const sg = c.createLinearGradient(0, H * 0.5, 0, H);
  sg.addColorStop(0, '#dfeafc'); sg.addColorStop(1, '#8fa9d8');
  c.fillStyle = sg; c.fill();
  // the frozen lake
  if (x1 > 190 && x0 < 240) { c.fillStyle = 'rgba(120,190,235,0.75)'; c.beginPath(); c.ellipse(sx(cam, 215), sy(cam, 0.3), 24 * s, 0.9 * s, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(cam, 203), sy(cam, 0.35)); c.lineTo(sx(cam, 212), sy(cam, 0.15)); c.stroke(); }
  // houses with warm windows
  for (const h of HOUSES) {
    if (h.x < x0 - 12 || h.x > x1 + 12) continue;
    const bx = sx(cam, h.x), by = sy(cam, ground(h.x)) + 3, w = h.w * s, hh = h.h * s * 0.6;
    c.fillStyle = h.wall; c.fillRect(bx - w / 2, by - hh, w, hh);
    c.fillStyle = h.roof; c.beginPath(); c.moveTo(bx - w * 0.62, by - hh); c.lineTo(bx, by - hh - w * 0.42); c.lineTo(bx + w * 0.62, by - hh); c.closePath(); c.fill();
    c.fillStyle = '#5b3a2a'; c.fillRect(bx + w * 0.18, by - hh - w * 0.42, w * 0.13, w * 0.3);
    c.fillStyle = '#ffd98a'; c.shadowColor = '#ffb84d'; c.shadowBlur = 12;
    c.fillRect(bx - w * 0.32, by - hh * 0.72, w * 0.2, hh * 0.34); c.fillRect(bx + w * 0.12, by - hh * 0.72, w * 0.2, hh * 0.34);
    c.shadowBlur = 0;
  }
  // campfires and glowing vents
  for (const u of UPDRAFTS) {
    if (u.kind === 'chimney' || u.x < x0 - 6 || u.x > x1 + 6) continue;
    const bx = sx(cam, u.x), by = sy(cam, ground(u.x));
    c.fillStyle = u.kind === 'vent' ? '#b98cff' : '#ff9a3d'; c.shadowColor = c.fillStyle; c.shadowBlur = 18;
    c.beginPath(); c.moveTo(bx - s * 1.1, by); c.quadraticCurveTo(bx + Math.sin(t * 9) * s * 0.3, by - s * (2.4 + Math.sin(t * 7) * 0.4), bx + s * 1.1, by); c.closePath(); c.fill();
    c.shadowBlur = 0;
  }
  // near pines with Christmas lights
  for (let i = Math.floor(x0 / 13); i < x1 / 13; i++) {
    const x = i * 13 + rnd(i + 99) * 7; if (x < 10 || HOUSES.some(h => Math.abs(h.x - x) < h.w * 0.7) || (x > 188 && x < 242)) continue;
    pine(c, sx(cam, x), sy(cam, ground(x)) + 4, (4.5 + rnd(i + 20) * 3.5) * s, rnd(i + 4) > 0.35, t, i);
  }
  // launch hill flag pole and the Moon Gate
  for (const L of [LAUNCH, LAUNCH2]) {
    if (L === LAUNCH2 && !st.open) continue;
    const bx = sx(cam, L.x - 1.2), by = sy(cam, ground(L.x - 1.2));
    c.fillStyle = '#6b4a34'; c.fillRect(bx - 3, sy(cam, L.y + 0.6), 6, by - sy(cam, L.y + 0.6));
    c.fillStyle = '#8a6244'; c.fillRect(bx - s * 1.6, sy(cam, L.y + 0.6), s * 3.2, 5);
  }
  if (x1 > GATE_X - 12 && x0 < GATE_X + 12) {
    const bx = sx(cam, GATE_X), by = sy(cam, ground(GATE_X)), gh = 15 * s, gw = 6.5 * s;
    c.lineWidth = Math.max(6, s * 0.9); c.strokeStyle = st.open ? '#ffe9a8' : '#6d7fa8';
    c.shadowColor = st.open ? '#ffd76a' : 'transparent'; c.shadowBlur = st.open ? 24 : 0;
    c.beginPath(); c.moveTo(bx - gw, by); c.lineTo(bx - gw, by - gh * 0.6); c.arc(bx, by - gh * 0.6, gw, Math.PI, 0); c.lineTo(bx + gw, by); c.stroke();
    c.shadowBlur = 0;
    if (!st.open) {       // a sleepy cloud fills the gate until three experiments are done
      c.fillStyle = 'rgba(214,226,246,0.94)';
      for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(bx + (rnd(k) - 0.5) * gw * 2.6, by - gh * (0.15 + rnd(k + 3) * 0.8), gw * (0.55 + rnd(k + 8) * 0.4) + Math.sin(t + k) * 3, 0, 7); c.fill(); }
    }
  }
  // landing flags from earlier flights
  for (const f of st.flags || []) {
    if (f.x < x0 || f.x > x1) continue;
    const bx = sx(cam, f.x), by = sy(cam, ground(f.x));
    c.strokeStyle = '#f6fbff'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by - 3.2 * s); c.stroke();
    c.fillStyle = f.best ? C.sun : C.mint; c.beginPath(); c.moveTo(bx, by - 3.2 * s); c.lineTo(bx + 1.8 * s, by - 2.6 * s); c.lineTo(bx, by - 2 * s); c.closePath(); c.fill();
  }
}

export function drawLantern(cam, l, lit, t, i) {
  const c = U.ctx, x = sx(cam, l.x), y = sy(cam, l.y) + Math.sin(t * 1.5 + i) * 4, r = Math.max(15, cam.s * 1.7);
  if (lit) { const g = c.createRadialGradient(x, y, 2, x, y, r * 3.2); g.addColorStop(0, l.color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.55; c.fillStyle = g; c.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4); c.globalAlpha = 1; }
  else { c.strokeStyle = l.color; c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 4 + i); c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * 1.5, 0, 7); c.stroke(); c.globalAlpha = 1; }
  c.fillStyle = lit ? l.color : '#3a4868';
  c.fillRect(x - r * 0.3, y - r * 1.05, r * 0.6, r * 0.22);
  c.beginPath(); c.ellipse(x, y, r * 0.62, r * 0.82, 0, 0, 7); c.fill();
  c.fillRect(x - r * 0.3, y + r * 0.82, r * 0.6, r * 0.2);
  if (lit) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(x, y, r * 0.25, r * 0.42, 0, 0, 7); c.fill(); }
}
export function drawRing(cam, x, y, color, t, i) {
  const c = U.ctx, px = sx(cam, x), py = sy(cam, y) + Math.sin(t * 2 + i) * 3, r = Math.max(20, cam.s * 2.2);
  c.save(); c.shadowColor = color; c.shadowBlur = 16; c.strokeStyle = color; c.lineWidth = Math.max(5, r * 0.22);
  c.beginPath(); c.ellipse(px, py, r * 0.62, r * (1 + 0.06 * Math.sin(t * 4 + i)), 0, 0, 7); c.stroke();
  c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2; c.beginPath(); c.ellipse(px, py, r * 0.5, r * 0.86, 0, 0, 7); c.stroke();
  c.restore();
}
export function drawStar(cam, x, y, t, i) {
  const px = sx(cam, x), py = sy(cam, y) + Math.sin(t * 2 + i) * 3, r = Math.max(11, cam.s * 1.15);
  U.ctx.save(); U.ctx.shadowColor = C.sun; U.ctx.shadowBlur = 14;
  star(U.ctx, px, py, r * (1 + 0.12 * Math.sin(t * 5 + i)), C.sun);
  U.ctx.restore();
}
export function drawSnow(cam, t) {
  const c = U.ctx; c.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 46; i++) {
    const x = ((rnd(i + 300) * cam.W + t * (8 + rnd(i) * 14) - cam.x * cam.s * 0.7) % cam.W + cam.W) % cam.W;
    const y = (rnd(i + 400) * cam.H + t * (22 + rnd(i + 1) * 26)) % cam.H;
    c.beginPath(); c.arc(x, y, 1 + rnd(i + 2) * 1.8, 0, 7); c.fill();
  }
}
// The rainbow light trail behind the plane, as on the poster.
export function drawTrail(cam, trail, t, colors) {
  const c = U.ctx; if (trail.length < 3) return;
  c.lineCap = 'round';
  const cols = colors && colors.length ? colors : ['#f6fbff'], n = cols.length;   // a plain white trail until he flies through a ring
  for (let b = 0; b < n; b++) {
    const off = (b - (n - 1) / 2) * cam.s * 0.16;
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], p = trail[i], k = i / trail.length;
      c.strokeStyle = cols[b]; c.globalAlpha = k * 0.55; c.lineWidth = Math.max(2, cam.s * 0.2) * (0.4 + k);
      c.beginPath(); c.moveTo(sx(cam, a[0]), sy(cam, a[1]) + off * (1.6 - k)); c.lineTo(sx(cam, p[0]), sy(cam, p[1]) + off * (1.6 - k)); c.stroke();
    }
  }
  c.globalAlpha = 1;
}
export { WORLD_END };
