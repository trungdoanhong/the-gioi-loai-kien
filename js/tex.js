// Ảnh bề mặt chụp gần (đất, gỗ, trái cây...) và chất liệu dùng ảnh theo ba hướng, để không cần trải UV.
import * as THREE from '../lib/three.module.min.js';
import { packPixels, pixels } from './pack.js';
const files = {}, shown = {}, got = {}, made = {}, all = [], bumpy = new Set(), due = new Set(); let aniso = 4, bumpOn = true, sharp = 1024;
/** Cỡ lớn nhất của tấm chi tiết. Màn hình nhỏ không cần tới 1024: dùng ảnh top-s, wall-s nhẹ bằng một phần ba. Gọi trước khi tải ảnh. */
export const setSharp = n => { sharp = n; };

// ---------- Tải ảnh và gói chi tiết. Ảnh nào được dùng tới mới tải; cảnh dựng trước, ảnh về sau thì tự hiện lên. ----------
const need = p => { due.add(p); p.then(() => due.delete(p)); return p; };
/** Còn ảnh nào đang cần mà chưa về không. */
export const pending = () => due.size > 0;
/** Chờ mọi ảnh đang cần về đủ. */
export const settled = async () => { while (due.size) await Promise.all(due); };
const url = n => `tex/${n}${sharp < 1024 && (n === 'top' || n === 'wall') ? '-s' : ''}.webp`;
const grab = n => fetch(url(n)).then(r => { if (!r.ok) throw new Error(n); return r.blob(); }), file = n => files[n] ||= grab(n).catch(() => grab(n)); // mạng chập chờn thì xin lại một lần
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i.decode ? i.decode().then(() => i, () => i) : i); i.onerror = no; i.src = src; });
const flat = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 4; g.fillStyle = '#c9b190'; g.fillRect(0, 0, 4, 4); return c; }; // không tải được ảnh thì dùng một màu đất
const viaBlob = async n => { const u = URL.createObjectURL(await file(n)); try { return await load(u); } finally { URL.revokeObjectURL(u); } }; // dùng chung một lượt tải với luồng phụ
const picture = n => shown[n] ||= (n === 'garden' ? load(url(n)) : viaBlob(n)).catch(() => load(url(n))).catch(flat).then(i => got[n] = i);
/** Chờ riêng một ảnh. */
export const have = n => picture(n);
/** Tải trước, chưa dùng vội. */
export const fetchTex = list => list.forEach(n => file(n).catch(() => 0));

