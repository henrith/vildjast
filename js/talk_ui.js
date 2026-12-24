// The talk at the bar: a bottle that fills with kronor, your own words, and the price. The rules are in talk.js, the judge in judge.js.
import { X, A, IN, M, btn, attr, open, say, icon, esc, kr, info, patch, render, save } from './app.js';
import { R, clamp, taxPerBottle } from './rules.js';
import { tag } from './world.js';
import { landOf } from './sim.js';
import * as Mk from './market.js';
import * as Flow from './flow.js';
import { TYPES } from './wines.js';
import { room, fetchFolk, bottleArt, wineColour } from './art.js';
import { sfx } from './audio.js';
import { react, playing, toggle, PLAYING } from './vibes.js';
import { Voice, moment, made, TROUBLE, LONGEST } from './voice.js';
import { PLACES, CHEWIE } from './places.js';

const B = Mk.BUYERS, first = b => b.name.split(' ')[0];
export const mini = w => bottleArt({ type: w.type, colour: wineColour(w.p), label: w.label, name: w.name, year: w.year, grape: w.grapes[0][0], cls: 'mini' });
export const stock = id => X.s.cuvees.filter(w => w.bottles >= 6 && (!id || Mk.free(X.s, w, id)));

// ---------- the room ----------
A.visit = id => { fetchFolk(Mk.placeOf(X.s, id)); sfx('knock'); open('choose', { id, into: X.s.inbound.includes(id) }); };
// the note in the corner: what is playing, and a way to make it stop
// on a small screen the sign folds away to its note after a few seconds, so that it does not cover a face
let signOf = '', signAt = 0;
const since = id => { if (signOf !== id + playing()) { signOf = id + playing(); signAt = performance.now(); } return ((performance.now() - signAt) / 1000).toFixed(1); };
const tune = id => (!PLAYING[id] ? '' : `<button type="button" class="tune" id="tune" style="--since:${since(id)}s" ${attr('hush')} aria-pressed="${playing()}" aria-label="${playing() ? `Playing: ${PLAYING[id]}. Turn it off` : 'Turn on the sound of this place'}">${icon(playing() ? 'note' : 'hush')}<span>${playing() ? PLAYING[id] : 'Quiet, please'}</span></button>`);
A.tomoves = () => { const h = document.getElementById('moves'); h?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); h?.focus({ preventScroll: true }); };
A.hush = () => { toggle(); sfx('tap'); };
const plate = b => `<p class="plate"><b>${b.name}</b><span>${Mk.isGuest(X.s, b.id) ? `At the winter fair, ${Mk.HALL[landOf(X.s)]}` : `${b.place}, ${b.town.replace(/^A /, 'a ')}`}</span></p>`;
const stand = (b, mood, was, m) => `<div class="stand${b.id === 'elis' ? ' withdog' : ''}">${room(b, mood, was, Mk.placeOf(X.s, b.id))}${tune(b.id)}${plate(b)}${b.id === 'elis' ? dog(m) : ''}</div>`;
// Chewie sits at the counter. You can always say hello to him, and Elis notices who does.
const dog = m => `<div class="dogs">${m.dog ? `<p class="dogsays" role="status">${m.dog}</p>` : ''}<button type="button" class="tune pats" id="pats" ${attr('pat')}>${icon('paw')}<span>${m.pats ? 'Scratch<i> him behind</i> the ear' : 'Say hello<i> to Chewie</i>'}</span></button></div>`;
A.pat = () => {
  const m = X.U.modal, x = Mk.rel(X.s, 'elis'), t = m.type === 'talk' ? m.t : null; m.pats = (m.pats || 0) + 1; if (m.span) m.from = m.span;
  if (m.pats === 1) { m.dog = CHEWIE.hello[Math.min(x.dog || 0, 2)]; x.dog = (x.dog || 0) + 1; sfx((x.dog || 0) % 2 ? 'bark' : 'dogpant'); } else { m.dog = CHEWIE.pats[(x.dog * 3 + m.pats) % CHEWIE.pats.length]; sfx(m.pats % 5 ? 'dogpant' : 'bark'); }
  if (t && Mk.pat(X.s, t) > 0) m.dog += ' <b>Elis saw that.</b>';
};
M.choose = m => {
  const s = X.s, b = B[m.id], x = Mk.rel(s, m.id), list = stock(m.id).filter(w => !m.t || (!m.t.deals.some(d => d.id === w.id) && m.t.w !== w));
  const real = !m.t && !Mk.isGuest(s, m.id) && PLACES[m.id];
  return { title: '', cls: 'wide scenebox', body: `<div class="meet">${stand(b, m.t ? 'happy' : 'calm', undefined, m)}<div class="say2"><h2>${m.t ? 'What else have you got in the bag?' : `What do you pour for ${first(b)}?`}</h2>${real && !x.bought ? `<p class="addr">${icon('pin')}<span>${real.about} <b>A real place.</b> ${first(b)} is made up.</span></p>` : ''}${x.known.length ? `<p>${x.known.map(k => b.wants[k].learn).join(' ')}</p>` : '<p>You do not know their taste yet, so trust your nose.</p>'}${x.best ? `<p class="fine">Your best price here so far: ${x.best.price} kr, for ${esc(x.best.name)}.</p>` : ''}
  <ul class="winepick">${list.map(w => `<li><button type="button" id="ch-${w.id}" ${attr('pour', w.id)}>${mini(w)}<span><b>${esc(w.name)} ${w.year}</b><span>${TYPES[w.type]}, ${w.score} points, ${w.bottles} bottles</span><span>Body ${Math.round(w.clocks[1])}, acidity ${Math.round(w.clocks[2])}, grip ${Math.round(w.clocks[3])}, ${w.alc.toFixed(1)} %${w.natural ? ', natural' : ''}</span><span>${w.tags.slice(0, 4).map(tag).join(', ')}</span></span></button></li>`).join('')}</ul></div></div>` };
};
A.pour = wid => {
  const s = X.s, m = X.U.modal, w = s.cuvees.find(x => x.id === wid); sfx('door'); setTimeout(() => sfx('cork'), 420);
  open('talk', { t: Mk.startTalk(s, m.id, w, { inbound: m.into, second: m.t || null }), lines: [], mood: 'calm', first: !m.t, text: '', ...(m.pats ? { pats: m.pats } : {}) }); if (m.pats) Mk.pat(s, X.U.modal.t);
  s.talk = X.U.modal; // the same object, so every save holds the talk as it stands
};
// the page was closed in the middle of a talk: sit down again where you were
X.resumeTalk = () => {
  const s = X.s, m = s?.talk; if (!m) return false; const w = s.cuvees?.find(x => x.id === m.t?.w?.id); if (!w || !B[m.t.id] || s.phase !== 'winter') { delete s.talk; return false; }
  m.t.w = w; for (const k of ['wait', 'err', 'from']) delete m[k]; fetchFolk(Mk.placeOf(s, m.t.id)); X.U.modal = m; X.U.fresh = true; return true;
};

