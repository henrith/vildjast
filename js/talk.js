// The talk: four rounds and then the price. Everything here is rules. What it looks like is in talk_ui.js, what they say in buyers.js, folk_eu.js and threads.js.
// Every line is checked against the real wine or the real season, and every krona the buyer moves can be explained.
import { R, clamp, stream, fame, taxPerBottle } from './rules.js';
import { TAGS, fam, tag, CRITTERS } from './world.js';
import { BUYERS, DISHES, TALES } from './buyers.js';
import { THREADS, MORE, LOCAL } from './threads.js';
import { why } from './quiz.js';
import { fairPrice, bones } from './cellar.js';
import { earn, spend, landOf } from './sim.js';
import { rel, match, isGuest } from './market.js';

// ---------- what a bottle is worth to somebody ----------
const S = R.sale;
// people have a ceiling, but nobody slams into it: the last quarter of the way up gets steeper and steeper
const soft = (x, top) => (x <= 0.75 * top ? x : top * (0.75 + 0.25 * (1 - Math.exp(-(x / top - 0.75) / 0.25))));
export const base = (s, id, w) => { const b = BUYERS[id]; return soft(fairPrice(s, w) * b.k, b.cap / S.room); };
const atInterest = i => S.reserve + i * S.perInterest;
// a bigger order earns the buyer a small discount in their head
const bulk = (x, q) => 1 - S.bulk * clamp(q / Math.max(12, x.left) - 0.5, 0, 0.5) * 2;
export const worth = (s, t, qty = wantsQty(s, t)) => base(s, t.id, t.w) * atInterest(t.interest) * t.mult * bulk(rel(s, t.id), qty);
// What you can see. Below lo they say yes at once, above hi never. The better you know them, the higher lo gets. How keen they are moves all of it.
// Somebody who is only polite stops in the middle of the range. Somebody who is delighted goes all the way to the top.
export function span(s, t, qty = wantsQty(s, t)) {
  const v = worth(s, t, qty), x = rel(s, t.id), down = clamp(S.blur - x.known.length * 0.08 - x.hearts * 0.02, 0.04, 0.3), hi = Math.round(v * (1 + t.up));
  return { v, lo: Math.max(5, Math.round(v * (1 - down))), hi, lim: Math.round(v + (hi - v) * clamp((t.interest - 55) / 30, 0, 1)), fair: v * (0.97 + 0.03 * (((t.r || 0) % 97) / 97)) };
}
// where the top was before anybody had said a word, for this many bottles. Everything above it was earned by talking
export const began = (s, t, qty) => Math.round(base(s, t.id, t.w) * atInterest(t.start) * bulk(rel(s, t.id), qty) * (1 + t.up));
export const counterAt = (s, t, qty) => Math.max(5, Math.round(span(s, t, qty).lim * S.counter));
export const guess = (s, t, qty) => { const z = span(s, t, qty); return [z.lo, z.hi]; };
// the two ends of the scale on the table: nothing in this talk can go outside them
export const scale = (s, t) => { const o = base(s, t.id, t.w); return [Math.floor(o * 0.45 / 5) * 5, Math.ceil(Math.max(o * atInterest(100) * (1 + t.up) * 1.16, 40) / 5) * 5]; };
export const wantsQty = (s, t) => Math.min(Math.round(rel(s, t.id).left * (t.lot ? 1.5 : 1) / 6) * 6, t.w.bottles);

export const liking = (s, id, w, inbound = false) => { const x = rel(s, id); return clamp(16 + s.rep * 0.11 + x.hearts * 4 + match(s, BUYERS[id], w) * 0.55 + clamp((w.score - 66) * 0.4, -6, 8) + (inbound ? 4 : 0), 4, 62); };

