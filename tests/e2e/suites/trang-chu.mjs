// Trang chủ học sinh (index.html): gọn — không thanh tiêu đề/lời chào, không huy hiệu, không dòng nhắc thừa;
// bỏ mục Học thêm ở thanh trái — 4 lối đi tiếp thành ô dưới dải Sân trường; cả khối giữa màn; chữ không rớt dòng/không bị cắt; thẻ cao theo nội dung (không vùng trống); nổi khối nhẹ; điện thoại không tràn ngang.
import { seed } from './_helpers.mjs';

// Trường giả đã mở bằng mã trường (roster.mode = 'school-code') — không dùng tên học sinh thật
const LOP = ['3A1', '3A2', '4A1', '4A2', '4A3', '5A1', '5A2', '5A3'];
export const SCHOOL_CODE_SEED = { code: 'TESTAA', data: { school: 'TH Thử Nghiệm', classes: Object.fromEntries(LOP.map((c) => [c, ['Học sinh A', 'Học sinh B', 'Học sinh C']])) } };

async function open(p, base, theme, extra) {
  await seed(p, base, Object.assign({ eduquiz_theme: theme }, extra));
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
      gap: [2, 3].map((n) => { const c = col(n), last = [...c.children].filter(vis).pop(); return Math.round(c.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom - parseFloat(getComputedStyle(c).paddingBottom)); }),
      shadow: getComputedStyle(col(1)).boxShadow,
      sanTxt: document.querySelector('#lobbySan .ls-chu')?.innerText.trim(),
      overX: document.documentElement.scrollWidth > innerWidth,
      // Sân trường ở chỗ trống dưới bước 2–3, cạnh bước 1; hàng 4 ô ở dưới cùng
      sanPos: (() => { const sr = san.getBoundingClientRect(), c1 = col(1).getBoundingClientRect(), c2 = col(2).getBoundingClientRect(), c3 = col(3).getBoundingClientRect(),
        t = document.getElementById('dailyChallengeBtn').getBoundingClientRect();
        return { ngang: Math.abs(sr.left - c1.left) <= 2 && Math.abs(sr.right - c3.right) <= 2 && sr.top >= c1.bottom,
          o4: t.top >= Math.max(sr.bottom, c1.bottom), cachB23: Math.round(sr.top - Math.max(c2.bottom, c3.bottom)) }; })(),
      vang: { bg: [getComputedStyle(col(1)).backgroundColor, getComputedStyle(col(2)).backgroundColor], nhan: getComputedStyle(document.getElementById('lobbyStep1'), '::after').content, chu: /Làm bước này/.test(document.body.innerText) },
      me: (() => { const m = document.querySelector('.lobby-me'); return vis(m) && !!m.querySelector('dl') && /—/.test(m.innerText); })(),
    };
  });
  check('Màn rộng: bỏ thanh tiêu đề (lời chào/thời tiết), huy hiệu, dòng "Bài học chỉ làm Ôn luyện", "Việc của em"',
    !r.hero && !r.badges && !/Chào buổi|Huy hiệu|Bài học chỉ làm Ôn luyện|Việc của em/.test(r.text), { hero: r.hero, badges: r.badges });
  check('Màn rộng: bỏ mục "Học thêm" ở thanh trái; 4 lối đi tiếp thành 1 hàng ô dưới dải Sân trường; nút sáng/tối ở hàng tên trang', r.noSide && r.below && r.row === 1 && r.theme, { noSide: r.noSide, below: r.below, row: r.row, theme: r.theme });
  check('Chưa chọn trường (bước 1 ngắn): Sân trường trải ngang dưới 3 khung, cách ≤ 24px; hàng 4 ô ở dưới cùng', r.sanPos.ngang && r.sanPos.o4 && r.sanPos.cachB23 <= 24, r.sanPos);
  check('Bỏ hẳn màu vàng: khung bước 1 cùng nền với khung khác, không nhãn "Làm bước này"', r.vang.bg[0] === r.vang.bg[1] && (r.vang.nhan === 'none' || r.vang.nhan === 'normal') && !r.vang.chu, r.vang);
  check('Thanh trái: "Kết quả của em" luôn hiện khung số liệu (— khi chưa chọn tên)', r.me);
  // Menu thầy cô (12/2026): ở đầu thanh trái, ngay trên Trang chủ; mở xuống, nổi, không đẩy thanh trái; chữ 1 dòng
  const st = await p.evaluate(async () => {
    const lab = document.querySelector('.lobby-side-top .lobby-staff-label'), nav = document.querySelectorAll('.lobby-side .lobby-nav')[1], home = document.querySelector('.lobby-side .lobby-nav');
    const truocHome = lab.getBoundingClientRect().bottom <= home.getBoundingClientRect().top;
    const before = [Math.round(lab.getBoundingClientRect().top), Math.round(nav.getBoundingClientRect().top)];
    lab.click(); await new Promise((x) => setTimeout(x, 200));
    const links = document.querySelector('.lobby-side-top .lobby-staff-links').getBoundingClientRect(), a = [...document.querySelectorAll('.lobby-side-top .lobby-staff-btn')];
    const side = document.querySelector('.lobby-side').getBoundingClientRect();
    const r = { before, after: [Math.round(lab.getBoundingClientRect().top), Math.round(nav.getBoundingClientRect().top)], truocHome, duoi: links.top >= lab.getBoundingClientRect().bottom - 1 && links.left >= side.left && links.right <= side.right,
      motDong: a.every((e) => e.getBoundingClientRect().height < 48 && e.scrollWidth <= e.clientWidth + 1), trongMan: links.top >= 0 && links.right <= innerWidth };
    lab.click(); return r;
  });
  const staffItems = await p.evaluate(() => [...document.querySelectorAll('#lobbyStaff .lobby-staff-btn')].map((a) => a.textContent.trim() + '|' + a.getAttribute('href')));
  check('Menu "Dành cho thầy cô": Trang giáo viên + Điểm danh + Gọi tên học sinh', staffItems.join() === 'Trang giáo viên|ic3-dashboard.html,Điểm danh|so-dau-bai.html?view=dd,Gọi tên học sinh|goi-ten.html', staffItems);
  check('Menu "Dành cho thầy cô": nút ở trên Trang chủ, mở xuống dưới nút, nằm trong thanh trái (không đè khung bước 1), thanh không xê dịch, mỗi dòng 1 dòng chữ', st.truocHome && st.duoi && st.before.join() === st.after.join() && st.motDong && st.trongMan, st);
  check('Màn rộng: khối bài phủ đủ chiều cao màn — không dải trống trên/dưới (≤ 24px)', r.space[0] <= 24 && r.space[1] <= 24, r.space);
  check('Thẻ cao theo nội dung: không vùng trống dưới nội dung bước 2, 3 (ngoài lề trong của thẻ, ≤ 24px)', r.gap.every((g) => g <= 24), { gap: r.gap, cols: r.cols });
  check('Nổi khối nhẹ: thẻ có bóng mềm 2 phía', (r.shadow.match(/rgba?\(/g) || []).length >= 2, r.shadow);
  check('Sân trường: chỉ còn tên (việc của em ở tên nút)', r.sanTxt === 'Sân trường', r.sanTxt);
  check('Màn rộng: không tràn ngang', !r.overX);
  await shot(p, 'trang-chu-toi.png');

  // Bài học: nút Kiểm tra khoá, lý do nằm trong nút
  const lock = await p.evaluate(() => { const b = document.getElementById('examModeTestBtn'); return { dis: b.disabled, sm: b.querySelector('small').textContent, note: !!document.getElementById('lobbyModeNote') }; });
  check('Bài học: nút Kiểm tra khoá, ghi "Không có ở Bài học" ngay trong nút, không thêm dòng chữ', !lock.dis || (lock.sm === 'Không có ở Bài học' && !lock.note), lock);
  // Chữ không rớt dòng, không bị cắt ("…") ở các cỡ màn rộng
  for (const [w, h] of [[1100, 760], [1366, 768], [1528, 697], [1600, 900], [1915, 990]]) {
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

  // Đã chọn trường → lớp → tên (như ảnh thầy gửi): vẫn cân — thanh trái thẳng hàng khối bài, 3 khung cùng đáy, không hố dưới nút Bắt đầu
  // 1528×697 = màn 1920×1080 phóng 125% của Windows (ảnh thầy gửi)
  for (const [w, h] of [[1915, 880], [1528, 697], [1366, 768]]) {
    await p.setViewport({ width: w, height: h });
    await open(p, base, 'dark', { eduquiz_school_code_v1: SCHOOL_CODE_SEED });
    await p.evaluate(async () => {
      const wait = (ms) => new Promise((x) => setTimeout(x, ms));
      const sc = document.getElementById('studentSchool'); if (!sc.value) { sc.value = [...sc.options].find((o) => o.value).value; sc.dispatchEvent(new Event('change', { bubbles: true })); await wait(500); }
      const cls = document.getElementById('studentClass');
      if (!cls.value) {
        const b = document.querySelector('.cp-classes button') || document.querySelector('.cp button'); b && b.click(); await wait(400);
        // lưới lớp đang mở (bước 1 cao): các nhóm trong bước 1 xếp liền (không hố giữa Trường và Lớp), Sân trường nằm dưới
        const q = (s) => document.querySelector(s).getBoundingClientRect(), sr = q('#lobbySan'), c1 = q('.lobby-col-1');
        const k = [...document.querySelector('.lobby-col-1').children].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
        let ho = 0; for (let i = 1; i < k.length; i++) ho = Math.max(ho, k[i].top - k[i - 1].bottom);
        window.__canhB1 = !!document.querySelector('.lobby-col-1 .cp-classes') && ho <= 24 && sr.top >= c1.bottom;
        const b2 = document.querySelector('.cp-classes button'); b2 && b2.click(); await wait(400);
      }
      const nm = document.getElementById('studentName'); if (!nm.value) { nm.value = [...nm.options].find((o) => o.value).value; nm.dispatchEvent(new Event('change', { bubbles: true })); await wait(400); }
    });
    await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await new Promise((x) => setTimeout(x, 300));
    const g = await p.evaluate(() => {
      const q = (s) => document.querySelector(s).getBoundingClientRect(), side = q('.lobby-side'), card = q('.lobby-card');
      const c = [1, 2, 3].map((n) => q('.lobby-col-' + n)), start = q('#btnStart'), san = q('#lobbySan');
      return { name: document.getElementById('studentName').value, side: [Math.round(side.top - card.top), Math.round(side.bottom - card.bottom)],
        day23: Math.round(Math.abs(c[1].bottom - c[2].bottom)), day1: Math.round(Math.abs(c[0].bottom - c[1].bottom)), sanSat: Math.round(san.top - c[0].bottom),
        hoStart: Math.round(c[2].bottom - start.bottom), canhB1: window.__canhB1, sanNgang: Math.abs(san.left - c[0].left) <= 2,
        lo: [1, 2, 3].map((n) => { const col = document.querySelector('.lobby-col-' + n), k = [...col.children].filter((e) => e.offsetParent && getComputedStyle(e).display !== 'none'), r = k.map((e) => e.getBoundingClientRect());
          let m = 0; for (let i = 1; i < r.length; i++) m = Math.max(m, r[i].top - r[i - 1].bottom); return Math.round(m); }), duoi: Math.round(innerHeight - card.bottom), tren: Math.round(card.top), logo: Math.round(q('.lobby-side-brand').top - side.top) };
    });
    check(`${w}×${h} đang chọn lớp: bước 1 không hố giữa các nhóm, Sân trường nằm dưới; đã chọn tên: Sân trường trải ngang, khoảng giữa các nhóm trong khung ≤ 120px, thanh trái thẳng hàng khối bài (±4px), logo không bị cắt, 3 khung cùng đáy, Sân trường ngay dưới (≤ 24px), nút Bắt đầu sát đáy khung, không dải trống`,
      !!g.name && g.canhB1 !== false && g.sanNgang && g.lo.every((x) => x <= 120) && Math.abs(g.side[0]) <= 4 && Math.abs(g.side[1]) <= 4 && g.logo >= 0 && g.day23 <= 2 && g.day1 <= 2 && g.sanSat >= 0 && g.sanSat <= 24 && g.hoStart <= 70 && g.duoi <= 24 && g.tren <= 24, g);
    await shot(p, `trang-chu-chon-ten-${w}.png`);
  }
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
