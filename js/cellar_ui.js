// Fermentation check-ins, blending with live comparisons, labels and the first pour.
import { X, A, IN, V, M, btn, meter, attr, open, say, patch, render, save, starRow, icon, esc, kr, G, info } from './app.js';
import { R, clamp, stream } from './rules.js';
import { GRAPES, tag } from './world.js';
import * as Sim from './sim.js';
import * as C from './cellar.js';
import { WINES, urlOf, TYPES, CLOCKS } from './wines.js';
import * as Flow from './flow.js';
import { tankArt, glass, wineColour, bottleArt, clock, bunch, GLASS, LABEL_BG, LABEL_FONT, LABEL_SHAPE, LABEL_ART, labelArt, portrait } from './art.js';
import { SHAPES } from './labels.js';
import { chips, wintercome, guide, first } from './field.js';
import { NAMES, TEND } from './notes.js';
import { sfx, playWine } from './audio.js';
import { scene, micro } from './cave.js';
import { onTable } from './road_ui.js';
import { tankNose, cues, slip, helpers, storyButton, practiceCard, about } from './help_ui.js';

export const CLOCKCOL = ['#f0a92c', '#8c5aa8', '#4fa648', '#c9503f'];
export const clockRow = (c, ghost) => `<div class="clocks">${CLOCKS.map((n, i) => clock(n, c[i], { col: CLOCKCOL[i], ghost: ghost ? ghost[i] : null, small: info(['sweet', 'body', 'acid', 'grip'][i]) })).join('')}</div>`;
export const partMeters = P => `<div class="meters">${[['Fruit', 'fruit', '#e0507a'], ['Balance', 'balance', '#e8b22c'], ['Cleanliness', 'clean', '#3f9fd8'], ['Depth', 'depth', '#8c5aa8']].map(([n, k, col]) => meter(n, P[k], { col, text: P[k], i: k })).join('')}</div>`;

