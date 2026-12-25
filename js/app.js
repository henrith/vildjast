// The shell: state, drawing to the page, clicks, saving. Each screen lives in its own file.
import { R, clamp, kr, stream } from './rules.js';
import { SITES, GRAPES, grapesOf } from './world.js';
import * as Sim from './sim.js';
import { esc, icon, critter, paintArt, flutes } from './art.js';
import { layout, hillside, overlay, petsIn, tomteSpot } from './scene.js';
import { Stage } from './stage.js';
import { sfx, setMode, getMode, setMood, setWet } from './audio.js';
import { place } from './vibes.js';
import { info, settleInfo, listenInfo, hush } from './info.js';
import { recall } from './flow.js';

export const X = { s: null, U: { screen: 'title', view: 'field', sel: -1, modal: null, toast: null, book: 'basics', remote: { farm: null, road: null } } };
export const A = {}, IN = {}, V = {}, M = {}; // actions, inputs, views, modals
export { esc, icon, kr, info };

// ---------- small building blocks ----------
export const attr = (a, v) => `data-a="${a}"${v === undefined ? '' : ` data-v="${esc(v)}"`}`;
export function btn(label, a, v, { cls = '', ic = '', off = '', sub = '', id = '', on } = {}) {
  return `<button type="button" id="${id || `b-${a}${v === undefined ? '' : '-' + String(v).replace(/[^\w-]/g, '')}`}" class="btn ${cls}" ${attr(a, v)} ${off ? 'aria-disabled="true"' : ''} ${on === undefined ? '' : `aria-pressed="${!!on}"`}>${ic ? icon(ic) : ''}<span>${label}${off || sub ? `<small>${off || sub}</small>` : ''}</span></button>`;
}
export const meter = (label, v, { col = 'var(--leaf)', lo, hi, text = '', i = '' } = {}) => `<div class="meter"><span>${label}${i ? info(i) : ''}</span><i><b style="width:${clamp(v)}%;background:${col}"></b>${lo === undefined ? '' : `<em style="left:${lo}%;width:${hi - lo}%"></em>`}</i><span class="num">${text || Math.round(v) + ' %'}</span></div>`;
export const hearts = n => `<span class="hearts" role="img" aria-label="${n.toFixed(1)} of 5 hearts">${[0, 1, 2, 3, 4].map(i => `<span class="${n >= i + 0.75 ? 'full' : n >= i + 0.25 ? 'half' : ''}">${icon('heart')}</span>`).join('')}</span>`;
export const starRow = n => `<span class="stars" role="img" aria-label="${n} of 5 stars">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= n ? 'full' : ''}">${icon('star')}</span>`).join('')}</span>`;
export const hands = n => `${n} ${n === 1 ? 'hand' : 'hands'}`;
export const cost = (h, m) => [h ? hands(h) : '', m ? kr(m) : ''].filter(Boolean).join(', ');

// ---------- drawing ----------
const last = {};
// a painted bottle gets a new number every time it is drawn, and that alone is no reason to draw the page again
function put(id, html) { const el = document.getElementById(id), same = html.replace(/\blb\d+(?=[a-z])/g, 'lb'); if (!el || last[id] === same) return; last[id] = same; for (const k in last) if (k !== id && el.querySelector('#' + k)) delete last[k]; el.innerHTML = html.replace(/(\d) (?=(?:%|°Oe|g\/l|kg|mm|°C|hl)(?![\w-]))/g, '$1\u00a0'); paintArt(el); }
export const patch = put;
const wide = () => window.innerWidth >= 1060;
export function render() {
  flutes(!!X.s && Sim.landOf(X.s) === 'fr'); const { s, U } = X, focus = document.activeElement?.id, root = document.getElementById('app');
  const shell = U.screen === 'play' ? 'play' : U.screen; if (shell === 'play' && s.phase === 'season' && !s.pending) X.tidy?.(s);
  if (root.dataset.shell !== shell) {
    root.dataset.shell = shell; for (const k in last) delete last[k];
    root.innerHTML = shell === 'play' ? '<header id="top"></header><nav id="nav" aria-label="Sections"></nav><main id="main"><div id="scene"><canvas id="paint" aria-hidden="true"></canvas><svg id="pic" role="group" aria-label="Your vineyard"><g id="g-vines"></g><g id="g-life"></g></svg><div id="banner"></div><button type="button" id="snap" class="btn round" data-a="postcard" aria-label="Make a postcard of this view">' + icon('camera') + '</button></div><section id="dock" aria-label="What to do"></section><div id="page"></div></main><div id="bar"></div>' : '<div id="solo"></div>';
  }
  document.body.dataset.air = shell !== 'play' ? 'summer' : s.phase === 'winter' ? 'winter' : s.phase === 'cellar' ? 'cellar' : s.week < 8 ? 'spring' : s.week < 19 ? 'summer' : 'autumn';
  if (shell === 'play') {
    const view = s.phase === 'season' && U.view !== 'book' ? 'field' : s.phase === 'cellar' && U.view !== 'book' ? 'ferment' : U.view;
    const field = view === 'field';
    document.body.dataset.view = view; document.body.dataset.phase = s.phase;
    put('top', header()); put('nav', s.phase === 'winter' ? nav() : '');
    document.getElementById('scene').hidden = !field; document.getElementById('dock').hidden = !field; document.getElementById('page').hidden = field;
    if (field) { drawScene(); put('banner', V.banner()); put('dock', V.dock()); put('page', ''); } else put('page', `<div class="page ${view}">${V[view]()}</div>`);
    put('bar', field && s.phase === 'season' && !wide() ? V.time() : '');
    setMood(s.phase !== 'season' ? 'winter' : s.week < 9 ? 'spring' : s.week < 20 ? 'summer' : 'autumn'); setWet(s.phase === 'season' && field ? { pouring: 1, hail: 1, rain: .4 }[s.weather[s.week]?.sky] || 0 : 0);
  } else { document.body.dataset.view = shell; put('solo', V[shell]()); }
  drawModal(); X.keep?.(); mount(); X.play?.(); const m = X.U.modal; place(...(!m || X.U.screen !== 'play' ? [null] : m.type === 'choose' ? [m.id, m.t ? 'open' : 'shut'] : m.type === 'talk' ? [m.t.id] : m.type === 'letter' && !m.plain ? ['birgitta', 'soft'] : m.type === 'panel' ? ['panel', m.step ? 'open' : 'soft'] : m.type === 'gate' ? ['farm', 'soft'] : m.type === 'game' && m.tune ? [m.tune, m.loud || 'soft'] : [null]));
  const t = document.getElementById('toast'); if (U.toast !== last.toast) { last.toast = U.toast; t.innerHTML = U.toast ? `${U.toast.ic ? critter(U.toast.ic) : ''}<p>${esc(U.toast.text)}</p>` : ''; paintArt(t); t.className = U.toast ? 'show' : ''; }
  if (focus && document.activeElement?.id !== focus) hush(() => document.getElementById(focus)?.focus({ preventScroll: true }));
  // a dialog keeps the keyboard, also when the button you pressed is gone
  if (X.U.modal && !document.getElementById('modal').contains(document.activeElement)) document.getElementById('sheet')?.focus({ preventScroll: true });
  settleInfo();
}
// The painted picture needs WebGL2 and one library from a public server. Without them the first, flat picture still works.
export const G = { on: true, easel: null, hang: null, scene: null };
const canPaint = () => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const ok = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g.getExtension('WEBGL_lose_context')?.loseContext(); return ok; } catch { return false; } };
export async function openStudio() {
  const plain = why => { if (!G.on) return; console.warn('Plain picture:', why); G.on = false; G.easel = null; X.stage = null; sceneKey = ''; const c = document.getElementById('paint'); if (c) c.replaceWith(Object.assign(document.createElement('canvas'), { id: 'paint', ariaHidden: 'true' })); render(); };
  if (/[?&]plain/.test(location.search) || !canPaint()) return plain('no WebGL2');
  try { const m = await Promise.race([import('./gouache/easel.js'), new Promise((_, no) => setTimeout(() => no(new Error('slow network')), 15000))]); if (!G.on) return; G.easel = new m.Easel(); G.hang = m.hang; G.scene = m.hangScene; G.easel.onlost = () => plain('context lost'); G.easel.fail = e => plain(e.message); render(); } catch (e) { plain(e.message); }
}
let sceneKey = '';
export function drawScene() {
  const { s, U } = X, pic = document.getElementById('pic'); if (!pic) return;
  const tall = window.innerWidth < 720, box = document.getElementById('scene'), rt = window.innerWidth >= 1060 ? (window.innerHeight - (s.phase === 'winter' ? 126 : 66) - 34) / Math.max(1, box.clientWidth) : 0, ratio = rt > 0.64 ? Math.round(rt * 50) / 50 : 0, fr = U.modal?.type === 'frost' ? { lit: U.modal.lit || [] } : null, key = [tall, ratio, G.on, s.siteId].join('|');
  const L = G.on ? hillside(s, tall, ratio) : layout(tall, ratio), out = overlay(s, L, { sel: U.sel, evening: U.evening }), el = document.getElementById('paint');
  if (key !== sceneKey || !pic.hasAttribute('viewBox')) { sceneKey = key; pic.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`); }
  for (const k in out) put('g-' + k, out[k]);
  if (G.on) { if (!G.easel) return; if (el !== G.easel.el) { G.easel.el.removeAttribute('data-live'); el.replaceWith(G.easel.el); } X.stage = G.easel; } else if (X.stage?.el !== el) X.stage = new Stage(el); X.stage.set(s, L, { sel: U.sel, frost: fr, evening: !!U.evening, pets: petsIn(s, L), tomte: tomteSpot(s, L, !!U.evening) });
}
// other pages can hang a living picture too: a canvas with data-live, and a recipe here
export const LIVE = {};
function mount() { for (let c of document.querySelectorAll('canvas[data-live]')) { const o = LIVE[c.dataset.live]?.(c.dataset.v); if (!o) continue;
  if (o.run) { o.run(c); continue; } if (o.scene) { if (G.on && G.easel) G.scene(c, o.scene, o.W, o.H, o.build, { slot: c.dataset.live + o.W }); continue; }
  if (G.on) { if (!G.easel) continue; if (c.dataset.live !== 'title') { G.hang(c, o.s, o.L, o.o); continue; } if (c !== G.easel.el) { Object.assign(G.easel.el.dataset, { live: 'title' }); c.replaceWith(G.easel.el); } G.easel.set(o.s, o.L, o.o || {}); continue; }
  c.stage ??= new Stage(c); c.stage.set(o.s, o.L, o.o || {}); } }
