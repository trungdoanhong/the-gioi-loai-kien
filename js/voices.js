// Kho giọng đọc: hai tệp mp3 lớn (tiếng Việt 10 MB, tiếng Anh 5,5 MB), mỗi tệp gồm hàng trăm đoạn nối đuôi nhau.
// Bé vào chơi không phải chờ hai tệp này. Cần đoạn nào thì xin máy chủ riêng đoạn đó, vài chục KB; cả tệp thì để lúc máy rảnh mới lấy.
const packs = {}; // packs[tiếng]: size = độ dài thật, lead = số byte bị gắn thêm ở đầu tệp, u = phần đã về bộ nhớ, n = về được bao nhiêu byte
let index = null, plain = false; // plain: máy chủ chỉ biết trả cả tệp
// Tên tệp nằm trong danh sách. Đổi giọng thì đặt tên mới và để tệp cũ lại trên web một thời gian: máy đang mở bản cũ vẫn xin được tệp cũ, không mất tiếng giữa chừng.
const file = l => `audio/${index.files?.[l] || `voice-${l}.mp3`}`;

export const clips = () => index?.clips || {};
export const songWords = id => index?.songs[id] || [];
/** Lấy danh sách các đoạn. Có danh sách là vào chơi được. */
export async function openVoices() {
  index = await (await fetch('audio/voice-index.json')).json();
  for (const [l, at, n] of Object.values(index.clips)) { const p = packs[l] ||= { size: 0, lead: 0, u: null, n: 0, job: null, wait: [] }; p.size = Math.max(p.size, at + n); }
}

/** Vài nơi gắn thêm thẻ ID3 vào đầu tệp mp3. Trả về độ dài thẻ, không có thì 0. */
const tag = h => h[0] === 73 && h[1] === 68 && h[2] === 51 ? 10 + (h[6] << 21 | h[7] << 14 | h[8] << 7 | h[9]) : 0;
const wake = p => { p.wait = p.wait.filter(w => { if (p.job && p.n < w.to) return true; w.ok(); return false; }); };
async function pull(l, p) {
  const r = await fetch(file(l), { priority: 'low' }); if (!r.ok) throw new Error('voice ' + r.status);
  const u = p.u = new Uint8Array(p.size); let head = new Uint8Array(0), skip = -1;
  const eat = b => {
    if (skip < 0) { const h = new Uint8Array(head.length + b.length); h.set(head); h.set(b, head.length); head = b = h; if (h.length < 10) return; skip = tag(h); }
    if (skip >= b.length) { skip -= b.length; return; } b = b.subarray(skip, skip + p.size - p.n); skip = 0; u.set(b, p.n); p.n += b.length; wake(p);
  };
  const rd = r.body?.getReader?.(); if (rd) for (let v; !(v = await rd.read()).done;) eat(v.value); else eat(new Uint8Array(await r.arrayBuffer()));
  if (p.n < p.size) throw new Error('voice ' + l + ' thiếu');
}
/** Lấy cả tệp vào bộ nhớ. Phần nào về tới thì dùng được ngay phần đó. */
const whole = l => { const p = packs[l]; return p.job ||= pull(l, p).catch(e => { p.job = p.u = null; p.n = 0; wake(p); throw e; }); };
/** Lấy cả hai tệp, để chạm đâu nghe đó dù mạng yếu hay mất mạng. */
export const fillVoices = async () => { for (const l in packs) await whole(l); };

/** Xin máy chủ đúng một đoạn. Trả về null nếu máy chủ chỉ biết trả cả tệp. */
async function part(l, p, at, n) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000), ask = (from, to) => fetch(file(l), { headers: { Range: `bytes=${from}-${to}` }, signal: stop.signal });
  try {
    for (let i = 0; i < 2; i++) {
      const r = await ask(at + p.lead, at + p.lead + n - 1); if (r.status === 200) { plain = true; stop.abort(); return null; } if (r.status !== 206) throw new Error('voice ' + r.status);
      const all = +/\/(\d+)$/.exec(r.headers.get('Content-Range') || '')?.[1] || p.size + p.lead, b = await r.arrayBuffer(); if (all === p.size + p.lead) return b;
      const lead = tag(new Uint8Array(await (await ask(0, 9)).arrayBuffer())); if (all !== p.size + lead) break; p.lead = lead; // đầu tệp có thẻ: dời chỗ rồi xin lại
    }
    throw new Error('voice ' + l + ' khác bản');
  } finally { clearTimeout(t); }
}
/** Dữ liệu mp3 của một đoạn, hoặc null nếu không lấy được. */
export async function clipBytes(id) {
  const c = clips()[id]; if (!c) return null; const [l, at, n] = c, p = packs[l], here = () => p.u && p.n >= at + n ? p.u.slice(at, at + n).buffer : null;
  const b = here() || (plain ? null : await part(l, p, at, n)); if (b) return b;
  whole(l).catch(() => 0); await new Promise(ok => { p.wait.push({ to: at + n, ok }); wake(p); }); return here();
}
