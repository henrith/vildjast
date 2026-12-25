// The open cellar day: eight strangers, six bottles, one pair of hands.
import { X, A, M, btn, attr, open, esc, kr, icon } from './app.js';
import { R, clamp, stream } from './rules.js';
import { tag, SITES } from './world.js';
import * as O from './openday.js';
import * as Mk from './market.js';
import * as Flow from './flow.js';
import { landOf } from './sim.js';
import { TYPES } from './wines.js';
import { portrait, bottleArt, wineColour, GLASS } from './art.js';
import { GAMES, calm, key, hurryKey } from './play.js';
import { glassSvg, pour, POURED } from './pour.js';
import { first } from './field.js';
import { sfx } from './audio.js';
import { cardStrips } from './post_ui.js';

const stock = () => X.s.cuvees.filter(w => w.bottles >= 6), here = () => SITES.find(x => x.id === X.s.siteId);
export const bottleOf = w => (w.ref ? bottleArt({ type: w.type, label: { bg: w.ref.nr % 5, art: w.ref.nr % 7, font: w.ref.nr % 3, shape: w.ref.nr % 4 }, name: w.name.split(/[ ,]/).slice(0, 2).join(' '), year: w.year, cls: 'mini' }) : bottleArt({ type: w.type, colour: wineColour(w.p), label: w.label, name: w.name, year: w.year, grape: w.grapes[0][0], cls: 'mini' }));
export const shade = w => (w.p ? wineColour(w.p) : GLASS[w.type]);
const bars = w => `<span class="cl4">${[['Sweet', 0], ['Body', 1], ['Acid', 2], ['Grip', 3]].map(([l, i]) => `<span><i><b style="height:${clamp(w.clocks[i] / 12 * 100, 6, 100)}%"></b></i><em>${Math.round(w.clocks[i])}</em>${l}</span>`).join('')}</span>`;
export const wineCard = (w, k, { off = '', cls = '' } = {}) => `<button type="button" class="wc ${cls}" data-k="${k}" data-v="${w.id}"${off ? ' aria-disabled="true"' : ''} aria-label="${esc(w.name)}, ${TYPES[w.type]}. Sweetness ${Math.round(w.clocks[0])}, body ${Math.round(w.clocks[1])}, acidity ${Math.round(w.clocks[2])}, grip ${Math.round(w.clocks[3])}. ${w.alc.toFixed(1)} per cent. ${w.tags.slice(0, 4).map(tag).join(', ')}">${bottleOf(w)}<span class="wt"><b>${esc(w.name)}</b><small>${w.ref ? esc(w.maker) : 'Yours'} · ${TYPES[w.type]} · ${w.alc.toFixed(1)} %</small>${bars(w)}<small class="tg">${w.tags.slice(0, 4).map(tag).join(', ')}</small></span></button>`;

A.gate = () => open('gate', { ids: stock().sort((a, b) => b.score - a.score).slice(0, 4).map(w => w.id), fee: 250 });
M.gate = m => {
  const h = here(), abroad = landOf(X.s) !== 'se';
  return { title: h.day || 'Open farm Saturday', cls: 'wide', body: `<p>${h.dayLine || 'The gate is open, the coffee is on, and people pay for a tasting before they may buy a bottle.'} Eight guests come to the table, one at a time, and each of them wants something they cannot quite name. Read the bottles and pour the right one. The neighbours put a few of theirs on the table too.</p>
  <h4>Which of yours go on the table? Up to four</h4><ul class="winepick cols">${stock().map(w => `<li><button type="button" id="gw-${w.id}" ${attr('gwine', w.id)} aria-pressed="${m.ids.includes(w.id)}">${bottleOf(w)}<span><b>${esc(w.name)} ${w.year}</b><span>${TYPES[w.type]}, ${w.score} points, ${w.bottles} bottles</span></span></button></li>`).join('')}</ul>
  <h4>What do they pay to come in?</h4><div class="opts three">${Mk.TOURS.map(t => `<button type="button" id="fee-${t.id}" ${attr('gfee', t.id)} aria-pressed="${m.fee === t.id}"><b>${t.label.split(', ')[0]}</b><span>${t.label.split(', ')[1]}. ${{ 150: 'Most people, small bags.', 250: 'A bit of both.', 390: 'Fewer people, and they buy more each.' }[t.id]}</span></button>`).join('')}</div>
  ${abroad ? '' : `<p class="fact">Since 1 June 2025 Swedish growers may sell their own wine at the farm. The visitor first pays for a tour, lecture or tasting, has to be at least 20, and can take home ${R.farm.litresEach} litres.</p>`}<div class="row">${btn('Open the gate', 'ggo', undefined, { cls: 'big', off: m.ids.length ? '' : 'Pick a wine first' })}</div>` };
};
Object.assign(A, {
  gwine: v => { const m = X.U.modal; m.ids = m.ids.includes(v) ? m.ids.filter(x => x !== v) : [...m.ids, v].slice(-4); sfx('tap'); }, gfee: v => { X.U.modal.fee = +v; sfx('tap'); },
  ggo: () => { const m = X.U.modal; open('game', { game: 'openday', ids: m.ids, fee: m.fee, tune: landOf(X.s) === 'se' ? 'farm' : X.s.siteId, loud: 'soft', say: 'The open cellar day' }); },
});