const crew = [], jobs = new Map(); let turn = 0, idle = 0; // hai luồng phụ, nghỉ lâu không có việc thì cho thôi
const giveUp = () => { for (const w of crew) w.terminate(); crew.length = 0; turn = -1; for (const j of jobs.values()) j(null); jobs.clear(); };
function hire() { const w = new Worker(new URL('./pack.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: { id, r } }) => { jobs.get(id)?.(r || null); jobs.delete(id); if (!jobs.size) idle = setTimeout(() => { if (!jobs.size) { for (const x of crew) x.terminate(); crew.length = 0; } }, 20000); }; w.onerror = giveUp; return w; }
async function packed(n, N, cell, px) {
  let r = null; if (turn >= 0) try { const blob = px ? null : await file(n); clearTimeout(idle); const id = ++turn, w = crew[id % 2] ||= hire(), p = new Promise(ok => jobs.set(id, ok)); w.postMessage({ id, blob, px, N, cell }); r = await p; } catch { /* không dùng được luồng phụ thì tự làm bên dưới */ }
  return r || packPixels(px || pixels(await picture(n), N, cell), N);
}
const wrap = t => { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = aniso; all.push(t); t.needsUpdate = true; return t; }, put = (t, im) => { t.dispose(); t.image = im; t.here = t.needsUpdate = true; }; // ảnh chưa về thì dùng tạm một màu trơn, về tới thì thay
/** Ảnh màu. */
function color(n, cell) {
  const t = wrap(new THREE.Texture(flat())); t.colorSpace = THREE.SRGBColorSpace;
  need(picture(n).then(im => { if (cell !== undefined) { const c = document.createElement('canvas'), w = im.width / 3; c.width = c.height = 256; c.getContext('2d').drawImage(im, cell % 3 * w, Math.floor(cell / 3) * w, w, w, 0, 0, 256, 256); im = c; } put(t, im); })); return t;
}
/** Tấm chi tiết, xem pack.js. px: điểm ảnh có sẵn, khi ảnh không nằm trong tệp nào. */
function grain(n, N, cell, px) {
  const p = wrap(new THREE.DataTexture(new Uint8Array([255, 128, 128, 128]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType)); p.generateMipmaps = false; p.minFilter = THREE.LinearMipmapLinearFilter; p.magFilter = THREE.LinearFilter; p.k = new THREE.Vector2(1, 1); p.ax = new THREE.Vector3();
  need(packed(n, N, cell, px).then(r => { p.mipmaps = r.mips; p.k.set(r.lmax, r.gmax * 255 / 127); p.ax.fromArray(r.ax).multiplyScalar(255 / 127); put(p, { data: r.mips[0].data, width: N, height: N }); })); return p;
}
/** Một bề mặt: map là ảnh màu, grain là tấm chi tiết. cell: một ô trong bảng 3 x 3. */
export const tex = (n, cell) => made[n + cell] ||= { get map() { return this.m ||= color(n, cell); }, get grain() { return this.g ||= grain(n, cell !== undefined ? 256 : n === 'wood' ? 512 : sharp, cell); } };
/** Phủ ảnh theo ba hướng lên chất liệu. tint: giữ màu của đỉnh, chỉ lấy chi tiết của ảnh. */
export function tri(mat, t, scale = 1, bump = .03, tint = false) {
  const p = tint || bump > 0 ? t.grain : null, map = tint ? null : t.map; mat.defines = { ...mat.defines };
  if (tint) mat.defines.TRI_TINT = ''; else if (p) { bumpy.add(mat); if (bumpOn) mat.defines.TRI_BUMP = ''; }
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { triMap: { value: map }, triPack: { value: p }, triS: { value: scale }, triB: { value: bump }, triK: { value: p ? p.k : new THREE.Vector2(1, 1) }, triAx: { value: p ? p.ax : new THREE.Vector3() } });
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
export function setDetail(a, b, r) {
  if (a !== aniso) { aniso = a; const g = r.getContext(), x = r.extensions.get('EXT_texture_filter_anisotropic'); for (const t of all) { t.anisotropy = a; const w = t.here && r.properties.get(t).__webglTexture; if (w && x) { r.state.bindTexture(g.TEXTURE_2D, w); g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(a, r.capabilities.getMaxAnisotropy())); } } } // chỉ đổi cách đọc ảnh, không phải gửi lại ảnh
  if (b !== bumpOn) { bumpOn = b; for (const m of bumpy) { if (b) m.defines.TRI_BUMP = ''; else delete m.defines.TRI_BUMP; m.needsUpdate = true; } }
}
/** Ảnh nền. */
export function photo(n) { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; const set = im => { t.image = im; t.needsUpdate = true; }; if (got[n]) set(got[n]); else need(picture(n).then(set)); return t; }
/** Vân nhăn li ti như vỏ đầu kiến. Vẽ tay 5200 nét nên chia ra nhiều bước; ai cần ngay thì vẽ một mạch. */
export const rugose = () => made.rug ||= { get grain() { if (!this.g) { if (!this.px) for (const _ of scratch(this)); this.g = grain('rug', 512, undefined, this.px); this.px = null; } return this.g; } };
export function* rugoseSteps() { const o = rugose(); if (!o.g && !o.px) yield* scratch(o); }
function* scratch(o) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round'; let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { const x = R() * 512, y = R() * 512, v = R() < .5 ? 60 + R() * 50 : 165 + R() * 70, a = (R() - .5) * .9; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1 + R() * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (5 + R() * 14), y + Math.sin(a) * (5 + R() * 14)); g.stroke(); if (i % 650 === 649) yield; }
  if (!o.g) o.px = g.getImageData(0, 0, 512, 512).data;
}
