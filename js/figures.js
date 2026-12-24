// Everyone who lives here, painted. Grape people, the cat, the grower and the animals are
// built from shaded forms: a base, a cool side away from the sun, a warm edge towards it
// and an outline in a darker shade of the thing's own colour.
import { stream, clamp, lerp } from './rules.js';
import { mix, rgba, ramp, stamp, lay, home, sprite, trunk, limb, dot, flower, comma, curl, addGrain, rgb } from './paint.js';
import { GRAPES } from './world.js';
const TAU = Math.PI * 2, INK = '#4a2545', EDGE = '#2f1140';

// ---------- a shaded form from any path ----------
const boxes = new Map(); let probe = null;
export function bbox(d) {
  if (boxes.has(d)) return boxes.get(d); probe ??= document.createElementNS('http://www.w3.org/2000/svg', 'path'); probe.setAttribute('d', d);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const l = probe.getTotalLength(); for (let i = 0; i <= 40; i++) { const p = probe.getPointAtLength(l * i / 40); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const b = [x0, y0, x1 - x0, y1 - y0]; boxes.set(d, b); return b;
}
const warm = h => { const [r, gg, b] = rgb(h); return r - b > 34 && r > gg; };
export const ELL = (x, y, a, b = a) => `M${x - a},${y} A${a},${b} 0 1 1 ${x + a},${y} A${a},${b} 0 1 1 ${x - a},${y}Z`;
export function form(g, d, f, { edge = 2.2, soft = 1, gloss = false, k = 1, line = null } = {}) {
  const P = typeof d === 'string' ? new Path2D(d) : d, [x, y, w, h] = bbox(d), m = Math.min(w, h), b = clamp(m * 0.17, 0.8, 11) * k, T = ramp(f, { shade: warm(f) ? '#8a2a52' : '#4b2a86', sun: '#fff3c0', deep: 0.5, lift: 0.62 });
  g.save(); g.fillStyle = f; g.fill(P); g.clip(P);
  const gr = g.createLinearGradient(x + w * 0.12, y, x + w * 0.72, y + h); gr.addColorStop(0, rgba(T[4], 0.95 * soft)); gr.addColorStop(0.42, rgba(f, 0)); gr.addColorStop(1, rgba(T[1], 0.62 * soft)); g.fillStyle = gr; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  const cres = (dx, dy, col) => { const q = new Path2D(); q.rect(x - 60, y - 60, w + 120, h + 120); q.addPath(P, new DOMMatrix().translate(dx, dy)); g.fillStyle = col; g.fill(q, 'evenodd'); };
  if (m > 5) { cres(-b, -b * 1.15, rgba(T[1], 0.55)); cres(b * 0.42, b * 0.5, rgba(T[5], 0.75)); }
  if (gloss) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x + w * 0.3, y + h * 0.24, m * 0.13, m * 0.08, -0.6, 0, TAU); g.fill(); }
  g.restore(); if (edge) { g.strokeStyle = line || mix(f, EDGE, 0.62); g.lineWidth = edge; g.lineJoin = 'round'; g.stroke(P); }
}
export const stroke = (g, d, w, f) => { g.strokeStyle = f; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
export const blushes = (g, x1, x2, y, r, a = 0.5) => { for (const x of [x1, x2]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba('#ff5277', a)); q.addColorStop(1, rgba('#ff5277', 0)); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r, r * 0.72, 0, 0, TAU); g.fill(); } };
// big wet eyes; look = [dx, dy]
export function eyes(g, x1, x2, y, r, { shut = false, white = false, look = [0, 0], ink = '#35163c' } = {}) {
  for (const x of [x1, x2]) {
    if (shut) { g.strokeStyle = white ? '#fff' : ink; g.lineWidth = r * 0.52; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - r * 0.25, r * 0.86, 0.35, Math.PI - 0.35); g.stroke(); continue; }
    if (white) { g.fillStyle = '#fffaf4'; g.beginPath(); g.ellipse(x, y, r * 1.36, r * 1.56, 0, 0, TAU); g.fill(); }
    const cx = x + look[0] * r * 0.4, cy = y + look[1] * r * 0.4, q = g.createLinearGradient(0, cy - r, 0, cy + r * 1.2); q.addColorStop(0, ink); q.addColorStop(1, mix(ink, '#a0508a', 0.45)); g.fillStyle = q; g.beginPath(); g.ellipse(cx, cy, r, r * 1.2, 0, 0, TAU); g.fill();
    dot(g, cx - r * 0.3, cy - r * 0.46, r * 0.4, '#fff'); dot(g, cx + r * 0.34, cy + r * 0.44, r * 0.19, 'rgba(255,255,255,.85)');
  }
}

