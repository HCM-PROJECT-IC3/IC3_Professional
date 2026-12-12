// Đấu trường chơi một mình: cả 12 chế độ, mỗi chế độ 1 câu đúng + 1 câu sai. Bắt lỗi JS, tràn ngang, và lời phản hồi
// quay lại kiểu hô khẩu hiệu / emoji trang trí (đã dọn 11/12/2026; hình của trò chơi như con cá, viên đá thì được giữ).
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2705}\u{274C}\u{2716}]/u;
const MODES = ['speed', 'gold', 'race', 'survival', 'fish', 'tug', 'spell', 'heist', 'dino', 'moon', 'boss', 'goal'];

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  for (const mode of MODES) {
    const p = await page({ width: 1366, height: 650 });
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' }); // chờ trang tự lưu xong rồi mới ghi dữ liệu mẫu
    await p.evaluate((m) => localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: { mode: m, count: 10, kinds: ['choice'] }, players: {} })), mode);
    await p.goto(base + 'arena.html?vai=solo', { waitUntil: 'networkidle0' });
    await p.waitForFunction(() => !document.getElementById('arPlay').disabled, { timeout: 20000 });
    await p.evaluate(() => document.getElementById('arPlay').click());
    await p.waitForSelector('#arGame .ar-intro', { timeout: 10000 });
    await p.keyboard.press('Enter');
    const out = [];
    for (const want of [true, false]) {
      await p.waitForFunction(() => window.EduArena._state().phase === 'q' && document.querySelector('#arAnswers .ar-ans:not([disabled])'), { timeout: 12000 });
      await sleep(700);
      if (want) await ctx.shot(p, `solo-${mode}-q.png`, { fullPage: false });
      await p.evaluate((ok) => { const G = window.EduArena._state(), q = G.deck[G.i % G.deck.length]; const k = ok ? q.correctIdx : (q.correctIdx + 1) % q.options.length; document.querySelector(`#arAnswers .ar-ans[data-k="${k}"]`).click(); }, want);
      await p.waitForFunction(() => !document.getElementById('arFeedback').hidden, { timeout: 8000 });
      await sleep(1500);
      out.push(await p.evaluate(() => { const c = document.querySelector('#arFeedback .ar-fb-head').cloneNode(true); c.querySelectorAll('[aria-hidden], .ar-fb-hp').forEach((e) => e.remove()); return { head: c.textContent.trim(), mode: window.EduArena._state().mode, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        below: [...document.querySelectorAll('#arFbExtra button')].filter((b) => b.getBoundingClientRect().bottom > innerHeight + 1).length, buttons: document.querySelectorAll('#arFbExtra button').length }; }));
      await ctx.shot(p, `solo-${mode}-${want ? 'ok' : 'bad'}.png`, { fullPage: false });
      if (want) {
        // Chọn rương/phép/việc nếu có, rồi sang câu kế
        for (let t = 0; t < 12 && (await p.evaluate(() => window.EduArena._state().phase)) !== 'next'; t++) {
          await p.evaluate(() => { const b = document.querySelector('#arFbExtra .ar-chest:not([disabled]):not(.is-other):not(.is-picked)'); if (b) b.click(); }); await sleep(500);
        }
        await p.waitForSelector('#arNext', { timeout: 8000 });
        await p.evaluate(() => document.getElementById('arNext').click());
      }
    }
    check(`${mode}: đúng chế độ, chấm đúng/sai, không tràn ngang, không lỗi JS`, out.every((o) => o.mode === mode && o.wide <= 0) && /Chưa đúng|Sai|Hết tim/.test(out[1].head) && !p.errors.length, { out, errors: p.errors });
    check(`${mode}: ô chọn và nút Câu tiếp hiện trong màn, không phải cuộn`, out.every((o) => o.buttons > 0 && o.below === 0), out);
    check(`${mode}: lời phản hồi không emoji trang trí`, out.every((o) => !EMOJI.test(o.head)), out);
    await p.closeAll();
  }
}
