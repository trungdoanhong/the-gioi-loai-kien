// Thiên địch của đàn kiến: nhện nhảy, đàn kiến lửa, rết, sư tử kiến. Mỗi con có hình 3D và cách săn riêng.
// Trong app không con kiến nào chết: con bị bắt luôn được cứu hoặc tự vùng ra, rồi về tổ nghỉ.
import * as THREE from '../lib/three.module.min.js';
import { AntCrew, newAnt, STRIDE, merge, paint, ell, cone, tube, fuzz, segGeo } from './ant.js';
import { makeSpecies } from './species.js';
import { ground, DOOR, PITS } from './world.js';
import { edge } from './body.js';

export const FOES = [
  { id: 'f_spider', vi: 'con nhện', en: 'spider', color: 0x6b5a48, w: ['Rình, nhảy vồ, ngại kiến lính', 'Stalks, pounces, fears soldiers'], f: ['Nhện nhảy rình rồi vồ mồi. Kiến lính cùng xông ra cắn chân nhện để cứu bạn.', 'The jumping spider stalks and pounces. Soldier ants bite its legs to save their friend.'], spot: ['tám mắt', 'eight eyes', [.44, .40, 0]] },
  { id: 'f_raid', vi: 'đàn kiến lửa', en: 'fire ants', color: 0xa8361a, w: ['Đi thành đàn, tranh thức ăn', 'Come as a group, steal food'], f: ['Kiến lửa tới tranh thức ăn. Kiến thợ chạy về báo, kiến lính ra chặn ngay trước cửa tổ.', 'Fire ants come to steal food. Workers run home to warn, and soldiers block the way.'], spot: ['ngòi đốt', 'stinger', [-.68, .2, 0]] },
  { id: 'f_centipede', vi: 'con rết', en: 'centipede', color: 0x8a3a1c, w: ['Dài, nhiều chân, có nọc', 'Long, many legs, venom'], f: ['Rết có rất nhiều chân và có nọc. Một con kiến không làm gì được, nhưng cả đàn thì đuổi được rết.', 'The centipede has many legs and venom. One ant cannot stop it, but the whole team can.'], spot: ['hai cái móc có nọc', 'venom claws', [0, 0, 0]] },
  { id: 'f_antlion', vi: 'sư tử kiến', en: 'antlion', color: 0x9a7f5e, w: ['Nấp dưới đáy hố cát', 'Hides under a sand pit'], f: ['Sư tử kiến đào hố cát rồi nấp ở đáy, chờ kiến trượt chân. Bạn bè phải kéo nhau lên.', 'The antlion digs a sand pit and hides at the bottom, waiting for an ant to slip. Friends pull her out.'], spot: ['hàm kẹp', 'pincers', [.62, .2, 0]] }
];
export const foeOf = Object.fromEntries(FOES.map(f => [f.id, f]));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const phys = o => new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o });

// ---------- Chân nhiều đốt ----------
class Limbs { // mỗi đoạn chân là một ống đơn vị kéo dài từ a tới b
  constructor(parent, n, hex, rad = 8) { this.o = new THREE.InstancedMesh(segGeo([[0, .7], [.08, 1], [.5, 1.08], [.9, .82], [1, .4]], rad, hex), phys({ roughness: .45, clearcoat: .3, clearcoatRoughness: .3 }), n); this.o.frustumCulled = false; this.o.castShadow = this.o.receiveShadow = true; parent.add(this.o); this.m = new THREE.Matrix4(); this.d = new V3(); this.u = new V3(); this.w = new V3(); this.r = new V3(); }
  begin() { this.o.count = 0; }
  seg(a, b, r) { const { d, u, w, r: q, o } = this; if (o.count >= o.instanceMatrix.count) return; d.subVectors(b, a); const L = d.length() || 1e-4; d.divideScalar(L); u.set(0, 0, 1); if (Math.abs(d.z) > .9) u.set(1, 0, 0); w.crossVectors(u, d).normalize(); q.crossVectors(d, w); this.m.set(w.x * r, d.x * L, q.x * r, a.x, w.y * r, d.y * L, q.y * r, a.y, w.z * r, d.z * L, q.z * r, a.z, 0, 0, 0, 1); o.setMatrixAt(o.count++, this.m); }
  end() { this.o.instanceMatrix.needsUpdate = true; }
}
const A = new V3(), B = new V3(), K = new V3(), P = new V3(), U = new V3(), X = new V3(), Y = new V3(), Z = new V3(), M4 = new THREE.Matrix4();
function knee(a, b, l1, l2, up) { P.subVectors(b, a); let d = P.length(); P.divideScalar(d || 1); d = Math.min(d, (l1 + l2) * .985); const e = (l1 * l1 - l2 * l2 + d * d) / (2 * d), k = Math.sqrt(Math.max(0, l1 * l1 - e * e)); U.copy(up).addScaledVector(P, -up.dot(P)).normalize(); return K.copy(a).addScaledVector(P, e).addScaledVector(U, k); }
function stand(g, pos, fwd, up, s) { Y.copy(up); X.copy(fwd).addScaledVector(Y, -fwd.dot(Y)).normalize(); Z.crossVectors(X, Y); M4.makeBasis(X, Y, Z); g.quaternion.setFromRotationMatrix(M4); g.position.copy(pos); g.scale.setScalar(s); }

