// ====== ROUTER ======
// Mọi API đi qua doPost với body JSON { action, idToken?, ... } (Content-Type text/plain
// để trình duyệt không gửi preflight — Apps Script không xử lý OPTIONS).
// roles = null: công khai (submitExam / mosSubmit / rosterByCode / aiAsk — học sinh không đăng nhập; submitBatch tự kiểm RELAY_TOKEN). Còn lại bắt buộc
// Firebase ID token và vai trò nằm trong danh sách (xem requireRole_ trong 20-auth.gs).

const ROLES_RESULTS = ['admin', 'coordinator', 'school_admin', 'teacher']; // giống quyền đọc quiz_results
const ROLES_MANAGE = ['admin', 'coordinator', 'school_admin'];         // xoá bài, roster, báo cáo
const ROLES_MAPS = ['admin', 'teaching_coordinator', 'teacher', 'coordinator', 'school_admin'];
const ROLES_ADMIN = ['admin'];
const ROLES_STAFF = ['admin', 'coordinator', 'school_admin', 'teaching_coordinator', 'teacher']; // mọi tài khoản quản trị
const ROLES_TIMETABLE = ['admin', 'teaching_coordinator', 'teacher']; // lịch giảng dạy (điều phối GV chỉ xem)
const ROLES_TEACH = ['admin', 'teacher'];                              // trang Điểm danh (sổ lớp điều phối)

// Hàm (không phải hằng) để không phụ thuộc thứ tự nạp file khi dán thành nhiều file .gs.
function routes_() {
  return {
    ping:          { roles: null,          handler: function () { return { version: BACKEND_VERSION }; } },
    submitExam:    { roles: null,          handler: function (p) { return writeSubmissionLog_(p.payload); } },
    mosSubmit:     { roles: null,          handler: function (p) { return writeMosLog_(p.payload); } },
    submitBatch:   { roles: null,          handler: submitBatch_ }, // máy chủ trường — tự kiểm RELAY_TOKEN (36-batch.gs)
    listResults:   { roles: ROLES_RESULTS, handler: listResults_ },
    wrongStats:    { roles: ROLES_RESULTS, handler: wrongStats_ },
    deleteResults: { roles: ROLES_MANAGE,  handler: deleteResults_ },
    getRoster:     { roles: ROLES_MANAGE,  handler: function (p, who) { return getRoster_(p.lop, who); } },
    getScores:     { roles: ROLES_MANAGE,  handler: function (p, who) { return getScores_(p.lop, p.baiThi, who); } },
    getDashboard:  { roles: ROLES_MANAGE,  handler: function (p, who) { return buildDashboardPayload_(p.lop, who); } },
    writeReport:   { roles: ROLES_MANAGE,  handler: function (p) { return writeSummaryReport_(p.report); } },
    mapDistance:   { roles: ROLES_MAPS,    handler: mapDistance_ },
    githubReadFile:{ roles: ROLES_ADMIN,   handler: githubReadFile_ },
    githubPublish: { roles: ROLES_ADMIN,   handler: githubPublish_ },
    publishRoster: { roles: ROLES_ADMIN,   handler: publishRoster_ },
    publishRosterCodes: { roles: ROLES_ADMIN, handler: publishRosterCodes_ }, // 75-roster-codes.gs
    rosterByCode:  { roles: null,          handler: rosterByCode_ },          // công khai: mã lớp → tên 1 lớp
    rosterBySchoolCode: { roles: null,     handler: rosterBySchoolCode_ },    // công khai: mã trường → lớp + tên của 1 trường
    lessonProgress: { roles: null,         handler: lessonProgress_ },        // 52-lesson-progress.gs — công khai: mã trường → bài vừa dạy / sắp dạy từng lớp
    logActivity:   { roles: ROLES_STAFF,   handler: logActivity_ },
    arenaRoomLog:  { roles: ROLES_STAFF,   handler: arenaRoomLog_ },
    arenaRelayTicket: { roles: ROLES_STAFF, handler: arenaRelayTicket_ },
    classSheetWrite:  { roles: ROLES_TEACH, handler: classSheetWrite_ },
    classBooks:       { roles: ROLES_TEACH, handler: classBooks_ },      // 49-class-books.gs — sổ lớp theo trường được gán
    classBookSave:    { roles: ROLES_TEACH, handler: classBookSave_ },
    classBookRemove:  { roles: ROLES_TEACH, handler: classBookRemove_ },
    examSets:         { roles: ROLES_TEACH, handler: examSets_ },        // 51-exam-sets.gs — đề riêng / đề chung của trường
    mySchoolCodes:    { roles: ROLES_TEACH, handler: mySchoolCodes_ },   // 75-roster-codes.gs — mã trường (chỉ trường được gán)
    examSetGet:       { roles: ROLES_TEACH, handler: function (p, who) { return examSetGet_(p, who); } },
    examSetSave:      { roles: ROLES_TEACH, handler: examSetSave_ },
    examSetRemove:    { roles: ROLES_TEACH, handler: examSetRemove_ },
    teachingRead:     { roles: ROLES_TIMETABLE, handler: teachingRead_ },  // 53-teaching-store.gs — lịch giảng dạy, TKB lớp, giờ tiết
    teachingWrite:    { roles: ROLES_TIMETABLE, handler: teachingWrite_ }, // giáo viên: chỉ lịch của mình
    classSheetRead:   { roles: ROLES_TEACH, handler: classSheetRead_ },  // sổ đã tắt link công khai
    classSheetInfo:   { roles: ROLES_TEACH, handler: classSheetInfo_ },
    aiAsk:         { roles: null,          handler: aiAsk_ },        // 78-ai.gs — công khai: giải thích câu sai, câu hỏi nhanh (có trần lượt)
    aiAskStaff:    { roles: ROLES_STAFF,   handler: aiAskStaff_ },
    aiReport:      { roles: null,          handler: aiReport_ },     // 78-ai.gs — công khai: báo câu trả lời AI có vấn đề (10/ngày/máy)
    aiStatus:      { roles: ROLES_STAFF,   handler: aiStatus_ },
    aiConfig:      { roles: ROLES_ADMIN,   handler: aiConfig_ },
  };
}

