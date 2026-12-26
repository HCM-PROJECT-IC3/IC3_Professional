// Sự kiện trong năm ở trang chủ (js/season-core.js lich + js/arena/arena-entry.js). 25/12/2026 bản 4: bỏ dải tranh Sân trường —
// dịp đang tới hiện ở dòng nhỏ của mục "Đấu trường" (nhóm Luyện thêm, mở tab riêng), nền trang có họa tiết nhạt + hạt rơi theo dịp.
// Xem trước bằng ?ngay=YYYY-MM-DD hoặc ?canh=<sự kiện>.
import { seed } from './_helpers.mjs';
// máy đã nhớ em (Luyện thêm chỉ hiện khi đã biết em là ai)
const ME = () => ({ eduquiz_me_v1: { s: 'TH Thử Nghiệm', c: '4A1', at: Date.now(), n: 'Lê Hà', nAt: Date.now() } });

export default async function ({ base, page, check, shot }) {
  const doc = (p) => p.evaluate(() => {
    const a = document.getElementById('arenaBtn'), b = a && a.getBoundingClientRect();
    return { phu: a?.querySelector('small')?.textContent || '', title: a?.title || '', nen: document.getElementById('lobby').dataset.skNen || '',
      thay: !!a && !!a.offsetParent && b.right <= innerWidth + 1 && b.width > 100, tab: a?.target || '', san: !!document.getElementById('lobbySan'),
      scrollX: document.documentElement.scrollWidth > innerWidth };
  });
  const hop = (dem, phu) => dem === 'Hôm nay' ? / · hôm nay$/.test(phu) : dem ? phu.endsWith(' · ' + dem) : !/·/.test(phu) && phu.length > 1;

  // Hôm nay 16/12/2026: sắp Giáng sinh, còn 9 ngày
  const cases = [
    ['2026-12-16', 'light', 'giangsinh', 'Sắp tới', 'còn 9 ngày', 'tuyet', 'GIÁNG SINH AN LÀNH', 'su-kien-giang-sinh.png'],
    ['2026-12-29', 'dark', 'tetduong', 'Sắp tới', 'còn 3 ngày', 'sao', 'CHÀO NĂM 2027', 'su-kien-nam-moi.png'],
    ['2027-01-25', 'light', 'tet', 'Sắp tới', 'còn 12 ngày', 'hoa', 'CHÚC MỪNG NĂM MỚI', 'su-kien-tet.png'],
    ['2027-09-15', 'dark', 'trungthu', 'Hôm nay', 'Hôm nay', 'sao', 'VUI TẾT TRUNG THU', 'su-kien-trung-thu.png'],
    ['2027-11-15', 'light', 'nhagiao', 'Sắp tới', 'còn 5 ngày', 'tim', 'TRI ÂN THẦY CÔ', 'su-kien-20-11.png'],
    ['2027-05-28', 'light', 'thieunhi', 'Sắp tới', 'còn 4 ngày', 'bong', 'VUI TẾT THIẾU NHI', ''],
    ['2027-07-10', 'light', 'he', 'Đang diễn ra', '', 'bong', '', ''],
    ['2026-10-01', 'light', 'phunuvn', 'Sự kiện tiếp theo', 'còn 19 ngày', '', '', 'su-kien-ngoai-dip.png'],
  ];
  const p = await page({ width: 1528, height: 697 });
  for (const [ngay, theme, id, label, dem, nen, banner, name] of cases) {
    await seed(p, base, Object.assign({ eduquiz_theme: theme }, ME()));
    await p.goto(base + 'index.html?ngay=' + ngay, { waitUntil: 'networkidle0' });
    await p.waitForSelector('#arenaBtn');
    const s = await doc(p);
    check(`${ngay}: mục Đấu trường ghi dịp ${id} ${dem || '(không đếm)'}, nền ${nen || 'thường'}; không còn dải Sân trường; mở tab riêng`,
      hop(dem, s.phu) && s.title.includes(s.phu.split(' · ')[0]) && s.nen === nen && s.thay && !s.san && s.tab === 'eduquiz-dau-truong' && !s.scrollX, Object.assign({ label, banner }, s));
    if (name) await shot(p, name);
  }

  // Hạt rơi: tuyết Giáng sinh sau nền trang (dưới các khung, không bắt chuột); bớt chữ thừa
  await seed(p, base, Object.assign({ eduquiz_theme: 'dark' }, ME()));
  await p.goto(base + 'index.html?ngay=2026-12-16', { waitUntil: 'networkidle0' });
  await p.waitForSelector('#lobby > .roi-nen');
  const fx = await p.evaluate(() => {
    const nen = document.querySelector('#lobby > .roi-nen');
    const box = document.querySelector('.lobby-col-2').getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + 30);
    const run = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.roi-lop')).length;
    return { nen: nen?.className, nNen: nen?.children.length, z: nen && getComputedStyle(nen).zIndex,
      pe: nen && getComputedStyle(nen).pointerEvents, hitRoi: !!hit?.closest('.roi-lop'), run,
      sideHint: /Chọn họ tên để xem/.test(document.getElementById('lobbyMe')?.innerText || ''), hint: /Làm xong bài đầu tiên/.test(document.getElementById('lobbyMe')?.innerText || '') };
  });
  check('Giáng sinh: tuyết rơi sau nền trang (đang chạy), nằm dưới các khung, không bắt chuột',
    /roi-tuyet/.test(fx.nen) && /is-chay/.test(fx.nen) && fx.nNen >= 20 && fx.z === '-1' && fx.pe === 'none' && !fx.hitRoi && fx.run > 20, fx);
  check('Bớt chữ: không dòng "Chọn họ tên để xem kết quả", không dòng "Làm xong bài đầu tiên…"', !fx.sideHint && !fx.hint, fx);
  // Hết giờ (máy để yên) → dừng; em rê chuột → rơi tiếp
  const thuc = await p.evaluate(async () => {
    document.querySelectorAll('.roi-lop').forEach((l) => l.classList.remove('is-chay'));
    await new Promise((r) => setTimeout(r, 50));
    const dung = document.getAnimations().filter((a) => a instanceof CSSAnimation && a.playState === 'running' && a.effect?.target?.closest?.('.roi-lop')).length; // bỏ qua lúc mờ dần (transition)
    document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 50));
    return { dung, lai: [...document.querySelectorAll('.roi-lop')].every((l) => l.classList.contains('is-chay')) };
  });
  check('Máy để yên thì hạt dừng hẳn (0 chuyển động); rê chuột thì rơi tiếp', thuc.dung === 0 && thuc.lai, thuc);
  await p.mouse.move(700, 120);
  await new Promise((r) => setTimeout(r, 1500));
  await shot(p, 'su-kien-tuyet-roi.png');
  const kinds = [];
  for (const [q, tranh, nen] of [['?ngay=2027-01-25', 'dao', 'dao'], ['?ngay=2027-09-15', 'la', 'la'], ['?ngay=2026-10-01', 'la', 'la'], ['?ngay=2027-07-10', 'phuong', 'phuong'],
    ['?ngay=2027-05-28', 'giay', 'giay'], ['?ngay=2027-04-28', 'co', 'co'], ['?canh=xuan,mua,khong&ngay=2027-03-15', 'mua', '']]) {
    await p.goto(base + 'index.html' + q, { waitUntil: 'networkidle0' });
    await p.waitForSelector('#arenaBtn');
    const k = await p.evaluate(() => ({
      nen: (document.querySelector('#lobby > .roi-nen')?.className.match(/roi-(tuyet|dao|la|phuong|canh|giay|co|mua)\b/) || [])[1] || '' }));
    if (k.nen !== nen) kinds.push({ q, k, nen });
  }
  check('Hạt theo dịp ở nền trang: cánh đào Tết, lá Trung thu / mùa thu, cánh phượng hè, giấy màu 1/6, cờ 30/4; ngày mưa: nền không mưa', !kinds.length, kinds);
  {
    const q = await page({ width: 1280, height: 720 });
    await q.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await seed(q, base, Object.assign({ eduquiz_theme: 'light' }, ME()));
    await q.goto(base + 'index.html?ngay=2026-12-16', { waitUntil: 'networkidle0' });
    await q.waitForSelector('#arenaBtn');
    const rm = await q.evaluate(() => [...document.querySelectorAll('.roi-lop')].map((l) => getComputedStyle(l).display));
    check('Máy bật "giảm chuyển động": không có hạt rơi', rm.length && rm.every((d) => d === 'none'), rm);
  }

  // Mọi sự kiện trong năm (?canh=<id>), sáng/tối: mục Đấu trường ghi đúng dịp, không NaN / undefined
  const all = ['tetduong', 'tet', 'phunu', 'doan', 'thongnhat', 'bacho', 'thieunhi', 'quockhanh', 'khaigiang', 'trungthu', 'phunuvn', 'nhagiao', 'giangsinh', 'he'];
  const bad = [];
  for (const id of all) for (const buoi of ['sang', 'toi']) {
    await p.goto(base + `index.html?canh=${id},${buoi}`, { waitUntil: 'networkidle0' });
    await p.waitForSelector('#arenaBtn');
    const s = await doc(p);
    if (!s.phu || /NaN|undefined/.test(s.phu + s.title) || !s.thay) bad.push({ id, buoi, s });
  }
  check('14 sự kiện × sáng/tối: mục Đấu trường ghi dịp (không NaN), hiện đủ', !bad.length, bad.slice(0, 2));

  // Màn khác: 1920×888, 1280×720, 1100, máy tính bảng, điện thoại 360 — mục Đấu trường thấy được, không tràn ngang
  for (const [w, h, name] of [[1920, 888, 'su-kien-1920.png'], [1280, 720, ''], [1100, 800, ''], [768, 1024, ''], [360, 740, 'su-kien-dt.png']]) {
    const q = await page({ width: w, height: h });
    await seed(q, base, Object.assign({ eduquiz_theme: 'light' }, ME()));
    await q.goto(base + 'index.html?ngay=2026-12-16', { waitUntil: 'networkidle0' });
    await q.waitForSelector('#arenaBtn');
    const s = await doc(q);
    check(`${w}×${h}: mục Đấu trường "Giáng sinh · còn 9 ngày" hiện đủ, không tràn ngang`, s.phu === 'Giáng sinh · còn 9 ngày' && s.thay && !s.scrollX, s);
    if (name) await shot(q, name);
  }
}
