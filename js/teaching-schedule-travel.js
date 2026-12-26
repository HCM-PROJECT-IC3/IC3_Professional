/* ============================================================
   js/teaching-schedule-travel.js
   Tab "Hỗ trợ xăng xe" (teaching-schedule.html) — tính tiền hỗ trợ đi
   lại cho giáo viên dạy xa, dành cho role "teaching_coordinator" (Điều
   phối giáo viên) quản lý (admin dùng được luôn).

   Quy tắc tính (xem đầy đủ trong js/models/teaching-travel.model.js, ĐÚNG
   công thức người dùng đã cung cấp trực tiếp, KHÔNG tự đổi):
   - 11-15km/ngày: 20.000đ. ≥15,1km/ngày: 30.000đ. Dưới 11km: không hỗ trợ.
   - KHÔNG hỗ trợ cho buổi Dự Giảng/Ôn online (Dạy Trực Tuyến)/Trợ Giảng.
   - Khoảng cách nhà→trường: điền tay HOẶC bấm "Tính tất cả (miễn phí)"
     để tự tính qua Apps Script (dịch vụ Maps của Google, không cần API key —
     xem js/services/apps-script-map-distance.js) — lưu vào collection
     teaching_travel_distances.

   XEM THEO Tuần/Tháng/Quý/Năm: "Tuần" giữ
   NGUYÊN hành vi cũ (bảng chi tiết Thứ2→7 + tổng tuần/GV). "Tháng/Quý/
   Năm" gộp NHIỀU tuần lại — tải teaching_schedule của TỪNG tuần khớp kỳ
   đã chọn (dựa vào weekKey dạng "YYYY-MM-DD" = Thứ Hai đầu mỗi tuần), rồi
   cộng dồn số buổi + tiền hỗ trợ theo TỪNG GIÁO VIÊN trên toàn kỳ (bảng
   tổng hợp gọn hơn bảng Thứ2→7 vì 1 tháng/quý/năm có quá nhiều ngày để
   liệt kê hết theo hàng ngang).

   role === 'teacher' KHÔNG thấy tab này (ẩn qua [data-tab="travel"]) — chỉ
   admin/teaching_coordinator dùng (giống hệt js/teaching-schedule-report.js).

   Nạp SAU: js/models/teaching-schedule.model.js, js/models/teaching-travel.model.js,
   js/repositories/teaching-schedule-repository.js, js/repositories/teaching-travel-repository.js,
   js/services/apps-script-map-distance.js.
   ============================================================ */
