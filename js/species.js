// Các loài kiến khác để bé so sánh. Mỗi loài dựng từ cùng một khung (đầu, ngực, eo, bụng), đổi tỉ lệ, màu, hàm, gai theo đặc điểm thật.
import * as THREE from '../lib/three.module.min.js';
import { merge, paint, ell, cone, tube, sweep, fuzz } from './ant.js';

// ---------- Nội dung ----------
// mm: [nhỏ nhất, lớn nhất] chiều dài thân kiến thợ hoặc kiến lính. spot: [tên bộ phận đặc biệt vi, en, vị trí trên thân]
export const SPECIES = [
  { id: 's_weaver', vi: 'kiến vàng', en: 'weaver ant', sci: 'Oecophylla smaragdina', mm: [5, 10], where: ['Trên cây, có nhiều ở Việt Nam', 'In trees, common in Vietnam'], spot: ['chân dài bám lá', 'long gripping legs', [.05, .34, .3]],
    f: ['Kiến vàng kéo lá lại gần nhau, rồi dùng tơ của ấu trùng dán thành tổ trên cây.', 'Weaver ants pull leaves together and glue them with silk from their larvae.'] },
  { id: 's_fire', vi: 'kiến lửa', en: 'fire ant', sci: 'Solenopsis', mm: [2, 6], where: ['Trong đất, ở vườn và ruộng', 'In soil, in gardens and fields'], spot: ['ngòi đốt', 'stinger', [-.68, .2, 0]],
    f: ['Kiến lửa đốt rất rát. Khi có lụt, cả đàn bám vào nhau thành một chiếc bè nổi.', 'Fire ants sting. In a flood they hold on to each other and float like a raft.'] },
  { id: 's_ghost', vi: 'kiến ma', en: 'ghost ant', sci: 'Tapinoma melanocephalum', mm: [1.3, 2], where: ['Hay ở trong nhà, gần đồ ngọt', 'Often indoors, near sweet things'], spot: ['bụng gần như trong suốt', 'see-through belly', [-.42, .34, 0]],
    f: ['Kiến ma bé xíu, đầu thì đen mà bụng và chân nhạt màu, nên rất khó nhìn thấy.', 'The ghost ant is tiny, with a dark head and a pale belly, so it is hard to see.'] },
  { id: 's_carpenter', vi: 'kiến thợ mộc', en: 'carpenter ant', sci: 'Camponotus', mm: [6, 13], where: ['Trong gỗ và thân cây', 'In wood and tree trunks'], spot: ['lưng cong tròn', 'smooth round back', [.05, .33, 0]],
    f: ['Kiến thợ mộc khoét gỗ để làm tổ, nhưng không ăn gỗ.', 'Carpenter ants dig their nests in wood, but they do not eat it.'] },
  { id: 's_trapjaw', vi: 'kiến hàm bẫy', en: 'trap-jaw ant', sci: 'Odontomachus', mm: [8, 14], where: ['Rừng nhiệt đới', 'Tropical forests'], spot: ['hàm bẫy', 'trap jaws', [.66, .2, .28]],
    f: ['Hàm của loài này sập lại nhanh hơn một cái chớp mắt rất nhiều.', 'Its jaws snap shut much faster than you can blink.'] },
  { id: 's_leafcutter', vi: 'kiến cắt lá', en: 'leafcutter ant', sci: 'Atta', mm: [2, 14], where: ['Trung Mỹ và Nam Mỹ', 'Central and South America'], spot: ['mảnh lá', 'piece of leaf', [.5, .62, 0]],
    f: ['Kiến cắt lá không ăn lá. Kiến dùng lá để trồng nấm, rồi ăn nấm.', 'Leafcutter ants do not eat the leaves. They use them to grow fungus, and eat that.'] },
  { id: 's_honeypot', vi: 'kiến mật', en: 'honeypot ant', sci: 'Myrmecocystus', mm: [8, 14], where: ['Sa mạc Bắc Mỹ', 'North American deserts'], spot: ['bụng chứa mật', 'honey belly', [-.62, .55, 0]],
    f: ['Có những con kiến mật chứa mật căng tròn trong bụng, để dành cho cả đàn.', 'Some honeypot ants fill up with sweet juice and keep it for the whole colony.'] },
  { id: 's_army', vi: 'kiến quân đội', en: 'army ant', sci: 'Eciton burchellii', mm: [3, 12], where: ['Rừng Trung Mỹ và Nam Mỹ', 'Forests of Central and South America'], spot: ['hàm cong như móc câu', 'hook-shaped jaws', [.78, .16, .1]],
    f: ['Kiến quân đội không đào tổ. Cả đàn móc chân vào nhau thành một cái tổ sống.', 'Army ants do not dig a nest. They hook their legs together and make a living nest.'] },
  { id: 's_silver', vi: 'kiến bạc sa mạc', en: 'silver ant', sci: 'Cataglyphis bombycina', mm: [4.6, 8.3], where: ['Sa mạc Sahara', 'The Sahara desert'], spot: ['lông bạc', 'silver hairs', [-.42, .36, 0]],
    f: ['Lông bạc giúp kiến chịu được cát nóng. Đây là loài kiến chạy nhanh nhất.', 'Silver hairs protect it from hot sand. It is the fastest ant of all.'] },
  { id: 's_turtle', vi: 'kiến rùa', en: 'turtle ant', sci: 'Cephalotes', mm: [3, 8], where: ['Trên cây ở châu Mỹ', 'In trees in the Americas'], spot: ['đầu dẹt như nắp', 'lid-shaped head', [.32, .36, 0]],
    f: ['Kiến lính của loài này có cái đầu dẹt như cái nắp, dùng để bịt kín cửa tổ.', 'Its soldiers have a flat head like a lid, and use it to close the nest door.'] },
  { id: 's_bullet', vi: 'kiến đạn', en: 'bullet ant', sci: 'Paraponera clavata', mm: [18, 30], where: ['Rừng mưa Trung và Nam Mỹ', 'Rainforests of Central and South America'], spot: ['ngòi đốt', 'stinger', [-.76, .2, 0]],
    f: ['Kiến đạn to bằng đốt ngón tay của bé, và đốt đau nhất trong các loài kiến.', 'The bullet ant is as long as part of your finger, and its sting hurts the most.'] },
  { id: 's_rove', vi: 'kiến ba khoang', en: 'rove beetle', sci: 'Paederus fuscipes', mm: [7, 10], fake: true, where: ['Ruộng, vườn, hay bay vào nhà theo ánh đèn', 'Fields and gardens, flies to lights'], spot: ['cánh cứng rất ngắn', 'short wing covers', [-.05, .28, 0]],
    f: ['Đây không phải là kiến, mà là một con bọ cánh cứng có độc. Bé đừng chạm vào, hãy gọi bố mẹ nhé!', 'This is not an ant. It is a beetle with poison. Do not touch it, call a grown-up!'] }
];
export const speciesOf = Object.fromEntries(SPECIES.map(s => [s.id, s]));

