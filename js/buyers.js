// The people. All invented. wants[].see returns 0 to 1 for how well a wine fits,
// wants[].t is the topic that makes a claim relevant to this person.
import { fam } from './world.js';
import { FOLK_EU } from './folk_eu.js';
import { FOLK_NEW } from './folk_new.js';
import { DISHES_EU } from './pairing.js';

const has = (w, ...f) => (w.tags.some(t => f.includes(fam(t))) ? 1 : 0);
const at = (x, lo, hi) => Math.max(0, Math.min(1, (x - lo) / (hi - lo)));

export const BUYERS = {
  majken: {
    name: 'Majken Lund', place: 'Ava Vinbar', kind: 'Natural wine bar', town: 'Malmö', k: 1.06, cap: 215, qty: [48, 110], sharp: 2, patience: 4, need: 0,
    look: { skin: '#f3cdb4', hair: '#2b2a33', style: 'bob', top: '#ff7f66', extra: 'earrings', glasses: true },
    appeal: { nature: 1.6, romance: 0.7, precise: 0.8, humour: 1.0 },
    wants: [
      { w: 17, t: 'natural', see: w => (w.natural ? 1 : w.so2 > 60 ? -0.8 : 0.2), learn: 'She reads back labels for sulphur first and everything else second.' },
      { w: 11, t: 'funk', see: w => at(w.funk, 14, 30), learn: 'She likes a wine with a bit of farmyard. Clean bores her.' },
      { w: 9, t: 'type', see: w => ({ orange: 1, petnat: 1, rose: 0.4 }[w.type] || 0), learn: 'Orange and pét-nat are the first thing she asks about.' },
    ],
    hello: ['“You drove here with bottles in a baby seat. I respect that. Sit.”', '“Back again! The regulars have been asking for the vineyard with the cat.”', '“There you are. I kept your spot at the long table. A dog wanted it. I said no to a dog.”'],
    scenes: [
      { ask: '“Our website says: come in, and we will tell you what wine we have. So people come in. And they ask why it is cloudy. What do I tell them?”', a: [
        ['“Nobody filtered it. That is yeast and grape, and it is fine.”', 12, '“Thank you. I am going to print that on a tea towel.”'],
        ['“It means the wine is off, but in a cool way.”', -8, '“It really, really does not.”'],
        ['“Shake the bottle and hope.”', 3, '“Honestly? My mum does that. She hopes very hard.”'] ],
        fact: 'Unfiltered wine can be hazy with yeast and grape solids. Haze is not a fault by itself.' },
      { ask: 'She pours you something blind, from a bottle she keeps for tests. It smells of hamster cage, ten seconds after you swallow. She watches your face.', a: [
        ['“Mousy. It needed a pinch of sulphur or higher acid.”', 14, '“Finally. Someone who says it out loud.”'],
        ['“Complex! Very alive.”', -7, '“It is dead. I was testing you.”'],
        ['“Is there a mouse in here?”', 4, '“No. A mouse has better manners.”'] ],
        fact: 'Mousiness is made by bacteria in low-acid, low-sulphur wine. You cannot smell it in the glass because it only turns volatile at the pH of your mouth.' },
      { ask: '“My landlord has found out where I work. He sits down at the long table and asks for ‘normal wine’. Convince me not to cry.”', a: [
        ['“Put mine next to the normal one and pour both.”', 11, '“A duel. I love it. I will wear a cape.”'],
        ['“Normal wine is poison.”', -4, '“Easy, tiger. My mum drinks Rioja.”'],
        ['“Raise the rent on him.”', 6, '“That is not how rent works, but I like you.”'] ], fact: null },
    ],
    yes: '“Done. I am opening the first one tonight and telling nobody.”', no: '“That is a number for people with tablecloths.”', bye: '“Come back when you are less in love with it.”', cheap: '“Wait, really? Quick, sign here before you think.”',
  },
  rune: {
    name: 'Rune Ekdahl', place: 'Skillinge Hamnkrog', kind: 'Harbour fish restaurant', town: 'Skillinge', k: 1.0, cap: 195, qty: [60, 130], sharp: 1, patience: 4, need: 0,
    look: { skin: '#e9b795', hair: '#e8e4dc', style: 'beard', top: '#2f6f8f', extra: 'cap' },
    appeal: { nature: 0.8, romance: 0.9, precise: 1.0, humour: 1.4 },
    wants: [
      { w: 18, t: 'acid', see: w => at(w.clocks[2], 8.8, 10) * (w.type === 'red' ? 0.3 : 1), learn: 'He wants wine that behaves like a squeeze of lemon.' },
      { w: 10, t: 'earth', see: w => has(w, 'earth', 'citrus', 'greenberry'), learn: 'Stony, salty, citrus. He cooks the sea, after all.' },
      { w: 10, t: 'dry', see: w => (w.clocks[0] < 2 ? 1 : -1), learn: 'Sugar and shellfish make him sad.' },
    ],
    hello: ['He is shouting before you are through the door. “MIND THE COD.”', '“THE WINE PERSON! Sit! Not THERE, that is the plaice.”', '“My favourite farmer who is not a fish farmer!”'],
    scenes: [
      { ask: '“Mussels! Butter! A HILL of chips! What does the wine have to do?”', a: [
        ['“Cut the butter. You want acid, no oak and no tannin.”', 13, '“LEMON IN A BOTTLE. This is what I tell them!”'],
        ['“Match the weight. Something big and buttery.”', -7, '“Butter on butter on butter. My doctor says hello.”'],
        ['“Be cold.”', 5, '“Ha! Also true.”'] ],
        fact: 'High acid works on shellfish the way lemon does. A red with a lot of tannin can taste metallic with seafood.' },
      { ask: 'A gull lands on the terrace, walks over and looks at your sample bottle.', a: [
        ['Hold still and pour Rune a glass, slowly', 9, '“Nerves of steel. You should fish.”'],
        ['Offer the gull a herring', 8, 'The gull leaves with dignity. “That one is called Göran,” says Rune.'],
        ['Shout at it', -3, 'It takes the herring, the bread and your pen.'] ], fact: null },
      { ask: '“City people ask me for red with fish. What do I say?”', a: [
        ['“Say yes. A light one, low in tannin, a bit cool.”', 13, '“With grilled mackerel! I have been SAYING this!”'],
        ['“Say no. White with fish, always.”', -3, '“Ach. You sound like my father.”'],
        ['“Ask them to leave.”', 4, '“And go WHERE? There is sea on three SIDES!”'] ],
        fact: 'Light, low-tannin reds served cool are fine with richer fish such as mackerel, salmon or tuna.' },
    ],
    yes: 'He holds out his hand, finds a herring in it, changes hands and shakes yours.', no: '“FOR THAT I GET A BOAT.”', bye: '“No, no. Take a cod and go. No hard feelings. Take the cod.”', cheap: '“That is all? I would have paid with a whole halibut!”',
  },
  sami: {
    name: 'Sami Berg', place: 'Folk Bodega', kind: 'Pizza and natural wine', town: 'Lund', k: 0.92, cap: 112, qty: [110, 240], sharp: 0, patience: 5, need: 0,
    look: { skin: '#c98f68', hair: '#3a2a22', style: 'curls', top: '#f4f0e6', extra: 'flour' },
    appeal: { nature: 0.7, romance: 0.8, precise: 0.4, humour: 1.8 },
    wants: [
      { w: 14, t: 'silky', see: w => at(6 - w.clocks[3], 0, 3), learn: 'Wine by the carafe, next to a hot slice. Nothing that dries the mouth.' },
      { w: 12, t: 'fruit', see: w => has(w, 'redberry', 'darkberry', 'stone'), learn: 'He wants it to taste of fruit before anyone has to think.' },
      { w: 8, t: 'acid', see: w => at(w.clocks[2], 8.4, 9.6), learn: 'Tomato is acidic, so the wine has to keep up.' },
    ],
    hello: ['“Is this the wine? It is small. Every fifteen minutes a tram stops outside, and somebody on it has a birthday.”', '“My friend! The last one sold out before the mozzarella did.”', '“Family! Sit. You are getting a slice. This is not a question. WHICH slice is a question.”'],
    scenes: [
      { ask: '“Pepperoni with our own hot honey. And THEN they find the jar of chilli. What happens if your wine is strong?”', a: [
        ['“Alcohol makes chilli burn hotter. Pour something light, cool and fruity.”', 13, '“SO THAT is why table nine was crying.”'],
        ['“The alcohol puts the fire out.”', -7, 'He takes a bite, takes a sip, and slowly goes red.'],
        ['“You sell more water.”', 7, '“Business genius. Terrible chemistry.”'] ],
        fact: 'Alcohol amplifies the heat of chilli. Low alcohol, some fruit and a cool serving temperature calm it.' },
      { ask: '“Pineapple. On pizza. With your wine. Yes or no.”', a: [
        ['“Yes, if the wine has enough acid and fruit to dance with it.”', 11, 'He puts a hand on your shoulder. “Brave.”'],
        ['“I did not hear that question.”', 9, '“Good. Neither did my grandmother.”'],
        ['“No. And I am calling someone.”', 2, '“I called already. They were just eating one.”'] ], fact: null },
      { ask: 'He slides over a drawing by his daughter: a wasp drinking wine. “For your label. Fair price?”', a: [
        ['“One case, and she signs it.”', 14, '“She will be unbearable. Deal.”'],
        ['“It is a bit wobbly.”', -9, 'From behind the counter, a very small gasp.'],
        ['“I will hang it in the cellar.”', 9, '“Next to the good barrels, please. She will check.”'] ], fact: null },
    ],
    yes: '“Beautiful. Now eat, you look like a grape stick.”', no: '“For that they expect the whole pizza.”', bye: '“Too fancy for us today. Take a slice for the road.”', cheap: '“I feel like I am robbing you. Have a tiramisu.”',
  },
  britt: {
    name: 'Siv Ahl', place: 'Flickorna Lundgren på Skäret', kind: 'Garden café', town: 'Skäret', k: 0.98, cap: 165, qty: [36, 84], sharp: 0, patience: 5, need: 0,
    look: { skin: '#f6d6c2', hair: '#d9d2e6', style: 'bun', top: '#8c5aa8', extra: 'pearls', glasses: true },
    appeal: { nature: 0.8, romance: 1.8, precise: 0.4, humour: 1.0 },
    wants: [
      { w: 13, t: 'soft', see: w => at(10.6 - w.clocks[2], 0, 1.8), learn: 'Her guests are on holiday. Nothing sharp.' },
      { w: 12, t: 'floral', see: w => has(w, 'floral', 'honey', 'stone'), learn: 'Flowers, honey, ripe fruit. Garden smells.' },
      { w: 9, t: 'sweet', see: w => at(w.clocks[0], 1.5, 5), learn: 'She has a sweet tooth, and at home a shelf of sweet wine with dust on it.' },
    ],
    hello: ['“I am not one of the sisters, dear. They opened in 1938. I only carry the kettle. Sit, before it gets heavy.”', '“You look thin. Did it freeze? Did you eat? In that order.”', '“I put you in the photo album. Page nine, next to the king.”'],
    scenes: [
      { ask: '“A vanilla heart, dear. Shortcrust outside, custard inside, sugar down your front. What would you pour?”', a: [
        ['“Something at least as sweet as the heart, or the wine will taste sour.”', 13, '“That explains my sister-in-law\'s wedding.”'],
        ['“Bone dry, to balance it.”', -6, 'You both take a sip. You both make the same face.'],
        ['“Coffee.”', 8, '“An honest person. We used to have more of those.”'] ],
        fact: 'A dessert wine should be at least as sweet as the dessert. Otherwise the wine tastes thin and sour.' },
      { ask: '“I baked this pie at home, dear. Guess the secret ingredient, and I will tell you what the king carried away from this garden.”', a: [
        ['“Cardamom.”', 12, 'Her eyebrows go up a full centimetre. “Who told you?”'],
        ['“Love.”', 9, '“Butter, dear. The love went home with the king.”'],
        ['“Sulphites?”', 3, 'She laughs so hard she has to sit down.'] ],
        fact: 'In the late 1940s the crown prince, later King Gustaf VI Adolf, gave this garden a three-leaved spirea. In return he got Maltese cross, a red flower that Swedes also call “burning love”.' },
      { ask: '“My late husband only drank beer. What would you have given him?”', a: [
        ['“A pét-nat. Cloudy, bready, a bit of a mess. He would have pretended not to like it.”', 13, 'She looks out at the sea for a while. “He would, too.”'],
        ['“A better education.”', -9, 'The coffee gets noticeably cooler.'],
        ['“Beer. Let the man be.”', 10, '“Yes,” she says. “Yes, that is right.”'] ], fact: null },
    ],
    yes: 'She files the contract in a biscuit tin and gives you a box of vanilla hearts. “The king got the same, dear.”', no: '“Oh, sweetheart. No.”', bye: '“Another year, dear. Take a bottle of cordial.”', cheap: '“You are too kind for business. I will not tell anyone.”',
  },
  asger: {
    name: 'Asger Holm', place: 'Rascal', kind: 'Natural wine on tap', town: 'Frederiksberg, Copenhagen', k: 1.08, cap: 235, qty: [50, 130], sharp: 1, patience: 3, need: 14,
    look: { skin: '#f0c7a6', hair: '#c9813f', style: 'mullet', top: '#e9c94b', extra: 'moustache' },
    appeal: { nature: 1.1, romance: 0.7, precise: 0.6, humour: 1.6 },
    wants: [
      { w: 14, t: 'type', see: w => ({ petnat: 1, rose: 0.8, orange: 0.7, red: w.clocks[3] < 4.5 ? 0.6 : 0 }[w.type] || 0), learn: 'People come to him straight from work. Bubbles, pink, orange, chilled reds.' },
      { w: 11, t: 'lowalc', see: w => at(12.8 - w.alc, 0, 1.8), learn: 'Low alcohol means people order a second one.' },
      { w: 9, t: 'natural', see: w => (w.natural ? 1 : 0), learn: 'Copenhagen expects wild yeast by default.' },
    ],
    hello: ['“Hej! You are Swedish. I will speak slowly, and you will still not understand.”', '“The Swede! Rødgrød med fløde. Say it. Say it!”', '“You again! Our empty bottles come back for a refill too. I wrote one song for all of you. It is not good.”'],
    numbers: true,
    scenes: [
      { ask: 'NUMBERS', a: [], fact: 'Danish counts in twenties. Halvtreds is short for “halfway to the third twenty”: 2.5 × 20 = 50.' },
      { ask: '“The taps here change all the time, so I remember the wines by feeling, not by name. What feeling is yours?”', a: [
        ['“The last train home, and you decide to miss it.”', 14, '“Oh no. Yes. I mean: tak.”'],
        ['“Refreshing.”', -4, '“That is a word for toothpaste.”'],
        ['“The kitchen is closing, and somebody remembers the chips.”', 11, '“With the tarragon dip! That is a feeling you have to run for.”'] ], fact: null },
      { ask: '“Do Swedes and Danes make the same wine now?”', a: [
        ['“Same grape, mostly: Solaris. We just planted more of it.”', 13, '“You admitted it! Someone write that down!”'],
        ['“Ours is better.”', 3, '“And your bridge is half as funny.”'],
        ['“What is a Dane?”', 6, 'He applauds slowly. It is hard to tell if this is good.'] ],
        fact: 'Both countries started selling their own wine commercially around the year 2000. Solaris leads on both sides of the strait.' },
    ],
    yes: '“Skål! That is the same word in both countries. Suspicious.”', no: '“Not even in kroner that number is nice.”', bye: '“No deal. But stay. I have met a DJ who is also a dentist, and nobody here believes me.”', cheap: '“Is this a Swedish joke? I accept the joke.”',
  },
  tilda: {
    name: 'Tilda Gren', place: 'Natur', kind: 'Natural wine restaurant', town: 'Göteborg', k: 1.04, cap: 205, qty: [42, 96], sharp: 2, patience: 4, need: 8,
    look: { skin: '#a86f4c', hair: '#1f1a1a', style: 'braids', top: '#3f7d5a', extra: 'headscarf' },
    appeal: { nature: 1.7, romance: 0.8, precise: 1.1, humour: 0.8 },
    wants: [
      { w: 13, t: 'acid', see: w => at(w.clocks[2], 8.8, 10), learn: 'Roots are sweet. With no acid in the glass, beetroot turns into dessert.' },
      { w: 12, t: 'herbal', see: w => has(w, 'herbal', 'earth', 'citrus'), learn: 'She likes sorrel, juniper and horseradish. Herbs and stones feel like home.' },
      { w: 11, t: 'soil', see: (w, s) => at(s.soil, 40, 70), learn: 'She asks about your soil before she asks about your wine.' },
    ],
    hello: ['“I looked at your vineyard on satellite. I could count the rows. Come in, and mind the walls. They are mostly bottles.”', '“How are the worms? I am serious. How are they?”', '“I told a whole table about your hill. They want to meet the worms.”'],
    scenes: [
      { ask: '“A vegan guest tonight, and they told us when they booked. The kitchen is ready. Is your wine?”', a: [
        ['“Yes. I never fined it, so no egg white, milk protein or fish bladder.”', 14, '“You know how rarely anyone can answer that?”'],
        ['“It is made of grapes, so obviously.”', -6, '“Isinglass is made from fish swim bladders. Look it up. Not before dessert.”'],
        ['“A worm may have been involved.”', 6, '“The worm was a volunteer.”'] ],
        fact: 'Many wines are cleared with egg white, casein or isinglass. Unfined wines are vegan, and most natural wine is unfined.' },
      { ask: 'She opens a jar of soil from her own windowsill and hands you a spoon. “Smell. What do you get?”', a: [
        ['“Mushrooms and rain. It is alive.”', 13, '“That is geosmin and good housekeeping.”'],
        ['“Dirt.”', -4, '“Soil,” she says, in a voice that has ended friendships.'],
        ['Taste it', 9, 'She stares. “I only asked you to smell it.” She is clearly impressed.'] ],
        fact: 'The smell of rain on earth is mostly geosmin, made by soil bacteria. People can smell it in vanishingly small amounts.' },
      { ask: '“Beetroot, with sorrel and horseradish. It tastes of earth and sugar, and then it bites. White or red?”', a: [
        ['“Either, if it is fresh. A light red with acid and hardly any grip.”', 13, '“That is what I landed on after two months.”'],
        ['“A big oaky red. Earth with earth.”', -5, '“Then it tastes of furniture.”'],
        ['“Whatever I brought.”', 5, '“A salesperson after all.”'] ], fact: null },
    ],
    yes: 'She writes it on the menu in pencil, then goes over it in ink.', no: '“I counted it in beetroots. So, no.”', bye: '“Not this year. Feed your soil and come back.”', cheap: '“You are undercharging. I will take it, and I will tell you that once.”',
  },
  gorel: {
    name: 'Görel Stjärna', place: 'Bjärsjölagårds Slott', kind: 'Castle weddings', town: 'Bjärsjölagård', k: 1.0, cap: 175, qty: [150, 320], sharp: 1, patience: 3, need: 18,
    look: { skin: '#f2c9ae', hair: '#e7c66a', style: 'updo', top: '#d94f7a', extra: 'headset' },
    appeal: { nature: 0.5, romance: 1.6, precise: 0.6, humour: 0.7 },
    wants: [
      { w: 14, t: 'clean', see: w => (w.parts.clean > 82 && w.funk < 22 ? 1 : w.funk > 30 ? -1 : 0), learn: 'Three hundred aunts. Nobody may say the word farmyard.' },
      { w: 11, t: 'type', see: w => ({ petnat: 1, rose: 1, white: 0.7 }[w.type] || 0), learn: 'Bubbles, pink, or white. In photographs, red looks like an accident.' },
      { w: 9, t: 'floral', see: w => has(w, 'floral', 'redberry', 'stone'), learn: 'Pretty smells. The bride will put her nose in it.' },
    ],
    hello: ['“You have nine minutes. The doves are loose, and the groom is behind Adam. Adam is a lime kiln.”', '“You! Good. Someone reliable. The hired swan has eaten a place card.”', '“Darling. You are the only supplier I have not dreamed about shouting at.”'],
    scenes: [
      { ask: '“The groom\'s father says real wine has a cork. Fix this in one sentence.”', a: [
        ['“Tell him the crown cap is traditional: Champagne ages under them for years.”', 13, '“That will work on him. He owns a boat.”'],
        ['“Tell him he is wrong.”', -4, '“He is paying, so he is not.”'],
        ['“Give him a cork to hold.”', 9, 'She writes this down.'] ],
        fact: 'Traditional-method sparkling wines usually rest on their yeast under a crown cap. The cork only goes in at the end.' },
      { ask: '“How many bottles for a hundred and twenty guests, dinner and dancing?”', a: [
        ['“Half a bottle each for dinner, a glass of bubbles, some spare. Call it ninety.”', 13, '“You have done this before, or you can count. Either is rare.”'],
        ['“Three hundred, to be safe.”', -5, '“To be sued, you mean.”'],
        ['“How sad are they?”', 7, 'A tiny, professional smile.'] ], fact: null },
      { ask: 'Something large splashes into the sangria. She does not turn around.', a: [
        ['“I can hold the bottles while you handle that.”', 12, '“No. It can swim. Probably. Continue.”'],
        ['“Was that the cake?”', 8, 'She closes her eyes. “Do not speak it into being.”'],
        ['Pretend nothing happened', 5, '“Excellent. You could work here.”'] ], fact: null },
    ],
    yes: '“Signed. Deliver to the kitchen, not the herb garden. The last driver came out married.”', no: '“For that I can get someone with a surname.”', bye: '“Time. Out. Mind the doves.”', cheap: '“That is under budget. I do not know this feeling.”',
  },
  noor: {
    name: 'Noor Haddad', place: 'Dashi', kind: 'Sixteen seats, one star', town: 'Stockholm', k: 1.22, cap: 390, qty: [24, 54], sharp: 3, patience: 3, need: 26,
    look: { skin: '#d8a67e', hair: '#17141f', style: 'sleek', top: '#20243a', extra: 'pin' },
    appeal: { nature: 0.9, romance: 0.7, precise: 2.0, humour: 0.4 },
    wants: [
      { w: 18, t: 'layers', see: w => at(w.score, 74, 90), learn: 'She buys the best one or none.' },
      { w: 11, t: 'depth', see: w => at(w.parts.depth, 55, 80), learn: 'She waits for the second and third thing a wine says.' },
      { w: 8, t: 'balance', see: w => at(w.parts.balance, 78, 94), learn: 'Nothing may stick out. Not even something good.' },
    ],
    hello: ['One of the eight seats at the counter is pulled out for you. She has already poured, smelled and written half a page. “Good morning.”', '“I still think about last year\'s. That is a compliment and a warning.”', '“I kept you the round table. That is a quarter of the restaurant. I do not do that.”'],
    scenes: [
      { ask: '“Your acidity. How much of it is malic?”', a: [
        ['“Most, unless malolactic happened. Then it is lactic, and softer.”', 15, 'A very small nod. From her, this is a parade.'],
        ['“All of it is natural.”', -6, '“So is hemlock.”'],
        ['“I would have to check my notes.”', 6, '“Better than inventing it.”'] ],
        fact: 'Cool-climate grapes hold a lot of malic acid, the acid of green apples. Malolactic bacteria turn it into softer lactic acid.' },
      { ask: '“Tell me what is wrong with it.”', a: ['HONEST'], fact: 'Knowing the weakness of your own wine is most of what makes a grower credible.' },
      { ask: '“When should I open it?”', a: ['AGE'], fact: 'Acid, tannin, sugar and a little sulphur help wine last. Pét-nat and rosé are for this summer.' },
    ],
    yes: '“Yes.” She writes the name of your farm in fountain pen. The speakers play something from 1984. One of her feet knows it.', no: '“The wine is not there yet. Neither is the price.”', bye: '“Bring me the next one. I mean that.”', cheap: '“You do not know what you have made. I would find that out, if I were you.”',
  },
  conny: {
    name: 'Conny Storm', place: 'Storm & Partners', kind: 'Reseller', town: 'A car park, mostly', k: 0.66, cap: 120, qty: [180, 900], sharp: 1, patience: 4, need: 0, inbound: true,
    look: { skin: '#eab892', hair: '#5a3a24', style: 'slick', top: '#7a8597', extra: 'phone' },
    appeal: { nature: 0.2, romance: 0.4, precise: 0.8, humour: 1.2 },
    wants: [
      { w: 12, t: 'volume', see: w => at(w.bottles, 80, 400), learn: 'He counts pallets, not flavours.' },
      { w: 10, t: 'clean', see: w => (w.parts.clean > 75 ? 1 : -0.6), learn: 'Returns cost him money. Clean wine does not come back.' },
      { w: 6, t: 'fruit', see: w => has(w, 'redberry', 'stone', 'orchard', 'tropical'), learn: 'His customers say “fruity” and mean “yes”.' },
    ],
    hello: ['A silver estate car stops on your grass. “Is this the place with the wine? I take everything. Everything!”', '“My favourite small producer! I say that to all of you, but to you I say it louder.”', '“You have grown! Not you. The volumes.”'],
    scenes: [
      { ask: '“I have a fellow in Blekinge. Same wine. Half your price. Convince me.”', a: [
        ['“Then you would be in Blekinge.”', 14, 'A pause. A grin. “Damn.”'],
        ['“Half? I can match that!”', -10, '“Wonderful!” He is already typing.'],
        ['“Does the fellow have a cat?”', 9, 'Korken walks across the bonnet of the car. Conny has no answer.'] ],
        fact: 'A classic squeeze. If the cheaper offer were real, he would not need to tell you about it.' },
      { ask: 'His phone rings. “Sorry, that is the OTHER vineyard.” The screen says “Mum”.', a: [
        ['“Say hello to her from me.”', 14, 'He goes the colour of Rondo.'],
        ['“Fine, fine, a discount!”', -10, '“Mum, I will call you back. I am winning.”'],
        ['Wait politely', 5, '“Yes, Mum. No, Mum. I am eating.”'] ], fact: null },
      { ask: '“Sixty days payment, free delivery, and I choose the label. Standard.”', a: [
        ['“Thirty days, you collect, and my label stays.”', 14, '“You have been talking to people.”'],
        ['“Sure, standard is standard.”', -9, '“I like you. You are my favourite kind.”'],
        ['“Standard where?”', 9, '“In my car.”'] ], fact: 'Payment terms are part of the price. Sixty days of waiting is a loan from you to the buyer.' },
    ],
    yes: 'He pays with a handshake, then a bank transfer, then another handshake.', no: '“For that I could get France.”', bye: '“You will call me!” The car takes some of the hedge with it.', cheap: '“Oh, we are going to be very good friends.”',
  },
  haruka: {
    name: 'Haruka Mori', place: '3amours', kind: 'Importer’s shop and bar', town: 'Tokyo', k: 1.28, cap: 420, qty: [36, 90], sharp: 3, patience: 4, need: 48,
    look: { skin: '#f1cfae', hair: '#23202b', style: 'short', top: '#e6e1d3', extra: 'notebook' },
    appeal: { nature: 2.0, romance: 1.1, precise: 1.2, humour: 0.7 },
    wants: [
      { w: 15, t: 'soil', see: (w, s) => at(s.soil, 52, 80), learn: 'She walks the rows before she opens a bottle.' },
      { w: 13, t: 'natural', see: w => (w.natural ? 1 : -0.5), learn: 'Next to nothing added, or she says a polite goodbye.' },
      { w: 10, t: 'layers', see: w => at(w.score, 72, 88), learn: 'Quiet wines that open slowly.' },
    ],
    hello: ['She arrives by bus, in rubber boots, and goes straight to the vines. You find her crouched by row three.', '“I dreamed about a toad. I took it as a good sign.”', 'She bows to Korken first, then to you. “They ask about you at our bar,” she says. It is not clear which of you she means.'],
    scenes: [
      { ask: '“How many kinds of animals live here?”', a: ['CRITTERS'], fact: 'Biodiversity counts are used by some growers as a health check for a farm, much like a blood test.' },
      { ask: 'She points at a weed between the vines. “And this one?”', a: [
        ['“Yarrow. I leave it. The ladybirds like it.”', 15, 'She takes a photo of the yarrow, not of the vines.'],
        ['“I will pull it out.”', -9, '“Oh,” she says, very quietly.'],
        ['“No idea, but it was here first.”', 9, '“A good reason.”'] ],
        fact: 'Yarrow flowers feed ladybirds, hoverflies and parasitic wasps, all of which eat vineyard pests.' },
      { ask: '“What will you do in a year when it goes wrong?”', a: [
        ['“Make less, say so, and pour it anyway.”', 15, 'She closes the notebook. “Then we can work together.”'],
        ['“It will not go wrong.”', -8, 'A cloud passes over. Literally.'],
        ['“Pét-nat.”', 10, 'She laughs for the first time.'] ], fact: null },
    ],
    yes: 'She wraps the first bottle in a cloth with frogs on it. For the shelf in the shop she will write a very small newspaper. Korken gets the front page.', no: '“It is a high price for a wine that is still thinking.”', bye: '“I will come back in another season.”', cheap: '“This is too little. Please think about your roof.”',
  },
};

