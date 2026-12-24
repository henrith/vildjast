// Your vineyard as a scene: the state of the game goes in, a hillside comes out.
import { THREE, V, Swarm, add, tidy, rng } from './engine.js';
import { compose } from './view.js';
import { Vines, Meadow, dab } from './plants.js';
import { weather, skyMat, terrain, furnish, grass } from './places.js';
import { GRAPES } from '../world.js';
import { stageOf, cropKg } from '../sim.js';
import { vineKey } from '../vines.js';
import { clamp } from '../rules.js';
import { weekOf, seen } from '../stage.js';

export const lookOf = (s, b) => { if (!b.grape) return null; const wk = weekOf(s), season = wk !== null, st = season ? stageOf(b) : 0; return vineKey(s, b, GRAPES[b.grape], { st, season, wk: wk ?? 0, cropV: season && !b.picked && st >= 3 ? (st === 3 ? .6 : clamp(cropKg(b) / 420, 0, 1.2)) : 0, seed: 0 }); };
export const camera = E => { const c = new THREE.PerspectiveCamera(2 * Math.atan(E.H / 2 / E.f) * 180 / Math.PI, E.W / E.H, .5, 6000); c.position.set(0, E.y, E.z); c.rotation.set(-E.pitch, 0, 0); c.updateMatrixWorld(); return c; };
// hand the thread back now and then, so the game never stands still while the scene is built
export const slicer = (ms = 9, alive = () => true) => { let t = performance.now(); return async () => { if (performance.now() - t > ms) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } if (!alive()) throw STALE; }; };
export const STALE = new Error('stale');
export class Hillside {
  constructor(S) { this.S = S; this.place = ''; }
  // o: { W, H, kind, lit, rest, lights }. Only what changed since the last picture is built again
  async build(s, o) {
    s = seen(s); const { S } = this, rest = o.rest || (async () => {}), C = o.C || compose(s.siteId, o.W, o.H), wk = weekOf(s), season = wk !== null, place = [s.siteId, o.W, o.H, C.up, C.h].join(), G = grass(wk, s.siteId);
    if (place !== this.place) { this.free(); this.place = place; this.C = C; this.still = new THREE.Scene(); this.grown = new THREE.Scene(); this.vines = new Vines(this.grown, S); this.meadow = new Meadow(this.grown, S, C); this.leaf = new Swarm(this.grown, dab, S.mat('#ffffff', { thin: .7, what: 'leaf' }), 30000); this.far = new Swarm(this.grown, dab, S.mat('#ffffff', { thin: .5, what: 'still' }), 42000); this.fk = this.vk = ''; }
    C.lights = o.lights || 26; const W = weather(o.kind, wk, C, s), kits = Object.keys(s.kit).filter(k => s.kit[k]).sort().join(), looks = s.blocks.map(b => b.sold ? { sold: 1 } : { look: lookOf(s, b), grape: b.grape, mulched: b.mulched, net: s.kit.nets && !b.picked && !b.quiet, quiet: b.quiet });
    const fk = JSON.stringify([wk, kits, !!o.lit, s.helpers > 0, s.cover, s.blocks.map(b => [b.sold ? 1 : 0, b.mulched ? 1 : 0, b.grape ? 1 : 0])]), vk = JSON.stringify([looks, season, s.cover, wk]);
    if (fk !== this.fk) { this.fk = ''; tidy(this.still); const T = await terrain(C, s, wk, G, rest); add(this.still, T, S.mat('#ffffff', { kind: 2, scale: 1.4, vc: true })); this.leaf.clear(); this.far.clear(); C.mists = null; await furnish(S, this.still, C, s, wk, { lit: o.lit, leaf: this.leaf, still: this.far, rest }); this.leaf.done(); this.far.done(); this.fk = fk; }
    if (vk !== this.vk) { this.vk = ''; await rest(); this.n = this.vines.set(C, looks, season); await rest(); this.meadow.set(s, wk, G, s.blocks); this.vk = vk; }
    await rest(); for (const m of C.mists || []) m.uniforms.col.value = W.fog.col.map(v => v * (W.bright ? 1.22 : 1.05)); this.sky?.dispose(); this.sky = skyMat(W, rng(s.siteId + wk + s.year)() * 97 | 0); return { cam: camera(C.E), sky: this.sky, lights: W.lights, fog: W.fog, look: W.look, W, C };
  }
  // the light needs everything in one scene for a moment
  borrow() { const all = new THREE.Scene(), a = [...this.still.children], b = [...this.grown.children]; for (const m of a) all.add(m); for (const m of b) all.add(m); return [all, () => { for (const m of a) this.still.add(m); for (const m of b) this.grown.add(m); }]; }
  free() { if (this.still) tidy(this.still); if (this.grown) tidy(this.grown); if (this.C?.ground) { this.C.ground.g.dispose(); this.C.ground = null; } }
}
