// Mô hình 3D của 20 món. Mỗi món nằm trên mặt đất y=0, bán kính khoảng 1.
import * as THREE from '../lib/three.module.min.js';
import { merge, paint, ell, weld } from './ant.js';
import { tex, tri } from './tex.js';

const PM = o => new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o });
const mats = {};
const mat = k => mats[k] ||= ({
  matte: () => PM({ roughness: .75 }), wet: () => PM({ roughness: .42, clearcoat: .15, clearcoatRoughness: .4 }), gloss: () => PM({ roughness: .3, clearcoat: .8, clearcoatRoughness: .12 }),
  sugar: () => PM({ roughness: .3, clearcoat: .4, clearcoatRoughness: .3 }), grape: () => PM({ roughness: .5, clearcoat: .45, clearcoatRoughness: .35, sheen: .5, sheenColor: 0x9c93c9, sheenRoughness: .5 }),
  round: () => PM({ map: tex('round').map, bumpMap: tex('round').map, bumpScale: 1.6, roughness: .34, clearcoat: .45, clearcoatRoughness: .28 }),
  crumb: () => tri(PM({ roughness: .95 }), tex('swatch', 0), .8, .10), crust: () => tri(PM({ roughness: .8 }), tex('swatch', 1), .7, .06), cheese: () => tri(PM({ roughness: .45, clearcoat: .15, clearcoatRoughness: .5 }), tex('swatch', 2), .55, .03),
  egg: () => tri(PM({ roughness: .9 }), tex('swatch', 3), .75, .12), shrimp: () => tri(PM({ roughness: .3, clearcoat: .5, clearcoatRoughness: .25 }), tex('swatch', 4), .7, .03), peanut: () => tri(PM({ roughness: .5, clearcoat: .2, clearcoatRoughness: .4 }), tex('swatch', 5), .6, .05),
  bark: () => tri(PM({ roughness: .9, side: THREE.DoubleSide }), tex('swatch', 6), .8, .10), corn: () => tri(PM({ roughness: .35, clearcoat: .5, clearcoatRoughness: .2 }), tex('swatch', 7), .6, .03), shell: () => tri(PM({ roughness: .35, clearcoat: .45, clearcoatRoughness: .25 }), tex('swatch', 8), .9, .05)
})[k]();
const drop = (hex, op) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: .04, transparent: true, opacity: op, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.6 });
const mesh = (g, m = 'matte') => { const o = new THREE.Mesh(Array.isArray(g) ? merge(g) : g, typeof m === 'string' ? mat(m) : m); o.castShadow = o.receiveShadow = true; return o; };
const group = (...a) => { const g = new THREE.Group(); g.add(...a); return g; };
/** Lát tròn hoặc múi cắt từ ảnh chụp thật. k: ô ảnh; rind: phần vỏ kiến không ăn. */
function slab(k, a0, a1, h, rind) {
  const pos = [], uv = [], hard = [], ix = [], full = a1 - a0 > 6.28, NA = full ? 60 : 36, NR = 13, NY = 5, cu = (k % 2) * .5 + .25, cv = 1 - (Math.floor(k / 2) * .5 + .25);
  const put = (r, a, y, in_ = 0) => { pos.push(r * Math.cos(a), y, -r * Math.sin(a)); { const x = Math.cos(a) * r - Math.sin(a) * y * in_ * .7, z = Math.sin(a) * r + Math.cos(a) * y * in_ * .7; uv.push(cu + x * .242, cv + z * .242); } hard.push(r > rind ? 1 : 0); };
  const grid = (n, m, f, flip) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) f(i / n, j / m); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = b + i * (m + 1) + j, q = p + m + 1; flip ? ix.push(p, q, p + 1, p + 1, q, q + 1) : ix.push(p, p + 1, q, p + 1, q + 1, q); } };
  const R = t => Math.min(1, t * 1.02), top = r => h * (r > .97 ? .94 : 1);
  grid(NR, NA, (r, a) => put(R(r), a0 + a * (a1 - a0), top(R(r))), true); grid(NY, NA, (y, a) => put(1, a0 + a * (a1 - a0), y * h * .94), true);
  if (!full) { grid(NY, NR, (y, r) => put(R(r), a0, y * top(R(r)), 1)); grid(NY, NR, (y, r) => put(R(r), a1, y * top(R(r)), -1), true); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('hard', new THREE.Float32BufferAttribute(hard, 1)); g.setIndex(ix); g.computeVertexNormals(); return paint(g, 0xffffff);
}
const G = 6, sugarGrid = () => { const L = [], R = i => Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1; let n = 0; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) for (let z = 0; z < G; z++) { const w = .235, g = new THREE.BoxGeometry(w, w, w); g.rotateY(R(n) * .7 - .35).rotateX(R(n + 9) * .7 - .35); g.translate((x - 2.5) * .222 + R(n + 3) * .03, .12 + y * .222, (z - 2.5) * .222 + R(n + 5) * .03); L.push(paint(g, new THREE.Color().setScalar(.86 + R(n + 1) * .14).getHex())); n++; } return merge(L); };
const P = (hex, g, fn) => paint(g, hex, fn);
const idx = g => { if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); } return g; };