// ---------- Nhện nhảy ----------
class Spider {
  constructor(scene, hi) {
    const g = this.g = new THREE.Group(), S = hi ? 40 : 18, BR = 0x5b4636, L = []; scene.add(g); const wht = new THREE.Color(0xe9dcc4), dk = new THREE.Color(0x1d1511);
    const cz = ell(.17, .30, 0, .27, .165, .215, BR, S); { const p = cz.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - .17, k = Math.max(0, x / .27); p.setY(i, p.getY(i) + k * .05); p.setZ(i, p.getZ(i) * (1 + k * .08)); } cz.computeVertexNormals(); } paint(cz, BR, (c, x, y, z) => { c.lerp(dk, .25 + .2 * Math.sin(x * 70) * Math.sin(z * 60)); if (Math.abs(Math.abs(z) - .17) < .035 && y > .24) c.lerp(wht, .75); if (x > .36 && y < .30) c.lerp(wht, .6); }); L.push(cz, ...fuzz(cz, hi ? 420 : 90, .05, hi ? .0016 : .004, x => x < .40, 0x8d745a));
    const ab = ell(-.32, .30, 0, .30, .205, .225, BR, S, .06); paint(ab, BR, (c, x, y, z) => { const t = (x + .62) / .6; c.lerp(dk, .3); if (Math.abs(z) < .045 + .02 * Math.sin(t * 25) && y > .3) c.lerp(wht, .7); if (Math.abs(((t * 4.2 + Math.abs(z) * 3) % 1) - .5) < .13 && y > .27) c.lerp(wht, .45); }); L.push(ab, ...fuzz(ab, hi ? 520 : 110, .055, hi ? .0016 : .004, null, 0x9a8063)); L.push(ell(-.03, .28, 0, .06, .05, .05, 0x2a1d16, 12));
    for (const s of [1, -1]) { const eye = (x, y, z, r) => { L.push(ell(x, y, z * s, r * .8, r, r, 0x050506, hi ? 26 : 12)); L.push(ell(x + r * .62, y + r * .35, z * s - r * .1, r * .2, r * .22, r * .22, 0xbfd4e6, 8)); }; eye(.415, .345, .070, .070); eye(.385, .365, .165, .042); eye(.27, .435, .165, .020); eye(.16, .435, .175, .036); L.push(ell(.40, .20, s * .06, .045, .085, .045, 0x3c2a1e, 14), cone([.42, .13, s * .05], [.43, .06, s * .025], .014, 0x0c0705, 8)); }
    this.body = new THREE.Mesh(merge(L), phys({ roughness: .55, clearcoat: .25, clearcoatRoughness: .25 })); this.body.castShadow = this.body.receiveShadow = true; g.add(this.body); this.legs = new Limbs(g, 8 * 3 + 6, 0x5b4636, hi ? 14 : 7);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 5).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 })); t.visible = false; scene.add(t); this.thread = t;
  }
  pose(o) { // o: pos, fwd, up, phase, gait, t, air (đang bay), rear (giơ chân trước), hang
    stand(this.g, o.pos, o.fwd, o.up, o.scale); const l = this.legs; l.begin(); const H = [[.30, .24, .15], [.21, .22, .18], [.10, .22, .18], [.01, .22, .15]], F = [[.70, 0, .40], [.36, 0, .66], [-.08, 0, .68], [-.46, 0, .50]], bob = Math.sin(o.t * 2.2) * .01 + (o.rear || 0) * .05; this.body.position.y = bob; this.body.rotation.z = (o.rear || 0) * .22;
    for (let i = 0; i < 8; i++) { const j = i % 4, s = i < 4 ? 1 : -1, h = H[j], f = F[j]; let q = (o.phase + ((j + (s > 0 ? 0 : 1)) % 2) * .5) % 1; if (q < 0) q += 1; let dx, dy = 0; if (q < .6) dx = .13 - .26 * q / .6; else { const k = (q - .6) / .4; dx = -.13 + .26 * k; dy = Math.sin(k * Math.PI) * .12; } dx *= o.gait; dy *= o.gait;
      if (o.air) { dx = j < 2 ? .1 : -.25; dy = j < 2 ? .28 : .05; } if (o.hang) { dx = -f[0] * .55; dy = .18 + .06 * Math.sin(o.t * 3 + i); } if (j === 0) dy += (o.rear || 0) * (.42 + .05 * Math.sin(o.t * 9 + s));
      A.set(h[0], h[1] + bob, s * h[2]); B.set(f[0] + dx, f[1] + dy + .07, s * f[2] * (o.hang ? .6 : 1) * .86); knee(A, B, .34, .32, UP); l.seg(A, K, .040); l.seg(K, B, .029); A.set(f[0] * 1.10 + dx, f[1] + dy + .005, s * f[2] * (o.hang ? .6 : 1)); l.seg(B, A, .019); }
    for (const s of [1, -1]) { A.set(.40, .22, s * .10); B.set(.53, .24 + .03 * Math.sin(o.t * 6 + s), s * .12); l.seg(A, B, .026); A.set(.57, .13 + .04 * Math.sin(o.t * 6 + s), s * .09); l.seg(B, A, .030); } l.end();
    const T = this.thread; T.visible = !!o.hang && !!o.top; if (T.visible) { T.position.copy(o.pos); T.position.y += .5; T.scale.set(1, Math.max(.1, o.top - T.position.y), 1); }
  }
  show(v) { this.g.visible = v; if (!v) this.thread.visible = false; }
}
// ---------- Rết ----------
export const RET = { n: 21, gap: .345 };
class Centipede {
  constructor(scene, hi) {
    const g = this.g = new THREE.Group(); scene.add(g); const S = hi ? 26 : 12, plate = ell(0, .20, 0, 1, 1, 1, 0x7a2f16, S); { const p = plate.attributes.position, b = v => Math.sign(v) * Math.abs(v) ** .62; for (let i = 0; i < p.count; i++) p.setXYZ(i, b(p.getX(i)) * .205, .20 + (p.getY(i) - .20) * .085 * (1 + .12 * b(-p.getX(i))), p.getZ(i) * .235); plate.computeVertexNormals(); } paint(plate, 0x7a2f16, (c, x, y, z) => { if (y < .19) c.set(0xc98a4a); else { c.lerp(new THREE.Color(0x3a120a), .35 + .3 * Math.max(0, -x / .2)); if (Math.abs(Math.abs(z) - .10) < .012) c.multiplyScalar(.55); if (Math.abs(z) > .19) c.lerp(new THREE.Color(0xc8662a), .5); } });
    this.seg = new THREE.InstancedMesh(plate, phys({ roughness: .3, clearcoat: .8, clearcoatRoughness: .12 }), RET.n); this.seg.frustumCulled = false; this.seg.castShadow = this.seg.receiveShadow = true; g.add(this.seg);
    const L = [ell(.08, .20, 0, .24, .085, .20, 0x8a2a12, S)]; for (const s of [1, -1]) { for (const [x, z] of [[.24, .11], [.20, .14]]) L.push(ell(x, .235, s * z, .022, .018, .022, 0x060504, 10)); L.push(tube([[-.02, .13, s * .15], [.16, .11, s * .25], [.32, .10, s * .20], [.40, .09, s * .06]], .055, .008, 0xb5521e, hi ? 20 : 10, hi ? 12 : 7), cone([.35, .095, s * .14], [.42, .085, s * .045], .022, 0x140806, 8)); }
    this.head = new THREE.Mesh(merge(L), this.seg.material); this.head.castShadow = true; g.add(this.head); this.legs = new Limbs(g, RET.n * 6 + 24, 0xd99a3c, hi ? 10 : 6); this.q = new THREE.Quaternion();
  }
  /** pts: vị trí từng đốt, [0] là đầu; mỗi phần tử {p, f, u} */
  pose(pts, t, scale, gait) {
    const l = this.legs, k = scale, w = this.seg, R = new V3(); l.begin(); w.count = 0;
    pts.forEach((s, i) => { Y.copy(s.u); X.copy(s.f).addScaledVector(Y, -s.f.dot(Y)).normalize(); Z.crossVectors(X, Y); R.copy(Z); const F = X.clone(), Up = Y.clone(), tp = i > pts.length - 4 ? 1 - (i - pts.length + 4) * .10 : i < 2 ? .92 : 1, last = i === pts.length - 1; const at = (x, y, z, o) => o.copy(s.p).addScaledVector(F, x * k).addScaledVector(Up, y * k).addScaledVector(R, z * k);
      if (i === 0) { this.head.scale.setScalar(k); M4.makeBasis(X, Y, Z); this.head.quaternion.setFromRotationMatrix(M4); this.head.position.copy(s.p); for (const z of [1, -1]) { let a = at(.26, .21, z * .09, new V3()); for (let j = 1; j <= 6; j++) { const b = at(.26 + j * .13, .21 + .05 * Math.sin(t * 5 + j * .8 + z), z * (.09 + j * .085 + .05 * Math.sin(t * 3.3 + z + j * .5)), new V3()); l.seg(a, b, (.024 - j * .0025) * k); a = b; } } }
      M4.makeBasis(X.clone().multiplyScalar(k * tp), Y.clone().multiplyScalar(k * tp), Z.clone().multiplyScalar(k * tp)).setPosition(s.p); w.setMatrixAt(w.count++, M4); if (i === 0) return;
      for (const z of [1, -1]) { const ph = t * 9 * gait - i * .75 + (z > 0 ? 0 : Math.PI), dx = Math.cos(ph) * .13 * Math.min(1, gait), dy = Math.max(0, Math.sin(ph)) * .09 * Math.min(1, gait); at(0, .17, z * .19 * tp, A);
        if (last) { at(-.42, .22, z * .26, B); l.seg(A, B, .034 * k); at(-.86, .10, z * .36, K); l.seg(B, K, .026 * k); at(-1.10, .03, z * .40, A); l.seg(K, A, .014 * k); } else { at(dx * .5 - .04, .25 + dy, z * .38, B); l.seg(A, B, .030 * k); at(dx - .10, .005 + dy, z * .58, K); l.seg(B, K, .021 * k); } } });
    w.instanceMatrix.needsUpdate = true; l.end();
  }
  show(v) { this.g.visible = v; }
}
// ---------- Sư tử kiến ----------
class Antlion {
  constructor(scene, hi) {
    const g = this.g = new THREE.Group(), S = hi ? 36 : 16, L = [], BR = 0x9a7f5e, dk = new THREE.Color(0x4a3828); scene.add(g);
    const ab = ell(-.30, .24, 0, .42, .22, .32, BR, S); { const p = ab.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 + .045 * Math.sin((x + .7) * 46); p.setY(i, .24 + (p.getY(i) - .24) * k); p.setZ(i, p.getZ(i) * k); } ab.computeVertexNormals(); } paint(ab, BR, (c, x, y, z) => { c.lerp(dk, .18 + .3 * Math.max(0, Math.sin((x + .7) * 46 + 3)) + (Math.abs(Math.abs(z) - .12) < .03 ? .25 : 0)); }); L.push(ab, ...fuzz(ab, hi ? 260 : 50, .075, hi ? .002 : .005, null, 0x3a2c20));
    L.push(ell(.13, .21, 0, .10, .085, .11, BR, S)); const hd = ell(.32, .20, 0, .15, .075, .13, 0x7a5f42, S); L.push(paint(hd, 0x7a5f42, (c, x, y, z) => { if (Math.abs(Math.abs(z) - .06) < .02) c.lerp(dk, .7); }));
    for (const s of [1, -1]) { L.push(ell(.40, .235, s * .10, .022, .022, .022, 0x080604, 10), tube([[.44, .20, s * .07], [.58, .20, s * .20], [.76, .20, s * .20], [.90, .20, s * .05]], .030, .006, 0x6a3f1e, hi ? 26 : 12, hi ? 12 : 7)); for (const [x, z] of [[.60, .195], [.70, .20], [.79, .16]]) L.push(cone([x, .20, s * z], [x + .015, .20, s * (z - .09)], .012, 0x2a160a, 7)); for (const x of [.16, .06, -.05]) { L.push(tube([[x, .17, s * .10], [x + .04, .20, s * .32], [x + .02, .02, s * .42]], .022, .010, 0x8a6e4e, 10, 7)); } }
    this.body = new THREE.Mesh(merge(L), phys({ roughness: .75, clearcoat: .1 })); this.body.castShadow = this.body.receiveShadow = true; g.add(this.body);
  }
  pose(o) { stand(this.g, o.pos, o.fwd, o.up, o.scale); this.body.rotation.z = o.tip || 0; }
  show(v) { this.g.visible = v; }
}
// ---------- Kiến lửa ----------
class Raiders { constructor(scene, hi, n = 7) { this.crew = new AntCrew(scene, n, { seg: hi ? 44 : 12, made: makeSpecies('s_fire', hi ? 44 : 12) }); } show(v) { for (const k in this.crew.m) this.crew.m[k].visible = v; } }

