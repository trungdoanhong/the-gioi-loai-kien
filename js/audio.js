// Giọng đọc (thu sẵn), bài hát, và tiếng động tổng hợp.
import { clips, clipBytes } from './voices.js';
import { pieces, weld } from './ghep.js';
let ctx, master, token = 0, now = null, queue = [], running = false, songEl = null;
const raw = new Map(), cache = new Map(); // raw: đoạn đã tải mà chưa giải nén; cache: đoạn đã giải nén, sẵn sàng phát
export const sound = { on: true };
export { clips, songWords, openVoices, fillVoices, voiceFiles } from './voices.js';
export { openJoin, joinId } from './ghep.js';

export function unlock() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); master = ctx.createGain(); master.connect(ctx.destination); }
  if (ctx.state !== 'running') ctx.resume();
}
const made = id => id[0] === '='; // tiếng nối từ hai mảnh, xem ghep.js
/** Tải sẵn vài đoạn sắp đọc tới. Gọi được cả khi bé chưa chạm vào màn hình (lúc đó trình duyệt chưa cho phát tiếng). */
export function fetchSoon(ids) { for (const id of ids.flatMap(q => made(q) ? Object.values(pieces(q)) : q)) if (clips()[id] && !raw.has(id) && !cache.has(id)) { const p = clipBytes(id).catch(() => null); raw.set(id, p); p.then(b => b || raw.delete(id)); } }
function decode(id) {
  if (!clips()[id] && !made(id) || !ctx) return Promise.resolve(null); if (cache.has(id)) return cache.get(id);
  const open = made(id) ? () => join(id) : async () => { const b = await raw.get(id) || await clipBytes(id); raw.delete(id); return b && new Promise((ok, no) => { ctx.decodeAudioData(b, ok, no)?.catch?.(no); }); };
  const p = open().catch(open).catch(() => null); // máy yếu có lúc giải nén trượt: thử thêm một lần
  cache.set(id, p); p.then(b => { if (!b && cache.get(id) === p) cache.delete(id); }); if (cache.size > 90) cache.delete(cache.keys().next().value); return p;
}
/** Giải nén mp3 xong, mỗi trình duyệt chừa ở đầu một khoảng trống khác nhau. Đo một lần bằng đoạn chỉ có một tiếng tách nằm đúng giây 0,1. */
let gap = null; const late = () => gap ||= decode('tach').then(b => { if (!b) return gap = null; const d = b.getChannelData(0); let k = 0; for (let i = 1; i < d.length; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; return k / b.sampleRate - .1; });
async function join(id) {
  const c = pieces(id); if (!c.a) return decode(c.b); const [a, b, t] = await Promise.all([decode(c.a), decode(c.b), late()]); if (!a || !b || t === null) return null;
  const y = weld(a.getChannelData(0), b.getChannelData(0), a.sampleRate, c, t), out = ctx.createBuffer(1, y.length, a.sampleRate); out.getChannelData(0).set(y); return out;
}
/** Chuẩn bị sẵn một đoạn. Trả về false nếu không có tiếng để phát. */
export const ready = async id => !!await decode(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
async function playClip(id, my, opt = {}) {
  const b = await Promise.race([decode(id), wait(5000)]); if (my !== token) return false; // mạng quá chậm thì bỏ qua tiếng, không bắt bé chờ
  const len = clips()[id]?.[3] || .6, from = opt.from || 0, dur = Math.max(.08, (opt.to ?? (b ? b.duration : len)) - from);
  opt.onStart?.(id, dur);
  if (b && sound.on) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.connect(g); g.connect(master); const t = ctx.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .012); if (opt.to) { g.gain.setValueAtTime(1, t + dur - .03); g.gain.linearRampToValueAtTime(0, t + dur); } s.start(t, from, dur); now = s; }
  const t0 = performance.now(), T = dur * 1000 + (opt.gap ?? 90);
  while (performance.now() - t0 < T) { if (my !== token) return false; opt.tick?.((performance.now() - t0) / 1000 + from); await wait(Math.min(30, Math.max(4, T - (performance.now() - t0)))); }
  return true;
}
/** Đọc ngay một dãy đoạn, ngắt mọi thứ đang đọc. Trả về false nếu bị ngắt giữa chừng. */
export async function say(ids, opt = {}) {
  hush(); const my = token; running = true; ids = [].concat(ids); for (const id of ids) if (typeof id === 'string') decode(id); // tải và giải nén cả dãy từ đầu để các đoạn nối nhau không bị ngắt
  for (const id of ids) { if (typeof id === 'number') { await wait(id); if (my !== token) return false; continue; } if (!await playClip(id, my, opt)) return false; }
  if (my === token) { running = false; next(); } return my === token;
}
/** Xếp hàng: đọc sau khi câu đang đọc xong. Bỏ qua nếu hàng đã dài. */
export function later(ids, opt) { if (queue.length > 1) return; queue.push([ids, opt]); if (!running) next(); }
function next() { const q = queue.shift(); if (!q) return; const rest = queue; queue = []; const p = say(q[0], q[1]); queue = rest; return p; }
export function hush() { token++; running = false; queue = []; try { now?.stop(); } catch { /* đã dừng */ } now = null; }
export const speaking = () => running;

