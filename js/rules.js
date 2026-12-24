// Every number the game runs on. The in-game rulebook reads these same values,
// so what the player is told and what the simulation does can never drift apart.

export const R = {
  years: 7,
  firstYear: 2027,
  blocks: 8,
  week0: 14,            // ISO week of the first season week (early April)
  weeks: 30,            // through late October

  hands: { perWeek: 2, cap: 6, apprentice: 1, helpers: 1 },
  // the season runs in chapters. Hands are handed out per chapter, and one job covers the whole vineyard
  chapter: { hands: 3, big: 2, apprentice: 2, helpers: 1, carry: 2, cap: 9, perJob: 4, flower: 5, summer: 130, pick: 0.5, leafTo: 66, spray: 0.3, dry: 32, waterings: 2 },

  money: {
    yearly: 30000,      // lease, insurance, diesel, bookkeeping
    perBlock: 4500,     // wire, posts, tying and mowing, per planted block and year
    bottle: 14,         // glass, cork, label per bottle
    plant: 14000,       // one block: vines, posts, wire
    evert: 24000,       // what the neighbour pays for a block if you go under
    grub: 3000,         // pulling out old vines
    crewPick: 2600,     // hired pickers for one block
    loan: 60000, loanBack: 72000,
  },

  block: { kg: 440, litresPerKg: 0.64, bottle: 0.75 },
  cropByAge: [0, 0, 0, 0.45, 0.8, 1],      // index = years since planting

  prune: {
    short:  { label: 'Short, 8 buds',  crop: 0.68, ripen: 1.10, depth: 8 },
    medium: { label: 'Medium, 12 buds', crop: 1.0, ripen: 1.0, depth: 0 },
    long:   { label: 'Long, 18 buds',  crop: 1.38, ripen: 0.86, depth: -8 },
  },

  frost: { hurtsBelow: -1, candleCost: 700, candleSaves: 0.85, fireSaves: 0.4, fireHands: 2 },

  canopy: { idealLow: 40, idealHigh: 65, leafWork: 26 },

  spray: {
    horsetail: { label: 'Horsetail tea', cost: 120, dm: 0.35, pm: 0.32, bo: 0.10, soil: 0.4,
      note: 'A gentle all-rounder. Feeds the soil a little.' },
    willow:    { label: 'Willow bark brew', cost: 260, dm: 0.62, pm: 0.12, bo: 0.05, soil: 0,
      note: 'Strong against downy mildew.' },
    whey:      { label: 'Whey spray', cost: 220, dm: 0.05, pm: 0.62, bo: 0.05, soil: 0,
      note: 'Strong against powdery mildew.' },
    sulphur:   { label: 'Sulphur', cost: 200, dm: 0.15, pm: 0.92, bo: 0.25, soil: -2.2,
      note: 'Works hard, and costs you living soil.' },
    copper:    { label: 'Copper', cost: 180, dm: 0.84, pm: 0.05, bo: 0.08, soil: -2.6,
      note: 'The classic answer to downy mildew. It stays in the ground, so the EU allows organic growers 4 kg per hectare and year on average.' },
  },
  sprayFade: 0.12, sprayWash: 0.011,        // lost per week, and per mm of rain

  ripening: { warmth: 0.3, time: 22, dry: 0.85 },     // a week's ripening: part heat sum, part calendar
  sugar: { start: 42, perGdd: 0.315 },
  acid:  { start: 24, floor: 3.6, k: 0.0067 },
  oeToAlc: oe => Math.max(0, 0.16 * oe - 2.2),

  vessel: { litres: 330 },
  so2: {
    none:  { label: 'None', mg: 0,  clean: 0,  natural: 2, keep: -1 },
    touch: { label: 'A touch, 25 mg/l', mg: 25, clean: 10, natural: 1, keep: 0 },
    full:  { label: 'Standard, 80 mg/l', mg: 80, clean: 18, natural: 0, keep: 1 },
  },
  naturalLimit: 30,     // mg/l, Vin Méthode Nature

  weights: { fruit: 0.27, balance: 0.28, clean: 0.20, depth: 0.25 }, weakest: { under: 70, cost: 0.15 },

  // quality -> fair price to the producer, kr per bottle
  price: [[30, 24], [45, 44], [55, 62], [65, 84], [75, 114], [85, 160], [92, 212], [100, 290]],

  dregs: 9,             // litres: less than a case is not worth bottling, so it goes to the kitchen
  // a price is what the wine is worth to them, times reserve + interest * perInterest
  sale: { days: 4, standing: 0.94, phone: 24, fullTrust: 24, visitCap: 1.5, reserve: 0.74, perInterest: 0.0057, bulk: 0.06, blur: 0.26, room: 1.2, counter: 0.96, insultAt: 1.2 },
  farm: { litresEach: 3, bottlesEach: 4, minutes: 30 },
  tax: { perLitre: 29.58, smallShare: 0.5 }, // alcohol tax, halved for small independent producers
  soil: { mulch: 1.1, sheep: 2.5, compost: 3, fade: 125 },
  repCap: 118,          // reputation grows slower the better known you are
};

export const clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x));
export const taxPerBottle = land => (land && land !== 'se' ? 0 : R.tax.perLitre * R.tax.smallShare * R.block.bottle); // still wine pays no duty where the journey goes
export function fame(s, n) { s.rep = clamp(s.rep + (n > 0 ? n * (1 - s.rep / R.repCap) : n)); }
export const lerp = (a, b, t) => a + (b - a) * t;
export const round = (x, d = 0) => { const p = 10 ** d; return Math.round(x * p) / p; };
export function curve(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      return lerp(y0, y1, (x - x0) / (x1 - x0));
    }
  }
  return pts[pts.length - 1][1];
}

// Seeded randomness. Every stream has a name, so adding a feature never
// reshuffles the weather of an existing vineyard code.
function hash(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}
export function stream(...key) {
  let a = hash(key.join('|'));
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = () => next();
  r.n = (m = 0, s = 1) => m + s * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(6.283185307 * next());
  r.pick = arr => arr[Math.floor(next() * arr.length)];
  r.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  r.shuffle = arr => {
    const a2 = [...arr];
    for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; }
    return a2;
  };
  return r;
}

export const kr = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0kr';
