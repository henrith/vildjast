// The vineyard. Pure functions on a plain state object: no screen, no clock, no
// hidden randomness. The same code runs in the browser and in the balance robots.
import { R, clamp, lerp, round, stream, kr, fame } from './rules.js';
import { SITES, GRAPES, COVERS, SHOP, CRITTERS, critterHere } from './world.js';
import { HAPPENINGS_EU } from './happen_eu.js';

export const site = s => SITES.find(x => x.id === s.siteId);
export const landOf = s => site(s)?.land || 'se';
export const calendar = s => R.firstYear + (s.y0 || 0) + s.year - 1;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function dateOf(s, week = s.week) {
  const d = new Date(Date.UTC(calendar(s), 0, 4));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + (R.week0 + week - 1) * 7);
  return { day: d.getUTCDate(), month: d.getUTCMonth(), label: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`, name: MONTHS[d.getUTCMonth()] };
}

export function newGame({ seed, siteId, name }) {
  const st = SITES.find(x => x.id === siteId);
  const blocks = Array.from({ length: R.blocks }, (_, id) => ({
    id, grape: null, age: 0, prune: 'medium', ...freshSeason(),
  }));
  st.old.forEach((g, i) => { blocks[i].grape = g; blocks[i].age = 22; blocks[i].old = true; });
  return {
    v: 1, seed, siteId, name: name || st.farm, year: 1, phase: 'winter', week: -1,
    money: 190000 - st.price, rep: 10, soil: 34, hands: 0, cover: 'clover',
    blocks, weather: [], vintage: null, log: [], pending: null, queue: [],
    kit: { steel: 2, barrel: 1, amphora: 0 }, critters: {}, lots: [], cuvees: [],
    buyers: {}, wishes: {}, seen: {}, used: [], tales: 0, natural: { sulphur: 0 },
    stats: { bottles: 0, sold: 0, income: 0, best: 0, bestName: '' }, books: [], loan: 0,
    friendsPick: 1, saleDays: 0, history: [],
  };
}
function freshSeason() {
  return {
    gdd: 0, canopy: 0, water: 70, dm: 0, pm: 0, bo: 0, protD: 0, protP: 0, protB: 0,
    frost: 0, set: 1, birds: 0, oe: 0, ta: 0, ripe: 0, thinned: 0, burn: 0, mulched: false, picked: false, bird: 0, leafed: 0, watered: 0, trail: null,
  };
}

// ---------- weather ----------
// monthly climate for coastal south Sweden, read as a smooth curve over the season
const pts = (...v) => i => {
  const x = clamp((i - 1) / 4.35, 0, v.length - 1), a = Math.floor(x);
  return lerp(v[a], v[Math.min(a + 1, v.length - 1)], x - a);
};
// a place with its own climate brings its own seven monthly figures: mean temperature, mm of rain a week, hours of sun a day
const clim = {}, curves = st => st.clim ? (clim[st.id] ??= { T: pts(...st.clim.T), R: pts(...st.clim.R), S: pts(...st.clim.S) }) : { T: cT, R: cR, S: cS };
const cT = pts(7.0, 11.6, 15.6, 18.0, 17.9, 14.3, 10.0);
const cR = pts(8, 10, 13, 15, 16, 14, 17);
const cS = pts(7.4, 9.0, 9.4, 8.9, 7.8, 5.9, 3.6);

export function makeWeather(s) {
  const st = site(s), y = stream(s.seed, 'year', s.year), r = stream(s.seed, 'weather', s.year);
  const kind = !!s.v && (s.year === 1 || !!s.road); let hails = 0;
  const warm = clamp(y.n(0.3, 0.8), kind ? -0.55 : -1.5, 2.1), damp = Math.exp(clamp(y.n(0, 0.3), -0.6, 0.6));
  let a = 0, w = 0; const out = [], { T: cT, R: cR, S: cS } = curves(st);
  for (let i = 0; i < R.weeks; i++) {
    a = 0.5 * a + r.n(0, 1.35); w = 0.35 * w + r.n(0, 0.9);
    const late = i > 20 ? (st.lateWarm || 0) : 0;
    let temp = cT(i) + st.dT + late + warm + a - (w > 0.6 ? 0.7 : 0);
    const rain = Math.max(0, cR(i) * st.rain * damp * Math.exp(w * 0.95 - 0.42) - 1.5);
    const sun = clamp(cS(i) * st.sun * (1 - 0.2 * w) + a * 0.25, 0.8, 15);
    const night = temp - 6.1 - Math.abs(r.n(0, 3.0)) - (sun > cS(i) ? 0.8 : 0) + st.frost;
    const roll = r();
    const x = {
      i, temp: round(temp, 1), rain: round(rain, 0), sun: round(sun, 1), night: round(night, 1),
      hail: i > 7 && i < 24 && rain > 14 && roll < 0.04 * (st.hail || 1) ? round(0.12 + r() * 0.3, 2) : 0,
      heat: i > 10 && i < 22 && temp > (st.hot || 21.6), storm: i > 23 && roll > 0.93,
      noise: [r.n(), r.n(), r.n(), r.n()],
    };
    if (x.hail && kind && hails++) x.hail = 0;
    x.gdd = gddOf(x.temp, st);
    x.sky = x.hail ? 'hail' : rain > 24 ? 'pouring' : rain > 9 ? 'rain' : sun > cS(i) * 1.02 ? 'sun' : 'cloud';
    out.push(x);
  }
  return { weeks: out, warm, damp };
}
// what is usual here, week by week: the curves without the luck
export function normals(st) { const { T, R: rr, S } = curves(st); return Array.from({ length: R.weeks }, (_, i) => ({ i, temp: T(i) + st.dT + 0.3, rain: Math.max(0, rr(i) * st.rain * 1.0 - 0.4), sun: S(i) * st.sun })); }
export function gddOf(T, st) {
  const k = 2.4; // days swing around the mean, so a 9° week still has growing hours
  return round(7 * k * Math.log(1 + Math.exp((T + 0.25 * (st.slope.includes('14') ? 1 : 0) - 10) / k)), 1);
}
export function vintageWord(v) {
  const t = v.warm > 1.1 ? 'hot' : v.warm > 0.45 ? 'warm' : v.warm > -0.35 ? 'classic' : 'cool';
  const d = v.damp > 1.22 ? 'wet' : v.damp < 0.82 ? 'dry' : '';
  return d ? `${t} and ${d}` : t;
}
export function forecast(s, ahead) {
  const x = s.weather[s.week + ahead]; if (!x) return null;
  const e = (ahead === 1 ? 0.55 : 1.0) * (s.kit.station ? 0.5 : 1), n = x.noise.slice((ahead - 1) * 2);
  return {
    i: x.i, temp: round(x.temp + n[0] * 1.3 * e), night: round(x.night + n[1] * 1.5 * e),
    rain: round(Math.max(0, x.rain * (1 + n[0] * 0.35 * e) + n[1] * 3 * e)),
    sky: x.sky === 'hail' ? 'pouring' : x.sky, sure: Math.round(100 - 38 * e),
  };
}

// ---------- vines ----------
export const STAGES = ['asleep', 'budding', 'leafing', 'flowering', 'growing', 'colouring', 'ripe', 'late'];
export function stageOf(b) {
  if (!b.grape) return -1;
  const g = GRAPES[b.grape], d = b.gdd;
  if (d < g.bb) return 0; if (d < g.bb + 60) return 1; if (d < g.fl) return 2; if (d < g.fl + 70) return 3;
  if (d < g.ve) return 4; if (b.ripe < 0.72) return 5; if (b.ripe < 1.12) return 6; return 7;
}
export const stageWord = b => ({
  '-1': 'Empty ground', 0: 'Asleep', 1: 'Buds breaking', 2: 'Shoots growing', 3: 'In flower', 4: 'Berries swelling',
  5: 'Changing colour', 6: 'Ripe', 7: 'Very ripe',
})[stageOf(b)];
export const cropAge = b => (b.grape ? R.cropByAge[Math.min(b.age, 5)] : 0);
export function cropKg(b) {
  if (!b.grape || b.picked) return 0;
  const g = GRAPES[b.grape];
  return R.block.kg * (b.size || 1) * g.yield * R.prune[b.prune].crop * cropAge(b) * b.set * (1 - b.frost) * (1 - b.thinned)
    * (1 - b.birds) * (1 - clamp(b.dm - 25, 0, 75) / 160) * (1 - clamp(b.pm - 25, 0, 75) / 170) * (1 - b.burn);
}
export const bearing = b => b.grape && cropAge(b) > 0;
export const vigour = s => clamp(site(s).fert * 0.7 + s.soil * 0.003 + COVERS[s.cover].vigour, 0.08, 1.1);

// ---------- winter ----------
export function plant(s, id, grape) {
  const b = s.blocks[id], cost = R.money.plant + (b.grape ? R.money.grub : 0);
  if (s.money < cost) return 'Not enough money.';
  spend(s, cost, `Planted ${GRAPES[grape].name}`);
  Object.assign(b, { grape, age: 0, old: false, prune: 'medium' }, freshSeason());
  return null;
}
export function buy(s, id) {
  const k = SHOP[id];
  if (k.many ? (s.kit[id] || 0) >= k.many : s.kit[id]) return 'You already have that.';
  if (s.money < k.cost) return 'Not enough money.';
  spend(s, k.cost, k.name); s.kit[id] = (k.many ? (s.kit[id] || 0) : 0) + 1; return null;
}
export function spend(s, n, what) { s.money -= n; book(s, -n, what); }
export function earn(s, n, what) { s.money += n; s.stats.income += n; book(s, n, what); }
function book(s, n, what) {
  const y = calendar(s), l = s.books[s.books.length - 1];
  if (l && l.y === y && l.what === what) l.n += n; else s.books.push({ y, n, what });
}
export function takeLoan(s) { if (s.loan) return; s.loan = R.money.loanBack; s.money += R.money.loan; book(s, R.money.loan, 'Loan from the village bank'); }

export function startSeason(s) {
  const v = makeWeather(s);
  s.weather = v.weeks; s.vintage = { warm: v.warm, damp: v.damp };
  s.phase = 'season'; s.week = -1; s.hands = 2; s.log = []; s.natural = { sulphur: 0 }; s.queue = []; s.pending = null; s.friendsPick = 1; s.classPick = 0; s.jobs = null; s.flw = null;
  const c = COVERS[s.cover];
  s.soil = clamp(s.soil + (c.soil + (s.kit.sheep ? R.soil.sheep : 0) + (s.kit.compost ? R.soil.compost : 0)) * (1 - (c.soil > 0 ? s.soil / R.soil.fade : 0)), 5, 98);
  for (const b of s.blocks) if (b.grape) { const keep = { water: 78 }; Object.assign(b, freshSeason(), keep); b.age++; }
  planEvents(s);
}

// ---------- one week ----------
export function step(s) {
  if (s.phase !== 'season' || s.pending || s.week >= R.weeks - 1) return [];
  s.week++;
  const x = s.weather[s.week], news = [];
  if (!s.jobs || s.jobs.ch > 3) s.hands = Math.min(R.hands.cap, s.hands + R.hands.perWeek + (s.perk?.pick || 0) + (s.kit.apprentice ? R.hands.apprentice : 0) + (s.helpers > 0 ? R.hands.helpers : 0));
  if (s.helpers > 0) s.helpers--;
  for (const b of s.blocks) if (b.grape && !b.picked) { if (readyToPick(b)) b.trail = [...(b.trail || []), berry(b, s.week - 1)].slice(-2); grow(s, b, x, news); }
  // frost asks before it bites
  const soft = s.blocks.filter(b => { const k = stageOf(b); return k >= 1 && k <= 3; });
  const low = x.night + COVERS[s.cover].frost;
  if (soft.length && low < R.frost.hurtsBelow) s.pending = { type: 'frost', low: round(low, 1), blocks: soft.map(b => b.id), hurt: frostHurt(low) };
  if (x.hail) hail(s, x, news);
  if (x.heat && !s.blocks.some(b => b.grape && b.burnt === s.year)) heat(s, x, news);
  if (!s.pending) scheduled(s, news);
  s.news = news;
  return news;
}
export const frostHurt = low => clamp((R.frost.hurtsBelow - low) * 0.17 + 0.12, 0.1, 0.85);

function grow(s, b, x, news) {
  const g = GRAPES[b.grape], P = b.plot, st = P ? { ...site(s), hold: site(s).hold * (P.hold || 1), wind: Math.min(1.2, site(s).wind + (P.wind || 0)) } : site(s), c = COVERS[s.cover], before = stageOf(b);
  if (P?.heat) x = { ...x, gdd: x.gdd * P.heat, temp: x.temp + (P.heat - 1) * 10 }; // a warm wall or a cold corner
  b.gdd = round(b.gdd + x.gdd, 1);
  // water
  const hold = st.hold * (1 + s.soil * 0.003), use = (4.5 + x.gdd * 0.17 + b.canopy * 0.04) * c.thirst * (b.mulched ? 0.72 : 1)
    * (0.34 + 0.66 * Math.min(1, b.water / 60)) * (b.old || b.age > 6 ? 0.85 : 1); // thirsty vines close their pores, old ones reach deeper
  b.water = clamp(b.water + (x.rain - use) * (100 / hold) * 0.62, 0, 100);
  const dry = b.water < 18 ? (18 - b.water) / 18 : 0;
  // leaves
  const k = stageOf(b);
  if (k >= 1) {
    const push = (k <= 4 ? 8.2 : 1.4) * clamp(x.gdd / 32, 0.15, 1.5) * (0.62 + vigour(s) * 0.85) * (1 - dry * 0.7);
    b.canopy = clamp(b.canopy + push * (1 - b.canopy / 112), 0, 100);
  }
  // mildews and rot
  mould(s, b, g, x, st);
  // stage changes worth knowing about
  if (before < 1 && k >= 1) news.push({ t: 'bud', b: b.id });
  if (before < 3 && k >= 3) { news.push({ t: 'flower', b: b.id }); if (bearing(b)) s.flw ??= s.week; }
  if (k === 3 && bearing(b)) {
    // cold, wet weather in flower means fewer berries
    const hit = clamp((16.2 - x.temp) * 0.045, 0, 0.2) + clamp((x.rain - 11) * 0.008, 0, 0.2);
    b.set = clamp(b.set - hit, 0.45, 1);
  }
  if (before < 5 && k >= 5) { b.oe = R.sugar.start; b.ta = R.acid.start * g.acid; if (bearing(b)) news.push({ t: 'veraison', b: b.id }); }
  if (k >= 5 && bearing(b)) ripen(s, b, g, x, dry, news, before);
}

export const growOne = (s, b, x) => grow(s, b, x, []); // for looking ahead on a copy
export function leafPower(b) {
  const c = b.canopy, lo = R.canopy.idealLow, hi = R.canopy.idealHigh;
  const shape = c < lo ? 0.55 + 0.45 * c / lo : c > hi ? 1 - (c - hi) / 100 * 0.55 : 1;
  return shape * (1 - clamp(b.dm - 12, 0, 88) / 150) * (1 - clamp(b.pm - 12, 0, 88) / 170);
}
// Ripening is part warmth and part time: a hot August speeds it up, but cannot replace the weeks.
export const ripening = x => x.gdd * R.ripening.warmth + R.ripening.time * clamp((x.temp - 5) / 8, 0, 1);
// how ripe a well-kept, normally cropped block would get in this weather by the end of October
export function wouldRipen(weeks, grape) {
  const g = GRAPES[grape]; let sum = 0, ripe = 0;
  for (const x of weeks) { sum += x.gdd; if (sum >= g.ve) ripe += ripening(x) / (g.ripe - g.ve) * 0.72 * (0.62 + 0.38 * clamp(x.sun / 7, 0.45, 1.35)); }
  return ripe;
}
const openness = b => clamp(1.18 - b.canopy / 160, 0.6, 1.08);

function ripen(s, b, g, x, dry, news, before) {
  const load = cropKg(b) / (R.block.kg * (b.size || 1) * g.yield), span = g.ripe - g.ve;
  const pace = R.prune[b.prune].ripen * lerp(1.1, 0.92, clamp(load, 0, 1.4) / 1.4) * (1 + b.thinned * 0.35);
  const power = leafPower(b) * pace * (1 - dry * 0.45);
  const sunny = clamp(x.sun / 7, 0.45, 1.35), go = ripening(x);
  b.oe = clamp(b.oe + go * R.sugar.perGdd * power * (170 / span) * 1.12 * (1 - Math.pow(b.oe / (g.oeMax + 12), 4)) - clamp(x.rain - 22, 0, 40) * 0.045, 30, 135);
  // a dry, breezy week late in the year shrivels ripe berries and concentrates them
  if (b.ripe > 1 && x.rain < 8) b.oe += 1.6 + (b.bo > 12 ? 3.2 : 0);
  b.ta = R.acid.floor + (b.ta - R.acid.floor) * Math.exp(-R.acid.k * go * (170 / span) * (0.75 + 0.25 * x.temp / 14));
  b.ripe += go / span * pace * (0.62 + 0.38 * sunny) * openness(b) * (0.7 + 0.3 * leafPower(b));
  // birds and wasps
  if (b.oe > 58) {
    const eat = 0.028 * (s.kit.nets ? 0.15 : 1) * (s.critters.kestrel ? 0.5 : 1) * (s.radio === s.year && s.week < (s.radioUntil || 0) ? 0.4 : 1);
    b.birds = clamp(b.birds + eat * (1 + (b.oe - 58) / 60), 0, 0.7);
  }
  if (before < 6 && stageOf(b) >= 6) news.push({ t: 'ripe', b: b.id });
}

function mould(s, b, g, x, st) {
  const breeze = 1 - st.wind * 0.35, leafy = 0.35 + b.canopy / 85, helpers = (s.critters.ladybird ? 0.93 : 1) * (s.kit.hotel ? 0.94 : 1);
  const wet = clamp(x.rain / 16, 0, 1.9), k = stageOf(b);
  if (k >= 2) {
    const downyT = clamp((x.temp - 10) / 6, 0, 1), press = wet * downyT * leafy * breeze * (1 - g.rDM) * (1 - b.protD) * helpers;
    b.dm = clamp(b.dm * (x.rain < 6 ? 0.93 : 1) + press * (3 + b.dm * 0.55) * (1 - b.dm / 100), 0, 100);
    const mild = Math.exp(-Math.pow((x.temp - 20.5) / 6, 2)), close = clamp(1.15 - x.rain / 40, 0.3, 1.1);
    const pp = mild * close * leafy * (1 - st.wind * 0.2) * (1 - g.rPM) * (1 - b.protP) * helpers;
    b.pm = clamp(b.pm * 0.97 + pp * (2.4 + b.pm * 0.4) * (1 - b.pm / 100), 0, 100);
  }
  if (k >= 5) {
    const sweet = clamp((b.oe - 50) / 40, 0.1, 1.2), moth = s.critters.bat ? 0.8 : 1;
    const press = clamp(x.rain / 13, 0, 2.4) * leafy * breeze * (1 - g.rBO) * (1 - b.protB) * sweet * moth;
    b.bo = clamp(b.bo * (x.rain < 6 ? 0.9 : 1) + press * (2.4 + b.bo * 0.42) * (1 - b.bo / 100) + b.birds * 1.5, 0, 100);
  }
  const fade = R.sprayFade + x.rain * R.sprayWash;
  b.protD = Math.max(0, b.protD - fade); b.protP = Math.max(0, b.protP - fade); b.protB = Math.max(0, b.protB - fade);
}

function hail(s, x, news) {
  const hit = s.blocks.filter(b => b.grape && !b.picked && stageOf(b) >= 2); if (s.perk?.hail) x = { ...x, hail: round(x.hail * s.perk.hail, 2) };
  if (!hit.length) return;
  for (const b of hit) { b.frost = 1 - (1 - b.frost) * (1 - x.hail); b.canopy *= 1 - x.hail * 0.5; if (stageOf(b) >= 4) b.bo = clamp(b.bo + x.hail * 22); }
  note(s, 'hail', `Hail on ${dateOf(s).label} took ${Math.round(x.hail * 100)} % of the crop in ten minutes.`, 'We lost part of the crop to hail in ten minutes. What you are tasting is what was tough enough to stay.', { romance: 2, precise: 1, humour: 0 });
  news.push({ t: 'hail', n: x.hail });
}
function heat(s, x, news) {
  for (const b of s.blocks) if (b.grape && !b.picked && stageOf(b) >= 4) {
    b.burnt = s.year;
    if (b.canopy < 38) { const loss = clamp((38 - b.canopy) / 100, 0, 0.3); b.burn = loss; }
  }
  note(s, 'heat', `A heatwave in ${dateOf(s).name}, ${x.temp.toFixed(1)} degrees on average.`, 'There was a week so hot the cat refused to stand up. You can taste the sun in it.', { romance: 1, precise: 1, humour: 2 });
  news.push({ t: 'heat', bare: s.blocks.filter(b => b.burn > 0).length });
}
export function note(s, key, text, story, appeal) { s.log.push({ week: s.week, key, text, story, appeal, year: s.year }); }

// ---------- work ----------
export const WORK = {
  leaf:  { name: 'Pull leaves', hands: 1, cost: 0 },
  thin:  { name: 'Drop fruit', hands: 1, cost: 0 },
  mulch: { name: 'Mulch the rows', hands: 2, cost: 0 },
  water: { name: 'Water', hands: 1, cost: 0 },
  ...Object.fromEntries(Object.entries(R.spray).map(([k, v]) => [k, { name: v.label, hands: 1, cost: v.cost, spray: true }])),
};
export function canWork(s, id, act) {
  const b = s.blocks[id], w = WORK[act], k = stageOf(b);
  if (s.phase !== 'season') return 'Only in the growing season.';
  if (!b.grape) return 'Nothing grows here yet.';
  if (b.picked) return 'Already picked.';
  if (s.hands < w.hands) return 'No hands left this week.';
  if (w.cost && s.money < w.cost) return 'Not enough money.';
  if (act === 'leaf' && b.canopy < 30) return 'There are hardly any leaves to spare.';
  if (act === 'thin') {
    if (!bearing(b)) return 'These vines are too young to carry fruit.';
    if (k < 4 || k > 5) return 'You drop fruit between flowering and full colour.';
    if (b.thinned) return 'Already thinned this year.';
  }
  if (act === 'mulch' && b.mulched) return 'Already mulched this year.';
  if (act === 'water') { if (!s.kit.tank) return 'You need a rainwater tank.'; if (b.water > 70) return 'The ground is wet enough.'; }
  if (w.spray && k < 1) return 'The vines are still asleep.';
  return null;
}
// what a job does to one block. n: how many blocks share the round, when the whole vineyard is done at once
export function treat(s, b, act, n = 0) {
  if (act === 'leaf') { b.canopy = Math.max(18, b.canopy - R.canopy.leafWork); b.leafed++; }
  if (act === 'thin') { b.thinned = 0.28; }
  if (act === 'mulch') { b.mulched = true; s.soil = clamp(s.soil + R.soil.mulch * (n ? 1.6 / n : 1) * (1 - s.soil / R.soil.fade)); }
  if (act === 'water') { b.water = clamp(b.water + 38); b.watered++; }
  if (R.spray[act]) {
    const p = R.spray[act], add = (a, v) => 1 - (1 - a) * (1 - v);
    b.protD = add(b.protD, p.dm); b.protP = add(b.protP, p.pm); b.protB = add(b.protB, p.bo);
    if (act === 'sulphur') { b.pm *= 0.6; s.natural.sulphur++; }
    if (act === 'copper') { b.dm *= 0.7; s.natural.copper = (s.natural.copper || 0) + 1; }
    if (act === 'whey') b.pm *= 0.75;
    if (act === 'willow') b.dm *= 0.78;
    s.soil = clamp(s.soil + p.soil / 2.5 * (n ? 2 / n : 1), 5, 98);
    if (!s.log.some(l => l.key === act)) note(s, act, `${p.label} on the vines from ${dateOf(s).label}.`,
      { horsetail: 'We spray with tea. Actual tea, from horsetail that grows in the ditch.', willow: 'The only medicine these vines had was willow bark. Same as aspirin, if you think about it.', whey: 'The dairy down the road gives us whey for the mildew. The vines smell like a cheese shop for a day.', sulphur: 'We used some sulphur this year. I would rather say so.', copper: 'A little copper against the downy mildew, a few kilos a hectare. It is allowed, and I would rather it was not needed.' }[act],
      act === 'sulphur' || act === 'copper' ? { romance: 0, precise: 3, humour: 0, nature: -1 } : { romance: 1, precise: 1, humour: 2, nature: 3 });
  }
}
export function work(s, id, act) {
  const why = canWork(s, id, act); if (why) return why;
  const b = s.blocks[id], w = WORK[act];
  s.hands -= w.hands; if (w.cost) spend(s, w.cost, 'Sprays and teas');
  treat(s, b, act);
  return null;
}

// ---------- scheduled happenings ----------
// Each has when(s) and a set of answers. The effects are plain and shown to the player.
export const HAPPENINGS = {
  deer: {
    title: 'Someone ate the salad', art: 'deer', weeks: [5, 8], every: 0.45,
    when: s => !s.kit.fence && s.blocks.some(b => b.grape && stageOf(b) >= 1),
    text: 'Three roe deer stand in the rows at dawn, chewing the new shoots like it is a hotel breakfast.',
    fact: 'Roe deer love young vine shoots. Swedish growers fence, or they feed deer.',
    choices: s => [
      { id: 'fence', label: 'Put up a fence', cost: 6000, tip: '6 000 kr. The deer never get in again.' },
      { id: 'soap', label: 'Hang bars of soap', hands: 1, tip: '1 hand. They take 4 % of the shoots and lose interest.' },
      { id: 'share', label: 'Let them have breakfast', tip: 'Lose 15 % of the shoots. They will tell their friends.' },
    ],
    run: (s, c) => {
      if (c === 'fence') { s.kit.fence = 1; return 'The deer look at the fence, then at you. Something has ended between you.'; }
      const loss = c === 'soap' ? 0.04 : 0.15;
      for (const b of s.blocks) if (b.grape) { b.frost = 1 - (1 - b.frost) * (1 - loss); b.canopy *= 1 - loss; }
      note(s, 'deer', 'Roe deer in the rows in spring.', c === 'soap' ? 'If the wine smells faintly of lavender, that is the soap we hung up for the deer. I am joking. Mostly.' : 'We share with the deer. They take fifteen per cent, which is less than most distributors.', { humour: 3, romance: 1, nature: 1 });
      return c === 'soap' ? 'The vineyard smells of lavender. The deer take a few shoots and leave a poor review.' : 'They eat politely and leave. You counted: about one shoot in seven.';
    },
  },
  volunteers: {
    title: 'Two students and a tent', art: 'tent', weeks: [9, 12],
    when: () => true,
    text: 'Milo and Jonna study in Alnarp and want to learn viticulture. They have a tent, a guitar and enormous appetites.',
    fact: 'The Swedish University of Agricultural Sciences in Alnarp has run its own trial vineyard work.',
    choices: () => [
      { id: 'yes', label: 'Feed them', cost: 1800, tip: '1 800 kr in pasta. One more hand a week for six weeks.' },
      { id: 'no', label: 'Wish them luck', tip: 'Nothing happens, quietly.' },
    ],
    run: (s, c) => { if (c === 'no') return 'They cycle on. For a week you hear a guitar that is not there.'; s.helpers = 6; return 'They pitch the tent by the apple tree. By evening they have named every row.'; },
  },
  midsummer: {
    title: 'Midsummer', art: 'pole', weeks: [11, 11],
    when: () => true, every: true,
    text: 'The whole village wants to dance somewhere. They are looking at your lawn. It is, of course, starting to rain.',
    fact: 'Vines often flower in southern Sweden right around now or a little after. Growers cross their fingers for a dry week.',
    choices: () => [
      { id: 'host', label: 'Raise the pole here', cost: 1500, hands: 1, tip: '1 500 kr and 1 hand. The village likes you: +4 reputation.' },
      { id: 'work', label: 'Work through it', tip: 'Gain 2 hands. The herring goes uneaten.' },
    ],
    run: (s, c) => {
      if (c === 'work') { s.hands = Math.min(R.hands.cap, s.hands + 2); return 'You tie up shoots while someone, far away, is a small frog.'; }
      fame(s, 4);
      note(s, 'midsummer', 'The village danced here at Midsummer, in the rain.', 'The whole village danced between these rows at Midsummer. In the rain, naturally.', { romance: 3, humour: 1 });
      return 'Forty people hop like frogs around your lawn. Nobody mentions the rain. +4 reputation.';
    },
  },
  neighbour: {
    title: 'Drift', art: 'tractor', weeks: [8, 14],
    when: s => s.siteId !== 'gotland',
    text: 'Your neighbour Evert is spraying his rapeseed field, and the wind is coming your way. He waves cheerfully.',
    fact: 'Spray drift is a real worry for organic growers with conventional neighbours. Hedges help.',
    choices: () => [
      { id: 'coffee', label: 'Walk over with coffee', hands: 1, tip: '1 hand. Evert agrees to text you first from now on.' },
      { id: 'hedge', label: 'Plant a hedge', cost: 3200, tip: '3 200 kr. Shelter, birds, +4 living soil.' },
      { id: 'glare', label: 'Glare from a distance', tip: 'Costs nothing. −5 living soil.' },
    ],
    run: (s, c) => {
      if (c === 'coffee') { fame(s, 2); note(s, 'evert', 'Evert next door now texts before he sprays.', 'My neighbour Evert farms the ordinary way. We solved it with coffee and cinnamon buns.', { romance: 2, humour: 2, nature: 1 }); return 'It turns out Evert has wanted to ask about the grapes for years. +2 reputation.'; }
      if (c === 'hedge') { s.soil = clamp(s.soil + 4); s.kit.hedge = 1; return 'Hawthorn, sloe and dog rose. In two years it will be full of birds. +4 living soil.'; }
      s.soil = clamp(s.soil - 5); return 'Your glare is excellent. The drift arrives anyway. −5 living soil.';
    },
  },
  horn: {
    title: 'The moon man', art: 'horn', weeks: [3, 10],
    when: () => true,
    text: 'Folke arrives with a cow horn full of manure. Bury it at the right moon, he says, and your soil will sing.',
    fact: 'This is biodynamics. Trials struggle to find any effect from the horn itself, but the compost and attention that come with it do help soil.',
    choices: () => [
      { id: 'bury', label: 'Bury the horn', hands: 1, tip: '1 hand. A very small amount of manure: +1 living soil. A very good story.' },
      { id: 'compost', label: 'Ask for the manure instead', cost: 900, tip: '900 kr for a trailer-load. +5 living soil.' },
      { id: 'no', label: 'Thank him kindly', tip: 'He leaves a moon calendar anyway.' },
    ],
    run: (s, c) => {
      if (c === 'bury') { s.soil = clamp(s.soil + 1); note(s, 'horn', 'A cow horn is buried under row three.', 'There is a cow horn buried under row three. I do not know if it works. The wine does not seem to mind.', { romance: 3, humour: 2, precise: -2, nature: 2 }); return 'You bury it at dusk. The moon looks on without comment. +1 living soil.'; }
      if (c === 'compost') { s.soil = clamp(s.soil + 5); return 'Folke sighs, then laughs, then reverses the trailer in. +5 living soil.'; }
      return 'Tonight is, apparently, a root day.';
    },
  },
  birds: {
    title: 'The starlings have noticed', art: 'bird', weeks: [19, 25], every: true,
    when: s => !s.kit.nets && s.blocks.some(b => bearing(b) && !b.picked && b.oe > 55),
    text: 'A black cloud folds over the hill and lands, chattering, in your ripest row.',
    fact: 'Starlings can strip a small vineyard in days. Nets are the only thing that reliably works.',
    choices: s => [
      { id: 'nets', label: 'Buy nets now', cost: SHOP.nets.cost + 1500, tip: '10 500 kr in a hurry. Cuts losses by 85 %, every year.' },
      { id: 'radio', label: 'Play the radio at them', hands: 1, tip: '1 hand. Less than half the losses for three weeks, until they learn the songs.' },
      { id: 'pay', label: 'Call it rent', tip: 'About 3 % of the crop a week, and rising.' },
    ],
    run: (s, c) => {
      if (c === 'nets') { s.kit.nets = 1; return 'It takes all day and the language is terrible, but the rows are wrapped.'; }
      if (c === 'radio') { s.radio = s.year; s.radioUntil = s.week + 4; note(s, 'radio', 'Schlager on full volume in the vineyard, for the starlings.', 'These grapes listened to three weeks of schlager. It was for the starlings, but I think it helped.', { humour: 3, romance: 1 }); return 'Forty years of Melodifestivalen roll out over the hill. The starlings leave. So does Korken.'; }
      return 'You sit on the step and watch them eat. They are, you admit, very well organised.';
    },
  },
  crayfish: {
    title: 'Paper lanterns', art: 'lantern', weeks: [19, 20],
    when: s => s.year > 1,
    text: 'August. Someone has hung moon-faced paper lanterns in your apple tree. A crayfish party is happening to you.',
    fact: 'Crayfish, dill and crown cheese want high acid and no oak. Dry Solaris or a crisp sparkling does it.',
    choices: () => [
      { id: 'invite', label: 'Invite your buyers', cost: 2600, tip: '2 600 kr. Every buyer you know warms up a little.' },
      { id: 'small', label: 'Keep it to the neighbours', tip: 'Quiet evening. +1 reputation.' },
    ],
    run: (s, c) => {
      if (c === 'small') { fame(s, 1); return 'Six people, one song sheet, too much dill. Perfect.'; }
      for (const id in s.buyers) if (s.buyers[id].met) s.buyers[id].hearts = clamp((s.buyers[id].hearts || 0) + 0.5, 0, 5);
      return 'By midnight a sommelier and a pizza baker are singing in harmony. Everyone you know likes you half a heart more.';
    },
  },
  journalist: {
    title: 'The paper is here', art: 'journalist', weeks: [14, 22],
    when: s => s.year > 1,
    text: 'A reporter from the local paper asks what makes a wine natural.',
    fact: 'There is no protected legal definition. The French label Vin Méthode Nature asks for organic grapes picked by hand, wild yeast, and less than 30 mg of sulphites per litre.',
    choices: () => [
      { id: 'true', label: '“Organic grapes, wild yeast, little or no sulphur. No legal definition.”', tip: 'Precise.' },
      { id: 'zero', label: '“It means there are no sulphites in it at all.”', tip: 'Punchy.' },
      { id: 'health', label: '“It means no hangover.”', tip: 'Popular.' },
    ],
    run: (s, c) => {
      if (c === 'true') { fame(s, 6); return 'A careful, warm article. Two chefs cut it out. +6 reputation.'; }
      if (c === 'zero') { fame(s, 1); return 'A chemist writes in to explain that yeast makes a little sulphite all by itself. +1 reputation.'; }
      fame(s, -4); return 'Half the town tests the claim that weekend. −4 reputation. Also, a headache.';
    },
  },
  school: {
    title: 'Class 3B', art: 'school', weeks: [22, 24],
    when: s => s.blocks.some(b => bearing(b) && !b.picked && b.oe > 60),
    text: 'Twenty-two eight-year-olds are here to learn where grapes come from. One is already up the apple tree.',
    fact: 'Wine grapes taste far sweeter than table grapes: over 200 grams of sugar per litre of juice when ripe.',
    choices: () => [
      { id: 'pick', label: 'Let them help pick', tip: 'They pick one block for you, free, any week this autumn. First they eat 3 % of everything.' },
      { id: 'taste', label: 'Teach them to taste', hands: 1, tip: '1 hand. +3 reputation. Their parents drink wine.' },
    ],
    run: (s, c) => { if (c === 'pick') { s.classPick = 1; for (const b of s.blocks) if (bearing(b)) b.birds = clamp(b.birds + 0.03, 0, 0.9); return 'Purple hands, purple faces, one purple teacher. They are coming back to pick a whole block.'; } fame(s, 3); return '“This one tastes like a sour bear,” says a boy named Hugo, and he is right. +3 reputation.'; },
  },
  lights: {
    title: 'Green sky', art: 'aurora', weeks: [26, 28],
    when: s => s.weather[s.week].rain < 12,
    text: 'A clear October night. You step out to check the last rows, and the whole northern sky is moving.',
    fact: 'Strong solar storms push the aurora down over southern Sweden a few nights in an active year.',
    choices: () => [{ id: 'look', label: 'Stand there a while', tip: 'There is nothing to win. +1 hand, because you slept well.' }],
    run: s => { s.hands = Math.min(R.hands.cap, s.hands + 1); note(s, 'aurora', 'Northern lights over the last week of harvest.', 'The last rows were picked under northern lights. I did not plan that.', { romance: 4 }); return 'Nobody says anything. Korken sits on your foot.'; },
  },
  bees: {
    title: 'A humming post', art: 'bees', weeks: [7, 11],
    when: s => s.cover === 'meadow' || s.cover === 'clover',
    text: 'A swarm of honey bees has settled on the end post of row two. It sounds like a small engine thinking.',
    fact: 'Vines pollinate themselves, so they do not need bees. Bees need flowers, and you have those.',
    choices: () => [
      { id: 'keeper', label: 'Call the beekeeper', tip: 'She is thrilled. +2 reputation and a jar of honey.' },
      { id: 'hive', label: 'Give them a hive', cost: 1900, tip: '1 900 kr. +3 living soil, and honey to sell on farm days.' },
    ],
    run: (s, c) => { if (c === 'hive') { s.kit.hive = 1; s.soil = clamp(s.soil + 3); return 'They move in within the hour, like people who have been waiting for the keys.'; } fame(s, 2); return 'She shakes them into a box with her bare hands, and tells everyone about your flowers. +2 reputation.'; },
  },
};

const here = (s, h) => (h.land || 'se') === (site(s).land || 'se');
function planEvents(s) {
  const r = stream(s.seed, 'events', s.year), plan = []; for (const k in HAPPENINGS_EU) HAPPENINGS[k] ??= HAPPENINGS_EU[k];
  for (const [id, h] of Object.entries(HAPPENINGS)) if (h.every && here(s, h)) { const week = r.int(...h.weeks); if (h.every === true || stream(s.seed, 'every', id, s.year)() < h.every) plan.push({ id, week }); }
  const pool = r.shuffle(Object.keys(HAPPENINGS).filter(id => !HAPPENINGS[id].every && here(s, HAPPENINGS[id]) && !s.used.includes(id)));
  // about four visits to a season, frost nights not counted. More than that and people stop reading
  const n = clamp(4 - plan.length, 1, 3);
  for (const id of pool.slice(0, n)) plan.push({ id, week: r.int(...HAPPENINGS[id].weeks) });
  s.plan = plan.sort((a, b) => a.week - b.week);
}
function scheduled(s) {
  for (const p of s.plan) {
    const h = HAPPENINGS[p.id];
    if (p.done || s.week < p.week || s.week > h.weeks[1] + 1 || !h.when(s)) continue;
    p.done = true; if (!h.every) s.used.push(p.id);
    s.pending = { type: 'happening', id: p.id }; return;
  }
}
export function answer(s, choice) {
  const p = s.pending; if (!p) return '';
  if (p.type === 'frost') return frostNight(s, p, choice);
  const h = HAPPENINGS[p.id], c = h.choices(s).find(x => x.id === choice);
  if ((c.cost && c.cost > s.money) || (c.hands || 0) > s.hands || c.no) return null;
  if (c.cost) spend(s, c.cost, h.title); if (c.hands) s.hands -= c.hands;
  s.pending = null;
  return h.run(s, choice);
}
function frostNight(s, p, choice) {
  const [mode, n] = String(choice).split(':'), vul = p.blocks.map(id => s.blocks[id]);
  // candles go to the blocks with the most to lose first
  const order = [...vul].sort((a, b) => cropAge(b) - cropAge(a));
  const lit = mode === 'candles' ? order.slice(0, +n) : [];
  if (mode === 'candles') { if (s.money < lit.length * R.frost.candleCost) return null; spend(s, lit.length * R.frost.candleCost, 'Frost candles'); }
  if (mode === 'fire') { if (s.hands < R.frost.fireHands) return null; s.hands -= R.frost.fireHands; }
  let lost = 0, full = 0;
  for (const b of vul) {
    const save = lit.includes(b) ? R.frost.candleSaves : mode === 'fire' ? R.frost.fireSaves : 0, hit = p.hurt * (1 - save) * (b.plot?.cold || 1);
    lost += hit * cropAge(b); full += cropAge(b);
    b.frost = 1 - (1 - b.frost) * (1 - hit); b.canopy *= 1 - hit * 0.7;
  }
  const pc = full ? Math.round(lost / full * 100) : 0;
  const d = dateOf(s).label;
  if (lit.length) note(s, 'candles', `Frost candles in the rows on the night of ${d}, ${String(p.low).replace('-', '−')} °C.`, `On the night of ${d} it was ${String(p.low).replace('-', 'minus ')} degrees and we stood in the rows with a hundred candles. This is what we saved.`, { romance: 4, precise: 2, nature: 1 });
  else if (pc) note(s, 'frost', `Frost on ${d}, ${String(p.low).replace('-', '−')} °C. About ${pc} % of the crop lost.`, `Frost took ${pc} per cent on ${d}. Fewer grapes, but the ones left had the vine to themselves.`, { romance: 2, precise: 3 });
  s.pending = null;
  return { pc, young: !full, lit: lit.length, mode };
}

// ---------- harvest ----------
export const readyToPick = b => bearing(b) && !b.picked && stageOf(b) >= 5 && b.oe >= 55;
export function pickWays(s) {
  return [
    ...(s.classPick ? [{ id: 'class', label: 'Send in class 3B', hands: 0, cost: 0, no: '' }] : []),
    { id: 'hands', label: 'Pick it yourself', hands: 3, cost: 0, no: s.hands < 3 ? 'Needs 3 hands' : '' },
    { id: 'friends', label: 'Call your friends', hands: 0, cost: 800, no: s.friendsPick < 1 ? 'You have used up this year\'s favours' : s.money < 800 ? 'Not enough money' : '' },
    { id: 'crew', label: 'Hire a crew', hands: 0, cost: R.money.crewPick, no: s.money < R.money.crewPick ? 'Not enough money' : '' },
  ];
}
// one block on one day, as short as it can be written: week, sugar, acid, ripeness, rot, mildew, kilos
const berry = (b, week) => [week, round(b.oe), round(b.ta, 1), round(b.ripe, 2), round(b.bo / 100, 3), round(clamp((b.dm + b.pm) / 200, 0, 1), 3), round(cropKg(b))];
// the weeks on either side of picking day, in the weather that really came
function otherDays(s, b) {
  const out = [...(b.trail || [])], c = { ...s, blocks: [JSON.parse(JSON.stringify(b))], log: [] }, cb = c.blocks[0];
  for (let k = 1; k <= 2 && s.week + k < R.weeks; k++) { const x = s.weather[s.week + k]; c.week = s.week + k; grow(c, cb, x, []); if (x.hail) hail(c, x, []); out.push(berry(cb, c.week)); }
  return out;
}
// strict sorting: the rot itself, some good berries stuck to it, and a few false alarms
export const sortLoss = b => { const rot = b.bo / 100; return clamp(rot * 1.2 + Math.min(0.03, rot), 0, 0.8); };
export function pick(s, id, way, strict) {
  const b = s.blocks[id], w = pickWays(s).find(x => x.id === way);
  if (!readyToPick(b) || w.no) return null;
  s.hands -= w.hands; if (w.cost) spend(s, w.cost, way === 'crew' ? 'Hired pickers' : 'Lunch for friends');
  if (way === 'class') { s.classPick = 0; note(s, 'class', 'Class 3B picked a whole block.', 'Twenty-two eight-year-olds picked this. We counted the grapes, and then the children.', { romance: 2, humour: 3 }); }
  if (way === 'friends') { s.friendsPick--; if (!s.log.some(l => l.key === 'friends')) note(s, 'friends', 'Friends came to pick.', 'All of this was picked by friends who were paid in soup.', { romance: 2, humour: 2 }); }
  const kg0 = cropKg(b), rot = b.bo / 100, loss = strict ? sortLoss(b) * (s.perk?.sort || 1) : 0;
  const g = GRAPES[b.grape], alts = otherDays(s, b);
  const batch = {
    grape: b.grape, block: id, week: s.week, date: dateOf(s).label, kg: round(kg0 * (1 - loss)), oe: round(b.oe), ta: round(b.ta, 1), ripe: round(b.ripe, 2),
    rot: round(strict ? rot * 0.12 : rot, 3), mildew: round(clamp((b.dm + b.pm) / 200, 0, 1), 3), old: !!b.old, age: b.age, prune: b.prune, thinned: !!b.thinned,
    lost: round(kg0 * loss), name: g.name, wet: round(((s.weather[s.week]?.rain || 0) + (s.weather[s.week - 1]?.rain || 0)) / 2, 1), rot0: round(rot, 3), strict: !!strict, alts, ...(b.plot?.more ? { more: b.plot.more } : {}),
  };
  b.picked = true;
  return batch;
}
export function tasteBerry(s, b) {
  const g = GRAPES[b.grape], r = b.ripe;
  const flavours = r < 0.55 ? g.fresh : r < 1.12 ? g.ripeT : g.over;
  const pips = r < 0.45 ? 'The pips are green and bitter.' : r < 0.75 ? 'The pips are turning brown.' : r < 1.12 ? 'The pips are brown and crunch like nuts.' : 'The skins are soft and starting to wrinkle.';
  return { flavours, pips, alc: R.oeToAlc(b.oe), word: r < 0.5 ? 'green' : r < 0.78 ? 'fresh' : r < 1.12 ? 'ripe' : r < 1.4 ? 'very ripe' : 'overripe' };
}
// What one more week would probably do, from the forecast the player also sees.
export function guessAhead(s, b, weeks) {
  const c = { ...s }, cb = JSON.parse(JSON.stringify(b)), st = site(s);
  for (let k = 1; k <= weeks; k++) { const f = forecast(s, k); if (!f) return null; grow(c, cb, { ...s.weather[s.week], temp: f.temp, rain: f.rain, night: f.night, sun: s.weather[s.week + k].sun, gdd: gddOf(f.temp, st), hail: 0 }, []); }
  return cb;
}
export function ifYouWait(s, b) {
  const cb = guessAhead(s, b, 1); if (!cb) return null;
  const kg0 = cropKg(b);
  return { oe: round(cb.oe - b.oe), ta: round(cb.ta - b.ta, 1), ripe: cb.ripe - b.ripe, rot: round(cb.bo - b.bo), kg: round(cropKg(cb) - kg0) };
}

// ---------- end of season ----------
export function endSeason(s) {
  const left = s.blocks.filter(b => bearing(b) && !b.picked);
  s.history.push({
    year: calendar(s), word: vintageWord(s.vintage), warm: round(s.vintage.warm, 2), damp: round(s.vintage.damp, 2),
    gdd: Math.round(s.weather.reduce((a, x) => a + x.gdd, 0)), rain: Math.round(s.weather.reduce((a, x) => a + x.rain, 0)),
    strip: s.weather.map(x => [x.temp, x.rain]), log: s.log.map(l => l.text), left: left.length, sulphur: s.natural.sulphur,
  });
  (s.stories ??= {})[calendar(s)] = s.log.map(({ key, text, story, appeal }) => ({ key, text, story, appeal }));
  const moved = [];
  const k = s.soil, gentle = s.natural.sulphur === 0 && !s.natural.copper, st = site(s);
  const green = s.cover === 'clover' || s.cover === 'meadow', test = {
    mantis: k > 40 && green, bee: green || !!s.kit.hive, owl: k > 48, stork: k > 45,
    worm: k > 40, ladybird: k > 35 && (s.cover === 'clover' || s.cover === 'meadow'), bumblebee: s.cover === 'meadow',
    hedgehog: k > 48 && gentle, bat: k > 52, kestrel: !!s.kit.kestrel && k > 45, lizard: k > 45 && st.drain > 0.7,
    toad: k > 50 && (!!s.kit.tank || st.drain < 0.55), lapwing: k > 60, glowworm: k > 66 && gentle, orchid: k > 75,
  };
  for (const id in test) if (test[id] && critterHere(id, st.land || 'se') && !s.critters[id] && moved.length < 2) { s.critters[id] = calendar(s); moved.push(id); if (s.road) (s.road.zoo ??= {})[id] ??= s.siteId; }
  if (left.length) for (const b of left) b.picked = true;
  s.movedIn = moved;
  return { moved, left };
}
export function yearlyCosts(s) {
  spend(s, R.money.yearly, 'Lease, insurance and diesel');
  spend(s, R.money.perBlock * s.blocks.filter(b => b.grape).length, 'Upkeep of the vines');
  if (s.loan && s.money > s.loan + 30000) { spend(s, s.loan, 'Loan paid back'); s.loan = 0; }
}
export const broke = s => s.money < 0;
export { kr };
