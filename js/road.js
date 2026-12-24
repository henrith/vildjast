// The Long Way Round: one red estate car, six growers to learn from, and a long table waiting at home.
// Rules only. The same vineyard engine runs every stop, with a smaller piece of ground and other people.
import { R, clamp, round, stream, fame } from './rules.js';
import { GRAPES, SITES, grapesOf } from './world.js';
import * as Sim from './sim.js';
import { bones, fairPrice } from './cellar.js';
import { DISH, pair } from './pairing.js';
import { reach } from './market.js';

const main = (w, g) => w.grapes[0][0] === g && w.grapes[0][1] > 0.5, made = (w, k) => w.styles?.includes(k), NOBLE = ['rieslinga', 'pinotgris', 'gewurz'];
export const START = 60000, PASS = [62, 68, 70, 72, 73, 74], PRICE = [0.85, 1.1, 1.5, 1.9, 2.4, 2.9], CASE = 6, BOOT = 12;
export const STOPS = [
  {
    id: 'kulla', who: 'birgitta', grapes: ['solaris', 'souvignier', 'rondo', 'pinot', 'johanniter', 'muscaris'], dishes: ['potatis', 'kantarell', 'rodbeta'],
    letter: ['Every third autumn I drove this road, and in every village there is somebody who still owes me dinner. My knees will not do it any more. So take the car. Korken comes with it, that was never up for discussion.',
      'Work one vintage with me first, so I know you will not embarrass us. Then south. Stay with each of them until you have learned the thing they do better than anybody else, and put a couple of cases in the boot before you leave.',
      'When you come home there will be a long table in the garden, and everybody who taught you anything will be sitting at it. You bring the wine.'],
    lesson: ['The ordinary things on the right day', 'Air between the leaves, a taste before you pick, and wine you can stand behind. Nothing here is a trick. Everything further south builds on it.'],
    wine: { t: 'A wine worth the petrol', d: 'Bottle anything that scores 72 or more.', ok: w => w.score >= 72 },
    dare: { game: 'openday', t: 'Open farm Saturday', d: 'Open the gate, and give five guests of eight the wine they were asking for.', at: 'sell' },
    keep: ['thermos', 'barometer', 'notebook'], bye: '“Drive on the right. Eat what you are given. And call when you have crossed a border.”',
  },
  {
    id: 'morava', who: 'vlasta', dishes: ['knedliky', ['zelnacka', 'lokse', 'husa']], learn: 'straw',
    letter: ['You came all the way in that? Then you have earned a glass. Sit, sit. Not there, that one is wet, I am painting. We whitewash the cellars and put a blue foot on them, so that you find home again after a long evening.',
      'Here half the village owns a row of vines and the other half owns a trumpet. On Saint Martin\'s night they all come down the lane and somebody has to pour. This year it is you.',
      'And I will teach you straw wine. You pick bunches without a single bad berry, you hang them in my attic, and you leave them alone until after New Year. By law three months. By my grandmother, until they look like her.'],
    lesson: ['Straw wine', 'Hang healthy, ripe bunches in the attic until the new year. Two thirds of the water leaves and all the sugar stays, so one block becomes a few small, golden bottles. One rotten berry spoils its neighbours, so sort hard.'],
    wine: { t: 'Gold from the attic', d: 'A straw wine that scores 76 or more.', ok: w => made(w, 'straw') && w.score >= 76 },
    dare: { game: 'kost', t: 'The brotherhood\'s koštýř', d: 'Blind tasting against three of Moravia\'s most confident noses. First to six points.' },
    keep: ['kostyr', 'blue', 'rattle'], bye: '“Go before I start singing. And paint something blue when you get home.”',
  },
  {
    id: 'brda', who: 'zoran', dishes: ['tocfurbo', ['frtalja', 'jota', 'cvetje']], learn: 'skins',
    letter: ['Good. You are here.', 'The ground is called opoka. It was the bottom of a sea and it falls apart when it rains, and it rains. The walls hold the ground. We hold the walls.',
      'White grapes, on their skins, until spring. After two weeks it is orange. After two months it is hard, and you will think you have ruined it. Then it lets go. I cannot tell you when. You will taste it.'],
    lesson: ['Months on the skins', 'White grapes ferment like a red and then simply stay on their skins until spring. The tannin first climbs and then softens. It only works with thick, fully ripe, healthy skins. Rebula was born for it.'],
    wine: { t: 'The wine that let go', d: 'A Rebula, months on its skins, that scores 78 or more.', ok: w => made(w, 'skins') && main(w, 'rebula') && w.score >= 78 },
    dare: { game: 'wall', t: 'Zoran\'s wall', d: 'The rain took a piece of the terrace. Put it back without mortar, so that it stands the next one.' },
    keep: ['hammer', 'ivy', 'broom'], bye: 'Zoran looks at the car for a long time. “The left rear tyre,” he says. It is the nicest thing he has said all year.',
  },
  {
    id: 'langhe', who: 'pina', dishes: ['tajarin', ['bagna', 'cisra', 'somadaj']], learn: 'botte',
    letter: ['Cerea! That is how one says hello politely here, and in this cellar one is polite. To the casks first, then to me. They are older.',
      'Nebbiolo is the first to wake up in spring and the last to go to bed in autumn, and in between it complains. It gives you tar and roses and a grip like my late husband\'s handshake. Everyone wants to sweeten it with new barrels. We do not.',
      'We hold the skins down with boards, under the wine, for a month. And then it goes into a cask so big that it forgets there is any wood. After that you need only one thing, and they do not sell it in shops.'],
    lesson: ['Submerged cap, big old cask', 'Boards keep the skins under the surface for about a month, so the tannin comes out slowly and evenly. Then the wine rests in a cask far too big and too old to taste of wood. It wants fully ripe grapes with real grip.'],
    wine: { t: 'Tar and roses', d: 'A Nebbiolo from the big cask that scores 78 or more.', ok: w => made(w, 'botte') && main(w, 'nebbiolo') && w.score >= 78 },
    dare: { game: 'truffle', t: 'Out with Tabui', d: 'Three in the morning, a wood in the fog, and a dog who knows more than you do. Find three white truffles before dawn.' },
    keep: ['jar', 'phrase', 'cushion'], bye: '“You drive carefully. And you write. By hand. With an envelope.”',
  },
  {
    id: 'penedes', who: 'merce', dishes: ['tomaquet', 'calcots', ['escalivada', 'musclos']], learn: 'trad',
    letter: ['Finally! We have been waiting with lunch since Tuesday. Leave the bags, leave the cat, the cat already knows where the kitchen is.',
      'Three grapes, one bubble. Macabeu picks itself early, Parellada floats, and Xarel·lo carries them both home. You make a dry little base wine out of each, blend them, add some sugar and yeast, and put a cap on. Then it ferments once more in the bottle, and we turn every single one of them by hand.',
      'And at the end you add nothing. That is the difficult part. Oh, and on Sundays we build people. You look like you would do well at the bottom.'],
    lesson: ['Second ferment in the bottle', 'Pick early, while the acid is high, and make dry base wines. Blend them, then bottle with a little sugar and yeast. The second ferment gives about six bars of pressure, and months on the dead yeast give bread and depth. Nothing is added at the end.'],
    wine: { t: 'Three grapes, one bubble', d: 'A bottle-fermented sparkling wine from at least two grapes that scores 78 or more.', ok: w => w.type === 'sparkling' && w.grapes.length > 1 && w.grapes[1][1] > 0.1 && w.score >= 78 },
    dare: { game: 'castell', t: 'Sunday in the square', d: 'Raise a tower of people, and take it down again. It only counts when everybody is back on the ground.' },
    keep: ['sash', 'chalk', 'porro'], bye: '“You are leaving? Now? There is still lunch!”',
  },
  {
    id: 'alsace', who: 'odile', dishes: ['kougelhopf', ['ziwelkueche', 'choucroute', 'munster', 'girolles']], learn: 'noble',
    letter: ['You are wet. No? Well, you will be. In autumn the fog comes up in the morning, and in the afternoon the sun is out, and between the two of them they feed the only mould I have ever been fond of.',
      'It makes tiny holes in the skin and drinks the water. The sugar it leaves for us, which I think is decent of it. In wet weather the very same mould turns grey and eats everything. So you go through the rows, and you go again, and you take only the berries that are ready.',
      'My neighbours have finished picking by then, and stand at the fence to watch. That is also part of the tradition.'],
    lesson: ['Noble rot', 'Botrytis with dry afternoons shrivels the berries and concentrates sugar, acid and flavour. In the rain the same fungus is grey rot and ruins everything. So wait, watch the forecast, and pick berry by berry. The other road here is the Gentil: a blend with at least half noble grapes.'],
    wine: { t: 'Late, or noble, or both', d: 'A noble rot wine, or a white blend of three grapes with at least half Riesling, Pinot Gris and Gewurztraminer, that scores 78 or more.', ok: w => w.score >= 78 && (made(w, 'noble') || (w.type === 'white' && w.grapes.length > 2 && w.grapes.reduce((a, [g, n]) => a + (NOBLE.includes(g) ? n : 0), 0) >= 0.5)) },
    dare: { game: 'sort', t: 'Odile\'s belt', d: 'Noble, sound, or for the compost? The belt does not wait, and neither does Odile.' },
    keep: ['scissors', 'feather', 'spoon'], bye: '“Take the umbrella. No, take it. It will rain in Germany, it always does.”',
  },
];
for (const x of STOPS) x.site = SITES.find(z => z.id === x.id);
export const LAST = ['tomaquet', 'potatis', 'tocfurbo', 'tajarin', 'munster', 'knedliky']; // the menu at home, in serving order
// one keepsake from each place. `p` is what the engine reads
export const KEEPSAKES = {
  thermos:   { name: 'Birgitta\'s thermos', line: 'One more hand in every chapter. It has never once been washed.', p: { hands: 1 } },
  barometer: { name: 'The brass barometer', line: 'The long forecast is right nine times in ten.', p: { sky: 1 } },
  notebook:  { name: 'Her cellar notebook', line: 'When a tank smells odd, the right cure is already marked.', p: { nose: 1 } },
  kostyr:    { name: 'A koštýř of your own', line: 'The glass thief takes a sip without letting air in. Less vinegar in every tank.', p: { clean: 6 } },
  blue:      { name: 'A tin of ultramarine', line: 'Your cases look like they come from somewhere. Buyers pay 7 % more.', p: { price: 1.07 } },
  rattle:    { name: 'The guard\'s rattle', line: 'Birds take almost nothing, wherever you are.', p: { nets: 1 } },
  hammer:    { name: 'Zoran\'s stone hammer', line: 'You get one more try at every dare.', p: { again: 1 } },
  ivy:       { name: 'A bunch of ivy', line: 'Over the gate. A quarter more guests on open cellar days.', p: { guests: 1.25 } },
  broom:     { name: 'A broom from 1950', line: 'The ground is in better shape wherever you arrive. +12 living soil.', p: { soil: 12 } },
  jar:       { name: 'A jar of truffle salt', line: 'At every table, the dish that went worst goes a good deal better.', p: { dish: 10 } },
  phrase:    { name: 'Pina\'s book of polite phrases', line: 'Buyers are more patient, and tell you one thing they like before you begin.', p: { talk: 1 } },
  cushion:   { name: 'The cushion from the big cask', line: 'What lies in the boot ages better. It is not known why.', p: { ride: 1.5 } },
  sash:      { name: 'A castellers\' sash', line: 'Five metres of black cloth round the waist. One more hand every week in harvest.', p: { pick: 1 } },
  chalk:     { name: 'A piece of riddling chalk', line: 'Every bottle marked, none forgotten. Buyers want half as much again.', p: { qty: 1.5 } },
  porro:     { name: 'A glass porró', line: 'Guests on open days tip twice as much, mostly out of fear.', p: { tips: 2 } },
  scissors:  { name: 'Odile\'s scissors', line: 'Sorting throws away half as much good fruit.', p: { sort: 0.5 } },
  feather:   { name: 'A stork feather', line: 'Hail only ever grazes you.', p: { hail: 0.35 } },
  spoon:     { name: 'The carved spoon', line: 'At the last table, every course goes a little better.', p: { last: 5 } },
};
// ---------- the ground you can rent ----------
const TRAITS = {
  south: { t: 'Faces south', d: 'Ripens about a week earlier', p: { heat: 1.06 } }, cool: { t: 'Cool corner', d: 'Ripens later and keeps more acid', p: { heat: 0.95 } },
  old: { t: 'Old vines', d: 'Smaller crop, deeper wine', p: { yield: 0.85 }, old: 1 }, deep: { t: 'Deep soil', d: 'Hardly ever thirsty', p: { hold: 1.4 } },
  thin: { t: 'Thin soil', d: 'Dries out early, and tastes of more', p: { hold: 0.72, more: 6, yield: 0.92 } }, wind: { t: 'Wind from the ridge', d: 'Leaves dry fast, so less mildew', p: { wind: 0.7 } },
  dip: { t: 'In the dip', d: 'Cold air gathers here in spring', p: { cold: 1.5 } }, big: { t: 'A wide piece', d: 'A quarter more grapes', p: { yield: 1.25 } },
};
const SETS = [['old', 'thin'], ['south'], ['cool', 'deep'], ['big', 'dip'], ['wind'], ['old', 'dip'], ['south', 'thin'], ['big'], ['deep', 'wind']];
export const stopOf = s => STOPS[s.road.stop], gridOf = st => st.grapes || grapesOf(st.id);
export function parcels(s) {
  const st = stopOf(s), r = stream(s.road.seed, 'parcels', st.id), sets = r.shuffle(SETS), worth = { nebbiolo: 1.35, rebula: 1.1, gewurz: 1.1, rieslinga: 1.1, pinot: 1.1, timorasso: 1.15 };
  return gridOf(st).map((g, i) => { const tr = sets[i], cost = (4200 + st.site.price * 0.045) * PRICE[s.road.stop] * (worth[g] || 1) * tr.reduce((a, k) => a * ({ old: 1.2, south: 1.18, big: 1.15, dip: 0.72, cool: 0.86, thin: 0.9 }[k] || 1), 1); return { id: i, grape: g, traits: tr.map(k => ({ k, ...TRAITS[k] })), age: tr.includes('old') ? r.int(38, 71) : r.int(9, 24), size: 0.62 * tr.reduce((a, k) => a * (TRAITS[k].p.yield || 1), 1), rent: Math.round(cost / 100) * 100 }; });
}
// things you may borrow or hire for one season
export const EXTRAS = { nets: { name: 'Bird nets', cost: 2400, line: 'Birds take 85 % less' }, station: { name: 'A weather station', cost: 2000, line: 'The forecast is right more often' }, tank: { name: 'A tank of rainwater', cost: 2600, line: 'Lets you water thirsty rows' }, elsa: { name: 'A pair of extra hands', cost: 7500, line: 'Two more hands in every chapter, one more a week in harvest' } };
export const PICKS = 4;

