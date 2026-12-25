// Birgitta's postcards: a small one to hold, and the back of it when you point at it. What it says is worked out in proof.js.
import { X, icon, esc, kr } from './app.js';
import * as Flow from './flow.js';
import { BUYERS } from './buyers.js';
import { bottleArt, wineColour, portrait, critter } from './art.js';
import { teach } from './info.js';

const W = Flow.WISHES;
// the view behind it: a painting from the farm, or from the village if the farm is abroad
const VIEW = { first: 'lantern', natural: 'deer', fizz: 'tent', amber: 'horn', trio: 'tractor', twin: 'school', sting: 'frost', gold: 'aurora', clean: 'bees', zoo: 'bird', friend: 'lantern', hands: 'tent', price: 'journalist', tongue: 'pole', ears: 'pole', ninety: 'aurora' };
const HOME = ['kulla', 'osterlen', 'slatten', 'gotland', 'sormland'], view = (s, k) => (HOME.includes(s.siteId) ? `art/event/${s.siteId}_${VIEW[k]}.webp` : `art/road/hello_${s.siteId}.webp`);
// the picture side: the wine, the person or the animal it is about
function front(k) {
  const s = X.s, c = Flow.cardOf(s, k), w = c.w && s.cuvees.find(x => x.id === c.w);
  const pic = w ? bottleArt({ type: w.type, colour: wineColour(w.p), label: w.label, name: w.name, year: w.year, grape: w.grapes[0][0] }) : c.b && BUYERS[c.b] ? portrait(BUYERS[c.b], 'happy') : c.k ? critter(c.k) : '';
  return `<span class="pfront" style="background-image:url(${view(s, k)})" aria-hidden="true">${pic}</span>`;
}
const label = k => `${W[k].t}. A postcard from Birgitta. Read what you did`;
// n keeps ids apart when the same card is in two places on a page
export const cardStrips = (keys, n = '') => (keys || []).filter(k => W[k]).map(k => `<button type="button" class="wish" id="pc-${k}${n}" data-card="${k}" aria-label="${esc(label(k))}">${front(k)}<span><b>${W[k].t}.</b> A postcard from Birgitta, with ${kr(W[k].money)} in it.<u>Read what you did</u></span></button>`).join('');
export const cardRow = (keys, n = 'r') => `<div class="fridge">${keys.map(k => `<button type="button" id="pc-${k}${n}" data-card="${k}" aria-label="${esc(label(k))}">${front(k)}</button>`).join('')}</div>`;

// a card you have read hangs on the fridge the next time you come by, and stays where it is while you stand there
let read = null; const turnedOver = (s, k) => { if (read?.s !== s) read = { s, keys: [] }; read.keys.push(k); };
X.turned = () => { if (read && read.s === X.s) Flow.handed(X.s, read.keys); read = null; };

teach('card', k => {
  const s = X.s, c = W[k] && s?.wishes?.[k] && Flow.cardOf(s, k); if (!c) return null;
  turnedOver(s, k);
  return { label: W[k].t, html: `<div class="pback"><div class="pside">${front(k)}<div><h3>${W[k].t}</h3><p>${W[k].d}</p></div><i class="pmark" aria-hidden="true"><b>${s.wishes[k]}</b></i></div><p class="phand">${esc(c.msg)}<em>Birgitta</em></p>${c.did?.length || c.why.length ? `<h4>What you did so well</h4><ul>${(c.did || []).map(d => `<li class="won"><em>+${d.n}</em><div><b>${esc(d.t)}</b> <small>${esc(d.or)}</small></div></li>`).join('')}${c.why.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p class="ppay">${icon('coin')}<b>${kr(W[k].money)}</b>${icon('star')}<b>+${W[k].rep} reputation</b></p></div>` };
});
