// The journey on screen: the map and the car, arriving, choosing ground, the road book, the long table, saying goodbye.
import { X, A, V, M, btn, attr, open, say, render, save, load, adopt, esc, kr, icon, info, hands, newSeed, ripens } from './app.js';
import { R, clamp } from './rules.js';
import { GRAPES, SITES, CRITTERS } from './world.js';
import * as Sim from './sim.js';
import * as Flow from './flow.js';
import * as Rd from './road.js';
import { FOLK_EU } from './folk_eu.js';
import { BIRGITTA, resumeModals, chips } from './field.js';
import { STYLES, bones, fairPrice } from './cellar.js';
import { TYPES } from './wines.js';
import { bunch, portrait } from './art.js';
import { DISH, pair } from './pairing.js';
import { GAMES, key, calm } from './play.js';
import { wineCard, bottleOf } from './openday_ui.js';
import { sfx } from './audio.js';

const who = id => FOLK_EU[id] || BIRGITTA, here = () => Rd.stopOf(X.s), folk = (st = here()) => who(st.who), nick = (st = here()) => folk(st).name.split(' ')[0];
const pic = id => `art/road/hello_${id === 'kulla' ? 'home' : id}.webp`, STAR = { table: 'The long table', wine: 'The wine', dare: 'The dare' };
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), cap = t => t.replace(/^./, c => c.toUpperCase());
export const stars3 = (road, id) => `<span class="st3" role="img" aria-label="${Rd.starsAt(road, id)} of 3 stars">${['table', 'wine', 'dare'].map(k => `<i class="${road.stars[id]?.[k] ? 'on' : ''}">${icon('star')}</i>`).join('')}</span>`;

// what a dish asks of a wine, in words. The numbers stay in the kitchen
export function wants(F) {
  const o = [F.w <= 3.5 ? 'Light' : F.w <= 5.4 ? 'Medium weight' : 'Hearty']; if (F.a >= 8) o.push('Very sour'); else if (F.a >= 6.5) o.push('Sour'); if (F.s >= 4) o.push('Sweet'); else if (F.s >= 1.5) o.push('A hint of sweetness');
  if (F.f >= 2) o.push('Rich'); if (F.p >= 2) o.push('Beans'); if (F.k) o.push('Smoky'); if (F.n >= 2) o.push('Salty'); if (F.sea) o.push('Tastes of the sea'); if (F.bitter) o.push('Green or eggy'); return o;
}
const wantChips = F => `<span class="tags wants">${wants(F).map(t => `<span class="tag">${t}</span>`).join('')}</span>`;
const dishName = d => cap(d.dish);
export const TABLES = { kulla: 'Supper in Birgitta\'s kitchen', morava: 'Saint Martin\'s night in the lane', brda: 'Supper on the terrace wall', langhe: 'Sunday lunch, which ends on Monday', penedes: 'The calçotada', alsace: 'The long bench at the winstub' };

// ---------- the map ----------
const POS = { kulla: [987, 135], morava: [1152, 569], brda: [1033, 767], langhe: [783, 863], penedes: [470, 1073], alsace: [752, 641] }, LL = { kulla: [13.64, 55.62], morava: [16.64, 48.81], brda: [13.53, 46], langhe: [8.04, 44.7], penedes: [1.7, 41.35], alsace: [7.36, 48.08] };
// the way between two stops, with the bends it takes to stay on land
const VIA = [
  'M987 135C975 172 948 188 935 214S960 300 1010 372 1068 470 1152 569', 'M1152 569C1158 622 1120 668 1098 700S1062 738 1033 767', 'M1033 767C985 806 930 812 880 838S820 846 783 863',
  'M783 863C762 902 730 930 690 934S600 926 560 944 548 1010 470 1073', 'M470 1073C540 1020 552 952 604 934S628 870 634 790 690 690 752 641', 'M752 641C770 560 790 500 860 420S905 300 890 250 905 175 987 135'];
const km = (a, b) => { const [x, y] = LL[a], [u, v] = LL[b], d = Math.PI / 180, h = Math.sin((v - y) * d / 2) ** 2 + Math.cos(y * d) * Math.cos(v * d) * Math.sin((u - x) * d / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h)) / 10) * 10; };
const LEG = ['A ferry, a great deal of autobahn, and Korken asleep on the map. At the last petrol station somebody asks what you are doing with a cat and eleven empty crates. You say you will know in a year.',
  'Over the hills into Austria, then up and through the Alps with the windows down. On the way down again the brakes smell of toast. The left rear tyre has begun to say something.',
  'West across the plain of the Po. Rice, fog, rice, a church, rice. Then the first hill, and after it nothing but hills, every one of them combed.',
  'Along the sea with the sun in your eyes. A moped overtakes you with a ladder. Korken sits in the back window like a head of state.',
  'Up the Rhône with the wind against you, and then over to the Rhine, where the houses begin to look like cake. There is a stork on the motorway sign.',
  'North. The nights get lighter for every hour you drive. Something clinks in the boot, and the car smells of five kitchens.'];
