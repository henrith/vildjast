// Everything you hear is a recording: corks, glasses, doors, birds. The clips lie side by side in one file, sound/fx.mp3, and sounds.js says where.
// Who recorded what: sound/CREDITS.md. Built by tools/sound.mjs.
import { CLIPS, MARK, RING, OUT, PAD } from './sounds.js';
let ctx, out, mode = 2, mood = 'winter'; // 0 silent, 1 effects and people's places, 2 the vineyard outside as well
export const getMode = () => mode;
export const setMode = m => { mode = m; outside(); };
export const setMood = m => { if (m === mood) return; mood = m; outside(); };
// the places have a sound of their own, and the birds wait outside meanwhile
let quiet = false; export const setQuiet = q => { if (q === quiet) return; quiet = q; outside(); }; export const bus = () => (boot() ? { ctx, out } : null);
// a browser lets nobody make a sound before the first touch
let touched = false; const wake = () => { touched = true; for (const e of ['pointerdown', 'keydown']) removeEventListener(e, wake, true); if (mode) { boot(); sheet(); outside(); } };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, true);
addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (mode) ctx.resume(); });
function boot() {
  if (!touched) return false;
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ctx = new C(); out = ctx.createGain(); out.gain.value = 0.8; const k = ctx.createDynamicsCompressor(); k.threshold.value = -10; k.ratio.value = 4; out.connect(k); k.connect(ctx.destination); }
  if (ctx.state !== 'running') ctx.resume(); return true;
}
const load = src => fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b));

// ---------- the clips ----------
// Browsers disagree by a few hundredths of a second on where an mp3 begins, so the file opens with a tick, and everything is counted from there.
let fx = null, zero = 0, asked = false;
function sheet() {
  if (asked || !Object.keys(CLIPS).length || !boot()) return; asked = true;
  load('sound/fx.mp3').then(b => { const a = b.getChannelData(0), n = Math.min(a.length, b.sampleRate * MARK * 3); let top = 0, at = 0; for (let i = 0; i < n; i++) if (Math.abs(a[i]) > top) { top = Math.abs(a[i]); at = i; } zero = at / b.sampleRate - MARK; fx = b; }).catch(() => { asked = false; });
}
function clip(name, { v = 1, rate = 1, t = 0, from = 0, dur = 0, wob = 0, fade = 0.02, to = out } = {}) {
  const c = CLIPS[name]; if (!fx || !c) return null; const s = ctx.createBufferSource(), g = ctx.createGain(), at = ctx.currentTime + t, k = rate * (1 + (Math.random() * 2 - 1) * wob), d = Math.min(dur || c[1], c[1] - from);
  s.buffer = fx; s.playbackRate.value = k; g.gain.setValueAtTime(v, at); g.gain.setValueAtTime(v, at + Math.max(0, d / k - fade)); g.gain.linearRampToValueAtTime(0, at + d / k); s.connect(g); g.connect(to); s.start(at, zero + c[0] + from, d); return s;
}
// a wine glass, struck, at any pitch
const ring = (hz, o) => clip('glassring', { rate: hz / RING, ...o });
const FX = {
  tap: () => clip('tap', { v: .45, wob: .08 }), blip: () => clip('bubble', { v: .3, dur: .22, rate: 1.3, wob: .35 }), pop: () => clip('bubble', { v: .7, dur: .4, wob: .2 }), week: () => clip('page', { v: .5, rate: 1.15, wob: .1 }), page: () => clip('page', { v: .8, wob: .08 }),
  leaf: () => clip('leaf', { v: .8, wob: .12 }), pick: () => { clip('snip', { v: .8 }); clip('snip', { v: .6, t: .26, wob: .1 }); }, spray: () => clip('spray', { v: .6 }), dig: () => clip('dig', { v: .9, wob: .08 }), stone: () => clip('stone', { rate: .86, wob: .08 }), splash: () => clip('splash', { v: .8 }), drum: () => clip('drum', { v: .8, wob: .03 }),
  cork: () => clip('cork'), pour: () => clip('pour', { v: .7, dur: 1.6, fade: .4 }), clink: () => clip('clink', { v: .8, wob: .04 }), bubble: () => clip('bubble', { v: .7, wob: .15 }), knock: () => clip('knock'), door: () => clip('door', { v: .8 }), coin: () => clip('coin', { v: .75, wob: .03 }), purr: () => clip('purr'), bark: () => clip('bark', { v: .8, wob: .04 }), dogpant: () => clip('dogpant', { v: .7 }),
  good: () => clip('good', { v: .8, rate: .98 }), bad: () => clip('bad', { v: .7, wob: .04 }), win: () => clip('win', { v: .8 }), cheer: () => clip('cheer', { v: .8 }), clapone: () => clip('clapone', { v: .8 }), frost: () => clip('frost', { v: .8 }), hail: () => clip('hail', { v: .6 }), thunder: () => clip('thunder', { v: .8 }), bell: () => clip('bell', { v: .6, wob: .03 }), corkpop: () => clip('corkpop', { v: .8 }), till: () => clip('till', { v: .6 }),
  chime: () => [1047, 1319, 1568].forEach((f, i) => ring(f, { t: i * .13, v: .4 })),
};
export function sfx(n) { if (!mode || !boot()) return; sheet(); try { FX[n]?.(); } catch { /* no sound is fine */ } }

