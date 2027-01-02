import * as THREE from '../lib/three.module.min.js';
import { pwa, keep, kept } from './pwa.js';
import { AntCrew, crewParts, newAnt, CASTE, STRIDE, eggGeo, larvaGeo, pupaGeo } from './ant.js';
import { buildWorld, studioEnv, gardenBackdrop, ROOMS, ground, DOOR, WALL, TANK, placeAt } from './world.js';
import { WORDS } from './rimes.js';
import { Colony } from './sim.js';
import { makeFood, FACTOR, PHYS, freeFood } from './foods.js';
import { tex, tri, setDetail, setSharp, settled, pending, have, fetchTex, rugoseSteps } from './tex.js';
import { FOODS, FOOD_GROUPS, INFO, LETTERS_VI, LETTERS_EN, BLEND_EN, STORIES } from './data.js';
import { SPECIES, speciesOf, makeSpecies, labFit } from './species.js';
import { FOES, foeOf, makeFoe, showcase } from './foes.js';
import { shot, hasShot } from './shots.js';
import * as A from './audio.js';
import { Stage } from './stage.js';
import { makeLearn, $, el, ico } from './learn.js';
import { makeNote, makeTale, makeFlags, SKIES } from './tale.js';
import { makeWeather, makeForecast } from './weather.js';
import * as store from './store.js';

// ---------- Lúc mở app ----------
// Chỉ khu vườn là phải chờ. Các màn khác, hai tệp giọng đọc lớn và phần chạy không cần mạng thì đợi khu vườn hiện ra rồi mới làm.
// Bé chạm nút chơi sớm cũng được: cô giáo chào ngay, cửa vườn mở khi dựng xong.
const boot = { k: 0, open: false, want: false, hi: false, fresh: false, voice: true }, btn = $('#play');
function bar(k = boot.k) { boot.k = k; const l = $('#load'); if (!l) return; l.textContent = boot.fresh ? 'Đang mở bản mới' : !boot.open ? boot.want ? 'Sắp vào vườn rồi' : 'Đang dựng khu vườn' : boot.voice ? '' : 'Chưa tải được giọng đọc, app đang thử lại. Bé vào chơi trước được.'; l.hidden = !l.textContent; l.style.setProperty('--p', Math.round(k * 100) + '%'); }
/** Nhường trình duyệt một nhịp giữa hai bước, để trang không bị đứng. */
const nap = ms => new Promise(r => { if (ms) { setTimeout(r, ms); return; } const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
/** Làm một việc dài theo từng bước, cứ khoảng 12 phần nghìn giây thì nghỉ một nhịp. */
async function spread(gen) { let t = performance.now(), r; while (!(r = gen.next()).done) if (performance.now() - t > 12) { await nap(); t = performance.now(); } await nap(); return r.value; }
const saved = store.load();
const state = { lang: saved.lang || 'both', sound: true, seen: saved.seen || {}, seeds: saved.seeds || 0, colony: saved.colony || {}, savedAt: saved.savedAt || 0 };
// Tắt tiếng chỉ có hiệu lực tới khi đóng app. Bé hay chạm nhầm nút này, nên lần mở sau phải có tiếng lại.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, langs = () => state.lang === 'both' ? ['vi', 'en'] : [state.lang];
/** Cô giáo chào. Bé chạm sớm thì chào ngay trong lúc chờ. */
const hello = () => { if (boot.hi) return; boot.hi = true; A.say(langs().flatMap(l => [`${l}_say_welcome`, 150])); };
btn.disabled = false; btn.onclick = () => { A.unlock(); if (boot.open) { enter(); return; } if (boot.want) return; boot.want = true; $('#start').classList.add('want'); bar(); voices.then(hello); };

// ---------- Mức hình: app tự hạ khi máy chậm, bố mẹ chọn được trong Góc bố mẹ ----------
// mp: số điểm ảnh tối đa (triệu); dpr: tỉ lệ điểm ảnh tối đa; shadow: cỡ bản đồ bóng, 0 là không có bóng đổ; every: mấy khung hình thì vẽ lại bóng một lần
const QUAL = [
  { mp: 4.2, dpr: 2, shadow: 2048, every: 1, aniso: 8, bump: true },
  { mp: 2.6, dpr: 1.75, shadow: 2048, every: 1, aniso: 4, bump: true },
  { mp: 1.7, dpr: 1.5, shadow: 2048, every: 2, aniso: 2, bump: true },
  { mp: 1.15, dpr: 1.25, shadow: 1024, every: 2, aniso: 1, bump: false },
  { mp: .75, dpr: 1, shadow: 0, every: 2, aniso: 1, bump: false }];
// v: số hiệu cách vẽ. Khi app nhẹ hơn trước thì tăng số này, để máy đã lưu mức thấp được đo lại một lần; lựa chọn của bố mẹ (m) vẫn giữ.
const GKEY = 'the-gioi-loai-kien.gfx', GV = 2, gfx = (() => { let g; try { g = JSON.parse(localStorage.getItem(GKEY)); } catch { /* chưa lưu, hoặc máy chặn */ } return g?.v === GV ? g : { v: GV, ...(g?.m && { m: g.m }) }; })();
const touch = matchMedia('(pointer: coarse)').matches; let q = gfx.m === 'best' ? 0 : gfx.m === 'fast' ? 4 : gfx.q ?? (touch ? 2 : 1), shadowDue = true;
setSharp(touch && gfx.m !== 'best' ? 512 : 1024); have('garden'); fetchTex(['top', 'wall', 'wood']); // xin ảnh ngay, trong lúc máy còn đang dựng
const voices = (async () => { // danh sách câu đọc chưa về thì xin lại, thưa dần. Trong lúc chờ app vẫn chơi được, chỉ là chưa có tiếng
  for (let i = 0; ; i++) try { await A.openVoices(); break; } catch { if (i === 1) { boot.voice = false; if (boot.open) bar(); } await nap(Math.min(30000, 1500 * 2 ** i)); }
  boot.voice = true; if (boot.open) bar(); A.fetchSoon(langs().flatMap(l => [`${l}_say_welcome`, `${l}_say_feed`]));
})();
// Bóng mềm có sẵn của three đọc bản đồ bóng 16 lần cho mỗi điểm. Bản này đọc 4 lần rồi pha theo vị trí: mép bóng vẫn mềm mà nhẹ hơn nhiều.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?#elif defined\( SHADOWMAP_TYPE_VSM \)/, `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 st = shadowCoord.xy * shadowMapSize - 0.5, sf = fract( st ), se = 1.0 / shadowMapSize, uv = ( floor( st ) + 0.5 ) * se;
			shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( se.x, 0.0 ), shadowCoord.z ), sf.x ),
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, se.y ), shadowCoord.z ), texture2DCompare( shadowMap, uv + se, shadowCoord.z ), sf.x ), sf.y );
		#elif defined( SHADOWMAP_TYPE_VSM )`);

// ---------- Dựng cảnh ----------
const canvas = $('#gl'); let renderer; bar(.03); await nap(16);
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: q < 3, powerPreference: 'high-performance' }); }
catch { $('#start').classList.add('fail'); $('#load').textContent = 'Máy này chưa bật được đồ hoạ 3D. Hãy thử mở bằng Chrome hoặc Safari bản mới.'; throw new Error('no webgl'); }
renderer.debug.checkShaderErrors = ['localhost', '127.0.0.1'].includes(location.hostname); /* hỏi lỗi từng chất liệu làm máy phải chờ card, chỉ cần lúc sửa app */ renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
{ // máy không có card đồ hoạ (trình duyệt tự vẽ bằng CPU) thì vào thẳng mức nhẹ nhất
  let name = ''; try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); name = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { /* không đọc được tên card */ }
  if (gfx.q === undefined && !gfx.m && /swiftshader|llvmpipe|software|basic render|warp/i.test(name)) q = 4;
}
setDetail(QUAL[q].aniso, QUAL[q].bump, renderer); bar(.1); await nap();
const fine = q < 2 && (!touch || gfx.m === 'best'); // màn hình nhỏ thì dùng bản ít mặt hơn, nhìn không khác
const world = new THREE.Scene(); world.background = gardenBackdrop(); world.environmentIntensity = .55; world.backgroundIntensity = 1;
const W = await spread(buildWorld(world, fine)); bar(.35);
await have('garden'); const env = world.environment = studioEnv(renderer); await nap();
const cam = new THREE.PerspectiveCamera(34, 1, .5, 400);
const colony = new Colony(world, W, state.colony, onAnt); bar(.5); await nap();
const stage = new Stage();

