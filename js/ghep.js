// Nối tiếng bằng giọng cô cho màn Tự ghép. Bé ghép được gần 15 nghìn tiếng, không thu hết được, nên cô thu từng mảnh:
// mỗi phụ âm đi liền một mẩu nguyên âm (260 cặp như b+a, kh+o, th+uy, mỗi cặp ba mức cao độ), và mỗi vần đủ các thanh.
// Hai mảnh cùng ngân một nguyên âm ở cùng một cao độ, nên nối ngay giữa nguyên âm đó thì nghe như một tiếng đọc liền.
// Mọi mảnh nằm trong một tệp giọng riêng, bảng chỉ chỗ nằm ở cuối tệp ấy (đoạn 'ghep').
import { clips, clipBytes } from './voices.js';
import { stopped } from './vn.js';
const TONES = ['ngang', 'huyen', 'sac', 'hoi', 'nga', 'nang'], PITCH = [193, 249, 282]; // Hz ở chỗ nối: các thanh khác, thanh ngang, vần tắc thanh sắc
const SOUND = { c: 'k', q: 'k', qu: 'k', ch: 'c', tr: 'c', d: 'z', gi: 'z', gh: 'g', ng: 'ŋ', ngh: 'ŋ', nh: 'ɲ', ph: 'f', kh: 'x', x: 's' }; // chữ khác mà âm giống thì dùng chung một mảnh
const RUDE = new Set(['đ|it|nang', 'đ|u|nang', 'đ|eo|sac', 'đ|i|nga', 'đ|iêm|sac', 'l|ôn|huyen', 'k|ăc|nang', 'b|uôi|huyen', 'n|ưng|sac']); // tiếng tục: chỉ đánh vần, không đọc liền
let tab = null, job = null;

/** Lấy bảng chỉ chỗ, gọi khi bé vào màn Tự ghép. Trượt thì trả về null, lần gọi sau lấy lại. */
export const openJoin = () => job ||= (async () => {
  const t = JSON.parse(new TextDecoder().decode(await clipBytes('ghep'))), all = clips(), pack = all.ghep[0], ri = new Map(); let at = t.at, i = 0;
  const add = id => { all[id] = [pack, at, t.n[i], 0]; at += t.n[i]; return { id, v: t.v[i++] / 1000 }; }; // v: nguyên âm bắt đầu ở giây thứ mấy trong mảnh
  const on = new Map(t.on.map((o, k) => [o, { k, u: t.vo.map(v => PITCH.map((_, x) => add(`~${o}+${v}${x}`))) }])); let row = 0;
  for (const [r, vo, tones] of t.ri) { const u = { vo, t: {}, row: {} }; for (const d of tones) { u.t[TONES[d]] = add(`~${r}${d}`); if (vo >= 0) u.row[TONES[d]] = row++; } ri.set(r, u); }
  return tab = { on, ri, cut: Uint8Array.from(atob(t.cut), c => c.charCodeAt(0)) };
})().catch(() => job = null);

/** Tên của tiếng ghép để đưa cho say(). on, rime lấy từ compose(). Trả về null nếu không đủ mảnh, '' nếu là tiếng không nên đọc. */
export function joinId(on, rime, tone) {
  if (!tab) return null; const o = SOUND[on] ?? on, r = ((on === 'qu' ? 'w' : '') + rime).replace(/^o(?=[aăe])|^u(?=[âêơy])/, 'w').replace(/^(w?)y/, '$1i'), u = tab.ri.get(r), id = `${o}|${r}|${tone}`;
  if (RUDE.has(id)) return ''; return !u?.t[tone] || (u.vo < 0 ? o !== 'k' : o && !tab.on.has(o)) ? null : '=' + id;
}
/** Các mảnh của một tiếng ghép và giờ nối. Vần đứng một mình thì chỉ có b. */
export function pieces(id) {
  const [o, r, t] = id.slice(1).split('|'), u = tab.ri.get(r), b = u.t[t]; if (!o || u.vo < 0) return { b: b.id };
  const x = t === 'ngang' ? 1 : t === 'sac' && stopped(r) ? 2 : 0, c = tab.on.get(o), a = c.u[u.vo][x], q = tab.cut[u.row[t] * tab.on.size + c.k]; // q: nối ở giờ nào thì hai mảnh giống nhau nhất, tính sẵn
  return { a: a.id, b: b.id, p: a.v + .03 + .005 * Math.floor(q / 13), q: b.v + .02 + .005 * (q % 13), f: PITCH[x], level: stopped(r) ? .17 : .145 };
}
/** Nối mảnh a (từ đầu tới giây p) với mảnh b (từ giây q). late: số giây trống mà trình duyệt chừa ở đầu mỗi mảnh. */
export function weld(a, b, sr, { p, q, f, level }, late) {
  const W = Math.round(.009 * sr), i = Math.round((p + late) * sr); let j = Math.round((q + late) * sr);
  const loud = (u, k) => { let s = 1e-9; for (let n = k - 2 * W; n < k + 2 * W; n++) s += (u[n] || 0) ** 2; return Math.sqrt(s); }, gain = Math.min(2.5, Math.max(.4, loud(b, j) / loud(a, i)));
  // Dời b trong nửa nhịp rung của giọng, tới chỗ hai làn sóng trùng nhau nhất. Chỉ so phần trầm: lấy trung bình trên một phần nghìn giây.
  const far = Math.round(sr / f / 2) + 4, H = Math.round(sr / 1800), low = (u, from, n) => { const y = new Float32Array(n); let s = 0; for (let k = from - H; k < from + H; k++) s += u[k] || 0; for (let k = 0; k < n; k++) { s += u[from + k + H] || 0; y[k] = s; s -= u[from + k - H] || 0; } return y; };
  const A = low(a, i - W, 2 * W), B = low(b, j - W - far, 2 * W + 2 * far); let best = -2, move = 0;
  for (let d = 0; d <= 2 * far; d += 2) { let s = 0, e = 1e-9; for (let k = 0; k < 2 * W; k++) { s += A[k] * B[d + k]; e += B[d + k] ** 2; } s /= Math.sqrt(e); if (s > best) { best = s; move = d - far; } }
  j += move; const from = Math.round((late - .012) * sr), n = i - W - from, y = new Float32Array(n + b.length - j + W);
  for (let k = 0; k < n; k++) y[k] = (a[from + k] || 0) * gain; for (let k = 0; k < 2 * W; k++) { const m = Math.sin(k / (2 * W - 1) * Math.PI / 2) ** 2; y[n + k] = (a[i - W + k] || 0) * gain * (1 - m) + (b[j - W + k] || 0) * m; }
  y.set(b.subarray(j + W), n + 2 * W);
  // Tiếng nào cũng to như nhau, bằng các tiếng cô thu liền: chỉnh theo độ to trung bình của phần có tiếng, đỉnh sóng không quá .95.
  const S = Math.round(.01 * sr), box = []; for (let k = 0; k + S <= y.length; k += S) { let s = 0; for (let m = k; m < k + S; m++) s += y[m] ** 2; box.push(s / S); }
  const top = Math.max(...box), on = box.filter(s => s > top / 100), g = Math.min(level / Math.sqrt(on.reduce((s, x) => s + x) / on.length), .95 / y.reduce((m, v) => Math.max(m, Math.abs(v)), 0)); return y.map(v => v * g);
}
