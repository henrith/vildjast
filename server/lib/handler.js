// The door: which page may ask, how often, and with how much. No request text is ever written to a log.
import { clean } from './judge.js';
import { makeUsage } from './usage.js';

const LIMIT = { minute: 12, hour: 120, day: 2000, body: 9000 };

export function makeHandler({ env, ask, store = new Map(), now = Date.now }) {
  const cap = String(env.DAILY_LINES ?? '').trim() === '' ? LIMIT.day : Number(env.DAILY_LINES);
  const homes = (env.ALLOWED_ORIGINS || 'https://henrith.github.io').split(',').map(x => x.trim()).filter(Boolean);
  // Counted in memory. A server that sleeps forgets, so these keep things calm but are not the budget.
  // The budget is the monthly spending limit of the key's own workspace in the Claude Console.
  const seen = new Map(); let day = '', today = 0;
  const recent = (k, ms) => { const t = now(), a = (seen.get(k) || []).filter(x => t - x < ms); if (a.length) seen.set(k, a); else seen.delete(k); return a; };
  const usage = makeUsage(store, now);

  return async function handle(req) {
    const origin = req.headers.get('origin'), known = !!origin && homes.includes(origin);
    // x-word: pages that were opened before 25 December 2026 still send it
    const headers = { 'cache-control': 'no-store', vary: 'Origin', 'x-content-type-options': 'nosniff', ...(known ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, x-word', 'access-control-max-age': '86400' } : {}) };
    const answer = (status, body) => new Response(body ? JSON.stringify(body) : null, { status, headers: body ? { ...headers, 'content-type': 'application/json; charset=utf-8' } : headers });
    if (req.method === 'OPTIONS') return answer(known ? 204 : 403);
    if (req.method === 'GET') return answer(200, await usage.report()); // only numbers, for the alarm on GitHub
    if (req.method !== 'POST') return answer(405, { code: 'down' });
    if (!known) return answer(403, { code: 'down' });
    if (!env.ANTHROPIC_API_KEY) return answer(503, { code: 'down' });

    if (+(req.headers.get('content-length') || 0) > LIMIT.body) return answer(413, { code: 'empty' });
    let q; try { const raw = await req.text(); if (raw.length > LIMIT.body) return answer(413, { code: 'empty' }); q = clean(JSON.parse(raw)); } catch { return answer(400, { code: 'empty' }); }
    if (!q.text || !q.ask || !q.who.name || !q.wine.name) return answer(400, { code: 'empty' });

    const who = req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'somebody';
    const h = recent(who, 3600e3), t = now(); if (h.length >= LIMIT.hour || h.filter(x => t - x < 60e3).length >= LIMIT.minute) return answer(429, { code: 'slow' });
    const d = new Date(t).toISOString().slice(0, 10); if (d !== day) { day = d; today = 0; }
    if (!(today < cap)) return answer(429, { code: 'day' });
    if (seen.size > 5000) seen.clear(); seen.set(who, [...h, t]); today++;
    try { const { said, paid } = await ask(q); await usage.note(who, paid); return answer(200, said); }
    catch (e) { console.error('talk failed:', e.code || 'unknown'); await usage.note(who, e.paid || 0, e.code === 'spent'); return answer(e.status || 502, { code: e.code || 'down' }); }
  };
}