export const makeFoe = (id, scene, hi) => new { f_spider: Spider, f_raid: Raiders, f_centipede: Centipede, f_antlion: Antlion }[id](scene, hi);
/** Tạo dáng đứng yên, dùng cho màn Soi và ảnh nhỏ trong khay. */
export function showcase(id, m, t, k = 1, walk = 0) {
  if (id === 'f_spider') m.pose({ pos: new V3(0, 0, 0), fwd: new V3(1, 0, 0), up: UP, phase: t * .8 * walk, gait: walk, t, scale: k, rear: walk ? 0 : Math.max(0, Math.sin(t * .7) - .55) });
  if (id === 'f_antlion') m.pose({ pos: new V3(-.1 * k, 0, 0), fwd: new V3(1, 0, 0), up: UP, scale: k });
  if (id === 'f_centipede') { // uốn hình chữ S, các đốt cách đều nhau dọc thân
    const s = .40 * k, g = RET.gap * s, L = [], h = i => 1.15 * Math.sin(i * .42 + (walk ? t * 3 : Math.sin(t * .5) * .25)); let x = 0, z = 0, mx = 0, mz = 0; for (let i = 0; i < RET.n; i++) { const a = h(i); L.push([x, z, a]); mx += x / RET.n; mz += z / RET.n; x -= Math.cos(a) * g; z -= Math.sin(a) * g; }
    const pts = L.map(([x, z, a]) => ({ p: new V3(x - mx, 0, z - mz), f: new V3(Math.cos(a), 0, Math.sin(a)), u: UP })); m.pose(pts, t, s, .25 + walk); m.tip = pts[0].p; }
  if (id === 'f_raid') { const c = m.crew; c.begin(); const a = m.solo ||= newAnt(1, 'worker', 1); a.scale = 1.55 * k; a.t = t; a.gait = walk; a.phase = t * walk; a.feel = .22; a.pos.set(0, 0, 0); c.add(a); c.end(); }
}