// ---------- fermentation ----------
V.ferment = () => {
  const s = X.s, todo = s.lots.filter(l => l.f.stage < 3), all = s.lots.filter(l => l.year === Sim.calendar(s));
  const stage = todo.length ? Math.min(...todo.map(l => l.f.stage)) : 3, round = todo.filter(l => l.f.stage === stage), l = round.find(x => x.id === X.U.tank) || round.find(off) || round[0], calm = round.filter(x => x !== l && !off(x));
  if (!l) return `<h1>The cellar is quiet</h1>${btn('Winter', 'towinter', undefined, { cls: 'big', ic: 'next' })}`;
  const cue = cues(l), party = C.party(l), months = ['October', 'November', 'December'][stage];
  return `<div class="hd2"><div><h1>${C.STAGES3[stage]}</h1><p>${months}. ${['The juice has started to tick. Go round with a torch and put your nose over every tank.', 'Everything is moving. This is when things go right or wrong.', 'The loud part is over. What happens now happens slowly.'][stage]}</p></div></div>
  <div class="lots" role="list">${all.map(x => `<span role="listitem"><button type="button" id="tk-${x.id}" class="lot ${x === l ? 'on' : ''} ${x.f.stage > stage ? 'done' : ''}" ${attr('tank', x.id)} ${x.f.stage > stage ? 'disabled' : ''} aria-pressed="${x === l}">${bunch(x.grape)}<b>${x.name}</b><small>${x.f.stage > stage ? 'Done' : off(x) ? '<u>Smells of something</u>' : 'Smells clean'}</small></button></span>`).join('')}</div>
  <div class="ferm"><div class="vat">${G.on ? scene(l.id) : tankArt(l, party, l.vessel)}</div>
  <div><h2>${l.name}, ${C.noun(l.style)}</h2><p class="fine">${l.litres} litres in ${C.VESSELS[l.vessel].name.toLowerCase()}, ${l.yeast === 'wild' ? 'wild yeast' : 'packet yeast'}, ${l.oe} °Oe, ${l.ta0.toFixed(1)} g/l acid${l.style === 'straw' ? `. It hung in the attic until the new year, so its ${months} is really ${['January', 'February', 'March'][stage]}.` : ''}</p>
  ${X.U.tended ? `<p class="new" aria-live="polite">${esc(X.U.tended)}</p>` : ''}
  ${tankNose(l)}${slip(l)}
  <h3 class="do">What will you do?</h3>
  <div class="acts">${Object.entries(C.ACTS).map(([k, a]) => btn(a.name, 'tend', k, { cls: cue[k] ? 'cue' : '', sub: `${cue[k] ? `<u>${cue[k]}.</u> ` : ''}${a.line}`, ic: { leave: 'check', stir: 'hand', cool: 'flake', warm: 'sun', top: 'drop', so2: 'sulphur' }[k] })).join('')}</div>${about(stage === 2 ? ['malo', 'so2', 'lees'] : ['punch', 'so2', 'lees'])}${!off(l) && round.filter(x => !off(x)).length > 1 ? btn(`Routine round for the ${round.filter(x => !off(x)).length} clean tanks`, 'rounds', undefined, { ic: 'skip', sub: stage < 2 && round.some(x => !off(x) && routine(x) === 'stir') ? 'Punch down what lies on skins, leave the rest alone' : 'Leave them all alone' }) : calm.length ? `<p class="fine">${calm.length === 1 ? 'One other tank smells' : `${calm.length} other tanks smell`} clean. This one first.</p>` : ''}</div>${micro(l)}</div>${helpers(l)}`;
};
// most tanks behave most weeks. Those can be done in one go, the way you would in real life
const off = l => C.smell(l)[0].k !== 'fine', routine = l => (l.f.stage < 2 && C.onSkins(l.style) && l.style !== 'light' ? 'stir' : 'leave');
A.tank = id => { X.U.tank = id; sfx('tap'); };
A.rounds = () => {
  const s = X.s, todo = s.lots.filter(l => l.f.stage < 3), stage = Math.min(...todo.map(l => l.f.stage)), list = todo.filter(l => l.f.stage === stage && !off(l)), n = list.filter(l => routine(l) === 'stir').length;
  for (const l of list) C.tend(s, l, routine(l)); X.U.tank = null; X.U.tended = `${n ? `You punch down ${n === 1 ? 'one tank' : `${n} tanks`}` : 'You walk past every tank with a torch'}${n && list.length > n ? ', nod at the rest' : ''} and go to bed early.`; sfx('bubble'); if (!s.lots.some(x => x.f.stage < 3)) A.towinter();
};
A.tend = act => {
  const s = X.s, todo = s.lots.filter(l => l.f.stage < 3), stage = Math.min(...todo.map(l => l.f.stage)), now = todo.filter(x => x.f.stage === stage), l = now.find(x => x.id === X.U.tank) || now.find(off) || now[0], f0 = { ...l.f };
  C.tend(s, l, act); const f = l.f, d = [];
  if (f.settled === stage) d.push('You found the cause, and the tank settles.'); else if (f.stink > f0.stink + 6 && f.stink > 22) d.push('The struck-match smell is stronger.'); if (f.va > f0.va + 6 && f.va > 15) d.push('There is more vinegar in the air than before.'); if (f.yeast < f0.yeast - 10 && f.yeast < 56) d.push('The bubbling has slowed.'); if (f.mouse > f0.mouse + 5 && f.mouse > 14) d.push('Something mousy is stirring.');
  X.U.tended = `${l.name}: ${TEND[act]} ${d.join(' ') || (C.smell(l)[0].k === 'fine' ? 'It smells of bread and fruit.' : 'No worse, but something is still off.')}`; sfx('bubble');
  if (!s.lots.some(x => x.f.stage < 3)) A.towinter();
};
A.towinter = () => { X.U.tended = ''; Flow.toWinter(X.s); wintercome(); scrollTo(0, 0); };