/**
 * GET chỉ còn kiểm tra sống (mở URL Web App trên trình duyệt). Trước đây getRoster /
 * getScores / getDashboard chạy bằng GET KHÔNG cần đăng nhập — ai có URL đều đọc được
 * danh sách học sinh (kể cả email) và điểm. Nay chuyển sang doPost + đăng nhập.
 */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || '';
  if (action && action !== 'ping') {
    return jsonOutput_({ ok: false, code: 'moved', error: 'API "' + action + '" chỉ nhận POST kèm đăng nhập.' });
  }
  return jsonOutput_({ ok: true, data: { service: 'IC3 Apps Script', version: BACKEND_VERSION } });
}

function doPost(e) {
  let payload;
  try {
    payload = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonOutput_({ ok: false, code: 'invalid-argument', error: 'Payload không hợp lệ: ' + err });
  }
  return jsonOutput_(handleRequest_(payload || {}));
}

/** Tách khỏi doPost để chạy thử trong editor/test mà không cần Web App. */
function handleRequest_(payload) {
  const route = routes_()[payload.action || ''];
  if (!route) return { ok: false, code: 'not-found', error: 'Không rõ action: ' + payload.action };
  try {
    const who = route.roles ? requireRole_(authenticate_(payload.idToken), route.roles) : null;
    return { ok: true, data: route.handler(payload, who) };
  } catch (err) {
    // err.code (nếu có) giúp web phân biệt lỗi "gửi lại vô ích" với lỗi tạm thời.
    return { ok: false, code: (err && err.code) || 'internal', error: String((err && err.message) || err) };
  }
}

/** Lỗi kèm mã cho web (vd 'permission-denied', 'invalid-argument', 'conflict'). */
function appError_(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}
