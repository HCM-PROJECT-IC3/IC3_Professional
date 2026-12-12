/* Test KPI Hub: kpi-core · score-core · kpi-xlsx · forms-core · project-core · nhận xét học sinh.
   Chạy: node js/kpi-hub/__tests__/kpi-hub.test.js — tên người và số liệu đều là giả, không gọi mạng. */
'use strict';
const path = require('path');
const root = path.join(__dirname, '..', '..');
const C = require(path.join(root, 'kpi-hub/kpi-core.js'));
const X = require(path.join(root, 'kpi-hub/kpi-xlsx.js'));
const S = require(path.join(root, 'kpi-hub/score-core.js'));
const U = require(path.join(root, 'kpi-hub/guide-core.js'));
const F = require(path.join(root, 'kpi-hub/forms-core.js'));
const P = require(path.join(root, 'kpi-hub/project-core.js'));
const N = require(path.join(root, 'teacher/student-comment-core.js'));
const ExcelJS = require(path.join(root, 'vendor/exceljs.min.js'));
const JSZip = require(path.join(root, 'vendor/jszip.min.js'));

let failures = 0;
function eq(label, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + (pass ? '' : '  => ' + JSON.stringify(actual) + '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}

// ── Dữ liệu giả cùng cấu trúc file thật ──
const me = 'Trần Văn Đạt';
const H = ['STT', 'Team', 'Họ và tên', 'Số lỗi vi phạm tuân thủ từ mức 3 trở lên', '% lỗi được khắc phục sau khi phát hiện', 'Số lần bị khách hàng phàn nàn, khiếu nại', 'PP DA HCM xác nhận'];
const all = [
  { name: 'Thang 9', rows: [[], H, [1, 'GVTH', 'Lê Thị Hoa', 1, 0.5, 0, 'Xác nhận'], [2, 'GVTH', me, 0, 1, 0, 'Xác nhận'], [3, 'CSO', 'Võ Minh', 0, 1, 2, null]] },
  // Tháng 11: tiêu đề ở dòng 1 và bỏ cột KPI 2
  { name: 'Thang 11', rows: [[H[0], H[1], H[2], H[3], H[5], H[6]], [1, 'GVTH', 'Lê Thị Hoa', null, 0, 'Xác nhận'], [2, 'GVTH', me, 0, 0, 'Xác nhận']] },
];
const k6 = [{ name: 'Thang 9', rows: [['STT', 'Họ và tên', 'BM03', 'Báo cáo KPI', 'Teamlead xác nhận'], [1, me, 1, 0.5, 'Xác nhận'], [2, 'Người Mới', 1, null, null]] }];
const k3 = [{ name: 'Quy 3', rows: [['STT', 'HỌ & TÊN', 'Khoá A', 'Khoá B', 'TB'], [1, me, null, 0.8, 0.8], [2, 'Lê Thị Hoa', null, null, null]] }, { name: 'Quy 4', rows: [[]] }];
const k8 = [{ name: 'HCM0001_TranVanDat', rows: [['KPI 9 - TỶ LỆ HOÀN THÀNH BÀI GIẢNG'], [null, 'Tháng 09', 'Tháng 11', 'Tháng 12'], ['Nội dung phụ trách', 'Bài 1', 'Bài 2', null], ['I. TIẾN ĐỘ (30%)', 20, 30, null], ['II. CHẤT LƯỢNG (70%)', 70, null, null], ['Điểm KPI', 100, 30, 0]] }];
const k9 = [{ name: 'HCM0001_TranVanDat', rows: [['KPI - TỶ LỆ NHÂN SỰ SAI SÓT'], ['Nội dung', 'Tháng 09', 'Tháng 12'], ['I. Số lần sai sót trong công tác QL lớp học', 1, null], ['Chi tiết'], ['II. Số lần vi phạm (lỗi) về tác phong', 2, null], ['Tổng số lỗi', 3, 0], ['PP DA HCM xác nhận', 'Đã xem', null]] }];

(async () => {
  eq('nhận dạng 5 loại file', [all, k6, k3, k8, k9].map(C.detect), ['all', 'k6', 'k3', 'k8', 'k9']);
  eq('file lạ → null', C.detect([{ name: 'Sheet1', rows: [['a', 'b']] }]), null);
  let data = {};
  [all, k6, k3, k8, k9].forEach((s) => { const r = C.parse(s); data = C.merge(data, r.type, r.data, false); });
  const ctx = { data, manual: {}, initiatives: [], year: 2026 };
  const val = (m, c) => C.monthRows(m, me, c || ctx).map((r) => r.value);

  eq('lịch điền: số KPI đến hạn từng tháng (khớp hướng dẫn: T9=7, T10=5, T11=5, T12=10)', [9, 10, 11, 12].map((m) => C.summary(C.monthRows(m, me, ctx)).due), [7, 5, 5, 10]);
  eq('tháng 9: đủ 7 KPI', val(9), [0, 100, 80, null, 0, 75, null, 90, 3, null]);
  eq('tên không phân biệt dấu cách, chữ hoa', C.cell(1, 9, '  TRẦN  văn đạt ', ctx).value, 0);
  eq('KPI 8 cộng lại khác file thì nhắc', /100.*90/.test(C.cell(8, 9, me, ctx).note), true);
  eq('ô nguồn trống là thiếu, không thành 0', [C.cell(8, 11, me, ctx).state, C.cell(8, 12, me, ctx).value, C.cell(9, 12, me, ctx).value], ['missing', null, null]);
  eq('KPI 2 tháng 11 không cần điền', C.cell(2, 11, me, ctx).state, 'off');
  eq('thiếu xác nhận', C.cell(5, 9, 'Võ Minh', ctx).state, 'unconfirmed');
  eq('người thiếu 1 cột KPI 6: chưa kết luận', C.cell(6, 9, 'Người Mới', ctx).value, null);
  eq('nhập tay thắng số từ file', C.cell(1, 9, me, Object.assign({}, ctx, { manual: { '1-9': { value: 'KPS' } } })).value, 'KPS');
  eq('cột để dán: 10 dòng, ô không đến hạn để trống', C.columnText(C.monthRows(11, me, ctx)), '0\n\n\n\n0\n\n\n\n\n');
  eq('KPI 7 chỉ đếm giải pháp đã triển khai và được duyệt đúng năm', C.initiativeCount([{ status: 'done', approved: true, year: 2026 }, { status: 'done', approved: false, year: 2026 }, { status: 'doing', approved: true, year: 2026 }, { status: 'done', approved: true, year: 2027 }], 2026), 1);

  const ids = (m) => C.evidenceFor(m, data).map((e) => e.file);
  eq('minh chứng cuối quý có KPI_3', ids(9), ['KPI_1.xlsx', 'KPI_2.xlsx', 'KPI_3.xlsx', 'KPI_5.xlsx', 'KPI_6.xlsx', 'KPI_6.pdf', 'KPI_8.xlsx', 'KPI_9.xlsx']);
  eq('minh chứng tháng 11: không KPI_3, không KPI_2 vì file bỏ cột', ids(11), ['KPI_1.xlsx', 'KPI_5.xlsx', 'KPI_6.xlsx', 'KPI_6.pdf', 'KPI_8.xlsx', 'KPI_9.xlsx']);
  const old = C.parse([{ name: 'Thang 9', rows: [H, [1, 'GVTH', me, 9, 1, 9, 'x']] }, { name: 'Thang 8', rows: [H, [1, 'GVTH', me, 0, 1, 0, 'x']] }]);
  const merged = C.merge(data, 'all', old.data, true);
  eq('file KPI_n đã tách chỉ bù tháng thiếu', [merged.all[9].length, merged.all[8].length], [3, 1]);
  eq('nhận ra bản đã tách', ['KPI_1.xlsx', 'KPI_All_DA HCM.xlsx', 'KPI6_Phan tram.xlsx'].map(C.isCopy), [true, false, false]);
  eq('tháng trong tên ảnh BM03', ['BM03_T11.2026.png', 'BM03-T8.2026.pdf', 'KPI_6.pdf'].map((f) => C.periodOfName(f)), [{ month: 11, year: 2026 }, { month: 8, year: 2026 }, { month: null, year: null }]);

  const d = C.department(data, 9, '');
  eq('cả phòng: người, lỗi, phàn nàn', [d.total, d.errors, d.complaints], [4, 1, 2]);
  eq('nhắc thiếu tên trong KPI 6 chỉ với team có trong file đó', d.rows.map((r) => r.issues.some((i) => i.t === 'Thiếu tên trong file KPI 6')), [true, false, false, false]);
  eq('người chỉ có ở file KPI 6 vẫn hiện', d.rows[3].issues.map((i) => i.t).includes('Thiếu tên trong file tổng hợp'), true);
  eq('tháng thiếu file KPI 6: chưa tính tỉ lệ', C.department(data, 11, '').cleanPct, null);

  // ── Minh chứng Excel: tạo file giả rồi đọc lại ──
  const toBuffer = async (sheets) => { const wb = new ExcelJS.Workbook(); sheets.forEach((s) => wb.addWorksheet(s.name).addRows(s.rows)); return wb.xlsx.writeBuffer(); };
  const reopen = async (b) => { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(b); return wb; };
  const hiddenCols = (ws, n) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => ws.getColumn(i).hidden);
  const src = await toBuffer(all);
  eq('đọc Excel ra đúng loại', C.parse(await X.read(ExcelJS, src)).type, 'all');
  let wb = await reopen(await X.evidence(ExcelJS, src, 1, 9, me)), ws = wb.getWorksheet('Thang 9');
  eq('KPI_1: ẩn tháng khác, ẩn 2 cột kia, chỉ còn dòng của mình', [wb.worksheets.map((s) => s.state), hiddenCols(ws, 7), [3, 4, 5].filter((r) => !ws.getRow(r).hidden)], [['visible', 'hidden'], [5, 6], [4]]);
  wb = await reopen(await X.evidence(ExcelJS, await toBuffer(k8), 8, 9, me));
  eq('KPI_8: chỉ hiện cột tháng 9', hiddenCols(wb.worksheets[0], 4), [3, 4]);
  const err = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };
  eq('KPI_2 tháng 11: báo không có cột', await err(X.evidence(ExcelJS, src, 2, 11, me)), 'Trang Tháng 11 không có cột KPI 2');
  eq('không có tên: báo, không xuất file trống', /Không thấy/.test(await err(X.evidence(ExcelJS, src, 1, 9, 'Ai Đó'))), true);
  const only8 = await toBuffer([{ name: 'Thang 8', rows: all[0].rows }]);
  eq('nhiều file nguồn: lấy file có đúng tháng', (await reopen(await X.evidenceFrom(ExcelJS, [only8, src], 1, 11, me))).worksheets.length, 2);

  // ── File KPI cá nhân (.xlsm): đọc, tính điểm, soát lỗi, điền ──
  const G = (g) => Array.from({ length: 12 }, (_, i) => `T${String(i + 1).padStart(2, '0')}-${g}`).concat('Năm-' + g);
  const HEAD = ['STT', 'Tên KPI', 'Đơn vị', 'Loại KPI', 'Min', 'Ngưỡng chấp nhận', 'Chỉ tiêu', 'Max', 'Tần suất báo cáo', 'Hình thức tính', 'Tỷ trọng', ...G('CT'), ...G('TH'), ...G('MC'), ...G('DG')];
  const at = (m, v) => Array.from({ length: 12 }, (_, i) => (m.includes(i + 1) ? v : null));
  const ALLM = S.MONTHS, Q = [3, 6, 9, 12], upTo = (n) => ALLM.filter((m) => m <= n);
  const link = (f, n) => ({ text: 'Link minh chứng', hyperlink: `https://x.sharepoint.com/:x:/r/sites/A/_layouts/15/Doc.aspx?sourcedoc=%7B${n}%7D&file=${f}&action=default` });
  const line = (id, unit, dir, n, freq, calc, w, ct, th, mc) => [id, C.KPIS[id - 1].name, unit, dir, ...n, freq, calc, w, ...at(ct, n[2]), n[2], ...th, null, ...(mc || at([], 0)), null, ...at([], 0), null];
  const th = (months, v, fix) => at(months, v).map((x, i) => (fix && fix[i + 1] !== undefined ? fix[i + 1] : x));
  const bookRows = [['BẢNG KPI'], HEAD,
    line(1, '#', 'Ngược', [1, 0, 0, 0], 'Tháng', 'Tổng', 20, ALLM, th(upTo(11), 0), ALLM.map((m) => (m <= 11 ? link('KPI_1.xlsx', 'a' + m) : null))),
    line(3, '%', 'Xuôi', [0, 50, 90, 100], 'Quý', 'Trung bình', 20, Q, th([3, 6, 9], 100, { 3: 0 }), ALLM.map((m) => ([3, 6].includes(m) ? link('KPI_3.xlsx', 'c' + m) : null))),
    line(5, '#', 'Ngược', [2, 1, 0, 0], 'Tháng', 'Trung bình', 20, ALLM, th(upTo(11), 0, { 9: 1 }), ALLM.map((m) => (m <= 11 ? link(m === 11 ? 'KPI_2.xlsx' : 'KPI_5.xlsx', 'b' + m) : null))),
    line(7, '#', 'Xuôi', [0, 1, 1, 2], 'Năm', 'Trung bình', 20, [12], th([], 0)),
    line(10, '%', 'Xuôi', [0, 80, 85, 100], 'Năm', 'Trung bình', 20, [12], th([], 0))];
  const bookBuf = await toBuffer([{ name: '1. MNV_Họ & tên ', rows: bookRows }, { name: 'Hướng dẫn', rows: [['x']] }]);
  const sheets = await X.read(ExcelJS, bookBuf, JSZip), B = S.parse(sheets), r2 = (x) => Math.round(x * 100) / 100;
  eq('nhận ra file KPI cá nhân, không nhầm file nguồn', [S.detect(sheets), S.detect(all), S.detect(k8), C.detect(sheets)], [true, false, false, null]);
  eq('đọc đủ dòng KPI, link và chỗ trống', [B.rows.map((r) => r.core), /KPI_1\.xlsx/.test(B.rows[0].mc[0]), B.rows[0].th[11], B.rows[0].ct[11]], [[1, 3, 5, 7, 10], true, null, 0]);
  const row = (id) => B.rows.find((r) => r.id === id);
  eq('mức hoàn thành, KPI ngược: 0 lỗi, đúng ngưỡng, quá ngưỡng', [S.completion(row(5), 0, 0), S.completion(row(5), 1, 0), S.completion(row(5), 2, 0), S.completion(row(1), 1, 0)], [100, 50, 0, 0]);
  eq('mức hoàn thành, KPI xuôi: dưới ngưỡng là 0, vượt thì chặn trần', [S.completion(row(10), 79, 85), r2(S.completion(row(10), 80, 85)), r2(S.completion(row(10), 100, 85)), S.completion(row(7), 2, 1)], [0, 94.12, 117.65, 133]);
  eq('KPS, CTK, ô trống không có mức hoàn thành', ['KPS', 'CTK', null].map((v) => S.completion(row(5), v, 0)), [null, null, null]);
  eq('điểm tháng: tháng 11 và tháng 9 có 1 phàn nàn, tháng 12 chưa điền', [11, 9, 12].map((m) => r2(S.month(B, m).score)), [100, 87.04, 0]);
  eq('điểm năm: hiện có, đạt chỉ tiêu, cao nhất', [S.year(B), S.year(B, (r) => r.target), S.year(B, S.best)].map((x) => r2(x.score)), [53.91, 95.28, 105.96]);
  const kps = JSON.parse(JSON.stringify(B)); kps.rows[3].th[11] = 'KPS';
  eq('KPS cả năm: bỏ khỏi mẫu số', S.year(kps).weight, 80);
  eq('số CBQL ghi nhận thắng số tự báo cáo', (() => { const k = JSON.parse(JSON.stringify(B)); k.rows[2].dg[8] = 0; return r2(S.month(k, 9).score); })(), 103.7);
  const au = S.audit(B, 11, (id, m) => (id === 1 && m === 2 ? 1 : null)).map((x) => `${x.id}-${x.m}`);
  eq('soát lỗi: link sai file, thiếu minh chứng, lệch nguồn', au, ['5-11', '3-9', '1-2']);
  eq('tên chủ file từ tên file', ['3.8.DA_GVTH_HCM0001_Tran Van Dat.xlsm', '3.8.DA_GVTH_HCM0001_Tran Van Dat (2).xlsm', 'bang kpi.xlsm'].map(S.personOfFile), ['Tran Van Dat', 'Tran Van Dat', '']);
  const nav = 'https://x.sharepoint.com/sites/A/Shared%20Documents/Forms/AllItems.aspx?id=%2Fsites%2FA%2FKPI%20%26%20BC%2FTHANG%2011&viewid=1';
  eq('link file suy từ địa chỉ thư mục', [S.folderFile(nav, 12, 'KPI_1.xlsx'), S.folderFile('https://x.sharepoint.com/:f:/s/A/abc?e=1', 12, 'KPI_1.xlsx'), S.folderFile('javascript:1', 12, 'a'), S.folderFile('', 12, 'a')], ['https://x.sharepoint.com/sites/A/KPI%20%26%20BC/THANG%2012/KPI_1.xlsx?web=1', '', '', '']);
  const todo = S.plan(B, 12, (id) => ({ 1: 0, 3: 80, 7: 'KPS' }[id] ?? null), (id) => ({ url: `https://x.vn/a?f=1&n=${id}`, typed: id === 1 }));
  eq('chỉ điền ô đến hạn còn trống và có số', todo.cells.map((c) => c.value), [0, 80, 'KPS']);
  eq('ô đã có số không bị ghi đè; link tự suy không đè link cũ', [S.plan(B, 11, () => 9, () => ({ url: 'https://x.vn/b', typed: false })).cells.length, S.plan(B, 11, () => 9, () => ({ url: 'https://x.vn/b', typed: false })).links.length, S.plan(B, 11, () => 9, () => ({ url: 'https://x.vn/b', typed: true })).links.length], [0, 0, 2]);
  const filled = await S.fill(JSZip, bookBuf, B, todo), B2 = S.parse(await X.read(ExcelJS, filled, JSZip));
  eq('điền rồi đọc lại: số, chữ, link đúng chỗ', [B2.rows.map((r) => r.th[11]), B2.rows[0].mc[11], B2.rows[0].mc[10] === B.rows[0].mc[10]], [[0, 80, null, 'KPS', null], 'https://x.vn/a?f=1&n=1', true]);
  eq('các tháng khác giữ nguyên', JSON.stringify(B2.rows.map((r) => r.th.slice(0, 11))) === JSON.stringify(B.rows.map((r) => r.th.slice(0, 11))), true);
  const z0 = await JSZip.loadAsync(bookBuf), z1 = await JSZip.loadAsync(filled);
  eq('không thêm, bớt phần nào trong gói; Excel tính lại khi mở', [Object.keys(z1.files).filter((f) => !z0.files[f] && !/rels/.test(f)), Object.keys(z0.files).filter((f) => !z1.files[f]), /fullCalcOnLoad="1"/.test(await z1.file('xl/workbook.xml').async('string'))], [[], [], true]);
  const cellXml = '<worksheet><sheetData><row r="5"><c r="A5" s="1"><f>B5</f><v>0</v></c><c r="C5" s="2"><v>3</v></c><c r="D5"><f t="shared" si="1"/><v>0</v></c><c r="E5" t="str"><f>X</f><v></v></c></row></sheetData><pageMargins/></worksheet>';
  eq('bù số 0 của ô công thức, không nhầm ô trống', S.zeroCells(cellXml), [[4, 0], [4, 3]]);
  eq('chèn ô chưa có đúng thứ tự cột', /A5.*r="B5"><v>7<\/v><\/c><c r="C5"/.test(S.patch(cellXml, '', [{ ref: 'B5', value: 7 }], []).xml), true);
  eq('không đè lên công thức', (() => { try { S.patch(cellXml, '', [{ ref: 'A5', value: 7 }], []); return ''; } catch (e) { return e.message; } })(), 'Ô A5 đang có công thức, không ghi đè');

  // ── Làm KPI tháng: các bước, hạn nộp, soát minh chứng ──
  const stp = (o) => U.steps(Object.assign({ month: 9, person: me, data, have: { own: true, bm03: true }, rows: C.monthRows(9, me, ctx), book: null, source: () => null, log: null, sent: false }, o)).map((s) => s.state);
  eq('đủ nguồn và số: bước tiếp theo là tạo minh chứng', stp(), ['done', 'done', 'now', 'todo', 'todo', 'todo']);
  eq('chưa chọn tên: không bước nào tự xong', stp({ person: '' }), ['now', 'todo', 'todo', 'todo', 'todo', 'todo']);
  eq('có file KPI đã điền đủ: bước điền và gắn link tự xong', stp({ month: 8, rows: [], book: B, log: { files: [], miss: [] } }).slice(1, 5), ['done', 'done', 'done', 'done']);
  eq('link sai file thì bước gắn link chưa xong', stp({ month: 11, rows: [], book: B })[4], 'todo');
  eq('thiếu nguồn nào nói đúng nguồn đó', U.sources(11, me, data, {}).filter((s) => !s.ok).map((s) => s.key), ['k6', 'k9', 'bm03', 'own']);
  eq('chuẩn có đủ 10 KPI, đủ mục', C.KPIS.every((k) => ['from', 'how', 'proof', 'avoid'].every((f) => U.RULES[k.id][f])), true);
  const dl = U.deadline(2026, 12, 5, new Date(2026, 11, 31, 23));
  eq('hạn KPI tháng 12 rơi vào tháng 1 năm sau', [dl.date.getFullYear(), dl.date.getMonth() + 1, dl.left], [2027, 1, 5]);
  eq('chưa đặt ngày thì không có hạn', U.deadline(2026, 12, 0, new Date()), null);
  eq('sang tháng mới: mở tháng vừa kết thúc; cùng tháng thì giữ nguyên', [U.autoMonth('2026-12', new Date(2027, 0, 2)), U.autoMonth('2027-01', new Date(2027, 0, 9))], [{ seen: '2027-01', year: 2026, month: 12 }, null]);
  const cal = U.ics(5, 'https://x.vn/kpi-hub.html', new Date(2026, 11, 10));
  eq('lịch nhắc: lặp hàng tháng, dòng không quá 75 byte', [/DTSTART:20270105T080000/.test(cal), /BYMONTHDAY=5/.test(cal), cal.split('\r\n').every((l) => Buffer.byteLength(l) <= 75)], [true, true, true]);
  const look = async (name, kind, buffer, month) => X.inspect(ExcelJS, { name, kind, buffer }, month || 9, me);
  eq('file do trang tạo ra đều đạt', [await look('KPI_1.xlsx', 'xlsx', await X.evidence(ExcelJS, src, 1, 9, me)), await look('KPI_3.xlsx', 'xlsx', await X.evidence(ExcelJS, await toBuffer(k3), 3, 9, me)), await look('KPI_8.xlsx', 'xlsx', await X.evidence(ExcelJS, await toBuffer(k8), 8, 9, me)), await look('KPI_9.xlsx', 'xlsx', await X.evidence(ExcelJS, await toBuffer(k9), 9, 9, me))].map((x) => x.lv), ['', '', '', '']);
  eq('ảnh đổi đuôi thành pdf', /ảnh bị đổi đuôi/.test((await look('KPI_6.pdf', 'png')).notes[0]), true);
  const raw = await look('KPI_5.xlsx', 'xlsx', src);
  eq('nộp nguyên file tổng hợp: nêu trang, người, cột thừa', [raw.lv, raw.notes.length], ['warn', 3]);
  eq('minh chứng của tháng khác', (await look('KPI_1.xlsx', 'xlsx', await X.evidence(ExcelJS, src, 1, 9, me), 11)).lv, 'bad');
  eq('sai tên file', (await look('KPI 1.xlsx', 'xlsx', src)).lv, 'bad');

  // ── Thư mục KPI: THANG 01…12 ──
  eq('tên thư mục tháng', ['THANG 09', 'Tháng 9', 'THANG 13', 'THANG', 'DA DIEN'].map(U.monthOfFolder), [9, 9, 0, 0, 0]);
  eq('tên chủ thư mục cá nhân', ['DA_GVTH_HCM0001_Tran Van Dat', 'GIAO VIEN TIN HOC', 'THANG 01'].map(U.personOfFolder), ['Tran Van Dat', '', '']);
  eq('bỏ file năm khác, giữ file không ghi năm', [U.otherYear('KPI 2025.xlsx', 2026), U.otherYear('KPI 2026.xlsx', 2026), U.otherYear('KPI_All.xlsx', 2026)], [true, false, false]);
  eq('minh chứng tháng 9 chỉ cho số tới tháng 9', [Object.keys(U.upToMonth('all', C.parse(all).data, 9)), Object.keys(U.upToMonth('k8', C.parse(k8).data, 9).tranvandat), Object.keys(U.upToMonth('k3', { 2: [], 3: [], 4: [] }, 9))], [['9'], ['9'], ['2', '3']]);
  const tree = { 'THANG 11/KPI_1.xlsx': { v: 0 }, 'THANG 11/KPI_2.xlsx': { lv: 'bad', notes: ['File đang hiện KPI 5, có thể đặt nhầm tên'] }, 'THANG 11/KPI_6.png': {}, 'THANG 11/KPI_8.xlsx': { v: 80 }, 'THANG 10/KPI_5.xlsx': {} };
  const es = U.evidenceStatus(11, data, tree, (id) => ({ 1: 0, 8: 100 }[id] ?? null));
  eq('kho minh chứng: đạt, thiếu, ảnh BM03 thay PDF', es.filter((s) => s.need).map((s) => [s.file, !!s.path, s.lv]), [['KPI_1.xlsx', true, ''], ['KPI_5.xlsx', false, 'bad'], ['KPI_6.xlsx', false, 'bad'], ['KPI_6.pdf', true, ''], ['KPI_8.xlsx', true, 'bad'], ['KPI_9.xlsx', false, 'bad']]);
  eq('số trong minh chứng khác số mới nhất thì nhắc', es.find((s) => s.id === 8).notes, ['Trong file là 80, số mới nhất là 100']);
  eq('file thừa, đặt nhầm tên', es.filter((s) => !s.need).map((s) => s.notes.join('|')), ['Tháng 11 không cần file này|File đang hiện KPI 5, có thể đặt nhầm tên']);
  const only1 = await X.evidence(ExcelJS, src, 1, 9, me); // nguồn là minh chứng KPI 1 cũ, cột KPI 5 đang ẩn
  eq('tạo KPI_5 từ minh chứng KPI_1: hiện lại đúng cột', (await look('KPI_5.xlsx', 'xlsx', await X.evidenceFrom(ExcelJS, [async () => only1], 5, 9, me))).lv, '');
  eq('file KPI 5 đặt tên KPI_2', /đang hiện KPI 5/.test((await look('KPI_2.xlsx', 'xlsx', await X.evidence(ExcelJS, src, 5, 9, me))).notes[0]), true);
  eq('ảnh BM03 để nguyên .png là đạt', (await look('KPI_6.png', 'png')).lv, '');

  // ── Biểu mẫu ──
  eq('ô trong mẫu: không trùng, đúng kiểu', F.fields('{{ho_ten}} {{ngay_nghi}} {{ly_do*}} {{ho_ten}}').map((f) => [f.key, f.type]), [['ho_ten', 'text'], ['ngay_nghi', 'date'], ['ly_do', 'long']]);
  eq('điền: ngày kiểu Việt, ô trống thành chấm', F.fill('{{ngay_nghi}} {{x}}', { ngay_nghi: '2026-12-10' }), '10/12/2026 ....................');
  eq('mẫu có sẵn: mọi ô đều có nhãn tiếng Việt', F.TEMPLATES.flatMap((t) => F.fields(t.body)).filter((f) => !F.LABELS[f.key]), []);
  const xml = '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Tên: {{ho</w:t></w:r><w:r><w:t>_ten}} &amp; lớp </w:t></w:r><w:r><w:t>{{lop}}.</w:t></w:r></w:p><w:p><w:r><w:t>Giữ nguyên</w:t></w:r></w:p>';
  eq('đọc ô bị Word cắt đôi', F.fields(F.xmlText(xml)).map((f) => f.key), ['ho_ten', 'lop']);
  eq('điền mẫu Word, thoát ký tự đặc biệt', F.xmlText(F.fillXml(xml, { ho_ten: 'A <b> & "C"', lop: '4A1' })), 'Tên: A <b> & "C" & lớp 4A1.\nGiữ nguyên');
  eq('giữ định dạng chữ đậm', F.fillXml(xml, {}).includes('<w:rPr><w:b/></w:rPr>'), true);
  eq('giá trị có $& không bị hiểu sai', F.xmlText(F.fillXml('<w:p><w:r><w:t>{{x}}</w:t></w:r></w:p>', { x: '$& $1' })), '$& $1');
  const z = new JSZip(), parts = F.docxParts(F.blocks(F.fill(F.TEMPLATES[0].body, { ho_ten: 'Đạt <&>' })));
  Object.keys(parts).forEach((p) => z.file(p, parts[p]));
  eq('docx tạo ra có đủ phần', Object.keys((await JSZip.loadAsync(await z.generateAsync({ type: 'nodebuffer' }))).files).filter((f) => !f.endsWith('/')).length, 5);
  eq('HTML xem trước không chèn được thẻ', F.toHtml([{ kind: 'p', text: '<img src=x onerror=1>' }]).includes('<img'), false);

  // ── Dạy học dự án ──
  const names = P.names('1. An\n2. Bình\n\n3) Chi\nDũng\nAn');
  eq('danh sách: bỏ số thứ tự, giữ 2 em trùng tên', names, ['An', 'Bình', 'Chi', 'Dũng', 'An']);
  const g = P.groups(Array.from({ length: 34 }, (_, i) => 'HS' + i), 4, () => 0.3);
  eq('chia nhóm: đủ người, lệch tối đa 1', [g.reduce((s, x) => s + x.members.length, 0), Math.max(...g.map((x) => x.members.length)) - Math.min(...g.map((x) => x.members.length)) <= 1], [34, true]);
  eq('không có học sinh → không nhóm', P.groups([], 4), []);
  eq('mốc cuối đúng ngày cuối', P.schedule(['a', 'b'], '2026-12-14', 2).map((s) => s.due), ['2026-12-21', '2026-12-27']);
  eq('điểm nhóm', [P.score({ scores: { noidung: 4, kynang: 4, hoptac: 4, trinhbay: 4 } }), P.score({ scores: { noidung: 2, kynang: 3, hoptac: 4, trinhbay: 1 } }), P.score({ scores: { noidung: 4 } })], [10, 6.3, null]);
  eq('tỉ trọng tiêu chí cộng đủ 100', P.RUBRIC.reduce((s, r) => s + r.weight, 0), 100);

  // ── Nhận xét học sinh ──
  const h = (list, name) => ({ studentName: name || 'Nguyễn Thị Mai', attempts: list.map((a, i) => Object.assign({ testName: 'IC3 › LV1 › ' + a[0], score: a[1], submittedAtMs: i + 1, total: 10, skipped: a[2] || 0 }, a[3])) });
  const c1 = N.comment(h([['Bài 1', 50], ['Bài 2', 60], ['Bài 3', 90], ['Bài 4', 95]]));
  eq('tiến bộ, mạnh, yếu đúng bài', [/tăng 38 điểm/.test(c1.text), /làm tốt "Bài 4" và "Bài 3"/.test(c1.text), /ôn lại "Bài 1" và "Bài 2"/.test(c1.text), c1.level], [true, true, true, 'good']);
  eq('1 bài: nói rõ mới là bước đầu', [N.comment(h([['Bài 1', 100]])).level, /mới làm 1 bài/.test(N.comment(h([['Bài 1', 100]])).text)], ['few', true]);
  eq('làm lại đạt rồi thì không gọi là yếu', /ôn lại/.test(N.comment(h([['Bài 1', 40], ['Bài 1', 80]])).text), false);
  const bad = N.comment(h([['Bài 1', 100, 0, { integrityOk: false }]]));
  eq('bài có cảnh báo toàn vẹn không dùng để khen', [bad.facts.count, bad.facts.excluded, /chưa đủ căn cứ/.test(bad.text)], [0, 1, true]);

  console.log(failures ? failures + ' test FAIL' : 'Tất cả PASS');
  process.exit(failures ? 1 : 0);
})();
