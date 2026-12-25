// Ảnh bề mặt chụp gần (đất, gỗ, trái cây...) và chất liệu dùng ảnh theo ba hướng, để không cần trải UV.
import * as THREE from '../lib/three.module.min.js';
const T = {};
const load = n => new Promise(ok => { const i = new Image(); i.onload = () => ok(T[n] = i); i.onerror = () => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#c9b190'; g.fillRect(0, 0, 4, 4); ok(T[n] = c); }; i.src = `tex/${n}.webp`; });
export const ready = Promise.all(['top', 'wall', 'wood', 'garden', 'round', 'swatch'].map(load));
const made = {}, all = [], bumpy = new Set(); let aniso = 4, bumpOn = true;
/** Ảnh nguyên (cell bỏ trống) hoặc một ô trong bảng 3x3. */
export function tex(n, cell) {
  return made[n + cell] ||= (() => {
    let src = T[n]; if (cell !== undefined) { const c = document.createElement('canvas'), w = src.width / 3; c.width = c.height = 256; c.getContext('2d').drawImage(src, cell % 3 * w, Math.floor(cell / 3) * w, w, w, 0, 0, 256, 256); src = c; }
    const t = new THREE.Texture(src); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true; all.push(t);
    const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data, k = new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); t.mean = new THREE.Vector3(k.r, k.g, k.b); return t;
  })();
}
const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }
/** Gói chi tiết của một ảnh vào tấm bốn kênh, để mỗi điểm trên màn hình chỉ phải đọc ảnh ba lần thay vì chín:
 *  R = độ sáng so với màu trung bình (lưu căn bậc hai), G = ngả ấm hay lạnh, B và A = độ dốc của bề mặt theo hai chiều.
 *  Các mức thu nhỏ được tính riêng từ màu thật nên nhìn xa không bị tối đi; hàng ảnh xếp từ dưới lên cho khớp với ảnh màu. */
