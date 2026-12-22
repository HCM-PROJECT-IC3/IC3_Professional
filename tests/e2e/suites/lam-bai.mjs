// Trang chủ + trang làm bài: chữ đáp án đang chọn luôn đọc được (thường / Chữ to, nền sáng / tối), không tràn, không thanh cuộn ngang.
export default async function ({ base, page, check, shot, sleep }) {
  // Máy phòng tin trường thường tắt hiệu ứng (prefers-reduced-motion): bấm ô số câu / đáp án nhiều lần không để lại vòng tròn ố
  for (const motion of ['reduce', 'no-preference']) {
    const p = await page({ width: 1366, height: 650 });
    await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }]);
    await p.setRequestInterception(true);
    p.on('request', (r) => (r.url().startsWith(base) || r.url().startsWith('data:') || r.url().startsWith('blob:') ? r.continue() : r.abort()));
    await p.goto(base + 'index.html', { waitUntil: 'load' });
    await sleep(1800);
    await p.evaluate(() => {
      const raw = [1, 2, 3, 4].map((i) => ({ type: 'single', question: 'Câu ' + i, options: ['A', 'B', 'C'], correct: ['A'] }));
      State.questions = prepareQuestions(raw, { keepOrder: true });
      State.examMode = 'practice'; State.session = { qTimes: {}, qStart: {}, clicks: 0, gameBreakPoints: [], gameBreaksDone: new Set() };
      document.getElementById('lobby').style.display = 'none'; document.getElementById('exam').style.display = 'flex';
      buildSidebar(); renderQuestion(0);
    });
    await sleep(400);
    for (let i = 0; i < 4; i++) {
      for (const sel of ['#exam .option-btn', `#qGrid .q-btn:nth-child(${(i % 4) + 1})`]) {
        const el = await p.$(sel); if (!el) continue;
        const b = await el.boundingBox(); if (b) await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
        await sleep(150);
      }
    }
    await sleep(1200);
    const left = await p.evaluate(() => document.querySelectorAll('.mo-ripple').length);
    check(`bấm nhiều lần (hiệu ứng: ${motion}): không còn vòng gợn sóng đọng lại thành vết ố`, left === 0, left);
    await p.close();
  }
  for (const theme of ['light', 'dark']) {
    const p = await page({ width: 1366, height: 650 });
    await p.setRequestInterception(true);
    p.on('request', (r) => (r.url().startsWith(base) || r.url().startsWith('data:') || r.url().startsWith('blob:') ? r.continue() : r.abort()));
    await p.goto(base + 'index.html', { waitUntil: 'load' });
    await p.evaluate((t) => localStorage.setItem('eduquiz_theme', t), theme);
    await p.goto(base + 'index.html', { waitUntil: 'load' });
    await sleep(1800);
    check(`${theme}: cột trái trang chủ không có thanh cuộn ngang`, await p.evaluate(() => { const e = document.querySelector('.lobby-side'); return e.offsetHeight - e.clientHeight <= 2; }));
    await p.evaluate(() => {
      const raw = [{ type: 'single', question: 'Thiết bị nào dùng để gõ chữ?', options: ['Bàn phím', 'Màn hình', 'Loa', 'Máy in'], correct: ['Bàn phím'] },
        { type: 'single', question: 'Câu thứ hai', options: ['Một', 'Hai'], correct: ['Một'] }];
      State.questions = prepareQuestions(raw, { keepOrder: true });
      State.examMode = 'practice'; State.session = { qTimes: {}, qStart: {}, clicks: 0, gameBreakPoints: [], gameBreaksDone: new Set() };
      document.getElementById('lobby').style.display = 'none'; document.getElementById('exam').style.display = 'flex';
      buildSidebar(); renderQuestion(0);
    });
    await sleep(500);
    for (const big of [true, false]) {
      await p.evaluate((b) => { document.body.classList.toggle('kid-mode', b); }, big);
      await p.evaluate(() => { const b = document.querySelector('#exam .option-btn'); if (!b.classList.contains('selected')) b.click(); });
      await sleep(600);
      const r = await p.evaluate(() => {
        const el = document.querySelector('#exam .option-btn.selected'); if (!el) return null;
        const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const px = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
        const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
        const cs = getComputedStyle(el), a = lum(px(cs.color)), b = lum(px(cs.backgroundColor));
        return +((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(1);
      });
      check(`${theme}, ${big ? 'Chữ to' : 'chữ thường'}: đáp án đang chọn đọc rõ (tương phản ≥ 4,5)`, r >= 4.5, r);
      await shot(p, `lam-bai-${theme}${big ? '-to' : ''}.png`, { fullPage: false });
    }
    // Ôn luyện, bấm Kiểm tra: dòng Đúng/Sai + ô đáp án đúng (xanh lá) + ô chọn sai (đỏ) cùng nằm trong màn, không phải kéo
    // (trước 12/2026: kết quả nằm dưới đáp án, tự cuộn xuống làm khuất các ô vừa tô). Cả Chữ to lẫn chữ thường.
    for (const big of [true, false]) {
      await p.evaluate((b) => {
        localStorage.setItem('eduquiz_kidmode', b ? 'on' : 'off'); // js/kid-mode.js đặt lại lớp kid-mode theo lựa chọn này mỗi lần vẽ câu
        document.body.classList.toggle('kid-mode', b);
        const raw = [{ type: 'multi', question: 'Những cách nào điện thoại thông minh có thể kết nối với Internet? (Chọn 2)', options: ['Wifi', 'USB', 'Gói dữ liệu từ nhà cung cấp dịch vụ di động', 'Ethernet'],
          correct: ['Wifi', 'Gói dữ liệu từ nhà cung cấp dịch vụ di động'], explanation: 'Điện thoại vào Internet qua Wifi hoặc gói dữ liệu di động của nhà mạng; Ethernet cần cổng cắm dây mà điện thoại không có, còn USB chỉ dùng để truyền file hoặc sạc.' }];
        for (let i = 2; i <= 16; i++) raw.push({ type: 'single', question: 'Câu ' + i, options: ['Một', 'Hai'], correct: ['Một'] });
        State.questions = prepareQuestions(raw, { keepOrder: true }); State.answers = {}; State.checked = {}; State.flags = new Set();
        buildSidebar(); renderQuestion(0);
        const opts = [...document.querySelectorAll('#exam .option-btn')];
        opts.find((o) => o.textContent.includes('Wifi')).click(); opts.find((o) => o.textContent.includes('USB')).click();
      }, big);
      await sleep(300);
      await p.evaluate(() => document.querySelector('#exam .btn-check-answer').click());
      await sleep(900);
      const r = await p.evaluate(() => {
        const navTop = document.querySelector('#exam .q-nav').getBoundingClientRect().top;
        const inView = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); return b.top >= 0 && b.bottom <= navTop + 1; };
        const ok = document.querySelector('#exam .option-btn.kid-correct'), bad = document.querySelector('#exam .option-btn.kid-wrong');
        const bg = (el) => el && getComputedStyle(el).backgroundColor;
        return { banner: inView(document.querySelector('.q-check-banner')), dung: inView(ok), sai: inView(bad),
          mauKhac: !!ok && !!bad && bg(ok) !== bg(bad) && bg(bad) !== getComputedStyle(document.querySelector('#exam .option-btn:not(.kid-correct):not(.kid-wrong)')).backgroundColor };
      });
      check(`${theme}, ${big ? 'Chữ to' : 'chữ thường'}: bấm Kiểm tra — Đúng/Sai, ô đúng, ô sai cùng trong màn, không kéo; ô sai khác màu ô đúng`, r.banner && r.dung && r.sai && r.mauKhac, r);
      await shot(p, `kiem-tra-${theme}${big ? '-to' : ''}.png`, { fullPage: false });
    }
    // Cột số câu thu gọn: 16 câu vừa trọn, không phải cuộn
    await p.evaluate(() => { toggleSidebar(); });
    await sleep(450);
    const thuGon = await p.evaluate(() => { const s = document.getElementById('examSidebar'); return s.scrollHeight - s.clientHeight; });
    check(`${theme}: cột số câu thu gọn — 16 câu không phải cuộn`, thuGon <= 2, thuGon);
    await p.evaluate(() => { toggleSidebar(); localStorage.removeItem('ic3_sidebar_collapsed'); });
    await sleep(450); // chờ cột mở rộng xong (hiệu ứng .28s) rồi mới đo nhãn bên dưới
    // Câu có hình: thấy trọn đề + hình + MỌI đáp án trong 1 màn, không cuộn (trước 12/2026: hình cao 64% màn đẩy đáp án xuống
    // dưới thanh nút). Hàng nút đáy không tràn ngang ở laptop/tablet 1024 khi có chip "Còn N mục chưa nối" (trước: Nộp bài lòi ra).
    const imgQs = [
      { type: 'multi', question: 'Đâu là ba thiết bị nhập khi được kết nối với máy tính không có màn hình? (Chọn 3)', imageUrl: 'img/img-c333f1414e89ae897a66763dabf194edd4a0c421.webp',
        options: ['Chuột (Mouse)', 'Bàn phím (Keyboard)', 'Micro (Microphone)', 'Màn hình (Monitor)', 'Loa (Speakers)', 'Máy in (Printer)'], correct: ['Chuột (Mouse)', 'Bàn phím (Keyboard)', 'Micro (Microphone)'] },
      { type: 'matching', question: 'Quan sát hình. Đánh giá hình ảnh bên dưới và xác định từng loại kết nối.', imageUrl: 'img/img-34350712bec273716f19f21fb806b935506a64ff.webp',
        pairs: [{ left: 'Dây cáp bên phải (màu xanh dương)', right: 'Đầu nối Micro USB' }, { left: 'Dây cáp ở giữa (màu đen)', right: 'Đầu nối USB-C' }, { left: 'Dây cáp bên trái (màu xám)', right: 'Đầu nối Lightning' }] },
    ];
    for (const [w, h] of [[1912, 800], [1366, 768], [1024, 768], [768, 1024]]) {
      for (const big of [true, false]) {
        await p.setViewport({ width: w, height: h });
        const r = await p.evaluate(async (qs, b) => {
          localStorage.setItem('eduquiz_kidmode', b ? 'on' : 'off');
          State.questions = prepareQuestions(qs, { keepOrder: true }); State.answers = {}; State.checked = {}; State.matching = {};
          buildSidebar();
          const out = [];
          for (let i = 0; i < qs.length; i++) {
            renderQuestion(i);
            await Promise.all([...document.querySelectorAll('#qPanel img')].map((im) => im.complete ? 0 : new Promise((ok) => { im.onload = im.onerror = ok; })));
            await new Promise((ok) => setTimeout(ok, 300));
            const panel = document.getElementById('qPanel');
            out.push({ loai: qs[i].type, cuon: panel.scrollHeight - panel.clientHeight, ngang: panel.scrollWidth - panel.clientWidth, docNgang: document.documentElement.scrollWidth - innerWidth });
          }
          return out;
        }, imgQs, big);
        const ok = r.every((x) => x.cuon <= 2 && x.ngang <= 1 && x.docNgang <= 0);
        check(`${theme}, ${w}×${h}, ${big ? 'Chữ to' : 'chữ thường'}: câu có hình thấy trọn đề + hình + đáp án, không cuộn, không tràn ngang`, ok, r);
      }
    }
    // Điện thoại dọc + xoay ngang (đợt 5): dải số câu nằm CHUNG hàng "Câu x/y" (không chiếm hàng riêng) và bấm được;
    // câu Đúng/Sai 3 dòng thấy trọn, không cuộn; xoay ngang thì đề + đáp án không bị đẩy dưới thanh nút.
    const tfQ = { type: 'truefalse', question: 'Với mỗi câu phát biểu về sự khác biệt giữa mạng có dây và không dây, hãy chọn Đúng hoặc Sai.',
      statements: [{ text: 'Kết nối Wi-Fi được mã hóa an toàn hơn so với kết nối Ethernet.', answer: 'false' }, { text: 'Kết nối Ethernet thường cung cấp tốc độ kết nối mạng nhanh hơn kết nối Wi-Fi.', answer: 'true' },
        { text: 'Kết nối Wi-Fi thường ít xảy ra độ trễ khi truyền dữ liệu hơn so với kết nối Ethernet.', answer: 'false' }], label_true: 'Đúng', label_false: 'Sai' };
    for (const [w, h] of [[390, 844], [360, 740], [844, 390], [667, 375]]) {
      await p.setViewport({ width: w, height: h });
      const r = await p.evaluate(async (q) => {
        localStorage.setItem('eduquiz_kidmode', 'off');
        State.questions = prepareQuestions([q, q, q], { keepOrder: true }); State.answers = {}; State.checked = {};
        buildSidebar(); renderQuestion(0);
        await new Promise((ok) => setTimeout(ok, 400));
        const panel = document.getElementById('qPanel'), row = document.querySelector('#exam .exam-progress-row').getBoundingClientRect();
        const b = document.getElementById('qbtn-1').getBoundingClientRect();
        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return { cuon: panel.scrollHeight - panel.clientHeight, chungHang: b.top >= row.top - 1 && b.bottom <= row.bottom + 1,
          bamDuoc: !!hit?.closest('#qbtn-1'), docNgang: document.documentElement.scrollWidth - innerWidth };
      }, tfQ);
      check(`${theme}, điện thoại ${w}×${h}: dải số câu chung hàng "Câu x/y", bấm được; câu Đúng/Sai 3 dòng không cuộn`, r.cuon <= 2 && r.chungHang && r.bamDuoc && r.docNgang <= 0, r);
    }
    await p.setViewport({ width: 1366, height: 650 });
    await p.evaluate(() => localStorage.removeItem('eduquiz_kidmode'));
    const leg = await p.evaluate(() => [...document.querySelectorAll('#exam .legend--counts span')].filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right > e.parentElement.getBoundingClientRect().right + 1; }).map((e) => e.textContent));
    check(`${theme}: nhãn Đã làm, Đánh dấu, Chưa làm nằm gọn trong ô`, !leg.length, leg);
    // Màn kết quả kiểu phiếu điểm (css/result-flat.css): Làm tiếp nằm TRÊN danh sách câu, mỗi nút một khối gọn, không tràn
    for (const w of [1366, 375]) {
      await p.setViewport({ width: w, height: w > 400 ? 650 : 800 });
      await p.evaluate(() => {
        const details = State.questions.map((q, i) => ({ num: i + 1, status: i ? 'skipped' : 'incorrect', text: q.question }));
        showResult({ correct: 0, incorrect: 1, skipped: details.length - 1, total: details.length, details }, { valid: true, flags: [] });
        window.dispatchEvent(new CustomEvent('edu:exam-graded', { detail: { details } }));
      });
      await sleep(400);
      const r = await p.evaluate(() => {
        const top = (s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1;
        const nut = [...document.querySelectorAll('#result .rc-next > .btn-retry:not([hidden])')];
        return { thuTu: top('#result .rc-next') > 0 && top('#result .rc-next') < top('#reviewList') && top('#reviewList') < top('#result .rc-more'),
          nut: nut.length, gon: nut.every((b) => b.querySelector('.rc-bt') && b.getBoundingClientRect().height <= 64),
          tran: document.documentElement.scrollWidth > innerWidth + 1, hopLe: document.getElementById('integrityBadge').classList.contains('is-ok') };
      });
      check(`${theme}, ${w}px: kết quả — Làm tiếp trên danh sách câu, ${r.nut} nút gọn, không tràn ngang`, r.thuTu && r.nut >= 2 && r.gon && !r.tran && r.hopLe, r);
      // 21/12/2026: màn kết quả phủ hết bề ngang, không còn trò chơi cuối bài, mảnh giấy dán không che nhau ra ngoài màn (css/y2k.css)
      const y = await p.evaluate(() => {
        const R = document.getElementById('result'), c = R.querySelector('.result-card').getBoundingClientRect();
        const giay = [...R.querySelectorAll('#resultSlips .y2k-giay')].map((e) => e.getBoundingClientRect());
        return { rong: c.width / innerWidth, tro: /Giải lao|Chim Vượt|Hành trình IC3/.test(R.innerText) || !!document.querySelector('#marioFlappyModalOverlay'), nen: !!R.querySelector('canvas.y2k-nen'),
          giay: giay.length, lot: giay.every((r) => r.width > 0 && r.left >= 0 && r.right <= innerWidth), cuon: document.documentElement.scrollHeight - innerHeight };
      });
      check(`${theme}, ${w}px: kết quả phủ màn, có nền và giấy dán, không còn trò chơi cuối bài`, y.rong > .9 && !y.tro && y.nen && y.giay === 3 && y.lot && (w < 1000 || y.cuon <= 0), y);
      await shot(p, `ket-qua-${theme}-${w}.png`, { fullPage: false });
    }
    check(`${theme}: không lỗi JS`, !p.errors.length, p.errors);
    await p.closeAll();
  }

  // Cột số câu dọc khi thu/phóng (ảnh thầy gửi, màn 1920×1080 phóng 125% = 1528×697): ô vừa khít chiều cao cột —
  // không cuộn với đề ≤ 40 câu, chữ số ≥ 14px không rớt dòng/không bị cắt, ít câu thì ô to, thu gọn không còn ô 27px.
  for (const n of [12, 40]) {
    const p = await page({ width: 1528, height: 697 });
    await p.setRequestInterception(true);
    p.on('request', (r) => (r.url().startsWith(base) || r.url().startsWith('data:') || r.url().startsWith('blob:') ? r.continue() : r.abort()));
    await p.goto(base + 'index.html', { waitUntil: 'load' });
    await sleep(1800);
    await p.evaluate((n) => {
      try { localStorage.removeItem('ic3_sidebar_collapsed'); } catch (e) { /* */ }
      const raw = Array.from({ length: n }, (_, i) => ({ type: 'single', question: 'Câu ' + (i + 1), options: ['A', 'B', 'C'], correct: ['A'] }));
      State.questions = prepareQuestions(raw, { keepOrder: true });
      State.examMode = 'practice'; State.session = { qTimes: {}, qStart: {}, clicks: 0, gameBreakPoints: [], gameBreaksDone: new Set() };
      document.getElementById('lobby').style.display = 'none'; document.getElementById('exam').style.display = 'flex';
      buildSidebar(); renderQuestion(0);
    }, n);
    for (const st of ['mở', 'thu gọn']) {
      await sleep(400);
      const r = await p.evaluate(() => {
        const g = document.getElementById('qGrid'), sb = document.getElementById('examSidebar'), body = sb.parentElement.getBoundingClientRect();
        const b = [...g.querySelectorAll('.q-btn')], last = b[b.length - 1].getBoundingClientRect(), gr = g.getBoundingClientRect();
        const lines = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size; };
        return { size: Math.round(b[0].getBoundingClientRect().height), font: parseFloat(getComputedStyle(b[0]).fontSize),
          cuon: g.scrollHeight > g.clientHeight + 1, hetSo: last.bottom <= gr.bottom + 1, motDong: b.every((x) => lines(x) === 1 && x.scrollWidth <= x.clientWidth + 1),
          cao: Math.round(sb.getBoundingClientRect().bottom - body.bottom) };
      });
      const to = st === 'mở' ? (n <= 12 ? 56 : 34) : 30;
      check(`cột số câu ${n} câu, ${st}: không cuộn, đủ số, ô ≥ ${to}px, chữ ≥ 14px 1 dòng, cột cao hết khung`,
        !r.cuon && r.hetSo && r.size >= to && r.font >= 14 && r.motDong && Math.abs(r.cao) <= 16, r);
      await shot(p, `cot-cau-${n}-${st === 'mở' ? 'mo' : 'thu'}.png`, { fullPage: false });
      await p.click('#sidebarToggle');
    }
    check(`cột số câu ${n} câu: không lỗi JS`, !p.errors.length, p.errors);
    await p.close();
  }
}
