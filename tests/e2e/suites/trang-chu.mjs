// Trang chủ học sinh (index.html): gọn — không thanh tiêu đề/lời chào, không huy hiệu, không dòng nhắc thừa;
// bỏ mục Học thêm ở thanh trái — 4 lối đi tiếp thành ô dưới dải Sân trường; cả khối giữa màn; chữ không rớt dòng/không bị cắt; thẻ cao theo nội dung (không vùng trống); nổi khối nhẹ; điện thoại không tràn ngang.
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
    const strip = document.querySelector('.lobby-col-more'), san = document.getElementById('lobbySan');
    const card = document.querySelector('.lobby-card').getBoundingClientRect();
    const col = (n) => document.querySelector('.lobby-col-' + n);
    return {
      hero: vis(document.querySelector('.lobby-hero')),
      text: document.body.innerText,
      badges: !!document.getElementById('lobbyBadges'),
      noSide: !document.getElementById('lobbyTools') && !document.querySelector('.lobby-side #lobbyExtras') && !/Học thêm/i.test(document.querySelector('.lobby-side').innerText),
      below: ['dailyChallengeBtn', 'learningHubBtn', 'arenaBtn', 'lobbyMoreBtn'].every((id) => { const e = document.getElementById(id); return strip.contains(e) && vis(e) && e.getBoundingClientRect().top >= san.getBoundingClientRect().bottom; }),
      row: new Set(['dailyChallengeBtn', 'learningHubBtn', 'arenaBtn', 'lobbyMoreBtn'].map((id) => Math.round(document.getElementById(id).getBoundingClientRect().top))).size,
      space: [Math.round(card.top), Math.round(innerHeight - card.bottom)],
      theme: !!document.querySelector('.lobby-side-brand #themeToggle'),
      cols: [h('.lobby-col-1'), h('.lobby-col-2'), h('.lobby-col-3')],
      // vùng trống trong thẻ: khoảng từ phần tử cuối cùng tới đáy thẻ
      gap: [2, 3].map((n) => { const c = col(n), last = [...c.children].filter(vis).pop(); return Math.round(c.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom); }),
      shadow: getComputedStyle(col(1)).boxShadow,
      sanTxt: document.querySelector('#lobbySan .ls-chu')?.innerText.trim(),
      overX: document.documentElement.scrollWidth > innerWidth,
      // Sân trường ở chỗ trống dưới bước 2–3, cạnh bước 1; hàng 4 ô ở dưới cùng
      sanPos: (() => { const sr = san.getBoundingClientRect(), c1 = col(1).getBoundingClientRect(), c2 = col(2).getBoundingClientRect(), c3 = col(3).getBoundingClientRect(),
        t = document.getElementById('dailyChallengeBtn').getBoundingClientRect();
        return { canhB1: Math.abs(sr.left - c2.left) <= 2 && Math.abs(sr.right - c3.right) <= 2 && sr.top > Math.max(c2.bottom, c3.bottom) && sr.top < c1.bottom,
          o4: t.top >= Math.max(sr.bottom, c1.bottom), cachB23: Math.round(sr.top - Math.max(c2.bottom, c3.bottom)) }; })(),
      vang: { bg: [getComputedStyle(col(1)).backgroundColor, getComputedStyle(col(2)).backgroundColor], nhan: getComputedStyle(document.getElementById('lobbyStep1'), '::after').content, chu: /Làm bước này/.test(document.body.innerText) },
      me: (() => { const m = document.querySelector('.lobby-me'); return vis(m) && !!m.querySelector('dl') && /—/.test(m.innerText); })(),
    };
  });
  check('Màn rộng: bỏ thanh tiêu đề (lời chào/thời tiết), huy hiệu, dòng "Bài học chỉ làm Ôn luyện", "Việc của em"',
    !r.hero && !r.badges && !/Chào buổi|Huy hiệu|Bài học chỉ làm Ôn luyện|Việc của em/.test(r.text), { hero: r.hero, badges: r.badges });
  check('Màn rộng: bỏ mục "Học thêm" ở thanh trái; 4 lối đi tiếp thành 1 hàng ô dưới dải Sân trường; nút sáng/tối ở hàng tên trang', r.noSide && r.below && r.row === 1 && r.theme, { noSide: r.noSide, below: r.below, row: r.row, theme: r.theme });
  check('Sân trường ở chỗ trống dưới bước 2–3, ngay cạnh bước 1 (cách ≤ 24px); hàng 4 ô ở dưới cùng', r.sanPos.canhB1 && r.sanPos.o4 && r.sanPos.cachB23 <= 24, r.sanPos);
  check('Bỏ hẳn màu vàng: khung bước 1 cùng nền với khung khác, không nhãn "Làm bước này"', r.vang.bg[0] === r.vang.bg[1] && (r.vang.nhan === 'none' || r.vang.nhan === 'normal') && !r.vang.chu, r.vang);
  check('Thanh trái: "Kết quả của em" luôn hiện khung số liệu (— khi chưa chọn tên)', r.me);
  // Menu thầy cô: mở lên trên, nổi, không đẩy thanh trái; chữ 1 dòng
  const st = await p.evaluate(async () => {
    const lab = document.querySelector('.lobby-side-foot .lobby-staff-label'), nav = document.querySelectorAll('.lobby-side .lobby-nav')[1];
    const before = [Math.round(lab.getBoundingClientRect().top), Math.round(nav.getBoundingClientRect().top)];
    lab.click(); await new Promise((x) => setTimeout(x, 200));
    const links = document.querySelector('.lobby-side-foot .lobby-staff-links').getBoundingClientRect(), a = [...document.querySelectorAll('.lobby-side-foot .lobby-staff-btn')];
    const r = { before, after: [Math.round(lab.getBoundingClientRect().top), Math.round(nav.getBoundingClientRect().top)], tren: links.bottom <= lab.getBoundingClientRect().top + 1,
      motDong: a.every((e) => e.getBoundingClientRect().height < 48 && e.scrollWidth <= e.clientWidth + 1), trongMan: links.top >= 0 && links.right <= innerWidth };
    lab.click(); return r;
  });
  check('Menu "Dành cho thầy cô": mở lên trên thành danh sách nổi, thanh trái không xê dịch, mỗi dòng 1 dòng chữ', st.tren && st.before.join() === st.after.join() && st.motDong && st.trongMan, st);
  check('Màn rộng cao: khối ở giữa màn — khoảng trống trên/dưới lệch ≤ 40px, không dồn trống xuống đáy', Math.abs(r.space[0] - r.space[1]) <= 40, r.space);
  check('Thẻ cao theo nội dung: không vùng trống dưới nội dung bước 2, 3 (≤ 24px)', r.gap.every((g) => g <= 24), { gap: r.gap, cols: r.cols });
  check('Nổi khối nhẹ: thẻ có bóng mềm 2 phía', (r.shadow.match(/rgba?\(/g) || []).length >= 2, r.shadow);
  check('Sân trường: chỉ còn tên (việc của em ở tên nút)', r.sanTxt === 'Sân trường', r.sanTxt);
  check('Màn rộng: không tràn ngang', !r.overX);
  await shot(p, 'trang-chu-toi.png');

  // Bài học: nút Kiểm tra khoá, lý do nằm trong nút
  const lock = await p.evaluate(() => { const b = document.getElementById('examModeTestBtn'); return { dis: b.disabled, sm: b.querySelector('small').textContent, note: !!document.getElementById('lobbyModeNote') }; });
  check('Bài học: nút Kiểm tra khoá, ghi "Không có ở Bài học" ngay trong nút, không thêm dòng chữ', !lock.dis || (lock.sm === 'Không có ở Bài học' && !lock.note), lock);
  // Chữ không rớt dòng, không bị cắt ("…") ở các cỡ màn rộng
  for (const [w, h] of [[1100, 760], [1366, 768], [1600, 900], [1915, 990]]) {
    await p.setViewport({ width: w, height: h });
    await new Promise((x) => setTimeout(x, 300));
    const bad = await p.evaluate(() => {
      // số dòng chữ thật: các ô chữ (text node) của phần tử nằm trên bao nhiêu hàng khác nhau
      const one = (el) => { const tops = new Set(); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n; (n = w.nextNode());) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n);
          for (const q of r.getClientRects()) if (q.width > 1) tops.add(Math.round(q.top + q.height / 2)); }
        const t = [...tops].sort((a, b) => a - b); return !t.length || t[t.length - 1] - t[0] < parseFloat(getComputedStyle(el).fontSize) * 0.9; };
      const els = [...document.querySelectorAll('.lobby-col-more :is(.ls-t b, .ls-t small, .dc-open-text b, .dc-open-sub, .ls-chu b), #examModeToggle .mt-mode-btn :is(b, small), .lobby-step, .cp button, .lobby-side .lobby-nav')]
        .filter((e) => e.offsetParent && e.textContent.trim());
      return els.filter((e) => !one(e) || (getComputedStyle(e).overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1)).map((e) => e.textContent.trim().slice(0, 30));
    });
    check(`${w}×${h}: tên ô, chữ phụ, nút chế độ, nút nhóm bài, thanh trái — 1 dòng, không bị cắt`, !bad.length, bad);
  }
  await p.setViewport({ width: 1915, height: 990 });

  check('Trang chủ: không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();

  // Phòng máy 1366×768, giao diện sáng
  const q = await page({ width: 1366, height: 768 });
  await open(q, base, 'light');
  const s = await q.evaluate(() => ({ overX: document.documentElement.scrollWidth > innerWidth, start: Math.round(document.getElementById('btnStart').getBoundingClientRect().bottom),
    tools: Math.round(document.getElementById('lobbyMoreBtn').getBoundingClientRect().bottom), vh: innerHeight }));
  check('1366×768: không tràn ngang, nút Bắt đầu và cả 4 ô lối đi tiếp nằm trong màn đầu', !s.overX && s.start <= s.vh && s.tools <= s.vh, s);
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
