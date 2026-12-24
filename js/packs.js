// Small pictures travel together. An artifact holds at most 512 files, so the four moods of a face, or every
// grape of one country, share one file in art/pack/: a .json of { name: data URI }. The page fetches a pack
// the first time it needs a picture from it, and fills in the ones that are waiting.
// tools/pack.mjs makes the packs from the single pictures in pics/.
const got = new Map(), asked = new Map(); let lost = () => {};
const file = pack => `art/pack/${pack}.json`, wait = ms => new Promise(r => setTimeout(r, ms));
const blobOf = uri => { const c = atob(uri.slice(uri.indexOf(',') + 1)), a = new Uint8Array(c.length); for (let i = 0; i < a.length; i++) a[i] = c.charCodeAt(i); return new Blob([a], { type: uri.slice(5, uri.indexOf(';')) }); };
const read = async pack => { const r = await fetch(file(pack)); if (!r.ok) throw new Error(`${pack} ${r.status}`); return r.json(); };

// ask for a pack; the promise holds true when its pictures are ready
export function fetchPack(pack) {
  if (!asked.has(pack)) asked.set(pack, read(pack).catch(() => wait(1200).then(() => read(pack))).then(all => {
    for (const [k, uri] of Object.entries(all)) got.set(`${pack}/${k}`, URL.createObjectURL(blobOf(uri)));
    fillPics(); return true;
  }).catch(() => { asked.delete(pack); lost(pack); return false; }));
  return asked.get(pack);
}
export const whenLost = fn => { lost = fn; };
// the address of one picture, once its pack is here
export const picUrl = async (pack, name) => { await fetchPack(pack); return got.get(`${pack}/${name}`) || ''; };
// what goes in the HTML: an empty picture of the right size, which fillPics() swaps for the real one before anything is drawn
export const pic = (pack, name, w, h) => `data-pic="${pack}/${name}" width="${w}" height="${h}" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'/%3E"`;
export const backPic = (pack, name) => `data-pic="${pack}/${name}"`;
export function fillPics(root = document) {
  for (const e of root.querySelectorAll('[data-pic]')) {
    const k = e.dataset.pic, u = got.get(k); if (!u) { fetchPack(k.slice(0, k.lastIndexOf('/'))); continue; }
    if (e.tagName === 'IMG') e.src = u; else e.style.backgroundImage = `url(${u})`; e.removeAttribute('data-pic');
  }
}