// ---------- Tiếng động ----------
function tone(f, t, d, type, v, f2) { if (!ctx || !sound.on) return; const o = ctx.createOscillator(), g = ctx.createGain(), T = ctx.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .008); g.gain.exponentialRampToValueAtTime(.0008, T + d); o.connect(g); g.connect(master); o.start(T); o.stop(T + d + .05); }
export const sfx = {
  tap: () => tone(520, 0, .07, 'triangle', .10, 700),
  drop: () => { tone(260, 0, .16, 'sine', .3, 90); tone(900, 0, .03, 'triangle', .06); },
  plop: () => { tone(620, 0, .07, 'sine', .05, 210); tone(1150, .05, .05, 'sine', .022, 1700); },
  good: () => [659, 784, 1047].forEach((f, i) => tone(f, i * .09, .3, 'triangle', .13)),
  no: () => tone(300, 0, .22, 'sine', .14, 210),
  join: () => { tone(392, 0, .12, 'triangle', .14); tone(523, .1, .22, 'triangle', .14); },
  alarm: () => { for (let i = 0; i < 3; i++) tone(740, i * .16, .09, 'triangle', .12, 980); },
  seed: () => tone(1200, 0, .09, 'sine', .07, 1700),
  mat: (m, k = 1) => { // tiếng chạm vào từng loại chất
    if (m === 'liquid') { tone(300, 0, .14, 'sine', .13 * k, 130); tone(520, .07, .10, 'sine', .07 * k, 760); } else if (m === 'soft') tone(170, 0, .12, 'sine', .20 * k, 80);
    else if (m === 'crisp') for (const [f, d] of [[1500, 0], [1100, .025], [1900, .05]]) tone(f, d, .03, 'square', .035 * k, f * .5); else if (m === 'grain') for (let i = 0; i < 6; i++) tone(2400 + i * 330, i * .03, .02, 'triangle', .05 * k);
    else if (m === 'glass') { tone(2300, 0, .35, 'sine', .08 * k); tone(3480, 0, .22, 'sine', .04 * k); } else { tone(900, 0, .05, 'triangle', .14 * k, 420); tone(1500, .01, .03, 'square', .03 * k, 700); } },
  note: f => { tone(f, 0, .9, 'sine', .26); tone(f * 3.98, 0, .22, 'sine', .07); tone(f * 2, 0, .5, 'triangle', .05); }
};
// ---------- Tiếng mưa, tiếng gió: tự làm từ tiếng ồn, nhỏ lại khi có người đang đọc ----------
let airNow = null;
export function air(kind) {
  if (airNow) { const n = airNow; airNow = null; try { n.g.gain.setTargetAtTime(0, ctx.currentTime, .35); n.s.stop(ctx.currentTime + 2); n.lfo?.stop(ctx.currentTime + 2); } catch { /* đã dừng */ } }
  if (!kind || !ctx) return; const R = ctx.sampleRate, n = R * 5, b = ctx.createBuffer(1, n, R), d = b.getChannelData(0), wind = kind === 'wind', F = R >> 1; let y = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; y = wind ? (y + .03 * w) / 1.03 : w; d[i] = wind ? y * 3.4 : w * (.5 + (Math.random() < .0009 ? 2.4 : 0)); } for (let i = 0; i < F; i++) d[i] = d[i] * i / F + d[n - F + i] * (1 - i / F); // nối đầu với đuôi để lặp không vấp
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), h = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - F) / R; f.type = wind ? 'bandpass' : 'highpass'; f.frequency.value = wind ? 420 : 900; f.Q.value = wind ? .8 : .3; h.type = 'lowpass'; h.frequency.value = wind ? 1600 : 6200; g.gain.value = 0; s.connect(f); f.connect(h); h.connect(g); g.connect(master); s.start(); airNow = { s, f, g, v: 0, base: wind ? .5 : .14, wind };
}
/** Gọi mỗi khung hình: k là mưa hay gió đang mạnh cỡ nào, từ 0 tới 1. */
export function breathe(k) { const n = airNow; if (!n) return; n.v += (k * (running ? .42 : 1) * (sound.on ? 1 : 0) - n.v) * .06; n.g.gain.value = n.v * n.base; if (n.wind) n.f.frequency.value = 260 + 420 * n.v; }
// ---------- Bài hát ----------
export function playSong(id, from, onEnd) { stopSong(); hush(); songEl = new Audio(`audio/${id}.mp3`); songEl.muted = !sound.on; songEl.onended = () => { songEl = null; onEnd(); }; songEl.onerror = () => { songEl = null; onEnd(true); }; const go = () => { try { songEl.currentTime = from; } catch { /* chưa tua được */ } }; songEl.addEventListener('loadedmetadata', go, { once: true }); songEl.play()?.catch(() => { if (songEl) { songEl = null; onEnd(true); } }); }
export function stopSong() { if (songEl) { songEl.onended = null; songEl.onerror = null; songEl.pause(); songEl = null; } }
export const songTime = () => songEl ? songEl.currentTime : -1;
export function setSound(on) { sound.on = on; if (!on) { try { now?.stop(); } catch { /* đã dừng */ } } if (songEl) songEl.muted = !on; }
export const suspend = () => { ctx?.suspend(); songEl?.pause(); };
export const resume = () => { ctx?.resume(); songEl?.play()?.catch(() => {}); };
