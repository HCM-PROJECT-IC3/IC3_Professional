// Lịch giảng dạy: bảng gọn, tìm người dạy thay, báo trùng lớp (js/teaching-schedule-assist.js). Firestore giả, dữ liệu bịa.
import { fakeSdk, AUTH } from './lich-giang-day.mjs';

const WK = '2026-12-21', A = 'TiH Thử Một', B = 'TiH Thử Hai';
const buoi = (type, location, periods) => ({ type, location, periods: (periods || []).concat(['', '', '', '', '']).slice(0, 5) });
const trong = () => buoi('', '');
const GV = {
  GV0001: ['Trần Thị Thử', { 2: { morning: buoi('Dạy chính', A, ['4.3', '4.3', '5.1']), afternoon: trong() }, 3: { morning: buoi('Dạy chính', B, ['2.2']), afternoon: trong() } }],
  GV0002: ['Lê Văn Mẫu', { 4: { morning: buoi('Dạy chính', A, ['1.1']), afternoon: trong() } }],
  GV0003: ['Phạm Bận', { 2: { morning: buoi('Dạy chính', A, ['3.3', '3.3']), afternoon: trong() }, 3: { morning: buoi('Dạy Trám', B, ['2/2']), afternoon: trong() } }],
  GV0004: ['Võ Chưa Nhập', null],
};
const DATA = { teaching_teachers: {}, teaching_weeks: { [WK]: { label: '21.12 - 26.12.2026' } }, teaching_schedule: {}, teaching_timetable: {} };
Object.entries(GV).forEach(([code, [name, days]]) => {
  DATA.teaching_teachers[code] = { code, name, active: true };
  if (days) DATA.teaching_schedule[`${code}__${WK}`] = { teacherCode: code, teacherName: name, weekKey: WK, weekLabel: '21.12 - 26.12.2026', days };
});