// ---------- the bottle that fills with kronor ----------
// It lies on its side. Up to the dark wine they say yes at once, up to the pale wine they might, and every good answer pours in some more.
const MOOD = [[30, 'polite'], [48, 'curious'], [66, 'keen'], [85, 'very keen'], [101, 'in love with it']], moodWord = i => MOOD.find(([n]) => i < n)[1];
const roll = (from, to) => `<span class="spin" style="--from:${from};--n:${to}" aria-hidden="true"></span><span class="vh">${to}</span>`;
const now = m => Mk.guess(X.s, m.t, m.t.phase === 'price' ? m.qty : undefined);
export function pourer(m) {
  const { t } = m, s = X.s, b = B[t.id], sold = t.sold && t.deals.at(-1), [a, z] = m.scale ??= Mk.scale(s, t), [lo, hi] = sold ? m.span : (m.span = now(m)), [lo0, hi0] = m.from || [lo, hi], x = v => +(8 + clamp((v - a) / (z - a), 0, 1) * 584).toFixed(1), usual = Mk.expected(s, t.w), d = hi - hi0, up = hi - t.hi0, got = sold ? m.res?.over || 0 : 0, q = t.phase === 'price' ? m.qty : Mk.wantsQty(s, t), c = wineColour(t.w.p), fizz = ['petnat', 'sparkling'].includes(t.w.type);
  const fill = (cls, v0, v1, o) => `<g class="flow ${cls}" style="--x0:${x(v0)};--x1:${x(v1)}"><path d="M-620,-4 H-6 C2,14 -9,30 -2,48 C5,66 -8,84 -4,104 H-620Z" fill="${c}"${o ? ` opacity="${o}"` : ''}/></g>`;
  const talk = t.phase === 'done' ? (got > 0 ? `You talked it up <b>${got} kr</b> a bottle.` : '') : up > 0 ? `Talked up <b>${up} kr</b> a bottle. On ${q} bottles that is <b>${kr(up * q)}</b>.` : up < 0 ? `Down ${-up} kr a bottle since you sat down. It can still turn.` : `Every good answer moves this. There are ${q} bottles on the table.`;
  return `<div class="gauge"><div class="kpin"><div class="goes"><p><span>${first(b)} ${t.interest >= 85 ? 'would' : 'might'} go up to${info('purse')}</span><b>${roll(hi0, hi)} kr</b></p><p class="pat" role="img" aria-label="Patience ${Math.max(0, t.patience)}">${Array.from({ length: Math.max(0, t.patience) }, () => icon('cup')).join('')}<b>${Math.max(0, t.patience)}</b></p></div>
  <div class="lie">${d ? `<em class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${Math.abs(d)} kr</em>` : ''}<svg class="lying" viewBox="0 0 600 96" role="img" aria-label="${first(b)} is ${moodWord(t.interest)}. Yes at once up to ${lo} kronor, at most ${hi}."><defs><clipPath id="glass"><path d="M22,5 H380 C432,6 436,29 484,31 H570 V26 H592 V70 H570 V65 H484 C436,67 432,90 380,91 H22 C10,91 6,84 6,74 V22 C6,12 10,5 22,5Z"/></clipPath></defs>
  <g clip-path="url(#glass)"><rect width="600" height="96" class="empty"/>${fill('hi', hi0, hi, 0.5)}${fill('lo', lo0, lo)}${fizz ? [60, 118, 171, 226, 262].map((v, i) => `<circle class="bub" cx="${v}" cy="${70 - i * 9}" r="${3 + (i % 3)}" fill="#fff" opacity=".6" style="animation-delay:-${i * 0.5}s"/>`).join('') : ''}<path d="M20,17 H380 C420,18 430,38 480,40 H560" class="shine"/></g>
  <path d="M22,5 H380 C432,6 436,29 484,31 H570 V26 H592 V70 H570 V65 H484 C436,67 432,90 380,91 H22 C10,91 6,84 6,74 V22 C6,12 10,5 22,5Z" class="rim"/>${usual > a && usual < z ? `<path d="M${x(usual)},4 V92" class="mk dotty"/>` : ''}<path d="M${x(t.hi0)},4 V92" class="mk start"/>${t.phase === 'price' ? `<g class="hang" id="hang" style="transform:translateX(${x(m.price)}px)"><path d="M0,20 L-13,4 V-14 H13 V4Z"/><circle cy="-5" r="3.4"/></g>` : ''}</svg></div></div>
  <p class="keys"><span><i class="k lo" style="background:${c}"></i>Yes at once, up to ${lo} kr</span><span class="kmid"><i class="k first"></i>Where you started, ${t.hi0} kr</span><span><i class="k dotty"></i>Usual price, ${usual} kr</span></p>
  ${talk ? `<p class="talked${(t.phase === 'done' ? got : up) > 0 ? ' won' : ''}">${talk}</p>` : ''}</div>`;
}

