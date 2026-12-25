// The year as a loop, plus wishes, endings and the soft landing when money runs out.
import { R, clamp, round, curve, fame } from './rules.js';
import { CRITTERS, GRAPES } from './world.js';
import * as Sim from './sim.js';
import { ageCuvees, clearCellar } from './cellar.js';
import { openMarket, heard } from './market.js';
import * as Road from './road.js';
import { WINE, FORGOT, proof } from './proof.js';

export function toSeason(s) { s.post = []; for (const l of s.lots) if (l.left < R.dregs) l.done = true; Sim.startSeason(s); }
export function toCellar(s) {
  const r = Sim.endSeason(s);
  s.phase = s.lots.some(l => l.f.stage < 3) ? 'cellar' : 'winter';
  if (s.phase === 'winter') toWinter(s);
  return r;
}
export function toWinter(s) {
  s.year++; s.phase = 'winter'; s.week = -1; s.kit.apprentice = 0;
  if (s.road) { Road.winter(s); clearCellar(s); openMarket(s); Road.checkWine(s); return; }
  Sim.yearlyCosts(s); rescue(s); clearCellar(s); ageCuvees(s); openMarket(s); checkWishes(s);
  if (s.year > R.years && !s.finished) s.finaleReady = true;
}
export function rescue(s) {
  s.rescued = null;
  if (s.money >= 0) return;
  const r = s.rescued = { loan: false, sold: 0, forgiven: 0 };
  if (!s.loan && !s.loanUsed) { Sim.takeLoan(s); s.loanUsed = true; r.loan = true; }
  while (s.money < 0) {
    const b = s.blocks.filter(x => !x.sold).sort((a, c) => (a.grape ? 1 : 0) - (c.grape ? 1 : 0) || a.age - c.age)[0];
    if (!b || s.blocks.filter(x => !x.sold).length <= 2) { r.forgiven = Math.round(-s.money); s.money = 0; break; }
    b.sold = true; b.grape = null; Sim.earn(s, R.money.evert, 'Evert bought a block'); s.stats.income -= R.money.evert; r.sold++;
  }
}

