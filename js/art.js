// Every picture in the pages: grapes, buyers, animals, bottles, clocks, icons and happenings.
// Painted ones are files in art/, the rest are plain SVG strings.
import { fam, GRAPES } from './world.js';
import { clamp, stream } from './rules.js';
import { art, paintPortrait, paintArt as paintDrawn } from './figures.js';
import { pic, backPic, fillPics, fetchPack, picUrl } from './packs.js';
import { stageOf } from './sim.js';
import { paintTank, paintMicrobe } from './tank.js';
import { LABEL_SHAPE, SHAPES, label } from './labels.js';
// run after new HTML is on the page: draws the canvases and puts in the packed pictures
export const paintArt = (root = document) => { fillPics(root); paintDrawn(root); };
export { LABEL_BG, LABEL_FONT, LABEL_SHAPE, LABEL_ART, labelArt, fitName, isDark, inks } from './labels.js';

export const INK = '#4a2545';
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const svg = (vb, body, cls = '', label = '') => `<svg viewBox="${vb}" class="${cls}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${body}</svg>`;
export const mixHex = (a, b, t) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join('');
};
const c = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const e = (x, y, rx, ry, f, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${more}/>`;
const p = (d, f = 'none', more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const line = (d, w = 3, col = INK, more = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
const eyes = (x1, x2, y, r = 3.2) => c(x1, y, r, INK) + c(x2, y, r, INK) + c(x1 + r * 0.35, y - r * 0.4, r * 0.35, '#fff') + c(x2 + r * 0.35, y - r * 0.4, r * 0.35, '#fff');

// ---------- the still lifes ----------
// Grapes, animals and farm kit were painted once in the lab. Each is one small picture on its own.
const still = (name, cls, w, h, label = '') => `<img class="${cls}" src="art/still/${name}.webp" width="${w}" height="${h}" alt="${esc(label)}" decoding="async">`;
// a bunch of one grape: green, turn, ripe or sick. The early months look the same on every vine.
const EARLY = ['sleep', 'bud', 'shoot', 'flower'];
const basket = id => `grapes_${GRAPES[id]?.land || 'home'}`;
export const bunch = (id, look = 'ripe', label = '') => (EARLY.includes(look) || look === 'rest' ? still(`grape_${look}`, 'gg', 240, 304, label) : `<img class="gg" ${pic(basket(id), `${id}_${look}`, 240, 304)} alt="${esc(label)}" decoding="async">`);
export const bunchUrl = (id, look = 'ripe') => picUrl(basket(id), `${id}_${look}`);
// what you would see if you walked up to this block today
export const vineNow = b => { const k = stageOf(b); return b.picked ? 'rest' : k < 4 ? EARLY[k] : b.dm + b.pm + b.bo > 75 ? 'sick' : k === 4 ? 'green' : k === 5 ? 'turn' : 'ripe'; };

// ---------- buyers ----------
// Every person was painted once, in their own bar or kitchen, in four moods. The drawn face is only there if a file is missing.
const gone = new Set(), kept = new Map();
const MOODS = ['calm', 'happy', 'think', 'sour'];
// the four rooms of one buyer, unpacked and decoded before the door opens
export const fetchFolk = async id => { if (gone.has(id) || kept.has(id) || !await fetchPack(`${id}_w`)) return; kept.set(id, await Promise.all(MOODS.map(async m => { const i = new Image(); i.src = await picUrl(`${id}_w`, m); i.decode?.().catch(() => {}); return i; }))); };
export const lostFolk = pack => { const id = /^(\w+)_[fw]$/.exec(pack)?.[1]; if (!id || gone.has(id)) return false; gone.add(id); return true; };
export const portrait = (b, mood = 'calm') => (b.id && !gone.has(b.id) ? `<img class="portrait" ${pic(`${b.id}_f`, mood, 480, 576)} alt="${b.name}" decoding="async">` : drawnFace(b, mood));
// at: the painting to hang behind them, when they are met somewhere else than at home
export const room = (b, mood = 'calm', before = mood, at = b.id, id = gone.has(at) ? b.id : at) => (gone.has(id) ? `<div class="room old">${drawnFace(b, mood)}</div>` : `<div class="room" ${backPic(`${id}_w`, before)}><img ${pic(`${id}_w`, mood, 1200, 800)} alt="${b.name} at ${b.place || 'home'}" decoding="sync"${before === mood ? '' : ' class="turn"'}></div>`);
const drawnFace = (b, mood = 'calm') => art(`pic|${JSON.stringify(b.look)}|${mood}`, [20, 2, 160, 204], 2.6, 'portrait', b.name, (g, o) => paintPortrait(g, portraitLines(b, mood), b.look, { shut: o.shut, garland: !!b.place }));
function portraitLines(b, mood) {
  const k = b.look, o = O, sk = k.skin, sh = mixHex(sk, '#a0503a', 0.28), hr = k.hair;
  const back = {
    bob: p('M52,84 C44,30 156,30 148,84 L152,128 C132,136 68,136 48,128Z', hr, o),
    braids: p('M56,80 C50,34 150,34 144,80 L150,110 H50Z', hr, o) + [0, 1, 2, 3].map(i => c(50 - i, 112 + i * 15, 9, hr, o) + c(150 + i, 112 + i * 15, 9, hr, o)).join(''),
    updo: p('M76,50 C66,22 84,8 101,9 C122,10 134,26 123,50Z', hr, o) + p('M84,38 C84,22 104,18 110,28 C114,38 100,42 98,34', 'none', `stroke="${mixHex(hr, '#ffffff', 0.45)}" stroke-width="3.4"`) + p('M58,82 C54,34 146,34 142,82Z', hr, o), bun: p('M80,48 C70,26 88,16 101,17 C118,18 128,32 119,48Z', hr, o) + p('M88,38 C88,26 104,24 108,32 C110,40 100,42 98,36', 'none', `stroke="${mixHex(hr, '#ffffff', 0.45)}" stroke-width="3"`) + p('M58,84 C54,36 146,36 142,84Z', hr, o),
    sleek: p('M54,86 C46,30 154,30 146,86 L150,146 H50Z', hr, o), mullet: p('M58,80 C52,40 148,40 142,80 L156,140 C140,132 60,132 44,140Z', hr, o),
    curls: [[62, 62], [74, 44], [94, 36], [114, 38], [132, 50], [140, 68], [58, 80], [143, 86]].map(([x, y]) => c(x, y, 15, hr, o)).join(''),
    short: p('M58,84 C50,36 150,36 142,84Z', hr, o), slick: p('M58,80 C54,38 146,38 142,80Z', hr, o), beard: p('M58,82 C52,40 148,40 142,82Z', hr, o),
  }[k.style] || '';
  const top = p('M34,206 C36,160 74,150 100,150 C126,150 164,160 166,206Z', k.top, o);
  const neck = p('M86,128 h28 v22 c0,12 -28,12 -28,0Z', sh, o);
  const head = c(57, 94, 9, sk, o) + c(143, 94, 9, sk, o) + p('M58,84 C58,50 142,50 142,84 C142,120 124,140 100,140 C76,140 58,120 58,84Z', sk, o);
  const front = {
    bob: p('M57,82 C56,44 144,44 143,82 C130,72 122,62 116,58 C104,70 78,78 57,82Z', hr, o), braids: p('M58,80 C58,48 142,48 142,80 C126,64 74,64 58,80Z', hr, o),
    updo: p('M58,82 C56,46 144,46 142,82 C132,66 118,60 100,60 C82,60 68,66 58,82Z', hr, o), bun: p('M58,82 C56,46 144,46 142,82 C134,66 112,62 104,58 C92,66 70,68 58,82Z', hr, o),
    sleek: p('M56,92 C54,42 146,42 144,92 C138,70 122,58 100,58 C78,58 62,70 56,92Z', hr, o), mullet: p('M58,78 C58,42 142,42 142,78 C134,68 128,76 120,66 C112,76 104,64 96,74 C88,64 78,76 72,68 C66,74 62,72 58,78Z', hr, o),
    curls: [[72, 62], [90, 55], [108, 56], [126, 63]].map(([x, y]) => c(x, y, 12, hr, o)).join(''), short: p('M57,84 C56,42 144,42 143,84 C138,72 132,66 126,64 L84,64 C70,66 62,72 57,84Z', hr, o),
    slick: p('M58,76 C56,40 146,38 142,78 C130,60 96,56 58,76Z', hr, o) + line('M78,54 q26,-8 50,8', 2.5, mixHex(hr, '#ffffff', 0.4)), beard: '',
  }[k.style] || '';
  const blink = `class="blink"`;
  const m = {
    calm: [line('M74,78 q8,-5 15,-1 M111,77 q8,-4 15,1', 3.4, mixHex(hr, INK, 0.5)), line('M89,118 q11,7 22,0', 3.4)],
    happy: [line('M73,75 q8,-7 16,-3 M111,72 q8,-4 16,3', 3.4, mixHex(hr, INK, 0.5)), p('M85,113 q15,3 30,0 c-1,18 -29,18 -30,0Z', '#7a2445', `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`) + p('M92,122 q8,-4 16,0 q-3,6 -8,6 t-8,-6Z', '#ff7f93')],
    sour: [line('M74,74 l15,6 M126,74 l-15,6', 3.6, mixHex(hr, INK, 0.5)), line('M89,122 q5,-6 11,-2 t11,-2', 3.4)],
    think: [line('M73,72 q8,-6 16,-1 M111,80 l15,-1', 3.4, mixHex(hr, INK, 0.5)), line('M94,119 q8,-1 13,-4', 3.4)],
  }[mood];
  let face = `<g ${blink}>${eyes(82, 118, 92, 4.6)}</g>` + e(72, 107, 8, 5, '#ff6f8b', 'opacity=".42"') + e(128, 107, 8, 5, '#ff6f8b', 'opacity=".42"') + line('M99,98 q5,6 -1,8', 2.6, sh) + m[0];
  if (k.style === 'beard') face += p('M57,82 C56,128 78,153 100,153 C122,153 144,128 143,82 C141,100 133,114 121,113 C115,104 107,104 100,109 C93,104 85,104 79,113 C67,114 59,100 57,82Z', hr, o) + (mood === 'happy' ? p('M88,117 q12,3 24,0 c-1,12 -23,12 -24,0Z', '#7a2445', `stroke="${INK}" stroke-width="2.5"`) : line(mood === 'sour' ? 'M90,122 q10,-6 20,0' : 'M89,118 q11,6 22,0', 3)); else face += m[1];
  if (k.glasses) face += [82, 118].map(x => c(x, 93, 14.5, '#ffffff', `fill-opacity=".22" stroke="${INK}" stroke-width="3.2"`)).join('') + line('M96,91 q4,-3 8,0', 3.2);
  const x = {
    earrings: c(57, 112, 6, '#ffc93c', o) + c(143, 112, 6, '#ffc93c', o),
    cap: p('M54,68 C56,34 144,34 146,68 C120,60 80,60 54,68Z', '#2b4a63', o) + p('M50,68 C80,58 120,58 150,68 C140,78 60,78 50,68Z', '#1f3850', o) + c(100, 52, 6, '#ffc93c', o),
    flour: c(66, 98, 3, '#fff') + c(71, 104, 2, '#fff') + c(133, 84, 2.4, '#fff') + p('M74,156 l10,50 h32 l10,-50 c-8,6 -44,6 -52,0Z', '#ff7b5c', o),
    pearls: [70, 80, 90, 100, 110, 120, 130].map((q, i) => c(q, 154 + [0, 5, 8, 9, 8, 5, 0][i], 5, '#fff', `stroke="${INK}" stroke-width="2"`)).join(''),
    moustache: p('M100,111 c-6,-8 -20,-5 -26,5 c10,2 20,2 26,-1 c6,3 16,3 26,1 c-6,-10 -20,-13 -26,-5Z', '#a5622c', o),
    headscarf: p('M56,76 C56,40 144,40 144,76 C126,62 74,62 56,76Z', '#ffb338', o) + [70, 88, 106, 124].map(q => c(q, 60, 3.4, '#fff')).join('') + p('M140,64 l20,-8 l-4,18Z', '#ffb338', o),
    headset: line('M54,90 C50,34 150,34 146,90', 5) + `<rect x="46" y="84" width="14" height="22" rx="6" fill="#ff6f8b" ${O}/>` + line('M54,106 q4,18 26,16', 3.4) + c(82, 122, 4, INK),
    pin: p('M128,168 l6,-8 6,8 -6,8Z', '#ffc93c', o) + line('M100,152 v54', 2.4, '#5a6490'),
    phone: `<g transform="rotate(12 158 112)"><rect x="146" y="84" width="20" height="42" rx="5" fill="#23202b" ${O}/></g>` + p('M88,152 l12,14 12,-14 -6,54 h-12Z', '#d4405f', o),
    notebook: `<rect x="112" y="168" width="40" height="34" rx="4" fill="#7fb069" ${O}/>` + line('M120,178 h24 M120,186 h18', 2.4, '#fff'),
  }[k.extra] || '';
  return back + top + neck + head + front + face + x;
}

export const critter = (id, label = '') => still('pet_' + id, 'cr cr-' + id, 300, 300, label);
export const kitArt = id => still('kit_' + id, 'kit', 300, 282);

// ---------- icons (24 px grid) ----------
const I = {
  hand: p('M7,12 V6 a1.6,1.6 0 0 1 3.2,0 V4.4 a1.6,1.6 0 0 1 3.2,0 V6 a1.6,1.6 0 0 1 3.2,0 v7 c0,5 -2.6,7.6 -6.2,7.6 c-3,0 -4.6,-1.6 -6.6,-5.6 c-1.3,-2.6 1.4,-4 3.2,-1.4Z', 'currentColor'),
  coin: c(12, 12, 9, 'currentColor') + `<path d="M9.4,7.4 v9.2 M14.6,7.6 l-4.8,4.6 4.9,4.4" stroke="var(--hole,#fff)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  soil: p('M12,13 C6,13 4.4,8.6 4.6,4.4 C9.4,4.4 12,7 12,13 C12,8.6 15,6.4 19.4,6.4 C19.6,10.6 16.6,13 12,13Z', 'currentColor') + `<path d="M12,12 v5 M4,18.6 q8,-3.6 16,0" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
  star: p('M12,2.6 l2.8,6 6.6,.8 -4.9,4.4 1.3,6.4 -5.8,-3.3 -5.8,3.3 1.3,-6.4 -4.9,-4.4 6.6,-.8Z', 'currentColor'),
  heart: p('M12,20.4 C4,14.6 2.6,11 3.2,8 C4,4 9.4,3.2 12,7.4 C14.6,3.2 20,4 20.8,8 C21.4,11 20,14.6 12,20.4Z', 'currentColor'),
  leaf: p('M4.6,19.4 C3,9 9,3.6 20,4 C20.6,15 15,21 6.4,17.8Z', 'currentColor') + `<path d="M5,20 C8,14 11,11 15,8.6" stroke="var(--hole,#fff)" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  thin: c(9, 9, 3, 'currentColor') + c(15, 9, 3, 'currentColor') + c(12, 14, 3, 'currentColor') + `<path d="M4,20 l5,-4 M20,20 l-5,-4 M12,4 v3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  drop: p('M12,3 C16,8.6 18.6,11.6 18.6,15 a6.6,6.6 0 0 1 -13.2,0 C5.4,11.6 8,8.6 12,3Z', 'currentColor'),
  straw: `<path d="M4,18 L18,6 M6,20 L20,10 M4,13 L14,5 M12,20 L20,15" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
  cup: p('M5,8 h11 v6 a5.5,5.5 0 0 1 -11,0Z', 'currentColor') + `<path d="M16,9.6 h1.6 a2.6,2.6 0 0 1 0,5.2 h-2 M8,5.4 q1.4,-1.6 0,-3 M12,5.4 q1.4,-1.6 0,-3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  milk: p('M8,3 h8 v3 l2.4,4 v10 a1,1 0 0 1 -1,1 h-10.8 a1,1 0 0 1 -1,-1 v-10 l2.4,-4Z', 'currentColor') + c(12, 14.6, 2.6, 'var(--hole,#fff)'),
  copper: p('M4,5 h16 l-2.2,4 v7.4 q0,3.6 -5.8,3.6 q-5.8,0 -5.8,-3.6 V9Z', 'currentColor') + c(9.4, 12.4, 1.2, 'var(--hole,#fff)') + c(14, 14.6, 1.2, 'var(--hole,#fff)') + c(12, 10, .9, 'var(--hole,#fff)'),
  sulphur: p('M12,3 L21,19.6 H3Z', 'currentColor') + `<path d="M12,9 v5" stroke="var(--hole,#fff)" stroke-width="2.4" stroke-linecap="round"/>` + c(12, 17, 1.3, 'var(--hole,#fff)'),
  willow: `<path d="M12,3 C12,10 12,15 12,21 M12,7 q-6,1 -7,8 M12,7 q6,1 7,8 M12,11 q-4,1.4 -4,8 M12,11 q4,1.4 4,8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  basket: p('M4,10.4 h16 l-2,9 a1.6,1.6 0 0 1 -1.6,1.2 h-8.8 a1.6,1.6 0 0 1 -1.6,-1.2Z', 'currentColor') + `<path d="M6.6,10 C7,3 17,3 17.4,10" stroke="currentColor" stroke-width="2.2" fill="none"/>`,
  next: p('M6,4.6 L18.6,12 L6,19.4Z', 'currentColor'), skip: p('M4,5 L13,12 L4,19Z M12,5 L21,12 L12,19Z', 'currentColor'),
  hush: p('M9,17.5 a3,2.5 0 1 1 -1.6,-2.2 V6 l10,-2.2 v11.4 a3,2.5 0 1 1 -1.6,-2.2 V8 L9,9.4Z', 'currentColor') + `<path d="M4,3 L20.5,21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  sound: p('M4,9.6 h3.6 L13,5 v14 L7.6,14.4 H4Z', 'currentColor') + `<path d="M15.6,8.6 q3,3.4 0,6.8 M18,6.2 q5,5.8 0,11.6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  mute: p('M4,9.6 h3.6 L13,5 v14 L7.6,14.4 H4Z', 'currentColor') + `<path d="M16,9.4 l5,5 M21,9.4 l-5,5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  book: p('M3,5 C7,3.6 10,4 12,6 C14,4 17,3.6 21,5 V18.6 C17,17.4 14,17.8 12,19.6 C10,17.8 7,17.4 3,18.6Z', 'currentColor') + `<path d="M12,6.4 V19" stroke="var(--hole,#fff)" stroke-width="1.6"/>`,
  gear: c(12, 12, 4, 'none', 'stroke="currentColor" stroke-width="3"') + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M12,2.8 v3.4" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" transform="rotate(${a} 12 12)"/>`).join(''),
  close: `<path d="M6,6 L18,18 M18,6 L6,18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
  mould: [[7, 8, 3], [15, 7, 2.4], [11, 14, 3.4], [18, 14, 2.2], [6.4, 17, 2]].map(([x, y, r]) => c(x, y, r, 'currentColor')).join(''),
  bird: p('M3,13 C5,7 11,6 14,9 L20,8 L17,12 C17,18 8,20 3,13Z', 'currentColor') + c(14.4, 11, 1, 'var(--hole,#fff)'),
  flake: `<path d="M12,3 V21 M4.2,7.5 L19.8,16.5 M19.8,7.5 L4.2,16.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
  camera: '<path d="M4.4,7.4 h3 l1.6,-2.6 h6 l1.6,2.6 h3 a1.8,1.8 0 0 1 1.8,1.8 v8.4 a1.8,1.8 0 0 1 -1.8,1.8 h-15.2 a1.8,1.8 0 0 1 -1.8,-1.8 v-8.4 a1.8,1.8 0 0 1 1.8,-1.8Z" fill="currentColor"/><circle cx="12" cy="13" r="4.2" fill="var(--hole,#fff)"/><circle cx="12" cy="13" r="2" fill="currentColor"/>',
  save: '<path d="M6.4,2.8 h11.2 a1.8,1.8 0 0 1 1.8,1.8 v16 l-7.4,-4.8 l-7.4,4.8 v-16 a1.8,1.8 0 0 1 1.8,-1.8Z" fill="currentColor"/><path d="M8.6,9.4 l2.5,2.5 l4.5,-4.8" fill="none" stroke="var(--hole,#fff)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  sun: c(12, 12, 4.6, 'currentColor') + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M12,2.4 v2.8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" transform="rotate(${a} 12 12)"/>`).join(''),
  cloud: p('M7,18 a4.4,4.4 0 0 1 -.4,-8.8 a5.6,5.6 0 0 1 10.8,-.6 a4.8,4.8 0 0 1 .2,9.4Z', 'currentColor'),
  rain: p('M7,14.6 a4,4 0 0 1 -.4,-7.8 a5.2,5.2 0 0 1 10.4,-.8 a4.4,4.4 0 0 1 .4,8.6Z', 'currentColor') + `<path d="M8,17 l-1,3 M12.4,17 l-1,3 M16.8,17 l-1,3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  lock: p('M5.6,10.4 h12.8 v9 a1.4,1.4 0 0 1 -1.4,1.4 h-10 a1.4,1.4 0 0 1 -1.4,-1.4Z', 'currentColor') + `<path d="M8.4,10.4 v-2.8 a3.6,3.6 0 0 1 7.2,0 v2.8" stroke="currentColor" stroke-width="2.4" fill="none"/>`,
  turn: `<path d="M9.5,6 L3.8,12 L9.5,18 M14.5,6 L20.2,12 L14.5,18" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  nose: `<path d="M13,3.4 C12,9 6.4,12 6.4,15.6 c0,2.4 2,3.4 3.8,2.6 c.8,1.8 3.4,1.8 4.2,0 c1.6,.6 3,-.4 3,-2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.6,5 q1.6,1.6 0,3.2 t0,3.2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  ear: `<path d="M7,9.6 a5,5 0 0 1 10,0 c0,4 -4,4.4 -4,8 a2.6,2.6 0 0 1 -5,.8 M10,10 a2,2 0 0 1 4,0" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  note: p('M9,18 a2.8,2.8 0 1 1 -2,-2.6 V5 l12,-2.4 V15.6 a2.8,2.8 0 1 1 -2,-2.6 V7.4 L9,9Z', 'currentColor'),
  bottle: p('M10,2.6 h4 v5 c0,2 2.6,2.6 2.6,5.6 v7 a1.2,1.2 0 0 1 -1.2,1.2 h-6.8 a1.2,1.2 0 0 1 -1.2,-1.2 v-7 c0,-3 2.6,-3.6 2.6,-5.6Z', 'currentColor'),
  check: `<path d="M5,12.6 L10,17.6 L19.4,6.8" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  post: p('M3,6 h18 v12.4 h-18Z', 'currentColor') + `<path d="M4,7 l8,6.4 8,-6.4" stroke="var(--hole,#fff)" stroke-width="1.8" fill="none"/>`,
  pin: p('M12,21.6 C7,15.4 5,12.4 5,9.2 a7,7 0 0 1 14,0 C19,12.4 17,15.4 12,21.6Z', 'currentColor') + c(12, 9.2, 2.6, 'var(--hole,#fff)'),
  paw: c(12, 15.6, 4.6, 'currentColor') + c(5.6, 11, 2.2, 'currentColor') + c(9.6, 6.6, 2.3, 'currentColor') + c(14.4, 6.6, 2.3, 'currentColor') + c(18.4, 11, 2.2, 'currentColor'),
};
export const icon = (id, cls = '') => svg('0 0 24 24', I[id] || I.star, 'ic ' + cls);

// taste words get a small coloured blob with a hint of the thing itself
const FAMCOL = { orchard: '#8fc45a', citrus: '#ffd23f', greenberry: '#a7d46f', stone: '#ff9f5a', tropical: '#ffb52e', floral: '#f7a8d0', herbal: '#5faf6b', redberry: '#ef4a5f', darkberry: '#6a4a9c', spice: '#b5673c', honey: '#f0a92c', nutty: '#c49462', bread: '#dcae6a', earth: '#8b8f98', funk: '#8a7a3c' };
export const famColour = t => FAMCOL[fam(t)] || '#aaa';

// ---------- shop and tools ----------
export const KIT = {
  nets: () => p('M10,70 Q50,6 90,70Z', '#dff1f5', O) + line('M22,56 L70,34 M32,64 L82,52 M30,32 L54,70 M52,18 L74,70 M70,30 L40,70', 1.8, '#7fb6c4') + c(34, 58, 6, '#8fc45a') + c(56, 60, 7, '#8fc45a'),
  station: () => line('M50,86 V30', 5) + `<rect x="34" y="34" width="32" height="24" rx="5" fill="#fff" ${O}/>` + line('M40,42 h20 M40,50 h14', 3, '#3fa7d6') + line('M50,30 h24', 4) + c(76, 30, 6, '#ff6f8b', O) + c(26, 30, 6, '#ff6f8b', O) + line('M50,30 H26', 4),
  kestrel: () => line('M50,90 V44', 6, '#8a5a3c') + `<rect x="28" y="16" width="44" height="34" rx="5" fill="#c98a55" ${O}/>` + c(50, 33, 11, INK) + p('M22,18 L50,2 L78,18Z', '#d4405f', O),
  hotel: () => p('M16,40 L50,10 L84,40Z', '#d4405f', O) + `<rect x="22" y="38" width="56" height="46" rx="4" fill="#e3b87c" ${O}/>` + [[34, 50], [50, 50], [66, 50], [34, 64], [50, 64], [66, 64], [42, 76], [58, 76]].map(([x, y]) => c(x, y, 5, '#7a4a2c')).join('') + `<g transform="translate(66,44) scale(.35)"><fig id="ladybird"/></g>`,
  sheep: () => `<g transform="translate(52,44) scale(1.15)"><fig id="sheep"/></g>`,
  compost: () => p('M12,80 C20,44 40,30 52,32 C70,34 82,54 90,80Z', '#7a5233', O) + c(38, 60, 5, '#ff9f5a') + c(58, 52, 4, '#8fc45a') + c(66, 68, 5, '#6a4a9c') + c(48, 72, 4, '#ffd23f') + line('M40,22 q4,-6 0,-12 M56,22 q4,-6 0,-12', 3, '#b7a89a') + `<g transform="translate(74,72) scale(.4)"><fig id="worm"/></g>`,
  tank: () => `<rect x="22" y="22" width="56" height="60" rx="10" fill="#6cc5f0" ${O}/>` + p('M22,48 q14,-8 28,0 t28,0 V72 a10,10 0 0 1 -10,10 H32 a10,10 0 0 1 -10,-10Z', '#3f9fd8', O) + e(50, 24, 28, 7, '#a9e0fa', O) + c(40, 62, 2.6, INK) + c(58, 62, 2.6, INK) + line('M46,68 q3,3 6,0', 2.4),
  steel: () => `<rect x="26" y="14" width="48" height="64" rx="12" fill="#c9d6de" ${O}/>` + `<rect x="33" y="20" width="9" height="52" rx="4" fill="#eef4f7"/>` + line('M30,78 v10 M70,78 v10', 5) + c(58, 40, 8, '#fff', O) + line('M58,40 l3,-4', 2.4) + `<rect x="54" y="62" width="10" height="7" rx="2" fill="#ffc93c" ${O}/>`,
  barrel: () => p('M20,30 C16,42 16,60 20,72 H80 C84,60 84,42 80,30Z', '#c98a55', O) + line('M34,30 C31,42 31,60 34,72 M66,30 C69,42 69,60 66,72', 4, '#6b4a3a') + line('M20,44 H80 M20,58 H80', 1.8, '#9c6438') + c(50, 51, 5, INK),
  amphora: () => p('M40,12 h20 v10 c18,6 24,24 20,38 c-4,16 -14,26 -20,28 h-20 c-6,-2 -16,-12 -20,-28 c-4,-14 2,-32 20,-38Z', '#e08a5a', O) + p('M28,40 q22,10 44,0', 'none', 'stroke="#fff" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"') + e(50, 12, 13, 4, '#b5623a', O) + line('M34,26 q-14,2 -10,16 M66,26 q14,2 10,16', 5, '#b5623a'),
  room: () => `<rect x="18" y="38" width="64" height="44" fill="#d94a45" ${O}/>` + p('M10,40 L50,12 L90,40Z', '#5b3a5a', O) + `<rect x="42" y="54" width="16" height="28" rx="2" fill="#fff" ${O}/>` + `<rect x="24" y="50" width="12" height="12" fill="#ffe08a" ${O}/><rect x="64" y="50" width="12" height="12" fill="#ffe08a" ${O}/>`,
  apprentice: () => c(50, 40, 20, '#f3cdb4', O) + p('M30,38 C28,12 72,12 70,38 C60,26 40,26 30,38Z', '#d9622b', O) + c(27, 46, 6, '#d9622b', O) + c(73, 46, 6, '#d9622b', O) + eyes(43, 57, 41, 2.8) + line('M45,49 q5,5 10,0', 2.6) + p('M26,86 C28,66 72,66 74,86Z', '#3fa06a', O) + e(38, 47, 3, 2, '#ff6f8b', 'opacity=".5"') + e(62, 47, 3, 2, '#ff6f8b', 'opacity=".5"'),
};

// ---------- wine ----------
export function wineColour(p) {
  if (p.type === 'red' || p.red > 0.24) { const c = mixHex('#d43a55', '#5a1238', clamp((p.red - 0.2) / 0.8, 0, 1)); return p.long > 0.5 && p.red < 0.6 ? mixHex(c, '#a3362a', 0.85) : c; } // a pale grape in a big old cask goes the colour of bricks
  if (p.red > 0.035) return mixHex('#ffc7bd', '#ff6f7f', clamp(p.red * 5, 0, 1));
  return mixHex(mixHex(mixHex('#f2efae', '#f0cf62', clamp(p.amber * 2.2, 0, 1)), '#e8863a', clamp((p.amber - 0.38) * 2.2, 0, 1)), '#a9561a', clamp((p.amber - 0.72) * 2.6, 0, 1));
}
export const GLASS = { white: '#f3e58c', orange: '#eb9440', rose: '#ff9a98', red: '#8c1f45', petnat: '#f5dda0', sparkling: '#f6e6a4', sweet: '#eeb23c' };
// one painted glass for each shade a wine can have; the nearest is poured
const POUR = { w1: '#f0ea9e', w2: '#eecb5e', w3: '#eba048', w4: '#e47c35', a1: '#cd8126', a2: '#a9561a', t1: '#a4342b', r1: '#ffc0b4', r2: '#ff8580', d1: '#c23150', d2: '#8c1f45', d3: '#5e1339', f1: '#f5dda0', f2: '#ff9f98', f3: '#b42a4a' };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const nearShade = (colour, fizz) => { const q = rgb(colour); let best = 'w1', d = 1e9; for (const k in POUR) { if ((k[0] === 'f') !== !!fizz) continue; const e = rgb(POUR[k]).reduce((s, v, i) => s + (v - q[i]) ** 2, 0); if (e < d) { d = e; best = k; } } return best; };
export function glass(colour, { fizz = false, cls = '' } = {}) {
  return `<span class="glass ${cls}"><img src="${STILL}glass_${nearShade(colour, fizz)}.webp" width="260" height="364" alt="" decoding="async"></span>`;
}

// ---------- bottles: painted glass and wax, with the label printed on top ----------
const STILL = 'art/still/';
// how wide the label may be on each kind of bottle
const ROUND = { flute: ['flute', 28.6], white: ['white', 30.6], rose: ['rose', 30.6], orange: ['orange', 33], red: ['red', 33], petnat: ['petnat', 35.4], sparkling: ['sparkling', 35.4], sweet: ['sweet', 23.4] };
let nth = 0, tall = false; export const flutes = on => { tall = on; }; // in Alsace a white wine wears a flute
export function bottleArt({ type, label: L = { bg: 0, art: 0, font: 0, shape: 0 }, name, year, grape, cls = '' }) {
  const [file, half] = ROUND[type === 'white' && tall ? 'flute' : type] || ROUND.white, k = half / 41, id = 'lb' + (++nth % 1e5), waxed = type !== 'petnat' && type !== 'sparkling', sh = SHAPES[LABEL_SHAPE[L.shape]];
  return svg('30 0 140 304', `<image href="${STILL}bottle_${file}.webp" x="30" width="140" height="304"/>${waxed ? `<image href="${STILL}wax_${L.bg}.webp" x="77" y="10" width="46" height="100"/>` : ''}<g transform="translate(100,${type === 'sweet' ? 200 : 211}) scale(${k.toFixed(3)})"><path d="${sh}" transform="translate(.8,1.6)" fill="#1a0f14" opacity=".28"/>${label(L, { name, year, grape, esc, id })}<linearGradient id="${id}g"><stop offset="0" stop-color="#1c0f1c" stop-opacity=".46"/><stop offset=".13" stop-color="#1c0f1c" stop-opacity=".12"/><stop offset=".24" stop-color="#fff" stop-opacity=".22"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#1c0f1c" stop-opacity=".02"/><stop offset=".88" stop-color="#1c0f1c" stop-opacity=".26"/><stop offset="1" stop-color="#1c0f1c" stop-opacity=".56"/></linearGradient><path d="${sh}" fill="url(#${id}g)"/></g>`, 'bottle ' + cls, name ? `Bottle of ${name}` : '');
}

