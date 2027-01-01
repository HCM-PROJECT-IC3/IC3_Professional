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
// Tuần 28.12 - 2.1.2027 như đang lưu thật (nhập Excel trước bản sửa 26/12/2026): id SAI NĂM "2027-12-28".
// Trước bản sửa: Phiếu công tác tuần 21.12 không gộp được 28–31/12 (phải xuất 2 file), phiếu riêng thì ghi "năm 2027".
const WK2 = '2027-12-28', WK2_LABEL = '28.12 - 2.1.2027';
// 29/12/2026: nhập lại sau bản sửa thì có thêm mã đúng → từng hiện 2 dòng "28.12 - 2.1.2027". Nay gộp 1 dòng mang mã đúng.
const WK2_DUNG = '2026-12-28';
const DAYS2 = {
  2: { morning: sess('Soạn bài', '', []), afternoon: sess('Dạy chính', PP2, ['4.3', '4.3', '5.4']) },
  3: { morning: sess('Dạy chính', PP2, ['4.4', '4.4', '', '3.5']), afternoon: sess('Dạy chính', PP2, ['3.6', '', '3.4']) },
  4: { morning: sess('Dạy chính', PP2, ['5.3', '5.3', '5.4']), afternoon: sess('Dạy chính', MKH, ['', '6A4', '6A1']) },
  5: { morning: sess('Dạy chính', PP2, ['5.6', '5.6']), afternoon: sess('Dạy chính', PP2, ['3.4', '', '3.6']) },
  6: { morning: sess('Nghỉ lễ', '', []), afternoon: sess('Nghỉ lễ', '', []) },
  7: { morning: sess('Nghỉ lễ', '', []), afternoon: empty() },
};
const DATA = {
  teaching_teachers: { GV0001: { code: 'GV0001', name: 'Trần Thị Thử', active: true } },
  teaching_weeks: { '2026-12-21': { label: '21.12 - 26.12.2026' }, [WK2_DUNG]: { label: WK2_LABEL }, [WK2]: { label: WK2_LABEL } },
  teaching_schedule: {
    'GV0001__2026-12-21': { teacherCode: 'GV0001', teacherName: 'Trần Thị Thử', weekKey: '2026-12-21', weekLabel: '21.12 - 26.12.2026', days: DAYS },
    [`GV0001__${WK2}`]: { teacherCode: 'GV0001', teacherName: 'Trần Thị Thử', weekKey: WK2, weekLabel: WK2_LABEL, days: DAYS2 },
  },
  teaching_timetable: { 'GV0001__2026-12-21': { teacherCode: 'GV0001', weekKey: '2026-12-21', days: {
    4: { morning: [], afternoon: [cell('', ''), cell('6A4', MKH), cell('6A1', MKH)] },
    5: { morning: [], afternoon: [cell('6A2', MKH), cell('6A3', MKH)] },
  } } },
};
export const fakeSdk = (DATA) => `(function(){
  const DATA = ${JSON.stringify(DATA)};
  window.__reads = []; window.__writes = [];
  const ts = { toMillis: () => Date.now(), toDate: () => new Date(), seconds: Math.floor(Date.now() / 1000) };
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const merge = (a, b) => { const o = Object.assign({}, a); Object.keys(b || {}).forEach((k) => { o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k]; }); return o; };
  function docSnap(col, id) { const d = (DATA[col] || {})[id]; return { id, exists: !!d, data: () => clone(d), metadata: { fromCache: false } }; }
  function qSnap(col, f) { const docs = Object.keys(DATA[col] || {}).filter((id) => (f || []).every(([k, v]) => [].concat(v).includes(DATA[col][id][k]))).map((id) => docSnap(col, id)); return { empty: !docs.length, docs, size: docs.length, forEach: (f) => docs.forEach(f), metadata: { fromCache: false }, docChanges: () => [] }; }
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
    const f = []; // where('field', '==', v): lọc thật (có 2 tuần thì listByWeek chỉ trả đúng tuần)
    const q = { where: (k, op, v) => { if (op === '==' || op === 'in') f.push([k, v]); return q; }, orderBy: () => q, limit: () => q, startAfter: () => q, endBefore: () => q,
      get: () => { window.__reads.push(col); return Promise.resolve(qSnap(col, f)); },
      onSnapshot: (n) => { setTimeout(() => n(qSnap(col, f)), 0); return () => {}; },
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
export const FAKE_SDK = fakeSdk(DATA);
export const AUTH = `window.EduAuth = { ROLE_LABEL: { admin: 'Quản trị viên' }, logoutUser: async () => {},
  onAuthReady(cb) { setTimeout(() => cb({ uid: 'u1', email: 'gv@example.test' }, { uid: 'u1', role: 'admin', approved: true, name: 'Trần Thị Thử', teacherCode: 'GV0001' }), 50); } };`;

/** Bộ này thử đường lùi về Firestore (teachingStore: 'firestore'); chế độ Sheet ở lich-google-sheet.mjs. */
const epFirestore = (r, u) => fetch(u).then((x) => x.text()).then((js) => r.respond({ status: 200, contentType: 'text/javascript', body: js.replace(/(teachingStore:\s*)'\w+'/, "$1'firestore'") }));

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
    if (u === base + 'js/backend-config.js') return void epFirestore(r, u);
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
  check('Thanh công cụ: Dạy thay, Tuần mới + menu Nhập lịch + menu Xuất PDF (2 mục), bấm ra ngoài thì đóng; nhãn ô không bị che',
    JSON.stringify(bar.menus) === '["Nhập lịch","Xuất PDF"]' && bar.loose.join() === 'Dạy thay,Tuần mới' && bar.items.length === 2 && bar.closed && bar.labels.every((x) => x === 'absolute'), bar);
  // 2. Hộp sửa: ô tiết của buổi Soạn bài bị khoá, ghi rõ cả buổi; Nghỉ phép / Nghỉ lễ tách riêng
  await shot(p, 'lich-tong-quan.png');
  await p.evaluate(() => document.querySelector('#dashMatrixBody [data-edit-sched="GV0001"]').click());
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
    if (tSel && tSel.value !== 'GV0001') { tSel.value = 'GV0001'; tSel.dispatchEvent(new Event('change')); await new Promise((r) => setTimeout(r, 900)); }
    const wSel = document.getElementById('ttWeekSelect');
    if (wSel && wSel.value !== '2026-12-21') { wSel.value = '2026-12-21'; wSel.dispatchEvent(new Event('change')); await new Promise((r) => setTimeout(r, 900)); }
    const off = [...document.querySelectorAll('.tt-cell-off')].map((x) => x.innerText.replace(/\s+/g, ' '));
    const lops = [...document.querySelectorAll('.tt-input-lop')].map((i) => i.value).filter(Boolean);
    return { off, lops };
  });
  console.log('    TKB lớp — ô khoá:', tkb.off, '· ô lớp còn lại:', tkb.lops);
  check('TKB lớp: buổi Soạn bài ghi rõ cả buổi, không còn ô lớp 6A1–6A4', !tkb.skip && (tkb.off.some((t) => /Soạn bài/.test(t)) && !tkb.lops.some((v) => /6A[1-4]/.test(v))), tkb);

  await shot(p, 'lich-tkb-lop.png');

  // 7. Hai tuần cuối tháng gộp 1 Phiếu công tác + 1 file Lịch giảng dạy (trang phụ minh chứng), dù tuần 28.12 lưu sai năm.
  // Chạy hàm xuất PDF thật, chỉ chặn lưu file và ghi lại chữ vẽ lên trang.
  const gop = await p.evaluate(async () => {
    await window.EduLazyLoad.loadScripts(window.EduPdfVendorScripts || []);
    // Bọc hàm tạo jsPDF: ghi lại chữ của mỗi doc.text(), doc.save() chỉ ghi tên file (không tải về)
    const Goc = window.jspdf.jsPDF, files = [];
    window.jspdf.jsPDF = function (...a) {
      const d = new Goc(...a), ve = d.text, chu = [];
      d.text = function (txt, ...r) { chu.push([].concat(txt).join(' ')); return ve.call(this, txt, ...r); };
      d.save = (name) => { files.push({ name, text: chu }); return d; };
      return d;
    };
    const cho = (f) => new Promise((r) => { const t0 = Date.now(); (function lap() { if (f() || Date.now() - t0 > 8000) r(); else setTimeout(lap, 100); })(); });
    const range2 = () => ({ s: document.getElementById('congTacRange2Start').value, e: document.getElementById('congTacRange2End').value, an: document.getElementById('congTacRange2Wrap').classList.contains('force-hide') });
    // Phiếu công tác
    document.querySelector('[data-congtac-sched="GV0001"]').click();
    await cho(() => document.getElementById('congTacRangeModalOverlay').classList.contains('show'));
    const r2 = range2();
    document.getElementById('congTacRangeConfirmBtn').click();
    await cho(() => files.length >= 1);
    // Lịch giảng dạy (nút PDF của giáo viên)
    document.querySelector('[data-pdf-sched="GV0001"]').click();
    await cho(() => files.length >= 2);
    window.jspdf.jsPDF = Goc;
    return { r2, files, weeks: [...document.getElementById('weekSelect').options].map((o) => o.value) };
  });
  const phieu = gop.files[0] ? gop.files[0].text.join('\n') : '', lich = gop.files[1] ? gop.files[1].text.join('\n') : '';
  const ngay = (phieu.match(/ngày \d+ tháng 12 năm \d{4}/g) || []).filter((x, i, a) => a.indexOf(x) === i);
  check('Phiếu công tác tuần 21.12: hộp ngày gợi ý gộp thêm 28–31/12/2026', !gop.r2.an && gop.r2.s === '2026-12-28' && gop.r2.e === '2026-12-31', gop.r2);
  check('Phiếu công tác: 1 file gộp cả 2 tuần, các ngày 28–31 tháng 12 ghi năm 2026 (không còn 2027)',
    gop.files.length >= 1 && ['28', '29', '30', '31'].every((d) => phieu.includes(`ngày ${d} tháng 12 năm 2026`)) && phieu.includes('ngày 21 tháng 12 năm 2026') && !/tháng 12 năm 2027/.test(phieu), ngay); /* ngày ký là ngày xuất file nên sang năm 2027 vẫn có chữ "năm 2027": chỉ xét tháng 12 */
  check('Phiếu công tác: liệt kê đủ 2 trường của 2 tuần', phieu.includes(PP2) && phieu.includes(MKH), phieu.slice(0, 400));
  check('Lịch giảng dạy: 1 file có thêm trang minh chứng tuần 28.12 - 31.12.2026', gop.files.length >= 2 && /28\.12 - 31\.12\.2026/.test(lich), lich.slice(0, 300));
  check('Ô chọn tuần: tuần 28.12 lưu 2 mã chỉ hiện 1 dòng, ngay sau tuần 21.12', gop.weeks.join() === '2026-12-21,' + WK2_DUNG, gop.weeks);

  // 8. Soát trước khi xuất: buổi Dạy chính chưa ghi trường → hộp báo; "Quay lại sửa" không xuất, "Vẫn xuất PDF" thì xuất
  const soat = await p.evaluate(async () => {
    const S = window.EduTeachingScheduleState, Goc = window.jspdf.jsPDF, files = [];
    window.jspdf.jsPDF = function (...a) { const d = new Goc(...a); d.save = (name) => { files.push(name); return d; }; return d; };
    const cho = (f) => new Promise((r) => { const t0 = Date.now(); (function lap() { if (f() || Date.now() - t0 > 8000) r(); else setTimeout(lap, 100); })(); });
    const ov = document.getElementById('exportCheckModalOverlay');
    const sess = S.schedulesByTeacher.GV0001.days['3'].morning, cu = sess.location;
    sess.location = '';
    document.querySelector('[data-pdf-sched="GV0001"]').click();
    await cho(() => ov.classList.contains('show'));
    const r = { hien: ov.classList.contains('show'), chu: document.getElementById('exportCheckList').innerText };
    document.getElementById('exportCheckBackBtn').click();
    await new Promise((x) => setTimeout(x, 500));
    r.sauQuayLai = files.length;
    document.querySelector('[data-pdf-sched="GV0001"]').click();
    await cho(() => ov.classList.contains('show'));
    document.getElementById('exportCheckGoBtn').click();
    await cho(() => files.length >= 1);
    r.sauVanXuat = files.length;
    sess.location = cu;
    window.jspdf.jsPDF = Goc;
    return r;
  });
  check('Soát trước khi xuất: báo "Thứ 3 22/12, sáng: Dạy chính chưa ghi trường"', soat.hien && /Thứ 3 22\/12, sáng: Dạy chính chưa ghi trường/.test(soat.chu), soat);
  check('Soát trước khi xuất: Quay lại sửa thì không xuất, Vẫn xuất PDF thì xuất 1 file', soat.sauQuayLai === 0 && soat.sauVanXuat === 1, soat);

  // 9. Nhắc tuần mới: tuần này chưa tạo → nút Tạo tuần này điền sẵn ngày + chép từ tuần liền trước; GV chưa nhập lịch → nêu tên
  const nhac = await p.evaluate(async () => {
    const M = window.EduModels.TeachingSchedule, S = window.EduTeachingScheduleState;
    const goc = M.todayWeekKey, box = document.getElementById('weekAlert');
    const ve = () => { document.getElementById('onlyMissingChk').dispatchEvent(new Event('change')); return new Promise((r) => setTimeout(r, 300)); };
    const r0 = window.__reads.length;
    M.todayWeekKey = () => '2027-01-04'; await ve();
    const r = { tuanMoi: box.classList.contains('force-hide') ? '' : box.innerText };
    const nut = box.querySelector('[data-wa="create"]');
    if (nut) nut.click();
    r.ngay = document.getElementById('f-week-date').value; r.chep = document.getElementById('f-week-clone').value;
    document.getElementById('newWeekCancelBtn').click();
    M.todayWeekKey = () => '2026-12-21';
    S.teachers.push({ id: 'GV0002', code: 'GV0002', name: 'Lê Văn Mẫu', active: true }); await ve();
    r.thieu = box.classList.contains('force-hide') ? '' : box.innerText;
    const an = box.querySelector('[data-wa="hide"]'); if (an) an.click();
    r.anDi = box.classList.contains('force-hide');
    S.teachers.pop(); M.todayWeekKey = goc; await ve();
    r.docThem = window.__reads.length - r0;
    return r;
  });
  check('Nhắc tuần mới: "Tuần 4.1 - 9.1.2027 chưa được tạo", Tạo tuần này điền 2027-01-04, chép từ tuần 28.12', /4\.1 - 9\.1\.2027 chưa được tạo/.test(nhac.tuanMoi) && nhac.ngay === '2027-01-04' && nhac.chep === WK2_DUNG, nhac);
  check('Nhắc tuần mới: nêu tên GV chưa nhập lịch, bấm ✕ thì ẩn, 0 lượt đọc thêm', /1 giáo viên chưa có lịch tuần này: Lê Văn Mẫu/.test(nhac.thieu) && nhac.anDi && nhac.docThem === 0, nhac);

  // Công tác phí theo tháng: tuần lưu sai năm thuộc Tháng 12/2026, không sinh "Tháng 12/2027" giả
  const thang = await p.evaluate(async () => {
    document.querySelector('.tab-btn[data-tab="travel"]').click();
    await new Promise((r) => setTimeout(r, 900));
    return [...document.querySelectorAll('#travelMonthSelect option')].map((o) => o.textContent);
  });
  check('Công tác phí: chọn tháng có Tháng 12/2026, không có Tháng 12/2027 (tuần 28.12 lưu sai năm)', thang.includes('Tháng 12/2026') && !thang.some((t) => /2027/.test(t)), thang);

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
    if (u === base + 'js/backend-config.js') return void epFirestore(r, u);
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
  check('Giáo viên: chỉ có Dạy thay và "Nhập lịch của tôi từ Excel" (không menu 1 mục, không Xuất PDF / Tuần mới)', tv.menus === 0 && tv.btns.join() === 'Dạy thay,Nhập lịch của tôi từ Excel', tv);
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

  // 10. Điện thoại: mở sẵn "Theo ngày" — chọn Thứ 3 thấy lớp + trường, không kéo ngang, chữ ≥ 14px
  const d = await page({ width: 390, height: 844 });
  await d.setBypassServiceWorker(true);
  await d.setRequestInterception(true);
  d.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    const u = r.url();
    if (/gstatic\.com\/firebasejs\/.*firebase-app-compat/.test(u)) return r.respond({ status: 200, contentType: 'text/javascript', body: FAKE_SDK });
    if (/gstatic\.com\/firebasejs\//.test(u)) return r.respond({ status: 200, contentType: 'text/javascript', body: '' });
    if (u === base + 'js/auth.js') return r.respond({ status: 200, contentType: 'text/javascript', body: AUTH.replace("role: 'admin'", "role: 'teacher'") });
    if (u === base + 'js/backend-config.js') return void epFirestore(r, u);
    if (!u.startsWith(base)) return r.abort();
    r.continue();
  });
  await d.goto(base + 'teaching-schedule.html', { waitUntil: 'networkidle0' });
  await sleep(1200);
  const dv = await d.evaluate(async () => {
    const s = document.getElementById('weekSelect');
    if (s.value !== '2026-12-21') { if (![...s.options].some((o) => o.value === '2026-12-21')) s.add(new Option('21.12', '2026-12-21')); s.value = '2026-12-21'; s.dispatchEvent(new Event('change')); }
    await new Promise((r) => setTimeout(r, 900));
    const wrap = document.getElementById('weeklyDayWrap');
    const tab = document.querySelector('#dayTabs [data-day="3"]'); if (tab) tab.click();
    await new Promise((r) => setTimeout(r, 300));
    const nho = [...wrap.querySelectorAll('*')].filter((el) => el.offsetParent !== null && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
      .map((el) => [el.textContent.trim().slice(0, 20), parseFloat(getComputedStyle(el).fontSize)]).filter((x) => x[1] < 14);
    return { mode: document.querySelector('#viewToggle .active') && document.querySelector('#viewToggle .active').dataset.view,
      hien: !wrap.classList.contains('force-hide'), tabs: document.querySelectorAll('#dayTabs .dv-tab').length,
      the: document.getElementById('dayList').innerText, tran: document.documentElement.scrollWidth - window.innerWidth, nho };
  });
  check('Điện thoại: mở sẵn "Theo ngày", đủ 6 nút Thứ 2–7', dv.mode === 'day' && dv.hien && dv.tabs === 6, dv);
  check('Điện thoại: Thứ 3 thấy lớp 4.4 và trường TiH Phong Phú 2, có nút Sửa', /Lớp 4\.4/.test(dv.the) && dv.the.includes(PP2) && /Sửa/.test(dv.the), dv.the);
  check('Điện thoại: không kéo ngang, chữ "Theo ngày" ≥ 14px', dv.tran <= 1 && !dv.nho.length, { tran: dv.tran, nho: dv.nho });
  await shot(d, 'lich-theo-ngay-dien-thoai.png');
  check('Lịch giảng dạy (điện thoại): không lỗi JS', !d.errors.length, d.errors);
  await d.closeAll();
}
