// The design studio. Pick a shape, paint the paper, name the plane, fly it.
import { S, save, design } from './save.js';
import { TW, TH, sheet, touch, keep, drawFlat, drawPlane, outlinePath, star, OUTLINES } from './plane.js';
import { SHAPES } from './flight.js';
import { U, C, button, panel, fit, icon, rr } from './ui.js';
import { go, newDesign, rollName, askName, EXPS, has } from './app.js';
import { sfx } from './audio.js';

const COLORS = [['red', '#e8433f'], ['orange', '#f59a23'], ['yellow', '#ffd23f'], ['green', '#3fbf6f'], ['teal', '#22b8b0'], ['blue', '#3f7fe8'], ['purple', '#8b55d9'], ['pink', '#f06ba8']];
const MATERIALS = [['glitter', '#f5c542'], ['rainbow', '#ff6ad5'], ['glow', '#7dffb0'], ['gold', '#d9a520']];
const STAMPS = ['star', 'heart', 'swirl', 'snow', 'moon'];
const T = { color: 'red', big: true, stamp: null, mirror: true, undo: [], last: null, map: null, page: 0, hue: 0, jig: 0, dirty: false };
const hex = id => (COLORS.find(c => c[0] === id) || MATERIALS.find(c => c[0] === id) || COLORS[0])[1];

function snapshot(d) {
  const g = sheet(d).paint.getContext('2d');
  try { T.undo.push({ img: g.getImageData(0, 0, TW, TH), paper: d.paper }); if (T.undo.length > 8) T.undo.shift(); } catch { /* no undo on this browser */ }
}
function undo(d) {
  const u = T.undo.pop(); if (!u) { sfx.no(); return; }
  sheet(d).paint.getContext('2d').putImageData(u.img, 0, 0); d.paper = u.paper; touch(d); commit(d);
}
function commit(d) { keep(d); clearTimeout(T.timer); T.timer = setTimeout(save, 700); }   // the write waits a moment so painting stays smooth
function used(d, id) { d.colors = d.colors || []; if (!d.colors.includes(id)) d.colors.push(id); d.strokes = (d.strokes || 0) + 1; }

function dab(g, x0, y0, x1, y1) {
  const w = T.big ? 26 : 12, id = T.color;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.shadowBlur = 0;
  if (id === 'rainbow') { T.hue = (T.hue + 9) % 360; g.strokeStyle = `hsl(${T.hue},95%,58%)`; }
  else if (id === 'glow') { g.strokeStyle = '#7dffb0'; g.shadowColor = '#7dffb0'; g.shadowBlur = 14; }
  else if (id === 'gold') { const gr = g.createLinearGradient(x0, y0 - w, x0, y0 + w); gr.addColorStop(0, '#fff1a8'); gr.addColorStop(0.5, '#d9a520'); gr.addColorStop(1, '#8a6410'); g.strokeStyle = gr; }
  else if (id === 'glitter') g.strokeStyle = 'rgba(245,197,66,0.5)';
  else g.strokeStyle = hex(id);
  if (x0 === x1 && y0 === y1) { g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x1, y1, w / 2, 0, 7); g.fill(); }   // a tap leaves a dot
  else { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.shadowBlur = 0;
  if (id === 'glitter' || id === 'gold') for (let i = 0; i < (id === 'gold' ? 2 : 6); i++) {
    g.fillStyle = id === 'gold' ? '#fffbe0' : ['#fff', '#ffe98a', '#ff9de0', '#9df0ff', '#f5c542'][Math.floor(Math.random() * 5)];
    const r = 1 + Math.random() * 2.4; g.beginPath(); g.arc(x1 + (Math.random() - 0.5) * w * 1.3, y1 + (Math.random() - 0.5) * w * 1.3, r, 0, 7); g.fill();
  }
}
function stampAt(g, x, y) {
  const r = T.big ? 26 : 16, col = T.color === 'rainbow' ? `hsl(${(T.hue += 47) % 360},95%,58%)` : hex(T.color);
  g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = r * 0.22; g.lineCap = 'round';
  if (T.stamp === 'star') star(g, x, y, r, col);
  else if (T.stamp === 'heart') { g.beginPath(); g.moveTo(x, y + r * 0.85); g.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.5, y - r * 1.2, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.5, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.85); g.fill(); }
  else if (T.stamp === 'swirl') { g.beginPath(); for (let a = 0; a < 10; a += 0.2) { const q = a / 10 * r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); }
  else if (T.stamp === 'snow') { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } }
  else { g.beginPath(); g.arc(x, y, r * 0.85, 0.6, Math.PI * 2 - 1.2); g.arc(x + r * 0.35, y - r * 0.2, r * 0.7, Math.PI * 2 - 1.75, 1.15, true); g.closePath(); g.fill(); }
  g.restore();
}
function paintTo(d, tx, ty, first) {
  const g = sheet(d).paint.getContext('2d');
  const sides = T.mirror ? [1, -1] : [1];
  for (const sd of sides) {
    const y = sd === 1 ? ty : TH - ty, ly = T.last ? (sd === 1 ? T.last[1] : TH - T.last[1]) : y;
    if (T.stamp) { if (first) stampAt(g, tx, y); } else dab(g, T.last ? T.last[0] : tx, ly, tx, y);
  }
  T.last = [tx, ty]; touch(d); T.dirty = true;
}
const toSheet = (x, y) => T.map && [(x - T.map.ox) / T.map.k, (y - T.map.oy) / T.map.k];
const inSheet = p => p && p[0] >= -6 && p[0] <= TW + 6 && p[1] >= -6 && p[1] <= TH + 6;

