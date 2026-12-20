// Lịch giảng dạy (teaching-schedule.html) với Firestore GIẢ trong trình duyệt — 0 request tới Firebase thật. Thêm 14/12/2026.
// Tình huống thầy cô báo: tuần 21–26/12 trường THCS Mạch Kiếm Hùng thi, Thứ 4 Chiều đã chuyển "Soạn bài" nhưng Tổng quan
// vẫn hiện "Soạn bài · 6A4", "Soạn bài · 6A1" (lớp cũ ở TKB lớp). Kiểm: buổi không dạy thì mọi tiết trống ở Tổng quan, Thẻ,
// TKB lớp; hộp sửa khoá ô tiết; "Trường thi / nghỉ?" chuyển cả tuần 1 bấm; Nghỉ phép và Nghỉ lễ là 2 loại riêng; lưu = 1 lượt
// đọc + 1 lượt ghi.
const MKH = 'THCS Mạch Kiếm Hùng', PP2 = 'TiH Phong Phú 2';
const sess = (type, location, periods) => ({ type, location, periods: periods.concat(['', '', '', '', '']).slice(0, 5) });
const empty = () => sess('', '', []);
const DAYS = {
  2: { morning: sess('Soạn bài', '', []), afternoon: sess('Dạy chính', PP2, ['4.3', '4.3', '5.4']) },
  3: { morning: sess('Dạy chính', PP2, ['4.4', '4.4', '', '3.5']), afternoon: sess('Dạy chính', PP2, ['3.6', '', '3.4']) },
  // Thứ 4 Chiều: đã chọn Soạn bài, ô tiết trống — lớp 6A4/6A1 chỉ còn ở TKB lớp (đúng dữ liệu trong ảnh chụp)
  4: { morning: sess('Dạy chính', PP2, ['5.3', '5.3', '5.4']), afternoon: sess('Soạn bài', '', []) },
  // Thứ 5 Chiều vẫn dạy ở trường thi → dùng "Trường thi / nghỉ?" để chuyển
  5: { morning: sess('Dạy chính', PP2, ['5.6', '5.6']), afternoon: sess('Dạy chính', MKH, ['6A2', '6A3']) },
  6: { morning: sess('Dạy chính', PP2, ['4.6', '4.6']), afternoon: sess('Dạy chính', PP2, ['3.5', '4.2', '4.2']) },
  7: { morning: sess('WFH', '', []), afternoon: empty() },
};
const cell = (maLop, truong) => ({ maLop, truong });
const DATA = {
  teaching_teachers: { HCM0328: { code: 'HCM0328', name: 'Nguyễn Hoài Bảo', active: true } },
  teaching_weeks: { '2026-12-21': { label: '21.12 - 26.12.2026' } },
  teaching_schedule: { 'HCM0328__2026-12-21': { teacherCode: 'HCM0328', teacherName: 'Nguyễn Hoài Bảo', weekKey: '2026-12-21', weekLabel: '21.12 - 26.12.2026', days: DAYS } },
  teaching_timetable: { 'HCM0328__2026-12-21': { teacherCode: 'HCM0328', weekKey: '2026-12-21', days: {
    4: { morning: [], afternoon: [cell('', ''), cell('6A4', MKH), cell('6A1', MKH)] },
    5: { morning: [], afternoon: [cell('6A2', MKH), cell('6A3', MKH)] },
  } } },
};
const FAKE_SDK = `(function(){
  const DATA = ${JSON.stringify(DATA)};
  window.__reads = []; window.__writes = [];
  const ts = { toMillis: () => Date.now(), toDate: () => new Date(), seconds: Math.floor(Date.now() / 1000) };
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const merge = (a, b) => { const o = Object.assign({}, a); Object.keys(b || {}).forEach((k) => { o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k]; }); return o; };
  function docSnap(col, id) { const d = (DATA[col] || {})[id]; return { id, exists: !!d, data: () => clone(d), metadata: { fromCache: false } }; }
  function qSnap(col) { const docs = Object.keys(DATA[col] || {}).map((id) => docSnap(col, id)); return { empty: !docs.length, docs, size: docs.length, forEach: (f) => docs.forEach(f), metadata: { fromCache: false }, docChanges: () => [] }; }
  function docRef(col, id) {
    return { id,
      get: () => { window.__reads.push(col + '/' + id); return Promise.resolve(docSnap(col, id)); },
      set: (data, opt) => { window.__writes.push({ col, id, data: clone(data) }); DATA[col] = DATA[col] || {}; DATA[col][id] = opt && opt.merge ? merge(DATA[col][id] || {}, clone(data)) : clone(data); return Promise.resolve(); },
      update: (data) => { window.__writes.push({ col, id, data: clone(data) }); return Promise.resolve(); },
      delete: () => Promise.resolve(),
      onSnapshot: (n) => { setTimeout(() => n(docSnap(col, id)), 0); return () => {}; },
      collection: (c) => coll(col + '/' + id + '/' + c) };
  }
  function coll(col) {
    const q = { where: () => q, orderBy: () => q, limit: () => q, startAfter: () => q, endBefore: () => q,
      get: () => { window.__reads.push(col); return Promise.resolve(qSnap(col)); },
      onSnapshot: (n) => { setTimeout(() => n(qSnap(col)), 0); return () => {}; },
      doc: (id) => docRef(col, id || 'auto' + Math.random().toString(36).slice(2)) };
    return q;
  }
  const db = { collection: coll, settings() {}, enablePersistence: () => Promise.resolve(),
    batch: () => ({ set(r, d, o) { r.set(d, o); }, update(r, d) { r.update(d); }, delete() {}, commit: () => Promise.resolve() }) };
  const fs = () => db;
  fs.FieldValue = { serverTimestamp: () => ts, delete: () => null, arrayUnion: (...a) => a, increment: (n) => n };
  fs.Timestamp = { now: () => ts, fromDate: () => ts };
  fs.setLogLevel = () => {};
  window.firebase = { apps: [1], initializeApp() {}, firestore: fs, auth: () => ({ onAuthStateChanged() {}, currentUser: null, signOut: () => Promise.resolve() }) };
})();`;
const AUTH = `window.EduAuth = { ROLE_LABEL: { admin: 'Quản trị viên' }, logoutUser: async () => {},
  onAuthReady(cb) { setTimeout(() => cb({ uid: 'u1', email: 'gv@example.test' }, { uid: 'u1', role: 'admin', approved: true, name: 'Nguyễn Hoài Bảo', teacherCode: 'HCM0328' }), 50); } };`;