function header() {
  const { s } = X, season = s.phase === 'season', d = season && s.week >= 0 ? Sim.dateOf(s).label : { season: 'Early April', cellar: ['October', 'November', 'December'][Math.min(2, ...s.lots.filter(l => l.f.stage < 3).map(l => l.f.stage))], winter: 'Winter' }[s.phase];
  const st = (ic, v, label, id = '') => `<li id="${id}"><button type="button" class="stat" ${attr('stat', label)} id="st-${ic}" aria-label="${label}: ${String(v).replace(/<[^>]+>/g, '')}">${icon(ic)}<b>${v}</b></button></li>`;
  return `<div class="who"><b>${esc(s.name)}</b><span>${d} ${s.phase === 'winter' ? `before ${Sim.calendar(s)}` : Sim.calendar(s)}${s.road ? `. Stop ${s.road.stop + 1} of 6` : s.year <= R.years ? `, year ${s.year} of ${R.years}` : ''}</span></div>
  <ul class="stats">${st('coin', kr(s.money), 'Money')}${season ? st('hand', s.hands, 'Hands') : ''}${s.phase === 'winter' && s.year > 1 ? st('sun', s.saleDays, 'Selling days') : ''}${st('soil', Math.round(s.soil), 'Living soil')}${st('star', Math.round(s.rep), 'Reputation')}</ul>
  <div class="tools">${btn('', 'saves', undefined, { ic: 'save', cls: 'round', id: 'sv' }).replace('<button', '<button aria-label="Saved game and save code"')}${btn('', 'sound', undefined, { ic: ['mute', 'sound', 'note'][getMode()], cls: 'round', id: 'snd' }).replace('<button', `<button aria-label="${['Sound is off', 'Sound is on', 'Sound is on, and the birds outside'][getMode()]}"`)}${btn('', 'book', undefined, { ic: X.U.view === 'book' ? 'close' : 'book', cls: 'round', id: 'bk' }).replace('<button', `<button aria-label="${X.U.view === 'book' ? 'Close the field book' : 'Field book'}"`)}</div>`;
}
function nav() {
  const { s, U } = X, lots = s.lots.filter(l => !l.done).length, stock = s.cuvees.reduce((a, w) => a + w.bottles, 0);
  return [['field', 'leaf', 'Vineyard', 0], ['cellar', 'bottle', 'Cellar', lots], ['sell', 'heart', 'Sell', stock && s.saleDays ? s.saleDays : 0], ...(s.road ? [['road', 'star', 'The road', 0]] : [['shop', 'coin', 'Shop', 0]]), ['book', 'book', 'Field book', 0]]
    .map(([v, ic, t, n]) => `<button type="button" id="nav-${v}" ${attr('go', v)} ${U.view === v ? 'aria-current="page"' : ''}>${icon(ic)}<span>${t}</span>${n ? `<em>${n}</em>` : ''}</button>`).join('');
}

