// Sân trường, Tủ đồ, câu bạn đố (js/arena/arena-san.js) và sảnh phòng cả lớp có các bạn đứng trong sân.
import { openRoom, waitSel } from './_arena-room-kit.mjs';
import { TEST_SCHOOL } from './_helpers.mjs';

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2705}\u{274C}\u{2716}]/u;
const FIREBASE = /firestore|firebaseio|identitytoolkit|script\.google/;
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const shot = async (p, f) => { await p.bringToFront(); await sleep(200); await ctx.shot(p, f, { fullPage: false }); };
  const mo = async (p, coins, them) => {
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' });
    await p.evaluate(() => localStorage.setItem('arena_san_3d', '0')); // phần lớn bộ này kiểm tranh vẽ; cảnh 3D có khối riêng ở dưới (?3d=1)
    await p.evaluate((c, t) => localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: { mode: 'speed', count: 5, kinds: ['choice'], kindsV: 2 }, players: { bin: Object.assign(window.EduArenaCore.newProfile(), { coins: c }, t) } })), coins, them || {});
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' }); // không cần ?vai=: học sinh luôn vào từ Sân trường
    await sleep(700);
  };
  /** Mọi người, mọi biển, lời nói đều nằm trong khung tranh (không lọt ra ngoài sân, ngoài màn hình). */
  const trongKhung = (p) => p.evaluate(() => {
    const k = document.querySelector('.sn-khung').getBoundingClientRect(), S = EduArenaSan.state();
    const hong = [...document.querySelectorAll('.sn-em, .sn-loi:not([hidden])')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < k.left - 1 || r.right > k.right + 1 || r.top < k.top - 1 || r.bottom > k.bottom + 1; }).map((e) => e.className);
    if (!(Number.isFinite(S.x) && Number.isFinite(S.y) && S.x >= 24 && S.x <= 1256 && S.y >= 306 && S.y <= 416)) hong.push('em ở ' + S.x + ',' + S.y);
    return hong;
  });
  const toi = (p, f, a) => p.waitForFunction(f, { timeout: 9000, polling: 100 }, a).then(() => true, () => false);

  // ── Một mình trên máy tính ──
  {
    const p = await page({ width: 1366, height: 650 });
    await mo(p, 60);
    const dau = await p.evaluate(() => ({ vai: EduArena.api.role(), khu: EduArenaSan.state().khu, the: ['#arHome [data-tu-do]', '#arOpenPacks'].filter((x) => document.querySelector(x).offsetParent !== null),
      phong: [...document.querySelectorAll('.sn-cho')].map((b) => b.dataset.cho), khoa: [...document.querySelectorAll('.sn-cho.is-khoa')].map((b) => b.dataset.cho), dich: [...document.querySelectorAll('.sn-cho.is-dich')].map((b) => b.dataset.cho),
      nguoi: document.querySelectorAll('.sn-ban').length, loi: !document.querySelector('.sn-loi').hidden && document.querySelector('.sn-loi').innerText, nv: document.querySelector('.sn-nv').innerText + ' ' + document.querySelector('.sn-nv').title + ' ' + (document.querySelector('[data-dua]')?.innerText || ''), chu: document.getElementById('arSan').innerText }));
    check('mở Đấu trường → Sân trường, không còn thẻ chọn vai và nút thừa', dau.vai === 'san' && dau.khu === 'san' && !dau.the.length, dau);
    check('sân trường: 4 phòng + bảng tin, ít nhất 9 thầy cô và các bạn', ['lop', 'tin', 'tv', 'tt', 'bt'].every((x) => dau.phong.includes(x)) && dau.nguoi >= 9, dau);
    check('em mới: chỉ Lớp học và Phòng Tin học mở, 3 chỗ còn khoá', dau.khoa.join() === 'tv,tt,bt', dau.khoa);
    check('nhiệm vụ đầu: Phòng Tin học sáng lên, có dấu Đến đây, cô Tổng phụ trách nhắc', dau.dich.join() === 'tin' && /Tổng phụ trách/.test(dau.loi) && /Phòng Tin học/.test(dau.loi) && /Phòng Tin học/.test(dau.nv), dau);
    check('sân trường: không emoji', !EMOJI.test(dau.chu), dau.chu);
    const tien = await p.evaluate(() => { const t = document.querySelector('.sn-tien'), v = t && t.querySelector('[role=progressbar]'), d = document.querySelector('.sn-duoi'); return { chu: t ? t.innerText : '', now: v ? v.getAttribute('aria-valuenow') : null, max: v ? v.getAttribute('aria-valuemax') : null, vien: d ? getComputedStyle(d).borderTopWidth : '' }; });
    check('thẻ việc của em: việc làm quen không có số đếm thì không có thanh tiến độ (không trùng chữ), có viền thẻ', !tien.chu && tien.now === null && tien.vien === '1px', tien);
    check('lời nhắc và em nằm trong khung', !(await trongKhung(p)).length, await trongKhung(p));
    await shot(p, 'san-san.png');
    // Camera bám theo em nên chỉ xét chỗ đang thấy trong khung; biển ở xa thì ẩn (lại gần mới hiện)
    const che = await p.evaluate(() => { const k = document.querySelector('.sn-khung').getBoundingClientRect(); return [...document.querySelectorAll('.sn-cho, .sn-bien')].filter((b) => getComputedStyle(b).visibility !== 'hidden').filter((b) => { const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + Math.min(r.height - 4, 30); if (x < k.left || x > k.right || y < k.top || y > k.bottom) return false; const e = document.elementFromPoint(x, y); return !b.contains(e) && !(e && e.closest('.sn-loi')) && !(e && e.closest('.sn-ban') && EduArenaSan.KHU.san.ai.some((a) => a.song && a.id === e.closest('.sn-ban').querySelector('[data-ai]').dataset.ai)); /* các bạn đi ngang qua rồi đi tiếp: không tính là che */ }).map((b) => b.dataset.cho); }); // lời nhắc đang mở (Esc là đóng) không tính là che
    await p.keyboard.press('Escape');
    check('Esc đóng lời nhắc', await p.evaluate(() => document.querySelector('.sn-loi').hidden));
    check('cửa phòng, biển nào cũng bấm được, không bị che', !che.length, che);

    const yen = await p.evaluate(() => { const ds = document.getElementById('arSan').getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && !a.effect.target.closest('.sn-hat')); return { buoc: document.querySelectorAll('.sn-ban.is-di').length, vo: ds.filter((a) => a.effect.target.closest('.sn-ban') && a.effect.getComputedTiming().iterations === Infinity).length, khac: ds.filter((a) => !(a instanceof CSSTransition) /* nhãn hiện ra một lần .2s: không phải nhịp */ && !a.effect.target.closest('.sn-em, .sn-ban, .sn-bong')).map((a) => a.effect.target.className.baseVal ?? a.effect.target.className), em: ds.filter((a) => a.effect.target.closest('.sn-em')).map((a) => a.animationName) }; });
    check('em đứng yên: em chỉ thở nhẹ; cảnh vật ngoài người chỉ có lá cờ, cửa cần đến, dấu Đến đây động nhẹ', yen.khac.length <= 3 && yen.em.join() === 'sn-tho', yen);
    check('sân sống động mà nhẹ máy: có bạn đang đi, không quá 8 người bước cùng lúc, không có nhịp nào chạy vô hạn', yen.buoc >= 1 && yen.buoc <= 8 && !yen.vo, yen);
    const cam = await p.evaluate(() => { const S = EduArenaSan.state(), k = document.querySelector('.sn-khung').getBoundingClientRect(), r = document.querySelector('.sn-em').getBoundingClientRect(); return { z: S.z, cx: (r.left + r.width / 2 - k.left) / k.width, an: getComputedStyle(document.querySelector('.sn-mua')).visibility, di: getComputedStyle(document.querySelector('.sn-di')).visibility, diCao: document.querySelector('.sn-di').offsetHeight }; });
    check('camera góc nhìn thứ ba: phóng quanh em, em ở giữa khung; nhãn mùa và hàng Đi nhanh ẩn cho gọn', cam.z > 1.15 && Math.abs(cam.cx - .5) < .12 && cam.an === 'hidden' && cam.di === 'hidden' && cam.diCao === 0, cam);
    await p.keyboard.press('KeyM'); await sleep(700);
    const bd = await p.evaluate(() => ({ z: EduArenaSan.state().z, ban: document.getElementById('arSan').classList.contains('is-ban'), di: getComputedStyle(document.querySelector('.sn-di')).visibility, nhan: getComputedStyle(document.querySelector('[data-cho="ra"]')).visibility }));
    await p.keyboard.press('KeyM'); await sleep(700);
    const bd2 = await p.evaluate(() => EduArenaSan.state().z);
    check('phím M: Bản đồ lùi ra toàn cảnh, hiện mọi biển và hàng Đi nhanh; bấm lại thì về sau lưng em', bd.ban && Math.abs(bd.z - 1) < .06 && bd.di === 'visible' && bd.nhan === 'visible' && bd2 > 1.15, { bd, bd2 });
    const x0 = await p.evaluate(() => EduArenaSan.state().x);
    await p.keyboard.down('ArrowRight'); await sleep(600);
    const dang = await p.evaluate(() => document.querySelector('.sn-em').classList.contains('is-di'));
    await p.keyboard.up('ArrowRight');
    await p.waitForFunction(() => !document.querySelector('.sn-em').classList.contains('is-di'), { timeout: 1000, polling: 'raf' }).catch(() => {}); // khung hình đầu sau khi mở trang có thể chậm: chờ tới lúc dừng, tối đa 1 giây
    const x1 = await p.evaluate(() => ({ x: EduArenaSan.state().x, di: document.querySelector('.sn-em').classList.contains('is-di') }));
    check('phím mũi tên: em đi, nhả phím thì dừng', x1.x > x0 + 60 && dang && !x1.di, { x0, dang, x1 });
    // Đi mượt: bắt đầu chậm rồi nhanh dần (không giật), chân tay đánh theo bước, dừng thì chân về thẳng
    // ghi từ trước khi bấm phím, nếu không sẽ lỡ mấy khung hình đang tăng tốc
    const ghiNhip = p.evaluate(async () => { const xs = [], ws = [], x0 = EduArenaSan.state().x; window.dangGhi = true; for (let i = 0; i < 400 && xs.length < 16; i++) { await new Promise((r) => requestAnimationFrame(r)); const x = EduArenaSan.state().x; if (!xs.length) { if (x === x0) continue; xs.push(x0); ws.push(0); } xs.push(x); ws.push(parseFloat(document.querySelector('.sn-em').style.getPropertyValue('--w')) || 0); } return { xs, ws }; });
    await p.waitForFunction(() => window.dangGhi); await p.keyboard.down('KeyA'); const nhip = await ghiNhip;
    await p.keyboard.up('KeyA'); await sleep(350);
    // Shift + phím: chạy (nhanh hơn đi thường)
    // chạy về phía còn rộng (sát mép sân thì em dừng, đo sai)
    const toc = async (shift) => { const k = (await p.evaluate(() => EduArenaSan.state().x)) > 640 ? 'KeyA' : 'KeyD'; if (shift) await p.keyboard.down('Shift'); await p.keyboard.down(k); await sleep(450); const a = await p.evaluate(() => EduArenaSan.state().x); await sleep(300); const b = await p.evaluate(() => EduArenaSan.state().x); await p.keyboard.up(k); if (shift) await p.keyboard.up('Shift'); await sleep(400); return Math.abs(b - a); };
    const diThuong = await toc(false), chayNhanh = await toc(true);
    check('giữ Shift thì em chạy nhanh hơn đi thường', chayNhanh > diThuong * 1.3, { diThuong, chayNhanh });
    // Các bạn tự tương tác với nhau (chuyền bóng / sang nói chuyện) sau 7–11 giây; người vẽ có khối (mảng bóng không viền, vệt sáng trên tóc)
    const canh = await p.waitForFunction(() => [...document.querySelectorAll('.sn-mieng')].some((m) => m.closest('.sn-ban')), { timeout: 16000, polling: 200 }).then(() => true, () => false);
    const khoi = await p.evaluate(() => { const b = document.querySelector('.sn-ban svg').outerHTML.toLowerCase(); const k = box => box.getBoundingClientRect(); const fr = k(document.querySelector('.sn')); return { toi: /np-head[\s\S]*stroke="none"/.test(b), sang: /#(8a5842|6f4a3c|a06a4a|fcf4dc|9db2d3)/.test(EduArenaBan.lon('chunhiem', 'that').toLowerCase()) /* màu gốc: trên sân chiều, tối đã nhuộm theo ánh sáng */, bong: !!document.querySelector('.sn-bong'), ngoai: [...document.querySelectorAll('.sn-mieng')].filter((m) => { const n = k(m.closest('.sn-nguoi')), c = (n.left + n.right) / 2; return c > fr.left && c < fr.right; }).filter((m) => k(m).left < fr.left - 1 || k(m).right > fr.right + 1).map((m) => m.textContent) }; });
    check('các bạn tự chuyền bóng / nói chuyện, lời thoại nằm trong khung; người có khối', canh && khoi.toi && khoi.sang && khoi.bong && !khoi.ngoai.length, { canh, khoi });
    const buoc = nhip.xs.slice(1).map((x, i) => nhip.xs[i] - x).filter((d) => d > 0);
    const dung = await p.evaluate(() => ({ di: document.querySelector('.sn-em').classList.contains('is-di'), w: document.querySelector('.sn-em').style.getPropertyValue('--w') }));
    check('phím A (WASD) đi sang trái, tăng tốc dần, chân tay đánh, dừng thì đứng thẳng', buoc.length >= 4 && buoc[0] < Math.max(...buoc) && nhip.ws.some((w) => Math.abs(w) > 4) && !dung.di && Math.abs(parseFloat(dung.w) || 0) < 1, { buoc, ws: nhip.ws, dung });
    const day = await p.evaluate(() => { const d = document.querySelector('.sn-duoi').getBoundingClientRect(); return { duoi: Math.round(d.bottom), cao: innerHeight, nut: [...document.querySelectorAll('.sn-di [data-di]:not(.sn-di-xay)')].map((b) => b.dataset.di), xay: document.querySelector('.sn-di-xay')?.textContent, dich: document.querySelector('.sn-di .is-dich')?.dataset.di }; });
    check('thanh Việc của em nằm trọn trong màn (không bị cắt đáy), Đi nhanh 2 nhóm 8 chỗ (Phòng học, Phòng chức năng), chỗ cần đến được đánh dấu', day.duoi <= day.cao && day.nut.join() === 'san.lop,san.tin,san.tv,san.tt,san.the,san.bt,san.tu,cong.hop' && day.dich === 'san.tin' && /Xây trường 0\/5/.test(day.xay), day);

    // Đi vào phía trong thì thấy lưng em, quay ra thì lại thấy mặt
    const lung = () => p.evaluate(() => { const h = (c) => { const e = document.querySelector('.sn-em .np-head.' + c); return !!e && getComputedStyle(e).display !== 'none'; }; return { sau: h('bn-sau'), truoc: h('bn-truoc') }; });
    const matNhin = (sau) => toi(p, (s) => { const e = document.querySelector('.sn-em .np-head.bn-sau'); return !!e && (getComputedStyle(e).display !== 'none') === s; }, sau);
    await p.evaluate(() => { const S = EduArenaSan.state(); S.y = 412; EduArenaSan.ve('san', true); });
    await p.keyboard.down('KeyW'); const vaoTrong = await matNhin(true), l1 = await lung(); await p.keyboard.up('KeyW');
    await p.keyboard.down('KeyS'); const quayRa = await matNhin(false), l2 = await lung(); await p.keyboard.up('KeyS');
    check('đi vào phía trong thì thấy lưng em, quay ra thì thấy mặt', vaoTrong && quayRa && l1.sau && !l1.truoc && l2.truoc && !l2.sau, { l1, l2 });
    // Ba lớp gần xa trôi khác tốc độ theo camera
    const troi = await p.evaluate(async () => { const x = () => ['.sn-xa', '.sn-dat', '.sn-can'].map((s) => new DOMMatrix(getComputedStyle(document.querySelector(s)).transform).e); const S = EduArenaSan.state(); S.x = 300; EduArenaSan.ve('san', true); const a = x(); EduArenaSan.state().x = 980; EduArenaSan.ve('san', true); const b = x(); return a.map((v, i) => Math.abs(v - b[i])); });
    check('lớp xa trôi chậm hơn sân, cành lá sát mắt trôi nhanh hơn', troi[0] > 20 && troi[0] < troi[1] && troi[1] < troi[2], troi);

    // Phòng còn khoá: cô thủ thư giải thích, chỉ đường lại, không trừ gì
    const xu0 = await p.evaluate(() => EduArena.api.profile().coins);
    await p.evaluate(() => document.querySelector('[data-cho="tv"]').click());
    check('tới Thư viện còn khoá → cô thủ thư giải thích, vẫn ở sân', await toi(p, () => /thủ thư/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || '') && /mở khi/.test(document.querySelector('.sn-loi').innerText) && EduArena.api.role() === 'san'));
    check('lời giải thích nằm trong khung', !(await trongKhung(p)).length, await trongKhung(p));
    await shot(p, 'san-khoa.png');
    // Phòng còn khoá vẫn xem trước được bên trong (Tham quan phòng, js/arena/arena-tq.js), không tính là đã xem
    const nutKhoa = await p.evaluate(() => [...document.querySelectorAll('.sn-loi [data-loi]')].map((b) => b.textContent));
    await p.evaluate(() => { const b = [...document.querySelectorAll('.sn-loi [data-loi]')].find((x) => x.textContent === 'Xem trước bên trong'); if (b) b.click(); });
    const xt = await toi(p, () => document.getElementById('arTq')?.open);
    const xt2 = await p.evaluate(() => ({ ten: document.getElementById('arTqTen')?.innerText, cuoi: document.querySelector('.tq-c:last-of-type')?.innerText, nut: [...document.querySelectorAll('.tq-c:last-of-type [data-kq]')].map((b) => b.textContent) }));
    await p.evaluate(() => document.querySelector('.tq-c:last-of-type [data-kq]')?.click()); await sleep(200);
    check('phòng còn khoá: nút "Xem trước bên trong" → tham quan Thư viện, chặng cuối nói còn mấy trận, chỉ có Về sân trường', nutKhoa.includes('Xem trước bên trong') && xt && /Thư viện/.test(xt2.ten) && /mở khi em đã luyện 1 trận/.test(xt2.cuoi) && xt2.nut.join() === 'Về sân trường'
      && await p.evaluate(() => EduArena.api.role() === 'san' && !document.getElementById('arTq').open && !(EduArena.api.profile().tqXem || {}).tv), { nutKhoa, xt2 });
    await p.evaluate(() => document.querySelector('[data-cho="tv"]').click());
    await toi(p, () => !!document.querySelector('.sn-loi:not([hidden]) [data-loi="0"]'));
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="0"]').click());
    // Lần đầu vào Phòng Tin học (phòng máy vi tính): kể chuyện 3D theo cuộn trang rồi mới vào
    check('lần đầu tới Phòng Tin học → mở Tham quan phòng máy, chưa vào phòng', await toi(p, () => document.getElementById('arTq')?.open && EduArena.api.role() === 'san'));
    const tq = await p.evaluate(async () => {
      const c = document.querySelector('.tq-cuon'), cam0 = EduArenaTq.state().cam.slice(), n = document.querySelectorAll('.tq-c').length;
      c.scrollTop = c.clientHeight; await new Promise((r) => setTimeout(r, 1000));
      const T = EduArenaTq.state();
      return { n, cham: document.querySelectorAll('.tq-cham [data-den]').length, k: T.k, bay: T.cam.some((v, i) => Math.abs(v - cam0[i]) > 5),
        nhan: [...document.querySelectorAll('.c3-nhan.is-sang')].map((e) => e.innerText), ro: getComputedStyle(document.querySelector('.tq-c.is-on .tq-the')).opacity, chu: document.querySelector('.tq').innerText, xem: EduArena.api.profile().tqXem, mo3d: getComputedStyle(document.querySelector('.tq-tg')).transformStyle };
    });
    check('tham quan: 6 chặng; cuộn 1 màn → camera bay tới máy của em, hiện tên Màn hình, Bàn phím, Chuột, Thân máy', tq.n === 6 && tq.cham === 6 && tq.k === 1 && tq.bay && tq.mo3d === 'preserve-3d' && ['Màn hình', 'Bàn phím', 'Chuột', 'Thân máy'].every((x) => tq.nhan.includes(x)) && tq.ro === '1', tq);
    check('tham quan: không emoji, không dấu chấm than; ghi "đã xem" trên máy để lần sau vào thẳng', !EMOJI.test(tq.chu) && !/!/.test(tq.chu) && tq.xem && tq.xem.tin === 1, tq.xem);
    // Giai đoạn 3 (scripts/blender/KE-HOACH.md): nút chặng có tên ngắn; giữa hai chặng máy quay đi theo đường cong dựng trong Blender
    const dg = await p.evaluate(async () => { await new Promise((r) => { const t0 = Date.now(), x = () => (EduArenaTq.state().ds.every((c, i, a) => i === a.length - 1 || c.duong) || Date.now() - t0 > 8000 ? r() : setTimeout(x, 100)); x(); });
      const ds = EduArenaTq.state().ds, giua = EduCanh3D.camAt(ds, 0.5), thang = ds[0].cam.map((v, k) => (v + ds[1].cam[k]) / 2);
      return { co: ds.slice(0, -1).every((c) => c.duong && c.duong.length > 2), dau: EduCanh3D.camAt(ds, 1).every((v, k) => Math.abs(v - ds[1].cam[k]) < 1), cong: giua.some((v, k) => Math.abs(v - thang[k]) > 5), ten: [...document.querySelectorAll('.tq-cham [data-den] span')].map((e) => e.textContent).join() }; });
    check('tham quan: nút chặng có tên (Cả phòng … Chỗ của em); giữa hai chặng máy đi theo đường cong Blender, tới chặng thì đúng góc máy', dg.co && dg.dau && dg.cong && dg.ten === 'Cả phòng,Bộ máy tính,Màn hình,Bảng,Nội quy,Chỗ của em', dg);
    await shot(p, 'san-tham-quan.png');
    await p.evaluate(() => document.querySelector('.tq-c:last-of-type [data-kq="vao"]').click());
    check('chặng cuối bấm "Vào phòng máy" → vào đúng Phòng Tin học', await toi(p, () => EduArena.api.role() === 'solo' && !document.getElementById('arTq').open));
    const ve = await p.evaluate(() => ({ nut: document.querySelector('#arVe').offsetParent !== null, ten: document.getElementById('arVeTen').textContent, xu: EduArena.api.profile().coins }));
    check('trong phòng có đường về sân, không bị trừ xu', ve.nut && ve.ten === 'Phòng Tin học' && ve.xu === xu0, { ve, xu0 });
    await p.evaluate(() => document.getElementById('arVeTq').click());
    const xl = await toi(p, () => document.getElementById('arTq')?.open);
    const xl2 = await p.evaluate(() => ({ cuoi: [...document.querySelectorAll('.tq-c:last-of-type [data-kq]')].map((b) => b.textContent), bo: document.querySelector('.tq-bo').textContent }));
    await p.keyboard.press('Escape'); await sleep(200);
    check('trong phòng: nút "Tham quan phòng" xem lại được, cuối là Ở lại phòng; Esc đóng mà vẫn ở phòng', xl && xl2.cuoi.join() === 'Ở lại phòng' && xl2.bo === 'Đóng' && await p.evaluate(() => !document.getElementById('arTq').open && EduArena.api.role() === 'solo'), xl2);
    await p.evaluate(() => document.querySelector('#arVe [data-goto-role="san"]').click()); await sleep(300);
    check('về sân: em đứng ngay trước cửa Phòng Tin học', await p.evaluate(() => EduArena.api.role() === 'san' && Math.abs(EduArenaSan.state().x - 412) < 30));

    // Luyện xong 1 trận → Thư viện mở; vào nhầm Phòng Tin học thì thầy nhắc, vẫn cho vào nếu em muốn
    await p.evaluate(() => { EduArena.api.profile().games = 1; EduArena.api.save(); EduArena.api.setRole('solo'); EduArena.api.setRole('san'); });
    // Đợi cô nhắc việc mới hiện hẳn rồi mới bấm (máy chậm: lời nhắc đến muộn sẽ đè lời thầy)
    await toi(p, () => /Thư viện/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || '') && !!document.querySelector('.sn-loi [data-loi="1"]'));
    await sleep(200);
    const mo1 = await p.evaluate(() => ({ khoa: [...document.querySelectorAll('.sn-cho.is-khoa')].map((b) => b.dataset.cho), dich: document.querySelector('.sn-cho.is-dich')?.dataset.cho, loi: document.querySelector('.sn-loi').innerText }));
    check('1 trận → Thư viện mở, thành nơi cần đến, cô nhắc việc mới', mo1.khoa.join() === 'tt,bt' && mo1.dich === 'tv' && /Thư viện/.test(mo1.loi), mo1);
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="1"]').click());
    await p.evaluate(() => document.querySelector('[data-cho="tin"]').click());
    const nham = await toi(p, () => /nhầm phòng/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || ''));
    const nut = await p.evaluate(() => [...document.querySelectorAll('.sn-loi [data-loi]')].map((b) => b.textContent));
    check('vào nhầm phòng → thầy giải thích lịch sự, có nút vào thẳng Thư viện hoặc vẫn vào', nham && nut[0] === 'Vào Thư viện' && nut[1] === 'Vẫn vào Phòng Tin học' && await p.evaluate(() => EduArena.api.role()) === 'san', nut);
    await shot(p, 'san-nham.png');
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="1"]').click());
    check('"Vẫn vào" → mở Phòng Tin học', await toi(p, () => EduArena.api.role() === 'solo'));
    await p.evaluate(() => EduArena.api.setRole('san')); await sleep(300);

    // Thầy cô, các bạn: bấm vào là hỏi chuyện được
    await p.evaluate(() => document.querySelector('[data-ai="nam"]').click());
    check('bấm vào bạn Nam → em đi tới, Nam nói chuyện', await toi(p, () => /Nam/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || '')));
    await p.evaluate(() => { localStorage.setItem('eduquiz_wrongbook_v1', JSON.stringify({ 'bin||': { name: 'Bin', items: { a: { due: 0, box: 1, q: { text: 'x' } }, b: { due: 0, box: 1, q: { text: 'y' } }, c: { due: 9e15, box: 2, q: { text: 'z' } } } } })); });
    await p.evaluate(() => document.querySelector('[data-ai="tt1"]').click());
    await toi(p, () => /thủ thư/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || ''));
    const loiTv = await p.evaluate(() => document.querySelector('.sn-loi').innerText);
    check('cô thủ thư báo đúng 2 câu đến hạn ôn (câu chưa tới hạn không tính)', /Em có 2 câu trong Sổ tay đến hạn/.test(loiTv), loiTv);
    await p.keyboard.press('Escape'); await sleep(200);
    await p.evaluate(() => { EduArena.api.prefs.recent = [{ cat: 'x', lvl: 'y', mt: 'z', label: 'Bài thử nghiệm' }]; });
    const loiThay = await (async () => { await p.evaluate(() => document.querySelector('[data-ai="thay"]').click()); await toi(p, () => /Phòng Tin học/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || '')); return p.evaluate(() => document.querySelector('.sn-loi').innerText); })();
    check('thầy Tin học nhắc bộ luyện gần nhất', /Bài thử nghiệm/.test(loiThay) && /Dùng gần đây/.test(loiThay), loiThay);
    const loiCo = await (async () => { await p.evaluate(() => document.querySelector('[data-ai="cn"]').click()); await toi(p, () => /Lớp học/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || '')); return p.evaluate(() => document.querySelector('.sn-loi').innerText); })();
    check('cô chủ nhiệm nói rõ mã phòng 6 ký tự, không có 0 1 O I L', /6 ký tự/.test(loiCo) && /O, I, L/.test(loiCo), loiCo);
    await p.keyboard.press('Escape'); await sleep(200);
    await p.evaluate(() => document.querySelector('[data-cho="ra"]').click());
    check('Ra cổng → cổng trường có bác bảo vệ, cổng là nơi cần đến', await toi(p, () => EduArenaSan.state().khu === 'cong' && document.querySelector('.sn-cho.is-dich')?.dataset.cho === 'vao' && !!document.querySelector('[data-ai="bv"]')));
    await sleep(400); await shot(p, 'san-cong.png');
    await p.evaluate(() => document.querySelector('[data-cho="vao"]').click());
    check('vào cổng → sân trường', await toi(p, () => EduArenaSan.state().khu === 'san'));
    await sleep(300);
    // Đi nhanh tới Phòng thay đồ (Tủ đồ, 12/2026 đã vào trong sân): mở thẳng tại chỗ; đứng cạnh phòng thì có nút Enter mở lại
    await p.evaluate(() => document.querySelector('[data-di="san.tu"]').click());
    check('Đi nhanh "Phòng thay đồ" → mở ngay, em vẫn ở sân, cổng không còn tủ đồ', await toi(p, () => document.getElementById('arTuDo')?.open) && await p.evaluate(() => EduArenaSan.state().khu === 'san' && /Phòng thay đồ/.test(document.querySelector('#arTuDo h2, #arTuDo [id$="T"]')?.textContent || document.getElementById('arTuDo').innerText)));
    await p.evaluate(() => { document.querySelector('#arTuDo [data-dong]').click(); const S = EduArenaSan.state(); S.x = 820; S.y = 312; document.querySelector('.sn-khung').focus(); });
    await p.keyboard.down('ArrowLeft'); await sleep(120); await p.keyboard.up('ArrowLeft'); await sleep(400);
    const gan = await p.evaluate(() => { const g = document.querySelector('.sn-gan'); return { hien: !!g && !g.hidden, chu: g && g.innerText }; });
    await p.keyboard.press('Enter');
    check('đứng cạnh Phòng thay đồ trong sân: nút "Enter Phòng thay đồ", bấm Enter là mở', gan.hien && /Phòng thay đồ/.test(gan.chu) && await toi(p, () => document.getElementById('arTuDo').open), gan);
    await p.evaluate(() => { document.querySelector('#arTuDo [data-dong]').click(); document.querySelector('[data-cho="ra"]').click(); });
    await toi(p, () => EduArenaSan.state().khu === 'cong'); await sleep(300);
    // Trước cổng: xe buýt tham quan (chọn cảnh đấu), cô bánh mì đố vui
    const cong = await p.evaluate(() => ({ cho: [...document.querySelectorAll('[data-cho]')].map((b) => b.dataset.cho).sort().join(), doBm: !!document.querySelector('[data-ai="bm"]') }));
    check('trước cổng có xe buýt tham quan, Căn-tin, cổng vào; không còn tủ đồ', cong.cho === 'hop,vao,xe' && cong.doBm, cong);
    await p.evaluate(() => { const S = EduArenaSan.state(); S.x = 196; S.y = 312; document.querySelector('.sn-khung').focus(); });
    await p.keyboard.down('ArrowLeft'); await sleep(120); await p.keyboard.up('ArrowLeft'); await sleep(400);
    const gxe = await p.evaluate(() => { const g = document.querySelector('.sn-gan'); return { hien: !!g && !g.hidden, chu: g && g.innerText }; });
    await p.keyboard.press('Enter');
    check('đứng cạnh xe buýt: nút "Enter Đổi cảnh đấu", bấm là mở bảng chọn cảnh', gxe.hien && /Đổi cảnh/.test(gxe.chu) && await toi(p, () => document.getElementById('arCanhPick')?.open), gxe);
    await p.evaluate(() => { document.getElementById('arCanhPick').close(); document.querySelector('[data-cho="vao"]').click(); });
    await toi(p, () => EduArenaSan.state().khu === 'san'); await sleep(300);

    // Bạn đố: 5 câu, trả lời đúng hết → 10 xu, câu thứ 6 không mở
    await p.evaluate(() => document.querySelector('.sn-do').click());
    const co = await toi(p, () => document.querySelector('#arDoBan[open] [data-k]'));
    await shot(p, 'san-do.png');
    const kq = await p.evaluate(async () => {
      const A = EduArena.api, xu0 = A.profile().coins; let cau = 0;
      const ds = EduArenaCore.buildDeck(A.deckSource().questions, A.rng, 0, ['choice']);
      for (let i = 0; i < 8; i++) {
        const t = document.querySelector('#arDoBan .sn-cau').textContent.replace(/\s+/g, '');
        const nut = [...document.querySelectorAll('#arDoBan [data-k]')], q = ds.find((d) => d.text.replace(/\s+/g, '').replace(/—(?=[^—]*$)/, '') === t.replace(/—(?=[^—]*$)/, '') && d.options.every((o) => nut.some((b) => b.textContent === o)));
        nut.find((b) => b.textContent === (q ? q.options[q.correctIdx] : '')).click(); cau++;
        const n = document.querySelector('#arDoBan [data-tiep]'); if (!n) break; n.click();
      }
      return { cau, xu: A.profile().coins - xu0, note: document.querySelector('#arDoBan .sn-note').innerText, nut: document.querySelector('.sn-do').textContent };
    }).catch((e) => String(e));
    check('bạn đố: 5 câu mỗi ngày, mỗi câu đúng 2 xu rồi dừng', co && kq.cau === 5 && kq.xu === 10, kq);
    await p.evaluate(() => document.querySelector('#arDoBan [data-dong]').click());
    await p.evaluate(() => EduArenaSan.openDo('Lan'));
    check('bạn đố: hết lượt thì không mở thêm, nút đổi chữ', await p.evaluate(() => !document.getElementById('arDoBan').open && document.querySelector('.sn-do').textContent === 'Mai đố tiếp'));

    // Tủ đồ
    const tu = await p.evaluate(() => {
      const b = (s) => document.querySelector(s).click(), A = EduArena.api; b('[data-tu-do]'); b('[data-ngan="ao"]');
      const ban0 = EduArenaBan.em(); b('[data-mon="codo"]');
      const uom = { ban: EduArenaBan.em(), xu: A.profile().coins }; b('[data-mua]');
      return { ban0, uom, sau: EduArenaBan.em(), xu: A.profile().coins, nho: JSON.parse(localStorage.getItem('eduquiz_arena_v1')).players.bin.ban };
    });
    check('tủ đồ: ướm thử không mất xu, mua thì mặc luôn và nhớ lại', tu.uom.ban === tu.ban0 && tu.uom.xu === 70 && tu.sau.includes('codo') && tu.xu === 40 && tu.nho === tu.sau, tu);
    await p.evaluate(() => document.querySelector('[data-ngan="dau"]').click());
    await shot(p, 'san-tu.png');
    await p.evaluate(() => { document.querySelector('#arTuDo [data-dong]').click(); EduArena.api.setRole('solo', false); });

    // Vào trận bằng chính nhân vật đó, và nền đứng yên lúc đọc câu
    await p.waitForFunction(() => !document.getElementById('arPlay').disabled, { timeout: 20000 });
    await p.evaluate(() => document.getElementById('arPlay').click());
    await p.waitForSelector('#arGame .ar-intro', { timeout: 10000 }); await p.keyboard.press('Enter');
    await p.waitForFunction(() => window.EduArena._state().phase === 'q' && document.querySelector('#arAnswers .ar-ans:not([disabled])'), { timeout: 12000 });
    await sleep(900);
    const tran = await p.evaluate(() => ({ em: !!document.querySelector('#arGame .ar-scene .bn'), yen: document.getElementById('arGame').classList.contains('is-yen'), nen: document.getElementById('arGame').getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && a.effect.target && a.effect.target.closest('.ar-sc-bg, .vn-drift')).length }));
    check('vào trận bằng nhân vật của em; đọc câu hỏi thì nền đứng yên', tran.em && tran.yen && tran.nen === 0, tran);
    await shot(p, 'san-tran.png');
    await p.evaluate(() => { const G = EduArena._state(); document.querySelector(`#arAnswers .ar-ans[data-k="${G.deck[G.i].correctIdx}"]`).click(); });
    await sleep(300);
    check('chốt đáp án thì nền động lại', await p.evaluate(() => !document.getElementById('arGame').classList.contains('is-yen')));
    await sleep(500); await shot(p, 'san-tran-2.png');
    check('sân trường: không lỗi JS', !p.errors.length, p.errors);
    await p.closeAll();
  }

  // ── Điện thoại: khung hình chạy theo em; "Đưa em tới" dẫn tới phòng ở xa ──
  {
    const p = await page({ width: 390, height: 780 });
    await mo(p, 0, { games: 2, sanDi: { tv: 1 }, sanNv: 'tt' });
    const a = await wide(p);
    check('điện thoại: nhiệm vụ Phòng Truyền thống, không tràn ngang', a <= 0 && /Truyền thống/.test(await p.evaluate(() => document.querySelector('.sn-nv').innerText)), a);
    await p.evaluate(() => document.querySelector('[data-dua]').click());
    let ra = [];
    for (let i = 0; i < 14 && await p.evaluate(() => EduArena.api.role() === 'san' && !document.getElementById('arTq')?.open); i++) { ra = ra.concat(await trongKhung(p)); await sleep(300); }
    // Lần đầu vào Phòng Truyền thống: tham quan 3D; trên điện thoại cảnh ở trên, thẻ chữ ở dưới, chữ không nhỏ hơn 14px
    const dt = await p.evaluate(() => { const d = document.getElementById('arTq'), t = d && d.querySelector('.tq-c.is-on .tq-the'), r = t && t.getBoundingClientRect(); return d && d.open ? { ten: document.getElementById('arTqTen').innerText, trong: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, duoi: r.top > innerHeight * .4, chu: Math.min(...[...t.querySelectorAll('p, h3, button')].map((e) => parseFloat(getComputedStyle(e).fontSize))), ngang: d.querySelector('.tq-cuon').scrollWidth - d.querySelector('.tq-cuon').clientWidth } : null; });
    check('điện thoại: lần đầu tới Phòng Truyền thống → tham quan, thẻ chữ nằm trọn ở nửa dưới, chữ ≥ 14px, không tràn ngang', !ra.length && !!dt && /Truyền thống/.test(dt.ten) && dt.trong && dt.duoi && dt.chu >= 14 && dt.ngang <= 0, { ra, dt });
    await shot(p, 'san-tham-quan-m.png');
    await p.evaluate(() => document.querySelector('.tq-bo').click());
    check('điện thoại: "Bỏ qua, vào phòng" → mở Hành trình IC3', await toi(p, () => EduArena.api.role() === 'minigame'));
    const tiep = await p.evaluate(() => { const b = document.querySelector('.ar-q-tiep[data-tiep]'); return b ? { chu: b.innerText, id: b.dataset.tiep, co: !!document.querySelector('.ar-q-node.is-next') } : null; });
    check('Phòng Truyền thống: nút "Chơi chặng tiếp theo" trùng chặng đang sáng trên bản đồ', !!tiep && /Chơi chặng tiếp theo/.test(tiep.chu) && tiep.co, tiep);
    await p.evaluate(() => document.querySelector('.ar-q-tiep').click());
    check('bấm nút → mở thẻ chặng đó', await toi(p, () => { const s = document.getElementById('arQuestSheet'); return !!s && !s.hidden && s.offsetHeight > 0; }));
    // Việc trong ngày: Luyện (có thanh x/20) → Hành trình (x/3), thanh đầu phòng nói việc ở đâu và đưa em tới đúng cửa
    await p.evaluate(() => { const A = EduArena.api, pr = A.profile(); pr.games = 3; pr.sanDi = { tv: 1, tt: 1, bt: 1 }; pr.daily = { day: A.today(), correct: 7, done: false }; A.save(); });
    await p.reload({ waitUntil: 'networkidle0' }); await sleep(600);
    const ngayNv = await p.evaluate(() => { const v = document.querySelector('.sn-tien [role=progressbar]'); return { nv: document.querySelector('.sn-nv').innerText, vi: document.querySelector('.sn-nv').title, now: v && v.getAttribute('aria-valuenow'), max: v && v.getAttribute('aria-valuemax'), chu: document.querySelector('.sn-tien')?.innerText }; });
    check('việc trong ngày: đúng 20 câu ở Phòng Tin học (Hành trình cũng tính), thanh 7/20 kèm phần thưởng, chữ không nhắc lại số', /Việc 1\/2 hôm nay/.test(ngayNv.nv) && /Phòng Tin học/.test(ngayNv.vi) && /Hành trình cũng được tính/.test(ngayNv.vi) && !/7/.test(ngayNv.nv) && !/Hành trình/.test(ngayNv.nv) && ngayNv.now === '7' && ngayNv.max === '20' && /vé mở hộp/.test(ngayNv.chu), ngayNv);
    await p.evaluate(() => { const A = EduArena.api; A.profile().daily = { day: A.today(), correct: 20, done: true }; A.save(); A.setRole('solo', true); });
    await sleep(300);
    const thanh = await p.evaluate(() => { const o = document.getElementById('arVeNv'), b = o && o.querySelector('[data-ve-di]'); return { ten: document.getElementById('arVeTen').textContent, nv: o && !o.hidden ? o.innerText : '', di: b ? b.dataset.veDi : '', canh: document.getElementById('arCanh').offsetParent !== null, tu: document.querySelector('#arHome .ar-hero [data-tu-do]').offsetParent !== null }; });
    check('Phòng Tin học: thanh đầu phòng có tên phòng, việc ở phòng khác có nút "Đi tới Phòng Truyền thống"; không lặp tranh cảnh và nút Tủ đồ', thanh.ten === 'Phòng Tin học' && /Đi tới Phòng Truyền thống/.test(thanh.nv) && thanh.di === 'tt' && !thanh.canh && !thanh.tu, thanh);
    await p.evaluate(() => document.querySelector('#arVeNv [data-ve-di]').click());
    check('bấm "Đi tới" → ra sân và tự đi vào Phòng Truyền thống', await toi(p, () => EduArena.api.role() === 'minigame' || !!(window.EduArenaTq && EduArenaTq.state())));
    await p.evaluate(() => { if (window.EduArenaTq && EduArenaTq.state()) EduArenaTq.dong('ve'); const A = EduArena.api; A.setRole('minigame', true); });
    await sleep(300);
    const o2 = await p.evaluate(() => document.getElementById('arVeNv').innerText);
    check('Phòng Truyền thống: "Việc của em ở đây" với thanh 0/3', /Việc của em ở đây/.test(o2) && /0\/3/.test(o2), o2);
    await p.evaluate(() => { const A = EduArena.api, pr = A.profile(); pr.quest = Object.assign({}, pr.quest, { day: { date: A.today(), stars: 0, nodes: 3, correct: 0, mini: 0, quiz: 0, three: 0, done: ['a', 'b', 'c'] } }); A.save(); A.setRole('san', true); });
    await p.reload({ waitUntil: 'networkidle0' }); await sleep(600);
    await p.evaluate(() => document.querySelector('[data-ai="tpt"]').click());
    await toi(p, () => /Tổng phụ trách/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || ''));
    const loiBt = await p.evaluate(() => ({ nv: document.querySelector('.sn-nv')?.innerText, loi: document.querySelector('.sn-loi').innerText }));
    check('Bảng tin: xong việc hôm nay → cô Tổng phụ trách nhắc dịp lễ sắp tới (nếu còn trong 45 ngày)', /xong việc/i.test(loiBt.nv) && (/Sắp tới là .+, còn \d+ ngày/.test(loiBt.loi) || !/Sắp tới/.test(loiBt.loi)), loiBt);
    // Phím 1: em vẫy tay, người đứng gần quay sang chào lại
    await p.keyboard.press('Escape'); await sleep(300);
    await p.keyboard.press('Digit1');
    const chao = await toi(p, () => [...document.querySelectorAll('.sn-mieng')].some((m) => /^Chào (em|bạn|cháu)\.$/.test(m.textContent.trim())));
    check('phím 1: em vẫy tay, người đứng gần quay sang chào lại; có nút Vẫy tay cho máy cảm ứng', chao && await p.evaluate(() => !!document.querySelector('[data-cc]')), { chao });
    // Bảng tin: Thể thao của em, bấm Chơi thì vào thẳng môn đó
    await p.evaluate(() => { const A = EduArena.api, pr = A.profile(); pr.tt = { day: { tran: 2, thang: 1, ky: 33 } }; A.save(); document.getElementById('arLichBtn').click(); });
    await sleep(400);
    const bt = await p.evaluate(() => { const h = [...document.querySelectorAll('#arLich h3')].find((x) => /Thể thao của em/.test(x.textContent)), ds = h ? [...h.parentElement.querySelectorAll('.vn-tt li')] : []; return { so: ds.length, day: ds[2] && ds[2].innerText.replace(/\s+/g, ' '), choi: ds.filter((l) => l.querySelector('[data-choi]')).length }; });
    await p.evaluate(() => document.querySelector('#arLich [data-choi="day"]').click());
    const vao = await toi(p, () => { const G = window.EduArenaTT && EduArenaTT.state(); return !document.getElementById('arLich').open && !!G && G.chon && G.chon.mon === 'day'; });
    check('Bảng tin: Thể thao của em có 5 môn, kỷ lục lưu trên máy, bấm Chơi thì vào thẳng môn đó', bt.so === 5 && /Nhảy dây 2 trận, thắng 1 Kỷ lục 33 cái/.test(bt.day) && bt.choi === 5 && vao, { bt, vao });
    await p.evaluate(() => { if (window.EduArenaTT) EduArenaTT.dong(); }); await sleep(300);
    // Sân vẽ khi đang ẩn rồi mới hiện: em không bị vẽ lệch ra góc trên
    await p.evaluate(() => { EduArena.api.setRole('san'); });
    await sleep(200);
    await p.evaluate(() => { const r = document.querySelector('.sn-khung').getBoundingClientRect(); document.querySelector('.sn-khung').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + 40, clientY: r.top + 20 })); });
    await sleep(1600);
    check('bấm lên trời / sát mép: em dừng trong sân', !(await trongKhung(p)).length, await trongKhung(p));
    await shot(p, 'san-m.png');
    await p.evaluate(() => EduArenaBan.openTu());
    await sleep(200);
    check('điện thoại: tủ đồ nằm gọn trong màn', await p.evaluate(() => { const d = document.getElementById('arTuDo'), r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && d.scrollWidth <= d.clientWidth; }));
    check('điện thoại: không lỗi JS', !p.errors.length, p.errors);
    await p.closeAll();
  }

  // ── Mùa, buổi, thời tiết (?canh=) + em không bao giờ bị vẽ ra ngoài sân ──
  {
    const p = await page({ width: 1366, height: 650 });
    await mo(p, 1);
    await p.goto(base + 'arena.html?canh=thu,toi,mua,trungthu', { waitUntil: 'networkidle0' });
    await toi(p, () => !!document.querySelector('.sn-khung'));
    const m = await p.evaluate(() => ({ lop: document.querySelector('.sn-khung').className, hat: document.querySelectorAll('.sn-hat.is-mua i').length, nhan: document.querySelector('.sn-mua')?.textContent,
      dem: !document.querySelector('.sn-nen').innerHTML.includes('#e8c47c'), den: document.querySelector('.sn-nen').innerHTML.includes('#f2c765'), xa: document.querySelectorAll('.sn-khung > .sn-lop').length,
      chay: document.getAnimations().filter((a) => a.effect && a.effect.getTiming().iterations === Infinity && a.effect.target && a.effect.target.closest && a.effect.target.closest('.sn-hat')).length }));
    check('?canh=thu,toi,mua,trungthu → trời đêm có mưa, nhãn mùa; tường tối đi mà đèn trong phòng vẫn sáng; đủ lớp xa, lớp cận và bụi lá sát mắt', /is-thu/.test(m.lop) && /is-toi/.test(m.lop) && /is-mua/.test(m.lop) && m.hat >= 20 && m.nhan === 'Mùa thu · Buổi tối · Mưa rào · Tết Trung thu' && m.dem && m.den && m.xa === 3, m);
    check('hạt mưa/lá không chạy mãi (vài chục giây rồi dừng)', m.chay === 0, m);
    const dl = await p.evaluate(() => [...document.querySelectorAll('.sn-nen .sn-denlong > g')].map((g) => g.transform.baseVal.getItem(0).matrix.e));
    check('Tranh vẽ buổi tối: có dây đèn lồng ngang sân, không đèn nào che lá cờ (x 630-715)', dl.length >= 20 && dl.every((x) => x < 620 || x > 715), dl);
    // Lỗi cũ: dt âm + đứng đúng đích → 0/0 = NaN → em bị vẽ ở góc trái trên mái nhà
    await p.evaluate(() => { const S = EduArenaSan.state(); S.x = NaN; S.y = NaN; });
    await p.keyboard.down('ArrowRight'); await sleep(250); await p.keyboard.up('ArrowRight'); await sleep(200);
    for (let k = 0; k < 4; k++) { await p.evaluate(() => { const r = document.querySelector('.sn-em').getBoundingClientRect(), k = document.querySelector('.sn-khung').getBoundingClientRect(); document.querySelector('.sn-khung').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.bottom - 2 })); void k; }); await sleep(150); }
    const em = await p.evaluate(() => { const S = EduArenaSan.state(), r = document.querySelector('.sn-em').getBoundingClientRect(), k = document.querySelector('.sn-khung').getBoundingClientRect(); return { x: S.x, y: S.y, trong: r.bottom <= k.bottom + 2 && r.bottom >= k.top + k.height * .55 && r.left >= k.left - 30 && r.right <= k.right + 30, left: document.querySelector('.sn-em').style.left }; });
    check('em không bao giờ ra ngoài sân: vị trí hỏng (NaN) tự về chỗ cũ, bấm đúng chỗ đang đứng không lỗi', Number.isFinite(em.x) && Number.isFinite(em.y) && em.trong && !/NaN/.test(em.left), em);
    // Xây trường: thiếu xu thì cô nhắc cách kiếm xu; đủ xu thì xây, trừ đúng xu, công trình mọc lên, vòng chuyển sang công trình kế tiếp
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' }); await sleep(600); await p.keyboard.press('Escape');
    await p.evaluate(() => document.querySelector('[data-cho="xay"]').click());
    const thieu = await toi(p, () => /còn thiếu 19 xu/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || ''));
    check('Xây trường: 1 xu, tới vòng Xây Bồn hoa → cô Tổng phụ trách báo còn thiếu 19 xu, chỉ đường tới Phòng Tin học', thieu && await p.evaluate(() => document.querySelector('.sn-loi [data-loi="0"]').textContent === 'Đi tới Phòng Tin học'));
    await p.keyboard.press('Escape');
    await p.evaluate(() => { EduArena.api.profile().coins = 100; EduArena.api.save(); document.querySelector('[data-cho="xay"]').click(); });
    await toi(p, () => /Xây, 20 xu/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || ''));
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="0"]').click());
    await sleep(900);
    const xay = await p.evaluate(() => ({ xu: EduArena.api.profile().coins, ds: EduArena.api.profile().xay, ve: document.querySelectorAll('.sn-xay').length, tiep: document.querySelector('[data-cho="xay"]')?.getAttribute('aria-label'), loi: document.querySelector('.sn-loi:not([hidden])')?.innerText || '', chip: document.querySelector('.sn-di-xay')?.textContent }));
    check('Xây trường: xây Bồn hoa trừ 20 xu, hiện trên sân, cô cảm ơn và nói công trình tiếp theo', xay.xu === 80 && xay.ds.join() === 'hoa' && xay.ve === 1 && /Chậu cây/.test(xay.tiep) && /Cảm ơn/.test(xay.loi) && /tiếp theo là chậu cây/.test(xay.loi) && /1\/5/.test(xay.chip), xay);
    await shot(p, 'san-xay.png');
    await p.reload({ waitUntil: 'networkidle0' }); await sleep(500);
    check('Xây trường: tải lại trang vẫn còn Bồn hoa', await p.evaluate(() => document.querySelectorAll('.sn-xay').length === 1));
    check('mùa/thời tiết: không lỗi JS', !p.errors.length, p.errors);
    await p.closeAll();
  }

  // ── Trang chủ (index.html), 25/12/2026 bản 4: không còn dải Sân trường — Đấu trường là mục riêng trong nhóm Luyện thêm
  //    (thanh trái màn rộng), mở tab riêng, tên nút vẫn nói việc của em; bộ câu đang chọn được chọn sẵn, vào thẳng Sân trường ──
  {
    const p = await page({ width: 1366, height: 768 });
    await mo(p, 0, { games: 1, ban: 'bim.a.codo.non.khong.co' });
    const ar = await p.evaluate(() => ({ nv: document.querySelector('.sn-nv').title }));
    // máy đã nhớ em (Luyện thêm chỉ hiện khi đã biết em là ai)
    await p.evaluate((sc) => { localStorage.setItem('eduquiz_school_code_v1', JSON.stringify(sc)); localStorage.setItem('eduquiz_me_v1', JSON.stringify({ s: 'TH Thử Nghiệm', c: '4A1', at: Date.now(), n: 'Lê Hà', nAt: Date.now() })); }, TEST_SCHOOL);
    await p.goto(base + 'index.html', { waitUntil: 'networkidle0' });
    await p.waitForSelector('#arenaBtn', { timeout: 8000 }).catch(() => {});
    const ix = await p.evaluate(() => { const a = document.getElementById('arenaBtn'); a.dispatchEvent(new Event('mouseenter'));
      return { san: !!document.getElementById('lobbySan'), nv: a.title, tab: a.target, href: a.getAttribute('href'), ben: !!a.closest('.lobby-side #lobbySideHoc'), chu: a.querySelector('.ls-t b').textContent,
        bien: ['arenaBtn', 'learningHubBtn', 'dailyChallengeBtn'].map((id) => getComputedStyle(document.getElementById(id), '::before').backgroundColor) }; });
    check('trang chủ: bỏ dải Sân trường; mục "Đấu trường" ở nhóm Luyện thêm thanh trái, mở tab riêng, tên nút nói việc của em, link chọn sẵn bộ câu + vào Sân trường',
      !ix.san && ix.ben && ix.chu === 'Đấu trường' && ix.tab === 'eduquiz-dau-truong' && ix.nv.includes('Việc của em: ' + ar.nv) && /^arena\.html\?cat=.*vai=san/.test(ix.href), ix);
    check('trang chủ: mục Luyện thêm mang màu biển phòng (Đấu trường xanh dương, Góc học tập xanh lá)', ix.bien[0] === 'rgb(47, 127, 196)' && ix.bien[1] === 'rgb(63, 154, 98)' && ix.bien[2] !== 'rgba(0, 0, 0, 0)', ix.bien);
    const buoc = await p.evaluate(() => ({ mau: [1, 2, 3].map((n) => getComputedStyle(document.getElementById('lobbyStep' + n), '::before').backgroundColor),
      sang: [1, 2, 3].filter((n) => document.querySelector('#lobby .lobby-col-' + n).classList.contains('is-buoc')),
      the: getComputedStyle(document.getElementById('lobbyStep1'), '::after').content }));
    check('trang chủ: ba khung mang màu biển phòng (Lớp học đỏ, Thư viện xanh lá, Tin học xanh dương)', buoc.mau.join() === 'rgb(200, 64, 47),rgb(63, 154, 98),rgb(47, 127, 196)', buoc.mau);
    check('trang chủ: em đã chọn lớp + tên (máy nhớ) → nhiều nhất một khung đánh dấu is-buoc, không tô vàng, không nhãn "Làm bước này"', buoc.sang.length <= 1 && !/Làm bước/.test(buoc.the), buoc);
    const mon = await p.evaluate(() => { document.getElementById('lobbyMoreBtn').click(); return { but: !!document.querySelector('#examCountdown .xc-edit i')?.offsetWidth,
      hero: getComputedStyle(document.querySelector('.lobby-hero')).display, huy: !document.getElementById('lobbyBadges'), theme: !!document.querySelector('.lobby-side-brand #themeToggle') }; });
    check('trang chủ: ngăn Thêm (thanh trái) mở ra có nút sửa ngày thi hiện hình; bỏ thanh tiêu đề + huy hiệu; nút sáng/tối ở hàng tên trang', mon.but && mon.hero === 'none' && mon.huy && mon.theme, mon);
    await p.evaluate(() => document.getElementById('lobbyMoreBtn').click());
    await shot(p, 'san-index.png');
    await p.goto(base + ix.href, { waitUntil: 'networkidle0' });
    await sleep(400);
    check('mở link mục Đấu trường → vào Sân trường (không nhảy thẳng Tự chơi)', await p.evaluate(() => EduArena.api.role() === 'san' && !!EduArenaSan.state()));
    await p.setViewport({ width: 390, height: 780 });
    await p.goto(base + 'index.html', { waitUntil: 'networkidle0' });
    check('trang chủ điện thoại: không tràn ngang, không lỗi JS', await wide(p) <= 0 && !p.errors.length, p.errors);
    await p.closeAll();
  }

  // ── Đồ họa 3D (ép bằng ?3d=1, chạy được cả khi máy kiểm thử vẽ bằng CPU) ──
  {
    const p = await page({ width: 1000, height: 640 });
    await mo(p, 60, { games: 4 });
    check('chọn Tranh vẽ: không tải bộ 3D', await p.evaluate(() => !document.querySelector('.sn-3d') && !!document.querySelector('.sn-em svg') && !window.THREE));
    // Giai đoạn 5: Tranh vẽ (máy yếu) lần đầu cũng có Tham quan trường, dạng trình chiếu ảnh tranh giấy Blender chụp sẵn (img/tham-quan/*.webp)
    await p.evaluate(() => localStorage.setItem('arena_tham_quan_v1', '0'));
    await p.reload({ waitUntil: 'networkidle0' });
    const ch = await p.waitForFunction(() => { const el = document.querySelector('.sn-tq.is-chieu'), im = el && el.querySelector('.sn-tq-anh img'); return im && im.complete && im.naturalWidth ? { chang: [...el.querySelectorAll('[data-tq-i]')].map((x) => x.textContent).join(), anh: im.src.split('/').pop(), dan: !!el.querySelector('.sn-tq-dan svg'), the: el.querySelector('.sn-tq-the b').textContent, ba: !!window.THREE } : null; }, { timeout: 15000, polling: 200 }).then((h) => h.jsonValue(), () => null);
    check('Tranh vẽ: lần đầu vào sân tự trình chiếu Tham quan trường bằng ảnh, đủ 5 chặng, có người dẫn tranh giấy, không tải 3D', ch && ch.chang === 'Sân trường,Lớp học,Phòng Tin học,Phòng thay đồ,Thư viện' && ch.anh === 'san.webp' && ch.dan && ch.the === 'Sân trường' && !ch.ba, ch);
    const ch2 = await p.evaluate(async () => { document.querySelector('[data-tq-i="2"]').click(); await new Promise((r) => setTimeout(r, 300)); return { anh: document.querySelector('.sn-tq-anh img').src.split('/').pop(), the: document.querySelector('.sn-tq-the b').textContent, hien: document.querySelector('[data-tq-i="2"]').getAttribute('aria-current') }; });
    await p.keyboard.press('Escape'); await sleep(300);
    const ch3 = await p.evaluate(() => ({ con: !!document.querySelector('.sn-tq'), bay: document.getElementById('arSan').classList.contains('is-bay'), nho: localStorage.getItem('arena_tham_quan_v1'), lai: !!document.querySelector('.sn-them [data-tq]') }));
    check('Tranh vẽ: bấm chặng Phòng Tin học thì đổi ảnh; Esc bỏ qua, nhớ đã xem, Thêm có nút xem lại', ch2.anh === 'tin.webp' && ch2.the === 'Phòng Tin học' && ch2.hien === 'true' && !ch3.con && !ch3.bay && ch3.nho === '1' && ch3.lai, { ch2, ch3 });
    const bui = await p.evaluate(async () => { const f = document.querySelector('.sn-khung'), g = (t, k) => f.dispatchEvent(new KeyboardEvent(t, { key: k, code: k, bubbles: true })), cho = (ms) => new Promise((r) => setTimeout(r, ms)), S = EduArenaSan.state(), do1 = () => [...document.querySelectorAll('.sn-khomla')].map((x) => +getComputedStyle(x).opacity), dau = do1(); f.focus(); g('keydown', 'ArrowDown'); await cho(1500); g('keyup', 'ArrowDown'); g('keydown', 'ArrowRight'); const t0 = performance.now(); while (performance.now() - t0 < 15000 && !S.bui.some((b) => b.mo)) await cho(16); g('keyup', 'ArrowRight'); await cho(600); return { dau, sau: do1(), mo: S.bui.map((b) => b.mo) }; });
    check('Tranh vẽ: em đi ra sau bụi lá ở mép sân thì bụi đó mờ đi, các bụi khác giữ nguyên', bui.dau.length === 4 && bui.dau.every((x) => x === 1) && bui.mo.some(Boolean) && bui.mo.every((m, i) => (m ? bui.sau[i] < .3 : bui.sau[i] === 1)), bui);
    await p.evaluate(() => localStorage.setItem('arena_tham_quan_v1', '0')); // chưa xem Tham quan trường: lần này tự chạy
    await p.goto(base + 'arena.html?3d=1&canh=he,sang,nang,khong', { waitUntil: 'domcontentloaded' });
    const san = await p.waitForFunction(() => { const b = document.getElementById('arSan'); return b && b.classList.contains('is-3d') && !b.classList.contains('is-cho3d') && document.querySelector('.sn-3d'); }, { timeout: 90000, polling: 200 }).then(() => true, () => false);
    check('3D: dựng xong sân trường', san);
    const lanDich = await p.evaluate(() => { const M = EduArenaSan.may3(); return M ? M.ren.info.programs.filter((x) => /s3net/.test(x.cacheKey)).length : 0; });
    check('3D: chất liệu nét mặt chỉ dịch một lần (dịch trước khớp với bản thật)', lanDich === 1, lanDich);
    // Tham quan trường: đường máy quay dựng trong Blender (data/may-quay-blender.json, scripts/blender/may-quay.py)
    const tq = await p.waitForFunction(() => { const el = document.querySelector('.sn-tq'); return el && el.querySelector('.sn-tq-the b').textContent ? { the: el.querySelector('.sn-tq-the b').textContent, chang: [...el.querySelectorAll('[data-tq-i]')].map((x) => x.textContent).join(','), bay: document.getElementById('arSan').classList.contains('is-bay'), an: getComputedStyle(document.querySelector('.sn-dat')).visibility } : null; }, { timeout: 20000, polling: 200 }).then((h) => h.jsonValue(), () => null);
    check('3D: lần đầu vào sân thì tự Tham quan trường qua 5 chặng, có thẻ chữ, nhãn trong cảnh tạm ẩn', tq && tq.bay && tq.the === 'Sân trường' && tq.chang === 'Sân trường,Lớp học,Phòng Tin học,Phòng thay đồ,Thư viện' && tq.an === 'hidden', tq);
    const cam0 = await p.evaluate(() => { const b = document.querySelector('[data-tq-i="4"]'); b.click(); return 1; }).then(() => new Promise((r) => setTimeout(r, 600))).then(() => p.evaluate(() => ({ the: document.querySelector('.sn-tq-the b').textContent, hien: document.querySelector('[data-tq-i="4"]').getAttribute('aria-current') })));
    check('3D: bấm chặng Thư viện thì máy bay tới Thư viện, nút chặng được đánh dấu', cam0.the === 'Thư viện' && cam0.hien === 'true', cam0);
    await p.keyboard.press('ArrowLeft'); await new Promise((r) => setTimeout(r, 200));
    const vanBay = await p.evaluate(() => !!document.querySelector('.sn-tq') && document.getElementById('arSan').classList.contains('is-bay'));
    await p.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 1500)); /* máy trôi mềm về sau lưng em */
    const het = await p.evaluate(() => ({ con: !!document.querySelector('.sn-tq'), bay: document.getElementById('arSan').classList.contains('is-bay'), nho: localStorage.getItem('arena_tham_quan_v1'), lai: !!document.querySelector('.sn-them [data-tq]') }));
    check('3D: phím đi lại không làm dừng chuyến bay; Esc thì bỏ qua, nhớ đã xem, Thêm có nút xem lại', vanBay && !het.con && !het.bay && het.nho === '1' && het.lai, { vanBay, het });
    await p.keyboard.press('Escape');
    const vt = await p.evaluate(() => { const k = document.querySelector('.sn-khung').getBoundingClientRect(), o = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: (r.left + r.width / 2 - k.left) / k.width, y: (r.top + r.height / 2 - k.top) / k.height, h: r.height }; }; return { em: o('.sn-em .sn-than'), bt: o('[data-cho="bt"]'), tpt: o('[data-ai="tpt"]') }; });
    ctx.check3d('3D: em giữa khung, bảng tin bên trái, cô Tổng phụ trách bên phải, đúng chỗ trên cảnh', Math.abs(vt.em.x - .5) < .12 && vt.em.h > 60 && vt.bt.x < .48 && vt.tpt.x > .52 && vt.tpt.x < 1 && vt.tpt.h > vt.em.h * .8, vt);
    await p.evaluate(() => document.querySelector('[data-ai="tpt"]').click());
    const noi = await p.waitForFunction(() => !document.querySelector('.sn-loi').hidden, { timeout: 60000, polling: 200 }).then(() => true, () => false);
    check('3D: bấm cô Tổng phụ trách thì em đi tới và cô nói chuyện', noi);
    await shot(p, 'san-3d.png');
    const cho = (f, t) => p.waitForFunction(f, { timeout: t || 60000, polling: 200 }).then(() => true, () => false);
    await p.evaluate(() => { document.querySelector('.sn-loi-dong')?.click(); EduArenaBan.openTu(); });
    check('3D: Tủ đồ có người mẫu 3D xoay được, mọi món là ảnh chụp 3D', await cho(() => document.querySelector('.tu-hinh canvas') && document.querySelectorAll('.tu-o [data-anh3]').length >= 8 && [...document.querySelectorAll('.tu-o [data-anh3]')].every((x) => x.querySelector('img') && !x.querySelector('svg'))));
    // Động tác dựng bằng Blender (data/dong-tac-blender.json, scripts/blender/dong-tac.py): nút người mẫu lần lượt Vẫy tay → Chào → Gật đầu → Giơ tay → Nhảy mừng → Vỗ tay
    const dong = await p.evaluate(async () => { const b = document.querySelector('.tu-dk [data-vay]'), nhan = []; for (let i = 0; i < 6; i++) { nhan.push(b.textContent); b.click(); await new Promise((r) => setTimeout(r, 120)); } return { ds: EduSan3D.dongBlender().sort().join(), nhan: nhan.join(',') + ',' + b.textContent }; });
    check('3D: có 7 động tác dựng bằng Blender; nút người mẫu đổi lần lượt Vẫy tay, Chào, Gật đầu, Giơ tay, Nhảy mừng, Vỗ tay (Giới thiệu để cho thầy cô)', dong.ds === 'chao,gatdau,gioithieu,gioithieuP,nhay,phatbieu,votay' && dong.nhan === 'Vẫy tay,Chào,Gật đầu,Giơ tay,Nhảy mừng,Vỗ tay,Vẫy tay', dong);
    await p.evaluate(() => document.getElementById('arTuDo').close());
    await p.evaluate(() => EduArenaSan.thamQuan('tin', 'xem'));
    const ph = await cho(() => document.querySelector('.tq-canh.is-3d .tq-3d'), 90000);
    const nh = await p.evaluate(async () => { const c = document.querySelector('.tq-cuon'); c.scrollTop = c.clientHeight; await new Promise((r) => setTimeout(r, 1200)); return { nhan: [...document.querySelectorAll('.c3-nhan.is-sang')].filter((e) => e.offsetParent).map((e) => e.textContent), khoi: getComputedStyle(document.querySelector('.tq-tg > .c3-o')).display }; });
    check('3D: Tham quan Phòng Tin học dựng bằng 3D, giữ nhãn 4 bộ phận máy tính', ph && nh.nhan.length === 4 && nh.khoi === 'none', { ph, nh });
    await shot(p, 'san-3d-phong-tin.png');
    await p.evaluate(() => document.querySelector('.tq-bo').click());
    // Bản đồ kiểu nhà búp bê: nhấc mái, thẻ từng phòng; bấm thẻ thì máy bay xuống cửa rồi vào phòng (đường bay dựng trong Blender)
    await p.evaluate(() => document.querySelector('[data-bd]').click());
    const nha = await cho(() => document.getElementById('arSan').classList.contains('is-nha') && document.querySelectorAll('.sn-bb [data-bb]').length === 4, 30000);
    const bb = await p.evaluate(() => { const r = [...document.querySelectorAll('.sn-bb [data-bb]')].map((e) => e.getBoundingClientRect()), k = document.querySelector('.sn-khung').getBoundingClientRect(); return { chong: r.some((a, i) => r.some((c, j) => j > i && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom)), trong: r.every((a) => a.top >= k.top - 1 && a.bottom <= k.bottom + 1), co: Math.min(...[...document.querySelectorAll('.sn-bb span')].map((e) => parseFloat(getComputedStyle(e).fontSize))), cua: getComputedStyle(document.querySelector('[data-cho="tin"]')).visibility, ten: [...document.querySelectorAll('.sn-bb b')].map((e) => e.textContent).join() }; });
    ctx.check3d('3D: Bản đồ nhấc mái thành nhà búp bê, 4 thẻ phòng không chồng nhau, chữ từ 14px, nhãn cửa tạm ẩn', nha && !bb.chong && bb.trong && bb.co >= 14 && bb.cua === 'hidden' && bb.ten === 'Lớp học,Phòng Tin học,Thư viện,Phòng Truyền thống', { nha, bb });
    const kb = await p.evaluate(() => { const a = document.querySelector('.sn-khubang'), r = a && a.getBoundingClientRect(); return a && { hien: getComputedStyle(a).display !== 'none', so: a.querySelectorAll('span, button').length, nut: a.querySelectorAll('[data-kb-sau]').length, chu: a.innerText.replace(/\s+/g, ' '), mot: r.height < 60 }; });
    check('3D G6: Bản đồ nhà búp bê có dải Khu sau trường (Toà nhà 4 tầng, 2 phòng mở theo nhánh kỹ năng) một dòng ở mép trên', kb && kb.hien && kb.so === 3 && kb.nut === 0 && /Toà nhà 4 tầng/.test(kb.chu) && /Phòng Mạng/.test(kb.chu) && /Phòng Điều tra/.test(kb.chu) && kb.mot, kb);
    await p.evaluate(() => document.querySelector('[data-bb="tin"]').click());
    const xuong = await p.evaluate(() => document.getElementById('arSan').classList.contains('is-xuong'));
    const vao = await cho(() => EduArenaSan.may3().phong === 'tin' && document.querySelector('.sn-dangphong:not([hidden]) b')?.textContent === 'Phòng Tin học' && EduArena.api.role() === 'san' && !document.getElementById('arTq')?.open, 30000);
    ctx.check3d('3D G6: bấm thẻ Phòng Tin học thì máy quay sà xuống, em đứng luôn trong phòng (một cảnh liền, không mở trang riêng), thẻ phòng có nút Vào', xuong && vao && !!(await p.evaluate(() => document.querySelector('[data-vao-phong="tin"]'))), { xuong, vao });
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'thuSan'; d.style.cssText = 'position:fixed;inset:0;z-index:99'; d.innerHTML = EduArenaSan.roomYard(['Minh An', 'Gia Bảo', 'Ngọc Diệp', 'Khánh Linh'].map((n, i) => ({ id: 'h' + i, name: n }))); document.body.appendChild(d); });
    check('3D: sân trên màn chiếu có nền chụp từ cảnh 3D, các bạn là ảnh chụp 3D, vẫn bấm được từng bạn', await cho(() => document.querySelector('#thuSan .sn-nen3') && document.querySelectorAll('#thuSan button.sn-hs img').length === 4, 90000));
    check('3D: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  // ── G2 (docs/PROMPT-NANG-CAP-3D-RPG.md): đi bộ liền mạch theo mặt bằng (js/arena/san3d/s3-mat-bang.js), không mờ màn hình ──
  if (ctx.co3d('3D G2 đi bộ liền mạch theo mặt bằng')) {
    const p = await page({ width: 1200, height: 640 });
    await mo(p, 60, { tqXem: { lop: 1, tin: 1, tv: 1, tt: 1 } });
    await p.evaluate(() => localStorage.setItem('arena_tham_quan_v1', '1'));
    await p.goto(base + 'arena.html?3d=1&canh=he,sang,nang,khong', { waitUntil: 'domcontentloaded' });
    const san = await p.waitForFunction(() => { const b = document.getElementById('arSan'); return b && b.classList.contains('is-3d') && !b.classList.contains('is-cho3d'); }, { timeout: 90000, polling: 200 }).then(() => true, () => false);
    // ghi lại mọi lần khung bị mờ (lớp is-sang trên #arSan) trong lúc đi
    await p.evaluate(() => { window.__mo = 0; new MutationObserver(() => { if (document.getElementById('arSan').classList.contains('is-sang')) window.__mo++; }).observe(document.getElementById('arSan'), { attributes: true, attributeFilter: ['class'] }); });
    await p.evaluate(() => document.querySelector('[data-cho="tin"]').click());
    const hien = await p.waitForFunction(() => EduArenaSan.state().y < 296, { timeout: 30000, polling: 50 }).then(() => true, () => false);
    const trong = await p.waitForFunction(() => EduArena.api.role() === 'solo' || EduArenaSan.state().y < 246, { timeout: 30000, polling: 50 }).then(() => p.evaluate(() => ({ y: Math.round(EduArenaSan.state().y), vai: EduArena.api.role() })), () => null);
    const vao = await p.waitForFunction(() => EduArena.api.role() === 'solo', { timeout: 30000, polling: 100 }).then(() => true, () => false);
    const mo1 = await p.evaluate(() => window.__mo);
    check('3D G2: bấm cửa Phòng Tin học thì em đi bộ lên hiên, qua cửa vào trong phòng rồi mới mở Luyện; không mờ màn hình', san && hien && trong && vao && mo1 === 0, { san, hien, trong, vao, mo1 });
    await p.evaluate(() => { EduArena.api.setRole('san', true); });
    await p.waitForFunction(() => EduArenaSan.state() && EduArenaSan.state().khu === 'san' && !document.getElementById('arSan').hidden, { timeout: 30000, polling: 100 }).catch(() => {});
    const ra = await p.evaluate(() => ({ x: Math.round(EduArenaSan.state().x), y: Math.round(EduArenaSan.state().y) }));
    check('3D G2: xong việc trở ra sân thì em đứng trước cửa phòng vừa vào', Math.abs(ra.x - 412) < 4 && ra.y === 306, ra);
    await p.evaluate(() => { window.__mo = 0; document.querySelector('[data-cho="ra"]').click(); });
    const cong = await p.waitForFunction(() => EduArenaSan.state().khu === 'cong' && Math.round(EduArenaSan.state().y) === 356, { timeout: 30000, polling: 100 }).then(() => true, () => false);
    check('3D G2: Ra cổng là đi bộ qua khung cổng sang khu Cổng trường, không mờ màn hình', cong && (await p.evaluate(() => window.__mo)) === 0, { cong });
    check('3D G2: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  // ── G3: phòng là một phần của sân 3D: lần đầu vào thì nhìn quanh phòng ngay trong cảnh; trong phòng có thẻ tên phòng, hàng nút phòng, vật để bấm ──
  if (ctx.co3d('3D G3 phòng trong sân 3D')) {
    const p = await page({ width: 1366, height: 700 });
    await mo(p, 60, { games: 0 });
    await p.evaluate(() => localStorage.setItem('arena_tham_quan_v1', '1'));
    await p.goto(base + 'arena.html?3d=1&canh=he,sang,nang,khong', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => { const b = document.getElementById('arSan'); return b && b.classList.contains('is-3d') && !b.classList.contains('is-cho3d'); }, { timeout: 90000, polling: 200 }).catch(() => {});
    await p.evaluate(() => document.querySelector('.sn-loi-dong')?.click());
    const lb = await p.waitForFunction(() => { const l = document.querySelector('.sn-laban'); return l && !l.hidden && l.innerText; }, { timeout: 8000, polling: 100 }).then(() => p.evaluate(() => ({ chu: document.querySelector('.sn-laban').innerText, co: parseFloat(getComputedStyle(document.querySelector('.sn-laban span')).fontSize), chan: EduArenaSan.may3().C.duong.chan.count })), () => null);
    check('3D G5: la bàn nhỏ ở góc chỉ tới Phòng Tin học kèm quãng đường (chữ từ 14px); vệt chân trên sân theo đường đi', lb && /Phòng Tin học · \d+ m/.test(lb.chu) && lb.co >= 14 && lb.chan > 8, lb);
    await p.evaluate(() => document.querySelector('[data-cho="tin"]').click());
    const tq = await p.waitForFunction(() => { const el = document.querySelector('.sn-tq'); return el && el.querySelector('.sn-tq-the b').textContent ? { ten: el.getAttribute('aria-label'), chang: el.querySelectorAll('[data-tq-i]').length, y: Math.round(EduArenaSan.state().y), trang: !!document.getElementById('arTq')?.open } : null; }, { timeout: 40000, polling: 100 }).then((h) => h.jsonValue(), () => null);
    check('3D G3: lần đầu vào Phòng Tin học: em đi bộ vào trong rồi máy quay nhìn quanh phòng ngay trong cảnh (không mở trang tham quan riêng)', tq && tq.ten === 'Tham quan Phòng Tin học' && tq.chang >= 4 && tq.y < 246 && !tq.trang, tq);
    await p.keyboard.press('Escape');
    const hud = await p.waitForFunction(() => { const h = document.querySelector('.sn-dangphong'); return h && !h.hidden ? { ten: h.querySelector('b').textContent, day: [...h.querySelectorAll('[data-sang-phong]')].map((b) => b.dataset.sangPhong + (b.getAttribute('aria-disabled') ? '-khoa' : '')).join(), co: Math.min(...[...h.querySelectorAll('span, button')].map((e) => parseFloat(getComputedStyle(e).fontSize))), vat: [...document.querySelectorAll('[data-cho^="vat_"]')].filter((e) => e.style.display !== 'none').map((e) => e.textContent), xem: EduArena.api.profile().tqXem } : null; }, { timeout: 20000, polling: 100 }).then((h) => h.jsonValue(), () => null);
    check('3D G3: Esc thì trả quyền đi lại tại chỗ; thẻ tên phòng, hàng nút 4 phòng (phòng khoá ghi rõ), nhãn "Ngồi vào máy"; chữ từ 14px; nhớ đã xem', hud && hud.ten === 'Phòng Tin học' && hud.day === 'lop,tin,tv-khoa,tt-khoa' && hud.co >= 14 && hud.vat.join() === 'Ngồi vào máy' && hud.xem && hud.xem.tin === 1 && !(await p.evaluate(() => !!document.querySelector('.sn-tq'))), hud);
    await p.evaluate(() => document.querySelector('[data-sang-phong="lop"]').click());
    const sang = await p.waitForFunction(() => { const h = document.querySelector('.sn-dangphong'); return h && !h.hidden && h.querySelector('b').textContent === 'Lớp học'; }, { timeout: 30000, polling: 100 }).then(() => true, () => false);
    check('3D G3: bấm nút Lớp học trên hàng phòng thì em đi dọc hiên sang Lớp học, thẻ đổi tên phòng', sang);
    await p.evaluate(() => document.querySelector('[data-vao-phong="lop"]').click());
    check('3D G3: nút Vào lớp mở Lớp học (phòng cả lớp)', await p.waitForFunction(() => EduArena.api.role() === 'student', { timeout: 20000, polling: 100 }).then(() => true, () => false));
    check('3D G3: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  // ── Điện thoại (30/12/2026): chạm không nháy, sân nhìn rộng, chữ vẫn đọc được, Bản đồ nhãn không đè nhau ──
  const dtMo = async (rong, cao, q) => {
    const p = await page({ width: rong, height: cao });
    await p.setViewport({ width: rong, height: cao, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await mo(p, 50, { games: 3, sanNv: 'tv', tqXem: { lop: 1, tin: 1, tv: 1, tt: 1 } });
    if (q) await p.goto(base + 'arena.html' + q, { waitUntil: 'domcontentloaded' });
    return p;
  };
  /** Ngón tay thật trên phím ảo (CDP): kéo nút tròn theo hướng (x, y) tính bằng phần bán kính, giữ ms rồi nhả. */
  const tayKeo = async (p, x, y, ms = 700) => {
    const d = await p.evaluate(() => { const r = document.querySelector('[data-dia]').getBoundingClientRect(), S = EduArenaSan.state(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2, v: [S.x, S.y] }; });
    const c = p._cdpTay || (p._cdpTay = await p.createCDPSession()), gui = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints });
    const vt = () => p.evaluate(() => { const S = EduArenaSan.state(); return [S.x, S.y]; });
    await gui('touchStart', [{ x: d.x, y: d.y, id: 1 }]); await gui('touchMove', [{ x: d.x + d.r * x, y: d.y + d.r * y, id: 1 }]);
    await sleep(ms); const giu = await vt(); await gui('touchEnd', []); await sleep(450);
    const nha = await vt(); await sleep(350); const yen = await vt();
    return { dx: giu[0] - d.v[0], dy: giu[1] - d.v[1], dung: Math.hypot(yen[0] - nha[0], yen[1] - nha[1]) < 1.5 };
  };
  {
    const p = await dtMo(390, 844);
    await p.evaluate(() => document.querySelector('.sn-loi-x')?.click());
    const t0 = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), k = r('.sn-khung'), d = r('[data-dia]'), v = r('[data-tay]'), m = document.querySelector('.sn-tay-meo'); return { duoiTranh: d.top >= k.bottom - 1, dia: Math.round(d.width), viec: Math.round(Math.min(v.width, v.height)), chu: Math.min(...[document.querySelector('[data-tay]'), m].filter(Boolean).map((e) => parseFloat(getComputedStyle(e).fontSize))), meo: !!m }; });
    check('phím ảo, Tranh vẽ: nằm dưới tranh (không che sân), to vừa ngón tay, chữ từ 14px, lần đầu có câu chỉ cách dùng', t0.duoiTranh && t0.dia >= 96 && t0.viec >= 48 && t0.chu >= 14 && t0.meo, t0);
    const h2 = [await tayKeo(p, .7, 0), await tayKeo(p, -.7, 0), await tayKeo(p, 0, .7), await tayKeo(p, 0, -.7)];
    check('phím ảo, Tranh vẽ: kéo bốn hướng em đi đúng bốn hướng, nhả tay là dừng', h2[0].dx > 10 && h2[1].dx < -10 && h2[2].dy > 4 && h2[3].dy < -4 && h2.every((h) => h.dung), h2);
    const tat = await p.evaluate(async () => { document.querySelector('[data-tay-bat]').click(); const mat = !document.querySelector('.sn-tay'); document.querySelector('[data-tay-bat]').click(); return { mat, lai: !!document.querySelector('.sn-tay'), meo: !!document.querySelector('.sn-tay-meo') }; });
    check('phím ảo: tắt, bật lại được trong menu Thêm; dùng rồi thì thôi nhắc', tat.mat && tat.lai && !tat.meo, tat);
    const a = await p.evaluate(() => {
      const mau = (q) => getComputedStyle(document.querySelector(q)).webkitTapHighlightColor, S = EduArenaSan.state();
      return { mau: ['.sn-khung', '.sn-cho', '.sn-dat', 'button.sn-than', '[data-bd]'].map(mau), rong: Math.round(S.cw / S.sc), chu: [...document.querySelectorAll('.sn-den, .sn-nhan, .sn-bien, .sn-em .sn-ten')].map((e) => +(parseFloat(getComputedStyle(e).fontSize) * S.sc).toFixed(1)) };
    });
    check('điện thoại: chạm vào sân không bị trình duyệt tô màu (không nháy)', a.mau.every((m) => m === 'rgba(0, 0, 0, 0)'), a.mau);
    check('điện thoại, Tranh vẽ: thấy ít nhất 450 đơn vị bề ngang sân (trước 335), chữ trên nhãn vẫn từ 14px', a.rong >= 450 && a.chu.length > 5 && Math.min(...a.chu) >= 13.9, a);
    check('điện thoại: không tràn ngang, không lỗi JS', (await wide(p)) <= 0 && !p.errors.length, p.errors);
    await p.closeAll();
  }
  if (ctx.co3d('3D điện thoại: sân rộng, nhẹ, Bản đồ gọn')) {
    const p = await dtMo(390, 844, '?3d=1&canh=dong,toi,nang,khong');
    await p.waitForFunction(() => { const b = document.getElementById('arSan'); return b && b.classList.contains('is-3d') && !b.classList.contains('is-cho3d'); }, { timeout: 90000, polling: 200 }).catch(() => {});
    await sleep(1500);
    const toiNhanh = await p.evaluate(() => { const M = EduArenaSan.may3(), k = M.ren.info.programs.map((x) => x.cacheKey); let den = 0; M.C.scene.traverse((m) => { if (m.isPointLight) den++; }); return { net: k.filter((x) => /s3net/.test(x)).length, den, khuon: M.C.khuon.size, lech: k.filter((x) => /^depth,/.test(x) && /,,true,/.test(x)).length }; });
    check('3D buổi tối mở nhanh: không đèn điểm, nét mặt dịch một lần, khuôn đổ bóng dịch trước khớp bản thật (không tính sương)', toiNhanh.net === 1 && toiNhanh.den === 0 && toiNhanh.khuon >= 4 && toiNhanh.lech === 0, toiNhanh);
    const r = await p.evaluate(() => {
      const M = EduArenaSan.may3(), E = EduSan3D, S = EduArenaSan.state(), x = E.X(S.x), z = E.Z(S.y), b = document.querySelector('.sn-duoi').getBoundingClientRect();
      const net = M.cv.width; window.dispatchEvent(new Event('resize'));
      return { met: +(M.w / (M.chieu(x + .5, 0, z).x - M.chieu(x - .5, 0, z).x)).toFixed(1), thua: !!M.emNv.thua, bong: M.emNv.luoi.some((l) => l.m.castShadow), nhe: M.nheMay, duoi: Math.round(b.bottom), cao: innerHeight, net: net === M.cv.width };
    });
    check('3D điện thoại: thấy ít nhất 8 m bề ngang sân quanh em (trước 4,5 m), thanh Việc của em và nút Bản đồ vẫn trong màn', r.met >= 8 && r.duoi <= r.cao, r);
    check('3D điện thoại: chế độ nhẹ: em ở xa dùng lưới thưa, không vẽ lại bóng người', r.nhe && r.thua && !r.bong && r.net, r);
    await p.evaluate(() => document.querySelector('.sn-loi-x')?.click());
    const nut = await p.evaluate(() => { const b = document.querySelector('[data-tay]'); return { chu: b.innerText.trim(), day: b.getAttribute('aria-label') }; });
    await p.evaluate(() => document.querySelector('[data-tay]').click()); await sleep(500);
    const noi = await p.evaluate(() => !!document.querySelector('.sn-loi-x'));
    check('phím ảo 3D: đứng cạnh cô thì nút bên phải ghi Hỏi, bấm là mở lời', nut.chu === 'Hỏi' && /^Hỏi /.test(nut.day) && noi, { nut, noi });
    await p.evaluate(() => document.querySelector('.sn-loi-x')?.click());
    const di = await tayKeo(p, .6, 0, 900), chay = await tayKeo(p, -1.1, 0, 900), xuong = await tayKeo(p, 0, .7), len = await tayKeo(p, 0, -.7);
    check('phím ảo 3D: kéo đúng hướng theo mắt nhìn, nhả tay là dừng', di.dx > 15 && chay.dx < -15 && xuong.dy > 4 && len.dy < -4 && [di, chay, xuong, len].every((h) => h.dung), { di, chay, xuong, len });
    check('phím ảo 3D: kéo hết cỡ thì chạy, nhanh hơn đi', -chay.dx > di.dx * 1.4, { di: di.dx, chay: chay.dx });
    const k = await p.evaluate(() => { document.querySelector('.sn-loi-x')?.click(); const q = document.querySelector('.sn-khung').getBoundingClientRect(); const o = document.elementFromPoint(q.left + q.width * .8, q.top + q.height * .7); return [q.left + q.width * .8, q.top + q.height * .7, EduArenaSan.state().x, o && o.className]; });
    await p.touchscreen.tap(k[0], k[1]);
    check('3D điện thoại: chạm xuống sân thì em đi tới', await toi(p, (x0) => EduArenaSan.state().x > x0 + 20, k[2]), k);
    await p.evaluate(() => document.querySelector('[data-bd]').click());
    await p.waitForFunction(() => EduArenaSan.may3().b > .9995, { timeout: 15000, polling: 100 }).catch(() => {}); await sleep(300);
    const bd = await p.evaluate(() => {
      const q = document.querySelector('.sn-khung').getBoundingClientRect(), ds = [...document.querySelectorAll('.sn-dat :is(.sn-den, .sn-nhan, .sn-bien)')].filter((e) => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').map((e) => [e.textContent, e.getBoundingClientRect()]);
      const hong = ds.filter(([, r2]) => r2.left < q.left || r2.right > q.right || r2.top < q.top || r2.bottom > q.bottom).map(([c]) => c + ' ra ngoài');
      ds.forEach(([c, r1], i) => ds.slice(i + 1).forEach(([d, r2]) => { if (r1.left < r2.right - 1 && r2.left < r1.right - 1 && r1.top < r2.bottom - 1 && r2.top < r1.bottom - 1) hong.push(c + ' đè ' + d); }));
      return { so: ds.length, hong };
    });
    check('3D điện thoại: Bản đồ hiện đủ nhãn các chỗ, không nhãn nào đè nhau hay lọt ra ngoài', bd.so >= 8 && !bd.hong.length, bd);
    await shot(p, 'san-3d-dien-thoai-ban-do.png');
    check('3D điện thoại: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  if (ctx.co3d('3D điện thoại xoay ngang: khung vừa màn, có phím ảo')) {
    const p = await dtMo(844, 390, '?3d=1&canh=dong,sang,nang,khong');
    await p.waitForFunction(() => { const b = document.getElementById('arSan'); return b && b.classList.contains('is-3d') && !b.classList.contains('is-cho3d'); }, { timeout: 90000, polling: 200 }).catch(() => {});
    await sleep(1200);
    const r = await p.evaluate(() => { const k = document.querySelector('.sn-khung').getBoundingClientRect(), d = document.querySelector('[data-dia]').getBoundingClientRect(), v = document.querySelector('[data-tay]').getBoundingClientRect(); return { day: Math.round(k.bottom), cao: innerHeight, trong: d.top >= k.top && d.bottom <= k.bottom + 6 && v.right <= k.right && d.left >= k.left }; });
    check('điện thoại xoay ngang: khung sân và phím ảo nằm trọn trong màn', r.day <= r.cao && r.trong && (await wide(p)) <= 0 && !p.errors.length, { r, loi: p.errors });
    await p.closeAll();
  }
  {
    const p = await page({ width: 1280, height: 800 }); await mo(p, 50, { games: 3, sanNv: 'tv' });
    check('máy tính (chuột): không hiện phím ảo, menu Thêm không có mục Phím ảo', await p.evaluate(() => !document.querySelector('.sn-tay, [data-tay-bat]')));
    await p.closeAll();
  }
  // ── G4: lớp nhập vai: cấp theo câu đúng và sao Hành trình, 7 nhánh = 7 vùng IC3, túi đồ, phòng mới ở khu sau (js/arena/arena-rpg.js) ──
  {
    const p = await page({ width: 390, height: 760 });
    await mo(p, 60, { games: 2, tickets: 1 });
    await p.evaluate(() => document.querySelector('.sn-loi-dong')?.click());
    await p.keyboard.press('KeyC');
    const bang = await p.waitForFunction(() => document.getElementById('arRpg').open && document.getElementById('arRpgBody').innerText, { timeout: 5000, polling: 100 }).then(() => p.evaluate(() => { const b = document.getElementById('arRpgBody'); return { chu: b.innerText.replace(/\s+/g, ' '), nhanh: b.querySelectorAll('.rp-nhanh').length, phong: b.querySelectorAll('.rp-phong').length, mo: b.querySelectorAll('.rp-phong.is-mo').length, co: Math.min(...[...b.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))), rong: b.scrollWidth <= b.clientWidth + 1 }; }), () => null);
    check('G4: phím C mở bảng Nhân vật: Cấp 1, 7 nhánh kỹ năng, túi đồ 60 xu 1 vé, 2 phòng khu sau còn khoá; chữ từ 14px, vừa màn điện thoại', bang && /Cấp 1/.test(bang.chu) && /Học sinh mới/.test(bang.chu) && bang.nhanh === 7 && /60 xu/.test(bang.chu) && /1 vé/.test(bang.chu) && bang.phong === 2 && !bang.mo && bang.co >= 14 && bang.rong && !EMOJI.test(bang.chu), bang);
    await p.evaluate(() => document.querySelector('[data-rp-dong]').click());
    const len = await p.evaluate(() => { EduArenaRpg.bao(); EduArena.api.addDaily(40); const r = EduArena.api.profile().rpg; return { dung: r.dung, cap: EduArenaRpgCore.chiSo(EduArena.api.profile()).cap }; });
    const bao = await p.waitForFunction(() => /lên cấp 2/.test(document.getElementById('arToast').textContent) && document.getElementById('arToast').textContent, { timeout: 6000, polling: 100 }).then((h) => h.jsonValue(), () => null);
    check('G4: 40 câu đúng → cấp 2, báo "Em lên cấp 2" sau dòng nhiệm vụ ngày', len.dung === 40 && len.cap === 2 && !!bao, { len, bao });
    await p.evaluate(() => { const pr = EduArena.api.profile(); pr.quest = { maps: { spark: { s: {} } } }; EduArenaQuestCore.nodesOf('r7').forEach((n) => { pr.quest.maps.spark.s[n.id] = 3; }); EduArenaRpg.bao(); });
    const moDt = await p.waitForFunction(() => /Phòng Điều tra/.test(document.getElementById('arToast').textContent), { timeout: 4000, polling: 100 }).then(() => true, () => false);
    await p.evaluate(() => document.querySelector('[data-rpg]').click());
    const link = await p.evaluate(() => document.querySelector('.rp-phong.is-mo a')?.getAttribute('href'));
    check('G4: đủ sao vùng An toàn và bảo mật → báo mở Phòng Điều tra, bảng có lối sang Thám tử mạng', moDt && link === 'cyber-detective.html', { moDt, link });
    check('G4: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  // ── G7: hai phòng khu sau đi vào được (mở theo nhánh kỹ năng), thầy cô đi lại theo đường của mặt bằng ──
  if (ctx.co3d('3D G7 hai phòng khu sau, thầy cô đi lại')) {
    const p = await page({ width: 1366, height: 700 });
    await mo(p, 60, { games: 3, tqXem: { lop: 1, tin: 1, tv: 1, tt: 1 } });
    await p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('eduquiz_arena_v1')), pr = d.players.bin, Q = window.EduArenaQuestCore; pr.quest = Q.norm({});
      const m = Q.mapOf(pr.quest, 'IC3 LV1'); ['r3', 'r7'].forEach((r) => { m.s[Q.nodesOf(r).find((n) => n.kind !== 'mini').id] = 3; }); /* 3 sao mỗi vùng: nhánh bậc 2, mở hai phòng */
      localStorage.setItem('eduquiz_arena_v1', JSON.stringify(d)); localStorage.setItem('arena_tham_quan_v1', '1');
    });
    await p.goto(base + 'arena.html?3d=1&canh=he,sang,nang,khong', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => { const b = document.getElementById('arSan'); return b && b.classList.contains('is-3d') && !b.classList.contains('is-cho3d') && EduArenaSan.state().cho.some((c) => c.trong); }, { timeout: 90000, polling: 200 }).catch(() => {});
    await p.evaluate(() => { document.querySelector('.sn-loi-dong')?.click(); document.querySelector('.sn-loi-x')?.click(); });
    // thầy cô đi lại: trong khoảng nửa phút có người rời chỗ đứng, đi theo đường (lên hiên trước phòng mình, ra cột cờ) rồi về
    const dl = await p.waitForFunction(() => { const S = EduArenaSan.state(), M = EduArenaSan.may3(); if (!S.dl || !M) return false; const k = Object.keys(S.dl).find((id) => S.dl[id].tt === 'o'); return k && { id: k, vi: M.viTriNv(k).slice(0, 2).map((v) => +v.toFixed(1)), so: Object.keys(S.dl).length }; }, { timeout: 45000, polling: 300 }).then((h) => h.jsonValue(), () => null);
    check('3D G7: thầy cô đi lại: có người đi theo đường của mặt bằng ra chỗ trong danh sách rồi đứng đó (5 thầy cô có lịch đi lại)', dl && dl.so === 5 && Number.isFinite(dl.vi[0]), dl);
    // Bản đồ: dải Khu sau trường có nút tới hai phòng đã mở; bấm là đứng luôn trong Phòng Mạng
    await p.evaluate(() => document.querySelector('[data-bd]').click());
    const kb = await p.waitForFunction(() => document.querySelectorAll('.sn-khubang [data-kb-sau]').length === 2, { timeout: 30000, polling: 200 }).then(() => true, () => false);
    await p.evaluate(() => document.querySelector('[data-kb-sau="mang"]').click());
    const mang = await p.waitForFunction(() => { const h = document.querySelector('.sn-dangphong'); return EduArenaSan.may3().phong === 'mang' && h && !h.hidden && { ten: h.querySelector('b').textContent, nut: h.querySelector('[data-vao-sau]')?.textContent, day: [...h.querySelectorAll('[data-sang-sau]')].map((b) => b.dataset.sangSau).join(), co: Math.min(...[...h.querySelectorAll('span, button')].map((e) => parseFloat(getComputedStyle(e).fontSize))), vat: [...document.querySelectorAll('.sn-bien')].filter((e) => getComputedStyle(e).display !== 'none' && e.offsetParent).map((e) => e.textContent.trim()) }; }, { timeout: 20000, polling: 200 }).then((h) => h.jsonValue(), () => null);
    check('3D G7: Bản đồ → dải Khu sau trường bấm được, em đứng luôn trong Phòng Mạng máy tính: thẻ phòng, nút trò chơi, hàng nút khu sau, nhãn "Mở tủ máy chủ", chữ từ 14px', kb && mang && mang.ten === 'Phòng Mạng máy tính' && mang.nut === 'Phòng thủ dữ liệu' && mang.day === 'mang,dt' && mang.co >= 14 && mang.vat.includes('Mở tủ máy chủ'), { kb, mang });
    // sang Phòng Điều tra bằng chân: ra cửa, qua sân sau, vào cửa kia; không mờ màn hình
    await p.evaluate(() => { window.__mo = 0; window.__sau = 0; new MutationObserver(() => { if (document.getElementById('arSan').classList.contains('is-sang')) window.__mo++; }).observe(document.getElementById('arSan'), { attributes: true, attributeFilter: ['class'] }); const t = setInterval(() => { const S = EduArenaSan.state(); if (!S) return; const z = EduSan3D.Z(S.y); if (z < -7.8 && z > -11) window.__sau++; if (EduArenaSan.may3().phong === 'dt') clearInterval(t); }, 50); });
    await p.evaluate(() => document.querySelector('[data-sang-sau="dt"]').click());
    const dt = await p.waitForFunction(() => EduArenaSan.may3().phong === 'dt' && document.querySelector('.sn-dangphong:not([hidden]) b')?.textContent === 'Phòng Điều tra', { timeout: 30000, polling: 100 }).then(() => true, () => false);
    await sleep(900);
    const qua = await p.evaluate(() => ({ sau: window.__sau, mo: window.__mo }));
    check('3D G7: từ Phòng Mạng sang Phòng Điều tra em đi bộ qua sân sau (một cảnh liền, không mờ màn hình)', dt && qua.sau > 3 && qua.mo === 0, { dt, qua });
    await shot(p, 'san-3d-g7-dieu-tra.png');
    await p.keyboard.press('Enter');
    const tran = await p.waitForFunction(() => { const g = document.getElementById('arMgGo'), m = document.getElementById('arMini'); return !!g && g.offsetParent !== null && /Thám Tử Mạng/i.test(m.innerText); }, { timeout: 8000, polling: 100 }).then(() => true, () => false);
    check('3D G7: Enter trước bảng manh mối mở trận Thám tử mạng (trò chơi có sẵn, 0 Firebase)', tran, tran);
    check('3D G7: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  // ── Chương 2 (data/nhiem-vu/chuong-2.json): mở sau Bảng tin; thầy Tin kể vụ thư lạ, lời đổi theo lựa chọn; việc phụ ở Lớp học và hai phòng khu sau ──
  if (ctx.co3d('3D Chương 2 trong sân 3D')) {
    const p = await page({ width: 1280, height: 720 });
    await mo(p, 60, { games: 3, sanDi: { tv: 1, tt: 1, bt: 1 }, tqXem: { lop: 1, tin: 1, tv: 1, tt: 1 } });
    await p.evaluate(() => document.querySelector('.sn-loi-dong')?.click());
    const loiAi = async (id, re) => { await p.evaluate(() => document.querySelector('.sn-loi [data-loi="x"]')?.click()); await p.evaluate((id) => document.querySelector(`[data-ai="${id}"]`).click(), id); return p.waitForFunction((re) => { const e = document.querySelector('.sn-loi:not([hidden])'); return e && new RegExp(re).test(e.innerText) && { chu: e.innerText, nut: [...e.querySelectorAll('[data-loi]:not([data-loi="x"])')].map((b) => b.textContent) }; }, { timeout: 15000, polling: 100 }, re).then((h) => h.jsonValue(), () => p.evaluate(() => document.querySelector('.sn-loi:not([hidden])')?.innerText || '')); };
    const k1 = await loiAi('thay', 'thư tự xưng');
    check('Chương 2: việc trong ngày, thầy Tin học kể vụ thư lạ, có nút nhận lời và kể thêm', k1 && k1.nut && k1.nut.join() === 'Em nhận lời giúp thầy,Thầy kể thêm', k1);
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="0"]').click());
    const d1 = await p.evaluate(() => ({ chu: document.querySelector('.sn-loi').innerText, chon: EduArena.api.profile().nv.chon.thu }));
    check('Chương 2: nhận lời được ghi lại, thầy đáp và có nút vào Phòng Tin học', d1.chon === 'nhan' && /Việc đầu tiên vẫn là học/.test(d1.chu) && /Vào Phòng Tin học/.test(d1.chu), d1);
    const k2 = await loiAi('thay', 'soát hộp thư');
    check('Chương 2: hỏi lại thì thầy nói lời khác, không hỏi nhận lời lần nữa', k2 && k2.nut && k2.nut.join() === 'Em vào luyện,Thầy kể thêm', k2);
    const c1 = await loiAi('cn', 'mật khẩu máy tính của lớp');
    check('Chương 2: cô chủ nhiệm nhờ việc phụ Mật khẩu của lớp', c1 && c1.nut && c1.nut[0] === 'Em giúp ạ', c1);
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="0"]').click());
    const vat = await p.waitForFunction(() => document.querySelector('[data-cho="phu_matkhau"]'), { timeout: 5000, polling: 100 }).then(() => true, () => false);
    await p.evaluate(() => document.querySelector('[data-cho="phu_matkhau"]')?.click());
    await p.waitForFunction(() => document.getElementById('arPhu')?.open, { timeout: 20000, polling: 100 }).catch(() => {});
    const xu0 = await p.evaluate(() => EduArena.api.profile().coins);
    for (const k of [2, 1]) { await p.evaluate((k) => document.querySelectorAll('#arPhu [data-k]')[k].click(), k); await p.evaluate(() => document.querySelector('#arPhu [data-tiep]').click()); }
    const x1 = await p.evaluate((x0) => { const pr = EduArena.api.profile(); return { them: pr.coins - x0, phu: pr.nv.phu.matkhau, mo: document.getElementById('arPhu').open }; }, xu0);
    check('Chương 2: tìm tờ giấy, đúng 2 câu mật khẩu → xong, thưởng 5 xu', vat && x1.them === 5 && x1.phu === 2 && !x1.mo, { vat, x1 });
    const t1 = await loiAi('tpt', '.');
    check('Chương 2: tranh vẽ không có khu sau nên cô Tổng phụ trách không giao Bức thư lạ', typeof (t1.chu || t1) === 'string' && !/bức thư tự xưng/.test(t1.chu || t1), t1);
    check('Chương 2: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  {
    const p = await page({ width: 1366, height: 700 });
    await mo(p, 60, { games: 3, sanDi: { tv: 1, tt: 1, bt: 1 }, tqXem: { lop: 1, tin: 1, tv: 1, tt: 1 }, nv: { chon: {}, phu: { may: 2, mangcham: 1, thula: 1 } } });
    await p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('eduquiz_arena_v1')), pr = d.players.bin, Q = window.EduArenaQuestCore; pr.quest = Q.norm({});
      const m = Q.mapOf(pr.quest, 'IC3 LV1'); ['r3', 'r7'].forEach((r) => { m.s[Q.nodesOf(r).find((n) => n.kind !== 'mini').id] = 3; });
      localStorage.setItem('eduquiz_arena_v1', JSON.stringify(d)); localStorage.setItem('arena_tham_quan_v1', '1');
    });
    await p.goto(base + 'arena.html?3d=1&canh=he,sang,nang,khong', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => { const b = document.getElementById('arSan'); return b && b.classList.contains('is-3d') && !b.classList.contains('is-cho3d') && EduArenaSan.state().cho.some((c) => c.id === 'phu_thula'); }, { timeout: 90000, polling: 200 }).catch(() => {});
    await p.evaluate(() => { document.querySelector('.sn-loi-dong')?.click(); document.querySelector('.sn-loi-x')?.click(); });
    const cho = await p.evaluate(() => { const S = EduArenaSan.state(), f = (id) => S.cho.find((c) => c.id === id); return ['mangcham', 'thula'].map((id) => { const c = f('phu_' + id), v = c && f('vat_' + c.trong); return c && v ? c.trong + ':' + (Math.hypot(c.x - v.x, c.y - v.y) > 12) : null; }); });
    check('3D chương 2: việc phụ đã nhận nằm trong Phòng Mạng và Phòng Điều tra, mỗi vật có chỗ đứng riêng (không trùng vật chính của phòng)', cho.join() === 'mang:true,dt:true', cho);
    const ra = [];
    for (const id of ['mangcham', 'thula']) {
      await p.evaluate((id) => { const S = EduArenaSan.state(), c = S.cho.find((x) => x.id === 'phu_' + id); S.x = c.x; S.y = c.y; }, id);
      await sleep(1200); await p.keyboard.down('ArrowLeft'); await sleep(40); await p.keyboard.up('ArrowLeft'); await sleep(700);
      await p.keyboard.press('Enter');
      ra.push(await p.waitForFunction(() => document.getElementById('arPhu')?.open && document.querySelector('#arPhu .sn-cau')?.textContent, { timeout: 8000, polling: 100 }).then((h) => h.jsonValue(), () => null));
      await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await sleep(400);
    }
    check('3D chương 2: đứng cạnh tủ mạng, cạnh bức thư, bấm Enter là mở câu hỏi của việc đó', /Internet/.test(ra[0] || '') && /địa chỉ thư/.test(ra[1] || ''), ra);
    check('3D chương 2: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  // ── G5: chuỗi nhiệm vụ kể chuyện (data/nhiem-vu/chuong-1.json): lời kể có lựa chọn, việc phụ có câu hỏi phần cứng, thưởng một lần ──
  {
    const p = await page({ width: 1280, height: 720 });
    await mo(p, 60, { games: 1, tqXem: { tin: 1, tv: 1 } });
    await p.evaluate(() => document.querySelector('.sn-loi-dong')?.click());
    await p.evaluate(() => document.querySelector('[data-ai="tt1"]').click());
    const ke = await p.waitForFunction(() => /em thích ôn kiểu nào/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || ''), { timeout: 15000, polling: 100 }).then(() => p.evaluate(() => [...document.querySelectorAll('.sn-loi [data-loi]:not([data-loi="x"])')].map((b) => b.textContent)), () => null);
    check('G5: việc chính Ghé Thư viện: cô thủ thư kể và hỏi em chọn cách ôn (2 lựa chọn)', ke && ke.join() === 'Ít mà chắc,Nhiều cho nhanh', ke);
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="0"]').click());
    const dap = await p.evaluate(() => ({ chu: document.querySelector('.sn-loi').innerText, chon: EduArena.api.profile().nv && EduArena.api.profile().nv.chon.on }));
    check('G5: lựa chọn được ghi lại và cô đáp theo lựa chọn, có nút vào Thư viện', dap.chon === 'it' && /đọc kỹ lời giải/.test(dap.chu) && /Vào Thư viện/.test(dap.chu), dap);
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="x"]').click());
    await p.evaluate(() => document.querySelector('[data-ai="thay"]').click());
    await p.waitForFunction(() => /phần cứng/.test(document.querySelector('.sn-loi:not([hidden])')?.innerText || ''), { timeout: 15000, polling: 100 }).catch(() => {});
    await p.evaluate(() => document.querySelector('.sn-loi [data-loi="0"]').click());
    const vat = await p.waitForFunction(() => document.querySelector('[data-cho="phu_may"]'), { timeout: 5000, polling: 100 }).then(() => true, () => false);
    check('G5: nhận việc phụ Sửa máy hỏng của thầy Tin học → hiện vật cần tìm', vat);
    await p.evaluate(() => document.querySelector('[data-cho="phu_may"]').click());
    const hopMo = await p.waitForFunction(() => document.getElementById('arPhu')?.open, { timeout: 20000, polling: 100 }).then(() => true, () => false);
    const xu0 = await p.evaluate(() => EduArena.api.profile().coins);
    for (const k of [0, 1, 0]) { await p.evaluate((k) => document.querySelectorAll('#arPhu [data-k]')[k].click(), k); await p.evaluate(() => document.querySelector('#arPhu [data-tiep]').click()); }
    const xong = await p.evaluate((x0) => { const pr = EduArena.api.profile(); return { mo: document.getElementById('arPhu').open, them: pr.coins - x0, phu: pr.nv.phu.may, vat: !!document.querySelector('[data-cho="phu_may"]'), dung: pr.rpg && pr.rpg.dung }; }, xu0);
    check('G5: trả lời đúng 3 câu phần cứng → sửa xong, thưởng 5 xu một lần, câu đúng cộng kinh nghiệm, vật biến mất', hopMo && !xong.mo && xong.them === 5 && xong.phu === 2 && !xong.vat && xong.dung === 3, xong);
    await p.evaluate(() => document.querySelector('[data-ai="thay"]').click());
    const lai = await p.waitForFunction(() => document.querySelector('.sn-loi:not([hidden])')?.innerText, { timeout: 15000, polling: 100 }).then((h) => h.jsonValue(), () => '');
    check('G5: xong rồi thì thầy không giao lại việc đó', !/phần cứng/.test(lai), lai);
    check('G5: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  {
    const p = await page({ width: 1000, height: 640 });
    await mo(p, 60);
    await p.setBypassServiceWorker(true); await p.setCacheEnabled(false); // nếu không, service worker đưa bản đã lưu, lệnh chặn dưới đây vô hiệu
    await p.setRequestInterception(true);
    p.on('request', (r) => { if (r.isInterceptResolutionHandled()) return; if (/san3d\/s3-canh/.test(r.url())) r.abort(); else r.continue(); });
    await p.goto(base + 'arena.html?3d=1', { waitUntil: 'domcontentloaded' });
    check('3D tải hỏng thì tự về tranh vẽ, vẫn chơi được', await p.waitForFunction(() => document.querySelector('.sn-em svg') && !document.getElementById('arSan').classList.contains('is-3d'), { timeout: 30000, polling: 200 }).then(() => true, () => false));
    await p.closeAll();
  }

  // ── Trận đấu 3D: người và vật vẽ 3D trên ảnh nền; thiếu ảnh nền thì về tranh vẽ ──
  for (const [mode, hong] of [['tug', false], ['dino', false], ['speed', true]]) {
    const p = await page({ width: 1200, height: 720 });
    await mo(p, 60, { games: 4 });
    if (hong) { await p.setBypassServiceWorker(true); await p.setCacheEnabled(false); await p.setRequestInterception(true); p.on('request', (r) => { if (r.isInterceptResolutionHandled()) return; if (/img\/tran3d\//.test(r.url())) r.abort(); else r.continue(); }); }
    await p.evaluate((m) => { const d = JSON.parse(localStorage.getItem('eduquiz_arena_v1')); d.prefs = { mode: m, count: 5, kinds: ['choice'], kindsV: 2 }; localStorage.setItem('eduquiz_arena_v1', JSON.stringify(d)); }, mode);
    await p.goto(base + 'arena.html?vai=solo&3d=1', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.EduArena && !document.getElementById('arPlay').disabled, { timeout: 30000 });
    await p.evaluate(() => document.getElementById('arPlay').click());
    await p.waitForSelector('#arGame .ar-intro', { timeout: 10000 });
    const xong = await p.waitForFunction((h) => { const e = document.getElementById('arScene'); return h ? !e.classList.contains('is-3d') && e.querySelector('.ar-sc-in > svg') : e.querySelector('.ar-sc-3d') && !e.classList.contains('is-cho3'); }, { timeout: 90000, polling: 200 }, hong).then(() => true, () => false);
    if (hong) { check('trận 3D: thiếu ảnh nền thì tự về tranh vẽ', xong && await p.evaluate(() => getComputedStyle(document.querySelector('#arScene .ar-sc-in > svg')).display !== 'none' && getComputedStyle(document.querySelector('#arScene .ar-sc-nen3')).display === 'none')); await p.closeAll(); continue; }
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => window.EduArena._state().phase === 'q' && document.getElementById('arGame').classList.contains('is-yen'), { timeout: 15000 });
    const tr = await p.evaluate(() => { const el = document.getElementById('arScene'), c = el.querySelector('.ar-sc-3d'), t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d'); g.drawImage(c, 0, 0); const K = el.getBoundingClientRect();
      const nguoi = [...el.querySelectorAll('.ar-sc-sp')].map((s) => { const r = s.getBoundingClientRect(), k = c.width / K.width, x = Math.round((r.left - K.left) * k), y = Math.round((r.top - K.top) * k), w = Math.round(60 * k), h = Math.round(90 * k), d = g.getImageData(Math.max(0, x - w / 2), Math.max(0, y - h), w, h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n; });
      return { nguoi, phang: [...el.querySelectorAll('.ar-sc-in > svg, .ar-sc-rope, .ar-sc-dino > svg')].filter((s) => getComputedStyle(s).display !== 'none').length }; });
    check(`trận 3D ${mode}: ai cũng có người 3D đứng đúng trên bảng tên, không còn hình phẳng`, xong && tr.nguoi.length > 2 && tr.nguoi.every((n) => n > 300) && tr.phang === 0, tr);
    const bo = await p.evaluate(() => { EduArenaScene.clear(); return new Promise((r) => requestAnimationFrame(() => r(!document.querySelector('.ar-sc-3d')))); });
    check(`trận 3D ${mode}: rời trận thì dọn khung vẽ, không lỗi JS`, bo && !p.errors.length, p.errors);
    await shot(p, `tran-3d-${mode}.png`);
    await p.closeAll();
  }

  // ── Màn rộng 1910: sân dùng hết bề ngang; Bản đồ tranh vẽ: nhãn nào cũng đọc được, không chồng nhau, không che khẩu hiệu ──
  {
    const p = await page({ width: 1910, height: 877 });
    await mo(p, 200, { games: 4 });
    await p.keyboard.press('Escape'); await p.keyboard.press('m'); await sleep(1200);
    const rg = await p.evaluate(() => {
      const san = document.getElementById('arSan').getBoundingClientRect();
      const nhan = [...document.querySelectorAll('.sn-khung .sn-nhan, .sn-khung .sn-bien')].filter((e) => getComputedStyle(e).visibility === 'visible' && e.offsetWidth);
      const hop = nhan.map((e) => ({ t: e.textContent.trim(), r: e.getBoundingClientRect() }));
      const che = hop.filter(({ r }) => { const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !x || !nhan.some((e) => e === x || e.contains(x)); }).map((h) => h.t);
      const chong = [];
      hop.forEach((a, i) => hop.slice(i + 1).forEach((b) => { const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (w > 4 && h > 4) chong.push(a.t + ' / ' + b.t); }));
      const kh = [...document.querySelectorAll('.sn-nen text')].find((t) => /HẬU HỌC VĂN/.test(t.textContent)), rk = kh && kh.getBoundingClientRect();
      const kc = rk ? hop.filter(({ r }) => Math.min(r.right, rk.right) - Math.max(r.left, rk.left) > 4 && Math.min(r.bottom, rk.bottom) - Math.max(r.top, rk.top) > 4).map((h) => h.t) : ['không thấy khẩu hiệu'];
      return { rong: Math.round(san.width / innerWidth * 100), n: hop.length, che, chong, kc };
    });
    check('màn rộng 1910: sân trường rộng ≥ 95% màn (không còn hai dải trống hai bên)', rg.rong >= 95, rg);
    check('Bản đồ tranh vẽ màn rộng: nhãn chỗ chơi không bị người che, không chồng nhau, không che câu Hậu học văn', rg.n >= 8 && !rg.che.length && !rg.chong.length && !rg.kc.length, rg);
    await shot(p, 'san-rong-1910.png');
    await p.closeAll();
  }

  // ── Phòng cả lớp ──
  {
    const r = await openRoom(ctx), { host } = r, s = r.pupils[0];
    await sleep(700);
    const san = await host.evaluate(() => { const k = document.querySelector('.sn-phong').getBoundingClientRect(), hs = [...document.querySelectorAll('.sn-hs')]; return { n: hs.length, ngoai: hs.filter((e) => { const b = e.getBoundingClientRect(); return b.top < k.top || b.bottom > k.bottom + 1 || b.left < k.left || b.right > k.right + 1; }).length, chu: Math.min(...hs.map((e) => parseFloat(getComputedStyle(e.querySelector('.sn-ten')).fontSize))), cuon: document.documentElement.scrollHeight - innerHeight }; });
    check('sảnh màn chiếu: 30 em đứng trọn trong sân, vừa một màn', san.n === 30 && !san.ngoai && san.cuon <= 1, san);
    await shot(host, 'san-phong.png'); await shot(s, 'san-cho.png');
    await s.evaluate(() => { document.querySelector('.sn-cho-em [data-tu-do]').click(); document.querySelector('[data-ngan="ao"]').click(); document.querySelector('[data-mon="theduc"]').click(); });
    const doi = await toi(host, () => Object.values(EduArenaRoom._host().room.players).some((x) => /theduc/.test(x.ban || '')));
    check('em đổi đồ ở sảnh → màn chiếu đổi theo', doi);
    await s.evaluate(() => document.querySelector('#arTuDo [data-dong]').click());
    const ds = await host.evaluate(() => { const b = () => document.querySelector('[data-act="xem"]'); b().click(); const n = document.querySelectorAll('.ar-room-chip[data-who]').length; const t = b().textContent; b().click(); return { n, t, lai: document.querySelectorAll('.sn-hs').length }; });
    check('sảnh: chuyển qua lại giữa sân trường và danh sách tên', ds.n === 30 && ds.t === 'Xem sân trường' && ds.lai === 30, ds);
    await r.next(); await sleep(1700); await waitSel(s, '#arPAnswers');
    await shot(s, 'san-phong-q.png');
    const errs = [host, s].flatMap((p) => p.errors), ext = [host, s].flatMap((p) => [...p.external]).filter((h) => FIREBASE.test(h));
    check('phòng: không lỗi JS, không gọi Firebase/Apps Script', !errs.length && !ext.length, { errs, ext });
    await r.close();
  }
}
