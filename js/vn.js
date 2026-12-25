// Ghép âm đầu + vần + thanh thành tiếng, đúng luật chính tả. Dấu thanh đặt ở âm chính, theo Quyết định 1989/QĐ-BGDĐT (hoà, thuỷ, bìa, biển).
export const MARK = { ngang: '', huyen: '\u0300', sac: '\u0301', hoi: '\u0309', nga: '\u0303', nang: '\u0323' };
export const TONE_NAME = { ngang: 'ngang', huyen: 'huyền', sac: 'sắc', hoi: 'hỏi', nga: 'ngã', nang: 'nặng' };
export const ONSETS = ['', 'b', 'c', 'ch', 'd', 'đ', 'g', 'gh', 'gi', 'h', 'k', 'kh', 'l', 'm', 'n', 'ng', 'ngh', 'nh', 'p', 'ph', 'qu', 'r', 's', 't', 'th', 'tr', 'v', 'x'];
const FRONT = /^[ieêy]/, ROUND = /^(o[aăe]|u[âêơy])/; // âm đệm đứng đầu vần: oa, oe, uê, uy...
export const stopped = r => /(p|t|c|ch)$/.test(r);
/** Đặt dấu thanh lên âm chính của vần. */
export function mark(rime, tone, on = '') {
  if (!MARK[tone]) return rime; const v = rime.match(/^[aăâeêioôơuưy]+/)[0], tail = rime.slice(v.length); let i;
  const hat = [...v].findLastIndex(c => 'ăâêôơ'.includes(c)); // chữ có mũ, có móc nhận dấu (ươ thì đặt ở ơ)
  if (hat >= 0) i = hat; else if (v.length === 1) i = 0; else if (v === 'oo') i = 1; else if (/^(oa|oe|uy)/.test(v) && on !== 'qu') i = 1; else i = 0; // hoà, khoẻ, thuỷ; còn ai, ao, ia, ua, ưa đặt ở chữ đầu
  const c = [...v]; c[i] = (c[i] + MARK[tone]).normalize('NFC'); return c.join('') + tail;
}
/** Trả về { text, why }: text là cách viết đúng; why là luật cần nhớ nếu ghép y nguyên thì sai; bad nếu không thể có tiếng này. */
export function compose(on, rime, tone = 'ngang') {
  let o = on, r = rime, why = null, bad = false; const front = FRONT.test(r);
  if (stopped(r) && tone !== 'sac' && tone !== 'nang') return { text: '', bad: true, why: 'stop' };
  if (ROUND.test(r) && ['c', 'k', 'qu'].includes(o)) { if (o !== 'qu') why = 'q'; o = 'qu'; r = r.slice(1); } // cờ + oa viết là qua
  else if (o === 'qu') { if (/^[oôơuư]/.test(r) && r !== 'ơ') return { text: '', bad: true, why: 'qu' }; if (r[0] === 'i') { r = 'y' + r.slice(1); why = 'quy'; } }
  else if (o === 'c' && front) { o = 'k'; why = 'k'; } else if (o === 'k' && !front) { o = 'c'; why = 'k'; }
  else if (o === 'g' && front) { o = 'gh'; why = 'gh'; } else if (o === 'gh' && !front) { o = 'g'; why = 'gh'; }
  else if (o === 'ng' && front) { o = 'ngh'; why = 'ngh'; } else if (o === 'ngh' && !front) { o = 'ng'; why = 'ngh'; }
  else if (o === 'gi' && r[0] === 'i') { r = mark(r, tone, 'gi'); return { text: 'g' + r, on: 'gi', rime, why: 'gi' }; }
  if (o === '' && /^iê/.test(r)) { r = 'y' + r.slice(1); why = 'ye'; } else if (o && o !== 'qu' && /^yê/.test(r)) { r = 'i' + r.slice(1); why = 'ye'; } // yêu, yến nhưng kiến
  return { text: o + mark(r, tone, o), on: o, rime: r, why, bad };
}
/** Tách một tiếng đã viết đúng thành thanh và phần không dấu. */
export function tone(w) { const d = w.normalize('NFD'); for (const t in MARK) if (MARK[t] && d.includes(MARK[t])) return [t, d.replace(MARK[t], '').normalize('NFC')]; return ['ngang', w]; }
/** Tìm âm đầu của tiếng w khi biết vần r. */
export function split(w, r) { const [t] = tone(w); for (const o of ONSETS) if (compose(o, r, t).text === w && !(o === 'c' || o === 'g' || o === 'ng' || o === 'k' ? compose(o, r, t).on !== o : false)) return { on: o, tone: t }; return null; }
