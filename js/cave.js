// The cellar as a picture: the painted room, the small things that move on top of it, and the view down the microscope.
import { X, LIVE } from './app.js';
import * as C from './cellar.js';
import { wineColour } from './art.js';
import { art } from './figures.js';
import { vault } from './gouache/vault.js';
import { getMode, sfx } from './audio.js';
const { sin, cos, max, min, floor, random, PI, abs, round, hypot } = Math, TAU = PI * 2, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

const MUST = { orange: '#eda24a', classic: '#9c2f5a', light: '#b0365c', skins: '#e89a40', botte: '#8f2b50', straw: '#e9c358', noble: '#ecc04e', rose: '#ff9d98' }, SHELF = { white: '#8a9a4a', orange: '#a8743a', rose: '#d9a39a', red: '#2f4a30', petnat: '#6f8f5a', sweet: '#b08a3c', sparkling: '#5f7f52' };
export const mustColour = l => (l.p ? wineColour(l.p) : MUST[l.style] || '#e6dc7a');
const smells = { fine: '#ffdc96', stink: '#c4cc5a', va: '#f08ab8', yeast: '#9fb4d0', mouse: '#b8ac9c' };
// what the painter needs to know. The same words make the same picture, so nothing is painted twice
function specOf(v) {
  const s = X.s, stock = s.cuvees.reduce((a, w) => a + w.bottles, 0), shelf = [...new Set(s.cuvees.filter(w => w.bottles).map(w => SHELF[w.type]))].slice(0, 3), base = { bottles: min(420, round(stock / 20) * 20), shelf: shelf.length ? shelf : ['#2f4a30', '#8a9a4a'], cat: 1 };
  const one = l => ({ id: l.id, vessel: l.vessel, col: mustColour(l), name: l.name, open: l.vessel === 'amphora' && l.f.stage < 1 ? 1 : 0 });
  if (v === 'quiet') { const lots = s.lots.filter(l => !l.done && l.left > 0 && l.p); return { ...base, lots: lots.length ? lots.slice(0, 6).map(one) : [{ id: 'tom', vessel: 'steel', col: '#c9d0cf', name: '' }], cur: null, stage: 2 }; }
  const l = s.lots.find(x => x.id === v); if (!l) return null; const nose = C.smell(l)[0].k;
  return { ...base, lots: s.lots.filter(x => x.year === l.year && !x.done).slice(0, 7).map(one), cur: l.id, stage: min(2, l.f.stage), off: nose !== 'fine' && nose !== 'yeast' ? 1 : 0 };
}
const sizeOf = spec => (spec.cur == null ? (innerWidth < 760 ? [760, 500] : [1240, 500]) : [960, 820]);
LIVE.cellar = v => { const spec = specOf(v); if (!spec) return null; const [W, H] = sizeOf(spec); return { scene: JSON.stringify(spec), W, H, build: async (S, rest) => { const m = await import('./gouache/cellar3.js'); await document.fonts?.load('40px Caprasimo'); return m.cellar(S, spec, W, H, rest); } }; };

