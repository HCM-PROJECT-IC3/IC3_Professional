/* Menu "Sắp xếp lại file" (apps/src/80-sheet-setup.gs) trên Sheet GIẢ: không đổi dữ liệu, không đổi tên tab của API,
   ẩn đúng tab, chạy lại không nhân đôi. Chạy: node apps/__tests__/sheet-setup.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let fails = 0;
const eq = (label, a, b) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) fails++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (ok ? '' : '  got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b)));
};

const colNo = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
function a1(s) {
  const m = s.match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/);
  const c = colNo(m[1]), r = +m[2];
  return [r, c, m[3] ? +m[4] - r + 1 : 1, m[3] ? colNo(m[3]) - c + 1 : 1];
}
/** Vật giả: phương thức nào chưa khai báo thì báo lỗi (gõ sai tên API là hỏng test). */
const strict = (o, name) => new Proxy(o, { get(t, k) { if (k in t || typeof k === 'symbol') return t[k]; throw new Error(name + '.' + String(k) + ' chưa có trong bản giả'); } });

function mkBook(init) {
  const book = { sheets: [], active: null };
  const mk = (name, rows) => {
    const st = { name, rows: rows.map((r) => r.slice()), hidden: false, widths: {}, hiddenCols: [], rules: [], prot: [], filter: null, formulas: {}, writes: 0 };
    const width = () => st.rows.reduce((n, r) => Math.max(n, r.length), 0);
    const range = (...p) => {
      const [r, c, nr = 1, nc = 1] = typeof p[0] === 'string' ? a1(p[0]) : p;
      if (r < 1 || c < 1 || nr < 1 || nc < 1) throw new Error('vùng sai ' + p);
      const put = (i, j, v) => { while (st.rows.length < r + i) st.rows.push([]); st.rows[r + i - 1][c + j - 1] = v; st.writes++; };
      const o = {};
      ['setBackground', 'setFontColor', 'setFontWeight', 'setFontSize', 'setHorizontalAlignment', 'setVerticalAlignment', 'setNumberFormat', 'setNumberFormats', 'setBorder', 'setWrapStrategy', 'setDataValidation']
        .forEach((k) => { o[k] = () => R; });
      o.setValue = (v) => { put(0, 0, v); return R; };
      o.setValues = (v) => { if (v.length !== nr || v.some((x) => x.length !== nc)) throw new Error('setValues sai cỡ'); v.forEach((x, i) => x.forEach((y, j) => put(i, j, y))); return R; };
      o.setFormula = (f) => { put(0, 0, f); st.formulas[r + ',' + c] = f; return R; };
      o.setFormulas = (v) => { if (v.length !== nr || v.some((x) => x.length !== nc)) throw new Error('setFormulas sai cỡ'); v.forEach((x, i) => x.forEach((y, j) => { put(i, j, y); st.formulas[(r + i) + ',' + (c + j)] = y; })); return R; };
      o.getValue = () => (st.rows[r - 1] || [])[c - 1] || '';
      o.createFilter = () => { if (st.filter) throw new Error('đã có bộ lọc'); st.filter = {}; return st.filter; };
      const R = strict(o, 'Range');
      return R;
    };
    const sh = {
      st, getRange: range, getName: () => st.name, setName: (n) => { st.name = n; return S; },
      getLastRow: () => st.rows.length, getLastColumn: width, getMaxRows: () => Math.max(1000, st.rows.length),
      clear: () => { st.rows = []; st.formulas = {}; return S; }, getBandings: () => [], setTabColor: () => S, setHiddenGridlines: () => S,
      setRowHeight: () => S, setRowHeights: () => S, setFrozenRows: () => S, setFrozenColumns: () => S, setColumnWidth: (c, w) => { st.widths[c] = w; return S; },
      autoResizeColumns: () => S, hideColumns: (c) => { if (!st.hiddenCols.includes(c)) st.hiddenCols.push(c); },
      setConditionalFormatRules: (r) => { st.rules = r; }, getFilter: () => st.filter,
      getProtections: () => st.prot, protect: () => { const p = { d: '', getDescription: () => p.d, setDescription: (d) => { p.d = d; return p; }, setWarningOnly: (w) => { p.w = w; return p; }, setUnprotectedRanges: (x) => { p.mo = x.length; return p; } }; st.prot.push(p); return p; },
      hideSheet: () => { st.hidden = true; }, showSheet: () => { st.hidden = false; }, isSheetHidden: () => st.hidden,
      getIndex: () => book.sheets.indexOf(S) + 1,
    };
    const S = strict(sh, 'Sheet');
    return S;
  };
  Object.entries(init).forEach(([n, rows]) => book.sheets.push(mk(n, rows)));
  book.ss = strict({
    getSheetByName: (n) => book.sheets.find((s) => s.getName() === n) || null,
    insertSheet: (n, i) => { const s = mk(n, []); book.sheets.splice(i, 0, s); return s; },
    setActiveSheet: (s) => { book.active = s; s.showSheet(); return s; },
    moveActiveSheet: (i) => { book.sheets.splice(book.sheets.indexOf(book.active), 1); book.sheets.splice(i - 1, 0, book.active); },
  }, 'Spreadsheet');
  return book;
}
const builder = () => { const b = {}; ['whenFormulaSatisfied', 'whenNumberGreaterThan', 'whenNumberGreaterThanOrEqualTo', 'whenTextContains', 'setBackground', 'setFontColor', 'setRanges'].forEach((k) => { b[k] = () => B; }); b.build = () => ({}); const B = strict(b, 'Rule'); return B; };

