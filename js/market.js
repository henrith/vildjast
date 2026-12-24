// Selling. A talk is a small state machine; every line is checked against the
// real wine or the real season, and every number the buyer uses can be explained.
import { R, clamp, round, stream, lerp, fame, taxPerBottle } from './rules.js';
import { TAGS, fam, tag, CRITTERS, SITES } from './world.js';
import { BUYERS, DISHES, TALES } from './buyers.js';
import { fairPrice, bones } from './cellar.js';
import { sellsMore } from './openday.js';
import { earn, spend, calendar, landOf } from './sim.js';

export const rel = (s, id) => (s.buyers[id] ??= { hearts: 0, met: false, visits: 0, known: [], left: null, bought: 0, scene: 0 });
// a plot close to town leaves more days for selling, a ferry ride away fewer
export const sellingDays = id => { const near = SITES.find(x => x.id === id).feel['Close to buyers']; return R.sale.days + (near >= 5 ? 1 : near <= 2 ? -1 : 0); };
// who can be reached from here: your own country first, then people further off once your name travels. Conny and Haruka turn up anywhere.
export const reach = s => { const l = landOf(s); return Object.keys(BUYERS).filter(id => { const b = BUYERS[id]; return !b.guide && (id === 'conny' || id === 'haruka' || (l === 'se' ? !b.land : !!b.land && (!s.road || b.land === l))); }); };
export const needOf = (s, id) => { const b = BUYERS[id]; return b.land && b.land !== landOf(s) ? Math.max(b.need, 22) + 6 * (id.length % 3) : id === 'haruka' && s.road ? 30 : b.need; };
export function openMarket(s) {
  const r = stream(s.seed, 'market', s.year), all = reach(s);
  s.saleDays = s.road ? 3 : sellingDays(s.siteId); s.panelDone = false; s.farmDone = 0; s.openDone = false;
  for (const id of all) {
    const b = BUYERS[id], x = rel(s, id);
    x.left = Math.round(r.int(...b.qty) * lerp(0.9, 1.35, x.hearts / 5) * (s.perk?.qty || 1) / 6) * 6; if (s.perk?.talk && !x.known.length) x.known.push(0); x.seenYear = 0;
  }
  // who comes knocking: Conny always does; others if they have heard of you
  const callers = r.shuffle(all.filter(id => id !== 'conny' && unlocked(s, id) && (s.rep + s.buyers[id].hearts * 12) > r.int(8, 80))).slice(0, 2);
  s.inbound = ['conny', ...callers];
}
export const unlocked = (s, id) => s.rep >= needOf(s, id) || rel(s, id).met;

export function match(s, b, w) {
  let n = 0;
  for (const x of b.wants) n += x.w * x.see(w, s);
  if (w.faults.mouse) n -= 16; if (w.faults.va) n -= 9; if (w.faults.stink) n -= 7;
  return n;
}
export function startTalk(s, id, w, { inbound = false, second = null } = {}) {
  const b = BUYERS[id], x = rel(s, id);
  if (!inbound && !second) s.saleDays--;
  const r = stream(s.seed, 'talk', id, s.year, w.id);
  const t = second || { id, inbound, patience: b.patience + (x.hearts >= 4 ? 1 : 0) + (s.perk?.talk ? 1 : 0), learned: [], said: [], deals: [] };
  t.w = w; t.phase = 'talk'; t.beat = 0; t.sold = false; t.counter = 0; t.told = false; t.claims = 0;
  t.interest = clamp(30 + s.rep * 0.14 + x.hearts * 5 + match(s, b, w) + (inbound ? 6 : 0) + clamp((w.score - 68) * 0.5, -10, 12), 4, 92);
  t.start = t.interest;
  // two things to talk about, then the price. A scene is never played twice: when a person has no more of them, food or the year takes its place.
  const other = r() < 0.5 ? 'pair' : 'story', scene = (x.scene || 0) < b.scenes.length ? 'scene' : other;
  const list = second ? ['describe'] : id === 'conny' ? [scene, 'describe'] : ['describe', scene];
  t.beats = list;
  t.hello = b.hello[!x.met ? 0 : x.hearts >= 3 ? 2 : 1];
  if (!second) { x.met = true; x.visits++; x.seenYear = s.year; }
  t.r = r.int(0, 1e9);
  t.cur = beat(s, t);
  return t;
}

