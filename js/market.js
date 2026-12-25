// Who buys, and where: doors to knock on, the winter fair, the shelf at Systembolaget and the open farm. The talk itself is in talk.js.
import { R, clamp, stream, lerp, fame } from './rules.js';
import { fam, SITES } from './world.js';
import { BUYERS, DISHES } from './buyers.js';
import { fairPrice } from './cellar.js';
import { sellsMore } from './openday.js';
import { alcoholTax } from './talk.js';
import { earn, landOf } from './sim.js';
export * from './talk.js';

export const rel = (s, id) => (s.buyers[id] ??= { hearts: 0, met: false, visits: 0, known: [], left: null, bought: 0, scene: 0 });
// a plot close to town leaves more days for selling, a ferry ride away fewer
export const sellingDays = id => { const near = SITES.find(x => x.id === id).feel['Close to buyers']; return R.sale.days + (near >= 5 ? 1 : near <= 2 ? -1 : 0); };
// People who travel to the winter fair in each country, and how far your name must have travelled before they stop at your table
export const FAIR = { se: { ondrej: 34, jordi: 44, madeleine: 56 }, cz: { asger: 24, madeleine: 34 }, si: { ondrej: 26, beatrice: 36 }, it: { luka: 28, jordi: 36 }, es: { tilda: 30, theo: 36 }, fr: { noor: 32, asger: 38 } };
export const HALL = { se: 'a village hall in Skåne', cz: 'an old press house', si: 'a stone hall in the hills', it: 'a brick arcade', es: 'a white cellar hall', fr: 'a half-timbered hall' };
const fairOpen = s => (s.road || landOf(s) === 'se') && FAIR[landOf(s)];
export const isGuest = (s, id) => !!fairOpen(s)?.[id];
// who can be reached from here: your own country first, then people further off once your name travels. Conny and Haruka turn up anywhere.
export const reach = s => { const l = landOf(s); return Object.keys(BUYERS).filter(id => { const b = BUYERS[id]; return !b.guide && (id === 'conny' || id === 'haruka' || isGuest(s, id) || (l === 'se' ? !b.land : !!b.land && (!s.road || b.land === l))); }); };
export const needOf = (s, id) => { const b = BUYERS[id], g = isGuest(s, id); return g ? fairOpen(s)[id] : b.land && b.land !== landOf(s) ? Math.max(b.need, 22) + 6 * (id.length % 3) : id === 'haruka' && s.road ? 30 : b.need; };
// which painting to hang behind them: their own place, or the hall where you met
export const placeOf = (s, id) => (isGuest(s, id) ? `${id}_${landOf(s)}` : id);
const thirst = (s, id, r) => Math.round(r.int(...BUYERS[id].qty) * lerp(0.9, 1.35, rel(s, id).hearts / 5) * (s.perk?.qty || 1) / 6) * 6;
// somebody who turned up after the winter had started, like the guests in a game that was saved before the fair existed
export function latecomers(s) { for (const id of reach(s)) { const x = rel(s, id); if (x.left === null || x.left === undefined) x.left = thirst(s, id, stream(s.seed, 'late', s.year, id)); } }
export function openMarket(s) {
  const r = stream(s.seed, 'market', s.year), all = reach(s);
  s.saleDays = s.road ? 3 : sellingDays(s.siteId); s.panelDone = false; s.fair = 0; s.farmDone = 0; s.openDone = false;
  for (const id of all) {
    const x = rel(s, id); x.left = thirst(s, id, r); if (s.perk?.talk && !x.known.length) x.known.push(0); x.seenYear = 0;
  }
  // who comes knocking: Conny always does; others if they have heard of you
  const callers = r.shuffle(all.filter(id => id !== 'conny' && !isGuest(s, id) && unlocked(s, id) && (s.rep + s.buyers[id].hearts * 12) > r.int(8, 80))).slice(0, 2);
  s.inbound = ['conny', ...callers];
}
export const unlocked = (s, id) => s.rep >= needOf(s, id) || rel(s, id).met;

export function match(s, b, w) {
  let n = 0;
  for (const x of b.wants) n += x.w * x.see(w, s);
  if (w.faults.mouse) n -= 16; if (w.faults.va) n -= 9; if (w.faults.stink) n -= 7;
  return n;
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
const clk = (w, i) => Math.round(w.clocks[i]);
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
  s.saleDays--; s.panelDone = true; earn(s, price * qty, 'Sold to Systembolaget, local range'); alcoholTax(s, qty); w.bottles -= qty; w.out = { year: s.year, id: '*' }; s.stats.sold += qty; fame(s, 1 + right * 0.6);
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
    w.bottles -= q; left -= q; sold += q; money += q * price; if (q && price > (s.stats.top || 0)) { s.stats.top = price; s.stats.topBy = { id: null, name: w.name, year: w.year, price }; } if (q) lines.push({ name: w.name, q, price });
  }
  if (s.perk?.tips) money += tips * (s.perk.tips - 1);
  if (s.kit.hive) money += guests * 35;
  earn(s, money, here.day || 'Open farm Saturday'); alcoholTax(s, sold); s.saleDays--; s.farmDone++; s.openDone = true; s.openN = (s.openN || 0) + 1; s.stats.sold += sold; fame(s, clamp((focusFit - 0.6) * 4, 0, 4));
  return { guests, sold, money, lines, focusFit };
}
export const expected = (s, w) => Math.round(fairPrice(s, w));
export { BUYERS };
