// From picked grapes to finished wine. Pure functions again.
import { R, clamp, lerp, round, curve, stream } from './rules.js';
import { GRAPES, fam } from './world.js';
import { WINES } from './wines.js';
import { site, calendar, spend } from './sim.js';

export const STYLES = {
  fresh:   { name: 'Fresh white', kinds: ['white'], type: 'white', line: 'Press at once, ferment the clear juice. Shows the grape and the year.', best: 'Good acid, ripe but not tropical.' },
  orange:  { name: 'Orange wine', kinds: ['white'], type: 'orange', line: 'Two weeks on the skins, like a red. Colour, spice and a grippy texture.', best: 'Ripe, healthy skins. Rot would soak straight in.' },
  petnat:  { name: 'Pét-nat', kinds: ['white', 'red'], type: 'petnat', line: 'Bottle it before the yeast is done. The last bubbles stay inside.', best: 'Early-picked grapes with high acid.' },
  sweet:   { name: 'Late harvest', kinds: ['white'], type: 'sweet', line: 'So much sugar the yeast gives up first.', best: 'Above 105 °Oe, and acid to carry it.' },
  rose:    { name: 'Rosé', kinds: ['red'], type: 'rose', line: 'A few hours with the skins, then off. Pink, crisp, forgiving.', best: 'Reds that never quite ripened.' },
  light:   { name: 'Light red', kinds: ['red'], type: 'red', line: 'Whole bunches, one week, no crushing. Juicy, for serving cool.', best: 'Fresh fruit, medium ripeness.' },
  classic: { name: 'Classic red', kinds: ['red'], type: 'red', line: 'Three weeks on the skins with daily punch-downs. Depth and grip.', best: 'Fully ripe pips, or it turns green and hard.' },
  // learned along the road. `as` names the closest style at home, for help texts and drawings
  straw:   { learn: 'cz', as: 'sweet', name: 'Straw wine', noun: 'straw wine', kinds: ['white'], type: 'sweet', sweet: 1, line: 'Hang the bunches in the attic until the new year. Two thirds of the water leaves, all the sugar stays.', best: 'Ripe and perfectly healthy. One rotten berry spoils its neighbours.', cost: 1800, costFor: 'Straw, crates and turning the bunches' },
  skins:   { learn: 'si', as: 'orange', name: 'Months on the skins', noun: 'wine on its skins till spring', kinds: ['white'], type: 'orange', line: 'Not two weeks on the skins but until spring. First it turns hard, then it lets go.', best: 'Thick skins, fully ripe. Green skins make it bitter for good.' },
  botte:   { learn: 'it', as: 'classic', name: 'Submerged cap, big cask', noun: 'big-cask red', kinds: ['red'], type: 'red', line: 'Boards hold the skins under the wine for a month. Then years in an old cask, too big to taste of wood.', best: 'Fully ripe reds with more grip than they know what to do with.' },
  trad:    { learn: 'es', as: 'petnat', name: 'Second ferment in bottle', noun: 'bottle-fermented sparkling wine', kinds: ['white'], type: 'sparkling', fizz: 1, line: 'A dry base wine, a little sugar and yeast, a crown cap. Months later you throw the yeast out and add nothing.', best: 'Picked early, with acid to spare. Blend the base wines first.', perBottle: 16, costFor: 'Yeast, caps, riddling and corks' },
  noble:   { learn: 'fr', as: 'sweet', name: 'Noble rot', noun: 'noble rot wine', kinds: ['white'], type: 'sweet', sweet: 1, line: 'Foggy mornings, sunny afternoons, and a mould that drinks the water and leaves the sugar. Picked berry by berry.', best: 'Overripe, with rot on at least one berry in eight and dry weather lately.', cost: 1200, costFor: 'Picking berry by berry' },
};
// how much of the skins ends up in the wine
const SKIN = { orange: 1, skins: 1.12, classic: 1.15, botte: 1.3, light: 0.55, rose: 0.1 };
export const onSkins = k => (SKIN[k] || 0) > 0.5, sweetStyle = k => k === 'sweet' || !!STYLES[k]?.sweet, fizzy = k => k === 'petnat' || !!STYLES[k]?.fizz, like = k => STYLES[k]?.as || k;
export const noun = k => STYLES[k].noun || STYLES[k].name.toLowerCase(), an = k => `${/^[aeio]/.test(noun(k)) ? 'an' : 'a'} ${noun(k)}`;
// what you know how to make: the seven from home, whatever this place teaches, and whatever you have learned on the way
export const knows = (s, k) => !STYLES[k].learn || !!s.tech?.includes(k) || !!site(s).teaches?.includes(k);
// what this place is known for comes first on the list
export const taught = (s, k) => !!STYLES[k].learn && !!site(s).teaches?.includes(k);
export const stylesOf = (s, grape) => { const L = Object.keys(STYLES).filter(k => STYLES[k].kinds.includes(GRAPES[grape].kind) && knows(s, k)); return [...L.filter(k => taught(s, k)), ...L.filter(k => !taught(s, k))]; };
export const VESSELS = {
  steel:   { name: 'Steel tank', line: 'Neutral. Bright fruit.' },
  barrel:  { name: 'Old oak barrel', line: 'Rounder, nuttier, a breath of air.' },
  amphora: { name: 'Clay amphora', line: 'Texture and spice. Loves skins.' },
};
export const canStyle = (batch, style) => {
  const st = STYLES[style], g = GRAPES[batch.grape];
  if (!st.kinds.includes(g.kind)) return `${g.name} is ${g.kind}.`;
  if (style === 'sweet' && batch.oe < 103) return `Needs 103 °Oe. You have ${batch.oe}.`;
  if (style === 'straw' && (batch.rot > 0.08 || (batch.rot0 || 0) > 0.2)) return 'Too much rot. It would spread through the whole attic.';
  if (style === 'straw' && batch.oe < 82) return `Needs 82 °Oe before it is hung. You have ${batch.oe}.`;
  if (style === 'noble' && (batch.rot0 ?? batch.rot) < 0.12) return 'Not enough noble rot on these. Wait for fog.';
  if (style === 'noble' && batch.oe < 95) return `Needs 95 °Oe. You have ${batch.oe}.`;
  return null;
};
export function freeVessels(s) {
  const used = v => s.lots.filter(l => l.vessel === v && !l.done).length;
  return Object.fromEntries(Object.keys(VESSELS).map(v => [v, (s.kit[v] || 0) - used(v)]));
}

