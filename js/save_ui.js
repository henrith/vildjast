// Save codes and postcards: two ways to take the vineyard with you.
import { X, A, V, M, IN, btn, open, say, save, load, adopt, snapshot, render, esc, icon } from './app.js';
import { R } from './rules.js';
import { SITES, GRAPES } from './world.js';
import * as Sim from './sim.js';
import { resumeModals } from './field.js';
import { postcard } from './postcard.js';
import { sfx } from './audio.js';

// ---------- the code: the whole game as text. gzip carries its own checksum, so a clipped code is noticed ----------
const pipe = async (bytes, tr) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(tr)).arrayBuffer());
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export async function toCode(d) {
  const s = { ...d.s }; if (s.weather?.length) { const w = Sim.makeWeather(s); if (JSON.stringify(w.weeks) === JSON.stringify(s.weather)) s.weather = 0; } // the weather grows back from the seed
  return 'VILDJAST1.' + b64(await pipe(new TextEncoder().encode(JSON.stringify({ s, view: d.view, at: d.at })), new CompressionStream('gzip')));
}
const BAD = /[<>"`]/g, clean = (v, n = 0) => { if (n > 12) return null; if (typeof v === 'string') return v.replace(BAD, ''); if (Array.isArray(v)) return v.map(x => clean(x, n + 1)); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) if (!BAD.test(k) && !['__proto__', 'constructor', 'prototype'].includes(k)) o[k] = clean(v[k], n + 1); BAD.lastIndex = 0; return o; } return v; };
export async function fromCode(text) {
  const m = String(text).replace(/\s+/g, '').match(/VILDJAST1\.([\w-]+)/); if (!m) throw new Error('This does not look like a save code. It should start with VILDJAST1.');
  let d; try { d = clean(JSON.parse(new TextDecoder().decode(await pipe(un64(m[1]), new DecompressionStream('gzip'))))); } catch { throw new Error('The code is damaged or cut short. Copy it once more, all the way to the end.'); }
  const s = d?.s, num = ['seed', 'siteId'], ok = s?.v === 1 && SITES.some(x => x.id === s.siteId) && Array.isArray(s.blocks) && s.blocks.length === 8 && s.blocks.every(b => !b.grape || GRAPES[b.grape]) && ['year', 'week', 'money', 'hands', 'soil', 'rep'].every(k => Number.isFinite(s[k])) && ['season', 'cellar', 'winter'].includes(s.phase) && num.every(k => typeof s[k] === 'string');
  if (!ok) throw new Error('The code opens, but there is no vineyard this game understands inside.'); if (s.weather === 0) s.weather = Sim.makeWeather(s).weeks; return d;
}
const when = s => `year ${Math.min(s.year, R.years)}, ${s.phase === 'season' ? (s.week >= 0 ? Sim.dateOf(s).label : 'early April') : s.phase === 'cellar' ? 'in the cellar' : 'winter'}`;
M.saves = m => {
  const have = X.s && X.U.screen === 'play', f = m.found, mine = have ? { s: X.s } : load(f?.s.road ? 'road' : 'farm');
  if (f) return { title: `${esc(f.s.name)}, ${when(f.s)}`, body: `<p>That is what the code holds.${mine?.s ? ` Opening it replaces the game you have here, ${esc(mine.s.name)}, ${when(mine.s)}.` : ''}</p><div class="row">${btn('Open it', 'opencode', undefined, { cls: 'big', ic: 'next' })}${btn('Go back', 'saves')}</div>` };
  return { title: 'Your saved game', body: `${have ? `<p>The game saves itself after every move, in this browser${X.U.cloudy ? ' and privately on your Claude account, so it also opens on your other devices' : ''}. You can close the page whenever you like.</p>
  <h4>Take it with you</h4><p>This code is your whole vineyard, up to this moment. Paste it into a note as a backup, or send it to someone who thinks they could do better.</p><textarea id="codeout" class="code" rows="4" readonly aria-label="Your save code">${m.code || 'Writing the code…'}</textarea><div class="row">${btn(m.copied ? 'Copied' : 'Copy the code', 'copycode', undefined, { cls: 'big', ic: m.copied ? 'check' : '', off: m.code ? '' : ' ' })}${X.U.dl ? btn('Save as a file', 'savefile', undefined, { off: m.code ? '' : ' ' }) : ''}</div>${m.hint ? `<p class="fine">${m.hint}</p>` : ''}` : ''}
  <h4>${have ? 'Open another one' : 'Open a save code'}</h4><textarea id="codein" class="code" rows="4" data-i="codein" placeholder="VILDJAST1…" aria-label="Paste a save code" autocapitalize="off" autocomplete="off" spellcheck="false">${esc(m.text || '')}</textarea>${m.err ? `<p class="warn" role="alert">${esc(m.err)}</p>` : ''}<div class="row">${btn('Look inside', 'readcode', undefined, { cls: have ? '' : 'big' })}<label class="btn" for="codefile"><span>Choose a file</span><input type="file" id="codefile" accept=".txt,text/plain" class="vh"></label></div>` };
};
A.saves = () => { sfx('page'); open('saves', {}); if (X.s && X.U.screen === 'play') toCode(snapshot()).then(c => { const m = X.U.modal; if (m?.type === 'saves') { m.code = c; render(); } }, () => { const m = X.U.modal; if (m?.type === 'saves') { m.code = ''; m.hint = 'This browser is too old to write save codes. The game itself is saved as usual.'; render(); } }); };
A.copycode = () => { const m = X.U.modal, box = document.getElementById('codeout'), text = m.code; const done = ok => { if (X.U.modal !== m) return; m.copied = ok; m.hint = ok ? '' : 'The browser would not let me copy. The code is marked, so copy it with the keyboard or by holding a finger on it.'; render(); if (!ok) { const b = document.getElementById('codeout'); b?.focus(); b?.select(); } }; sfx('tap'); try { navigator.clipboard.writeText(text).then(() => done(true), () => { box?.focus(); box?.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* shown below */ } done(ok); }); } catch { done(false); } };
const fileName = ext => `${(X.s.name || 'vineyard').normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'vineyard'}-year-${Math.min(X.s.year, R.years)}.${ext}`;
const dl = async (filename, data) => { try { await X.U.dl.save({ filename, data }); } catch (e) { if (e?.code !== 'declined' && e?.name !== 'AbortError') say('The file was not saved.'); } };
A.savefile = () => { dl(fileName('txt'), new Blob([X.U.modal.code], { type: 'text/plain' })); };
IN.codein = v => { X.U.modal.text = v; };
const read = text => { const m = X.U.modal; m.text = text; m.err = ''; fromCode(text).then(d => { if (X.U.modal !== m) return; sfx('good'); m.found = d; X.U.fresh = true; render(); }, e => { if (X.U.modal !== m) return; sfx('bad'); m.err = e.message; render(); }); };
A.readcode = () => read(document.getElementById('codein').value);
document.addEventListener('change', async ev => { if (ev.target.id !== 'codefile') return; const f = ev.target.files[0]; if (f && f.size < 400000) read(await f.text()); });
A.opencode = () => { const d = X.U.modal.found; X.U.remote[d.s.road ? 'road' : 'farm'] = null; if (!adopt(d)) return; X.U.savedAt = Date.now(); X.U.screen = X.s.road && X.s.road.phase !== 'farm' ? 'way' : 'play'; X.U.view = 'field'; X.U.sel = -1; X.U.modal = null; X.U.evening = false; scrollTo(0, 0); sfx('win'); if (X.U.screen === 'play') resumeModals(); say(`${X.s.name} is open. Everything is where it was left.`); };

// ---------- postcards ----------
A.postcard = () => { postcard(X.s, X.stage, X.s.phase === 'season' && X.s.week >= 0 ? `${Sim.dateOf(X.s).label} ${Sim.calendar(X.s)}` : `${X.s.phase === 'season' ? 'Early April' : 'Winter before'} ${Sim.calendar(X.s)}`).then(src => { sfx('page'); open('postcard', { src }); render(); }); };
M.postcard = m => ({ title: 'A postcard from your vineyard', cls: 'wide', body: `<img class="pc" src="${m.src}" alt="A painted postcard of ${esc(X.s.name)}"><div class="row">${X.U.dl ? btn('Save the picture', 'savecard', undefined, { cls: 'big' }) : ''}${btn('Back to the vineyard', 'close', undefined, { cls: X.U.dl ? '' : 'big' })}</div>${X.U.dl ? '' : '<p class="fine" style="margin-top:16px">To keep it, right-click the picture or hold a finger on it.</p>'}` });
A.savecard = async () => { const c = atob(X.U.modal.src.split(',')[1]); dl(fileName('jpg').replace('-year', '-postcard-year'), new Blob([Uint8Array.from(c, x => x.charCodeAt(0))], { type: 'image/jpeg' })); };
