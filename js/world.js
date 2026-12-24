// Places, grapes, animals and kit.
import { PLACES, GRAPES_EU, TAGS_EU } from './regions.js';

export const SITES = [
  {
    id: 'kulla', name: 'Kullahalvön', where: 'North-west Skåne', farm: 'Klippgården',
    pitch: 'A steep south slope above the sea. The stones hold the afternoon warmth long after supper.',
    soil: 'Stony moraine on gneiss', slope: 'South, 14°', price: 78000,
    dT: 0.35, frost: 1.4, rain: 1.0, sun: 1.04, wind: 0.75, fert: 0.45, hold: 60, drain: 0.75,
    mark: 'smoke', old: ['solaris', 'rondo'], level: 'Forgiving',
    feel: { Warmth: 5, 'Frost safety': 5, 'Dry air': 4, 'Soil strength': 3, 'Close to buyers': 3 },
    near: 'Real neighbours: Kullabergs Vingård and Arilds Vingård.',
    look: 'cliff',
  },
  {
    id: 'osterlen', name: 'Österlen', where: 'South-east Skåne', farm: 'Sandhem',
    pitch: 'Apple country. Light sandy soil, big skies, and rain that forgets to come.',
    soil: 'Sand over clay', slope: 'South-east, 6°', price: 62000,
    dT: 0.2, frost: 0.2, rain: 0.78, sun: 1.1, wind: 0.6, fert: 0.3, hold: 38, drain: 0.95,
    mark: 'whiteflower', old: ['solaris', 'cortis'], level: 'Dry and bright',
    feel: { Warmth: 4, 'Frost safety': 3, 'Dry air': 4, 'Soil strength': 2, 'Close to buyers': 4 },
    near: 'Real neighbour: Skepparps Vingård, near Simrishamn.',
    look: 'apple',
  },
  {
    id: 'slatten', name: 'Söderslätt', where: 'South Skåne plain', farm: 'Kalkbacken',
    pitch: 'Fat, chalky clay. Everything grows here, including the mildew.',
    soil: 'Chalky clay till', slope: 'South, 4°', price: 55000,
    dT: 0.15, frost: 0.3, rain: 1.14, sun: 1.0, wind: 0.55, fert: 0.85, hold: 95, drain: 0.4,
    mark: 'almond', old: ['solaris', 'rondo'], level: 'Lush and damp',
    feel: { Warmth: 4, 'Frost safety': 3, 'Dry air': 2, 'Soil strength': 5, 'Close to buyers': 5 },
    near: 'Real neighbour: Hällåkra Vingård, near Trelleborg.',
    look: 'plain',
  },
  {
    id: 'gotland', name: 'Gotland', where: 'Limestone in the Baltic', farm: 'Raukängen',
    pitch: 'The sunniest place in the country. Spring comes late, autumn forgets to leave.',
    soil: 'Thin soil on limestone', slope: 'South-west, 5°', price: 48000,
    dT: -0.2, frost: 0.9, rain: 0.74, sun: 1.16, wind: 0.85, fert: 0.22, hold: 34, drain: 0.98,
    lateWarm: 1.1, mark: 'chalk', old: ['solaris', 'souvignier'], level: 'Thirsty',
    feel: { Warmth: 3, 'Frost safety': 4, 'Dry air': 5, 'Soil strength': 1, 'Close to buyers': 2 },
    near: 'Real growers work the south of the island, on the same limestone.',
    look: 'rauk',
  },
  {
    id: 'sormland', name: 'Sörmland', where: 'Lake slope south of Stockholm', farm: 'Sjölyckan',
    pitch: 'Short summers, hard springs, and a capital full of thirsty wine bars an hour away.',
    soil: 'Glacial clay by a lake', slope: 'South, 10°', price: 32000,
    dT: -0.2, frost: -0.7, rain: 0.95, sun: 1.06, wind: 0.35, fert: 0.65, hold: 85, drain: 0.5,
    mark: 'mint', old: ['solaris', 'rondo'], level: 'Brave',
    feel: { Warmth: 2, 'Frost safety': 1, 'Dry air': 3, 'Soil strength': 4, 'Close to buyers': 5 },
    near: 'Vines this far north are real, and so are the frozen ones.',
    look: 'lake',
  },
  ...PLACES,
];

