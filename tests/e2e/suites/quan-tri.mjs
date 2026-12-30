// Trang quản trị và giáo viên, đợt 29/12/2026: thanh đi tới phần, tên biểu đồ đúng với hình, tìm/lọc trường, chữ chưa lưu không mất,
// xuất Excel tài khoản, thẻ "Việc cần xử lý". Dữ liệu giả nằm ở bản đệm; mọi request Firebase / Apps Script bị chặn và đếm.
import { overflow, seed, stubAuth } from './_helpers.mjs';

const DAY = 864e5;
const ADMIN = { uid: 'a1', role: 'admin', approved: true, name: 'Quản trị Một' };
const GV = { uid: 'u1', role: 'teacher', approved: true, name: 'Cô Thử', schools: ['TH A'] };

export default async function ({ base, page, check, shot }) {
  const mo = async (trang, { dem = [], ai = ADMIN, ma = '', co = { width: 1366, height: 800 } } = {}) => {
    const p = await page(co);
    p.chan = [];
    p.on('request', (r) => {
      if (r.isInterceptResolutionHandled()) return;
      if (/firestore\.googleapis|identitytoolkit|securetoken|script\.google/.test(r.url())) { p.chan.push(r.url()); r.abort(); }
    });
    await stubAuth(p, base, ai, `window.__ghi = []; const R = window.EduRepositories || {};
      if (R.school) { R.school.setStatus = async (id, s) => { window.__ghi.push([id, s]); }; R.school.updateInfo = async (id, d) => { window.__ghi.push([id, d]); }; } ${ma}`);
    await seed(p, base, { ic3_theme: 'light' });
    await p.addScriptTag({ url: base + 'js/services/data-cache-service.js' });
    await p.evaluate(async (ds) => { for (const [k, v, ttl, ben] of ds) await window.EduDataCache.setAsync(k, v, ttl, ben); }, dem);
    await p.goto(base + trang, { waitUntil: 'domcontentloaded' });
    return p;
  };
  const truong = (id, name, x) => ({ id, name, status: 'active', address: '', phone: '028', contactName: 'Người A', note: '', ...x });
  const TRUONG = ['admin-schools:list', [truong('th-a', 'TH Bình Minh'), truong('th-b', 'TH Đồng Khởi', { phone: '' }), truong('th-c', 'TH Cũ', { status: 'inactive' })], 5 * 60e3, false];
  const ts = { seconds: Math.floor(Date.now() / 1000) - 3600, nanoseconds: 0 };
  const USERS = [
    { id: 'a1', u: { name: 'Quản trị Một', email: 'a@example.test', role: 'admin', createdAt: ts } },
    { id: 't1', u: { name: 'GV Chờ', email: 't1@example.test', role: 'teacher', approved: false, createdAt: ts } },
    { id: 't2', u: { name: 'GV Đủ', email: '000000000000@iigteacher.local', role: 'teacher', approved: true, schools: ['TH Bình Minh'], teacherCode: 'M1', createdAt: ts } },
  ];
  const TK = [['admin-users:delta', { users: USERS, fullAt: Date.now() - 36e5, checkedAt: Date.now(), wmC: 0, wmU: 0 }, 30 * DAY, true],
    ['admin-users:lookups', { allSchools: ['TH Bình Minh'], allClasses: [], allTeachingTeachers: [], byTeacher: {}, rosterLoaded: true }, DAY, true]];

  // ── Danh mục trường ──
  let p = await mo('admin-schools.html', { dem: [TRUONG] });
  await p.waitForSelector('tr[data-id="th-b"]', { timeout: 15000 });
  const dong = () => p.$$eval('#schoolRows tr[data-id]', (a) => a.map((x) => x.dataset.id).join());
  await p.type('#scSearch', 'dong khoi');
  check('Trường: tìm không cần gõ dấu', (await dong()) === 'th-b', await dong());
  await p.evaluate(() => { const o = document.getElementById('scSearch'); o.value = ''; o.dispatchEvent(new Event('input')); });
  await p.click('#scTabs [data-tab="contact"]');
  check('Trường: lọc trường thiếu liên hệ', (await dong()) === 'th-b', await dong());
  await p.click('#scTabs [data-tab="all"]');
  await p.type('tr[data-id="th-b"] [data-field="phone"]', '0281');
  await p.select('tr[data-id="th-a"] .statusSelect', 'inactive');
  await p.waitForFunction(() => window.__ghi.length === 1, { timeout: 5000 });
  const nhap = await p.evaluate(() => { const tr = document.querySelector('tr[data-id="th-b"]'); return [tr.querySelector('[data-field="phone"]').value, tr.className]; });
  check('Trường: đổi trạng thái trường khác không làm mất chữ đang gõ', nhap[0] === '0281' && /is-draft/.test(nhap[1]), nhap);
  await shot(p, 'quan-tri-truong.png', { fullPage: false });
  await p.click('tr[data-id="th-b"] .saveInfoBtn');
  await p.waitForFunction(() => window.__ghi.length === 2 && !document.querySelector('.is-draft'), { timeout: 5000 });
  check('Trường: lưu xong hết dấu chưa lưu, không lỗi JavaScript', !p.errors.length, p.errors);
  await p.closeAll();

  // ── Tài khoản ──
  p = await mo('admin-users.html#pending', { dem: TK });
  await p.waitForSelector('#userRows tr[data-uid="t1"]', { timeout: 15000 });
  check('Tài khoản: mở bằng #pending thì vào đúng thẻ Chờ duyệt', (await p.$$eval('#userRows tr[data-uid]', (a) => a.length)) === 1);
  await p.waitForFunction(() => window.XLSX, { timeout: 15000 });
  await p.evaluate(() => { XLSX.writeFile = (wb, ten) => { window.__file = [ten, XLSX.utils.sheet_to_json(wb.Sheets.TaiKhoan, { header: 1, defval: '' })]; }; });
  await p.click('#auTabs [data-tab="all"]');
  await p.click('#auExport');
  const [ten, bang] = await p.evaluate(() => window.__file);
  check('Tài khoản: xuất đủ dòng đang lọc, không đưa số CCCD ra file', /^tai-khoan-\d{4}-\d\d-\d\d\.xlsx$/.test(ten) && bang.length === 4 && !/000000000000/.test(JSON.stringify(bang)), { ten, bang });
  check('Tài khoản: không gọi Firebase thêm, không lỗi JavaScript', !p.errors.length && !p.chan.some((u) => /script\.google/.test(u)), [p.errors, p.chan]);
  await p.closeAll();

  // ── Tổng quan của Admin ──
  p = await mo('ic3-dashboard.html', { dem: [...TK, TRUONG] });
  await p.waitForSelector('#ovAdminTodo li', { timeout: 15000 }).catch(() => {});
  const viec = await p.$$eval('#ovAdminTodo a', (a) => a.map((x) => x.textContent.trim() + '|' + x.getAttribute('href')));
  check('Tổng quan Admin: đếm đúng việc đang chờ, có đường dẫn', viec.length === 2 && /^1 tài khoản chờ duyệt\|admin-users\.html#pending/.test(viec[0]) && /^1 trường thiếu/.test(viec[1]), viec);
  await p.evaluate(() => document.getElementById('navOverview').click());
  await new Promise((r) => setTimeout(r, 400));
  await shot(p, 'quan-tri-tong-quan.png', { fullPage: false });
  check('Tổng quan Admin: không lỗi JavaScript', !p.errors.length, p.errors);
  await p.closeAll();
  p = await mo('ic3-dashboard.html', { ai: GV, dem: TK });
  await p.waitForSelector('#overviewRoot .ov-card', { timeout: 15000 });
  check('Tổng quan giáo viên: không có thẻ của Admin', !(await p.$('#ovAdminTodo')));
  await p.closeAll();

  // ── Kết quả: chọn hết theo bộ lọc rồi xoá theo lô; giáo viên không thấy nút xoá ──
  const luot = Array.from({ length: 560 }, (_, i) => ({ id: 'k' + i, studentName: 'Em ' + i, studentClass: i % 2 ? '5A3' : '5A4', studentSchool: 'TH A', testName: 'Spark › LV3 › 2', score: 50 + (i % 50), correct: 10, total: 20, submittedAtMs: Date.now() - i * 6e4, integrityOk: true }));
  for (const ai of [ADMIN, GV]) {
    p = await mo('ic3-dashboard.html', { ai, dem: TK, ma: '' });
    await p.waitForFunction(() => typeof renderReportTable === 'function' && window.EduXoaNhieu, { timeout: 15000 });
    await p.evaluate(() => document.getElementById('navReports').click()); await new Promise((ok) => setTimeout(ok, 800));
    await p.evaluate((ds) => {
      window.__lo = []; window.__tai = []; HTMLAnchorElement.prototype.click = function () { window.__tai.push(this.download); };
      window.EduSheetResults.enabled = () => true; window.EduAppsScript.call = async (a, b) => { if (a === 'deleteResults') window.__lo.push(b.ids.length); return { deleted: b.ids.length, left: 0, max: 500 }; };
      _reportRawDocs = ds; applyReportFiltersAndRender();
    }, luot);
    const thay = await p.evaluate(() => ({ hien: [...document.querySelectorAll('#reportSelectAll, .row-delete-btn, #selectAllRowsBtn')].filter((e) => e.getClientRects().length).length, dong: document.querySelectorAll('#reportBody tr[data-row-id]').length }));
    if (ai === GV) { check('Kết quả, giáo viên: thấy bảng, không có nút xoá', thay.dong > 0 && thay.hien === 0, thay); await p.closeAll(); continue; }
    const soLuot = thay.dong;
    await p.evaluate(() => document.getElementById('selectAllRowsBtn').click());
    await shot(p, 'quan-tri-ket-qua-xoa.png', { fullPage: false });
    await p.evaluate(() => document.getElementById('deleteSelectedRowsBtn').click());
    await p.waitForSelector('#xnGo'); await p.type('#xnGo', String(soLuot)); await p.click('#xnXoa');
    await p.waitForFunction(() => !document.querySelector('#reportBody tr[data-row-id]'), { timeout: 8000 }).catch(() => {});
    const kq = await p.evaluate(() => ({ lo: window.__lo, tai: window.__tai, con: document.querySelectorAll('#reportBody tr[data-row-id]').length, nut: document.getElementById('deleteSelectedRowsBtn').hidden }));
    check('Kết quả: chọn hết, tải sao lưu, xoá đủ theo lô (trước chỉ xoá 500)', soLuot === 560 && kq.lo.join() === '40,500,20' && kq.tai.length === 1 && /^IC3_SaoLuu/.test(kq.tai[0]) && kq.con === 0 && kq.nut && !p.errors.length, { soLuot, kq, loi: p.errors });
    await p.closeAll();
  }

  // ── Trang giáo viên ──
  const now = Date.now(), hs = ['An', 'Bình', 'Chi', 'Dũng'].map((n, i) => ({ id: 's' + i, name: 'Em ' + n, className: i % 2 ? '4A1' : '4A2', school: 'TH A' }));
  const bai = hs.slice(0, 3).map((s, i) => ({ id: 'r' + i, studentName: s.name, studentClass: s.className, studentSchool: s.school, testName: 'Bài 1', score: 50 + i * 20, submittedAtMs: now - i * DAY }));
  const nap = `window.EduTeacherData.loadAll = async () => (${JSON.stringify({ schools: ['TH A'], students: hs, results: bai, noSchoolsAssigned: false })});`;
  for (const co of [{ width: 1366, height: 800 }, { width: 390, height: 844 }]) {
    p = await mo('teacher-dashboard.html', { ai: GV, ma: nap, co });
    await p.waitForSelector('#secNav:not([hidden])', { timeout: 15000 });
    const nho = co.width < 700 ? 'điện thoại' : 'máy tính';
    if (co.width > 700) {
      const t = await p.$eval('#chartsGrid', (e) => e.innerText);
      check('Giáo viên: tên biểu đồ đúng với hình đang vẽ', /Phân bố điểm/.test(t) && /Học sinh đã làm bài theo lớp/.test(t) && !/\((Bar|Pie|Radar|Line|Heatmap|Progress)\)/.test(t) && /3 bài/.test(t), t.slice(0, 300));
    }
    await p.evaluate(() => document.querySelector('#secNav a[href="#watchlistsGrid"]').click());
    await new Promise((r) => setTimeout(r, 900));
    const vt = await p.evaluate(() => { const g = document.getElementById('watchlistsGrid').getBoundingClientRect().top, n = document.getElementById('secNav').getBoundingClientRect(), b = document.querySelector('.topbar').getBoundingClientRect(); return { g, thanh: Math.max(n.bottom, b.bottom), h: innerHeight }; });
    check(`Giáo viên (${nho}): bấm "Cần chú ý" thì tới đúng phần, không bị thanh trên che`, vt.g >= vt.thanh - 1 && vt.g < vt.h * 0.6, vt);
    check(`Giáo viên (${nho}): không kéo ngang, không lỗi JavaScript`, !(await overflow(p)) && !p.errors.length, p.errors);
    await shot(p, co.width < 700 ? 'quan-tri-giao-vien-dien-thoai.png' : 'quan-tri-giao-vien.png', { fullPage: false });
    await p.closeAll();
  }
}