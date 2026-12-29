// Dễ tiếp cận SAU đăng nhập: bộ tiep-can chỉ đo được phần trước đăng nhập của trang quản trị, giáo viên. Ở đây đăng nhập giả rồi đo
// axe-core WCAG 2.2 A + AA từng màn, nền sáng / tối, máy tính / điện thoại. Kèm: trang không kéo ngang. Mọi request Firebase / Apps Script bị chặn.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { overflow, seed, stubAuth } from './_helpers.mjs';
import { AUTH, fakeSdk } from './lich-giang-day.mjs';

const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const DAY = 864e5, now = Date.now();
const ADMIN = { uid: 'a1', role: 'admin', approved: true, name: 'Quản trị Một' };
const lop = (id, name, x) => ({ id, name, school: 'TH A', courseId: 'k4', teacherId: '', teacherName: '', ...x });
const hs = ['An', 'Bình', 'Chi', 'Dũng'].map((n, i) => ({ id: 's' + i, mssv: 'IC3-' + i, name: 'Em ' + n, className: i % 2 ? '4A1' : '4A2', classId: i % 2 ? 'l1' : 'l2', school: 'TH A', teacherName: i ? 'Cô Thử' : '', status: i ? 'active' : 'inactive' }));
const bai = hs.slice(0, 3).map((s, i) => ({ id: 'r' + i, studentName: s.name, studentClass: s.className, studentSchool: s.school, testName: 'Bài 1', score: 50 + i * 20, submittedAtMs: now - i * DAY }));
const NAP = `const KQ = ${JSON.stringify({ schools: ['TH A'], students: hs, results: bai, noSchoolsAssigned: false })}; if (window.EduTeacherData) window.EduTeacherData.loadAll = async () => KQ;
  const C = window.EduCoordinatorData; if (C) { C.loadRoster = async () => ({ courses: [], classes: ${JSON.stringify([lop('l1', '4A1'), lop('l2', '4A2')])}, students: KQ.students, teachers: [] }); C.loadResults = async () => KQ.results; }`;
// Lịch giảng dạy tự đọc Firestore nên dùng SDK giả của bộ lich-giang-day. Màu hàng tiêu đề và ô loại hình theo file Excel của trường: không tính (như bộ tiep-can).
const TUAN = '2026-12-21', buoi = (periods) => ({ type: periods.length ? 'Dạy chính' : '', location: periods.length ? 'TiH Thử Một' : '', periods: periods.concat(['', '', '', '', '']).slice(0, 5) });
const LICH = { teaching_teachers: { M1: { code: 'M1', name: 'Trần Thị Thử', active: true }, M2: { code: 'M2', name: 'Lê Văn Mẫu', active: true } }, teaching_weeks: { [TUAN]: { label: '21.12 - 26.12.2026' } }, teaching_timetable: {},
  teaching_schedule: { ['M1__' + TUAN]: { teacherCode: 'M1', teacherName: 'Trần Thị Thử', weekKey: TUAN, weekLabel: '21.12 - 26.12.2026', days: { 2: { morning: buoi(['4.3', '4.3']), afternoon: buoi([]) } } } } };
const NGOAI_LE = [['.dash-matrix th'], ['.dash-chip']];
const ts = { seconds: Math.floor(now / 1000) - 3600, nanoseconds: 0 };
const bam = (sel) => (p) => p.evaluate((s) => document.querySelector(s)?.click(), sel);
const MAN = [
  ['admin-users.html', 'bảng'], ['admin-users.html', 'bảng sửa', bam('.au-edit')], ['admin-schools.html', 'bảng'],
  ['roster-manager.html', 'khoá học'], ['roster-manager.html', 'lớp', bam('[data-tab="classes"]')], ['roster-manager.html', 'học sinh', bam('[data-tab="students"]')], ['roster-manager.html', 'thêm học sinh', bam('#addStudentBtn')],
  ['teacher-dashboard.html', 'đủ dữ liệu'], ['coordinator-dashboard.html', 'đủ dữ liệu'],
  ['teaching-schedule.html', 'tổng quan'], ['teaching-schedule.html', 'dạy thay', bam('#subBtn')], ['teaching-schedule.html', 'thẻ', bam('.view-toggle-btn:nth-child(2)')], ['teaching-schedule.html', 'theo ngày', bam('.view-toggle-btn:nth-child(3)')],
  ['ic3-dashboard.html', 'tổng quan', bam('#navOverview')], ['ic3-dashboard.html', 'bộ đề', bam('#navMySets')], ['ic3-dashboard.html', 'kết quả', bam('#navReports')], ['ic3-dashboard.html', 'cài đặt', bam('#navSettings')],
  ['ic3-dashboard.html', 'soạn đề', (p) => p.evaluate(() => window.openExamBuilder && window.openExamBuilder({ fresh: true }))],
  ...[0, 1, 2, 3, 4, 5, 6].map((i) => ['so-dau-bai.html', 'mục ' + (i + 1), (p) => p.evaluate((k) => document.querySelectorAll('#nav button, #nav a')[k]?.click(), i)]),
  ...[0, 1, 2, 3, 4].map((i) => ['kpi-hub.html', 'mục ' + (i + 1), (p) => p.evaluate((k) => document.querySelectorAll('#nav button, #nav a')[k]?.click(), i)]),
  ['goi-ten.html', 'mở trang'], ['gom-ket-qua.html', 'mở trang'], ['image-manager.html', 'mở trang'],
];

