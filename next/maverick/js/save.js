// Everything is kept in this browser only. Nothing is sent anywhere.
// Shared keys (agreed with the Drone Training Division): fc.maverick, fc.fleet, fc.crew, fc.leo (read only).
const KEY = 'fc.mav.save';
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };   // the family's local date
export const uid = () => Math.random().toString(36).slice(2, 9);

const fresh = () => ({
  v: 1, visits: 0, muted: false, current: null,
  designs: [],                       // { id, name, shape, paper, tex, colors, strokes, real, created }
  materials: [], shapes: ['dart', 'glider'], stamps2: false,
  exp: { painted: false, colors: false, shapesFlown: [], far: false, warm: false, stars: 0 },
  expDone: [],                       // ids of finished design experiments
  lanterns: [0, 0, 0, 0, 0, 0, 0], rainbowDone: false,
  best: 0, flights: 0, flags: [],    // flags: { x, design } landing markers kept on the valley floor
  builds: [],                        // real kit planes: { id, kit, kitName, name, date, steps, twin }
  collectibles: [], seen: {},
});

export let S = fresh();
let store = null;
try { store = window.localStorage; store.getItem(KEY); } catch { store = null; }
export const hasStore = () => !!store;

export function load() {
  try {
    const raw = store && store.getItem(KEY);
    if (raw) { const d = JSON.parse(raw); if (d && d.v === 1) S = Object.assign(fresh(), d); }
  } catch { /* a broken save starts fresh and is not overwritten until the next save */ }
  S.exp = Object.assign(fresh().exp, S.exp || {});
  return S;
}
export function save() {
  if (!store) return false;
  try { store.setItem(KEY, JSON.stringify(S)); share(); return true; }
  catch { return false; }          // storage full: the game keeps running with what is in memory
}
function readJSON(k, fallback) { try { const v = JSON.parse(store.getItem(k)); return v ?? fallback; } catch { return fallback; } }

// Tell the hub and Leo's division what is open, and keep our rows in the shared fleet list.
function share() {
  try {
    store.setItem('fc.maverick', JSON.stringify({ v: 1, name: 'Maverick', valley: true, adventure: adventureOpen(), lanterns: S.lanterns.filter(Boolean).length }));
    const mine = [
      ...S.designs.filter(d => !d.real).map(d => ({ id: 'mav-' + d.id, owner: 'Maverick', kind: 'paper', name: d.name, source: 'digital', date: d.created })),
      ...S.builds.map(b => ({ id: 'crew-' + b.id, owner: 'crew', kind: 'paper', name: b.name, source: 'physical', date: b.date })),
    ];
    const list = readJSON('fc.fleet', []);
    const others = Array.isArray(list) ? list.filter(e => e && typeof e.id === 'string' && !e.id.startsWith('mav-') && !e.id.startsWith('crew-')) : [];
    store.setItem('fc.fleet', JSON.stringify([...others, ...mine]));
    if (S.builds.length) { const b = S.builds[0]; store.setItem('fc.crew', JSON.stringify({ v: 1, done: true, plane: b.name, date: b.date })); }
  } catch { /* shared keys are a courtesy; never break the game for them */ }
}
export function othersFleet() {
  if (!store) return [];
  const list = readJSON('fc.fleet', []);
  return Array.isArray(list) ? list.filter(e => e && typeof e.id === 'string' && !e.id.startsWith('mav-') && !e.id.startsWith('crew-')).slice(0, 12) : [];
}
export function leo() { return store ? readJSON('fc.leo', null) : null; }

export const adventureOpen = () => S.expDone.length >= 3;
export const design = (id = S.current) => S.designs.find(d => d.id === id) || S.designs[0] || null;
export { today };