// ---------- how a visit goes ----------
const count = id => BUYERS[id].scenes.length;
export const threadsLeft = (id, x) => count(id) + (MORE[id]?.length || 0) - (x.scene || 0);
// every conversation is had once. Older saves may have heard an opening and nothing more, so those are picked up where they stopped
function nextThread(id, x) {
  const n = count(id), at = x.scene || 0; x.deep ??= [];
  if (at < n) return { i: at, open: true };
  const loose = [...Array(n).keys()].find(i => !x.deep.includes(i)); if (loose !== undefined && THREADS[id]) return { i: loose, open: false };
  return at < n + (MORE[id]?.length || 0) ? { i: at, open: true } : null;
}
const ABOUT = ['describe', 'why', 'pair', 'story'];
function plan(s, t, x, second) {
  if (second) return ['why', 'describe'];
  const n = x.visits || 0, turn = k => ABOUT[(n + k) % 4], here = `${t.id}_${landOf(s)}`;
  if (LOCAL[here] && !x.loc?.[landOf(s)]) { t.local = here; return LOCAL[here].q.length > 1 ? [turn(0), 'local', 'local', turn(1)] : [turn(0), 'local', turn(1), turn(2)]; }
  const th = t.thread = nextThread(t.id, x); if (!th) return [0, 1, 2, 3].map(turn);
  return t.id === 'conny' ? ['open', 'on', 'on', 'describe'] : [turn(0), 'open', 'on', 'on'];
}
export function startTalk(s, id, w, { inbound = false, second = null } = {}) {
  const b = BUYERS[id], x = rel(s, id), l = landOf(s), guest = isGuest(s, id);
  // one day at the winter fair is enough for every table there
  if (!inbound && !second && !(guest && s.fair === s.year)) s.saleDays--;
  if (guest) s.fair = s.year;
  const r = stream(s.seed, 'talk', id, s.year, w.id);
  const t = second || { id, inbound, patience: b.patience + (x.hearts >= 4 ? 1 : 0) + (s.perk?.talk ? 1 : 0), learned: [], said: [], deals: [], asked: false, own: 0 };
  const mood = second ? clamp((t.interest - 44) * 0.3, -6, 14) : 0; // a good glass makes them curious about the next one
  Object.assign(t, { w, phase: 'talk', beat: 0, step: 0, sold: false, counter: 0, streak: 0, mult: 1, lot: false, only: false, moves: [], up: 0.07 + r() * 0.06, r: r.int(0, 1e9), local: null, thread: null });
  t.interest = t.start = clamp(liking(s, id, w, inbound) + mood, 4, 70); t.beats = plan(s, t, x, second); [t.lo0, t.hi0] = guess(s, t);
  const loc = LOCAL[`${id}_${l}`];
  t.hello = second ? '' : loc && !x.loc?.[l] ? loc.first : loc && x.hearts < 3 ? loc.again : b.hello[!x.met ? 0 : x.hearts >= 3 ? 2 : 1];
  // they remember
  t.back = second ? '' : x.old && !x.back ? BACK[id] || '' : x.quote && x.quote.year < s.year ? QUOTED[(x.visits + id.length) % QUOTED.length](x.quote.text) : '';
  if (!second) { if (x.old) x.back = true; if (x.quote && t.back.includes(x.quote.text)) x.quote = { ...x.quote, year: 1e9 }; if (loc) (x.loc ??= {})[l] = 1; x.met = true; x.visits++; x.seenYear = s.year; }
  t.cur = beat(s, t);
  return t;
}
// somebody you sold to in another country
const BACK = {
  asger: '“You! Two countries and one bridge later! I told everybody about you. Some of it was true.”', madeleine: '“We have met. You poured something honest, and I went home and wrote it down.”', ondrej: '“I know you! We have met! Did you ever finish counting the tins?”', beatrice: '“You were on time then as well. One remembers that.”',
  luka: '“You again. I have your bottle on the shelf where I put things I trust. There are two things on it.”', jordi: '“THE FRIEND! Everybody, this is the friend I told you about!”', tilda: '“It is you. I still have a bit of your field under one nail.”', theo: '“Cousin! You have got thinner! This is an emergency!”',
  noor: '“We have met.” A pause. “That was a compliment.”', conny: '“I said we would meet again! I say it to everybody, but look!”', haruka: 'She opens the notebook at a page with your name on it. There is a feather in it.',
};
const QUOTED = [
  q => `“You said something last time. ‘${q}’ I have stolen it. It is on the wall now.”`, q => `“‘${q}’ I have used that on eleven guests. It worked on ten.”`,
  q => `“I told my mother what you said. ‘${q}’ She has started to say it herself.”`, q => `“‘${q}’ That was you, was it not? I have tried to say something better ever since.”`,
];

