// Everybody you can ask, as screens: Birgitta at the tank and in the rows, the lab, Margit, Jonte, the story of a wine and the practice barrel.
import { X, A, M, btn, attr, open, say, icon, esc, kr, info } from './app.js';
import { R, clamp } from './rules.js';
import { GRAPES } from './world.js';
import * as Sim from './sim.js';
import * as C from './cellar.js';
import * as H from './help.js';
import { portrait, bunch, kitArt, glass } from './art.js';
import { micro, mustColour } from './cave.js';
import { guide, first, chips, ripeTrack, cmpTable, berryCard, vesselOpts, yeastOpts, sortSwitch, wayButtons } from './field.js';
import { partMeters, clockRow } from './cellar_ui.js';
import { sfx } from './audio.js';
import { TERMS } from './nerd.js';

export const MARGIT = { id: 'margit', name: 'Margit Falk', look: { skin: '#e9bd9f', hair: '#5a4a50', style: 'sleek', top: '#2f6a72', extra: '', glasses: true } };
export const JONTE = { id: 'jonte', name: 'Jonte Brink', look: { skin: '#e6b08c', hair: '#c8843c', style: 'short', top: '#3b5a86', extra: '' } };
const talk = (p, mood, html) => `<div class="bubble">${portrait(p, mood)}<div>${html}</div></div>`, up = x => x.replace(/^./, c => c.toUpperCase());
// a word you can open, instead of a row of anonymous i's
export const TECHTERM = { straw: 'strawwine', skins: 'monthskin', botte: 'bottewine', trad: 'tradwine', noble: 'noblerot' };
export const about = ks => `<p class="about">Read about ${ks.map((k, i) => `${i ? (i === ks.length - 1 ? ' and ' : ', ') : ''}<button type="button" class="i word" id="i-${k}w" data-info="${k}">${/^(System|pH)/.test(TERMS[k].t) ? TERMS[k].t : TERMS[k].t[0].toLowerCase() + TERMS[k].t.slice(1)}</button>`).join('')}.</p>`;

// ---------- Birgitta at the tank ----------
const GUESS = { stink: 'It is short of air', va: 'Vinegar bacteria', yeast: 'The yeast is tired', mouse: 'Mousiness', fine: 'Nothing is wrong' };
const LIKE = { stink: 'Short of air smells of struck matches, or boiled egg.', va: 'Vinegar bacteria prick you high up in the nose.', yeast: 'Tired yeast is something you hear. The bubbles come further apart.', mouse: 'Mousiness hides until you have swallowed.', fine: 'A tank with nothing wrong smells of bread and fruit.' };
const TEACH = {
  stink: 'That is sulphur gas, from yeast that is short of air. So give it air. Stir, and most of it blows away. If you seal the tank, you seal the smell in.',
  va: 'Bacteria are turning alcohol into vinegar, and for that they need air. So take the air away. Fill the tank to the brim and seal it. A pinch of sulphur stops them too, but then it is on the label.',
  yeast: 'The yeast is running out of strength, and if it stops, the sugar stays. Warmth is what it wants. Light the stove.',
  mouse: 'You only find it after you swallow. Bacteria again, in wine with little acid. Sulphur stops them, and so does a full, sealed tank. Stirring feeds them.',
  fine: l => C.onSkins(l.style) && l.style !== 'light' && l.f.stage < 2 ? 'Bread and fruit is how it should smell. This one lies on its skins, though, so punch them down. Otherwise you get the colour of weak tea.' : l.f.stage === 2 && l.ta0 > 9 ? 'Clean. It is a sharp one, mind you. If you light the stove now, other bacteria wake up and eat some of the acid.' : 'Bread and fruit is how it should smell. Put your hands in your pockets. It is harder than it sounds.',
};
const TERMOF = { stink: 'stink', va: 'va', yeast: 'stuck', mouse: 'mouse' };
const keyOf = l => `${l.id}.${l.f.stage}.${l.f.acts.join('')}`;
export function noseBox(l, { here, ans }) {
  const s = X.s, sm = C.smell(l).slice(0, 2), lead = sm[0].k, right = ans && sm.some(x => x.k === ans.pick), known = here && !ans && H.knows(s, lead), ask = here && !ans && !known;
  const box = `<div class="nose">${icon('nose')}<div><h4>You smell</h4>${sm.map(n => `<p><b>${n.text}</b>${ask ? '' : ` ${n.why}${TERMOF[n.k] ? info(TERMOF[n.k]) : ''}`}</p>`).join('')}</div></div>`;
  if (!here) return box;
  if (known) return box + talk(guide(), 'calm', '<p>You know this one. You have called it right three times now, so I will keep my mouth shut.</p>');
  if (ask) return box + talk(guide(), 'think', `<p>${['Nose over the hatch. Take your time. What is going on in there?', 'And now? What does it tell you?', 'Last round before Christmas. What do you smell?'][l.f.stage]}</p><div class="guess" role="group" aria-label="Your answer">${Object.entries(GUESS).map(([k, t]) => btn(t, 'scent', k)).join('')}</div>`);
  const teach = typeof TEACH[lead] === 'function' ? TEACH[lead](l) : TEACH[lead], n = H.learned(s)[lead] || 0;
  return box + talk(guide(), right ? 'happy' : 'calm', `<p>${right ? `<b>${['Yes.', 'Exactly.', 'Right again.'][Math.min(2, Math.max(0, n - 1))]}</b>` : `<b>Not quite.</b> ${LIKE[ans.pick]}`} ${teach}</p>${sm[1] && right && ans.pick !== lead ? '<p>That one is there too, but the other is stronger. Start with the strongest.</p>' : ''}`);
}
A.scent = k => {
  const s = X.s, m = X.U.modal?.type === 'practice' ? X.U.modal : null, l = m ? practiceLot(m) : current(); if (!l) return; const sm = C.smell(l).slice(0, 2), ok = sm.some(x => x.k === k), h = H.learned(s);
  if (ok) h[k] = (h[k] || 0) + 1; if (m) m.ans = { k: keyOf(l), pick: k }; else H.aid(s).ans = { k: keyOf(l), pick: k }; sfx(ok ? 'good' : 'tap');
};
const current = () => { const t = X.s.lots.filter(l => l.f.stage < 3), n = Math.min(...t.map(l => l.f.stage)); const now = t.filter(l => l.f.stage === n); return now.find(l => l.id === X.U.tank) || now.find(l => C.smell(l)[0].k !== 'fine') || now[0]; };
export const tankNose = l => { const a = H.aid(X.s).ans; return noseBox(l, { here: H.present(X.s, 'lot:' + l.id), ans: a?.k === keyOf(l) ? a : null }); };
// which moves somebody has recommended for this tank, right now
export function cues(l) {
  const s = X.s, h = H.aid(s), o = h.oeno[keyOf(l)], c = {}; if (o) o.list.forEach((x, i) => { c[x.act] = i ? 'Margit’s second choice' : 'Margit would do this'; });
  if (h.ans?.k === keyOf(l) && H.present(s, 'lot:' + l.id)) for (const a of C.smell(l)[0].k === 'fine' ? [] : C.smell(l)[0].cure) c[a] ??= 'Treats the cause'; if (s.perk?.nose && C.smell(l)[0].k !== 'fine') c[C.smell(l)[0].cure[0]] ??= 'Marked in her notebook'; return c;
}

