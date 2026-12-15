// Soạn đề › Cài đặt đề: hộp vừa màn hình (đầu/chân luôn thấy), chọn nhanh thời gian/hạn nộp, tên trống báo ngay, icon rõ ở giao diện tối.
import { seed, stubAuth } from './_helpers.mjs';

export default async function ({ base, page, check, shot }) {
  const p = await page({ width: 1900, height: 880 });
  await seed(p, base, { ic3_theme: 'dark' });
  p.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    if (/firestore\.googleapis|identitytoolkit|securetoken|firebaseinstallations/.test(r.url())) return r.abort();
  });
  await stubAuth(p, base, { uid: 'u1', role: 'teacher', approved: true, name: 'Nguyễn Hoài Bảo', schools: [] });
  await p.goto(base + 'ic3-dashboard.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof window.openExamBuilder === 'function' && window.EduExamBuilder, { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 800));
  await p.evaluate(() => window.openExamBuilder({ fresh: true }));
  await p.waitForFunction(() => document.getElementById('modal-overlay')?.classList.contains('open') && document.getElementById('ebSetTitle'), { timeout: 10000 }).catch(() => {});
  if (!(await p.evaluate(() => !!document.getElementById('ebSetTitle')))) await p.evaluate(() => document.getElementById('ebIdentity')?.click());
  await p.waitForSelector('#ebSetTitle', { timeout: 10000 });
  await new Promise((r) => setTimeout(r, 400));

  const fit = await p.evaluate(() => {
    const box = document.getElementById('modal-box').getBoundingClientRect();
    const ok = document.getElementById('ebSetOk').getBoundingClientRect();
    const head = document.getElementById('modal-title').getBoundingClientRect();
    return { top: Math.round(box.top), bottom: Math.round(box.bottom), vh: innerHeight, okBottom: Math.round(ok.bottom), headTop: Math.round(head.top) };
  });
  check('Hộp Cài đặt đề nằm gọn trong màn hình: thấy tiêu đề và nút Xong', fit.top >= 0 && fit.bottom <= fit.vh && fit.headTop >= 0 && fit.okBottom <= fit.vh, fit);

  const icon = await p.evaluate(() => {
    const i = document.querySelector('.eb-icon-pick i'), b = i.closest('button');
    const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
    return { fg: lum(getComputedStyle(i).color), bg: lum(getComputedStyle(b).backgroundColor) };
  });
  check('Giao diện tối: biểu tượng bìa sáng trên nền tối (đọc được)', icon.fg - icon.bg > 0.4, icon);

  // Tên trống → báo ngay, không đóng
  await p.evaluate(() => { document.getElementById('ebSetTitle').value = ''; document.getElementById('ebSetOk').click(); });
  const err = await p.evaluate(() => ({ open: document.getElementById('modal-overlay').classList.contains('open'), msg: !document.getElementById('ebSetTitleErr').hidden }));
  check('Tên đề trống: báo "Nhập tên đề", hộp vẫn mở', err.open && err.msg, err);

  // Chọn nhanh: 30 phút, Hết hôm nay, THCS
  await p.evaluate(() => {
    document.querySelector('[data-dur="30"]').click();
    document.querySelectorAll('[data-dl]')[1].click();
    document.querySelector('[data-type="middle"]').click();
  });
  const pick = await p.evaluate(() => ({
    dur: document.getElementById('ebSetDur').value, durOn: document.querySelector('[data-dur="30"]').classList.contains('is-active'),
    dl: document.getElementById('ebSetDeadline').value, typeOn: document.querySelector('[data-type="middle"]').getAttribute('aria-checked'),
  }));
  const today = new Date(); const pad = (n) => String(n).padStart(2, '0');
  check('Chọn nhanh: 30 phút, hạn "Hết hôm nay" 23:59, cấp THCS', pick.dur === '30' && pick.durOn && pick.dl === `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}T23:59` && pick.typeOn === 'true', pick);
  const sum = await p.evaluate(() => {
    const t = document.getElementById('ebSetTitle'); t.value = 'Ôn tập chủ đề 2'; t.dispatchEvent(new Event('input'));
    return { dl: document.getElementById('ebSetDlText').textContent, pt: document.getElementById('ebSetPTitle').textContent };
  });
  check('Hạn nộp đọc nhanh ("Hạn: Thứ … 23:59 · còn …"), bìa hiện thử tên đề', /^Hạn: .+, 23:59 · còn /.test(sum.dl) && sum.pt === 'Ôn tập chủ đề 2', sum);
  const past = await p.evaluate(() => {
    const i = document.getElementById('ebSetDeadline'); i.value = '2020-01-01T08:00'; i.dispatchEvent(new Event('input'));
    const el = document.getElementById('ebSetDlText'); const r = { text: el.textContent, warn: el.classList.contains('is-warn') };
    document.querySelectorAll('[data-dl]')[1].click(); return r;
  });
  check('Hạn đã qua: cảnh báo ngay', past.warn && /đã qua/.test(past.text), past);
  await shot(p, 'soan-de-cai-dat.png');

  await p.evaluate(() => { document.getElementById('ebSetTitle').value = 'Kiểm tra thử'; document.getElementById('ebSetOk').click(); });
  await new Promise((r) => setTimeout(r, 200));
  const after = await p.evaluate(() => ({ open: document.getElementById('modal-overlay').classList.contains('open'), cls: document.getElementById('modal-box').className }));
  check('Bấm Xong: đóng hộp, hộp chung trở về cỡ thường', !after.open && after.cls === 'modal', after);
  check('Soạn đề: không lỗi JS', !p.errors.filter((e) => !/firestore|network|Failed to fetch|ERR_FAILED/i.test(e)).length, p.errors);
  await p.closeAll();
}
