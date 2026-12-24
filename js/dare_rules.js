// The five dares without a screen, so that a robot can play them too.
import { stream, clamp } from './rules.js';

// ---------- the košt: four clues, vague to obvious ----------
export const CLUES = {
  solaris: ['White, deep yellow, and it moves slowly in the glass.', 'Smells loud. Gooseberry and elderflower, both talking at once.', 'Full, round, and the alcohol is warm. This one ripens before anybody is ready.', 'The most planted grape in Sweden.'],
  muscaris: ['White, pale, with a green edge.', 'Somebody has opened a perfume shop. Muscat, rose, orange.', 'And behind all that perfume, more acid than you were promised.', 'A child of Solaris and Muscat.'],
  souvignier: ['A white wine with a blush of copper in it.', 'Melon, pear, apricot. Very polite.', 'A little grip on the gums. The skins are thick and pink.', 'Went about with the wrong parents in its papers until a DNA test.'],
  johanniter: ['White, pale, with a green edge.', 'Lemon and peach, and nothing showing off.', 'The acid is straight as a ruler.', 'Bred in Freiburg in 1968, with Riesling for a parent.'],
  riesling: ['White, and very pale.', 'Lime. Then wet stone.', 'The acid makes the whole lane sit up straight.', 'Give it ten years and it smells of petrol, and people pay extra for that.'],
  rondo: ['Red, and so dark you cannot see your thumb through it.', 'Cherry, blueberry and violet.', 'Round. Hardly any edges at all.', 'One grandparent is a vine from the river Amur, in the far east of Asia.'],
  nova: ['Red, clear, medium deep.', 'Cherry and strawberry.', 'Soft tannin. Like a famous cousin who has slept well for once.', 'Klosterneuburg, 1990. One parent is Pinot Noir, the other is Malverina.'],
  cortis: ['Red, dark, purple at the edge.', 'Blackcurrant. And green pepper, as if somebody was making a salad next door.', 'It takes hold of your teeth.', 'A child of Cabernet Sauvignon and Solaris.'],
  pinot: ['Red, but you can read a newspaper through it.', 'Strawberry, cherry, rose.', 'Silk, with bright acid underneath.', 'Burgundy has been in love with it for centuries.'],
  palava: ['White, but really it is gold.', 'Rose, muscat, orange peel.', 'Soft. Hardly any acid.', 'It has the name of the hills outside the door, plus one accent that was a clerical error.'],
  vlassky: ['White, pale as straw.', 'White flowers and almond, quietly.', 'Fresh and dry, and a small bitterness on the way out.', 'It has Ryzlink in its name, and it is no relation of Riesling.'],
  veltlin: ['White, pale, with a green edge.', 'White pepper! Somebody at the back sneezes.', 'Pear, and then the pepper again.', 'Its second parent was one single abandoned vine in St. Georgen.'],
  frankovka: ['Red, a deep ruby.', 'Blackberry, plum and pepper.', 'High acid and plenty of tannin. It is asking for a goose.', 'The Austrians call it Blaufränkisch.'],
  vavrinecke: ['Red, dark ruby.', 'Sour cherry, plum, and one clove.', 'Juicy, with a grip that lets go again.', 'It has the name of a saint whose day is the tenth of August.'],
  andre: ['Red, dark, nearly violet.', 'Blackberry, blueberry, violet.', 'Grip, and lively acid on top of it.', 'The same two parents as Zweigelt, the other way round.'],
};
const TWINS = { solaris: ['muscaris', 'souvignier'], muscaris: ['palava', 'solaris'], souvignier: ['johanniter', 'solaris'], johanniter: ['riesling', 'vlassky'], riesling: ['johanniter', 'vlassky'], rondo: ['andre', 'cortis'], nova: ['pinot', 'vavrinecke'], cortis: ['rondo', 'frankovka'], pinot: ['nova', 'vavrinecke'], palava: ['muscaris', 'solaris'], vlassky: ['veltlin', 'johanniter'], veltlin: ['vlassky', 'riesling'], frankovka: ['vavrinecke', 'andre'], vavrinecke: ['frankovka', 'nova'], andre: ['frankovka', 'rondo'] };
export const RIVALS = [
  { id: 'jarda', name: 'Uncle Jarda', line: 'knows everything, including things that are not so', buzz: [0.16, 0.34, 0.36, 0.7], right: [0.15, 0.5, 0.7, 0.9] },
  { id: 'zdena', name: 'Zdena', line: 'has judged forty koštýs and regrets nothing', buzz: [0, 0.2, 0.42, 0.95], right: [0.5, 0.85, 0.95, 1] },
  { id: 'lubos', name: 'Luboš with the accordion', line: 'leans on the bell with his elbow', buzz: [0.08, 0.1, 0.12, 0.2], right: [0.25, 0.3, 0.35, 0.6] },
];
// the first three clues are worth two points, the last one. A wrong answer costs what a right one would have given
export const worth = k => (k < 3 ? 2 : 1);
export const KOST = { goal: 6, gap: 5.2 };
export function kostRounds(seed) {
  const r = stream(seed, 'kost'), all = r.shuffle(Object.keys(CLUES));
  return [...all, ...r.shuffle(Object.keys(CLUES))].map((g, i) => { const red = CLUES[g][0].startsWith('Red'), same = Object.keys(CLUES).filter(x => x !== g && CLUES[x][0].startsWith('Red') === red && !TWINS[g].includes(x)); return { g, pick: r.shuffle([g, ...TWINS[g], r.pick(same)]), bells: RIVALS.map(v => { for (let k = 0; k < 4; k++) if (r() < v.buzz[k]) return { k, at: 0.35 + r() * 0.6, right: r() < v.right[k], who: v.id }; return null; }).filter(Boolean).sort((a, b) => a.k + a.at - b.k - b.at), i }; });
}

