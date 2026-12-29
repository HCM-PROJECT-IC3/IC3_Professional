// Lịch giảng dạy: web tự kiểm tra file Excel trên SharePoint (js/teaching-schedule-excel-sync.js). Trang thật + sharepoint-sync.js thật +
// apps/Code.gs thật; Microsoft (MSAL, Graph), Google, Firestore giả; file .xlsx dựng thật rồi trang tự đọc.
// Kiểm: chưa đăng nhập thì không tự mở cửa sổ; có bản mới thì báo đúng số buổi; xem, cập nhật; web sửa thì giữ; 0 lượt đọc Firestore cho lịch.
import { createRequire } from 'node:module';
import { FAKE_SDK, AUTH } from './lich-giang-day.mjs';
const req = createRequire(import.meta.url);
const taoAppsScript = req('../../../apps/__tests__/_lich-gia.js'), XLSX = req('../../../js/vendor/xlsx.full.min.js');
const LICH = /^teaching_(weeks|schedule|timetable|timetable_periods)(\/|$)/;
const MSAL = `window.msal = { CacheLookupPolicy: { AccessTokenAndRefreshToken: 2 }, PublicClientApplication: function (c) { window.__msal = { cache: c.cache.cacheLocation, popup: 0 };
  this.initialize = async () => {}; this.getAllAccounts = () => (localStorage.getItem('gia_ms') ? [{ username: 'thu' }] : []);
  this.acquireTokenSilent = async () => ({ accessToken: 'TOKEN' }); this.loginPopup = async () => { window.__msal.popup++; localStorage.setItem('gia_ms', '1'); return { account: {} }; }; } };`;

