// The door: who may come in, how often, and with how much. No request text is ever written to a log.
import { createHash, timingSafeEqual } from 'node:crypto';
import { clean } from './judge.js';

const LIMIT = { minute: 12, hour: 120, wrong: 8, wrongFor: 10 * 60e3, body: 9000 };
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
// a link cannot hold spaces, so blue-fox-river and Blue fox river are the same word
const plain = x => String(x || '').trim().slice(0, 60).toLowerCase().normalize('NFC').replace(/[\s_+-]+/g, '-');

export function makeHandler({ env, ask, now = Date.now }) {
  const cap = String(env.DAILY_LINES ?? '').trim() === '' ? 400 : Number(env.DAILY_LINES);
  const homes = (env.ALLOWED_ORIGINS || 'https://henrith.github.io').split(',').map(x => x.trim()).filter(Boolean);
  // Counted in memory. A server that sleeps forgets, so these keep things calm but are not the budget.
  // The budget is the monthly spending limit of the key's own workspace in the Claude Console.
  const seen = new Map(), wrong = new Map(); let day = '', today = 0;
  const recent = (map, k, ms) => { const t = now(), a = (map.get(k) || []).filter(x => t - x < ms); if (a.length) map.set(k, a); else map.delete(k); return a; };
  const note = (map, k) => { if (map.size > 5000) map.clear(); map.set(k, [...(map.get(k) || []), now()]); };

  return async function handle(req) {
    const origin = req.headers.get('origin'), known = !!origin && homes.includes(origin);
    const headers = { 'cache-control': 'no-store', vary: 'Origin', 'x-content-type-options': 'nosniff', ...(known ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, x-word', 'access-control-max-age': '86400' } : {}) };
    const answer = (status, body) => new Response(body ? JSON.stringify(body) : null, { status, headers: body ? { ...headers, 'content-type': 'application/json; charset=utf-8' } : headers });
    if (req.method === 'OPTIONS') return answer(known ? 204 : 403);
    if (req.method !== 'POST') return answer(405, { code: 'down' });
    if (!known) return answer(403, { code: 'down' });
    if (!env.ANTHROPIC_API_KEY || !plain(env.INVITE_WORD)) return answer(503, { code: 'down' }); // not set up yet: closed, never open to all

    const who = req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'somebody';
    if (recent(wrong, who, LIMIT.wrongFor).length >= LIMIT.wrong) return answer(429, { code: 'guess' });
    let word = ''; try { word = decodeURIComponent(req.headers.get('x-word') || ''); } catch { /* not a word */ }
    if (!same(plain(word), plain(env.INVITE_WORD))) { note(wrong, who); return answer(401, { code: 'word' }); }

    if (+(req.headers.get('content-length') || 0) > LIMIT.body) return answer(413, { code: 'empty' });
    let body; try { const raw = await req.text(); if (raw.length > LIMIT.body) return answer(413, { code: 'empty' }); body = JSON.parse(raw); } catch { return answer(400, { code: 'empty' }); }
    if (body?.hello === true) return answer(200, { ok: true });
    let q; try { q = clean(body); } catch { return answer(400, { code: 'empty' }); } if (!q.text || !q.ask || !q.who.name || !q.wine.name) return answer(400, { code: 'empty' });

    const h = recent(seen, who, 3600e3), t = now(); if (h.length >= LIMIT.hour || h.filter(x => t - x < 60e3).length >= LIMIT.minute) return answer(429, { code: 'slow' });
    const d = new Date(t).toISOString().slice(0, 10); if (d !== day) { day = d; today = 0; }
    if (!(today < cap)) return answer(429, { code: 'day' });
    note(seen, who); today++;
    try { return answer(200, await ask(q)); }
    catch (e) { console.error('talk failed:', e.code || 'unknown'); return answer(e.status || 502, { code: e.code || 'down' }); }
  };
}
