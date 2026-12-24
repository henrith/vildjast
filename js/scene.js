// Where things stand in the picture, and the invisible layer on top of the painting that
// you can press, tab to and hear read out. The painting itself is stage.js.
import { clamp, stream } from './rules.js';
import { GRAPES } from './world.js';
import { stageOf, bearing } from './sim.js';
import { icon, esc } from './art.js';
import { garden, GUARD, standAt, weekOf, skyNow } from './stage.js';
import { compose, stand, put, SIZE, YARD, TALLYARD } from './gouache/view.js';

export function layout(tall, ratio = 0) {
  if (ratio) { // the desktop picture stretches to fill the height beside the panel
    const W = 960, H = Math.round(clamp(W * ratio, 620, 980)), hz = Math.round(H * 0.24), y0 = hz + 160, gap = (H - 62 - y0) / 3, k = clamp(gap / 122, 0.78, 1.12);
    return { W, H, hz, tall: false, mid: true, plots: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: 28 + (i % 2) * 474, y: y0 + Math.floor(i / 2) * gap, w: 430, n: 6, k })), house: [124, hz + 72, 1.02], sun: [838, 82, 1], sheep: [[446, hz + 66], [512, hz + 55], [650, hz + 72]] };
  }
  return tall
    ? { W: 640, H: 870, hz: 184, tall, plots: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: 18 + (i % 2) * 318, y: 362 + Math.floor(i / 2) * 126, w: 286, n: 4, k: 1 })), house: [102, 184 + 58, 0.86], sun: [556, 72, 0.9], sheep: [[372, 262], [428, 250], [566, 268]] }
    : { W: 1200, H: 640, hz: 190, tall, plots: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: (i < 4 ? 244 : 48) + (i % 4) * (i < 4 ? 238 : 284), y: i < 4 ? 364 : 536, w: i < 4 ? 218 : 256, n: i < 4 ? 3 : 4, k: i < 4 ? 0.9 : 1.04 })), house: [124, 288, 1.16], sun: [1040, 92, 1.1], sheep: [[450, 266], [520, 254], [610, 268]] };
}
// the painted hillside: one place seen in depth, so everything has a distance and a size
export function hillside(s, tall, ratio = 0, title = false) {
  if (title) { const W = tall ? 640 : 960, H = Math.round(clamp(W * ratio, tall ? 1000 : 470, tall ? 1500 : 1250)), up = Math.round(tall ? H * 0.27 : Math.max(150, H * 0.31)), C = compose(s.siteId, W, H, up, tall ? 980 : Math.max(620, H - up)); return { W, H, C, tall, mid: !tall, plots: C.plots, sun: C.sun, house: [0, 0, 1] }; }
  const W = tall ? 640 : 960, H = tall ? Math.round(clamp(640 * (ratio || 1.36), 860, 1180)) : Math.round(clamp(960 * (ratio || 0.8), 620, 980)), C = compose(s.siteId, W, H); return { W, H, C, tall, mid: !tall, plots: C.plots, sun: C.sun, house: [W * (tall ? 0.175 : 0.15), H * 0.316, tall ? 0.9 : 1] };
}
// feet of each animal as fractions of the picture, the same for every place
const FEET = { worm: [0.468, 0.622, 0, 30], ladybird: [0.530, 0.792, 0, 30], bumblebee: [0.590, 0.505, 0.9, 34], hedgehog: [0.105, 0.788, 0, 34], bat: [0.46, 0.12, 0, 26], lizard: [0.468, 0.93, 0, 34], toad: [0.140, 0.368, 0, 30], lapwing: [0.585, 0.366, 0, 30], glowworm: [0.930, 0.790, 0, 34], orchid: [0.975, 0.628, 0, 40], mantis: [0.432, 0.760, 0, 40], bee: [0.500, 0.560, 0.9, 30], owl: [0.522, 0.330, 0, 34], stork: [0.476, 0.352, 0, 30] };
const FLIES = ['bat', 'bumblebee', 'bee'];
const EWES = { tall: [[0.62, 0.378], [0.30, 0.492], [0.74, 0.484], [0.25, 0.640]], wide: [[0.62, 0.376], [0.30, 0.488], [0.74, 0.482], [0.24, 0.640], [0.68, 0.636]] };
function onHill(s, L, awake, season, wk) {
  const { C, W, H } = L, Y = L.tall ? TALLYARD : YARD, out = Object.keys(s.critters).filter(k => k !== 'cat' && awake[k] !== false && (FEET[k] || k === 'kestrel')).map((id, i) => {
    if (id === 'kestrel') { const [x, , z] = C.spot(...Y.kestrel), p = put(C, x, z, s.kit.kestrel ? 5.55 : 0); return { id, x: p[0], y: p[1], dist: p[2] - 0.6, min: 26, ph: i * 0.7 }; }
    const [fx, fy, h, small] = FEET[id]; if (id === 'bat' && s.weather?.[wk]?.sky === 'sun') { const p = put(C, C.house[0] + (L.tall ? 4.0 : 4.4), C.house[2] + 1.6, 2.6); return { id, x: p[0], y: p[1], dist: p[2] - 1.4, min: 24, hang: true, ph: 0 }; } if (id === 'bat') return { id, x: fx * W, y: C.up + fy * C.h, dist: 12, min: small, fly: true, ph: i * 0.7 }; const [x, , z] = C.spot(fx, fy), p = put(C, x, z, h); return { id, x: p[0], y: p[1], dist: p[2] - 0.5, min: small, fly: FLIES.includes(id), ph: i * 0.7, f: ['glowworm', 'orchid', 'lizard', 'owl'].includes(id) ? -1 : 1 }; });
  if (s.kit.sheep && (!season || wk < 3)) EWES[L.tall ? 'tall' : 'wide'].forEach(([a, b], i) => { const [x, , z] = C.spot(a, b), p = put(C, x, z); out.push({ id: 'sheep', x: p[0], y: p[1], dist: p[2], f: i % 2 ? -1 : 1, ph: i }); });
  for (const p of out) { const k = Math.max(C.E.f / p.dist, p.min || 24); p.r = Math.max(L.tall ? 28 : 20, k * (SIZE[p.id] || 1) * (p.id === 'sheep' ? 0.45 : 0.25)); p.cy = p.y - k * (SIZE[p.id] || 1) * (p.id === 'sheep' ? 0.4 : 0.18); } return out;
}
const CRPOS = {
  wide: { worm: [1080, 398], ladybird: [262, 474], bumblebee: [600, 316], hedgehog: [40, 474], bat: [540, 100], kestrel: [928, 234], lizard: [1112, 470], toad: [30, 402], lapwing: [640, 262], glowworm: [316, 612], orchid: [1180, 500], mantis: [430, 612], bee: [760, 330], owl: [420, 262], stork: [250, 268] },
  tall: { worm: [320, 480], ladybird: [320, 602], bumblebee: [330, 312], hedgehog: [250, 842], bat: [330, 70], kestrel: [460, 240], lizard: [574, 846], toad: [44, 842], lapwing: [330, 240], glowworm: [150, 846], orchid: [622, 656], mantis: [420, 846], bee: [430, 330], owl: [400, 262], stork: [240, 270] },
};
const midPets = L => { const y = i => L.plots[i * 2].y; return { worm: [480, y(1) + 14], ladybird: [480, y(2) - 56], bumblebee: [600, L.hz + 90], hedgehog: [30, y(3) + 48], bat: [430, 96], kestrel: [742, L.hz - 2], lizard: [480, y(3) + 46], toad: [30, L.hz + 122], lapwing: [560, L.hz + 62], glowworm: [934, y(2) + 48], orchid: [936, y(1) + 40], mantis: [300, y(3) + 46], bee: [690, L.hz + 96], owl: [410, L.hz + 60], stork: [280, L.hz + 66] }; };
export function petsIn(s, L) {
  const season = s.phase === 'season', wk = weekOf(s) ?? 0, x = season ? s.week < 0 ? { sky: 'sun', rain: 0 } : s.weather[wk] : null, pos = L.C ? null : L.mid ? midPets(L) : CRPOS[L.tall ? 'tall' : 'wide'];
  const awake = { glowworm: season && wk > 11 && wk < 20, bat: season, lizard: season && x?.sky === 'sun', toad: season, bumblebee: season && wk > 4 && wk < 25, ladybird: season, orchid: season && wk > 7 && wk < 16, worm: season && x?.rain > 6, hedgehog: season, lapwing: season && wk < 22, kestrel: true, mantis: season && wk > 12, bee: season && wk > 1 && wk < 24, owl: season, stork: season && wk < 20 };
  if (L.C) return onHill(s, L, awake, season, wk);
  const out = Object.keys(s.critters).filter(k => k !== 'cat' && awake[k] !== false).map((k, i) => ({ id: k, x: pos[k][0], y: pos[k][1], fly: FLIES.includes(k), ph: i * 0.7 }));
  if (s.kit.sheep && (!season || wk < 3)) L.sheep.forEach(([a, b], i) => out.push({ id: 'sheep', x: a, y: b, f: i === 1 ? -1 : 1, ph: i })); return out;
}
const strip = t => t.replace(/<svg[^>]*>|<\/svg>/g, '');
// a line drawn round the plot by hand
const loop = (P, i) => { const r = stream('loop', i), n = P.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = P.map(([a, b]) => [a + r() * 4 - 2, b + r() * 3 - 1.5]), f = ([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`, soft = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(0.5, 16 / l); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }; let d = ''; for (let k = 0; k < n; k++) { const a = q[k], p = q[(k + n - 1) % n], c = q[(k + 1) % n]; d += `${k ? 'L' : 'M'}${f(soft(a, p))} Q${f(a)} ${f(soft(a, c))} `; } return d + 'Z'; };
function plot(s, b, P, sel) {
  const { x, w, k } = P, y = P.poly ? P.y - 38 * k : P.y, season = s.phase === 'season', st = season ? stageOf(b) : 0, h = 38 * k, top = P.poly ? P.roof + 2 : y - 82 * k, f = [];
  const disc = (i, col, j, bg = '#fffaf4') => `<g transform="translate(${(x + w - 22 - j * 33).toFixed(1)},${(top - 6).toFixed(1)})"><g class="flag"><circle cy="2" r="15.4" fill="#3a1b45" opacity=".28"/><circle r="15" fill="${bg}"/><svg x="-10.5" y="-10.5" width="21" height="21" viewBox="0 0 24 24" color="${col}">${strip(icon(i))}</svg></g></g>`;
  if (season && b.grape && !b.picked) { if (b.dm > 18 || b.pm > 18) f.push(['mould', '#8c5aa8']); if (b.bo > 14) f.push(['mould', '#8a6a4a']); if (b.water < 20 && st > 0) f.push(['drop', '#d9722b']); if (b.canopy > 76) f.push(['leaf', '#3f8a4a']); if (st >= 6 && bearing(b)) f.push(['basket', '#d4405f']); }
  let o = f.slice(0, 4).map(([i, c], j) => disc(i, c, j)).join(''); if (b.picked && season && b.grape) o += disc('check', '#2f6b3a', 0, '#d5f0a8');
  if (b.nb) o += ''; else if (b.sold) o += `<text x="${x + w / 2}" y="${P.poly ? P.y - 26 * k : y - 24}" text-anchor="middle" class="sgn">Evert's rapeseed field</text>`; else if (!b.grape) o += `<text x="${x + w / 2}" y="${P.poly ? P.y - 26 * k : y - 6}" text-anchor="middle" class="sgn">Empty</text>`;
  const name = b.sold ? (b.nb ? `The neighbour's ${GRAPES[b.nb].name}` : "Evert's rapeseed field") : b.grape ? `${GRAPES[b.grape].name}, block ${b.id + 1}` : `Empty block ${b.id + 1}`, up = b.grape && !b.sold ? top - 20 * k : y - 44 * k;
  return `<g class="plot${sel ? ' sel' : ''}" role="button" tabindex="0" id="plot${b.id}" data-a="block" data-v="${b.id}" aria-label="${esc(name)}">${P.poly ? `<path class="ring" d="${loop(b.grape && !b.sold ? P.poly : P.base, b.id)}"/>` : `<rect class="ring" x="${x - 6}" y="${up}" width="${w + 12}" height="${y + h - up + 12}" rx="22"/>`}${o}</g>`;
}
// the tomte shows himself three times a season, and on the step on a winter evening
export function tomteSpot(s, L, evening) {
  const [hx, hy, hk] = L.house, seen = s.tomte?.seen?.[s.year] || [], C = L.C, foot = (fx, fy) => { const [a, , c] = C.spot(fx, fy), p = put(C, a, c); return { x: p[0], y: p[1], dist: p[2] - 0.4 }; }; if (C && s.phase === 'winter') { if (!evening || seen.includes('w')) return null; const p = put(C, C.house[0] + 0.95, C.house[2] + 4.1); return { x: p[0], y: p[1], dist: p[2] - 1 }; } if (s.phase === 'winter') return evening && !seen.includes('w') ? { x: hx + 28 * hk, y: hy + 6 } : null; if (s.phase !== 'season' || s.week < 0) return null;
  const r = stream('tomte', s.seed, s.year), at = [r.int(2, 8), r.int(11, 18), r.int(20, 27)], i = at.indexOf(s.week); if (i < 0 || seen.includes(s.week)) return null; if (C) return foot(...[[0.285, 0.336], [0.43, 0.352], [0.905, 0.352], [0.528, 0.612], [0.505, 0.462]][(r.int(0, 4) + i * 2) % 5]); const T = garden(s.siteId, L), P = L.plots, n = (r.int(0, 4) + i * 2) % 5;
  return n === 0 ? { x: hx + 96 * hk, y: hy + 2 } : n < 3 ? { x: T[n][1] + (n === 1 ? -22 : 20) * T[n][3], y: T[n][2] + 2 } : { x: P[n === 3 ? 1 : 4].x - 4, y: P[n === 3 ? 1 : 4].y + 22 };
}
export function overlay(s, L, { sel = -1, evening = false } = {}) {
  if (L.C) return over(s, L, sel, evening);
  const spot = (id, x, y, r, a, v, label) => `<circle ${id ? `id="${id}"` : ''} class="spot" cx="${x}" cy="${y}" r="${r}" role="button" tabindex="0" data-a="${a}" ${v ? `data-v="${v}"` : ''} aria-label="${label}"/>`, [tk, tx, ty, tr] = garden(s.siteId, L)[0], [hx, hy, hk] = L.house, w = skyNow(s) || 'winter', tm = tomteSpot(s, L, evening);
  return { vines: s.blocks.map((b, i) => plot(s, b, L.plots[i], sel === b.id)).join(''), life: petsIn(s, L).map((p, i) => spot(p.id === 'sheep' ? '' : 'pet-' + p.id, p.x, p.y, 30, 'pet', p.id, p.id)).join('') + spot('guard', tx, ty - 66 * tr, 52 * tr, 'tree', tk, 'The old tree by the house') + spot('door', hx, hy - 24 * hk, 34 * hk, 'door', '', 'The house') + (w === 'sun' || w === 'winter' ? spot('sunny', L.sun[0], L.sun[1], 50, 'sun', '', w === 'sun' ? 'The sun' : evening ? 'The moon. Make it day' : 'The sun. Let evening come') : '') + spot('cat', standAt(L, sel).cat[0], standAt(L, sel).cat[1] - 16, 24, 'pet', 'cat', 'Korken the cat') + (tm ? spot('tomte', tm.x, tm.y - 14, 24, 'tomte', '', 'Something red') : '') };
}
const dot = (id, x, y, r, a, v, label) => `<circle ${id ? `id="${id}"` : ''} class="spot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" role="button" tabindex="0" data-a="${a}" ${v ? `data-v="${v}"` : ''} aria-label="${label}"/>`;
function over(s, L, sel, evening) {
  const { C, W, H } = L, [tx, ty, tz, tk] = C.trees[0], t = put(C, tx, tz, 4.4 * tk), tr = C.E.f / t[2] * 2.3 * tk, w = skyNow(s) || 'winter', c = stand(C, sel).cat, h = put(C, C.house[0], C.house[2] + 2.4, 1.6), hk = C.E.f / h[2], tm = tomteSpot(s, L, evening), least = L.tall ? 26 : 18;
  return { vines: s.blocks.map((b, i) => [L.plots[i].y, plot(s, b, L.plots[i], sel === b.id)]).sort((a, b) => a[0] - b[0]).map(q => q[1]).join(''), life: dot('guard', t[0], t[1], Math.max(least, tr), 'tree', treeOf(s.siteId), 'The old tree by the house') + dot('door', h[0], h[1], hk * 2, 'door', '', 'The house') + (w === 'sun' || w === 'winter' ? dot('sunny', C.sun[0], C.sun[1], 44, 'sun', '', w === 'sun' ? 'The sun' : evening ? 'The moon. Make it day' : 'The sun. Let evening come') : '') + petsIn(s, L).map(p => dot(p.id === 'sheep' ? '' : 'pet-' + p.id, p.x, p.cy, p.r, 'pet', p.id, p.id)).join('') + dot('cat', c[0], c[1] - c[2] * 0.3, Math.max(least, c[2] * 0.6), 'pet', 'cat', 'Korken the cat') + (tm ? dot('tomte', tm.x, tm.y - 14, Math.max(least, 22), 'tomte', '', 'Something red') : '') };
}
const treeOf = id => GUARD[id] || garden(id, { W: 0, hz: 0 })[0][0];