// ---------- Kiến phóng to ----------
const lab = new THREE.Scene(); lab.background = gardenBackdrop(); lab.environment = env; lab.environmentIntensity = .5; let labCrew = null; const labAnt = newAnt(1, 'worker', 1), labBrood = {};
lab.add(new THREE.HemisphereLight(0xeaf6ff, 0x8a6a40, .9)); const ll = new THREE.DirectionalLight(0xfff0d2, 2.7); ll.position.set(-3, 6, 4); ll.castShadow = true; ll.shadow.mapSize.set(2048, 2048); Object.assign(ll.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 16 }); ll.shadow.bias = -.0004; ll.shadow.normalBias = .01; lab.add(ll);
const labSeg = fine ? 44 : 32;
function* buildLab() {
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.62, .14, 72), tri(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), tex('top'), 1.15, .14)); plate.position.y = -.07; plate.receiveShadow = true; lab.add(plate); yield;
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .4 }), 420), M = new THREE.Matrix4(), c = new THREE.Color(), cs = [0xd8cbb6, 0xc4ad8c, 0xa98660, 0x7a5f48, 0xe4d9c6]; for (let i = 0; i < 420; i++) { const h = n => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, a = h(1) * 6.2832, d = Math.sqrt(h(2)) * 1.5, r = .004 + h(3) ** 5 * .022; M.makeScale(r, r * .8, r).setPosition(Math.cos(a) * d, r * .3, Math.sin(a) * d); m.setMatrixAt(i, M); m.setColorAt(i, c.set(cs[i % 5])); } m.castShadow = m.receiveShadow = true; lab.add(m); yield;
  yield* rugoseSteps(); yield* crewParts(labSeg); labCrew = new AntCrew(lab, 1, { seg: labSeg }); yield;
  for (const [k, g] of [['k_egg', eggGeo], ['k_larva', larvaGeo], ['k_pupa', pupaGeo]]) { const o = new THREE.Mesh(g(Math.round(labSeg * (k === 'k_egg' ? .9 : k === 'k_larva' ? .68 : .77))), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: .5, sheen: .4 })); o.castShadow = o.receiveShadow = true; o.visible = false; o.scale.setScalar(k === 'k_egg' ? 4.6 : k === 'k_larva' ? 2.1 : 2); lab.add(o); labBrood[k] = o; yield; }
}
const labCam = new THREE.PerspectiveCamera(30, 1, .05, 60); let labKind = 'k_worker', labYaw = .5, labPitch = .34, labZoom = 1, labWalk = false, labSpin = true;
const PARTS = { k_worker: { b_head: [.27, .33, 0], b_antenna: [.62, .27, .2], b_eye: [.335, .24, .1], b_jaw: [.47, .17, 0], b_thorax: [.05, .27, 0], b_waist: [-.18, .22, 0], b_belly: [-.48, .36, 0], b_leg: [.04, .20, .32] }, k_soldier: { b_head: [.3, .44, 0], b_antenna: [.8, .3, .24], b_eye: [.43, .3, .16], b_jaw: [.62, .16, 0], b_thorax: [.05, .28, 0], b_waist: [-.18, .22, 0], b_belly: [-.48, .37, 0], b_leg: [.04, .20, .32] }, k_queen: { b_head: [.40, .38, 0], b_antenna: [.75, .32, .2], b_eye: [.44, .28, .12], b_jaw: [.6, .18, 0], b_thorax: [.05, .43, 0], b_waist: [-.26, .30, 0], b_belly: [-.85, .56, 0], b_leg: [.05, .25, .42] } };
const LABSCALE = { k_worker: 1.55, k_soldier: .98, k_queen: .54 };

// ---------- Trạng thái màn hình ----------
let mode = 'feed', view = 'world', W0 = 1, H0 = 1, follow = null, picked = 'honey', size = 1, started = false;
const rig = { x: 0, y: 0, z: 0, d: 60, yaw: 0, pitch: .8, gx: 0, gy: 0, gz: 0, gd: 60, gyaw: 0, gpitch: .8, zoom: 1, px: 0, py: 0, ox: null, oy: 0, lk: 0, lx: 0, lz: 0 };
const app = { state, stage, told: {}, langs, earn, backdrop(v, sc) { view = v; shadowDue = true; need(v); scene(sc); } };
const learn = makeLearn(app);
const L2 = (vi, en) => state.lang === 'en' ? en : vi;
const info = Object.fromEntries([...INFO, ...[...SPECIES, ...FOES].map(s => [s.id, s.vi, s.en, ...s.f])].map(i => [i[0], i]));

const px = () => { const Q = QUAL[q]; return Math.max(.5, Math.min(devicePixelRatio || 1, Q.dpr, Math.sqrt(Q.mp * 1e6 / Math.max(1, W0 * H0)))); };
const shades = {}; // bản đồ bóng theo cỡ. Các cảnh dùng chung vì mỗi lúc chỉ vẽ một cảnh: đỡ tốn bộ nhớ của card
function lights() {
  const n = QUAL[q].shadow, use = new Set(); for (const l of [W.sun, ll, stage.sun]) { l.castShadow = n > 0; if (!n) continue; const s = l === stage.sun ? Math.min(1024, n) : n; use.add(s); l.shadow.mapSize.set(s, s); l.shadow.map = shades[s] ||= new THREE.WebGLRenderTarget(s, s, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); l.shadow.camera.updateProjectionMatrix(); }
  for (const s in shades) if (!use.has(+s)) { shades[s].dispose(); delete shades[s]; } shadowDue = true;
}
function setQ(n, keep) {
  q = Math.max(0, Math.min(4, n)); lights(); setDetail(QUAL[q].aniso, QUAL[q].bump, renderer); renderer.setPixelRatio(px()); renderer.setSize(W0, H0, false);
  if (keep) { if ((gfx.m || 'auto') === 'auto') gfx.q = q; try { localStorage.setItem(GKEY, JSON.stringify(gfx)); } catch { /* máy chặn lưu */ } }
}
/** Dựng chất liệu của một cảnh. Đồ của màn Thời tiết để riêng: làm sau cùng, hoặc khi bé vào màn đó. */
const scenes = { world: () => [world, cam], lab: () => [lab, labCam], stage: () => [stage.scene, stage.cam] };
function compile(k) { const [s, c] = scenes[k](), out = k === 'world' && wx.idle(); if (out) { s.remove(wx.root); wx.ready = false; } renderer.compile(s, c); if (out) s.add(wx.root); }
const linked = () => renderer.info.programs.filter(p => p.isReady()).length / Math.max(1, renderer.info.programs.length);
/** Chờ các luồng phụ của trình duyệt dựng xong mọi chất liệu rồi mới vẽ. Nếu vẽ ngay thì chúng phải dựng lần lượt từng cái: máy chậm sẽ đứng hình, có khi đứng cả các trang khác. */
async function warm(tell) { const t0 = performance.now(); for (let n; performance.now() - t0 < 60000 && (n = linked()) < 1;) { tell?.(n); await nap(40); } }

