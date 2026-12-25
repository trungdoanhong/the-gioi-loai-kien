// Hành vi đàn kiến. Kiến đi dạo, ngửi thấy mùi, sờ thử, rồi tuỳ món mà uống, cắn, khiêng, bỏ đi hoặc tránh xa.
// Con nào tìm thấy đồ ngon thì vừa về vừa rải mùi, và gọi thêm bạn ra theo đường mùi đó.
import * as THREE from '../lib/three.module.min.js';
import { AntCrew, crewParts, newAnt, STRIDE, CASTE, tinted } from './ant.js';
import { ROOMS, NODES, route, ground, DOOR, WALL, TANK } from './world.js';
import { makeFood, FACTOR, SIZES, PHYS, shape, bite, takeGrains, wrinkle, pierce, split, flatten, rehull, freeFood } from './foods.js';
import { poly, disc, edge, overlap } from './body.js';
import { FOODS } from './data.js';
import { Foes } from './foes.js';

const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const UP = new THREE.Vector3(0, 1, 0);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const BY = Object.fromEntries(FOODS.map(f => [f.id, f]));
const CARRY = { rice: [2, 3, 6], sesame: [1, 1, 2], bread: [1, 2, 4], cricket: [4, 7, 11] };
const PORTION = { drink: [7, 14, 26], crumb: [6, 13, 26] };
export const MAX_ANTS = 60;
const HX = DOOR.x, HZ = DOOR.z;
const COT = { r_nursery: [0, -.35, 1], r_rest: [.2, -.3, .85], r_store: [.1, .75, .9], r_queen: [-.6, -1.75, 1] }; // chỗ đặt em bé trong từng phòng: lệch so với giữa phòng, và độ rộng
const CALM = { out: 7, pace: 1, grow: 1, baby: 'r_nursery', rooms: ['r_store', 'r_rest', 'r_nursery', 'r_nursery', 'r_queen', 'r_queen', 'r_trash'] };
/** Đàn kiến sống theo thời tiết. out: mấy con ra ngoài, pace: nhịp đi, grow: em bé lớn nhanh hay chậm, baby: phòng đặt em bé, rooms: phòng kiến thợ hay ở, soil: việc đất ở cửa tổ.
    start: mở đầu chuyện có mấy con đang ở ngoài, trong đó mấy kiến lính, và chúng nán lại lâu nhất bao nhiêu giây. run: tốc độ lúc về tổ. */
export const SKY = {
  w_sun: { start: [9, 1], out: 14, pace: 1.1, grow: 1.6, baby: 'r_rest', rooms: ['r_rest', 'r_rest', 'r_rest', 'r_store', 'r_queen', 'r_nursery'] },
  w_hot: { start: [13, 2, 9], run: 4.4, out: 0, pace: 1.35, grow: 1, baby: 'r_queen', rooms: ['r_queen', 'r_queen', 'r_queen', 'r_nursery', 'r_trash'] },
  w_rain: { start: [13, 2, 9], run: 3.4, out: 0, pace: 1.3, grow: 1, baby: 'r_store', rooms: ['r_store', 'r_store', 'r_store', 'r_rest', 'r_rest', 'r_queen'], soil: { at: 'dam', n: 46 } },
  w_after: { start: [4, 0], out: 9, pace: 1, grow: 1, baby: 'r_nursery', rooms: CALM.rooms, soil: { at: 'spoil', n: 44 } },
  w_wind: { start: [9, 3], out: 8, pace: .9, grow: 1, baby: 'r_nursery', rooms: ['r_nursery', 'r_nursery', 'r_store', 'r_rest', 'r_queen'], soil: { at: 'lid', n: 26 } },
  w_cold: { start: [9, 2, 6], out: 0, pace: .5, grow: .1, baby: 'r_queen', rooms: ['r_queen'], close: true }
};