// ---------- what you can say ----------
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
// ---------- standing orders ----------
// Friends do not need the whole performance every winter. They ring, you say a number they were already thinking of.
export const canOrder = (s, id) => { const x = rel(s, id); return x.bought > 0 && x.left >= 6 && (id === 'conny' ? x.visits > 0 && s.stats.sold > 0 : x.hearts >= 2 || (x.scene || 0) >= BUYERS[id].scenes.length); };
export function standing(s, id, w) {
  const b = BUYERS[id], x = rel(s, id), interest = clamp(30 + s.rep * 0.14 + x.hearts * 5 + match(s, b, w) + clamp((w.score - 68) * 0.5, -10, 12) + 12, 4, 92);
  return { price: Math.max(5, Math.round(Math.min(b.cap, fairPrice(s, w) * b.k * (R.sale.reserve + interest * R.sale.perInterest)) * R.sale.standing)), qty: Math.min(x.left, w.bottles), interest };
}
export const bestOrder = (s, id) => s.cuvees.filter(w => w.bottles >= 6).map(w => ({ w, ...standing(s, id, w) })).filter(o => o.qty >= 6).sort((a, b) => b.price * b.qty - a.price * a.qty);
export function order(s, id, w) {
  const o = standing(s, id, w), t = { id, w, interest: o.interest, deals: [], patience: 1 }; rel(s, id).seenYear = s.year; deal(s, t, o.price, o.qty); return o;
}
const DANISH = [['halvtreds', 50], ['tres', 60], ['halvfjerds', 70], ['firs', 80], ['halvfems', 90]];
function beat(s, t) {
  const b = BUYERS[t.id], x0 = rel(s, t.id), kind = t.beats[t.beat], r = stream(s.seed, 'beat', t.id, s.year, t.w.id, t.beat);
  if (!kind) return null;
  if (kind === 'describe') return { kind, ask: r.pick(['“So. What am I tasting?”', 'You pour. They swirl, sniff, and look at you. “Tell me about it.”', '“Describe it like I am not standing here with a glass in my hand.”']), opts: claimOptions(s, t, r) };
  if (kind === 'story') return { kind, ask: r.pick(['“And the year? What was it like?”', '“Give me something to tell the guests.”', '“Every bottle has a story. Well, the good ones.”']), opts: storyOptions(s, t, r) };
  if (kind === 'pair') {
    const menu = DISHES.filter(z => (z.land || 'se') === (b.land || 'se')), fresh = menu.filter(z => !(x0.ate || []).includes(z.id)), d = r.pick(fresh.length ? fresh : menu), ok = d.ok(t.w); (x0.ate ??= []).push(d.id);
    return { kind, fact: ok ? d.why : d.not, ask: `“Would you pour this with ${d.dish}?”`, opts: r.shuffle([
      { kind: 'pair', label: `“Yes. ${d.why}”`, right: ok, good: '“Exactly how I would think.”', bad: `They try it together. A silence. “${d.not}”` },
      { kind: 'pair', label: `“Honestly, no. ${d.not}”`, right: !ok, good: '“Someone who talks me out of a sale. I trust you now.”', bad: `“Really? I think it works. ${d.why}”` },
      { kind: 'pair', label: '“It goes with everything.”', right: false, good: '', bad: '“Nothing goes with everything. Not even salt.”' }]) };
  }
  // the buyer's own scene
  const x = x0, sc = b.scenes[x.scene % b.scenes.length]; x.scene++;
  if (sc.ask === 'NUMBERS') {
    const [word, n] = r.pick(DANISH), other = r.shuffle(DANISH.filter(z => z[1] !== n)).slice(0, 2);
    return { kind: 'scene', fact: sc.fact, ask: `He slides a note across the bar and says it out loud: “Hundrede og ${word}. Per bottle. For the good stuff.” How much is that?`, opts: r.shuffle([
      { kind: 'scene', label: `“${100 + n}.”`, gain: 14, reply: '“A Swede who can count in Danish! Free drinks! For her! For him! For them!”' },
      ...other.map(o => ({ kind: 'scene', label: `“${100 + o[1]}.”`, gain: -4, reply: `“No! ${n}! It is very simple. You take the twenties and then you cry.”` }))]) };
  }
  if (sc.a[0] === 'HONEST') {
    const p = t.w.parts, weak = Object.keys(p).sort((a, c) => p[a] - p[c])[0];
    const text = { fruit: '“The fruit. I missed the best moment to pick.”', balance: '“The balance. One part of it talks over the others.”', clean: '“It is not perfectly clean. Give it air.”', depth: '“Depth. The soil is still young, and it shows on the finish.”' };
    const others = r.shuffle(Object.keys(text).filter(k => k !== weak));
    return { kind: 'scene', fact: sc.fact, ask: sc.ask, opts: r.shuffle([
      { kind: 'scene', label: text[weak], gain: 16, reply: '“Yes. That is what I wrote.” She turns the page around so you can see it.' },
      { kind: 'scene', label: text[others[0]], gain: -5, reply: '“No. That part is fine. You were not listening to it.”' },
      { kind: 'scene', label: '“Nothing.”', gain: -9, reply: 'She puts down the pen.' }]) };
  }
  if (sc.a[0] === 'AGE') {
    const w = t.w, keeps = bones(w) >= 0.75; // the same sum that ages it in your own cellar
    return { kind: 'scene', fact: sc.fact, ask: sc.ask, opts: r.shuffle([
      { kind: 'scene', label: '“Now, while it is loud and young.”', gain: keeps ? 1 : 14, reply: keeps ? '“Hm. I think it has more to say.”' : '“Agreed. By the glass, this month.”' },
      { kind: 'scene', label: '“Give it two or three years. It has the bones.”', gain: keeps ? 15 : -7, reply: keeps ? '“Then I will buy it now and hide it from my staff.”' : '“With what? There is nothing there to hold it up.”' },
      { kind: 'scene', label: '“Tuesday.”', gain: 3, reply: 'One corner of her mouth moves. It may have been a tic.' }]) };
  }
  if (sc.a[0] === 'CRITTERS') {
    const n = Object.keys(s.critters).filter(k => k !== 'cat' && k !== 'orchid').length, names = Object.keys(s.critters).filter(k => k !== 'cat' && k !== 'orchid').map((k, i) => i ? CRITTERS[k].name.toLowerCase() : CRITTERS[k].name);
    return { kind: 'scene', fact: sc.fact, ask: sc.ask, opts: r.shuffle([
      { kind: 'scene', label: n ? `“${n} that I know by name. ${names.slice(0, 3).join(', ')}.”` : '“Me and a cat. I am working on it.”', gain: 4 + n * 2, reply: n > 3 ? 'She asks to be introduced.' : '“A beginning.”' },
      { kind: 'scene', label: '“Hundreds! Thousands!”', gain: n > 7 ? 5 : -6, reply: '“Which ones?” she asks, pen ready. You look at Korken for help.' },
      { kind: 'scene', label: '“Too many. The starlings ate my Solaris.”', gain: 7, reply: '“Then the starlings have good taste.”' }]) };
  }
  return { kind: 'scene', fact: sc.fact, ask: sc.ask, opts: r.shuffle(sc.a.map(([label, gain, reply]) => ({ kind: 'scene', label, gain, reply }))) };
}