// ---------- the rounds ----------
// what counts as true is what the player can read on the clocks, in whole numbers
const clk = (w, i) => Math.round(w.clocks[i]);
const CLAIMS = [
  ['acid', w => clk(w, 2) >= 10, () => '“Feel the acidity. Like jumping off a jetty in May.”'],
  ['soft', w => clk(w, 2) <= 8, () => '“It is soft. There is hardly an edge on it.”'],
  ['light', w => clk(w, 1) <= 5, () => '“It is light on its feet. You could drink it standing in a boat.”'],
  ['full', w => clk(w, 1) >= 6, () => '“This one has shoulders. Full, almost chewy.”'],
  ['silky', w => clk(w, 3) <= 2, () => '“No grip at all. It just slides down.”'],
  ['grip', w => clk(w, 3) >= 4, () => '“It has grip. It holds on to your gums for a second.”'],
  ['dry', w => clk(w, 0) <= 1, () => '“Dry. The yeast left next to no sugar behind.”'],
  ['sweet', w => clk(w, 0) >= 3, () => '“There is some sweetness left in it.”'],
  ['lowalc', w => w.alc <= 11.6, w => `“Only ${w.alc.toFixed(1)} per cent. You can have lunch and still have an afternoon.”`],
  ['natural', w => w.natural, () => '“Wild yeast, next to no sulphur, nothing else.”'],
  ['funk', w => w.funk >= 20, () => '“It is a bit wild. Cider, hay, a farm in August.”'],
  ['clean', w => w.parts.clean >= 82 && w.funk < 22, () => '“Clean as a whistle. Nothing farmyard about it.”'],
  ['layers', w => w.parts.depth >= 68, () => '“Wait with it. It says something different every minute.”'],
];
const FAMTOPIC = { floral: 'floral', herbal: 'herbal', earth: 'earth', citrus: 'earth', redberry: 'fruit', darkberry: 'fruit', stone: 'fruit', orchard: 'fruit', tropical: 'fruit', honey: 'floral', greenberry: 'earth' };
const tagClaim = (t, truth) => ({ topic: FAMTOPIC[fam(t)] || 'other', truth, say: `“Put your nose in it. That is ${tag(t)}.”`, tag: t });

function claimOptions(s, t, r) {
  const b = BUYERS[t.id], w = t.w, care = new Set(b.wants.map(x => x.t));
  const syn = { type: ['light', 'natural'], balance: ['layers'], depth: ['layers'], volume: ['clean'], soil: ['natural'], herbal: ['herbal'], soft: ['soft', 'silky'] };
  const cares = k => care.has(k) || [...care].some(c => syn[c]?.includes(k));
  const all = CLAIMS.map(([topic, ok, say]) => ({ topic, truth: ok(w), say: say(w) }));
  for (const g of w.tags.slice(0, 4)) all.push(tagClaim(g, true));
  const mine = new Set(w.tags.map(fam)), wantFams = Object.keys(FAMTOPIC).filter(f => cares(FAMTOPIC[f]) && !mine.has(f));
  const absent = Object.keys(TAGS).filter(k => !w.tags.includes(k) && !mine.has(fam(k)) && (wantFams.length ? wantFams.includes(fam(k)) : true) && fam(k) !== 'funk');
  if (absent.length) all.push(tagClaim(r.pick(absent), false));
  const fresh = all.filter(c => !t.said.includes(c.say));
  const good = r.shuffle(fresh.filter(c => c.truth && cares(c.topic))), meh = r.shuffle(fresh.filter(c => c.truth && !cares(c.topic)));
  // the tempting lie: exactly what they want to hear, and not true
  const lie = r.shuffle(fresh.filter(c => !c.truth && cares(c.topic))), lie2 = r.shuffle(fresh.filter(c => !c.truth));
  const out = [good[0] || meh[0], (good[0] ? meh[0] : meh[1]) || good[1], lie[0] || lie2[0]].filter(Boolean);
  return r.shuffle(out).map(c => ({ kind: 'claim', label: c.say, topic: c.topic, truth: c.truth, rel: cares(c.topic) }));
}
function storyOptions(s, t, r) {
  const b = BUYERS[t.id], year = t.w.year, mine = s.stories?.[year] || [];
  const val = l => Object.entries(l.appeal).reduce((a, [k, v]) => a + v * (b.appeal[k] || 0), 0);
  const top = r.shuffle(mine).sort((a, c) => val(c) - val(a)), picks = [top[0], top[top.length - 1]].filter((x, i, a) => x && a.indexOf(x) === i);
  const out = picks.map(l => ({ kind: 'story', label: `“${l.story}”`, gain: Math.round(clamp(val(l) * 2.1, 1, 17)) }));
  if (!out.length) out.push({ kind: 'story', label: '“It was a quiet year. The grapes grew, we picked them.”', gain: 4 });
  out.push({ kind: 'tale', label: TALES[(s.year + r.int(0, 4)) % TALES.length] });
  return r.shuffle(out);
}
const DANISH = [['halvtreds', 50], ['tres', 60], ['halvfjerds', 70], ['firs', 80], ['halvfems', 90]];
const PART = { fruit: '“The fruit. I missed the best moment to pick.”', balance: '“The balance. One part of it talks over the others.”', clean: '“It is not perfectly clean. Give it air.”', depth: '“Depth. The soil is still young, and it shows on the finish.”' };
const CURE = {
  fruit: ['“Walk the rows every day that last week, and pick on taste.”', 'Sugar tells you when a grape can be picked, taste when it should be. In a warm September the best moment lasts a few days.'], balance: ['“Pick each grape on its own day, and take my time over the blend.”', 'Acid falls while sugar rises, and every grape does it at its own pace. Several small pickings give you something to blend with.'],
  clean: ['“Smell every tank every day, and do something the same week.”', 'A smell of struck match or egg is easy to air away early on. Leave it for months, and it turns into something no air can move.'], depth: ['“Feed the soil, keep the old vines, and let the wild yeast work.”', 'Depth is slow. Old vines give fewer grapes with more in them, and a mixed crowd of yeasts leaves more behind than a single packet does.'],
};
const weakest = w => Object.keys(w.parts).sort((a, c) => w.parts[a] - w.parts[c])[0];
const round_ = ([ask, ...rest]) => ({ kind: 'scene', ask, fact: rest[3] || '', opts: rest.slice(0, 3).map(([label, gain, reply]) => ({ kind: 'scene', label, gain, reply })) });
const mix = (q, r) => ({ ...q, opts: r.shuffle(q.opts) });