// ---------- the four people under the tank ----------
export function helpers(l) {
  const s = X.s, h = H.aid(s), w = H.herBottle(s), here = H.present(s, 'lot:' + l.id), free = h.free === s.year, got = h.lab[l.id]?.some(x => x.stage === l.f.stage), told = h.oeno[keyOf(l)], poor = n => (s.money < n ? `${kr(n)}, more than you have` : ''), left = s.lots.filter(x => x.f.stage < 3).length;
  const card = (p, name, text, b) => `<li>${p}<div><h3>${name}</h3><p>${text}</p>${b}</div></li>`;
  return `<section class="helpers"><h2>Somebody to ask</h2><ul>
  ${card(portrait(guide(), 'happy'), first(), free ? 'With you at every tank this first vintage, for nothing.' : here ? 'Staying until this tank is finished.' : H.canVisit(s) ? 'Comes by for one tank and stays with it to the end. Once a year.' : 'She has been here already this year.', free || here || !H.canVisit(s) ? '' : btn('Ask her over', 'bvisit', 'lot:' + l.id, { sub: w ? `She takes a bottle of ${esc(w.name)}` : 'For a cup of coffee' }))}
  ${card(`<img class="portrait" src="art/folk/lab.webp" width="480" height="576" alt="">`, 'The laboratory', 'Measures what your nose cannot find yet. No advice, only numbers.', btn(got ? 'Sample sent' : 'Send a sample', 'labtest', l.id, { sub: kr(H.HELP.lab), off: got ? 'The answer is on the slip' : poor(H.HELP.lab) }))}
  ${card(portrait(MARGIT), 'Margit Falk, oenologist', Sim.site(s).abroad ? 'By phone. You sniff and describe, she thinks, and then you get her two best moves, and why.' : 'Tastes this tank and tells you her two best moves, and why.', told ? btn('Read her note again', 'oenonote', undefined) : btn('Call Margit', 'oeno', undefined, { sub: kr(H.HELP.oeno), off: poor(H.HELP.oeno) }))}
  ${card(portrait(JONTE), 'Jonte Brink, cellar hand', `${Sim.site(s).abroad ? 'Happens to be parked by the river in a very small camper van. ' : ''}Takes over ${left === 1 ? 'the tank' : `all ${left} tanks`} until winter. Safe wine, and nothing to keep you up at night.`, btn('Ask Jonte', 'askhand', undefined, { sub: kr(H.HELP.hand), off: poor(H.HELP.hand) }))}</ul></section>`;
}
A.bvisit = what => { const v = H.visit(X.s, what); if (!v) return; H.aid(X.s).ans = null; if (X.U.modal?.type === 'harvest') { X.U.modal.full = 0; X.U.modal.step = 0; X.U.fresh = true; } sfx('page'); const p = guide(), come = p.arrive || 'Birgitta comes over the field in her clogs.'; say(v.took ? `${come} The bottle of ${v.took} is already gone.` : `${come} You put the coffee on.`); };