// ---------- the road ----------
export function setOut(seed) { return arrive({ seed, stop: 0, stars: {}, keeps: [], boot: [], log: [], y0: 0, phase: 'arrive', from: 0 }, { money: START, rep: 12, tech: [] }); }
export function arrive(road, { money, rep, tech }) {
  const st = STOPS[road.stop], s = Sim.newGame({ seed: `${road.seed}-${st.id}`, siteId: st.id, name: st.site.farm }); road.vint = 0; road.table = null; road.dared = 0;
  const perk = Object.assign({}, ...road.keeps.map(k => KEEPSAKES[k].p));
  Object.assign(s, { road, y0: road.y0, money, rep, tech, perk, soil: 44 + (perk.soil || 0), stories: {}, learn: { ...road.learn }, kit: { steel: 3, barrel: 1, amphora: st.id === 'brda' ? 2 : 1 } }); if (perk.nets) s.kit.nets = 1; if (st.id === 'langhe') s.kit.barrel = 2;
  const least = 5200 * PRICE[road.stop] * 2; if (s.money < least) { road.owed = (road.owed || 0) + 1; road.sent = Math.round(least * 1.3 - s.money); s.money += road.sent; } else road.sent = 0;
  s.critters.cat = Sim.calendar(s); s.blocks.forEach(b => { b.grape = null; b.sold = true; });
  // whoever travels as much as you do remembers you, and what you talked about
  for (const id in road.friends || {}) if (reach(s).includes(id)) s.buyers[id] = { left: null, bought: 0, visits: 0, ...JSON.parse(JSON.stringify(road.friends[id])), met: true, old: true };
  // the years start over at every stop. A line nobody has quoted yet can still be quoted, one that has been said stays said
  for (const id in s.buyers) { const q = s.buyers[id].quote; if (q && q.year < 1e9) q.year = 0; }
  if (road.lines) s.lines = road.lines;
  const r = stream(road.seed, 'menu', st.id); road.menu = st.dishes.flatMap(d => (Array.isArray(d) ? r.shuffle(d).slice(0, 2) : [d])).slice(0, 3); return s;
}
export function settle(s, ids, { extras = [], prune = 'medium' } = {}) {
  if (!ids.length) return 'Choose at least one parcel.'; const P = parcels(s), pick = ids.map(i => P[i]), rent = pick.reduce((a, p) => a + p.rent, 0), add = extras.reduce((a, k) => a + EXTRAS[k].cost, 0); if (rent + add > s.money) return 'Not enough money.';
  Sim.spend(s, rent, 'Rent for the parcels'); if (add) Sim.spend(s, add, 'Borrowed and hired'); const rest = P.filter(p => !ids.includes(p.id));
  s.blocks.forEach((b, i) => { const p = pick[i]; if (p) Object.assign(b, { grape: p.grape, sold: false, age: p.age, old: p.traits.some(t => t.old), size: p.size, prune, plot: Object.assign({}, ...p.traits.map(t => t.p)) }); else Object.assign(b, { grape: null, sold: true, nb: rest[(i - pick.length) % rest.length]?.grape }); });
  hire(s, extras); s.road.rent = rent; s.road.phase = 'farm'; s.cover = 'clover'; s.road.vint = 1; return null;
}
function hire(s, extras) { for (const k of ['nets', 'station', 'tank']) if (extras.includes(k)) s.kit[k] = 1; s.kit.apprentice = extras.includes('elsa') ? 1 : 0; }
// winter on the road: no lease, no loans, no wishes. If the purse is empty, home helps, and home remembers
export function winter(s) { s.road.table = null; s.road.dared = 0; if (s.money < 0) { s.road.owed = (s.road.owed || 0) + 1; s.road.sent = Math.round(8000 - s.money); s.money = 8000; } else s.road.sent = 0; ride(s); }
function ride(s) { for (const w of s.road.boot) { const ch = clamp(bones(w) - (w.trips || 0) * 0.5 + 0.6 + (s.perk?.ride || 0), -7, 4); w.trips = (w.trips || 0) + 1; w.score = Math.round(clamp(w.score + ch, 5, 99)); w.aged = round((w.aged || 0) + ch, 1); } }

