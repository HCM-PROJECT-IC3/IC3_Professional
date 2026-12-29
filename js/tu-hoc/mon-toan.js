/* js/tu-hoc/mon-toan.js — cấu hình môn Toán cho trang.js (tu-hoc-toan.html). Bài ở toan-bai.js, không tải dữ liệu nào thêm. */
(function () {
  'use strict';
  const { LOP, BAI, motBai } = window.TuHocToanBai;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PS = /\{([^{}/]+)\/([^{}/]+)\}/g;
  window.TuHocMon = {
    ten: 'Toán', trang: 'Tự học Toán', kho: 'tuhoc_toan_v1', khac: ['tu-hoc.html', 'Sang môn Tin'],
    hinh: window.TuHocToanHinh.LOP, soBai: 8, cacLop: Object.keys(LOP),
    nhom: (l) => (l < 4 ? 'be' : l < 6 ? 'nho' : 'lon'),
    chuDe: (l) => LOP[l],
    cacBai: async (l) => BAI[l].map((b, i) => ({ so: i + 1, ten: b.ten })),
    async bai(l, so, hat) { const b = BAI[l][so - 1]; return { B: motBai(l, so, hat), y: b, thu: b.thu }; },
    /** {3/4} → phân số hai tầng. */
    chu: (s) => esc(s).replace(PS, '<span class="th-ps" role="img" aria-label="$1 phần $2"><i>$1</i><i>$2</i></span>'),
    doc: (s) => s.replace(PS, '$1 phần $2').replace(/×/g, ' nhân ').replace(/ : /g, ' chia ').replace(/−/g, ' trừ ').replace(/= \?/g, 'bằng bao nhiêu'),
    thayCo: 'Mỗi lớp có 8 bài trọng tâm, chưa phải toàn bộ sách giáo khoa. Máy ra số mới mỗi lần học, nên cùng một bài học lại được nhiều lần. Có thể chiếu bước Thử lên màn hình để cả lớp cùng làm.',
  };
})();