// ---------- the laboratory ----------
A.labtest = id => { const s = X.s, l = s.lots.find(x => x.id === id); if (!l || s.money < H.HELP.lab) return; Sim.spend(s, H.HELP.lab, 'Lab sample'); const h = H.aid(s); (h.lab[id] ??= []).push(H.sample(s, l)); sfx('page'); };
const unit = (r, v) => (typeof v === 'number' ? v.toLocaleString('en-GB', { maximumFractionDigits: 2 }) : v);
export function slip(l) {
  const S = H.aid(X.s).lab[l.id]; if (!S) return ''; const last = S[S.length - 1], off = H.LAB.filter(r => r[4](last[r[0]], last.stage, l)), REM = { sugar: 'sugar remaining', ta: 'acid outside range', ph: 'pH high, little protection', yan: 'yeast short of nitrogen', va: 'acetic bacteria active', h2s: 'reduced', lab: 'risk of mousiness', so2: 'above limit for natural wine' };
  return `<div class="slip"><table><caption>${esc(l.name)}, tank ${l.id.split('-')[1]}</caption><thead><tr><th scope="col">Laboratory slip</th>${S.map(x => `<th scope="col">${['Oct', 'Nov', 'Dec'][x.stage]}</th>`).join('')}<th scope="col">Usual</th></tr></thead><tbody>${H.LAB.map(r => `<tr><th scope="row">${r[1]}${r[2] ? ` <small>${r[2]}</small>` : ''}${info(r[5], 'lab')}</th>${S.map(x => { const bad = r[4](x[r[0]], x.stage, l); return `<td class="${bad ? 'off' : ''}">${unit(r, x[r[0]])}${bad ? '<span class="vh"> outside the usual</span>' : ''}</td>`; }).join('')}<td class="u">${Array.isArray(r[3]) ? (C.sweetStyle(l.style) && last.stage ? 'sweet wine' : r[3][last.stage]) : r[3]}</td></tr>`).join('')}</tbody></table><p>Remark: ${off.length ? off.map(r => REM[r[0]]).join(', ') : 'nothing to remark on'}.</p></div>`;
}

// ---------- the oenologist ----------
A.oeno = () => { const s = X.s, l = current(); if (!l || s.money < H.HELP.oeno) return; Sim.spend(s, H.HELP.oeno, 'Margit Falk, a tank'); H.aid(s).oeno[keyOf(l)] = H.counsel(s, l); sfx('page'); open('oeno', { id: l.id }); };
A.oenonote = () => open('oeno', { id: current().id });
M.oeno = m => {
  const l = X.s.lots.find(x => x.id === m.id), o = H.aid(X.s).oeno[keyOf(l)], [a, b] = o.list, name = k => C.ACTS[k].name, bar = (t, v, c, y) => `<li class="${c}"><span><b>${t}</b>${y ? ` ${y}` : ''}</span><i><b style="width:${clamp((v - 30) / 65 * 100, 3, 100)}%"></b></i><em>${v}</em></li>`, gain = a.v - o.wait;
  return { title: `Margit on the ${esc(l.name)}`, body: `${talk(MARGIT, gain > 8 ? 'think' : 'happy', `<p>${H.leaning(o.lean) ? `Let me tell you what kind of tank this is. It is ${H.leaning(o.lean)}, and it will keep going that way until somebody does something about it.` : 'There is nothing wrong with this tank. From here it is about taste.'}</p><p>${o.close ? 'My first two are so close that I would let you choose.' : gain > 8 ? 'I would not wait with this.' : 'You have time, but not all winter.'}</p>`)}
  <ul class="advice">${bar(name(a.act), a.v, 'one', a.why)}${bar(name(b.act), b.v, 'two', b.why)}${bar('If nobody touches it again', o.wait, 'not', o.sick ? `${up(o.sick)}.` : 'It gets there on its own.')}</ul>
  <p class="fine">Points for this wine by itself, if the rest of the winter goes as well as it can.${a.act === 'so2' || b.act === 'so2' ? ` One pinch is 15 mg/l. A pinch and a touch at bottling is over ${R.naturalLimit}, and then it is not natural wine any more.` : ''}</p><div class="row">${btn('Back to the tank', 'close', undefined, { cls: 'big' })}</div>` };
};