// Heat sums in growing degree days above 10 °C from 1 April.
// bb bud break, fl flowering, ve veraison, ripe dry-wine ripeness.
export const GRAPES = {
  solaris: {
    name: 'Solaris', kind: 'white', skin: '#c9d65a', skin2: '#e9e27a', blush: '#f4b942',
    bb: 24, fl: 285, ve: 590, ripe: 820, oeMax: 118, acid: 0.94, yield: 0.95,
    rDM: 0.86, rPM: 0.84, rBO: 0.55, body: 0.5, tan: 0.32, colour: 0.5,
    fresh: ['greenapple', 'gooseberry', 'nettle'], ripeT: ['pear', 'elderflower', 'apricot'], over: ['mango', 'honey', 'banana'],
    line: 'Early, sunny, a bit loud. Gets sweet fast and tropical if you daydream.',
    born: 'Freiburg, 1975. Merzling × Gm 6493, bred by Norbert Becker.',
    fact: 'The most planted grape in Sweden. Picked late it turns heavy and tropical, so timing is everything.',
    trait: 'sun',
  },
  muscaris: {
    name: 'Muscaris', kind: 'white', skin: '#dcc65c', skin2: '#f3e08a', blush: '#f29f58',
    bb: 34, fl: 300, ve: 625, ripe: 870, oeMax: 108, acid: 1.05, yield: 0.85,
    rDM: 0.8, rPM: 0.72, rBO: 0.68, body: 0.45, tan: 0.3, colour: 0.45,
    fresh: ['lemon', 'grape', 'mint'], ripeT: ['muscat', 'rose', 'orange'], over: ['lychee', 'nutmeg', 'honey'],
    line: 'Smells like a perfume shop next to an orange grove.',
    born: 'Freiburg, 1987. Solaris × Muscat Blanc à Petits Grains, bred by Norbert Becker.',
    fact: 'A few per cent in a blend is enough to notice. Real Swedish blends use 3 to 6 %.',
    trait: 'flower',
  },
  souvignier: {
    name: 'Souvignier Gris', kind: 'white', skin: '#d99a9a', skin2: '#f0bdb0', blush: '#c96a7c',
    bb: 38, fl: 305, ve: 665, ripe: 925, oeMax: 104, acid: 0.98, yield: 1.12,
    rDM: 0.78, rPM: 0.75, rBO: 0.86, body: 0.62, tan: 0.5, colour: 0.8,
    fresh: ['greenapple', 'pear', 'lemon'], ripeT: ['melon', 'pear', 'apricot'], over: ['quince', 'honey', 'almond'],
    line: 'Pink-cheeked and patient. Loose bunches, thick skin, made for orange wine.',
    born: 'Freiburg, 1983. Seyval Blanc × Zähringer, according to its DNA.',
    fact: 'It was registered with the wrong parents until a DNA test put it right.',
    trait: 'blush',
  },
  johanniter: {
    name: 'Johanniter', kind: 'white', skin: '#b9cf6c', skin2: '#dbe69a', blush: '#8fb04f',
    bb: 40, fl: 312, ve: 680, ripe: 950, oeMax: 101, acid: 1.1, yield: 1.08,
    rDM: 0.72, rPM: 0.7, rBO: 0.58, body: 0.45, tan: 0.3, colour: 0.35,
    fresh: ['lemon', 'greenapple', 'lime'], ripeT: ['peach', 'orange', 'pear'], over: ['honey', 'quince', 'mango'],
    line: 'Riesling\'s sensible cousin. Citrus, backbone, and it turns up on time.',
    born: 'Freiburg, 1968. Riesling × Freiburg 589-54, bred by Johannes Zimmermann.',
    fact: 'Growers often describe it as the resistant grape that most reminds them of Riesling.',
    trait: 'wreath',
  },
  riesling: {
    name: 'Riesling', kind: 'white', skin: '#b6cf7c', skin2: '#e0e8a4', blush: '#e3c05b',
    bb: 46, fl: 325, ve: 735, ripe: 1060, oeMax: 100, acid: 1.28, yield: 1.0,
    rDM: 0.22, rPM: 0.2, rBO: 0.34, body: 0.4, tan: 0.28, colour: 0.3,
    fresh: ['lime', 'greenapple', 'wetstone'], ripeT: ['peach', 'lime', 'whiteflower'], over: ['honey', 'apricot', 'petrol'],
    line: 'Nobility. Needs a long autumn, a dry summer and your full attention.',
    born: 'The Rhine, first written down in 1435.',
    fact: 'Buds late, so it dodges frost, and ripens late, so it meets October instead.',
    trait: 'crown', risky: true,
  },
  rondo: {
    name: 'Rondo', kind: 'red', skin: '#4b2a63', skin2: '#7a4a94', blush: '#e0567a',
    bb: 22, fl: 278, ve: 580, ripe: 825, oeMax: 99, acid: 0.94, yield: 1.05,
    rDM: 0.56, rPM: 0.68, rBO: 0.6, body: 0.55, tan: 0.42, colour: 0.95,
    fresh: ['redcurrant', 'lingon', 'herbs'], ripeT: ['cherry', 'blueberry', 'violet'], over: ['blackberry', 'jam', 'cocoa'],
    line: 'Round, quick and inky. Wakes up early, sometimes too early.',
    born: 'Crossed in 1964. Long said to be Zarya Severa × St. Laurent, but its DNA says the first parent was Severnyi.',
    fact: 'One grandparent is an Amur vine from the far east of Asia, which is where the cold hardiness comes from.',
    trait: 'cheeks',
  },
  nova: {
    name: 'Pinot Nova', kind: 'red', skin: '#6a3358', skin2: '#9b567f', blush: '#f07a8c',
    bb: 34, fl: 300, ve: 650, ripe: 905, oeMax: 102, acid: 1.0, yield: 0.95,
    rDM: 0.72, rPM: 0.7, rBO: 0.55, body: 0.45, tan: 0.4, colour: 0.55,
    fresh: ['redcurrant', 'raspberry', 'herbs'], ripeT: ['cherry', 'strawberry', 'violet'], over: ['plum', 'smokedspice', 'jam'],
    line: 'Pinot Noir\'s child, with better manners about mildew.',
    born: 'Klosterneuburg, 1990. Pinot Noir × Malverina, bred by Ferdinand Regner.',
    fact: 'Turns up in Swedish sparkling rosé as well as in still reds.',
    trait: 'star',
  },
  cortis: {
    name: 'Cabernet Cortis', kind: 'red', skin: '#2f2350', skin2: '#574383', blush: '#7fae5a',
    bb: 36, fl: 302, ve: 645, ripe: 915, oeMax: 104, acid: 0.96, yield: 0.9,
    rDM: 0.74, rPM: 0.66, rBO: 0.72, body: 0.75, tan: 0.78, colour: 1.0,
    fresh: ['greenpepper', 'blackcurrant', 'herbs'], ripeT: ['blackcurrant', 'cocoa', 'pepper'], over: ['blackberry', 'liquorice', 'jam'],
    line: 'Dark, firm, and tastes of green pepper until it forgives you.',
    born: 'Freiburg, 1982. Cabernet Sauvignon × Solaris, bred by Norbert Becker.',
    fact: 'The green pepper smell is a molecule called a methoxypyrazine. Sun on the young bunches keeps it from building up.',
    trait: 'moustache',
  },
  pinot: {
    name: 'Pinot Noir', kind: 'red', skin: '#5a3566', skin2: '#8f6596', blush: '#e88a9a',
    bb: 36, fl: 312, ve: 700, ripe: 985, oeMax: 101, acid: 1.08, yield: 0.8,
    rDM: 0.26, rPM: 0.24, rBO: 0.28, body: 0.4, tan: 0.4, colour: 0.4,
    fresh: ['redcurrant', 'raspberry', 'herbs'], ripeT: ['strawberry', 'cherry', 'rose'], over: ['mushroom', 'plum', 'smokedspice'],
    line: 'Thin-skinned in every sense. Heartbreaking nine years, unforgettable the tenth.',
    born: 'Burgundy, many centuries ago.',
    fact: 'Its tight bunches and thin skins are an open invitation to grey rot.',
    trait: 'beret', risky: true,
  },
};
Object.assign(GRAPES, GRAPES_EU);
// what belongs in the ground of a place
export const grapesOf = siteId => { const l = SITES.find(x => x.id === siteId)?.land; return Object.keys(GRAPES).filter(g => GRAPES[g].land === l); };
export const WHITES = Object.keys(GRAPES).filter(g => GRAPES[g].kind === 'white');
export const REDS = Object.keys(GRAPES).filter(g => GRAPES[g].kind === 'red');

