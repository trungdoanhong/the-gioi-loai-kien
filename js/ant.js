// Mô hình kiến 3D dựng bằng hình học, theo giống kiến đầu to (Pheidole):
// eo hai đốt, râu gấp khúc có chùy, kiến lính đầu rất to, kiến chúa bụng rất dài.
// Quy ước: đầu kiến hướng +X, lưng hướng +Y, bên phải +Z. Kiến thợ dài khoảng 1 đơn vị.
import * as THREE from '../lib/three.module.min.js';
import { tri, rugose } from './tex.js';

const C = { body: 0x8f3a12, dark: 0x35130a, gaster: 0x2a100a, leg: 0xa85a1e, black: 0x0c0806, queen: 0x6a2a10, hair: 0xe2b56a, pale: 0xf6ecd6 };
const col = new THREE.Color();

export function merge(list) {
  let n = 0, m = 0;
  for (const g of list) { n += g.attributes.position.count; m += g.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), K = new Float32Array(n * 3), I = new Uint32Array(m);
  let v = 0, i = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array, v * 2);
    if (g.attributes.color) K.set(g.attributes.color.array, v * 3); else K.fill(1, v * 3, (v + c) * 3);
    for (let k = 0; k < g.index.count; k++) I[i + k] = g.index.array[k] + v;
    v += c; i += g.index.count;
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setAttribute('color', new THREE.BufferAttribute(K, 3));
  o.setIndex(new THREE.BufferAttribute(I, 1));
  return o;
}
/** Gộp các đỉnh trùng nhau để mặt cong mịn, không lộ cạnh. */
export function weld(g) { const p = g.attributes.position, map = new Map(), pos = [], ix = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e4)).join(); if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(map.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(ix); o.computeVertexNormals(); return o; }
export function paint(g, hex, fn) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position;
  for (let i = 0; i < n; i++) {
    col.set(hex); if (fn) fn(col, p.getX(i), p.getY(i), p.getZ(i));
    a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function ell(x, y, z, rx, ry, rz, hex, seg = 14, rot = 0) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(seg < 7 ? 3 : 6, Math.round(seg * .7)));
  g.scale(rx, ry, rz); if (rot) g.rotateZ(rot); g.translate(x, y, z);
  return paint(g, hex);
}
export function cone(from, to, r, hex, seg = 6) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), L = a.distanceTo(b);
  const g = new THREE.ConeGeometry(r, L, seg, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()));
  g.translate(...from); return paint(g, hex);
}
export function tube(pts, r0, r1, hex, seg = 10, rad = 7) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false), p = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c); const r = r0 + (r1 - r0) * i / seg;
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); }
  }
  g.computeVertexNormals(); return paint(g, hex);
}

