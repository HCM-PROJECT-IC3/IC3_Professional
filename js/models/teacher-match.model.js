/* ============================================================
   js/models/teacher-match.model.js
   Nhận tên giáo viên khi nạp Excel "FORM QUẢN LÝ LỚP" (js/roster-manager.js).

   Thầy cô điền tên theo 2 kiểu:
     1) ngay trong ô nhãn: "TÊN GV Nguyễn Văn A" hoặc "TÊN GV (Nguyễn Văn A)"
     2) để nguyên nhãn "TÊN GV (Tên lót + Tên)", điền "Văn A" ở các ô bên phải, mỗi tiết một ô
   Kiểu 2 không có họ, nên khớp với tài khoản theo phần cuối họ tên. Khớp được nhiều người
   thì KHÔNG đoán: gán nhầm là giáo viên khác thấy học sinh của lớp này.
   Hàm thuần: không đọc Firestore, không đụng giao diện.
   ============================================================ */
(function (global) {
  'use strict';

  function plain(str) {
    return String(str == null ? '' : str)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase().trim().replace(/\s+/g, ' ');
  }

  /** Bỏ ngoặc bao quanh và chữ xưng hô "Cô"/"Thầy" (so có dấu: họ "Cổ", "Cồ" phải giữ). */
  function cleanName(raw) {
    return String(raw == null ? '' : raw).normalize('NFC').trim()
      .replace(/^[:\-–\s]+/, '')
      .replace(/^\(([^()]+)\)$/, '$1')
      .replace(/^(cô|thầy)\s+/i, '')
      .trim().replace(/\s+/g, ' ');
  }

  /** Chữ mẫu chưa điền, ô trống, ô số hoặc dấu điểm danh ("x") thì không phải tên. */
  function isName(name) {
    return name.length > 1 && !/\d/.test(name) && plain(name).indexOf('ten lot') !== 0;
  }

  /** @param {Array<Array>} rows cả sheet dạng mảng 2 chiều. @returns {string} tên GV, '' nếu chưa điền. */
  function nameFromSheet(rows) {
    for (const row of rows || []) {
      for (let c = 0; c < row.length; c++) {
        const raw = String(row[c] || '');
        if (plain(raw).replace(/[^a-z0-9]/g, '').indexOf('tengv') !== 0) continue;
        const inLabel = cleanName(raw.slice(raw.search(/gv/i) + 2));
        if (isName(inLabel)) return inLabel;
        // Tên xuất hiện nhiều tiết nhất là người phụ trách; vài tiết dạy thay không làm đổi. Bằng nhau: lấy tên gặp trước.
        const count = new Map();
        row.slice(c + 1).forEach((cell) => {
          const name = cleanName(cell);
          if (!isName(name)) return;
          const hit = count.get(plain(name)) || { name, n: 0 };
          hit.n++;
          count.set(plain(name), hit);
        });
        let best = null;
        count.forEach((hit) => { if (!best || hit.n > best.n) best = hit; });
        if (best) return best.name;
      }
    }
    return '';
  }

  /**
   * Tên trong file → tài khoản giáo viên. Trùng cả họ tên trước, rồi mới tới tên rút gọn (từ 2 chữ, khớp phần cuối).
   * Có dấu khớp đúng thì ưu tiên ("Tuyết Nhi" không lẫn "Tuyết Nhị").
   * @returns {{teacher: object|null, candidates: object[]}} candidates > 1: nhiều người khớp, phải chọn tay.
   */
  function findTeacher(name, teachers) {
    const want = cleanName(name);
    const none = { teacher: null, candidates: [] };
    if (!isName(want)) return none;
    const accented = (s) => cleanName(s).toLowerCase();
    const same = (norm) => (t) => norm(t.name) === norm(want);
    const tail = (norm) => (t) => norm(t.name).endsWith(' ' + norm(want));
    const steps = [same(accented), same(plain)];
    if (want.split(' ').length > 1) steps.push(tail(accented), tail(plain));
    for (const step of steps) {
      const hits = (teachers || []).filter((t) => t && t.name && step(t));
      if (hits.length) return { teacher: hits.length === 1 ? hits[0] : null, candidates: hits };
    }
    return none;
  }

  global.EduModels = global.EduModels || {};
  global.EduModels.TeacherMatch = { nameFromSheet, findTeacher };
})(window);