// ---------- Việc làm dần sau khi khu vườn đã hiện ----------
// Mỗi khung hình làm một ít để hình không khựng. Mỗi việc là một dãy bước; bước trả về true nghĩa là phải chờ, khung hình sau làm tiếp.
const todo = []; let busy = 0, rest = 0; // rest: nghỉ tay tới lúc này, để đoạn máy quay bay vào vườn không khựng
function work(ms) { const t = performance.now(); while (todo.length && performance.now() - t < ms) { const r = todo[0].gen.next(); if (r.done) todo.shift(); else if (r.value) return; } }
/** Bé mở màn này trước lượt thì dựng nốt ngay, màn hình giữ hình cũ tới khi xong. */
async function need(k) {
  const i = todo.findIndex(j => j.k === k); if (i < 0) return; const { gen } = todo.splice(i, 1)[0]; busy++; document.body.classList.add('busy');
  try { for (let r; !(r = gen.next()).done;) if (r.value) await nap(30); } finally { if (!--busy) document.body.classList.remove('busy'); }
}
/** Đổi mức hình trong lúc chơi: giữ nguyên khung hình đang có, dựng xong chất liệu của mức mới rồi mới vẽ tiếp. */
let brew = 0;
async function shift(n, keep) {
  const my = ++brew, now = Math.max(0, Math.min(4, n)), same = QUAL[now].shadow > 0 === QUAL[q].shadow > 0 && QUAL[now].bump === QUAL[q].bump;
  if (!same) { q = now; lights(); setDetail(QUAL[q].aniso, QUAL[q].bump, renderer); compile(view); await warm(); if (my !== brew) return; }
  brew = 0; setQ(now, keep); if (!same) for (const k in scenes) if (k !== view) compile(k);
}
// Người gác tốc độ. Đo khoảng cách giữa các khung hình theo từng đợt chừng hai giây:
// chậm kéo dài thì hạ một mức, chậm hẳn thì hạ liền mấy mức; hạ tới mức nhẹ nhất mà vẫn không nhanh hơn thì máy đang tự giới hạn khung hình chứ không phải do hình nặng, nên trả lại mức cũ và thôi;
// chạy êm lâu ở màn vườn thì thử nâng một mức, mỗi lần mở app một lần, hai lần hỏng thì không thử mức đó nữa.
const gov = { n: 0, sum: 0, slow: 0, skip: 120, ref: null, off: false, good: 0, probe: -1, tried: false };
function watch(ms) {
  if ((gfx.m || 'auto') !== 'auto' || gov.off) return; if (gov.skip > 0) { gov.skip -= Math.min(15, Math.max(1, ms / 17)); return; }
  gov.n++; gov.sum += ms; if (ms > 24) gov.slow++; if (gov.n < 110 && (gov.sum < 2600 || gov.n < 6)) return; // máy rất chậm thì vài khung hình đã đủ biết
  const avg = gov.sum / gov.n, bad = gov.slow / gov.n; gov.n = gov.sum = gov.slow = 0; if (!started && avg < 70) return; // màn chờ chỉ vẽ 30 khung hình mỗi giây
  if (gov.probe >= 0) { const back = gov.probe; gov.probe = -1; gfx.bad ||= {}; if (bad > .25) { gfx.bad[q] = (gfx.bad[q] || 0) + 1; shift(back, true); gov.skip = 30; } else { gfx.bad[q] = 0; setQ(q, true); } return; }
  if (bad > .25) { gov.good = 0; if (q < 4) { gov.ref ||= { avg, q }; shift(q + (avg > 120 ? 4 : avg > 60 ? 2 : 1), true); gov.skip = 30; } else if (gov.ref && avg < 60 && avg > gov.ref.avg * .9) { shift(gov.ref.q, true); gov.off = true; } else gov.ref = null; return; }
  gov.ref = null; gov.good = bad < .04 && view === 'world' ? gov.good + 1 : 0;
  if (gov.good >= 10 && !gov.tried && q > 1 && (gfx.bad?.[q - 1] || 0) < 2) { gov.tried = true; gov.probe = q; shift(q - 1); gov.skip = 30; }
}
function free() { // vùng trống không bị nút che
  const r = { x: 0, y: $('#bar').offsetHeight, w: W0, h: H0 - $('#bar').offsetHeight }, n = $('#nav').getBoundingClientRect(); if (n.width < W0 * .5) { r.x = n.right; r.w = W0 - n.right; } else r.h = n.top - r.y;
  const low = ['#tray', '#castes', '#skies'].map(s => $(s)).find(e => e.offsetHeight); if (low) r.h = low.getBoundingClientRect().top - r.y;
  if (note.open) { const b = $('#note').getBoundingClientRect(); if (b.top > H0 / 2) r.h = Math.min(r.h, b.top - r.y); else { r.h -= b.bottom + 6 - r.y; r.y = b.bottom + 6; } }
  if (['letters', 'blend', 'story', 'song', 'tone'].includes(mode)) { const s = $('#screen'); let t = r.y + r.h; for (const q of s.querySelectorAll('.wordcard,.steps,.strip,.shelf.row,.karaoke,.reader,.askbtn')) if (!q.closest('.head')) t = Math.min(t, q.getBoundingClientRect().top); let hb = 0; for (const q of s.querySelectorAll('.head')) hb = Math.max(hb, q.getBoundingClientRect().bottom - r.y); r.h = Math.max(110, t - r.y - hb - 6); r.y += hb; }
  return r;
}
function resize() { W0 = innerWidth; H0 = innerHeight; renderer.setPixelRatio(px()); renderer.setSize(W0, H0, false); for (const s of [world, lab, stage.scene]) { const t = s.background, k = W0 / H0 / 1.6; t.repeat.set(Math.min(1, k), Math.min(1, 1 / k)); t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2); } note.refit(); rig.ox = null; aim(); learn.resize(); }
let storyScene = null;
function scene(s) { storyScene = s || null; if (!s) { aim(); return; } if (s === 'spider') { if (!colony.foes.has('f_spider')) colony.foes.add('f_spider', 5, 2.6); } else if (s !== 'nest') { const id = s === 'honey' ? 'honey' : 'rice'; if (!colony.foods.some(f => f.id === id)) colony.drop(id, 5, 2.6, s === 'honey' ? 1 : 2); } aim(); }
function aim() { // đặt máy quay theo màn
  if (!started) { rig.box = { x: 0, y: 0, w: W0, h: H0 }; rig.gd = Math.max(56 / W0, 40 / H0) * H0 / 2 / Math.tan(cam.fov * Math.PI / 360); rig.gx = 0; rig.gy = -8; rig.gz = 4; rig.gpitch = .26; rig.gyaw = -.3; return; }
  const b = free(), k = Math.tan(cam.fov * Math.PI / 360); desc.style.bottom = Math.max(8, H0 - b.y - b.h + 8) + 'px'; desc.style.left = (b.x + b.w / 2) + 'px'; desc.style.maxWidth = (b.w - 16) + 'px'; const px = (w, h) => Math.max(w / b.w, h / b.h) * H0 / 2 / k; rig.box = b; if (mode === 'model' && !desc.hidden) {
    if (H0 < 560 && W0 > H0) { const w = Math.round(b.w * .42); desc.style.maxWidth = w + 'px'; desc.style.left = (b.x + w / 2 + 6) + 'px'; b.x += w + 10; b.w -= w + 10; } // điện thoại nằm ngang: lời giới thiệu ở bên trái, kiến ở bên phải
    else b.h = Math.max(150, b.h - desc.offsetHeight - 12); }
  if (mode === 'nest' || storyScene === 'nest') { const q = storyScene === 'nest', tall = b.h > b.w * 1.05; rig.gx = q ? 1 : tall ? -.8 : 0; rig.gy = q ? -15.6 : -11.6; rig.gz = 8.5; rig.gd = q ? px(30, 12) : px(tall ? 34 : 44, 25.5); rig.gyaw = 0; rig.gpitch = .02; }
  else if (mode === 'weather') { // mặt đất, trong tổ, chỗ kiến chúa trẻ đào tổ, hoặc toàn cảnh
    const k = sky.k, tall = b.h > b.w * 1.05, S = k === 'a' ? [tall ? -1 : 0, .4, 1.2, tall ? 25 : 37, tall ? 22 : 15.5, .06, sky.id === 'w_after' ? .4 : .56] : k === 'b' ? [tall ? -.8 : 0, -10.1, 8.5, tall ? 35 : 44, 28.6, 0, .05] : k === 'c' ? [10.3, .5, 2.6, tall ? 11 : 15, tall ? 13 : 8, .12, .5] : [0, tall ? -9 : -8.6, 4, tall ? 47 : 50, 36, .16, .22];
    [rig.gx, rig.gy, rig.gz] = S; rig.gd = px(S[3], S[4]); rig.gyaw = S[5]; rig.gpitch = S[6]; }
  else { const s = storyScene, tall = b.h > b.w * 1.05; rig.gx = s ? 1 : tall ? -1.5 : 0; rig.gy = 0; rig.gz = s ? 4 : .4; rig.gd = s ? px(20, 10) : px(tall ? 24 : 40, tall ? 21 : 15.5); rig.gyaw = s ? 0 : tall ? .12 : .16; rig.gpitch = s ? .72 : .9; }
}
/** first: lần đầu vào vườn, cô giáo đang chào thì không ngắt lời. */
function go(m, first) {
  shadowDue = true; gov.skip = Math.max(gov.skip, 30); mode = m; follow = null; $('#follow').hidden = true; tale.leave(); sky.leave(); if (!first) learn.clear(); storyScene = null; rig.zoom = 1; rig.px = rig.py = 0; document.body.dataset.mode = m; $('#screen').className = ''; tag(null);
  for (const b of $('#nav').children) { const on = b.dataset.m === m; b.classList.toggle('on', on); if (on) { b.setAttribute('aria-current', 'page'); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); } else b.removeAttribute('aria-current'); }
  $('#tray').hidden = m !== 'feed'; $('#castes').hidden = m !== 'model'; $('#skies').hidden = m !== 'weather'; $('#tools').hidden = m !== 'feed'; view = { feed: 'world', nest: 'world', weather: 'world', model: 'lab', story: 'world' }[m] || 'stage'; need(view); if (view !== 'world') wx.off(); desc.hidden = m !== 'nest' && m !== 'model'; if (m === 'nest') describe('hint', true); pinsFor(m);
  if (m === 'letters') learn.letters(); if (m === 'blend') learn.blend(); if (m === 'tone') learn.tones(); if (m === 'story') learn.stories(); if (m === 'song') learn.songs();
  if (m === 'model') { setKind(labKind, true); } const pr = { feed: 'feed', nest: 'nest', model: 'model' }[m]; if (pr && !app.told[pr]) { app.told[pr] = 1; A.later(app.langs().map(l => `${l}_say_${pr}`)); } if (m === 'feed') tale.back(); if (m === 'weather') sky.enter(); aim();
}
// ---------- Thẻ chữ ở trên ----------
let tagT = 0;
function tag(id, vi, en, keep = 6) { const t = $('#tag'); if (!id) { t.hidden = true; return; } t.hidden = false; t.textContent = ''; for (const l of app.langs()) { const s = el('span', l); s.lang = l; s.textContent = l === 'vi' ? vi : en; t.append(s); } { const w = PHYS[id]?.w || foeOf[id]?.w; if (w) { const s = el('small'); s.textContent = app.langs().map(l => w[l === 'vi' ? 0 : 1]).join(' / '); t.append(s); } } tagT = keep; t.dataset.id = id; }
function name(prefix, id, vi, en, fact) { // hiện chữ to và đọc: tên, rồi một câu ngắn
  if (tale.busy) { tag(id, vi, en, 5); return Promise.resolve(false); } // đang kể chuyện thì chỉ hiện chữ, không cắt lời
  tag(id, vi, en, 9); const ids = []; for (const l of app.langs()) { ids.push(`${l}_${prefix}n_${id}`, 150); if (fact) ids.push(`${l}_${prefix}f_${id}`, 250); } return A.say(ids, { onStart: c => { for (const s of $('#tag').children) s.classList.toggle('now', !!s.lang && c.startsWith(s.lang)); } });
}
$('#tag').onclick = () => { const id = $('#tag').dataset.id, f = FOODS.find(f => f.id === id); if (f) name('f', id, f.vi, f.en, true); else if (info[id]) name('i', id, info[id][1], info[id][2], true); };

