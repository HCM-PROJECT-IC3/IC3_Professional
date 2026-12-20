// Đấu trường, các màn trước và sau trận: vào phòng, giáo viên chưa đăng nhập, đấu tự do, bản đồ, thẻ chặng, mở hộp, kết quả.
// Giữ kiểu phẳng đã làm 11/12/2026 (css/arena-home.css): không emoji/biểu tượng trang trí ở nút và tiêu đề, không bóng, không dải màu.
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{26A0}-\u{26FF}\u{2705}\u{274C}]/u;
const SIZES = [[1366, 650, 'light', ''], [375, 740, 'light', '-m'], [1366, 650, 'dark', '-d']];

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const p = await page({ width: 1366, height: 650 });
  await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' }); // chờ trang tự lưu xong rồi mới ghi dữ liệu mẫu
  await p.evaluate(() => localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: { mode: 'speed', count: 10, secs: 20, kinds: ['choice'] }, players: {} })));

  /** Đo 1 màn ở 3 cỡ. root: phần đang xét (bỏ qua tranh SVG, linh vật, hoạt hình trong trận). */
  async function look(name, root) {
    for (const [width, height, theme, tail] of SIZES) {
      await p.setViewport({ width, height });
      await p.evaluate((t) => { if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme'); }, theme);
      await sleep(350);
      await ctx.shot(p, `home-${name}${tail}.png`, { fullPage: false });
      const r = await p.evaluate((sel) => {
        const box = document.querySelector(sel), see = (e) => e.getClientRects().length > 0;
        const all = [...box.querySelectorAll('button, a, h2, h3, .ar-card, .ar-quest, .ar-pack, .ar-mode, .ar-end-stats div')].filter((e) => see(e) && !e.closest('svg'));
        const id = (e) => (e.id ? '#' + e.id : '.' + String(e.className).split(' ').slice(0, 2).join('.')) + ' ' + e.textContent.trim().slice(0, 24);
        return {
          wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          // Bóng dày (đế 3D, thẻ nổi) hoặc nền chuyển màu. Viền vẽ bằng box-shadow "0 0 0 Npx" thì được.
          heavy: all.filter((e) => { const s = getComputedStyle(e); return /gradient/.test(s.backgroundImage) || (s.boxShadow !== 'none' && !/0px 0px 0px [\d.]+px$/.test(s.boxShadow)); }).map(id),
          words: all.filter((e) => /^(BUTTON|A|H2|H3)$/.test(e.tagName) && !e.matches('.ar-blook, .ar-avatar, .ar-mode, .ar-q-node')).map((e) => e.textContent.trim()),
        };
      }, root);
      check(`${name}${tail}: không tràn ngang, không bóng dày, không dải màu`, r.wide <= 0 && !r.heavy.length, r);
      if (!tail) check(`${name}: nút và tiêu đề không có emoji hay dấu chấm than`, r.words.every((w) => !EMOJI.test(w) && !/!$/.test(w)), r.words);
    }
    await p.setViewport({ width: 1366, height: 650 });
    await p.evaluate(() => document.documentElement.removeAttribute('data-theme'));
  }
  const open = async (q) => { await p.goto(base + 'arena.html' + q, { waitUntil: 'networkidle0' }); await sleep(500); };

  await open('?vai=room');
  await look('join', '#arHome');
  const join = await p.evaluate(() => { const b = document.getElementById('arJoinBtn').getBoundingClientRect(); return { bottom: b.bottom, h: innerHeight, face: document.getElementById('arJoinAvatarFace').textContent }; });
  check('join: nút Vào phòng thấy ngay, chưa chọn Linh vật thì không có mặt cười', join.bottom < join.h && join.face === '', join);

  await open('?vai=teacher');
  await look('gate', '#arHome');

  await open('?vai=minigame');
  check('map: chưa chọn Linh vật thì quân cờ là chữ cái đầu của tên', (await p.evaluate(() => document.querySelector('.ar-q-me').textContent.trim())) === 'B');
  await look('map', '#arHome');
  await p.evaluate(() => document.querySelector('.ar-q-node').click()); await sleep(500);
  await look('sheet', '#arQuestSheet');

  await open('?vai=solo');
  await look('solo', '#arHome');
  await p.evaluate(() => document.getElementById('arOpenPacks').click()); await sleep(400);
  await look('packs', '#arPacks');
  // Mở 1 hộp: có hình Linh vật, rồi lên tên
  await p.evaluate(() => { const A = window.EduArena.api; A.profile().coins = 100; A.save(); document.getElementById('arOpenPacks').click(); });
  await p.evaluate(() => document.querySelector('#arPacks [data-pack]:not([disabled])').click());
  const opened = await p.waitForFunction(() => { const r = document.getElementById('arReveal'); return r && r.querySelector('.lv-to') && (r.querySelector('.lv-ten') || {}).textContent; }, { timeout: 8000 }).then((h) => h.jsonValue(), () => '');
  check('mở hộp: Linh vật có hình vẽ và tên', !!opened, opened);

  // Đánh hết 1 trận 10 câu (đúng 8, sai 2) tới màn kết quả
  await open('?vai=solo');
  await p.waitForFunction(() => !document.getElementById('arPlay').disabled, { timeout: 20000 });
  await p.evaluate(() => document.getElementById('arPlay').click());
  await p.waitForSelector('#arGame .ar-intro', { timeout: 10000 });
  await p.keyboard.press('Enter');
  let shotCards = false;
  for (const end = Date.now() + 150000; Date.now() < end && (await p.evaluate(() => document.getElementById('arEnd').hidden));) {
    await p.evaluate(() => {
      const G = window.EduArena._state();
      const next = document.querySelector('.ar-cards-ok:not([hidden])') || document.getElementById('arNext') || document.getElementById('arDraw'), pick = document.querySelector('.ar-card3.is-ready, #arFbExtra .ar-chest:not([disabled]):not(.is-picked)');
      if (G.phase === 'q') { const q = G.deck[G.i % G.deck.length], bad = G.i === 2 || G.i === 6; const k = bad ? (q.correctIdx + 1) % q.options.length : q.correctIdx; const a = document.querySelector(`#arAnswers .ar-ans[data-k="${k}"]:not([disabled])`); if (a) a.click(); }
      else if (pick && pick.getClientRects().length) pick.click();
      else if (next) next.click();
    });
    await sleep(400);
    if (!shotCards && (await p.evaluate(() => !!document.querySelector('.ar-card3.is-flip')))) { shotCards = true; await sleep(700); await ctx.shot(p, 'home-cards.png', { fullPage: false }); }
  }
  await sleep(4500); // pháo giấy + số đếm xong
  check('end: tới màn kết quả', await p.evaluate(() => !document.getElementById('arEnd').hidden));
  await look('end', '#arEnd');
  const pod = await p.evaluate(() => [...document.querySelectorAll('#arPodium .ar-pod')].map((e) => { const a = e.querySelector('.ar-pod-lv :is(svg, img)').getBoundingClientRect(), b = e.querySelector('.ar-pod-block').getBoundingClientRect(), t = e.querySelector('.np-tears'); return Math.abs(a.bottom - b.top) < 24 && !(t && t.getClientRects().length); }));
  check('end: 3 nhân vật đứng trên bục, không ai khóc', pod.length === 3 && pod.every(Boolean), pod);
  await p.evaluate(() => document.querySelector('.ar-flash').scrollIntoView({ block: 'center' })); await sleep(400);
  await ctx.shot(p, 'home-flash.png', { fullPage: false });
  check('không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();
}