function ring(r0, r1, h, a0, a1, hex, bev = .03) { // miếng hình quạt hoặc khoanh tròn, nằm ngang
  const s = new THREE.Shape(), full = a1 - a0 > 6.28;
  if (full) { s.absarc(0, 0, r1, 0, Math.PI * 2); if (r0 > 0) { const h2 = new THREE.Path(); h2.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h2); } }
  else { s.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); s.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1); s.absarc(0, 0, r1, a0, a1); s.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0); if (r0 > 0) s.absarc(0, 0, r0, a1, a0, true); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 40 });
  g.rotateX(-Math.PI / 2); return P(hex, idx(g));
}
function lump(r, det, amp, hex, fn, sy = 1) {
  const g = weld(new THREE.IcosahedronGeometry(1, det)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 6 + y * 3) * Math.cos(z * 7 - x * 2) * .6 + Math.sin(y * 13 + z * 11 + x * 9) * .4, k = r * (1 + amp * n); p.setXYZ(i, x * k, y * k * sy, z * k); }
  g.computeVertexNormals(); return P(hex, g, fn);
}
function bent(pts, rad, hex, seg = 24, rs = 12, fn) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, rs), p = g.attributes.position, o = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const r = rad(i / seg); for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); } }
  g.computeVertexNormals(); return P(hex, g, fn);
}
function dome() { // giọt nước dẹt
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector2(Math.max(.001, Math.sin(t * 1.75) / Math.sin(1.571)), (Math.cos(t * 1.75) + .178) * .42)); }
  const g = new THREE.LatheGeometry(pts.reverse(), 40); return g;
}
const wedge = (a0, a1, r, h) => { const pos = [], ix = [], N = 9, g = new THREE.BufferGeometry(), grid = (n, m, f, flip) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) pos.push(...f(i / n, j / m)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = b + i * (m + 1) + j, q = p + m + 1; flip ? ix.push(p, q, p + 1, p + 1, q, q + 1) : ix.push(p, p + 1, q, p + 1, q + 1, q); } }, at = (k, a, y) => [k * r * Math.cos(a), y, -k * r * Math.sin(a)]; grid(14, N, (k, t) => at(k, a0 + t * (a1 - a0), h), true); grid(N, 14, (y, k) => at(k, a0, y * h)); grid(N, 14, (y, k) => at(k, a1, y * h), true); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return paint(g, 0xffffff); };
const seeds = (n, r, hex, y, s = .05) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return ell(Math.cos(a) * r, y, Math.sin(a) * r, s * 1.5, s * .5, s, hex, 7).rotateY(0); });

