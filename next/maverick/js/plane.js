// The paper plane: its outline, its painted paper, and how it is drawn in the air.
// The painting IS the plane. The flat painted sheet is mapped onto two wing panels.
export const TW = 384, TH = 240;      // size of the painted sheet

// Half outlines, nose to tail. Each point is [along 0..1 (tail to nose), out 0..1 (centre to wing tip)].
export const OUTLINES = {
  dart:   [[1, 0], [0.04, 0.62], [0, 0.62], [0.06, 0]],
  glider: [[0.92, 0], [0.7, 0.3], [0.52, 1], [0.3, 1], [0.2, 0.34], [0, 0.3], [0.03, 0]],
  stunt:  [[0.86, 0], [0.8, 0.26], [0.42, 0.9], [0.1, 0.96], [0, 0.72], [0.08, 0]],
  arrow:  [[1, 0], [0.42, 0.5], [0.3, 0.98], [0.02, 0.98], [0.2, 0.42], [0.1, 0]],
};
export const SPAN = { dart: 0.62, glider: 1.05, stunt: 0.9, arrow: 0.8 };   // half span as a share of length

const sx = a => 10 + a * (TW - 20);
const sy = (o, side) => TH / 2 + side * o * (TH / 2 - 8);
export function outlinePath(ctx, shape) {
  const pts = OUTLINES[shape] || OUTLINES.dart;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(sx(p[0]), sy(p[1], -1)) : ctx.moveTo(sx(p[0]), sy(p[1], -1))));
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(sx(pts[i][0]), sy(pts[i][1], 1));
  ctx.closePath();
}

const cache = new Map();   // design id -> { paint, tex, stamp }
export function sheet(d) {
  let c = cache.get(d.id);
  if (!c) {
    c = { paint: document.createElement('canvas'), tex: document.createElement('canvas'), dirty: true, ready: true };
    c.paint.width = c.tex.width = TW; c.paint.height = c.tex.height = TH;
    cache.set(d.id, c);
    if (d.tex) {
      c.ready = false;
      const img = new Image();
      img.onload = () => { c.paint.getContext('2d').drawImage(img, 0, 0); c.dirty = true; c.ready = true; };
      img.onerror = () => { c.ready = true; };
      img.src = d.tex;
    }
  }
  return c;
}
export function forget(id) { cache.delete(id); }
export function touch(d) { sheet(d).dirty = true; }
export function texture(d) {
  const c = sheet(d);
  if (c.dirty) {
    const g = c.tex.getContext('2d');
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = d.paper || '#f7f3ea'; g.fillRect(0, 0, TW, TH);
    g.drawImage(c.paint, 0, 0);
    c.dirty = false;
  }
  return c.tex;
}
export function keep(d) { try { d.tex = sheet(d).paint.toDataURL('image/png'); } catch { /* keep the old picture */ } }

