// The view on a card: the painting to the edge of a white border, the name of the farm, and a stamp.
import { SITES } from './world.js';
import { bunchUrl } from './art.js';
const TAU = Math.PI * 2, INK = '#2a1526', load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
// the stamp takes its ground from the grape: dark ones on straw, pale ones on dusk
const GROUND = { rondo: '#e9c65a', nova: '#e9c65a', cortis: '#e9c65a', pinot: '#e9c65a', souvignier: '#3f6f73' };
export async function postcard(s, st, date) {
  const id = s.blocks.find(b => b.grape && !b.sold)?.grape || 'solaris', [pic] = await Promise.all([bunchUrl(id).then(u => (u ? load(u) : null)), ...['64px Caprasimo', '700 40px Caveat'].map(f => document.fonts.load(f).catch(() => {}))]);
  const src = st.el, W = 1500, B = 54, foot = 236, w = W - B * 2, tall = src.height > src.width, h = Math.round(Math.min(tall ? 1390 : w * src.height / src.width, 1290)), H = B + h + foot, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(B, B, w, h); g.clip(); const k = Math.max(w / src.width, h / src.height); g.imageSmoothingQuality = 'high'; g.drawImage(src, B + (w - src.width * k) / 2, B + (h - src.height * k) * 0.7, src.width * k, src.height * k); g.restore();
  // the name, as large as it can be
  const site = SITES.find(q => q.id === s.siteId); g.fillStyle = INK; g.textAlign = 'left'; let size = 104; do { g.font = `400 ${size}px Caprasimo,Fraunces,serif`; size -= 4; } while (g.measureText(s.name).width > 1080 && size > 34); g.fillText(s.name, B, B + h + 116); g.font = '700 50px Caveat,cursive'; g.fillText(`${site.name}, ${date}`, B + 4, B + h + 184);
  // the stamp sits half on the painting
  const sw = 206, sh = 262, sx = W - B - sw - 30, sy = B + h - 96, n = 11, m = Math.round(n * sh / sw); g.save(); g.translate(sx + sw / 2, sy + sh / 2); g.rotate(0.035); g.translate(-sw / 2, -sh / 2); g.shadowColor = 'rgba(30,12,28,.34)'; g.shadowBlur = 16; g.shadowOffsetY = 6; g.fillStyle = '#fdfdfb'; g.beginPath(); g.moveTo(0, 0);
  const side = (x, y, dx, dy, q) => { const r = Math.hypot(dx, dy) / q * 0.27, a = Math.atan2(dy, dx); for (let i = 0; i < q; i++) { const X = x + dx * (i + 0.5) / q, Y = y + dy * (i + 0.5) / q; g.arc(X, Y, r, a + Math.PI, a, true); } g.lineTo(x + dx, y + dy); }; side(0, 0, sw, 0, n); side(sw, 0, 0, sh, m); side(sw, sh, -sw, 0, n); side(0, sh, 0, -sh, m); g.closePath(); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = GROUND[id] || '#4a3a6e'; g.fillRect(16, 16, sw - 32, sh - 32); if (pic) { const q = 1.02 * (sh - 60) / pic.height; g.drawImage(pic, sw / 2 - pic.width * q / 2, 40, pic.width * q, pic.height * q); } g.fillStyle = GROUND[id] === '#e9c65a' ? INK : '#fdfdfb'; g.font = '400 30px Caprasimo,Fraunces,serif'; g.textAlign = 'left'; g.fillText('7 kr', 26, 50); g.restore();
  // postmark
  g.save(); g.translate(sx - 22, sy + sh * 0.68); g.rotate(-0.2); g.strokeStyle = g.fillStyle = 'rgba(42,21,38,.62)'; g.lineWidth = 3.4; for (const R of [62, 45]) { g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); } g.textAlign = 'center'; g.font = '400 17px Caprasimo,Fraunces,serif'; g.fillText('VILDJÄST', 0, -3); g.font = '400 24px Caprasimo,Fraunces,serif'; g.fillText(String(date).slice(-4), 0, 22); for (let i = 0; i < 5; i++) { const y = -28 + i * 14; g.beginPath(); g.moveTo(68, y); g.bezierCurveTo(98, y - 13, 122, y + 13, 152, y); g.bezierCurveTo(182, y - 13, 206, y + 13, 232, y); g.stroke(); } g.restore();
  return c.toDataURL('image/jpeg', 0.9);
}