// ---------- stars ----------
export const starsAt = (road, id) => Object.keys(road.stars[id] || {}).length, starsAll = road => STOPS.reduce((a, x) => a + starsAt(road, x.id), 0);
export function star(s, k, extra) { const id = stopOf(s).id, m = (s.road.stars[id] ??= {}); if (m[k]) return false; m[k] = extra || 1; fame(s, 4); return true; }
export const signature = s => s.cuvees.filter(stopOf(s).wine.ok).sort((a, b) => b.score - a.score)[0];
export function checkWine(s) { const w = s.road && signature(s); return !!w && star(s, 'wine', { name: w.name, score: w.score }); }
// wines you may carry to the table: this place's own, and whatever travels with you
export const cellarFor = (s, last) => [...(last ? [] : s.cuvees), ...s.road.boot].filter(w => w.bottles >= CASE);
export const menuOf = (s, last) => (last ? LAST : s.road.menu).map(id => DISH[id]);
export function serve(s, picks, last) {
  const seen = {}, out = menuOf(s, last).map((d, i) => { const w = cellarFor(s, last).find(x => x.id === picks[i]), p = pair(w, d.F); let pts = p.points; if (seen[w.id]) { pts -= 8; p.notes.push({ v: -8, text: 'The same wine again. They have already met.' }); } seen[w.id] = 1; if (last) pts = Math.min(100, pts + (s.perk?.last || 0)); return { d, w, points: pts, notes: p.notes }; });
  if (s.perk?.dish) { const low = out.reduce((a, b) => (b.points < a.points ? b : a)); low.points = Math.min(100, low.points + s.perk.dish); low.notes.push({ v: s.perk.dish, text: 'A pinch of truffle salt, and nobody asks.' }); }
  const avg = Math.round(out.reduce((a, x) => a + x.points, 0) / out.length); for (const x of out) x.w.bottles -= CASE;
  s.road.table = { avg, at: s.year }; const won = !last && avg >= PASS[s.road.stop] && star(s, 'table', { avg }); if (!last) s.road.log.push({ site: stopOf(s).id, avg }); return { out, avg, won };
}