// Taste words. fam groups them for matching and for icons.
export const TAGS = {
  greenapple: ['green apple', 'orchard'], pear: ['pear', 'orchard'], quince: ['quince', 'orchard'], redapple: ['red apple', 'orchard'],
  lemon: ['lemon', 'citrus'], lime: ['lime', 'citrus'], orange: ['orange peel', 'citrus'], bloodorange: ['blood orange', 'citrus'],
  gooseberry: ['gooseberry', 'greenberry'], whitecurrant: ['white currant', 'greenberry'], grape: ['fresh grape', 'greenberry'],
  apricot: ['apricot', 'stone'], peach: ['peach', 'stone'], melon: ['melon', 'tropical'], mango: ['mango', 'tropical'],
  banana: ['banana', 'tropical'], lychee: ['lychee', 'tropical'], pineapple: ['pineapple', 'tropical'],
  elderflower: ['elderflower', 'floral'], whiteflower: ['white flowers', 'floral'], rose: ['rose', 'floral'], violet: ['violet', 'floral'], muscat: ['muscat grape', 'floral'],
  nettle: ['nettle', 'herbal'], herbs: ['fresh herbs', 'herbal'], mint: ['mint', 'herbal'], greenpepper: ['green pepper', 'herbal'], blackleaf: ['blackcurrant leaf', 'herbal'],
  redcurrant: ['redcurrant', 'redberry'], raspberry: ['raspberry', 'redberry'], strawberry: ['strawberry', 'redberry'], lingon: ['lingonberry', 'redberry'], cherry: ['cherry', 'redberry'], pomegranate: ['pomegranate', 'redberry'], rhubarb: ['rhubarb', 'redberry'],
  blackcurrant: ['blackcurrant', 'darkberry'], blueberry: ['blueberry', 'darkberry'], blackberry: ['blackberry', 'darkberry'], plum: ['plum', 'darkberry'], jam: ['jam', 'darkberry'], sloe: ['sloe', 'darkberry'], raisin: ['raisin', 'darkberry'],
  pepper: ['black pepper', 'spice'], whitepepper: ['white pepper', 'spice'], nutmeg: ['nutmeg', 'spice'], smokedspice: ['smoky spice', 'spice'], liquorice: ['liquorice', 'spice'], cocoa: ['cocoa', 'spice'], vanilla: ['vanilla', 'spice'], clove: ['clove', 'spice'],
  honey: ['honey', 'honey'], almond: ['almond', 'nutty'], hazelnut: ['hazelnut', 'nutty'], butter: ['browned butter', 'nutty'], oak: ['oak', 'nutty'],
  bread: ['fresh bread', 'bread'], biscuit: ['biscuit', 'bread'],
  smoke: ['smoke', 'earth'], chalk: ['chalk', 'earth'], wetstone: ['wet stone', 'earth'], mushroom: ['mushroom', 'earth'], petrol: ['petrol', 'earth'], tea: ['black tea', 'earth'], cloudberry: ['cloudberry', 'stone'],
  hay: ['hay', 'funk'], cider: ['farm cider', 'funk'], barnyard: ['barnyard', 'funk'],
};
Object.assign(TAGS, TAGS_EU);
export const tag = t => (TAGS[t] || [t])[0];
export const fam = t => (TAGS[t] || [t, 'earth'])[1];

