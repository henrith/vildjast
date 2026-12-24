// The people along the road. All invented. Same shape as in buyers.js, plus a land. A guide teaches and never buys.
import { fam } from './world.js';
const has = (w, ...f) => (w.tags.some(t => f.includes(fam(t))) ? 1 : 0);
const at = (x, lo, hi) => Math.max(0, Math.min(1, (x - lo) / (hi - lo)));

export const FOLK_EU = {
  // ---------- South Moravia ----------
  ondrej: {
    land: 'cz', name: 'Ondřej Malík', place: 'Pod Lampou', kind: 'Cellar bar', town: 'Brno', k: 1.06, cap: 225, qty: [54, 120], sharp: 2, patience: 4, need: 0,
    look: { skin: '#f1c9ae', hair: '#b0552c', style: 'beard', top: '#4f6f5a', glasses: true }, appeal: { nature: 1.5, romance: 0.6, precise: 1.0, humour: 1.1 },
    wants: [
      { w: 16, t: 'natural', see: w => (w.natural ? 1 : w.so2 > 70 ? -0.8 : 0.2), learn: 'He pours growers who add nothing, or next to nothing.' },
      { w: 10, t: 'type', see: w => ({ orange: 1, petnat: 0.9, rose: 0.4 }[w.type] || 0), learn: 'Skin contact and bubbles leave his fridge first.' },
      { w: 9, t: 'acid', see: w => at(w.clocks[2], 8.5, 10), learn: 'He wants a wine that wakes up at the last sip, not only the first.' }],
    hello: ['“Mind your head. Everybody hits that lamp once, and then they belong here.”', '“You ducked! Look at you. Practically from Brno.”', '“I told the whole tram about you. The number four. It was very interested.”'],
    scenes: [
      { ask: '“The growers around here wrote themselves a charter. It has a limit for all the sulphur in a dry wine. Guess the number.”', a: [
        ['“70 milligrams a litre.”', 14, '“You read charters for fun? Sit down. No, in the good chair.”'], ['“Zero. Obviously.”', -3, '“Zero is a religion. This is a charter.”'], ['“Depends who is asking.”', 5, '“That is what the ones with 150 always say.”']],
        fact: 'The Autentisté charter in Moravia allows at most 70 mg/l in total, wild yeast only, and no added sugar, acid or enzymes.' },
      { ask: '“Mendel, the pea monk, grew vines here too. In 1913 a cutting of his vine left town. Where did it go?”', a: [
        ['“Tokyo, by train.”', 14, '“By train! Across Siberia! With a ticket and everything, I like to think.”'], ['“To a pea.”', 6, '“He would have tried.”'], ['“Vienna, like everybody else.”', -3, '“Further. So much further.”']],
        fact: 'The cutting went by the Trans-Siberian railway. The mother vine died, and its Japanese descendants were later sent home to Brno.' },
      { ask: '“A guest sent back an orange wine because it looked rusty. What should I have said?”', a: [
        ['“White grapes, made like a red. The colour is the skins.”', 12, '“Short. True. I will say it slower and charge for it.”'], ['“That it has iron in it.”', -8, '“Then she would have sent back the bar as well.”'], ['“Nothing. Pour it into a dark glass.”', 5, '“Cowardly. Effective. Noted.”']],
        fact: 'Orange wine is white grapes left to ferment with their skins, which give colour, grip and tea-like bitterness.' }],
    yes: '“Yes. The lamp and I are both very moved.”', no: '“For that money I would have to sell the tram.”', bye: '“Come back when the price has also hit its head.”', cheap: '“That is what I pay for pickled cheese. Done, before you wake up.”',
  },
  bohus: {
    land: 'cz', name: 'Bohuslav Dvořák', place: 'The village feast', kind: 'Band leader and buyer', town: 'a village under the Pálava', k: 0.92, cap: 165, qty: [96, 200], sharp: 1, patience: 5, need: 8,
    look: { skin: '#e8b592', hair: '#8f8a86', style: 'short', top: '#ffffff', extra: 'cap' }, appeal: { nature: 0.6, romance: 1.4, precise: 0.4, humour: 1.5 },
    wants: [
      { w: 16, t: 'soft', see: w => at(5.5, w.clocks[3], w.clocks[3] + 3.5) * (w.clocks[3] <= 4 ? 1 : 0.2), learn: 'Trumpets and tannin do not mix. He wants no grip.' },
      { w: 11, t: 'fruit', see: w => has(w, 'redberry', 'stone', 'orchard', 'darkberry'), learn: 'It should taste of fruit. If it tastes of thinking, nobody dances.' },
      { w: 8, t: 'lowalc', see: w => at(14 - w.alc, 0.4, 2.2), learn: 'The feast lasts three days, so he keeps an eye on the alcohol.' }],
    hello: ['“You are the one from the north! Can you play anything? No? Can you carry something?”', '“Our Swede! The clarinet asked for you by name. Well, by country.”', '“There you are! The tuba has been lonely.”'],
    scenes: [
      { ask: '“September. Must is bubbling in every cellar. When is burčák at its best?”', a: [
        ['“In the middle of the storm. Still sweet, already dangerous.”', 13, '“Poetry! And a stomach ache. But mostly poetry!”'], ['“When it is clear and still.”', -6, '“Then it is wine, my friend. You are three weeks late.”'], ['“With the cap screwed on tight.”', -4, '“My cousin did that. We found the bottle in the pear tree.”']],
        fact: 'Burčák is grape must caught while it ferments, between about 1 and 7 per cent alcohol. By law it is sold only from 1 August to 30 November, and only from Czech grapes.' },
      { ask: '“The young men dance the verbuňk tonight. What is the right step?”', a: [
        ['“There is none. You make it up.”', 13, 'He embraces you. The hat falls off. “Exactly! Exactly.”'], ['“Left, left, right, jump.”', 2, '“You have read about it. It shows.”'], ['“The one towards the bar.”', 9, '“Also traditional!”']],
        fact: 'Slovácký verbuňk is an improvised men\'s dance from this region. UNESCO listed it in 2005.' },
      { ask: '“The maypole is thirty metres. It fell once. What do we do while they raise it?”', a: [
        ['“Play louder.”', 12, '“You ARE a musician!”'], ['“Stand somewhere else.”', 8, '“Wise. The trombone did not.”'], ['“Use a shorter pole.”', -6, 'The whole band looks at you. The accordion closes with a sigh.']],
        fact: 'Moravian maypoles for the hody feast are often taller than thirty metres.' }],
    yes: '“Sold! Boys, a fanfare! No, the short one!”', no: '“For the whole orchestra or per person?”', bye: '“We part as friends. In a minor key.”', cheap: '“At that price even the drummer can have some.”',
  },
  // ---------- Goriška Brda and the Karst ----------
  nives: {
    land: 'si', name: 'Nives Košuta', place: 'Osmica Pri Košutovih', kind: 'Farm tavern', town: 'the Karst', k: 0.98, cap: 190, qty: [72, 150], sharp: 1, patience: 5, need: 0,
    look: { skin: '#e7b693', hair: '#2a2326', style: 'curls', top: '#d49a35' }, appeal: { nature: 1.2, romance: 1.2, precise: 0.5, humour: 1.2 },
    wants: [
      { w: 14, t: 'acid', see: w => at(w.clocks[2], 8.6, 10.2), learn: 'She cuts the ham thick. The wine has to cut back.' },
      { w: 11, t: 'type', see: w => ({ red: 1, orange: 0.7 }[w.type] || 0), learn: 'Red first. Then amber. White is for washing the windows, she says, and winks.' },
      { w: 9, t: 'natural', see: w => (w.natural ? 1 : 0), learn: 'Her grandmother never owned sulphur, and lived to 94.' }],
    hello: ['“You followed the ivy! Good. Sit there, no, there, the other one is the dog\'s.”', '“Eggs, bread, chair, in that order. Then we talk.”', '“You are family now, which means you clear the table.”'],
    scenes: [
      { ask: '“Everybody comes to the osmica. Nobody asks why it is called that. Why is it called that?”', a: [
        ['“Osem means eight. You were allowed to sell for eight days.”', 14, 'She shouts it to the kitchen: “This one KNOWS!” Something is dropped.'], ['“After somebody called Osmi?”', 4, '“Uncle Osmi. Yes. Let us say yes.”'], ['“It means tavern.”', -3, '“It means arithmetic.”']],
        fact: 'A decree of 1784 let farmers sell their own wine tax-free for eight days a year. The ivy bunch still marks the door.' },
      { ask: '“Salty ham, a lot of fat. Two jugs. One soft, one sharp. Which one do I put down?”', a: [
        ['“The sharp one. Acid against salt and fat.”', 12, '“Teran. Always teran. You may stay for cheese.”'], ['“The soft one. To be kind.”', -5, '“Kind to whom? Now it tastes of nothing and candles.”'], ['“Both. It is an osmica.”', 8, '“This is also a correct answer.”']],
        fact: 'Teran is Refošk grown on the red earth of the Karst. Its acidity is the reason it works with the local dried ham.' },
      { ask: '“My cousin crossed this border every morning with a permit, to prune vines he already owned. What did he carry home?”', a: [
        ['“Coffee, under the prunings.”', 11, '“And once a radio. It was playing.”'], ['“Vine prunings.”', 4, '“Officially, yes.”'], ['“A grudge.”', 9, '“That too. It was very heavy.”']],
        fact: 'The 1947 border left about 2 000 hectares of these hills on the Yugoslav side and 1 300 on the Italian. Growers with land on both sides crossed with special permits.' }],
    yes: '“Good. We shake hands, and then you eat something.”', no: '“My ivy is not made of gold.”', bye: '“Then no wine. But you still take the eggs.”', cheap: '“For that? Do your parents know?”',
  },
  luka: {
    land: 'si', name: 'Luka Furlan', place: 'Zmaj', kind: 'Restaurant, twenty seats', town: 'Ljubljana', k: 1.24, cap: 330, qty: [30, 72], sharp: 3, patience: 3, need: 14,
    look: { skin: '#ecc3a4', hair: '#2c2624', style: 'beard', top: '#f4efe2' }, appeal: { nature: 0.9, romance: 0.5, precise: 1.6, humour: 0.5 },
    wants: [
      { w: 14, t: 'grip', see: w => at(w.clocks[3], 3.4, 6), learn: 'He cooks without much meat, so he likes the wine to bring the grip.' },
      { w: 13, t: 'depth', see: w => at(w.parts.depth, 58, 80), learn: 'He plates in layers and wants to drink in layers.' },
      { w: 9, t: 'herbal', see: w => has(w, 'herbal', 'floral', 'earth'), learn: 'Rosemary, hay, stones, flowers. He builds dishes from the hill, so the wine should smell of one.' }],
    hello: ['“You have eleven minutes. The beetroot has priority.”', '“I put your wine next to a dish. The dish complained. Come in.”', '“Finally. The staff keep calling the empty shelf by your name.”'],
    scenes: [
      { ask: '“A white with a month on its skins. How do I pour it?”', a: [
        ['“Cool, not cold. Big glass, some air.”', 13, '“Ten to twelve degrees. Good. We agree on something.”'], ['“Ice cold, like any white.”', -7, '“Then the grip turns to gravel. I have tried it on a critic.”'], ['“Quickly.”', 3, 'He almost smiles. It passes.']],
        fact: 'Cold makes tannin feel harsher and hides aroma, so skin-contact whites are poured warmer than other whites.' },
      { ask: '“Which honey bee may you keep in Slovenia?”', a: [
        ['“The Carniolan one, and no other.”', 13, '“Correct. Grey, gentle and hard-working. I am trying to hire some.”'], ['“Any bee that behaves.”', 3, '“They do behave. That is the point.”'], ['“Italian ones, they are friendlier.”', -6, 'A cook behind him drops a spoon.']],
        fact: 'The Carniolan honey bee is the only kind allowed in Slovenia. Vienna\'s first imperial teacher of beekeeping, Anton Janša, was a Slovene and a trained painter.' },
      { ask: 'He puts down a glass and a pencil. “What is wrong with this wine of yours?”', a: ['HONEST'], fact: 'A straight answer about a flaw is worth more to a sharp buyer than praise.' }],
    yes: '“Accepted. Leave it by the dry store. Do not touch the beetroot.”', no: '“That is the price of a table for two.”', bye: '“Eleven minutes. Thank you.”', cheap: '“You are undercharging. I will not repeat it.”',
  },
  // ---------- Langhe ----------
  carlo: {
    land: 'it', name: 'Carlo Viglino', place: 'Osteria del Cardo', kind: 'Osteria', town: 'Alba', k: 0.98, cap: 195, qty: [72, 150], sharp: 1, patience: 5, need: 0,
    look: { skin: '#e6b28d', hair: '#8d8480', style: 'bun', top: '#ffffff' }, appeal: { nature: 0.7, romance: 1.4, precise: 0.6, humour: 1.3 },
    wants: [
      { w: 15, t: 'acid', see: w => at(w.clocks[2], 8.8, 10.2), learn: 'His kitchen runs on butter, eggs and garlic oil. He needs acidity like a plumber needs water.' },
      { w: 10, t: 'soft', see: w => (w.clocks[3] <= 5 ? 1 : 0.1), learn: 'Anchovies and hard tannin taste of coins, he says.' },
      { w: 9, t: 'fruit', see: w => has(w, 'redberry', 'darkberry', 'nutty'), learn: 'Cherries and hazelnuts make him hum.' }],
    hello: ['“You are thin. Sit. This is not a conversation, it is soup.”', '“My friend! I told my wife you would come back for the tajarin. She said for the wine. Sit, prove me right.”', '“No menu for you. You eat what I would eat.”'],
    scenes: [
      { ask: '“The bagna càuda pot. All the vegetables are gone. A little sauce is left. What do you do?”', a: [
        ['“Break an egg in it and scramble.”', 14, 'He puts down the ladle and looks at the ceiling. “Thank you,” he says to it.'], ['“Use a cabbage leaf as a spoon.”', -8, '“In this house? With the door open?”'], ['“Dip the bread twice.”', -3, '“Once. ONCE. We are not animals.”']],
        fact: 'Bagna càuda has written table manners: no shovelling with cabbage leaves, no dipping twice, and an egg scrambled in the last of the sauce.' },
      { ask: '“A tourist wants something sweet, and points at Dolcetto. What do I tell him?”', a: [
        ['“The name is sweet. The wine is dry.”', 12, '“And then he orders it anyway, and then he is happy. Every time.”'], ['“That it is dessert wine.”', -7, '“Now he puts it on his panna cotta. You did that.”'], ['“To point at something else.”', 4, '“He has only one finger free. The other hand has bread.”']],
        fact: 'Dolcetto means “little sweet one”. The grapes are low in acid and taste sweet from the vine, and the wine is fermented dry.' },
      { ask: '“Sunday is the donkey race. My donkey does not race. What is the word I need?”', a: [
        ['“Carrot.”', 10, '“We tried. Now it is a fat donkey that does not race.”'], ['“Congratulations. He is winning at being a donkey.”', 13, '“Yes! That is what I told the bishop!”'], ['“Whip.”', -12, 'The music stops. There was no music, but it stops.']],
        fact: 'Alba races donkeys to make fun of Asti, which rode a horse race around Alba\'s walls in 1275.' }],
    yes: '“We are done talking. Now we eat about it.”', no: '“For that they would want a tablecloth. I own no tablecloth.”', bye: '“No deal. But you finish the plate.”', cheap: '“Say that again slowly so my wife can hear.”',
  },
  beatrice: {
    land: 'it', name: 'Beatrice Sacco', place: 'Enoteca Sacco', kind: 'Wine merchant since 1931', town: 'Torino', k: 1.28, cap: 350, qty: [36, 84], sharp: 3, patience: 3, need: 14,
    look: { skin: '#f0cbb2', hair: '#2a2630', style: 'sleek', top: '#7a2440' }, appeal: { nature: 0.5, romance: 0.8, precise: 1.6, humour: 0.7 },
    wants: [
      { w: 14, t: 'grip', see: w => (w.type === 'red' ? at(w.clocks[3], 5, 8.5) : 0.15), learn: 'She sells wine for cellars, so she looks for a skeleton.' },
      { w: 13, t: 'depth', see: w => at(w.parts.depth, 58, 82), learn: 'She waits a full minute between two sips. If nothing has changed, she stops.' },
      { w: 8, t: 'clean', see: w => at(w.parts.clean, 74, 92), learn: 'She forgives a wild wine. She does not forgive a dirty one.' }],
    hello: ['“You are four minutes early. In Torino that is a character trait. Please.”', '“I sold the last of yours to a judge. He has asked twice.”', '“I kept a bottle back for myself. I do not tell growers that.”'],
    scenes: [
      { ask: '“Why does a hard young red become soft with age? Be careful.”', a: [
        ['“Nobody is quite sure. The tannins change shape and grip less.”', 15, 'She puts the cap back on the pen. “In forty years you are the third person to say that.”'], ['“The tannins grow heavy and sink.”', -5, '“That is what I was taught too. It is on very thin ice.”'], ['“It gives up, like all of us.”', 7, '“Dottore, you should see my knees.”']],
        fact: 'Tannins grip because they bind the proteins in saliva. The old story that they join into long chains and fall out is not well supported, and researchers still argue about it.' },
      { ask: '“Drink now, or wait?”', a: ['AGE'], fact: 'Acid, tannin and depth let a wine age. Without them, time only makes it older.' },
      { ask: '“Write one honest line about its weakness. I will put it on the card.”', a: ['HONEST'], fact: null }],
    yes: '“Agreed. You will have a letter of credit by four. You will also have a chocolate. Take it.”', no: '“That is a price for a famous name. Come back with one.”', bye: '“Good afternoon. The arcades are that way, it will not rain on you.”', cheap: '“I ought to correct you. I am not going to.”',
  },
  // ---------- Catalonia ----------
  jordi: {
    land: 'es', name: 'Jordi Pla', place: 'La Sifonera', kind: 'Vermouth bar', town: 'Barcelona', k: 1.04, cap: 215, qty: [60, 132], sharp: 2, patience: 4, need: 0,
    look: { skin: '#dba67f', hair: '#2a2220', style: 'slick', top: '#ffffff' }, appeal: { nature: 1.1, romance: 0.7, precise: 0.7, humour: 1.5 },
    wants: [
      { w: 14, t: 'type', see: w => ({ sparkling: 1, petnat: 1, orange: 0.7, rose: 0.4 }[w.type] || 0), learn: 'Bubbles first. He considers a still wine a bubbly one that gave up.' },
      { w: 11, t: 'dry', see: w => (w.clocks[0] <= 1.6 ? 1 : 0), learn: 'The vermouth is sweet enough for everybody. He wants the wine dry.' },
      { w: 9, t: 'acid', see: w => at(w.clocks[2], 8.4, 9.8), learn: 'Olives, anchovies, crisps. Something has to clean up after them.' }],
    hello: ['“Is it before twelve? Then it is coffee. Is it after twelve? Then it is not.”', '“You again, at five past twelve. A professional.”', '“I named a sandwich after you. It is small, pale and very good.”'],
    scenes: [
      { ask: 'He hands you a porró, a glass jug with a spout like a bird. “White shirt, I see. Brave. Well?”', a: [
        ['Start close, pull away, finish close.', 13, 'A long thin arc, and not a drop on the shirt. Two pensioners applaud.'], ['Straight from arm\'s length.', 5, 'It hits you in the ear. The bar loves you.'], ['“May I have a glass?”', -4, '“You may. They are for tourists. Look, this one has a flamingo.”']],
        fact: 'A porró lets a whole table share one vessel without a mouth touching it. You begin near, stretch out your arm, and come back before you stop.' },
      { ask: '“Brut Nature. A lady says it has gone off, because it is not sweet. What is it?”', a: [
        ['“No sugar added at the end. Under three grams left.”', 13, '“Naked bubbles. That is what I should print on the awning.”'], ['“A mistake at the factory.”', -7, '“There is no factory. There is Mercè, and Mercè will hit you.”'], ['“It is for people who like lemons.”', 5, '“That is most of my friends.”']],
        fact: 'After the yeast is thrown out of a sparkling wine the bottle is topped up, usually with a little sugar. Brut Nature gets none, and may hold at most 3 grams a litre.' },
      { ask: '“Sant Sadurní has a street party for the louse that killed every vine in the country. Why would you do that?”', a: [
        ['“Because the vines came back.”', 13, '“And because it breathes fire, and children love that.”'], ['“To scare it off.”', 6, '“It is made of paper, my friend. We are not scaring anybody.”'], ['“Any excuse.”', 8, '“You have understood Catalonia.”']],
        fact: 'The Festa de la Fil·loxera is held on 7 and 8 September. A giant fire-spitting louse dances with the vines, and seven wise men save them.' }],
    yes: '“Done! Olives for this person!”', no: '“For that price it should come with the horse.”', bye: '“No hard feelings. Take an olive. One.”', cheap: '“Are you ill? Sign before you get better.”',
  },
  nuria: {
    land: 'es', name: 'Núria Camps', place: 'Brasa', kind: 'Cooks over open fire', town: 'Vilafranca del Penedès', k: 1.0, cap: 200, qty: [84, 180], sharp: 1, patience: 4, need: 8,
    look: { skin: '#d9a27c', hair: '#1f1a1e', style: 'braids', top: '#34427a' }, appeal: { nature: 1.3, romance: 0.9, precise: 0.6, humour: 1.0 },
    wants: [
      { w: 14, t: 'fruit', see: w => has(w, 'redberry', 'darkberry', 'stone'), learn: 'Char needs fruit. Smoke on smoke tastes like a fire brigade.' },
      { w: 11, t: 'full', see: w => at(w.clocks[1], 5, 6.8), learn: 'She cooks with embers and nuts, so thin wines vanish.' },
      { w: 8, t: 'natural', see: w => (w.natural ? 1 : 0.1), learn: 'She buys from people whose vineyards she has walked in.' }],
    hello: ['“Do not hug me, I am mostly soot. Hold this.” It is a very hot pepper.', '“Good, you brought hands. And wine.”', '“You smell of vineyard. I smell of fire. We are ready for guests.”'],
    scenes: [
      { ask: 'A table of black, burnt onions. “Calçots. Show me you have manners.”', a: [
        ['Bib on, peel off the black, dip, head back.', 14, 'Romesco on the chin, silence, then a nod. You have passed something.'], ['Knife and fork.', -7, '“Somebody call an ambulance. For me.”'], ['Eat the black part too.', 4, '“Respect. And also, no.”']],
        fact: 'Calçot comes from calçar, to put shoes on: growers pile earth around the onion as it grows, so the stem stays white and sweet.' },
      { ask: '“Wild boar went through a vineyard near the coast. They expected 28 000 kilos. How much was left to pick?”', a: [
        ['“About 3 000.”', 12, '“You have met them, then.”'], ['“Half?”', 3, '“That is what the insurance said too.”'], ['“More, they fertilise.”', -4, '“You are paying for dinner.”']],
        fact: 'That was one real farm in Alella. Growers fence, pick earlier than they want to, or lose the crop.' },
      { ask: '“Every town here has its own xató sauce, and all of them are the original. Which one do I say is right?”', a: [
        ['“The one of the town you are standing in.”', 13, '“You could be mayor. Of any of them.”'], ['“Vilafranca\'s, of course.”', 6, '“You have just lost Sitges and Vilanova. But you have me.”'], ['“They are all the same sauce.”', -9, 'She looks over both shoulders. “Never say that outside.”']],
        fact: 'Xató is a nut and pepper sauce on bitter salad. Its story is tied to the day the new wine barrel is tapped, and each town defends its recipe.' }],
    yes: '“Good. It goes on the long table, next to the fire.”', no: '“I would have to burn it to justify that.”', bye: '“Then we are done. Mind the embers.”', cheap: '“That is less than the onions! Give me all of it.”',
  },
  // ---------- Alsace ----------
  theo: {
    land: 'fr', name: 'Théo Jung', place: 'Au Coin du Poêle', kind: 'Winstub', town: 'Colmar', k: 0.98, cap: 190, qty: [84, 170], sharp: 1, patience: 5, need: 0,
    look: { skin: '#f2c1a6', hair: '#c9a36a', style: 'short', top: '#b5323a' }, appeal: { nature: 0.7, romance: 1.3, precise: 0.7, humour: 1.3 },
    wants: [
      { w: 15, t: 'acid', see: w => at(w.clocks[2], 8.6, 10), learn: 'Cabbage, cream, onions. He needs a wine with a knife in it.' },
      { w: 10, t: 'dry', see: w => (w.clocks[0] <= 2.2 && w.type !== 'red' ? 1 : 0), learn: 'White and dry. His guests have been surprised by sugar before.' },
      { w: 9, t: 'floral', see: w => has(w, 'floral', 'citrus', 'orchard'), learn: 'He opens the bottle at the table so that the smell reaches the next one.' }],
    hello: ['“There is a free half of a bench next to the notary. Everybody sits with somebody here.”', '“Your half of the bench is warm. The notary kept it.”', '“Salü! I have told them you are my cousin. Please act fat.”'],
    scenes: [
      { ask: 'He raises his glass. “And? What do we say?”', a: [
        ['“\'S gilt!”', 14, 'Eleven strangers answer. The windows rattle.'], ['“Santé!”', -2, '“Did somebody sneeze?”'], ['“Skål!”', 8, '“Whatever that was, again, and louder!”']],
        fact: 'Alsatians toast with “\'S gilt!”, it counts. “Santé” is what you say when somebody sneezes.' },
      { ask: '“How long have the restaurants in Strasbourg served flammekueche? Think big.”', a: [
        ['“Since the late 1960s. After the pizzerias.”', 14, '“Shhh! Not so loud! There are Parisians here!”'], ['“Since the Middle Ages.”', 3, '“On the farms, yes. In the restaurants, that is what the menu says.”'], ['“Since Tuesday.”', 6, '“That one there has been waiting since Tuesday, yes.”']],
        fact: 'Flammekueche was farm food for baking day. It reached Strasbourg\'s restaurants only in the late 1960s, once pizza had made flat things fashionable.' },
      { ask: '“Someone asks what is in the Edelzwicker.”', a: [
        ['“Whatever you had. That is the recipe.”', 12, '“That is the recipe! For everything!”'], ['“Only noble grapes.”', -4, '“You are thinking of the Gentil. That one has rules.”'], ['“A little Riesling and a lot of hope.”', 9, '“In a bad year, more hope.”']],
        fact: 'Edelzwicker is a free blend and every grower does it differently. A Gentil must hold at least half Riesling, Muscat, Pinot Gris or Gewurztraminer.' }],
    yes: '“\'S gilt! It counts!”', no: '“For that I would have to give you the stove.”', bye: '“No? Then a slice of kougelhopf, and no hard feelings.”', cheap: '“Notary! Write that down, quick!”',
  },
  madeleine: {
    land: 'fr', name: 'Madeleine Haas', place: 'La Flèche', kind: 'Head sommelier', town: 'Strasbourg', k: 1.3, cap: 360, qty: [30, 72], sharp: 3, patience: 3, need: 14,
    look: { skin: '#6b4430', hair: '#1a1416', style: 'short', top: '#1f1d26', extra: 'earrings' }, appeal: { nature: 0.8, romance: 0.7, precise: 1.6, humour: 0.6 },
    wants: [
      { w: 14, t: 'layers', see: w => at(w.parts.depth, 58, 82), learn: 'She tastes with her eyes shut and counts something on her fingers. The seconds, it turns out.' },
      { w: 11, t: 'balance', see: w => at(w.parts.balance, 64, 86), learn: 'Sugar needs acid, she says. Everybody forgets the acid.' },
      { w: 9, t: 'sweet', see: w => (w.type === 'sweet' ? 1 : w.clocks[0] >= 3 ? 0.5 : 0), learn: 'She is always looking for one great sweet wine more.' }],
    hello: ['“Good morning. I have three minutes of silence planned for your first glass. Do not talk.”', '“I remembered your wine on a Tuesday, for no reason. That is a good sign.”', '“You may talk during the first glass now.”'],
    scenes: [
      { ask: '“Under the hospital in this city there is a cask with white wine from 1472. How many times has anybody tasted it?”', a: [
        ['“Three.”', 14, '“Three. The last time was in 1944, when the city was free again. I walk past that street slowly.”'], ['“Every Christmas.”', -4, '“Then there would be no wine, only Christmas.”'], ['“Never. They are afraid of it.”', 5, '“That would be sensible.”']],
        fact: 'The wine is still kept in oak in the cellar of the Strasbourg hospital, and it still counts as wine.' },
      { ask: '“A bottle labelled Pinot Blanc. What is usually inside?”', a: [
        ['“Mostly Auxerrois.”', 14, '“Thank you. Poor Auxerrois. It does all the work and stands at the back of the picture.”'], ['“Pinot Blanc?”', 0, '“One would think.”'], ['“Chardonnay in disguise.”', 4, '“Its brother, actually. You are warmer than you know.”']],
        fact: 'Bottles labelled Pinot Blanc in Alsace are often 70 to 80 per cent Auxerrois, a full sibling of Chardonnay.' },
      { ask: '“One sentence. Its weakness.”', a: ['HONEST'], fact: null }],
    yes: '“Yes. It goes on page one, without an adjective.”', no: '“You are pricing the view.”', bye: '“Another year, then. Wine has time.”', cheap: '“I shall write to your mother.”',
  },
  // ---------- the five who teach ----------
  vlasta: { arrive: 'Vlasta comes down the lane with a paintbrush behind her ear.', land: 'cz', guide: 1, name: 'Vlasta Kučerová', place: 'the painted cellars', kind: 'Keeper of the lane', town: 'under the Pálava', look: { skin: '#eebd9c', hair: '#cfc9c4', style: 'bun', top: '#2f4fa0' } },
  zoran: { arrive: 'Zoran comes up between the terraces, without a word.', land: 'si', guide: 1, name: 'Zoran Bizjak', place: 'the cellar in the rock', kind: 'Makes amber wine', town: 'Goriška Brda', look: { skin: '#d9a583', hair: '#8b8784', style: 'beard', top: '#6d7a5e' } },
  pina: { arrive: 'Pina arrives on the back of somebody\'s Vespa, holding her hat.', land: 'it', guide: 1, name: 'Pina Bertolino', place: 'the cellar with the big casks', kind: 'Nebbiolo, as it always was', town: 'the Langhe', look: { skin: '#efc4a8', hair: '#f2efec', style: 'bun', top: '#66794a', extra: 'earrings' } },
  merce: { arrive: 'Mercè arrives on a bicycle with a crate of empty bottles on the back.', land: 'es', guide: 1, name: 'Mercè Soler', place: 'the bottle cellar', kind: 'Bubbles and human towers', town: 'the Penedès', look: { skin: '#d6a07a', hair: '#6a625f', style: 'short', top: '#2f7a4a' } },
  odile: { arrive: 'Odile comes across the rows under an umbrella. It is not raining.', land: 'fr', guide: 1, name: 'Odile Rieber', place: 'the cellar with the carved cask', kind: 'Picks last of all', town: 'Alsace', look: { skin: '#f2cdb6', hair: '#b9b4b2', style: 'braids', top: '#4a6fa5' } },
};
for (const k in FOLK_EU) FOLK_EU[k].id = k;
export const GUIDE = { cz: 'vlasta', si: 'zoran', it: 'pina', es: 'merce', fr: 'odile', se: 'birgitta' };

