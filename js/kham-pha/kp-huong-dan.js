/* ============================================================
   js/kham-pha/kp-huong-dan.js: hộp "Hướng dẫn tháo lắp" bằng ảnh chụp thật của trang Khám phá máy tính.
   Hai tab PC / Laptop, từng bước có ảnh, số chú thích đặt trên ảnh, chú thích chữ bên cạnh, dòng ghi công tác giả.
   Mở bằng nút [data-hd="pc|laptop"] (chặng Tháo lắp) hoặc [data-xem-anh="<id ảnh>"] (ảnh nhỏ trên thẻ chặng: mở đúng bước có ảnh đó).
   Phím: ← → đổi bước, Esc đóng. Nạp SAU js/kham-pha/kp-anh.js. Ảnh nằm trong repo (img/kham-pha/), 0 mạng ngoài, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduKhamPhaAnh, C3 = global.EduCanh3D;
  if (!A || !C3) return;
  const esc = C3.esc, HD = A.HUONG_DAN;
  let dlg = null, may = 'pc', i = 0, truoc = null;

  function dung() {
    document.body.insertAdjacentHTML('beforeend', `<dialog class="kp-hd" id="kpHd" aria-labelledby="kpHdTen">
      <div class="kp-hd-dau">
        <div class="kp-hd-tab" role="tablist" aria-label="Loại máy">${Object.keys(HD).map((k) => `<button type="button" role="tab" data-hd-may="${k}">${esc(HD[k].ten)}</button>`).join('')}</div>
        <span class="kp-hd-dem" aria-live="polite"></span>
        <button type="button" class="kp-btn is-phu kp-hd-dong" data-hd-dong>Đóng</button>
      </div>
      <div class="kp-hd-than">
        <figure class="kp-hd-hinh"><div class="kp-hd-khung"><img alt=""><span class="kp-hd-diem"></span></div><figcaption></figcaption></figure>
        <div class="kp-hd-chu">
          <h2 id="kpHdTen"></h2><p class="kp-hd-mo"></p><ol class="kp-hd-chu-thich"></ol><ul class="kp-hd-y"></ul>
          <p class="kp-hd-goi">Tháo máy thì làm ngược lại, từ bước cuối lên bước đầu.</p>
          <div class="kp-nut"><button type="button" class="kp-btn is-phu" data-hd-lui>Bước trước</button><button type="button" class="kp-btn" data-hd-toi>Bước sau</button></div>
        </div>
      </div>
    </dialog>`);
    dlg = document.getElementById('kpHd');
    dlg.addEventListener('click', (e) => {
      const m = e.target.closest('[data-hd-may]');
      if (m) { ve(m.dataset.hdMay, 0); return; }
      if (e.target.closest('[data-hd-lui]')) { ve(may, i - 1); return; }
      if (e.target.closest('[data-hd-toi]')) { if (i >= HD[may].buoc.length - 1) dong(); else ve(may, i + 1); return; }
      if (e.target.closest('[data-hd-dong]') || e.target === dlg) dong(); // bấm nền tối ngoài hộp cũng đóng
    });
    dlg.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); if (i < HD[may].buoc.length - 1) ve(may, i + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); if (i > 0) ve(may, i - 1); }
    });
    dlg.addEventListener('close', () => { if (truoc && truoc.focus) truoc.focus({ preventScroll: true }); });
    // Rê chuột / Tab vào dòng chú thích: sáng số tương ứng trên ảnh
    const sang = (e) => { const li = e.target.closest('[data-diem]'); dlg.querySelectorAll('.kp-hd-diem i').forEach((x) => x.classList.toggle('is-sang', !!li && x.dataset.diem === li.dataset.diem)); };
    dlg.addEventListener('pointerover', sang); dlg.addEventListener('focusin', sang);
  }

  function ve(m, k) {
    const ds = HD[m].buoc;
    may = m; i = Math.max(0, Math.min(ds.length - 1, k));
    const b = ds[i], a = A.ANH[b.anh];
    dlg.querySelectorAll('[data-hd-may]').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.hdMay === m)));
    dlg.querySelector('.kp-hd-dem').textContent = `Bước ${i + 1}/${ds.length}`;
    const img = dlg.querySelector('.kp-hd-khung img');
    img.src = A.src(b.anh); img.width = a.w; img.height = a.h; img.alt = b.ten;
    khop();
    const diem = b.diem || [];
    dlg.querySelector('.kp-hd-diem').innerHTML = diem.map((d, n) => `<i data-diem="${n}" style="left:${d[0]}%;top:${d[1]}%">${n + 1}</i>`).join('');
    dlg.querySelector('.kp-hd-chu-thich').innerHTML = diem.map((d, n) => `<li data-diem="${n}" tabindex="0">${esc(d[2])}</li>`).join('');
    dlg.querySelector('figcaption').innerHTML = `${esc(A.ghiCong(b.anh))}. <a href="${esc(a.nguon)}" target="_blank" rel="noopener">Xem ảnh gốc</a> · <a href="${esc(a.gpUrl)}" target="_blank" rel="noopener">Giấy phép</a>`;
    dlg.querySelector('#kpHdTen').textContent = b.ten;
    dlg.querySelector('.kp-hd-mo').textContent = b.chu;
    dlg.querySelector('.kp-hd-y').innerHTML = (b.y || []).map((x) => `<li>${esc(x)}</li>`).join('');
    dlg.querySelector('[data-hd-lui]').disabled = i === 0;
    dlg.querySelector('[data-hd-toi]').textContent = i === ds.length - 1 ? 'Xong' : 'Bước sau';
    dlg.querySelector('.kp-hd-chu').scrollTop = 0;
    // Tải sẵn ảnh bước sau cho đỡ chờ
    const sau = ds[i + 1]; if (sau) { const p = new Image(); p.src = A.src(sau.anh); }
  }

  // Khung ảnh đúng tỉ lệ ảnh, vừa ô bên trái: số chú thích (toạ độ %) nằm đúng chỗ trên ảnh
  function khop() {
    if (!dlg) return;
    const a = A.ANH[HD[may].buoc[i].anh], hinh = dlg.querySelector('.kp-hd-hinh'), khung = dlg.querySelector('.kp-hd-khung');
    const cap = dlg.querySelector('figcaption'), cs = getComputedStyle(hinh);
    const W = hinh.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const dung = global.matchMedia('(max-width: 899px)').matches; // màn hẹp: ảnh xếp trên, cao tối đa 45% màn hình
    const H = dung ? global.innerHeight * 0.45 : hinh.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - cap.offsetHeight - 8;
    const r = Math.min(W / a.w, H / a.h);
    khung.style.width = Math.floor(a.w * r) + 'px'; khung.style.height = Math.floor(a.h * r) + 'px';
  }
  global.addEventListener('resize', () => { if (dlg && dlg.open) khop(); });

  function mo(m, k) {
    if (!HD[m]) return;
    if (!dlg) dung();
    truoc = document.activeElement;
    ve(m, k || 0);
    if (!dlg.open) dlg.showModal();
    khop(); // đo lại khi hộp đã hiện
    dlg.querySelector('[data-hd-toi]').focus({ preventScroll: true });
  }
  function dong() { if (dlg && dlg.open) dlg.close(); }
  // Ảnh id → bước đầu tiên dùng ảnh đó
  function timAnh(id) {
    for (const m of Object.keys(HD)) { const k = HD[m].buoc.findIndex((b) => b.anh === id); if (k >= 0) return [m, k]; }
    return null;
  }

  document.addEventListener('click', (e) => {
    const h = e.target.closest('[data-hd]'), x = e.target.closest('[data-xem-anh]');
    if (h) { e.preventDefault(); mo(h.dataset.hd, 0); }
    else if (x) { const t = timAnh(x.dataset.xemAnh); if (t) { e.preventDefault(); mo(t[0], t[1]); } }
  });

  global.EduKhamPhaHuongDan = { mo, dong, state: () => ({ mo: !!(dlg && dlg.open), may, i }) };
})(window);
