// Title, choosing a plot, and everything that happens outdoors.
import { X, A, IN, V, M, LIVE, G, btn, meter, attr, hands, cost, open, say, render, save, load, adopt, outlook, ripens, newSeed, icon, esc, kr, info } from './app.js';
import { R, clamp, round, stream } from './rules.js';
import { SITES, GRAPES, grapesOf, COVERS, CRITTERS, tag, SHOP } from './world.js';
import * as Sim from './sim.js';
import { stylesOf, taught, noun, STYLES, VESSELS, canStyle, freeVessels, makeLot, windowOf } from './cellar.js';
import * as Flow from './flow.js';
import { sellingDays } from './market.js';
import { bunch, vineNow, critter, eventArt, pressArt, portrait, famColour, kitArt, c as circ, LABEL_ART } from './art.js';
import { layout, hillside, petsIn, tomteSpot } from './scene.js';
import { TREE_LORE, TOMTE, DOOR, SUN } from './delight.js';
import { WELCOME, LETTERS, PETS } from './notes.js';
import { FOLK_EU, GUIDE } from './folk_eu.js';
import { STOPS } from './road.js';
import { sfx } from './audio.js';
import * as H from './help.js';
import { harvestWalk, blockHelp, about, TECHTERM } from './help_ui.js';
import { seasonDock, halt, stylesFor } from './chapter_ui.js';
import { cardStrips, cardRow } from './post_ui.js';

export const BIRGITTA = { id: 'birgitta', name: 'Birgitta', look: { skin: '#f0c9b0', hair: '#c9c3d4', style: 'bob', top: '#5f9c45', extra: '', glasses: true } };
// whoever teaches where you are. At home that is Birgitta
export const guide = (s = X.s) => FOLK_EU[GUIDE[(s && Sim.site(s).land) || 'se']] || BIRGITTA, first = (p = guide()) => p.name.split(' ')[0];
const chip = t => `<span class="tag"><i style="background:${famColour(t)}"></i>${tag(t)}</span>`;
export const chips = a => `<span class="tags">${a.map(chip).join('')}</span>`;

// ---------- title ----------
function demoScene(siteId = 'kulla', week = 22, cover = 'meadow') {
  const s = Sim.newGame({ seed: 'poster', siteId }); s.cover = cover; const own = grapesOf(siteId), set = own[0] === 'solaris' ? ['solaris', 'rondo', 'muscaris', 'souvignier', 'nova', 'johanniter', 'cortis', 'solaris'] : [0, 1, 2, 3, 4, 5, 0, 1].map(i => own[i]);
  s.blocks.forEach((b, i) => { b.grape = set[i]; b.age = 9; b.old = i < 2; }); Object.assign(s.critters, { cat: 1, bumblebee: 1, hedgehog: 1, ladybird: 1, lapwing: 1, toad: 1 }); s.kit.kestrel = s.kit.hotel = s.kit.nets = 0;
  Sim.startSeason(s); s.plan = []; while (s.week < week) { Sim.step(s); if (s.pending) s.pending = null; for (const b of s.blocks) { b.dm = b.pm = b.bo = b.frost = 0; b.set = 1; b.water = 60; b.canopy = Math.min(b.canopy, 60); } } s.weather[week].sky = 'sun'; return s;
}
const demos = {}, demoOf = (id, wk, cover) => (demos[id + wk] ??= demoScene(id, wk, cover)), live = (s, tall, sel, ratio, title) => { const L = G.on ? hillside(s, tall, ratio, title) : layout(tall); return { s, L, o: { sel, pets: petsIn(s, L), kind: title && dusk() ? 'night' : '' } }; };
const dusk = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
LIVE.title = () => { const tall = innerWidth < 720; return live(demoOf(tall ? 'sormland' : 'kulla', 22, 'meadow'), tall, tall ? 1 : 2, innerHeight / innerWidth, true); };
LIVE.shot = id => live(demoOf(id, 17, id === 'slatten' ? 'rye' : 'clover'), false, 1, 0.66);
V.title = () => {
  const mine = load(), far = X.U.remote.farm, old = far && far.at > (mine?.at || 0) ? far : mine, both = old === far && mine?.s && mine.s.seed !== far.s.seed;
  const jm = load('road'), jf = X.U.remote.road, trip = jf && jf.at > (jm?.at || 0) ? jf : jm, r = trip?.s?.road, last = r && r.phase !== 'done' && (trip.at || 0) > (old?.at || 0);
  const farm = old?.s ? btn('Continue ' + esc(old.s.name), 'resume', old === far ? 'far' : undefined, { cls: last ? '' : 'big', ic: 'next', sub: old === far ? 'From your other device' : `Year ${Math.min(old.s.year, R.years)} of ${R.years}` }) : '';
  const road = r && r.phase !== 'done' ? btn('Back on the road', 'resume', trip === jf ? 'roadfar' : 'road', { cls: `trek ${last || !old?.s ? 'big' : ''}`, sub: `${SITES.find(x => x.id === trip.s.siteId).name}, stop ${r.stop + 1} of 6${trip === jf ? ', from your other device' : ''}` }) : '';
  return `<div class="title"><div class="poster"><canvas data-live="title" data-fit="1" aria-hidden="true"></canvas></div><div class="hero"><h1>Vildjäst</h1><p>Wild yeast, muddy boots and other people's cellars. Grow grapes, make natural wine, and pour it for people who can taste when you are fibbing.</p></div>
  <div class="enter"><div class="row">${farm}${road}${both ? btn('Continue ' + esc(mine.s.name), 'resume', 'here', { sub: 'On this device' }) : ''}${road ? '' : btn('The Long Way Round', 'roadnew', undefined, { cls: `trek ${old?.s ? '' : 'big'}`, sub: r ? 'Set out again' : 'Six places, six teachers, one red car' })}${btn(old?.s ? 'New vineyard' : 'A vineyard of your own', 'pick', undefined, { sub: old?.s ? 'Ten places to choose from' : 'Seven vintages in one of ten places' })}</div><div class="row small">${road ? btn('Start the journey over', 'roadnew', undefined, { cls: 'soft' }) : ''}${btn('I have a save code', 'saves', undefined, { cls: 'soft', id: 'code' })}<claude-share></claude-share></div></div></div>`;
};
Object.assign(A, {
  resume: v => { const k = v?.startsWith('road') ? 'road' : 'farm', d = v === 'far' || v === 'roadfar' ? X.U.remote[k] : load(k); X.U.remote[k] = null; if (adopt(d)) { X.U.savedAt = d.at || 0; sfx('good'); X.U.screen = X.s.road && X.s.road.phase !== 'farm' ? 'way' : 'play'; X.U.view = 'field'; X.U.modal = null; if (X.U.screen === 'play') resumeModals(); } },
  pick: () => { sfx('page'); X.U.modal = null; X.U.screen = 'pick'; X.U.site ??= 'kulla'; scrollTo(0, 0); }, site: v => { sfx('tap'); X.U.site = v; }, back: () => { X.U.screen = 'title'; },
});
M.newer = m => { const k = m.k || 'farm', f = X.U.remote[k]; return { title: 'You have a game on another device', x: false, body: `<p>${k === 'road' ? `Your journey, now in ${SITES.find(x => x.id === f.s.siteId).name},` : `${esc(f.s.name)}, year ${Math.min(f.s.year, R.years)},`} was saved there. There is room for one ${k === 'road' ? 'journey' : 'vineyard'} at a time, so whichever you choose replaces the other.</p><div class="row">${btn('Carry on from there', 'resume', k === 'road' ? 'roadfar' : 'far', { cls: 'big' })}${btn('Keep this one', 'keepmine', k)}</div>` }; };
A.keepmine = k => { X.U.remote[k || 'farm'] = null; X.U.modal = null; };
export function resumeModals() { const s = X.s; if (X.resumeTalk?.()) return; if (s.pending) open(s.pending.type === 'frost' ? 'frost' : 'happening', s.pending.type === 'frost' ? { n: Math.min(2, s.pending.blocks.length), lit: [] } : { id: s.pending.id }); }

