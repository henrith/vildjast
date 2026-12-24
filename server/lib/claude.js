// One question to Claude, one checked answer back. Everything that can go wrong comes out as an error with a short code.
import { SYSTEM, SCHEMA, question, verdict } from './judge.js';
import { cost } from './usage.js';
export const MODEL = 'claude-sonnet-5-6';
const fail = (code, status, paid = 0) => Object.assign(new Error(code), { code, status, paid });

export const request = c => ({
  model: MODEL, max_tokens: 2000, // thinking counts towards this, and the answer itself is about 150
  // the rules of the game never change, so they are cached and only the moment is paid for in full
  system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
  messages: [{ role: 'user', content: question(c) }],
  output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
  // if a safety filter stops a harmless line about alcohol, another model gets to answer it
  betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
});

export const asker = (client, Errors) => async c => {
  let r;
  try { r = await client.beta.messages.create(request(c)); }
  catch (e) {
    const kind = e?.errorCode ?? e?.error?.error?.details?.error_code ?? e?.type; // the kind of trouble, never the words
    console.error('claude said no:', e?.status || '-', kind || '-');
    if (e?.status === 402 || e?.type === 'billing_error' || kind === 'enforced_spend_limit_reached' || /^You have reached your specified .*usage limits/.test(e?.apiMessage || '')) throw fail('spent', 503); // the last one is a limit you set yourself, which comes as a plain 400
    if (e instanceof Errors.AuthenticationError || e instanceof Errors.PermissionDeniedError) throw fail('down', 503);
    if (e instanceof Errors.RateLimitError) throw fail('slow', 429);
    if (e instanceof Errors.APIConnectionTimeoutError) throw fail('late', 504);
    throw fail('down', 502);
  }
  const paid = cost(r.usage); if (r.stop_reason !== 'end_turn') throw fail(r.stop_reason === 'refusal' ? 'refused' : 'empty', 502, paid);
  const text = r.content.filter(b => b.type === 'text').at(-1)?.text; let v;
  try { v = verdict(JSON.parse(text)); } catch { throw fail('empty', 502, paid); }
  return { said: v, paid };
};
