// Pouring a glass by hand. Hold to tip the bottle, let go in time: a wine smells best when it is poured to the widest part of the glass.
import { nearShade, mixHex } from './art.js';
import { pourSound, sfx } from './audio.js';
import { clamp } from './rules.js';

// the painted glass is 480 by 672. Its bowl runs from FOOT up to TOP, and is this wide on the way
const TOP = 79, FOOT = 381, H = FOOT - TOP, MID = 240, WIDE = [[0, 4], [0.03, 55], [0.18, 111], [0.41, 125], [0.68, 119], [1, 98]];
const half = k => { let i = 1; while (i < WIDE.length - 1 && WIDE[i][0] < k) i++; const [a, x] = WIDE[i - 1], [b, y] = WIDE[i], t = clamp((k - a) / (b - a), 0, 1); return x + (y - x) * t * (2 - t) * (i < 3 ? 1 : 0) + (i < 3 ? 0 : (y - x) * t); };
const inside = (() => { const L = [], Q = []; for (let i = 0; i <= 40; i++) { const k = i / 40, y = FOOT - H * k, w = half(k) + 2; L.push([MID - w, y]); Q.unshift([MID + w, y]); } return [...L, ...Q].map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('') + 'Z'; })();
export const BEST = 0.41;
export function glassSvg(colour, fizz, showMark, bottle = '') {
  const y = FOOT - H * BEST, w = half(BEST), light = mixHex(colour, '#ffffff', 0.45), k = nearShade(colour, fizz);
  return `<svg class="pourglass" viewBox="60 -190 620 850" role="img" aria-label="A wine glass"><defs><clipPath id="pg-c"><path d="M0,900 h480 v0 H0Z"/></clipPath><pattern id="pg-p" width="46" height="34" patternUnits="userSpaceOnUse"><rect width="46" height="34" fill="#fff6e4"/><g fill="none" stroke="#dcc79a" stroke-width="1.6"><circle cx="8" cy="9" r="4.2"/><circle cx="21" cy="5" r="2.4"/><circle cx="33" cy="12" r="5.2"/><circle cx="17" cy="20" r="3.2"/><circle cx="41" cy="26" r="3.6"/><circle cx="28" cy="28" r="2.2"/><circle cx="6" cy="29" r="2.8"/></g></pattern><clipPath id="pg-b"><path d="${inside}"/></clipPath></defs>
  <image href="art/still/pour_empty.webp" width="480" height="672"/><path id="pg-s" d="" stroke="${mixHex(colour, '#ffffff', 0.12)}" stroke-width="7" stroke-linecap="round" fill="none"/>
  <g clip-path="url(#pg-c)"><image href="art/still/pour_${k}.webp" width="480" height="672"/></g><ellipse id="pg-e" cx="${MID}" cy="${FOOT}" rx="0" ry="0" fill="${light}" opacity=".62"/>
  ${fizz ? `<g clip-path="url(#pg-b)"><path id="pg-m" d="" fill="url(#pg-p)" opacity=".93"/><path id="pg-n" d="" fill="none" stroke="#fffdf6" stroke-width="7" stroke-linecap="round"/></g>` : ''}
  ${showMark ? `<g fill="none" stroke="#d8405f" stroke-linecap="round"><path d="M${MID - w - 34},${y} h20 M${MID + w + 14},${y} h20" stroke-width="8"/><path d="M${MID - w + 6},${y} H${MID + w - 6}" stroke-width="3" stroke-dasharray="2 13"/></g>` : ''}<g id="pg-t" transform="translate(292,-14) rotate(-66)">${bottle.replace('<svg ', '<svg x="-116" y="-14" width="231" height="502" ')}</g></svg>`;
}
// runs one pour inside a Table. Hands back { level, mark: 'perfect' | 'good' | 'mean' | 'bath' | 'spilt' }
export function pour(t, { fizz, done }) {
  let hold = false, flow = 0, level = 0, foam = 0, began = false, idle = 0, over = false, snd = null; const $ = q => t.$(q), B = $('#pg-t'), S = $('#pg-s'), W = $('#pg-c path'), E = $('#pg-e'), F = $('#pg-m'), N = $('#pg-n');
  const press = v => { if (over) return; if (v && !hold) { began = true; snd ??= pourSound(); } hold = v; $('[data-k=pour]')?.classList.toggle('down', v); };
  const pad = $('.pourbox'); pad.addEventListener('pointerdown', e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { /* fine */ } press(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(k, () => press(false)); pad.addEventListener('contextmenu', e => e.preventDefault());
  let held = false; t.keys.Space = t.keys.Enter = down => { if (over && !held) return false; held = down; press(down); }; t.on.pour = () => {};
  t.loop((dt, at) => {
    flow = clamp(flow + (hold ? dt / 0.5 : -dt / 0.17), 0, 1); const rate = flow * flow * 0.34; level += rate * dt; foam = fizz ? clamp(foam + rate * dt * 2 - dt * (0.05 + foam * 0.6), 0, 1) : 0;
    const k = Math.min(1, level), y = FOOT - H * k, w = half(k) - 3, dip = Math.max(2, w * 0.13), wob = Math.sin(at * 11) * flow * 2; snd?.set(flow, level);
    W.setAttribute('d', k > 0.004 ? `M0,900 H480 V${y} H${MID + w + 6} Q${MID + w * 0.6},${y + dip} ${MID},${y + dip + wob} Q${MID - w * 0.6},${y + dip} ${MID - w - 6},${y} H0Z` : 'M0,900 h480 v0 H0Z'); E.setAttribute('cy', y); E.setAttribute('rx', k > 0.004 ? Math.max(0, w) : 0); E.setAttribute('ry', dip);
    if (F) { const h = foam * H, top = FOOT - H * Math.min(1, level + foam), wt = half(Math.min(1, level + foam)), b = `M${MID - w - 9},${y + dip * 0.6} L${MID - wt - 9},${top} Q${MID - wt * 0.4},${top - dip * 0.7 - 4 * Math.sin(at * 7)} ${MID},${top - dip * 0.5} T${MID + wt + 9},${top} L${MID + w + 9},${y + dip * 0.6} Q${MID},${y + dip * 1.7} ${MID - w - 9},${y + dip * 0.6}Z`; F.setAttribute('d', h > 1.5 ? b : ''); N.setAttribute('d', h > 8 ? `M${MID - wt + 4},${top + 5} Q${MID - wt * 0.4},${top - dip * 0.7 + 3} ${MID},${top - dip * 0.5 + 4} T${MID + wt - 4},${top + 5}` : ''); }
    B.setAttribute('transform', `translate(${292 + flow * 4},${-14 + flow * 8}) rotate(${(-66 - flow * 46).toFixed(1)})`); S.setAttribute('d', flow > 0.16 ? `M${294 + flow * 3},${-4 + flow * 8} C${280 - flow * 10},${10} ${250},${50} ${246 + Math.sin(at * 14) * 2},${y + 2}` : ''); S.setAttribute('stroke-width', 3 + flow * 10);
    if (level + foam >= 1.02) { over = true; hold = false; snd?.stop(); sfx('splash'); S.setAttribute('d', ''); done({ level, mark: 'spilt' }); return true; }
    idle = began && !hold && flow === 0 ? idle + dt : 0;
    // fizzy wine is allowed a second go once the foam has settled, so wait a moment longer
    if (idle > (fizz ? (level < BEST - 0.09 ? 2.2 : 0.7) : level < 0.14 ? 1.6 : 0.5)) { over = true; snd?.stop(); const d = level - BEST; done({ level, mark: Math.abs(d) <= 0.045 ? 'perfect' : Math.abs(d) <= 0.13 ? 'good' : d < 0 ? 'mean' : 'bath' }); return true; }
  });
}
export const POURED = { perfect: 'Poured to the widest part. The smell has a room of its own now.', good: 'A decent pour.', mean: 'A bit mean, that glass.', bath: 'That is not a glass, that is a bath. The smell has nowhere to go.', spilt: 'All over the table. The dog is delighted.' };
