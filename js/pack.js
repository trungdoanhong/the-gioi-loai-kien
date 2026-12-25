// Gói chi tiết của một ảnh bề mặt vào tấm bốn kênh, để mỗi điểm trên màn hình chỉ phải đọc ảnh ba lần thay vì chín:
//  R = độ sáng so với màu trung bình (lưu căn bậc hai), G = ngả ấm hay lạnh, B và A = độ dốc của bề mặt theo hai chiều.
//  Các mức thu nhỏ được tính riêng từ màu thật nên nhìn xa không bị tối đi; hàng ảnh xếp từ dưới lên cho khớp với ảnh màu.
// Việc này khá nặng nên chạy ở luồng phụ (Worker), trong lúc luồng chính dựng cảnh. Trình duyệt không cho dùng luồng phụ thì tex.js gọi thẳng packPixels.
const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }
const byte = v => v <= -1 ? 1 : v >= 1 ? 255 : (v * 127 + 128.5) | 0;

/** Màu thật của ảnh, từng hàng từ dưới lên. */
function linear(d, N) { const a = new Float32Array(N * N * 3); for (let y = 0; y < N; y++) for (let o = (N - 1 - y) * N * 4, p = y * N * 3, e = o + N * 4; o < e; o += 4, p += 3) { a[p] = LIN[d[o]]; a[p + 1] = LIN[d[o + 1]]; a[p + 2] = LIN[d[o + 2]]; } return a; }
/** Thu nhỏ còn một nửa. */
function half(a, w) { const n = w >> 1, b = new Float32Array(n * n * 3), s = w * 3; for (let y = 0, p = 0; y < n; y++) for (let x = 0, q = 2 * y * s; x < n; x++, p += 3, q += 6) { b[p] = (a[q] + a[q + 3] + a[q + s] + a[q + s + 3]) * .25; b[p + 1] = (a[q + 1] + a[q + 4] + a[q + s + 1] + a[q + s + 4]) * .25; b[p + 2] = (a[q + 2] + a[q + 5] + a[q + s + 2] + a[q + s + 5]) * .25; } return b; }
const height = (a, n) => { const h = new Float32Array(n); for (let i = 0, j = 0; i < n; i++, j += 3) h[i] = .33 * (a[j] + a[j + 1] + a[j + 2]); return h; };
/** Hướng đổi màu chính, và độ sáng lớn nhất (bỏ qua một phần nghìn điểm chói nhất). */
function survey(a, ir, ig, ib) {
  let cxx = 0, cxy = 0, cxz = 0, cyy = 0, cyz = 0, czz = 0; const hist = new Uint32Array(512);
  for (let i = 0; i < a.length; i += 3) { const r = a[i] * ir, g = a[i + 1] * ig, b = a[i + 2] * ib, l = (r + g + b) / 3, k = l * 32 | 0; hist[k < 511 ? k : 511]++; if (l > 1e-3) { const x = r / l - 1, y = g / l - 1, z = b / l - 1; cxx += l * x * x; cxy += l * x * y; cxz += l * x * z; cyy += l * y * y; cyz += l * y * z; czz += l * z * z; } }
  let ax = [.7071, 0, -.7071]; for (let k = 0; k < 24; k++) { const x = cxx * ax[0] + cxy * ax[1] + cxz * ax[2], y = cxy * ax[0] + cyy * ax[1] + cyz * ax[2], z = cxz * ax[0] + cyz * ax[1] + czz * ax[2], n = Math.hypot(x, y, z); if (n < 1e-9) break; ax = [x / n, y / n, z / n]; }
  let lmax = 16; for (let i = 511, acc = 0; i >= 0; i--) { acc += hist[i]; if (acc > a.length / 3 * .001) { lmax = (i + 1) / 32; break; } } return { ax, lmax };
}
const slope = (h, w) => { let s = 0; for (let y = 0; y < w; y++) for (let i = y * w + 1, e = i + w - 1; i < e; i++) s += Math.abs(h[i] - h[i - 1]); return Math.max(1e-3, s / (w * (w - 1)) * w * 4); };
function level(a, w, ir, ig, ib, lmax, gmax, ax) {
  const h = height(a, w * w), o = new Uint8Array(w * w * 4), k = .5 * w / gmax, [X, Y, Z] = ax;
  for (let y = 0, i = 0, j = 0; y < w; y++) {
    const up = y < w - 1 ? w : 0, dn = y ? w : 0;
    for (let x = 0; x < w; x++, i++, j += 3) {
      const r = a[j] * ir, g = a[j + 1] * ig, b = a[j + 2] * ib, l = (r + g + b) / 3, q = i * 4;
      o[q] = l >= lmax ? 255 : (Math.sqrt(l / lmax) * 255 + .5) | 0; o[q + 1] = l > 1e-3 ? byte((r / l - 1) * X + (g / l - 1) * Y + (b / l - 1) * Z) : 128;
      o[q + 2] = byte((h[x < w - 1 ? i + 1 : i] - h[x ? i - 1 : i]) * k); o[q + 3] = byte((h[i + up] - h[i - dn]) * k);
    }
  }
  return o;
}
/** d: các điểm ảnh RGBA của ảnh N x N, hàng trên cùng trước. */
export function packPixels(d, N) {
  let R = 0, G = 0, B = 0; for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; }
  const lin = s => { const c = s / (N * N) / 255; return 1 / Math.max(1e-3, c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); }, ir = lin(R), ig = lin(G), ib = lin(B);
  let a = linear(d, N); const { ax, lmax } = survey(a, ir, ig, ib), gmax = slope(height(a, N * N), N), mips = [];
  for (let w = N; ; w >>= 1) { mips.push({ data: level(a, w, ir, ig, ib, lmax, gmax, ax), width: w, height: w }); if (w === 1) break; a = half(a, w); }
  return { mips, lmax, gmax, ax };
}
/** Lấy điểm ảnh của một ảnh, thu về N x N. cell: chỉ lấy một ô trong bảng 3 x 3. */
export function pixels(im, N, cell, cv = document.createElement('canvas')) {
  cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }), w = (im.naturalWidth || im.width) / 3;
  if (cell === undefined) g.drawImage(im, 0, 0, N, N); else g.drawImage(im, cell % 3 * w, Math.floor(cell / 3) * w, w, w, 0, 0, N, N); return g.getImageData(0, 0, N, N).data;
}
if (typeof document === 'undefined') self.onmessage = async ({ data: { id, blob, px, N, cell } }) => {
  try { const d = px || pixels(await createImageBitmap(blob), N, cell, new OffscreenCanvas(N, N)), r = packPixels(d, N); self.postMessage({ id, r }, r.mips.map(m => m.data.buffer)); } catch (e) { self.postMessage({ id, err: String(e) }); }
};
