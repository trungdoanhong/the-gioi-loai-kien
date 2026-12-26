// Giữ toàn bộ app trong máy để chạy không cần mạng. Danh sách tệp do tools-sw.mjs ghi: [mã nội dung, số KB].
const FILES = /*FILES*/{
 "index.html": ["14b89bfb26",13],
 "manifest.webmanifest": ["c81922dbfd",1],
 "css/app.css": ["88794c49a2",29],
 "css/fonts.css": ["cf3f85631e",4],
 "fonts/andika-latin-400-normal.woff2": ["dd6bb7266c",19],
 "fonts/andika-latin-700-normal.woff2": ["61c90acb5f",20],
 "fonts/andika-latin-ext-400-normal.woff2": ["3b5fd6ac2e",80],
 "fonts/andika-latin-ext-700-normal.woff2": ["60bde176a3",80],
 "fonts/andika-vietnamese-400-normal.woff2": ["656c0fe2f6",9],
 "fonts/andika-vietnamese-700-normal.woff2": ["afbc6f5d03",9],
 "fonts/baloo-2-latin-ext-wght-normal.woff2": ["dfd52ee2e6",27],
 "fonts/baloo-2-latin-wght-normal.woff2": ["26fb4610d4",33],
 "fonts/baloo-2-vietnamese-wght-normal.woff2": ["fb54af34d6",10],
 "icons/apple-180.png": ["e2da95428e",27],
 "icons/icon-192.png": ["b04d1fc03b",30],
 "icons/icon-512.png": ["db9e06c44d",143],
 "icons/mask-512.png": ["1e953cb1f0",121],
 "img/nav.webp": ["4a2e014669",19],
 "img/shots.webp": ["8fce6c9845",157],
 "img/words-1.webp": ["3142907108",325],
 "img/words-2.webp": ["4d9a7f47ea",316],
 "img/words-3.webp": ["f6c4c66302",240],
 "img/words-4.webp": ["3b167616d9",245],
 "img/words-5.webp": ["b496ab2609",267],
 "img/words-6.webp": ["dc22d488ad",276],
 "js/ant.js": ["66cd3ebf89",24],
 "js/audio.js": ["6146d58971",9],
 "js/body.js": ["eaf1dbbe2b",3],
 "js/data.js": ["923915a252",22],
 "js/foes.js": ["200864bb1b",33],
 "js/foods.js": ["e137d79b0e",22],
 "js/learn.js": ["536a36bc07",33],
 "js/main.js": ["02d593c3ec",61],
 "js/pack.js": ["26e7c38bdf",6],
 "js/pwa.js": ["fe2408309a",7],
 "js/rimes.js": ["28e9091b7e",11],
 "js/shots.js": ["a4047cf2bf",1],
 "js/sim.js": ["27b4516281",63],
 "js/species.js": ["32977f6099",22],
 "js/stage.js": ["2dc54a2b10",6],
 "js/store.js": ["b4b755af16",2],
 "js/tale.js": ["57b00094ac",23],
 "js/tex.js": ["add03145fc",10],
 "js/vn.js": ["bc200c4732",4],
 "js/voices.js": ["2299904d9c",5],
 "js/weather.js": ["a724422c66",49],
 "js/world.js": ["9310dd6353",22],
 "lib/three.core.min.js": ["61ba0df005",373],
 "lib/three.module.min.js": ["e2b5ee6bcc",331],
 "tex/garden.webp": ["afce5817dd",27],
 "tex/round.webp": ["5b2791006e",143],
 "tex/swatch.webp": ["cbc3be6a55",126],
 "tex/top-s.webp": ["2e208b7555",92],
 "tex/top.webp": ["176f0d961d",317],
 "tex/wall-s.webp": ["6b7bca555d",97],
 "tex/wall.webp": ["8a5f81816e",348],
 "tex/wood.webp": ["ea45e8fe12",59],
 "audio/song_abc_en.mp3": ["a7fcac6444",759],
 "audio/song_ants_en.mp3": ["5f547371ca",759],
 "audio/song_ants_vi.mp3": ["cee9621a6d",759],
 "audio/song_blend_vi.mp3": ["739843f027",759],
 "audio/voice-en.mp3": ["d8869600ab",5345],
 "audio/voice-index.json": ["f3ffcd5145",62],
 "audio/voice-vi-2.mp3": ["ee3638d2b5",10321]
}/*END*/;
const CACHE = 'the-gioi-loai-kien', ROOT = new URL('./', self.location).href, key = f => `${ROOT}${f}?h=${FILES[f][0]}`, size = list => list.reduce((n, f) => n + FILES[f][1], 0);
// Lần đầu vào trang chỉ chờ phần đủ để vào khu vườn. Tranh, giọng đọc và bài hát (17 MB) tải tiếp phía sau, đứt giữa chừng thì lần mở sau tải nốt.
const later = f => /^img\/words/.test(f) ? 1 : /^audio\/voice-.*mp3$/.test(f) ? 2 : /^audio\/.*mp3$/.test(f) ? 3 : 0;
const ALL = Object.keys(FILES).sort((a, b) => later(a) - later(b)), CORE = ALL.filter(f => !later(f));

async function tell(m) { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); }
/** Mã của tệp vừa tải phải khớp danh sách. Mạng chập chờn hay trang chào của wifi công cộng có thể trả về nội dung khác. */
const code = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 5).map(x => x.toString(16).padStart(2, '0')).join('');
/** Lượt đầu hỏi đúng địa chỉ mà trang dùng: trang vừa tải xong thì lấy lại từ máy, khỏi tải hai lần. Sai mã thì mới xin bản khác. */
async function grab(cache, f) {
  for (let i = 0; ; i++) {
    try {
      const r = await (i ? fetch(i > 1 ? `${key(f)}&r=${i}${Date.now()}` : key(f), { cache: 'no-cache' }) : fetch(ROOT + f, { priority: 'low' })); if (!r.ok) throw new Error(f + ' ' + r.status);
      if (await code(await r.clone().arrayBuffer()) !== FILES[f][0]) throw new Error(f + ' chưa đúng bản'); return await cache.put(key(f), r);
    } catch (e) { if (i >= 3) throw e; }
  }
}
/** Tải những tệp trong danh sách mà máy chưa có, ba tệp một lúc. */
async function pull(list) {
  const cache = await caches.open(CACHE), have = new Set((await cache.keys()).map(r => r.url)), need = list.filter(f => !have.has(key(f))), of = size(ALL); let n = size(ALL.filter(f => have.has(key(f)))), at = 0;
  const run = async () => { while (at < need.length) { const f = need[at++]; await grab(cache, f); n += FILES[f][1]; tell({ t: 'got', n, of }); } };
  await Promise.all([run(), run(), run()]);
}
self.addEventListener('install', e => e.waitUntil((async () => {
  try { await pull(self.registration.active ? ALL : CORE); } catch (err) { tell({ t: 'fail' }); throw err; } // máy đang có bản cũ thì tải đủ hết rồi mới đổi
  await self.skipWaiting(); // tải đủ rồi thì dùng luôn, không chờ đóng hết các cửa sổ app đang mở
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), keep = new Set(ALL.map(key));
  for (const r of await cache.keys()) if (!keep.has(r.url)) await cache.delete(r);
  await self.clients.claim();
})()));
/** Trang mở xong thì nhờ tải nốt phần còn thiếu, đủ hết thì báo lại. */
let rest = null;
self.addEventListener('message', e => { if (e.data?.t === 'rest') e.waitUntil(rest ||= pull(ALL).then(() => tell({ t: 'all' }), () => tell({ t: 'fail' })).finally(() => { rest = null; })); });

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
