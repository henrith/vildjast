// The season as a handful of decisions. The vines decide when a chapter ends, the weekly engine underneath is the same as ever,
// and a job covers the whole vineyard instead of one block one week at a time.
import { R, clamp, round, stream } from './rules.js';
import { GRAPES } from './world.js';
import * as Sim from './sim.js';

export const CHAPTERS = [
  { name: 'Spring', until: 'the first flowers', line: 'Buds, frost and the first green metres.' },
  { name: 'Flowering', until: 'the berries have set and swollen', line: 'These weeks decide how much there will be. Mildew likes them too.' },
  { name: 'High summer', until: 'the first berry changes colour', line: 'The vine builds its factory. You keep the windows open.' },
  { name: 'Colouring', until: 'something is worth picking', line: 'Sugar in, acid out. The birds have seen it.' },
  { name: 'Harvest', until: 'the last basket', line: 'One week at a time now. Taste, wait, or pick.' },
];
const vines = s => s.blocks.filter(b => b.grape && !b.sold && !b.picked);
const crop = s => vines(s).filter(Sim.bearing);
export const jobHands = s => Math.max(1, Math.ceil(vines(s).length / R.chapter.perJob));
export const allIn = s => s.phase === 'season' && s.week > 0 && !crop(s).length;

// where the year is, read off the vines themselves, so an older saved season simply falls into place
// a chapter that is over stays over, even if the vines disagree with each other
export const chapterNow = s => Math.max(reading(s), s.jobs?.year === s.year ? s.jobs.ch : 0);
function reading(s) {
  const c = crop(s); if (!c.length) return s.week < 12 ? 0 : s.week < 18 ? 2 : 4;
  if (c.some(b => Sim.readyToPick(b) && b.ripe >= R.chapter.pick) || s.week >= R.weeks - 3) return 4;
  const st = Math.max(...c.map(Sim.stageOf)); if (st >= 5) return 3;
  if (st < 3) return 0;
  if (s.flw == null ? st === 3 : s.week - s.flw < R.chapter.flower) return 1;
  // in a short northern summer the berries colour almost at once, so flowering and summer are one chapter
  return Math.min(...c.map(b => GRAPES[b.grape].ve - b.gdd)) > R.chapter.summer ? 2 : 1;
}
export function openChapter(s) {
  const ch = chapterNow(s), old = s.jobs, H = R.chapter; if (old && old.ch === ch && old.year === s.year) return s.jobs;
  const n = vines(s).length;
  if (ch < 4) s.hands = Math.min(H.cap, Math.min(H.carry, old && old.year === s.year ? s.hands : 0) + H.hands + (n > H.perJob ? H.big : 0) + (s.kit.apprentice ? H.apprentice : 0) + (s.helpers > 0 ? H.helpers : 0) + (s.perk?.hands || 0));
  else if (old) s.hands = Math.min(R.hands.cap, s.hands + R.hands.perWeek + (s.perk?.pick || 0));
  if (s.helpers > 0) s.helpers = Math.max(0, s.helpers - 1);
  s.jobs = { ch, year: s.year, from: s.week, on: {}, going: false, tally: { rain: 0, spray: 0, cost: 0, leaf: 0, water: 0, dm: 0, pm: 0, bo: 0, low: 99 }, last: old?.year === s.year ? { ch: old.ch, ...old.tally, on: old.on, from: old.from, to: s.week, hands: old.used || 0 } : null };
  return s.jobs;
}