// ---------- the wall: five courses of twelve hands' width ----------
export const WALL = { w: 12, rows: 5, chips: 3, stand: 70 };
export function wallOffer(r, row) { const w = [[1, 2, 3, 5], [2, 3, 3, 3], [2, 4, 3, 2], [3, 4, 2, 1], [3, 4, 2, 1]][row], bag = w.flatMap((n, i) => Array(n).fill(i + 1)), o = []; while (o.length < 3) { const x = bag[Math.floor(r() * bag.length)]; if (!o.includes(x) || r() < 0.15) o.push(x); } return o; }
export const ends = row => { const o = []; let x = 0; for (const s of row) o.push(x += s.w ?? s); return o.slice(0, -1); };
// joints that stand on a joint in the course below, courses without one long stone, and small stones carrying the lot
export function wallJudge(rows) {
  const run = []; rows.forEach((row, i) => { if (!i) return; const below = new Set(ends(rows[i - 1])); ends(row).forEach(x => { if (below.has(x)) run.push({ row: i, x, deep: i > 1 && ends(rows[i - 2]).includes(x) }); }); });
  const loose = rows.map((row, i) => i).filter(i => rows[i].length && !rows[i].some(s => (s.w ?? s) >= 3)), small = (rows[0] || []).filter(s => (s.w ?? s) === 1).length + (rows[1] || []).filter(s => (s.w ?? s) === 1).length * 0.5;
  return { run, loose, small, score: Math.round(clamp(100 - run.reduce((a, x) => a + (x.deep ? 20 : 11), 0) - loose.length * 9 - small * 5)) };
}

