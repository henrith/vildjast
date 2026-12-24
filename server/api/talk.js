// The only address there is. POST /api/talk says a line, GET shows the day's numbers. The key comes from the environment and never leaves this file.
import Anthropic from '@anthropic-ai/sdk';
import { getCache } from '@vercel/functions';
import { asker } from '../lib/claude.js';
import { makeHandler } from '../lib/handler.js';

// made on first use, so that a missing key gives a polite answer instead of a crash
let ask = null;
// a small memory that all copies of the server share. It only holds the day's numbers
const store = { get: k => getCache({ namespace: 'vildjast-talk' }).get(k), set: (k, v, o) => getCache({ namespace: 'vildjast-talk' }).set(k, v, o) };
const handler = makeHandler({ env: process.env, store, ask: q => (ask ??= asker(new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 0, timeout: 25000 }), Anthropic))(q) });
export default { fetch: handler };
