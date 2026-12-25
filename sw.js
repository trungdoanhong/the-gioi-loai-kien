// Giữ toàn bộ app trong máy để chạy không cần mạng. Danh sách tệp do tools-sw.mjs ghi.
const FILES = /*FILES*/{
 "index.html": "16a5c74227",
 "manifest.webmanifest": "c81922dbfd",
 "css/app.css": "b8a090d6db",
 "css/fonts.css": "60bf4257e1",
 "fonts/andika-latin-400-normal.woff2": "dd6bb7266c",
 "fonts/andika-latin-700-normal.woff2": "61c90acb5f",
 "fonts/andika-latin-ext-400-normal.woff2": "3b5fd6ac2e",
 "fonts/andika-latin-ext-700-normal.woff2": "60bde176a3",
 "fonts/andika-vietnamese-400-normal.woff2": "656c0fe2f6",
 "fonts/andika-vietnamese-700-normal.woff2": "afbc6f5d03",
 "fonts/baloo-2-latin-ext-wght-normal.woff2": "dfd52ee2e6",
 "fonts/baloo-2-latin-wght-normal.woff2": "26fb4610d4",
 "fonts/baloo-2-vietnamese-wght-normal.woff2": "fb54af34d6",
 "icons/apple-180.png": "e2da95428e",
 "icons/icon-192.png": "b04d1fc03b",
 "icons/icon-512.png": "db9e06c44d",
 "icons/mask-512.png": "1e953cb1f0",
 "img/words-1.webp": "3142907108",
 "img/words-2.webp": "4d9a7f47ea",
 "img/words-3.webp": "f6c4c66302",
 "img/words-4.webp": "3b167616d9",
 "img/words-5.webp": "b496ab2609",
 "img/words-6.webp": "dc22d488ad",
 "js/ant.js": "47a3de3e54",
 "js/audio.js": "1f0f5b5ee0",
 "js/body.js": "eaf1dbbe2b",
 "js/data.js": "923915a252",
 "js/foes.js": "29b93f044a",
 "js/foods.js": "cc71ad34b3",
 "js/learn.js": "f5872485da",
 "js/main.js": "0ccdde6c8c",
 "js/pwa.js": "a6e790e538",
 "js/rimes.js": "28e9091b7e",
 "js/sim.js": "cdf1ede99d",
 "js/species.js": "80eef1774f",
 "js/stage.js": "7ef2d8d5f7",
 "js/store.js": "b4b755af16",
 "js/tale.js": "4dfdad6c7f",
 "js/tex.js": "8d312ab3b2",
 "js/vn.js": "bc200c4732",
 "js/weather.js": "a724422c66",
 "js/world.js": "88b432dc19",
 "lib/three.core.min.js": "61ba0df005",
 "lib/three.module.min.js": "e2b5ee6bcc",
 "tex/garden.webp": "afce5817dd",
 "tex/round.webp": "5b2791006e",
 "tex/swatch.webp": "cbc3be6a55",
 "tex/top.webp": "176f0d961d",
 "tex/wall.webp": "8a5f81816e",
 "tex/wood.webp": "ea45e8fe12",
 "audio/song_abc_en.mp3": "a7fcac6444",
 "audio/song_ants_en.mp3": "5f547371ca",
 "audio/song_ants_vi.mp3": "cee9621a6d",
 "audio/song_blend_vi.mp3": "739843f027",
 "audio/voice-en.mp3": "d8869600ab",
 "audio/voice-index.json": "0753769311",
 "audio/voice-vi.mp3": "8b7a340e34"
}/*END*/;
const CACHE = 'the-gioi-loai-kien', ROOT = new URL('./', self.location).href, key = f => `${ROOT}${f}?h=${FILES[f]}`;

async function tell(m) { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); }
/** Mã của tệp vừa tải phải khớp danh sách. Mạng chập chờn hay trang chào của wifi công cộng có thể trả về nội dung khác. */
const code = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 5).map(x => x.toString(16).padStart(2, '0')).join('');
async function grab(cache, f) {
  if (await cache.match(key(f))) return;
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(i ? `${key(f)}&r=${i}${Date.now()}` : key(f), { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status);
      if (await code(await r.clone().arrayBuffer()) !== FILES[f]) throw new Error(f + ' chưa đúng bản'); return await cache.put(key(f), r);
    } catch (e) { if (i >= 2) throw e; }
  }
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), list = Object.keys(FILES); let n = 0, at = 0;
  const run = async () => { while (at < list.length) { await grab(cache, list[at++]); tell({ t: 'got', n: ++n, of: list.length }); } };
  try { await Promise.all([run(), run(), run()]); } catch (err) { tell({ t: 'fail' }); throw err; }
  await self.skipWaiting(); // tải đủ rồi thì dùng luôn, không chờ đóng hết các cửa sổ app đang mở
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(key));
  for (const r of await cache.keys()) if (!keep.has(r.url)) await cache.delete(r);
  await self.clients.claim();
})()));

/** Safari chỉ phát nhạc khi được trả lời đúng từng đoạn (mã 206). */
async function part(res, range) {
  const b = await res.blob(), m = /bytes=(\d*)-(\d*)/.exec(range), size = b.size; if (!m || (!m[1] && !m[2])) return new Response(b, { headers: res.headers });
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from >= size || from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || !u.href.startsWith(ROOT)) return;
  const f = decodeURIComponent(u.href.slice(ROOT.length).replace(/[?#].*$/, '')) || 'index.html'; if (!(f in FILES)) return;
  e.respondWith((async () => { const hit = await (await caches.open(CACHE)).match(key(f)); if (!hit) return fetch(q); const r = q.headers.get('range'); return r ? part(hit, r) : hit; })());
});
