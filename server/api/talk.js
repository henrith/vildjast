// The only address there is: POST /api/talk. The key comes from the environment and never leaves this file.
import Anthropic from '@anthropic-ai/sdk';
import { asker } from '../lib/claude.js';
import { makeHandler } from '../lib/handler.js';

// made on first use, so that a missing key gives a polite answer instead of a crash
let ask = null;
const handler = makeHandler({ env: process.env, ask: q => (ask ??= asker(new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 0, timeout: 25000 }), Anthropic))(q) });
export default { fetch: handler };
