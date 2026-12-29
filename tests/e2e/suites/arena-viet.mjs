// Đấu trường, cảnh Việt Nam (js/arena/arena-viet*.js): tranh đầu trang, bảng chọn cảnh, cảnh trong trận của mọi chủ đề × chế độ,
// hình chạy ngang lúc cao trào, kết trận, giảm chuyển động.
const MODES = ['speed', 'gold', 'race', 'survival', 'fish', 'tug', 'spell', 'heist', 'dino', 'moon', 'boss', 'goal'];

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const p = await page({ width: 1366, height: 650 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.goto(base + 'arena.html?vai=room', { waitUntil: 'networkidle0' });
  await p.evaluate(() => {
    localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: { mode: 'speed', count: 10, secs: 20, kinds: ['choice'] }, players: {} }));
    localStorage.setItem('eduquiz_arena_canh_v1', 'tet');
  });
  const open = async (q) => { await p.goto(base + 'arena.html' + q, { waitUntil: 'networkidle0' }); await sleep(400); };
  const canh = () => p.evaluate(() => ({ id: EduArenaViet.id(), name: document.getElementById('arCanhName').textContent, pics: [...document.querySelectorAll('#arCanh img')].map((i) => i.complete && i.naturalWidth > 0) }));

  // ── Tranh đầu trang ──
  await open('?vai=room');
  let s = await canh();
  check('nhớ cảnh đã chọn, tranh vẽ được', s.id === 'tet' && s.name === 'Tết Nguyên đán' && s.pics.length === 1 && s.pics.every(Boolean), s);
  await ctx.shot(p, 'viet-join.png', { fullPage: false });
  await open('?vai=solo');
  await ctx.shot(p, 'viet-solo.png', { fullPage: false });
  await p.evaluate(() => document.getElementById('arModes').scrollIntoView());
  await sleep(300);
  await ctx.shot(p, 'viet-modes.png', { fullPage: false });

  // ── Bảng chọn cảnh ──
  await p.evaluate(() => { scrollTo(0, 0); document.getElementById('arCanhBtn').click(); });
  await sleep(700);
  const pick = await p.evaluate(() => { const d = document.getElementById('arCanhPick'); return { open: d.open, n: d.querySelectorAll('.vn-item').length, groups: [...d.querySelectorAll('h3')].map((h) => h.textContent), on: d.querySelector('.is-on').dataset.canh, broken: [...d.querySelectorAll('img')].filter((i) => !i.naturalWidth).length, wide: d.scrollWidth - d.clientWidth }; });
  check('bảng chọn cảnh: theo lịch + 26 chủ đề, 4 nhóm', pick.open && pick.n === 27 && pick.groups.length === 5 && pick.on === 'tet' && !pick.broken && pick.wide <= 0, pick);
  await ctx.shot(p, 'viet-pick.png', { fullPage: false });
  // Bảng chọn cảnh kiểu sân đình: 4 nút nhóm, mỗi nhóm một màu; tranh nạp dần; bấm nút nhóm → cuộn tới nhóm đó trong bảng
  const nhom = await p.evaluate(async () => {
    const d = document.getElementById('arCanhPick'), mau = [...d.querySelectorAll('.vn-group[id]')].map((g) => g.style.getPropertyValue('--g'));
    const dau = d.querySelectorAll('img.vn-thumb').length;
    d.querySelector('.vn-tab[href="#vnNhom-su"]').click();
    await new Promise((r) => setTimeout(r, 900));
    const su = document.getElementById('vnNhom-su').getBoundingClientRect(), tab = d.querySelector('.vn-tabs').getBoundingClientRect();
    return { tab: d.querySelectorAll('.vn-tab').length, mau: new Set(mau).size, dau, toi: Math.abs(su.top - tab.bottom) < 60, mai: !!d.querySelector('.vn-pick-mai') };
  });
  check('bảng chọn cảnh: 4 nhóm 4 màu, có mái đình, tranh nạp dần, nút nhóm cuộn tới Lịch sử', nhom.tab === 4 && nhom.mau === 4 && nhom.mai && nhom.dau > 0 && nhom.dau < 27 && nhom.toi, nhom);
  const before = await p.evaluate(() => document.querySelector('#arCanh img').getAttribute('src'));
  await p.evaluate(() => document.querySelector('[data-canh="trungthu"]').click());
  await sleep(500);
  s = await canh();
  const after = await p.evaluate(() => ({ href: document.querySelector('#arCanh img').getAttribute('src'), the: [...document.querySelectorAll('.ar-mode .cv-anh, #arModeDesc .cv-anh')].filter((i) => i.complete && i.naturalWidth).length, saved: localStorage.getItem('eduquiz_arena_canh_v1'), open: document.getElementById('arCanhPick').open, wide: document.documentElement.scrollWidth - innerWidth }));
  check('chọn Trung thu: tranh đầu trang đổi theo, nhớ lại; 12 thẻ chế độ và khung luật là ảnh chụp 3D', s.id === 'trungthu' && after.href !== before && after.the === 13 && after.saved === 'trungthu' && !after.open && after.wide <= 0, { s, after, before });
  for (const [w, h, dark, tail] of [[375, 740, false, 'm'], [1366, 650, true, 'd']]) {
    await p.setViewport({ width: w, height: h });
    await p.evaluate((d) => { if (d) document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme'); scrollTo(0, 0); }, dark);
    await sleep(300);
    await ctx.shot(p, `viet-solo-${tail}.png`, { fullPage: false });
    await p.evaluate(() => document.getElementById('arCanhBtn').click());
    await sleep(500);
    await ctx.shot(p, `viet-pick-${tail}.png`, { fullPage: false });
    const r = await p.evaluate(() => { const d = document.getElementById('arCanhPick'); const o = { wide: document.documentElement.scrollWidth - innerWidth, in: d.scrollWidth - d.clientWidth }; d.close(); return o; });
    check(`${tail}: không tràn ngang`, r.wide <= 0 && r.in <= 0, r);
  }
  await p.evaluate(() => document.documentElement.removeAttribute('data-theme'));
  await p.setViewport({ width: 1366, height: 650 });

  // ── Lịch sự kiện, sổ tem, câu đố (đặt đồng hồ trang vào 22/12/2026, Ngày Quân đội Nhân dân) ──
  {
    const q = await page({ width: 1366, height: 650 });
    q.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await q.evaluateOnNewDocument(() => { const R = Date, off = new R(2026, 11, 22, 9).getTime() - R.now(); window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; });
    await q.goto(base + 'arena.html?vai=solo', { waitUntil: 'networkidle0' });
    await q.evaluate(() => { localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: { mode: 'speed', count: 10, secs: 20, kinds: ['choice'] }, players: {} })); localStorage.setItem('eduquiz_arena_canh_v1', 'auto'); });
    await q.goto(base + 'arena.html?vai=solo', { waitUntil: 'networkidle0' }); await sleep(400);
    const line = () => q.evaluate(() => document.getElementById('arSuKien').textContent);
    check('22/12: cảnh và dòng sự kiện đúng dịp', (await q.evaluate(() => EduArenaViet.id())) === 'quandoi' && /0\/20 câu thì nhận tem/.test(await line()), await line());
    await q.evaluate(() => EduArena.api.addDaily(12));
    check('đúng 12 câu: dòng sự kiện cập nhật', /12\/20/.test(await line()), await line());
    await q.evaluate(() => { EduArena.api.addDaily(9); });
    const won = await q.evaluate(() => ({ line: document.getElementById('arSuKien').textContent, note: document.getElementById('arTemNote').textContent, xu: EduArena.api.profile().coins, kept: Object.keys(JSON.parse(localStorage.getItem('eduquiz_arena_v1')).players.bin.tem) }));
    check('đủ 20 câu: nhận tem, cộng 20 xu, lưu trên máy', /đã có tem/.test(won.line) && /nhận tem/.test(won.note) && won.xu === 20 && won.kept[0] === 'quandoi|2026-12-22', won);
    await q.evaluate(() => document.getElementById('arLichBtn').click()); await sleep(700);
    await ctx.shot(q, 'viet-lich.png', { fullPage: false });
    const cal = await q.evaluate(() => { const d = document.getElementById('arLich'); return { open: d.open, got: d.querySelectorAll('.vn-album .is-got').length, all: d.querySelectorAll('.vn-album li').length, rows: d.querySelectorAll('.vn-cal li').length, broken: [...d.querySelectorAll('img')].filter((i) => i.complete && !i.naturalWidth).length, wide: d.scrollWidth - d.clientWidth }; });
    check('lịch: 1 dịp đang diễn ra + cả năm tới, sổ tem có 1 tem', cal.open && cal.got === 1 && cal.all === 24 && cal.rows >= 24 && !cal.broken && cal.wide <= 0, cal);
    await q.evaluate(() => { document.querySelector('.vn-album').scrollIntoView(); }); await sleep(300);
    await ctx.shot(q, 'viet-tem.png', { fullPage: false });
    check('câu đố: chưa trả lời thì không lộ đoạn kể có đáp án', await q.evaluate(() => !document.querySelector('#arDoVui .vn-fact')));
    await q.evaluate(() => { const t = EduArenaViet.theme(); document.querySelector(`[data-do="${t.quiz[2]}"]`).click(); });
    const quiz = await q.evaluate(() => ({ xu: EduArena.api.profile().coins, text: document.querySelector('#arDoVui [role="status"]').textContent, fact: !!document.querySelector('#arDoVui .vn-fact'), off: [...document.querySelectorAll('[data-do]')].every((b) => b.disabled) }));
    check('câu đố: đúng được 5 xu, khoá lại', quiz.xu === 25 && /Đúng rồi/.test(quiz.text) && quiz.fact && quiz.off, quiz);
    await q.setViewport({ width: 375, height: 740 });
    await q.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); document.getElementById('arLich').scrollTop = 0; }); await sleep(300);
    await ctx.shot(q, 'viet-lich-m.png', { fullPage: false });
    const m = await q.evaluate(() => { const d = document.getElementById('arLich'), o = { in: d.scrollWidth - d.clientWidth, wide: document.documentElement.scrollWidth - innerWidth }; document.querySelectorAll('#arLich .vn-cal')[1].scrollIntoView(); return o; });
    check('lịch trên điện thoại: không tràn ngang', m.in <= 0 && m.wide <= 0, m);
    await sleep(300); await ctx.shot(q, 'viet-lich-m2.png', { fullPage: false });
    await q.evaluate(() => document.getElementById('arLich').close()); await sleep(200);
    await ctx.shot(q, 'viet-home-m.png', { fullPage: false });
    await q.close();
  }

  // ── Cảnh trong trận: vẽ đủ 26 × 12, không có NaN/undefined, không id (id trùng làm mất hình) ──
  const all = await p.evaluate((modes) => {
    const bad = [];
    for (const t of EduArenaVietCore.THEMES) {
      for (const m of modes) {
        const h = EduArenaVietArt.scene(m, t.id) + EduArenaVietArt.cover(m, t.id);
        const d = new DOMParser().parseFromString(EduArenaVietArt.scene(m, t.id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
        if (/NaN|undefined|null|\sid=|Gradient/.test(h) || d.querySelector('parsererror')) bad.push(t.id + '/' + m);
      }
      const f = EduArenaVietArt.flyer(t.id);
      if (!f.w || /NaN|undefined/.test(f.svg)) bad.push(t.id + '/hình chạy');
    }
    return bad;
  }, MODES);
  check('26 chủ đề × 12 chế độ: cảnh hợp lệ, không id, không dải màu', !all.length, all);

  // ── Trận thật: mỗi chế độ 1 chủ đề ──
  const ids = await p.evaluate(() => EduArenaVietCore.THEMES.map((t) => t.id));
  for (let k = 0; k < MODES.length; k++) {
    const mode = MODES[k], id = ids[(k * 11 + 15) % ids.length];
    await p.evaluate((x) => localStorage.setItem('eduquiz_arena_canh_v1', x), id);
    await open('?vai=solo&3d=0&mode=' + mode); // tranh vẽ cho máy không có 3D; bản 3D kiểm ngay dưới
    await p.evaluate(() => document.getElementById('arPlay').click());
    await sleep(500);
    if (!k) await ctx.shot(p, 'viet-intro.png', { fullPage: false });
    const intro = await p.evaluate(() => { const c = document.querySelector('.ar-intro-card'); return c && { bottom: c.getBoundingClientRect().bottom, h: innerHeight, drum: !!c.querySelector('.vn-drum svg') }; });
    if (!k) check('màn mở trận có trống hội, nằm gọn trong màn hình', intro && intro.drum && intro.bottom <= intro.h, intro);
    await p.evaluate(() => document.querySelector('.ar-intro') && document.querySelector('.ar-intro').click());
    await sleep(700);
    await p.evaluate(() => EduArenaScene.drama('theme'));
    await sleep(1700);
    const r = await p.evaluate(() => {
      const el = document.getElementById('arScene'), bg = el.querySelector('.ar-sc-bg').getBoundingClientRect(), b = el.getBoundingClientRect();
      return { full: bg.left <= b.left + 1 && bg.right >= b.right - 1, fly: el.querySelectorAll('.vn-fly').length, wide: document.documentElement.scrollWidth - innerWidth };
    });
    check(`${mode}/${id}: cảnh lấp kín hai bên, có hình chạy ngang`, r.full && r.fly === 1 && r.wide <= 0, r);
    await ctx.shot(p, `viet-tran-${mode}.png`, { fullPage: false });
    if (mode === 'speed') {
      await p.evaluate(() => { document.getElementById('arGame').classList.add('is-climax'); EduArenaScene.drama('rong'); });
      await sleep(2300);
      await ctx.shot(p, 'viet-rong.png', { fullPage: false });
      await sleep(2500);
      check('hình chạy xong thì tự gỡ', (await p.evaluate(() => document.querySelectorAll('.vn-fly').length)) === 0);
    }
    if (mode === 'gold' || mode === 'race') { await p.setViewport({ width: 375, height: 740 }); await sleep(500); await ctx.shot(p, `viet-tran-${mode}-m.png`, { fullPage: false }); await p.setViewport({ width: 1366, height: 650 }); }
  }

  // ── Bản 3D: nền lấp kín hai bên, băng rôn đúng chủ đề, cao trào có tốp bạn cầm cờ chạy ngang (phòng máy chủ, đêm trăng thì không) ──
  for (let k = 0; k < MODES.length; k++) {
    const mode = MODES[k], id = ids[(k * 11 + 15) % ids.length];
    await p.evaluate((x) => localStorage.setItem('eduquiz_arena_canh_v1', x), id);
    await open('?vai=solo&3d=1&mode=' + mode);
    await p.evaluate(() => document.getElementById('arPlay').click());
    const len = await p.waitForFunction(() => document.querySelector('#arScene .ar-sc-3d') && !document.querySelector('#arScene.is-cho3'), { timeout: 60000, polling: 100 }).then(() => true, () => false);
    // Ghi lại lúc tốp bạn bắt đầu chạy: máy vẽ chậm thì có thể chạy xong giữa hai lần hỏi
    await p.evaluate(() => { const cv = document.querySelector('.ar-sc-3d'); window.__qua = !!cv?.dataset.qua; if (cv) new MutationObserver(() => { window.__qua = true; }).observe(cv, { attributes: true, attributeFilter: ['data-qua'] }); EduArenaScene.drama('theme'); });
    const chay = /moon|boss/.test(mode) || await p.waitForFunction(() => window.__qua, { timeout: 60000, polling: 50 }).then(() => true, () => false);
    const r = await p.evaluate(() => { const el = document.getElementById('arScene'), a = el.querySelector('.ar-sc-nen3'), n = a ? a.getBoundingClientRect() : {}, b = el.getBoundingClientRect(); return { anh: a ? a.naturalWidth : 0, full: n.left <= b.left + 1 && n.right >= b.right - 1 && n.top <= b.top + 1 && n.bottom >= b.bottom - 4, dip: el.querySelector('.ar-sc-3d')?.dataset.dip || 'lang', wide: document.documentElement.scrollWidth - innerWidth }; });
    check(`3D ${mode}/${id}: nền lấp kín, băng rôn đúng chủ đề, có tốp bạn chạy ngang`, len && chay && r.anh > 0 && r.full && r.dip === id && r.wide <= 0, { len, chay, r });
    await p.evaluate(() => document.querySelector('.ar-intro') && document.querySelector('.ar-intro').click()); await sleep(500);
    await ctx.shot(p, `viet-3d-${mode}.png`, { fullPage: false });
  }

  // ── Kết trận ──
  await p.evaluate(() => EduArena.api.celebrate(1));
  await sleep(2600);
  const fin = await p.evaluate(() => {
    const r = document.querySelector('.vn-finale .vn-fly.is-rong'), b = r && r.getBoundingClientRect();
    return { n: document.querySelectorAll('.vn-finale .vn-fly.is-rong').length, may: document.querySelectorAll('.vn-finale .vn-fly.is-may').length, rain: document.querySelectorAll('.vn-finale .vn-rain').length,
      parts: !!r && ['.vn-rhead', '.vn-ngoc', '.vn-rtail', '.vn-rrau'].every((c) => r.querySelector(c)) && r.querySelectorAll('.vn-rleg').length === 4,
      moving: !!r && r.querySelector('.vn-ngoc').getAnimations().length > 0, h: b ? Math.round(b.height) : 0, wide: document.documentElement.scrollWidth - innerWidth };
  });
  await ctx.shot(p, 'viet-finale.png', { fullPage: false });
  check('hạng 1: 1 con rồng (đủ đầu, ngọc, đuôi, râu, 4 chân) bay giữa 2 đám mây, có hoa rơi', fin.n === 1 && fin.may === 2 && fin.rain >= 8 && fin.parts && fin.moving && fin.h > 60 && fin.wide <= 0, fin);
  await sleep(8000);
  check('đoàn rước đi xong thì gỡ', (await p.evaluate(() => document.querySelectorAll('.vn-finale').length)) === 0);

  // ── Giảm chuyển động ──
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const calm = await p.evaluate(() => { EduArena.api.celebrate(1); EduArenaScene.drama('theme'); return document.querySelectorAll('.vn-fly, .vn-finale').length; });
  check('máy đặt giảm chuyển động: không có hình chạy', calm === 0, calm);
  await p.emulateMediaFeatures([]);

  // ── Máy yếu: khung hình thấp kéo dài thì nền tự đứng yên, máy khoẻ thì không ──
  const watch = (slow) => p.evaluate(async (bad) => {
    const real = window.requestAnimationFrame; sessionStorage.clear(); document.body.classList.remove('is-lite');
    // Giả cả hai loại máy: đo nhịp thật thì máy CI chậm bị tính là máy yếu
    // Máy khoẻ: một đồng hồ chung cho mọi vòng vẽ, mỗi nhịp 16 ms, như trình duyệt thật
    let gio = 0, cho = []; const nhip = bad ? 0 : setInterval(() => { gio += 16; cho.splice(0).forEach((f) => f(gio)); }, 4);
    window.requestAnimationFrame = bad ? (f) => setTimeout(() => f(performance.now()), 60) : (f) => cho.push(f);
    const box = document.createElement('div'); box.style.cssText = 'width:900px;height:150px'; document.body.appendChild(box);
    EduArenaScene.mount(box, { mode: 'speed', players: [{ id: 'me', me: true, name: 'Bin', score: 0 }] });
    await new Promise((r) => setTimeout(r, 4600));
    const on = document.body.classList.contains('is-lite'), leaf = box.querySelector('.vn-drift');
    const out = { on, drift: !!leaf && getComputedStyle(leaf).display !== 'none', moving: document.getAnimations().filter((a) => a.effect.target && a.effect.target.closest && a.effect.target.closest('.ar-sc-bg')).length };
    clearInterval(nhip); window.requestAnimationFrame = real; EduArenaScene.clear(); box.remove(); document.body.classList.remove('is-lite'); sessionStorage.clear();
    return out;
  }, slow);
  await p.evaluate(() => localStorage.setItem('eduquiz_arena_canh_v1', 'tet'));
  const fast = await watch(false), weak = await watch(true);
  check('máy khoẻ: nền động, có cánh hoa bay', !fast.on && fast.drift && fast.moving > 0, fast);
  check('máy yếu: nền tự đứng yên', weak.on && !weak.drift && weak.moving === 0, weak);

  // ── Bản đồ Hành trình ──
  await open('?vai=minigame');
  const map = await p.evaluate(() => ({ pics: document.querySelectorAll('.ar-q-scene .vn-pic').length, broken: [...document.querySelectorAll('.ar-q-scene img')].filter((i) => !i.naturalWidth).length }));
  check('bản đồ: 6 vùng là địa danh Việt Nam', map.pics === 6 && !map.broken, map);
  await ctx.shot(p, 'viet-map.png', { fullPage: true });
  check('không có lỗi JavaScript', !errs.length, errs);
}