// Thân liền khối: quét mặt cắt bầu dục dọc trục X. key = [x, cao tâm, bán kính đứng, bán kính ngang], từ trước ra sau.
export function sweep(key, rad, steps, hex, bend, tone) {
  const n = key.length, at = (t, k) => { const i = Math.min(n - 2, Math.floor(t)), u = t - i, a = key[Math.max(0, i - 1)][k], b = key[i][k], c = key[i + 1][k], d = key[Math.min(n - 1, i + 2)][k], m0 = (c - a) / 2, m1 = (d - b) / 2, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c + (u3 - u2) * m1; };
  const N = (n - 1) * steps, pos = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N * (n - 1) * .99999, x = at(t, 0), y = at(t, 1), ry = i === 0 || i === N ? .0008 : Math.max(.003, at(t, 2)), rz = i === 0 || i === N ? .0008 : Math.max(.003, at(t, 3)); for (let j = 0; j < rad; j++) { const a = j / rad * 6.28319, q = [x, y + Math.cos(a) * ry, Math.sin(a) * rz]; if (bend) bend(q, i / N); pos.push(...q); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad; ix.push(a, a + rad, b, b, a + rad, b + rad); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return paint(g, hex, tone);
}
/** Lông tơ vàng mọc trên mặt g, chỉ mọc ở phía lưng và hai bên. */
export function fuzz(g, n, len, w, ok, hex = C.hair) {
  const p = g.attributes.position, q = g.attributes.normal, L = [], P = p.count; let s = 17, tries = 0; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  while (L.length < n && tries++ < n * 12) { const i = Math.floor(R() * P), x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = q.getX(i), ny = q.getY(i), nz = q.getZ(i); if (ny < -.35 || (ok && !ok(x, y, z))) continue; const l = len * (.6 + R() * .7), dx = nx - .35 + (R() - .5) * .3, dy = ny + .1 + (R() - .5) * .3, dz = nz + (R() - .5) * .3, k = l / Math.hypot(dx, dy, dz); L.push(cone([x, y, z], [x + dx * k, y + dy * k, z + dz * k], w, hex, 3)); }
  return L;
}
// Bụng: hình trứng nhẵn bóng, đốt đầu dài nhất, mép đốt hơi trong. Gốc ở chỗ nối với eo, kéo về phía -X.
function gasterGeo(len, rad, seg, hex, queen) {
  const far = seg < 10, pts = [], N = far ? 12 : Math.max(20, seg * 2), edge = queen ? [.22, .42, .62, .80, .92] : [.56, .74, .87, .95];
  for (let i = 0; i <= N; i++) {
    const t = i / N; let r = Math.pow(Math.sin(Math.PI * Math.pow(t, queen ? .72 : .62)), queen ? .62 : .72) * rad; for (const e of edge) { const d = t - e; if (d > 0 && d < .05) r *= 1 - .04 * (1 - d / .05); }
    if (i === 0 || i === N) r = .0005; pts.push(new THREE.Vector2(Math.max(r, .0005), t * len));
  }
  const g = new THREE.LatheGeometry(pts, far ? seg + 2 : seg * 2); g.rotateZ(Math.PI / 2); const lite = new THREE.Color(queen ? 0xc98a4a : 0x8a4a20), base = new THREE.Color(C.body), belly = new THREE.Color(0x6e3416);
  paint(g, hex, (c, x, y) => { const t = -x / len; for (const e of edge) { const d = Math.abs(t - e); if (d < .016) c.lerp(lite, queen ? .75 : .55); } if (t < .12) c.lerp(base, .7 * (1 - t / .12)); if (y < 0) c.lerp(belly, Math.min(.7, -y / rad * .7)); });
  return far ? merge([g]) : merge([g, ...fuzz(g, seg > 16 ? (queen ? 150 : 110) : 34, queen ? .055 : .05, seg > 16 ? .0014 : .0024, x => -x / len > .1 && -x / len < .95)]);
}

// Thông số từng kiểu kiến: vị trí nối bụng, chỗ mọc râu, chỗ mọc chân
export const CASTE = {
  worker:  { gaster: [-.225, .17], glen: .43, grad: .158, ant: [.385, .235, .042], hip: 1, size: 1 },
  soldier: { gaster: [-.235, .175], glen: .46, grad: .175, ant: [.52, .30, .075], hip: 1.05, size: 1.5 },
  queen:   { gaster: [-.33, .22], glen: 1.25, grad: .30, ant: [.51, .29, .055], hip: 1.35, size: 2.1 }
};
const TRUNK = {
  worker: [[.225, .20, .02, .02], [.205, .197, .034, .034], [.175, .194, .058, .058], [.125, .190, .080, .076], [.075, .182, .076, .070], [.030, .168, .057, .052], [-.015, .163, .054, .048], [-.055, .163, .056, .051], [-.088, .156, .045, .045], [-.108, .148, .020, .022], [-.124, .150, .013, .015], [-.146, .168, .038, .026], [-.163, .158, .021, .019], [-.176, .154, .016, .018], [-.200, .163, .043, .047], [-.224, .165, .030, .034], [-.240, .17, .012, .012]],
  queen: [[.35, .225, .02, .02], [.325, .225, .045, .045], [.28, .235, .10, .09], [.19, .255, .155, .135], [.07, .26, .165, .145], [-.05, .24, .14, .125], [-.13, .215, .10, .10], [-.178, .20, .05, .05], [-.200, .195, .023, .026], [-.228, .225, .066, .052], [-.252, .21, .032, .032], [-.268, .205, .026, .034], [-.295, .215, .058, .072], [-.325, .215, .046, .05], [-.345, .22, .012, .012]]
};
TRUNK.soldier = TRUNK.worker.map(([x, y, a, b], i) => i < 3 ? [x + .02, y + .012, a * 1.35, b * 1.35] : i < 6 ? [x, y + .008, a * 1.14, b * 1.16] : i > 12 ? [x, y, a * 1.1, b * 1.32] : [x, y, a * 1.05, b * 1.05]);

/** seg: số cạnh của mặt cắt. Trên 16 là bản để soi gần, dưới 10 là bản nhìn xa: con kiến chỉ dài vài chục điểm ảnh nên bỏ lông, răng, khớp. */
export function bodyGeo(caste, seg) {
  const L = [], b = caste === 'queen' ? C.queen : C.body, S = seg, hi = seg > 16, far = seg < 10, T = far ? 1 : hi ? 7 : 3, big = caste === 'soldier', dk = new THREE.Color(C.dark), am = new THREE.Color(0xb8621c);
  const shade = (c, x, y, z) => { const n = Math.sin(x * 61 + z * 23) * Math.sin(y * 47 + x * 19) * .5 + .5; c.lerp(dk, .10 + .16 * n); if (y < .15) c.lerp(am, Math.min(.5, (.15 - y) * 8)); };
  const trunk = sweep(TRUNK[caste], S + (S % 2), T, b, null, shade); L.push(trunk);
  if (caste === 'queen') { L.push(ell(.06, .40, 0, .13, .045, .09, C.queen, S)); for (const s of [1, -1]) L.push(ell(.02, .36, s * .115, .06, .022, .022, 0xb07038, 8)); } // vết cánh đã rụng
  else for (const s of [1, -1]) L.push(cone([-.070, .195, s * .028], [-.128, .262, s * .040], .015, C.dark, far ? 3 : hi ? 10 : 5)); // hai gai lưng
  const H = CASTE[caste].hip; for (const s of [1, -1]) for (const x of [.115, .04, -.045]) { L.push(ell(x * H, .125 * H, s * .050 * H, .036, .052, .030, C.leg, far ? 4 : hi ? 14 : 8, .15)); if (!far) L.push(ell(x * H, .098 * H, s * .066 * H, .020, .020, .020, C.leg, 8)); }
  // đầu: hai thuỳ sau, rãnh giữa, thon về phía hàm
  const h = big ? { x: .365, r: .21, y: .235 } : caste === 'queen' ? { x: .425, r: .135, y: .245 } : { x: .30, r: .118, y: .21 }, r = h.r, nod = big ? .32 : .22, notch = big ? .34 : .10;
  const tip = q => { const u = (q[0] - h.x) / r, k = Math.max(0, -u - .15); q[0] += r * notch * k * Math.exp(-((q[2] / r / .30) ** 2)); if (big && q[1] > h.y) q[1] -= r * .10 * Math.exp(-((q[2] / r / .13) ** 2)) * Math.min(1, k * 2.2); const x = q[0] - h.x, y = q[1] - h.y, c = Math.cos(nod), s = Math.sin(nod); q[0] = h.x + x * c + y * s; q[1] = h.y - x * s + y * c; };
  const at = (u, v, w) => { const q = [h.x + u * r, h.y + v * r, w * r]; const x = q[0] - h.x, y = q[1] - h.y, c = Math.cos(nod), s = Math.sin(nod); return [h.x + x * c + y * s, h.y - x * s + y * c, q[2]]; };
  const head = sweep([[1.02, -.10, .10, .22], [.95, -.08, .26, .42], [.78, -.04, .44, .62], [.45, 0, .62, .78], [.05, .02, .74, .87], [-.38, .04, .77, .90], [-.75, .04, .68, .82], [-1.0, .02, .46, .60], [-1.12, 0, .16, .24]].map(([u, v, a, c]) => [h.x + u * r, h.y + v * r, a * r, c * r]), S + (S % 2) + (hi ? 8 : 2), T, b, tip, (c, x, y, z) => { shade(c, x, y + .2, z); if (x < h.x) c.lerp(dk, Math.min(.4, (h.x - x) / r * .4)); }); L.push(head);
  const m = r / .118, es = big ? .13 : .20, tooth = (a, c, w) => L.push(cone(a, c, w, C.black, hi ? 8 : 4));
  for (const s of [1, -1]) {
    const [ex, ey, ez] = at(.22, .20, s * (big ? .82 : .80)); L.push(paint(ell(ex, ey, ez, r * es, r * es * .95, r * es * .55, 0x1c1a1b, far ? 5 : hi ? 30 : 9), 0x1c1a1b, (c, x, y) => { const k = Math.sin((x + y * .5) / r * 150) * Math.sin(y / r * 150); if (hi) c.lerp(new THREE.Color(0x77716e), .22 + .3 * k); })); // mắt kép nhiều ô
    // hàm hình tam giác, mép trong có răng
    const p0 = at(.80, -.22, s * .44), p1 = at(1.18, -.34, s * .56), p2 = at(1.52, -.46, s * .34), p3 = at(1.62, -.52, s * .05); L.push(tube([p0, p1, p2, p3], .034 * m, .008 * m, b, far ? 3 : hi ? 18 : 8, far ? 4 : hi ? 12 : 6)); paint(L[L.length - 1], b, (c, x) => c.lerp(dk, Math.min(.95, .25 + Math.max(0, (x - p0[0]) / (p3[0] - p0[0])))));
    if (!far) for (let k = 0; k < 4; k++) tooth(at(1.18 + k * .11, -.36 - k * .04, s * (.44 - k * .10)), at(1.16 + k * .12, -.38 - k * .04, s * (.22 - k * .06)), .010 * m);
  }
  if (far) return merge(L); { const [x, y] = at(.92, -.16, 0); L.push(ell(x, y, 0, r * .16, r * .20, r * .36, C.leg, hi ? 18 : 8)); } // môi trước
  L.push(...fuzz(head, hi ? 90 : 14, .036 * (big ? 1.15 : 1), hi ? .0011 : .002, (x, y) => y > h.y - r * .3), ...fuzz(trunk, hi ? 60 : 12, .036, hi ? .0011 : .002, (x, y) => y > .16));
  return merge(L);
}

// Đoạn chân đơn vị: từ (0,0,0) tới (0,1,0), bán kính ~1
export function segGeo(prof, rad, hex) {
  const g = new THREE.LatheGeometry(prof.map(([y, r]) => new THREE.Vector2(r, y)), rad); return paint(g, hex);
}
// râu và bàn chân có nhiều đốt nhỏ; clubs: đầu râu phình thành chùy ba đốt
const beads = (n, clubs) => { const L = [[0, .5]]; for (let i = 0; i < n; i++) { const w = clubs && i >= n - 3 ? 1.35 + (i - n + 3) * .2 : clubs ? .82 + i * .03 : 1 - i * .07, a = clubs && i >= n - 3 ? .56 + (i - n + 3) * .145 : clubs ? i / (n - 3) * .56 : i / n, b = clubs && i >= n - 3 ? a + .145 : clubs ? (i + 1) / (n - 3) * .56 : (i + 1) / n; L.push([a + (b - a) * .18, w * .82], [a + (b - a) * .6, w], [b - (b - a) * .06, w * .7]); } L.push([1, .12]); return L; };
function bristle(g, n, len) { // lông ngắn dọc ống chân
  const L = [g]; for (let i = 0; i < n; i++) { const y = .08 + .86 * i / n, a = i * 2.4; L.push(cone([Math.cos(a) * .8, y, Math.sin(a) * .8], [Math.cos(a) * len, y + .06, Math.sin(a) * len], .02, C.hair, 3)); const p = L[L.length - 1].attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k), p.getY(k), p.getZ(k)); } return merge(L);
}
function crumbGeo() {
  const g0 = new THREE.IcosahedronGeometry(1, 1), p = g0.attributes.position;
  for (let i = 0; i < p.count; i++) { const f = .82 + .3 * Math.abs(Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.7 + p.getZ(i) * 7.3)); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); }
  g0.computeVertexNormals(); return g0;
}
export function larvaGeo(seg = 9) {
  const L = [];
  for (let i = 0; i < 11; i++) { const t = i / 10, a = -1.1 + t * 2.0, r = .085 + .09 * Math.sin(Math.PI * Math.pow(t, .6)); L.push(ell(Math.cos(a) * .26 - .12, r, Math.sin(a) * .30, r, r, r, i === 10 ? 0xe9cf9c : 0xf7efd9, seg)); }
  return merge(L);
}
export function pupaGeo(seg = 10) {
  const w = C.pale, L = [ell(.26, .12, 0, .12, .1, .11, w, seg), ell(.08, .12, 0, .12, .09, .085, w, seg), ell(-.05, .11, 0, .035, .04, .04, w, 8), ell(-.24, .125, 0, .18, .12, .12, 0xf1e2c0, seg)];
  for (const s of [1, -1]) {
    L.push(ell(.33, .16, s * .08, .02, .022, .014, 0x5a4636, 8));
    for (let k = 0; k < 3; k++) L.push(tube([[.12 - k * .06, .07, s * .07], [.16 - k * .1, .03, s * .13], [-.06 - k * .06, .03, s * .06]], .017, .009, 0xe8d8b4, 7, 5));
    L.push(tube([[.34, .1, s * .05], [.24, .05, s * .13], [.04, .04, s * .1]], .013, .012, 0xe8d8b4, 7, 5));
  }
  return merge(L);
}
export const eggGeo = (seg = 10) => ell(0, .06, 0, .105, .062, .062, 0xfffaf0, seg);

