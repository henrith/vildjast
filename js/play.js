// The small games. Each one gets a box to itself and runs its own clock, so the page around it never redraws it half way through.
import { X, M, render } from './app.js';
import { paintArt } from './art.js';
import { sfx } from './audio.js';

export const GAMES = {};
// some people want to think. "No hurry" switches off every timer that pushes, in every game, and is remembered
export const calm = { get on() { try { return localStorage.getItem('vildjast.calm') === '1'; } catch { return false; } }, set on(v) { try { localStorage.setItem('vildjast.calm', v ? '1' : '0'); } catch { /* fine */ } } };
M.game = m => ({ title: '', cls: `wide game g-${m.game}`, say: m.say || 'A small game', x: false, body: `<div id="play" data-g="${m.game}" class="play"></div>` });

export class Table {
  constructor(el, m) {
    this.el = el; this.m = m; this.on = {}; this.keys = {}; this.t = 0; this.mark = 0;
    el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || !el.contains(b)) return; if (b.getAttribute('aria-disabled') === 'true') { sfx('tap'); return; } this.on[b.dataset.k]?.(b.dataset.v, b, e); });
    this.key = e => { if (!el.isConnected) { removeEventListener('keydown', this.key); removeEventListener('keyup', this.key); return; } if (e.target.closest?.('input,textarea')) return; const f = this.keys[e.key === ' ' ? 'Space' : e.key]; if (f && f(e.type === 'keydown', e) !== false) e.preventDefault(); };
    addEventListener('keydown', this.key); addEventListener('keyup', this.key);
  }
  $(q) { return this.el.querySelector(q); }
  all(q) { return [...this.el.querySelectorAll(q)]; }
  html(h, q) { const e = q ? this.$(q) : this.el; if (!e) return; e.innerHTML = h; paintArt(e); if (!q) this.mark++; }
  // f(seconds since last frame, seconds since start) until it says true, the page moves on, or the game does
  loop(f) { const mark = this.mark, t0 = performance.now(); let last = t0; const go = now => { if (!this.el.isConnected || mark !== this.mark) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (f(dt, (now - t0) / 1000) !== true) requestAnimationFrame(go); }; requestAnimationFrame(go); }
  after(ms, f) { const mark = this.mark; setTimeout(() => { if (this.el.isConnected && mark === this.mark) f(); }, ms); }
  focus(q) { this.$(q)?.focus({ preventScroll: true }); }
  end() { X.U.modal = null; render(); }
}
// a plain button inside a game: data-k instead of data-a, so the page itself does not react
export const key = (label, k, v, { cls = '', sub = '', off = false, on, id = '' } = {}) => `<button type="button" class="btn ${cls}"${id ? ` id="${id}"` : ''} data-k="${k}"${v === undefined ? '' : ` data-v="${v}"`}${off ? ' aria-disabled="true"' : ''}${on === undefined ? '' : ` aria-pressed="${!!on}"`}><span>${label}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
export const hurryKey = () => `<button type="button" class="lnk" data-k="calm" aria-pressed="${calm.on}">${calm.on ? 'No hurry is on' : 'I would like no hurry'}</button>`;
X.play = () => { const el = document.getElementById('play'); if (!el || el.dataset.on) return; el.dataset.on = 1; const m = X.U.modal, t = new Table(el, m); t.on.calm = () => { calm.on = !calm.on; sfx('tap'); t.all('[data-k=calm]').forEach(b => { b.textContent = calm.on ? 'No hurry is on' : 'I would like no hurry'; b.setAttribute('aria-pressed', calm.on); }); }; GAMES[el.dataset.g](t, m); };