export function makeLot(s, batch, { style, vessel, yeast }, again) { // again: { id, mood } when an old tank is lived through once more
  const g = GRAPES[batch.grape], st = STYLES[style];
  const rotten = batch.rot0 ?? batch.rot, dry = style === 'straw' ? 1.36 : style === 'noble' ? 1 + clamp(rotten, 0, 0.7) * 0.42 : 1; // water that leaves before the press
  const kilos = style === 'noble' ? batch.kg / Math.max(0.3, 1 - (batch.strict ? clamp(rotten * 1.2 + Math.min(0.03, rotten), 0, 0.8) : 0)) * clamp(rotten * 1.5 + 0.15, 0.3, 1) : batch.kg; // for noble rot you keep what others throw away
  const litres = Math.round(kilos * (st.type === 'red' || st.type === 'orange' ? 0.67 : 0.61) * (style === 'straw' ? 0.42 : style === 'noble' ? 0.62 : 1));
  if (!again && (st.cost || st.perBottle)) spend(s, st.cost || Math.round(litres / R.block.bottle * st.perBottle), st.costFor);
  const lot = {
    id: again?.id || 'L' + s.year + '-' + (s.lots.filter(l => l.year === calendar(s)).length + 1) + '-' + batch.block,
    year: calendar(s), grape: batch.grape, name: g.name, block: batch.block, week: batch.week, picked: batch.date,
    style, vessel, yeast, litres, oe: round(batch.oe * dry), ta0: round(batch.ta * (1 + (dry - 1) * 0.45), 1), ripe: batch.ripe, rot: style === 'noble' ? rotten : batch.rot, wet: batch.wet, mildew: batch.mildew,
    old: batch.old, age: batch.age, prune: batch.prune, thinned: batch.thinned, soil: Math.round(s.soil),
    kg: batch.kg, s0: s.soil, orc: s.critters.orchid ? 1 : 0, rot0: rotten, must: dry > 1 ? [batch.oe, batch.ta] : null, strict: !!batch.strict, more: batch.more || 0, alts: batch.alts || null, swept: s.swept === s.year ? 1 : undefined, // enough to live it again
    f: { stage: 0, yeast: 0, va: 0, stink: 0, mouse: 0, funk: 0, ext: 0, heat: 0, malo: false, so2: 0, acts: [] },
  };
  const r = stream(s.seed, 'must', s.year, batch.block);
  const f = lot.f;
  // every tank has a temperament. The grapes, the soil and the vessel all have a say in which.
  const wild = yeast === 'wild', odds = {
    calm: 26 + s.soil * 0.35 + (wild ? 0 : 30), reductive: 20 + (vessel === 'steel' ? 12 : 0) + (s.soil < 35 ? 6 : 0),
    volatile: (lot.swept ? 8 : 15) + (style === 'noble' ? 0.08 : batch.rot) * 120 + (vessel === 'barrel' ? 10 : 0), sluggish: wild ? 24 - s.soil * 0.15 + batch.mildew * 40 : 0,
    mousy: wild ? clamp((8.4 - batch.ta) * 9, 2, 34) + (vessel === 'amphora' ? 8 : 0) : 2,
  };
  let roll = r() * Object.values(odds).reduce((a, b) => a + b, 0);
  f.mood = Object.keys(odds).find(k => (roll -= odds[k]) < 0) || 'calm';
  if (again?.mood) f.mood = again.mood;
  f.yeast = clamp((wild ? 52 + s.soil * 0.24 + (s.critters.orchid ? 6 : 0) - batch.mildew * 20 : 88) - (f.mood === 'sluggish' ? 17 : 0) + r.n(0, 4), 20, 95);
  f.va = clamp(7 + (style === 'noble' ? 0.1 : batch.rot) * 40 + (f.mood === 'volatile' ? 14 : 0) - (s.perk?.clean || 0) + r.n(0, 2), 2, 60);
  f.stink = clamp(12 + (f.mood === 'reductive' ? 17 : 0) + r.n(0, 4), 0, 60);
  f.mouse = clamp(4 + (f.mood === 'mousy' ? 13 : 0) + r.n(0, 3), 0, 40);
  f.funk = wild ? 14 : 2;
  s.lots.push(lot);
  return lot;
}