export class Colony {
  constructor(scene, world, save, on) {
    this.scene = scene; this.world = world; this.on = on; this.foods = []; this.trailDots = []; this.time = 0; this.speed = 1; this.showTrail = true;
    this.far = new AntCrew(scene, MAX_ANTS + 10, { seg: 8 }); this.near = null; this.ants = []; this.uid = 1; this.guests = []; this.sky = CALM; this.skyId = null; this.gust = 0; this.clods = []; this.babyAt = 'r_nursery'; this.work = false;
    this.stores = save.stores || [['rice', 0xfaf6e8], ['sesame', 0xe9cf96], ['corn', 0xf6c22d], ['rice', 0xfaf6e8], ['bread', 0xd9a766], ['rice', 0xfaf6e8], ['sesame', 0xe9cf96], ['corn', 0xf6c22d]].map(x => x[1]);
    this.sweet = save.sweet ?? 6; this.protein = save.protein ?? 5; this.born = save.born || 0; this.brood = [];
    const n = Math.min(MAX_ANTS - 1, Math.max(24, save.ants || 28));
    const q = this.spawn('queen'); q.x = ROOMS.r_queen.x + 1; q.y = ROOMS.r_queen.y - .3; q.th = Math.PI; q.room = 'r_queen';
    this.queen = q; this.queen.layT = 12;
    for (let i = 1; i < n; i++) this.spawn(i <= (save.soldiers || Math.ceil(n / 6)) ? 'soldier' : 'worker');
    for (const b of save.brood || [['egg', 5], ['egg', 20], ['egg', 30], ['egg', 45], ['egg', 50], ['larva', 10], ['larva', 30], ['larva', 50], ['larva', 60], ['pupa', 10], ['pupa', 25], ['pupa', 40]]) this.addBrood(b[0], b[1]);
    for (let i = 0; i < 6; i++) { const a = this.ants[this.ants.length - 1 - i]; a.layer = 'top'; a.state = 'wander'; a.x = rnd(-14, 14); a.z = rnd(-4, 5); a.patience = rnd(15, 45); }
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.sc = new THREE.Vector3(); this.cc = new THREE.Color(); this.e = new THREE.Euler();
    const tg = new THREE.CircleGeometry(.13, 10).rotateX(-Math.PI / 2);
    this.trail = new THREE.InstancedMesh(tg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false }), 700); this.trail.count = 0; this.trail.frustumCulled = false; scene.add(tinted(this.trail));
    this.rocks = world.obst.map(o => disc(o.x, o.z, o.r * .92)); this.door = disc(HX, HZ, 2.7); this.bits = [];
    this.bitM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .7 }), 220); this.bitM.count = 0; this.bitM.frustumCulled = false; this.bitM.castShadow = true; scene.add(tinted(this.bitM));
    this.clodM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true }), 60); this.clodM.count = 0; this.clodM.frustumCulled = false; this.clodM.castShadow = this.clodM.receiveShadow = true; scene.add(tinted(this.clodM));
    this.hold = null; this.foes = new Foes(this, scene); this.threat = save.threat || 0; this.guardT = 0;
    this.sched = 0; this.brewT = 0; this.drawBrood(); this.drawStores();
  }
  toSave() { return { ants: this.ants.length, soldiers: this.soldiers(), threat: this.threat, stores: this.stores.slice(-130), sweet: this.sweet, protein: this.protein, born: this.born, brood: this.brood.map(b => [b.k, Math.round(b.t)]) }; }
  spawn(caste) {
    const a = newAnt(this.uid++, caste, 1.3 * (caste === 'worker' ? rnd(.92, 1.08) : 1));
    Object.assign(a, { layer: 'nest', state: 'idle', x: 0, y: 0, z: 0, th: rnd(6.28), v: 0, wait: rnd(4), path: [], lane: rnd(-.42, .42), ignore: {}, room: null, target: null });
    if (caste !== 'queen') { const r = pick(['r_store', 'r_rest', 'r_rest', 'r_nursery', 'r_nursery', 'r_queen', 'r_queen', 'r_trash']); this.placeIn(a, r); }
    this.ants.push(a); return a;
  }
  soldiers() { return this.ants.filter(a => a.caste === 'soldier').length; }
  placeIn(a, r) { a.room = r; [a.x, a.y] = this.spot(r); }
  spot(r) { const R = ROOMS[r]; for (let i = 0; i < 8; i++) { const t = rnd(6.28), k = Math.sqrt(rnd()) * .74, x = R.x + Math.cos(t) * k * R.rx, y = R.y + Math.sin(t) * k * R.ry; if (r !== 'r_queen' || Math.abs(x - ROOMS.r_queen.x - 1) > 2.3 || Math.abs(y - ROOMS.r_queen.y) > .9) return [x, y]; } return [R.x - R.rx * .6, R.y]; }
  addBrood(k, t = 0, at) {
    if (this.brood.length > 58) return null; const b = { k, t, x: 0, y: 0, r: 0, held: null, nurse: null }; this.brood.push(b); if (at) { b.x = at[0]; b.y = at[1]; b.r = rnd(6.28); b.room = 'r_queen'; b.fresh = true; } else this.lay(b, 'r_nursery'); return b;
  }
  /** Đặt em bé vào chỗ trống đầu tiên trong phòng, trứng, ấu trùng và nhộng nằm riêng từng nhóm. */
  lay(b, room) {
    const used = new Set(this.brood.filter(q => q !== b && q.k === b.k && q.room === room && !q.held).map(q => q.slot)), R = ROOMS[room], [ox, oy, w] = COT[room]; let n = 0; while (used.has(n)) n++;
    Object.assign(b, { room, slot: n, r: rnd(6.28), x: R.x + ox + { egg: -3.1, larva: 0, pupa: 3 }[b.k] * w + (n % 5 - 2) * .42 + rnd(-.1, .1), y: R.y + oy + (Math.floor(n / 5) - .6) * .5 + rnd(-.08, .08) });
  }

  // ---------- Thức ăn ----------
  /** Chỗ trống gần (x, z) nhất mà món f nằm vừa, không đè lên món khác, đá, hay cửa tổ. */
  findSpot(f, x, z) {
    const others = this.foods.filter(g => g !== f && g.state !== 'held').map(g => poly(g)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
    for (let i = 0; i < 420; i++) { const a = i * 2.39996, d = .42 * Math.sqrt(i), X = cl(x + Math.cos(a) * d, -20, 20), Z = cl(z + Math.sin(a) * d, -7, 7.4), P = poly(f, X, Z);
      if (P.some(q => q[0] < -20.6 || q[0] > 20.6 || q[1] < -7.4 || q[1] > 7.7)) continue; if (this.foes.list.some(q => q.pit && Math.hypot(q.x - X, q.z - Z) < q.pit.r + .8 + f.s) || overlap(P, this.door) || this.rocks.some(q => overlap(q, P, .08)) || others.some(q => overlap(q, P, .22))) continue; return [X, Z]; }
    return null;
  }
  drop(id, x, z, size) {
    const d = BY[id], o = makeFood(id), ph = PHYS[id]; const f = { id, d, ph, x, z, size, o, s: SIZES[size] * FACTOR[id], k: 1, sp: 1, ry: rnd(6.28), y0: 9, vy: 0, vx: 0, vz: 0, w: 0, wv: 0, eaten: 0, want: 0, state: 'falling', slots: [], age: 0, seen: 0, bend: rnd(-2.4, 2.4), smell: d.smell * (.8 + size * .25) };
    if (ph.mat === 'liquid') { const g = this.foods.find(g => g.id === id && g.state === 'rest' && Math.hypot(g.x - x, g.z - z) < edge(g, 0) + .3 && g.s < 3.4); if (g) { freeFood(o); g.total += PORTION.drink[size]; g.s = Math.min(3.4, Math.cbrt(g.s ** 3 + f.s ** 3)); g.wv -= 3; this.settle(g); this.on('land', g); return g; } } // hai giọt cùng loại nhập làm một
    let at; while (!(at = this.findSpot(f, x, z))) { const old = this.foods.filter(g => g.state !== 'moving' && g.state !== 'held').sort((a, b) => (b.scrap ? 1 : 0) - (a.scrap ? 1 : 0) || b.eaten / (b.total || 1) - a.eaten / (a.total || 1) || b.age - a.age)[0]; if (!old) { freeFood(o); return null; } this.remove(old); } [f.x, f.z] = at;
    f.total = d.kind === 'carry' ? 1 : d.kind in PORTION ? PORTION[d.kind][size] : 0; f.need = CARRY[id] ? CARRY[id][size] : 0;
    o.traverse(m => { m.userData.food = f; }); this.scene.add(o); this.foods.push(f);
    if (this.foods.length > 9) this.remove(this.foods.find(q => q !== f && q.scrap) || this.foods.find(q => q !== f && q.state !== 'moving' && q.state !== 'held')); this.placeFood(f); return f;
  }
  settle(f) { for (let i = 0; i < 30; i++) this.solve(0); this.placeFood(f); }
  placeFood(f) {
    const e = .8, y = ground(f.x, f.z), k = f.s * f.k, liq = f.ph.mat === 'liquid', q = f.w; f.o.position.set(f.x, y + f.y0 + (f.liftY || 0), f.z);
    this.v.set((ground(f.x - e, f.z) - ground(f.x + e, f.z)) / (2 * e), 1, (ground(f.x, f.z - e) - ground(f.x, f.z + e)) / (2 * e)).normalize(); f.o.quaternion.setFromUnitVectors(UP, this.v).multiply(this.q.setFromAxisAngle(UP, f.ry));
    const tall = liq ? Math.cbrt(f.s) / f.s * (f.id === 'water' ? .8 : 1.05) : 1; f.o.scale.set(k * f.sp * (1 - q * .5), k * tall / (f.sp * f.sp) * (1 + q), k * f.sp * (1 - q * .5)); f.r = f.s * f.k * f.sp * Math.max(...(f.hull || shape(f.id).hull).map(p => Math.hypot(p[0], p[1]))); if (f.landed && f.y0 < .01) f.o.position.y -= liq ? .03 : 0;
  }
  remove(f) { if (!f || f.gone) return; f.gone = true; this.scene.remove(f.o); freeFood(f.o); this.foods.splice(this.foods.indexOf(f), 1); this.scatter(f); }
  scatter(f) { f.slots = []; for (const a of this.ants) if (a.target === f) { a.target = null; a.lift = 0; if (a.layer === 'top' && a.state !== 'home') { a.state = 'wander'; a.patience = 6; } } }
  tidy() { this.foes.clearAll(); for (const f of [...this.foods]) this.remove(f); this.bits = []; }

  // Tay bé: chọc, nhấc, kéo, thả, búng
  poke(f) { const m = f.ph.mat; f.wv += m === 'liquid' ? -4 : m === 'soft' ? -3 : 0; if (f.ph.crumbs) this.crumble(f, f.ph.mat === 'hard' ? 0 : 3); if (f.ph.roll) { const a = rnd(6.28); f.vx = Math.cos(a) * 2.5; f.vz = Math.sin(a) * 2.5; } this.on('poke', f); }
  grab(f) { if (f.gone || f.state === 'falling') return false; if (f.ph.mat === 'liquid') { f.wv -= 3; this.on('poke', f); return false; } this.scatter(f); f.state = 'held'; f.called = false; f.o.scale.setScalar(f.s * f.k); f.hx = f.x; f.hz = f.z; f.vx = f.vz = 0; this.on('poke', f); return true; }
  carry(f, x, z) { f.hx = Math.max(-20, Math.min(20, x)); f.hz = Math.max(-7, Math.min(7.3, z)); }
  letGo(f, vx = 0, vz = 0) { if (f.gone || f.state !== 'held') return; const at = this.findSpot(f, f.x, f.z); if (at) [f.tx, f.tz] = at; else { this.remove(f); return; } const v = Math.hypot(vx, vz), k = f.ph.roll ? Math.min(1, 9 / (v || 1)) * .7 : 0; f.vx = vx * k; f.vz = vz * k; f.x = f.tx; f.z = f.tz; f.vy = 0; f.state = 'falling'; f.said = false; }
  crumble(f, n, x = f.x, z = f.z) { for (let i = 0; i < n; i++) { const a = rnd(6.28), v = rnd(.6, 2.2), r = edge(f, a) * (x === f.x ? 1 : 0); this.bits.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: .3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(1, 3), r: rnd(.05, .13), a, c: f.ph.crumbs || f.d.color, t: rnd(18, 30) }); } if (this.bits.length > 220) this.bits.splice(0, this.bits.length - 220); }
  stepBits(dt) { const M = this.bitM; let n = 0; for (const b of this.bits) { b.t -= dt; if (b.y > 0 || b.vy > 0) { b.vy -= 14 * dt; b.y = Math.max(0, b.y + b.vy * dt); b.x += b.vx * dt; b.z += b.vz * dt; } const k = b.r * Math.min(1, Math.max(0, b.t) / 2); this.e.set(b.a, b.a * 3, 0); this.m.compose(this.v.set(b.x, ground(b.x, b.z) + b.y + b.r * .5, b.z), this.q.setFromEuler(this.e), this.sc.setScalar(k)); M.setMatrixAt(n, this.m); M.setColorAt(n++, this.cc.set(b.c)); } this.bits = this.bits.filter(b => b.t > 0); M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; }
  /** Đẩy các món đang lấn nhau ra. Món nhẹ nhường món nặng, giọt lỏng thì dính tại chỗ. */
  solve(dt) {
    const L = this.foods.filter(f => f.state !== 'held'), P = L.map(f => poly(f)), W = L.map(f => f.ph.mat === 'liquid' ? 0 : f.state === 'moving' ? .3 : 1 / f.ph.m);
    const shift = (i, x, z) => { const f = L[i]; f.x += x; f.z += z; f.moved = true; for (const p of P[i]) { p[0] += x; p[1] += z; } P[i].c = [f.x, f.z]; };
    const bounce = (f, x, z) => { const v = f.vx * x + f.vz * z; if (v < 0) { const e = 1 + f.ph.e; f.vx -= v * e * x; f.vz -= v * e * z; if (v < -1.5) this.on('knock', f); } };
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const o = overlap(P[i], P[j], .04); if (!o) continue; let a = W[i], b = W[j]; if (a + b === 0) a = b = 1; const t = a + b; shift(i, -o.x * o.d * a / t, -o.z * o.d * a / t); shift(j, o.x * o.d * b / t, o.z * o.d * b / t); const vi = L[i].vx * o.x + L[i].vz * o.z, vj = L[j].vx * o.x + L[j].vz * o.z; if (vi - vj > .3) { const p = (vi - vj) * .8; if (L[j].ph.roll) { L[j].vx += o.x * p; L[j].vz += o.z * p; } if (L[i].ph.roll) { L[i].vx -= o.x * p; L[i].vz -= o.z * p; } if (vi - vj > 1.5) this.on('knock', L[i]); } }
    for (let i = 0; i < L.length; i++) { const f = L[i]; for (const q of f.state === 'moving' ? this.rocks : [...this.rocks, this.door]) { const o = overlap(q, P[i], .03); if (o) { shift(i, o.x * o.d, o.z * o.d); bounce(f, o.x, o.z); } } if (f.state === 'moving') continue; let l = 1e9, r = -1e9, t = 1e9, b = -1e9; for (const p of P[i]) { l = Math.min(l, p[0]); r = Math.max(r, p[0]); t = Math.min(t, p[1]); b = Math.max(b, p[1]); } if (l < -21) { shift(i, -21 - l, 0); bounce(f, 1, 0); } if (r > 21) { shift(i, 21 - r, 0); bounce(f, -1, 0); } if (t < -7.8) { shift(i, 0, -7.8 - t); bounce(f, 0, 1); } if (b > 8) { shift(i, 0, 8 - b); bounce(f, 0, -1); } } void dt;
  }
  react(a, f) {
    const k = f.d.kind, first = !f.said, ph = f.ph, big = a.caste === 'soldier'; f.said = true;
    if (k === 'avoid') { a.ignore[f.uid ||= Math.random()] = 1; a.state = 'recoil'; a.wait = .55; if (first) this.on('dislike', f); return; }
    if (k === 'ignore') { a.ignore[f.uid ||= Math.random()] = 1; a.state = 'wander'; a.th += Math.PI; a.patience = Math.max(a.patience, 12); if (first) this.on('ignore', f); return; }
    if (first) this.on('like', f);
    if (k === 'drink') { a.state = 'drink'; a.wait = ph.vis > .5 ? rnd(5, 7.5) : rnd(2.5, 4); } // mật đặc uống lâu hơn nước
    else if (k === 'crumb') {
      if ((ph.hard && !f.open) || (ph.skin && !f.open)) { a.state = 'gnaw'; a.wait = big ? 2.2 * (ph.hard || 1) : 2.6; return; } // vỏ cứng: kiến lính cắn vỡ, kiến thợ gặm không nổi thì về gọi
      if (Math.random() < (ph.juicy || 0)) { a.state = 'drink'; a.wait = rnd(2.5, 4.5); } else { a.state = 'bite'; a.wait = rnd(1.8, 3.4) * (big ? .6 : 1); }
    } else { if (f.state !== 'rest' || f.slots.length >= f.need + 2) { a.state = 'wander'; a.patience = 5; return; } if (f.slots.length === 0 && f.need > 1 && !f.called) { f.called = true; a.state = 'home'; a.lay = true; a.target = f; return; } a.state = 'grip'; a.slot = f.slots.length; f.slots.push(a); if (f.slots.length >= f.need) this.lift(f); }
  }
  gnawed(a, f) { // gặm xong một lượt: vỡ hay chưa
    const x = a.x + Math.cos(a.th) * .6, z = a.z + Math.sin(a.th) * .6;
    if (f.ph.skin) { f.open = true; pierce(f, x, z); this.on('crack', f); a.state = 'drink'; a.wait = 3; return; }
    if (a.caste === 'soldier') { f.open = true; split(f); this.crumble(f, 9); f.wv = 0; f.callS = 0; this.on('crack', f); a.state = 'bite'; a.wait = 1.2; return; }
    f.callS = 2; a.state = 'home'; a.lay = true; f.called = true;
  }
  lift(f) { f.state = 'moving'; f.slots.forEach((a, i) => { a.ang = i / f.slots.length * 6.283 + .3; }); this.on('lift', f); }
  took(f, a) {
    f.eaten++; const t = Math.min(1, f.eaten / f.total), x = a.x + Math.cos(a.th) * .55 * a.scale, z = a.z + Math.sin(a.th) * .55 * a.scale, ph = f.ph, eatR = f.s * (.30 + .12 * (2 - f.size));
    if (ph.mat === 'liquid') f.k = Math.max(.12, Math.cbrt(1 - t)); else if (ph.mat === 'grain') takeGrains(f, x, z, Math.ceil(216 / f.total)); else if (ph.skin) wrinkle(f, t);
    else { bite(f, x, z, eatR, ph.climb); const g = f.id === 'apple' || f.id === 'watermelon' || f.id === 'banana'; if (g) { if (t > .6) flatten(f, (t - .6) * 1.6); } else f.k = 1 - .55 * t * t; if (ph.crumbs) this.crumble(f, 1, x, z); }
    if (f.eaten >= f.total) { this.on('finished', f); if (f.id === 'apple' || f.id === 'watermelon' || f.id === 'banana' || ph.skin) { if (!ph.skin) flatten(f, .95); f.scrap = true; f.want = 0; f.smell = 0; this.scatter(f); } else this.remove(f); return; }
    if (!ph.roll && ph.mat !== 'liquid' && f.eaten % 2 === 0) rehull(f); // kiến đứng sát theo mép mới bị cắn
    this.tryHeave(f);
  }
  /** Miếng to: cả đàn vây quanh ăn cho nhỏ dần. Khi số kiến đang vây đủ khoẻ so với phần còn lại thì cùng nâng về tổ. */
  tryHeave(f) {
    if (f.ph.mat === 'liquid' || f.d.kind !== 'crumb' || f.state !== 'rest' || (f.ph.hard && !f.open)) return; const left = 1 - f.eaten / f.total; if (left > .7) return;
    const near = this.ants.filter(a => a.target === f && ['drink', 'bite', 'gnaw'].includes(a.state)), power = near.reduce((s, a) => s + (a.caste === 'soldier' ? 2.5 : 1), 0); f.need = Math.max(2, Math.ceil([4, 8, 14][f.size] * left)); if (power < f.need) return;
    rehull(f); near.sort((a, b) => Math.atan2(a.z - f.z, a.x - f.x) - Math.atan2(b.z - f.z, b.x - f.x)); f.slots = near; near.forEach((a, i) => { a.state = 'grip'; a.slot = i; a.lift = 0; }); this.lift(f); near.forEach(a => { a.ang = Math.atan2(a.z - f.z, a.x - f.x); }); // ai đang đứng đâu thì nâng ở đó
  }
  recruit(f, a) { if (f.gone) return; if (f.scrap) return; const cap = f.ph.hard && !f.open ? 2 : f.d.kind === 'carry' ? f.need + 2 : [7, 14, 24][f.size]; if (f.want === 0) this.on('trail', f); f.want = Math.min(cap, Math.max(f.want + 2, Math.ceil(cap * .5 * f.d.love))); }

  // ---------- Từng khung hình ----------
  step(dt) {
    dt = Math.min(dt, .05) * this.speed; this.time += dt;
    for (const f of [...this.foods]) this.stepFood(f, dt); this.solve(dt); this.solve(dt); for (const f of this.foods) if (f.moved && f.state !== 'falling') { f.moved = false; this.placeFood(f); } this.stepBits(dt);
    this.sched -= dt; if (this.sched < 0) { this.sched = .5; this.schedule(); }
    this.gust = this.skyId === 'w_wind' ? Math.max(0, Math.min(1, .25 + .75 * Math.sin(this.time * 1.15) + .3 * Math.sin(this.time * 2.7 + 1))) : 0; const pace = dt * this.sky.pace, deep = this.huddle ? pace * 1.45 : pace; // trời lạnh thì cả đàn chậm lại, xuống sâu ấm hơn thì đỡ chậm
    for (const a of this.ants) { const step = a.layer === 'nest' ? deep : pace; a.t += step; const x0 = a.pos.x, y0 = a.pos.y, z0 = a.pos.z; if (a.layer === 'top') this.stepTop(a, step); else if (a.layer === 'nest') this.stepNest(a, step); else this.stepDoor(a, step); const moved = Math.min(.4, Math.hypot(a.pos.x - x0, a.pos.y - y0, a.pos.z - z0)); a.phase += (a.back ? -1 : 1) * moved / (STRIDE * a.scale * CASTE[a.caste].size); a.gait += ((moved > step * .12 ? 1 : 0) - a.gait) * Math.min(1, dt * 9); }
    this.stepClods(dt); this.foes.step(dt); this.watchOut(dt); this.separate(); this.stepBrood(dt); this.stepTrail(dt);
  }
  /** Dựng dần bản kiến nhiều chi tiết, dùng khi con kiến hiện to trên màn hình. Gọi sau khi khu vườn đã hiện. */
  *detail() { yield* crewParts(12); this.near ||= new AntCrew(this.scene, MAX_ANTS + 10, { seg: 12 }); yield; }
  /** px: số điểm ảnh của một đơn vị dài khi đứng cách máy quay một đơn vị. Con nào hiện ngắn hơn 64 điểm ảnh thì vẽ bằng bản ít mặt, nhìn không khác mà nhẹ hơn sáu lần. */
  draw(cam, px) {
    const F = this.far, N = this.near; F.begin(); N?.begin();
    for (const L of [this.ants, this.guests]) for (const a of L) (N && a.scale * CASTE[a.caste].size * px > 64 * cam.position.distanceTo(a.pos) ? N : F).add(a);
    F.end(); N?.end(); this.foes.draw();
  }
  schedule() {
    this.moveBabies(); if (this.work && this.sky.soil) this.sendDiggers(this.sky.soil); if (!this.sky.out) return;
    const top = this.ants.filter(a => (a.layer !== 'nest' || a.job === 'out') && a.clod === undefined); let need = this.sky.out;
    for (const f of this.foods) { f.on = top.filter(a => a.target === f).length; if (f.want > f.on) need += f.want - f.on; }
    need = Math.min(need + this.foods.reduce((s, f) => s + Math.min(f.on, f.want), 0) * .5, this.ants.length * .62);
    for (const f of this.foods) if (f.callS > 0 && !f.open && !this.ants.some(a => a.caste === 'soldier' && a.target === f)) { const a = this.ants.find(a => a.caste === 'soldier' && a.layer === 'nest' && a.job !== 'out' && !a.brood && a.load === null); if (a) { a.job = 'out'; a.target = f; this.go(a, 'door'); } }
    let send = Math.min(2, Math.ceil(need - top.length)); if (send <= 0) return;
    const idle = this.idle(), big = this.skyId === 'w_wind' && top.filter(a => a.caste === 'soldier').length < 5; // gió to thì kiến lính nặng hơn ra trước
    while (send-- > 0 && idle.length) { const i = big ? idle.findIndex(a => a.caste === 'soldier') : -1, a = idle.splice(i >= 0 ? i : Math.floor(rnd(idle.length)), 1)[0], f = this.foods.filter(f => f.want > (f.on || 0)).sort((p, q) => q.d.love - p.d.love)[0]; a.job = 'out'; a.target = f || null; if (f) f.on++; this.go(a, 'door'); }
  }
  idle() { return this.ants.filter(a => a.layer === 'nest' && a.caste !== 'queen' && !['out', 'guard', 'nurse'].includes(a.job) && !a.brood && a.load === null); }

  // ---------- Thời tiết ----------
  /** Đổi thời tiết, id rỗng là trời thường. Trời xấu thì những con ở ngoài bỏ dở mọi việc mà về. */
  setSky(id, begin) {
    this.skyId = id || null; this.sky = SKY[id] || CALM; this.work = false; this.babyAt = 'r_nursery'; for (const c of this.clods) c.gone = true; const stay = !this.sky.out; let n = 0;
    if (id) { for (const a of this.ants) if (a.fetch || a.brood) { a.fetch = a.brood = null; a.job = null; } for (const b of this.brood) { b.held = b.nurse = null; if (!b.fresh) b.room = null; } for (const b of this.brood) if (!b.fresh) this.lay(b, 'r_nursery'); } // chuyện nào cũng bắt đầu từ phòng em bé
    if (stay || begin) for (const f of this.foods) if (f.state !== 'held' && f.state !== 'falling') { if (f.state === 'moving') { f.state = 'rest'; f.liftY = 0; f.moved = true; } this.scatter(f); if (stay) { f.want = 0; f.called = false; } }
    for (const a of this.ants) {
      if (a.caste === 'queen') continue; if (a.clod !== undefined) { a.clod = undefined; if (a.layer === 'nest') a.job = null; else if (a.state === 'soil') a.state = 'home'; a.load = null; }
      if (a.layer === 'top' && stay && !a.held && !['flung', 'dazed'].includes(a.state)) Object.assign(a, { state: id === 'w_rain' && n++ % 2 === 0 ? 'alarm' : 'home', foe: null, target: null, lay: false, lift: 0, post: undefined });
      if (a.layer === 'nest' && (a.state === 'idle' || a.state === 'share')) { a.state = 'idle'; a.sub = null; a.wait = rnd(2.5); }
      if (a.layer === 'nest' && stay && (a.job === 'out' || a.job === 'guard')) { a.job = null; a.target = null; a.post = undefined; this.go(a, pick(this.rooms)); }
    }
    if (begin && this.sky.start) { this.gather(...this.sky.start); this.trailDots = this.trailDots.filter(d => !d.hot); } this.sched = 0;
  }
  /** Mở đầu một chuyện: n con đang ở rải rác trên mặt đất, có big kiến lính. Trời xấu thì từng con lần lượt bỏ về trong vòng wait giây, để bé kịp nhìn. */
  gather(n, big, wait = 0) {
    const L = this.ants.filter(a => a.layer === 'top' && a.caste !== 'queen' && !a.held), free = this.idle(), want = k => (k === 'soldier' ? big : n - big) - L.filter(a => a.caste === k).length;
    for (const k of ['soldier', 'worker']) for (const a of free.filter(a => a.caste === k).slice(0, Math.max(0, want(k)))) { Object.assign(a, { layer: 'top', job: null, room: null, path: [], sub: null, belly: 0 }); L.push(a); }
    L.forEach((a, i) => { let x, z, t = 0; do { x = rnd(-17, 17); z = rnd(-5, 6.6); } while (t++ < 40 && (Math.hypot(x - HX, z - HZ) < 7 || this.world.obst.some(o => Math.hypot(x - o.x, z - o.z) < o.r + 1) || this.foods.some(f => Math.hypot(x - f.x, z - f.z) < f.r + 1) || L.some((b, j) => j < i && Math.hypot(x - b.x, z - b.z) < 2.4))); Object.assign(a, { x, z, th: rnd(6.28), state: 'wander', patience: rnd(15, 40), target: null, foe: null, load: null, lay: false, lift: 0, tilt: 0, air: 0, flip: 0, post: undefined, linger: this.time + 1.2 + wait * i / L.length }); });
  }
  /** Tới đoạn kể chuyện trong tổ thì kiến mới bế em bé đi và đắp đất, để bé kịp nhìn từ đầu. */
  startWork() { if (!this.skyId || this.work) return; this.work = true; this.babyAt = this.sky.baby; this.sched = 0; for (const a of this.ants) if (a.layer === 'nest' && a.state === 'idle') a.wait = Math.min(a.wait, rnd(1.6)); }
  get rooms() { return this.work ? this.sky.rooms : CALM.rooms; }
  get huddle() { return this.work && this.sky.close; }
  /** Kiến thợ bế em bé sang phòng hợp với thời tiết. */
  moveBabies() {
    const to = this.babyAt, far = this.brood.filter(b => !b.held && !b.fresh && !b.nurse && b.room !== to); let n = Math.min(4, 16 - this.ants.filter(a => a.fetch || a.brood).length); if (!far.length || n <= 0) return;
    const free = this.idle(); for (const b of far) { if (n-- <= 0) break; let i = -1, bd = 1e9; free.forEach((a, k) => { const d = Math.hypot(a.x - b.x, a.y - b.y) + (a.caste === 'soldier' ? 12 : 0); if (d < bd) { bd = d; i = k; } }); if (i < 0) break; const a = free.splice(i, 1)[0]; a.job = 'nurse'; a.fetch = b; b.nurse = a; this.go(a, b.room); a.path[a.path.length - 1] = [b.x, b.y]; }
  }
  /** Cho kiến thợ tha đất ra cửa. dam: đắp quanh cửa chặn nước; spoil: đổ đất đào được ra ngoài; lid: bịt bớt cửa chắn gió. */
  sendDiggers({ n }) {
    const live = this.clods.filter(c => !c.gone).length, on = this.ants.filter(a => a.clod !== undefined); if (live + on.length >= n || on.length >= 9) return;
    const L = this.idle().filter(a => a.caste === 'worker').sort((a, b) => Math.hypot(a.x - HX, a.y) - Math.hypot(b.x - HX, b.y)).slice(0, 2), used = new Set([...this.clods.filter(c => !c.gone).map(c => c.i), ...on.map(a => a.clod)]);
    for (const a of L) { let i = 0; while (used.has(i)) i++; used.add(i); a.clod = i; a.job = 'out'; a.target = null; a.load = 0x7d4c2b; a.loadSize = .3; this.go(a, 'door'); }
  }
  clodSpot(i) { // chỗ đặt viên đất thứ i, chừa lối ra vào ở phía phải
    const k = this.sky.soil?.at, h = n => { const v = Math.sin(i * 12.99 + n * 78.23) * 43758.55; return v - Math.floor(v); }, arc = u => -1.05 - u * 4.1; // góc quanh cửa, không đụng mặt kính
    if (k === 'dam') { const row = Math.floor(i / 17), t = arc((i % 17 + .5 * (row % 2)) / 17), d = 2.02 + (h(1) - .5) * .3 + (row === 2 ? 0 : row * .32); return [HX + Math.cos(t) * d, HZ + Math.sin(t) * Math.min(d, 1.25 + .9 * (Math.sin(t) < 0)), row === 2 ? .34 : .06, .25 + h(2) * .07]; }
    if (k === 'lid') { const t = -1.5 - h(1) * 3.6, d = 1.25 - Math.sqrt((i % 13) / 13) * 1.05; return [HX + Math.cos(t) * d - .12, HZ + Math.sin(t) * d * .85, 'rim', .27 + h(2) * .08]; }
    const t = arc(h(1)), d = 2.7 + h(2) ** 1.4 * 2.1; return [HX + Math.cos(t) * d, Math.min(8.3, HZ + Math.sin(t) * d), .04, .15 + h(3) * .16];
  }
  putClod(a) { const [x, z, y, r] = this.clodSpot(a.clod); this.clods.push({ i: a.clod, x, z, y: y === 'rim' ? .42 : ground(x, z) + y, r, k: .4, a: rnd(6.28) }); a.clod = undefined; a.load = null; a.loadSize = 0; a.state = 'home'; a.lay = false; a.target = null; }
  stepClods(dt) {
    const M = this.clodM; let n = 0; for (const c of this.clods) { c.k = c.gone ? c.k - dt * 1.6 : Math.min(1, c.k + dt * 4); if (c.k <= 0 || n >= 60) continue; this.e.set(c.a, c.a * 2, 0); this.m.compose(this.v.set(c.x, c.y, c.z), this.q.setFromEuler(this.e), this.sc.set(c.r, c.r * .8, c.r).multiplyScalar(c.k)); M.setMatrixAt(n, this.m); M.setColorAt(n++, this.cc.setHSL(.065, .47, .27 + .07 * Math.sin(c.a * 7))); }
    this.clods = this.clods.filter(c => c.k > 0); M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
  }
  /** Trời lạnh: chỗ đứng sát nhau quanh kiến chúa. */
  nook(a) {
    const R = ROOMS.r_queen; if (!this.nooks) { this.nooks = []; for (let j = 0; j < 9; j++) for (let i = -8; i <= 8; i++) { const x = i * .82 + (j % 2) * .41, y = -1.15 + j * .47, u = (x - 1) / 2.35, v = (y + .1) / .82; if ((x / (R.rx * .9)) ** 2 + (y / (R.ry * .84)) ** 2 > 1 || u * u + v * v < 1) continue; this.nooks.push([R.x + x, R.y + y, u * u + v * v]); } this.nooks.sort((p, q) => p[2] - q[2]); }
    const [x, y] = this.nooks[(this.ants.indexOf(a) - 1 + this.nooks.length) % this.nooks.length]; return [x + rnd(-.06, .06), y + rnd(-.05, .05)];
  }

  // ---------- Bảo vệ tổ ----------
  /** Con kiến a bị kẻ địch f tóm hoặc trượt xuống hố. */
  seize(a, f) { if (a.target?.slots) a.target.slots = a.target.slots.filter(b => b !== a); Object.assign(a, { held: f, state: 'caught', target: null, load: null, lay: false, lift: 0, foe: null, feel: 1 }); }
  /** Kiến trên mặt đất ngửi thấy kẻ lạ: kiến thợ chạy về báo, kiến lính xông vào. */
  watchOut(dt) {
    for (const f of this.foes.list) {
      if (['drop', 'in', 'down', 'dig', 'out', 'close'].includes(f.state) || f.won) continue; const cry = this.ants.some(a => a.held === f), pit = !!f.pit; if (pit && !cry) continue; if (f.due && (this.hold !== f || f.heard)) { f.due = false; this.callOut(f); } if (this.hold === f && !f.alarm && !cry) continue; // đang kể thì chờ kể xong
      for (const a of this.ants) {
        if (a.layer !== 'top' || a.held || a.foe || ['flung', 'dazed', 'grip', 'alarm', 'pull'].includes(a.state)) continue; const t = pit ? f : this.foes.target(f, a); if (!t) continue;
        const d = Math.hypot(t.x - a.x, t.z - a.z), big = a.caste === 'soldier', R = big ? (f.alarm ? 24 : f.age > 9 ? 4.5 : 0) : cry ? 7 : f.alarm ? 5 : 4; if (d > R) continue; // kiến lính nhường kiến thợ thấy trước, để có bạn chạy về báo tin
        if (pit) { const n = this.ants.filter(b => b.foe === f).length; if (n < 2 && Math.random() < dt * 2) { a.foe = f; a.state = 'pull'; a.target = null; a.lay = false; } else if (!f.alarm) f.alarm = 1; continue; }
        if (big) { this.charge(a, f); continue; } if (Math.random() > dt * 2.2) continue;
        if ((f.run || 0) < 2) { f.run = (f.run || 0) + 1; Object.assign(a, { state: 'alarm', foe: f, target: null, lay: false, load: null }); if (!f.alarm) { f.alarm = .5; this.on('alarm', f); } } // con đầu tiên thấy kẻ địch thì chạy về báo
        else if (f.alarm >= 1 && this.ants.filter(b => b.foe === f && b.caste === 'worker').length < 6) this.charge(a, f); // kiến thợ giữ chân kẻ địch cho kiến lính cắn
      }
    }
    if ((this.guardT -= dt) < 0 && this.sky.out) { this.guardT = 1.5; const G = this.ants.filter(a => a.job === 'guard' || a.state === 'guard'); if (G.length < 2 && !this.foes.list.length) { const a = this.ants.find(a => a.caste === 'soldier' && a.layer === 'nest' && a.job !== 'out' && !a.brood && a.load === null && !(a.rest > this.time)); if (a) { a.job = 'guard'; a.post = [-2.75, -.45, -1.6].find(p => !G.some(b => b.post === p)); this.go(a, 'door'); } } }
  }
  /** Kiến lính đầu tiên ra tới mặt đất để chặn kẻ địch F. */
  meet(a, F) { if (a.caste === 'soldier' && !F.met) { F.met = true; this.on('meet', F); } }
  charge(a, f) { this.meet(a, f.foe || f); if (a.target?.slots) a.target.slots = a.target.slots.filter(b => b !== a); Object.assign(a, { state: 'charge', foe: f, target: null, lay: false, lift: 0, wait: 0 }); }
  /** Tin báo về tới tổ: cho kiến lính ra, thêm vài kiến thợ theo giúp. Đang kể đoạn báo tin thì đợi kể xong (f.heard) kiến lính mới ra. */
  callOut(f) { if (!f || f.gone || f.won) return; if (this.hold === f && !f.pit && !f.heard) { f.due = true; return; } if (f.alarm < 1) { f.alarm = 1; this.on('call', f); } let w = f.pit ? 0 : 4, n = f.pit ? 2 : 99; for (const a of this.ants) { if (a.layer !== 'nest' || a.brood || a.job === 'out' || a.foe || a.caste === 'queen') continue; if (a.caste === 'soldier' ? n-- > 0 : w-- > 0) { a.job = 'out'; a.foe = f; a.target = null; a.rush = true; a.load = null; this.go(a, 'door'); } } }
  won(f) { this.threat = Math.min(6, this.threat + (f.team ? 2 : 1)); this.on('won', f); for (const a of this.ants) if ((a.foe === f || a.foe?.foe === f) && a.layer === 'top') a.cheer = 3; }
  go(a, room) {
    let near = a.room; if (!near) { let b = 1e9; for (const n in NODES) { const d = Math.hypot(a.x - NODES[n][0], a.y - NODES[n][1]); if (d < b) { b = d; near = n; } } }
    a.path = route(near, room).slice(near === a.room && a.room !== room ? 1 : 0).map(n => [...NODES[n]]); a.dest = room; a.room = null; a.state = 'walk';
    if (room !== 'door') { a.path.pop(); a.path.push(this.huddle ? this.nook(a) : this.spot(room)); }
  }
  turnTo(a, th, rate, dt) { const d = wrap(th - a.th); a.th += Math.max(-rate * dt, Math.min(rate * dt, d)); return Math.abs(d); }

  stepNest(a, dt) {
    if (a.caste === 'queen') { a.th = Math.PI + Math.sin(a.t * .07) * .35; a.y = ROOMS.r_queen.y - .1 + Math.sin(a.t * .05) * .3; a.x = ROOMS.r_queen.x + 1 + Math.sin(a.t * .043) * .7; a.feel = .15; a.tilt = this.laying > 0 ? -.10 : 0; this.poseNest(a); return; }
    a.belly += (0 - a.belly) * dt * (a.state === 'share' ? .5 : .02);
    if (a.state === 'walk') {
      const p = a.path[0]; if (!p) { this.arrive(a); this.poseNest(a); return; }
      const nx = a.path[1] || p, tx = p[0], ty = p[1], dx = tx - a.x, dy = ty - a.y, L = Math.hypot(dx, dy);
      const lx = -dy / (L || 1) * a.lane, ly = dx / (L || 1) * a.lane, far = Math.min(1, L / 2);
      const off = this.turnTo(a, Math.atan2(dy + ly * far + Math.sin(a.t * 2.3 + a.id) * .12 * far, dx + lx * far), 7, dt), sp = 3 * (a.rush ? 1.9 : a.caste === 'soldier' ? .8 : 1) * Math.max(.25, 1 - off * .6);
      a.x += Math.cos(a.th) * sp * dt; a.y += Math.sin(a.th) * sp * dt; a.feel = .2; if (L < (a.path.length > 1 ? .75 : .35)) a.path.shift(); void nx;
      if (a.brood) { a.brood.x = a.x + Math.cos(a.th) * .95; a.brood.y = a.y + Math.sin(a.th) * .95; a.brood.r = a.th; }
    } else { // ở trong phòng
      a.wait -= dt; a.feel = a.state === 'share' ? .9 : a.busy ? .6 : .08; a.groom = a.state === 'idle' && Math.sin(a.t * .6 + a.id * 2) > .75;
      if (a.sub) { const dx = a.sub[0] - a.x, dy = a.sub[1] - a.y, L = Math.hypot(dx, dy); if (L < .2) a.sub = null; else { this.turnTo(a, Math.atan2(dy, dx), 5, dt); a.x += Math.cos(a.th) * 1.3 * dt; a.y += Math.sin(a.th) * 1.3 * dt; } a.groom = false; }
      if (this.huddle && a.room === 'r_queen') { const q = this.queen; this.turnTo(a, Math.atan2(q.y - a.y, q.x + 1 - a.x), 1.5, dt); a.groom = false; a.feel = .05; a.sub = null; if (a.wait < 0) { a.state = 'idle'; a.wait = rnd(1, 3); if (Math.hypot(a.x - q.x, a.y - q.y) > 6.5) this.go(a, 'r_queen'); } this.poseNest(a); return; }
      if (a.wait < 0) {
        if (a.state === 'share') { a.state = 'idle'; a.job = null; }
        if (!this.rooms.includes(a.room)) { this.go(a, pick(this.rooms)); a.wait = rnd(5, 14); this.poseNest(a); return; }
        if (!a.sub && a.room && Math.random() < .6) { a.sub = this.spot(a.room); a.wait = rnd(2, 6); a.busy = a.room === 'r_nursery' || a.room === 'r_queen'; }
        else { const egg = this.brood.find(b => b.fresh && !b.held); if (egg && a.room === 'r_queen') { egg.held = a; a.brood = egg; egg.fresh = false; this.go(a, this.babyAt); } else this.go(a, pick(this.rooms)); a.wait = rnd(5, 14); }
      }
    }
    this.poseNest(a);
  }
  arrive(a) {
    a.room = a.dest;
    if (a.fetch) { const b = a.fetch; a.fetch = null; b.nurse = null; a.job = null; if (this.brood.includes(b) && !b.held && b.room !== this.babyAt) { b.held = a; a.brood = b; this.go(a, this.babyAt); return; } }
    if (a.dest === 'door') { a.layer = 'out'; a.p = 0; if (a.job !== 'guard') a.post = undefined; a.job = null; a.room = null; return; }
    if (a.load !== null) { this.gain(a.load, a.good); a.load = null; }
    if (a.brood) { const b = a.brood; b.held = a.brood = null; this.lay(b, COT[a.dest] ? a.dest : 'r_nursery'); }
    a.job = null; a.state = a.belly > .3 ? 'share' : 'idle'; a.wait = a.state === 'share' ? 5 : rnd(2, 8);
    if (a.state === 'share') { const o = this.ants.find(b => b !== a && b.room === a.room && b.state === 'idle' && b.caste !== 'queen'); if (o) { const t = Math.atan2(o.y - a.y, o.x - a.x); a.th = t; o.th = t + Math.PI; o.sub = null; o.state = 'share'; o.wait = 5; o.x = a.x + Math.cos(t) * 1.55; o.y = a.y + Math.sin(t) * 1.55; } this.gain(null, a.good); }
  }
  gain(color, good) { if (color !== null) { this.stores.push(color); if (this.stores.length > 125) this.stores.shift(); this.drawStores(); } if (good === 'protein') this.protein = Math.min(40, this.protein + 1); else this.sweet = Math.min(60, this.sweet + 1); this.on('stored'); }
  poseNest(a) { a.pos.set(a.x, a.y, WALL + (a.caste === 'queen' ? .16 : .08)); a.fwd.set(Math.cos(a.th), Math.sin(a.th), 0); a.up.set(0, 0, 1); }

  stepDoor(a, dt) { // chui qua cửa tổ: đổi từ bò trên đất sang bò trên vách
    a.p += dt * (a.rush ? 2 : 1.15); const t = a.layer === 'in' ? Math.min(1, a.p) : 1 - Math.min(1, a.p), yT = ground(HX + 1.4, HZ - .9);
    const p0 = [HX + 1.5, yT, HZ - 1], p1 = [HX + .2, -.4, HZ - .3], p2 = [HX, -1.6, WALL + .08], u = 1 - t;
    a.pos.set(u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2]);
    a.fwd.set(2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]), 2 * u * (p1[2] - p0[2]) + 2 * t * (p2[2] - p1[2])).normalize(); if (a.layer === 'out') a.fwd.negate();
    a.up.set(u * .5, u, t * 1.2 + .05).normalize(); a.feel = .4;
    if (a.p >= 1) {
      if (a.layer === 'in') { a.rush = false; a.foe = null; a.layer = 'nest'; a.x = HX; a.y = -1.6; a.th = -Math.PI / 2; a.room = null; a.job = 'in'; this.go(a, a.load !== null ? 'r_store' : this.sky !== CALM ? pick(this.rooms) : a.belly > .3 ? pick(['r_queen', 'r_nursery', 'r_rest']) : pick(['r_rest', 'r_store'])); }
      else { a.layer = 'top'; a.x = p0[0]; a.z = p0[2]; a.th = a.target ? Math.atan2(a.target.z - a.z, a.target.x - a.x) : rnd(-2.9, -.2); a.state = a.target ? 'follow' : 'wander'; a.patience = rnd(25, 60); a.ignore = {}; a.rush = false; if (a.foe && !a.foe.gone && !a.foe.won) { a.state = a.foe.pit ? 'pull' : 'charge'; if (!a.foe.pit) this.meet(a, a.foe); } else if (a.foe) { a.foe = null; a.patience = 8; } else if (a.post !== undefined) { a.state = 'guard'; a.wait = rnd(45, 80); } else if (a.clod !== undefined) a.state = 'soil'; }
    }
  }

  stepTop(a, dt) {
    let sp = 2.6 * (a.caste === 'soldier' ? .8 : 1), want = null, rate = 5; a.back = false; a.feel = .3; a.groom = false; const f = a.target;
    switch (a.state) {
      case 'caught': case 'flung': case 'dazed': { // không tự đi được: bị tóm, bị hất bay, hoặc đang choáng
        if (a.state === 'caught') { a.feel = 1; if (!a.held) a.state = 'dazed'; }
        else if (a.state === 'flung') { a.vy -= 16 * dt; a.air = Math.max(0, (a.air || 0) + a.vy * dt); a.x = Math.max(-20.5, Math.min(20.5, a.x + a.vx * dt)); a.z = Math.max(-7, Math.min(7.6, a.z + a.vz * dt)); a.flip = (a.flip || 0) + dt * 9; if (a.air <= 0 && a.vy < 0) { a.state = 'dazed'; a.wait = rnd(.7, 1.4); a.flip = Math.PI; } }
        else { a.air = 0; a.wait -= dt; a.lift = 0; a.gait = 1; a.phase += dt * 1.5; if (a.wait < .35) a.flip = 0; if (a.wait < 0) { const f = a.again; a.again = null; if (f && !f.gone && !(f.foe || f).won && f.st !== 'flee') { a.state = 'charge'; a.foe = f; } else { a.foe = null; a.state = 'home'; a.lay = false; a.target = null; } } }
        this.poseTop(a, dt); return; }
      case 'alarm': { // chạy về tổ, rải mùi báo động
        sp = a.foe && this.hold === a.foe ? 3.2 : 5; a.feel = .8; a.tilt += (.25 - a.tilt) * dt * 6; want = Math.atan2(HZ - 1 - a.z, HX + 1.5 - a.x); a.dot = (a.dot || 0) - dt; if (a.dot < 0) { a.dot = .13; this.trailDots.push({ x: a.x - Math.cos(a.th) * .7, z: a.z - Math.sin(a.th) * .7, t: .55, hot: true }); if (this.trailDots.length > 690) this.trailDots.shift(); }
        if (Math.hypot(HX + 1.5 - a.x, HZ - 1 - a.z) < .7) { this.callOut(a.foe); a.layer = 'in'; a.p = 0; a.rush = true; a.tilt = 0; } break; }
      case 'charge': case 'fight': {
        const F = a.foe?.foe || a.foe, t = F && this.foes.target(F, a); if (!t) { a.foe = null; a.lift = 0; if (a.caste === 'soldier') { a.state = 'wander'; a.patience = rnd(4, 9); } else { a.state = 'wander'; a.patience = rnd(6, 20); } break; }
        a.foe = t; const [gx, gz, fx, fz] = this.foes.seat(t, a), L = Math.hypot(gx - a.x, gz - a.z); a.feel = .9;
        if (a.state === 'charge') { want = Math.atan2(gz - a.z, gx - a.x); sp = a.caste === 'soldier' ? 4.6 : 4; rate = 9; if (L < .55) { a.state = 'fight'; a.again = null; } }
        else { sp = 0; if (L > 1.8) a.state = 'charge'; else { const k = Math.min(1, dt * 9); a.x += (gx - a.x) * k; a.z += (gz - a.z) * k; } a.th += wrap(Math.atan2(fz - a.z, fx - a.x) - a.th) * Math.min(1, dt * 9); a.lift = Math.abs(Math.sin(a.t * 17)) * .05; a.tilt = Math.sin(a.t * 11) * .12; this.foes.hit(t, dt * (a.caste === 'soldier' ? 1.15 : .3)); }
        break; }
      case 'pull': { // kéo bạn lên khỏi hố cát
        const F = a.foe, v = F && !F.gone && this.ants.find(b => b.held === F); if (!v) { a.foe = null; a.there = false; a.state = 'wander'; a.patience = rnd(6, 15); a.warned = F; break; }
        const side = a.id % 2 ? .22 : -.22, r = Math.max(F.pit.r + .45, v.pr + 1.25), gx = F.x + Math.cos(v.pa + side) * r, gz = F.z + Math.sin(v.pa + side) * r, L = Math.hypot(gx - a.x, gz - a.z); if (L > .5 && !a.there) { const here = Math.atan2(a.z - F.z, a.x - F.x), off = wrap(v.pa + side - here); want = Math.abs(off) > .5 && Math.hypot(a.x - F.x, a.z - F.z) < F.pit.r + 2.5 ? here + Math.sign(off) * 1.75 : Math.atan2(gz - a.z, gx - a.x); sp = 4; rate = 9; }
        else { if (!a.there) { a.there = true; this.on('help', F); } sp = 0; a.x += (gx - a.x) * dt * 5; a.z += (gz - a.z) * dt * 5; a.th += wrap(v.pa + Math.PI - a.th) * Math.min(1, dt * 7); a.lift = Math.sin(a.t * 13) * .03; a.phase -= dt * 1.2; a.gait = 1; a.feel = .8; } break; }
      case 'guard': { // kiến lính đứng canh quanh miệng tổ, thỉnh thoảng đổi chỗ
        const p = a.post + Math.sin(a.t * .13 + a.id) * .35, gx = HX + Math.cos(p) * 3.1, gz = HZ + Math.sin(p) * 3.1, L = Math.hypot(gx - a.x, gz - a.z); a.wait -= dt; if (L > .7) { want = Math.atan2(gz - a.z, gx - a.x); sp = 1.7; } else { sp = 0; this.turnTo(a, p + Math.sin(a.t * .4 + a.id) * .6, 1.6, dt); a.feel = .55 + .3 * Math.sin(a.t * .7); }
        if (a.wait < 0) { a.state = 'home'; a.lay = false; a.target = null; a.post = undefined; a.rest = this.time + 25; } break; }
      case 'soil': { // tha viên đất tới chỗ, đặt xuống rồi quay vào tổ
        const [x, z] = this.clodSpot(a.clod), L = Math.hypot(x - a.x, z - a.z); want = Math.atan2(z - a.z, x - a.x); sp = 2.8; rate = 9; if (L < .75 || (a.toil = (a.toil || 0) + dt) > 4) { a.toil = 0; this.putClod(a); } break; }
      case 'wander': {
        if (!this.sky.out && !(a.linger > this.time)) { a.state = this.skyId === 'w_rain' && a.id % 2 ? 'alarm' : 'home'; a.lay = false; a.target = a.foe = null; break; }
        a.patience -= dt; a.turn = (a.turn || 0) + rnd(-9, 9) * dt; a.turn *= 1 - dt * 1.5; a.th += a.turn * dt; sp = 2.1 * (.75 + .35 * Math.sin(a.t * .9 + a.id)); if (Math.sin(a.t * .5 + a.id * 3) > .93) { sp = 0; a.groom = a.id % 2 === 0; a.feel = .7; }
        if (a.patience < 0) { a.state = 'home'; a.lay = false; a.target = null; }
        for (const g of this.foods) { if (g.state === 'falling' || g.state === 'moving' || g.state === 'held' || g.scrap || a.ignore[g.uid]) continue; const d = Math.hypot(g.x - a.x, g.z - a.z); const reach = g.d.kind === 'avoid' && g.seen ? g.r + 1.9 : g.smell; if (d < reach && Math.random() < dt * (g.d.kind === 'avoid' && g.seen ? 9 : 1.1)) { if (g.d.kind === 'carry' && g.slots.length >= g.need + 1) continue; a.target = g; a.state = 'approach'; a.ang = rnd(6.28); break; } }
        break; }
      case 'follow': case 'approach': {
        if (!f || f.gone || f.scrap || f.state === 'moving' || f.state === 'falling' || f.state === 'held') { a.state = 'wander'; a.patience = rnd(5, 14); a.target = null; break; }
        const dx = f.x - a.x, dz = f.z - a.z, L = Math.hypot(dx, dz), sz = a.scale * CASTE[a.caste].size, here = Math.atan2(-dz, -dx); if (a.goalOf !== f) { a.goalOf = f; a.goal = this.seat(f, a, here); }
        const world = a.goal - f.ry, off = wrap(world - here), E = edge(f, here), near = L < E + 3.2, stop = f.ph.climb ? edge(f, world) * .62 : E + (f.d.kind === 'avoid' ? 1.3 : .60 * sz);
        if (a.state === 'follow' && !near) { const D = Math.hypot(f.x - HX, f.z - HZ), k = Math.min(1, L / D), n = Math.sin(k * Math.PI) * f.bend * .5 + a.lane; want = Math.atan2(dz + (dx / L) * n * Math.min(1, L / 4), dx - (dz / L) * n * Math.min(1, L / 4)); sp = 3.3; }
        else if (near && Math.abs(off) > .3 && !f.ph.climb && f.d.kind !== 'avoid') { const h = here + Math.sign(off) * Math.min(.7, Math.abs(off)), R = Math.max(edge(f, h), E) + .85 * sz; want = Math.atan2(f.z + Math.sin(h) * R - a.z, f.x + Math.cos(h) * R - a.x); sp = 2; rate = 8; a.feel = 1; a.round = (a.round || 0) + dt; if (a.round < 7) break; }
        else { want = Math.atan2(dz, dx) + Math.sin(a.t * 5) * .25; sp = 2; }
        a.feel = L < stop + 2 ? 1 : .5; if (L < stop + .1) { a.state = 'inspect'; a.wait = f.d.kind === 'avoid' ? .7 : rnd(.8, 1.5); a.round = 0; f.seen++; }
        break; }
      case 'inspect': sp = 0; a.feel = 1; a.wait -= dt; if (!f || f.gone) { a.state = 'wander'; break; } this.turnTo(a, Math.atan2(f.z - a.z, f.x - a.x), 6, dt); if (a.wait < 0) this.react(a, f); break;
      case 'recoil': a.back = true; sp = -2.4; a.feel = 1; a.wait -= dt; if (a.wait < 0) { a.state = 'flee'; a.wait = 1.6; a.th = Math.atan2(a.z - f.z, a.x - f.x) + rnd(-.7, .7); a.target = null; } break;
      case 'flee': sp = 4.2; a.wait -= dt; if (a.wait < 0) { a.state = 'wander'; a.patience = Math.max(8, a.patience); } break;
      case 'drink': case 'bite': case 'gnaw': {
        sp = 0; a.feel = .15; a.wait -= dt; if (!f || f.gone || f.scrap || f.state === 'held') { a.state = 'wander'; a.patience = 6; a.lift = 0; break; } this.turnTo(a, Math.atan2(f.z - a.z, f.x - a.x), 5, dt);
        const L = Math.hypot(f.x - a.x, f.z - a.z), e = edge(f, Math.atan2(a.z - f.z, a.x - f.x)), s = f.ph.climb ? e * .62 : e + .52 * a.scale * CASTE[a.caste].size; if (Math.abs(L - s) > .05) { const k = Math.sign(L - s) * Math.min(1, Math.abs(L - s) * 3) * 1.6 * dt / (L || 1); a.x += (f.x - a.x) * k; a.z += (f.z - a.z) * k; }
        if (a.state === 'drink') a.belly = Math.min(1, a.belly + dt * .22); else a.lift = Math.sin(a.t * (a.state === 'gnaw' ? 24 : 16)) * (a.state === 'gnaw' ? .02 : .012);
        if (a.wait < 0) { a.lift = 0; a.good = f.d.good; if (a.state === 'gnaw') { if (f.open) { a.state = 'bite'; a.wait = 1.5; } else this.gnawed(a, f); break; } const stay = !['liquid'].includes(f.ph.mat) && (a.meals = (a.meals || 0) + 1) < 7 && Math.random() < .8 && f.want > 0; if (stay) { this.took(f, a); if (a.state === 'grip') break; if (f.gone || f.scrap) { a.state = 'home'; a.target = null; a.lay = false; break; } if (Math.random() < (f.ph.juicy || 0)) { a.state = 'drink'; a.wait = rnd(2.5, 4.5); } else { a.state = 'bite'; a.wait = rnd(1.8, 3.4); } break; } a.meals = 0; if (a.state === 'bite') { a.load = f.d.color; a.loadSize = rnd(.17, .24) * (a.caste === 'soldier' ? 1.35 : 1); } a.state = 'home'; a.lay = true; a.lift = 0; this.took(f, a); if (f.gone || f.scrap) { a.target = null; a.lay = false; } } break; }
      case 'grip': { // đứng quanh món đồ, đợi đủ bạn rồi cùng khiêng
        if (!f || f.gone) { a.state = 'wander'; a.patience = 6; a.lift = 0; break; } if (f.state === 'held') { a.state = 'wander'; a.patience = 6; a.lift = 0; break; } const n = f.state === 'moving' ? f.slots.length : Math.max(f.need, 3), g = f.state === 'moving' ? a.ang : a.slot / n * 6.283 + .3, rad = edge(f, g) + .40 * a.scale * CASTE[a.caste].size, x = f.x + Math.cos(g) * rad, z = f.z + Math.sin(g) * rad;
        const k = Math.min(1, dt * (f.state === 'moving' ? 8 : 3)); a.x += (x - a.x) * k; a.z += (z - a.z) * k; a.th += wrap(g + Math.PI - a.th) * Math.min(1, dt * 6); sp = 0; a.feel = .2; a.lift = f.state === 'moving' ? .02 : 0;
        if (f.state === 'moving') a.back = Math.cos(a.th - f.dir) < 0; else { a.wait = (a.wait || 0) + dt; a.lift = Math.sin(a.t * 9) * .01; } break; }
      case 'home': {
        const D = Math.hypot(HX + 1.5 - a.x, HZ - 1 - a.z); let tx = HX + 1.5, tz = HZ - 1; if (a.lay && f && !f.gone) { const L = Math.hypot(f.x - HX, f.z - HZ), k = Math.min(1, D / L), dx = tx - a.x, dz = tz - a.z, n = -Math.sin(k * Math.PI) * f.bend * .5 + a.lane; const w = Math.min(1, D / 4); tx += -(dz / D) * n * w; tz += (dx / D) * n * w; }
        want = Math.atan2(tz - a.z, tx - a.x); sp = a.load !== null ? 2.4 : this.sky.run || 2.9; a.feel = .25;
        if (a.lay) { a.dot = (a.dot || 0) - dt; a.tilt += (.2 - a.tilt) * dt * 4; if (a.dot < 0) { a.dot = .2; this.trailDots.push({ x: a.x - Math.cos(a.th) * .7, z: a.z - Math.sin(a.th) * .7, t: 1 }); if (this.trailDots.length > 690) this.trailDots.shift(); } }
        if (D < .55) { if (a.lay && f) this.recruit(f, a); a.layer = 'in'; a.p = 0; a.tilt = 0; a.target = null; a.lay = false; } break; }
    }
    if (a.state !== 'home') a.tilt *= 1 - Math.min(1, dt * 4);
    if (sp !== 0) {
      // né đá, né tường, né món đang bị ghét
      let ax = 0, az = 0; const cx = Math.cos(a.th), cz = Math.sin(a.th), th0 = want === null ? a.th : want;
      const avoid = (x, z, r, k) => { const dx = a.x - x, dz = a.z - z, L = Math.hypot(dx, dz); if (L < r) { const s = (r - L) / r * k, side = Math.sign(dx * -Math.sin(th0) + dz * Math.cos(th0)) || 1; ax += dx / L * s - Math.sin(th0) * side * s * .9; az += dz / L * s + Math.cos(th0) * side * s * .9; } };
      for (const o of this.world.obst) avoid(o.x, o.z, o.r + 1.3, 3); for (const q of this.foes.list) if (q.pit ? (q.alarm || a.warned === q) && a.state !== 'pull' : !q.team && !a.foe && a.caste === 'worker' && q.state !== 'drop') avoid(q.x, q.z, q.pit ? q.pit.r + 1.1 : 3, 5);
      for (const g of this.foods) if (g !== f && g.state !== 'moving' && g.state !== 'held') avoid(g.x, g.z, edge(g, Math.atan2(a.z - g.z, a.x - g.x)) + (g.d.kind === 'avoid' ? 2.3 : .9), g.d.kind === 'avoid' ? 5 : 2);
      if (!['home', 'follow', 'alarm'].includes(a.state)) avoid(HX, HZ, 2.1, 3); else avoid(HX, HZ + .4, 1.0, 1);
      if (a.x > 20) ax -= (a.x - 20) * 2; if (a.x < -20) ax -= (a.x + 20) * 2; if (a.z > 7.3) az -= (a.z - 7.3) * 3; if (a.z < -6.8) az -= (a.z + 6.8) * 3;
      if (ax || az) want = Math.atan2(Math.sin(th0) + az, Math.cos(th0) + ax);
      if (want !== null && !a.back) { const off = this.turnTo(a, want, rate, dt); sp *= Math.max(.3, 1 - off * .4); }
      if (this.gust > .02) { // gió giật: kiến thợ nhẹ thì bám đất, bị đẩy lệch đi, thỉnh thoảng lăn một vòng; kiến lính vững hơn
        const g = this.gust * (a.state === 'soil' ? .4 : 1), big = a.caste === 'soldier'; sp *= 1 - g * (big ? .3 : .88); if (!big) { a.x += g * dt * .8; a.lift = -.035 * g; if (g > .9 && Math.random() < dt * .1) Object.assign(a, { state: 'flung', vx: 3.2, vz: rnd(-.6, .6), vy: 2.6, air: .05, load: null, target: null, again: null, clod: undefined }); } }
      if (a.pause > 0) { a.pause -= dt; sp = 0; a.feel = 1; } void cx; void cz;
      a.x += Math.cos(a.th) * sp * dt; a.z += Math.sin(a.th) * sp * dt; a.x = Math.max(-21, Math.min(21, a.x)); a.z = Math.max(-8, Math.min(8, a.z));
    }
    if (a.state !== 'grip' && a.state !== 'fight') for (const g of this.foods) { // không con nào đi xuyên qua món ăn
      if (g.state === 'held' || g.y0 > .6 || (g.ph.climb && (g === f || a.on === g))) continue; const L = Math.hypot(a.x - g.x, a.z - g.z) || .01; if (L > g.r + 1) continue; const e = edge(g, Math.atan2(a.z - g.z, a.x - g.x)) + (g.d.kind === 'avoid' ? .3 : .30) * a.scale * CASTE[a.caste].size; if (L < e) { const p = Math.min(e - L, 6 * dt); a.x += (a.x - g.x) / L * p; a.z += (a.z - g.z) / L * p; } }
    this.poseTop(a, dt);
  }
  poseTop(a, dt = .016) {
    const h = ground(a.x, a.z), e = .5; let up = 0, sx = 0, sz = 0; a.on = null; // trèo lên món mềm, thấp như lát chuối
    for (const g of this.foods) if (g.ph.climb && g.y0 < .1 && g.state === 'rest') { const L = Math.hypot(a.x - g.x, a.z - g.z), A = Math.atan2(a.z - g.z, a.x - g.x), E = edge(g, A), t = Math.max(0, Math.min(1, (E + .35 - L) / .7)); if (t > 0) { a.on = g; up = shape(g.id).h * g.s * t * (g.scrap ? .12 : 1); if (t < 1) { sx = Math.cos(A) * .6; sz = Math.sin(A) * .6; } } }
    a.climbY = (a.climbY || 0) + (up - (a.climbY || 0)) * Math.min(1, dt * 9); a.pos.set(a.x, h + .01 + a.climbY + (a.air || 0), a.z); a.fwd.set(Math.cos(a.th), 0, Math.sin(a.th)); a.up.set((h - ground(a.x + e, a.z)) / e + sx, 1, (h - ground(a.x, a.z + e)) / e + sz).normalize(); if (a.flip) { this.v.set(-Math.sin(a.th), 0, Math.cos(a.th)).multiplyScalar(Math.sin(a.flip)); a.up.multiplyScalar(Math.cos(a.flip)).add(this.v).normalize(); if (a.state === 'dazed') a.pos.y += .32 * a.scale; }
  }
  seat(f, a, here) { // chọn chỗ đứng quanh món: phía có mặt cắt, và ít bạn nhất
    const used = this.ants.filter(b => b !== a && b.target === f && b.goalOf === f).map(b => b.goal), c = f.ph.face && !f.ph.skin ? f.ph.face.map(x => x + rnd(-.3, .3)) : Array.from({ length: 7 }, () => here + f.ry + rnd(-2.2, 2.2)); let best = c[0], bs = -1e9;
    for (const g of c) { const s = Math.min(1.2, ...used.map(u => Math.abs(wrap(u - g)))) - Math.abs(wrap(g - f.ry - here)) * .15; if (s > bs) { bs = s; best = g; } } return best;
  }
  stepFood(f, dt) {
    f.age += dt; if (f.scrap) { if (f.vx || f.vz) this.placeFood(f); }
    { const liq = f.ph.mat === 'liquid', S = liq ? (f.ph.vis > .5 ? 60 : 130) : 260, D = liq ? (f.ph.vis > .5 ? 7 : 5) : 12; if (Math.abs(f.w) + Math.abs(f.wv) > .002) { f.wv += (-S * f.w - D * f.wv) * dt; f.w = Math.max(-.45, Math.min(.45, f.w + f.wv * dt)); f.moved = true; } } // món mềm và lỏng rung lên khi bị chạm
    if (f.state === 'held') { const k = Math.min(1, dt * 14 / Math.sqrt(f.ph.m)); f.x += (f.hx - f.x) * k; f.z += (f.hz - f.z) * k; f.y0 += (1.5 - f.y0) * k; this.placeFood(f); return; }
    if (f.ph.roll && f.state === 'rest') { const v = Math.hypot(f.vx, f.vz); if (v > .06) { f.x += f.vx * dt; f.z += f.vz * dt; const q = Math.exp(-dt * f.ph.roll); f.vx *= q; f.vz *= q; const R = shape(f.id).cy * f.s, ax = new THREE.Vector3(f.vz, 0, -f.vx).normalize().applyAxisAngle(UP, -f.ry); f.o.userData.pivot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, v * dt / R)); f.moved = true; } else f.vx = f.vz = 0; } // món tròn thì lăn
    if (!f.seen && !f.scrap && f.state === 'rest' && f.age > (f.scoutAt ||= 3)) { // món mới: con kiến gần nhất tò mò tới xem
      f.scoutAt = f.age + 6; let b = null, bd = 1e9; for (const a of this.ants) if (a.layer === 'top' && a.state === 'wander') { const d = Math.hypot(a.x - f.x, a.z - f.z); if (d < bd) { bd = d; b = a; } }
      if (b) { b.target = f; b.state = 'approach'; b.ang = rnd(6.28); b.patience = Math.max(b.patience, 20); }
    }
    if (f.state === 'falling') {
      f.vy -= 38 * dt; f.y0 += f.vy * dt; if (f.y0 <= 0) { const hit = -f.vy, m = f.ph.mat; f.y0 = 0; if (hit * f.ph.e > 1.2) { f.vy = hit * f.ph.e; f.y0 = .01; } else { f.vy = 0; f.state = 'rest'; f.uid ||= Math.random(); }
        if (hit > 4) { f.wv -= m === 'liquid' ? 7 : m === 'soft' ? 5 : 0; if (f.ph.crumbs && m !== 'hard') this.crumble(f, 5); if (f.ph.roll && !f.landed && !f.vx) { const a = rnd(6.28), v = f.id === 'marble' ? 4 : 1.8; f.vx = Math.cos(a) * v; f.vz = Math.sin(a) * v; } }
        if (!f.landed) { f.landed = true; this.on('land', f); } else if (hit > 4) this.on('knock', f); }
      this.placeFood(f); return; }
    if (f.d.kind === 'carry' && f.state === 'rest') { f.slots = f.slots.filter(a => a.state === 'grip' && a.target === f); f.slots.forEach((a, i) => a.slot = i); if (f.need > 2 && f.slots.length > 1) { f.nib = (f.nib || 0) + dt * f.slots.length; if (f.nib > 26) { f.nib = 0; f.need--; f.k *= .95; f.moved = true; this.crumble(f, 2); } } if (f.slots.length >= f.need && f.need) this.lift(f); if (f.want === 0 && f.called && f.age > 60) f.called = false; }
    if (f.state === 'moving') {
      const tx = HX + .3, tz = HZ - .2, dx = tx - f.x, dz = tz - f.z, L = Math.hypot(dx, dz); let vx = dx / L, vz = dz / L;
      for (const o of [...this.world.obst, ...this.foods.filter(g => g !== f && g.state !== 'held')]) { const ox = f.x - o.x, oz = f.z - o.z, l = Math.hypot(ox, oz), r = o.r + f.r + 1.2; if (l < r) { const s = (r - l) / r * 2.6; vx += ox / l * s; vz += oz / l * s; } }
      const v = 1 / Math.hypot(vx, vz), sp = (f.need === 1 ? 1.9 : 1.15) * (.7 + .3 * Math.sin(f.age * 3)); f.x += vx * v * sp * dt; f.z += vz * v * sp * dt; f.dir = Math.atan2(vz, vx); f.ry += Math.sin(f.age * 1.3) * .12 * dt; f.liftY = Math.min(.22, (f.liftY || 0) + dt * .4);
      if (L < 2.3) { const k = Math.max(.05, (L - .3) / 2); f.k = (f.k0 ||= f.k) * k; f.liftY = -(1 - k) * .6; }
      if (L < .5) { const n = Math.max(1, Math.round([1, 3, 6][f.size] * (1 - f.eaten / (f.total || 1) * (f.d.kind === 'crumb' ? 1 : 0)) * (f.id === 'cricket' ? 2 : 1))); for (let i = 0; i < n; i++) this.gain(f.d.color, f.d.good); for (const a of f.slots) { a.state = 'home'; a.lay = false; a.target = null; a.lift = 0; } this.on('finished', f); this.remove(f); return; }
      this.placeFood(f);
    }
  }
  separate() { const t = this.ants.filter(a => a.layer === 'top' && !['grip', 'caught', 'flung', 'fight', 'pull'].includes(a.state)); for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const a = t[i], b = t[j], dx = b.x - a.x, dz = b.z - a.z, r = .5 * (a.scale * CASTE[a.caste].size + b.scale * CASTE[b.caste].size) * .62, L2 = dx * dx + dz * dz; if (L2 < r * r && L2 > 1e-5) { const L = Math.sqrt(L2), p = (r - L) * .12; a.x -= dx / L * p; a.z -= dz / L * p; b.x += dx / L * p; b.z += dz / L * p; } else if (L2 < 1.7 && !(a.pause > -3) && !(b.pause > -3) && Math.cos(a.th - b.th) < -.6 && Math.random() < .012) { a.pause = b.pause = .7; } } for (const a of t) if (a.pause <= 0) a.pause -= .016; }

  // ---------- Em bé kiến ----------
  stepBrood(dt) {
    this.queen.layT -= dt; if (this.laying > 0) this.laying -= dt;
    if (this.queen.layT < 0) { this.queen.layT = rnd(22, 34); if (this.sweet > 0 && this.brood.filter(b => b.k === 'egg').length < 14 && this.ants.length < MAX_ANTS) { this.sweet--; this.laying = 2.5; const q = this.queen; this.addBrood('egg', 0, [q.x - Math.cos(q.th) * 3.6, q.y - Math.sin(q.th) * 3.6 - .1]); } }
    const L = { egg: 70, larva: 85, pupa: 65 };
    for (const b of [...this.brood]) { if (b.fresh || b.held) continue; if (b.k === 'larva' && this.protein <= 0) continue; b.t += dt * this.sky.grow; if (b.t < L[b.k]) continue;
      if (b.k === 'pupa') { this.brood.splice(this.brood.indexOf(b), 1); if (this.ants.length < MAX_ANTS) { const a = this.spawn(this.threat > 0 ? (this.threat--, 'soldier') : this.born % 6 === 5 ? 'soldier' : 'worker'); a.x = b.x; a.y = b.y; a.room = b.room; a.wait = 6; a.tint = 0xffe2b8; a.young = 60; this.born++; this.on('born', a); } }
      else { b.k = b.k === 'egg' ? 'larva' : 'pupa'; b.t = 0; if (b.k === 'larva') this.protein--; this.lay(b, b.room); } }
    for (const a of this.ants) if (a.young) { a.young -= dt; if (a.young <= 0) { a.young = 0; a.tint = undefined; } }
    this.brewT -= dt; if (this.brewT < 0) { this.brewT = .05; this.drawBrood(); }
  }
  drawBrood() { const W = this.world.brood; for (const k in W) W[k].count = 0; for (const b of this.brood) { const m = W[b.k], g = b.k === 'larva' ? .8 + b.t * .009 : b.k === 'pupa' ? 1.45 : 1.35; this.e.set(Math.PI / 2, 0, 0); this.q.setFromEuler(this.e); const z = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), b.r + (b.k === 'larva' ? Math.sin(this.time * 1.5 + b.r * 9) * .12 : 0)); this.q.premultiply(z); this.m.compose(this.v.set(b.x, b.y, WALL + (b.held ? .32 : .06)), this.q, this.sc.setScalar(g)); if (m.count < m.instanceMatrix.count) m.setMatrixAt(m.count++, this.m); } for (const k in W) W[k].instanceMatrix.needsUpdate = true; }
  drawStores() { const g = this.world.grain, R = ROOMS.r_store; g.count = Math.min(125, this.stores.length); for (let i = 0; i < g.count; i++) { const row = Math.floor(i / 25), t = (i % 25) / 24, h = Math.abs(Math.sin(i * 78.2)), x = R.x - 3.5 + t * 6.4 + h * .3 - .3, dip = Math.sqrt(Math.max(0, 1 - ((x - R.x) / R.rx) ** 2)); this.e.set(h * 2, h * 5, i); this.m.compose(this.v.set(x, R.y - R.ry * .74 * dip + .1 + row * .34, WALL + .1 + h * .22), this.q.setFromEuler(this.e), this.sc.setScalar(.34 + h * .1)); g.setMatrixAt(i, this.m); g.setColorAt(i, this.cc.set(this.stores[i])); } g.instanceMatrix.needsUpdate = true; if (g.instanceColor) g.instanceColor.needsUpdate = true; }
  stepTrail(dt) { const T = this.trail; let n = 0; for (const d of this.trailDots) { d.t -= dt / 34; } this.trailDots = this.trailDots.filter(d => d.t > 0); if (this.showTrail) for (const d of this.trailDots) { this.m.compose(this.v.set(d.x, ground(d.x, d.z) + .05, d.z), this.q.identity(), this.sc.setScalar(d.hot ? .9 + d.t * 1.7 : .35 + d.t * .75)); T.setMatrixAt(n, this.m); T.setColorAt(n, d.hot ? this.cc.setHSL(.035, 1, .46) : this.cc.setHSL(.86 - .05 * d.t, .75, .62 + .2 * (1 - d.t))); n++; } T.count = n; T.instanceMatrix.needsUpdate = true; if (T.instanceColor) T.instanceColor.needsUpdate = true; }
}
void TANK;
