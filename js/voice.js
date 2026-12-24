// Who listens when you use your own words. Inside claude.ai the page may ask Claude itself. On the open web it asks a small server that keeps
// the key to itself and only lets in people with an invitation word. Without either of them the written lines are still there.
import { clean, inWords, verdict, LONGEST } from './judge.js';
import { SERVER } from './talk_server.js';
import { GRAPES, tag } from './world.js';
import { STYLES, VESSELS } from './cellar.js';
export { LONGEST };
const KEEP = 'vildjast.word'; let sample = null, word = '', last = '';
try { word = localStorage.getItem(KEEP) || ''; } catch { /* private mode */ }
export const Voice = {
  setSample: f => { sample = f; },
  // on: ready to listen. ask: it could be, with an invitation word. off: not on this page
  state: () => (sample ? 'on' : !SERVER ? 'off' : word ? 'on' : 'ask'),
  hosted: () => !sample && !!SERVER, word: () => word, trouble: () => last,
  setWord: v => { word = String(v || '').trim().slice(0, 60); last = ''; try { if (word) localStorage.setItem(KEEP, word); else localStorage.removeItem(KEEP); } catch { /* only for this visit, then */ } },
  // an invitation can come as a link that ends in #word=…  It is never sent along with the address, and it is wiped from it at once
  fromLink: () => { const m = /[#&]word=([^&]+)/.exec(location.hash); if (!m || !SERVER) return false; try { Voice.setWord(decodeURIComponent(m[1])); } catch { return false; } history.replaceState(null, '', location.pathname + location.search); return true; },
  check: () => call({ hello: true }),
  hear: async c => { const q = clean(c); if (!q.text) throw trouble('empty'); return verdict(sample ? await Promise.race([sample(inWords(q)), late(60000)]) : await call(q)); },
};
const trouble = code => Object.assign(new Error(code), { code });
// nobody waits for ever. A minute, because the first question may also open a dialog that asks for permission
const late = ms => new Promise((_, no) => setTimeout(() => no(trouble('late')), ms));
async function call(body) {
  if (!SERVER || !word) throw trouble('word'); const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000);
  try {
    const r = await fetch(SERVER, { method: 'POST', headers: { 'content-type': 'application/json', 'x-word': encodeURIComponent(word) }, body: JSON.stringify(body), signal: stop.signal, credentials: 'omit', referrerPolicy: 'strict-origin' });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw trouble(d.code || (r.status === 401 ? 'word' : r.status === 429 ? 'slow' : 'down')); last = ''; return d;
  } catch (e) { const code = e.code && typeof e.code === 'string' ? e.code : e.name === 'AbortError' ? 'late' : 'net'; last = code; throw trouble(code); } finally { clearTimeout(t); }
}
export const TROUBLE = {
  word: 'The invitation word was not recognised. Enter it again, or pick a written line.', guess: 'Too many wrong words. Wait ten minutes and try again.', slow: 'Too many words at once. Wait a minute, or pick a written line.', day: 'That was all the free talk for today. The written lines still work.',
  late: 'They were distracted and did not hear you. Your words are still here, so try again.', net: 'No connection right now. Your words are still here.', down: 'The line is down right now. Your words are still here, and the written lines still work.', empty: 'They did not quite catch that. Your words are still here.', refused: 'They pretend not to have heard that. Try saying it another way.', spent: 'The talk budget for this month is used up. The written lines still work.',
};
// everything the judge needs to know about the moment
const best = o => (o.kind === 'claim' ? (o.truth ? (o.rel ? 13 : 4) : -13) : o.kind === 'pair' || o.kind === 'why' ? (o.right ? 13 : -5) : o.kind === 'tale' ? -9 : o.gain || 0);
export function moment(s, t, b, lines, text) {
  const w = t.w, cur = t.cur, top = [...cur.opts].sort((a, c) => best(c) - best(a))[0], weak = Object.keys(w.parts).sort((a, c) => w.parts[a] - w.parts[c])[0];
  return { text, ask: (cur.lead ? cur.lead + ' ' : '') + cur.ask, best: top?.label, fact: cur.fact, about: cur.kind, season: (s.stories?.[w.year] || []).slice(0, 3).map(l => l.story).join(' ') || w.story,
    who: { name: b.name, place: b.place, kind: b.kind, town: b.town, wants: b.wants.map(x => x.learn), hello: b.hello[1] },
    wine: { name: w.name, year: w.year, type: w.type, clocks: w.clocks, alc: w.alc, tags: w.tags.map(tag), grapes: w.grapes.map(([g, n]) => `${GRAPES[g]?.name || g} ${Math.round(n * 100)} %`), natural: w.natural, wild: w.allWild, so2: w.so2, score: w.score, weak: { fruit: 'fruit (the moment of picking)', balance: 'balance', clean: 'cleanliness', depth: 'depth' }[weak], how: made(w) },
    before: lines.filter(l => l.me).slice(-3).map(l => ({ me: l.me, them: l.them })) };
}
// how a wine came about, in plain words. Also shown to the player as notes
const YEAST = { wild: 'the wild yeast from the skins', packet: 'yeast from a packet' };
export const made = w => (w.how || []).slice(0, 4).map(h => `${GRAPES[h.grape]?.name || 'Grapes'} picked ${h.picked} at ${Math.round(h.must?.[0] ?? h.oe)} °Oe${h.old ? ' from old vines' : ''}, made as ${(STYLES[h.style]?.name || h.style || 'wine').toLowerCase()} in ${(VESSELS[h.vessel]?.name || h.vessel || 'a tank').toLowerCase()} with ${YEAST[h.yeast] || YEAST.wild}.`);