// ---------- Cách săn mồi ----------
const EDGE = 21.2, near = x => x < 0 ? -EDGE : EDGE;
export class Foes {
  constructor(colony, scene) { this.c = colony; this.scene = scene; this.list = []; this.pool = {}; }
  model(id) { return this.pool[id] ||= makeFoe(id, this.scene, false); }
  has(id) { return this.list.find(f => f.id === id); }
  add(id, x, z) {
    const old = this.has(id); if (old) return null; const c = this.c; x = Math.max(-17, Math.min(17, x)); z = Math.max(-5.5, Math.min(5, z)); const f = { id, d: foeOf[id], x, z, y: 0, th: rnd(6.28), t: 0, phase: 0, gait: 0, r: 1, hp: 1, max: 1, state: 'in', alarm: 0, saved: 0, m: this.model(id), up: new V3(0, 1, 0), fwd: new V3(1, 0, 0), pos: new V3(), scale: 1, wait: 0, sent: 0, won: false, age: 0, told: {} }; // age: đã ở đây bao lâu, không tính lúc đang đọc lời kể
    if (id === 'f_spider') { Object.assign(f, { scale: 2.35, r: .95, hp: 15, max: 15, y: 11, state: 'drop' }); }
    if (id === 'f_raid') { const s = near(x), n = 6; Object.assign(f, { hp: n, max: n, goal: [x, z], side: s }); f.team = Array.from({ length: n }, (_, i) => Object.assign(newAnt(90 + i, 'worker', rnd(1.2, 1.5)), { foe: f, x: s, z: Math.max(-6, Math.min(6, z + (i - 2.5) * .9)), y: 5 + i * 1.1, th: s < 0 ? 0 : Math.PI, hp: 5.5, r: .35, st: 'down', wait: rnd(1), lane: (i - 2.5) * .55 })); }
    if (id === 'f_centipede') { const s = near(x); Object.assign(f, { scale: 1.12, r: .45, hp: 30, max: 30, side: s, x: s, y: 9, state: 'down', goal: [x, z], trail: [] }); for (let i = 0; i < 140; i++) f.trail.push({ p: new V3(s, 9 + i * .1, z), u: new V3(-Math.sign(s), 0, 0) }); }
    if (id === 'f_antlion') { [x, z] = this.clear(x, z, 3); Object.assign(f, { x, z, scale: 1.75, state: 'dig', pit: { x, z, r: 0, d: 0 }, still: true }); PITS.push(f.pit); }
    f.m.show(true); this.list.push(f); c.on('foe', f); return f;
  }
  clear(x, z, r) { const c = this.c; for (let i = 0; i < 240; i++) { const a = i * 2.4, d = .5 * Math.sqrt(i), X = Math.max(-16, Math.min(16, x + Math.cos(a) * d)), Z = Math.max(-4.6, Math.min(4.2, z + Math.sin(a) * d)); if (Math.hypot(X - DOOR.x, Z - DOOR.z) < 5) continue; if (c.world.obst.some(o => Math.hypot(o.x - X, o.z - Z) < o.r + r) || c.foods.some(g => Math.hypot(g.x - X, g.z - Z) < g.r + r)) continue; return [X, Z]; } return [x, z]; }
  drop(f) { if (f.gone) return; f.gone = true; for (const e of f.team || []) e.gone = true; f.m.show(false); if (f.pit) { PITS.splice(PITS.indexOf(f.pit), 1); this.c.world.dent(f.x, f.z); } this.list.splice(this.list.indexOf(f), 1); for (const a of this.c.ants) { if (a.held === f) this.free(a); if (a.foe === f || a.foe?.foe === f) a.foe = null; } }
  clearAll() { for (const f of [...this.list]) this.drop(f); }
  /** Bé chạm vào: con vật giật mình, chạm nhiều lần thì bỏ đi. */
  shoo(f) { f.poked = (f.poked || 0) + 1; if (f.poked >= 3) { if (f.won) return; f.alarm ||= .01; this.beat(f, true); this.c.on('shoo', f); } else f.startle = .5; }
  free(a) { a.held = null; a.state = 'dazed'; a.wait = 1.4; a.air = 0; a.flip = 0; }
  /** Những chỗ kiến có thể xông vào cắn. */
  target(f, a) { if (!f || f.gone || f.state === 'out' || f.won) return null; if (f.team) { let b = null, bd = 1e9; for (const e of f.team) if (!e.gone && e.st !== 'flee' && e.st !== 'down') { const d = Math.hypot(e.x - a.x, e.z - a.z) + (e.by || 0) * 4; if (d < bd) { bd = d; b = e; } } return b; } return ['drop', 'in', 'down'].includes(f.state) ? null : f; }
  seat(t, a) { // chỗ đứng của con kiến a khi cắn kẻ địch t
    const sz = a.scale * (a.caste === 'soldier' ? 1.5 : 1);
    if (t.trail) { const i = 2 + a.id * 7 % 17, s = this.at(t, i * RET.gap * t.scale), q = a.id % 2 ? 1 : -1, r = .50 * t.scale + .42 * sz; return [s.p.x - s.f.z * q * r, s.p.z + s.f.x * q * r, s.p.x, s.p.z]; }
    if (t.foe) { const g = Math.atan2(a.z - t.z, a.x - t.x), r = .48 * sz + .42 * t.scale; return [t.x + Math.cos(g) * r, t.z + Math.sin(g) * r, t.x, t.z]; }
    const g = a.id * 2.399 + t.th * .0, r = t.scale * .50 + .45 * sz; return [t.x + Math.cos(g) * r, t.z + Math.sin(g) * r, t.x, t.z];
  }
  hit(t, k) { const f = t.foe || t; t.hp = Math.max(this.c.hold === f ? Math.min(.5, t.hp) : -9, t.hp - k); t.hurt = .4; f.fought = true; if (f.startle === undefined) f.startle = 0; }
  fling(f, x, z, pow = 1) { const L = this.c.ants.filter(a => a.state === 'fight' && (a.foe === f || a.foe?.foe === f)); if (!L.length) return; const a = L[Math.floor(rnd(L.length))], g = Math.atan2(a.z - z, a.x - x); a.state = 'flung'; a.vx = Math.cos(g) * 4.2 * pow; a.vz = Math.sin(g) * 4.2 * pow; a.vy = 5.5 * pow; a.air = .05; a.again = a.foe; this.c.on('fling', f); }
  beat(f, quiet) { if (f.won) return; f.won = true; if (f.team) for (const e of f.team) { if (e.st !== 'down') e.st = 'flee'; } else f.state = f.pit ? 'close' : 'flee'; if (f.prey) { this.free(f.prey); f.prey = null; f.saved++; if (!quiet) this.c.on('saved', f); } if (!quiet) this.c.won(f); }
  at(f, s) { // điểm cách đầu rết một đoạn s, đo dọc theo đường nó vừa bò
    const T = f.trail, k = Math.min(T.length - 2, s / .1), i = Math.floor(k), u = k - i, a = T[i], b = T[i + 1]; return { p: a.p.clone().lerp(b.p, u), f: a.p.clone().sub(b.p).normalize(), u: a.u };
  }
  steer(o, want, sp, dt, rate = 4, r = .8) { // đi tới hướng want, vòng qua đá và món ăn
    let ax = Math.cos(want), az = Math.sin(want); const push = (x, z, R) => { const dx = o.x - x, dz = o.z - z, L = Math.hypot(dx, dz) || .01; if (L < R) { const s = (R - L) / R * 3, sd = Math.sign(dx * -Math.sin(want) + dz * Math.cos(want)) || 1; ax += dx / L * s - Math.sin(want) * sd * s; az += dz / L * s + Math.cos(want) * sd * s; } };
    if (!(o.rush > 5)) for (const q of this.c.world.obst) push(q.x, q.z, q.r + r + .5); if (!(o.rush > 5)) for (const g of this.c.foods) if (g.state !== 'held') push(g.x, g.z, edge(g, Math.atan2(o.z - g.z, o.x - g.x)) + r + .3); push(DOOR.x, DOOR.z, 2.6 + r); if (o.z > 7 - r) az -= (o.z - 7 + r) * 3; if (o.z < -6.6 + r) az -= (o.z + 6.6 - r) * 3;
    const d = wrap(Math.atan2(az, ax) - o.th); o.th += Math.max(-rate * dt, Math.min(rate * dt, d)); const v = sp * Math.max(.3, 1 - Math.abs(d) * .35); o.x += Math.cos(o.th) * v * dt; o.z += Math.sin(o.th) * v * dt; return v;
  }
  step(dt) { for (const f of [...this.list]) { f.t += dt; if (this.c.hold !== f) f.age += dt; f.startle = Math.max(0, (f.startle || 0) - dt); f.hurt = Math.max(0, (f.hurt || 0) - dt); f.n = this.c.ants.filter(a => a.state === 'fight' && (a.foe === f || a.foe?.foe === f)).length; this[f.id](f, dt); } }
  prey(f, R) { let b = null, bd = R; for (const a of this.c.ants) if (a.layer === 'top' && a.caste === 'worker' && !a.held && ['wander', 'home', 'follow', 'approach', 'inspect', 'drink', 'bite'].includes(a.state) && Math.hypot(a.x - DOOR.x, a.z - DOOR.z) > 3.2) { const d = Math.hypot(a.x - f.x, a.z - f.z); if (d < bd) { bd = d; b = a; } } return b; }

