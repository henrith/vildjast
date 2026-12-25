// People you can ask, and honest reruns of what you did. Pure functions: every opinion here is read out of the same
// simulation the wine goes through, so nobody is ever wrong on purpose. When it is close, they say so.
import { R, clamp, round } from './rules.js';
import { GRAPES } from './world.js';
import * as Sim from './sim.js';
import * as C from './cellar.js';

const an = C.an, wantsPunch = k => C.onSkins(k);
export const HELP = {
  lab: 900, oeno: 4500, hand: 14000, knows: 3,
};
// optional fields, so a farm from before all this simply starts empty. The first vintage Birgitta comes for free.
export const aid = s => (s.help ??= { free: s.year, visit: null, lab: {}, oeno: {}, hand: 0 });
export const learned = s => (s.learn ??= {});
export const knows = (s, k) => (learned(s)[k] || 0) >= HELP.knows;
// is she here for this tank or this block?
export const present = (s, what) => aid(s).free === s.year || (aid(s).visit?.y === s.year && aid(s).visit.what === what);
export const canVisit = s => aid(s).free !== s.year && aid(s).visit?.y !== s.year;
// she takes the best bottle there is, and she knows which one that is
export const herBottle = s => [...s.cuvees].filter(w => w.bottles > 0).sort((a, b) => b.score - a.score)[0];
export function visit(s, what) { if (!canVisit(s)) return null; const w = herBottle(s); if (w) w.bottles--; aid(s).visit = { y: s.year, what, took: w ? `${w.name} ${w.year}` : '' }; return aid(s).visit; }

// ---------- what a wine would score by itself ----------
export const solo = (lot, so2 = 'touch') => C.judge(C.blend([{ lot, share: 1 }]), so2).score;
// with the sulphite dose that suits it, and a small price for losing the word natural
const worth = lot => { const wild = lot.yeast === 'wild', v = d => solo(lot, d) - (wild && lot.p.so2 + R.so2[d].mg > R.naturalLimit ? 1.5 : 0); return Math.max(v('none'), v('touch')); };
const copy = lot => ({ ...lot, f: { ...lot.f, acts: [...lot.f.acts] } }), MOVES = Object.keys(C.ACTS);
function best(s, lot) { if (lot.f.stage >= 3) return { v: worth(lot), path: [] }; let top = null; for (const a of MOVES) { const c = copy(lot); C.tend(s, c, a); const b = best(s, c); if (!top || b.v > top.v) top = { v: b.v, path: [a, ...b.path] }; } return top; }
function idle(s, lot) { const c = copy(lot); while (c.f.stage < 3) C.tend(s, c, 'leave'); return c; }

