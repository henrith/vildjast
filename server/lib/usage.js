// How much is said in a day, and when that is worth telling the owner. Only numbers are kept: no words, and no address, only a mark made from it.
import { createHash } from 'node:crypto';

// Somebody who writes every answer themselves through a whole seven-year vineyard says about 110 lines.
export const STEPS = { visitor: [150, 500, 1500], dollars: [5, 20, 50] };
// US dollars per million tokens for Claude Sonnet 5.6, December 2026
const PRICE = { input_tokens: 2, cache_creation_input_tokens: 2.5, cache_read_input_tokens: 0.1, output_tokens: 10 };
export const cost = u => Object.entries(PRICE).reduce((sum, [k, p]) => sum + (Number(u?.[k]) || 0) * p, 0) / 1e6;

const blank = () => ({ lines: 0, dollars: 0, spent: false, who: {} });
const dayOf = t => new Date(t).toISOString().slice(0, 10), top = (steps, n) => steps.filter(x => n >= x).at(-1);
const mark = (day, who) => createHash('sha256').update(day + who).digest('hex').slice(0, 10);

// store: anything with get and set. If it is away for a moment the talk goes on, and only the count suffers
export function makeUsage(store, now = Date.now) {
  let queue = Promise.resolve();
  const read = async day => { try { return { ...blank(), ...(await store.get('day:' + day)) }; } catch { return blank(); } };
  const write = async (who, paid, spent) => {
    const day = dayOf(now()), d = await read(day), m = mark(day, who);
    if (spent) d.spent = true; else { d.lines++; d.dollars += paid; if (m in d.who || Object.keys(d.who).length < 3000) d.who[m] = (d.who[m] || 0) + 1; }
    await store.set('day:' + day, d, { ttl: 3 * 86400 });
  };
  return {
    note: (who, paid = 0, spent = false) => (queue = queue.then(() => write(who, paid, spent)).catch(() => console.error('the count was not saved'))),
    // yesterday comes along, so that nothing falls between two looks around midnight
    report: async () => {
      const days = await Promise.all([0, 1].map(async n => { const day = dayOf(now() - n * 86400e3), d = await read(day), each = Object.values(d.who); return { day, lines: d.lines, visitors: each.length, busiest: Math.max(0, ...each), dollars: +d.dollars.toFixed(2), spent: d.spent }; }));
      return { days, alarms: days.flatMap(alarms) };
    },
  };
}
export function alarms(d) {
  const all = `${d.lines} lines from ${d.visitors} ${d.visitors === 1 ? 'visitor' : 'visitors'}, about ${d.dollars.toFixed(2)} dollars in all on ${d.day}.`, v = top(STEPS.visitor, d.busiest), m = top(STEPS.dollars, d.dollars);
  return [
    v && { title: `Free talk: one visitor said more than ${v} lines on ${d.day}`, text: `One visitor has said ${d.busiest} lines. ${all}` },
    m && { title: `Free talk: more than ${m} dollars on ${d.day}`, text: all },
    d.spent && { title: `Free talk: the spending limit was reached on ${d.day}`, text: `The monthly limit in the Claude Console is used up, so the buyers only hear the written lines. ${all}` },
  ].filter(Boolean);
}