function beat(s, t) {
  const b = BUYERS[t.id], x = rel(s, t.id), r = stream(s.seed, 'beat', t.id, s.year, t.w.id, t.beat); let kind = t.beats[t.beat];
  if (!kind) return null;
  if (kind === 'local') return mix(round_(LOCAL[t.local].q[t.beats.slice(0, t.beat).filter(k => k === 'local').length]), r);
  if (kind === 'open' || kind === 'on') {
    const { i, open } = t.thread, n = count(t.id);
    if (kind === 'open' && !open) { t.step = 0; t.beats[t.beat] = kind = 'on'; } // this one was opened in an older game
    if (kind === 'open') { x.scene = i + 1; return i < n ? opening(s, t, b.scenes[i], r) : mix(round_(MORE[t.id][i - n][0]), r); }
    const q = i < n ? THREADS[t.id][i][t.step] : MORE[t.id][i - n][t.step + 1], lead = !open && t.step === 0 && b.scenes[i].ask.length > 12 ? b.scenes[i].ask : ''; t.step++;
    if (i < n && !x.deep.includes(i)) x.deep.push(i);
    if (!q) return beatOf(s, t, 'pair', r);
    return { ...(q === 'FIX' ? cure(t, r) : mix(round_(q), r)), lead };
  }
  return beatOf(s, t, kind, r);
}
function beatOf(s, t, kind, r) {
  const b = BUYERS[t.id], x = rel(s, t.id);
  if (kind === 'why') { const q = why(s, t.w, r, x.quiz || []); if (q) { x.quiz = [...(x.quiz || []), q.id].slice(-40); return q; } kind = 'describe'; }
  if (kind === 'describe') return { kind, ask: r.pick(['“So. What am I tasting?”', 'You pour. They swirl, sniff, and look at you. “Tell me about it.”', '“Describe it like I am not standing here with a glass in my hand.”']), opts: claimOptions(s, t, r) };
  if (kind === 'story') return { kind, ask: r.pick(['“And the year? What was it like?”', '“Give me something to tell the guests.”', '“Every bottle has a story. Well, the good ones.”']), opts: storyOptions(s, t, r) };
  const menu = DISHES.filter(z => (z.land || 'se') === (b.land || 'se')), fresh = menu.filter(z => !(x.ate || []).includes(z.id)), d = r.pick(fresh.length ? fresh : menu), ok = d.ok(t.w); (x.ate ??= []).push(d.id);
  return { kind: 'pair', fact: ok ? d.why : d.not, ask: `“Would you pour this with ${d.dish}?”`, opts: r.shuffle([
    { kind: 'pair', label: `“Yes. ${d.why}”`, right: ok, good: '“Exactly how I would think.”', bad: `They try it together. A silence. “${d.not}”` },
    { kind: 'pair', label: `“Honestly, no. ${d.not}”`, right: !ok, good: '“Someone who talks me out of a sale. I trust you now.”', bad: `“Really? I think it works. ${d.why}”` },
    { kind: 'pair', label: '“It goes with everything.”', right: false, good: '', bad: '“Nothing goes with everything. Not even salt.”' }]) };
}
// you have just said what is wrong with it. The next question is always the same
function cure(t, r) {
  const k = weakest(t.w), other = r.pick(Object.keys(CURE).filter(z => z !== k));
  return { kind: 'scene', ask: '“And what do you do about it next year?”', fact: CURE[k][1], opts: r.shuffle([
    { kind: 'scene', label: CURE[k][0], gain: 14, reply: '“Then I will ask for the next one as well.” It is written down, with a date.' },
    { kind: 'scene', label: CURE[other][0], gain: -3, reply: '“That was not what was wrong with it.”' },
    { kind: 'scene', label: '“Nothing. It was the weather.”', gain: -8, reply: '“It is always the weather,” somebody says at the next table.' }]) };
}
// the first round of a buyer's own scene
function opening(s, t, sc, r) {
  const { ask, fact } = sc;
  if (ask === 'NUMBERS') {
    const [word, n] = r.pick(DANISH), other = r.shuffle(DANISH.filter(z => z[1] !== n)).slice(0, 2);
    return { kind: 'scene', fact, ask: `He slides a note across the bar and says it out loud: “Hundrede og ${word}. Per bottle. For the good stuff.” How much is that?`, opts: r.shuffle([
      { kind: 'scene', label: `“${100 + n}.”`, gain: 14, reply: '“A Swede who can count in Danish! Somebody tell her! Tell him! Tell them!”' },
      ...other.map(o => ({ kind: 'scene', label: `“${100 + o[1]}.”`, gain: -4, reply: `“No! ${n}! It is very simple. You take the twenties and then you cry.”` }))]) };
  }
  if (sc.a[0] === 'HONEST') {
    const weak = weakest(t.w), others = r.shuffle(Object.keys(PART).filter(k => k !== weak));
    return { kind: 'scene', fact, ask, opts: r.shuffle([
      { kind: 'scene', label: PART[weak], gain: 16, reply: '“Yes. That is what I wrote.” The page is turned around so that you can see it.' },
      { kind: 'scene', label: PART[others[0]], gain: -5, reply: '“No. That part is fine. You were not listening to it.”' },
      { kind: 'scene', label: '“Nothing.”', gain: -9, reply: 'The pen is put down.' }]) };
  }
  if (sc.a[0] === 'AGE') {
    const keeps = bones(t.w) >= 0.75; // the same sum that ages it in your own cellar
    return { kind: 'scene', fact, ask, opts: r.shuffle([
      { kind: 'scene', label: '“Now, while it is loud and young.”', gain: keeps ? 1 : 14, reply: keeps ? '“Hm. I think it has more to say.”' : '“Agreed. By the glass, this month.”' },
      { kind: 'scene', label: '“Give it two or three years. It has the bones.”', gain: keeps ? 15 : -7, reply: keeps ? '“Then I will buy it now and hide it from my colleagues.”' : '“With what? There is nothing there to hold it up.”' },
      { kind: 'scene', label: '“Tuesday.”', gain: 3, reply: 'One corner of her mouth moves. It may have been a tic.' }]) };
  }
  if (sc.a[0] === 'CRITTERS') {
    const pets = Object.keys(s.critters).filter(k => k !== 'cat' && k !== 'orchid'), n = pets.length, names = pets.map((k, i) => (i ? CRITTERS[k].name.toLowerCase() : CRITTERS[k].name));
    return { kind: 'scene', fact, ask, opts: r.shuffle([
      { kind: 'scene', label: n ? `“${n} that I know by name. ${names.slice(0, 3).join(', ')}.”` : '“Me and a cat. I am working on it.”', gain: Math.min(15, 5 + n * 2), reply: n > 3 ? 'She asks to be introduced.' : '“A beginning.”' },
      { kind: 'scene', label: '“Hundreds! Thousands!”', gain: n > 7 ? 5 : -6, reply: '“Which ones?” she asks, pen ready. You look at Korken for help.' },
      { kind: 'scene', label: '“Too many. The starlings ate my Solaris.”', gain: 4, reply: '“Then the starlings have good taste.”' }]) };
  }
  return mix(round_([ask, ...sc.a, fact]), r);
}

