// What a sharp buyer asks: not "do you know wine" but "do you know THIS wine". Every question is made from the bottle on the table,
// and the right answer is read from the wine itself. Sources for the facts: lab/talk/out/quiz.sources.md. Tested by lab/talk/quiztest.mjs.
// A second reader changed some of those facts on 24 December. For these the list above is out of date:
//   nogrip   https://wine.wsu.edu/grape-and-wine-phenolics-a-primer/ (the old figures were not in the review they came from)
//   pinkmix  https://fr.gaultmillau.com/en/news/pourquoi-le-rose-est-il-rose and https://www.taittinger.com/en/webzine/how-rose-champagne-is-made
//   sulphur  most yeasts make 10 to 30 mg a litre, a few under 10 or over 100
//   pepper   https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7551619/ (24 per cent in Australia, 31 in France, about 40 in the US)
//   bread    https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7828459/ (begins two to four months after bottling)
//   picked   https://archive.news.wsu.edu/?p=143504 (Merlot, one group; only a summary could be read)
//   longskins https://rawwine.com/learn/the-complexities-of-producing-orange-wines and https://www.decanter.com/premium/producer-profile-gravner-381970/
import { R, clamp } from './rules.js';
import { GRAPES, tag } from './world.js';
import { STYLES, bones, onSkins, sweetStyle, windowOf } from './cellar.js';