// People who turn up on an open cellar day. Only a face and a manner.
export const GUESTS = [
  { id: 'guest1', name: 'A cyclist with one trouser leg rolled up', look: { skin: '#f0c5a8', hair: '#7a4a2c', style: 'short', top: '#ffc93c' } }, { id: 'guest2', name: 'A retired teacher', look: { skin: '#f3cdb4', hair: '#d8d4d0', style: 'bob', top: '#7a9a6a', glasses: true } },
  { id: 'guest3', name: 'The quieter half of a couple', look: { skin: '#e3b08c', hair: '#4a3a33', style: 'slick', top: '#6f86a8' } }, { id: 'guest4', name: 'A sailor on leave', look: { skin: '#c98d66', hair: '#2a2423', style: 'beard', top: '#2f4a6f' } },
  { id: 'guest5', name: 'A florist with green fingers', look: { skin: '#f1c4a6', hair: '#b0452e', style: 'curls', top: '#e58fb0' } }, { id: 'guest6', name: 'A jazz drummer', look: { skin: '#7a4d34', hair: '#1d1719', style: 'short', top: '#5a3a6a' } },
  { id: 'guest7', name: 'A banker on holiday', look: { skin: '#efc6ac', hair: '#9a948f', style: 'slick', top: '#f2e6cf' } }, { id: 'guest8', name: 'A nurse, straight from the night shift', look: { skin: '#a86f4b', hair: '#221a1b', style: 'bun', top: '#5fb0a8' } },
  { id: 'guest9', name: 'A farmer in his good shirt', look: { skin: '#dd9f78', hair: '#cfc6b4', style: 'short', top: '#ffffff', extra: 'cap' } }, { id: 'guest10', name: 'A design student', look: { skin: '#f4d3c0', hair: '#3a5ac0', style: 'bob', top: '#22222a' } },
  { id: 'guest11', name: 'A bus driver on a day off', look: { skin: '#b87b55', hair: '#2b2220', style: 'mullet', top: '#c0503a' } }, { id: 'guest12', name: 'A birdwatcher with two pairs of binoculars', look: { skin: '#f0c9b0', hair: '#bdb6ae', style: 'braids', top: '#7d8a4e', glasses: true } },
];