// ---------- your own words ----------
const NUM = ['sweetness', 'body', 'acidity', 'grip'];
function notes(m) {
  const { t } = m, w = t.w, b = B[t.id], x = Mk.rel(X.s, t.id);
  return `<div class="peek"><p><b>${esc(w.name)} ${w.year}.</b> ${TYPES[w.type]}, ${w.alc.toFixed(1)} %. ${NUM.map((n, i) => `${i ? n : 'Sweetness'} ${Math.round(w.clocks[i])}`).join(', ')} of 12. Smells of ${w.tags.map(tag).join(', ')}. ${w.natural ? 'Natural.' : ''} Sulphites ${Math.round(w.so2)} mg/l.</p>${made(w).map(l => `<p>${esc(l)}</p>`).join('')}<p>${x.known.length ? `${first(b)}: ${x.known.map(k => b.wants[k].learn).join(' ')}` : `You do not know yet what ${first(b)} looks for.`}</p></div>`;
}
function ownBox(m) {
  const st = Voice.state(); if (st === 'off') return ''; const f = first(B[m.t.id]);
  if (st === 'ask') return `${m.err ? `<p class="warn" role="alert">${m.err}</p>` : ''}<p class="fine invite">Got an invitation word? Then you can answer ${f} in your own words. ${btn('Enter the word', 'word', undefined, { cls: 'soft' })}</p>`;
  return `<div class="mine${m.wait ? ' busy' : ''}"><label for="own"><b>Say it your way</b> ${m.t.beat ? '' : `<span>${f} listens for two things: how you talk to them, and what you know about wine. It can earn more than any line below.</span>`}</label>${m.err ? `<p class="warn" role="alert">${m.err}</p>` : ''}
  <textarea id="own" class="write" data-i="own" data-go="own" rows="3" maxlength="${LONGEST}" placeholder="${esc(HINT[m.t.cur.kind] || HINT.scene)}" ${m.wait ? 'readonly' : ''} aria-describedby="ownc"></textarea>
  <div class="ownrow">${btn(m.notes ? 'Put the notes away' : 'Peek at your notes', 'notes', undefined, { cls: 'soft', ic: 'book', on: !!m.notes })}<span class="fine" id="ownc">${count(m.text)}</span>${btn(m.wait ? `${f} is thinking…` : 'Say it', 'own', undefined, { cls: 'big', off: m.wait ? ' ' : '' })}</div>${Voice.hosted() ? '<p class="fine">Claude, an AI, plays the buyer. What you write here is sent to Anthropic, who make Claude, so do not write anything private.</p>' : ''}${m.notes ? notes(m) : ''}</div><p class="or"><span>or borrow a line</span></p>`;
}
const HINT = { describe: 'What does it taste of, and why?', why: 'You made it. How did that happen?', pair: 'Would you? What does the food do to the wine?', story: 'What happened that year?', scene: 'Answer as yourself.' };
const count = (x = '') => (x.length > LONGEST - 80 ? `${LONGEST - x.length} left` : '');
// the page is redrawn now and then, and what you are writing must survive that, caret and all
X.keep = () => { const el = document.getElementById('own'), m = X.U.modal; if (el && m?.type === 'talk' && el.value !== (m.text || '')) { el.value = m.text || ''; grow(el); } };
const grow = el => { el.style.height = 'auto'; el.style.height = `${Math.min(260, el.scrollHeight + 4)}px`; };
IN.own = (v, _, el) => { const m = X.U.modal; if (m?.type !== 'talk') return; m.text = v; if (el) grow(el); const c = document.getElementById('ownc'); if (c) c.textContent = count(v); };
A.notes = () => { const m = X.U.modal; m.notes = !m.notes; m.from = m.span; sfx('page'); };
A.own = async () => {
  const m = X.U.modal, t = m.t, text = (m.text || '').replace(/\s+/g, ' ').trim(); if (m.wait || t.phase !== 'talk') return; if (!text) { document.getElementById('own')?.focus(); say('Write something first. Anything at all.'); return; }
  // reading a written line out loud is the same as picking it
  const same = x => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), k = t.cur.opts.findIndex(o => same(o.label) === same(text)); if (k >= 0) { m.text = ''; A.line(k); return; }
  m.wait = true; m.err = ''; m.from = m.span; const cur = t.cur;
  try {
    const v = await Voice.hear(moment(X.s, t, B[t.id], m.lines, text)); m.wait = false; if (X.U.modal !== m || t.cur !== cur) return;
    const r = Mk.ownWords(X.s, t, v, text); m.text = ''; m.notes = false; answered(m, `“${text}”`, r);
  } catch (e) { m.wait = false; if (X.U.modal !== m) return; if (e?.code === 'word') Voice.setWord(''); m.err = TROUBLE[e?.code] || TROUBLE.down; m.from = m.span; sfx('bad');
    if (e?.code === 'not_granted') { Voice.setSample(null); if (Voice.state() === 'off') say('Then we keep to the written lines. They work just as well.'); }
    render(); save(); document.querySelector('.say2 .warn')?.scrollIntoView({ block: 'center' }); return; }
  render(); save();
};
const HOW = ['Ouch', 'Not quite', 'Fine', 'Good', 'Loved it'], KNOW = ['Wrong', 'A slip', 'Nothing about wine', 'Right', 'Sharp'];
const badge = (t, n, w) => `<span class="mark m${n + 2}">${t} <b>${w[n + 2]}</b></span>`;

