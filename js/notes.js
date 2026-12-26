// Words: Birgitta's letters, tips in the field, and the field book.
// Rule text is built from R, so the book can never disagree with the game.
import { R, kr, taxPerBottle } from './rules.js';
import { stageOf, bearing, cropAge } from './sim.js';
import { GRAPES } from './world.js';
import { PASS, BOOT } from './road.js';

const pc = x => Math.round(x * 100) + ' %';
export const WELCOME = (s, site) => ({
  title: `Welcome to ${s.name}`,
  body: [
    `My knees have retired, so the rest of me has to follow. The place is yours now. Two blocks of old ${GRAPES[site.old[0]].name} and ${GRAPES[site.old[1]].name}, one cellar, and a cat nobody admits to owning.`,
    'Three things I wish somebody had told me. Leave space between the leaves. Taste the berries before you believe the numbers. And never tell a buyer something the glass will contradict.',
    'You have seven vintages before the lease is up for renewal. Make something people drive a long way for.',
  ],
  sign: 'Birgitta',
});
export const LETTERS = {
  2: ['Your first winter with your own wine in the cellar. Blend before you sell: a little of one often fixes a lot of the other.', 'New vines need two summers before their first small crop, so plant for the person you will be then.'],
  3: ['You can tell a good year from a bad one by November. You can tell a good grower by what they do in a bad one.', 'If a summer refuses to ripen your reds, make rosé. If nothing ripens at all, make bubbles.'],
  4: ['Has the soil started to smell of mushrooms yet? That is money in the bank, only slower.', 'Restaurants pay more when they know you. Go back to the same doors.'],
  5: ['Half way. This is where I started to repeat myself, and where I should have started to write things down.', 'Try one tank you are not sure about.'],
  6: ['People ask me for the secret. It is mostly walking about.', 'Look at the best score you ever got and ask which part was weakest.'],
  7: ['Last one before the lease. Do not do anything clever. Do the ordinary things on the right day.', 'I will come for dinner in the spring. I am bringing the 2019.'],
  8: ['Seven vintages in the cellar. Bottle the last one, sell what you can, and give the rest to people you like.', 'Then we sit down with the lease and some coffee, and I tell you what I think.'],
  9: ['Still here? Good. The vines did not read the contract either.'],
};

// What an experienced neighbour would say, looking at your field right now.
export function tip(s) {
  const w = s.week, bl = s.blocks.filter(b => b.grape && !b.picked);
  if (w < 0) return 'Decide what the vines need this spring. Hands are few, so let the forecast and the grapes choose for you.';
  const crop = bl.filter(bearing), st = Math.max(-1, ...crop.map(stageOf));
  const sick = crop.find(b => (b.dm > 22 && GRAPES[b.grape].rDM < 0.9) || b.pm > 22), jungle = crop.find(b => b.canopy > 78), ripe = crop.filter(b => stageOf(b) >= 6), dry = bl.find(b => b.water < 18);
  if (ripe.length) return `${GRAPES[ripe[0].grape].name} is ripe enough for a dry wine. Waiting adds sugar and flavour, and costs acid. Every style has its own best moment.`;
  if (sick) return `There is mildew on the ${GRAPES[sick.grape].name}. Sprays protect clean leaves far better than they cure sick ones, so do not wait.`;
  if (jungle) return `The ${GRAPES[jungle.grape].name} is a jungle. Pull some leaves: air dries the bunches, and sun ripens them.`;
  if (dry) return 'The ground is dry. Mulch holds water, and so does living soil. A thirsty vine makes less sugar.';
  if (st < 1) return 'Quiet weeks. The vines wake when they have collected enough warmth above ten degrees.';
  if (st === 1) return 'Fresh buds are full of water and freeze at about one degree below zero. Keep an eye on the night forecast.';
  if (st === 2) return 'Shoots are running. Mildew likes warm rain and thick leaves, so protect before the rain, not after.';
  if (st === 3) return 'In flower. Vines pollinate themselves, and a cold wet week now means fewer berries. Nothing to do but hope.';
  if (st === 4) return 'Berries are hard, green and very sour. If you want fewer and better grapes, this is the time to drop fruit.';
  if (st === 5) return 'Berries are softening and colouring. From here every sunny day turns acid into something nicer, and the birds know it too.';
  return bl.length ? 'The young vines are building roots. They will thank you in a year or two.' : 'Everything is picked. Let the leaves fall.';
}
export const NEWS = {
  bud: g => `Buds are breaking on the ${g}.`, flower: g => `The ${g} is in flower. It smells faintly of honey and cucumber.`, veraison: g => `The ${g} is changing colour. Sugar is on its way in.`,
  ripe: g => `The ${g} is ripe. You can pick it, or gamble on another week.`, hail: (_, n) => `Hail. Ten minutes, and about ${Math.round(n.n * 100)} % of the crop is on the ground.`, heat: (_, n) => (n.bare ? 'Heatwave. Bunches without shade are getting sunburnt.' : 'Heatwave. Your leaves are doing their job as parasols.'),
};
export const TEND = {
  leave: 'You close the lid and go to bed.', stir: 'You punch down the cap until your shoulders complain. It foams with joy.', cool: 'You prop the door open. Night air rolls in along the floor.',
  warm: 'The little stove ticks. Within an hour the bubbling picks up.', top: 'You fill it to the brim and seal it. No air gets in.', so2: 'A pinch, stirred in. The tank goes very quiet and slightly offended.',
};

