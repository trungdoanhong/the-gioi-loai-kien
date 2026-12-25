// Người kể chuyện của sân kiến. Khi thiên địch xuất hiện: hiện thẻ ghi chú, đọc từng bước cho bé nghe, chữ sáng theo lời,
// gắn nhãn lên con vật đang được kể. Trong lúc đọc, đàn kiến chờ một nhịp (colony.hold) để việc xảy ra không chạy trước lời kể.
import * as A from './audio.js';
import { el, ico } from './learn.js';

// Mỗi bước: [con vật trong hình, lời tiếng Việt, lời tiếng Anh]. Tiếng thu sẵn có mã <ngôn ngữ>_ft_<thiên địch>_<bước>.
// a: tới nơi, b: kiến thợ báo tin, c: kiến lính hoặc bạn bè tới giúp, d: một bạn gặp nạn, e: được cứu, g: tự thoát ra, w: đuổi được kẻ thù, l: kẻ thù tự bỏ đi
export const TALES = {
  f_spider: {
    a: ['f_spider', 'Con nhện đu sợi tơ xuống. Nhện đang đói, muốn bắt một con kiến.', 'A spider comes down on its silk thread. It is hungry and wants to catch an ant.'],
    b: ['k_worker', 'Một bạn kiến thợ ngửi thấy nhện. Bạn chạy về tổ báo tin, vừa chạy vừa rải mùi báo động.', 'A worker ant smells the spider. She runs home and leaves an alarm smell on the way.'],
    c: ['k_soldier', 'Kiến lính ra rồi! Kiến lính đầu to, hàm khoẻ, cùng nhau cắn vào chân nhện.', 'Here come the soldier ants! With big heads and strong jaws, they bite the spider on the legs.'],
    d: ['f_spider', 'Ôi, nhện vồ được một bạn kiến rồi! Cả đàn mau tới cứu bạn!', 'Oh no, the spider caught an ant! Everybody, come and help her!'],
    e: ['k_worker', 'Nhện đau quá, phải thả ra. Bạn kiến được cứu rồi!', 'Ouch! The spider lets go. The ant is safe now!'],
    g: ['k_worker', 'Bạn kiến vùng ra được rồi! Giỏi quá!', 'The ant wriggled free! Well done!'],
    w: ['k_soldier', 'Nhện chạy mất rồi. Nhện to hơn kiến, nhưng cả đàn giúp nhau thì nhện phải sợ.', 'The spider runs away. It is bigger than an ant, but the whole team is stronger.'],
    l: ['f_spider', 'Nhện rình mãi mà không bắt được ai, nên bỏ đi rồi.', 'The spider could not catch anyone, so it went away.']
  },
  f_raid: {
    a: ['f_raid', 'Đàn kiến lửa kéo tới. Kiến lửa biết đốt, và muốn lấy thức ăn của đàn mình.', 'Fire ants are coming. They can sting, and they want to take our food.'],
    b: ['k_worker', 'Một bạn kiến thợ gặp kiến lửa. Bạn chạy về gọi kiến lính, vừa chạy vừa rải mùi báo động.', 'A worker ant meets the fire ants. She runs home to call the soldiers, and leaves an alarm smell.'],
    c: ['k_soldier', 'Kiến lính ra chặn đường. Mỗi bạn giữ một con kiến lửa, không cho vào tổ.', 'The soldier ants block the way. They hold the fire ants back, away from the nest.'],
    w: ['k_soldier', 'Kiến lửa bỏ chạy hết rồi! Nhờ kiến thợ báo tin sớm, kiến lính ra kịp.', 'The fire ants run away! The worker warned everyone early, so the soldiers came in time.'],
    l: ['f_raid', 'Đàn kiến lửa bỏ đi chỗ khác rồi.', 'The fire ants have gone somewhere else.']
  },
  f_centipede: {
    a: ['f_centipede', 'Con rết bò từ trên thành bể xuống. Rết dài, có rất nhiều chân, và hai cái móc có nọc.', 'A centipede crawls down the glass. It is long, with many legs and two venom claws.'],
    b: ['k_worker', 'Con rết to quá, một bạn kiến không làm gì được. Bạn chạy về gọi cả đàn.', 'The centipede is too big for one ant. She runs home to call the whole team.'],
    c: ['k_soldier', 'Kiến lính và kiến thợ cùng chạy ra. Mỗi bạn cắn một cái chân, giữ rết lại.', 'Soldiers and workers run out together. Each one grabs a leg and holds on.'],
    w: ['k_soldier', 'Rết đau chân, bò đi mất rồi. Một con kiến thì yếu, cả đàn thì mạnh.', 'The centipede crawls away. One ant is weak, but the whole team is strong.'],
    l: ['f_centipede', 'Con rết bò đi chỗ khác rồi.', 'The centipede has crawled away.']
  },
  f_antlion: {
    a: ['f_antlion', 'Đây là sư tử kiến. Nó đào một cái hố cát, rồi nấp ở dưới đáy, chờ kiến trượt chân.', 'This is an antlion. It digs a sand pit, then hides at the bottom and waits for an ant to slip.'],
    d: ['k_worker', 'Ôi, một bạn kiến trượt xuống hố rồi! Cát cứ lở xuống, bạn trèo mãi không lên được.', 'Oh no, an ant slipped into the pit! The sand keeps sliding, so she cannot climb out.'],
    c: ['k_worker', 'Các bạn chạy tới miệng hố, cùng nhau kéo bạn lên.', 'Her friends come to the edge of the pit. Together, they pull her up.'],
    e: ['k_worker', 'Bạn kiến lên được rồi! Có bạn giúp, việc khó cũng làm được.', 'She is out! With friends to help, even hard things can be done.'],
    g: ['k_worker', 'Bạn kiến tự trèo lên được rồi! Giỏi quá!', 'She climbed out all by herself! Well done!'],
    l: ['f_antlion', 'Sư tử kiến bỏ đi chỗ khác rồi. Khi lớn lên, nó có cánh, trông giống chuồn chuồn.', 'The antlion moves to another place. When it grows up, it has wings, like a dragonfly.']
  },
  any: { s: ['', 'Bé đuổi nó đi rồi!', 'You scared it away!'] }
};

