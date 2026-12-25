// Màn Thời tiết, phần hình: ánh sáng, bầu trời, mưa và vũng nước, nước chảy vào tổ, gió, sương lạnh, cầu vồng, kiến có cánh.
// Đàn kiến phản ứng thế nào nằm ở sim.js (bảng SKY). Lời kể nằm ở tale.js (bảng SKIES). Thứ tự kể nằm ở makeForecast cuối tệp này.
import * as THREE from '../lib/three.module.min.js';
import { NODES, ROOMS, ground, PITS, DOOR, WALL, TANK } from './world.js';
import { newAnt, CASTE, STRIDE } from './ant.js';
import { SKIES, SKY_SAY } from './tale.js';
import { el, pic } from './learn.js';
import * as A from './audio.js';

const rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const NOISE = `float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }`;
const OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

/* Mỗi kiểu trời là một bộ số, app đổi dần từ bộ này sang bộ kia.
   sun, hemi: màu rồi độ sáng. env: ánh trời hắt lại. expo: cả cảnh sáng hay tối. land: đất sáng hay sẫm. gloss: đất nhám (1) hay ướt bóng (gần 0). back: màu khu vườn phía sau, số cuối là độ tươi.
   high, low: lớp không khí phủ phía trên và phía dưới khung hình. glow: quầng nắng. top, deep: đất tầng trên và tầng sâu ấm hay lạnh. damp: đất ướt. */
const LOOK = {
  calm: { sun: [1, .871, .644, 2.6], hemi: [.823, .922, 1, .75], env: [.55], expo: [1.02], land: [1, 1, 1], gloss: [.97], back: [1, 1, 1, 1], high: [1, 1, 1, 0], low: [1, 1, 1, 0], glow: [0], top: [1, .9, .6, 0], deep: [.6, .8, 1, 0], damp: [0] },
  w_sun: { sun: [1, .86, .6, 2.9], hemi: [.84, .93, 1, .78], env: [.55], expo: [1.02], land: [1, .98, .92], gloss: [.97], back: [1.1, 1.08, .97, 1.2], high: [1, .86, .5, .05], low: [1, .9, .6, 0], glow: [.34], top: [1.6, .74, .26, .55], deep: [.6, .8, 1.15, .22], damp: [0] },
  w_hot: { sun: [1, .74, .4, 3.9], hemi: [1, .86, .66, .5], env: [.4], expo: [1.04], land: [1.1, .92, .7], gloss: [1], back: [1.3, .98, .6, .85], high: [1, .55, .14, .2], low: [1, .62, .22, .1], glow: [.6], top: [1.9, .36, .1, .85], deep: [.4, .72, 1.25, .56], damp: [0] },
  w_rain: { sun: [.75, .86, 1, .75], hemi: [.74, .86, 1, .8], env: [.44], expo: [.8], land: [.46, .43, .43], gloss: [.36], back: [.62, .72, .86, .35], high: [.2, .28, .4, .24], low: [.3, .4, .5, .04], glow: [0], top: [.7, .85, 1, 0], deep: [.6, .8, 1, 0], damp: [1] },
  w_after: { sun: [1, .88, .66, 2.5], hemi: [.84, .95, 1, .85], env: [.58], expo: [1], land: [.68, .64, .61], gloss: [.5], back: [1.03, 1.1, 1.07, 1.16], high: [.6, .82, 1, .04], low: [1, 1, 1, 0], glow: [.16], top: [.7, .85, 1, 0], deep: [.6, .8, 1, 0], damp: [.8] },
  w_wind: { sun: [.96, .92, .84, 1.8], hemi: [.82, .9, 1, .8], env: [.5], expo: [.96], land: [.9, .87, .84], gloss: [1], back: [.8, .85, .9, .7], high: [.6, .64, .68, .14], low: [.8, .68, .5, .1], glow: [0], top: [.7, .85, 1, 0], deep: [.6, .8, 1, 0], damp: [0] },
  w_cold: { sun: [.7, .84, 1, 1.25], hemi: [.7, .85, 1, .95], env: [.5], expo: [.98], land: [.84, .96, 1.14], gloss: [.8], back: [.64, .78, 1, .4], high: [.7, .84, 1, .16], low: [.86, .94, 1, .12], glow: [0], top: [.5, .79, 1.32, .66], deep: [1.55, .7, .22, .5], damp: [0] }
};

