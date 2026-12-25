// Bể kiến: mặt đất phía trên, lát cắt tổ nhìn qua kính phía trước.
import * as THREE from '../lib/three.module.min.js';
import { merge, paint, ell, weld, tinted, eggGeo, larvaGeo, pupaGeo } from './ant.js';
import { tex, tri, photo } from './tex.js';

export const TANK = { w: 22, zb: -9, zf: 8.9, deep: 24 };
export const DOOR = { x: -4, z: 7.3 };
export const WALL = 6.5; // mặt trong của tổ, nơi kiến bò

// ---------- Tổ ----------
export const ROOMS = {
  r_store:   { x: -13, y: -6.8, rx: 5.2, ry: 2.3 },
  r_rest:    { x: 9.5, y: -6.6, rx: 5, ry: 2.1 },
  r_nursery: { x: -11.5, y: -14.2, rx: 5.8, ry: 2.5 },
  r_queen:   { x: 9, y: -16.6, rx: 7, ry: 3.1 },
  r_trash:   { x: -13.5, y: -21, rx: 4, ry: 1.6 }
};
const N = { door: [-4, -.4], a1: [-4.4, -2.4], a: [-4.1, -4.6], s1: [-7.4, -5.9], b1: [-2.7, -6.2], b: [-1.4, -8.2], q1: [3, -7.2], c1: [-.4, -10.6], c: [.4, -12.8], n1: [-3.2, -13.9], c2: [1.6, -15], t1: [-15.4, -17.6],
  r_store: [-12, -7.6], r_rest: [8.5, -7.2], r_nursery: [-11, -15.2], r_queen: [7, -17.6], r_trash: [-13.5, -21.4] };
const E = 'door-a1 a1-a a-s1 s1-r_store a-b1 b1-b b-q1 q1-r_rest b-c1 c1-c c-n1 n1-r_nursery c-c2 c2-r_queen r_nursery-t1 t1-r_trash'.split(' ').map(e => e.split('-'));
const ADJ = {}; for (const [a, b] of E) { (ADJ[a] ||= []).push(b); (ADJ[b] ||= []).push(a); }
export const NODES = N;
export function route(from, to) {
  const prev = { [from]: null }, q = [from];
  while (q.length) { const n = q.shift(); if (n === to) break; for (const m of ADJ[n]) if (!(m in prev)) { prev[m] = n; q.push(m); } }
  const out = []; for (let n = to; n; n = prev[n]) out.unshift(n); return out;
}

// Nhiễu trơn trên lưới ô vuông. Hàng vạn điểm cạnh nhau dùng chung vài nút lưới, nên nút nào tính rồi thì nhớ lại (LV), khỏi tính sin lần nữa.
const LI = new Int32Array(8192).fill(1 << 30), LJ = new Int32Array(8192), LV = new Float64Array(8192);
function hash(x, y) { const k = (x * 97 + y * 7919) & 8191; if (LI[k] !== x || LJ[k] !== y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; LI[k] = x; LJ[k] = y; LV[k] = s - Math.floor(s); } return LV[k]; }
const far = (x, y) => Math.sqrt(x * x + y * y);
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
const fbm = (x, y) => vnoise(x, y) * .55 + vnoise(x * 2.1, y * 2.1) * .28 + vnoise(x * 4.3, y * 4.3) * .17;

export const PITS = []; // hố cát của sư tử kiến: { x, z, r, d }
export function sunk(x, z) { let y = 0; for (const p of PITS) { const L = Math.hypot(x - p.x, z - p.z); if (L < p.r + 1.6) y += (L < p.r ? -p.d * (1 - L / p.r) : 0) + .15 * p.r / 2.25 * Math.exp(-(((L - p.r - .1) / .4) ** 2)); } return y; }
export function ground(x, z) {
  const d = far(x - DOOR.x, z - DOOR.z);
  return (fbm(x * .16 + 9, z * .16 + 4) - .5) * 1.1 + 1.15 * Math.exp(-(((d - 2) / .85) ** 2)) - 1.7 * Math.exp(-((d / .95) ** 2)) + (PITS.length ? sunk(x, z) : 0);
}
const WAYS = E.map(([a, b]) => { const [x, y] = N[a], [bx, by] = N[b], dx = bx - x, dy = by - y; return { x, y, dx, dy, k: 1 / (dx * dx + dy * dy) }; }), HOLES = Object.values(ROOMS);
function carve(x, y) { // khoảng cách tới lòng hang (âm = trong hang)
  let d = 1e9;
  for (let i = 0; i < HOLES.length; i++) { const r = HOLES[i]; d = Math.min(d, (far((x - r.x) / r.rx, (y - r.y) / r.ry) - 1) * Math.min(r.rx, r.ry)); }
  for (let i = 0; i < WAYS.length; i++) { const w = WAYS[i], t = Math.max(0, Math.min(1, ((x - w.x) * w.dx + (y - w.y) * w.dy) * w.k)); d = Math.min(d, far(x - w.x - w.dx * t, y - w.y - w.dy * t) - 1.02); }
  return d + (fbm(x * .8, y * .8) - .5) * .55;
}