// ---------- modals ----------
export function open(type, data = {}) { X.U.modal = { type, ...data }; X.U.fresh = true; X.U.toast = null; render(); }
export function close() { X.U.modal = null; render(); }
let lastFocus = null;
function drawModal() {
  const m = X.U.modal, w = document.getElementById('modal'); document.getElementById('app').inert = !!m;
  if (!m) { if (!w.hidden) { w.hidden = true; w.innerHTML = ''; delete last.sheet; document.body.classList.remove('locked'); document.getElementById(lastFocus)?.focus({ preventScroll: true }); } return; }
  const v = M[m.type](m);
  if (w.hidden) { lastFocus = document.activeElement?.id; w.hidden = false; document.body.classList.add('locked'); }
  if (X.U.fresh || !document.getElementById('sheet')) { w.innerHTML = '<div id="sheet" role="dialog" aria-modal="true" tabindex="-1"></div>'; delete last.sheet; }
  const sh = document.getElementById('sheet'); sh.className = 'sheet ' + (v.cls || ''); sh.setAttribute('aria-label', v.say || v.title || 'Dialog');
  const y0 = X.U.fresh ? 0 : sh.querySelector('.say2')?.scrollTop || 0;
  put('sheet', `${v.art ? `<div class="art">${v.art}</div>` : ''}${v.x === false ? '' : btn('', 'close', undefined, { ic: 'close', cls: 'round x', id: 'mclose' }).replace('<button', '<button aria-label="Close"')}<div class="in">${v.title ? `<h2>${v.title}</h2>` : ''}${v.body}</div>`);
  const box = y0 && sh.querySelector('.say2'); if (box) box.scrollTop = y0; // on a wide page the words scroll by themselves, and a redraw must not move them
  if (X.U.fresh) { X.U.fresh = false; sh.focus({ preventScroll: true }); }
}
let tt;
export function say(text, ic = '') { X.U.toast = { text, ic }; clearTimeout(tt); tt = setTimeout(() => { X.U.toast = null; render(); }, 2600 + text.length * 42); render(); }

