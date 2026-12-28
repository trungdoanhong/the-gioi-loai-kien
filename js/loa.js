// Bộ phát tiếng của app, và việc giữ cho nó luôn sống.
// Điện thoại có thể ngắt tiếng của trang bất cứ lúc nào: có cuộc gọi, chuông báo, app khác phát tiếng, khoá màn hình, đổi tai nghe. Xong việc, máy không phải lúc nào cũng bật lại.
// Có khi trang biết (state khác 'running'), có khi máy vẫn báo đang chạy mà đồng hồ của bộ phát đứng yên, có khi đồng hồ chạy mà loa vẫn câm. Không ai gọi dậy thì app im mãi, dù bé vẫn chơi được.
// Vì vậy mỗi lần bé chạm, mỗi khi app hiện lại và cứ hai giây một lần, app xem lại bộ phát: im thì gọi dậy, gọi không dậy thì thay bộ phát mới.
const AC = window.AudioContext || window.webkitAudioContext, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
const ua = navigator.userAgent; export const ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export let ctx = null, master = null, lab = null; // lab: chỉ để giải nén, không bao giờ bị thay, nên đoạn đã giải nén dùng được với mọi bộ phát
export const on = { made() {}, woke() {} }, tally = { cut: 0 }; // made: vừa thay bộ phát, woke: bé vừa chạm hoặc tiếng vừa chạy lại; cut: máy đã ngắt tiếng mấy lần
let away = 0, lost = 0; // away: app bị ẩn từ lúc nào, 0 là đang hiện; lost: tổng thời gian đã bị ẩn
let worn = false, dead = false, fresh = true; // worn: từng bị ngắt, có thể câm mà không báo; dead: gọi mãi không dậy. Cả hai đều chờ lần chạm tới để thay. fresh: còn được thay ngoài lúc chạm, mỗi lần chạm được một lần
let fixing = null, failed = -1e9, tries = 0, mends = 0, skip = 0, seen = null; // tries, mends: gọi hụt và chữa được mấy lần từ lần chạm cuối, để lúc không ai chơi thì xem thưa dần
const wait = ms => new Promise(ok => setTimeout(ok, ms));
/** Gọi một lệnh của bộ phát mà không sợ nó báo lỗi. */
const ask = (o, f) => { try { return Promise.resolve(o[f]()).catch(() => 0); } catch { return Promise.resolve(); } };
/** Xem n lần, mỗi lần cách nhau 25 phần nghìn giây: đồng hồ của bộ phát có nhích lên không. Đếm lần chứ không đếm giờ, vì lúc máy bận thì tin báo về trễ. */
const beats = async (c, n) => { for (const t = c.currentTime; n-- > 0 && !away;) { await wait(25); if (c.state === 'running' && c.currentTime > t) return true; } return false; };
/** Đồng hồ để đọc theo. Nó đứng yên trong lúc app bị ẩn, nên quay lại là đọc tiếp đúng chỗ. */
export const clock = () => (away || performance.now()) - lost;