export const COVERS = {
  clover: { name: 'Clover and vetch', soil: 3.5, vigour: 0.16, thirst: 1.0, critters: 1, frost: -0.3,
    line: 'Pulls nitrogen out of the air and gives it to your vines. More growth, more leaves.' },
  meadow: { name: 'Flower meadow', soil: 4.5, vigour: 0, thirst: 1.15, critters: 3, frost: -0.3,
    line: 'Poppies, cornflowers, bees. Slow, steady, and the whole neighbourhood moves in.' },
  rye: { name: 'Rye and grass', soil: 2.5, vigour: -0.18, thirst: 1.4, critters: 1, frost: -0.5,
    line: 'Drinks hard and calms wild vines down. For wet, rich ground.' },
  bare: { name: 'Bare hoed earth', soil: -6, vigour: 0.04, thirst: 0.75, critters: 0, frost: 0.7,
    line: 'No competition for water, and dark soil gives off warmth on frost nights. The worms leave.' },
};

export const SHOP = {
  nets: { name: 'Bird nets', cost: 9000, icon: 'net', line: 'Cuts bird losses by 85 %.' },
  station: { name: 'Weather station', cost: 5500, icon: 'station', line: 'Halves the error in your two-week forecast.' },
  kestrel: { name: 'Kestrel box', cost: 1200, icon: 'box', line: 'A box on a pole. If the soil is alive enough for voles, a kestrel moves in and the starlings move out.' },
  hotel: { name: 'Insect hotel', cost: 700, icon: 'hotel', line: 'Ladybirds and lacewings check in. Slows mildew a little by eating what spreads it.' },
  sheep: { name: 'Three Gute sheep', cost: 8500, icon: 'sheep', line: 'Mow and manure all winter. +2.5 living soil a year, less on soil that is already rich. They have names.' },
  compost: { name: 'Compost heap', cost: 2500, icon: 'compost', line: '+3 living soil every winter, less on soil that is already rich. Made of grape skins, prunings and patience.' },
  tank: { name: 'Rainwater tank', cost: 7000, icon: 'rain', line: 'Lets you water a thirsty block for one hand.' },
  steel: { name: 'Steel tank', cost: 9000, icon: 'steel', many: 5, line: 'One more batch. Keeps wine bright and exact.' },
  barrel: { name: 'Old oak barrel', cost: 5000, icon: 'barrel', many: 4, line: 'One more batch. Lets in a breath of air: rounder, nuttier.' },
  amphora: { name: 'Clay amphora', cost: 12000, icon: 'amphora', many: 3, line: 'One more batch. Made for skins: texture, spice, orange wine.' },
  room: { name: 'Tasting room and permit', cost: 16000, icon: 'room', line: 'Opens farm sales. The law asks for a paid visit of at least 30 minutes and allows 3 litres of wine per person.' },
  apprentice: { name: 'Apprentice Elsa', cost: 14000, icon: 'elsa', yearly: true, line: 'One more hand every week, this year.' },
};

