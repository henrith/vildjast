// Where the painter stands and where everything lies on the hillside. No drawing here, only places,
// so the buttons on top of the picture and the picture itself always agree.
const { sin, cos, exp, abs, floor, min, max, hypot } = Math;
export const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const vn = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; };
export const fb = (x, y) => vn(x, y) * .5 + vn(x * 2.1 + 3, y * 2.1) * .25 + vn(x * 4.3, y * 4.3 + 7) * .125;

// the lie of the land. rise: how steep towards the farm, crest: how far away the top is, far: what is below on the other side
export const LAND = {
  kulla: { rise: .215, crest: 44, far: -13, sea: -11, coast: 74, side: -.035 },
  osterlen: { rise: .165, crest: 47, far: -3, sea: -6.4, coast: 210, side: -.012 },
  slatten: { rise: .13, crest: 50, far: 0, sea: null, coast: 0, side: 0 },
  gotland: { rise: .15, crest: 48, far: -4.4, sea: -5.2, coast: 92, side: -.015 },
  sormland: { rise: .19, crest: 44, far: -7, sea: -5.6, coast: 70, side: -.03 },
  // further south. wide: the ground goes on for a kilometre behind the farm
  morava: { rise: .15, crest: 47, far: -2.2, sea: -3.2, coast: 236, side: -.012, wide: 1 },
  brda: { rise: .225, crest: 44, far: -14, sea: null, coast: 0, side: -.02, wide: 1 },
  langhe: { rise: .20, crest: 45, far: -11, sea: null, coast: 0, side: -.015, wide: 1 },
  penedes: { rise: .12, crest: 50, far: -1.2, sea: null, coast: 0, side: 0, wide: 1 },
  alsace: { rise: .20, crest: 45, far: -5, sea: null, coast: 0, side: -.015, wide: 1 },
};
export function ground(id, x, z) {
  const L = LAND[id], d = -z, t = d / L.crest, H = L.rise * L.crest; let y = t <= 0 ? H * t * .8 : t <= 1 ? H * (t - .35 * t * t) : H * (.65 + .3 * (t - 1) * exp(-(t - 1) * 4));
  if (t > 1.04) y = mix(y, L.far, ss(1.04, 2.1, t)); const calm = ss(120, 60, d); y += (L.side * x + .9 * (fb(x * .055 + 3, z * .055) - .44) + .16 * (vn(x * .4, z * .4) - .5)) * calm;
  if (id === 'kulla') { y += 2.2 * exp(-((x + 30) ** 2) / 260 - ((d - 48) ** 2) / 500); }
  if (L.sea !== null) { const c = coast(id, x), k = ss(c - 14, c + 8, d); y = mix(y, L.sea - 1.6, k); } return y;
}
export const coast = (id, x) => LAND[id].coast + 7 * sin(x * .05 + 1) + 3 * sin(x * .13) + (id === 'kulla' ? -.35 * max(0, x) + .5 * max(0, -x) : id === 'sormland' ? .5 * abs(x + 6) - 6 : .1 * x);

// the camera: f is how many picture units one metre covers at one metre's distance
// up: extra sky on top, h: the height the places below are measured in
export function eye(W, H, id, up = 0, h = H) { const tall = W < 700, f = tall ? 1330 : 1420, h0 = tall ? h * .165 : max(118, h * .172), hz = up + h0, pitch = Math.atan((H / 2 - hz) / f), z = tall ? 11 : 10, C = LAND[id].crest - 1.5, down = pitch - Math.atan((H / 2 - up - h * .316) / f); // stand just high enough that the farm sits below the horizon
  return { W, H, f, pitch, y: ground(id, -8, -C) + Math.tan(down) * (C + z), z, hz, h0, s: sin(pitch), c: cos(pitch) }; }
export function project(E, x, y, z) { const Y = y - E.y, D = E.z - z, d = D * E.c - Y * E.s, u = Y * E.c + D * E.s; return [E.W / 2 + E.f * x / d, E.H / 2 - E.f * u / d, d]; }
// from a point in the picture down to the ground
export function land(E, id, X, Y) { const a = (X - E.W / 2) / E.f, b = (E.H / 2 - Y) / E.f, dy = b * E.c - E.s, dz = -(E.c + b * E.s); let t = 8, prev = 8; for (let i = 0; i < 400; i++) { const y = E.y + dy * t; if (y < ground(id, a * t, E.z + dz * t)) { let lo = prev, hi = t; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; E.y + dy * m < ground(id, a * m, E.z + dz * m) ? hi = m : lo = m; } t = hi; break; } prev = t; t += .25 + t * .012; if (t > 900) break; } const x = a * t, z = E.z + dz * t; return [x, ground(id, x, z), z]; }