(function () {
  'use strict';

  const M = window.EduModels.TeachingSchedule;
  const TM = window.EduModels.TeachingTravel;

  const state = {
    role: '',
    weeks: [],
    weekKey: '',
    periodType: 'week',   // 'week' | 'month' | 'quarter' | 'year'
    scheduleRows: [],     // teaching_schedule docs khớp kỳ đang chọn (1 hoặc nhiều tuần, mọi giáo viên)
    distanceByTeacher: {}, // teacherCode -> { schools: { [ten truong]: km } }
    teachersByCode: {},    // teacherCode -> teaching_teachers doc (cần .address để tính khoảng cách)
    teachersLoaded: false,
    // "teacherCode__school" -> địa chỉ trường bản đồ đã DÒ trúng khi
    // tính tự động — CHỈ lưu tạm trong phiên này (không có chỗ trong schema
    // teaching_travel_distances hiện tại), dùng để hiện tooltip cho Điều
    // phối giáo viên soát lại có đúng trường mong muốn không.
    matchedSchoolAddress: {},
    // teacherCode -> true nếu toạ độ NHÀ của GV đó là XẤP XỈ (bản đồ không
    // khớp tới đúng số nhà/hẻm, chỉ tới tên đường/phường — xem apps/src/
    // 60-maps.gs!geocodeVn_()) — CHỈ lưu tạm trong phiên này,
    // dùng để hiện dấu ~ cảnh báo trước ô km.
    approximateHome: {},
    // true khi Apps Script báo hết lượt tính bản đồ hôm nay — dừng loạt tính tự động.
    mapsExhausted: false,
  };

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2800);
  }

  window.addEventListener('edu:ready', ({ detail }) => {
    state.role = detail.profile.role;
    if (state.role === 'teacher') {
      // 1 giáo viên không cần xem/quản lý hỗ trợ xăng xe CẢ ĐỘI — ẩn hẳn
      // tab, không tải gì thêm.
      document.querySelectorAll('[data-tab="travel"]').forEach((b) => b.classList.add('force-hide'));
      return;
    }
    loadWeeks();
  });

  // ============================================================
  // "XEM THEO": chọn Tuần/Tháng/Quý/Năm — đổi bộ chọn tương ứng, các bộ
  // chọn Tháng/Quý/Năm được đổ option dựa trên NHỮNG TUẦN THẬT SỰ ĐÃ CÓ
  // (state.weeks), không cho chọn kỳ nào không có dữ liệu.
  // ============================================================
  function weekDate(weekKey) {
    // weekKey dạng "YYYY-MM-DD" (Thứ Hai đầu tuần, xem model) — parse thủ
    // công thay vì `new Date(weekKey)` để tránh lệch múi giờ UTC/local.
    const [y, m, d] = weekKey.split('-').map(Number);
    return { y, m, d };
  }
  function quarterOfMonth(m) { return Math.floor((m - 1) / 3) + 1; }

  function populatePeriodSelectors() {
    const months = new Map();   // "YYYY-MM" -> label
    const quarters = new Map(); // "YYYY-Q" -> label
    const years = new Map();    // "YYYY" -> label
    state.weeks.forEach((w) => {
      const { y, m } = weekDate(M.mondayOfWeek(w.id, w.label)); // tuần lưu sai năm (28.12 → 2027) vẫn về đúng tháng
      const mKey = `${y}-${String(m).padStart(2, '0')}`;
      months.set(mKey, `Tháng ${m}/${y}`);
      const q = quarterOfMonth(m);
      quarters.set(`${y}-${q}`, `Quý ${q}/${y}`);
      years.set(String(y), `Năm ${y}`);
    });
    const fill = (sel, map) => {
      if (!sel) return;
      const current = sel.value;
      sel.innerHTML = [...map.entries()]
        .sort((a, b) => b[0].localeCompare(a[0])) // mới nhất trước
        .map(([val, label]) => `<option value="${esc(val)}">${esc(label)}</option>`).join('');
      if (map.has(current)) sel.value = current;
    };
    fill(document.getElementById('travelMonthSelect'), months);
    fill(document.getElementById('travelQuarterSelect'), quarters);
    fill(document.getElementById('travelYearSelect'), years);
  }

  function switchPeriodType(type) {
    state.periodType = type;
    const show = (id, on) => { const el = document.getElementById(id); if (el) el.classList.toggle('force-hide', !on); };
    show('travelWeekWrap', type === 'week');
    show('travelMonthWrap', type === 'month');
    show('travelQuarterWrap', type === 'quarter');
    show('travelYearWrap', type === 'year');
  }
  document.getElementById('travelPeriodType')?.addEventListener('change', (e) => switchPeriodType(e.target.value));

  /** Danh sách weekKey khớp kỳ đang chọn (dùng cho Tháng/Quý/Năm — "Tuần"
   * chỉ có đúng 1 weekKey nên không gọi hàm này). */
  function weekKeysForPeriod(type, value) {
    if (!value) return [];
    return state.weeks
      .filter((w) => {
        const { y, m } = weekDate(M.mondayOfWeek(w.id, w.label));
        if (type === 'month') return `${y}-${String(m).padStart(2, '0')}` === value;
        if (type === 'quarter') return `${y}-${quarterOfMonth(m)}` === value;
        if (type === 'year') return String(y) === value;
        return false;
      })
      .map((w) => w.id);
  }

  // Dùng chung cache đọc với Lịch tuần (js/services/schedule-read-cache.js).
  const cachedRead = (key, loader) => (window.EduScheduleReadCache ? window.EduScheduleReadCache.read(key, loader) : loader());

  async function loadWeeks() {
    try {
      state.weeks = await cachedRead('weeks', () => window.EduRepositories.teachingWeek.listAll());
      const sel = document.getElementById('travelWeekSelect');
      if (sel) {
        if (!state.weeks.length) {
          sel.innerHTML = '<option value="">-- Chưa có tuần nào --</option>';
        } else {
          // mặc định tuần gần nhất; danh sách chỉ ~1 tháng quanh tuần này
          window.EduModels.TeachingSchedule.fillWeekSelect(sel, state.weeks, state.weeks[state.weeks.length - 1].id);
        }
      }
      populatePeriodSelectors();
    } catch (err) {
      console.error('[Hỗ trợ xăng xe] Không tải được danh sách tuần:', err);
    }
  }

  /** Tải danh sách giáo viên 1 lần (cần field `address` để tính khoảng cách) —
   * cache lại, không tải lại mỗi lần bấm "Tính hỗ trợ". */
  async function ensureTeachersLoaded() {
    if (state.teachersLoaded) return;
    const RC = window.EduScheduleReadCache;
    const rows = await (RC ? RC.teachers() : window.EduRepositories.teachingTeacher.list({ orderBy: 'name' }));
    state.teachersByCode = {};
    rows.forEach((t) => { state.teachersByCode[t.code || t.id] = t; });
    state.teachersLoaded = true;
  }

  document.getElementById('travelLoadBtn')?.addEventListener('click', loadTravel);

  async function loadTravel() {
    const type = state.periodType;
    let weekKeys = [];
    let rangeLabel = '';

    if (type === 'week') {
      const weekKey = document.getElementById('travelWeekSelect').value;
      if (!weekKey) { toast('Chọn 1 tuần trước.'); return; }
      weekKeys = [weekKey];
      const week = state.weeks.find((w) => w.id === weekKey);
      rangeLabel = `${week ? (week.label || week.id) : weekKey}`;
    } else {
      const selId = type === 'month' ? 'travelMonthSelect' : type === 'quarter' ? 'travelQuarterSelect' : 'travelYearSelect';
      const value = document.getElementById(selId)?.value;
      if (!value) { toast('Chọn 1 kỳ trước (chưa có tuần nào thuộc kỳ này).'); return; }
      weekKeys = weekKeysForPeriod(type, value);
      if (!weekKeys.length) { toast('Không có tuần nào thuộc kỳ đã chọn.'); return; }
      const label = document.getElementById(selId).selectedOptions[0]?.textContent || value;
      rangeLabel = `${label} (gồm ${weekKeys.length} tuần đã có lịch)`;
    }

    const btn = document.getElementById('travelLoadBtn');
    const originalLabel = btn.textContent;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Đang tải...';
    try {
      const [weekResults, distanceDocs] = await Promise.all([
        Promise.all(weekKeys.map((wk) => cachedRead('schedule:' + wk, () => window.EduRepositories.teachingSchedule.listByWeek(wk)))),
        window.EduRepositories.teachingTravelDistance.listAll().catch(() => []),
        ensureTeachersLoaded().catch((err) => { console.warn('[Hỗ trợ xăng xe] Không tải được danh sách GV (chỉ ảnh hưởng tính khoảng cách tự động):', err); }),
      ]);
      state.scheduleRows = weekResults.flat();
      state.distanceByTeacher = {};
      distanceDocs.forEach((d) => { state.distanceByTeacher[d.id] = d; });

      const info = document.getElementById('travelRangeInfo');
      if (info) info.textContent = rangeLabel;
      document.getElementById('travelResultTitle').textContent = type === 'week'
        ? 'Hỗ trợ xăng xe theo tuần'
        : 'Tổng hợp hỗ trợ xăng xe theo kỳ đã chọn';

      renderDistanceTable();
      if (type === 'week') renderAllowanceTableWeek();
      else renderAllowanceTableSummary();
      document.getElementById('travelEmpty').classList.add('force-hide');
      document.getElementById('travelBody').classList.remove('force-hide');
    } catch (err) {
      toast((err && (window.eduErrorText ? eduErrorText(err) : err.message) ? (window.eduErrorText ? eduErrorText(err) : err.message) : String(err)));
      return;
    } finally {
      btn.disabled = false;
      btn.textContent = originalLabel;
    }

    // TỰ ĐỘNG tính hết mọi khoảng cách còn trống ngay sau khi tải xong —
    // KHÔNG chờ Điều phối giáo viên tự nhớ bấm "Tính tất cả" nữa (đây
    // là lý do "vẫn còn giáo viên chưa có km" dù nút chạy đúng: phải người
    // dùng tự bấm). Chạy NGẦM (không await ở đây) để không chặn UI — bảng
    // vẫn hiện ngay, km trống sẽ tự lấp dần trong lúc người dùng đang xem.
    if (!isReadOnlyRole()) fillMissingDistances(true);
  }

  function isReadOnlyRole() { return state.role !== 'admin' && state.role !== 'teaching_coordinator'; }

  /** Danh sách trường (thứ tự Sáng→Chiều, GỘP TRÙNG) THẬT SỰ cần hỗ trợ
   * xăng xe trong 1 ngày — dùng để biết cần hỏi khoảng cách trường nào
   * cho GV đó, không hỏi thừa những trường chỉ dùng cho Dự Giảng/Trợ
   * Giảng/Online. */
  function allowanceSchoolsOfTeacher(doc) {
    const seen = new Set();
    M.WEEKDAYS.forEach((d) => {
      const day = (doc.days && doc.days[String(d)]) || M.emptyDay();
      TM.schoolsForDay(day, M).forEach((s) => seen.add(s));
    });
    return Array.from(seen);
  }

  function renderDistanceTable() {
    const table = document.getElementById('travelDistanceTable');
    if (!table) return;
    // GỘP theo (teacherCode, school) qua TOÀN BỘ scheduleRows đang có (có
    // thể nhiều tuần/nhiều dòng của cùng 1 GV khi xem theo Tháng/Quý/Năm)
    // — mỗi cặp chỉ cần hỏi khoảng cách 1 lần, không lặp lại theo từng tuần.
    const seen = new Set();
    const rows = [];
    state.scheduleRows.forEach((doc) => {
      allowanceSchoolsOfTeacher(doc).forEach((school) => {
        const key = `${doc.teacherCode}__${school}`;
        if (seen.has(key)) return;
        seen.add(key);
        rows.push({ teacherCode: doc.teacherCode, teacherName: doc.teacherName || doc.teacherCode, school });
      });
    });
    if (!rows.length) {
      table.innerHTML = '<thead><tr><th>Giáo viên</th><th>Trường</th><th>Khoảng cách (km)</th><th></th></tr></thead>'
        + '<tbody><tr><td colspan="4" class="empty-cell">Không có buổi dạy nào cần hỗ trợ xăng xe trong kỳ này.</td></tr></tbody>';
      return;
    }
    rows.sort((a, b) => a.teacherName.localeCompare(b.teacherName, 'vi') || a.school.localeCompare(b.school, 'vi'));
    const isReadOnly = isReadOnlyRole();
    const body = rows.map((r) => {
      const km = ((state.distanceByTeacher[r.teacherCode] || {}).schools || {})[r.school] || '';
      // Địa chỉ trường Google đã DÒ trúng lần tính gần nhất (nếu có) — hiện
      // làm tooltip tên trường để Điều phối giáo viên soát lại có đúng
      // trường mong muốn không (phòng trùng tên với trường ở khu vực khác).
      const matched = state.matchedSchoolAddress[`${r.teacherCode}__${r.school}`];
      const schoolTitle = matched ? ` title="Đã dò trúng: ${esc(matched)}"` : '';
      // Nhà XẤP XỈ (bản đồ không khớp tới đúng số nhà/hẻm, chỉ tới tên
      // đường/phường, xem apps/src/60-maps.gs) — báo hiệu bằng ~ để biết km
      // này chỉ chính xác tới cấp con đường, không phải đúng tuyệt đối.
      const isApprox = state.approximateHome[r.teacherCode];
      const kmTitle = isApprox ? ' title="Vị trí NHÀ chỉ xấp xỉ theo tên đường (không tìm được đúng số nhà/hẻm trên bản đồ) — nên kiểm tra lại nếu số km trông bất thường"' : '';
      return `<tr>
        <td class="report-pivot-name">${esc(r.teacherName)}</td>
        <td class="report-pivot-name"${schoolTitle}>${esc(r.school)}${matched ? ' <i class="fa-solid fa-location-dot" aria-hidden="true"></i>' : ''}</td>
        <td${kmTitle}>${isApprox ? '~' : ''}<input type="number" min="0" step="0.1" class="travel-km-input" data-teacher="${esc(r.teacherCode)}" data-school="${esc(r.school)}" value="${esc(km)}" placeholder="vd 12.5" ${isReadOnly ? 'readonly' : ''}></td>
        <td>${isReadOnly ? '' : `<button type="button" class="row-gmaps-btn" data-teacher="${esc(r.teacherCode)}" data-school="${esc(r.school)}" title="Tính lại đúng khoảng cách này (miễn phí, qua bản đồ Google trong Apps Script)"><i class="fa-solid fa-globe" aria-hidden="true"></i></button>`}</td>
      </tr>`;
    }).join('');
    table.innerHTML = `<thead><tr><th>Giáo viên</th><th>Trường</th><th>Khoảng cách (km)</th><th></th></tr></thead><tbody>${body}</tbody>`;

    if (isReadOnly) return;
    table.querySelectorAll('.travel-km-input').forEach((input) => {
      input.addEventListener('change', () => saveDistance(input.dataset.teacher, input.dataset.school, Number(input.value) || 0));
    });
    table.querySelectorAll('.row-gmaps-btn').forEach((btn) => {
      btn.addEventListener('click', () => computeOneDistance(btn.dataset.teacher, btn.dataset.school));
    });
  }

  /** Lưu 1 khoảng cách (cập nhật state NGAY để bảng hỗ trợ tính lại tức
   * thì, không cần chờ round-trip Firestore) rồi ghi Firestore.
   * @param {string} [matchedSchoolAddress] Địa chỉ trường Google đã dò
   *   trúng (chỉ có khi tính tự động qua bản đồ) — lưu tạm để hiện
   *   tooltip, xem ghi chú ở state.matchedSchoolAddress.
   * @param {boolean} [skipToast] Bỏ qua toast "Đã lưu" mặc định — dùng khi
   *   bên gọi (computeOneDistance) đã tự hiện 1 toast chi tiết hơn ngay
   *   sau đó, tránh 2 toast chồng lên nhau. */
  async function saveDistance(teacherCode, school, km, matchedSchoolAddress, skipToast) {
    state.distanceByTeacher[teacherCode] = state.distanceByTeacher[teacherCode] || { schools: {} };
    state.distanceByTeacher[teacherCode].schools = state.distanceByTeacher[teacherCode].schools || {};
    state.distanceByTeacher[teacherCode].schools[school] = km;
    if (matchedSchoolAddress) state.matchedSchoolAddress[`${teacherCode}__${school}`] = matchedSchoolAddress;
    if (state.periodType === 'week') renderAllowanceTableWeek(); else renderAllowanceTableSummary();
    try {
      await window.EduRepositories.teachingTravelDistance.setSchoolDistance(teacherCode, school, km);
      if (!skipToast) toast(`Đã lưu khoảng cách ${esc(school)}: ${km}km`);
    } catch (err) {
      toast((err && (window.eduErrorText ? eduErrorText(err) : err.message) ? (window.eduErrorText ? eduErrorText(err) : err.message) : String(err)));
    }
  }

  // ============================================================
  // TỰ ĐỘNG TÍNH KHOẢNG CÁCH (miễn phí, qua Apps Script — xem
  // js/services/apps-script-map-distance.js) — nhà (địa chỉ GV, tab "Giáo
  // viên") → trường, thay vì Điều phối giáo viên phải tự tra tay từng
  // cặp. "Trường" chỉ là TÊN NGẮN tự do (vd "TiH Tân Tạo A", không phải
  // địa chỉ đầy đủ) — nới rộng thành "Trường Tiểu học ... , Thành phố Hồ
  // Chí Minh, Việt Nam" để định vị đúng hơn (best-effort, không đảm bảo
  // tuyệt đối chính xác nếu trùng tên trường ở khu vực khác — nên vẫn xem
  // lại km sau khi tính, sửa tay nếu thấy vô lý).
  // ============================================================
  function expandSchoolQuery(school) {
    let q = school.trim();
    if (/^tih\s/i.test(q)) q = 'Trường Tiểu học ' + q.replace(/^tih\s/i, '');
    if (!/việt nam/i.test(q)) q += ', Thành phố Hồ Chí Minh, Việt Nam';
    return q;
  }

  async function computeOneDistance(teacherCode, school) {
    const teacher = state.teachersByCode[teacherCode];
    const address = teacher && teacher.address && teacher.address.trim();
    if (!address) {
      toast(`${esc(teacherCode)} chưa có địa chỉ nhà — bổ sung ở tab "Giáo viên" trước.`);
      return null;
    }
    try {
      // computeDistanceKm() tự DÒ đúng trường thật gần nhà GV (Apps Script tìm
      // trong bán kính ~33 km quanh nhà, xem apps/src/60-maps.gs) — trả kèm matchedSchoolAddress
      // để soát lại có đúng đã dò trúng trường mong muốn không (hiện trong
      // tooltip + toast, phòng trường hợp trùng tên).
      const result = await window.EduMapDistance.computeDistanceKm(address, expandSchoolQuery(school));
      if (result === null) {
        toast(`Không định vị được "${esc(school)}" hoặc địa chỉ nhà — kiểm tra lại, hoặc điền tay.`);
        return null;
      }
      const { km, matchedSchoolAddress, approximateHome } = result;
      state.approximateHome[teacherCode] = !!approximateHome;
      await saveDistance(teacherCode, school, km, matchedSchoolAddress, true);
      renderDistanceTable(); // cập nhật ngay dấu "~"/tooltip vừa có, không cần bấm "Tính hỗ trợ" lại
      const approxNote = approximateHome ? ' (vị trí nhà chỉ xấp xỉ theo tên đường, không đúng số nhà/hẻm — nên xem lại)' : '';
      toast((matchedSchoolAddress
        ? `${esc(school)}: ${km}km — đã dò trúng "${esc(matchedSchoolAddress)}"`
        : `${esc(school)}: ${km}km (không dò được địa chỉ trường cụ thể, tính theo tên — nên kiểm tra lại)`) + approxNote);
      return km;
    } catch (err) {
      // Hết lượt tính bản đồ trong ngày: dừng cả loạt (xem fillMissingDistances), không báo lỗi từng dòng.
      if (err && err.code === 'resource-exhausted') state.mapsExhausted = true;
      toast('Tính khoảng cách thất bại: ' + (err && (window.eduErrorText ? eduErrorText(err) : err.message) ? (window.eduErrorText ? eduErrorText(err) : err.message) : String(err)));
      return null;
    }
  }

  /** Tính hết mọi ô "Khoảng cách (km)" ĐANG TRỐNG trên bảng hiện tại — dùng
   * chung cho nút "Tính tất cả (miễn phí)" VÀ tự động chạy ngầm mỗi lần
   * bấm "Tính hỗ trợ" (xem loadTravel()) để KHÔNG còn phụ thuộc việc
   * Điều phối giáo viên nhớ bấm nút thủ công — vẫn còn
   * giáo viên chưa được cập nhật km dù code đã chạy đúng, nguyên nhân là
   * PHẢI TỰ BẤM nút mới chạy; giờ chạy tự động ngay khi có ô trống.
   * @param {boolean} [silent] true khi gọi tự động ngầm (không có nút để
   *   disable/đổi chữ, chỉ toast kết quả cuối — tránh làm phiền nếu không
   *   có ô nào trống, vẫn toast khi CÓ tính để người dùng biết đang chạy). */
  async function fillMissingDistances(silent) {
    const btn = document.getElementById('travelGmapsAllBtn');
    const rows = [...document.querySelectorAll('.travel-km-input')].filter((el) => !el.value);
    if (!rows.length) {
      if (!silent) toast('Mọi khoảng cách đang hiện đã có giá trị — không có ô trống nào cần tính.');
      return;
    }
    if (btn) btn.disabled = true;
    let done = 0, ok = 0;
    const originalLabel = btn ? btn.textContent : '';
    toast(`Phát hiện ${rows.length} khoảng cách còn trống — đang tự tính (miễn phí, qua bản đồ Google trong Apps Script)...`);
    for (const input of rows) {
      done++;
      if (state.mapsExhausted) break; // hết lượt bản đồ hôm nay — phần còn lại điền tay/để mai
      if (btn) btn.textContent = `Đang tính (${done}/${rows.length})...`;
      const km = await computeOneDistance(input.dataset.teacher, input.dataset.school);
      if (km !== null) ok++;
    }
    if (btn) { btn.disabled = false; btn.textContent = originalLabel; }
    toast(`Đã tính xong ${ok}/${rows.length} khoảng cách (miễn phí, qua bản đồ Google trong Apps Script).`);
  }
  document.getElementById('travelGmapsAllBtn')?.addEventListener('click', () => fillMissingDistances(false));

  // ============================================================
  // KẾT QUẢ — "Tuần": bảng chi tiết Thứ2→7 (giữ nguyên hành vi cũ).
  // ============================================================
  function renderAllowanceTableWeek() {
    const table = document.getElementById('travelAllowanceTable');
    if (!table) return;
    if (!state.scheduleRows.length) {
      table.innerHTML = '<thead><tr><th>Không có dữ liệu</th></tr></thead><tbody></tbody>';
      return;
    }
    const dayHead = M.WEEKDAYS.map((d) => `<th>${esc(M.WEEKDAY_LABELS[d])}</th>`).join('');
    const rows = state.scheduleRows.map((doc) => {
      const distanceMap = (state.distanceByTeacher[doc.teacherCode] || {}).schools || {};
      let weekTotal = 0;
      const dayCells = M.WEEKDAYS.map((d) => {
        const day = (doc.days && doc.days[String(d)]) || M.emptyDay();
        const { schools, km, amount, missingDistance } = TM.allowanceForDay(day, M, distanceMap);
        weekTotal += amount;
        if (!schools.length) return '<td class="travel-cell-zero">–</td>';
        const title = `${esc(schools.join(' → '))} (${km}km)${missingDistance ? ' — CHƯA đủ khoảng cách' : ''}`;
        const cls = missingDistance ? 'travel-cell-warn' : (amount > 0 ? 'travel-cell-paid' : 'travel-cell-zero');
        return `<td class="${cls}" title="${title}">${amount > 0 ? TM.formatVnd(amount) : '0đ'}${missingDistance ? ' <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>' : ''}</td>`;
      }).join('');
      return `<tr><td class="report-pivot-name">${esc(doc.teacherName || doc.teacherCode)}</td>${dayCells}<td class="report-pivot-total">${TM.formatVnd(weekTotal)}</td></tr>`;
    });
    table.innerHTML = `<thead><tr><th>Giáo viên</th>${dayHead}<th>Tổng tuần</th></tr></thead><tbody>${rows.join('')}</tbody>`;
  }

  // ============================================================
  // KẾT QUẢ — "Tháng/Quý/Năm": gộp NHIỀU document teaching_schedule (mỗi
  // GV có thể có nhiều bản ghi, mỗi bản ghi = 1 tuần) thành 1 dòng/GV —
  // liệt kê từng ngày ra bảng ngang như "Tuần" là không khả thi (1 quý có
  // thể tới ~65 ngày dạy) nên tổng hợp thành Số buổi có hỗ trợ + Tổng tiền.
  // ============================================================
  function renderAllowanceTableSummary() {
    const table = document.getElementById('travelAllowanceTable');
    if (!table) return;
    if (!state.scheduleRows.length) {
      table.innerHTML = '<thead><tr><th>Không có dữ liệu</th></tr></thead><tbody></tbody>';
      return;
    }
    const byTeacher = {}; // teacherCode -> { name, days: 0, total: 0, missing: 0 }
    state.scheduleRows.forEach((doc) => {
      const distanceMap = (state.distanceByTeacher[doc.teacherCode] || {}).schools || {};
      const acc = byTeacher[doc.teacherCode] = byTeacher[doc.teacherCode]
        || { name: doc.teacherName || doc.teacherCode, days: 0, total: 0, missing: 0 };
      M.WEEKDAYS.forEach((d) => {
        const day = (doc.days && doc.days[String(d)]) || M.emptyDay();
        const { schools, amount, missingDistance } = TM.allowanceForDay(day, M, distanceMap);
        if (!schools.length) return;
        if (amount > 0) { acc.days += 1; acc.total += amount; }
        if (missingDistance) acc.missing += 1;
      });
    });
    const rows = Object.values(byTeacher).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'vi'));
    const grandTotal = rows.reduce((s, r) => s + r.total, 0);
    const body = rows.map((r) => `<tr>
        <td class="report-pivot-name">${esc(r.name)}</td>
        <td>${r.days}</td>
        <td class="report-pivot-total">${TM.formatVnd(r.total)}</td>
        <td>${r.missing ? `<span class="travel-cell-warn" style="padding:.15rem .5rem;border-radius:6px" title="Còn ${r.missing} buổi chưa đủ khoảng cách để tính đúng"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ${r.missing}</span>` : '—'}</td>
      </tr>`).join('');
    const footer = `<tr class="report-pivot-footer"><td>Tổng cộng</td><td>${rows.reduce((s, r) => s + r.days, 0)}</td><td class="report-pivot-total">${TM.formatVnd(grandTotal)}</td><td></td></tr>`;
    table.innerHTML = `<thead><tr><th>Giáo viên</th><th>Số buổi có hỗ trợ</th><th>Tổng tiền hỗ trợ</th><th>Thiếu km</th></tr></thead><tbody>${body}${footer}</tbody>`;
  }
})();