export const canAsk = (s, t) => rel(s, t.id).known.length < BUYERS[t.id].wants.length;
export function say(s, t, i) {
  const b = BUYERS[t.id], x = rel(s, t.id);
  let d = 0, p = 0, reply = '', fact = t.cur?.fact || '';
  if (i === 'ask') {
    const next = b.wants.map((_, n) => n).filter(n => !x.known.includes(n))[0];
    x.known.push(next); d = 3; reply = `You ask, and then you actually listen. ${b.wants[next].learn}`; fact = '';
  } else {
    const o = t.cur.opts[i]; t.said.push(o.label);
    if (o.kind === 'claim') {
      if (!o.truth) { d = -13; p = -1; reply = 'They take another sip and frown. “Are we drinking the same wine?”'; }
      else if (o.rel) { d = 13; reply = pickLine(t, ['“Yes. Yes, that is it.”', 'They nod before you have finished the sentence.', '“That is what I have been looking for.”']); }
      else { d = 4; reply = pickLine(t, ['“True.” They wait for more.', '“Mm. Fair.”', '“I can taste that.” It does not seem to matter to them.']); }
      const w = b.wants.findIndex(z => z.t === o.topic); if (o.truth && o.rel && w >= 0 && !x.known.includes(w)) x.known.push(w);
    } else if (o.kind === 'pair') { d = o.right ? 13 : -6; reply = o.right ? o.good : o.bad; }
    else if (o.kind === 'story') { d = o.gain; reply = d > 11 ? 'They put the glass down to listen properly.' : d > 6 ? '“I can use that.”' : '“Right.” A polite sip.'; }
    else if (o.kind === 'tale') {
      const caught = b.sharp >= 2 || s.tales >= 3; s.tales++;
      if (caught) { d = -16; p = -1; reply = '“Is that so.” They do not write it down.'; fact = 'Tall tales work on trusting people and fail on sharp ones. Tell enough of them and everybody has heard.'; }
      else { d = 12; reply = '“No! Really?” They are delighted. You feel a very small pebble in your shoe.'; fact = 'It worked, and it was not true. Word travels: after three tall tales nobody believes you.'; }
    } else { d = o.gain; reply = o.reply; }
  }
  t.interest = clamp(t.interest + d, 0, 100); t.patience += p;
  t.beat++; t.cur = t.patience > 0 ? beat(s, t) : null;
  if (!t.cur) t.phase = 'price';
  return { d, p, reply, fact };
}
const pickLine = (t, a) => a[(t.r + t.beat * 7) % a.length];

