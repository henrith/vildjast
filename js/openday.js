// One day with the door open. Eight strangers, a table of bottles, and everybody wants something they cannot quite name.
// Pure logic: who comes, what they ask for, and which bottles would be a true answer. Everything is read off the wines themselves.
import { R, clamp, stream, lerp } from './rules.js';
import { GRAPES, SITES, fam, tag } from './world.js';
import { WINES } from './wines.js';
import { DISHES_EU, pair } from './pairing.js';
import { RIDDLES, CLAIMS } from './riddles.js';
import { GUESTS } from './folk_eu.js';
import { landOf } from './sim.js';

const FROM = { se: w => w.se, cz: w => /Moravia|Austria/.test(w.from), si: w => /Slovenia|Brda|Friuli/.test(w.from), it: w => /Piem|Piedmont/.test(w.from), es: w => /Spain/.test(w.from), fr: w => /Alsace/.test(w.from) };
// a real bottle, dressed like one of yours so the same questions can be asked of both
const guestWine = w => ({ id: 'r' + w.nr, name: w.name, maker: w.maker, year: w.year, type: w.type, clocks: w.c, tags: w.tags, alc: w.alc, score: 78, ref: w, grapes: [], natural: false });
export function layTable(s, ids) {
  const own = ids.map(id => s.cuvees.find(w => w.id === id)).filter(Boolean), r = stream(s.seed, 'table', s.year, s.openN || 0), land = landOf(s);
  const near = r.shuffle(WINES.filter(FROM[land] || FROM.se)), more = r.shuffle(WINES.filter(w => !near.includes(w))), pool = [...near, ...more].map(guestWine), out = [...own];
  // the neighbours bring what you do not have, so that the table is not five versions of the same thing
  while (out.length < 6 && pool.length) { const types = out.map(w => w.type), i = pool.findIndex(w => !types.includes(w.type)), j = i >= 0 && i < near.length + 6 ? i : 0; out.push(...pool.splice(j, 1)); }
  return r.shuffle(out);
}
const most = (T, f, gap) => { const v = T.map(f), top = Math.max(...v), at = v.indexOf(top), second = Math.max(...v.filter((_, i) => i !== at)); return top - second >= gap ? T[at] : null; };
const q = (kind, w, say, ok, why, hard = 0) => ({ kind, w, say, ok, why, hard });
const FAMSAY = { floral: 'flowers', redberry: 'red berries', darkberry: 'dark berries', citrus: 'citrus peel', tropical: 'a holiday somewhere warm', herbal: 'herbs', nutty: 'nuts', honey: 'honey', stone: 'apricots and peaches', spice: 'spice', earth: 'wet stones and earth', bread: 'a bakery', orchard: 'an apple tree' };
const wineName = w => (w.ref ? `${w.name} from ${w.maker}` : w.name);

