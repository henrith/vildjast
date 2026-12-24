// The paintbox. Everything outdoors is built from one kind of mark: the double-loaded
// brushstroke of kurbits, the folk painting of Dalarna, dark along one edge and light
// along the other. Strokes are stamped by the thousand onto small canvases (sprites),
// and the scene then only has to move those sprites around.
import { stream, clamp, lerp } from './rules.js';

export const rgb = h => (h.length < 6 ? [1, 2, 3].map(i => parseInt(h[i] + h[i], 16)) : [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
export const mix = (a, b, t) => {
  const p = rgb, x = p(a), y = p(b), k = clamp(t, 0, 1);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
};
export const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const TAU = Math.PI * 2;
export const LIGHT = [-0.56, -0.83]; // the sun is always up to the left, as in the old paintings

// ---------- pigment ----------
export const DUSK = '#23306a', GOLD = '#fff0a2';
// six tones from shade to sunlight: shadows lean blue and plum, lights lean yellow
export function ramp(base, { shade = DUSK, sun = GOLD, deep = 0.56, lift = 0.6 } = {}) {
  return [mix(base, shade, deep), mix(base, shade, deep * 0.62), mix(base, shade, deep * 0.28), base, mix(base, sun, lift * 0.5), mix(base, sun, lift)];
}

// ---------- paper grain ----------
let grainTile = null;
function grain() {
  if (grainTile) return grainTile;
  const n = 220, g = canvas(n, n), x = g.getContext('2d'), im = x.createImageData(n, n), r = stream('grain');
  for (let i = 0; i < n * n; i++) { const v = r(), w = (r() + r()) / 2; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v > 0.5 ? 255 : 30; im.data[i * 4 + 3] = w * w * 34; }
  x.putImageData(im, 0, 0); return (grainTile = g);
}
export function addGrain(g, w, h, a = 1) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}

// ---------- the stroke ----------
const stamps = new Map();
const SHAPES = {
  // a kurbits petal: thin where the brush lands, round where it lifts
  petal: (g, L, W) => { g.moveTo(0, 0); g.bezierCurveTo(L * 0.22, -W * 0.62, L * 0.78, -W * 0.72, L * 0.97, -W * 0.16); g.bezierCurveTo(L * 1.04, W * 0.2, L * 0.72, W * 0.62, L * 0.5, W * 0.5); g.bezierCurveTo(L * 0.3, W * 0.42, L * 0.1, W * 0.2, 0, 0); },
  leaf: (g, L, W) => { g.moveTo(0, 0); g.bezierCurveTo(L * 0.2, -W * 0.7, L * 0.7, -W * 0.6, L, 0); g.bezierCurveTo(L * 0.7, W * 0.55, L * 0.2, W * 0.62, 0, 0); },
  needle: (g, L, W) => { g.moveTo(0, -W * 0.3); g.quadraticCurveTo(L * 0.5, -W * 0.7, L, 0); g.quadraticCurveTo(L * 0.5, W * 0.5, 0, W * 0.3); g.closePath(); },
  // a vine leaf, five lobes and a stalk notch
  vine: (g, L, W) => { const s = L / 20, q = (x, y) => [x * s + L * 0.5, y * s * (W / L)], P = [[-10, 0], [-7.5, -3.2, -10.4, -8.2], [-5, -8.4, -1.6, -11], [0.4, -8.6, 2.6, -11.6], [6, -8.6, 5.6, -4.2], [9.6, -4, 11.6, 0], [9.6, 4, 5.6, 4.2], [6, 8.6, 2.6, 11.6], [0.4, 8.6, -1.6, 11], [-5, 8.4, -10.4, 8.2], [-7.5, 3.2, -10, 0]]; g.moveTo(...q(...P[0])); let last = P[0]; for (const [a, b, c, d] of P.slice(1)) { if (c === undefined) { g.lineTo(...q(a, b)); continue; } g.quadraticCurveTo(...q(a, b), ...q(c, d)); last = [c, d]; } g.closePath(); },
};
export function stamp(shape, L, W, dark, light, v = 0, Q = 2) {
  const key = shape + L + '|' + W + dark + light + v + Q; let c = stamps.get(key); if (c) return c;
  const pad = 2, w = (L * 1.08 + pad * 2) * Q, h = (W * (shape === 'vine' ? 1.3 : 1.5) + pad * 2) * Q, r = stream('stamp', shape, L, W, v), g = (c = canvas(w, h)).getContext('2d');
  c.ax = pad * Q; c.ay = c.height / 2; c.Q = Q;
  g.setTransform(Q, 0, 0, Q, c.ax, c.ay); g.beginPath(); SHAPES[shape](g, L, W);
  const gr = g.createLinearGradient(0, -W * 0.55, L * 0.08, W * 0.55); gr.addColorStop(0, light); gr.addColorStop(0.38, mix(light, dark, 0.35)); gr.addColorStop(1, dark);
  g.fillStyle = gr; g.fill(); g.save(); g.clip();
  // bristles: fine streaks that follow the stroke
  for (let i = 0; i < (shape === 'vine' ? 5 : 7); i++) {
    const y = (r() - 0.5) * W, up = y < 0; g.strokeStyle = rgba(up ? mix(light, '#ffffff', 0.35) : mix(dark, light, r() * 0.7), 0.2 + r() * 0.3); g.lineWidth = W * (0.03 + r() * 0.07);
    g.beginPath(); g.moveTo(L * 0.04, y * 0.2); g.quadraticCurveTo(L * 0.5, y * 1.15, L * (0.8 + r() * 0.24), y * 0.55); g.stroke();
  }
  if (shape === 'vine') { g.strokeStyle = rgba(mix(light, '#ffffff', 0.12), 0.5); g.lineWidth = L * 0.034; g.lineCap = 'round'; for (const a of [0, 0.62, -0.62, 1.35, -1.35]) { g.beginPath(); g.moveTo(L * 0.06, 0); g.quadraticCurveTo(L * (0.2 + Math.cos(a) * 0.2), Math.sin(a) * L * 0.12, L * (0.3 + Math.cos(a) * 0.52), Math.sin(a) * L * 0.42); g.stroke(); } }
  g.restore(); stamps.set(key, c); return c;
}
// lay one stroke down. The light edge is kept towards the sun whichever way it points.
export function lay(g, st, x, y, ang, k = 1, base = null) {
  const c = Math.cos(ang) * k, s = Math.sin(ang) * k, f = Math.cos(ang) < 0 ? -1 : 1, q = 1 / st.Q, B = base || g.base;
  g.setTransform(B[0] * c * q, B[0] * s * q, -B[0] * s * f * q, B[0] * c * f * q, B[1] + x * B[0], B[2] + y * B[0]);
  g.drawImage(st, -st.ax, -st.ay);
}
export const home = g => g.setTransform(g.base[0], 0, 0, g.base[0], g.base[1], g.base[2]);

// ---------- sprites ----------
// A sprite is a small canvas with an origin. draw(g) works in scene units around that origin.
const cache = new Map(); let tick = 0;
export function sprite(key, box, Q, draw) {
  const k = key + '@' + Q; let s = cache.get(k); if (s) { s.used = ++tick; return s; }
  const [x0, y0, x1, y1] = box, c = canvas((x1 - x0) * Q, (y1 - y0) * Q), g = c.getContext('2d');
  g.base = [Q, -x0 * Q, -y0 * Q]; g.Q = Q; g.lineCap = g.lineJoin = 'round'; home(g); draw(g); addGrain(g, c.width, c.height, 0.8);
  s = { c, x: x0, y: y0, w: x1 - x0, h: y1 - y0, used: ++tick }; cache.set(k, s);
  if (cache.size > 420) for (const [q, v] of [...cache].sort((a, b) => a[1].used - b[1].used).slice(0, 120)) cache.delete(q);
  return s;
}
export const blit = (g, s, x, y, k = 1) => g.drawImage(s.c, x + s.x * k, y + s.y * k, s.w * k, s.h * k);

// ---------- foliage ----------
// blobs: rounded masses [x, y, radius, depth 0 back .. 1 front, squash]. Strokes fan out from the
// middle of each mass, the shaded ones first and the sunlit ones on top.
export function foliage(g, r, blobs, tones, { L = 17, W = 12, density = 0.06, shape = 'petal', droop = 0, spread = 1, hole = 0.9, fill = true, jitter = 0.5, contrast = 1 } = {}) {
  const Q = g.Q, xs = blobs.map(b => b[0]), ys = blobs.map(b => b[1]), rs = Math.max(...blobs.map(b => b[2]));
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, rx = (Math.max(...xs) - Math.min(...xs)) / 2 + rs, ry = (Math.max(...ys) - Math.min(...ys)) / 2 + rs;
  const st = (t, v) => { const i = clamp(Math.floor(t), 0, 4); return stamp(shape, L, W, tones[Math.max(0, i - 1)], tones[Math.min(5, i + 1)], v, Q); };
  for (const [x, y, R, z = 0.5, q = 0.9] of [...blobs].sort((a, b) => (a[3] ?? 0.5) - (b[3] ?? 0.5))) {
    home(g);
    if (fill) { const gr = g.createRadialGradient(x - R * 0.3, y - R * 0.4 * q, R * 0.1, x, y, R); gr.addColorStop(0, tones[2]); gr.addColorStop(0.65, tones[1]); gr.addColorStop(1, tones[0]); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, R * hole, R * hole * q, 0, 0, TAU); g.fill(); }
    const n = Math.round(R * R * density * spread), a = [];
    for (let i = 0; i < n; i++) {
      const an = r() * TAU, d = Math.sqrt(r()), nx = Math.cos(an) * d, ny = Math.sin(an) * d, px = x + nx * R * 0.92, py = y + ny * R * q * 0.92;
      const lit = nx * LIGHT[0] + ny * LIGHT[1], all = (px - cx) / rx * LIGHT[0] + (py - cy) / ry * LIGHT[1];
      a.push([2.45 + (lit * 1.6 + all * 1.75 + (z - 0.5) * 0.9 + r.n(0, 0.42)) * contrast, px, py, Math.atan2(ny + 0.001, nx) , d, r()]);
    }
    a.sort((p, q2) => p[0] - q2[0]);
    for (const [t, px, py, an, d, v] of a) { let q2 = an + (v - 0.5) * jitter * 2; if (droop) q2 = lerpAngle(q2, Math.PI / 2, droop * (0.6 + d * 0.4)); lay(g, st(t, Math.floor(v * 3)), px - Math.cos(q2) * L * 0.4, py - Math.sin(q2) * L * 0.4, q2, 0.72 + v * 0.5); }
  }
  home(g);
}
const lerpAngle = (a, b, t) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * t; };