// your own words, scored by Claude, held to the same limits as everything else
export function ownWords(s, t, v) {
  const fit = clamp(Math.round(v.fit), -2, 2), d = v.truthful ? [-9, -4, 2, 9, 15][fit + 2] : -13, p = v.truthful ? 0 : -1;
  t.interest = clamp(t.interest + d, 0, 100); t.patience += p; t.own = true; t.beat++;
  t.cur = t.patience > 0 ? beat(s, t) : null; if (!t.cur) t.phase = 'price';
  return { d, p, reply: v.reply, fact: '' };
}

// ---------- price ----------
export function worth(s, t) {
  const b = BUYERS[t.id];
  return Math.min(b.cap, fairPrice(s, t.w) * b.k * (R.sale.reserve + t.interest * R.sale.perInterest));
}
// what the player gets to see: a range that narrows the better you know them
export function guess(s, t) {
  const v = worth(s, t), x = rel(s, t.id), blur = 0.3 - x.known.length * 0.065 - x.hearts * 0.015, r = stream(s.seed, 'guess', t.id, s.year);
  const mid = v * (1 + (r() - 0.5) * blur * 0.7);
  return [Math.round(mid * (1 - blur) / 5) * 5, Math.round(mid * (1 + blur * 0.8) / 5) * 5];
}
export const wantsQty = (s, t) => Math.min(rel(s, t.id).left, t.w.bottles);
export function offer(s, t, price, qty) {
  const b = BUYERS[t.id], v = worth(s, t), x = rel(s, t.id);
  qty = Math.min(qty, wantsQty(s, t));
  // a bigger order earns the buyer a small discount in their head, so big asks need softer prices
  const lim = v * (1 - 0.06 * clamp((qty / Math.max(12, x.left)) - 0.5, 0, 0.5) * 2);
  if (price <= lim) {
    const cheap = price < lim * 0.82; deal(s, t, price, qty);
    return { r: 'yes', cheap, text: cheap ? b.cheap : b.yes, left: Math.round(lim - price) };
  }
  t.patience--;
  if (price > lim * 1.6) t.patience--;
  if (price > lim * R.sale.insultAt) t.interest = clamp(t.interest - 5, 0, 100);
  if (t.patience <= 0) { t.phase = 'done'; x.hearts = clamp(x.hearts - 0.3, 0, 5); return { r: 'bye', text: b.bye }; }
  if (price > lim * R.sale.insultAt) return { r: 'no', text: b.no };
  t.counter = Math.max(5, Math.round(lim * R.sale.counter));
  return { r: 'counter', price: t.counter, text: `“I could do ${t.counter} kronor.”` };
}
const alcoholTax = (s, n) => { const t = Math.round(n * taxPerBottle(landOf(s))); if (t) spend(s, t, 'Alcohol tax'); };
function deal(s, t, price, qty) {
  const x = rel(s, t.id), b = BUYERS[t.id], v = worth(s, t);
  earn(s, price * qty, `Sold to ${b.place}`); alcoholTax(s, qty); t.w.bottles -= qty; x.left -= qty; x.bought += qty; s.stats.sold += qty;
  s.stats.top = Math.max(s.stats.top || 0, price);
  // trust follows volume: two cases earn all of it, and one evening has a ceiling
  const part = clamp(Math.min(qty / R.sale.fullTrust, R.sale.visitCap - (t.trust || 0)), 0, 1); t.trust = (t.trust || 0) + part;
  const warm = clamp((t.interest - 48) / 75, -0.2, 0.7) + (price < v * 0.9 ? 0.2 : 0);
  if (t.id !== 'conny') { x.hearts = clamp(x.hearts + warm * part, 0, 5); fame(s, clamp((t.w.score - 62) * 0.085, -1.5, 2.6) * (b.cap > 300 ? 1.5 : 1) * part); }
  x.last = { year: t.w.year, name: t.w.name, price, qty };
  t.deals.push({ name: t.w.name, price, qty }); t.phase = 'done'; t.sold = true;
}