// ---------- answering ----------
// going from curious to keen is easy, from keen to in love is not
const warm = (i, d) => (d <= 0 ? d : i >= 70 ? d * clamp((100 - i) / 30, 0.25, 1) : Math.min(d, 70 - i) + warm(70, Math.max(0, d - (70 - i))));
function shift(s, t, d, p = 0) { const was = guess(s, t)[1]; t.interest = clamp(t.interest + warm(t.interest, d)); t.patience += p; return guess(s, t)[1] - was; }
function next(s, t) { t.beat++; t.cur = t.patience > 0 ? beat(s, t) : null; if (!t.cur) t.phase = 'price'; }
// three good ones in a row, and they pull out a chair
function roll(t, d) { t.streak = d >= 11 ? t.streak + 1 : 0; if (t.streak !== 3) return false; t.streak = 0; t.patience++; return true; }
const pickLine = (t, a) => a[(t.r + t.beat * 7) % a.length];
const learn = (t, x, n) => { if (n < 0 || x.known.includes(n)) return ''; x.known.push(n); return BUYERS[t.id].wants[n].learn; };

// the dog at Chewie’s Bar: greet him, and the one behind the bar sees it. Once a visit.
export function pat(s, t) { if (t.patted || t.phase === 'done') return 0; t.patted = true; return shift(s, t, 4); }
export const canAsk = (s, t) => !t.asked && rel(s, t.id).known.length < BUYERS[t.id].wants.length;
// once you have had two rounds you may get to the point
export const canSkip = t => t.phase === 'talk' && t.beat >= 2;
export function skip(t) { t.phase = 'price'; t.cur = null; }

