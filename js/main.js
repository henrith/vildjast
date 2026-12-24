import { X, V, render, listen, load, adopt, save, snapshot, setCloud, slot, open, openStudio, say } from './app.js';
import './field.js'; import { resumeModals } from './field.js'; import './chapter_ui.js'; import './cellar_ui.js'; import './talk_ui.js'; import './sell_ui.js'; import './book_ui.js'; import './help_ui.js'; import './save_ui.js'; import './play.js'; import './openday_ui.js'; import './road_ui.js'; import './dares.js';
import { setMode } from './audio.js';
import { Voice } from './voice.js';
import { lostFolk } from './art.js';
import { whenLost } from './packs.js';

// a link that ends in #word=… also works in a tab where the game is already open
function invited() { if (Voice.fromLink()) Voice.check().then(() => say('You are invited. Buyers can now hear you in your own words.'), e => { if (e.code === 'word') { Voice.setWord(''); say('That invitation word did not work. Ask for a new link, or enter the word when you meet a buyer.'); } }); }
function start(data) {
  try { const m = localStorage.getItem('vildjast.sound'); if (m !== null) setMode(+m); } catch { /* fine */ }
  if (data?.s && adopt(data)) { X.U.screen = X.s.road && X.s.road.phase !== 'farm' ? 'way' : 'play'; X.U.view = data.view || 'field'; }
  whenLost(pack => { if (lostFolk(pack)) render(); }); listen(); render(); if (X.s && X.U.screen === 'play') { resumeModals(); render(); }
  document.fonts?.ready?.then(render);
  invited(); addEventListener('hashchange', invited); openStudio(); extras(); travel(data?.at || 0); if (window.claude) window.claude.use?.('downloads').then(d => { X.U.dl = d; }, () => {}); else X.U.dl = { save: webSave };
}
// On an ordinary web page the browser saves files by itself.
async function webSave({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4e4); }
// One private save per player, so a game started on the phone carries on at the computer.
async function travel(openedAt) {
  const c = window.claude; if (!c?.use) return;
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = db && await user?.id(); if (!id) return;
    for (const k of ['farm', 'road']) follow(db.doc(`data/users/${id}/${k === 'road' ? 'road' : 'save'}`), k, openedAt).catch(() => {});
  } catch { /* the save on this device is still there */ }
}
async function follow(ref, k, openedAt) {
  try {
    const snap = await new Promise((ok, no) => { let off, done = false; const end = (f, v) => { if (done) return; done = true; f(v); setTimeout(() => off?.(), 0); }; off = ref.onSnapshot(x => { if (!x.metadata.fromCache) end(ok, x); }, e => end(no, e)); });
    const raw = snap.exists ? snap.data() : null; let far = null, sent = ''; try { far = raw?.json ? JSON.parse(raw.json) : null; } catch { /* unreadable, so ignored */ }
    const playing = !!X.s && X.U.screen !== 'title' && slot(X.s) === k, here = playing ? Math.max(openedAt, X.U.savedAt || 0) : load(k)?.at || 0;
    if (far?.s?.v === 1 && far.at > here && !(playing && far.s.seed === X.s.seed && JSON.stringify(far.s) === JSON.stringify(X.s))) { X.U.remote[k] = far; if (playing && !X.U.modal) open('newer', { k }); render(); }
    X.U.cloudy = true; setCloud(k, async d => { const j = JSON.stringify(d.s); if (j === sent || X.U.remote[k]) return; try { await ref.set({ json: JSON.stringify(d), at: d.at, v: 1 }); sent = j; } catch (e) { if (e?.code !== 'unavailable') setCloud(k, null); } });
    if (playing && !X.U.remote[k]) save();
  } catch { /* the save on this device is still there */ }
}
// Things that only exist when the page runs inside claude.ai. All optional.
async function extras() {
  const c = window.claude; if (!c?.use) return;
  try { const smp = await c.use('sample'); if (smp) { Voice.setSample(q => smp.json(q, { cache: false })); if (X.U.modal?.type === 'talk') render(); } } catch { /* the written lines are always there */ }
}
window.claude?.hot?.snapshot?.(() => snapshot());
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
window.__game = { X, render, save }; // handy when testing
