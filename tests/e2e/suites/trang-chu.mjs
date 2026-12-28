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

export default async function ({ base, page, check, shot, sleep }) {
  const p = await page({ width: 1915, height: 990 });
  await open(p, base, 'dark');
  const r = await p.evaluate(() => {
    const vis = (el) => !!el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
    const h = (s) => Math.round(document.querySelector(s).getBoundingClientRect().height);
    const hoc = document.getElementById('lobbySideHoc');
    const card = document.querySelector('.lobby-card').getBoundingClientRect();
    const col = (n) => document.querySelector('.lobby-col-' + n);
    return {
      hero: vis(document.querySelector('.lobby-hero')),
      text: document.body.innerText,
      badges: !!document.getElementById('lobbyBadges'),
      // 25/12/2026 bản 4: Luyện thêm (Thử thách, Góc học tập, Đấu trường, Thêm) ở thanh trái, xếp dọc; không còn dải Sân trường, không mục "Trang chủ"
      noSide: !document.getElementById('lobbyTools') && !/Học thêm/i.test(document.querySelector('.lobby-side').innerText) && !document.getElementById('lobbySan') && !/Trang chủ/.test(document.querySelector('.lobby-side').innerText),
      // chưa chọn tên: Luyện thêm + Kết quả của em ẩn (em làm xong việc chính trước); mục vẫn nằm sẵn trong thanh trái
      below: ['dailyChallengeBtn', 'learningHubBtn', 'arenaBtn', 'lobbyMoreBtn'].every((id) => hoc.contains(document.getElementById(id))) && !vis(hoc),
      row: 4,
      space: [Math.round(card.top), Math.round(innerHeight - card.bottom)],
      theme: !!document.querySelector('.lobby-side-brand #themeToggle'),
      cols: [h('.lobby-col-1'), h('.lobby-col-2'), h('.lobby-col-3')],
      // vùng trống trong thẻ: khoảng từ phần tử cuối cùng tới đáy thẻ
      gap: [2, 3].map((n) => { const c = col(n), last = [...c.children].filter(vis).pop(); return Math.round(c.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom - parseFloat(getComputedStyle(c).paddingBottom)); }),
      shadow: getComputedStyle(col(1)).boxShadow,
      overX: document.documentElement.scrollWidth > innerWidth,
      // 28/12/2026: 3 khung học sát mép trên, khung "Hỏi Ram" phủ phần còn lại xuống tới đáy
      giua: (() => { const c = [1, 2, 3].map((n) => col(n).getBoundingClientRect()), h = document.getElementById('lobbyHoi').getBoundingClientRect(), rc = document.querySelector('.lobby-card').getBoundingClientRect();
        return Math.round(Math.max(Math.abs(Math.min(...c.map((x) => x.top)) - rc.top), Math.abs(rc.bottom - h.bottom), Math.max(0, h.top - Math.max(...c.map((x) => x.bottom)) - 20))); })(),
      hoiMoDau: document.querySelector('#lobbyHoi .tg-tl').innerText,
      vang: { bg: [getComputedStyle(col(1)).backgroundColor, getComputedStyle(col(2)).backgroundColor], nhan: getComputedStyle(document.getElementById('lobbyStep1'), '::after').content, chu: /Làm bước này/.test(document.body.innerText) },
      me: !vis(document.querySelector('.lobby-me')),
    };
  });
  check('Màn rộng: bỏ thanh tiêu đề (lời chào/thời tiết), huy hiệu, dòng "Bài học chỉ làm Ôn luyện", "Việc của em"',
    !r.hero && !r.badges && !/Chào buổi|Huy hiệu|Bài học chỉ làm Ôn luyện|Việc của em/.test(r.text), { hero: r.hero, badges: r.badges });
  check('Màn rộng: thanh trái không còn "Trang chủ"; nhóm Luyện thêm (Thử thách, Góc học tập, Đấu trường, Thêm) nằm ở thanh trái, ẩn khi chưa chọn tên; bỏ dải Sân trường; nút sáng/tối ở hàng tên trang', r.noSide && r.below && r.row === 4 && r.theme, { noSide: r.noSide, below: r.below, row: r.row, theme: r.theme });
  check('Màn chính: 3 khung học ở trên, khung "Hỏi Ram" phủ tới đáy (không dải trống > 4px), nói ngay việc cần làm trước', r.giua <= 4 && /[Cc]họn|mã trường/.test(r.hoiMoDau), [r.giua, r.hoiMoDau]);
  check('Bỏ hẳn màu vàng: khung bước 1 cùng nền với khung khác, không nhãn "Làm bước này"', r.vang.bg[0] === r.vang.bg[1] && (r.vang.nhan === 'none' || r.vang.nhan === 'normal') && !r.vang.chu, r.vang);
  check('Thanh trái: chưa chọn tên thì ẩn "Kết quả của em" (không còn ô "—" vô nghĩa)', r.me);
  // Menu thầy cô (25/12/2026): xuống CUỐI thanh trái (đầu thanh để dành cho học sinh); mở ra vẫn nằm trong thanh, mục học sinh không xê dịch; chữ 1 dòng
  const st = await p.evaluate(async () => {
    const lab = document.querySelector('.lobby-side-foot .lobby-staff-label'), nav = document.querySelectorAll('.lobby-side .lobby-nav')[1], me = document.querySelector('.lobby-side .lobby-me');
    if (!lab) return { coNut: false };
    const sauHs = lab.getBoundingClientRect().top >= me.getBoundingClientRect().bottom - 1;
    const before = [Math.round(nav.getBoundingClientRect().top)];
    lab.click(); await new Promise((x) => setTimeout(x, 200));
    const links = document.querySelector('.lobby-side-foot .lobby-staff-links').getBoundingClientRect(), a = [...document.querySelectorAll('.lobby-side-foot .lobby-staff-btn')];
    const side = document.querySelector('.lobby-side').getBoundingClientRect();
    const r = { coNut: true, before, after: [Math.round(nav.getBoundingClientRect().top)], sauHs, trongThanh: links.left >= side.left - 1 && links.right <= side.right + 1 && links.bottom <= side.bottom + 1,
      motDong: a.every((e) => e.getBoundingClientRect().height < 48 && e.scrollWidth <= e.clientWidth + 1), trongMan: links.top >= 0 && links.right <= innerWidth };
    lab.click(); return r;
  });
  const staffItems = await p.evaluate(() => [...document.querySelectorAll('#lobbyStaff .lobby-staff-btn')].map((a) => a.textContent.trim() + '|' + a.getAttribute('href')));
  check('Menu "Dành cho thầy cô": Trang giáo viên + Điểm danh + Gọi tên học sinh', staffItems.join() === 'Trang giáo viên|ic3-dashboard.html,Điểm danh|so-dau-bai.html?view=dd,Gọi tên học sinh|goi-ten.html', staffItems);
  check('Menu "Dành cho thầy cô": ở cuối thanh trái (dưới phần của học sinh), mở ra nằm trong thanh, mục học sinh không xê dịch, mỗi dòng 1 dòng chữ', st.coNut && st.sauHs && st.trongThanh && st.before.join() === st.after.join() && st.motDong && st.trongMan, st);
  check('Màn rộng: khối bài phủ đủ chiều cao màn — không dải trống trên/dưới (≤ 24px)', r.space[0] <= 24 && r.space[1] <= 24, r.space);
  check('Thẻ cao theo nội dung: không vùng trống dưới nội dung bước 2, 3 (ngoài lề trong của thẻ, ≤ 24px)', r.gap.every((g) => g <= 24), { gap: r.gap, cols: r.cols });
  check('Nổi khối nhẹ: thẻ có bóng mềm 2 phía', (r.shadow.match(/rgba?\(/g) || []).length >= 2, r.shadow);
  check('Màn rộng: không tràn ngang', !r.overX);
  await shot(p, 'trang-chu-toi.png');

  // Bài học: nút Kiểm tra khoá, lý do nằm trong nút
  // 25/12/2026 (sảnh gọn): Bài học chỉ có Ôn luyện → ẩn cặp nút Ôn luyện / Kiểm tra, cột 3 hiện "Bài em sắp làm" (ghi Ôn luyện · không tính giờ)
  const lock = await p.evaluate(() => { const b = document.getElementById('examModeTestBtn'), g = document.getElementById('examModeToggle'), sum = document.getElementById('lobbySummary');
    return { dis: b.disabled, an: !g.offsetParent, sum: sum.offsetParent ? sum.innerText : '', note: !!document.getElementById('lobbyModeNote') }; });
  check('Bài học: ẩn cặp nút chế độ (không còn nút Kiểm tra mờ), "Bài em sắp làm" ghi Ôn luyện', !lock.dis || (lock.an && /Ôn luyện · không tính giờ/.test(lock.sum) && !lock.note), lock);
  // Chương trình + Cấp độ gọn thành 1 dòng, bấm Đổi mới hiện 2 ô chọn
  const ct = await p.evaluate(async () => { const l = document.getElementById('lobbyCt'), row = document.getElementById('categorySelect').closest('.form-row');
    const a = { line: !!l && !!l.offsetParent && l.querySelector('b').textContent, an: !row.offsetParent };
    l.querySelector('button').click(); await new Promise((r) => setTimeout(r, 50)); a.mo = !!row.offsetParent;
    l.querySelector('button').click(); await new Promise((r) => setTimeout(r, 50)); a.dong = !row.offsetParent; return a; });
  check('Chương trình + Cấp độ: 1 dòng tóm tắt, bấm Đổi mới hiện 2 ô, bấm Xong thu lại', ct.line && ct.an && ct.mo && ct.dong, ct);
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
      const els = [...document.querySelectorAll('#lobbyExtras :is(.ls-t b, .dc-open-text b), #examModeToggle .mt-mode-btn :is(b, small), .lobby-step, .cp button, .lobby-side .lobby-nav')]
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
        const q = (s) => document.querySelector(s).getBoundingClientRect(), c1 = q('.lobby-col-1');
        const k = [...document.querySelector('.lobby-col-1').children].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
        let ho = 0; for (let i = 1; i < k.length; i++) ho = Math.max(ho, k[i].top - k[i - 1].bottom);
        window.__canhB1 = !!document.querySelector('.lobby-col-1 .cp-classes') && ho <= 24 && c1.height > 0;
        const b2 = document.querySelector('.cp-classes button'); b2 && b2.click(); await wait(400);
      }
      const nm = document.getElementById('studentName'); if (!nm.value) { nm.value = [...nm.options].find((o) => o.value).value; nm.dispatchEvent(new Event('change', { bubbles: true })); await wait(400); }
    });
    await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await new Promise((x) => setTimeout(x, 300));
    const g = await p.evaluate(() => {
      const q = (s) => document.querySelector(s).getBoundingClientRect(), side = q('.lobby-side'), card = q('.lobby-card');
      const c = [1, 2, 3].map((n) => q('.lobby-col-' + n)), start = q('#btnStart'), rc = q('.lobby-card');
      return { name: document.getElementById('studentName').value, side: [Math.round(side.top - card.top), Math.round(side.bottom - card.bottom)],
        // chọn tên xong → chế độ nhanh: [khung chính (bước 3) | thẻ em (bước 1)] cùng hàng, bước 2 ẩn sau "Chọn bài khác"
        nhanh: document.querySelector('.lobby-card').classList.contains('is-nhanh') && !document.querySelector('.lobby-col-2').offsetParent,
        day1: Math.round(Math.abs(q('#lobbyHoi').bottom - c[2].bottom)), sanSat: Math.round(Math.max(Math.abs(c[0].top - rc.top), Math.abs(rc.bottom - c[2].bottom))),
        the: Math.round(Math.abs(q('#lobbyLoTrinh').bottom - c[2].top)), sach: document.querySelectorAll('#lobbyLoTrinh .lt-the').length, nho: document.querySelectorAll('#lobbyNho li').length, tranh: !!document.querySelector('#lobbyTranh svg')?.getBoundingClientRect().width,
        cuon: document.documentElement.scrollHeight - innerHeight, bien: document.querySelector('.lobby-side').scrollHeight - document.querySelector('.lobby-side').clientHeight,
        hoStart: Math.round(c[2].bottom - start.bottom), canhB1: window.__canhB1, sanNgang: c[2].right <= c[0].left + 1 && c[2].right <= q('#lobbyHoi').left + 1 && q('#lobbyTranh').right <= c[2].right,
        hoBai: Math.round(start.top - Math.max(q('#lobbyNho').bottom, q('#lobbyTranh').bottom)), lo: [1].map((n) => { const col = document.querySelector('.lobby-col-' + n), k = [...col.children].filter((e) => e.offsetParent && getComputedStyle(e).display !== 'none'), r = k.map((e) => e.getBoundingClientRect());
          let m = 0; for (let i = 1; i < r.length; i++) m = Math.max(m, r[i].top - r[i - 1].bottom); return Math.round(m); }), duoi: Math.round(innerHeight - card.bottom), tren: Math.round(card.top), logo: Math.round(q('.lobby-side-brand').top - side.top) };
    });
    check(`${w}×${h} đang chọn lớp: bước 1 không hố giữa các nhóm, Sân trường nằm dưới; đã chọn tên: 3 thẻ bìa dính trên trang bài, trang bài có 3 ý cần nhớ + tranh, bên phải là thẻ em và khung Hỏi Ram; hai cột cùng đáy, phủ hết chiều cao, không phải cuộn, thanh trái thẳng hàng (±4px) và không bị cắt`,
      !!g.name && g.nhanh && g.canhB1 !== false && g.sanNgang && g.lo.every((x) => x <= 120) && g.hoBai >= 8 && g.hoBai <= 170 && Math.abs(g.side[0]) <= 4 && Math.abs(g.side[1]) <= 4 && g.logo >= 0 && g.day1 <= 2 && g.sanSat <= 12 && g.the <= 2 && g.sach >= 2 && g.nho === 3 && g.tranh && g.cuon <= 0 && g.bien <= 0 && g.hoStart >= 0 && g.duoi <= 24 && g.tren <= 24, g);
    await shot(p, `trang-chu-chon-ten-${w}.png`);
  }
  check('Trang chủ: không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();

  // Phòng máy 1366×768, giao diện sáng
  const q = await page({ width: 1366, height: 768 });
  await open(q, base, 'light');
  const s = await q.evaluate(() => ({ overX: document.documentElement.scrollWidth > innerWidth, start: Math.round(document.getElementById('btnStart').getBoundingClientRect().bottom),
    tools: Math.round(document.getElementById('lobbyMoreBtn').getBoundingClientRect().bottom), vh: innerHeight }));
  check('1366×768: không tràn ngang, nút Bắt đầu và cả nhóm Luyện thêm nằm trong màn đầu', !s.overX && s.start <= s.vh && s.tools <= s.vh, s);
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

  // Chế độ "nhanh" (25/12/2026): máy nhớ em → 1 khung chính "Chào em · Bài em sắp làm · Bắt đầu", thẻ em bên cạnh;
  // chọn bài / chương trình / Ôn luyện–Kiểm tra gom vào "Chọn bài khác"
  const now = Date.now();
  const me = { eduquiz_school_code_v1: SCHOOL_CODE_SEED, eduquiz_me_v1: { s: 'TH Thử Nghiệm', c: '4A1', at: now, n: 'Học sinh B', nAt: now } };
  for (const [w, h, theme] of [[1366, 768, 'light'], [1915, 990, 'dark'], [390, 800, 'light']]) {
    const n = await page({ width: w, height: h });
    await open(n, base, theme, me);
    await sleep(500);
    const vis = (e) => !!e && !!e.offsetParent;
    const a = await n.evaluate(() => { const v = (e) => !!e && !!e.offsetParent, c2 = document.querySelector('.lobby-col-2'), b = document.getElementById('btnStart').getBoundingClientRect();
      return { nhanh: document.querySelector('.lobby-card').classList.contains('is-nhanh'), chao: /Chào/.test(document.querySelector('.lobby-col-3').innerText), c2: v(c2), mode: v(document.getElementById('examModeToggle')),
        start: !document.getElementById('btnStart').disabled && b.bottom <= innerHeight && b.top >= 0, doi: v(document.getElementById('lobbyDoiBai')), tit: document.querySelector('.lobby-col-3 .ls-title')?.textContent || '',
        hoc: innerWidth < 1100 || (['dailyChallengeBtn', 'learningHubBtn', 'arenaBtn', 'lobbyMoreBtn'].every((id) => { const e = document.getElementById(id); return e.offsetParent && e.closest('#lobbySideHoc'); })
          && new Set(['dailyChallengeBtn', 'learningHubBtn', 'arenaBtn', 'lobbyMoreBtn'].map((id) => Math.round(document.getElementById(id).getBoundingClientRect().top))).size === 4 && !!document.querySelector('.lobby-me').offsetParent),
        overX: document.documentElement.scrollWidth > innerWidth, fs: Math.min(...[...document.querySelectorAll('.lobby-chao, .lobby-doi-bai, .lobby-col-3 .ls-meta span')].filter(v).map((e) => parseFloat(getComputedStyle(e).fontSize))) }; });
    check(`Chế độ nhanh ${w}px: không dòng chào thừa (tên đã ở thẻ em), bài em sắp làm + Bắt đầu bấm được ngay trong màn đầu; khung chọn bài và Ôn luyện/Kiểm tra ẩn sau "Chọn bài khác"; chữ ≥14px, không tràn ngang`,
      a.nhanh && !a.chao && a.hoc && !a.c2 && !a.mode && a.start && a.doi && a.tit.length > 3 && !a.overX && a.fs >= 14, a);
    await n.evaluate(() => document.getElementById('lobbyDoiBai').click()); await sleep(300);
    const o = await n.evaluate(() => { const v = (e) => !!e && !!e.offsetParent; return { c2: v(document.querySelector('.lobby-col-2')), mode: v(document.getElementById('examModeToggle')), khoa: document.getElementById('examModeTestBtn').disabled, tab: v(document.getElementById('mtModeToggle')), nut: document.getElementById('lobbyDoiBai').getAttribute('aria-expanded') }; });
    await shot(n, `trang-chu-nhanh-mo-${w}.png`);
    // Bài chọn sẵn đổi theo tuần học (lobby-today-lesson.js): tuần Bài học thì ẩn cặp nút, tuần Ôn tập / Kiểm tra thì hiện.
    // Bấm chuột thật: trang chỉ giữ lựa chọn của em khi cú bấm là thật (isTrusted).
    const nhom = async (id) => { await n.click('#mtModeToggle [data-mode="' + id + '"]'); await sleep(300);
      return n.evaluate(() => ({ nhom: document.querySelector('#mtModeToggle .is-active')?.dataset.mode, mode: !!document.getElementById('examModeToggle').offsetParent, bai: document.getElementById('minitestSelect').value })); };
    const kt = await nhom('exam'), bh = await nhom('bai'), cd = await nhom('topic');
    await n.evaluate(() => document.getElementById('lobbyDoiBai').click()); await sleep(200);
    const d = await n.evaluate(() => !document.querySelector('.lobby-col-2').offsetParent && !document.getElementById('examModeToggle').offsetParent);
    check(`Chế độ nhanh ${w}px: bấm "Chọn bài khác" → hiện nhóm bài; nhóm Kiểm tra, Chủ đề có Ôn luyện/Kiểm tra, nhóm Bài học thì không; bấm "Thu gọn" → ẩn lại`,
      o.c2 && o.mode === !o.khoa && o.tab && o.nut === 'true' && kt.nhom === 'exam' && kt.mode && !!kt.bai && bh.nhom === 'bai' && !bh.mode && cd.nhom === 'topic' && cd.mode && d, { o, kt, bh, cd, d });
    await shot(n, `trang-chu-nhanh-${w}.png`);
    check(`Chế độ nhanh ${w}px: không lỗi JS`, !n.errors.length, n.errors);
    await n.closeAll();
  }

  // ── 28/12/2026: bài theo sổ lớp + khung Hỏi Ram. Tiến độ gieo sẵn trên máy → không gọi mạng ──
  const hq = new Date(now - 864e5), ngay = `${hq.getFullYear()}-${String(hq.getMonth() + 1).padStart(2, '0')}-${String(hq.getDate()).padStart(2, '0')}`;
  const so = { ...me, eduquiz_tien_do_v1: { code: 'TESTAA', at: now, classes: { 4.1: { n: 7, d: ngay, b: ['Bài 6. Phần mềm', 'Bài 7. Mạng', 'Bài 8. Kết nối các thiết bị', ''] } } } };
  for (const [w, h, theme] of [[1366, 650, 'light'], [390, 800, 'dark']]) {
    const n = await page({ width: w, height: h }), goi = [];
    n.on('request', (r) => { if (!r.url().startsWith(base) && /script\.google|firestore|googleapis\.com\/(?!css)/.test(r.url())) goi.push(r.url().slice(0, 80)); });
    await open(n, base, theme, so); await sleep(600);
    const a = await n.evaluate(() => ({ the: [...document.querySelectorAll('.lt-the')].map((e) => e.innerText.replace(/\s+/g, ' ')), bai: document.getElementById('minitestSelect').value, chon: document.querySelector('.lt-the[aria-pressed="true"]')?.dataset.the, nhan: document.getElementById('lobbySummary').dataset.nhan }));
    check(`Theo sổ lớp ${w}px: buổi trước dạy Bài 7 → Vừa học Bài 7, Hôm nay Bài 8 (chọn sẵn), Chuẩn bị là mục kế tiếp`, /Bài 7/.test(a.the[0]) && /Bài 8/.test(a.the[1]) && a.the.length === 3 && /^Bài 8\./.test(a.bai) && a.chon === 'nay' && /sổ lớp 4A1/.test(a.nhan), a);
    await n.click('.lt-the[data-the="vua"]'); await sleep(300);
    const v = await n.evaluate(() => ({ bai: document.getElementById('minitestSelect').value, chon: document.querySelector('.lt-the[aria-pressed="true"]')?.dataset.the, nho: document.querySelectorAll('#lobbyNho li').length, start: document.getElementById('btnStart').disabled }));
    check(`Bấm thẻ "Vừa học" ${w}px → mở đúng bài đó, có 3 ý cần nhớ, Bắt đầu bấm được`, /^Bài 7\./.test(v.bai) && v.chon === 'vua' && v.nho === 3 && !v.start, v);
    const hoi = async (chu, k = '#lobbyHoi') => { await n.evaluate((s, x) => { document.querySelector(s + ' input').value = x; document.querySelector(s + ' form').requestSubmit(); }, k, chu); await sleep(120); return n.evaluate((s) => [...document.querySelectorAll(s + ' .tg-tl')].pop().innerText, k); };
    // Đúng phân phối chương trình trong sổ (60 tiết), Ram làm mẫu từng bước
    const pp = await n.evaluate(() => ({ tiet: document.querySelector('.lt-tiet')?.innerText || '', toi: document.querySelector('.lt-the[data-the="toi"]').innerText, cat: [...document.querySelectorAll('.lt-the :is(b, span)')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible').length }));
    check(`Thẻ bài ${w}px: sau Bài 8 của khối 4 là Ôn tập 1 như trong sổ, ghi tiết trên tổng 60, tên thẻ không bị cắt`, /Ôn tập 1/.test(pp.toi) && !pp.cat && (w < 760 || /^Tiết \d+ trên 60$/.test(pp.tiet.trim())), pp);
    for (const [ten, dich] of [['on', 'btnStart'], ['thi', 'lobbyDoiBai']]) {
      await n.evaluate((x) => document.querySelector('#lobbyHoi [data-mau="' + x + '"]').click(), ten);
      const buoc = [];
      for (let i = 0; i < 9; i++) { await sleep(i ? 60 : 1500);
        const b = await n.evaluate(() => { const d = document.querySelector('.lm'), r = d.getBoundingClientRect(); return { mo: d.open, giua: Math.abs(r.left + r.right - innerWidth) < 4 && r.left >= 0 && r.top >= 0 && r.bottom <= innerHeight + 1, cuon: d.scrollHeight - d.clientHeight, ngang: d.scrollWidth - d.clientWidth, chu: d.querySelector('.lm-chu').textContent, cuoi: d.querySelector('.lm-toi').textContent === 'Em đã hiểu',
          fs: Math.min(...[...d.querySelectorAll('.lm-chu, .lm-buoc, .lm-kinh :is(small, b, p, span, em)')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize))) }; });
        buoc.push(b); await n.keyboard.press('Enter'); if (b.cuoi) break; }
      await sleep(200);
      const cuoi = await n.evaluate((x) => ({ dong: !document.querySelector('.lm').open, chi: document.getElementById(x).classList.contains('tg-chi') && document.activeElement.id === x }), dich);
      check(`Ram làm mẫu "${ten}" ${w}px: 7 bước, mỗi bước một lời, hộp ở giữa và vừa màn, chữ ≥14px; xem xong thì chỉ đúng nút cần bấm`, buoc.length === 7 && new Set(buoc.map((b) => b.chu)).size === 7 && buoc.every((b) => b.mo && b.giua && b.cuon <= 1 && b.ngang <= 1 && b.fs >= 14) && cuoi.dong && cuoi.chi, { cuoi, xau: buoc.filter((b) => !(b.mo && b.giua && b.cuon <= 1 && b.ngang <= 1 && b.fs >= 14)), n: buoc.length });
    }
    const nhac = await n.evaluate(async () => { const e = document.querySelector('#lobbyHoi .tg-ram'), l = () => [...document.querySelectorAll('#lobbyHoi .tg-tl')], a = l().length; e.click(); const x = l().pop().innerText; e.click(); const y = l().pop().innerText; return { them: l().length - a, x, y }; });
    check(`Bấm vào Ram ${w}px: Ram nhắc một câu, bấm nữa thì đổi câu, không dồn đống`, nhac.them === 1 && nhac.x !== nhac.y && nhac.x.length > 8, nhac);
    const t1 = await hoi('hom nay hoc gi'), t2 = await hoi('bluetooth là gì?');
    check(`Hỏi Ram ${w}px: gõ không dấu vẫn hiểu, trả lời đúng bài hôm nay; hỏi nội dung thì chỉ ra bài`, /Bài 8/.test(t1) && /Bài 8/.test(t2), [t1, t2]);
    await n.evaluate(() => document.getElementById('btnStart').click());
    await n.waitForFunction(() => document.querySelectorAll('#qGrid .q-btn').length > 0 && document.querySelector('#exam').offsetHeight > 0, { timeout: 15000 }); await sleep(500);
    await n.click('#tgNut'); await sleep(300);
    const cach = await hoi('Câu này làm thế nào?', '#tgBai'), dapan = await hoi('cho em đáp án', '#tgBai');
    const e = await n.evaluate(() => { const b = document.getElementById('tgBai').getBoundingClientRect(), o = [...document.querySelectorAll('#q-body :is(.option, .opt, button, label)')].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect());
      const nav = document.querySelector('#exam .sidebar').getBoundingClientRect(), nut = document.getElementById('tgNut').getBoundingClientRect();
      return { trong: b.left >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1, che: innerWidth >= 1100 ? o.filter((r) => r.right > b.left + 1).length : 0, de: nut.left < nav.right - 1 && nut.top < nav.bottom && nut.bottom > nav.top && innerWidth < 720, fs: Math.min(...[...document.querySelectorAll('#tgBai :is(p, li, .tg-goi button, input)')].map((x) => parseFloat(getComputedStyle(x).fontSize))) }; });
    check(`Hỏi Ram lúc làm bài ${w}px: chỉ cách làm dạng câu đang mở, không nói đáp án; khung nằm trong màn, không che đáp án (màn rộng), nút không đè dải số câu, chữ ≥14px`, /^Dạng câu/.test(cach) && /không nói đáp án/.test(dapan) && e.trong && !e.che && !e.de && e.fs >= 14, { cach, dapan, e });
    await shot(n, `trang-chu-hoi-ram-${w}.png`);
    // Xem mẫu ngay lúc làm bài: phím tắt của bài không chạy, đóng lại thì bài còn nguyên
    await hoi('Câu này làm thế nào?', '#tgBai'); await n.evaluate(() => [...document.querySelectorAll('#tgBai .tg-log [data-mau]')].pop().click()); await sleep(200);
    const truocMau = await n.evaluate(() => document.querySelector('.lm').open); await n.keyboard.press('a'); await n.keyboard.press('f'); await n.keyboard.press('Escape'); await sleep(200);
    const mauBai = await n.evaluate(() => ({ dong: !document.querySelector('.lm').open, lam: document.getElementById('legendAnswered').textContent.trim(), co: document.getElementById('legendFlagged').textContent.trim(), cau: State.current, khung: !document.getElementById('tgBai').hidden }));
    check(`Xem Ram làm mẫu lúc làm bài ${w}px: gõ phím không chọn đáp án hay đánh dấu, Esc chỉ đóng hộp mẫu`, truocMau && mauBai.dong && mauBai.lam === '0' && mauBai.co === '0' && mauBai.cau === 0 && mauBai.khung, { truocMau, mauBai });
    await n.click('.tg-dong'); check(`Đóng khung hỏi ${w}px`, await n.evaluate(() => document.getElementById('tgBai').hidden && document.activeElement.id === 'tgNut'));
    check(`Theo sổ lớp + Hỏi Ram ${w}px: không gọi Apps Script / Firestore, không lỗi JS`, !goi.length && !n.errors.length, [goi, n.errors]);
    await n.closeAll();
  }
}