export function say(s, t, i) {
  const b = BUYERS[t.id], x = rel(s, t.id);
  if (i === 'ask') { // costs no round: listening never does
    const n = b.wants.findIndex((_, k) => !x.known.includes(k)), was = guess(s, t)[0]; t.asked = true; const kr = shift(s, t, 2);
    return { d: 2, p: 0, kr, lo: guess(s, t)[0] - was, fact: '', reply: `You ask, and then you actually listen. ${learn(t, x, n)}` };
  }
  const o = t.cur.opts[i]; let d = 0, p = 0, reply = '', fact = t.cur.fact || ''; t.said.push(o.label);
  if (o.kind === 'claim') {
    if (!o.truth) { d = -13; p = -1; reply = 'They take another sip and frown. “Are we drinking the same wine?”'; }
    else if (o.rel) { d = 13; reply = pickLine(t, ['“Yes. Yes, that is it.”', 'They nod before you have finished the sentence.', '“That is what I have been looking for.”']); learn(t, x, b.wants.findIndex(z => z.t === o.topic)); }
    else { d = 4; reply = pickLine(t, ['“True.” They wait for more.', '“Mm. Fair.”', '“I can taste that.” It does not seem to matter to them.']); }
  } else if (o.kind === 'pair') { d = o.right ? 13 : -6; reply = o.right ? o.good : o.bad; }
  else if (o.kind === 'story') { d = o.gain; reply = d > 11 ? 'They put the glass down to listen properly.' : d > 6 ? '“I can use that.”' : '“Right.” A polite sip.'; }
  else if (o.kind === 'tale') {
    const caught = b.sharp >= 2 || s.tales >= 3; s.tales++;
    if (caught) { d = -16; p = -1; reply = '“Is that so.” They do not write it down.'; fact = 'Tall tales work on trusting people and fail on sharp ones. Tell enough of them and everybody has heard.'; }
    else { d = 12; reply = '“No! Really?” They are delighted. You feel a very small pebble in your shoe.'; fact = 'It worked, and it was not true. Word travels: after three tall tales nobody believes you.'; }
  } else { d = o.gain; reply = o.reply; }
  const kr = shift(s, t, d, p), on = roll(t, d); next(s, t);
  return { d, p, kr, reply, fact, roll: on };
}

// ---------- your own words ----------
// Scored twice, for the person and for the wine. A good sentence of your own is worth more than any written line.
export const MANNER = [-7, -3, 1, 5, 8], WINE = [-5, -2, 2, 7, 11];
export function ownWords(s, t, v, text = '') {
  const b = BUYERS[t.id], x = rel(s, t.id), m = clamp(Math.round(v.manner) || 0, -2, 2), w = clamp(Math.round(v.wine) || 0, -2, 2), lie = v.truthful === false;
  const d = lie ? -13 : MANNER[m + 2] + WINE[w + 2], p = lie ? -1 : 0, fact = t.cur?.fact || ''; t.own++;
  if (!lie && Number.isInteger(v.want) && v.want >= 0 && v.want < b.wants.length) learn(t, x, v.want);
  const kr = shift(s, t, d, p), on = roll(t, d), kept = d >= 12 && text.length >= 12 && text.length <= 160;
  if (kept) { const line = { text, who: t.id, year: s.year, y: t.w.year, wine: t.w.name, d }; if (!x.quote || x.quote.year > s.year || x.quote.d <= d) x.quote = { text, year: s.year, d }; s.lines = [...(s.lines || []), line].sort((a, c) => c.d - a.d || c.year - a.year).slice(0, 24); }
  next(s, t); return { d, p, kr, reply: v.reply, fact, note: v.note || '', manner: m, wine: w, lie, roll: on, kept };
}

