// Kho giọng đọc: ba tệp mp3 lớn (tiếng Việt 10 MB, tiếng Anh 5,5 MB, các mảnh để nối tiếng ở màn Tự ghép 4 MB), mỗi tệp gồm hàng trăm đoạn nối đuôi nhau.
// Bé vào chơi không phải chờ các tệp này. Cần đoạn nào thì xin máy chủ riêng đoạn đó, vài chục KB, trượt thì tự xin lại.
// Vào vườn rồi, app lấy dần các tệp ấy vào bộ nhớ theo từng mảnh. Từ lúc đó chạm là có tiếng: không cần mạng, không nhờ phần chạy nền, app nhận bản mới giữa chừng cũng không mất tiếng.
const C = 262144, packs = {}; // C: cỡ một mảnh, phải bằng C trong sw.js. packs[tiếng]: size = độ dài thật, lead = số byte bị gắn thêm ở đầu tệp, got = các mảnh đã về, job = đang lấy cả tệp một lượt, n = lượt đó về được bao nhiêu byte
let index = null, plain = false, filling = null; // plain: máy chủ chỉ biết trả cả tệp
// Tên tệp nằm trong danh sách. Đổi giọng thì đặt tên mới và để tệp cũ lại trên web một thời gian: máy đang mở bản cũ vẫn xin được tệp cũ, không mất tiếng giữa chừng.
const file = l => `audio/${index.files?.[l] || `voice-${l}.mp3`}`, nap = ms => new Promise(ok => setTimeout(ok, ms));

export const clips = () => index?.clips || {};
export const songWords = id => index?.songs[id] || [];
export const voiceFiles = () => Object.keys(packs).map(file);
/** Lấy danh sách các đoạn. Có danh sách là vào chơi được. */
export async function openVoices() {
  index = await (await fetch('audio/voice-index.json')).json();
  for (const [l, at, n] of Object.values(index.clips)) { const p = packs[l] ||= { size: 0, lead: 0, got: [], n: 0, job: null, wait: [] }; p.size = Math.max(p.size, at + n); }
}

/** Đoạn byte từ at, dài n, nếu mọi mảnh chứa nó đã nằm trong bộ nhớ. */
function here(p, at, n) {
  const a = Math.floor(at / C), b = Math.floor((at + n - 1) / C); for (let i = a; i <= b; i++) if (!p.got[i]) return null;
  const u = new Uint8Array(n); for (let i = a; i <= b; i++) u.set(p.got[i].subarray(Math.max(0, at - i * C), at + n - i * C), Math.max(0, i * C - at)); return u.buffer;
}
/** Vài nơi gắn thêm thẻ ID3 vào đầu tệp mp3. Trả về độ dài thẻ, không có thì 0. */
const tag = h => h[0] === 73 && h[1] === 68 && h[2] === 51 ? 10 + (h[6] << 21 | h[7] << 14 | h[8] << 7 | h[9]) : 0;
const wake = p => { p.wait = p.wait.filter(w => { if (p.job && p.n < w.to) return true; w.ok(); return false; }); };
async function pull(l, p) {
  const r = await fetch(file(l), { priority: 'low' }); if (!r.ok) throw new Error('voice ' + r.status);
  const u = new Uint8Array(p.size); let head = new Uint8Array(0), skip = -1, i = 0;
  const eat = b => {
    if (skip < 0) { const h = new Uint8Array(head.length + b.length); h.set(head); h.set(b, head.length); head = b = h; if (h.length < 10) return; skip = tag(h); }
    if (skip >= b.length) { skip -= b.length; return; } b = b.subarray(skip, skip + p.size - p.n); skip = 0; u.set(b, p.n); p.n += b.length;
    for (; i * C < p.size && Math.min((i + 1) * C, p.size) <= p.n; i++) p.got[i] ||= u.subarray(i * C, (i + 1) * C); wake(p);
  };
  const rd = r.body?.getReader?.(); if (rd) for (let v; !(v = await rd.read()).done;) eat(v.value); else eat(new Uint8Array(await r.arrayBuffer()));
  if (p.n < p.size) throw new Error('voice ' + l + ' thiếu');
}
/** Lấy cả tệp một lượt, dành cho máy chủ không biết trả từng đoạn. Phần nào về tới thì dùng được ngay phần đó. */
const whole = l => { const p = packs[l]; return p.job ||= pull(l, p).catch(e => { p.job = null; p.n = 0; wake(p); throw e; }); };
/** Lấy các tệp giọng vào bộ nhớ, ba mảnh một lúc. Đứt mạng thì nghỉ rồi xin lại đúng mảnh đang dở, thưa dần. */
export const fillVoices = () => filling ||= (async () => {
  const todo = Object.entries(packs).flatMap(([l, p]) => Array.from({ length: Math.ceil(p.size / C) }, (_, i) => [l, p, i]));
  const run = async () => { for (let t; t = todo.shift();) { const [l, p, i] = t; for (let k = 0; !p.got[i] && k < 60; k++) { if (k) await nap(Math.min(30000, 700 * 1.6 ** k)); try { if (plain) await whole(l); else { const b = await part(l, p, i * C, Math.min(C, p.size - i * C), 40000); if (b) p.got[i] = new Uint8Array(b); } } catch { /* lượt sau xin lại */ } } } };
  await Promise.all([run(), run(), run()]);
})();

/** Xin máy chủ đúng một đoạn. Trả về null nếu máy chủ chỉ biết trả cả tệp. */
async function part(l, p, at, n, ms = 15000) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms), ask = (from, to) => fetch(file(l), { headers: { Range: `bytes=${from}-${to}` }, signal: stop.signal });
  try {
    for (let i = 0; i < 2; i++) {
      const r = await ask(at + p.lead, at + p.lead + n - 1); if (r.status === 200) { plain = true; stop.abort(); return null; } if (r.status !== 206) throw new Error('voice ' + r.status);
      const all = +/\/(\d+)$/.exec(r.headers.get('Content-Range') || '')?.[1] || p.size + p.lead, b = await r.arrayBuffer(); if (all === p.size + p.lead && b.byteLength === n) return b;
      const lead = tag(new Uint8Array(await (await ask(0, 9)).arrayBuffer())); if (all !== p.size + lead) break; p.lead = lead; // đầu tệp có thẻ: dời chỗ rồi xin lại
    }
    throw new Error('voice ' + l + ' khác bản');
  } finally { clearTimeout(t); }
}
/** Xin cho bằng được: trượt thì nghỉ một nhịp rồi xin lại, hai giây chưa thấy trả lời thì xin thêm một lượt, lượt nào về trước thì dùng. Một lần trượt mạng không được làm bé mất một tiếng. */
async function sure(get) {
  for (let i = 0, runs = []; ; i++) {
    runs.push(get()); const any = Promise.any(runs), r = await Promise.race([any.then(v => [v], () => 0), nap(2000)]); if (r) return r[0]; // 0: lượt nào cũng trượt; không có gì: chưa lượt nào xong
    if (i === 4) return any; if (r === 0) await nap(250 * 2 ** i);
  }
}
/** Dữ liệu mp3 của một đoạn, hoặc null nếu không lấy được. */
export async function clipBytes(id) {
  const c = clips()[id]; if (!c) return null; const [l, at, n] = c, p = packs[l], b = here(p, at, n) || (plain ? null : await sure(async () => here(p, at, n) || part(l, p, at, n))); if (b) return b;
  whole(l).catch(() => 0); await new Promise(ok => { p.wait.push({ to: at + n, ok }); wake(p); }); return here(p, at, n);
}
