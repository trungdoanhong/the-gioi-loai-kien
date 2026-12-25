// Cài app lên máy và chạy không cần mạng. Chỉ bật ở bản trên web riêng (GitHub Pages) và khi thử tại máy; trang trên Claude không dùng.
const own = /\.github\.io$/.test(location.hostname) || ['localhost', '127.0.0.1'].includes(location.hostname);
const installed = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua), inApp = /FBAN|FBAV|Zalo|Instagram|Line\//i.test(ua);
let ask = null, box = null, done = 0, total = 0, ready = false, failed = false;
const sw = own ? navigator.serviceWorker : null, fresh = { had: !!sw?.controller, due: false, left: 0, look: Date.now(), idle: () => true, tell: () => 0 };
// Bản mới tải xong thì có hiệu lực ngay. Bé chưa vào chơi: mở lại trang để dùng luôn. Đang chơi: để lần mở sau, hoặc khi bé rời app hơn 5 phút rồi quay lại.
// Lần đầu vào trang thì chưa có bản cũ nên không cần mở lại.
sw?.addEventListener('controllerchange', () => { if (fresh.had) { fresh.due = true; if (fresh.idle() && once()) { fresh.tell(); location.reload(); } } fresh.had = true; });
/** Mỗi phút tự mở lại nhiều nhất một lần, phòng khi máy chủ lúc trả bản cũ lúc trả bản mới. */
function once() { try { const now = Date.now(); if (now - (+sessionStorage.getItem('fresh') || 0) < 6e4) return false; sessionStorage.setItem('fresh', now); } catch { /* máy chặn lưu */ } return true; }
if (sw) document.addEventListener('visibilitychange', () => {
  const now = Date.now(); if (document.hidden) { fresh.left = now; return; } if (fresh.due && now - fresh.left > 3e5) { location.reload(); return; }
  if (now - fresh.look > 36e5) { fresh.look = now; sw.getRegistration().then(r => r?.update()).catch(() => 0); } // app để mở lâu ngày: mỗi giờ hỏi bản mới một lần
});

const SHARE = '<svg class="share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M7 11H5v10h14V11h-2"/></svg>';
function steps() {
  if (inApp) return `<p>Trang đang mở trong một app khác nên chưa cài được. Hãy mở lại trang này bằng ${ios ? 'Safari' : 'Chrome'}.</p>`;
  if (ios) return `<ol><li>Mở trang này bằng Safari.</li><li>Chạm nút Chia sẻ ${SHARE} (có máy phải chạm nút ba chấm trước).</li><li>Kéo xuống, chọn “Thêm vào MH chính”, rồi chạm Thêm.</li></ol>`;
  if (android) return '<ol><li>Mở trang này bằng Chrome.</li><li>Chạm nút ba chấm ở góc trên.</li><li>Chọn “Thêm vào màn hình chính”, rồi chọn Cài đặt.</li></ol>';
  return '<p>Trên máy tính, dùng Chrome hoặc Edge rồi bấm biểu tượng cài đặt ở cuối thanh địa chỉ. Trên điện thoại hay tablet, mở đúng địa chỉ trang này rồi làm theo hướng dẫn hiện ra.</p>';
}
function draw() {
  if (!box) return; box.textContent = ''; const add = h => box.insertAdjacentHTML('beforeend', h);
  add('<h3>Cài app lên máy</h3>');
  if (installed()) add('<p>App đã được cài và đang chạy từ màn hình chính.</p>');
  else if (ask) { add('<p>Cài xong, app nằm ở màn hình chính như mọi app khác.</p>'); const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.id = 'install'; b.innerHTML = '<span>Cài app</span>'; b.onclick = async () => { const a = ask; ask = null; a.prompt(); await a.userChoice.catch(() => 0); draw(); }; box.append(b); }
  else add(steps());
  add(`<p id="offline" role="status">${ready ? 'Đã tải đủ. App chạy được cả khi không có mạng.' : failed ? 'Chưa tải đủ để chạy khi không có mạng. Hãy mở lại app lúc có mạng.' : total ? `Đang tải để chạy không cần mạng: ${Math.round(100 * done / total)}%. Cứ để app mở.` : 'Lần đầu mở cần có mạng để tải khoảng 18 MB.'}</p>`);
}
async function go() { try { const r = await sw.register('sw.js', { updateViaCache: 'none' }); if (fresh.had) r.update().catch(() => 0); if (r.active) ready = true; draw(); sw.ready.then(() => { ready = true; draw(); }); navigator.storage?.persist?.().catch(() => 0); } catch { failed = true; draw(); } }
sw?.addEventListener('message', e => { const m = e.data || {}; if (m.t === 'got') { done = m.n; total = m.of; failed = false; } else if (m.t === 'fail') failed = !ready; draw(); });
if (sw) fresh.had || document.readyState === 'complete' ? go() : addEventListener('load', go);
addEventListener('beforeinstallprompt', e => { if (!sw) return; e.preventDefault(); ask = e; draw(); }); addEventListener('appinstalled', () => { ask = null; draw(); });

/** idle(): bé chưa vào chơi. tell(): báo trên màn chờ là đang mở bản mới. */
export function pwa(place, idle, tell) { if (!sw) return; Object.assign(fresh, { idle, tell }); box = document.createElement('div'); box.id = 'pwa'; place.before(box); draw(); }