// ---------- the talk ----------
const feel = (m, mood) => { m.was = m.mood; m.mood = mood; react(mood); };
const moodOf = t => (t.interest > 66 ? 'happy' : t.interest < 32 ? 'sour' : 'think');
function answered(m, me, r) { m.lines.push({ me, them: r.reply, ...r, from: m.span }); m.err = ''; feel(m, r.d > 6 ? 'happy' : r.d < 0 ? 'sour' : moodOf(m.t)); sfx(r.d > 6 ? 'good' : r.d < 0 ? 'bad' : 'pop'); if (r.roll) setTimeout(() => sfx('chime'), 300); chews(m, r.d > 6 ? 'happy' : r.d < 0 ? 'sour' : ''); bottom(); }
const chews = (m, k) => { if (m.t.id === 'elis') m.dog = k ? CHEWIE[k][m.lines.length % CHEWIE[k].length] : ''; };
const money = l => (l.d === undefined ? '' : l.more ? `${l.kr < 0 ? `−${-l.kr} kr a bottle, and ` : ''}${l.more} more bottles` : l.kr > 0 ? `+${l.kr} kr a bottle` : l.kr < 0 ? `−${-l.kr} kr a bottle` : l.d > 0 ? 'They liked that' : l.d < 0 ? 'They did not like that' : '');
const line = l => `${l.me ? `<p class="me">${esc(l.me)}</p>` : ''}<p class="them">${esc(l.them)}</p>${l.manner !== undefined ? `<p class="marks">${l.lie ? '<span class="mark m0">That was <b>not true</b></span>' : badge('The person', l.manner, HOW) + badge('The wine', l.wine, KNOW)}</p>` : ''}${money(l) || l.p ? `<p class="delta ${l.d < 0 || l.p < 0 ? 'down' : 'up'}">${money(l)}${l.p < 0 ? `${money(l) ? ', and ' : ''}one cup of patience gone` : l.p > 0 ? ', and one more cup of patience' : ''}</p>` : ''}${l.roll ? `<p class="onroll">${icon('star')} Three good ones in a row. They pull out a chair, and that is one more cup of patience.</p>` : ''}${l.note ? `<p class="fact note">${esc(l.note)}</p>` : ''}${l.fact ? `<p class="fact">${esc(l.fact)}</p>` : ''}${l.kept ? `<p class="fine kept">${icon('book')} Good line. It is in your field book now.</p>` : ''}`;
M.talk = m => {
  const s = X.s, t = m.t, b = B[t.id], w = t.w; if (t.phase === 'price') { const q = Mk.wantsQty(s, t); m.qty = clamp(m.qty ?? q, Math.min(6, q), q); t.hi0 = Mk.began(s, t, m.qty); }
  const box = inner => ({ title: '', cls: 'wide scenebox', x: false, say: `Talking to ${b.name}`, body: `<div class="meet">${stand(b, m.mood, m.was || m.mood, m)}<div class="say2">${pourer(m)}<div class="log" id="log" tabindex="-1" aria-live="polite">${m.first && m.lines.length < 1 ? `${t.back ? `<p class="them">${esc(t.back)}</p>` : ''}<p class="them">${esc(t.hello)}</p>` : ''}${m.lines.slice(-1).map(line).join('')}</div>${inner}</div></div>` });
  if (t.phase === 'talk') {
    const n = t.beats.length, i = t.beat;
    return box(`<div class="asks"><p class="rounds" aria-label="Round ${i + 1} of ${n}">${t.beats.map((_, k) => `<i class="${k < i ? 'was' : k === i ? 'is' : ''}"></i>`).join('')}<span>Round ${i + 1} of ${n}. ${esc(w.name)} ${w.year} in the glass</span></p>${t.cur.lead ? `<p class="fine lead">You talked about this last time: ${esc(t.cur.lead)}</p>` : ''}<p class="them ask">${esc(t.cur.ask)}</p></div>${ownBox(m)}<div class="col say">${t.cur.opts.map((o, k) => btn(esc(o.label), 'line', k, { off: m.wait ? ' ' : '' })).join('')}</div>
    <div class="aside">${Mk.canAsk(s, t) ? btn('“What do you look for in a wine?”', 'line', 'ask', { cls: 'soft', ic: 'ear', sub: 'Costs nothing. Listening never does' }) : ''}${Mk.canSkip(t) ? btn('“Let us talk money.”', 'skip', undefined, { cls: 'soft', ic: 'coin', sub: 'Go to the price now' }) : ''}</div>`);
  }
  if (t.phase === 'price') {
    const [a, z] = m.scale ??= Mk.scale(s, t), [lo, hi] = m.span = now(m), q = Mk.wantsQty(s, t); m.fair = Math.min(lo + (hi - lo) * 0.6, Mk.span(s, t, m.qty).fair); m.price = clamp(m.price ?? Math.round(t.interest >= 85 ? (lo + hi) / 2 : Math.min((lo + hi) / 2, m.fair)), a, z); const moves = Mk.movesFor(s, t);
    return box(`<div class="naming"><h3>Name your price</h3>${moves.length ? `<button type="button" class="lnk first" ${attr('tomoves')}>${t.moves.length ? 'One more small thing you could do first' : 'Or do a small thing first. It can raise the price'}</button>` : ''}<div class="price"><input type="range" id="price" data-i="price" min="${a}" max="${z}" step="1" value="${m.price}" aria-label="Price per bottle" aria-describedby="tot"></div><div class="tot" id="tot">${total(m)}</div>
    <div class="stepper"><span>Bottles<small>${m.qty > q * 0.55 && q > 12 ? 'A big order pulls the price down a little' : ''}</small></span>${btn('−', 'qty', -6, { cls: 'round', off: m.qty <= 6 ? ' ' : '' })}<b>${m.qty} of ${q}</b>${btn('+', 'qty', 6, { cls: 'round', off: m.qty >= q ? ' ' : '' })}</div>
    <div class="row">${btn('Offer it', 'offer', undefined, { cls: 'big' })}${t.counter ? btn(`Accept ${t.counter} kr`, 'accept') : ''}${btn('Thank them and leave', 'leave', undefined, { cls: 'soft' })}</div>
    ${moves.length ? `<h4 id="moves" tabindex="-1">Before you say a number</h4><p class="fine">You can do ${t.moves.length ? 'one' : 'two'} of these.</p><div class="moves">${moves.map(o => btn(o.label, 'move', o.id, { sub: o.sub })).join('')}</div>` : ''}</div>`);
  }
  const x = Mk.rel(s, t.id), d = t.sold && t.deals.at(-1), tax = taxPerBottle(landOf(s)), more = t.sold && x.left >= 6 && stock(t.id).some(o => o !== w && !t.deals.some(e => e.id === o.id)) && t.patience > 0, r = m.res;
  return box(`${d ? `<p class="sold">${d.qty} bottles at ${d.price} kr. <b>${kr(d.qty * d.price)}</b>${tax ? `, less ${kr(d.qty * tax)} in alcohol tax` : ''}.</p><ul class="after">${r.over > 0 ? `<li class="won">${icon('coin')}<span><b>${r.over} kr more a bottle</b> than ${first(b)} had in mind when you sat down. ${kr(r.over * d.qty)}, earned by talking.</span></li>` : ''}${r.top ? `<li>${icon('star')}<span><b>Right at the top.</b> There was not much more to get.</span></li>` : r.cheap ? `<li>${icon('heart')}<span><b>A kind price.</b> They will remember it the next time you meet.</span></li>` : ''}${r.best ? `<li>${icon('star')}<span><b>Your best price with ${first(b)}</b> so far.</span></li>` : ''}${t.only ? `<li>${icon('lock')}<span>${esc(w.name)} is only for ${first(b)} this winter.</span></li>` : ''}</ul>` : ''}${m.won?.length ? m.won.map(k => `<p class="wish">${icon('post')}<span><b>${Flow.WISHES[k].t}.</b> A postcard from Birgitta, with ${kr(Flow.WISHES[k].money)} in it.</span></p>`).join('') : ''}<div class="row">${more ? btn('Pour something else', 'more', undefined, { sub: `They can take ${x.left} more bottles` }) : ''}${btn('Say goodbye', 'bye', undefined, { cls: 'big' })}</div>`);
};
// what a number would sound like to them, in words
function zone(m) {
  const [lo, hi] = m.span, p = m.price, i = m.t.interest, f = first(B[m.t.id]);
  return p <= lo ? ['yes', 'Yes at once.'] : p > hi * R.sale.insultAt ? ['no', `${f} would laugh, and not with you.`] : p > hi ? ['no', `More than ${f} has in mind. It will cost you patience.`] : i >= 85 ? ['yes', `The mood is right. ${f} would go all the way to ${hi}.`] : p <= m.fair ? ['fair', 'A fair bet.'] : i >= 66 ? ['bold', 'Bold, but the mood is good.'] : i >= 48 ? ['bold', 'Bold. They like it, but how much?'] : ['bold', 'A gamble. So far they are only being polite.'];
}
const total = m => { const [k, text] = zone(m); return `<p><b>${m.price} kr</b> a bottle, ${kr(m.price * m.qty)} in all</p><p class="zone z-${k}">${text}</p>`; };
IN.price = v => { const m = X.U.modal, [a, z] = m.scale, g = document.getElementById('hang'); m.price = +v; if (g) g.style.transform = `translateX(${(8 + ((m.price - a) / (z - a)) * 584).toFixed(1)}px)`; patch('tot', total(m)); };
Object.assign(A, {
  line: v => { const m = X.U.modal, t = m.t; if (m.wait || t.phase !== 'talk') return; m.from = m.span; const me = v === 'ask' ? '“What do you look for in a wine?”' : t.cur.opts[+v].label; answered(m, me, Mk.say(X.s, t, v === 'ask' ? 'ask' : +v)); },
  skip: () => { const m = X.U.modal; if (m.wait) return; m.from = m.span; Mk.skip(m.t); m.lines.push({ me: '“Let us talk money.”', them: 'They lean back. “Let us.”' }); sfx('page'); bottom(); },
  qty: v => { const m = X.U.modal; m.from = m.span; m.qty = clamp(m.qty + +v, 6, Mk.wantsQty(X.s, m.t)); if (m.t.counter) m.t.counter = Mk.counterAt(X.s, m.t, m.qty); sfx('tap'); },
  move: k => { const m = X.U.modal, t = m.t; m.from = m.span; const q0 = m.qty, full = q0 === Mk.wantsQty(X.s, t), r = Mk.move(X.s, t, k); if (full) m.qty = Mk.wantsQty(X.s, t); r.kr = t.phase === 'price' ? now(m)[1] - m.from[1] : r.kr; if (r.kr > 0 && !r.d) r.d = 1; if (m.qty > q0) r.more = m.qty - q0; m.lines.push({ me: r.label, them: r.reply, ...r }); feel(m, r.d > 0 ? 'happy' : r.d < 0 ? 'sour' : moodOf(t)); sfx(k === 'air' ? 'pour' : r.d < 0 ? 'bad' : 'good'); if (t.phase === 'price') m.price = clamp(m.price + r.kr, ...m.scale); bottom(); },
  offer: () => settle(X.U.modal.price), accept: () => settle(X.U.modal.t.counter),
  leave: () => { const m = X.U.modal; m.from = m.span; m.t.phase = 'done'; m.lines.push({ them: '“Another time, then.”' }); }, bye: () => { X.U.modal = null; },
  more: () => { const m = X.U.modal; open('choose', { id: m.t.id, into: m.t.inbound, t: m.t }); },
});
function settle(price) {
  const s = X.s, m = X.U.modal; m.from = m.span; const q = m.qty, r = Mk.offer(s, m.t, price, q); m.res = r; m.lines.push({ me: `“${q} bottles at ${price}.”`, them: r.text });
  if (r.r === 'yes') { feel(m, 'happy'); m.won = s.road ? [] : Flow.checkWishes(s); sfx('coin'); react('sold'); chews(m, 'sold'); } else { feel(m, r.r === 'counter' ? 'think' : 'sour'); sfx(r.r === 'counter' ? 'pop' : 'bad'); if (r.r === 'counter') m.price = Math.round((price + r.price) / 2); } bottom();
}
// after an answer: on a wide page the words come up under the bottle, on a phone we go back up to the face
const bottom = () => setTimeout(() => {
  const sh = document.getElementById('sheet'), box = sh?.querySelector('.say2'), l = box?.querySelector('.log'); if (!l) return; l.focus({ preventScroll: true }); // so that a second Enter does not answer the next question
  const g = box.querySelector('.gauge'), lid = getComputedStyle(g).position === 'sticky' ? g.offsetHeight : 0, behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  if (innerWidth <= 760) sh.scrollTo({ top: 0, behavior }); else box.scrollTo({ top: Math.max(0, box.scrollTop + l.getBoundingClientRect().top - box.getBoundingClientRect().top - 12 - lid), behavior });
}, 40);

