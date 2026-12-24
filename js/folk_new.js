// Five more people, who came with their bars. The bars are real and the people are not. Written by tools/places.mjs from lab/talk/real/.
import { fam } from './world.js';
const has = (w, ...f) => (w.tags.some(t => f.includes(fam(t))) ? 1 : 0);
const at = (x, lo, hi) => Math.max(0, Math.min(1, (x - lo) / (hi - lo)));

export const FOLK_NEW = {
  elis: {
    name: 'Elis Rask', place: 'Chewie’s Bar', kind: 'Natural wine bar with a dog', town: 'Stockholm', k: 1.04, cap: 205, qty: [36, 84], sharp: 1, patience: 5, need: 4,
    look: { skin: '#f0cdb4', hair: '#7b5a3c', style: 'beard', top: '#3f6a8c' },
    appeal: { nature: 1.4, romance: 1.1, precise: 0.6, humour: 1.5 },
    wants: [
      { w: 12, t: 'light', see: w => at(8 - w.clocks[1], 0, 3), learn: 'He wants a wine that is light on its feet. He is not, he says, so somebody has to be.' },
      { w: 10, t: 'funk', see: w => (w.funk > 36 ? -0.8 : at(w.funk, 8, 18) * at(38 - w.funk, 0, 12)), learn: 'A little barn in the glass is nice. When Chewie looks round for the other dog, it is too much.' },
      { w: 7, t: 'grip', see: w => at(w.clocks[3], 1.5, 4) * (w.clocks[3] < 7 ? 1 : 0.3), learn: 'There is no kitchen, only crisps, olives and nuts. Salt gets on well with a little grip.' },
      { w: 7, t: 'natural', see: w => (w.natural ? 0.4 + 0.6 * at(220 - w.bottles, 0, 140) : w.so2 > 60 ? -0.5 : 0), learn: 'Natural, and not too much of it. When a wine runs out, he gets to write a new name on the board.' },
    ],
    hello: ['“Welcome. That is Chewie. The bar is named after him, so he goes first.” Something warm leans against your knee. “Good. You may sit.”', '“He has come in from the country for this,” says Elis. “I only said your name. He was ready long before I was.”', '“I have wiped a wine off the board to make room for yours. It was a good wine. It understood.”'],
    scenes: [
      { ask: 'Chewie smells your glass from a polite distance. “He has the better nose of the two of us,” says Elis. “So why am I the one who writes the tasting notes?”', a: [
        ['“You win at fruit. He never needed to find a pear.”', 14, 'Elis thinks about it for a whole minute. “He takes the postman, I take the pears. That is fair.”'],
        ['“His handwriting.”', 8, '“It is better than mine. But he only writes about people.”'],
        ['“No idea. A dog smells everything far better than we do.”', -4, '“Not bananas. He is quite open about it.”'] ],
        fact: 'Dogs and people have been compared on fifteen smells. Dogs won ten, and most of those were fatty acids, the kind in sweat. People won five, all of them found in fruit or flowers. A hunter has little use for a ripe pear.' },
      { ask: 'A guest finds a bag of nuts and raisins in her coat, and holds out a handful to Chewie. Elis puts down the glass he has been drying since you came in. “What do we tell her?”', a: [
        ['“Thank you, but no. Not one raisin, and no grapes either.”', 15, 'The bag goes up on the top shelf. Chewie gets a belly rub instead. He seems to have planned it that way.'],
        ['“That he is working.”', 6, '“He is, tonight. He came into town for it. But she should have the real reason.”'],
        ['“That one or two will not hurt a dog of his size.”', -10, '“Nobody knows how many will. So it has to be none.”'] ],
        fact: 'Grapes, raisins and dried currants can wreck a dog’s kidneys. Nobody knows what amount is safe, and some dogs fall ill from very little. If a dog has eaten any, ring a vet at once, even if it seems fine.' },
      { ask: 'Elis wipes a wine off the board. “Gone,” he says. “There is a guest over there who wonders why we write the wines up by hand.”', a: [
        ['“One cask is three hundred bottles. Then it is over until next year.”', 13, '“Three hundred, for the whole world. We had twelve of them.” He looks at the empty line. “I should have waved.”'],
        ['“A board never runs out of ink.”', 8, '“I bought a printer once. It would not do black until I gave it some blue.”'],
        ['“Because natural wine goes off so quickly that you have to sell it in a hurry.”', -5, '“I have one at home from 2011. It is in no hurry at all. We get on very well.”'] ],
        fact: 'A barrel of the usual size holds 225 litres, which is 300 bottles at most. A small grower may fill only one or two with each wine, and share them out between several countries. After that you wait for the next harvest.' },
    ],
    yes: 'Chewie turns his head towards you. “He says yes,” says Elis. “I was on my way there too, only slower.”', no: 'Chewie turns his head and looks at the lake. “He is always like that about high prices,” says Elis. “I am more polite, but I agree.”', bye: '“Not this time.” He straightens the little yellow sign that says everything will be all right. “It does not say when.”', cheap: '“Rask is Swedish for quick, and for once I will be. Yes.” He looks at you a little longer. “Did you count your own hours?”',
  },
  fanny: {
    land: 'cz', name: 'Fanny Novak', place: 'Weinskandal', kind: 'Natural wine importer and bar', town: 'Vienna', k: 1.18, cap: 290, qty: [48, 108], sharp: 2, patience: 4, need: 12,
    look: { skin: '#dfa886', hair: '#dcc27c', style: 'short', top: '#2145ad', extra: 'earrings' }, appeal: { nature: 1.7, romance: 0.4, precise: 0.9, humour: 1.4 },
    wants: [
      { w: 16, t: 'funk', see: w => (w.so2 > 60 ? -0.8 : at(w.funk, 12, 28)), learn: 'The shop goes from classy with a twist, by way of funky, to freaky. She starts at the far end and walks backwards.' },
      { w: 11, t: 'other', see: w => has(w, 'spice', 'funk', 'bread', 'nutty'), learn: 'She sniffs for pepper, hay, bread and nuts. If she wants fruit, she says, there is a market.' },
      { w: 9, t: 'light', see: w => at(6.4 - w.clocks[1], 0, 1.8), learn: 'There is a garden at the bar. A wine for a garden should not have to be carried out by two people.' }],
    hello: ['“Put the bag down. This is my china pig. Every sales word costs a euro, ‘passion’ costs two. He is saving up for Burgundy. So, what is it?”', '“You again, and you still have not said ‘terroir’. The pig is getting thin.”', '“There you are. I kept a chair for you. The pig is sitting on it, just push him over.”'],
    scenes: [
      { ask: '“Vienna has a wine of its own, Gemischter Satz. Many grapes in one bottle. So when do they get to know each other?”', a: [
        ['“In the vineyard. They grow together and are picked together.”', 14, '“Exactly. The blend was decided by whoever held the spade.”'], ['“At the wine tavern, like everybody else.”', 6, '“That is the second time they meet. It is louder.”'], ['“In the tank. A good blender tastes and adds until it is right.”', -4, '“Then it is a cuvée. Lovely word. The pig will let that one go.”']],
        fact: 'A Wiener Gemischter Satz comes from one vineyard in Vienna: at least three white grapes, picked and pressed together, none of them more than half. Mixed rows were once insurance. If frost took one grape, another came through.' },
      { ask: '“The pepper in a Veltliner has a name. Rotundone. It sounds like my uncle. What is it called after?”', a: [
        ['“A weed. Nut grass, Cyperus rotundus.”', 15, '“A weed. That sounds even more like my uncle.”'], ['“Your uncle. He sneezed first.”', 8, '“He sneezes last. Nobody leaves the table before he has.”'], ['“The Rotunde, that big dome in the Prater. They found it here in Vienna.”', -3, '“The dome burnt down in 1937. You are thinking of smoke.”']],
        fact: 'It was found in nut grass in 1967, and hardly anybody cared. In 2008 Australian researchers caught it making the pepper smell in Shiraz, and in peppercorns too. Later an Italian group found plenty of it in Grüner Veltliner.' },
      { ask: '“We sort wines into ‘classy with a twist’, ‘funky’ and ‘freaky’, and then by colour. Say I put a white from an amphora under orange. Right or wrong?”', a: [
        ['“Wrong, if the skins stayed outside. Clay is a pot, not a colour.”', 14, '“A pot, not a colour. Even the pig looked up.”'], ['“Right. I have seen an amphora. It was orange.”', 8, '“I cannot fault that. I have tried for a whole minute.”'], ['“Right. In an amphora the skins stay in. That is what it is for.”', -4, '“Often, not always. My grandmother keeps umbrellas in hers.”']],
        fact: 'Orange is about the skins, amphora only about the vessel. In eastern Georgia whites go into the buried jar with all their skins. In Imereti, in the west, they add only a small part or none, and the wine is paler.' }],
    yes: '“Sold. The shop is a few doors up from the bar. I will try not to open any on the way.”', no: '“For that I would have to break the pig.”', bye: '“No deal, no drama. Say ‘passion’ on your way out. He has to eat.”', cheap: '“That little? Where is my pen?” It is behind her ear. “The pig saw nothing.”',
  },
  duje: {
    land: 'si', name: 'Duje Perkov', place: 'Peperoncino', kind: 'Wine and good things to eat', town: 'Lovran', k: 1.08, cap: 225, qty: [36, 78], sharp: 1, patience: 5, need: 6,
    look: { skin: '#cc9268', hair: '#2a2627', style: 'beard', top: '#d4604a' }, appeal: { nature: 1.3, romance: 1.4, precise: 0.5, humour: 1.4 },
    wants: [
      { w: 13, t: 'story', see: w => Math.min(1, ((w.grapes || []).length > 1 ? 0.5 : 0) + ((w.vessels || []).includes('amphora') ? 0.5 : 0) + ((w.styles || []).some(x => ['skins', 'botte', 'trad', 'noble', 'straw'].includes(x)) ? 0.4 : 0) + ((w.how || []).some(h => h.old) ? 0.3 : 0)), learn: 'He needs somewhere to begin: old vines, two grapes in one bottle, a clay jar, a wine that took the long way round.' },
      { w: 12, t: 'fruit', see: w => has(w, 'redberry', 'stone'), learn: 'Lovran has a cherry of its own, the brtošinka, and gives it a party in June. He would like one in the glass all year, and he accepts an apricot.' },
      { w: 8, t: 'earth', see: w => has(w, 'earth'), learn: 'Wet stone, tea, a little smoke. The wine should look at home between the ham, the cheese and the olive oil.' },
      { w: 6, t: 'lowalc', see: w => at(13.2 - w.alc, 0, 1.8), learn: 'People taste their way along the whole counter. At the far end they should still be able to read the labels.' }],
    hello: ['“Come in, come in. Two tables, one ham, and a true story for every bottle. Then there are mine. I will say which is which.”', '“You. I have told both tables about your wine. In my version there is a horse.”', '“The shelf has gaps again. I have been filling them with stories, but people keep asking for wine. What have you got?”'],
    scenes: [
      { ask: '“A guest at table two has tried the red sauce. Now he says that his tongue is on fire. True story, or nearly?”', a: [
        ['“Nearly. The alarm is ringing, but there is no fire.”', 14, '“No fire. I shall tell him. He is out in the lane with his mouth open, waiting for wind.”'], ['“True. Chilli is an acid, and it burns the skin.”', -4, '“Then the lemon on the counter is far more dangerous. I shall keep an eye on it.”'], ['“True. And he is putting it out with your beer.”', 6, '“Craft beer. He has taste, for a man on fire.”']],
        fact: 'Capsaicin sets off the same sensor in the mouth that warns of real heat, from about 43 degrees. The brain reports a fire, but nothing has got any warmer.' },
      { ask: '“Malvasia from Lipari, Malvasia from Sitges, Malvasia from Istria. One big family, says a man from Rijeka. He wants both tables for the reunion. Is it true?”', a: [
        ['“True. One grape, and the soil made them different.”', -4, '“The soil gets the blame for everything. Nobody ever asks the soil.”'], ['“Two of them are the same grape. The one from Istria is another.”', 14, '“So somebody has to tell Istria. Before the cake.”'], ['“True. They never write to each other.”', 6, '“Then it really is a family.”']],
        fact: 'DNA shows that Malvasia from Lipari, Sitges and Dubrovnik is one and the same grape. Malvazija istarska is another. The name belongs to a large, mixed crowd of grapes, not to one family.' },
      { ask: '“Teran. Table one is from Slovenia, table two is from Croatian Istria, and there is one name between them. So I whisper. What did the EU decide?”', a: [
        ['“That they have to share a table.”', 8, '“They already share the ham. It began there.”'], ['“That it belongs to whoever had it first.”', -4, '“Never say ‘first’ in here. Look, both tables have stopped chewing.”'], ['“Both may print it. On the Croatian label it has to be the smaller word.”', 14, 'He puts on his reading glasses and goes through a label. “True,” he says. “Small, but true.”']],
        fact: 'In Slovenia Teran is a protected wine name. Since 2017 a wine from Hrvatska Istra, Croatian Istria, may name the grape Teran as well, in smaller letters than the origin. The EU\'s General Court upheld that in 2020.' }],
    yes: '“Sold. And the beauty of it is that I hardly have to make anything up.”', no: '“A fine story. Now tell it again, with a smaller number at the end.”', bye: '“Then we part here. I shall tell them that the wind took you. You will be missed.”', cheap: '“So little? They will think I made you up.”',
  },
  solange: {
    land: 'fr', name: 'Solange Wurtz', place: 'CAVAVIN', kind: 'Wine shop', town: 'Colmar', k: 1.04, cap: 225, qty: [72, 150], sharp: 2, patience: 4, need: 6,
    look: { skin: '#f0c7ad', hair: '#a8a19c', style: 'bob', top: '#d0672f', glasses: true }, appeal: { nature: 0.6, romance: 1.0, precise: 1.1, humour: 1.2 },
    wants: [
      { w: 14, t: 'clean', see: w => (w.faults.mouse || w.faults.va || w.faults.stink ? -1 : at(w.parts.clean, 70, 92)), learn: 'The bottle goes home in a bag, without her. It has to behave when she is not there.' },
      { w: 10, t: 'natural', see: w => (w.natural ? (w.funk < 26 ? 1 : 0.2) : 0), learn: 'A small adventure, please. Wild yeast, yes. The whole farmyard, no.' },
      { w: 7, t: 'fruit', see: w => has({ tags: w.tags.slice(0, 1) }, 'orchard', 'stone', 'redberry', 'darkberry', 'tropical'), learn: 'She has time for one word over the counter. The first thing you smell had better be a fruit.' },
      { w: 5, t: 'volume', see: w => at(w.bottles, 40, 180), learn: 'A gap on the shelf looks like a missing tooth. She likes to hear that there is more.' }],
    hello: ['She looks at your shoes before she looks at you. “Wait. Say nothing. Riesling.” You have said nothing. “You see?”', '“I heard the shoes and knew that it was you. Put the bottles on the floor. It is printed like old crates, so they will feel at home.”', '“My neighbour asked for you. He has bought the same bottle since 1994, and he calls you ‘the other one’. That is love.”'],
    scenes: [
      { ask: '“I guess people’s favourite wine from their shoes. How much can a stranger really read from a pair of shoes? Think. I am looking at yours.”', a: [
        ['“Age and income, quite well. Whether I am good company, no.”', 13, '“Then I have your age, your income and a Riesling. That will do.”'], ['“Where I parked.”', 8, '“In the mud. On the left.”'], ['“Everything. Shoes never lie.”', -4, '“These are my sister’s.”']],
        fact: 'In an American study from 2012, students looked at photos of strangers’ shoes. They judged age, sex and income rather well. How outgoing or how orderly the owners were, they got wrong. Nobody asked about wine.' },
      { ask: '“This label says grand cru, with a name under it. A customer asks me which château that is. What do I answer?”', a: [
        ['“None. It is a slope. There are fifty-one of them.”', 14, '“Thank you. He has driven round Colmar twice, looking for the gate.”'], ['“The one in the drawing. It is very small.”', 7, '“Two centimetres, with a tower. I would move in tomorrow.”'], ['“It means the best wine in the cellar. Every grower has one.”', -4, '“Every grower would like one. But first you have to be a hill.”']],
        fact: 'In Saint-Émilion it is the châteaux that are classed. In Alsace it is the ground: 51 named slopes are grand cru, and the name of the slope has to be on the label.' },
      { ask: '“The tall Alsace bottle. It falls over, it sticks out of every bag, and I love it. A friend in Burgundy wants to use it for his white. May he?”', a: [
        ['“No. There is a list, and Burgundy is not on it.”', 14, '“Not on the list. I am going to ring him, and I am going to say it slowly.”'], ['“If he has a tall enough cupboard.”', 6, '“He has a tower. It will not help him.”'], ['“Of course. A grower chooses his own bottle.”', -4, '“In France? Here a bottle has papers.”']],
        fact: 'A French wine in a flûte must be on a list: Alsace, Cassis, Jurançon, Château-Grillet, the rosés of Tavel and Provence, and a few more. It only covers grapes picked in France, so a German Riesling may be just as tall.' }],
    yes: '“Yes. I am turning on the fairy lights. They are on already? Then I am turning them on again.”', no: '“For that price I would have to put a pair of shoes in the bag as well.”', bye: '“No? Then go, but go slowly. I have not finished with your shoes.”', cheap: '“That is what my neighbour paid in 1994. Sign here, and we tell nobody.”',
  },
  anselme: {
    land: 'fr', name: 'Anselme Tournebise', place: 'L’Eurasienne', kind: 'Pizza, noodles and grower champagne', town: 'Épernay', k: 1.2, cap: 310, qty: [18, 42], sharp: 3, patience: 5, need: 10,
    look: { skin: '#efc3a8', hair: '#d9d6d2', style: 'short', top: '#3b5566', extra: 'cap' }, appeal: { nature: 0.8, romance: 1.1, precise: 1.5, humour: 1.0 },
    wants: [
      { w: 15, t: 'type', see: w => ({ sparkling: 1, petnat: 0.8, white: 0.3, rose: 0.3 }[w.type] || 0), learn: 'Bubbles above all. If they are cloudy, his hands start to move by themselves.' },
      { w: 11, t: 'earth', see: w => (w.tags.some(t => ['chalk', 'wetstone', 'bread', 'biscuit'].includes(t)) ? 1 : 0.3 * has(w, 'earth')), learn: 'Chalk, bread, a damp stone wall. It should smell like going to work.' },
      { w: 9, t: 'light', see: w => at(7.4 - w.clocks[1], 0, 2.4), learn: 'Pizza with anchovies at one end of the table, caramel pork at the other. A light wine can walk back and forth between them.' }],
    hello: ['He says good evening and turns your bottle an eighth. He does not notice. “I turned champagne for forty years. Now I choose the wine for eight retired cellar hands. The bottles were easier.”', '“The champagnes here are a playlist, and the other wines are ‘the other frequency’. So I told the club that you would be on the radio.”', '“Eight members, eight chairs, and today we have squeezed in a ninth. Sit down. If you feel yourself turning, it is only me.”'],
    scenes: [
      { ask: '“Champagne, head down in a rack, and a small twist for every bottle, to coax the yeast into the neck. Both hands at once. How many did a good man turn in a day?”', a: [
        ['“Two thousand. It has to be done slowly.”', -4, '“Two thousand was before my coffee.”'], ['“Fifty thousand.”', 14, '“Fifty thousand. Then I came home, and my wife handed me the jam to open.”'], ['“All of them.”', 8, '“That was also the instruction.”']],
        fact: 'The champagne houses say 50,000 to 60,000 bottles a day for a practised hand, and even more in the old days. Over an eight-hour day that is about two a second.' },
      { ask: '“Two small letters at the foot of a champagne label. For forty years I was NM. Now I drink almost nothing but RM. What has happened to me?”', a: [
        ['“You have gone over to the growers.”', 14, '“At sixty, with a full pension. It was a very quiet rebellion.”'], ['“You came into money. RM is the finer grade.”', -4, '“It is not a grade. And you have seen my jacket.”'], ['“Retired, Monsieur.”', 8, '“The club will want that on a badge. Eight of them.”']],
        fact: 'RM is a grower who makes champagne only from his own grapes. NM may buy grapes from others, and all the big houses are NM. MA is a brand that belongs to somebody else, a supermarket for instance.' },
      { ask: '“Track four on the playlist.” He holds up a glass of his own. “Look at the bubbles. One behind the other, in a line. In fizzy water they run off in all directions. Why?”', a: [
        ['“They have been to a good school.”', 7, '“Here in Épernay, down in the cellar. Three years, and not one day off.”'], ['“Something in the wine coats them, and it keeps them steady.”', 14, '“So they are dressed for it. I always said that one should be.”'], ['“They are smaller. Small bubbles go straight up.”', -4, '“The other way round. The big ones manage by themselves. The small ones need help.”']],
        fact: 'In 2023 researchers showed that molecules from the wine coat the bubbles, a little like soap. Then each one can rise calmly in the wake of the one before. In fizzy water nothing coats them, and they swerve.' }],
    yes: '“Agreed, seven votes to one. Marcel always votes against. He says that somebody has to.”', no: '“At that price I would expect somebody to have turned it by hand.”', bye: '“No, then. But eat something. We cut the pizza in eight, and I have turned it so that the best piece points at you.”', cheap: '“Yes. I have never been so quick, and I used to do two a second.”',
  },
};