// ---------- the cellar in winter ----------
const ready = () => X.s.lots.filter(l => !l.done && l.left > 0 && l.p);
const parts = () => ready().filter(l => (X.U.blend?.[l.id] || 0) > 0).map(l => ({ lot: l, share: Math.min(l.left, X.U.blend[l.id]) }));
V.cellar = () => {
  const s = X.s, lots = ready(); X.U.blend ??= {}; if (lots.length && !parts().length) X.U.blend[lots[0].id] = Math.floor(lots[0].left);
  return `${G.on ? scene('quiet') : ''}<div class="hd2"><h1>The cellar</h1><p>${lots.length ? 'Slide in as much as you like from each tank. The big glass changes as you pour.' + info('blend') : 'Every tank is empty and clean. What you made is on the shelf below.'}</p></div>
  ${lots.length ? `<div class="blend"><div class="taps">${lots.map(l => { const c = C.clocks(l.p), v = Math.min(Math.floor(l.left), Math.round(X.U.blend[l.id] || 0)); return `<div class="tap"><div class="hd">${glass(wineColour(l.p), { fizz: C.fizzy(l.style) })}<div><h3>${l.name}</h3><p>${C.STYLES[l.style].name} ${l.year}, ${Math.floor(l.left)} litres left</p><p class="fine">Body ${Math.round(c[1])}, acidity ${Math.round(c[2])}, grip ${Math.round(c[3])}. ${C.topTags(l.p.a, 3).map(tag).join(', ').replace(/^./, x => x.toUpperCase())}</p></div></div><label class="sld"><input type="range" id="bl-${l.id}" data-i="blend" data-v="${l.id}" min="0" max="${Math.floor(l.left)}" step="1" value="${v}" aria-label="Litres of ${l.name}"><output id="bo-${l.id}">${v} l</output></label></div>`; }).join('')}</div><div class="pour" id="pour">${pour()}</div></div>` : ''}
  ${shelf()}${practiceCard()}`;
};
const sulph = (ps, p, d) => { const mg = Math.round(p.so2 + d.mg); return `${mg ? `${mg} mg/l in all` : 'Nothing added'}, ${mg > R.naturalLimit ? 'too much to call natural' : ps.every(x => x.lot.yeast === 'wild') ? 'so it may be called natural' : 'but packet yeast is not natural'}.`; };
const mixOf = ps => { const by = {}, all = ps.reduce((a, x) => a + x.share, 0); for (const x of ps) by[x.lot.grape] = (by[x.lot.grape] || 0) + x.share / all; return Object.entries(by).sort((a, b) => b[1] - a[1]); };
function pour() {
  const s = X.s, ps = parts(); if (!ps.length) return '<p>Slide something in and the glass fills up.</p>';
  const clash = ps.some(a => ps.some(b => !C.mixable(a.lot, b.lot)));
  if (clash) return `<h3>That will not work</h3><p>${ps.some(p => C.fizzy(p.lot.style)) ? 'The bubbles are still being made in the bottle. A sparkling wine can only be blended with its own kind.' : 'A sweet wine poured into a dry one starts fermenting again, usually in somebody\'s car.'}</p>`;
  const p = C.blend(ps), so2 = X.U.so2 || 'none', j = C.judge(p, so2), litres = ps.reduce((a, x) => a + x.share, 0), n = Math.floor(litres / R.block.bottle), tags = C.topTags(p.a, 5), tw = C.twins(p.type, j.clocks, tags, 2), P = j.parts;
  return `<div class="hd">${glass(wineColour(p), { fizz: p.fizz })}<div><h2>${TYPES[p.type]}</h2><p>${n} bottles, ${p.alc.toFixed(1)} %</p>${starRow(C.stars(j.score))}</div></div>${clockRow(j.clocks)}${chips(tags)}
  ${partMeters(P)}
  <ul class="notes">${j.notes.slice(0, 3).map(x => `<li class="${x.good === true ? 'ok' : x.good === false ? 'bad' : ''}">${x.text}</li>`).join('') || '<li>Decent, and a little anonymous. Try a splash of something else.</li>'}</ul>
  ${s.road ? onTable(s, { type: p.type, clocks: j.clocks, tags, score: j.score, alc: p.alc, faults: p.faults, styles: [...new Set(ps.map(x => x.lot.style))], grapes: mixOf(ps), bottles: n }) : ''}
  <h4>Closest on a real shelf${info('twin')}</h4>${twinList(tw)}
  <h4>Sulphites at bottling${info('so2')}${info('natural')}</h4><div class="opts three">${Object.entries(R.so2).map(([k, d]) => `<button type="button" id="so-${k}" ${attr('so2', k)} aria-pressed="${so2 === k}"><b>${d.label}</b><span>${{ none: 'Naked. It ages faster.', touch: 'Keeps well enough.', full: 'Keeps longest.' }[k]} ${sulph(ps, p, d)}</span></button>`).join('')}</div>
  ${ps.filter(x => x.lot.left - x.share >= 0.5 && x.lot.left - x.share < R.dregs).map(x => `<p class="fine leaves">That leaves ${Math.round(x.lot.left - x.share)} litres of ${x.lot.name}, too little to bottle. ${first()} will cook with it.</p>`).join('')}
  ${btn('Bottle it', 'bottling', undefined, { cls: 'big', ic: 'bottle', sub: `${n} bottles, ${kr(n * R.money.bottle)}`, off: n < 12 ? 'At least 12 bottles, please' : '' })}`;
}
export const twinList = (tw, ghost) => `<ul class="twins">${tw.map(({ w, match, same }) => `<li>${glass(GLASS[w.type], { fizz: w.type === 'sparkling' || w.type === 'petnat' })}<div><b>${esc(w.name)}</b> ${esc(w.maker)}${w.year ? ' ' + w.year : ''}<span>${esc(w.from)}, ${w.price} kr for ${w.ml / 10} cl</span><span>Body ${w.c[1]}, acidity ${w.c[2]}, grip ${w.c[3]}${same.length ? `. Shares ${same.slice(0, 3).map(tag).join(', ')}` : ''}</span><a href="${urlOf(w)}" target="_blank" rel="noopener">See it at Systembolaget</a></div><em>${match} %<small>alike</small></em></li>`).join('')}</ul>`;
IN.blend = (v, id) => { X.U.blend[id] = +v; document.getElementById('bo-' + id).textContent = v + ' l'; patch('pour', pour()); };
A.so2 = v => { X.U.so2 = v; sfx('tap'); };