// ---------- the oenologist ----------
// tastes, measures, and then names the two best moves from here and what happens if nobody does anything
export function counsel(s, lot) {
  const near = x => (C.CURES[lot.f.mood]?.includes(x.act) ? 0.9 : 0); // when it is a tie, she treats the cause
  const list = MOVES.map(act => { const c = copy(lot); C.tend(s, c, act); const b = best(s, c); return { act, v: b.v, then: b.path, why: reason(s, lot, act) }; }).sort((a, b) => b.v + near(b) - a.v - near(a));
  const lazy = idle(s, lot), wait = worth(lazy), bad = C.judge(C.blend([{ lot: lazy, share: 1 }]), 'none');
  const p = lazy.p, sick = p.rs > 6 && !C.sweetStyle(lot.style) ? `the yeast stops with ${Math.round(p.rs)} g/l of sugar left` : bad.faults.mouse ? 'it goes mousy' : bad.faults.va ? 'it ends in nail varnish' : bad.faults.stink ? 'it ends in boiled egg' : p.mouse > 16 ? 'a hint of mouse creeps in' : p.va > 24 ? 'a prickle of vinegar stays in it' : p.stink > 26 ? 'some struck match stays in it' : '';
  return { stage: lot.f.stage, list: list.slice(0, 2).map(x => ({ act: x.act, v: Math.round(x.v), why: x.why })), close: Math.abs(list[0].v - list[1].v) < 1, wait: Math.round(wait), sick, lean: lot.f.mood };
}
const CALM = { reductive: 'short of air', volatile: 'open to vinegar', sluggish: 'weak in the yeast', mousy: 'open to mousiness' };
export const leaning = m => CALM[m];
export const topOf = (s, lot) => Math.round(best2(s, lot));
function best2(s, lot) { if (lot.f.stage >= 3) return solo(lot, 'touch'); return Math.max(...MOVES.map(a => { const c = copy(lot); C.tend(s, c, a); return best2(s, c); })); }
function reason(s, lot, act) {
  const f = lot.f, late = f.stage === 2, skins = wantsPunch(lot.style), cures = C.CURES[f.mood]?.includes(act);
  if (cures) return { reductive: 'This tank is short of air by nature. Give it some now and it settles for good.', volatile: act === 'top' ? 'Vinegar bacteria are waiting for air. Take the air away and they give up.' : 'It knocks the vinegar bacteria down for good, and costs you 15 mg/l.', sluggish: 'The yeast is weak. Warmth gets it going, and it stays going.', mousy: act === 'so2' ? 'It is heading for mousiness, and sulphur is the sure way to stop that.' : 'It is heading for mousiness, which needs air. So no air.' }[f.mood];
  if (act === 'warm' && late) { const drop = clamp((lot.ta0 - 5) * 0.3, 0.3, 3); return lot.ta0 > 8.2 ? `Warmth wakes the malolactic bacteria. They would take the acid down by about ${drop.toFixed(1)} g/l, and it has acid to spare.` : `Warmth wakes the malolactic bacteria. The acid falls by about ${drop.toFixed(1)} g/l and it gets a little rounder.`; }
  return {
    stir: skins ? late ? 'A last round on the skins for grip and colour.' : 'It is still pale and light in grip, and the skins have more to give.' : 'A little air keeps the yeast happy and blows off any smell of matches.',
    cool: 'Cold keeps the perfume in and the bacteria asleep.', warm: 'The yeast could use a push, so that no sugar is left behind.',
    top: late ? 'A full, closed tank is the best defence against vinegar in winter.' : 'Closing it keeps the vinegar bacteria out while it is still this young.',
    so2: 'Insurance. It hits every microbe, so you lose a little character too.', leave: CALM[f.mood] ? 'It can wait one more round, but the cause will still be there next time.' : 'Nothing is wrong with it, and every move has a price.',
  }[act];
}

// ---------- the lab ----------
// Real units, read off the same hidden numbers the wine is judged by. It sees trouble before you can smell it.
export const phOf = (ta, malo) => round(clamp(4.1 - ta * 0.1 + (malo ? 0.12 : 0), 2.8, 4), 2);
export function sample(s, lot) {
  const f = lot.f, n = f.stage, sugar0 = R.oeToAlc(lot.oe) * 17, eaten = [0, clamp(0.45 + (f.yeast - 50) * 0.006, 0.2, 0.75), 0][n];
  const left = n === 2 ? (f.yeast - 5 >= 46 ? 3 : 3 + Math.pow(Math.max(0, 51 - f.yeast), 1.25) * 0.55) : sugar0 * (1 - eaten);
  return { stage: n, sugar: Math.round(C.sweetStyle(lot.style) && n ? Math.max(left, 60) : left), ta: round(lot.ta0 - [0, 0.4, 0.7][n], 1), ph: phOf(lot.ta0 - [0, 0.4, 0.7][n]), yan: Math.round([10 + f.yeast * 2.5, f.yeast * 0.9 - 5, 5 + f.yeast * 0.1][n] / 5) * 5, // the yeast eats it, so it only goes down
    va: round(0.13 + f.va * 0.0215, 2), h2s: round(clamp((f.stink - 16) * 0.25, 0, 30), 1), lab: Math.round(Math.pow(10, 1 + f.mouse / 8) / 10) * 10, so2: f.so2 + (lot.yeast === 'wild' ? 6 : 9) };
}
// name, unit, what counts as normal, and whether a value is outside it
export const LAB = [
  ['sugar', 'Sugar left', 'g/l', ['170 to 240', '40 to 130', 'under 4'], (v, n, l) => !C.sweetStyle(l.style) && (n === 2 ? v > 4 : n === 1 && v > 130), 'oe'],
  ['ta', 'Total acid', 'g/l', '5 to 9', v => v > 10 || v < 5, 'ta'], ['ph', 'pH', '', '3.0 to 3.6', v => v > 3.6, 'ph'],
  ['yan', 'Yeast food', 'mg/l', ['over 150', 'over 45', 'nearly gone'], (v, n) => n < 2 && v < [150, 45][n], 'yan'], ['va', 'Volatile acid', 'g/l', 'under 0.5', v => v >= 0.5, 'va'],
  ['h2s', 'Hydrogen sulphide', 'µg/l', 'under 1.5', v => v >= 1.5, 'stink'], ['lab', 'Mousy bacteria', 'per ml', 'under 400', v => v >= 400, 'mouse'], ['so2', 'Sulphites', 'mg/l', 'up to 30', v => v > 30, 'so2'],
];

