# The talk server

It lets the buyers hear what players write in their own words on the web version of the game. The game page is public, so it can never hold an API key. This small server holds it instead. It only accepts one kind of question, a short line said to a wine buyer, and it asks for an invitation word first.

Inside claude.ai the game asks Claude directly and does not use this server.

## Set it up

1. **Make a key.** In the [Claude Console](https://platform.claude.com/), create a workspace only for this game. Give the workspace a monthly spending limit. Then create an API key in that workspace.
2. **Put the server online.** In [Vercel](https://vercel.com/new), import this repository. Set *Root Directory* to `server` and *Framework Preset* to *Other*.
3. **Add two environment variables** on the same page, before you press Deploy:
   - `ANTHROPIC_API_KEY`: the key from step 1. Choose the type *Secret*.
   - `INVITE_WORD`: any word or short sentence that is hard to guess, at most 60 characters. Three ordinary words work well. Capital letters do not matter, and a hyphen counts as a space.
4. **Tell the game where it is.** Put the address, for example `https://your-project.vercel.app/api/talk`, in `js/talk_server.js`. If you publish with `tools/github.mjs`, set `TALK` there instead, because publishing writes this file again.

Send friends a link that ends with `#word=blue-fox-river`. Write hyphens instead of spaces, because many apps cut a link at the first space. The game remembers the word and removes it from the address bar. They can also type it in when they meet a buyer.

Never put the key in this repository, in a chat or in a link.

## What keeps the bill small

- The monthly spending limit of the workspace is the real ceiling. When it is reached, the buyers go back to the written lines.
- Each visitor can say 12 lines a minute and 120 an hour, and the server answers at most 400 lines a day. Set `DAILY_LINES` to change that. Write the number without spaces, and 0 closes the talk. These numbers are counted in memory, so they start over when the server restarts.
- A line costs a little under one US cent with Claude Sonnet 5.6 (an estimate from the length of the question and the answer).
- A monthly limit of 10 dollars is roughly 1,000 ordinary lines or more. Somebody who has the word and tries can make a line cost about 4 cents, so 400 lines in one day could use up about 15 dollars. With a small monthly limit, set `DAILY_LINES` lower, for example to 150. If the word gets out, change `INVITE_WORD` and deploy again.
- Strangers without the word cost nothing, but every knock uses a little of the free allowance at Vercel. To slow them down, open *Firewall* in the project and add one rule: when *Request Path* starts with `/`, *Rate Limit* to 200 requests in 10 minutes for each IP address.
- To shut it off, remove `ANTHROPIC_API_KEY` or change `INVITE_WORD`, and deploy again.

## What happens to what people write

The line, facts about the wine in the glass and the last three lines of the conversation are sent to Anthropic's API to be judged. The server does not save or log them. When something goes wrong it logs only the kind of error.

Requests use Anthropic's server-side fallback: if a safety filter stops a request, another Claude model may answer it.

## Other settings

- `ALLOWED_ORIGINS`: the pages that may use the server, separated by commas. The default is `https://henrith.github.io`.

`lib/judge.js` is a copy of `js/judge.js` in the game. Change both together. `npm test` runs the checks with a make-believe Claude and needs neither a key nor a network.