// ---------- three check-ins ----------
export const STAGES3 = ['First bubbles', 'The roar', 'The long quiet'];
export const ACTS = {
  leave: { name: 'Leave it alone', line: 'Everything drifts the way it was already going.' },
  stir:  { name: 'Stir and punch down', line: 'Air wakes the yeast and blows off sulphur smells. Pulls more from the skins. Feeds vinegar bacteria too.' },
  cool:  { name: 'Open the cellar door', line: 'Cool and slow. Keeps perfume, calms bacteria, tires weak yeast.' },
  warm:  { name: 'Light the stove', line: 'Yeast races. In the long quiet it invites malolactic bacteria, which soften the acid.' },
  top:   { name: 'Top up and seal', line: 'No air, no vinegar. But a sealed tank can start to smell of struck matches.' },
  so2:   { name: 'A pinch of sulphur', line: 'Knocks back every microbe, good and bad. Adds 15 mg/l to the count.' },
};
// How each act moves the tank, per stage. One table, shown to nobody but obeyed by everybody.
export const CURES = { reductive: ['stir'], volatile: ['top', 'so2'], sluggish: ['warm'], mousy: ['so2', 'top'] };
export function tend(s, lot, act) {
  const f = lot.f, n = f.stage, r = stream(s.seed, 'ferment', lot.id, n), j = r.n(0, 2.2);
  const late = n === 2;
  // drift
  const m = f.mood;
  f.yeast += (n === 0 ? 5 : n === 1 ? -5 : -10) - (m === 'sluggish' ? 6 : 0) + j;
  f.va += (n === 0 ? 2 : n === 1 ? 3 : 5) * (1 + f.va / 60) * (m === 'volatile' ? 1.75 : 1);
  f.stink += (n === 1 ? 8 : 3) + (m === 'reductive' ? 9 : 0);
  f.mouse += (late ? 6 : 2) + (m === 'mousy' ? 8 : 0);
  f.ext += n === 0 ? 14 : n === 1 ? 26 : 12;
  if (lot.yeast === 'wild') f.funk += n === 2 ? 5 : 2;
  // the hand. Treat the real cause and the tank settles for good; treat a symptom and it comes back.
  if (CURES[m]?.includes(act)) { f.mood = 'calm'; f.settled = n; if (m === 'reductive') f.stink -= 6; if (m === 'volatile') f.va -= 6; if (m === 'mousy') f.mouse -= 7; if (m === 'sluggish') f.yeast += 8; }
  if (act === 'stir') { f.yeast += 15; f.stink -= 26; f.va += late ? 13 : 5; f.ext += late ? 14 : 20; f.mouse += late ? 6 : 0; }
  if (act === 'cool') { f.yeast -= 9; f.va -= 7; f.heat -= 1; f.mouse -= 3; f.ext -= 4; }
  if (act === 'warm') { f.yeast += 19; f.va += 5; f.heat += 1; f.ext += 8; f.stink -= 4; if (late) { f.malo = true; f.funk += 4; } }
  if (act === 'top') { f.va -= late ? 15 : 8; f.stink += late ? 5 : 11; f.mouse -= 5; }
  if (act === 'so2') { f.va -= 18; f.mouse -= 22; f.funk -= 14; f.yeast -= late ? 2 : 12; f.so2 += 15; f.stink += 3; }
  for (const k of ['yeast', 'va', 'stink', 'mouse', 'funk', 'ext']) f[k] = clamp(f[k]);
  f.acts.push(act); f.stage++;
  if (f.stage === 3) finish(s, lot);
  return lot;
}
// What you smell. The nose points at the cause; it never lies.
export function smell(lot) {
  const f = lot.f, out = [];
  const add = (k, n, text, why, cure) => out.push({ k, n, text, why, cure });
  if (f.stink > 22) add('stink', f.stink - 22, f.stink > 40 ? 'Struck matches and boiled egg.' : 'A faint struck match behind the fruit.', 'Reduction. The yeast is short of air.', ['stir']);
  if (f.va > 15) add('va', (f.va - 15) * 1.3, f.va > 30 ? 'Nail varnish. Sharp, up in the nose.' : 'A prickle of vinegar at the edge.', 'Acetic bacteria. They live on air and hate a full tank.', ['top', 'so2']);
  if (f.yeast < 56) add('yeast', (56 - f.yeast) * 1.1, f.yeast < 42 ? 'Almost silent. One bubble. A long think. Another.' : 'Slower than it should be, a little sleepy.', 'The yeast is flagging and may stop with sugar left.', ['warm']);
  if (f.mouse > 13) add('mouse', (f.mouse - 13) * 1.5, f.mouse > 24 ? 'You swallow, wait ten seconds, and there it is: hamster cage.' : 'Clean, then something like dry crackers, ten seconds late.', 'Mousiness. Bacteria in low-acid wine without sulphur. Air makes it worse.', ['so2', 'top']);
  out.sort((a, b) => b.n - a.n);
  if (!out.length) out.push({ k: 'fine', n: 0, text: ['Bread dough and crushed apples.', 'Fruit salad, foam and mild hysteria.', 'Clean, calm, a little yeasty.'][Math.min(f.stage, 2)], why: 'All is well. Leaving it alone is a decision too.', cure: ['leave', 'cool'] });
  return out;
}
export const party = lot => {
  // who is in the tank, for the drawing
  const f = lot.f;
  return { yeast: Math.round(clamp(f.yeast / 14, 1, 7)), vinegar: Math.round(clamp((f.va - 12) / 12, 0, 4)), stink: Math.round(clamp((f.stink - 18) / 14, 0, 3)), mouse: f.mouse > 24 ? 1 : 0, funk: Math.round(clamp((f.funk - 12) / 12, 0, 2)) };
};

