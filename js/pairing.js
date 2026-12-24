// Food and wine. Every dish is described by a few things you can taste, and the same handful of rules judge every pairing.
//   w weight 1 to 12, a acidity 0 to 12, s sweetness 0 to 12, f fat, p protein, k smoke, n salt, c chilli (0 to 3), sea = tannin turns metallic, bitter = green or eggy things that make tannin taste bitter, like = smells it has in common with wine
import { clamp } from './rules.js';
import { fam, tag } from './world.js';

const D = (land, id, dish, F, why, not, from = '') => ({ land, id, dish, F, why, not, from, ok: w => pair(w, F).points >= 66 });
export const DISHES_EU = [
  D('cz', 'lokse', 'lokše, potato pancakes with plum jam and poppy seed', { w: 4, a: 5, s: 5, like: ['darkberry', 'stone', 'floral', 'honey'] }, 'Sugar meets the jam, and flowers lift the poppy seed.', 'The jam is sweeter than the wine, and the wine turns sour.', 'Vegan when they are fried in oil.'),
  D('cz', 'zelnacka', 'zelňačka, smoky sauerkraut soup', { w: 5, a: 9, s: 0, f: 1, k: 2, n: 2, like: ['orchard', 'citrus', 'spice'] }, 'Acid meets acid, and both calm down.', 'Sauerkraut makes a soft wine taste of dishwater.', 'Vegan without the sausage and cream.'),
  D('cz', 'chrest', 'the first white asparagus of the year', { w: 4, a: 6, s: 0, f: 1, bitter: 2, like: ['herbal', 'spice', 'greenberry', 'citrus'] }, 'Green meets green, and there is no tannin to turn bitter.', 'Asparagus and grip make each other bitter.', 'Vegan without the butter.'),
  D('cz', 'husa', 'roast mushrooms and red cabbage on St Martin\'s day', { w: 6, a: 6, s: 1.5, f: 2, p: 1, like: ['redberry', 'darkberry', 'spice'] }, 'A young red with bright acid cuts straight through.', 'It wants red fruit and freshness, not weight.', 'The goose has been excused.'),
  D('cz', 'knedliky', 'apricot dumplings', { w: 5, a: 5, s: 7, f: 1, like: ['stone', 'honey', 'floral'] }, 'The wine is sweeter than the dumpling, which is the whole secret.', 'A dessert has to meet a wine at least as sweet as itself.', 'Vegan if the dough is.'),
  D('si', 'frtalja', 'frtalja, an omelette with every herb in the garden', { w: 4, a: 5, s: 0, f: 2, bitter: 1, like: ['herbal', 'floral', 'citrus'] }, 'Acid cuts the egg and the fat, and the herbs find friends.', 'Egg coats the tongue. A soft or a hard wine never gets through.'),
  D('si', 'tocfurbo', 'točfurbo, the cunning stew of potatoes and beans', { w: 6, a: 5, s: 0, f: 1, p: 2, like: ['herbal', 'nutty', 'earth', 'honey'] }, 'Bean protein softens the grip, and the grip gives the beans an edge.', 'Beans want something to push against.', 'Vegan without the egg.'),
  D('si', 'jota', 'jota, sour turnip and bean soup', { w: 6, a: 9, s: 0, f: 1, p: 1, k: 1, like: ['orchard', 'earth', 'citrus'] }, 'Sour with sour, the oldest trick on the Karst.', 'The soup is sharper than the wine, and the wine goes flat.', 'Vegan without the pork.'),
  D('si', 'cvetje', 'acacia flowers fried in batter', { w: 3, a: 6, s: 1, f: 2, like: ['floral', 'herbal', 'honey', 'stone'] }, 'Flowers in the pan, flowers in the glass, acid for the oil.', 'Such a light thing disappears under a heavy wine.', 'Vegan with an eggless batter.'),
  D('si', 'potica', 'potica, rolled walnut cake', { w: 6, a: 4, s: 6.5, f: 2, like: ['nutty', 'honey', 'bread'] }, 'Walnut, honey and enough sugar on both sides.', 'The cake is sweeter than the wine.'),
  D('it', 'somadaj', 'soma d\'aj, bread rubbed with garlic, and grapes', { w: 4, a: 4, s: 1, f: 1, like: ['redberry', 'darkberry', 'herbal'] }, 'Harvest lunch. Fruit for the garlic, not too much grip.', 'Raw garlic bullies anything delicate.', 'Vegan.'),
  D('it', 'bagna', 'bagna càuda, hot garlic and anchovy oil', { w: 7, a: 7, s: 0, f: 3, n: 3, sea: 2, like: ['redberry', 'herbal', 'earth'] }, 'High acid for the oil, and too little tannin to quarrel with the anchovy.', 'Anchovy and hard tannin taste of coins.', 'Vegan versions use walnuts and miso, and Carlo pretends not to know.'),
  D('it', 'cisra', 'cisrà, chickpea and leek soup', { w: 6, a: 5, s: 0, f: 1, p: 2, like: ['earth', 'nutty', 'darkberry', 'herbal'] }, 'Earthy, medium, honest. Two farmers shaking hands.', 'It needs some body and a bit of earth.', 'Vegan without the tripe.'),
  D('it', 'tajarin', 'tajarin with white truffle', { w: 7, a: 6, s: 0, f: 3, p: 1, like: ['earth', 'floral', 'spice', 'nutty'] }, 'Acid and fine grip for the butter, tar and roses for the truffle.', 'Butter and truffle want structure and perfume, in that order.'),
  D('it', 'nocciole', 'torta di nocciole, hazelnut cake', { w: 5, a: 4, s: 6.5, f: 2, like: ['nutty', 'floral', 'honey', 'stone'] }, 'Sweet enough, light enough, and something fresh to lift the nut fat.', 'Dry wine next to cake is a small tragedy.'),
  D('es', 'calcots', 'charred calçots with romesco', { w: 6, a: 6, s: 2, f: 2, k: 2, like: ['redberry', 'spice', 'nutty'] }, 'Fruit against the char, soft enough for the nuts.', 'Smoke and hard grip pile up on each other.', 'Vegan.'),
  D('es', 'escalivada', 'escalivada, vegetables from the embers', { w: 6, a: 5, s: 1.5, f: 1, k: 2, like: ['herbal', 'spice', 'earth', 'orchard'] }, 'A bit of grip meets the smoky aubergine halfway.', 'Too thin a wine and all you taste is ash.', 'Vegan.'),
  D('es', 'tomaquet', 'pa amb tomàquet, bread rubbed with ripe tomato', { w: 3, a: 9, s: 0, f: 1, n: 1, like: ['citrus', 'orchard', 'herbal', 'redberry'] }, 'Tomato is sour, so the wine has to be too.', 'Tomato makes a soft wine taste tired.', 'Vegan.'),
  D('es', 'musclos', 'mussels a la marinera', { w: 5, a: 8, s: 0, n: 2, sea: 2, like: ['citrus', 'nutty', 'bread', 'earth'] }, 'Acid lifts the brine, and almond meets almond.', 'Mussels and tannin taste of pennies.'),
  D('es', 'panellets', 'panellets, marzipan with pine nuts', { w: 5, a: 4, s: 8, f: 1, like: ['nutty', 'honey', 'floral'] }, 'As sweet as the marzipan, at least.', 'Marzipan makes a dry wine taste like a wet stone.'),
  D('fr', 'ziwelkueche', 'ziwelkueche, onion tart', { w: 6, a: 7, s: 2, f: 3, like: ['citrus', 'orchard', 'floral'] }, 'Lively acid cuts the cream and the sweet onion.', 'Cream needs a knife, and the wine did not bring one.'),
  D('fr', 'choucroute', 'choucroute with smoked tofu and juniper', { w: 6, a: 10, s: 0, f: 1, k: 1, n: 2, like: ['citrus', 'orchard', 'spice'] }, 'High acid stands up to fermented cabbage.', 'Cabbage wins every fight about acidity it is allowed to have.', 'Vegan, and Théo has stopped apologising for it.'),
  D('fr', 'munster', 'Munster cheese with caraway', { w: 6, a: 5, s: 1.5, f: 1, n: 2, like: ['floral', 'tropical', 'honey', 'stone'] }, 'Two equally loud smells, and a softness that calms the salt.', 'Munster shouts. A quiet wine might as well stay at home.'),
  D('fr', 'girolles', 'girolles in their own butter', { w: 6, a: 6, s: 0, f: 2, like: ['earth', 'stone', 'honey', 'nutty', 'spice'] }, 'Smoke, forest and enough weight to lean on.', 'Mushrooms in butter roll over a thin wine.'),
  D('fr', 'kougelhopf', 'kougelhopf with raisins', { w: 5, a: 4, s: 5.5, f: 2, like: ['honey', 'stone', 'nutty', 'floral'] }, 'Raisins in the cake, raisins in the glass.', 'Cake wants a wine at least as sweet.'),
  D('se', 'potatis', 'new potatoes with dill and pickled seaweed', { w: 4, a: 8, s: 1, f: 2, n: 2, sea: 1, like: ['herbal', 'citrus', 'greenberry'] }, 'Dill, salt and a wine as sharp as a June morning.', 'Vinegar and dill need a fresh, dry wine without grip.', 'Vegan with oil instead of butter.'),
  D('se', 'rodbeta', 'baked beetroot and horseradish on dark rye', { w: 5, a: 6, s: 1.5, f: 1, like: ['redberry', 'earth', 'spice', 'darkberry', 'herbal'] }, 'Earth meets earth, and something fresh for the horseradish.', 'Beetroot is sweeter than you think, and a hard, dry wine turns surly.', 'Vegan.'),
  D('se', 'kantarell', 'chanterelles on toast', { w: 6, a: 6, s: 0, f: 2, like: ['earth', 'nutty', 'stone', 'spice'] }, 'Some weight to lean on, and acid for the pan.', 'Chanterelles in butter would roll right over it.'),
  D('se', 'paj', 'warm blueberry pie', { w: 5, a: 6, s: 6, f: 2, like: ['darkberry', 'redberry', 'honey', 'stone'] }, 'Sweet enough for the pie and sharp enough for the berries.', 'The pie is sweeter than the wine.'),
];
export const DISH = Object.fromEntries(DISHES_EU.map(d => [d.id, d]));