// ---------- Khi kiến có chuyện ----------
let lastTrail = -99, lastKnock = 0;
function onAnt(e, d) {
  if (!started) return; const w = app.langs();
  if (mode === 'story' && e !== 'land') return; if (e === 'land') { A.sfx.drop(); if (d.ph) A.sfx.mat(d.ph.mat, .7); } if (e === 'stored' && mode === 'nest') A.sfx.seed(); if (e === 'born') { $('#count').textContent = colony.ants.length; persist(); }
  if (mode !== 'feed') { if (e === 'born' && mode === 'nest') A.later(w.map(l => l + '_say_born')); return; }
  const quiet = tale.busy, say = ids => { if (!quiet) A.later(ids); }; // đang kể chuyện thiên địch thì các câu khác nhường lời
  if (e === 'like' || e === 'dislike' || e === 'ignore') { const f = d.d; seen('food', f.id); tag(f.id, f.vi, f.en, 10); say(w.flatMap(l => e === 'like' ? [`${l}_ff_${f.id}`, 200] : [`${l}_say_${e}`, 120, `${l}_ff_${f.id}`, 200])); }
  if (e === 'foe') { seen('foe', d.id); tag(null); } tale.event(e, d);
  if (e === 'alarm' || e === 'call') A.sfx.alarm(); if (e === 'caught' || e === 'slip') A.sfx.no(); if (e === 'saved' || e === 'won' || e === 'shoo') A.sfx.good(); if (e === 'fling' && performance.now() - lastKnock > 200) { lastKnock = performance.now(); A.sfx.mat('crisp', .8); }
  if (e === 'trail' && colony.time - lastTrail > 45) { lastTrail = colony.time; say(w.map(l => l + '_say_trail')); } if (e === 'born') say(w.map(l => l + '_say_born'));
  if (e === 'finished') A.sfx.good(); if (e === 'poke') A.sfx.mat(d.ph.mat); if (e === 'crack') { A.sfx.mat(d.ph.skin ? 'soft' : 'hard'); setTimeout(() => A.sfx.mat('crisp', .7), 60); } if (e === 'knock' && performance.now() - lastKnock > 130) { lastKnock = performance.now(); A.sfx.mat(d.ph.mat, .5); }
}
function seen(kind, id) { const k = kind + ':' + id, n = !state.seen[k]; state.seen[k] = (state.seen[k] || 0) + 1; persist(); return n; }
const COLORS = [0xfaf6e8, 0xf6c22d, 0xe9cf96, 0xe8413e, 0x8cc152, 0xf58d6a];
function earn(kind, id, prize) { const first = seen(kind, id); if (!prize && !first) return; state.seeds++; colony.gain(COLORS[state.seeds % 6], state.seeds % 2 ? 'sweet' : 'protein'); const s = $('#seeds'); $('#seedn').textContent = state.seeds; s.classList.remove('hot'); void s.offsetWidth; s.classList.add('hot'); A.sfx.seed(); persist(); }
let pT; function persist() { clearTimeout(pT); pT = setTimeout(saveNow, 1500); }
function saveNow() { if (!started) return; state.colony = colony.toSave(); store.save({ lang: state.lang, seen: state.seen, seeds: state.seeds, colony: state.colony }); }
setInterval(() => started && !document.hidden && saveNow(), 30000); addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) { saveNow(); A.suspend(); } else A.resume(); });

