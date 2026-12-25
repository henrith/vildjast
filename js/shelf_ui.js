// The shelf: every vintage as a rack of bottle ends, what is left, and what is gone. And the short list you take along when you sell.
import { X, attr, starRow, esc } from './app.js';
import { TYPES } from './wines.js';
import { stars } from './cellar.js';
import { bottleArt, wineColour } from './art.js';
import { teach } from './info.js';

const CASE = 12, made = w => Math.max(w.made ?? 0, w.bottles), sum = (a, f) => a.reduce((n, x) => n + f(x), 0), num = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const bottles = n => `${num(n)} ${n === 1 ? 'bottle' : 'bottles'}`;
// one bottle end is a case of twelve. Whatever is left shows at least one
const ends = w => { const all = Math.max(1, Math.ceil(made(w) / CASE)), full = Math.min(all, Math.ceil(w.bottles / CASE)); return [full, all - full]; };
const dots = (n, cls = '') => `<i${cls ? ` class="${cls}"` : ''}></i>`.repeat(n);
const face = w => bottleArt({ type: w.type, colour: wineColour(w.p), label: w.label, name: w.name, year: w.year, grape: w.grapes[0][0], cls: 'mini' });
const byYear = list => { const y = {}; for (const w of list) (y[w.year] ??= []).push(w); return Object.entries(y).map(([k, l]) => [+k, l.sort((a, b) => b.score - a.score)]).sort((a, b) => b[0] - a[0]); };
export const leftOf = w => `<span class="lefts" role="img" aria-label="${w.bottles} of ${made(w)} bottles left"><span class="rack" style="--c:${wineColour(w.p)}">${ends(w).map((n, i) => dots(n, i ? 'o' : '')).join('')}</span><span aria-hidden="true">${w.bottles ? `<b>${num(w.bottles)}</b> of ${num(made(w))} left` : `all ${num(made(w))} gone`}</span></span>`;
const points = w => `<span class="pts2"><b>${w.score}</b> points ${starRow(stars(w.score))}</span>`;

// pointing at a bottle end says which wine it is
teach('peek', id => { const w = X.s?.cuvees.find(x => x.id === id); return w && { label: w.name, html: `<h3>${esc(w.name)} ${w.year}</h3><p>${TYPES[w.type]}, ${w.score} points. ${w.bottles ? `${num(w.bottles)} of ${bottles(made(w))} left.` : `All ${bottles(made(w))} are gone.`}</p>` }; });

const KEY = more => `<p class="fine key"><span><span class="rack" aria-hidden="true"><i></i></span>A case of twelve, still here</span><span><span class="rack" aria-hidden="true"><i class="o"></i></span>A case that is gone</span>${more}</p>`;
function racks(all) {
  const years = byYear(all), first = Math.min(...years.map(y => y[0])), last = Math.max(...years.map(y => y[0])), of = Object.fromEntries(years);
  const seg = (w, n, cls) => (n ? `<span class="seg" style="--c:${wineColour(w.p)}" ${attr('wine', w.id)} data-peek="${w.id}">${dots(n, cls)}</span>` : '');
  return `<div class="years"><ul>${Array.from({ length: last - first + 1 }, (_, i) => last - i).map(y => {
    const l = of[y]; if (!l) return `<li><b>${y}</b><p class="fine">Nothing bottled</p></li>`;
    const left = sum(l, w => w.bottles), n = sum(l, made), avg = Math.round(sum(l, w => w.score * made(w)) / Math.max(1, n));
    return `<li><b>${y}</b><div class="rack" role="img" aria-label="${y}: ${left} of ${n} bottles left, from ${l.length} ${l.length === 1 ? 'wine' : 'wines'}">${l.map(w => seg(w, ends(w)[0])).join('')}${l.map(w => seg(w, ends(w)[1], 'o')).join('')}</div><p>${left ? `<b>${num(left)}</b> of ${num(n)} left` : `<span>all ${num(n)} gone</span>`}<span class="pts2"><b>${avg}</b> points ${starRow(stars(avg))}</span></p></li>`;
  }).join('')}</ul>${KEY('<span>Points are the average bottle of that year</span>')}</div>`;
}
export function shelf() {
  const all = X.s.cuvees; if (!all.length) return '';
  const here = all.filter(w => w.bottles > 0), gone = all.filter(w => !w.bottles), years = new Set(all.map(w => w.year)).size;
  const card = w => `<li><button type="button" id="w-${w.id}" ${attr('wine', w.id)}>${face(w)}<span><strong>${esc(w.name)}</strong><span class="ty">${TYPES[w.type]}</span>${points(w)}${leftOf(w)}</span></button></li>`;
  const row = w => `<li><button type="button" id="w-${w.id}" ${attr('wine', w.id)}>${face(w)}<span><strong>${esc(w.name)}</strong><span class="ty">${TYPES[w.type]}, ${bottles(made(w))}</span>${points(w)}</span></button></li>`;
  const group = (list, f, cls) => `<div class="vints ${cls}">${byYear(list).map(([y, l]) => `<section><h3>${y}</h3><ul>${l.map(f).join('')}</ul></section>`).join('')}</div>`;
  return `${years > 1 ? `<h2 class="gap">Year by year</h2>${racks(all)}` : ''}
  ${here.length ? `<h2 class="gap">Still here <small>${bottles(sum(here, w => w.bottles))}, ${here.length} ${here.length === 1 ? 'wine' : 'wines'}</small></h2>${years > 1 ? '' : KEY('')}${group(here, card, '')}` : ''}
  ${gone.length ? `<h2 class="gap">Gone <small>${bottles(sum(gone, made))}, ${gone.length} ${gone.length === 1 ? 'wine' : 'wines'}</small></h2>${group(gone, row, 'gone')}` : ''}`;
}
// just the names and how many. Newest first
export function stockList() {
  const l = byYear(X.s.cuvees.filter(w => w.bottles > 0)).flatMap(y => y[1]); if (!l.length) return '';
  return `<section class="stock" aria-label="What you have left"><h2>What you have left</h2><ul>${l.map(w => `<li><button type="button" id="sl-${w.id}" ${attr('wine', w.id)}><i style="--c:${wineColour(w.p)}"></i><span>${esc(w.name)} <small>${w.year}</small></span><b>${num(w.bottles)}</b></button></li>`).join('')}</ul></section>`;
}