function pack(t) {
  if (t.pack) return t.pack;
  const im = t.image, s0 = Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height), N = s0 >= 1024 ? 1024 : s0 >= 512 ? 512 : 256;
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data;
  let w = N, a = new Float32Array(N * N * 3);
  for (let y = 0; y < N; y++) for (let x = 0, o = (N - 1 - y) * N * 4, p = y * N * 3; x < N; x++, o += 4, p += 3) { a[p] = LIN[d[o]]; a[p + 1] = LIN[d[o + 1]]; a[p + 2] = LIN[d[o + 2]]; }
  const m = t.mean, ir = 1 / Math.max(m.x, 1e-3), ig = 1 / Math.max(m.y, 1e-3), ib = 1 / Math.max(m.z, 1e-3);
  // hướng đổi màu chính và độ sáng lớn nhất, lấy ở ảnh gốc
  let cxx = 0, cxy = 0, cxz = 0, cyy = 0, cyz = 0, czz = 0; const hist = new Uint32Array(512);
  for (let i = 0; i < a.length; i += 3) { const r = a[i] * ir, gg = a[i + 1] * ig, b = a[i + 2] * ib, l = (r + gg + b) / 3; hist[Math.min(511, l * 32 | 0)]++; if (l > 1e-3) { const x = r / l - 1, y = gg / l - 1, z = b / l - 1; cxx += l * x * x; cxy += l * x * y; cxz += l * x * z; cyy += l * y * y; cyz += l * y * z; czz += l * z * z; } }
  let ax = [.7071, 0, -.7071]; for (let k = 0; k < 24; k++) { const x = cxx * ax[0] + cxy * ax[1] + cxz * ax[2], y = cxy * ax[0] + cyy * ax[1] + cyz * ax[2], z = cxz * ax[0] + cyz * ax[1] + czz * ax[2], n = Math.hypot(x, y, z); if (n < 1e-9) break; ax = [x / n, y / n, z / n]; }
  let lmax = 16, gmax = 1; for (let i = 511, acc = 0; i >= 0; i--) { acc += hist[i]; if (acc > N * N * .001) { lmax = (i + 1) / 32; break; } }
  const mips = [], cl = v => Math.round(Math.max(-1, Math.min(1, v)) * 127 + 128);
  for (; ;) {
    const h = new Float32Array(w * w); for (let i = 0, j = 0; i < h.length; i++, j += 3) h[i] = .33 * (a[j] + a[j + 1] + a[j + 2]);
    if (!mips.length) { let s = 0; for (let y = 0; y < w; y++) for (let x = 1, i = y * w + 1; x < w; x++, i++) s += Math.abs(h[i] - h[i - 1]); gmax = Math.max(1e-3, s / (w * (w - 1)) * w * 4); }
    const o = new Uint8Array(w * w * 4), k = .5 * w / gmax;
    for (let y = 0; y < w; y++) {
      const yu = Math.min(w - 1, y + 1) * w, yd = Math.max(0, y - 1) * w;
      for (let x = 0; x < w; x++) {
        const i = y * w + x, j = i * 3, r = a[j] * ir, gg = a[j + 1] * ig, b = a[j + 2] * ib, l = (r + gg + b) / 3, c = l > 1e-3 ? (r / l - 1) * ax[0] + (gg / l - 1) * ax[1] + (b / l - 1) * ax[2] : 0;
        o[i * 4] = Math.round(Math.sqrt(Math.min(1, l / lmax)) * 255); o[i * 4 + 1] = cl(c); o[i * 4 + 2] = cl((h[y * w + Math.min(w - 1, x + 1)] - h[y * w + Math.max(0, x - 1)]) * k); o[i * 4 + 3] = cl((h[yu + x] - h[yd + x]) * k);
      }
    }
    mips.push({ data: o, width: w, height: w }); if (w === 1) break;
    const n = w >> 1, b = new Float32Array(n * n * 3); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = (y * n + x) * 3, q = (2 * y * w + 2 * x) * 3, q2 = q + w * 3; for (let c = 0; c < 3; c++) b[p + c] = (a[q + c] + a[q + 3 + c] + a[q2 + c] + a[q2 + 3 + c]) * .25; } a = b; w = n;
  }
  const p = new THREE.DataTexture(mips[0].data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); p.mipmaps = mips; p.generateMipmaps = false; p.wrapS = p.wrapT = THREE.MirroredRepeatWrapping; p.minFilter = THREE.LinearMipmapLinearFilter; p.magFilter = THREE.LinearFilter; p.anisotropy = aniso; p.needsUpdate = true;
  p.k = new THREE.Vector2(lmax, gmax * 255 / 127); p.ax = new THREE.Vector3(ax[0], ax[1], ax[2]).multiplyScalar(255 / 127); all.push(p); return t.pack = p;
}
/** Tính trước chi tiết của một ảnh lớn. Lúc mở app gọi lần lượt từng ảnh, để không dồn hết vào một nhịp. */
export const prepack = n => void pack(tex(n));
/** Phủ ảnh theo ba hướng lên chất liệu. tint: giữ màu của đỉnh, chỉ lấy chi tiết của ảnh. */
export function tri(mat, t, scale = 1, bump = .03, tint = false) {
  const p = tint || bump > 0 ? pack(t) : null; mat.defines = { ...mat.defines };
  if (tint) mat.defines.TRI_TINT = ''; else if (p) { bumpy.add(mat); if (bumpOn) mat.defines.TRI_BUMP = ''; }
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { triMap: { value: tint ? null : t }, triPack: { value: p }, triS: { value: scale }, triB: { value: bump }, triK: { value: p ? p.k : new THREE.Vector2(1, 1) }, triAx: { value: p ? p.ax : new THREE.Vector3() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float triS, triB; varying vec3 vOP; varying vec3 vON;
#if defined( TRI_TINT ) || defined( TRI_BUMP )
uniform sampler2D triPack; uniform vec2 triK; vec3 triGq;
#endif
#ifdef TRI_TINT
uniform vec3 triAx;
#else
uniform sampler2D triMap;
#endif`)
      .replace('#include <map_fragment>', `vec3 bw = pow(abs(normalize(vON)) + .001, vec3(5.)); bw /= bw.x + bw.y + bw.z; vec3 q = vOP * triS;
#if defined( TRI_TINT ) || defined( TRI_BUMP )
        vec4 pa = texture2D(triPack, q.zy), pb = texture2D(triPack, q.xz), pc = texture2D(triPack, q.xy); vec3 sg = 1. - 2. * mod(floor(q), 2.);
        vec2 ga = (pa.ba - .50196) * sg.zy, gb = (pb.ba - .50196) * sg.xz, gc = (pc.ba - .50196) * sg.xy;
        triGq = (bw.x * vec3(0., ga.y, ga.x) + bw.y * vec3(gb.x, 0., gb.y) + bw.z * vec3(gc.x, gc.y, 0.)) * triK.y;
#endif
#ifdef TRI_TINT
        diffuseColor.rgb *= dot(bw, vec3(pa.r * pa.r, pb.r * pb.r, pc.r * pc.r)) * triK.x * (1. + (dot(bw, vec3(pa.g, pb.g, pc.g)) - .50196) * triAx);
#else
        diffuseColor.rgb *= texture2D(triMap, q.zy).rgb * bw.x + texture2D(triMap, q.xz).rgb * bw.y + texture2D(triMap, q.xy).rgb * bw.z;
#endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#if defined( TRI_TINT ) || defined( TRI_BUMP )
        { float hx = dot(triGq, dFdx(q)), hy = dot(triGq, dFdy(q));
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; vec3 gr = sign(det) * (hx * r1 + hy * r2) * triB; normal = normalize(abs(det) * normal - gr); }
#endif`);
  };
  mat.customProgramCacheKey = () => 'tri3'; return mat;
}
/** Đổi mức chi tiết khi máy chậm. a: mức lọc ảnh khi nhìn xiên; b: đồ vật có vân nổi hay không (đất luôn có, vì không tốn thêm). */
export function setDetail(a, b) {
  if (a !== aniso) { aniso = a; for (const t of all) { t.anisotropy = a; t.needsUpdate = true; } }
  if (b !== bumpOn) { bumpOn = b; for (const m of bumpy) { if (b) m.defines.TRI_BUMP = ''; else delete m.defines.TRI_BUMP; m.needsUpdate = true; } }
}
/** Ảnh nền riêng cho từng cảnh. */
export function photo(n) { const t = new THREE.Texture(T[n]); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
/** Vân nhăn li ti như vỏ đầu kiến. */
export function rugose() {
  if (made.rug) return made.rug; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round'; let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { const x = R() * 512, y = R() * 512, v = R() < .5 ? 60 + R() * 50 : 165 + R() * 70, a = (R() - .5) * .9; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1 + R() * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (5 + R() * 14), y + Math.sin(a) * (5 + R() * 14)); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.mean = new THREE.Vector3(.29, .29, .29); all.push(t); return made.rug = t;
}
