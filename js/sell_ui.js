// Doors to knock on, the winter fair, the shelf panel and the open farm. The talk itself is in talk_ui.js.
import { X, A, V, M, btn, attr, open, say, hearts, icon, esc, kr, info } from './app.js';
import { about } from './help_ui.js';
import { R } from './rules.js';
import { tag, SITES } from './world.js';
import { landOf } from './sim.js';
import * as Mk from './market.js';
import * as Flow from './flow.js';
import { TYPES } from './wines.js';
import { portrait, kitArt } from './art.js';
import { sfx } from './audio.js';
import { mini, stock } from './talk_ui.js';
import { cardStrips } from './post_ui.js';
import { stockList, bottles } from './shelf_ui.js';
export { mini };

const B = Mk.BUYERS;
// one line of history is enough; the rest of the card is about today
const about1 = id => { const b = B[id], x = Mk.rel(X.s, id); return x.known.length ? `<ul class="known">${x.known.map(k => `<li>${b.wants[k].learn}</li>`).join('')}</ul>` : `<p class="fine">${id === 'conny' ? 'Buys a lot, pays little, talks fast.' : 'You do not know what they like yet. Ask, or listen.'}</p>`; };
V.sell = () => {
  const s = X.s; Mk.latecomers(s); const st = stock(), all = s.cuvees.reduce((a, w) => a + w.bottles, 0), land = landOf(s), home = land === 'se', near = SITES.find(x => x.id === s.siteId), ids = Mk.reach(s), here = id => s.buyers[id]?.seenYear !== s.year, usual = st.length ? ids.filter(id => here(id) && Mk.canOrder(s, id) && Mk.bestOrder(s, id).length) : [];
  const guests = ids.filter(id => Mk.isGuest(s, id)), inb = ids.filter(id => s.inbound?.includes(id) && !usual.includes(id)), out = ids.filter(id => !guests.includes(id) && !s.inbound?.includes(id) && id !== 'conny' && !usual.includes(id)), open_ = out.filter(id => Mk.unlocked(s, id)), shut = out.filter(id => !Mk.unlocked(s, id)).sort((a, b) => Mk.needOf(s, a) - Mk.needOf(s, b));
  const card = (id, into) => {
    const b = B[id], x = Mk.rel(s, id), seen = x.seenYear === s.year, fair = guests.includes(id), free = fair && s.fair === s.year;
    return `<li class="buyer ${seen ? 'seen' : ''}"><div class="face">${portrait(b, seen ? 'calm' : 'happy')}</div><div><h3>${b.name}</h3><p>${b.place}, ${b.kind.toLowerCase()}, ${b.town.replace(/^A /, 'a ')}</p>${id === 'conny' ? '' : hearts(x.hearts)}${about1(id)}${x.last ? `<p class="fine">Last time: ${x.last.qty} of ${esc(x.last.name)} at ${x.last.price} kr.</p>` : ''}
    ${seen ? `<p class="fine">You have talked this winter.</p>` : btn(into || fair ? 'Pour them a glass' : 'Pay a visit', 'visit', id, { sub: `${into ? 'Free, they came to you' : free ? 'Free, you are here already' : '1 selling day'}, wants up to ${x.left} bottles`, off: !st.length ? 'You have nothing to pour' : !stock(id).length ? 'What you have left is promised to somebody else' : !into && !free && s.saleDays < 1 ? 'No selling days left' : '' })}</div></li>`;
  };
  // friends of the house: they ring, you say yes, and nobody has to swirl anything
  const line = id => { const b = B[id], o = Mk.bestOrder(s, id)[0]; return `<li class="usual"><div class="face">${portrait(b, 'happy')}</div><div><b>${b.name}</b><p>${o.qty} ${esc(o.w.name)} at ${o.price} kr, ${kr(o.price * o.qty)} in all</p></div>${btn('Send it', 'usual', `${id}:${o.w.id}`, { id: `us-${id}` })}${btn('Visit instead', 'visit', id, { cls: 'soft', id: `uv-${id}`, off: s.saleDays < 1 && !s.inbound?.includes(id) && !(guests.includes(id) && s.fair === s.year) ? 'No days left' : '' })}</li>`; };
  const day = near.day || 'Open farm Saturday', need = home && !s.kit.room;
  return `<div class="hd2"><h1>Sell your wine</h1><p>${st.length ? `${bottles(all)} in the cellar and ${s.saleDays} selling ${s.saleDays === 1 ? 'day' : 'days'} left this winter.` : all ? `${bottles(all)} left, and nobody buys fewer than six of a wine. Bottle something new first.` : 'Nothing on the shelf yet. Bottle something first.'} ${home ? 'Locally grown wine is in fashion, so people will listen. They will also taste.' : 'Everybody here grew up with wine on the table, so they will not be impressed. They will be curious.'}</p>${about(['price', 'rep', 'tax'])}</div>
  ${s.post?.length ? `<div class="mail">${cardStrips(s.post, 's')}</div>` : ''}${stockList()}
  <div class="ways top"><div class="card day"><div class="sb${near.dayLine ? ' yard' : ''}">${near.dayLine ? '' : kitArt('room')}</div><div><h3>${day}${info('farm')}</h3><p>${near.dayLine || `Eight guests, six bottles, and a riddle from each of them. Visitors pay for the tasting and may buy up to ${R.farm.litresEach} litres to take home.`} ${near.dayLine ? 'Eight guests, six bottles, and a riddle from each of them.' : ''}</p>${need ? btn('See the shop', 'go', 'shop', { sub: 'You need a tasting room and a permit' }) : btn('Open the gate', 'gate', undefined, { sub: '1 selling day, once a winter', off: !st.length ? 'You have nothing to pour' : s.openDone || s.farmDone > 0 ? 'Done this winter' : s.saleDays < 1 ? 'No selling days left' : '' })}</div></div></div>
  ${usual.length ? `<h2>The usual, please</h2><ul class="usuals">${usual.map(line).join('')}</ul>` : ''}
  ${inb.length ? `<h2>They came to you</h2><ul class="buyers">${inb.map(id => card(id, true)).join('')}</ul>` : ''}${open_.length ? `<h2>Doors to knock on</h2><ul class="buyers">${open_.map(id => card(id)).join('')}</ul>` : ''}
  ${guests.length ? fairHall(s, guests.filter(id => !usual.includes(id)), card) : ''}
  ${shut.length ? `<ul class="shuts">${shut.sort((a, b) => Mk.needOf(s, a) - Mk.needOf(s, b)).slice(0, X.U.doors || shut.length < 6 ? 99 : 4).map(id => `<li>${icon('lock')}<span><b>Someone in ${B[id].town.replace(/^A /, 'a ')}</b> has not heard of you yet. Reputation ${Mk.needOf(s, id)} opens this door.</span></li>`).join('')}</ul>${shut.length > 5 ? `<button type="button" class="lnk" ${attr('doors')} aria-expanded="${!!X.U.doors}">${X.U.doors ? 'Show fewer doors' : `And ${shut.length - 4} more doors, further off`}</button>` : ''}` : ''}
  ${s.road ? '' : `<h2>In bulk</h2><div class="ways"><div class="card"><div class="sb">${kitArt('shelf')}</div><h3>${home ? 'Systembolaget\'s local range' : 'A pallet for Systembolaget'}${info('monopoly')}</h3><p>${home ? 'Shops near you can stock your wine.' : 'An importer puts your wine on a lorry north, to the Swedish shops.'} A panel tastes it, and you fill in the shelf label. Big order, no haggling, less per bottle.</p>${btn('Send a sample', 'panel', undefined, { sub: '1 selling day, once a winter', off: s.panelDone ? 'Done this winter' : !st.length ? 'You have nothing to send' : s.saleDays < 1 ? 'No selling days left' : '' })}</div></div>`}`;
};
// people from other countries, all in one hall: a day gets you in, and then every table is open
function fairHall(s, ids, card) {
  const known = ids.filter(id => Mk.unlocked(s, id)), more = ids.length - known.length, need = Math.min(...ids.filter(id => !Mk.unlocked(s, id)).map(id => Mk.needOf(s, id))), inside = s.fair === s.year; if (!ids.length) return '';
  return `<h2>The winter fair</h2><p class="fairline">Growers and buyers who travel all winter, in ${Mk.HALL[landOf(s)]}. ${known.length ? (inside ? 'You are inside, so every table is free to visit.' : `One selling day gets you in${known.length > 1 ? ', and then you can visit every table' : ''}.`) : ''}</p>${known.length ? `<ul class="buyers">${known.map(id => card(id)).join('')}</ul>` : ''}${more ? `<ul class="shuts"><li>${icon('lock')}<span><b>${more === 1 ? 'One table' : 'Some tables'}</b> ${more === 1 ? 'is' : 'are'} for growers people have heard of. ${known.length ? 'The next one' : 'The first one'} opens at reputation ${need}.</span></li></ul>` : ''}`;
}
A.usual = v => { const [id, wid] = v.split(':'), s = X.s, w = s.cuvees.find(x => String(x.id) === wid), o = Mk.order(s, id, w), won = s.road ? [] : Flow.checkWishes(s); sfx('coin'); say(`${B[id].name.split(' ')[0]} takes ${o.qty} ${w.name}. ${kr(o.price * o.qty)}.${won.length ? ' And there is a postcard from Birgitta.' : ''}`); };

