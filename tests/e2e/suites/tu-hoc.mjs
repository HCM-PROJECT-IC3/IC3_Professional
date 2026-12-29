// Tự học Tin (tu-hoc.html): chọn lớp, học trọn một bài qua 5 bước (có câu sai), tiến độ, mọi hoạt động "Thử", điện thoại.
import { firebaseHosts } from './_helpers.mjs';

const co = (p, s) => p.waitForSelector(s, { timeout: 8000 }).then(() => true, () => false);
const chu = (p, s) => p.$eval(s, (e) => e.textContent).catch(() => '');
const bam = (p, s) => p.$eval(s, (e) => e.click());
const tran = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const chuNho = (p) => p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.offsetHeight && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => e.className || e.tagName));

/** Làm xong hoạt động đang hiện, đúng như em bấm. */
const lamThu = (p, ma) => p.evaluate(async (k) => {
  const hd = window.TuHocNoiDung.THU[k], o = document.querySelector('.th-thu'), $$ = (s) => [...o.querySelectorAll(s)];
  const go = (i, v) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
  if (hd.kieu === 'nhom') for (let i = 0; i < hd.mon.length; i++) { const m = hd.mon.find((x) => x[0] === o.querySelector('.th-mon').textContent); $$('.th-gio button')[m[1]].click(); }
  else if (hd.kieu === 'thuTu') for (const b of hd.buoc) $$('.th-buoc button').find((x) => x.textContent === b).click();
  else if (hd.kieu === 'may') $$('g[data-k]').forEach((g) => g.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  else if (hd.kieu === 'matKhau') go(o.querySelector('input'), 'MeoTim!Bay7');
  else if (hd.kieu === 'bangTinh') $$('input').forEach((x, i) => go(x, i + 10));
  else if (hd.kieu === 'timThay') { const [a, b] = $$('input'); go(a, 'mèo'); go(b, 'thỏ'); o.querySelector('[data-k="thay"]').click(); }
  else if (hd.kieu === 'khoangCach') go(o.querySelector('input'), 60);
  else for (const b of $$('button[data-k]')) b.click();
}, ma);

export default async function (ctx) {
  const { base, page, check, shot, json } = ctx;
  const p = await page({ width: 1366, height: 768 });
  await p.goto(base + 'tu-hoc.html#chon-lop', { waitUntil: 'networkidle0' });
  check('Sáu ô lớp, vừa một màn hình không phải cuộn', await p.evaluate(() => document.querySelectorAll('.th-lop a').length === 6 && document.documentElement.scrollHeight <= innerHeight + 1), await p.evaluate(() => document.documentElement.scrollHeight));
  await shot(p, 'tu-hoc-chon-lop.png');
  await bam(p, '.th-lop a'); check('Lớp 3: đủ 35 bài', await co(p, '.th-mot li') && (await p.$$('.th-mot li')).length === 35); await shot(p, 'tu-hoc-lop-3.png');

  // Học trọn bài 1 lớp 3
  await bam(p, '.th-tiep'); await co(p, '.th-the'); await shot(p, 'tu-hoc-b1.png');
  check('Đoán: không chấm đúng sai', await p.evaluate(() => { document.querySelector('.th-chon button').click(); return !document.querySelector('.th-chon .dung, .th-chon .xem') && document.getElementById('thToi').textContent === 'Tiếp tục'; }));
  await bam(p, '#thToi'); check('Thử: chưa làm thì nút là Bỏ qua', (await chu(p, '#thToi')) === 'Bỏ qua bước này');
  await p.$eval('g[data-k="manhinh"]', (g) => g.focus()); await p.keyboard.press('Enter'); check('Bấm bộ phận bằng bàn phím được', (await chu(p, '.th-loi')).startsWith('Màn hình:'));
  await lamThu(p, 'may'); check('Thử xong thì mở Tiếp tục', (await chu(p, '#thToi')) === 'Tiếp tục'); await shot(p, 'tu-hoc-b2.png');
  await bam(p, '#thToi'); check('Ghi nhớ: 3 điều và đáp án câu đoán', (await p.$$('.th-nho li')).length === 3 && (await chu(p, '.th-nhac')).includes('Em đoán')); await shot(p, 'tu-hoc-b3.png');
  await bam(p, '#thToi');
  const goc = new Map((await json('data/ic3/' + (await json('data/ic3/minitests-manifest.json')).Spark__LV1['Bài 1. Phần cứng và thiết bị nhập, xuất, kết nối'])).map((q) => [q.question, q.correct]));
  const chon = (sai) => p.evaluate((g, s) => { const d = new Map(g).get(document.querySelector('.th-hoi').textContent), b = [...document.querySelectorAll('.th-chon button')]; if (s) b.find((x) => !d.includes(x.textContent)).click(); else b.filter((x) => d.includes(x.textContent)).forEach((x) => x.click()); document.querySelector('.th-kt')?.click(); }, [...goc], sai);
  await chon(true); check('Tìm lỗi: chọn sai thì được thử lại', (await chu(p, '#thToi')) === 'Bỏ qua bước này'); await chon(false); check('Tìm lỗi: sửa đúng', (await chu(p, '.th-loi')).includes('✓')); await shot(p, 'tu-hoc-b4.png');
  await bam(p, '#thToi'); let cau = 0;
  while (cau < 9 && await p.$('.th-chon')) { await chon(cau === 0); if (!cau) { check('Luyện: câu sai có đáp án và lời giải thích', await p.evaluate(() => !!document.querySelector('.th-chon .dung') && !!document.querySelector('.th-chon .xem') && document.querySelector('.th-loi').textContent.length > 40)); await shot(p, 'tu-hoc-b5.png'); } cau++; await bam(p, '#thToi'); }
  check('Luyện: 5 câu, câu sai được hỏi lại ở cuối', cau === 6, cau); check('Kết quả: đúng ngay 4 trên 5', (await chu(p, '.th-y')).includes('4 trên 5'), await chu(p, '.th-y')); await shot(p, 'tu-hoc-xong.png');
  await p.goto(base + 'tu-hoc.html#lop-3', { waitUntil: 'networkidle0' }); check('Về lớp: bài 1 đã học, gợi ý bài 2', (await p.$$('.th-mot .xong')).length === 1 && (await chu(p, '.th-tiep b')) === 'Học tiếp bài 2');
  await p.goBack().catch(() => {}); await p.goto(base + 'tu-hoc.html#phu-huynh'); await co(p, '#thXoa'); await bam(p, '#thXoa'); await bam(p, '#thXoa'); check('Xoá tiến độ trên máy', await p.evaluate(() => localStorage.getItem('tuhoc_v1') === null)); await shot(p, 'tu-hoc-phu-huynh.png');

  // Mọi hoạt động: làm hết được, không tràn ngang, chữ đủ lớn (điện thoại)
  await p.setViewport({ width: 375, height: 740 });
  const ds = await p.evaluate(() => Object.keys(window.TuHocNoiDung.THU).map((k) => { for (const l in window.TuHocNoiDung.LOP) { const i = window.TuHocNoiDung.LOP[l].thu.indexOf(k); if (i >= 0) return [k, `#lop-${l}-bai-${i + 1}`]; } return [k, '']; }));
  const hong = [], anh = new Set(['cc', 'matKhau', 'bangTinh', 'timKiem', 'timThay', 'khoangCach', 'mang', 'url', 'dinhDang', 'guiThu', 'rieng', 'may']);
  for (const [k, h] of ds) {
    await p.evaluate((x) => { location.hash = x; }, h);
    if (!await p.waitForFunction((x) => location.hash === x && document.querySelector('.th-chang .nay')?.textContent === 'Đoán', { timeout: 8000 }, h).then(() => true, () => false)) { hong.push(k + ': không mở'); continue; }
    await bam(p, '#thToi'); if (anh.has(k)) await shot(p, `tu-hoc-dt-${k}.png`); await lamThu(p, k);
    if ((await chu(p, '#thToi')) !== 'Tiếp tục') hong.push(k + ': không xong');
    if (await tran(p) > 0) hong.push(k + ': tràn ngang'); const n = await chuNho(p); if (n.length) hong.push(k + ': chữ nhỏ ' + n.join());
  }
  check(`Điện thoại: ${ds.length} hoạt động làm xong được, không tràn, chữ từ 14px`, ds.length > 60 && !hong.length, hong);
  for (const h of ['#chon-lop', '#lop-7', '#phu-huynh']) { await p.goto(base + 'tu-hoc.html' + h, { waitUntil: 'networkidle0' }); check(`Điện thoại ${h}: không tràn, chữ từ 14px`, await tran(p) <= 0 && !(await chuNho(p)).length, await chuNho(p)); await shot(p, `tu-hoc-dt-${h.slice(1)}.png`); }

  await p.setRequestInterception(true); let chan = true; p.on('request', (r) => (chan && r.url().includes('minitests') ? r.abort() : r.continue()));
  await p.goto(base + 'tu-hoc.html?mat-mang#lop-5', { waitUntil: 'load' }); check('Mất mạng: báo và có nút Thử lại', await co(p, '.th-hep .th-chinh')); chan = false; await bam(p, '.th-hep .th-chinh'); check('Có mạng lại: thử lại là mở được', await co(p, '.th-mot li'));
  check('Không lỗi JavaScript, không gọi ra ngoài', !p.errors.length && !firebaseHosts(p).length && !p.external.size, [p.errors, [...p.external]]);
  await p.closeAll();
}