function finish(s, lot) {
  const g = GRAPES[lot.grape], f = lot.f, st = STYLES[lot.style], skins = SKIN[lot.style] || 0, candy = sweetStyle(lot.style);
  const potential = R.oeToAlc(lot.oe);
  // sugar left: sweet on purpose, or because the yeast gave up
  let rs = f.yeast >= 46 ? 1.2 : 1.2 + Math.pow(46 - f.yeast, 1.25) * 0.55;
  if (candy) rs = clamp((lot.oe - 88) * 3.1 + (50 - f.yeast) * 0.4, 45, 170);
  if (lot.style === 'petnat') rs = Math.min(rs, 9); if (lot.style === 'trad') rs = 1.6;
  const alc = clamp(potential - rs / 17 + (lot.style === 'trad' ? 1.1 : 0), 5.5, 15.5);
  // hanging late dries the berry, so acid concentrates along with the sugar, and the cold stop leaves the malic acid alone
  let ta = clamp(lot.ta0 + (candy ? clamp((lot.oe - 100) * 0.05, 0, 1.3) : 0) - 0.7 - (skins > 0.5 ? 0.5 : 0) - (f.malo && !candy ? clamp((lot.ta0 - 5) * 0.3, 0.3, 3) : 0), 3.6, 14);
  const ext = f.ext / 100, green = clamp(0.85 - lot.ripe, 0, 0.6);
  const grip = clamp(1 + skins * (g.tan * 7.6) * (0.55 + ext * 0.8) + (lot.vessel === 'amphora' ? 0.5 : 0) * (skins > 0.4 ? 1 : 0.4) + green * skins * 2.2, 1, 12) * (lot.style === 'botte' ? 0.8 : lot.style === 'skins' ? 0.9 : 1); // time in the cask lets go of some of it
  const body = clamp(4.1 + (alc - 11.6) * 0.55 + (g.body - 0.45) * (g.kind === 'red' && skins > 0.5 ? 4.6 : 2) + skins * 1.1 + (lot.vessel === 'barrel' ? 0.7 : lot.vessel === 'amphora' ? 0.4 : 0)
    + (f.malo ? 0.4 : 0) + clamp(rs / 40, 0, 2.6) + (lot.prune === 'short' ? 0.25 : lot.prune === 'long' ? -0.35 : 0) + (lot.old ? 0.25 : 0) + ({ botte: 1.1, skins: 0.5, trad: 1 }[lot.style] || 0), 2, 12);
  // taste words
  const a = {}, put = (t, n) => { if (n > 0.05) a[t] = Math.max(a[t] || 0, round(n, 2)); };
  const rr = lot.ripe, wF = clamp(1.05 - Math.abs(rr - 0.45) * 1.9, 0, 1), wR = clamp(1.15 - Math.abs(rr - 0.92) * 2.1, 0, 1), wO = clamp((rr - 1.02) * 2.4, 0, 1);
  const perfume = 1 + (f.heat < 0 ? 0.15 : f.heat > 0 ? -0.12 : 0);
  g.fresh.forEach((t, i) => put(t, wF * (1 - i * 0.12) * perfume)); g.ripeT.forEach((t, i) => put(t, wR * (1 - i * 0.1) * perfume)); g.over.forEach((t, i) => put(t, wO * (1 - i * 0.14)));
  if (st.type === 'orange') { put('orange', 0.7); put('tea', 0.35 * ext * 1.5); put('cloudberry', rr > 0.75 ? 0.55 : 0); put('hazelnut', 0.35); }
  if (lot.style === 'petnat') { put('bread', 0.6); if (g.kind === 'red') { put('strawberry', 0.6); put('bloodorange', 0.4); } }
  if (lot.style === 'rose') { put('bloodorange', 0.45); put('strawberry', 0.5); put('rhubarb', rr < 0.75 ? 0.5 : 0.2); }
  if (lot.style === 'light') { put('raspberry', 0.5); put('violet', 0.35); }
  if (lot.style === 'skins') { put('honey', 0.5); put('hay', 0.3); } if (lot.style === 'botte') { put('leather', 0.5); put('liquorice', 0.4); if (lot.grape === 'nebbiolo') { put('tar', 0.85); put('rose', 0.8); } }
  if (lot.style === 'trad') { put('bread', 0.75); put('hazelnut', 0.5); put('redapple', 0.4); } if (lot.style === 'straw') { put('raisin', 0.75); put('orange', 0.5); }
  if (candy) { put('honey', 0.8); put('apricot', 0.7); if (lot.rot > 0.12) put('orange', 0.5); }
  if (lot.vessel === 'barrel') { put('hazelnut', 0.45); put('oak', 0.3); if (f.malo) put('butter', 0.55); } else if (f.malo && g.kind === 'white') put('butter', 0.3);
  if (lot.vessel === 'amphora') put('nutmeg', 0.35);
  put(site(s).mark, 0.38 + s.soil / 400);
  if (f.funk > 22) put('cider', f.funk / 60);
  if (f.stink > 40) put('smoke', f.stink / 100);
  lot.p = { alc: round(alc, 1), ta: round(ta, 1), rs: round(rs, 1), grip: round(grip, 2), body: round(body, 2), a, va: round(f.va), stink: round(f.stink), mouse: round(f.mouse), funk: round(f.funk), so2: f.so2,
    fruit: fruitScore(lot), depth: depthScore(lot, s), red: g.kind === 'red' ? (lot.style === 'rose' || fizzy(lot.style) ? 0.15 : g.colour * (lot.style === 'light' ? 0.55 : 1)) : 0, amber: st.type === 'orange' ? (lot.style === 'skins' ? 0.55 : 0.45) + g.colour * 0.55 : candy ? 0.35 : lot.style === 'trad' ? 0.12 : 0.05, long: ['skins', 'botte'].includes(lot.style) ? 1 : 0 };
  lot.left = lot.litres;
}
// Every style has its own best moment to pick. That is why a cold year is not a lost year.
const WINDOWS = { fresh: [0.7, 1.02], orange: [0.84, 1.2], petnat: [0.42, 0.78], sweet: [1.1, 2.0], rose: [0.5, 0.86], light: [0.7, 1.02], classic: [0.95, 1.3], straw: [0.8, 1.2], skins: [0.95, 1.26], botte: [0.98, 1.32], trad: [0.46, 0.84], noble: [1.12, 2.2] };
export const windowOf = style => WINDOWS[style];
function fruitScore(lot) {
  const [lo, hi] = WINDOWS[lot.style], r = lot.ripe;
  const off = r < lo ? lo - r : r > hi ? r - hi : 0;
  // noble rot needs dry weather. In rain the same fungus is only rot
  const rot = lot.style === 'noble' ? clamp(0.2 - lot.rot, 0, 1) * 110 + clamp(lot.rot - 0.62, 0, 1) * 70 + clamp((lot.wet ?? 10) - 17, 0, 24) * 1.5 : lot.style === 'straw' ? lot.rot * 190 : lot.style === 'sweet' ? clamp(lot.rot - 0.45, 0, 1) * 60 : lot.rot * (onSkins(lot.style) && lot.style !== 'light' ? 130 : 85);
  const mid = (lo + hi) / 2, edge = Math.min(1, Math.abs(r - mid) / ((hi - lo) / 2)); // the heart of the window beats its edges
  const load = R.prune[lot.prune].crop > 1 ? 7 : R.prune[lot.prune].crop < 1 ? -3 : 0;
  return round(clamp(95 - edge * edge * 9 - off * 130 - rot - lot.mildew * 60 - load, 5, 98));
}
function depthScore(lot) {
  const f = lot.f;
  return round(clamp(6 + (lot.more || 0) + lot.soil * 0.62 + (lot.old ? 10 : clamp((lot.age - 3) * 2, 0, 8)) + (lot.yeast === 'wild' ? 9 : 0) + R.prune[lot.prune].depth + (lot.thinned ? 4 : 0)
    + (lot.vessel !== 'steel' ? 4 : 0) + (f.ext > 40 && STYLES[lot.style].type !== 'white' ? 4 : 0) + clamp(f.funk - 10, 0, 12) * 0.4 + ({ skins: 6, botte: 7, trad: 8, straw: 6, noble: 8 }[lot.style] || 0), 5, 96));
}