// ---------- Systembolaget ----------
A.doors = () => { X.U.doors = !X.U.doors; };
A.panel = () => open('panel', { step: 0, right: 0 });
M.panel = m => {
  const s = X.s;
  if (m.step === 0) return { title: 'Which wine do you send in?', body: `<ul class="winepick">${stock('panel').map(w => { const no = Mk.panelOk(w); return `<li><button type="button" id="pn-${w.id}" ${attr('sample', w.id)} ${no ? 'aria-disabled="true"' : ''}>${mini(w)}<span><b>${esc(w.name)} ${w.year}</b><span>${TYPES[w.type]}, ${w.score} points, ${w.bottles} bottles</span>${no ? `<small>${no}</small>` : ''}</span></button></li>`; }).join('')}</ul>` };
  const w = s.cuvees.find(x => x.id === m.id), q = m.quiz[m.step - 1];
  if (m.sold) return { title: `${m.right} of 3 on the label`, x: false, art: '', body: `<p class="sold">They take ${m.sold.qty} bottles at ${m.sold.price} kr. ${kr(m.sold.qty * m.sold.price)} on the way.</p><p>${m.right === 3 ? 'The label is so clear that a man in a hurry picks the right bottle on his first try.' : 'A few customers will be surprised when they get home. Most of them pleasantly.'}</p>${cardStrips(m.won)}<div class="row">${btn('Good', 'close', undefined, { cls: 'big' })}</div>` };
  return { title: q.q, x: false, body: `<div class="two pn">${mini(w)}<div><p>${esc(w.name)} ${w.year}. Body ${Math.round(w.clocks[1])}, acidity ${Math.round(w.clocks[2])}, grip ${Math.round(w.clocks[3])}, sweetness ${Math.round(w.clocks[0])}. Tastes of ${w.tags.slice(0, 4).map(tag).join(', ')}.</p>${m.ans ? `<p class="${m.ans === q.right ? 'new' : 'warn'}">${m.ans === q.right ? 'Right.' : `It should say “${esc(q.right)}”.`}</p><p class="fact">${esc(q.why)}</p>${btn(m.step < 3 ? 'Next question' : 'Hear the verdict', 'pnext', undefined, { cls: 'big' })}` : `<div class="col">${q.opts.map((o, i) => btn(esc(o[0].toUpperCase() + o.slice(1)), 'pans', i)).join('')}</div>`}</div></div>` };
};
Object.assign(A, {
  sample: v => { const m = X.U.modal, w = X.s.cuvees.find(x => x.id === v); m.id = v; m.quiz = Mk.panelQuiz(X.s, w); m.step = 1; sfx('page'); },
  pans: i => { const m = X.U.modal, q = m.quiz[m.step - 1]; m.ans = q.opts[+i]; if (m.ans === q.right) { m.right++; sfx('good'); } else sfx('bad'); },
  pnext: () => { const m = X.U.modal; m.ans = null; if (m.step < 3) m.step++; else { m.sold = Mk.panelSell(X.s, X.s.cuvees.find(x => x.id === m.id), m.right); m.won = Flow.handed(X.s, Flow.checkWishes(X.s)); sfx('coin'); } },
});