// ---------- the cellar hand ----------
// Follows the book: treats the worst smell with the first cure, punches the reds, closes with sulphur. Correct, and a bit like everybody else.
export function byTheBook(lot) {
  const f = lot.f, t = C.smell(lot)[0], n = f.stage, skins = wantsPunch(lot.style) && lot.style !== 'light';
  if (n === 2) return t.k === 'yeast' ? ['warm', 'Still sweet. I lit the stove, or it would never have finished.'] : ['so2', { mouse: 'Tasted of crackers after I swallowed. Sulphur.', va: 'A prickle of vinegar. Sulphur.', stink: 'A bit of struck match, but I would not open it this late. Sulphur, and it goes to sleep.' }[t.k] || 'Clean. A pinch of sulphur before Christmas, the way I was taught.'];
  if (t.k === 'stink') return ['stir', 'Struck matches. Short of air, so I gave it air.'];
  if (t.k === 'va') return ['top', 'Vinegar on the way. Filled it to the brim and closed it.'];
  if (t.k === 'yeast') return ['warm', 'Hardly moving. Lit the stove and sat with it.'];
  if (t.k === 'mouse') return ['so2', 'Something mousy at the end. A pinch of sulphur.'];
  if (skins) return ['stir', 'Smells fine. Punched it down, because skins do not push themselves.'];
  return ['leave', 'Smells of bread and fruit. I went home.'];
}
export function workTheCellar(s) {
  const log = [];
  for (let n = 0; n < 3; n++) for (const l of s.lots) if (l.f.stage === n) { const [act, why] = byTheBook(l); C.tend(s, l, act); l.hand = 1; log.push({ n, lot: l.name, style: l.style, act, why }); }
  return log;
}