export function makeWeather({ scene, W, colony, renderer, cam, low }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const u = { t: { value: 0 }, asp: { value: 1 }, rain: { value: 0 }, run: { value: 0 }, gust: { value: 0 }, cold: { value: 0 }, veil: { value: 0 }, haze: { value: 0 }, level: { value: -.6 }, head: { value: -1 }, tail: { value: -1 }, bow: { value: 0 }, };
  const cur = structuredClone(LOOK.calm), X = { root, id: null, step: null, t: 0, ready: false }; let nestK = 0, soaked = 0, cut = 9, after = null;
  const shader = (o, uni, vs, fs) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...o, uniforms: uni, vertexShader: vs, fragmentShader: fs });
  const put = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; root.add(o); return o; };
  const many = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; root.add(o); return o; };
  /** n tấm nhỏ giống nhau, mỗi tấm mang bốn số riêng (seed); chuyển động tính trong shader nên không tốn sức máy. */
  const swarm = (n, seed, m, seg = 1, order = 3) => { const b = new THREE.PlaneGeometry(1, 1, 1, seg), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); b.translate(0, .5, 0); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); for (let i = 0; i < n; i++) a.set(seed(i), i * 4); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const o = put(g, m, order); o.all = n; return o; };
  const RIGHT = 'vec3 cr = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])), cu = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]));';
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();

  // ---------- Khu vườn phía sau và lớp không khí phía trước ----------
  const full = new THREE.PlaneGeometry(2, 2), FULL = z => `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, ${z}, 1.); }`;
  const uB = { map: { value: scene.background }, uvT: { value: new THREE.Matrix3() }, back: { value: new THREE.Vector4() }, glow: { value: 0 } }, uA = { high: { value: new THREE.Vector4() }, low: { value: new THREE.Vector4() }, glow: uB.glow, back: uB.back };
  put(full, shader({ transparent: false, depthTest: false, toneMapped: false }, { ...uB, ...u }, FULL('1.'), `uniform sampler2D map; uniform mat3 uvT; uniform vec4 back; uniform float t, asp, rain, haze, glow; varying vec2 vUv; ${NOISE}
    void main(){ vec2 p = vUv; p.x += haze * .0035 * sin(p.y * 80. - t * 5.) * vn(vec2(p.x * 9., p.y * 6. - t)); vec3 c = texture2D(map, (uvT * vec3(p, 1.)).xy).rgb; c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, back.a) * back.rgb;
      vec2 r = vec2((vUv.x * asp - vUv.y * .05) * 60., vUv.y * 2.2 + t * 2.4); float k = floor(r.x), ph = h2(vec2(k, 1.)) * 9., y = fract(r.y + ph), on = step(.6, h2(vec2(k, floor(r.y + ph))));
      c += rain * .07 * on * smoothstep(0., .3, y) * smoothstep(.55, .3, y) * smoothstep(.5, .1, abs(fract(r.x) - .5));
      c += glow * vec3(1., .8, .45) * pow(max(0., 1. - distance(vec2(vUv.x * asp, vUv.y), vec2(.14 * asp, 1.04)) / 1.15), 2.4); gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
    }`), -20);
  put(full, shader({ depthTest: false, toneMapped: false }, { ...uA, ...u }, FULL('0.'), `uniform vec4 high, low, back; uniform float glow, asp, t, veil; varying vec2 vUv;
    void main(){ vec4 a = mix(low, high, smoothstep(.05, .95, vUv.y)); vec2 p = vec2(vUv.x * asp, vUv.y), o = vec2(.10 * asp, 1.12); float d = distance(p, o), ang = atan(p.y - o.y, p.x - o.x);
      float g = glow * .42 * pow(max(0., 1. - d / 1.5), 1.6) * (.82 + .18 * sin(ang * 23. + t * .25) * sin(ang * 11. - t * .17)); float o2 = 1. - (1. - a.a) * (1. - g); gl_FragColor = mix(vec4((a.rgb * a.a * (1. - g) + vec3(1., .88, .56) * g) / max(o2, 1e-4), o2), vec4(min(vec3(1.), .45 + .55 * back.rgb), 1.), veil);
#include <colorspace_fragment>
    }`), 60);

  // ---------- Mưa ----------
  const X0 = TANK.w - .4, Z0 = TANK.zb + .3, Z1 = TANK.zf - .3, wet = new THREE.Color(.82, .92, 1);
  const rain = swarm(520, () => [rnd(-X0, X0), rnd(Z0, Z1), Math.random(), Math.random()], shader({}, { ...u }, `attribute vec4 seed; uniform float t; varying vec2 vUv; varying float vA;
    void main(){ ${RIGHT} float H = 18., f = fract(seed.z + t * (20. + seed.w * 7.) / H), y = H * (1. - f) - .5, L = 1.2 + seed.w; vec3 p = vec3(seed.x + (H - y) * .05, y, seed.y) + cr * position.x * (.035 + .035 * seed.w) + vec3(-.05, 1., 0.) * position.y * L; vA = smoothstep(0., 3., H - y); vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    `uniform float rain; varying vec2 vUv; varying float vA; void main(){ float x = abs(vUv.x - .5) * 2.; gl_FragColor = vec4(.8, .9, 1., rain * vA * .5 * (1. - x * x) * smoothstep(0., .25, vUv.y) * smoothstep(1., .35, vUv.y));\n${OUT}\n}`));
  // vòng nước loang, giọt to bằng con kiến, và nước bắn lên
  const ringM = many(new THREE.RingGeometry(.85, 1, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 130), rings = [];
  const bead = shader({}, {}, 'varying vec3 vN; void main(){ vN = mat3(viewMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', // giọt nước: giữa trong, viền sáng, một đốm nắng ở góc trên
    `varying vec3 vN; void main(){ vec3 n = normalize(vN); float f = 1. - abs(n.z), spot = smoothstep(.87, .94, dot(n, normalize(vec3(-.5, .62, .62)))), low = smoothstep(.25, 1., dot(n, normalize(vec3(.4, -.72, .42)))); vec3 c = mix(vec3(.30, .47, .60), vec3(.86, .95, 1.), smoothstep(.35, .95, f)) + low * .4 + spot; gl_FragColor = vec4(c, clamp(.34 + .5 * f + .3 * low + spot, 0., .96));
#include <colorspace_fragment>
    }`), bigM = many(new THREE.SphereGeometry(1, 20, 14), bead, 14), tinyM = many(new THREE.IcosahedronGeometry(1, 1), bead, 90), big = Array.from({ length: 12 }, (_, i) => ({ w: .2 + i * .17, y: 0, on: false })), tiny = [];
  const ring = (x, z, r, life) => { if (rings.length < 130) { const g = ground(x, z), w = g < u.level.value - .02; rings.push({ x, z, r: w ? r * 1.3 : r, life, t: 0, k: w ? .5 : .16, y: Math.max(g + .05, u.level.value + .03) }); } };
  const splash = (x, y, z, n, k) => { for (let i = 0; i < n && tiny.length < 90; i++) { const a = rnd(0, 6.28), v = rnd(1.4, 3.4) * k; tiny.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(3, 6) * k, r: rnd(.05, .13) * k }); } };
  let drip = 0, plop = 0; ringM.setColorAt(0, wet);
  function rainStep(dt) {
    const k = u.rain.value, n = low() ? 60 : 110; drip += dt * n * 1.6 * k; while (drip > 1) { drip--; const x = rnd(-X0, X0), z = rnd(Z0, Z1); ring(x, z, rnd(.16, .34), .42); if (Math.random() < .22) splash(x, Math.max(ground(x, z), u.level.value), z, 2, .5); }
    for (const b of big) {
      if (!b.on) { if ((b.w -= dt) > 0 || k < .5) continue; const at = Math.random() < .4 && colony.ants.filter(a => a.layer === 'top' && ['home', 'alarm', 'wander'].includes(a.state) && Math.hypot(a.x - DOOR.x, a.z - DOOR.z) > 3.4 && !a.wetted); // giọt to đôi khi rơi trúng một con kiến: nó lăn một vòng rồi chạy tiếp
        const a = at && at.length ? at[Math.floor(Math.random() * at.length)] : null; b.a = a; b.on = true; b.y = 15; b.r = rnd(.5, .66); do { b.x = rnd(-16, 16); b.z = rnd(-5, 7.6); } while (Math.hypot(b.x - DOOR.x, b.z - DOOR.z) < 2.8); if (a) { a.wetted = true; const v = 15 / 21; b.x = cl(a.x + Math.cos(a.th) * 2.9 * v * 1.3, -20, 20); b.z = cl(a.z + Math.sin(a.th) * 2.9 * v * 1.3, -7, 7.6); } b.sq = 0; }
      if (!b.sq) { b.y -= dt * 21; const g = Math.max(ground(b.x, b.z), u.level.value); if (b.y <= g + b.r * .5) { b.y = g; b.sq = .001; ring(b.x, b.z, 1.4, .55); ring(b.x, b.z, .9, .4); splash(b.x, g + .2, b.z, 9, 1); if (X.t - plop > .4 || X.t < plop) { plop = X.t; A.sfx.plop(); } const a = b.a; if (a && a.layer === 'top' && !a.held && Math.hypot(a.x - b.x, a.z - b.z) < 1.5) Object.assign(a, { state: 'flung', vx: Math.cos(a.th) * 1.2 + rnd(-1, 1), vz: Math.sin(a.th) * 1.2, vy: 3, air: .05, load: null, target: null, again: null }); } }
      else if ((b.sq += dt * 3.4) >= 1) { b.on = false; b.w = rnd(.1, 1.5); }
    }
    let c = 0; for (const b of big) if (b.on) { const s = b.sq || 0; m4.compose(v3.set(b.x, b.y + (s ? b.r * .22 * (1 - s) : 0), b.z), q4.identity(), s3.set(b.r * (1 + s * .9), b.r * (s ? .3 * (1 - s) + .02 : 1.08), b.r * (1 + s * .9))); bigM.setMatrixAt(c++, m4); } bigM.count = c; bigM.instanceMatrix.needsUpdate = true;
    c = 0; for (let i = tiny.length - 1; i >= 0; i--) { const d = tiny[i]; d.vy -= 17 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.vy < 0 && d.y < ground(d.x, d.z)) { tiny.splice(i, 1); continue; } m4.makeScale(d.r, d.r, d.r).setPosition(d.x, d.y, d.z); tinyM.setMatrixAt(c++, m4); } tinyM.count = c; tinyM.instanceMatrix.needsUpdate = true;
    c = 0; for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt / r.life; if (r.t >= 1) { rings.splice(i, 1); continue; } const s = r.r * (.25 + .75 * Math.sqrt(r.t)); m4.makeScale(s, 1, s).setPosition(r.x, r.y, r.z); ringM.setMatrixAt(c, m4); ringM.setColorAt(c++, col.copy(wet).multiplyScalar(r.k * (1 - r.t))); } ringM.count = c; ringM.instanceMatrix.needsUpdate = true; if (ringM.instanceColor) ringM.instanceColor.needsUpdate = true;
  }

  // ---------- Vũng nước trên mặt đất ----------
  const pud = (() => {
    const g = new THREE.PlaneGeometry(TANK.w * 2 - .1, TANK.zf - TANK.zb - .1, 140, 58).rotateX(-Math.PI / 2); g.translate(0, 0, (TANK.zf + TANK.zb) / 2); const p = g.attributes.position, h = new Float32Array(p.count); for (let i = 0; i < p.count; i++) h[i] = ground(p.getX(i), p.getZ(i)); g.setAttribute('gy', new THREE.BufferAttribute(h, 1));
    return put(g, shader({}, { ...u, map: uB.map, uvT: uB.uvT, back: uB.back }, 'attribute float gy; uniform float level; varying float vD; varying vec3 vP; varying vec4 vC; void main(){ vD = level - gy; vP = vec3(position.x, max(level, gy + .02), position.z); vC = gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', `uniform float t, rain; uniform sampler2D map; uniform mat3 uvT; uniform vec4 back; varying float vD; varying vec3 vP; varying vec4 vC; ${NOISE}
      void main(){ if (vD < -.075) discard; float door = smoothstep(2.2, 3.1, distance(vP.xz, vec2(${DOOR.x.toFixed(1)}, ${DOOR.z.toFixed(1)}))), water = smoothstep(0., .022, vD); vec2 w = vP.xz * 2.1; float a = vn(w + vec2(t * .5, 0.)), b = vn(w * 1.7 - vec2(0., t * .7)), k = .05 + .16 * rain; vec3 n = normalize(vec3((a - .5) * k, 1., (b - .5) * k)), v = normalize(cameraPosition - vP); float f = pow(1. - max(dot(n, v), 0.), 1.6);
        vec2 q = vC.xy / vC.w * .5 + .5; q = vec2(q.x, 1.06 - q.y * .8) + n.xz * .9; vec3 sky = texture2D(map, (uvT * vec3(clamp(q, .01, .99), 1.)).xy).rgb * back.rgb; sky = mix(vec3(dot(sky, vec3(.3, .6, .1))), sky, .75) * 1.15; float s = pow(max(dot(reflect(-normalize(vec3(-20., 40., 24.)), n), v), 0.), 160.);
        vec3 c = mix(vec3(.10, .072, .05), sky, .30 + .62 * f) + s * back.rgb * 1.3; gl_FragColor = vec4(mix(vec3(.055, .036, .024), c, water), mix(.42 * smoothstep(-.075, -.01, vD), .90, water) * door);\n${OUT}\n}`), 1);
  })();

  // ---------- Nước chảy trong tổ ----------
  const course = 'door a1 a b1 b c1 c n1 r_nursery t1 r_trash'.split(' ').map(k => NODES[k]); let streamLen = 0;
  const stream = (() => {
    const P = new THREE.CatmullRomCurve3([[-4.1, .5], ...course].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getSpacedPoints(190), pos = [], uv = [], ix = []; let L = 0;
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (i) L += p.distanceTo(P[i - 1]); const flat = Math.abs(dx) / l, ox = -.42 * (1 - flat), oy = -.62 * flat, nx = -dy / l, ny = dx / l, w = .36; // hầm dốc thì nước men theo vách trái, hầm ngang thì nằm dưới sàn
      for (const s of [-1, 1]) { pos.push(p.x + ox + nx * w * s, p.y + oy + ny * w * s, WALL + .05); uv.push(L, s); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); streamLen = L;
    const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return put(g, shader({ side: THREE.DoubleSide }, { ...u }, 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', `uniform float t, head, tail; varying vec2 vUv; ${NOISE}
      void main(){ float a = vn(vec2(vUv.x * 1.2 - t * 3.4, vUv.y * 1.6)), b = vn(vec2(vUv.x * 2.6 - t * 6., vUv.y * 3.4 + 7.)), e = 1. - smoothstep(.35, .95, abs(vUv.y) + (a - .5) * .8), on = smoothstep(head, head - 1.2, vUv.x) * smoothstep(tail - 1.2, tail, vUv.x);
        gl_FragColor = vec4(mix(vec3(.16, .34, .48), vec3(.86, .95, 1.), smoothstep(.58, .92, b)), e * on * .84);\n${OUT}\n}`), 1);
  })();
  const pool = (x0, x1, y0) => { const g = new THREE.PlaneGeometry(x1 - x0, 3, 1, 1).translate((x0 + x1) / 2, y0 + 1.5, 8.3), lv = { value: y0 }; const o = put(g, shader({}, { ...u, lv }, 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', `uniform float t, lv; varying vec3 vP; ${NOISE}
      void main(){ float top = lv + .05 * sin(vP.x * 2.3 + t * 2.1) + .035 * sin(vP.x * 5.1 - t * 3.), d = top - vP.y; if (d < 0.) discard; float c = vn(vP.xy * 1.6 + vec2(t * .4, t * .2)); gl_FragColor = vec4(mix(vec3(.2, .46, .66), vec3(.85, .96, 1.), smoothstep(.09, .02, d) + .18 * smoothstep(.62, .8, c)), .52 + .3 * smoothstep(.09, .02, d));\n${OUT}\n}`), 4); o.lv = lv; o.y0 = y0; return o; };
  const pools = [Object.assign(pool(-18.4, -4.6, -17), { full: -15.55, at: .82 }), Object.assign(pool(-18.4, -8.6, -23), { full: -20.95, at: .98 })];

  // ---------- Gió: lá khô lăn và bụi bay ----------
  const leafG = (() => { const g = new THREE.PlaneGeometry(1, 1, 8, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getX(i) + .5, w = .5 * Math.pow(Math.sin(Math.PI * cl(k, .001, .999)), .8); p.setXYZ(i, p.getX(i), p.getY(i) * w, .13 * Math.sin(k * 3) + Math.abs(p.getY(i)) * w * .35); } g.computeVertexNormals(); return g; })();
  const leafM = many(leafG, new THREE.MeshStandardMaterial({ roughness: .75, side: THREE.DoubleSide }), 16), leaves = Array.from({ length: 16 }, (_, i) => ({ x: rnd(-22, 22), z: rnd(-6, 8), s: rnd(.8, 1.5), h: Math.random(), a: rnd(0, 6), c: [0xb5762f, 0xa04f22, 0xd0a040, 0x8d9b3a][i % 4] })); leafM.castShadow = true; leafM.setColorAt(0, col.set(0xb5762f));
  const dust = swarm(110, () => [Math.random(), rnd(.1, 1) ** 1.5 * 7 + .15, rnd(Z0, Z1), Math.random()], shader({}, { ...u }, `attribute vec4 seed; uniform float run, gust; varying vec2 vUv; varying float vA;
    void main(){ ${RIGHT} float f = fract(seed.x + run * (.8 + .4 * seed.w)), L = 1. + 2.6 * gust * (.5 + seed.w); vec3 p = vec3(-23. + f * 46., seed.y + .25 * sin(f * 19. + seed.w * 6.), seed.z) + vec3(1., 0., 0.) * position.y * L + cu * position.x * (.035 + .03 * seed.w); vUv = uv; vA = smoothstep(0., .06, f) * smoothstep(1., .92, f) * gust; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    `varying vec2 vUv; varying float vA; void main(){ float x = abs(vUv.x - .5) * 2.; gl_FragColor = vec4(.96, .88, .74, vA * .5 * (1. - x * x) * smoothstep(0., .4, vUv.y) * smoothstep(1., .7, vUv.y));\n${OUT}\n}`));
  function windStep(dt) {
    const g = colony.gust, on = X.id === 'w_wind'; u.gust.value += ((on ? g : 0) - u.gust.value) * Math.min(1, dt * 5); u.run.value = (u.run.value + dt * (.08 + g * .75)) % 1000; if (!on) { if (leafM.count) leafM.count = 0; return; }
    leaves.forEach((l, i) => { const v = Math.max(0, g - .12) * (9 + 9 * l.h); l.x += v * dt; l.a += v * dt * 1.1 / l.s; if (l.x > 21.6) { l.x = -21.6; l.z = rnd(-6, 8); } l.hop = (l.hop || 0) + (v * .11 * Math.abs(Math.sin(l.a * .9 + l.h * 9)) - (l.hop || 0)) * Math.min(1, dt * 6); if (Math.hypot(l.x - DOOR.x, l.z - DOOR.z) < 3) l.z += (l.z < DOOR.z ? -4 : 4) * dt; m4.compose(v3.set(l.x, ground(l.x, l.z) + .16 + l.hop, l.z), q4.setFromEuler(e3.set(-1.35 + Math.sin(l.a) * .8, l.h * 6 + l.a * .25, -l.a)), s3.setScalar(l.s)); leafM.setMatrixAt(i, m4); leafM.setColorAt(i, col.set(l.c)); }); leafM.count = low() ? 9 : 16; leafM.instanceMatrix.needsUpdate = true; if (leafM.instanceColor) leafM.instanceColor.needsUpdate = true;
  }

  // ---------- Lạnh: sương và hạt lấp lánh. Nóng: hơi nóng bốc lên ----------
  const fog = swarm(11, i => [rnd(-20, 20), .4 + (i % 3) * 1.1, rnd(-7, 7), Math.random()], shader({}, { ...u }, `attribute vec4 seed; uniform float t; varying vec2 vUv; void main(){ ${RIGHT} vec3 p = vec3(mod(seed.x + t * (.25 + .3 * seed.w) + 23., 46.) - 23., seed.y, seed.z) + cr * position.x * (13. + 6. * seed.w) + cu * (position.y - .5) * (4.5 + 2. * seed.w); vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    `uniform float cold, t; varying vec2 vUv; ${NOISE} void main(){ vec2 p = vUv * 2. - 1.; float a = max(0., 1. - dot(p, p)); gl_FragColor = vec4(.88, .95, 1., cold * a * a * (.12 + .2 * vn(vUv * vec2(5., 3.) + t * .15)));\n${OUT}\n}`), 1, 5);
  const frost = swarm(210, i => { const x = rnd(-21, 21), z = rnd(Z0, Z1); return [x, ground(x, z) + (i % 4 === 0 && z < -6.5 ? rnd(.6, 4) : .06), z, Math.random()]; }, shader({ blending: THREE.AdditiveBlending }, { ...u }, `attribute vec4 seed; uniform float t, cold; varying vec2 vUv; varying float vA; void main(){ ${RIGHT} float s = .13 + .16 * seed.w; vA = cold * (.25 + .75 * pow(.5 + .5 * sin(t * (1.2 + seed.w * 2.) + seed.w * 60.), 3.)); vec3 p = seed.xyz + (cr * position.x + cu * (position.y - .5)) * s * 2.2; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    `varying vec2 vUv; varying float vA; void main(){ vec2 p = abs(vUv * 2. - 1.); float a = max(0., 1. - length(p) * 2.6) + .8 * max(0., 1. - (p.x * 9. + p.y)) + .8 * max(0., 1. - (p.y * 9. + p.x)); gl_FragColor = vec4(.8, .93, 1., 1.) * a * vA;\n${OUT}\n}`));
  const heat = swarm(26, () => [rnd(-20, 20), rnd(-6, 8), Math.random(), Math.random()], shader({}, { ...u }, `attribute vec4 seed; uniform float t; varying vec2 vUv; varying float vA; void main(){ ${RIGHT} float f = fract(seed.z + t * (.16 + .08 * seed.w)), y = position.y * (2.2 + seed.w); vec3 p = vec3(seed.x, .15 + f * 2.6 + y, seed.y) + cr * (position.x * .2 + .2 * sin(y * 3.4 + t * 2.2 + seed.w * 9.)); vA = sin(f * 3.1416); vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    `uniform float haze; varying vec2 vUv; varying float vA; void main(){ float x = abs(vUv.x - .5) * 2.; gl_FragColor = vec4(1., .93, .76, haze * vA * .34 * (1. - x * x) * smoothstep(0., .3, vUv.y) * smoothstep(1., .55, vUv.y));\n${OUT}\n}`), 12);

  // ---------- Cầu vồng ----------
  const bow = put(new THREE.RingGeometry(25, 31, 90, 1, .12, Math.PI - .24), shader({}, { ...u }, 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `uniform float bow; varying vec2 vP;
    void main(){ float k = (length(vP) - 25.) / 6., h = (1. - k) * .78; vec3 c = clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); gl_FragColor = vec4(mix(vec3(1.), c, .82), bow * .62 * smoothstep(0., .16, k) * smoothstep(1., .84, k) * smoothstep(2., 12., vP.y));\n#include <colorspace_fragment>\n}`), -5); bow.material.toneMapped = false; bow.position.set(3, -19.5, -34);

  // ---------- Kiến có cánh ----------
  const wingT = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d'); const P = new Path2D('M2 40 C60 22 150 10 214 14 C246 18 254 38 238 58 C214 86 150 104 96 94 C52 86 22 66 2 50 Z'); g.fillStyle = 'rgba(255,246,222,.42)'; g.fill(P); g.save(); g.clip(P); g.strokeStyle = 'rgba(112,70,30,.9)'; g.lineWidth = 3; for (const d of ['M0 42 C80 30 160 22 236 26', 'M0 46 C70 44 140 44 244 46', 'M60 42 C100 62 150 74 204 80', 'M40 48 C70 74 100 86 128 98', 'M150 24 L142 46 L150 72', 'M96 34 L104 62 L98 90', 'M190 22 L186 46 L176 78']) g.stroke(new Path2D(d)); g.fillStyle = 'rgba(96,56,22,.95)'; g.beginPath(); g.ellipse(168, 20, 17, 5, -.03, 0, 7); g.fill(); g.restore(); g.strokeStyle = 'rgba(112,70,30,.95)'; g.lineWidth = 3.4; g.stroke(P);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const wingG = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([.15, 0, 0, .15, 0, 1, -.29, 0, 0, -.29, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; })();
  const wingM = many(wingG, new THREE.MeshStandardMaterial({ map: wingT, transparent: true, side: THREE.DoubleSide, roughness: .22, envMapIntensity: 1.3, depthWrite: false }), 48); wingM.renderOrder = 6;
  const SHAPE = { queen: { root: [.05, .42, .1], len: 1.95 }, worker: { root: [.1, .25, .05], len: 1.3 } }, body = new THREE.Matrix4(), bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), YY = new THREE.Vector3(0, 1, 0), XX = new THREE.Vector3(1, 0, 0);
  /** Bốn cánh của kiến a. open: 0 là gập dọc lưng, 1 là dang ra; beat: góc vỗ. keep: tính ma trận rồi trả về thay vì vẽ (lúc cánh rụng). */
  function wings(a, open, beat, keep) {
    const S = SHAPE[a.caste], s = a.scale * CASTE[a.caste].size; by.copy(a.up); bx.copy(a.fwd).addScaledVector(by, -a.fwd.dot(by)).normalize(); bz.crossVectors(bx, by); body.makeBasis(bx, by, bz).scale(s3.setScalar(s)).setPosition(a.pos);
    for (const sd of [1, -1]) for (const hind of [0, 1]) { const L = S.len * (hind ? .66 : 1), sweep = (1 - open) * 1.42 + open * (hind ? .42 : .12), lift = (1 - open) * .17 + open * (beat * (hind ? .85 : 1) + .22); m4.compose(v3.set(S.root[0] - hind * .11, S.root[1] - hind * .02, sd * S.root[2]), q4.copy(qa.setFromAxisAngle(YY, -sweep * sd)).multiply(qb.setFromAxisAngle(XX, -lift * sd)), s3.set(L, L, L * sd)).premultiply(body); if (keep) keep.push({ m: m4.clone(), sd, hind }); else if (wingM.count < 48) wingM.setMatrixAt(wingM.count++, m4); }
  }
  const flock = Array.from({ length: 9 }, (_, i) => { const q = i % 2 === 0, a = newAnt(900 + i, q ? 'queen' : 'worker', q ? .8 : 1.75); if (!q) a.tint = 0x6a5a58; return { a, q, st: 'wait', w: 0 }; });
  const face = (a, th, pitch = 0) => { a.fwd.set(Math.cos(th) * Math.cos(pitch), Math.sin(pitch), Math.sin(th) * Math.cos(pitch)); a.up.set(-Math.cos(th) * Math.sin(pitch), Math.cos(pitch), -Math.sin(th) * Math.sin(pitch)); };
  function flockStep(dt) {
    flock.forEach((f, i) => {
      const a = f.a; a.t += dt; f.w -= dt; a.gait += ((f.st === 'walk' ? 1 : 0) - a.gait) * Math.min(1, dt * 8);
      if (f.st === 'wait') { if (f.w > 0) return; if (f.air) { f.air = false; f.st = 'fly'; f.x = DOOR.x + rnd(-1, 5); f.z = DOOR.z - rnd(2, 6); f.y = rnd(1.5, 6); f.th = rnd(-1.2, .6); f.v = 1; } else { f.st = 'door'; f.p = 0; f.goal = f.q ? [DOOR.x + rnd(-7, -4), rnd(0, 4.6)] : [DOOR.x + rnd(4, 9), rnd(-1, 4.6)]; } }
      if (f.st === 'door') { f.p += dt * .9; const k = cl(f.p), yT = ground(DOOR.x + 1.4, DOOR.z - .9), v = 1 - k; a.pos.set(k * k * (DOOR.x + 1.5) + 2 * k * v * (DOOR.x + .2) + v * v * DOOR.x, k * k * yT + 2 * k * v * -.4 + v * v * -1.6, k * k * (DOOR.z - 1) + 2 * k * v * (DOOR.z - .3) + v * v * (WALL + .08)); a.fwd.set(k * .8, 1 - k * .7, -k * .6).normalize(); a.up.set(k * .4, k, 1.2 * v + .05).normalize(); a.gait = 1; a.phase += dt; if (k >= 1) { f.st = 'walk'; f.x = a.pos.x; f.z = a.pos.z; f.th = -.6; f.w = 6; } }
      else if (f.st === 'walk') { const dx = f.goal[0] - f.x, dz = f.goal[1] - f.z, L = Math.hypot(dx, dz), d = Math.atan2(Math.sin(Math.atan2(dz, dx) - f.th), Math.cos(Math.atan2(dz, dx) - f.th)); f.th += cl(d, -3 * dt, 3 * dt); f.x += Math.cos(f.th) * 2 * dt; f.z += Math.sin(f.th) * 2 * dt; f.y = 0; a.phase += 2 * dt / (STRIDE * a.scale * CASTE[a.caste].size); a.pos.set(f.x, ground(f.x, f.z) + .01, f.z); face(a, f.th); if (L < .6 || f.w < 0) { f.st = 'warm'; f.w = rnd(.9, 1.6); } }
      else if (f.st === 'warm') { a.feel = .8; a.pos.set(f.x, ground(f.x, f.z) + .01, f.z); face(a, f.th, .1); if (f.w < 0) { f.st = 'fly'; f.y = 0; f.v = .1; } }
      else if (f.st === 'fly') { f.v = Math.min(1, f.v + dt * .8); f.th += Math.sin(a.t * .9 + i * 2) * .9 * dt; f.x += Math.cos(f.th) * 3.4 * f.v * dt; f.z += Math.sin(f.th) * 2.2 * f.v * dt - dt * .5; f.y += (1.5 + 1.3 * Math.sin(a.t * 1.7 + i)) * f.v * dt; if (Math.abs(f.x) > 17) f.th += (Math.cos(f.th) * f.x > 0 ? 2.2 : 0) * dt; a.pos.set(f.x, ground(cl(f.x, -21, 21), cl(f.z, -8, 8)) + .01 + f.y, f.z); face(a, f.th, .32 * f.v); a.lift = Math.sin(a.t * 13) * .02; if (f.y > 15 || f.z < -20) { f.st = 'wait'; f.w = rnd(.5, 5); return; } }
      colony.guests.push(a); wings(a, f.st === 'fly' ? 1 : f.st === 'warm' ? smooth(1.5, .7, f.w) : 0, f.st === 'fly' ? Math.sin(a.t * 47 + i) * .85 : f.st === 'warm' ? Math.sin(a.t * 38) * .5 : 0);
    });
  }

  // ---------- Kiến chúa trẻ rụng cánh rồi đào tổ mới ----------
  const H = { x: 9.4, z: 2.4, on: false, t: 0, a: newAnt(960, 'queen', .92), fell: [], dirt: [], pit: null, dig: 0 }, dirtM = many(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x7d4c2b, roughness: .95, flatShading: true }), 26); dirtM.castShadow = true;
  function heroOff() { H.on = false; H.fell = []; H.dirt = []; dirtM.count = 0; if (H.pit) { PITS.splice(PITS.indexOf(H.pit), 1); const p = H.pit; H.pit = null; W.dent(p.x, p.z); } }
  function heroOn() { heroOff(); H.on = true; H.t = H.dig = 0; H.next = 7; }
  function heroStep(dt) {
    const a = H.a, t = H.t += dt; a.t += dt; a.feel = .4; a.lift = 0; let open = 0, beat = 0, x = H.x, walk = 0; const g = ground(H.x, H.z);
    if (t < 2.8) { const k = smooth(0, 2.8, t); open = 1; beat = Math.sin(a.t * 47) * .85; a.pos.set(H.x - (1 - k) * 10, g + .01 + (1 - k) * (1 - k * .2) * 8, H.z - (1 - k) * 4); face(a, .2 * (1 - k), .3 * (1 - k)); }
    else if (t < 6.4) { a.pos.set(H.x, g + .01, H.z); face(a, 0); open = smooth(4, 3, t); if (t > 4.1 && t < 5.7) { open = .32 + .2 * Math.sin(a.t * 9); a.lift = Math.sin(a.t * 21) * .02; a.tilt = Math.sin(a.t * 17) * .08; } }
    else { a.tilt = 0; const k = smooth(6.4, 7.4, t); if (!H.pit) { H.pit = { x: H.x + 2.15, z: H.z, r: 1.35, d: 0 }; PITS.push(H.pit); } const P = H.pit; H.dig = cl((t - 7.2) / 11); x = H.x + k * (.75 + .55 * H.dig); walk = k < 1 ? 1 : 0; if ((H.dt = (H.dt || 0) - dt) < 0 && H.dig < 1 && H.dig > 0) { H.dt = .22; P.d = 1.15 * smooth(0, 1, H.dig); W.dent(P.x, P.z); }
      const y = ground(x, H.z), s = (ground(x + .9, H.z) - ground(x - .9, H.z)) / 1.8, w = k >= 1 && H.dig < 1 ? 1 : 0; a.pos.set(x, y + .02, H.z); face(a, 0, Math.atan(s) - w * (.1 + .07 * Math.sin(a.t * 9))); a.groom = !!w; a.feel = w ? .9 : .3; if (w && t > H.next && H.dirt.length < 26) { H.next = t + .42; const th = Math.PI + rnd(-1.25, 1.25); H.dirt.push({ x: x + .9, y: y + .3, z: H.z, vx: Math.cos(th) * rnd(1.5, 3), vz: Math.sin(th) * rnd(1.4, 2.6), vy: rnd(3, 4.6), r: rnd(.1, .2), a: rnd(0, 6) }); } }
    a.gait += (walk - a.gait) * Math.min(1, dt * 8); if (walk) a.phase += dt * 1.1; colony.guests.push(a);
    if (H.fell.length < 4 && t > 4.9 && t < 6.4) { const all = []; wings(a, open, beat, all); for (const w of all) { const d = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); w.m.decompose(d, q, s); H.fell.push({ p: d, q, s, sd: w.sd, hind: w.hind, k: 0, at: 4.9 + (w.sd > 0 ? 0 : .5) + w.hind * .12, to: new THREE.Vector3(H.x - .7 + w.hind * .75 + (w.sd > 0 ? 0 : .35), 0, H.z + w.sd * (1.25 + w.hind * .35)), q2: new THREE.Quaternion().setFromEuler(new THREE.Euler(.06 * w.sd, w.sd * (-.9 - w.hind * .8), .05)) }); } for (const f of H.fell) f.to.y = ground(f.to.x, f.to.z) + .07; }
    if (H.fell.length) for (const f of H.fell) { f.k = cl(f.k + (t > f.at ? dt * 1.3 : 0)); const k = smooth(0, 1, f.k); m4.compose(v3.lerpVectors(f.p, f.to, k).add(s3.set(0, Math.sin(k * 3.14) * .5, 0)), q4.slerpQuaternions(f.q, f.q2, k), s3.copy(f.s)); if (wingM.count < 48) wingM.setMatrixAt(wingM.count++, m4); } else wings(a, open, beat);
    let c = 0; for (const d of H.dirt) { if (d.vy !== null) { d.vy -= 15 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const y = ground(d.x, d.z) + d.r * .5; if (d.vy < 0 && d.y < y) { d.y = y; d.vy = null; } } m4.compose(v3.set(d.x, d.y, d.z), q4.setFromEuler(e3.set(d.a, d.a * 2, 0)), s3.setScalar(d.r)); dirtM.setMatrixAt(c++, m4); } dirtM.count = c; dirtM.instanceMatrix.needsUpdate = true;
  }

  // ---------- Từng khung hình ----------
  const ease = (o, v, k) => { for (let i = 0; i < o.length; i++) o[i] += (v[i] - o[i]) * k; };
  function light() { // trong tổ thì giữ sáng hơn để bé nhìn rõ
    const c = LOOK.calm, k = .55 * nestK, mix = (a, b) => a + (b - a) * k, S = W.sun, L = W.hemi;
    S.color.setRGB(mix(cur.sun[0], c.sun[0]), mix(cur.sun[1], c.sun[1]), mix(cur.sun[2], c.sun[2])); S.intensity = mix(cur.sun[3], c.sun[3]); L.color.setRGB(mix(cur.hemi[0], c.hemi[0]), mix(cur.hemi[1], c.hemi[1]), mix(cur.hemi[2], c.hemi[2])); L.intensity = mix(cur.hemi[3], c.hemi[3]); scene.environmentIntensity = mix(cur.env[0], c.env[0]);
    renderer.toneMappingExposure = mix(cur.expo[0], c.expo[0]); W.topMat.color.setRGB(...cur.land); W.topMat.roughness = cur.gloss[0]; W.stoneMat.color.setRGB(...cur.land); W.stoneMat.roughness = Math.min(.85, cur.gloss[0]); W.seep.hotTop.value.set(...cur.top); W.seep.hotDeep.value.set(...cur.deep); W.seep.hotTop.value.w *= .3 + .7 * nestK; W.seep.damp.value = cur.damp[0]; W.seep.reach.value = soaked;
    uB.back.value.set(...cur.back); uB.glow.value = cur.glow[0]; uA.high.value.set(...cur.high); uA.low.value.set(...cur.low); uA.low.value.w *= 1 - .6 * nestK;
  }
  /** Dựng sẵn các chất liệu rồi mới hiện, để không khựng. */
  X.warm = () => { if (X.ready) return; X.ready = 'wait'; const go = () => { X.ready = true; }; (renderer.compileAsync ? renderer.compileAsync(scene, cam) : Promise.resolve()).then(go, go); setTimeout(go, 15000); };
  /** Đổi trời, id rỗng là trời thường. */
  X.set = id => { after = null; if (id) X.warm(); X.id = id || null; heroOff(); for (const a of colony.ants) a.wetted = false; if (id !== 'w_rain' && id !== 'w_after') soaked = 0; if (id === 'w_after') { soaked = Math.max(soaked, 7); u.level.value = Math.max(u.level.value, -.22); } if (id === 'w_rain') { u.head.value = u.tail.value = -1; u.level.value = -.45; }
    flock.forEach((f, i) => { f.st = 'wait'; f.w = i < 3 ? 0 : i * .8 - 2; f.air = i < 3; }); };
  /** Bé đang xem đoạn nào: a trên mặt đất, b trong tổ, c kiến chúa trẻ, all là toàn cảnh. */
  X.at = k => { X.step = k; X.t = 0; if (k === 'c') heroOn(); else if (k !== 'all') heroOff(); };
  /** Sang cảnh như lật trang sách: màn sáng phủ lên, làm fn, rồi mở ra. */
  X.turn = fn => { after?.(); after = fn; cut = 0; if (!root.visible) { after = null; fn(); cut = .2; } };
  X.idle = () => !X.id && !root.visible;
  X.tick = (dt, asp, nest) => {
    const id = X.id, on = X.ready === true; X.t += dt; if (X.idle()) return; cut += dt; if (after && cut >= .2) { const f = after; after = null; f(); } u.veil.value = cut < .2 ? smooth(0, .2, cut) : smooth(.75, .2, cut); u.t.value = (u.t.value + dt) % 3600; u.asp.value = asp; nestK += ((nest ? 1 : 0) - nestK) * Math.min(1, dt * 2.6);
    const go = LOOK[id] || LOOK.calm, k = 1 - Math.exp(-dt * 1.9); for (const n in cur) ease(cur[n], go[n], k); const to = (v, g, s = 1.6) => { v.value += (g - v.value) * (1 - Math.exp(-dt * s)); if (Math.abs(g - v.value) < .004) v.value = g; };
    to(u.rain, id === 'w_rain' ? 1 : 0, id === 'w_rain' ? 1.2 : 2.5); to(u.cold, id === 'w_cold' ? 1 : 0); to(u.haze, id === 'w_hot' ? 1 : 0); to(u.bow, id === 'w_after' ? 1 : 0, id === 'w_after' ? .5 : 3);
    if (id === 'w_rain') { soaked = Math.min(9.5, soaked + dt * .42); u.level.value = Math.min(-.15, u.level.value + dt * .03); if (colony.work) u.head.value = Math.min(streamLen + 1, u.head.value + dt * 4.6); } else { if (id === 'w_after') u.level.value = Math.max(-.42, u.level.value - dt * .0045); else u.level.value = Math.max(-.6, u.level.value - dt * .25); if (u.head.value > 0) { u.tail.value += dt * 16; if (u.tail.value > streamLen + 2) u.head.value = u.tail.value = -1; } }
    for (const p of pools) { const up = id === 'w_rain' && u.head.value > streamLen * p.at && !colony.brood.some(b => b.room === 'r_nursery' && !b.held); p.lv.value += cl((up ? p.full : p.y0) - p.lv.value, -dt * .5, dt * .16); p.visible = p.lv.value > p.y0 + .02; }
    light(); if (scene.background.matrixAutoUpdate) scene.background.updateMatrix(); uB.uvT.value.copy(scene.background.matrix); root.visible = on && (!!id || k < 1);
    if (on) {
      const few = low() ? .5 : 1; rain.visible = u.rain.value > .01; rain.geometry.instanceCount = Math.round(rain.all * few * Math.min(1, u.rain.value * 1.2)); if (rain.visible || rings.length || tiny.length || bigM.count) rainStep(dt); pud.visible = u.level.value > -.47; stream.visible = u.head.value > 0; windStep(dt); dust.visible = u.gust.value > .02; dust.geometry.instanceCount = Math.round(dust.all * few); W.sway.swT.value = u.t.value; W.sway.swG.value = u.gust.value; fog.visible = frost.visible = u.cold.value > .01; heat.visible = u.haze.value > .01; bow.visible = u.bow.value > .01;
      colony.guests.length = 0; wingM.count = 0; if (id === 'w_after') { if (H.on && X.step !== 'a') heroStep(dt); if (X.step !== 'c') flockStep(dt); } wingM.instanceMatrix.needsUpdate = true;
    }
    if (!id && Math.abs(cur.sun[3] - LOOK.calm.sun[3]) + Math.abs(cur.back[3] - 1) + Math.abs(cur.back[0] - 1) < .015 && u.level.value <= -.47 && u.rain.value === 0 && u.head.value < 0) X.off(); };
  /** Trả sân kiến về đúng như lúc trời thường. */
  X.off = () => { X.id = after = null; cut = 9; u.veil.value = 0; for (const n in cur) cur[n] = [...LOOK.calm[n]]; nestK = soaked = 0; for (const k of ['rain', 'gust', 'cold', 'haze', 'bow']) u[k].value = 0; u.level.value = -.6; u.head.value = u.tail.value = -1; W.sway.swG.value = 0; for (const p of pools) p.lv.value = p.y0; rings.length = tiny.length = 0; for (const b of big) b.on = false; heroOff(); colony.guests.length = 0; light(); root.visible = false; };
  /** Tiếng mưa, tiếng gió to hay nhỏ lúc này. */
  X.loud = () => X.id === 'w_rain' ? u.rain.value : X.id === 'w_wind' ? .3 + .7 * u.gust.value : 0;
  /** Vài chỗ trên hình cho các nhãn: vũng nước rộng, cánh đã rụng, hố đang đào. */
  X.puddle = [[8, 5], [12, 4], [3, 5.5], [-11, 5], [6, 1], [14, 1], [-14, 1]].map(([x, z]) => { let b = [x, z, 1]; for (let i = 0; i < 60; i++) { const X1 = x + (i % 8 - 3.5) * .7, Z1 = Math.min(8, z + (Math.floor(i / 8) - 3.5) * .7), g = ground(X1, Z1); if (g < b[2]) b = [X1, Z1, g]; } return b; }).sort((a, b) => a[2] - b[2])[0];
  X.hero = H; X.flock = flock; X.flow = () => u.head.value / streamLen; X.stream = course;
  return X;
}

