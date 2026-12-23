// Paper plane flight. Pure maths, no drawing, so it runs under node for tests.
// Distances are metres, time is seconds, angles are radians. x is forward, y is up.
export const G = 9.81;
export const STALL = 0.25;

// One row per plane shape. k sets the cruising speed, cd0 the drag, throwSpeed the launch.
export const SHAPES = {
  dart:   { label: 'Dart',   k: 0.36, cd0: 0.085, trim: 0.085, up: 0.19, throwSpeed: 12.5, calm: 0.55 },
  glider: { label: 'Glider', k: 0.62, cd0: 0.078, trim: 0.090, up: 0.19, throwSpeed: 10.0, calm: 0.55 },
  stunt:  { label: 'Stunt',  k: 0.50, cd0: 0.080, trim: 0.095, up: 0.23, throwSpeed: 12.5, calm: 0.05 },
  arrow:  { label: 'Arrow',  k: 0.44, cd0: 0.066, trim: 0.085, up: 0.19, throwSpeed: 12.0, calm: 0.55 },
};
export const SHAPE_IDS = Object.keys(SHAPES);

const CL_SLOPE = 5.2;
function lift(a) {
  const s = Math.sign(a), m = Math.abs(a);
  if (m <= STALL) return CL_SLOPE * a;
  return s * CL_SLOPE * STALL * Math.max(0.35, 1 - (m - STALL) * 2.2);
}
function drag(shape, a) {
  const m = Math.abs(a);
  return shape.cd0 + 1.15 * a * a + (m > STALL ? (m - STALL) * 1.6 : 0);
}
export function cruise(shape) { return Math.sqrt(G / (shape.k * CL_SLOPE * shape.trim)); }

// power is 0..1. The plane leaves the hand at a gentle upward angle.
export function launch(shapeId, x, y, power = 0.8) {
  const shape = SHAPES[shapeId] || SHAPES.dart;
  const v = shape.throwSpeed * (0.62 + 0.38 * Math.max(0, Math.min(1, power)));
  const ang = 0.20;
  return { shape: shapeId, x, y, vx: v * Math.cos(ang), vy: v * Math.sin(ang), th: ang, t: 0, stall: 0, landed: false, spin: 0, dist: 0 };
}

// world: { ground(x), air(x, y) -> upward air speed, wall(x) -> 0..1 soft stop, end }
export function step(s, dt, hold, world) {
  if (s.landed) return s;
  const shape = SHAPES[s.shape] || SHAPES.dart;
  const w = world.air ? world.air(s.x, s.y) : 0;
  const rx = s.vx, ry = s.vy - w;                 // speed through the air
  const v = Math.max(0.3, Math.hypot(rx, ry));
  const gamma = Math.atan2(ry, rx);
  const vc = cruise(shape);
  // A fast plane lifts less than the full trim asks for, so a hard throw climbs but does not flip.
  const soft = (1 - shape.calm) + shape.calm * Math.min(1, (vc / v) * (vc / v));
  const ctl = hold === true ? 1 : (hold || 0);       // 1 nose up, -1 nose down, 0 glide
  let want = (ctl > 0 ? shape.up : ctl < 0 ? -0.015 : shape.trim) * soft;
  if (s.stall > 0) { want = -0.06; s.stall -= dt; }
  let diff = gamma + want - s.th;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  s.th += diff * Math.min(1, dt * 7);
  let a = s.th - gamma;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  if (s.stall <= 0 && (Math.abs(a) > STALL + 0.03 || (ctl > 0 && v < vc * 0.62))) { s.stall = 0.55; s.stalled = true; }
  const q = shape.k * v * v;
  const L = q * lift(a), D = q * drag(shape, a);
  const ux = rx / v, uy = ry / v;                 // along the air flow
  let ax = -D * ux - L * uy;
  let ay = -D * uy + L * ux - G;
  const stop = world.wall ? world.wall(s.x) : 0;  // the sleepy cloud at a closed gate
  if (stop > 0) { ax -= s.vx * 3.2 * stop; ay -= 1.5 * stop; }
  s.vx += ax * dt; s.vy += ay * dt;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.t += dt;
  const end = world.end ?? 1e9;
  if (s.x > end) { s.x = end; s.vx = Math.min(s.vx, 0); }
  const gy = world.ground ? world.ground(s.x) : 0;
  if (s.y <= gy + 0.12 || s.t > 90) {
    s.y = gy + 0.12; s.landed = true; s.hard = s.vy < -5.5; s.vx = 0; s.vy = 0;
  }
  s.dist = Math.max(s.dist, s.x);
  return s;
}

// Fly a whole flight with a simple rule for the finger. Used by tests and the demo ghost.
export function simulate(shapeId, world, x0, y0, power, holdFn = () => false, dt = 1 / 120) {
  const s = launch(shapeId, x0, y0, power);
  const path = [];
  let n = 0;
  while (!s.landed && n < 120 * 95) {
    step(s, dt, !!holdFn(s), world);
    if (n % 12 === 0) path.push([s.x, s.y]);
    n++;
  }
  return { s, path };
}