// Thời tiết: a là chuyện trên mặt đất, b là chuyện trong tổ, c là chuyện kể thêm. Tiếng thu sẵn có mã <ngôn ngữ>_ft_<thời tiết>_<bước>, bước n là tên gọi.
export const SKIES = [
  { id: 'w_sun', pic: 'sun', vi: 'Trời nắng ấm', en: 'Warm and sunny',
    a: ['Nắng ấm, mặt đất khô ráo. Rất nhiều kiến thợ ra ngoài tìm thức ăn.', 'It is sunny and dry. Many workers come out to look for food.'],
    b: ['Nắng sưởi ấm phòng gần mặt đất. Kiến thợ bế các em bé lên đó, vì đủ ấm thì em mau lớn.', 'The sun warms the room near the surface. Workers carry the babies up there, because warm babies grow faster.'] },
  { id: 'w_hot', pic: 'sun', vi: 'Trời nắng nóng', en: 'Very hot',
    a: ['Nắng gắt quá, mặt đất nóng bỏng chân! Kiến chạy thật nhanh về tổ, chờ chiều mát mới ra.', 'The sun is so strong! The ground is too hot for their feet, so the ants run home and wait for the cool evening.'],
    b: ['Càng xuống sâu, đất càng mát. Kiến thợ bế các em bé xuống phòng sâu cho khỏi nóng.', 'The deeper you go, the cooler the soil. Workers carry the babies down to a deep, cool room.'] },
  { id: 'w_rain', pic: 'rain', vi: 'Trời mưa', en: 'Rainy',
    a: ['Mưa rồi! Giọt mưa to bằng cả con kiến. Kiến chạy vội về tổ, vừa chạy vừa rải mùi báo tin.', 'Here comes the rain! One drop is as big as an ant. The ants rush home and leave a smell to warn the others.'],
    b: ['Nước chảy vào cửa tổ. Kiến thợ bế các em bé lên phòng cao cho khô. Các bạn khác đắp đất quanh cửa để chặn nước.', 'Water runs in through the door. Workers carry the babies to a high, dry room. Others pile soil around the door to stop the water.'] },
  { id: 'w_after', pic: 'rainbow', vi: 'Mưa tạnh rồi', en: 'After the rain',
    a: ['Mưa tạnh, trời ấm và lặng gió. Kiến có cánh bay ra! Đó là các kiến chúa trẻ và kiến đực.', 'The rain stops, and the air is warm and still. Out fly the ants with wings! They are young queens and males.'],
    b: ['Đất ẩm thì dễ đào. Kiến thợ tha từng viên đất ra ngoài, sửa lại đường hầm và cửa tổ.', 'Damp soil is easy to dig. Bit by bit, the workers carry it out, and repair the tunnels and the door.'],
    c: ['Kiến chúa trẻ bay đi xa, rồi rụng cánh, và tự đào một cái tổ mới.', 'A young queen flies far away. Then she drops her wings, and digs a new nest of her own.'] },
  { id: 'w_wind', pic: 'pinwheel', vi: 'Trời gió to', en: 'Windy',
    a: ['Gió to quá! Kiến thợ vừa nhỏ vừa nhẹ, phải bám chặt xuống đất. Kiến lính to hơn nên đứng vững hơn.', 'What a strong wind! The workers are small and light, so they hold on tight to the ground. The bigger soldiers stand firm.'],
    b: ['Trong tổ thì lặng gió. Kiến lấy đất bịt bớt cửa, để gió khô không lùa vào chỗ các em bé.', 'Inside the nest it is calm. The ants close part of the door with soil, to keep the dry wind away from the babies.'] },
  { id: 'w_cold', pic: 'scarf', vi: 'Trời lạnh', en: 'Cold',
    a: ['Trời lạnh, kiến đi rất chậm. Người kiến không tự ấm lên được như mình, nên kiến về tổ.', 'It is cold, and the ants walk very slowly. Their bodies cannot warm up by themselves like ours, so they go home.'],
    b: ['Cả đàn xuống phòng sâu, đứng sát vào nhau quanh kiến chúa. Các em bé lớn chậm lại, chờ trời ấm.', 'The whole colony goes down to a deep room, and stays close around the queen. The babies grow slowly, and wait for warm days.'] }
];
export const SKY_SAY = ['Bé chọn một kiểu thời tiết nhé! Cùng xem đàn kiến làm gì.', "Pick the weather! Let's see what the ants do."];