// Animals that move in. need(state) must hold at the end of a season.
export const CRITTERS = {
  cat:       { name: 'Korken', kind: 'the cellar cat', when: 'Turns up in the first spring. You were not consulted.', perk: 'Company.', fact: 'Mouse taint in wine has nothing to do with mice. Korken would like that on record.' },
  worm:      { name: 'Earthworms', when: 'Living soil above 40', perk: 'Soil holds more water.', fact: 'A healthy square metre can hold several hundred. Their burrows soak up summer downpours.' },
  ladybird:  { name: 'Ladybirds', when: 'Clover or meadow, and living soil above 35', perk: 'Mildew spreads a little slower.', fact: 'One yellow species, Psyllobora, actually eats powdery mildew.' },
  bumblebee: { name: 'Bumblebees', when: 'A flower meadow', perk: '8 % more visitors on farm days.', fact: 'Vines do not need them. Grape flowers pollinate themselves, so the bees are here for the meadow.' },
  hedgehog:  { name: 'Hedgehog', when: 'Living soil above 48 and no sulphur this year', perk: 'Eats slugs, and snores in the leaf pile.', fact: 'Walks up to two kilometres a night looking for beetles.' },
  bat:       { name: 'Bats', when: 'Living soil above 52', perk: 'Eat the moths whose larvae open grapes to rot.', fact: 'Researchers in French vineyards have found grape moth DNA in bat droppings.' },
  kestrel:   { name: 'Kestrel', when: 'A kestrel box and living soil above 45', perk: 'Halves bird losses.', fact: 'People long thought it followed voles by ultraviolet trails. Researchers in Lund tested that and found it unlikely.' },
  lizard:    { name: 'Sand lizard', when: 'Living soil above 45 on dry, sunny ground', perk: 'Rare, and seems to know it.', fact: 'Males turn bright green in spring. Protected in Sweden.' },
  toad:      { name: 'Toad', when: 'A rainwater tank, or damp ground, and living soil above 50', perk: 'Eats weevils and asks for nothing.', fact: 'Can live for ten years or more in the same garden.' },
  lapwing:   { name: 'Lapwing', when: 'Living soil above 60', perk: 'Sings about it.', fact: 'In Swedish it is a tofsvipa, after the tuft on its head.' },
  glowworm:  { name: 'Glow-worms', when: 'Living soil above 66 and no sulphur this year', perk: 'The July night is lit for free.', fact: 'Not a worm but a beetle. The female glows green to be found.' },
  orchid:    { name: 'A wild orchid', when: 'Living soil above 75', perk: 'Your soil fungi are thriving. Wild ferments start stronger.', fact: 'Orchid seeds cannot sprout without the right fungus in the ground.' },
  // these only live further south
  mantis:    { name: 'A praying mantis', land: ['cz', 'it'], when: 'Uncut green between the rows and living soil above 40', perk: 'Eats what comes past, and judges the rest.', fact: 'It can turn its head and look at you over its shoulder. Hardly any other insect can.' },
  bee:       { name: 'Carniolan bees', land: ['si'], when: 'Clover, a meadow or a beehive', perk: 'Honey on the table: 8 % more guests on open days.', fact: 'Grey, gentle, and the only honey bee that may be kept in Slovenia.' },
  owl:       { name: 'A scops owl', land: ['es'], when: 'Living soil above 48', perk: 'One note, every three seconds, all night long.', fact: 'Hardly bigger than a starling. It lives on crickets and moths, and spends the winter in Africa.' },
  stork:     { name: 'A white stork', land: ['fr'], when: 'Living soil above 45', perk: 'The whole village comes to look: 10 % more guests on open days.', fact: 'In 1974 there were nine nests left in Alsace. An old one can weigh several hundred kilos.' },
};
export const critterHere = (k, land) => !CRITTERS[k].land || CRITTERS[k].land.includes(land);
