// Trang quản lý: lưu xong thì ĐÚNG dòng vừa lưu được quét vệt bút dạ quang (EduVuaLuu, js/motion.js); biểu đồ điều phối chạy
// khi dữ liệu đổi, đứng yên khi chỉ đổi sáng/tối. Dữ liệu nằm sẵn ở bản đệm, lệnh ghi thay bằng hàm giả, request Firebase / Apps Script bị chặn.
import { seed, stubAuth } from './_helpers.mjs';

const DAY = 864e5;
const ADMIN = { uid: 'a1', role: 'admin', approved: true, name: 'Quản trị Một' };
const FAKE = `window.__ghi = [];
  const R = window.EduRepositories || {}, ghi = (ten) => async (id, d) => { window.__ghi.push([ten, id, d]); };
  if (R.user) R.user.upsert = ghi('user');
  if (R.school) R.school.updateInfo = ghi('school');
  if (R.class) { R.class.update = ghi('class'); R.class.getById = async (id) => ({ id, name: '4A2 mới', school: 'TH A', courseId: 'k4', teacherId: '', teacherName: '' }); }
  document.addEventListener('animationstart', (e) => { if (e.animationName === 'vua-luu') (window.__quet = window.__quet || []).push(e.target.dataset.id || e.target.dataset.uid || e.target.dataset.docid); });`;