const LABEL = { kulla: [26, -14, 'start'], morava: [30, 6, 'start'], brda: [34, 14, 'start'], langhe: [-24, -34, 'end'], penedes: [-36, 6, 'end'], alsace: [-34, 4, 'end'] };
function map(road, go) {
  const at = go ? road.from : road.stop, to = road.home ? 0 : road.stop, leg = road.home ? 5 : road.from, known = i => i <= (road.home ? 5 : road.stop);
  return `<div class="mapbox"><img src="art/road/map.webp" width="1500" height="1200" alt="A painted map of Europe from southern Sweden to Catalonia"><svg viewBox="0 0 1500 1200" role="img" aria-label="Your route so far">
  ${VIA.map((d, i) => (i < leg || (road.phase === 'done' && i <= 5) ? `<path class="rt" d="${d}"/>` : '')).join('')}${go ? `<path class="rt now" id="leg" d="${VIA[leg]}" pathLength="100"/>` : ''}
  ${Rd.STOPS.map((x, i) => { const [px, py] = POS[x.id], [dx, dy, an] = LABEL[x.id], n = Rd.starsAt(road, x.id), k = known(i); return `<g class="pt ${i === to ? 'to' : ''} ${k ? '' : 'far'}"><circle cx="${px}" cy="${py}" r="${i === to ? 17 : 13}"/><text x="${px + dx}" y="${py + dy}" text-anchor="${an}">${k ? x.site.name : '?'}</text>${n ? `<text class="n" x="${px + dx}" y="${py + dy + 32}" text-anchor="${an}">${'★'.repeat(n)}</text>` : ''}</g>`; }).join('')}
  ${go ? `<g id="car"><image href="art/road/car.webp" x="-78" y="-88" width="156" height="97"/></g>` : ''}</svg></div>`;
}
V.wmap = s => {
  const r = s.road, to = r.home ? Rd.STOPS[0] : Rd.stopOf(s), from = Rd.STOPS[r.from], st = r.home ? null : to;
  return `<div class="way mapway">${map(r, true)}<div class="trip"><h1>${r.home ? 'Home' : `To ${to.site.name}`}</h1><p>${LEG[r.home ? 5 : r.from]}</p><p class="fine">About ${km(from.id, to.id)} km as the crow flies. You are not a crow.</p>
  <div id="there" ${r.arrived ? '' : 'hidden'}>${st ? `<div class="newly"><h3>Six new grapes</h3><ul>${Rd.STOPS[r.stop].grapes ? '' : Object.keys(GRAPES).filter(g => GRAPES[g].land === st.site.land).map(g => `<li>${bunch(g)}<span>${GRAPES[g].name}</span></li>`).join('')}</ul></div>` : ''}<div class="row">${btn(r.home ? 'Open the garden gate' : 'Get out and stretch', 'wgo', 'arrive', { cls: 'big', ic: 'next' })}</div></div><button type="button" class="lnk" id="skipdrive" ${r.arrived ? 'hidden' : ''} data-a="wskip">Are we there yet?</button></div></div>`;
};
let driving = false;
function drive() {
  const car = document.getElementById('car'), leg = document.getElementById('leg'); if (!car || car.dataset.on) return; car.dataset.on = 1; const L = leg.getTotalLength(), T = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 5200, t0 = performance.now(); driving = true;
  const set = k => { const p = leg.getPointAtLength(L * k), q = leg.getPointAtLength(Math.min(L, L * k + 6)), o = leg.getPointAtLength(Math.max(0, L * k - 6)), left = q.x < o.x; leg.style.strokeDashoffset = 100 - k * 100; car.setAttribute('transform', `translate(${p.x} ${p.y + Math.sin(k * 90) * 1.6})${left ? ' scale(-1 1)' : ''} rotate(${Math.sin(k * 130) * 1.4})`); };
  if (X.s.road.arrived) { set(1); driving = false; return; } sfx('door');
  const go = now => { if (!car.isConnected) { driving = false; return; } const u = X.s?.road?.arrived ? 1 : clamp((now - t0) / T, 0, 1), k = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; set(k); if (u < 1) return requestAnimationFrame(go); driving = false; if (!X.s.road.arrived) { X.s.road.arrived = 1; sfx('good'); } render(); save(); document.getElementById('b-wgo-arrive')?.focus({ preventScroll: true }); }; set(0); requestAnimationFrame(go);
}
const play = X.play; X.play = () => { play?.(); drive(); if (document.getElementById('car') && X.s?.road?.arrived) { document.getElementById('there').hidden = false; document.getElementById('skipdrive').hidden = true; } };

// ---------- arriving ----------
const goal = (k, t, d, done) => `<li class="${done ? 'done' : ''}"><i>${icon('star')}</i><div><b>${t}</b><p>${d}</p></div></li>`;
const menuLine = s => and(Rd.menuOf(s).map(d => d.dish.split(',')[0]));
V.warrive = s => {
  const st = here(), g = folk(st), site = st.site, road = s.road;
  return `<div class="way"><div class="hello" style="background-image:url(${pic(st.id)})"><div><h1>${site.name}</h1><p>${site.where}</p></div></div>
  <div class="arr"><article class="ltr"><div class="hand"><p>${st.id === 'kulla' ? 'Dear you,' : `${site.hi}!`}</p>${st.letter.map(p => `<p>${esc(p)}</p>`).join('')}<p class="sig">${nick(st)}</p></div><figure>${portrait(g, 'happy')}<figcaption>${g.name === 'Birgitta' ? 'Birgitta, who used to own the car' : `${esc(g.name)}. ${esc(g.kind)}`}</figcaption></figure></article>
  <aside><h2>${st.lesson[0]}</h2><p>${st.lesson[1]}</p><h3>Three stars to earn here</h3><ul class="goals">${goal('table', TABLES[st.id], `Pour the right wine to ${menuLine(s)}.`)}${goal('wine', st.wine.t, st.wine.d)}${goal('dare', st.dare.t, st.dare.d)}</ul><p class="fine">One star is enough to drive on after a single vintage. All three takes a bit more, and sometimes a second year.</p>
  ${road.sent ? `<p class="warn">Your purse was nearly empty, so home has sent ${kr(road.sent)} and a drawing of a cat. They will want to hear about it.</p>` : ''}<div class="row">${btn('See the parcels', 'wgo', 'parcels', { cls: 'big', ic: 'next' })}</div></aside></div></div>`;
};

