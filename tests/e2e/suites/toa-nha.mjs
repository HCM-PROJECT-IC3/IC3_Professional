// Toà nhà học 4 tầng (js/arena/arena-toa-nha.js): vào từ Sân trường, sơ đồ phẳng cho máy yếu, đi lại, thang bộ, thang máy, xoay đủ vòng, lối ra; và máy quay trong các phòng ở sân.
import { TEST_SCHOOL } from './_helpers.mjs';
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
  const theoDoi = (p) => { const goi = [], loi = [], xem = { bat: false }; p.on('request', (r) => { if (xem.bat && !/^http:\/\/127\.0\.0\.1/.test(r.url()) && FIREBASE.test(r.url())) goi.push(r.url()); }); p.on('pageerror', (e) => { if (!/^InvalidStateError: Transition was aborted|^Transition was aborted/.test(e.message)) loi.push(e.message); /* rời trang chủ giữa lúc Chrome đang chuyển cảnh: Chrome tự huỷ, trang không hỏng gì */ }); return { goi, loi, bat: () => { xem.bat = true; } }; };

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
    /* Mạch nối cả dự án: lớp học → trang Tự học → về đúng lớp, có xu → Phòng Tin học → về lại toà nhà */
    const xu0 = await p.evaluate(() => EduArena.api.profile().coins), viec = () => p.evaluate(() => (document.querySelector('#arToaNha [data-tn-ngay2] b') || {}).textContent || '');
    check(`${ten}: sơ đồ có dòng việc kế tiếp trong ngày`, /^Việc 1\/\d: Học một bài$/.test(await viec()), await viec());
    await p.keyboard.press('Escape'); await bam(p, '#arToaNha .tn-ds [data-ph="4b"]'); const [sang] = await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }).then(() => true, () => false), bam(p, '#arToaNha [data-lamph="4b.0"]')]);
    check(`${ten}: lớp 4B mở đúng trang Tự học lớp 4`, sang && /tu-hoc\.html#lop-4$/.test(p.url()), p.url());
    const nut = await p.evaluate(() => { const a = document.querySelector('.ve-phong a'), r = a && a.getBoundingClientRect(); return a && { chu: a.innerText.trim(), nhan: a.getAttribute('aria-label'), cao: r.height, trong: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
    check(`${ten}: trang Tự học có nút về lớp 4B`, nut && nut.chu === (co.width > 700 ? 'Về lớp 4B' : 'Về phòng') && nut.nhan === 'Về lớp 4B' && nut.cao >= 44 && nut.trong, nut); await shot(p, `toa-nha-ve-phong-${co.width}.png`);
    await p.evaluate(() => localStorage.setItem('tuhoc_v1', JSON.stringify({ 'lop-4-bai-1': 1 }))); await p.mouse.click(co.width / 2, 300);
    check(`${ten}: học xong thì nút báo Xong`, await cho(p, () => /^Xong/.test(document.querySelector('.ve-phong a').innerText), null, 3000));
    await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), bam(p, '.ve-phong a')]); await san(p);
    const ve = await p.evaluate(() => { const G = EduArenaToaNha.state(), P = EduArena.api.profile(); return { phong: G.P.cho.id, xu: P.coins, xong: P.ngayHoc.xong, con: sessionStorage.getItem('ve_phong') }; });
    check(`${ten}: bấm nút thì về đúng lớp 4B, được cộng 5 xu một lần`, ve.phong === '4b' && ve.xu === xu0 + 5 && ve.xong.join() === 'lop' && !ve.con, [xu0, ve]);
    check(`${ten}: việc kế tiếp là luyện một trận`, /^Việc 2\/\d: Luyện một trận$/.test(await viec()), await viec());
    await bam(p, '#arToaNha [data-tang="3"]'); await bam(p, '#arToaNha .tn-ds [data-ph="tin1"]'); await bam(p, '#arToaNha [data-lamph="tin1.0"]');
    check(`${ten}: Phòng Tin học 1 mở màn luyện bài, có nút về phòng`, await cho(p, () => EduArena.api.role() === 'solo' && !document.querySelector('dialog[open]') && document.querySelector('#arVeTN').offsetWidth > 0, null, 5000)); await shot(p, `toa-nha-luyen-${co.width}.png`);
    await p.evaluate(() => { EduArena.api.profile().games++; EduArena.api.save(); }); await bam(p, '#arVeTN');
    check(`${ten}: luyện xong về lại toà nhà, việc 2 đã xong`, await san(p) && await p.evaluate(() => EduArenaToaNha.state().P.cho.id === 'tin1' && EduArena.api.profile().ngayHoc.xong.join() === 'lop,tin'));
    await bam(p, '#arToaNha [data-tang="1"]'); await bam(p, '#arToaNha .tn-ds [data-ph="thethao"]'); await bam(p, '#arToaNha [data-lamph="thethao.0"]');
    check(`${ten}: Nhà thể thao mở bảng chọn môn`, await cho(p, () => { const x = document.querySelector('#arNhaTC'); return x && x.open; })); await bam(p, '#arNhaTC [data-dong]');
    check(`${ten}: đóng bảng môn thì về lại Nhà thể thao`, await san(p) && await p.evaluate(() => EduArenaToaNha.state().P.cho.id === 'thethao')); const h2 = await gon(p); check(`${ten}: dòng việc trong ngày không tràn chữ`, !h2.length, h2);
    await bam(p, '#arToaNha .tn-ds [data-ph="thuvien"]'); await bam(p, '#arToaNha [data-lamph="thuvien.0"]');
    check(`${ten}: Sổ tay trống thì báo tại chỗ, không đưa em sang trang khác`, await cho(p, () => /Sổ tay của em chưa có câu nào/.test(document.querySelector('#arToaNha').textContent), null, 3000) && /arena\.html/.test(p.url()));
    await p.evaluate((sc) => { localStorage.setItem('eduquiz_school_code_v1', JSON.stringify(sc)); EduWrongbook.record({ name: EduArena.api.nickName(), cls: '', school: '' }, [{ q: { type: 'single', question: 'Thiết bị nào là thiết bị vào?', options: ['Bàn phím', 'Loa'], correct: ['Bàn phím'], explanation: '', imageUrl: '' }, ok: false }], { src: 'thử' }); }, TEST_SCHOOL);
    if (!await p.evaluate(() => !!document.querySelector('#arToaNha [data-lamph="thuvien.0"]'))) await bam(p, '#arToaNha .tn-ds [data-ph="thuvien"]');
    await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), bam(p, '#arToaNha [data-lamph="thuvien.0"]')]);
    check(`${ten}: có câu sai thì Thư viện mở đúng Sổ tay của em, có nút về`, await cho(p, () => /Thiết bị nào là thiết bị vào/.test(document.body.innerText) && !!document.querySelector('.ve-phong')), p.url()); await shot(p, `toa-nha-so-tay-${co.width}.png`);
    await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), bam(p, '.ve-phong a')]); check(`${ten}: từ Sổ tay về lại Thư viện`, await san(p) && await p.evaluate(() => EduArenaToaNha.state().P.cho.id === 'thuvien'));
    await p.keyboard.press('Escape');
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
    await p.evaluate(() => { const G = EduArenaToaNha.state(), b = G.P.ban[1]; b.ds = null; b.nghi = 9; G.P.x = b.x + .6; G.P.z = b.z; }); await cho(p, () => /^Hỏi chuyện/.test(document.querySelector('#arToaNha [data-tn-nut]').textContent)); await p.keyboard.press('Enter');
    check('đứng cạnh một bạn: bấm Enter là hỏi chuyện được, có câu đố thiết bị', await cho(p, () => !!document.querySelector('#arToaNha [data-lam="domay"]')) && await bam(p, '#arToaNha [data-lam="domay"]') && await bam(p, '#arToaNha [data-tra="0"]') && await p.evaluate(() => /^(Đúng rồi|Chưa đúng)/.test(document.querySelector('#arToaNha [data-tn-tra]').textContent))); await p.keyboard.press('Escape'); check('Esc đóng thẻ trước, chưa rời toà nhà', await p.evaluate(() => !!EduArenaToaNha.state() && document.querySelector('#arToaNha').open));
    /* bóng của người và vật đang động: sàn, bàn, nhựa, sắt đều nhận; robot, vật in 3D đều đổ bóng */
    const bong = await p.evaluate(() => { const S = EduSan3D, thieu = ['gachN', 'sanGo', 'sonN', 'ban', 'nhua2', 'sat', 'sonT'].filter((k) => { const s = { uniforms: {}, vertexShader: '', fragmentShader: '#include <lights_fragment_begin>' }; S.vl(k).onBeforeCompile(s); return !/bongDong/.test(s.fragmentShader); }); return { thieu, em: (() => { let n = 0; EduArenaToaNha.state().V.em.goc.traverse((m) => { if (m.isMesh && m.castShadow) n++; }); return n; })() }; });
    check('sàn, bàn, nhựa, sắt đều nhận bóng của người và vật đang động', !bong.thieu.length && bong.em > 0, bong);
    await di('5a', 'bo'); check('thang bộ lên tầng 3, tới lớp 5A', await o('5a', 60000) && await p.evaluate(() => EduArenaToaNha.state().P.cho.tang === 3));
    await di('cantin', 'may'); const thay = await cho(p, () => EduArenaToaNha.state().P.trongMay, null, 40000); check('thang máy xuống tầng 1, tới căng tin', thay && await o('cantin', 60000) && await p.evaluate(() => EduArenaToaNha.state().P.cho.tang === 1));
    await shot(p, 'toa-nha-cantin.png'); const h = await gon(p); check('chữ từ 14px, không tràn', !h.length, h);
    await p.keyboard.press('KeyV'); await sleep(700); await shot(p, 'toa-nha-tren.png'); await p.keyboard.press('KeyV');
    await p.keyboard.press('Escape'); check('Esc về Sân trường, gỡ hẳn cảnh toà nhà', await cho(p, () => !EduArenaToaNha.state() && !document.querySelector('#arToaNha canvas') && !!document.querySelector('.sn-khung')));
    check('đi khắp toà nhà: không gọi Firebase, Apps Script; không lỗi trang', !t.goi.length && !t.loi.length, [t.goi, t.loi]);

    // ── Buổi tối: phòng sáng đèn, ngoài nhà là đêm; về sân thì sân không bị tối lây. Đồ trong sân trước chặn người ──
    { const q = await page({ width: 1366, height: 700 }), u = theoDoi(q); await mo(q, true, '?vao=toanha&canh=he,toi,nang'); const len = await san(q); await sleep(600);
      const dem = await q.evaluate(() => EduSan3D.chung.uNgoai.value.w), vat = await q.evaluate(() => { const K = EduToaNha, c = [[3.1, 12.18], [7.5, 12.2], [-7.5, 12.2], [6.2, 16.4], [3.4, 18.8]], D = K.duong({ x: -9, z: 15, tang: 1 }, { x: 9, z: 15, tang: 1 }), d = D && D.doan[0].ds; return { qua: c.filter(([x, z]) => K.can(1).some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3])).length, duong: !!d && d.length > 1, vao: !!K.duong({ x: 0, z: 16, tang: 1 }, { x: 0, z: 4, tang: 1 }) }; });
      check('buổi tối: ngoài toà nhà là đêm', len && dem === 1, dem); check('sân trước: cột, bồn hoa, bệ cờ, cột đèn đều chặn người; vẫn có đường vào nhà', vat.qua === 5 && vat.duong && vat.vao, vat); await shot(q, 'toa-nha-toi.png');
      await q.keyboard.press('Escape'); check('về sân buổi tối: sân không bị tối lây', await cho(q, () => !EduArenaToaNha.state() && window.EduArenaSan.may3() && EduArenaSan.may3().C && EduSan3D.chung.uNgoai.value.w === 0, null, 40000)); check('toà nhà buổi tối: không lỗi trang', !u.loi.length, u.loi); await q.close(); }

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