const HIP = [[.115, .125, .06], [.04, .115, .065], [-.04, .125, .06]];
const FOOT = [[.43, 0, .34], [.06, 0, .47], [-.44, 0, .40]];
const LEN = [[.30, .33], [.30, .32], [.35, .42]];
const M = new THREE.Matrix4(), S = new THREE.Matrix4(), T = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), K = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), R = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();

/** Báo trước là mỗi bản sao có màu riêng, để chất liệu được dựng đúng một lần ngay từ đầu. */
export const tinted = m => { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); return m; };
// Hình thân và bụng của ba loại kiến là phần nặng nhất. crewParts dựng sẵn, mỗi bước một mảnh; AntCrew tạo sau thì lấy ra dùng, chưa có thì tự dựng.
const PART = { body: (c, seg) => bodyGeo(c, seg), gaster: (c, seg) => gasterGeo(CASTE[c].glen, CASTE[c].grad, seg, c === 'queen' ? 0x4a1d0e : C.gaster, c === 'queen') }, ready = new Map();
const part = (k, c, seg) => { const id = k + c + seg, g = ready.get(id) || PART[k](c, seg); ready.delete(id); return g; };
export function* crewParts(seg) { for (const c of ['worker', 'soldier', 'queen']) for (const k in PART) { ready.set(k + c + seg, PART[k](c, seg)); yield; } }
export class AntCrew {
  constructor(scene, max, { seg = 12, shadow = true, bump = null, made = null } = {}) { // made: hình của một loài khác, dựng trong species.js
    this.max = max; this.fit = made ? { worker: made.fit } : CASTE; this.leg = made?.leg || 1; this.legR = made?.legR || 1; const LC = made?.legCol ?? C.leg, FC = made?.legCol ?? 0xa8642a, AC = made?.antCol ?? made?.legCol ?? 0xa05a26;
    const hi = seg > 16, Mat = hi ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, coat = (c, r) => hi ? { clearcoat: c, clearcoatRoughness: r } : {};
    const mat = new Mat({ vertexColors: true, roughness: hi ? .42 : .38, ...coat(.45, .28) }), shiny = new Mat({ vertexColors: true, roughness: .24, ...coat(.9, .08) }), legM = new Mat({ vertexColors: true, roughness: .4, ...coat(.3, .3) }); if (hi) tri(mat, rugose(), 3.2, .012, true); void bump;
    this.mat = mat; this.m = {};
    const add = (k, g, n, mt = mat) => { const o = new THREE.InstancedMesh(g, mt, n); o.count = 0; o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; scene.add(o); this.m[k] = o; };
    if (made) { add('worker', made.body, max); add('workerG', made.gaster, max, shiny); }
    else for (const c of ['worker', 'soldier', 'queen']) {
      const n = c === 'worker' ? max : Math.min(max, 24); add(c, part('body', c, seg), n); add(c + 'G', part('gaster', c, seg), n, shiny);
    }
    for (const k in this.m) tinted(this.m[k]); const far = seg < 10, rad = far ? 4 : hi ? 14 : 6, B = (g, n, l) => hi ? bristle(g, n, l) : g;
    add('femur', B(segGeo(far ? [[0, .6], [.35, 1.4], [1, .65]] : [[0, .45], [.06, .8], [.2, 1.2], [.42, 1.42], [.7, 1.08], [.92, .8], [1, .62]], rad, LC), 10, 1.9), max * 6, legM);
    add('tibia', B(segGeo(far ? [[0, .75], [.6, 1.1], [1, .6]] : [[0, .62], [.08, .85], [.45, 1.12], [.8, 1.05], [.96, .85], [1, .5]], rad, LC), 22, 2.3), max * 6, legM);
    add('thin', segGeo(hi ? beads(5) : far ? [[0, .85], [1, .45]] : [[0, .8], [.5, .9], [1, .4]], rad, FC), max * 6, legM);
    add('scape', B(segGeo(far ? [[0, .6], [1, 1.05]] : [[0, .7], [.05, .5], [.12, .75], [.7, 1], [.95, 1.1], [1, .6]], rad, LC), 10, 1.9), max * 2, legM);
    add('fun', segGeo(hi ? beads(11, true) : far ? [[0, .6], [.55, .85], [.85, 1.5], [1, .4]] : [[0, .6], [.55, .85], [.62, 1.3], [.9, 1.5], [1, .4]], rad, AC), max * 2, legM);
    add('load', far ? new THREE.IcosahedronGeometry(1.05, 0) : crumbGeo(), max, new THREE.MeshStandardMaterial({ roughness: .6 })); tinted(this.m.load);
  }
  begin() { for (const k in this.m) this.m[k].count = 0; }
  show(v) { this.off = !v; if (!v) for (const k in this.m) this.m[k].visible = false; }
  put(k, mat, color) { const o = this.m[k]; if (o.count >= o.instanceMatrix.count) return; o.setMatrixAt(o.count, mat); if (color !== undefined) o.setColorAt(o.count, col.set(color)); o.count++; }
  link(k, a, b, r) { // đặt một đoạn chân từ a tới b (toạ độ thân kiến)
    D.subVectors(b, a); const L = D.length() || 1e-4; D.divideScalar(L);
    U.set(0, 0, 1); if (Math.abs(D.z) > .9) U.set(1, 0, 0);
    W.crossVectors(U, D).normalize(); R.crossVectors(D, W);
    T.set(W.x * r, D.x * L, R.x * r, a.x, W.y * r, D.y * L, R.y * r, a.y, W.z * r, D.z * L, R.z * r, a.z, 0, 0, 0, 1);
    S.multiplyMatrices(M, T); this.put(k, S);
  }
  // a: {pos, fwd, up, caste, scale, phase, gait, t, feel, belly, tilt, load, loadSize, lift, tint, nod}
  add(a) {
    const q = this.fit[a.caste], lk = this.leg, s = a.scale * q.size, t = a.t, still = 1 - a.gait;
    Y.copy(a.up); X.copy(a.fwd).addScaledVector(Y, -a.fwd.dot(Y)).normalize(); R.crossVectors(X, Y);
    const bob = Math.sin(a.phase * 12.566) * .008 * a.gait + Math.sin(t * 1.7 + a.id) * .004 * still + (a.lift || 0);
    M.set(X.x * s, Y.x * s, R.x * s, a.pos.x + Y.x * bob * s, X.y * s, Y.y * s, R.y * s, a.pos.y + Y.y * bob * s, X.z * s, Y.z * s, R.z * s, a.pos.z + Y.z * bob * s, 0, 0, 0, 1);
    const tint = a.tint === undefined ? 0xffffff : a.tint;
    this.put(a.caste, M, tint);
    // bụng: phồng lên khi uống no, khẽ thở
    const b = 1 + (a.belly || 0) * .75 + Math.sin(t * 2.2 + a.id * 3) * .012, tl = (a.tilt || 0) + Math.sin(a.phase * 6.283) * .05 * a.gait, c = Math.cos(tl), z = Math.sin(tl);
    T.set(c * (1 + (a.belly || 0) * .3), -z * b, 0, q.gaster[0], z, c * b, 0, q.gaster[1], 0, 0, b, 0, 0, 0, 0, 1);
    S.multiplyMatrices(M, T); this.put(a.caste + 'G', S, tint);
    // sáu chân: đi kiểu ba chân một lượt
    const h = q.hip, ground = -bob;
    for (let i = 0; i < 6; i++) {
      const j = i % 3, sd = i < 3 ? 1 : -1, H = HIP[j], F = FOOT[j];
      let f = (a.phase + ((j + (sd > 0 ? 0 : 1)) % 2) * .5) % 1; if (f < 0) f += 1;
      let dx, dy = 0; if (f < .6) dx = .11 - .22 * f / .6; else { const g = (f - .6) / .4; dx = -.11 + .22 * g; dy = Math.sin(g * Math.PI) * .085; }
      dx *= a.gait; dy *= a.gait;
      if (a.groom && j === 0) { dx += .06; dy += .16 + Math.sin(t * 14 + sd) * .04; }
      A.set(H[0] * h, H[1] * h, sd * H[2] * h);
      const ox = F[0] * h * lk, oz = F[2] * h * lk * (a.groom && j === 0 ? .45 : 1), ol = Math.hypot(ox - A.x, oz - Math.abs(A.z)), ux = (ox - A.x) / ol, uz = (oz - Math.abs(A.z)) / ol;
      B.set(ox + dx - ux * .10, dy + .035 + ground, sd * (oz - uz * .10));
      const L1 = LEN[j][0] * h * lk, L2 = LEN[j][1] * h * lk;
      P.subVectors(B, A); let d = P.length(); P.divideScalar(d); d = Math.min(d, (L1 + L2) * .985);
      const e = (L1 * L1 - L2 * L2 + d * d) / (2 * d), k = Math.sqrt(Math.max(0, L1 * L1 - e * e));
      U.copy(up).addScaledVector(P, -P.y).normalize();
      K.copy(A).addScaledVector(P, e).addScaledVector(U, k);
      this.link('femur', A, K, .0195 * this.legR * (h > 1.2 ? 1.2 : 1)); this.link('tibia', K, B, .0135 * this.legR);
      A.set(ox + dx + ux * .05, dy * .8 + .006 + ground, sd * (oz + uz * .05)); this.link('thin', B, A, .0085);
    }
    // râu: đốt gốc dài, gập khuỷu, đầu râu gõ nhẹ
    const g = a.feel || 0, r = q.ant;
    for (const sd of [1, -1]) {
      const w = Math.sin(t * (3 + g * 13) + sd * 1.3 + a.id), v = Math.sin(t * (2.3 + g * 10) + sd * 2.1 + a.id * 2);
      A.set(r[0] - .035, r[1], sd * r[2]);
      K.set(A.x + .11 + .02 * v, A.y + .09 + .015 * w, A.z + sd * (.13 + .02 * w));
      B.set(K.x + .20 + .03 * w, K.y - .13 - g * .06 + .045 * v * (1 + g), K.z - sd * (.02 + g * .05) + .03 * w);
      this.link('scape', A, K, .0105); this.link('fun', K, B, .0118);
    }
    if (a.load !== undefined && a.load !== null) {
      const z2 = (a.loadSize || .13) / q.size, hx = q.ant[0] + .1 + z2 * .8;
      T.makeScale(z2, z2 * .85, z2).setPosition(hx, .17 + z2 * .45, 0); S.multiplyMatrices(M, T); this.put('load', S, a.load);
    }
  }
  /** Chỉ gửi cho card đồ hoạ những con đang có, bộ phận nào không dùng thì khỏi vẽ. */
  end() { for (const k in this.m) { const o = this.m[k]; o.visible = !this.off && o.count > 0; if (!o.visible) continue; for (const [a, n] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, o.count * n); a.needsUpdate = true; } } }
}
export const STRIDE = .367; // quãng đường thân đi được trong một chu kỳ chân
export const newAnt = (id, caste = 'worker', scale = 1.25) => ({ id, caste, scale, pos: new THREE.Vector3(), fwd: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), phase: (id * .37) % 1, gait: 0, t: id * 1.7, feel: 0, belly: 0, tilt: 0, load: null });