// ---------- blending ----------
// parts: [{lot, share}] with shares summing to 1
export function blend(parts) {
  const ps = parts.filter(p => p.share > 0), sum = ps.reduce((a, p) => a + p.share, 0) || 1, mix = k => ps.reduce((a, p) => a + p.lot.p[k] * p.share / sum, 0);
  const a = {};
  for (const p of ps) for (const t in p.lot.p.a) a[t] = (a[t] || 0) + p.lot.p.a[t] * Math.pow(p.share / sum, 0.7);
  for (const t in a) a[t] = round(Math.min(1, a[t]), 2);
  const fz = ps.reduce((x, p) => x + (fizzy(p.lot.style) ? p.share : 0), 0) / sum;
  const out = { alc: round(mix('alc'), 1), ta: round(mix('ta'), 1), rs: round(mix('rs'), 1), grip: mix('grip'), body: mix('body'), a, va: mix('va'), stink: mix('stink'), mouse: mix('mouse'), funk: mix('funk'), so2: mix('so2'), fruit: mix('fruit'), depth: mix('depth'), red: mix('red'), amber: mix('amber'), fizz: fz > 0.99, long: ps.reduce((x, p) => x + (p.lot.p.long || 0) * p.share, 0) / sum };
  // grapes that bring something different add layers; more than three is a crowd
  const by = {}; for (const p of ps) { const k = p.lot.grape + p.lot.style; by[k] = (by[k] || 0) + p.share / sum; }
  const kinds = Object.values(by).reduce((n, x) => n + Math.min(1, x / 0.12), 0); // a splash counts for as much as you can taste of it
  out.depth = clamp(out.depth + curve([[1, 0], [2, 7], [3, 11], [4, 8], [5, 4]], kinds), 0, 100);
  out.type = typeOf(ps, out, sum);
  return out;
}
function typeOf(ps, o, sum) {
  if (o.fizz) return ps.every(p => p.lot.style === 'trad') ? 'sparkling' : 'petnat';
  if (o.rs > 42) return 'sweet';
  const share = f => ps.reduce((a, p) => a + (f(p.lot) ? p.share : 0), 0) / sum;
  if (o.red > 0.24) return 'red';
  if (o.red > 0.035) return 'rose';
  if (share(l => STYLES[l.style].type === 'orange') > 0.35) return 'orange';
  return 'white';
}
export const mixable = (a, b) => (fizzy(a.style) || fizzy(b.style) ? a.style === b.style : true) && sweetStyle(a.style) === sweetStyle(b.style);