// ---------- moving on ----------
export const canGo = s => s.phase === 'winter' && (starsAt(s.road, stopOf(s).id) > 0 || s.road.vint >= 2);
export const canStay = s => s.phase === 'winter' && s.road.vint < 2 && stopOf(s).id !== 'kulla';
export const stayRent = s => Math.round(s.road.rent * 0.6 / 100) * 100;
// nobody is ever stranded: whoever cannot pay for a second year owes for it, and pays with two points at the end
export const onCredit = s => s.money < stayRent(s) + 4000;
export function stay(s, extras = []) { if (onCredit(s)) { s.road.owed = (s.road.owed || 0) + 1; s.money = Math.max(s.money, 8000); } else Sim.spend(s, stayRent(s), 'A second year\'s rent'); hire(s, extras); s.road.vint++; }
export const keepsFor = s => stopOf(s).keep.filter(k => !s.road.keeps.includes(k));
const strip = (w, id) => { const o = JSON.parse(JSON.stringify(w)); delete o.how; o.id = `${id}-${w.id}`; o.from = id; o.made = undefined; return o; };
export const leftovers = (s, ids) => s.cuvees.filter(w => w.bottles > 0).reduce((a, w) => { const n = w.bottles - (ids.includes(w.id) ? Math.min(BOOT, w.bottles) : 0); return { n: a.n + n, money: a.money + Math.round(n * fairPrice(s, w) * 0.42) }; }, { n: 0, money: 0 });
export function moveOn(s, ids, keep) {
  const road = s.road, st = stopOf(s), rest = leftovers(s, ids), tech = [...new Set([...(s.tech || []), ...(st.learn ? [st.learn] : [])])];
  for (const id of ids) { const w = s.cuvees.find(x => x.id === id), c = strip(w, st.id); c.bottles = Math.min(BOOT, w.bottles); road.boot.push(c); }
  road.learn = { ...s.learn }; road.lines = s.lines; if (keep) road.keeps.push(keep); road.y0 += s.year - 1; const done = road.stop === STOPS.length - 1, purse = { money: Math.max(0, s.money + rest.money), rep: Math.round(10 + s.rep * 0.45), tech };
  road.best = Math.max(road.best || 0, ...s.cuvees.map(w => w.first ?? w.score)); (road.met ??= {})[st.id] = Object.values(s.buyers).filter(b => b.bought > 0).length;
  road.friends ??= {}; for (const id in s.buyers) { const x = s.buyers[id]; if (!x.met) continue; const { hearts, known, visits, scene, deep, ate, quiz, quote, best, loc } = x; road.friends[id] = { hearts, known, visits, scene, deep, ate, quiz, quote, best, loc }; }
  if (done) { road.phase = 'map'; road.from = road.stop; road.home = 1; s.money = purse.money; s.tech = tech; s.cuvees = []; s.perk = Object.assign({}, ...road.keeps.map(k => KEEPSAKES[k].p)); return s; }
  road.from = road.stop; road.stop++; road.phase = 'map'; return arrive(road, purse);
}
export function verdict(s, avg) {
  const stars = starsAll(s.road), total = Math.round(stars / 18 * 58 + clamp((avg - 40) / 45, 0, 1) * 36 + clamp(s.money / 150000, 0, 1) * 6 - (s.road.owed || 0) * 2);
  const rank = total >= 88 ? ['The one they will tell stories about', 'Zoran stood up and said a whole sentence. Pina had it translated and embroidered.'] : total >= 74 ? ['Friend of six cellars', 'Nobody left before three. Somebody is asleep in the car, and it is not only Korken.'] : total >= 58 ? ['A good guest who became a good host', 'Mercè built a tower out of the neighbours. It held.'] : total >= 40 ? ['Well travelled', 'Two courses were argued about until the candles gave up. That is what tables are for.'] : ['Home, with stories', 'The wine was not the point, says Birgitta, and tops up her glass anyway.'];
  return { stars, total, rank };
}
