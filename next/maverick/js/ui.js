// Small drawing kit: panels, words, picture buttons. Colours follow the drone academy.
export const C = {
  ink: '#102940', dark: 'rgba(11,33,57,0.92)', mint: '#6ff3cd', sun: '#ffce63', white: '#f6fbff',
  sub: '#b4cede', blue: '#22425d', shell: '#2f5876', night: '#0b1730', red: '#ff6b6b',
};
export const FONT = 'ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
export const U = { ctx: null, W: 0, H: 0, t: 0, hits: [], press: null, px: 0, py: 0 };

export function begin(ctx, W, H, t) { U.ctx = ctx; U.W = W; U.H = H; U.t = t; U.hits = []; }
export const pulse = (speed = 4) => Math.abs(Math.sin(U.t * speed));
export function rr(x, y, w, h, r) {
  const c = U.ctx; r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
export function panel(x, y, w, h, color = C.dark, r = 18) { rr(x, y, w, h, r); U.ctx.fillStyle = color; U.ctx.fill(); }
export function text(str, x, y, size = 18, color = C.white, align = 'left', weight = 700) {
  const c = U.ctx; c.font = `${weight} ${Math.max(16, size)}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
export function fit(str, x, y, maxW, size, color = C.white, align = 'center', weight = 800) {
  const c = U.ctx; let s = size;
  c.font = `${weight} ${s}px ${FONT}`;
  while (s > 16 && c.measureText(str).width > maxW) { s -= 1; c.font = `${weight} ${s}px ${FONT}`; }
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y, maxW);
}
export function wrap(str, x, y, maxW, size = 18, color = C.white, align = 'left', lh = 1.32, weight = 600) {
  const c = U.ctx; size = Math.max(16, size); c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  let line = '', n = 0;
  for (const word of String(str).split(' ')) {
    const test = line ? line + ' ' + word : word;
    if (c.measureText(test).width > maxW && line) { c.fillText(line, x, y + n * size * lh); line = word; n++; } else line = test;
  }
  if (line) { c.fillText(line, x, y + n * size * lh); n++; }
  return n * size * lh;
}
export function hit(x, y, w, h, fn) { U.hits.push({ x, y, w, h, fn }); }
export function over(x, y, w, h) { return U.press && U.px >= x && U.px <= x + w && U.py >= y && U.py <= y + h; }

// A picture button. Every button is at least 56 px, whatever was asked for.
export function button(o) {
  const c = U.ctx;
  let { x, y, w, h, label, icon: ic, fn, active, glow, color, disabled, locked, small } = o;
  if (w < 56) { x -= (56 - w) / 2; w = 56; }
  if (h < 56) { y -= (56 - h) / 2; h = 56; }
  const down = !disabled && over(x, y, w, h);
  const g = glow ? 3 + pulse() * 5 : 0;
  if (glow) { rr(x - g, y - g, w + 2 * g, h + 2 * g, 20 + g); c.strokeStyle = C.sun; c.lineWidth = 4; c.stroke(); }
  const bg = disabled ? 'rgba(34,66,93,0.55)' : color || (active ? C.mint : C.blue);
  c.save();
  if (down) { c.translate(x + w / 2, y + h / 2); c.scale(0.95, 0.95); c.translate(-x - w / 2, -y - h / 2); }
  panel(x, y, w, h, bg, Math.min(20, h / 2.6));
  const fg = (active || color === C.mint || color === C.sun) && !disabled ? C.ink : C.white;
  if (ic && label && h >= 86) {
    icon(ic, x + w / 2, y + h * 0.4, Math.min(w, h) * 0.42, fg);
    fit(label, x + w / 2, y + h - 20, w - 12, small ? 16 : 18, fg);
  } else if (ic && label) {
    const s = Math.min(h * 0.56, 36);
    icon(ic, x + 14 + s / 2, y + h / 2, s, fg);
    fit(label, x + (w + s + 14) / 2, y + h / 2, w - s - 34, small ? 16 : 19, fg);
  } else if (ic) icon(ic, x + w / 2, y + h / 2, Math.min(w, h) * 0.56, fg);
  else if (label) fit(label, x + w / 2, y + h / 2, w - 16, small ? 17 : 21, fg);
  if (locked) { c.globalAlpha = 0.9; panel(x + w - 30, y - 8, 36, 36, C.ink, 18); c.globalAlpha = 1; icon('lock', x + w - 12, y + 10, 20, C.sun); }
  c.restore();
  if (!disabled && fn) hit(x, y, w, h, fn);
}

// Icons are drawn, not loaded. Each fits a box of side s centred on (x, y).
export function icon(name, x, y, s, color = C.white) {
  const c = U.ctx, r = s / 2;
  c.save(); c.translate(x, y); c.fillStyle = color; c.strokeStyle = color; c.lineWidth = Math.max(2, s * 0.1); c.lineCap = 'round'; c.lineJoin = 'round';
  const L = (...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i] * r, p[i + 1] * r) : c.moveTo(p[i] * r, p[i + 1] * r); };
  switch (name) {
    case 'plane': L(-1, 0.1, 1, -0.75, 0.2, 0.85, -0.05, 0.25); c.closePath(); c.fill(); break;
    case 'brush': c.rotate(-0.75); c.fillRect(-r * 0.16, -r, r * 0.32, r * 1.1); c.beginPath(); c.ellipse(0, r * 0.5, r * 0.34, r * 0.52, 0, 0, 7); c.fill(); break;
    case 'play': L(-0.55, -0.8, 0.85, 0, -0.55, 0.8); c.closePath(); c.fill(); break;
    case 'back': L(0.5, -0.8, -0.5, 0, 0.5, 0.8); c.stroke(); break;
    case 'next': L(-0.5, -0.8, 0.5, 0, -0.5, 0.8); c.stroke(); break;
    case 'home': L(-0.9, 0, 0, -0.9, 0.9, 0); c.stroke(); c.fillRect(-r * 0.6, -r * 0.05, r * 1.2, r * 0.95); c.fillStyle = C.ink; c.fillRect(-r * 0.17, r * 0.3, r * 0.34, r * 0.6); break;
    case 'door': c.fillRect(-r * 0.6, -r * 0.9, r * 1.2, r * 1.8); c.fillStyle = C.ink; c.beginPath(); c.arc(r * 0.3, 0, r * 0.12, 0, 7); c.fill(); break;
    case 'box': L(-0.9, -0.35, 0, -0.85, 0.9, -0.35, 0.9, 0.5, 0, 0.95, -0.9, 0.5); c.closePath(); c.stroke(); L(-0.9, -0.35, 0, 0.1, 0.9, -0.35); c.stroke(); L(0, 0.1, 0, 0.95); c.stroke(); break;
    case 'hangar': c.beginPath(); c.arc(0, r * 0.35, r * 0.95, Math.PI, 0); c.closePath(); c.fill(); c.fillStyle = C.ink; c.fillRect(-r * 0.45, -r * 0.1, r * 0.9, r * 0.46); break;
    case 'flask': L(-0.25, -0.9, -0.25, -0.2, -0.8, 0.85, 0.8, 0.85, 0.25, -0.2, 0.25, -0.9); c.closePath(); c.stroke(); L(-0.5, 0.35, 0.5, 0.35, 0.72, 0.8, -0.72, 0.8); c.closePath(); c.fill(); break;
    case 'star': c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; k ? c.lineTo(Math.cos(a) * q, Math.sin(a) * q) : c.moveTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); break;
    case 'check': L(-0.8, 0.05, -0.25, 0.6, 0.85, -0.6); c.lineWidth = Math.max(3, s * 0.16); c.stroke(); break;
    case 'lock': c.fillRect(-r * 0.7, -r * 0.1, r * 1.4, r); c.beginPath(); c.arc(0, -r * 0.1, r * 0.45, Math.PI, 0); c.stroke(); break;
    case 'dice': rr.call(null, 0, 0, 0, 0, 0); c.beginPath(); c.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7); c.stroke(); for (const [a, b] of [[-0.4, -0.4], [0.4, 0.4], [0, 0], [0.4, -0.4], [-0.4, 0.4]]) { c.beginPath(); c.arc(a * r, b * r, r * 0.13, 0, 7); c.fill(); } break;
    case 'pencil': c.rotate(0.78); c.fillRect(-r * 0.18, -r * 0.95, r * 0.36, r * 1.4); L(-0.18, 0.5, 0, 1, 0.18, 0.5); c.closePath(); c.fill(); break;
    case 'undo': c.beginPath(); c.arc(0, 0.1 * r, r * 0.65, -Math.PI * 0.95, Math.PI * 0.6); c.stroke(); L(-0.95, -0.75, -0.62, -0.1, -0.05, -0.5); c.closePath(); c.fill(); break;
    case 'again': c.beginPath(); c.arc(0, 0, r * 0.7, -Math.PI * 0.4, Math.PI * 1.25); c.stroke(); L(0.05, -1, 0.7, -0.62, 0.02, -0.3); c.closePath(); c.fill(); break;
    case 'trash': c.fillRect(-r * 0.55, -r * 0.45, r * 1.1, r * 1.35); c.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 0.22); break;
    case 'sound': L(-0.9, -0.3, -0.45, -0.3, 0.05, -0.8, 0.05, 0.8, -0.45, 0.3, -0.9, 0.3); c.closePath(); c.fill(); c.beginPath(); c.arc(0.1 * r, 0, r * 0.6, -0.8, 0.8); c.stroke(); break;
    case 'mute': L(-0.9, -0.3, -0.45, -0.3, 0.05, -0.8, 0.05, 0.8, -0.45, 0.3, -0.9, 0.3); c.closePath(); c.fill(); L(0.35, -0.4, 0.95, 0.4); c.stroke(); L(0.95, -0.4, 0.35, 0.4); c.stroke(); break;
    case 'book': L(0, -0.6, -0.95, -0.8, -0.95, 0.65, 0, 0.85, 0.95, 0.65, 0.95, -0.8); c.closePath(); c.stroke(); L(0, -0.6, 0, 0.85); c.stroke(); break;
    case 'wrench': c.rotate(0.78); c.fillRect(-r * 0.15, -r * 0.5, r * 0.3, r * 1.45); c.beginPath(); c.arc(0, -r * 0.6, r * 0.42, 0.9 - Math.PI / 2, Math.PI * 1.5 - 0.9 + Math.PI); c.stroke(); break;
    case 'foot': c.beginPath(); c.ellipse(0, r * 0.2, r * 0.42, r * 0.7, 0, 0, 7); c.fill(); for (let k = 0; k < 4; k++) { c.beginPath(); c.arc((-0.45 + k * 0.3) * r, (-0.72 + Math.abs(k - 1.5) * 0.08) * r, r * 0.13, 0, 7); c.fill(); } break;
    case 'plus': L(-0.7, 0, 0.7, 0); c.stroke(); L(0, -0.7, 0, 0.7); c.stroke(); break;
    case 'minus': L(-0.7, 0, 0.7, 0); c.stroke(); break;
    case 'mirror': L(0, -0.95, 0, 0.95); c.setLineDash([r * 0.2, r * 0.2]); c.stroke(); c.setLineDash([]); L(-0.2, -0.5, -0.9, 0.5, -0.2, 0.5); c.closePath(); c.fill(); L(0.2, -0.5, 0.9, 0.5, 0.2, 0.5); c.closePath(); c.stroke(); break;
    case 'bucket': L(-0.7, -0.5, 0.7, -0.5, 0.5, 0.85, -0.5, 0.85); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -0.5 * r, r * 0.7, Math.PI, 0); c.stroke(); break;
    case 'moon': c.beginPath(); c.arc(0, 0, r * 0.85, 0.6, Math.PI * 2 - 1.2); c.arc(r * 0.35, -r * 0.2, r * 0.7, Math.PI * 2 - 1.75, 1.15, true); c.closePath(); c.fill(); break;
    case 'lantern': c.fillRect(-r * 0.3, -r * 0.95, r * 0.6, r * 0.2); rr(-r * 0.55, -r * 0.7, r * 1.1, r * 1.4, r * 0.3); c.fill(); c.fillRect(-r * 0.3, r * 0.72, r * 0.6, r * 0.2); break;
    case 'heart': c.beginPath(); c.moveTo(0, r * 0.85); c.bezierCurveTo(-r * 1.5, -r * 0.2, -r * 0.5, -r * 1.2, 0, -r * 0.35); c.bezierCurveTo(r * 0.5, -r * 1.2, r * 1.5, -r * 0.2, 0, r * 0.85); c.fill(); break;
    case 'snow': for (let k = 0; k < 3; k++) { c.rotate(Math.PI / 3); L(-0.9, 0, 0.9, 0); c.stroke(); } break;
    case 'swirl': c.beginPath(); for (let a = 0; a < 9; a += 0.2) { const q = a / 9 * r; a ? c.lineTo(Math.cos(a) * q, Math.sin(a) * q) : c.moveTo(0, 0); } c.stroke(); break;
    case 'dot': c.beginPath(); c.arc(0, 0, r * 0.7, 0, 7); c.fill(); break;
    case 'gift': c.fillRect(-r * 0.8, -r * 0.25, r * 1.6, r * 1.1); c.fillRect(-r * 0.9, -r * 0.6, r * 1.8, r * 0.35); c.fillStyle = C.ink; c.fillRect(-r * 0.12, -r * 0.6, r * 0.24, r * 1.45); break;
    case 'drone': for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { L(0, 0, a * 0.7, b * 0.55); c.stroke(); c.beginPath(); c.ellipse(a * 0.7 * r, b * 0.55 * r, r * 0.34, r * 0.14, 0, 0, 7); c.fill(); } rr(-r * 0.36, -r * 0.26, r * 0.72, r * 0.52, r * 0.15); c.fill(); break;
    case 'wings': L(0, 0.2, -0.95, -0.6, -0.75, 0.2, -0.3, 0.55); c.closePath(); c.fill(); L(0, 0.2, 0.95, -0.6, 0.75, 0.2, 0.3, 0.55); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 0.15 * r, r * 0.26, 0, 7); c.fill(); break;
    case 'hand': c.beginPath(); c.arc(0, r * 0.3, r * 0.5, 0, 7); c.fill(); c.fillRect(-r * 0.14, -r * 0.9, r * 0.28, r); break;
    case 'crayon': c.rotate(-0.6); c.fillRect(-r * 0.2, -r * 0.5, r * 0.4, r * 1.4); L(-0.2, -0.5, 0, -1, 0.2, -0.5); c.closePath(); c.fill(); break;
    default: c.beginPath(); c.arc(0, 0, r * 0.6, 0, 7); c.fill();
  }
  c.restore();
}

// Layout helper: a centred card that fits phones in both directions.
export function card(maxW = 620, maxH = 620) {
  const w = Math.min(U.W - 24, maxW), h = Math.min(U.H - 24, maxH);
  const x = (U.W - w) / 2, y = (U.H - h) / 2;
  panel(x, y, w, h, C.dark, 26);
  return { x, y, w, h };
}
export function topBar(title, onBack, backIcon = 'back') {
  const c = U.ctx;
  c.fillStyle = 'rgba(11,23,48,0.82)'; c.fillRect(0, 0, U.W, 68);
  button({ x: 8, y: 6, w: 56, h: 56, icon: backIcon, fn: onBack });
  fit(title, U.W / 2, 34, U.W - 150, 22, C.white);
}
