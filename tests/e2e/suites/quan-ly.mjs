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
  const mo = async (trang, { dem = [], giam = false, ai = ADMIN } = {}) => {
    const p = await page({ width: 1366, height: 800 });
    p.chan = [];
    p.on('request', (r) => {
      if (r.isInterceptResolutionHandled()) return;
      if (/firestore\.googleapis|identitytoolkit|securetoken|firebaseinstallations|script\.google/.test(r.url())) { p.chan.push(r.url()); r.abort(); }
    });
    await stubAuth(p, base, ai, FAKE);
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

  // ── Khoá học dùng chung mọi trường: hai bản trùng tên + tên trần "Khối 5". Điều phối mở trang: 0 lệnh ghi, không có nút Sửa/Xoá; Admin thì tự dọn ──
  const DP = { uid: 'c1', role: 'coordinator', approved: true, name: 'Điều phối Một', schools: ['TH A'] };
  const demTrung = { ...dem, courses: [{ id: 'k4', name: 'Khoá học Khối 4' }, { id: 'k4b', name: 'Khoá học Khối 4' }, { id: 'k5', name: 'Khối 5' }] };
  p = await mo('index.html'); await p.addScriptTag({ url: base + 'js/services/roster-cache-service.js' });
  const khoaDp = await p.evaluate((h) => window.EduRosterCache.SCOPED_KEYS.manager + window.EduRosterCache.scopeKeyOf(h), DP); await p.closeAll();
  // Hàm giả gắn trước khi trang chạy bước tự sửa: ghi lại mọi lời gọi ngay từ đầu
  const demGhi = async (ai, k) => {
    const q = await page({ width: 1366, height: 800 }); q.on('request', (r) => { if (!r.isInterceptResolutionHandled() && /firestore\.googleapis|script\.google/.test(r.url())) r.abort(); });
    await stubAuth(q, base, ai, FAKE + `if (R.course) { R.course.update = ghi('course'); R.course.remove = ghi('xoa-course'); }`);
    await seed(q, base, { ic3_theme: 'light' }); await q.addScriptTag({ url: base + 'js/services/data-cache-service.js' });
    await q.evaluate(async (a, b, c) => { await window.EduDataCache.setAsync(a, b, c, true); }, k, demTrung, DAY);
    await q.goto(base + 'roster-manager.html', { waitUntil: 'domcontentloaded' }); await q.waitForSelector('#courseRows tr[data-id="k4"]', { timeout: 15000 }); await new Promise((ok) => setTimeout(ok, 1500));
    const kq = await q.evaluate(() => ({ ghi: window.__ghi.map((x) => x[0] + ':' + x[1]), nut: document.querySelectorAll('[data-edit-course], [data-del-course]').length, nutLop: document.querySelectorAll('[data-edit-class]').length })); kq.loi = [...q.errors]; await q.closeAll(); return kq;
  };
  const dp = await demGhi(DP, khoaDp), qt = await demGhi(ADMIN, khoa);
  check('Khoá học, điều phối: mở trang không gửi lệnh ghi nào, không có nút Sửa/Xoá; lớp trường mình vẫn sửa được', !dp.ghi.length && !dp.nut && dp.nutLop === 2 && !dp.loi.length, dp);
  check('Khoá học, Admin: vẫn sửa được', qt.nut > 0 && !qt.loi.length, qt);

  // ── Nạp Excel "FORM QUẢN LÝ LỚP": tự nhận giáo viên (tên giả; lệnh ghi đi vào batch giả) ──
  const demNap = {
    courses: [{ id: 'k3', name: 'Khoá học Khối 3' }],
    classes: [{ id: 'l2', name: '3A2', school: 'TH A', courseId: 'k3', teacherId: '', teacherName: 'Minh Thử' }, { id: 'l4', name: '3A4', school: 'TH A', courseId: 'k3', teacherId: 'g-mau1', teacherName: 'Trần Thanh Mẫu' }],
    students: [{ id: 'th-a_3a2_ic3-1', mssv: 'IC3 - 1', name: 'Em Thử 3A2', school: 'TH A', className: '3A2', classId: 'l2', teacherId: '', teacherName: 'Minh Thử', status: 'active' }],
    teachers: [{ id: 'g-thu', name: 'Lê Minh Thử' }, { id: 'g-mau1', name: 'Trần Thanh Mẫu' }, { id: 'g-mau2', name: 'Phạm Thanh Mẫu' }], cachedAt: Date.now(), fullAt: Date.now(), watermark: 0,
  };
  p = await mo('roster-manager.html', { dem: [[khoa, demNap, DAY, true]] });
  await p.waitForFunction(() => window.XLSX && /3A2/.test(document.getElementById('classRows')?.textContent || document.body.textContent), { timeout: 15000 });
  await p.evaluate(() => {
    let n = 0; window.__batch = [];
    const col = (ten) => () => ({ doc: (id) => ({ id: id || ten + (++n), ten }) }), R = window.EduRepositories;
    R.course.col = col('courses'); R.class.col = col('classes'); R.studentRoster.col = col('students');
    Object.defineProperty(window.EduFirebase, 'db', { configurable: true, value: { batch: () => ({ set: (r, d) => window.__batch.push([r.ten, r.id, d.name || '', d.teacherId, d.teacherName]), commit: async () => {} }) } });
    const wb = XLSX.utils.book_new(), sheet = (lop, gv) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['TRƯỜNG', 'TH A'], ['LỚP:', lop], ['SĨ SỐ:', 1], ['MÃ SỐ HS', 'HỌ & TÊN ', 'NGÀY SINH', 'GHI CHÚ', 'TIẾT', 1, 2, 3], ['', '', '', '', 'TÊN GV (Tên lót + Tên)', ...gv], ['IC3 - 1', 'Em Thử ' + lop, '', '', '', 'x', 'x', 'v']]), lop);
    sheet('3A1', ['Thanh Mẫu', 'Minh Thử', 'Minh Thử']); sheet('3A2', ['Minh Thử']); sheet('3A3', ['Thanh Mẫu']); sheet('3A4', ['Minh Thử']);
    const dt = new DataTransfer(); dt.items.add(new File([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], 'thu.xlsx'));
    const o = document.getElementById('importExcelInput'); o.files = dt.files; o.dispatchEvent(new Event('change'));
  });
  await p.waitForSelector('#importModalOverlay.show', { timeout: 10000 });
  const canhBao = await p.$eval('.import-warn', (e) => e.innerText).catch(() => '');
  check('Nạp Excel: tên trùng hai tài khoản thì báo trước đúng lớp đó, không đoán', /3A3/.test(canhBao) && /2 tài khoản/.test(canhBao) && !/3A1|3A2|3A4/.test(canhBao), canhBao);
  await shot(p, 'quan-ly-nap-excel.png', { fullPage: false });
  await p.click('#importConfirmBtn');
  await p.waitForFunction(() => !document.getElementById('importModalOverlay').classList.contains('show'), { timeout: 10000 }).catch(() => {});
  const lo = await p.evaluate(() => window.__batch), gvLop = (ten) => lo.filter((x) => x[0] === 'classes' && x[2] === ten).map((x) => x[3]).join(), gvEm = (lop) => lo.filter((x) => x[0] === 'students' && x[2] === 'Em Thử ' + lop).map((x) => x[3]).join();
  check('Nạp Excel: chỉ ghi tên lót + tên theo từng tiết vẫn gắn đúng tài khoản cho lớp và học sinh', gvLop('3A1') === 'g-thu' && gvEm('3A1') === 'g-thu', lo);
  check('Nạp Excel: lớp cũ chưa có giáo viên thì nạp lại là bù, không tạo trùng', lo.filter((x) => x[1] === 'l2' && x[3] === 'g-thu').length === 1 && lo.filter((x) => x[1] === 'th-a_3a2_ic3-1' && x[3] === 'g-thu').length === 1, lo);
  check('Nạp Excel: chưa khớp thì để trống; lớp đã có giáo viên thì giữ nguyên người cũ', gvEm('3A3') === '' && gvLop('3A3') === '' && gvEm('3A4') === 'g-mau1' && !lo.some((x) => x[1] === 'l4'), lo);
  check('Nạp Excel: không lỗi JavaScript', !p.errors.length, p.errors);
  await p.closeAll();

  // ── Nạp Excel dạng danh sách (MSSV / Trường / Lớp / Họ tên): hai trường trùng MSSV; "HS2" đã nạp từ trước với mã cũ ──
  const demDs = { ...demNap, classes: [], students: [{ id: 'HS2', mssv: 'HS2', name: 'Em Cũ', school: 'TH A', className: '3A1', classId: '', teacherId: '', teacherName: '', status: 'active' }] };
  p = await mo('roster-manager.html', { dem: [[khoa, demDs, DAY, true]] });
  await p.waitForFunction(() => window.XLSX && /Em Cũ/.test(document.body.textContent), { timeout: 15000 });
  await p.evaluate(() => {
    let n = 0; window.__batch = [];
    const col = (ten) => () => ({ doc: (id) => ({ id: id || ten + (++n), ten }) }), R = window.EduRepositories;
    R.course.col = col('courses'); R.class.col = col('classes'); R.studentRoster.col = col('students');
    Object.defineProperty(window.EduFirebase, 'db', { configurable: true, value: { batch: () => ({ set: (r, d) => window.__batch.push([r.ten, r.id, d.name || '', d.school]), commit: async () => {} }) } });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['MSSV', 'Trường', 'Lớp', 'Họ và tên'], ['HS1', 'TH A', '3A1', 'Em Một'], ['HS1', 'TH B', '3A1', 'Em Hai'], ['HS2', 'TH A', '3A2', 'Em Cũ']]), 'DS');
    const dt = new DataTransfer(); dt.items.add(new File([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], 'ds.xlsx'));
    const o = document.getElementById('importExcelInput'); o.files = dt.files; o.dispatchEvent(new Event('change'));
  });
  await p.waitForSelector('#importModalOverlay.show', { timeout: 10000 }); await p.click('#importConfirmBtn');
  await p.waitForFunction(() => !document.getElementById('importModalOverlay').classList.contains('show'), { timeout: 10000 }).catch(() => {});
  const ds = (await p.evaluate(() => window.__batch)).filter((x) => x[0] === 'students'), maDs = (ten) => ds.filter((x) => x[2] === ten).map((x) => x[1]).join();
  check('Nạp danh sách: hai trường trùng MSSV không ghi đè nhau; học sinh đã nạp giữ mã cũ', maDs('Em Một') === 'th-a_hs1' && maDs('Em Hai') === 'th-b_hs1' && maDs('Em Cũ') === 'HS2' && ds.length === 3 && !p.errors.length, [ds, p.errors]);
  await p.closeAll();

  // ── Xoá nhiều: tích dòng, chọn hết theo bộ lọc, gõ số xác nhận, sao lưu trước; tìm học sinh trùng ──
  const emX = (id, name, lp, mssv, x) => ({ id, name, mssv, school: 'TH A', className: lp, classId: lp === '4A1' ? 'l1' : 'l2', teacherId: '', teacherName: '', status: 'active', ...x });
  const demXoa = { ...dem, students: [...Array.from({ length: 230 }, (_, i) => emX('h' + i, 'Em số ' + String(i).padStart(3, '0'), '4A1', 'IC3 - ' + (i + 1))), emX('d1', 'Lê Trùng', '4A2', 'IC3 - 1', { createdAt: { seconds: 1 } }), emX('d2', 'Lê Trùng', '4A2', 'IC3 - 1', { createdAt: { seconds: 9 } }), emX('n1', 'Võ Nghi', '4A2', 'IC3 - 2'), emX('n2', 'Võ Nghi', '4A2', 'IC3 - 3')] };
  p = await mo('roster-manager.html', { dem: [[khoa, demXoa, DAY, true]] });
  await p.waitForFunction(() => window.XLSX && document.querySelector('#studentRows [data-chon]'), { timeout: 15000 });
  await p.evaluate(() => {
    window.__xoa = []; window.__file = []; window.__dau = []; window.__hong = 0;
    XLSX.writeFile = (wb, ten) => window.__file.push([ten, XLSX.utils.sheet_to_json(Object.values(wb.Sheets)[0], { header: 1 }).length - 1]);
    const R = window.EduRepositories;
    for (const k of ['studentRoster', 'class', 'course']) R[k].col = () => ({ doc: (id) => ({ id }) });
    Object.defineProperty(window.EduFirebase, 'db', { configurable: true, value: { batch: () => { const lo = []; return { delete: (r) => lo.push(r.id), commit: async () => { if (window.__hong) throw new Error('rớt mạng'); window.__xoa.push(lo); } }; } } });
    window.EduRosterCache.markDeleted = async (x) => window.__dau.push(x.length);
  });
  await bam(p, '[data-tab="students"]');
  const thanhX = () => p.$eval('[data-xn="students"]', (e) => e.innerText.replace(/\s+/g, ' ')), viecX = (v, k = 'students') => p.click(`[data-xn="${k}"] [data-xn-viec="${v}"]`);
  const goSo = async (so) => { await p.waitForSelector('#xnGo', { timeout: 5000 }); await p.type('#xnGo', String(so)); };
  await viecX('het');
  const t1 = await thanhX();
  check('Xoá nhiều: chọn hết tính cả em chưa hiện trên bảng', /Đã chọn 234 học sinh, gồm 34 em chưa hiện/.test(t1), t1);
  await p.type('#studentSearch', 'em so 00'); await p.waitForFunction(() => /Đã chọn 10 /.test(document.querySelector('[data-xn="students"]').innerText), { timeout: 5000 }).catch(() => {});
  const t2 = await thanhX();
  check('Xoá nhiều: đổi bộ lọc thì bỏ chọn những em không còn thấy', /Đã chọn 10 học sinh/.test(t2) && /Xoá 10 học sinh/.test(t2), t2);
  await viecX('xoa'); await goSo(9);
  const khoaNut = await p.$eval('#xnXoa', (b) => b.disabled);
  await shot(p, 'quan-ly-xoa-nhieu.png', { fullPage: false });
  await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.xn-hop'));
  check('Xoá nhiều: gõ sai số thì không bấm được; Esc là thôi, chưa xoá gì', khoaNut && !(await p.evaluate(() => window.__xoa.length + window.__file.length)));
  await viecX('xoa'); await goSo(10); await p.click('#xnXoa');
  await p.waitForFunction(() => window.__dau.length, { timeout: 5000 }).catch(() => {});
  const x1 = await p.evaluate(() => ({ lo: window.__xoa.map((l) => l.length), file: window.__file, dau: window.__dau, con: document.querySelectorAll('#studentRows tr[data-id]').length }));
  check('Xoá nhiều: tải file sao lưu đủ 10 em, xoá một lô, ghi dấu một lần, bảng hết các em đó', x1.lo.join() === '10' && x1.file.length === 1 && /^sao-luu-hoc-sinh-/.test(x1.file[0][0]) && x1.file[0][1] === 10 && x1.dau.join() === '10' && x1.con === 0, x1);
  await p.evaluate(() => { const o = document.getElementById('studentSearch'); o.value = ''; o.dispatchEvent(new Event('input')); });
  await p.waitForFunction(() => document.getElementById('studentCount').textContent === '224', { timeout: 5000 }).catch(() => {});
  await p.click('#findDupBtn'); await p.waitForSelector('.xn-trung');
  const tr = await p.evaluate(() => ({ nhom: [...document.querySelectorAll('.xn-nhom legend')].map((e) => e.textContent), tich: [...document.querySelectorAll('.xn-trung input:checked')].map((e) => e.value) }));
  check('Tìm trùng: chỉ tích sẵn bản dư giống hệt; cùng tên khác MSSV thì để thầy cô xem', tr.nhom.length === 2 && /Giống hệt/.test(tr.nhom[0]) && /có thể là hai em/.test(tr.nhom[1]) && tr.tich.join() === 'd2', tr);
  await shot(p, 'quan-ly-tim-trung.png', { fullPage: false });
  await p.click('[data-tr="xoa"]'); await goSo(1); await p.click('#xnXoa');
  await p.waitForFunction(() => !document.querySelector('.xn-hop'), { timeout: 5000 }).catch(() => {});
  check('Tìm trùng: xoá đúng bản dư, giữ bản tạo trước', (await p.evaluate(() => window.__xoa.at(-1).join())) === 'd2' && !(await p.$('.xn-hop')));
  await bam(p, '[data-tab="classes"]'); await p.click('[data-chon="l1"]'); await viecX('xoa', 'classes'); await p.waitForSelector('#xnGo');
  const cb = await p.$eval('.xn-hop', (e) => e.innerText);
  check('Xoá lớp: báo số học sinh còn trong lớp', /còn 220 học sinh/.test(cb), cb);
  await p.evaluate(() => { window.__hong = 1; }); await goSo(1); await p.click('#xnXoa');
  await p.waitForFunction(() => /Mới xoá được 0\/1/.test(document.getElementById('toast').textContent), { timeout: 5000 }).catch(() => {});
  check('Xoá nhiều: máy chủ lỗi thì dòng vẫn còn trên bảng và báo rõ', !!(await p.$('#classRows tr[data-id="l1"]')) && /Mới xoá được 0\/1/.test(await p.$eval('#toast', (e) => e.textContent)));
  await p.setViewport({ width: 390, height: 800 }); await bam(p, '[data-tab="students"]'); await new Promise((ok) => setTimeout(ok, 300));
  await shot(p, 'quan-ly-xoa-nhieu-390.png', { fullPage: false });
  check('Xoá nhiều: điện thoại không tràn ngang, không lỗi JavaScript, không gọi mạng Firebase', (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0 && !p.errors.length && !p.chan.some((u) => /firestore/.test(u)), [p.errors, p.chan]);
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