const MAKE = {
  honey: () => mesh(dome(), drop(0xf29a0c, .9)),
  water: () => mesh(dome(), drop(0xbfe9f7, .55)),
  sugar: () => mesh(sugarGrid(), 'sugar'),
  apple: () => mesh(slab(3, 0, Math.PI, .5, .955), 'round'),
  banana: () => mesh(slab(0, 0, 6.2832, .42, .9), 'round'),
  watermelon: () => mesh(slab(2, .85, 2.29, .26, .84).scale(1.65, 1.65, 1.65), 'round'),
  grape: () => mesh([ell(0, .82, 0, .9, .82, .82, 0x43204f, 44), ell(.9, .87, 0, .09, .07, .07, 0x7a6a35, 8)], 'grape'),
  rice: () => mesh([ell(0, .3, 0, 1, .3, .32, 0xfbf8ee, 22), ell(.84, .33, .05, .16, .17, .17, 0xeadfc0, 10)], 'wet'),
  sesame: () => mesh([bent([[-.95, .22, 0], [-.3, .25, 0], [.4, .27, 0], [.95, .26, 0]], t => .05 + .5 * Math.sin(Math.PI * Math.pow(t, 1.5)), 0xecd6a2, 18, 14).scale(1, .55, 1)], 'wet'),
  peanut: () => mesh([ell(-.42, .42, 0, .6, .42, .48, 0xfff2d8, 26), ell(.46, .4, 0, .56, .4, .45, 0xfff2d8, 26), ell(0, .4, 0, .4, .34, .38, 0xf4dfbb, 18), ell(1, .42, 0, .1, .08, .08, 0xc09060, 8), ell(0, .775, 0, .78, .02, .012, 0x9b6a3a, 8)], 'peanut'),
  corn: () => mesh([lump(.8, 5, .02, 0xffffff, (c, x) => { if (x < -.45) c.lerp(new THREE.Color(0xfdf3d0), Math.min(1, (-.45 - x) * 3)); }, .62).scale(1.15, 1, .95).translate(0, .5, 0), ell(.55, .72, 0, .22, .1, .3, 0xffe0a0, 12)], 'corn'),
  bread: () => { const g = lump(.8, 5, .15, 0xffffff, null, .72).translate(0, .5, 0), c = lump(.83, 5, .15, 0xffffff, null, .72).translate(0, .5, 0), p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < .62) p.setXYZ(i, p.getX(i) * .8, Math.min(p.getY(i), .5), p.getZ(i) * .8); c.computeVertexNormals(); return group(mesh(g, 'crumb'), mesh(c, 'crust')); },
  cheese: () => { const a0 = 1.15, a1 = 1.99, L = [wedge(a0, a1, 1.9, .95), ring(1.92, 1.97, .95, a0, a1, 0xf0c070)]; for (const [x, z, r] of [[-.2, -1.5, .17], [.25, -1.2, .13], [0, -.85, .1], [.3, -1.6, .09]]) L.push(ell(x, .99, z, r, .02, r, 0xb98a3a, 14)); for (const [k, y] of [[.6, .5], [1.1, .3], [1.45, .65]]) for (const a of [a0, a1]) L.push(ell(Math.cos(a) * k + (a === a0 ? .035 : -.035), y, -Math.sin(a) * k, .035, .11, .11, 0xd9981c, 12)); const m = mesh(L, 'cheese'); m.geometry.translate(0, .03, 1.05); return m; },
  egg: () => mesh(lump(.92, 5, .08, 0xffffff, null, .62).translate(0, .42, 0), 'egg'),
  cricket: () => {
    const b = 0x7a4b26, d = 0x4a2a13, L = [ell(-.45, .36, 0, .75, .27, .3, b, 18), ell(.28, .4, 0, .27, .28, .3, d, 14), ell(.62, .4, 0, .22, .25, .25, b, 14), ell(-.4, .54, 0, .78, .1, .24, 0x9a6a38, 14)];
    for (const s of [1, -1]) { L.push(ell(.72, .48, s * .19, .06, .08, .05, 0x120a05, 8)); L.push(bent([[-.3, .3, s * .25], [-.62, .75, s * .45], [-.98, .92, s * .5]], t => .12 - t * .08, b, 10, 7), bent([[-.98, .92, s * .5], [-1.1, .4, s * .55], [-1.28, .03, s * .6]], () => .03, d, 8, 5)); for (const x of [.2, .42]) L.push(bent([[x, .25, s * .2], [x + .08, .3, s * .5], [x + .16, .02, s * .68]], () => .032, d, 8, 5)); L.push(bent([[.8, .52, s * .08], [1.2, .85, s * .3], [1.75, .8, s * .55]], t => .014, d, 12, 4)); L.push(bent([[-1.15, .36, s * .1], [-1.4, .4, s * .25], [-1.6, .34, s * .32]], () => .018, d, 6, 4)); }
    return mesh(L, 'shell');
  },
  shrimp: () => { const L = [], w = new THREE.Color(0xfde3d3); for (let i = 0; i < 9; i++) { const a = -.5 + i * .42, r = .72, k = .34 - i * .022; L.push(P(i % 2 ? 0xff9a70 : 0xffe9dc, ell(Math.cos(a) * r, .33, Math.sin(a) * r, k * .8, k, k, 0, 16).rotateY(0), (c, x, y) => { if (y > .5) c.lerp(w, .3); })); } for (const s of [-.2, 0, .2]) L.push(ell(Math.cos(3.25 + s) * .75, .2, Math.sin(3.25 + s) * .95 - .18, .1, .05, .28, 0xe4562f, 10)); L.push(ell(.68, .4, -.62, .2, .22, .34, 0xf58a63, 14), ell(.82, .55, -.8, .05, .05, .05, 0x160c08, 8), ell(.56, .55, -.84, .05, .05, .05, 0x160c08, 8)); for (const s of [-1, 1]) L.push(bent([[.68, .45, -.9], [.7 + s * .3, .8, -1.2], [.3 + s * .7, .6, -1.5]], () => .013, 0xe4562f, 12, 4)); return mesh(L, 'shrimp'); },
  lemon: () => mesh(slab(1, 0, 6.2832, .3, .8), 'round'),
  chili: () => mesh([bent([[-1.15, .2, .3], [-.5, .24, 0], [.3, .28, -.08], [.95, .3, .1]], t => .03 + .25 * Math.pow(t, .55), 0xd11f16, 30, 14), ell(.98, .3, .1, .1, .22, .22, 0x3f8a2f, 12), bent([[1, .3, .1], [1.25, .38, .18], [1.42, .5, .16]], () => .05, 0x4d9437, 8, 7)], 'gloss'),
  cinnamon: () => { const L = []; for (const s of [1, -1]) { const g = bent(Array.from({ length: 22 }, (_, i) => { const a = i * .36, r = .24 - i * .0085; return [0, .27 + Math.sin(a) * r, s * (.25 - Math.cos(a) * r * .95)]; }), () => .03, 0xe8c09a, 60, 6); const p = g.attributes.position, q = g.clone(); void p; void q; const e = new THREE.CylinderGeometry(.25, .25, 2.3, 24, 1, true); e.rotateZ(Math.PI / 2); e.translate(0, .27, s * .235); L.push(P(0xffe2c4, e, (c, x, y, z) => { c.multiplyScalar(.82 + .3 * Math.abs(Math.sin(z * 60 + y * 40))); })); for (const x of [-1.14, 1.14]) L.push(g.clone().translate(x, 0, 0)); } const m = mesh(L, 'bark'); return m; },
  marble: () => { const o = mesh(new THREE.SphereGeometry(.9, 40, 28).translate(0, .9, 0), drop(0xcfeaf5, .38)); const L = []; for (let k = 0; k < 3; k++) L.push(bent([0, 1, 2, 3, 4].map(i => { const a = i * .9 + k * 2.09, r = Math.sin(i / 4 * Math.PI) * .42; return [Math.cos(a) * r, .28 + i * .31, Math.sin(a) * r]; }), t => .02 + .13 * Math.sin(Math.PI * t), [0x1f6fd0, 0xe0463a, 0xf3b61f][k], 20, 8)); return group(mesh(L, 'gloss'), o); }
};
export const FACTOR = { honey: 1, water: 1, sugar: .95, apple: 1.25, banana: 1.05, watermelon: 1.25, grape: .95, rice: .8, sesame: .42, peanut: .95, corn: .75, bread: .8, cheese: .95, egg: 1, cricket: 1.15, shrimp: 1.1, lemon: 1.15, chili: 1.1, cinnamon: 1, marble: .8 };
export const SIZES = [.75, 1.25, 2.1];