// ---------- picking day ----------
// What the block would become today, in a week and in two, going by the forecast you can see as well.
const batchOf = (s, b, strict = true) => { const rot = b.bo / 100; return { grape: b.grape, block: b.id, week: s.week, date: '', kg: Sim.cropKg(b), oe: round(b.oe), ta: round(b.ta, 1), ripe: round(b.ripe, 2), rot0: rot, rot: strict ? rot * 0.12 : rot, mildew: clamp((b.dm + b.pm) / 200, 0, 1), old: !!b.old, age: b.age, prune: b.prune, thinned: !!b.thinned, strict }; };
function ferment(s, batch, how) { // a calm, competent winter, so that days are compared and not luck
  const was = { seed: s.seed, siteId: s.siteId, year: s.year, soil: s.soil, critters: s.critters, lots: [] }, lot = C.makeLot(was, batch, how, { id: 'guess', mood: 'calm' });
  while (lot.f.stage < 3) { const t = C.smell(lot)[0]; C.tend(was, lot, t.k !== 'fine' ? t.cure[0] : lot.f.stage < 2 && wantsPunch(lot.style) && lot.style !== 'light' ? 'stir' : 'leave'); }
  return worth(lot);
}
export const HOW = { fresh: 'steel', orange: 'amphora', petnat: 'steel', sweet: 'steel', rose: 'steel', light: 'steel', classic: 'barrel', straw: 'steel', skins: 'amphora', botte: 'barrel', trad: 'steel', noble: 'steel' };
export function pickPlan(s, b, style, how = {}) {
  const [lo, hi] = C.windowOf(style), days = [];
  for (let k = 0; k <= 2; k++) { const x = k ? Sim.guessAhead(s, b, k) : b; if (!x || s.week + k >= R.weeks) break; const batch = batchOf(s, x), no = C.canStyle(batch, style); days.push({ k, v: no ? 0 : ferment(s, batch, { style, vessel: how.vessel || HOW[style], yeast: how.yeast || 'wild' }), no, ripe: x.ripe, ta: x.ta, oe: x.oe, bo: x.bo, kg: Sim.cropKg(x) }); }
  const top = [...days].sort((a, z) => z.v - a.v)[0], now = days[0], next = days[1];
  const go = top.k === 0 || top.v - now.v < 1 ? 0 : top.k, why = [];
  if (now.no) why.push(`${now.no} It is not there yet.`);
  else if (now.ripe < lo) why.push(now.ripe < lo - 0.12 ? 'It is still far too green for that.' : 'It is almost there.');
  else if (now.ripe > hi) why.push('It has gone past the best moment for that already.');
  else why.push(now.ripe < lo + (hi - lo) * 0.35 ? 'It has just come into its window.' : now.ripe > lo + (hi - lo) * 0.7 ? 'It is near the end of its window.' : 'It is in the middle of its window.');
  if (next) {
    if (next.bo - now.bo > 4) why.push(`Rot is on the move, and a week from now I would expect ${Math.round(next.bo)} %.`);
    if (go && now.ta > 9.5) why.push(`The acid would come down to about ${next.ta.toFixed(1)} g/l.`); else if (!go && next.ta < 6 && now.ta >= 5.5) why.push(`Another week costs you acid, down to ${next.ta.toFixed(1)} g/l.`);
    if (now.kg - next.kg > 25) why.push(`The birds take about ${Math.round((now.kg - next.kg) / 5) * 5} kg a week.`);
  }
  const sure = !next || Math.abs(top.v - (go ? now : next).v) > 3;
  return { go, days: days.map(d => ({ ...d, v: Math.round(d.v) })), why, sure, later: go === 2 && days[2].v - days[1].v > 2 };
}