// ---------- choosing ground ----------
const FIT = { kulla: ['solaris', 'souvignier'], morava: ['palava', 'vlassky'], brda: ['rebula'], langhe: ['nebbiolo'], penedes: ['xarello', 'macabeu', 'parellada'], alsace: ['rieslinga', 'pinotgris', 'gewurz'] };
const FITS = { kulla: 'Hard to fail with', morava: 'Good in the attic', brda: 'For the skins', langhe: 'For the big cask', penedes: 'For the bubbles', alsace: 'Loves the fog' };
const pk = () => (X.U.pk ??= { ids: [], extras: [], prune: 'medium' });
V.wparcels = s => {
  const st = here(), P = Rd.parcels(s), m = pk(), rent = m.ids.reduce((a, i) => a + P[i].rent, 0) + m.extras.reduce((a, k) => a + Rd.EXTRAS[k].cost, 0), left = s.money - rent;
  return `<div class="way"><header class="phead"><div><h1>Ground for a year</h1><p>Six parcels are to let. Take up to four. ${st.id === 'kulla' ? '' : 'None of these grapes will be familiar, so think of what you need them for.'}</p></div>${portrait(folk(st), 'think')}</header>
  <section class="need"><h3>${TABLES[st.id]}</h3><ul>${Rd.menuOf(s).map(d => `<li><b>${dishName(d)}</b>${wantChips(d.F)}</li>`).join('')}</ul><p><b>${st.wine.t}.</b> ${st.wine.d}</p></section>
  <ul class="parcels">${P.map(p => { const g = GRAPES[p.grape], on = m.ids.includes(p.id), full = !on && m.ids.length >= Rd.PICKS, rp = ripens(st.id, p.grape); return `<li><button type="button" id="pc-${p.id}" ${attr('pcl', p.id)} aria-pressed="${on}" ${full ? 'aria-disabled="true"' : ''}>${bunch(p.grape, 'ripe')}<span class="pt2"><b>${g.name}</b><small>${g.kind === 'white' ? 'White' : 'Red'}, vines ${p.age} years old, about ${Math.round(R.block.kg * g.yield * p.size * 0.62 / 0.75 / 10) * 10} bottles</small><span>${g.line}</span>${p.traits.map(t => `<span class="trait"><b>${t.t}</b> ${t.d}</span>`).join('')}<small>Gets fully ripe ${rp > 9 ? 'every year' : rp ? `${rp} years in 10` : 'almost never'}</small></span><em>${kr(p.rent)}</em>${FIT[st.id].includes(p.grape) ? `<i class="fit">${nick(st)}: “${FITS[st.id]}.”</i>` : ''}</button></li>`; }).join('')}</ul>
  <div class="pextra"><div><h3>Borrow or hire</h3><div class="opts three">${Object.entries(Rd.EXTRAS).map(([k, x]) => (s.kit[k] ? '' : `<button type="button" id="ex-${k}" ${attr('pex', k)} aria-pressed="${m.extras.includes(k)}"><b>${x.name}</b><span>${x.line}</span><small>${kr(x.cost)}</small></button>`)).join('')}</div></div>
  <div><h3>How do we prune?${info('prune')}</h3><div class="opts three">${Object.entries(R.prune).map(([k, p]) => `<button type="button" id="ppr-${k}" ${attr('ppr', k)} aria-pressed="${m.prune === k}"><b>${p.label.split(',')[0]}</b><span>${{ short: 'Fewer, riper, deeper', medium: 'A fair deal for the vine', long: 'More wine, thinner wine' }[k]}</span></button>`).join('')}</div></div></div>
  <div class="deal"><p><b>${m.ids.length} of ${Rd.PICKS} parcels</b> ${m.ids.map(i => GRAPES[P[i].grape].name).join(', ')}</p><p>${kr(rent)} <span class="${left < 0 ? 'warn' : 'fine'}">${left < 0 ? `${kr(-left)} too much` : `leaves ${kr(left)}`}</span></p>${btn('Shake hands', 'pgo', undefined, { cls: 'big', ic: 'hand', off: !m.ids.length ? 'Choose a parcel first' : left < 0 ? 'Too expensive' : '' })}</div></div>`;
};
Object.assign(A, {
  pcl: v => { const m = pk(), i = +v; m.ids = m.ids.includes(i) ? m.ids.filter(x => x !== i) : [...m.ids, i]; sfx('leaf'); }, pex: k => { const m = pk(); m.extras = m.extras.includes(k) ? m.extras.filter(x => x !== k) : [...m.extras, k]; sfx('tap'); }, ppr: k => { pk().prune = k; sfx('leaf'); },
  pgo: () => { const s = X.s, m = pk(), why = Rd.settle(s, m.ids, m); if (why) return say(why); X.U.pk = null; Flow.toSeason(s); s.news = []; X.U.screen = 'play'; X.U.view = 'field'; X.U.sel = -1; sfx('win'); scrollTo(0, 0); },
  wgo: v => { X.s.road.phase = v === 'arrive' && X.s.road.home ? 'final' : v; X.s.road.arrived = 0; X.U.pk = null; sfx('page'); scrollTo(0, 0); }, wskip: () => { X.s.road.arrived = 1; },
});

