/* ============================================================
   js/models/teaching-schedule.model.js
   Model cho tính năng "Lịch giảng dạy" (teaching-schedule.html) —
   quản lý lịch làm việc/giảng dạy hàng tuần của đội ngũ giáo viên,
   thay thế việc quản lý thủ công trên file Excel
   "LỊCH GIẢNG DẠY TEAM GVTH_NH ....xlsx".

   NGUỒN GỐC CẤU TRÚC DỮ LIỆU: suy ra trực tiếp từ file Excel mẫu người
   dùng cung cấp (không phải tự bịa) — mỗi tuần là 1 sheet, mỗi giáo viên
   chiếm 1 khối 14 dòng: 2 buổi (Sáng/Chiều) × (1 dòng "loại hình phụ
   trách" + 1 dòng "địa điểm giảng dạy" + 5 dòng "tiết 1-5" chứa tên lớp).
   Cột "loại hình phụ trách" là 1 dropdown cố định (đọc được từ
   <dataValidation> trong file gốc) — xem TASK_TYPES bên dưới, PHẢI khớp
   nguyên văn với file Excel để khi nhập/xuất lại không bị lệch.

   3 collection Firestore:
   - "teaching_teachers" : { id (=mã NV, vd "HCM0092"), code, name, phone,
       address, active, createdAt }
   - "teaching_weeks"    : { id (=weekKey "YYYY-MM-DD" của thứ Hai đầu
       tuần), label (vd "7.9 - 12.9.2026"), createdAt }
   - "teaching_schedule" : { id (=`${teacherCode}__${weekKey}`), teacherCode,
       teacherName, weekKey, weekLabel, days: { "2".."7": DaySchedule },
       updatedAt }
     DaySchedule = { morning: Session, afternoon: Session }
     Session     = { type: TASK_TYPES[n]|'', location: string, periods: [p1..p5],
       periodSchools?: [s1..s5] }
     (periodSchools[i] = TRƯỜNG riêng của tiết i+1 khi buổi đó dạy ≥2
     trường khác nhau (location lúc này là "Trường A + Trường B", xem
     joinLocations()/splitLocations() bên dưới) — field TUỲ CHỌN, chỉ có ý
     nghĩa khi location gộp ≥2 trường; ghi bởi mergeSecondarySchoolColumn()
     khi nhập Excel 2 cột/ngày (js/teaching-schedule.js) HOẶC bởi
     syncScheduleLocationsFromTimetable() khi lưu lưới "TKB lớp"
     (js/teaching-timetable.js) — cả 2 nơi đọc `applyScheduleAutoFill()`
     dùng field này để tự điền ĐÚNG "Trường" cho từng tiết thay vì để
     trống khi chỉ có 1 chuỗi `location` gộp (không đủ để biết tiết nào ở
     trường nào). Vắng field này (dữ liệu cũ/buổi 1 trường) → không sao,
     mọi nơi đọc đều coi thiếu = mảng rỗng.
     periods[i] = MÃ LỚP đang dạy tiết i+1 (chuỗi, vd "5/1"), '' nếu
     không dạy tiết đó — gõ trực tiếp, không còn chỉ tích chọn có/không
     (đã thử bản chỉ tích chọn, cần biết ngay đang
     dạy lớp nào ngay tại đây, không muốn phải mở riêng tab "TKB lớp").
     Dữ liệu CŨ (giai đoạn chỉ tích chọn) có thể vẫn là boolean true —
     mọi nơi đọc periods chỉ nên dùng "truthy" (!!p) khi ĐẾM số tiết, và
     kiểm `typeof p === 'string'` khi cần LẤY chữ mã lớp, để tương thích
     ngược với cả 2 giai đoạn dữ liệu.)
   ============================================================ */