export default async function ({ base, page, check, sleep, shot }) {
  const p = await page({ width: 1600, height: 900 });
  await p.setBypassServiceWorker(true);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    const u = r.url();
    if (/gstatic\.com\/firebasejs\/.*firebase-app-compat/.test(u)) return r.respond({ status: 200, contentType: 'text/javascript', body: FAKE_SDK });
    if (/gstatic\.com\/firebasejs\//.test(u)) return r.respond({ status: 200, contentType: 'text/javascript', body: '' });
    if (u === base + 'js/auth.js') return r.respond({ status: 200, contentType: 'text/javascript', body: AUTH });
    if (!u.startsWith(base)) return r.abort();
    r.continue();
  });
  await p.goto(base + 'teaching-schedule.html', { waitUntil: 'networkidle0' });
  await p.waitForFunction(() => document.querySelector('#dashMatrixBody [data-edit-sched]'), { timeout: 20000 }).catch(() => {});
  // Chọn đúng tuần 21–26/12 (hôm nay có thể là tuần khác)
  await p.evaluate(() => { const s = document.getElementById('weekSelect'); if (s && s.value !== '2026-12-21') { s.value = '2026-12-21'; s.dispatchEvent(new Event('change')); } });
  await sleep(800);

  // Ô chọn tuần chỉ ~1 tháng; "Xem tất cả…" mở rộng mà giữ tuần đang xem, không đổi tuần
  const wk = await p.evaluate(() => {
    const M = window.EduModels.TeachingSchedule;
    const weeks = []; for (let i = 0; i < 17; i++) { const x = new Date(2026, 8, 7 + 7 * i); weeks.push({ id: `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`, label: `${x.getDate()}.${x.getMonth() + 1}` }); }
    const sel = document.createElement('select'); document.body.appendChild(sel);
    let fired = 0; sel.addEventListener('change', () => { fired++; });
    M.fillWeekSelect(sel, weeks, '2026-12-14');
    const before = sel.options.length;
    sel.value = '__all'; sel.dispatchEvent(new Event('change'));
    const r = { before, after: sel.options.length, value: sel.value, fired };
    sel.remove(); return r;
  });
  check('Ô chọn tuần: ≤6 tuần + "Xem tất cả", mở rộng đủ 17 tuần, vẫn giữ tuần đang xem', wk.before <= 7 && wk.after === 17 && wk.value === '2026-12-14' && wk.fired === 0, wk);

  // 1. Tổng quan: cột Thứ 4 Chiều chỉ còn "Soạn bài", không còn 6A4 / 6A1
  const dash = await p.evaluate(() => {
    const cells = [...document.querySelectorAll('#dashMatrixBody td.dash-matrix-cell[data-day="4"]')].map((td) => td.innerText.trim()).filter(Boolean);
    return { cells, all: document.getElementById('dashMatrixBody').innerText };
  });
  check('Tổng quan: Thứ 4 Chiều "Soạn bài" không còn lớp 6A4/6A1 của trường thi', !/6A4|6A1/.test(dash.all) && dash.cells.includes('Soạn bài'), dash.cells);

  // Thanh công cụ gọn: 2 cách nhập chung menu "Nhập lịch", 2 kiểu PDF chung menu "Xuất PDF"; không nhãn bị che
  const bar = await p.evaluate(async () => {
    const vis = (el) => !!el && el.offsetParent !== null;
    const menus = [...document.querySelectorAll('.sidebar-actions .act-menu')].filter(vis).map((d) => d.querySelector('summary').innerText.trim());
    const loose = [...document.querySelectorAll('.sidebar-actions > button')].filter(vis).map((b) => b.innerText.trim());
    const d = document.querySelectorAll('.sidebar-actions .act-menu')[1]; d.querySelector('summary').click();
    await new Promise((r) => setTimeout(r, 150));
    const items = [...d.querySelectorAll('.act-list button')].filter(vis).map((b) => b.innerText.trim());
    document.body.click(); await new Promise((r) => setTimeout(r, 100));
    return { menus, loose, items, closed: !d.open, labels: [...document.querySelectorAll('.weekly-topbar-row .sidebar-group > label')].map((l) => getComputedStyle(l).position) };
  });
  check('Thanh công cụ: Tuần mới + menu Nhập lịch + menu Xuất PDF (2 mục), bấm ra ngoài thì đóng; nhãn ô không bị che',
    JSON.stringify(bar.menus) === '["Nhập lịch","Xuất PDF"]' && bar.loose.join() === 'Tuần mới' && bar.items.length === 2 && bar.closed && bar.labels.every((x) => x === 'absolute'), bar);
  // 2. Hộp sửa: ô tiết của buổi Soạn bài bị khoá, ghi rõ cả buổi; Nghỉ phép / Nghỉ lễ tách riêng
  await shot(p, 'lich-tong-quan.png');
  await p.evaluate(() => document.querySelector('#dashMatrixBody [data-edit-sched="HCM0328"]').click());
  await sleep(300);
  const ed = await p.evaluate(() => {
    const ins = [...document.querySelectorAll('#schedGrid input.sched-period[data-day="4"][data-session="afternoon"]')];
    const opts = [...document.querySelectorAll('#schedGrid select.sched-type[data-day="2"][data-session="morning"] option')].map((o) => o.value);
    const quick = document.getElementById('schedQuick');
    return { locked: ins.length === 5 && ins.every((i) => i.disabled && !i.value), ph: ins[0] && ins[0].placeholder, opts,
      quick: !quick.hidden, schools: [...document.querySelectorAll('#sqSchool option')].map((o) => o.value) };
  });
  check('Sửa lịch: Thứ 4 Chiều (Soạn bài) khoá 5 ô tiết, ghi "Cả buổi: Soạn bài"', ed.locked && /Cả buổi: Soạn bài/.test(ed.ph), ed);
  check('Loại hình: "Nghỉ phép" và "Nghỉ lễ" là 2 lựa chọn riêng, không còn "Nghỉ phép/ lễ"', ed.opts.includes('Nghỉ phép') && ed.opts.includes('Nghỉ lễ') && !ed.opts.includes('Nghỉ phép/ lễ'), ed.opts);
  check('"Trường thi / nghỉ?" hiện danh sách trường trong tuần (có trường thi)', ed.quick && ed.schools.includes('THCS Mạch Kiếm Hùng'), ed.schools);

  // 3. Đổi Thứ 6 Sáng (Dạy chính 4.6, 4.6) sang Nghỉ lễ → ô tiết tự trống + khoá
  const holiday = await p.evaluate(() => {
    const sel = document.querySelector('#schedGrid select.sched-type[data-day="6"][data-session="morning"]');
    sel.value = 'Nghỉ lễ'; sel.dispatchEvent(new Event('input', { bubbles: true }));
    const ins = [...document.querySelectorAll('#schedGrid input.sched-period[data-day="6"][data-session="morning"]')];
    return { cleared: ins.every((i) => !i.value && i.disabled), stat: [...document.querySelectorAll('#schedStatsBar .import-stat')].map((x) => x.innerText.replace(/\s+/g, ' ')) };
  });
  check('Đổi Dạy chính → Nghỉ lễ: 2 tiết tự bỏ, ô khoá; thống kê có "Buổi nghỉ lễ" riêng với "Buổi nghỉ phép"',
    holiday.cleared && holiday.stat.some((s) => /1 Buổi nghỉ lễ/.test(s)) && holiday.stat.some((s) => /0 Buổi nghỉ phép/.test(s)), holiday);

  // 4. "Trường thi / nghỉ?": THCS Mạch Kiếm Hùng · Cả tuần → Soạn bài (Thứ 5 Chiều 6A2, 6A3), rồi Hoàn tác được
  const quick = await p.evaluate(() => {
    document.getElementById('sqSchool').value = 'THCS Mạch Kiếm Hùng';
    document.getElementById('sqType').value = 'Soạn bài';
    document.getElementById('sqApply').click();
    const sel = document.querySelector('#schedGrid select.sched-type[data-day="5"][data-session="afternoon"]');
    const ins = [...document.querySelectorAll('#schedGrid input.sched-period[data-day="5"][data-session="afternoon"]')];
    return { type: sel.value, cleared: ins.every((i) => !i.value && i.disabled), msg: document.getElementById('sqMsg').innerText, undo: !!document.getElementById('sqUndo') };
  });
  await shot(p, 'lich-sua-tuan.png');
  check('Trường thi cả tuần → 1 bấm: Thứ 5 Chiều thành Soạn bài, bỏ 6A2/6A3, có Hoàn tác', quick.type === 'Soạn bài' && quick.cleared && /Đã chuyển 1 buổi/.test(quick.msg) && quick.undo, quick);

  // 5. Lưu: đúng 1 lượt đọc (kiểm tra máy khác vừa sửa) + 1 lượt ghi; dữ liệu ghi không còn lớp ở buổi không dạy
  const before = await p.evaluate(() => ({ r: window.__reads.length, w: window.__writes.length }));
  await p.evaluate(() => document.getElementById('schedModalSaveBtn').click());
  await sleep(600);
  const saved = await p.evaluate((b) => {
    const w = window.__writes.slice(b.w).filter((x) => x.col === 'teaching_schedule');
    const d = w[0] && w[0].data.days;
    return { reads: window.__reads.length - b.r, writes: w.length,
      wedPm: d && d['4'].afternoon, thuPm: d && d['5'].afternoon, friAm: d && d['6'].morning,
      closed: !document.getElementById('schedModalOverlay').classList.contains('show') };
  }, before);
  check('Lưu: 1 lượt đọc + 1 lượt ghi, đóng hộp sửa', saved.reads === 1 && saved.writes === 1 && saved.closed, { reads: saved.reads, writes: saved.writes });
  check('Dữ liệu lưu: Thứ 4/5 Chiều Soạn bài, Thứ 6 Sáng Nghỉ lễ, không tiết nào có lớp',
    saved.wedPm && saved.wedPm.type === 'Soạn bài' && saved.thuPm.type === 'Soạn bài' && saved.friAm.type === 'Nghỉ lễ'
    && [saved.wedPm, saved.thuPm, saved.friAm].every((s) => s.periods.every((x) => !x)), saved);
  const dash2 = await p.evaluate(() => document.getElementById('dashMatrixBody').innerText);
  check('Tổng quan sau khi lưu (không đọc lại): không còn lớp nào của trường thi, có chip Nghỉ lễ', !/6A[1-4]/.test(dash2) && /Nghỉ lễ/.test(dash2), dash2.slice(0, 300));

  // 6. TKB lớp: Thứ 4 Chiều khoá, ghi "Soạn bài · cả buổi", không còn ô 6A4
  const tkb = await p.evaluate(async () => {
    const btn = [...document.querySelectorAll('.tab-btn')].find((b) => b.dataset.tab && /tkb|timetable/i.test(b.dataset.tab));
    if (!btn) return { skip: true };
    btn.click();
    await new Promise((r) => setTimeout(r, 900));
    const tSel = document.getElementById('ttTeacherSelect') || document.querySelector('[id*="tt"][id*="eacher"] , select[id*="ttTeacher"]');
    if (tSel && tSel.value !== 'HCM0328') { tSel.value = 'HCM0328'; tSel.dispatchEvent(new Event('change')); await new Promise((r) => setTimeout(r, 900)); }
    const wSel = document.getElementById('ttWeekSelect');
    if (wSel && wSel.value !== '2026-12-21') { wSel.value = '2026-12-21'; wSel.dispatchEvent(new Event('change')); await new Promise((r) => setTimeout(r, 900)); }
    const off = [...document.querySelectorAll('.tt-cell-off')].map((x) => x.innerText.replace(/\s+/g, ' '));
    const lops = [...document.querySelectorAll('.tt-input-lop')].map((i) => i.value).filter(Boolean);
    return { off, lops };
  });
  console.log('    TKB lớp — ô khoá:', tkb.off, '· ô lớp còn lại:', tkb.lops);
  check('TKB lớp: buổi Soạn bài ghi rõ cả buổi, không còn ô lớp 6A1–6A4', !tkb.skip && (tkb.off.some((t) => /Soạn bài/.test(t)) && !tkb.lops.some((v) => /6A[1-4]/.test(v))), tkb);

  await shot(p, 'lich-tkb-lop.png');
  check('Lịch giảng dạy: không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();

  // Giáo viên: menu Nhập lịch chỉ còn 1 mục → thành nút thường "Nhập lịch của tôi từ Excel"; không có Xuất PDF / Tuần mới
  const t = await page({ width: 1600, height: 900 });
  await t.setBypassServiceWorker(true);
  await t.setRequestInterception(true);
  t.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    const u = r.url();
    if (/gstatic\.com\/firebasejs\/.*firebase-app-compat/.test(u)) return r.respond({ status: 200, contentType: 'text/javascript', body: FAKE_SDK });
    if (/gstatic\.com\/firebasejs\//.test(u)) return r.respond({ status: 200, contentType: 'text/javascript', body: '' });
    if (u === base + 'js/auth.js') return r.respond({ status: 200, contentType: 'text/javascript', body: AUTH.replace("role: 'admin'", "role: 'teacher'") });
    if (!u.startsWith(base)) return r.abort();
    r.continue();
  });
  await t.goto(base + 'teaching-schedule.html', { waitUntil: 'networkidle0' });
  await sleep(1500);
  const tv = await t.evaluate(() => {
    const vis = (el) => !!el && el.offsetParent !== null;
    return { menus: [...document.querySelectorAll('.sidebar-actions .act-menu')].filter(vis).length,
      btns: [...document.querySelectorAll('.sidebar-actions button')].filter(vis).map((b) => b.innerText.trim()) };
  });
  check('Giáo viên: chỉ 1 nút "Nhập lịch của tôi từ Excel" (không menu 1 mục, không Xuất PDF / Tuần mới)', tv.menus === 0 && tv.btns.length === 1 && /Nhập lịch của tôi từ Excel/.test(tv.btns[0]), tv);
  // Đổi tuần: bảng trượt vào từ đúng phía; vẽ lại cùng tuần thì đứng yên; giảm chuyển động thì tắt
  const truot = async () => t.evaluate(async () => {
    const goc = Element.prototype.animate, ra = []; Element.prototype.animate = function (k, o) { if (this.id === 'dashMatrixBody') ra.push(k[0].transform); return goc.call(this, k, o); };
    const s = document.getElementById('weekSelect'), cho = () => new Promise((r) => setTimeout(r, 700));
    const toi = async (v) => { if (![...s.options].some((o) => o.value === v)) s.add(new Option(v, v)); s.value = v; s.dispatchEvent(new Event('change')); await cho(); };
    await toi('2026-12-21'); ra.length = 0; await toi('2026-12-28'); await toi('2026-12-21');
    document.getElementById('onlyMissingChk').dispatchEvent(new Event('change')); await cho();
    Element.prototype.animate = goc; return ra;
  });
  const tr = await truot();
  check('Đổi tuần: tuần sau vào từ phải, tuần trước từ trái, lọc cùng tuần không trượt', tr.join() === 'translateX(48px),translateX(-48px)', tr);
  await t.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const tat = await truot();
  check('Đổi tuần: bật giảm chuyển động thì không trượt', !tat.length, tat);
  check('Lịch giảng dạy (giáo viên): không lỗi JS', !t.errors.length, t.errors);
  await t.closeAll();
}