// A ready-made first plane with swirls and stars, so the very first flight already looks special.
export function starter(d) {
  const g = sheet(d).paint.getContext('2d');
  const cols = ['#e8433f', '#22b8b0', '#8b55d9', '#f5b82e'];
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    cols.forEach((c, i) => {
      g.strokeStyle = c; g.lineWidth = 15 - i * 2;
      g.beginPath();
      for (let t = 0; t <= 1; t += 0.04) {
        const x = 40 + t * 300, y = TH / 2 + side * (18 + i * 17 + Math.sin(t * 7 + i * 1.3) * 12) * (1 - t * 0.72);
        t ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    });
    for (const [x, o] of [[70, 80], [150, 62], [230, 30]]) star(g, x, TH / 2 + side * o, 9, '#f5b82e');
  }
  d.colors = []; d.strokes = 0; touch(d);     // the starter art does not count as his own colours
}
export function star(g, x, y, r, color, points = 5) {
  g.fillStyle = color; g.beginPath();
  for (let k = 0; k < points * 2; k++) {
    const a = -Math.PI / 2 + k * Math.PI / points, rr = k % 2 ? r * 0.45 : r;
    k ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}

function tri(ctx, img, s, d) {
  const [x0, y0, x1, y1, x2, y2] = s, [u0, v0, u1, v1, u2, v2] = d;
  const den = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1);
  if (Math.abs(den) < 1e-6) return;
  const a = (u0 * (y1 - y2) + u1 * (y2 - y0) + u2 * (y0 - y1)) / den;
  const b = (v0 * (y1 - y2) + v1 * (y2 - y0) + v2 * (y0 - y1)) / den;
  const c = (u0 * (x2 - x1) + u1 * (x0 - x2) + u2 * (x1 - x0)) / den;
  const e = (v0 * (x2 - x1) + v1 * (x0 - x2) + v2 * (x1 - x0)) / den;
  const f = (u0 * (x1 * y2 - x2 * y1) + u1 * (x2 * y0 - x0 * y2) + u2 * (x0 * y1 - x1 * y0)) / den;
  const h = (v0 * (x1 * y2 - x2 * y1) + v1 * (x2 * y0 - x0 * y2) + v2 * (x0 * y1 - x1 * y0)) / den;
  const mx = (u0 + u1 + u2) / 3, my = (v0 + v1 + v2) / 3, grow = (u, m) => u + Math.sign(u - m) * 0.7;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(grow(u0, mx), grow(v0, my)); ctx.lineTo(grow(u1, mx), grow(v1, my)); ctx.lineTo(grow(u2, mx), grow(v2, my));
  ctx.closePath(); ctx.clip();
  ctx.transform(a, b, c, e, f, h);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

// Draw the plane at (cx, cy), "size" pixels long, nose up by "pitch", rolled by "roll".
// The camera looks from the side and a little from above, so both painted wings show.
export function drawPlane(ctx, d, cx, cy, size, pitch = 0, roll = 0, opt = {}) {
  const shape = OUTLINES[d.shape] ? d.shape : 'dart';
  const pts = OUTLINES[shape], half = SPAN[shape] * 0.5;
  const tex = texture(d);
  const yaw = opt.yaw ?? -0.42, elev = opt.elev ?? 0.62, dih = 0.2;
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), ce = Math.cos(elev), se = Math.sin(elev);
  const P = (a, o, side, drop = 0) => {
    let X = a - 0.45, Y = side * o * half, Z = Math.abs(o) * half * dih - drop;
    let y2 = Y * cr - Z * sr, z2 = Y * sr + Z * cr; Y = y2; Z = z2;      // roll about the nose line
    let x2 = X * cp - Z * sp; z2 = X * sp + Z * cp; X = x2; Z = z2;       // pitch
    x2 = X * cyw - Y * syw; y2 = X * syw + Y * cyw; X = x2; Y = y2;       // look a little from the front
    return [cx + X * size, cy - (Y * se + Z * ce) * size, Y * ce - Z * se];
  };
  const wing = side => {
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      const A = P(p[0], p[1], side), B = P(q[0], q[1], side), C = P(q[0], 0, side), D = P(p[0], 0, side);
      const sA = [sx(p[0]), sy(p[1], -side)], sB = [sx(q[0]), sy(q[1], -side)], sC = [sx(q[0]), TH / 2], sD = [sx(p[0]), TH / 2];
      tri(ctx, tex, [...sA, ...sB, ...sC], [A[0], A[1], B[0], B[1], C[0], C[1]]);
      tri(ctx, tex, [...sA, ...sC, ...sD], [A[0], A[1], C[0], C[1], D[0], D[1]]);
    }
    ctx.beginPath();
    pts.forEach((p, i) => { const a = P(p[0], p[1], side); i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1]); });
    const n = P(pts[pts.length - 1][0], 0, side), m = P(pts[0][0], 0, side);
    ctx.lineTo(n[0], n[1]); ctx.lineTo(m[0], m[1]); ctx.closePath();
  };
  const nose = pts[0][0], tail = pts[pts.length - 1][0];
  const keel = () => {
    const a = P(nose, 0, 0), b = P(tail, 0, 0), c = P(tail + 0.02, 0, 0, 0.16), e = P(nose - 0.3, 0, 0, 0.1);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(e[0], e[1]); ctx.closePath();
    ctx.fillStyle = opt.keel || '#cfd6e2'; ctx.fill();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  if (opt.glow) { ctx.shadowColor = opt.glow; ctx.shadowBlur = size * 0.18; }
  wing(1); ctx.fillStyle = 'rgba(16,41,64,0.20)'; ctx.fill();           // far wing sits in a little shade
  ctx.shadowBlur = 0;
  keel();
  wing(-1); ctx.strokeStyle = 'rgba(16,41,64,0.25)'; ctx.lineWidth = Math.max(1, size * 0.008); ctx.stroke();
  const a = P(nose, 0, 0), b = P(tail, 0, 0);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = 'rgba(16,41,64,0.35)'; ctx.lineWidth = Math.max(1, size * 0.012); ctx.stroke();
  ctx.restore();
}

// The flat sheet seen from above, for the studio and for fleet cards.
export function drawFlat(ctx, d, x, y, w, h) {
  const k = Math.min(w / TW, h / TH), ox = x + (w - TW * k) / 2, oy = y + (h - TH * k) / 2;
  ctx.save();
  ctx.translate(ox, oy); ctx.scale(k, k);
  outlinePath(ctx, d.shape); ctx.save(); ctx.clip();
  ctx.drawImage(texture(d), 0, 0);
  ctx.restore();
  ctx.strokeStyle = 'rgba(16,41,64,0.55)'; ctx.lineWidth = 2 / k; ctx.stroke();
  ctx.setLineDash([8 / k, 8 / k]); ctx.beginPath(); ctx.moveTo(8, TH / 2); ctx.lineTo(TW - 8, TH / 2);
  ctx.strokeStyle = 'rgba(16,41,64,0.3)'; ctx.stroke();
  ctx.restore();
  return { k, ox, oy };
}
