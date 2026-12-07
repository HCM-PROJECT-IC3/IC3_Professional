/* js/arena/arena-guard.js — lọc câu hỏi lỗi TRƯỚC khi vào Đấu trường / phòng cả lớp (05/12/2026).
   Chỉ loại câu có lỗi RÕ RÀNG (thiếu nội dung, đáp án trống/trùng, đáp án đúng nằm ngoài danh sách,
   nối cặp lệch số mục). Trường nào không có trong câu thì bỏ qua, không đoán → không loại nhầm câu đúng.
   An toàn khi lỗi: nếu mọi câu đều bị loại thì giữ nguyên bộ gốc (nhiều khả năng do khác cấu trúc dữ liệu).
   Dùng: EduArenaGuard.clean(deck) → { deck, dropped: [{ i, text, reason }] }.
   Test: node tests/arena-guard.test.js */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.EduArenaGuard = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase();
  const isChoice = (q) => !q.kind || q.kind === 'choice';

  /* Trả về lý do (chuỗi tiếng Việt) nếu câu lỗi, null nếu ổn. */
  function check(q) {
    if (!q || typeof q !== 'object') return 'câu hỏi trống';
    if (q.text != null && !norm(q.text)) return 'thiếu nội dung câu hỏi';

    if (isChoice(q) && Array.isArray(q.options)) {
      const opts = q.options.map(norm);
      if (opts.length < 2) return 'ít hơn 2 đáp án';
      if (opts.some((o) => !o)) return 'có đáp án để trống';
      if (new Set(opts).size !== opts.length) return 'hai đáp án trùng nhau';
      if (Number.isInteger(q.correctIdx) && (q.correctIdx < 0 || q.correctIdx >= opts.length)) {
        return 'đáp án đúng nằm ngoài danh sách lựa chọn';
      }
    }

    if (q.kind === 'match' && Array.isArray(q.left) && Array.isArray(q.right)) {
      if (q.left.length < 2) return 'nối cặp cần ít nhất 2 cặp';
      if (q.left.length !== q.right.length) return 'nối cặp lệch số mục hai cột';
      if (q.left.some((x) => !norm(x)) || q.right.some((x) => !norm(x))) return 'nối cặp có ô để trống';
    }
    return null;
  }

  function clean(deck) {
    const list = Array.isArray(deck) ? deck : [];
    const kept = [];
    const dropped = [];
    list.forEach((q, i) => {
      let why = null;
      try { why = check(q); } catch (e) { why = null; }
      if (why) dropped.push({ i, text: norm(q && q.text).slice(0, 60), reason: why });
      else kept.push(q);
    });
    if (!kept.length && list.length) return { deck: list, dropped: [] };
    return { deck: kept, dropped };
  }

  return { check, clean };
});