export default async function ({ base, page, check, shot }) {
  const mo = async (trang, { dem = [], giam = false } = {}) => {
    const p = await page({ width: 1366, height: 800 });
    p.chan = [];
    p.on('request', (r) => {
      if (r.isInterceptResolutionHandled()) return;
      if (/firestore\.googleapis|identitytoolkit|securetoken|firebaseinstallations|script\.google/.test(r.url())) { p.chan.push(r.url()); r.abort(); }
    });
    await stubAuth(p, base, ADMIN, FAKE);
    await seed(p, base, { ic3_theme: 'light' });
    if (giam) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    if (dem.length) {
      await p.addScriptTag({ url: base + 'js/services/data-cache-service.js' });
      await p.evaluate(async (ds) => { for (const [k, v, ttl, ben] of ds) await window.EduDataCache.setAsync(k, v, ttl, ben); }, dem);
    }
    await p.goto(base + trang, { waitUntil: 'domcontentloaded' });
    return p;
  };
  const quet = (p) => p.waitForFunction(() => window.__quet, { timeout: 5000 }).then(() => p.evaluate(() => ({ quet: window.__quet, ghi: window.__ghi.length }))).catch(() => p.evaluate(() => ({ quet: [], ghi: (window.__ghi || []).length })));
  const bam = async (p, sel) => { await p.waitForSelector(sel, { timeout: 15000 }); await p.evaluate((s) => document.querySelector(s).click(), sel); };

  // ── Quản lý tài khoản: duyệt 1 giáo viên ──
  const ts = (d) => ({ seconds: Math.floor((Date.now() - d * DAY) / 1000), nanoseconds: 0 });
  const USERS = [
    { id: 'a1', u: { name: 'Quản trị Một', email: 'a@example.test', role: 'admin', createdAt: ts(300) } },
    { id: 't4', u: { name: 'GV Mới', email: 't4@example.test', role: 'teacher', approved: false, requestedRole: 'teacher', createdAt: ts(2) } },
    { id: 't5', u: { name: 'GV Khác', email: 't5@example.test', role: 'teacher', approved: false, requestedRole: 'teacher', createdAt: ts(1) } },
  ];
  const demUser = [
    ['admin-users:delta', { users: USERS, fullAt: Date.now() - 36e5, checkedAt: Date.now(), wmC: 0, wmU: 0 }, 30 * DAY, true],
    ['admin-users:lookups', { allSchools: ['TH A'], allClasses: [], allTeachingTeachers: [], byTeacher: {}, rosterLoaded: true }, DAY, true],
  ];
  const duyet = async (giam) => {
    const p = await mo('admin-users.html', { dem: demUser, giam });
    await p.waitForSelector('#userRows tr[data-uid="t4"]', { timeout: 15000 });
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Tất cả/.test(b.textContent.trim()))?.click());
    await bam(p, '#userRows tr[data-uid="t4"] .approveBtn');
    if (giam) { await p.waitForFunction(() => window.__ghi.length, { timeout: 5000 }); return { p, r: await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok({ quet: window.__quet || [], lop: document.querySelectorAll('.vua-luu').length }))))) }; }
    return { p, r: await quet(p) };
  };
  let { p, r } = await duyet(false);
  check('Tài khoản: duyệt xong, đúng dòng vừa duyệt được quét', r.quet.join() === 't4' && r.ghi === 1, r);
  await p.evaluate(() => document.querySelector('.vua-luu')?.getAnimations().forEach((a) => { a.pause(); a.currentTime = 250; }));
  await shot(p, 'quan-ly-tai-khoan.png', { fullPage: false });
  await p.evaluate(() => document.querySelector('.vua-luu')?.getAnimations().forEach((a) => a.finish()));
  await p.waitForFunction(() => !document.querySelector('.vua-luu'), { timeout: 3000 }).catch(() => {});
  check('Tài khoản: quét xong thì dòng trở lại bình thường, không lỗi JavaScript', !(await p.$('.vua-luu')) && !p.errors.length, p.errors);
  await p.closeAll();
  ({ p, r } = await duyet(true));
  check('Tài khoản: bật giảm chuyển động thì không quét', !r.quet.length && !r.lop, r);
  await p.closeAll();

  // ── Danh mục trường: sửa điện thoại ──
  const truong = (id, name) => ({ id, name, status: 'active', address: '', phone: '', contactName: '', note: '' });
  p = await mo('admin-schools.html', { dem: [['admin-schools:list', [truong('th-a', 'TH A'), truong('th-b', 'TH B')], 5 * 60e3, false]] });
  await p.waitForSelector('tr[data-id="th-b"] .infoInput[data-field="phone"]', { timeout: 15000 });
  await p.evaluate(() => { const tr = document.querySelector('tr[data-id="th-b"]'); tr.querySelector('[data-field="phone"]').value = '0280000000'; tr.querySelector('.saveInfoBtn').click(); });
  r = await quet(p);
  check('Trường: lưu xong, đúng dòng trường vừa sửa được quét', r.quet.join() === 'th-b' && r.ghi === 1, r);
  check('Trường: không lỗi JavaScript', !p.errors.length, p.errors);
  await p.closeAll();

  // ── Danh sách học sinh: đổi tên lớp ──
  const lop = (id, name) => ({ id, name, school: 'TH A', courseId: 'k4', teacherId: '', teacherName: '' });
  const dem = { courses: [{ id: 'k4', name: 'Khoá học Khối 4', level: 'elementary' }], classes: [lop('l1', '4A1'), lop('l2', '4A2')], students: [], teachers: [], cachedAt: Date.now(), fullAt: Date.now(), watermark: 0 };
  p = await mo('index.html');
  await p.addScriptTag({ url: base + 'js/services/roster-cache-service.js' });
  const khoa = await p.evaluate(() => window.EduRosterCache.SCOPED_KEYS.manager + 'admin-all-schools');
  await p.closeAll();
  p = await mo('roster-manager.html', { dem: [[khoa, dem, DAY, true]] });
  await bam(p, '[data-tab="classes"]');
  await bam(p, '[data-edit-class="l2"]');
  await p.waitForSelector('#f-class-name');
  await p.evaluate(() => { document.querySelector('#f-class-name').value = '4A2 mới'; document.querySelector('#modalSaveBtn').click(); });
  r = await quet(p);
  check('Danh sách lớp: lưu xong, đúng dòng lớp vừa sửa được quét', r.quet.join() === 'l2' && r.ghi === 1, r);
  check('Danh sách lớp: tên mới đã hiện, không lỗi JavaScript', /4A2 mới/.test(await p.$eval('tr[data-id="l2"]', (e) => e.innerText).catch(() => '')) && !p.errors.length, p.errors);
  await p.closeAll();

  // ── Câu hỏi và hình ảnh: lưu câu (bản nháp trong trình duyệt) ──
  p = await mo('image-manager.html');
  await p.waitForSelector('.qcard .saveBtn', { timeout: 20000 });
  const cau = await p.evaluate(() => { const c = [...document.querySelectorAll('.qcard')].filter((x) => x.querySelector('.optText'))[1]; c.querySelector('.saveBtn').click(); return c.dataset.docid; });
  r = await quet(p);
  check('Câu hỏi: lưu xong, đúng thẻ câu vừa lưu được quét', r.quet.join() === cau, { r, cau });
  await p.evaluate(() => document.querySelector('.vua-luu')?.scrollIntoView({ block: 'center' }));
  check('Câu hỏi: không lỗi JavaScript', !p.errors.length, p.errors);
  await p.closeAll();

  // ── Tổng quan điều phối: biểu đồ ──
  const bieuDo = async (giam) => {
    const q = await mo('coordinator-dashboard.html', { giam });
    await q.waitForFunction(() => window.EduCoordinatorCharts && window.Chart && window.EduAnalytics, { timeout: 15000 });
    const kq = await q.evaluate(async () => {
      const ngay = Date.now(), rs = [['4A1', 60], ['4A2', 85]].map(([c, s], i) => ({ id: 'r' + i, studentName: 'HS ' + i, studentClass: c, className: c, classId: c, cls: c, school: 'TH A', score: s, percent: s, submittedAtMs: ngay - i * 864e5 }));
      const coChay = () => ['chartBar', 'chartLine', 'chartPie', 'chartRadar'].map((id) => Chart.getChart(id)).filter(Boolean).map((c) => (c.options.animation && c.options.animation.duration) || 0);
      EduCoordinatorCharts.renderAll({ filteredResults: rs, examHistories: [], filteredStudents: [] });
      const dau = coChay();
      document.documentElement.setAttribute('data-theme', 'dark');
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      return { dau, doiMau: coChay() };
    });
    await q.closeAll();
    return kq;
  };
  const b1 = await bieuDo(false);
  check('Điều phối: dữ liệu mới thì biểu đồ chạy, đổi sáng/tối thì đứng yên', b1.dau.length > 0 && b1.dau.every((x) => x === 450) && b1.doiMau.length === b1.dau.length && b1.doiMau.every((x) => !x), b1);
  const b2 = await bieuDo(true);
  check('Điều phối: bật giảm chuyển động thì biểu đồ hiện ngay', b2.dau.length > 0 && b2.dau.every((x) => !x), b2);
}
