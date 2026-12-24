// Sound made from scratch: small effects, a slow seasonal tune, and wines you can listen to.
let ctx, out, mode = 1, timer = null, mood = 'winter', step = 0; // 0 silent, 1 effects, 2 effects and music
export const setMode = m => { mode = m; if (m === 2) startMusic(); else stopMusic(); };
export const getMode = () => mode;
export const setMood = m => { mood = m; };
// other sounds borrow the same loudspeaker, and ask the seasonal tune to hush meanwhile
let quiet = false; export const setQuiet = q => { quiet = q; }; export const bus = () => (boot() ? { ctx, out } : null);
addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (mode) ctx.resume(); });
function boot() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ctx = new C(); out = ctx.createGain(); out.gain.value = 0.5; const k = ctx.createDynamicsCompressor(); out.connect(k); k.connect(ctx.destination); }
  if (ctx.state !== 'running') ctx.resume(); return true;
}
function tone(f, t = 0, d = 0.25, { type = 'triangle', v = 0.18, slide = 0, attack = 0.008 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, s + d);
  g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + attack); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g); g.connect(out); o.start(s); o.stop(s + d + 0.03);
}
function noise(t = 0, d = 0.2, { v = 0.1, f = 1800, q = 0.8, to = 0 } = {}) {
  const n = Math.floor(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), at = ctx.currentTime + t; s.buffer = b; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, at); if (to) fl.frequency.exponentialRampToValueAtTime(to, at + d); fl.Q.value = q; g.gain.value = v; s.connect(fl); fl.connect(g); g.connect(out); s.start(at);
}
const FX = {
  tap: () => tone(520, 0, 0.07, { v: 0.09 }), week: () => { tone(392, 0, 0.12, { v: 0.09 }); tone(523, 0.07, 0.16, { v: 0.09 }); }, leaf: () => { noise(0, 0.12, { f: 3200 }); noise(0.09, 0.14, { f: 2600 }); },
  spray: () => noise(0, 0.4, { f: 5200, q: 0.5, v: 0.09 }), pick: () => [0, 0.08, 0.16].forEach((t, i) => tone([330, 392, 494][i], t, 0.12, { type: 'sine', v: 0.16 })), coin: () => { tone(988, 0, 0.09, { type: 'square', v: 0.05 }); tone(1319, 0.08, 0.3, { type: 'square', v: 0.05 }); },
  good: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.22, { v: 0.12 })), bad: () => { tone(233, 0, 0.22, { type: 'sawtooth', v: 0.06, slide: 0.8 }); tone(196, 0.14, 0.3, { type: 'sawtooth', v: 0.05, slide: 0.8 }); },
  frost: () => [1568, 1319, 1047, 1319].forEach((f, i) => tone(f, i * 0.16, 0.6, { type: 'sine', v: 0.07 })), cork: () => { noise(0, 0.05, { f: 900, v: 0.5, q: 2 }); tone(180, 0, 0.12, { type: 'sine', v: 0.35, slide: 2.4 }); noise(0.1, 0.7, { f: 6000, v: 0.05 }); },
  bubble: () => [0, 0.11, 0.19].forEach(t => tone(300 + Math.random() * 300, t, 0.09, { type: 'sine', v: 0.14, slide: 1.7 })), purr: () => { for (let i = 0; i < 14; i++) noise(i * 0.045, 0.04, { f: 130, v: 0.5, q: 1.4 }); }, blip: () => tone(420 + Math.random() * 260, 0, 0.07, { type: 'sine', v: 0.035, slide: 1.9 }), pop: () => tone(700, 0, 0.08, { type: 'sine', v: 0.12, slide: 1.6 }),
  splash: () => { noise(0, 0.5, { f: 1500, v: 0.3, q: 0.5, to: 500 }); noise(0.12, 0.35, { f: 900, v: 0.2, q: 0.6 }); }, clink: () => { tone(2093, 0, 0.5, { type: 'sine', v: 0.1 }); tone(3136, 0.02, 0.6, { type: 'sine', v: 0.06 }); }, stone: () => { noise(0, 0.09, { f: 420, v: 0.6, q: 1.6 }); tone(120, 0, 0.1, { type: 'sine', v: 0.35, slide: 0.7 }); }, bark: () => { tone(420, 0, 0.09, { type: 'sawtooth', v: 0.1, slide: 0.55 }); noise(0, 0.08, { f: 900, v: 0.25 }); }, dig: () => [0, 0.13, 0.26].forEach(t => noise(t, 0.11, { f: 700, v: 0.35, q: 0.9, to: 300 })), drum: () => { tone(98, 0, 0.18, { type: 'sine', v: 0.4, slide: 0.6 }); noise(0, 0.04, { f: 1500, v: 0.12 }); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.35, { v: 0.12 })), knock: () => [0, 0.17, 0.34].forEach(t => { tone(190, t, 0.09, { type: 'sine', v: 0.4, slide: 0.6 }); noise(t, 0.03, { f: 700, v: 0.3 }); }), door: () => { tone(150, 0, 0.5, { type: 'sawtooth', v: 0.025, slide: 2.1, attack: 0.1 }); noise(0.42, 0.06, { f: 420, v: 0.35, q: 1.2 }); }, cheer: () => { for (let i = 0; i < 30; i++) noise(0.1 + Math.random() * 1.3, 0.05, { f: 900 + Math.random() * 900, v: 0.13, q: 1 }); [0, 0.03, 0.05].forEach((t, i) => tone([392, 494, 587][i], t, 0.42, { type: 'sawtooth', v: 0.025, slide: 1.18, attack: 0.05 })); }, clapone: () => [0.3, 0.75, 1.2].forEach(t => noise(t, 0.05, { f: 1200, v: 0.14, q: 1 })), page: () => noise(0, 0.22, { f: 2400, to: 900, v: 0.12 }),
};
// wine running into a glass: the note climbs as the glass fills, which is how waiters pour without looking
export function pourSound() {
  const none = { set() {}, stop() {} }; if (!mode || !boot()) return none;
  try {
    const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), a = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * 0.86 + (Math.random() * 2 - 1) * 0.5; a[i] = v * (0.7 + 0.3 * Math.sin(i / n * Math.PI * 38 + Math.sin(i / n * Math.PI * 12) * 3)); }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = 3.2; f.frequency.value = 500; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start();
    return { set(flow, level) { const t = ctx.currentTime; g.gain.setTargetAtTime(flow * 0.5, t, 0.03); f.frequency.setTargetAtTime(480 + level * 1500, t, 0.05); }, stop() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); s.stop(ctx.currentTime + 0.4); } };
  } catch { return none; }
}
export function sfx(n) { if (!mode || !boot()) return; try { FX[n]?.(); } catch { /* no sound is fine */ } }

