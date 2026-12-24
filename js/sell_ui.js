// Doors to knock on, the talk itself, the shelf panel and the open farm.
import { X, A, IN, V, M, btn, meter, attr, open, say, hearts, starRow, icon, esc, kr, info, patch, render, save } from './app.js';
import { about } from './help_ui.js';
import { R, clamp, taxPerBottle } from './rules.js';
import { tag, SITES } from './world.js';
import { landOf } from './sim.js';
import * as Mk from './market.js';
import * as C from './cellar.js';
import * as Flow from './flow.js';
import { TYPES } from './wines.js';
import { portrait, room, fetchFolk, bottleArt, wineColour, kitArt } from './art.js';
import { sfx } from './audio.js';
import { react, playing, toggle, PLAYING } from './vibes.js';

const B = Mk.BUYERS, stock = () => X.s.cuvees.filter(w => w.bottles >= 6);
export const mini = w => bottleArt({ type: w.type, colour: wineColour(w.p), label: w.label, name: w.name, year: w.year, grape: w.grapes[0][0], cls: 'mini' });
// one line of history is enough; the rest of the card is about today
const about1 = id => { const b = B[id], x = Mk.rel(X.s, id); return x.known.length ? `<ul class="known">${x.known.map(k => `<li>${b.wants[k].learn}</li>`).join('')}</ul>` : `<p class="fine">${id === 'conny' ? 'Buys a lot, pays little, talks fast.' : 'You do not know what they like yet. Ask, or listen.'}</p>`; };
V.sell = () => {
  const s = X.s, st = stock(), land = landOf(s), home = land === 'se', near = SITES.find(x => x.id === s.siteId), ids = Mk.reach(s), here = id => s.buyers[id]?.seenYear !== s.year, usual = st.length ? ids.filter(id => here(id) && Mk.canOrder(s, id) && Mk.bestOrder(s, id).length) : [];
  const inb = ids.filter(id => s.inbound?.includes(id) && !usual.includes(id)), out = ids.filter(id => !s.inbound?.includes(id) && id !== 'conny' && !usual.includes(id)), open_ = out.filter(id => Mk.unlocked(s, id)), shut = out.filter(id => !Mk.unlocked(s, id)).sort((a, b) => Mk.needOf(s, a) - Mk.needOf(s, b));
  const card = (id, into) => {
    const b = B[id], x = Mk.rel(s, id), seen = x.seenYear === s.year;
    return `<li class="buyer ${seen ? 'seen' : ''}"><div class="face">${portrait(b, seen ? 'calm' : 'happy')}</div><div><h3>${b.name}</h3><p>${b.place}, ${b.kind.toLowerCase()}, ${b.town.replace(/^A /, 'a ')}</p>${id === 'conny' ? '' : hearts(x.hearts)}${about1(id)}${x.last ? `<p class="fine">Last time: ${x.last.qty} of ${esc(x.last.name)} at ${x.last.price} kr.</p>` : ''}
    ${seen ? `<p class="fine">You have talked this winter.</p>` : btn(into ? 'Pour them a glass' : 'Pay a visit', 'visit', id, { sub: `${into ? 'Free, they came to you' : '1 selling day'}, wants up to ${x.left} bottles`, off: !st.length ? 'You have nothing to pour' : !into && s.saleDays < 1 ? 'No selling days left' : '' })}</div></li>`;
  };
  // friends of the house: they ring, you say yes, and nobody has to swirl anything
  const line = id => { const b = B[id], o = Mk.bestOrder(s, id)[0]; return `<li class="usual"><div class="face">${portrait(b, 'happy')}</div><div><b>${b.name}</b><p>${o.qty} ${esc(o.w.name)} at ${o.price} kr, ${kr(o.price * o.qty)} in all</p></div>${btn('Send it', 'usual', `${id}:${o.w.id}`, { id: `us-${id}` })}${btn('Visit instead', 'visit', id, { cls: 'soft', id: `uv-${id}`, off: s.saleDays < 1 && !s.inbound?.includes(id) ? 'No days left' : '' })}</li>`; };
  const day = near.day || 'Open farm Saturday', need = home && !s.kit.room;
  return `<div class="hd2"><h1>Sell your wine</h1><p>${st.length ? `${st.reduce((a, w) => a + w.bottles, 0)} bottles in the cellar and ${s.saleDays} selling ${s.saleDays === 1 ? 'day' : 'days'} left this winter.` : 'Nothing on the shelf yet. Bottle something first.'} ${home ? 'Locally grown wine is in fashion, so people will listen. They will also taste.' : 'Everybody here grew up with wine on the table, so they will not be impressed. They will be curious.'}</p>${about(['price', 'rep', 'tax'])}</div>
  <div class="ways top"><div class="card day"><div class="sb${near.dayLine ? ' yard' : ''}">${near.dayLine ? '' : kitArt('room')}</div><div><h3>${day}${info('farm')}</h3><p>${near.dayLine || `Eight guests, six bottles, and a riddle from each of them. Visitors pay for the tasting and may buy up to ${R.farm.litresEach} litres to take home.`} ${near.dayLine ? 'Eight guests, six bottles, and a riddle from each of them.' : ''}</p>${need ? btn('See the shop', 'go', 'shop', { sub: 'You need a tasting room and a permit' }) : btn('Open the gate', 'gate', undefined, { sub: '1 selling day, once a winter', off: !st.length ? 'You have nothing to pour' : s.openDone || s.farmDone > 0 ? 'Done this winter' : s.saleDays < 1 ? 'No selling days left' : '' })}</div></div></div>
  ${usual.length ? `<h2>The usual, please</h2><ul class="usuals">${usual.map(line).join('')}</ul>` : ''}
  ${inb.length ? `<h2>They came to you</h2><ul class="buyers">${inb.map(id => card(id, true)).join('')}</ul>` : ''}${open_.length ? `<h2>Doors to knock on</h2><ul class="buyers">${open_.map(id => card(id)).join('')}</ul>` : ''}
  ${shut.length ? `<ul class="shuts">${shut.map(id => `<li>${icon('lock')}<span><b>Someone in ${B[id].town.replace(/^A /, 'a ')}</b> has not heard of you yet. Reputation ${Mk.needOf(s, id)} opens this door.</span></li>`).join('')}</ul>` : ''}
  ${s.road ? '' : `<h2>In bulk</h2><div class="ways"><div class="card"><div class="sb">${kitArt('shelf')}</div><h3>${home ? 'Systembolaget\'s local range' : 'A pallet for Systembolaget'}${info('monopoly')}</h3><p>${home ? 'Shops near you can stock your wine.' : 'An importer puts your wine on a lorry north, to the Swedish shops.'} A panel tastes it, and you fill in the shelf label. Big order, no haggling, less per bottle.</p>${btn('Send a sample', 'panel', undefined, { sub: '1 selling day, once a winter', off: s.panelDone ? 'Done this winter' : !st.length ? 'You have nothing to send' : s.saleDays < 1 ? 'No selling days left' : '' })}</div></div>`}`;
};
A.usual = v => { const [id, wid] = v.split(':'), s = X.s, w = s.cuvees.find(x => String(x.id) === wid), o = Mk.order(s, id, w); if (!s.road) Flow.checkWishes(s); sfx('coin'); say(`${B[id].name.split(' ')[0]} takes ${o.qty} ${w.name}. ${kr(o.price * o.qty)}.`); };

