/* ============================================================
   js/kham-pha/kp-app.js — trang kham-pha-may-tinh.html: thẻ chữ từng chặng, chạy camera theo cuộn (js/canh3d.js),
   kéo linh kiện ra theo cuộn, khối cam đi theo một lần bấm phím, câu tự kiểm tra.
   Cảnh dựng ở kp-canh.js, chuyển động và tương tác ở kp-song.js. Nạp SAU js/canh3d.js, kp-core.js, kp-canh.js, kp-song.js. Tiến độ lưu trên máy (localStorage eduquiz_khampha_v1), 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const C3 = global.EduCanh3D, K = global.EduKhamPha, A = global.EduKhamPhaAnh, CANH = global.EduKhamPhaCanh, SONG = global.EduKhamPhaSong; // A: ảnh thật (kp-anh.js), có thể thiếu
  if (!C3 || !K || !CANH || !SONG) return;
  const { esc } = C3;
  const $ = (s) => document.querySelector(s);
  const LUU = 'eduquiz_khampha_v1';
  const doc = () => { try { return JSON.parse(localStorage.getItem(LUU)) || {}; } catch (e) { return {}; } };
  const ghi = (o) => { try { localStorage.setItem(LUU, JSON.stringify(Object.assign(doc(), o))); } catch (e) { /* bộ nhớ đầy / chế độ riêng tư: bỏ qua */ } };
  // Bài Phần cứng ở trang chủ (quiz-engine.js § _selectMinitestFromUrl)
  const LUYEN = 'index.html?ct=IC3&cap=LV1&bai=' + encodeURIComponent('Bài 1. Tìm hiểu phần cứng cơ bản của máy tính');

  // ============================================================
  // TRANG
  // ============================================================
  const GOI = {
    tong: 'Cuộn xuống, vuốt, dùng phím mũi tên hoặc bấm Tiếp.',
    vaora: 'Gõ vài chữ trên bàn phím của em, hoặc bấm vào phím trong cảnh, rồi nhìn màn hình.',
    mo: 'Bấm vào một bộ phận để tới chặng nói về nó.',
  };
  // Bấm vào linh kiện ở chặng "Mở nắp thân máy": tới chặng nói về linh kiện đó
  const TOI = { bo: 'bo', bus: 'bo', cpu: 'cpu', ram: 'ram', luu: 'luu', gpu: 'gpu', nguon: 'gpu' };
  function theHtml(c, i, n) {
    const cuoi = i === n - 1;
    const quiz = cuoi ? `<ol class="kp-quiz">${K.CAU.map((q, qi) => `<li data-cau="${qi}"><p>${esc(q.hoi)}</p><div class="kp-chon">${q.chon.map((x, ci) => `<button type="button" data-chon="${ci}">${esc(x)}</button>`).join('')}</div><p class="kp-giai" aria-live="polite"></p></li>`).join('')}</ol><p class="kp-diem" aria-live="polite"></p>` : '';
    const nut = cuoi
      ? `<a class="kp-btn" href="${LUYEN}">Luyện bài Phần cứng</a><a class="kp-btn is-phu" href="index.html">Về trang chủ</a><button type="button" class="kp-btn is-phu" data-den="0">Xem lại từ đầu</button>`
      : c.id === 'thaolap'
        ? '<button type="button" class="kp-btn" data-hd="pc">Tháo lắp PC</button><button type="button" class="kp-btn" data-hd="laptop">Tháo lắp laptop</button><button type="button" class="kp-btn is-phu" data-tiep>Tiếp</button>'
        : c.id === 'phim'
          ? '<button type="button" class="kp-btn" data-go-a>Gõ phím A</button><button type="button" class="kp-btn is-phu" data-tiep>Tiếp</button>'
          : `<button type="button" class="kp-btn" data-tiep>Tiếp</button>${i === 0 ? '<button type="button" class="kp-btn is-phu" data-nguon>Bật máy</button>' : ''}`;
    // Ảnh chụp thật của bộ phận (bấm: mở hướng dẫn đúng bước có ảnh, ảnh to, ghi công tác giả)
    const id = A && A.THE_ANH[c.id], a = id && A.ANH[id];
    const hinh = a ? `<button type="button" class="kp-anh-nho" data-xem-anh="${id}"><img src="${A.src(id)}" alt="" width="${a.w}" height="${a.h}" loading="lazy" decoding="async"><span>Ảnh thật. Bấm để xem to</span></button>` : '';
    return `<section class="kp-c${cuoi ? ' is-cuoi' : ''}" id="kpC${i}" data-k="${i}" aria-labelledby="kpH${i}"><div class="kp-the">
      <small class="kp-so-chang">${i + 1}/${n}</small><h2 id="kpH${i}">${esc(c.ten)}</h2><p>${esc(c.chu)}</p>${hinh}
      ${GOI[c.id] ? `<p class="kp-goi">${GOI[c.id]}</p>` : ''}${c.id === 'ram' ? SONG.theRam() : ''}${quiz}
      <div class="kp-nut">${nut}</div></div></section>`;
  }

  function chay() {
    const cuon = $('.kp-cuon'), tg = $('.kp-tg'), ds = K.CHUONG, n = ds.length;
    const k0 = ds.findIndex((c) => c.id === location.hash.slice(1)); // đọc trước khi bộ máy cuộn ghi #chặng-đầu lên địa chỉ
    tg.innerHTML = CANH.dung();
    cuon.insertAdjacentHTML('beforeend', ds.map((c, i) => theHtml(c, i, n)).join(''));
    $('.kp-cham-list').innerHTML = ds.map((c, i) => `<li><button type="button" data-den="${i}" aria-label="Chặng ${i + 1}: ${esc(c.ten)}"></button></li>`).join('');

    // Đồ vật chuyển động theo cuộn: nhớ transform gốc, mỗi khung hình đặt độ lệch phía trước
    const dong = [...tg.querySelectorAll('[data-id]')].map((el) => ({ el, id: el.dataset.id, goc: el.style.transform, tf: el.style.transform, mo: '' }));
    const dat = (d, tf, mo) => { if (d.tf !== tf) { d.tf = tf; d.el.style.transform = tf; } if (mo !== undefined && d.mo !== mo) { d.mo = mo; d.el.style.opacity = mo; } }; // chỉ ghi khi đổi
    const ruot = [...tg.querySelectorAll('[data-ruot]')].map((el) => ({ el, id: el.dataset.ruot, an: null }));
    const cham = dong.find((d) => d.id === 'cham'), chamTen = tg.querySelector('.kp-cham-ten'), man = tg.querySelector('[data-id="manhinh"]');
    const KT = { 'kt-vao': 'vao', 'kt-cpu': 'cpu', 'kt-ra': 'ra', 'kt-nho': 'nho', 'kt-bus': 'bus', 'kt-cu': 'cu', 'kt-alu': 'alu', 'kt-tg': 'tg', 'kt-vong': 'vong' };
    let tenCu = '', may = null;
    const song = SONG.gan({ tg, cuon, may: () => may });
    // Mặt khối cam: phím A lúc gõ, mã 97 khi ở trong máy, tới màn hình mới thành hình chữ a
    const MA = { 'Bàn phím': 'A', 'Cáp USB': 'A', 'Cổng USB': 'A', 'Cáp màn hình': 'a', 'Màn hình': 'a' }, chamMa = tg.querySelectorAll('.kp-cham-ma');
    function onVe(f) {
      dong.forEach((d) => {
        if (d === cham) return;
        if (KT[d.id]) { const u = K.hien(KT[d.id], f); dat(d, `translate3d(0,${(40 * (1 - u)).toFixed(1)}px,0) ${d.goc}`, u.toFixed(3)); if (d.an !== (u === 0)) { d.an = u === 0; d.el.style.visibility = d.an ? 'hidden' : ''; } return; }
        if (d.id === 'manhinh') return;
        if (d.id === 'nap') {
          const x = K.napHong(f);
          dat(d, `translate3d(${x.x.toFixed(1)}px,0,${x.z.toFixed(1)}px) ${d.goc} rotateY(${x.ry.toFixed(1)}deg)`, x.mo.toFixed(3));
          d.el.style.visibility = x.mo < 0.01 ? 'hidden' : '';
          return;
        }
        const l = K.lech(d.id, f);
        dat(d, l.u ? `translate3d(${l.v[0]}px,${-l.v[1]}px,${l.v[2]}px) ${d.goc}` : d.goc);
      });
      ruot.forEach((r) => { const an = !K.thayRuot(r.id, f); if (an !== r.an) { r.an = an; r.el.classList.toggle('is-ngoai', an); } });
      const w = K.duong(f);
      cham.el.style.display = w.hien ? '' : 'none';
      if (w.hien) {
        cham.el.style.transform = `translate3d(${w.p[0].toFixed(1)}px,${(-w.p[1]).toFixed(1)}px,${w.p[2].toFixed(1)}px)`;
        if (w.ten !== tenCu) { tenCu = w.ten; chamTen.textContent = w.ten; chamMa.forEach((m) => { m.textContent = MA[w.ten] || '97'; }); }
      }
      man.classList.toggle('co-chu', f >= 10.85);
      song.khung(f);
    }

    may = C3.chay({
      lia: 1.6, cuon,
      loc: (el) => { const id = el.dataset.id || ''; return el.dataset.ruot || id === 'cham' ? null : !id || /^(dongho|manhinh)$/.test(id) ? 0 : /^kt-/.test(id) ? 40 : 420; }, // linh kiện kéo ra xa nhất khoảng 420
      canh: $('.kp-canh'), tg, ds,
      goc: (w, h) => Math.max(w * (w >= 900 ? 0.6 : 0.62), h * 0.55),
      onChang: (k) => {
        cuon.querySelectorAll('.kp-c').forEach((s, i) => s.classList.toggle('is-on', i === k));
        document.querySelectorAll('.kp-cham-list [data-den]').forEach((x, i) => { if (i === k) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); x.classList.toggle('is-qua', i <= k); });
        song.chang(ds[k].id);
        const d = doc(); if (!(d.max >= k)) ghi({ max: k });
        if (location.hash !== '#' + ds[k].id) history.replaceState(null, '', '#' + ds[k].id);
      },
      onKhung: (f) => { $('.kp-thanh i').style.transform = `scaleX(${Math.min(1, f / (n - 1))})`; },
      onVe,
    });
    onVe(0);

    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tiep]'), d = e.target.closest('[data-den]'), c = e.target.closest('[data-chon]');
      if (t) { may.den(may.k() + 1); return; }
      if (d) { may.den(+d.dataset.den); return; }
      if (c) { traLoi(c); return; }
      const bp = ds[may.k()].id === 'mo' && e.target.closest('.kp-tg [data-g]'), toi = bp && bp.dataset.g.split(' ').map((g) => TOI[g]).find(Boolean);
      if (toi) may.den(ds.findIndex((x) => x.id === toi));
    });
    // Mở thẳng một chặng: kham-pha-may-tinh.html#cpu
    if (k0 > 0) requestAnimationFrame(() => { cuon.scrollTop = k0 * cuon.clientHeight; });
    // Đổi # khi đang ở trang (bấm link tới một chặng): cuộn tới chặng đó
    global.addEventListener('hashchange', () => { const k = ds.findIndex((c) => c.id === location.hash.slice(1)); if (k >= 0 && k !== may.k()) may.den(k); });
    cuon.focus({ preventScroll: true });
    global.EduKhamPhaApp = { may, song };
  }

  function traLoi(b) {
    const li = b.closest('[data-cau]'), i = +li.dataset.cau;
    if (li.classList.contains('is-xong')) return;
    const kq = K.cham(i, b.dataset.chon);
    li.classList.add('is-xong', kq.dung ? 'is-dung' : 'is-sai');
    b.classList.add(kq.dung ? 'is-dung' : 'is-sai');
    li.querySelectorAll('[data-chon]').forEach((x) => { x.disabled = true; if (+x.dataset.chon === K.CAU[i].dung) x.classList.add('is-dap-an'); });
    li.querySelector('.kp-giai').textContent = (kq.dung ? 'Đúng. ' : `Chưa đúng, đáp án là ${kq.dapAn}. `) + kq.giai;
    const xong = document.querySelectorAll('.kp-quiz li.is-xong').length, dung = document.querySelectorAll('.kp-quiz li.is-dung').length;
    if (xong === K.CAU.length) { document.querySelector('.kp-diem').textContent = `Em đúng ${dung}/${K.CAU.length} câu.`; ghi({ cau: dung, xong: 1, lan: (doc().lan || 0) + 1 }); /* lan: Toà nhà học đếm việc trong ngày (js/ve-phong.js) */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else chay();
})(window);