// ---------- the road book, in winter ----------
const got = (s, k) => s.road.stars[here().id]?.[k];
function card(s, k) {
  const st = here(), done = got(s, k), n = 2 + (s.perk?.again || 0) - (s.road.dared || 0), wine = Rd.signature(s);
  if (k === 'table') { const t = s.road.table; return `<li class="${done ? 'done' : ''}"><i>${icon('star')}</i><div><b>${TABLES[st.id]}</b>${done ? `<p>${done.avg} points. They still talk about it.</p>` : `<ul class="dl">${Rd.menuOf(s).map(d => `<li>${dishName(d)}${wantChips(d.F)}</li>`).join('')}</ul><p class="fine">One wine to each dish, six bottles of each. ${Rd.PASS[s.road.stop]} points on average earns the star.</p>`}</div><div class="go">${done ? '' : t ? `<p class="fine">${t.avg} points. They have gone home.</p>` : btn('Lay the table', 'rtable', undefined, { cls: 'big', off: Rd.cellarFor(s).length ? '' : 'Bottle something first' })}</div></li>`; }
  if (k === 'wine') return `<li class="${done ? 'done' : ''}"><i>${icon('star')}</i><div><b>${st.wine.t}</b><p>${done ? `${esc(done.name)}, ${done.score} points.` : st.wine.d}</p></div><div class="go">${done || !s.lots.some(l => !l.done) ? '' : btn('To the tanks', 'go', 'cellar')}</div></li>`;
  return `<li class="${done ? 'done' : ''}"><i>${icon('star')}</i><div><b>${st.dare.t}</b><p>${done ? done.line || 'Done, and witnessed.' : st.dare.d}</p>${!done && n < 1 ? '<p class="fine">Enough for this winter. There is always next year.</p>' : ''}</div><div class="go">${done ? (st.dare.game === 'openday' ? '' : btn('Play again', 'rdare', undefined)) : st.dare.at === 'sell' ? (s.openDone ? '<p class="fine">The gate is shut for this year.</p>' : btn('To the gate', 'go', 'sell', { cls: 'big' })) : n < 1 ? '' : btn(s.road.dared ? 'Try again' : 'I dare', 'rdare', undefined, { cls: 'big', sub: n === 1 ? 'Last try this winter' : '' })}</div></li>`;
}
export const bootRow = road => (road.boot.length ? `<ul class="boot">${road.boot.filter(w => w.bottles > 0).map(w => `<li>${bottleOf(w)}<span><b>${esc(w.name)}</b><small>${SITES.find(x => x.id === w.from).name} ${w.year}<br>${w.score} points, ${w.bottles} bottles</small></span></li>`).join('')}</ul>` : '<p>Empty so far, apart from a cat and a spare wheel.</p>');
const passport = road => `<ol class="passport">${Rd.STOPS.map((x, i) => `<li class="${i < road.stop || road.home ? 'been' : i === road.stop ? 'now' : 'far'}"><b>${i <= road.stop || road.home ? x.site.name : '?'}</b>${i <= road.stop || road.home ? stars3(road, x.id) : '<span class="st3"></span>'}</li>`).join('')}</ol>`;
V.road = () => {
  const s = X.s, st = here(), r = s.road, n = Rd.starsAt(r, st.id), go = Rd.canGo(s), stay = Rd.canStay(s), tanks = s.lots.filter(l => !l.done).length;
  return `<div class="roadbook">${passport(r)}<h1>${n === 3 ? `Nothing left to prove in ${st.site.name}` : `Before you leave ${st.site.name}`}</h1><ul class="goals big">${['table', 'wine', 'dare'].map(k => card(s, k)).join('')}</ul>
  <div class="leave"><div><h2>${go ? 'The car is packed' : 'Not yet'}</h2><p>${go ? (n < 3 ? `${3 - n === 1 ? 'One star is' : 'Two stars are'} still out there. You can stay another vintage, or live with it.`.replace('Two stars are', 3 - n === 3 ? 'All three stars are' : 'Two stars are') : `${nick(st)} has run out of excuses to keep you.`) : `You need at least one star from ${nick(st)} before the road opens${st.id === 'kulla' ? '. Birgitta is strict about that.' : ', or a second vintage behind you.'}`}</p>${tanks && go ? `<p class="warn">${tanks} ${tanks === 1 ? 'tank is' : 'tanks are'} not bottled. What stays in a tank stays here.</p>` : ''}<div class="row">${btn(r.stop === 5 ? 'Turn the car towards home' : 'Drive on', 'wgo2', undefined, { cls: go ? 'big' : '', ic: 'next', off: go ? '' : 'One star first' })}${stay ? btn('Stay another vintage', 'rstay', undefined, { cls: go ? '' : 'big', sub: Rd.onCredit(s) ? `${nick(st)} lets you owe the rent` : `Rent ${kr(Rd.stayRent(s))}` }) : ''}${!go && !stay && st.id === 'kulla' ? btn('One more vintage with Birgitta', 'rstay', undefined, { cls: 'big', sub: 'She has nowhere to be' }) : ''}</div></div></div>
  <div class="two"><section><h2>In the boot</h2>${bootRow(r)}<p class="fine">These can go on any table along the way. They also get older on the road, and some of them like it.</p></section><section><h2>The last table, at home</h2><p>Birgitta has already written the menu. Six courses, and all six have to come out of your boot.</p><ol class="lastmenu">${Rd.LAST.map(id => `<li>${dishName(DISH[id])}</li>`).join('')}</ol></section></div>
  ${r.keeps.length ? `<h2>Keepsakes</h2><ul class="keeps got">${r.keeps.map(k => `<li><b>${Rd.KEEPSAKES[k].name}</b> ${Rd.KEEPSAKES[k].line}</li>`).join('')}</ul>` : ''}</div>`;
};
Object.assign(A, {
  rtable: () => open('game', { game: 'longtable', tune: X.s.siteId, say: TABLES[here().id] }), rdare: () => { const g = here().dare.game; if (!GAMES[g]) return; open('game', { game: g, tune: X.s.siteId, say: here().dare.t }); },
  rstay: () => { const s = X.s; if (here().id === 'kulla') { s.road.vint++; } else Rd.stay(s); X.U.sel = -1; Flow.toSeason(s); s.news = []; X.U.view = 'field'; sfx('win'); scrollTo(0, 0); },
  wgo2: () => { X.s.road.phase = 'leave'; X.U.screen = 'way'; X.U.bt = null; sfx('page'); scrollTo(0, 0); },
});
// a dare is over. Win it and the star is yours, otherwise it counts as a try
export function dareDone(won, line) { const s = X.s, had = got(s, 'dare'); if (!s.road) return false; if (won && !had) { Rd.star(s, 'dare', { line }); return true; } if (!won && !had) s.road.dared = (s.road.dared || 0) + 1; return false; }
X.roadStar = (k, st) => { const s = X.s; if (k === 'day' && s.road && here().dare.game === 'openday' && st.right >= 5) dareDone(true, `${st.right} guests of ${st.done.length} got what they came for.`); };
export const triesLeft = s => 2 + (s.perk?.again || 0) - (s.road?.dared || 0);

