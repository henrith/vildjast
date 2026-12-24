# Vildjäst

A natural wine game. Grow the grapes, make the wine, and pour it for people who can taste when you are fibbing.

**[Play it in your browser](https://henrith.github.io/vildjast/)**

![A painted vineyard by the sea, with a red car](cover.jpg)

## Two ways to play

- **The Long Way Round.** Borrow a red car and drive through Kullahalvön, Pálava, Goriška Brda, the Langhe, Penedès and Alsace. Every stop has a teacher, local grapes, a table to pair wines for, and a dare.
- **A vineyard of your own.** Seven vintages in one of ten places. Plant, tend, pick, ferment with wild yeast, blend, name your bottles and sell them.

You learn real winemaking on the way. Small i's explain the words, with sources.

## Good to know

- Made for an up-to-date browser on a computer or a phone, and tested in Chrome. The vineyard is painted live with WebGL 2. Without it you get a simpler picture.
- The game saves itself in your browser. To move it to another device, use the save code (the bookmark at the top).
- You sell by picking from written lines. When the host has a talk server running, buyers can also hear your own words, judged on how you talk to them and on what you know about wine. That needs an invitation word, because Claude plays the buyer and every line costs the host a little.
- Music starts when you visit somebody. The speaker at the top turns it off.

## Run it on your own computer

It is plain HTML, CSS and JavaScript, with nothing to install or build. It needs a small web server, for example:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

The little server that lets buyers hear your own words is in [server/](server/), with its own instructions. The game works without it.

## What is real and what is not

The grapes, places, customs, rules and comparison bottles are real, and the field book in the game lists the sources. The bars, kitchens and shops are real too, and the field book has their addresses. The people are not: every buyer, teacher and guest is invented, and nobody who works at a real place has said anything in this game. The rooms were painted from descriptions. The game has no connection to Systembolaget, or to any producer, bar or shop it mentions.

## Built with

- [three.js](https://threejs.org), MIT licence, loaded from jsDelivr
- Fonts from Google Fonts: Alegreya Sans, Anton, Caprasimo, Caveat, Fraunces, Limelight, Yesteryear and Young Serif
- Sound: real recordings by real musicians and field recordists, each under its own open licence. The full list is in [sound/CREDITS.md](sound/CREDITS.md)
- All pictures are drawn by code. No image generator was used. Made together with Claude.
