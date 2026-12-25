// Sân khấu nhỏ cho học chữ và hát: vài chú kiến phóng to đứng trên bãi rêu, bảng chữ là thẻ HTML bám theo từng chú.
import * as THREE from '../lib/three.module.min.js';
import { AntCrew, crewParts, newAnt, STRIDE, CASTE, merge, paint, ell } from './ant.js';
import { gardenBackdrop } from './world.js';
import { tex, tri } from './tex.js';

export class Stage {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.background = gardenBackdrop(); s.environmentIntensity = .7;
    s.add(new THREE.HemisphereLight(0xeaf6ff, 0x8a6a40, 1)); const d = this.sun = new THREE.DirectionalLight(0xfff0d2, 2.6); d.position.set(-5, 11, 8); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -11, right: 11, top: 8, bottom: -6 }); d.shadow.bias = -.0008; d.shadow.normalBias = .03; s.add(d);
    this.crew = null; this.ants = []; this.cam = new THREE.PerspectiveCamera(32, 1, .1, 200); this.dance = 0; this.t = 0;
  }
  /** Dựng cảnh, chia thành từng bước nhỏ để làm dần lúc máy rảnh. fine: bản nhiều chi tiết cho màn hình lớn. */
  *build(env, fine) {
    const s = this.scene; s.environment = env;
    const gm = fine ? new THREE.PlaneGeometry(60, 40, 160, 80) : new THREE.PlaneGeometry(60, 40, 110, 56); gm.rotateX(-Math.PI / 2); gm.translate(0, 0, 7); const p = gm.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, z < -2.5 ? Math.sin(x * .5) * .3 + (-2.5 - z) * .06 : Math.sin(x * 3 + z * 4) * .015); } gm.computeVertexNormals(); yield;
    const soil = new THREE.Color(0xb98a55), gr = new THREE.Mesh(paint(gm, 0x7fa34a, (c, x, y, z) => { const n = Math.sin(x * 2.3 + Math.sin(z * 1.9) * 2) * Math.sin(z * 2.7 + x) * .5 + .5; c.lerp(soil, z > -2.2 ? .82 - n * .2 : n * .25); c.multiplyScalar(.88 + .2 * Math.abs(Math.sin(x * 13.7 + z * 17.1))); }), tri(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97 }), tex('top'), .16, .1, true)); gr.receiveShadow = true; s.add(gr); yield;
    const L = []; let q = 9; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 190; i++) { const x = (R() - .5) * 30, z = -2.8 - R() * 4, h = 1 + R() * 2.6, l = (R() - .5) * 1.6, b = new THREE.PlaneGeometry(1, 1, 2, 6), v = b.attributes.position; for (let k = 0; k < v.count; k++) { const t = v.getY(k) + .5; v.setXYZ(k, x + v.getX(k) * .26 * (1 - t * t) + l * t * t, t * h, z + Math.abs(v.getX(k)) * .1); } b.computeVertexNormals(); L.push(paint(b, [0x5f9e3c, 0x7db84a, 0x4b8a37][i % 3], (c, X, Y) => c.multiplyScalar(.55 + .5 * Y / h))); }
    const gm2 = new THREE.Mesh(merge(L), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .7 })); gm2.castShadow = gm2.receiveShadow = true; s.add(gm2); yield;
    const st = []; for (let i = 0; i < 320; i++) { const r = .02 + R() ** 3 * .16, x = (R() - .5) * 20; st.push(ell(x, r * .3, -2 + R() * 7, r * 1.3, r * .8, r, [0xc9bba6, 0xa39482, 0xe0d2bb, 0x6f5a48][i % 4], fine || r > .06 ? 7 : 5)); } const sm = new THREE.Mesh(merge(st), new THREE.MeshStandardMaterial({ vertexColors: true })); sm.castShadow = sm.receiveShadow = true; s.add(sm); yield;
    const seg = fine ? 22 : 16; yield* crewParts(seg); this.crew = new AntCrew(s, 8, { seg });
  }
  /** Đưa n chú kiến ra sân: [{x, from, caste, dir}] */
  cast(list) { this.ants = list.map((o, i) => Object.assign(newAnt(i + 1, o.caste || 'worker', o.scale || 1.9), { x: o.from ?? o.x, tx: o.x, z: o.z || 0, dir: o.dir || 1, hop: 0, cheer: 0 })); }
  frame(w, h, box) { // box: vùng trống để đặt sân khấu (px)
    const c = this.cam, H = box.h, W = box.w; this.wpp = Math.max(9.2 / W, 5.2 / H); c.aspect = w / h; const vh = this.wpp * h; const dist = vh / 2 / Math.tan(c.fov * Math.PI / 360);
    c.position.set(0, 2.1 + dist * .13, dist); c.lookAt(0, 1.55, 0); c.setViewOffset(w, h, w / 2 - (box.x + W / 2), h / 2 - (box.y + H * .62), w, h); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.w = w; this.h = h;
  }
  step(dt) {
    this.t += dt; this.crew.begin();
    for (const a of this.ants) {
      a.t += dt; const dx = a.tx - a.x, v = Math.min(Math.abs(dx) / Math.max(dt, .001), 4.6), m = Math.sign(dx) * v * dt; a.x += m; const mv = v > .15; if (mv && !a.pin) a.face = Math.sign(dx); else a.face = a.dir;
      a.ry = (a.ry ?? (a.face > 0 ? 0 : Math.PI)); const goal = a.face > 0 ? .28 : Math.PI - .28; a.ry += (goal - a.ry) * Math.min(1, dt * 8);
      a.phase += Math.abs(m) / (STRIDE * a.scale * CASTE[a.caste].size) * (a.pin && Math.sign(m) !== a.dir ? -1 : 1); a.gait += ((mv ? 1 : 0) - a.gait) * Math.min(1, dt * 9);
      a.hop = Math.max(0, a.hop - dt * 2.4); a.cheer = Math.max(0, a.cheer - dt); const beat = this.dance ? Math.abs(Math.sin(this.t * this.dance * Math.PI + (a.id % 2) * .0)) : 0;
      a.lift = beat * .10 + (a.cheer > 0 ? Math.abs(Math.sin(a.t * 9)) * .12 : 0); a.tilt = (this.dance ? Math.sin(this.t * this.dance * Math.PI + a.id) * .16 : 0); a.feel = a.cheer > 0 || this.dance ? .55 : .1; const sway = this.dance ? Math.sin(this.t * this.dance * Math.PI * .5 + a.id) * .3 : 0;
      a.pos.set(a.x, Math.sin(Math.min(1, a.hop) * Math.PI) * .7, a.z); a.fwd.set(Math.cos(a.ry + sway), 0, Math.sin(a.ry + sway)); a.up.set(0, 1, 0); this.crew.add(a);
    }
    this.crew.end();
  }
  at(a, up = 1.15) { const v = this._v ||= new THREE.Vector3(); v.set(a.x + .25 * a.dir, a.pos.y + up, a.z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
}
