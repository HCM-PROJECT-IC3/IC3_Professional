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
  const veHref = (t, vb) => href(`b|${t}|${vb || ''}`, () => ART.banner(t, vb));
  // Tranh chủ đề và địa danh: ảnh chụp từ cảnh 3D (scripts/chup-tranh-tran.mjs); hỏng ảnh thì dùng tranh vẽ
  const cu = new Map(), hong = (src, ve) => { cu.set(src.split('#')[0], ve); return src; };
  document.addEventListener('error', (e) => { const i = e.target; if (!i || i.tagName !== 'IMG') return; const ve = cu.get(i.getAttribute('src')); if (ve) i.src = ve(); }, true);
  const bannerHref = (t, vb) => hong(`img/tran3d/dip-${t}.webp`, () => veHref(t, vb || WIDE));
  const img = (src, cls) => `<img class="${cls}" src="${src}" alt="" decoding="async" draggable="false">`;
  const WIDE = '-900 246 2800 284'; // dải ngang: lấy cả hai bên; khung hẹp hơn thì trình duyệt tự cắt về giữa
  const bannerHtml = (t, cls, vb) => img(bannerHref(t || id(), vb || WIDE), cls || 'vn-pic');
  const MODE_VB = { heist: '-60 210 1120 290', speed: '-60 250 1120 290', survival: '-60 250 1120 290', spell: '-60 236 1120 290', moon: '-60 0 1120 290', boss: '-60 200 1120 290' };
  const modeImg = (mode) => img(hong(`img/tran3d/the-${mode}.webp`, () => href(`m|${mode}`, () => `<svg viewBox="${MODE_VB[mode]}" preserveAspectRatio="xMidYMid slice">${ART.cover(mode, 'lang')}</svg>`)), 'vn-pic');

  // ── Hình chạy ngang 1 khung (khung phải overflow hidden, position khác static) ──
  /** o: { w: rộng px, bottom | top: px, ms, delay, rise: px bay lên dần khi đi ngang }. Chỉ transform → không vẽ lại cảnh phía sau. */
  function cross(box, name, o) {
    if (!box || reduced() || document.hidden) return null;
    const f = name ? { svg: ART.piece(name), w: 300, air: name === 'rong' || name === 'may' } : ART.flyer(id());
    const opt = Object.assign({ w: f.w, ms: 3600, delay: 0, rise: 0 }, o);
    const el = document.createElement('span');
    el.className = 'vn-fly' + (f.air ? ' is-air' : ' is-ground') + (name ? ' is-' + name : '');
    el.setAttribute('aria-hidden', 'true');
    el.style.width = opt.w + 'px';
    if (opt.top !== undefined) el.style.top = opt.top + 'px'; else if (opt.bottom !== undefined) el.style.bottom = opt.bottom + 'px';
    else if (f.air) el.style.top = '8%'; else el.style.bottom = '4%';
    el.innerHTML = `<span>${f.svg}</span>`;
    box.appendChild(el);
    const x0 = (opt.x0 === undefined ? 0 : opt.x0) - opt.w - 20, x1 = (opt.x1 === undefined ? box.clientWidth : opt.x1) + 20, r = opt.rise;
    const kf = r ? [{ transform: `translate(${x0}px,0)` }, { transform: `translate(${x0 + (x1 - x0) * .5}px,${-r * .62}px)` }, { transform: `translate(${x1}px,${-r}px)` }]
      : [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }];
    const a = el.animate(kf, { duration: opt.ms, delay: opt.delay, easing: r ? 'cubic-bezier(.35,.1,.6,1)' : 'linear', fill: 'both' });
    a.onfinish = a.oncancel = () => el.remove();
    return el;
  }
  /** Mưa nhỏ theo dịp: n hình rơi (hoa, lá, sao) hoặc bay lên (đèn lồng, đèn trời) qua khung box, 1 lần. Chỉ transform + opacity. */
  function shower(box, list, n, up) {
    if (!box || !list.length) return;
    const W = box.clientWidth, H = box.clientHeight;
    for (let k = 0; k < n; k++) {
      const el = document.createElement('span'), s = up ? 30 + (k % 3) * 8 : 16 + (k % 3) * 5, x = Math.round(((k * 397 + 83) % 1000) / 1000 * (W - s)), sway = (k % 2 ? 1 : -1) * (24 + (k * 13) % 40);
      el.className = 'vn-rain' + (up ? ' is-up' : '');
      el.style.cssText = `left:${x}px;width:${s}px`;
      el.innerHTML = list[k % list.length];
      box.appendChild(el);
      const y0 = up ? H + 20 : -40, y1 = up ? -H * (.55 + (k % 4) * .1) : H + 30, spin = up ? 0 : 200 + (k * 47) % 260;
      const a = el.animate([
        { transform: `translate(0,${y0}px) rotate(0)`, opacity: 0 }, { opacity: 1, offset: .08 },
        { transform: `translate(${sway}px,${R(y0 + (y1 - y0) * .5)}px) rotate(${spin * .5}deg)`, offset: .5 },
        { opacity: 1, offset: up ? .7 : .88 }, { transform: `translate(0,${y1}px) rotate(${spin}deg)`, opacity: 0 },
      ], { duration: (up ? 5200 : 3600) + (k * 331) % 1600, delay: (k * 173) % (up ? 1800 : 2400), easing: up ? 'ease-out' : 'linear', fill: 'both' });
      a.onfinish = a.oncancel = () => el.remove();
    }
  }
  const R = Math.round;
  // Lồng đèn bay lên theo dịp (đèn trời, đèn lồng); dịp khác không có
  const RISE = { trungthu: () => [ART.piece('denlong'), ART.piece('denlong', '#f2b632'), ART.piece('dentroi')], tet: () => [ART.piece('denlong'), ART.piece('denlong', '#f2b632')], nammoi: () => [ART.piece('dentroi')], giangsinh: () => [ART.piece('dentroi')], quockhanh: () => [ART.piece('dentroi')] };
  /** Kết trận: hạng 1 có rồng bay vút lên giữa mây, rồi hình của chủ đề chạy dưới và hoa/đèn theo dịp; hạng 2, 3 có hình chủ đề và ít hoa. */
  function finale(place) {
    if (reduced() || document.hidden || !(place >= 1 && place <= 3)) return;
    const box = document.createElement('div');
    box.className = 'vn-finale';
    box.setAttribute('aria-hidden', 'true');
    document.body.appendChild(box);
    const vw = global.innerWidth, vh = global.innerHeight, k = Math.max(.55, Math.min(1, vw / 1200)), fl = ART.flyer(id()), w = fl.w * k;
    const bits = (BITS[id()] || (() => [SAO]))();
    if (place === 1) {
      const rw = R(vw < 700 ? vw * .85 : Math.min(640, vw * .42)), top = Math.round(vh * .5), rise = Math.round(vh * .42);
      cross(box, 'may', { w: 120 * k, top: top + 96, rise: rise * .8, ms: 7600, delay: 0 });
      cross(box, 'rong', { w: rw, top, rise, ms: 6400, delay: 250 });
      cross(box, 'may', { w: 140 * k, top: top + 70, rise: rise * .9, ms: 6800, delay: 900 });
      cross(box, '', { w, bottom: R(vh * (fl.air ? .16 : .03)), ms: 4400, delay: 2600 });
      shower(box, bits, vw < 700 ? 10 : 16, false);
      if (RISE[id()]) setTimeout(() => shower(box, RISE[id()](), vw < 700 ? 3 : 5, true), 1200);
    } else {
      cross(box, '', { w, bottom: R(vh * (fl.air ? .14 : .03)), ms: 4200, delay: 0 });
      shower(box, bits, vw < 700 ? 5 : 8, false);
    }
    setTimeout(() => box.remove(), 10000);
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

  /** Thể thao của em: số trận, số thắng, kỷ lục từng môn (lưu trên máy, không gọi mạng). */
  function sportsHtml(p) {
    const c = p.cau || {}, t = p.tt || {}, so = (x) => (x && x.tran ? `${x.tran} trận, thắng ${x.thang || 0}` : 'Chưa chơi');
    const ds = [
      ['cau', 'Cầu lông', c, c.dai ? `Pha dài nhất ${c.dai} lần chạm cầu` : ''],
      ['ro', 'Bóng rổ', t.ro, t.ro && t.ro.ky ? `Kỷ lục ${t.ro.ky} điểm` : ''],
      ['day', 'Nhảy dây', t.day, t.day && t.day.ky ? `Kỷ lục ${t.day.ky} cái` : ''],
      ['sut', 'Sút phạt đền', t.sut, t.sut && t.sut.ky ? `Kỷ lục ${t.sut.ky} bàn` : ''],
      ['chay', 'Chạy vượt rào', t.chay, t.chay && t.chay.thang ? `Về nhất ${t.chay.thang} lần` : ''],
    ], S = global.EduArenaSan, coChoi = !!(S && S.moCau && S.moTT);
    const choi = ds.some((d) => d[2] && d[2].tran), K = global.EduArenaTTCore, A = api(), th = K && K.thuThach && A && A.today ? K.thuThach(A.today()) : null, xong = th && (p.ttNgay || {}).ngay === th.ngay, HC = global.EduArenaHoc, lu = HC && A && A.today ? HC.luotNay(A) : null;
    return `<section class="vn-group"><h3>Thể thao của em</h3>${lu ? `<p class="vn-note">${HC.chuLuot(lu).trim()} Mỗi 5 câu đúng khi làm bài được thêm 1 lượt.</p>` : ''}${th ? `<p class="vn-thu${xong ? ' is-xong' : ''}">${xong ? 'Em đã xong thử thách hôm nay.' : `Thử thách hôm nay: <b>${K.MON[th.mon].ten}</b>, ${th.chu}. Thêm ${th.xu} xu.`}</p>` : ''}${choi ? '' : '<p class="vn-note">Các bạn trong sân rủ chơi cầu lông, bóng rổ, nhảy dây. Ra cổng trường có sút phạt đền và chạy vượt rào.</p>'}
      <ul class="vn-tt">${ds.map(([id, ten, x, ky]) => `<li><div><b>${ten}</b><small>${so(x)}</small></div><span>${ky}</span>${coChoi ? `<button type="button" data-choi="${id}" aria-label="Chơi ${ten}">Chơi</button>` : ''}</li>`).join('')}</ul></section>`;
  }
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
      ${teacher ? '' : sportsHtml(p)}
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
  // ── Bảng chọn cảnh (12/12/2026): cổng đình ở đầu, nền sân gạch, mỗi nhóm một màu + biểu tượng, thẻ ảnh lớn.
  //    Dữ liệu vẫn lấy từ V.GROUPS / V.THEMES; nút vẫn là .vn-item[data-canh] → init() và kiểm thử không đổi.
  //    Tranh thẻ nạp dần khi cuộn tới (IntersectionObserver): mở bảng không còn dựng sẵn cả 27 tranh. css/arena-viet.css
  const NHOM = {
    auto: ['#6b5a44', '<rect x="3" y="5" width="18" height="15" rx="2" fill="none" stroke="#fff" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="7" y="13" width="4" height="4" fill="#fff"/>'],
    le: ['#c8402f', '<path d="M12 2v2" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M8 5h8M8 19h8" stroke="#fff" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="12" rx="6.5" ry="6.2" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 6v12M12 19v3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>'],
    nam: ['#2f7fc4', '<path d="M12 6Q7.500 3.500 3 5v13q4.500-1.500 9 1 4.500-2.500 9-1V5q-4.500-1.500-9 1zM12 6v13" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'],
    hoi: ['#3f9a62', '<path d="M2 11q3 0 4-3h12q1 3 4 3l-2 2H4z" fill="#fff"/><path d="M6 13v7M18 13v7M10 20v-4h4v4M4 20h16" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M9 8l3-4 3 4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>'],
    su: ['#8a5a3c', '<circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff" stroke-width="1.3"/><path d="M12 8.600l1 2.300 2.400.2-1.800 1.600.6 2.400-2.200-1.300-2.200 1.300.6-2.400-1.800-1.600 2.400-.2z" fill="#fff"/>'],
  };
  const hinhNhom = (g) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${NHOM[g][1]}</svg>`;
  // Mái đình: mái cong, hai đầu đao vểnh, dải ngói; mảng phẳng có viền (cùng nét với tranh Sân trường)
  const MAI = '<svg class="vn-pick-mai" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
    + '<path d="M0 40V30Q30 28 46 12q4-6 10-2-4 6 2 10h884q6-4 2-10 6-4 10 2 16 16 46 18v10z" fill="#5b3d33"/>'
    + '<path d="M60 20h880v8H60z" fill="#7a4e36"/><path d="M60 20h880" stroke="#3a2622" stroke-width="2"/>'
    + Array.from({ length: 44 }, (_, k) => `<path d="M${70 + k * 20} 21v7" stroke="#3a2622" stroke-width="1.4"/>`).join('') + '</svg>';
  const DEM_CANH = (g) => V.THEMES.filter((t) => t.group === g).length;
  function pickerHtml() {
    const item = (val, t, name, when, g) => `<button type="button" class="vn-item${pref === val ? ' is-on' : ''}" data-canh="${val}" data-thumb="${t.id}" aria-pressed="${pref === val}" style="--g:${NHOM[g][0]}">
      <span class="vn-thumb-box"><span class="vn-thumb-ph" aria-hidden="true"></span>${pref === val ? '<span class="vn-on-tag">Đang dùng</span>' : ''}</span>
      <span class="vn-cap2"><b>${name}</b><small>${when}</small></span></button>`;
    const now = V.byId(today());
    const tabs = Object.keys(V.GROUPS).map((g) => `<a href="#vnNhom-${g}" class="vn-tab" style="--g:${NHOM[g][0]}">${hinhNhom(g)}<span>${V.GROUPS[g]}</span></a>`).join('');
    return `<nav class="vn-tabs" aria-label="Nhóm cảnh">${tabs}</nav>`
      + `<section class="vn-group is-auto" style="--g:${NHOM.auto[0]}"><h3><span class="vn-g-ic">${hinhNhom('auto')}</span>Đổi theo ngày<small>Tự đổi cảnh theo dịp lễ trong năm</small></h3><div class="vn-items">${item('auto', now, 'Theo lịch', `Hôm nay: ${now.name}`, 'auto')}</div></section>`
      + Object.keys(V.GROUPS).map((g) => `<section class="vn-group" id="vnNhom-${g}" style="--g:${NHOM[g][0]}"><h3><span class="vn-g-ic">${hinhNhom(g)}</span>${V.GROUPS[g]}<small>${DEM_CANH(g)} cảnh</small></h3><div class="vn-items" style="--cot:${cot(DEM_CANH(g))}">${V.THEMES.filter((t) => t.group === g).map((t) => item(t.id, t, t.name, t.when, g)).join('')}</div></section>`).join('');
  }
  /** Gắn tranh vào thẻ khi thẻ sắp hiện; thẻ đã có tranh thì thôi. Trình duyệt cũ (không IO): gắn hết một lần. */
  let io = null;
  function napTranh(box) {
    const VB = '-60 246 1120 284';
    const gan = (b) => {
      const k = b.closest('.vn-item').dataset.thumb, ph = b.querySelector('.vn-thumb-ph');
      if (!ph) return;
      const im = new Image();
      im.className = 'vn-thumb'; im.alt = ''; im.decoding = 'async'; im.draggable = false;
      im.onload = () => b.classList.add('is-ready');
      im.src = bannerHref(k, VB);
      ph.replaceWith(im);
    };
    const boxes = [...box.querySelectorAll('.vn-thumb-box')];
    if (!('IntersectionObserver' in global)) { boxes.forEach(gan); return; }
    if (io) io.disconnect();
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); gan(e.target); } }), { root: box.closest('dialog'), rootMargin: '200px 0px' });
    boxes.forEach((b) => io.observe(b));
  }
  function open() {
    const d = $('arCanhPick');
    if (!d) return;
    $('arCanhList').innerHTML = pickerHtml();
    if (!d.querySelector('.vn-pick-mai')) d.querySelector('.vn-pick-head')?.insertAdjacentHTML('afterbegin', MAI);
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    napTranh($('arCanhList'));
    const on = d.querySelector('.vn-item.is-on');
    if (on) { on.focus({ preventScroll: true }); if (on.dataset.canh !== 'auto') on.scrollIntoView({ block: 'nearest' }); }
  }
  /** Nút nhóm ở đầu bảng: cuộn trong bảng tới nhóm, không đổi địa chỉ trang. */
  function denNhom(e) {
    const a = e.target.closest('.vn-tab');
    if (!a) return false;
    e.preventDefault();
    const g = document.querySelector(a.getAttribute('href'));
    if (g) g.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
    return true;
  }
  function init() {
    const d = $('arCanhPick');
    paintHome(); paintEvent();
    document.addEventListener('arena:vi', paintEvent);   // đổi biệt danh, cộng xu
    document.addEventListener('arena:role', paintEvent); // đổi vai
    if ($('arLichBtn')) $('arLichBtn').addEventListener('click', openCalendar);
    if ($('arLich')) $('arLich').addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]'), ch = e.target.closest('[data-choi]'), S = global.EduArenaSan;
      if (ch && S) { $('arLich').close(); if (ch.dataset.choi === 'cau') S.moCau(); else S.moTT(ch.dataset.choi); return; }
      if (e.target.closest('[data-doi-canh]')) { $('arLich').close(); open(); return; } /* Đổi cảnh ở Bảng tin (trong phòng không còn tranh đầu trang) */
      if (b) answer(+b.dataset.do);
      else if (e.target === $('arLich') || e.target.closest('[data-canh-close]')) $('arLich').close();
    });
    if ($('arCanhBtn')) $('arCanhBtn').addEventListener('click', open);
    if (!d) return;
    d.addEventListener('click', (e) => {
      if (denNhom(e)) return;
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