// slow plucked tune in a pentatonic, a different one for each part of the year
const SCALES = { spring: [262, 294, 330, 392, 440, 523, 587, 659], summer: [294, 330, 370, 440, 494, 587, 659, 740], autumn: [220, 262, 294, 330, 392, 440, 523, 587], winter: [247, 294, 330, 370, 440, 494, 587, 659] };
const LINES = [[0, 2, 4, 3, 5, 4, 2, 1], [4, 5, 7, 5, 4, 2, 3, 2], [2, 3, 4, 2, 1, 0, 1, 2], [5, 4, 2, 4, 3, 1, 2, 0]];
function startMusic() { if (timer || !boot()) return; timer = setInterval(() => { if (document.hidden || quiet) return; const s = SCALES[mood] || SCALES.winter, l = LINES[Math.floor(step / 8) % 4], i = step % 8; if ((step * 7) % 5 !== 4) tone(s[l[i]], 0, 1.1, { type: 'triangle', v: 0.05 }); if (i % 4 === 0) tone(s[l[0]] / 2, 0, 2.2, { type: 'sine', v: 0.07, attack: 0.04 }); if (i === 6) tone(s[(l[i] + 2) % 8] * 2, 0.2, 0.7, { type: 'sine', v: 0.025 }); step++; }, 430); }
function stopMusic() { clearInterval(timer); timer = null; }

// Acidity lifts the pitch, body thickens the chord, grip roughens the tone,
// sweetness slows it down. Every wine gets its own eight notes.
export function playWine(clocks, tags) {
  if (!boot()) return 0;
  const [sw, bo, ac, gr] = clocks, base = 174 * Math.pow(2, (ac - 7) / 9), maj = [0, 2, 4, 7, 9, 12, 14, 16], pace = 0.2 + sw * 0.022, type = gr > 5.5 ? 'sawtooth' : gr > 3 ? 'square' : 'triangle', v = { sawtooth: 0.045, square: 0.05, triangle: 0.13 }[type];
  let h = 7; for (const t of tags) for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < 8; i++) { const n = i === 7 ? 0 : maj[(h >>> (i * 3)) & 7]; tone(base * Math.pow(2, n / 12), i * pace, pace * 1.9, { type, v }); if (bo > 5 && i % 2 === 0) tone(base * Math.pow(2, (n - 12) / 12), i * pace, pace * 2.4, { type: 'sine', v: 0.03 * (bo - 3) }); if (bo > 7 && i % 4 === 0) tone(base * Math.pow(2, (n - 5) / 12), i * pace, pace * 3, { type: 'sine', v: 0.08 }); }
  return 8 * pace;
}
