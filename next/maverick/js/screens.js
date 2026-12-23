// Valley home, design experiments, kit missions (with the follow-along video slots) and Our Fleet.
import { S, save, design, adventureOpen, othersFleet, leo, uid, today } from './save.js';
import { view, drawSky, drawWorld, drawSnow } from './scene.js';
import { drawPlane, sheet, keep, touch } from './plane.js';
import { U, C, button, panel, text, fit, wrap, icon, topBar, rr, pulse } from './ui.js';
import { app, go, hub, EXPS, progress, celebrate, newDesign, removeDesign, rollName, askName, CONFIG } from './app.js';
import { sfx, voice } from './audio.js';
import { ART, cover } from './art.js';

function backdrop(dim = 0.35) {
  const { W, H, t } = U, cam = view(W, H, 60 + Math.sin(t * 0.05) * 40, 12);
  drawSky(cam, t, adventureOpen() ? S.lanterns.filter(Boolean).length : 0, S.rainbowDone);
  drawWorld(cam, t, { open: adventureOpen(), flags: [] });
  drawSnow(cam, t);
  U.ctx.fillStyle = `rgba(6,12,34,${dim})`; U.ctx.fillRect(0, 0, W, H);
}
// lay out n equal boxes in a grid inside a rectangle
function grid(n, x, y, w, h, cols, gap = 10, maxH = 150) {
  const rows = Math.ceil(n / cols), cw = (w - gap * (cols - 1)) / cols, ch = Math.min(maxH, (h - gap * (rows - 1)) / rows);
  return Array.from({ length: n }, (_, i) => ({ x: x + (i % cols) * (cw + gap), y: y + Math.floor(i / cols) * (ch + gap), w: cw, h: ch }));
}