// ---------- winter outdoors, on the road ----------
V.roaddock = () => {
  const s = X.s, st = here(), lots = s.lots.filter(l => !l.done).length, stock = s.cuvees.reduce((a, w) => a + w.bottles, 0), n = Rd.starsAt(s.road, st.id);
  const todo = [lots && ['cellar', 'bottle', `Blend and bottle ${lots} ${lots === 1 ? 'tank' : 'tanks'}`, 'Nothing can be poured until it is in glass'], ['road', 'star', n === 3 ? 'All three stars' : `${3 - n} ${3 - n === 1 ? 'star' : 'stars'} to go`, n === 3 ? 'The road is open' : and(['table', 'wine', 'dare'].filter(k => !got(s, k)).map(k => ({ table: 'the long table', wine: 'the wine', dare: 'the dare' }[k])))], stock && s.saleDays && ['sell', 'heart', 'Sell some of it', `${stock} bottles, ${s.saleDays} selling days`]].filter(Boolean);
  return `<div class="card start"><h3>Winter in ${st.site.name}</h3><ul class="todo">${todo.map(([v, ic, t, d]) => `<li><button type="button" id="td-${v}" ${attr('go', v)}>${icon(ic)}<span><b>${t}</b>${cap(d)}</span></button></li>`).join('')}</ul>${n && !lots ? btn(s.road.stop === 5 ? 'Turn the car towards home' : 'Drive on', 'wgo2', undefined, { cls: 'big', ic: 'next' }) : ''}</div><div class="bubble">${portrait(folk(st), 'happy')}<div>${WINTER[st.id].map(p => `<p>${p}</p>`).join('')}</div></div>`;
};
export const WINTER = {
  kulla: ['Bottle it first. A little of one tank often mends a lot of another, so taste blends before you decide.', 'Then the three things on my list. And then you go, before I start giving you advice.'],
  morava: ['The bunches are down from the attic, sticky as sin. Bottle them slowly, there is not much of it.', 'And then we need you in the lane. Bring glasses. Bring more glasses than that.'],
  brda: ['It has been on the skins since harvest. Taste it.', 'If it still bites, blend it with something soft. Then come and look at the wall.'],
  langhe: ['Now it is quiet, and one may finally drink. Bottle the Dolcetto first, it is the one in a hurry.', 'On Sunday there will be lunch. Do not eat on Saturday.'],
  penedes: ['All of them are turned! My wrist is finished, yours looks fine. Taste the base wines together before you bottle.', 'And on Sunday, the square. Wear shoes you can climb out of.'],
  alsace: ['The late ones are in. My neighbours have gone back indoors, a little disappointed.', 'Taste the sweet one against the sharp one. If you cannot stop doing that, you are finished here.'],
};
// what the person beside you says while the vines grow. One line for each chapter
const SAYS = {
  morava: ['Pálava buds early, in the first half of April, and what wakes early can freeze early. If the night turns cold, light something.', 'In flower. Do not touch anything, do not sing near it, and do not hope too loudly.', 'For straw wine every bunch has to be clean. Keep the leaves open now and you will not cry in September.', 'The starlings have seen it. Hire the guard. He has a whistle and very little else to do.', 'Ripe, clean, and sorted hard. Not one bad berry goes up into my attic.'],
  brda: ['Walls first. Then vines.', 'Rain in the flowers. Fewer berries. Nothing to do about it. Go and lift a stone.', 'Leaves off around the bunches. The wind does the rest.', 'It turns yellow. Then it turns gold. Wait for gold.', 'The skins have to be ripe. Chew one. If it is bitter now, it is bitter in spring.'],
  langhe: ['Nebbiolo is always first out of bed. It is called optimism, and sometimes it is punished.', 'A vine in flower smells of almost nothing, and one walks through it on tiptoe all the same.', 'Too many bunches? Cut some off while they are green. It hurts. Then it is good wine.', 'First the Dolcetto, then the Barbera. Nebbiolo waits for the fog, that is how it got its reputation.', 'You also wait. If it rains on Thursday, you may worry on Friday.'],
  penedes: ['It almost never freezes here. What you should worry about is water. Everybody worries about water!', 'Straw under the vines now, before the summer drinks everything.', 'White clay on the leaves, like sunscreen on a tourist. No sunburn, and the acid stays.', 'For bubbles we pick early. Earlier than you think. No, earlier.', 'Taste the acid! It should make you close one eye. One eye is bubbles. Two eyes is vinegar.'],
  alsace: ['Gewurztraminer is awake already. I have told it not to. It never listens.', 'When Saint Urban has passed, on the twenty-fifth of May, one is allowed to stop worrying about frost.', 'Keep it clean now. You cannot get noble rot out of dirty grapes, only rot.', 'The neighbours have started picking. Let them.', 'Fog in the morning and sun in the afternoon: wait. Rain: save what you can.'],
};
X.host = s => { const t = SAYS[s.siteId], first = s.road || s.year === 1; if (!t || !first) return null; const ch = s.jobs?.ch ?? 0, sick = Math.max(...s.blocks.filter(b => b.grape && !b.picked).map(b => Math.max(b.dm, b.pm)), 0) > 25; return { who: who(Rd.STOPS.find(x => x.id === s.siteId).who), tip: sick ? null : t[ch] }; };
export const aims = s => { if (!s.road || s.road.phase !== 'farm') return ''; const st = here(), left = ['table', 'wine'].filter(k => !got(s, k)); return left.length ? `<div class="card aims"><h3>What it is for</h3>${left.includes('table') ? `<ul>${Rd.menuOf(s).map(d => `<li>${cap(d.dish.split(',')[0])}<small>${wants(d.F).join(', ')}</small></li>`).join('')}</ul>` : ''}${left.includes('wine') ? `<p><b>${st.wine.t}.</b> ${st.wine.d}</p>` : ''}</div>` : ''; };