// ---------- the jobs ----------
// pick: which brew. n: hands. when: chapters it is offered in
export const BREWS = { dm: ['willow', 'horsetail', 'copper'], pm: ['whey', 'sulphur', 'horsetail'] };
export const JOBS = {
  dm:    { name: 'Downy mildew watch', when: [0, 1, 2, 3], brew: 1, line: 'Spray before the rain, as often as the leaves need it.' },
  pm:    { name: 'Powdery mildew watch', when: [0, 1, 2, 3], brew: 1, line: 'For warm, dry spells. The dust that needs no rain.' },
  leaf:  { name: 'Open the leaves', when: [0, 1, 2, 3], line: 'Go back whenever it closes up. Air dries, sun ripens.' },
  mulch: { name: 'Straw under the vines', when: [0, 1, 2], line: 'Holds the water and feeds the worms.' },
  water: { name: 'Water from the tank', when: [1, 2, 3], line: 'Two long drinks at most, and only for thirsty blocks.' },
};
export const jobsFor = s => { const o = Sim.site(s).own, list = Object.entries(JOBS).filter(([k, j]) => j.when.includes(s.jobs.ch) && (k !== 'water' || s.kit.tank) && (k !== 'mulch' || vines(s).some(b => !b.mulched))).map(([k]) => k); if (o && o.when.includes(s.jobs.ch) && s.owned !== s.year) list.push('own'); return list; };
export const jobOf = (s, k) => (k === 'own' ? Sim.site(s).own : JOBS[k]);
export const brewsOf = (s, k) => BREWS[k].filter(b => b !== 'copper' || Sim.site(s).abroad);
export const costOf = (s, k) => { const j = jobOf(s, k); return { hands: j.hands || jobHands(s), money: k === 'own' ? j.cost || 0 : 0 }; };
export const planned = s => Object.keys(s.jobs.on).reduce((a, k) => { const c = costOf(s, k); return { hands: a.hands + c.hands, money: a.money + c.money }; }, { hands: 0, money: 0 });
export function toggle(s, k, brew) {
  const on = s.jobs.on; if (s.jobs.going) return 'The chapter is already running.';
  if (on[k] && (!brew || on[k] === brew)) { delete on[k]; return null; }
  if (on[k]) { on[k] = brew; return null; }
  const c = costOf(s, k), p = planned(s); if (p.hands + c.hands > s.hands) return `That needs ${c.hands} more ${c.hands === 1 ? 'hand' : 'hands'} than you have left.`;
  if (c.money && p.money + c.money > s.money) return 'Not enough money.';
  on[k] = JOBS[k]?.brew ? brew || brewsOf(s, k)[0] : 1; return null;
}
// send everybody out: the hands are spent now, the sprays are paid for as they happen
export function begin(s) {
  if (s.jobs.going || s.jobs.ch > 3) return; const p = planned(s); s.hands -= p.hands; s.jobs.used = p.hands; if (p.money) Sim.spend(s, p.money, jobOf(s, 'own').name); s.jobs.going = true;
  const v = vines(s); if (s.jobs.on.mulch) for (const b of v) if (!b.mulched) Sim.treat(s, b, 'mulch', v.length);
  if (s.jobs.on.own) { s.owned = s.year; Sim.site(s).own.run?.(s, v); }
}
function doJobs(s) {
  const on = s.jobs.on, t = s.jobs.tally, v = vines(s), H = R.chapter;
  for (const k of ['dm', 'pm']) if (on[k]) {
    const guard = k === 'dm' ? 'protD' : 'protP', tough = k === 'dm' ? 'rDM' : 'rPM', need = v.filter(b => Sim.stageOf(b) >= 1 && GRAPES[b.grape][tough] < 0.93 && b[guard] < H.spray), cost = R.spray[on[k]].cost;
    if (!need.length || s.money < cost * need.length) continue;
    for (const b of need) Sim.treat(s, b, on[k], v.length); Sim.spend(s, cost * need.length, 'Sprays and teas'); t.spray++; t.cost += cost * need.length;
  }
  if (on.leaf) { let any = 0; for (const b of v) if (b.canopy > H.leafTo) { Sim.treat(s, b, 'leaf'); any = 1; } t.leaf += any; }
  if (on.water) for (const b of v) if (b.water < H.dry && (b.drinks || 0) < H.waterings) { Sim.treat(s, b, 'water'); b.drinks = (b.drinks || 0) + 1; t.water++; }
}
// one week inside a chapter. Returns why it stopped, or null to keep going
export function week(s) {
  const j = s.jobs || openChapter(s); if (j.ch < 4) begin(s);
  doJobs(s); const news = Sim.step(s), t = j.tally, x = s.weather[s.week], c = crop(s), top = k => Math.round(Math.max(0, ...c.map(b => b[k])));
  t.rain += x.rain; t.low = Math.min(t.low, x.night); for (const k of ['dm', 'pm', 'bo']) t[k] = Math.max(t[k], top(k)); if (x.hail) t.hail = x.hail; if (x.heat) t.heat = 1; t.news = [...(t.news || []), ...news.map(n => n.t)].filter((z, i, a) => a.indexOf(z) === i);
  if (s.pending) return 'pending';
  if (s.week >= R.weeks - 1) return 'end';
  if (chapterNow(s) !== j.ch) return 'chapter';
  return j.ch > 3 ? 'week' : null;
}