/** File Excel đúng mẫu: nhãn ở cột BUỔI, 14 dòng/giáo viên, Thứ 2 = cột G, mỗi thứ 2 cột. */
function taoExcel(days) {
  const rows = [['', 'Tuần 21.12 - 26.12.2026'], ['MÃ NV', 'GVTH', 'SĐT', 'ĐỊA CHỈ', 'BUỔI', 'TIẾT']];
  ['morning', 'afternoon'].forEach((s, b) => {
    const dong = [['Chọn loại hình phụ trách', ''], ['Địa điểm giảng dạy', ''], [b ? 'CHIỀU' : 'SÁNG', 1], ['', 2], ['', 3], ['', 4], ['', 5]]
      .map((x, i) => [i || b ? '' : 'GV0001', i || b ? '' : 'Trần Thị Thử', '', '', x[0], x[1]]);
    [2, 3, 4, 5, 6, 7].forEach((d) => {
      const v = days[d][s], c = 6 + (d - 2) * 2;
      dong[0][c] = v.type; dong[1][c] = v.location;
      for (let i = 0; i < 5; i++) dong[2 + i][c] = v.periods[i] || '';
    });
    rows.push(...dong);
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), '21.12-26.12.2026');
  return Buffer.from(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
}

export default async function ({ base, page, check, sleep, shot }) {
  const gs = taoAppsScript({ u1: { role: 'admin' }, u2: { role: 'teacher', approved: true, teacherCode: 'GV0001' } });
  const goi = [], graph = [];
  let excel = null, tag = 'ban-1';
  const mo = async (p, vai) => {
    p.removeAllListeners('request');
    p.on('request', (r) => {
      if (r.isInterceptResolutionHandled()) return;
      const u = r.url(), js = (body) => r.respond({ status: 200, contentType: 'text/javascript', body });
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (u.startsWith('https://graph.microsoft.com/')) {
        if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors });
        const tai = /\/content$/.test(u);
        graph.push(tai ? 'tải' : 'hỏi');
        return tai ? r.respond({ status: 200, headers: cors, contentType: 'application/octet-stream', body: excel })
          : r.respond({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ cTag: tag, lastModifiedDateTime: '2026-12-29T03:52:00Z' }) });
      }
      if (u.startsWith('https://script.google.com/')) {
        const b = JSON.parse(r.postData() || '{"action":"ping"}'); if (/^teaching/.test(b.action)) goi.push(b.action);
        return r.respond({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(gs.goi(b)) });
      }
      if (/firebase-app-compat/.test(u)) return js(FAKE_SDK.replace('currentUser: null', `currentUser: { getIdToken: () => Promise.resolve('${gs.token(vai === 'teacher' ? 'u2' : 'u1')}') }`));
      if (/gstatic\.com\/firebasejs\//.test(u)) return js('');
      if (u === base + 'js/auth.js') return js(vai === 'teacher' ? AUTH.replace("role: 'admin'", "role: 'teacher'") : AUTH);
      if (u === base + 'js/vendor/msal-browser.min.js') return js(MSAL);
      if (u === base + 'js/models/teaching-schedule.model.js') return fetch(u).then((x) => x.text()).then((t) => js(t + "\nwindow.EduModels.TeachingSchedule.todayWeekKey = () => '2026-12-21';"));
      if (!u.startsWith(base)) return r.abort();
      r.continue();
    });
    await p.goto(base + 'teaching-schedule.html', { waitUntil: 'networkidle0' });
    await p.waitForFunction(() => document.querySelector('#dashMatrixBody [data-edit-sched]'), { timeout: 20000 }).catch(() => {});
    await p.evaluate(() => { const s = document.getElementById('weekSelect'); if (s.value !== '2026-12-21') { s.value = '2026-12-21'; s.dispatchEvent(new Event('change')); } });
    await sleep(900);
  };
  const p = await page({ width: 1600, height: 900 });
  await p.setBypassServiceWorker(true); await p.setRequestInterception(true);
  p.removeAllListeners('dialog'); p.on('dialog', (d) => d.accept().catch(() => {}));
  const bao = () => p.evaluate(() => { const e = document.getElementById('excelWatch'); return e.hidden ? '' : e.innerText.replace(/\s+/g, ' ').trim(); });
  const bam = async (sel, cho) => { await p.evaluate((x) => document.querySelector(x).click(), sel); await sleep(cho || 900); };
  const muc = () => p.evaluate(() => [...document.querySelectorAll('#excelDiffList .excel-diff-item')].map((e) => [e.querySelector('input').checked, e.innerText.replace(/\s+/g, ' ').trim()]));
  const doc = () => p.evaluate((re) => window.__reads.filter((x) => new RegExp(re).test(x)), LICH.source);
  const lich = () => gs.goi({ action: 'teachingRead', idToken: gs.token('u1'), q: [{ k: 'lich', g: '2026-12-21' }] }).data.r[0][0];
  const gvSua = (d) => gs.goi({ action: 'teachingWrite', idToken: gs.token('u2'), w: [{ k: 'lich', id: d.id, data: d, merge: true }] });

  // 0. Đưa lịch sang Sheet, dựng Excel = đúng lịch đang có + chiều Thứ 7 "Nghỉ lễ"
  await mo(p);
  await bam('#copySheetBtn', 2500);
  const dx = JSON.parse(JSON.stringify(lich().days));
  dx[7].afternoon = { type: 'Nghỉ lễ', location: '', periods: [] };
  excel = taoExcel(dx);

  // 1. Chưa đăng nhập Microsoft: chỉ hiện nút
  graph.length = 0;
  await mo(p);
  check('Chưa đăng nhập Microsoft: chỉ hiện nút, không tự mở cửa sổ, không gọi SharePoint', /Đăng nhập và kiểm tra/.test(await bao()) && !graph.length && await p.evaluate(() => window.__msal.popup === 0), [await bao(), graph]);
  check('Máy dùng chung: phiên Microsoft chỉ nằm trong tab', await p.evaluate(() => window.__msal.cache === 'sessionStorage'));

  // 2. Bấm: đăng nhập, tải, so, báo đúng 1 buổi
  await bam('[data-xl="check"]', 1500);
  check('Bấm kiểm tra: báo đúng 1 buổi khác, có giờ sửa', /1 buổi khác lịch trên web/.test(await bao()) && /sửa lúc/.test(await bao()) && graph.join() === 'hỏi,tải', [await bao(), graph]);
  await shot(p, 'lich-excel-bao.png', { fullPage: false });
  check('Chưa bấm cập nhật thì chưa ghi gì', !lich().days[7].afternoon.type);
  await bam('[data-xl="open"]', 400);
  const ds = await muc();
  check('Danh sách ghi rõ ai, buổi nào, cũ sang mới', ds.length === 1 && ds[0][0] && /Trần Thị Thử · Thứ 7 chiều/.test(ds[0][1]) && /Để trống → Nghỉ lễ/.test(ds[0][1]), ds);
  await shot(p, 'lich-excel-sharepoint.png', { fullPage: false });
  await p.setViewport({ width: 390, height: 800 }); await sleep(300);
  await shot(p, 'lich-excel-sharepoint-dt.png', { fullPage: false });
  check('Điện thoại: hộp thay đổi không tràn ngang', await p.evaluate(() => { const b = document.querySelector('#excelDiffOverlay .modal-box'); return b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth; }));
  await p.setViewport({ width: 1600, height: 900 });
  goi.length = 0;
  await bam('#excelDiffSaveBtn', 1800);
  const sau = lich();
  check('Cập nhật: Sheet có Nghỉ lễ chiều Thứ 7, buổi khác nguyên vẹn', sau.days[7].afternoon.type === 'Nghỉ lễ' && sau.days[3].morning.periods[0] === '4.4' && !(await bao()), sau.days[7]);
  check('… bảng thấy ngay; 1 lượt đọc lại + 1 lượt ghi, 0 lượt đọc Firestore cho lịch', goi.join() === 'teachingRead,teachingWrite' && !(await doc()).length
    && await p.evaluate(() => /Nghỉ lễ/.test(document.getElementById('dashMatrixBody').innerText)), [goi, await doc()]);

  // 3. Mở lại: Excel chưa đổi thì chỉ hỏi, không tải
  graph.length = 0;
  await mo(p);
  check('Mở lại trang, Excel chưa đổi: chỉ 1 lượt hỏi, không tải file, không báo', graph.join() === 'hỏi' && !(await bao()), [graph, await bao()]);

  // 4. Web sửa Thứ 6, Excel sửa Thứ 2: tự báo, chỉ có Thứ 2
  const cu = lich(); cu.days[6].morning.periods[0] = '9A9'; gvSua(cu);
  dx[2].morning = { type: 'WFH', location: '', periods: [] };
  excel = taoExcel(dx); tag = 'ban-2';
  await mo(p); await sleep(600);
  check('Excel có bản mới: tự báo khi mở trang, không cần bấm', /1 buổi khác lịch trên web/.test(await bao()) && await p.evaluate(() => window.__msal.popup === 0), await bao());
  await bam('[data-xl="open"]', 400);
  const ds2 = await muc(), nhac = await p.evaluate(() => document.getElementById('excelDiffHint').innerText);
  check('Buổi sửa trên web được giữ, không nằm trong danh sách', ds2.length === 1 && /Thứ 2 sáng/.test(ds2[0][1]) && /1 buổi chỉ sửa trên web được giữ nguyên/.test(nhac), [ds2, nhac]);

  // 5. Thầy cô sửa đúng buổi đó khi hộp đang mở: dừng, cho xem lại
  const x = lich(); x.days[2].morning = { type: 'Khám SK', location: '', periods: ['', '', '', '', ''] }; gvSua(x);
  await bam('#excelDiffSaveBtn', 1200);
  const ds3 = await muc();
  check('Vừa có người sửa buổi đó: không đè, báo xem lại, bỏ chọn sẵn', lich().days[2].morning.type === 'Khám SK' && ds3.length === 1 && !ds3[0][0] && /Hai bên cùng sửa/.test(ds3[0][1]), ds3);
  await bam('#excelDiffSaveBtn', 1200);
  check('Giữ hết lịch trên web: không ghi, lịch hai người sửa còn nguyên', lich().days[2].morning.type === 'Khám SK' && lich().days[6].morning.periods[0] === '9A9' && !(await bao()));
  await mo(p);
  check('… mở lại không báo nữa', !(await bao()), await bao());
  check('Admin: không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();

  // 6. Giáo viên: không có phần này
  graph.length = 0;
  const t = await page({ width: 1600, height: 900 });
  await t.setBypassServiceWorker(true); await t.setRequestInterception(true);
  await mo(t, 'teacher');
  check('Giáo viên: không hiện, không gọi SharePoint, không lỗi JS', await t.evaluate(() => document.getElementById('excelWatch').hidden) && !graph.length && !t.errors.length, [graph, t.errors]);
  await t.closeAll();
}