let garden; export const gardenBackdrop = () => garden ||= photo('garden'); // vườn nhìn qua cửa sổ, đã nhoè; ba cảnh dùng chung một ảnh
/** Chỗ (x, y) trên lát cắt tổ là gì: phòng nào, đường hầm, cửa tổ hay đất. */
export function placeAt(x, y) {
  if (Math.hypot(x - N.door[0], y - N.door[1]) < 1.5) return 'door';
  for (const k in ROOMS) { const q = ROOMS[k]; if (((x - q.x) / q.rx) ** 2 + ((y - q.y) / q.ry) ** 2 < 1.08) return k; }
  for (const [a, b] of E) { const [ax, ay] = N[a], [bx, by] = N[b], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < 1.15) return 'tunnel'; }
  return 'soil';
}
export function studioEnv(renderer) {
  const s = new THREE.Scene(); { const t = photo('garden'); t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(2, 1); const m = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })); s.add(m); }
  const box = (x, y, z, w, h, d, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
  box(0, 9, 0, 8, .2, 8, 0xffffff, 7); box(-9, 5, 3, .2, 6, 6, 0xfff1d6, 6); box(9, 4, -3, .2, 4, 8, 0xd6ecff, 2.5); box(0, -6, 0, 30, .2, 30, 0x6b4a30, .7); box(0, 3, 10, 5, 3, .2, 0xffffff, 3);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); return t;
}