// ---------- judging ----------
export function clocks(p) {
  return [
    curve([[0, 1], [5, 1.2], [11, 3], [20, 5], [40, 5.8], [66, 7.8], [106, 8.2], [136, 10], [200, 12]], p.rs),
    clamp(p.body, 1, 12),
    curve([[3.5, 5.5], [4.5, 7], [5.5, 8.4], [6.5, 9.3], [7.5, 10], [9, 10.8], [10.5, 11.5], [12, 12]], p.ta),
    clamp(p.grip, 1, 12),
  ];
}
export function judge(p, so2 = 'none') {
  const [sw, bo, ac, gr] = clocks(p), t = p.type, notes = [], dose = R.so2[so2];
  let bal = 98;
  const off = (d, w, good, text) => { if (d > 0) { bal -= d * w; if (w * d > 9) notes.push({ good: false, text }); } };
  const idealAc = { white: 10 - (bo - 5) * 0.25, orange: 9.2, rose: 9.8, red: 9.4, petnat: 10.1, sparkling: 10, sweet: 8.8 + (sw - 8) * 0.25 }[t] + clamp(sw - 1, 0, 4) * (t === 'sweet' ? 0 : 0.2);
  off(ac - idealAc - 0.25, 15, 0, 'The acidity stands apart, like a lemon at a wedding.');
  off(idealAc - ac - 0.25, 17, 0, 'It lacks freshness and lies down in the glass.');
  if (t === 'red') { const ideal = clamp(bo - 0.3, 3, 9) + (p.long || 0) * 0.8; off(gr - ideal - 0.6, 11, 0, 'More grip than fruit. It dries your gums and leaves.'); off(ideal - gr - 1.0, 7, 0, 'Pleasant, but nothing to hold on to.'); }
  else if (t === 'orange') { off(gr - 4.0 - (p.long || 0) * 2.2, 13, 0, 'The skins have taken over.'); off(2.6 - gr, 9, 0, 'Orange in colour more than in texture.'); }
  else off(gr - 2.2, 10, 0, 'A little coarse for something this pale.');
  off((p.alc - 12.6) - (bo - 5) * 0.6, 9, 0, 'The alcohol glows.');
  if (t !== 'sweet') off(sw - 3 - (ac - 9) * 0.8, 12, 0, 'Sugar the yeast left behind, without the acid to balance it.');
  if (t === 'sweet') off(6.6 - ac, 12, 0, 'Sweet without the tension.');
  off(4.3 - bo, 13, 0, 'Thin.');
  bal = clamp(bal, 5, 97);
  // cleanliness
  const va = p.va * (1 - dose.clean / 90), mouse = clamp(p.mouse - dose.clean * 1.6), stink = p.stink;
  let clean = 97;
  if (va > 20) clean -= (va - 20) * 2; if (mouse > 16) clean -= (mouse - 16) * 2.4; if (stink > 26) clean -= (stink - 26) * 1.5;
  if (va > 34) notes.push({ good: false, text: 'A whiff of nail varnish: volatile acidity.' }); else if (va > 24) notes.push({ good: null, text: 'A lift of volatile acidity. Some people love it.' });
  if (mouse > 24) notes.push({ good: false, text: 'Mousy finish. It arrives ten seconds late and stays.' });
  if (stink > 44) notes.push({ good: false, text: 'Struck match and egg. It may blow off in a carafe.' });
  clean = clamp(clean, 3, 98);
  const depth = clamp(p.depth - (so2 === 'full' ? 3 : 0), 0, 100), fruit = p.fruit;
  if (bal > 90) notes.unshift({ good: true, text: 'Everything is in its place.' });
  if (fruit > 88) notes.push({ good: true, text: 'Picked at exactly the right moment for this style.' }); else if (fruit < 55) notes.push({ good: false, text: 'The grapes were not where this style needs them.' });
  if (depth > 74) notes.push({ good: true, text: 'Layers. It keeps talking after you swallow.' });
  const w = R.weights, score = round(fruit * w.fruit + bal * w.balance + clean * w.clean + depth * w.depth - Math.max(0, R.weakest.under - Math.min(fruit, bal, clean, depth)) * R.weakest.cost);
  const total = Math.round(p.so2 + dose.mg);
  return { score, parts: { fruit: Math.round(fruit), balance: Math.round(bal), clean: Math.round(clean), depth: Math.round(depth) }, notes, clocks: [sw, bo, ac, gr], so2: total, faults: { va: va > 34, mouse: mouse > 24, stink: stink > 44 }, funk: Math.round(p.funk + clamp(va - 18, 0, 20) * 0.6) };
}
export const natural = (w) => w.allWild && w.so2 <= R.naturalLimit;
export const topTags = (a, n = 5) => Object.entries(a).filter(([, v]) => v > 0.22).sort((x, y) => y[1] - x[1]).slice(0, n).map(x => x[0]);
export const stars = q => (q >= 90 ? 5 : q >= 82 ? 4 : q >= 72 ? 3 : q >= 58 ? 2 : 1);

