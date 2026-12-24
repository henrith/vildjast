// What happens abroad. Same rules as at home: every effect is written on the button.
import { R, clamp, fame, stream } from './rules.js';
import { note, bearing, cropAge, earn, stageOf } from './sim.js';
const warm = (s, id, n) => { const x = (s.buyers[id] ??= { hearts: 0, met: false, visits: 0, known: [], left: null, bought: 0, scene: 0 }); x.hearts = clamp(x.hearts + n, 0, 5); };
const shoots = (s, loss) => { for (const b of s.blocks) if (b.grape) { b.frost = 1 - (1 - b.frost) * (1 - loss); b.canopy *= 1 - loss; } };
const bunches = (s, loss) => { for (const b of s.blocks) if (bearing(b) && !b.picked) b.birds = 1 - (1 - b.birds) * (1 - loss); };
const hand = (s, n = 1) => { s.hands = Math.min(R.chapter.cap, s.hands + n); };
const ripe = s => s.blocks.some(b => bearing(b) && !b.picked && b.oe > 55);

export const HAPPENINGS_EU = {
  // ---------- South Moravia ----------
  hotar: {
    land: 'cz', title: 'Three bunches', weeks: [20, 24], when: ripe,
    text: 'A very pregnant woman stands at the end of row four and shouts for the hotař, the vineyard guard. Three times, loudly. There is no hotař. There is only you.',
    fact: 'In the old vineyard law a sick or pregnant person could call the guard three times and was given three bunches. If nobody came, you could pick three yourself, eat them on the spot, bury the skins and leave a coin on a post.',
    choices: () => [
      { id: 'cut', label: 'Cut three bunches, as the law says', tip: 'Nothing you will notice in the tank. +3 reputation.' },
      { id: 'hire', label: 'Go and find a real hotař', cost: 1400, tip: '1 400 kr. He guards the rows all autumn: 60 % less lost to birds.' },
      { id: 'no', label: 'Explain modern property law', tip: 'Costs nothing. −3 reputation.' },
    ],
    run: (s, c) => {
      if (c === 'cut') { fame(s, 3); note(s, 'hotar', 'Three bunches, given away by the old law.', 'Three bunches from this vineyard went to a woman who called for the guard three times. It is the law. It is from the Middle Ages, but it is the law.', { romance: 3, humour: 2 }); return 'She eats them on the spot, buries the skins with her heel, and tells the whole village about your manners. +3 reputation.'; }
      if (c === 'hire') { s.radio = s.year; s.radioUntil = 30; return 'He is 71, owns a horn and a rattle, and has opinions about starlings. The woman gets her three bunches from him, and a chair.'; }
      fame(s, -3); return 'She listens to all of it. Then so does her mother-in-law. −3 reputation.';
    },
  },
  burcak: {
    land: 'cz', title: 'It is only grape juice', weeks: [21, 23], when: ripe,
    text: 'The whole lane smells of yeast. Every cellar has a jug of burčák on the step, cloudy, sweet and still boiling. A man with a van wants to buy grapes for his. A neighbour hands you a full bottle for the road.',
    fact: 'Burčák is must caught halfway to wine, roughly 1 to 7 per cent alcohol. Czech law allows it only from 1 August to 30 November and only from Czech grapes.',
    choices: () => [
      { id: 'sell', label: 'Sell the man some grapes', tip: '+3 200 kr now, for 7 % of the crop.' },
      { id: 'drink', label: 'Drink it here, in the storm', tip: '+2 hands. Everybody comes to help the day after. Slowly.' },
      { id: 'cap', label: 'Take the bottle home, screw the cap on tight', tip: 'What could happen.' },
    ],
    run: (s, c) => {
      if (c === 'sell') { bunches(s, 0.07); earn(s, 3200, 'Grapes for burčák'); return 'He pays in cash, loads the crates and drives off with the windows open. Behind him it already smells of September.'; }
      if (c === 'drink') { hand(s, 2); note(s, 'burcak', 'Burčák on the cellar steps.', 'We tasted the must while it was still boiling, sitting on the cellar steps. That is where I decided when to pick.', { romance: 3, humour: 1 }); return 'Sweet, sharp, dangerous. You make eleven friends. Next morning nine of them stand in your rows with secateurs and headaches.'; }
      s.hands = Math.max(0, s.hands - 1); return 'At a quarter past three it finds out that it is in a closed bottle. You spend a day washing the ceiling. −1 hand.';
    },
  },
  hora: {
    land: 'cz', title: 'They close the hill', weeks: [22, 22], when: () => true,
    text: 'At sunset the village carries a peeled tree trunk up the hill, topped with flowers, grapes, one bottle of red and one of white. From tonight nobody may enter the vineyards alone. They are missing something to put on top.',
    fact: 'Zarážení hory in Nechory asks for nine kinds of flowers, twelve pegs for the months, and four gunshots, one for each point of the compass. Last year\'s bouquet is burned.',
    choices: s => [
      { id: 'flowers', label: 'Bring flowers from between your rows', hands: 1, tip: `1 hand. +4 reputation${s.cover === 'meadow' ? ', and 2 more because you have a meadow' : ''}.` },
      { id: 'bottle', label: 'Offer the bottle of red', cost: 400, tip: '400 kr. +3 reputation, and Bohuslav remembers it.' },
      { id: 'sleep', label: 'Close the window. Gunshots, honestly', tip: 'You sleep badly.' },
    ],
    run: (s, c) => {
      if (c === 'flowers') { fame(s, s.cover === 'meadow' ? 6 : 4); note(s, 'hora', 'The hill was closed with nine flowers from these rows.', 'The bouquet that closed the hill that year was picked between these vines. Nine kinds. They counted.', { romance: 4, nature: 2 }); return 'They count the kinds out loud, all the way to nine, and then the whole hill sings. You do not know the words. It turns out nobody does.'; }
      if (c === 'bottle') { fame(s, 3); warm(s, 'bohus', 0.8); return 'It is tied to the top, where nobody can reach it. The trumpets play directly at you for a long time. +3 reputation.'; }
      return 'Four shots, one for each point of the compass. You are, by accident, south.';
    },
  },
  starlings: {
    land: 'cz', title: 'The sky lands', weeks: [19, 23], every: 0.7, when: s => !s.kit.nets && s.radio !== s.year && ripe(s),
    text: 'A cloud folds itself twice over the reservoir, thinks, and lands in your ripest row. Forty thousand starlings, all talking.',
    fact: 'Growers here use gas cannons, falconers and people who walk and shout. The birds learn all of it. There is no insurance against starlings.',
    choices: () => [
      { id: 'falcon', label: 'Call the falconer', cost: 2200, tip: '2 200 kr. 60 % less lost to birds for five weeks.' },
      { id: 'run', label: 'Run around with a pot lid', hands: 1, tip: '1 hand. 60 % less for two weeks. Then they applaud.' },
      { id: 'pay', label: 'Pick a little earlier this year', tip: 'About 3 % of the crop a week, and rising.' },
    ],
    run: (s, c) => {
      if (c === 'pay') return 'You sit on a wall and watch them turn. It is, unfortunately, one of the most beautiful things you have ever paid for.';
      s.radio = s.year; s.radioUntil = s.week + (c === 'falcon' ? 6 : 3);
      if (c === 'falcon') { note(s, 'falcon', 'A falconer walked the rows.', 'We had a falcon in the vineyard that autumn. She was called Bětka and did not like me.', { romance: 2, nature: 2, humour: 1 }); return 'One falcon. She does one lap. Forty thousand starlings remember an appointment elsewhere.'; }
      return 'You run, you shout, you drum. The birds leave. A tour bus has stopped to film.';
    },
  },
  // ---------- Goriška Brda ----------
  broom: {
    land: 'si', title: 'The day of the brooms', weeks: [18, 19], when: () => true,
    text: 'Zoran\'s grandmother\'s broom hangs over his cellar door. Every August he takes it down and tells the story. In 1950 the border opened for one Sunday. Thousands walked over to buy the one thing they could not get at home.',
    fact: 'On 13 August 1950 crowds crossed to Gorizia and marched home with brooms. Some paid with potatoes and onions.',
    choices: () => [
      { id: 'sweep', label: 'Ask to sweep the cellar with it', hands: 1, tip: '1 hand. A clean cellar: your tanks start with less vinegar this autumn.' },
      { id: 'listen', label: 'Just listen', tip: 'A story you can tell, true from end to end.' },
      { id: 'potato', label: 'Offer him a potato for it', tip: 'He might laugh. It has happened.' },
    ],
    run: (s, c) => {
      note(s, 'broom', 'The day of the brooms, told under the broom itself.', 'In 1950 the border here opened for a day and everyone went over to buy brooms. The cellar where I learned this still has one. It still sweeps.', { romance: 4, precise: 1 });
      if (c === 'sweep') { s.swept = s.year; return 'He thinks about it for a long time. Then he hands it over, bristles first, like a sword.'; }
      if (c === 'potato') { fame(s, 2); return 'Silence. Then a sound like gravel in a bucket. Zoran is laughing. By evening the whole of Brda has heard. +2 reputation.'; }
      return 'He tells it in eleven sentences. You count them, because it is more than he has said all month.';
    },
  },
  osmica: {
    land: 'si', title: 'Follow the ivy', weeks: [20, 22], when: () => true,
    text: 'Nives is on a ladder, hanging ivy over the neighbour’s gate. For ten days the farm next door is a tavern. There are 140 people in the yard and one tap. She sees you before you can hide.',
    fact: 'An osmica may sell only what the farm makes itself. The right goes back to a decree of 1784 that allowed eight tax-free days, and eight is osem.',
    choices: () => [
      { id: 'pour', label: 'Tie on an apron', hands: 1, tip: '1 hand. Nives likes you one heart more, and +2 reputation.' },
      { id: 'eggs', label: 'Send four trays of eggs', cost: 500, tip: '500 kr. Nives likes you half a heart more.' },
      { id: 'sit', label: 'Sit down and order', tip: 'You are a guest. There are beans, ham, and an accordion.' },
    ],
    run: (s, c) => {
      if (c === 'pour') { warm(s, 'nives', 1); fame(s, 2); note(s, 'osmica', 'Ten days under the ivy.', 'The grapes had to wait a day because I was pouring teran at an osmica. Nobody there thought that was a strange excuse.', { romance: 3, humour: 2 }); return 'You learn to carry nine glasses. You learn to drop nine glasses. By midnight you are allowed to pour without asking. +2 reputation.'; }
      if (c === 'eggs') { warm(s, 'nives', 0.5); return 'A child comes back with the empty trays, a jar of beans and an order to turn up next time.'; }
      return 'Beans with oil and onion, bread, a jug. A man you have never met tells you the whole of 1974.';
    },
  },
  burja: {
    land: 'si', title: 'The burja', weeks: [2, 8], when: s => s.blocks.some(b => b.grape && stageOf(b) >= 1),
    text: 'It starts as a whistle in the keyhole. An hour later the north-east wind is trying to take your roof to Italy. The young shoots lie flat.',
    fact: 'The burja is a cold north-east wind that can pass 200 km/h in the worst corridor, near Ajdovščina. People there weigh their roofs down with stones.',
    choices: () => [
      { id: 'tie', label: 'Tie in every shoot, now', hands: 2, tip: '2 hands. You lose 2 % of the shoots.' },
      { id: 'roof', label: 'Save the roof, leave the vines', hands: 1, tip: '1 hand. You lose 8 % of the shoots.' },
      { id: 'bed', label: 'Pull the blanket over your head', tip: 'You lose 14 % of the shoots. And a chair.' },
    ],
    run: (s, c) => {
      shoots(s, { tie: 0.02, roof: 0.08, bed: 0.14 }[c]); for (const b of s.blocks) if (b.grape) b.dm = Math.max(0, (b.dm || 0) * 0.5);
      note(s, 'burja', 'The burja came through in spring.', 'A wind came down from the Alps in spring and dried every leaf in an hour. That is why there was so little mildew. It is also why I have no garden chair.', { nature: 2, humour: 2 });
      return { tie: 'Ropes, knots, language. When it stops, everything still points upwards.', roof: 'You carry stones up a ladder in a storm, which nobody has ever regretted. A few shoots snap.', bed: 'In the morning a garden chair is missing. It is found in a cherry tree, sitting upright.' }[c] + ' It dried out half the mildew as well.';
    },
  },
  cherries: {
    land: 'si', title: 'Cherries', weeks: [8, 10], when: () => true,
    text: 'The cherry trees between the terraces are so red that they look angry. Every ladder in Brda is out. They are ripe today, not tomorrow.',
    fact: 'Goriška Brda is as proud of its cherries as of its wine. Dobrovo has held a cherry festival in early June for more than sixty years.',
    choices: () => [
      { id: 'pick', label: 'Pick for the market', hands: 1, tip: '1 hand. +3 400 kr.' },
      { id: 'help', label: 'Help the neighbours first', hands: 1, tip: '1 hand. +4 reputation. They help you back at harvest: one free picking more.' },
      { id: 'eat', label: 'Lie under a tree with your mouth open', tip: 'Science has no name for this. +1 hand next chapter.' },
    ],
    run: (s, c) => {
      if (c === 'pick') { earn(s, 3400, 'Cherries from the terraces'); return 'Twelve crates, stained hands, and a lorry to Ljubljana at five in the afternoon.'; }
      if (c === 'help') { fame(s, 4); s.friendsPick = (s.friendsPick || 0) + 1; return 'Four families, one tree after the other. Somebody\'s uncle promises his back for your harvest. +4 reputation.'; }
      hand(s); return 'One falls in by itself around four o\'clock. You feel oddly rested.';
    },
  },
  // ---------- Langhe ----------
  tartufo: {
    land: 'it', title: 'Three in the morning', weeks: [26, 28], when: () => true,
    text: 'Headlights off, a small old Panda rolls down between your rows. A man gets out with a torch in his mouth and a curly dog in front of him. He sees you. He puts one finger to his lips.',
    fact: 'White truffle season runs from 1 October to 31 January. Hunters must pass an exam and pay a yearly tax, and nobody has ever told anybody where they go.',
    choices: () => [
      { id: 'quiet', label: 'Say nothing, to anyone', tip: 'He tells one person how decent you are: Carlo. One heart.' },
      { id: 'follow', label: 'Follow at a distance', hands: 1, tip: '1 hand. You may find what the dog misses. +4 200 kr, or a very wet sock.' },
      { id: 'light', label: 'Turn on the big lamp', tip: 'They are your rows. −3 reputation.' },
    ],
    run: (s, c) => {
      if (c === 'quiet') { warm(s, 'carlo', 1); note(s, 'tartufo', 'A truffle hunter crossed the rows at three in the morning.', 'A truffle hunter came through here one night. I promised not to say which row.', { romance: 4, humour: 2 }); return 'Two weeks later a paper bag hangs on your door. It smells of garlic, honey and gas. There is no note.'; }
      if (c === 'follow') { if (stream(s.seed, 'tartufo', s.year)() < 0.62) { earn(s, 4200, 'One white truffle, no questions asked'); return 'The dog misses one. You do not. Forty-one grams, sold in a doorway in Alba to a man who smelled it with his eyes shut.'; } return 'The dog knows exactly where you are. It leads all three of you into a ditch, and looks pleased.'; }
      fame(s, -3); return 'By breakfast nobody in the village wants to sell you bread. −3 reputation.';
    },
  },
  palio: {
    land: 'it', title: 'Your donkey has been drawn', weeks: [26, 27], when: () => true,
    text: 'The donkey race in Alba. The animals are drawn by lot, and you have number seven. Number seven is standing in the middle of the piazza, thinking. Nine thousand people are shouting advice.',
    fact: 'Alba races donkeys to tease Asti, which rode a horse race round Alba\'s walls in 1275. One recent winner was called “Non ce la facciamo”, we are not going to make it.',
    choices: () => [
      { id: 'carrot', label: 'Walk ahead with a carrot', tip: 'Third place at best. +3 reputation.' },
      { id: 'nap', label: 'Sit down next to him', tip: 'You will not win. You may become famous. +2 reputation and a very good story.' },
      { id: 'bet', label: 'Bet on number four', cost: 600, tip: '600 kr. One chance in three to win 2 700.' },
    ],
    run: (s, c) => {
      if (c === 'carrot') { fame(s, 3); return 'He follows. So do two other donkeys, a goat and a small child. You come in fifth of three. +3 reputation.'; }
      if (c === 'nap') { fame(s, 2); note(s, 'palio', 'Last place in the donkey race, sitting down.', 'I came last in the donkey race in Alba. The donkey sat down, so I sat down. We were on the front page.', { humour: 4, romance: 1 }); return 'After a minute he puts his head on your shoulder. The whole piazza goes “ohhh”. The photograph is still in the bakery.'; }
      if (stream(s.seed, 'palio', s.year)() < 0.34) { earn(s, 2700, 'Number four, by a nose'); return 'Number four wins, backwards. The rules have nothing to say about direction.'; } return 'Number four eats a flag. It was the winning flag, for what that is worth.';
    },
  },
  pallone: {
    land: 'it', title: 'Out!', weeks: [14, 22], when: () => true,
    text: 'The village plays pallapugno against the church wall, fists wrapped in bandage. A serve sails eighty metres over the houses and lands in your Nebbiolo. Eleven men lean over the wall and look at you.',
    fact: 'Pallapugno is scored a little like tennis and played with a bandaged fist. A good serve flies up to 80 metres.',
    choices: () => [
      { id: 'throw', label: 'Throw it back', tip: 'They cheer. +1 reputation.' },
      { id: 'hit', label: 'Hit it back', hands: 1, tip: '1 hand, literally. +4 reputation.' },
      { id: 'keep', label: 'Keep it until they mend the wire', tip: 'They come with pliers: +1 hand. −1 reputation.' },
    ],
    run: (s, c) => {
      if (c === 'throw') { fame(s, 1); return 'It lands on the bell tower. The bell strikes one. It is twenty to six.'; }
      if (c === 'hit') { fame(s, 4); return 'You wrap your fist in a tea towel and hit it as hard as you have ever hit anything. Point. Nobody knows for whom. You wear a bag of ice to dinner. +4 reputation.'; }
      hand(s); fame(s, -1); return 'Eleven men, eleven pliers, one afternoon. The wire has never been straighter. They count the ball on the way out.';
    },
  },
  eggs: {
    land: 'it', title: 'Singing for eggs', weeks: [0, 2], when: () => true,
    text: 'Midnight. An accordion, right under the window. Twelve people with lanterns, and one of them dressed as a friar, are singing at your house. They want eggs.',
    fact: 'Cantè j\'euv, singing the eggs, belongs to the nights of Lent. Those who give are blessed in verse, those who refuse are cursed in better verse, and the eggs become an omelette on Easter Monday.',
    choices: () => [
      { id: 'open', label: 'Open, with eggs and a bottle', cost: 300, tip: '300 kr. You are blessed: +3 reputation, and a dry spring if you believe the friar.' },
      { id: 'join', label: 'Grab a lantern and go along', hands: 1, tip: '1 hand. Nineteen farms before dawn. +5 reputation.' },
      { id: 'hide', label: 'Lie completely still', tip: 'They have a verse for that too. −2 reputation.' },
    ],
    run: (s, c) => {
      if (c === 'open') { fame(s, 3); return 'The friar blesses your vines, your roof, your cat and, after a second glass, your grammar. +3 reputation.'; }
      if (c === 'join') { fame(s, 5); note(s, 'eggs', 'Nineteen farms, one accordion, 212 eggs.', 'That spring I went singing for eggs through the hills. I know every farmer up there now, and what they sleep in.', { romance: 3, humour: 3 }); return 'Nineteen farms, 212 eggs, one voice left between the twelve of you. +5 reputation.'; }
      fame(s, -2); return 'The verse is about a stranger so poor that even his hens have moved. It rhymes perfectly. −2 reputation.';
    },
  },
  // ---------- Penedès ----------
  pinya: {
    land: 'es', title: 'They need shoulders', weeks: [20, 21], when: () => true,
    text: 'The square in Vilafranca, the thirtieth of August. Mercè stands at the bottom of what is about to be a tower of people. She looks round, finds you, and points at a gap in the crowd. It is exactly your size.',
    fact: 'Anybody may join the pinya, the packed base that carries and cushions a human tower. The one who climbs to the top raises an open hand, and only then does the tower count.',
    choices: () => [
      { id: 'in', label: 'Step into the pinya', hands: 1, tip: '1 hand. +5 reputation, and one more hand in every chapter for the rest of the year: they help each other.' },
      { id: 'gralla', label: 'Take the shawm somebody holds out', tip: 'You cannot play the gralla. Nobody can, at first. +1 reputation.' },
      { id: 'watch', label: 'Watch with a hand over your eyes', tip: 'You look through the fingers.' },
    ],
    run: (s, c) => {
      if (c === 'in') { fame(s, 5); s.helpers = 4; note(s, 'pinya', 'In the pinya on Sant Fèlix day.', 'When we picked this I still had a stranger\'s footprint on my shoulder. We were eight levels. It stood.', { romance: 4, humour: 1 }); return 'Your face is in somebody\'s neck, somebody\'s hands are on your back, and above you forty people climb. Then the square roars, and you understand that it is standing on you. +5 reputation.'; }
      if (c === 'gralla') { fame(s, 1); return 'You produce the sound of a goose with bad news. The tower goes up anyway. +1 reputation.'; }
      return 'Up, up, a small hand in the air, and down again, quietly, level by level. That is the difficult part, says a man next to you, and wipes his eyes.';
    },
  },
  louse: {
    land: 'es', title: 'The louse breathes fire', weeks: [22, 22], when: () => true,
    text: 'Drums. Down the main street of Sant Sadurní comes a yellow insect the size of a bus, spitting sparks. Behind it dance the vines. They are losing. They need somebody tall.',
    fact: 'Phylloxera, a root louse, reached the Penedès in the 1880s and killed the vines. The answer was to graft them onto American roots, which is how nearly all the vines of Europe stand today. The town has celebrated since 1982.',
    choices: () => [
      { id: 'vine', label: 'Dance as a vine', hands: 1, tip: '1 hand. +4 reputation. You die beautifully and come back.' },
      { id: 'sage', label: 'Join the seven sages', tip: 'You carry a book. +2 reputation.' },
      { id: 'louse', label: 'Get inside the louse', tip: 'It is hot in there. A story for life.' },
    ],
    run: (s, c) => {
      if (c === 'vine') { fame(s, 4); return 'You wither for eleven minutes, on cobbles, to applause. Then somebody grafts you. +4 reputation.'; }
      if (c === 'sage') { fame(s, 2); return 'Seven people in robes point at a root. It is the most sensible part of the evening. +2 reputation.'; }
      note(s, 'louse', 'Inside the fire-breathing louse of Sant Sadurní.', 'I have been the left hind leg of the insect that killed every vine in this valley. They throw it a party. I cannot recommend it enough.', { humour: 4, precise: 1 }); return 'You are the left hind leg. You see nothing, you hear drums, and once you smell your own hair.';
    },
  },
  senglar: {
    land: 'es', title: 'Eleven boar and their opinions', weeks: [18, 23], when: s => !s.kit.fence && ripe(s),
    text: 'Moonlight. A family of wild boar walks along your rows as if it were a buffet. They do not pull off the grapes. They pull down the vine and lie next to it.',
    fact: 'One grower on the coast expected 28 000 kilos and picked 3 000 after the boar had been. A fence costs a fortune, and picking earlier is the cheap way out.',
    choices: () => [
      { id: 'fence', label: 'Electric fence', cost: 5200, tip: '5 200 kr. That is that.' },
      { id: 'camp', label: 'Sleep among the vines', hands: 2, tip: '2 hands. They take 4 % and are rude about it.' },
      { id: 'share', label: 'Pull down the blind', tip: 'You lose 16 % of the crop.' },
    ],
    run: (s, c) => {
      if (c === 'fence') { s.kit.fence = 1; return 'There is one short, very offended squeal. Then silence, and a small stampede.'; }
      bunches(s, c === 'camp' ? 0.04 : 0.16); if (c === 'camp') note(s, 'boar', 'A week in a sleeping bag between the rows.', 'I slept in the vineyard for a week to keep the boar out. On the fifth night one of them lay down next to me. We both pretended.', { humour: 3, nature: 2, romance: 1 });
      return c === 'camp' ? 'A torch, a pot, a sleeping bag. On the fifth night something large and warm lies down next to you, sighs, and leaves before dawn.' : 'In the morning row three looks as if it had been to a wedding.';
    },
  },
  porro: {
    land: 'es', title: 'The white shirt', weeks: [14, 19], when: () => true,
    text: 'Long lunch under a stone pine. The porró comes round: a glass jug with a thin spout. Everybody drinks from it, nobody touches it with their lips. You are wearing a white shirt. The table goes quiet.',
    fact: 'You begin close to the mouth, stretch out your arm until the wine draws a long arc, and come back before you stop.',
    choices: () => [
      { id: 'timid', label: 'Five careful centimetres', tip: 'Safe. +1 reputation.' },
      { id: 'arc', label: 'Close, away, close', tip: 'The proper way. Two chances in three: +4 reputation. Otherwise, a shirt.' },
      { id: 'eyes', label: 'Full arm, eyes shut', tip: 'Nobody has asked you to do this.' },
    ],
    run: (s, c) => {
      const r = stream(s.seed, 'porro', s.year)();
      if (c === 'timid') { fame(s, 1); return 'Not a drop spilled. A grandmother pats your cheek, as one does with babies. +1 reputation.'; }
      if (c === 'arc' && r < 0.67) { fame(s, 4); note(s, 'porro', 'A perfect arc from a porró.', 'I once drank from a porró at full arm\'s length in a white shirt. It is in the shirt\'s will that I mention it.', { humour: 3, romance: 1 }); return 'A long red thread in the sun. You even remember to come back. The table bangs its forks. +4 reputation.'; }
      fame(s, 1); return c === 'eyes' ? 'Ear, collar, neighbour, dog. The dog is delighted. +1 reputation, out of pity.' : 'It goes well until you laugh. The shirt is now a map of the Penedès. +1 reputation.';
    },
  },
  // ---------- Alsace ----------
  stork: {
    land: 'fr', title: 'Somebody is building on your roof', weeks: [0, 3], when: () => true,
    text: 'A stork lands on the chimney with a branch in its beak, puts it down, looks at it, and moves it two centimetres to the left. Then it goes to fetch another four hundred kilos.',
    fact: 'A stork\'s nest weighs around 400 kilos and the record is over a tonne. Alsace had nine nests left in 1974. Now there are more than a thousand pairs.',
    choices: () => [
      { id: 'platform', label: 'Build a platform next to it', cost: 1500, tip: '1 500 kr. The storks stay, you keep your chimney. +5 reputation.' },
      { id: 'let', label: 'Let them have the chimney', tip: 'No fire this winter. +2 reputation and a lot of clattering.' },
      { id: 'mayor', label: 'Ring the mayor', tip: 'The mayor arrives with a camera. Nothing else happens.' },
    ],
    run: (s, c) => {
      if (c === 'mayor') return 'The mayor takes eleven pictures, shakes the ladder\'s hand and drives off. The nest is finished by Thursday.';
      s.stork = s.year; fame(s, c === 'platform' ? 5 : 2); note(s, 'stork', 'Storks on the roof.', 'There is a pair of storks on the roof. They clatter every time I open the cellar door. I have decided it is applause.', { nature: 3, romance: 2, humour: 1 });
      return c === 'platform' ? 'An old cartwheel on a pole. They inspect it, discuss it by clattering, and move in. +5 reputation.' : 'You cook on a camping stove until June. At six every morning, applause from the roof. +2 reputation.';
    },
  },
  fiddlers: {
    land: 'fr', title: 'Wine from the fountain', weeks: [22, 22], when: () => true,
    text: 'Pfifferdaj in Ribeauvillé. Minstrels, falconers, a bear made of straw, and at some point the town fountain stops giving water and starts giving wine. You are standing right in front of it with an empty jug.',
    fact: 'Once a lord of Ribeaupierre gave a coin to a minstrel whose instrument had broken. The minstrels of the region chose his family as their protectors, and the feast is held on the first Sunday of September.',
    choices: () => [
      { id: 'jug', label: 'Fill the jug for your pickers', tip: '+1 hand. Loyalty has a taste.' },
      { id: 'play', label: 'Borrow a drum', hands: 1, tip: '1 hand. +4 reputation, two of them for courage.' },
      { id: 'pour', label: 'Pour for the people behind you', tip: '+2 reputation. Théo is one of them.' },
    ],
    run: (s, c) => {
      if (c === 'jug') { hand(s); return 'You carry it home through the rows without spilling. Well. Without spilling much.'; }
      if (c === 'play') { fame(s, 4); note(s, 'fiddlers', 'Drumming at the minstrels\' feast.', 'The day we should have been testing sugar I was playing the drum in a parade, dressed as a baker. The grapes used the time well.', { humour: 3, romance: 2 }); return 'Three streets, two wrong turns, one rhythm. A falcon rides on your hat for a while. +4 reputation.'; }
      warm(s, 'theo', 0.6); fame(s, 2); return 'You fill 63 glasses. The last one is held out by Théo, who has been round twice. +2 reputation.';
    },
  },
  inspector: {
    land: 'fr', title: 'A raincoat in the fog', weeks: [26, 28], when: s => s.blocks.some(b => bearing(b) && !b.picked),
    text: 'October fog, down to the knees. A person in a raincoat stands in your last row, holding a small brass tube up to the light. The late-harvest inspector. They come without calling. That is the point.',
    fact: 'Vendanges Tardives and Sélection de Grains Nobles are picked by hand, no sugar may be added, and the authorities must be able to check. The rules from 1984 are nicknamed Hugel\'s law.',
    choices: s => [
      { id: 'show', label: 'Show them your ripest row', tip: `If anything here is at 105 °Oe or more: +7 reputation. Your best is at ${Math.round(Math.max(0, ...s.blocks.filter(b => bearing(b) && !b.picked).map(b => b.oe)))}.` },
      { id: 'coffee', label: 'Offer coffee first', tip: 'It is cold out here. +2 reputation whatever they find.' },
      { id: 'hide', label: 'Pretend to be a scarecrow', tip: 'They have seen it before.' },
    ],
    run: (s, c) => {
      const top = Math.max(0, ...s.blocks.filter(b => bearing(b) && !b.picked).map(b => b.oe));
      if (c === 'show') { if (top >= 105) { fame(s, 7); note(s, 'inspector', `The late-harvest inspector measured ${Math.round(top)} °Oe.`, `An inspector in a raincoat measured ${Math.round(top)} degrees in this row, in the fog, and said “tiens”. I am told that is a lot.`, { precise: 4, romance: 1 }); return `${Math.round(top)}. They look at the tube, at the vine, at you. “Tiens,” they say. It is the highest praise available. +7 reputation.`; } return `${Math.round(top)}. “It is a very nice view,” says the inspector, and writes nothing down.`; }
      if (c === 'coffee') { fame(s, 2); return 'You stand in the fog with two cups. They talk about their tomatoes for twenty minutes. +2 reputation.'; }
      return 'They hang their hat on you, measure the row, take the hat back and say good morning.';
    },
  },
  siasser: {
    land: 'fr', title: 'Neier Siasser', weeks: [25, 27], when: () => true,
    text: 'The new wine is in: cloudy, sweet, prickling, served with walnuts and bread. Odile hands you a bottle to take home. The cork sits loosely on top. “Leave it like that,” she says.',
    fact: 'New wine is sold while it is still fermenting, from late September. It must be able to breathe.',
    choices: () => [
      { id: 'now', label: 'Drink it now, on the wall', tip: '+1 hand, and you taste exactly where the year is going.' },
      { id: 'wait', label: 'Wait a week', tip: 'Less sweet, more wine. +1 reputation: you ask good questions about it.' },
      { id: 'cork', label: 'Push the cork in properly', tip: 'A loose cork is untidy.' },
    ],
    run: (s, c) => {
      if (c === 'now') { hand(s); return 'Walnuts, bread, a low sun, a glass that tickles. You sit there until the bats come out.'; }
      if (c === 'wait') { fame(s, 1); return 'On day three it tastes of pears. On day five of cider. On day seven it has a personality. +1 reputation.'; }
      s.hands = Math.max(0, s.hands - 1); return 'It is found by Korken, at speed. You repaint one wall. −1 hand.';
    },
  },
};
