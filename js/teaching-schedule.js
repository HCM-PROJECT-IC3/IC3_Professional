/* ============================================================
   js/teaching-schedule.js
   Logic cho trang teaching-schedule.html — quản lý lịch giảng
   dạy/làm việc hàng tuần của đội ngũ giáo viên (thay file Excel
   "LỊCH GIẢNG DẠY TEAM GVTH...xlsx").

   - admin: toàn quyền quản lý (thêm/sửa/xoá GV, nhập Excel, tạo tuần mới,
     sửa lịch MỌI giáo viên) — bảng tổng hợp nhiều GV + modal lưới lịch
     (renderWeeklyTab/openSchedModal).
   - teacher (đã được Admin liên kết "Mã NV" ở admin-users.html): dùng CHUNG
     bảng "Tổng quan"/"Thẻ" + modal Sửa lịch với admin, chỉ sửa được đúng hàng
     của mình (canEditTeacherRow). Khối riêng "Lịch của tôi" cũ đã gỡ (29/10/2026).
   - teaching_coordinator (Điều phối giáo viên — KHÁC HẲN "coordinator"
     tức Điều phối đào tạo, role đó quản lý roster/điểm số học sinh ở
     roster-manager.html và KHÔNG được vào trang này nữa): dùng CHUNG bảng
     tổng hợp nhiều GV với admin (Tổng quan/Thẻ, danh sách Giáo
     viên) NHƯNG chỉ XEM — applyCoordinatorReadOnlyUI() gắn class
     "role-teaching-coordinator" lên <body>, css/teaching-schedule.css dùng class
     này ẩn MỌI nút thêm/sửa/xoá (Tuần mới/Nhập Excel/Sửa lịch/Thêm-Sửa-
     Xoá giáo viên); các nút chỉ ĐỌC (Xuất PDF, Xuất Phiếu công tác) vẫn
     giữ nguyên. Còn thấy thêm tab "Báo cáo" (biểu đồ + pivot table
     nhiều tuần, xem js/teaching-schedule-report.js) và "Hỗ trợ xăng xe"
     (xem js/teaching-schedule-travel.js) mà admin/teacher không cần tới —
     quyền ghi lịch thật sự luôn do firestore.rules chốt (chỉ isAdmin()),
     đây chỉ là lớp UX (riêng dữ liệu khoảng cách xăng xe thì
     teaching_coordinator ĐƯỢC ghi, xem collection teaching_travel_distances).

   Kiến trúc theo đúng mẫu roster-manager.js: models/repositories đã
   tách riêng (js/models/teaching-schedule.model.js,
   js/repositories/teaching-schedule-repository.js), file này chỉ lo
   UI + điều phối gọi repository.
   ============================================================ */
