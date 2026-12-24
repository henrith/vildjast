// What a place sounds like. Every tune was written here (see lab/sound), played on sampled instruments and pressed to a small file.
// From the pavement you hear only the thump of it. When you pour, the door is open.
import { bus, getMode, setMode, setQuiet, sfx } from './audio.js';
const LEN = {}, PAD = .15; // each file has a little of its own end before the start, so the loop is seamless
export const PLAYING = {};
const DOOR = { shut: [420, .95], open: [17000, 1], soft: [2600, .5] }, made = new Map();
let on = true, now = null, want = ''; try { on = localStorage.getItem('vildjast.vibe') !== '0'; } catch { /* fine */ }
export const playing = () => on && getMode() > 0;
export function toggle() { const next = !playing(); if (next && !getMode()) { setMode(1); try { localStorage.setItem('vildjast.sound', '1'); } catch { /* fine */ } } on = next; try { localStorage.setItem('vildjast.vibe', on ? '1' : '0'); } catch { /* fine */ } }
function tape(id, ctx) {
  if (!made.has(id)) { made.set(id, fetch(`sound/${id}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => { made.delete(id); return null; })); for (const k of made.keys()) { if (made.size < 4) break; if (k !== id && k !== now?.id) made.delete(k); } }
  return made.get(id);
}
export function place(id, door = 'open') {
  const go = id && LEN[id] && playing() ? id : null, key = go ? go + door : ''; if (key === want) return; want = key; const B = go ? bus() : null;
  if (!B) { leave(); return; } if (now?.id === go) { turn(door); return; } leave(); setQuiet(true); const me = now = { id: go, door }, { ctx, out } = B;
  tape(go, ctx).then(b => {
    if (now !== me || !b) return; const s = me.s = ctx.createBufferSource(), f = me.f = ctx.createBiquadFilter(), g = me.g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LEN[go]; f.type = 'lowpass'; f.Q.value = .8; f.frequency.value = DOOR[me.door][0]; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(0, PAD); turn(me.door, .5);
  });
}
function turn(door, slow = .16) { now.door = door; const { f, g } = now, c = bus()?.ctx; if (!f || !c) return; const t = c.currentTime, [hz, v] = DOOR[door]; f.frequency.cancelScheduledValues(t); f.frequency.setTargetAtTime(hz, t, .16); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, slow); }
function leave() { const o = now; now = null; setQuiet(false); const c = o?.s && bus()?.ctx; if (!c) return; const t = c.currentTime; o.f.frequency.cancelScheduledValues(t); o.f.frequency.setTargetAtTime(260, t, .1); o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t + .2, .22); o.s.stop(t + 1.6); }
// The band is listening too. Say something wrong and the tape sags, sell a case and it speeds up
export function react(mood) {
  const c = now?.s && playing() && bus()?.ctx; if (!c) return; const t = c.currentTime, p = now.s.playbackRate; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t);
  if (mood === 'sour') { p.linearRampToValueAtTime(.5, t + .45); p.setValueAtTime(.5, t + .8); p.linearRampToValueAtTime(1, t + 1.5); }
  else if (mood === 'sold') { sfx(now.id === 'noor' ? 'clapone' : 'cheer'); p.linearRampToValueAtTime(1.1, t + .6); p.setValueAtTime(1.1, t + 5); p.linearRampToValueAtTime(1, t + 6); }
  else p.linearRampToValueAtTime(1, t + .3);
}
export const state = () => (now?.s ? { id: now.id, door: now.door, hz: now.f.frequency.value, v: now.g.gain.value, rate: now.s.playbackRate.value } : now ? { id: now.id, loading: true } : null);