// ---------- Systembolaget's local shelf ----------
// Taste types and their limits as Systembolaget describes them for white and red wine.
export function shelfType(w) {
  const [, bo, ac, gr] = w.clocks.map(Math.round); // whole numbers, as printed
  if (w.type === 'red') return bo >= 8 ? 'Rich and spicy' : gr >= 7 ? 'Firm and nuanced' : bo >= 6 ? 'Fruity and flavourful' : 'Soft and berry-like';
  if (w.type === 'sweet') return 'Sweet';
  if (w.type === 'petnat' || w.type === 'sparkling') return 'Sparkling'; if (w.type === 'rose') return 'Rosé';
  if (bo >= 6) return 'Full and flavourful';
  if (w.tags.some(t => fam(t) === 'floral') && ac < 10) return 'Grapey and floral';
  return ac >= 9 ? 'Fresh and fruity' : 'Light and rounded';
}
export function panelQuiz(s, w) {
  const r = stream(s.seed, 'panel', s.year, w.id), pool = w.type === 'red' ? ['Rich and spicy', 'Firm and nuanced', 'Fruity and flavourful', 'Soft and berry-like'] : ['Sweet', 'Sparkling', 'Rosé', 'Full and flavourful', 'Grapey and floral', 'Fresh and fruity', 'Light and rounded'];
  const right = shelfType(w), temps = { white: '8 to 10 °C', orange: '10 to 12 °C', rose: '8 to 10 °C', petnat: '6 to 8 °C', sparkling: '6 to 8 °C', sweet: '8 to 10 °C', red: clk(w, 1) < 6 ? '14 to 16 °C' : '16 to 18 °C' };
  const dishes = r.shuffle(DISHES.filter(d => !d.land)), yes = dishes.find(d => d.ok(w)) || { dish: 'nothing much, just friends' };
  const no = dishes.filter(d => !d.ok(w)).slice(0, 2);
  const opt = (a, i, n) => r.shuffle([...new Set([a, ...r.shuffle(i.filter(z => z !== a))])].slice(0, n));
  return [
    { q: 'Which taste type goes on the shelf label?', opts: opt(right, pool, 3), right, why: w.type === 'red' ? 'Read the clocks in this order. Body from 8 is rich and spicy, grip from 7 is firm and nuanced, body from 6 is fruity and flavourful. The rest is soft and berry-like.' : 'Read the clocks in this order. Body from 6 is full and flavourful, flowers with acidity below 10 is grapey and floral, acidity from 9 is fresh and fruity. The rest is light and rounded.' },
    { q: 'Serving temperature?', opts: opt(temps[w.type], ['4 °C', '6 to 8 °C', '8 to 10 °C', '10 to 12 °C', '14 to 16 °C', '16 to 18 °C', '21 °C'], 3), right: temps[w.type], why: 'Cold sharpens acid and grip and hides aroma. The fuller the wine, the warmer it can go.' },
    { q: 'Which dish goes on the card?', opts: r.shuffle([yes.dish, ...no.map(d => d.dish)]), right: yes.dish, why: yes.why || 'Some wines need company more than food.' },
  ];
}
export const panelOk = w => (w.bottles < 90 ? 'They need at least 90 bottles to put it on a shelf.' : w.faults.mouse || w.faults.va || w.faults.stink ? 'The lab found a fault. Faulty wine does not go on the shelf.' : w.score < 60 ? 'The panel wants a score of at least 60.' : null);
export function panelSell(s, w, right) {
  const price = Math.round(fairPrice(s, w) * [0.58, 0.65, 0.72, 0.79][right]), qty = Math.min(w.bottles, Math.round((90 + s.rep * 1.9) * [0.7, 0.85, 1, 1.15][right] / 6) * 6);
  s.saleDays--; s.panelDone = true; earn(s, price * qty, 'Sold to Systembolaget, local range'); alcoholTax(s, qty); w.bottles -= qty; s.stats.sold += qty; fame(s, 1 + right * 0.6);
  return { price, qty };
}