/** Dựng bể theo từng bước, giữa hai bước thì trang được nghỉ một nhịp. fine: bản nhiều chi tiết cho màn hình lớn. Trên điện thoại một hạt cát chỉ to vài điểm ảnh, nên dùng khối ít mặt hơn nhiều mà nhìn vẫn như nhau. */
export function* buildWorld(scene, fine = true) {
  const W = TANK.w, zb = TANK.zb, zf = TANK.zf;
  const earth = (t, k, b) => tri(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97 }), t, k, b, true), topMat = earth(tex('top'), .075, .22), soilMat = earth(tex('wall'), .075, .30);
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  // Thời tiết chỉnh qua mấy số này. seep: đất ngả màu ấm hay lạnh ở tầng trên và tầng sâu, damp là độ ướt, reach là nước đã thấm sâu tới đâu. sway: cỏ ngả theo gió.
  const seep = { hotTop: { value: new THREE.Vector4(1, 1, 1, 0) }, hotDeep: { value: new THREE.Vector4(1, 1, 1, 0) }, damp: { value: 0 }, reach: { value: 0 } }, sway = { swT: { value: 0 }, swG: { value: 0 } };
  { const old = soilMat.onBeforeCompile; soilMat.onBeforeCompile = s => {
    old(s); Object.assign(s.uniforms, seep); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 hotTop, hotDeep; uniform float damp, reach;').replace('#include <color_fragment>', `#include <color_fragment>
    { float dp = -vOP.y, lum = dot(diffuseColor.rgb, vec3(.3, .55, .15)), wob = sin(vOP.x * .55) * .5 + sin(vOP.x * 1.7 + 1.3) * .25;
      diffuseColor.rgb = mix(diffuseColor.rgb, hotTop.rgb * lum * 2.1, hotTop.a * smoothstep(11., .5, dp + wob));
      diffuseColor.rgb = mix(diffuseColor.rgb, hotDeep.rgb * lum * 2.1, hotDeep.a * smoothstep(9., 20., dp + wob));
      diffuseColor.rgb *= 1. - damp * .46 * smoothstep(reach + .9, reach - .5, dp + wob); }`); }; soilMat.customProgramCacheKey = () => 'tri3-seep'; }

  // mặt đất
  const nx = fine ? 150 : 110, nz = fine ? 70 : 52, top = new THREE.PlaneGeometry(1, 1, nx, nz); top.rotateX(-Math.PI / 2);
  { const p = top.attributes.position, u = top.attributes.uv, k = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * 2 * W, z = zb + (p.getZ(i) + .5) * (zf - zb), y = ground(x, z), d = far(x - DOOR.x, z - DOOR.z); p.setXYZ(i, x, y, z); u.setXY(i, x * .11, z * .11);
      const m = fbm(x * .3 + 40, z * .3); c1.set(0xd2a674).lerp(c2.set(0xb98352), m); const moss = Math.max(0, fbm(x * .13 + 3, z * .17 + 80) - .56) * 5 * Math.min(1, Math.max(0, (3 - z) / 5)); c1.lerp(c2.set(0x7f9a48), Math.min(.75, moss));
      if (d < 3.4) c1.lerp(c2.set(0x9a6238), .75 * (1 - d / 3.4) + .2); if (d < 1) c1.multiplyScalar(.16 + .5 * d);
      k[i * 3] = c1.r; k[i * 3 + 1] = c1.g; k[i * 3 + 2] = c1.b; }
    top.setAttribute('color', new THREE.BufferAttribute(k, 3)); top.computeVertexNormals(); }
  const topM = new THREE.Mesh(top, topMat); topM.receiveShadow = true; topM.name = 'ground'; scene.add(topM); yield;

  // lát cắt phía trước, khoét hang
  const fx = fine ? 230 : 176, fy = fine ? 130 : 100, f = new THREE.PlaneGeometry(1, 1, fx, fy);
  { const p = f.attributes.position, u = f.attributes.uv, k = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * 2 * W, t = p.getY(i) + .5, yt = ground(x, zf), y = -TANK.deep + t * (yt + TANK.deep), d = carve(x, Math.min(y, -.1));
      const e = Math.max(0, Math.min(1, (d + .32) / .5)), s = e * e * (3 - 2 * e), near = y > yt - .15 ? 1 : s;
      p.setXYZ(i, x, y, WALL - .12 + (zf - WALL + .12) * near + (near < .5 ? (fbm(x * 1.4, y * 1.4) - .5) * .22 : 0)); u.setXY(i, x * .11, y * .11);
      const band = fbm(x * .05, y * .32 + 5), dep = -y / TANK.deep; c1.set(0xb77a48).lerp(c2.set(0x8a5230), Math.min(1, dep * 1.15)); c1.lerp(c2.set(0xd6a671), Math.max(0, band - .52) * 2.6); c1.lerp(c2.set(0x6b3d23), Math.max(0, .42 - band) * 2);
      if (near < .98) c1.lerp(c2.set(0xc99a69), (1 - near) * .55); if (near > .1 && near < .9) c1.multiplyScalar(.78);
      k[i * 3] = c1.r; k[i * 3 + 1] = c1.g; k[i * 3 + 2] = c1.b; }
    f.setAttribute('color', new THREE.BufferAttribute(k, 3)); f.computeVertexNormals(); }
  const front = new THREE.Mesh(f, soilMat); front.receiveShadow = true; front.castShadow = false; front.name = 'nest'; scene.add(front); yield;

  // hai bên và phía sau
  const side = (n, at) => { const g = new THREE.PlaneGeometry(1, 1, n, 24), p = g.attributes.position, u = g.attributes.uv, k = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const [x, z] = at(p.getX(i) + .5), y = -TANK.deep + (p.getY(i) + .5) * (ground(x, z) + TANK.deep); p.setXYZ(i, x, y, z); u.setXY(i, (x + z) * .11, y * .11); const b = fbm((x + z) * .05, y * .32 + 5); c1.set(0xb77a48).lerp(c2.set(0x8a5230), -y / TANK.deep).lerp(c2.set(0xd6a671), Math.max(0, b - .52) * 2.6); k.set([c1.r, c1.g, c1.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, soilMat)); };
  side(40, t => [W, zf + t * (zb - zf)]); side(40, t => [-W, zb + t * (zf - zb)]); yield;

  // khung gỗ, kính, bàn
  const woodMat = tri(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }), tex('wood'), .06, .05);
  const solid = g => { const o = new THREE.Mesh(g, woodMat); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }, bars = [], bar = (x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z); bars.push(g); return g; };
  const H = 5.2, wx = W + .5, cz = (zb + zf) / 2, dz = zf - zb;
  bar(0, -TANK.deep - 1, cz, W * 2 + 3.4, 2, dz + 3.4);
  for (const x of [-wx, wx]) for (const z of [zb - .4, zf + .55]) bar(x, (H - TANK.deep) / 2, z, .8, TANK.deep + H, .8);
  bar(0, H, zb - .4, W * 2 + 1.8, .8, .8); for (const x of [-wx, wx]) bar(x, H, cz, .8, .8, dz + 1.6); solid(merge(bars)); const lip = solid(new THREE.BoxGeometry(W * 2 + 1.8, .8, .8)); lip.position.set(0, H, zf + .55);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xeaf7f4, transparent: true, opacity: .07, roughness: .02, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), panes = [];
  const pane = (w, h, x, y, z, ry) => panes.push(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z));
  pane(W * 2 + .4, TANK.deep + H, 0, (H - TANK.deep) / 2, zf + .35, 0); pane(W * 2, H, 0, H / 2, zb - .3, 0); pane(dz, TANK.deep + H, W + .3, (H - TANK.deep) / 2, cz, Math.PI / 2); pane(dz, TANK.deep + H, -W - .3, (H - TANK.deep) / 2, cz, Math.PI / 2); { const o = new THREE.Mesh(merge(panes), glass); o.renderOrder = 5; scene.add(o); }
  const table = new THREE.Mesh(new THREE.CircleGeometry(120, 48).rotateX(-Math.PI / 2), tri(new THREE.MeshStandardMaterial({ color: 0xd8b48c, roughness: .45 }), tex('wood'), .022, .1)); table.position.y = -TANK.deep - 2; table.receiveShadow = true; scene.add(table);

  // cây cỏ, đá, lá khô, cành que
  const obst = [], grains = []; let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const stones = [], greens = [], misc = [];
  const ball = weld(new THREE.IcosahedronGeometry(1, fine ? 10 : 6)), rock = (x, z, r, hex) => { const g = ball.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + (fbm(p.getX(i) * 1.6 + x, p.getY(i) * 1.6 + p.getZ(i) + z) - .5) * .8 + (fbm(p.getX(i) * 6 + p.getZ(i) * 2, p.getY(i) * 6 + z) - .5) * .10; p.setXYZ(i, p.getX(i) * r * n, p.getY(i) * r * .68 * n, p.getZ(i) * r * n); } g.computeVertexNormals(); g.translate(x, ground(x, z) + r * .22, z); stones.push(paint(g, hex, (c, a, b, d) => c.multiplyScalar(.8 + .4 * fbm(a * 2, b * 2 + d)))); obst.push({ x, z, r: r * 1.12 }); };
  for (const r of [[-17, -4.5, 2, 0x9a958c], [-19.4, -1.6, 1.05, 0xb6a999], [15.5, -6.2, 1.5, 0x8c8a86], [18.3, 4.6, 1.1, 0xa89c8e], [-13.8, -6.8, .9, 0x827d76]]) { rock(...r); yield; }
  const blade = (x, z, h, lean, a, hex) => { const g = new THREE.PlaneGeometry(1, 1, 2, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, w = p.getX(i) * .36 * (1 - t * t) * (.6 + h * .08), b = lean * t * t; p.setXYZ(i, w * Math.cos(a) + b * Math.sin(a), t * h, -w * Math.sin(a) + b * Math.cos(a) + Math.abs(p.getX(i)) * .08); } g.computeVertexNormals(); g.translate(x, ground(x, z) - .1, z); greens.push(paint(g, hex, (c, X, Y) => c.multiplyScalar(.6 + .55 * Math.min(1, (Y - ground(x, z)) / h)))); };
  for (const [cx, cz, n, sp] of [[-19, -7, 26, 2.4], [-8, -8, 22, 2.6], [4, -8, 26, 3], [18, -7.6, 30, 2.6], [20, 0, 9, 1], [-20.6, 3, 9, .9]]) for (let i = 0; i < n; i++) blade(Math.max(-21.4, Math.min(21.4, cx + (R() - .5) * sp * 2)), Math.max(-8.7, cz + (R() - .5) * 1.9), 2.2 + R() * 4.2, .8 + R() * 2, R() * 6.28, [0x5f9e3c, 0x7db84a, 0x4b8a37, 0x93c457][Math.floor(R() * 4)]);
  for (let i = 0; i < 46; i++) { const x = (R() - .5) * 40, z = -8 + R() * 15.5; if (Math.hypot(x - DOOR.x, z - DOOR.z) < 3.6) continue; const r = .08 + R() * .2; stones.push(ell(x, ground(x, z) + r * .4, z, r * 1.2, r * .8, r, [0xbfb2a0, 0x9b8c7b, 0xd9cbb4, 0x8b6f57][i % 4], 7)); }
  yield;
  // nấm nhỏ
  for (const [x, z, h] of [[-11.5, -7.4, 2.6], [-10.5, -7.9, 1.7], [11.7, -7.6, 2.1]]) { const y = ground(x, z); misc.push(paint(new THREE.CylinderGeometry(.17, .24, h, 12).translate(x, y + h / 2, z), 0xf3e6cf)); const cap = new THREE.SphereGeometry(h * .36, 22, 12, 0, 6.283, 0, 1.75); cap.scale(1, .72, 1); cap.translate(x, y + h * .92, z); misc.push(paint(cap, 0xcb4a2c, (c, a, b, d) => { if (Math.sin(a * 7) * Math.cos(d * 8) > .72) c.set(0xfff3dd); })); obst.push({ x, z, r: .5 }); }
  // cành que
  { const pts = [[8, .3, -3.6], [11, .5, -4.4], [14, .55, -3.6], [16.6, .4, -3.9]].map(([x, y, z]) => new THREE.Vector3(x, ground(x, z) + y, z)); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .3, 9); misc.push(paint(g, 0x7d5637, (c, x, y, z) => c.multiplyScalar(.75 + .5 * fbm(x * 1.3, z * 9 + y * 9)))); for (const x of [9, 10.6, 12.2, 13.8, 15.6]) obst.push({ x, z: -4 + .2 * Math.sin(x), r: .7 }); }
  // lá khô
  for (const [x, z, a, r, hex] of [[-14, 3.6, .6, 2.1, 0xc98a3d], [13.5, 5.6, 2.4, 1.7, 0xb5652b], [3.8, -5.6, 4, 1.5, 0xd8a94c]]) { const g = new THREE.PlaneGeometry(2, 1, 22, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) / 2 + .5, w = Math.sin(Math.PI * Math.pow(t, .8)) * .55, v = p.getY(i) * 2 * w, u = (t - .5) * 2; const X = u * r, Z = v * r; p.setXYZ(i, X * Math.cos(a) - Z * Math.sin(a), .10 + Math.abs(v) * .34 * r * .5 + u * u * .22, X * Math.sin(a) + Z * Math.cos(a)); } for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Z = p.getZ(i) + z; p.setXYZ(i, X, p.getY(i) + ground(X, Z), Z); } g.computeVertexNormals(); const V = g.attributes.uv; greens.push(paint(g, hex, () => {})); void V; }
  const add = (l, m) => { const o = new THREE.Mesh(merge(l.map(g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; })), m); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  yield;
  { // cát sỏi li ti rải trên mặt đất: hạt nhỏ dùng khối ít mặt và không đổ bóng, chỉ sỏi to mới đổ bóng
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Z = new THREE.Vector3(), cs = [0xe9e2d6, 0xd9c7ac, 0xb9946c, 0x8a6a4c, 0x5a4a40, 0xf3ede2, 0xa87f58], L = [[], [], []];
    for (let i = 0; i < 2600; i++) { const x = (R() - .5) * 43.4, z = zb + .2 + R() * (zf - zb - .4), d = Math.hypot(x - DOOR.x, z - DOOR.z); if (d < 1.1) continue; const r = .035 + R() ** 4 * .15; E.set(R() * 6, R() * 6, R() * 6); M.compose(V.set(x, ground(x, z) + r * .3, z), Q.setFromEuler(E), Z.set(r, r * (.6 + R() * .4), r * (.7 + R() * .3))); L[r < .075 ? 0 : fine || r > .12 ? 2 : 1].push([M.clone(), cs[Math.floor(R() * 7)]]); }
    const gm = new THREE.MeshStandardMaterial({ roughness: .45 }); L.forEach((l, big) => { if (!l.length) return; const g = weld(big || fine ? new THREE.IcosahedronGeometry(1, big >> 1) : new THREE.OctahedronGeometry(1, 0)); g.setAttribute('normal', g.attributes.position.clone()); const m = new THREE.InstancedMesh(g, gm, l.length); l.forEach(([k, c], i) => { m.setMatrixAt(i, k); m.setColorAt(i, c1.set(c)); }); m.receiveShadow = true; m.castShadow = !!big; m.frustumCulled = false; scene.add(m); grains.push(m); }); }
  yield;
  const stoneM = add(stones, tri(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), tex('top'), .22, .12, true)), greenMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide });
  greenMat.onBeforeCompile = s => { Object.assign(s.uniforms, sway); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float swT, swG;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { float sh = max(0., position.y - .5), sw = swG * (.72 + .28 * sin(swT * 8. + position.x * 1.9 + position.z)) * sh * sh / (1. + .16 * sh); transformed.x += sw * .15; transformed.y -= sw * swG * .05; }`); };
  add(greens, greenMat); add(misc, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); yield;

  // ánh sáng
  const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x9a6b45, .75); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.6); sun.position.set(-20, 34, 26); sun.target.position.set(0, -6, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 24, bottom: -26, near: 5, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target);

  // trứng, ấu trùng, nhộng, thức ăn trong kho
  const inst = (g, n, o = {}) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, ...o }), n); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const brood = fine ? { egg: inst(eggGeo(), 60), larva: inst(larvaGeo(), 40), pupa: inst(pupaGeo(), 30) } : { egg: inst(eggGeo(7), 60), larva: inst(larvaGeo(6), 40), pupa: inst(pupaGeo(7), 30) };
  const grain = tinted(inst(merge([ell(0, .5, 0, .62, .5, .5, 0xffffff, fine ? 9 : 7)]), 130, { roughness: .55 }));
  const junk = inst(merge([ell(0, .3, 0, .6, .25, .3, 0x5d4632, 7)]), 24, { roughness: .9 });
  yield;
  { const m = new THREE.Matrix4(); for (let i = 0; i < 24; i++) { const r = ROOMS.r_trash, a = i * 2.4, k = Math.sqrt(i / 24); m.makeRotationZ(a).setPosition(r.x + .6 + Math.cos(a) * k * r.rx * .6, r.y - .3 + Math.sin(a) * k * r.ry * .5, WALL + .12); m.scale(new THREE.Vector3(.38, .38, .38)); junk.setMatrixAt(i, m); } junk.count = 24; }
  // bóng nét hơn khi máy quay lại gần
  let fs = 0; const focus = (x, y, z, half) => { const h = Math.min(27, Math.max(5, half)), k = h > 24 ? 0 : 1; x *= k; y = k ? y : -6; z = k ? z : 2; const c = sun.shadow.camera; if (Math.abs(fs - h) > .4) { fs = h; Object.assign(c, { left: -h, right: h, top: h * .95, bottom: -h * .97 }); c.updateProjectionMatrix(); } const u = h / 512; x = Math.round(x / u) * u; y = Math.round(y / u) * u; z = Math.round(z / u) * u; sun.target.position.set(x, y, z); sun.position.set(x - 20, y + 40, z + 24); };
  // hố cát: hạ mặt đất, sỏi và cát quanh điểm (x, z) theo PITS
  const flat = [topM, stoneM].map(m => ({ m, y: Float32Array.from({ length: m.geometry.attributes.position.count }, (_, i) => m.geometry.attributes.position.getY(i)), k: m.geometry.attributes.color.array.slice() })), gy = grains.map(m => Float32Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array[i * 16 + 13]));
  const dent = (x, z) => {
    for (const { m, y, k } of flat) { const q = m.geometry.attributes.color; const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, a = p.array; for (let i = 0; i < p.count; i++) { const X = a[i * 3], Z = a[i * 3 + 2]; if (Math.abs(X - x) > 4 || Math.abs(Z - z) > 4) continue; a[i * 3 + 1] = y[i] + sunk(X, Z); if (m === topM) { const e = .15, h = ground(X, Z), u = (h - ground(X + e, Z)) / e, w = (h - ground(X, Z + e)) / e, l = Math.hypot(u, 1, w); n.setXYZ(i, u / l, 1 / l, w / l); const v = 1 - .5 * Math.min(1, Math.max(0, -sunk(X, Z)) / 1.7); for (let j = 0; j < 3; j++) q.array[i * 3 + j] = k[i * 3 + j] * v; } } p.needsUpdate = true; if (m === topM) n.needsUpdate = q.needsUpdate = true; }
    grains.forEach((m, k) => { const a = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const X = a[i * 16 + 12], Z = a[i * 16 + 14]; if (Math.abs(X - x) < 4 && Math.abs(Z - z) < 4) a[i * 16 + 13] = gy[k][i] + sunk(X, Z); } m.instanceMatrix.needsUpdate = true; });
  };
  return { dent, focus, lip, ground: topM, front, obst, brood, grain, sun, hemi, topMat, soilMat, stoneMat: stoneM.material, seep, sway };
}
