/* ============================================================
   js/arena/arena-hoc.js — luật chung cho câu hỏi trong trò chơi (cầu lông js/arena/arena-cau.js, 4 môn js/arena/arena-the-thao.js).
   Mục đích: em phải đọc câu hỏi mới chơi tiếp được, câu sai được hỏi lại, không bấm bừa cho qua.
     EduArenaHoc.thoiGianDoc(q)        ms tối thiểu để đọc câu và các đáp án (1,5 đến 4,5 giây)
     EduArenaHoc.chonCau(T, bo)        câu tiếp theo: câu sai đến lượt hỏi lại thì hỏi lại, không thì lấy câu mới trong bộ
     EduArenaHoc.ghiSai(T, q)          câu sai: hỏi lại sau 2 câu nữa, mỗi câu hỏi lại một lần
     EduArenaHoc.chuoi(T)              số câu đúng liên tiếp tính đến câu vừa trả lời
     EduArenaHoc.moCau(h, q)           khoá nút đáp án khi em đang đọc, vạch đọc chạy hết thì mở; trả về { xong() }
     EduArenaHoc.choDoc(nut, ms)       nút "chơi tiếp" sau câu sai chỉ bấm được khi em đã có thời gian đọc lời giải
     EduArenaHoc.luotSan(p, ngay)      lượt ra sân hôm nay: 2 lượt miễn phí, cứ 5 câu đúng ở chế độ học (Chơi một mình, Phòng cả lớp) thêm 1 lượt
     EduArenaHoc.ghiTran(p, ngay)      trừ 1 lượt khi vào trận;  ghiDungChoi(p, ngay, n): câu đúng trong trò chơi không tính ra lượt
     EduArenaHoc.thuHtml(ds, het, ten)  ô thử thách trận (cầu lông, 4 môn): ds = [{ ten, dat, tien }]; baoThu(el, ten) lời báo vừa đạt
     EduArenaHoc.nhoSai(p, log) / onTruoc(T, p, bo)   nhớ tối đa 2 câu sai của trận này, trận sau hỏi lại trước tiên
   Không mạng: lượt và câu sai lưu trong hồ sơ trên máy (p.choiNgay, p.cauSai).
   ============================================================ */