const $ = s => document.querySelector(s), cap = t => t[0].toUpperCase() + t.slice(1);

/** Thẻ ghi chú: hình, tên, lời kể. Chữ sáng theo tiếng đọc, chạm vào thẻ thì đọc lại. Dùng chung cho chuyện thiên địch và màn Thời tiết.
 *  app: { langs(), thumbs, resized() } */
export function makeNote(app) {
  const box = $('#note'), body = el('button', 'say'), face = el('span', 'face'), lines = el('span', 'lines'), tabs = el('span', 'tabs'), shut = el('button', 'round shut', ico('x'));
  shut.setAttribute('aria-label', 'Đóng ghi chú'); body.append(face, lines); box.append(body, tabs, shut); let cur = null, tall = 0;
  const N = { onAgain: null, onShut: null, get open() { return !box.hidden; }, get step() { return cur; } };
  body.onclick = () => { A.sfx.tap(); (N.onAgain || N.read)(); }; shut.onclick = () => { A.sfx.tap(); N.onShut?.(); };
  /** s: { pic: mã ảnh nhỏ hoặc phần tử, name: [vi, en], vi, en, clip, head: mã tiếng đọc tên, fresh: tính lại chiều cao thẻ }, list: các mục chuyển qua lại [{ vi, en, on, go }] */
  N.show = (s, list = []) => {
    cur = s; face.textContent = lines.textContent = tabs.textContent = ''; let p = s.pic; if (typeof p === 'string') { const src = app.thumbs[p]; p = document.createElement('canvas'); p.width = p.height = 176; if (src) p.getContext('2d').drawImage(src, 0, 0); } if (p) face.append(p);
    for (const l of app.langs()) { const n = el('small', l); n.lang = l; n.textContent = cap(s.name[l === 'vi' ? 0 : 1]); face.append(n); }
    app.langs().forEach((l, i) => { const e = el('span', `ln ${l}${i ? '' : ' on'}`); e.lang = l; s[l].split(/\s+/).forEach((w, k) => { if (k) e.append(' '); const b = el('b', 'word'); b.textContent = w; e.append(b); }); lines.append(e); });
    for (const t of list) { const b = el('button', t.on ? 'on' : ''); b.textContent = app.langs()[0] === 'vi' ? t.vi : t.en; b.setAttribute('aria-pressed', !!t.on); b.onclick = () => { A.sfx.tap(); t.go(); }; tabs.append(b); } tabs.hidden = !list.length;
    const was = box.hidden || !!s.fresh; box.hidden = false; document.body.classList.add('noted'); if (was) { tall = 0; box.style.minHeight = ''; } fit(was);
  };
  /** Thẻ chỉ cao thêm chứ không thấp đi giữa chừng, để sân kiến phía sau không nhấp nhô theo từng câu. */
  function fit(force) { const h = box.offsetHeight; if (!force && h <= tall + 1) return; tall = Math.max(tall, h); box.style.minHeight = tall + 'px'; document.body.style.setProperty('--note', tall + 'px'); app.resized(); }
  N.refit = () => { if (box.hidden) return; tall = 0; box.style.minHeight = ''; const h = box.offsetHeight; tall = h; box.style.minHeight = h + 'px'; document.body.style.setProperty('--note', h + 'px'); };
  N.hide = () => { if (box.hidden) return; box.hidden = true; cur = null; document.body.classList.remove('noted'); document.body.style.removeProperty('--note'); app.resized(); };
  /** Đọc lời trên thẻ, lần lượt từng thứ tiếng. Trả về false nếu bị ngắt giữa chừng. */
  N.read = async () => {
    if (!cur) return false; const s = cur, L = app.langs(), C = A.clips(), W = {}, ids = []; for (const e of lines.children) W[e.lang] = [...e.children];
    const off = () => { for (const l in W) for (const b of W[l]) b.classList.remove('now'); for (const n of face.querySelectorAll('small')) n.classList.remove('now'); };
    for (const l of L) { if (ids.length) ids.push(260); if (s.head && C[`${l}_${s.head}`]) ids.push(`${l}_${s.head}`, 160); ids.push(C[`${l}_${s.clip}`] ? `${l}_${s.clip}` : W[l].length * 420); } // chưa tải được giọng đọc thì vẫn chờ đủ lâu để bố mẹ đọc cho bé
    let l = null, st = null; const ok = await A.say(ids, {
      onStart: c => { off(); l = c.slice(0, 2); st = c === `${l}_${s.clip}` ? C[c][4] : null; if (cur !== s) return; if (!st) face.querySelector('small.' + l)?.classList.add('now'); for (const e of lines.children) e.classList.toggle('on', e.lang === l); fit(); },
      tick: t => { if (!st) return; let k = st.findIndex(x => x > t + .02); k = k < 0 ? st.length - 1 : k - 1; W[l].forEach((b, q) => b.classList.toggle('now', q === k)); } });
    off(); return ok;
  };
  return N;
}