// ---------- the truffle wood ----------
export const WOOD = { w: 1200, h: 800, hide: 4, need: 3, from: 150, dig: 70, sit: 44, walk: 0.052, hole: 22 };
export const TREES = { poplar: 'Poplar', oak: 'Oak', lime: 'Lime', hazel: 'Hazel', pine: 'Pine' };
export function wood(seed) {
  const r = stream(seed, 'wood'), trees = [], kinds = ['poplar', 'poplar', 'oak', 'oak', 'oak', 'lime', 'lime', 'hazel', 'hazel', 'pine', 'pine', 'pine', 'pine', 'poplar'];
  for (let n = 0; trees.length < kinds.length && n < 4000; n++) { const x = 90 + r() * 1020, y = 200 + r() * 560, gap = n < 2500 ? 165 : 110; if (Math.hypot(x - 110, y - 700) < 170 || trees.some(t => Math.hypot((t.x - x), (t.y - y) * 1.35) < gap)) continue; trees.push({ x, y, k: kinds[trees.length] }); }
  const hosts = r.shuffle(trees.filter(t => t.k !== 'pine')), out = [];
  for (const t of hosts) { if (out.length === WOOD.hide) break; for (let n = 0; n < 20; n++) { const a = r() * 6.283, d = 55 + r() * 60, x = t.x + Math.cos(a) * d, y = t.y + Math.abs(Math.sin(a)) * d * 0.7 + 14; if (x < 60 || x > 1140 || y < 230 || y > 770 || out.some(o => Math.hypot(o.x - x, o.y - y) < 230)) continue; out.push({ x, y, tree: t.k, g: Math.round((14 + r() ** 2 * 120) / 2) * 2 }); break; } }
  const a = r() * 6.283; return { trees: trees.sort((p, q) => p.y - q.y), truffles: out, wind: { x: Math.cos(a), y: Math.sin(a) * 0.8 } };
}
// how strongly Tabui smells something, 0 to 1. Scent travels with the wind, so he has to be on the right side of it
export function scent(W, x, y) { let best = { s: 0, t: null }; for (const t of W.truffles) { if (t.got) continue; const dx = x - t.x, dy = (y - t.y) * 1.25, d = Math.hypot(dx, dy) || 1, along = (dx * W.wind.x + dy * W.wind.y) / d, s = Math.exp(-(((d * (1.05 - 0.42 * along)) / 150) ** 1.35)); if (s > best.s) best = { s, t, d }; } return best; }

// ---------- the tower: a broomstick on a hand, made of people ----------
export const TOWER = { fall: 0.3, tiers: 5, up: 3, down: 1.8, calm: 0.115 };
export function sway(st, u, dt, slow = 1) {
  dt *= slow; st.t += dt; const h = st.n + (st.n > 4 ? 0.3 : 0), g = 0.55 + h * 0.5, gust = (Math.sin(st.t * 0.9 + st.p) + Math.sin(st.t * 1.73 + st.p * 2.1) * 0.8 + Math.sin(st.t * 3.1 + st.p * 0.7) * 0.4) * (0.05 + h * 0.018) * (st.phase === 'down' ? 1.25 : 1);
  st.v += (g * st.a + u * (0.34 + h * 0.09) + gust - st.v * 0.55) * dt; st.a += st.v * dt; return Math.abs(st.a) >= TOWER.fall;
}

// ---------- the belt ----------
export const BELT = { n: 24, need: 20, bad: 1 };
export const BUNCH = {
  noble: { to: 'noble', of: 3, name: 'Noble rot', smell: ['Honey and dried apricot', 'Marmalade', 'Like raisins somebody has been kind to'], why: 'Shrivelled, violet-brown, dusty and dry. Botrytis has let the water out and left the sugar in.' },
  sound: { to: 'dry', of: 3, name: 'Sound and ripe', smell: ['Rose and lychee', 'Fresh grapes', 'Clean, sweet, nothing to add'], why: 'Whole golden berries. Lovely, but for the dry wine. In the sweet one they only add water.' },
  grey: { to: 'out', of: 2, name: 'Grey rot', smell: ['A cellar nobody has aired', 'Wet cardboard and mushroom', 'Mould'], why: 'The same fungus as noble rot, in the wrong weather. When it stays wet the berries collapse into grey fluff.' },
  sour: { to: 'out', of: 2, name: 'Sour rot', smell: ['Vinegar', 'Salad dressing', 'Vinegar, and there are flies'], why: 'Yeast and bacteria have got in through a split berry, with fruit flies for a taxi. Vinegar gives it away every time.' },
  green: { to: 'out', of: 2, name: 'Not ripe', smell: ['Grass', 'Nothing much', 'Unripe apple'], why: 'Hard and green in October. It was never going to happen.' },
};
export function belt(seed) { const r = stream(seed, 'belt'), bag = [...Array(9).fill('noble'), ...Array(6).fill('sound'), ...Array(4).fill('grey'), ...Array(3).fill('sour'), ...Array(2).fill('green')], first = ['noble', 'sound', 'grey', 'noble']; first.forEach(k => bag.splice(bag.indexOf(k), 1)); return [...first, ...r.shuffle(bag)].map((k, i) => ({ k, img: `${k}_${1 + Math.floor(r() * BUNCH[k].of)}`, smell: r.pick(BUNCH[k].smell), i })); }