// wine running into a glass: it gets brighter as the glass fills, which is how waiters pour without looking
export function pourSound() {
  const none = { set() {}, stop() {} }, c = CLIPS.pour; if (!mode || !boot() || !c || !fx) return none;
  try {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = fx; s.loop = true; s.loopStart = zero + c[0] + .1; s.loopEnd = zero + c[0] + c[1] - .1; f.type = 'peaking'; f.Q.value = 1.4; f.gain.value = 9; f.frequency.value = 500; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(0, s.loopStart);
    return { set(flow, level) { const t = ctx.currentTime; g.gain.setTargetAtTime(flow * .9, t, 0.03); f.frequency.setTargetAtTime(480 + level * 1700, t, 0.05); s.playbackRate.setTargetAtTime(.92 + level * .25, t, .08); }, stop() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); s.stop(ctx.currentTime + 0.4); } };
  } catch { return none; }
}

// ---------- the vineyard outside: birds, bees, wind, and rain on the leaves when it rains ----------
const tapes = new Map(), air = { season: null, rain: null }; let wet = 0;
export const setWet = v => { if (v === wet) return; wet = v; outside(); };
function outside() { const hear = mode === 2 && !quiet; blow('season', hear ? mood : null, .55 - wet * .2); blow('rain', hear && wet ? 'rain' : null, .25 + wet * .45); }
function blow(ch, want, v) {
  const go = want && OUT[want] ? want : null, old = air[ch]; if (!go && !old) return; if (old?.id === go) { old.v = v; old.g?.gain.setTargetAtTime(v, ctx.currentTime, 1); return; } air[ch] = null;
  if (old?.g) { const t = ctx.currentTime; old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, go ? .9 : .35); old.s.stop(t + 5); }
  if (!go || !boot()) return; const me = air[ch] = { id: go, v }; if (!tapes.has(go)) tapes.set(go, load(`sound/out_${go}.mp3`).catch(() => { tapes.delete(go); return null; }));
  tapes.get(go).then(b => { if (air[ch] !== me || !b) return; const s = me.s = ctx.createBufferSource(), g = me.g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + OUT[go]; g.gain.value = 0; s.connect(g); g.connect(out); s.start(0, PAD + Math.random() * OUT[go] * .8); g.gain.setTargetAtTime(me.v, ctx.currentTime, 1.2); });
}
export const outdoors = () => ({ season: air.season && { id: air.season.id, v: air.season.g?.gain.value }, rain: air.rain && { v: air.rain.g?.gain.value }, clips: !!fx });

// Every wine has its own eight notes, played on a wine glass. Acidity lifts the pitch, body adds a deeper glass, grip makes it rasp,
// sweetness slows it down.
export function playWine(clocks, tags) {
  const [sw, bo, ac, gr] = clocks, pace = 0.24 + sw * 0.026; if (!boot() || !fx) { sheet(); return 0; }
  const base = 392 * Math.pow(2, (ac - 7) / 9), maj = [0, 2, 4, 7, 9, 12, 14, 16]; let to = out;
  if (gr > 3) { const w = ctx.createWaveShaper(), n = 257, a = new Float32Array(n), k = (gr - 2) * 1.6; for (let i = 0; i < n; i++) { const x = i / 128 - 1; a[i] = Math.tanh(x * k) / Math.tanh(k); } w.curve = a; w.connect(out); to = w; }
  let h = 7; for (const t of tags) for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < 8; i++) { const n = i === 7 ? 0 : maj[(h >>> (i * 3)) & 7], f = base * Math.pow(2, n / 12); ring(f, { t: i * pace, v: gr > 3 ? .3 : .5, to }); if (bo > 5 && i % 2 === 0) ring(f / 2, { t: i * pace, v: .08 * (bo - 3), to }); }
  return 8 * pace;
}
