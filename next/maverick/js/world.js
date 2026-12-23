// Rainbow Valley as numbers: the ground, the warm air, and where things stand.
// No drawing here, so tests can fly the valley under node.
export const LAUNCH = { x: 0, y: 12.5 };
export const LAUNCH2 = { x: 304, y: 15 };   // the Moon Gate tower, used once the gate is open
export const GATE_X = 300;       // the Moon Gate. Beyond it is Moon Mountain, the unlockable adventure.
export const WORLD_END = 520;

function bump(x, c, w, h) { const d = (x - c) / w; return h * Math.exp(-d * d); }
export function ground(x) {
  let y = 1.2 + 0.9 * Math.sin(x * 0.045) + 0.5 * Math.sin(x * 0.11 + 1.3);
  y += bump(x, -6, 15, 9.5);                 // the launch hill
  y -= bump(x, 215, 30, 1.6);                 // the frozen lake sits low
  if (x > 190 && x < 240) y = Math.min(y, 0.35);
  y += bump(x, 300, 12, 2.5);                 // the ridge under the Moon Gate
  y += bump(x, 395, 40, 5);                   // Moon Mountain foothill
  y += bump(x, 520, 45, 26);                  // the end wall
  return Math.max(0.2, y);
}

// Warm air rises from chimneys and campfires, and from glowing vents on Moon Mountain.
export const UPDRAFTS = [
  { x: 46, w: 7, top: 26, power: 3.2, kind: 'chimney' },
  { x: 112, w: 8, top: 28, power: 3.4, kind: 'chimney' },
  { x: 168, w: 8, top: 28, power: 3.4, kind: 'fire' },
  { x: 262, w: 9, top: 30, power: 3.6, kind: 'fire' },
  { x: 340, w: 10, top: 46, power: 5.6, kind: 'vent' },
  { x: 418, w: 10, top: 52, power: 6.0, kind: 'vent' },
  { x: 470, w: 9, top: 56, power: 6.0, kind: 'vent' },
];
export function air(x, y) {
  let w = 0;
  for (const u of UPDRAFTS) {
    const d = (x - u.x) / u.w;
    if (d > -2.5 && d < 2.5) {
      const base = ground(u.x);
      const fade = y > u.top ? Math.max(0, 1 - (y - u.top) / 8) : Math.min(1, Math.max(0, (y - base) / 3));
      w += u.power * Math.exp(-d * d) * fade;
    }
  }
  return w;
}
// A closed gate is a soft, sleepy cloud: the plane slows and settles on the snow. Never a crash.
export function wallFor(open) { return open ? () => 0 : (x) => (x < GATE_X - 22 ? 0 : Math.min(1, (x - (GATE_X - 22)) / 14)); }

export const HOUSES = [
  { x: 46, w: 9, h: 6, roof: '#e9eef6', wall: '#7a4a32' },
  { x: 92, w: 8, h: 5.4, roof: '#dfe7f2', wall: '#8a5536' },
  { x: 112, w: 10, h: 6.6, roof: '#eef2f8', wall: '#6f4330' },
  { x: 128, w: 7.5, h: 5, roof: '#e4eaf3', wall: '#80503a' },
];
// Stars to catch on every flight. Heights are metres above the valley floor line.
export const STARS = [
  [10, 16], [16, 17], [22, 15], [28, 12.5], [36, 10], [46, 9], [56, 8.5], [66, 7],
  [46, 14], [53, 13], [80, 9], [100, 8], [112, 12], [121, 11], [140, 7], [168, 10], [176, 11],
  [200, 8], [222, 6], [262, 10], [271, 12],
  [322, 16], [340, 22], [356, 24], [380, 20], [418, 26], [436, 30], [470, 32],
];
// Seven lanterns, one for each colour of the rainbow. They stay lit for ever once touched.
export const LANTERNS = [
  { x: 20, y: 15.5, color: '#ff4d4d' },
  { x: 58, y: 12, color: '#ff9a2e' },
  { x: 116, y: 13, color: '#ffe14d' },
  { x: 172, y: 12, color: '#4ddc7a' },
  { x: 228, y: 7, color: '#3fc8f0' },
  { x: 345, y: 22, color: '#5b7cff' },
  { x: 432, y: 30, color: '#b06bff' },
];
export function makeWorld(adventureOpen) {
  return { ground, air, wall: wallFor(adventureOpen), end: WORLD_END - 30 };
}
