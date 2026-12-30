/* ============================================================
   js/teacher/dashboard.js
   Điểm vào của teacher-dashboard.html.

   Tái dùng NGUYÊN VẸN 3 module của Coordinator Dashboard (không sửa):
     js/coordinator/charts.js         → EduCoordinatorCharts.renderAll(scoped)
     js/coordinator/student-table.js  → EduCoordinatorStudentTable.render(scoped)
     js/coordinator/student-detail.js → EduCoordinatorStudentDetail.open(...)
   Cả 3 chỉ cần đúng shape { filteredResults, filteredStudents, examHistories }
   + đúng id phần tử DOM — không biết/không quan tâm dữ liệu đến từ
   coordinator hay teacher, nên dùng lại được 100% không sửa 1 dòng.

   KHÁC coordinator/dashboard.js: dùng js/teacher/data-loader.js (lọc
   theo "schools" của giáo viên ngay từ Firestore), không có bộ lọc
   Khoá học/Giáo viên (không áp dụng cho 1 giáo viên xem chính mình),
   và không có KPI "Tổng số giáo viên".

   Nạp SAU: js/teacher/data-loader.js, js/coordinator/{charts,student-table,student-detail}.js.
   ============================================================ */
(function () {
  'use strict';

  let rawData = null; // { schools, students, results, noSchoolsAssigned } — cache

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }
  window.addEventListener('edu:toast', (e) => toast(e.detail));

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await EduAuth.logoutUser();
    window.location.href = 'login.html';
  });

  window.addEventListener('edu:ready', ({ detail }) => {
    const { user, profile } = detail;
    document.getElementById('whoami').textContent = `${profile.name || user.email} · ${EduAuth.ROLE_LABEL[profile.role] || profile.role || ''}`;

    // Ảnh đại diện tải lên ở "Trang Social Media" (portfolio.html § PfProfile) nằm trong
    // collection riêng "gvlab_profiles" — đọc 1 lần để hiện lên topbar,
    // giữ chữ cái đầu tên làm fallback nếu giáo viên chưa từng đổi ảnh
    // (cùng cách làm với js/dashboard-page.js).
    const avatarBox = document.getElementById('whoamiAvatar');
    if (avatarBox) {
      const name = profile.name || user.email || '';
      avatarBox.textContent = name.trim().charAt(0).toUpperCase();
      if (window.EduProfileCache) {
        window.EduProfileCache.get(user.uid)
          .then((p) => {
            const avatar = p ? p.avatar : null;
            if (avatar) avatarBox.innerHTML = `<img src="${EduProfileCache.anhAnToan(avatar)}" alt="">`;
          })
          .catch((err) => console.warn('[Teacher Dashboard] Không tải được ảnh đại diện Trang Social Media:', err.message));
      }
    }

    boot(profile);
  });

  let currentProfile = null;

  async function boot(profile, forceRefresh) {
    currentProfile = profile;
    try {
      rawData = await window.EduTeacherData.loadAll(profile, { forceRefresh: !!forceRefresh });
    } catch (err) {
      const F = window.EduFirebase;
      document.getElementById('loadingNote').textContent = err && err.source === 'apps-script'
        // Kết quả bài nộp đọc từ Google Sheet — lỗi ở đây KHÔNG phải Firebase hết lượt
        ? 'Không đọc được kết quả bài nộp từ Google Sheet (' + err.message + '). Mạng chập chờn hoặc Apps Script đang bận — bấm "Làm mới dữ liệu" để thử lại.'
        : err && err.breaker ? err.message
        : F && F.isQuotaOrOffline(err)
        ? F.QUOTA_HINT + '. Máy này chưa có dữ liệu đã lưu — thử lại sau.'
        : 'Không tải được dữ liệu: ' + (window.eduErrorText ? eduErrorText(err) : err.message);
      return;
    }

    if (rawData.noSchoolsAssigned) {
      document.getElementById('loadingNote').textContent =
        'Tài khoản của bạn chưa được gán "Trường được xem". Liên hệ Quản trị viên để được gán trong trang Quản lý tài khoản.';
      return;
    }

    // Ghi vào biến toàn cục để student-detail.js (tái dùng từ coordinator,
    // xem ghi chú trong chính file đó) lọc đúng theo trường của giáo viên
    // khi query lịch sử làm bài đầy đủ của 1 học sinh. CHỈ gán cho role
    // teacher — Admin đọc KHÔNG giới hạn theo trường (đúng quyền isAdmin()
    // trong firestore.rules, xem data-loader.js), phải để undefined ở đây
    // (đúng mặc định student-detail.js mong đợi cho coordinator/admin),
    // nếu không rawData.schools (Admin có thể được gán TỪ dữ liệu, có khi
    // >10 trường) sẽ vô tình bị bó vào where('in', ...) tối đa 10 giá trị,
    // âm thầm mất dữ liệu học sinh ở các trường ngoài 10 trường đầu.
    window.EduStudentDetailSchoolsScope = currentProfile.role === 'admin' ? undefined : rawData.schools;

    // Làm mới dữ liệu dựng lại ô lọc: nhớ lựa chọn hiện tại để không bị reset về "Tất cả".
    const keptFilters = {};
    ['f-school', 'f-class', 'f-exam', 'f-range'].forEach((id) => { const el = document.getElementById(id); if (el) keptFilters[id] = el.value; });
    window.EduTeacherData.buildFilterOptions(rawData);
    Object.keys(keptFilters).forEach((id) => {
      const el = document.getElementById(id);
      if (el && keptFilters[id] && Array.from(el.options).some((o) => o.value === keptFilters[id])) el.value = keptFilters[id];
    });
    wireFilters();
    document.getElementById('loadingNote').hidden = true;
    document.getElementById('kpiGrid').hidden = false;
    document.getElementById('chartsGrid').hidden = false;
    document.getElementById('watchlistsGrid').hidden = false;
    refresh();
  }

  const REFRESH_COOLDOWN_MS = 20 * 1000;
  const REFRESH_AT_KEY = 'edu:teacher:manualRefreshAt';
  function refreshCooldownLeft() {
    let at = 0;
    try { at = Number(localStorage.getItem(REFRESH_AT_KEY)) || 0; } catch (e) { /* storage bị chặn: không giới hạn */ }
    const left = at + REFRESH_COOLDOWN_MS - Date.now();
    return left > 0 && left <= REFRESH_COOLDOWN_MS ? left : 0; // đồng hồ máy bị chỉnh lùi → bỏ qua
  }
  function markRefreshed() {
    try { localStorage.setItem(REFRESH_AT_KEY, String(Date.now())); } catch (e) { /* bỏ qua */ }
  }

  // "Làm mới dữ liệu": bỏ qua cache 3 phút, đọc lại thẳng từ Firestore —
  // dùng khi cần xem số liệu tức thời (vd. đang theo dõi buổi thi trực tiếp).
  document.getElementById('refreshDataBtn').addEventListener('click', async () => {
    if (!currentProfile) return;
    const btn = document.getElementById('refreshDataBtn');
    // Bấm liên tục / nhiều tab (08/11/2026, burst.py: 6 lần bấm = 6 lần gọi Apps Script listResults): mỗi máy làm mới
    // tối đa 1 lần / REFRESH_COOLDOWN_MS, tính chung mọi tab (localStorage).
    const wait = refreshCooldownLeft();
    if (wait > 0) { toast(`Dữ liệu vừa được làm mới — bấm lại sau ${Math.ceil(wait / 1000)} giây.`); return; }
    markRefreshed();
    btn.disabled = true;
    const oldLabel = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang tải...';
    try {
      await boot(currentProfile, true);
      toast('Đã cập nhật dữ liệu mới nhất.');
    } finally {
      btn.disabled = false;
      btn.innerHTML = oldLabel;
    }
  });

  function currentFilters() {
    return {
      school: document.getElementById('f-school')?.value || '',
      classId: document.getElementById('f-class').value, // thực ra là className (xem data-loader.js)
      examName: document.getElementById('f-exam').value,
      rangeDays: document.getElementById('f-range').value,
    };
  }

  let filtersWired = false;
  function wireFilters() {
    // boot() chạy lại mỗi lần "Làm mới dữ liệu" — chỉ gắn listener MỘT lần, nếu không
    // mỗi lần bấm sẽ nhân đôi số lần render mỗi khi đổi bộ lọc.
    if (filtersWired) return;
    filtersWired = true;
    ['f-school', 'f-class', 'f-exam', 'f-range'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', refresh);
    });
    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
      ['f-school', 'f-class', 'f-exam'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });
      document.getElementById('f-range').value = '30';
      refresh();
    });
  }

  function refresh() {
    if (!rawData) return;
    const filters = currentFilters();
    const scoped = window.EduTeacherData.applyFilters(rawData, filters);
    renderKpis(scoped);
    window.EduCoordinatorCharts.renderAll(scoped);
    renderWatchlists(scoped);
    if (window.EduCoordinatorStudentTable) window.EduCoordinatorStudentTable.render(scoped);
    if (window.EduWrongQuestions) window.EduWrongQuestions.setContext(wrongQuestionsScope(filters));
    // Tổng quan lớp · Giao bài · So sánh 2 đợt · Chuyên cần (js/teacher/insights.js) — tính trên dữ liệu đã tải
    if (window.EduTeacherInsights && window.EduTeacherInsights.render) {
      window.EduTeacherInsights.render({
        rawData, scoped, filters, applyFilters: window.EduTeacherData.applyFilters, openStudent: openStudentByName,
        keyOf: (s) => window.EduModels.Roster.studentKeyOf({ name: s.name, className: s.className }),
      });
    }
  }

  /** Bộ lọc dashboard → phạm vi hỏi Apps Script (wrongStats). Admin không gán trường = mọi trường. */
  function wrongQuestionsScope(f) {
    const days = { '7': 7, '30': 30, '90': 90 }[f.rangeDays];
    const schools = f.school ? [f.school] : (currentProfile.role === 'admin' ? undefined : rawData.schools);
    return {
      schools,
      classes: f.classId ? [f.classId] : undefined,
      sinceMs: days ? Date.now() - days * 86400000 - (Date.now() % 3600000) : undefined, // làm tròn giờ → đổi bộ lọc khác mới coi là phạm vi mới
      testName: f.examName || '',
      label: [f.classId ? 'Lớp ' + f.classId : (f.school || 'Mọi lớp'), f.examName ? f.examName.split(' › ').pop() : 'mọi bài',
        days ? days + ' ngày qua' : 'toàn bộ'].join(' · '),
    };
  }

  // ============================================================
  // KPI (6 — không có "Tổng số giáo viên" như bản coordinator)
  // ============================================================
  function renderKpis(scoped) {
    const { filteredResults, filteredStudents, examHistories } = scoped;

    document.getElementById('kpiStudents').textContent = filteredStudents.length;

    const examCount = new Set(filteredResults.map((r) => r.testName).filter(Boolean)).size;
    document.getElementById('kpiExams').textContent = examCount;

    const avg = window.EduAnalytics.avgScore(filteredResults);
    document.getElementById('kpiAvgScore').textContent = avg !== null ? avg + '%' : '—';

    const pass = window.EduAnalytics.passRate(filteredResults);
    document.getElementById('kpiPassRate').textContent = pass !== null ? pass + '%' : '—';

    const submittedKeys = new Set(examHistories.map((e) => e.studentKey));
    const notSubmitted = filteredStudents.filter((s) => !submittedKeys.has(
      window.EduModels.Roster.studentKeyOf({ name: s.name, className: s.className })
    ));
    document.getElementById('kpiNotSubmitted').textContent = notSubmitted.length;

    const needsSupport = window.EduAnalytics.studentsNeedingSupport(examHistories, 60);
    document.getElementById('kpiNeedsSupport').textContent = needsSupport.length;

    scoped._notSubmitted = notSubmitted;
    scoped._needsSupport = needsSupport;
  }

  // ============================================================
  // WATCHLISTS (giống coordinator, rút gọn — bảng đầy đủ ở dưới)
  // ============================================================
  const WATCHLIST_LIMIT = 8;

  function renderWatchlists(scoped) {
    lastNotSubmitted = scoped._notSubmitted || [];
    document.getElementById('notSubmittedCopy').hidden = !lastNotSubmitted.length;
    renderList('notSubmitted', scoped._notSubmitted || [], (s) =>
      `<span class="name">${esc(s.name)}</span><span class="meta">${esc(s.className || '—')}${s.mssv ? ' · ' + esc(s.mssv) : ''}</span>`,
      'Không có học sinh nào — mọi người đã làm bài!');

    renderList('needsSupport', scoped._needsSupport || [], (e) =>
      `<span class="name">${esc(e.studentName)}</span><span class="meta">${esc(e.studentClass || '—')}</span>` +
      `<span class="score-chip" style="background:var(--red-lt);color:var(--red-ink)">${e.avgScore}%</span>`,
      'Không có học sinh nào dưới ngưỡng 60%.');

    renderList('topStudents', window.EduAnalytics.topStudents(scoped.examHistories, 20), (e) =>
      `<span class="name">${esc(e.studentName)}</span><span class="meta">${esc(e.studentClass || '—')}</span>` +
      `<span class="score-chip" style="background:var(--green-lt);color:var(--green-ink)">${e.avgScore}%</span>`,
      'Chưa có dữ liệu.');

    renderClassRace(scoped);
    renderTrendsAndFlags(scoped);
  }

  // ============================================================
  // TIẾN BỘ / SA SÚT + BÀI NỘP CẦN XEM LẠI — tính trên bài nộp đã tải (0 lượt đọc thêm)
  // ============================================================
  const fmtDate = (ms) => {
    if (!ms) return '';
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  const shortTest = (t) => String(t || '').split(' › ').pop();

  function renderTrendsAndFlags(scoped) {
    const { improving, declining } = window.EduAnalytics.progressTrends(scoped.filteredResults);
    const trendRow = (e, color) =>
      `<span class="name">${esc(e.studentName)}</span><span class="meta">${esc(e.studentClass || '—')} · ${e.before}% → ${e.recent}% · ${e.attempts} bài</span>` +
      `<span class="score-chip" style="background:var(--${color}-lt);color:var(--${color}-ink)">${e.delta > 0 ? '+' : '−'}${Math.abs(e.delta)}</span>`;
    renderList('improving', improving, (e) => trendRow(e, 'green'), 'Chưa thấy em nào tăng rõ (cần từ 3 bài trở lên).');
    renderList('declining', declining, (e) => trendRow(e, 'red'), 'Không có em nào giảm điểm rõ.');
    renderList('reviewFlags', window.EduAnalytics.reviewFlags(scoped.filteredResults), ({ result: r, reasons }) =>
      `<span class="name">${esc(r.studentName)}</span><span class="meta">${esc(r.studentClass || '—')} · ${esc(shortTest(r.testName))} · ${esc(fmtDate(r.submittedAtMs))}<br>${reasons.map(esc).join(' · ')}</span>` +
      `<span class="score-chip" style="background:var(--yellow-lt);color:var(--text)">${r.score}%</span>`,
      'Không có bài nào cần xem lại.');
    document.getElementById('trendNote').hidden = false;
  }

  /** Tên học sinh chưa làm bài, nhóm theo lớp — dán vào nhóm lớp để nhắc. */
  async function copyNotSubmitted() {
    const list = lastNotSubmitted;
    if (!list.length) return;
    const byClass = new Map();
    list.forEach((s) => { const c = s.className || '—'; if (!byClass.has(c)) byClass.set(c, []); byClass.get(c).push(s.name); });
    const exam = document.getElementById('f-exam').value;
    const head = `Các em chưa làm bài${exam ? ' "' + shortTest(exam) + '"' : ''}:`;
    const text = [head].concat([...byClass.entries()].sort((a, b) => window.EduAnalytics.compareNatural(a[0], b[0]))
      .map(([c, names]) => `Lớp ${c} (${names.length}): ${names.sort((a, b) => a.localeCompare(b, 'vi')).join(', ')}`)).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast(`Đã chép ${list.length} tên — dán vào nhóm lớp để nhắc các em.`);
    } catch (e) {
      window.prompt('Trình duyệt chặn chép tự động — bôi đen rồi Ctrl+C:', text);
    }
  }
  let lastNotSubmitted = [];
  document.getElementById('notSubmittedCopy').addEventListener('click', copyNotSubmitted);

  // ============================================================
  // THI ĐUA LỚP THEO TUẦN — tính trên kết quả đã tải (0 lượt Firestore thêm)
  // ============================================================
  // Hạng 1–3 tô màu (vàng/bạc/đồng) thay huy chương emoji — css/coordinator-dashboard.css .td-rank
  const MEDALS = ['<b class="td-rank r1">1</b>', '<b class="td-rank r2">2</b>', '<b class="td-rank r3">3</b>'];
  let classRace = [];

  function renderClassRace(scoped) {
    classRace = window.EduAnalytics.classLeaderboard(scoped.filteredResults, scoped.filteredStudents);
    document.getElementById('classRaceCount').textContent = `(${classRace.length} lớp)`;
    document.getElementById('classRacePresent').hidden = !classRace.length;
    const ul = document.getElementById('classRaceList');
    ul.innerHTML = classRace.length
      ? classRace.map((c, i) => `<li class="watchlist-item race-item"><span class="name">${MEDALS[i] || `${i + 1}.`} ${esc(c.className)}</span>`
        + `<span class="meta">TB ${c.avg}% · ${c.active}${c.rosterSize ? '/' + c.rosterSize : ''} HS · ${c.submissions} bài</span>`
        + `<span class="score-chip" style="background:var(--purple-lt);color:var(--purple-ink)">${c.points}</span></li>`).join('')
      : '<li class="watchlist-empty">Tuần này chưa có bài nộp nào (theo bộ lọc đang chọn).</li>';
  }

  function presentClassRace() {
    if (!classRace.length) return;
    const ov = document.createElement('div');
    ov.className = 'race-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'Bảng thi đua lớp tuần này');
    const top = classRace[0].points || 1;
    ov.innerHTML = `<button type="button" class="race-close" aria-label="Đóng">✕</button>
      <h2><i class="fa-solid fa-medal" aria-hidden="true"></i> Thi đua lớp tuần này</h2>
      <p class="race-sub">Từ thứ Hai ${new Date(window.EduAnalytics.weekStartMs()).toLocaleDateString('vi-VN')} · Điểm thi đua = điểm TB × % học sinh tham gia</p>
      <ol class="race-list">${classRace.slice(0, 10).map((c, i) => `<li style="--w:${Math.max(6, Math.round((c.points / top) * 100))}%">
        <span class="race-rank">${MEDALS[i] || i + 1}</span><span class="race-name">${esc(c.className)}</span>
        <span class="race-bar"><i></i></span><b class="race-pts">${c.points}</b>
        <span class="race-meta">TB ${c.avg}% · ${c.participation}% tham gia</span></li>`).join('')}</ol>`;
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    ov.querySelector('.race-close').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(ov);
    ov.querySelector('.race-close').focus();
    if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {});
  }
  document.getElementById('classRacePresent').addEventListener('click', presentClassRace);

  /** Tên + lớp của 1 dòng: học sinh roster {name}, lịch sử {studentName}, bài nộp cần xem lại {result}. */
  function whoOf(item) {
    const x = item.result || item;
    return { name: x.name || x.studentName || '', className: x.className || x.studentClass || '' };
  }

  // Bấm 1 dòng → drawer chi tiết (js/coordinator/student-detail.js) như nút "Xem" trong bảng học sinh:
  // tải bài của cả lớp 1 lần rồi nhớ lại, chỉ khi bấm (không tải trước).
  function openStudentFromList(li) {
    if (li) openStudentByName(li.dataset.name, li.dataset.class);
  }
  function openStudentByName(name, className) {
    if (!window.EduCoordinatorStudentDetail || !rawData) return;
    const key = (n, c) => `${String(n || '').trim().toLowerCase()}__${String(c || '').trim().toLowerCase()}`;
    const want = key(name, className);
    const student = rawData.students.find((s) => key(s.name, s.className) === want) || { name, className };
    window.EduCoordinatorStudentDetail.open(student);
  }
  const grid = document.getElementById('watchlistsGrid');
  grid.addEventListener('click', (e) => openStudentFromList(e.target.closest('.watchlist-item.is-clickable')));
  grid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const li = e.target.closest('.watchlist-item.is-clickable');
    if (!li) return;
    e.preventDefault();
    openStudentFromList(li);
  });

  function renderList(prefix, list, rowHtml, emptyMsg) {
    document.getElementById(`${prefix}Count`).textContent = `(${list.length})`;
    const ul = document.getElementById(`${prefix}List`);
    if (!list.length) {
      ul.removeAttribute('role');
      ul.innerHTML = `<li class="watchlist-empty">${emptyMsg}</li>`;
      document.getElementById(`${prefix}More`).textContent = '';
      return;
    }
    // Dòng bấm được mang role=button nên khung là nhóm, không phải danh sách
    ul.setAttribute('role', 'group');
    ul.innerHTML = list.slice(0, WATCHLIST_LIMIT).map((item) => {
      const w = whoOf(item);
      return w.name
        ? `<li class="watchlist-item is-clickable" tabindex="0" role="button" data-name="${esc(w.name)}" data-class="${esc(w.className)}" title="Xem lịch sử làm bài của ${esc(w.name)}">${rowHtml(item)}</li>`
        : `<li class="watchlist-item">${rowHtml(item)}</li>`;
    }).join('');
    document.getElementById(`${prefix}More`).textContent =
      list.length > WATCHLIST_LIMIT ? `+ ${list.length - WATCHLIST_LIMIT} học sinh khác — xem đầy đủ ở bảng danh sách học sinh bên dưới` : '';
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
})();