// ---------- Valley home: the places of the Paper Plane Division ----------
export const home = {
  enter() { if (!S.seen.welcome) { S.seen.welcome = 1; save(); celebrate({ icon: 'plane', title: 'Chief Designer. Test Pilot.', sub: CONFIG.briefings.welcome.text, audio: CONFIG.briefings.welcome.audio, from: 'Mission Control', quiet: true }); } },
  key(down, code) { if (down && code === 'Escape') hub(); },
  draw() {
    const { W, H } = U;
    if (ART.card.ok) { cover(U.ctx, ART.card, W, H, 0.55); U.ctx.fillStyle = 'rgba(6,12,34,0.34)'; U.ctx.fillRect(0, 0, W, H); } else backdrop(0.3);
    const wide = W > H * 1.15, d = design();
    const headH = wide ? 96 : 150;
    fit('PAPER PLANE DIVISION', W / 2, 30, W - 150, wide ? 26 : 24, C.white);
    fit('IMAGINE. CREATE. FLY. EXPLORE.', W / 2, 62, W - 40, 16, C.mint);
    button({ x: 8, y: 6, w: 56, h: 56, icon: 'door', fn: hub });
    button({ x: W - 64, y: 6, w: 56, h: 56, icon: S.muted ? 'mute' : 'sound', fn: () => { S.muted = !S.muted; save(); } });
    if (d && !wide) drawPlane(U.ctx, d, W / 2, 112, Math.min(150, W * 0.36), 0.15 + Math.sin(U.t * 1.2) * 0.06, Math.sin(U.t) * 0.2);
    const open = adventureOpen(), lit = S.lanterns.filter(Boolean).length, stripH = 72;
    const cells = grid(5, 12, headH, W - 24, H - headH - stripH - 24, wide ? 5 : 2, 10, wide ? 190 : 132);
    const items = [
      { icon: 'brush', label: 'Create', fn: () => go('studio'), glow: S.flights < 2 && !S.exp.painted },
      { icon: 'plane', label: 'Fly', fn: () => go('fly', { site: 0 }), active: true },
      { icon: 'flask', label: 'Experiments', fn: () => go('lab') },
      { icon: 'box', label: 'Kit Missions', fn: () => go('kit') },
      { icon: 'hangar', label: 'Our Fleet', fn: () => go('fleet') },
    ];
    items.forEach((it, i) => button({ ...cells[i], ...it }));
    // the Moon Gate adventure: locked until three experiments are done, then seven lanterns to light
    const sy0 = H - stripH - 10;
    panel(12, sy0, W - 24, stripH, C.dark, 20);
    U.hits.push({ x: 12, y: sy0, w: W - 24, h: stripH, fn: () => (open ? go('fly', { site: 1 }) : go('lab')) });
    icon(open ? 'moon' : 'lock', 46, sy0 + stripH / 2, 34, C.sun);
    if (open) {
      fit('Light the Rainbow', 76 + (W - 110) * 0.3, sy0 + 22, (W - 110) * 0.6, 18, C.white);
      for (let i = 0; i < 7; i++) icon('lantern', 84 + i * Math.min(40, (W - 120) / 7), sy0 + 50, 24, S.lanterns[i] ? ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4ddc7a', '#3fc8f0', '#5b7cff', '#b06bff'][i] : '#4a5878');
    } else {
      fit('Moon Gate', 76 + 70, sy0 + stripH / 2, 150, 18, C.white);
      for (let i = 0; i < 3; i++) icon('flask', W - 150 + i * 44, sy0 + stripH / 2, 30, i < S.expDone.length ? C.mint : '#4a5878');
    }
  },
};

// ---------- Design experiments ----------
export const lab = {
  key(down, code) { if (down && code === 'Escape') go('home'); },
  draw() {
    const { W, H } = U; backdrop(0.55);
    topBar('DESIGN EXPERIMENTS', () => go('home'));
    const wide = W > H * 1.15, cells = grid(6, 12, 78, W - 24, H - 90, wide ? 3 : 2, 10, 190);
    EXPS.forEach((x, i) => {
      const b = cells[i], done = S.expDone.includes(x.id);
      panel(b.x, b.y, b.w, b.h, done ? 'rgba(32,96,84,0.94)' : C.dark, 20);
      icon(x.icon, b.x + 34, b.y + 34, 34, done ? C.mint : C.white);
      if (done) icon('check', b.x + b.w - 30, b.y + 30, 28, C.mint); else if (progress(x.id)) text(progress(x.id), b.x + b.w - 14, b.y + 32, 17, C.sun, 'right');
      wrap(x.label, b.x + 14, b.y + 74, b.w - 28, 17, C.white, 'left', 1.25, 700);
      U.hits.push({ ...b, fn: () => go(x.id === 'painted' || x.id === 'colors' ? 'studio' : 'fly', { site: 0 }) });   // a card leads to the place where the experiment happens
      if (b.h > 136) { icon(done ? x.reward.icon : 'gift', b.x + 28, b.y + b.h - 26, 26, C.sun); fit(done ? x.reward.label : '?', b.x + 48 + (b.w - 62) / 2, b.y + b.h - 26, b.w - 62, 16, C.sun, 'center', 700); }
    });
  },
};

// ---------- Kit missions and follow-along videos ----------
const K = { plane: null, step: 0, checks: [0, 0, 0], name: '', throws: [], report: null, steps: 0 };
function playVideo(src) {
  const box = document.getElementById('video'), v = box.querySelector('video');
  v.src = src; box.hidden = false; v.play().catch(() => {});
}
export const kit = {
  key(down, code) { if (down && code === 'Escape') go('home'); },
  draw() {
    const { W, H } = U; backdrop(0.55);
    topBar('KIT MISSIONS', () => go('home'));
    const wide = W > H * 1.15, cells = grid(5, 12, 78, W - 24, H - 90, wide ? 2 : 1, 8, 112);
    CONFIG.kitPlanes.slice(0, 5).forEach((p, i) => {
      const b = cells[i], built = S.builds.find(x => x.kit === p.id), ph = Math.max(56, Math.min(b.h - 12, 76));
      panel(b.x, b.y, b.w, b.h, C.dark, 20);
      // one big play button per plane; until Dad's video arrives the slot says Coming Soon
      button({ x: b.x + 8, y: b.y + (b.h - ph) / 2, w: ph, h: ph, icon: 'play', color: p.video ? C.sun : C.blue, disabled: !p.video, fn: () => playVideo(p.video) });
      const tx = b.x + ph + 20, bw = Math.min(124, b.w * 0.3), tw = b.w - ph - bw - 40;
      fit(p.name, tx + tw / 2, b.y + b.h / 2 - 14, tw, 20, C.white);
      if (!p.video) { panel(tx + tw / 2 - Math.min(tw, 190) / 2, b.y + b.h / 2 + 2, Math.min(tw, 190), 26, C.sun, 13); fit('Video coming soon', tx + tw / 2, b.y + b.h / 2 + 15, Math.min(tw, 190) - 10, 16, C.ink, 'center', 700); }
      else fit('Watch Dad build it', tx + tw / 2, b.y + b.h / 2 + 15, tw, 16, C.sub, 'center', 600);
      button({ x: b.x + b.w - bw - 8, y: b.y + (b.h - ph) / 2, w: bw, h: ph, icon: built ? 'check' : 'box', label: built ? 'Built' : 'Build', active: !built, fn: () => go('mission', { plane: p }) });
    });
  },
};

const REPORTS = [
  { id: 'straight', label: 'Straight', hint: 'Straight and smooth. Good eye, Chief Engineer. Try a stronger throw.' },
  { id: 'dive', label: 'Nose dive', hint: 'It dived. Bend the back edge of both wings up a little. Throw it gently, level with the floor.' },
  { id: 'stall', label: 'Up, then drop', hint: 'It climbed, then dropped. Bend the back edges down a little, or add a paper clip to the nose.' },
  { id: 'curve', label: 'Turned', hint: 'It turned. Check that both wings match. Bend the back edge of one wing up a tiny bit.' },
];
function arc(kind, x, y, s) {
  const c = U.ctx; c.strokeStyle = C.sun; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
  if (kind === 'straight') { c.moveTo(x - s, y - s * 0.2); c.quadraticCurveTo(x, y - s * 0.4, x + s, y + s * 0.3); }
  if (kind === 'dive') { c.moveTo(x - s, y - s * 0.5); c.quadraticCurveTo(x - s * 0.2, y - s * 0.5, x, y + s * 0.6); }
  if (kind === 'stall') { c.moveTo(x - s, y + s * 0.3); c.quadraticCurveTo(x, y - s * 1.3, x + s * 0.3, y + s * 0.6); }
  if (kind === 'curve') { c.moveTo(x - s, y + s * 0.5); c.bezierCurveTo(x - s * 0.2, y - s * 0.6, x + s * 0.8, y - s * 0.6, x + s * 0.6, y + s * 0.5); }
  c.stroke();
}
export const mission = {
  enter(p) { Object.assign(K, { plane: p.plane || CONFIG.kitPlanes[0], step: 0, checks: [0, 0, 0], name: rollName(), throws: [], report: null, steps: 0 }); },
  key(down, code) { if (down && code === 'Escape') go('kit'); },
  draw() {
    const { W, H } = U, c = U.ctx; backdrop(0.6);
    topBar('CREW MISSION', () => go('kit'));
    const side = H < 560 && W > H;                  // a phone held sideways: Next moves to a column on the right
    const w = Math.min(W - 16, side ? 900 : 600), x = (W - w) / 2, y = 76, h = H - y - 10;
    panel(x, y, w, h, C.dark, 24);
    for (let i = 0; i < 6; i++) { c.fillStyle = i <= K.step ? C.mint : '#3a4f6e'; c.beginPath(); c.arc(W / 2 + (i - 2.5) * 22, y + 18, 6, 0, 7); c.fill(); }
    const who = (ic, name, role) => { icon(ic, x + 36, y + 58, 34, C.sun); fit(name, x + 62 + (w - 80) / 2, y + 48, w - 84, 20, C.white, 'center'); fit(role, x + 62 + (w - 80) / 2, y + 72, w - 84, 16, C.mint, 'center', 700); };
    const next = (label, fn, ok = true, ic = 'next') => button(side ? { x: x + w - 176, y: y + 98, w: 160, h: h - 114, icon: ic, label, small: true, active: true, glow: ok, disabled: !ok, fn } : { x: x + 16, y: y + h - 84, w: w - 32, h: 70, icon: ic, label, active: true, glow: ok, disabled: !ok, fn });
    const bx = x + 20, bw = side ? w - 216 : w - 40, by = y + 104;
    const p = K.plane;
    if (K.step === 0) {
      who('sound', 'Mission Control', 'Dad');
      wrap(CONFIG.briefings.kit.text, bx, by + 14, bw, 19, C.white);
      if (CONFIG.briefings.kit.audio) button({ x: bx, y: by + 150, w: 160, h: 60, icon: 'play', label: 'Listen', color: C.sun, fn: () => voice(CONFIG.briefings.kit.audio) });
      const ny = side ? y + h - 72 : y + h - 164; panel(bx, ny, bw, 60, C.blue, 16); icon('box', bx + 32, ny + 30, 30, C.sun); fit(p.name, bx + 56 + (bw - 70) / 2, ny + 30, bw - 76, 20, C.white);
      next('Start', () => { K.step = 1; });
    } else if (K.step === 1) {
      who('book', 'Leo', 'Chief Engineer');
      const used = wrap(`Open the kit booklet. Find "${p.name}". Read every step out loud. Lead the build.`, bx, by + 14, bw, 19, C.white);
      fit('READ. BUILD. INSPECT. IMPROVE.', bx + bw / 2, by + 34 + used, bw, 16, C.sun, 'center', 800);
      if (p.video) button({ x: bx, y: by + 60 + used, w: bw, h: 60, icon: 'play', label: 'Watch Dad build it', color: C.sun, fn: () => playVideo(p.video) });
      next('We built it', () => { K.step = 2; }, true, 'wrench');
    } else if (K.step === 2) {
      who('wrench', 'Leo', 'The Good Eye');
      ['Both wings match.', 'The nose is tight.', 'The folds are sharp.'].forEach((label, i) => {
        button({ x: bx, y: by + i * (side ? 61 : 72) - (side ? 6 : 0), w: bw, h: side ? 56 : 62, icon: K.checks[i] ? 'check' : 'dot', label, active: !!K.checks[i], fn: () => { K.checks[i] = K.checks[i] ? 0 : 1; } });
      });
      next('Inspected', () => { K.step = 3; }, K.checks.every(Boolean));
    } else if (K.step === 3) {
      who('crayon', 'Maverick', 'Chief Designer');
      const used = wrap('Decorate the real plane. Then give it a name.', bx, by + 6, bw, side ? 17 : 19, C.white) - (side ? 22 : 0);
      panel(bx, by + 30 + used, bw, 58, C.blue, 16); fit(K.name, bx + bw / 2, by + 59 + used, bw - 20, 24, C.sun);
      button({ x: bx, y: by + 98 + used, w: bw / 2 - 6, h: 64, icon: 'dice', label: 'New name', fn: () => { K.name = rollName(); } });
      button({ x: bx + bw / 2 + 6, y: by + 98 + used, w: bw / 2 - 6, h: 64, icon: 'pencil', label: 'Write it', fn: () => { K.name = askName(K.name); } });
      next('Ready to test', () => { K.step = 4; });
    } else if (K.step === 4) {
      who('plane', 'Maverick', 'Test Pilot  ·  Throw ' + (K.throws.length + 1) + ' of 3');
      if (!K.report) {
        fit('Throw it. How did it fly?', bx + bw / 2, by + 10, bw, 19, C.white);
        const cells = side ? grid(4, bx, by + 30, w - 40, h - 144, 4, 8, 150) : grid(4, bx, by + 34, bw, Math.max(130, h - 240), 2, 8, 120);
        REPORTS.forEach((r, i) => { const b = cells[i]; panel(b.x, b.y, b.w, b.h, C.blue, 16); arc(r.id, b.x + b.w / 2, b.y + b.h * 0.4, Math.min(34, b.h * 0.3)); fit(r.label, b.x + b.w / 2, b.y + b.h - 18, b.w - 10, 17, C.white); U.hits.push({ ...b, fn: () => { K.report = r; K.steps = 0; } }); });
      } else {
        fit('Leo: count the steps to the plane.', bx + bw / 2, by + 4, bw, 18, C.white);
        const ch = side ? 58 : 76, cy = by + (side ? 20 : 28), hy = cy + ch + 8, hh = Math.max(side ? 84 : 86, side ? y + h - 10 - hy : h - 318);
        button({ x: bx, y: cy, w: 76, h: ch, icon: 'minus', fn: () => { K.steps = Math.max(0, K.steps - 1); } });
        panel(bx + 84, cy, bw - 252, ch, C.blue, 16); icon('foot', bx + 112, cy + ch / 2, 30, C.sun); fit(String(K.steps), bx + 84 + (bw - 252) / 2 + 14, cy + ch / 2, bw - 300, 34, C.white);
        button({ x: bx + bw - 160, y: cy, w: 160, h: ch, icon: 'foot', label: 'Step', color: C.sun, fn: () => { K.steps++; sfx.star(K.steps); } });
        panel(bx, hy, bw, hh, 'rgba(34,66,93,0.9)', 16);
        icon('book', bx + 26, hy + 20, 24, C.sun); text('Leo reads:', bx + 46, hy + 20, 16, C.sun);
        wrap(K.report.hint, bx + 14, hy + 46, bw - 28, 17, C.white, 'left', 1.22);
        next(K.throws.length < 2 ? 'Next throw' : 'Log it', () => { K.throws.push({ r: K.report.id, steps: K.steps }); K.report = null; if (K.throws.length >= 3) K.step = 5; }, K.steps > 0);
      }
    } else {
      who('hangar', K.name, 'Ready for Our Fleet');
      const best = Math.max(0, ...K.throws.map(t => t.steps));
      icon('wings', bx + bw / 2, by + 44 + pulse(2) * 4, 76, C.sun);
      fit(p.name + '  ·  ' + today(), bx + bw / 2, by + 110, bw, 18, C.white);
      fit('Best throw: ' + best + ' steps', bx + bw / 2, by + 140, bw, 18, C.mint);
      next('Add to Our Fleet', () => {
        const twin = newDesign(['dart', 'glider', 'dart', 'glider', 'dart'][CONFIG.kitPlanes.indexOf(p)] || 'dart', { name: K.name, real: p.id, starter: true });
        S.builds.unshift({ id: uid(), kit: p.id, kitName: p.name, name: K.name, date: today(), steps: best, twin: twin.id });
        if (!S.collectibles.includes('crew')) S.collectibles.push('crew');
        if (!S.materials.includes('gold')) S.materials.push('gold');
        save();
        celebrate({ icon: 'wings', title: 'Crew Wings earned!', sub: CONFIG.briefings.crewDone.text, audio: CONFIG.briefings.crewDone.audio, from: 'Mission Control' });
        go('fleet');
      }, true, 'hangar');
    }
  },
};

// ---------- Our Fleet: both boys' aircraft, paper and digital, side by side ----------
const FL = { page: 0, pick: null, sure: false };
export const fleet = {
  enter() { FL.page = 0; FL.pick = null; FL.sure = false; FL.leo = leo(); FL.extra = othersFleet(); },
  key(down, code) { if (down && code === 'Escape') (FL.pick ? (FL.pick = null) : go('home')); },
  draw() {
    const { W, H } = U, c = U.ctx;
    if (ART.hangar.ok) { cover(c, ART.hangar, W, H); c.fillStyle = 'rgba(6,12,34,0.28)'; c.fillRect(0, 0, W, H); } else backdrop(0.6);   // painted hangar when it has arrived
    topBar('OUR FLEET', () => go('home'));
    button({ x: W - 64, y: 6, w: 56, h: 56, icon: 'door', fn: hub });
    // the shared collectibles shelf
    const have = id => S.collectibles.includes(id);
    panel(12, 74, W - 24, 62, C.dark, 18);
    icon('wings', 46, 105, 36, have('crew') ? C.sun : '#4a5878'); fit('Crew Wings', 74 + 55, 105, 110, 16, have('crew') ? C.white : '#7d8fb0', 'center', 700);
    icon('heart', W / 2 + 26, 105, 30, have('rainbow') ? '#ff6ad5' : '#4a5878'); fit('Rainbow Wings', W / 2 + 50 + 62, 105, 124, 16, have('rainbow') ? C.white : '#7d8fb0', 'center', 700);
    // cards: Leo's aircraft, then real builds, then Maverick's designs, then a new-plane card
    const L = FL.leo, extra = FL.extra || [];
    const cards = [];
    if (extra.length) extra.forEach(e => cards.push({ type: 'other', e })); else cards.push({ type: 'other', e: { kind: 'drone', owner: 'Leo', name: 'V666 Drone', source: 'digital' } });
    S.builds.forEach(b => cards.push({ type: 'build', b }));
    S.designs.filter(d => !d.real).forEach(d => cards.push({ type: 'design', d }));
    if (S.designs.length < 12) cards.push({ type: 'new' });
    const cols = Math.max(2, Math.floor((W - 24 + 10) / 170)), gy = 146, gh = H - gy - 12;
    const rows = Math.max(1, Math.floor((gh + 10) / 160)), per = cols * rows, pages = Math.ceil(cards.length / per);
    if (FL.page >= pages) FL.page = 0;
    const cells = grid(per, 12, gy, W - 24, gh - (pages > 1 ? 66 : 0), cols, 10, 190);
    cards.slice(FL.page * per, FL.page * per + per).forEach((cd, i) => {
      const b = cells[i]; panel(b.x, b.y, b.w, b.h, C.dark, 20);
      const cx = b.x + b.w / 2, cy = b.y + b.h * 0.4, sz = Math.min(b.w * 0.74, b.h * 0.8);
      const lineA = b.y + b.h - 40, lineB = b.y + b.h - 18;
      if (cd.type === 'other') {
        cd.e.kind === 'drone' ? icon('drone', cx, cy, sz * 0.6, C.mint) : icon('plane', cx, cy, sz * 0.5, C.mint);
        fit(cd.e.name || 'Aircraft', cx, lineA, b.w - 12, 17, C.white); fit((cd.e.owner || 'Leo') + (L && L.rescue && (cd.e.owner || 'Leo') === 'Leo' ? '  ·  Rescue pilot' : ''), cx, lineB, b.w - 12, 16, C.mint, 'center', 600);
      } else if (cd.type === 'build') {
        const tw = S.designs.find(d => d.id === cd.b.twin); if (tw) drawPlane(c, tw, cx, cy, sz, 0.12, Math.sin(U.t + i) * 0.15);
        panel(b.x + 8, b.y + 8, 62, 26, C.sun, 13); fit('REAL', b.x + 39, b.y + 21, 54, 16, C.ink);
        fit(cd.b.name, cx, lineA, b.w - 12, 17, C.white); fit('Crew  ·  ' + cd.b.date, cx, lineB, b.w - 12, 16, C.sun, 'center', 600);
      } else if (cd.type === 'design') {
        drawPlane(c, cd.d, cx, cy, sz, 0.12, Math.sin(U.t + i) * 0.15);
        if (cd.d.id === S.current) { rr(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 19); c.strokeStyle = C.mint; c.lineWidth = 3; c.stroke(); }
        fit(cd.d.name, cx, lineA, b.w - 12, 17, C.white); fit('Maverick', cx, lineB, b.w - 12, 16, C.sub, 'center', 600);
      } else { icon('plus', cx, cy, sz * 0.4, C.mint); fit('New plane', cx, lineA + 10, b.w - 12, 17, C.white); }
      U.hits.push({ ...b, fn: () => { if (cd.type === 'new') { newDesign('dart'); go('studio'); } else { FL.pick = cd; FL.sure = false; } } });
    });
    if (pages > 1) button({ x: W / 2 - 70, y: H - 68, w: 140, h: 56, icon: 'next', label: (FL.page + 1) + ' / ' + pages, fn: () => { FL.page = (FL.page + 1) % pages; } });
    if (FL.pick) this.detail(FL.pick);
  },
  detail(cd) {
    const { W, H } = U, c = U.ctx;
    U.hits = []; c.fillStyle = 'rgba(6,12,34,0.72)'; c.fillRect(0, 0, W, H);
    const w = Math.min(W - 16, 460), h = Math.min(H - 16, 430), x = (W - w) / 2, y = (H - h) / 2;
    panel(x, y, w, h, C.dark, 26);
    button({ x: x + w - 64, y: y + 8, w: 56, h: 56, icon: 'back', fn: () => { FL.pick = null; } });
    const cx = W / 2, cy = y + h * 0.3, bwid = (w - 44) / 2, by = y + h - 84;
    if (cd.type === 'other') {
      icon(cd.e.kind === 'drone' ? 'drone' : 'plane', cx, cy, 110, C.mint);
      fit(cd.e.name || 'Aircraft', cx, y + h * 0.56, w - 30, 24, C.white); fit((cd.e.owner || 'Leo') + '  ·  Drone Training Division', cx, y + h * 0.56 + 30, w - 30, 16, C.mint, 'center', 600);
      button({ x: x + 16, y: by, w: w - 32, h: 68, icon: 'door', label: 'Flight Club', active: true, fn: hub });
      return;
    }
    const d = cd.type === 'build' ? S.designs.find(q => q.id === cd.b.twin) : cd.d;
    if (d) drawPlane(c, d, cx, cy, Math.min(w * 0.6, h * 0.5), 0.15, Math.sin(U.t) * 0.25);
    fit(cd.type === 'build' ? cd.b.name : d.name, cx, y + h * 0.56, w - 30, 24, C.white);
    fit(cd.type === 'build' ? `Real plane  ·  ${cd.b.kitName}  ·  ${cd.b.date}  ·  ${cd.b.steps} steps` : 'Painted by Maverick  ·  ' + d.created, cx, y + h * 0.56 + 30, w - 30, 16, C.sun, 'center', 600);
    if (!d) return;
    if (FL.sure) {       // the confirm sits away from the first tap: red bin on one side, way out on the other
      button({ x: x + 16, y: by, w: bwid, h: 68, icon: 'back', label: 'Keep', active: true, fn: () => { FL.sure = false; } });
      button({ x: x + 28 + bwid, y: by, w: bwid, h: 68, icon: 'trash', color: C.red, fn: () => { removeDesign(d.id); FL.pick = null; FL.extra = othersFleet(); } });
      return;
    }
    button({ x: x + 16, y: by, w: bwid, h: 68, icon: 'plane', label: 'Fly', active: true, fn: () => { S.current = d.id; save(); go('fly', { site: 0 }); } });
    button({ x: x + 28 + bwid, y: by, w: bwid, h: 68, icon: 'brush', label: 'Paint', fn: () => { S.current = d.id; save(); go('studio'); } });
    if (cd.type === 'design' && S.designs.filter(q => !q.real).length > 1) button({ x: x + 8, y: y + 8, w: 56, h: 56, icon: 'trash', fn: () => { FL.sure = true; } });
  },
};
export { app, sheet, keep, touch };
