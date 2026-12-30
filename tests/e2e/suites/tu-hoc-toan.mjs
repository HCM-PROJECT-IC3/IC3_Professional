// Tự học Toán (tu-hoc-toan.html): chọn 9 lớp, học trọn cả 72 bài qua 5 bước, điện thoại không tràn, sang môn Tin và quay lại.
import { firebaseHosts, seed } from './_helpers.mjs';
import { SCHOOL_CODE_SEED } from './trang-chu.mjs';

const chu = (p, s) => p.$eval(s, (e) => e.textContent).catch(() => '');
const doi = (p, f, ...a) => p.waitForFunction(f, { timeout: 8000 }, ...a).then(() => true, () => false);
const tran = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const chuNho = (p) => p.evaluate(() => [...document.querySelectorAll('body *:not(svg *)')].filter((e) => e.offsetHeight && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => e.className || e.tagName));

/** Học hết một bài ngay trong trang; sai = trả lời sai câu luyện đầu. Trả về lỗi (rỗng = tốt). */
const hocBai = (p, l, so, sai) => p.evaluate(async (lop, bai, coSai) => {
  const M = window.TuHocMon, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], loi = [];
  const nhu = (s) => { const d = document.createElement('p'); d.innerHTML = M.chu(s); return d.innerHTML; }, toi = () => $('#thToi').click();
  const lan = (JSON.parse(localStorage.getItem(M.kho)) || {})[`lop-${lop}-bai-${bai}`] || 0, { B, thu } = await M.bai(lop, bai, `lop-${lop}-bai-${bai}:${lan}`);
  const xemTran = (b) => { if (document.documentElement.scrollWidth > innerWidth) loi.push('tràn ở ' + b); };
  $('.th-chon button').click(); xemTran('Đoán'); toi();
  const o = $('.th-thu'), trong = (s) => [...o.querySelectorAll(s)];
  if ($('#thToi').textContent !== 'Bỏ qua bước này') loi.push('Thử xong sẵn khi chưa làm');
  xemTran('Thử'); if (/\{|NaN|undefined/.test(o.textContent)) loi.push('chữ lỗi ở Thử');
  if (thu.kieu === 'nhom') thu.mon.forEach(() => { const m = thu.mon.find((x) => nhu(x[0]) === o.querySelector('.th-mon').innerHTML); trong('.th-gio button')[m[1]].click(); });
  else if (thu.kieu === 'thuTu') thu.buoc.forEach((b) => trong('.th-buoc button').find((x) => x.innerHTML === nhu(b)).click());
  else if (thu.kieu === 'dongXu') o.querySelector('[data-k="100"]').click();
  else trong('input').forEach((i, k) => { i.value = thu.giai[k]; i.dispatchEvent(new Event('input')); });
  if ($('#thToi').textContent !== 'Tiếp tục') loi.push('Thử không xong: ' + thu.kieu);
  toi(); if ($$('.th-nho li').length !== 3) loi.push('Ghi nhớ'); xemTran('Ghi nhớ'); toi();
  const chon = (c, dung) => $$('.th-chon button').find((x) => (x.innerHTML === nhu(c.dung[0])) === dung).click();
  chon(B.suaLoi, true); if ($('#thToi').textContent !== 'Tiếp tục') loi.push('Tìm lỗi'); xemTran('Tìm lỗi'); toi();
  let n = 0; for (const c of B.luyen) { chon(c, !(coSai && !n)); if (!$('.th-chon .dung')) loi.push('Luyện không có đáp án'); xemTran('Luyện'); if (/\{/.test($('.th-the').textContent)) loi.push('phân số chưa vẽ'); n++; toi(); }
  if (coSai) { chon(B.luyen[0], true); toi(); }
  if (!$('.th-y').textContent.includes(`${coSai ? 4 : 5} trên 5`)) loi.push('kết quả: ' + $('.th-y').textContent);
  return loi;
}, l, so, sai);

export default async function (ctx) {
  const { base, page, check, shot } = ctx;
  const p = await page({ width: 1366, height: 768 });
  await p.goto(base + 'tu-hoc-toan.html', { waitUntil: 'networkidle0' });
  check('Chín ô lớp, vừa một màn hình', await p.evaluate(() => document.querySelectorAll('.th-lop a').length === 9 && document.documentElement.scrollHeight <= innerHeight + 1), await p.evaluate(() => document.documentElement.scrollHeight));
  await shot(p, 'toan-chon-lop.png');
  await p.evaluate(() => { location.hash = '#lop-1'; }); check('Lớp 1: 8 bài', await doi(p, () => document.querySelectorAll('.th-mot li').length === 8)); await shot(p, 'toan-lop-1.png');

  await p.setViewport({ width: 375, height: 740 });
  const hong = []; let n = 0;
  for (let l = 1; l <= 9; l++) for (let b = 1; b <= 8; b++) {
    await p.evaluate((h) => { location.hash = h; }, `#lop-${l}-bai-${b}`);
    if (!await doi(p, (h) => location.hash === h && document.querySelector('.th-chang .nay')?.textContent === 'Đoán', `#lop-${l}-bai-${b}`)) { hong.push(`${l}.${b} không mở`); continue; }
    const e = await hocBai(p, l, b, b === 1).catch((x) => [x.message]); if (e.length) hong.push(`${l}.${b}: ${e.join('; ')}`); n++;
  }
  check('Điện thoại: học trọn 72 bài, không tràn ngang, phân số vẽ đúng', n === 72 && !hong.length, hong);
  await p.evaluate(() => { location.hash = '#chon-lop'; }); check('Tiến độ hiện ở ô lớp', await doi(p, () => document.querySelector('.th-lop em')?.textContent === 'Đã học 8 trên 8 bài'));
  check('Điện thoại, chọn lớp: không tràn, chữ từ 14px', await tran(p) <= 0 && !(await chuNho(p)).length, await chuNho(p)); await shot(p, 'toan-dt-chon-lop.png');

  // Ảnh từng loại hoạt động, để người xem lại
  await p.setViewport({ width: 900, height: 900 });
  const mau = await p.evaluate(() => { const da = {}; for (const l in window.TuHocToanBai.BAI) window.TuHocToanBai.BAI[l].forEach((b, i) => { if (b.thu.giai && !da[b.thu.kieu]) da[b.thu.kieu] = [l, i + 1]; }); return Object.entries(da); });
  for (const [k, [l, b]] of mau) {
    await p.evaluate((h) => { location.hash = h; }, `#lop-${l}-bai-${b}`); await doi(p, () => document.querySelector('.th-chang .nay')?.textContent === 'Đoán');
    await p.evaluate(() => { document.querySelector('.th-chon button').click(); document.querySelector('#thToi').click(); });
    await p.evaluate(async (x, y) => { const { thu } = await window.TuHocMon.bai(x, y, 'x'); document.querySelectorAll('.th-thu input').forEach((i, j) => { i.value = thu.giai[j]; i.dispatchEvent(new Event('input')); }); }, l, b); await shot(p, `toan-thu-${k}.png`);
  }
  await p.setViewport({ width: 1366, height: 768 });
  for (const h of ['lop-1-bai-7', 'lop-5-bai-1', 'lop-9-bai-3']) { await p.evaluate((x) => { location.hash = '#' + x; }, h); await doi(p, () => document.querySelector('.th-chang .nay')?.textContent === 'Đoán'); await shot(p, `toan-${h}.png`); }

  await p.goto(base + 'tu-hoc-toan.html#lop-0-bai-1', { waitUntil: 'networkidle0' }); check('Địa chỉ sai thì về chọn lớp', (await p.$$('.th-lop a')).length === 9);
  await p.click('#thVe'); check('Sang môn Tin', await doi(p, () => location.pathname.endsWith('tu-hoc.html') && document.querySelectorAll('.th-lop a').length === 6)); check('Tiến độ hai môn tách riêng', !(await p.$('.th-lop em')));
  await p.click('#thVe'); check('Quay lại môn Toán', await doi(p, () => location.pathname.endsWith('tu-hoc-toan.html') && document.querySelectorAll('.th-lop em').length === 9));
  // Từ sảnh vào, rồi về sảnh (trường giả đã mở mã, em đã chọn tên)
  const nay = Date.now(), em = { eduquiz_school_code_v1: SCHOOL_CODE_SEED, eduquiz_me_v1: { s: 'TH Thử Nghiệm', c: '4A1', at: nay, n: 'Học sinh B', nAt: nay } };
  await seed(p, base, em);
  for (const [w, h] of [[1915, 990], [1366, 650], [800, 1000], [375, 740]]) {
    await p.setViewport({ width: w, height: h }); await p.goto(base + 'index.html', { waitUntil: 'networkidle0' }); await doi(p, () => document.getElementById('learningHubBtn') && document.getElementById('arenaBtn'));
    const o = await p.evaluate(() => { const a = document.getElementById('tuHocBtn'), b = a.querySelector('b'); a.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = a.getBoundingClientRect(), tren = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { thay: !!a.offsetParent && a.contains(tren), thay2: innerWidth < 1100 || document.getElementById('lobbySideFoot').getBoundingClientRect().bottom <= document.querySelector('.lobby-side').getBoundingClientRect().bottom + 1, tren: tren && (tren.id || tren.className), y: r.y, cat: b.scrollWidth > b.clientWidth + 1, co: parseFloat(getComputedStyle(b).fontSize), tran: document.documentElement.scrollWidth - innerWidth }; });
    check(`Sảnh ${w}×${h}: ô Tự học bấm được, chữ đủ, không che mục thầy cô, không tràn`, o.thay && o.thay2 && !o.cat && o.co >= 14 && o.tran <= 0, o); await shot(p, `sanh-tu-hoc-${w}.png`);
  }
  await p.click('#tuHocBtn'); check('Bấm ô Tự học thì mở trang', await doi(p, () => location.pathname.endsWith('/tu-hoc.html') && document.querySelectorAll('.th-lop a').length === 6));
  check('Điện thoại: đầu trang Tự học không tràn', await tran(p) <= 0 && await p.$eval('#thVe', (e) => e.offsetHeight < 56)); await shot(p, 'tin-dt-nut-nha.png');
  await p.setViewport({ width: 1366, height: 768 }); await shot(p, 'tin-nut-nha.png');
  await p.evaluate(() => { location.hash = '#lop-3'; }); check('Trong lớp thì ẩn nút nhà', await doi(p, () => document.querySelector('.th-mot') && !document.getElementById('thNha').offsetParent));
  await p.goto(base + 'tu-hoc-toan.html', { waitUntil: 'networkidle0' }); await p.click('#thNha'); check('Nút nhà về sảnh', await doi(p, () => location.pathname.endsWith('/index.html') && !!document.getElementById('tuHocBtn')));
  // Ôn lại: bài đã học thì ra số mới, trả lời hết là hẹn được ngày
  await p.evaluate(() => { localStorage.setItem('tuhoc_toan_v1', '{"lop-1-bai-1":1,"lop-1-bai-2":1}'); localStorage.removeItem('tuhoc_toan_v1_on'); });
  await p.goto(base + 'tu-hoc-toan.html?on#lop-1-on', { waitUntil: 'networkidle0' });
  let on = 0; while (on < 12 && await p.$('.th-chon')) { await p.evaluate(() => { document.querySelector('.th-chon button').click(); document.getElementById('thToi').click(); }); on++; }
  const lich = await p.evaluate(() => JSON.parse(localStorage.getItem('tuhoc_toan_v1_on')) || {}); check('Ôn lại môn Toán: 2 bài, 4 câu, hẹn ngày cho cả hai', on >= 4 && Object.keys(lich).length === 2 && (await chu(p, '#thViec')) === 'Em ôn xong rồi', [on, lich]);
  await p.goto(base + 'tu-hoc-toan.html#phu-huynh', { waitUntil: 'networkidle0' }); check('Trang bố mẹ nói rõ đây là bài trọng tâm', (await chu(p, '#thThan')).includes('chưa phải toàn bộ sách giáo khoa'));
  check('Không lỗi JavaScript, không gọi ra ngoài', !p.errors.length && !firebaseHosts(p).length && !p.external.size, [p.errors, [...p.external]]);
  await p.closeAll();
}