// ---------- open farm Saturday ----------
export const TOURS = [
  { id: 150, label: '150 kr, A quick look', pull: 1.35, buys: 2.2 }, { id: 250, label: '250 kr, Tour and tasting', pull: 1.0, buys: 2.6 }, { id: 390, label: '390 kr, Tasting and lunch', pull: 0.7, buys: 3.4 },
];
// fit is how the day went: 0.3 a shambles, 1 a good day, 1.4 legend. Older saves may still send the name of a tour
export function farmDay(s, ids, fee, fit, tips = 0) {
  const r = stream(s.seed, 'farm', s.year, s.farmDone), t = TOURS.find(z => z.id === fee), animals = Object.keys(s.critters).length, here = SITES.find(x => x.id === s.siteId);
  const wines = ids.map(id => s.cuvees.find(w => w.id === id));
  const focusFit = clamp(fit, 0.3, 1.4), more = sellsMore(focusFit);
  const guests = Math.round(clamp((9 + s.rep * 0.42) * t.pull * lerp(0.8, 1.25, clamp(focusFit, 0, 1.4) / 1.4) * (s.critters.bumblebee || s.critters.bee ? 1.08 : 1) * (s.critters.stork ? 1.1 : 1) * (1 + Math.min(8, animals) * 0.012) * r.n(1, 0.08), 4, 60) * (s.perk?.guests || 1));
  let left = guests * R.farm.bottlesEach, sold = 0, money = guests * fee + tips; const lines = [];
  const want = wines.map(w => ({ w, love: clamp((w.score - 45) / 40, 0.1, 1.15) }));
  for (const { w, love } of want.sort((a, b) => b.love - a.love)) {
    const q = Math.min(w.bottles, left, Math.round(guests * t.buys * more * love / Math.sqrt(wines.length))), price = Math.round(fairPrice(s, w) * 1.12);
    w.bottles -= q; left -= q; sold += q; money += q * price; if (q) s.stats.top = Math.max(s.stats.top || 0, price); if (q) lines.push({ name: w.name, q, price });
  }
  if (s.perk?.tips) money += tips * (s.perk.tips - 1);
  if (s.kit.hive) money += guests * 35;
  earn(s, money, here.day || 'Open farm Saturday'); alcoholTax(s, sold); s.saleDays--; s.farmDone++; s.openDone = true; s.openN = (s.openN || 0) + 1; s.stats.sold += sold; fame(s, clamp((focusFit - 0.6) * 4, 0, 4));
  return { guests, sold, money, lines, focusFit };
}
export const expected = (s, w) => Math.round(fairPrice(s, w));
export { BUYERS };
