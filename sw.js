// Giữ toàn bộ app trong máy để chạy không cần mạng. Danh sách tệp do tools-sw.mjs ghi: [mã nội dung, số KB].
// Các tệp giọng đọc lớn có thêm số byte và mã của từng mảnh 256 KB: tải và cất theo mảnh, đứt mạng thì chỉ tải lại mảnh đang dở.
const FILES = /*FILES*/{
 "index.html": ["5b5e824385",17],
 "manifest.webmanifest": ["c81922dbfd",1],
 "css/app.css": ["4055743fbb",32],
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
 "js/audio.js": ["732dbd9f33",12],
 "js/body.js": ["eaf1dbbe2b",3],
 "js/data.js": ["923915a252",22],
 "js/foes.js": ["200864bb1b",33],
 "js/foods.js": ["e137d79b0e",22],
 "js/ghep.js": ["2aa20f3569",6],
 "js/learn.js": ["72460313ca",35],
 "js/loa.js": ["8cb7027132",8],
 "js/main.js": ["21a89bc3a6",63],
 "js/pack.js": ["26e7c38bdf",6],
 "js/pwa.js": ["417917ea46",7],
 "js/rimes.js": ["28e9091b7e",11],
 "js/shots.js": ["a4047cf2bf",1],
 "js/sim.js": ["27b4516281",63],
 "js/species.js": ["32977f6099",22],
 "js/stage.js": ["2dc54a2b10",6],
 "js/store.js": ["b4b755af16",2],
 "js/tale.js": ["57b00094ac",23],
 "js/tex.js": ["add03145fc",10],
 "js/vn.js": ["bc200c4732",4],
 "js/voices.js": ["e6f98d444e",7],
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
 "audio/voice-en.mp3": ["d8869600ab",5345,5472433,["a0a382ec80","46c0b09eca","9f1160823b","2127814fac","ef7b287ff1","2daafd2bfa","12a4db763b","6c236d2fab","efe0407182","5dedda419b","fbb58e1d63","9ffad09d3c","5dea3c2167","cd244b6c85","36a24a6ca6","aa0fe22dd8","5f3954ac11","8e65c33e67","4cb8bfe30a","2e3084e9d1","cb2503b39d"]],
 "audio/voice-ghep-2.mp3": ["d9ab45b86b",4227,4327511,["ee1596e15b","606ee8d9ee","f296afdd73","8566c6e3c3","330065d00b","f8a67257db","31925e2115","0e02237b2a","d63def7556","f0e2795309","f88d028823","9417afd298","291e294714","0527567bd0","7824eee6e3","4ef788351f","8ec41a1110"]],
 "audio/voice-index.json": ["596668f5e4",62],
 "audio/voice-vi-2.mp3": ["ee3638d2b5",10321,10568534,["b68f2ef66a","d6b50315e5","b2c338989e","7fda83338c","6b0b4d912a","b34bd1bab6","a58293cf24","88963d1cc5","a4eda49d50","af55804f1f","587fcd1143","10dd78438b","acd613be71","32a884fd02","bf05e53ef4","7d23bf9496","749ce8c072","6dff644f32","8c3ee5c6d7","5d8f7a9ee8","ea823dcbc7","5fff67df50","0197405c03","13ac8cd87a","0c44d0e53c","97484be051","9f078f69c5","669f00e71a","d60d16bc03","3d51f407c3","eb03ee9259","446f553dd5","d455de43bd","d49c2151a7","1f021b46cc","00e5949f5b","0740758ce7","11e183c39f","887f179adb","f0a6517f67","7b2e5f957d"]]
}/*END*/;
const CACHE = 'the-gioi-loai-kien', C = 262144, ROOT = new URL('./', self.location).href, key = f => `${ROOT}${f}?h=${FILES[f][0]}`; // C phải bằng C trong js/voices.js
const VOICE = /^audio\/voice-[^/]*\.mp3$/, name = url => decodeURIComponent(url.slice(ROOT.length).replace(/[?#].*$/, '')) || 'index.html';
/** Những món phải cất cho một tệp: cả tệp là một món, tệp giọng đọc thì mỗi mảnh là một món. */
const bits = f => { const [h, kb, n, list] = FILES[f]; return list ? list.map((h, i) => ({ f, i, h, url: `${key(f)}&p=${i}`, kb: Math.min(C, n - i * C) / 1024 })) : [{ f, h, url: key(f), kb }]; }, size = list => list.reduce((n, b) => n + b.kb, 0);
// Lần đầu vào trang chỉ chờ phần đủ để vào khu vườn. Tranh, giọng đọc và bài hát (25 MB) tải tiếp phía sau, đứt giữa chừng thì lần mở sau tải nốt.
const later = f => /^img\/words/.test(f) ? 1 : VOICE.test(f) ? 2 : /^audio\/.*mp3$/.test(f) ? 3 : 0;
const ALL = Object.keys(FILES).sort((a, b) => later(a) - later(b)), CORE = ALL.filter(f => !later(f));

async function tell(m) { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); }
/** Mã của tệp vừa tải phải khớp danh sách. Mạng chập chờn hay trang chào của wifi công cộng có thể trả về nội dung khác. */
const code = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 5).map(x => x.toString(16).padStart(2, '0')).join('');
const slab = (u, n) => new Response(u, { headers: { 'Content-Type': 'audio/mpeg', 'X-Size': String(n) } }); // một mảnh giọng đọc, kèm độ dài của cả tệp
/** Cắt cả tệp giọng đọc thành mảnh rồi cất. */
async function cut(cache, f, u) { for (const b of bits(f)) { const p = u.slice(b.i * C, (b.i + 1) * C); if (await code(p) === b.h) await cache.put(b.url, slab(p, FILES[f][2])); } }
/** Lượt đầu hỏi đúng địa chỉ mà trang dùng: trang vừa tải xong thì lấy lại từ máy, khỏi tải hai lần. Sai mã thì mới xin bản khác. Trượt thì nghỉ rồi thử lại, lâu dần, vì mạng rớt thường vài giây mới có lại. */
async function grab(cache, b) {
  const { f, i } = b, n = FILES[f][2], headers = i === undefined ? {} : { Range: `bytes=${i * C}-${Math.min((i + 1) * C, n) - 1}` };
  if (i !== undefined && await cache.match(b.url)) return;
  for (let k = 0; ; k++) {
    try {
      const r = await (k ? fetch(k > 1 ? `${key(f)}&r=${k}${Date.now()}` : key(f), { cache: 'no-cache', headers }) : fetch(ROOT + f, { priority: 'low', headers })); if (!r.ok) throw new Error(f + ' ' + r.status);
      const u = await r.clone().arrayBuffer(); if (i !== undefined && r.status === 200) { await cut(cache, f, u); if (await cache.match(b.url)) return; } // máy chủ chỉ biết trả cả tệp
      if (await code(u) !== b.h) throw new Error(f + ' chưa đúng bản'); return await cache.put(b.url, i === undefined ? r : slab(u, n));
    } catch (e) { if (k >= 7) throw e; await new Promise(ok => setTimeout(ok, Math.min(4000, 500 * 2 ** k))); }
  }
}
/** Trang và phần chạy nền có thể cùng cần một mảnh: chỉ tải một lần. */
const busy = new Map(), take = (cache, b) => { if (!busy.has(b.url)) busy.set(b.url, grab(cache, b).finally(() => busy.delete(b.url))); return busy.get(b.url); };
/** Tải những tệp trong danh sách mà máy chưa có, ba món một lúc. */
async function pull(list) {
  const cache = await caches.open(CACHE), all = ALL.flatMap(bits), of = size(all), look = async () => new Set((await cache.keys()).map(r => r.url)); let have = await look(), at = 0;
  for (const f of list) if (FILES[f][3] && have.has(key(f)) && bits(f).some(b => !have.has(b.url))) { await cut(cache, f, await (await cache.match(key(f))).arrayBuffer()); have = await look(); } // bản trước cất cả tệp làm một: cắt ra dùng lại, khỏi tải lại
  const need = list.flatMap(bits).filter(b => !have.has(b.url)); let n = size(all.filter(b => have.has(b.url)));
  const run = async () => { while (at < need.length) { const b = need[at++]; await take(cache, b); n += b.kb; tell({ t: 'got', n, of }); } };
  await Promise.all([run(), run(), run()]);
}
/** Dọn những gì bản này không dùng, trừ những tệp mà keep giữ lại. */
async function sweep(keep) {
  const cache = await caches.open(CACHE), have = (await cache.keys()).map(r => r.url), mine = new Set(ALL.flatMap(bits).map(b => b.url)), whole = f => FILES[f]?.[3] && !bits(f).every(b => have.includes(b.url)); // cả tệp chưa cắt xong thì để đó
  for (const u of have) if (!mine.has(u) && !keep(name(u)) && !whole(name(u))) await cache.delete(u);
}
self.addEventListener('install', e => e.waitUntil((async () => {
  try { await pull(self.registration.active ? ALL : CORE); } catch (err) { tell({ t: 'fail' }); throw err; } // máy đang có bản cũ thì tải đủ hết rồi mới đổi
  await self.skipWaiting(); // tải đủ rồi thì dùng luôn, không chờ đóng hết các cửa sổ app đang mở
})()));
// Bé có thể đang chơi dở bằng bản cũ. Giọng đọc của bản cũ phải để lại trong máy: xoá đi thì từ lúc đó câu nào trang cũng phải xin qua mạng, mạng trượt là mất tiếng.
self.addEventListener('activate', e => e.waitUntil((async () => { await sweep(f => VOICE.test(f) && !(f in FILES)); await self.clients.claim(); })()));
/** Trang mở xong thì nhờ tải nốt phần còn thiếu, đủ hết thì báo lại. use: những tệp giọng đọc mà trang đang dùng. Chỉ còn mỗi trang ấy mở thì giọng đọc cũ hơn mới dọn được. */
let rest = null;
self.addEventListener('message', e => {
  const { t, use } = e.data || {}; if (t !== 'rest') return; rest ||= pull(ALL).then(() => tell({ t: 'all' }), () => tell({ t: 'fail' })).finally(() => { rest = null; });
  e.waitUntil(rest.then(async () => { if (use && (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).length < 2) await sweep(f => use.includes(f)); }));
});

/** Safari chỉ phát nhạc khi được trả lời đúng từng đoạn (mã 206). */
const some = (b, from, to, size, type) => new Response(b, { status: 206, headers: { 'Content-Type': type || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
async function part(res, range) {
  const b = await res.blob(), m = /bytes=(\d*)-(\d*)/.exec(range), size = b.size; if (!m || (!m[1] && !m[2])) return new Response(b, { headers: res.headers });
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from >= size || from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return some(b.slice(from, to + 1), from, to, size, res.headers.get('Content-Type'));
}
/** Trả lời từ giọng đọc đã cất, của bản này hay của bản trước cũng được. Thiếu thì trả về null, để hỏi thẳng máy chủ. */
async function voice(f, range) {
  const cache = await caches.open(CACHE), base = f in FILES ? key(f) : (await cache.keys(ROOT + f, { ignoreSearch: true }))[0]?.url.replace(/&p=\d+$/, ''); if (!base) return null;
  const m = /^bytes=(\d+)-(\d*)$/.exec(range || 'bytes=0-'); if (!m) return null; const from = +m[1], first = Math.floor(from / C), got = []; let to = m[2] ? +m[2] : Infinity, n = 0;
  for (let i = first; i * C <= to; i++) {
    let r = await cache.match(`${base}&p=${i}`); if (!r) { const old = await cache.match(base); if (old) return range ? part(old, range) : old; } // còn nguyên cả tệp
    if (!r && f in FILES && from === i * C && Math.min(to + 1, FILES[f][2]) === Math.min(from + C, FILES[f][2])) { await take(cache, bits(f)[i]); r = await cache.match(`${base}&p=${i}`); } // trang xin đúng một mảnh: tải rồi cất luôn
    if (!r) return null; n = +r.headers.get('X-Size'); to = Math.min(to, n - 1); got.push(await r.blob());
  }
  if (!got.length) return null; const b = new Blob(got, { type: 'audio/mpeg' }), at = first * C; return range ? some(b.slice(from - at, to + 1 - at), from, to, n) : new Response(b);
}
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(ROOT)) return; const f = name(q.url), r = q.headers.get('range');
  if (VOICE.test(f)) e.respondWith(voice(f, r).catch(() => null).then(x => x || fetch(q)));
  else if (f in FILES) e.respondWith((async () => { const hit = await (await caches.open(CACHE)).match(key(f)); return !hit ? fetch(q) : r ? part(hit, r) : hit; })());
});