// ---------- the cellar hand ----------
A.askhand = () => open('askhand');
M.askhand = () => { const n = X.s.lots.filter(l => l.f.stage < 3).length; return { title: 'Jonte can take the cellar', body: `${talk(JONTE, 'happy', '<p>I did two winters in Beaujolais and four in a pea factory. I follow the book. You will not win anything with it, but nothing blows up either.</p>')}<p>Jonte looks after ${n === 1 ? 'the last tank' : `all ${n} tanks`} from now until winter, and writes down what happened and why. You go home and sleep.</p><p class="fine">Expect decent wine, usually a few points behind what a good nose can do. Jonte likes a pinch of sulphur in December, so wines that get a touch at bottling as well will not count as natural.</p><div class="row">${btn('Shake hands', 'hirehand', undefined, { cls: 'big', ic: 'hand', sub: kr(H.HELP.hand) })}${btn('I will do it myself', 'close')}</div>` }; };
A.hirehand = () => { const s = X.s; if (s.money < H.HELP.hand) return; Sim.spend(s, H.HELP.hand, 'Jonte in the cellar'); const log = H.workTheCellar(s), h = s.history[s.history.length - 1]; if (h) h.hand = log; H.aid(s).hand++; X.U.tended = ''; sfx('good'); open('handlog', { log, now: 1 }); };
export const handLog = log => [0, 1, 2].map(n => log.filter(x => x.n === n)).map((l, n) => (l.length ? `<h4>${['October', 'November', 'December'][n]}</h4><ul class="logbook">${l.map(x => `<li><b>${esc(x.lot)}</b> ${esc(x.why)}</li>`).join('')}</ul>` : '')).join('');
M.handlog = m => ({ title: 'Jonte’s logbook', x: !m.now ? undefined : false, body: `<div class="hand logs">${handLog(m.log)}</div><p class="fine">A copy goes in your field book, under past years.</p><div class="row">${btn(m.now ? 'Winter' : 'Done', m.now ? 'towinter' : 'close', undefined, { cls: 'big', ic: m.now ? 'next' : '' })}</div>` });

