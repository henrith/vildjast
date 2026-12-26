// The shop, the field book, the year's almanac, the blind tasting and the final reckoning.
import { X, A, IN, V, M, btn, meter, attr, open, say, starRow, icon, esc, kr } from './app.js';
import { R, clamp, stream, fame } from './rules.js';
import { SITES, GRAPES, SHOP, CRITTERS, critterHere, tag } from './world.js';
import * as Sim from './sim.js';
import { cardStrips } from './post_ui.js';
import * as Flow from './flow.js';
import { WINES, urlOf, TYPES } from './wines.js';
import { hasPhoto, bagged, real, fetchReal, CREDIT, look } from './photos.js';
import { bunch, critter, kitArt, glass, GLASS, portrait, bottleArt, wineColour, svg } from './art.js';
import { chips, guide, first } from './field.js';
import { WINTER } from './road_ui.js';
import { clockRow } from './cellar_ui.js';
import { BOOK, SOURCES, LETTERS } from './notes.js';
import { sfx, playWine } from './audio.js';
import { PLAYERS, SMALL, DEED } from './sounds.js';
import { TERMS, GROUPS } from './nerd.js';
import { layers, readTerm, infoOn, setInfo } from './info.js';
import { handLog } from './help_ui.js';
import { BUYERS } from './buyers.js';
import { heard } from './talk.js';
import { PLACES } from './places.js';
import { pic } from './packs.js';
import { Voice } from './voice.js';
const named = l => l.map(([t, by, lic, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>, ${esc(by)}. ${DEED[lic] ? `<a href="${DEED[lic]}" target="_blank" rel="noopener">${esc(lic)}</a>` : 'Public domain'}</li>`).join('');

V.shop = () => {
  const s = X.s, cnt = k => s.kit[k] || 0;
  return `<div class="hd2"><h1>The village shop</h1><p>Open when Ulla feels like it. You have ${kr(s.money)}, and next winter will cost ${kr(R.money.yearly + R.money.perBlock * s.blocks.filter(b => b.grape).length)}.</p></div><ul class="goods">${Object.entries(SHOP).map(z => [...z, z[1].many ? cnt(z[0]) >= z[1].many : cnt(z[0])]).sort((a, b) => !!a[2] - !!b[2]).map(([k, g, full]) => { return `<li class="${full ? 'own' : ''}">${kitArt(k)}<div><h3>${g.name}</h3><p>${g.line}</p>${full ? `<p class="new">${g.many ? `You have ${cnt(k)}, and no room for more.` : 'Yours.'}</p>` : btn(g.yearly ? 'Hire for a year' : 'Buy', 'buy', k, { sub: kr(g.cost) + (g.many && cnt(k) ? `, you have ${cnt(k)}` : ''), off: s.money < g.cost ? `${kr(g.cost)}, more than you have` : '' })}</div></li>`; }).join('')}</ul>`;
};
A.buy = k => { const why = Sim.buy(X.s, k); if (why) return say(why); sfx('coin'); say({ nets: 'White nets, folded like sails.', station: 'It beeps when it is about to rain. You were going to notice, but still.', kestrel: 'You nail it to a pole and wait.', hotel: 'Check-in is from three o\'clock.', sheep: 'Their names are Gunilla, Bengt and Little My.', compost: 'It steams on cold mornings.', tank: 'The first drop makes a sound like a coin.', steel: 'It hums when you knock on it.', barrel: 'It has held Chardonnay, and it remembers.', amphora: 'It took two people and one bad word to get it down the stairs.', room: 'You passed the test on the alcohol act. The certificate hangs a little crooked.', apprentice: 'Elsa arrives with her own secateurs and opinions about yours.' }[k], k === 'sheep' ? 'sheep' : ''); };

// ---------- field book ----------
const TABS = [['basics', 'Rules'], ['words', 'Glossary'], ['heard', 'Heard at the bar'], ['places', 'Addresses'], ['grapes', 'Grapes'], ['animals', 'Animals'], ['wines', 'Real wines'], ['wishes', 'Wishes'], ['past', 'Past years'], ['real', 'What is real']];
// your own best lines, and every true thing people have told you over a glass
function heardAtTheBar(s) {
  const L = s.lines || [], H = heard(s), n = H.reduce((a, o) => a + o.facts.length, 0), who = id => BUYERS[id]?.name || 'Somebody';
  return `<div class="prose"><section><h2>Your best lines</h2>${L.length ? `<ul class="said">${L.slice(0, 12).map(l => `<li><blockquote>“${esc(l.text)}”</blockquote><p class="fine">To ${who(l.who)}, about ${esc(l.wine)} ${l.y}. They may quote it back at you.</p></li>`).join('')}</ul>` : `<p>${Voice.state() === 'off' ? 'Nothing here yet.' : 'Nothing here yet. When you say something of your own that lands with a buyer, it is written down here.'}</p>`}</section><section><h2>What people told you</h2>${H.length ? `<p>${n} things learned over a glass. Every one of them is true.</p>${H.map(o => `<h3>${who(o.id)}</h3><ul>${o.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`).join('')}` : '<p>Nothing yet. Pour somebody a glass, and listen.</p>'}</section></div>`;
}
// every bar, kitchen and shop in the game, as you would write them down for a friend who is going there
const REGIONS = [['Skåne', ['majken', 'rune', 'sami', 'britt', 'gorel']], ['Stockholm and Göteborg', ['elis', 'noor', 'tilda']], ['Copenhagen', ['asger']], ['Moravia and Vienna', ['ondrej', 'bohus', 'fanny']], ['Slovenia and the Croatian coast', ['luka', 'nives', 'duje']], ['Piemonte', ['carlo', 'beatrice']], ['Catalonia', ['jordi', 'nuria']], ['Alsace and Champagne', ['theo', 'solange', 'madeleine', 'anselme']], ['Tokyo', ['haruka']]];
function addresses(s) {
  const been = id => s.buyers[id]?.visits || 0, all = REGIONS.flatMap(r => r[1]).filter(id => PLACES[id]), n = all.filter(been).length;
  return `<div class="wordhead"><p>Every place on this list is real, and we would like you to go there. The people you meet behind the bar in this game are made up, and so are their opinions. ${n ? `You have poured at ${n} of ${all.length}.` : `There are ${all.length} of them, and you have not poured at any yet.`} Look up the opening hours before you travel. Good places close, move and take holidays.</p></div>${REGIONS.map(([t, ids]) => { const l = ids.filter(id => PLACES[id]); return l.length ? `<h2 class="reg">${t}</h2><ul class="places">${l.map(id => { const b = BUYERS[id], p = PLACES[id]; return `<li${been(id) ? ' class="been"' : ''}><img ${pic('rooms', id, 600, 400)} alt="" decoding="async"><div><h3>${b.place}</h3><p class="kind">${b.kind}, ${b.town}</p><p>${p.about}</p><p class="fine">${icon('pin')}<span>${p.address}${p.web ? `. <a href="${p.web}" target="_blank" rel="noopener">Their own page</a>` : ''}</span></p>${been(id) ? `<p class="stamp">${s.buyers[id].bought ? `${s.buyers[id].bought} of your bottles are here` : 'You have been here'}</p>` : ''}</div></li>`; }).join('')}</ul>` : ''; }).join('')}`;
}
V.book = () => {
  const s = X.s, t = s.road && X.U.book === 'wishes' ? 'basics' : X.U.book || 'basics', sec = a => a.map(([h, ps]) => `<section><h2>${h}</h2>${ps.map(p => `<p>${esc(p)}</p>`).join('')}</section>`).join('');
  const body = {
    basics: () => `<div class="prose">${sec(BOOK.basics.sections())}</div>`,
    words: () => { const f = X.U.wg || 'vines', keys = Object.keys(TERMS), n = keys.filter(readTerm).length; return `<div class="wordhead"><p>Everything behind the small i’s, and where the nerd notes come from. You have opened ${n} of ${keys.length} of them out in the game.</p><label class="sw"><input type="checkbox" id="infosw" data-i="infosw" ${infoOn() ? 'checked' : ''}><span>Show the small i’s</span></label></div><div class="sites small" role="group" aria-label="Subject">${Object.entries(GROUPS).map(([k, t]) => `<button type="button" id="wg-${k}" ${attr('wg', k)} aria-pressed="${f === k}"><b>${t}</b></button>`).join('')}</div><div class="words">${keys.filter(k => TERMS[k].g === f).sort((a, b) => TERMS[a].t.localeCompare(TERMS[b].t)).map(k => `<article>${layers(k)}</article>`).join('')}</div>`; },
    real: () => `<div class="prose">${sec(BOOK.real.sections())}${PLAYERS.length ? `<section><h2>Who is playing</h2><p>Everything you hear was recorded by somebody. We have shortened the pieces and put a room around them. Thank you, all of you.</p><ul>${named(PLAYERS)}</ul><details><summary>Rooms, rain, dogs, doors and corks</summary><ul>${named(SMALL)}</ul></details><p class="fine">None of them endorses the game, and neither does the United States Department of Defense, whose bands play rather a lot of it.</p></section>` : ''}<section><h2>Sources</h2><ul>${SOURCES.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul></section></div>`,
    heard: () => heardAtTheBar(s),
    places: () => addresses(s),
    grapes: () => `<ul class="nursery">${Object.entries(GRAPES).map(([k, g]) => `<li>${bunch(k)}<div><h3>${g.name} <small>${g.kind}</small></h3><p>${g.line}</p><p class="fine">${g.born} ${g.fact}</p><p class="lbl">Fresh, just ripe, very ripe</p>${chips(g.fresh)}${chips(g.ripeT)}${chips(g.over)}</div></li>`).join('')}</ul>`,
    animals: () => `<ul class="album">${Object.entries(CRITTERS).filter(([k]) => s.critters[k] || s.road?.zoo?.[k] || critterHere(k, Sim.landOf(s))).map(([k, c]) => !s.critters[k] && s.road?.zoo?.[k] ? `<li>${critter(k)}<h3>${c.name}</h3><p>${c.fact}</p><p class="fine">Met in ${SITES.find(z => z.id === s.road.zoo[k]).name}.</p></li>` : s.critters[k] ? `<li>${critter(k)}<h3>${c.name}</h3><p>${c.fact}</p><p class="fine">${c.perk} Here since ${s.critters[k]}.</p></li>` : `<li class="shade">${critter(k)}<h3>Not here yet</h3><p>${c.when}</p></li>`).join('')}${s.tomte?.n ? `<li>${critter('tomte')}<h3>The tomte</h3><p>Every old Swedish farm had one, a small grey caretaker who looked after animals and tools. In Skåne he is called nisse. On Christmas Eve he wants porridge with butter on top, where he can see it.${Sim.landOf(s) === 'se' ? '' : ' Nobody remembers packing this one. He says he came with the car.'}</p><p class="fine">Found ${s.tomte.n} ${s.tomte.n === 1 ? 'time' : 'times'}.</p></li>` : `<li class="shade">${critter('tomte')}<h3>Someone else</h3><p>Who keeps sweeping the yard? Look out for a red hat, three times a season.</p></li>`}</ul>`,
    wines: () => { const f = X.U.wf || 'all', list = WINES.filter(w => f === 'all' || (f === 'se' ? w.se : w.type === f)); return `<p>Real bottles with Systembolaget's own taste clocks. Your wines are compared with these.</p><p class="fine">${list.some(hasPhoto) ? 'The photos are Systembolaget’s too. They sell the wines, and have nothing to do with the game.' : 'The bottles here are painted stand-ins. The links lead to the real ones at Systembolaget.'}</p><div class="sites small" role="group" aria-label="Filter">${[['all', 'All'], ['se', 'Swedish'], ...Object.entries(TYPES)].map(([k, n]) => `<button type="button" id="wf-${k}" ${attr('wf', k)} aria-pressed="${f === k}"><b>${n}</b></button>`).join('')}</div><ul class="cellarlist">${list.map(w => `<li>${real(w, '', 100)}<div><h3>${esc(w.name)} <small>${w.year || ''}</small></h3><p>${esc(w.maker)}, ${esc(w.from)}. ${esc(w.note)}</p><div class="bars">${['Sweetness', 'Body', 'Acidity', 'Grip'].map((n, i) => `<span>${n}<i><b style="width:${w.c[i] / 12 * 100}%"></b></i>${w.c[i]}</span>`).join('')}</div><p class="fine">${w.price} kr, ${w.ml / 10} cl, ${w.alc} %. ${w.tags.slice(0, 5).map(tag).join(', ')}. <a href="${urlOf(w)}" target="_blank" rel="noopener">Systembolaget</a></p></div></li>`).join('')}</ul>`; },
    wishes: () => `<p>Birgitta sends a postcard when you manage one of these, with money in it.${Object.keys(s.wishes).length ? ' Turn one over to read what you did.' : ''}</p><ul class="wishes">${Object.entries(Flow.WISHES).map(([k, w]) => (s.wishes[k] ? `<li class="done">${cardStrips([k], 'b')}</li>` : `<li>${icon('post')}<div><b>${w.t}</b><p>${w.d}</p><small>${kr(w.money)}, +${w.rep} reputation</small></div></li>`)).join('')}</ul>`,
    past: () => s.history.length ? [...s.history].reverse().map(h => `<section class="past"><h2>${h.year}, ${h.word}</h2>${strip(h)}<ul>${h.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${h.hand ? `<h3>From Jonte’s logbook</h3>${handLog(h.hand)}` : ''}</section>`).join('') + ledger() : '<p>Nothing written yet. Come back after your first harvest.</p>',
  }[t]();
  return `<div class="hd2 hd3"><h1>Field book</h1><claude-share></claude-share></div><div class="sites" role="group" aria-label="Chapters">${TABS.filter(([k]) => k !== 'wishes' || !X.s?.road).map(([k, n]) => `<button type="button" id="bt-${k}" ${attr('chap', k)} aria-pressed="${t === k}"><b>${n}</b></button>`).join('')}</div>${body}`;
};
A.chap = v => { sfx('page'); X.U.book = v; }; A.wg = v => { X.U.wg = v; sfx('page'); }; IN.infosw = (v, _, el) => setInfo(el.checked); A.wf = v => { X.U.wf = v; sfx('tap'); }; A.wishes = () => { X.U.view = 'book'; X.U.book = 'wishes'; sfx('page'); scrollTo(0, 0); };
function ledger() { const y = {}; for (const b of X.s.books) (y[b.y] ??= []).push(b); return `<section class="past"><h2>Money</h2>${Object.entries(y).reverse().map(([k, l]) => `<h3>${k}</h3><table class="led"><tbody>${l.map(b => `<tr><td>${esc(b.what)}</td><td>${b.n > 0 ? '+' : '−'}${kr(Math.abs(b.n))}</td></tr>`).join('')}</tbody></table>`).join('')}</section>`; }
// thirty weeks at a glance: warmth above, rain below
function strip(h) {
  const n = h.strip.length, w = 100 / n;
  return `<figure class="strip"><div role="img" aria-label="Weekly temperature and rain, April to October ${h.year}">${h.strip.map(([t, r]) => `<i><b style="height:${clamp(t / 25 * 100, 4, 100)}%;background:${t > 19 ? '#ff7f56' : t > 14 ? '#ffb338' : t > 9 ? '#ffdc7a' : '#9fd0ea'}"></b><u style="height:${clamp(r / 60 * 100, 0, 100)}%"></u></i>`).join('')}</div><figcaption><span>April</span><span>July</span><span>October</span></figcaption><p class="fine">Bars up are warmth, bars down are rain. ${h.gdd} degree days and ${h.rain} mm in all.</p></figure>`;
}

// ---------- the year in review ----------
M.almanac = () => {
  const s = X.s, h = s.history[s.history.length - 1], moved = s.movedIn || [], l = s.road ? WINTER[s.siteId] : LETTERS[Math.min(9, s.year)];
  return { title: `${h.year} was ${/^[aeiou]/.test(h.word) ? 'an' : 'a'} ${h.word} year`, cls: 'wide', x: false, body: `${strip(h)}
  ${s.road?.sent ? `<p class="warn">The purse was empty, so Birgitta sent ${kr(s.road.sent)}. Inside the envelope there is also a list of things she thinks you should have done.</p>` : ''}${s.rescued ? `<p class="warn">The winter bills were bigger than the wallet.${s.rescued.loan ? ` The village bank lent you ${kr(R.money.loan)}, and expects ${kr(R.money.loanBack)} back.` : ''}${s.rescued.sold ? ` Evert next door bought ${s.rescued.sold === 1 ? 'a block' : s.rescued.sold + ' blocks'} from you for ${kr(R.money.evert)}${s.rescued.sold === 1 ? '. It' : ' each. They'} will be yellow by May.` : ''}${s.rescued.forgiven ? ` The last ${kr(s.rescued.forgiven)} you owed, the village decided to forget.` : ''}</p>` : ''}
  <div class="two"><div><h4>What happened</h4><ul class="rows plainrows">${h.log.length ? h.log.slice(0, 7).map(x => `<li>${esc(x)}</li>`).join('') : '<li>Remarkably little. Enjoy it.</li>'}${h.left ? `<li>${h.left} ${h.left === 1 ? 'block was' : 'blocks were'} left to the birds.</li>` : ''}</ul></div>
  <div>${moved.length ? `<h4>Moved in</h4><ul class="moved">${moved.map(k => `<li>${critter(k)}<div><b>${CRITTERS[k].name}</b><p>${CRITTERS[k].perk} ${CRITTERS[k].fact}</p></div></li>`).join('')}</ul>` : `<h4>Living soil ${Math.round(s.soil)}</h4><p>${s.soil < 40 ? 'Nobody new has moved in. Flowers or clover between the rows, compost, and no sulphur would help.' : 'The ground smells of mushrooms after rain. That is the good stuff.'}</p>`}</div></div>
  <div class="bubble">${portrait(guide(), 'happy')}<div>${l.map(x => `<p>${esc(x)}</p>`).join('')}</div></div>${s.post?.length ? cardStrips(s.post, 'a') : ''}<div class="row">${btn('Down to the cellar', 'almgo', undefined, { cls: 'big', ic: 'bottle' })}</div>` };
};
A.almgo = () => { X.U.modal = null; X.U.view = X.s.lots.some(l => !l.done && l.left > 4) ? 'cellar' : 'field'; scrollTo(0, 0); };

// ---------- blind tasting ----------
A.blind = () => {
  // what you have not had before comes first
  const s = X.s, r = stream(s.seed, 'blind', s.year), had = s.bagged || [], rank = w => +had.includes(w.nr), pool = r.shuffle(WINES).sort((a, b) => rank(a) - rank(b)), rounds = [];
  for (const w of pool) { if (rounds.length === 3) break; if (rounds.some(q => q.w.type === w.type)) continue; const like = d => WINES.filter(x => x !== w && x.c.reduce((a, v, i) => a + Math.abs(v - w.c[i]), 0) >= d && glassLike(x, w)), l3 = like(3), far = r.shuffle(l3.length > 1 ? l3 : like(2)).slice(0, 2); if (far.length === 2) rounds.push({ w, opts: r.shuffle([w, ...far]) }); }
  s.blind = true; s.bagged = [...had, ...rounds.map(q => q.w.nr)].slice(-40); fetchReal(rounds.map(q => q.w)); open('blind', { rounds, i: 0, right: 0 });
};
const FAMILY = { white: 'pale', sweet: 'pale', petnat: 'pale', sparkling: 'pale', orange: 'pale', rose: 'pink', red: 'red' }, glassLike = (a, b) => fizzy(a) === fizzy(b) && FAMILY[a.type] === FAMILY[b.type] || FAMILY[b.type] === 'pink', fizzy = w => w.type === 'sparkling' || w.type === 'petnat';
M.blind = m => {
  const q = m.rounds[m.i];
  if (!q) { return { title: `${m.right} of ${m.rounds.length} right`, x: false, body: `<div class="bubble">${portrait(guide(), m.right > 1 ? 'happy' : 'think')}<div><p>${['“You were drinking with your eyes. Everybody does at first.”', '“One. That is one more than my brother ever got.”', '“Two! Careful, people will start asking you about wine at parties.”', '“All three. I am hiding the labels better next year.”'][m.right]}</p></div></div><ul class="unbagged">${m.rounds.map((x, i) => `<li>${real(x.w)}<b>${esc(x.w.name)}</b><small>${esc(x.w.maker)}</small>${icon(x.opts[m.got?.[i]] === x.w ? 'check' : 'close')}</li>`).join('')}</ul><p>${m.right ? `+${m.right * 2} reputation.` : 'You learned something, which is worth more.'}</p><div class="row">${btn('Walk home in the snow', 'close', undefined, { cls: 'big' })}</div>` }; }
  const w = q.w;
  return { title: `Paper bag number ${m.i + 1}`, x: false, body: `<div class="two bl">${bagged(w, m.i + 1, m.ans !== undefined, glass(GLASS[w.type], { fizz: w.type === 'sparkling' || w.type === 'petnat' }))}<div>${clockRow(w.c)}<p>You smell ${w.tags.slice(0, 4).map(tag).join(', ').replace(/, ([^,]*)$/, ' and $1')}. ${w.alc} per cent.</p></div></div>
  ${m.ans === undefined ? `<h4>Which one is it?</h4><div class="col">${q.opts.map((o, i) => btn(`${esc(o.name)}`, 'guess', i, { sub: `${TYPES[o.type]}, ${esc(o.from)}. ${o.price} kr` })).join('')}</div>` : `<p class="${q.opts[m.ans] === w ? 'new' : 'warn'}">${q.opts[m.ans] === w ? 'Right!' : `No, that one has body ${q.opts[m.ans].c[1]}, acidity ${q.opts[m.ans].c[2]} and grip ${q.opts[m.ans].c[3]}.`} It is ${esc(w.name)} from ${esc(w.maker)}, ${esc(w.from)}.</p><p class="fact">${esc(w.note)} ${look(w)}</p>${hasPhoto(w) ? `<p class="fine">${CREDIT}</p>` : ''}<div class="row">${btn(m.i < m.rounds.length - 1 ? 'Next bag' : 'Put them side by side', 'nextbag', undefined, { cls: 'big' })}</div>`}` };
};
A.guess = i => { const m = X.U.modal, q = m.rounds[m.i]; m.ans = +i; (m.got ??= [])[m.i] = +i; if (q.opts[+i] === q.w) { m.right++; sfx('good'); } else sfx('bad'); };
A.nextbag = () => { const m = X.U.modal; m.i++; m.ans = undefined; if (!m.rounds[m.i]) { fame(X.s, m.right * 2); sfx(m.right > 1 ? 'win' : 'pop'); } else sfx('cork'); };

// ---------- the seventh vintage ----------
M.finale = () => {
  const s = X.s, f = Flow.finale(s), top = [...s.cuvees].sort((a, b) => b.score - a.score)[0], st = SITES.find(x => x.id === s.siteId);
  return { title: f.rank[0], cls: 'wide', x: false, body: `<div class="two"><div class="pf2">${top ? bottleArt({ type: top.type, colour: wineColour(top.p), label: top.label, name: top.name, year: top.year, grape: top.grapes[0][0] }) : portrait(guide(), 'happy')}</div><div><p class="score big"><b>${f.total}</b> of 100</p><p>${f.rank[1]}</p><div class="meters">${Object.entries(f.parts).map(([k, v], i) => meter(k, v, { col: ['#e0507a', '#4fa648', '#e8b22c', '#8c5aa8'][i], text: v })).join('')}</div><p>${top ? `Your best bottle was ${esc(f.best)}, at ${f.bestScore} points.` : ''} ${f.pets === 1 ? 'One kind of animal lives' : `${f.pets} kinds of animals live`} here now, and ${Object.keys(s.wishes).length} of ${first()}'s postcards are on the fridge.</p></div></div>
  <p class="fine">Wine is your best bottle of each vintage, averaged. Land is living soil and its animals. Purse is money after debt. Friends is every heart you earned.</p><p class="code">Plot: ${st.name}. Weather code: <b>${esc(s.seed)}</b></p><p class="fine">Give the plot and the code to a friend, and they get exactly your seven years of weather.</p><claude-share></claude-share><div class="row">${btn('Keep the lease and carry on', 'keepon', undefined, { cls: 'big' })}${btn('Start somewhere new', 'pick')}${btn('Not yet, back to the cellar', 'close')}</div>` };
};
A.keepon = () => { X.s.finished = true; X.U.modal = null; X.U.view = 'field'; sfx('win'); say('The lease is yours for as long as your knees hold.'); };