// ---------- the invitation word ----------
A.word = () => { const back = X.U.modal; open('word', { back, text: Voice.word() }); };
M.word = m => ({ title: 'An invitation word', body: `<p>With it, buyers can hear what you write in your own words. Claude plays the buyer and judges two things: how you talk to them, and what you know about wine.</p><label class="fld" for="wordin">Your word<input id="wordin" type="text" data-i="word" data-go="wordok" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(m.text)}"></label><p class="fine">It is kept in this browser and nowhere else. What you write to a buyer goes through the game’s own server to Claude. That server does not save it, but do not write anything private.</p>${m.note ? `<p class="${m.ok ? 'new' : 'warn'}" role="status">${m.note}</p>` : ''}<div class="row">${btn(m.busy ? 'Knocking…' : m.ok ? 'Good' : 'Try the word', m.ok ? 'wordback' : 'wordok', undefined, { cls: 'big', off: m.busy ? ' ' : '' })}${Voice.word() ? btn('Forget the word', 'wordoff', undefined, { cls: 'soft' }) : ''}${m.ok ? '' : btn('Not now', 'wordback', undefined, { cls: 'soft' })}</div>` });
IN.word = v => { X.U.modal.text = v; X.U.modal.ok = false; };
A.wordback = () => { const { back } = X.U.modal; X.U.modal = back || null; if (back) { back.from = back.span; back.err = ''; X.U.fresh = true; } };
A.wordoff = () => { Voice.setWord(''); const m = X.U.modal; m.text = ''; m.ok = false; m.note = 'Forgotten.'; };
A.wordok = async () => { const m = X.U.modal; if (m.busy) return; const w = (m.text || '').trim(); if (!w) { m.ok = false; m.note = 'Write the word first.'; return; } Voice.setWord(w); m.busy = true; m.note = ''; try { await Voice.check(); m.ok = true; m.note = 'That is the one. The door is open.'; } catch (e) { m.ok = false; m.note = e.code === 'word' ? 'Nobody here knows that word.' : TROUBLE[e.code] || TROUBLE.down; if (e.code === 'word') Voice.setWord(''); } m.busy = false; if (X.U.modal === m) render(); };
