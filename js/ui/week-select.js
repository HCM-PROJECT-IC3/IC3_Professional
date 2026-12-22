/* ============================================================
   js/ui/week-select.js — ô chọn tuần dùng chung cho Lịch giảng dạy, TKB, Công tác, Điểm danh.
   Phần giao diện (DOM, sự kiện) tách khỏi js/models/teaching-schedule.model.js để tầng Domain thuần
   (scripts/check-architecture.js, luật R1). Vẫn gắn vào EduModels.TeachingSchedule.fillWeekSelect để nơi gọi cũ không đổi.
   Nạp ngay sau js/models/teaching-schedule.model.js.
   ============================================================ */
(function (global) {
  'use strict';
  const M = global.EduModels && global.EduModels.TeachingSchedule;
  if (!M) return;
  /** Điền ô chọn tuần (đã có tuần). Chọn "Xem tất cả…" thì mở rộng danh sách
   * và giữ nguyên tuần đang xem, không phát sự kiện change ra ngoài. */
  function fillWeekSelect(sel, weeks, value, opts) {
    if (!sel) return;
    const o = opts || {};
    sel._wk = { weeks, all: !!o.all || !!(sel._wk && sel._wk.all), head: o.head || '' };
    sel.innerHTML = sel._wk.head + M.weekOptionsHtml(weeks, [value].concat(o.keep || []), sel._wk.all);
    sel.value = value || '';
    sel._wkPrev = sel.value;
    if (sel._wkBound) return;
    sel._wkBound = true;
    sel.addEventListener('change', (e) => {
      if (sel.value !== M.WEEK_ALL) { sel._wkPrev = sel.value; return; }
      e.stopImmediatePropagation();
      const prev = sel._wkPrev;
      sel._wk.all = true;
      sel.innerHTML = sel._wk.head + M.weekOptionsHtml(sel._wk.weeks, [prev], true);
      sel.value = prev;
      setTimeout(() => { try { sel.showPicker && sel.showPicker(); } catch (_) { /* trình duyệt không hỗ trợ */ } }, 0);
    }, true);
  }
  M.fillWeekSelect = fillWeekSelect;
})(window);