// ---------- old line drawings, repainted ----------
// Reads the simple SVG markup in art.js and lays every shape down as a shaded form.
const attrs = t => { const o = {}; for (const [, k, v] of t.matchAll(/([\w:-]+)="([^"]*)"/g)) o[k] = v; return o; };
function moveBy(g, t) { for (const [, f, a] of t.matchAll(/(\w+)\(([^)]*)\)/g)) { const v = a.split(/[ ,]+/).map(Number); if (f === 'translate') g.translate(v[0], v[1] || 0); else if (f === 'scale') g.scale(v[0], v[1] ?? v[0]); else if (f === 'rotate') { g.translate(v[1] || 0, v[2] || 0); g.rotate(v[0] * Math.PI / 180); g.translate(-(v[1] || 0), -(v[2] || 0)); } } }
const col = (v, cur) => (!v || v === 'none' ? null : v === 'currentColor' ? cur : v.startsWith('var(') ? '#fff' : v);
export function paintSVG(g, markup, cur = INK, after = null) {
  const st = [cur]; for (const [, end, tag, raw, self] of markup.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    if (tag === 'g' || tag === 'svg') { if (end) { g.restore(); st.pop(); continue; } g.save(); const a = attrs(raw); st.push(a.color || st[st.length - 1]); if (a.opacity) g.globalAlpha *= +a.opacity; if (tag === 'svg' && a.viewBox) { const [x, y, w, h] = a.viewBox.split(' ').map(Number), k = Math.min(+a.width / w, +a.height / h); g.translate(+a.x || 0, +a.y || 0); g.scale(k, k); g.translate(-x, -y); } if (a.transform) moveBy(g, a.transform); if (self) { g.restore(); st.pop(); } continue; }
    if (end) continue; if (tag === 'fig') { const a = attrs(raw); paintCritter(g, a.id, {}); continue; } const a = attrs(raw), C = st[st.length - 1], fill = col(a.fill ?? (tag === 'path' ? '#000' : null), C), sk = col(a.stroke, C), sw = +(a['stroke-width'] || 1);
    let d = null; if (tag === 'circle') d = ELL(+a.cx || 0, +a.cy || 0, +a.r); else if (tag === 'ellipse') d = ELL(+a.cx || 0, +a.cy || 0, +a.rx, +a.ry); else if (tag === 'path') d = a.d;
    else if (tag === 'rect') { const x = +a.x || 0, y = +a.y || 0, w = +a.width, h = +a.height, r = Math.min(+a.rx || 0, w / 2, h / 2); d = r ? `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y}Z` : `M${x},${y} h${w} v${h} h${-w}Z`; }
    if (!d) continue; g.save(); if (a.opacity) g.globalAlpha *= +a.opacity; if (a.transform) moveBy(g, a.transform); if (a['stroke-dasharray']) g.setLineDash(a['stroke-dasharray'].split(' ').map(Number));
    const inked = sk === INK && fill && sw >= 1.5, fa = +(a['fill-opacity'] ?? 1);
    if (inked && fa === 1 && /^#\w{6}$/.test(fill)) { form(g, d, fill, { edge: sw * 0.8, soft: after ? 0.8 : 1 }); after?.(d, fill); } else { const P = new Path2D(d); if (fill) { g.save(); g.globalAlpha *= fa; const big = /^#\w{6}$/.test(fill) && !sk && bbox(d)[2] > 60 && !a.opacity; if (big) { const [x, y, w, h] = bbox(d), q = g.createLinearGradient(x, y, x + w * 0.2, y + h), T = ramp(fill); q.addColorStop(0, T[4]); q.addColorStop(0.5, fill); q.addColorStop(1, T[2]); g.fillStyle = q; } else g.fillStyle = fill; g.fill(P); g.restore(); } if (sk) { g.strokeStyle = sk; g.lineWidth = sw; g.lineCap = a['stroke-linecap'] || (inked ? 'round' : 'butt'); g.lineJoin = 'round'; g.stroke(P); } }
    g.restore();
  }
}

// ---------- grape people ----------
const berry = (g, x, y, R, f) => { form(g, ELL(x, y, R), f, { edge: 1.8, k: 1.1 }); comma(g, x, y, R * 0.7, 'rgba(255,255,255,.62)', -0.1, R > 9 ? 2 : 0); };
export function paintGrape(g, id, { mood = 'happy', shut = false, arms = true } = {}) {
  const G = GRAPES[id], a = G.skin, b = G.skin2, dark = parseInt(b.slice(1, 3), 16) < 140, r = stream('gg', id), low = mood === 'sad' ? 3 : 0;
  // feet and arms
  for (const s of [-1, 1]) { stroke(g, `M${s * 7},44 v8`, 3.4, '#6f8f3a'); form(g, `M${s * 7 - 6 + s * 2},57 q-1,-7 6,-7 q8,0 7,7Z`, '#a8542f', { edge: 1.6 }); if (arms) { stroke(g, mood === 'wow' ? `M${s * 32},6 q${s * 10},-6 ${s * 11},-20` : mood === 'sleep' ? `M${s * 31},10 q${s * 7},10 ${s * 1},18` : `M${s * 32},8 q${s * 11},4 ${s * 12},${mood === 'sad' ? 16 : -8}`, 3.2, '#7a9a3e'); } }
  // stalk, leaf and tendril
  limb(g, [[0, -30], [-3, -40], [2, -47], [9, -53]], 6.4, 4.4, '#94684a', { r, bark: false }); const L = ramp('#62b035', { sun: '#fff07a' }); curl(g, -11, -44, 6, '#7fae45', 2, -1, 1.2);
  lay(g, stamp('vine', 34, 31, L[1], L[5], 1, g.Q), 5, -43, -0.46, 1); home2(g);
  for (const [i, [x, y, R]] of [[-23, -17, 14], [23, -17, 14], [0, -23, 14.6], [-31, 1, 13], [31, 1, 13], [-21, 18, 13.4], [21, 18, 13.4], [-9, 32, 12.4], [10, 32, 12.4], [0, 43, 9.4]].entries()) berry(g, x, y + (y > 0 ? low * 0.4 : 0), R, i % 3 === 1 ? b : i % 3 === 2 ? mix(a, b, 0.5) : a);
  // the face berry
  form(g, ELL(0, 5 + low, 24, 23), b, { edge: 2, k: 1.15 }); comma(g, 0, 5 + low, 18.6, 'rgba(255,255,255,.66)', -0.05, 3);
  const y = 6 + low, ink = dark ? '#fff6f2' : '#4a1d42'; blushes(g, -14.6, 14.6, y + 8, 6.4, dark ? 0.85 : 0.55);
  if (g.__sh !== undefined) shut = shut || g.__sh; eyes(g, -8.6, 8.6, y, mood === 'wow' ? 4.7 : 4.2, { shut: shut || mood === 'sleep', white: dark, look: mood === 'sad' ? [0, 0.6] : [0, 0] });
  const m = { happy: `M-5.4,${y + 9} q5.4,6 10.8,0`, sad: `M-4.6,${y + 13} q4.6,-5 9.2,0`, sleep: `M-2.6,${y + 10.4} q2.6,2.2 5.2,0` }[mood];
  if (mood === 'wow' || (mood === 'happy' && id === 'solaris')) { g.fillStyle = '#7a1f47'; g.beginPath(); if (mood === 'wow') g.ellipse(0, y + 11, 3.4, 4.4, 0, 0, TAU); else { g.moveTo(-6, y + 8.4); g.quadraticCurveTo(0, y + 10, 6, y + 8.4); g.quadraticCurveTo(4.6, y + 16, 0, y + 16); g.quadraticCurveTo(-4.6, y + 16, -6, y + 8.4); } g.fill(); g.fillStyle = '#ff7f93'; g.beginPath(); g.ellipse(0, y + 14, 2.6, 1.5, 0, 0, TAU); g.fill(); } else if (m) stroke(g, m, 2.5, ink);
  ({
    sun: () => { const q = 'M-18,1 h15 q2,0 1,3 q-2,7 -8,7 q-7,0 -9,-7 q-1,-3 1,-3Z M3,1 h15 q2,0 1,3 q-2,7 -9,7 q-6,0 -8,-7 q-1,-3 1,-3Z'; if (mood === 'sleep' || shut) return; g.save(); g.translate(0, -24); g.rotate(-0.06); form(g, q, '#3a2a5e', { edge: 1.6 }); stroke(g, 'M-3,3 h6', 2.4, '#2c1a44'); stroke(g, 'M-14,4 l4,4 M8,4 l4,4', 1.6, 'rgba(255,255,255,.75)'); g.restore(); },
    flower: () => { flower(g, -20, -27, 11, '#fff1f7', '#ffc22e', 6, 0.2); flower(g, -8, -34, 6, '#ffb3d2', '#ffd76a', 5, 0.6); },
    blush: () => { blushes(g, -14, 14, y + 8, 9, 0.6); form(g, 'M16,-30 q-15,-11 -15,1 q0,11 15,2 q15,9 15,-2 q0,-12 -15,-1Z', '#ff6b93', { edge: 1.7 }); form(g, ELL(16, -29, 4), '#ff9cb8', { edge: 1.4 }); },
    wreath: () => { for (let i = 0; i < 9; i++) { const t = -1 + i / 4, x = t * 25, yy = -20 - Math.cos(t * 1.3) * 12; lay(g, stamp('petal', 12, 8, i % 2 ? '#3f8a44' : '#6aa832', i % 2 ? '#a8d86a' : '#e4f29a', i % 3, g.Q), x, yy, -Math.PI / 2 + t * 1.2 + (i % 2 ? 0.5 : -0.4), 1); } home2(g); for (const [x, yy, f] of [[-16, -27, '#ff6b7c'], [2, -33, '#fff3f6'], [18, -26, '#6cb6ff']]) flower(g, x, yy, 5.2, f, '#ffd23f', 5, x); },
    crown: () => { form(g, 'M-19,-24 l-5,-20 q8,2 12,9 q4,-9 12,-14 q8,5 12,14 q4,-7 12,-9 l-5,20 q-19,-7 -38,0Z', '#ffc52e', { edge: 1.8 }); for (const [x, yy, f] of [[-12, -29, '#ff6b93'], [0, -33, '#6cc5f0'], [12, -29, '#ff6b93']]) form(g, ELL(x, yy, 2.8), f, { edge: 1 }); },
    cheeks: () => { form(g, 'M-24,23 q24,15 48,0 l-2,11 q-22,12 -44,0Z', '#ef4d4d', { edge: 1.8 }); form(g, 'M10,30 q10,6 14,22 l-12,1 q-3,-12 -9,-18Z', '#ef4d4d', { edge: 1.8 }); stroke(g, 'M-14,30 l1,6 M-4,33 l0,6 M6,33 l-1,6 M13,50 l8,-1', 2, '#ffd8c8'); },
    star: () => { g.save(); g.translate(21, -30); g.rotate(0.2); form(g, 'M0,-12 q2,7 11,8 q-7,5 -5,13 q-6,-5 -12,0 q2,-8 -5,-13 q9,-1 11,-8Z', '#ffca35', { edge: 1.7 }); g.restore(); },
    moustache: () => { form(g, `M0,${y + 7} c-4,-5 -12,-3 -15,4 c-1,2 -3,2 -4,1 c2,6 13,5 19,-1 c6,6 17,7 19,1 c-1,1 -3,1 -4,-1 c-3,-7 -11,-9 -15,-4Z`, '#4a2a3c', { edge: 1.2 }); },
    beret: () => { form(g, 'M-25,-21 c-7,-24 50,-27 48,-3 c-9,8 -36,10 -48,3Z', '#d93f63', { edge: 1.9 }); stroke(g, 'M-1,-40 q0,-4 3,-7', 3.2, '#8f2347'); },
  }[G.trait] || (() => {}))();
}
const home2 = g => { if (g.at) g.setTransform(...g.at); else home(g); };

// ---------- Korken the cat ----------
export function paintCat(g, pose = 'sit', { shut = false, step = 0 } = {}) {
  const O = '#f2933e', T = ramp(O, { shade: '#7a2a5a', sun: '#fff0b0' }), W = '#fff4e4', stripe = (x, y, a, k) => lay(g, stamp('petal', 13, 6, '#b8501f', '#dd7429', 0, g.Q), x, y, a, k);
  const head = (x, y, tilt = 0) => { g.save(); const old = g.at; const m = g.getTransform(); g.translate(x, y); g.rotate(tilt); const t = g.getTransform(); g.at = [t.a, t.b, t.c, t.d, t.e, t.f];
    for (const s of [-1, 1]) { form(g, `M${s * 7},-13 Q${s * 13},-30 ${s * 19},-27 Q${s * 23},-14 ${s * 20},-3Z`, O, { edge: 2 }); g.fillStyle = '#ffb3a8'; g.fill(new Path2D(`M${s * 11.5},-14 Q${s * 14},-23 ${s * 17.4},-22 Q${s * 19.4},-14 ${s * 17.6},-8Z`)); }
    form(g, 'M0,-17 C15,-18 25,-8 25,3 C26,14 13,20 0,20 C-13,20 -26,14 -25,3 C-25,-8 -15,-18 0,-17Z', O, { edge: 2 }); g.fillStyle = W; g.fill(new Path2D('M0,2 C5,2 8,5 13,8 C15,16 7,19 0,19 C-7,19 -15,16 -13,8 C-8,5 -5,2 0,2Z'));
    const S = (px, py, a, k) => { const st = stamp('petal', 13, 6, '#b8501f', '#e07a2c', 0, g.Q); g.save(); g.translate(px, py); g.rotate(a); g.scale(k, k); g.drawImage(st, -st.ax / st.Q, -st.ay / st.Q, st.width / st.Q, st.height / st.Q); g.restore(); };
    S(0, -4, -Math.PI / 2, 0.95); S(-7, -5, -Math.PI / 2 - 0.25, 0.7); S(7, -5, -Math.PI / 2 + 0.25, 0.7); S(-15, 5, Math.PI + 0.1, 0.72); S(15, 5, -0.1, 0.72); S(-14, 10, Math.PI - 0.25, 0.6); S(14, 10, 0.25, 0.6);
    eyes(g, -10, 10, 2, 4.6, { shut, ink: '#2e3a2c' }); blushes(g, -16, 16, 9, 5, 0.4); g.fillStyle = '#ff7d90'; g.fill(new Path2D('M-3,7 q3,-2 6,0 q-1,4 -3,4 q-2,0 -3,-4Z')); stroke(g, 'M0,11 q-1,4 -5,3 M0,11 q1,4 5,3', 1.7, '#7a3440'); stroke(g, 'M-17,9 l-12,-2 M-17,12 l-11,3 M17,9 l12,-2 M17,12 l11,3', 1.1, 'rgba(255,255,255,.9)'); g.restore(); g.at = old; };
  if (pose === 'loaf') { // asleep, more bread than cat
    form(g, 'M-30,24 C-38,2 -14,-8 6,-6 C30,-6 42,8 38,24 Q4,32 -30,24Z', O, { edge: 2.2 }); for (const [x, a] of [[4, -1.3], [15, -1.1], [26, -0.8]]) stripe(x, 4, a, 1.2); home2(g); form(g, 'M38,16 C46,26 20,33 2,29 C-4,27 -2,21 4,22 C18,25 28,20 32,14Z', mix(O, '#c9561f', 0.2), { edge: 2 }); head(-18, 10, -0.08); return;
  }
  if (pose === 'walk') {
    stroke(g, 'M34,4 C50,-2 46,-22 54,-28', 9, mix(O, EDGE, 0.55)); stroke(g, 'M34,4 C50,-2 46,-22 54,-28', 6, O); const q = step ? 5 : -5; for (const [x, d] of [[-16, q], [-4, -q], [20, -q], [30, q]]) { stroke(g, `M${x},10 l${d},20`, 9, mix(O, EDGE, 0.55)); stroke(g, `M${x},10 l${d},20`, 6, O); form(g, ELL(x + d - 1, 31, 5.4, 3.4), W, { edge: 1.5 }); }
    form(g, 'M-26,2 C-24,-12 26,-14 36,0 C40,14 24,20 4,19 C-16,20 -28,14 -26,2Z', O, { edge: 2.2 }); for (const x of [2, 13, 24]) stripe(x, 6, -1.5, 1.05); home2(g); head(-26, -10, -0.04); return;
  }
  stroke(g, 'M22,30 C44,30 46,10 36,2', 10, mix(O, EDGE, 0.55)); stroke(g, 'M22,30 C44,30 46,10 36,2', 7, O); stroke(g, 'M37,3 q-1,-1 -1,-1', 7, W);
  form(g, 'M-20,33 C-26,8 -12,-6 2,-6 C20,-6 28,14 25,33 Q2,39 -20,33Z', O, { edge: 2.2 }); g.fillStyle = W; g.fill(new Path2D('M-10,4 C-4,14 4,14 10,4 C14,16 10,26 1,28 C-8,26 -14,16 -10,4Z')); for (const [x, y] of [[19, 8], [21, 16], [20, 24]]) stripe(x + 3, y, Math.PI - 0.1, 0.9); home2(g);
  for (const x of [-8, 9]) form(g, `M${x - 7},35 q0,-9 7,-9 q7,0 7,9 q-7,3 -14,0Z`, W, { edge: 1.8 }); head(0, -14);
}

// ---------- the grower: you ----------
export function paintGrower(g, { step = 0, pose = 'stand', winter = false, shut = false, look = 0, umbrella = false } = {}) {
  const sk = '#f3c5a4', blue = '#3f7dc4', leg = [[-7, step * 5], [7, -step * 5]]; for (const [x, d] of leg) { stroke(g, `M${x},8 l${d},20`, 11, '#23407a'); stroke(g, `M${x - 0.6},8 l${d},19`, 8, '#4a78bd'); form(g, `M${x + d - 7},33 q-1,-11 7,-11 q8,0 8,11Z`, '#d6453c', { edge: 1.7 }); }
  const arm = (s, a) => { stroke(g, `M${s * 13},-18 q${s * 8},8 ${s * (8 + a[0])},${a[1]}`, 9.4, winter ? '#5c2342' : '#8d2c3a'); stroke(g, `M${s * 13},-18 q${s * 8},8 ${s * (8 + a[0])},${a[1]}`, 6.8, winter ? '#a8456e' : '#e8604c'); form(g, ELL(s * (21 + a[0]), a[1] - 17, 4.4), sk, { edge: 1.4 }); };
  if (umbrella) { stroke(g, 'M25,-28 L17,-94', 3.4, '#7a4a34'); form(g, 'M-34,-62 C-30,-96 -4,-104 17,-102 C38,-101 62,-88 64,-56 q-8,-8 -16,-1 q-9,-10 -18,-2 q-10,-10 -20,-2 q-9,-9 -18,-1 q-9,-8 -26,0Z', '#ffc93c', { edge: 2 }); for (const d of ['M17,-102 C4,-92 -8,-78 -8,-62', 'M17,-102 C16,-90 12,-76 12,-62', 'M17,-102 C28,-92 31,-76 31,-60']) stroke(g, d, 1.5, 'rgba(170,90,20,.55)'); for (const [x, y] of [[-18, -80], [2, -88], [24, -86], [46, -76]]) dot(g, x, y, 3.2, '#fff6d8'); }
  arm(1, pose === 'wave' || umbrella ? [4, -14] : [0, 16]); form(g, 'M-16,12 C-19,-18 -10,-25 0,-25 C10,-25 19,-18 16,12 Q0,17 -16,12Z', winter ? '#a8456e' : '#e8604c', { edge: 2 }); if (!winter) { form(g, 'M-12,14 V-9 H12 V14 Q0,18 -12,14Z', blue, { edge: 1.7 }); stroke(g, 'M-10,-8 L-9,-22 M10,-8 L9,-22', 4, '#4a86cc'); dot(g, -10, -7, 1.7, '#ffd76a'); dot(g, 10, -7, 1.7, '#ffd76a'); stroke(g, 'M-6,0 h12 v7 h-12Z', 1.4, '#28538f'); }
  arm(-1, [0, 16]); if (pose === 'pick') { form(g, 'M-34,-3 h22 l-3,14 h-16Z', '#d9a05a', { edge: 1.7 }); for (const x of [-30, -24, -18]) form(g, ELL(x, -5, 4), '#7a4fa8', { edge: 1 }); }
  if (winter) form(g, 'M-12,-24 q12,8 24,0 l1,7 q-13,8 -26,0Z', '#ffc93c', { edge: 1.6 });
  // head
  form(g, 'M-17,-42 C-18,-24 -9,-20 0,-20 C9,-20 18,-24 17,-42Z', sk, { edge: 1.9 }); form(g, 'M-19,-37 C-24,-26 -20,-18 -15,-19 C-18,-26 -16,-32 -13,-40Z', '#8a4a2c', { edge: 1.6 }); form(g, 'M19,-37 C24,-26 20,-18 15,-19 C18,-26 16,-32 13,-40Z', '#8a4a2c', { edge: 1.6 }); g.fillStyle = '#8a4a2c'; g.fill(new Path2D('M-17,-42 q4,9 12,5 q8,-2 22,-5Z'));
  eyes(g, -6.4, 6.4, -31, 2.9, { shut, look: [look, 0] }); blushes(g, -11, 11, -26.6, 4.6, 0.55); stroke(g, 'M-3.4,-25.6 q3.4,3.4 6.8,0', 1.8, '#8a3440');
  if (winter) { form(g, 'M-19,-40 C-20,-66 20,-66 19,-40 Q0,-45 -19,-40Z', '#5c8fd6', { edge: 1.9 }); form(g, 'M-20,-44 q20,-6 40,0 v7 q-20,-6 -40,0Z', '#fff4e4', { edge: 1.7 }); form(g, ELL(0, -62, 5.4), '#fff4e4', { edge: 1.5 }); }
  else { form(g, 'M-31,-40 C-26,-49 26,-49 31,-40 C24,-34 -24,-34 -31,-40Z', '#f0c45c', { edge: 1.9 }); form(g, 'M-15,-42 C-16,-62 16,-62 15,-42 Q0,-37 -15,-42Z', '#ffd76f', { edge: 1.9 }); stroke(g, 'M-15,-44 q15,5 30,0', 4.4, '#d6453c'); stroke(g, 'M-26,-41 q26,6 52,0 M-9,-56 q9,-4 18,0', 1, 'rgba(160,100,30,.5)'); flower(g, 13, -47, 4.6, '#fff', '#ffc22e', 6, 0.3); }
}

// ---------- the animals ----------
const S = (g, shape, L, W, a, b, x, y, an, k = 1, v = 0) => { const st = stamp(shape, L, W, a, b, v, g.Q), q = 1 / st.Q; g.save(); g.translate(x, y); g.rotate(an); g.scale(k * q, k * q * (Math.cos(an) < 0 ? -1 : 1)); g.drawImage(st, -st.ax, -st.ay); g.restore(); };
export { S as smear };
const BEAST = {
  hedgehog(g, o) {
    for (const x of [-14, 0, 14, 24]) form(g, ELL(x, 21, 5.4, 3.6), '#e9bf96', { edge: 1.5 }); form(g, 'M-24,18 C-34,-14 -2,-28 14,-22 C34,-16 38,6 32,18 Q4,25 -24,18Z', '#7d5a4c', { edge: 2 });
    const r = stream('hog'), T = ramp('#8f6a55', { shade: '#3a1f4a', sun: '#ffe9b8' }), A = []; for (let i = 0; i < 74; i++) { const a = r() * Math.PI * 1.06 - Math.PI * 1.02, d = Math.sqrt(r()); A.push([Math.sin(a) * d, Math.cos(a) * 30 * d + 5, Math.sin(a) * 33 * d + 14, a, r()]); } A.sort((p, q) => q[0] - p[0]); for (const [q, x, y, a, v] of A) S(g, 'needle', 13, 4.6, T[1 + (v * 2 | 0)], T[4 + (v > 0.5 ? 1 : 0)], x, y, a * 0.8 - 0.16, 1, v * 3 | 0);
    form(g, 'M-44,11 C-40,2 -30,-6 -19,-3 C-11,0 -11,15 -20,18 C-30,20 -40,18 -44,11Z', '#f6d3aa', { edge: 1.9 }); form(g, ELL(-18, -3, 5, 5.4), '#e9bf96', { edge: 1.5 }); form(g, ELL(-44, 11, 4, 3.6), '#4a2545', { edge: 1, gloss: true }); eyes(g, -29.4, -29.4, 5.4, 3.5, { shut: o.shut }); blushes(g, -24, -24, 11, 4.6, 0.55); stroke(g, 'M-39,15.4 q4,3 8,0', 1.6, '#7a3a44');
  },
  bumblebee(g, o) {
    g.save(); g.globalAlpha = 0.86; for (const [x, y, a, k] of [[-2, -10, -2.1, 1], [5, -10, -1.05, 1]]) { S(g, 'petal', 27, 19, '#b9d9ee', '#ffffff', x, y, a + (o.flap || 0), k); } g.restore();
    form(g, 'M-20,4 C-20,-12 -6,-15 4,-14 C20,-13 25,-2 24,6 C22,18 8,21 -2,20 C-14,19 -20,14 -20,4Z', '#ffc62e', { edge: 2 }); g.save(); g.clip(new Path2D('M-20,4 C-20,-12 -6,-15 4,-14 C20,-13 25,-2 24,6 C22,18 8,21 -2,20 C-14,19 -20,14 -20,4Z')); const r = stream('bee'); for (let i = 0; i < 90; i++) { const x = -20 + r() * 46, y = -15 + r() * 36, b = (x > -5 && x < 4) || (x > 11 && x < 18); S(g, 'needle', 8, 3, b ? '#2c1640' : '#e99a1c', b ? '#5a3a6a' : '#fff0a0', x, y, 0.3 + r() * 0.5, 0.9, i % 3); } g.restore();
    form(g, 'M23,2 l8,3 -8,4Z', '#3a1f4a', { edge: 1 }); stroke(g, 'M-17,-7 q-4,-7 -9,-7 M-12,-10 q-1,-8 -6,-11', 1.8, '#3a1f4a'); eyes(g, -13.6, -5.4, 2, 3, { shut: o.shut }); blushes(g, -16, -4, 8, 3.6, 0.6); stroke(g, 'M-12,8 q2.4,2.6 5,0', 1.6, '#5a2440');
  },
  ladybird(g, o) {
    for (const x of [-10, 2, 13]) stroke(g, `M${x},16 l-3,7`, 2.6, '#33183f'); form(g, ELL(-16, 4, 11, 10.4), '#3f2350', { edge: 1.6, gloss: true }); form(g, 'M-14,17 C-22,-2 -6,-14 6,-14 C22,-14 30,2 26,17 Q6,22 -14,17Z', '#ffc531', { edge: 2 }); stroke(g, 'M3,-13.6 Q10,2 7,19', 1.8, '#5a2a4a'); for (const [x, y, k] of [[-5, 1, 3.4], [2, 11, 2.6], [15, -4, 3.2], [20, 8, 3.4], [-7, 11, 2.4], [12, 7, 2.4]]) dot(g, x, y, k, '#3a1d48'); comma(g, 6, 3, 15, 'rgba(255,255,255,.7)', -0.1, 2);
    stroke(g, 'M-20,-5 q-3,-7 -8,-7 M-14,-7 q0,-7 -4,-10', 1.8, '#33183f'); eyes(g, -20, -12.6, 3, 2.7, { white: true, shut: o.shut }); blushes(g, -21, -11, 8.4, 3, 0.8); stroke(g, 'M-18.4,9 q2,2 4,0', 1.4, '#fff');
  },
  toad(g, o) {
    for (const s of [-1, 1]) { form(g, `M${s * 14},24 C${s * 34},20 ${s * 36},4 ${s * 22},2Z`, '#8d9a45', { edge: 1.9 }); form(g, `M${s * 10},26 q${s * 10},-7 ${s * 22},0 q${s * -4},4 ${s * -22},0Z`, '#a8b659', { edge: 1.6 }); } form(g, 'M-24,14 C-26,-8 -14,-12 0,-12 C14,-12 26,-8 24,14 C20,28 -20,28 -24,14Z', '#a3b04f', { edge: 2 }); g.fillStyle = '#f1eec0'; g.fill(new Path2D('M-15,12 Q0,20 15,12 Q14,25 0,25.4 Q-14,25 -15,12Z'));
    for (const s of [-1, 1]) { form(g, ELL(s * 13, -11, 9), '#a3b04f', { edge: 1.9 }); } eyes(g, -13, 13, -11, 4.6, { shut: o.shut, white: !o.shut, ink: '#4a2a14' }); stroke(g, 'M-14,6 Q0,14 14,6', 2.2, '#5a3a3a'); blushes(g, -18, 18, 5, 5, 0.42); for (const [x, y, k] of [[-19, 14, 2], [19, 15, 2.4], [-5, -7, 1.8], [5, -5, 1.5], [0, -9, 1.3]]) dot(g, x, y, k, 'rgba(94,104,40,.75)');
  },
  worm(g, o) { const d = 'M-24,22 C-26,-10 -4,-16 0,4 C3,20 24,20 22,-8'; stroke(g, d, 17, '#9a3f6a'); stroke(g, d, 13.4, '#ff9fb0'); g.save(); g.translate(-2, -2.6); stroke(g, d, 4, 'rgba(255,236,226,.7)'); g.restore(); for (const [x, y, a] of [[-24.4, 8, 0], [-19, -6, 1], [-3, 0, 0.2], [6, 14, 0.9], [20, 8, 0]]) S(g, 'needle', 11, 2.4, '#e0708e', '#f58fa4', x - 5, y, a * 0.6, 1); form(g, ELL(21, -13, 11.6, 11), '#ffa9b8', { edge: 1.9 }); eyes(g, 17.4, 25.6, -13, 2.9, { shut: o.shut }); blushes(g, 14, 29, -8.4, 3.6, 0.7); stroke(g, 'M19,-7.6 q2.6,2.6 5,0', 1.6, '#8a2f4f'); },
  bat(g, o) {
    for (const s of [-1, 1]) { form(g, `M${s * 5},-2 C${s * 16},-24 ${s * 36},-20 ${s * 46},2 Q${s * 38},-3 ${s * 33},8 Q${s * 26},1 ${s * 20},11 Q${s * 13},5 ${s * 5},10Z`, '#6a5aa6', { edge: 1.9 }); stroke(g, `M${s * 8},-2 Q${s * 22},-14 ${s * 33},8 M${s * 8},-1 Q${s * 18},-6 ${s * 20},11`, 1.3, 'rgba(60,30,90,.45)'); form(g, `M${s * 3},-9 Q${s * 5},-23 ${s * 13},-21 Q${s * 14},-12 ${s * 10},-4Z`, '#8c7cc6', { edge: 1.8 }); g.fillStyle = '#ffb3c4'; g.fill(new Path2D(`M${s * 6},-10 Q${s * 7},-18 ${s * 11},-17.4 Q${s * 11.6},-12 ${s * 9},-7Z`)); }
    form(g, 'M0,-12 C11,-12 13,-3 12,5 C10,16 -10,16 -12,5 C-13,-3 -11,-12 0,-12Z', '#8c7cc6', { edge: 1.9 }); eyes(g, -4.8, 4.8, -1, 3, { shut: o.shut }); blushes(g, -8, 8, 4, 3.4, 0.6); stroke(g, 'M-3,5 q3,2.6 6,0', 1.5, '#3a1f4a'); g.fillStyle = '#fff'; g.fill(new Path2D('M-2,6 l1,3 1,-2.6Z'));
  },
  kestrel(g, o) {
    form(g, 'M-4,26 L-9,44 L4,43 L8,26Z', '#9fb0c4', { edge: 1.8 }); stroke(g, 'M-7,39 L5,38.4', 3, '#3a2348'); form(g, 'M-3,-14 C-22,-10 -21,18 -6,30 L10,30 C22,16 18,-8 6,-14Z', '#f3dcb8', { edge: 2 }); for (const [x, y] of [[2, 4], [9, 8], [5, 13], [11, 17], [4, 21], [9, 25]]) S(g, 'leaf', 5, 3, '#8a4a2a', '#b36a3c', x, y, 1.5, 1); form(g, 'M-7,-8 C-25,2 -22,24 -9,35 C-4,24 1,8 -7,-8Z', '#d17a3c', { edge: 1.9 }); for (const [x, y] of [[-14, 6], [-10, 1], [-15, 14], [-9, 10], [-11, 20], [-9, 27]]) dot(g, x, y, 1.7, '#5a2a3a');
    form(g, 'M-11,-17 C-11,-34 15,-34 16,-17 C16,-6 -10,-6 -11,-17Z', '#9db2cc', { edge: 1.9 }); form(g, 'M13,-20 q10,1 9,9 q-5,-3 -10,-2Z', '#ffc93c', { edge: 1.4 }); stroke(g, 'M8,-13 q1,5 0,8', 2.4, '#4a3a5a'); eyes(g, 6.4, 6.4, -19, 3.9, { shut: o.shut }); blushes(g, 1, 1, -13, 4, 0.5); stroke(g, 'M0,30 v6 M6,30 v6', 2.6, '#f0ad24');
  },
  lizard(g, o) {
    stroke(g, 'M18,10 C44,14 44,-6 32,-10', 9, '#3a6a2a'); stroke(g, 'M18,10 C44,14 44,-6 32,-10', 6, '#86cc46'); for (const [x, y, dx, dy] of [[-12, 14, -8, 9], [14, 14, 6, 9], [-8, 2, -8, -8], [14, 0, 6, -8]]) { stroke(g, `M${x},${y} l${dx},${dy}`, 6.4, '#3a6a2a'); stroke(g, `M${x},${y} l${dx},${dy}`, 3.8, '#86cc46'); } form(g, 'M-20,6 C-16,-6 18,-6 26,8 C22,20 -14,20 -20,6Z', '#86cc46', { edge: 1.9 }); for (let i = 0; i < 6; i++) S(g, 'petal', 8, 6, '#3f8a34', '#5aa83c', -10 + i * 6, 5 + (i % 2) * 2, -0.4, 1); form(g, 'M-42,4 C-40,-9 -22,-12 -15,-1 C-12,10 -22,14 -32,13 C-40,12 -43,9 -42,4Z', '#a2dc58', { edge: 1.9 }); eyes(g, -30, -30, 1, 4, { shut: o.shut }); blushes(g, -24, -24, 7, 4, 0.55); stroke(g, 'M-40,7 q5,4 10,1', 1.7, '#3a5a2a');
  },
  lapwing(g, o) {
    stroke(g, 'M0,24 v13 l-5,2 M9,24 v13 l-5,2', 2.6, '#e0556a'); form(g, 'M-12,-6 C14,-12 32,4 42,16 C22,26 -6,26 -14,8Z', '#2f7d70', { edge: 2 }); S(g, 'petal', 34, 16, '#1f4f6a', '#58c0a0', 2, 4, 0.34, 1); S(g, 'petal', 26, 11, '#5a3f8a', '#8fd0c0', 6, 10, 0.3, 1); form(g, 'M-15,6 C-8,24 12,26 26,20 C10,20 -4,16 -6,2Z', '#fffaf0', { edge: 1.6 }); form(g, 'M-22,-2 C-24,-20 -4,-22 -2,-8 C0,4 -6,12 -14,10 C-20,8 -22,4 -22,-2Z', '#fffaf0', { edge: 1.9 }); g.fillStyle = '#2a2348'; g.fill(new Path2D('M-22,-7 C-20,-19 -5,-19 -2.6,-8 C-8,-12 -16,-12 -22,-7Z M-19,8 Q-10,13 -4,5 Q-6,14 -13,13Z')); stroke(g, 'M-8,-16 C0,-20 4,-26 2,-35', 2.8, '#2a2348'); eyes(g, -14.4, -14.4, -4, 3.1, { shut: o.shut }); form(g, 'M-22,-5 l-9,4 9,2Z', '#3a2348', { edge: 1 }); blushes(g, -10, -10, 2, 3.6, 0.6);
  },
  glowworm(g, o) { const q = g.createRadialGradient(16, 4, 2, 16, 4, 34); q.addColorStop(0, 'rgba(226,255,110,.85)'); q.addColorStop(1, 'rgba(226,255,110,0)'); g.fillStyle = q; g.beginPath(); g.arc(16, 4, 34, 0, TAU); g.fill(); form(g, 'M-20,5 C-18,-7 12,-9 27,2 C24,14 -14,15 -20,5Z', '#8a6f4c', { edge: 1.8 }); form(g, 'M11,-5 C20,-5 26,-1 28,3 C25,10 18,11 11,12Z', '#e8ff7a', { edge: 1.5 }); for (const x of [-7, 0, 7]) stroke(g, `M${x},-4 q3,7 0,14`, 1.5, 'rgba(60,30,60,.55)'); form(g, ELL(-19, 4, 8, 7.6), '#a98a60', { edge: 1.7 }); stroke(g, 'M-23,-2 q-3,-6 -8,-6 M-18,-4 q0,-6 -4,-9', 1.6, '#4a2f4a'); eyes(g, -22.4, -16, 3.4, 2.3, { shut: o.shut }); blushes(g, -24, -14, 7.4, 2.6, 0.7); },
  orchid(g) { stroke(g, 'M0,40 C3,18 -3,0 0,-30', 4.4, '#3f7a34'); stroke(g, 'M-0.8,40 C2.2,18 -3.8,0 -0.8,-30', 1.6, '#a4d468'); for (const [a, L] of [[-2.2, 34], [-0.95, 32], [-1.95, 22], [-1.2, 20]]) S(g, 'leaf', L, 11, '#3f8a3c', '#b4e070', 0, 38, a, 1); for (const [x, y, k] of [[-9, 0, 1], [9, -5, 1], [-8, -14, 0.95], [7, -20, 0.9], [-4, -28, 0.8], [2, -36, 0.66]]) { for (const [a, l] of [[-1.57, 9], [-2.7, 8], [-0.44, 8], [2.3, 10], [0.84, 10], [1.57, 11]]) S(g, 'petal', l, l * 0.72, '#a03aa0', '#f6a4e0', x, y, a, k); dot(g, x, y, 2 * k, '#fff3a8'); dot(g, x - 1.6, y + 4 * k, 0.9, '#7a1f7a'); dot(g, x + 1.6, y + 5 * k, 0.9, '#7a1f7a'); } },
  tomte(g, o) { for (const x of [-7, 7]) form(g, `M${x - 7},36 q0,-9 7,-9 q8,0 8,9Z`, '#6a4a3a', { edge: 1.6 }); form(g, 'M-17,30 C-20,4 -12,-6 0,-6 C12,-6 20,4 17,30 Q0,35 -17,30Z', '#8a94a4', { edge: 2 }); stroke(g, 'M-17,18 q17,6 34,0', 4.4, '#5a3a2a'); form(g, 'M-5,15 h10 v8 h-10Z', '#ffd04a', { edge: 1.3 }); for (const s of [-1, 1]) { stroke(g, `M${s * 15},4 q${s * 8},8 ${s * 3},16`, 8.4, '#5c6676'); stroke(g, `M${s * 15},4 q${s * 8},8 ${s * 3},16`, 6, '#8a94a4'); form(g, ELL(s * 18, 21, 4.4), '#c8453c', { edge: 1.4 }); } form(g, ELL(0, -10, 14, 12), '#f3c5a4', { edge: 1.8 }); form(g, 'M-15,-10 C-18,10 -8,24 0,26 C8,24 18,10 15,-10 C10,-3 -10,-3 -15,-10Z', '#f1ecf4', { edge: 1.8 }); for (const [x, y] of [[-7, 4], [6, 6], [0, 14]]) curl(g, x, y, 4.6, 'rgba(160,150,180,.8)', 1.6, x > 0 ? -1 : 1); form(g, 'M-18,-14 C-14,-30 -4,-40 12,-46 C8,-36 14,-24 18,-14 Q0,-21 -18,-14Z', '#e0483c', { edge: 2 }); stroke(g, 'M-17,-14 Q0,-20 17,-14', 4.6, '#fff4e4'); eyes(g, -5, 5, -10, 2.3, { shut: o.shut }); form(g, ELL(0, -5, 3.8, 3.2), '#ff9f8a', { edge: 1.2 }); blushes(g, -10, 10, -5, 3.8, 0.6); if (o.bowl) { form(g, 'M-13,18 h26 q-2,13 -13,13 q-11,0 -13,-13Z', '#5c8fd6', { edge: 1.7 }); form(g, ELL(0, 18, 12.6, 3.6), '#fff6e4', { edge: 1.3 }); form(g, 'M-3,15 h6 v3.6 h-6Z', '#ffd64a', { edge: 1 }); } },
  sheep(g, o) { for (const x of [-13, -4, 10, 18]) { stroke(g, `M${x},20 v15`, 6.4, '#2f1c3a'); stroke(g, `M${x - 0.6},20 v13`, 3.6, '#6a5468'); } const B = [[-16, 6, 12], [-9, -6, 12], [5, -11, 13], [18, -4, 12], [23, 8, 11], [12, 17, 12], [-4, 18, 12], [4, 4, 17]]; for (const [x, y, R] of B) form(g, ELL(x, y, R), '#fbf3e4', { edge: 2 }); g.fillStyle = '#fbf3e4'; g.beginPath(); g.ellipse(3, 4, 21, 15, 0, 0, TAU); g.fill(); for (const [x, y, R] of B) curl(g, x, y, R * 0.6, 'rgba(196,170,190,.8)', 1.9, x > 4 ? -1 : 1); form(g, 'M-24,-6 q-10,-6 -12,1 q3,6 11,5Z M-16,-9 q3,-10 9,-5 q1,6 -7,8Z', '#6a5468', { edge: 1.6 }); form(g, 'M-36,4 C-37,-12 -14,-14 -14,2 C-14,15 -20,20 -26,20 C-32,20 -36,14 -36,4Z', '#7a6278', { edge: 1.9 }); form(g, 'M-35,-5 q4,-11 11,-9 q8,-1 10,8 q-10,5 -21,1Z', '#fbf3e4', { edge: 1.6 }); eyes(g, -30, -20.4, 3, 3, { white: true, shut: o.shut }); blushes(g, -32, -18, 9, 3.6, 0.7); stroke(g, 'M-28,13 q2.6,2.4 5,0', 1.6, '#f6d3dc'); },
};
export function paintCritter(g, id, o = {}) { if (id === 'cat') { g.save(); g.scale(0.94, 0.94); g.translate(-2, 6); paintCat(g, 'sit', o); g.restore(); } else BEAST[id](g, o); }

// ---------- the people who buy ----------
export function paintPortrait(g, markup, look, { shut = false, garland = false } = {}) {
  const [a, rest] = markup.split('<g class="blink">'), after = rest.slice(rest.indexOf('</g>') + 4), H = ramp(look.hair, { sun: '#fff0d0', shade: '#3a1450' }), C = ramp(look.top, { sun: '#fff3c0', shade: '#4b2a86' });
  // behind them, the flowers from the cupboard door
  if (garland) for (const s of [-1, 1]) { const P = u => [100 + s * (74 - Math.sin(u * 3) * 13), 200 - u * 150]; g.strokeStyle = '#4f8f4a'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) g[i ? 'lineTo' : 'moveTo'](...P(i / 20)); g.stroke(); for (let i = 0; i < 7; i++) { const [x, y] = P(0.12 + i * 0.13); for (const q of [-1, 1]) S(g, 'petal', 20 - i, 9 - i * 0.5, (i + (q > 0)) % 3 ? '#4f8f4a' : '#c94a4a', (i + (q > 0)) % 3 ? '#c4e48a' : '#ffb39a', x, y, -Math.PI / 2 + q * 0.95 + s * 0.1, 1); } const [fx, fy] = P(1); flower(g, fx, fy, 13, '#ff7f9f', '#ffd23f', 8, 0.2); flower(g, fx, fy, 7.6, '#ffd0dc', '#ffd23f', 8, 0.5); const [hx, hy] = P(0.52); flower(g, hx - s * 7, hy, 7, '#ffcf4a', '#e8762a', 6, 0.4); }
  const dress = (d, f) => { const [x, y, w, h] = bbox(d); if (f === look.hair && w > 40) { // strands, combed from the parting
      g.save(); g.clip(new Path2D(d)); const r = stream('hair', d.length, w); for (let i = 0; i < 26; i++) { const u = i / 25, X = x + u * w, top = x + w * (0.44 + (u - 0.5) * 0.3), v = r(); g.strokeStyle = rgba(v > 0.5 ? H[v > 0.78 ? 5 : 4] : H[1], v > 0.5 ? 0.42 : 0.4); g.lineWidth = 1.2 + r() * 2.2; g.beginPath(); g.moveTo(top, y - 2); g.quadraticCurveTo(X + (u - 0.5) * 8, y + h * 0.2, X + (u - 0.5) * 6, y + h); g.stroke(); } const q = g.createRadialGradient(x + w * 0.34, y + h * 0.14, 1, x + w * 0.34, y + h * 0.14, w * 0.3); q.addColorStop(0, rgba(H[5], 0.55)); q.addColorStop(1, rgba(H[5], 0)); g.fillStyle = q; g.fillRect(x, y, w, h); g.restore(); }
    if (f === look.top && w > 100) { g.save(); g.clip(new Path2D(d)); for (const [e, k] of [['M52,206 C54,190 60,180 70,172', 1], ['M148,206 C146,190 140,180 130,172', 1], ['M84,206 C86,196 88,190 94,184', 5], ['M118,206 C117,198 114,192 110,188', 1]]) stroke(g, e, 3, rgba(C[k], 0.45)); for (let i = 0; i < 13; i++) { const u = (i - 6) / 6; dot(g, 100 + u * 58, 178 + u * u * 16 + (i % 2) * 5, 1.7, rgba(C[5], 0.75)); } stroke(g, 'M78,153 Q100,171 122,153', 8, C[1]); stroke(g, 'M78,152 Q100,170 122,152', 5, C[4]); g.restore(); } };
  paintSVG(g, a, INK, dress);
  blushes(g, 73, 127, 108, 12.5, 0.6); eyes(g, 82, 118, 93, 7, { shut, ink: '#3d1c42' }); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(97, 99, 2.4, 3.4, 0.2, 0, TAU); g.fill(); paintSVG(g, after.replace(/<ellipse[^>]*fill="#ff6f8b"[^>]*>/g, ''), INK, dress);
}