// ---------- the 1 to 12 taste clock ----------
export function clock(label, v, { ghost = null, col = 'var(--plum)', small = '' } = {}) {
  const wedge = (n, r) => { const a = clamp(n, 0, 11.99) / 12 * Math.PI * 2, x = 50 + Math.sin(a) * r, y = 50 - Math.cos(a) * r; return `M50,50 V${50 - r} A${r},${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(1)},${y.toFixed(1)}Z`; };
  const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M50,7 v6" transform="rotate(${i * 30} 50 50)"/>`).join('');
  const g = ghost === null ? '' : (() => { const a = ghost / 12 * Math.PI * 2; return `<path d="M50,50 L${(50 + Math.sin(a) * 41).toFixed(1)},${(50 - Math.cos(a) * 41).toFixed(1)}" stroke="var(--ink)" stroke-width="4" stroke-dasharray="1 7" stroke-linecap="round"/>`; })();
  return `<div class="clock"><svg viewBox="0 0 100 100" role="img" aria-label="${label} ${Math.round(v)} of 12"><circle cx="50" cy="50" r="46" fill="var(--paper)" stroke="var(--ink)" stroke-width="4"/><path class="wedge" d="${wedge(v, 38)}" fill="${col}"/><g stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round" opacity=".55">${ticks}</g>${g}</svg><b>${Math.round(v)}</b><span>${label}${small}</span></div>`;
}

