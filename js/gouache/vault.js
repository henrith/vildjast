// Where things stand in the cellar. No drawing here, so the name tags on top and the picture always agree.
import { project } from './view.js';
const { sin, cos, min, max } = Math;
// spec: { lots: [{ id, vessel, col, open, ... }], cur, stage, bottles }. cur is the lot you are looking after, or null for a quiet view of the whole room
export function vault(spec, W, H) {
  const quiet = spec.cur == null, f = quiet ? max(H * 2.05, W * .74) : max(H * 1.44, W * 1.0), pitch = quiet ? .035 : .06, E = { W, H, f, pitch, y: quiet ? 1.32 : 1.40, z: quiet ? 5.0 : 4.75, s: sin(pitch), c: cos(pitch) };
  const at = (x, y, z) => project(E, x, y, z), L = spec.lots, n = L.length, out = [], cur = quiet ? -1 : L.findIndex(l => l.id === spec.cur), tops = { steel: 1.84, barrel: .98, amphora: 1.42 };
  if (quiet) { const span = min(4.6, (W / f) * 4.7), gap = min(1.12, span / max(1, n)); L.forEach((l, i) => { const x = (i - (n - 1) / 2) * gap; out.push({ l, x, z: -.35 - .3 * (i % 2), ry: -x * .1, k: 1 }); }); }
  else { const rest = L.filter((_, i) => i !== cur), xs = [-1.42, 1.62, -2.15, 1.0, -.72, 2.3]; out.push({ l: L[cur], x: -.40, z: .62, ry: .12, k: 1, cur: true }); rest.slice(0, 6).forEach((l, i) => out.push({ l, x: xs[i], z: i < 2 ? -.75 : -1.65, ry: -xs[i] * .12, k: 1 })); }
  for (const p of out) { p.top = tops[p.l.vessel]; p.tag = at(p.x, p.top + .06, p.z); p.bung = at(p.x, p.top, p.z); }
  return { W, H, E, at, set: out, quiet, me: quiet ? null : { x: .50, z: .34, ry: -.46 }, lamp: quiet ? [0, 2.12, .55] : [-.02, 2.24, 1.42], lantern: [.98, .62, .92] };
}