// Kết cấu từng món. m: nặng; e: độ nảy; kind: chất; face: hướng mặt cắt mà kiến ăn được; hard: phải cắn vỡ trước; w: từ tả kết cấu.
export const PHYS = {
  honey: { m: 9, e: 0, mat: 'liquid', vis: 1, w: ['lỏng, đặc, dính', 'thick and sticky'] }, water: { m: 9, e: 0, mat: 'liquid', vis: .2, w: ['lỏng, trong', 'wet and clear'] },
  sugar: { m: 1.5, e: .1, mat: 'grain', crumbs: 0xffffff, w: ['cứng, nhiều hạt nhỏ', 'hard little grains'] }, apple: { m: 2, e: .12, mat: 'crisp', face: [1.571], juicy: .55, w: ['giòn, mọng nước', 'crisp and juicy'] },
  banana: { m: 1.6, e: 0, mat: 'soft', climb: true, w: ['mềm, dẻo', 'soft and mushy'] }, watermelon: { m: 4, e: .05, mat: 'crisp', face: [.8, 1.571, 2.35], juicy: .7, w: ['mọng nước', 'full of juice'] },
  grape: { m: 1.5, e: .3, mat: 'soft', roll: 1.1, skin: true, juicy: 1, w: ['vỏ dai, ruột mọng nước', 'tough skin, juicy inside'] }, rice: { m: .5, e: .25, mat: 'hard', w: ['cứng, khô', 'hard and dry'] },
  sesame: { m: .2, e: .2, mat: 'hard', w: ['bé xíu, nhẹ', 'tiny and light'] }, peanut: { m: 1.2, e: .2, mat: 'hard', hard: 1, crumbs: 0xe8cfa0, w: ['cứng, nhiều dầu', 'hard and oily'] },
  corn: { m: 1.2, e: .25, mat: 'hard', hard: 1.5, crumbs: 0xf3cf62, w: ['rất cứng', 'very hard'] }, bread: { m: .4, e: .15, mat: 'soft', crumbs: 0xf1e2c4, w: ['xốp, nhẹ', 'light, full of holes'] },
  cheese: { m: 1.8, e: .05, mat: 'soft', w: ['dẻo, béo', 'soft and creamy'] }, egg: { m: 1.2, e: 0, mat: 'soft', crumbs: 0xf5b93c, w: ['bở, dễ vụn', 'crumbly'] },
  cricket: { m: 1, e: .1, mat: 'hard', w: ['vỏ cứng, nhẹ', 'light with a hard shell'] }, shrimp: { m: 1.6, e: .1, mat: 'soft', w: ['mềm, dai', 'soft and chewy'] },
  lemon: { m: 1.6, e: .1, mat: 'crisp', w: ['mọng nước, chua', 'juicy and sour'] }, chili: { m: .8, e: .15, mat: 'crisp', w: ['vỏ bóng, cay', 'shiny and hot'] },
  cinnamon: { m: .7, e: .2, mat: 'hard', w: ['khô, giống vỏ cây', 'dry, like bark'] }, marble: { m: 3, e: .45, mat: 'glass', roll: .35, w: ['cứng, trơn, lăn tròn', 'hard, smooth, it rolls'] }
};
const cache = {};
function base(id) { // dựng một lần, đưa tâm về giữa, tính đường bao nhìn từ trên xuống
  if (cache[id]) return cache[id]; const o = MAKE[id](), L = o.isGroup ? o.children : [o], all = [], bb = new THREE.Box3().setFromObject(o), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, cy = PHYS[id].roll ? (bb.min.y + bb.max.y) / 2 : 0;
  for (const m of L) { m.geometry.translate(-cx, -bb.min.y - cy, -cz); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) all.push([p.getX(i), p.getZ(i)]); }
  return cache[id] = { L, cy, h: bb.max.y - bb.min.y, hull: hull(all) };
}
function hull(pts) { // đường bao lồi, rút còn vài chục cạnh
  const s = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, c = Math.cos(a), d = Math.sin(a); let b = -1e9, q; for (const p of pts) { const v = p[0] * c + p[1] * d; if (v > b) { b = v; q = p; } } const l = s[s.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > .02) s.push(q); }
  if (Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < .02) s.pop(); return s;
}
export const shape = id => base(id);
export function makeFood(id) {
  const b = base(id), g = new THREE.Group(), pivot = new THREE.Group(); pivot.position.y = b.cy; g.add(pivot);
  for (const m of b.L) { const c = new THREE.Mesh(m.geometry.clone(), m.material); c.castShadow = c.receiveShadow = true; pivot.add(c); }
  g.userData.pivot = pivot; return g;
}
export const freeFood = o => o.traverse(m => m.geometry?.dispose());