// every true thing that can be asked about this table
export function questions(T, own, land) {
  const Q = [], add = x => x && Q.push(x);
  const top = (i, sign, gap, say, why) => { const w = most(T, x => sign * x.clocks[i], gap); if (w) add(q('clock', w, say, x => Math.abs(x.clocks[i] - w.clocks[i]) < gap * 0.8, `${wineName(w)} has ${['sweetness', 'body', 'acidity', 'grip'][i]} ${Math.round(w.clocks[i])}, ${sign > 0 ? 'the most' : 'the least'} on the table. ${why}`)); };
  top(2, 1, 0.6, 'Give me the sharpest thing you have. I want to feel it in my ears.', 'Acidity makes your mouth water. That is how you find it.');
  top(2, -1, 0.6, 'Something soft, please. My stomach has had a long week.', 'Low acid feels round and calm.');
  top(3, 1, 1, 'I want one that bites back. I eat walnuts with the skin on.', 'Grip is tannin. It dries your gums.');
  top(1, -1, 0.7, 'The lightest one. I came by bicycle and there is a hill.', 'Body is weight on the tongue, the way skimmed milk differs from cream.');
  top(1, 1, 0.7, 'The biggest, fattest, warmest one on the table. It is cold outside.', 'Alcohol, ripeness and time on the yeast all add weight.');
  top(0, 1, 1.5, 'I am told I have a sweet tooth. All thirty-two of them, actually.', 'The yeast left sugar behind.');
  const lo = most(T, x => -x.alc, 0.5); if (lo) add(q('alc', lo, 'Which one can I have two glasses of and still find my car? I am not driving it. I only want to find it.', x => x.alc <= lo.alc + 0.3, `${wineName(lo)} has ${lo.alc.toFixed(1)} per cent, the lowest here. Early picking means less sugar for the yeast.`));
  const kinds = { orange: ['A white wine made as if it were a red. I read about it on a bus.', 'White grapes, left on their skins. That gives the colour and the grip.'], petnat: ['Bubbles, but bottled before it had finished fermenting. The impatient sort.', 'Pét-nat. The last of the first fermentation happens in the bottle.'], sparkling: ['Bubbles that were put there on purpose, with a second fermentation in the bottle.', 'Sugar and yeast go into a finished wine, and the bottle does the rest.'], rose: ['A red grape that only got to sit with its skins for an afternoon.', 'Rosé. A few hours of skins, and then the press.'], sweet: ['Something that was still hanging there when everybody else had gone home.', 'Late grapes, so much sugar that the yeast gave up.'] };
  for (const t in kinds) { const l = T.filter(w => w.type === t); if (l.length && l.length < 3) add(q('type', l[0], kinds[t][0], x => x.type === t, kinds[t][1])); }
  for (const w of T) {
    for (const t of w.tags.slice(0, 4)) { const n = T.filter(x => x.tags.includes(t)).length; if (n < 3) add(q('tag', w, [`I can smell ${tag(t)} from here. It has been driving me mad since the gate. Which one is it?`, `My grandmother's kitchen smelled of ${tag(t)}. Do you have that in a glass?`, `Surprise me. But it has to smell of ${tag(t)}.`][(t.length + w.name.length) % 3], x => x.tags.includes(t), `That smell of ${tag(t)} is in ${wineName(w)}. Three or four smells are written on every tag.`, 1)); }
    const f = fam(w.tags[0]); if (FAMSAY[f] && T.filter(x => x.tags.filter(z => fam(z) === f).length > 1).length === 1 && w.tags.filter(z => fam(z) === f).length > 1) add(q('fam', w, `I would like a wine that smells of ${FAMSAY[f]}. All of it. Not just a hint.`, x => x.tags.filter(z => fam(z) === f).length > 1, `${wineName(w)}: ${w.tags.filter(z => fam(z) === f).map(tag).join(', ')}.`, 1));
    if (w.natural && T.filter(x => x.natural).length < 3) add(q('nat', w, 'Wild yeast, next to nothing added, and nobody tidying up afterwards. You know the kind.', x => !!x.natural, `${wineName(w)} may call itself natural. The neighbours' bottles say nothing about it, so do not promise it for them.`, 1));
    for (const [g, share] of w.grapes || []) if (RIDDLES[g] && (w.grapes.length === 1 || share > 0.45)) add(q('riddle', w, RIDDLES[g], x => (x.grapes || []).some(z => z[0] === g) || (x.ref && new RegExp(GRAPES[g].name, 'i').test(x.name)), `${GRAPES[g].name}. ${GRAPES[g].fact || ''}`, 2));
  }
  for (const d of DISHES_EU.filter(d => d.land === land || d.land === 'se')) { const p = T.map(w => [w, pair(w, d.F)]).sort((a, b) => b[1].points - a[1].points), [w, best] = p[0]; if (best.points < 64 || p[2][1].points > best.points - 9) continue; add(q('dish', w, `I have ${d.dish} in my bag. What goes with that?`, x => pair(x, d.F).points >= Math.max(64, best.points - 7), `${d.why} ${best.notes.find(n => n.v > 0)?.text || ''}`, 1)); }
  return Q.filter(x => T.some(w => !x.ok(w)) && T.filter(x.ok).length <= 3).map(x => ({ ...x, mine: own.includes(x.w) }));
}
// eight guests: easy questions first, no two of a kind in a row, and your own bottles are asked for more often than the neighbours'
export function guestList(s, T, n = 8) {
  const r = stream(s.seed, 'guests', s.year, s.openN || 0), own = T.filter(w => !w.ref), land = landOf(s), Q = r.shuffle(questions(T, own, land)), faces = r.shuffle(GUESTS), claims = r.shuffle([...CLAIMS.all.slice(), ...(CLAIMS[land] || []), ...(CLAIMS[land] || [])]).filter((c, i, a) => a.indexOf(c) === i), out = [], used = new Set(), said = new Set();
  for (let i = 0; i < n; i++) {
    const level = i < 2 ? 0 : i < 5 ? 1 : 2, last = out[i - 1]?.q.kind, score = x => (x.hard === level ? 3 : x.hard < level ? 1 : -2) + (x.mine ? 2.4 : 0) - (used.has(x.w.id) ? 0.8 * out.filter(o => o.q.w === x.w).length : 0) - (x.kind === last ? 3 : 0) - 0.9 * out.filter(o => o.q.kind === x.kind).length;
    const pick = Q.filter(x => !said.has(x.say)).sort((a, b) => score(b) - score(a))[0]; if (!pick) break; said.add(pick.say); used.add(pick.w.id);
    out.push({ face: faces[i % faces.length], q: pick, claim: i % 3 === 2 ? claims[(i / 3) | 0] : null });
  }
  return out;
}
// what a day like that is worth: right answers, steady pours, and whether anybody had to wait
export const verdict = o => clamp(0.35 + o.right / o.n * 0.62 + o.pours / o.n * 0.2 + o.claims * 0.05 + Math.min(4, o.best) * 0.03, 0.3, 1.4);
export const sellsMore = f => lerp(0.62, 1.3, clamp((f - 0.35) / 1, 0, 1));
export const dayName = s => SITES.find(x => x.id === s.siteId).day || 'Open farm Saturday';
export { FROM };
