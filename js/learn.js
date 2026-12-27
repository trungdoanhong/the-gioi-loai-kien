// Các màn học: chữ cái, nối vần, thanh điệu, tập đọc, hát.
import { PICS, LETTERS_VI, LETTERS_EN, TONES, BLEND_EN, ONSET_VOICE, RIME_VOICE, PHONE_VOICE, TONE_SETS, STORIES, SONGS } from './data.js';
import * as A from './audio.js';
import { STAGES, RULES } from './rimes.js';
import { compose, split, stopped, tone as toneOf, ONSETS, MARK } from './vn.js';

export const $ = s => document.querySelector(s);
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
export const ICON = {
  next: '<path d="M9 5l8 7-8 7"/>', prev: '<path d="M15 5l-8 7 8 7"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor"/>',
  ear: '<path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>', mute: '<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', broom: '<path d="M14 4l-3 8M7 12h8l2 8H5zM9 16v4M13 16v4"/>',
  spider: '<ellipse cx="12" cy="14.5" rx="3.6" ry="4.3" fill="currentColor"/><circle cx="12" cy="8" r="2.2" fill="currentColor"/><path d="M9 12L5 9.5V5M15 12l4-2.5V5M8.6 14.5L3.5 14M15.4 14.5l5.1-.5M9 17l-4 1.5V21M15 17l4 1.5V21"/>',
  scent: '<path d="M5 17c3 0 3-3 6-3s3 3 6 3M5 11c3 0 3-3 6-3s3 3 6 3"/><circle cx="20" cy="6" r="1.4" fill="currentColor"/>', find: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="M15 15l5 5"/>', people: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="11" r="2.2"/><path d="M3.5 19c0-4 11-4 11 0M15 18.5c.4-2.6 5-2.6 5.5 0"/>', join: '<path d="M3 12h6M6 9l3 3-3 3M21 12h-6M18 9l-3 3 3 3"/>', back: '<path d="M10 6l-6 6 6 6M4 12h11a5 5 0 010 10"/>'
};
export const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
/** Dấu thanh vẽ tay theo chữ in: vòng chấm nhạt là chỗ của nguyên âm, dấu nằm đúng phía trên hoặc phía dưới. */
export const markSvg = id => `<svg class="mark m-${id}" viewBox="0 0 40 52" aria-hidden="true"><circle class="vow" cx="20" cy="32" r="10.5"/>${{ ngang: '', huyen: '<path d="M12.5 5L23.5 14"/>', sac: '<path d="M27.5 5L16.5 14"/>', hoi: '<path d="M15.5 5.2C17 2.4 24.6 2 24.6 6.2C24.6 9.4 19.6 9 19.6 13.6"/>', nga: '<path d="M10.5 12.4C12.5 5.6 16.8 5.8 20 8.8C23.2 11.8 27.4 12 29.5 5.4"/>', nang: '<circle class="dot" cx="20" cy="48" r="3.4"/>' }[id]}</svg>`;
const where = {}; PICS.forEach((s, k) => s.forEach((p, i) => where[p] = [k + 1, i % 7, Math.floor(i / 7)]));
export function pic(name, cls = '') { if (name === 'red') { const d = el('span', 'pic red ' + cls); return d; } if (!where[name]) return el('span', 'pic none ' + cls); const [k, x, y] = where[name], d = el('span', 'pic ' + cls); d.style.backgroundImage = `url(img/words-${k}.webp)`; d.style.backgroundPosition = `${x / 6 * 100}% ${y / 5 * 100}%`; return d; }

