/** GHI BẢNG TUẦN TỪ APP SỔ ĐẦU BÀI – tệp thêm vào script "Sổ đầu bài IC3" (bản 7) đang có trong sổ.
 *
 * Cài:
 *   1. Mở sổ đầu bài → Tiện ích mở rộng → Apps Script → dấu + cạnh "Tệp" → Tập lệnh → đặt tên GhiBangTuan → dán toàn bộ tệp này.
 *   2. Ở tệp mã cũ, trong hàm doPost, thêm 1 dòng ngay dưới dòng  if (p.action === 'week') ...
 *        if (p.action === 'bangTuan') return out_(sdbBangTuan_(p));
 *   3. Lưu → Triển khai → Quản lý các bản triển khai → bút chì → Phiên bản mới → Triển khai.
 *   4. Trong app: dán URL ứng dụng web (…/exec) và mã ở dòng TOKEN của tệp mã cũ.
 * Tệp này không có doPost/doGet/onOpen nên không đụng menu "Sổ đầu bài IC3". Mã bảo vệ kiểm ở doPost cũ (TOKEN).
 */
function sdbBangTuan_(p) {
  var lock = LockService.getDocumentLock(); lock.waitLock(30000);
  try { return sdbWriteWeek_(SpreadsheetApp.getActive(), p); } finally { lock.releaseLock(); }
}

var SDB_FIRST_ROW = 9;      // dòng tiết đầu tiên (A9)
var SDB_COLS = 10;          // A:J
var SDB_TITLE_ROW = 6;      // "Tuần học thứ …"

function sdbWeekNo_(name) { var m = /^\s*tu[aầ]n\s*(\d+)\s*$/i.exec(name); return m ? +m[1] : 0; }
function sdbPad_(n) { return (n < 10 ? '0' : '') + n; }

/** d: { n, weekText, rows: [[A..J]], plan: [[K,L,M]], teachers: [[tên đầy đủ, số tiết]], total, overwrite } */
function sdbWriteWeek_(ss, d) {
  var n = +d.n, rows = d.rows || [];
  if (!n || !rows.length) throw new Error('Thiếu số tuần hoặc chưa có tiết');
  var name = 'Tuần ' + sdbPad_(n);
  var sh = null, src = null, best = 0;
  ss.getSheets().forEach(function (s) {
    var k = sdbWeekNo_(s.getName());
    if (k === n) sh = s;
    else if (k && k < n && k > best) { best = k; src = s; }
  });
  if (sh && !d.overwrite) return { ok: false, exists: true, error: 'Đã có tab ' + sh.getName() };
  if (!sh) {
    if (!src) throw new Error('Không tìm thấy tab "Tuần NN" nào trước tuần ' + n + ' để làm mẫu');
    sh = src.copyTo(ss).setName(name);
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(src.getIndex() + 1);
  }

  // Vùng tiết cũ: từ dòng 9 tới trước dòng "Số tiết …"/"Tổng cộng"
  var foot = sdbFindFoot_(sh);
  var old = foot.first - SDB_FIRST_ROW, want = rows.length;
  if (want > old) sh.insertRowsAfter(foot.first - 1, want - old);           // dòng thêm mang định dạng dòng tiết cuối
  else if (want < old) sh.deleteRows(SDB_FIRST_ROW + want, old - want);
  foot = sdbFindFoot_(sh);

  var grid = rows.map(function (r) { var a = r.slice(0, SDB_COLS); while (a.length < SDB_COLS) a.push(''); return a.map(function (v) { return v == null ? '' : String(v); }); });
  sh.getRange(SDB_FIRST_ROW, 1, want, 1).setNumberFormat('@'); // ngày d/m/yyyy giữ nguyên chữ, không bị đổi theo vùng (m/d)
  sh.getRange(SDB_FIRST_ROW, 1, want, SDB_COLS).clearContent().setValues(grid);

  // Khối báo giảng K8:M (xoá chữ cũ trong vùng tiết rồi ghi)
  var plan = d.plan || [];
  sh.getRange(8, 11, Math.max(1, foot.first - 8), 3).clearContent();
  if (plan.length) sh.getRange(8, 11, plan.length, 3).setValues(plan.map(function (r) { return [r[0] || '', r[1] || '', r[2] || '']; }));

  if (d.weekText) sh.getRange(SDB_TITLE_ROW, 1).setValue(d.weekText);

  // Dòng đếm tiết: giữ cách xưng hô cũ (thầy/cô) theo tên gọi, thêm/bớt dòng cho đủ GV
  var teachers = d.teachers || [];
  if (teachers.length && foot.teacherRows.length) {
    var prev = {}, defTitle = 'thầy';
    foot.teacherRows.forEach(function (t, i) {
      var m = /^Số tiết\s+(\S+)\s+(.+?)\s+dạy/i.exec(t.text);
      if (m) { prev[m[2].toLowerCase()] = m[1]; if (!i) defTitle = m[1]; }
    });
    var have = foot.teacherRows.length, need = teachers.length, at = foot.teacherRows[0].row;
    if (need > have) sh.insertRowsAfter(at + have - 1, need - have);
    else if (need < have) sh.deleteRows(at + need, have - need);
    sh.getRange(at, 1, need, 1).setValues(teachers.map(function (t) {
      var given = String(t[0]).trim().split(/\s+/).pop();
      return ['Số tiết ' + (prev[given.toLowerCase()] || defTitle) + ' ' + given + ' dạy: ' + sdbPad_(+t[1]) + ' tiết.'];
    }));
    foot = sdbFindFoot_(sh);
  }
  if (foot.totalRow) sh.getRange(foot.totalRow, 1).setValue('Tổng cộng: ' + (d.total || want) + ' tiết');

  SpreadsheetApp.flush();
  return { ok: true, sheet: sh.getName(), gid: sh.getSheetId(), rows: want };
}

function sdbFindFoot_(sh) {
  var last = sh.getLastRow();
  var col = last >= SDB_FIRST_ROW ? sh.getRange(SDB_FIRST_ROW, 1, last - SDB_FIRST_ROW + 1, 1).getDisplayValues() : [];
  var r = { first: 0, teacherRows: [], totalRow: 0 };
  for (var i = 0; i < col.length; i++) {
    var t = String(col[i][0]).trim(), row = SDB_FIRST_ROW + i;
    if (/^Số tiết/i.test(t)) { if (!r.first) r.first = row; r.teacherRows.push({ row: row, text: t }); }
    else if (/^Tổng cộng/i.test(t)) { if (!r.first) r.first = row; r.totalRow = row; break; }
  }
  if (!r.first) throw new Error('Tab mẫu không có dòng "Số tiết …" / "Tổng cộng" bên dưới bảng tiết');
  return r;
}
