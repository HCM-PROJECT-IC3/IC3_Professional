/* ============================================================
   js/coordinator/student-table.js
   Bảng quản lý học sinh ĐẦY ĐỦ cho Coordinator Dashboard.
   Thay thế 3 danh sách rút gọn (watchlists) bằng 1 bảng chi tiết:
   avatar, MSSV, họ tên, lớp, giáo viên, điểm gần nhất, điểm TB,
   tiến độ học, trạng thái — có tìm kiếm, lọc trạng thái, phân trang.

   NGUYÊN TẮC: không gọi lại Firestore khi tìm kiếm/lọc/phân trang —
   chỉ lọc trong bộ nhớ trên dữ liệu đã có từ `scoped` (kết quả của
   EduCoordinatorData.applyFilters, xem data-loader.js), đúng tinh
   thần "bộ lọc 5 chiều không refetch" đã áp dụng ở data-loader.js.

   Nạp SAU: analytics-service.js, roster.model.js, exam-history.model.js.
   Nạp TRƯỚC: dashboard.js (dashboard.js gọi render() mỗi khi refresh()).
   ============================================================ */
(function (global) {
  'use strict';

  const PAGE_SIZE_DEFAULT = 10;

  let state = {
    rows: [],       // toàn bộ hàng đã join (student + examHistory) theo scope hiện tại
    page: 1,
    pageSize: PAGE_SIZE_DEFAULT,
    search: '',
    status: '',
    scoped: null,   // scoped gốc (chưa lọc search/status/trang) — dùng cho export Excel/PDF
  };

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/);
    return (parts[parts.length - 1] || '?').slice(0, 1).toUpperCase();
  }

  /** Join filteredStudents (roster) với examHistories (quiz_results) theo studentKey. */
  function buildRows(scoped) {
    const { filteredStudents, examHistories, filteredResults } = scoped;
    const historyByKey = new Map(examHistories.map((e) => [e.studentKey, e]));
    const totalExams = new Set(filteredResults.map((r) => r.testName).filter(Boolean)).size;
    const rosterKeys = new Set();

    const rows = filteredStudents.map((s) => {
      const key = global.EduModels.Roster.studentKeyOf({ name: s.name, className: s.className });
      rosterKeys.add(key);
      const history = historyByKey.get(key) || null;
      const attemptsDone = history ? new Set(history.attempts.map((a) => a.testName).filter(Boolean)).size : 0;
      const progress = totalExams > 0 ? Math.min(100, Math.round((attemptsDone / totalExams) * 100)) : 0;
      return { student: s, history, progress, studentKey: key };
    });

    // Học sinh đã làm bài (quiz_results) nhưng CHƯA có trong roster (vd. học sinh
    // test link trước khi được thêm vào danh sách lớp) — trước đây bị loại hẳn khỏi
    // bảng vì bảng chỉ duyệt filteredStudents (roster). Thêm các dòng này vào cuối,
    // đánh dấu orphan=true để UI hiện rõ "chưa có trong danh sách lớp".
    examHistories.forEach((history) => {
      if (rosterKeys.has(history.studentKey)) return;
      const attemptsDone = new Set(history.attempts.map((a) => a.testName).filter(Boolean)).size;
      const progress = totalExams > 0 ? Math.min(100, Math.round((attemptsDone / totalExams) * 100)) : 0;
      const latest = history.attempts[0] || {};
      rows.push({
        student: {
          name: history.studentName,
          className: history.studentClass,
          school: latest.studentSchool || '',
          mssv: '',
          status: 'active',
          orphan: true,
        },
        history,
        progress,
        studentKey: history.studentKey,
      });
    });

    return rows;
  }

  function applyLocalFilters(rows) {
    const q = state.search.trim().toLowerCase();
    return rows.filter(({ student }) => {
      if (state.status && student.status !== state.status) return false;
      if (!q) return true;
      return (student.name || '').toLowerCase().includes(q) || (student.mssv || '').toLowerCase().includes(q);
    });
  }

  function scoreClass(score, passThreshold = 70) {
    if (typeof score !== 'number') return 'none';
    return score >= passThreshold ? 'pass' : 'fail';
  }

  function renderRow(row) {
    const { student, history, progress } = row;
    const latest = history ? history.latestScore : null;
    const avg = history ? history.avgScore : null;
    return `
      <tr>
        <td>
          <div class="avatar-cell">
            ${student.avatarUrl ? `<img src="${esc(student.avatarUrl)}" alt="">` : esc(initials(student.name))}
          </div>
        </td>
        <td>${esc(student.mssv || '—')}</td>
        <td>${esc(student.name || '—')}</td>
        <td>${esc(student.school || '—')}</td>
        <td>${esc(student.className || '—')}</td>
        <td>${esc(student.teacherName || '—')}</td>
        <td class="score-cell ${scoreClass(latest)}">${latest !== null ? latest + '%' : '—'}</td>
        <td class="score-cell ${scoreClass(avg)}">${avg !== null ? avg + '%' : '—'}</td>
        <td>
          <span class="progress-mini-track"><span class="progress-mini-fill" style="width:${progress}%"></span></span>
          <span class="progress-mini-label">${progress}%</span>
        </td>
        <td>${student.orphan
          ? '<span class="badge inactive" title="Đã nộp bài nhưng chưa có trong danh sách lớp — vào Quản lý danh sách để thêm"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> Chưa có trong roster</span>'
          : `<span class="badge ${student.status === 'inactive' ? 'inactive' : 'active'}">${student.status === 'inactive' ? 'Ngừng học' : 'Đang học'}</span>`}</td>
        <td><button type="button" class="row-view-btn" data-view-student="${esc(row.studentKey)}">Xem chi tiết</button></td>
      </tr>`;
  }

  function render(scoped) {
    state.scoped = scoped;
    state.rows = buildRows(scoped);
    state.page = 1; // đổi bộ lọc 5 chiều => reset về trang 1
    renderTable();
    document.getElementById('studentTableCard').hidden = false;
  }

  // ============================================================
  // EXPORT EXCEL/PDF — dùng đúng `state.rows`/`state.scoped`
  // hiện có trong bảng (đã áp bộ lọc 5 chiều của dashboard), KHÔNG áp thêm
  // search/status/trang cục bộ của riêng bảng — export toàn bộ tập đang xem.
  // ============================================================

  /** Đọc 7 KPI đã render sẵn trên trang (Coordinator có kpiTeachers, Teacher thì không). */
  function readKpisFromDom() {
    const map = [
      ['kpiStudents', 'Tổng số học sinh'],
      ['kpiTeachers', 'Tổng số giáo viên'],
      ['kpiExams', 'Số bài thi'],
      ['kpiAvgScore', 'Điểm trung bình'],
      ['kpiPassRate', 'Tỉ lệ đạt'],
      ['kpiNotSubmitted', 'Chưa nộp bài'],
      ['kpiNeedsSupport', 'Cần hỗ trợ (TB < 60%)'],
    ];
    return map
      .filter(([id]) => document.getElementById(id))
      .map(([id, label]) => [label, document.getElementById(id).textContent || '—']);
  }

  function scopeLabel() {
    const who = document.getElementById('whoami');
    const title = document.title.replace(/^[^\wÀ-ỹ]+/u, '').trim();
    return [title, who ? who.textContent : ''].filter(Boolean).join(' · ');
  }

  function exportOpts() {
    return {
      rows: state.rows,
      kpis: readKpisFromDom(),
      scopeLabel: scopeLabel(),
    };
  }

  /** Nạp ExcelJS/jsPDF + 2 engine xuất file — CHỈ tải thật khi người dùng
   * bấm nút (xem js/services/lazy-script-loader.js + EduExportVendorScripts
   * khai báo trong <head>/cuối <body> của *-dashboard.html) thay vì chặn
   * render trang ngay từ đầu cho ~1.86MB thư viện đa số người dùng không
   * bao giờ đụng tới. An toàn gọi lại nhiều lần (đã cache theo src). */
  async function ensureExportEnginesLoaded() {
    if (global.EduExcelExporter && global.EduPdfExporter) return;
    if (!global.EduLazyLoad || !Array.isArray(global.EduExportVendorScripts)) {
      throw new Error('Thiếu cấu hình tải engine xuất file (EduExportVendorScripts).');
    }
    await global.EduLazyLoad.loadScripts(global.EduExportVendorScripts);
  }

  async function handleExportExcel(btn) {
    if (!state.scoped) return;
    const oldLabel = btn.textContent;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang tải engine...';
    try {
      await ensureExportEnginesLoaded();
    } catch (err) {
      global.dispatchEvent(new CustomEvent('edu:toast', { detail: 'Không tải được engine xuất Excel: ' + (window.eduErrorText ? eduErrorText(err) : err.message) }));
      btn.disabled = false;
      btn.textContent = oldLabel;
      return;
    }
    btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang tạo...';
    try {
      await global.EduExcelExporter.exportWorkbook(state.scoped, exportOpts());
      global.dispatchEvent(new CustomEvent('edu:toast', { detail: 'Đã tải file Excel (7 sheet).' }));
    } catch (err) {
      console.error('[EduCoordinatorStudentTable] Lỗi xuất Excel:', err);
      global.dispatchEvent(new CustomEvent('edu:toast', { detail: 'Xuất Excel thất bại: ' + (window.eduErrorText ? eduErrorText(err) : err.message) }));
    } finally {
      btn.disabled = false;
      btn.textContent = oldLabel;
    }
  }

  async function handleExportPdf(btn) {
    if (!state.scoped) return;
    const oldLabel = btn.textContent;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang tải engine...';
    try {
      await ensureExportEnginesLoaded();
    } catch (err) {
      global.dispatchEvent(new CustomEvent('edu:toast', { detail: 'Không tải được engine xuất PDF: ' + (window.eduErrorText ? eduErrorText(err) : err.message) }));
      btn.disabled = false;
      btn.textContent = oldLabel;
      return;
    }
    btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang tạo...';
    try {
      global.EduPdfExporter.exportReport(state.scoped, exportOpts());
      global.dispatchEvent(new CustomEvent('edu:toast', { detail: 'Đã tải file PDF.' }));
    } catch (err) {
      console.error('[EduCoordinatorStudentTable] Lỗi xuất PDF:', err);
      global.dispatchEvent(new CustomEvent('edu:toast', { detail: 'Xuất PDF thất bại: ' + (window.eduErrorText ? eduErrorText(err) : err.message) }));
    } finally {
      btn.disabled = false;
      btn.textContent = oldLabel;
    }
  }

  function renderTable() {
    const filtered = applyLocalFilters(state.rows);
    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    state.page = Math.min(state.page, totalPages);
    const start = (state.page - 1) * state.pageSize;
    const pageRows = filtered.slice(start, start + state.pageSize);

    document.getElementById('studentTableCount').textContent = `(${filtered.length})`;
    const tbody = document.getElementById('studentTableBody');
    tbody.innerHTML = pageRows.length
      ? pageRows.map(renderRow).join('')
      : `<tr><td colspan="11" class="student-empty-cell">Không tìm thấy học sinh phù hợp bộ lọc hiện tại.</td></tr>`;

    tbody.querySelectorAll('[data-view-student]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-view-student');
        const row = state.rows.find((r) => r.studentKey === key);
        if (row && global.EduCoordinatorStudentDetail) global.EduCoordinatorStudentDetail.open(row.student, row.history);
      });
    });

    document.getElementById('studentPageIndicator').textContent = `Trang ${state.page}/${totalPages}`;
    document.getElementById('studentPrevPageBtn').disabled = state.page <= 1;
    document.getElementById('studentNextPageBtn').disabled = state.page >= totalPages;
  }

  function wireControls() {
    document.getElementById('studentSearchInput').addEventListener('input', (e) => {
      state.search = e.target.value;
      state.page = 1;
      renderTable();
    });
    document.getElementById('studentStatusFilter').addEventListener('change', (e) => {
      state.status = e.target.value;
      state.page = 1;
      renderTable();
    });
    document.getElementById('studentPageSize').addEventListener('change', (e) => {
      state.pageSize = parseInt(e.target.value, 10) || PAGE_SIZE_DEFAULT;
      state.page = 1;
      renderTable();
    });
    document.getElementById('studentPrevPageBtn').addEventListener('click', () => {
      state.page = Math.max(1, state.page - 1);
      renderTable();
    });
    document.getElementById('studentNextPageBtn').addEventListener('click', () => {
      state.page += 1;
      renderTable();
    });
    // Excel/PDF export thật (js/export/excel-exporter.js) và
    // #7 (js/export/pdf-exporter.js). Xuất TOÀN BỘ tập đang xem trên dashboard
    // (đã áp bộ lọc 5 chiều), không bị giới hạn bởi search/trang cục bộ của bảng.
    document.getElementById('exportExcelBtn').addEventListener('click', (e) => handleExportExcel(e.currentTarget));
    document.getElementById('exportPdfBtn').addEventListener('click', (e) => handleExportPdf(e.currentTarget));
  }

  // Script được nạp ở cuối <body> (giống toàn bộ file coordinator/* khác)
  // nên các phần tử DOM đã tồn tại — không cần chờ DOMContentLoaded.
  wireControls();

  global.EduCoordinatorStudentTable = { render };
})(window);