// ---------- Hình dạng ----------
const HEAD = { // mặt cắt đầu, trước ra sau: [dọc, cao, nửa cao, nửa rộng] tính theo cỡ đầu
  norm: [[1.02, -.10, .10, .22], [.95, -.08, .26, .42], [.78, -.04, .44, .62], [.45, 0, .62, .78], [.05, .02, .74, .87], [-.38, .04, .77, .90], [-.75, .04, .68, .82], [-1.0, .02, .46, .60], [-1.12, 0, .16, .24]],
  tri: [[1.02, -.10, .10, .22], [.95, -.08, .26, .40], [.75, -.04, .44, .56], [.42, 0, .60, .72], [0, .03, .72, .90], [-.42, .05, .75, 1.04], [-.78, .05, .66, 1.02], [-1.02, .03, .44, .80], [-1.14, 0, .16, .34]],
  square: [[1.04, -.10, .10, .30], [.97, -.08, .28, .58], [.80, -.04, .48, .78], [.45, 0, .64, .88], [0, .02, .74, .92], [-.45, .04, .76, .93], [-.82, .04, .66, .88], [-1.04, .02, .44, .68], [-1.14, 0, .15, .28]],
  long: [[1.22, -.10, .10, .24], [1.14, -.07, .30, .46], [.86, -.02, .46, .68], [.45, .03, .56, .84], [.05, .05, .58, .78], [-.45, .05, .55, .64], [-.95, .04, .50, .60], [-1.32, .02, .34, .46], [-1.45, 0, .12, .20]],
  disk: [[1.10, .10, .06, .62], [1.02, .14, .16, .88], [.72, .22, .24, 1.12], [.25, .28, .30, 1.24], [-.25, .30, .34, 1.26], [-.65, .26, .38, 1.12], [-.92, .18, .36, .84], [-1.08, .08, .26, .54], [-1.18, 0, .10, .24]]
};
const T1 = [[.235, .20, .02, .02], [.212, .197, .034, .033], [.180, .196, .060, .056], [.130, .194, .078, .072], [.075, .184, .070, .062], [.025, .168, .050, .046], [-.030, .168, .056, .050], [-.080, .160, .050, .046], [-.112, .148, .022, .024], [-.136, .150, .013, .016], [-.158, .182, .055, .032], [-.178, .166, .028, .026], [-.198, .156, .014, .017], [-.222, .160, .012, .012]]; // eo một đốt
const T2 = [[.235, .20, .02, .02], [.212, .197, .034, .034], [.178, .194, .058, .058], [.125, .190, .080, .076], [.075, .182, .074, .068], [.030, .168, .055, .050], [-.015, .163, .053, .048], [-.055, .163, .055, .050], [-.088, .156, .044, .044], [-.108, .148, .020, .022], [-.124, .150, .013, .015], [-.146, .172, .040, .028], [-.163, .158, .021, .019], [-.176, .154, .016, .018], [-.200, .163, .043, .045], [-.224, .165, .030, .034], [-.240, .17, .012, .012]]; // eo hai đốt
const PLAIN = { nodes: 1, slim: 1, long: 1, head: 'norm', r: .118, jaw: 'tri', eye: .2, notch: .1, nod: .22, g: [.42, .15], leg: 1, legR: 1, hair: 1, size: 1 };
const SHAPE = {
  s_weaver: { slim: .78, long: 1.14, head: 'tri', r: .112, eye: .25, g: [.34, .118], leg: 1.32, legR: .82, hair: .3, col: { body: 0xd9822b, dark: 0xb0581a, gaster: 0xd08a36, gdark: 0xa85c1c, leg: 0xd9903c, ant: 0xc87a2c } },
  s_fire: { nodes: 2, slim: .94, r: .120, eye: .14, g: [.42, .15], sting: true, col: { body: 0xa8361a, dark: 0x6a1a0c, gaster: 0x3a120c, gdark: 0x1e0906, leg: 0xb84a22 } },
  s_ghost: { slim: .86, r: .105, eye: .24, g: [.36, .125], leg: 1.02, legR: .85, hair: .1, col: { head: 0x3a2418, body: 0x5a3c28, dark: 0x2e1c12, gaster: 0xf0dfb4, gdark: 0xe2c98e, leg: 0xf3e6c4, ant: 0xe9d8b0 } },
  s_carpenter: { slim: 1.06, long: 1.04, head: 'square', r: .136, eye: .17, notch: .12, arch: .022, g: [.52, .185], leg: 1.1, hair: .8, col: { body: 0x231c1a, dark: 0x0b0807, gaster: 0x17110f, gdark: 0x070505, leg: 0x33211a, hair: 0xb9a184 } },
  s_trapjaw: { slim: .86, long: 1.12, head: 'long', r: .130, jaw: 'trap', eye: .17, notch: .34, nod: .06, g: [.44, .135], spire: .05, sting: true, leg: 1.22, legR: .85, hair: .5, col: { body: 0x6b2c17, dark: 0x2e100a, gaster: 0x241110, gdark: 0x100707, leg: 0xb5652c } },
  s_leafcutter: { nodes: 2, head: 'tri', r: .165, notch: .36, nod: .28, eye: .11, slim: 1.05, g: [.31, .135], spines: [[.13, .25, .05, .02, .10, .05], [.02, .215, .035, -.02, .085, .04], [-.07, .20, .032, -.075, .085, .035]], leg: 1.28, dull: true, leaf: true, hair: .4, col: { body: 0x8a4420, dark: 0x4a2010, gaster: 0x7a3b1c, gdark: 0x4f2410, leg: 0x94512a } },
  s_honeypot: { head: 'square', r: .112, eye: .2, slim: .88, globe: 1, g: [.66, .33], leg: 1.08, legR: .9, hair: .4, col: { body: 0xb9772e, dark: 0x75431a, gaster: 0xe59a1c, gdark: 0x5a3412, leg: 0xc88a3e } },
  s_army: { nodes: 2, head: 'square', r: .185, nod: .16, notch: .26, jaw: 'hook', eye: .05, slim: .98, long: 1.08, g: [.42, .135], leg: 1.34, legR: .95, hair: .6, col: { head: 0xe0b064, body: 0x9a4a20, dark: 0x5e2812, gaster: 0x6b2e16, gdark: 0x40180c, leg: 0x7a3a1c, ant: 0x9a5226 } },
  s_silver: { slim: .84, long: 1.06, r: .116, eye: .25, g: [.38, .145], leg: 1.52, legR: .78, hair: 3.4, up: .28, col: { body: 0x9a938c, dark: 0x4e4844, gaster: 0xbdb9b4, gdark: 0x7c7772, leg: 0x7d5f4c, hair: 0xf4f6f8 } },
  s_turtle: { nodes: 2, head: 'disk', r: .175, nod: .02, notch: .1, eye: .12, slim: 1.1, flat: 1.45, jaw: 'small', g: [.40, .20], gflat: .72, wings: true, leg: .82, legR: 1.12, hair: .1, col: { body: 0x2c2422, dark: 0x0f0b0a, gaster: 0x1d1614, gdark: 0x0b0807, leg: 0x3a2a24 } },
  s_bullet: { r: .150, head: 'square', eye: .17, slim: 1.12, long: 1.08, jaw: 'tri', tall: true, g: [.52, .165], sting: true, leg: 1.2, legR: 1.15, hair: 1.5, spines: [[.17, .245, .045, .02, .045, .03]], waistband: true, col: { body: 0x33191a, dark: 0x120808, gaster: 0x2a1514, gdark: 0x0f0707, leg: 0x3c1f1a, hair: 0xc9974f } }
};
function headOf(s, S, hi, L) {
  const c = s.col, r = s.r, h = { x: .235 + r * .55, y: .205 + r * .05 + (s.head === 'disk' ? -.02 : 0) }, dk = new THREE.Color(c.dark), base = c.head ?? c.body, m = r / .118;
  const turn = q => { const x = q[0] - h.x, y = q[1] - h.y, C = Math.cos(s.nod), Z = Math.sin(s.nod); q[0] = h.x + x * C + y * Z; q[1] = h.y - x * Z + y * C; return q; };
  const at = (u, v, w) => turn([h.x + u * r, h.y + v * r, w * r]);
  const bend = q => { const u = (q[0] - h.x) / r, k = Math.max(0, -u - .15); q[0] += r * s.notch * k * Math.exp(-((q[2] / r / .32) ** 2)); if (s.notch > .2 && q[1] > h.y) q[1] -= r * .08 * Math.exp(-((q[2] / r / .13) ** 2)) * Math.min(1, k * 2.2); turn(q); };
  const g = sweep(HEAD[s.head].map(([u, v, a, w]) => [h.x + u * r, h.y + v * r, a * r, w * r]), S + (S % 2) + (hi ? 8 : 2), hi ? 7 : 3, base, bend, (k, x, y, z) => { const n = Math.sin(x * 61 + z * 23) * Math.sin(y * 47 + x * 19) * .5 + .5; k.lerp(dk, .06 + .16 * n + (x < h.x ? Math.min(.3, (h.x - x) / r * .28) : 0)); }); L.push(g);
  const disk = s.head === 'disk', ew = { long: .82, tri: .80, square: .86, norm: .80, disk: 1.02 }[s.head];
  for (const z of [1, -1]) {
    const [ex, ey, ez] = disk ? at(-.55, .02, z * ew) : at(s.head === 'long' ? .5 : .18, s.head === 'square' ? .3 : .2, z * ew); L.push(paint(ell(ex, ey, ez, r * s.eye, r * s.eye * .95, r * s.eye * .55, 0x1c1a1b, hi ? 28 : 8), 0x1c1a1b, (k, x, y) => { if (hi) k.lerp(new THREE.Color(0x77716e), .22 + .3 * Math.sin((x + y * .5) / r * 150) * Math.sin(y / r * 150)); }));
    if (s.jaw === 'trap') { // hàm dài mở ngang, đầu hàm có răng quặp vào
      const p0 = at(1.04, -.18, z * .22), p1 = at(1.22, -.18, z * .85), p2 = at(1.34, -.18, z * 1.75), p3 = at(1.50, -.20, z * 2.2); L.push(tube([p0, p1, p2, p3], .021 * m, .015 * m, c.dark, hi ? 18 : 8, hi ? 12 : 6), tube([p2, at(1.44, -.19, z * 1.98), p3], .02 * m, .02 * m, c.body, 6, hi ? 10 : 5), cone(p3, at(1.86, -.22, z * 2.08), .016 * m, 0x160a06, hi ? 8 : 4), cone(at(1.46, -.20, z * 2.08), at(1.72, -.22, z * 1.94), .012 * m, 0x160a06, hi ? 8 : 4));
      for (let k = 0; k < 7; k++) L.push(cone(at(1.26 + k * .018, -.18, z * (.9 + k * .13)), at(1.36 + k * .018, -.19, z * (.89 + k * .13)), .006 * m, 0x160a06, 4));
    } else if (s.jaw === 'hook') { const P = [[.86, -.2, .5], [1.25, -.26, .92], [1.75, -.34, .98], [2.2, -.42, .62], [2.42, -.46, .14]].map(([u, v, w]) => at(u, v, z * w)); L.push(tube(P, .036 * m, .004 * m, 0x7a3a16, hi ? 26 : 10, hi ? 12 : 6)); paint(L[L.length - 1], 0x9a5320, (k, x) => k.lerp(new THREE.Color(0x1c0a06), Math.min(.95, Math.max(0, (x - P[0][0]) / (P[4][0] - P[0][0]) * 1.3)))); }
    else { const q = s.jaw === 'small' ? .55 : 1, P = [[.80, -.22, .44], [.80 + .38 * q, -.34, .56], [.80 + .72 * q, -.46, .34], [.80 + .82 * q, -.52, .05]].map(([u, v, w]) => at(u, v, z * w)), k0 = s.head === 'disk' ? .7 : 1; L.push(tube(P, .034 * m * k0, .008 * m, base, hi ? 18 : 8, hi ? 12 : 6)); paint(L[L.length - 1], base, (k, x) => k.lerp(dk, Math.min(.95, .25 + Math.max(0, (x - P[0][0]) / (P[3][0] - P[0][0]))))); if (q === 1) for (let i = 0; i < 4; i++) L.push(cone(at(1.18 + i * .11, -.36 - i * .04, z * (.44 - i * .10)), at(1.16 + i * .12, -.38 - i * .04, z * (.22 - i * .06)), .010 * m, 0x0c0806, hi ? 8 : 4)); }
  }
  if (!disk) { const [x, y] = at(.92, -.16, 0); L.push(ell(x, y, 0, r * .16, r * .20, r * .36, c.leg, hi ? 18 : 8)); }
  if (s.leaf) for (const z of [1, -1]) L.push(cone(at(-.72, .45, z * .72), at(-1.0, .95, z * .9), .012, c.dark, 8));
  return { g, at, h, ant: at(disk ? .62 : .66, disk ? .05 : .42, disk ? .95 : .40) };
}
function gaster(s, seg, hi) {
  const [len, rad] = s.g, c = s.col, pts = [], N = Math.max(20, seg * 2), edge = s.globe ? [.2, .42, .64, .82] : [.42, .62, .78, .90], dk = new THREE.Color(c.gdark), lite = new THREE.Color(c.gaster).lerp(new THREE.Color(0xffe2b0), .35);
  for (let i = 0; i <= N; i++) { const t = i / N; let r = s.globe ? Math.sin(Math.PI * Math.pow(t, .9)) ** .55 * rad : Math.pow(Math.sin(Math.PI * Math.pow(t, .66)), .72) * rad; if (!s.globe) for (const e of edge) { const d = t - e; if (d > 0 && d < .05) r *= 1 - .05 * (1 - d / .05); } pts.push(new THREE.Vector2(i === 0 || i === N ? .0005 : Math.max(r, .0005), t * len)); }
  const g = new THREE.LatheGeometry(pts, seg * 2); g.rotateZ(Math.PI / 2); if (s.gflat) g.scale(1, s.gflat, 1); if (s.globe) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.min(1, -p.getX(i) / len * 4) * (rad - .13)); g.computeVertexNormals(); }
  const cy = s.globe ? rad - .13 : 0;
  paint(g, c.gaster, (k, x, y, z) => { const t = -x / len, v = (y - cy) / rad; if (s.globe) { let plate = 0; for (const e of edge) { const d = Math.abs(t - e) / .045, w = Math.abs(z) / (rad * .62); if (d < 1 && w < 1 && v > 0) plate = Math.max(plate, 1 - Math.max(d, w) ** 6); } k.lerp(new THREE.Color(0xffc95a), Math.max(0, v) * .35); k.lerp(new THREE.Color(0xb8620c), Math.max(0, -v) * .5); k.lerp(dk, plate * .9); if (t < .04) k.lerp(dk, .8); return; }
    k.lerp(dk, .25 + .35 * Math.max(0, v)); for (const e of edge) { const d = Math.abs(t - e); if (d < .018) k.lerp(lite, .45); } });
  const L = [g]; if (s.sting) L.push(cone([-len * .985, 0, 0], [-len - .085, -.012, 0], .011, 0x2a120a, 8)); if (s.hair && !s.globe) L.push(...fuzz(g, Math.round((hi ? 110 : 20) * s.hair), .046 * (s.hair > 2 ? .8 : 1), (hi ? .0014 : .0026) * (s.hair > 2 ? 1.5 : 1), x => -x / len > .08 && -x / len < .95, c.hair)); return merge(L);
}
function rove(seg) { // kiến ba khoang: thân dài ba khoang màu cam và đen, cánh cứng ngắn, bụng nhiều đốt
  const hi = seg > 16, OR = 0xe06a1c, BK = 0x16181f, L = [], S = seg;
  L.push(ell(.36, .17, 0, .088, .062, .088, BK, S), ell(.285, .165, 0, .03, .034, .036, OR, 10));
  L.push(ell(.185, .175, 0, .105, .066, .082, OR, S)); for (const z of [1, -1]) { const e = ell(-.02, .185, z * .052, .145, .066, .064, 0x1d3f63, S); L.push(paint(e, 0x1b3c60, (c, x, y, w) => c.multiplyScalar(.8 + .4 * Math.abs(Math.sin(x * 150) * Math.sin(w * 160))))); L.push(ell(.40, .185, z * .076, .028, .028, .016, 0x08080a, 14), tube([[.42, .15, z * .035], [.47, .135, z * .045], [.49, .13, z * .005]], .012, .003, 0x7a3a14, 8, 6), cone([.43, .13, z * .05], [.50, .10, z * .07], .008, 0x4a2a16, 6)); }
  L.push(ell(-.02, .145, 0, .13, .045, .07, BK, S)); L.push(...fuzz(L[2], hi ? 24 : 0, .04, .0011, null, 0x3a2a20));
  const len = .52, pts = [], N = 60; for (let i = 0; i <= N; i++) { const t = i / N, seg6 = (t * 6) % 1; let r = (.066 + .012 * Math.sin(t * 3.0)) * Math.min(1, (1 - t) * 5) ** .6 * (1 - .10 * (seg6 < .12 ? 1 - seg6 / .12 : 0)); if (i === 0 || i === N) r = .0005; pts.push(new THREE.Vector2(Math.max(.0005, r), t * len)); }
  const g = new THREE.LatheGeometry(pts, S * 2); g.rotateZ(Math.PI / 2); g.scale(1, .8, 1.1); paint(g, OR, (c, x) => { const t = -x / len; if (t > .69) c.set(BK); else if (((t * 6) % 1) < .06) c.multiplyScalar(.7); }); const G = [g]; for (const z of [1, -1]) G.push(cone([-len + .02, 0, z * .025], [-len - .06, .01, z * .05], .009, BK, 6)); G.push(...fuzz(g, hi ? 50 : 0, .03, .001, null, 0x3a2a20));
  return { body: merge(L), gaster: merge(G), fit: { gaster: [-.13, .165], ant: [.43, .175, .05], hip: .92, size: 1 }, leg: .84, legR: .9, legCol: 0xc2601e, antCol: 0x8a4a1c };
}
/** Dựng hình một loài. seg: độ mịn. */
export function makeSpecies(id, seg) {
  if (id === 's_rove') return rove(seg); const s = { ...PLAIN, ...SHAPE[id] }, c = s.col, hi = seg > 16, S = seg, L = [], dk = new THREE.Color(c.dark), bd = c.body;
  const shade = (k, x, y, z) => { const n = Math.sin(x * 61 + z * 23) * Math.sin(y * 47 + x * 19) * .5 + .5; k.lerp(dk, .08 + .22 * n); if (y < .15) k.lerp(new THREE.Color(c.leg), Math.min(.4, (.15 - y) * 6)); if (s.waistband && x < -.11) k.lerp(new THREE.Color(0x4a2820), .4); };
  const K = (s.nodes === 1 ? T1 : T2).map(([x, y, a, b], i, all) => { const waist = x < -.1, f = i === 0 || i === all.length - 1 ? 1 : s.slim * (s.tall && x < -.14 && x > -.19 ? 1.35 : 1); return [x * s.long, y + (s.arch && !waist ? s.arch * Math.max(0, 1 - ((x - .06) / .16) ** 2) : 0) + (s.spire && x < -.15 && x > -.165 ? s.spire * .5 : 0), (a + (s.spire && x < -.15 && x > -.165 ? s.spire * .5 : 0)) * f * (s.flat ? .84 : 1), b * f * (s.flat && !waist ? s.flat : 1)]; });
  const trunk = sweep(K, S + (S % 2), hi ? 7 : 3, bd, null, shade); L.push(trunk);
  if (s.spire) L.push(cone([-.158 * s.long, .235, 0], [-.170 * s.long, .315, 0], .016, c.dark, hi ? 10 : 5));
  for (const z of [1, -1]) { for (const [x, y, w, dx, dy, dz] of s.spines || []) L.push(cone([x, y, z * w], [x + dx, y + dy, z * (w + dz)], .014, c.dark, hi ? 10 : 5)); if (s.wings) for (const x of [.16, .08, -.03]) L.push(cone([x, .19, z * .085], [x - .01, .195, z * .165], .022, c.dark, hi ? 10 : 5)); for (const x of [.115, .04, -.045]) L.push(ell(x, .125, z * .050, .036, .050, .030, c.leg, hi ? 14 : 8, .15)); }
  const H = headOf(s, S, hi, L); if (s.hair) L.push(...fuzz(H.g, Math.round((hi ? 80 : 12) * s.hair), .034, hi ? .0011 : .002, (x, y) => y > H.h.y - s.r * .3, c.hair), ...fuzz(trunk, Math.round((hi ? 60 : 10) * s.hair), .034, (hi ? .0011 : .002) * (s.hair > 2 ? 1.5 : 1), (x, y) => y > .16, c.hair));
  if (s.leaf && hi) { // mảnh lá vừa cắt, giơ cao như lá cờ
    const n = 22, g = new THREE.PlaneGeometry(1, 1, n, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + .5, w = Math.sqrt(Math.max(0, 1 - ((v - .5) * 2) ** 2)) ** .55 * (.30 + .03 * Math.sin(v * 15)), x = .60 + u * w * .62 - v * .12; p.setXYZ(i, x, .13 + v * .50, .03 + .05 * Math.sin(u * 2.2) + .05 * v * v); } g.computeVertexNormals(); const b = g.clone(); b.index.array.reverse(); { const q = b.attributes.normal; for (let i = 0; i < q.count; i++) q.setXYZ(i, -q.getX(i), -q.getY(i), -q.getZ(i)); }
    for (const f of [g, b]) L.push(paint(f, 0x4f9a35, (k, x, y) => { const m = Math.abs(x - .60 + (y - .13) / .50 * .12), v = Math.abs(((y * 13 + m * 7) % 1) - .5); if (m < .010) k.set(0xa9d27a); else if (v < .05) k.lerp(new THREE.Color(0x9ccb70), .6); else k.multiplyScalar(.88 + .2 * Math.sin(x * 40) * Math.sin(y * 37)); })); }
  const end = K[K.length - 1];
  return { body: merge(L), gaster: gaster(s, seg, hi), fit: { gaster: [end[0] + .012, end[1]], ant: H.ant, hip: 1, size: 1 }, leg: s.leg, legR: s.legR, legCol: c.leg, antCol: c.ant, tilt: s.up || 0 };
}
/** Độ to vừa khung soi cho mỗi loài, tính theo chiều dài thân. */
export const labFit = made => { made.body.computeBoundingBox(); made.gaster.computeBoundingBox(); return Math.min(1.42, 1.78 / (made.body.boundingBox.max.x - made.gaster.boundingBox.min.x - made.fit.gaster[0])); };
