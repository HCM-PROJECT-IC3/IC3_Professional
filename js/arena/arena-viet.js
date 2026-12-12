/* ============================================================
   js/arena/arena-viet.js — cảnh Việt Nam của Đấu trường: chọn chủ đề, tranh đầu trang, hình chạy ngang lúc cao trào.
   Chủ đề + lịch âm: arena-viet-core.js · hình vẽ: arena-viet-parts.js, arena-viet-art.js · giao diện: css/arena-viet.css.
     id()                 chủ đề đang dùng (phòng của thầy cô > em tự chọn > theo ngày)
     choose(pref)         'auto' hoặc id; nhớ trên máy này (localStorage eduquiz_arena_canh_v1), phát sự kiện 'arena:canh'
     borrow(id|'')        học sinh trong phòng dùng cảnh của máy thầy cô, không ghi đè lựa chọn của em
     coverHref(mode)      tranh nền thẻ chế độ · bannerHtml() tranh ngang · modeImg(mode) tranh 1 địa danh cố định (bản đồ)
     stampNote(profile, n)  cộng n câu đúng vào tem của dịp đang diễn ra; trả { text, html, fresh } cho màn kết quả
     cross(box, name)     1 hình chạy ngang khung box 1 lần · finale(place) đoàn rước qua màn hình lúc kết trận
     bit()                mẩu nhỏ bay ra khi trả lời đúng (cánh đào, lá tre, ngôi sao)
   Tranh tĩnh (thẻ, đầu trang) là <img> blob: trình duyệt vẽ 1 lần rồi giữ, không thêm hàng nghìn nút DOM cho máy phòng Lab.
   0 Firebase, 0 mạng.
   ============================================================ */
