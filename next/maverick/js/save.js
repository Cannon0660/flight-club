// Everything is kept in this browser only. Nothing is sent anywhere.
// Shared keys (agreed with the Drone Training Division): fc.maverick, fc.fleet, fc.crew, fc.leo (read only).
const KEY = 'fc.mav.save';
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };   // the family's local date
export const uid = () => Math.random().toString(36).slice(2, 9);

const fresh = () => ({
  v: 1, visits: 0, muted: false, current: null,
  designs: [],                       // { id, name, shape, paper, tex, colors, strokes, real, created }
  materials: [], shapes: ['dart'], stamps2: false,
  exp: { painted: false, colors: false, shapesFlown: [], far: false, warm: false, stars: 0 },
  expDone: [],                       // ids of finished design experiments
  lanterns: [0, 0, 0, 0, 0, 0, 0], rainbowDone: false,
  best: 0, flights: 0, flags: [],    // flags: { x, design } landing markers kept on the valley floor
  builds: [],                        // real kit planes: { id, kit, kitName, name, date, steps, twin }
  collectibles: [], seen: {},
});

export let S = fresh();
export let full = false;             // true once the browser ran out of room for paintings
let store = null;
try { store = window.localStorage; store.getItem(KEY); } catch { store = null; }
export const hasStore = () => !!store;

export function load() {
  try {
    const raw = store && store.getItem(KEY);
    if (raw) {
      let d = null; try { d = JSON.parse(raw); } catch { d = null; }
      if (d && d.v === 1) S = Object.assign(fresh(), d);
      else { try { store.setItem(KEY + '.bak', raw); } catch { /* no room for the copy */ } }   // keep a save we cannot read
    }
  } catch { /* storage refused: play without saving */ }
  const f = fresh();
  for (const k of ['designs', 'builds', 'flags', 'lanterns', 'materials', 'shapes', 'expDone', 'collectibles']) if (!Array.isArray(S[k])) S[k] = f[k];
  S.designs = S.designs.filter(d => d && typeof d.id === 'string');
  if (S.lanterns.length !== 7) S.lanterns = f.lanterns;
  S.seen = S.seen && typeof S.seen === 'object' ? S.seen : {};
  S.exp = Object.assign(f.exp, S.exp || {});
  if (!Array.isArray(S.exp.shapesFlown)) S.exp.shapesFlown = [];
  return S;
}
export function save() {
  if (!store) return false;
  let ok = true;
  try { store.setItem(KEY, JSON.stringify(S)); }
  catch {                            // storage full: keep progress and the plane in hand, let older paintings go
    try { store.setItem(KEY, JSON.stringify({ ...S, designs: S.designs.map(d => (d.id === S.current ? d : { ...d, tex: null })) })); full = true; }
    catch { ok = false; }
  }
  share();
  return ok;
}
function readJSON(k, fallback) { try { const v = JSON.parse(store.getItem(k)); return v ?? fallback; } catch { return fallback; } }

// Our own rows carry src 'paper'. Every other row belongs to the other division and is kept as it is.
const ours = e => !!e && typeof e === 'object' && (e.src === 'paper' || (e.kind === 'paper' && typeof e.id === 'string' && /^(mav|crew)-/.test(e.id)));
// Tell the hub and Leo's division what is open, and keep our rows in the shared fleet list.
function share() {
  try {
    store.setItem('fc.maverick', JSON.stringify({ v: 1, name: 'Maverick', valley: true, adventure: adventureOpen(), lanterns: S.lanterns.filter(Boolean).length }));
    const mine = [
      ...S.designs.filter(d => !d.real).map(d => ({ id: 'mav-' + d.id, owner: 'Maverick', kind: 'paper', name: d.name, source: 'digital', date: d.created, src: 'paper' })),
      ...S.builds.map(b => ({ id: 'crew-' + b.id, owner: 'crew', kind: 'paper', name: b.name, source: 'physical', date: b.date, src: 'paper' })),
    ];
    const raw = store.getItem('fc.fleet'), list = raw === null ? [] : readJSON('fc.fleet', null);
    if (Array.isArray(list)) store.setItem('fc.fleet', JSON.stringify([...list.filter(e => !ours(e)), ...mine]));   // never touch a list we cannot read
    if (S.builds.length) { const b = S.builds[0]; store.setItem('fc.crew', JSON.stringify({ v: 1, done: true, plane: b.name, date: b.date })); }
  } catch { /* shared keys are a courtesy; never break the game for them */ }
}
export function othersFleet() {
  if (!store) return [];
  const list = readJSON('fc.fleet', []);
  return Array.isArray(list) ? list.filter(e => e && typeof e === 'object' && !ours(e)).slice(0, 12) : [];
}
export function leo() { return store ? readJSON('fc.leo', null) : null; }

export const adventureOpen = () => S.builds.length >= 1 || S.expDone.length >= 3;
export const design = (id = S.current) => S.designs.find(d => d.id === id) || S.designs[0] || null;
export { today };