// ---------- choosing a plot ----------
V.pick = () => {
  const cur = SITES.find(x => x.id === X.U.site), o = outlook(cur.id), k = cur.id;
  const years = o.g, grapes = grapesOf(cur.id).map(g => [g, ripens(cur.id, g)]).sort((a, b) => b[1] - a[1] || GRAPES[a[0]].ripe - GRAPES[b[0]].ripe);
  X.U.seed ??= newSeed(); X.U.farm ??= {};
  return `<div class="pick"><header class="plain"><h1>Choose your ground</h1><p>Ten places, ten ways to make life hard for yourself. What you see here is what the weather will actually do to you.</p></header>
  ${[['Sweden', x => !x.abroad], ['Further south', x => x.abroad]].map(([t, f]) => `<div class="where"><h2>${t}</h2><div class="sites" role="group" aria-label="${t}">${SITES.filter(f).map(x => `<button type="button" id="site-${x.id}" ${attr('site', x.id)} aria-pressed="${x.id === cur.id}"><b>${x.name}</b><span>${x.level}</span></button>`).join('')}</div></div>`).join('')}
  <div class="plotcard"><div class="shot"><canvas data-live="shot" data-v="${k}" data-fit="1" role="img" aria-label="${cur.farm}, ${cur.name}"></canvas></div><div class="facts"><h2>${cur.farm}, ${cur.name}</h2><p>${cur.pitch}</p>
    <dl><div><dt>Soil</dt><dd>${cur.soil}</dd></div><div><dt>Slope</dt><dd>${cur.slope}</dd></div><div><dt>Spring frost that bites${info('frost')}</dt><dd>${o.frost} year${o.frost === 1 ? '' : 's'} in 10</dd></div><div><dt>Rain, April to October</dt><dd>about ${o.rain} mm</dd></div><div><dt>Old vines you inherit</dt><dd>${cur.old.map(g => GRAPES[g].name).join(' and ')}</dd></div><div><dt>Selling days</dt><dd>${sellingDays(cur.id)} each winter</dd></div><div><dt>Price</dt><dd>${kr(cur.price)} of your ${kr(190000)}</dd></div></dl>
    <div class="feel">${Object.entries(cur.feel).map(([n, v]) => `<div><span>${n}</span><i role="img" aria-label="${v} of 5">${[1, 2, 3, 4, 5].map(i => `<b class="${i <= v ? 'on' : ''}"></b>`).join('')}</i></div>`).join('')}</div></div>
    <div class="heat"><h3>Will it ripen here?${info('gdd')}</h3><p>A grape needs a certain sum of warmth before it even starts to change colour, and then about six decent weeks. This slope gives about ${o.mid} degree days in a normal year, ${o.lo} in a cold one and ${o.hi} in a hot one.</p><ul>${grapes.map(([g, n]) => `<li>${bunch(g)}<span>${GRAPES[g].name}</span><i><b style="width:${n * 10}%"></b></i><em>${n ? `${n} in 10` : 'almost never'}</em></li>`).join('')}</ul><p class="fine">Years in 10 when the grape reaches dry-wine ripeness by late October, from 80 simulated seasons. ${cur.near}</p></div>
    <form class="name" onsubmit="return false"><label>Name of your vineyard<input id="farm" data-i="farm" maxlength="22" value="${esc(X.U.farm[k] ?? cur.farm)}" autocomplete="off"></label><label>Weather code<input id="seed" data-i="seed" maxlength="14" value="${esc(X.U.seed)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label><p class="fine">Two people with the same plot and code get the same seven years of weather. Compare notes afterwards.${load()?.s ? ` Moving in replaces your game at ${esc(load().s.name)}.` : ''}</p>
    <div class="row">${btn('Move in', 'begin', undefined, { cls: 'big', ic: 'next' })}${btn('Back', 'back')}</div></form></div></div>`;
};
IN.farm = v => { X.U.farm[X.U.site] = v; }; IN.seed = v => { X.U.seed = v.trim().toLowerCase(); };
A.begin = () => {
  const id = X.U.site, st = SITES.find(x => x.id === id), name = (X.U.farm[id] ?? st.farm).trim() || st.farm;
  X.s = Sim.newGame({ seed: X.U.seed || newSeed(), siteId: id, name }); X.s.stories = {}; X.s.critters.cat = Sim.calendar(X.s); X.U.seed = null;
  sfx('win'); X.U.screen = 'play'; X.U.view = 'field'; X.U.sel = 0; scrollTo(0, 0); try { X.s.tech = JSON.parse(localStorage.getItem('vildjast.tech') || '[]').filter(k => STYLES[k]); } catch { X.s.tech = []; }
  open('letter', { ...(st.abroad ? abroad(X.s, st) : WELCOME(X.s, st)), cta: 'Look around' });
};
const abroad = (s, st) => { const g = guide(s), old = st.old.map(k => GRAPES[k].name).join(' and '), stop = STOPS.find(x => x.id === st.id); return { title: `Welcome to ${s.name}`, sign: first(g), body: [`${st.hi}! I am the one next door, and I had the key. Two blocks of old ${old} came with the house, and one cellar, and the cat was here before any of us.`, stop.letter.at(-1), 'You have seven vintages before the lease is up. People here will taste what you make, and they will tell you what they think.'] }; };
M.letter = m => ({ title: m.title, cls: 'letter', x: false, body: `<div class="hand">${m.body.map(p => `<p>${esc(p)}</p>`).join('')}<p class="sig">${m.sign}</p></div><div class="pf">${portrait(m.who || guide(), 'happy')}</div><div class="row">${btn(m.cta || 'Fold it away', m.then || 'close', undefined, { cls: 'big' })}</div>` });