// ---------- Người dẫn chuyện thời tiết ----------
const TAB = { a: ['Trên mặt đất', 'On the ground'], b: ['Trong tổ', 'In the nest'], c: ['Kiến chúa trẻ', 'Young queen'] };
/** Hình nhỏ của từng kiểu trời, cho nút chọn và cho thẻ ghi chú. */
export function skyPic(id) {
  const s = SKIES.find(q => q.id === id); if (id === 'w_hot') { const e = el('span', 'pic w_hot'); e.append(pic(s.pic)); e.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M50 8c4 6 6.5 9 6.5 12.5a6.5 6.5 0 0 1-13 0C43.5 17 46 14 50 8Z"/><path class="s" d="M47 20.5a3 3 0 0 0 2.5 3"/></svg>'); return e; } if (id !== 'w_after') return pic(s.pic, id);
  const c = document.createElement('canvas'); c.width = c.height = 176; c.className = 'pic ' + id; const g = c.getContext('2d'); g.lineWidth = 11; ['#e2483d', '#f08a2c', '#f7cd3c', '#5fae4b', '#4a90d0', '#7d5cb8'].forEach((k, i) => { g.strokeStyle = k; g.globalAlpha = .92; g.beginPath(); g.arc(88, 118, 74 - i * 10.4, Math.PI, 0); g.stroke(); });
  g.globalAlpha = 1; for (const [x, y, r] of [[26, 122, 17], [47, 113, 21], [66, 125, 15], [112, 125, 15], [131, 113, 21], [151, 122, 17]]) { const k = g.createRadialGradient(x - r * .3, y - r * .5, r * .2, x, y, r); k.addColorStop(0, '#fff'); k.addColorStop(1, '#cfe2f0'); g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } return c;
}
/** app: { langs(), note, flags, colony, wx, box, aim(), earn(id), small(): điện thoại nằm ngang } */
export function makeForecast(app) {
  const { note, colony, wx, box } = app, S = { id: null, k: null, on: false }; let turn = 0, last = 'a', asked = '';
  const now = () => SKIES.find(s => s.id === S.id), steps = s => s.c ? ['a', 'b', 'c'] : ['a', 'b'];
  function row() { box.textContent = ''; for (const s of SKIES) { const b = el('button', s.id === S.id ? 'on' : ''), t = el('span'); t.textContent = app.langs()[0] === 'vi' ? s.vi.replace(/^Trời /, '').replace(/^./, c => c.toUpperCase()) : s.en; b.dataset.id = s.id; b.setAttribute('aria-pressed', s.id === S.id); b.append(skyPic(s.id), t); b.onclick = () => { A.unlock(); A.sfx.tap(); S.play(s.id); }; box.append(b); } }
  function card() { const s = now(), k = last; note.show({ pic: skyPic(s.id), name: [s.vi, s.en], vi: s[k][0], en: s[k][1], clip: `ft_${s.id}_${k}`, head: k === 'a' ? `ft_${s.id}_n` : null, fresh: true }, steps(s).map(q => ({ vi: TAB[q][0], en: TAB[q][1], on: q === S.k, go: () => tell(q) }))); }
  /** Kể một đoạn: máy quay tới đúng chỗ, đọc xong thì sang đoạn sau, hết chuyện thì lùi ra xem cả bể. */
  async function tell(k, auto) {
    const my = ++turn, id = S.id, was = S.k; A.hush(); S.k = last = k; if (!auto && (k === 'a' || (k === 'b' && was !== 'a'))) wx.turn(() => { colony.foes.clearAll(); colony.setSky(id, k === 'a'); wx.set(id); if (k === 'b') colony.startWork(); if (id === 'w_sun') treats(); }); // bé chọn xem lại thì diễn lại từ đầu
    else if (k !== 'a') colony.startWork(); wx.at(k); card(); app.aim(); const done = await note.read(); if (!done || my !== turn) return;
    const L = steps(now()), n = L[L.indexOf(k) + 1]; await new Promise(r => setTimeout(r, n ? 900 : 1600)); if (my !== turn) return; if (n) { tell(n, true); return; } S.k = 'all'; wx.at('all'); if (app.small()) note.hide(); else card(); app.aim(); // điện thoại nằm ngang chật chỗ, kể xong thì cất thẻ để hiện lại hàng nút
  }
  function treats() { for (const [f, x, z] of [['rice', 6, 2.5], ['sesame', -12, 1.5], ['bread', 13, 1]]) if (colony.foods.length < 3) colony.drop(f, x, z, f === 'bread' ? 0 : 1); } // có sẵn vài món để kiến đi tìm
  const mark = () => { document.body.dataset.sky = S.id || ''; };
  S.play = id => { S.id = id; S.k = null; mark(); A.air({ w_rain: 'rain', w_wind: 'wind' }[id]); for (const b of box.children) { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } app.earn(id); tell('a'); };
  S.enter = () => {
    S.on = true; wx.warm(); row(); note.onAgain = () => { if (S.id) tell(last); else note.read(); }; note.onShut = () => { turn++; A.hush(); note.hide(); if (S.id) { S.k = 'all'; if (wx.step === 'a') colony.startWork(); wx.at('all'); } app.aim(); };
    mark(); colony.foes.clearAll(); const l = app.langs().join(), p = el('span', 'four'); for (const k of ['w_sun', 'w_rain', 'w_wind', 'w_cold']) p.append(skyPic(k)); note.show({ pic: p, name: ['Thời tiết', 'Weather'], vi: SKY_SAY[0], en: SKY_SAY[1], clip: 'say_weather' }); if (asked !== l) { asked = l; note.read(); }
  };
  S.leave = () => { if (!S.on) return; turn++; S.on = false; S.id = S.k = null; mark(); colony.setSky(null); wx.set(null); A.air(null); app.flags.clear(); note.hide(); };

  // ---------- Nhãn ----------
  const keep = {}, stick = (k, ok) => { const a = keep[k]; return keep[k] = a && colony.ants.includes(a) && ok(a) ? a : colony.ants.find(ok) || null; }, room = (k, dy = .2) => ({ x: ROOMS[k].x, y: ROOMS[k].y + ROOMS[k].ry * dy, z: 8.6 }), at = (x, y, z = 8.9) => ({ x, y, z });
  const TOP = a => a.layer === 'top', far = a => Math.hypot(a.x - DOOR.x, a.z - DOOR.z) > 3;
  const TAGS = {
    w_sun: { a: p => { p('find', ['kiến thợ tìm thức ăn', 'looking for food'], stick('a', a => TOP(a) && a.caste === 'worker' && far(a))); p('dry', ['đất ấm và khô', 'warm, dry ground'], at(14, .2, 5), 1); }, b: p => { p('warm', ['phòng ấm', 'warm room'], room('r_rest', .3), 1.4, true); p('baby', ['bế em bé lên', 'carrying a baby up'], stick('b', a => a.brood), .8, true); p('deep', ['dưới sâu mát hơn', 'cooler down here'], at(-3.4, -20.6), .6); } },
    w_hot: { a: p => { p('run', ['kiến chạy về tổ', 'running home'], stick('a', a => TOP(a) && a.state === 'home' && far(a)), .8, true); p('hot', ['mặt đất nóng bỏng', 'burning hot ground'], at(12, .2, 5), 1, true); }, b: p => { p('hot', ['đất nóng', 'hot soil'], at(-15, -1.7), .6); p('cool', ['phòng sâu, mát hơn', 'deep, cool room'], room('r_queen', .55), 1.4, true); p('baby', ['bế em bé xuống', 'carrying a baby down'], stick('b', a => a.brood), .8, true); } },
    w_rain: { a: p => { p('run', ['kiến chạy vội về tổ', 'rushing home'], stick('a', a => TOP(a) && ['home', 'alarm'].includes(a.state) && far(a)), .8, true); const d = colony.trailDots.filter(q => q.hot); if (d.length > 14) { if (!d.includes(keep.dot)) keep.dot = d[d.length >> 1]; p('smell', ['mùi báo tin', 'warning smell'], at(keep.dot.x, .1, keep.dot.z), .3); } if (wx.t > 5) p('pud', ['vũng nước', 'puddle'], at(wx.puddle[0], -.1, wx.puddle[1]), .8); }, b: p => { if (wx.flow() > .1) p('water', ['nước chảy vào', 'water runs in'], at(wx.stream[wx.flow() > .3 ? 4 : 2][0] - .4, wx.stream[wx.flow() > .3 ? 4 : 2][1], 6.8), .5, true); p('dry', ['phòng cao, khô ráo', 'high, dry room'], room('r_store', .5), 1.4, true); p('baby', ['bế em bé lên', 'carrying a baby up'], stick('b', a => a.brood), .8, true); p('dam', ['đắp đất chặn nước', 'soil wall'], colony.clods.length > 5 && at(-6, .8, 7), .7, true); } },
    w_after: { a: p => { const q = f => f.st !== 'wait' && (f.st !== 'fly' || f.y < 6) && f.st !== 'door', pickF = (k, ok) => { const f = keep[k]; return keep[k] = f && ok(f) ? f : wx.flock.find(ok) || null; }; const a = pickF('q', f => f.q && q(f)), b = pickF('m', f => !f.q && q(f)); if (a) p('queen', ['kiến chúa trẻ', 'young queen'], a.a.pos, 1.3, true); if (b) p('male', ['kiến đực', 'male ant'], b.a.pos, 1, true); }, b: p => { p('dig', ['tha đất ra ngoài', 'carrying soil out'], stick('b', a => a.clod !== undefined && (a.layer !== 'nest' || a.y > -9)), .8, true); p('heap', ['đất mới đào', 'fresh soil'], colony.clods.length > 8 && at(-8.2, .5, 6.6), .7); p('damp', ['đất ẩm, dễ đào', 'soft, damp soil'], at(16.5, -3.2), .6, true); }, c: p => { const H = wx.hero; p('queen', ['kiến chúa trẻ', 'young queen'], H.a.pos, 1.3, true); if (H.t > 6) p('wing', ['cánh đã rụng', 'dropped wings'], at(H.x - .4, .2, H.z + 1.6), .5, true, 1); if (H.dig > .25) p('nest', ['tổ mới', 'a new nest'], at(H.x + 2.4, -.2, H.z), .9, true, 4); } },
    w_wind: { a: p => { p('big', ['kiến lính đứng vững', 'soldier stands firm'], stick('s', a => TOP(a) && a.caste === 'soldier' && far(a)), 1.1, true); p('small', ['kiến thợ bám đất', 'worker holds on'], stick('a', a => TOP(a) && a.caste === 'worker' && far(a) && a.state !== 'flung'), .8, true); }, b: p => { p('lid', ['đất bịt bớt cửa', 'door partly closed'], colony.clods.length > 5 && at(-5, .5, 7.2), .7, true); p('calm', ['trong tổ lặng gió', 'no wind in here'], room('r_nursery', .5), 1.4, true); } },
    w_cold: { a: p => p('slow', ['đi rất chậm', 'very slow'], stick('a', a => TOP(a) && a.state === 'home'), .8, true), b: p => { p('queen', ['kiến chúa', 'queen'], colony.queen.pos, 1.6, true); const n = colony.ants.filter(a => a.room === 'r_queen').length; if (n > 7) p('hug', ['đứng sát nhau', 'huddled together'], at(ROOMS.r_queen.x - 4.4, ROOMS.r_queen.y + .8, 7.4), .7, true); p('baby', ['em bé lớn chậm lại', 'babies grow slowly'], colony.brood.find(b => b.room === 'r_queen' && b.k === 'larva' && !b.held) ? at(ROOMS.r_queen.x - .6, ROOMS.r_queen.y - 1.9, 7) : null, .7); } }
  };
  S.tags = dt => {
    const L = [], T = S.id && TAGS[S.id][S.k], p = (key, text, who, r = .8, is = false, like) => { if (!who) return; const pos = who.pos || who; L.push({ k: S.id + S.k + key, cls: 'sky', text, p: pos, r, y: who.pos ? .3 : 0, is: is && A.speaking(), like }); }; if (T && S.on) T(p); app.flags.draw(L, dt); };
  return S;
}