function build() {
  let c; try { c = new AC(); } catch { return; } // máy không cho thêm thì dùng tiếp bộ cũ
  const old = ctx; ctx = c; master = c.createGain(); master.connect(c.destination); worn = dead = false; seen = null; failed = -1e9;
  if (!lab) try { lab = new OC(1, 1, c.sampleRate >= 44100 && c.sampleRate <= 96000 ? c.sampleRate : 44100); } catch { lab = c; }
  c.onstatechange = () => { if (c !== ctx || away || fixing || c.state === 'running' || c.state === 'closed') return; tally.cut++; worn = true; fresh = false; skip = 0; heal(); };
  c.onerror = () => { worn = true; look(); };
  if (old) { old.onstatechange = old.onerror = null; if (old !== lab) ask(old, 'close'); on.made(); }
}
/** Gọi bộ phát dậy: bật lại, không được thì thay bộ mới. Trả về true nếu tiếng chạy. */
const heal = () => fixing ||= (async () => {
  const c = ctx, off = () => away || c !== ctx, end = () => !away && beats(ctx, 40); // off: app vừa bị ẩn, hoặc bé vừa chạm nên bộ phát đã được thay
  if (c.state === 'running') { if (await beats(c, 14)) return true; if (off()) return end(); tally.cut++; await Promise.race([ask(c, 'suspend'), wait(300)]); if (off()) return end(); }
  mends++; ask(c, 'resume'); if (await beats(c, ios ? 40 : 20)) return true; if (off()) return end();
  dead = true; if (ios || !fresh) return false; // iPhone chỉ cho bộ phát mới chạy khi bé chạm
  fresh = false; build(); ask(ctx, 'resume'); return beats(ctx, 100);
})().then(ok => { fixing = null; if (ok) { dead = false; tries = 0; failed = -1e9; skip = Math.min(8, mends); on.woke(); } else if (!away) { failed = performance.now(); skip = Math.min(8, 2 ** tries++); } return ok; });
/** Bộ phát đang ngủ hoặc đang được gọi dậy. */
export const asleep = () => !!fixing || ctx?.state !== 'running';
/** Chờ bộ phát dậy, nhiều nhất ms, để tiếng đầu không bị nuốt. stuck: máy báo đang chạy mà đồng hồ đứng yên. Vừa gọi mãi không được thì thôi, không bắt bé chờ. */
export const awake = (ms, stuck) => !(stuck || asleep()) || performance.now() - failed < 10000 ? null : Promise.race([heal(), wait(ms)]);

/** Xem bộ phát còn sống không: state phải là 'running' và đồng hồ phải nhích. */
function look() {
  if (!ctx || away || fixing || document.hidden) return; const n = performance.now(), t = ctx.currentTime, run = ctx.state === 'running';
  if (run && (!seen || t > seen.t)) { seen = { t, n }; dead = false; return; } if (run && n - seen.n < 500) return; heal();
}
setInterval(() => { if (skip > 0) skip--; else look(); }, 2000);

/** Mỗi lần bé chạm. Điện thoại chỉ cho bật tiếng ngay trong lúc chạm, nên việc gọi dậy phải làm liền ở đây. */
function touch() {
  if (away) resume(); if (!ctx) return; fresh = true; skip = mends = 0; // chạm được tức là app đang hiện, dù máy quên báo
  if (ctx.state === 'closed' || ((worn || dead) && !(fixing && ctx.state === 'running'))) build(); if (ctx.state !== 'running') ask(ctx, 'resume'); hum(); look(); on.woke();
}
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, touch, { capture: true, passive: true });
addEventListener('pageshow', e => { if (e.persisted) resume(); });
addEventListener('focus', () => { if (ios) worn = !!ctx; look(); }); // iPhone: vừa có cuộc gọi hay bảng thông báo che lên thì bộ phát cũ hay câm dù vẫn báo đang chạy

/** Bật tiếng, gọi trong một lần chạm. anew: thay luôn bộ phát mới. */
export function unlock(anew) {
  if (!AC) return; if (!ctx) try { navigator.audioSession.type = 'playback'; } catch { /* máy không có */ } // iPhone đang gạt nút im lặng thì giọng đọc vẫn nghe được, như bài hát
  if (!ctx || anew) build(); touch();
}
export function suspend() { away ||= performance.now(); if (ctx) ask(ctx, 'suspend'); still?.pause(); }
export function resume() { if (away) { lost += performance.now() - away; away = 0; } if (!ctx) return; if (ios) worn = true; fresh = true; skip = 0; seen = null; heal(); }

/** iPhone đời cũ (trước iOS 16.4) không có audioSession: gạt nút im lặng là giọng đọc tắt theo, trừ khi trang đang phát một tệp nhạc. Nên cho một tệp im lặng phát lặp lại. */
let still = null;
function hum() {
  if (!ios || navigator.audioSession) return;
  if (!still) { const n = 4000, u = new Uint8Array(44 + n).fill(128), v = new DataView(u.buffer), s = (at, t) => { for (let i = 0; i < 4; i++) u[at + i] = t.charCodeAt(i); }; s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); still = new Audio('data:audio/wav;base64,' + btoa(String.fromCharCode(...u))); still.loop = true; still.setAttribute('x-webkit-airplay', 'deny'); }
  if (still.paused) ask(still, 'play');
}
