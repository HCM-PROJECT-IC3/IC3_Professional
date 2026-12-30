// Sân cầu lông (js/arena/arena-cau.js): chọn trận, trả lời để được giao cầu, đánh đúng nhịp, tính điểm, tạm dừng, kết thúc, bản tranh cho máy yếu.
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2705}\u{274C}\u{2716}]/u;
const FIREBASE = /firestore|firebaseio|identitytoolkit|script\.google/;

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const shot = async (p, f) => { await p.bringToFront(); await sleep(200); await ctx.shot(p, f, { fullPage: false }); };
  const cho = (p, f, a, ms) => p.waitForFunction(f, { timeout: ms || 15000, polling: 50 }, a).then(() => true, () => false);
  const mo = async (p, ba, cau) => {
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' });
    await p.evaluate((b, c) => { localStorage.setItem('arena_san_3d', b ? '1' : '0'); localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: { mode: 'speed', count: 5, kinds: ['choice'], kindsV: 2 }, players: { bin: Object.assign(window.EduArenaCore.newProfile(), { coins: 10, choiNgay: { ngay: EduArena.api.today(), tran: -40, dungChoi: 0 } }, c ? { cau: c } : {}) } })); }, ba, cau);
    await p.goto(base + 'arena.html?vao=cau' + (ba ? '&3d=1' : ''), { waitUntil: 'networkidle0' });
    return cho(p, () => { const G = window.EduArenaCau.state(); return !!(G && G.V && document.querySelector('[data-lam="vao"]:not(:disabled)')); }, null, 40000);
  };
  const st = (p) => p.evaluate(() => { const G = EduArenaCau.state(); return G && { pha: G.pha, ba: G.V && G.V.ba, em: G.T && G.T.em, ban: G.T && G.T.ban, giao: G.T && G.T.giao, cau: G.T && G.T.cau, suc: G.T && G.T.suc, cu: G.cu }; });
  /** Mọi bảng chữ đang hiện nằm trọn trong màn, không che nhau, chữ từ 14px. */
  const gon = (p) => p.evaluate(() => {
    const hong = [], W = innerWidth, H = innerHeight, q = ['.cl-hop', '.cl-bang', '.cl-phim', '.cl-meo', '.cl-goc'].map((s) => document.querySelector(s)).filter((e) => e && !e.hidden && e.offsetWidth).map((e) => [e.className, e.getBoundingClientRect()]);
    q.forEach(([n, r]) => { if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) hong.push(n + ' tràn màn'); });
    q.forEach(([a, r], i) => q.slice(i + 1).forEach(([b, s]) => { if (r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1) hong.push(a + ' đè ' + b); }));
    document.querySelectorAll('.cl :is(b, small, span, p, button, h2, h3)').forEach((e) => { if (e.offsetWidth && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 13) hong.push('chữ nhỏ: ' + e.textContent.slice(0, 30)); });
    document.querySelectorAll('.cl button').forEach((e) => { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) hong.push('nút tràn chữ: ' + e.textContent.slice(0, 30)); });
    return hong;
  });
  const traLoi = async (p, dung) => { await p.waitForFunction(() => { const G = EduArenaCau.state(); return !!G && (!G.doc || G.doc.xong()); }, { timeout: 8000, polling: 50 }); return p.evaluate((d) => { const G = EduArenaCau.state(), i = d ? G.q.correctIdx : (G.q.correctIdx + 1) % G.q.options.length; document.querySelectorAll('[data-da]')[i].click(); }, dung); };
  /** Chạy tới cầu và bấm đúng nhịp bằng chính nút trên màn. */
  const tuDanh = (p) => p.evaluate(() => { clearInterval(window.__d); window.__d = setInterval(() => {
    const G = EduArenaCau.state(); if (!G || !G.P) return; const nut = (x) => document.querySelector(`[data-danh="${x}"]`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    if (G.pha === 'giao' && G.T.giao === 'em' && G.cho > .5) nut('bong'); if (G.pha !== 'bay' || !G.F || G.F.tu !== 'ban') return;
    const c = EduArenaCauCore.choDon(G.F.d, G.F.i, 1, 1.9), dx = c.x - G.P.em.x, dz = c.z - G.P.em.z; G.phim.clear(); if (dx > .15) G.phim.add('ArrowRight'); if (dx < -.15) G.phim.add('ArrowLeft'); if (dz > .15) G.phim.add('ArrowDown'); if (dz < -.15) G.phim.add('ArrowUp');
    if (G.P.vong && G.P.vong.con < .04) nut(G.F.d.ds[Math.floor(G.F.i)][1] > 1.7 ? 'dap' : 'bong');
  }, 8); });

  // ── Máy phòng Tin, bản 3D ──
  {
    const p = await page({ width: 1366, height: 650 }), goi = [], loi = []; p.on('request', (r) => goi.push(r.url())); p.on('pageerror', (e) => loi.push(e.message));
    ctx.check3d('?vao=cau mở thẳng sân cầu lông 3D', await mo(p, true) && (await st(p)).ba === true, await st(p));
    const dau = await p.evaluate(() => ({ chon: [...document.querySelectorAll('[data-chon]')].map((b) => [b.dataset.chon, b.disabled]), chu: document.querySelector('.cl').innerText, cuon: ((h) => h.scrollHeight - h.clientHeight)(document.querySelector('.cl-hop')), nen: document.querySelector('.cl-3d').width }));
    check('em mới: 3 bạn để đấu, Nhà đa năng và Sân trường mở sẵn, Bãi biển và Sân đình khoá có ghi cách mở', dau.chon.filter((c) => /^muc/.test(c[0])).length === 3 && dau.chon.filter((c) => c[1]).map((c) => c[0]).join() === 'san.bien,san.dinh' && /Mở khi thắng 2 trận/.test(dau.chu), dau);
    check('màn chọn vừa màn 1366×650, không cuộn, không emoji', dau.cuon <= 0 && !EMOJI.test(dau.chu) && !(await gon(p)).length, [dau.cuon, await gon(p)]);
    await shot(p, 'arena-cau-chon.png');

    await p.click('[data-lam="vao"]');
    check('vào trận: hỏi câu trước, chưa có nút đánh', await cho(p, () => EduArenaCau.state().pha === 'hoi' && document.querySelectorAll('[data-da]').length >= 2 && document.querySelector('[data-phim]').hidden));
    await sleep(2600); const v1 = await p.evaluate(() => EduArenaCau.state().dungHinh); await sleep(400);
    check('đang đọc câu hỏi thì cảnh nền đứng yên', v1 > 1.6, v1);
    check('màn câu hỏi không tràn, không đè nhau', !(await gon(p)).length, await gon(p));
    { const r = await p.evaluate(() => { const G = EduArenaCau.state(), h = document.querySelector('.cl-hop'); const k = { doc: h.classList.contains('is-doc'), vach: !!h.querySelector('.cl-doc'), ms: G.doc && G.doc.ms }; if (k.doc) { document.querySelectorAll('[data-da]')[G.q.correctIdx].click(); k.boQua = !G.daTra; } else k.boQua = true; return k; });
      check('câu hỏi: vạch Đọc kỹ chạy hết mới chọn được, bấm sớm không tính', (r.doc || r.ms <= 3000) && r.vach && r.ms >= 1500 && r.boQua, r); }
    await traLoi(p, false);
    const sai = await p.evaluate(() => ({ giao: EduArenaCau.state().T.giao, dung: document.querySelectorAll('.cl-da .is-dung').length, sai: document.querySelectorAll('.cl-da .is-sai').length, kq: document.querySelector('[data-kq]').innerText }));
    check('trả lời sai: bạn giao cầu, hiện đáp án đúng, chờ em bấm mới đấu tiếp', sai.giao === 'ban' && sai.dung === 1 && sai.sai === 1 && /Đáp án là/.test(sai.kq), sai);
    { const k = await p.evaluate(() => { const b = document.querySelector('[data-lam="tiepcau"]'); return { tat: b.disabled, lai: /hỏi lại/.test(document.querySelector('[data-kq]').innerText), cho: EduArenaCau.state().T.hoiLai.length }; });
      check('trả lời sai: nút ra sân chờ em đọc lời giải; câu sai được hẹn hỏi lại', k.tat && k.lai && k.cho === 1, k); }
    await p.waitForSelector('[data-lam="tiepcau"]:not(:disabled)'); await p.click('[data-lam="tiepcau"]');
    check('bạn tự giao cầu sang', await cho(p, () => EduArenaCau.state().pha === 'bay' && EduArenaCau.state().F.tu === 'ban'));
    check('lúc đánh cầu: nút, bảng điểm, lời nhắc không đè nhau', !(await gon(p)).length, await gon(p));
    // Đứng yên không đỡ: cầu rơi, bạn thắng pha và được điểm (bạn đang giao)
    await p.evaluate(() => { EduArenaCauCore.MUC.de.do = 0; EduArenaCau.state().P.em.x = -2.2; });
    const het1 = await cho(p, () => EduArenaCau.state().pha === 'xong', null, 12000), s1 = await st(p);
    check('không đỡ: hết pha, điểm chỉ về bên giao cầu', het1 && s1.em === 0 && s1.ban <= 1, s1);
    await p.evaluate(() => { EduArenaCauCore.MUC.de.do = 1; });

    await cho(p, () => EduArenaCau.state().pha === 'hoi' && EduArenaCau.state().T.cau === 1); await traLoi(p, true);
    const dung = await st(p); check('trả lời đúng: em giao cầu, có một cú đập mạnh', dung.giao === 'em' && dung.suc === 1, dung);
    await cho(p, () => EduArenaCau.state().pha === 'giao'); await sleep(500); await p.keyboard.press('KeyA');
    check('phím A giao cầu', await cho(p, () => EduArenaCau.state().pha === 'bay' && EduArenaCau.state().F.tu === 'em', null, 3000));
    // Tạm dừng giữa pha: cầu đứng lại, chơi tiếp thì bay tiếp
    await p.keyboard.press('KeyP'); const i1 = await p.evaluate(() => EduArenaCau.state().F.i); await sleep(500); const n = await p.evaluate(() => [EduArenaCau.state().F.i, EduArenaCau.state().pha, document.querySelector('.cl-hop').innerText]);
    check('phím P tạm dừng: cầu đứng lại, có hướng dẫn', n[0] === i1 && n[1] === 'nghi' && /Tạm dừng/.test(n[2]), n);
    await p.keyboard.press('Escape'); check('Esc trong lúc tạm dừng thì chơi tiếp', (await st(p)).pha === 'bay');
    await tuDanh(p);
    ctx.check3d('chạy tới và bấm đúng nhịp thì đánh được cầu, đếm cú đúng nhịp', await cho(p, () => { const G = EduArenaCau.state(); /* bạn máy có thể trượt ngay quả đầu, hết pha: trả lời câu kế rồi đánh tiếp */ if (G.pha === 'hoi' && !G.daTra) document.querySelectorAll('[data-da]')[G.q.correctIdx].click(); return G.T.dep > 0; }, null, 40000), await st(p));
    await shot(p, 'arena-cau-danh.png');

    // Chơi tới hết trận
    const t0 = Date.now(); let g = null; while (Date.now() - t0 < 150000) { g = await st(p); if (g.pha === 'het') break; await p.evaluate(() => { const G = EduArenaCau.state(); if (G.pha === 'hoi' && !G.daTra) document.querySelectorAll('[data-da]')[G.q.correctIdx].click(); if (G.pha === 'xong' && G.T.em < G.T.dich - 1) G.T.em = G.T.dich - 1; }); await sleep(100); }
    const kt = await p.evaluate(() => ({ chu: document.querySelector('.cl-hop').innerText, p: EduArena.api.profile().cau, xu: EduArena.api.profile().coins, daily: EduArena.api.profile().daily, on: document.querySelectorAll('.cl-hop .ar-review').length }));
    check('hết trận: tỉ số, câu đúng, xu; ghi vào hồ sơ; câu sai có phần xem lại', g.pha === 'het' && kt.p.tran === 1 && kt.p.thang === 1 && kt.xu > 10 && /câu đúng/.test(kt.chu) && kt.on === 1, { g, kt });
    check('màn kết thúc: không emoji, không tràn', !EMOJI.test(kt.chu) && !(await gon(p)).length, await gon(p));
    await shot(p, 'arena-cau-het.png');
    await p.click('[data-lam="doi"]'); await p.click('[data-chon="san.san"]');
    check('đổi sang Sân trường: dựng lại cảnh, chỉ còn một khung vẽ', await cho(p, () => !!EduArenaCau.state().V && EduArenaCau.state().chon.san === 'san', null, 30000) && (await p.evaluate(() => document.querySelectorAll('.cl-3d').length)) === 1);
    await p.click('[data-lam="thoat"]'); await sleep(400);
    check('Về sân trường: đóng hẳn, sân trường còn nguyên', await p.evaluate(() => !EduArenaCau.state() && !document.getElementById('arCau').open && EduArena.api.role() === 'san' && !!document.querySelector('.sn-khung')));
    check('cả trận: 0 lượt gọi Firebase/Apps Script, không lỗi', !goi.some((u) => FIREBASE.test(u)) && !loi.length, { loi, fb: goi.filter((u) => FIREBASE.test(u)) });
    await p.close();
  }

  // ── Từ sân trường và Phòng Tin học ──
  {
    const p = await page({ width: 1366, height: 650 }); await mo(p, false); await p.click('[data-lam="thoat"]'); await sleep(400);
    await p.keyboard.press('KeyM'); await sleep(500); await p.click('[data-di="san.the"]'); await sleep(300); await p.click('#arNhaTC [data-mon-tc="cau"]');
    check('Đi nhanh "Nhà thể chất" → Cầu lông: vào sân cầu lông luôn', await cho(p, () => !!EduArenaCau.state(), null, 12000));
    await p.evaluate(() => EduArenaCau.dong()); await p.goto(base + 'arena.html?vai=solo', { waitUntil: 'networkidle0' }); await p.click('[data-cau-long]');
    check('Phòng Tin học có nút ra sân cầu lông với bộ câu đang chọn', await cho(p, () => !!EduArenaCau.state())); await p.close();
  }

  // ── Điện thoại, bản tranh (máy không có 3D) ──
  {
    const p = await page({ width: 390, height: 844, isMobile: true, hasTouch: true });
    check('máy tắt 3D: dựng bản tranh, không tải three.js', await mo(p, false, { tran: 3, thang: 2, chuoi: 0, dai: 0, muc: {} }) && (await st(p)).ba === false && !(await p.evaluate(() => performance.getEntriesByType('resource').some((r) => /three-san|san3d/.test(r.name)))), await st(p));
    check('thắng 2 trận: Bãi biển đã mở', await p.evaluate(() => !document.querySelector('[data-chon="san.bien"]').disabled && document.querySelector('[data-chon="san.dinh"]').disabled));
    check('điện thoại: màn chọn không tràn', !(await gon(p)).length, await gon(p)); await shot(p, 'arena-cau-dt-chon.png');
    await p.click('[data-lam="vao"]'); await cho(p, () => EduArenaCau.state().pha === 'hoi'); await sleep(300); check('điện thoại: màn câu hỏi không tràn', !(await gon(p)).length, await gon(p));
    await traLoi(p, true); await cho(p, () => EduArenaCau.state().pha === 'giao'); await sleep(500); check('điện thoại: nút đánh không tràn, không đè', !(await gon(p)).length, await gon(p));
    await p.tap('[data-danh="bong"]'); check('chạm nút Bổng thì giao cầu', await cho(p, () => EduArenaCau.state().pha === 'bay', null, 3000));
    const x0 = await p.evaluate(() => { EduArenaCauCore.MUC.de.do = 0; EduArenaCau.state().P.em.vx = 0; return EduArenaCau.state().P.em.x; });
    await p.touchscreen.touchStart(110, 520); await p.touchscreen.touchMove(180, 520); await sleep(350); const x1 = await p.evaluate(() => EduArenaCau.state().P.em.x); await p.touchscreen.touchEnd();
    check('kéo ngón tay bên trái thì em chạy theo', x1 > x0 + .2, { x0, x1 });
    await p.evaluate(() => { EduArenaCauCore.MUC.de.do = 1; }); await tuDanh(p);
    check('bản tranh: đánh qua lại được', await cho(p, () => { const G = EduArenaCau.state(); if (G.pha === 'hoi' && !G.daTra) document.querySelectorAll('[data-da]')[G.q.correctIdx].click(); return G.T.dep > 0; }, null, 30000), await st(p)); await shot(p, 'arena-cau-dt.png'); await p.close();
  }
}