// ---------- pictures in the pages ----------
// art() leaves an empty canvas in the HTML and paintArt() fills it once it is on the page.
const jobs = new Map(), done = new Map(); let live = [], ticking = 0;
export function art(key, vb, Q, cls, label, draw, { moving = false } = {}) {
  const [x, y, w, h] = vb; if (!jobs.has(key)) jobs.set(key, { x, y, w, h, Q, draw, moving }); const q = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<canvas class="${cls}" width="${Math.round(w * Q)}" height="${Math.round(h * Q)}" data-p="${q(key)}" ${label ? `role="img" aria-label="${q(label)}"` : 'aria-hidden="true"'}></canvas>`;
}
function render(j, t, shut, ctx) { const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, j.w * j.Q, j.h * j.Q); g.Q = j.Q; g.base = [j.Q, -j.x * j.Q, -j.y * j.Q]; g.lineCap = g.lineJoin = 'round'; home(g); try { j.draw(g, { t, shut }); } catch (e) { console.error(e); } }
export function paintArt(root = document) {
  if (jobs.size > 900) { const on = new Set([...document.querySelectorAll('canvas[data-p]')].map(c => c.dataset.p)); for (const k of jobs.keys()) if (!on.has(k)) { jobs.delete(k); done.delete(k); } }
  for (const c of root.querySelectorAll('canvas[data-p]')) { const j = jobs.get(c.dataset.p); if (!j || c.painted === c.dataset.p) continue; c.painted = c.dataset.p; const g = c.getContext('2d'); if (j.moving) { render(j, performance.now(), false, g); live.push(c); continue; } let s = done.get(c.dataset.p); if (!s) { s = document.createElement('canvas'); s.width = c.width; s.height = c.height; render(j, 0, false, s.getContext('2d')); done.set(c.dataset.p, s); if (done.size > 260) done.delete(done.keys().next().value); } g.drawImage(s, 0, 0); if (j.blinks !== false && /^(grape|pic|cr)/.test(c.dataset.p)) live.push(c); }
  if (live.length && !ticking && !matchMedia('(prefers-reduced-motion:reduce)').matches) ticking = setInterval(beat, 50);
}
function beat() { live = live.filter(c => c.isConnected); if (!live.length) { clearInterval(ticking); ticking = 0; return; } if (document.hidden) return; const t = performance.now(); live.forEach((c, i) => { const j = jobs.get(c.dataset.p); if (!j || !c.clientWidth) return; if (j.moving) { render(j, t, false, c.getContext('2d')); return; } const shut = (t + i * 1370) % 4700 < 140; if (shut === !!c.shut) return; c.shut = shut; const g = c.getContext('2d'); if (shut) render(j, 0, true, g); else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(done.get(c.dataset.p) || c, 0, 0); } }); }
