// What earned a postcard: the wine, the buyer or the years behind it, in Birgitta's words, and what made it good.
// Written down the moment a wish comes true, because wines change and sell out. For games from before that, worked out afterwards.
import { R, kr } from './rules.js';
import { GRAPES, CRITTERS, tag } from './world.js';
import { twins, STYLES } from './cellar.js';
import { BUYERS } from './buyers.js';
import { heard } from './talk.js';
import { autopsy } from './help.js';

// the wishes that are about one wine. q is its score
export const WINE = {
  first:   () => true,
  natural: (w, q) => w.natural && q >= 78,
  fizz:    (w, q) => w.type === 'petnat' && q >= 80,
  amber:   (w, q) => w.type === 'orange' && q >= 84,
  trio:    (w, q) => q >= 84 && w.grapes.length >= 3,
  twin:    (w, q) => q >= 76 && twins(w.type, w.clocks, w.tags, 1)[0]?.match >= 92,
  sting:   (w, q) => w.clocks[2] >= 10.8 && q >= 74,
  gold:    (w, q) => w.type === 'sweet' && q >= 80,
  ninety:  (w, q) => q >= 90,
};
const low = x => (/^(Korken|Carniolan)/.test(x) ? x : x[0].toLowerCase() + x.slice(1)), list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`), n1 = x => x.toFixed(1);
const bottledAt = (s, w) => R.firstYear + (s.y0 || 0) + w.bottledIn - 1;

// the wine behind it. Later on: one that was already in glass that winter, judged as it was then
function wineFor(s, k, year) {
  if (k === 'first') { const w = s.cuvees[0]; return w && { w, q: w.first ?? w.score }; }
  // the first one ever to reach ninety is the one that did it, however it tastes today
  if (k === 'ninety') { const w = s.cuvees.find(x => (x.first ?? x.score) >= 90 && (!year || bottledAt(s, x) <= year)); if (w) return { w, q: w.first ?? w.score }; }
  const ok = WINE[k]; if (!year) return s.cuvees.filter(w => ok(w, w.score)).map(w => ({ w, q: w.score })).sort((a, b) => b.q - a.q)[0];
  return s.cuvees.filter(w => bottledAt(s, w) <= year).map(w => ({ w, q: [w.first ?? w.score, w.score].find(q => ok(w, q)), at: bottledAt(s, w) })).filter(x => x.q !== undefined).sort((a, b) => b.at - a.at || b.q - a.q)[0];
}
const SIDE = { fruit: 'fruit', balance: 'balance', clean: 'cleanliness', depth: 'depth' };
const good = w => (w.notes || []).filter(x => x.good === true).map(x => x.text);
// the choices that earned the most points: the same autumn lived again with one thing changed, as in “What happened to it?”. What Jonte did is his
const did = (s, w) => { try { const A = autopsy(s, w); if (!A || (w.first !== undefined && A.base !== w.first)) return []; return A.all.filter(d => d.k !== 'leaves' && !d.hand && d.diff >= 2).sort((a, b) => b.diff - a.diff).slice(0, 2).map(d => ({ n: d.diff, t: `${d.title}.`, or: `${d.alt.text.replace(/, .*/, '')}: ${d.alt.v} points` })); } catch { return []; } };
// a wine that grew into its card in the bottle
const aged = (w, q) => (w.first !== undefined && q > w.first ? [{ n: q - w.first, t: 'Kept it in the cellar.', or: `The day you bottled it: ${w.first} points` }] : []);
const strong = w => { const [k, v] = Object.entries(w.parts).sort((a, b) => b[1] - a[1])[0]; return `Its best side is ${SIDE[k]}, ${v} of 100.`; };
// as it was in the vineyard. Straw wine and noble rot lose water afterwards, and only then get the sugar they are pressed with
const oeOf = h => h.must?.[0] ?? h.oe, taOf = h => h.must?.[1] ?? h.ta0, AFTER = { straw: 'when it came down from the attic', noble: 'once the mould had drunk the water' };
const picked = w => {
  const h = w.how || []; if (!h.length) return ''; const d = list([...new Set(h.map(x => x.picked))]), o = h.map(oeOf), lo = Math.min(...o), hi = Math.max(...o), x = h[0];
  return h.length > 1 ? `Picked ${d}, at ${lo === hi ? lo : `${lo} to ${hi}`} °Oe.` : `Picked ${d}, at ${oeOf(x)} °Oe and ${n1(taOf(x))} g/l of acid${x.must && AFTER[x.style] ? `. It was ${x.oe} °Oe ${AFTER[x.style]}` : ''}.`;
};
// where the acid came from: ask the tank that has the most of it
const sharp = w => { const h = w.how || [], top = [...h].sort((a, b) => b.ta0 - a.ta0)[0]; return !top ? 'Acid only falls while a grape hangs, so it has to be caught in time.' : top.must ? 'When grapes lose water, the acid gets stronger along with the sugar.' : h.every(x => x.ripe < 0.8) ? 'Acid falls while a grape ripens, and you picked before it was gone.' : top.ripe < 0.8 ? 'One part was picked early, while the acid was still there, and it carries the rest.' : 'Ripe, and it still held on to its acid.'; };
const skins = w => {
  const h = w.how || [], on = h.filter(x => STYLES[x.style]?.type === 'orange'), off = h.filter(x => !on.includes(x)), names = [...new Set(on.map(x => x.grape))];
  if (!on.length || !off.length) return 'White grapes, left on their skins like a red. That is where the colour comes from';
  return `${names.some(g => off.some(x => x.grape === g)) ? 'Part of the' : 'The'} ${list(names.map(g => GRAPES[g].name))} lay on ${names.length > 1 ? 'their' : 'its'} skins like a red. That is where most of the colour comes from`;
};

const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const BYWINE = {
  first:   (w, q, W) => [`${W} has a name, ${w.type === 'petnat' ? 'a cap' : 'a cork'} and a label. Everybody remembers their first one.`, [`${w.made ?? w.bottles} bottles, and ${q} points.`]],
  natural: (w, q, W) => w.type === 'sparkling' ? [`${W} got ${q} points, and the label can tell the whole truth.`, [`Wild yeast in the base wine, and ${w.so2 ? `only ${w.so2} mg/l of` : 'no'} sulphites. The bubbles needed a little sugar and yeast, and you can say so.`]] : [`${W} got ${q} points, and there is nothing in it you would have to explain.`, [`Wild yeast, and ${w.so2 ? `only ${w.so2} mg/l of sulphites` : 'no sulphites added'}. The limit for a natural wine is ${R.naturalLimit}${w.so2 ? '' : ' mg/l'}.`]],
  fizz:    (w, q, W) => [`${W} got ${q} points. That is what a jetty is for.`, [`Acidity ${n1(w.clocks[2])} on the clock. Bubbles without acid just taste of foam.`, picked(w)]],
  amber:   (w, q, W) => [`${W} got ${q} points, and the colour is exactly right. I held it up against the leaves.`, [`${skins(w)}, and the grip: ${n1(w.clocks[3])} on the clock.`]],
  trio:    (w, q, W) => [`${W} got ${q} points. ${w.grapes.length === 3 ? 'Three' : w.grapes.length} grapes in one boat, and nobody fell in.`, [`${list(w.grapes.map(([g, x]) => `${GRAPES[g].name} ${Math.round(x * 100)} %`))}.`, `Depth ${w.parts.depth} of 100. One grape fills the gaps another one leaves.`]],
  twin:    (w, q, W) => { const t = twins(w.type, w.clocks, w.tags, 1)[0], c = i => `${Math.round(w.clocks[i])} against ${t.w.c[i]}`; return [`${W} is ${t.match} % like ${t.w.name} from ${t.w.maker}. I poured both and mixed up the glasses.`, [`Yours against theirs: body ${c(1)}, acidity ${c(2)}, grip ${c(3)}.`, t.same.length ? `Both smell of ${list(t.same.slice(0, 3).map(tag))}.` : '']]; },
  sting:   (w, q, W) => [`${W} has acidity ${n1(w.clocks[2])} on the clock and still got ${q} points. My teeth are singing.`, [`${picked(w)} ${sharp(w)}`.trim()]],
  gold:    (w, q, W) => [`${W} got ${q} points. You waited, and then you waited some more.`, [`Sweetness ${n1(w.clocks[0])} and acidity ${n1(w.clocks[2])}. Without the acid it would be syrup.`, picked(w)]],
  ninety:  (w, q, W) => [`${W} got ${q} points. That is ${COUNT[q - 89] || q - 89} more than I ever managed. I am happy for you, and I will be sour until Thursday.`, []],
};
const first = id => BUYERS[id]?.name.split(' ')[0], who = id => (BUYERS[id] ? `${first(id)} at ${BUYERS[id].place.replace(/^The /, 'the ')}` : '');
const pointsOf = (s, name, year) => { const w = s.cuvees.find(x => x.name === name && x.year === year); return w ? { w, text: `${w.name} has ${w.score} points.` } : null; };

// two mildews, two medicines. Sulphur is for the powdery one
const POWDERY = { whey: 'whey', horsetail: 'horsetail tea' }, DOWNY = { willow: 'willow bark', copper: 'copper' };
// facts that make sense on their own, without the conversation around them
const alone = f => f.length < 160 && !/^(It|Its|He|His|She|Her|They|Their|This|That|These|Those|Both|Neither|The same|So|But|The pond|The cutting|The wine (is still|waited)|The champagne houses say|Josef Veverka|A classic squeeze)\b|behind it/.test(f);
// year: the winter it was won, when we look back at an older game. Then only what was true by then may be said
const OTHER = {
  clean: (s, year) => {
    const h = s.history.filter(x => !year || x.year < year).slice(-3); if (h.length < 3) return null; const dry = [...h].sort((a, b) => a.rain - b.rain)[0], used = {}; let known = true;
    for (const { year: y } of h) { const l = s.stories?.[y]; if (!l) known = false; for (const e of l || []) if (POWDERY[e.key] || DOWNY[e.key]) (used[e.key] ??= []).push(y); }
    const say = M => Object.keys(M).filter(k => used[k]).map(k => `${M[k]} ${used[k].length > 2 ? 'every year' : `in ${list(used[k])}`}`), inst = say(POWDERY), wet = say(DOWNY), g = s.blocks.filter(b => b.grape && GRAPES[b.grape]);
    return [`No sulphur in ${list(h.map(x => x.year))}, and there were still grapes to pick.`, [`The driest of those years was ${dry.year}, with ${dry.rain} mm of rain. That is the hard one: powdery mildew does not need rain.`, inst.length ? `What the vines got instead: ${list(inst)}.` : known && !wet.length ? 'You did not spray anything else either.' : '', wet.length ? `${list(wet).replace(/^./, c => c.toUpperCase())} ${wet.length > 1 ? 'were' : 'was'} for the downy mildew, which does come with rain.` : '', !year && g.length && g.every(b => GRAPES[b.grape].rPM >= 0.6) ? 'And you planted grapes that mildew finds hard to bite.' : '']];
  },
  zoo: (s, year) => {
    const all = Object.entries(s.critters).filter(([k, y]) => CRITTERS[k] && k !== 'orchid' && (!year || y < year)).sort((a, b) => a[1] - b[1]); if (all.length < 8) return null; const [k] = all.at(-1);
    const need = +(CRITTERS[k].when.match(/soil above (\d+)/)?.[1] || 0), soil = Math.round(s.soil); // 60.4 is above 60, but does not look it
    const land = [soil === need && s.soil > need ? `living soil just above ${need}` : `living soil at ${soil}`, { meadow: 'a flower meadow between the rows', clover: 'clover between the rows' }[s.cover], s.kit.kestrel && 'a box for the kestrel', !s.natural.sulphur && !s.natural.copper && 'no sulphur or copper this year'].filter(Boolean);
    return [`I counted ${all.length} kinds of animals on your land and wrote them all down. Then something ate the list.`, [`${list(all.map(([z], i) => (i ? low(CRITTERS[z].name) : CRITTERS[z].name)))}.`, year ? '' : `What they came for: ${list(land)}.`, `Last to move in: ${low(CRITTERS[k].name)}. What it takes: ${low(CRITTERS[k].when)}.`], { k }];
  },
  friend: (s, year) => { const [id, x] = Object.entries(s.buyers).filter(([i]) => BUYERS[i]).sort((a, b) => b[1].hearts - a[1].hearts)[0] || []; if (!x || x.hearts < 3) return null; return [`${who(id)} has a chair for you, and nobody else is allowed to sit in it.`, [`${x.visits} ${x.visits === 1 ? 'visit' : 'visits'} and ${x.bought} bottles${year ? ' so far' : ''}.`, x.known.length ? `You found out what ${first(id)} looks for. ${x.known.map(k => BUYERS[id].wants[k].learn).join(' ')}` : 'Trust comes from wine they can sell, at a price they can live with.'], { b: id }]; },
  hands: (s, year) => { const ids = Object.keys(s.buyers).filter(i => BUYERS[i] && s.buyers[i].bought > 0); if (ids.length < 8) return null; if (year) return ['Eight people have shaken your hand and paid you afterwards. In that order, I hope.', [ids.length > 8 ? `When I went through your books there were already ${ids.length} of them.` : '', 'Many small customers are safer than one big one.']]; return ['Eight people have shaken your hand and paid you afterwards. In that order, I hope.', [`${list(ids.slice(0, 8).map(who))}.`, 'Many small customers are safer than one big one.'], { b: ids[0] }]; },
  price: (s, year) => {
    const known = !year && s.stats.topBy?.price >= 200 && s.stats.topBy, all = Object.entries(s.buyers).filter(([id]) => BUYERS[id]).flatMap(([id, x]) => [x.best, x.last].filter(z => z?.price >= 200 && (!year || z.year < year)).map(z => ({ id, ...z }))).sort((p, q) => p.price - q.price);
    // the save does not say when a sale was made, only that it was
    if (year && (all.length || s.stats.top >= 200)) { const z = all.at(-1); return ['Somebody paid 200 kr or more for one bottle of yours. I read it twice.', [z ? `In your books I also find ${who(z.id)}, who paid ${z.price} kr a bottle for ${z.name} ${z.year}.` : '', 'Points, your name and the talk before the price all pull it up.'], z ? { b: z.id } : {}]; }
    const b = known || all[0]; if (!b) return s.stats.top >= 200 ? ['Somebody paid 200 kr or more for one bottle of yours. I read it twice.', ['Points, your name and the talk before the price all pull it up.']] : null;
    const w = pointsOf(s, b.name, b.year); return [`${b.id ? who(b.id) : 'Somebody at your gate'} paid ${b.price} kr a bottle for ${b.name} ${b.year}. I read it twice.`, [`${w ? `${w.text} ` : ''}${b.id ? 'Points, your name and the talk before the price all pull it up.' : 'Points and your name pull it up, and so does a guest who has just walked between the rows.'}`], { ...(b.id && { b: b.id }), ...(w && { w: w.w.id }) }];
  },
  tongue: (s, year) => { const t = !year && s.stats.talkBy; if (t) return [`You talked ${who(t.id)} up from ${t.from} to ${t.to} kr a bottle, and they thanked you for it.`, [`That was ${t.name} ${t.year}. ${t.to - t.from} kr more a bottle than they had in mind.`], { b: t.id }]; return (s.stats.talk || 0) >= 30 ? ['You talked somebody up at least 30 kr a bottle, and they thanked you for it.', ['It pays to answer what they asked, and to say something true about the wine.']] : null; },
  ears: (s, year) => { const h = heard(s).sort((a, b) => b.facts.length - a.facts.length), n = h.reduce((a, o) => a + o.facts.length, 0); if (n < 30) return null; const one = h.flatMap(o => [...o.facts].reverse()).find(alone); if (year) return ['Thirty true things, and you learned them all by letting other people talk.', [`When I went through your notes there were ${n} of them, and nobody had told you more than ${who(h[0].id)}.`, one ? `One of them: ${one}` : ''], { b: h[0].id }]; return ['Thirty true things, and you learned them all by letting other people talk.', [`Nobody told you more than ${who(h[0].id)}: ${h[0].facts.length} of them.`, one ? `One of the thirty: ${one}` : ''], { b: h[0].id }]; },
};
// line: { who, text, kr }, the sentence that moved a buyer most, when this was won across a table. Only for the cards that are about that buyer
const LINED = ['price', 'tongue', 'friend'];
const quote = x => { const own = /^“/.test(x), t = x.replace(/^“|”$/g, '').trim(), cut = t.length > 90 ? `${t.slice(0, 90).replace(/\s+\S*$/, '').replace(/[.,;:!?]+$/, '')}…` : /[.!?…][’']?$/.test(t) ? t : `${t}.`; return own ? `“${cut}”` : ''; };

export const FORGOT = { msg: 'I wrote this one in a hurry and forgot to say what it was for. It was well deserved.', why: [], old: true };
// { msg, did: choices and what they were worth, why, w: wine id, b: buyer, k: animal }. year: the winter it was won, when we have to look back
export function proof(s, k, { year = 0, line = null } = {}) {
  let r = null;
  if (BYWINE[k]) { const x = wineFor(s, k, year); if (x) { const [msg, why] = BYWINE[k](x.w, x.q, `“${x.w.name}” ${x.w.year}`); const own = did(s, x.w), d = [...aged(x.w, x.q), ...own], facts = why.filter(Boolean); r = [msg, [...facts, ...(k === 'ninety' ? [picked(x.w)] : []), ...good(x.w).slice(0, 1), ...(own.length ? [] : [strong(x.w)])].slice(0, d.length ? Math.max(1, Math.min(2, 4 - d.length)) : 3), { w: x.w.id, did: d }]; } }
  else r = OTHER[k]?.(s, year);
  if (!r) return { ...FORGOT };
  const why = r[1].filter(Boolean); if (line?.kr > 0 && LINED.includes(k) && r[2]?.b === line.who && quote(line.text)) why.unshift(`What moved ${first(line.who)} most was ${quote(line.text)} That was worth ${kr(line.kr)} a bottle.`);
  return { msg: r[0], why: why.slice(0, 3), ...(r[2] || {}) };
}
