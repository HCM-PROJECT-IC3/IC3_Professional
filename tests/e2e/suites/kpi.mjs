// KPI Hub (kpi-hub.html) + thẻ "Nhận xét học sinh" ở teacher-dashboard.html. File Excel giả tạo ngay trong trình duyệt bằng ExcelJS.
// Không gọi Firestore/Google; số liệu chỉ nằm ở localStorage.
import { firebaseHosts, gotoSettled, stubAuth } from './_helpers.mjs';

const PROFILE = { uid: 'u1', role: 'teacher', approved: true, name: 'Trần Văn Đạt', schools: ['TH Thử Nghiệm'] };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Thả các file Excel giả vào khung chọn file. files: [{ name, sheets: [{ name, rows }] }] */
const drop = (p, files) => p.evaluate(async (list) => {
  await window.EduLazyLoad.loadScripts(['js/vendor/exceljs.min.js']);
  const dt = new DataTransfer();
  for (const f of list) {
    const wb = new window.ExcelJS.Workbook();
    f.sheets.forEach((s) => wb.addWorksheet(s.name).addRows(s.rows));
    dt.items.add(new File([await wb.xlsx.writeBuffer()], f.name));
  }
  document.getElementById('khDrop').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
}, files);
const toastIs = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.getElementById('toast').textContent), { timeout: 20000 }, re);
const click = async (p, sel) => { await p.evaluate((s) => document.querySelector(s).click(), sel); await wait(150); };
const text = (p, sel) => p.$eval(sel, (e) => e.textContent.replace(/\s+/g, ' ').trim());

const HEAD = ['STT', 'Team', 'Họ và tên', 'Số lỗi vi phạm tuân thủ từ mức 3 trở lên', '% lỗi được khắc phục sau khi phát hiện', 'Số lần bị khách hàng phàn nàn, khiếu nại', 'PP DA HCM xác nhận'];
const FILES = [
  { name: 'KPI_All_DA HCM.xlsx', sheets: [{ name: 'Thang 9', rows: [[], HEAD, [1, 'GVTH', 'Lê Thị Hoa', 1, 1, 0, 'Xác nhận'], [2, 'GVTH', 'Trần Văn Đạt', 0, 1, 0, 'Xác nhận']] }] },
  { name: 'KPI6_Phan tram.xlsx', sheets: [{ name: 'Thang 9', rows: [['STT', 'Họ và tên', 'BM03', 'Báo cáo KPI', 'Teamlead xác nhận'], [1, 'Trần Văn Đạt', 1, 1, 'Xác nhận']] }] },
];

// File KPI cá nhân giả: KPI 1 (tháng) và KPI 10 (năm); T9 còn trống kết quả và minh chứng.
const G = (g) => Array.from({ length: 12 }, (_, i) => `T${String(i + 1).padStart(2, '0')}-${g}`).concat('Năm-' + g);
const BOOK = (owner) => ({ name: `3.8.DA_GVTH_HCM0001_${owner}.xlsm`, sheets: [{ name: 'KPI', rows: [['BẢNG KPI'],
  ['STT', 'Tên KPI', 'Đơn vị', 'Loại KPI', 'Min', 'Ngưỡng chấp nhận', 'Chỉ tiêu', 'Max', 'Tần suất báo cáo', 'Hình thức tính', 'Tỷ trọng', ...G('CT'), ...G('TH'), ...G('MC'), ...G('DG')],
  [1, 'Số lỗi vi phạm tuân thủ từ mức 3 trở lên', '#', 'Ngược', 1, 0, 0, 0, 'Tháng', 'Tổng', 40, ...Array(13).fill(0), ...Array(8).fill(0)],
  [10, 'Tỷ lệ học sinh thi đạt chứng chỉ trên tổng số học sinh tham gia thi', '%', 'Xuôi', 0, 80, 85, 100, 'Năm', 'Trung bình', 60, ...Array(11).fill(null), 85, 85]] }] });