// ---------- wishes: postcards from Birgitta ----------
const made = (s, k) => s.cuvees.some(w => WINE[k](w, w.score));
export const WISHES = {
  first:   { t: 'Bottle something', d: 'Anything. Put a name on it.', ok: s => s.cuvees.length > 0, money: 2000, rep: 1 },
  natural: { t: 'Nothing to hide', d: 'A wine on wild yeast, at most 30 mg/l of sulphites, scoring 78.', ok: s => made(s, 'natural'), money: 2500, rep: 3 },
  fizz:    { t: 'For the jetty', d: 'A pét-nat that scores 80 or more. Pick early.', ok: s => made(s, 'fizz'), money: 4000, rep: 2 },
  amber:   { t: 'The colour of October', d: 'An orange wine that scores 84 or more.', ok: s => made(s, 'amber'), money: 4000, rep: 2 },
  trio:    { t: 'Three in a boat', d: 'Blend three different grapes into one wine scoring 84 or more.', ok: s => made(s, 'trio'), money: 6000, rep: 3 },
  twin:    { t: 'Separated at birth', d: 'Make a wine that is 92 % like a real bottle, and scores 76.', ok: s => made(s, 'twin'), money: 4000, rep: 2 },
  sting:   { t: 'Lightning in a glass', d: 'Acidity clock at 10.8 or higher, and still a score of 74.', ok: s => made(s, 'sting'), money: 3000, rep: 1 },
  gold:    { t: 'Late and golden', d: 'A sweet wine scoring 80. Wait, and wait, and wait.', ok: s => made(s, 'gold'), money: 7000, rep: 4 },
  clean:   { t: 'Hands off the sulphur', d: 'Three seasons in a row without spraying any.', ok: s => s.history.length > 2 && s.history.slice(-3).every(h => h.sulphur === 0), money: 2000, rep: 1 },
  zoo:     { t: 'Full house', d: 'Eight kinds of animals living on your land.', ok: s => Object.keys(s.critters).filter(k => k !== 'orchid').length >= 8, money: 5000, rep: 3 },
  friend:  { t: 'A chair with your name on it', d: 'Reach four hearts with any buyer.', ok: s => Object.values(s.buyers).some(b => b.hearts >= 4), money: 4000, rep: 3 },
  hands:   { t: 'Eight handshakes', d: 'Sell to eight different people.', ok: s => Object.values(s.buyers).filter(b => b.bought > 0).length >= 8, money: 6000, rep: 3 },
  price:   { t: 'Two hundred', d: 'Sell a wine for 200 kr a bottle or more.', ok: s => (s.stats.top || 0) >= 200 || Object.values(s.buyers).some(b => b.last?.price >= 200), money: 3000, rep: 3 },
  tongue:  { t: 'A silver tongue', d: 'Talk a buyer up 30 kr a bottle, and sell at that price.', ok: s => (s.stats.talk || 0) >= 30, money: 3000, rep: 2 },
  ears:    { t: 'Two ears, one mouth', d: 'Learn 30 true things from the people you pour for.', ok: s => heard(s).reduce((a, o) => a + o.facts.length, 0) >= 30, money: 3000, rep: 2 },
  ninety:  { t: 'The bottle I never made', d: 'Score 90. I got to 89 once. I still think about it.', ok: s => s.stats.best >= 90, money: 10000, rep: 6 },
};
// line: the sentence that moved the buyer most, if this was won across a table. What earned the card is written down at once
export function checkWishes(s, line = null) {
  const won = []; if (s.road) { Road.checkWine(s); return won; }
  for (const k in WISHES) if (!s.wishes[k] && WISHES[k].ok(s)) { s.wishes[k] = Sim.calendar(s); s.money += WISHES[k].money; fame(s, WISHES[k].rep); won.push(k); }
  for (const k of won) { (s.cards ??= {})[k] = proof(s, k, { line }); (s.post ??= []).push(k); }
  return won;
}
// what is on the back of a card
export const cardOf = (s, k) => { if (s.cards?.[k]) return s.cards[k]; try { return proof(s, k, { year: s.wishes[k] }); } catch { return { ...FORGOT }; } };
// a game from before the cards were written down gets them written once, so they do not change under the reader
export function recall(s) { if (s.road) return; for (const k in s.wishes) if (WISHES[k] && !s.cards?.[k]) try { const c = proof(s, k, { year: s.wishes[k] }); if (!c.old) (s.cards ??= {})[k] = c; } catch { /* then it is worked out when it is read */ } }
// cards that have been handed over on the spot do not wait in the letterbox
export const handed = (s, keys) => { if (keys?.length) s.post = (s.post || []).filter(k => !keys.includes(k)); return keys; };

// ---------- the end of the seventh year ----------
export function finale(s) {
  const hearts = Object.values(s.buyers).reduce((a, b) => a + (b.hearts || 0), 0), pets = Object.keys(s.critters).length;
  // the best wine of each vintage, averaged: consistency is the hard part
  const yearly = Array.from({ length: R.years }, (_, i) => Math.max(40, ...s.cuvees.filter(w => w.year === R.firstYear + i).map(w => w.first ?? w.score)));
  const wine = yearly.reduce((a, b) => a + b, 0) / R.years;
  const p = {
    Wine: Math.round(curve([[50, 5], [66, 30], [75, 50], [82, 68], [88, 88], [93, 100]], wine)),
    Land: Math.round(clamp(s.soil * 0.7 + pets * 3.4)),
    Purse: Math.round(curve([[0, 5], [60000, 25], [180000, 45], [380000, 65], [650000, 86], [950000, 100]], s.money - s.loan)),
    Friends: Math.round(clamp(curve([[0, 0], [8, 30], [18, 58], [30, 85], [42, 100]], hearts))),
  };
  const total = Math.round(Object.values(p).reduce((a, b) => a + b, 0) / 4), low = Math.min(...Object.values(p));
  const rank = total >= 86 && low >= 70 ? ['A legend in rubber boots', 'People will say they knew you before. Some of them will be telling the truth.']
    : total >= 74 ? ['The one they drive across the country for', 'The car park is full on Saturdays. You had to build a car park.']
    : total >= 60 ? ['A proper grower', 'Evert asked you for advice last week. You both pretended it was normal.']
    : total >= 44 ? ['A good neighbour with a cellar', 'The wine is honest, the soup is hot, and the vines will outlive the mortgage.']
    : ['A hopeful amateur', 'Birgitta says her first seven years were worse. She is being kind, and also accurate.'];
  return { parts: p, total, rank, best: s.stats.bestName, bestScore: s.stats.best, hearts: round(hearts, 1), pets };
}