export function makeLearn(app) { // app: {stage, langs(), box(), earn(kind,id), state, world hooks}
  const { stage } = app, tiles = $('#tiles'); let alive = 0, cur = null;
  const live = n => alive === n;
  function clear() { alive++; A.hush(); A.stopSong(); stage.dance = 0; stage.ants = []; tiles.textContent = ''; list = []; $('#screen').textContent = ''; cur = null; }
  // thẻ chữ bám theo kiến
  let list = [];
  function tile(ant, text, kind, onTap, label) { const b = el('button', 'tile ' + kind); b.append(el('span')); if (text[0] === '\u25CC') b.firstChild.innerHTML = markSvg(toneOf('a' + text.slice(1))[0]); else b.firstChild.textContent = text; b.setAttribute('aria-label', label || text); b.onclick = () => { onTap?.(); }; tiles.append(b); const t = { ant, b, up: 1.2 }; list.push(t); return t; }
  function place() { for (const t of list) { const [x, y] = stage.at(t.ant, t.up); t.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } cur?.tick?.(); }
  const flash = (b, c = 'hot') => { b.classList.remove(c); void b.offsetWidth; b.classList.add(c); };
  const reply = right => { const l = app.langs()[0]; return `${l}_say_${right ? (Math.random() < .5 ? 'great' : 'right') : 'again'}`; };
  const langPick = () => app.state.lang === 'en' ? 'en' : 'vi';
  function subLang(host, get, set) { // khi chọn "cả hai", bé đổi nhanh giữa hai bảng chữ
    if (app.state.lang !== 'both') return; const s = el('div', 'seg small'); for (const [k, n] of [['vi', 'Tiếng Việt'], ['en', 'English']]) { const b = el('button', get() === k ? 'on' : '', n); b.onclick = () => { A.sfx.tap(); set(k); }; s.append(b); } host.append(s);
  }

  // ---------- Chữ cái ----------
  let lt = { vi: 0, en: 0 }, ltLang = null;
  function letters(mode = 'hear') {
    clear(); const my = alive, L = app.state.lang === 'both' ? (ltLang || 'vi') : langPick(), set = L === 'vi' ? LETTERS_VI : LETTERS_EN, scr = $('#screen');
    const head = el('div', 'head'); scr.append(head); subLang(head, () => L, k => { ltLang = k; letters(mode); });
    const seg = el('div', 'seg small'); for (const [k, n] of [['hear', 'Nghe chữ'], ['find', 'Tìm chữ']]) { const b = el('button', mode === k ? 'on' : '', n); b.onclick = () => { A.sfx.tap(); letters(k); }; seg.append(b); } head.append(seg);
    if (mode === 'find') return findLetter(L, set, my);
    const card = el('button', 'wordcard'); scr.append(card);
    const nav = el('div', 'steps'), pv = el('button', 'round', ico('prev')), nx = el('button', 'round big', ico('next')); pv.setAttribute('aria-label', 'Chữ trước'); nx.setAttribute('aria-label', 'Chữ tiếp theo'); nav.append(pv, nx); scr.append(nav);
    const strip = el('div', 'strip'); set.forEach((l, i) => { const b = el('button', '', l[0]); b.onclick = () => show(i); strip.append(b); }); scr.append(strip);
    let t;
    function show(i) {
      i = (i + set.length) % set.length; const dir = i >= lt[L] ? 1 : -1; lt[L] = i; const [c, v, w, wv, p] = set[i]; list = []; tiles.textContent = '';
      stage.cast([{ x: 0, from: dir * 7, dir: -dir, scale: 2.2 }]); const a = stage.ants[0]; t = tile(a, c.toUpperCase() + ' ' + c, 'leaf big', () => { flash(t.b); a.hop = 1; A.say(v); }, 'Chữ ' + c); t.up = 1.45;
      card.textContent = ''; const s = el('span', 'w'); hilite(s, w, c); card.append(pic(p), s); card.setAttribute('aria-label', w); card.onclick = () => { flash(card); A.say(wv); };
      [...strip.children].forEach((b, k) => b.classList.toggle('on', k === i)); const sb = strip.children[i]; strip.scrollTo({ left: sb.offsetLeft - strip.clientWidth / 2 + sb.offsetWidth / 2, behavior: 'smooth' });
      A.say([420, v, 250, v, 200, wv], { onStart: id => { if (!live(my)) return; if (id === wv) flash(card); else { flash(t.b); } } }).then(ok => { if (ok && live(my)) app.earn('letter', L + c); });
    }
    pv.onclick = () => { A.sfx.tap(); show(lt[L] - 1); }; nx.onclick = () => { A.sfx.tap(); show(lt[L] + 1); }; show(lt[L]);
  }
  function hilite(s, w, c) { const base = x => x.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC').toLowerCase(); let done = false; for (const ch of w.normalize('NFC')) { const e = el('span'); e.textContent = ch; if (!done && base(ch) === c) { e.className = 'k'; done = true; } s.append(e); } }
  function findLetter(L, set, my) {
    const scr = $('#screen'), ask = el('button', 'askbtn', ico('ear') + '<span>' + (L === 'vi' ? 'Nghe lại' : 'Hear it again') + '</span>'); scr.append(ask); let busy = false;
    function round() {
      if (!live(my)) return; busy = false; const seen = set.filter(l => app.state.seen['letter:' + L + l[0]]), pool = seen.length >= 5 ? seen : set.slice(0, 9);
      const same = (a, b) => a[1] === b[1] || (L === 'en' && 'ckq'.includes(a[0]) && 'ckq'.includes(b[0])) || (L === 'vi' && 'iy'.includes(a[0]) && 'iy'.includes(b[0])); const good = pool[Math.floor(Math.random() * pool.length)], opt = [good]; while (opt.length < 3) { const o = pool[Math.floor(Math.random() * pool.length)]; if (!opt.some(x => same(x, o))) opt.push(o); } opt.sort(() => Math.random() - .5);
      list = []; tiles.textContent = ''; stage.cast(opt.map((o, i) => ({ x: (i - 1) * 3, from: (i - 1) * 3 + 9, dir: -1, scale: 1.7 })));
      const speak = first => A.say([...(first ? [300, L + '_say_find', 200] : []), good[1], 350, good[1]]); ask.onclick = () => speak(false); speak(true);
      opt.forEach((o, i) => { const a = stage.ants[i], t = tile(a, o[0], 'leaf', async () => { if (busy) return; if (o === good) { busy = true; flash(t.b, 'yes'); stage.ants.forEach(k => k.cheer = 2.4); A.sfx.good(); app.earn('find', L + o[0], true); await A.say([200, o[1], 150, o[3], 150, `${L}_say_${Math.random() < .5 ? 'great' : 'right'}`]); if (live(my)) setTimeout(round, 500); } else { flash(t.b, 'no'); A.sfx.no(); A.say([o[1], 200, `${L}_say_again`, 200, good[1]]); } }, 'Chữ ' + o[0]); });
    }
    round();
  }

  // ---------- Nối vần ----------
  let bl = { vi: [0, 0], en: [0, 0] }, blLang = null;
  function blend() {
    const L = app.state.lang === 'both' ? (blLang || 'vi') : langPick(); if (L === 'vi') return blendVi(); clear(); const my = alive, sets = BLEND_EN, scr = $('#screen');
    const head = el('div', 'head'); scr.append(head); subLang(head, () => L, k => { blLang = k; blend(); });
    const lv = el('div', 'levels'); lv.setAttribute('aria-label', 'Bậc'); sets.forEach((s, i) => { const b = el('button', i === bl[L][0] ? 'on' : '', String(i + 1)); b.setAttribute('aria-label', 'Bậc ' + (i + 1)); const n = s.filter(x => app.state.seen['blend:' + L + x.w]).length; if (n === s.length) b.classList.add('done'); b.onclick = () => { A.sfx.tap(); bl[L] = [i, 0]; blend(); }; lv.append(b); }); head.append(lv);
    const it = sets[bl[L][0]][bl[L][1]], card = el('button', 'wordcard hide'); scr.append(card); card.append(pic(it.pic)); const cw = el('span', 'w'); cw.textContent = it.w; card.append(cw); card.onclick = () => { flash(card); A.say(wv); };
    const nav = el('div', 'steps'), pv = el('button', 'round', ico('prev')), go = el('button', 'pill', ico('join') + '<span>' + (L === 'vi' ? 'Ghép lại' : 'Blend') + '</span>'), nx = el('button', 'round big', ico('next')); pv.setAttribute('aria-label', 'Tiếng trước'); nx.setAttribute('aria-label', 'Tiếng tiếp theo'); nav.append(pv, go, nx); scr.append(nav);
    const move = d => { A.sfx.tap(); let [a, b] = bl[L]; b += d; if (b < 0) { a = (a + sets.length - 1) % sets.length; b = sets[a].length - 1; } if (b >= sets[a].length) { a = (a + 1) % sets.length; b = 0; } bl[L] = [a, b]; blend(); }; pv.onclick = () => move(-1); nx.onclick = () => move(1);
    const vi = L === 'vi', parts = vi ? [[it.on, ONSET_VOICE[it.on], 'leaf'], [it.rime, RIME_VOICE[it.rime], 'sun']] : it.parts.map(p => [p, PHONE_VOICE[p] || 'p_' + p, /^(a|e|i|o|u|ee|ea)$/.test(p) ? 'sun' : 'leaf']), wv = vi ? 'v_' + it.w : 'e_' + it.w, tn = vi && it.tone !== 'ngang' ? TONES.find(t => t.id === it.tone) : null;
    const n = parts.length, gap = n === 2 ? 4 : 2.9; stage.cast(parts.map((p, i) => ({ x: (i - (n - 1) / 2) * gap - (tn ? 1.1 : 0), from: (i < n / 2 ? -1 : 1) * (7 + i), dir: i < n / 2 ? 1 : -1, scale: 1.8 })).concat(tn ? [{ x: 3.9, from: 11, dir: -1, scale: 1.35 }] : []));
    const tapped = new Set(); let joined = false;
    const ts = parts.map((p, i) => { const t = tile(stage.ants[i], p[0], p[2], () => { if (joined) return A.say(wv); flash(t.b); stage.ants[i].hop = 1; tapped.add(i); A.say(p[1]).then(ok => { if (ok && live(my) && !joined && tapped.size === n) join(); }); }); return t; });
    const tt = tn ? tile(stage.ants[n], '\u25CC' + tn.mark, 'tone', () => { flash(tt.b); if (!joined) A.say('t_' + tn.id); }, 'thanh ' + tn.name) : null; if (tt) { tt.b.style.setProperty('--tone', tn.color); tt.up = 1; }
    go.onclick = () => { A.sfx.tap(); join(); }; if (!app.told.join) { app.told.join = 1; A.say([500, L + '_say_join']); }
    async function join() {
      if (joined) { return A.say([...parts.map(p => p[1]), wv]); } joined = true; go.classList.add('dim'); const w = ts.map(t => t.b.offsetWidth * stage.wpp), total = w.reduce((s, x) => s + x, 0); let x = -total / 2 - (tn ? .5 : 0); ts.forEach((t, i) => { const a = t.ant; a.tx = x + w[i] / 2 - .25 * a.dir; x += w[i]; });
      const by = {}; ts.forEach((t, i) => by[parts[i][1]] ||= t); let k = 0; const ok = await A.say([350, ...parts.map(p => p[1])], { gap: 40, onStart: () => { flash(ts[k++]?.b || ts[0].b); } }); if (!ok || !live(my)) return;
      A.sfx.join(); const flat = vi ? it.flat : it.w; fuse(flat); if (tn) { if (!await A.say(['v_' + flat, 120, 't_' + tn.id], { onStart: id => { if (id[0] === 't') flash(tt.b); else flash(ts[0].b); } }) || !live(my)) return; const a = tt.ant; a.tx = stage.ants[0].x + ts[0].b.offsetWidth * stage.wpp * .5 + .8; await new Promise(r => setTimeout(r, 420)); if (!live(my)) return; fuse(it.w); tt.b.classList.add('gone'); }
      stage.ants.forEach(a => a.cheer = 2.2); card.classList.remove('hide'); flash(card); A.sfx.good(); app.earn('blend', L + it.w, true); const l2 = lv.children[bl[L][0]]; if (sets[bl[L][0]].every(q => app.state.seen['blend:' + L + q.w])) l2.classList.add('done');
      const okk = await A.say([80, wv, 450, L + '_say_repeat', 1500, wv], { onStart: id => { if (id === wv) { flash(ts[0].b); flash(card); } } }); if (okk && live(my)) nx.classList.add('beckon');
    }
    function fuse(text) { ts.forEach((t, i) => { if (i) t.b.classList.add('gone'); }); const b = ts[0].b; b.firstChild.textContent = text; b.className = 'tile whole'; ts[0].mid = true; const a = ts[0].ant; stage.ants.slice(1, n).forEach((q, i) => { q.tx = a.tx + 1.6 + i * 1.4; }); a.tx = -.6; }
  }

  // ---------- Nối vần tiếng Việt: đủ vần theo chặng, tự ghép, luật viết ----------
  const VI = STAGES.map(s => s.rimes.map(q => q.words.map(w => ({ ...w, rime: q.r, ...split(w.w, q.r) }))));
  const vb = { s: 0, r: 0, w: 0, mode: 'learn', on: 'b', rime: 'a', tone: 'ngang', sc: {} };
  const LV = { a: 'l_a', e: 'l_e', 'ê': 'l_ee', i: 'l_i', o: 'l_o', 'ô': 'l_oo', 'ơ': 'l_ow', u: 'l_u', 'ư': 'l_uw' }, riV = q => LV[q] || 'rm_' + q;
  const noteOf = (on, q, t) => on === 'k' ? 'k' : on === 'gh' ? 'gh' : on === 'ngh' ? 'ngh' : on === 'qu' ? 'q' : on === 'gi' && q[0] === 'i' ? 'gi' : /^(yê|iê)/.test(q) ? 'ye' : /^(ia|ua|ưa)$/.test(q) ? 'doi' : stopped(q) ? 'stop' : t !== 'ngang' && /^[aăâeêioôơuưy]{2}/.test(q) ? 'dau' : null;
  const rule = id => RULES.find(x => x.id === id);
  // Tiếng bé tự ghép mà cô chưa thu thì nhờ giọng tiếng Việt có sẵn của máy. Lần hỏi đầu nhiều trình duyệt trả về danh sách rỗng, nên hỏi trước từ lúc mở app.
  const synth = window.speechSynthesis, viet = () => { try { return synth?.getVoices().find(v => /^vi/i.test(v.lang)); } catch { return null; } }; viet();
  let woke = false; const wake = () => { if (woke || !viet()) return; woke = true; try { const u = new SpeechSynthesisUtterance(''); u.volume = 0; synth.speak(u); } catch { /* máy không cho */ } }; // iPhone, iPad chỉ cho máy đọc khi đã được gọi một lần ngay lúc bé chạm
  function tts(text) { const v = viet(); if (!v) return false; try { const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = .8; synth.cancel(); if (A.sound.on) synth.speak(u); return true; } catch { return false; } }
  function blendVi() {
    clear(); const my = alive, scr = $('#screen'), head = el('div', 'head'); scr.append(head); subLang(head, () => 'vi', k => { blLang = k; blend(); });
    const seg = el('div', 'seg small'); for (const [k, n] of [['learn', 'Học vần'], ['build', 'Tự ghép'], ['rules', 'Luật viết']]) { const b = el('button', vb.mode === k ? 'on' : '', n); b.onclick = () => { A.sfx.tap(); if (k === 'build') wake(); vb.mode = k; blendVi(); }; seg.append(b); } head.append(seg);
    if (vb.mode === 'rules') return rulesView(scr);
    const strip = (items, cur, pick, key, label) => { const s = el('div', 'strip wide'); s.setAttribute('aria-label', label); items.forEach(([t, v, done]) => { const b = el('button', (v === cur ? 'on' : '') + (done ? ' done' : ''), t); b.onclick = () => { A.sfx.tap(); for (const k in vb.sc) vb.sc[k] = scr.querySelector(`[data-k=${k}]`)?.scrollLeft || 0; pick(v); blendVi(); }; s.append(b); }); s.dataset.k = key; requestAnimationFrame(() => { const on = s.querySelector('.on'); s.scrollLeft = vb.sc[key] ?? 0; if (on && (on.offsetLeft < s.scrollLeft || on.offsetLeft + on.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollLeft = on.offsetLeft - s.clientWidth / 2 + on.offsetWidth / 2; vb.sc[key] = s.scrollLeft; }); return s; };
    const seenAll = L => L.every(x => app.state.seen['blend:vi' + x.w]);
    head.append(strip(STAGES.map((s, i) => [s.name, i, seenAll(VI[i].flat())]), vb.s, i => Object.assign(vb, { s: i, r: 0, w: 0, rime: STAGES[i].rimes[0].r }), 'st', 'Chặng'));
    const build = vb.mode === 'build', it = build ? null : VI[vb.s][vb.r][vb.w], on = build ? vb.on : it.on, rime = build ? vb.rime : it.rime, tn0 = build ? vb.tone : it.tone, made = build ? compose(on, rime, tn0) : { text: it.w, on, rime, why: noteOf(on, rime, tn0) };
    const card = el('button', 'wordcard hide'), col = el('span', 'col'), cw = el('span', 'w'), cn = el('small'); if (it) card.append(pic(it.pic)); col.append(cw, cn); card.append(col); scr.append(card);
    if (it) for (const x of it.say.split(' ')) { const e = el('span', x === it.w ? 'k' : ''); e.textContent = x; cw.append(e, ' '); }
    const nav = el('div', 'steps'), pv = el('button', 'round', ico('prev')), go = el('button', 'pill', ico('join') + '<span>Ghép lại</span>'), nx = el('button', 'round big', ico('next')); pv.setAttribute('aria-label', 'Tiếng trước'); nx.setAttribute('aria-label', 'Tiếng tiếp theo'); if (build) nav.append(go); else nav.append(pv, go, nx); scr.append(nav);
    const move = d => { A.sfx.tap(); let { s, r: q, w } = vb; w += d; if (w < 0) { q--; if (q < 0) { s = (s + STAGES.length - 1) % STAGES.length; q = VI[s].length - 1; } w = VI[s][q].length - 1; } else if (w >= VI[s][q].length) { w = 0; q++; if (q >= VI[s].length) { s = (s + 1) % STAGES.length; q = 0; } } Object.assign(vb, { s, r: q, w }); blendVi(); }; pv.onclick = () => move(-1); nx.onclick = () => move(1);
    if (build) { scr.append(strip(ONSETS.map(o => [o || 'không', o]), vb.on, v => vb.on = v, 'on', 'Âm đầu'), strip(STAGES[vb.s].rimes.map(q => [q.r, q.r]), vb.rime, v => vb.rime = v, 'ri', 'Vần'), strip(TONES.map(t => [t.id === 'ngang' ? 'ngang' : markSvg(t.id) + t.name, t.id]), vb.tone, v => vb.tone = v, 'to', 'Thanh')); }
    else scr.append(strip(STAGES[vb.s].rimes.map((q, i) => [q.r, i, seenAll(VI[vb.s][i])]), vb.r, i => Object.assign(vb, { r: i, w: 0 }), 'ri', 'Vần'));
    const parts = [...(on ? [[on, ONSET_VOICE[on], 'leaf']] : []), [rime, riV(rime), 'sun']], tn = tn0 !== 'ngang' ? TONES.find(t => t.id === tn0) : null, wv = 'v_' + made.text, n = parts.length, gap = n === 2 ? 4 : 2.9;
    stage.cast(parts.map((p, i) => ({ x: (i - (n - 1) / 2) * gap - (tn ? 1.1 : 0), from: (i < n / 2 ? -1 : 1) * (7 + i), dir: i < n / 2 ? 1 : -1, scale: 1.8 })).concat(tn ? [{ x: 3.9, from: 11, dir: -1, scale: 1.35 }] : []));
    const tapped = new Set(); let joined = false;
    const ts = parts.map((p, i) => { const t = tile(stage.ants[i], p[0], p[2], () => { if (joined) return sayWord(); flash(t.b); stage.ants[i].hop = 1; tapped.add(i); A.say(p[1]).then(ok => { if (ok && live(my) && !joined && !build && tapped.size === n) join(); }); }); return t; });
    const tt = tn ? tile(stage.ants[n], '\u25CC' + tn.mark, 'tone', () => { flash(tt.b); if (!joined) A.say('t_' + tn.id); }, 'thanh ' + tn.name) : null; if (tt) { tt.b.style.setProperty('--tone', tn.color); tt.up = 1; }
    const has = id => !!A.clips()[id], spell = () => A.say([...parts.map(p => p[1]), ...(tn ? ['t_' + tn.id] : [])], { gap: 40 });
    // Tiếng nào cô thu liền thì đọc bản đó, tiếng khác thì nối từ các mảnh cô thu. Không nối được mới nhờ giọng của máy, máy cũng không có giọng tiếng Việt thì đánh vần lại, không để im.
    const voiced = async (text, t) => { const id = 'v_' + text; if (has(id)) return id; await A.openJoin(); const j = A.joinId(made.on, made.rime, t); return j && !await A.ready(j) ? null : j; }; // null: không có tiếng, '': tiếng không nên đọc
    let ask = 0; const sayWord = async () => { const n = ++ask, id = made.bad ? '' : await voiced(made.text, tn0); if (n !== ask || !live(my)) return false; if (id) return A.say(id); A.hush(); return id === null && tts(made.text) || spell(); };
    if (build && !made.bad) { voiced(made.text, tn0); if (tn && !stopped(rime)) voiced(toneOf(made.text)[1], 'ngang'); } // chuẩn bị từ lúc bé vừa chọn, đánh vần xong là có tiếng ngay
    card.onclick = () => { flash(card); if (it) A.say([wv, 200, 'c_' + it.say]); else sayWord(); }; cn.onclick = e => { if (made.why && has('ru_' + made.why)) { e.stopPropagation(); A.say('ru_' + made.why); } };
    go.onclick = () => { A.sfx.tap(); join(); }; if (!app.told.join) { app.told.join = 1; A.say([500, 'vi_say_join']); }
    async function join() {
      if (joined) return A.say(parts.map(p => p[1])).then(ok => ok && sayWord());
      if (made.bad) { A.sfx.no(); ts.forEach(t => flash(t.b, 'no')); if (tt) flash(tt.b, 'no'); cw.textContent = 'Không ghép được'; cn.textContent = made.why === 'stop' ? rule('stop').show : 'Sau qu không có vần bắt đầu bằng o, ô, u, ư.'; card.classList.remove('hide'); if (made.why === 'stop') A.say('ru_stop'); return; }
      joined = true; go.classList.add('dim'); const w = ts.map(t => t.b.offsetWidth * stage.wpp), total = w.reduce((s, x) => s + x, 0); let x = -total / 2 - (tn ? .5 : 0); ts.forEach((t, i) => { const a = t.ant; a.tx = x + w[i] / 2 - .25 * a.dir; x += w[i]; });
      let k = 0; if (!await A.say([350, ...parts.map(p => p[1])], { gap: 40, onStart: () => { flash(ts[k++]?.b || ts[0].b); } }) || !live(my)) return;
      A.sfx.join(); const flat = toneOf(made.text)[1]; fuse(flat);
      if (tn) { const fv = stopped(rime) ? null : await voiced(flat, 'ngang'); if (!live(my) || !await A.say([...(fv ? [fv, 120] : [200]), 't_' + tn.id], { onStart: id => { if (id[0] === 't') flash(tt.b); else flash(ts[0].b); } }) || !live(my)) return; tt.ant.tx = stage.ants[0].x + ts[0].b.offsetWidth * stage.wpp * .5 + .8; await new Promise(q => setTimeout(q, 420)); if (!live(my)) return; fuse(made.text); tt.b.classList.add('gone'); }
      stage.ants.forEach(a => a.cheer = 2.2); if (build) cw.textContent = made.text; const nt = made.why && rule(made.why); cn.textContent = nt ? 'Nhớ nhé: ' + nt.show : ''; card.classList.remove('hide'); flash(card); A.sfx.good(); app.earn(build ? 'build' : 'blend', 'vi' + made.text, !build);
      if (build) { sayWord(); return; }
      const ok = await A.say([80, wv, 300, 'c_' + it.say, 450, 'vi_say_repeat', 1500, wv], { onStart: id => { if (id === wv) { flash(ts[0].b); flash(card); } } }); if (ok && live(my)) nx.classList.add('beckon');
    }
    function fuse(text) { ts.forEach((t, i) => { if (i) t.b.classList.add('gone'); }); const b = ts[0].b; b.firstChild.textContent = text; b.className = 'tile whole'; const a = ts[0].ant; stage.ants.slice(1, n).forEach((q, i) => { q.tx = a.tx + 1.6 + i * 1.4; }); a.tx = -.6; }
  }
  let ruleAt = 0;
  function rulesView(scr) {
    scr.classList.add('full'); const box = el('div', 'rulebox'), list = el('div', 'rulelist'); scr.append(box, list);
    const show = (i, speak) => { ruleAt = i; const u = RULES[i]; box.textContent = ''; const h = el('h3'), p = el('p'), c = el('div', 'chips'); h.textContent = u.t; p.textContent = u.show; box.append(h, p, c); for (const x of u.ex) { const b = el('button', '', x); b.onclick = () => { flash(b); A.say('v_' + x); }; c.append(b); } [...list.children].forEach((b, k) => b.classList.toggle('on', k === i)); if (speak) { A.say('ru_' + u.id); app.earn('rule', u.id); } };
    RULES.forEach((u, i) => { const b = el('button', '', u.t); b.onclick = () => { A.sfx.tap(); show(i, true); }; list.append(b); }); show(ruleAt, false);
  }

  // ---------- Thanh điệu ----------
  // Đường cao độ, vẽ theo số đo giọng đọc trong app (giọng Bắc). Trục ngang là thời gian, trục dọc là độ cao của giọng (thang nhạc, 110 đến 360 Hz).
  // hỏi: rơi xuống thật thấp rồi dừng ở đó, không có đuôi đi lên. ngã: chữ M thứ hai là cái đuôi kéo lên, sau chỗ giọng nghẹn lại. nặng: ngắn, tắt đột ngột.
  const CONTOUR = {
    ngang: ['M8 29 C30 27 60 27 92 29'], huyen: ['M8 42 C34 45 66 52 92 61'], sac: ['M8 45 C32 47 46 45 56 38 C70 28 80 14 92 7'],
    hoi: ['M8 36 C18 38.5 27 36.5 34 41 C43 46.5 47 56.5 56 59.8 C61 61 66 61 72 61'], nga: ['M8 37 C18 37 26 33 36 33', 'M60 26 C71 23 82 17 92 10'], nang: ['M8 43 C22 45 36 49 48 57']
  }, STOP = { nga: [48, 31], nang: [53, 60] };
  const chart = id => `<svg viewBox="0 0 100 74" aria-hidden="true"><g class="staff"><path d="M4 10H96M4 27H96M4 44H96M4 61H96"/></g>${CONTOUR[id].map(d => `<path class="road" d="${d}"/>`).join('')}${CONTOUR[id].map(d => `<path class="line" d="${d}"/>`).join('')}${STOP[id] ? `<circle class="stop" cx="${STOP[id][0]}" cy="${STOP[id][1]}" r="3.6"/>` : ''}</svg>`;
  let ts0 = 0;
  function tones(mode = 'hear') {
    clear(); const my = alive, scr = $('#screen'), head = el('div', 'head'); scr.append(head); scr.classList.add('full');
    const seg = el('div', 'seg small'); for (const [k, n] of [['hear', 'Nghe thanh'], ['find', 'Đoán thanh']]) { const b = el('button', mode === k ? 'on' : '', n); b.onclick = () => { A.sfx.tap(); tones(k); }; seg.append(b); } head.append(seg);
    const bs = el('div', 'levels wide'); TONE_SETS.forEach((s, i) => { const b = el('button', i === ts0 ? 'on' : '', s[0]); b.onclick = () => { A.sfx.tap(); ts0 = i; tones(mode); }; bs.append(b); }); head.append(bs);
    const grid = el('div', 'tonegrid'), set = TONE_SETS[ts0]; scr.append(grid); let ans = null, busy = false; const cards = [];
    TONES.forEach((t, i) => {
      const b = el('button', 'tonecard'); b.style.setProperty('--tone', t.color); b.innerHTML = chart(t.id) + `<div class="tname">${markSvg(t.id)}<strong></strong><small>${t.name}</small></div>`; const ant = pic('ant', 'runner'); b.append(ant);
      b.querySelector('strong').textContent = mode === 'find' ? '' : set[i]; b.setAttribute('aria-label', mode === 'find' ? 'thanh ' + t.name : set[i]); grid.append(b); cards.push(b); const roads = [...b.querySelectorAll('.road')], lens = roads.map(r => r.getTotalLength()), svg = b.querySelector('svg'), span = { nang: .62, hoi: .762 }[t.id] || 1;
      let box = { s: 1, ox: 0, oy: 0 }; const fit = () => { const c = b.getBoundingClientRect(), v = svg.getBoundingClientRect(), s = Math.min(v.width / 100, v.height / 74); box = { s, ox: v.left - c.left + (v.width - 100 * s) / 2, oy: v.top - c.top + (v.height - 74 * s) / 2 }; };
      const put = k => { let x = 8 + 84 * span * k; if (t.id === 'nang') x = Math.min(48, x); const j = roads.length > 1 && x > 48 ? 1 : 0, seek = X => { let a = 0, b = lens[j]; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; roads[j].getPointAtLength(m).x < X ? a = m : b = m; } return roads[j].getPointAtLength(a); }, p = seek(x), q = seek(x + 1.5), r = Math.atan2(q.y - p.y, q.x - p.x), { s, ox, oy } = box; ant.style.transform = `translate(${ox + p.x * s}px,${oy + p.y * s}px) translate(-50%,-78%) scaleX(-1) rotate(${k >= 1 ? 0 : -r}rad)`; };
      b.run = () => { fit(); flash(b); const D = Math.max(.45, A.clips()['h_' + set[i]]?.[3] - .15 || .6) * 1000, t0 = performance.now(); (function f() { if (!live(my)) return; const k = Math.min(1, (performance.now() - t0) / D); put(k); if (k < 1) requestAnimationFrame(f); else setTimeout(() => live(my) && put(0), 700); })(); }; b.reset = () => { fit(); put(0); }; requestAnimationFrame(b.reset);
      b.onclick = async () => { if (mode === 'hear') { A.say('h_' + set[i], { onStart: b.run }); app.earn('tone', set[i]); return; } if (busy || ans === null) return; if (i === ans) { busy = true; b.querySelector('strong').textContent = set[i]; flash(b, 'yes'); A.sfx.good(); app.earn('tonefind', set[i], true); await A.say([150, 'h_' + set[i], 200, 'vi_say_right'], { onStart: id => id[0] === 'h' && b.run() }); if (live(my)) { b.querySelector('strong').textContent = ''; setTimeout(ask, 400); } } else { flash(b, 'no'); A.sfx.no(); A.say(['h_' + set[i], 250, 'vi_say_again', 200, 'h_' + set[ans]], { onStart: id => id === 'h_' + set[i] && b.run() }); } };
    });
    const foot = el('div', 'steps'); scr.append(foot);
    if (mode === 'hear') { const all = el('button', 'pill', ico('play') + '<span>Nghe cả sáu</span>'); all.onclick = () => { A.say(set.map(w => 'h_' + w), { gap: 260, onStart: id => cards[set.indexOf(id.slice(2))].run() }); }; foot.append(all); if (!app.told.tone) { app.told.tone = 1; A.say([400, 'vi_say_tone']); } }
    else { const again = el('button', 'pill', ico('ear') + '<span>Nghe lại</span>'); again.onclick = () => ans !== null && A.say('h_' + set[ans]); foot.append(again); ask(); }
    function ask() { if (!live(my)) return; busy = false; ans = Math.floor(Math.random() * 6); A.say([500, 'h_' + set[ans], 500, 'h_' + set[ans]]); }
    cur = { resize: () => cards.forEach(c => c.reset()) };
  }

  // ---------- Tập đọc ----------
  function stories() { clear(); app.backdrop('world'); const scr = $('#screen'), g = el('div', 'shelf'); for (const s of STORIES) { const b = el('button', 'book'); b.append(pic(s.pic)); const t = el('span', 't'); t.textContent = app.state.lang === 'en' ? s.en : s.vi; b.append(t); if (app.state.lang === 'both') { const e = el('span', 'e'); e.textContent = s.en; b.append(e); } b.onclick = () => { A.sfx.tap(); story(s); }; g.append(b); } scr.append(g); A.later(app.langs()[0] + '_say_tapword'); }
  function story(s) {
    clear(); app.backdrop('world', s.scene); const my = alive, scr = $('#screen'); let i = 0; const box = el('div', 'reader'), back = el('button', 'round', ico('back')), text = el('div', 'text'), ctl = el('div', 'steps'), pv = el('button', 'round', ico('prev')), pl = el('button', 'pill', ico('play') + '<span>' + (app.state.lang === 'en' ? 'Read to me' : 'Đọc cho bé') + '</span>'), nx = el('button', 'round big', ico('next')), dots = el('div', 'dots');
    back.setAttribute('aria-label', 'Chọn truyện khác'); pv.setAttribute('aria-label', 'Câu trước'); nx.setAttribute('aria-label', 'Câu tiếp theo'); back.onclick = () => { A.sfx.tap(); stories(); }; ctl.append(back, pv, pl, nx); s.lines.forEach(() => dots.append(el('i'))); box.append(text, dots, ctl); scr.append(box);
    const ids = () => app.langs().map(l => `${l}_${s.id}_${i}`); let spans = {};
    function show(auto = true) {
      text.textContent = ''; spans = {}; [...dots.children].forEach((d, k) => d.className = k === i ? 'on' : k < i ? 'past' : '');
      for (const l of app.langs()) { const p = el('p', l), id = `${l}_${s.id}_${i}`; p.lang = l; spans[id] = s.lines[i][l === 'vi' ? 0 : 1].split(' ').map((w, k, all) => { const b = el('button', 'word'); b.textContent = w; b.onclick = () => { const c = A.clips()[id], st = c?.[4]; if (!st) return; flash(b); A.say(id, { from: k ? Math.max(0, st[k] - .03) : 0, to: k + 1 < all.length ? st[k + 1] + .02 : c[3] }); }; p.append(b, ' '); return b; }); text.append(p); }
      if (auto) read();
    }
    function read() { return A.say([200, ...ids().flatMap(x => [x, 350])], { onStart: id => { read.id = id; }, tick: t => { const st = A.clips()[read.id]?.[4], sp = spans[read.id]; if (!st || !sp) return; let k = st.findIndex(x => x > t + .02); k = k < 0 ? st.length - 1 : k - 1; sp.forEach((b, q) => b.classList.toggle('now', q === k)); } }).then(ok => { if (!live(my)) return false; Object.values(spans).flat().forEach(b => b.classList.remove('now')); if (ok && i === s.lines.length - 1) { app.earn('story', s.id, true); A.sfx.good(); } return ok; }); }
    const go = d => { const n = i + d; if (n < 0) return; if (n >= s.lines.length) { stories(); return; } i = n; A.sfx.tap(); show(); }; pv.onclick = () => go(-1); nx.onclick = () => go(1);
    pl.onclick = async () => { while (live(my)) { if (!await read() || !live(my) || i >= s.lines.length - 1) break; i++; show(false); } }; show();
  }

  // ---------- Hát ----------
  const NOTES = [['Đồ', 523.25], ['Rê', 587.33], ['Mi', 659.25], ['Sol', 783.99], ['La', 880]], NCOL = ['#d33a22', '#e8890c', '#c9a400', '#3f8f3a', '#2c7fb8'];
  function songs() {
    clear(); const my = alive, scr = $('#screen'); stage.cast(NOTES.map((_, i) => ({ x: (i - 2) * 1.72, from: (i - 2) * 1.72 - 10, dir: 1, scale: 1.15 })));
    NOTES.forEach(([n, f], i) => { const t = tile(stage.ants[i], n, 'note', () => { flash(t.b); stage.ants[i].hop = 1; A.sfx.note(f); }, 'Nốt ' + n); t.b.style.setProperty('--tone', NCOL[i]); t.up = .95; const c = t.b.onclick; t.b.onclick = () => { if (t.skip) { t.skip = 0; return; } c(); }; t.b.onpointerdown = () => { A.unlock(); c(); t.skip = 1; }; });
    const g = el('div', 'shelf row'), ls = app.langs(); for (const s of SONGS.filter(s => ls.includes(s.lang))) { const b = el('button', 'book small'); b.append(pic(s.pic)); const t = el('span', 't'); t.textContent = s.title; b.append(t); b.onclick = () => sing(s); g.append(b); } scr.append(g); if (!app.told.sing) { app.told.sing = 1; A.say([300, ls[0] + '_say_sing']); } void my;
  }
  function sing(s) {
    clear(); const my = alive, scr = $('#screen'), W = A.songWords(s.id), lines = []; let k = 0; for (const l of s.lines) { const ws = l.split(' '); lines.push(ws.map(w => ({ w, a: W[k]?.[1] ?? 0, b: W[k++]?.[2] ?? 0 }))); }
    stage.cast([0, 1, 2, 3, 4].map(i => ({ x: (i - 2) * 1.72 + Math.sign(i - 2) * .32, from: (i - 2) * 1.72 + Math.sign(i - 2) * .32, dir: 1, scale: i === 2 ? 1.12 : 1, caste: i === 2 ? 'soldier' : 'worker' }))); stage.dance = s.id === 'song_blend_vi' ? 92 / 60 : 100 / 60;
    const box = el('div', 'karaoke'), one = el('p'), two = el('p', 'soon'), ctl = el('div', 'steps'), st = el('button', 'pill', ico('stop') + '<span>' + (s.lang === 'vi' ? 'Dừng hát' : 'Stop') + '</span>'); one.lang = two.lang = s.lang; box.append(one, two); ctl.append(st); scr.append(box, ctl); st.onclick = () => { A.sfx.tap(); songs(); };
    let at = -1, sp = []; const start = Math.max(0, lines[0][0].a - 4);
    const draw = i => { at = i; one.textContent = ''; sp = lines[i].map(x => { const e = el('span'); e.textContent = x.w; one.append(e, ' '); return e; }); two.textContent = lines[i + 1]?.map(x => x.w).join(' ') || '\u00a0'; }; draw(0);
    A.playSong(s.id, start, err => { if (live(my)) { if (!err) { app.earn('song', s.id, true); A.sfx.good(); A.later(s.lang + '_say_great'); } songs(); } });
    cur = { tick: () => { const t = A.songTime(); if (t < 0) return; let i = lines.findIndex((l, n) => t < (lines[n + 1]?.[0].a ?? 1e9) - .35); if (i !== at) draw(i); sp.forEach((e, q) => { const x = lines[at][q]; e.className = t >= x.b ? 'past' : t >= x.a - .06 ? 'now' : ''; }); } };
  }
  return { letters, blend, tones, stories, songs, clear, place, resize: () => cur?.resize?.() };
}