// ---------- wood ----------
// a limb painted in long strokes: shade on the right, light on the left
export function limb(g, pts, w0, w1, base, { bark = true, r = stream('limb') } = {}) {
  home(g); const n = 14, P = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, [a, b, c, d] = pts; P.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1], lerp(w0, w1, t)]); }
  const side = k => P.map(([x, y, w], i) => { const [x2, y2] = P[Math.min(n, i + 1)], [x1, y1] = P[Math.max(0, i - 1)], l = Math.hypot(x2 - x1, y2 - y1) || 1; return [x - (y2 - y1) / l * w * k / 2, y + (x2 - x1) / l * w * k / 2]; });
  const strip = (a, b, f) => { g.fillStyle = f; g.beginPath(); a.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); [...b].reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); };
  const up = P[n][1] < P[0][1], L = up ? 1 : -1, tones = ramp(base, { sun: '#ffdcae', shade: '#3a2350' });
  strip(side(-1), side(1), tones[2]); strip(side(-L), side(-L * 0.25), tones[1]); strip(side(L), side(L * 0.45), tones[4]);
  if (bark) for (let i = 0; i < n * 1.6; i++) { const j = Math.floor(r() * n), k = r() * 1.6 - 0.8, [x, y] = side(k)[j], [x2, y2] = side(k)[Math.min(n, j + 2)]; g.strokeStyle = rgba(r() > 0.5 ? tones[0] : tones[5], 0.35); g.lineWidth = Math.max(0.6, w0 * 0.07); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
}
// a whole trunk with its roots in the grass; wide(t) follows the wood from root (0) to crown (1)
export function trunk(g, r, h, w, base, { lean = 0, marks = 'bark', roots = 1 } = {}) {
  home(g); const T = ramp(base, { sun: '#ffe3b0', shade: '#38235a' }), n = 22, wob = r.n(0, w * 0.1), cx = t => Math.sin(t * 3.4) * wob + lean * t * t, wd = t => w * (0.52 + 0.16 * (1 - t)) + w * 0.62 * roots * Math.exp(-t * 11);
  const at = (t, k) => [cx(t) + wd(t) * k, 5 - Math.abs(k) * 2.4 * (1 - Math.min(1, t * 8)) - t * h], side = k => Array.from({ length: n + 1 }, (_, i) => at(i / n, k));
  const L = side(-1), Rr = side(1), W = w * 1.3, gr = g.createLinearGradient(-W, 0, W, 0); gr.addColorStop(0.12, T[5]); gr.addColorStop(0.34, T[4]); gr.addColorStop(0.52, T[3]); gr.addColorStop(0.74, T[1]); gr.addColorStop(0.92, T[0]); gr.addColorStop(1, T[2]);
  g.fillStyle = gr; g.beginPath(); L.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); [...Rr].reverse().forEach(p => g.lineTo(...p)); g.quadraticCurveTo(cx(0), 10, ...L[0]); g.closePath(); g.fill(); g.save(); g.clip();
  if (marks === 'bark') for (let i = 0; i < 26; i++) { const k = r() * 1.7 - 0.85, a = r() * 0.86, l = 0.08 + r() * 0.2; g.strokeStyle = rgba(r() > 0.42 ? T[0] : T[5], 0.28 + r() * 0.22); g.lineWidth = w * (0.05 + r() * 0.06); g.beginPath(); for (let j = 0; j <= 5; j++) { const p = at(Math.min(1, a + l * j / 5), k); j ? g.lineTo(...p) : g.moveTo(...p); } g.stroke(); }
  if (marks === 'birch') for (let i = 0; i < 19; i++) { const t = 0.02 + r() * 0.95, k = r() * 1.6 - 0.8, [x, y] = at(t, k), l = w * (0.18 + r() * 0.5); g.fillStyle = rgba('#3d2f4c', 0.85); g.beginPath(); g.moveTo(x - l, y - 1); g.quadraticCurveTo(x, y + 2.8, x + l, y - 1); g.quadraticCurveTo(x, y - 1.6 - r() * 2, x - l, y - 1); g.fill(); }
  const sh = g.createLinearGradient(0, 5 - h, 0, 5 - h * 0.62); sh.addColorStop(0, rgba('#2a2160', 0.6)); sh.addColorStop(1, rgba('#2a2160', 0)); g.fillStyle = sh; g.fillRect(-W * 2, -h, W * 4, h * 0.5); g.restore();
  return at;
}
// the mark this whole place is signed with: a comma of light followed by three dots
export function comma(g, x, y, R, f, turn = 0, dots = 3) {
  g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = f; g.beginPath(); g.moveTo(-R, R * 0.24); g.bezierCurveTo(-R * 0.98, -R * 0.62, -R * 0.3, -R * 1.02, R * 0.34, -R * 0.86); g.bezierCurveTo(-R * 0.16, -R * 0.72, -R * 0.68, -R * 0.44, -R, R * 0.24); g.fill();
  for (let i = 0; i < dots; i++) { const a = -0.98 + i * 0.27; g.beginPath(); g.arc(Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, R * (0.085 - i * 0.02), 0, TAU); g.fill(); } g.restore();
}
export function curl(g, x, y, R, f, w, d = 1, a0 = -1.9) { // a tapering spiral
  let P = []; for (let j = 0; j <= 30; j++) { const t = j / 30, a = a0 * d + d * t * 6.2 - Math.PI / 2, q = R * lerp(1, 0.12, Math.pow(t, 0.85)); P.push([x + Math.cos(a) * q, y + Math.sin(a) * q, w * Math.sin(Math.min(1, t * 1.6 + 0.12) * Math.PI * 0.62) * (1 - t * 0.45)]); }
  g.fillStyle = f; g.beginPath(); const side = k => P.map(([px, py, ww], i) => { const [bx, by] = P[Math.min(30, i + 1)], [ax, ay] = P[Math.max(0, i - 1)], l = Math.hypot(bx - ax, by - ay) || 1; return [px - (by - ay) / l * ww * k, py + (bx - ax) / l * ww * k]; }); side(0.5).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); side(-0.5).reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill();
}
export const dot = (g, x, y, R, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); };
export function flower(g, x, y, R, f, eye = '#ffd23f', n = 5, turn = 0) { for (let i = 0; i < n; i++) { const a = turn + i / n * TAU; g.fillStyle = i % 2 ? f : mix(f, '#ffffff', 0.35); g.beginPath(); g.ellipse(x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62, R * 0.55, R * 0.4, a, 0, TAU); g.fill(); } dot(g, x, y, R * 0.34, eye); }
export function fruit(g, x, y, R, f) { const t = ramp(f, { sun: '#fff1c9', shade: '#5b1f4a' }); const gr = g.createRadialGradient(x - R * 0.4, y - R * 0.45, R * 0.1, x, y, R); gr.addColorStop(0, t[5]); gr.addColorStop(0.45, t[3]); gr.addColorStop(1, t[1]); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); dot(g, x - R * 0.35, y - R * 0.4, R * 0.2, 'rgba(255,255,255,.8)'); }

