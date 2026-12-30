/* ============================================================
   js/roster-manager.js
   Logic cho trang roster-manager.html.

   Trang này cho phép Admin / Điều phối đào tạo quản lý 3 collection
   MỚI (courses, classes, students_roster) thông qua các repository đã
   có sẵn trong js/repositories/roster-repository.js. KHÔNG đụng
   tới quiz-engine.js / dashboard.js / firestore.rules hiện có.

   Quyền ghi (thêm/sửa/xoá) do firestore.rules chốt (courses/classes/
   students_roster) — tài khoản thiếu quyền sẽ thấy "Missing or insufficient
   permissions", đây là hành vi ĐÚNG (an toàn), không phải lỗi trang.
   ============================================================ */
(function () {
  'use strict';

  // ---- Nút chuyển sáng/tối (đồng hồ mặt trời neumorphism, xem
  // .theme-toggle trong css/roster-manager.css). ----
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

  // ---- State cục bộ (nạp 1 lần, render lại từ bộ nhớ khi lọc/tìm) ----
  const state = {
    courses: [],
    classes: [],
    students: [],
    teachers: [], // danh sách tài khoản role=teacher đã được duyệt (để gán vào lớp)
    // Admin: lúc đọc TOÀN BỘ học sinh + mốc updatedAt đã đồng bộ — nền để lần sau chỉ hỏi
    // phần thay đổi (js/services/roster-cache-service.js § deltaFrom).
    fullAt: 0,
    watermark: null,
  };

  // Sửa hay Thêm mới đang mở trong modal, và loại đối tượng (course|class|student)
  let modalMode = null; // { type: 'course'|'class'|'student', editingId: string|null }

  // ============================================================
  // TIỆN ÍCH DÙNG CHUNG
  // ============================================================
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /** Đóng dấu updatedAt cho MỌI lệnh ghi students_roster — trang khác chỉ đọc phần thay đổi. */
  const stamp = (data) => window.EduRosterCache.stampRoster(data);
  // Mở form "Sửa" rồi bấm Lưu mà không đổi gì: trước đây vẫn tốn 1 lượt ghi Firestore + 1 lượt
  // Apps Script (nhật ký) + 1 lượt đọc lại (syncOne). So từng trường trước khi ghi.
  const unchanged = (prev, data) => !!prev && Object.keys(data).every((k) => (prev[k] ?? '') === (data[k] ?? ''));

  function logRosterChange(action, targetId, meta) {
    // Ghi audit log — an toàn tuyệt đối, không bao giờ chặn UI nếu lỗi
    // (activity-log-service tự try/catch bên trong EduActivityLog.log).
    if (window.EduActivityLog) {
      window.EduActivityLog.log(window.EduModels.ActivityLog.ACTIONS.UPDATE_ROSTER, {
        targetId, meta: Object.assign({ rosterAction: action }, meta || {}),
      });
    }
  }

  function friendlyError(err) {
    if (err && err.code === 'permission-denied') {
      return 'Không ghi được: chỉ sửa được học sinh, lớp của trường bạn phụ trách. Chuyển từ trường khác hoặc sửa khoá học thì nhờ Admin.';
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

  let myProfile = null; // hồ sơ users/{uid} của người đang đăng nhập (Admin/Điều phối đào tạo)

  window.addEventListener('edu:ready', ({ detail }) => {
    const { user, profile } = detail;
    myProfile = profile;
    // Đẩy danh sách chung cho mọi trường → chỉ Admin (Apps Script cũng chặn ở phía server).
    document.getElementById('publishRosterBtn').hidden = !(profile.role === 'admin' && window.EduAppsScript);
    document.getElementById('whoami').textContent = `${profile.name || user.email} · ${EduAuth.ROLE_LABEL[profile.role] || profile.role || ''}`;
    loadEverything();
  });

  /** where('in', ...) tối đa 10 giá trị — chia nhỏ "schools" thành từng
   * nhóm ≤10 rồi gộp kết quả lại (giống js/coordinator/data-loader.js). */
  function chunk10(arr) {
    const out = [];
    for (let i = 0; i < arr.length; i += 10) out.push(arr.slice(i, i + 10));
    return out;
  }

  // Cache 3 phút — giống js/coordinator/data-loader.js: F5/mở lại trang trong
  // 3 phút không tốn thêm lượt đọc Firestore (xem js/services/data-cache-service.js).
  // Cache IndexedDB dùng chung mọi tab (persist) — mở thêm tab không đọc lại ~1.600 học sinh.
  // 2 giờ (trước 15 phút): mỗi lần hết hạn = đọc lại TOÀN BỘ học sinh (~2.800 lượt). An toàn vì mọi
  // thao tác ghi trên máy này đều cập nhật cache tại chỗ (syncOne/dropOne, Nạp Excel tải lại); thay
  // đổi từ máy khác → nút "Tải lại" (hiện giờ của dữ liệu đang xem).
  const CACHE_TTL_MS = 2 * 60 * 60 * 1000;
  // Điều phối: hết hạn chỉ hỏi phần thay đổi trong các trường của mình (05/11/2026), đọc toàn bộ SCOPED_FULL_MS/lần
  const STAFF_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
  const RELOAD_MIN_GAP_MS = 3 * 60 * 1000;
  const cacheTtl = () => (myProfile && myProfile.role === 'admin' ? CACHE_TTL_MS : STAFF_CACHE_TTL_MS);
  // Cùng định dạng khoá phạm vi với Dashboard điều phối (js/services/roster-cache-service.js § SCOPED_KEYS) → 2 trang lấy nền của nhau
  function rosterCacheKey() {
    const RC = window.EduRosterCache;
    return RC.SCOPED_KEYS.manager + (myProfile.role === 'admin' ? 'admin-all-schools' : RC.scopeKeyOf(myProfile));
  }

  // Sau khi thêm/sửa/xoá 1 bản ghi: cập nhật state tại chỗ (1 lượt đọc lại đúng bản ghi đó)
  // thay vì loadEverything(true) — hàm đó đọc LẠI toàn bộ khoá học + lớp + học sinh +
  // giáo viên (~1.600 lượt đọc với 1.466 học sinh) chỉ vì sửa 1 người.
  function rerenderAll() {
    renderCourses();
    renderClasses();
    renderStudentClassFilter();
    renderStudentSchoolFilter();
    renderStudentTeacherFilter();
    renderStudents();
  }
  function persistState() {
    if (window.EduDataCache) {
      window.EduDataCache.setAsync(rosterCacheKey(), { courses: state.courses, classes: state.classes, students: state.students, teachers: state.teachers, cachedAt: state.cachedAt, fullAt: state.fullAt, watermark: state.watermark }, cacheTtl(), /* persist */ true);
    }
    shareRoster();
  }
  /** Bản đệm học sinh dùng chung (js/services/roster-cache-service.js): Admin đang giữ TOÀN BỘ
   *  học sinh → ghi lại phần đang học cho các trang khác dùng (0 lượt đọc thêm); Điều phối chỉ
   *  có học sinh vài trường → bỏ bản đệm chung để lần sau đọc lại cho đúng. */
  function shareRoster() {
    if (!window.EduRosterCache) return;
    if (myProfile && myProfile.role === 'admin') window.EduRosterCache.put(state.students.filter((s) => s.status === 'active'), state.fullAt, state.watermark);
    else window.EduRosterCache.invalidate();
  }
  function dropOne(key, id) {
    state[key] = state[key].filter((x) => x.id !== id);
    rerenderAll();
    persistState();
  }
  async function syncOne(key, repo, id) {
    if (!id) { await loadEverything(true); return; }
    const fresh = await repo.getById(id);
    if (!fresh) { dropOne(key, id); return; }
    const list = state[key];
    const i = list.findIndex((x) => x.id === id);
    if (i >= 0) list[i] = fresh; else list.push(fresh);
    list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi'));
    rerenderAll();
    persistState();
  }

  /** Sau khi GHI thành công: đọc lại đúng bản ghi đó. Đọc lại lỗi (mạng) thì báo rõ là ĐÃ LƯU — trước đây chung 1 try
   *  với lệnh ghi nên báo như lưu thất bại, người dùng bấm Lưu lần nữa → ghi trùng. */
  async function refreshSaved(key, repo, id) {
    try {
      await syncOne(key, repo, id);
      if (id && window.EduVuaLuu) EduVuaLuu(document.querySelector(`tr[data-id="${CSS.escape(id)}"]`));
    } catch (err) {
      console.warn('[Quản lý lớp] Đã lưu nhưng chưa đọc lại được', key, id, err);
      toast('Đã lưu. Chưa hiện được bản mới trên bảng (mạng chập chờn) — bấm "Tải lại" sau, KHÔNG cần lưu lại.');
    }
  }

  /** "Dữ liệu lúc HH:MM" cạnh nút Tải lại — biết đang xem bản lưu từ lúc nào. */
  function renderDataAge() {
    const el = document.getElementById('rosterDataAge');
    if (!el) return;
    const d = state.cachedAt ? new Date(state.cachedAt) : null;
    el.textContent = d ? 'Dữ liệu lúc ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + (Date.now() - state.cachedAt > 86400000 ? ' ' + d.toLocaleDateString('vi-VN') : '') : '';
  }
  const reloadBtn = document.getElementById('reloadRosterBtn');
  if (reloadBtn) reloadBtn.addEventListener('click', async () => {
    const R = window.EduRosterCache;
    const now = Date.now();
    // Bấm liên tục: dữ liệu vừa đọc xong thì không đọc nữa
    if (now - state.cachedAt < RELOAD_MIN_GAP_MS) { toast('Dữ liệu vừa tải xong, chưa cần tải lại.'); return; }
    const deltaOn = !window.EduBackend || window.EduBackend.rosterDeltaSync !== false;
    if (deltaOn && now - state.fullAt < R.MANUAL_FULL_MS) {
      reloadBtn.disabled = true;
      try {
        await loadEverything(true, { deltaOnly: true });
        toast(`Đã cập nhật phần thay đổi. Đọc lại toàn bộ tối đa ${R.MANUAL_FULL_MS / 3600000} giờ/lần để tiết kiệm lượt Firebase.`);
      } finally { reloadBtn.disabled = false; }
      return;
    }
    const n = (state.students || []).length + (state.classes || []).length + (state.courses || []).length + (state.teachers || []).length;
    if (!confirm(`Đọc lại toàn bộ khoá học, lớp, học sinh, giáo viên từ máy chủ?

Tốn khoảng ${n.toLocaleString('vi-VN')} lượt đọc Firebase. Thường KHÔNG cần: thao tác trên máy này đã tự cập nhật, học sinh máy khác thêm/sửa sẽ tự hiện khi dữ liệu quá ${cacheTtl() / 3600000} giờ. Chỉ cần khi máy khác vừa XOÁ HẲN học sinh và muốn thấy ngay.`)) return;
    reloadBtn.disabled = true;
    try { await loadEverything(true, { full: true }); toast('Đã tải lại dữ liệu mới nhất.'); } finally { reloadBtn.disabled = false; }
  });

  /** @param {boolean} [forceRefresh] Bỏ qua cache — dùng sau khi ghi (thêm/sửa/xoá)
   * để dữ liệu mới hiện ngay, không đợi cache 3 phút hết hạn.
   * @param {{full?: boolean, deltaOnly?: boolean}} [opts] full: đọc lại TOÀN BỘ học sinh (nút "Tải lại");
   * mặc định chỉ hỏi học sinh thay đổi kể từ lần đọc trước (vài lượt thay vì ~2.800).
   * deltaOnly: không hỏi được phần thay đổi (chưa deploy index...) thì giữ danh sách đang có, không đọc toàn bộ. */
  // Khoá học/lớp/giáo viên dùng chung bản đệm 10 phút với Dashboard điều phối (js/repositories/base-repository.js § list cacheMs)
  const LOOKUP_CACHE_MS = 10 * 60 * 1000;
  function applyCached(cached) {
    state.courses = cached.courses;
    state.classes = cached.classes;
    state.students = cached.students;
    state.teachers = cached.teachers;
    state.cachedAt = cached.cachedAt || 0;
    state.fullAt = cached.fullAt || 0;
    state.watermark = cached.watermark || null;
    renderDataAge();
    renderCourses();
    renderClasses();
    renderStudentClassFilter();
    renderStudentSchoolFilter();
    renderStudentTeacherFilter();
    renderStudents();
  }
  async function loadEverything(forceRefresh, opts = {}) {
    try {
      const cacheKey = rosterCacheKey();
      if (!forceRefresh && window.EduDataCache) {
        const cached = await window.EduDataCache.getAsync(cacheKey, /* persist */ true);
        if (cached) { applyCached(cached); return; }
      }
      // Điều phối đào tạo: firestore.rules giờ chỉ cho đọc
      // students_roster trong (các) trường đã được Admin gán ở "schools" —
      // trước đây trang này tải KHÔNG lọc gì (list({orderBy:'name'})), vốn
      // hoạt động vì coordinator từng mặc định xem hết; giờ 1 query không
      // where(...,'in', schools) sẽ bị Firestore từ chối HẲN cho coordinator
      // (không tự lọc giúp, xem canAccessRosterStudent() trong firestore.rules).
      // Admin vẫn tải không lọc (đúng quyền isAdmin()).
      const isAdmin = myProfile.role === 'admin';
      const schools = Array.isArray(myProfile.schools) ? myProfile.schools.filter(Boolean) : [];
      if (!isAdmin && !schools.length) {
        toast('Bạn chưa được Admin gán trường nào để hỗ trợ — liên hệ Admin (Quản lý tài khoản → Trường được xem/hỗ trợ).');
        state.courses = []; state.classes = []; state.students = []; state.teachers = [];
        renderCourses(); renderClasses(); renderStudentClassFilter(); renderStudentSchoolFilter(); renderStudentTeacherFilter(); renderStudents();
        return;
      }

      // Mở DỒN (nhiều tab cùng lúc, 08/11/2026): chỉ 1 tab đọc máy chủ, tab khác đợi rồi lấy bản vừa lưu. Kiểm lại bản đệm
      // sau khi có khoá; forceRefresh chỉ nhận bản lưu SAU lúc gọi (tab khác vừa đọc mới giúp rồi). Lưu xong mới nhả khoá.
      const asked = Date.now();
      const C = window.EduDataCache;
      const lock = C && C.exclusive ? (fn) => C.exclusive(cacheKey, fn) : (fn) => fn();
      const got = await lock(async () => {
        if (C && !opts.full) {
          const again = await C.getAsync(cacheKey, /* persist */ true);
          if (again && (!forceRefresh || (again.cachedAt || 0) > asked)) return { cached: again };
        }
        // Bản lưu cũ (kể cả đã hết hạn) làm nền → chỉ hỏi học sinh có updatedAt mới hơn.
        let base = !opts.full && window.EduDataCache
          ? await window.EduDataCache.getAsync(cacheKey, /* persist */ true, /* allowStale */ true)
          : null;
        // Bản riêng đã quá hạn đọc toàn bộ: dựng lại nền từ bản đệm chung hoặc bản chụp của máy khác trước khi phải đọc hết
        if (base && isAdmin && !opts.deltaOnly && Date.now() - (base.fullAt || 0) >= window.EduRosterCache.FULL_RESYNC_MS) base = null;
        // Admin chưa có bản đệm riêng của trang này nhưng máy đã đọc roster ở trang khác (Quản lý tài khoản, Dashboard...):
        // dựng nền từ bản đệm chung + HS đã nghỉ, khỏi đọc lại cả ~3.000 học sinh (07/11/2026).
        if (!base && !opts.full && isAdmin && window.EduRosterCache && window.EduRosterCache.seedAllStatuses) {
          base = await window.EduRosterCache.seedAllStatuses();
        }
        // Điều phối / Quản trị trường: máy đã mở Dashboard điều phối cùng phạm vi → HS đang học lấy từ đó, chỉ đọc HS đã nghỉ
        // của các trường mình rồi hỏi phần thay đổi (đo 08/11/2026: điều phối 3 trường 225 → ~16 lượt).
        if (!base && !opts.full && !isAdmin && window.EduRosterCache && window.EduRosterCache.seedScopedAllStatuses && window.EduDataCache) {
          const dash = await window.EduDataCache.getAsync(window.EduRosterCache.SCOPED_KEYS.dashboard + window.EduRosterCache.scopeKeyOf(myProfile), true, /* allowStale */ true);
          base = await window.EduRosterCache.seedScopedAllStatuses(dash, schools);
        }
        const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi');
        const readAllStudents = () => (isAdmin
          // Admin: đọc toàn bộ theo từng phần + lưu tiến độ (EduRosterCache.pagedRead) — F5 giữa chừng không đọc lại từ đầu
          ? window.EduRosterCache.pagedRead('manager-all', () => window.EduRepositories.studentRoster.col(), 'students_roster (Quản lý lớp, toàn bộ)')
            .then((r) => Object.assign(r.docs.sort(byName), { watermark: r.watermark }))
          // CỐ TÌNH KHÔNG dùng listBySchools() (chỉ lọc status "active") — trang
          // này cần quản lý CẢ học sinh đã nghỉ/đã tốt nghiệp (đổi trạng thái,
          // xem lại lịch sử...), nên lọc trực tiếp theo "school" mà không kèm
          // điều kiện status. KHÔNG truyền orderBy ở query này (where('in',...)
          // + orderBy field khác đòi hỏi composite index phải tạo tay trong
          // Firebase Console — không có sẵn) — sắp xếp lại theo tên ở JS sau khi
          // gộp các chunk thay vì nhờ Firestore sắp xếp.
          : Promise.all(chunk10(schools).map((part) => window.EduRepositories.studentRoster.list({ where: [['school', 'in', part]] })))
            .then((parts) => parts.flat().sort(byName)));
        const scope = isAdmin ? {} : { narrows: chunk10(schools).map((part) => (q) => q.where('school', 'in', part)), fullMs: window.EduRosterCache.SCOPED_FULL_MS };
        const [courses, classes, students, teachers] = await Promise.all([
          window.EduRepositories.course.list({ orderBy: 'name', cacheMs: LOOKUP_CACHE_MS, refresh: !!forceRefresh }),
          // Nhân sự trường: chỉ lớp các trường được gán (trước: cả 150 lớp mọi trường, kèm nút Sửa/Xoá)
          window.EduRepositories.class.listForSchools(isAdmin ? null : schools, { cacheMs: LOOKUP_CACHE_MS, refresh: !!forceRefresh }),
          window.EduRosterCache.deltaFrom(base, null, 'students_roster (Quản lý lớp, thay đổi)', scope).then((d) => {
            if (d) return Object.assign(d, { fromDelta: true, students: d.students.sort(byName) });
            if (opts.deltaOnly && base) return { students: base.students, fullAt: base.fullAt, watermark: base.watermark, fromDelta: true };
            return readAllStudents().then((list) => ({ students: list, fullAt: Date.now(), watermark: list.watermark || window.EduRosterCache.watermarkOf(list) }));
          }),
          window.EduRepositories.user.listApprovedTeachers({ refresh: !!forceRefresh }),
        ]);
        const bundle = { courses, classes, students: students.students, teachers, cachedAt: Date.now(), fullAt: students.fullAt, watermark: students.watermark };
        if (C) await C.setAsync(cacheKey, bundle, cacheTtl(), /* persist */ true);
        return { bundle, fromDelta: !!students.fromDelta };
      });
      if (got.cached) { applyCached(got.cached); return; }
      Object.assign(state, got.bundle);
      state.studentsFromDelta = got.fromDelta;
      renderDataAge();
      // Admin vừa đọc toàn bộ → các trang quản lý khác khỏi đọc lại; Điều phối tải lại sau khi ghi → bỏ bản đệm chung
      if (isAdmin || forceRefresh) shareRoster();
      // Vừa đọc toàn bộ → cất bản chụp để máy Admin khác khỏi đọc lại (vài lượt ghi)
      if (isAdmin && !got.fromDelta) window.EduRosterCache.publishSnapshot({ students: state.students.filter((s) => s.status === 'active'), fullAt: state.fullAt, watermark: state.watermark });

      renderCourses();
      renderClasses();
      renderStudentClassFilter();
      renderStudentSchoolFilter();
      renderStudentTeacherFilter();
      renderStudents();

    } catch (err) {
      toast('Lỗi tải dữ liệu: ' + friendlyError(err));
      return;
    }
    // Sửa dữ liệu cũ (chạy nền, mỗi bước bọc riêng): 1 bước lỗi KHÔNG báo "Lỗi tải dữ liệu" — dữ liệu đã hiện đủ,
    // trước đây thông báo đó khiến người dùng bấm Tải lại (đọc lại cả nghìn học sinh) vô ích.
    // Khoá học dùng chung mọi trường: chỉ Admin đổi tên/gộp (rules chặn người khác; điều phối không thấy lớp trường khác
    // nên gộp sẽ bỏ sót lớp của họ). Không gọi với vai trò khác, khỏi gửi lệnh ghi bị từ chối mỗi lần mở trang.
    const fixes = isAdmin ? [renameGenericCourseNames, repairDuplicateCourses, backfillSchoolIds] : [];
    for (const fix of fixes) {
      try { await fix(); } catch (err) { console.warn('[Quản lý lớp] Bỏ qua bước sửa dữ liệu cũ', fix.name, err); }
    }
  }

  /** Đổi lại tên các khoá học đang để trần "Khối N" (do 1 bản cũ của
   * courseInfoForGrade() tự tạo lúc "Nạp từ Excel") thành "Khoá học
   * Khối N" — tên trần "Khối 3" dễ bị nhìn nhầm thành tên LỚP (lớp thật
   * sự tên kiểu "3/11"), gây rối vì 2 khái niệm khác nhau (khối = cấp
   * học, lớp = 1 lớp cụ thể trong khối đó) lại trông giống hệt nhau ở
   * cột "Tên khoá học". Chạy TRƯỚC repairDuplicateCourses() để các khoá
   * học cùng khối sau khi đổi tên vẫn được nhóm đúng và gộp trùng bình
   * thường. An toàn để chạy nhiều lần (không làm gì nếu đã đổi tên). */
  async function renameGenericCourseNames() {
    const BARE_GRADE_NAME = /^Khối\s*(\d+)$/i;
    let renamed = 0;
    for (const c of state.courses) {
      const m = BARE_GRADE_NAME.exec((c.name || '').trim());
      if (!m) continue;
      const newName = `Khoá học Khối ${parseInt(m[1], 10)}`;
      await window.EduRepositories.course.update(c.id, { name: newName });
      c.name = newName;
      renamed++;
    }
    if (renamed) {
      renderCourses();
      toast(`Đã đổi tên ${renamed} khoá học "Khối N" → "Khoá học Khối N" cho rõ nghĩa (không nhầm với tên lớp)`);
    }
  }

  /** Gộp các "Khoá học" bị trùng TÊN (vd 3 khoá học cùng tên "Khối 3") —
   * hậu quả của việc tự tạo khoá học lúc "Nạp từ Excel" (xem
   * courseInfoForGrade/renderImportPreview phía dưới) chỉ kiểm tra trùng
   * tên dựa trên state.courses đã nạp SẴN TRONG BỘ NHỚ của phiên đó —
   * nếu 2 người cùng nạp Excel gần như đồng thời (mỗi người 1 file lớp
   * khác nhau nhưng cùng khối), cả 2 đều không thấy khoá học của người
   * kia trong state.courses của mình → mỗi người tự tạo 1 khoá học mới
   * trùng tên. Giữ lại khoá học có createdAt SỚM NHẤT (hoặc bản ghi đầu
   * tiên nếu thiếu createdAt), chuyển hết "classes" đang trỏ courseId
   * của các bản trùng còn lại sang khoá học được giữ, rồi xoá bản trùng.
   * Chạy mỗi lần tải trang, không làm gì nếu không có trùng tên. */
  async function repairDuplicateCourses() {
    const groups = new Map(); // normalizedName -> [course,...]
    state.courses.forEach((c) => {
      const key = stripDiacritics(c.name || '');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(c);
    });

    const toMs = (c) => (c.createdAt && c.createdAt.toMillis ? c.createdAt.toMillis() : Infinity);
    let mergedCount = 0, deletedCount = 0;

    for (const dupes of groups.values()) {
      if (dupes.length < 2) continue;
      const sorted = [...dupes].sort((a, b) => toMs(a) - toMs(b));
      const keep = sorted[0];
      const drop = sorted.slice(1);
      for (const d of drop) {
        const affectedClasses = state.classes.filter((cl) => cl.courseId === d.id);
        for (const cl of affectedClasses) {
          await window.EduRepositories.class.update(cl.id, { courseId: keep.id });
          cl.courseId = keep.id;
          mergedCount++;
        }
        await window.EduRepositories.course.remove(d.id);
        state.courses = state.courses.filter((c) => c.id !== d.id);
        deletedCount++;
      }
    }

    if (deletedCount) {
      renderCourses();
      renderClasses();
      toast(`Đã gộp ${deletedCount} khoá học trùng tên (chuyển ${mergedCount} lớp về khoá học giữ lại)`);
    }
  }

  /**
   * Ghi bù schoolId (EduQuiz 2.0 — firestore.rules nhận tên trường HOẶC schoolId) cho học sinh và
   * lớp còn thiếu/lệch. Chỉ Admin (đủ roster mọi trường), mỗi máy 1 lần (cờ localStorage).
   * KHÔNG đổi updatedAt: nếu đổi, bản đệm roster trên MỌI máy điều phối/giáo viên phải đọc lại
   * toàn bộ học sinh qua delta → có thể vượt 50k lượt đọc/ngày. Rules đọc schoolId trên server,
   * bản đệm trên máy không cần field này; ghi mới đã tự kèm schoolId (stampRoster, ClassRepository).
   * Hệ quả: bản đệm delta trên máy Admin KHÁC không bao giờ thấy schoolId vừa ghi bù → hỏi máy chủ vài bản mẫu
   * (EduRosterCache.alreadyStamped, 5 lượt đọc); mẫu còn thiếu thì HỎI Admin rồi mới đọc lại toàn bộ để chỉ ghi bản thật sự thiếu.
   * Huỷ hoặc ghi lỗi: 7 ngày sau mới thử lại (rules vẫn nhận tên trường nên không gấp), không đọc lại mỗi lần mở trang.
   * Đợt 04/11/2026: 1 lần chạy = ~3.000 lượt ghi trong 1 giờ mà Admin không hay biết → nay nhiều bản ghi thì hỏi trước.
   */
  async function backfillSchoolIds() {
    const locks = navigator.locks;
    // 2 tab cùng mở chỉ 1 tab chạy, không ghi đôi
    if (locks) return locks.request('edu-roster-backfill', { ifAvailable: true }, (lock) => (lock ? runSchoolIdBackfill() : null));
    return runSchoolIdBackfill();
  }
  async function runSchoolIdBackfill() {
    const DONE_KEY = 'roster:schoolIdBackfill:v1';
    const SNOOZE_KEY = 'roster:schoolIdBackfill:snoozeUntil';
    const SNOOZE_DAYS = 7;
    const ASK_OVER = 300;
    const snooze = () => { try { localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_DAYS * 864e5)); } catch (e) { /* bỏ qua */ } };
    if (!myProfile || myProfile.role !== 'admin') return;
    try {
      if (localStorage.getItem(DONE_KEY)) return;
      if (Date.now() < Number(localStorage.getItem(SNOOZE_KEY))) return;
    } catch (e) { /* chế độ riêng tư: chạy lại cũng không sai */ }
    const idOf = window.EduModels.School.schoolIdOf;
    const needs = (r) => r.school && r.schoolId !== idOf(r.school);
    let asked = false;
    try {
      const stale = state.studentsFromDelta ? state.students.filter(needs) : [];
      const repo = window.EduRepositories.studentRoster;
      if (stale.length) {
        const found = await window.EduRosterCache.resolveUnstamped(stale, {
          idOf,
          readOne: (id) => repo.getById(id),
          ask: () => {
            asked = true;
            return confirm(`Có thể còn học sinh chưa gắn mã trường (schoolId).\n\nCần đọc lại toàn bộ danh sách (khoảng ${state.students.length.toLocaleString('vi-VN')} lượt đọc Firebase) rồi ghi các bản còn thiếu (tối đa ${stale.length.toLocaleString('vi-VN')} lượt ghi), chỉ làm 1 lần. Bấm Huỷ để nhắc lại sau ${SNOOZE_DAYS} ngày.`);
          },
          readFull: () => repo.list({ orderBy: 'name' }),
        });
        if (found.declined) { snooze(); return; }
        if (found.stamped) {
          stale.forEach((s) => { s.schoolId = idOf(s.school); });
        } else {
          state.students = found.fresh;
          state.fullAt = Date.now();
          state.watermark = window.EduRosterCache.watermarkOf(found.fresh);
          state.studentsFromDelta = false;
          renderStudents();
        }
        persistState(); // lưu ngay: lần mở sau không phải đọc lại toàn bộ
      }
    } catch (err) {
      console.warn('[RosterManager] Chưa ghi bù được schoolId (thử lại lần mở trang sau):', err.message);
      return;
    }
    const todo = [];
    state.students.forEach((s) => { if (needs(s)) todo.push(['students_roster', s]); });
    state.classes.forEach((c) => { if (needs(c)) todo.push(['classes', c]); });
    if (!asked && todo.length > ASK_OVER && !confirm(`Gắn mã trường (schoolId) cho ${todo.length} học sinh/lớp còn thiếu?\n\nTốn khoảng ${todo.length.toLocaleString('vi-VN')} lượt ghi Firebase (hạn mức 20.000/ngày), chỉ làm 1 lần. Bấm Huỷ để nhắc lại sau ${SNOOZE_DAYS} ngày.`)) { snooze(); return; }
    try {
      const db = EduFirebase.db;
      for (let i = 0; i < todo.length; i += 400) {
        const batch = db.batch();
        todo.slice(i, i + 400).forEach(([col, rec]) => batch.update(db.collection(col).doc(rec.id), { schoolId: idOf(rec.school) }));
        await batch.commit();
      }
      todo.forEach(([, rec]) => { rec.schoolId = idOf(rec.school); });
      if (todo.length) persistState();
      try { localStorage.setItem(DONE_KEY, String(Date.now())); } catch (e) { /* bỏ qua */ }
      if (todo.length) toast(`Đã gắn mã trường (schoolId) cho ${todo.length} học sinh/lớp`);
    } catch (err) {
      snooze();
      console.warn('[RosterManager] Chưa ghi bù được schoolId (thử lại lần mở trang sau):', err.message);
    }
  }

  // ============================================================
  // TABS
  // ============================================================
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
    });
  });

  // ============================================================
  // RENDER: KHOÁ HỌC (courses)
  // ============================================================
  const COURSE_LEVEL_LABEL = { thcs: 'THCS', tieu_hoc: 'Tiểu học' };

  function renderCourses() {
    document.getElementById('courseCount').textContent = state.courses.length;
    const tbody = document.getElementById('courseRows');
    if (!state.courses.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">Chưa có khoá học nào.</td></tr>';
      veThanh('courses');
      return;
    }
    const suaDuoc = !!myProfile && myProfile.role === 'admin'; // khoá học dùng chung mọi trường (firestore.rules)
    tbody.innerHTML = state.courses.map((c) => {
      const classCount = state.classes.filter((cl) => cl.courseId === c.id).length;
      return `<tr data-id="${esc(c.id)}">
        ${suaDuoc ? oChon('courses', c) : '<td class="o-chon"></td>'}
        <td>${esc(c.name)}</td>
        <td>${esc(COURSE_LEVEL_LABEL[c.level] || c.level || '—')}</td>
        <td>${classCount}</td>
        <td>${suaDuoc ? `
          <button type="button" class="btn-edit-text" data-edit-course="${c.id}">Sửa</button>
          <button type="button" class="btn-danger-text" data-del-course="${c.id}">Xoá</button>` : 'Dùng chung, Admin sửa'}
        </td>
      </tr>`;
    }).join('');

    tbody.querySelectorAll('[data-edit-course]').forEach((b) => b.addEventListener('click', () => openCourseModal(b.dataset.editCourse)));
    tbody.querySelectorAll('[data-del-course]').forEach((b) => b.addEventListener('click', () => deleteCourse(b.dataset.delCourse)));
    veThanh('courses');
  }

  document.getElementById('addCourseBtn').addEventListener('click', () => openCourseModal(null));

  function openCourseModal(id) {
    const course = id ? state.courses.find((c) => c.id === id) : null;
    modalMode = { type: 'course', editingId: id };
    document.getElementById('modalTitle').textContent = id ? 'Sửa khoá học' : 'Thêm khoá học';
    document.getElementById('modalBody').innerHTML = `
      <div class="form-group">
        <label for="f-course-name">Tên khoá học</label>
        <input type="text" id="f-course-name" class="form-input" placeholder="VD: IC3 GS6 — THCS" value="${esc(course ? course.name : '')}">
      </div>
      <div class="form-group">
        <label for="f-course-level">Cấp học</label>
        <select id="f-course-level" class="form-input">
          <option value="tieu_hoc" ${course && course.level === 'tieu_hoc' ? 'selected' : ''}>Tiểu học</option>
          <option value="thcs" ${!course || course.level === 'thcs' ? 'selected' : ''}>THCS</option>
        </select>
      </div>`;
    showModal();
  }

  async function saveCourse() {
    const name = document.getElementById('f-course-name').value.trim();
    const level = document.getElementById('f-course-level').value;
    if (!name) { toast('Vui lòng nhập tên khoá học'); return; }
    // Chặn trùng tên (đã xảy ra thật — xem repairDuplicateCourses): 1 khối
    // chỉ nên có 1 khoá học, trùng tên chỉ gây rối chứ không có tác dụng gì.
    const dup = state.courses.find((c) =>
      stripDiacritics(c.name) === stripDiacritics(name) && c.id !== modalMode.editingId);
    if (dup) { toast(`Đã có khoá học tên "${dup.name}" rồi — sửa khoá học đó thay vì tạo trùng.`); return; }
    const data = { name, level };
    let savedId = modalMode.editingId;
    try {
      if (modalMode.editingId && unchanged(state.courses.find((x) => x.id === modalMode.editingId), data)) {
        toast('Không có thay đổi nào để lưu');
        closeModal();
        return;
      }
      if (modalMode.editingId) {
        await window.EduRepositories.course.update(modalMode.editingId, data);
        logRosterChange('update_course', modalMode.editingId, { name });
      } else {
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        const id = await window.EduRepositories.course.create(data);
        savedId = id;
        logRosterChange('create_course', id, { name });
      }
      toast('Đã lưu khoá học');
      closeModal();
    } catch (err) {
      toast(friendlyError(err));
      return;
    }
    await refreshSaved('courses', window.EduRepositories.course, savedId);
  }

  async function deleteCourse(id) {
    const hasClasses = state.classes.some((cl) => cl.courseId === id);
    if (hasClasses && !confirm('Khoá học này đang có lớp học gắn với nó. Vẫn xoá?')) return;
    if (!hasClasses && !confirm('Xoá khoá học này?')) return;
    try {
      await window.EduRepositories.course.remove(id);
      logRosterChange('delete_course', id);
      toast('Đã xoá khoá học');
      dropOne('courses', id);
    } catch (err) {
      toast(friendlyError(err));
    }
  }

  // ============================================================
  // RENDER: LỚP HỌC (classes)
  // ============================================================
  let lopDangLoc = [];
  function renderClasses() {
    // Đếm sĩ số một lượt cho mọi lớp (trước: mỗi lớp quét lại cả danh sách học sinh)
    const size = new Map();
    state.students.forEach((s) => size.set(s.classId, (size.get(s.classId) || 0) + 1));
    const sel = document.getElementById('classSchoolFilter'), cur = sel.value;
    const schools = [...new Set(state.classes.map((c) => c.school).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    sel.innerHTML = '<option value="">Tất cả trường</option>' + schools.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    sel.value = schools.includes(cur) ? cur : '';
    const words = foldVi(document.getElementById('classSearch').value).split(/\s+/).filter(Boolean), need = document.getElementById('classStateFilter').value;
    const rows = lopDangLoc = state.classes.filter((c) => {
      if (sel.value && c.school !== sel.value) return false;
      if (need === 'no-teacher' && (c.teacherId || c.teacherName)) return false;
      if (need === 'no-student' && size.get(c.id)) return false;
      const hay = foldVi(`${c.name} ${c.school || ''} ${c.teacherName || ''}`);
      return words.every((x) => hay.includes(x));
    });
    document.getElementById('classCount').textContent = rows.length === state.classes.length ? rows.length : `${rows.length} / ${state.classes.length}`;
    const tbody = document.getElementById('classRows');
    if (!state.classes.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Chưa có lớp học nào.</td></tr>';
      veThanh('classes');
      return;
    }
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Không có lớp nào khớp. Bỏ bớt chữ tìm hoặc chọn "Mọi lớp".</td></tr>';
      veThanh('classes');
      return;
    }
    tbody.innerHTML = rows.map((cl) => {
      const course = state.courses.find((c) => c.id === cl.courseId);
      const studentCount = size.get(cl.id) || 0;
      return `<tr data-id="${esc(cl.id)}">
        ${oChon('classes', cl)}
        <td>${esc(cl.name)}</td>
        <td>${esc(cl.school || '—')}</td>
        <td>${esc(course ? course.name : '—')}</td>
        <td>${esc(cl.teacherName || '—')}</td>
        <td>${studentCount}</td>
        <td>
          <button type="button" class="btn-edit-text" data-edit-class="${cl.id}" aria-label="Sửa lớp ${esc(cl.name)}">Sửa</button>
          <button type="button" class="btn-danger-text" data-del-class="${cl.id}" aria-label="Xoá lớp ${esc(cl.name)}">Xoá</button>
        </td>
      </tr>`;
    }).join('');

    tbody.querySelectorAll('[data-edit-class]').forEach((b) => b.addEventListener('click', () => openClassModal(b.dataset.editClass)));
    tbody.querySelectorAll('[data-del-class]').forEach((b) => b.addEventListener('click', () => deleteClass(b.dataset.delClass)));
    veThanh('classes');
  }

  let classSearchT = 0;
  document.getElementById('classSearch').addEventListener('input', () => { clearTimeout(classSearchT); classSearchT = setTimeout(renderClasses, 160); });
  ['classSchoolFilter', 'classStateFilter'].forEach((id) => document.getElementById(id).addEventListener('change', renderClasses));
  document.getElementById('addClassBtn').addEventListener('click', () => openClassModal(null));

  function openClassModal(id) {
    const cls = id ? state.classes.find((c) => c.id === id) : null;
    modalMode = { type: 'class', editingId: id };
    document.getElementById('modalTitle').textContent = id ? 'Sửa lớp học' : 'Thêm lớp học';

    const courseOptions = state.courses.map((c) =>
      `<option value="${c.id}" ${cls && cls.courseId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`
    ).join('') || '<option value="">(chưa có khoá học nào — tạo khoá học trước)</option>';

    const teacherOptions = '<option value="">— Chưa gán giáo viên —</option>' + state.teachers.map((t) =>
      `<option value="${t.id}" ${cls && cls.teacherId === t.id ? 'selected' : ''}>${esc(t.name || t.email)}</option>`
    ).join('');

    // Danh sách trường gợi ý (datalist) lấy từ chính học sinh đang có trong
    // roster — KHÔNG bắt buộc chọn đúng 1 trong số này (school vẫn là chuỗi
    // tự do, giống f-student-school), chỉ để tránh gõ sai chính tả tạo ra
    // 1 "trường" mới lệch khỏi trường đã có (xem chú thích roster.model.js
    // về lỗi lớp trùng tên bị gộp nhầm giữa các trường).
    const knownSchools = [...new Set(state.students.map((s) => s.school).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));

    document.getElementById('modalBody').innerHTML = `
      <div class="form-group">
        <label for="f-class-name">Tên lớp</label>
        <input type="text" id="f-class-name" class="form-input" placeholder="VD: 6A1" value="${esc(cls ? cls.name : '')}">
      </div>
      <div class="form-group">
        <label for="f-class-school">Trường</label>
        <input type="text" id="f-class-school" class="form-input" list="f-class-school-list" placeholder="VD: TIH Nguyễn Trung Ngạn" value="${esc(cls ? cls.school || '' : '')}">
        <datalist id="f-class-school-list">${knownSchools.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
      </div>
      <div class="form-group">
        <label for="f-class-course">Khoá học</label>
        <select id="f-class-course" class="form-input">${courseOptions}</select>
      </div>
      <div class="form-group">
        <label for="f-class-teacher">Giáo viên phụ trách</label>
        <select id="f-class-teacher" class="form-input">${teacherOptions}</select>
      </div>`;
    showModal();
  }

  async function saveClass() {
    const name = document.getElementById('f-class-name').value.trim();
    const school = document.getElementById('f-class-school').value.trim();
    const courseId = document.getElementById('f-class-course').value;
    const teacherId = document.getElementById('f-class-teacher').value;
    const teacherName = teacherId ? (state.teachers.find((t) => t.id === teacherId) || {}).name || '' : '';
    if (!name) { toast('Vui lòng nhập tên lớp'); return; }
    const data = { name, school, courseId, teacherId, teacherName };
    let savedId = modalMode.editingId;
    try {
      if (modalMode.editingId && unchanged(state.classes.find((x) => x.id === modalMode.editingId), data)) {
        toast('Không có thay đổi nào để lưu');
        closeModal();
        return;
      }
      if (modalMode.editingId) {
        await window.EduRepositories.class.update(modalMode.editingId, data);
        logRosterChange('update_class', modalMode.editingId, { name });
      } else {
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        const id = await window.EduRepositories.class.create(data);
        savedId = id;
        logRosterChange('create_class', id, { name });
        // Cập nhật classId cho học sinh nếu thêm lớp mới không ảnh hưởng — bỏ qua.
      }
      toast('Đã lưu lớp học');
      closeModal();
    } catch (err) {
      toast(friendlyError(err));
      return;
    }
    await refreshSaved('classes', window.EduRepositories.class, savedId);
  }

  async function deleteClass(id) {
    const hasStudents = state.students.some((s) => s.classId === id);
    if (hasStudents && !confirm('Lớp này đang có học sinh. Vẫn xoá lớp (học sinh sẽ không còn gắn lớp)?')) return;
    if (!hasStudents && !confirm('Xoá lớp học này?')) return;
    try {
      await window.EduRepositories.class.remove(id);
      logRosterChange('delete_class', id);
      toast('Đã xoá lớp học');
      dropOne('classes', id);
    } catch (err) {
      toast(friendlyError(err));
    }
  }

  // ============================================================
  // RENDER: HỌC SINH (students_roster)
  // ============================================================
  /** Áp 2/3 bộ lọc (Trường/Lớp/GV phụ trách) lên students_roster, BỎ QUA
   * đúng 1 bộ lọc truyền vào — dùng để tính option còn HỢP LỆ cho CHÍNH bộ
   * lọc đó (vd tính lại "Tất cả lớp" theo đúng 2 điều kiện Trường+GV đang
   * chọn). Nhờ vậy 3 dropdown LUÔN cascading với nhau: chọn 1 GV thì Trường
   * và Lớp tự thu hẹp về đúng phạm vi GV đó đang dạy (và ngược lại) — tránh
   * nhầm lớp/học sinh giữa các giáo viên trùng tên lớp (vd "4A1" của 2
   * trường khác nhau, hay bị lẫn). Đọc trực tiếp
   * students_roster (không phải "classes"/"teachers") để luôn khớp ĐÚNG
   * dữ liệu đang hiện trong bảng bên dưới, kể cả khi lệch với "classes".
   */
  function studentsForFilterOptions({ skipSchool, skipClass, skipTeacher } = {}) {
    const schoolFilter = skipSchool ? '' : document.getElementById('studentSchoolFilter').value;
    const classFilter = skipClass ? '' : document.getElementById('studentClassFilter').value;
    const teacherFilter = skipTeacher ? '' : document.getElementById('studentTeacherFilter').value;
    return state.students.filter((s) => {
      if (schoolFilter && s.school !== schoolFilter) return false;
      if (classFilter && s.classId !== classFilter) return false;
      if (teacherFilter === '__none__' && s.teacherName) return false;
      if (teacherFilter && teacherFilter !== '__none__' && s.teacherName !== teacherFilter) return false;
      return true;
    });
  }

  function renderStudentSchoolFilter() {
    const sel = document.getElementById('studentSchoolFilter');
    const current = sel.value;
    const pool = studentsForFilterOptions({ skipSchool: true });
    const schools = [...new Set(pool.map((s) => s.school).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    sel.innerHTML = '<option value="">Tất cả trường</option>' + schools.map((s) =>
      `<option value="${esc(s)}" ${s === current ? 'selected' : ''}>${esc(s)}</option>`
    ).join('');
    // Lớp/GV vừa chọn khiến trường đang chọn không còn học sinh nào khớp —
    // tự bỏ chọn thay vì để lọc ra danh sách rỗng khó hiểu.
    if (current && !schools.includes(current)) sel.value = '';
  }

  function renderStudentClassFilter() {
    const sel = document.getElementById('studentClassFilter');
    const current = sel.value;
    const pool = studentsForFilterOptions({ skipClass: true });
    // Gom theo classId, nhóm theo Trường (<optgroup>) để cùng 1 tên lớp
    // (vd "4A1") ở 2 trường khác nhau hiện RÕ RÀNG là 2 lựa chọn tách biệt,
    // không còn gây nhầm lẫn như dropdown phẳng trước đây.
    const byId = new Map();
    pool.forEach((s) => {
      if (!s.classId) return; // học sinh cũ thiếu classId — không đưa vào lọc theo lớp
      if (!byId.has(s.classId)) byId.set(s.classId, { id: s.classId, name: s.className || '(chưa đặt tên)', school: s.school || '(chưa gán trường)' });
    });
    const groups = new Map();
    byId.forEach((c) => {
      if (!groups.has(c.school)) groups.set(c.school, []);
      groups.get(c.school).push(c);
    });
    const schoolNames = [...groups.keys()].sort((a, b) => a.localeCompare(b, 'vi'));
    let html = '<option value="">Tất cả lớp</option>';
    schoolNames.forEach((school) => {
      const opts = groups.get(school)
        .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        .map((c) => `<option value="${esc(c.id)}" ${c.id === current ? 'selected' : ''}>${esc(c.name)}</option>`)
        .join('');
      html += `<optgroup label="${esc(school)}">${opts}</optgroup>`;
    });
    sel.innerHTML = html;
    if (current && !byId.has(current)) sel.value = '';
  }

  function renderStudentTeacherFilter() {
    const sel = document.getElementById('studentTeacherFilter');
    const current = sel.value;
    const pool = studentsForFilterOptions({ skipTeacher: true });
    const teacherNames = [...new Set(pool.map((s) => s.teacherName).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    const hasNone = pool.some((s) => !s.teacherName);
    sel.innerHTML = '<option value="">Tất cả GV phụ trách</option>'
      + (hasNone ? `<option value="__none__" ${current === '__none__' ? 'selected' : ''}>— Chưa gán GV —</option>` : '')
      + teacherNames.map((t) => `<option value="${esc(t)}" ${t === current ? 'selected' : ''}>${esc(t)}</option>`).join('');
    if (current === '__none__' && !hasNone) sel.value = '';
    else if (current && current !== '__none__' && !teacherNames.includes(current)) sel.value = '';
  }

  /** Gọi khi 1 trong 3 dropdown Trường/Lớp/GV đổi — tính lại option của CẢ
   * 3 (cascading, xem studentsForFilterOptions()) rồi mới lọc bảng. */
  function onStudentFacetFilterChange() {
    renderStudentSchoolFilter();
    renderStudentClassFilter();
    renderStudentTeacherFilter();
    renderStudents();
  }

  // Vẽ tối đa STUDENT_PAGE dòng, "Hiện thêm" để xem tiếp — trước đây mỗi phím gõ vẽ lại ~2.800 dòng + gắn ~5.600 listener.
  const STUDENT_PAGE = 200;
  let studentShown = STUDENT_PAGE;
  const foldVi = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  function filteredStudents() {
    const q = foldVi(document.getElementById('studentSearch').value.trim());
    const st = document.getElementById('studentStatusFilter') ? document.getElementById('studentStatusFilter').value : '';
    return studentsForFilterOptions().filter((s) => {
      if (st && (s.status === 'active' ? 'active' : 'inactive') !== st) return false;
      if (q && !foldVi(`${s.name} ${s.mssv} ${s.school || ''}`).includes(q)) return false; // gõ không dấu cũng tìm được
      return true;
    });
  }
  /** Xuất danh sách ĐANG LỌC ra Excel từ dữ liệu đã tải (0 lượt đọc). Cột trùng tên với mẫu "Nạp từ Excel" để nạp lại được. */
  function exportStudentsXlsx() {
    const rows = filteredStudents();
    if (!rows.length) { toast('Không có học sinh nào để xuất.'); return; }
    if (!window.XLSX) { toast('Chưa tải xong phần xuất Excel, thử lại sau vài giây.'); return; }
    luuExcelHocSinh(rows, 'hoc-sinh');
    toast(`Đã xuất ${rows.length} học sinh`);
  }
  function luuExcel(tenFile, tenTab, dong, rong) {
    const ws = XLSX.utils.aoa_to_sheet(dong);
    ws['!cols'] = rong.map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new(), d = new Date(), p = (n) => String(n).padStart(2, '0');
    XLSX.utils.book_append_sheet(wb, ws, tenTab);
    XLSX.writeFile(wb, `${tenFile}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}${/^sao-luu/.test(tenFile) ? `-${p(d.getHours())}${p(d.getMinutes())}` : ''}.xlsx`);
  }
  function luuExcelHocSinh(rows, tenFile) {
    const by = (a, b) => String(a || '').localeCompare(String(b || ''), 'vi', { numeric: true });
    const data = rows.slice().sort((a, b) => by(a.school, b.school) || by(a.className, b.className) || by(a.name, b.name))
      .map((s) => [s.mssv || '', s.name || '', s.school || '', s.className || '', s.teacherName || '', s.status === 'active' ? 'Đang học' : 'Ngừng học']);
    luuExcel(tenFile, 'HocSinh', [['MSSV', 'Họ và tên', 'Trường', 'Lớp', 'GV phụ trách', 'Trạng thái']].concat(data), [14, 28, 30, 10, 24, 12]);
  }
  document.getElementById('exportStudentsXlsxBtn').addEventListener('click', exportStudentsXlsx);

  let emDangLoc = [];
  function renderStudents(keepShown) {
    if (!keepShown) studentShown = STUDENT_PAGE;
    const filtered = emDangLoc = filteredStudents();
    veThanh('students');
    document.getElementById('studentCount').textContent = filtered.length === state.students.length ? `${filtered.length}` : `${filtered.length} / ${state.students.length}`;
    const tbody = document.getElementById('studentRows');
    const more = document.getElementById('studentMore');
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">Không tìm thấy học sinh nào.</td></tr>';
      if (more) more.hidden = true;
      return;
    }
    tbody.innerHTML = filtered.slice(0, studentShown).map((s) => {
      const statusOk = s.status === 'active';
      return `<tr data-id="${esc(s.id)}">
        ${oChon('students', s)}
        <td>${esc(s.mssv || '—')}</td>
        <td>${esc(s.name)}</td>
        <td>${esc(s.school || '—')}</td>
        <td>${esc(s.className || '—')}</td>
        <td>${esc(s.teacherName || '—')}</td>
        <td><span class="badge ${statusOk ? 'active' : 'inactive'}">${statusOk ? 'Đang học' : 'Ngừng học'}</span></td>
        <td class="row-acts">
          <button type="button" class="btn-edit-text" data-edit-student="${esc(s.id)}" aria-label="Sửa ${esc(s.name)}">Sửa</button>
          <button type="button" class="btn-danger-text" data-del-student="${esc(s.id)}" aria-label="Xoá ${esc(s.name)}">Xoá</button>
        </td>
      </tr>`;
    }).join('');
    if (more) {
      const left = filtered.length - Math.min(studentShown, filtered.length);
      more.hidden = left <= 0;
      more.innerHTML = left > 0 ? `<button type="button" class="btn btn-ghost" id="studentMoreBtn">Hiện thêm ${Math.min(STUDENT_PAGE, left)} học sinh</button> <span>đang hiện ${studentShown} / ${filtered.length}</span>` : '';
    }
  }
  // Gắn 1 lần cho cả bảng (event delegation) thay vì mỗi dòng mỗi lần vẽ
  document.getElementById('studentRows').addEventListener('click', (e) => {
    const ed = e.target.closest('[data-edit-student]'), del = e.target.closest('[data-del-student]');
    if (ed) openStudentModal(ed.dataset.editStudent);
    else if (del) deleteStudent(del.dataset.delStudent);
  });
  document.getElementById('studentMore').addEventListener('click', (e) => {
    if (!e.target.closest('#studentMoreBtn')) return;
    studentShown += STUDENT_PAGE;
    renderStudents(true);
  });
  let searchT = 0;
  document.getElementById('studentSearch').addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(() => renderStudents(), 160); });
  document.getElementById('studentStatusFilter').addEventListener('change', () => renderStudents());
  document.getElementById('studentClassFilter').addEventListener('change', onStudentFacetFilterChange);
  document.getElementById('studentSchoolFilter').addEventListener('change', onStudentFacetFilterChange);
  document.getElementById('studentTeacherFilter').addEventListener('change', onStudentFacetFilterChange);
  document.getElementById('addStudentBtn').addEventListener('click', () => openStudentModal(null));

  // ============================================================
  // XUẤT JSON TĨNH cho index.html (js/lobby-roster.js đọc file này
  // thay vì gọi Firestore trực tiếp — xem ghi chú đầu file
  // js/lobby-roster.js để biết lý do: tránh nổ quota đọc Firestore
  // (mỗi lần mở/tải lại index.html trước đây tốn 1 lượt đọc × số học
  // sinh "active"). File xuất ra là NGUỒN TĨNH — sau khi tải file này
  // (exportRosterJson() dưới đây), chép đè vào
  // data/roster/students-active.json rồi commit + push lên GitHub.
  // ============================================================
  function buildRosterExportPayload() {
    const students = state.students
      .filter((s) => s.status === 'active' && s.name)
      .map((s) => ({ school: s.school || '', className: s.className || '', name: s.name }))
      .sort((a, b) =>
        String(a.school).localeCompare(String(b.school), 'vi') ||
        String(a.className).localeCompare(String(b.className), 'vi') ||
        String(a.name).localeCompare(String(b.name), 'vi'));

    return {
      version: new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14),
      generatedAt: new Date().toISOString(),
      count: students.length,
      students,
    };
  }

  function exportRosterJson() {
    const payload = buildRosterExportPayload();
    if (!payload.count) {
      toast('Chưa có học sinh "Đang học" nào để xuất.');
      return;
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students-active.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    logRosterChange('export_json', null, { count: payload.count });
    toast(`Đã tải file — chép đè vào data/roster/students-active.json rồi commit + push lên GitHub (${payload.count} học sinh).`);
  }

  document.getElementById('exportRosterJsonBtn').addEventListener('click', exportRosterJson);

  /** Đưa danh sách lên trang làm bài qua Apps Script (apps/src/70-github.gs → publishRoster_),
   *  thay cho tải file + commit + push tay. Apps Script tự ghi nhật ký publish_roster. */
  async function publishRoster() {
    const payload = buildRosterExportPayload();
    if (!payload.count) {
      toast('Chưa có học sinh "Đang học" nào để cập nhật.');
      return;
    }
    if (!confirm(`Cập nhật danh sách ${payload.count} học sinh "Đang học" cho trang làm bài? Học sinh thấy sau khoảng 1–2 phút.`)) return;
    const btn = document.getElementById('publishRosterBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang cập nhật…';
    try {
      const content = JSON.stringify(payload, null, 2);
      if (rosterMode() === 'class-code') {
        // Không đẩy tên lên file công khai — cấp mã từng lớp (giữ mã cũ) + tải CSV mã lớp để phát
        const res = await window.EduAppsScript.call('publishRosterCodes', { content }, { timeoutMs: 2 * 60 * 1000 });
        downloadClassCodesCsv(res.classes);
        toast(`Đã cập nhật ${res.students} học sinh / ${res.classes.length} lớp — đã tải file mã lớp để phát cho giáo viên.`);
        return;
      }
      if (rosterMode() === 'school-code') {
        // Không đẩy tên lên file công khai — mỗi trường 1 mã (giữ mã cũ) + tải CSV mã trường để phát
        const res = await window.EduAppsScript.call('publishRosterCodes', { content }, { timeoutMs: 2 * 60 * 1000 });
        downloadSchoolCodesCsv(res.schools || []);
        toast(`Đã cập nhật ${res.students} học sinh / ${(res.schools || []).length} trường — đã tải file mã trường để phát cho giáo viên.`);
        return;
      }
      await window.EduAppsScript.call('publishRoster', { content }, { timeoutMs: 2 * 60 * 1000 });
      if (trialSchoolCode()) {
        // Chạy thử: vẫn giữ file công khai như cũ, cấp thêm mã trường để thử index.html?ma-truong
        const res = await window.EduAppsScript.call('publishRosterCodes', { content }, { timeoutMs: 2 * 60 * 1000 });
        downloadSchoolCodesCsv(res.schools || []);
        toast(`Đã cập nhật ${payload.count} học sinh và cấp mã cho ${(res.schools || []).length} trường (chạy thử) — đã tải file mã trường.`);
        return;
      }
      toast(`Đã cập nhật ${payload.count} học sinh — trang làm bài thấy sau khoảng 1–2 phút.`);
    } catch (err) {
      console.error('[roster-manager] Cập nhật roster thất bại:', err);
      // Chế độ mã: không gợi ý xuất JSON để tự đẩy lên (sẽ lộ tên học sinh ra file công khai)
      toast('Cập nhật thất bại: ' + (window.eduErrorText ? eduErrorText(err) : err.message)
        + (rosterMode() === 'public-json' ? ' — dùng "Xuất JSON (thủ công)" để dự phòng.' : ''));
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i> Cập nhật cho học sinh';
    }
  }
  document.getElementById('publishRosterBtn').addEventListener('click', publishRoster);

  function rosterMode() {
    return (window.EduBackend && window.EduBackend.roster && window.EduBackend.roster.mode) || 'public-json';
  }

  /** Chạy thử mã trường trên trang này: thêm ?ma-truong vào địa chỉ (không cần đổi cấu hình). */
  function trialSchoolCode() {
    try { return new URLSearchParams(location.search).has('ma-truong'); } catch (e) { return false; }
  }

  /** File mã lớp (Trường, Lớp, Mã, Số HS) — BOM để Excel đọc đúng tiếng Việt. */
  function downloadClassCodesCsv(classes) {
    downloadCodesCsv('ma-lop', [['Trường', 'Lớp', 'Mã lớp', 'Số học sinh']].concat(
      classes.map((c) => [c.school, c.className, c.code, c.count])));
  }
  /** File mã trường (Trường, Mã trường, Số lớp, Số HS). */
  function downloadSchoolCodesCsv(schools) {
    downloadCodesCsv('ma-truong', [['Trường', 'Mã trường', 'Số lớp', 'Số học sinh']].concat(
      schools.map((x) => [x.school, x.code, x.classes, x.count])));
  }
  function downloadCodesCsv(prefix, rows) {
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = rows.map((r) => r.map(cell).join(','));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // ============================================================
  // NẠP HỌC SINH TỪ FILE EXCEL (.xlsx/.xls) — đọc bằng SheetJS ngay
  // trên trình duyệt, KHÔNG dùng file làm nguồn dữ liệu thường trực:
  // chỉ dùng 1 LẦN để đổ vào Firestore (students_roster), sau đó
  // trang danh sách học sinh vẫn hiển thị dữ liệu Firestore như bình
  // thường. Đây là nơi DUY NHẤT trong hệ thống có nút nạp Excel —
  // KHÔNG đặt ở index.html (trang học sinh làm bài) để tránh lộ thao
  // tác quản trị ra màn hình công khai.
  // ============================================================
  const IMPORT_HEADER_ALIASES = {
    mssv:      ['mssv', 'ma so hoc sinh', 'ma hoc sinh', 'ma so sinh vien', 'id', 'student id'],
    name:      ['ho va ten', 'hovaten', 'hoten', 'ten', 'ten hoc sinh', 'name', 'fullname', 'hotenhocsinh'],
    school:    ['truong', 'ten truong', 'truonghoc', 'school'],
    className: ['lop', 'ten lop', 'class', 'classname'],
  };
  let pendingImportRows = []; // kết quả phân tích, chờ người dùng bấm "Nạp danh sách"
  let pendingImportFormat = 'flat'; // 'flat' (1 sheet, 1 hàng tiêu đề) | 'classSheet' (mỗi sheet = 1 lớp, kiểu FORM QUẢN LÝ LỚP)

  function stripDiacritics(str) {
    return String(str ?? '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase().trim().replace(/\s+/g, ' ');
  }

  /** Chuẩn hoá tên cột thành 1 khoá chỉ gồm a-z0-9 — dùng riêng để dò tiêu
   * đề dạng "classSheet" (VD "MÃ SỐ HS" -> "masohs", "HỌ & TÊN " -> "hoten"),
   * vì các mẫu này có thêm khoảng trắng/ký tự "&" mà bảng alias của định
   * dạng "flat" phía trên không cover hết. */
  function normalizeHeaderKey(cell) {
    return stripDiacritics(cell).replace(/[^a-z0-9]/g, '');
  }

  function matchImportHeader(cell) {
    const norm = stripDiacritics(cell);
    for (const key of Object.keys(IMPORT_HEADER_ALIASES)) {
      if (IMPORT_HEADER_ALIASES[key].includes(norm)) return key;
    }
    return null;
  }

  function parseFlatWorkbook(workbook) {
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!rows.length) throw new Error('File Excel không có dữ liệu.');

    const colMap = {};
    rows[0].forEach((cell, idx) => {
      const key = matchImportHeader(cell);
      if (key) colMap[key] = idx;
    });
    if (colMap.name === undefined) {
      throw new Error('Không tìm thấy cột "Họ và tên". Đặt tên cột: MSSV / Trường / Lớp / Họ và tên.');
    }

    const cell = (row, key) => (colMap[key] !== undefined ? String(row[colMap[key]] ?? '').trim() : '');
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const name = cell(row, 'name');
      if (!name && !cell(row, 'mssv')) continue; // dòng trống hoàn toàn
      out.push({ mssv: cell(row, 'mssv'), name, school: cell(row, 'school'), className: cell(row, 'className') });
    }
    if (!out.length) throw new Error('Không đọc được học sinh nào (kiểm tra cột "Họ và tên").');
    return out;
  }

  /* ------------------------------------------------------------
     ĐỊNH DẠNG "classSheet": file kiểu FORM QUẢN LÝ LỚP (mỗi sheet là
     1 lớp — ô A1 = "TRƯỜNG", A2 = "LỚP:", có hàng tiêu đề "MÃ SỐ HS" /
     "HỌ & TÊN" và 1 ô "TÊN GV ..." — xem On_Tap_MOS/FORM QUẢN LÝ LỚP
     4.xlsx). Nhận diện TỰ ĐỘNG (không cần người dùng chọn định dạng) để
     tận dụng luôn dữ liệu Trường/Lớp/GV có sẵn trong file thay vì bắt
     nhập lại — bấm cùng 1 nút "Nạp từ Excel" cho cả 2 kiểu file.
     ------------------------------------------------------------ */
  const CLASS_SHEET_SKIP_SHEETS = ['CÔNG CỤ ÔN TẬP', 'BÁO GIẢNG']; // sheet tiện ích, không phải danh sách lớp

  function parseClassSheetWorkbook(workbook) {
    const out = [];
    for (const sheetName of workbook.SheetNames) {
      if (CLASS_SHEET_SKIP_SHEETS.some((s) => stripDiacritics(s) === stripDiacritics(sheetName))) continue;
      const ws = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      if (!rows.length || normalizeHeaderKey(rows[0][0]) !== 'truong') continue; // không đúng cấu trúc mong đợi

      const school = String((rows[0] || [])[1] || '').trim();
      const className = String((rows[1] || [])[1] || '').trim();
      if (!className) continue;
      const teacherName = window.EduModels.TeacherMatch.nameFromSheet(rows);

      // Dò hàng tiêu đề chứa "MÃ SỐ HS" trong vài hàng đầu (không cố định
      // số hàng — file mẫu có 4 hàng banner/merge phía trên hàng tiêu đề).
      let headerIdx = -1, colMssv = -1, colName = -1;
      for (let i = 0; i < Math.min(rows.length, 12); i++) {
        const normRow = rows[i].map(normalizeHeaderKey);
        const mIdx = normRow.indexOf('masohs');
        if (mIdx !== -1) {
          headerIdx = i; colMssv = mIdx;
          colName = normRow.findIndex((h) => h === 'hoten' || h === 'hovaten');
          break;
        }
      }
      if (headerIdx === -1 || colName === -1) continue; // sheet lạ — bỏ qua an toàn, không đoán bừa cột

      // LƯU Ý: ngay sau hàng tiêu đề còn 5 hàng phụ (THỨ/NGÀY/TÊN GV/BÀI
      // DẠY/ĐÃ HOÀN THÀNH — thuộc khối lịch giảng dạy, KHÔNG phải học
      // sinh) có cột MÃ SỐ HS/HỌ & TÊN trống — phải BỎ QUA (không dừng)
      // các hàng này trước khi gặp học sinh đầu tiên. Ngược lại, phía
      // DƯỚI danh sách học sinh thật, sheet có sẵn các hàng "trắng" đã
      // đánh số thứ tự tiếp (VD "IC3 - 30", "IC3 - 31"...) nhưng KHÔNG
      // có tên — đây là chỗ trống định dạng sẵn cho HS mới, phải DỪNG
      // ngay khi gặp (không phải bỏ qua) một khi đã bắt đầu đọc được học
      // sinh thật. Vì vậy: bỏ qua hàng trống TRƯỚC khi có học sinh đầu
      // tiên, nhưng dừng hẳn ở hàng trống ĐẦU TIÊN sau khi đã có học sinh.
      let started = false;
      for (let i = headerIdx + 1; i < rows.length; i++) {
        const row = rows[i];
        const mssv = String(row[colMssv] || '').trim();
        const name = String(row[colName] || '').trim();
        if (!name) {
          if (started) break; // hết danh sách học sinh thật của lớp này
          continue; // vẫn đang ở vùng hàng phụ phía trên, chưa tới học sinh
        }
        started = true;
        out.push({ mssv, name, school, className, teacherName });
      }
    }
    return out;
  }

  function parseImportWorkbook(workbook) {
    const classSheetRows = parseClassSheetWorkbook(workbook);
    if (classSheetRows.length) return { format: 'classSheet', rows: classSheetRows };
    return { format: 'flat', rows: parseFlatWorkbook(workbook) };
  }

  /** Suy ra "Khối X" từ số đầu tiên trong tên lớp (VD "4A1" -> khối 4) —
   * chỉ dùng cho định dạng classSheet để tự động điền tab "Khoá học",
   * KHÔNG áp dụng cho định dạng flat (tránh tạo khoá học không rõ nguồn
   * gốc từ 1 dòng Excel đơn lẻ không có ngữ cảnh khối lớp). */
  function courseGradeFromClassName(className) {
    const m = String(className || '').match(/(\d+)/);
    return m ? m[1] : '';
  }
  // Tên khoá học đặt "Khoá học Khối N" (KHÔNG để trần "Khối N") — để trần
  // dễ nhầm với tên LỚP (khái niệm khác: "Khối" là cấp học, "Lớp" là lớp cụ
  // thể như "3/11"), người dùng phản ánh nhìn tên khoá học "Khối 3" cứ như
  // đang xem tên lớp, thiếu logic. Xem thêm renameGenericCourseNames() —
  // hàm tự đổi lại các khoá học cũ đã lỡ tạo theo tên trần này.
  function courseInfoForGrade(grade) {
    const g = parseInt(grade, 10);
    if (!g) return null;
    return { name: `Khoá học Khối ${g}`, level: g <= 5 ? 'tieu_hoc' : 'thcs' };
  }

  /** Slug an toàn để dùng làm ID Firestore (chỉ a-z0-9 và dấu gạch ngang). */
  function docIdSlug(str) {
    const s = stripDiacritics(str).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || 'x';
  }

  /** ID học sinh dự kiến sẽ ghi vào Firestore — QUAN TRỌNG: file dạng
   * classSheet dùng "Mã số HS" kiểu "IC3 - 1" chỉ đánh số LẠI TỪ ĐẦU ở
   * mỗi lớp (không duy nhất toàn trường) — nếu dùng thẳng làm ID như định
   * dạng "flat" thì học sinh IC3-1 của lớp 4A1 và 4A2 sẽ GHI ĐÈ lẫn nhau.
   * Ghép thêm tên lớp vào khoá để đảm bảo duy nhất, đồng thời khoá này ổn
   * định qua các lần nạp lại (nạp lại cùng file → cập nhật, không tạo trùng).
   *
   * SỬA (phát hiện qua báo cáo "K4 chỉ có 4 học sinh mới" dù nạp 92 dòng):
   * ghép thêm TÊN TRƯỜNG vào khoá — nhiều trường DÙNG CHUNG tên lớp kiểu
   * "4A5"/"4A3" (khuôn "FORM QUẢN LÝ LỚP" đánh số lại từ đầu mỗi trường,
   * đã xác nhận trong data/roster/students-active.json: "4A3"/"4A5" tồn
   * tại ở CẢ "TIH VÕ VĂN TẦN" lẫn "TIH NGUYỄN TRUNG NGẠN"), nên khoá cũ
   * (chỉ lớp + mã số) của "4A5" trường A và "4A5" trường B TRÙNG NHAU —
   * nạp lớp "4A5" của 1 trường sẽ vô tình khớp trúng ID học sinh của
   * TRƯỜNG KHÁC, bị xếp nhầm "Cập nhật" thay vì "Mới", rồi GHI ĐÈ (merge)
   * lên đúng bản ghi của trường kia khi bấm Nạp — chính là nguyên nhân
   * "chỉ 4 học sinh mới" dù cả lớp thật ra là học sinh mới hoàn toàn.
   * Học sinh ĐÃ NẠP trước đây (khoá cũ, không có trường) vẫn được nhận
   * diện đúng qua fallback so khớp tên+lớp+TRƯỜNG bên dưới (dùng existingId
   * gốc để cập nhật, không đổi ID) — chỉ học sinh MỚI TẠO từ giờ mới dùng
   * khoá mới (có trường) để tránh trùng lặp về sau. */
  function studentDocIdFor(r, format) {
    if (format === 'classSheet') return `${docIdSlug(r.school)}_${docIdSlug(r.className)}_${docIdSlug(r.mssv || r.name)}`;
    if (!r.mssv) return null;
    // Định dạng flat: MSSV trùng giữa hai trường thì mã chỉ có MSSV ghi đè học sinh trường kia, và firestore.rules từ chối
    // cả lần nạp. Học sinh đã nạp trước đây khớp theo MSSV + trường (existingId) nên giữ mã cũ, không tạo trùng.
    return r.school ? `${docIdSlug(r.school)}_${docIdSlug(r.mssv)}` : r.mssv;
  }

  /** Gắn nhãn new/update/skip cho từng dòng đã đọc, dựa trên dữ liệu hiện có trong state. */
  function classifyImportRows(rows, format) {
    // Tên GV trong file → tài khoản, tính 1 lần cho mỗi tên (js/models/teacher-match.model.js)
    const matches = new Map();
    const matchTeacher = (name) => {
      if (!matches.has(name)) matches.set(name, window.EduModels.TeacherMatch.findTeacher(name, state.teachers));
      return matches.get(name);
    };
    return rows.map((r) => {
      if (!r.name) return Object.assign({}, r, { action: 'skip', reason: 'Thiếu họ tên' });

      const expectedDocId = studentDocIdFor(r, format);
      // MỌI so khớp với học sinh ĐÃ CÓ đều bắt buộc kèm ĐÚNG TRƯỜNG — tránh
      // nạp lớp "4A5" của trường này lại khớp/ghi đè học sinh "4A5" của
      // trường khác (xem chú thích studentDocIdFor() ở trên).
      const sameSchool = (s) => stripDiacritics(s.school || '') === stripDiacritics(r.school || '');
      let existing = null;
      if (format === 'classSheet') {
        existing = expectedDocId ? state.students.find((s) => s.id === expectedDocId && sameSchool(s)) : null;
      } else {
        existing = r.mssv ? state.students.find((s) => s.mssv && s.mssv.toLowerCase() === r.mssv.toLowerCase() && sameSchool(s)) : null;
      }
      if (!existing) {
        existing = state.students.find((s) => sameSchool(s) && stripDiacritics(s.name) === stripDiacritics(r.name)
          && stripDiacritics(s.className || '') === stripDiacritics(r.className || ''));
      }

      // So khớp lớp THEO CẢ TRƯỜNG lẫn tên — nếu chỉ so tên, 2 trường cùng
      // đặt tên lớp giống nhau (rất phổ biến, VD "4A1") sẽ bị coi là CÙNG 1
      // lớp, kéo theo teacherId của lớp đó (Nạp từ Excel, "TÊN GV" trong
      // sheet) bị gán NHẦM cho học sinh ở TRƯỜNG KHÁC — đây chính là lỗi
      // "1 giáo viên bị hiện thêm trường không dạy" ở admin-users.html (mục
      // "Trường được xem" tự suy từ students_roster.teacherId). Xem thêm
      // js/models/roster.model.js.
      const matchedClass = state.classes.find((c) => stripDiacritics(c.name) === stripDiacritics(r.className || '')
        && stripDiacritics(c.school || '') === stripDiacritics(r.school || ''));
      return Object.assign({}, r, {
        action: existing ? 'update' : 'new',
        existingId: existing ? existing.id : null,
        expectedDocId,
        willCreateClass: !!r.className && !matchedClass,
        matchedClassId: matchedClass ? matchedClass.id : null,
        matchedClassTeacher: matchedClass ? { id: matchedClass.teacherId || '', name: matchedClass.teacherName || '' } : null,
      }, format === 'classSheet' ? teacherForRow(r, matchedClass, matchTeacher(r.teacherName || '')) : {});
    });
  }

  /** GV sẽ ghi cho 1 dòng classSheet. Lớp đã có GV thì giữ nguyên người đó; lớp chưa có thì lấy theo file
   *  (nạp lại file là bù được GV cho cả lớp lẫn học sinh đã nạp trước đó). */
  function teacherForRow(r, matchedClass, match) {
    if (matchedClass && matchedClass.teacherId) {
      return { assignTeacher: { id: matchedClass.teacherId, name: matchedClass.teacherName || '' }, teacherCandidates: [], fillClassTeacher: false };
    }
    const t = match.teacher;
    return {
      assignTeacher: t ? { id: t.id, name: t.name } : { id: '', name: r.teacherName || (matchedClass && matchedClass.teacherName) || '' },
      teacherCandidates: match.candidates.map((c) => c.name),
      fillClassTeacher: !!(matchedClass && t),
    };
  }

  /** Lớp nào nạp xong vẫn chưa có tài khoản GV thì nói trước khi bấm Nạp: GV đó sẽ không thấy học sinh của lớp. */
  function teacherWarningHtml(rows) {
    const byMsg = new Map();
    rows.filter((r) => r.action !== 'skip' && !r.assignTeacher.id).forEach((r) => {
      const name = r.assignTeacher.name;
      const msg = !name ? 'file chưa điền tên giáo viên'
        : r.teacherCandidates.length > 1 ? `"${name}" khớp ${r.teacherCandidates.length} tài khoản (${r.teacherCandidates.join(', ')}), cần ghi đủ họ tên`
          : `không có tài khoản giáo viên nào tên "${name}"`;
      if (!byMsg.has(msg)) byMsg.set(msg, new Set());
      byMsg.get(msg).add(r.className);
    });
    if (!byMsg.size) return '';
    const lines = [...byMsg].map(([msg, classes]) => `Lớp <b>${[...classes].map(esc).join(', ')}</b>: ${esc(msg)}.`).join('<br>');
    return `<div class="import-hint import-warn" role="alert"><b>Chưa gắn được giáo viên.</b><br>${lines}<br>
      Nạp bây giờ thì giáo viên chưa thấy các lớp này. Ghi đủ họ tên vào ô "TÊN GV" của file (đúng tên tài khoản đã duyệt) rồi nạp lại, học sinh không bị trùng.</div>`;
  }

  function renderImportPreview() {
    const rows = pendingImportRows;
    const isClassSheet = pendingImportFormat === 'classSheet';
    const nNew = rows.filter((r) => r.action === 'new').length;
    const nUpdate = rows.filter((r) => r.action === 'update').length;
    const nSkip = rows.filter((r) => r.action === 'skip').length;
    const newClasses = [...new Set(rows.filter((r) => r.willCreateClass).map((r) => r.className))];
    // Chỉ tính khoá học MỚI (Khối X) cho định dạng classSheet — flat không
    // đụng tới tab "Khoá học" để tránh phát sinh dữ liệu không liên quan.
    const newCourseNames = isClassSheet
      ? [...new Set(newClasses.map((cn) => {
          const info = courseInfoForGrade(courseGradeFromClassName(cn));
          return info ? info.name : null;
        }).filter(Boolean))]
      : [];
    const teacherNames = isClassSheet
      ? [...new Set(rows.filter((r) => r.assignTeacher.id).map((r) => r.assignTeacher.name))]
      : [];

    const tagHtml = { new: '<span class="import-tag new">Mới</span>', update: '<span class="import-tag update">Cập nhật</span>', skip: '<span class="import-tag skip">Bỏ qua</span>' };
    const rowsHtml = rows.map((r) => `
      <tr class="${r.action === 'skip' ? 'import-row-err' : r.willCreateClass ? 'import-row-warn' : ''}">
        <td>${tagHtml[r.action]}</td>
        <td>${esc(r.mssv || '—')}</td>
        <td>${esc(r.name || '—')}</td>
        <td>${esc(r.school || '—')}</td>
        <td>${esc(r.className || '—')}${r.willCreateClass ? ' <span class="import-tag update">Lớp mới</span>' : ''}</td>
        ${isClassSheet ? `<td>${esc(r.assignTeacher.name || '—')}${r.assignTeacher.id ? '' : ' <span class="import-tag skip">Chưa gắn</span>'}</td>` : ''}
      </tr>`).join('');

    const formatHint = isClassSheet
      ? `Nhận diện đúng định dạng <b>"FORM QUẢN LÝ LỚP"</b> (mỗi sheet = 1 lớp) — Trường/Lớp/GV phụ trách được đọc thẳng từ file, không cần nhập tay.
         ${newClasses.length ? `Sẽ tự tạo ${newClasses.length} lớp mới: <b>${newClasses.map(esc).join(', ')}</b>.` : ''}
         ${newCourseNames.length ? ` Sẽ tự tạo khoá học: <b>${newCourseNames.map(esc).join(', ')}</b>.` : ''}
         ${teacherNames.length ? ` Giáo viên phụ trách: <b>${teacherNames.map(esc).join(', ')}</b>${teacherNames.length > 1 ? ' — kiểm tra lại nếu 1 lớp chỉ nên có 1 GV' : ''}.` : ''}`
      : `File cần có cột <b>Họ và tên</b> (bắt buộc), và tuỳ chọn <b>MSSV</b>, <b>Trường</b>, <b>Lớp</b>.
         Học sinh trùng MSSV (hoặc trùng Họ tên + Lớp) sẽ được <b>cập nhật</b> thay vì tạo trùng.
         ${newClasses.length ? `Sẽ tự tạo ${newClasses.length} lớp mới: <b>${newClasses.map(esc).join(', ')}</b>.` : ''}`;

    document.getElementById('importModalBody').innerHTML = `
      <div class="import-hint">${formatHint}</div>
      ${isClassSheet ? teacherWarningHtml(rows) : ''}
      <div class="import-summary">
        <div class="import-stat ok"><b>${nNew}</b><span>Học sinh mới</span></div>
        <div class="import-stat"><b>${nUpdate}</b><span>Cập nhật</span></div>
        <div class="import-stat ${nSkip ? 'err' : ''}"><b>${nSkip}</b><span>Bỏ qua</span></div>
      </div>
      <div class="import-preview-scroll">
        <table>
          <thead><tr><th></th><th>MSSV</th><th>Họ tên</th><th>Trường</th><th>Lớp</th>${isClassSheet ? '<th>GV phụ trách</th>' : ''}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;

    const confirmBtn = document.getElementById('importConfirmBtn');
    confirmBtn.disabled = !(nNew + nUpdate);
    confirmBtn.textContent = `Nạp ${nNew + nUpdate} học sinh`;
  }

  function openImportModal() {
    document.getElementById('importModalOverlay').classList.add('show');
  }
  function closeImportModal() {
    document.getElementById('importModalOverlay').classList.remove('show');
    pendingImportRows = [];
    pendingImportFormat = 'flat';
  }
  document.getElementById('importModalCloseBtn').addEventListener('click', closeImportModal);
  document.getElementById('importCancelBtn').addEventListener('click', closeImportModal);
  document.getElementById('importModalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'importModalOverlay') closeImportModal();
  });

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
        const workbook = XLSX.read(ev.target.result, { type: 'array' });
        const parsed = parseImportWorkbook(workbook);
        pendingImportFormat = parsed.format;
        pendingImportRows = classifyImportRows(parsed.rows, parsed.format);
        renderImportPreview();
        openImportModal();
      } catch (err) {
        toast((window.eduErrorText ? eduErrorText(err) : err.message));
      }
    };
    reader.readAsArrayBuffer(file);
  });

  document.getElementById('importConfirmBtn').addEventListener('click', async () => {
    const rows = pendingImportRows.filter((r) => r.action !== 'skip');
    if (!rows.length) return;
    const btn = document.getElementById('importConfirmBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang nạp...';
    const isClassSheet = pendingImportFormat === 'classSheet';
    try {
      const db = window.EduFirebase.db;
      const courseCol = window.EduRepositories.course.col();
      const classCol = window.EduRepositories.class.col();
      const studentCol = window.EduRepositories.studentRoster.col();

      let batch = db.batch();
      let ops = 0;
      // 1 batch Firestore tối đa 500 lệnh: gần đầy thì ghi rồi mở batch mới
      const flushIfFull = async () => { if (ops >= 400) { await batch.commit(); batch = db.batch(); ops = 0; } };

      // 0) (chỉ định dạng classSheet) tự tạo Khoá học theo khối lớp (suy ra
      // từ số trong tên lớp, VD "4A1" -> "Khối 4") nếu chưa có sẵn — giúp
      // tab "Khoá học" có dữ liệu thật thay vì bỏ trống, tận dụng đúng cấu
      // trúc lớp có sẵn trong file thay vì bịa thêm khái niệm mới.
      const courseIdByName = {};
      if (isClassSheet) {
        const neededCourses = new Map();
        rows.forEach((r) => {
          const info = courseInfoForGrade(courseGradeFromClassName(r.className));
          if (info) neededCourses.set(info.name, info);
        });
        for (const info of neededCourses.values()) {
          const existingCourse = state.courses.find((c) => stripDiacritics(c.name) === stripDiacritics(info.name));
          if (existingCourse) { courseIdByName[info.name] = existingCourse.id; continue; }
          // state.courses được nạp lúc mở trang, có thể đã CŨ nếu ai đó vừa
          // nạp Excel tạo cùng khoá học này ở phiên khác — đọc thẳng
          // Firestore lần nữa ngay trước khi tạo để tránh tạo trùng do
          // race condition (xem repairDuplicateCourses() để hiểu lỗi này
          // đã từng xảy ra).
          const freshMatch = await courseCol.where('name', '==', info.name).limit(1).get();
          if (!freshMatch.empty) { courseIdByName[info.name] = freshMatch.docs[0].id; continue; }
          const ref = courseCol.doc();
          batch.set(ref, { name: info.name, level: info.level, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
          courseIdByName[info.name] = ref.id;
          ops++;
          await flushIfFull();
        }
      }

      // 1) Tạo trước các lớp còn thiếu (mỗi cặp TRƯỜNG+tên lớp mới chỉ tạo
      // 1 lần — dùng cặp (school, name) làm khoá, KHÔNG chỉ tên, vì nhiều
      // trường đặt tên lớp giống nhau, VD "4A1"; nếu chỉ khoá theo tên thì
      // "4A1" của trường A và "4A1" của trường B lại dùng chung 1
      // classIdByName/classTeacherByName, khiến GV phụ trách của trường A
      // bị gán NHẦM luôn cho học sinh "4A1" của trường B, xem chú thích
      // matchedClass ở classifyImportRows()) — với định dạng classSheet,
      // gắn luôn courseId vừa có ở bước 0 và GV phụ trách đọc được từ ô
      // "TÊN GV ..." trong sheet (đã đối chiếu với tài khoản giáo viên đã
      // duyệt ở teacherForRow(); không khớp thì chỉ lưu tạm teacherName).
      const classKeyOf = (school, name) => `${school || ''}${name || ''}`;
      const classIdByKey = {};
      const classTeacherByKey = {};
      const newClassKeys = [...new Set(rows.filter((r) => r.willCreateClass).map((r) => classKeyOf(r.school, r.className)))];
      for (const key of newClassKeys) {
        const row = rows.find((r) => classKeyOf(r.school, r.className) === key);
        const { school, className: name } = row;
        const ref = classCol.doc();
        let courseId = '', teacherId = '', teacherName = '';
        if (isClassSheet) {
          const info = courseInfoForGrade(courseGradeFromClassName(name));
          courseId = info ? (courseIdByName[info.name] || '') : '';
          teacherId = row.assignTeacher.id;
          teacherName = row.assignTeacher.name;
        }
        batch.set(ref, window.EduModels.School.withSchoolId({ name, school, courseId, teacherId, teacherName, createdAt: firebase.firestore.FieldValue.serverTimestamp() }));
        classIdByKey[key] = ref.id;
        classTeacherByKey[key] = { id: teacherId, name: teacherName };
        ops++;
        await flushIfFull();
      }

      // Lớp đã có nhưng chưa có GV: điền GV theo file (mỗi lớp 1 lượt ghi)
      const filledClassIds = new Set();
      for (const r of rows) {
        if (!r.fillClassTeacher || filledClassIds.has(r.matchedClassId)) continue;
        filledClassIds.add(r.matchedClassId);
        batch.set(classCol.doc(r.matchedClassId), { teacherId: r.assignTeacher.id, teacherName: r.assignTeacher.name }, { merge: true });
        ops++;
        await flushIfFull();
      }

      // 2) Tạo/cập nhật từng học sinh. Định dạng flat: có MSSV → ID mới là
      // "trường_MSSV", học sinh đã có giữ ID cũ; định dạng classSheet: dùng ID ghép
      // "trường_lớp_mã số hs" (xem studentDocIdFor) vì MSSV trong file này
      // không duy nhất toàn trường, THẬM CHÍ không duy nhất giữa CÁC TRƯỜNG
      // (nhiều trường dùng chung tên lớp "4A5"/"4A3") — tránh học sinh khác
      // lớp/khác TRƯỜNG ghi đè lẫn nhau (lỗi thật đã xảy ra, xem chú thích ở
      // studentDocIdFor()).
      // Bỏ qua học sinh KHÔNG đổi gì so với dữ liệu đang có: nạp lại cùng 1 file Excel
      // trước đây ghi lại TOÀN BỘ (vd 1.466 lượt ghi = ~7% hạn mức ghi/ngày của Spark).
      const studentById = new Map(state.students.map((x) => [x.id, x]));
      let skippedUnchanged = 0;
      for (const r of rows) {
        const key = classKeyOf(r.school, r.className);
        const classId = r.matchedClassId || classIdByKey[key] || '';
        let teacherId = r.matchedClassTeacher ? r.matchedClassTeacher.id : '';
        let teacherName = r.matchedClassTeacher ? r.matchedClassTeacher.name : '';
        if (!r.matchedClassId && classTeacherByKey[key]) {
          teacherId = classTeacherByKey[key].id;
          teacherName = classTeacherByKey[key].name;
        }
        if (r.fillClassTeacher) { teacherId = r.assignTeacher.id; teacherName = r.assignTeacher.name; }
        const data = {
          mssv: r.mssv, name: r.name, school: r.school, className: r.className,
          classId, teacherId, teacherName, status: 'active',
        };
        const prev = studentById.get(r.existingId || r.expectedDocId);
        if (prev && Object.keys(data).every((k) => (prev[k] || '') === (data[k] || ''))) { skippedUnchanged++; continue; }
        let ref;
        if (r.existingId) {
          ref = studentCol.doc(r.existingId);
          batch.set(ref, stamp(data), { merge: true });
        } else if (r.expectedDocId) {
          ref = studentCol.doc(r.expectedDocId);
          batch.set(ref, Object.assign({ createdAt: firebase.firestore.FieldValue.serverTimestamp() }, stamp(data)), { merge: true });
        } else {
          ref = studentCol.doc();
          batch.set(ref, Object.assign({ createdAt: firebase.firestore.FieldValue.serverTimestamp() }, stamp(data)));
        }
        ops++;
        await flushIfFull();
      }
      if (ops > 0) await batch.commit();

      logRosterChange('import_excel', null, { count: rows.length, newClasses: newClassKeys.length, format: pendingImportFormat });
      toast(`Đã nạp ${rows.length} học sinh từ Excel` + (skippedUnchanged ? ` (bỏ qua ${skippedUnchanged} học sinh không thay đổi)` : ''));
      closeImportModal();
      // Nạp Excel ghi thẳng Firestore (khoá học/lớp) → bỏ bản đệm dùng chung của các trang khác
      window.EduRepositories.course.invalidate();
      window.EduRepositories.class.invalidate();
      loadEverything(true);
    } catch (err) {
      toast(friendlyError(err));
    } finally {
      btn.disabled = false;
    }
  });

  function openStudentModal(id) {
    const student = id ? state.students.find((s) => s.id === id) : null;
    modalMode = { type: 'student', editingId: id };
    document.getElementById('modalTitle').textContent = id ? 'Sửa học sinh' : 'Thêm học sinh';

    const classOptions = state.classes.map((c) =>
      `<option value="${c.id}" ${student && student.classId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`
    ).join('') || '<option value="">(chưa có lớp nào — tạo lớp trước)</option>';

    document.getElementById('modalBody').innerHTML = `
      <div class="form-group">
        <label for="f-student-mssv">MSSV</label>
        <input type="text" id="f-student-mssv" class="form-input" placeholder="VD: HS0012" value="${esc(student ? student.mssv : '')}">
      </div>
      <div class="form-group">
        <label for="f-student-name">Họ tên</label>
        <input type="text" id="f-student-name" class="form-input" placeholder="VD: Nguyễn Văn A" value="${esc(student ? student.name : '')}">
        <span class="form-hint">Họ tên phải khớp CHÍNH XÁC với tên học sinh nhập lúc làm bài để hệ thống đối chiếu được kết quả.</span>
      </div>
      <div class="form-group">
        <label for="f-student-school">Trường</label>
        <input type="text" id="f-student-school" class="form-input" placeholder="VD: THCS Nguyễn Du" value="${esc(student ? student.school : '')}">
        <span class="form-hint">Dùng để lọc danh sách Trường → Lớp → Tên ở màn hình học sinh chọn khi bắt đầu làm bài.</span>
      </div>
      <div class="form-group">
        <label for="f-student-class">Lớp</label>
        <select id="f-student-class" class="form-input">${classOptions}</select>
      </div>
      <div class="form-group">
        <label for="f-student-avatar">Ảnh đại diện (URL, tuỳ chọn)</label>
        <input type="text" id="f-student-avatar" class="form-input" placeholder="https://..." value="${esc(student ? student.avatarUrl : '')}">
      </div>
      <div class="form-group">
        <label for="f-student-status">Trạng thái</label>
        <select id="f-student-status" class="form-input">
          <option value="active" ${!student || student.status === 'active' ? 'selected' : ''}>Đang học</option>
          <option value="inactive" ${student && student.status === 'inactive' ? 'selected' : ''}>Ngừng học</option>
        </select>
      </div>`;
    showModal();
  }

  async function saveStudent() {
    const mssv = document.getElementById('f-student-mssv').value.trim();
    const name = document.getElementById('f-student-name').value.trim();
    const school = document.getElementById('f-student-school').value.trim();
    const classId = document.getElementById('f-student-class').value;
    const avatarUrl = document.getElementById('f-student-avatar').value.trim();
    const status = document.getElementById('f-student-status').value;
    if (!name) { toast('Vui lòng nhập họ tên học sinh'); return; }

    const cls = state.classes.find((c) => c.id === classId);
    const data = {
      mssv, name, school, avatarUrl, status,
      classId: classId || '',
      className: cls ? cls.name : '',
      teacherId: cls ? cls.teacherId || '' : '',
      teacherName: cls ? cls.teacherName || '' : '',
    };
    let savedId = modalMode.editingId;
    const trung = window.EduModels.RosterDuplicate.daCo(state.students, data, savedId);
    if (trung && !confirm(`${data.className ? 'Lớp ' + data.className : 'Danh sách'} đã có em "${trung.name}"${trung.mssv ? ' (MSSV ' + trung.mssv + ')' : ''}. Vẫn lưu thêm một em cùng tên?`)) return;
    try {
      if (modalMode.editingId && unchanged(state.students.find((x) => x.id === modalMode.editingId), data)) {
        toast('Không có thay đổi nào để lưu');
        closeModal();
        return;
      }
      if (modalMode.editingId) {
        await window.EduRepositories.studentRoster.update(modalMode.editingId, stamp(data));
        logRosterChange('update_student', modalMode.editingId, { name });
      } else {
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        const id = await window.EduRepositories.studentRoster.create(stamp(data));
        savedId = id;
        logRosterChange('create_student', id, { name });
      }
      toast('Đã lưu học sinh');
      closeModal();
    } catch (err) {
      toast(friendlyError(err));
      return;
    }
    await refreshSaved('students', window.EduRepositories.studentRoster, savedId);
  }

  async function deleteStudent(id) {
    const student = state.students.find((s) => s.id === id);
    if (!confirm(`Xoá học sinh "${student ? student.name : ''}" khỏi danh sách?`)) return;
    try {
      await window.EduRepositories.studentRoster.remove(id);
      if (myProfile && myProfile.role === 'admin') window.EduRosterCache.markDeleted(id);
      logRosterChange('delete_student', id);
      toast('Đã xoá học sinh');
      dropOne('students', id);
    } catch (err) {
      toast(friendlyError(err));
    }
  }

  // ============================================================
  // XOÁ NHIỀU: tích dòng, chọn hết theo bộ lọc, tìm học sinh trùng (30/12/2026)
  // ============================================================
  // Chi phí: xoá N bản ghi = N lượt ghi Firestore, thêm 1 lượt ghi dấu bản chụp và 1 lần gọi nhật ký cho cả lượt. Không đọc lại gì.
  const chon = { courses: new Set(), classes: new Set(), students: new Set() };
  const NHOM = {
    courses: { ten: 'khoá học', dang: () => (myProfile && myProfile.role === 'admin' ? state.courses : []), repo: () => window.EduRepositories.course },
    classes: { ten: 'lớp', dang: () => lopDangLoc, repo: () => window.EduRepositories.class },
    students: { ten: 'học sinh', dang: () => emDangLoc, repo: () => window.EduRepositories.studentRoster },
  };
  let dangXoa = false;

  function oChon(k, x) {
    return `<td class="o-chon"><input type="checkbox" data-chon="${esc(x.id)}" aria-label="Chọn ${esc(x.name)}"${chon[k].has(x.id) ? ' checked' : ''}></td>`;
  }
  /** Vẽ lại thanh "đã chọn". Đổi bộ lọc thì bỏ chọn những dòng không còn trong danh sách: không bao giờ xoá dòng đang bị ẩn. */
  function veThanh(k) {
    const el = document.querySelector(`[data-xn="${k}"]`), dau = document.querySelector(`[data-chon-het="${k}"]`), ds = NHOM[k].dang(), con = new Set(ds.map((x) => x.id));
    chon[k].forEach((id) => { if (!con.has(id)) chon[k].delete(id); });
    const n = chon[k].size, ten = NHOM[k].ten, so = (x) => x.toLocaleString('vi-VN');
    dau.checked = n > 0 && n === ds.length; dau.indeterminate = n > 0 && n < ds.length; dau.hidden = !ds.length;
    el.hidden = !ds.length; el.classList.toggle('co-chon', n > 0);
    const an = k === 'students' ? ds.slice(studentShown).filter((x) => chon[k].has(x.id)).length : 0;
    el.innerHTML = (n ? `<span role="status">Đã chọn <b>${so(n)}</b> ${ten}${an ? `, gồm ${so(an)} em chưa hiện trên bảng` : ''}</span>` : `<span>Tích ô đầu dòng để chọn nhiều ${ten}.</span>`)
      + (n < ds.length ? `<button type="button" class="xn-b" data-xn-viec="het">Chọn hết ${so(ds.length)} ${ten}${ds.length < state[k].length ? ' đang lọc' : ''}</button>` : '')
      + (n ? `<button type="button" class="xn-b" data-xn-viec="bo">Bỏ chọn</button><button type="button" class="xn-b xn-do" data-xn-viec="xoa"${dangXoa ? ' disabled' : ''}>Xoá ${so(n)} ${ten}</button>` : '');
    document.querySelectorAll(`#panel-${k} [data-chon]`).forEach((c) => { c.checked = chon[k].has(c.dataset.chon); c.closest('tr').classList.toggle('dang-chon', c.checked); });
  }
  Object.keys(NHOM).forEach((k) => {
    const panel = document.getElementById('panel-' + k);
    panel.addEventListener('change', (e) => {
      const c = e.target;
      if (c.matches('[data-chon]')) { chon[k][c.checked ? 'add' : 'delete'](c.dataset.chon); veThanh(k); }
      if (c.matches('[data-chon-het]')) { chon[k] = new Set(c.checked ? NHOM[k].dang().map((x) => x.id) : []); veThanh(k); }
    });
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-xn-viec]');
      if (!b) return;
      if (b.dataset.xnViec === 'xoa') { xoaNhieu(k, [...chon[k]]); return; }
      chon[k] = new Set(b.dataset.xnViec === 'het' ? NHOM[k].dang().map((x) => x.id) : []); veThanh(k);
    });
  });

  function canhBaoXoa(k, ids) {
    const s = new Set(ids), out = [];
    if (ids.length === state[k].length && ids.length > 1) out.push(`Đây là toàn bộ ${NHOM[k].ten} đang có, không chỉ phần đang lọc.`);
    if (k === 'classes') { const n = state.students.filter((x) => s.has(x.classId)).length; if (n) out.push(`Các lớp này còn ${n} học sinh. Các em không bị xoá nhưng sẽ không còn gắn lớp. Muốn bỏ cả các em thì xoá ở tab Học sinh trước.`); }
    if (k === 'courses') { const n = state.classes.filter((x) => s.has(x.courseId)).length; if (n) out.push(`Còn ${n} lớp thuộc các khoá học này.`); }
    if (k === 'students') out.push('Kết quả làm bài của các em vẫn giữ, xoá riêng ở trang Kết quả.');
    if (ids.length > 2000) out.push(`Tốn khoảng ${ids.length.toLocaleString('vi-VN')} lượt ghi Firebase, hạn mức miễn phí là 20.000 lượt mỗi ngày.`);
    return out;
  }
  function saoLuu(k, rows) {
    if (k === 'students') luuExcelHocSinh(rows, 'sao-luu-hoc-sinh');
    else if (k === 'classes') luuExcel('sao-luu-lop', 'Lop', [['Tên lớp', 'Trường', 'Khoá học', 'GV phụ trách']].concat(rows.map((c) => [c.name || '', c.school || '', (state.courses.find((x) => x.id === c.courseId) || {}).name || '', c.teacherName || ''])), [12, 30, 24, 24]);
    else luuExcel('sao-luu-khoa-hoc', 'KhoaHoc', [['Tên khoá học', 'Cấp học']].concat(rows.map((c) => [c.name || '', COURSE_LEVEL_LABEL[c.level] || c.level || ''])), [28, 14]);
  }
  /** Hỏi lại (gõ đúng số lượng), tải file sao lưu, rồi xoá theo lô. Lỗi giữa chừng: chỉ bỏ khỏi bảng những dòng đã xoá xong. */
  async function xoaNhieu(k, ids, themCanhBao = []) {
    if (!ids.length || dangXoa) return false;
    if (!window.XLSX) { toast('Chưa tải xong phần xuất Excel để sao lưu, thử lại sau vài giây.'); return false; }
    const s = new Set(ids), rows = state[k].filter((x) => s.has(x.id)), ten = NHOM[k].ten;
    const ok = await window.EduXoaNhieu.hoi({ so: ids.length, ten, canhBao: themCanhBao.concat(canhBaoXoa(k, ids)), mau: rows.map((x) => [x.name, x.className, x.school].filter(Boolean).join(' · ')) });
    if (!ok) return false;
    try { saoLuu(k, rows); } catch (err) { toast('Không tạo được file sao lưu nên chưa xoá gì: ' + friendlyError(err)); return false; }
    dangXoa = true; veThanh(k);
    const nut = document.querySelector(`[data-xn="${k}"] [data-xn-viec="xoa"]`);
    let xong = ids, loi = null;
    try {
      await NHOM[k].repo().removeMany(ids, (n) => { if (nut) nut.textContent = `Đang xoá ${n}/${ids.length}…`; });
    } catch (err) { loi = err; xong = err.doneIds || []; }
    dangXoa = false;
    if (xong.length) {
      if (k === 'students' && myProfile && myProfile.role === 'admin') window.EduRosterCache.markDeleted(xong);
      logRosterChange({ students: 'delete_students', classes: 'delete_classes', courses: 'delete_courses' }[k], xong[0], { count: xong.length, ids: xong.slice(0, 50) });
      const bo = new Set(xong);
      state[k] = state[k].filter((x) => !bo.has(x.id));
      persistState();
    }
    rerenderAll();
    toast(loi ? `Mới xoá được ${xong.length}/${ids.length} ${ten}. ${friendlyError(loi)}` : `Đã xoá ${xong.length} ${ten}${k === 'students' && !document.getElementById('publishRosterBtn').hidden ? '. Nhớ bấm "Cập nhật cho học sinh"' : ''}`);
    return !loi;
  }

  // ---- Tìm học sinh trùng: so trên danh sách đã tải, 0 lượt đọc ----
  const TOI_DA_NHOM = 200;
  function moTimTrung() {
    const M = window.EduModels.RosterDuplicate, nhom = M.tim(emDangLoc), hien = nhom.slice(0, TOI_DA_NHOM);
    if (!nhom.length) { toast(`Không thấy em nào trùng trong ${emDangLoc.length} học sinh đang lọc`); return; }
    const dong = (s, i, g) => `<label><input type="checkbox" value="${esc(s.id)}"><span>${esc(s.name)} <small>${esc(['Lớp ' + (s.className || '—'), s.school, s.mssv ? 'MSSV ' + s.mssv : 'chưa có MSSV', s.status === 'active' ? '' : 'ngừng học'].filter(Boolean).join(' · '))}</small></span>${i || /Khac$/.test(g.loai) ? '' : '<small>nên giữ</small>'}</label>`;
    const d = window.EduXoaNhieu.hop(`<h2 id="trTieuDe">${nhom.length} nhóm học sinh có thể trùng</h2>
      <p>Tích bản muốn xoá, bản không tích được giữ lại. Nhóm giống hệt đã tích sẵn bản dư; các nhóm khác cần thầy cô xem lại.${nhom.length > hien.length ? ` Đang hiện ${hien.length} nhóm đầu, xoá xong bấm tìm lại để xem tiếp.` : ''}</p>
      ${hien.map((g, i) => `<fieldset class="xn-nhom" data-nhom="${i}"><legend>${esc(M.LOAI[g.loai])}</legend>${g.em.map((s, j) => dong(s, j, g)).join('')}</fieldset>`).join('')}
      <div class="xn-nut xn-day"><button type="button" class="xn-b" data-tr="du">Tích mọi bản dư cùng tên</button><button type="button" class="xn-b" data-tr="dong">Đóng</button><button type="button" class="xn-b xn-do" data-tr="xoa"></button></div>`, 'xn-trung');
    d.setAttribute('aria-labelledby', 'trTieuDe');
    const o = (g, i) => [...d.querySelectorAll(`[data-nhom="${i}"] input`)];
    const tich = (loai) => hien.forEach((g, i) => { if (loai.includes(g.loai)) o(g, i).forEach((c, j) => { c.checked = j > 0; }); });
    const da = () => [...d.querySelectorAll('input:checked')].map((c) => c.value), nut = d.querySelector('[data-tr="xoa"]');
    const dem = () => { const n = da().length; nut.disabled = !n; nut.textContent = n ? `Xoá ${n} em đã tích` : 'Chưa tích em nào'; };
    tich(['chac']); dem();
    d.addEventListener('change', dem);
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-tr]');
      if (!b) return;
      if (b.dataset.tr === 'dong') d.close();
      else if (b.dataset.tr === 'du') { tich(['chac', 'ten', 'lop']); dem(); }
      else {
        const het = hien.filter((g, i) => o(g, i).every((c) => c.checked)).length;
        if (await xoaNhieu('students', da(), het ? [`${het} nhóm bị tích hết, xoá xong không còn bản nào của em đó.`] : [])) d.close();
      }
    });
  }
  document.getElementById('findDupBtn').addEventListener('click', moTimTrung);

  // ============================================================
  // MODAL DÙNG CHUNG
  // ============================================================
  function showModal() {
    document.getElementById('modalOverlay').classList.add('show');
  }
  function closeModal() {
    document.getElementById('modalOverlay').classList.remove('show');
    modalMode = null;
  }
  // Người dùng đóng (×, Huỷ, bấm nền) khi đang ghi: chặn — tránh đóng giữa chừng rồi mở lại lưu lần nữa
  const userClose = () => { if (!saving) closeModal(); };
  document.getElementById('modalCloseBtn').addEventListener('click', userClose);
  document.getElementById('modalCancelBtn').addEventListener('click', userClose);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'modalOverlay') userClose();
  });
  // Đang ghi thì khoá nút Lưu: trước đây bấm 2 lần lúc mạng chậm = 2 lệnh create → học sinh/lớp/khoá học TRÙNG trên Firestore.
  let saving = false;
  document.getElementById('modalSaveBtn').addEventListener('click', async () => {
    if (!modalMode || saving) return;
    const fn = { course: saveCourse, class: saveClass, student: saveStudent }[modalMode.type];
    if (!fn) return;
    const btn = document.getElementById('modalSaveBtn'), label = btn.innerHTML;
    saving = true; btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang lưu...';
    try { await fn(); } finally { saving = false; btn.disabled = false; btn.innerHTML = label; }
  });
})();