export default async function ({ base, page, check, sleep, shot }) {
  const mo = async (size, vai) => {
    const p = await page(size);
    await p.setBypassServiceWorker(true);
    await p.setRequestInterception(true);
    p.on('request', (r) => {
      if (r.isInterceptResolutionHandled()) return;
      const u = r.url(), js = (body) => r.respond({ status: 200, contentType: 'text/javascript', body });
      if (/gstatic\.com\/firebasejs\/.*firebase-app-compat/.test(u)) return js(fakeSdk(DATA));
      if (/gstatic\.com\/firebasejs\//.test(u)) return js('');
      if (u === base + 'js/auth.js') return js(AUTH.replace("role: 'admin'", `role: '${vai}'`));
      if (u === base + 'js/backend-config.js') return fetch(u).then((x) => x.text()).then((t) => js(t.replace(/(teachingStore:\s*)'\w+'/, "$1'firestore'")));
      if (!u.startsWith(base)) return r.abort();
      r.continue();
    });
    await p.goto(base + 'teaching-schedule.html', { waitUntil: 'networkidle0' });
    await p.waitForFunction(() => document.querySelector('#dashMatrixBody [data-edit-sched]'), { timeout: 20000 }).catch(() => {});
    await sleep(500);
    return p;
  };

  const p = await mo({ width: 1366, height: 768 }, 'admin');
  const gon = await p.evaluate(() => {
    const row = document.querySelector('#dashMatrixBody [data-edit-sched="GV0001"]').closest('tr');
    return { dong: document.querySelectorAll('#dashMatrixBody tr').length, o: row.querySelector('[data-day="2"]').innerText.replace(/\s+/g, ' ').trim(),
      tran: document.getElementById('dashMatrixWrap').scrollWidth - document.getElementById('dashMatrixWrap').clientWidth, thay: [...document.querySelectorAll('#dashMatrixBody [data-edit-sched]')].filter((b) => b.getBoundingClientRect().top < innerHeight).length };
  });
  check('Bảng gọn: mỗi giáo viên 2 dòng, tiết liền nhau gộp, có tên trường', gon.dong === 8 && gon.o === `T1–2 4.3 T3 5.1 ${A}`, gon);
  check('Bảng gọn 1366px: không kéo ngang', gon.tran <= 1, gon);
  await shot(p, 'lich-bang-gon.png');
  const tiet = await p.evaluate(async () => {
    document.getElementById('dashCompactChk').click(); await new Promise((r) => setTimeout(r, 100));
    const n = document.querySelectorAll('#dashMatrixBody tr').length, nho = localStorage.getItem('ts_dash_compact');
    document.getElementById('dashCompactChk').click();
    return { n, nho };
  });
  check('Bỏ tích Bảng gọn: về từng tiết, nhớ lựa chọn', tiet.n === 40 && tiet.nho === '0', tiet);
  const loc = await p.evaluate(async () => {
    const c = document.getElementById('onlyMissingChk'); c.click(); await new Promise((r) => setTimeout(r, 100));
    const t = document.getElementById('dashMatrixBody').innerText; c.click(); return t;
  });
  check('"Chỉ hiện GV chưa có lịch" có tác dụng ở Tổng quan', /Võ Chưa Nhập/.test(loc) && !/Trần Thị Thử/.test(loc), loc);

  const trung = await p.evaluate(() => { const b = document.getElementById('clashBar'); b.querySelector('details').open = true; return { hien: !b.hidden, chu: b.innerText }; });
  check('Trùng lớp: 2.2 = 2/2, nêu ngày, tiết, hai tên', trung.hien && /1 chỗ trùng/.test(trung.chu) && /Thứ 3 22\/12, sáng, tiết 1/.test(trung.chu) && /Trần Thị Thử và Phạm Bận/.test(trung.chu), trung);

  const doc0 = await p.evaluate(() => window.__reads.length);
  const thay = await p.evaluate(async () => {
    const cho = (n) => new Promise((r) => setTimeout(r, n || 80));
    document.getElementById('subBtn').click(); await cho();
    const s = document.getElementById('subFrom'), nguoi = [...s.options].map((o) => o.text);
    s.value = 'GV0001'; s.dispatchEvent(new Event('change', { bubbles: true })); await cho();
    document.querySelector('#subSessions [data-d="2"]').click(); await cho();
    const ten = () => [...document.querySelectorAll('#subList .sub-who b')].map((b) => b.textContent);
    const ca = ten();
    document.querySelectorAll('#subPeriods input')[0].click(); await cho();
    document.querySelectorAll('#subPeriods input')[1].click(); await cho();
    return { nguoi, ca, t3: ten(), chu: document.getElementById('subList').innerText };
  });
  await shot(p, 'lich-day-thay.png');
  check('Dạy thay: chỉ liệt kê người có tiết trong ô chọn', !thay.nguoi.includes('Võ Chưa Nhập') && thay.nguoi.includes('Trần Thị Thử'), thay.nguoi);
  check('Dạy thay: bỏ người bận đúng tiết, người quen trường lên trước', thay.ca.join() === 'Lê Văn Mẫu,Võ Chưa Nhập', thay.ca);
  check('Dạy thay: chỉ cần tiết 3 thì người dạy tiết 1–2 cùng trường cũng nhận được', thay.t3.includes('Phạm Bận') && /buổi này dạy tiết 1–2 ở TiH Thử Một/.test(thay.chu), thay);
  const xep = await p.evaluate(async () => {
    document.querySelector('#subList [data-set="GV0002"]').click(); await new Promise((r) => setTimeout(r, 300));
    const o = (n) => document.querySelector(`#schedGrid input.sched-period[data-day="2"][data-session="morning"][data-period-idx="${n}"]`).value;
    const r = { mo: document.getElementById('schedModalOverlay').classList.contains('show'), loai: document.querySelector('#schedGrid select.sched-type[data-day="2"][data-session="morning"]').value, tiet: [0, 1, 2].map(o), ghi: window.__writes.length };
    document.getElementById('schedModalSaveBtn').click(); await new Promise((x) => setTimeout(x, 900));
    const w = window.__writes[window.__writes.length - 1];
    return { ...r, luu: w && [w.id, w.data.days['2'].morning.periods[2], w.data.days['2'].morning.location, w.data.days['4'].morning.periods[0]], so: window.__writes.length };
  });
  check('Xếp: mở hộp sửa với bản nháp Dạy Trám, chưa ghi gì', xep.mo && xep.loai === 'Dạy Trám' && xep.tiet.join() === ',,5.1' && xep.ghi === 0, xep);
  check('Bấm Lưu: 1 lượt ghi, đủ tiết, trường, buổi khác còn nguyên', xep.so === 1 && JSON.stringify(xep.luu) === JSON.stringify([`GV0002__${WK}`, '5.1', A, '1.1']), xep);
  check('Mở Dạy thay, xem gợi ý: 0 lượt đọc (lưu mới đọc 1 lượt kiểm tra)', await p.evaluate(() => window.__reads.length) - doc0 === 1, doc0);
  check('Lịch, dạy thay (Admin): không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();

  const t = await mo({ width: 390, height: 844 }, 'teacher');
  const gv = await t.evaluate(async () => {
    document.getElementById('subBtn').click(); await new Promise((r) => setTimeout(r, 200));
    const hop = document.querySelector('#subModalOverlay .modal-box');
    const nho = [...hop.querySelectorAll('.modal-body *')].filter((el) => el.offsetParent && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((el) => [el.textContent.trim().slice(0, 20), parseFloat(getComputedStyle(el).fontSize)]).filter((x) => x[1] < 14);
    return { chon: document.getElementById('subFrom').value, chep: document.querySelectorAll('#subList [data-msg]').length, xep: document.querySelectorAll('#subList [data-set]').length, tran: document.documentElement.scrollWidth - innerWidth, nho };
  });
  await shot(t, 'lich-day-thay-dien-thoai.png');
  check('Giáo viên: chọn sẵn mình, chép được tin nhắn, không có nút Xếp cho người khác', gv.chon === 'GV0001' && gv.chep > 0 && gv.xep === 0, gv);
  check('Điện thoại: hộp Dạy thay không tràn ngang, chữ từ 14px', gv.tran <= 1 && !gv.nho.length, gv);
  check('Lịch, dạy thay (giáo viên): không lỗi JS', !t.errors.length, t.errors);
  await t.closeAll();
}