// ---------- the price ----------
// Small things that still move it once the number is on the table. Two in a talk, each of them once.
const MOVES = {
  air: { label: '“Give it a minute. Now smell it again.”', sub: 'Air helps some wines and hurts others', ok: () => true, run: (s, t) => {
    const w = t.w, bub = w.type === 'petnat' || w.type === 'sparkling', good = !bub && !w.faults.va && (w.faults.stink || w.parts.depth >= 62 || (w.type === 'red' && clk(w, 3) >= 6)), bad = bub || w.faults.va || w.type === 'rose';
    return good ? { d: 7, reply: w.faults.stink ? '“Oh. The match has gone out. There was a wine behind it.”' : 'They smell it again, and then once more. “Where did that come from?”', fact: w.faults.stink ? 'Reductive smells, like struck match, are light sulphur compounds. Air carries many of them off within minutes.' : 'Air lets the smells out of a firm or closed wine. That is all a carafe does.' }
      : bad ? { d: -5, reply: bub ? 'You both watch the last bubbles leave.' : '“It was better before.”', fact: bub ? 'Bubbles leave faster from a wine that is moved about and gets warm. Pour, and drink.' : 'Light, fragile or slightly volatile wines lose fruit in the air, and the vinegar steps forward.' }
        : { d: 1, reply: '“The same. But thank you for the minute.”', fact: 'Young, simple wines have shown you everything at once. There is nothing wrong with that.' };
  } },
  only: { label: '“Nobody else gets this one. Only you.”', sub: 'Worth more, but no other buyer can have it this winter', ok: (s, t) => t.id !== 'conny' && t.w.bottles > 6 && !t.w.only && !(t.w.out?.year === s.year && t.w.out.id !== t.id), run: (s, t) => { t.only = true; t.mult *= 1.09; return { d: 0, reply: '“Only here?” They look round the room, as if it had just become a little smaller and a little better.', fact: 'Being the only place in town that pours something is worth real money to a restaurant. Give it away with care, because you cannot sell it twice.' }; } },
  lot: { label: '“Take the lot, and I drive it here myself.”', sub: 'They take up to half as many again, at a slightly lower price', ok: (s, t) => t.w.bottles > wantsQty(s, t) + 5, run: (s, t) => { t.lot = true; t.mult *= 0.955; return { d: 0, reply: '“Up the stairs as well?” “Up the stairs as well.”', fact: 'A bigger order at a lower price can be the better deal: one drive, one invoice, and an empty shelf at home.' }; } },
  bag: { label: 'Put the cork back in and start to pack', sub: 'Works on somebody who really wants it', ok: () => true, run: (s, t) => { if (t.interest >= 58) { t.mult *= 1.055; return { d: 0, reply: '“Wait, wait. Sit down. I did not say no.”', fact: 'Being able to leave is the strongest card in any bargain. It only works if they would miss you.' }; } return { d: -4, p: -1, reply: '“Well, thank you for coming.” They hold the door. You have to unpack again.', fact: 'Pretending to leave only works on somebody who wants you to stay.' }; } },
  staff: { label: '“And two bottles for the staff. On the house.”', sub: 'Costs you two bottles', ok: (s, t) => t.w.bottles >= 38 && wantsQty(s, t) >= 36, run: (s, t) => { t.w.bottles -= 2; t.mult *= 1 + Math.min(0.06, 3 / wantsQty(s, t)); return { d: 0, p: 1, reply: 'Somebody in the kitchen says “I heard that!” in a voice full of love.', fact: 'The people who pour a wine decide what gets recommended. Growers have always known that.' }; } },
};
export const movesFor = (s, t) => (t.phase !== 'price' || t.moves.length >= 2 ? [] : Object.keys(MOVES).filter(k => !t.moves.includes(k) && MOVES[k].ok(s, t)).map(k => ({ id: k, label: MOVES[k].label, sub: MOVES[k].sub })));
export function move(s, t, k) {
  const was = guess(s, t)[1], o = MOVES[k].run(s, t); t.moves.push(k); shift(s, t, o.d, o.p || 0); t.counter = 0;
  if (t.patience <= 0 && (o.p || 0) < 0) t.phase = 'done'; // only a move that costs patience can end the evening
  return { p: 0, ...o, kr: guess(s, t)[1] - was, label: MOVES[k].label };
}
export function offer(s, t, price, qty) {
  const b = BUYERS[t.id], x = rel(s, t.id); qty = Math.min(qty, wantsQty(s, t)); const { lim, hi, v } = span(s, t, qty);
  if (price <= lim) {
    const kind = price < v * 0.86, top = price >= lim * 0.97, best = !!x.best && price > x.best.price; if (!x.best || price > x.best.price) x.best = { price, name: t.w.name, year: t.w.year };
    t.hi0 = began(s, t, qty); deal(s, t, price, qty); if (price - t.hi0 > (s.stats.talk || 0)) { s.stats.talk = price - t.hi0; s.stats.talkBy = { id: t.id, name: t.w.name, year: t.w.year, from: t.hi0, to: price }; } return { r: 'yes', cheap: kind, top, best, text: kind ? b.cheap : b.yes, over: price - t.hi0 };
  }
  t.patience--; if (price > hi * 1.5) t.patience--; const far = price > Math.max(hi, lim * S.insultAt);
  if (far) { t.interest = clamp(t.interest - 5); t.counter = 0; }
  if (t.patience <= 0) { t.phase = 'done'; x.hearts = clamp(x.hearts - 0.3, 0, 5); return { r: 'bye', text: b.bye }; }
  if (far) return { r: 'no', text: b.no };
  t.counter = counterAt(s, t, qty); return { r: 'counter', price: t.counter, text: `“I could do ${t.counter} kronor.”` };
}
export const alcoholTax = (s, n) => { const t = Math.round(n * taxPerBottle(landOf(s))); if (t) spend(s, t, 'Alcohol tax'); };
function deal(s, t, price, qty) {
  const x = rel(s, t.id), b = BUYERS[t.id], v = worth(s, t, qty);
  earn(s, price * qty, `Sold to ${b.place}`); alcoholTax(s, qty); t.w.bottles -= qty; x.left = Math.max(0, x.left - qty); x.bought += qty; s.stats.sold += qty; if (t.only) t.w.only = { id: t.id, year: s.year };
  t.w.out = { year: s.year, id: t.w.out?.year === s.year && t.w.out.id !== t.id ? '*' : t.id }; // who pours it this winter, * for more than one
  if (price > (s.stats.top || 0)) { s.stats.top = price; s.stats.topBy = { id: t.id, name: t.w.name, year: t.w.year, price }; }
  // trust follows volume: two cases earn all of it, and one evening has a ceiling
  const part = clamp(Math.min(qty / S.fullTrust, S.visitCap - (t.trust || 0)), 0, 1); t.trust = (t.trust || 0) + part;
  const heart = clamp((t.interest - 44) / 75, -0.2, 0.7) + (price < v * 0.86 ? 0.2 : 0);
  if (t.id !== 'conny') { x.hearts = clamp(x.hearts + heart * part, 0, 5); fame(s, clamp((t.w.score - 62) * 0.085, -1.5, 2.6) * (b.cap > 300 ? 1.5 : 1) * part); }
  x.last = { year: t.w.year, name: t.w.name, price, qty }; t.deals.push({ id: t.w.id, name: t.w.name, price, qty }); t.phase = 'done'; t.sold = true;
}