// ---------- the dock ----------
export const SKYW = { sun: ['sun', 'Sunny'], cloud: ['cloud', 'Cloudy'], rain: ['rain', 'Rain'], pouring: ['rain', 'Heavy rain'], hail: ['flake', 'Hail'] };
export const deg = n => `${n < 0 ? '−' : ''}${Math.abs(Math.round(n))}°`;
V.banner = () => { const s = X.s; if (s.phase === 'winter') return ''; const w = s.weather[Math.max(0, s.week)]; return s.week < 0 ? '' : `<span class="chip">${icon(SKYW[w.sky][0])}${SKYW[w.sky][1]}, ${deg(w.temp)}, ${w.rain} mm</span>`; };
V.dock = () => (X.s.phase === 'winter' ? winterDock() : seasonDock());
const ageWord = (s, b) => { const y = b.age + (s.phase === 'season' ? 0 : 1); if (b.old) return `Old vines, ${b.age} years`; return y < 3 ? `Young vines. First crop in ${Sim.calendar(s) + 3 - y}` : `Year ${y} in the ground`; };
export function blockCard(b) {
  const s = X.s; if (b.sold) return b.nb ? `<div class="card"><h3>The neighbour's ${GRAPES[b.nb].name}</h3><p>Not yours. You may look, and quietly compare.</p></div>` : `<div class="card"><h3>Evert's rapeseed field</h3><p>Very yellow. You try not to look at it.</p></div>`;
  if (!b.grape) return `<div class="card"><h3>Block ${b.id + 1}, empty</h3><p>You plant in winter. Until then the hares have it.</p></div>`;
  const g = GRAPES[b.grape], k = Sim.stageOf(b), W = Sim.WORK, w = a => { const why = Sim.canWork(s, b.id, a); return btn(W[a].name, 'work', a, { ic: { leaf: 'leaf', thin: 'thin', water: 'drop', mulch: 'straw', horsetail: 'cup', willow: 'willow', whey: 'milk', sulphur: 'sulphur' }[a], sub: cost(W[a].hands, W[a].cost), off: why || '' }); };
  const crop = Sim.cropKg(b), kids = !Sim.bearing(b);
  return `<div class="card blk"><div class="hd">${bunch(b.grape, vineNow(b))}<div><h3>${g.name}</h3><p>${b.picked ? 'Picked. Resting' : Sim.stageWord(b)}.${info('stage')} ${ageWord(s, b)}.</p></div>${s.blocks.filter(z => z.grape && !z.sold).length > 1 ? `<button type="button" id="nextblock" class="btn round" ${attr('nextblock')} aria-label="Next block">${icon('turn')}</button>` : ''}</div>
  ${b.picked ? '' : `<div class="meters">${meter('Leaves', b.canopy, { lo: R.canopy.idealLow, hi: R.canopy.idealHigh, i: 'canopy' })}${meter('Water', b.water, { col: '#3f9fd8', i: 'water' })}${meter('Downy mildew', b.dm, { col: '#8c5aa8', i: 'dm' })}${meter('Powdery mildew', b.pm, { col: '#8c5aa8', i: 'pm' })}${k >= 5 && !kids ? meter('Rot', b.bo, { col: '#8a6a4a', i: 'rot' }) : ''}${b.protD + b.protP > 0.05 ? meter('Protection', (b.protD + b.protP) * 50, { col: '#e8b22c', i: 'spray' }) : ''}</div>
  ${k >= 5 && !kids ? `<dl class="nums"><div><dt>Sugar${info('oe')}</dt><dd>${Math.round(b.oe)} °Oe</dd></div><div><dt>Acid${info('ta')}</dt><dd>${b.ta.toFixed(1)} g/l</dd></div><div><dt>Fruit left${info('crop')}</dt><dd>${Math.round(crop)} kg</dd></div></dl>` : !kids && k >= 1 ? `<p class="fine">On course for about ${Math.round(crop / 10) * 10} kg${b.frost > 0.02 ? `, after losing ${Math.round(b.frost * 100)} % to frost, deer or hail` : ''}.</p>` : ''}
  ${Sim.readyToPick(b) ? btn('Taste and pick', 'harvest', b.id, { cls: 'big', ic: 'basket' }) : ''}
  ${kids || k < 4 || k > 5 || b.thinned ? (b.thinned ? '<p class="fine">You dropped more than a quarter of the bunches. The rest ripen faster and taste of more.</p>' : '') : `<div class="acts">${w('thin')}</div><p class="fine">Fewer bunches here ripen sooner and taste of more. Only this block.</p>`}${about([...(kids ? [] : ['thin']), 'teas', 'sulphur', 'birds'])}`}</div>`;
}