(function (global) {
  'use strict';

  const TEACHERS_COLLECTION = 'teaching_teachers';
  const WEEKS_COLLECTION = 'teaching_weeks';
  const SCHEDULE_COLLECTION = 'teaching_schedule';

  // Nguyên văn danh sách <dataValidation> trong file Excel gốc — KHÔNG tự ý
  // đổi thứ tự/chính tả, vì khi xuất lại Excel (tính năng tương lai) hoặc
  // đối chiếu dữ liệu cũ phải khớp domain giá trị đã có.
  const TASK_TYPES = Object.freeze([
    'Dạy chính',
    'Dạy Trám',
    'Dạy Trực Tuyến',
    'Ôn Thi',
    'Trợ Giảng',
    'Dự Giảng',
    'Soạn bài',
    'Làm việc tại cty',
    'WFH',
    'Khám SK',
    // 12/2026: tách "Nghỉ phép/ lễ" thành 2 loại riêng — nghỉ phép (cá nhân, có đơn) khác hẳn nghỉ lễ (cả trường/cả
    // nước nghỉ). Dữ liệu cũ còn giá trị LEGACY_LEAVE_TYPE vẫn đọc/hiện được (xem NON_TEACHING_TYPES, ô chọn ở
    // teaching-schedule.js chỉ hiện giá trị cũ khi buổi đó đang dùng nó).
    'Nghỉ phép',
    'Nghỉ lễ',
  ]);
  const LEGACY_LEAVE_TYPE = 'Nghỉ phép/ lễ';

  // Loại hình áp cho CẢ BUỔI, KHÔNG có tiết/lớp (12/2026 — nguồn chung cho Tổng quan, TKB lớp, Điểm danh, sửa lịch).
  // Buổi mang loại này thì mọi tiết TRỐNG: bỏ cả mã lớp gõ ở Lịch tuần lẫn lớp cũ trong TKB lớp. Trước: buổi chuyển
  // "Soạn bài" (trường thi, giáo viên được nghỉ dạy) vẫn hiện "Soạn bài · 6A4", "Soạn bài · 6A1" lấy từ TKB lớp cũ.
  const NON_TEACHING_TYPES = Object.freeze(['Soạn bài', 'Làm việc tại cty', 'WFH', 'Khám SK', 'Nghỉ phép', 'Nghỉ lễ', LEGACY_LEAVE_TYPE]);
  function isNonTeachingType(type) {
    return NON_TEACHING_TYPES.includes(String(type || '').trim());
  }

  // Thứ tự hiển thị Thứ 2 → Thứ 7 (Excel không có Chủ nhật trong lịch này).
  const WEEKDAYS = Object.freeze([2, 3, 4, 5, 6, 7]);
  const WEEKDAY_LABELS = Object.freeze({ 2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7' });
  const SESSIONS = Object.freeze(['morning', 'afternoon']);
  const SESSION_LABELS = Object.freeze({ morning: 'Sáng', afternoon: 'Chiều' });
  const PERIODS_PER_SESSION = 5;

  function emptySession() {
    return { type: '', location: '', periods: ['', '', '', '', ''] };
  }

  // Dấu nối dùng khi 1 buổi PHÁT SINH dạy ở NHIỀU TRƯỜNG khác nhau (vd tiết
  // 1-2 trường A, tiết 3-5 trường B — xem tab "TKB lớp", nơi mỗi tiết
  // giữ riêng tên trường) — field `location` (vốn chỉ 1 trường/buổi) khi đó
  // được TỰ ĐỘNG đồng bộ ngược thành "Trường A + Trường B" (xem
  // js/teaching-timetable.js!syncScheduleLocationsFromTimetable(), chạy mỗi
  // lần Admin lưu lưới TKB). Mọi nơi ĐANG đếm/tính theo từng trường riêng lẻ
  // (thống kê, hỗ trợ xăng xe) phải tách qua splitLocations() thay vì dùng
  // thẳng chuỗi `location`, để không tính nhầm 2 trường thành 1.
  const LOCATION_SEP = ' + ';

  /** Tách `location` (chuỗi) thành danh sách tên trường riêng lẻ — dữ liệu
   * bình thường (1 trường/buổi) trả về mảng đúng 1 phần tử như cũ. */
  function splitLocations(location) {
    return String(location || '')
      .split(LOCATION_SEP)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  /** Ghép danh sách tên trường (đã gộp trùng, giữ thứ tự) thành 1 chuỗi
   * `location` — chiều ngược lại của splitLocations(). */
  function joinLocations(schools) {
    return (schools || []).map((s) => String(s || '').trim()).filter(Boolean).join(LOCATION_SEP);
  }
  function emptyDay() {
    return { morning: emptySession(), afternoon: emptySession() };
  }

  /** Mã lớp THẬT của từng tiết trong 1 buổi, gộp "Lịch tuần" (sess.periods) với
   * "TKB lớp" (ttCells, đọc qua cellOf) — Lịch tuần là NGUỒN GỐC: buổi nào
   * đã gõ ít nhất 1 mã lớp ở Lịch tuần thì tiết 1-5 lấy ĐÚNG theo Lịch tuần
   * (tiết để trống = không dạy, dù TKB cũ còn lưu lớp), chỉ tiết > 5 (khung giờ
   * TKB tự thêm) mới lấy từ TKB. Buổi Lịch tuần chưa gõ mã lớp nào → lấy TKB.
   * Trước đây TKB luôn được ưu tiên: sửa Lịch tuần bớt 1 tiết thì "Tổng quan"
   * vẫn hiện tiết cũ (TKB không tự xoá ô) — giáo viên báo "sửa rồi vẫn 3 tiết". */
  function effectivePeriods(sess, ttCells, cellOf) {
    if (sess && isNonTeachingType(sess.type)) {
      const n = Math.max(PERIODS_PER_SESSION, Array.isArray(ttCells) ? ttCells.length : 0);
      return Array.from({ length: n }, () => '');
    }
    const own = (sess && Array.isArray(sess.periods) ? sess.periods : [])
      .map((p) => (typeof p === 'string' ? p.trim() : ''));
    const tt = (Array.isArray(ttCells) ? ttCells : [])
      .map((c) => String((cellOf ? cellOf(c).maLop : c) || '').trim());
    const ownWins = own.some(Boolean);
    const len = Math.max(PERIODS_PER_SESSION, own.length, tt.length);
    return Array.from({ length: len }, (_, i) => (ownWins && i < PERIODS_PER_SESSION ? own[i] || '' : tt[i] || ''));
  }
  /** Khung ngày trống đủ 7 (Thứ2→7) cho 1 giáo viên/tuần mới tinh. */
  /** Buổi đã chuyển sang loại hình không dạy (Soạn bài, Nghỉ lễ…) → bỏ mã lớp/trường từng tiết của buổi đó, giữ
   * nguyên loại hình (và địa điểm, nếu người dùng tự ghi sau khi chuyển). Dùng khi LƯU (dữ liệu sạch, không còn
   * "Soạn bài · 6A4"). Trả về số tiết đã bỏ. */
  function clearNonTeachingPeriods(days) {
    let removed = 0;
    WEEKDAYS.forEach((d) => {
      const day = days && days[String(d)];
      if (!day) return;
      SESSIONS.forEach((s) => {
        const sess = day[s];
        if (!sess || !isNonTeachingType(sess.type)) return;
        removed += (sess.periods || []).filter((p) => (typeof p === 'string' ? p.trim() : !!p)).length;
        sess.periods = ['', '', '', '', ''];
        if (sess.periodSchools) delete sess.periodSchools;
      });
    });
    return removed;
  }

  function emptyDays() {
    const days = {};
    WEEKDAYS.forEach((d) => { days[String(d)] = emptyDay(); });
    return days;
  }

  function scheduleDocId(teacherCode, weekKey) {
    return `${teacherCode}__${weekKey}`;
  }

  /**
   * Tính "THỐNG KÊ THEO TUẦN" cho 1 giáo viên — mô phỏng ĐÚNG các công
   * thức thống kê trong file Excel gốc, tính trực tiếp từ dữ liệu "days"
   * (không lưu số liệu tĩnh vào Firestore) để không bao giờ bị lệch/cũ
   * so với dữ liệu thật.
   */
  function computeWeekStats(days) {
    const locSet = { 'Dạy chính': new Set(), 'Dạy Trám': new Set() };
    let periodsMain = 0, periodsSub = 0, periodsReview = 0;
    let sessionsPrep = 0, sessionsOffice = 0, sessionsMentor = 0, sessionsLeave = 0, sessionsHoliday = 0;
    const reviewLocSet = new Set();

    WEEKDAYS.forEach((d) => {
      const day = (days && days[String(d)]) || emptyDay();
      SESSIONS.forEach((s) => {
        const sess = day[s] || emptySession();
        // periods[i] là MÃ LỚP (chuỗi) — dữ liệu CŨ hơn có thể vẫn là
        // boolean true (giai đoạn chỉ tích chọn), nên ĐẾM số tiết chỉ xét
        // "truthy" (!!p), TUYỆT ĐỐI không gọi .trim() ở đây vì boolean
        // không có hàm đó (chỉ .trim() khi đã chắc chắn là string, xem
        // ownPeriodClassCodes() trong teaching-schedule.js).
        const taughtPeriods = (sess.periods || []).filter((p) => !!p).length;
        if (sess.type === 'Dạy chính') {
          splitLocations(sess.location).forEach((loc) => locSet['Dạy chính'].add(loc));
          periodsMain += taughtPeriods;
        } else if (sess.type === 'Dạy Trám') {
          splitLocations(sess.location).forEach((loc) => locSet['Dạy Trám'].add(loc));
          periodsSub += taughtPeriods;
        } else if (sess.type === 'Ôn Thi' || sess.type === 'Dạy Trực Tuyến') {
          splitLocations(sess.location).forEach((loc) => reviewLocSet.add(loc));
          periodsReview += taughtPeriods;
        } else if (sess.type === 'Soạn bài') {
          sessionsPrep++;
        } else if (sess.type === 'Làm việc tại cty') {
          sessionsOffice++;
        } else if (sess.type === 'Trợ Giảng' || sess.type === 'Dự Giảng') {
          sessionsMentor++;
        } else if (sess.type === 'Nghỉ phép' || sess.type === LEGACY_LEAVE_TYPE) {
          sessionsLeave++;
        } else if (sess.type === 'Nghỉ lễ') {
          sessionsHoliday++;
        }
      });
    });

    return {
      schoolsMain: locSet['Dạy chính'].size,
      periodsMain,
      schoolsSub: locSet['Dạy Trám'].size,
      periodsSub,
      schoolsReview: reviewLocSet.size,
      periodsReview,
      sessionsPrep,
      sessionsOffice,
      sessionsMentor,
      sessionsLeave,
      sessionsHoliday,
    };
  }

  // Thời điểm do MÁY CHỦ ghi — model chỉ đánh dấu, tầng repository (base-repository.js) đổi sang
  // FieldValue.serverTimestamp() của Firestore. Model không phụ thuộc Firebase (docs/architecture/CLEAN-ARCHITECTURE.md).
  global.EduModels = global.EduModels || {};
  const SERVER_TIME = global.EduModels.SERVER_TIME || (global.EduModels.SERVER_TIME = Object.freeze({ __eduServerTime: true }));

  function buildTeacher({ code, name, phone, address }) {
    return {
      code: (code || '').trim(),
      name: (name || '').trim(),
      phone: (phone || '').trim(),
      address: (address || '').trim(),
      active: true,
      createdAt: SERVER_TIME,
    };
  }

  function buildWeek({ label }) {
    return {
      label: (label || '').trim(),
      createdAt: SERVER_TIME,
    };
  }

  /** Suy ra nhãn hiển thị "dd.mm - dd.mm.yyyy" (Thứ2→Thứ7) từ ngày Thứ 2
   * đầu tuần (chuỗi "YYYY-MM-DD" của input type=date) — dùng khi tạo tuần
   * mới thủ công (nút "Tuần mới"), tự gợi ý nhãn giống format của file
   * Excel gốc để không phải gõ tay. */
  function labelFromMonday(mondayStr) {
    const d = new Date(`${mondayStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return mondayStr;
    const sat = new Date(d);
    sat.setDate(d.getDate() + 5);
    const fmt = (x) => `${x.getDate()}.${x.getMonth() + 1}`;
    return `${fmt(d)} - ${fmt(sat)}.${sat.getFullYear()}`;
  }

  const pad2 = (n) => String(n).padStart(2, '0');
  /** Nhãn tuần "d.m - d.m.yyyy" (vd "28.12 - 2.1.2027") → weekKey Thứ 2 "YYYY-MM-DD".
   * Năm trong nhãn là năm của NGÀY CUỐI tuần: tuần vắt qua năm mới (tháng đầu > tháng cuối)
   * thì Thứ 2 thuộc năm trước — trước 26/12/2026 lấy thẳng năm 2027 cho 28.12 → "2027-12-28".
   * Không đọc được → null. */
  function weekKeyFromLabel(label) {
    const s = String(label || '');
    const dm = [...s.matchAll(/(\d{1,2})\.(\d{1,2})(?!\d)/g)];
    const y = s.match(/(\d{4})/);
    if (!dm.length || !y) return null;
    const day = +dm[0][1], month = +dm[0][2];
    let year = +y[1];
    if (dm.length > 1 && month > +dm[1][2]) year -= 1;
    if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31)) return null;
    return `${year}-${pad2(month)}-${pad2(day)}`;
  }
  /** Thứ 2 THẬT ("YYYY-MM-DD") của 1 tuần đã lưu: khoá đã lưu sai năm (nhập từ Excel trước bản sửa,
   * vd id "2027-12-28" nhãn "28.12 - 2.1.2027") thì lấy theo nhãn — chỉ khi hai bên cùng ngày/tháng,
   * khác đúng năm; còn lại giữ nguyên id. Dùng cho mọi phép tính ngày (gộp Phiếu công tác, minh chứng). */
  function mondayOfWeek(id, label) {
    const k = weekKeyFromLabel(label);
    if (!k || !/^\d{4}-\d{2}-\d{2}$/.test(id || '') || k === id) return id;
    return k.slice(5) === id.slice(5) ? k : id;
  }

  // ── Tuần vắt qua năm mới lưu 2 mã (29/12/2026) ──
  // Nhập Excel trước 26/12/2026 lưu tuần "28.12 - 2.1.2027" thành "2027-12-28"; nhập lại sau bản sửa thành "2026-12-28"
  // → ô chọn tuần hiện 2 dòng giống hệt, lịch nằm rải ở 2 nơi. Tầng repository đọc cả 2 mã, trả về 1 tuần mang mã đúng.
  // Chỉ tuần có Thứ 2 từ 27 đến 31/12 mới có mã sai được (mỗi năm nhiều nhất 1 tuần) — tuần khác không đọc thêm gì.
  /** Mã sai năm có thể có của tuần `id` (Thứ 2, 27–31/12) → "năm+1-12-dd"; tuần khác → null. */
  function wrongYearKey(id) {
    const m = /^(\d{4})-12-(2[7-9]|3[01])$/.exec(id || '');
    return m && new Date(+m[1], 11, +m[2]).getDay() === 1 ? `${+m[1] + 1}-12-${m[2]}` : null;
  }
  /** Mã đúng của tuần: "2027-12-28" (không phải Thứ 2, năm trước mới là Thứ 2) → "2026-12-28"; còn lại giữ nguyên. */
  function rightYearKey(id) {
    const m = /^(\d{4})(-12-\d{2})$/.exec(id || '');
    const k = m && `${+m[1] - 1}${m[2]}`;
    return k && wrongYearKey(k) === id ? k : id;
  }
  const hasText = (v) => (typeof v === 'string' ? !!v.trim() : v === true || (!!v && typeof v === 'object' && Object.values(v).some(hasText)));
  const stampMs = (v) => (v && typeof v.seconds === 'number' ? v.seconds * 1e3 + (Number(v.nanoseconds) || 0) / 1e6 : 0);
  /** Document lịch/TKB đọc được ở cả 2 mã → mỗi giáo viên/tuần 1 document mang mã đúng. Bản có nội dung thắng bản trống
   * (không để bản trống che lịch đã nhập); cả hai có nội dung thì bản sửa sau thắng. fromWrongKey: bản lấy từ mã sai. */
  function foldWrongYearRows(rows) {
    const pos = new Map(), out = [];
    (rows || []).forEach((r) => {
      const wk = rightYearKey(r.weekKey);
      const row = wk === r.weekKey ? r : Object.assign({}, r, { id: scheduleDocId(r.teacherCode, wk), weekKey: wk, fromWrongKey: true });
      const k = row.weekKey && row.teacherCode ? scheduleDocId(row.teacherCode, row.weekKey) : row.id;
      if (!pos.has(k)) { pos.set(k, out.length); out.push(row); return; }
      const old = out[pos.get(k)], a = hasText(row.days), b = hasText(old.days);
      const ta = stampMs(row.updatedAt), tb = stampMs(old.updatedAt);
      if (a !== b ? a : ta !== tb ? ta > tb : !row.fromWrongKey) out[pos.get(k)] = row;
    });
    return out;
  }
  /** Danh sách tuần → mỗi tuần thật 1 dòng, mang mã đúng. */
  function foldWrongYearWeeks(weeks) {
    const byId = new Map();
    (weeks || []).forEach((w) => {
      const id = rightYearKey(w.id);
      if (id === w.id || !byId.has(id)) byId.set(id, id === w.id ? w : Object.assign({}, w, { id }));
    });
    return [...byId.values()];
  }

  /** weekKey (Thứ 2 đầu tuần, "YYYY-MM-DD") của TUẦN HIỆN TẠI theo giờ máy
   * người dùng — dùng để mỗi lần mở trang đều tự nhảy đúng vào tuần đang
   * diễn ra (thay vì luôn dừng ở tuần cuối danh sách), xem renderWeekSelect()
   * trong teaching-schedule.js. */
  function todayWeekKey() {
    const now = new Date();
    const dow = now.getDay(); // 0=CN, 1=Thứ2, ... 6=Thứ7
    const diffToMonday = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
    const y = monday.getFullYear();
    const m = String(monday.getMonth() + 1).padStart(2, '0');
    const d = String(monday.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /** Danh sách tuần trong ô chọn: chỉ khoảng 1 tháng quanh tuần này (2 tuần
   * trước, 2 tuần sau) + tuần đang chọn, cuối cùng là "Xem tất cả…" — đỡ phải
   * lướt cả năm. weeks đã sort tăng dần theo id. */
  const WEEK_ALL = '__all';
  const escW = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function weekWindow(weeks, keep, span) {
    const n = span == null ? 2 : span;
    if (weeks.length <= n * 2 + 2) return weeks.slice();
    const today = todayWeekKey();
    let i = weeks.findIndex((w) => mondayOfWeek(w.id, w.label) >= today);
    if (i < 0) i = weeks.length - 1;
    const lo = Math.max(0, Math.min(i - n, weeks.length - (n * 2 + 1)));
    const ids = new Set(weeks.slice(lo, lo + n * 2 + 1).map((w) => w.id));
    [].concat(keep || []).forEach((k) => { if (k) ids.add(k); });
    return weeks.filter((w) => ids.has(w.id));
  }
  function weekOptionsHtml(weeks, keep, all) {
    const today = todayWeekKey();
    const list = all ? weeks : weekWindow(weeks, keep);
    const near = (w) => { // số tuần cách tuần này, tính theo ngày nên không lệch giờ
      const n = Math.round((Date.parse(mondayOfWeek(w.id, w.label)) - Date.parse(today)) / 6048e5);
      return n === 0 ? ' · tuần này' : n === -1 ? ' · tuần trước' : n === 1 ? ' · tuần sau' : '';
    };
    let html = list.map((w) => `<option value="${escW(w.id)}">${escW(w.label || w.id)}${near(w)}</option>`).join('');
    if (list.length < weeks.length) html += `<option value="${WEEK_ALL}">Xem tất cả ${weeks.length} tuần…</option>`;
    return html;
  }
  /** Giáo viên đã nhập ÍT NHẤT 1 buổi có "loại hình phụ trách" trong tuần
   * hay chưa — dùng cho thanh tiến độ + bộ lọc "chỉ hiện GV chưa có lịch". */
  function hasAnySchedule(days) {
    if (!days) return false;
    return WEEKDAYS.some((d) => {
      const day = days[String(d)];
      if (!day) return false;
      return SESSIONS.some((s) => day[s] && day[s].type);
    });
  }

  /** Soát lỗi trước khi xuất PDF (Phiếu công tác, Lịch giảng dạy). Hàm thuần, chỉ đọc `days` đã tải: 0 lượt Firebase.
   * entries: [{ weekKey: Thứ 2 thật 'YYYY-MM-DD', days, missing: true nếu tuần chưa tạo, dates: ['YYYY-MM-DD'] ngày cần soát
   * (bỏ trống = cả Thứ 2–7) }]. leave: [{ from, to, fromS, toS }] đơn nghỉ của chính giáo viên (tuỳ chọn).
   * Trả về [{ kind, text }]: tuan-trong | loai-trong | thieu-truong | thieu-lop | trung-nghi. */
  function exportIssues(entries, leave) {
    const out = [];
    const dateOf = (wk, d) => { const p = String(wk).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2] + (d - 2)); };
    const isoOf = (x) => `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
    const short = (x) => `${x.getDate()}/${x.getMonth() + 1}`;
    const onLeave = (k, s) => (leave || []).some((l) => l && l.from && l.to && k >= l.from && k <= l.to
      && !(k === l.from && l.fromS === 'pm' && s === 'morning') && !(k === l.to && l.toS === 'am' && s === 'afternoon'));
    (entries || []).forEach((e) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(e.weekKey || ''))) return;
      const want = (d) => !e.dates || !e.dates.length || e.dates.includes(isoOf(dateOf(e.weekKey, d)));
      const days = WEEKDAYS.filter(want);
      if (!days.length) return;
      const first = dateOf(e.weekKey, days[0]), last = dateOf(e.weekKey, days[days.length - 1]);
      const span = days.length > 1 ? `${short(first)}–${short(last)}` : short(first);
      if (e.missing || !hasAnySchedule(e.days)) {
        out.push({ kind: 'tuan-trong', text: `${span}: ${e.missing ? 'tuần này chưa được tạo' : 'chưa nhập lịch'}, các ngày này sẽ không có trên phiếu.` });
        return;
      }
      days.forEach((d) => {
        const day = (e.days && e.days[String(d)]) || emptyDay();
        const date = dateOf(e.weekKey, d);
        SESSIONS.forEach((s) => {
          const sess = day[s] || emptySession();
          const type = String(sess.type || '').trim();
          const hasClass = (sess.periods || []).some((p) => typeof p === 'string' && p.trim());
          const where = `${WEEKDAY_LABELS[d]} ${short(date)}, ${SESSION_LABELS[s].toLowerCase()}`;
          if (!type) {
            if (hasClass) out.push({ kind: 'loai-trong', text: `${where}: có mã lớp nhưng chưa chọn loại hình.` });
            return;
          }
          if (isNonTeachingType(type)) return;
          if (onLeave(isoOf(date), s)) out.push({ kind: 'trung-nghi', text: `${where}: có đơn nghỉ phép nhưng lịch vẫn ghi ${type}.` });
          if (!splitLocations(sess.location).length) out.push({ kind: 'thieu-truong', text: `${where}: ${type} chưa ghi trường, phiếu sẽ thiếu tên trường.` });
          if (!hasClass) out.push({ kind: 'thieu-lop', text: `${where}: ${type} chưa có mã lớp ở tiết nào, ngày này không lên phiếu.` });
        });
      });
    });
    return out;
  }

  global.EduModels = global.EduModels || {};
  global.EduModels.TeachingSchedule = {
    exportIssues,
    TEACHERS_COLLECTION,
    WEEKS_COLLECTION,
    SCHEDULE_COLLECTION,
    TASK_TYPES,
    LEGACY_LEAVE_TYPE,
    NON_TEACHING_TYPES,
    isNonTeachingType,
    clearNonTeachingPeriods,
    WEEKDAYS,
    WEEKDAY_LABELS,
    SESSIONS,
    SESSION_LABELS,
    PERIODS_PER_SESSION,
    LOCATION_SEP,
    splitLocations,
    joinLocations,
    emptySession,
    emptyDay,
    emptyDays,
    effectivePeriods,
    scheduleDocId,
    computeWeekStats,
    buildTeacher,
    buildWeek,
    labelFromMonday,
    weekKeyFromLabel,
    mondayOfWeek,
    wrongYearKey,
    rightYearKey,
    foldWrongYearRows,
    foldWrongYearWeeks,
    todayWeekKey,
    hasAnySchedule,
    WEEK_ALL,
    weekWindow,
    weekOptionsHtml,
  };
})(window);
