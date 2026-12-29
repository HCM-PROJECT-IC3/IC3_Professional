/* ============================================================
   js/tu-hoc/soan-bai.js — từ bộ câu hỏi của một bài (data/ic3/minitests) soạn ra: câu Đoán, câu Tìm lỗi, câu Luyện.
   Hàm thuần, không gọi mạng. Test: js/tu-hoc/__tests__/tu-hoc.test.js
   Cùng một `hat` thì ra cùng một bài; học lại lần sau đổi hạt để gặp câu khác.
   Đáp án trong data/ic3 phần lớn đứng đầu danh sách, nên chỗ nào hiện lựa chọn cũng phải xáo.
   ============================================================ */
(function (global) {
  'use strict';

  /** Bộ sinh số lặp lại được (mulberry32). */
  function maySo(hat) {
    let a = 2166136261;
    for (const c of String(hat)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function xao(ds, so) {
    const a = ds.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(so() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /** Bỏ câu rào đầu "Theo bài học," cho lời giải thích ngắn lại. */
  function gonLoi(s) {
    const t = String(s || '').replace(/^\s*theo (nội dung )?bài học,?\s*/i, '').trim();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  const doDai = (q) => q.question.length + q.options.join('').length;
  const cau = (q, so) => ({ hoi: q.question, nhieu: q.type === 'multi', chon: xao(q.options, so), dung: q.correct.slice(), vi: gonLoi(q.explanation) });

  /** → { doan, suaLoi: { …, sai }, luyen: [5 câu] }. Câu ngắn dành cho Đoán và Tìm lỗi; ba phần không trùng câu. */
  function soan(cauHoi, hat) {
    const so = maySo(hat);
    const mot = cauHoi.filter((q) => q.type === 'single').sort((a, b) => doDai(a) - doDai(b));
    const nhieu = cauHoi.filter((q) => q.type === 'multi');
    const ngan = xao(mot.slice(0, 6), so), [d, s] = ngan;
    const conLai = xao(mot.filter((q) => q !== d && q !== s), so);
    const luyen = conLai.slice(0, nhieu.length ? 4 : 5);
    if (nhieu.length) luyen.push(xao(nhieu, so)[0]);
    const suaLoi = cau(s, so);
    suaLoi.sai = suaLoi.chon.find((o) => !suaLoi.dung.includes(o));
    suaLoi.chon = suaLoi.chon.filter((o) => o !== suaLoi.sai);
    return { doan: cau(d, so), suaLoi, luyen: luyen.map((q) => cau(q, so)) };
  }

  /** Em chọn đúng khi chọn đủ và không thừa. */
  const dungHet = (c, chon) => chon.length === c.dung.length && chon.every((x) => c.dung.includes(x));

  /** Tên bài trong minitests-manifest.json → [{ so, ten, tep }] xếp theo số bài. */
  function cacBai(manifest) {
    return Object.keys(manifest || {}).map((k) => { const m = k.match(/^Bài (\d+)\.\s*(.+)$/); return m && { so: +m[1], ten: m[2], tep: manifest[k] }; })
      .filter(Boolean).sort((a, b) => a.so - b.so);
  }

  const API = { maySo, xao, gonLoi, soan, dungHet, cacBai };
  global.TuHocSoan = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