(function (global) {
  'use strict';

  const V = global.EduArenaVietCore, ART = global.EduArenaVietArt, P = global.EduArenaVietParts;
  if (!V || !ART) return;
  const KEY = 'eduquiz_arena_canh_v1';
  const $ = (id) => document.getElementById(id);
  const reduced = () => { try { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  let pref = 'auto', borrowed = '', auto = '';
  try { pref = localStorage.getItem(KEY) || 'auto'; } catch (e) { /* bị chặn: theo ngày */ }
  if (pref !== 'auto' && !V.byId(pref)) pref = 'auto';
  const today = () => auto || (auto = V.themeOn().id);
  const id = () => (V.byId(borrowed) && borrowed) || (pref === 'auto' ? today() : pref);
  const theme = () => V.byId(id());
  const changed = () => { paintHome(); paintEvent(); document.dispatchEvent(new CustomEvent('arena:canh', { detail: id() })); };
  function choose(p) {
    pref = V.byId(p) ? p : 'auto';
    try { localStorage.setItem(KEY, pref); } catch (e) { /* chỉ mất phần nhớ */ }
    changed();
  }
  function borrow(x) {
    const was = id();
    borrowed = V.byId(x) ? x : '';
    if (id() !== was) changed();
  }

  // ── Tranh tĩnh ──
  const urls = new Map();
  function href(key, make) {
    if (!urls.has(key)) urls.set(key, URL.createObjectURL(new Blob([make().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')], { type: 'image/svg+xml' })));
    return urls.get(key);
  }
  const coverHref = (mode) => href(`c|${mode}|${id()}`, () => `<svg viewBox="-1100 0 3200 600">${ART.cover(mode, id())}</svg>`);
  const bannerHref = (t, vb) => href(`b|${t}|${vb || ''}`, () => ART.banner(t, vb));
  const img = (src, cls) => `<img class="${cls}" src="${src}" alt="" decoding="async" draggable="false">`;
  const WIDE = '-900 246 2800 284'; // dải ngang: lấy cả hai bên; khung hẹp hơn thì trình duyệt tự cắt về giữa
  const bannerHtml = (t, cls, vb) => img(bannerHref(t || id(), vb || WIDE), cls || 'vn-pic');
  const MODE_VB = { heist: '-60 210 1120 290', speed: '-60 250 1120 290', survival: '-60 250 1120 290', spell: '-60 236 1120 290', moon: '-60 0 1120 290', boss: '-60 200 1120 290' };
  const modeImg = (mode) => img(href(`m|${mode}`, () => `<svg viewBox="${MODE_VB[mode]}" preserveAspectRatio="xMidYMid slice">${ART.cover(mode, 'lang')}</svg>`), 'vn-pic');

  // ── Hình chạy ngang 1 khung (khung phải overflow hidden, position khác static) ──
  /** o: { w: rộng px, bottom | top: px, ms, delay }. Chỉ transform → không vẽ lại cảnh phía sau. */
  function cross(box, name, o) {
    if (!box || reduced() || document.hidden) return null;
    const f = name ? { svg: ART.piece(name), w: 300, air: name === 'rong' } : ART.flyer(id());
    const opt = Object.assign({ w: f.w, ms: 3600, delay: 0 }, o);
    const el = document.createElement('span');
    el.className = 'vn-fly' + (f.air ? ' is-air' : ' is-ground');
    el.setAttribute('aria-hidden', 'true');
    el.style.width = opt.w + 'px';
    if (opt.top !== undefined) el.style.top = opt.top + 'px'; else if (opt.bottom !== undefined) el.style.bottom = opt.bottom + 'px';
    else if (f.air) el.style.top = '8%'; else el.style.bottom = '4%';
    el.innerHTML = `<span>${f.svg}</span>`;
    box.appendChild(el);
    const x0 = (opt.x0 === undefined ? 0 : opt.x0) - opt.w - 20, x1 = (opt.x1 === undefined ? box.clientWidth : opt.x1) + 20;
    const a = el.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: opt.ms, delay: opt.delay, easing: 'linear', fill: 'both' });
    a.onfinish = a.oncancel = () => el.remove();
    return el;
  }
  /** Kết trận: hạng 1 có rồng bay trên; hạng 2, 3 có 1 hình của chủ đề chạy dưới. */
  function finale(place) {
    if (reduced() || !(place >= 1 && place <= 3)) return;
    const box = document.createElement('div');
    box.className = 'vn-finale';
    box.setAttribute('aria-hidden', 'true');
    document.body.appendChild(box);
    const k = Math.max(.6, Math.min(1, global.innerWidth / 1100)), w = ART.flyer(id()).w * k;
    if (place > 1) cross(box, '', { w, bottom: Math.round(global.innerHeight * (ART.flyer(id()).air ? .14 : .03)), ms: 4200, delay: 0 });
    if (place === 1) cross(box, 'rong', { w: 460 * k, top: 70, ms: 5200, delay: 300 });
    setTimeout(() => box.remove(), 7000);
  }

  // ── Mẩu nhỏ bay ra khi đúng ──
  const svg = (s) => `<svg viewBox="-12 -12 24 24" width="22" height="22" aria-hidden="true">${s}</svg>`;
  const SAO = svg(`<path d="${P.star(0, 0, 11, 5, .45)}" fill="#ffd23f" stroke="#8a5a0a" stroke-width="1.2" stroke-linejoin="round"/>`);
  const LA = svg('<path d="M-11 7Q-6-9 11-8 8 8-11 7zM-11 7L5-4" fill="#58a03c" stroke="#2f6b22" stroke-width="1.2"/>');
  const hoa = (a, b) => svg(P.P.hoa(a, b));
  const BITS = { tet: () => [hoa('#f48fb1', '#d8487c'), hoa('#ffd23f', '#d99a12')], nhagiao: () => [hoa('#f25c54', '#b8322a')], phunu: () => [hoa('#f48fb1', '#d8487c'), hoa('#fbd0df', '#d8487c')], khaigiang: () => [hoa('#e23b2e', '#8c1f18'), SAO], sinhnhatbac: () => [hoa('#fbd0df', '#d8487c')], lang: () => [LA, SAO], giong: () => [LA], hungvuong: () => [LA, SAO] };
  function bit(k) { const b = (BITS[id()] || (() => [SAO]))(); return b[k % b.length]; }

  // ── Tranh đầu trang + bảng chọn cảnh ──
  function paintHome() {
    const box = $('arCanh');
    if (!box) return;
    const t = theme();
    if (box.dataset.id === t.id) return;
    box.dataset.id = t.id;
    const mid = t.id === 'giong' ? 200 : t.id === 'biendao' ? 290 : 130;
    // Cột đứng cạnh ô nhập tên (vai Học sinh) cắt khung hẹp quanh địa danh; dải ngang thấy cả cảnh
    box.querySelector('.vn-view').innerHTML = `${bannerHtml(t.id, 'vn-pic is-strip')}${img(bannerHref(t.id, `${mid} 246 700 284`), 'vn-pic is-tall')}`;
    $('arCanhName').textContent = t.name;
    $('arCanhFact').textContent = t.fact;
  }

  // ── Lịch sự kiện, sổ tem, câu đố ──
  const api = () => global.EduArena && global.EduArena.api;
  const profile = () => { const A = api(); return A ? A.profile() : null; };
  const dmy = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
  const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const inDays = (n) => (n <= 0 ? 'hôm nay' : n === 1 ? 'ngày mai' : `còn ${n} ngày`);
  let cur; // dịp đang diễn ra + dịp kế tiếp: tính 1 lần cho mỗi ngày
  function now() {
    const d = V.iso(new Date());
    if (!cur || cur.day !== d) cur = { day: d, on: V.eventOn(), next: V.upcoming(undefined, 1)[0] };
    return cur;
  }
  /** Dòng dưới tranh: đang dịp gì, tem được mấy câu; ngày thường thì còn mấy ngày tới dịp kế tiếp. */
  function paintEvent() {
    const el = $('arSuKien');
    if (!el) return;
    const { on, next } = now(), A = api();
    let t = '';
    if (on) {
      const s = V.stampOf(profile(), on.key), name = V.byId(on.id).name;
      t = A && A.role() === 'teacher' ? `Đang là dịp ${name}.` : s.d ? `${name}: em đã có tem của dịp này.` : `${name}: em trả lời đúng ${s.c}/${V.STAMP_GOAL} câu thì nhận tem.`;
    } else if (next) t = `Dịp sắp tới: ${V.byId(next.id).name}, ${inDays(next.days)}.`;
    el.textContent = t;
  }
  function stampNote(p, n) {
    const r = V.addStamp(p, n);
    if (!r) return null;
    const name = V.byId(r.e.id).name;
    const text = r.fresh ? `Em nhận tem ${name} và ${V.STAMP_XU} xu` : r.done ? `Em đã có tem ${name}` : `Tem ${name}: ${r.c}/${V.STAMP_GOAL} câu đúng`;
    paintEvent();
    return { fresh: r.fresh, text, html: `<div class="vn-tem-note">${r.done ? stampHtml(r.e.id) : ''}<p>${r.fresh ? `<b>${text}.</b> Xem lại trong Lịch và sổ tem.` : `${text}.`}</p></div>` };
  }
  const stampHtml = (x) => `<span class="vn-tem" aria-hidden="true">${img(bannerHref(x, '250 252 440 284'), 'vn-tem-pic')}</span>`;

  function calendarHtml() {
    const { on } = now(), up = V.upcoming(), p = profile(), A = api(), teacher = !!A && A.role() === 'teacher';
    const row = (e, note) => {
      const t = V.byId(e.id), m = e.main;
      return `<li>${bannerHtml(t.id, 'vn-thumb', '-60 246 1120 284')}<div><b>${t.name}</b><small>${m ? `${THU[m.getDay()]}, ${dmy(m)}/${m.getFullYear()}` : t.when}</small></div><span>${note}</span></li>`;
    };
    const months = [];
    up.forEach((e) => {
      const d = e.main || e.start, k = `Tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
      if (!months.length || months[months.length - 1][0] !== k) months.push([k, []]);
      months[months.length - 1][1].push(row(e, inDays(e.days)));
    });
    const events = V.THEMES.filter(V.isEvent), got = events.filter((t) => V.stampsFor(p, t.id).length);
    const album = teacher ? '' : `<section class="vn-group"><h3>Sổ tem của em: ${got.length}/${events.length}</h3>
      <p class="vn-note">Mỗi dịp, mỗi năm có 1 tem. Trả lời đúng ${V.STAMP_GOAL} câu trong dịp đó, chơi một mình hay trong phòng của lớp đều tính. Được tem thưởng ${V.STAMP_XU} xu.</p>
      <ul class="vn-album">${events.map((t) => {
        const s = V.stampsFor(p, t.id);
        return `<li class="${s.length ? 'is-got' : ''}">${s.length ? stampHtml(t.id) : '<span class="vn-tem is-empty" aria-hidden="true"></span>'}<b>${t.name}</b><small>${s.length ? s.map((d) => d.slice(0, 4)).join(', ') : 'chưa có'}</small></li>`;
      }).join('')}</ul></section>`;
    return `${teacher ? '' : `<section class="vn-group" id="arDoVui">${quizHtml()}</section>`}
      ${on ? `<section class="vn-group"><h3>Đang diễn ra</h3><ul class="vn-cal">${row(on, on.left ? `còn ${on.left + 1} ngày` : 'ngày cuối')}</ul></section>` : ''}
      ${album}
      ${months.map(([k, li]) => `<section class="vn-group"><h3>${k}</h3><ul class="vn-cal">${li.join('')}</ul></section>`).join('')}`;
  }
  /** Câu đố của cảnh đang dùng: trả lời xong mới hiện đoạn kể, để câu hỏi không nằm ngay dưới đáp án. */
  function quizHtml(picked) {
    const t = theme(), st = V.quizState(profile(), t.id, V.iso(new Date())), done = st || picked !== undefined;
    const [q, opts, k] = t.quiz;
    return `<h3>Câu đố: ${t.name}</h3><p class="vn-q">${q}</p>
      <div class="vn-opts">${opts.map((x, i) => `<button type="button" data-do="${i}" ${done ? 'disabled' : ''} class="${st === 'ok' && i === k ? 'is-ok' : st === 'wait' && i === picked ? 'is-bad' : ''}">${x}</button>`).join('')}</div>
      <p class="vn-note" role="status">${st === 'ok' ? `Đúng rồi.${picked !== undefined ? ` Em được ${V.QUIZ_XU} xu.` : ' Em đã trả lời câu này. Đổi sang cảnh khác để có câu đố mới.'}` : st === 'wait' ? 'Chưa đúng. Em đọc đoạn dưới, ngày mai trả lời tiếp nhé.' : `Trả lời đúng được ${V.QUIZ_XU} xu. Mỗi cảnh có 1 câu đố.`}</p>
      ${done ? `<p class="vn-fact">${t.fact}</p>` : ''}`;
  }
  function openCalendar() {
    const d = $('arLich');
    if (!d) return;
    $('arLichBody').innerHTML = calendarHtml();
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    d.scrollTop = 0;
  }
  function answer(k) {
    const p = profile(), A = api();
    if (!p) return;
    const r = V.answerQuiz(p, id(), k, V.iso(new Date()));
    if (!r) return;
    A.save(); A.refreshWallet(); A.sfx(r.ok ? 'correct' : 'wrong');
    $('arDoVui').innerHTML = quizHtml(k);
  }
  /** Số cột để hàng cuối không chỉ có 1 ô lẻ: trong 4, 5, 3 chọn số cột ít ô trống nhất. */
  const cot = (n) => [4, 5, 3].reduce((a, c) => ((c - n % c) % c < (a - n % a) % a ? c : a));
  function pickerHtml() {
    const item = (val, t, name, when) => `<button type="button" class="vn-item${pref === val ? ' is-on' : ''}" data-canh="${val}" aria-pressed="${pref === val}">
      ${bannerHtml(t.id, 'vn-thumb', '-60 246 1120 284')}<b>${name}</b><small>${when}</small></button>`;
    const now = V.byId(today());
    return `<div class="vn-group"><h3>Đổi theo ngày</h3><div class="vn-items">${item('auto', now, 'Theo lịch', `Hôm nay: ${now.name}`)}</div></div>`
      + Object.keys(V.GROUPS).map((g) => `<div class="vn-group"><h3>${V.GROUPS[g]}</h3><div class="vn-items" style="--cot:${cot(V.THEMES.filter((t) => t.group === g).length)}">${V.THEMES.filter((t) => t.group === g).map((t) => item(t.id, t, t.name, t.when)).join('')}</div></div>`).join('');
  }
  function open() {
    const d = $('arCanhPick');
    if (!d) return;
    $('arCanhList').innerHTML = pickerHtml();
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    const on = d.querySelector('.vn-item.is-on');
    if (on) on.focus({ preventScroll: true });
  }
  function init() {
    const d = $('arCanhPick');
    paintHome(); paintEvent();
    document.addEventListener('arena:vi', paintEvent);   // đổi biệt danh, cộng xu
    document.addEventListener('arena:role', paintEvent); // đổi vai
    if ($('arLichBtn')) $('arLichBtn').addEventListener('click', openCalendar);
    if ($('arLich')) $('arLich').addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (b) answer(+b.dataset.do);
      else if (e.target === $('arLich') || e.target.closest('[data-canh-close]')) $('arLich').close();
    });
    if ($('arCanhBtn')) $('arCanhBtn').addEventListener('click', open);
    if (!d) return;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('.vn-item');
      if (b) {
        d.close();
        choose(b.dataset.canh);
        const A = global.EduArena && global.EduArena.api;
        if (A) A.sfx('trong');
        const view = document.querySelector('#arCanh .vn-view');
        cross(view, '', { w: Math.min(ART.flyer(id()).w * .6, view.clientWidth * .4), ms: 3200 });
      } else if (e.target === d || e.target.closest('[data-canh-close]')) d.close();
    });
  }

  global.EduArenaViet = { id, theme, choose, borrow, coverHref, stampNote, openCalendar, bannerHtml, modeImg, cross, finale, bit, piece: ART.piece, flyer: () => ART.flyer(id()), scene: (mode) => ART.scene(mode, id()), drift: (mode) => ART.drift(mode, id()), open };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