export const studio = {
  enter() { T.undo = []; T.last = null; T.page = 0; },
  leave() { const d = design(); clearTimeout(T.timer); if (d) { keep(d); save(); T.dirty = false; } },
  down(x, y) {
    const d = design(), p = toSheet(x, y); if (!inSheet(p)) return;
    snapshot(d); T.painting = true; T.last = null; used(d, T.color);
    paintTo(d, p[0], p[1], true); T.stamp ? sfx.stamp() : sfx.paint();
  },
  move(x, y) { if (!T.painting) return; const p = toSheet(x, y); if (p) { paintTo(design(), p[0], p[1], false); if (Math.random() < 0.08) sfx.paint(); } },
  up() { if (T.painting) { T.painting = false; T.last = null; commit(design()); T.dirty = false; } },
  key(down, code) { if (down && code === 'Escape') go('home'); },
  update(dt) { T.jig = Math.max(0, T.jig - dt); },
  draw() {
    const { W, H, t } = U, c = U.ctx, d = design();
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1730'); g.addColorStop(1, '#1d3a6e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const wide = W > H * 1.15;
    // top bar: back, the plane's name, and the big Fly button
    button({ x: 8, y: 6, w: 56, h: 56, icon: 'home', fn: () => go('home') });
    const flyW = Math.min(150, W * 0.36);
    button({ x: W - flyW - 8, y: 6, w: flyW, h: 56, icon: 'plane', label: 'Fly', active: true, glow: true, fn: () => go('fly') });
    button({ x: 72, y: 6, w: Math.min(196, W - flyW - 88), h: 56, icon: 'book', label: 'Kit', color: C.sun, glow: !S.builds.length, fn: () => go('kit') });   // the real kit: build one with your hands
    if (W - flyW - 300 > 120) fit(d.name, 276 + (W - flyW - 296) / 2, 34, W - flyW - 300, 20, C.white);
    // the paper
    const top = 70, pad = 8;
    const sw = wide ? Math.max(260, W * 0.5) : W - pad * 2, sh = wide ? H - top - pad : Math.min((W - pad * 2) * TH / TW, H * 0.32);
    panel(pad, top, sw, sh, '#16305a', 20);
    const pv = Math.min(sw * 0.3, sh * 0.42, 150);      // a small turning preview: the painting is the plane
    T.map = drawFlat(c, d, pad + 6, top + 6, sw - 12, sh - 12);
    c.save(); c.translate(pad + 6, top + 6);            // lightly show the paper outside the outline
    c.restore();
    if (sh > 230) drawPlane(c, d, pad + sw - pv * 0.62, top + pv * 0.42, pv, 0.12 + Math.sin(t * 1.3) * 0.08, Math.sin(t * 0.9) * 0.25);

    // tool rows
    const tx = wide ? pad * 2 + sw : pad, ty = wide ? top : top + sh + 8, tw = W - tx - pad, th = H - ty - pad;
    const per = Math.max(4, Math.min(6, Math.floor((tw + 6) / 62))), cell = Math.min(72, (tw - (per - 1) * 6) / per);
    const mats = MATERIALS.map(m => ({ kind: 'mat', id: m[0], hex: m[1], locked: !has('material', m[0]) }));
    const cols = [...COLORS.map(m => ({ kind: 'col', id: m[0], hex: m[1] })), ...mats];
    const tools = [
      { kind: 'tool', icon: 'dot', id: 'size', on: false }, { kind: 'tool', icon: 'mirror', id: 'mirror', on: T.mirror }, { kind: 'tool', icon: 'bucket', id: 'bucket' },
      { kind: 'tool', icon: 'undo', id: 'undo' }, { kind: 'tool', icon: 'trash', id: 'trash' }, { kind: 'tool', icon: 'plus', id: 'new' },
    ];
    const stamps = [{ kind: 'stamp', icon: 'brush', id: null }, ...STAMPS.map(s => ({ kind: 'stamp', icon: s, id: s, locked: !has('stamp', s) }))];
    const shapes = Object.keys(SHAPES).map(id => ({ kind: 'shape', id, locked: !has('shape', id) }));
    const names = [{ kind: 'tool', icon: 'dice', id: 'dice' }, { kind: 'tool', icon: 'pencil', id: 'pencil' }, { kind: 'tool', icon: 'hangar', id: 'fleet' }, { kind: 'tool', icon: S.muted ? 'mute' : 'sound', id: 'sound' }];
    // First page: what a three year old needs (colours, stickers, shapes). Second page: the helper's tools.
    const chunk = group => { const out = []; for (let i = 0; i < group.length; i += per) out.push(group.slice(i, i + per)); return out; };
    const first = [...chunk(shapes), ...chunk(cols), ...chunk(stamps)], second = [...chunk(tools), ...chunk(names)];
    const usable = Math.max(1, Math.floor((th + 6) / (cell + 6)) - 1);
    const pageList = [];
    for (const set of [first, second]) for (let i = 0; i < set.length; i += usable) pageList.push(set.slice(i, i + usable));
    const pages = pageList.length;
    if (T.page >= pages) T.page = 0;
    const showRows = pageList[T.page];
    showRows.forEach((row, r) => row.forEach((it, i) => this.cell(it, tx + i * (cell + 6), ty + r * (cell + 6), cell, d)));
    if (pages > 1) {                     // more tools on the next page
      button({ x: tx, y: ty + showRows.length * (cell + 6), w: Math.min(tw, cell * 2 + 6), h: cell, icon: T.page ? 'back' : 'wrench', fn: () => { T.page = (T.page + 1) % pages; } });
    }
  },
  cell(it, x, y, s, d) {
    const c = U.ctx, jig = it.locked && T.jig > 0 ? Math.sin(U.t * 40) * 3 : 0;
    x += jig;
    const locked = () => { T.jig = 0.4; sfx.no(); };
    if (it.kind === 'col' || it.kind === 'mat') {
      const on = T.color === it.id;
      panel(x, y, s, s, on ? C.white : C.blue, 16);
      if (it.id === 'rainbow') { const gr = c.createLinearGradient(x, y, x + s, y + s); ['#ff4d4d', '#ffd23f', '#4ddc7a', '#3fc8f0', '#b06bff'].forEach((q, i) => gr.addColorStop(i / 4, q)); c.fillStyle = gr; } else c.fillStyle = it.hex;
      rr(x + 7, y + 7, s - 14, s - 14, 12); c.fill();
      if (it.kind === 'mat') icon(it.id === 'glow' ? 'moon' : it.id === 'rainbow' ? 'heart' : 'star', x + s / 2, y + s / 2, s * 0.4, 'rgba(255,255,255,0.9)');
      if (it.locked) { c.fillStyle = 'rgba(11,23,48,0.6)'; rr(x, y, s, s, 16); c.fill(); icon('lock', x + s / 2, y + s / 2, s * 0.4, C.sun); }
      U.hits.push({ x, y, w: s, h: s, fn: it.locked ? locked : () => { T.color = it.id; } });
      return;
    }
    if (it.kind === 'stamp') {
      button({ x, y, w: s, h: s, icon: it.icon, active: T.stamp === it.id, locked: it.locked, fn: it.locked ? locked : () => { T.stamp = it.id; } });
      return;
    }
    if (it.kind === 'shape') {
      const on = d.shape === it.id;
      panel(x, y, s, s, on ? C.mint : C.blue, 16);
      c.save(); const k = (s - 14) / TW; c.translate(x + 7, y + (s - TH * k) / 2); c.scale(k, k); outlinePath(c, it.id); c.fillStyle = on ? C.ink : C.white; c.fill(); c.restore();
      if (it.locked) { c.fillStyle = 'rgba(11,23,48,0.6)'; rr(x, y, s, s, 16); c.fill(); icon('lock', x + s / 2, y + s / 2, s * 0.4, C.sun); }
      U.hits.push({ x, y, w: s, h: s, fn: it.locked ? locked : () => { d.shape = it.id; touch(d); save(); } });
      return;
    }
    const act = {
      size: () => { T.big = !T.big; }, mirror: () => { T.mirror = !T.mirror; },
      bucket: () => { if (MATERIALS.some(m => m[0] === T.color)) { sfx.no(); return; } snapshot(d); d.paper = hex(T.color); used(d, T.color); touch(d); commit(d); },
      undo: () => undo(d),
      trash: () => { snapshot(d); const g = sheet(d).paint.getContext('2d'); g.clearRect(0, 0, TW, TH); d.paper = '#f7f3ea'; touch(d); commit(d); },
      new: () => { if (S.designs.length >= 12) { sfx.no(); return; } newDesign(d.shape); T.undo = []; },
      dice: () => { d.name = rollName(); save(); }, pencil: () => { d.name = askName(d.name); save(); },
      fleet: () => go('fleet'), sound: () => { S.muted = !S.muted; save(); },
    }[it.id];
    if (it.id === 'size') {
      panel(x, y, s, s, C.blue, 16); c.fillStyle = hex(T.color); c.beginPath(); c.arc(x + s / 2, y + s / 2, T.big ? s * 0.3 : s * 0.15, 0, 7); c.fill();
      U.hits.push({ x, y, w: s, h: s, fn: act });
    } else button({ x, y, w: s, h: s, icon: it.icon, active: it.on, fn: act });
  },
};
export { COLORS, MATERIALS, EXPS, OUTLINES };