// ---------- winter outdoors ----------
function winterDock() {
  if (X.s.road) return V.roaddock();
  const s = X.s, lots = s.lots.filter(l => !l.done).length, stock = s.cuvees.reduce((a, w) => a + w.bottles, 0), bill = R.money.yearly + R.money.perBlock * s.blocks.filter(b => b.grape).length;
  const todo = [lots && ['cellar', 'bottle', `Blend and bottle ${lots} ${lots === 1 ? 'tank' : 'tanks'}`, 'Nothing can be sold until it is in glass'], stock && s.saleDays && ['sell', 'heart', `Sell your wine`, `${stock} bottles, ${s.saleDays} selling days`], ['shop', 'coin', 'Visit the shop', 'Nets, tanks, sheep']].filter(Boolean);
  const wish = Flow.WISHES, openW = Object.keys(wish).filter(k => !s.wishes[k]), doneW = Object.keys(wish).filter(k => s.wishes[k] && !s.post?.includes(k)).sort((a, b) => s.wishes[b] - s.wishes[a]);
  return `<div class="card start"><h3>Before spring ${Sim.calendar(s)}</h3><ul class="todo">${todo.map(([v, ic, t, d]) => `<li><button type="button" id="td-${v}" ${attr('go', v)}>${icon(ic)}<span><b>${t}</b>${d}</span></button></li>`).join('')}${s.year > 1 && !s.blind ? `<li><button type="button" id="td-blind" ${attr('blind')}>${icon('nose')}<span><b>Blind tasting at ${first()}'s</b>Three real bottles in paper bags</span></button></li>` : ''}</ul>
  ${s.finaleReady && !s.finished ? `<p>The seventh vintage is in. When you have bottled and sold what you want, the lease comes up for review.</p>${btn('Hear the verdict', 'verdict', undefined, { cls: 'big', ic: 'star', sub: 'Wine, land, purse and friends' })}` : btn(`Start the ${Sim.calendar(s)} season`, 'season', undefined, { cls: 'big', ic: 'next', sub: `Next winter's bill: ${kr(bill)}` })}</div>
  ${X.U.sel >= 0 ? winterBlock(s.blocks[X.U.sel]) : ''}
  <div class="card"><h3>Between the rows${info('soil')}</h3><div class="opts">${Object.entries(COVERS).map(([k, c]) => `<button type="button" id="cv-${k}" ${attr('cover', k)} aria-pressed="${s.cover === k}"><b>${c.name}</b><span>${c.line}</span><small>Living soil ${c.soil > 0 ? '+' : '−'}${Math.abs(c.soil * (c.soil > 0 ? 1 - s.soil / R.soil.fade : 1)).toFixed(1)} next year. Frost nights ${Math.abs(c.frost)}° ${c.frost > 0 ? 'milder' : 'colder'}</small></button>`).join('')}</div></div>
  ${openW.length || doneW.length ? `<div class="card post"><h3>Birgitta's postcards</h3>${s.post?.length ? cardStrips(s.post, 'd') : ''}${doneW.length ? `<p class="fine">On your fridge. Turn one over to read what you did.</p>${cardRow(doneW)}` : ''}${openW.length ? '<h4>Still to win</h4>' : ''}<ul>${openW.slice(0, 3).map(k => `<li><b>${wish[k].t}</b> ${wish[k].d}<small>${kr(wish[k].money)}, +${wish[k].rep} reputation</small></li>`).join('')}</ul><button type="button" class="lnk" id="allw" ${attr('wishes')}>All ${Object.keys(wish).length} wishes, ${Object.keys(s.wishes).length} done</button></div>` : ''}`;
}
function winterBlock(b) {
  const s = X.s; if (b.sold) return blockCard(b);
  if (!b.grape) return `<div class="card blk"><h3>Block ${b.id + 1}, empty</h3><p>Good ground doing nothing. New vines need two full summers before they give a first small crop.</p>${btn('Choose a grape', 'plantlist', b.id, { cls: 'big', ic: 'leaf', sub: kr(R.money.plant) })}</div>`;
  const g = GRAPES[b.grape], y = b.age + 1;
  return `<div class="card blk"><div class="hd">${bunch(b.grape, 'sleep')}<div><h3>${g.name}</h3><p>${ageWord(s, b)}.</p></div></div><p>${g.line}</p>
  ${y >= 3 || b.old ? `<h4>Pruning${info('prune')}</h4><div class="opts three">${Object.entries(R.prune).map(([k, p]) => `<button type="button" id="pr-${k}" ${attr('prune', k)} aria-pressed="${b.prune === k}"><b>${p.label}</b><span>${{ short: 'Fewer, riper, deeper', medium: 'A fair deal for the vine', long: 'More wine, thinner wine' }[k]}</span><small>${Math.round(p.crop * 100)} % crop</small></button>`).join('')}</div>` : '<p class="fine">Too young to prune for fruit. It is growing roots.</p>'}
  <p class="fine">${g.fact}</p>${btn('Pull it out and replant', 'plantlist', b.id, { sub: kr(R.money.plant + R.money.grub) })}</div>`;
}
M.plantlist = m => {
  const s = X.s, b = s.blocks[m.b], price = R.money.plant + (b.grape ? R.money.grub : 0), n = a => Math.round(a * 5), dots = v => `<i role="img" aria-label="${v} of 5">${[1, 2, 3, 4, 5].map(i => `<b class="${i <= v ? 'on' : ''}"></b>`).join('')}</i>`;
  return { title: 'What shall grow here?', cls: 'wide', body: `<p>Block ${b.id + 1}. ${kr(price)}. First small crop in ${Sim.calendar(s) + 2}. You have ${kr(s.money)}.</p><ul class="nursery">${grapesOf(s.siteId).map(k => [k, GRAPES[k]]).sort((a, c) => a[1].ripe - c[1].ripe).map(([k, g]) => { const r = ripens(s.siteId, k); return `<li>${bunch(k)}<div><h3>${g.name} <small>${g.kind === 'white' ? 'white' : 'red'}</small></h3><p>${g.line}</p><div class="feel"><div><span>Ripens here</span><em class="${r < 4 ? 'warn' : ''}">${r ? `${r} years in 10` : 'almost never'}</em></div><div><span>Downy mildew defence${info('piwi', k)}</span>${dots(n(g.rDM))}</div><div><span>Powdery mildew defence</span>${dots(n(g.rPM))}</div><div><span>Rot defence</span>${dots(n(g.rBO))}</div></div>${chips(g.ripeT)}<p class="fine">${g.born}</p>${btn('Plant ' + g.name, 'plant', `${b.id}:${k}`, { off: s.money < price ? 'Not enough money' : '' })}</div></li>`; }).join('')}</ul>` };
};
Object.assign(A, {
  verdict: () => { sfx('win'); open('finale'); },
  nextblock: () => { const l = X.s.blocks.filter(z => z.grape && !z.sold), i = l.findIndex(z => z.id === X.U.sel); X.U.sel = l[(i + 1) % l.length].id; sfx('tap'); },
  block: v => { sfx('tap'); X.U.sel = X.U.sel === +v ? -1 : +v; if (innerWidth < 1060 && X.U.sel >= 0) setTimeout(() => document.querySelector('#dock .blk')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }), 30); },
  cover: v => { sfx('leaf'); X.s.cover = v; }, prune: v => { sfx('leaf'); X.s.blocks[X.U.sel].prune = v; }, plantlist: v => open('plantlist', { b: +v }),
  plant: v => { const [i, g] = v.split(':'), why = Sim.plant(X.s, +i, g); if (why) return say(why); X.U.modal = null; X.U.sel = +i; X.stage?.cheer('wave', '#8fd060'); sfx('pick'); say(`${GRAPES[g].name} is in the ground. Be patient with each other.`); },
  season: () => { const s = X.s; X.U.sel = -1; X.U.modal = null; Flow.toSeason(s); s.news = []; X.U.view = 'field'; sfx('win'); scrollTo(0, 0); },
  work: v => { const s = X.s, b = s.blocks[X.U.sel]; if (!b) return; const why = Sim.work(s, b.id, v); if (why) return say(why); X.stage?.work(v, b.id); sfx(v === 'leaf' || v === 'thin' || v === 'mulch' ? 'leaf' : 'spray'); say({ leaf: 'Snip, snip. The wind finds its way in.', thin: 'You drop more than a quarter of the bunches on the ground. It hurts every time. The rest will be better for it.', water: 'A long drink.', mulch: 'Straw under the vines. The worms approve.', horsetail: 'The vineyard smells like a wet meadow.', willow: 'Bitter brew on every leaf.', whey: 'It smells like a dairy for a day.', sulphur: 'It works. It is also a little quieter in the grass.' }[v]); },
  tree: k => { const s = X.s, w = clamp(s.week, 0, 29), l = TREE_LORE.filter(x => (x.tree ? x.tree === k : true) && (s.phase === 'winter' ? x.w : x.at && w >= x.at[0] && w <= x.at[1])), n = X.U.lore = (X.U.lore ?? -1) + 1; X.stage?.wakeTree(); sfx('leaf'); say(l[n % l.length].t); },
  tomte: () => { const s = X.s, key = s.phase === 'winter' ? 'w' : s.week, r = (s.tomte ??= { n: 0, seen: {} }), y = (r.seen[s.year] ??= []); if (y.includes(key)) return; y.push(key); r.n++; const winter = key === 'w'; if (!winter) s.hands = Math.min(R.hands.cap, s.hands + 1); X.stage?.poof(); sfx('win'); say(winter ? TOMTE.winter : `${TOMTE.found[(r.n - 1) % TOMTE.found.length]} That saves you one hand of work.`, 'tomte'); },
  door: () => { X.stage?.cheer('wave', '#ff9fbd'); sfx('pop'); const d = DOOR[X.s.phase === 'winter' ? 'winter' : 'season']; say(d[X.U.knock = ((X.U.knock ?? -1) + 1) % d.length]); },
  sun: () => { if (X.s.phase === 'winter') { X.U.evening = !X.U.evening; sfx('page'); return; } X.stage?.winkSun(); sfx('pop'); say(SUN[X.U.suns = ((X.U.suns ?? -1) + 1) % SUN.length]); },
  pet: v => { sfx(v === 'cat' ? 'purr' : 'pop'); if (v === 'cat') { X.stage?.love(); X.s.pets = (X.s.pets || 0) + 1; say(PETS.cat[(X.s.pets - 1) % PETS.cat.length], 'cat'); } else if (v === 'sheep') say(PETS.sheep[Math.floor(Math.random() * 3)], 'sheep'); else say(`${CRITTERS[v].name}. ${CRITTERS[v].fact}`, v); },
});

// ---------- the end of the season ----------
Object.assign(A, {
  endseason: () => {
    halt(); const s = X.s, left = s.blocks.filter(b => Sim.bearing(b) && !b.picked);
    if (left.length && !X.U.modal) return open('leftover', { n: left.length });
    const r = Flow.toCellar(s); X.U.modal = null; X.U.view = 'field'; X.U.sel = -1; X.U.moved = r.moved; X.U.lot = 0; scrollTo(0, 0); if (s.phase === 'winter') wintercome();
  },
});
M.leftover = m => ({ title: 'There is still fruit out there', body: `<p>${m.n === 1 ? 'One block is' : m.n + ' blocks are'} unpicked. If you close the season now, the birds and the frost get ${m.n === 1 ? 'it' : 'them'}.</p><div class="row">${btn('Go back', 'close', undefined, { cls: 'big' })}${btn('Leave it to the birds', 'endseason')}</div>` });
export function wintercome() { X.U.view = 'field'; X.U.sel = 0; X.U.blend = null; X.U.stock = null; X.s.blind = false; open('almanac'); }

// ---------- frost ----------
M.frost = m => {
  const s = X.s, p = s.pending;
  if (m.done) return { title: m.done.pc < 8 ? 'Morning, and it is still green' : m.done.pc < 25 ? 'Morning. Some black shoots' : 'Morning. A bad one', art: eventArt(s, 'frost'), x: false, body: `<p>${m.done.lit ? `A hundred small fires burned until five. ` : m.done.mode === 'fire' ? 'Smoke lay over the rows like a blanket. ' : ''}${m.done.young ? 'The young vines were bitten, but they had no crop to lose.' : `You lost about ${m.done.pc} % of the crop.`}</p><p class="fine">Candles warm the air and stir it, which keeps the buds just above freezing point. Smoke from wet straw mostly shades frozen buds from the first sun, so they thaw slowly, and growers disagree about how well it works. A vine also has backup buds, which give a smaller, later crop.</p><div class="row">${btn('Go to bed', 'close', undefined, { cls: 'big' })}</div>` };
  const names = [...p.blocks].sort((a, b) => Sim.cropAge(s.blocks[b]) - Sim.cropAge(s.blocks[a])), pay = m.n * R.frost.candleCost;
  return { title: `${String(p.low).replace('-', '−')} °C tonight`, art: eventArt(s, 'frost'), x: false, body: `<p>The buds are open and the sky is clear. Unprotected vines will lose about ${Math.round(p.hurt * 100)} % of their crop.</p>
  <div class="stepper"><span>Blocks with candles</span>${btn('−', 'candle', -1, { cls: 'round', off: m.n <= 1 ? ' ' : '' })}<b>${m.n} of ${p.blocks.length}</b>${btn('+', 'candle', 1, { cls: 'round', off: m.n >= p.blocks.length ? ' ' : '' })}</div><p class="fine">Lit first: ${names.slice(0, m.n).map(i => GRAPES[s.blocks[i].grape].name).join(', ')}.</p>
  <div class="col">${btn('Light the candles', 'frost', 'candles:' + m.n, { cls: 'big', ic: 'sun', sub: `${kr(pay)}, saves ${Math.round(R.frost.candleSaves * 100)} % of the loss in those rows`, off: s.money < pay ? 'Not enough money' : '' })}${btn('Burn wet straw', 'frost', 'fire', { sub: `${hands(R.frost.fireHands)}, saves ${Math.round(R.frost.fireSaves * 100)} % everywhere`, off: s.hands < R.frost.fireHands ? `Needs ${hands(R.frost.fireHands)}` : '' })}${btn('Pull the duvet over your head', 'frost', 'sleep', { sub: 'Free, for now' })}</div>` };
};
A.candle = v => { const m = X.U.modal; m.n = clamp(m.n + +v, 1, X.s.pending.blocks.length); sfx('tap'); };
A.frost = v => { const s = X.s, m = X.U.modal, order = [...s.pending.blocks].sort((a, b) => Sim.cropAge(s.blocks[b]) - Sim.cropAge(s.blocks[a])), r = Sim.answer(s, v); if (!r) return; m.lit = v.startsWith('candles') ? order.slice(0, m.n) : []; m.done = r; sfx(r.pc < 12 ? 'good' : 'bad'); };

// ---------- happenings ----------
M.happening = m => {
  const s = X.s, h = Sim.HAPPENINGS[m.id];
  if (m.done) return { title: h.title, art: eventArt(s, h.art || m.id), x: false, body: `<p>${esc(m.done)}</p><p class="fact">${esc(h.fact)}</p><div class="row">${btn('On we go', 'close', undefined, { cls: 'big' })}</div>` };
  return { title: h.title, art: eventArt(s, h.art || m.id), x: false, body: `<p>${esc(h.text)}</p><div class="col">${h.choices(s).map(c => btn(esc(c.label), 'choose', c.id, { sub: c.tip, off: c.no || (c.cost > s.money ? 'Not enough money' : (c.hands || 0) > s.hands ? `Needs ${hands(c.hands)}` : '') })).join('')}</div>` };
};
A.choose = v => { const r = Sim.answer(X.s, v); if (r === null) return; X.U.modal.done = r; sfx('good'); };

// ---------- harvest ----------
const SHORT = { fresh: 'Fresh', orange: 'Orange', petnat: 'Pét-nat', sweet: 'Late', rose: 'Rosé', light: 'Light red', classic: 'Classic red', straw: 'Straw', skins: 'On skins', botte: 'Big cask', trad: 'Sparkling', noble: 'Noble rot' };
export function ripeTrack(b, wait) {
  const g = GRAPES[b.grape], pos = r => clamp((r - 0.3) / 1.3 * 100, 0, 100), mine = stylesFor(X.s, b);
  return `<div class="track" role="img" aria-label="Ripeness ${Math.round(b.ripe * 100)} percent">${mine.map(k => { const [lo, hi] = windowOf(k); return `<div class="win"><span>${SHORT[k]}</span><i><b style="left:${pos(lo)}%;width:${pos(hi) - pos(lo)}%"></b></i></div>`; }).join('')}<div class="pin" style="--x:${pos(b.ripe)}"><span>Now</span></div>${wait ? `<div class="pin ghost" style="--x:${pos(b.ripe + wait.ripe)}"><span>+1 week</span></div>` : ''}</div>`;
}
const sg = (n, u, d = 0) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toFixed(d)}${u}`;
export const berryCard = (b, t) => `<div class="taste">${bunch(b.grape, t.word === 'green' ? 'turn' : 'ripe')}<div><p>You pick a berry from the shady side, because the sunny side always lies. It tastes ${t.word}.</p>${chips(t.flavours)}<p>${t.pips}</p></div></div>`;
export const cmpTable = (b, t, w) => `<table class="cmp"><thead><tr><th></th><th>Now</th><th>In a week</th></tr></thead><tbody><tr><th>Sugar${info('oe')}</th><td>${Math.round(b.oe)} °Oe</td><td>${w ? sg(w.oe, '') : '—'}</td></tr><tr><th>Alcohol if dry${info('alc')}</th><td>${t.alc.toFixed(1)} %</td><td>${w ? sg(R.oeToAlc(b.oe + w.oe) - t.alc, '', 1) : '—'}</td></tr><tr><th>Acid${info('ta')}</th><td>${b.ta.toFixed(1)} g/l</td><td>${w ? sg(w.ta, '', 1) : '—'}</td></tr><tr><th>Rot${info('rot')}</th><td>${Math.round(b.bo)} %</td><td>${w ? sg(w.rot, '') : '—'}</td></tr><tr><th>Fruit${info('crop')}</th><td>${Math.round(Sim.cropKg(b))} kg</td><td>${w ? sg(w.kg, '') : '—'}</td></tr></tbody></table>`;
export function vesselOpts(m) {
  const s = X.s, free = freeVessels(s); if (!Object.values(free).some(n => n > 0)) return `<p class="warn">Every tank is full. You can drive to town for one more.</p><div class="row">${['steel', 'barrel'].map(k => btn('Buy ' + SHOP[k].name.toLowerCase(), 'rush', k, { sub: kr(SHOP[k].cost), off: s.money < SHOP[k].cost ? 'Not enough money' : (s.kit[k] || 0) >= SHOP[k].many ? 'No room for more' : '' })).join('')}</div>`;
  return `<div class="opts three">${Object.keys(VESSELS).filter(k => s.kit[k]).map(k => `<button type="button" id="ves-${k}" ${attr('hset', 'vessel:' + k)} aria-pressed="${m.vessel === k}" ${free[k] < 1 ? 'aria-disabled="true"' : ''}>${kitArt(k)}<b>${VESSELS[k].name}</b><span>${VESSELS[k].line}</span><small>${free[k]} free</small></button>`).join('')}</div>`;
}
export const yeastOpts = m => `<div class="opts pair"><button type="button" id="y-wild" ${attr('hset', 'yeast:wild')} aria-pressed="${m.yeast === 'wild'}"><b>Wild</b><span>What already lives on the skins. More depth, more risk, stronger with living soil.</span></button><button type="button" id="y-packet" ${attr('hset', 'yeast:packet')} aria-pressed="${m.yeast === 'packet'}"><b>Packet</b><span>Reliable and tidy. Nobody will call it natural.</span></button></div>`;
export const sortSwitch = (m, b) => `<label class="sw"><input type="checkbox" id="strict" data-i="strict" ${m.strict ? 'checked' : ''}><span>Sort strictly. ${b.bo > 3 ? `Throw out the mouldy bunches, about ${Math.round(Sim.sortLoss(b) * 100)} % of the fruit.` : 'There is hardly any rot, so it costs you almost nothing.'}</span></label>`;
export const wayButtons = (s, any) => `<div class="col">${Sim.pickWays(s).map(z => btn(z.label, 'pick2', z.id, { cls: z.id === 'hands' ? 'big' : '', sub: cost(z.hands, z.cost), off: z.no || (!any ? 'No free tank' : '') })).join('')}</div>`;
M.harvest = m => {
  const s = X.s, b = s.blocks[m.b], g = GRAPES[b.grape];
  if (m.done) { const l = m.done; return { title: `${l.kg} kg in the press`, x: false, art: pressArt(l.grape), body: `<p>${l.lost > 8 ? `You threw away ${l.lost} kg of mouldy grapes, and your hands are sticky to the elbow. ` : 'Clean bunches, sticky hands, wasps everywhere. '}That makes ${l.litres} litres of ${noun(l.style)} in ${VESSELS[l.vessel].name.toLowerCase().replace(/^/, l.vessel === 'barrel' || l.vessel === 'amphora' ? 'an ' : 'a ').replace('a old', 'an old').replace('an clay', 'a clay')}, at ${l.oe} °Oe and ${l.ta0.toFixed(1)} g/l of acid.</p><p>${l.yeast === 'wild' ? 'The yeast from the skins is already looking around.' : 'You sprinkle in the packet yeast. It gets to work without asking questions.'}</p><div class="row">${btn('Back to the rows', 'close', undefined, { cls: 'big' })}</div>` }; }
  if (!m.full && H.present(s, 'block:' + m.b)) return harvestWalk(m);
  const t = Sim.tasteBerry(s, b), w = Sim.ifYouWait(s, b), any = Object.values(freeVessels(s)).some(n => n > 0), styles = stylesFor(s, b), batch = { grape: b.grape, oe: Math.round(b.oe), rot: b.bo / 100 * (m.strict ? 0.12 : 1), rot0: b.bo / 100 };
  const fit = k => { const [lo, hi] = windowOf(k), no = canStyle(batch, k); return no ? [no, 'bad'] : b.ripe < lo - 0.12 ? ['Far too early', 'bad'] : b.ripe < lo ? ['A little early', 'mid'] : b.ripe > hi + 0.12 ? ['Too late for this', 'bad'] : b.ripe > hi ? ['Just past its best', 'mid'] : ['Right on time', 'ok']; };
  return { title: `Tasting the ${g.name}`, cls: 'wide', body: `${berryCard(b, t)}
  <div class="two">${cmpTable(b, t, w)}<div><h4>Best moment for each style${info('ripe')}</h4>${ripeTrack(b, w)}</div></div>${blockHelp(b)}
  <h4>What will it become?</h4><div class="opts sty">${styles.map(k => { const [f, c] = fit(k); return `<button type="button" id="sty-${k}" ${attr('hset', 'style:' + k)} aria-pressed="${m.style === k}" ${canStyle(batch, k) ? 'aria-disabled="true"' : ''}${taught(s, k) ? ' class="local"' : ''}>${taught(s, k) ? '<i class="tagl">The local way</i>' : ''}<b>${STYLES[k].name}</b><span>${STYLES[k].line}</span><small class="${c}">${f}</small></button>`; }).join('')}</div>${about([...styles.filter(k => TECHTERM[k]).map(k => TECHTERM[k]), ...(g.kind === 'white' ? ['skins', 'petnat'] : ['bunch', 'petnat'])])}
  <h4>Where will it ferment?${info('vessel')}</h4>${vesselOpts(m)}
  <h4>Yeast${info('yeast')}</h4>${yeastOpts(m)}
  ${sortSwitch(m, b)}
  ${wayButtons(s, any)}` };
};
Object.assign(A, {
  harvest: v => { const s = X.s, b = s.blocks[+v], g = GRAPES[b.grape], free = freeVessels(s), st = stylesFor(s, b).filter(k => !canStyle({ grape: b.grape, oe: b.oe, rot: b.bo / 100 * 0.12, rot0: b.bo / 100 }, k)); const best = st.map(k => { const [lo, hi] = windowOf(k); return [k, Math.abs(b.ripe - (lo + hi) / 2)]; }).sort((a, c) => a[1] - c[1])[0][0]; open('harvest', { b: +v, strict: true, style: best, vessel: Object.keys(free).find(k => free[k] > 0), yeast: 'wild', full: H.aid(s).free === s.year && H.aid(s).solo ? 1 : 0 }); },
  hset: v => { const [k, x] = v.split(':'); X.U.modal[k] = x; sfx('tap'); }, rush: v => { const w = Sim.buy(X.s, v); if (w) return say(w); X.U.modal.vessel = v; sfx('coin'); },
  pick2: v => { const s = X.s, m = X.U.modal, b = Sim.pick(s, m.b, v, m.strict); if (!b) return; const l = makeLot(s, b, m); m.done = { ...l, kg: b.kg, lost: b.lost }; X.U.fresh = true; X.stage?.cheer('pick', GRAPES[s.blocks[m.b].grape].skin); sfx('pick'); },
});
IN.strict = (v, _, el) => { X.U.modal.strict = el.checked; };
