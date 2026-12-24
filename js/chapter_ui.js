// The chapter board: what is coming, who needs what, and a big button that lets the weeks roll past.
import { X, A, V, btn, hands, icon, esc, kr, say, render, save, info } from './app.js';
import { R, clamp } from './rules.js';
import { GRAPES } from './world.js';
import * as Sim from './sim.js';
import * as Ch from './chapters.js';
import { stylesOf, STYLES, windowOf, canStyle } from './cellar.js';
import { bunch, vineNow, portrait } from './art.js';
import { tip, NEWS } from './notes.js';
import { sfx } from './audio.js';
import { aims } from './road_ui.js';
import { guide, resumeModals, blockCard, SKYW, deg } from './field.js';

const host = s => X.host?.(s) || { who: guide(s), tip: null };
const JIC = { dm: 'willow', pm: 'milk', leaf: 'leaf', mulch: 'straw', water: 'drop', own: 'hand' }, BIC = { willow: 'willow', horsetail: 'cup', whey: 'milk', sulphur: 'sulphur', copper: 'copper' };
const cap = t => t.replace(/^./, c => c.toUpperCase()), list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

// ---------- what the chapter did ----------
const rainWord = (mm, w) => { const n = mm / Math.max(1, w); return n < 7 ? 'dry' : n < 15 ? 'fair' : n < 22 ? 'wet' : 'very wet'; };
function report(s) {
  const l = s.jobs.last; if (!l) return ''; const w = Math.max(1, l.to - l.from), out = [`${w} weeks, ${l.rain} mm of rain. ${cap(rainWord(l.rain, w))}.`];
  const name = b => R.spray[b]?.label.toLowerCase(), sp = [l.on.dm, l.on.pm].filter(Boolean).map(name);
  if (l.spray) out.push(`${l.spray} ${l.spray === 1 ? 'round' : 'rounds'} of ${list([...new Set(sp)])}, ${kr(l.cost)}.`); else if (sp.length) out.push('The watch had nothing to do.');
  for (const [k, n, job] of [['dm', 'Downy mildew', 'dm'], ['pm', 'Powdery mildew', 'pm']]) if (l[k] > 9 || l.on[job]) out.push(l[k] < 10 ? `${n} never got a foothold.` : l[k] < 25 ? `${n} reached ${l[k]} % in the worst block.` : `${n} got loose, ${l[k]} % in the worst block.`);
  if (l.on.leaf) out.push(l.leaf ? `The leaves were opened ${l.leaf === 1 ? 'once' : l.leaf === 2 ? 'twice' : l.leaf + ' times'}.` : 'The leaves never closed up.');
  if (l.water) out.push(`${l.water} ${l.water === 1 ? 'block' : 'blocks'} got a long drink.`);
  if (l.hail) out.push(`Hail took about ${Math.round(l.hail * 100)} % of the crop.`);
  return `<div class="card rep"><h3>${Ch.CHAPTERS[l.ch].name}, done</h3><ul>${out.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}

// ---------- the board ----------
const WET = ['Drier than usual', 'Normal rain', 'Wetter than usual'], WARM = ['Cooler than usual', 'Normal warmth', 'Warmer than usual'], LEVEL = ['Low risk', 'Some risk', 'High risk'];
function sky(s, v) {
  return `<div class="skyrow"><div>${icon(['sun', 'cloud', 'rain'][v.wet])}<b>${WET[v.wet]}</b></div><div>${icon(['flake', 'cloud', 'sun'][v.warm])}<b>${WARM[v.warm]}</b></div>${s.jobs.ch === 0 || (s.jobs.ch === 1 && v.cold) ? `<div class="${v.cold ? 'cold' : ''}">${icon('flake')}<b>${v.cold ? `${v.cold} frost ${v.cold === 1 ? 'night' : 'nights'} likely` : 'Frost unlikely'}</b></div>` : ''}</div><p class="fine">The forecast for about ${v.weeks} weeks, right about ${Math.round(v.sure / 10)} times in 10.${s.kit.station || s.perk?.sky ? '' : ' A weather station makes it sharper.'}</p>`;
}
function why(s, k, v) {
  const g = (r, unit = '%') => `${r[1]} could reach ${r[0]} ${unit}`, h = s.jobs.ch === 0 ? 'bud' : 'crop';
  if (k === 'dm') { const n = Ch.level('dm', v.risk.dm[0]); return [n, n ? `${g(v.risk.dm)} without it.` : 'Your grapes and this forecast hold it off by themselves.']; }
  if (k === 'pm') { const n = Ch.level('pm', v.risk.pm[0]); return [n, n ? `${g(v.risk.pm)} without it.` : 'Not much to fear in this stretch.']; }
  if (k === 'leaf') { const n = Ch.level('leaf', v.risk.leaf[0]); return [n, n ? `${v.risk.leaf[1]} would close up, ${v.risk.leaf[0]} % leaves. Best is ${R.canopy.idealLow} to ${R.canopy.idealHigh}.` : 'The leaves will stay open on their own.']; }
  if (k === 'water' || k === 'mulch') { const n = Ch.level('dry', v.risk.dry[0]); return [n, n ? `${v.risk.dry[1]} would dry out, down to ${v.risk.dry[0]} % water.` : k === 'mulch' ? 'Water is no worry. The worms would still like it.' : 'The ground holds enough.']; }
  return [-1, ''];
}
function jobCard(s, k, v) {
  const j = Ch.jobOf(s, k), on = s.jobs.on[k], c = Ch.costOf(s, k), [n, text] = why(s, k, v), left = s.hands - Ch.planned(s).hands, off = !on && c.hands > left;
  return `<li class="job ${on ? 'on' : ''}"><button type="button" id="job-${k}" data-a="job" data-v="${k}" aria-pressed="${!!on}" ${off ? 'aria-disabled="true"' : ''}>${icon(k === 'own' ? j.ic || 'hand' : JIC[k])}<span><b>${j.name}</b>${j.line ? `<span>${j.line}</span>` : ''}${text ? `<small class="r${n}">${n >= 0 && k !== 'mulch' ? `<i></i>${k === 'leaf' ? ['Open', 'Dense', 'Jungle'][n] : k === 'water' ? ['Moist', 'Dry', 'Parched'][n] : LEVEL[n]}. ` : ''}${text}</small>` : ''}</span><em>${off ? 'No hands left' : `${hands(c.hands)}${c.money ? `<br>${kr(c.money)}` : ''}`}</em></button>${on && j.brew ? `<div class="brews" role="group" aria-label="What to spray">${Ch.brewsOf(s, k).map(b => `<button type="button" id="br-${k}-${b}" data-a="brew" data-v="${k}:${b}" aria-pressed="${on === b}" title="${esc(R.spray[b].note)}">${icon(BIC[b])}${R.spray[b].label}<small>${kr(R.spray[b].cost)} a block</small></button>`).join('')}</div><p class="fine brew">${R.spray[on].note}</p>` : ''}</li>`;
}
function board(s) {
  const j = s.jobs, ch = Ch.CHAPTERS[j.ch], v = Ch.ahead(s), p = Ch.planned(s);
  return `<div class="card board"><div class="pips" aria-hidden="true">${Ch.CHAPTERS.map((_, i) => `<i class="${i < j.ch ? 'done' : i === j.ch ? 'on' : ''}"></i>`).join('')}</div><h2>${ch.name}</h2><p>${ch.line} It lasts until ${ch.until}.</p>${sky(s, v)}
  <h4>What do the vines need?${info('spray')}</h4><ul class="jobs">${Ch.jobsFor(s).map(k => jobCard(s, k, v)).join('')}</ul><p class="fine">${hands(s.hands - p.hands)} left of ${s.hands}. Up to ${R.chapter.carry} carry over, and frost, visitors and other surprises often ask for one.</p></div>`;
}
const news = s => [...new Set((s.news || []).map(n => { const g = n.b !== undefined ? GRAPES[s.blocks[n.b].grape].name : ''; return NEWS[n.t](g, n); }))];
function rolling(s) { const x = s.weather[Math.max(0, s.week)], t = s.jobs.tally, ch = Ch.CHAPTERS[s.jobs.ch]; return `<div class="card board"><h2>${ch.name}</h2><div class="roll"><b>${s.week < 0 ? 'Off we go' : Sim.dateOf(s).label}</b><span>${icon(SKYW[x.sky][0])}${deg(x.temp)}, ${x.rain} mm</span></div><ul class="seen">${news(s).map(n => `<li class="new">${esc(n)}</li>`).join('')}${t.spray ? `<li>${t.spray} ${t.spray === 1 ? 'round' : 'rounds'} of spraying so far</li>` : ''}${t.leaf ? '<li>Leaves pulled, wind let in</li>' : ''}</ul></div>`; }

// ---------- harvest, week by week ----------
const SHORT = { fresh: 'a fresh white', orange: 'an orange wine', petnat: 'pét-nat', sweet: 'a late harvest', rose: 'rosé', light: 'a light red', classic: 'a classic red', straw: 'straw wine', skins: 'months on the skins', botte: 'the big cask', trad: 'bubbles in the bottle', noble: 'noble rot' };
export const styleName = k => SHORT[k] || STYLES[k].name.toLowerCase();
export const stylesFor = (s, b) => stylesOf(s, b.grape);
export function rightNow(s, b) { return stylesFor(s, b).filter(k => { const [lo, hi] = windowOf(k); return b.ripe >= lo && b.ripe <= hi && !canStyle({ grape: b.grape, oe: Math.round(b.oe), rot: b.bo / 100 * 0.12, rot0: b.bo / 100 }, k); }); }
function rows(s) {
  return `<ul class="rows pickrows">${Ch.crop(s).concat(s.blocks.filter(b => b.grape && b.picked)).map(b => { const g = GRAPES[b.grape]; if (b.picked) return `<li><button type="button" id="ov${b.id}" data-a="block" data-v="${b.id}" class="dim">${bunch(b.grape, vineNow(b))}<span><b>${g.name}</b>Picked</span>${icon('check')}</button></li>`;
    const ok = Sim.readyToPick(b), now = rightNow(s, b), w = Sim.ifYouWait(s, b);
    return `<li><button type="button" id="ov${b.id}" ${ok ? `data-a="harvest"` : 'data-a="block"'} data-v="${b.id}">${bunch(b.grape, vineNow(b))}<span><b>${g.name}</b>${!ok ? Sim.stageWord(b) : now.length ? `<span class="ok">Right for ${list(now.slice(0, 2).map(styleName))}</span>` : b.ripe > 1.25 ? 'Hanging late' : 'Between two styles'}<small>${ok ? `${Math.round(b.oe)} °Oe, ${b.ta.toFixed(1)} g/l, rot ${Math.round(b.bo)} %${w && w.rot > 4 ? `, <u>rot +${w.rot} in a week</u>` : ''}` : ''}</small></span>${ok ? '<em>Taste</em>' : ''}</button></li>`; }).join('')}</ul>`;
}
function harvest(s) {
  const f = [1, 2].map(i => Sim.forecast(s, i)).filter(Boolean), n = Ch.jobHands(s), left = Ch.crop(s).length;
  return `<div class="card board"><div class="pips" aria-hidden="true">${Ch.CHAPTERS.map((_, i) => `<i class="${i < 4 ? 'done' : 'on'}"></i>`).join('')}</div><h2>Harvest, ${Sim.dateOf(s).label}</h2>
  ${f.length ? `<div class="fore">${f.map((x, i) => `<div><b>${i ? 'Week after' : 'Next week'}</b>${icon(SKYW[x.sky][0])}<span>${deg(x.temp)}, ${x.rain} mm</span><small>${x.sure} % sure</small></div>`).join('')}</div>` : ''}
  ${rows(s)}${left ? `<div class="acts">${btn('Clear leaves round the bunches', 'bunches', undefined, { ic: 'leaf', sub: `${hands(n)}, slows the rot`, off: s.hands < n ? 'No hands left' : Ch.crop(s).every(b => b.canopy < 42) ? 'Already open' : '' })}</div>` : '<p>Everything is in. The rows can rest.</p>'}</div>`;
}

// ---------- the dock and the big button ----------
export function seasonDock() {
  const s = X.s; Ch.openChapter(s); const j = s.jobs, H = host(s);
  if (X.U.run || (j.going && j.ch < 4)) return `${innerWidth >= 1060 ? V.time() : ''}${rolling(s)}`;
  const says = `<div class="bubble">${portrait(H.who)}<div>${j.ch > 3 || !j.last ? news(s).map(n => `<p class="new">${esc(n)}</p>`).join('') : ''}<p>${esc(H.tip || tip(s))}</p></div></div>`;
  return `${innerWidth >= 1060 ? V.time() : ''}${j.ch > 3 ? harvest(s) : report(s) + board(s)}${says}${aims(s)}${X.U.sel >= 0 && s.blocks[X.U.sel].grape ? blockCard(s.blocks[X.U.sel]) : ''}`;
}
V.time = () => {
  const s = X.s; Ch.openChapter(s); const j = s.jobs, done = Ch.allIn(s) && !Ch.vines(s).some(Sim.bearing), end = s.week >= R.weeks - 1 || (j.ch > 3 && done);
  if (X.U.run) return `<div class="time"><div class="btn big still"><span>${Ch.CHAPTERS[j.ch].name} is passing</span></div></div>`;
  if (end) return `<div class="time">${btn('Close the season', 'endseason', undefined, { cls: 'big', ic: 'next', sub: done ? 'Everything is picked' : '' })}</div>`;
  if (j.ch > 3) return `<div class="time">${btn('Wait a week', 'week', undefined, { cls: 'big', ic: 'next' })}${btn('Wait for a good moment', 'moment', undefined, { ic: 'skip' })}</div>`;
  if (j.going) return `<div class="time">${btn('Carry on', 'carry', undefined, { cls: 'big', ic: 'next' })}</div>`;
  const p = Ch.planned(s); return `<div class="time">${btn(['Let the spring pass', 'Let it flower', 'Let the summer pass', 'Let them colour'][j.ch], 'chapter', undefined, { cls: 'big', ic: 'next', sub: p.hands ? `${Object.keys(j.on).length} ${Object.keys(j.on).length === 1 ? 'job' : 'jobs'}, ${hands(p.hands)}` : 'Nobody lifts a finger' })}</div>`;
};

let timer = null; const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const halt = () => { clearInterval(timer); timer = null; X.U.run = false; };
function tick() { const s = X.s, r = Ch.week(s); sfx('week'); const x = s.weather[s.week]; if (x?.hail) sfx('hail'); else if (x?.sky === 'pouring' && x.temp > 14) sfx('thunder'); if (r === 'pending') { halt(); sfx(s.pending.type === 'frost' ? 'frost' : 'page'); resumeModals(); } return r; }
const goOn = every => { X.U.run = true; X.U.sel = -1; const step = () => { if (!X.U.run || X.s?.phase !== 'season' || X.U.modal) return halt(); const r = tick(); if (r && (r !== 'week' || every())) { halt(); if (r === 'chapter') { Ch.openChapter(X.s); sfx('good'); if (X.s.jobs.ch < 4 && innerWidth < 1060) scrollTo({ top: 0 }); } } render(); save(); }; step(); if (X.U.run) timer = setInterval(step, calm() ? 60 : 430); };
X.tidy = Ch.openChapter;
// frost and visitors stop the clock; when they are dealt with it starts again by itself
const shut = A.close; A.close = (...a) => { const t = X.U.modal?.type; shut(...a); if ((t === 'happening' || t === 'frost') && X.s?.phase === 'season' && X.s.jobs?.going && X.s.jobs.ch < 4 && Ch.chapterNow(X.s) === X.s.jobs.ch) setTimeout(() => { if (!X.U.modal && !X.U.run && !X.s.pending) { goOn(() => false); render(); } }, 260); };
Object.assign(A, {
  carry: () => goOn(() => false),
  job: k => { const why = Ch.toggle(X.s, k); if (why) return say(why); sfx(X.s.jobs.on[k] ? 'leaf' : 'tap'); },
  brew: v => { const [k, b] = v.split(':'); X.s.jobs.on[k] = b; sfx('tap'); },
  chapter: () => { halt(); Ch.begin(X.s); X.stage?.work?.(X.s.jobs.on.dm || X.s.jobs.on.pm || 'leaf', Ch.vines(X.s)[0]?.id ?? 0); goOn(() => false); },
  week: () => { halt(); Ch.openChapter(X.s); tick(); },
  // roll on until some block steps into, or is about to fall out of, the window of a style, or something goes wrong
  moment: () => { const s = X.s, key = () => Ch.crop(s).map(b => rightNow(s, b).join() + (b.bo > 12 ? '!' : '') + (b.bo > 25 ? '!' : '')).join('|'), was = key(); goOn(() => key() !== was || !Ch.crop(s).length); },
  bunches: () => { const s = X.s, n = Ch.jobHands(s); if (s.hands < n) return; s.hands -= n; for (const b of Ch.crop(s)) if (b.canopy >= 42) Sim.treat(s, b, 'leaf'); sfx('leaf'); say('Snip, snip. The wind finds the bunches.'); },
});
