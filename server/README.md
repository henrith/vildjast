# The talk server

It lets the buyers hear what players write in their own words on the web version of the game. The game page is public, so it can never hold an API key. This small server holds it instead. It is open to everybody who plays, and it only accepts one kind of question, a short line said to a wine buyer.

Inside claude.ai the game asks Claude directly and does not use this server.

## Set it up

1. **Make a key.** In the [Claude Console](https://platform.claude.com/), create a workspace only for this game. Give the workspace a monthly spending limit. Then create an API key in that workspace.
2. **Put the server online.** In [Vercel](https://vercel.com/new), import this repository. Set *Root Directory* to `server` and *Framework Preset* to *Other*.
3. **Add an environment variable** on the same page, before you press Deploy: `ANTHROPIC_API_KEY`, the key from step 1. Choose the type *Secret*.
4. **Tell the game where it is.** Put the address, for example `https://your-project.vercel.app/api/talk`, in `js/talk_server.js`. If you publish with `tools/github.mjs`, set `TALK` there instead, because publishing writes this file again.

Never put the key in this repository, in a chat or in a link.

## What it costs

- A line costs a little under one US cent with Claude Sonnet 5.6. Somebody who tries can make a line cost about 4 cents.
- The monthly spending limit of the workspace is the real ceiling. When it is reached, the buyers go back to the written lines.
- Each visitor can say 12 lines a minute and 120 an hour, and the server answers at most 2,000 lines a day. Set `DAILY_LINES` to change that. Write the number without spaces. These numbers are counted in memory, so they start over when the server restarts.
- To shut the talk off, set `DAILY_LINES` to 0 or remove `ANTHROPIC_API_KEY`, and deploy again.

## The alarm

Open the address of the server in a browser to see the numbers for today and yesterday: lines, visitors, the busiest visitor and dollars.

Once an hour `.github/workflows/alarm.yml` reads the same numbers. It opens an issue and assigns it to the owner of the repository, so that GitHub sends an email, when

- one visitor has said more than 150 lines in a day, and again at 500 and 1,500. Somebody who writes every answer themselves through a whole seven-year vineyard says about 110.
- everybody together has used more than 5 dollars in a day, and again at 20 and 50.
- the monthly spending limit is used up.

The steps are in `lib/usage.js`. To see that the email arrives, open *Actions*, *Free talk alarm*, *Run workflow*, and tick the trial.

The numbers are close, not exact. They are kept in Vercel's Runtime Cache for three days, and two lines in the same moment can count as one. GitHub stops timed jobs in a public repository after 60 days without a commit. Then press *Enable workflow* on the same page.

## What happens to what people write

The line, facts about the wine in the glass and the last three lines of the conversation are sent to Anthropic's API to be judged. The server does not save or log them. When something goes wrong it logs only the kind of error. For the alarm it counts lines for each visitor, under a mark made from the network address and the date. The address itself is not kept.

Requests use Anthropic's server-side fallback: if a safety filter stops a request, another Claude model may answer it.

## Other settings

- `ALLOWED_ORIGINS`: the pages that may use the server, separated by commas. The default is `https://henrith.github.io`.

`lib/judge.js` is a copy of `js/judge.js` in the game. Change both together. `npm test` runs the checks with a make-believe Claude and needs neither a key nor a network.