const YES = ['“Oh. Oh yes.”', '“That is the one. How did you know?”', '“I am not saying anything. I am just going to stand here for a while.”', '“Pack me two.”', '“My husband will hear about this.”', '“Exactly what I meant and could not say.”'];
const NO = ['“Hm. It is wine, I will give you that.”', '“No. But thank you for trying.”', '“Did you hear what I said, or were you being kind?”', '“It is good. It is not what I asked for.”', '“I will finish it. Out of respect.”'];
const LATE = ['“Never mind, I will help myself.”', '“I can see you are busy. I will take whatever is nearest.”'];
GAMES.openday = (t, m) => {
  const s = X.s, T = O.layTable(s, m.ids), L = O.guestList(s, T), r = stream(s.seed, 'oddly', s.year, s.openN || 0), st = { i: 0, right: 0, pours: 0, claims: 0, streak: 0, best: 0, tips: 0, wrong: [], done: [], hint: true }, n = L.length, g = here(), WAIT = 26;
  const back = 'art/dare/yard.webp';
  const top = () => `<div class="gtop"><ol class="pips" aria-label="Guest ${Math.min(st.i + 1, n)} of ${n}">${L.map((_, i) => `<li class="${st.done[i] || (i === st.i ? 'now' : '')}"></li>`).join('')}</ol><p class="run">${st.streak > 1 ? `${st.streak} in a row` : ''}</p><p class="tip">${icon('coin')}${kr(st.tips)}</p>${hurryKey()}</div>`;
  const guestBox = (o, mood, words, extra = '') => `<div class="gguest" style="background-image:url(${back})"><div class="gface">${portrait(o.face, mood)}</div><div class="gsay"><b class="gname">${esc(o.face.name)}</b><p class="gq">${words}</p>${extra}</div></div>`;
  function guest() {
    const o = L[st.i]; if (!o) return finish(); let left = WAIT, gone = [];
    t.html(`${top()}${guestBox(o, 'calm', esc(o.q.say).replace(/^(?!“)(.*)$/s, '“$1”'), calm.on ? '' : '<div class="hurry" role="timer" aria-label="Patience"><i><b></b></i></div>')}<div class="gtable">${T.map(w => wineCard(w, 'pick')).join('')}</div><div class="gfoot">${st.hint ? key(`Ask ${first()}`, 'hint', undefined, { sub: 'Once today. Takes three wrong bottles off the table' }) : `<p class="fine">${st.i ? '' : 'Tap a bottle to pour it.'}</p>`}</div>`);
    sfx('door'); let shut = false;
    t.on.pick = v => { if (shut) return; const w = T.find(x => String(x.id) === v); if (gone.includes(w)) return; shut = true; sfx('cork'); glass(o, w, left); };
    t.on.hint = () => { st.hint = false; const bad = r.shuffle(T.filter(w => !o.q.ok(w))).slice(0, Math.min(3, T.filter(w => !o.q.ok(w)).length)); gone = bad; t.all('.wc').forEach(b => { if (bad.some(w => String(w.id) === b.dataset.v)) { b.classList.add('gone'); b.setAttribute('aria-disabled', 'true'); } }); t.html(`<p class="said">“Not those,” says ${first()}, without looking up from the bread.</p>`, '.gfoot'); sfx('blip'); };
    t.loop(dt => { if (shut) return true; if (calm.on) return; left -= dt; const b = t.$('.hurry b'); if (b) { b.style.width = `${clamp(left / WAIT * 100)}%`; b.classList.toggle('low', left < 8); } if (left <= 0) { shut = true; const w = r.pick(T.filter(x => !o.q.ok(x))); after(o, w, null, true); return true; } });
  }
  function glass(o, w, left) {
    const fizz = w.type === 'petnat' || w.type === 'sparkling';
    t.html(`${top()}<div class="pourbox">${glassSvg(shade(w), fizz, st.i < 2 || calm.on, bottleOf(w))}<div class="pourtext"><h3>${esc(w.name)}</h3><p>${st.i < 2 ? 'Hold to pour. Let go when the wine reaches the widest part of the glass, by the red mark.' : fizz ? 'Bubbles climb. Pour a little, wait, pour again.' : 'To the widest part of the glass.'}</p>${key('Hold to pour', 'pour', undefined, { cls: 'big hold' })}<p class="fine">Or hold the space bar.</p></div></div>`);
    if (fizz && st.i < 2) t.$('.pourtext p').textContent = 'Bubbles climb faster than wine. Pour a little, let the foam settle, then pour again up to the red mark.';
    pour(t, { fizz, done: p => t.after(620, () => after(o, w, p, false, left)) });
  }
  function after(o, w, p, late) {
    const ok = !late && o.q.ok(w), fine = p && (p.mark === 'perfect' || p.mark === 'good'); st.done[st.i] = ok ? 'ok' : 'bad';
    if (ok) { st.right++; st.streak++; st.best = Math.max(st.best, st.streak); } else { st.streak = 0; st.wrong.push({ q: o.q }); } if (p) st.pours += p.mark === 'perfect' ? 1 : p.mark === 'good' ? 0.6 : 0;
    const tip = ok ? 20 + Math.min(5, st.streak) * 10 + (p.mark === 'perfect' ? 20 : 0) : fine && !late ? 5 : 0; st.tips += tip; sfx(ok ? 'good' : 'bad'); const by = T.find(o.q.ok);
    const claim = o.claim, line = late ? r.pick(LATE) : ok ? r.pick(YES) : r.pick(NO);
    t.html(`${top()}${guestBox(o, ok ? 'happy' : 'sour', line, `${p ? `<p class="fine lt">${POURED[p.mark]}</p>` : ''}${tip ? `<p class="tipped">${icon('coin')} ${kr(tip)} in the jar</p>` : ''}`)}<div class="gend"><p class="${ok ? 'new' : 'warn'}">${ok ? 'Right.' : `It would have been ${by.ref ? '' : 'your '}${esc(by.name)}.`}</p><p class="fact">${esc(o.q.why)}</p><div class="claim"></div><div class="row">${claim ? '' : key(st.i + 1 < n ? 'Next, please' : 'Close the gate', 'next', undefined, { cls: 'big' })}</div></div>`);
    t.focus('[data-k=next]'); t.on.next = () => { st.i++; sfx('page'); guest(); };
    if (claim) { t.html(`<p class="said">The guest leans on the table. “By the way,” they say to everybody. “${esc(claim.say)}”</p><div class="row">${key('That is true', 'claim', 1)}${key('That is a myth', 'claim', 0)}</div>`, '.claim');
      t.on.claim = v => { t.on.claim = null; const yes = !!+v === claim.ok; if (yes) { st.claims++; st.tips += 20; } else st.wrong.push({ claim }); sfx(yes ? 'good' : 'bad'); t.html(`<p class="${yes ? 'new' : 'warn'}">${yes ? `Right, it is ${claim.ok ? 'true' : 'a myth'}. ${kr(20)} in the jar.` : `No. It is ${claim.ok ? 'actually true' : 'a myth'}.`}</p><p class="fact">${esc(claim.why)}</p>`, '.claim'); t.html(key(st.i + 1 < n ? 'Next, please' : 'Close the gate', 'next', undefined, { cls: 'big' }), '.gend .row:last-child'); t.focus('[data-k=next]'); }; }
  }
  function finish() {
    const fit = O.verdict({ n, right: st.right, pours: st.pours, claims: st.claims, best: st.best }), d = Mk.farmDay(s, m.ids, m.fee, fit, st.tips); s.bestDay = Math.max(s.bestDay || 0, st.right); const won = s.road ? [] : Flow.handed(s, Flow.checkWishes(s)); X.roadStar?.('day', st); sfx(st.right > n / 2 ? 'win' : 'coin');
    const word = st.right === n ? 'Not one of them left without what they came for' : st.right >= n - 2 ? 'They will talk about this' : st.right >= n / 2 ? 'A good day at the table' : 'Well, they liked the bread';
    t.html(`<div class="gfin"><h2>${word}</h2><ol class="crowd" style="background-image:url(${back})" aria-label="${st.right} of ${n} got what they asked for">${L.map((o, i) => `<li class="${st.done[i]}" style="--i:${i}">${portrait(o.face, st.done[i] === 'ok' ? 'happy' : 'sour')}</li>`).join('')}</ol><dl class="tally"><div><dt>got what they asked for</dt><dd>${st.right} of ${n}</dd></div><div><dt>bottles went home</dt><dd>${d.sold}</dd></div><div><dt>in the jar</dt><dd>${kr(st.tips)}</dd></div><div class="sum"><dt>in all, with the fees</dt><dd>${kr(d.money)}</dd></div></dl><p>${st.best > 2 ? `${st.best} right in a row. ` : ''}Word got round, and ${d.guests} people came in the end. ${d.lines.length ? `They took ${d.lines.map(l => `${l.q} ${esc(l.name)} at ${l.price} kr`).join(', ')}.` : ''}</p>${st.wrong.length ? `<h4>Worth remembering until next time</h4><ul class="notes">${st.wrong.slice(0, 5).map(o => `<li>${o.claim ? `“${esc(o.claim.say)}” ${o.claim.ok ? 'True.' : 'A myth.'} ${esc(o.claim.why)}` : esc(o.q.why)}</li>`).join('')}</ul>` : ''}${cardStrips(won)}<div class="row">${key('Sweep the yard', 'end', undefined, { cls: 'big' })}</div></div>`);
    t.on.end = () => t.end(); t.focus('[data-k=end]');
  }
  guest();
};