const book = mkBook({
  NhatKyNopBai: [Array.from({ length: 16 }, (_, i) => 'cot' + (i + 1)), ['s1', 'Nguyễn Văn Mẫu', '3A1', 'TH Thử', 'Bài 1', 80, '8/10', '1:00', 0, 3, 'OK', new Date(0), '', '', '', '']],
  GhiChuRieng: [['của thầy cô']],
  ThongKe: [['cũ']],
  DeGiaoVien: [['Id', 'PhamVi']],
  NhatKyHoatDong: [['ThoiGian', 'Uid'], [new Date(0), 'u1']],
  MaTruong: [['MaTruong', 'SchoolId', 'Truong', 'SoLop', 'SoHocSinh', 'CapNhat'], ['ABC234', 'th-thu', 'TH Thử', 1, 30, new Date(0)]],
  MaLop: [['MaLop', 'Truong', 'Lop', 'SoHocSinh', 'DanhSach', 'CapNhat'], ['XYZ234', 'TH Thử', '3A1', 30, '[]', new Date(0)]],
  TongQuan: [['bảng riêng của thầy cô']],
  LichGiangDay: [['Khoa', 'Nhom', 'MaNV', 'HoTen', 'Tuan', 'CapNhat', 'NguoiSua', 'DuLieu'], ['tuan/2026-12-28', '-', '', '', '28.12 - 2.1.2027', '', 'chep', '{}']],
});
const alerts = [];
let menu = [];
const ctx = {
  console: { log() {} }, Date, JSON, Math, Object, String, Number, Array, Set, Error,
  Utilities: { formatDate: () => '20261229-000000' },
  SpreadsheetApp: {
    openById: () => book.ss, newConditionalFormatRule: builder, WrapStrategy: { CLIP: 'clip', WRAP: 'wrap' }, newDataValidation: () => { const v = strict({ requireValueInRange: () => v, setAllowInvalid: () => v, build: () => ({}) }, 'DataValidation'); return v; }, ProtectionType: { SHEET: 'sheet' },
    getUi: () => ({ alert: (t) => alerts.push(t), createMenu: () => { const m = { addItem: (a, f) => { menu.push(f); return m; }, addSeparator: () => m, addToUi() {} }; return m; } }),
  },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8'), ctx);

const S = (n) => book.ss.getSheetByName(n);
const API = ['NhatKyNopBai', 'DeGiaoVien', 'NhatKyHoatDong', 'MaTruong', 'MaLop', 'ThongKe', 'GhiChuRieng', 'LichGiangDay'];
const snap = () => JSON.stringify(API.map((n) => S(n).st.rows));
const before = snap();

eq('không tab nào lỗi', Array.from(ctx.sapXepSheet()), []);
eq('báo xong', alerts, ['Đã sắp xếp xong. Xem tab TongQuan.']);
eq('dữ liệu, tiêu đề các tab không đổi', snap() === before, true);
const order = () => book.sheets.map((s) => s.getName());
eq('TongQuan, LichTuan, HuongDan đứng đầu, tab riêng đứng sau', [order().slice(0, 6), order().includes('GhiChuRieng')], [['TongQuan', 'LichTuan', 'HuongDan', 'MaTruong', 'MaLop', 'NhatKyNopBai'], true]);
eq('tab TongQuan của thầy cô được đổi tên, không mất', S('TongQuan (cũ 20261229-000000)').st.rows, [['bảng riêng của thầy cô']]);
const hidden = () => book.sheets.filter((s) => s.isSheetHidden()).map((s) => s.getName()).sort();
eq('ẩn tab kỹ thuật và tab trống', hidden(), ['DeGiaoVien', 'LichGiangDay', 'NhatKyHoatDong', 'ThongKe']);
eq('ẩn cột mã, giữ cột tên', S('NhatKyNopBai').st.hiddenCols, [1, 10, 15, 16]);
eq('ẩn cột danh sách tên trong MaLop', S('MaLop').st.hiddenCols, [5]);
eq('đang mở TongQuan', book.active.getName(), 'TongQuan');

const f = S('TongQuan').st.formulas;
eq('không có gì dưới 2 bảng tự dài ra (tránh #REF!)', Object.keys(f).filter((k) => +k.split(',')[0] > 9).length + S('TongQuan').st.rows.slice(9).length, 0);
const lt = S('LichTuan').st;
eq('LichTuan: bảng là 1 công thức, dưới nó trống, ẩn ô phụ, chỉ mở khoá ô chọn tuần', [lt.formulas['5,1'], Object.keys(lt.formulas).filter((k) => +k.split(',')[0] > 5).length, lt.hiddenCols, lt.prot.map((p) => [p.w, p.mo])], ['=LICHTUAN(IFERROR(FILTER(LichGiangDay!A2:H,LichGiangDay!B2:B=K1),""))', 0, [10, 11], [[true, 1]]]);
eq('hàm công thức gọi được', typeof ctx.LICHTUAN, 'function');
eq('ngoặc và nháy trong công thức cân', Object.values(f).concat(Object.values(lt.formulas)).filter((x) => (x.split('(').length !== x.split(')').length) || x.split('"').length % 2 === 0), []);
eq('HuongDan: ghi tab đang ẩn', S('HuongDan').st.rows.filter((r) => r[4] === 'Đang ẩn').map((r) => r[1]), ['DeGiaoVien', 'NhatKyHoatDong', 'LichGiangDay', 'ThongKe']);

const n = book.sheets.length;
eq('chạy lần 2 không lỗi', Array.from(ctx.sapXepSheet()), []);
eq('chạy lại không nhân đôi tab, bảo vệ, bộ lọc', [book.sheets.length, S('MaTruong').st.prot.length, S('MaTruong').st.prot[0].w, snap() === before], [n, 1, true, true]);
ctx.hienTabKyThuat();
eq('hiện tab kỹ thuật', hidden(), []);
ctx.anTabKyThuat();
eq('ẩn lại', hidden(), ['DeGiaoVien', 'LichGiangDay', 'NhatKyHoatDong', 'ThongKe']);

// Báo cáo tuần (56-weekly-report.gs)
const DAY = 864e5, NOW = Date.now();
const nop = (ten, lop, diem, ngay, bai = 'Bài 1', ok = true) => ({ studentName: ten, studentClass: lop, studentSchool: 'TH Thử', testName: bai, score: diem, submittedAtMs: NOW - ngay * DAY, integrityOk: ok });
const bc = ctx.weeklyStats_([
  nop('An', '3/11', 40, 1), nop('an ', '3/11', 30, 2, 'Bài 2'), nop('Bình', '3/11', 90, 3, 'Bài 1', false), nop('Chi', '3/2', 20, 1),
  nop('An', '3/11', 60, 9), nop('An', '3/11', 99, 20), { ...nop('Lỗi', '3/11', 0, 1), submittedAtMs: null },
], NOW);
eq('tổng: 7 ngày, 7 ngày trước, số em (tên khác hoa/thường là một)', bc.tong, { bai: 4, truoc: 1, hs: 3, tb: 45, tbTruoc: 60, xem: 1 });
eq('theo lớp: lớp 3/2 trước 3/11, chênh lệch, bài cần xem lại', bc.lop, [['TH Thử', '3/2', 1, 0, 1, 20, '', 0], ['TH Thử', '3/11', 3, 1, 2, 53.3, -6.7, 1]]);
eq('cần giúp: từ 2 bài, TB dưới 50, kèm bài thấp nhất', bc.canGiup, [['TH Thử', '3/11', 'An', 2, 35, 'Bài 2']]);
eq('bài ít lượt làm thì không xếp hạng', bc.baiKho, []);
eq('bài khó: từ 5 lượt', ctx.weeklyStats_([10, 20, 60, 70, 40].map((d, i) => nop('Em ' + i, '4A', d, 1)), NOW).baiKho, [['Bài 1', 5, 40, '60%']]);
eq('chưa có bài nào', ctx.weeklyStats_([], NOW).tong, { bai: 0, truoc: 0, hs: 0, tb: '', tbTruoc: '', xem: 0 });

const docNhatKy = ctx.listResults_;
let hoi;
ctx.listResults_ = (p) => { hoi = p; return { truncated: false, rows: [nop('=An', '3/11', 40, 1), nop('=An', '3/11', 30, 2)] }; };
ctx.baoCaoTuan();
ctx.baoCaoTuan();
ctx.listResults_ = docNhatKy;
const bt = S('BaoCaoTuan').st.rows;
eq('chỉ hỏi nhật ký 14 ngày', Math.round((Date.now() - hoi.sinceMs) / DAY), 14);
eq('chạy 2 lần vẫn một tab, dữ liệu gốc không đổi', [order().filter((x) => x.startsWith('BaoCaoTuan')).length, snap() === before], [1, true]);
eq('ghi đủ 3 bảng', bt.map((r) => r && r[0]).filter((x) => /^(Theo lớp|Học sinh cần giúp|Bài điểm thấp)/.test(x)).length, 3);
eq('tên bắt đầu bằng "=" không thành công thức', bt.some((r) => r && r[2] === "'=An"), true);
eq('sắp xếp lại: báo cáo nằm sau TongQuan, có trong HuongDan', [Array.from(ctx.sapXepSheet()), order().slice(0, 2), S('HuongDan').st.rows.some((r) => r[1] === 'BaoCaoTuan')], [[], ['TongQuan', 'BaoCaoTuan'], true]);

ctx.onOpen();
eq('mục menu nào cũng có hàm, tên không kết thúc bằng "_"', menu.filter((m) => typeof ctx[m] !== 'function' || /_$/.test(m)), []);

console.log(fails ? `\n${fails} FAIL` : '\nTất cả PASS');
process.exit(fails ? 1 : 0);
