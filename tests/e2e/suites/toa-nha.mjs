// Toà nhà học 4 tầng (js/arena/arena-toa-nha.js): vào từ Sân trường, sơ đồ phẳng cho máy yếu, đi lại, thang bộ, thang máy, xoay đủ vòng, lối ra; và máy quay trong các phòng ở sân.
const FIREBASE = /firestore|firebaseio|identitytoolkit|script\.google/;

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const cho = (p, f, a, ms) => p.waitForFunction(f, { timeout: ms || 15000, polling: 50 }, a).then(() => true, () => false);
  const shot = async (p, f) => { await p.bringToFront(); await sleep(200); await ctx.shot(p, f, { fullPage: false }); };
  const mo = async (p, ba, them) => {
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' });
    await p.evaluate((b) => { localStorage.setItem('arena_san_3d', b ? '1' : '0'); localStorage.setItem('arena_tham_quan_v1', '1'); localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: {}, players: { bin: Object.assign(window.EduArenaCore.newProfile(), { games: 9, tqXem: { lop: 1, tin: 1, tv: 1, tt: 1 } }) } })); }, ba);
    await p.goto(base + 'arena.html' + (them || '') + (ba ? (them ? '&' : '?') + '3d=1' : ''), { waitUntil: 'networkidle0' });
  };
  const san = (p) => cho(p, () => { const G = window.EduArenaToaNha && EduArenaToaNha.state(); return !!(G && (G.V || G.phang)); }, null, 60000);
  const bam = (p, q) => p.evaluate((x) => { const e = document.querySelector(x); if (!e) return false; e.click(); return true; }, q);
  /** Chữ từ 14px, nút không tràn chữ, trang không cuộn ngang. */
  const gon = (p) => p.evaluate(() => {
    const hong = [], d = document.getElementById('arToaNha');
    d.querySelectorAll(':is(b, small, span, p, button, h2, h3, h4, label)').forEach((e) => { if (!e.closest('svg') && e.offsetWidth && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14) hong.push('chữ nhỏ: ' + e.textContent.slice(0, 30)); });
    d.querySelectorAll('button').forEach((e) => { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) hong.push('nút tràn chữ: ' + e.textContent.slice(0, 30)); });
    if (d.scrollWidth > d.clientWidth + 1) hong.push('cuộn ngang'); return hong;
  });
  const theoDoi = (p) => { const goi = [], loi = [], xem = { bat: false }; p.on('request', (r) => { if (xem.bat && FIREBASE.test(r.url())) goi.push(r.url()); }); p.on('pageerror', (e) => loi.push(e.message)); return { goi, loi, bat: () => { xem.bat = true; } }; };

  // ── Tranh vẽ (máy yếu, máy CI): sơ đồ phẳng ──
  for (const [ten, co] of [['máy tính', { width: 1366, height: 700 }], ['điện thoại', { width: 390, height: 800, isMobile: true, hasTouch: true }]]) {
    const p = await page(co), t = theoDoi(p);
    await mo(p, false); t.bat();
    check(`${ten}: sân trường có lối vào Toà nhà ở cổng giữa và trong nút Thêm`, await p.evaluate(() => !!document.querySelector('[data-cho="toanha"]') && !!document.querySelector('.sn-them [data-toanha]')));
    check(`${ten}: chưa vào thì chưa tải file của toà nhà`, await p.evaluate(() => !performance.getEntriesByType('resource').some((r) => /toa-nha/.test(r.name))));
    await bam(p, '[data-cho="toanha"]');
    check(`${ten}: bấm cổng giữa là mở, máy không có 3D thì hiện sơ đồ tầng`, await san(p) && await p.evaluate(() => EduArenaToaNha.state().phang && !!document.querySelector('#arToaNha .tn-cuon svg')));
    await cho(p, () => getComputedStyle(document.querySelector('#arToaNha')).position === 'fixed');
    const tang = []; for (const i of [1, 2, 3, 4]) { await bam(p, `#arToaNha [data-tang="${i}"]`); tang.push(await p.evaluate(() => document.querySelectorAll('#arToaNha .tn-ds [data-ph]').length)); }
    check(`${ten}: đủ 4 tầng, tầng nào cũng có phòng`, tang.length === 4 && tang.every((n) => n >= 5), tang);
    const tim = await p.evaluate(() => { const o = document.querySelector('#arToaNha [data-tn-tim]'), r = {}; ['can tin', 'nha an', 'the thao', '5a', 'thu vien'].forEach((q) => { o.value = q; o.dispatchEvent(new Event('input', { bubbles: true })); r[q] = document.querySelector('#arToaNha [data-tn-kq] [data-ph]')?.dataset.ph; }); return r; });
    check(`${ten}: gõ không dấu vẫn tìm ra căng tin, nhà ăn, nhà thể thao, lớp 5A, thư viện`, tim['can tin'] === 'cantin' && tim['nha an'] === 'nhaan' && tim['the thao'] === 'thethao' && tim['5a'] === '5a' && tim['thu vien'] === 'thuvien', tim);
    await bam(p, '#arToaNha [data-tang="2"]'); await bam(p, '#arToaNha .tn-ds [data-ph="3a"]');
    const lop = await p.evaluate(() => ({ ghe: document.querySelectorAll('#arToaNha [data-ghe]').length, tb: document.querySelectorAll('#arToaNha [data-tb]').length, kieu: document.querySelectorAll('#arToaNha [data-xep]').length }));
    check(`${ten}: lớp 3A có sơ đồ chỗ ngồi, nhiều kiểu xếp bàn, danh sách thiết bị`, lop.ghe >= 20 && lop.tb >= 8 && lop.kieu >= 3, lop);
    await p.evaluate(() => document.querySelector('#arToaNha [data-ghe="7"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await bam(p, '#arToaNha [data-xep]:not([aria-checked="true"])');
    const luu = await p.evaluate(() => EduArena.api.profile().toaNha);
    check(`${ten}: chọn chỗ ngồi, đổi kiểu xếp bàn được lưu trên máy`, luu && luu.ghe && luu.ghe.ph === '3a' && luu.ghe.so === 7 && !!luu.xep['3a'], luu);
    await bam(p, '#arToaNha [data-tb]'); check(`${ten}: bấm thiết bị thì hiện công dụng`, await p.evaluate(() => { const e = document.querySelector('#arToaNha [data-tn-the]'); return !e.hidden && e.innerText.length > 40; })); 
    const h = await gon(p); check(`${ten}: chữ từ 14px, không tràn`, !h.length, h); await shot(p, `toa-nha-phang-${co.width}.png`);
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    check(`${ten}: Esc về Sân trường`, await cho(p, () => !EduArenaToaNha.state() && !document.querySelector('dialog[open]') && !!document.querySelector('.sn-khung')));
    check(`${ten}: không gọi Firebase, Apps Script; không lỗi trang`, !t.goi.length && !t.loi.length, [t.goi, t.loi]);
    await p.close();
  }

  // ── 3D: đi trong toà nhà ──
  if (ctx.co3d('Toà nhà 3D: đi, xoay, thang bộ, thang máy')) {
    const p = await page({ width: 1366, height: 700 }), t = theoDoi(p); await mo(p, true, '?vao=toanha&toi=3a'); t.bat();
    check('?vao=toanha&toi=3a mở thẳng ở cửa lớp 3A, tầng 2', await san(p) && await p.evaluate(() => { const G = EduArenaToaNha.state(); return !!G.V && G.P.cho.tang === 2; }));
    const di = (id, cach) => p.evaluate(([i, c]) => EduArenaToaNha.toiPhong(i, true, c), [id, cach]), o = (id, ms) => cho(p, (x) => { const G = EduArenaToaNha.state(); return G.P.cho.id === x && !G.buoc.length && !G.tm; }, id, ms);
    await di('3a'); check('tự đi vào lớp 3A', await o('3a', 20000)); await shot(p, 'toa-nha-3a.png');
    check('trong phòng có nút Ra khỏi phòng', await p.evaluate(() => !document.querySelector('#arToaNha [data-tn-ra]').hidden));
    const k = await p.evaluate(() => { const r = document.querySelector('#arToaNha .tn-canh').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), y0 = await p.evaluate(() => EduArenaToaNha.state().V.yaw);
    for (let i = 0; i < 3; i++) { await p.mouse.move(k[0] - 220, k[1]); await p.mouse.down(); await p.mouse.move(k[0] + 220, k[1], { steps: 8 }); await p.mouse.up(); }
    const xoay = Math.abs(await p.evaluate(() => EduArenaToaNha.state().V.yaw) - y0); check('kéo chuột: máy quay xoay quá một vòng, không bị chặn', xoay > Math.PI * 2, xoay);
    await p.keyboard.press('KeyR'); check('phím R: tự đi ra khỏi phòng', await cho(p, () => EduArenaToaNha.state().P.cho.id !== '3a', null, 15000)); await cho(p, () => !EduArenaToaNha.state().buoc.length);
    await di('5a', 'bo'); check('thang bộ lên tầng 3, tới lớp 5A', await o('5a', 60000) && await p.evaluate(() => EduArenaToaNha.state().P.cho.tang === 3));
    await di('cantin', 'may'); const thay = await cho(p, () => EduArenaToaNha.state().P.trongMay, null, 40000); check('thang máy xuống tầng 1, tới căng tin', thay && await o('cantin', 60000) && await p.evaluate(() => EduArenaToaNha.state().P.cho.tang === 1));
    await shot(p, 'toa-nha-cantin.png'); const h = await gon(p); check('chữ từ 14px, không tràn', !h.length, h);
    await p.keyboard.press('KeyV'); await sleep(700); await shot(p, 'toa-nha-tren.png'); await p.keyboard.press('KeyV');
    await p.keyboard.press('Escape'); check('Esc về Sân trường, gỡ hẳn cảnh toà nhà', await cho(p, () => !EduArenaToaNha.state() && !document.querySelector('#arToaNha canvas') && !!document.querySelector('.sn-khung')));
    check('đi khắp toà nhà: không gọi Firebase, Apps Script; không lỗi trang', !t.goi.length && !t.loi.length, [t.goi, t.loi]);

    // ── Phòng ở sân: xoay đủ vòng, không xuyên tường, có nút Ra sân ──
    await cho(p, () => EduArenaSan.may3() && EduArenaSan.may3().C, null, 40000); await sleep(800);
    const kq = [];
    for (const id of ['lop', 'tin', 'tv', 'tt']) {
      await p.evaluate((x) => { const S = EduArenaSan.state(), M = EduMatBang, n = M.NUT['trong_' + x], g = M.veNg(n[0], n[1]); S.dich = null; S.x = g[0]; S.y = g[1]; EduArenaSan.may3().gocDich = 0; }, id); await p.keyboard.press('ArrowUp');
      const vao = await cho(p, (x) => EduArenaSan.may3().phong === x, id, 6000), xa = [];
      for (let a = 0; a < 6; a++) { await p.evaluate((g) => { EduArenaSan.may3().gocDich = g; }, a * Math.PI / 3 - Math.PI + .01); await sleep(650); xa.push(await p.evaluate((x) => { const c = EduArenaSan.may3().cam.position, q = EduMatBang.PHONG[x]; return Math.abs(c.x - q.tam) < 2.7 && c.z < -2.5 && c.z > -6.75 && c.y < 3.1; }, id)); }
      kq.push([id, vao, xa.every(Boolean)]);
    }
    ctx.check3d('bốn phòng ở sân: quay đủ vòng, máy quay luôn ở trong phòng', kq.every((x) => x[1] && x[2]), kq);
    check('trong phòng có nút Ra sân', await cho(p, () => { const b = document.querySelector('.sn-dangphong:not([hidden]) [data-ra-san]'); return !!b && b.offsetWidth > 0; }));
    await bam(p, '[data-ra-san]'); check('bấm Ra sân: em tự đi qua cửa, ra khỏi phòng', await cho(p, () => !EduArenaSan.may3().phong && !EduArenaSan.state().dich, null, 15000)); check('không lỗi trang ở sân', !t.loi.length, t.loi);
    await p.close();
  }
}