// while you blend: what each dish at the coming table would say about the glass in front of you
export function onTable(s, w) {
  if (!s.road || s.road.phase !== 'farm') return ''; const st = here(), rows = got(s, 'table') ? [] : Rd.menuOf(s).map(d => { const p = pair(w, d.F); return `<li class="${p.points >= 74 ? 'ok' : p.points < 55 ? 'bad' : ''}"><b>${cap(d.dish.split(',')[0])}</b><em>${WORD(p.points)}</em><small>${(p.notes.find(x => (p.points >= 62 ? x.v > 0 : x.v < 0)) || p.notes[0])?.text || ''}</small></li>`; }), star = !got(s, 'wine') && st.wine.ok(w);
  return rows.length || star ? `<h4>At ${nick(st)}’s table</h4>${star ? `<p class="new">${st.wine.t}. This is the wine ${nick(st)} was talking about.</p>` : ''}<ul class="attable">${rows.join('')}</ul>` : '';
}

// ---------- the long table ----------
const WORD = p => (p >= 88 ? 'They stop talking' : p >= 74 ? 'That is a match' : p >= 62 ? 'It goes well enough' : p >= 48 ? 'Polite chewing' : 'Somebody asks for water');
GAMES.longtable = (t, m) => {
  const s = X.s, last = !!m.last, st = last ? null : here(), D = Rd.menuOf(s, last), W = Rd.cellarFor(s, last).sort((a, b) => b.score - a.score), P = D.map(() => null); let on = 0, asked = false; const back = last ? pic('home') : pic(st.id);
  const host = i => who(last ? (Rd.STOPS.find(x => x.site.land === D[i].land) || Rd.STOPS[0]).who : st.who), left = w => w.bottles - P.filter(x => x === w.id).length * Rd.CASE;
  function lay() {
    t.html(`<div class="thead" style="background-image:url(${back})"><div><h2>${last ? 'The long table' : TABLES[st.id]}</h2><p>${last ? 'Six courses. Every wine has to come from the boot.' : `Choose a wine for each dish. ${Rd.PASS[s.road.stop]} points on average earns the star.`}</p></div></div>
    <ol class="plates ${last ? 'six' : ''}">${D.map((d, i) => { const w = W.find(x => x.id === P[i]); return `<li><button type="button" data-k="dish" data-v="${i}" class="${i === on ? 'on' : ''}" aria-pressed="${i === on}"><span class="dn"><b>${dishName(d)}</b>${wantChips(d.F)}${d.tip ? `<span class="hinted">“${esc(d.tip)}”</span>` : ''}</span><span class="slot">${w ? `${bottleOf(w)}<small>${esc(w.name)}</small>` : '<small>Choose a wine</small>'}</span></button></li>`; }).join('')}</ol>
    <div class="gtable">${W.map(w => wineCard(w, 'wine', { off: left(w) < Rd.CASE && P[on] !== w.id ? 'x' : '', cls: P[on] === w.id ? 'on' : P.includes(w.id) ? 'used' : '' })).join('')}</div>
    <div class="gfoot">${key('Carry it out', 'serve', undefined, { cls: 'big', off: P.some(x => !x) })}${asked ? '' : key(`Ask ${host(on).name.split(' ')[0]} about this dish`, 'ask')}${P.length > new Set(P.filter(Boolean)).size + P.filter(x => !x).length ? '<p class="fine">The same wine twice costs eight points the second time.</p>' : ''}</div>`);
  }
  t.on.dish = v => { on = +v; sfx('tap'); lay(); t.focus(`[data-k=dish][data-v="${v}"]`); };
  t.on.wine = v => { P[on] = P[on] === v ? null : v; sfx(P[on] ? 'clink' : 'tap'); const i = P.findIndex(x => !x); if (P[on] && i >= 0) on = i; lay(); t.focus(`[data-v="${CSS.escape(v)}"]`); };
  t.on.ask = () => { asked = true; D[on] = { ...D[on], tip: D[on].why }; sfx('page'); lay(); };
  t.on.serve = () => { const R0 = Rd.serve(s, P, last); save(); sfx('cork'); let i = 0;
    const show = () => { const x = R0.out[i]; if (!x) return end(); const g = host(i), mood = x.points >= 74 ? 'happy' : x.points >= 56 ? 'think' : 'sour';
      t.html(`<div class="thead" style="background-image:url(${back})"><div><h2>${dishName(x.d)}</h2></div></div><div class="served">${bottleOf(x.w)}<div><p class="with">with ${esc(x.w.name)}</p><h3 class="verd">${WORD(x.points)}</h3><p class="pts"><b>${x.points}</b> of 100</p><ul class="why">${x.notes.slice(0, 4).map(n => `<li class="${n.v > 0 ? 'plus' : 'minus'}">${esc(n.text)}</li>`).join('')}</ul><p class="fact">${esc(x.points >= 62 ? x.d.why : x.d.not)}${x.d.from ? ` ${esc(x.d.from)}` : ''}</p><div class="row">${key(i + 1 < R0.out.length ? 'Next dish' : 'Coffee', 'next', undefined, { cls: 'big' })}</div></div><figure class="hostf">${portrait(g, mood)}<figcaption>${esc(g.name.split(' ')[0])}</figcaption></figure></div>`);
      sfx(x.points >= 74 ? 'good' : x.points >= 56 ? 'clink' : 'bad'); t.focus('[data-k=next]'); }; t.on.next = () => { i++; sfx('page'); show(); };
    const end = () => { const a = R0.avg; if (last) { s.road.final = { avg: a, out: R0.out.map(x => ({ d: x.d.id, w: x.w.name, from: x.w.from, p: x.points })) }; s.road.phase = 'done'; sfx('win'); t.end(); X.U.screen = 'way'; scrollTo(0, 0); render(); save(); return; }
      const pass = Rd.PASS[s.road.stop]; t.html(`<div class="gfin"><h2>${R0.won ? 'A star, and a second helping' : a >= pass ? 'Another good evening' : 'Close, but the bread won'}</h2><p class="bigstar ${R0.won ? 'on' : ''}">${icon('star')}</p><p>${a} points on average. ${a >= pass ? `${nick()} raises a glass. “${st.site.cheers || 'Skål!'}”` : `The star needed ${pass}. ${Rd.canStay(s) ? 'You can stay another vintage and lay it again.' : 'What you learned comes along to the next table.'}`}</p><ul class="rows plainrows">${R0.out.map(x => `<li><b>${dishName(x.d).split(',')[0]}</b> ${esc(x.w.name)}, ${x.points}</li>`).join('')}</ul><div class="row">${key('Wash up', 'end', undefined, { cls: 'big' })}</div></div>`); sfx(R0.won ? 'win' : 'pop'); t.on.end = () => t.end(); t.focus('[data-k=end]'); };
    show(); };
  lay();
};