// ---------- the talk ----------
A.visit = id => { fetchFolk(id); sfx('knock'); go(id); };
const go = id => open('choose', { id, into: X.s.inbound.includes(id) });
// the note in the corner: what is playing, and a way to make it stop
const tune = id => !PLAYING[id] ? '' : `<button type="button" class="tune" id="tune" ${attr('hush')} aria-pressed="${playing()}" aria-label="${playing() ? `Playing: ${PLAYING[id]}. Turn it off` : 'Turn on the sound of this place'}">${icon(playing() ? 'note' : 'hush')}<span>${playing() ? PLAYING[id] : 'Quiet, please'}</span></button>`;
A.hush = () => { toggle(); sfx('tap'); };
const plate = b => `<p class="plate"><b>${b.name}</b><span>${b.place}, ${b.town.replace(/^A /, 'a ')}</span></p>`;
M.choose = m => { const s = X.s, b = B[m.id], x = Mk.rel(s, m.id); return { title: '', cls: 'wide scenebox', body: `<div class="meet"><div class="stand">${room(b, m.t ? 'happy' : 'calm')}${tune(m.id)}${plate(b)}</div><div class="say2"><h2>${m.t ? 'What else have you got in the bag?' : `What do you pour for ${b.name.split(' ')[0]}?`}</h2>${x.known.length ? `<p>${x.known.map(k => b.wants[k].learn).join(' ')}</p>` : '<p>You do not know their taste yet, so trust your nose.</p>'}<ul class="winepick">${stock().filter(w => !m.t || !m.t.deals.some(d => d.name === w.name) && m.t.w !== w).map(w => `<li><button type="button" id="ch-${w.id}" ${attr('pour', w.id)}>${mini(w)}<span><b>${esc(w.name)} ${w.year}</b><span>${TYPES[w.type]}, ${w.score} points, ${w.bottles} bottles</span><span>Body ${Math.round(w.clocks[1])}, acidity ${Math.round(w.clocks[2])}, grip ${Math.round(w.clocks[3])}, ${w.alc.toFixed(1)} %${w.natural ? ', natural' : ''}</span><span>${w.tags.slice(0, 4).map(tag).join(', ')}</span></span></button></li>`).join('')}</ul></div></div>` }; };
A.pour = wid => { const s = X.s, m = X.U.modal, w = s.cuvees.find(x => x.id === wid); sfx('door'); setTimeout(() => sfx('cork'), 420); const t = Mk.startTalk(s, m.id, w, { inbound: m.into, second: m.t || null }); open('talk', { t, lines: [], mood: 'calm', first: !m.t }); };
const feel = (m, mood) => { m.was = m.mood; m.mood = mood; react(mood); };
const moodOf = t => t.interest > 66 ? 'happy' : t.interest < 36 ? 'sour' : 'think';
M.talk = m => {
  const s = X.s, t = m.t, b = B[t.id], w = t.w, first = b.name.split(' ')[0], done = t.phase === 'done';
  const top = `<div class="gauge"><div class="meter want"><span>How much ${first} wants it</span><i><b style="width:${t.interest}%"></b></i></div><p class="pat" role="img" aria-label="Patience ${Math.max(0, t.patience)}"><span>Patience</span>${Array.from({ length: Math.max(0, t.patience) }, () => icon('cup')).join('')}</p><p class="fine">Pouring ${esc(w.name)} ${w.year}, ${w.bottles} bottles left</p></div>`, pic = `<div class="stand">${room(b, m.mood, m.was || m.mood)}${tune(t.id)}${plate(b)}</div>`, box = inner => ({ title: '', cls: 'wide scenebox', x: false, body: `<div class="meet">${pic}<div class="say2">${inner}</div></div>` });
  const log = `<div class="log" aria-live="polite">${m.first && m.lines.length < 2 ? `<p class="them">${esc(t.hello)}</p>` : ''}${m.lines.slice(t.phase === 'talk' ? -2 : -1).map(l => `${l.me ? `<p class="me">${esc(l.me)}</p>` : ''}<p class="them">${esc(l.them)}</p>${l.d ? `<p class="delta ${l.d > 0 ? 'up' : 'down'}">${l.d > 0 ? `Interest +${l.d}` : `Interest −${-l.d}`}${l.p < 0 ? ', and a little less patience' : ''}</p>` : ''}${l.fact ? `<p class="fact">${esc(l.fact)}</p>` : ''}`).join('')}</div>`;
  if (t.phase === 'talk') return box(`${top}${log}<p class="them ask">${esc(t.cur.ask)}</p><div class="col say">${t.cur.opts.map((o, i) => btn(esc(o.label), 'line', i)).join('')}${Mk.canAsk(s, t) ? btn(`“What do you look for in a wine?”`, 'line', 'ask', { cls: 'soft', ic: 'ear', sub: 'Learn something about them instead of talking' }) : ''}${X.U.ai && !t.own && t.cur.kind === 'describe' ? `<label class="fld own">Or say it in your own words<span class="inline"><input id="own" maxlength="200" autocomplete="off" placeholder="Describe the wine truthfully"${m.wait ? ' disabled' : ''}>${btn(m.wait ? 'Listening…' : 'Say it', 'own')}</span></label>` : ''}</div>`);
  if (t.phase === 'price') {
    const [lo, hi] = Mk.guess(s, t), max = Math.max(60, Math.round(hi * 1.6 / 10) * 10), q = Mk.wantsQty(s, t); m.price ??= Math.round((lo + hi) / 2 / 5) * 5; m.qty = Math.min(m.qty ?? q, q);
    return box(`${top}${log}<div class="deal"><h3>Name your price</h3><p>You guess ${first} would go to somewhere between ${lo} and ${hi} kr. ${Mk.rel(s, t.id).known.length ? 'You know them a little, so the guess is fairly good.' : 'You barely know them, so the guess is wide.'}</p>
    <div class="price"><div class="band" style="--a:${lo / max * 100}%;--b:${(hi - lo) / max * 100}%"></div><input type="range" id="price" data-i="price" min="20" max="${max}" step="1" value="${m.price}" aria-label="Price per bottle"></div><p class="tot" id="tot">${total(m)}</p>
    <div class="stepper"><span>Bottles</span>${btn('−', 'qty', -6, { cls: 'round', off: m.qty <= 6 ? ' ' : '' })}<b>${m.qty} of ${q}</b>${btn('+', 'qty', 6, { cls: 'round', off: m.qty >= q ? ' ' : '' })}</div>
    <div class="col">${btn('Offer it', 'offer', undefined, { cls: 'big' })}${t.counter ? btn(`Accept ${t.counter} kr`, 'accept') : ''}${btn('Thank them and leave', 'leave')}</div></div>`);
  }
  const x = Mk.rel(s, t.id), more = t.sold && x.left >= 6 && stock().some(z => z !== t.w && !t.deals.some(d => d.name === z.name)) && t.patience > 0;
  return box(`${top}${log}${t.sold ? `<p class="sold">Sold ${t.deals[t.deals.length - 1].qty} bottles at ${t.deals[t.deals.length - 1].price} kr. ${kr(t.deals[t.deals.length - 1].qty * t.deals[t.deals.length - 1].price)}${taxPerBottle(landOf(s)) ? `, less ${kr(t.deals[t.deals.length - 1].qty * taxPerBottle(landOf(s)))} in alcohol tax` : ''}.</p>` : ''}${m.left > 4 && t.sold ? `<p class="fine">${m.left > 25 ? `They would have paid ${m.left} kr more a bottle. They did not mention it, but they are smiling.` : `You left ${m.left} kr a bottle on the table. Good for the friendship.`}</p>` : ''}${m.won?.length ? m.won.map(k => `<p class="wish">${icon('post')}<span><b>${Flow.WISHES[k].t}.</b> A postcard from Birgitta, with ${kr(Flow.WISHES[k].money)} in it.</span></p>`).join('') : ''}<div class="row">${more ? btn('Pour something else', 'more', undefined, { sub: `They can take ${x.left} more bottles` }) : ''}${btn('Say goodbye', 'bye', undefined, { cls: 'big' })}</div>`);
};
const total = m => `<b>${m.price} kr</b> a bottle, ${kr(m.price * m.qty)} in all. Your wine is usually worth about ${Mk.expected(X.s, m.t.w)} kr.`;
IN.price = v => { X.U.modal.price = +v; patch('tot', total(X.U.modal)); };
Object.assign(A, {
  line: v => { const m = X.U.modal, t = m.t, me = v === 'ask' ? '“What do you look for in a wine?”' : t.cur.opts[+v].label, r = Mk.say(X.s, t, v === 'ask' ? 'ask' : +v); m.lines.push({ me, them: r.reply, d: r.d, p: r.p, fact: r.fact }); feel(m, r.d > 6 ? 'happy' : r.d < 0 ? 'sour' : moodOf(t)); sfx(r.d > 6 ? 'good' : r.d < 0 ? 'bad' : 'pop'); bottom(); },
  qty: v => { const m = X.U.modal; m.qty = clamp(m.qty + +v, 6, Mk.wantsQty(X.s, m.t)); sfx('tap'); },
  offer: () => settle(X.U.modal.price), accept: () => settle(X.U.modal.t.counter),
  leave: () => { const m = X.U.modal; m.t.phase = 'done'; m.lines.push({ them: '“Another time, then.”' }); }, bye: () => { X.U.modal = null; },
  more: () => { const m = X.U.modal; open('choose', { id: m.t.id, into: m.t.inbound, t: m.t }); },
});
function settle(price) {
  const s = X.s, m = X.U.modal, r = Mk.offer(s, m.t, price, m.qty);
  m.lines.push({ me: `“${m.qty} bottles at ${price}.”`, them: r.text }); if (r.r === 'yes') { feel(m, 'happy'); m.left = r.left; m.won = Flow.checkWishes(s); sfx('coin'); react('sold'); } else { feel(m, r.r === 'counter' ? 'think' : 'sour'); sfx(r.r === 'counter' ? 'pop' : 'bad'); if (r.r === 'counter') m.price = Math.round((price + r.price) / 2); } bottom();
}
const bottom = () => setTimeout(() => { const sh = document.getElementById('sheet'), l = sh?.querySelector('.log'); if (!l) return; for (const el of [l.closest('.say2'), sh]) if (el && el.scrollHeight > el.clientHeight + 4) { const pin = el === sh && innerWidth <= 760 ? sh.querySelector('.stand')?.offsetHeight || 0 : 0; el.scrollTo({ top: el.scrollTop + l.getBoundingClientRect().top - el.getBoundingClientRect().top - 12 - pin, behavior: 'smooth' }); break; } }, 40);
A.own = async () => {
  const m = X.U.modal, el = document.getElementById('own'), text = el?.value.trim(); if (!text || m.wait || !X.U.ai) return; m.wait = true;
  try { const v = await X.U.ai(text, m.t.w, B[m.t.id]); m.wait = false; if (X.U.modal !== m) return; const r = Mk.ownWords(X.s, m.t, v); m.lines.push({ me: `“${text}”`, them: r.reply, d: r.d, p: r.p }); feel(m, r.d > 5 ? 'happy' : r.d < 0 ? 'sour' : 'think'); sfx(r.d > 5 ? 'good' : r.d < 0 ? 'bad' : 'pop'); }
  catch (e) { m.wait = false; if (e?.code === 'not_granted') X.U.ai = null; say('They did not quite catch that. Pick one of the lines instead.'); }
  render(); save();
};