  f_spider(f, dt) {
    const hold = this.c.hold === f; let sp = 0, want = f.th; f.air = 0; f.rear = Math.max(0, (f.rear || 0) - dt * 2);
    if (f.state === 'drop') { f.y = Math.max(0, f.y - dt * (f.y > 2 ? 4.6 : 2.2)); f.hang = f.y > .25; if (f.y <= 0) { f.state = 'prowl'; f.wait = 1.2; this.c.on('land', f); } }
    else if (f.state === 'prowl') { // đi từng đoạn ngắn rồi dừng lại nhìn
      f.wait -= dt; if (f.wait < 0) { f.go = !f.go; f.wait = f.go ? rnd(.5, 1.1) : rnd(.6, 1.4); f.want = f.th + rnd(-1, 1); } const p = this.prey(f, 11); if (p) f.want = Math.atan2(p.z - f.z, p.x - f.x);
      want = f.want ?? f.th; sp = f.go ? 2.6 : 0; if (!f.go) { f.th += wrap(want - f.th) * Math.min(1, dt * 5); }
      if (p && f.t > 5 && !hold && Math.hypot(p.x - f.x, p.z - f.z) < 3.8 && Math.abs(wrap(want - f.th)) < .35 && !f.fought) { f.state = 'pounce'; f.p = 0; f.aim = p; f.from = [f.x, f.z]; } if (f.age > 55 && !f.fought) { f.state = 'flee'; f.won = true; this.c.on('left', f); } if (f.n) f.state = 'fight';
    } else if (f.state === 'pounce') { const a = f.aim; f.p += dt / .42; const k = Math.min(1, f.p), g = Math.atan2(a.z - f.from[1], a.x - f.from[0]), L = Math.max(0, Math.hypot(a.x - f.from[0], a.z - f.from[1]) - .5 * f.scale); f.x = f.from[0] + Math.cos(g) * L * k; f.z = f.from[1] + Math.sin(g) * L * k; f.y = Math.sin(k * Math.PI) * 1.5; f.th = g; f.air = 1;
      if (k >= 1) { f.y = 0; f.air = 0; if (a.layer === 'top' && !a.held && Math.hypot(a.x - f.x, a.z - f.z) < 2) { this.c.seize(a, f); f.prey = a; f.state = 'drag'; this.c.on('caught', f); } else { f.state = 'prowl'; f.wait = 1; f.go = false; } } }
    else if (f.state === 'drag') { want = Math.atan2(f.z > 0 ? 1 : -1, near(f.x) - f.x); sp = hold && Math.abs(f.x) > 18 ? 0 : f.n || hold ? .3 : .85; if (f.n && !hold && f.hp < f.max * .72) { this.free(f.prey); f.prey = null; f.saved++; f.state = 'fight'; this.c.on('saved', f); } else if (!hold && Math.abs(f.x) > 19.4) { this.free(f.prey); f.prey = null; f.state = 'flee'; f.won = true; this.c.on('slipped', f); } }
    else if (f.state === 'fight') { const L = this.c.ants.filter(a => a.state === 'fight' && a.foe === f); f.rear = .8; if (L.length) want = Math.atan2(L[0].z - f.z, L[0].x - f.x); f.th += wrap(want - f.th) * Math.min(1, dt * 3); f.wait -= dt; if (f.wait < 0) { f.wait = rnd(1.3, 2.4); this.fling(f, f.x, f.z); } if (!f.n && (f.calm = (f.calm || 0) + dt) > 4) { f.calm = 0; f.state = 'prowl'; f.wait = .5; } }
    if (f.hp <= 0 && !f.won) this.beat(f); if (f.state === 'flee') { f.rush = (f.rush || 0) + dt; want = Math.atan2(0, near(f.x) - f.x); sp = 5.6; if (Math.abs(f.x) > 20.6) { f.state = 'out'; f.side = near(f.x); } }
    if (f.state === 'out') { f.y += dt * 5; f.up.set(-Math.sign(f.side), 0, 0); f.fwd.set(0, 1, 0); f.pos.set(f.side, f.y + .4, f.z); f.phase += dt * 2.4; f.gait = 1; if (f.y > 9) return this.drop(f); }
    else { if (sp) this.steer(f, want, sp, dt, 5, 1); f.phase += sp * dt / (.52 * f.scale); f.gait += ((sp ? 1 : 0) - f.gait) * Math.min(1, dt * 10); f.fwd.set(Math.cos(f.th), 0, Math.sin(f.th)); f.up.set(0, 1, 0); f.pos.set(f.x, ground(f.x, f.z) + f.y + (f.startle ? Math.abs(Math.sin(f.startle * 12)) * .35 : 0), f.z); }
    if (f.prey) { const a = f.prey; a.x = f.x + Math.cos(f.th) * .62 * f.scale; a.z = f.z + Math.sin(f.th) * .62 * f.scale; a.th = f.th + 1.45; a.air = .22; a.lift = Math.sin(a.t * 22) * .03; }
    f.top = 14;
  }
  f_raid(f, dt) {
    const T = f.team.filter(e => !e.gone), out = f.team.filter(e => e.gone || e.st === 'flee').length; if (!T.length) return this.drop(f); if (!f.won && out >= 4) this.beat(f); if (f.age > 75 && !f.won) { f.won = true; for (const e of T) e.st = 'flee'; this.c.on('left', f); }
    const food = this.c.foods.filter(g => g.d.love > 0 && !g.scrap && g.state === 'rest').sort((a, b) => Math.hypot(a.x - f.goal[0], a.z - f.goal[1]) - Math.hypot(b.x - f.goal[0], b.z - f.goal[1]))[0]; f.x = T.reduce((s, e) => s + e.x, 0) / T.length; f.z = T.reduce((s, e) => s + e.z, 0) / T.length;
    for (const e of T) { e.t += dt; e.hurt = Math.max(0, (e.hurt || 0) - dt); e.by = this.c.ants.filter(a => a.foe === e && a.state === 'fight').length; let sp = 0, want = e.th; e.feel = .3; e.lift = 0;
      if (e.st === 'down' || e.st === 'up') { e.y += (e.st === 'up' ? 4 : -4.2) * dt; e.up.set(-Math.sign(f.side), 0, 0); e.fwd.set(0, e.st === 'up' ? 1 : -1, 0); e.pos.set(f.side, Math.max(.3, e.y), e.z); e.phase += dt * 3.4; e.gait = 1; if (e.st === 'up' && e.y > 9) e.gone = true; if (e.st === 'down' && e.y <= .3) { e.st = 'go'; f.state = 'hunt'; e.x = f.side - Math.sign(f.side) * .6; } continue; }
      if (e.st === 'flee') { e.rush = (e.rush || 0) + dt; want = Math.atan2(0, f.side - e.x); sp = 4.6; if (Math.abs(e.x) > 20.6) { e.st = 'up'; e.y = .3; } }
      else if (e.by) { const a = this.c.ants.find(a => a.foe === e && a.state === 'fight'); want = Math.atan2(a.z - e.z, a.x - e.x); e.th += wrap(want - e.th) * Math.min(1, dt * 7); e.lift = Math.sin(e.t * 21) * .03; e.feel = .9; e.x += Math.cos(e.t * 6) * .25 * dt; e.z += Math.sin(e.t * 5) * .25 * dt; e.wait -= dt; if (e.wait < 0) { e.wait = rnd(2, 4); if (Math.random() < .5) this.fling(f, e.x, e.z, .6); } }
      else { let gx, gz, R; if (food) { gx = food.x; gz = food.z; R = food.r + .5; } else { gx = DOOR.x; gz = DOOR.z; R = 3.6; } const L = Math.hypot(gx - e.x, gz - e.z); want = Math.atan2(gz - e.z, gx - e.x) + Math.sin(e.t * 2 + e.id) * .4 + (L > 6 ? e.lane * .12 : 0); sp = L > R + .4 ? 2.5 : 0; if (!sp) { e.feel = 1; e.lift = food ? Math.sin(e.t * 15) * .012 : 0; e.th += wrap(Math.atan2(gz - e.z, gx - e.x) - e.th) * Math.min(1, dt * 4); if (food && (e.eat = (e.eat || 0) + dt) > 6) { e.eat = 0; food.smell *= .98; } } }
      if (sp) this.steer(e, want, sp, dt, 5, .35); if (e.hp <= 0 && e.st !== 'flee' && e.st !== 'up') { e.st = 'flee'; f.hp--; }
      for (const o of T) if (o !== e && o.st === 'go') { const dx = e.x - o.x, dz = e.z - o.z, L = Math.hypot(dx, dz) || .01; if (L < .95) { e.x += dx / L * (.95 - L) * .2; e.z += dz / L * (.95 - L) * .2; } }
      e.phase += sp * dt / (STRIDE * e.scale); e.gait += ((sp ? 1 : 0) - e.gait) * Math.min(1, dt * 9); e.pos.set(e.x, ground(e.x, e.z), e.z); e.fwd.set(Math.cos(e.th), 0, Math.sin(e.th)); e.up.set(0, 1, 0); }
  }
  f_centipede(f, dt) {
    let sp = 2.7 / (1 + f.n * .22), want = f.th; f.gait = sp; const lead = new V3(), up = new V3(0, 1, 0);
    if (f.state === 'down') { f.y -= 4.4 * dt; lead.set(f.side, Math.max(0, f.y), f.z ||= 0); up.set(-Math.sign(f.side), 0, 0); if (f.y <= .1) { f.state = 'hunt'; f.th = f.side < 0 ? 0 : Math.PI; f.x = f.side; } }
    else if (f.state === 'out') { f.y += 4.6 * dt; lead.set(f.side, f.y, f.z); up.set(-Math.sign(f.side), 0, 0); if (f.y > 19) return this.drop(f); }
    else { const g = f.goal, L = Math.hypot(g[0] - f.x, g[1] - f.z); if (L < 2.2 || (f.gt = (f.gt || 0) + dt) > 9) { f.gt = 0; const a = rnd(-3, 0); f.goal = Math.random() < .55 ? [DOOR.x + Math.cos(a) * 5.5, DOOR.z + Math.sin(a) * 5.5] : [rnd(-15, 15), rnd(-4, 4)]; }
      want = Math.atan2(g[1] - f.z, g[0] - f.x) + Math.sin(f.t * 2.2) * .55; if (f.state === 'flee') { f.rush = (f.rush || 0) + dt; want = Math.atan2(0, near(f.x) - f.x) + Math.sin(f.t * 5) * .3; sp = 5.4; if (Math.abs(f.x) > 20.7) { f.state = 'out'; f.side = near(f.x); f.y = .2; } } f.gait = sp;
      this.steer(f, want, sp, dt, 2.6, .8); lead.set(f.x, ground(f.x, f.z) + (f.startle ? .15 : 0), f.z);
      f.wait -= dt; if (f.n && f.wait < 0) { f.wait = rnd(1, 2); const s = this.at(f, rnd(1, 7)); this.fling(f, s.p.x, s.p.z, 1.05); }
      const p = !f.won && !f.n && this.prey(f, 1.5); if (p && f.wait < 0) { f.wait = 2.5; const g2 = Math.atan2(p.z - f.z, p.x - f.x); Object.assign(p, { state: 'flung', vx: Math.cos(g2) * 4, vz: Math.sin(g2) * 4, vy: 5, air: .05, load: null, target: null, again: null, scared: f }); this.c.on('fling', f); }
      if (f.age > 70 && !f.fought && !f.won) { f.state = 'flee'; f.won = true; this.c.on('left', f); } if (f.hp <= 0 && !f.won) this.beat(f); }
    const T = f.trail; let d = lead.distanceTo(T[0].p); while (d >= .1) { const p = T[0].p.clone().lerp(lead, .1 / d); T.unshift({ p, u: up }); d = lead.distanceTo(T[0].p); if (T.length > 150) T.pop(); } f.pos.copy(lead);
  }
  f_antlion(f, dt) {
    const p = f.pit, W = this.c.world, was = p.r; if (f.state === 'dig') { p.r = Math.min(2.25, p.r + dt * .62); p.d = p.r * .82; if (Math.random() < dt * 16) this.spray(f, 1.4); if (p.r >= 2.25) { f.state = 'wait'; f.wait = 0; } }
    else if (f.state === 'close') { p.r = Math.max(0, p.r - dt * 1.1); p.d = p.r * .82; if (p.r <= 0) return this.drop(f); }
    else { const hold = this.c.hold === f, V = this.c.ants.filter(a => a.held === f); if (!hold && !V.length && (f.alarm < 1 || f.t > 40)) for (const a of this.c.ants) if (a.layer === 'top' && !a.held && !['flung', 'pull', 'dazed', 'grip'].includes(a.state) && !a.load && Math.hypot(a.x - f.x, a.z - f.z) < p.r * .88) { if (a.warned === f) continue; this.c.seize(a, f); a.pr = Math.hypot(a.x - f.x, a.z - f.z); a.pa = Math.atan2(a.z - f.z, a.x - f.x); a.pt = 0; this.c.on('slip', f); break; }
      for (const a of V) { if (!hold) a.pt += dt; const help = this.c.ants.filter(b => b.state === 'pull' && b.foe === f && b.there).length, up = hold ? 0 : help ? 1.0 : a.pt > 16 ? .9 : 0; a.pr += (up ? up : -.55 + .75 * Math.sin(a.t * 2.1)) * dt; a.pr = Math.max(.62, hold ? Math.min(p.r * .8, a.pr) : a.pr); a.pa += Math.sin(a.t * 1.3) * .12 * dt; a.x = f.x + Math.cos(a.pa) * a.pr; a.z = f.z + Math.sin(a.pa) * a.pr; a.th = a.pa + Math.sin(a.t * 7) * .15; a.phase += dt * 2.2; a.gait = 1; a.feel = .7; f.wait -= dt; f.th += wrap(a.pa - f.th) * Math.min(1, dt * 4); if (f.wait < 0) { f.wait = rnd(.8, 1.5); f.flick = .35; this.spray(f, 2.6, a.pa); } if (a.pr > p.r + .35) { this.free(a); a.warned = f; f.saved++; f.done = (f.done || 0) + 1; this.c.on(help ? 'saved' : 'slipped', f); } }
      if (((f.done && f.age > 30) || f.age > 80) && !V.length && !f.won) { f.won = true; f.state = 'close'; this.c.on('left', f); } }
    if (p.r !== was) W.dent(f.x, f.z); f.flick = Math.max(0, (f.flick || 0) - dt); f.r = p.r; const y = ground(f.x, f.z); f.pos.set(f.x - Math.cos(f.th) * .30 * f.scale, y - .16 + (f.flick ? .16 * Math.sin(f.flick * 9) : 0) - (f.state === 'dig' ? .1 : 0), f.z - Math.sin(f.th) * .30 * f.scale); f.fwd.set(Math.cos(f.th), 0, Math.sin(f.th)); f.tip = .42 + f.flick * .8;
  }
  spray(f, v, a0) { for (let i = 0; i < 7; i++) { const a = a0 === undefined ? rnd(6.28) : a0 + rnd(-.45, .45), k = rnd(.5, 1) * v; this.c.bits.push({ x: f.x, z: f.z, y: .1, vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: rnd(3, 5.5), r: rnd(.03, .07), a, c: 0xb98d5c, t: rnd(3, 6) }); } if (this.c.bits.length > 220) this.c.bits.splice(0, this.c.bits.length - 220); }
  draw() { for (const f of this.list) { if (f.team) { const c = f.m.crew; c.begin(); for (const e of f.team) if (!e.gone) c.add(e); c.end(); } else if (f.trail) { const L = []; for (let i = 0; i < RET.n; i++) L.push(this.at(f, i * RET.gap * f.scale)); f.m.pose(L, f.t, f.scale, f.gait / 2.2); } else f.m.pose(f); } }
  /** Con vật ở gần điểm (x, y) trên màn hình nhất. */
  pick(proj, x, y) { let b = null, bd = 34; for (const f of this.list) { const P = f.team ? f.team.filter(e => !e.gone).map(e => e.pos) : f.trail ? [0, 2, 4, 6].map(s => this.at(f, s).p) : [f.pos]; for (const p of P) { const [u, v, k] = proj(p, f.trail ? .5 : f.team ? .5 : f.scale * .5), d = Math.hypot(u - x, v - y) - k; if (d < bd) { bd = d; b = f; } } } return bd < 14 ? b : null; }
}