// ---------- leaving ----------
const bt = s => (X.U.bt ??= { ids: s.cuvees.filter(w => w.bottles >= Rd.CASE).sort((a, b) => b.score - a.score).slice(0, 2).map(w => w.id), keep: null });
const travels = w => { const b = bones(w); return b > 1.2 ? 'Will be better for the trip' : b > -0.8 ? 'Travels well enough' : 'Best drunk young'; };
V.wleave = s => {
  const st = here(), m = bt(s), W = s.cuvees.filter(w => w.bottles >= Rd.CASE).sort((a, b) => b.score - a.score), rest = Rd.leftovers(s, m.ids), K = Rd.keepsFor(s);
  return `<div class="way"><header class="phead"><div><h1>Goodbye, ${nick(st)}</h1><p>${st.bye}</p></div>${portrait(folk(st), 'happy')}</header>
  <section><h2>Two wines for the boot</h2><p>Up to ${Rd.BOOT} bottles of each. You can pour them at any table along the road, and at the last one you will need them.</p>${W.length ? `<ul class="carry">${W.map(w => `<li><button type="button" id="bt-${w.id}" ${attr('btw', w.id)} aria-pressed="${m.ids.includes(w.id)}" ${!m.ids.includes(w.id) && m.ids.length > 1 ? 'aria-disabled="true"' : ''}>${bottleOf(w)}<span><b>${esc(w.name)} ${w.year}</b><span>${TYPES[w.type]}, ${w.score} points</span>${chips(w.tags.slice(0, 3))}<small>${travels(w)}</small></span></button></li>`).join('')}</ul>` : '<p>There is nothing left to bring.</p>'}</section>
  <section><h2>And something to remember it by</h2><ul class="keeps">${K.map(k => `<li><button type="button" id="kp-${k}" ${attr('kpk', k)} aria-pressed="${m.keep === k}"><b>${Rd.KEEPSAKES[k].name}</b><span>${Rd.KEEPSAKES[k].line}</span></button></li>`).join('')}</ul></section>
  <div class="deal"><p>${rest.n ? `${nick(st)} takes the other ${rest.n} bottles for ${kr(rest.money)}.` : 'The shelves are empty.'}</p><div class="row">${btn('Not yet', 'wback')}${btn(s.road.stop === 5 ? 'Home' : 'Start the engine', 'wdrive', undefined, { cls: 'big', ic: 'next', off: m.keep ? '' : 'Choose a keepsake' })}</div></div></div>`;
};
Object.assign(A, {
  btw: v => { const m = bt(X.s); m.ids = m.ids.includes(v) ? m.ids.filter(x => x !== v) : [...m.ids, v].slice(-2); sfx('clink'); }, kpk: k => { bt(X.s).keep = k; sfx('good'); },
  wback: () => { X.s.road.phase = 'farm'; X.U.screen = 'play'; X.U.view = 'road'; sfx('page'); scrollTo(0, 0); },
  wdrive: () => { const m = bt(X.s); X.s = Rd.moveOn(X.s, m.ids, m.keep); X.s.road.arrived = 0; X.U.bt = null; X.U.sel = -1; X.U.view = 'field'; X.U.blend = null; X.U.stock = null; sfx('win'); scrollTo(0, 0); },
  // ---------- home ----------
  wsit: () => open('game', { game: 'longtable', last: 1, tune: 'farm', say: 'The last table' }),
  wdone: () => { X.U.screen = 'title'; sfx('page'); scrollTo(0, 0); }, wagain: () => { try { localStorage.setItem('vildjast.tech', JSON.stringify(X.s.tech)); } catch { /* fine */ } A.setout(); },
});
V.wfinal = s => `<div class="way"><div class="hello home" style="background-image:url(${pic('home')})"><div><h1>August, and still light</h1><p>The table is longer than you remembered.</p></div></div>
  <div class="arr"><article class="ltr solo"><div class="hand"><p>There you are!</p><p>They came. All of them. Vlasta has painted the well blue, Zoran has moved two stones in my wall and will not say why, and Mercè has not sat down since Thursday.</p><p>Six courses, one from each kitchen. The wine is in your boot. Take your time. No, do not take your time, Pina is hungry.</p><p class="sig">Birgitta</p></div></article><aside><ul class="faces">${Rd.STOPS.map(x => `<li>${portrait(who(x.who), 'happy')}<span>${nick(x)}</span></li>`).join('')}</ul><h3>In the boot</h3>${bootRow(s.road)}<div class="row">${s.road.boot.some(w => w.bottles >= Rd.CASE) ? btn('Lay the last table', 'wsit', undefined, { cls: 'big', ic: 'next' }) : btn('Sit down with empty hands', 'wempty', undefined, { cls: 'big' })}</div></aside></div></div>`;