// closest real bottles: clocks first, then type, then shared taste words
export function twins(type, c, tags, n = 3, pool = WINES) {
  const near = { white: { white: 0, orange: 1.6 }, orange: { orange: 0, white: 1.3 }, rose: { rose: 0, petnat: 1.6, red: 2.4 }, red: { red: 0, rose: 2.6 }, petnat: { petnat: 0, sparkling: 0.5, rose: 1.8 }, sparkling: { sparkling: 0, petnat: 0.8 }, sweet: { sweet: 0 } }[type];
  const fams = new Set(tags.map(fam));
  return pool.filter(w => near[w.type] !== undefined).map(w => {
    const d = Math.sqrt(((c[0] - w.c[0]) * 0.9) ** 2 + ((c[1] - w.c[1]) * 0.85) ** 2 + ((c[2] - w.c[2]) * 1.0) ** 2 + ((c[3] - w.c[3]) * 0.75) ** 2) + near[w.type];
    const same = w.tags.filter(t => tags.includes(t)), sameFam = [...new Set(w.tags.map(fam))].filter(f => fams.has(f)).length;
    return { w, same, match: Math.round(clamp(100 - d * 13 - 21 + same.length * 5 + sameFam * 2, 5, 99)), d };
  }).sort((a, b) => b.match - a.match).slice(0, n);
}