// ---------- what moves ----------
// One small loop per canvas. It stops when the canvas leaves the page and rests while nobody can see it.
function loop(c, key, W, H, draw) {
  if (c.key === key) return; c.key = key; const g = c.getContext('2d'), k = min(2, devicePixelRatio || 1) * max(.4, min(1.4, (c.clientWidth || W) / W)); c.width = round(W * k); c.height = round(H * k); let t0 = 0, T = 0;
  const once = t => { if (!c.isConnected || c.key !== key) return; const dt = min(.06, (t - t0) / 1000 || 0); if (dt > .024 || !t0) { t0 = t; T += dt; if (!document.hidden) { const r = c.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight || !T) { g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); draw(g, T, dt); } } } if (!calm()) requestAnimationFrame(once); };
  requestAnimationFrame(once);
}
const glow = (g, x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(255,170,60,0)'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
LIVE.stir = v => { const spec = specOf(v); if (!spec) return null; const [W, H] = sizeOf(spec); return { run: c => stir(c, v, spec, W, H) }; };
function stir(c, v, spec, W, H) {
  const K = vault(spec, W, H), q = K.quiet, s = X.s, lots = Object.fromEntries(s.lots.map(l => [l.id, l])), cur = lots[spec.cur], nose = cur ? C.smell(cur)[0].k : '', P = (x, y, z) => K.at(x, y, z);
  const flames = [q ? P(.42, .155, .10) : P(.30, .155, 1.12), P(-.55, 1.875, -2.18)], lamp = P(...K.lamp), pops = K.set.map(p => { const l = lots[p.l.id], live = l && l.f.stage < 3 ? max(0, (l.f.yeast - 22) / 78) * [1, .8, .35][min(2, l.f.stage)] : 0, b = P(p.x + .13, p.top + .04, p.z), k = K.E.f / b[2]; return { p, live, open: p.l.open, x: b[0], y: b[1], k, next: random(), bs: [] }; });
  const from = P(.40, 1.52, .48), to = P(.43, 1.60, .46), motes = Array.from({ length: q ? 26 : 18 }, (_, i) => [random(), random(), random(), i]), moth = { a: random() * 9 };
  loop(c, v + JSON.stringify(spec) + nose, W, H, (g, T, dt) => {
    g.globalCompositeOperation = 'lighter';
    flames.forEach(([x, y, z], i) => { const f = .5 + .28 * sin(T * 9 + i * 3) * sin(T * 5.3 + i) + .22 * sin(T * 23 + i * 2), r = K.E.f / z * (.34 + .05 * f); glow(g, x, y, r, 'rgba(255,170,70,.55)', .30 + .30 * f); glow(g, x, y - 1 - f * 2, r * .16, 'rgba(255,236,180,.95)', .8); });
    const lr = K.E.f / lamp[2] * .5; glow(g, lamp[0], lamp[1], lr, 'rgba(255,200,120,.5)', .22 + .03 * sin(T * 1.7));
    for (const [a, b, d, i] of motes) { const y = ((b + T * .012 * (1 + d)) % 1), x = lamp[0] + (a - .5) * W * .62 * (.35 + y) + sin(T * .4 + i) * 14; g.globalAlpha = .34 * sin(y * PI) * (.6 + .4 * sin(T * 1.1 + i * 2)); g.fillStyle = '#ffe6b4'; g.beginPath(); g.arc(x, lamp[1] + 24 + y * H * .62, .9 + d * 1.2, 0, TAU); g.fill(); }
    // scent, from the glass to the nose: gold when all is well, and another colour for each thing that can go wrong
    if (cur) { const col = smells[nose] || smells.fine; g.lineCap = 'round'; g.strokeStyle = col; for (let i = 0; i < 3; i++) { const p = (T * .23 + i / 3) % 1, n = 16, x0 = from[0] + (i - 1) * 5; for (let j = 0; j < n; j++) { const u = j / n, w = p * 1.5 - .25, e = max(0, 1 - abs(u - w) / .34); if (!e) continue; const at = t => [x0 + (to[0] - x0) * t * .5 + sin(t * 7 + i * 2 + T * 1.6) * (3 + t * 10), from[1] - t * 58]; g.globalAlpha = .55 * e * (1 - u * .5); g.lineWidth = 2.6 + u * 3.4; g.beginPath(); g.moveTo(...at(u)); g.lineTo(...at(u + 1.4 / n)); g.stroke(); } } g.globalAlpha = 1; }
    g.globalCompositeOperation = 'source-over';
    // the airlocks: more yeast, more bubbles
    for (const o of pops) { if (o.live <= 0) continue; o.next -= dt * (.35 + o.live * 3.4); if (o.next < 0) { o.next = .6 + random() * .8; o.bs.push({ t: 0, x: o.open ? (random() - .5) * .30 * o.k : 0, r: (o.open ? .012 : .010) * o.k * (.8 + random() * .6) }); if (o.p.cur && getMode() === 2 && !document.hidden) sfx('blip'); }
      for (const b of o.bs) { b.t += dt * (o.open ? 1.5 : 2.4); const y = o.y + (o.open ? .02 * o.k : 0) - b.t * (o.open ? .05 : .125) * o.k, x = o.open ? o.x - .13 * o.k + b.x : o.x + sin(b.t * 9) * 1.2, e = b.t > .8 ? (b.t - .8) * 5 : 0; g.globalAlpha = 1 - e; g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y, b.r * (1 + e * .9), 0, TAU); if (!e) g.fill(); g.stroke(); } o.bs = o.bs.filter(b => b.t < 1); g.globalAlpha = 1; }
    // a moth that has found the lamp
    { moth.a += dt * (1.5 + sin(T * .7)); const r = lr * (.42 + .16 * sin(T * 1.3)), x = lamp[0] + cos(moth.a) * r * 1.3, y = lamp[1] + 10 + sin(moth.a * 1.7) * r * .5, f = .3 + .7 * abs(sin(T * 21)); g.fillStyle = '#e9dcc0'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * 3.4 * f, y, 3.8 * f + .4, 3, d * .5, 0, TAU); g.fill(); } g.fillStyle = '#4a3527'; g.fillRect(x - .7, y - 3, 1.4, 6); }
  });
}