// ---------- saving ----------
// two games side by side: your own vineyard, and the journey
const KEY = { farm: 'vildjast.v1', road: 'vildjast.road' }; export const slot = s => (s?.road ? 'road' : 'farm');
export const snapshot = () => (X.s ? { s: X.s, view: X.U.view, at: Date.now() } : {});
const cloud = { farm: null, road: null }, dirty = {}, busy = {};
export function save() {
  if (!X.s) return; try { localStorage.setItem(KEY[slot(X.s)], JSON.stringify(snapshot())); } catch { /* private mode */ }
  const k = slot(X.s); dirty[k] = snapshot(); flush(k);
}
async function flush(k) { if (!cloud[k] || busy[k] || !dirty[k]) return; busy[k] = true; const d = dirty[k]; dirty[k] = null; try { await cloud[k](d); } catch { /* the local copy is still there */ } setTimeout(() => { busy[k] = false; flush(k); }, 4000); }
export const setCloud = (k, f) => { cloud[k] = f; };
export function load(k = 'farm') { try { return JSON.parse(localStorage.getItem(KEY[k]) || 'null'); } catch { return null; } }
export function adopt(d) { if (d?.s?.v === 1) { X.s = d.s; recall(X.s); return true; } return false; }

// ---------- input ----------
export function act(name, v, el) { if (el?.getAttribute('aria-disabled') === 'true') { sfx('tap'); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); return; } if (!A[name]) return; A[name](v, el); if (X.s?.talk && !X.U.modal) delete X.s.talk; render(); save(); }
// the page is redrawn between the two halves of a double click, and the second half must not answer the next question
const ONCE = new Set(['visit', 'pour', 'more', 'line', 'skip', 'offer', 'accept', 'move', 'leave', 'bye', 'usual']); let lastOnce = -1e9;
export function listen() {
  listenInfo();
  document.addEventListener('click', ev => { const el = ev.target.closest('[data-a]'); if (el) { if (ev.isTrusted && ONCE.has(el.dataset.a) && el.getAttribute('aria-disabled') !== 'true') { const n = performance.now(); if (n - lastOnce < 450) return; lastOnce = n; } act(el.dataset.a, el.dataset.v, el); return; } if (ev.target.id === 'modal' && document.getElementById('mclose')) act('close'); });
  document.addEventListener('keydown', ev => {
    const el = ev.target;
    if ((ev.key === 'Enter' || ev.key === ' ') && el.getAttribute?.('role') === 'button' && el.dataset.a) { ev.preventDefault(); act(el.dataset.a, el.dataset.v, el); }
    if (ev.key === 'Enter' && el.dataset?.go && (ev.metaKey || ev.ctrlKey || el.tagName === 'INPUT') && !ev.isComposing) { ev.preventDefault(); act(el.dataset.go, undefined, el); }
    if (ev.key === 'Escape' && X.U.modal && document.getElementById('mclose')) act('close');
    if (ev.key === 'Tab' && X.U.modal) { const f = [...document.querySelectorAll('#sheet button:not([hidden]),#sheet input,#sheet a,#sheet textarea')]; if (!f.length) return; if (ev.shiftKey && (el === f[0] || el.id === 'sheet')) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && el === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); } }
  });
  document.addEventListener('input', ev => { const k = ev.target.dataset?.i; if (k && IN[k]) IN[k](ev.target.value, ev.target.dataset.v, ev.target); });
  document.addEventListener('change', ev => { if (ev.target.dataset?.i) save(); });
  const mq = matchMedia('(prefers-color-scheme:dark)'), dusk = () => { if (X.U.screen === 'title') render(); }; mq.addEventListener?.('change', dusk); new MutationObserver(dusk).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 120); });
}
Object.assign(A, {
  close: () => { X.U.modal = null; }, go: v => { sfx('page'); X.turned?.(); X.U.view = v; scrollTo(0, 0); }, book: () => { sfx('page'); X.turned?.(); X.U.view = X.U.view === 'book' ? 'field' : 'book'; scrollTo(0, 0); },
  sound: () => { setMode((getMode() + 1) % 3); sfx('tap'); try { localStorage.setItem('vildjast.sound', getMode()); } catch { /* fine */ } last.top = ''; },
  stat: v => say({ Money: X.s.road ? 'What is in the glove compartment. Parcels, petrol and people cost more the further you get.' : `Next winter costs ${kr(R.money.yearly + R.money.perBlock * X.s.blocks.filter(b => b.grape).length)}: lease, insurance and upkeep of your vines.${X.s.loan ? ` You owe the bank ${kr(X.s.loan)}.` : ''}`, Hands: X.s.jobs?.ch > 3 ? `Days of work you have left. In harvest you get ${R.hands.perWeek + (X.s.kit.apprentice ? R.hands.apprentice : 0)} a week and can save up to ${R.hands.cap}.` : `Days of extra work for this chapter. Unused ones carry over, up to ${R.chapter.carry}.`, 'Living soil': 'Worms, fungi and roots. It holds water, feeds wild yeast, adds depth to the wine and brings animals. Sulphur and bare earth wear it down.', Reputation: 'How far your name travels. It opens doors and raises prices.', 'Selling days': 'Every trip costs a day. People who come to you cost nothing.' }[v]),
});