// ---------- Nhãn có que chỉ, bám theo con vật hay một chỗ trong hình ----------
/** app: { langs(), project(điểm, cao thêm) → [x, y, số điểm ảnh của một đơn vị dài] hoặc null, area(): vùng trống trên màn hình }
 *  draw(want, dt): mỗi nhãn là { k: mã riêng, cls, text: [vi, en], p: điểm, r: độ to, y: cao thêm, is: đang được kể, like: chỗ đặt nên thử trước (số thứ tự trong SPOT) } */
export function makeFlags(app) {
  const flags = {}, layer = $('#flags'), stems = el('div'), tags = el('div'), F = {}; layer.append(stems, tags); const drop = k => { flags[k].remove(); flags[k].stem.remove(); delete flags[k]; }; F.clear = () => { for (const k in flags) drop(k); };
  const SPOT = [[0, -1], [0, 1], [.75, -.8], [-.75, -.8], [1, 0], [-1, 0], [.75, .8], [-.75, .8], [0, -2], [0, 2]]; // các chỗ đặt nhãn quanh con vật, thử lần lượt
  const over = (x, y, w, h, X, Y, W, H) => Math.max(0, Math.min(x + w / 2, X + W / 2) - Math.max(x - w / 2, X - W / 2)) * Math.max(0, Math.min(y + h / 2, Y + H / 2) - Math.max(y - h / 2, Y - H / 2)); // diện tích hai khung đè lên nhau
  F.draw = (want, dt) => {
    const R = app.area(), used = []; want.sort((a, b) => b.is - a.is); want.splice(R.w < 480 ? 3 : 5); // màn hẹp thì chỉ giữ ít nhãn, ưu tiên con đang được kể
    for (const w of want) { const at = app.project(w.p, w.y); if (at && at[0] > R.x - 30 && at[0] < R.x + R.w + 60 && at[1] > R.y - 50 && at[1] < R.y + R.h + 40) { [w.x, w.v] = at; w.r *= at[2]; w.ok = true; } } for (const k in flags) if (!want.some(w => w.ok && w.k === k)) drop(k);
    for (const w of want) if (w.ok) {
      let b = flags[w.k]; if (!b) { b = flags[w.k] = el('span', 'flag ' + w.cls); const t = el('span', 'in'); for (const l of app.langs()) { const s = el('b', l); s.lang = l; s.textContent = w.text[l === 'vi' ? 0 : 1]; t.append(s); } b.append(t); tags.append(b); stems.append(b.stem = el('u')); b.w = b.offsetWidth; b.h = b.offsetHeight; b.at = 0; b.wait = 0; }
      const { w: bw, h: bh } = b, place = ([u, v]) => [w.x + u * (w.r + bw / 2 + 7), w.v + Math.sign(v) * (Math.abs(v) > 1 ? w.r + bh * 1.5 + 18 : Math.abs(v) * (w.r + bh / 2 + 9))], fitX = x => Math.max(R.x + bw / 2 + 4, Math.min(R.x + R.w - bw / 2 - 4, x)), fitY = y => Math.max(R.y + bh / 2 + 3, Math.min(R.y + R.h - bh / 2 - 6, y));
      if ((b.wait -= dt) <= 0) { // vài lần một giây mới tính lại chỗ đứng, chỗ cũ được ưu tiên
        b.wait = .3; let best = 1e9; const old = b.at; SPOT.forEach((s, i) => { const [x, y] = place(s), X = fitX(x), Y = fitY(y); let c = (i === w.like ? -1 : i) * 9 - (b.dx !== undefined && i === old ? 45 : 0) + (Math.abs(x - X) + Math.abs(y - Y)) * 4; for (const o of used) c += over(X, Y, bw + 6, bh + 6, o.x, o.y, o.w, o.h) / (bw * bh) * 900; for (const o of want) if (o.ok) c += over(X, Y, bw, bh, o.x, o.v, o.r * 1.6, o.r * 1.6) / (bw * bh) * 260; if (c < best) { best = c; b.at = i; } }); }
      const [gx, gy] = place(SPOT[b.at]), k = b.dx === undefined ? 1 : Math.min(1, dt * 6); b.dx = (b.dx ?? 0) + (gx - w.x - (b.dx ?? 0)) * k; b.dy = (b.dy ?? 0) + (gy - w.v - (b.dy ?? 0)) * k; const x = fitX(w.x + b.dx), y = fitY(w.v + b.dy), dx = w.x - x, dy = w.v - y, L = Math.max(0, Math.hypot(dx, dy) - w.r * .8);
      used.push({ x, y, w: bw, h: bh }); for (const e of [b, b.stem]) { e.className = `${e === b ? 'flag' : 'stem'} ${w.cls}${w.is ? ' hot' : ''}`; } b.style.transform = `translate(${(x - bw / 2).toFixed(1)}px,${(y - bh / 2).toFixed(1)}px)`; b.stem.style.width = L.toFixed(1) + 'px'; b.stem.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
    }
  };
  return F;
}