// ---------- Món ăn bị ăn dần: cắn khuyết, rơi hạt, xẹp vỏ, nứt vỡ ----------
const v = new THREE.Vector3();
const each = (f, fn) => { for (const m of f.o.userData.pivot.children) { const p = m.geometry.attributes.position, h = m.geometry.attributes.hard; for (let i = 0; i < p.count; i++) { if (h && h.array[i]) continue; v.fromBufferAttribute(p, i); if (fn(v, i, m) !== false) p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.boundingSphere = null; } };
const local = (f, x, y, z) => f.o.userData.pivot.worldToLocal(new THREE.Vector3(x, y, z));
/** Khoét một miếng ở chỗ (x, z). top: cắn từ mặt trên xuống. */
export function bite(f, x, z, R, top) {
  f.o.updateMatrixWorld(true); const c = local(f, x, f.o.position.y, z), H = shape(f.id).h; R /= f.s * f.k;
  if (top) each(f, q => { const d = Math.hypot(q.x - c.x, q.z - c.z); if (d >= R || q.y < .05) return false; q.y = Math.max(.04, Math.min(q.y, H - Math.sqrt(R * R - d * d) * .8)); });
  else { const l = Math.hypot(c.x, c.z) || 1, ux = -c.x / l, uz = -c.z / l; let t = 1e9; each(f, q => { const a = (q.x - c.x) * ux + (q.z - c.z) * uz, b = Math.abs((q.z - c.z) * ux - (q.x - c.x) * uz); if (b < R * .5) t = Math.min(t, a); return false; }); if (t > 1e8) return; c.x += ux * t; c.z += uz * t; // mép còn lại của miếng
    each(f, q => { const dx = q.x - c.x, dz = q.z - c.z, dy = (q.y - H * .35) * .7, side = dz * ux - dx * uz, a = dx * ux + dz * uz, k = R * R - side * side - dy * dy; if (k <= 0) return false; const need = Math.sqrt(k) * (.85 + .15 * Math.sin(side * 40 / R)); if (a >= need) return false; q.x += ux * (need - a); q.z += uz * (need - a); }); }
}
export function takeGrains(f, x, z, n) { // viên đường: gỡ từng hạt vuông, hạt trên cùng và gần kiến nhất đi trước
  f.o.updateMatrixWorld(true); const c = local(f, x, f.o.position.y, z), m = f.o.userData.pivot.children[0], p = m.geometry.attributes.position; f.left ||= Array.from({ length: p.count / 24 }, (_, i) => { let X = 0, Y = 0, Z = 0; for (let k = 0; k < 24; k++) { X += p.getX(i * 24 + k); Y += p.getY(i * 24 + k); Z += p.getZ(i * 24 + k); } return [i, X / 24, Y / 24, Z / 24]; });
  f.left.sort((a, b) => (Math.hypot(b[1] - c.x, b[3] - c.z) - b[2] * 1.3) - (Math.hypot(a[1] - c.x, a[3] - c.z) - a[2] * 1.3)); for (const [i] of f.left.splice(-n)) for (let k = 0; k < 24; k++) p.setXYZ(i * 24 + k, 0, .02, 0); p.needsUpdate = true;
}
export function wrinkle(f, k) { // quả nho: vỏ thủng rồi xẹp nhăn dần. k: 0 tròn căng, 1 xẹp hẳn
  f.base ||= f.o.userData.pivot.children.map(m => m.geometry.attributes.position.array.slice()); const cy = shape(f.id).cy; f.o.updateMatrixWorld(true); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(f.o.userData.pivot.quaternion.clone().invert());
  f.o.userData.pivot.children.forEach((m, n) => { const B = f.base[n], p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.set(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]); const w = Math.sin(v.x * 11 + v.y * 5) * Math.cos(v.z * 12 + v.x * 3); v.multiplyScalar(1 - k * (.16 + .10 * w)); if (f.hole) { const d = v.distanceTo(f.hole); if (d < .34) v.multiplyScalar(1 - .3 * (1 - d / .34)); } const y = v.dot(up); v.addScaledVector(up, -(y + cy) * k * .5); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; m.geometry.computeVertexNormals(); });
}
export function pierce(f, x, z) { f.o.updateMatrixWorld(true); f.hole = local(f, x, f.o.position.y + shape(f.id).cy * f.s * .75, z).normalize().multiplyScalar(.84); const m = f.o.userData.pivot.children[0], p = m.geometry.attributes.position, c = m.geometry.attributes.color; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const d = v.distanceTo(f.hole); if (d < .26) c.setXYZ(i, .55, .62, .25); } c.needsUpdate = true; wrinkle(f, 0); }
export function split(f) { // hạt cứng nứt đôi, lộ ruột nhạt màu
  const col = new THREE.Color(f.id === 'corn' ? 0xfff6d8 : 0xfff0d0), H = shape(f.id).h; for (const m of f.o.userData.pivot.children) { const c = m.geometry.attributes.color; each(f, (q, i, mm) => { if (mm !== m) return false; const d = Math.abs(q.x - .04 * Math.sin(q.z * 14)); if (d < .16) { q.y = Math.min(q.y, H * (.15 + d * 3.2)); c.setXYZ(i, col.r, col.g, col.b); } q.x += Math.sign(q.x) * .08; }); c.needsUpdate = true; }
}
export function flatten(f, k) { each(f, q => { q.y = Math.min(q.y, Math.max(.03, shape(f.id).h * (1 - k))); }); }
/** Tính lại đường bao sau khi bị cắn, để va chạm và chỗ đứng khớp với phần còn lại. */
export function rehull(f) { const all = []; for (const m of f.o.userData.pivot.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .03 || !f.left) all.push([p.getX(i), p.getZ(i)]); } if (all.length > 8) f.hull = hull(all); }