// ---------- Khay thức ăn ----------
const note = makeNote({ langs: app.langs, resized: () => started && aim() });
const flags = makeFlags({ langs: app.langs, area: () => ({ ...rig.box, w: rig.box.w - (mode === 'feed' ? 62 : 0) }), project: (p, up) => { tmp.set(p.x, p.y + up, p.z); const D = tmp.distanceTo(cam.position); tmp.project(cam); return tmp.z > 1 ? null : [(tmp.x + 1) / 2 * W0, (1 - tmp.y) / 2 * H0, H0 / 2 / Math.tan(cam.fov * Math.PI / 360) / D]; } });
const wx = makeWeather({ scene: world, W, colony, renderer, cam, low: () => q > 2 }), sky = makeForecast({ langs: app.langs, note, flags, colony, wx, box: $('#skies'), small: () => H0 < 560 && W0 > H0, aim: () => { shadowDue = true; rig.zoom = 1; rig.px = rig.py = 0; aim(); }, earn: id => earn('sky', id) });
const tale = makeTale({ langs: app.langs, colony, flags, here: () => started && mode === 'feed', info: id => [info[id][1], info[id][2]] }, note);
function tray() {
  const t = $('#foods'); t.textContent = ''; for (const [g, vi, en] of FOOD_GROUPS) { const box = el('div', 'group'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', vi); const h = el('span', 'glabel'); h.textContent = L2(vi, en); box.append(h); const row = el('div', 'grow'); for (const f of FOODS.filter(f => f.group === g)) { const b = el('button', 'food' + (f.id === picked ? ' on' : '')); b.dataset.id = f.id; b.setAttribute('aria-label', f.vi); const s = el('span'); s.textContent = L2(f.vi, f.en); b.append(shot(f.id), s); grab(b, f); row.append(b); } box.append(row); t.append(box); }
  { const box = el('div', 'group foes'), h = el('span', 'glabel'), row = el('div', 'grow'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Thiên địch'); h.textContent = L2('Thiên địch của kiến', 'Enemies'); box.append(h, row); for (const f of FOES) { const b = el('button', 'food' + (f.id === picked ? ' on' : '')), s = el('span'); b.dataset.id = f.id; b.setAttribute('aria-label', f.vi); s.textContent = L2(f.vi, f.en); b.append(shot(f.id), s); grab(b, f); row.append(b); } t.append(box); }
}
function choose(f) { picked = f.id; for (const b of document.querySelectorAll('.food')) b.classList.toggle('on', b.dataset.id === f.id); $('#sizes').classList.toggle('off', !!foeOf[f.id]); name(foeOf[f.id] ? 'i' : 'f', f.id, f.vi, f.en); hint = 6; }
function grab(b, f) { // chạm để chọn, hoặc kéo thả thẳng xuống đất
  let sx, sy, drag = null; b.onpointerdown = e => { sx = e.clientX; sy = e.clientY; drag = 0; };
  b.onpointermove = e => { if (drag === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (!drag && dy < -14 && -dy > Math.abs(dx)) { drag = 1; b.setPointerCapture(e.pointerId); const g = $('#ghost'); g.textContent = ''; g.append(shot(f.id)); g.hidden = false; } if (drag) { e.preventDefault(); $('#ghost').style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-70%)`; } };
  const end = e => { const was = drag; drag = null; $('#ghost').hidden = true; if (was === 1) { b.skip = true; setTimeout(() => b.skip = false, 60); if (e.type === 'pointerup') { choose(f); dropAt(e.clientX, e.clientY); } } }; b.onpointerup = end; b.onpointercancel = end; b.onclick = () => { if (b.skip) return; A.sfx.tap(); choose(f); };
}
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let hint = 0;
const cast = (x, y, c) => { v2.set(x / W0 * 2 - 1, 1 - y / H0 * 2); ray.setFromCamera(v2, c); return ray; };
function dropAt(x, y) { const h = cast(x, y, cam).intersectObject(W.ground)[0]; if (!h) return false; if (foeOf[picked]) { if (!colony.foes.add(picked, h.point.x, h.point.z)) { const f = foeOf[picked]; name('i', picked, f.vi, f.en, true); } hint = 0; return true; } colony.drop(picked, h.point.x, h.point.z, size); hint = 0; return true; }
[...$('#sizes').children].forEach((b, i) => b.onclick = () => { size = i; A.sfx.tap(); [...$('#sizes').children].forEach((q, k) => { q.classList.toggle('on', k === i); q.setAttribute('aria-pressed', k === i); }); });
$('#tidy').onclick = () => { if (tale.busy) A.hush(); A.sfx.tap(); colony.tidy(); tale.reset(); tag(null); };
$('#enemy').onclick = () => { A.sfx.tap(); const t = $('#foods'), g = $('.group.foes'), far = t.scrollLeft < g.offsetLeft - t.offsetLeft - t.clientWidth / 2; t.scrollTo({ left: far ? g.offsetLeft - t.offsetLeft : 0, behavior: calm ? 'auto' : 'smooth' }); };
$('#scent').onclick = () => { A.sfx.tap(); colony.showTrail = !colony.showTrail; $('#scent').classList.toggle('on', colony.showTrail); $('#scent').setAttribute('aria-pressed', colony.showTrail); };

// ---------- Nhãn bám theo cảnh ----------
let pins = [];
function pinsFor(m) {
  const P = $('#pins'); P.textContent = ''; pins = [];
  if (m === 'nest') for (const k in ROOMS) { const R = ROOMS[k], b = el('button', 'pin'); b.textContent = L2(info[k][1], info[k][2]); b.onclick = () => { A.sfx.tap(); seen('room', k); describe(k); name('i', k, info[k][1], info[k][2], true); }; P.append(b); pins.push({ b, at: () => tmp.set(R.x, R.y + R.ry * 1.02, 8.7) }); }
  if (m === 'model' && (speciesOf[labKind] || foeOf[labKind])) { const b = el('button', 'pin dot'), s = el('span'), p = (speciesOf[labKind] || foeOf[labKind]).spot; b.innerHTML = '<i></i>'; s.textContent = L2(p[0], p[1]); b.append(s); b.onclick = () => { A.sfx.tap(); labSpin = false; name('i', labKind, info[labKind][1], info[labKind][2], true); }; P.append(b); const k = labKind; pins.push({ b, at: () => spotAt(k) }); }
  if (m === 'model' && PARTS[labKind]) for (const k in PARTS[labKind]) { const p = PARTS[labKind][k], b = el('button', 'pin dot'); b.innerHTML = '<i></i>'; const s = el('span'); s.textContent = L2(info[k][1], info[k][2]); b.append(s); b.onclick = () => { A.sfx.tap(); labSpin = false; seen('body', k); for (const q of pins) q.b.classList.toggle('on', q.b === b); name('i', k, info[k][1], info[k][2], true); }; P.append(b); const sc = LABSCALE[labKind] * CASTE[labAnt.caste].size; pins.push({ b, at: () => tmp.set(p[0], p[1], p[2]).multiplyScalar(sc) }); }
}
const tmp = new THREE.Vector3();
function placePins(c) { const rc = pins.map(p => { const v = p.at().project(c); return [(v.x + 1) / 2 * W0, (1 - v.y) / 2 * H0]; }); if (mode === 'model') { const o = pins.map((p, i) => ({ p, x: rc[i][0], y: rc[i][1] })).sort((a, b) => a.y - b.y), dn = []; for (const q of o) { q.w ||= 0; const w = q.p.w ||= q.p.b.offsetWidth; let y = q.y; for (let t = 0; t < 8; t++) { const h = dn.find(z => Math.abs(z.y - y) < 40 && q.x < z.x + z.w + 4 && q.x + w > z.x - 4); if (!h) break; y = h.y + 41; } dn.push({ x: q.x, y, w }); const flip = q.x - 10 + w > W0; if (flip !== !!q.p.flip) { q.p.flip = flip; q.p.b.classList.toggle('flip', flip); } q.p.b.style.transform = `translate(${(flip ? q.x + 14 - w : q.x - 14).toFixed(1)}px,${(y - 20).toFixed(1)}px)`; q.p.b.style.visibility = H0 < 560 && W0 > H0 && rig.box && y + 14 > rig.box.y + rig.box.h ? 'hidden' : ''; } } else pins.forEach((p, i) => { p.w ||= p.b.offsetWidth; p.b.style.transform = `translate(${Math.max(p.w / 2 + 6, Math.min(W0 - p.w / 2 - 6, rc[i][0])).toFixed(1)}px,${rc[i][1].toFixed(1)}px) translate(-50%,-50%)`; }); }
const HOME = ['k_worker', 'k_soldier', 'k_queen', 'k_egg', 'k_larva', 'k_pupa'], TABS = [['home', 'Đàn kiến của bé', 'My ants', HOME], ['kinds', 'Các loài kiến', 'Kinds of ants', SPECIES.map(s => s.id)], ['foes', 'Thiên địch', 'Enemies', FOES.map(f => f.id)]];
const tabOf = k => k[0] === 's' ? 'kinds' : foeOf[k] ? 'foes' : 'home', lastIn = { home: 'k_worker', kinds: 's_weaver', foes: 'f_spider' }; let stripAt = 0;
function castes() {
  const c = $('#castes'), tab = tabOf(labKind); c.textContent = ''; const seg = el('div', 'seg small tabs'); for (const [k, vi, en] of TABS) { const b = el('button', k === tab ? 'on' : ''); b.textContent = L2(vi, en); b.setAttribute('aria-pressed', k === tab); b.onclick = () => { A.sfx.tap(); stripAt = 0; if (k !== tab) setKind(lastIn[k]); }; seg.append(b); }
  const w = el('button', 'walk' + (labWalk ? ' on' : '')); w.textContent = labWalk ? L2('Đứng lại', 'Stop') : L2('Cho đi', 'Walk'); w.onclick = () => { A.sfx.tap(); labWalk = !labWalk; castes(); }; const top = el('div', 'caserow'); top.append(seg); if (PARTS[labKind] || tab === 'kinds' || (tab === 'foes' && labKind !== 'f_antlion')) top.append(w); c.append(top);
  const row = el('div', tab === 'home' ? 'caserow' : 'caserow pics'); for (const k of TABS.find(t => t[0] === tab)[3]) { const b = el('button', k === labKind ? 'on' : ''); if (tab !== 'home' && hasShot(k)) b.append(shot(k)); const s = el('span'); s.textContent = L2(info[k][1], info[k][2]); b.append(s); b.onclick = () => { A.sfx.tap(); stripAt = row.scrollLeft; setKind(k); }; b.dataset.k = k; row.append(b); } c.append(row); row.scrollLeft = stripAt; const on = row.querySelector('.on'); if (on && (on.offsetLeft < row.scrollLeft || on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollLeft = on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2; }
// Loài khác và thiên địch chỉ dựng khi bé mở tới, giữ lại vài con gần nhất
const extra = new Map();
function labExtra(k) {
  let e = extra.get(k); if (e) { extra.delete(k); extra.set(k, e); return e; } const g = new THREE.Group(); lab.add(g);
  if (speciesOf[k]) { const made = makeSpecies(k, labSeg), crew = new AntCrew(g, 1, { seg: labSeg, made }); e = { g, crew, scale: labFit(made), tilt: made.tilt || 0, fit: made.fit }; } else { const v = { f_spider: 1.42, f_raid: 1, f_centipede: 1, f_antlion: 1.35 }[k]; e = { g, foe: makeFoe(k, g, true), scale: v }; }
  extra.set(k, e); if (extra.size > 5) { const [k0, o] = extra.entries().next().value; extra.delete(k0); lab.remove(o.g); freeFood(o.g); } return e;
}
function spotAt(k) { if (k === 'f_centipede') return tmp.copy(labExtra(k).foe.tip || tmp.set(1, 0, 0)).add(new THREE.Vector3(.1, .08, 0)); const e = labExtra(k), p = (speciesOf[k] || foeOf[k]).spot[2]; return tmp.set(p[0], p[1], p[2]).multiplyScalar(k === 'f_raid' ? 1.55 : e.scale); }
function setKind(k, quiet) {
  const other = tabOf(k) !== 'home'; labKind = k; lastIn[tabOf(k)] = k; labSpin = true; labAnt.caste = { k_soldier: 'soldier', k_queen: 'queen' }[k] || 'worker'; const e = other && labExtra(k); labAnt.scale = other ? e.scale : LABSCALE[k] || 1; labAnt.tilt = other ? -(e.tilt || 0) : 0; if (other) labYaw = .62; for (const [i, x] of extra) x.g.visible = i === k; for (const q in labBrood) labBrood[q].visible = q === k; castes(); if (mode === 'model') { pinsFor('model'); describe(k, true); aim(); }
  if (!quiet) { seen(k[0] === 's' ? 'species' : foeOf[k] ? 'foe' : 'kind', k); name('i', k, info[k][1], info[k][2], true); } else tag(k, info[k][1], info[k][2], 9);
}

// ---------- Mô tả từng nơi trong tổ, hiện phía dưới khi rê chuột hoặc chạm ----------
const DESC = {
  hint: ['Trong tổ kiến', 'Rê chuột, hoặc chạm, vào từng nơi trong tổ để đọc mô tả ở đây.', 'Inside the nest', 'Move the mouse over a place in the nest, or tap it, to read about it here.'],
  r_queen: ['Phòng kiến chúa', 'Phòng sâu nhất và yên tĩnh nhất tổ. Kiến chúa nằm ở đây đẻ trứng. Kiến thợ đứng quanh để cho chúa ăn, lau mình cho chúa và bế trứng sang phòng em bé.', "The queen's room", 'The deepest and quietest room. The queen lays her eggs here. Workers feed her, clean her and carry the eggs to the nursery.'],
  r_nursery: ['Phòng em bé', 'Trứng, ấu trùng và nhộng được xếp thành từng nhóm. Kiến thợ liếm sạch từng em, cho ấu trùng ăn, và bế các em tới chỗ ấm và ẩm vừa đủ.', 'The nursery', 'Eggs, larvae and pupae lie in separate groups. Workers lick them clean, feed the larvae and move them to where it is warm and damp enough.'],
  r_store: ['Kho thức ăn', 'Hạt và vụn thức ăn khô được cất ở đây, gần mặt đất cho khô ráo. Món bé cho ăn ở màn Cho ăn sẽ được tha về đúng phòng này.', 'The pantry', 'Seeds and dry crumbs are kept here, close to the surface where it stays dry. The food you give the ants ends up in this room.'],
  r_rest: ['Phòng nghỉ', 'Kiến thợ đi kiếm ăn về thì nghỉ ở đây. Kiến ngủ từng giấc rất ngắn, nhưng một ngày ngủ rất nhiều lần. Ở đây kiến no còn mớm thức ăn cho kiến đói.', 'The resting room', 'Foragers rest here when they come home. Ants take very short naps, many times a day. Here a full ant also shares food with a hungry one, mouth to mouth.'],
  r_trash: ['Phòng rác', 'Vỏ hạt và thức ăn hỏng được mang tới đây, thật xa phòng em bé, để tổ không bị mốc và các em bé không bị bệnh.', 'The trash room', 'Seed husks and spoiled food go here, far from the nursery, so the nest does not get mouldy and the babies stay healthy.'],
  tunnel: ['Đường hầm', 'Đường đi nối các phòng với nhau. Kiến dùng hàm gặm từng viên đất nhỏ rồi tha lên mặt đất. Trong hầm rất tối, kiến tìm đường bằng râu và bằng mùi.', 'Tunnel', 'Tunnels join the rooms. Ants bite off tiny lumps of soil and carry them up to the surface. It is dark in here, so ants find their way by touch and smell.'],
  door: ['Cửa tổ', 'Lối ra vào của cả đàn. Đất đào lên được đắp thành một ụ tròn quanh cửa.', 'The nest entrance', 'The way in and out for the whole colony. The soil the ants dig out is piled in a ring around it.'],
  soil: ['Đất', 'Đất quanh tổ giữ cho bên trong mát và ẩm. Càng xuống sâu thì càng ít bị nóng, lạnh thất thường, nên trứng và kiến chúa ở tầng sâu.', 'Soil', 'The soil keeps the nest cool and damp. The deeper it is, the steadier the temperature, which is why the eggs and the queen stay deep down.'],
  top: ['Mặt đất', 'Nơi kiến thợ đi kiếm ăn. Tìm thấy thức ăn, kiến để lại một vệt mùi trên đường về, để các bạn lần theo.', 'The surface', 'Where the workers look for food. An ant that finds food leaves a smell trail on her way home for the others to follow.']
};
for (const k of ['k_worker', 'k_soldier', 'k_queen', 'k_egg', 'k_larva', 'k_pupa']) { const i = info[k], up = t => t[0].toUpperCase() + t.slice(1); DESC[k] = [up(i[1]), i[3], up(i[2]), i[4]]; }
for (const s of [...SPECIES, ...FOES]) { const up = t => t[0].toUpperCase() + t.slice(1); DESC[s.id] = [up(s.vi), s.f[0], up(s.en), s.f[1]]; }
DESC.k_worker[1] += ' Trong tổ, kiến thợ còn dọn rác và bế em bé đi chỗ khác.'; DESC.k_soldier[1] += ' Kiến lính cắn vỡ hạt cứng và canh giữ tổ.'; DESC.k_queen[1] += ' Chúa to gấp mấy lần kiến thợ và có thể sống nhiều năm.';
const desc = el('div'); desc.id = 'desc'; desc.hidden = true; desc.setAttribute('aria-live', 'polite'); document.body.append(desc);
function describe(k, force) { if (!DESC[k] || (desc.dataset.k === k && !force)) return; desc.dataset.k = k; const d = DESC[k]; desc.textContent = ''; for (const l of app.langs()) { const p = el('p', l), b = el('b'); p.lang = l; b.textContent = d[l === 'vi' ? 0 : 2]; p.append(b, d[l === 'vi' ? 1 : 3]); desc.append(p); }
  const s = speciesOf[k]; if (!s) return; const vi = state.lang !== 'en', n = s.mm[1] / 7, box = el('div', 'grains'), num = x => vi ? String(x).replace('.', ',') : String(x); for (let i = 0; i < Math.ceil(n - .05); i++) { const g = el('i'); g.style.setProperty('--w', Math.min(1, n - i)); box.append(g); }
  const t = el('span'); t.textContent = vi ? `Dài ${num(s.mm[0])} đến ${num(s.mm[1])} mm (mỗi hạt gạo khoảng 7 mm). ${s.where[0]}.` : `${s.mm[0]} to ${s.mm[1]} mm long (a rice grain is about 7 mm). ${s.where[1]}.`; box.append(t); desc.append(box); }
const wallP = new THREE.Plane(new THREE.Vector3(0, 0, 1), -WALL), hit = new THREE.Vector3();
function nestAt(x, y) {
  let best = null, bd = 20; for (const a of colony.ants) if ((mode === 'weather' && sky.k === 'a') === (a.layer !== 'nest')) { tmp.copy(a.pos).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * W0 - x, (1 - tmp.y) / 2 * H0 - y) / (a.caste === 'queen' ? 2.2 : 1); if (d < bd) { bd = d; best = a; } } if (best) return 'k_' + best.caste;
  if (!cast(x, y, cam).ray.intersectPlane(wallP, hit)) return 'top'; for (const b of colony.brood) if (Math.hypot(b.x - hit.x, b.y - hit.y) < .45) return 'k_' + b.k;
  return hit.y > ground(hit.x, TANK.zf) - .1 ? 'top' : placeAt(hit.x, hit.y);
}
canvas.addEventListener('pointermove', e => { if (mode === 'nest' && view === 'world' && e.pointerType === 'mouse' && !ptr.size) describe(nestAt(e.clientX, e.clientY)); });

// ---------- Ngón tay ----------
const ptr = new Map(); let moved = 0, pinch = 0, hold = null; // hold: món bé đang chạm hoặc đang kéo
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spot = (x, y) => cast(x, y, cam).ray.intersectPlane(floor, tmp);
function foodAt(x, y) {
  if (mode !== 'feed' || view !== 'world') return null; const h = cast(x, y, cam).intersectObjects(colony.foods.map(f => f.o), true)[0]; if (h) return h.object.userData.food;
  let best = null, bd = 24; for (const f of colony.foods) { tmp.copy(f.o.position).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * W0 - x, (1 - tmp.y) / 2 * H0 - y); if (d < bd) { bd = d; best = f; } } return best; // món bé xíu thì cho chạm rộng tay hơn
}
function carryTo(x, y) { const p = spot(x, y); if (!p) return; const n = performance.now(), dt = Math.max(8, n - hold.t) / 1000, k = Math.min(1, dt * 14); hold.vx += ((p.x + hold.ox - hold.lx) / dt - hold.vx) * k; hold.vz += ((p.z + hold.oz - hold.lz) / dt - hold.vz) * k; hold.lx = p.x + hold.ox; hold.lz = p.z + hold.oz; hold.t = n; colony.carry(hold.f, hold.lx, hold.lz); }
function release() { if (hold?.on) { const late = performance.now() - hold.t > 110; colony.letGo(hold.f, late ? 0 : hold.vx, late ? 0 : hold.vz); } hold = null; }
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { moved = 0; const f = foodAt(e.clientX, e.clientY); if (f) { const p = spot(e.clientX, e.clientY); hold = p && { f, ox: f.x - p.x, oz: f.z - p.z, lx: f.x, lz: f.z, vx: 0, vz: 0, t: performance.now() }; } } if (ptr.size === 2) { release(); const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; } };
canvas.onpointermove = e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(pinch / d); pinch = d; pan(dx / 2, dy / 2); return; } if (moved < 9) return; if (hold) { if (hold.f.gone) { hold = null; return; } if (hold.on === undefined) { hold.on = colony.grab(hold.f); if (hold.on) hint = 0; } if (hold.on) carryTo(e.clientX, e.clientY); return; } if (view === 'lab') { labSpin = false; labYaw -= dx * .008; labPitch = Math.max(-.05, Math.min(1.45, labPitch + dy * .006)); } else if (mode === 'feed' && !follow && rig.zoom > .97) { rig.gyaw = Math.max(-1, Math.min(1, rig.gyaw - dx * .004)); rig.gpitch = Math.max(.22, Math.min(1.4, rig.gpitch + dy * .004)); } else pan(dx, dy); };
canvas.onpointerup = canvas.onpointercancel = e => { ptr.delete(e.pointerId); if (hold?.on !== undefined) moved = 99; release(); if (e.type === 'pointerup' && moved < 9) tapAt(e.clientX, e.clientY); };
canvas.onwheel = e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); };
function zoom(k) { if (view === 'lab') labZoom = Math.max(.35, Math.min(1.5, labZoom * k)); else if (view === 'world') { rig.zoom = Math.max(.16, Math.min(1.12, rig.zoom * k)); clampPan(); } }
function pan(dx, dy) { if (view !== 'world' || follow) return; const k = rig.d * 2 * Math.tan(cam.fov * Math.PI / 360) / H0; rig.px -= dx * k; rig.py += dy * k; clampPan(); }
function clampPan() { const m = Math.max(0, 1 - rig.zoom), t = innerHeight > innerWidth ? 9 : 0; rig.px = Math.max(-21 * m - t, Math.min(21 * m + t, rig.px)); rig.py = Math.max(-12 * m, Math.min(11 * m, rig.py)); }
function tapAt(x, y) {
  if (view !== 'world' || mode === 'story') return; if (mode === 'weather') { if (A.speaking()) return; const k = nestAt(x, y), i = info[k]; if (i && (sky.k !== 'a' || k[0] === 'k')) { A.sfx.tap(); name('i', k, i[1], i[2]); } return; } if (mode === 'nest') describe(nestAt(x, y)); let best = null, bd = 30; for (const a of colony.ants) { tmp.copy(a.pos).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * W0 - x, (1 - tmp.y) / 2 * H0 - y); if (d < bd && (mode === 'nest') === (a.layer === 'nest')) { bd = d; best = a; } }
  if (mode === 'feed') { const e = colony.foes.pick((p, up) => { tmp.copy(p); tmp.y += up * .5; const D = tmp.distanceTo(cam.position); tmp.project(cam); return [(tmp.x + 1) / 2 * W0, (1 - tmp.y) / 2 * H0, up * H0 / 2 / Math.tan(cam.fov * Math.PI / 360) / D]; }, x, y); if (e) { A.sfx.tap(); colony.foes.shoo(e); name('i', e.id, e.d.vi, e.d.en, true); return; } }
  const f = foodAt(x, y); if (f) { colony.poke(f); name('f', f.id, f.d.vi, f.d.en, true); return; }
  if (best && bd < (mode === 'feed' ? 20 : 30)) { follow = best; $('#follow').hidden = false; const k = 'k_' + best.caste; A.sfx.tap(); name('i', k, info[k][1], info[k][2]); return; } if (mode === 'feed') dropAt(x, y);
}
$('#unfollow').onclick = () => { A.sfx.tap(); follow = null; $('#follow').hidden = true; aim(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && follow) $('#unfollow').click(); });

// ---------- Thanh trên ----------
function lang(l) { state.lang = l; for (const b of $('#lang').children) { b.classList.toggle('on', b.dataset.l === l); b.setAttribute('aria-pressed', b.dataset.l === l); } document.documentElement.lang = l === 'en' ? 'en' : 'vi'; for (const b of $('#nav').children) b.lastElementChild.textContent = l === 'en' ? b.dataset.en : b.dataset.vi; $('#nav [data-m=tone]').hidden = l === 'en'; $('#unfollow span').textContent = L2('Về sân kiến', 'Back'); }
for (const b of $('#lang').children) b.onclick = () => { A.unlock(); A.sfx.tap(); lang(b.dataset.l); app.told = {}; tray(); castes(); if (started) { const id = sky.id; go(mode === 'tone' && state.lang === 'en' ? 'blend' : mode); if (id) sky.play(id); persist(); } };
const quiet = el('button', 'pill'); Object.assign(quiet, { type: 'button', id: 'muted', hidden: true, onclick: () => mute(false) }); $('#nav').before(quiet); let quietT; // dòng nhắc là tiếng đang tắt
function soundBtn() { const b = $('#sound'), yes = state.sound; b.innerHTML = ico(yes ? 'ear' : 'mute'); b.classList.toggle('off', !yes); b.setAttribute('aria-label', yes ? 'Tắt tiếng' : 'Bật tiếng'); if (yes) quiet.hidden = true; }
function mute(off) { state.sound = !off; A.setSound(!off); soundBtn(); if (off) A.sound.hint(); else A.sfx.good(); }
A.sound.hint = () => { quiet.innerHTML = ico('mute') + `<span>${L2('Đang tắt tiếng, chạm để bật', 'Sound is off, tap to turn on')}</span>`; quiet.hidden = false; clearTimeout(quietT); quietT = setTimeout(() => { quiet.hidden = true; }, 5000); };
$('#sound').onclick = () => mute(state.sound);
/** Góc bố mẹ: tiếng đang thế nào. tried: vừa bấm Thử tiếng xong. */
function soundUI(tried) {
  const n = A.tally.cut, web = A.ios ? 'Safari' : 'Chrome', inApp = /FBAN|FBAV|Zalo|Instagram|Line\/|musical_ly|Bytedance/i.test(navigator.userAgent); $('#loa').textContent = !state.sound ? 'Tiếng đang tắt bằng nút loa ở góc trên. Chạm Thử tiếng để bật lại.' : started && A.asleep() ? 'Điện thoại đang giữ loa, thường là do có cuộc gọi hoặc app khác đang phát tiếng. Xong việc đó, chạm Thử tiếng.' : (tried ? 'Bố mẹ nghe thấy tiếng chuông và lời chào là được. Nếu không nghe: tăng âm lượng, ngắt tai nghe hoặc loa Bluetooth, rồi thử lại.' : 'Nếu không nghe tiếng, chạm Thử tiếng.') + (n ? ` Từ lúc mở app, máy đã ngắt tiếng ${n} lần và app đã tự bật lại.` : '') + (inApp ? ` App đang mở bên trong một app khác, như Facebook. Hay mất tiếng thì mở lại bằng ${web}.` : '');
}
for (const b of $('#nav').children) { const p = ['apple', 'nest', 'rain', 'ant', 'teacher', 'sing'].indexOf(b.dataset.p); if (p >= 0) { const i = el('span', 'pic nv'); i.style.backgroundPosition = p * 20 + '% 0'; b.prepend(i); } b.onclick = () => { A.unlock(); A.sfx.tap(); go(b.dataset.m); }; }
pwa($('#report'), () => !started && !boot.want && !dlg.open, () => { boot.fresh = true; btn.disabled = true; bar(); });
$('#report').insertAdjacentHTML('beforebegin', '<h3>Âm thanh</h3><p id="loa" role="status"></p><button type="button" id="try" class="plain">Thử tiếng</button><h3>Con đã học</h3>');
$('#try').onclick = async () => { if (!state.sound) mute(false); A.unlock(true); await A.awake(2500); A.sfx.good(); A.say([700, ...langs().map(l => `${l}_say_welcome`)]); await nap(900); soundUI(true); };
const dlg = $('#parents'); $('#adult').onclick = () => { report(); soundUI(); gfxUI(); dlg.showModal(); };
function gfxUI() { const m = gfx.m || 'auto'; for (const b of $('#gfx').children) { const on = b.dataset.g === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } $('#gfxnote').textContent = m === 'auto' ? `App tự chọn mức hình theo sức máy, hiện ở mức ${5 - q} trên 4. Nếu vẫn thấy giật, hãy chọn Nhẹ nhất.` : m === 'best' ? 'Hình nét nhất, hợp với máy mạnh. Nếu thấy giật, hãy chọn Tự động.' : 'Hình mờ hơn và không có bóng đổ, đổi lại chạy mượt trên máy yếu.'; }
for (const b of $('#gfx').children) b.onclick = () => { A.sfx.tap(); gfx.m = b.dataset.g; Object.assign(gov, { n: 0, sum: 0, slow: 0, skip: 60, ref: null, off: false, good: 0, probe: -1 }); shift(gfx.m === 'best' ? 0 : gfx.m === 'fast' ? 4 : Math.max(1, gfx.q ?? 1), true); gfxUI(); }; $('#close').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
function report() {
  const n = p => Object.keys(state.seen).filter(k => k.startsWith(p)).length, rows = [['Chữ tiếng Việt đã nghe', n('letter:vi'), LETTERS_VI.length], ['Chữ tiếng Anh đã nghe', n('letter:en'), LETTERS_EN.length], ['Tiếng Việt đã nối vần', n('blend:vi'), WORDS.length], ['Từ tiếng Anh đã ghép', n('blend:en'), BLEND_EN.flat().length], ['Truyện đã đọc hết', n('story:'), STORIES.length], ['Món đã cho kiến thử', n('food:'), FOODS.length], ['Loài kiến đã xem', n('species:'), SPECIES.length], ['Thiên địch đã gặp', n('foe:'), FOES.length], ['Kiểu thời tiết đã xem', n('sky:'), SKIES.length]];
  $('#report').textContent = ''; for (const [t, a, b] of rows) { const r = el('div', 'row'); const s = el('span'); s.textContent = t; const m = el('span', 'meter'); m.style.setProperty('--p', Math.min(100, a / b * 100) + '%'); const c = el('b'); c.textContent = `${a}/${b}`; r.append(s, m, c); $('#report').append(r); }
  $('#colony').textContent = `Đàn có ${colony.ants.length} con kiến, trong đó có ${colony.soldiers()} kiến lính, ${colony.brood.length} em bé kiến, đã nở thêm ${colony.born} con.`; $('#reset').textContent = 'Nuôi đàn kiến mới'; $('#reset').dataset.sure = '';
}
$('#reset').onclick = () => { const b = $('#reset'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Chạm lần nữa để thay đàn mới'; return; } state.colony = {}; started = false; store.save({ lang: state.lang, seen: state.seen, seeds: state.seeds, colony: {} }); setTimeout(() => location.reload(), 900); };

// ---------- Vòng lặp ----------
let last = 0, fno = 0;
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden || window.__app.still || brew || busy) { last = 0; return; }
  const gap = t - last; if (last && gap < (started ? 10 : 28)) return; // màn 120 Hz trở lên: vẽ 60 khung hình mỗi giây là đủ mượt, máy đỡ nóng; màn chờ thì 30 là đủ
  if (todo.length) { gov.skip = Math.max(gov.skip, 20); if (t > rest) work(started ? 5 : 16); } if (last) watch(gap); last = t; tick(Math.min(.05, gap / 1000 || .016));
}
function tick(dt) {
  if (shadowDue || ++fno % QUAL[q].every === 0) { renderer.shadowMap.needsUpdate = true; shadowDue = false; }
  colony.step(dt); tale.tick(dt); if (view === 'world' && !wx.idle()) { wx.tick(dt, W0 / H0, mode === 'weather' && sky.k !== 'a' && sky.k !== 'c'); A.breathe(wx.loud()); } if (tagT > 0 && (tagT -= dt) <= 0 && mode !== 'model') tag(null); if (hint > 0) hint -= dt;
  const ring = $('#hint'); ring.hidden = !(mode === 'feed' && hint > 0 && !colony.foods.length);
  if (view === 'world') {
    colony.draw(cam, H0 * renderer.getPixelRatio() / 2 / Math.tan(cam.fov * Math.PI / 360)); W.focus(rig.x, rig.y, rig.z, rig.d * .36); W.lip.visible = mode === 'nest' || !started; const b = rig.box || (rig.box = free()), e = Math.min(1, dt * (calm ? 30 : 3.2)); let gx = rig.gx + rig.px, gy = rig.gy, gz = rig.gz, gd = rig.gd * rig.zoom, yaw = rig.gyaw, pit = rig.gpitch; const inside = mode === 'nest' || (mode === 'weather' && sky.k !== 'a' && sky.k !== 'c'); if (inside) gy += rig.py; else gz -= rig.py;
    { const at = mode === 'feed' && !follow && !calm && rig.zoom > .97 ? tale.look() : null, k = Math.min(1, dt * 1.7); if (at) { const m = rig.lk < .02 ? 1 : k; rig.lx += (at.x - rig.lx) * m; rig.lz += (at.z - rig.lz) * m; } rig.lk += ((at ? 1 : 0) - rig.lk) * k; if (rig.lk > .002) { gx += (rig.lx - gx) * (b.w > b.h ? .35 : .55) * rig.lk; gz += (rig.lz - gz) * .35 * rig.lk; gd *= 1 - .16 * rig.lk; } } // đang kể thì máy quay ngả nhẹ về phía con vật
    if (follow) { const s = follow.scale * CASTE[follow.caste].size; gx = follow.pos.x; gy = follow.pos.y + .2; gz = follow.pos.z; gd = 9 + s * 3.4; if (follow.layer === 'nest') { yaw = .22; pit = .3; } else { yaw = .3; pit = .5; } }
    const q = follow ? Math.min(1, dt * 6) : e; rig.x += (gx - rig.x) * q; rig.y += (gy - rig.y) * q; rig.z += (gz - rig.z) * q; rig.d += (gd - rig.d) * e; rig.yaw += (yaw - rig.yaw) * e; rig.pitch += (pit - rig.pitch) * e;
    const cp = Math.cos(rig.pitch); cam.position.set(rig.x + Math.sin(rig.yaw) * cp * rig.d, rig.y + Math.sin(rig.pitch) * rig.d, rig.z + Math.cos(rig.yaw) * cp * rig.d); cam.lookAt(rig.x, rig.y, rig.z); { const ox = W0 / 2 - (b.x + b.w / 2), oy = H0 / 2 - (b.y + b.h / 2); if (rig.ox === null || calm) { rig.ox = ox; rig.oy = oy; } rig.ox += (ox - rig.ox) * e; rig.oy += (oy - rig.oy) * e; } cam.aspect = W0 / H0; cam.setViewOffset(W0, H0, rig.ox, rig.oy, W0, H0); cam.updateMatrixWorld(); if (mode === 'nest') placePins(cam); if (mode === 'feed') tale.flags(dt); if (mode === 'weather') sky.tags(dt); renderer.render(world, cam);
  } else if (view === 'lab') {
    if (labSpin && !calm) labYaw += dt * .16; labAnt.t += dt; labAnt.gait += ((labWalk ? 1 : 0) - labAnt.gait) * Math.min(1, dt * 6); if (labWalk) labAnt.phase += dt * 1.1; labAnt.feel = .22; labAnt.pos.set(0, 0, 0); labCrew.begin(); if (PARTS[labKind]) labCrew.add(labAnt); labCrew.end(); { const e = extra.get(labKind); if (e?.crew) { e.crew.begin(); e.crew.add(labAnt); e.crew.end(); } else if (e?.foe) showcase(labKind, e.foe, labAnt.t, e.scale, labAnt.gait); } if (labKind === 'k_larva') labBrood.k_larva.rotation.y = Math.sin(labAnt.t * 1.3) * .12;
    const b = rig.box || free(), need = Math.max(2.75 / b.w, 1.75 / b.h) * H0, d = need / 2 / Math.tan(labCam.fov * Math.PI / 360) * labZoom, cp = Math.cos(labPitch); labCam.position.set(Math.sin(labYaw) * cp * d, .2 + Math.sin(labPitch) * d, Math.cos(labYaw) * cp * d); labCam.lookAt(0, .2, 0); labCam.aspect = W0 / H0; labCam.setViewOffset(W0, H0, W0 / 2 - (b.x + b.w / 2), H0 / 2 - (b.y + b.h / 2), W0, H0); labCam.updateMatrixWorld(); placePins(labCam); renderer.render(lab, labCam);
  } else { stage.frame(W0, H0, rig.box || free()); stage.step(dt); learn.place(); renderer.render(stage.scene, stage.cam); }
}
new MutationObserver(() => { if (['letters', 'blend', 'tone', 'story', 'song'].includes(mode)) requestAnimationFrame(aim); }).observe($('#screen'), { childList: true, subtree: true });

// ---------- Mở app ----------
if (location.hash !== '#test') renderer.setAnimationLoop(null);
canvas.addEventListener('webglcontextrestored', () => { saveNow(); location.reload(); }); // máy thu lại card đồ hoạ (hay gặp khi để app chạy nền lâu): có lại thì mở lại app
/** Đo một khung hình thật, tính cả lúc card vẽ xong, để chọn mức hình ngay từ đầu. */
function gauge() { const g = renderer.getContext(), p = new Uint8Array(4), one = () => { const t = performance.now(); shadowDue = true; tick(0); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); return performance.now() - t; }; one(); return Math.min(one(), one()); }
lights(); compile('world'); await nap(); // chất liệu được dựng ở luồng phụ trong lúc máy làm các việc dưới đây
lang(state.lang); tray(); soundBtn(); castes(); $('#seedn').textContent = state.seeds; $('#count').textContent = colony.ants.length;
for (const [k, i] of [['#tidy', 'broom'], ['#scent', 'scent'], ['#enemy', 'spider'], ['#adult', 'people'], ['#close', 'x']]) $(k).innerHTML = ico(i); $('#unfollow').prepend(el('i', '', ico('back')));
$('#nav').hidden = $('#tray').hidden = $('#tools').hidden = true; mode = 'feed'; rig.gyaw = .3; resize(); rig.box = { x: 0, y: 0, w: W0, h: H0 }; Object.assign(rig, { x: 0, y: -9, z: 4, d: 110, yaw: -.35, pitch: .3 }); addEventListener('resize', resize);
function enter() { if (started) return; started = true; rest = performance.now() + 1000; document.body.classList.add('in'); $('#start').remove(); $('#nav').hidden = false; app.told.feed = 1; go('feed', true); voices.then(() => { if (mode !== 'feed') return; hello(); A.later(langs().flatMap(l => [`${l}_say_feed`, 150])); }); hint = 14; }
await spread(function* () { for (let i = 0; i < 260; i++) { colony.step(.05); if (i % 10 === 9) yield; } }()); bar(.65);
await settled(); await warm(n => bar(.65 + .3 * n));
if ((gfx.m || 'auto') === 'auto' && gfx.q === undefined && q < 4) { const ms = gauge(), by = ms > 120 ? 4 : ms > 60 ? 2 : ms > 40 ? 1 : 0; if (by) await shift(q + by, true); else setQ(q, true); } // đo một lần rồi nhớ, lần mở sau vào thẳng mức đó
store.connect(state.savedAt, v => { Object.assign(state, { seen: v.seen || {}, seeds: v.seeds || 0 }); $('#seedn').textContent = state.seeds; if (!started && v.colony?.ants) { while (colony.ants.length < Math.min(60, v.colony.ants)) colony.spawn(colony.soldiers() < (v.colony.soldiers || Math.ceil(v.colony.ants / 6)) ? 'soldier' : 'worker'); if (v.colony.stores) { colony.stores = v.colony.stores; colony.drawStores(); } colony.born = v.colony.born || 0; $('#count').textContent = colony.ants.length; } });
window.__app = { colony, wx, sky, tale, note, go, tick, rig, learn, stage, state, A, tapAt, choose, set follow(a) { follow = a; $('#follow').hidden = false; }, setKind, hold: () => hold, cam, gl: renderer, world, lab, gov, setQ, shift, watch, gauge, gfx, q: () => q, brew: () => brew, left: () => todo.length };
shadowDue = true; tick(0); canvas.classList.remove('wait'); requestAnimationFrame(frame);
boot.open = true; bar(1); if (boot.want) enter(); try { sessionStorage.removeItem('again'); } catch { /* máy chặn lưu */ }

// ---------- Phần còn lại, làm dần ----------
/** Vẽ nháp một cảnh vào đúng một điểm ảnh, để card nhận hình khối và ảnh từ bây giờ. Ngay sau đó khu vườn được vẽ đè lên. */
function draft(k, shade) { const [s, c] = scenes[k](); renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); if (shade) shadowDue = renderer.shadowMap.needsUpdate = true; renderer.render(s, c); renderer.setScissorTest(false); }
/** Dựng chất liệu, chờ xong rồi vẽ nháp từng món một. Bé đang chờ màn này (busy) thì khỏi vẽ nháp, vào vẽ thật luôn. */
function* finish(k) {
  yield; compile(k); for (const t0 = performance.now(); (linked() < 1 || pending()) && performance.now() - t0 < 12000;) yield true;
  const L = scenes[k]()[0].children.filter(o => o.visible && !o.isLight); for (const o of L) { if (busy) return; for (const x of L) x.visible = x === o; draft(k); for (const x of L) x.visible = true; yield; } if (!busy) draft(k, true);
}
const chore = (k, gen) => todo.push({ k, gen });
chore('near', colony.detail());
chore('food', function* () { // chất liệu của mọi món ăn và thiên địch: có sẵn thì lần đầu thả xuống không bị khựng
  for (const f of FOODS) { const o = makeFood(f.id); renderer.compile(o, cam, world); freeFood(o); yield; }
  for (const f of FOES) { const o = new THREE.Group(); makeFoe(f.id, o, false); renderer.compile(o, cam, world); freeFood(o); yield; }
}());
chore('stage', function* () { yield* stage.build(env, fine); yield* finish('stage'); }());
chore('lab', function* () { yield* buildLab(); yield* finish('lab'); }());
chore('sky', function* () { for (const o of [...wx.root.children]) { renderer.compile(o, cam, world); yield; } while (linked() < 1) yield true; if (wx.idle()) wx.ready = true; }());
voices.then(() => keep(A.voiceFiles())); kept.then(all => { voices.then(A.fillVoices); if (!all) for (let i = 1; i < 7; i++) new Image().src = `img/words-${i}.webp`; }); // giọng đọc luôn nằm sẵn trong bộ nhớ; tranh thì trang chỉ tự tải khi máy không giữ hộ được
void DOOR; void WALL; void TANK; void ground; void FACTOR; void STRIDE;