// ---------- the composition ----------
// eight plots as corners in the picture: near left, near right, far right, far left. Fractions of width and height
const WIDE = [
  [[.055, .455], [.455, .438], [.476, .388], [.140, .400]], [[.530, .436], [.945, .450], [.885, .394], [.545, .386]],
  [[.018, .606], [.440, .586], [.452, .506], [.052, .520]], [[.527, .582], [.982, .604], [.950, .514], [.531, .502]],
  [[.010, .776], [.428, .760], [.440, .662], [.024, .674]], [[.535, .757], [.990, .776], [.978, .672], [.531, .660]],
  [[.012, .972], [.420, .960], [.428, .856], [.016, .868]], [[.556, .960], [.988, .972], [.984, .868], [.542, .854]]];
const TALL = [
  [[.040, .452], [.440, .438], [.466, .390], [.130, .400]], [[.540, .436], [.965, .448], [.900, .396], [.550, .389]],
  [[.018, .602], [.428, .584], [.442, .512], [.040, .524]], [[.538, .582], [.984, .600], [.962, .522], [.540, .510]],
  [[.014, .774], [.420, .758], [.430, .670], [.020, .682]], [[.548, .756], [.988, .774], [.982, .680], [.542, .668]],
  [[.014, .965], [.412, .954], [.420, .856], [.018, .866]], [[.572, .954], [.986, .965], [.982, .866], [.556, .854]]];
// which way the rows run in each plot: 0 across the picture, 1 away from you
const RUN = [.10, -.06, .46, .16, .12, .52, .12, -.10], RUNS = { brda: [.04, -.04, .06, -.05, .05, -.06, .05, -.05], langhe: [.12, .50, -.42, .10, .55, -.12, -.10, .46] };
const place = (W, H, tall, up) => { const S = tall ? { house: [.175, .316], sun: [.86, .072], trees: [[.405, .324, .92], [.955, .330, .8], [.80, .306, .7]], path: [[.215, .326], [.32, .350], [.470, .374], [.510, .45], [.478, .58], [.494, .74], [.484, .87], [.500, 1.06]] } : { house: [.150, .318], sun: [.865, .080], trees: [[.338, .326, 1], [.962, .332, .9], [.845, .306, .75]], path: [[.185, .330], [.30, .350], [.488, .374], [.509, .45], [.480, .58], [.490, .745], [.478, .87], [.494, 1.06]] }; const p = ([a, b]) => [a * W, up + b * H]; return { house: p(S.house), sun: up ? [W * (tall ? .80 : .80), up * (tall ? .90 : .60) + H * (tall ? .045 : .06)] : p(S.sun), trees: S.trees.map(t => [t[0] * W, t[1] * H, t[2]]), path: S.path.map(p) }; };
const cache = new Map();
export function compose(id, W, H, up = 0, h = H - up) {
  const key = [id, W, H, up, h].join(); if (cache.has(key)) return cache.get(key); const tall = W < 700, E = eye(W, H, id, up, h), at = (X, Y) => land(E, id, X, Y), pl = place(W, h, tall, up), spot = (a, b) => land(E, id, a * W, up + b * h);
  const plots = (tall ? TALL : WIDE).map((q, i) => { const base = q.map(([a, b]) => [a * W, up + b * h]), w = base.map(([X, Y]) => at(X, Y)), top = w.map(([x, y, z]) => project(E, x, y + 2.05, z)), k = base[1][0] - base[0][0], mid = [(base[0][0] + base[1][0]) / 2, (base[0][1] + base[1][1]) / 2]; const roof = max(top[2][1], top[3][1]);
    return { i, world: w, run: (RUNS[id] || RUN)[i], base, top, poly: [base[0], base[1], [base[1][0], top[1][1]], top[2], top[3], [base[0][0], top[0][1]]], x: base[0][0], w: k, y: mid[1], roof, k: E.f / project(E, w[0][0], w[0][1], w[0][2])[2] / 48 }; });
  const path = []; { const P = pl.path; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 8; j++) { const t = j / 8, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)], f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); path.push(at(f(0), f(1))); } path.push(at(...P[P.length - 1])); }
  const house = at(...pl.house), trees = pl.trees.map(([X, Y, k]) => [...at(X, Y), k]), Q = { id, W, H, up, h, E, tall, spot, plots, path, house, trees, sun: pl.sun, at }; cache.set(key, Q); if (cache.size > 24) cache.delete(cache.keys().next().value); return Q;
}
export const inside = (P, x, z) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, , zi] = P[i], [xj, , zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) o = !o; } return o; };
export const toPath = (path, x, z) => { let d = 1e9; for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], X = b[0] - a[0], Z = b[2] - a[2], t = min(1, max(0, ((x - a[0]) * X + (z - a[2]) * Z) / (X * X + Z * Z || 1))); d = min(d, hypot(x - a[0] - X * t, z - a[2] - Z * t)); } return d; };
// the rows of one plot: lines clipped to its four corners
export function rows(plot, gap = 1.95) {
  const P = plot.world, [a, b, c, d] = P, ax = [b[0] - a[0], b[2] - a[2]], up = [d[0] - a[0], d[2] - a[2]], n = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l]; }, A = n(ax), B = n(up), r = plot.run, dir = n([A[0] * (1 - abs(r)) + B[0] * r, A[1] * (1 - abs(r)) + B[1] * r]), nor = [-dir[1], dir[0]], pr = P.map(p => p[0] * nor[0] + p[2] * nor[1]), lo = min(...pr), hi = max(...pr), cnt = max(2, Math.round((hi - lo) / gap)), out = [];
  for (let i = 0; i < cnt; i++) { const o = lo + (i + .5) * (hi - lo) / cnt, hit = []; for (let k = 0; k < 4; k++) { const p = P[k], q = P[(k + 1) % 4], s = p[0] * nor[0] + p[2] * nor[1] - o, t = q[0] * nor[0] + q[2] * nor[1] - o; if ((s < 0) !== (t < 0)) { const u = s / (s - t); hit.push([p[0] + (q[0] - p[0]) * u, p[2] + (q[2] - p[2]) * u]); } } if (hit.length < 2) continue; let [m, w] = hit; const L = hypot(w[0] - m[0], w[1] - m[1]); if (L < 1.6) continue; if (m[1] < w[1]) [m, w] = [w, m]; const e = .35 / L; out.push([m[0] + (w[0] - m[0]) * e, m[1] + (w[1] - m[1]) * e, w[0] - (w[0] - m[0]) * e, w[1] - (w[1] - m[1]) * e, L - .7]); } return out;
}

