// Vines, bunches and the ground they stand in. Each vine is a small painting chosen by
// what the simulation says about its block, so a sick vine looks sick.
import { stream, clamp, lerp } from './rules.js';
import { mix, rgba, ramp, stamp, lay, home, sprite, trunk, limb, dot, flower, fruit, comma, curl } from './paint.js';
const TAU = Math.PI * 2;
export const VINE_BOX = [-46, -112, 46, 12];
const q5 = v => Math.round(clamp(v, 0, 1) * 5) / 5;

export function bunch(g, r, x, y, k, a, b, { rot = 0, green = false, turned = 1 } = {}) {
  const R = (green ? 2.9 : 4.3) * k, rows = [[-1.5, -0.5, 0.5, 1.5], [-2, -1, 0, 1, 2], [-1.5, -0.5, 0.5, 1.5], [-1, 0, 1], [-0.5, 0.5], [0]], T = [];
  rows.forEach((w, i) => w.forEach(u => T.push([x + u * R * 1.42 + r.n(0, R * 0.12), y + i * R * 1.28 + r.n(0, R * 0.12), i])));
  g.strokeStyle = '#8a9a4a'; g.lineWidth = 1.7 * k; g.beginPath(); g.moveTo(x, y - R * 3); g.lineTo(x, y); g.stroke();
  g.fillStyle = rgba('#2a1f55', 0.3); g.beginPath(); g.ellipse(x + R * 0.8, y + R * 3.4, R * 3.1, R * 4.6, 0, 0, TAU); g.fill();
  for (const [px, py] of T) { const v = r(); if (rot && r() < rot) { fruit(g, px, py, R * 0.86, '#a98a74'); dot(g, px, py, R * 0.4, rgba('#efe6dc', 0.8)); } else { const on = r() < turned; fruit(g, px, py, R, on ? (v > 0.6 ? b : a) : v > 0.6 ? '#cdea86' : '#a9d45c'); } }
}
// k: everything that changes how a vine looks, already rounded so sprites are shared
export function vineKey(s, b, G, { st, season, wk, cropV, seed }) {
  const young = b.old ? 5 : clamp(b.age + (season ? 0 : 1), 1, 5), turn = season ? q5((wk - 23) / 6) : 0;
  return { seed, st, winter: !season, old: !!b.old, young, can: season ? q5(b.canopy / 100) : 0, turn, red: G.kind === 'red', crop: Math.min(3, Math.ceil(cropV * 2.6)), ripe: st >= 6 ? 1 : st === 5 ? clamp(Math.round(b.ripe / 0.7 * 4) / 4, 0.1, 1) : 0, sick: q5((b.dm + b.pm) / 120), rot: b.bo > 18 ? q5(b.bo / 90) : 0, prune: b.prune, a: G.skin, b: G.skin2 };
}
export const vineSprite = (v, layer, Q) => sprite('vine' + layer + JSON.stringify(v), VINE_BOX, Q, g => paintVine(g, v, layer));
function paintVine(g, v, layer) {
  const r = stream('vine', v.seed, v.old ? 'o' : 'y'), z = [0, 0.4, 0.54, 0.76, 0.92, 1][v.young], hd = 47 * Math.max(0.62, z), wood = v.old ? '#7f5c48' : '#94684a', back = layer === 'back';
  if (back) {
    trunk(g, r, hd, v.old ? 14 : 4.6 + z * 4.4, wood, { roots: v.old ? 1.15 : 0.7, lean: r.n(0, 2) });
    if (v.old) { g.fillStyle = '#3d2447'; g.beginPath(); g.ellipse(r.n(0, 1), -hd * 0.45, 1.8, 4.2, 0.2, 0, TAU); g.fill(); }
    if (z > 0.6) { for (const s of [-1, 1]) limb(g, [[0, 4 - hd], [s * 7, -hd - 5], [s * 16, -hd - 3], [s * 31, -hd - 1]], v.old ? 7.4 : 5, 2.6, wood, { r }); const T = ramp(wood); dot(g, 0, 2 - hd, v.old ? 7 : 4.6, T[2]); dot(g, -1.6, 0.4 - hd, v.old ? 4.6 : 2.8, T[4]); }
    else if (!v.winter) { const gr = g.createLinearGradient(-7, 0, 8, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#c9b9d6'); g.fillStyle = gr; g.beginPath(); g.roundRect(-7, -27, 14, 31, 3); g.fill(); g.fillStyle = 'rgba(80,50,120,.25)'; g.beginPath(); g.ellipse(0, -27, 7, 2, 0, 0, TAU); g.fill(); }
    if (v.winter) {
      const m = { short: 2, medium: 3, long: 5 }[v.prune]; g.strokeStyle = '#a87c62'; g.lineWidth = 2.6; if (z > 0.6) for (let j = 0; j < m; j++) { const x = (j - (m - 1) / 2) * 12, h = v.prune === 'short' ? 12 : 24; g.beginPath(); g.moveTo(x, -hd - 2); g.quadraticCurveTo(x + r.n(0, 3), -hd - h * 0.6, x + r.n(0, 2), -hd - h); g.stroke(); dot(g, x + 1.4, -hd - h * 0.7, 1.5, '#d79a80'); }
      g.fillStyle = '#f7faff'; g.beginPath(); g.ellipse(0, -hd - 3, z > 0.6 ? 25 : 6, 3.4, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, 4, 13, 4, 0, 0, TAU); g.fill(); return;
    }
  }
  if (v.st < 1) return;
  if (v.st === 1) { if (back) return; for (let j = 0; j < 5; j++) { const x = (j - 2) * (z > 0.6 ? 12 : 4), y = -hd - 4; for (const a of [-2.1, -1.1]) lay(g, stamp('leaf', 9, 5, '#8fb23e', '#f3f7a8', j % 3, g.Q), x, y, a, 1); home(g); dot(g, x, y - 1, 2.1, '#f3a5b4'); } return; }
  // shoots and leaves
  const can = v.can, up = (22 + can * 36) * (0.5 + z * 0.5), wide = 40 * (0.5 + z * 0.5), base = mix(mix('#5cae30', '#b4dc58', v.st === 2 ? 0.55 : 0), v.red ? '#d8443a' : '#f0b52e', v.turn), sick = mix(base, '#c2b98a', v.sick * 0.7), T = ramp(sick, { shade: v.turn > 0.5 ? '#5a1f50' : '#173e68', sun: '#fff07a', deep: 0.62, lift: 0.58 });
  const n = Math.round(lerp(13, 38, can) * (0.42 + z * 0.58)), L = lerp(15, 21, can) * (0.72 + z * 0.28), A = [];
  if (back) { g.strokeStyle = v.st < 5 ? '#8dae4e' : '#b08a52'; g.lineWidth = 1.7; for (let j = 0; j < 6; j++) { const x = (j - 2.5) * wide * 0.3; g.beginPath(); g.moveTo(x * 0.8, -hd); g.quadraticCurveTo(x + r.n(0, 2), -hd - up * 0.6, x * 1.05 + r.n(0, 4), -hd - up * 0.98); g.stroke(); } }
  for (let i = 0; i < n; i++) { const f = r(), h = r(), d = r(), x = (r() - 0.5) * 2 * wide * (1 - Math.pow(h, 3) * 0.35), y = -hd + 5 - h * up; A.push([d, x, y, h, f]); }
  A.sort((a, b2) => a[0] - b2[0]); const cut = v.st >= 4 && v.crop ? 0.52 : 0.6, mine = A.filter(a => back ? a[0] < cut : a[0] >= cut);
  const leaf = ([d, x, y, h, f]) => { const t = clamp(0.9 + d * 1.9 + h * 1.5 - x / wide * 0.95 + (f - 0.5) * 1.1, 0, 4.9) | 0, an = -Math.PI / 2 + x / wide * 1.1 + (f - 0.5) * 1.7; const spot = v.turn > 0 && v.turn < 1 && f > 0.6 ? 1 : 0; lay(g, stamp('vine', 20, 19, T[Math.max(0, t - 1 - spot)], T[Math.min(5, t + 1)], (f * 5) | 0, g.Q), x - Math.cos(an) * L * 0.4, y - Math.sin(an) * L * 0.4, an, L / 20 * (0.78 + f * 0.4)); };
  mine.forEach(leaf); home(g);
  if (v.sick > 0.15) for (const [d, x, y, h, f] of mine) if (f < v.sick + 0.1) { dot(g, x + 1, y, 2 + f * 2, rgba('#f7f1dc', 0.85)); dot(g, x - 3, y + 3, 1.4, rgba('#a98a5a', 0.7)); }
  if (back) { if (v.st >= 4 && v.crop && !v.picked) return; return; }
  if (v.st === 3) for (let j = 0; j < 6; j++) { const x = (j - 2.5) * wide * 0.32, y = -hd + r.n(1, 3); for (let i = 0; i < 9; i++) dot(g, x + r.n(0, 2.6), y + i * 1.3 - 4, 1.35, i % 2 ? '#fffbe0' : '#e6efa0'); }
  // young curled tendrils on top, always reaching
  if (v.st < 6 && z > 0.5) for (const [x, d] of [[-wide * 0.5, 1], [wide * 0.42, -1]]) curl(g, x, -hd - up - 1, 4.6, T[4], 1.5, d, 0.8);
}
export const bunchSprite = (v, Q) => sprite('bunch' + [v.st > 4 ? v.a + v.b + v.ripe : 'g', v.st, v.rot, v.seed].join(), [-20, -18, 22, 40], Q, g => { const r = stream('b', v.seed); bunch(g, r, 0, 0, 1, v.a, v.b, { rot: v.rot * 0.8, green: v.st === 4, turned: v.st >= 6 ? 1 : v.st === 5 ? v.ripe : 0 }); });

// ---------- the bed a block stands in ----------
const COVER = { clover: '#6fb84e', meadow: '#8ccb56', rye: '#a9bf52', bare: '#a8714a' };
export function bed(g, s, b, P, wk) {
  const { x, y, w, k } = P, h = 38 * k, r = stream('bed', b.id, s.siteId), winter = wk === null, soil = ramp(winter ? '#e9f0fb' : '#a5683f', { shade: winter ? '#8fa6d8' : '#3c1f58', sun: '#ffd49a' });
  const ring = (m, dy = 0) => { g.beginPath(); const n = 34; for (let i = 0; i <= n; i++) { const a = i / n * TAU, sq = v => Math.sign(v) * Math.pow(Math.abs(v), 0.42), px = x + w / 2 + sq(Math.cos(a)) * (w / 2 + 4 - m) + Math.sin(i * 2.7 + b.id) * 1.6, py = y + h * 0.46 + dy + sq(Math.sin(a)) * (h * 0.56 - m * 0.62) + Math.cos(i * 1.9 + b.id) * 1.2; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); };
  g.fillStyle = rgba('#23306a', 0.16); ring(-5, 5); g.fill(); const gr = g.createLinearGradient(0, y - 6, 0, y + h); gr.addColorStop(0, soil[4]); gr.addColorStop(1, soil[1]); ring(0); g.fillStyle = gr; g.fill(); g.save(); ring(0); g.clip();
  for (let i = 0; i < 90; i++) { const t = 1 + r() * 3.6 | 0; g.globalAlpha = 0.6; lay(g, stamp('leaf', 17, 6, soil[t - 1], soil[Math.min(5, t + 1)], i % 3, g.Q), x + r() * w, y - 4 + r() * (h + 8), r.n(0, 0.12), 0.6 + r() * 0.6); } g.globalAlpha = 1; home(g); g.restore();
  if (b.sold) { for (let i = 0; i < 230; i++) { const px = x + 10 + r() * (w - 20), py = y + r() * h; g.strokeStyle = '#7fae45'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, py + 5); g.lineTo(px + r.n(0, 1), py - 14); g.stroke(); if (!winter) for (let j = 0; j < 3; j++) dot(g, px + r.n(0, 2.6), py - 13 + r.n(0, 3), 2.3, ['#ffdf3a', '#ffcf1f', '#fff08a'][j]); } return; }
  if (winter) { // a soft quilt of snow, with last summer's stalks sticking out
    g.save(); ring(0); g.clip(); for (let i = 0; i < 15; i++) { const px = x + (i + 0.5) / 15 * w, R = 17 + r() * 12, py = y + h * (0.24 + (i % 3) * 0.24), q = g.createRadialGradient(px - R * 0.3, py - R * 0.5, 1, px, py, R); q.addColorStop(0, '#ffffff'); q.addColorStop(0.6, '#f4f8ff'); q.addColorStop(1, 'rgba(214,226,248,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(px, py, R * 1.25, R * 0.62, 0, 0, TAU); g.fill(); } g.restore();
    for (let i = 0; i < w / 13; i++) { const px = x + 14 + r() * (w - 28), py = y + 5 + r() * (h - 8); if (s.cover !== 'bare') for (const a of [-0.3, 0.06, 0.34]) lay(g, stamp('needle', 13, 2.4, '#b08a5a', '#f0dcae', i % 3, g.Q), px, py, -Math.PI / 2 + a, 0.55 + r() * 0.45); home(g); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(px, py + 1, 5, 2, 0, 0, TAU); g.fill(); } return; }
  const cover = s.cover, T = ramp(COVER[cover], { deep: 0.45 }), N = cover === 'bare' ? 10 : Math.round(w * 0.95), sp = []; for (let i = 0; i < N; i++) sp.push([y + 3 + r() * (h - 4), x + 9 + r() * (w - 18), r(), r()]); sp.sort((a, c) => a[0] - c[0]);
  if (cover === 'bare') { for (let i = 0; i < 9; i++) { g.strokeStyle = rgba(soil[0], 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 14 + i * (w - 28) / 8, y + 2); g.quadraticCurveTo(x + 10 + i * (w - 28) / 8, y + h / 2, x + 9 + i * (w - 28) / 8, y + h - 2); g.stroke(); } }
  else for (const [py, px, v, q] of sp) {
    const t = clamp(2.6 + (v - 0.5) * 2.4, 1, 4) | 0, grow = clamp((wk + 2) / 9, 0.45, 1);
    if (cover === 'clover') { for (const a of [-2.5, -1.57, -0.64]) lay(g, stamp('petal', 7, 6.4, T[t - 1], T[t + 1], 0, g.Q), px, py, a, 0.8 * grow + q * 0.3); home(g); if (wk > 4 && q > 0.72) { const f = v > 0.45 ? '#ffffff' : '#ff9dc4'; for (let j = 0; j < 7; j++) dot(g, px + Math.cos(j) * 2.4, py - 7 + Math.sin(j * 1.7) * 2.2, 1.7, j % 2 ? f : mix(f, '#d98ab8', 0.35)); } }
    else { const tall = cover === 'rye' ? 1.5 : 1, ripe = cover === 'rye' && wk > 14 ? 1 : 0; for (const a of [-0.22, 0.05, 0.26]) lay(g, stamp('needle', 14, 3.4, ripe ? '#c79a45' : T[t - 1], ripe ? '#ffe59a' : T[t + 1], 0, g.Q), px + a * 8, py + 2, -Math.PI / 2 + a, tall * grow * (0.7 + q * 0.5)); home(g); if (cover === 'meadow' && wk > 5 && wk < 24 && q > 0.62) flower(g, px, py - 11 * grow, 3 + v * 1.4, ['#ff5a4f', '#6a86f0', '#ffffff', '#ffb52e', '#ff9dc8'][(v * 5) | 0], v > 0.7 ? '#4a2545' : '#ffd23f', 5, v * 6); }
  }
  if (b.mulched) for (let i = 0; i < w * 0.3; i++) lay(g, stamp('needle', 16, 2.6, '#c99a45', '#fff0a8', i % 3, g.Q), x + 14 + r() * (w - 34), y + 5 + r() * (h - 8), r.n(0, 0.5), 0.8 + r() * 0.5); home(g);
}
export function posts(g, P, winter) {
  const { x, y, w, k } = P, base = y + 19 * k, top = base - 92 * k; for (const px of [x + 16, x + w - 16]) { const r = stream('post', px); g.fillStyle = rgba('#23306a', 0.22); g.beginPath(); g.ellipse(px + 7 * k, base + 1, 11 * k, 3 * k, 0, 0, TAU); g.fill(); const b = g.base; g.base = [b[0] * k, b[1] + px * b[0], b[2] + base * b[0]]; trunk(g, r, 92, 7.4, '#b98a62', { roots: 0.1 }); g.fillStyle = winter ? '#f7faff' : '#e6c39a'; g.beginPath(); g.ellipse(0, -87, winter ? 5.4 : 3.6, winter ? 3.4 : 1.6, 0, 0, TAU); g.fill(); g.base = b; home(g); }
  for (const f of [18, 44]) { g.strokeStyle = 'rgba(120,110,150,.65)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x + 16, top + f * k); g.quadraticCurveTo(x + w / 2, top + f * k + 2.4, x + w - 16, top + f * k); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + 16, top + f * k - 0.8); g.quadraticCurveTo(x + w / 2, top + f * k + 1.6, x + w - 16, top + f * k - 0.8); g.stroke(); }
}