// ---------- Người kể chuyện thiên địch ----------
const STEP = { foe: 'a', alarm: 'b', meet: 'c', help: 'c', caught: 'd', slip: 'd', saved: 'e', slipped: 'g', won: 'w', left: 'l', shoo: 's' }, END = 'wls';
const FLAG = { // nhãn trên sân kiến
  run: ['kiến thợ báo tin', 'messenger'], smell: ['mùi báo động', 'alarm smell'], sold: ['kiến lính', 'soldier ant'], caught: ['bạn bị bắt', 'caught!'], slip: ['bạn trượt chân', 'slipped!'], pull: ['kiến kéo bạn lên', 'helper'] };
const HOT = { a: ['foe'], b: ['run', 'smell'], c: ['sold', 'pull'], d: ['prey', 'foe'], e: ['prey'], g: ['prey'], w: ['sold'], l: ['foe'], s: ['foe'] };

/** app: { langs(), thumbs, colony, flags: nhãn dùng chung, here(): đang ở sân kiến, info: tên các con vật } */
export function makeTale(app, note) {
  const { colony } = app, Q = []; let cur = null, last = null, after = 0;
  const T = { get busy() { return !!cur || Q.length > 0; } };
  const now = () => cur || last;
  /** Có chuyện xảy ra với thiên địch f. Mỗi bước chỉ kể một lần cho mỗi lần nó tới. */
  T.event = (e, f) => {
    const k = STEP[e]; if (!k || f.mute || f.told[k] || (e === 'meet' && f.pit)) return; const line = k === 's' ? TALES.any.s : TALES[f.id][k]; if (!line) return; f.told[k] = 1; if (k === 'b' && f.told.c) return; // kiến lính đã ra rồi thì chuyện báo tin là chuyện cũ
    if (END.includes(k) || (k === 'g' && !f.pit)) for (let i = Q.length - 1; i >= 0; i--) if (Q[i].f === f && 'bc'.includes(Q[i].k)) Q.splice(i, 1); // đã xong rồi thì thôi kể đoạn giữa
    const who = line[0] || f.id, s = { f, k, pic: who, name: app.info(who), vi: line[1], en: line[2], clip: `ft_${k === 's' ? 'any' : f.id}_${k}` }; if (k === 'd') Q.unshift(s); else Q.push(s); // có bạn gặp nạn thì kể trước if (Q.length > 3) Q.splice(Math.max(0, Q.findIndex(q => !END.includes(q.k))), 1); next();
  };
  function next() { if (cur || !Q.length || !app.here() || (A.speaking() && !'as'.includes(Q[0].k))) return; tell(Q.shift()); }
  function tell(s) {
    cur = last = s; after = 0; colony.hold = s.f.gone ? null : s.f; if (s.k === 'c') s.f.heard = true; note.onAgain = () => { if (last && !cur) tell(last); }; note.onShut = shut; note.show(s);
    note.read().then(() => { if (cur !== s) return; cur = null; after = 8; if (s.k === 'b') s.f.heard = true; if (!Q.some(q => q.f === s.f)) colony.hold = null; }); // còn chuyện chưa kể về con này thì nó vẫn phải chờ
  }
  function shut() { for (const f of colony.foes.list) f.mute = true; T.reset(); A.hush(); }
  /** Bỏ hết chuyện đang kể: dọn sân, hoặc bé đóng thẻ. */
  T.reset = () => { Q.length = 0; cur = last = colony.hold = null; after = 0; note.hide(); app.flags.clear(); };
  /** Rời sân kiến rồi quay lại: hiện lại bước vừa kể, không đọc. */
  T.leave = () => { Q.length = 0; cur = colony.hold = null; note.hide(); app.flags.clear(); };
  T.back = () => { if (last && colony.foes.list.includes(last.f) && !last.f.won && !last.f.mute) { note.onShut = shut; note.onAgain = () => { if (last && !cur) tell(last); }; note.show(last); after = 8; } else last = null; };
  T.tick = dt => { next(); if (last && !cur && !Q.length && (END.includes(last.k) || !colony.foes.list.includes(last.f)) && (after -= dt) <= 0) { last = null; if (app.here()) note.hide(); } };
  /** Chỗ máy quay nên để mắt tới: con vật trong chuyện, cho tới khi nó bị đuổi đi. */
  T.look = () => { const f = now()?.f; return f && !f.gone && !f.won && !f.mute && f.pos.y < 4 ? f : null; };

  // ---------- Nhãn bám theo con vật ----------
  const keep = {};
  const stick = (k, L, ok) => { const a = keep[k]; if (a && L.includes(a) && ok(a)) return a; return keep[k] = L.find(ok) || null; }; // giữ nguyên con đang được gắn nhãn, để nhãn không nhảy qua nhảy lại
  T.flags = dt => {
    const want = [], hot = HOT[now()?.k] || [], put = (f, key, text, p, r, y = .3) => want.push({ k: f.id + '_' + key, cls: key, text, p, r, y, is: cur?.f === f && hot.includes(key) });
    if (app.here()) for (const f of colony.foes.list) {
      if (f.mute || (f.team && f.team.every(e => e.gone))) continue; const of = a => a.foe === f || a.foe?.foe === f, L = colony.ants, id = f.id + '_', body = f.team ? stick(id + 'team', f.team, e => !e.gone).pos : f.pos;
      const prey = L.find(a => a.held === f), run = stick(id + 'run', L, a => a.state === 'alarm' && a.foe === f), pull = stick(id + 'pull', L, a => a.state === 'pull' && a.foe === f), sold = stick(id + 'sold', L, a => a.caste === 'soldier' && a.layer === 'top' && of(a) && ['charge', 'fight'].includes(a.state));
      put(f, 'foe', app.info(f.id), f.pit ? { x: f.x, y: 0, z: f.z } : body, f.pit ? 2.5 : f.team ? .8 : f.trail ? .9 : 1.7); if (prey) put(f, 'prey', f.pit ? FLAG.slip : FLAG.caught, prey.pos, .8); if (pull) put(f, 'pull', FLAG.pull, pull.pos, .8); if (sold) put(f, 'sold', FLAG.sold, sold.pos, 1.1); if (run) put(f, 'run', FLAG.run, run.pos, .8);
      if (colony.showTrail && last?.f === f && 'bc'.includes(last.k)) { const D = colony.trailDots.filter(d => d.hot && d.t > .1), d = D.includes(keep[id + 'smell']) ? keep[id + 'smell'] : keep[id + 'smell'] = D.length > (run ? 14 : 3) ? D[D.length >> 1] : null; if (d) put(f, 'smell', FLAG.smell, { x: d.x, y: 0, z: d.z }, .3, .1); }
    }
    app.flags.draw(want, dt);
  };
  return T;
}
