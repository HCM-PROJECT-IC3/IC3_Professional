// Sổ đầu bài ↔ Điểm danh của Điều phối: thẻ tiết chưa ghi cho biết lớp đã điểm danh ở sổ lớp chưa (js/so-dau-bai/sdb-app.js, attBadge).
import { gotoSettled, stubAuth } from './_helpers.mjs';

const TEACHER = { uid: 'u1', role: 'teacher', approved: true, name: 'Cô Thử Nghiệm', schools: ['TH Thử Nghiệm'] };

export default async function (ctx) {
  const { base, page, check, sleep } = ctx;
  await diemDanh(ctx);
  // Gọi tên học sinh: chỉ giáo viên/admin (auth-guard) — chưa đăng nhập / học sinh thì trang bị khoá, giáo viên mở được
  for (const [ai, prof] of [['chưa đăng nhập', null], ['học sinh', { uid: 's1', role: 'student', approved: true, name: 'HS' }], ['giáo viên', TEACHER]]) {
    const q = await page({ width: 1366, height: 800 });
    await stubAuth(q, base, prof);
    await gotoSettled(q, base + 'goi-ten.html');
    await sleep(2200);
    const r = await q.evaluate(() => ({ khoa: document.documentElement.classList.contains('edu-guard-locked') || !!document.getElementById('edu-guard-overlay') || /login\.html/.test(location.href) }));
    check(`Gọi tên học sinh — ${ai}: ${prof && prof.role === 'teacher' ? 'vào được' : 'bị chặn'}`, prof && prof.role === 'teacher' ? !r.khoa : r.khoa, r);
    await q.close();
  }
  const p = await page({ width: 1366, height: 800 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await stubAuth(p, base, TEACHER);
  await gotoSettled(p, base + 'so-dau-bai.html');
  // Sổ có 1 tiết hôm nay của lớp 3A1 (TKB), chưa điểm danh ở sổ lớp
  const dow = await p.evaluate(() => { const d = new Date().getDay(); return d === 0 ? 8 : d + 1; });
  await p.evaluate((dw) => {
    const book = { v: 1, settings: { ubnd: '', school: 'TH Thử Nghiệm', year: '2026-2027', reportTitle: 'BẢNG THEO DÕI', teacher: 'Cô Thử Nghiệm', toTruong: '', pht: '', week1: '2026-09-07', periods: { 'Sáng': 5, 'Chiều': 4 }, days: [2, 3, 4, 5, 6], absentAlert: 3 },
      programs: [{ id: 'QT', name: 'Tin học quốc tế' }], classes: ['3A1'], students: { '3A1': [{ name: 'Học sinh An' }, { name: 'Học sinh Bình' }] }, srcSchool: {}, ppct: {},
      tkb: [{ dow: dw, buoi: 'Sáng', tiet: 1, cls: '3A1', prog: 'QT' }], entries: [] };
    localStorage.setItem('sodaubai_v1', JSON.stringify(book));
    localStorage.setItem('sodaubai_ui', JSON.stringify({ view: 'home' }));
  }, dow);
  await p.reload({ waitUntil: 'networkidle0' });
  await sleep(2400); // auth-guard hoãn 1,5 giây khi tải lại dồn dập
  const r = await p.evaluate(() => { const a = document.querySelector('.lesson.todo .att-go'); return { the: document.querySelectorAll('.lesson.todo').length, tag: a ? a.innerText : '', href: a ? a.getAttribute('href') : '' }; });
  const cuoiTuan = dow > 6;
  check('thẻ tiết chưa ghi: nhãn "Chưa điểm danh" dẫn tới trang Điểm danh khi sổ lớp chưa có buổi', cuoiTuan || (r.the >= 1 && /Chưa điểm danh/.test(r.tag) && r.href === 'diem-danh.html'), r);
  // 1 trang: bấm "Chưa điểm danh" → mục Lịch dạy & điểm danh mở ngay trong Sổ đầu bài (khung nhúng, không tab mới)
  if (!cuoiTuan) {
    await p.evaluate(() => document.querySelector('.lesson.todo .att-go').click());
    await sleep(3500);
    const g = await p.evaluate(() => {
      const f = document.querySelector('#ddHost iframe'), d = f && f.contentDocument;
      return { url: location.pathname, view: !document.querySelector('#ddHost').hidden, main: document.querySelector('#view').hidden, src: f ? f.getAttribute('src') : '',
        topbar: d ? getComputedStyle(d.querySelector('.topbar')).display : '', tabs: d ? !!d.querySelector('#ddTabs') : false, nav: document.querySelector('#nav [data-v="dd"]')?.classList.contains('on'),
        // Gộp: Hôm nay + Cài đặt dùng của sổ (khung ẩn bản riêng); nhãn "Chưa điểm danh" mở thẳng thẻ lớp
        dupToday: d ? getComputedStyle(d.querySelector('#ddToday > section[aria-label="Hôm nay"]')).display : '', dupSetup: d ? getComputedStyle(d.querySelector('#ddTabs [data-tab="setup"]')).display : '',
        tab: d ? d.querySelector('#ddTabs .is-on')?.dataset.tab : '' };
    });
    check('Gộp trong Sổ đầu bài: khung điểm danh không lặp "Hôm nay" và "Cài đặt"; "Chưa điểm danh" mở thẳng lớp', g.dupToday === 'none' && g.dupSetup === 'none' && /^(class|classes|setup)$/.test(g.tab || ''), g);
    await ctx.shot(p, 'mot-trang.png', { fullPage: false });
    check('1 trang: "Chưa điểm danh" mở mục Lịch dạy & điểm danh ngay trong Sổ đầu bài (khung nhúng, ẩn thanh trên)', /so-dau-bai/.test(g.url) && g.view && g.main && g.src === 'diem-danh.html?embed=1' && g.topbar === 'none' && g.tabs && g.nav, g);
    // Từ khung điểm danh nhờ mở Sổ đầu bài → chuyển ngay sang mục Hôm nay của sổ, vẫn 1 trang
    await p.evaluate(() => document.querySelector('#ddHost iframe').contentWindow.parent.postMessage({ type: 'sdb-open', url: 'so-dau-bai.html' }, location.origin));
    await sleep(600);
    const b = await p.evaluate(() => ({ view: !document.querySelector('#view').hidden, dd: document.querySelector('#ddHost').hidden, frame: !!document.querySelector('#ddHost iframe') }));
    check('1 trang: khung điểm danh nhờ mở Sổ đầu bài → về mục sổ, khung giữ lại (không tải lại)', b.view && b.dd && b.frame, b);
    await p.evaluate(() => localStorage.setItem('sodaubai_ui', JSON.stringify({ view: 'home' })));
  }
  // Điều phối đã điểm danh hôm nay: 1 bạn vắng → nhãn đổi thành "Đã điểm danh · vắng 1"
  await p.evaluate(() => {
    const d = new Date(), ngay = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0');
    const rows = [['TRƯỜNG', 'TH Thử Nghiệm', '', '', '', ''], ['LỚP:', '3A1', '', '', '', ''], ['MÃ SỐ HS', 'HỌ & TÊN', 'NGÀY SINH', '', 'TIẾT', '1'],
      ['', '', '', '', 'NGÀY', ngay], ['', '', '', '', 'BÀI DẠY', 'Bài 1'], ['', '', '', '', 'ĐÃ HOÀN THÀNH', 'TRUE'],
      ['HS01', 'Học sinh An', '', '', '', 'v'], ['HS02', 'Học sinh Bình', '', '', '', 'x']];
    const csv = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
    localStorage.setItem('eduquiz_solop_v1', JSON.stringify({ cache: { 'sheet1|9': { at: Date.now(), csv } } }));
  });
  await p.reload({ waitUntil: 'networkidle0' });
  await sleep(2400);
  const r2 = await p.evaluate(() => ({ tag: document.querySelector('.lesson.todo .tag.ok')?.innerText || '', chua: !!document.querySelector('.lesson.todo .att-go') }));
  check('sổ lớp có điểm danh hôm nay: thẻ tiết hiện "Đã điểm danh · vắng 1", hết nhãn "Chưa điểm danh"', cuoiTuan || (/Đã điểm danh · vắng 1/.test(r2.tag) && !r2.chua), r2);
  // Đường ?auto=1 (nút "Ghi sổ tự động" bên Điểm danh): mở trang là tự ghi, không cần bấm gì thêm
  await p.goto(base + 'so-dau-bai.html?auto=1', { waitUntil: 'networkidle0' });
  await sleep(3000);
  const viaUrl = await p.evaluate(() => { const b = JSON.parse(localStorage.getItem('sodaubai_v1')), e = (b.entries || []).filter((x) => x.auto); return { n: e.length, cmt: e.every((x) => x.uu && x.hc), uu: e.map((x) => x.uu) }; });
  check('Mở ?auto=1: tiết đã điểm danh được ghi luôn (vắng, bài, nhận xét ngắn)', cuoiTuan || (viaUrl.n === 1 && viaUrl.cmt && viaUrl.uu.every((t) => t.length < 160)), viaUrl);
  await p.evaluate(() => { const b = JSON.parse(localStorage.getItem('sodaubai_v1')); b.entries = b.entries.filter((x) => !x.auto); localStorage.setItem('sodaubai_v1', JSON.stringify(b)); });
  await p.reload({ waitUntil: 'networkidle0' });
  await sleep(2000);
  // Ghi tự động: 1 lần bấm → tiết đã có điểm danh thành tiết đã ghi (vắng từ sổ lớp, bài, nhận xét), đánh dấu để xem lại
  const au = await p.evaluate(async () => {
    const btn = document.querySelector('#hAuto'); if (!btn) return { loi: 'không có nút Ghi tự động', html: document.querySelector('#view')?.innerText.slice(0, 300) };
    const chu = btn.innerText; btn.click();
    await new Promise((r) => setTimeout(r, 500));
    const b = JSON.parse(localStorage.getItem('sodaubai_v1')), e = (b.entries || [])[0] || {};
    return { chu, n: (b.entries || []).length, auto: e.auto, lesson: !!e.lesson, absent: (e.absent || []).map((a) => a.name), cmt: !!(e.uu && e.hc), review: document.querySelector('#reviewBox')?.innerText.slice(0, 120) || '' };
  });
  check('Ghi tự động: 1 lần bấm ghi tiết đã điểm danh (vắng từ sổ lớp, bài, nhận xét), có dấu "chưa xem lại"', cuoiTuan || (au.n === 1 && au.auto === true && au.lesson && au.absent.length === 1 && au.cmt && /chưa xem lại/.test(au.review)), au);
  const xn = await p.evaluate(async () => { document.querySelector('#rvOk')?.click(); await new Promise((r) => setTimeout(r, 400)); const e = (JSON.parse(localStorage.getItem('sodaubai_v1')).entries || [])[0] || {}; return { auto: e.auto, con: !!document.querySelector('#hAuto') }; });
  check('Xác nhận đã xem: bỏ dấu tự động; ghi rồi thì hết nút Ghi tự động', cuoiTuan || (!xn.auto && !xn.con), xn);
  // Đổi sang TKB mới "từ tuần hiện tại": tuần trước vẫn giữ TKB cũ, tuần này theo TKB mới
  await p.evaluate(() => localStorage.setItem('sodaubai_ui', JSON.stringify({ view: 'tkb' })));
  // Bảng TKB chỉ có thứ 2–6: chạy bài kiểm tra vào cuối tuần thì dời tiết về thứ 2 để có ô mà sửa
  if (cuoiTuan) await p.evaluate(() => { const b = JSON.parse(localStorage.getItem('sodaubai_v1')); b.tkb.forEach((t) => { t.dow = 2; }); localStorage.setItem('sodaubai_v1', JSON.stringify(b)); });
  await p.reload({ waitUntil: 'networkidle0' });
  await sleep(2400);
  const doi = await p.evaluate(async () => {
    const o = (sel) => document.querySelector(sel);
    const wk = Math.floor(Math.round((new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) - new Date(2026, 8, 7)) / 864e5) / 7) + 1;
    const cell = [...document.querySelectorAll('.tkb input')].find((i) => /3A1/i.test(i.value));
    if (!cell) return { loi: 'không thấy ô 3A1' };
    cell.value = '3A2'; cell.dispatchEvent(new Event('input', { bubbles: true }));
    o('#tFrom').value = String(wk); o('#tFrom').dispatchEvent(new Event('input', { bubbles: true }));
    o('#tSave').click();
    await new Promise((r) => setTimeout(r, 400));
    const b = JSON.parse(localStorage.getItem('sodaubai_v1'));
    return { wk, from: b.tkbFrom, old: (b.tkbOld || []).map((v) => [v.from, v.to, v.tkb.filter((t) => t.cls).map((t) => t.cls).join()]), nay: b.tkb.filter((t) => t.cls).map((t) => t.cls).join() };
  });
  check('đổi TKB "áp dụng từ tuần N": TKB cũ giữ cho tuần 1…N-1, TKB mới từ tuần N', !doi.loi && doi.from === doi.wk && doi.nay === '3.2' && JSON.stringify(doi.old) === JSON.stringify([[1, doi.wk - 1, '3A1']]), doi);
  // Rà soát nhận xét: tiết đã ghi thiếu Hạn chế hiện ở khung "Nhận xét cần xem lại"
  const rv = await p.evaluate(async () => {
    const b = JSON.parse(localStorage.getItem('sodaubai_v1')), d = new Date(), iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    b.entries = [{ id: 'e1', date: iso, cls: '3.2', prog: 'QT', buoi: 'Sáng', tiet: 1, ppct: '1', lesson: 'Bài 1', absent: [], uu: 'Các em tập trung.', hc: '', teacher: 'Cô Thử Nghiệm', note: '' }];
    localStorage.setItem('sodaubai_v1', JSON.stringify(b)); localStorage.setItem('sodaubai_ui', JSON.stringify({ view: 'home' }));
    return iso;
  });
  await p.reload({ waitUntil: 'networkidle0' }); await sleep(2400);
  const rv2 = await p.evaluate(() => ({ chu: document.querySelector('#reviewBox')?.innerText || '', nut: !!document.querySelector('#reviewBox [data-ci]') }));
  check('nhận xét thiếu Hạn chế → khung "Nhận xét cần xem lại" có nút Sửa', cuoiTuan || (/thiếu Hạn chế/.test(rv2.chu) && rv2.nut), rv2);
  // Lịch giảng dạy (bản trên máy) khác TKB của sổ → 1 chạm cập nhật TKB sổ theo lịch, tuần trước giữ nguyên; 0 lượt Firestore
  await p.evaluate(() => {
    const d = new Date(), mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    const wk = `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(mon.getDate()).padStart(2, '0')}`;
    const days = { '3': { morning: [], afternoon: [{ maLop: '' }, { maLop: '' }, { maLop: '3.4', truong: 'TH Thử Nghiệm' }] }, '5': { morning: [{ maLop: '3/1', truong: '' }], afternoon: [] } };
    localStorage.setItem('eduquiz_tkb_v2', JSON.stringify({ t: { at: Date.now(), map: { 'co thu nghiem': 'GV09' } }, w: { ['GV09__' + wk]: { at: Date.now(), days } }, l: {}, p: {}, e: {} }));
    localStorage.setItem('sodaubai_ui', JSON.stringify({ view: 'home' }));
  });
  await p.reload({ waitUntil: 'networkidle0' }); await sleep(2400);
  const dong = await p.evaluate(async () => {
    const strip = document.querySelector('#lgdUse')?.closest('section')?.innerText || '';
    document.querySelector('#lgdUse')?.click();
    await new Promise((r) => setTimeout(r, 400));
    const b = JSON.parse(localStorage.getItem('sodaubai_v1'));
    return { strip, tkb: b.tkb.filter((t) => t.cls).map((t) => `${t.dow}${t.buoi}${t.tiet}:${t.cls}`).sort().join(), old: (b.tkbOld || []).length, con: !!document.querySelector('#lgdUse') };
  });
  check('TKB của sổ khác Lịch giảng dạy → nút cập nhật 1 chạm (đúng thứ, buổi, tiết; tuần trước giữ TKB cũ)', /khác Lịch giảng dạy/.test(dong.strip) && dong.tkb === '3Chiều3:3.4,5Sáng1:3.1' && dong.old >= 1 && !dong.con, dong);
  // Cài đặt 1 chỗ: Cài đặt của sổ có phần "Sổ lớp của Điều phối" → mở đúng thẻ cài đặt sổ lớp trong khung
  await p.evaluate(() => localStorage.setItem('sodaubai_ui', JSON.stringify({ view: 'settings' })));
  await p.reload({ waitUntil: 'networkidle0' }); await sleep(2400);
  const cd = await p.evaluate(async () => {
    const panel = !!document.querySelector('#sDdSetup');
    document.querySelector('#sDdSetup')?.click();
    await new Promise((r) => setTimeout(r, 3500));
    const d = document.querySelector('#ddHost iframe')?.contentDocument;
    return { panel, tab: d ? d.querySelector('#ddTabs .is-on')?.dataset.tab : '', setup: d ? !d.querySelector('#ddPanelSetup').hidden : false };
  });
  check('Cài đặt của sổ có "Sổ lớp của Điều phối" → mở thẳng cài đặt sổ lớp (không còn 2 chỗ Cài đặt)', cd.panel && cd.tab === 'setup' && cd.setup, cd);
  check('Sổ đầu bài: không lỗi JS', !errs.length, errs);
  // Menu trang quản lý gọn: mỗi việc 1 mục (Soạn đề trong Bộ đề; 3 trang kết quả → "Kết quả"; Sổ đầu bài gồm điểm danh)
  for (const role of ['teacher', 'admin']) {
    const q = await page({ width: 1366, height: 800 });
    await stubAuth(q, base, Object.assign({}, TEACHER, { role }));
    await gotoSettled(q, base + 'ic3-dashboard.html');
    await sleep(1500);
    const nav = await q.evaluate(() => [...document.querySelectorAll('.sidebar-nav .nav-item')].filter((e) => e.style.display !== 'none' && getComputedStyle(e).display !== 'none').map((e) => e.innerText.trim()));
    const n = (t) => nav.filter((x) => x === t).length;
    check(`Menu (${role}): không trùng — 1 "Kết quả", 1 "Sổ đầu bài & điểm danh", không còn Soạn đề / Gom kết quả / Lịch dạy & điểm danh riêng`,
      n('Kết quả') === 1 && n('Sổ đầu bài & điểm danh') === 1 && !n('Soạn đề') && !n('Gom kết quả') && !n('Lịch dạy & điểm danh') && !n('Báo cáo kết quả') && !n('Kết quả lớp của tôi'), nav);
    await q.close();
  }
}

/** Điểm danh ↔ Sổ đầu bài: lịch dạy lấy buổi/tiết từ TKB trong Sổ đầu bài, không đọc Lịch giảng dạy ở Firestore. */
export async function diemDanh({ base, page, check, sleep, shot }) {
  const p = await page({ width: 1366, height: 900 });
  const errs = [], fb = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('request', (r) => { if (/firestore\.googleapis|firebaseio|identitytoolkit/.test(r.url())) fb.push(r.url().slice(0, 80)); });
  await stubAuth(p, base, { ...TEACHER, name: 'Nguyễn Hoài Bảo' });
  await gotoSettled(p, base + 'diem-danh.html?solo=1');
  const dow = await p.evaluate(() => { const d = new Date().getDay(); return d === 0 ? 8 : d + 1; });
  await p.evaluate((dw) => {
    const d = new Date(), ngay = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0');
    const hq = new Date(Date.now() - 864e5), qua = String(hq.getDate()).padStart(2, '0') + '.' + String(hq.getMonth() + 1).padStart(2, '0');
    const rows = [['TRƯỜNG', 'TH Thử Nghiệm', '', '', '', '', ''], ['LỚP:', '3A1', '', '', '', '', ''], ['MÃ SỐ HS', 'HỌ & TÊN', 'NGÀY SINH', '', 'TIẾT', '1', '2'],
      ['', '', '', '', 'NGÀY', qua, ngay], ['', '', '', '', 'BÀI DẠY', 'Bài 1', 'Bài 2'], ['', '', '', '', 'ĐÃ HOÀN THÀNH', 'TRUE', 'TRUE'], ['', '', '', '', 'TÊN GV', 'Nguyễn Hoài Bảo', 'Nguyễn Hoài Bảo'],
      ['HS01', 'Học sinh An', '', '', '', 'v', 'v'], ['HS02', 'Học sinh Bình', '', '', '', 'x', 'v']];
    const csv = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
    localStorage.setItem('eduquiz_solop_v1', JSON.stringify({ links: [{ id: 'sheet1', title: 'FORM QUẢN LÝ LỚP 3', school: 'TH Thử Nghiệm', label: 'TH Thử Nghiệm', tabs: [{ gid: '9', name: '3A1' }] }], me: 'Nguyễn Hoài Bảo', sel: 'sheet1|9', cache: { 'sheet1|9': { at: Date.now(), csv } } }));
    localStorage.setItem('sodaubai_v1', JSON.stringify({ v: 1, owner: 'u1', settings: { school: 'TH Thử Nghiệm', teacher: 'Nguyễn Hoài Bảo', week1: '2026-09-07' },
      tkb: [{ dow: dw, buoi: 'Chiều', tiet: 2, cls: '3.1', prog: 'QT' }, { dow: dw - 1, buoi: 'Chiều', tiet: 2, cls: '3.1', prog: 'QT' }], entries: [{ id: 'old1', date: '2026-09-08', cls: '3.1', prog: 'QT', buoi: 'Chiều', tiet: 2, lesson: 'Bài cũ', absent: [], uu: 'Tốt', hc: 'Không' }] }));
  }, dow);
  await p.reload({ waitUntil: 'load' });
  await sleep(2600);
  const au = await p.evaluate(() => { const a = document.getElementById('ddAutoLink'); return { hidden: !a || a.hidden, href: a ? a.getAttribute('href') : '' }; });
  check('Điểm danh: tiết hôm qua chưa ghi sổ → hiện liên kết "Ghi tự động vào Sổ đầu bài" (?auto=1)', dow <= 2 || (!au.hidden && /so-dau-bai\.html\?auto=1/.test(au.href)), au);
  // Thẻ Hôm nay: lớp đã điểm danh mà chưa ghi sổ → nút chính là "Ghi sổ tự động" (1 chạm) (không còn "Điểm danh" ngang hàng)
  const hn = await p.evaluate(() => ({ main: [...document.querySelectorAll('#ddTodayList .dd-tbtn.is-main')].map((b) => b.textContent.trim()), n: document.querySelectorAll('#ddTodayList li').length }));
  check('Hôm nay: đã điểm danh, chưa ghi sổ → nút chính là "Ghi sổ tự động" (1 chạm)', dow <= 1 || hn.n === 0 || (hn.main.length === 1 && hn.main[0] === 'Ghi sổ tự động'), hn);
  await shot(p, 'diem-danh-hom-nay.png', { fullPage: false });
  const r = await p.evaluate(() => ({ note: document.querySelector('.dd-tkb-note')?.innerText || '', chua: /Chưa xếp buổi/.test(document.body.innerText), truong: document.querySelector('#ddFSchool')?.selectedOptions[0]?.textContent || '', gio: /14:40–15:15/.test(document.body.innerText) }));
  // Chọn nguồn buổi/tiết (TKB trong Sổ đầu bài) đã có test đơn vị (sdb-sources.test.js); ở đây chỉ giữ: mở Điểm danh khi máy có sổ + TKB thì không request Firestore, không lỗi
  check('Điểm danh: lịch dạy theo TKB trong Sổ đầu bài (buổi chiều, giờ 14:40–15:15, có ghi chú nguồn), không còn "Chưa xếp buổi"', dow > 6 || (/thời khóa biểu trong Sổ đầu bài/.test(r.note) && r.gio && !r.chua), r);
  check('Điểm danh: ô Trường chọn sẵn trường của Sổ đầu bài', r.truong === 'TH Thử Nghiệm', r.truong);
  // Lịch giảng dạy (Firestore) đọc 1 lần/tuần rồi lưu trên máy → mở lại trang không đọc lại
  // Lịch giảng dạy là nguồn chính: máy đã có bản Lịch giảng dạy của tuần (lưu từ lần mở trước) → lớp xếp theo đó,
  // 0 lượt đọc Firestore. Lịch giảng dạy đặt 3.1 buổi SÁNG tiết 1 hôm nay (TKB trong sổ ghi chiều tiết 2) → trang theo Lịch giảng dạy.
  await p.evaluate(() => {
    const d = new Date(), mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    const wk = `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(mon.getDate()).padStart(2, '0')}`;
    const day = String(d.getDay() + 1), days = {};
    ['2', '3', '4', '5', '6', '7'].forEach((k) => { days[k] = { morning: Array.from({ length: 5 }, () => ({ maLop: '', truong: '' })), afternoon: Array.from({ length: 4 }, () => ({ maLop: '', truong: '' })) }; });
    if (days[day]) days[day].morning[0] = { maLop: '3.1', truong: 'TH Thử Nghiệm' };
    if (days[day]) days[day].afternoon[1] = { maLop: '6A4', truong: 'THCS Mạch Kiếm Hùng' }; // lớp trường khác, không có sổ lớp
    const pt = { morning: [{ start: '07:35', end: '08:10' }], afternoon: [{ start: '13:30', end: '14:05' }, { start: '14:20', end: '15:05' }] }; // giờ tiết riêng từng thứ
    localStorage.setItem('eduquiz_tkb_v2', JSON.stringify({ t: { at: Date.now(), map: { 'nguyen hoai bao': 'GV01', 'nguyễn hoài bảo': 'GV01' } },
      w: { ['GV01__' + wk]: { at: Date.now(), days } }, l: {}, p: { GV01: { at: Date.now(), raw: { byDay: { [day]: pt } } } }, e: {} }));
  });
  fb.length = 0;
  await p.reload({ waitUntil: 'load' });
  await sleep(3000);
  const lg = await p.evaluate(() => ({ note: document.querySelector('.dd-tkb-note')?.innerText || '', grid: document.querySelector('#ddWeekGrid')?.innerText || '', lichCol: [...document.querySelectorAll('#ddOv tbody tr')].map((tr) => [tr.cells[1]?.innerText, tr.cells[0]?.innerText, tr.cells[5]?.querySelector('b')?.innerText || '']), only: [...document.querySelectorAll('#ddWeekGrid .dd-ev.k-tkb')].map((e) => e.innerText.replace(/\s+/g, ' ')), sang: [...document.querySelectorAll('#ddWeekGrid *')].some((e) => /^Sáng$/.test(e.innerText) ) && /3A1/.test(document.querySelector('#ddWeekGrid')?.innerText || '') }));
  check('Điểm danh: lịch theo Lịch giảng dạy (nguồn chính, đè TKB trong sổ) — mở lại 0 request Firestore', dow > 6 || (/theo Lịch giảng dạy/.test(lg.note) && !fb.length), { lg, fb });
  check('Các lớp: cột Lịch + ★ Lớp của tôi theo Lịch giảng dạy', dow > 6 || lg.lichCol.some(([n, st, b]) => n === '3A1' && st === '★' && b.includes(['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][new Date().getDay()] + ' sáng')), lg.lichCol);
  check('Điểm danh: giờ theo Giờ tiết từng thứ của Lịch giảng dạy; lớp trường khác chưa có sổ vẫn hiện đúng buổi, giờ', dow > 6 || (/07:35–08:10/.test(lg.grid) && lg.only.length === 1 && /6A4/.test(lg.only[0]) && /14:20–15:05/.test(lg.only[0])), lg);
  // Thẻ Điểm danh: bản đồ vắng (bạn có vắng × tiết gần nhất) từ sổ lớp đã đọc
  await p.evaluate(() => document.querySelector('#ddTabs [data-tab="class"]').click());
  await sleep(1500);
  const bd = await p.evaluate(() => ({ dbg: [document.querySelector('#ddClass')?.value, document.querySelectorAll('#ddClass option').length, document.querySelector('#ddStats')?.hidden, (document.querySelector('#ddStatus')||{}).innerText, document.querySelector('[data-panel=class]')?.hidden], sum: document.querySelector('#ddMap summary')?.innerText || '', v: document.querySelectorAll('#ddMap td.is-v').length, hang: document.querySelectorAll('#ddMap tbody tr').length }));
  check('Điểm danh: bản đồ vắng liệt kê bạn có vắng × tiết đã điểm danh', /2 bạn × 2 tiết/.test(bd.sum) && bd.hang === 2 && bd.v === 3, bd);
  check('Điểm danh: không lỗi JS', !errs.length, errs);
  // Sổ chưa nhập TKB riêng nhưng đã "Lấy TKB của trường" → lịch vẫn theo TKB trường (lớp 3.1 chiều tiết 2, 14:40–15:15)
  await p.evaluate((dw) => {
    const b = JSON.parse(localStorage.getItem('sodaubai_v1')); b.tkb = []; localStorage.setItem('sodaubai_v1', JSON.stringify(b));
    localStorage.removeItem('eduquiz_tkb_v2'); // không có Lịch giảng dạy trên máy → dùng TKB trường
    localStorage.setItem('sodaubai_solop', JSON.stringify({ added: [], books: {}, goals: {}, schoolTkb: { school: 'TRƯỜNG TIỂU HỌC THỬ NGHIỆM', slots: { '3.1': [[dw, 'Chiều', 2], [dw - 1, 'Chiều', 2]] } } }));
  }, dow);
  await p.evaluate(() => document.querySelector('#ddTabs [data-tab="week"], #ddTabs [data-tab]')?.click());
  await p.reload({ waitUntil: 'load' });
  await sleep(2600);
  const sk = await p.evaluate(() => ({ note: document.querySelector('.dd-tkb-note')?.innerText || '', gio: /14:40–15:15/.test(document.body.innerText) }));
  check('Điểm danh: sổ chưa có TKB riêng → xếp theo TKB trường đã lấy (đúng giờ tiết)', dow > 6 || (/TKB của trường/.test(sk.note) && sk.gio), sk);
  // Bấm "Ghi sổ tự động" ở Hôm nay → mở đúng ?auto=1 (phần ghi tự động từ ?auto=1 đã có test riêng ở bộ Sổ đầu bài bên dưới)
  if (dow > 1 && hn.n) {
    const url = await p.evaluate(() => { let u = ''; window.open = (x) => { u = x; return null; }; document.querySelector('#ddTodayList [data-auto]').click(); return u; });
    check('Bấm "Ghi sổ tự động" ở Hôm nay: mở Sổ đầu bài với ?auto=1 (ghi luôn, không qua khung nhập)', url === 'so-dau-bai.html?auto=1', url);
  }

  // ── Ghi tay 1 tiết, đồng hồ trang ghim vào thứ Tư 16/12/2026 nên chạy ngày nào cũng kiểm thật: dấu "Đã ghi" tích bằng nét bút ──
  const g = await page({ width: 1366, height: 800 });
  await stubAuth(g, base, { uid: 'gv9', role: 'teacher', approved: true, name: 'Cô Thử Nghiệm', schools: ['TH Thử Nghiệm'] });
  await g.evaluateOnNewDocument(() => {
    const D = Date, lech = new D(2026, 11, 16, 9, 0, 0).getTime() - D.now();
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + lech); } static now() { return D.now() + lech; } };
  });
  await g.goto(base + 'lib/fonts/fonts.css');
  await g.evaluate(() => {
    localStorage.setItem('sodaubai_v1', JSON.stringify({ v: 1, settings: { ubnd: '', school: 'TH Thử Nghiệm', year: '2026-2027', reportTitle: '', teacher: 'Cô Thử Nghiệm', toTruong: '', pht: '', week1: '2026-09-07', periods: { 'Sáng': 5, 'Chiều': 4 }, days: [2, 3, 4, 5, 6], absentAlert: 3 },
      programs: [{ id: 'QT', name: 'Tin học quốc tế' }], classes: ['3.1', '3.2'], students: {}, srcSchool: {}, ppct: {},
      tkb: [{ dow: 4, buoi: 'Sáng', tiet: 1, cls: '3.1', prog: 'QT' }, { dow: 4, buoi: 'Sáng', tiet: 2, cls: '3.2', prog: 'QT' }], entries: [] }));
    localStorage.setItem('sodaubai_ui', JSON.stringify({ view: 'home' }));
  });
  await g.goto(base + 'so-dau-bai.html', { waitUntil: 'domcontentloaded' });
  await g.waitForSelector('.lesson.todo [data-act="write"]', { timeout: 15000 });
  const ghi = () => g.evaluate(async () => {
    document.querySelector('.lesson.todo [data-act="write"]').click();
    const o = document.querySelector('#drawer [name="lesson"]'); o.value = 'Bài thử'; o.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#dSave').click(); await Promise.resolve();
    const v = [...document.querySelectorAll('.vua-ghi')], d = v[0] && v[0].querySelector('path');
    return { daGhi: document.querySelectorAll('.done-mark').length, moi: v.length, ten: d ? getComputedStyle(d).animationName : '', du: !!d && d.getTotalLength() <= parseFloat(getComputedStyle(d).strokeDasharray) };
  });
  const b1 = await ghi();
  check('Ghi sổ: tiết vừa ghi được tích bằng nét bút, nét vẽ trọn dấu', b1.daGhi === 1 && b1.moi === 1 && b1.ten === 'net-but' && b1.du, b1);
  await sleep(250); await shot(g, 'so-net-but.png', { fullPage: false });
  await g.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const b2 = await ghi();
  check('Ghi sổ: ghi tiết thứ hai thì tiết trước không tích lại; giảm chuyển động thì tắt', b2.daGhi === 2 && b2.moi === 1 && b2.ten === 'none', b2);
  check('Ghi sổ: không lỗi JavaScript', !g.errors.length, g.errors);
  await g.closeAll();
}