A.wempty = () => { X.s.road.final = { avg: 0, out: [] }; X.s.road.phase = 'done'; };
V.wdone = s => {
  const f = s.road.final, v = Rd.verdict(s, f.avg); try { localStorage.setItem('vildjast.tech', JSON.stringify(s.tech)); } catch { /* fine */ }
  return `<div class="way"><div class="hello home" style="background-image:url(${pic('home')})"><div><h1>${v.rank[0]}</h1><p>${v.rank[1]}</p></div></div><div class="arr done"><article><div class="three"><div><b>${v.stars}</b><span>stars of 18</span></div><div class="now"><b>${v.total}</b><span>of 100 in all</span></div><div><b>${f.avg}</b><span>points at the last table</span></div></div>
  ${passport(s.road)}<h2>What you poured</h2><ul class="rows plainrows">${f.out.map(x => `<li><b>${dishName(DISH[x.d])}</b> ${esc(x.w)}, ${SITES.find(z => z.id === x.from)?.name}. ${x.p} points</li>`).join('')}</ul></article><aside>${map(s.road, false)}<h3>What you brought home</h3><p>${s.tech.length ? `You know how to make ${and(s.tech.map(k => STYLES[k].noun || STYLES[k].name.toLowerCase()))}. It works in your own vineyard too, from the first day of a new one.` : 'Mostly stories.'}</p><div class="row">${btn('To the front gate', 'wdone', undefined, { cls: 'big' })}${btn('Set out again', 'wagain')}</div></aside></div></div>`;
};

// ---------- setting out ----------
V.way = () => { const s = X.s; return V['w' + { map: 'map', arrive: 'arrive', parcels: 'parcels', leave: 'leave', final: 'final', done: 'done' }[s.road.phase]](s); };
Object.assign(A, {
  setout: () => { X.s = Rd.setOut(newSeed()); X.U.screen = 'way'; X.U.modal = null; X.U.view = 'field'; X.U.pk = null; X.U.bt = null; X.U.remote.road = null; sfx('win'); scrollTo(0, 0); },
  roadnew: () => { const d = X.U.remote.road || load('road'); if (d?.s && d.s.road?.phase !== 'done') return open('newroad', { name: SITES.find(x => x.id === d.s.siteId).name }); A.setout(); },
});
M.newroad = m => ({ title: 'Start the journey over?', body: `<p>You are in the middle of one, in ${m.name}. Setting out again leaves it behind for good.</p><div class="row">${btn('Keep the one I have', 'close', undefined, { cls: 'big' })}${btn('Start over', 'setout')}</div>` });