// ---------- trees ----------
// week: 0 early April .. 30 end of October. Winter is passed as null.
const turnAt = { birch: 23, rowan: 21, lime: 24, apple: 25, cherry: 23, oak: 26, willow: 25, maple: 22, beech: 25 };
const LEAFY = {
  apple: { green: '#7fbd3f', gold: '#f0b03a', trunk: '#8a5f45' }, cherry: { green: '#6fb347', gold: '#f47a40', trunk: '#83504a' }, oak: { green: '#6da63c', gold: '#d8923a', trunk: '#7c6048' },
  lime: { green: '#95cc44', gold: '#f8c936', trunk: '#80624c' }, rowan: { green: '#62ab58', gold: '#f0683a', trunk: '#8d7a6c' }, willow: { green: '#a9c768', gold: '#e6cb52', trunk: '#7f6650' },
  birch: { green: '#9ccc4e', gold: '#ffcf35', trunk: '#f1ece6' }, beech: { green: '#84bf48', gold: '#e88c38', trunk: '#8f8780' }, maple: { green: '#7cb845', gold: '#f98a2e', trunk: '#7d6450' },
};
const seasonOf = (kind, wk) => {
  if (wk === null) return { bare: 1, spring: 0, turn: 1 };
  const t = turnAt[kind] ?? 24; return { bare: clamp(1 - (wk - 1.5) / 3.5, 0, 1) || clamp((wk - t - 4.5) / 4, 0, 0.86), spring: clamp(1 - (wk - 4) / 6, 0, 1), turn: clamp((wk - t) / 4.5, 0, 1) };
};
const crowns = {
  // [trunk height, trunk width, blobs] in units, for a grown tree
  apple: r => [44, 13, [[-30, -58, 24, 0.2], [30, -56, 24, 0.25], [0, -80, 27, 0.3], [-17, -72, 24, 0.6], [19, -70, 24, 0.55], [-2, -56, 24, 0.9, 0.82], [-34, -48, 15, 0.7], [35, -46, 15, 0.6]]],
  cherry: r => [50, 11, [[-26, -72, 23, 0.2], [27, -70, 23, 0.25], [0, -96, 24, 0.3], [-14, -84, 23, 0.6], [17, -82, 22, 0.6], [0, -66, 23, 0.9, 0.85]]],
  oak: r => [52, 20, [[-50, -72, 27, 0.15], [50, -70, 27, 0.2], [-26, -100, 30, 0.25], [28, -98, 30, 0.3], [0, -112, 27, 0.35], [-34, -76, 27, 0.65], [36, -72, 26, 0.6], [0, -84, 32, 0.75], [-14, -62, 22, 0.95, 0.8], [20, -60, 20, 0.95, 0.8], [-62, -58, 15, 0.6], [62, -58, 14, 0.6]]],
  lime: r => [40, 14, [[-24, -62, 27, 0.2], [25, -62, 27, 0.25], [-14, -94, 26, 0.3], [16, -92, 25, 0.35], [0, -116, 21, 0.4], [-8, -76, 28, 0.7], [12, -70, 26, 0.75], [0, -50, 24, 0.95, 0.75]]],
  rowan: r => [58, 8, [[-20, -76, 19, 0.2], [21, -74, 19, 0.25], [0, -100, 20, 0.35], [-10, -84, 20, 0.6], [12, -80, 19, 0.7], [0, -66, 17, 0.95, 0.8]]],
  birch: r => [84, 8, [[-14, -84, 17, 0.2], [15, -80, 17, 0.25], [-6, -112, 17, 0.3], [8, -106, 16, 0.4], [0, -134, 13, 0.45], [-10, -94, 17, 0.7], [11, -90, 16, 0.75], [0, -70, 16, 0.95], [-20, -66, 11, 0.6], [21, -62, 11, 0.6]]],
  beech: r => [48, 15, [[-32, -70, 27, 0.2], [33, -68, 27, 0.25], [-14, -100, 27, 0.3], [18, -98, 26, 0.35], [0, -80, 30, 0.7], [-18, -60, 23, 0.9, 0.8], [22, -58, 21, 0.9, 0.8]]],
  maple: r => [44, 14, [[-32, -66, 26, 0.2], [33, -64, 26, 0.25], [-14, -96, 27, 0.3], [17, -94, 26, 0.35], [0, -78, 30, 0.7], [-20, -58, 22, 0.9, 0.8], [22, -56, 21, 0.9, 0.8]]],
};
const shed = (blobs, r, keep) => blobs.filter(() => r() < keep);
// draws one layer of a tree: 'back' (trunk, limbs and far leaves) or 'front' (near leaves, fruit, flowers)
export function paintTree(g, kind, wk, seed = 0, layer = 'all', { fruitful = true } = {}) {
  const r = stream('tree', kind, seed), C = LEAFY[kind], S = seasonOf(kind, wk), [th, tw, blobs0] = crowns[kind](r), snow = wk === null;
  const wob = b => [b[0] + r.n(0, 2.5), b[1] + r.n(0, 2.5), b[2] * (0.93 + r() * 0.14), b[3], b[4]], blobs = blobs0.map(wob);
  const green = mix(mix(C.green, '#d3e67a', S.spring * 0.7), C.gold, S.turn), tones = ramp(green, { shade: S.turn > 0.5 ? '#6a2348' : '#1f3d63', deep: 0.54 }), leafy = 1 - S.bare;
  const back = layer !== 'front', front = layer !== 'back';
  if (back) {
    if (kind === 'willow') return;
    trunk(g, r, th + 14, tw * 0.86, C.trunk, { marks: kind === 'birch' ? 'birch' : 'bark', roots: kind === 'oak' ? 1.3 : 1 });
    for (const b of blobs) if (b[3] < 0.9) limb(g, [[0, -th * (0.62 + r() * 0.3)], [b[0] * 0.15, -th - 4], [b[0] * 0.6, lerp(-th, b[1], 0.6)], [b[0] * 0.9, b[1] + b[2] * 0.1]], tw * 0.42, tw * 0.12, C.trunk, { r, bark: false });
    if (S.bare > 0.25) { g.strokeStyle = ramp(C.trunk, { shade: '#3a2350' })[kind === 'birch' ? 0 : 1]; for (const b of blobs) for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.5, l = b[2] * (0.6 + r() * 0.55), x = b[0] * 0.92, y = b[1] + b[2] * 0.25; g.lineWidth = 0.8 + r() * 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.35, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
    if (snow) { g.fillStyle = '#ffffff'; for (const b of blobs) { if (r() < 0.7) { g.beginPath(); g.ellipse(b[0] * 0.8, b[1] + b[2] * 0.12, b[2] * 0.32, 2.4, -0.1, 0, TAU); g.fill(); } } }
  }
  const far = blobs.filter(b => b[3] < 0.5), near = blobs.filter(b => b[3] >= 0.5), opt = { birch: { L: 10.5, W: 6.4, density: 0.15, droop: 0.72, shape: 'leaf', jitter: 0.7 }, rowan: { L: 15, W: 5.6, density: 0.13, droop: 0.3, shape: 'leaf', jitter: 0.8 }, oak: { L: 19, W: 13, density: 0.052 }, maple: { L: 18, W: 13, density: 0.056 } }[kind] || {};
  if (leafy > 0.08) {
    const k = r2 => ({ ...opt, spread: clamp(leafy * 1.15, 0.1, 1), fill: leafy > 0.7 });
    if (back) foliage(g, r, far, tones, k()); if (front) foliage(g, r, near, tones, k());
  }
  if (!front) return;
  const deck = (n, f) => { for (let i = 0; i < n; i++) { const b = r.pick(blobs), a = r() * TAU, d = Math.sqrt(r()) * 0.86; f(b[0] + Math.cos(a) * b[2] * d, b[1] + Math.sin(a) * b[2] * d, r()); } };
  if (wk !== null && fruitful) {
    if ((kind === 'apple' && wk > 4 && wk < 9) || (kind === 'cherry' && wk > 2 && wk < 7)) deck(kind === 'cherry' ? 120 : 74, (x, y, v) => flower(g, x, y, 3.4 + v * 1.8, v > 0.55 ? '#ffffff' : kind === 'cherry' ? '#ffd3e2' : '#ffb9cf', '#ffd76a', 5, v * 6));
    if (kind === 'apple' && wk > 14 && S.bare < 0.5) deck(17, (x, y, v) => fruit(g, x, y, 4.2, wk < 19 ? '#c9cf5a' : v > 0.3 ? '#e4473f' : '#f0a13c'));
    if (kind === 'cherry' && wk > 11 && wk < 17) deck(26, (x, y) => { fruit(g, x, y, 2.6, '#c42147'); fruit(g, x + 4, y + 1, 2.4, '#c42147'); });
    if (kind === 'rowan') { if (wk > 6 && wk < 10) deck(17, (x, y, v) => { for (let i = 0; i < 15; i++) { const a = i * 2.4, d = Math.sqrt(i) * 1.7; dot(g, x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * 0.8, 1.35, i % 3 ? '#fffdf0' : '#e9e2b8'); } }); if (wk > 16) deck(17, (x, y) => { for (let i = 0; i < 8; i++) fruit(g, x + (i % 4 - 1.5) * 3.1, y + Math.floor(i / 4) * 3 + (i % 2), 1.95, '#ee5a2a'); }); }
    if (kind === 'lime' && wk > 12 && wk < 17) deck(46, (x, y) => dot(g, x, y, 1.5, '#fff3b0'));
    if (kind === 'oak' && wk > 20 && wk < 29) deck(12, (x, y) => { g.fillStyle = '#c98f45'; g.beginPath(); g.ellipse(x, y, 1.9, 2.8, 0, 0, TAU); g.fill(); g.fillStyle = '#7a5a3a'; g.beginPath(); g.ellipse(x, y - 2, 2.3, 1.4, 0, 0, TAU); g.fill(); });
  }
  // the painter's last touch: a few light dots, as on an old wedding chest
  if (leafy > 0.7) { g.globalAlpha = 0.8; for (const b of blobs) if (b[3] >= 0.3 && b[0] < 24) comma(g, b[0] - b[2] * 0.06, b[1] - b[2] * 0.02, b[2] * 0.78, rgba(tones[5], b[3] > 0.5 ? 0.7 : 0.9), -0.1 + r.n(0, 0.16)); for (const b of near) if (b[2] > 15 && kind !== 'birch' && kind !== 'rowan') curl(g, b[0] + b[2] * 0.12, b[1] + b[2] * 0.04, b[2] * 0.5, rgba(b[0] > 12 ? tones[4] : tones[5], 0.75), b[2] * 0.085, b[0] > 0 ? -1 : 1); g.globalAlpha = 0.6; deck(12, (x, y, v) => { if (x + y * 1.2 < -90 + v * 40) dot(g, x, y, 0.9 + v * 0.7, tones[5]); }); g.globalAlpha = 1; }
}
// the pollard willow, Skåne's own tree: a stout trunk with a wild haircut
export function paintWillow(g, wk, seed = 0, layer = 'all') {
  const r = stream('willow', seed), S = seasonOf('willow', wk), C = LEAFY.willow, T = ramp(mix(mix(C.green, '#dfe88a', S.spring * 0.6), C.gold, S.turn), { shade: '#2b4a5e' }), B = ramp(C.trunk, { sun: '#ffdcae', shade: '#3a2350' });
  if (layer !== 'front') {
    trunk(g, r, 60, 19, C.trunk, { roots: 1.1 });
    for (const [x, y, q] of [[-13, -57, 10], [0, -62, 12], [13, -56, 10]]) { const gr = g.createRadialGradient(x - 3, y - 4, 1, x, y, q); gr.addColorStop(0, B[4]); gr.addColorStop(0.6, B[2]); gr.addColorStop(1, B[0]); g.fillStyle = gr; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }
    g.fillStyle = B[0]; g.beginPath(); g.ellipse(3, -30, 4.6, 8, 0.1, 0, TAU); g.fill(); g.strokeStyle = B[4]; g.lineWidth = 1.6; g.beginPath(); g.ellipse(3, -30, 5.4, 9, 0.1, 2.2, 4.4); g.stroke();
  }
  const n = 46; for (let i = 0; i < n; i++) {
    const f = i % 3 === 0; if (f !== (layer === 'front') && layer !== 'all') { r(); r(); r(); r(); continue; }
    const q = (i / (n - 1) - 0.5) * 2, x = q * 17 + r.n(0, 2), a = -Math.PI / 2 + q * 1.12 + r.n(0, 0.1), l = 50 + r() * 26 - Math.abs(q) * 12, ex = x + Math.cos(a) * l, ey = -62 + Math.sin(a) * l + Math.abs(q) * 14;
    g.strokeStyle = B[S.bare > 0.5 ? 3 : 1]; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, -60); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, -62 + Math.sin(a) * l * 0.7, ex, ey); g.stroke();
    if (S.bare < 0.85) { const m = Math.round(15 * (1 - S.bare)), s0 = stream('w', seed, i); for (let j = 0; j < m; j++) { const t = 0.2 + j / m * 0.85, px = lerp(lerp(x, x + Math.cos(a) * l * 0.5, t), lerp(x + Math.cos(a) * l * 0.5, ex, t), t), py = lerp(lerp(-60, -62 + Math.sin(a) * l * 0.7, t), lerp(-62 + Math.sin(a) * l * 0.7, ey, t), t), tn = clamp(2.4 - q * 1.3 + t * 1.2 + s0.n(0, 0.6), 0, 4.9); lay(g, stamp('leaf', 12, 3.6, T[Math.max(0, Math.floor(tn) - 1)], T[Math.min(5, Math.floor(tn) + 1)], j % 3, g.Q), px, py, a + (j % 2 ? 0.75 : -0.75) + s0.n(0, 0.15), 0.8 + s0() * 0.4); } home(g); }
  }
}
export function paintSpruce(g, wk, seed = 0, { tall = 1, tone = '#3f7a5c' } = {}) {
  const r = stream('spruce', seed), T = ramp(tone, { shade: '#1c2f5a', sun: '#d8ec9a', deep: 0.5, lift: 0.42 }), h = 118 * tall, rows = 9;
  trunk(g, r, h * 0.5, 7, '#8a604a');
  for (let i = 0; i < rows; i++) { // bottom tier first, each hanging over the one below
    const t = i / (rows - 1), y = -12 - t * (h - 20), w = lerp(40, 7, Math.pow(t, 0.86)), n = Math.round(lerp(30, 9, t));
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j < n; j++) { const q = (j / (n - 1) - 0.5) * 2, x = q * w * (pass ? 0.72 : 1) + r.n(0, 1.2), tn = clamp(2.1 - q * 1.5 + pass * 0.9 + t * 0.5 + r.n(0, 0.45), 0, 4.9), a = Math.PI / 2 - q * 0.62 + r.n(0, 0.08); lay(g, stamp('needle', 17, 6, T[Math.max(0, Math.floor(tn) - 1)], T[Math.min(5, Math.floor(tn) + 1)], j % 3, g.Q), x * 0.8, y - 5 - (1 - Math.abs(q)) * 6 - pass * 4, a, lerp(1, 0.62, t) * (0.9 + r() * 0.3)); }
    home(g);
    if (wk === null) { g.fillStyle = '#fdfeff'; g.beginPath(); g.moveTo(-w * 0.72, y + 1); g.quadraticCurveTo(-w * 0.2, y - 12, 0, y - 13); g.quadraticCurveTo(w * 0.3, y - 11, w * 0.62, y + 1); g.quadraticCurveTo(w * 0.3, y - 5, 0, y - 4); g.quadraticCurveTo(-w * 0.4, y - 5, -w * 0.72, y + 1); g.fill(); }
  }
}
export function paintPine(g, wk, seed = 0, { lean = 0 } = {}) {
  const r = stream('pine', seed), T = ramp('#4f8a5a', { shade: '#1d3560', sun: '#e4ee9c' }), l = lean * 34;
  trunk(g, r, 108, 9, '#cf7a4a', { lean: l });
  const B = [[-22 + l * 0.8, -84, 17, 0.2, 0.55], [22 + l, -92, 17, 0.25, 0.55], [0 + l, -116, 20, 0.35, 0.6], [-10 + l, -104, 17, 0.6, 0.55], [14 + l, -106, 16, 0.65, 0.55], [30 + l, -78, 12, 0.7, 0.5], [-30 + l * 0.7, -70, 11, 0.7, 0.5]];
  for (const b of B) limb(g, [[l * 0.5, -66], [b[0] * 0.4, -72], [b[0] * 0.8, b[1] + 8], [b[0], b[1] + 5]], 4, 1.6, '#b06a48', { r, bark: false });
  foliage(g, r, B, T, { shape: 'needle', L: 11, W: 3.4, density: 0.42, jitter: 1.1 }); home(g);
  if (wk === null) { g.fillStyle = '#fff'; for (const b of B) { g.beginPath(); g.ellipse(b[0] - 1, b[1] - b[2] * 0.42, b[2] * 0.7, b[2] * 0.2, 0, 0, TAU); g.fill(); } }
}
export function paintJuniper(g, wk, seed = 0) {
  const r = stream('juniper', seed), T = ramp('#5c8c68', { shade: '#22365e', sun: '#dcebaa' });
  foliage(g, r, [[0, -12, 13, 0.3, 1], [-2, -28, 11, 0.5, 1.1], [1, -42, 8, 0.6, 1.2], [6, -10, 9, 0.8, 1]], T, { shape: 'needle', L: 10, W: 3.4, density: 0.42, droop: -0.8, jitter: 0.5 });
}
export function paintBush(g, wk, seed = 0, { flowers = '', green = '#77a84c', wide = 1 } = {}) {
  const r = stream('bush', seed), S = seasonOf('apple', wk), T = ramp(mix(mix(green, '#d3e67a', S.spring * 0.5), '#dd9a3c', S.turn * 0.8), { shade: '#1f3d63' }), B = [[-18 * wide, -10, 14, 0.3, 0.85], [17 * wide, -10, 14, 0.35, 0.85], [0, -18, 16, 0.5, 0.9], [-7 * wide, -8, 13, 0.9, 0.8], [10 * wide, -7, 12, 0.9, 0.8]];
  if (S.bare < 0.8) foliage(g, r, B, T, { L: 10, W: 7, density: 0.13, spread: 1 - S.bare }); else { g.strokeStyle = '#8a6a5a'; g.lineWidth = 1.3; for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 30 * wide; g.beginPath(); g.moveTo(x * 0.4, 2); g.quadraticCurveTo(x, -12, x * 1.5, -14 - r() * 16); g.stroke(); } if (wk === null) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -16, 20 * wide, 7, 0, 0, TAU); g.fill(); } }
  if (flowers && wk !== null && S.bare < 0.3) for (let i = 0; i < 26; i++) { const b = r.pick(B), a = r() * TAU, d = Math.sqrt(r()) * 0.9; flower(g, b[0] + Math.cos(a) * b[2] * d, b[1] + Math.sin(a) * b[2] * d * 0.85, 2.6 + r() * 1.4, flowers, '#ffd76a', 5, r() * 6); }
}
export const TREE_BOX = { oak: [-96, -156, 96, 14], birch: [-44, -160, 44, 14], lime: [-66, -150, 66, 14], willow: [-80, -146, 80, 14], spruce: [-52, -140, 52, 12], pine: [-70, -150, 90, 12], juniper: [-24, -64, 28, 8], bush: [-60, -46, 60, 10], default: [-76, -140, 76, 14] };
export function paintAny(g, kind, wk, seed, layer, o = {}) {
  if (kind === 'willow') return paintWillow(g, wk, seed, layer); if (LEAFY[kind]) return paintTree(g, kind, wk, seed, layer, o);
  if (layer === 'front') return; ({ spruce: paintSpruce, pine: paintPine, juniper: paintJuniper, bush: paintBush })[kind](g, wk, seed, o);
}
