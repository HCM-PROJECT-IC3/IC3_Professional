// Đời sống sân trường (js/arena/arena-doi-song.js): các bạn luôn có việc, chuyện của Mia, nhặt rác, rồng rắn, ô ăn quan, bưu thiếp.
const FIREBASE = /firestore|firebaseio|identitytoolkit|script\.google/;

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const mo = async (p, ds, q) => {
    await p.goto(base + 'arena.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate((d) => { localStorage.setItem('arena_san_3d', '0'); localStorage.setItem('arena_tham_quan_v1', '1'); localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', players: { bin: Object.assign(window.EduArenaCore.newProfile(), { coins: 0, sanNv: 'tin1' }, d ? { ds: d } : {}) } })); }, ds);
    await p.goto(base + 'arena.html' + (q || ''), { waitUntil: 'networkidle0' }); await sleep(600);
  };
  const cho = (p, f, ms, a) => p.waitForFunction(f, { timeout: ms || 12000, polling: 100 }, a).then(() => true, () => false);
  const loi = (p) => p.evaluate(() => document.querySelector('.sn-loi:not([hidden])')?.innerText || '');
  const bam = (p, i) => p.evaluate((k) => document.querySelector(`.sn-loi [data-loi="${k}"]`).click(), i);
  /** Mở sổ, bấm "Tới chỗ …", đợi người đó nói. */
  const toiNguoi = async (p) => { await p.evaluate(() => document.querySelector('.sn-chuyen').click()); await p.waitForSelector('#arSoThe[open] [data-toi]'); await p.evaluate(() => document.querySelector('#arSoThe [data-toi]').click()); return cho(p, () => !document.querySelector('.sn-loi').hidden); };
  const ds = (p) => p.evaluate(() => EduArena.api.profile().ds);
  const dongThe = (p) => p.evaluate(() => document.querySelector('#arThe .sn-nut [data-dong]').click());

  {
    const p = await page({ width: 1366, height: 768 }), goi = []; p.on('request', (r) => { if (FIREBASE.test(r.url())) goi.push(r.url()); });
    await mo(p);
    const dau = await p.evaluate(() => ({ ngoi: EduArenaSan.KHU.san.ai.concat(EduArenaSan.KHU.san.phu, EduArenaSan.KHU.cong.ai, EduArenaSan.KHU.cong.phu).filter((a) => a.dang === 'xom' || a.dang === 'ngoi').length, song: EduArenaSan.doiSong().xem().ds.length, the: document.querySelector('.sn-chuyen').innerText }));
    check('không còn ai ngồi yên một chỗ; ít nhất 10 người có việc riêng', dau.ngoi === 0 && dau.song >= 10, dau);
    check('thẻ Chuyện của Mia chỉ một việc tiếp theo', /1\/8/.test(dau.the) && /Làm quen với Mia/.test(dau.the), dau.the);
    const do_ = await p.evaluate(async () => {
      const x = EduArenaSan.doiSong().xem().ds, m = x.map((w) => ({ id: w.id, x: w.a.x, y: w.a.y, t: performance.now(), yen: 0, q: 0 })), viec = new Set(), hong = []; let nhieu = 0; const t0 = performance.now();
      while (performance.now() - t0 < 24000) {
        await new Promise((r) => setTimeout(r, 200)); let n = 0;
        EduArenaSan.doiSong().xem().viec.forEach((v) => viec.add(v.ten));
        x.forEach((w, i) => { const q = m[i], d = Math.hypot(w.a.x - q.x, w.a.y - q.y); q.q += d; if (w.duong) n++; if (d > 1) { q.x = w.a.x; q.y = w.a.y; q.t = performance.now(); } q.yen = Math.max(q.yen, performance.now() - q.t); if (!(w.a.x > 10 && w.a.x < 1270 && w.a.y > 300 && w.a.y < 420)) hong.push(w.id + ' ' + w.a.x + ',' + w.a.y); });
        nhieu = Math.max(nhieu, n);
      }
      return { it: m.filter((q) => q.q < 60).map((q) => q.id), yen: Math.round(Math.max(...m.map((q) => q.yen)) / 1000), viec: [...viec], nhieu, hong };
    });
    check('trong 24 giây ai cũng đi chỗ khác, có từ 4 loại hoạt động, không ai ra ngoài sân, không quá 9 người bước cùng lúc', !do_.it.length && do_.viec.length >= 4 && !do_.hong.length && do_.nhieu <= 9, do_);

    // Chuyện 1: làm quen, chọn cách chào
    check('Tới chỗ Mia: Mia đứng chờ và nói chuyện', (await toiNguoi(p)) && /Úc/.test(await loi(p)), await loi(p));
    await bam(p, 0); await sleep(300);
    const g2 = await toiNguoi(p), sai = await (async () => { await bam(p, 1); await sleep(200); return loi(p); })();
    check('chọn cách chào chưa hợp: cô giải thích nhẹ nhàng, được chọn lại, không trừ gì', g2 && /bạn cùng tuổi/.test(sai) && /Em chào cô ạ/.test(sai) && (await p.evaluate(() => EduArena.api.profile().coins)) === 0, sai);
    await bam(p, 0); await sleep(200); await bam(p, 0);
    const the = await cho(p, () => document.querySelector('#arThe[open]')), chu = await p.evaluate(() => ({ vi: document.querySelector('#arThe .ds-chu p').textContent, en: document.querySelector('#arThe .ds-chu p[lang=en]').textContent, xu: EduArena.api.profile().coins }));
    check('xong chuyện: có bưu thiếp Việt – Anh và 5 xu', the && /theo vai/.test(chu.vi) && /Vietnam/.test(chu.en) && chu.xu === 5, chu);
    await ctx.shot(p, 'doi-song-buu-thiep.png', { fullPage: false });
    const anh = await p.evaluate(async () => { let ten = ''; const cu = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { ten = this.download; return; } cu.call(this); }; document.querySelector('#arThe [data-luu]').click(); for (let i = 0; i < 40 && !ten; i++) await new Promise((r) => setTimeout(r, 100)); HTMLAnchorElement.prototype.click = cu; return ten; });
    check('Lưu ảnh: ra tệp PNG ngay trên máy', anh === 'buu-thiep-chao.png', anh);
    await dongThe(p); check('không gọi Firebase, Apps Script', !goi.length, goi); await p.close();
  }
  {
    // Trống, giới hạn ngày, nhặt rác, rồng rắn
    const p = await page({ width: 1366, height: 768 }); await mo(p, { the: ['chao'], b: 1 });
    await p.evaluate(() => { const S = EduArenaSan.state(); S.x = 744; S.y = 342; S.daDi = true; EduArenaSan.ve('san', true); });
    const nut = await cho(p, () => /Đánh trống/.test(document.querySelector('.sn-gan').textContent), 4000); await p.keyboard.press('Enter');
    check('đứng cạnh trống có nút Đánh trống; đánh xong được bưu thiếp', nut && await cho(p, () => document.querySelector('#arThe[open]'), 6000)); await dongThe(p);
    const han = await p.evaluate(() => { const d = EduArena.api.profile().ds; d.n = 2; d.ngay = EduArena.api.today(); EduArenaSan.doiSong().veChuyen(); return { chu: document.querySelector('.sn-chuyen').innerText, dau: document.querySelectorAll('.sn-hoi').length }; });
    check('đủ hai chuyện một ngày: báo mai kể tiếp, cất dấu', /Mai Mia kể tiếp/.test(han.chu) && han.dau === 0, han);
    await p.evaluate(() => { EduArena.api.profile().ds = { the: ['chao', 'trong', 'oaq'], b: 1 }; EduArenaSan.ve('san', true); }); await sleep(300);
    const rac = await p.evaluate(async () => { const n = document.querySelectorAll('.sn-rac').length; for (const [x, y] of [[232, 398], [392, 356], [556, 398], [700, 352], [930, 412], [1126, 408]]) { const S = EduArenaSan.state(); S.x = x; S.y = y; await new Promise((r) => setTimeout(r, 520)); } return { n, con: document.querySelectorAll('.sn-rac').length, b: EduArena.api.profile().ds.b, the: document.querySelector('.sn-chuyen').innerText }; });
    check('đi qua là nhặt: 6 món rác hết, chuyển sang báo cô lao công', rac.n === 6 && rac.con === 0 && rac.b === 2 && /cô lao công/.test(rac.the), rac);
    await p.evaluate(() => { EduArena.api.profile().ds = { the: ['chao', 'trong', 'oaq', 'sach'], b: 0 }; EduArenaSan.ve('san'); }); await sleep(400);
    await toiNguoi(p); await bam(p, 0);
    const hang = await cho(p, () => { const r = EduArenaSan.doiSong().xem().rong; return r && r.em && r.pha === 'di'; }, 15000); await sleep(5000);
    const xa = await p.evaluate(() => { const S = EduArenaSan.state(), r = EduArenaSan.doiSong().xem().rong; return r ? Math.round(Math.hypot(S.x - r.cuoi.a.x, (S.y - r.cuoi.a.y) * 1.6)) : -1; });
    await ctx.shot(p, 'doi-song-rong-ran.png', { fullPage: false });
    check('rồng rắn: em nối đuôi hàng, đi sát bạn phía trước', hang && xa > 20 && xa < 95, { hang, xa });
    check('hát hết bài thì được bưu thiếp', await cho(p, () => document.querySelector('#arThe[open]'), 60000)); await dongThe(p); await p.close();
  }
  {
    // Ô ăn quan trên điện thoại: chơi trọn một ván
    const p = await page({ width: 375, height: 740, isMobile: true, hasTouch: true }); await mo(p, { the: ['chao', 'trong'], b: 1 });
    await ctx.shot(p, 'doi-song-dien-thoai.png', { fullPage: false });
    const tag = await p.evaluate(() => { const r = document.querySelector('.sn-chuyen').getBoundingClientRect(), k = document.querySelector('.sn-khung').getBoundingClientRect(); return { trong: r.left >= k.left && r.right <= k.right, cao: r.height, co: parseFloat(getComputedStyle(document.querySelector('.sn-chuyen')).fontSize), ngang: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    check('điện thoại: thẻ chuyện nằm trong khung, chữ từ 14px, trang không tràn ngang', tag.trong && tag.co >= 14 && tag.ngang <= 0, tag);
    await p.evaluate(() => EduArenaSan.doiSong().moOaq()); await sleep(300);
    const ban = await p.evaluate(() => ({ o: [...document.querySelectorAll('.oq-o')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }), mo: document.querySelectorAll('.oq-o:not(:disabled)').length, chon: document.querySelectorAll('.oq-o.is-chon').length }));
    check('bàn 12 ô, bấm được 5 ô của em, ô đủ to cho ngón tay', ban.o.length === 12 && ban.mo === 5 && ban.chon === 0 && ban.o.every(([w, h]) => w >= 38 && h >= 60), ban);
    await p.evaluate(() => document.querySelector('.oq-o[data-o="3"]').click()); await sleep(120); await ctx.shot(p, 'doi-song-o-an-quan.png', { fullPage: false });
    await p.evaluate(() => document.querySelector('#arOaq [data-c="1"]').click());
    const t0 = Date.now(); let het = false;
    while (Date.now() - t0 < 150000 && !het) { het = await p.evaluate(() => { const d = document.querySelector('#arOaq'), k = d.querySelector('[data-ket]'); if (d.querySelector('[data-lai]')) return true; const o = [...d.querySelectorAll('.oq-o:not(:disabled)')]; if (o.length) { if (k) { window.__conQuan = [...d.querySelectorAll('.oq-o.is-quan > b')].reduce((n, x) => n + (+x.textContent || 0), 0); k.click(); } else { o[0].click(); d.querySelector('[data-c="1"]').click(); } } return !!d.querySelector('[data-lai]'); }); await sleep(250); }
    /* Đếm điểm sớm: phần còn trong 2 ô quan không tính cho ai (Lan đi ngẫu nhiên nên tổng có khi < 50). Cộng lại luôn đủ 70. */
    const diem = await p.evaluate(() => [...document.querySelectorAll('.oq-diem span > b')].map((b) => +b.textContent).concat(window.__conQuan || 0));
    check('chơi được tới lúc đếm điểm, tổng điểm hai bạn hợp lý, ván đầu trong ngày có 5 xu', het && diem[0] + diem[1] + diem[2] === 70 && (await ds(p)).oaq, diem);
    await p.evaluate(() => document.querySelector('#arOaq .sn-nut [data-dong]').click());
    check('chơi xong ván thì chuyện của Mia đi tiếp', await cho(p, () => document.querySelector('#arThe[open]'), 4000)); await p.close();
  }
  if (ctx.co3d('đời sống sân trường 3D')) {
    const p = await page({ width: 1366, height: 768 }); await mo(p, { the: ['chao', 'trong', 'oaq', 'sach'], b: 1 }, '?3d=1');
    const len = await cho(p, () => EduArenaSan.may3() && !document.getElementById('arSan').classList.contains('is-cho3d'), 60000); await sleep(1500);
    const di = await p.evaluate(async () => { const x = EduArenaSan.doiSong().xem().ds, a = x.map((w) => [w.a.x, w.a.y]), q = x.map(() => 0); for (let i = 0; i < 70; i++) { await new Promise((r) => setTimeout(r, 200)); x.forEach((w, k) => { q[k] += Math.hypot(w.a.x - a[k][0], w.a.y - a[k][1]); a[k] = [w.a.x, w.a.y]; }); } return q.filter((v) => v > 60).length; });
    check('3D: các bạn cũng đi lại', len && di >= 6, { len, di });
    await p.evaluate(() => EduArenaSan.doiSong().batRong(true));
    check('3D: em vào hàng rồng rắn tới hết bài, được bưu thiếp', await cho(p, () => document.querySelector('#arThe[open]'), 90000)); await ctx.shot(p, 'doi-song-3d.png', { fullPage: false }); await p.close();
  }
  {
    // Máy giảm chuyển động: mọi người đứng yên, chuyện vẫn chơi được
    const p = await page({ width: 1280, height: 720 }); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await mo(p); await sleep(1500);
    const r = await p.evaluate(() => ({ di: document.querySelectorAll('.sn-ban.is-di').length, chay: EduArenaSan.doiSong().xem().viec.length }));
    check('máy đặt giảm chuyển động: không ai đi lại, vẫn gặp được Mia', r.di === 0 && r.chay === 0 && await toiNguoi(p), r); await p.close();
  }
}
