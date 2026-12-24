// The small i beside a word, and the card it opens. Hover with a mouse, tap on a phone, focus with a keyboard.
import { TERMS } from './nerd.js';
import { esc } from './art.js';

const KEY = 'vildjast.info', mem = { off: false, read: {} };
try { const m = JSON.parse(localStorage.getItem(KEY) || '{}'); mem.off = !!m.off; mem.read = m.read || {}; } catch { /* a private window forgets, and that is fine */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* fine */ } };
export const infoOn = () => !mem.off;
export const readTerm = k => !!mem.read[k];
export function setInfo(on) { mem.off = !on; keep(); if (mem.off) shut(); paintSwitch(); }
const paintSwitch = () => document.body.classList.toggle('noi', mem.off);
// n keeps ids apart when the same word stands twice on a page
export const info = (k, n = '') => `<button type="button" class="i${mem.read[k] ? ' read' : ''}" id="i-${k}${n}" data-info="${k}" aria-label="What is ${esc(TERMS[k].t.replace(/^What /, 'what ').toLowerCase())}?">i</button>`;
export const layers = (k, h = 'h3') => { const t = TERMS[k], g = t.game?.(); return `<${h}>${esc(t.t)}</${h}><p>${esc(t.say)}</p>${g ? `<p class="here"><b>In this game</b>${esc(g)}</p>` : ''}${t.nerd ? `<div class="nerd"><b>For wine nerds</b><p>${esc(t.nerd)}</p><p class="src">${t.src.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(', ')}</p></div>` : ''}`; };

let box = null, from = null, pinned = false, timer = 0;
function shut(back) { clearTimeout(timer); if (!box || box.hidden) return false; box.hidden = true; from?.removeAttribute('aria-expanded'); if (back) from?.focus({ preventScroll: true }); from = null; pinned = false; return true; }
function show(el, pin) {
  clearTimeout(timer); const k = el.dataset.info; if (!TERMS[k]) return;
  if (!box) { box = document.createElement('div'); box.id = 'tip'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.addEventListener('pointerenter', () => clearTimeout(timer)); box.addEventListener('pointerleave', later); document.body.append(box); }
  if (from !== el || box.hidden) { from?.removeAttribute('aria-expanded'); from = el; box.innerHTML = layers(k); box.setAttribute('aria-label', TERMS[k].t); box.hidden = false; box.scrollTop = 0; place(); }
  el.setAttribute('aria-expanded', 'true'); pinned = pin || pinned;
  if (!mem.read[k]) { mem.read[k] = 1; keep(); for (const e of document.querySelectorAll(`.i[data-info="${k}"]`)) e.classList.add('read'); }
}
function later() { if (pinned) return; clearTimeout(timer); timer = setTimeout(() => shut(), 220); }
function place() {
  if (innerWidth < 560) { box.className = 'low'; box.style.cssText = ''; return; }
  box.className = ''; box.style.cssText = ''; const r = from.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, up = r.bottom + 10 + h > innerHeight - 10 && r.top - 10 - h > 10;
  box.style.left = Math.round(Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - 46))) + 'px';
  box.style.top = Math.round(up ? r.top - 10 - h : Math.max(10, Math.min(innerHeight - h - 10, r.bottom + 10))) + 'px';
}
// after the page has been drawn again the button may be a new one with the same id
export function settleInfo() { if (!box || box.hidden) return; if (from?.isConnected) return; const again = from && document.getElementById(from.id); if (again) { from = again; from.setAttribute('aria-expanded', 'true'); if (innerWidth >= 560) place(); } else shut(); }
export function listenInfo() {
  paintSwitch(); const at = ev => ev.target.closest?.('.i[data-info]');
  document.addEventListener('pointerover', ev => { if (ev.pointerType !== 'mouse') return; const el = at(ev); if (!el || el === from) return; clearTimeout(timer); timer = setTimeout(() => { if (el.isConnected) { pinned = false; show(el); } }, 130); });
  document.addEventListener('pointerout', ev => { if (ev.pointerType === 'mouse' && at(ev)) later(); });
  document.addEventListener('focusin', ev => { const el = at(ev); if (el?.matches(':focus-visible')) show(el); else if (box && !box.hidden && !box.contains(ev.target) && !pinned) shut(); });
  // capture, so a tap on the i never reaches a button or a card behind it
  document.addEventListener('click', ev => {
    const el = at(ev); if (el) { ev.stopPropagation(); ev.preventDefault(); if (from === el && !box.hidden && pinned) shut(); else { show(el, true); if (ev.detail === 0) box.focus({ preventScroll: true }); } return; }
    if (box && !box.hidden && !box.contains(ev.target)) { const low = box.className === 'low'; shut(); if (low && ev.target.id === 'modal') ev.stopPropagation(); }
  }, true);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && shut(true)) { ev.stopPropagation(); ev.preventDefault(); } else if (ev.key === 'Tab' && box?.contains(ev.target)) { const f = [...box.querySelectorAll('a')], i = f.indexOf(ev.target), j = i + (ev.shiftKey ? -1 : 1); ev.stopPropagation(); if (f[j]) return; ev.preventDefault(); shut(true); } }, true);
  addEventListener('scroll', ev => { if (box && !box.hidden && !box.contains(ev.target) && innerWidth >= 560) { const r = from?.getBoundingClientRect(); if (!r || r.bottom < 0 || r.top > innerHeight) shut(); else place(); } }, true);
  addEventListener('resize', () => shut());
}
