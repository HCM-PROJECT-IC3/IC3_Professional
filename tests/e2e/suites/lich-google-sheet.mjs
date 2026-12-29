// Lịch giảng dạy lưu trên Google Sheet (teachingStore: 'sheet'): trang thật + apps/Code.gs thật, Google và Firestore giả.
// Kiểm: nút Chép báo khớp; xem thử không lưu được; bật Sheet thì mở trang, sửa, tải lại đều 0 lượt ĐỌC Firestore cho lịch,
// mỗi lần lưu đúng 1 lượt ghi dự phòng; Apps Script lỗi thì vẫn xem được lịch từ bản dự phòng.
import { createRequire } from 'node:module';
import { FAKE_SDK, AUTH } from './lich-giang-day.mjs';
const taoAppsScript = createRequire(import.meta.url)('../../../apps/__tests__/_lich-gia.js');
const LICH = /^teaching_(weeks|schedule|timetable|timetable_periods)(\/|$)/;

export default async function ({ base, page, check, sleep, shot }) {
  const gs = taoAppsScript({ u1: { role: 'admin' }, u2: { role: 'teacher', approved: true, teacherCode: 'GV0001' } });
  const loiGoi = [];
  let cheDo = 'firestore', mang = true;
  const mo = async (p, q, vai) => {
    p.removeAllListeners('request');
    p.on('request', (r) => {
      if (r.isInterceptResolutionHandled()) return;
      const u = r.url(), js = (body) => r.respond({ status: 200, contentType: 'text/javascript', body });
      if (u.startsWith('https://script.google.com/')) {
        if (!mang) return r.abort();
        const b = JSON.parse(r.postData() || '{"action":"ping"}'); /* GET = hỏi phiên bản */ if (/^teaching/.test(b.action)) loiGoi.push(b.action);
        return r.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(gs.goi(b)) });
      }
      if (/gstatic\.com\/firebasejs\/.*firebase-app-compat/.test(u)) return js(FAKE_SDK.replace('currentUser: null', `currentUser: { getIdToken: () => Promise.resolve('${gs.token(vai === 'teacher' ? 'u2' : 'u1')}') }`));
      if (/gstatic\.com\/firebasejs\//.test(u)) return js('');
      if (u === base + 'js/auth.js') return js(vai === 'teacher' ? AUTH.replace("role: 'admin'", "role: 'teacher'") : AUTH);
      if (u === base + 'js/backend-config.js') return fetch(u).then((x) => x.text()).then((t) => js(t.replace(/(teachingStore:\s*)(['"])\w+\2/, `$1'${cheDo}'`)));
      if (!u.startsWith(base)) return r.abort();
      r.continue();
    });
    await p.goto(base + 'teaching-schedule.html' + (q || ''), { waitUntil: 'networkidle0' });
    await p.waitForFunction(() => document.querySelector('#dashMatrixBody [data-edit-sched]'), { timeout: 20000 }).catch(() => {});
    await p.evaluate(() => { const s = document.getElementById('weekSelect'); if (s.value !== '2026-12-21') { s.value = '2026-12-21'; s.dispatchEvent(new Event('change')); } });
    await sleep(700);
  };
  const p = await page({ width: 1600, height: 900 });
  await p.setBypassServiceWorker(true);
  await p.setRequestInterception(true);
  const hop = []; let dongY = true;
  p.removeAllListeners('dialog');
  p.on('dialog', (d) => { hop.push(d.message()); (dongY ? d.accept() : d.dismiss()).catch(() => {}); });
  const doc = () => p.evaluate((re) => window.__reads.filter((x) => new RegExp(re).test(x)), LICH.source);

  // 1. Mặc định Firestore: không gọi kho Sheet. Admin bấm Chép → khớp hết
  await mo(p);
  check('Mặc định (firestore): không gọi kho lịch trên Sheet', loiGoi.length === 0 && (await doc()).length > 0, loiGoi);
  await p.evaluate(() => document.getElementById('copySheetBtn').click());
  await p.waitForFunction(() => !document.getElementById('copySheetBtn').disabled, { timeout: 15000 });
  await sleep(300);
  check('Chép lịch sang Google Sheet: hỏi trước, báo khớp đủ bản ghi, không ghi Firestore', hop.length === 2 && /khớp (\d+)\/\1 bản ghi/.test(hop[1]) && await p.evaluate(() => window.__writes.length === 0), hop);

  // 2. Xem thử ?lich=sheet: thấy lịch, bấm Lưu thì báo chưa lưu được
  loiGoi.length = 0;
  await mo(p, '?lich=sheet');
  const sua = (lop) => p.evaluate(async (l) => {
    document.querySelector('#dashMatrixBody [data-edit-sched="GV0001"]').click();
    await new Promise((r) => setTimeout(r, 300));
    const i = document.querySelector('#schedGrid input.sched-period[data-day="6"][data-session="morning"]');
    i.value = l; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('schedModalSaveBtn').click();
    await new Promise((r) => setTimeout(r, 1200));
    return { mo: document.getElementById('schedModalOverlay').classList.contains('show'), toast: document.getElementById('toast').textContent, bang: document.getElementById('dashMatrixBody').innerText };
  }, lop);
  const thu = await sua('9A9');
  check('Xem thử: lịch lấy từ Sheet, chưa cho lưu', /5\.3/.test(thu.bang) && /xem thử/.test(thu.toast) && !loiGoi.includes('teachingWrite') && !(await doc()).length, [thu.toast, loiGoi]);

  // 3. Bật Sheet: mở trang 0 lượt Firestore cho lịch
  cheDo = 'sheet'; hop.length = 0; loiGoi.length = 0;
  await mo(p);
  const tuan = await p.evaluate(() => [...document.getElementById('weekSelect').options].map((o) => o.value));
  check('Bật Sheet: mở trang 0 lượt đọc Firestore cho lịch, đủ 2 tuần, tuần 28.12 chỉ 1 dòng', !(await doc()).length && tuan.join() === '2026-12-21,2026-12-28', [await doc(), tuan]);
  loiGoi.length = 0;
  const l1 = await sua('9A9');
  check('Sửa + Lưu: 1 lượt đọc kiểm tra + 1 lượt ghi, bảng thấy ngay', !l1.mo && /9A9/.test(l1.bang) && loiGoi.join() === 'teachingRead,teachingWrite', [loiGoi, l1.toast]);
  const dp = await p.evaluate(() => window.__writes.map((w) => [w.col + '/' + w.id, w.data.days && w.data.days['6'].morning.periods[0]]));
  check('Lưu 1 lịch: đúng 1 lượt ghi dự phòng sang Firestore, 0 lượt đọc', JSON.stringify(dp) === '[["teaching_schedule/GV0001__2026-12-21","9A9"]]' && !(await doc()).length, dp);
  const l2 = await sua('9A8');
  check('Sửa tiếp lần 2: không báo nhầm "vừa được sửa ở máy khác"', !hop.length && /9A8/.test(l2.bang), hop);
  await shot(p, 'lich-google-sheet.png');

  // 4. Máy khác sửa xen giữa → hỏi trước khi đè; chọn Huỷ thì giữ bản kia
  await p.evaluate(() => document.querySelector('#dashMatrixBody [data-edit-sched="GV0001"]').click());
  await sleep(300);
  const ban = gs.goi({ action: 'teachingRead', idToken: gs.token('u1'), q: [{ k: 'lich', g: '2026-12-21' }] }).data.r[0][0];
  ban.days['6'].morning.periods[0] = '7B7';
  gs.goi({ action: 'teachingWrite', idToken: gs.token('u2'), w: [{ k: 'lich', id: ban.id, data: ban, merge: true }] });
  dongY = false;
  const l3 = await p.evaluate(async () => {
    const i = document.querySelector('#schedGrid input.sched-period[data-day="6"][data-session="morning"]');
    i.value = '1C1'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('schedModalSaveBtn').click(); await new Promise((r) => setTimeout(r, 1200));
    return document.getElementById('dashMatrixBody').innerText;
  });
  dongY = true;
  check('Máy khác vừa sửa: hỏi trước, Huỷ thì giữ bản kia', hop.some((x) => /sửa ở máy khác/.test(x)) && /7B7/.test(l3) && !/1C1/.test(l3), hop);

  // 5. Máy mới (chưa có bản đệm) thấy bản vừa lưu; mất mạng thì báo lỗi, không ghi Firestore
  await p.evaluate(async () => { localStorage.clear(); for (const d of await indexedDB.databases()) indexedDB.deleteDatabase(d.name); });
  await mo(p);
  check('Máy khác mở trang: thấy lịch vừa lưu trên Sheet', /7B7/.test(await p.evaluate(() => document.getElementById('dashMatrixBody').innerText)) && !(await doc()).length, await doc());
  const ghiTruoc = await p.evaluate(() => window.__writes.length);
  mang = false;
  const mat = await sua('2D2');
  check('Mất mạng khi lưu: hộp sửa còn mở (không mất phần đang gõ), không ghi sang Firestore', mat.mo && /mất kết nối/.test(mat.toast) && await p.evaluate((n) => window.__writes.length === n, ghiTruoc), mat.toast);
  await p.evaluate(async () => { localStorage.clear(); for (const d of await indexedDB.databases()) indexedDB.deleteDatabase(d.name); });
  await mo(p);
  check('Apps Script lỗi: mở trang vẫn thấy lịch từ bản dự phòng', /5\.3/.test(await p.evaluate(() => document.getElementById('dashMatrixBody').innerText)) && (await doc()).length > 0, await doc());
  mang = true;
  check('Lịch trên Sheet (Admin): không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();

  // 6. Giáo viên: không thấy nút chép, lưu được lịch của mình
  const t = await page({ width: 1600, height: 900 });
  await t.setBypassServiceWorker(true); await t.setRequestInterception(true);
  await mo(t, '', 'teacher');
  const gv = await t.evaluate(async () => {
    const nut = document.getElementById('copySheetBtn');
    document.querySelector('#dashMatrixBody [data-edit-sched="GV0001"]').click(); await new Promise((r) => setTimeout(r, 300));
    const i = document.querySelector('#schedGrid input.sched-period[data-day="6"][data-session="morning"]');
    i.value = '8C8'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('schedModalSaveBtn').click(); await new Promise((r) => setTimeout(r, 1200));
    return { nut: !!nut && nut.offsetParent !== null, bang: document.getElementById('dashMatrixBody').innerText, toast: document.getElementById('toast').textContent };
  });
  check('Giáo viên: không có nút chép, tự lưu được lịch của mình', !gv.nut && /8C8/.test(gv.bang) && /Đã lưu/.test(gv.toast), [gv.nut, gv.toast]);
  check('Lịch trên Sheet (giáo viên): không lỗi JS', !t.errors.length, t.errors);
  await t.closeAll();
}