export default async function ({ base, page, check, shot }) {
  let p = await page({ width: 1280, height: 900 });
  p.on('dialog', (d) => d.accept());
  await stubAuth(p, base, PROFILE);
  await gotoSettled(p, base + 'kpi-hub.html');
  await p.waitForSelector('#khMonth');
  check('mở trang là thẻ Làm KPI tháng', /^Làm KPI tháng/.test(await text(p, 'h1')));
  await click(p, '[data-v=me]');
  await p.select('#khMonth', '9');
  await drop(p, FILES);
  await toastIs(p, 'Đã đọc 2 file');
  check('tự nhận tên mình trong file', (await p.$eval('#khPerson', (e) => e.value)) === 'Trần Văn Đạt');
  check('tháng 9: 7 KPI đến hạn, có số cho KPI 1, 2, 5, 6', /^7 KPI .* 4 có số liệu, 3 còn thiếu/.test(await text(p, '.phead p')), await text(p, '.phead p'));
  await click(p, '#khZip');
  await toastIs(p, 'Đã tải 4 file, còn thiếu 4 file');
  check('bộ minh chứng: nói rõ file còn thiếu', /KPI_3\.xlsx/.test(await text(p, '.panel-b ul')));

  // Sửa 1 ô rồi bấm ngay sang ô khác: số được giữ, ô kế tiếp vẫn nhận chữ
  await p.click('[data-kpi="8"]'); await p.keyboard.type('90');
  await p.click('[data-kpi="9"]'); await wait(150); await p.keyboard.type('2'); await p.keyboard.press('Tab'); await wait(150);
  check('nhập tay liên tiếp 2 ô không mất tiêu điểm', (await p.$eval('[data-kpi="8"]', (e) => e.value)) === '90' && (await p.$eval('[data-kpi="9"]', (e) => e.value)) === '2');

  // File KPI cá nhân: đọc, tính điểm, điền
  await drop(p, [BOOK('Tran Van Dat')]);
  await toastIs(p, 'Đã đọc 1 file');
  check('file KPI cá nhân: nhận đúng chủ, giữ tên có dấu', (await p.$eval('#khPerson', (e) => e.value)) === 'Trần Văn Đạt');
  check('nói trước sẽ điền gì', /Sẽ điền 1 số \(KPI 1\) và 0 link/.test(await text(p, '#ksSay')), await text(p, '#ksSay'));
  await p.$eval('#khLink', (e) => { e.value = 'https://x.sharepoint.com/sites/A/Docs/Forms/AllItems.aspx?id=%2Fsites%2FA%2FDocs%2FTHANG%2008'; e.dispatchEvent(new Event('change')); }); await wait(150);
  check('có địa chỉ thư mục: tự có link', /1 số \(KPI 1\) và 1 link/.test(await text(p, '#ksSay')), await text(p, '#ksSay'));
  const out = await p.evaluate(async () => {
    const real = URL.createObjectURL; let blob = null; URL.createObjectURL = (b) => { blob = b; return real(b); };
    document.getElementById('ksFill').click();
    for (let i = 0; i < 80 && !blob; i++) await new Promise((r) => setTimeout(r, 100));
    URL.createObjectURL = real; if (!blob) return null;
    const b = window.EduKpiScore.parse(await window.EduKpiXlsx.read(window.ExcelJS, await blob.arrayBuffer(), window.JSZip));
    return { type: blob.type, v: b.rows[0].th[8], l: b.rows[0].mc[8] };
  });
  check('file tải về: KPI 1 tháng 9 = 0, có link, vẫn là .xlsm', !!out && out.v === 0 && /THANG%2009\/KPI_1\.xlsx/.test(out.l) && /macroEnabled/i.test(out.type), out);
  await click(p, '[data-v=score]');
  check('điểm năm: hiện có 40, đạt chỉ tiêu 100', /^40Điểm năm nếu không điền thêm/.test((await text(p, '.kh-tiles')).replace(/ /g, ' ')) && (await text(p, '#ksPlan')) === '100', await text(p, '.kh-tiles'));
  // Cột biểu đồ: số đổi thì cột chạy, vẽ lại với số cũ thì đứng yên, giảm chuyển động thì tắt
  const cot = await p.evaluate(async () => {
    const goc = Element.prototype.animate; let n = 0; Element.prototype.animate = function (...a) { if (this.closest('.kh-bars')) n++; return goc.apply(this, a); };
    const khung = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const ve = async (sc) => { const A = window.EduKpiApp, d = document.createElement('div'); n = 0; d.innerHTML = A.bars('Thử cột', [{ month: 1, score: sc }, { month: 2, score: 50 }], 'score', '', 100); document.body.append(d); await khung(); d.remove(); return n; };
    const r = [await ve(40), await ve(40), await ve(90)]; Element.prototype.animate = goc; return r;
  });
  check('biểu đồ: lần đầu 2 cột mọc lên, số không đổi thì đứng yên, đổi 1 số thì chỉ 1 cột chạy', cot.join() === '2,0,1', cot);
  await p.click('[data-plan="10"]'); await p.keyboard.type('79'); await p.keyboard.press('Tab'); await wait(200);
  check('giả định dưới ngưỡng: KPI đó mất hết điểm', (await text(p, '#ksPlan')) === '40', await text(p, '#ksPlan'));
  check('soát lỗi: nêu tháng 9 chưa điền', /KPI 1, T9 ?Chưa điền kết quả/.test(await text(p, '#view')));
  await shot(p, 'kpi-score.png');
  await drop(p, [BOOK('Le Thi Hoa')]); await toastIs(p, 'Đã đọc 1 file'); await wait(200);
  check('file của người khác không thay file của mình', (await p.evaluate(() => window.EduKpiApp.state().person)) === 'Trần Văn Đạt');

  await click(p, '[data-v=dept]');
  check('Phòng Dự án: có bảng điểm 2 người', /Điểm KPI cá nhân ?2 file/.test(await text(p, '#view')));
  check('Phòng Dự án: 2 người, nêu đúng lỗi và tên thiếu', /1 lỗi tuân thủ/.test(await text(p, '#view table')) && /2\s*Nhân sự/.test(await text(p, '.kh-tiles')), await text(p, '.kh-tiles'));
  await shot(p, 'kpi-dept.png');

  await click(p, '[data-v=improve]');
  if (await p.$('#kiPreset')) { // danh mục chỉ có cho NH26-27, 27-28
    await click(p, '#kiPreset');
    check('cải tiến: nạp danh mục, chưa duyệt thì KPI 7 = 0', /đang tính 0 giải pháp/.test(await text(p, '.phead p')) && (await p.evaluate(() => window.EduKpiApp.state().initiatives.length)) === 9);
  }

  await click(p, '[data-v=forms]');
  await click(p, '[data-t=cai-tien]');
  await p.type('[data-k=ten_giai_phap]', '<b>Thử</b>');
  check('biểu mẫu: điền tên sẵn, không chèn được HTML', /Trần Văn Đạt/.test(await text(p, '#ffPrev')) && /<b>Thử<\/b>/.test(await text(p, '#ffPrev')));
  await click(p, '#ffSave'); await click(p, '#ffBack');
  check('biểu mẫu: có đơn đã tạo', /Đơn đã tạo/.test(await text(p, '#view')));

  await click(p, '[data-v=project]'); await click(p, '#pjNew');
  await p.type('#pnNames', 'An\nBình\nChi\nDũng\nHà'); await click(p, '#pnSave');
  check('dự án: chia nhóm đủ 5 em', (await p.$$eval('.kh-score tbody .kh-note', (l) => l.flatMap((e) => e.textContent.split(', ')).length)) === 5);

  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#pjNew');
  await click(p, '[data-v=me]');
  check('mở lại trang: số liệu còn, nút minh chứng chờ chọn lại file', (await p.$eval('[data-kpi="1"]', (e) => e.value)) === '0' && (await p.$eval('[data-ev="KPI_1.xlsx"]', (e) => e.disabled)));
  for (const v of ['guide', 'me', 'score', 'dept', 'improve', 'forms', 'project']) {
    await click(p, `[data-v=${v}]`); await p.setViewport({ width: 375, height: 800 }); await wait(100);
    check(`375px không tràn ngang: ${v}`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.setViewport({ width: 1280, height: 900 });
  }
  // Tự động qua thư mục: dùng thư mục riêng của trình duyệt (OPFS) thay cho thư mục người dùng chọn. Cấu trúc như thật:
  // KPI test/{file nguồn} + KPI test/DA_GVTH_HCM0001_Tran Van Dat/THANG 09/KPI_1.xlsx (làm tay, còn hiện người khác)
  await p.evaluate(async (files) => {
    const root = await navigator.storage.getDirectory();
    window.__dir = async (path) => { let d = root; for (const s of ['KPI test'].concat(path ? path.split('/') : [])) d = await d.getDirectoryHandle(s, { create: true }); return d; };
    window.__put = async (path, name, sheets) => { const wb = new window.ExcelJS.Workbook(); sheets.forEach((s) => wb.addWorksheet(s.name).addRows(s.rows)); const w = await (await (await window.__dir(path)).getFileHandle(name, { create: true })).createWritable(); await w.write(await wb.xlsx.writeBuffer()); await w.close(); };
    window.__ls = async (path) => { const o = []; for await (const h of (await window.__dir(path)).values()) if (h.kind === 'file') o.push([h.name, (await h.getFile()).lastModified]); return o.sort(); };
    await window.EduLazyLoad.loadScripts(['js/vendor/exceljs.min.js']);
    for (const f of files) await window.__put('', f.name, f.sheets);
    await window.__put('DA_GVTH_HCM0001_Tran Van Dat/THANG 09', 'KPI_1.xlsx', files[0].sheets);
    await window.__dir('DA_GVTH_HCM0001_Tran Van Dat/THANG 10'); await window.__dir('DA_GVTH_HCM0002_Le Thi Hoa/THANG 09');
    window.showDirectoryPicker = async () => window.__dir('');
  }, [...FILES, BOOK('Tran Van Dat')]);
  const MINE = 'DA_GVTH_HCM0001_Tran Van Dat/THANG 09', ls = (path) => p.evaluate((x) => window.__ls(x), path);
  const handmade = (await ls(MINE))[0][1];
  await click(p, '[data-v=guide]');
  await click(p, '#kgLink'); await toastIs(p, 'Đã tự tạo');
  check('nối thư mục: nhận đúng thư mục cá nhân giữa nhiều người', /minh chứng ở "DA_GVTH_HCM0001_Tran Van Dat"/.test(await text(p, '#kgFolder')), await text(p, '#kgFolder'));
  let mine = await ls(MINE);
  check('tự tạo file còn thiếu có nguồn, không đụng file làm tay, không đụng người khác', mine.map((x) => x[0]).join() === 'KPI_1.xlsx,KPI_2.xlsx,KPI_5.xlsx,KPI_6.xlsx' && mine[0][1] === handmade && (await ls('DA_GVTH_HCM0002_Le Thi Hoa/THANG 09')).length === 0, mine);
  check('kho minh chứng: file làm tay còn lộ người khác được nhắc, file thiếu được nêu', /KPI_1\.xlsx: .*Còn hiện/.test(await text(p, '.kg-odd')) && /Bù \d+ file còn thiếu/.test(await text(p, '#kgGaps')));
  await p.evaluate(() => { window.confirm = () => true; });
  await click(p, '#kgRun'); await toastIs(p, 'Đã tạo \\d+ file');
  mine = await ls(MINE);
  check('làm trọn bộ: làm lại file chưa đạt sau khi hỏi, bản KPI đã điền vào DA DIEN', mine[0][1] > handmade && !/KPI_1\.xlsx/.test(await text(p, '#view .kh-year').then(() => p.evaluate(() => (document.querySelector('.kg-odd') || {}).textContent || ''))) && (await ls('DA DIEN')).map((x) => x[0]).join() === '3.8.DA_GVTH_HCM0001_Tran Van Dat.xlsm', mine);
  check('bản đã điền được đọc lại: bước Điền file tự xong', await p.evaluate(() => document.querySelectorAll('.kg-steps > li')[3].className === 'done'));
  await shot(p, 'kpi-guide.png');
  // Tháng mới: chỉ cần bỏ file nguồn vào thư mục, mở lại trang
  await p.evaluate(async () => { window.EduKpiApp.state().month = 10; window.EduKpiApp.save(); await window.__put('', 'ten gi cung duoc.xlsx', [{ name: 'Thang 10', rows: [['STT', 'Họ và tên', 'BM03', 'Báo cáo KPI', 'Teamlead xác nhận'], [1, 'Trần Văn Đạt', 1, 1, 'x']] }]); });
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('#kgRun');
  await toastIs(p, 'Đã đọc 1 file trong thư mục.*THANG 10/KPI_6.xlsx');
  check('mở lại trang: chỉ đọc file mới, tự tạo minh chứng tháng 10', await p.evaluate(() => { const s = window.EduKpiApp.state(); return !!s.years[s.year].data.k6[10] && !!s.years[s.year].tree['THANG 10/KPI_6.xlsx']; }));
  await p.$eval('#kgDay', (e) => { e.value = '5'; e.dispatchEvent(new Event('change')); }); await wait(150);
  check('đặt hạn nộp: hiện hạn, bật lịch nhắc', /hạn/.test(await text(p, '.phead p')) && !(await p.$eval('#kgIcs', (e) => e.disabled)), await text(p, '.phead p'));
  check('0 request Firestore/Auth, không lỗi JavaScript', firebaseHosts(p).length === 0 && !p.errors.length, { fb: firebaseHosts(p), errs: p.errors });
  await p.closeAll();

  // Thẻ Nhận xét học sinh
  const now = Date.now();
  const mk = (name, i, test, score, more) => Object.assign({ id: name + i, studentName: name, studentClass: '4A1', studentSchool: 'TH Thử Nghiệm', testName: 'Spark › LV1 › ' + test, score, total: 10, skipped: 0, submittedAtMs: now - (9 - i) * 36e5 }, more);
  const data = { schools: ['TH Thử Nghiệm'], noSchoolsAssigned: false, students: ['Nguyễn An', 'Lê Bình'].map((n, i) => ({ id: 's' + i, name: n, className: '4A1', school: 'TH Thử Nghiệm' })),
    results: [mk('Nguyễn An', 1, 'Bài 1', 50), mk('Nguyễn An', 2, 'Bài 2', 90), mk('Nguyễn An', 3, 'Bài 3', 95), mk('Lê Bình', 1, 'Bài 1', 100)] };
  p = await page({ width: 1280, height: 900 });
  await stubAuth(p, base, PROFILE, `if (window.EduTeacherData) window.EduTeacherData.loadAll = async () => (${JSON.stringify(data)});`);
  await gotoSettled(p, base + 'teacher-dashboard.html');
  await p.waitForSelector('[data-ti-cm]', { timeout: 20000 }).catch(() => {});
  const cm = await p.$$eval('[data-ti-cm]', (l) => l.map((e) => e.value));
  check('nhận xét: đủ 2 em, nêu đúng bài yếu', cm.length === 2 && cm.some((t) => /An .*ôn lại "Bài 1"/.test(t)) && cm.some((t) => /Bình mới làm 1 bài/.test(t)), cm);
  await p.$eval('#tiComments', (e) => e.scrollIntoView());
  await shot(p, 'kpi-comments.png');
  await p.evaluate(() => { const t = document.querySelector('[data-ti-cm]'); t.value = 'Đã sửa'; t.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.select('#tiCmLevel', 'few'); await p.select('#tiCmLevel', '');
  check('nhận xét đã sửa không bị ghi đè khi đổi bộ lọc', (await p.$$eval('[data-ti-cm]', (l) => l.map((e) => e.value))).includes('Đã sửa'));
  check('teacher-dashboard: không lỗi JavaScript', !p.errors.length, p.errors);
  await p.closeAll();
}