// ---------- standing orders ----------
// Friends do not need the whole performance every winter. They ring, you say a number they were already thinking of.
export const free = (s, w, id) => !w.only || w.only.year !== s.year || w.only.id === id;
export const canOrder = (s, id) => { const x = rel(s, id); return x.bought > 0 && x.left >= 6 && (id === 'conny' ? x.visits > 0 && s.stats.sold > 0 : x.hearts >= 2 || (x.scene || 0) >= count(id)); };
export function standing(s, id, w) {
  const x = rel(s, id), interest = clamp(liking(s, id, w) + S.phone, 4, 92), qty = Math.min(x.left, w.bottles);
  return { price: Math.max(5, Math.round(base(s, id, w) * atInterest(interest) * bulk(x, qty) * S.standing)), qty, interest };
}
export const bestOrder = (s, id) => s.cuvees.filter(w => w.bottles >= 6 && free(s, w, id)).map(w => ({ w, ...standing(s, id, w) })).filter(o => o.qty >= 6).sort((a, b) => b.price * b.qty - a.price * a.qty);
export function order(s, id, w) {
  const o = standing(s, id, w), t = { id, w, interest: o.interest, deals: [], patience: 1, mult: 1, up: 0 }; rel(s, id).seenYear = s.year; deal(s, t, o.price, o.qty); return o;
}

// ---------- what you have picked up along the way ----------
// every true thing somebody has told you over a glass, worked out from which conversations you have had
export function heard(s) {
  return Object.keys(s.buyers).filter(id => BUYERS[id]?.scenes && s.buyers[id].met).map(id => {
    const x = s.buyers[id], b = BUYERS[id], n = count(id), at = x.scene || 0, fact = q => (Array.isArray(q) ? q[4] : '');
    const facts = [...b.scenes.slice(0, at).map(z => z.fact), ...(x.deep || []).flatMap(i => (THREADS[id]?.[i] || []).map(fact)), ...(MORE[id] || []).slice(0, Math.max(0, at - n)).flatMap(q => q.map(fact)), ...Object.keys(x.loc || {}).flatMap(l => (LOCAL[`${id}_${l}`]?.q || []).map(fact))];
    return { id, facts: [...new Set(facts.filter(Boolean))] };
  }).filter(o => o.facts.length);
}
