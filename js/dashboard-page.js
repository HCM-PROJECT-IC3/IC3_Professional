/* ============================================================
   ic3-dashboard.html — page-specific init (tách ra khỏi HTML)
   ============================================================ */

window.EDU_ALLOWED_ROLES = ['admin', 'teacher', 'coordinator', 'school_admin', 'teaching_coordinator'];

window.addEventListener('edu:ready', ({ detail }) => {
  const { user, profile } = detail;
  document.getElementById('userChipName').textContent = profile.name || user.email;
  document.getElementById('userChipRole').textContent = EduAuth.ROLE_LABEL[profile.role] || profile.role;

  // Ảnh đại diện đã tải lên ở "Trang Social Media" (portfolio.html § PfProfile) lưu
  // trong collection RIÊNG "gvlab_profiles" (KHÔNG phải "users" — cố
  // tình tách để không đụng hồ sơ gốc dùng chung toàn nền tảng), nên
  // trước đây avatar chip ở đây luôn là icon mặc định dù đã đổi ảnh bên
  // Trang Social Media. Đọc thêm 1 lần đúng document của user hiện tại (1 lượt đọc,
  // không phải listener sống) để hiện ảnh thật nếu có; còn không thì
  // giữ nguyên icon mặc định như cũ.
  // Qua EduProfileCache (js/services/profile-cache-service.js): chuyển qua lại
  // giữa các trang quản trị không đọc lại document này mỗi lần.
  if (window.EduProfileCache) {
    window.EduProfileCache.get(user.uid)
      .then((p) => {
        const avatar = p ? p.avatar : null;
        if (!avatar) return;
        const avatarBox = document.querySelector('#userChip .user-avatar');
        if (avatarBox) avatarBox.innerHTML = `<img src="${EduProfileCache.anhAnToan(avatar)}" alt="">`;
      })
      .catch((err) => console.warn('[IC3 Dashboard] Không tải được ảnh đại diện Trang Social Media:', err.message));
  }

  const role = profile.role;
  document.body.classList.toggle('khong-xoa-kq', !['admin', 'coordinator', 'school_admin'].includes(role));
  // Quản trị trường dùng chung màn hình với Điều phối đào tạo (phạm vi theo "schools").
  const isSchoolStaff = role === 'coordinator' || role === 'school_admin';

  // ============================================================
  // Ma trận hiển thị menu theo role (đúng yêu cầu: mỗi role chỉ thấy
  // ĐÚNG các mục thuộc về mình — ẩn/hiện ở đây chỉ là lớp UX; quyền
  // thật sự vẫn do EDU_ALLOWED_ROLES của từng trang đích + firestore.rules
  // thực thi, xem js/core/rbac.js để biết thêm chi tiết nguyên tắc này).
  //
  //   admin                : toàn quyền — thấy tất cả các mục.
  //   teacher              : CHỈ "Bộ đề của tôi" + "Dashboard của tôi".
  //   coordinator          : "Điều phối đào tạo" — CHỈ "Báo cáo kết quả" +
  //                          "Danh sách học sinh" + "Dashboard" (roster/điểm
  //                          số/điểm danh học sinh) — KHÔNG thấy "Lịch giảng
  //                          dạy" (đó là việc của teaching_coordinator).
  //   teaching_coordinator : "Điều phối giáo viên" — CHỈ "Lịch giảng dạy"
  //                          (xem TKB/báo cáo/hỗ trợ xăng xe của giáo viên,
  //                          teaching-schedule.html) — KHÔNG đụng gì tới
  //                          roster/điểm số/báo cáo kết quả học sinh, 2 role
  //                          điều phối tách biệt hoàn toàn.
  // ============================================================
  const show = (id, visible) => {
    const el = document.getElementById(id);
    if (el) el.style.display = visible ? 'flex' : 'none';
  };

  show('adminUsersLink', role === 'admin');
  show('schoolsLink', role === 'admin' || role === 'school_admin');
  show('imageManagerLink', role === 'admin');
  // Kết quả: giáo viên → "Kết quả" là trang lớp của tôi; admin → mục Kết quả trong trang (có nút Lớp của tôi, Gom kết quả)
  show('teacherDashboardLink', role === 'teacher');
  show('repMyClasses', role === 'admin' || role === 'teacher');
  show('repGather', role === 'admin' || role === 'teacher');
  show('docsSchoolYearLink', role === 'admin' || role === 'teacher');
  // Công cụ lớp học (trước chỉ có ở sảnh học sinh): diem-danh.html chỉ cho admin/teacher
  // (EDU_ALLOWED_ROLES của trang đó); Gọi tên/Gom kết quả không cần đăng nhập.
  show('lessonBookLink', role === 'admin' || role === 'teacher');
  show('kpiHubLink', ['admin', 'teacher', 'coordinator', 'teaching_coordinator'].includes(role)); // khớp EDU_ALLOWED_ROLES của kpi-hub.html
  show('gatherResultsNavLink', false); // gom về Kết quả (nút "Gom kết quả")
  show('rosterManagerLink', role === 'admin' || isSchoolStaff);
  // "Điều phối giáo viên" (teaching_coordinator) được XEM (không sửa)
  // Lịch tuần + TKB lớp + tab "Báo cáo"/"Hỗ trợ xăng xe" ở
  // teaching-schedule.html — khớp EDU_ALLOWED_ROLES + firestore.rules (chỉ
  // đọc lịch, riêng khoảng cách xăng xe thì được ghi) của trang đó.
  // "Điều phối đào tạo" (coordinator) CỐ TÌNH không có trong điều kiện
  // này nữa — 2 role điều phối tách biệt hoàn toàn (xem chú thích ở trên).
  show('teachingScheduleLink', role === 'admin' || role === 'teacher' || role === 'teaching_coordinator');
  show('coordinatorDashboardLink', role === 'admin' || isSchoolStaff);
  // Trang Social Media — hiện cho mọi role đăng nhập hợp lệ được vào trang này
  // (không lọc riêng theo role, khác các mục còn lại).
  show('gvLabLink', true);

  // 3 mục trong chính trang này (SPA, không phải link riêng): Bộ đề của tôi
  // / Báo cáo kết quả / Cài đặt hệ thống.
  show('navOverview', role === 'admin' || role === 'teacher');
  show('navMySets', role === 'admin' || role === 'teacher');
  show('navBuilder', false); // Soạn đề mở từ nút "Soạn đề mới" của Bộ đề
  show('navReports', role === 'admin' || isSchoolStaff);
  // Giáo viên cần mục này để sao lưu/khôi phục bộ đề tự soạn (chỉ nằm trong trình duyệt);
  // nút "Kiểm tra Apps Script ngay" vẫn chỉ hiện cho admin (js/dashboard-settings.js).
  show('navSettings', role === 'admin' || role === 'teacher');

  // Nhãn nhóm menu (Đề & kết quả · Lớp học · Khác): ẩn khi vai trò không thấy mục nào trong nhóm
  document.querySelectorAll('.sidebar-nav .nav-section-label').forEach((label) => {
    let el = label.nextElementSibling, any = false;
    for (; el && !el.classList.contains('nav-section-label'); el = el.nextElementSibling) {
      if (el.classList.contains('nav-item') && el.style.display !== 'none') { any = true; break; }
    }
    label.style.display = any ? '' : 'none';
  });
  initNavGroups();

  // Giáo viên: máy đã có sổ lớp thì mở Tổng quan; chưa có thì giữ "Bộ đề của tôi" (đã active sẵn trong HTML).
  if ((role === 'admin' || role === 'teacher') && window.EduTeacherOverview?.init({ uid: user.uid, name: profile.name || '' })) {
    document.getElementById('navOverview').click();
  }

  // Điều phối đào tạo: không có "Bộ đề của tôi"/"Cài đặt hệ thống" → mở
  // thẳng vào tab Báo cáo kết quả.
  if (isSchoolStaff) {
    document.getElementById('navReports')?.click();
  }

  // "Điều phối giáo viên": KHÔNG có mục nào trong chính trang SPA này
  // (không navMySets/navReports/navSettings) — toàn bộ việc của role này
  // nằm ở teaching-schedule.html. Mặc định "my-sets" vẫn active sẵn trong
  // HTML (dành cho giáo viên) nên nếu để nguyên, teaching_coordinator sẽ
  // thấy 1 khung trang trống/lỗi vì không có quyền + không có dữ liệu phù
  // hợp — điều hướng thẳng sang trang đích duy nhất họ cần luôn cho gọn.
  if (role === 'teaching_coordinator') {
    // Tự chuyển ngay lúc mở trang: bỏ hiệu ứng chuyển trang (không có gì để "trượt"; để nguyên
    // thì trình duyệt huỷ giữa chừng và báo lỗi Promise trong console trang đích). replace: nút
    // Back không quay lại trang trống này.
    window.addEventListener('pageswap', (e) => { e.viewTransition?.skipTransition(); }, { once: true });
    window.location.replace('teaching-schedule.html');
    return;
  }

  document.getElementById('userChip').addEventListener('click', async () => {
    if (confirm('Đăng xuất khỏi EduQuiz?')) {
      await EduAuth.logoutUser();
      window.location.href = 'login.html';
    }
  });
});