// ---------- harvest with Birgitta ----------
const DAYWORD = ['today', 'in a week', 'in two weeks'], VES = { fresh: 'Steel. It keeps the fruit as bright as it is now.', orange: 'Clay, if you have it. Skins and clay like each other.', petnat: 'Steel. You want it crisp, and then you want it in a bottle.', sweet: 'Steel. Nothing should come between you and that sugar.', rose: 'Steel. Pink wine should taste of today.', light: 'Steel. Keep it juicy.', classic: 'An old barrel. It lets in a little air and rounds off the corners. But keep it full.', straw: 'Steel, a small one. There will not be much of it.', skins: 'Clay. Nothing else is this patient.', botte: 'The big old cask. It gives air and no taste of wood at all.', trad: 'Steel. The base wine should be thin, sharp and clean. The rest happens in the bottle.', noble: 'Steel, and take your time. The yeast hates this much sugar.' };
const an = C.an;
function yeastWord(s, b) {
  const mil = (b.dm + b.pm) / 200; if (mil > 0.22) return ['packet', 'There was too much mildew on these leaves. The wild yeast will be weak, so I would take the packet this time.'];
  if (b.ta < 6) return ['packet', 'With so little acid, wild yeast can turn mousy. The packet is the safe road. If you go wild, keep the tank full.'];
  return ['wild', s.soil < 30 ? 'Wild. Your soil is a bit poor for it still, so listen closely to that tank.' : 'Wild. It gives you more to taste, and the skins are full of it.'];
}
export function harvestWalk(m) {
  const s = X.s, b = s.blocks[m.b], g = GRAPES[b.grape], n = m.step || 0, styles = C.stylesOf(s, b.grape), batch = { grape: b.grape, oe: Math.round(b.oe), rot: b.bo / 100 * 0.12, rot0: b.bo / 100 }, foot = back => `<div class="row walk">${back === undefined ? '' : btn('Back', 'hstep', back)}<button type="button" class="lnk" id="hfull" ${attr('hfull')}>I can take it from here</button></div>`, dots = `<ol class="steps" aria-label="Step ${n + 1} of 3">${['What', 'When', 'How'].map((t, i) => `<li class="${i === n ? 'on' : i < n ? 'done' : ''}">${t}</li>`).join('')}</ol>`;
  if (n === 0) return { title: `The ${g.name}, with ${first()}`, cls: 'wide', body: `${dots}${talk(guide(), 'happy', '<p>Before you cut anything, decide what you want it to be. The day, the tank and the yeast all follow from that.</p>')}<h4>What shall it become?</h4><div class="opts sty">${styles.map(k => { const no = C.canStyle(batch, k); return `<button type="button" id="ws-${k}" ${attr('hwant', k)} ${no ? 'aria-disabled="true"' : ''}${C.taught(s, k) ? ' class="local"' : ''}>${C.taught(s, k) ? '<i class="tagl">The local way</i>' : ''}<b>${C.STYLES[k].name}</b><span>${C.STYLES[k].line}</span><small>${no || C.STYLES[k].best}</small></button>`; }).join('')}</div>${about([...styles.filter(k => TECHTERM[k]).map(k => TECHTERM[k]), ...(g.kind === 'white' ? ['skins', 'petnat'] : ['bunch', 'petnat'])])}${foot()}` };
  if (n === 1) {
    const t = Sim.tasteBerry(s, b), w = Sim.ifYouWait(s, b), P = H.pickPlan(s, b, m.style), D = P.days, last = D.length < 2, said = last ? 0 : m.said, [lo, hi] = C.windowOf(m.style), pct = x => Math.round(x * 100);
    const ask = `${talk(guide(), 'think', `<p>Chew it, look at the pips, look at the sky. You want ${an(m.style)}. When would you pick?</p><div class="guess" role="group" aria-label="Your answer">${D.map(d => btn(['Today', 'In a week', 'In two weeks'][d.k], 'hsay', d.k)).join('')}</div>`)}`;
    const most = k => Math.max(...H.pickPlan(s, b, k).days.map(d => d.v)), rival = styles.filter(k => k !== m.style && !C.canStyle(batch, k)).map(k => [k, most(k)]).sort((x, y) => y[1] - x[1])[0], better = rival && rival[1] - Math.max(...D.map(d => d.v)) >= 6 ? rival : null;
    const good = said === P.go || (!P.sure && said < 2 && P.go < 2), head = last ? 'There is no next week. Snow is on the way, so it is now or never.' : good ? ['<b>Yes, today.</b>', '<b>Yes, give it a week.</b>', '<b>Yes, two weeks, if you can stand it.</b>'][said] + (P.sure ? '' : ' It is a close call, mind you.') : `<b>I would not.</b> I would pick it ${DAYWORD[P.go]}.`;
    const answer = said === undefined ? '' : `${talk(guide(), good ? 'happy' : 'calm', `<p>${head} ${P.why.join(' ')}</p><p>${D.filter(d => !d.no).length ? `If I had to put points on it: ${D.filter(d => !d.no).map(d => `${d.v} ${DAYWORD[d.k]}`).join(', ')}.${last ? '' : ' That is if the forecast holds.'}` : 'It does not have the sugar for it, and I doubt it will get there.'}</p>${better ? `<p>But if you ask me, these grapes want to be ${an(better[0])}. I would put that at ${better[1]}.</p>` : ''}`)}<h4>Best moment for each style${info('ripe')}</h4>${ripeTrack(b, w)}<p class="fine">${up(an(m.style))} wants ${pct(lo)} to ${pct(hi)} % ripe. This is ${pct(b.ripe)}.</p><div class="row">${D[0].no ? btn('Choose something else', 'hstep', 0, { cls: 'big' }) : P.go ? btn('Come back later', 'close', undefined, { cls: 'big', ic: 'next' }) + btn('Pick it now anyway', 'hstep', 2, { ic: 'basket' }) : btn('Pick it now', 'hstep', 2, { cls: 'big', ic: 'basket' }) + (last ? '' : btn('Wait anyway', 'close'))}${better && !D[0].no ? btn(`Make ${an(better[0])} instead`, 'hwant', better[0]) : ''}</div>`;
    return { title: `${g.name} for ${an(m.style)}`, cls: 'wide', body: `${dots}${berryCard(b, t)}${cmpTable(b, t, w)}${said === undefined ? ask : answer}${foot(0)}` };
  }
  const free = C.freeVessels(s), want = H.HOW[m.style], [y, yw] = yeastWord(s, b), any = Object.values(free).some(x => x > 0), skins = C.onSkins(m.style), sayB = t => `<p class="says">${t}</p>`;
  return { title: `Picking ${g.name} for ${an(m.style)}`, cls: 'wide', body: `${dots}${talk(guide(), 'calm', '<p>Three things left, and then we get our hands dirty. I tell you what I would do, and you do what you like.</p>')}
  <h4>Which tank?${info('vessel')}</h4>${sayB(free[want] > 0 ? VES[m.style] : `I would have said ${{ steel: 'steel', barrel: 'an old barrel', amphora: 'clay' }[want]}, but there is none free. Take what you have.`)}${vesselOpts(m)}
  <h4>Which yeast?${info('yeast')}</h4>${sayB(yw)}${yeastOpts(m, y)}
  <h4>Sorting${info('rot')}</h4>${sayB(b.bo > 3 ? `There is rot in here. Sort it out${skins ? ', because it will lie on those skins for weeks' : ''}.` : 'Clean as a whistle. Sort anyway, it costs you next to nothing.')}${sortSwitch(m, b)}
  <h4>Who picks?</h4>${wayButtons(s, any)}${foot(1)}` };
}
Object.assign(A, {
  hstep: v => { X.U.modal.step = +v; if (+v === 0) delete X.U.modal.said; X.U.fresh = true; sfx('tap'); },
  hwant: k => { const m = X.U.modal, s = X.s, free = C.freeVessels(s); m.style = k; m.step = 1; delete m.said; if (free[H.HOW[k]] > 0) m.vessel = H.HOW[k]; m.yeast = yeastWord(s, s.blocks[m.b])[0]; X.U.fresh = true; sfx('page'); },
  hsay: v => { const m = X.U.modal, s = X.s, P = H.pickPlan(s, s.blocks[m.b], m.style), l = H.learned(s); m.said = +v; const ok = +v === P.go || (!P.sure && +v < 2 && P.go < 2); if (ok) l.day = (l.day || 0) + 1; sfx(ok ? 'good' : 'tap'); },
  hfull: () => { X.U.modal.full = 1; H.aid(X.s).solo = 1; X.U.fresh = true; sfx('tap'); }, hwalk: () => { X.U.modal.full = 0; X.U.modal.step = 0; delete X.U.modal.said; H.aid(X.s).solo = 0; X.U.fresh = true; sfx('tap'); },
  oenoblock: v => { const s = X.s, b = s.blocks[+v]; if (s.money < H.HELP.oeno) return; Sim.spend(s, H.HELP.oeno, 'Margit Falk, a block'); H.aid(s).oeno['b' + v] = { y: s.year, w: s.week, rows: C.stylesOf(s, b.grape).map(k => { const P = H.pickPlan(s, b, k); return { k, go: P.go, d: P.days.map(d => (d.no ? 0 : d.v)) }; }) }; sfx('page'); },
});
// under the tasting, in the full form: who could help with this block
export function blockHelp(b) {
  const s = X.s, h = H.aid(s), what = 'block:' + b.id, o = h.oeno['b' + b.id], fresh = o && o.y === s.year && o.w === s.week, w = H.herBottle(s), row = [];
  if (H.present(s, what)) row.push(btn(`Go through it with ${first()}`, 'hwalk')); else if (H.canVisit(s)) row.push(btn(`Ask ${first()} over`, 'bvisit', what, { sub: w ? `She takes a bottle of ${esc(w.name)}` : 'For a cup of coffee' }));
  if (!fresh) row.push(btn('Ask Margit Falk', 'oenoblock', b.id, { sub: `${kr(H.HELP.oeno)}, points for every style and week`, off: s.money < H.HELP.oeno ? `${kr(H.HELP.oeno)}, more than you have` : '' }));
  const top = fresh ? Math.max(...o.rows.flatMap(r => r.d)) : 0;
  return `${fresh ? `<div class="margit">${talk(MARGIT, 'calm', `<p>I ran the numbers on this block. They assume the forecast is right and that nobody falls asleep in the cellar.</p>`)}<table class="cmp grid"><thead><tr><th scope="col">Points</th>${o.rows[0].d.map((_, i) => `<th scope="col">${up(DAYWORD[i])}</th>`).join('')}</tr></thead><tbody>${o.rows.map(r => `<tr><th scope="row">${C.STYLES[r.k].name}</th>${r.d.map(v => `<td class="${v && v === top ? 'top' : ''}">${v || 'no'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}${row.length ? `<div class="row asks">${row.join('')}</div>` : ''}`;
}

// ---------- what happened to this wine ----------
A.story = id => { sfx('page'); open('story', { id, back: X.U.modal?.type }); };
const CAUSE = {
  reductive: ['This tank was short of air from the start, and stirring would have settled it for good.', 'This tank was short of air from the start, and you gave it some.'],
  volatile: ['Vinegar bacteria sat in there waiting for air. Shut out, they would have given up.', 'Vinegar bacteria sat in there waiting for air, and you stopped them.'],
  sluggish: ['The yeast was weak from the start. Warmth would have carried it.', 'The yeast was weak from the start, and the warmth carried it.'],
  mousy: ['It was on its way to mousiness, and this would have stopped it.', 'It was on its way to mousiness, and you stopped it.'],
};
const LABELS = { fruit: 'fruit', balance: 'balance', clean: 'cleanliness', depth: 'depth' }, CLK = ['sweetness', 'body', 'acidity', 'grip'];
function shows(w, d) { // where the difference sits, in numbers you have already seen
  const a = d.alt.j, b = d.base, k = Object.keys(LABELS).sort((x, y) => Math.abs(a.parts[y] - b.parts[y]) * R.weights[y] - Math.abs(a.parts[x] - b.parts[x]) * R.weights[x])[0]; if (Math.abs(a.parts[k] - b.parts[k]) < 2) return '';
  let more = ''; if (k === 'balance' && d.k !== 'style') { const i = [0, 1, 2, 3].sort((x, y) => Math.abs(a.clocks[y] - b.clocks[y]) - Math.abs(a.clocks[x] - b.clocks[x]))[0]; if (Math.abs(a.clocks[i] - b.clocks[i]) >= 0.6) more = `, mostly because of the ${CLK[i]}: ${b.clocks[i].toFixed(1)} against ${a.clocks[i].toFixed(1)} on the clock`; }
  return `It shows under ${LABELS[k]}, ${b.parts[k]} against ${a.parts[k]}${more}.`;
}
function lesson(s, w, d) {
  const h = w.how[d.lot], lost = d.diff < 0, out = [];
  if (d.k.startsWith('act')) { const l = C.relive(s, { ...h, acts: h.acts.slice(0, d.n) }), m = l.f.mood; if (CAUSE[m] && C.CURES[m]?.includes(lost ? d.alt.act : d.act)) out.push(CAUSE[m][lost ? 0 : 1]); }
  else if (d.k === 'pick') { const [lo, hi] = C.windowOf(h.style), p = x => Math.round(x * 100); out.push(`It was ${p(h.ripe)} % ripe, and ${an(h.style)} wants ${p(lo)} to ${p(hi)}.`); }
  else if (d.k === 'style') { const p = k => C.windowOf(k).map(x => Math.round(x * 100)).join(' to '); out.push(`At ${Math.round(h.ripe * 100)} % ripe and ${h.oe} °Oe. ${up(an(h.style))} wants ${p(h.style)} % ripe, ${an(d.alt.k)} ${p(d.alt.k)}.`); }
  else if (d.k === 'yeast') out.push(h.yeast === 'wild' ? (lost ? 'The wild yeast was not strong enough for this one.' : 'The wild yeast had the strength for it, and gave you depth.') : lost ? 'The packet was safe, and a little dull.' : 'The packet was the right call with grapes like these.');
  else if (d.k === 'sort') out.push(h.strict ? 'What you threw away would have ended up in the wine.' : 'What you left in went straight into the wine.');
  else if (d.k === 'leaves') out.push('Mildew takes sugar from the grapes and strength from the yeast.');
  else if (d.k === 'blend') out.push(lost ? 'One of them was better alone.' : 'They filled each other’s gaps.');
  out.push(shows(w, d)); return out.filter(Boolean).join(' ');
}
M.story = m => {
  const s = X.s, w = s.cuvees.find(x => x.id === m.id), S = H.autopsy(s, w), T = S.top, all = S.all.flatMap(d => d.alts.map(a => a.v)).concat(S.base), lo = Math.floor(Math.min(...all) / 5) * 5, hi = Math.ceil(Math.max(...all) / 5) * 5, x = v => (hi === lo ? 50 : (v - lo) / (hi - lo) * 100), lost = T.filter(d => d.diff < 0).length, n = d => Math.abs(d.diff);
  const row = d => `<li><div><b>${d.title}</b>${d.hand ? '<small>Jonte</small>' : ''}</div><div class="dots" role="img" aria-label="${esc(d.alts.map(a => `${a.text}: ${a.v}`).join('. '))}"><i style="left:${x(S.base)}%" class="own"></i>${[...d.alts.filter(a => a !== d.alt), d.alt].map(a => `<i style="left:${x(a.v)}%" class="${a === d.alt ? 'alt' : 'ring'}"></i>`).join('')}</div><small>${d.alt.text}: ${d.alt.v}</small></li>`;
  const groups = w.how.length > 1 ? [...w.how.map((h, i) => [GRAPES[h.grape].name, S.all.filter(d => d.lot === i)]), ['In the glass', S.all.filter(d => d.lot === undefined)]] : [['', S.all]];
  return { title: `What happened to ${esc(w.name)}`, cls: 'wide', body: `<p>It got ${S.base} points when you bottled it. Below is the same year lived again, with one change at a time. ${!T.length ? 'Nothing you did mattered much either way. That happens, in kind years.' : lost ? `${['', 'One thing', 'Two things', 'Three things'][lost]} cost you points${T.length - lost ? ', and the rest you got right' : ''}.` : 'What mattered most, you got right.'}</p>
  <ol class="chapters">${T.map(d => `<li class="${d.diff < 0 ? 'lost' : 'won'}"><em>${d.diff < 0 ? '−' : '+'}${n(d)}</em><div><h3>${d.title}</h3><p>${lesson(s, w, d)}</p><p class="fine">${d.alt.text}, it would have ended at ${d.alt.v}.</p></div></li>`).join('')}</ol>
  <h4>Every fork in the road</h4><p class="fine">The full dot is your wine. The rings are the same wine with one choice changed, further right for more points.</p>
  ${groups.filter(g => g[1].length).map(([t, l]) => `${t ? `<h5>${t}</h5>` : ''}<ul class="forks">${l.map(row).join('')}</ul>`).join('')}<div class="axis"><span>${lo} points</span><span>${hi}</span></div>
  <div class="row">${m.back === 'reveal' || m.back === 'wine' ? btn('Back to the bottle', 'wine', w.id, { cls: 'big' }) : btn('Done', 'close', undefined, { cls: 'big' })}${btn('Try it in the practice barrel', 'practice', w.how[0].id)}</div>` };
};
export const storyButton = w => (w.how ? btn('What happened to it?', 'story', w.id, { ic: 'book' }) : '');

// ---------- the practice barrel ----------
const practiceLot = m => C.relive(X.s, { ...m.h, acts: m.acts }, { vessel: m.vessel, yeast: m.yeast });
export function practiceCard() {
  const s = X.s, l = H.oldTanks(s); if (!l.length) return '';
  return `<section class="barrel">${talk(guide(), 'calm', `<p><b>The practice barrel.</b> Take any tank you have ever made and live its autumn again. Nothing you do in there costs money, and nothing changes the wine you made.</p>${btn('Open the practice barrel', 'practice', undefined, { ic: 'bottle' })}`)}</section>`;
}
A.practice = id => { const l = H.oldTanks(X.s), h = l.find(x => x.id === id); sfx('page'); open('practice', h ? { h, acts: [], vessel: h.vessel, yeast: h.yeast, on: 0 } : {}); };
Object.assign(A, {
  ptank: id => A.practice(id), pset: v => { const [k, x] = v.split(':'); X.U.modal[k] = x; sfx('tap'); }, pstart: () => { X.U.modal.on = 1; X.U.fresh = true; sfx('bubble'); },
  pact: k => { const m = X.U.modal; m.acts = [...m.acts, k]; m.ans = null; sfx('bubble'); if (m.acts.length === 3) { const s = X.s, v = H.solo(practiceLot(m)), p = (s.practice ??= {}); m.was = p[m.h.id]; p[m.h.id] = Math.max(p[m.h.id] || 0, v); sfx(v >= H.wasWorth(s, m.h) ? 'win' : 'good'); X.U.fresh = true; } },
  pback: () => { const m = X.U.modal; m.ans = null; if (m.acts.length) m.acts = m.acts.slice(0, -1); else m.on = 0; sfx('tap'); }, pagain: () => { const m = X.U.modal; m.acts = []; m.on = 0; m.ans = null; X.U.fresh = true; sfx('tap'); }, pother: () => { X.U.modal = { type: 'practice' }; X.U.fresh = true; sfx('tap'); },
});
M.practice = m => {
  const s = X.s;
  if (!m.h) return { title: 'The practice barrel', cls: 'wide', body: `<p>Which tank do you want to live again?</p><div class="opts tanks">${H.oldTanks(s).map(h => { const v = H.wasWorth(s, h), p = s.practice?.[h.id]; return `<button type="button" id="pt-${h.id}" ${attr('ptank', h.id)}>${bunch(h.grape)}<span><b>${GRAPES[h.grape].name} ${h.year}</b>${C.STYLES[h.style].name}, picked ${h.picked}</span><small>${v} points${p ? `, best in practice ${p}` : ''}</small></button>`; }).join('')}</div>` };
  const h = m.h, l = X.U.prac = practiceLot(m), G = GRAPES[h.grape], was = H.wasWorth(s, h), title = `${G.name} ${h.year}, once more`;
  if (!m.on) return { title, cls: 'wide', body: `<p>${C.STYLES[h.style].name} from block ${h.block + 1}, picked ${h.picked} at ${h.oe} °Oe and ${h.ta0.toFixed(1)} g/l of acid. The first time it came to ${was} points by itself, with a touch of sulphites. Keep the tank and the yeast you had, or change them.</p>
  <h4>Tank</h4><div class="opts three">${Object.entries(C.VESSELS).map(([k, v]) => `<button type="button" id="pv-${k}" ${attr('pset', 'vessel:' + k)} aria-pressed="${m.vessel === k}"><b>${v.name}</b><span>${v.line}</span>${h.vessel === k ? '<small>What you used</small>' : ''}</button>`).join('')}</div>
  <h4>Yeast</h4><div class="opts pair">${['wild', 'packet'].map(k => `<button type="button" id="py-${k}" ${attr('pset', 'yeast:' + k)} aria-pressed="${m.yeast === k}"><b>${k === 'wild' ? 'Wild' : 'Packet'}</b>${h.yeast === k ? '<small>What you used</small>' : ''}</button>`).join('')}</div><div class="row">${btn('Start in October', 'pstart', undefined, { cls: 'big', ic: 'next' })}${btn('Another tank', 'pother')}</div>` };
  if (l.f.stage < 3) return { title, cls: 'wide', body: `<div class="two prac"><div class="vat"><div class="still">${kitArt(l.vessel)}${glass(mustColour(l), { fizz: C.fizzy(l.style) })}</div><ol class="steps">${['October', 'November', 'December'].map((t, i) => `<li class="${i === l.f.stage ? 'on' : i < l.f.stage ? 'done' : ''}">${t}</li>`).join('')}</ol>${m.acts.length ? `<ul class="notes">${m.acts.map((a, i) => `<li>${['October', 'November'][i]}: you ${H.DID[a]}</li>`).join('')}</ul>` : ''}${micro(l)}</div><div>${noseBox(l, { here: 1, ans: m.ans?.k === keyOf(l) ? m.ans : null })}<div class="acts">${Object.entries(C.ACTS).map(([k, a]) => btn(a.name, 'pact', k, { sub: a.line })).join('')}</div><div class="row">${btn('One step back', 'pback')}</div></div></div>` };
  const j = C.judge(C.blend([{ lot: l, share: 1 }]), 'touch'), top = Math.max(H.topOf(s, C.relive(s, { ...h, acts: [] }, { vessel: m.vessel, yeast: m.yeast })), j.score), d = j.score - was;
  return { title, cls: 'wide', body: `<div class="three"><div><b>${was}</b><span>the first time</span></div><div class="now"><b>${j.score}</b><span>now</span></div><div><b>${top}</b><span>the best this tank had in it</span></div></div>
  ${talk(guide(), j.score >= top - 1 ? 'happy' : d > 0 ? 'happy' : 'think', `<p>${j.score >= top - 1 ? 'There was nothing more to get out of it. Now do that in October, when it counts.' : d > 2 ? 'Better. You heard what it was saying this time.' : d >= -2 ? 'About the same place by another road. Go back a step and try something you would never do.' : 'Worse. Good. That is what the barrel is for.'}${m.was && j.score > m.was ? ' And your best with this one so far.' : ''}</p>`)}
  <ul class="notes">${m.acts.map((a, i) => `<li>${['October', 'November', 'December'][i]}: you ${H.DID[a]}</li>`).join('')}</ul>${clockRow(j.clocks)}${partMeters(j.parts)}<div class="row">${btn('Again', 'pagain', undefined, { cls: 'big', ic: 'turn' })}${btn('One step back', 'pback')}${btn('Another tank', 'pother')}</div>` };
};