// ---------- living it again ----------
// Everything about a tank that chance and choice did not decide later. With this and the vineyard code the same year can be rerun exactly.
const KEEP = ['id', 'year', 'grape', 'block', 'week', 'picked', 'kg', 'oe', 'ta0', 'ripe', 'rot', 'rot0', 'mildew', 'old', 'age', 'prune', 'thinned', 's0', 'orc', 'strict', 'alts', 'more', 'wet', 'must', 'style', 'vessel', 'yeast', 'hand', 'swept'];
export const recipe = lot => { const h = { acts: [...lot.f.acts] }; for (const k of KEEP) if (lot[k] !== undefined && lot[k] !== null && lot[k] !== false) h[k] = lot[k]; return h; };
// ch: anything that should have been different, e.g. { yeast: 'packet' } or { acts: [...] }
export function relive(s, h, ch = {}) {
  const x = { ...h, ...ch }, year = x.year - R.firstYear - (s.y0 || 0) + 1, was = { y0: s.y0, perk: s.perk,  seed: s.seed, siteId: s.siteId, year, soil: x.s0, critters: x.orc ? { orchid: 1 } : {}, swept: x.swept ? year : 0, lots: [] };
  const batch = { grape: x.grape, block: x.block, week: x.week, date: x.picked, kg: x.kg, oe: x.must?.[0] ?? x.oe, ta: x.must?.[1] ?? x.ta0, ripe: x.ripe, rot: x.rot || 0, rot0: x.rot0, mildew: x.mildew || 0, old: !!x.old, age: x.age, prune: x.prune, thinned: !!x.thinned, strict: !!x.strict, alts: x.alts, wet: x.wet, more: x.more };
  const lot = makeLot(was, batch, x, { id: x.id, mood: x.mood });
  for (const a of x.acts) tend(was, lot, a);
  return lot;
}

// ---------- bottling ----------
export function bottle(s, parts, { name, so2, label }) {
  const used = parts.filter(p => p.share > 0), litres = used.reduce((a, p) => a + p.share, 0);
  const p = blend(used), j = judge(p, so2), n = Math.floor(litres / R.block.bottle);
  spend(s, n * R.money.bottle, 'Bottles, corks and labels');
  for (const u of used) { u.lot.left = Math.max(0, u.lot.left - u.share); if (u.lot.left < R.dregs) u.lot.done = true; }
  const by = {}; for (const u of used) by[u.lot.grape] = (by[u.lot.grape] || 0) + u.share / litres;
  const c = {
    id: 'W' + s.year + '-' + (s.cuvees.length + 1), name, year: Math.max(...used.map(u => u.lot.year)), mixedYears: new Set(used.map(u => u.lot.year)).size > 1, type: p.type, p, so2: j.so2, dose: so2, score: j.score, parts: j.parts, notes: j.notes, clocks: j.clocks, faults: j.faults, funk: j.funk,
    tags: topTags(p.a, 6), grapes: Object.entries(by).sort((a, b) => b[1] - a[1]), bottles: n, made: n, label, allWild: used.every(u => u.lot.yeast === 'wild'), styles: [...new Set(used.map(u => u.lot.style))], vessels: [...new Set(used.map(u => u.lot.vessel))], bottledIn: s.year,
    story: s.history.find(h => h.year === used[0].lot.year)?.word || '',
  };
  c.alc = p.alc; c.first = j.score; c.natural = natural(c);
  if (used.every(u => u.lot.s0 !== undefined)) c.how = used.map(u => ({ ...recipe(u.lot), sh: round(u.share, 2) }));
  s.cuvees.push(c); s.stats.bottles += n;
  if (j.score > s.stats.best) { s.stats.best = j.score; s.stats.bestName = `${name} ${c.year}`; }
  return c;
}
export function fairPrice(s, w) { return curve(R.price, w.score) * (w.type === 'sweet' ? (w.styles?.some(k => k === 'straw' || k === 'noble') ? 1.75 : 1.12) : w.type === 'petnat' ? 1.06 : w.type === 'sparkling' ? 1.16 : w.styles?.some(k => k === 'skins' || k === 'botte') ? 1.12 : 1) * lerp(0.92, 1.18, s.rep / 100) * (s.perk?.price || 1); }

// a year in bottle: structure rewards patience, faults do not
export const bones = w => (w.clocks[2] - 9) * 1.1 + (w.type === 'red' ? (w.clocks[3] - 4) * 0.7 : 0) + (w.type === 'sweet' ? 2 : 0) + (w.styles?.some(k => k === 'botte' || k === 'skins') ? 1.6 : 0) + R.so2[w.dose].keep * 1.4 - (w.type === 'petnat' || w.type === 'rose' ? 3.2 : 0) - (w.faults.mouse ? 5 : 0) - (w.faults.va ? 4 : 0);
export function ageCuvees(s) {
  for (const w of s.cuvees) if (w.bottles > 0 && w.bottledIn < s.year) {
    const yrs = s.year - w.bottledIn, ch = clamp(bones(w) - yrs * 0.9 + 0.6, -7, 4);
    w.score = Math.round(clamp(w.score + ch, 5, 99)); w.aged = (w.aged || 0) + ch;
  }
}
export function clearCellar(s) { s.lots = s.lots.filter(l => !l.done); }