function shelf() {
  const s = X.s, w = [...s.cuvees].reverse(); if (!w.length) return '';
  return `<h2 class="gap">On the shelf</h2><ul class="shelf">${w.map(c => `<li><button type="button" id="w-${c.id}" ${attr('wine', c.id)}>${bottleArt({ type: c.type, colour: wineColour(c.p), label: c.label, name: c.name, year: c.year, grape: c.grapes[0][0] })}<b>${esc(c.name)}</b><span>${TYPES[c.type]} ${c.year}</span><span>${c.score} points, ${c.bottles ? c.bottles + ' left' : 'sold out'}</span></button></li>`).join('')}</ul>`;
}
A.wine = id => open('wine', { id });
M.wine = m => {
  const s = X.s, w = s.cuvees.find(x => x.id === m.id), P = w.parts, tw = C.twins(w.type, w.clocks, w.tags, 3);
  return { title: `${esc(w.name)} ${w.year}`, cls: 'wide', body: `<div class="two"><div class="pf2">${bottleArt({ type: w.type, colour: wineColour(w.p), label: w.label, name: w.name, year: w.year, grape: w.grapes[0][0] })}</div><div>
  <p class="score"><b>${w.score}</b> points ${starRow(C.stars(w.score))}${info('score')}</p><p>${TYPES[w.type]}${info('serve')}, ${w.alc.toFixed(1)} %. ${w.grapes.map(([g, x]) => `${GRAPES[g].name} ${Math.round(x * 100)} %`).join(', ')}. ${w.natural ? 'Wild yeast and' : ''} ${w.so2} mg/l sulphites${w.natural ? ', so you may call it natural' : ''}.${info('natural')}</p>${chips(w.tags)}
  ${partMeters(P)}</div></div>
  ${clockRow(w.clocks, tw[0]?.w.c)}<p class="fine">Dotted hand: ${esc(tw[0]?.w.name || '')}, the closest real wine.</p>
  <ul class="notes">${w.notes.map(x => `<li class="${x.good === true ? 'ok' : x.good === false ? 'bad' : ''}">${x.text}</li>`).join('')}</ul><p class="fine">${!w.aged ? 'Straight from the tank. Keep a few and see.' : w.aged > 0.5 ? 'It has grown in the bottle since you made it.' : w.aged < -0.5 ? 'It was better young. Drink up.' : 'Age has left it about where it was.'}${info('age')}</p>
  <h4>Real wines like it${info('twin')}</h4>${twinList(tw)}<div class="row">${storyButton(w)}${btn('Listen to it', 'hear', w.id, { ic: 'note' })}${btn('Done', 'close', undefined, { cls: 'big' })}</div>` };
};
A.hear = id => { const w = X.s.cuvees.find(x => x.id === id); playWine(w.clocks, w.tags); say(`${w.name} sounds ${w.clocks[2] > 9.8 ? 'high and bright' : 'low and soft'}${w.clocks[3] > 5 ? ', with a rough edge' : ''}${w.clocks[1] > 6 ? ', and full underneath' : ''}. Acidity sets the pitch, body the chord, grip the texture.`); };

