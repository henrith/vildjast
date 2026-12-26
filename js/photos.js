// The real bottles, photographed. The pictures are Systembolaget's own and are shown straight from their site: we link to them, we never copy them.
// If one does not come (no net, or a page that lets nothing in from outside), a painted bottle stands in for it.
import { X, esc, render } from './app.js';
import { bottleArt, svg } from './art.js';
import { WINES, urlOf } from './wines.js';

const HOST = 'https://product-cdn.systembolaget.se/productimages/';
// article number: the number of its picture
export const PIC = {
  3769001: 24702692, 3105001: 58719905, 9130001: 64195541, 9250201: 56578269, 9113701: 54165904, 9390801: 65845425, 3027201: 64599224, 3470802: 63279447,
  3229002: 58720536, 3138902: 54963902, 3413502: 54168180, 3528001: 63899956, 3411201: 65828371, 3157401: 44641043, 9044501: 68974773, 533801: 408939,
  556501: 979026, 7992501: 781395, 9292301: 48494532, 2225701: 38233, 721801: 216549, 513501: 7116, 420001: 240940, 289901: 2191,
  524401: 189567, 7928001: 24504505, 240801: 42953831, 2014701: 52572327, 7110501: 42609723, 7412501: 650047, 9270801: 62239815, 9203701: 68154168,
  9601801: 1192094, 9318401: 63291578, 790401: 812448, 9310801: 61402124, 205601: 55045800, 9364101: 64606320, 2230001: 272080, 275401: 7555517,
  9220101: 62855955, 60161001: 63914643, 9270601: 31835226, 787301: 543767, 9202401: 68044216, 747001: 13430272, 204101: 53213443, 7021701: 20465324,
  60147501: 63914662, 1228401: 16465, 5520601: 24678949, 773701: 674379, 9310002: 60857918, 9348401: 65996077, 7861401: 1125629, 7152901: 24447501,
  7656001: 13694850, 1234301: 272067, 536404: 631769,
};
const lost = new Set(); let shut = false, came = false;
export const hasPhoto = w => !shut && !!PIC[w.nr] && !lost.has(w.nr);
export const picOf = (w, size = 200) => `${HOST}${PIC[w.nr]}/${PIC[w.nr]}_${size}.webp`;
export const painted = (w, cls = '') => bottleArt({ type: w.type, label: { bg: w.nr % 5, art: w.nr % 7, font: w.nr % 3, shape: w.nr % 4 }, name: w.name.split(/[ ,]/).slice(0, 2).join(' '), year: w.year, cls });
// Same frame as the painted ones, so it fits wherever a bottle fits. The big size is for a bottle you look at, the small one for lists.
export const real = (w, cls = '', size = 200) => (hasPhoto(w) ? svg('30 0 140 304', `<ellipse cx="100" cy="296" rx="40" ry="5" fill="#1a0f14" opacity=".2"/><image href="${picOf(w, size)}" data-nr="${w.nr}" x="30" y="8" width="140" height="289" preserveAspectRatio="xMidYMax meet"/>`, `bottle ${cls}`) : painted(w, cls));

// fetch them while the bag is still on, so that they are there when it comes off
export const fetchReal = list => list.filter(hasPhoto).forEach(w => { const i = new Image(); i.onload = () => { came = true; }; i.onerror = () => miss(w.nr); i.src = picOf(w); });
function miss(nr) {
  lost.add(+nr); if (!came && lost.size > 1) shut = true;
  const w = WINES.find(x => x.nr === +nr); if (!w) return;
  // same frame, other contents: the bottle in somebody's hand keeps its place
  document.querySelectorAll(shut ? 'image[data-nr]' : `image[data-nr="${nr}"]`).forEach(el => { const v = WINES.find(x => x.nr === +el.dataset.nr), box = document.createElement('div'); box.innerHTML = painted(v); el.closest('svg').replaceChildren(...box.firstElementChild.childNodes); });
  if (X.s) render();
}
document.addEventListener('error', e => { const nr = e.target.dataset?.nr; if (nr && e.target.localName === 'image') miss(nr); }, true);
document.addEventListener('load', e => { if (e.target.localName === 'image' && e.target.dataset.nr) came = true; }, true);

const out = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
export const look = w => (hasPhoto(w) ? `${out(urlOf(w), 'Look it up at Systembolaget')}.` : `The label up there is one we painted. ${out(urlOf(w), 'See the real one at Systembolaget')}.`);
export const CREDIT = 'Photo from Systembolaget, who sell the wine and have nothing to do with the game.';
// a bottle in a paper bag, or the moment it comes off
export const bagged = (w, n, off, glass) => `<div class="tb${off ? ' off' : ''}">${off ? `<span class="bare" role="img" aria-label="${hasPhoto(w) ? `The real bottle: ${esc(w.name)} from ${esc(w.maker)}` : 'A painted bottle'}">${real(w)}</span>` : ''}<span class="sack"${off ? ' aria-hidden="true"' : ''}><img src="art/still/bag.webp" width="420" height="912" alt="${off ? '' : `Bottle number ${n}, in a paper bag`}"><b aria-hidden="true">${n}</b></span>${glass}</div>`;
