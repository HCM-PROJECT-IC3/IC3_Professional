// Trang chủ học sinh (index.html): gọn — không thanh tiêu đề/lời chào, không huy hiệu, không dòng nhắc thừa;
// 4 lối đi tiếp ở thanh trái; thẻ cao theo nội dung (không vùng trống); nổi khối nhẹ; điện thoại không tràn ngang.
import { seed } from './_helpers.mjs';

async function open(p, base, theme) {
  await seed(p, base, { eduquiz_theme: theme });
  await p.goto(base + 'index.html', { waitUntil: 'networkidle0' });
  await p.waitForSelector('#dailyChallengeBtn', { timeout: 8000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 500));
}

export default async function ({ base, page, check, shot }) {
  const p = await page({ width: 1915, height: 990 });
  await open(p, base, 'dark');
  const r = await p.evaluate(() => {
    const vis = (el) => !!el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
    const h = (s) => Math.round(document.querySelector(s).getBoundingClientRect().height);
    const tools = document.getElementById('lobbyTools');
    const col = (n) => document.querySelector('.lobby-col-' + n);
    return {
      hero: vis(document.querySelector('.lobby-hero')),
      text: document.body.innerText,
      badges: !!document.getElementById('lobbyBadges'),
      inSide: ['dailyChallengeBtn', 'learningHubBtn', 'arenaBtn', 'lobbyMoreBtn'].every((id) => tools.contains(document.getElementById(id)) && vis(document.getElementById(id))),
      theme: !!document.querySelector('.lobby-side-brand #themeToggle'),
      cols: [h('.lobby-col-1'), h('.lobby-col-2'), h('.lobby-col-3')],
      // vùng trống trong thẻ: khoảng từ phần tử cuối cùng tới đáy thẻ
      gap: [2, 3].map((n) => { const c = col(n), last = [...c.children].filter(vis).pop(); return Math.round(c.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom); }),
      shadow: getComputedStyle(col(1)).boxShadow,
      sanTxt: document.querySelector('#lobbySan .ls-chu')?.innerText.trim(),
      overX: document.documentElement.scrollWidth > innerWidth,
    };
  });
  check('Màn rộng: bỏ thanh tiêu đề (lời chào/thời tiết), huy hiệu, dòng "Bài học chỉ làm Ôn luyện", "Việc của em"',
    !r.hero && !r.badges && !/Chào buổi|Huy hiệu|Bài học chỉ làm Ôn luyện|Việc của em/.test(r.text), { hero: r.hero, badges: r.badges });
  check('Màn rộng: Thử thách / Góc học tập / Đấu trường / Thêm ở thanh trái; nút sáng/tối ở hàng tên trang', r.inSide && r.theme, r);
  check('Thẻ cao theo nội dung: không vùng trống dưới nội dung bước 2, 3 (≤ 24px)', r.gap.every((g) => g <= 24), { gap: r.gap, cols: r.cols });
  check('Nổi khối nhẹ: thẻ có bóng mềm 2 phía', (r.shadow.match(/rgba?\(/g) || []).length >= 2, r.shadow);
  check('Sân trường: chỉ còn tên (việc của em ở tên nút)', r.sanTxt === 'Sân trường', r.sanTxt);
  check('Màn rộng: không tràn ngang', !r.overX);
  await shot(p, 'trang-chu-toi.png');

  // Bài học: nút Kiểm tra khoá, lý do nằm trong nút
  const lock = await p.evaluate(() => { const b = document.getElementById('examModeTestBtn'); return { dis: b.disabled, sm: b.querySelector('small').textContent, note: !!document.getElementById('lobbyModeNote') }; });
  check('Bài học: nút Kiểm tra khoá, ghi "Có ở Ôn tập, Kiểm tra" ngay trong nút, không thêm dòng chữ', !lock.dis || (lock.sm === 'Có ở Ôn tập, Kiểm tra' && !lock.note), lock);
  check('Trang chủ: không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();

  // Phòng máy 1366×768, giao diện sáng
  const q = await page({ width: 1366, height: 768 });
  await open(q, base, 'light');
  const s = await q.evaluate(() => ({ overX: document.documentElement.scrollWidth > innerWidth, start: Math.round(document.getElementById('btnStart').getBoundingClientRect().bottom), vh: innerHeight }));
  check('1366×768: không tràn ngang, nút Bắt đầu nằm trong màn đầu', !s.overX && s.start <= s.vh, s);
  await shot(q, 'trang-chu-1366.png');
  await q.closeAll();

  // Điện thoại: thanh tiêu đề + hàng lối đi tiếp vẫn có (không có thanh trái)
  const m = await page({ width: 390, height: 800 });
  await open(m, base, 'light');
  const t = await m.evaluate(() => ({ overX: document.documentElement.scrollWidth > innerWidth, hero: getComputedStyle(document.querySelector('.lobby-hero')).display !== 'none',
    tools: !!document.querySelector('.lobby-col-more #lobbyExtras #learningHubBtn'), fs: parseFloat(getComputedStyle(document.querySelector('#learningHubBtn b') || document.body).fontSize) }));
  check('Điện thoại: không tràn ngang, còn tên trang + lối đi tiếp ở cuối, chữ ≥ 14px', !t.overX && t.hero && t.tools && t.fs >= 14, t);
  await shot(m, 'trang-chu-phone.png');
  check('Điện thoại: không lỗi JS', !m.errors.length, m.errors);
  await m.closeAll();
}