// 0 to 100 and the reasons, most important first
export function pair(w, F) {
  const [sw, bo, ac, gr] = w.clocks, fizz = w.type === 'petnat' || w.type === 'sparkling', notes = [], n = (v, text) => { if (Math.abs(v) >= 1.5) notes.push({ v, text }); return v; };
  let p = 53;
  const gap = bo - F.w; p += n(clamp(11 - Math.abs(gap) * 6, -18, 9), Math.abs(gap) < 1.8 ? 'Same weight, so nobody has to shout.' : gap > 0 ? 'The wine is heavier than the food and sits on it.' : 'The food is heavier, and the wine disappears.');
  if (F.s > 1) { const d = sw - F.s; p += n(d > -0.7 ? 16 : clamp(d * 6, -30, 0), d > -0.7 ? 'The wine is at least as sweet as the dish, so both taste good.' : 'The dish is sweeter than the wine, which makes the wine taste thin and sour.'); }
  else if (sw > 4.5) p += n(-clamp((sw - 4.5) * 3, 0, 13) + (F.n > 1 ? 11 : 0), F.n > 1 ? 'Sweet against salty, an old and reliable trick.' : 'The sugar in the wine is alone at the table.');
  if (F.a >= 6.5) { const d = ac - F.a; p += n(d > -0.8 ? 9 : clamp((d + 0.8) * 7, -20, 0), d > -0.8 ? 'The wine is as sharp as the food, so neither tastes sour.' : 'The food is sharper than the wine, and the wine goes flat.'); }
  if (F.f) { const cut = clamp((ac - 7.6) / 2.2, 0, 1) + clamp((gr - 3) / 4, 0, 0.8) + (fizz ? 0.6 : 0); p += n((clamp(cut, 0, 1.4) - 0.7) * 5 * F.f, cut > 0.7 ? (fizz ? 'Bubbles and acid scrub the fat away.' : ac > 8.6 ? 'Acid cuts the fat and makes you want another bite.' : 'Grip wipes the fat off the tongue.') : 'Nothing in the wine cuts the fat, so it all turns heavy.'); }
  if (F.p) p += n(clamp((gr - 2.4) * 1.6, -3, 5) * F.p, gr > 3.4 ? 'Protein takes the edge off the tannin.' : 'A little more grip would have given it something to do.');
  if (F.sea && gr > 3.2) p += n(-(gr - 3.2) * 4.5 * F.sea, 'Tannin and the sea make a taste of metal.');
  if (F.bitter && gr > 3) p += n(-(gr - 3) * 4 * F.bitter, 'Grip turns green things and egg bitter.');
  if (F.k && gr > 6) p += n(-(gr - 6) * 3 * F.k, 'Smoke and hard tannin pile up on each other.');
  if (F.c && w.alc > 12.8) p += n(-(w.alc - 12.8) * 7 * F.c, 'Alcohol pours petrol on chilli.');
  const hits = w.tags.filter(t => F.like?.includes(fam(t))), same = hits[0]; p += n([-6, 6, 10, 13][Math.min(3, hits.length)], same ? `The ${tag(same)} in the glass ${hits.length > 2 ? 'and its friends feel at home on this plate' : 'finds a friend on the plate'}.` : 'The smells have nothing to say to each other.');
  p += (w.score - 72) * 0.32; if (w.faults?.mouse || w.faults?.va || w.faults?.stink) p += n(-14, 'The fault in the wine is louder than any food.');
  return { points: Math.round(clamp(p, 0, 100)), notes: notes.sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3) };
}
