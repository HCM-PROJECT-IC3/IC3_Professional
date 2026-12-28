/* ============================================================
   js/lobby-bai-hoc.js — trang bài học ở trang chủ (28/12/2026).
     • #lobbyLoTrinh: 3 thẻ bìa "Vừa học · Hôm nay · Chuẩn bị", bấm thẻ nào thì trang bên dưới mở bài đó;
     • #lobbyNho: 3 ý cần nhớ + việc chuẩn bị, #lobbyTranh: tranh vẽ theo chủ đề — của bài đang chọn trong ô Bài luyện tập.
   Kế hoạch lấy từ js/lobby-today-lesson.js. Chỉ đọc máy này, không gọi mạng.
   ============================================================ */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lt = $('lobbyLoTrinh'), nho = $('lobbyNho'), tranh = $('lobbyTranh'), sel = $('minitestSelect'), card = document.querySelector('#lobby .lobby-card');
  if (!lt || !nho || !tranh || !sel || !card || !window.EduBaiHoc) return;
  const THE = [['vua', 'Vừa học'], ['nay', 'Hôm nay'], ['toi', 'Chuẩn bị']];
  const NHAN = { vua: 'Bài vừa học', nay: 'Bài hôm nay', toi: 'Bài sắp học', '': 'Bài em chọn' };
  const tenGon = (b) => (b.nhan === 'Ôn tập' || b.nhan === 'Kiểm tra' ? b.ten : b.nhan);
  const tenBai = (b) => (b.nhan === 'Ôn tập' || b.nhan === 'Kiểm tra' ? b.ten : `${b.nhan}. ${b.ten}`);

  /** Bài đang chọn trong ô → { k: 'vua'|'nay'|'toi'|'', b: describe | null } */
  function dangChon() {
    const p = window.EduBaiHomNay && window.EduBaiHomNay.xem(), v = sel.value;
    if (!p || !v) return { k: '', b: null, p };
    const k = ['nay', 'vua', 'toi'].find((x) => p[x] && p[x].tim(v)) || '';
    if (k) return { k, b: p[k], p };
    const them = p.them.find((b) => b.tim(v));
    if (them) return { k: 'nay', b: them, p };
    const so = v.match(/^Bài (\d+)[.:]/);
    if (so) return { k: '', b: p.ta({ bai: +so[1] }), p };
    const r = p.rows.find((x) => !x.bai && v.includes(x.title));
    return { k: '', b: r ? p.ta({ kind: r.kind === 'kt' ? 'kt' : 'on', title: r.title }) : null, p };
  }
  /** Điểm lần làm gần nhất của bài này trên máy (js/learning-hub.js). */
  function lanTruoc() {
    try {
      const gon = (t) => String(t || '').replace(/\s*\(Tiết \d+\)/, '').replace(/\s*\(\d+\s*câu\)\s*$/i, '').trim().toLowerCase(), t = gon(sel.selectedOptions[0] && sel.selectedOptions[0].text);
      const m = window.EduLearningHub && window.EduLearningHub.studentSummary && window.EduLearningHub.studentSummary();
      const r = m && t ? m.recent.find((x) => gon(x.title) === t) : null;
      return r ? r.score : null;
    } catch (e) { return null; }
  }

  let cu = '';
  function ve() {
    const { k, b, p } = dangChon(), biet = !!($('studentName')?.value && $('studentClass')?.value);
    const de = !!document.querySelector('.custom-exam-banner');
    const coThe = !!(p && p.nay) && biet && !de;
    const diem = lanTruoc(), nguon = p && p.nguon === 'so' ? `theo sổ lớp ${p.lop}` : 'theo phân phối chương trình';
    const khoa = JSON.stringify([k, b, coThe, biet, de, diem, nguon, p && p.tiet, p && p.vua && p.vua.id, p && p.nay && p.nay.id, p && p.toi && [p.toi.id, p.toi.chuanBi], sel.value]);
    if (khoa === cu) return;
    cu = khoa;
    lt.hidden = !coThe;
    card.classList.toggle('co-the', coThe);
    if (coThe) {
      lt.innerHTML = THE.map(([id, chu]) => (p[id] ? `<button type="button" class="lt-the" data-the="${id}" aria-pressed="${k === id}" title="${esc(tenBai(p[id]))}"><b>${chu}</b><span>${esc(tenGon(p[id]))}</span></button>` : '')).join('')
        + (p.tiet ? `<p class="lt-tiet"><span>Tiết ${p.tiet} trên ${p.tong}</span><i aria-hidden="true"><i style="width:${Math.round(p.tiet / p.tong * 100)}%"></i></i></p>` : '');
    }
    nho.hidden = tranh.hidden = !biet || de || !sel.value;
    if (nho.hidden) return;
    const h = b || { ten: sel.value, hoc: ['Các câu trong bài cùng nói về một chủ đề', 'Câu nào chưa chắc thì đánh dấu, làm câu khác trước', 'Làm sai thì đọc lời giải thích rồi hãy sang câu sau'], chuanBi: '' };
    const cuoi = k === 'toi' && h.chuanBi ? ['Việc cần chuẩn bị', h.chuanBi]
      : diem != null ? ['Lần trước', `${diem}%${diem < 70 ? ', làm lại cho chắc' : ', làm lại để điểm cao hơn'}`]
        : k === 'nay' && p.toi && p.toi.chuanBi ? ['Cho buổi sau', p.toi.chuanBi] : null;
    nho.innerHTML = `<h3>${b ? 'Cần nhớ' : 'Cách làm'}</h3><ul>${h.hoc.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${cuoi ? `<p class="nho-cuoi"><b>${cuoi[0]}:</b> ${esc(cuoi[1])}</p>` : ''}`;
    nho.dataset.nhan = NHAN[k] + (k ? ` · ${nguon}` : '');
    const loai = window.EduBaiHoc.hinhOf(h.ten);
    if (window.EduTranhBai && tranh.dataset.loai !== loai) { tranh.dataset.loai = loai; tranh.innerHTML = window.EduTranhBai.svg(loai); }
    nhan();
  }
  /** Dòng nhỏ trên tên bài: "Bài hôm nay · theo sổ lớp 4A2". #lobbySummary được js/lobby-form-ux.js vẽ lại sau mỗi cú bấm → gắn bằng thuộc tính, CSS hiện. */
  function nhan() { $('lobbySummary')?.setAttribute('data-nhan', nho.dataset.nhan || ''); }

  lt.addEventListener('click', (e) => {
    const t = e.target.closest('[data-the]');
    if (!t) return;
    window.EduBaiHomNay.chon(t.dataset.the);
    ve();
    lt.querySelector(`[data-the="${t.dataset.the}"]`)?.focus({ preventScroll: true });
  });
  window.addEventListener('edu:bai-hom-nay', ve);
  window.addEventListener('edu:record-saved', () => { cu = ''; ve(); });
  ['studentClass', 'studentName', 'minitestSelect', 'levelSelect'].forEach((id) => $(id)?.addEventListener('change', () => setTimeout(ve, 80)));
  document.addEventListener('edu:code-ok', () => setTimeout(ve, 80));
  /** Tiết ôn của sổ dùng bộ câu theo chủ đề → tên hiện là "Ôn tập 3: Quản lý thông tin", không phải "3. Quản lý thông tin". */
  const tieuDe = () => { const { b } = dangChon(); return b && b.mode !== 'bai' && b.nhan === 'Ôn tập' && b.chuDe ? `${b.ten}: ${b.chuDe}` : ''; };
  window.EduLobbyBai = { dangChon, ve, tieuDe };
  ve(); setTimeout(ve, 500);
})();