// ---------- looking ahead ----------
// The same engine, run forward on what the season usually does here, nudged by a forecast that can be wrong.
export function ahead(s) {
  const st = Sim.site(s), key = [s.year, s.week, s.jobs?.ch, s.kit.station ? 1 : 0].join('|'); if (s.jobs?.view?.key === key) return s.jobs.view;
  const c = { ...s, blocks: JSON.parse(JSON.stringify(s.blocks)), log: [], jobs: s.jobs && { ch: s.jobs.ch, year: s.jobs.year }, pending: null, natural: {}, critters: s.critters }, ch = chapterNow(s), usual = Sim.normals(st); let n = 0, rain = 0, normal = 0, T = 0, T0 = 0, cold = 0;
  while (c.week < R.weeks - 1 && n < 14 && (n === 0 || (chapterNow(c) === ch))) { c.week++; const x = s.weather[c.week], u = usual[c.week]; for (const b of c.blocks) if (b.grape && !b.picked) Sim.growOne(c, b, x); if (c.flw == null && crop(c).some(b => Sim.stageOf(b) >= 3)) c.flw = c.week; n++; rain += x.rain; normal += u.rain; T += x.temp; T0 += u.temp; if (x.night < -0.5 && c.blocks.some(b => { const k = Sim.stageOf(b); return k >= 1 && k <= 3; })) cold++; if (ch > 3) break; }
  const r = stream(s.seed, 'ahead', s.year, ch), sure = s.kit.station || s.perk?.sky ? 0.9 : 0.68, slip = () => (r() < sure ? 0 : r() < 0.5 ? -1 : 1), word = (v, lo, hi) => (v < lo ? 0 : v > hi ? 2 : 1), w = i => clamp(i, 0, 2);
  const wet = w(word(rain / Math.max(1, normal), 0.8, 1.25) + slip()), warm = w(word((T - T0) / n, -0.7, 0.7) + slip());
  // what would happen if nobody did anything, in the weather that is forecast
  const f = { ...s, blocks: JSON.parse(JSON.stringify(s.blocks)), log: [], natural: {} }, risk = { dm: [0, ''], pm: [0, ''], leaf: [0, ''], dry: [99, ''] };
  for (let i = 1; i <= n; i++) { const u = usual[Math.min(s.week + i, R.weeks - 1)], x = { ...s.weather[Math.min(s.week + i, R.weeks - 1)], temp: u.temp + (warm - 1) * 1.1, rain: u.rain * [0.6, 1, 1.45][wet], sun: u.sun, hail: 0, heat: false }; x.gdd = Sim.gddOf(x.temp, st); f.week = s.week + i; for (const b of f.blocks) if (b.grape && !b.picked) { Sim.growOne(f, b, x); const nm = GRAPES[b.grape].name; if (b.dm > risk.dm[0]) risk.dm = [b.dm, nm]; if (b.pm > risk.pm[0]) risk.pm = [b.pm, nm]; if (b.canopy > risk.leaf[0]) risk.leaf = [b.canopy, nm]; if (b.water < risk.dry[0]) risk.dry = [b.water, nm]; } }
  const view = { key, weeks: n, wet, warm, cold: cold > 0 !== (r() > sure + 0.08 && ch === 0) ? Math.max(1, cold) : 0, sure: Math.round(sure * 100), risk: Object.fromEntries(Object.entries(risk).map(([k, [v, g]]) => [k, [Math.round(v), g]])) };
  if (s.jobs) s.jobs.view = view; return view;
}
export const level = (k, v) => (k === 'dry' ? (v < 14 ? 2 : v < 30 ? 1 : 0) : k === 'leaf' ? (v > 84 ? 2 : v > 70 ? 1 : 0) : v > 24 ? 2 : v > 10 ? 1 : 0);
export { crop, vines };