// ---------- the microscope ----------
// Bright-field, the way it looks at 1000 times: pale glowing field, dark rims, a halo where the light bends.
export function cell(g, k, r, seed = 0) {
  const body = (path, fill, rim, w = 1) => { g.save(); g.shadowColor = 'rgba(255,255,255,.95)'; g.shadowBlur = r * .5; g.fillStyle = fill; path(); g.fill(); g.restore(); g.strokeStyle = rim; g.lineWidth = r * .15 * w; path(); g.stroke(); };
  const oval = (x, y, a, b) => () => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); };
  if (k === 'yeast') {
    const bud = seed % 3; if (bud) body(oval(r * 1.22, -r * .22, r * (.24 + bud * .18), r * (.22 + bud * .16)), '#f3e3ae', '#5c4524', .85);
    const q = g.createRadialGradient(-r * .25, -r * .3, 0, 0, 0, r * 1.1); q.addColorStop(0, '#fffbe6'); q.addColorStop(.6, '#efd996'); q.addColorStop(1, '#c79d4e'); body(oval(0, 0, r, r * .82), q, '#4c3517');
    g.fillStyle = 'rgba(255,255,250,.72)'; oval(r * .22, r * .08, r * .40, r * .36)(); g.fill(); g.strokeStyle = 'rgba(110,80,35,.45)'; g.lineWidth = r * .06; g.stroke(); g.fillStyle = 'rgba(90,60,25,.65)'; for (let i = 0; i < 4; i++) { const a = seed * 2.4 + i * 1.7; oval(-r * .42 + cos(a) * r * .24, sin(a) * r * .32, r * .07, r * .07)(); g.fill(); }
  } else if (k === 'funk') { // apiculate wild yeast, shaped like a lemon
    const lemon = () => { g.beginPath(); g.moveTo(-r * 1.05, 0); g.quadraticCurveTo(-r * .72, -r * .08, -r * .55, -r * .36); g.quadraticCurveTo(0, -r * .78, r * .55, -r * .36); g.quadraticCurveTo(r * .72, -r * .08, r * 1.05, 0); g.quadraticCurveTo(r * .72, r * .08, r * .55, r * .36); g.quadraticCurveTo(0, r * .78, -r * .55, r * .36); g.quadraticCurveTo(-r * .72, r * .08, -r * 1.05, 0); }; body(lemon, '#cfe0a8', '#3d5a26'); g.fillStyle = 'rgba(255,255,245,.7)'; oval(r * .08, 0, r * .24, r * .22)(); g.fill();
  } else if (k === 'vinegar') { for (const [x, a] of [[-r * .52, .1], [r * .52, -.12]]) { g.save(); g.translate(x, 0); g.rotate(a); body(() => { g.beginPath(); g.roundRect(-r * .46, -r * .24, r * .92, r * .48, r * .24); }, '#e79ab8', '#7c1f4a', .9); g.restore(); } }
  else if (k === 'mouse') { for (let i = -1; i < 2; i++) { g.save(); g.translate(i * r * .86, sin(i * 1.4 + seed) * r * .16); g.rotate(i * .22); body(() => { g.beginPath(); g.roundRect(-r * .42, -r * .13, r * .84, r * .26, r * .13); }, '#a9b4d6', '#2c3868', .8); g.restore(); } }
  else { const q = g.createRadialGradient(-r * .3, -r * .3, 0, 0, 0, r * .8); q.addColorStop(0, '#ffffff'); q.addColorStop(.55, '#f3efb0'); q.addColorStop(1, '#8e8a2e'); body(oval(0, 0, r * .72, r * .72), q, '#4a4712', 1.3); }
}
export const cellIcon = k => art(`cell|${k}`, [-26, -20, 52, 40], 2.6, 'mic', '', g => cell(g, k, k === 'yeast' ? 14 : k === 'mouse' ? 15 : 16, 1));
export const KINDS = {
  yeast: ['Yeast', 'Eats sugar, leaves alcohol, bubbles and warmth.'], vinegar: ['Vinegar bacteria', 'Need air to turn alcohol into vinegar.'], stink: ['Sulphur smell', 'Not alive. A gas from yeast that is short of air.'],
  mouse: ['Mouse taint', 'Thin rods. You notice them after you swallow.'], funk: ['Wild company', 'Lemon-shaped wild yeasts. Strange, sometimes lovely.'],
};
LIVE.scope = v => { const l = X.U.modal?.type === 'practice' && X.U.prac?.id === v ? X.U.prac : X.s?.lots.find(x => x.id === v); return l ? { run: c => scope(c, l) } : null; };
function scope(c, l) {
  const S = 220, who = C.party(l), key = l.id + JSON.stringify(who), all = [], rnd = (() => { let h = 7; for (const x of l.id + l.f.stage) h = (h * 31 + x.charCodeAt(0)) >>> 0; return () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296; })();
  const many = { yeast: who.yeast * 3 + 1, vinegar: who.vinegar * 7, stink: who.stink * 4, mouse: who.mouse * 8, funk: who.funk * 4 }, size = { yeast: 14, vinegar: 5, stink: 9, mouse: 7, funk: 11 };
  for (const k in many) for (let i = 0; i < many[k]; i++) all.push({ k, x: rnd() * S, y: rnd() * S, a: rnd() * TAU, r: size[k] * (.82 + rnd() * .36), n: i, z: rnd(), j: rnd() * 99 });
  // push the big ones apart once, so they do not start in a heap
  for (let n = 0; n < 60; n++) for (const a of all) for (const b of all) { if (a === b) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy) || 1, w = (a.r + b.r) * 1.05 - d; if (w > 0) { a.x -= dx / d * w * .25; a.y -= dy / d * w * .25; b.x += dx / d * w * .25; b.y += dy / d * w * .25; } } all.sort((a, b) => a.z - b.z);
  loop(c, key, S, S, (g, T) => {
    g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, TAU); g.clip(); const col = mustColour(l), bg = g.createRadialGradient(S * .46, S * .42, 6, S / 2, S / 2, S * .56); bg.addColorStop(0, '#fffdf2'); bg.addColorStop(.7, '#f6edcf'); bg.addColorStop(1, '#d9c390'); g.fillStyle = bg; g.fillRect(0, 0, S, S); g.globalAlpha = .13; g.fillStyle = col; g.fillRect(0, 0, S, S); g.globalAlpha = 1;
    for (const o of all) { const small = o.k === 'vinegar' || o.k === 'mouse', jig = small ? 2.4 : .7, m = S + 50, x = ((o.x + T * (2.2 + o.z * 2) + sin(T * (small ? 5 : .6) + o.j) * jig + m) % m) - 25, y = (((o.k === 'stink' ? o.y - T * 14 * (.6 + o.z) : o.y + sin(T * .35 + o.j) * 5) + sin(T * (small ? 6.3 : .8) + o.j * 2) * jig) % m + m) % m - 25; g.save(); g.translate(x, y); g.rotate(o.a + sin(T * (small ? 1.9 : .25) + o.j) * (small ? .5 : .2)); g.globalAlpha = .55 + .45 * o.z; cell(g, o.k, o.r, o.n); g.restore(); }
    const v = g.createRadialGradient(S / 2, S / 2, S * .36, S / 2, S / 2, S / 2); v.addColorStop(0, 'rgba(60,30,10,0)'); v.addColorStop(1, 'rgba(50,24,10,.55)'); g.fillStyle = v; g.fillRect(0, 0, S, S); g.fillStyle = '#2a1526'; g.fillRect(S * .62, S * .79, 46, 2.6); g.font = '700 12px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.fillText('10 µm', S * .62 + 23, S * .77); g.restore();
  });
}
export const scene = v => `<div class="cave ${v === 'quiet' ? 'quiet' : ''}"><canvas class="wall" data-live="cellar" data-v="${v}" aria-hidden="true"></canvas><canvas class="stir" data-live="stir" data-v="${v}" aria-hidden="true"></canvas></div>`;
export const micro = l => { const who = C.party(l); return `<div class="scope"><canvas data-live="scope" data-v="${l.id}" role="img" aria-label="A drop under the microscope"></canvas><div><h4>A drop under the microscope</h4><ul>${Object.keys(who).filter(k => who[k]).map(k => `<li>${cellIcon(k)}<span><b>${KINDS[k][0]}</b> ${KINDS[k][1]}</span></li>`).join('')}</ul></div></div>`; };