// ---------- the tank, its people, and event pictures ----------
export const tankArt = (lot, party, vessel) => { const col = lot.p ? wineColour(lot.p) : ['orange', 'skins'].includes(lot.style) ? '#eda24a' : ['classic', 'light', 'botte'].includes(lot.style) ? '#9c2f5a' : lot.style === 'rose' ? '#ffa3a0' : '#e6dc7a'; return art(`tank|${lot.id}|${lot.f.stage}|${JSON.stringify(party)}|${Math.round(lot.f.yeast)}|${vessel}|${col}`, [10, 0, 260, 250], 2.6, 'tank', 'The tank', (g, o) => paintTank(g, { party, vessel, col, yeast: lot.f.yeast, seed: `${lot.id}${lot.f.stage}` }, o.t), { moving: true }); };
export const microbe = k => art(`mic|${k}`, [-26, -34, 52, 62], 2.4, 'mic', '', g => paintMicrobe(g, k, {}));
// Every happening was painted on every farm, so the deer stand in your rows and not in somebody else's.
export const eventArt = (s, id) => `<img class="evart" src="art/event/${s.siteId}_${id}.webp" width="960" height="450" alt="">`;
export const pressArt = g => `<img class="evart" src="art/event/press_${g}.webp" width="960" height="450" alt="">`;
export { c, e as ell, p as path, line, eyes, O };