// ---------- Systembolaget ----------
A.panel = () => open('panel', { step: 0, right: 0 });
M.panel = m => {
  const s = X.s;
  if (m.step === 0) return { title: 'Which wine do you send in?', body: `<ul class="winepick">${stock().map(w => { const no = Mk.panelOk(w); return `<li><button type="button" id="pn-${w.id}" ${attr('sample', w.id)} ${no ? 'aria-disabled="true"' : ''}>${mini(w)}<span><b>${esc(w.name)} ${w.year}</b><span>${TYPES[w.type]}, ${w.score} points, ${w.bottles} bottles</span>${no ? `<small>${no}</small>` : ''}</span></button></li>`; }).join('')}</ul>` };
  const w = s.cuvees.find(x => x.id === m.id), q = m.quiz[m.step - 1];
  if (m.sold) return { title: `${m.right} of 3 on the label`, x: false, art: '', body: `<p class="sold">They take ${m.sold.qty} bottles at ${m.sold.price} kr. ${kr(m.sold.qty * m.sold.price)} on the way.</p><p>${m.right === 3 ? 'The label is so clear that a man in a hurry picks the right bottle on his first try.' : 'A few customers will be surprised when they get home. Most of them pleasantly.'}</p><div class="row">${btn('Good', 'close', undefined, { cls: 'big' })}</div>` };
  return { title: q.q, x: false, body: `<div class="two pn">${mini(w)}<div><p>${esc(w.name)} ${w.year}. Body ${Math.round(w.clocks[1])}, acidity ${Math.round(w.clocks[2])}, grip ${Math.round(w.clocks[3])}, sweetness ${Math.round(w.clocks[0])}. Tastes of ${w.tags.slice(0, 4).map(tag).join(', ')}.</p>${m.ans ? `<p class="${m.ans === q.right ? 'new' : 'warn'}">${m.ans === q.right ? 'Right.' : `It should say “${esc(q.right)}”.`}</p><p class="fact">${esc(q.why)}</p>${btn(m.step < 3 ? 'Next question' : 'Hear the verdict', 'pnext', undefined, { cls: 'big' })}` : `<div class="col">${q.opts.map((o, i) => btn(esc(o[0].toUpperCase() + o.slice(1)), 'pans', i)).join('')}</div>`}</div></div>` };
};
Object.assign(A, {
  sample: v => { const m = X.U.modal, w = X.s.cuvees.find(x => x.id === v); m.id = v; m.quiz = Mk.panelQuiz(X.s, w); m.step = 1; sfx('page'); },
  pans: i => { const m = X.U.modal, q = m.quiz[m.step - 1]; m.ans = q.opts[+i]; if (m.ans === q.right) { m.right++; sfx('good'); } else sfx('bad'); },
  pnext: () => { const m = X.U.modal; m.ans = null; if (m.step < 3) m.step++; else { m.sold = Mk.panelSell(X.s, X.s.cuvees.find(x => x.id === m.id), m.right); Flow.checkWishes(X.s); sfx('coin'); } },
});
