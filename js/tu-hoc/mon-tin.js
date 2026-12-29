/* js/tu-hoc/mon-tin.js — cấu hình môn Tin học cho trang.js (tu-hoc.html).
   Dữ liệu: file tĩnh data/ic3 (tên bài và 3 ý chính tải một lần cho mỗi lớp, câu hỏi chỉ tải bài đang mở). */
(function () {
  'use strict';
  const { THU, LOP } = window.TuHocNoiDung, S = window.TuHocSoan, DL = 'data/ic3/', nho = {};
  const tai = (u) => (nho[u] = nho[u] || fetch(DL + u).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }).catch((e) => { delete nho[u]; throw e; }));
  const cacBai = async (l) => S.cacBai((await tai('minitests-manifest.json'))[LOP[l].ma]);
  window.TuHocMon = {
    ten: 'Tin học', trang: 'Tự học Tin', kho: 'tuhoc_v1', khac: ['tu-hoc-toan.html', 'Sang môn Toán'],
    hinh: window.TuHocHinh, soBai: 35, cacLop: Object.keys(LOP),
    nhom: (l) => (l < 6 ? 'nho' : 'lon'),
    chuDe: (l) => LOP[l].chuDe,
    cacBai,
    async bai(l, so, hat) {
      const [ds, y] = await Promise.all([cacBai(l), tai(`huong-dan/${LOP[l].ma}.json`)]);
      return { B: S.soan(await tai(ds.find((b) => b.so === so).tep), hat), y: y[so], thu: THU[LOP[l].thu[so - 1]] };
    },
    chu: (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    doc: (s) => s,
    thayCo: 'Bài xếp theo số bài của chương trình IC3 đang dạy: lớp 3, 4, 5 học IC3 Spark, lớp 6, 7, 8 học IC3 Level 1, 2, 3. Có thể chiếu bước Thử lên màn hình để cả lớp cùng làm.',
  };
})();
