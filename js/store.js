// Lưu đàn kiến và việc học: trên máy này trước, và trong kho riêng của người dùng nếu trang có cấp.
const KEY = 'the-gioi-loai-kien.v1';
let doc = null, dirty = null, pushT = 0;
export function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
export function save(data) {
  data.savedAt = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* máy chặn lưu */ }
  dirty = data; const wait = 20000 - (Date.now() - pushT); clearTimeout(save.t); save.t = setTimeout(push, Math.max(600, wait));
}
async function push() { if (!doc || !dirty) return; const d = dirty; dirty = null; pushT = Date.now(); try { await doc.set(JSON.parse(JSON.stringify(d))); } catch { /* lần lưu sau sẽ thử lại */ } }
/** Nối với kho riêng. onNewer(data) được gọi nếu máy khác đã lưu bản mới hơn. */
export async function connect(localAt, onNewer) {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const d = db.doc('data/users/' + id + '/colony'); const s = await d.get();
    if (s.metadata?.fromCache && !s.exists) return; if (s.exists) { const v = JSON.parse(JSON.stringify(s.data())); if ((v.savedAt || 0) > (localAt || 0) + 1000) onNewer(v); }
    doc = d; if (dirty) push();
  } catch { /* không có kho: vẫn chạy bằng bộ nhớ của máy */ }
}