// ---------- the field book ----------
export const BOOK = {
  basics: { t: 'How it works', sections: () => [
    ['A year', [`A season runs from April to October in five chapters: spring, flowering, high summer, colouring and harvest. You plan each of the first four once, and the plan is carried out for as long as the chapter lasts. Harvest goes one week at a time, because a week is a long time for a ripe berry.`, `Every chapter gives you ${R.chapter.hands} hands (days of extra work), or ${R.chapter.hands + R.chapter.big} if you have more than ${R.chapter.perJob} planted blocks. Up to ${R.chapter.carry} carry over to the next. In harvest you get ${R.hands.perWeek} a week. A job covers the whole vineyard and costs one hand for every ${R.chapter.perJob} blocks, rounded up.`, `Winter is for bottling, selling, planting and pruning. Selling trips cost days: you have ${R.sale.days}, one more on a plot close to town and one fewer a ferry ride away.`, `After ${R.years} vintages the lease is reviewed on four things: wine, land, purse and friends. Then you can keep playing.`]],
    ['Vines', [`New vines give nothing for two seasons, then ${pc(R.cropByAge[3])} of a crop, then ${pc(R.cropByAge[4])}, then a full one. A full block is about ${R.block.kg} kg, or some ${Math.round(R.block.kg * 0.61 / 0.75 / 10) * 10} bottles.`, `Leaves feed the berries, but a thick canopy shades them and traps damp. Between ${R.canopy.idealLow} and ${R.canopy.idealHigh} % is best. One round of leaf pulling takes off ${R.canopy.leafWork}.`, `From the first colour to a ripe berry takes about six weeks. A hot August shortens that and a cold one stretches it, but time does half the work. Less fruit and shorter pruning speed it up.`, `Frost bites open buds below ${String(R.frost.hurtsBelow).replace('-', '−')} °C. Candles save ${pc(R.frost.candleSaves)} of what you would lose and cost ${kr(R.frost.candleCost)} a block. Smoky fires save ${pc(R.frost.fireSaves)} everywhere for ${R.frost.fireHands} hands.`]],
    ['Pruning', Object.values(R.prune).map(p => `${p.label}: ${pc(p.crop)} of a normal crop, ripens ${p.ripen > 1 ? 'faster' : p.ripen < 1 ? 'slower' : 'at the usual speed'}, ${p.depth > 0 ? 'depth +' + p.depth : p.depth < 0 ? 'depth −' + -p.depth : 'no change to depth'}.`)],
    ['Sprays', Object.values(R.spray).map(p => `${p.label}: blocks ${pc(p.dm)} of downy mildew, ${pc(p.pm)} of powdery, ${pc(p.bo)} of rot. ${p.note}`).concat([`Protection fades by ${pc(R.sprayFade)} a week and by about ${pc(R.sprayWash * 10)} for every 10 mm of rain.`])],
    ['Scoring a wine', [`Balance ${pc(R.weights.balance)}, fruit ${pc(R.weights.fruit)}, cleanliness ${pc(R.weights.clean)}, depth ${pc(R.weights.depth)}.`, 'Fruit asks whether you picked at the right moment for the style. Balance asks whether acid, body, grip, sugar and alcohol suit each other. Cleanliness is what the cellar did. Depth is living soil, old vines, wild yeast and a good blend.', `The four parts are averaged by those weights. Any part under ${R.weakest.under} also drags the whole wine down, so one bad corner hurts more than one brilliant one helps.`, 'A blend of two different wines gains depth, three gains more, and beyond that it gets crowded. A splash under 12 % counts only a little.']],
    ['The Long Way Round', ['Six places, one vintage in each. At every stop there are three stars to earn: a meal where every dish gets the right wine, the wine the place is known for, and a dare.', `The meal gets harder along the way. It takes ${PASS[0]} points on average at the first table and ${PASS[PASS.length - 1]} at the last. Weight should match weight, the wine should be at least as sharp and as sweet as the food, and grip wants fat or protein to hold on to.`, `One star opens the road to the next place. Without one you can stay a second vintage, and after that you may drive on whatever happened.`, `Two wines from each place travel in the boot, up to ${BOOT} bottles of each. Light wines get tired on the road and firm ones get better. You will pour them at the last table, and money hardly counts there.`, 'What you learn to make on the road works in your own vineyard too.']],
    ['Talking to a buyer', ['The bottle at the top of the talk is their purse. Up to the dark wine they say yes at once. Up to the end of the pale wine they can be talked into it. Every good answer pours in more, and every bad one drinks some of it.', `They start at ${pc(R.sale.reserve)} of what the wine is worth to them, and each point of interest adds a little. A name people know, old friendship and a wine to their taste all give you a better start.`, 'Somebody who is only polite stops halfway through the pale wine. Somebody who loves it goes all the way to the end.', 'Asking what they look for costs nothing and makes the dark wine reach further. You also get to know them better by saying true things they care about.', 'Your own words are judged twice: how you talk to this person, and what you know about wine and about the glass in front of you. A good line of your own can earn more than any of the written ones. A lie about the wine costs a lot.', 'Three good answers in a row, and they pull out a chair. That is one more cup of patience.', 'Before you name a price you can do two small things, like letting the wine breathe or promising it to nobody else.']],
    ['Selling', [`Selling ${R.sale.fullTrust} bottles or more to someone earns their full trust and your full share of reputation. Smaller sales earn less.`, `Reputation grows more slowly the more you have. A gain of 6 is worth about 4 when you are at 40.`, 'Buyers from other countries come to the winter fair. One selling day gets you in, and then you can visit every table.', 'People remember. They pick up last year\'s conversation, they quote you, and on a journey you may meet them again in another country.', `Alcohol tax takes about ${Math.round(taxPerBottle())} kr a bottle on everything you sell.`, `Each winter costs ${kr(R.money.yearly)} plus ${kr(R.money.perBlock)} per planted block.`]],
    ['If the money runs out', [`The village bank lends you ${kr(R.money.loan)} once and wants ${kr(R.money.loanBack)} back when you can afford it. After that, Evert next door buys a block for ${kr(R.money.evert)} and plants rapeseed on it.`]],
  ] },
  real: { t: 'What is real', sections: () => [
    ['Taken from life', [
      'The taste clocks, prices and article numbers of real bottles were read from Systembolaget\'s product pages in December 2026. The site shows no grip clock for most white, rosé and sparkling wines, so those are set to 1 here, or 2 to 3 where the text mentions grip.',
      'The photos of real bottles are Systembolaget\'s, shown straight from their site. The year on the label can be older than the one named beside it. Systembolaget has nothing to do with the game, and ordering, buying and picking up a bottle all happen with them. If a photo does not come through, you see a bottle we painted instead.',
      'Heat sums follow a thesis from the Swedish University of Agricultural Sciences, which measured 839, 888 and 937 growing degree days at Alnarp in 2011, 2012 and 2013.',
      'Farm sales have been legal since 1 June 2025, as a trial. Visitors must pay for a tour, lecture or tasting of at least 30 minutes, be 20 or older, and may buy at most 3 litres of wine each.',
      'Alcohol tax on wine is 29.58 kr per litre. Since 1 July 2026 small independent producers pay half.',
      'Vin Méthode Nature is a French private charter: hand-picked organic grapes, wild yeast, and less than 30 mg of sulphites per litre.',
      'The bars, kitchens and shops. All of them exist, and their addresses are in this book. We painted the rooms from descriptions, so expect the chairs to stand somewhere else. The people behind the bar are ours. So is Conny’s car park.',
      'The neighbours named on each plot are real estates.',
      'The grapes, their parents and their birthplaces, checked against the international vine register.',
      'The customs along the road. The closing of the mountain in Moravia, ivy hung over a farm gate, human towers, fiddlers in Ribeauvillé, a donkey race in Alba and Saint Urban’s day on 25 May: all of it happens, though not always the way it happens to you.',
      'Truffle hunting in Piemonte is done with a dog, at set times of the year, by people with a licence. Dry stone walls and human towers are both on UNESCO’s list of living heritage.',
      'The four kinds of bunches on Odile’s sorting table. Noble rot, grey rot and sour rot are three different things, and the first two are the same fungus in different weather.']],
    ['Simplified', [
      'Birds, rot, mildew and ripening follow real patterns, but the exact numbers are ours, tuned so that choices matter.',
      'Real vineyards need far more hands than this. Real fermentations need more than three visits. And nobody makes a wine that sells the same winter out of a big Langhe cask: Barolo waits for more than three years.',
      'The sulphites on your label are the ones you added. A real laboratory also counts the 10 to 30 mg a litre that most yeasts make by themselves, so some wines that just pass for natural here would not pass there.',
      'Living soil is one number here. In life it is a whole world.',
      'A real winemaker measures pH, free sulphur and a dozen other things. You have a nose, and a laboratory if you pay for it.']],
    ['Invented', ['Birgitta, Evert, Elsa, Margit, Jonte, every buyer and all the farms you can own. So are your teachers along the road, and everyone around their tables. Nobody who works at a real place has said anything in this game.']],
  ] },
};
export const SOURCES = [
  ['Systembolaget product pages', 'https://www.systembolaget.se/sortiment/vin/'],
  ['SLU thesis on growing degree days', 'https://stud.epsilon.slu.se/6899/11/linden_j_140924.pdf'],
  ['Skatteverket, alcohol tax rates', 'https://skatteverket.se/foretag/skatterochavdrag/punktskatter/alkoholskatt/skattesatser.4.4a47257e143e26725aecb5.html'],
  ['Decanter on Vin Méthode Nature', 'https://www.decanter.com/wine-news/natural-wine-receives-formal-recognition-vin-methode-nature-435358/'],
  ['VIVC, the international vine register', 'https://www.vivc.de/'],
  ['Wine Anorak on Swedish wine', 'https://wineanorak.com/2024/09/06/exploring-swedish-wine-1-introduction/'],
  ['Autentisté, the charter of natural growers in Moravia', 'https://www.autentiste.cz/charta-autentistu'],
  ['Slovenia.info on the osmica', 'https://www.slovenia.info/en/stories/osmicas-in-slovenia'],
  ['Brda dishes', 'https://www.brda.si/en/taste/cuisine/brda-dishes/'],
  ['Dry stone, Wikipedia', 'https://en.wikipedia.org/wiki/Dry_stone'],
  ['Langhe growers on Nebbiolo', 'https://www.langhevini.it/en/i-vitigni-del-territorio/nebbiolo/'],
  ['Regione Piemonte on truffle hunting', 'https://www.regione.piemonte.it/web/node/19363'],
  ['Castell, Wikipedia', 'https://en.wikipedia.org/wiki/Castell'],
  ['Alsace wine growers on their grapes', 'https://www.vinsalsace.com/en/tastes-and-colours/grapes-varieties/'],
  ['Penn State on sour rot', 'https://extension.psu.edu/grape-sour-rot'],
];
export const PETS = {
  cat: ['Korken permits this.', 'A purr like a small diesel engine.', 'Korken rolls over. It is a trap.', 'Korken looks at the barrels, then at you, with meaning.', 'You have been accepted, provisionally.', 'Korken has caught a cork. Congratulations are expected.'],
  sheep: ['“Baa,” says Gunilla.', 'Bengt looks straight through you.', 'Little My tries to eat your sleeve.'],
};
export const NAMES = {
  a: ['Sunday', 'Muddy', 'Quiet', 'Barefoot', 'Second', 'Borrowed', 'Wild', 'Long', 'Little', 'Slow', 'Crooked', 'Tuesday', 'Last', 'Humming'],
  b: ['Lizard', 'Boots', 'Swallow', 'Jetty', 'Nettle', 'Lantern', 'Gate', 'Rain', 'Hedge', 'Moon', 'Bicycle', 'Picnic', 'Toad', 'Drizzle'],
};