// ---------- label and name ----------
const rnd = () => Math.random();
const dice = () => { const p = a => a[Math.floor(rnd() * a.length)]; return `${p(NAMES.a)} ${p(NAMES.b)}`; };
const freshLabel = () => ({ bg: Math.floor(rnd() * LABEL_BG.length), art: Math.floor(rnd() * (LABEL_ART.length - 1)), font: Math.floor(rnd() * LABEL_FONT.length), shape: Math.floor(rnd() * LABEL_SHAPE.length) });
A.bottling = () => { X.U.draft = { name: dice(), label: freshLabel() }; open('label'); };
const preview = () => { const ps = parts(), p = C.blend(ps), d = X.U.draft, by = {}; for (const x of ps) by[x.lot.grape] = (by[x.lot.grape] || 0) + x.share; return bottleArt({ type: p.type, colour: wineColour(p), label: d.label, name: d.name, year: Math.max(...ps.map(x => x.lot.year)), grape: Object.entries(by).sort((a, b) => b[1] - a[1])[0][0] }); };
M.label = () => {
  const d = X.U.draft, L = d.label, row = (k, n, t, f) => `<div class="pickrow"><span>${t}</span><div>${Array.from({ length: n }, (_, i) => `<button type="button" id="lb-${k}${i}" class="sw-${k}" ${attr('lab', k + ':' + i)} aria-pressed="${L[k] === i}" aria-label="${t}: ${k === 'art' ? LABEL_ART[i] : k === 'shape' ? LABEL_SHAPE[i] : i + 1}">${f(i)}</button>`).join('')}</div></div>`;
  return { title: 'Give it a face' + info('label'), say: 'Give it a face', cls: 'wide', body: `<div class="two labeler"><div class="pf2" id="lbprev">${preview()}</div><div><label class="fld">Name<span class="inline"><input id="wname" data-i="wname" maxlength="28" value="${esc(d.name)}" autocomplete="off">${btn('Surprise me', 'dice')}</span></label>
  ${row('bg', LABEL_BG.length, 'Colour', i => `<i style="background:${LABEL_BG[i]}"></i>`)}${row('art', LABEL_ART.length, 'Picture', i => LABEL_ART[i] === 'none' ? '<small>none</small>' : `<svg viewBox="-52 -52 104 104" aria-hidden="true">${labelArt(LABEL_ART[i], 'rondo', 0)}</svg>`)}${row('shape', LABEL_SHAPE.length, 'Shape', i => `<svg viewBox="-46 -58 92 118" aria-hidden="true"><path d="${SHAPES[LABEL_SHAPE[i]]}" fill="currentColor"/></svg>`)}${row('font', LABEL_FONT.length, 'Lettering', i => `<i style="font-family:'${LABEL_FONT[i][0]}'">Aa</i>`)}</div></div>
  <div class="row">${btn('Pop the first cork', 'cork', undefined, { cls: 'big', ic: 'bottle' })}</div>` };
};
IN.wname = v => { X.U.draft.name = v; patch('lbprev', preview()); };
A.lab = v => { const [k, i] = v.split(':'); X.U.draft.label[k] = +i; sfx('tap'); }; A.dice = () => { X.U.draft.name = dice(); X.U.draft.label = freshLabel(); sfx('pop'); };
A.cork = () => {
  const s = X.s, d = X.U.draft, ps = parts(); if (!ps.length) return; const prev = s.stats.best;
  const w = C.bottle(s, ps, { name: d.name.trim() || 'Nameless', so2: X.U.so2 || 'none', label: d.label }); X.U.blend = {}; const won = Flow.checkWishes(s); sfx('cork'); setTimeout(() => sfx(w.score >= 80 ? 'win' : 'good'), 500); open('reveal', { id: w.id, won, record: w.score > prev });
};
const VERDICT = q => q >= 92 ? '“I am going to sit down for a moment.”' : q >= 86 ? '“Well. There it is. There it is.”' : q >= 79 ? '“I would pay for this. I would pay for the second one, too.”' : q >= 71 ? '“That is good, honest wine. Do not change your number yet.”' : q >= 62 ? '“It will be lovely with food. A lot of food.”' : q >= 50 ? '“I have made worse. I have also poured it out.”' : '“We could clean the tractor with it.”';
M.reveal = m => {
  const w = X.s.cuvees.find(x => x.id === m.id), P = w.parts, weak = Object.keys(P).sort((a, b) => P[a] - P[b])[0], tw = C.twins(w.type, w.clocks, w.tags, 2);
  return { title: `${esc(w.name)} ${w.year}`, cls: 'wide', x: false, body: `<div class="two"><div class="pf2 pop">${bottleArt({ type: w.type, colour: wineColour(w.p), label: w.label, name: w.name, year: w.year, grape: w.grapes[0][0] })}</div><div><p class="score big"><b>${w.score}</b> points ${starRow(C.stars(w.score))}${info('score')}</p>${m.record ? '<p class="new">Your best wine so far.</p>' : ''}<div class="bubble">${portrait(guide(), w.score >= 71 ? 'happy' : w.score >= 58 ? 'think' : 'sour')}<div><p>${VERDICT(w.score)}</p><p>${{ fruit: 'The fruit held it back. Pick closer to the middle of the style\'s window, and keep rot and mildew out.', balance: 'Balance held it back. A splash of something with more acid, or more body, could have evened it out.', clean: 'The cellar held it back. When a tank smells wrong, treat the cause and not the noise.', depth: 'It could use more depth. That comes from living soil, old vines, wild yeast and a second or third wine in the blend.' }[weak]}</p></div></div>${chips(w.tags)}</div></div>
  ${m.won?.length ? m.won.map(k => `<p class="wish">${icon('post')}<span><b>${Flow.WISHES[k].t}.</b> A postcard from Birgitta, with ${kr(Flow.WISHES[k].money)} in it.</span></p>`).join('') : ''}
  <h4>If you know these, you know roughly how it tastes</h4>${twinList(tw)}<div class="row">${storyButton(w)}${btn('Listen to it', 'hear', w.id, { ic: 'note' })}${btn('To the shelf', 'close', undefined, { cls: 'big' })}</div>` };
};
