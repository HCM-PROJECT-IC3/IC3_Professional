// 4 môn thể thao (js/arena/arena-the-thao.js): bóng rổ, nhảy dây, sút phạt đền, chạy vượt rào. Chọn môn, trả lời, chơi hết trận, tạm dừng, bản tranh, điện thoại.
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2705}\u{274C}\u{2716}]/u;
const FIREBASE = /firestore|firebaseio|identitytoolkit|script\.google/;
const MON = ['ro', 'day', 'sut', 'chay'];

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const shot = async (p, f) => { await p.bringToFront(); await sleep(200); await ctx.shot(p, f, { fullPage: false }); };
  const cho = (p, f, a, ms) => p.waitForFunction(f, { timeout: ms || 15000, polling: 50 }, a).then(() => true, () => false);
  const mo = async (p, mon, ba, tt) => {
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' });
    await p.evaluate((b, t) => { localStorage.setItem('arena_san_3d', b ? '1' : '0'); localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: { mode: 'speed', count: 5, kinds: ['choice'], kindsV: 2 }, players: { bin: Object.assign(window.EduArenaCore.newProfile(), { coins: 10, choiNgay: { ngay: EduArena.api.today(), tran: -40, dungChoi: 0 } }, t ? { tt: t } : {}) } })); }, ba, tt);
    await p.goto(base + 'arena.html?vao=' + mon + (ba ? '&3d=1' : ''), { waitUntil: 'networkidle0' });
    return cho(p, () => { const G = window.EduArenaTT.state(); return !!(G && G.V && document.querySelector('#arTT [data-lam="vao"]:not(:disabled)')); }, null, 40000);
  };
  const st = (p) => p.evaluate(() => { const G = EduArenaTT.state(); return G && { mon: G.chon.mon, pha: G.pha, ph: G.P.phase, ba: G.V && G.V.ba, em: G.T && G.T.em, ban: G.T && G.T.ban, cau: G.T && G.T.cau, dung: G.T && G.T.dung }; });
  /** Mọi bảng chữ đang hiện nằm trọn trong màn, không che nhau, chữ từ 13px, nút không tràn chữ. */
  const gon = (p) => p.evaluate(() => {
    const hong = [], W = innerWidth, H = innerHeight, q = ['.cl-hop', '.cl-bang', '.cl-phim', '.cl-meo', '.cl-goc'].map((s) => document.querySelector('#arTT ' + s)).filter((e) => e && !e.hidden && e.offsetWidth).map((e) => [e.className, e.getBoundingClientRect()]);
    q.forEach(([n, r]) => { if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) hong.push(n + ' tràn màn'); });
    q.forEach(([a, r], i) => q.slice(i + 1).forEach(([b, s]) => { if (r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1) hong.push(a + ' đè ' + b); }));
    document.querySelectorAll('#arTT :is(b, small, span, p, button, h2, h3)').forEach((e) => { if (e.offsetWidth && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 13) hong.push('chữ nhỏ: ' + e.textContent.slice(0, 30)); });
    document.querySelectorAll('#arTT button').forEach((e) => { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) hong.push('nút tràn chữ: ' + e.textContent.slice(0, 30)); });
    return hong;
  });
  const traLoi = async (p, dung) => { await p.waitForFunction(() => { const G = EduArenaTT.state(); return !!G && (!G.doc || G.doc.xong()); }, { timeout: 8000, polling: 50 }); return p.evaluate((d) => { const G = EduArenaTT.state(), i = d ? G.q.correctIdx : (G.q.correctIdx + 1) % G.q.options.length; document.querySelectorAll('#arTT [data-da]')[i].click(); }, dung); };
  /** Người máy chơi: trả lời đúng mọi câu, bấm đúng lúc bằng chính phím của trò chơi. */
  const tuChoi = (p) => p.evaluate(() => { clearInterval(window.__d); const K = EduArenaTTCore, phim = (k, ha) => document.dispatchEvent(new KeyboardEvent(ha ? 'keydown' : 'keyup', { key: k, code: k === ' ' ? 'Space' : k, bubbles: true })), da = new Set(), giu = (k) => { if (!da.has(k)) { da.add(k); phim(k, true); } }, tha = (k) => { if (da.delete(k)) phim(k, false); }, bam = (k) => { phim(k, true); phim(k, false); };
    window.__d = setInterval(() => {
      const G = EduArenaTT.state(); if (!G || !G.T) return; if (G.pha === 'hoi' && !G.daTra) { document.querySelectorAll('#arTT [data-da]')[G.q.correctIdx].click(); return; } if (G.pha !== 'choi') { [...da].forEach(tha); return; } const P = G.P, m = G.T.mon;
      if (m === 'ro' && P.phase === 'em' && !P.bong) { if (P.nap) { if (P.luc >= K.RO.dep - .03 && P.tg > .1) tha(' '); } else if (P.cho <= 0) { tha(' '); giu(' '); } }
      if (m === 'day' && P.th < Math.PI && (Math.PI - P.th) / P.w < .18 && P.em.y <= 0 && P.vap <= 0) bam(' ');
      if (m === 'sut') { if (P.phase === 'ngam') { if (P.nap) { if (P.luc > .68) tha(' '); } else if (P.ngam.x < 1.55) giu('ArrowRight'); else { tha('ArrowRight'); tha(' '); giu(' '); } } else tha(' '); }
      if (m === 'chay') { const o = P.ds.filter((x) => x.z > P.s + .1 && x.z < P.s + 9); if (!o.length) return; const z = Math.min(...o.map((x) => x.z)), h = o.filter((x) => x.z === z), c = (l) => h.find((x) => x.l === l), t = c(P.l); if (!t) return; if (t.loai === 'rao') { if (z - P.s < P.v * .28 && P.em.y <= 0) bam(' '); return; } const n = [0, -1, 1].find((l) => !c(l) || c(l).loai === 'rao'); bam(n < P.l ? 'ArrowLeft' : 'ArrowRight'); }
    }, 10); });

  // ── Bản 3D: vào từng môn, chơi một lượt (máy CI vẽ bằng CPU: ép 3D làm trang mở quá 30 giây → chỉ chạy ở máy có card hình) ──
  if (ctx.co3d('Bản 3D: vào từng môn, chơi một lượt')) {
    const p = await page({ width: 1366, height: 650 }), goi = [], loi = []; p.on('request', (r) => { if (/arena\.html\?vao=/.test(r.url())) goi.length = 0; goi.push(r.url()); }); p.on('pageerror', (e) => loi.push(e.message));
    ctx.check3d('?vao=ro mở thẳng sân bóng rổ 3D', await mo(p, 'ro', true) && (await st(p)).ba === true, await st(p));
    for (const m of MON) {
      if (m !== 'ro') await p.click(`#arTT [data-chon="mon.${m}"]`);
      const co = await cho(p, (x) => { const G = EduArenaTT.state(); return G.chon.mon === x && G.V && G.V.ba; }, m, 40000), chu = await p.evaluate(() => { const h = document.querySelector('#arTT .cl-hop'); return { t: h.innerText, cuon: h.scrollHeight - h.clientHeight }; });
      ctx.check3d(`${m}: đổi môn ngay trên bảng chọn, dựng được sân 3D, vừa màn 1366×650, không emoji`, co && chu.cuon <= 0 && !EMOJI.test(chu.t) && !(await gon(p)).length, [co, chu.cuon, await gon(p)]);
      await sleep(700); await shot(p, `arena-tt-${m}-chon.png`); await p.click('#arTT [data-lam="vao"]'); await cho(p, () => EduArenaTT.state().pha === 'hoi'); await traLoi(p, m !== 'ro');
      if (m === 'ro') { const s = await p.evaluate(() => ({ dung: document.querySelectorAll('#arTT .cl-da .is-dung').length, sai: document.querySelectorAll('#arTT .cl-da .is-sai').length, kq: document.querySelector('#arTT [data-kq]').innerText })); check('trả lời sai: hiện đáp án đúng, chờ em bấm mới chơi', s.dung === 1 && s.sai === 1 && /Đáp án là/.test(s.kq), s); await p.waitForSelector('#arTT [data-lam="tiepcau"]:not(:disabled)'); await p.click('#arTT [data-lam="tiepcau"]'); }
      const vao = await cho(p, () => EduArenaTT.state().pha === 'choi'); await sleep(1300); const h = await gon(p); check(`${m}: vào lượt chơi, bảng điểm, nút, lời nhắc không đè nhau`, vao && !h.length, h);
      if (m === 'ro') check('bóng rổ: trả lời sai chỉ được 1 quả', await p.evaluate(() => EduArenaTT.state().P.tong === 1));
      if (m === 'sut') { await tuChoi(p); await cho(p, () => EduArenaTT.state().P.phase === 'thu', null, 12000); const t = await p.evaluate(() => document.querySelector('#arTT [data-ten]').textContent); check('sút phạt đền: sút xong thì đổi sang làm thủ môn, nút đổi thành Bay người', t === 'Bay người', t); await p.evaluate(() => clearInterval(window.__d)); }
      await shot(p, `arena-tt-${m}-choi.png`);
      // Tạm dừng rồi bỏ trận về bảng chọn
      if (await p.evaluate(() => EduArenaTT.state().pha === 'choi')) { await p.keyboard.press('KeyP'); const dung = await st(p); check(`${m}: phím P tạm dừng, hiện luật và nút Chơi tiếp`, dung.pha === 'nghi' && await p.evaluate(() => /Chơi tiếp/.test(document.querySelector('#arTT .cl-hop').innerText)), dung); await p.click('#arTT [data-lam="bo"]'); } else await cho(p, () => EduArenaTT.state().pha === 'hoi').then(() => p.keyboard.press('KeyP')).then(() => p.click('#arTT [data-lam="bo"]'));
    }
    check('cả 4 môn không gọi Firebase, Apps Script; không lỗi trang', !goi.some((u) => FIREBASE.test(u)) && !loi.length, [goi.filter((u) => FIREBASE.test(u)), loi]);
    await p.keyboard.press('Escape'); check('Escape ở bảng chọn: về Sân trường', await cho(p, () => !EduArenaTT.state() && !document.querySelector('#arTT[open]') && !!document.querySelector('.sn-khung')));
    await p.close();
  }

  // ── Bản tranh: chơi hết trận cả 4 môn ──
  {
    const p = await page({ width: 1366, height: 650 }), goi = [], loi = []; p.on('request', (r) => { if (/arena\.html\?vao=/.test(r.url())) goi.length = 0; goi.push(r.url()); }); p.on('pageerror', (e) => loi.push(e.message));
    check('máy tắt 3D: dùng bản tranh, không tải three.js', await mo(p, 'day', false) && (await st(p)).ba === false && !goi.some((u) => /three-san|s3-/.test(u)), await st(p));
    { const t = await p.evaluate(() => { const k = EduArenaTTCore.thuThach(EduArena.api.today()), b = document.querySelector('#arTT .tt-thu button'); const r = { mon: k.mon, chu: document.querySelector('#arTT .tt-thu').textContent, nut: !!b }; if (b) b.click(); r.sau = EduArenaTT.state().chon.mon; const v = document.querySelector('#arTT [data-chon="mon.day"]'); if (v && r.sau !== 'day') v.click(); return r; });
      check('Thử thách hôm nay hiện ở bảng chọn; nút Chọn môn này chuyển sang đúng môn', t.chu.includes('Thử thách hôm nay') && t.sau === t.mon && (t.mon === 'day' ? !t.nut : t.nut), t); }
    for (const m of ['day', 'chay', 'ro', 'sut']) {
      if (m !== 'day') { await p.click(`#arTT [data-chon="mon.${m}"]`); await cho(p, (x) => { const G = EduArenaTT.state(); return G.chon.mon === x && G.V; }, m); }
      const xu = await p.evaluate(() => EduArena.api.profile().coins); await tuChoi(p); await p.click('#arTT [data-lam="vao"]'); const het = await cho(p, () => EduArenaTT.state().pha === 'het', null, 150000);
      const r = await p.evaluate((x) => { clearInterval(window.__d); const G = EduArenaTT.state(), q = EduArena.api.profile(); return { em: G.T.em, ban: G.T.ban, dung: G.T.dung, so: G.T.log.length, toiDa: G.T.toiDa, xu: q.coins, tt: q.tt && q.tt[x], chu: document.querySelector('#arTT .cl-hop').innerText }; }, m);
      check(`${m}: chơi hết trận, đủ số câu, có xu, lưu kỷ lục trên máy`, het && r.so === r.toiDa && r.dung === r.toiDa && r.em > 0 && r.xu > xu && r.tt && r.tt.tran === 1 && !EMOJI.test(r.chu), r);
      await shot(p, `arena-tt-${m}-het.png`); await p.click('#arTT [data-lam="doi"]');
    }
    check('bảng chọn ghi kỷ lục của em', await p.evaluate(() => /Kỷ lục \d+ cái/.test(document.querySelector('#arTT .cl-hop').innerText)));
    check('bản tranh không lỗi trang, không gọi Firebase', !loi.length && !goi.some((u) => FIREBASE.test(u)), loi); await p.close();
  }

  // ── Điện thoại ──
  {
    const p = await page({ width: 390, height: 844, mobile: true }), loi = []; p.on('pageerror', (e) => loi.push(e.message)); await mo(p, 'chay', false); check('điện thoại: bảng chọn vừa màn', !(await gon(p)).length, await gon(p));
    await p.click('#arTT [data-lam="vao"]'); await cho(p, () => EduArenaTT.state().pha === 'hoi'); check('điện thoại: câu hỏi vừa màn', !(await gon(p)).length, await gon(p)); await traLoi(p, true); await cho(p, () => EduArenaTT.state().pha === 'choi'); await sleep(300); check('điện thoại: đang chạy không đè nhau', !(await gon(p)).length, await gon(p));
    const k = await p.evaluate(() => { const D = document.querySelector('#arTT'), b = (t, x, y, el) => (el || D).dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y })); b('pointerdown', 200, 400); b('pointermove', 260, 400); b('pointerup', 260, 400); const G = EduArenaTT.state(), phai = G.phai; b('pointerdown', 330, 780, document.querySelector('#arTT [data-an]')); const nhan = G.nhan; b('pointerup', 330, 780); return { phai, nhan }; });
    check('điện thoại: vuốt để đổi làn, chạm nút lớn để nhảy', k.phai && k.nhan, k); await shot(p, 'arena-tt-dien-thoai.png'); check('điện thoại không lỗi trang', !loi.length, loi); await p.close();
  }

  // ── Hết lượt ra sân: phải làm bài ở chế độ học mới có thêm lượt ──
  {
    const p = await page({ width: 1366, height: 650 }); await mo(p, 'ro', false);
    const k = await p.evaluate(() => { const A = EduArena.api, P = A.profile(); P.choiNgay = { ngay: A.today(), tran: 2, dungChoi: 0 }; P.daily = { day: A.today(), correct: 3, done: false };
      document.querySelector('#arTT [data-chon="mon.day"]').click(); const v = document.querySelector('#arTT [data-lam="vao"]'), r = { tat: v.disabled, chu: document.querySelector('#arTT .cl-bo').textContent }; v.disabled = false; v.click(); r.pha = EduArenaTT.state().pha; return r; });
    check('hết 2 lượt miễn phí: nút Vào sân tắt, ghi còn thiếu mấy câu đúng ở Phòng Tin học; bấm cũng không vào trận', k.tat && /hết lượt hôm nay/.test(k.chu) && /thêm 2 câu/.test(k.chu) && k.pha === 'chon', k);
    await p.close();
  }

  // ── Từ sân trường: các bạn rủ chơi, Đi nhanh ra cổng ──
  {
    const p = await page({ width: 1366, height: 768 }); await mo(p, 'ro', false); await p.evaluate(() => EduArenaTT.dong()); await sleep(600);
    const ai = await p.evaluate(() => ({ san: EduArenaSan.KHU.san.ai.filter((a) => a.tt).map((a) => a.tt).sort().join(), cong: EduArenaSan.KHU.cong.ai.filter((a) => a.tt).map((a) => a.tt).sort().join(), di: [...document.querySelectorAll('[data-di]')].map((b) => b.dataset.di) }));
    check('trong sân có đủ 4 môn (bóng rổ, nhảy dây, sút phạt đền, vượt rào), ngoài cổng không còn môn nào; Đi nhanh có Nhà thể chất', ai.san === 'chay,day,ro,sut' && ai.cong === '' && ai.di.includes('san.the'), ai);
    await p.evaluate(() => document.querySelector('[data-di="san.the"]').click()); await cho(p, () => document.getElementById('arNhaTC')?.open);
    const tc = await p.evaluate(() => [...document.querySelectorAll('#arNhaTC [data-mon-tc]')].map((b) => b.dataset.monTc).join());
    await p.evaluate(() => document.querySelector('#arNhaTC [data-mon-tc="sut"]').click());
    check('Nhà thể chất: 5 môn, bấm "Phạt đền" là vào sân bóng luôn', tc === 'cau,ro,day,sut,chay' && await cho(p, () => EduArenaTT.state() && EduArenaTT.state().chon.mon === 'sut', null, 25000), tc); await p.close();
  }
}