/** Nhóm menu gấp/mở: bấm nhãn nhóm để thu gọn. Trạng thái lưu localStorage (eduquiz_navfold) — 0 lượt mạng. */
function initNavGroups() {
  const KEY = 'eduquiz_navfold';
  let fold;
  try { fold = JSON.parse(localStorage.getItem(KEY)); } catch (e) { fold = null; }
  if (!fold || typeof fold !== 'object') fold = { 'Khác': true }; // mặc định: nhóm ít dùng gấp lại
  const itemsOf = (label) => {
    const out = [];
    for (let el = label.nextElementSibling; el && !el.classList.contains('nav-section-label'); el = el.nextElementSibling) {
      if (el.classList.contains('nav-item')) out.push(el);
    }
    return out;
  };
  const apply = (label) => {
    const name = label.dataset.group, items = itemsOf(label);
    const shut = !!fold[name] && !items.some((el) => el.classList.contains('active'));
    label.classList.toggle('is-folded', shut);
    label.setAttribute('aria-expanded', String(!shut));
    items.forEach((el) => el.classList.toggle('nav-folded', shut));
  };
  document.querySelectorAll('.sidebar-nav .nav-section-label').forEach((label) => {
    if (label.dataset.group) return apply(label);
    label.dataset.group = label.textContent.trim();
    label.setAttribute('role', 'button');
    label.tabIndex = 0;
    const toggle = () => {
      fold[label.dataset.group] = !label.classList.contains('is-folded');
      try { localStorage.setItem(KEY, JSON.stringify(fold)); } catch (e) { /* bỏ qua */ }
      apply(label);
    };
    label.addEventListener('click', toggle);
    label.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    apply(label);
  });
}