(function (global) {
  'use strict';
  const NHAC_LAI = 2; // câu sai hỏi lại sau mấy câu
  const MIEN_PHI = 2, CAU_MOI_LUOT = 5; // lượt ra sân mỗi ngày
  const ngayChoi = (p, ngay) => (p.choiNgay && p.choiNgay.ngay === ngay ? p.choiNgay : (p.choiNgay = { ngay, tran: 0, dungChoi: 0 }));
  function luotSan(p, ngay) {
    const c = ngayChoi(p, ngay), tong = p.daily && p.daily.day === ngay ? p.daily.correct || 0 : 0, hoc = Math.max(0, tong - c.dungChoi), co = MIEN_PHI + Math.floor(hoc / CAU_MOI_LUOT);
    return { co, da: c.tran, con: Math.max(0, co - c.tran), hoc, canThem: CAU_MOI_LUOT - (hoc % CAU_MOI_LUOT) };
  }
  const ghiTran = (p, ngay) => { ngayChoi(p, ngay).tran++; };
  const ghiDungChoi = (p, ngay, n) => { ngayChoi(p, ngay).dungChoi += Math.max(0, n | 0); };
  const nhoSai = (p, log) => { const s = []; log.forEach((x) => { if (!x.ok && x.q && x.q.text && !s.includes(x.q.text)) s.push(x.q.text); }); p.cauSai = s.slice(-2); };
  function onTruoc(T, p, bo) {
    const ds = (p.cauSai || []).map((t) => bo.find((q) => q.text === t)).filter(Boolean); if (!ds.length) return 0;
    const l = T.hoiLai || (T.hoiLai = []), da = T.daHoiLai || (T.daHoiLai = []); ds.forEach((q) => { l.push({ q, sau: 0, on: true }); da.push(q); }); return ds.length;
  }
  const thoiGianDoc = (q) => {
    const n = String((q && q.text) || '').length + String(((q && q.options) || []).join(' ')).length * .5;
    return Math.round(Math.min(4500, Math.max(1500, 900 + n * 22)));
  };
  function chonCau(T, bo) {
    const l = T.hoiLai || (T.hoiLai = []), i = l.findIndex((x) => T.cau >= x.sau);
    if (i >= 0) { const x = l.splice(i, 1)[0]; return { q: x.q, lai: true, on: !!x.on }; }
    T.ke = (T.ke || 0) + 1; return { q: bo[(T.ke - 1) % bo.length], lai: false };
  }
  function ghiSai(T, q) {
    const da = T.daHoiLai || (T.daHoiLai = []); if (da.includes(q)) return false;
    da.push(q); (T.hoiLai || (T.hoiLai = [])).push({ q, sau: T.cau + NHAC_LAI }); return true;
  }
  const chuoi = (T) => { let n = 0; for (let i = T.log.length - 1; i >= 0 && T.log[i].ok; i--) n++; return n; };
  function moCau(h, q) {
    const ms = thoiGianDoc(q), nut = [...h.querySelectorAll('[data-da]')], so = h.querySelector('.cl-so'), v = document.createElement('p');
    v.className = 'cl-doc'; v.setAttribute('aria-hidden', 'true'); v.innerHTML = `<i style="--doc:${ms}ms"></i><span>Đọc kỹ câu hỏi</span>`;
    if (so) so.after(v); else h.prepend(v);
    h.classList.add('is-doc'); nut.forEach((b) => b.setAttribute('aria-disabled', 'true'));
    let mo = false; const t = setTimeout(() => { mo = true; h.classList.remove('is-doc'); nut.forEach((b) => b.removeAttribute('aria-disabled')); v.lastChild.textContent = 'Chọn đáp án đúng'; v.classList.add('is-mo'); }, ms);
    return { xong: () => mo, huy: () => clearTimeout(t), ms };
  }
  function choDoc(nut, ms) {
    if (!nut) return; ms = ms || 2500; nut.disabled = true; nut.classList.add('is-cho'); nut.style.setProperty('--cho', ms + 'ms');
    setTimeout(() => { nut.disabled = false; nut.classList.remove('is-cho'); if (nut.isConnected) nut.focus({ preventScroll: true }); }, ms);
  }
  /** Lượt của em lúc này; thầy cô xem thử thì không giới hạn (null). */
  const luotNay = (A) => (A.role && A.role() === 'teacher' ? null : luotSan(A.profile(), A.today()));
  const chuLuot = (lu) => (!lu ? '' : lu.con ? ` Hôm nay em còn <b>${lu.con}</b> lượt ra sân.` : ` <b>Em đã chơi hết lượt hôm nay.</b> Làm đúng thêm ${lu.canThem} câu ở Phòng Tin học hoặc Phòng cả lớp thì có thêm 1 lượt.`);
  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** Ba ô thử thách. het: màn kết quả (ô đạt ghi thêm xu). tieuDe: dòng chữ trên các ô. */
  const thuHtml = (ds, het, tieuDe) => `${tieuDe === false ? '' : `<p class="cl-ttc">${escH(tieuDe || 'Thử thách trận này')}</p>`}<ul class="cl-tt${het ? ' is-het' : ''}">${ds.map((x) => `<li class="${x.dat ? 'is-dat' : ''}"><b>${escH(x.ten)}</b><span>${escH(x.dat ? (het ? 'Đạt, +2 xu' : 'Đạt') : x.tien)}</span></li>`).join('')}</ul>`;
  /** Báo một thử thách vừa đạt ở ô el (ẩn sau vài giây: việc của vòng vẽ bên gọi). */
  /** Vừa trả lời xong: vẽ lại các ô thử thách đang hiện trong hộp h (nếu có). */
  function moiThu(h, ulHtml) { const u = h && h.querySelector('.cl-tt'); if (u) u.outerHTML = ulHtml; }
  function baoThu(el, ten) { if (!el) return; el.innerHTML = `<span>Thử thách đạt</span><b>${escH(ten)}</b>`; el.hidden = false; el.classList.remove('is-moi'); void el.offsetWidth; el.classList.add('is-moi'); }
  const M = { thuHtml, moiThu, baoThu, luotNay, chuLuot, thoiGianDoc, chonCau, ghiSai, chuoi, moCau, choDoc, NHAC_LAI, MIEN_PHI, CAU_MOI_LUOT, luotSan, ghiTran, ghiDungChoi, nhoSai, onTruoc };
  global.EduArenaHoc = M; if (typeof module === 'object' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