(function () {
  'use strict';

  // ---- Nút chuyển sáng/tối (đồng hồ mặt trời neumorphism, xem
  // .theme-toggle trong css/teaching-schedule.css) — trang này trước đây
  // chưa có, thêm mới đồng bộ với ic3-dashboard.html/index.html. ----
  (function initThemeToggle() {
    const saved = localStorage.getItem('ic3_theme');
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    const btn = document.getElementById('themeToggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('ic3_theme', next);
    });
  })();

  const M = window.EduModels.TeachingSchedule;

  // ---- State cục bộ ----
  const state = {
    role: '',              // 'admin' | 'teaching_coordinator' | 'teacher' (KHÔNG bao gồm 'coordinator' — role đó không được vào trang này)
    myTeacherCode: '',      // teacherCode liên kết (chỉ có ý nghĩa khi role==='teacher')
    teachers: [],          // toàn bộ giáo viên (mọi trạng thái) — teacher chỉ thấy đúng 1 GV (chính mình)
    weeks: [],             // toàn bộ tuần đã có dữ liệu
    currentWeekKey: '',    // weekKey đang chọn ở tab "Lịch tuần"
    schedulesByTeacher: {},// teacherCode -> schedule doc (CỦA TUẦN ĐANG CHỌN)
    timetablesByTeacher: {}, // teacherCode -> doc "teaching_timetable" (TKB lớp, CỦA TUẦN ĐANG CHỌN) —
                              // nạp cùng lúc với schedulesByTeacher để "áp dụng TKB lớp vào Lịch tuần":
                              // mỗi chip Sáng/Chiều ở Tổng quan/Thẻ giờ kèm luôn MÃ LỚP đã điền ở tab
                              // "TKB lớp" (xem classCodesFor()), không cần mở riêng tab kia mới biết.
    periodTimesByTeacher: {}, // teacherCode -> doc "teaching_timetable_periods" (giờ tiết CỦA GIÁO VIÊN
                                // đó, áp dụng mọi tuần) — dựng đúng số hàng/giờ giấc cho "Tổng quan"
                                // dạng lưới theo tiết (renderDashboardView()).
    search: '',
    viewMode: 'dashboard', // 'dashboard' (tổng quan, mặc định) | 'cards' (thẻ từng GV) — chỉ áp dụng admin/coordinator
  };
  // Chỉ ĐỌC từ module khác (js/teaching-schedule-leave.js: buổi dạy trùng ngày nghỉ) — 0 lượt Firebase thêm.
  window.EduTeachingScheduleState = state;
  /** true khi tài khoản đăng nhập là giáo viên — giờ dùng CHUNG bảng tổng
   * hợp "Tổng quan"/"Thẻ" nhiều GV với admin (đã được cấp quyền ĐỌC cả đội
   * qua firestore.rules, KHÔNG còn giới hạn chỉ đọc đúng 1 GV như trước) —
   * chỉ khác ở chỗ nút "Sửa lịch" bị khoá với hàng KHÔNG PHẢI của chính
   * mình (xem canEditTeacherRow()) + ẩn vài nút hành động cấp-đội chỉ
   * Admin mới cần (xem applyRoleUI()). Quyền GHI thật sự vẫn luôn do
   * firestore.rules chốt (chỉ đúng teacherCode == chính mình). */
  function isTeacherRole() { return state.role === 'teacher'; }
  /** true nếu tài khoản hiện tại được phép bấm "Sửa lịch" của hàng GV
   * này — Admin/Điều phối giáo viên (đọc-hết, xem isCoordinatorRole())
   * không có quyền sửa gì ở đây nên trả false luôn (nút vốn đã ẩn hết với
   * role đó); Admin có toàn quyền; giáo viên chỉ đúng hàng của chính mình. */
  function canEditTeacherRow(teacherCode) {
    if (isCoordinatorRole()) return false;
    if (isTeacherRole()) return teacherCode === state.myTeacherCode;
    return true;
  }
  /** true khi tài khoản đăng nhập là "Điều phối giáo viên"
   * (teaching_coordinator — KHÁC "coordinator" tức "Điều phối đào tạo",
   * role đó không được vào trang này nữa) — dùng CHUNG bảng tổng hợp
   * nhiều GV với admin (khác hẳn teacher, vốn có khối riêng "Lịch của
   * tôi") nhưng CHỈ XEM, không có nút thêm/sửa/xoá gì — xem
   * applyCoordinatorReadOnlyUI(). Quyền ghi thật sự luôn do
   * firestore.rules chốt (chỉ isAdmin()), đây chỉ là lớp UX. */
  function isCoordinatorRole() { return state.role === 'teaching_coordinator'; }

  let teacherModalEditingCode = null; // null = đang thêm mới
  let schedModalTeacherCode = null;   // mã GV đang mở lưới sửa
  let schedModalDraftDays = null;     // bản nháp days{} đang sửa trong modal (chưa lưu)
  let schedModalSavedJson = '';      // bản đã lưu (JSON) lúc mở modal — so để biết còn thay đổi chưa lưu
  let pendingImport = null;           // { weeks, skippedSheets, selected:Set<weekKey>, existingByWeek:Map, plan } — xem parseWorkbookArrayBufferAndOpenImport()

  // ============================================================
  // TIỆN ÍCH DÙNG CHUNG
  // ============================================================
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2800);
  }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function friendlyError(err) {
    if (err && err.code === 'permission-denied' && err.source !== 'apps-script') {
      return 'Chưa có quyền ghi dữ liệu — kiểm tra Firestore Rules đã publish đủ 3 collection teaching_* chưa.';
    }
    return err && err.message ? err.message : String(err);
  }

  // ============================================================
  // KHỞI ĐỘNG TRANG
  // ============================================================
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await EduAuth.logoutUser();
    window.location.href = 'login.html';
  });

  window.addEventListener('edu:ready', ({ detail }) => {
    const { user, profile } = detail;
    document.getElementById('whoami').textContent = `${profile.name || user.email} · ${EduAuth.ROLE_LABEL[profile.role] || profile.role || ''}`;
    state.role = profile.role;
    state.myTeacherCode = profile.teacherCode || '';
    applyRoleUI();
    applyCoordinatorReadOnlyUI();
    tidyMenus();
    initWhoamiAvatar(user.uid, profile.name || user.email);
    initScheduleAvatars();
    loadEverything().then(startExcelSync);
  });

  /** Ảnh đại diện của CHÍNH tài khoản đang đăng nhập ở khung "whoami" trên
   * topbar — cùng cách làm với js/dashboard-page.js/js/teacher/dashboard.js
   * (đọc 1 lần đúng document gvlab_profiles/{uid}, KHÔNG phải listener sống). */
  function initWhoamiAvatar(uid, name) {
    const box = document.getElementById('whoamiAvatar');
    if (!box) return;
    box.textContent = String(name || '').trim().charAt(0).toUpperCase();
    if (window.EduProfileCache) {
      // getAll() (không phải get(uid)): trang này đằng nào cũng đọc mọi hồ sơ cho ảnh các ô giáo
      // viên (initScheduleAvatars) — get(uid) khi máy chưa có cache tốn thêm 1 lượt đọc lẻ ngay
      // trước lần đọc toàn bộ. 2 lần gọi getAll() cùng lúc gộp làm 1.
      window.EduProfileCache.getAll()
        .then((all) => all[uid] || null)
        .then((p) => {
          const avatar = p ? p.avatar : null;
          if (avatar) box.innerHTML = `<img src="${esc(avatar)}" alt="">`;
        })
        .catch((err) => console.warn('[Lịch giảng dạy] Không tải được ảnh đại diện Trang Social Media:', err.message));
    }
  }

  // ============================================================
  // ẢNH ĐẠI DIỆN THẬT (Trang Social Media) TRÊN CÁC Ô "GIÁO VIÊN" — mã NV (teacherCode)
  // không liên quan trực tiếp tới uid, nên phải bắc cầu: users/{uid} nào
  // có field "teacherCode" → gvlab_profiles/{uid} có field "avatar". Đọc
  // bảng users 1 LẦN (nhỏ, ~18 GV) để dựng map teacherCode -> uid, sau đó
  // đọc gvlab_profiles 1 LẦN (giống avatarCache của js/portfolio.js) — ảnh
  // vừa đổi ở Trang Social Media hiện sau khi tải lại trang. Mọi ô avatar render động đều gắn sẵn
  // data-teacher-code="<mã NV>" để patchScheduleAvatars() tìm và vá lại
  // sau mỗi lần render.
  let teacherCodeToUid = {};
  let scheduleAvatarByUid = {};
  function initScheduleAvatars() {
    if (!window.EduFirebase || !window.EduFirebase.db) return;
    const db = window.EduFirebase.db;
    // Map mã NV → uid chỉ đổi khi admin gán teacherCode cho tài khoản, và chỉ để hiện ảnh đại diện — mỗi lần dựng =
    // đọc cả danh sách giáo viên đã duyệt (~100 lượt). Trước 08/11/2026 giữ 12 giờ → mỗi máy giáo viên ~100 lượt/ngày
    // (đo multi.py). Nay giữ 7 ngày trong bản đệm repository (IndexedDB): Admin gán mã trên máy này → bỏ ngay; máy khác
    // thấy ảnh của giáo viên vừa liên kết sau tối đa 7 ngày (trước đó hiện chữ viết tắt).
    window.EduRepositories.user.teacherCodeToUid({ cacheMs: 7 * 24 * 60 * 60 * 1000 })
      .then((map) => {
        Object.assign(teacherCodeToUid, map);
        patchScheduleAvatars();
      })
      .catch((err) => console.warn('[Lịch giảng dạy] Không dựng được map giáo viên → tài khoản:', err.message));
    // Đọc qua EduProfileCache (IndexedDB + đồng bộ delta theo updatedAt) thay vì
    // đọc lại TOÀN BỘ gvlab_profiles (avatar base64 tới ~300KB/hồ sơ) mỗi lần mở trang.
    // Ảnh mới hiện sau khi tải lại trang là đủ.
    const profilesPromise = window.EduProfileCache
      ? window.EduProfileCache.getAll()
      : db.collection('gvlab_profiles').limit(500).get().then((snap) => {
        const all = {};
        snap.forEach((doc) => { all[doc.id] = doc.data(); });
        return all;
      });
    profilesPromise.then((all) => {
      Object.keys(all).forEach((uid) => { scheduleAvatarByUid[uid] = all[uid].avatar || null; });
      patchScheduleAvatars();
    }).catch((err) => console.warn('[Lịch giảng dạy] Không tải được ảnh đại diện Trang Social Media:', err.message));
  }
  /** Vá lại MỌI ô avatar đang hiện trên trang (thẻ + ma trận Tổng quan)
   * bằng ảnh thật nếu có — gọi lại sau mỗi lần render lại danh sách/tuần,
   * vì innerHTML render mới sẽ xoá mất ảnh đã vá trước đó. */
  function patchScheduleAvatars() {
    document.querySelectorAll('[data-teacher-code]').forEach((el) => {
      const uid = teacherCodeToUid[el.dataset.teacherCode];
      const avatar = uid ? scheduleAvatarByUid[uid] : null;
      el.innerHTML = avatar ? `<img src="${esc(avatar)}" alt="">` : esc(initialsOf(el.dataset.teacherName || ''));
    });
  }

  /** Ẩn các chức năng quản lý cấp-đội chỉ dành cho Admin (Tuần mới/Đồng bộ
   * SharePoint/Xuất PDF tất cả/Xuất PDF tất cả Phiếu công tác/tab "Giáo
   * viên" — CRUD hồ sơ + thông tin liên hệ của đồng nghiệp) khi tài khoản
   * đăng nhập là giáo viên. Giáo viên giờ dùng CHUNG bảng "Tổng quan"/"Thẻ"
   * nhiều GV với admin (đã được cấp quyền ĐỌC cả đội) để xem lịch của đồng
   * nghiệp, chỉ KHÔNG sửa được ngoài đúng hàng của chính mình (xem
   * canEditTeacherRow(), áp dụng ngay trong renderWeeklyTab()/renderDashboardView()).
   * Quyền ghi thật sự vẫn luôn do firestore.rules chốt (chỉ teacherCode ==
   * chính mình), đây chỉ là lớp UX. */
  /** Menu Nhập lịch / Xuất PDF theo vai trò: không còn mục nào → ẩn; còn 1 mục → thành nút thường (khỏi bấm 2 lần). */
  function tidyMenus() {
    document.querySelectorAll('.act-menu').forEach((d) => {
      const items = [...d.querySelectorAll('.act-list > button')].filter((b) => !b.classList.contains('force-hide') && !b.hidden);
      if (!items.length) { d.classList.add('force-hide'); return; }
      if (items.length === 1) {
        const b = items[0], sum = d.querySelector('summary');
        b.className = sum.className.replace(/\bbtn-ghost\b/, 'btn-secondary');
        d.replaceWith(b);
        return;
      }
      // Bấm 1 mục hoặc bấm ra ngoài → đóng menu
      d.querySelector('.act-list').addEventListener('click', (e) => { if (e.target.closest('button')) d.open = false; });
      document.addEventListener('click', (e) => { if (d.open && !d.contains(e.target)) d.open = false; });
    });
  }
  window.addEventListener('edu:lich-du-phong', () => toast('Google Sheet đang chậm. Lịch đang xem lấy từ bản dự phòng, lát nữa hãy sửa.'));
  /** Admin: chép lịch từ Firebase sang Google Sheet (teaching-sheet-store.js) rồi đối chiếu từng bản ghi. */
  function setupCopyToSheet() {
    const btn = document.getElementById('copySheetBtn');
    if (!btn || state.role !== 'admin' || !window.EduTeachingStore) return;
    btn.hidden = false;
    btn.addEventListener('click', async () => {
      if (!window.confirm('Chép toàn bộ lịch giảng dạy, TKB lớp và giờ tiết từ Firebase sang Google Sheet?\n\n'
        + 'Dữ liệu ở Firebase giữ nguyên. Mỗi bản ghi tốn 1 lượt đọc Firebase, nên chỉ bấm khi cần. Giữ trang mở tới khi báo xong.')) return;
      const label = btn.innerHTML;
      btn.disabled = true;
      try {
        const r = await window.EduTeachingStore.copyFromFirestore((t) => { btn.textContent = t; toast(t); });
        console.info('[Lịch giảng dạy] Chép sang Google Sheet:', r);
        window.alert(r.diff.length
          ? `Đã chép ${r.written} bản ghi, nhưng ${r.diff.length}/${r.total} bản ghi CHƯA khớp:\n${r.diff.slice(0, 8).join('\n')}\n\nBấm chép lại. Vẫn còn thì chụp màn hình này gửi người phụ trách.`
          : `Đã chép xong và khớp ${r.same}/${r.total} bản ghi${r.newer ? ` (${r.newer} bản ghi đã được sửa trên Google Sheet, giữ bản mới)` : ''}.`);
      } catch (err) {
        window.alert(err.code === 'not-found' ? 'Apps Script đang chạy bản cũ. Dán apps/Code.gs mới và Deploy trước, rồi bấm lại.' : 'Chưa chép xong: ' + friendlyError(err) + '\n\nBấm lại để chép tiếp, phần đã chép không bị lặp.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = label;
      }
    });
  }
  /** Admin: web tự kiểm tra Excel trên SharePoint (js/teaching-schedule-excel-sync.js). */
  function startExcelSync() {
    if (state.role !== 'admin' || !window.EduExcelSync) return;
    window.EduExcelSync.start({ state, toast, errorText: friendlyError, cellsOf: sessionToTimetableCells, commit: commitImportWrites, applyLocal: applyImportToLocalState,
      readWeeks: (buf) => ({ weeks: uniqueWeeksOf(readWorkbookWeeks(buf).weeks) }) });
  }
  function applyRoleUI() {
    const hide = (id) => { const el = document.getElementById(id); if (el) el.classList.add('force-hide'); };
    setupCopyToSheet();
    if (!isTeacherRole()) return;
    // Giáo viên tự nhập ĐÚNG lịch của mình từ file Excel tổ (xem isSelfImport()).
    const importBtn = document.getElementById('importExcelBtn');
    if (importBtn) {
      importBtn.innerHTML = '<i class="fa-solid fa-file-import" aria-hidden="true"></i> Nhập lịch của tôi từ Excel';
      importBtn.title = 'Chọn file Excel lịch giảng dạy (file của tổ cũng được) — chỉ lấy đúng khối có mã NV của bạn, giáo viên khác trong file được bỏ qua';
    }
    hide('newWeekBtn');
    hide('syncSharePointBtn');
    hide('exportAllPdfBtn');
    hide('exportAllCongTacBtn');
    // Tab "Giáo viên" có tới 3 BẢN SAO nút (mỗi tab-panel 1 bản, đồng bộ
    // theo data-tab — xem HTML) — phải ẩn CẢ 3, chỉ ẩn #teachersTabBtn
    // (bản ở panel-weekly) thì giáo viên vẫn lách được qua bản sao ở
    // panel-timetable/panel-teachers.
    document.querySelectorAll('[data-tab="teachers"]').forEach((el) => el.classList.add('force-hide'));
  }

  /** Điều phối đào tạo: dùng chung bảng tổng hợp nhiều GV với admin (KHÔNG
   * chuyển sang "Lịch của tôi" như teacher — họ không phải giáo viên, cũng
   * không quản lý MỘT giáo viên cụ thể nào) nhưng chỉ được XEM. Gắn 1 class
   * lên <body> để css/teaching-schedule.css ẩn MỌI nút thêm/sửa/xoá (Tuần
   * mới/Nhập Excel/Sửa lịch/Thêm-Sửa-Xoá giáo viên) — kể cả những nút
   * render ĐỘNG mỗi lần vẽ lại bảng (data-edit-sched.../data-edit-teacher),
   * không cần sửa từng hàm render để gọi hide() thủ công lặp lại. Các nút
   * CHỈ ĐỌC (Xuất PDF/Xuất Phiếu công tác) không nằm trong danh sách ẩn.
   * Quyền ghi thật sự luôn do firestore.rules chốt (chỉ isAdmin()). */
  function applyCoordinatorReadOnlyUI() {
    if (!isCoordinatorRole()) return;
    document.body.classList.add('role-teaching-coordinator');
  }

  /** Chữ thường, bỏ dấu (Đặng → dang) — tìm "nhung", "dang thi" vẫn ra "ĐẶNG THỊ KIM NHUNG". */
  function foldText(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ');
  }
  /** Trước: t.name.toLowerCase() — 1 giáo viên thiếu tên/mã (doc nhập dở) là cả ô tìm + Xuất PDF tất cả báo lỗi. */
  function matchesSearch(t, q) {
    if (!q) return true;
    const hay = foldText(`${t.name || ''} ${t.code || t.id || ''}`);
    return q.split(' ').every((w) => hay.includes(w));
  }

  async function loadEverything() {
    try {
      // Giáo viên giờ ĐỌC ĐƯỢC cả đội (firestore.rules đã nới quyền đọc
      // teaching_teachers/teaching_schedule/teaching_timetable cho mọi
      // isApprovedTeacher(), không riêng gì đúng document của chính mình
      // nữa) — dùng CHUNG 1 đường tải dữ liệu với admin/điều phối giáo
      // viên, không cần nhánh riêng đọc "chỉ đúng 1 GV" như trước.
      // Qua js/services/schedule-read-cache.js: mở lại trang trong 10 phút = 0 lượt đọc.
      const RC = window.EduScheduleReadCache;
      const cached = (key, loader) => (RC ? RC.read(key, loader) : loader());
      const [teachers, weeks] = await Promise.all([
        RC ? RC.teachers() : window.EduRepositories.teachingTeacher.list({ orderBy: 'name' }), // chỉ đọc phần thay đổi
        cached('weeks', () => window.EduRepositories.teachingWeek.listAll()),
      ]);
      state.teachers = teachers;
      state.weeks = sortWeeks(M.foldWrongYearWeeks(weeks)); // bản đệm cũ còn 2 dòng cho tuần vắt năm; theo Thứ 2 thật (tuần lưu sai năm không nhảy xuống cuối)
      renderTeacherTab();
      // renderWeekSelect() tự tải tuần khi vừa chọn tuần mặc định — trước đây dòng dưới
      // tải LẠI đúng tuần đó (lịch + TKB + giờ tiết bị đọc 2 lần mỗi lần mở trang).
      const weekLoadStarted = renderWeekSelect();
      if (!weekLoadStarted && state.currentWeekKey) await loadWeekSchedules(state.currentWeekKey);
      else renderWeeklyTab(); // hiện bảng/khối rỗng "chưa chọn tuần"
    } catch (err) {
      toast(friendlyError(err));
    }
  }

  // Chọn tuần A rồi B thật nhanh: A về SAU B thì trước đây bảng hiện lịch tuần A dưới nhãn tuần B — mở sửa
  // rồi Lưu là ghi lịch tuần A vào tuần B. Nay mỗi lần chọn có số thứ tự, lần cũ về muộn bị bỏ.
  let weekLoadSeq = 0;
  async function loadWeekSchedules(weekKey) {
    state.currentWeekKey = weekKey;
    const seq = ++weekLoadSeq;
    try {
      // Bảng đang hiện tuần cũ → xoá ngay để không ai bấm sửa nhầm trong lúc chờ
      state.schedulesByTeacher = {};
      state.timetablesByTeacher = {};
      // teaching_timetable/teaching_timetable_periods (tab "TKB lớp") là
      // tính năng thêm sau — repo có thể chưa kịp nạp trong 1 số ngữ cảnh
      // test, nên luôn kiểm tra tồn tại trước khi gọi, tránh vỡ cả trang
      // "Lịch tuần" chỉ vì thiếu 1 phần bổ trợ.
      const TT = window.EduRepositories.teachingTimetable;
      const PT = window.EduRepositories.teachingPeriodTimes;
      // Giáo viên giờ tải lịch của CẢ ĐỘI giống admin/điều phối giáo viên
      // (firestore.rules đã nới quyền đọc) — dùng chung 1 đường tải, không
      // còn nhánh riêng "chỉ đúng 1 GV" như trước.
      const RC = window.EduScheduleReadCache;
      const cached = (key, loader) => (RC ? RC.read(key, loader) : loader());
      const [rows, ttRows, ptRows] = await Promise.all([
        cached('schedule:' + weekKey, () => window.EduRepositories.teachingSchedule.listByWeek(weekKey)),
        TT ? cached('timetable:' + weekKey, () => TT.listByWeek(weekKey)) : Promise.resolve([]),
        // Giờ tiết KHÔNG lặp lại theo tuần (áp dụng mọi tuần, xem
        // js/models/teaching-timetable.model.js) — tải trọn collection 1
        // lần (18 giáo viên, rất nhỏ) để dựng đúng số hàng/giờ giấc cho
        // ma trận "Tổng quan" bên dưới.
        PT ? cached('periodTimes', () => PT.list()) : Promise.resolve([]),
      ]);
      if (seq !== weekLoadSeq) return;
      const sched = {}, tt = {}, pt = {};
      rows.forEach((r) => { sched[r.teacherCode] = r; });
      ttRows.forEach((r) => { tt[r.teacherCode] = r; });
      ptRows.forEach((r) => { pt[r.id] = r; });
      state.schedulesByTeacher = sched;
      state.timetablesByTeacher = tt;
      state.periodTimesByTeacher = pt;
      renderWeeklyTab();
    } catch (err) {
      if (seq === weekLoadSeq) toast(friendlyError(err));
    }
  }

  /** Mã lớp đã điền ở tab "TKB lớp" cho ĐÚNG giáo viên/Thứ/buổi này (tuần
   * đang chọn) — "áp dụng thời khoá biểu vào lịch tuần": ghép dữ liệu 2 tab
   * lại để xem "Lịch tuần" là biết luôn đang dạy lớp nào, không cần mở
   * riêng tab TKB. Trả về mảng mã lớp không rỗng (vd ["5/1"], có thể nhiều
   * hơn 1 nếu các tiết trong buổi đó dạy nhiều lớp khác nhau). */
  function classCodesFor(teacherCode, d, sessionKey) {
    const sched = state.schedulesByTeacher[teacherCode];
    const day = sched && sched.days && sched.days[String(d)];
    // Loại trùng (nhiều tiết cùng buổi thường cùng 1 lớp) mà vẫn giữ đúng
    // thứ tự tiết đầu tiên xuất hiện, để không lặp "5/1, 5/1, 5/1". Gộp qua
    // sessionPeriods() — lớp đã xoá ở Lịch tuần không "sống lại" từ TKB cũ.
    return Array.from(new Set(sessionPeriods(teacherCode, day, d, sessionKey).filter(Boolean)));
  }

  // ============================================================
  // TABS
  // ============================================================
  // Đồng bộ theo data-tab (không chỉ dựa vào chính nút vừa bấm) — mỗi
  // toolbar (Lịch tuần/Giáo viên) có 1 bản sao nút tab riêng để gộp chung
  // vào 1 hàng với các control khác (đỡ tốn 1 hàng trống riêng), đồng bộ
  // theo data-tab đảm bảo mọi bản sao luôn hiển thị đúng trạng thái.
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${tab}`));
    });
  });

  // ============================================================
  // TAB "GIÁO VIÊN" — danh sách + thêm/sửa/xoá
  // ============================================================
  function renderTeacherTab() {
    const tbody = document.getElementById('teacherRows');
    document.getElementById('teacherCount').textContent = state.teachers.length;
    if (!state.teachers.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Chưa có giáo viên nào — bấm "<i class="fa-solid fa-plus" aria-hidden="true"></i> Thêm giáo viên" hoặc nhập từ Excel.</td></tr>';
      return;
    }
    tbody.innerHTML = state.teachers.map((t) => `
      <tr>
        <td>${esc(t.code)}</td>
        <td><strong>${esc(t.name)}</strong></td>
        <td>${esc(t.phone) || '–'}</td>
        <td>${esc(t.address) || '–'}</td>
        <td><span class="badge ${t.active ? 'active' : 'inactive'}">${t.active ? 'Đang dạy' : 'Ngừng'}</span></td>
        <td>
          <button type="button" class="btn-edit-text" data-edit-teacher="${esc(t.id)}">Sửa</button>
          <button type="button" class="btn-danger-text" data-del-teacher="${esc(t.id)}">Xoá</button>
        </td>
      </tr>`).join('');

    tbody.querySelectorAll('[data-edit-teacher]').forEach((b) => b.addEventListener('click', () => openTeacherModal(b.dataset.editTeacher)));
    tbody.querySelectorAll('[data-del-teacher]').forEach((b) => b.addEventListener('click', () => deleteTeacher(b.dataset.delTeacher)));
  }

  function openTeacherModal(code) {
    const t = code ? state.teachers.find((x) => x.id === code) : null;
    teacherModalEditingCode = code || null;
    document.getElementById('teacherModalTitle').textContent = code ? 'Sửa giáo viên' : 'Thêm giáo viên';
    document.getElementById('f-teacher-code').value = t ? t.code : '';
    document.getElementById('f-teacher-code').disabled = !!code; // mã NV là ID, không đổi được sau khi tạo
    document.getElementById('f-teacher-name').value = t ? t.name : '';
    document.getElementById('f-teacher-phone').value = t ? t.phone : '';
    document.getElementById('f-teacher-address').value = t ? t.address : '';
    document.getElementById('teacherModalOverlay').classList.add('show');
  }
  function closeTeacherModal() {
    document.getElementById('teacherModalOverlay').classList.remove('show');
    document.getElementById('f-teacher-code').disabled = false;
  }
  document.getElementById('addTeacherBtn').addEventListener('click', () => openTeacherModal(null));
  document.getElementById('teacherModalCloseBtn').addEventListener('click', closeTeacherModal);
  document.getElementById('teacherModalCancelBtn').addEventListener('click', closeTeacherModal);
  document.getElementById('teacherModalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'teacherModalOverlay') closeTeacherModal();
  });

  document.getElementById('teacherModalSaveBtn').addEventListener('click', async () => {
    const code = document.getElementById('f-teacher-code').value.trim();
    const name = document.getElementById('f-teacher-name').value.trim();
    const phone = document.getElementById('f-teacher-phone').value.trim();
    const address = document.getElementById('f-teacher-address').value.trim();
    if (!code || !name) { toast('Cần nhập Mã NV và Họ tên.'); return; }
    const old = teacherModalEditingCode && state.teachers.find((x) => x.id === teacherModalEditingCode);
    if (old && old.name === name && (old.phone || '') === phone && (old.address || '') === address) {
      toast('Không có thay đổi nào để lưu'); closeTeacherModal(); return;
    }

    const btn = document.getElementById('teacherModalSaveBtn');
    btn.disabled = true;
    try {
      if (teacherModalEditingCode) {
        await window.EduRepositories.teachingTeacher.update(teacherModalEditingCode, { name, phone, address });
      } else {
        if (state.teachers.some((t) => t.id === code)) { toast('Mã NV này đã tồn tại.'); btn.disabled = false; return; }
        await window.EduRepositories.teachingTeacher.createWithId(code, M.buildTeacher({ code, name, phone, address }));
      }
      toast('Đã lưu giáo viên');
      closeTeacherModal();
      await loadEverything();
    } catch (err) {
      toast(friendlyError(err));
    } finally {
      btn.disabled = false;
    }
  });

  async function deleteTeacher(code) {
    const t = state.teachers.find((x) => x.id === code);
    if (!confirm(`Xoá giáo viên "${t ? t.name : code}"? Lịch đã nhập của giáo viên này ở các tuần vẫn còn trong hệ thống (không tự xoá theo), chỉ ẩn khỏi danh sách quản lý.`)) return;
    try {
      await window.EduRepositories.teachingTeacher.remove(code);
      toast('Đã xoá giáo viên');
      await loadEverything();
    } catch (err) {
      toast(friendlyError(err));
    }
  }

  // ============================================================
  // TAB "LỊCH TUẦN"
  // ============================================================
  function renderWeekSelect() {
    const sel = document.getElementById('weekSelect');
    const prev = state.currentWeekKey;
    if (!state.weeks.length) {
      sel.innerHTML = '<option value="">-- Chưa có tuần nào --</option>';
      return;
    }
    // Giữ nguyên lựa chọn cũ nếu vẫn còn (vd sau khi thêm GV/nhập Excel khi
    // đang xem 1 tuần khác) — CHỈ khi CHƯA có lựa chọn nào (mới mở trang)
    // mới tự chọn mặc định, và mặc định giờ là ĐÚNG TUẦN HIỆN TẠI theo giờ
    // thực (không còn luôn dừng ở tuần cuối danh sách).
    M.fillWeekSelect(sel, state.weeks, state.weeks.some((w) => w.id === prev) ? prev : pickDefaultWeekKey(state.weeks));
    updateWeekNav();
    if (sel.value !== state.currentWeekKey) {
      state.currentWeekKey = sel.value;
      loadWeekSchedules(sel.value);
      return true;
    }
    return false;
  }

  /** Chọn tuần mặc định khi mới mở trang (chưa có lựa chọn nào trước đó):
   * ưu tiên ĐÚNG tuần hiện tại (theo ngày thực); nếu chưa có dữ liệu tuần
   * đó thì chọn tuần ĐÃ QUA gần nhất (tuần gần đây nhất còn dữ liệu); nếu
   * mọi tuần đều ở tương lai thì chọn tuần gần nhất sắp tới. */
  /** Xếp tuần tăng dần theo Thứ 2 thật (M.mondayOfWeek), tại chỗ. */
  function sortWeeks(weeks) {
    const k = (w) => M.mondayOfWeek(w.id, w.label);
    return weeks.sort((a, b) => (k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0));
  }
  function pickDefaultWeekKey(weeks) {
    if (!weeks.length) return '';
    const todayKey = M.todayWeekKey();
    const mon = (w) => M.mondayOfWeek(w.id, w.label); // tuần lưu sai năm vẫn khớp "tuần này"
    const hit = weeks.find((w) => mon(w) === todayKey);
    if (hit) return hit.id;
    const past = weeks.filter((w) => mon(w) <= todayKey); // đã sort theo Thứ 2 thật (sortWeeks)
    if (past.length) return past[past.length - 1].id;
    return weeks[0].id;
  }
  document.getElementById('weekSelect').addEventListener('change', (e) => { loadWeekSchedules(e.target.value); updateWeekNav(); });
  /** ‹ › Tuần này: chỉ đổi lựa chọn (tuần đã xem → bản đệm, 0 lượt đọc). */
  function stepWeek(delta) {
    const sel = document.getElementById('weekSelect');
    const ids = state.weeks.map((w) => w.id);
    const i = ids.indexOf(sel.value);
    const to = delta === 0 ? pickDefaultWeekKey(state.weeks) : ids[i + delta];
    if (!to || to === sel.value) return;
    M.fillWeekSelect(sel, state.weeks, to); // tuần ngoài khoảng 1 tháng vẫn tới được
    sel.dispatchEvent(new Event('change'));
  }
  function updateWeekNav() {
    const ids = state.weeks.map((w) => w.id);
    const i = ids.indexOf(document.getElementById('weekSelect').value);
    const set = (id, off) => { const b = document.getElementById(id); if (b) b.disabled = off; };
    set('weekPrevBtn', i <= 0);
    set('weekNextBtn', i < 0 || i >= ids.length - 1);
    set('weekTodayBtn', !ids.length || pickDefaultWeekKey(state.weeks) === ids[i]);
  }
  // ---- Nhắc tuần mới (thanh trên Lịch tuần) — chỉ đọc state đã tải: 0 lượt Firebase ----
  /** Thứ 2 'YYYY-MM-DD' cộng n tuần. */
  function addWeeks(iso, n) {
    const d = parseIsoDate(iso);
    d.setDate(d.getDate() + 7 * n);
    return isoDate(d);
  }
  const weekByMonday = (mon) => state.weeks.find((w) => M.mondayOfWeek(w.id, w.label) === mon);
  /** Tuần gần nhất TRƯỚC Thứ 2 `mon` (để sao chép lịch). */
  const weekBefore = (mon) => state.weeks.filter((w) => M.mondayOfWeek(w.id, w.label) < mon).pop();
  const ALERT_HIDE_KEY = 'ts_week_alert_hide';
  function renderWeekAlert() {
    const box = document.getElementById('weekAlert');
    if (!box || !state.role) return;
    const today = M.todayWeekKey();
    const dow = new Date().getDay();
    const next = addWeeks(today, 1);
    const cur = weekByMonday(today);
    const isAdmin = state.role === 'admin';
    let msg = '', btns = '', key = '';
    if (!cur) {
      key = 'cur:' + today;
      msg = `Tuần ${M.labelFromMonday(today)} chưa được tạo.`;
      btns = isAdmin ? `<button type="button" class="btn btn-primary" data-wa="create" data-mon="${today}"><i class="fa-solid fa-clone" aria-hidden="true"></i> Tạo tuần này</button>` : '';
      if (!isAdmin) msg += ' Báo Admin tạo tuần mới để nhập lịch.';
    } else if (isAdmin && (dow === 5 || dow === 6 || dow === 0) && !weekByMonday(next)) {
      key = 'next:' + next;
      msg = `Tuần sau (${M.labelFromMonday(next)}) chưa được tạo.`;
      btns = `<button type="button" class="btn btn-primary" data-wa="create" data-mon="${next}"><i class="fa-solid fa-clone" aria-hidden="true"></i> Tạo tuần sau</button>`;
    } else if (state.currentWeekKey === cur.id && state.teachers.length) {
      const daysOf = (code) => (state.schedulesByTeacher[code] && state.schedulesByTeacher[code].days) || null;
      if (isTeacherRole()) {
        const me = state.myTeacherCode;
        if (me && !M.hasAnySchedule(daysOf(me))) {
          key = 'me:' + today;
          msg = 'Bạn chưa nhập lịch tuần này.';
          btns = `<button type="button" class="btn btn-primary" data-wa="edit"><i class="fa-solid fa-pen" aria-hidden="true"></i> Nhập lịch</button>`
            + (weekBefore(today) ? `<button type="button" class="btn btn-secondary" data-wa="copy"><i class="fa-solid fa-clone" aria-hidden="true"></i> Chép từ tuần trước</button>` : '');
        }
      } else {
        const missing = state.teachers.filter((t) => !M.hasAnySchedule(daysOf(t.code)));
        if (missing.length) {
          key = 'miss:' + today + ':' + missing.length;
          const names = missing.slice(0, 4).map((t) => t.name).join(', ');
          msg = `${missing.length} giáo viên chưa có lịch tuần này: ${names}${missing.length > 4 ? '…' : ''}`;
          btns = `<button type="button" class="btn btn-secondary" data-wa="missing"><i class="fa-solid fa-id-card" aria-hidden="true"></i> Xem GV chưa có lịch</button>`;
        }
      }
    }
    let hidden = '';
    try { hidden = sessionStorage.getItem(ALERT_HIDE_KEY) || ''; } catch (e) { /* bỏ qua */ }
    if (!msg || hidden === key) { box.classList.add('force-hide'); box.innerHTML = ''; return; }
    box.dataset.key = key;
    box.innerHTML = `<i class="fa-solid fa-calendar-day wa-ico" aria-hidden="true"></i><span class="wa-msg">${esc(msg)}</span><span class="wa-btns">${btns}</span>`
      + '<button type="button" class="wa-close" data-wa="hide" aria-label="Ẩn nhắc này" title="Ẩn đến khi mở lại trang">✕</button>';
    box.classList.remove('force-hide');
  }
  document.getElementById('weekAlert')?.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-wa]');
    if (!b) return;
    const act = b.dataset.wa;
    if (act === 'hide') {
      try { sessionStorage.setItem(ALERT_HIDE_KEY, e.currentTarget.dataset.key || ''); } catch (err) { /* bỏ qua */ }
      renderWeekAlert();
    } else if (act === 'create') {
      openNewWeekModal(b.dataset.mon);
    } else if (act === 'edit') {
      openSchedModal(state.myTeacherCode);
    } else if (act === 'copy') {
      const prev = weekBefore(M.todayWeekKey());
      if (!prev) return;
      b.disabled = true;
      try {
        const days = await teacherWeekDays(state.myTeacherCode, prev.id); // ≤ 1 lượt đọc (bản đệm thì 0)
        if (!M.hasAnySchedule(days)) { toast(`Tuần ${prev.label || prev.id} bạn cũng chưa có lịch.`); return; }
        openSchedModal(state.myTeacherCode, days);
        toast(`Đã chép lịch tuần ${prev.label || prev.id}. Sửa chỗ khác rồi bấm Lưu.`);
      } catch (err) {
        toast(friendlyError(err));
      } finally {
        b.disabled = false;
      }
    } else if (act === 'missing') {
      const chk = document.getElementById('onlyMissingChk');
      if (chk && !chk.checked) chk.checked = true;
      const cardsBtn = document.querySelector('#viewToggle [data-view="cards"]');
      if (cardsBtn && state.viewMode !== 'cards') cardsBtn.click();
      else renderWeeklyTab();
    }
  });

  document.getElementById('weekPrevBtn')?.addEventListener('click', () => stepWeek(-1));
  document.getElementById('weekNextBtn')?.addEventListener('click', () => stepWeek(1));
  document.getElementById('weekTodayBtn')?.addEventListener('click', () => stepWeek(0));
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if (document.querySelector('.modal-overlay.show') || /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return;
    if (!document.getElementById('panel-weekly').classList.contains('active')) return;
    stepWeek(e.key === 'ArrowLeft' ? -1 : 1);
  });
  document.getElementById('teacherSearch').addEventListener('input', (e) => {
    state.search = foldText(e.target.value).trim();
    renderWeeklyTab();
  });
  document.getElementById('onlyMissingChk').addEventListener('change', renderWeeklyTab);

  // Bảng màu THEO LOẠI HÌNH PHỤ TRÁCH — dùng chung cho cả chip lịch trong
  // thẻ giáo viên (tc-chip), khối thẻ ngày "Lịch của tôi" (day-card-session)
  // LẪN khi xuất PDF (js/export/teaching-schedule-pdf.js), để cùng 1 loại
  // hình luôn ra cùng 1 màu ở bất kỳ đâu (kể cả file in ra).
  // Khớp ĐÚNG bảng màu chữ người dùng cung cấp lần 2: Trợ Giảng=hồng/magenta,
  // Dạy Trám=xanh dương, Dạy chính (Dạy Trực Tiếp)=xanh ngọc/teal, Dạy Trực
  // Tuyến=xanh lá, Dự Giảng=cam, Làm việc tại cty=đỏ, Nghỉ phép/lễ=đen/trung
  // tính (không tô màu riêng). Ôn Thi/Soạn bài/WFH/Khám SK không có trong
  // bảng màu được cung cấp — chọn màu còn trống, không trùng các màu trên.
  const TYPE_COLOR_SUFFIX = {
    'Dạy chính': 'main', 'Dạy Trám': 'sub', 'Dạy Trực Tuyến': 'online',
    'Ôn Thi': 'review', 'Trợ Giảng': 'assist', 'Dự Giảng': 'demo',
    'Soạn bài': 'prep', 'Làm việc tại cty': 'onsite', 'WFH': 'remote',
    'Khám SK': 'health', 'Nghỉ phép': 'leave', 'Nghỉ lễ': 'holiday', 'Nghỉ phép/ lễ': 'leave',
  };
  function typeColorSuffix(type) { return TYPE_COLOR_SUFFIX[type] || ''; }

  /** Chữ viết tắt làm avatar cho 1 giáo viên — lấy chữ cái đầu của tối đa
   * 2 từ cuối trong tên (thường là tên riêng, dễ nhận diện hơn họ). */
  function initialsOf(name) {
    const words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    const last2 = words.slice(-2);
    return last2.map((w) => w[0]).join('').toUpperCase();
  }

  /** 1 chip lịch trong thẻ giáo viên — CÓ CHỮ rõ ràng (Thứ + Buổi + loại
   * hình), không phải chấm màu trừu tượng khó đọc như bản trước. Chỉ vẽ
   * chip cho buổi CÓ lịch (bỏ qua buổi trống) — giáo viên bận nhiều thì
   * thấy nhiều chip, rảnh thì thẻ ngắn gọn, không có ô trống chiếm chỗ. */
  /** Mã lớp đọc THẲNG từ chính "Tiết 1-5" của buổi này (giờ là ô nhập chữ,
   * không còn chỉ tích chọn) — gộp với mã lớp lấy từ tab "TKB lớp"
   * (tham số classCodes) để dù điền ở bên nào cũng hiện ra đủ, không sót. */
  function ownPeriodClassCodes(sess) {
    if (!sess || !Array.isArray(sess.periods)) return [];
    const out = [];
    sess.periods.forEach((p) => {
      if (typeof p === 'string' && p.trim() && !out.includes(p.trim())) out.push(p.trim());
    });
    return out;
  }

  /** Chip lịch — CẤU TRÚC NHIỀU DÒNG giống hệt cách tab "TKB lớp" trình
   * bày (mỗi ô: Mã lớp trên/Trường dưới, nhãn rõ ràng), thay vì nhồi hết
   * "Loại hình · mã lớp" vào 1 dòng như bản trước — nhìn 1 lần thấy đủ cả
   * 3 lớp thông tin (loại hình / mã lớp / trường) mà không cần hover. */
  function scheduleChip(d, sess, classCodes) {
    // Buổi không dạy (Soạn bài, Nghỉ lễ…): không kèm lớp/tiết — kể cả lớp cũ còn trong TKB lớp (M.effectivePeriods).
    const offSession = !!(sess && M.isNonTeachingType(sess.type));
    const codes = offSession ? [] : Array.from(new Set([...ownPeriodClassCodes(sess), ...(classCodes || [])]));
    const hasType = sess && sess.type;
    if (!hasType && !codes.length) return '';
    const suffix = hasType ? (typeColorSuffix(sess.type) || 'prep') : 'main';
    const periods = hasType && !offSession ? (sess.periods || []).filter((p) => !!p).length : 0;
    const detailParts = [hasType ? sess.location : '', periods ? `${periods} tiết` : '', codes.length ? `Lớp ${codes.join(', ')}` : ''].filter(Boolean);
    const title = detailParts.length ? ` title="${esc(detailParts.join(' · '))}"` : '';
    // Không lặp lại chữ "Sáng"/"Chiều" trong từng chip nữa — vị trí CỘT
    // (trái=Sáng, phải=Chiều, xem tc-chip-list) đã nói lên điều đó.
    const typeRow = `<div class="tc-chip-title"><b>T${d}</b> ${hasType ? esc(sess.type) : 'Lớp đang dạy'}</div>`;
    const lopRow = codes.length ? `<div class="tc-chip-lop">${esc(codes.join(', '))}</div>` : '';
    // Buổi dạy Ở 2 TRƯỜNG (location = "Trường A + Trường B", xem
    // M.splitLocations()) → tách thành 2 dòng riêng thay vì dính chung 1
    // chuỗi dài, giống đúng cách file Excel gốc trình bày 2 cột/buổi (cột
    // chính + cột phụ) cho cùng 1 ngày — mỗi trường 1 dòng, rõ ràng.
    const schoolRows = hasType ? M.splitLocations(sess.location) : [];
    const truongRow = schoolRows.map((s) => `<div class="tc-chip-truong">${esc(s)}</div>`).join('');
    return `<span class="tc-chip ${suffix}"${title}>${typeRow}${lopRow}${truongRow}</span>`;
  }
  /** 1 ô trong lưới 2 cột Sáng/Chiều — luôn trả về 1 phần tử (chip màu nếu
   * có lịch, ô "—" mờ nếu buổi đó trống) để 2 cột LUÔN thẳng hàng theo
   * từng Thứ, không bao giờ lệch cột như khi chip tự wrap tự do. */
  function scheduleChipCell(d, sess, classCodes) {
    return scheduleChip(d, sess, classCodes) || `<span class="tc-chip-off">T${d} —</span>`;
  }

  // Chuyển "Tổng quan" ⇄ "Thẻ" — điều phối đào tạo cần thấy CẢ ĐỘI
  // cùng lúc (tổng quan) hoặc đọc/sửa chi tiết TỪNG giáo viên (thẻ).
  function setViewMode(mode) {
    document.querySelectorAll('#viewToggle .view-toggle-btn').forEach((b) => { const on = b.dataset.view === mode; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    state.viewMode = mode;
    document.getElementById('weeklyDashboard')?.classList.toggle('force-hide', mode !== 'dashboard');
    document.getElementById('weeklyCardsWrap')?.classList.toggle('force-hide', mode !== 'cards');
    document.getElementById('weeklyDayWrap')?.classList.toggle('force-hide', mode !== 'day');
  }
  document.getElementById('viewToggle')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.view-toggle-btn');
    if (!btn || btn.classList.contains('active')) return;
    setViewMode(btn.dataset.view);
    renderWeeklyTab();
  });
  // Điện thoại: bảng Tổng quan phải kéo ngang → mở sẵn "Theo ngày" (vẫn đổi lại được).
  if (window.matchMedia && window.matchMedia('(max-width: 700px)').matches) setViewMode('day');

  // ---- "Theo ngày": 1 Thứ, mỗi GV có lịch hôm đó 1 thẻ Sáng/Chiều (chữ ≥ 14px, không kéo ngang) ----
  function daySessionHtml(code, d, s, sess) {
    const off = !!(sess && M.isNonTeachingType(sess.type));
    const codes = off ? [] : Array.from(new Set([...ownPeriodClassCodes(sess), ...classCodesFor(code, d, s)]));
    const type = sess && sess.type;
    if (!type && !codes.length) return '';
    const suffix = type ? (typeColorSuffix(type) || 'prep') : 'main';
    const schools = type ? M.splitLocations(sess.location) : [];
    return `<div class="tc-chip ${suffix} dv-sess"><span class="dv-when">${M.SESSION_LABELS[s]}</span>`
      + `<span class="dv-type">${esc(type || 'Lớp đang dạy')}</span>`
      + (codes.length ? `<span class="dv-lop">Lớp ${esc(codes.join(', '))}</span>` : '')
      + schools.map((x) => `<span class="dv-school">${esc(x)}</span>`).join('') + '</div>';
  }
  function renderDayView(teachers, daysOf) {
    const wk = state.currentWeekKey;
    if (!state.dayPick) {
      const td = new Date().getDay() + 1; // Thứ 2 = 2 … Thứ 7 = 7; Chủ nhật → Thứ 2
      state.dayPick = M.todayWeekKey() === realKey(wk) && td >= 2 && td <= 7 ? td : 2;
    }
    const pick = state.dayPick;
    const busyOn = (t, d) => M.SESSIONS.some((s) => daySessionHtml(t.code, d, s, (daysOf(t)[String(d)] || M.emptyDay())[s]));
    document.getElementById('dayTabs').innerHTML = M.WEEKDAYS.map((d) => {
      const date = dateForWeekdayLocal(wk, d);
      const n = teachers.filter((t) => busyOn(t, d)).length;
      return `<button type="button" class="dv-tab${d === pick ? ' active' : ''}" role="tab" aria-selected="${d === pick}" data-day="${d}">`
        + `<b>${M.WEEKDAY_LABELS[d]}</b><span>${date.getDate()}/${date.getMonth() + 1}</span><small>${n} GV</small></button>`;
    }).join('');
    const me = isTeacherRole() ? state.myTeacherCode : '';
    const ordered = me ? teachers.filter((t) => t.code === me).concat(teachers.filter((t) => t.code !== me)) : teachers;
    const busy = [], free = [];
    ordered.forEach((t) => {
      const day = daysOf(t)[String(pick)] || M.emptyDay();
      const rows = M.SESSIONS.map((s) => daySessionHtml(t.code, pick, s, day[s])).join('');
      (rows ? busy : free).push({ t, rows });
    });
    const card = ({ t, rows }) => {
      const canEdit = canEditTeacherRow(t.code);
      return `<div class="dv-card${t.code === me ? ' is-me' : ''}">
        <div class="dv-head"><span class="dv-name">${esc(t.name)}${t.code === me ? ' <small>(bạn)</small>' : ''}</span>
          ${canEdit ? `<button type="button" class="btn btn-ghost dv-edit" data-edit-sched="${esc(t.code)}"><i class="fa-solid fa-pen" aria-hidden="true"></i> Sửa</button>` : ''}</div>
        ${rows}</div>`;
    };
    const date = dateForWeekdayLocal(wk, pick);
    let html = busy.length ? busy.map(card).join('')
      : `<div class="empty-cell">${M.WEEKDAY_LABELS[pick]} ${date.getDate()}/${date.getMonth() + 1}: chưa ai có lịch.</div>`;
    if (busy.length && free.length) {
      html += `<details class="dv-free"><summary>Không có lịch hôm nay: ${free.length} giáo viên</summary><p>${esc(free.map((x) => x.t.name).join(', '))}</p></details>`;
    }
    const list = document.getElementById('dayList');
    list.innerHTML = html;
    list.querySelectorAll('[data-edit-sched]').forEach((b) => b.addEventListener('click', () => openSchedModal(b.dataset.editSched)));
  }
  document.getElementById('dayTabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (!b) return;
    state.dayPick = Number(b.dataset.day);
    renderWeeklyTab();
  });

  // ---- "Bảng gọn" ở Tổng quan: mỗi giáo viên 2 dòng (Sáng, Chiều), nhớ lựa chọn trên máy ----
  const COMPACT_KEY = 'ts_dash_compact';
  let compact = true;
  try { compact = localStorage.getItem(COMPACT_KEY) !== '0'; } catch (e) { /* máy chặn lưu */ }
  const compactChk = document.getElementById('dashCompactChk');
  if (compactChk) {
    compactChk.checked = compact;
    compactChk.addEventListener('change', () => {
      compact = compactChk.checked;
      try { localStorage.setItem(COMPACT_KEY, compact ? '1' : '0'); } catch (e) { /* máy chặn lưu */ }
      renderWeeklyTab();
    });
  }
  const assistRow = (t) => ({ code: t.code, name: t.name, days: (state.schedulesByTeacher[t.code] || {}).days, tt: (state.timetablesByTeacher[t.code] || {}).days });
  /** 1 ô của bảng gọn: mỗi lớp 1 nhãn "T1–2 4/3", dưới là trường. */
  function compactCell(row, d, sessionKey, sess) {
    const suffix = sess && sess.type ? (typeColorSuffix(sess.type) || 'prep') : 'main';
    const list = window.EduModels.TeachingAssist.blocks(window.EduModels.TeachingAssist.cells(row, d, sessionKey));
    const type = (sess && sess.type) || '';
    if (!list.length) return type ? `<span class="dash-chip ${suffix}" title="${esc([type, sess.location].filter(Boolean).join(' · '))}">${esc(type)}</span>` : '<span class="dash-chip-off">—</span>';
    const schools = [...new Set(list.map((b) => b.truong).filter(Boolean))];
    return (type && type !== 'Dạy chính' ? `<span class="dash-c-type">${esc(type)}</span>` : '')
      + list.map((b) => `<span class="dash-chip ${suffix}" title="${esc([type, 'Lớp ' + b.lop, b.truong].filter(Boolean).join(' · '))}"><i>T${b.from}${b.to > b.from ? '–' + b.to : ''}</i> ${esc(b.lop)}</span>`).join('')
      + (schools.length ? `<span class="dash-c-school">${esc(schools.join(', '))}</span>` : '');
  }

  function renderWeeklyTab() {
    drawWeeklyTab();
    window.dispatchEvent(new CustomEvent('edu:lich-tuan-ve')); // thanh trùng lớp (js/teaching-schedule-assist.js)
  }
  function drawWeeklyTab() {
    // Giáo viên giờ dùng CHUNG bảng "Tổng quan"/"Thẻ" nhiều GV với admin
    // (không còn chuyển sang khối riêng "Lịch của tôi"/renderMyWeekView()
    // nữa) — quyền sửa từng hàng bị khoá riêng ở canEditTeacherRow(), áp
    // dụng ngay trong vòng lặp render bên dưới.
    const cardsContainer = document.getElementById('weeklyCards');
    const progressBar = document.getElementById('weekProgressBar');
    renderWeekAlert();
    if (!state.currentWeekKey) {
      const msg = '<div class="empty-cell">Chưa có tuần nào. Bấm "Tuần mới" hoặc "Nhập lịch".</div>';
      cardsContainer.innerHTML = msg;
      const dayList = document.getElementById('dayList');
      if (dayList) { dayList.innerHTML = msg; document.getElementById('dayTabs').innerHTML = ''; }
      document.getElementById('dashMatrixBody').innerHTML = `<tr><td colspan="8" class="empty-cell">${msg.replace(/<[^>]+>/g, '')}</td></tr>`;
      if (progressBar) progressBar.classList.add('force-hide');
      return;
    }

    const q = state.search;
    let teachers = state.teachers.filter((t) => matchesSearch(t, q));
    const countEl = document.getElementById('teacherSearchCount');
    if (countEl) countEl.textContent = q ? (teachers.length ? `${teachers.length}/${state.teachers.length} giáo viên khớp` : 'Không có giáo viên nào khớp') : '';

    const daysOf = (t) => (state.schedulesByTeacher[t.code] && state.schedulesByTeacher[t.code].days) || M.emptyDays();

    // Thanh tiến độ "đã nhập lịch / tổng số GV" — tính TRƯỚC khi áp bộ lọc
    // "chỉ hiện GV chưa có lịch" để luôn phản ánh đúng cả đội, không phải
    // riêng phần đang lọc hiển thị. Chỉ hiện ở chế độ Thẻ — chế độ Tổng
    // quan đã có ma trận + tô hàng vàng nhạt cho GV chưa nhập, tránh lặp
    // thông tin.
    if (progressBar) {
      const total = teachers.length;
      const missing = teachers.filter((t) => !M.hasAnySchedule(daysOf(t))).length;
      const done = total - missing;
      const pct = total ? Math.round((done / total) * 100) : 0;
      progressBar.classList.toggle('force-hide', total === 0 || state.viewMode !== 'cards');
      progressBar.innerHTML = total ? `
        <div class="wk-progress-track"><div class="wk-progress-fill" style="width:${pct}%"></div></div>
        <span class="wk-progress-label"><b>${done}/${total}</b> giáo viên đã nhập lịch tuần này${missing ? ` · <b class="wk-progress-warn">${missing}</b> chưa nhập` : ' · đã đủ'}</span>` : '';
    }

    // Lọc áp dụng cho cả Tổng quan (trước 29/12/2026 chỉ có tác dụng ở chế độ Thẻ). "Theo ngày" vốn chỉ liệt kê người có lịch.
    const onlyMissingChk = document.getElementById('onlyMissingChk');
    if (onlyMissingChk) onlyMissingChk.closest('label').hidden = state.viewMode === 'day';
    if (compactChk) compactChk.closest('label').hidden = state.viewMode !== 'dashboard';
    if (onlyMissingChk && onlyMissingChk.checked && state.viewMode !== 'day') {
      teachers = teachers.filter((t) => !M.hasAnySchedule(daysOf(t)));
    }

    if (state.viewMode === 'dashboard') {
      renderDashboardView(teachers, daysOf);
      return;
    }
    if (state.viewMode === 'day') {
      renderDayView(teachers, daysOf);
      return;
    }

    if (!teachers.length) {
      cardsContainer.innerHTML = '<div class="empty-cell">Không có giáo viên khớp tìm kiếm/bộ lọc.</div>';
      return;
    }

    // Mỗi giáo viên 1 thẻ, kích thước lớn hơn hẳn bản trước — thay bảng dày
    // đặc lẫn dải chấm màu trừu tượng (khó đọc) bằng danh sách chip CÓ CHỮ
    // rõ ràng (Thứ + Buổi + loại hình), chỉ hiện buổi CÓ lịch nên thẻ giáo
    // viên rảnh sẽ ngắn gọn, thẻ bận sẽ tự nhiên dài hơn.
    cardsContainer.innerHTML = teachers.map((t) => {
      const days = daysOf(t);
      const stats = M.computeWeekStats(days);
      const missing = !M.hasAnySchedule(days);
      // Lưới 2 CỘT CỐ ĐỊNH (Sáng | Chiều) — mỗi Thứ 1 hàng, cả 2 ô của
      // hàng đó LUÔN được vẽ (ô trống hiện "—" mờ thay vì bỏ trống hẳn)
      // để 2 cột thẳng hàng nhau; CHỈ bỏ qua nguyên hàng nếu cả buổi Sáng
      // lẫn Chiều hôm đó đều trống — giữ thẻ GV rảnh vẫn ngắn gọn.
      const chips = M.WEEKDAYS.map((d) => {
        const day = days[String(d)] || M.emptyDay();
        const morningCodes = classCodesFor(t.code, d, 'morning');
        const afternoonCodes = classCodesFor(t.code, d, 'afternoon');
        const hasMorning = (day.morning && day.morning.type) || morningCodes.length;
        const hasAfternoon = (day.afternoon && day.afternoon.type) || afternoonCodes.length;
        if (!hasMorning && !hasAfternoon) return '';
        return scheduleChipCell(d, day.morning, morningCodes) + scheduleChipCell(d, day.afternoon, afternoonCodes);
      }).join('');
      const chipList = chips
        ? `<div class="tc-chip-head"><span>Sáng</span><span>Chiều</span></div><div class="tc-chip-list">${chips}</div>`
        : '<div class="tc-empty-note">Chưa nhập lịch tuần này</div>';
      const canEdit = canEditTeacherRow(t.code);
      return `<div class="teacher-card${missing ? ' missing' : ''}">
        <div class="teacher-card-header">
          <div class="teacher-avatar" data-teacher-code="${esc(t.code)}" data-teacher-name="${esc(t.name)}">${esc(initialsOf(t.name))}</div>
          <div class="teacher-card-title">
            <div class="teacher-card-name">${esc(t.name)}</div>
            <div class="teacher-card-code">${esc(t.code)}${missing ? ' · <span class="tc-missing-tag">chưa có lịch</span>' : ''}</div>
          </div>
        </div>
        ${chipList}
        <div class="teacher-card-stats">
          <span><b>${stats.schoolsMain}</b> trường chính</span>
          <span><b>${stats.periodsMain}</b> tiết chính</span>
          <span><b>${stats.periodsSub}</b> tiết trám</span>
          <span><b>${stats.sessionsPrep}</b> soạn bài</span>
        </div>
        <div class="teacher-card-actions">
          <button type="button" class="btn btn-ghost" data-edit-sched="${esc(t.code)}" ${canEdit ? '' : 'disabled title="Chỉ sửa được đúng lịch của chính mình"'}><i class="fa-solid fa-pen" aria-hidden="true"></i> Sửa lịch</button>
          <button type="button" class="btn btn-ghost" data-pdf-sched="${esc(t.code)}" title="Xuất lịch tuần của ${esc(t.name)} ra PDF"><i class="fa-solid fa-print" aria-hidden="true"></i> PDF</button>
          <button type="button" class="btn btn-ghost" data-congtac-sched="${esc(t.code)}" title="Xuất Phiếu công tác của ${esc(t.name)} (tự điền theo lịch tuần này)"><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i> Phiếu công tác</button>
        </div>
      </div>`;
    }).join('');

    cardsContainer.querySelectorAll('[data-edit-sched]').forEach((b) => b.addEventListener('click', () => openSchedModal(b.dataset.editSched)));
    cardsContainer.querySelectorAll('[data-pdf-sched]').forEach((b) => b.addEventListener('click', () => exportTeacherPdf(b.dataset.pdfSched)));
    cardsContainer.querySelectorAll('[data-congtac-sched]').forEach((b) => b.addEventListener('click', () => openCongTacModalFor(b.dataset.congtacSched)));
    patchScheduleAvatars();
  }

  // trước đây hiện viết tắt (vd "Chính", "TG", "DG"...) kèm 1 bảng chú
  // thích riêng bên dưới để tra "viết tắt = tên đầy đủ" — người dùng phản
  // hồi cứ phải tra đi tra lại rất mất công. Đổi sang hiện NGUYÊN VĂN tên
  // loại hình đầy đủ ngay trong chip (chip đã đủ rộng vì nằm cả hàng
  // riêng, không như ô mini kiểu cũ) — dùng thẳng sess.type, không cần
  // bảng viết tắt/chú thích nữa (đã bỏ renderDashLegend() + #dashLegend).

  // Loại hình KHÔNG tách theo tiết (áp dụng cho CẢ buổi, không có khái
  // niệm "tiết mấy") — chỉ hiện 1 lần ở TIẾT ĐẦU TIÊN của buổi đó khi
  // không có mã lớp nào, các tiết sau để trống, tránh lặp lại vô nghĩa.
  // Danh sách chung ở model (M.NON_TEACHING_TYPES — cả Nghỉ phép, Nghỉ lễ và loại cũ "Nghỉ phép/ lễ").
  const NON_PERIOD_TYPES = { has: (t) => M.isNonTeachingType(t) };

  /** Mã lớp CỦA ĐÚNG 1 TIẾT (không phải cả buổi) — ưu tiên dữ liệu đã điền
   * ở tab "TKB lớp" (nguồn chi tiết nhất theo từng tiết), nếu trống thì
   * lấy từ chính "Tiết {n}" của tab Lịch tuần (đã cho gõ mã lớp trực tiếp). */
  function periodValueAt(teacherCode, day, thu, sessionKey, tietIdx) {
    return sessionPeriods(teacherCode, day, thu, sessionKey)[tietIdx] || '';
  }

  /** Mã lớp từng tiết của 1 buổi — Lịch tuần thắng TKB lớp (xem M.effectivePeriods). */
  function sessionPeriods(teacherCode, day, thu, sessionKey) {
    const TTM = window.EduModels.TeachingTimetable;
    const tt = state.timetablesByTeacher[teacherCode];
    const ttCells = tt && tt.days && tt.days[String(thu)] && tt.days[String(thu)][sessionKey];
    return M.effectivePeriods(day && day[sessionKey], ttCells, TTM ? TTM.cellOf : null);
  }

  /** 1 ô Thứ×Tiết trong ma trận "Tổng quan" — CHỈ hiện đúng nội dung
   * của TIẾT ĐÓ (mã lớp nếu có dạy), Buổi/Thời gian đã có cột riêng bên
   * trái nên không cần nhắc lại trong từng ô nữa (khác bản trước dồn cả
   * Buổi+Loại hình+Mã lớp+Trường vào 1 ô, dễ vỡ dòng). */
  function dashPeriodCell(sess, value, isFirstPeriod) {
    if (value) {
      const hasType = sess && sess.type;
      const suffix = hasType ? (typeColorSuffix(sess.type) || 'prep') : 'main';
      // Dạy chính (loại thường gặp nhất, màu xanh riêng) chỉ ghi mã lớp — đỡ lặp "Dạy chính ·" ở mọi ô;
      // loại khác (Trám, Dạy thay…) vẫn ghi tên loại kèm mã lớp. Rê chuột luôn thấy đủ.
      const full = hasType ? `${sess.type} · ${value}` : value;
      const label = !hasType || sess.type === 'Dạy chính' ? value : full;
      return `<span class="dash-chip ${suffix}" title="${esc(full)}">${esc(label)}</span>`;
    }
    // Loại hình không tách theo tiết (Cty/WFH/Soạn bài/Nghỉ phép.../Khám
    // SK) — hiện đúng 1 lần ở tiết đầu buổi để biết cả buổi đang bận gì.
    if (isFirstPeriod && sess && sess.type && NON_PERIOD_TYPES.has(sess.type)) {
      const suffix = typeColorSuffix(sess.type) || 'prep';
      return `<span class="dash-chip ${suffix}" title="${esc(sess.type)}">${esc(sess.type)}</span>`;
    }
    return '<span class="dash-chip-off">—</span>';
  }

  /** "Tổng quan" — MỖI GIÁO VIÊN TÁCH THÀNH NHIỀU HÀNG, 1 hàng/tiết,
   * đúng số tiết + giờ giấc lấy từ khung giờ đã cấu hình ở tab "TKB
   * lớp" (Giờ tiết — mặc định 5 tiết Sáng/4 tiết Chiều nếu GV chưa tự
   * cấu hình riêng). Cột "Buổi" (tô cam/xanh lá như TKB) ghim ngay cạnh
   * cột tên — mỗi chip trong ô đã tự hiện nguyên văn loại hình + mã lớp
   * nên KHÔNG cần thêm cột "Thời gian"/bảng chú thích màu riêng nữa (đã
   * bỏ, xem dashPeriodCell()). Hàng của GV chưa nhập lịch tự tô nền vàng
   * nhạt (.dash-row-missing). */
  function renderDashboardView(teachers, daysOf) {
    const tbody = document.getElementById('dashMatrixBody');
    const TTM = window.EduModels.TeachingTimetable;
    if (!teachers.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">Không có giáo viên khớp tìm kiếm/bộ lọc.</td></tr>';
    } else {
      const sorted = [...teachers].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      const rowsHtml = [];
      sorted.forEach((t, tIdx) => {
        // Viền phân tách rõ giữa khối hàng của từng giáo viên (mỗi GV
        // nhiều hàng gộp qua rowspan cột tên) — chỉ hàng ĐẦU TIÊN của GV
        // (trừ GV đầu bảng) mới cần viền trên, các hàng sau CÙNG 1 GV thì
        // không (không phải là ranh giới giữa 2 GV khác nhau).
        const teacherStartClass = tIdx > 0 ? ' dash-teacher-start' : '';
        const days = daysOf(t);
        // GV đã điền mã lớp bên tab "TKB lớp" (dù chưa chọn "loại hình
        // phụ trách" bên đây) thì KHÔNG tính là "chưa có lịch" nữa — 2 tab
        // giờ đã liên thông dữ liệu, tránh báo sai "thiếu" trong khi thật ra
        // đã có TKB.
        const tt = state.timetablesByTeacher[t.code];
        // Mỗi ô-tiết là {maLop, truong} (object LUÔN truthy dù rỗng) — phải
        // đọc qua cellOf().maLop mới biết ô đó THỰC SỰ có dữ liệu hay
        // không, không thể .some(Boolean) trực tiếp trên mảng object.
        const cellHasData = (c) => !!(TTM ? TTM.cellOf(c).maLop : c);
        const hasTtData = !!(tt && tt.days && Object.values(tt.days).some(
          (day) => (day.morning || []).some(cellHasData) || (day.afternoon || []).some(cellHasData),
        ));
        const missingT = !M.hasAnySchedule(days) && !hasTtData;
        const missingClass = missingT ? ' dash-row-missing' : '';
        // Ô tên giờ CAO NGUYÊN CỘT (rowspan ~9 hàng/GV) — thêm avatar + vài
        // số liệu tuần (giống thẻ giáo viên) để lấp khoảng trắng thay vì
        // chỉ 2 dòng chữ nổi lơ lửng giữa 1 ô rất cao, trông như "bỏ trống".
        const stats = M.computeWeekStats(days);
        // Chỉnh sửa/Xuất PDF giờ đi THẲNG qua cột tên giáo viên (2 nút icon
        // nhỏ ngay trong ô tên) thay vì 1 cột "hành động" riêng ở rìa phải
        // — cột đó gần như luôn trống (chỉ 1 hàng/GV nhờ rowspan) nên tốn
        // hẳn 1 cột chỉ để hiện 2 icon, trong khi các cột Thứ lại chật hẹp.
        // Bỏ cột này trả lại chỗ cho các cột Thứ giãn rộng ra, dễ đọc hơn.
        const canEditRow = canEditTeacherRow(t.code);
        const nameCellContent = `<div class="dash-matrix-teacher">
            <div class="dash-matrix-avatar" data-teacher-code="${esc(t.code)}" data-teacher-name="${esc(t.name)}">${esc(initialsOf(t.name))}</div>
            <div class="dash-matrix-name-info">
              <div class="dash-matrix-name">${esc(t.name)}</div>
              <div class="dash-matrix-code">${esc(t.code)}${missingT ? ' · <span class="tc-missing-tag">chưa có lịch</span>' : ''}</div>
            </div>
            <div class="dash-matrix-name-actions">
              <button type="button" class="dash-name-action-btn" data-edit-sched="${esc(t.code)}" title="${canEditRow ? `Sửa lịch của ${esc(t.name)}` : 'Chỉ sửa được đúng lịch của chính mình'}" ${canEditRow ? '' : 'disabled'}><i class="fa-solid fa-pen" aria-hidden="true"></i></button>
              <button type="button" class="dash-name-action-btn" data-pdf-sched="${esc(t.code)}" title="Xuất PDF lịch của ${esc(t.name)}"><i class="fa-solid fa-print" aria-hidden="true"></i></button>
              <button type="button" class="dash-name-action-btn" data-congtac-sched="${esc(t.code)}" title="Xuất Phiếu công tác của ${esc(t.name)}"><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i></button>
            </div>
          </div>
          <div class="dash-matrix-stats">
            <div class="dash-matrix-stat-card stat-main"><b>${stats.periodsMain}</b><span>tiết chính</span></div>
            <div class="dash-matrix-stat-card stat-sub"><b>${stats.periodsSub}</b><span>tiết trám</span></div>
          </div>`;

        // Khung giờ tiết CỦA GIÁO VIÊN này (áp dụng mọi tuần, không lặp lại
        // theo tuần) — nếu module TKB lớp chưa kịp nạp thì vẫn không vỡ
        // trang, chỉ hiện 1 hàng gộp fallback bên dưới. CHỈ dùng số tiết ở
        // đây để biết vẽ BAO NHIÊU HÀNG (giá trị start/end không hiện ra
        // cột nào cả, xem dashPeriodCell()) — ÉP TỐI THIỂU đủ
        // M.PERIODS_PER_SESSION (5) hàng/buổi dù khung giờ TKB lớp của GV
        // chỉ cấu hình 4 tiết Chiều (mặc định DEFAULT_PERIOD_TIMES.afternoon
        // ở teaching-timetable.model.js), vì "Lịch giảng dạy" (periods[]
        // của teaching_schedule) LUÔN cho phép dạy tới tiết 5 Chiều — thiếu
        // bước ép này khiến 1 số GV có nhập lịch tiết 5 Chiều nhưng
        // "Tổng quan" chỉ vẽ 4 hàng, tiết 5 bị ẩn mất dù dữ liệu vẫn còn.
        const pt = TTM ? TTM.clonePeriodTimes(state.periodTimesByTeacher[t.code]) : null;
        const blocks = pt ? TTM.SESSIONS.map((sessionKey) => {
          const periods = pt[sessionKey] || [];
          const rowCount = Math.max(periods.length, M.PERIODS_PER_SESSION);
          return { sessionKey, periods: Array.from({ length: rowCount }, (_, i) => periods[i] || { start: '', end: '' }) };
        }).filter((b) => b.periods.length) : [];

        if (!blocks.length) {
          // Fallback: không có TTM (lỗi tải module) — vẫn hiện 1 hàng/GV
          // như bản cũ, tối thiểu để trang không trắng xoá.
          rowsHtml.push(`<tr class="${missingClass}${teacherStartClass}">
            <td class="dash-matrix-name-col">${nameCellContent}</td>
            <td class="dash-matrix-buoi-cell">—</td>
            ${M.WEEKDAYS.map((d) => `<td class="dash-matrix-cell" data-day="${d}"><span class="dash-chip-off">—</span></td>`).join('')}
          </tr>`);
          return;
        }

        if (compact) {
          const row = assistRow(t);
          blocks.forEach((block, bi) => {
            rowsHtml.push(`<tr class="${missingClass}${bi ? '' : teacherStartClass} dash-row-sess-${block.sessionKey}">`
              + (bi ? '' : `<td class="dash-matrix-name-col" rowspan="${blocks.length}">${nameCellContent}</td>`)
              + `<td class="dash-matrix-buoi-cell dash-sess-${block.sessionKey}">${block.sessionKey === 'morning' ? 'Sáng' : 'Chiều'}</td>`
              + M.WEEKDAYS.map((d) => `<td class="dash-matrix-cell" data-day="${d}">${compactCell(row, d, block.sessionKey, (days[String(d)] || M.emptyDay())[block.sessionKey])}</td>`).join('') + '</tr>');
          });
          return;
        }

        const totalRows = blocks.reduce((sum, b) => sum + b.periods.length, 0);
        let nameCellWritten = false;
        blocks.forEach((block, blockIdx) => {
          // Thứ nào có loại hình KHÔNG tách theo tiết (Soạn bài/WFH/Cty/
          // Nghỉ phép.../Khám SK — NON_PERIOD_TYPES) VÀ không có mã lớp gõ
          // ở tiết nào — trước đây chỉ hiện chip ở đúng tiết 1, các tiết
          // 2-5 để trống "—" trông như còn dư tiết/mất dữ liệu, dù thực ra
          // loại hình đó áp dụng CẢ buổi. Giờ GỘP các Thứ đó thành 1 ô
          // rowSpan xuyên suốt cả buổi (giống ô "Buổi") — Thứ nào có mã lớp
          // riêng theo từng tiết vẫn tách dòng bình thường như cũ.
          const mergeWholeSession = {};
          M.WEEKDAYS.forEach((d) => {
            const day = days[String(d)] || M.emptyDay();
            const sess = day[block.sessionKey];
            const hasAnyPeriodValue = block.periods.some((_, pi) => periodValueAt(t.code, day, d, block.sessionKey, pi));
            mergeWholeSession[d] = !!(sess && sess.type && NON_PERIOD_TYPES.has(sess.type) && !hasAnyPeriodValue);
          });
          block.periods.forEach((p, pi) => {
            const dayCells = M.WEEKDAYS.map((d) => {
              const day = days[String(d)] || M.emptyDay();
              if (mergeWholeSession[d]) {
                if (pi > 0) return ''; // đã gộp vào ô rowSpan ở tiết 1, KHÔNG vẽ <td> ở các hàng sau
                return `<td class="dash-matrix-cell" data-day="${d}" rowspan="${block.periods.length}">${dashPeriodCell(day[block.sessionKey], '', true)}</td>`;
              }
              const val = periodValueAt(t.code, day, d, block.sessionKey, pi);
              return `<td class="dash-matrix-cell" data-day="${d}">${dashPeriodCell(day[block.sessionKey], val, pi === 0)}</td>`;
            }).join('');
            const isVeryFirstRow = !nameCellWritten;
            const nameCellHtml = isVeryFirstRow ? `<td class="dash-matrix-name-col" rowspan="${totalRows}">${nameCellContent}</td>` : '';
            nameCellWritten = true;
            const buoiCellHtml = pi === 0
              ? `<td class="dash-matrix-buoi-cell dash-sess-${block.sessionKey}" rowspan="${block.periods.length}">${block.sessionKey === 'morning' ? '<i class="fa-solid fa-sun" aria-hidden="true"></i> Sáng' : '<i class="fa-solid fa-moon" aria-hidden="true"></i> Chiều'}</td>`
              : '';
            // Gắn class buổi NGAY TRÊN <tr> (không chỉ ô "Buổi") — để CSS tô
            // nền vàng nhạt (Sáng)/xanh lá nhạt (Chiều) cho CẢ HÀNG giống
            // đúng file Excel gốc "LỊCH GIẢNG DẠY TEAM GVTH..." (mẫu người
            // dùng cung cấp), thay vì chỉ tô mỗi ô "Buổi" như bản trước.
            const rowClass = `${missingClass}${isVeryFirstRow ? teacherStartClass : ''} dash-row-sess-${block.sessionKey}`;
            rowsHtml.push(`<tr class="${rowClass}">${nameCellHtml}${buoiCellHtml}${dayCells}</tr>`);
          });
        });
      });
      tbody.closest('table').classList.toggle('is-compact', compact);
      tbody.innerHTML = rowsHtml.join('');
      // Đổi tuần: bảng trượt vào từ phía của tuần đó (tuần sau từ phải, tuần trước từ trái). Vẽ lại cùng tuần thì đứng yên.
      const tuanCu = state.tuanDaVe, tuanMoi = state.currentWeekKey;
      state.tuanDaVe = tuanMoi;
      if (tuanCu && tuanMoi && tuanCu !== tuanMoi && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        tbody.animate([{ transform: `translateX(${tuanMoi > tuanCu ? 48 : -48}px)`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.7,.3,1)' });
      }
      tbody.querySelectorAll('[data-edit-sched]').forEach((b) => b.addEventListener('click', () => openSchedModal(b.dataset.editSched)));
      tbody.querySelectorAll('[data-pdf-sched]').forEach((b) => b.addEventListener('click', () => exportTeacherPdf(b.dataset.pdfSched)));
      tbody.querySelectorAll('[data-congtac-sched]').forEach((b) => b.addEventListener('click', () => openCongTacModalFor(b.dataset.congtacSched)));
      patchScheduleAvatars();
    }

    // ---- Đánh dấu cột "hôm nay" trong ma trận (nếu tuần đang xem CHỨA
    // ngày hôm nay) — giúp điều phối đào tạo định vị nhanh "đang ở đâu
    // trong tuần" mà không cần đối chiếu lịch riêng. CHỈ đánh dấu ở HEADER
    // (viền dưới, xem .dash-matrix th.today-col trong CSS) — trước đây còn
    // gắn class lên TỪNG Ô thân cột để tô nền tím, nhưng nền đó đè lên
    // đúng chỗ màu vàng/xanh lá theo buổi, tạo mảng trắng/tím lạc tông
    // giữa cột — bỏ hẳn, 1 dấu hiệu ở header là đủ.
    const isCurrentWeek = state.currentWeekKey === M.todayWeekKey();
    const jsDow = new Date().getDay(); // 0=CN,1=T2,...6=T7
    const todayDayNum = isCurrentWeek && jsDow >= 1 && jsDow <= 6 ? jsDow + 1 : null;
    M.WEEKDAYS.forEach((d) => {
      document.getElementById(`dashDayHead${d}`)?.classList.toggle('today-col', d === todayDayNum);
    });
  }

  /** Xuất PDF lịch tuần của ĐÚNG 1 giáo viên (nút "PDF" từng hàng) —
   * TỰ ĐỘNG thêm 1 trang phụ "minh chứng tuần cuối tháng" nếu có (xem
   * computeExtraWeekEvidence()), để khớp đúng khoảng ngày "Phiếu công tác"
   * đã gộp (tuần hiện tại + phần còn lại của tháng). */
  async function exportTeacherPdf(teacherCode) {
    const t = state.teachers.find((x) => x.id === teacherCode);
    if (!t) return;
    const week = state.weeks.find((w) => w.id === state.currentWeekKey);
    const days = (state.schedulesByTeacher[teacherCode] && state.schedulesByTeacher[teacherCode].days) || M.emptyDays();
    if (!window.EduTeachingSchedulePdf) { toast('Chưa tải được thư viện xuất PDF, kiểm tra mạng rồi thử lại.'); return; }
    try {
      const extra = computeExtraWeekEvidence();
      const extraRaw = extra ? await teacherWeekDays(teacherCode, extra.weekKey) : null;
      const extraWeek = extra ? { days: clippedDaysForWeek(extraRaw, extra.weekKey, [extra.range], M), weekLabel: extra.label } : null;
      const wks = [state.currentWeekKey].concat(extra ? [extra.weekKey] : []);
      const issues = M.exportIssues(issueEntries([wholeWeekRange(state.currentWeekKey)].concat(extra ? [extra.range] : []), wks,
        (wk) => (wk === state.currentWeekKey ? days : extraRaw)), leaveLinesFor(t.code || teacherCode));
      if (!(await confirmExportIssues([{ name: t.name, issues }]))) return;
      window.EduTeachingSchedulePdf.exportOne(t, days, week ? (week.label || week.id) : state.currentWeekKey, M, extraWeek);
    } catch (err) {
      console.error('[Lịch giảng dạy] Lỗi khi xuất PDF:', err);
      toast('Xuất PDF thất bại: ' + (err && (window.eduErrorText ? eduErrorText(err) : err.message) ? (window.eduErrorText ? eduErrorText(err) : err.message) : String(err)));
    }
  }

  /** Nhãn "d.m - d.m.yyyy" (khớp kiểu week.label sẵn có, vd "21.9 - 26.9.2026"). */
  function formatDateRangeLabel(start, end) {
    return `${start.getDate()}.${start.getMonth() + 1} - ${end.getDate()}.${end.getMonth() + 1}.${end.getFullYear()}`;
  }

  /** Khoảng ngày + weekKey của "tuần cuối tháng" (đoạn 2 trong
   * defaultCongTacRanges(), xem đó — cùng quy tắc gộp với "Phiếu công
   * tác": tuần đang chọn KHÔNG PHẢI tuần cuối tháng thì phần còn lại của
   * tháng, từ Thứ2 tuần sau đến hết tháng, mới cần minh chứng thêm) — CHỈ
   * trả về khi tuần kế tiếp đó ĐÃ CÓ trong hệ thống (state.weeks, tức đã
   * được tạo/có lịch), nếu chưa có gì để tải thì bỏ qua (null), PDF "Lịch
   * giảng dạy" vẫn xuất bình thường, chỉ là không có trang phụ minh chứng. */
  function computeExtraWeekEvidence() {
    const { week2 } = defaultCongTacRanges();
    if (!week2) return null;
    const weekKey = storedIdFor(isoDate(week2.start)); // id đã lưu (có thể lưu sai năm, xem realKey())
    if (!weekKey) return null;
    // KHÔNG thêm chú thích "(phần cuối tháng)" vào label — người dùng phản
    // hồi trang phụ minh chứng chỉ cần hiện đúng "Tuần {d}.{m} - {d}.{m}.{y}"
    // giống hệt cách trình bày của trang chính, không cần ghi chú thêm.
    return { weekKey, range: week2, label: formatDateRangeLabel(week2.start, week2.end) };
  }

  /** Tải + cắt `days` của 1 giáo viên cho "tuần cuối tháng" (xem
   * computeExtraWeekEvidence()) — chỉ giữ đúng những ngày còn trong tháng
   * (clippedDaysForWeek), dùng làm trang phụ minh chứng của PDF "Lịch giảng
   * dạy" (xem exportOne()/exportMany() trong js/export/teaching-schedule-pdf.js). */
  /** Lịch cả đội 1 tuần để XUẤT (cùng khoá với lúc mở tuần). Đối chiếu trước khi ghi thì đọc thẳng listByWeek. */
  function weekRowsForExport(wk) {
    const load = () => window.EduRepositories.teachingSchedule.listByWeek(wk);
    return window.EduScheduleReadCache ? window.EduScheduleReadCache.read('schedule:' + wk, load) : load();
  }
  /** `days` của 1 giáo viên ở 1 tuần — xuất PDF/Phiếu công tác CỦA 1 NGƯỜI. Trước: tải lịch CẢ ĐỘI của tuần đó
   *  (~60 lượt/tuần, Phiếu công tác tới 5 tuần ≈ 300 lượt) chỉ để lấy 1 dòng. Nay: tuần đang xem lấy sẵn trên trang;
   *  tuần khác có bản đệm cả đội thì dùng; không thì đọc đúng 1 doc (1 lượt, giữ trong bản đệm như tab TKB). */
  async function teacherWeekDays(teacherCode, weekKey) {
    if (weekKey === state.currentWeekKey) {
      const row = state.schedulesByTeacher[teacherCode];
      return (row && row.days) || M.emptyDays();
    }
    const RC = window.EduScheduleReadCache;
    const team = RC && RC.peek ? await RC.peek('schedule:' + weekKey) : null;
    if (Array.isArray(team)) {
      const row = team.find((r) => r.teacherCode === teacherCode);
      return (row && row.days) || M.emptyDays();
    }
    const id = M.scheduleDocId(teacherCode, weekKey);
    const load = () => window.EduRepositories.teachingSchedule.getById(id).then((v) => ({ v: v || null }));
    const box = RC ? await RC.read('doc:schedule:' + id, load) : await load();
    return (box && box.v && box.v.days) || M.emptyDays();
  }

  /** Danh sách giáo viên ĐANG HIỂN THỊ ở "Thẻ"/"Tổng quan" của tuần
   * đang chọn (đã áp đúng bộ lọc tìm kiếm + "chỉ hiện GV chưa có lịch"
   * hiện tại) kèm sẵn `days` — dùng chung cho cả 2 nút xuất PDF hàng loạt
   * ("Xuất PDF tất cả" của Lịch tuần và "Xuất PDF tất cả Phiếu công
   * tác"), tránh lặp lại đúng 1 đoạn lọc ở 2 nơi. */
  function filteredTeachersWithDays() {
    const q = state.search;
    let teachers = state.teachers.filter((t) => matchesSearch(t, q));
    const onlyMissingChk = document.getElementById('onlyMissingChk');
    if (onlyMissingChk && onlyMissingChk.checked) {
      teachers = teachers.filter((t) => !M.hasAnySchedule((state.schedulesByTeacher[t.code] && state.schedulesByTeacher[t.code].days) || M.emptyDays()));
    }
    return teachers.map((t) => ({ teacher: t, days: (state.schedulesByTeacher[t.code] && state.schedulesByTeacher[t.code].days) || M.emptyDays() }));
  }

  /** Xuất 1 file PDF DUY NHẤT gồm lịch của TOÀN BỘ giáo viên đang hiển thị
   * (đã áp bộ lọc tìm kiếm/"chỉ hiện GV chưa có lịch" hiện tại) — mỗi giáo
   * viên 1 trang chính + (nếu có, xem computeExtraWeekEvidence()) 1 trang
   * phụ minh chứng "tuần cuối tháng" — nút "Xuất PDF tất cả" trên thanh
   * công cụ. */
  async function exportAllPdf() {
    if (!state.currentWeekKey) { toast('Hãy chọn 1 tuần trước.'); return; }
    if (!window.EduTeachingSchedulePdf) { toast('Chưa tải được thư viện xuất PDF, kiểm tra mạng rồi thử lại.'); return; }
    const list = filteredTeachersWithDays();
    if (!list.length) { toast('Không có giáo viên nào để xuất (kiểm tra lại bộ lọc/tìm kiếm).'); return; }
    const week = state.weeks.find((w) => w.id === state.currentWeekKey);
    const weekLabel = week ? (week.label || week.id) : state.currentWeekKey;
    // trước đây không có try/catch quanh đây — 1 lỗi bất kỳ khi build PDF
    // (dữ liệu 1 giáo viên nào đó lệch dạng...) sẽ throw NGAY TRONG handler
    // click, không có gì báo cho người dùng biết — bấm nút xong không thấy
    // gì xảy ra, dễ hiểu lầm "không xuất được" trong khi thực ra có lỗi cụ
    // thể (chỉ nằm im trong console). Bọc lại để LUÔN có toast báo rõ lý do.
    try {
      const extra = computeExtraWeekEvidence();
      let fullList = list;
      const rawDaysByTeacher = new Map();
      if (extra) {
        // Tải MỘT LẦN cho cả tuần cuối tháng (dùng chung cho mọi giáo viên
        // trong danh sách), không lặp lại 1 query/GV.
        const rows = await weekRowsForExport(extra.weekKey);
        rows.forEach((r) => rawDaysByTeacher.set(r.teacherCode, r.days));
        fullList = list.map(({ teacher, days }) => ({
          teacher,
          days,
          extraDays: clippedDaysForWeek(rawDaysByTeacher.get(teacher.code) || M.emptyDays(), extra.weekKey, [extra.range], M),
        }));
      }
      const ranges = [wholeWeekRange(state.currentWeekKey)].concat(extra ? [extra.range] : []);
      const wks = [state.currentWeekKey].concat(extra ? [extra.weekKey] : []);
      const groups = list.map(({ teacher, days }) => ({
        name: teacher.name,
        issues: M.exportIssues(issueEntries(ranges, wks, (wk) => (wk === state.currentWeekKey ? days : rawDaysByTeacher.get(teacher.code))), leaveLinesFor(teacher.code)),
      }));
      if (!(await confirmExportIssues(groups))) return;
      window.EduTeachingSchedulePdf.exportMany(fullList, weekLabel, M, extra ? extra.label : undefined);
    } catch (err) {
      console.error('[Lịch giảng dạy] Lỗi khi xuất PDF tất cả:', err);
      toast('Xuất PDF thất bại: ' + (err && (window.eduErrorText ? eduErrorText(err) : err.message) ? (window.eduErrorText ? eduErrorText(err) : err.message) : String(err)));
    }
  }
  document.getElementById('exportAllPdfBtn')?.addEventListener('click', exportAllPdf);

  /** Bản nháp lịch tuần y hệt bản đã lưu (hoặc lịch trống khi chưa có) → bấm Lưu không ghi gì
   *  (trước: mỗi lần bấm 1 lượt ghi + 1 lượt đọc lại). */
  const sameAsSaved = (code, draft) => {
    const existing = state.schedulesByTeacher[code];
    return JSON.stringify(draft) === JSON.stringify((existing && existing.days) || M.emptyDays());
  };

  // ------------------------------------------------------------
  // "Phiếu công tác" — mẫu On_Tap_MOS/Phieu cong tac.doc, tự điền theo
  // đúng Lịch tuần. "Mục đích" từng cho chọn Giảng dạy/Ôn Thi qua modal,
  // nhưng bỏ hẳn lựa chọn đó, cố định luôn "Giảng dạy
  // IC3" (xem hằng số PURPOSE trong js/export/teaching-schedule-cong-tac-pdf.js).
  // 2 lối vào: nút trên từng thẻ/hàng ở "Tổng quan"/"Thẻ" (giáo viên
  // chỉ có ở hàng của mình), và admin xuất HÀNG LOẠT mọi giáo viên đang
  // hiển thị vào 1 file duy nhất ("Xuất PDF tất cả Phiếu công tác").
  //
  // GỘP "TUẦN HIỆN TẠI" + "PHẦN CÒN LẠI CỦA THÁNG" (không phải cả tháng từ
  // đầu, và KHÔNG qua tháng sau): giữa tháng làm
  // phiếu cho tuần vừa dạy xong rồi cuối tháng lại phải làm tiếp cho những
  // ngày còn lại, ra 2 phiếu/2 lần xuất, khá lòng vòng; nhưng gộp NGUYÊN
  // CẢ THÁNG (kể cả các tuần ĐÃ LÀM PHIẾU TỪ TRƯỚC, và lỡ dính qua tận
  // tháng sau nếu 1 tuần cuối tháng có Thứ7 rơi sang tháng kế) lại SAI —
  // chỉ nên tính từ Thứ2 tuần đang chọn (Lịch tuần) đến hết ngày cuối cùng
  // của đúng tháng đó. Cả 3 lối vào bên dưới đều mở modal
  // congTacRangeModalOverlay cho chọn/sửa lại 2 khoảng ngày này (mặc định
  // đúng quy tắc trên, xem defaultCongTacRanges()) trước khi xuất — xem
  // weekEntries ở js/export/teaching-schedule-cong-tac-pdf.js.
  // ------------------------------------------------------------
  function isoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  /** Parse "YYYY-MM-DD" (value của <input type="date">) thành Date LOCAL lúc
   * 00:00 — không dùng `new Date(str)` thẳng (parse theo UTC, lệch múi giờ
   * local có thể lùi/tăng 1 ngày). */
  function parseIsoDate(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  /** Ngày dương lịch cụ thể (Date, LOCAL) của 1 Thứ trong tuần — suy từ
   * weekKey (Thứ 2 đầu tuần "YYYY-MM-DD") + số Thứ (2..7, khớp M.WEEKDAYS) —
   * bản LOCAL của dateObjForWeekday() trong js/export/teaching-schedule-cong-tac-pdf.js
   * (cần lại ở đây để so ngày với các mốc range do người dùng chọn). */
  /** Thứ 2 THẬT của 1 tuần đã lưu: tuần nhập từ Excel trước bản sửa 26/12/2026 có thể lưu sai năm
   *  (id "2027-12-28", nhãn "28.12 - 2.1.2027") → tính ngày theo nhãn. Dữ liệu vẫn đọc theo id đã lưu. */
  function realKey(wk) {
    const w = state.weeks.find((x) => x.id === wk);
    return M.mondayOfWeek(wk, w && w.label);
  }
  /** id đã lưu của tuần có Thứ 2 thật là `iso` (ưu tiên id đúng; không có thì id lưu sai năm). */
  function storedIdFor(iso) {
    if (state.weeks.some((w) => w.id === iso)) return iso;
    const w = state.weeks.find((x) => realKey(x.id) === iso);
    return w ? w.id : null;
  }
  function dateForWeekdayLocal(weekKey, weekdayNum) {
    const monday = parseIsoDate(realKey(weekKey));
    const d = new Date(monday);
    d.setDate(monday.getDate() + (weekdayNum - 2));
    return d;
  }
  function lastDateOfMonthContaining(weekKey) {
    const [y, m] = realKey(weekKey).split('-').map(Number);
    return new Date(y, m, 0); // new Date(y, m, 0) = ngày cuối cùng của tháng m (m 1-indexed)
  }

  /** 2 khoảng ngày MẶC ĐỊNH để xuất Phiếu công tác + minh chứng Lịch giảng
   * dạy, tính từ tuần đang chọn (state.currentWeekKey): {week1} = Thứ2→Thứ7
   * của TUẦN ĐANG CHỌN (kẹp lại ở cuối tháng, phòng khi tuần này đã là
   * tuần cuối cùng và Thứ7 rơi sang tháng sau); {week2} = Thứ2 tuần KẾ TIẾP
   * → hết ngày cuối tháng.
   * CHỈ gộp thêm week2 khi tuần đang chọn ĐÚNG LÀ TUẦN ÁP CHÓT của tháng
   * (2 tuần cuối tháng) — nếu đang ở tuần ĐẦU/GIỮA
   * tháng (còn ≥ 2 tuần trọn vẹn nữa mới hết tháng) thì KHÔNG được tự gộp
   * thêm phần cuối tháng vào, chỉ xuất đúng 1 tuần đang chọn như bình
   * thường — tránh gộp nhầm/gộp quá xa so với tuần đang xem. Điều kiện:
   * Thứ2 tuần kế tiếp (nextMonday) phải nằm trong tháng NHƯNG Thứ2 tuần kế
   * tiếp NỮA (nextMonday + 7 ngày) phải đã VƯỢT quá cuối tháng — tức tuần
   * kế tiếp đó chính là tuần cuối cùng (đầy đủ hoặc chỉ còn vài ngày) của
   * tháng, không còn tuần trọn vẹn nào khác xen giữa. */
  function defaultCongTacRanges() {
    const monday = parseIsoDate(realKey(state.currentWeekKey));
    const saturday = new Date(monday);
    saturday.setDate(monday.getDate() + 5);
    const monthEnd = lastDateOfMonthContaining(state.currentWeekKey);
    const week1 = { start: monday, end: saturday < monthEnd ? saturday : monthEnd };
    let week2 = null;
    if (saturday < monthEnd) {
      const nextMonday = new Date(monday);
      nextMonday.setDate(monday.getDate() + 7);
      const mondayAfterNext = new Date(monday);
      mondayAfterNext.setDate(monday.getDate() + 14);
      if (nextMonday <= monthEnd && mondayAfterNext > monthEnd) week2 = { start: nextMonday, end: monthEnd };
    }
    return { week1, week2 };
  }

  function dateInAnyRange(date, ranges) {
    return ranges.some((r) => date >= r.start && date <= r.end);
  }

  /** Mọi weekKey (đã có dữ liệu, state.weeks) có tuần GIAO NHAU với ít nhất
   * 1 khoảng trong `ranges` — sắp tăng dần. Chỉ cần lấy ĐỦ các tuần liên
   * quan để tải dữ liệu; việc cắt đúng ngày nằm trong/ngoài range để hiện
   * lên phiếu do clippedDaysForWeek() đảm nhiệm. */
  function weekKeysOverlappingRanges(ranges) {
    if (!ranges.length) return [];
    const minDate = new Date(Math.min(...ranges.map((r) => r.start.getTime())));
    const maxDate = new Date(Math.max(...ranges.map((r) => r.end.getTime())));
    const hit = state.weeks
      .map((w) => w.id)
      .filter((wk) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(realKey(wk))) return false;
        const monday = parseIsoDate(realKey(wk));
        const saturday = new Date(monday);
        saturday.setDate(monday.getDate() + 5);
        return saturday >= minDate && monday <= maxDate;
      });
    // Cùng 1 tuần thật có cả id đúng lẫn id lưu sai năm (nhập lại sau bản sửa) → chỉ lấy 1, không lặp ngày trên phiếu
    const byMonday = new Map();
    hit.forEach((wk) => { const k = realKey(wk); if (!byMonday.has(k) || wk === k) byMonday.set(k, wk); });
    return [...byMonday.keys()].sort().map((k) => byMonday.get(k));
  }

  /** Tải `days` của MỌI giáo viên cho từng weekKey trong `weekKeys`, trả
   * về Map(weekKey -> Map(teacherCode -> days)) — tải MỖI TUẦN ĐÚNG 1 LẦN
   * (dùng chung cho mọi giáo viên khi xuất hàng loạt) thay vì lặp lại 1
   * query/GV/tuần. Tuần đang chọn (state.currentWeekKey) dùng lại đúng dữ
   * liệu đã có sẵn trong state (không tải lại). */
  async function fetchScheduleRowsByWeek(weekKeys) {
    const otherWeekKeys = weekKeys.filter((wk) => wk !== state.currentWeekKey);
    const otherRows = await Promise.all(otherWeekKeys.map(weekRowsForExport));
    const byWeek = new Map();
    if (weekKeys.includes(state.currentWeekKey)) {
      const cur = new Map();
      Object.entries(state.schedulesByTeacher).forEach(([code, row]) => cur.set(code, row.days));
      byWeek.set(state.currentWeekKey, cur);
    }
    otherWeekKeys.forEach((wk, i) => {
      const cur = new Map();
      otherRows[i].forEach((r) => cur.set(r.teacherCode, r.days));
      byWeek.set(wk, cur);
    });
    return byWeek;
  }

  /** Cắt `days` của 1 tuần (weekKey) chỉ giữ lại đúng những Thứ có ngày
   * dương lịch rơi vào 1 trong `ranges` — Thứ nào rơi ngoài mọi range (vd
   * thuộc tuần trước "tuần hiện tại", hoặc rơi sang tháng sau) bị coi như
   * KHÔNG dạy (M.emptyDay()), dù dữ liệu gốc trong teaching_schedule có gì
   * đi nữa — đảm bảo cả "Tên khách hàng cần gặp" lẫn "Thời gian" trên phiếu
   * đều tự động khớp đúng khoảng ngày người dùng đã chọn/xác nhận. */
  function clippedDaysForWeek(daysRaw, weekKey, ranges, M) {
    const out = {};
    M.WEEKDAYS.forEach((d) => {
      const date = dateForWeekdayLocal(weekKey, d);
      const original = (daysRaw && daysRaw[String(d)]) || M.emptyDay();
      out[String(d)] = dateInAnyRange(date, ranges) ? original : M.emptyDay();
    });
    return out;
  }

  /** Gộp `days` (đã CẮT đúng theo `ranges`) của 1 giáo viên qua nhiều tuần
   * (từ `byWeek`, xem fetchScheduleRowsByWeek()) thành weekEntries cho
   * js/export/teaching-schedule-cong-tac-pdf.js. `draftForCurrentWeek` cho
   * phép ưu tiên bản nháp CHƯA LƯU của "Lịch của tôi" ở tuần đang chọn
   * (nhất quán với nút "Xuất PDF" lịch tuần bên cạnh, luôn xuất đúng
   * những gì đang hiển thị trên màn hình). */
  function weekEntriesFromByWeek(byWeek, weekKeys, teacherCode, ranges, draftForCurrentWeek) {
    return weekKeys.map((wk) => {
      const rawDays = (wk === state.currentWeekKey && draftForCurrentWeek)
        ? draftForCurrentWeek
        : (byWeek.get(wk) && byWeek.get(wk).get(teacherCode)) || M.emptyDays();
      return { weekKey: realKey(wk), days: clippedDaysForWeek(rawDays, wk, ranges, M) };
    });
  }

  // ---- Soát lỗi trước khi xuất PDF (0 lượt Firebase: chỉ đọc lịch vừa tải để xuất) ----
  /** Đơn nghỉ phép (lưu trên máy, tab Nghỉ phép) — chỉ áp cho lịch của CHÍNH người đang dùng máy. */
  function leaveLinesFor(code) {
    const L = window.EduTeachingLeave;
    const mine = state.myTeacherCode || (L && L.code && L.code());
    return L && code && code === mine ? L.lines() : [];
  }
  /** Mỗi tuần (Thứ 2 thật) giao với `ranges` → { weekKey, days, missing, dates } cho M.exportIssues.
   *  Tuần chưa có trong hệ thống vẫn có mặt (missing) để báo "tuần này chưa được tạo". */
  function issueEntries(ranges, weekKeys, daysOf) {
    if (!ranges.length) return [];
    const loaded = new Map(weekKeys.map((wk) => [realKey(wk), wk]));
    const start = new Date(Math.min(...ranges.map((r) => r.start.getTime())));
    const end = new Date(Math.max(...ranges.map((r) => r.end.getTime())));
    const mon = new Date(start.getFullYear(), start.getMonth(), start.getDate() - ((start.getDay() + 6) % 7));
    const out = [];
    for (; mon <= end; mon.setDate(mon.getDate() + 7)) {
      const dates = [];
      for (let i = 0; i < 6; i++) {
        const x = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
        if (dateInAnyRange(x, ranges)) dates.push(isoDate(x));
      }
      if (!dates.length) continue;
      const wk = loaded.get(isoDate(mon));
      out.push({ weekKey: isoDate(mon), days: wk ? daysOf(wk) : null, missing: !wk, dates });
    }
    return out;
  }
  /** Khoảng Thứ 2–Thứ 7 của 1 tuần (PDF Lịch giảng dạy in cả tuần). */
  function wholeWeekRange(wk) {
    return { start: dateForWeekdayLocal(wk, 2), end: dateForWeekdayLocal(wk, 7) };
  }
  /** groups: [{ name, issues }] → hiện hộp "Soát trước khi xuất" nếu có lỗi. Trả về true = xuất tiếp. */
  let exportCheckResolve = null;
  function confirmExportIssues(groups) {
    const bad = groups.filter((g) => g.issues.length);
    if (!bad.length) return Promise.resolve(true);
    const overlay = document.getElementById('exportCheckModalOverlay');
    if (!overlay) return Promise.resolve(true);
    // Giáo viên chỉ có dòng "chưa nhập lịch" → gộp 1 dòng tên, đỡ dài khi xuất cả đội
    const onlyEmpty = bad.filter((g) => g.issues.every((x) => x.kind === 'tuan-trong'));
    const rest = bad.filter((g) => !onlyEmpty.includes(g));
    const MAX = 8;
    const block = (g) => `<div class="xc-group">${groups.length > 1 ? `<b>${esc(g.name)}</b>` : ''}<ul>${g.issues.slice(0, MAX).map((x) => `<li class="xc-${esc(x.kind)}">${esc(x.text)}</li>`).join('')}${g.issues.length > MAX ? `<li>… và ${g.issues.length - MAX} chỗ khác</li>` : ''}</ul></div>`;
    let html = rest.map(block).join('');
    if (onlyEmpty.length && groups.length > 1) html += `<div class="xc-group"><b>Chưa có lịch trong khoảng này (${onlyEmpty.length} giáo viên)</b><p>${esc(onlyEmpty.map((g) => g.name).join(', '))}</p></div>`;
    else html += onlyEmpty.map(block).join('');
    const total = bad.reduce((n, g) => n + g.issues.length, 0);
    document.getElementById('exportCheckSummary').textContent = groups.length > 1
      ? `${bad.length}/${groups.length} giáo viên có ${total} chỗ cần xem lại.`
      : `Có ${total} chỗ cần xem lại trước khi xuất.`;
    document.getElementById('exportCheckList').innerHTML = html;
    overlay.classList.add('show');
    return new Promise((resolve) => { exportCheckResolve = resolve; });
  }
  function closeExportCheck(go) {
    document.getElementById('exportCheckModalOverlay').classList.remove('show');
    const r = exportCheckResolve;
    exportCheckResolve = null;
    if (r) r(go);
  }
  document.getElementById('exportCheckGoBtn')?.addEventListener('click', () => closeExportCheck(true));
  document.getElementById('exportCheckBackBtn')?.addEventListener('click', () => closeExportCheck(false));
  document.getElementById('exportCheckCloseBtn')?.addEventListener('click', () => closeExportCheck(false));
  document.getElementById('exportCheckModalOverlay')?.addEventListener('click', (e) => {
    if (e.target.id === 'exportCheckModalOverlay') closeExportCheck(false);
  });

  // ---- Modal chọn/sửa 2 khoảng ngày trước khi xuất -----------------
  let congTacRangePendingRun = null; // (ranges) => Promise<void>|void — set khi mở modal, chạy khi bấm "Xuất PDF"
  function openCongTacRangeModal(run) {
    const { week1, week2 } = defaultCongTacRanges();
    document.getElementById('congTacRange1Start').value = isoDate(week1.start);
    document.getElementById('congTacRange1End').value = isoDate(week1.end);
    const week2Wrap = document.getElementById('congTacRange2Wrap');
    if (week2) {
      week2Wrap.classList.remove('force-hide');
      document.getElementById('congTacRange2Start').value = isoDate(week2.start);
      document.getElementById('congTacRange2End').value = isoDate(week2.end);
    } else {
      week2Wrap.classList.add('force-hide');
    }
    congTacRangePendingRun = run;
    document.getElementById('congTacRangeModalOverlay').classList.add('show');
  }
  function closeCongTacRangeModal() {
    document.getElementById('congTacRangeModalOverlay').classList.remove('show');
    congTacRangePendingRun = null;
  }
  document.getElementById('congTacRangeCloseBtn')?.addEventListener('click', closeCongTacRangeModal);
  document.getElementById('congTacRangeCancelBtn')?.addEventListener('click', closeCongTacRangeModal);
  document.getElementById('congTacRangeModalOverlay')?.addEventListener('click', (e) => {
    if (e.target.id === 'congTacRangeModalOverlay') closeCongTacRangeModal();
  });
  document.getElementById('congTacRangeConfirmBtn')?.addEventListener('click', async () => {
    const r1s = document.getElementById('congTacRange1Start').value;
    const r1e = document.getElementById('congTacRange1End').value;
    if (!r1s || !r1e) { toast('Chọn đủ ngày bắt đầu/kết thúc của tuần hiện tại.'); return; }
    const ranges = [{ start: parseIsoDate(r1s), end: parseIsoDate(r1e) }];
    const week2Visible = !document.getElementById('congTacRange2Wrap').classList.contains('force-hide');
    if (week2Visible) {
      const r2s = document.getElementById('congTacRange2Start').value;
      const r2e = document.getElementById('congTacRange2End').value;
      if (r2s && r2e) ranges.push({ start: parseIsoDate(r2s), end: parseIsoDate(r2e) });
    }
    const run = congTacRangePendingRun;
    closeCongTacRangeModal();
    if (run) await run(ranges);
  });

  /** Admin/điều phối bấm nút trên 1 thẻ/hàng giáo viên cụ thể (khác
   * "Lịch của tôi" — không có bản nháp đang sửa dở, luôn dùng đúng dữ liệu
   * ĐÃ LƯU trong state.schedulesByTeacher/repository của khoảng ngày đã chọn). */
  function openCongTacModalFor(teacherCode) {
    const t = state.teachers.find((x) => x.id === teacherCode || x.code === teacherCode);
    if (!t) return;
    if (!state.currentWeekKey) { toast('Hãy chọn 1 tuần trước.'); return; }
    if (!window.EduCongTacPdf) { toast('Chưa tải được thư viện xuất PDF, kiểm tra mạng rồi thử lại.'); return; }
    openCongTacRangeModal(async (ranges) => {
      try {
        const weekKeys = weekKeysOverlappingRanges(ranges);
        const code = t.code || t.id;
        const byWeek = new Map();
        const daysList = await Promise.all(weekKeys.map((wk) => teacherWeekDays(code, wk)));
        weekKeys.forEach((wk, i) => byWeek.set(wk, new Map([[code, daysList[i]]])));
        const weekEntries = weekEntriesFromByWeek(byWeek, weekKeys, code, ranges);
        const issues = M.exportIssues(issueEntries(ranges, weekKeys, (wk) => byWeek.get(wk).get(code)), leaveLinesFor(code));
        if (!(await confirmExportIssues([{ name: t.name, issues }]))) return;
        window.EduCongTacPdf.exportOne(t, weekEntries, M);
      } catch (err) {
        console.error('[Lịch giảng dạy] Lỗi khi xuất Phiếu công tác:', err);
        toast('Xuất PDF thất bại: ' + (err && (window.eduErrorText ? eduErrorText(err) : err.message) ? (window.eduErrorText ? eduErrorText(err) : err.message) : String(err)));
      }
    });
  }
  /** Nút "Xuất PDF tất cả Phiếu công tác" — cùng bộ lọc GV đang hiển thị
   * với "Xuất PDF tất cả" (Lịch tuần), chỉ khác đầu ra là Phiếu công
   * tác, gộp mọi giáo viên (+ khoảng ngày đã chọn) vào 1 file duy nhất (xem
   * exportMany() trong js/export/teaching-schedule-cong-tac-pdf.js). */
  document.getElementById('exportAllCongTacBtn')?.addEventListener('click', () => {
    if (!state.currentWeekKey) { toast('Hãy chọn 1 tuần trước.'); return; }
    if (!window.EduCongTacPdf) { toast('Chưa tải được thư viện xuất PDF, kiểm tra mạng rồi thử lại.'); return; }
    const list = filteredTeachersWithDays();
    if (!list.length) { toast('Không có giáo viên nào để xuất (kiểm tra lại bộ lọc/tìm kiếm).'); return; }
    const week = state.weeks.find((w) => w.id === state.currentWeekKey);
    const weekLabel = week ? (week.label || week.id) : state.currentWeekKey;
    openCongTacRangeModal(async (ranges) => {
      // Cùng lý do bọc try/catch như exportAllPdf() ở trên — trước đây lỗi
      // ở đây cũng throw âm thầm, không báo được gì cho người dùng.
      try {
        const weekKeys = weekKeysOverlappingRanges(ranges);
        const byWeek = await fetchScheduleRowsByWeek(weekKeys);
        const fullList = list.map(({ teacher }) => ({
          teacher,
          weekEntries: weekEntriesFromByWeek(byWeek, weekKeys, teacher.code, ranges),
        }));
        const groups = list.map(({ teacher }) => ({
          name: teacher.name,
          issues: M.exportIssues(issueEntries(ranges, weekKeys, (wk) => (byWeek.get(wk) && byWeek.get(wk).get(teacher.code)) || M.emptyDays()), leaveLinesFor(teacher.code)),
        }));
        if (!(await confirmExportIssues(groups))) return;
        window.EduCongTacPdf.exportMany(fullList, M, weekLabel);
      } catch (err) {
        console.error('[Lịch giảng dạy] Lỗi khi xuất PDF tất cả Phiếu công tác:', err);
        toast('Xuất PDF thất bại: ' + (err && (window.eduErrorText ? eduErrorText(err) : err.message) ? (window.eduErrorText ? eduErrorText(err) : err.message) : String(err)));
      }
    });
  });

  // ------------------------------------------------------------
  // MODAL: LƯỚI LỊCH TUẦN CỦA 1 GIÁO VIÊN
  // ------------------------------------------------------------
  /** preset: `days` chép từ tuần khác (thanh nhắc "Chép từ tuần trước") — hiện làm bản nháp, chỉ ghi khi bấm Lưu. */
  function openSchedModal(teacherCode, preset) {
    const t = state.teachers.find((x) => x.id === teacherCode);
    if (!t) return;
    if (!state.currentWeekKey) { toast('Hãy chọn 1 tuần trước.'); return; }
    schedModalTeacherCode = teacherCode;
    const existing = state.schedulesByTeacher[teacherCode];
    // Deep clone để sửa trong modal KHÔNG ảnh hưởng state cho tới khi bấm Lưu.
    const saved = JSON.stringify((existing && existing.days) || M.emptyDays());
    schedModalDraftDays = JSON.parse(preset ? JSON.stringify(preset) : saved);
    schedModalSavedJson = saved;
    schedQuickUndo = null;

    const week = state.weeks.find((w) => w.id === state.currentWeekKey);
    document.getElementById('schedModalTitle').textContent = `${t.name} — ${week ? week.label || week.id : state.currentWeekKey}`;
    renderSchedGrid();
    document.getElementById('schedModalOverlay').classList.add('show');
  }
  function closeSchedModal() {
    document.getElementById('schedModalOverlay').classList.remove('show');
    schedModalTeacherCode = null;
    schedModalDraftDays = null;
    schedModalSavedJson = '';
  }
  // Đóng bằng ✕/Huỷ/bấm ra ngoài khi đang sửa dở → hỏi lại, tránh mất cả buổi gõ lịch.
  function requestCloseSchedModal() {
    const dirty = schedModalDraftDays && JSON.stringify(schedModalDraftDays) !== schedModalSavedJson;
    if (dirty && !window.confirm('Lịch tuần có thay đổi CHƯA LƯU. Đóng và bỏ các thay đổi này?')) return;
    closeSchedModal();
  }
  document.getElementById('schedModalCloseBtn').addEventListener('click', requestCloseSchedModal);
  document.getElementById('schedModalCancelBtn').addEventListener('click', requestCloseSchedModal);
  document.getElementById('schedModalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'schedModalOverlay') requestCloseSchedModal();
  });
  // Ctrl+S (⌘S) trong hộp sửa = Lưu lịch tuần, Esc = đóng (có hỏi nếu chưa lưu).
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('schedModalOverlay').classList.contains('show')) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      const btn = document.getElementById('schedModalSaveBtn');
      if (!btn.disabled) btn.click();
    } else if (e.key === 'Escape') {
      requestCloseSchedModal();
    }
  });

  const TYPE_OPTIONS_HTML = ['', ...M.TASK_TYPES].map((t) => `<option value="${esc(t)}">${t ? esc(t) : '— (trống)'}</option>`).join('');

  /** Ô chọn loại hình: danh sách mới (Nghỉ phép, Nghỉ lễ tách riêng); giá trị cũ "Nghỉ phép/ lễ" chỉ hiện ở buổi đang
   * dùng nó (để không mất dữ liệu cũ) — chọn lại Nghỉ phép hoặc Nghỉ lễ thì giá trị cũ biến mất. */
  function typeOptionsHtml(current) {
    const list = ['', ...M.TASK_TYPES];
    if (current && !list.includes(current)) list.push(current);
    return list.map((t) => {
      const label = !t ? '— (trống)' : t === M.LEGACY_LEAVE_TYPE ? 'Nghỉ phép/ lễ (cũ — chọn lại Nghỉ phép hoặc Nghỉ lễ)' : t;
      return `<option value="${esc(t)}" ${current === t ? 'selected' : ''}>${esc(label)}</option>`;
    }).join('');
  }
  /** Ô "Tiết n": buổi không dạy (Soạn bài, Nghỉ…) thì khoá lại, ghi rõ cả buổi — không cho gõ lớp vào buổi không dạy. */
  function periodInputHtml(d, sessionKey, pi, sess) {
    const off = M.isNonTeachingType(sess.type);
    const val = off ? '' : (typeof sess.periods[pi] === 'string' ? sess.periods[pi] : '');
    const ph = off ? (pi === 0 ? `Cả buổi: ${sess.type}` : '—') : 'Lớp';
    const title = off ? `Cả buổi ${sess.type} — không có tiết dạy. Đổi "Loại hình" sang loại dạy để gõ lớp.` : `Lớp đang dạy tiết ${pi + 1} (để trống nếu không dạy)`;
    return `<input type="text" class="sched-period${off ? ' is-off' : ''}" data-day="${d}" data-session="${sessionKey}" data-field="period" data-period-idx="${pi}" value="${esc(val)}" placeholder="${esc(ph)}" title="${esc(title)}"${off ? ' disabled' : ''}>`;
  }
  const SESS_NAME = { morning: 'Sáng', afternoon: 'Chiều' };
  /** Đổi loại hình 1 buổi. Chuyển sang loại KHÔNG dạy (Soạn bài, Nghỉ phép, Nghỉ lễ, WFH…) → tự bỏ các lớp + trường
   * của buổi đó (trước: phải xoá tay từng tiết, quên là "Tổng quan" vẫn hiện "Soạn bài · 6A4"). Đổi ngược lại loại dạy
   * → mở lại ô tiết để gõ. */
  function onSessionTypeChange(d, s, sess, type) {
    const wasOff = M.isNonTeachingType(sess.type);
    const nowOff = M.isNonTeachingType(type);
    sess.type = type;
    if (nowOff && !wasOff) {
      const tt = state.timetablesByTeacher[schedModalTeacherCode];
      const ttCells = tt && tt.days && tt.days[String(d)] && tt.days[String(d)][s];
      const TTM = window.EduModels.TeachingTimetable;
      const codes = M.effectivePeriods(Object.assign({}, sess, { type: '' }), ttCells, TTM ? TTM.cellOf : null).filter(Boolean);
      sess.periods = ['', '', '', '', ''];
      delete sess.periodSchools;
      sess.location = '';
      if (codes.length) toast(`${M.WEEKDAY_LABELS[d]} ${SESS_NAME[s]}: chuyển sang ${type} — đã bỏ ${codes.length} tiết (${codes.join(', ')}).`);
    }
    if (nowOff !== wasOff || nowOff) refreshSessionInputs(d, s);
    renderSchedStatsBar();
  }
  /** Vẽ lại ô Địa điểm + 5 ô tiết của đúng 1 buổi (không dựng lại cả bảng — giữ con trỏ/ô đang mở). */
  function refreshSessionInputs(d, s) {
    const table = document.getElementById('schedGrid');
    const sess = schedModalDraftDays[String(d)][s];
    const loc = table.querySelector(`input.sched-loc[data-day="${d}"][data-session="${s}"]`);
    if (loc) { loc.value = sess.location || ''; loc.placeholder = M.isNonTeachingType(sess.type) ? 'Ghi chú (không bắt buộc)' : 'Tên trường...'; }
    table.querySelectorAll(`input.sched-period[data-day="${d}"][data-session="${s}"]`).forEach((el) => {
      const pi = Number(el.dataset.periodIdx);
      const tmp = document.createElement('template');
      tmp.innerHTML = periodInputHtml(d, s, pi, sess);
      const fresh = tmp.content.firstElementChild;
      bindSchedInput(fresh);
      el.replaceWith(fresh);
    });
  }
  function bindSchedInput(el) {
    el.addEventListener('input', () => {
      const d = el.dataset.day, s = el.dataset.session, f = el.dataset.field;
      const sess = schedModalDraftDays[d][s];
      if (f === 'type') { onSessionTypeChange(d, s, sess, el.value); return; }
      if (f === 'location') sess.location = el.value;
      else if (f === 'period') sess.periods[Number(el.dataset.periodIdx)] = el.value;
      renderSchedStatsBar();
    });
  }

  // ---- "Chuyển nhanh theo trường" (12/2026) ----
  // Tình huống hay gặp: 1 trường thi/nghỉ cả tuần → mọi buổi dạy ở trường đó chuyển sang Soạn bài (hoặc Nghỉ lễ…).
  // Trước: mở từng buổi, đổi loại hình, xoá tay từng tiết. Giờ chọn trường + loại hình + Thứ → 1 bấm. Chỉ sửa bản nháp
  // trong hộp này — ghi Firestore đúng 1 lần khi bấm "Lưu lịch tuần" như cũ (0 lượt đọc/ghi thêm).
  let schedQuickUndo = null; // bản nháp trước lần "Chuyển nhanh" gần nhất, để Hoàn tác
  /** Các tiết của 1 buổi trong bản nháp, kèm trường của TỪNG tiết (Lịch tuần thắng TKB lớp như M.effectivePeriods). */
  function draftSessionCells(d, s) {
    const sess = schedModalDraftDays[String(d)][s];
    if (!sess || M.isNonTeachingType(sess.type)) return [];
    const locs = M.splitLocations(sess.location);
    const one = locs.length === 1 ? locs[0] : '';
    const own = (sess.periods || []).map((x) => (typeof x === 'string' ? x.trim() : ''));
    if (own.some(Boolean)) {
      const ps = sess.periodSchools || [];
      return own.map((maLop, i) => ({ maLop, truong: maLop ? (String(ps[i] || '').trim() || one) : '' }));
    }
    const TTM = window.EduModels.TeachingTimetable;
    const tt = state.timetablesByTeacher[schedModalTeacherCode];
    const cells = (tt && tt.days && tt.days[String(d)] && tt.days[String(d)][s]) || [];
    return cells.map((c) => { const x = TTM ? TTM.cellOf(c) : { maLop: String(c || ''), truong: '' }; return { maLop: x.maLop, truong: x.maLop ? (x.truong || one) : '' }; });
  }
  function draftSessionSchools(d, s) {
    const sess = schedModalDraftDays[String(d)][s];
    if (!sess || M.isNonTeachingType(sess.type)) return [];
    const set = new Set(M.splitLocations(sess.location));
    draftSessionCells(d, s).forEach((c) => { if (c.truong) M.splitLocations(c.truong).forEach((x) => set.add(x)); });
    return [...set];
  }
  const QUICK_TYPES = ['Soạn bài', 'Nghỉ lễ', 'Nghỉ phép', 'WFH', 'Làm việc tại cty'];
  function renderSchedQuick() {
    const box = document.getElementById('schedQuick');
    if (!box || !schedModalDraftDays) return;
    const schools = new Set();
    M.WEEKDAYS.forEach((d) => M.SESSIONS.forEach((s) => draftSessionSchools(d, s).forEach((x) => schools.add(x))));
    const list = [...schools].sort((a, b) => a.localeCompare(b, 'vi'));
    if (!list.length && !schedQuickUndo) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = `
      <span class="sq-label"><i class="fa-solid fa-school" aria-hidden="true"></i> Trường thi / nghỉ?</span>
      ${list.length ? `<label class="sq-field"><span>Trường</span><select id="sqSchool">${list.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></label>
      <label class="sq-field"><span>Ngày</span><select id="sqDay"><option value="">Cả tuần</option>${M.WEEKDAYS.map((d) => `<option value="${d}">${M.WEEKDAY_LABELS[d]}</option>`).join('')}</select></label>
      <label class="sq-field"><span>Chuyển thành</span><select id="sqType">${QUICK_TYPES.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}</select></label>
      <button type="button" class="btn btn-primary btn-sm" id="sqApply">Áp dụng</button>` : ''}
      ${schedQuickUndo ? '<button type="button" class="btn btn-ghost btn-sm" id="sqUndo"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Hoàn tác</button>' : ''}
      <span class="sq-msg" id="sqMsg" aria-live="polite"></span>`;
    box.querySelector('#sqApply')?.addEventListener('click', () => {
      applySchedQuick(box.querySelector('#sqSchool').value, box.querySelector('#sqDay').value, box.querySelector('#sqType').value);
    });
    box.querySelector('#sqUndo')?.addEventListener('click', () => {
      schedModalDraftDays = JSON.parse(schedQuickUndo);
      schedQuickUndo = null;
      renderSchedGrid();
      setSchedQuickMsg('Đã hoàn tác lần chuyển nhanh.');
    });
  }
  function setSchedQuickMsg(msg) { const el = document.getElementById('sqMsg'); if (el) el.textContent = msg; }
  /** Mọi buổi DẠY ở `school` (cả tuần hoặc đúng 1 Thứ) → `type`. Buổi chỉ có trường đó: đổi cả buổi, bỏ hết tiết.
   * Buổi dạy 2 trường: chỉ bỏ các tiết ở trường đó, buổi giữ loại hình + trường còn lại. */
  function applySchedQuick(school, day, type) {
    if (!school || !type) return;
    const before = JSON.stringify(schedModalDraftDays);
    let whole = 0, partial = 0, removed = 0;
    M.WEEKDAYS.filter((d) => !day || String(d) === String(day)).forEach((d) => {
      M.SESSIONS.forEach((s) => {
        const schools = draftSessionSchools(d, s);
        if (!schools.includes(school)) return;
        const sess = schedModalDraftDays[String(d)][s];
        const cells = draftSessionCells(d, s);
        const others = schools.filter((x) => x !== school);
        if (!others.length) {
          removed += cells.filter((c) => c.maLop).length;
          sess.type = type; sess.location = ''; sess.periods = ['', '', '', '', '']; delete sess.periodSchools;
          whole++;
          return;
        }
        const keep = cells.slice(0, M.PERIODS_PER_SESSION).map((c) => (c.maLop && M.splitLocations(c.truong).includes(school) ? { maLop: '', truong: '' } : c));
        removed += cells.filter((c) => c.maLop).length - keep.filter((c) => c.maLop).length;
        while (keep.length < M.PERIODS_PER_SESSION) keep.push({ maLop: '', truong: '' });
        sess.periods = keep.map((c) => c.maLop);
        sess.periodSchools = keep.map((c) => c.truong);
        sess.location = M.joinLocations(others);
        partial++;
      });
    });
    if (!whole && !partial) { setSchedQuickMsg(`Không có buổi dạy nào ở ${school}${day ? ' vào ' + M.WEEKDAY_LABELS[day] : ''}.`); return; }
    schedQuickUndo = before;
    renderSchedGrid();
    setSchedQuickMsg(`Đã chuyển ${whole} buổi sang ${type}${partial ? `, bỏ tiết ở ${school} trong ${partial} buổi dạy 2 trường` : ''} (bớt ${removed} tiết). Bấm "Lưu lịch tuần" để ghi.`);
  }

  /** Dựng bảng sửa: 1 hàng nhãn "Thứ" trên cùng, rồi 2 nhóm (Sáng/Chiều) ×
   * (Loại hình / Địa điểm / Tiết 1-5) — input đọc/ghi trực tiếp vào
   * schedModalDraftDays qua data-attribute, không cần state riêng cho form. */
  function renderSchedGrid() {
    const table = document.getElementById('schedGrid');
    // Số tiết của TỪNG NGÀY ngay dưới nhãn Thứ (tự cập nhật khi gõ) — nhìn là
    // đối chiếu được với thời khoá biểu thật, không phải tự đếm từng ô.
    const dayHeaders = M.WEEKDAYS.map((d) => `<th>${M.WEEKDAY_LABELS[d]}<span class="sched-day-count" id="schedDayCount${d}"></span></th>`).join('');

    function sessionRows(sessionKey, sessionLabel) {
      const typeRow = `<tr class="sched-session-start">
        <td class="sched-buoi-label ${sessionKey}" rowspan="7">${sessionLabel}</td>
        <td class="sched-row-label">Loại hình</td>
        ${M.WEEKDAYS.map((d) => {
          const sess = schedModalDraftDays[String(d)][sessionKey];
          return `<td><select class="sched-type" data-day="${d}" data-session="${sessionKey}" data-field="type">${typeOptionsHtml(sess.type)}</select></td>`;
        }).join('')}
      </tr>`;
      const locRow = `<tr>
        <td class="sched-row-label">Địa điểm</td>
        ${M.WEEKDAYS.map((d) => {
          const sess = schedModalDraftDays[String(d)][sessionKey];
          const off = M.isNonTeachingType(sess.type);
          return `<td><input type="text" class="sched-loc" data-day="${d}" data-session="${sessionKey}" data-field="location" value="${esc(sess.location)}" placeholder="${off ? 'Ghi chú (không bắt buộc)' : 'Tên trường...'}"></td>`;
        }).join('')}
      </tr>`;
      const periodRows = [0, 1, 2, 3, 4].map((pi) => `<tr>
        <td class="sched-row-label">Tiết ${pi + 1}</td>
        ${M.WEEKDAYS.map((d) => {
          const sess = schedModalDraftDays[String(d)][sessionKey];
          return `<td class="sched-period-cell">${periodInputHtml(d, sessionKey, pi, sess)}</td>`;
        }).join('')}
      </tr>`).join('');
      return typeRow + locRow + periodRows;
    }

    table.innerHTML = `
      <colgroup>
        <col class="sched-col-buoi"><col class="sched-col-label">
        ${M.WEEKDAYS.map(() => '<col>').join('')}
      </colgroup>
      <thead><tr><th colspan="2">Buổi</th>${dayHeaders}</tr></thead>
      <tbody>
        ${sessionRows('morning', 'SÁNG')}
        ${sessionRows('afternoon', 'CHIỀU')}
      </tbody>`;

    // Ghi trực tiếp vào draft khi người dùng gõ/chọn (không re-render toàn
    // bảng mỗi keystroke — tránh mất focus/con trỏ trong input).
    table.querySelectorAll('select, input').forEach(bindSchedInput);
    renderSchedQuick();
    renderSchedStatsBar();
  }

  /** Gợi ý ngay trong bảng sửa: số tiết từng ngày, tô ô tiết đã gõ lớp, và báo
   * buổi CÓ gõ lớp nhưng CHƯA chọn "Loại hình" (các tiết đó không được tính vào
   * thống kê/tiết chính — lỗi nhập hay gặp nhất). */
  function paintSchedHints() {
    const table = document.getElementById('schedGrid');
    if (!table || !schedModalDraftDays) return;
    M.WEEKDAYS.forEach((d) => {
      const day = schedModalDraftDays[String(d)] || M.emptyDay();
      let total = 0;
      M.SESSIONS.forEach((s) => {
        const sess = day[s] || M.emptySession();
        const n = (sess.periods || []).filter((p) => (typeof p === 'string' ? p.trim() : !!p)).length;
        total += n;
        const sel = table.querySelector(`select.sched-type[data-day="${d}"][data-session="${s}"]`);
        if (sel) {
          const missing = n > 0 && !sess.type;
          sel.classList.toggle('is-missing', missing);
          sel.title = missing ? `Đã gõ ${n} tiết nhưng chưa chọn loại hình — chưa được tính vào thống kê` : '';
        }
      });
      const badge = document.getElementById(`schedDayCount${d}`);
      if (badge) badge.textContent = total ? `${total} tiết` : '';
    });
    table.querySelectorAll('input.sched-period').forEach((el) => el.classList.toggle('has-value', !!el.value.trim()));
  }

  function renderSchedStatsBar() {
    paintSchedHints();
    const stats = M.computeWeekStats(schedModalDraftDays);
    document.getElementById('schedStatsBar').innerHTML = `
      <div class="import-stat ok"><b>${stats.schoolsMain}</b><span>Trường dạy chính</span></div>
      <div class="import-stat ok"><b>${stats.periodsMain}</b><span>Tiết dạy chính</span></div>
      <div class="import-stat"><b>${stats.schoolsSub}</b><span>Trường dạy trám</span></div>
      <div class="import-stat"><b>${stats.periodsSub}</b><span>Tiết dạy trám</span></div>
      <div class="import-stat"><b>${stats.periodsReview}</b><span>Tiết ôn thi (TT/Online)</span></div>
      <div class="import-stat"><b>${stats.sessionsPrep}</b><span>Buổi soạn bài</span></div>
      <div class="import-stat"><b>${stats.sessionsOffice}</b><span>Buổi làm tại cty</span></div>
      <div class="import-stat"><b>${stats.sessionsMentor}</b><span>Lần trợ giảng/dự giảng</span></div>
      <div class="import-stat stat-leave"><b>${stats.sessionsLeave}</b><span>Buổi nghỉ phép</span></div>
      <div class="import-stat stat-holiday"><b>${stats.sessionsHoliday}</b><span>Buổi nghỉ lễ</span></div>`;
  }

  document.getElementById('schedModalSaveBtn').addEventListener('click', async () => {
    if (!schedModalTeacherCode || !state.currentWeekKey) return;
    if (sameAsSaved(schedModalTeacherCode, schedModalDraftDays)) { toast('Không có thay đổi nào để lưu'); closeSchedModal(); return; }
    const t = state.teachers.find((x) => x.id === schedModalTeacherCode);
    const week = state.weeks.find((w) => w.id === state.currentWeekKey);
    const docId = M.scheduleDocId(schedModalTeacherCode, state.currentWeekKey);
    const btn = document.getElementById('schedModalSaveBtn');
    if (btn.disabled) return; // Ctrl+S liên tiếp khi đang lưu
    btn.disabled = true;
    const code = schedModalTeacherCode;
    const weekKey = state.currentWeekKey;
    const draft = schedModalDraftDays;
    // Buổi không dạy (Soạn bài, Nghỉ lễ…) không giữ mã lớp nào — dữ liệu lưu luôn sạch, mọi trang đọc ra đều trống.
    M.clearNonTeachingPeriods(draft);
    try {
      // Đọc đúng doc này trước khi ghi (1 lượt — thay lượt đọc lại SAU khi ghi trước đây): 2 người cùng sửa lịch 1 giáo
      // viên thì người lưu sau từng ghi đè mất phần của người trước mà không ai biết.
      const server = await window.EduRepositories.teachingSchedule.getById(docId);
      // So không phụ thuộc thứ tự trường (Firestore và Google Sheet trả về thứ tự khác nhau → từng báo nhầm)
      const opened = stableJson(schedModalSavedJson ? JSON.parse(schedModalSavedJson) : M.emptyDays());
      const serverJson = stableJson((server && server.days) || M.emptyDays());
      if (serverJson !== opened && serverJson !== stableJson(draft)) {
        if (!window.confirm(`Lịch tuần này của ${t ? t.name : code} vừa được sửa ở máy khác sau khi bạn mở.\n\n` +
          'OK = vẫn lưu bản của bạn (ghi đè bản kia)\nHuỷ = giữ bản kia, đóng hộp sửa và xem lại')) {
          if (server && weekKey === state.currentWeekKey) state.schedulesByTeacher[code] = server;
          closeSchedModal();
          renderWeeklyTab();
          putWeekCache(weekKey);
          return;
        }
      }
      const row = {
        teacherCode: code,
        teacherName: t ? t.name : '',
        weekKey,
        weekLabel: week ? week.label || week.id : '',
        days: draft,
      };
      await window.EduRepositories.teachingSchedule.upsert(docId, Object.assign({}, row, { updatedAt: window.EduModels.SERVER_TIME }));
      toast('Đã lưu lịch tuần');
      // Lịch dạy & điểm danh cùng máy: bỏ bản tuần này để lần mở sau đọc lại (lớp từng tiết còn cần TKB lớp)
      if (window.EduSoLopTkb && window.EduSoLopTkb.remember) window.EduSoLopTkb.remember(code, undefined, weekKey);
      // TKB lớp đọc lịch tuần qua bản đệm 'doc:schedule:<id>' → ghi đè bằng bản vừa lưu (0 lượt đọc), lưới đang mở nạp lại khi quay về tab
      if (window.EduScheduleReadCache) window.EduScheduleReadCache.put('doc:schedule:' + docId, { v: Object.assign({ id: docId }, row) });
      if (window.EduTeachingTimetableView && window.EduTeachingTimetableView.markStale) window.EduTeachingTimetableView.markStale(code, weekKey);
      if (schedModalTeacherCode === code) closeSchedModal();
      // Đã biết chắc nội dung vừa ghi → sửa thẳng bảng + bản đệm tuần, không đọc lại (trước: 1 lượt đọc + cả tuần
      // đó đọc thẳng máy chủ tới khi đóng tab). Người dùng đã đổi sang tuần khác lúc đang lưu: không đụng bảng tuần mới.
      if (weekKey === state.currentWeekKey) {
        state.schedulesByTeacher[code] = Object.assign({ id: docId }, (server || {}), row);
        renderWeeklyTab();
        putWeekCache(weekKey);
      }
    } catch (err) {
      toast(friendlyError(err));
    } finally {
      btn.disabled = false;
    }
  });
  /** Ghi bản đệm "lịch cả đội của tuần" từ dữ liệu đang hiện (đúng với máy chủ ngay sau khi lưu). */
  function putWeekCache(weekKey) {
    const RC = window.EduScheduleReadCache;
    if (!RC || !RC.put || weekKey !== state.currentWeekKey) return;
    RC.put('schedule:' + weekKey, Object.values(state.schedulesByTeacher))
      .catch((err) => console.warn('[Lịch giảng dạy] Không lưu được bản đệm tuần:', err.message));
  }

  // ============================================================
  // TỰ ĐỘNG HOÁ: "Tuần mới" — tạo tuần kế tiếp trong 1 bước, có thể tự
  // SAO CHÉP lịch từ 1 tuần đã có sang tuần mới (giáo viên dạy lặp lại lịch
  // theo tuần chỉ cần sửa phần thay đổi thay vì nhập lại từ đầu/qua Excel).
  // ============================================================
  /** preset: Thứ 2 'YYYY-MM-DD' (từ thanh nhắc tuần mới) → điền sẵn ngày, nhãn, chép từ tuần liền trước. */
  function openNewWeekModal(preset) {
    const dateInput = document.getElementById('f-week-date');
    const labelInput = document.getElementById('f-week-label');
    const cloneSel = document.getElementById('f-week-clone');
    const mon = typeof preset === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(preset) ? preset : '';
    dateInput.value = mon;
    labelInput.value = mon ? M.labelFromMonday(mon) : '';
    // Mặc định chọn tuần đang xem — trường hợp phổ biến nhất là "nhân bản
    // tuần vừa xong sang tuần kế tiếp".
    const src = mon ? ((weekBefore(mon) || {}).id || '') : (state.currentWeekKey || '');
    M.fillWeekSelect(cloneSel, state.weeks, src, { head: '<option value="">-- Để trống, không sao chép --</option>' });
    document.getElementById('newWeekModalOverlay').classList.add('show');
  }
  function closeNewWeekModal() {
    document.getElementById('newWeekModalOverlay').classList.remove('show');
  }
  document.getElementById('newWeekBtn').addEventListener('click', openNewWeekModal);
  document.getElementById('newWeekCloseBtn').addEventListener('click', closeNewWeekModal);
  document.getElementById('newWeekCancelBtn').addEventListener('click', closeNewWeekModal);
  document.getElementById('newWeekModalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'newWeekModalOverlay') closeNewWeekModal();
  });
  // Gợi ý nhãn hiển thị tự động ngay khi chọn ngày, người dùng vẫn sửa tay được.
  document.getElementById('f-week-date').addEventListener('change', (e) => {
    const labelInput = document.getElementById('f-week-label');
    if (!labelInput.value.trim() && e.target.value) labelInput.value = M.labelFromMonday(e.target.value);
  });

  document.getElementById('newWeekConfirmBtn').addEventListener('click', async () => {
    const weekKey = document.getElementById('f-week-date').value;
    const label = document.getElementById('f-week-label').value.trim();
    const cloneFrom = document.getElementById('f-week-clone').value;
    if (!weekKey) { toast('Chọn ngày Thứ 2 đầu tuần.'); return; }
    if (state.weeks.some((w) => w.id === weekKey)) { toast('Tuần này đã tồn tại — chọn ngày khác hoặc sửa trực tiếp ở tuần đó.'); return; }

    const btn = document.getElementById('newWeekConfirmBtn');
    btn.disabled = true;
    try {
      const weekLabel = label || M.labelFromMonday(weekKey);
      await window.EduRepositories.teachingWeek.createWithId(weekKey, M.buildWeek({ label: weekLabel }));

      let clonedCount = 0;
      if (cloneFrom) {
        const sourceRows = await window.EduRepositories.teachingSchedule.listByWeek(cloneFrom);
        if (sourceRows.length) {
          const repo = window.EduRepositories.teachingSchedule;
          clonedCount = await window.EduBaseRepository.commitBatch(sourceRows.map((row) => ({
            repo, id: M.scheduleDocId(row.teacherCode, weekKey),
            data: { teacherCode: row.teacherCode, teacherName: row.teacherName, weekKey, weekLabel, days: row.days, updatedAt: window.EduModels.SERVER_TIME },
          })));
        }
      }

      toast(`Đã tạo tuần "${weekLabel}"${clonedCount ? ` (đã sao chép lịch của ${clonedCount} giáo viên)` : ''}`);
      closeNewWeekModal();
      state.currentWeekKey = weekKey;
      await loadEverything();
    } catch (err) {
      toast(friendlyError(err));
    } finally {
      btn.disabled = false;
    }
  });

  // ============================================================
  // NHẬP TỪ EXCEL — đọc TOÀN BỘ sheet tuần trong file, mỗi sheet là 1
  // tuần đúng cấu trúc file gốc "LỊCH GIẢNG DẠY TEAM GVTH...xlsx":
  //   Hàng tiêu đề chứa "MÃ NV" → xác định cột A-D (mã/tên/sđt/địa chỉ)
  //   và 6 cột Thứ2..Thứ7 (cách nhau 2 cột: G,I,K,M,O,Q = idx 6,8,10,12,14,16).
  //   Mỗi giáo viên chiếm khối 14 dòng liên tiếp ngay sau hàng tiêu đề:
  //     dòng 0: loại hình (SÁNG) | dòng 1: địa điểm (SÁNG)
  //     dòng 2-6: tiết 1-5 (SÁNG)
  //     dòng 7: loại hình (CHIỀU) | dòng 8: địa điểm (CHIỀU)
  //     dòng 9-13: tiết 1-5 (CHIỀU)
  //   CỘT PHỤ (H,J,L,N,P,R = ngay bên phải mỗi cột Thứ, idx+1) — buổi nào
  //   giáo viên dạy ở 2 TRƯỜNG khác nhau trong cùng buổi (vd Chiều Thứ Tư
  //   nửa buổi ở trường A, nửa buổi ở trường B) thì người nhập lịch ghi
  //   TRƯỜNG THỨ 2 + các tiết tương ứng ngay cột phụ này, cùng khối 14
  //   dòng, giống hệt cột chính (xem banner Excel người dùng cung cấp,
  //   cột L cạnh cột K/Thứ 4 của cô Huỳnh Ngọc Tuyết). Trước đây
  //   WEEKDAY_COL_IDX chỉ trỏ vào cột CHÍNH nên toàn bộ dữ liệu cột phụ bị
  //   ĐỌC SÓT khi nhập — mergeSecondarySchoolColumn() bên dưới gộp lại,
  //   ghép `location` thành "Trường A + Trường B" bằng M.joinLocations()
  //   (cùng quy ước với syncScheduleLocationsFromTimetable() ở
  //   teaching-timetable.js) để thống kê/hỗ trợ xăng xe tính đúng 2 trường.
  // ============================================================
  const WEEKDAY_COL_IDX = [6, 8, 10, 12, 14, 16]; // 0-based, ứng với Thứ2..Thứ7
  const BLOCK_ROWS = 14;

  /** Gộp session cột phụ (2 trường/buổi) vào session cột chính đã đọc được
   * — `location` ghép bằng M.joinLocations() (bỏ trùng), `type` giữ của
   * cột chính (chỉ lấy của cột phụ khi cột chính bỏ trống loại hình),
   * `periods[i]` ưu tiên giá trị cột chính, chỉ lấy của cột phụ khi đúng
   * tiết đó cột chính đang trống (đúng tình huống thực tế: 1 buổi nhưng
   * mỗi trường dạy các tiết khác nhau, không tiết nào trùng cả 2 trường).
   * `periodSchools[i]` = ĐÚNG trường của riêng tiết i (cột nào có mã lớp ở
   * tiết đó thì lấy trường của cột đó) — field `location` gộp
   * ("Trường A + Trường B") không đủ để biết tiết nào ở trường nào, nên
   * giữ thêm mảng này để tab "TKB lớp" tự điền ĐÚNG "Trường" cho từng
   * tiết khi auto-fill (xem applyScheduleAutoFill() ở teaching-timetable.js
   * — trước đây chỉ có `location` gộp nên KHÔNG tự điền được, để trống
   * "Trường" ở mọi tiết của buổi 2-trường, đúng lỗi người dùng gặp: tiết
   * 4 chiều Thứ 4 hiện mã lớp nhưng thiếu tên trường). */
  function mergeSecondarySchoolColumn(primary, secondary) {
    const hasSecondary = secondary.type || secondary.location || secondary.periods.some(Boolean);
    if (!hasSecondary) return primary;
    const schools = [];
    M.splitLocations(primary.location).forEach((s) => { if (!schools.includes(s)) schools.push(s); });
    M.splitLocations(secondary.location).forEach((s) => { if (!schools.includes(s)) schools.push(s); });
    return {
      type: primary.type || secondary.type,
      location: M.joinLocations(schools),
      periods: primary.periods.map((p, i) => p || secondary.periods[i] || ''),
      periodSchools: primary.periods.map((p, i) => (p ? primary.location : (secondary.periods[i] ? secondary.location : ''))),
    };
  }

  function computeWeekKeyFromLabel(label, fallbackSheetName) {
    // Tuần vắt qua năm ("28.12 - 2.1.2027") → Thứ 2 thuộc năm trước (xem M.weekKeyFromLabel)
    const k = M.weekKeyFromLabel(label);
    if (k) return k;
    // Không đọc được ngày từ nhãn → dùng chính tên sheet làm khoá tạm (vẫn
    // nhập được, chỉ là không tự sắp đúng thứ tự thời gian trong dropdown).
    return 'sheet-' + String(fallbackSheetName || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }

  function parseWorkbookSheet(rows, sheetName) {
    let headerRowIdx = -1;
    for (let r = 0; r < rows.length; r++) {
      if ((rows[r] || []).some((cell) => String(cell ?? '').trim() === 'MÃ NV')) { headerRowIdx = r; break; }
    }
    // Không tìm thấy hàng tiêu đề "MÃ NV" — KHÔNG hẳn là lỗi, sheet mẫu/ghi
    // chú/hướng dẫn kèm trong file gốc cũng rơi vào đây. reason:'no-header'
    // để modal xác nhận hiện rõ TÊN + LÝ DO thay vì chỉ 1 con số như trước
    // (không biết "7 Sheet bỏ qua" là sheet nào/vì sao).
    if (headerRowIdx === -1) return { reason: 'no-header' };

    let weekLabel = '';
    for (let r = 0; r < headerRowIdx && !weekLabel; r++) {
      for (const cell of rows[r] || []) {
        const s = String(cell ?? '');
        if (/tuần/i.test(s)) { weekLabel = s.replace(/^.*?tuần\s*/i, '').trim(); break; }
      }
    }
    if (!weekLabel) weekLabel = sheetName;
    const weekKey = computeWeekKeyFromLabel(weekLabel, sheetName);

    const byLabels = parseTeacherBlocksByLabels(rows, headerRowIdx);
    const teachers = byLabels || parseTeacherBlocksFixedStride(rows, headerRowIdx);

    // Có hàng "MÃ NV" nhưng không đọc được giáo viên nào — khác hẳn
    // 'no-header' (đây LÀ sheet lịch tuần thật, chỉ là cấu trúc khối 14
    // dòng/cột G,I,K,M,O,Q không khớp, vd sai dòng/thiếu cột) — đáng để
    // người nhập kiểm tra lại file, không nên im lặng bỏ qua như nhau.
    return { weekKey, weekLabel, teachers, reason: teachers.length ? null : 'no-teachers' };
  }

  /** Đọc 1 buổi (cột chính + cột phụ) của 1 ngày từ các dòng đã xác định. */
  function readDaySession(rows, typeRow, locRow, periodRows, col) {
    const cell = (r, c) => (r < 0 ? '' : String(((rows[r] || [])[c]) ?? '').trim());
    const read = (c) => ({
      type: cell(typeRow, c), location: cell(locRow, c),
      periods: periodRows.map((rr) => cell(rr, c)),
    });
    return mergeSecondarySchoolColumn(read(col), read(col + 1));
  }

  /** Đọc khối giáo viên DỰA THEO NHÃN ở cột "BUỔI" ("Chọn loại hình phụ
   * trách" / "Địa điểm giảng dạy" / "SÁNG" / "CHIỀU") và số tiết 1-5 ở cột
   * "TIẾT", thay vì nhảy cứng 14 dòng/GV. Lý do: người nhập lịch hay lỡ
   * chèn thêm 1 dòng trống trong khối 1 GV (sheet "09.11-14.11.2026": khối
   * HCM0177 dài 15 dòng) → bộ đọc 14 dòng lệch nhịp, gặp 2 khối "trống"
   * liên tiếp và DỪNG, bỏ sót toàn bộ GV phía sau (lịch tuần đó trống
   * trơn dù đã nhập file). Cũng chịu được mã NV bị lệch xuống dòng dưới
   * trong ô gộp cột A (sheet "5.10-10.10.2026", HCM0092). Trả null nếu sheet
   * không có nhãn nào → dùng cách đọc 14 dòng cũ. */
  function parseTeacherBlocksByLabels(rows, headerRowIdx) {
    const norm = (v) => String(v ?? '').normalize('NFC').trim().toLowerCase();
    const header = rows[headerRowIdx] || [];
    const findCol = (label, fallback) => {
      const i = header.findIndex((c) => norm(c) === label);
      return i === -1 ? fallback : i;
    };
    const labelCol = findCol('buổi', 4);
    const periodCol = findCol('tiết', 5);
    const lab = (r) => norm((rows[r] || [])[labelCol]);
    const isTypeRow = (r) => lab(r).includes('loại hình');

    // Mỗi buổi bắt đầu bằng 1 dòng "Chọn loại hình phụ trách".
    const sessions = [];
    for (let r = headerRowIdx + 1; r < rows.length; r++) {
      if (!isTypeRow(r)) continue;
      let end = r + 1;
      while (end < rows.length && !isTypeRow(end)) end++;
      let locRow = -1;
      let markerRow = -1;
      let kind = '';
      for (let k = r + 1; k < end && k <= r + 6; k++) {
        const s = lab(k);
        if (locRow === -1 && s.startsWith('địa điểm')) locRow = k;
        if (!kind && (s === 'sáng' || s === 'chiều')) { kind = s === 'sáng' ? 'morning' : 'afternoon'; markerRow = k; }
      }
      if (!kind) continue;
      // Tiết 1-5: tìm dòng có số tiết tương ứng ở cột "TIẾT" (bỏ qua dòng
      // trống chèn giữa); không thấy thì lấy dòng kế tiếp như cấu trúc gốc.
      const periodRows = [];
      let next = markerRow;
      for (let p = 1; p <= 5; p++) {
        let found = -1;
        for (let k = next; k < end && k <= next + 3; k++) {
          if (norm((rows[k] || [])[periodCol]) === String(p)) { found = k; break; }
        }
        const rowIdx = found !== -1 ? found : (next < end ? next : -1);
        periodRows.push(rowIdx);
        next = rowIdx === -1 ? end : rowIdx + 1;
      }
      sessions.push({ start: r, end, kind, typeRow: r, locRow, periodRows });
    }
    if (!sessions.length) return null;

    // Ghép buổi thành khối GV: mỗi buổi Sáng mở 1 khối mới, buổi Chiều gắn vào khối đang mở.
    const blocks = [];
    sessions.forEach((s) => {
      if (s.kind === 'morning' || !blocks.length || blocks[blocks.length - 1].afternoon) {
        blocks.push({ start: s.start, end: s.end, morning: s.kind === 'morning' ? s : null, afternoon: s.kind === 'afternoon' ? s : null });
      } else {
        const b = blocks[blocks.length - 1];
        b.afternoon = s;
        b.end = s.end;
      }
    });

    const teachers = [];
    blocks.forEach((b) => {
      let infoRow = -1;
      for (let k = b.start; k < b.end; k++) {
        if (String(((rows[k] || [])[0]) ?? '').trim()) { infoRow = k; break; }
      }
      if (infoRow === -1) return; // khối trống (chưa điền GV) — bỏ qua như trước
      const info = (c) => String(((rows[infoRow] || [])[c]) ?? '').trim();
      const days = {};
      WEEKDAY_COL_IDX.forEach((col, wi) => {
        const read = (s) => (s
          ? readDaySession(rows, s.typeRow, s.locRow, s.periodRows, col)
          : readDaySession(rows, -1, -1, [-1, -1, -1, -1, -1], col));
        days[String(wi + 2)] = { morning: read(b.morning), afternoon: read(b.afternoon) };
      });
      teachers.push({ code: info(0), name: info(1), phone: info(2), address: info(3), days });
    });
    return teachers;
  }

  /** Cách đọc cũ: khối cố định 14 dòng/GV ngay sau hàng "MÃ NV" (dự phòng
   * cho file không có nhãn ở cột "BUỔI"). */
  function parseTeacherBlocksFixedStride(rows, headerRowIdx) {
    const teachers = [];
    let r = headerRowIdx + 1;
    let consecutiveEmpty = 0;
    while (r + BLOCK_ROWS <= rows.length && consecutiveEmpty < 2) {
      const block = rows.slice(r, r + BLOCK_ROWS);
      const code = String(block[0][0] ?? '').trim();
      const name = String(block[0][1] ?? '').trim();
      if (!code) { consecutiveEmpty++; r += BLOCK_ROWS; continue; }
      consecutiveEmpty = 0;
      const phone = String(block[0][2] ?? '').trim();
      const address = String(block[0][3] ?? '').trim();

      const days = {};
      WEEKDAY_COL_IDX.forEach((col, wi) => {
        const weekday = wi + 2;
        const cell = (row, c) => String((rows[0] && block[row] && block[row][c]) ?? '').trim();
        const readSession = (typeRow, locRow, periodRows, c) => ({
          type: cell(typeRow, c), location: cell(locRow, c),
          periods: periodRows.map((rr) => cell(rr, c)),
        });
        const morningPrimary = readSession(0, 1, [2, 3, 4, 5, 6], col);
        const morningSecondary = readSession(0, 1, [2, 3, 4, 5, 6], col + 1);
        const afternoonPrimary = readSession(7, 8, [9, 10, 11, 12, 13], col);
        const afternoonSecondary = readSession(7, 8, [9, 10, 11, 12, 13], col + 1);
        days[String(weekday)] = {
          morning: mergeSecondarySchoolColumn(morningPrimary, morningSecondary),
          afternoon: mergeSecondarySchoolColumn(afternoonPrimary, afternoonSecondary),
        };
      });

      teachers.push({ code, name, phone, address, days });
      r += BLOCK_ROWS;
    }
    return teachers;
  }

  /** Parse 1 workbook (ArrayBuffer) thành { weeks, skippedSheets } và mở
   * modal xác nhận nhập — dùng CHUNG cho cả 2 nguồn: chọn file .xlsx thủ
   * công (importExcelInput) và tải trực tiếp từ SharePoint
   * (syncSharePointBtn, xem js/services/sharepoint-sync.js) để không lặp
   * lại logic đọc/parse Excel. Bước này KHÔNG đọc Firestore — chỉ đọc khi
   * bấm "Nhập dữ liệu", và chỉ đúng các tuần được tick. */
  function readWorkbookWeeks(arrayBuffer) {
    if (!window.XLSX) throw new Error('Chưa tải được thư viện đọc Excel, kiểm tra mạng rồi thử lại.');
    const workbook = XLSX.read(arrayBuffer, { type: 'array', cellStyles: false, cellHTML: false, cellFormula: false });
    const weeks = [];
    const skippedSheets = [];
    workbook.SheetNames.forEach((sheetName) => {
      const ws = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      const parsed = parseWorkbookSheet(rows, sheetName);
      if (parsed && parsed.teachers && parsed.teachers.length) weeks.push(parsed);
      else skippedSheets.push({ name: sheetName, reason: (parsed && parsed.reason) || 'no-header' });
    });
    return { weeks, skippedSheets };
  }
  /** 2 sheet cùng 1 tuần (vd sheet chép tay) → giữ sheet ĐỨNG SAU trong file. Xếp theo thời gian. */
  function uniqueWeeksOf(weeks) {
    const byKey = new Map();
    weeks.forEach((w) => byKey.set(w.weekKey, w));
    return [...byKey.values()].sort((a, b) => (a.weekKey < b.weekKey ? -1 : a.weekKey > b.weekKey ? 1 : 0));
  }
  function parseWorkbookArrayBufferAndOpenImport(arrayBuffer) {
    const { weeks, skippedSheets } = readWorkbookWeeks(arrayBuffer);
    if (!weeks.length) { toast('Không tìm thấy sheet lịch tuần hợp lệ nào trong file (thiếu cột "MÃ NV").'); return; }

    if (isSelfImport()) {
      if (!state.myTeacherCode) { toast('Tài khoản chưa được Admin liên kết mã NV — chưa nhập lịch được.'); return; }
      const knownWeekKeys = new Set(state.weeks.map((w) => w.id));
      const mine = [];
      weeks.forEach((w) => {
        const own = w.teachers.filter((t) => t.code === state.myTeacherCode);
        if (!own.length) return; // sheet không có khối của mình: bỏ qua, khỏi liệt kê
        // Tuần chưa có trên hệ thống mà nhãn không đọc ra ngày (khoá "sheet-…") → firestore.rules
        // chỉ cho giáo viên tạo tuần có mã dạng ngày thứ Hai "YYYY-MM-DD".
        if (!knownWeekKeys.has(w.weekKey) && !/^\d{4}-\d{2}-\d{2}$/.test(w.weekKey)) {
          skippedSheets.push({ name: w.weekLabel || w.weekKey, reason: 'bad-week-label' });
          return;
        }
        mine.push(Object.assign({}, w, { teachers: own }));
      });
      if (!mine.length) {
        toast(`Không thấy mã NV "${state.myTeacherCode}" trong file — kiểm tra cột MÃ NV hoặc nhờ Admin nhập giúp.`);
        return;
      }
      weeks.length = 0;
      weeks.push(...mine);
    }

    const uniqueWeeks = uniqueWeeksOf(weeks);

    // Mặc định CHỈ tick tuần chưa có trên hệ thống + tuần hiện tại/tương
    // lai — tuần cũ đã nhập rồi thường không đổi, đọc/ghi lại chỉ tốn
    // lượt Firestore. Muốn cập nhật tuần cũ thì tick thêm.
    const knownWeekKeys = new Set(state.weeks.map((w) => w.id));
    const todayKey = M.todayWeekKey();
    const selected = new Set(uniqueWeeks
      .filter((w) => !knownWeekKeys.has(w.weekKey) || w.weekKey >= todayKey)
      .map((w) => w.weekKey));
    if (!selected.size) selected.add(uniqueWeeks[uniqueWeeks.length - 1].weekKey);

    pendingImport = { weeks: uniqueWeeks, skippedSheets, selected, existingByWeek: new Map(), plan: null };
    renderImportPreview();
    document.getElementById('importModalOverlay').classList.add('show');
  }

  const IMPORT_REASON_LABEL = {
    'no-header': 'không có hàng "MÃ NV" (sheet mẫu/hướng dẫn)',
    'no-teachers': 'có hàng "MÃ NV" nhưng không đọc được giáo viên nào — kiểm tra lại cấu trúc (khối 14 dòng/GV, 6 cột Thứ 2-7 cách nhau 2 cột)',
    'bad-week-label': 'tuần chưa có trên hệ thống và nhãn tuần không ghi ngày (vd "7.9 - 12.9.2026") — nhờ Admin tạo tuần trước',
  };

  /** Giáo viên nhập Excel = chỉ ĐÚNG lịch của mình (firestore.rules: lịch/TKB lớp có teacherCode
   * của chính mình, tạo tuần mới có mã ngày). Rẻ hơn hẳn bản Admin: so với dữ liệu hiện có bằng
   * getById ĐÚNG 2 document/tuần (lịch + TKB lớp của mình) thay vì đọc lịch cả đội của tuần đó. */
  function isSelfImport() { return isTeacherRole(); }

  function renderImportPreview() {
    const imp = pendingImport;
    const knownWeekKeys = new Set(state.weeks.map((w) => w.id));
    const teacherCount = new Set(imp.weeks.flatMap((w) => w.teachers.map((t) => t.code))).size;
    document.getElementById('importSummary').classList.remove('force-hide');
    const selfHint = document.getElementById('importSelfHint');
    if (selfHint) {
      selfHint.hidden = !isSelfImport();
      if (isSelfImport()) selfHint.innerHTML = `Chỉ nhập lịch của <b>mã NV ${esc(state.myTeacherCode)}</b> — giáo viên khác trong file được bỏ qua. `
        + 'Mỗi tuần chỉ tốn 2 lượt đọc để so sánh, và chỉ ghi tuần thực sự thay đổi.';
    }
    document.getElementById('importWeekCount').textContent = imp.weeks.length;
    document.getElementById('importTeacherCount').textContent = teacherCount;

    // Sheet bỏ qua: gọn trong <details>; chỉ tự mở khi có sheet lỗi cấu
    // trúc thật ('no-teachers') — sheet mẫu/hướng dẫn không cần làm phiền.
    const skipped = imp.skippedSheets;
    const details = document.getElementById('importSkippedDetails');
    details.hidden = skipped.length === 0;
    details.open = skipped.some((s) => s.reason === 'no-teachers');
    document.getElementById('importSkippedCount').textContent = skipped.length;
    document.getElementById('importSkippedList').innerHTML = skipped.map((s) =>
      `<li class="${s.reason === 'no-teachers' ? 'is-error' : ''}"><b>${esc(s.name)}</b> — ${esc(IMPORT_REASON_LABEL[s.reason] || s.reason)}</li>`
    ).join('');

    document.getElementById('importWeekPicker').hidden = false;
    document.getElementById('importWeekList').innerHTML = imp.weeks.map((w) => {
      const isNew = !knownWeekKeys.has(w.weekKey);
      return `<label class="import-week-item">
        <input type="checkbox" data-week="${esc(w.weekKey)}" ${imp.selected.has(w.weekKey) ? 'checked' : ''}>
        <span class="import-week-label">${esc(w.weekLabel)}</span>
        <span class="import-week-meta">${w.teachers.length} GV</span>
        <span class="import-week-badge ${isNew ? 'is-new' : ''}">${isNew ? 'Mới' : 'Đã có'}</span>
      </label>`;
    }).join('');
    resetImportPlan();
  }

  /** Đổi lựa chọn tuần → bỏ kế hoạch cũ (dữ liệu hiện có đã đọc vẫn giữ
   * trong existingByWeek, tick lại tuần đó không đọc lại lần nữa). */
  function resetImportPlan() {
    if (!pendingImport) return;
    pendingImport.plan = null;
    document.getElementById('importPlanSummary').classList.add('force-hide');
    document.getElementById('importConflictBox').hidden = true;
    document.getElementById('importOverrideChk').checked = false;
    const btn = document.getElementById('importConfirmBtn');
    const n = pendingImport.selected.size;
    btn.disabled = n === 0;
    btn.textContent = n ? `Nhập ${n} tuần` : 'Chưa chọn tuần nào';
  }

  document.getElementById('importWeekList').addEventListener('change', (e) => {
    const cb = e.target.closest('input[data-week]');
    if (!cb || !pendingImport) return;
    if (cb.checked) pendingImport.selected.add(cb.dataset.week);
    else pendingImport.selected.delete(cb.dataset.week);
    resetImportPlan();
  });
  document.querySelectorAll('[data-import-select]').forEach((b) => b.addEventListener('click', () => {
    if (!pendingImport) return;
    const mode = b.dataset.importSelect;
    const knownWeekKeys = new Set(state.weeks.map((w) => w.id));
    const todayKey = M.todayWeekKey();
    pendingImport.selected = new Set(pendingImport.weeks
      .filter((w) => mode === 'all' || (mode === 'recent' && (!knownWeekKeys.has(w.weekKey) || w.weekKey >= todayKey)))
      .map((w) => w.weekKey));
    renderImportPreview();
  }));

  document.getElementById('importExcelBtn').addEventListener('click', () => document.getElementById('importExcelInput').click());
  document.getElementById('importExcelInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!window.XLSX) { toast('Chưa tải được thư viện đọc Excel, kiểm tra mạng rồi thử lại.'); return; }
    const reader = new FileReader();
    reader.onerror = () => toast('Không đọc được file, thử lại.');
    reader.onload = (ev) => {
      try {
        parseWorkbookArrayBufferAndOpenImport(ev.target.result);
      } catch (err) {
        toast((window.eduErrorText ? eduErrorText(err) : err.message));
      }
    };
    reader.readAsArrayBuffer(file);
  });

  // Đồng bộ trực tiếp từ file Excel trên SharePoint (không cần tải về máy
  // rồi upload lại thủ công) — đăng nhập Microsoft ngay trên trình duyệt
  // qua MSAL.js, xem js/services/sharepoint-sync.js để biết cách cấu hình.
  const syncSharePointBtn = document.getElementById('syncSharePointBtn');
  if (syncSharePointBtn) {
    syncSharePointBtn.addEventListener('click', async () => {
      if (!window.EduSharePointSync) { toast('Chưa tải được module đồng bộ SharePoint.'); return; }
      syncSharePointBtn.disabled = true;
      const originalText = syncSharePointBtn.textContent;
      syncSharePointBtn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang tải từ SharePoint...';
      try {
        const arrayBuffer = await window.EduSharePointSync.fetchLatestWorkbookArrayBuffer();
        parseWorkbookArrayBufferAndOpenImport(arrayBuffer);
      } catch (err) {
        toast((window.eduErrorText ? eduErrorText(err) : err.message));
      } finally {
        syncSharePointBtn.disabled = false;
        syncSharePointBtn.textContent = originalText;
      }
    });
  }


  function closeImportModal() {
    document.getElementById('importModalOverlay').classList.remove('show');
    document.getElementById('importSummary').classList.add('force-hide');
    document.getElementById('importSkippedDetails').hidden = true;
    document.getElementById('importWeekPicker').hidden = true;
    document.getElementById('importPlanSummary').classList.add('force-hide');
    document.getElementById('importConflictBox').hidden = true;
    document.getElementById('importOverrideChk').checked = false;
    const btn = document.getElementById('importConfirmBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Nhập dữ liệu';
    pendingImport = null;
  }
  document.getElementById('importModalCloseBtn').addEventListener('click', closeImportModal);
  document.getElementById('importCancelBtn').addEventListener('click', closeImportModal);
  document.getElementById('importModalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'importModalOverlay') closeImportModal();
  });

  /** Dựng 5 ô-tiết {maLop,truong} (đúng schema TeachingTimetable Cell) cho
   * 1 buổi, từ ĐÚNG session đã đọc ở "Lịch tuần" (periods[] + periodSchools[]
   * nếu buổi đó dạy 2 trường, xem mergeSecondarySchoolColumn()) — dùng để tự
   * điền tab "TKB lớp" NGAY LÚC NHẬP EXCEL, khỏi phải mở riêng tab đó rồi
   * bấm Lưu thêm 1 lần nữa mới ra đúng "Trường" từng tiết. */
  function sessionToTimetableCells(sess) {
    const periods = sess.periods || [];
    const periodSchools = sess.periodSchools || [];
    return [0, 1, 2, 3, 4].map((i) => {
      const maLop = typeof periods[i] === 'string' ? periods[i].trim() : '';
      if (!maLop) return { maLop: '', truong: '' };
      const truong = (periodSchools[i] || sess.location || '').trim();
      return { maLop, truong };
    });
  }

  /** JSON với khoá đã sắp xếp — so sánh 2 object theo NỘI DUNG, không phụ
   * thuộc thứ tự field Firestore trả về. */
  function stableJson(v) {
    if (Array.isArray(v)) return '[' + v.map(stableJson).join(',') + ']';
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stableJson(v[k])).join(',') + '}';
    }
    return JSON.stringify(v === undefined ? null : v);
  }

  /** Đọc dữ liệu HIỆN CÓ (Lịch tuần + TKB lớp) của các tuần đã tick — mỗi
   * tuần đúng 2 query theo weekKey, tuần chưa có trên hệ thống thì không
   * đọc gì. Tuần đã đọc rồi được giữ lại trong existingByWeek, tick/bỏ tick
   * nhiều lần cũng không đọc lại. */
  async function loadExistingForSelectedWeeks() {
    const imp = pendingImport;
    const knownWeekKeys = new Set(state.weeks.map((w) => w.id));
    const TT = window.EduModels.TeachingTimetable ? window.EduRepositories.teachingTimetable : null;
    const todo = [...imp.selected].filter((wk) => !imp.existingByWeek.has(wk));
    await Promise.all(todo.map(async (wk) => {
      // Giáo viên tự nhập: danh sách tuần trên máy có thể cũ (bản đệm tới 30 phút) trong khi đồng
      // nghiệp vừa tạo đúng tuần này từ cùng file Excel tổ. Ghi "tạo tuần" lên tuần đã có = sửa →
      // firestore.rules từ chối (chỉ Admin sửa tuần) → hỏng CẢ lượt nhập. Hỏi máy chủ 1 lượt đọc.
      if (!knownWeekKeys.has(wk) && isSelfImport()) {
        const week = await window.EduRepositories.teachingWeek.getById(wk);
        if (week && !state.weeks.some((w) => w.id === wk)) {
          state.weeks.push(week);
          sortWeeks(state.weeks);
          knownWeekKeys.add(wk);
        }
      }
      if (!knownWeekKeys.has(wk)) { imp.existingByWeek.set(wk, { sched: new Map(), tt: new Map() }); return; }
      if (isSelfImport()) {
        const code = state.myTeacherCode;
        const TTM = window.EduModels.TeachingTimetable;
        const [mySched, myTt] = await Promise.all([
          window.EduRepositories.teachingSchedule.getById(M.scheduleDocId(code, wk)),
          TT ? TT.getById(TTM.docId(code, wk)) : Promise.resolve(null),
        ]);
        imp.existingByWeek.set(wk, {
          sched: new Map(mySched ? [[code, mySched]] : []),
          tt: new Map(myTt ? [[code, myTt]] : []),
        });
        return;
      }
      const [schedRows, ttRows] = await Promise.all([
        window.EduRepositories.teachingSchedule.listByWeek(wk),
        TT ? TT.listByWeek(wk) : Promise.resolve([]),
      ]);
      imp.existingByWeek.set(wk, {
        sched: new Map(schedRows.map((r) => [r.teacherCode, r])),
        tt: new Map(ttRows.map((r) => [r.teacherCode, r])),
      });
    }));
  }

  /** So file Excel với dữ liệu hiện có → danh sách document CẦN GHI (chỉ
   * những gì thực sự khác) + các ô TKB lớp đang khác Excel. Không gọi
   * Firestore — đổi tuỳ chọn "Ghi đè" chỉ tính lại, không đọc thêm.
   * TKB lớp: ô đang trống lấy theo Excel; ô đã có mã lớp khác Excel thì
   * giữ nguyên, trừ khi override=true. */
  function buildImportPlan(override) {
    const imp = pendingImport;
    const TTM = window.EduModels.TeachingTimetable;
    const hasTT = !!(TTM && window.EduRepositories.teachingTimetable);
    const knownTeacherCodes = new Set(state.teachers.map((t) => t.id));
    const knownWeekKeys = new Set(state.weeks.map((w) => w.id));
    const writes = []; // { kind:'week'|'teacher'|'sched'|'tt', id, weekKey, teacherCode, data, merge }
    const conflicts = [];
    const stats = { newWeeks: 0, newTeachers: 0, schedNew: 0, schedChanged: 0, schedSame: 0, ttWrites: 0 };

    imp.weeks.filter((w) => imp.selected.has(w.weekKey)).forEach((week) => {
      if (!knownWeekKeys.has(week.weekKey)) {
        writes.push({ kind: 'week', id: week.weekKey, data: M.buildWeek({ label: week.weekLabel }) });
        knownWeekKeys.add(week.weekKey);
        stats.newWeeks++;
      }
      const existing = imp.existingByWeek.get(week.weekKey) || { sched: new Map(), tt: new Map() };

      week.teachers.forEach((t) => {
        if (!knownTeacherCodes.has(t.code) && !isSelfImport()) {
          writes.push({ kind: 'teacher', id: t.code, data: M.buildTeacher(t) });
          knownTeacherCodes.add(t.code);
          stats.newTeachers++;
        }

        // Excel ghi buổi Soạn bài / Nghỉ… mà vẫn còn mã lớp ở các tiết → bỏ (cả buổi không dạy), như khi lưu ở hộp sửa.
        M.clearNonTeachingPeriods(t.days);
        const oldSched = existing.sched.get(t.code);
        const sameSched = oldSched && oldSched.teacherName === t.name && oldSched.weekLabel === week.weekLabel
          && stableJson(oldSched.days || {}) === stableJson(t.days);
        if (sameSched) stats.schedSame++;
        else {
          if (oldSched) stats.schedChanged++; else stats.schedNew++;
          writes.push({
            kind: 'sched', id: M.scheduleDocId(t.code, week.weekKey), weekKey: week.weekKey, teacherCode: t.code,
            data: { teacherCode: t.code, teacherName: t.name, weekKey: week.weekKey, weekLabel: week.weekLabel, days: t.days },
          });
        }

        if (!hasTT) return;
        const oldTt = existing.tt.get(t.code);
        const oldDays = (oldTt && oldTt.days) || {};
        const ttDays = {};
        let ttChanged = !oldTt || oldTt.teacherName !== t.name || oldTt.weekLabel !== week.weekLabel;
        let anyClass = false;
        M.WEEKDAYS.forEach((d) => {
          const daySess = t.days[String(d)] || {};
          const oldDay = oldDays[String(d)] || {};
          ttDays[String(d)] = {};
          ['morning', 'afternoon'].forEach((s) => {
            const oldCells = (oldDay[s] || []).map((c) => TTM.cellOf(c));
            const cells = sessionToTimetableCells(daySess[s] || {}).map((cell, i) => {
              const old = oldCells[i];
              if (!old || !old.maLop) return cell;
              if (cell.maLop && cell.maLop !== old.maLop) {
                conflicts.push({ teacherCode: t.code, teacherName: t.name, weekLabel: week.weekLabel, day: d, session: s, periodIdx: i, old, cell });
                if (override) return cell;
              }
              return old;
            });
            if (cells.some((c) => c.maLop)) anyClass = true;
            if (stableJson(cells) !== stableJson(oldCells)) ttChanged = true;
            ttDays[String(d)][s] = cells;
          });
        });
        // Chưa có TKB lớp và Excel cũng không có mã lớp nào → khỏi tạo doc rỗng.
        if (!oldTt && !anyClass) ttChanged = false;
        if (ttChanged) {
          stats.ttWrites++;
          writes.push({
            kind: 'tt', id: TTM.docId(t.code, week.weekKey), weekKey: week.weekKey, teacherCode: t.code, merge: true,
            data: { teacherCode: t.code, teacherName: t.name, weekKey: week.weekKey, weekLabel: week.weekLabel, days: ttDays },
          });
        }
      });
    });
    return { writes, conflicts, stats, override };
  }

  function renderImportPlan(plan) {
    const s = plan.stats;
    const box = document.getElementById('importPlanSummary');
    box.innerHTML = `
      <div class="import-stat ok"><b>${s.schedNew}</b><span>Lịch mới</span></div>
      <div class="import-stat ok"><b>${s.schedChanged}</b><span>Lịch thay đổi</span></div>
      <div class="import-stat"><b>${s.schedSame}</b><span>Không đổi (bỏ qua)</span></div>
      <div class="import-stat"><b>${s.ttWrites}</b><span>TKB lớp cập nhật</span></div>`;
    box.classList.remove('force-hide');

    const cBox = document.getElementById('importConflictBox');
    cBox.hidden = plan.conflicts.length === 0;
    if (plan.conflicts.length) {
      document.getElementById('importConflictCount').textContent = plan.conflicts.length;
      const fmt = (c) => `"${esc(c.maLop)}"${c.truong ? ' <small>(' + esc(c.truong) + ')</small>' : ''}`;
      document.getElementById('importConflictList').innerHTML = plan.conflicts.map((c) =>
        `<li><b>${esc(c.teacherName)}</b> · ${esc(c.weekLabel)} · ${M.WEEKDAY_LABELS[c.day]} ${M.SESSION_LABELS[c.session]}, tiết ${c.periodIdx + 1}: `
        + `TKB lớp ${fmt(c.old)} → Excel ${fmt(c.cell)}</li>`
      ).join('');
    }
    updateImportConfirmLabel();
  }

  function updateImportConfirmLabel() {
    const btn = document.getElementById('importConfirmBtn');
    if (!pendingImport) return;
    const plan = pendingImport.plan;
    if (!plan) { resetImportPlan(); return; }
    btn.disabled = false;
    btn.textContent = plan.writes.length ? `Ghi ${plan.writes.length} thay đổi` : 'Đóng (không có gì để ghi)';
  }

  document.getElementById('importOverrideChk').addEventListener('change', (e) => {
    if (!pendingImport || !pendingImport.plan) return;
    pendingImport.plan = buildImportPlan(e.target.checked);
    renderImportPlan(pendingImport.plan);
  });

  /** Ghi kết quả nhập lịch theo lô qua tầng repository (EduBaseRepository.commitBatch — tự chia lô 450). */
  async function commitImportWrites(writes) {
    const R = window.EduRepositories;
    const repoOf = { week: R.teachingWeek, teacher: R.teachingTeacher, sched: R.teachingSchedule, tt: R.teachingTimetable };
    const now = window.EduModels.SERVER_TIME; // repository đổi thành serverTimestamp()
    await window.EduBaseRepository.commitBatch(writes.map((w) => ({
      repo: repoOf[w.kind], id: w.id, merge: !!w.merge,
      // teacher: updatedAt để máy khác thấy GV mới qua phần thay đổi (EduScheduleReadCache.teachers)
      data: (w.kind === 'sched' || w.kind === 'tt' || w.kind === 'teacher') ? Object.assign({}, w.data, { updatedAt: now }) : w.data,
    })));
  }

  /** Cập nhật state ngay tại máy từ đúng những gì vừa ghi — KHÔNG gọi
   * loadEverything() (vốn đọc lại toàn bộ giáo viên + tuần + lịch/TKB/giờ
   * tiết của tuần đang xem chỉ để thấy lại dữ liệu mình vừa ghi). */
  function applyImportToLocalState(plan) {
    const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi');
    let teachersChanged = false;
    plan.writes.forEach((w) => {
      if (w.kind === 'week') {
        state.weeks.push({ id: w.id, label: w.data.label });
      } else if (w.kind === 'teacher') {
        const { createdAt, ...rest } = w.data;
        state.teachers.push(Object.assign({ id: w.id }, rest));
        teachersChanged = true;
      } else if (w.weekKey === state.currentWeekKey) {
        if (w.kind === 'sched') {
          state.schedulesByTeacher[w.teacherCode] = Object.assign({ id: w.id }, w.data);
        } else if (w.kind === 'tt') {
          const old = state.timetablesByTeacher[w.teacherCode] || {};
          state.timetablesByTeacher[w.teacherCode] = Object.assign({}, old, { id: w.id }, w.data,
            { days: Object.assign({}, old.days || {}, w.data.days) });
        }
      }
    });
    sortWeeks(state.weeks);
    if (teachersChanged) { state.teachers.sort(byName); renderTeacherTab(); }
    const prevWeek = state.currentWeekKey;
    renderWeekSelect();
    if (state.currentWeekKey === prevWeek) renderWeeklyTab();
  }

  document.getElementById('importConfirmBtn').addEventListener('click', async () => {
    const imp = pendingImport;
    if (!imp || !imp.selected.size) return;
    const btn = document.getElementById('importConfirmBtn');
    btn.disabled = true;
    try {
      if (!imp.plan) {
        btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang so sánh với dữ liệu hiện có...';
        await loadExistingForSelectedWeeks();
        if (pendingImport !== imp) return; // modal đã đóng trong lúc chờ
        imp.plan = buildImportPlan(document.getElementById('importOverrideChk').checked);
        renderImportPlan(imp.plan);
        // Có ô TKB lớp khác Excel → dừng lại cho người nhập xem danh sách
        // và chọn giữ/ghi đè TRƯỚC khi ghi (1 lần ghi duy nhất, không phải
        // ghi xong mới phát hiện rồi ghi đè thêm lượt nữa như trước).
        if (imp.plan.conflicts.length) return;
      }
      const plan = imp.plan;
      if (!plan.writes.length) {
        toast('Dữ liệu trong file giống hệt hệ thống — không cần ghi gì.');
        closeImportModal();
        return;
      }
      btn.textContent = `Đang ghi ${plan.writes.length} thay đổi...`;
      await commitImportWrites(plan.writes);
      applyImportToLocalState(plan);
      const s = plan.stats;
      const keptConflicts = plan.override ? 0 : plan.conflicts.length;
      toast(`Đã nhập: ${s.schedNew} lịch mới, ${s.schedChanged} lịch đổi, ${s.schedSame} không đổi`
        + (s.ttWrites ? `, ${s.ttWrites} TKB lớp` : '')
        + (keptConflicts ? ` — giữ nguyên ${keptConflicts} ô TKB lớp` : ''));
      closeImportModal();
    } catch (err) {
      toast(friendlyError(err));
      // Lỗi giữa chừng có thể đã ghi được 1 phần → bỏ kế hoạch + dữ liệu đã
      // đọc, lần bấm sau so sánh lại từ đầu với dữ liệu mới nhất.
      if (pendingImport === imp) { imp.existingByWeek.clear(); resetImportPlan(); }
    } finally {
      if (pendingImport === imp) updateImportConfirmLabel();
    }
  });

  // Cho js/teaching-schedule-assist.js (Dạy thay, trùng lớp): chỉ đọc dữ liệu tuần đang mở, sửa thì qua hộp Sửa lịch như thường.
  window.EduTeachingScheduleUi = {
    esc, toast, openSchedModal,
    canEdit: canEditTeacherRow,
    team: () => state.teachers.filter((t) => t.active !== false).map(assistRow),
    weekKey: () => state.currentWeekKey,
    weekLabel: () => { const w = state.weeks.find((x) => x.id === state.currentWeekKey); return (w && w.label) || state.currentWeekKey; },
    myCode: () => (isTeacherRole() ? state.myTeacherCode : ''),
    dateOf: (d) => dateForWeekdayLocal(state.currentWeekKey, d),
    today: () => { const n = new Date().getDay(); return realKey(state.currentWeekKey) === M.todayWeekKey() && n ? n + 1 : null; },
  };
})();
