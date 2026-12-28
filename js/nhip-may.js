/* ============================================================
   js/nhip-may.js — đo máy vẽ kịp không, để hiệu ứng tự nhẹ đi trên máy phòng tin yếu (29/12/2026).
   Đếm nhịp requestAnimationFrame trong ~1,5 giây sau khi trang tải xong, đo một lần cho cả trang.
   Dưới 28 khung/giây = máy chậm: EduNhip.cham thành true và gọi các hàm đã đăng ký bằng khiCham(fn).
   Tab bị ẩn giữa lúc đo thì bỏ, đo lại khi em quay lại. Không mạng, không lưu gì.
   ============================================================ */
(function (g) {
  'use strict';
  const NGUONG = 28, DO_MS = 1500, CHO_MS = 2000; /* chờ 2 giây: bỏ qua lúc trang còn đang dựng */
  /** Nhịp trung bình (khung/giây) từ các mốc thời gian (ms). Dưới 2 mốc: null (chưa biết). */
  const nhip = (moc) => (moc.length > 1 && moc[moc.length - 1] > moc[0] ? ((moc.length - 1) * 1000) / (moc[moc.length - 1] - moc[0]) : null);
  const laCham = (moc) => { const n = nhip(moc); return n !== null && n < NGUONG; };
  const nghe = [];
  const api = {
    cham: false,
    /** Gọi fn khi biết máy chậm (gọi ngay nếu đã biết). */
    khiCham(fn) { if (api.cham) fn(); else nghe.push(fn); },
    _nhip: nhip, _laCham: laCham,
  };
  function doMay() {
    if (document.hidden) { document.addEventListener('visibilitychange', () => setTimeout(doMay, CHO_MS), { once: true }); return; }
    const moc = [];
    let an = false; /* tab bị ẩn giữa chừng: quãng nghỉ đó không phải máy chậm */
    document.addEventListener('visibilitychange', () => { an = true; }, { once: true });
    const buoc = (t) => {
      if (an) { doMay(); return; }
      moc.push(t);
      if (t - moc[0] < DO_MS) { requestAnimationFrame(buoc); return; }
      if (laCham(moc)) { api.cham = true; nghe.splice(0).forEach((fn) => fn()); }
    };
    requestAnimationFrame(buoc);
  }
  g.EduNhip = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  const hen = () => setTimeout(doMay, CHO_MS);
  if (document.readyState === 'complete') hen(); else g.addEventListener('load', hen, { once: true });
})(typeof window !== 'undefined' ? window : globalThis);
