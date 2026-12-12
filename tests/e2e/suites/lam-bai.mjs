// Trang chủ + trang làm bài: chữ đáp án đang chọn luôn đọc được (thường / Chữ to, nền sáng / tối), không tràn, không thanh cuộn ngang.
export default async function ({ base, page, check, shot, sleep }) {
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
    const leg = await p.evaluate(() => [...document.querySelectorAll('#exam .legend--counts span')].filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right > e.parentElement.getBoundingClientRect().right + 1; }).map((e) => e.textContent));
    check(`${theme}: nhãn Đã làm, Đánh dấu, Chưa làm nằm gọn trong ô`, !leg.length, leg);
    check(`${theme}: không lỗi JS`, !p.errors.length, p.errors);
    await p.closeAll();
  }
}