// ---------- reading the wine ----------
// Older wines, and wines carried from one country to the next, may lack `how` and `made`. A question that needs them is not asked then.
const only = (w, ...k) => !!w.styles?.length && w.styles.every(x => k.includes(x));
const some = (w, ...k) => !!w.styles?.some(x => k.includes(x));
const vessel = (w, v) => w.vessels?.length === 1 && w.vessels[0] === v;
const got = (w, ...t) => (w.tags || []).find(x => t.includes(x));
const fizz = w => w.type === 'petnat' || w.type === 'sparkling';
const sugar = w => (Number.isFinite(w.p?.rs) ? w.p.rs : null);
const dryish = w => w.type !== 'sweet' && (sugar(w) === null ? w.clocks[0] <= 1.2 : sugar(w) <= 5); // above that the yeast had a say in the alcohol too
const list = w => (w.grapes || []).filter(([g, x]) => GRAPES[g] && x > 0);
const lots = w => (Array.isArray(w.how) && w.how.length ? w.how : null);
// the bacteria wake up if the stove was lit in the long quiet, and at no other time
const candied = w => !!w.styles?.length && w.styles.every(sweetStyle); // sweet on purpose, and not because the yeast lay down
const malo = w => w.type !== 'sweet' && !!lots(w)?.every(h => h.acts?.[2] === 'warm');
const share = (w, f) => list(w).filter(([g]) => f(g)).reduce((a, [, x]) => a + x, 0), reds = w => share(w, g => GRAPES[g].kind === 'red');
const mg = n => `${n} milligram${n === 1 ? '' : 's'}`;
const counted = w => Number.isFinite(w.so2) && (w.so2 > 0 || !(w.p?.so2 > 0)); // a trace that was rounded away is not nothing
const cap = t => t[0].toUpperCase() + t.slice(1);
const near = (x, n) => Math.round(x / n) * n;
const curly = t => t.replace(/'/g, '’');
// some of the texts on the grapes' own pages start without a subject, which reads oddly in the middle of a sentence
const whole = t => t.replace(/^(Buds|Contains|Hangs|Turns|Takes) /, m => 'It ' + m.toLowerCase()).replace(/^(Unusually|First to|So fond) /, m => 'It is ' + m.toLowerCase()).replace(/^Thrown out/, 'It was thrown out');
const fits = (...t) => curly(t.find(x => x.length < 240) || '');

// ---------- grapes ----------
// Parents come from the grape's own page. Two of those texts say more than a pair of names, so they are spelled out here.
const CROSS = { rondo: ['Severnyi', 'St. Laurent'], veltlin: ['Tramín', 'one old vine from St. Georgen'] };
export const parents = g => { const m = GRAPES[g]?.born.match(/(?:^|[.:] )([^.×]+) × ([^,.]+)/); return CROSS[g] || (m ? [m[1].trim(), m[2].trim()] : null); };
const HOME = {
  riesling: ['The Rhine', 'de'], pinot: ['Burgundy', 'fr'], frankovka: ['Lower Styria', 'adria'], rebula: ['Goriška Brda', 'adria'], malvazija: ['The northern Adriatic', 'adria'], zelen: ['The Vipava valley', 'adria'], pinela: ['The Vipava valley', 'adria'],
  refosk: ['The Karst', 'adria'], pikolit: ['Friuli', 'adria'], nebbiolo: ['Piemonte', 'it'], barbera: ['Monferrato', 'it'], dolcetto: ['The Langhe', 'it'], arneis: ['Roero', 'it'], timorasso: ['The hills around Tortona', 'it'],
  xarello: ['Catalonia', 'es'], parellada: ['Catalonia', 'es'], garnatxa: ['Aragon', 'es'], carinyena: ['Aragon', 'es'], sumoll: ['The Penedès', 'es'],
  pinotgris: ['Burgundy', 'fr'], pinota: ['Burgundy', 'fr'], sylvaner: ['Austria', 'adria'],
};
// Left out because nobody agrees: Gewurztraminer (Alsace or the Palatinate) and Macabeu (the Ebro valley or the Penedès).
// The same grape under two names must not turn up as a right parent in the wrong pair.
const KIN = { Svatovavřinecké: 'laurent', 'St. Laurent': 'laurent', Tramín: 'traminer', 'a child of Traminer and a wild vine': 'traminer' }, kin = x => KIN[x] || x.split(' ')[0];
const PINKISH = ['souvignier', 'palava', 'gewurz', 'pinotgris']; // white wine grapes with pink skins
const PEPPERY = ['veltlin', 'frankovka', 'garnatxa']; // rotundone has been measured in these
const TERPENES = ['muscaris', 'palava', 'gewurz', 'moscato'];
const crossed = w => list(w).filter(([g, x]) => x >= 0.2 && parents(g)), settled = w => list(w).filter(([g, x]) => x >= 0.2 && HOME[g]);

// ---------- making a round ----------
const GOOD = [
  '“That is the first straight answer I have had this week.”', 'It is written down. With a pen, so it counts.', '“Yes. I knew that. I wanted to know if you did.”', '“Right. Most people look at their shoes when I ask that.”',
  'A slow nod, as if a small door had opened somewhere.', '“Thank you. The last one said ‘passion’.”', '“Short and clear. I can work with that.”', 'Somebody nearby has stopped talking in order to listen.',
  '“Correct. I had a trick question ready, and now it is wasted.”', '“Exactly. Say it like that to everybody.”', '“Good. Now I believe the rest of it as well.”',
];
// and three that only suit a question about what went on in the cellar
const THERE = ['“Good. You were there when it happened.”', '“So you do make it yourself. One has to check.”', '“That is what the glass says too.” Another sip, a longer one.'];
// and a pool for the times when the right answer is to own up to something
const OWN = ['“Thank you. Most people blame the glass.”', '“That is the first straight answer I have had this week.”', '“Good. Now I believe the rest of it as well.”', '“Right. Most people look at their shoes when I ask that.”', 'A slow nod. “I had noticed. I wanted to know if you had.”', '“I can work with somebody who says that out loud.”'];
const pairOf = x => (Array.isArray(x) ? x : [x, '']);
// The three lines are chosen together, so that the right one is just as often the shortest as the longest
function trio(r, yes, half, no) {
  const all = []; for (const y of yes) for (const h of half) for (const n of no) all.push([pairOf(y), pairOf(h), pairOf(n)]);
  const rank = ([y, h, n]) => (h[0].length >= y[0].length) + (n[0].length >= y[0].length), want = r.int(0, 2), fit = all.filter(x => rank(x) === want);
  return r.pick(fit.length ? fit : all);
}
// far: nothing the grower did by hand, so no “you were there”. own: the right line is a confession.
function build(id, r, { ask, yes, half, no, fact, far, own }) {
  const [y, h, n] = trio(r, yes, half, no), pool = own ? OWN : (far ? GOOD : [...GOOD, ...THERE]).filter(x => y[0].length <= 45 || !x.includes('Short and clear'));
  const line = ([label, reply], right, gain) => ({ kind: 'why', label, right, gain, reply: reply || r.pick(pool) });
  return { kind: 'why', id, ask: r.pick(ask), fact: Array.isArray(fact) ? r.pick(fact) : fact, opts: r.shuffle([line(y, true, r.int(12, 14)), line(h, false, r.int(5, 8)), line(n, false, -r.int(4, 7))]) };
}
export const WHY = [];
const Q = (id, ok, text) => WHY.push({ id, ok: (w, s) => !!ok(w, s), make: (w, s, r) => build(id, r, text(w, s, r)) });

// ---------- grip and colour ----------
Q('grip', w => ['red', 'orange'].includes(w.type) && w.clocks[3] >= 4 && w.styles?.some(onSkins), () => ({
  far: true, ask: ['“It holds on to my gums. What is doing that?”', 'A tongue is run along the teeth. “Where does that come from?”', '“It dries me out, in a nice way. Who is responsible?”'],
  yes: ['“Tannin, from the skins.”', '“Tannin. It came out of the skins and the pips while the wine lay on them.”', ['“The skins. Tannin from them grabs what makes your spit slippery.”', '“That is disgusting, and I am going to repeat it.”']],
  half: [['“A very small cat, by the feel of it.”', '“With tiny claws. Go on.”'], ['“Something the grape made so that nobody would eat it too early.”', '“True of many things I like. What is it called?”'], ['“The grape. It has opinions.”', '“Which part of the grape?”']],
  no: [['“The acid. That is what dries a mouth.”', '“Acid makes it water. This is doing the opposite.”'], ['“The alcohol.”', '“Alcohol warms. This one grabs.”'], ['“The sulphites. You always feel them on the gums.”', '“I never once have. And I have tried.”']],
  fact: 'Tannin binds the proteins that make saliva slippery, so your mouth feels dry. It sits in skins and pips, which is why wines that ferment on their skins have so much more of it.' }));

Q('nogrip', w => w.clocks[3] <= 2.2 && !!w.styles?.length && !w.styles.some(onSkins), w => ({
  ask: ['“It slides straight down. Why is there nothing to hold on to?”', '“No grip at all. Did you forget something?”', ...(fizz(w) ? [] : ['“Smooth as a pebble. Where did the tannin go?”'])],
  yes: ['“It stayed in the skins.”', some(w, 'rose') || reds(w) > 0 ? '“I pressed early. The tannin stayed behind in the skins.”' : '“I pressed straight away. The tannin stayed behind in the skins.”', '“It never saw much of the skins, and that is where grip lives.”'],
  half: [['“It took its shoes off at the door.”', '“A polite wine. And the real reason?”'], ['“I am saving the grip for a red.”', '“That is a plan. It is not a reason.”'], ['“I took the edges off, one at a time, with a very small file.”', '“I almost believed the file.”']],
  no: [['“It is young. The grip comes with age.”', '“It goes with age. You have it backwards.”'], ['“Filtering. That takes the tannin out.”', '“A filter takes out lumps.”'], ['“The cold. A cool cellar makes the tannin sink to the bottom and stay there.”', '“Then I would like to buy some of that cold.”']],
  // wine.wsu.edu, a primer on phenolics
  fact: 'The building blocks of tannin come to 10 to 50 milligrams a litre in white wine, and up to 800 in red. Most of the difference is time on the skins.' }));

Q('red', w => w.type === 'red' && w.styles?.length && w.styles.every(k => STYLES[k]?.type === 'red'), w => ({
  // Rondo is said to be red all the way through, so nothing is claimed about clear juice when it is in there
  ask: ['The glass is held up against a lamp. “Where was all this colour before you made wine of it?”', ...(share(w, g => g === 'rondo') ? ['“Such a colour. Where does it live, in a grape?”'] : ['“Most red grapes are clear inside. So how did this get red?”', '“If I squeeze a red grape, the juice is almost white. Explain this, then.”'])],
  yes: ['“It sat in the skins.”', '“From the skins. The wine lay on them until they let go of it.”', '“The skins. Warmth and time draw the colour out.”'],
  half: [['“It blushed. I told it about you.”', '“What did you say? No. Later.”'], ['“All of it is from the grapes. I promise.”', '“Nobody had accused you of anything.”'], ['“Slowly, and mostly on my hands and the only good shirt I own.”', '“That is where it went. Where did it come from?”']],
  no: [...(share(w, g => g === 'rondo') ? [] : [['“The juice. A ripe grape has red juice.”', '“Bite one in half some day.”']]), ['“The cask. Wine darkens in wood.”', '“Whisky does. And it does not turn this colour.”'], ['“The air. It starts out pale and darkens as it breathes, like an apple.”', '“An apple goes brown. So does a wine.”']],
  fact: 'The colour is made of anthocyanins, and in nearly all red grapes they sit only in the skin. That is how Champagne can press white wine out of black grapes.' }));

Q('pink', w => w.type === 'rose' && only(w, 'rose'), () => ({
  ask: ['“This pink. How long did it take?”', '“Such a colour. Years of work, or one afternoon?”', '“How do you get it pink, and not red?”'],
  yes: ['“A few hours on the skins.”', '“An afternoon. The skins went in, and the skins came out.”', '“A few hours with the skins, and then I pressed before it got serious.”'],
  half: [['“As long as a good lunch.”', '“That is nearly an answer. Lunch with whom?”'], ['“Longer than it will take you to drink it.”', '“Everything takes longer than that.”'], ['“I looked away for a moment, and there it was.”', '“How long is a moment, in your cellar?”']],
  no: [['“No time. You stir some red into a white.”', '“In Champagne, yes. Not in this one.”'], ['“Two weeks. Colour takes its time.”', '“In two weeks you would have a red.”'], ['“It came out red, and then I bleached it a little with sulphur, like everybody.”', '“I will forget you said that. I will need a moment.”']],
  fact: 'A rosé usually spends between two and twenty hours on its skins. Much longer than that, and it is on its way to being a light red.' }));

Q('pinkmix', w => w.type === 'rose' && some(w, 'light', 'classic', 'botte') && some(w, 'fresh', 'orange', 'skins') && !some(w, 'rose'), w => ({
  ask: ['“This pink did not come from an afternoon on the skins. What did you do?”', '“An unusual rosé. How did it get its colour?”'],
  yes: [...(reds(w) <= 0.4 ? ['“There is some red in it.”', '“I blended it. There is some red wine in there.”'] : ['“It is a blend.”', '“I blended it. A red, and something paler.”']), '“A red and a paler one met in the cellar, and I did not separate them.”'],
  half: [['“The red one was lonely.”', '“So you found it some company. Of what kind?”'], ['“By accident, and then on purpose.”', '“That is how most good things start. More detail, please.”']],
  no: [['“A few hours on the skins, like every rosé.”', '“Not this one. There is a real red in here.”'], ['“It is a white that got old. They turn pink.”', '“They turn gold, and then brown.”'], ...(share(w, g => PINKISH.includes(g)) ? [] : [['“The grapes were pink.”', '“Pink grapes make white wine. Mostly.”']])],
  fact: 'Most rosé gets its colour from a few hours on the skins. Rosé champagne is the famous exception: it is often white wine with 5 to 20 per cent of still red added.' }));

Q('amber', w => w.type === 'orange' && w.styles?.every(k => STYLES[k]?.type === 'orange'), () => ({
  ask: ['“White grapes, and a colour like a varnished boat. How?”', '“There is no orange in orange wine. So who painted it?”', '“Nobody would guess this came from white grapes. What did you do to them?”'],
  yes: ['“I left the skins in.”', '“The skins. The juice fermented with them still in it, the way a red does.”', '“I made it like a red. The skins stayed in, and they gave it that.”'],
  half: [['“I left it out in a sunset.”', '“Which one? They vary.”'], ['“Nothing. I went away, and it did this by itself.”', '“Lazy and correct are sometimes the same thing.”'], ['“I forgot to press.”', '“For how long does one forget?”']],
  no: [['“It is old. Whites go orange with age.”', '“They go gold, and then brown. This one is lit from the inside.”'], ['“The clay. A jar gives off its colour.”', '“Then my flowerpots owe me a great deal of wine.”'], ['“It had too much air. Orange wine is a white that has rusted.”', '“That is a fault with good lighting. This is not that.”']],
  fact: 'White grape skins hold tannins and other phenols. Soak them in the wine for days, let a little air at them, and they turn it gold, amber or orange.' }));

Q('skintime', w => ['orange', 'skins', 'light', 'classic', 'botte'].some(k => only(w, k)), w => {
  const k = w.styles[0], pale = k === 'orange' || k === 'skins';
  return {
    ask: ['“How long did it lie on its skins?”', '“The skins. When did you take them out?”', '“Skins in, skins out. How much time in between?”'],
    yes: { orange: ['“Two weeks.”', '“Two weeks. Then I pressed.”', '“About two weeks, and I tasted it every day to be sure.”'], skins: ['“Until spring.”', '“All winter. I pressed in the spring.”', '“Until spring. Months, not weeks. I had almost got used to having them around.”'], light: ['“One week.”', '“A week, in whole bunches.”', '“About a week. Any more, and it would have started to grow muscles.”'],
      classic: ['“Three weeks.”', '“Three weeks. I pushed them down every day.”', '“About three weeks. My shoulders could give you the exact number of hours.”'], botte: ['“A month.”', '“About a month, held under with boards.”', '“A month. There were boards across the cask, so that they could not float up.”'] }[k],
    half: [['“Until my back gave up.”', '“And when was that? In days?”'], ['“Ask the skins. They were there the whole time.”', '“They are not here. You are.”'], ['“Long enough to get a name.”', '“What was it called? No. How long?”']],
    no: { orange: [['“A few hours. More would ruin it.”', '“In a few hours you get a slightly nervous white.”'], ['“Two days. White skins cannot take any more than that.”', '“They can take a whole winter, if you ask them nicely.”']], skins: [['“Two weeks. Then they are empty.”', '“They are nowhere near empty. And neither is this.”'], ['“Two days. White skins cannot take any more than that.”', '“Then who did all this?”']],
      light: [['“Three weeks. A red needs three weeks.”', '“A red like this one does not. Smell it.”'], ['“One night.”', '“In one night it blushes. This got further than that.”']], classic: [['“Two days. The colour is out by then.”', '“Some of the colour. The grip had barely got its boots on.”'], ['“Until spring. The longer, the better.”', '“Then we would be chewing it.”']],
      botte: [['“One week. After that the skins are empty.”', '“The pips have barely started by then.”'], ['“Two days. The colour is out by then.”', '“And who made all this grip? The boards?”']] }[k],
    fact: pale ? 'In a trial with two Italian white grapes, the phenols in the wine had doubled after two days on the skins. After two weeks there were four times as many as without skins.' : 'Colour comes out of the skins early, during the first half of the ferment. Tannin keeps on coming for weeks, more slowly, and towards the end mostly from the pips.' };
});

// ---------- bubbles ----------
Q('ancestral', w => w.type === 'petnat', () => ({
  ask: ['“Bubbles. Who made them?”', '“It is alive in there. How did the fizz get in?”', 'The glass is held up to one ear. “It is talking. Who taught it that?”'],
  yes: ['“The yeast.”', '“The yeast. I bottled it before it was finished.”', '“The first fermentation. It ended in the bottle, with the lid on.”', '“Yeast. It was still eating when I put the cap on, so the gas had nowhere to go.”'],
  half: [['“I shut the door before everybody had left.”', '“Poetry. Who was still inside?”'], ['“A great many of them, working nights.”', '“The yeast. You may say yeast.”'], ['“They were in there when I got it.”', '“When you got it from yourself?”']],
  no: [['“Sugar and new yeast in every bottle, like in Champagne.”', '“That is the other way. This one fermented once.”'], ['“I put gas in it. Like soda water.”', '“I did not hear that, and neither did the wine.”'], ['“The grapes. Some of them are fizzy already on the vine.”', '“I would like to see that vine. From a distance.”']],
  fact: 'Pét-nat is bottled while its first fermentation is still running. Champagne starts as a finished, dry wine that gets sugar and yeast and ferments all over again.' }));

Q('second', w => w.type === 'sparkling', () => ({
  ask: ['“Very fine bubbles. Who made them?”', '“How did the fizz get in? The long version, please.”', '“These bubbles have manners. Where did they learn that?”'],
  yes: ['“A second fermentation, in this very bottle.”', '“Yeast. It got a little sugar, a cap on top, and months to think about it.”', '“It fermented twice. The second time the lid was on.”'],
  half: [['“Patience, and a wall full of bottles to turn.”', '“That is what it costs. What does it do?”'], ['“The yeast did it. I held the bottle.”', '“The yeast does everything. How many times?”'], ['“One at a time.”', '“I can see that. It is hypnotic.”']],
  no: [['“I bottled it before the first fermentation was over.”', '“That is pét-nat. This one went round twice.”'], ['“I pumped in the gas. It is quicker, and nobody can taste it.”', '“I can. And you did not.”'], ['“The chalk. It fizzes with the acid.”', '“That is a school experiment. It ends with a mop.”']],
  fact: 'About 24 grams of sugar a litre go into the bottle with the new yeast. The gas has nowhere to go, and ends up at some six atmospheres of pressure.' }));

Q('pressure', w => fizz(w), w => (w.type === 'petnat' ? {
  far: true, ask: ['“How much pressure is there in the bottle?”', '“Do I need a helmet to open this?”'],
  yes: ['“Two to four atmospheres.”', '“Two to four. Point it at the wall anyway.”', '“Two to four atmospheres. That is about half of what a champagne has.”'],
  half: [['“Enough to keep you polite.”', '“I am always polite. How much?”'], ['“Ask the ceiling in my cellar.”', '“I am asking you. The ceiling has suffered enough.”'], ['“Less than you fear and more than you would like.”', '“That is also how I describe my taxes.”']],
  no: [['“Six, the same as champagne.”', '“Then it would have left without us.”'], ['“None. The bubbles are made when you pour.”', '“Then what was that noise?”'], ['“Ten or twelve. All sparkling wine has that.”', '“That is not a bottle. That is a cannon.”']],
  fact: 'Four grams of sugar in a litre make about one atmosphere. Pét-nat usually ends up at two to four, and champagne at five to seven.',
} : {
  far: true, ask: ['“How much pressure is there in the bottle?”', '“Do I need a helmet to open this?”'],
  yes: ['“Five or six atmospheres.”', '“Five or six. Keep a thumb on the cork.”', '“Five or six atmospheres. That is more than twice what a car tyre has.”'],
  half: [['“Enough to keep you polite.”', '“I am always polite. How much?”'], ['“Ask the ceiling in my cellar.”', '“I am asking you. The ceiling has suffered enough.”'], ['“More than you would think, going by how calm it looks.”', '“The calm ones are the worst. How much?”']],
  no: [['“About two, like a car tyre.”', '“Then you could use a thinner bottle.”'], ['“None, until you take the cork out.”', '“It is the cork that would disagree.”'], ['“One. The bottle is only heavy because it looks expensive.”', '“It is heavy because somebody lost a cellar once.”']],
  fact: 'Four grams of sugar in a litre make about one atmosphere of pressure. The usual 24 grams give six, and that is why the glass is so thick.' }));

// ---------- alcohol and sugar ----------
Q('alcohol', w => dryish(w) && w.type !== 'sparkling' && w.alc >= 7 && w.alc < 15.5, w => {
  const a = w.alc.toFixed(1);
  return {
    ask: [`“${a} per cent. Who decided that?”`, `“It says ${a} on the label. What settled the number?”`, `“${a} per cent alcohol. Why not one more, or one less?”`],
    yes: ['“The sugar in the grapes.”', '“The day I picked. Yeast turns the sugar into alcohol, and that was what there was.”', '“The sugar on picking day. The yeast did the rest.”'],
    half: [['“They ate until the plate was empty.”', '“The yeast always does. Who filled the plate?”'], ['“We voted. The yeast won.”', '“They always do. There are more of them.”'], ['“The weather. I only signed for it.”', '“Close. What did the weather put in the grapes?”']],
    no: [['“How long it fermented. Every week adds a little more.”', '“When the sugar is gone, you can wait until Easter. Nothing happens.”'], ['“Its age. Wine gets stronger as it lies.”', '“Then I would have to lock my grandmother’s cupboard.”'], ['“The yeast. A strong yeast makes a strong wine.”', '“Even a strong one needs something to eat.”']],
    fact: `About 17 grams of sugar in a litre of juice become one per cent of alcohol. For ${a} per cent the yeast had to eat roughly ${near(w.alc * 17, 5)} grams.` };
});

Q('must', w => dryish(w) && w.type !== 'sparkling' && w.alc >= 10 && w.alc < 15.5, w => { // below ten per cent the juice is not far more than a cola
  const n = near(w.alc * 17 + (sugar(w) || 0), 10);
  return {
    ask: ['“The day you picked. How much sugar was in a litre of the juice?”', '“Before the yeast got to it. How sweet was this, in grams?”'],
    yes: [`“About ${n} grams.”`, `“Around ${n} grams a litre.”`, `“About ${n} grams. All the alcohol in there used to be sugar.”`],
    half: [['“Enough for the wasps to learn my name.”', '“And how many grams is that, in wasps?”'], ['“More than in a soft drink.”', '“It is. How much more?”'], ['“I stopped counting when my fingers stuck together.”', '“A scientific method. And the number?”']],
    no: [['“About 60. Wine grapes are sour little things.”', '“Little, yes. And packed with sugar. That is the trick.”'], ['“Hardly any. It is a dry wine.”', '“It is now. Somebody ate the evidence.”'], ['“About 40 grams. The rest of the alcohol comes from the yeast itself.”', '“The yeast brings an appetite. Nothing else.”']],
    fact: 'Cola has about 106 grams of sugar in a litre. Juice for wine has far more, and the yeast needs it: 17 grams give only one per cent of alcohol.' };
});

const SWEETNOSE = ['honey', 'apricot', 'peach', 'mango', 'lychee', 'muscat', 'raisin', 'strawberry', 'jam', 'melon', 'banana', 'vanilla', 'pineapple'];
Q('dry', w => w.type !== 'sweet' && sugar(w) !== null && sugar(w) <= 2 && got(w, ...SWEETNOSE), w => {
  const t = tag(got(w, ...SWEETNOSE));
  return {
    ask: [`“It smells of ${t}. So how sweet is it?”`, `“${cap(t)}, my nose says. How much sugar did you leave in?”`],
    far: true, yes: ['“It is dry. Only the smell is sweet.”', '“Next to none. It is dry.”', '“It is dry. A gram or two in a litre, at the most. Only the smell is sweet.”', '“Dry. Your nose is guessing.”'],
    half: [['“Sweet enough to make you ask.”', '“I ask about everything. It is an illness.”'], ['“That depends on who is smelling it.”', '“I am. And on paper?”'], ['“It is a sweet wine at heart. It just never got the money.”', '“I know people like that.”']],
    no: [['“About thirty grams. You can smell it.”', '“You cannot smell sugar. Try with the jar at home.”'], [`“Medium. ${cap(t)} is a sweet thing, after all.”`, '“Taste it again. Hold your nose this time.”'], ['“Quite sweet. Fruity and sweet are two words for the same thing.”', '“They are two words for two things. That is why there are two.”']],
    fact: 'Sugar has no smell. We call some scents sweet because we usually meet them together with sugar, and the brain fills in the rest.' };
});

Q('leftover', w => sugar(w) > 10 && !!w.styles?.length && !w.styles.some(sweetStyle), w => {
  const n = Math.round(sugar(w));
  return {
    own: true, ask: n > 42 ? ['“There is a lot of sugar in here. Was that the plan?”', '“This is sweet. I do not think you meant it to be. What happened?”'] : ['“There is some sugar in here. Was that the plan?”', '“It is not quite dry. What happened?”'],
    yes: ['“The yeast got tired and stopped.”', '“The yeast lay down before the sugar was gone. That is what it left.”', '“The yeast gave up early.”'],
    half: [['“It is the plan now.”', '“I respect a flexible plan.”'], ['“Let us call it a gift.”', '“From whom?”'], ['“It wanted to be liked. We have all been there.”', '“Some of us are still there.”']],
    no: [['“That is not sugar. It is just ripe fruit.”', `“It is about ${n} grams a litre. I have a tongue.”`], ['“It will ferment away in the bottle. Do not worry.”', '“That is exactly what I am worried about.”'], ['“All natural wine keeps a bit of sugar.”', '“Most of it is as dry as an instruction manual.”']],
    fact: 'Yeast can stop because it is cold, hungry or worn out by alcohol. In the EU a wine may be called dry with up to 4 grams of sugar a litre, or up to 9 if the acid is high.' };
});

Q('stillsweet', w => w.type === 'sweet' && candied(w), w => ({
  ask: ['“Why is it still sweet? Did the yeast go home?”', '“All that sugar. Why did the yeast leave it?”', '“Yeast eats sugar, I was told. It missed some.”'],
  yes: ['“The yeast gave up.”', '“There was more than it could eat.”', '“There was too much sugar for it. The yeast gave up first.”', '“The yeast drowned in its own work. The alcohol stopped it before the sugar was gone.”'],
  half: [['“It was full. It had to lie down.”', '“I have had dinners like that.”'], ['“It left a tip.”', '“Generous. Why did it leave at all?”'], ['“I asked it very nicely to stop.”', '“And it listened? Mine never does.”']],
  no: [['“I put sugar in at the end. Everybody does.”', '“Say that a bit lower. You did no such thing.”'], ['“It is young. The sugar goes away with age.”', '“The sugar stays. It will outlive both of us.”'], ['“Sweet grapes always make sweet wine.”', '“Then every wine would be sweet. They all start out as sugar.”']],
  fact: `Very sweet juice is hard on yeast from the first day, and the alcohol it makes finishes it off. What it cannot eat stays in the wine${sugar(w) ? `: about ${near(sugar(w), 5)} grams a litre in this one` : ''}.` }));

Q('straw', w => only(w, 'straw'), () => ({
  ask: ['“You hung them in an attic. For months. What for?”', '“What happens to a grape in an attic?”'],
  yes: ['“The water leaves. The sugar stays.”', '“It dries. The water goes out of the window, and nearly all the sugar stays.”', '“It loses weight, and only in the right places.”'],
  half: [['“It has time to think about what it wants to be.”', '“And what did it want to be?”'], ['“The mice had a wonderful autumn.”', '“They always do. And the grapes?”'], ['“It gets a view.”', '“For the price I hope it was a good one.”']],
  no: [['“It goes on ripening up there, like a banana.”', '“A grape stops ripening the moment you cut it.”'], ['“The straw gives it the colour and the sweetness.”', '“Have you tasted straw? No? I have.”'], ['“It ferments up there.”', '“Then you would have an attic full of vinegar.”']],
  fact: 'Grapes do not go on ripening after they are picked. They only dry out. In Czech law a straw wine normally needs grapes that have dried for at least three months, on straw or hung up.' }));

Q('noble', w => only(w, 'noble'), w => ({
  ask: ['“Rotten grapes. And for that you charge extra?”', '“You picked these mouldy, on purpose. Convince me.”', '“What did the rot do for you, apart from looking terrible?”'],
  yes: ['“It let the water out.”', '“It let the water out and left the sugar.”', '“The mould pricks the skin, the water leaves, and most of the rest stays.”', '“It dried the berries where they hung. What is left is mostly sugar, acid and honey.”'],
  half: [['“I was late, and then I was lucky.”', '“That is how it was invented, I think.”'], ['“It is not rot if you say it in French.”', '“Pourriture noble. You are right. It helps.”'], ['“It kept the neighbours away.”', '“An effect. Not the effect.”']],
  no: [['“The mould makes sugar.”', '“It eats sugar. The water just leaves faster.”'], ['“It is another mould altogether. The good kind never turns bad.”', '“It is the same one. The weather decides which way it goes.”'], ['“It killed the acid, so now you taste the sweetness.”', w.clocks[2] >= 8.6 ? '“Taste again. Without the acid this would be jam.”' : '“It nibbles at the acid. The sweetness is there because the water left.”']],
  fact: 'Noble rot and grey rot are the same fungus, Botrytis cinerea. Misty mornings and dry, sunny afternoons make it noble. Weeks of rain make it plain rot.' }));

// ---------- what was added, and who did the work ----------
// Traditional method wine gets sugar and new yeast for its second round, so the questions about wild yeast and nothing added leave it alone.
Q('sulphur', counted, w => {
  const n = w.so2;
  return {
    // with nothing added “none” would be a full answer to “how much did you put in”, so then the question is what the bottle holds
    ask: n ? ['“How much sulphur did you put in? In milligrams.”', '“Sulphites. How much did you add?”', '“And the sulphur? I would like a number.”'] : ['“Free from sulphites, then?”', '“You added no sulphur. So there is none in it?”', '“May I write ‘no sulphites’ on the board?”'],
    yes: n ? [`“${mg(n)} a litre.”`, `“${mg(n)} a litre, counting every pinch.”`, `“${n} in a litre. I weighed it, and then I weighed it again to be sure.”`] : ['“Not quite. The yeast makes a little.”', '“Almost. I added nothing, but yeast makes a bit on its own.”', '“There is always a trace. The yeast makes it, and it never asks me first.”'],
    half: n ? [['“A pinch. I used the small spoon.”', '“How small is your small spoon?”'], ['“Less than there is in a bag of dried apricots.”', '“Everything is less than a bag of dried apricots. And the number?”'], ['“As little as I dared.”', '“And how brave are you, in milligrams?”']]
      : [['“None that I know of.”', '“Then somebody in there has not told you.”'], ['“I looked at the bag. It looked at me.”', '“So the bag is still closed. And the yeast?”'], ['“I lost the spoon in March, and then it was too late to start.”', '“Never find it. But the yeast has its own spoon.”']],
    no: n ? [['“None at all. It is free from sulphites.”', '“That is not what the wine says. And no wine is, quite.”'], ['“I am not sure. You put in what the recipe says.”', '“Somebody has to know. I had hoped for you.”'], ...(n < 150 ? [['“About 200, like everybody else. Wine does not survive without it.”', '“That is the legal limit for a dry white. It is not a target.”']] : [])]
      : [['“Not one sulphite in the whole bottle.”', '“Then your yeast is the first of its kind. They all make some.”'], ['“I had to put a little in. The law has a minimum.”', '“There is no minimum. There is only a maximum.”'], ['“If you add nothing, there is nothing.”', '“You forget the yeast. It would be hurt.”']],
    fact: n === 0 ? 'Yeast makes sulphites by itself, usually 10 to 30 milligrams a litre. Above 10 the label has to mention them, even if nobody added any.' : n <= R.naturalLimit ? 'The French charter Vin Méthode Nature stops at 30 milligrams a litre in all. In the EU an ordinary dry red may hold 150, and a dry white 200.' : 'How well sulphites work depends on the pH. At 3.0 about 6 per cent of the free part does any work, at 3.5 only 2. So a sharp wine gets by with less.' };
});

Q('yeast', w => w.type !== 'sparkling' && (w.allWild === true || lots(w)?.every(h => h.yeast === 'packet')), w => (w.allWild ? {
  ask: ['“Who did the fermenting?”', '“The yeast. Did you buy it, or was it there already?”', '“Somebody turned this juice into wine. It was not you. Who?”'],
  yes: ['“Wild yeast.”', '“Wild yeast, from the grapes and the walls.”', '“Nobody I bought. They came in on the grapes, or live in the walls.”', '“Wild yeast, from the skins and the cellar. I only opened the door.”'],
  half: [['“Strangers. We never got their names.”', '“Wild ones, then. They do not leave a card.”'], ['“It started by itself one night. I was asleep.”', '“You were. Who was awake?”'], ['“A lot of very small volunteers.”', '“And what do we call them?”']],
  no: [['“Nobody. Juice turns into wine by itself.”', '“Something always does it. It is small, and it deserves a mention.”'], ['“Bacteria. They make the sugar into alcohol.”', '“They make alcohol into vinegar. That is the next chapter.”'], ['“The sugar. When it is ripe enough it turns into alcohol.”', '“Not without help. Try it with a bag of sugar.”']],
  fact: 'Lemon-shaped yeasts often start a wild ferment. Most of them are gone before the wine reaches ten per cent, and Saccharomyces, the one in bread and beer, finishes the job.',
} : {
  ask: ['“Who did the fermenting?”', '“The yeast. Did you buy it, or was it there already?”', '“Wild yeast, or a packet? I will not be angry.”'],
  yes: ['“A packet.”', '“From a packet. One kind, and I know how it behaves.”', '“I bought it. I wanted to sleep that week.”'],
  half: [['“A professional, with references.”', '“From a packet, then. You can say it out loud here.”'], ['“Somebody who turned up on time.”', '“That sounds like the ones you pay for.”'], ['“I would rather not say. It was a hard autumn.”', '“I said I would not be angry. It was a packet, was it not?”']],
  no: [['“Wild yeast. All of mine is.”', '“Then why is there a packet sticking out of your pocket?”'], ['“The yeast on the grapes. The packet only feeds it.”', '“The packet is the yeast. The ones on the grapes hardly get a chair.”'], ['“Nobody. Juice turns into wine by itself.”', '“Something always does it. Yours came with instructions.”']],
  fact: 'Dried wine yeast is nearly always Saccharomyces cerevisiae, chosen because it starts quickly and usually eats up all the sugar. A wild crowd is slower, and harder to predict.' }));

Q('natural', w => w.type !== 'sparkling' && typeof w.natural === 'boolean' && counted(w) && (w.natural || !w.allWild || w.so2 > R.naturalLimit), w => {
  const n = w.so2, packet = lots(w)?.every(h => h.yeast === 'packet');
  return {
    far: true, ask: ['“If somebody asks me whether this is natural wine. What do I say?”', '“May I call it natural? With a reason, please.”'],
    yes: w.natural ? n ? [`“Yes. Wild yeast, and ${mg(n)} of sulphur.”`, '“Yes. Wild yeast, and hardly any sulphur.”', '“Yes. The yeast was wild, and the only thing I ever added was a small pinch of sulphur.”'] : ['“Yes. I added nothing.”', '“Yes. Wild yeast, and nothing added.”', '“Yes. Wild yeast, no sulphur from me, and nothing else to confess either.”']
      : !w.allWild ? packet ? ['“No. I bought the yeast.”', '“Better not. The yeast came in a packet.”', '“No. It is an honest wine, but the yeast that made it came in a packet.”'] : ['“No. Not all of the yeast was wild.”', '“Better not. There was a packet of yeast involved.”', '“No. It is an honest wine, but there was yeast from a packet in it.”'] : [`“No. ${mg(n)} of sulphur is too much for that.”`, '“Better not. There is too much sulphur in it.”', `“No. The yeast was wild, but I added ${mg(n)} of sulphur, and the charter stops at 30.”`],
    half: [['“Say it quietly, and look them in the eye.”', '“That works for most things. Is it true?”'], ['“Say that it is made of grapes and bad sleep.”', '“That goes for all of them.”'], ['“Ask three growers. Bring a chair.”', '“I have done that. I got four answers.”']],
    no: [['“Yes. All wine is natural. It is only grapes.”', '“So is vinegar. They were asking about something else.”'], ...(w.natural ? [['“Only if it is cloudy.”', '“Cloudy means that nobody filtered it. That is all.”'], ['“No. For that you need a certificate from the EU, and a very long form.”', '“There is no such certificate. People have looked.”']]
      : [['“Yes. The grapes are organic, and that is the same thing.”', '“Organic is mostly about the field. This is about the cellar too.”'], ['“Yes. I never filtered it.”', '“That makes it cloudy. The word asks for more than that.”']])],
    fact: 'No EU law says what natural wine is. The French charter Vin Méthode Nature asks for organic grapes picked by hand, wild yeast, nothing added on the way, and at most 30 milligrams of sulphites a litre.' };
});

// ---------- the vessel ----------
Q('barrel', w => vessel(w, 'barrel') && !some(w, 'botte', 'petnat') && !got(w, 'oak', 'vanilla', 'clove'), () => ({
  ask: ['“It has been in an old barrel. What does that do, that a tank does not?”', '“There was wood around this. What did the wood do?”'],
  yes: ['“It breathes. A little air gets in all winter.”', '“It let in some air, slowly.”', '“It breathes. A little air all winter, and hardly any taste of wood.”', '“Air, a little at a time. The barrel is too old to taste of much.”'],
  half: [['“It creaks. The cat sleeps on it.”', '“A warm place, then. And the wine?”'], ['“It makes visitors lower their voices.”', '“Mine lower them for the price.”'], ['“Mostly it leaks, and I love it anyway.”', '“You are closer than you think. What leaks in?”']],
  no: [['“Vanilla and toast. That is what barrels are for.”', '“New ones. After a few wines they have said what they had to say.”'], ['“The older the barrel, the more it tastes of wood.”', '“The other way round. Like tea bags.”'], ['“It gives tannin, and that is why it feels so round.”', '“Tannin and round do not usually arrive together.”']],
  fact: 'After about four wines a barrel has given away nearly all its flavour. It still lets in a little air, through the staves, the joints and the bung.' }));

Q('clay', w => vessel(w, 'amphora') && !some(w, 'botte'), () => ({
  ask: ['“Clay. What does a jar do for a wine, apart from looking good in pictures?”', '“Why a clay jar, and not a barrel?”'],
  yes: ['“Air, and no taste of wood.”', '“It breathes like wood, without the wood.”', '“Clay lets a little air in and keeps quiet about it. A barrel likes to join the conversation.”'],
  half: [['“You can talk into it. The echo is excellent.”', '“And does it answer?”'], ['“It is round, so the wine cannot sulk in a corner.”', '“People do say that the wine moves better in there. Nobody has measured it for me.”'], ['“It was very hard to get down the stairs, so now it stays.”', '“That is a reason to keep it. Why did you buy it?”']],
  no: [['“It gives the wine a taste of earth.”', '“Fired clay tastes of next to nothing. People taste what they see.”'], ['“It is completely airtight. That is why they buried them.”', '“It is so porous that they line it with wax.”'], ['“It makes the wine orange.”', '“The skins do that. The jar just gets the credit.”']],
  fact: 'Raw clay is so porous that most jars get a lining, often beeswax. In Georgia they are buried up to the neck, and the ground keeps the temperature even.' }));

Q('steel', w => vessel(w, 'steel') && !fizz(w) && !some(w, 'botte'), () => ({
  ask: ['“Only steel. What did the tank add?”', '“A steel tank. Is that not a bit boring?”'],
  yes: ['“Nothing, not even air. What you taste is the grape.”', '“Nothing. That is the point of it.”', '“It keeps the air out and its mouth shut. What you taste is the grape.”', '“It adds nothing, not even air.”'],
  half: [['“A terrible noise, when you drop a spanner.”', '“I believe you. And in the glass?”'], ['“It is easy to clean. That is half of winemaking.”', '“More than half. But what does the wine get?”'], ['“A very good reflection of whoever is standing there worrying.”', '“And the wine? Does it look at itself too?”']],
  no: [['“A bit of metal. You notice it at the end.”', '“Stainless steel does not do that. That is what stainless means.”'], ['“It rounds the wine off, the way a barrel does.”', '“It does nothing of the sort. That is why some of us like it.”'], ['“Minerals. They come out of the metal.”', '“Then I would send the tank back.”']],
  fact: 'Steel lets in no air and gives no taste, so the fruit stays bright. The price is that yeast short of air can begin to smell of struck matches.' }));

Q('bigcask', w => only(w, 'botte'), () => ({
  ask: ['“A big old cask. Why not a small new one?”', '“Why is your cask the size of a shed?”'],
  yes: ['“Less wood for every litre.”', '“So that it breathes, and does not taste of wood.”', '“Because in a small new one you taste the tree. In this one you taste the grape.”'],
  half: [['“I could not get it out through the door again.”', '“So the house was built around it. I like that.”'], ['“It is older than me. I do not argue with it.”', '“Wise. But what does it do?”'], ['“I like to say that I have one.”', '“I would too. And the wine?”']],
  no: [['“More wood, more taste of oak.”', '“More wood, and far more wine. Do the sum again.”'], ['“It goes faster in a big one. The wine is ready within a year.”', '“Slower. That is why you need the patience.”'], ['“The big ones are airtight.”', '“If they were, you might as well use steel.”']],
  fact: 'In a barrel of 225 litres every litre meets at least four times as much wood as in a cask of 25,000. New small ones flavour a wine, big old ones mostly let it breathe.' }));

// That months on the skins turn a wine hard first and soft later is what people say, but no source could be found for it. What the tannin does there is known.
Q('longskins', w => only(w, 'skins') && w.clocks[3] >= 3, () => ({
  ask: ['“On the skins until spring. What do you get for all that waiting?”', '“Months on the skins. What is that good for, apart from your reputation?”'],
  yes: ['“Tannin.”', '“Tannin. It helps the wine to keep.”', '“A wine that looks after itself. The skins give it tannin, and tannin takes the blow from the air.”', '“Tannin from the skins. Something for you to hold on to, and for the wine as well.”'],
  half: [['“I forgot about it. It forgave me.”', '“How long does it take to be forgiven?”'], ['“A free tank. In April.”', '“That is what it costs. What does the wine get?”'], ['“Company. It is a long winter.”', '“For you or for the skins?”']],
  no: [['“Nothing much. White skins have no tannin in them.”', '“Put your tongue to your teeth and say that again.”'], ['“More alcohol. White skins are full of sugar.”', '“The sugar is in the juice. The skins keep other things.”'], ['“It stays pale that way. The skins drink the colour.”', '“Then somebody has spilt a sunset in my glass.”']],
  fact: 'Tannin takes up oxygen, and that helps a wine to keep. In Oslavia the Radikon family leaves its Ribolla on the skins for months. Gravner does it in buried clay jars, for about six.' }));

Q('bunches', w => only(w, 'light') && !lots(w)?.some(h => h.acts?.slice(0, 2).includes('stir')), w => ({ // not if somebody went in with a pole
  ask: ['“You put them in as whole bunches. What is the point?”', ...(lots(w) ? ['“Whole bunches, and nobody stamped on them. Why not?”', '“You did not crush these. Why not?”'] : ['“Whole bunches in the tank. Why?”'])],
  yes: ['“They ferment from the inside.”', '“The berries begin to ferment on the inside. You get fruit, and very little grip.”', '“More juice, less muscle. It starts inside the berry.”'],
  half: [['“I had just washed my feet.”', '“A pity to waste that. And the wine?”'], ['“Less work. And then more work.”', '“That is everything I know about farming.”'], ['“I asked if anybody wanted to be crushed, and nobody put a hand up.”', '“Very fair. What happens to those who are left alone?”']],
  no: [['“The stalks. They give it more fruit.”', '“Stalks give stalk.”'], ['“It gets stronger that way. More colour, more grip, more of everything.”', '“Less of everything. Except cherries.”'], ['“Then you need no yeast at all.”', '“It gives up at about two per cent. After that you need yeast like everybody else.”']],
  fact: 'In an uncrushed berry the grape’s own enzymes make the first alcohol, without any yeast. The berry gives up at around two per cent, and then yeast takes over.' }));

// ---------- acid ----------
Q('fresh', w => w.clocks[2] >= 10 && !fizz(w) && w.type !== 'sweet', () => ({
  far: true, ask: ['“My mouth is watering. What does that?”', '“It wakes me up. Why is it so fresh?”', '“This one stands up straight. What is holding it?”'],
  yes: ['“The acid.”', '“Acid. I picked while the grapes still had some.”', '“The acid. Warm weeks burn it off, and I picked before it was gone.”'],
  half: [['“I kept it next to an open window.”', '“And the window gave it what?”'], ['“It is cold. Cold things feel fresh.”', '“That helps. Let it get warm, and it is still there.”'], ['“It got up early this morning. I had to run after it.”', '“I can taste that. And what is it called, in the lab?”']],
  no: [['“Minerals. They come up from the stones.”', '“Stones do not make my mouth water.”'], ['“The alcohol. It makes a wine feel lively.”', '“It makes a wine feel warm. This is something else.”'], ['“It is young. In a year or two the acid is gone.”', '“The acid mostly stays. It is the fruit that moves out.”']],
  fact: 'Malic acid, the one in green apples, can reach 25 grams a litre just before the berries colour. By harvest only a few grams are left. Heat speeds that up.' }));

Q('soft', w => w.clocks[2] <= 8.4 && w.type !== 'sweet' && !fizz(w) && lots(w) && !w.how.some(h => h.acts?.[2] === 'warm'), () => ({
  far: true, ask: ['“It is low in acid. Where did it go?”', '“Not much acid in here. What happened to it?”'],
  yes: ['“The grapes burned it, on the vine.”', '“It went while they were hanging. The sugar climbs and the acid falls.”', '“The vine used it up. A ripe grape has less.”'],
  half: [['“On holiday. It sends postcards.”', '“From somewhere warm, I suppose. You are close.”'], ['“I was hoping you would not notice.”', '“I notice for a living. Where did it go?”'], ['“It left when the sugar moved in. They never got on.”', '“That is almost how it works. Almost.”']],
  no: [['“It turned into sugar.”', '“A lovely thought. But the sugar comes from the leaves.”'], ['“The yeast ate it.”', '“A crumb, perhaps. They come for the sugar.”'], ['“The soil here has none in it, and you cannot get more out than there is.”', '“The vine makes its own. The soil does not do deliveries.”']],
  fact: 'Ripening grapes burn malic acid as fuel, faster when it is hot. Tartaric acid mostly stays put. So a warm autumn makes a soft wine.' }));

Q('malo', w => malo(w) && !fizz(w), () => ({
  ask: ['“The acid is rounder than I expected. Something happened in the winter. What?”', '“Somebody has filed down the acid. Who?”'],
  yes: ['“Bacteria. The good kind.”', '“Bacteria. They turned the sharp acid into a softer one.”', '“I lit the stove, the bacteria woke up, and malic acid became lactic acid.”'],
  half: [['“Time. And a very small stove.”', '“The stove I like. Who was it for?”'], ['“It met somebody.”', '“Several billion of them, I should think. What were they?”'], ['“I read to it in the evenings.”', '“Something calming, clearly. And apart from that?”']],
  no: [['“The yeast. It eats the acid when the sugar runs out.”', '“Yeast does not change its diet that easily.”'], ['“The barrel. Wood soaks up acid.”', '“Wood does no such thing.”'], ['“I put water in it. You need to, some years.”', '“You did not. And I hope nobody heard that.”']],
  fact: 'Malic acid is the one in apples, lactic acid the one in milk. For every gram of malic acid the bacteria eat, the total falls by a little more than half a gram.' }));

// ---------- what it smells of ----------
Q('greenpepper', w => got(w, 'greenpepper'), () => ({
  far: true, ask: ['Another sniff, with closed eyes. “Somebody has cut a green pepper in here. Who?”', '“I smell green pepper. What is that, really?”', '“Green pepper. Did something go wrong?”'],
  yes: ['“A pyrazine, from the grape.”', '“It is called pyrazine. The same molecule as in the vegetable.”', '“A molecule in the grape. It fades as the bunches ripen, and I left a little for you.”'],
  half: [['“It grew up next to the vegetables.”', '“They do talk at night, I am told.”'], ['“Something green. It goes away if you wait with the picking.”', '“True. What does?”'], ['“That was my lunch.”', '“Then you have had a very good lunch.”']],
  no: [['“The soil. There were peppers there before.”', '“Vines do not remember the last crop.”'], ['“The yeast. It got too cold and turned green.”', '“I have never seen a green one. I hope never to.”'], ['“It is young wine. All young wine smells of that.”', '“Very few do. It is in the grape or it is not.”']],
  fact: 'The molecule is a methoxypyrazine. Two billionths of a gram in a litre of water is enough to notice. There is most of it just before the grapes start to ripen.' }));

Q('pepper', w => got(w, 'pepper', 'whitepepper'), w => ({
  far: true, ask: ['“Pepper. Did you season it?”', '“I get pepper, freshly ground. Where does it come from?”'],
  yes: ['“From the grape skins.”', ...(list(w).some(([g]) => PEPPERY.includes(g)) ? ['“Rotundone. It is in the grape skin, and in peppercorns too.”', '“The skins. There is a molecule in them that also sits in black pepper.”'] : ['“The grape does that by itself. It keeps it in the skin.”', '“The skins. Some grapes make the same scent as a peppercorn, and hide it there.”'])],
  half: [['“Wait until you meet the salt.”', '“I would like the pepper explained first.”'], ['“I sneezed near the tank.”', '“People usually sneeze after the pepper.”'], ['“The grape was born like that.”', '“It was. But where does it keep it?”']],
  no: [['“The alcohol. It prickles like pepper.”', '“A prickle is not a smell.”'], ['“The barrel. Spice always comes from wood.”', '“Cloves, perhaps. Never pepper.”'], ['“Hot weather. The hotter the summer, the more pepper you get in the wine.”', '“Cool years have more of it, as it happens.”']],
  fact: 'Rotundone smells of black pepper, and nearly all of it sits in the grape skin. In tests, between a quarter and two fifths of the tasters could not smell it.' }));

Q('petrol', w => got(w, 'petrol'), () => ({
  far: true, ask: ['“Petrol. Is your tractor all right?”', '“It smells of petrol, and I like it. Explain that to me.”'],
  yes: ['“Sun on the grapes.”', '“It is called TDN. It starts with sun on the bunches.”', '“Sun. It makes the grape lay up something that turns into this, all on its own.”', '“That is what sunshine smells like when it has been shut in for a while.”'],
  half: [['“The tractor is fine. It is a little jealous.”', '“It should be. This is the better vintage.”'], ['“It is meant to. Some people pay extra.”', '“I am one of them. But what is it?”']],
  no: [['“It is a fault. I used too little sulphur.”', '“It is no fault. People queue for this.”'], ['“Diesel. We drive close to the rows, and it settles on the skins.”', '“Then every wine from a farm would smell of it.”'], ['“The soil. There must be oil in it.”', '“Then you would not need to sell wine.”']],
  fact: 'TDN forms slowly out of carotenoids, the yellow pigments in the grape. More sun on the bunches gives more of it. A few millionths of a gram in a litre are enough.' }));

Q('terpenes', w => got(w, 'rose', 'muscat', 'lychee') && list(w).some(([g, x]) => TERPENES.includes(g) && x >= 0.15), w => {
  const k = got(w, 'rose', 'muscat', 'lychee'), t = k === 'rose' ? 'roses' : k;
  return {
    far: true, ask: k === 'muscat' ? ['“It smells of grapes. Wine hardly ever does that. Why does this one?”', '“I could dab this behind my ears. Did you put something in it?”'] : [`“${cap(t)}. Did you put something in it?”`, `“I smell ${t}. Where does a grape get that from?”`],
    yes: ['“It is the grape itself.”', '“Terpenes. The grape makes them, and so do flowers.”', '“This grape makes the same scents as flowers do, and it does not hold back.”'],
    half: [['“The bees asked me the same thing.”', '“And what did you tell the bees?”'], ['“It put on perfume. It heard that it was meeting you.”', '“Flattery. Continue, but with chemistry.”'], ['“It was like that when I came.”', '“So it is not your fault. Whose is it?”']],
    no: [['“The flowers by the vines. It settles on the skins.”', '“A pretty thought. Scent does not move in like that.”'], ['“The barrel. Sweet smells come from wood.”', '“Vanilla, yes. Not this.”'], ['“A drop of aroma. It is allowed, as long as you write it on the label.”', '“Then it could not be called wine. Luckily you did not.”']],
    fact: 'Aromatic grapes are full of terpenes. Geraniol and rose oxide are found both in Gewurztraminer and in roses, and linalool both in Muscat and in lavender.' };
});

Q('rosy', w => got(w, 'rose') && !list(w).some(([g]) => TERPENES.includes(g)), () => ({
  far: true, ask: ['“Roses. Who put roses in here?”', '“It smells of roses. How does a wine do that?”'],
  yes: ['“The yeast makes some of it.”', '“Yeast. One of the alcohols it makes smells of roses.”', '“Partly the yeast. It takes a building block of protein and turns it into rose scent.”'],
  half: [['“Somebody in there is in love.”', '“It is dark in a cellar. These things happen.”'], ['“It wanted to dress up for you.”', '“It did. Where did it get the clothes?”'], ['“I read it a poem.”', '“Which one? No, do not tell me.”']],
  no: [['“The roses at the end of the rows.”', '“They stand there and look pretty. That is all they do for the wine.”'], ['“Rose water. Most cellars keep a bottle.”', '“That would be illegal, and I would smell the bottle.”'], ['“The soil. It is a matter of how much iron there is in the ground.”', '“Iron smells of nothing much. Certainly not of roses.”']],
  fact: 'Yeast turns an amino acid, phenylalanine, into phenylethanol, which smells of roses. You meet the same molecule in beer and in bread.' }));

Q('banana', w => got(w, 'banana'), () => ({
  far: true, ask: ['“Banana. In a wine. Explain yourself.”', '“Did I just smell a banana?”'],
  yes: ['“That is the yeast.”', '“The yeast. It makes a scent that smells just like banana.”', '“Yeast makes that while it works. It usually fades with time.”'],
  half: [['“There is no banana. I have looked.”', '“Look again. It is on the left.”'], ['“It thinks it is further south than it is.”', '“I think that too, most mornings. What makes the smell?”']],
  no: [['“The soil. It is a warm slope.”', '“A banana needs it a good deal warmer.”'], ['“Aroma from a bottle. They all use it.”', '“They may not, and they need not.”'], ['“It means that the wine has started to go off, unfortunately.”', '“It means that the yeast had a good time. That is the opposite.”']],
  fact: 'The scent is called isoamyl acetate. Yeast makes a little in most wines, and sweets that taste of banana are flavoured with the same molecule.' }));

Q('butter', w => got(w, 'butter') && malo(w), () => ({
  ask: ['“Butter. What did that?”', '“It smells of browned butter. Who has been cooking?”'],
  yes: ['“Bacteria.”', '“Bacteria. They softened the acid and left some butter behind.”', '“Diacetyl. It is left over when sharp acid is turned into soft.”'],
  half: [['“There was a sandwich. I would rather not talk about it.”', '“It fell in? No. Do not tell me.”'], ['“It is a comfort wine.”', '“I am comforted. Who made the butter?”'], ['“It went soft over the winter. So did I.”', '“That is the right winter. What was at work?”']],
  no: [['“The barrel. Oak tastes of butter.”', '“Oak tastes of oak. This was somebody else.”'], ['“The dead yeast. That is always buttery.”', '“Yeast cleans butter up, if you let it.”'], ['“Ripe grapes. When there is enough sun, the fat in the pips comes out.”', '“Then I would fry an egg in it.”']],
  fact: 'Diacetyl is made by the bacteria that turn malic acid into lactic acid. It is one of the molecules that make butter smell of butter.' }));

Q('bread', w => fizz(w) && got(w, 'bread'), w => (w.type === 'sparkling' ? {
  ask: ['“Fresh bread. Where does that come from?”', '“It smells like a baker’s apron. Why?”'],
  yes: ['“Dead yeast, and time.”', '“The yeast. It died in the bottle and slowly fell apart.”', '“It lay on its yeast for months. Yeast is yeast, in a bun or in a bottle.”'],
  half: [['“I live above a bakery.”', '“You do not. But I would visit.”'], ['“It wanted to be useful at breakfast.”', '“Then it has come to the right place. Who baked it?”']],
  no: [['“The grapes. Some of them taste of bread.”', '“I have eaten a great many grapes. None of them was toast.”'], ['“The sugar. It caramelises in the bottle.”', '“At cellar temperature? That is a slow pan.”'], ...(w.vessels?.includes('barrel') ? [] : [['“The barrel. They toast the inside of it, so of course it smells of toast.”', '“That gives smoke and vanilla. This is a bakery.”']])],
  fact: 'After the second ferment the yeast cells slowly fall apart and leave bready, nutty smells behind. It is called autolysis. It starts within months and can go on for years.',
} : {
  ask: ['“Fresh bread. Where does that come from?”', '“It smells like a baker’s apron. Why?”'],
  yes: ['“The yeast. It is still in there.”', '“Yeast. I bottled it with the wine and never took it out.”', '“That is yeast. It does the same job in a bun, only with worse company.”'],
  half: [['“I live above a bakery.”', '“You do not. But I would visit.”'], ['“It wanted to be useful at breakfast.”', '“Then it has come to the right place. Who baked it?”']],
  no: [['“The grapes. Some of them taste of bread.”', '“I have eaten a great many grapes. None of them was toast.”'], ['“The sugar. It caramelises in the bottle.”', '“At cellar temperature? That is a slow pan.”'], ['“It has gone a bit stale. That happens when the cap is not tight.”', '“With these bubbles? The cap is fine.”']],
  fact: 'Pét-nat is often sold with its yeast still in the bottle. That makes it cloudy, and gives it a good part of the smell of dough.' }));

// Only for the taste of wood itself: in this game vanilla comes from Auxerrois and cloves from Svatovavřinecké, not from the barrel. Every barrel here is old.
Q('oak', w => w.vessels?.includes('barrel') && !some(w, 'botte') && got(w, 'oak'), () => ({
  ask: ['“I get a little oak. Did you buy a new barrel?”', '“Oak. Only a whisper of it. How new is that barrel?”'],
  yes: ['“Old. Not empty.”', '“It is an old one. It has a little left to say.”', '“Old. The first few wines took most of the taste, and this one got the crumbs.”'],
  half: [['“New to me.”', '“I have bought cars like that. How many wines before yours?”'], ['“A spice rack fell over.”', '“Into the wine? What were the odds?”'], ['“I live in an old house. Things rub off.”', '“Which part of the house was the wine in?”']],
  no: [['“Brand new. You have to change them every year.”', '“A new one shouts. This is a mumble.”'], ['“Ancient. The older they get, the more they taste.”', '“The less they taste. This one is nearly done talking.”'], ['“It is not the barrel. Every wine gets like that with age.”', '“Not without some help from a tree.”']],
  fact: 'Oak holds vanillin, which smells of vanilla, and eugenol, which smells of cloves. After about four wines a barrel has given most of them away.' }));

Q('violet', w => got(w, 'violet'), () => ({
  far: true, ask: ['“Violets. How did they get in?”', '“There is a flower in here. Violet, I think. What is it doing?”'],
  yes: ['“The grape makes that smell itself.”', '“Ionone. Violets have it, and so do some dark grapes.”', '“It is in the grape. It carries the same molecule as the flower, only less of it.”'],
  half: [['“I went through a flower bed in my cellar boots.”', '“Poor bed. Lucky wine.”'], ['“It is shy. Do not stare at it.”', '“I am sniffing, not staring. What is it?”'], ['“Uninvited, but very well dressed.”', '“The best kind of guest. Who let it in?”']],
  no: [['“There are violets between the rows. The vine picks it up.”', '“Vines do not borrow from the neighbours.”'], ['“From the colour. Purple things smell purple.”', '“Then what does a plum smell of? Wait. No.”'], ['“The barrel.”', '“I have met a great many trees. None of them smelt of violets.”']],
  fact: 'Violets, raspberries and some red wines share a molecule, beta-ionone. How well you smell it is decided almost entirely by a single gene.' }));

Q('thiols', w => got(w, 'gooseberry', 'blackleaf'), w => {
  const t = tag(got(w, 'gooseberry', 'blackleaf'));
  return {
    far: true, ask: [`“${cap(t)}. How does a wine manage that?”`, `“I smell ${t}. There is none in a grape. So who did it?”`],
    yes: ['“The yeast lets it out.”', '“The grape hides it, and the yeast opens the box.”', '“Thiols. In the juice you smell nothing. Then the yeast sets them free.”'],
    half: [['“Practice.”', '“And who is the teacher?”'], ['“It is a small grape with ambitions.”', '“And it got there. With whose help?”'], ['“It has been pretending to be another berry since it was very small.”', '“It is good at it. Who gave it away?”']],
    no: [['“The bushes next to the vines. It gets into the skins.”', '“Then I would plant a few lemons as well.”'], ['“Chalk. A chalky soil always gives that.”', '“Chalk gives you white hands.”'], ['“That is what the grape tastes of. Eat one, and you will see.”', '“I have. It tastes of grape. That is what is odd about it.”']],
    fact: 'The scent comes from thiols. In the grape they are locked up and smell of nothing, and yeast sets them free. Sauvignon Blanc is famous for them' + (list(w).some(([g]) => g === 'solaris') ? ', and Solaris grown in Belgium has them too.' : '.') };
});

Q('stone', w => got(w, 'wetstone', 'chalk'), w => {
  const t = tag(got(w, 'wetstone', 'chalk'));
  return {
    far: true, ask: [`“I taste ${t}. Is that the ground it grew in?”`, `“${cap(t)}. So the roots bring that up?”`],
    yes: ['“No. Stone tastes of nothing.”', '“Not the stone itself. We just do not have a better word for it.”', '“No. Rock has no taste, and a vine could not carry it up. It is a way of speaking.”'],
    half: [['“I licked one once, to compare. It was cold.”', '“You did the experiment. What did it taste of?”'], ['“If it is, I would like my hill back.”', '“You can have the glass. Where does the taste come from?”'], ['“The hill says yes. The hill has something to sell.”', '“And what do you say?”']],
    no: [['“Yes. The roots drink the minerals.”', '“Everybody says that. Geologists lie awake over it.”'], ['“Yes. That is why old vines taste more of it. Their roots go deeper into the rock.”', '“They find water down there. Not flavour.”'], ['“Yes. It dissolves into the juice.”', '“Through the root, the trunk and the skin? Busy stone.”']],
    fact: 'Rock hardly dissolves and has no smell, so it cannot get into the glass. People still agree that some wines taste stony. What gives that impression is an open question.' };
});

Q('cider', w => got(w, 'cider'), () => ({
  far: true, ask: ['“Farm cider. I like it. But what is it?”', '“It smells of apples that fell off the tree last week. Why?”'],
  yes: ['“Wild yeast and a little air.”', '“A bit of air. It turns some of the alcohol into the smell of a bruised apple.”', '“Wild yeast, some air, and no hurry.”'],
  half: [['“It has friends in the orchard.”', '“They have been a bad influence. In a good way.”'], ['“It is from the country. It does not know how to behave in town.”', '“Do not teach it. But who did teach it this?”']],
  no: [['“Malic acid. It is what apples are made of.”', '“You taste malic acid. You do not smell it.”'], ['“There were apples in the press before.”', '“Then I would clean the press. You did, I am sure.”'], ['“It is on its way to becoming cider. All wine does that, if you leave it alone.”', '“It is on its way to vinegar, like the rest of us. Not cider.”']],
  fact: 'Acetaldehyde smells of bruised apple, cider and sherry. Yeast makes some, and air makes more of it out of the alcohol. Sulphur hides it, so wines without sulphur show it more.' }));

// Sulphites are not offered as a wrong answer here: sulphur dioxide is in fact what a struck match gives off.
Q('match', w => w.faults?.stink, w => ({
  own: true, ask: ['“Struck match. Should I be worried?”', '“I smell matches. Is something wrong?”'],
  yes: ['“The yeast. It was short of air.”', '“The yeast ran out of air. Swirl it, and some of that blows off.”', '“It is yeast that wanted air. Give it some now, and it may forgive us both.”'],
  half: [['“Only if you see a flame.”', '“I see a glass, and I have questions.”'], ['“It is dramatic. It gets that from me.”', '“And when you are not being dramatic, what is it?”']],
  no: [fizz(w) ? ['“It is the bubbles. They always smell a little burnt.”', '“Bubbles smell of nothing. They only carry the news.”'] : ['“The cork. One in every case does that.”', '“A bad cork smells of wet cardboard. This is wide awake.”'], ['“Flint. It is in the soil.”', '“It is in the tank. The soil is innocent.”'], ['“That is oak. The barrel was toasted a bit too hard, and now it lets us know.”', '“That smells of toast. This smells of matches.”']],
  fact: 'Yeast that is short of air or food makes hydrogen sulphide and other sulphur compounds. A light case can blow off in the glass. A bad one stays.' }));

Q('vinegar', w => w.faults?.va, () => ({
  own: true, ask: ['“There is a sting of vinegar. Where did that get in?”', '“It bites a little, up in the nose. What is that?”'],
  yes: ['“Bacteria.”', '“Bacteria. They got too much air.”', '“Vinegar bacteria. They need air, and I gave them some.”', '“Volatile acid. Bacteria make it out of alcohol when a tank is not quite full.”'],
  half: [['“It is thinking about a salad.”', '“It may get one. How did it come to this?”'], ['“Some people call that lift.”', '“Some people do. What do you call it?”'], ['“It wanted to be noticed.”', '“It is noticed. By what means?”']],
  no: [['“It is just high acid. That is freshness.”', '“Freshness does not smell of nail varnish.”'], ['“It has been open too long.”', '“You opened it a minute ago. I was here.”'], ['“It is the alcohol. A strong wine always smells a bit like that.”', '“Alcohol smells of alcohol. This has moved on.”']],
  fact: 'Acetic bacteria make vinegar out of alcohol and air. EU law stops most white wine at about 1.1 grams a litre, and red at 1.2. Most tasters mind it well before that.' }));

// ---------- grapes ----------
Q('share', w => list(w).length >= 2 && Math.round(list(w)[1][1] * 100) >= 2 && GRAPES[list(w)[0][0]].name !== GRAPES[list(w)[1][0]].name, (w, s, r) => {
  const L = list(w), [a, b] = L.map(([g]) => GRAPES[g].name), n = Math.round(L[1][1] * 100), far = r.shuffle([5, 10, 15, 20, 25, 30, 40, 50, 60].filter(x => Math.abs(x - n) >= 12 && (x < 50 || n > 30)));
  return {
    far: true, ask: [`“There is some ${b} in here as well. How much?”`, `“${a} and ${b}. How much of it is ${b}?”`, `“How many per cent ${b}? Without looking at the label.”`],
    yes: [`“${n} per cent.”`, `“${n} per cent, by the book.”`, `“${n} per cent. I tried it with less and I tried it with more.”`],
    half: [[`“Enough to start an argument with the ${a}.”`, '“I can hear them. And the number?”'], ['“As much as it needed.”', '“That is how my mother cooks. She will not write it down either.”'], ['“A splash.”', '“How big is your hand?”']],
    no: [[`“${far[0]} per cent.”`, `“No. With ${far[0]} it would be another wine.”`], [`“${far[1]} per cent, give or take.”`, '“Give or take quite a lot, I would say.”'], n < far[0] ? [`“About ${far[0]} per cent. You need that much, or nobody notices it.”`, '“I did notice. And it is not that much.”'] : [`“About ${far[0]} per cent. More than that, and it takes over the whole room.”`, '“It is more than that. And I still have a chair.”']],
    fact: 'An EU label may name a single grape if at least 85 per cent of the wine comes from it. If it names two or more, they have to add up to all of it.' };
});

Q('parents', w => crossed(w).length, (w, s, r) => {
  const g = r.pick(crossed(w))[0], G = GRAPES[g], [a, b] = parents(g), same = (x, y) => kin(x) === kin(y);
  const other = r.pick(Object.keys(GRAPES).filter(k => k !== g && GRAPES[k].kind === G.kind && GRAPES[k].name !== G.name && parents(k) && ![a, b, G.name].some(x => parents(k).some(y => same(x, y))))), [c, d] = parents(other), pair = (x, y) => `${cap(x)}${y.includes(' and ') ? ',' : ''} and ${y}`;
  return {
    far: true, ask: [`“${G.name}. Who are the parents?”`, `“${G.name}. I do not know the family. Who are they?”`, `“${G.name}. Every grape has a mother and a father. Go on.”`],
    yes: [`“${pair(a, b)}.”`, `“${cap(a)} on one side, ${b} on the other.”`, `“${pair(a, b)}. They still do not send cards.”`],
    half: [[`“${cap(a)}. The other one was only passing through.”`, `“Nobody is only passing through. ${cap(b)}.”`], [`“${cap(a)}, and somebody it does not talk about.”`, `“${cap(b)}. We can talk about it here.”`], [`“${cap(a)} and one more.”`, `“${cap(b)}. That is who one more is.”`]],
    no: [[`“${pair(c, d)}.”`, `“Those two made ${GRAPES[other].name}. Wrong cradle.”`], [`“${cap(c)} on one side, ${d} on the other.”`, `“That is ${GRAPES[other].name}. Another family, another Christmas.”`], ['“It has none. It is an old wild grape that somebody found in the woods.”', '“Then it was a very well brought up wood.”']],
    // what sun does to the green pepper in Cabernet Cortis is disputed, so that sentence stays on the grape's own page
    fact: fits(`${G.born} ${g === 'cortis' ? G.fact.split('. ')[0] + '.' : whole(G.fact)}`, G.born) };
});

Q('home', w => settled(w).length, (w, s, r) => {
  const g = r.pick(settled(w))[0], G = GRAPES[g], [place, land] = HOME[g], far = r.shuffle([...new Set(Object.values(HOME).filter(x => x[1] !== land).map(x => x[0]))]);
  return {
    far: true, ask: [`“${G.name}. Where does it come from in the first place?”`, `“And ${G.name}, where was that born?”`, `“${G.name}. Where is home, for a grape like that?”`],
    yes: [`“${place}.”`, `“${place}, as far as anybody can tell.”`, `“${place}. It got around later, but that is where people think it began.”`],
    half: [['“A nursery with a very good catalogue.”', '“And before the nursery?”'], ['“In bed, like most of us.”', '“I meant on a map.”'], ['“Somewhere with a lot of hills and no computers.”', '“That narrows it down to all of them.”']],
    no: [[`“${far[0]}.”`, '“A nice place. Not the right one.”'], [`“${far[1]}. You can hear it in the name.”`, '“You can hear many things in a name. Not that.”'], [`“${far[2]}, and the monks took it from there.”`, '“The monks get the credit for everything. Wrong hills.”']],
    fact: fits(`${G.name} most likely comes from ${place.replace(/^The /, 'the ')}. ${g === 'refosk' ? 'What grows on the red earth there is called Teran.' : whole(G.fact)}`, `${G.name} most likely comes from ${place.replace(/^The /, 'the ')}.`) };
});

// ---------- the field, and the calendar ----------
const EARLY = ['petnat', 'trad', 'rose'], LATE = ['classic', 'botte', 'skins'], MIDDLE = ['fresh', 'orange', 'light'];
Q('picked', w => w.styles?.length === 1 && [...EARLY, ...LATE, ...MIDDLE].includes(w.styles[0]) && lots(w)?.every(h => h.ripe >= windowOf(w.styles[0])[0] - 0.03 && h.ripe <= windowOf(w.styles[0])[1] + 0.05) && w.clocks[2] >= (EARLY.includes(w.styles[0]) ? 9 : MIDDLE.includes(w.styles[0]) ? 8.5 : 0), w => { // nobody says “for the acid” about a wine that has none
  const k = w.styles[0], days = [...new Set(w.how.map(h => h.picked).filter(Boolean))], d = days.length === 1 ? days[0] : '';
  const half = [['“The starlings had started without me.”', '“A good sign. But what did you taste?”'], ['“A bad feeling, and a good weather forecast.”', '“Both are useful. And the grapes?”'], ['“That was when everybody could come. There was soup.”', '“I respect the soup. What about the grapes?”']];
  const ask = d ? [`“Picked on ${d}. Why then?”`, `“You picked on ${d}. Why not two weeks later?”`] : ['“Why did you pick when you picked?”', '“How did you know that it was time to pick?”'];
  return EARLY.includes(k) ? { ask, half,
    yes: ['“For the acid.”', '“The acid was still high. A wine like this lives on it.”', '“Because two weeks later it would have been fat, and this has to be sharp.”'],
    no: [['“The sugar had reached its top.”', '“Sugar goes on climbing for weeks after that.”'], ['“They were as ripe as they get.”', '“I hope not. A ripe one would have made something heavier.”'], ['“You always pick a hundred days after the flowers. It is a rule.”', '“Grapes cannot count. Some years it is ninety.”']],
    fact: 'Acid falls while sugar climbs. Bubbles and pale pink wines live on acid, so their grapes are usually picked before all the others.' }
  : LATE.includes(k) ? { ask, half,
    yes: ['“The pips no longer tasted green.”', '“I chewed the pips. They had stopped biting back.”', '“I was waiting for skins and pips. The sugar had been ready for a while.”'],
    no: [['“The sugar was high enough. Nothing else matters.”', '“Sugar is the easy half. What about the skins?”'], ['“As early as I could. It is all about the acid.”', '“For bubbles. On these skins you would have made a hedge.”'], ['“You always pick a hundred days after the flowers. It is a rule.”', '“Grapes cannot count. Some years it is ninety.”']],
    // Washington State University, 2015: the colour of the pips did not decide how much tannin came out
    fact: 'Pips go from green to brown as a grape ripens, and many growers chew them before they pick. They go by the taste: in one American study the colour said nothing about the tannin in the wine.' }
  : { ask, half,
    yes: ['“Enough sugar, and still some acid.”', '“The sugar was there, and the acid had not left yet.”', '“One goes up and the other goes down. That week they met where I wanted them.”'],
    no: [['“The sugar had reached its top.”', '“Then it would have been a heavier wine. This one can still run.”'], ['“You always pick a hundred days after the flowers. It is a rule.”', '“Grapes cannot count. Some years it is ninety.”'], ['“The leaves turned yellow.”', '“By then the party is usually over.”']],
    fact: 'From the week the berries change colour, sugar climbs and acid falls. Every style wants them to meet at a different point, and that is the day to pick.' };
});

Q('made', w => Number.isFinite(w.made) && w.made >= 12 && !w.styles?.some(sweetStyle), w => {
  const n = w.made, kg = near(n * 1.2, n < 100 ? 5 : 10);
  return {
    far: true, ask: ['“How many bottles are there of it? In the whole world.”', '“How much of this did you make?”'],
    yes: [[`“${n} bottles.”`, '“A number with an end to it. I like those.”'], [`“${n}. Then it was empty.”`, '“That is how one knows it is real.”'], [`“${n} bottles. I have carried every one of them at least twice.”`, '“Then your back is a reliable source.”']],
    half: [['“One fewer than this morning.”', '“And this morning there were how many?”'], ['“Fewer than there should be. I have friends.”', '“Keep the friends. Count the bottles.”'], ['“All of it.”', '“Good. And how many bottles is all of it?”']],
    no: [['“Thousands. You will never run out.”', '“Then why do you know every one of them by name?”'], [`“About ${near(n * 5, 100) || 100}, I should think.”`, '“You should count. It is less than that.”'], ['“As much as you want. I can always make some more of the same.”', '“Of the same year? I would like to see that.”']],
    fact: `It takes a little more than a kilo of grapes to fill a bottle. These ${n} bottles took somewhere around ${kg} kilos.` };
});

// ---------- in the glass, and afterwards ----------
Q('pour', w => ['white', 'rose', 'red', 'petnat', 'sparkling'].includes(w.type), w => {
  const light = w.type === 'red' && (only(w, 'light') || w.clocks[3] < 4), big = w.type === 'white' && w.clocks[1] >= 7;
  const ask = ['“How warm do I pour it?”', '“What temperature does it want? In degrees.”', '“If I pour it myself. How cold?”'];
  return w.type === 'red' ? { far: true, ask,
    yes: light ? ['“Fourteen to sixteen.”', '“Cool. Fourteen to sixteen degrees.”', '“Fourteen to sixteen degrees. Cooler than people think a red should be.”'] : ['“Sixteen to eighteen.”', '“Sixteen to eighteen degrees. Not a degree more.”', '“Sixteen to eighteen. So a quarter of an hour in the fridge, if the room is warm.”'],
    half: [['“About as warm as a church.”', '“In which month?”'], ['“Not in your hand. You have very warm hands.”', '“Thank you. And in degrees?”'], ['“Cool enough to be interesting, warm enough to talk.”', '“You have described my uncle. In degrees?”']],
    no: [['“Room temperature. That is the rule.”', '“Whose room? Mine is twenty-three degrees.”'], ['“Warm. Put it by the stove for an hour.”', '“Then the alcohol comes out first, and stands in the way.”'], ['“Ice cold, straight from the fridge.”', light ? '“Cool, yes. That cold, and the fruit goes to bed.”' : '“Then the grip has teeth, and the fruit has gone to bed.”']],
    fact: '“Room temperature” dates from colder rooms. Systembolaget suggests 16 to 18 degrees for most reds, and 14 to 16 for light ones.' }
  : { far: true, ask,
    yes: big ? ['“Ten to twelve degrees.”', '“Ten to twelve degrees, so not ice cold.”', '“Ten to twelve. It has too much to say for a cold fridge.”', '“Take it out of the fridge half an hour before. Ten to twelve degrees.”'] : ['“Eight to ten degrees.”', '“Eight to ten degrees, so colder than a red.”', '“Eight to ten. Out of the fridge a little before.”', '“Eight to ten degrees. Colder than that, and you mostly taste cold.”'],
    half: [['“Colder than a handshake.”', '“You have not met everybody I shake hands with.”'], ['“Cold enough for the glass to mist, and no more.”', '“I can use that. But what is it in degrees?”'], ['“Until it stops complaining.”', '“Who complains? The wine, or I?”']],
    no: [['“As cold as you can get it.”', '“Then I am selling cold. Not wine.”'], ['“Room temperature. Then you taste everything.”', '“Then I taste alcohol. That was not the plan.”'], ['“Put ice in it. People do, in the south.”', '“On a terrace, in July. Not with this.”']],
    fact: big ? 'Cold hides smells, and warmth pushes the alcohol forward. Systembolaget suggests 8 to 10 degrees for most white wine, and up to 12 for the full ones.' : 'Cold hides smells, and warmth pushes the alcohol forward. Systembolaget suggests 8 to 10 degrees for white, rosé and sparkling wine.' };
});

Q('tears', w => w.alc >= 12.5 && w.type !== 'petnat' && w.type !== 'sparkling', w => ({
  far: true, ask: ['The glass is turned, and thin tears run down the side. “What do those tell us?”', '“Look, it is crying. What does that mean?”'],
  yes: ['“That there is alcohol in it.”', '“Only that there is alcohol in it. It says nothing about how good it is.”', '“It is the alcohol leaving. The rest of the wine is left on the glass, and slides back.”'],
  half: [['“It has heard what I am going to ask for it.”', '“So have I. I am not crying yet.”'], ['“It means that the glass is clean.”', '“True, and thank you. They stop on a dirty one.”'], ['“It misses home.”', '“How sweet. And in physics?”']],
  no: [['“That it is a good one. The slower, the better.”', '“I have seen cheap brandy cry like a child.”'], ['“Quality. Only great wines have legs like that.”', '“A glass of vodka and water has them too.”'], ...(w.type === 'sweet' || !(sugar(w) <= 10) ? [] : [['“That it is sweet.”', '“Then vodka would be a dessert.”']])],
  fact: `Alcohol leaves the thin film on the glass faster than water does. What is left pulls more wine up, until it gets heavy and runs down. It says ${w.alc.toFixed(1)} per cent, not quality.` }));

// Every year in the bottle the wine moves by its bones, less a little more each time. The same sum as in cellar.js, five years ahead.
const PARTS = ['fruit', 'balance', 'clean', 'depth'];
export function later(s, w) { const b = bones(w), y = w.from ? w.trips || 0 : Math.max(0, (s?.year || 0) - (w.bottledIn ?? s?.year ?? 0)); let sum = 0; for (let i = 1; i <= 5; i++) sum += clamp(b - (y + i) * 0.9 + 0.6, -7, 4); return b - y * 0.9 < 0.75 ? 'now' : sum > 0 ? 'better' : 'soon'; }
// what holds it up the most, by the same weights as bones(w)
const pillar = w => Object.entries({ acid: (w.clocks[2] - 9) * 1.1, grip: w.type === 'red' ? (w.clocks[3] - 4) * 0.7 : 0, sugar: w.type === 'sweet' ? 2 : 0, tannin: some(w, 'botte', 'skins') ? 1.6 : 0, sulphur: R.so2[w.dose].keep * 1.4 }).sort((a, b) => b[1] - a[1])[0][0];
Q('years', w => w.clocks && w.faults && R.so2[w.dose], (w, s) => {
  const k = later(s, w), why = pillar(w), ill = w.faults.mouse || w.faults.va;
  const half = [['“An empty bottle. I know you.”', '“You know me too well. But if I did not?”'], ['“Dust.”', '“On the outside, I hope.”'], ['“A bottle you had forgotten, and a very good evening.”', '“I like the evening. What about the wine?”']];
  const better = [['“A better one. Wine always gets better with time.”', '“Most of it gets worse. It just does it quietly.”'], ['“The same wine. Nothing happens under a cork.”', '“Everything happens under a cork. Slowly.”'], ['“Something much better.”', '“From what? It needs something to live on.”']];
  return { far: true, own: k !== 'better' && !!ill, half, ask: ['“I put one away for five years. What do I find?”', '“Five years from now. What is in this bottle?”'],
    yes: k === 'better' ? [`“A better one. The ${why} will carry it.”`, '“More than today.”', `“Something calmer, with more to say. It has the ${why} for it.”`] : k === 'soon' ? ['“A tired one.”', '“Something past its best. A year or two is fine, five is too long.”', '“A nice memory of a wine. Drink it within a couple of years.”'] : ill ? ['“Something worse. The fault outlives the fruit.”', '“Nothing you would thank me for.”', '“Less wine and more of the fault. Drink it now, or let me take it home.”'] : ['“Less than today.”', '“Not much. It is at its best while it is young.”', '“A tired version of this. It does not have the bones to wait that long.”'],
    no: k === 'better' ? [['“Vinegar. They all end up there.”', '“Not with a cork in, and no air. This one can wait.”'], ['“Nothing. You should drink every wine within a year.”', '“Most of them. Not this one. Taste it again.”'], ['“The same wine. Nothing happens under a cork.”', '“Everything happens under a cork. Slowly.”']] : better,
    fact: k === 'better' ? 'Acid, tannin, sugar and a little sulphur help a wine to last. Most wine in the world has too little of them, and is made to be drunk young.' : ill ? 'Time in the bottle seldom mends a fault. The fruit that covered it tends to fade first, and then the fault is alone in the glass.' : 'Most wine is made to be drunk within a few years. To grow older it needs acid, tannin, sugar or a little sulphur, and preferably more than one of them.' };
});

const LOW = {
  fruit: [['“The fruit.”', '“The fruit. The grapes were not where I wanted them.”', '“What came in from the field. It never was at its best, and that shows.”'], 'Fruit that is lost in the field stays lost. Rot, mildew or a week too many on the vine cannot be mended in a cellar.'],
  balance: [['“The balance.”', '“The balance. One corner sticks out.”', '“They do not all pull the same way. Something in there is a bit too loud.”'], 'Balance means that acid, body, grip, sugar and alcohol suit each other. If one of them sticks out, a blend is the easiest way to mend it.'],
  clean: [['“It is not quite clean.”', '“The cellar work. It is not as clean as it should be.”', '“I should have had my nose in that tank more often. You can smell it.”'], 'Most cellar faults start small. Full tanks keep the air out, and a nose in every tank once a week finds the rest while it can still be mended.'],
  depth: [['“The depth.”', '“It is a bit short. It says one thing and then stops.”', '“The end. It is over before you have made up your mind about it.”'], 'Much of what we call taste is smell that reaches the nose from the back of the mouth as you swallow. A wine with depth keeps sending it up. A short one stops.'],
};
// the same corners when even the lowest is good. Nobody should have to insult a fine wine to get the point.
const FINE = {
  fruit: ['“The fruit, if I have to choose.”', '“The fruit. It is good, and the rest is better.”', '“I would like a little more of the fruit. But then I always would.”'],
  balance: ['“The balance, by a hair.”', '“It leans a little. You have to know where to look.”', '“The balance. One corner is a millimetre out, and it keeps me awake.”'],
  clean: ['“It is a little untidy at the edges.”', '“The cellar work, if I have to choose.”', '“There is a small smell in one corner. Now that I have said it, you will find it too.”'],
  depth: ['“The depth, if I have to choose.”', '“The end. It could stay a few seconds longer.”', '“I would like it to linger a little more once it has gone down.”'],
};
const BEST = { fruit: '“The fruit is the best thing about it. Try again.”', balance: '“It stands perfectly straight. Look somewhere else.”', clean: '“It is as clean as a plate. Look somewhere else.”', depth: '“I can still taste it, and I swallowed a while ago. Try again.”' };
Q('weak', w => PARTS.every(k => Number.isFinite(w.parts?.[k])) && Math.max(...PARTS.map(k => w.parts[k])) - Math.min(...PARTS.map(k => w.parts[k])) >= 8, w => {
  const by = [...PARTS].sort((a, b) => w.parts[a] - w.parts[b]), low = by[0], top = by[3];
  return {
    own: true, ask: ['“Where is the weak spot? Every wine has one.”', '“You taste it too. What would you mend, if you could?”', '“Say one bad thing about it.”'],
    yes: w.parts[low] >= 78 ? FINE[low] : LOW[low][0],
    half: [['“The bottle. It is too small.”', '“I have had the same thought.”'], ['“The label. The cat signed it off.”', '“The cat has taste. Try again, inside the bottle.”'], ['“That there is not more of it.”', '“That is what they answer in job interviews.”']],
    no: LOW[top][0].map(l => [l, BEST[top]]), fact: LOW[low][1] };
});

// ---------- asking ----------
// A question this buyer has not asked before, if there is one. Otherwise one of those that are longest ago.
export function why(s, w, r, used = []) {
  if (!w?.clocks || !w.type) return null;
  const all = WHY.filter(q => q.ok(w, s)); if (!all.length) return null;
  const fresh = all.filter(q => !used.includes(q.id)), old = [...all].sort((a, b) => used.lastIndexOf(a.id) - used.lastIndexOf(b.id));
  return r.pick(fresh.length ? fresh : old.slice(0, Math.max(1, Math.ceil(old.length / 3)))).make(w, s, r);
}