// ---------- what to expect from a place: run the real weather 80 times ----------
const memo = {};
export function outlook(siteId) {
  if (memo[siteId]) return memo[siteId];
  const g = [], rain = [], ripe = Object.fromEntries(grapesOf(siteId).map(k => [k, 0])); let frost = 0;
  for (let i = 0; i < 80; i++) { const w = Sim.makeWeather({ seed: 'outlook' + i, year: 1, siteId, week: 0 }).weeks; let sum = 0, hit = false, rr = 0; for (const x of w) { sum += x.gdd; rr += x.rain; if (sum > 26 && sum < 340 && x.night - 0.3 < R.frost.hurtsBelow) hit = true; } g.push(sum); rain.push(rr); if (hit) frost++; for (const k in ripe) if (Sim.wouldRipen(w, k) >= R.ripening.dry) ripe[k]++; }
  g.sort((a, b) => a - b);
  return (memo[siteId] = { g, ripe, mid: Math.round(g[40] / 5) * 5, lo: Math.round(g[8] / 10) * 10, hi: Math.round(g[71] / 10) * 10, frost: Math.round(frost / 8), rain: Math.round(rain.reduce((a, b) => a + b, 0) / 80 / 10) * 10 });
}
export const ripens = (siteId, grape) => Math.round(outlook(siteId).ripe[grape] / 8);
export const newSeed = () => { const r = stream(Date.now(), Math.random()), a = 'bcdfghjklmnprstv', b = 'aeiouy'; return [0, 1, 2].map(() => a[r.int(0, 15)] + b[r.int(0, 5)]).join('') + r.int(10, 99); };
export { SITES, GRAPES };