// things you have bought, set out along the yard. Fractions of the picture
export const YARD = { tank: [.268, .332], station: [.462, .338], hotel: [.690, .352], kestrel: [.752, .350], compost: [.052, .352], sign: [.372, .362], hive: [.625, .350], tent: [.560, .345] };
export const TALLYARD = { ...YARD, tank: [.300, .334], sign: [.350, .368], station: [.505, .340], hive: [.600, .350], hotel: [.680, .354], kestrel: [.745, .350] };
// where the grower walks: from the door, along the path between the plots
export function track(C) { if (C.track) return C.track; const P = [[C.path[0][0] - .4, 0, C.path[0][2] - 1.2], ...C.path].map(([x, , z]) => [x, ground(C.id, x, z), z]), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); const at = u => { u = min(max(u, 0), L[L.length - 1]); let i = 1; while (i < L.length - 1 && L[i] < u) i++; const t = (u - L[i - 1]) / (L[i] - L[i - 1] || 1), a = P[i - 1], b = P[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const stop = C.plots.map((p, i) => { const q = p.world, Z = i % 2 ? q[0][2] * .7 + q[3][2] * .3 : q[1][2] * .7 + q[2][2] * .3; let best = 0, d = 1e9; for (let k = 0; k <= 200; k++) { const u = L[L.length - 1] * k / 200, e = abs(at(u)[2] - Z); if (e < d) { d = e; best = u; } } return best; }); return C.track = { at, stop, len: L[L.length - 1] }; }
export const put = (C, x, z, h = 0) => { const y = ground(C.id, x, z) + h, p = project(C.E, x, y, z); return [...p, x, y, z]; };
// places in the picture for the overlay to use: where people stand and how large they look
export function stand(C, sel) { const T = track(C), i = sel >= 0 ? sel : -1, u = i < 0 ? 2.2 : T.stop[i], side = i < 0 ? 0 : i % 2 ? 1 : -1, a = T.at(u), b = T.at(u + (i < 0 ? 1.4 : 1.1)), me = put(C, a[0] + side * .18, a[2]), cat = put(C, b[0] - side * .42 + (i < 0 ? .5 : 0), b[2]), k = C.E.f / me[2], kc = C.E.f / cat[2]; return { me: [me[0], me[1], k * 1.75], cat: [cat[0], cat[1], max(16, kc * .7)] }; }
export const SIZE = { cat: 1.45, sheep: 1, hedgehog: .9, toad: .8, lizard: .85, lapwing: 1.2, kestrel: 1.5, bat: .5, bumblebee: .62, ladybird: .62, worm: .75, glowworm: .62, orchid: 1.5, tomte: 1.35, mantis: .85, bee: .6, owl: .85, stork: 1.5 };