export default async function ({ base, page, check, sleep }) {
  const DEM = [
    ['admin-schools:list', [{ id: 'th-a', name: 'TH A', status: 'active', phone: '', contactName: '' }, { id: 'th-b', name: 'TH B', status: 'inactive', phone: '1', contactName: 'A' }], 5 * 60e3, false],
    ['admin-users:delta', { users: [{ id: 'a1', u: { name: 'Quản trị Một', email: 'a@example.test', role: 'admin', createdAt: ts } }, { id: 't1', u: { name: 'GV Chờ', email: 't@example.test', role: 'teacher', approved: false, createdAt: ts } }], fullAt: now - 36e5, checkedAt: now, wmC: 0, wmU: 0 }, 30 * DAY, true],
    ['admin-users:lookups', { allSchools: ['TH A'], allClasses: [lop('l1', '4A1')], allTeachingTeachers: [], byTeacher: {}, rosterLoaded: true }, DAY, true],
    ['KHOA', { courses: [{ id: 'k4', name: 'Khoá học Khối 4', level: 'elementary' }], classes: [lop('l1', '4A1', { teacherId: 't1', teacherName: 'Cô Thử' }), lop('l2', '4A2'), lop('l3', '4A3', { school: 'TH B' })], students: hs, teachers: [{ id: 't1', name: 'Cô Thử' }], cachedAt: now, fullAt: now, watermark: 0 }, DAY, true],
  ];
  const mo = async ([trang, ten, lam], w, nen) => {
    const p = await page({ width: w, height: 800 });
    p.on('dialog', (d) => d.accept());
    if (trang === 'teaching-schedule.html') {
      await p.setBypassServiceWorker(true); await p.setRequestInterception(true);
      p.on('request', (r) => {
        const u = r.url(), js = (body) => r.respond({ status: 200, contentType: 'text/javascript', body });
        if (/firebase-app-compat/.test(u)) return js(fakeSdk(LICH));
        if (/gstatic\.com\/firebasejs\//.test(u)) return js('');
        if (u === base + 'js/auth.js') return js(AUTH);
        if (u === base + 'js/backend-config.js') return fetch(u).then((x) => x.text()).then((t) => js(t.replace(/(teachingStore:\s*)'\w+'/, "$1'firestore'")));
        return u.startsWith(base) ? r.continue() : r.abort();
      });
      await p.evaluateOnNewDocument((n) => localStorage.setItem('ic3_theme', n), nen);
      await p.goto(base + trang, { waitUntil: 'networkidle0' }); await sleep(800);
      if (lam) { await lam(p); await sleep(500); }
      return p;
    }
    p.on('request', (r) => { if (!r.isInterceptResolutionHandled() && /firestore\.googleapis|identitytoolkit|securetoken|firebaseinstallations|script\.google/.test(r.url())) r.abort(); });
    await stubAuth(p, base, ADMIN, NAP);
    await seed(p, base, { ic3_theme: nen, eduquiz_theme: nen });
    await p.addScriptTag({ url: base + 'js/services/data-cache-service.js' });
    await p.evaluate(async (ds) => { for (const [k, v, ttl, ben] of ds) if (k !== 'KHOA') await window.EduDataCache.setAsync(k, v, ttl, ben); }, DEM);
    if (trang === 'roster-manager.html') {
      await p.addScriptTag({ url: base + 'js/services/roster-cache-service.js' });
      await p.evaluate(async (v, ttl) => { await window.EduDataCache.setAsync(window.EduRosterCache.SCOPED_KEYS.manager + 'admin-all-schools', v, ttl, true); }, DEM[3][1], DAY);
    }
    await p.goto(base + trang, { waitUntil: 'load', timeout: 60000 });
    await p.waitForFunction(() => !document.getElementById('edu-guard-overlay'), { timeout: 8000 }).catch(() => {});
    await sleep(1200);
    if (lam) { await lam(p); await sleep(700); }
    return p;
  };

  // Danh sách học sinh: tìm / lọc lớp, xuất Excel
  let p = await mo(['roster-manager.html', '', bam('[data-tab="classes"]')], 1366, 'light');
  const dong = () => p.$$eval('#classRows tr[data-id]', (a) => a.map((x) => x.dataset.id).join());
  await p.type('#classSearch', 'co thu'); await sleep(300);
  check('Lớp học: tìm theo tên giáo viên, không cần gõ dấu', (await dong()) === 'l1', await dong());
  await p.evaluate(() => { const o = document.getElementById('classSearch'); o.value = ''; o.dispatchEvent(new Event('input')); });
  await p.select('#classStateFilter', 'no-teacher'); await sleep(250);
  check('Lớp học: lọc lớp chưa có giáo viên', (await dong()) === 'l2,l3', await dong());
  await p.select('#classSchoolFilter', 'TH B'); await p.select('#classStateFilter', 'no-student'); await sleep(100);
  check('Lớp học: lọc theo trường và lớp chưa có học sinh', (await dong()) === 'l3', await dong());
  await bam('[data-tab="students"]')(p);
  await p.waitForFunction(() => window.XLSX, { timeout: 15000 });
  await p.evaluate(() => { XLSX.writeFile = (wb) => { window.__bang = XLSX.utils.sheet_to_json(wb.Sheets.HocSinh, { header: 1, defval: '' }); }; });
  await p.select('#studentStatusFilter', 'active'); await p.click('#exportStudentsXlsxBtn');
  const bang = await p.evaluate(() => window.__bang);
  check('Học sinh: xuất Excel đúng danh sách đang lọc', bang.length === 4 && bang[0].join() === 'MSSV,Họ và tên,Trường,Lớp,GV phụ trách,Trạng thái' && !p.errors.length, [bang, p.errors]);
  await p.closeAll();

  const viec = [];
  for (const w of [1366, 375]) for (const nen of ['light', 'dark']) MAN.forEach((m) => viec.push([m, w, nen]));
  const tong = viec.length, hong = [], keo = [], loiJs = [];
  const chay = async () => {
    for (let v; (v = viec.shift());) {
      const nhan = `${v[0][0]} · ${v[0][1]} · ${v[1]} · ${v[2]}`;
      let q;
      try {
        q = await mo(...v);
        await q.evaluate(() => Promise.race([Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished)), new Promise((r) => setTimeout(r, 3000))]));
        await q.evaluate(AXE);
        const loi = await q.evaluate(async (bo) => (await axe.run({ include: [document], exclude: bo }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 40).map((n) => `${n.target.join(' ')} (${((n.any[0] || n.all[0] || n.none[0])?.message || '').slice(0, 110)})`).join(' | ')}`), NGOAI_LE);
        if (loi.length) hong.push([nhan, ...loi]);
        if (await overflow(q)) keo.push(nhan);
        if (q.errors.length) loiJs.push([nhan, ...q.errors]);
      } catch (e) { hong.push([nhan, 'không đo được: ' + e.message.slice(0, 120)]); }
      if (q) await q.closeAll();
    }
  };
  await Promise.all([chay(), chay(), chay()]);
  if (process.env.E2E_SHOTS) fs.writeFileSync(process.env.E2E_SHOTS + '/tiep-can-quan-tri.json', JSON.stringify({ hong, keo, loiJs }, null, 1));
  check(`Sau đăng nhập: axe WCAG 2.2 A + AA, ${tong} lượt đo, không có lỗi`, !hong.length, hong);
  check('Sau đăng nhập: không trang nào kéo ngang', !keo.length, keo);
  check('Sau đăng nhập: không lỗi JavaScript', !loiJs.length, loiJs);
}