Object.assign(BUYERS, FOLK_EU, FOLK_NEW);
for (const id in BUYERS) BUYERS[id].id = id;

// Dishes for the pairing question. ok() decides, by rule, whether this wine fits.
export const DISHES = [
  { id: 'oyster', dish: 'raw oysters', ok: w => w.clocks[2] >= 9.3 && w.clocks[3] <= 3 && w.clocks[0] < 2.5, why: 'High acid does the lemon\'s job, and there is no tannin to turn metallic.', not: 'Oysters need sharp acid and no tannin.' },
  { id: 'herring', dish: 'fried herring and mash', ok: w => w.clocks[2] >= 9 && w.clocks[1] <= 7 && w.clocks[3] <= 4.5, why: 'Acid cuts the frying butter.', not: 'Buttery herring wants more freshness or less weight.' },
  { id: 'chevre', dish: 'warm goat\'s cheese', ok: w => w.clocks[2] >= 9.4 && w.type !== 'red', why: 'Goat\'s cheese is acidic, so the wine has to be too.', not: 'Goat\'s cheese is sharp and makes softer wines taste flat.' },
  { id: 'lamb', dish: 'grilled lamb', ok: w => w.type === 'red' && w.clocks[3] >= 4.5 && w.clocks[1] >= 5.5, why: 'Protein and fat soften the grip, and the grip cleans up the fat.', not: 'Lamb asks for a red with some body and grip.' },
  { id: 'chilli', dish: 'something with a lot of chilli', ok: w => w.alc <= 12.6 && w.clocks[3] <= 4, why: 'Low alcohol and low grip keep the chilli from flaring up.', not: 'High alcohol or grip pours petrol on chilli.' },
  { id: 'mushroom', dish: 'chanterelles on toast', ok: w => w.clocks[1] >= 5.2 && w.clocks[3] <= 6.5, why: 'Butter and mushrooms want some body to lean on.', not: 'Chanterelles in butter would roll right over it.' },
  { id: 'blue', dish: 'blue cheese', ok: w => w.clocks[0] >= 5, why: 'Sweet against salty. The oldest trick there is.', not: 'Blue cheese wants real sweetness. Dry wine turns bitter.' },
  { id: 'crayfish', dish: 'crayfish and dill', ok: w => w.clocks[2] >= 9.3 && w.clocks[3] <= 3.5 && w.clocks[0] < 2.5 && !w.vessels.includes('barrel'), why: 'Fresh, dry and without oak is right for salt and dill.', not: 'Crayfish in dill brine wants something crisp, dry and unoaked.' },
];
DISHES.push(...DISHES_EU.filter(d => d.land !== 'se'));
export const TALES = [
  '“My great-grandfather planted these vines in 1911.”', '“The king has a case of this in his kitchen.”', '“These grapes were picked by moonlight. All of them.”', '“This grape grows nowhere else on earth.”', '“A famous French critic cried when he tasted it.”',
];