// ---------- what happened to this wine ----------
const lotsOf = (s, w, ch = {}) => w.how.map((h, i) => ({ lot: C.relive(s, h, ch[i]), share: h.sh }));
const again = (s, w, ch, so2 = w.dose) => C.judge(C.blend(lotsOf(s, w, ch)), so2);
const day = (s, h, week) => Sim.dateOf({ year: h.year - R.firstYear + 1 }, week).label, clash = ps => ps.some(a => ps.some(b => !C.mixable(a.lot, b.lot)));
// Every choice behind the bottle, and what the same year would have given if only that one had been different.
export function autopsy(s, w) {
  if (!w.how) return null;
  // before it was written down whether the cellar had been swept that year, the replay could miss it. If sweeping gives the right score, it was swept
  if (w.first !== undefined && again(s, w).score !== w.first) { const x = { ...w, how: w.how.map(h => ({ ...h, swept: 1 })) }; if (again(s, x).score === w.first) w = x; }
  const J = again(s, w), base = J.score, out = [], many = w.how.length > 1, add = (k, o) => { const alts = o.alts.filter(a => a.v).map(a => ({ ...a, v: a.v.score, j: { parts: a.v.parts, clocks: a.v.clocks } })); if (alts.length) out.push({ k, ...o, alts }); };
  // what to call a tank: the shortest name that no other tank in the wine could also have
  const G1 = h => GRAPES[h.grape].name, wine = h => an(h.style).replace(/^an? /, ''), twinsOf = h => w.how.filter(x => x.grape === h.grape), IN = { steel: 'steel', barrel: 'the barrel', amphora: 'the amphora' };
  const nth = h => { const l = twinsOf(h), kg = l.map(x => x.kg); return l.length === 2 && kg[0] !== kg[1] ? `the ${h.kg === Math.max(...kg) ? 'bigger' : 'smaller'} tank of ${G1(h)}` : `the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][l.indexOf(h)] || 'last'} tank of ${G1(h)}`; };
  const only = (h, forms) => { for (const f of forms) if (w.how.filter(x => f(x) === f(h)).length === 1) return f(h); return nth(h); };
  const NAMES = [h => `the ${G1(h)}`, h => `the ${wine(h)}`, h => `the ${G1(h)} ${wine(h)}`, h => `the ${G1(h)} from ${h.picked}`, h => `the ${G1(h)} ${wine(h)} from ${h.picked}`], tank = h => only(h, [...NAMES, x => `the ${G1(x)} in ${IN[x.vessel]}`]);
  const crop = h => (twinsOf(h).length > 1 ? `the ${G1(h)} picked ${h.picked}` : `the ${G1(h)}`), grown = h => { if (twinsOf(h).filter(x => x.picked === h.picked).length < 2) return `the ${G1(h)}`; const to = only(h, [x => `the ${wine(x)}`, x => `the ${G1(x)} ${wine(x)}`]); return `the ${to.includes(G1(h)) ? 'grapes' : G1(h)} for ${to}`; };
  w.how.forEach((h, i) => {
    const G = GRAPES[h.grape], who = many ? tank(h) : 'it', v = c => { const ps = lotsOf(s, w, { [i]: c }); return clash(ps) ? null : C.judge(C.blend(ps), w.dose); };
    const from = a => ({ week: a[0], oe: a[1], ta0: a[2], ripe: a[3], rot: round(h.strict ? a[4] * 0.12 : a[4], 3), rot0: a[4], mildew: a[5], kg: a[6] });
    add('pick', { lot: i, title: `Picked ${many ? grown(h) : 'it'} on ${h.picked}`, alts: (h.alts || []).map(a => ({ n: a[0] - h.week, text: `${{ '-2': 'Two weeks earlier', '-1': 'A week earlier', 1: 'A week later', 2: 'Two weeks later' }[a[0] - h.week] || ''}, ${day(s, h, a[0])}`, v: C.canStyle({ grape: h.grape, oe: a[1], rot: a[4] * (h.strict ? 0.12 : 1), rot0: a[4] }, h.style) ? null : v(from(a)) })), usual: a => Math.abs(a.n) === 1 });
    if (!many) add('style', { lot: i, title: `Made ${an(h.style)}`, alts: C.stylesOf(s, h.grape).filter(k => k !== h.style && !C.canStyle({ grape: h.grape, oe: h.oe, rot: h.rot, rot0: h.rot0 }, k)).map(k => ({ k, text: `As ${an(k)}`, v: v({ style: k }) })) });
    add('yeast', { lot: i, title: h.yeast === 'wild' ? `Left ${who} to wild yeast` : `Used packet yeast in ${who}`, alts: [{ text: h.yeast === 'wild' ? 'With packet yeast' : 'With wild yeast', v: v({ yeast: h.yeast === 'wild' ? 'packet' : 'wild' }) }] });
    add('vessel', { lot: i, title: `Put ${many ? only(h, NAMES) : who} in ${{ steel: 'steel', barrel: 'an old barrel', amphora: 'an amphora' }[h.vessel]}`, alts: Object.keys(C.VESSELS).filter(k => k !== h.vessel).map(k => ({ text: { steel: 'In steel', barrel: 'In an old barrel', amphora: 'In an amphora' }[k], v: v({ vessel: k }) })) });
    if ((h.rot0 || 0) > 0.02) add('sort', { lot: i, title: h.strict ? `Sorted out the rot in ${many ? crop(h) : who}` : `Left the rot in ${many ? crop(h) : who}`, alts: [{ text: h.strict ? 'Without sorting' : 'With strict sorting', v: v({ strict: !h.strict, rot: round(h.strict ? h.rot0 : h.rot0 * 0.12, 3) }) }] });
    if ((h.mildew || 0) > 0.04) add('leaves', { lot: i, field: 1, title: `Mildew on the leaves of ${many ? crop(h) : 'this block'}`, alts: [{ text: 'With clean leaves', v: v({ mildew: 0 }) }] });
    h.acts.forEach((a, n) => add('act' + n, { lot: i, n, act: a, hand: !!h.hand, title: `${['October', 'November', 'December'][n]}: ${a === 'stir' && !C.onSkins(h.style) ? 'stirred' : DID[a]}${many ? ` (${who.replace(/^the /, '')})` : ''}`, alts: MOVES.filter(m => m !== a).map(m => ({ act: m, text: IF[m], v: v({ acts: h.acts.map((x, j) => (j === n ? m : x)) }) })), usual: x => x.act === (a === 'leave' ? 'stir' : 'leave') }));
  });
  if (many) add('blend', { title: `Blended ${w.how.length === 2 ? 'two' : w.how.length === 3 ? 'three' : w.how.length} tanks`, alts: w.how.map((h, i) => ({ text: `Only ${tank(h)}`, v: C.judge(C.blend([lotsOf(s, w)[i]]), w.dose) })) });
  add('so2', { title: { none: 'Bottled it naked', touch: 'Bottled it with a touch of sulphites', full: 'Bottled it with the standard dose of sulphites' }[w.dose], alts: Object.keys(R.so2).filter(k => k !== w.dose).map(k => ({ text: { none: 'With nothing added', touch: 'With a touch, 25 mg/l', full: 'With the standard dose' }[k], v: again(s, w, {}, k) })) });
  // One alternative each. If something would have been clearly better, that is the lesson. Otherwise show what the choice saved you from.
  for (const d of out) { const up = [...d.alts].sort((a, b) => b.v - a.v)[0], plain = d.usual ? d.alts.filter(d.usual) : d.alts, down = [...(plain.length ? plain : d.alts)].sort((a, b) => a.v - b.v)[0]; d.alt = up.v - base >= 2 ? up : down; d.diff = base - d.alt.v; d.base = { parts: J.parts, clocks: J.clocks }; delete d.usual; }
  return { base, all: out, top: out.filter(d => Math.abs(d.diff) >= 2).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 3) };
}
export const DID = { leave: 'left it alone', stir: 'stirred and punched down', cool: 'opened the cellar door', warm: 'lit the stove', top: 'topped up and sealed', so2: 'added a pinch of sulphur' };
const IF = { leave: 'Left alone', stir: 'Stirred', cool: 'With the door open', warm: 'With the stove lit', top: 'Topped up and sealed', so2: 'With a pinch of sulphur' };

// ---------- the practice barrel ----------
// every tank you have finished and still remember, newest first
export function oldTanks(s) {
  const seen = new Set(), out = [];
  for (const h of [...s.lots.filter(l => l.p && l.s0 !== undefined).map(C.recipe), ...[...s.cuvees].reverse().flatMap(w => w.how || [])]) if (!seen.has(h.id)) { seen.add(h.id); out.push(h); }
  return out.sort((a, b) => b.year - a.year);
}
export function practice(s, h, how) { const lot = C.relive(s, { ...h, acts: [] }, how); return lot; }
export const wasWorth = (s, h) => solo(C.relive(s, h), 'touch');
export const yearOf = h => ({ year: h.year - R.firstYear + 1 });
