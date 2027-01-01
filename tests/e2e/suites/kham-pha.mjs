// Khám phá máy tính (kham-pha-may-tinh.html): kể chuyện 3D theo cuộn về phần cứng và kiến trúc máy tính,
// lối vào ở trang chủ, tiến độ lưu trên máy. 0 Firebase.
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2705}\u{274C}\u{2716}]/u;
const FIREBASE = /firestore|firebaseio|identitytoolkit|script\.google/;

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const shot = async (p, f) => { await p.bringToFront(); await sleep(200); await ctx.shot(p, f, { fullPage: false }); };
  const den = (p, k) => p.evaluate(async (k) => { const c = document.querySelector('.kp-cuon'); c.scrollTop = k * c.clientHeight; await new Promise((r) => setTimeout(r, 1200)); }, k);
  const tf = (p, s) => p.evaluate((s) => getComputedStyle(document.querySelector(s)).transform, s);

  // ── Máy tính phòng máy 1366×650 ──
  {
    const p = await page({ width: 1366, height: 650 });
    await p.goto(base + 'kham-pha-may-tinh.html', { waitUntil: 'networkidle0' });
    await sleep(600);
    const dau = await p.evaluate(() => ({ n: document.querySelectorAll('.kp-c').length, cham: document.querySelectorAll('.kp-cham-list [data-den]').length, on: document.querySelector('.kp-c.is-on')?.dataset.k,
      mo3d: getComputedStyle(document.querySelector('.kp-tg')).transformStyle, khoi: document.querySelectorAll('.c3-f, .c3-m').length, chu: document.body.innerText, ngang: document.documentElement.scrollWidth - innerWidth,
      tiep: (() => { const b = document.querySelector('.kp-c.is-on [data-tiep]'), r = b && b.getBoundingClientRect(), t = document.querySelector('.kp-c.is-on .kp-the').getBoundingClientRect(); return !!r && r.top >= t.top && r.bottom <= t.bottom; })() }));
    check('mở trang: 16 chặng, chặng 1 đang đọc, cảnh 3D thật (preserve-3d), có nút Tiếp trong thẻ', dau.n === 16 && dau.cham === 16 && dau.on === '0' && dau.mo3d === 'preserve-3d' && dau.khoi > 120 && dau.tiep, dau);
    check('không emoji, không dấu chấm than, không tràn ngang', !EMOJI.test(dau.chu) && !/!/.test(dau.chu) && dau.ngang <= 0, dau.ngang);
    await shot(p, 'kp-0.png');

    const nap0 = await p.evaluate(() => getComputedStyle(document.querySelector('[data-id="nap"]')).opacity);
    await den(p, 2);
    await p.waitForFunction(() => +getComputedStyle(document.querySelector('[data-id="nap"]')).opacity < 0.05, { timeout: 5000, polling: 50 }).catch(() => {}); // nắp mờ dần theo máy quay: máy bận thì lâu hơn
    const nap2 = await p.evaluate(() => ({ mo: getComputedStyle(document.querySelector('[data-id="nap"]')).opacity, nhan: [...document.querySelectorAll('.c3-nhan.is-sang')].map((e) => e.innerText), hash: location.hash }));
    check('cuộn tới chặng 3: nắp hông được tháo ra (mờ dần), nhãn Thân máy hiện, địa chỉ ghi #mo', nap0 === '1' && +nap2.mo < 0.05 && nap2.nhan.includes('Thân máy') && nap2.hash === '#mo', { nap0, nap2 });
    const tan0 = await tf(p, '[data-id="tan"]');
    await den(p, 4);
    const cpu = await p.evaluate(() => ({ tan: getComputedStyle(document.querySelector('[data-id="tan"]')).transform, nhan: [...document.querySelectorAll('.c3-nhan.is-sang')].map((e) => e.innerText) }));
    check('chặng CPU: tản nhiệt được nhấc lên (vị trí đổi), hiện nhãn CPU và Tản nhiệt', cpu.tan !== tan0 && cpu.nhan.includes('CPU') && cpu.nhan.includes('Tản nhiệt và quạt'), cpu);
    await shot(p, 'kp-cpu.png');
    await den(p, 5);
    const ve = await tf(p, '[data-id="tan"]');
    check('sang chặng RAM: tản nhiệt về chỗ cũ, RAM được kéo ra', ve === tan0 && await p.evaluate(() => [...document.querySelectorAll('.c3-nhan.is-sang')].some((e) => e.innerText === 'RAM')), { ve, tan0 });
    await den(p, 8);
    const kt = await p.evaluate(() => ({ hien: ['kt-vao', 'kt-cpu', 'kt-ra', 'kt-nho'].map((id) => +getComputedStyle(document.querySelector(`[data-id="${id}"]`)).opacity), trong: +getComputedStyle(document.querySelector('[data-id="kt-alu"]')).opacity, chu: document.querySelector('.kp-c.is-on').innerText }));
    check('chặng Kiến trúc Von Neumann: 4 khối vào, CPU, ra, bộ nhớ hiện đủ; bên trong CPU chưa hiện', kt.hien.every((x) => x > 0.95) && kt.trong < 0.05 && /Von Neumann/.test(kt.chu), kt);
    await den(p, 9);
    check('chặng chu trình: hiện CU, ALU, Thanh ghi và vòng Lấy lệnh, Giải mã, Thực hiện', await p.evaluate(() => ['kt-cu', 'kt-alu', 'kt-tg', 'kt-vong'].every((id) => +getComputedStyle(document.querySelector(`[data-id="${id}"]`)).opacity > 0.95)));
    await shot(p, 'kp-kien-truc.png');
    // Một lần bấm phím A: chấm cam đi từ bàn phím tới màn hình, chữ A hiện ở cuối
    await den(p, 10);
    const a0 = await p.evaluate(() => ({ ten: document.querySelector('.kp-cham-ten').textContent, hien: getComputedStyle(document.querySelector('.kp-cham')).display !== 'none', chu: document.querySelector('.kp-man').classList.contains('co-chu') }));
    await den(p, 10.45);
    const a1 = await p.evaluate(() => document.querySelector('.kp-cham-ten').textContent);
    await den(p, 11);
    const a2 = await p.evaluate(() => ({ ten: document.querySelector('.kp-cham-ten').textContent, chu: document.querySelector('.kp-man').classList.contains('co-chu') }));
    check('phím A: chấm cam bắt đầu ở Bàn phím, đi qua CPU/RAM, tới Màn hình thì chữ A hiện', a0.hien && a0.ten === 'Bàn phím' && !a0.chu && /CPU|RAM/.test(a1) && a2.ten === 'Màn hình' && a2.chu, { a0, a1, a2 });
    await shot(p, 'kp-phim-a.png');
    // Cấu trúc phân tầng của PC: tầng bo mạch, tầng linh kiện, tầng tản nhiệt tách ra (lồng nhau nên càng ngoài càng xa)
    await den(p, 12);
    const tg = await p.evaluate(() => ({ dz: ['tang1', 'tang2', 'tang3'].map((id) => new DOMMatrix(getComputedStyle(document.querySelector(`[data-id="${id}"]`)).transform).m43),
      nhan: [...document.querySelectorAll('.c3-nhan.is-sang')].map((e) => e.innerText), anh: document.querySelector('.kp-c.is-on [data-xem-anh]')?.dataset.xemAnh }));
    check('chặng Cấu trúc phân tầng của PC: 3 tầng tách ra, hiện nhãn Tầng 1 đến Tầng 4, có ảnh sơ đồ PC thật', tg.dz.every((z) => z > 100) && [1, 2, 3, 4].every((n) => tg.nhan.some((x) => x.startsWith('Tầng ' + n))) && tg.anh === 'pc-tang', tg);
    await shot(p, 'kp-pc-tang.png');
    // Laptop: các tầng nâng lên theo chiều đứng, tầng trên cao hơn tầng dưới
    await den(p, 13);
    const lt = await p.evaluate(() => ({ dy: ['lt-bo', 'lt-khung', 'lt-phim', 'lt-man'].map((id) => -new DOMMatrix(getComputedStyle(document.querySelector(`[data-id="${id}"]`)).transform).m42),
      nhan: [...document.querySelectorAll('.c3-nhan.is-sang')].map((e) => e.innerText) }));
    check('chặng Laptop: 4 tầng nâng lên, tầng trên cao hơn tầng dưới, có nhãn Vỏ đáy, Khung sườn, Bàn phím, Màn hình', lt.dy.every((y, i) => y > 40 && (i === 0 || y > lt.dy[i - 1])) && ['Vỏ đáy', 'Khung sườn', 'Bàn phím, touchpad', 'Màn hình'].every((x) => lt.nhan.includes(x)), lt);
    await shot(p, 'kp-laptop.png');
    // Tháo lắp bằng ảnh thật: hộp hướng dẫn
    await den(p, 14);
    await p.evaluate(() => { const b = document.querySelector('.kp-c.is-on [data-hd="pc"]'); b.focus({ preventScroll: true }); b.click(); });
    await p.waitForFunction(() => { const i = document.querySelector('#kpHd .kp-hd-khung img'); return document.getElementById('kpHd')?.open && i.complete && i.naturalWidth > 0; }, { timeout: 8000 }).catch(() => {});
    const hd0 = await p.evaluate(() => { const d = document.getElementById('kpHd'), i = d.querySelector('.kp-hd-khung img'), k = d.querySelector('.kp-hd-khung').getBoundingClientRect();
      return { mo: d.open, dem: d.querySelector('.kp-hd-dem').textContent, ten: d.querySelector('h2').textContent, anh: i.naturalWidth, tile: Math.abs(k.width / k.height - i.naturalWidth / i.naturalHeight) < 0.02,
        diem: d.querySelectorAll('.kp-hd-diem i').length, chuThich: d.querySelectorAll('.kp-hd-chu-thich li').length, cong: d.querySelector('figcaption').innerText, link: d.querySelector('figcaption a').href,
        nut: (() => { const r = d.querySelector('[data-hd-toi]').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; })() }; });
    check('bấm Tháo lắp PC: mở hộp hướng dẫn, ảnh thật tải được, khung ảnh đúng tỉ lệ, số chú thích khớp danh sách, nút Bước sau thấy được', hd0.mo && hd0.dem === 'Bước 1/13' && hd0.ten === 'Các tầng của một bộ PC' && hd0.anh > 0 && hd0.tile && hd0.diem === 11 && hd0.chuThich === 11 && hd0.nut, hd0);
    check('ảnh có ghi công: tác giả, giấy phép, link ảnh gốc trên Wikimedia Commons', /Gustavb, CC BY 2\.5, Wikimedia Commons/.test(hd0.cong) && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(hd0.link), hd0);
    await shot(p, 'kp-huong-dan-pc.png');
    await p.evaluate(() => document.querySelector('#kpHd [data-hd-toi]').click());
    await p.keyboard.press('ArrowRight');
    const hd1 = await p.evaluate(() => ({ dem: document.querySelector('#kpHd .kp-hd-dem').textContent, ten: document.querySelector('#kpHd h2').textContent }));
    check('Bước sau và phím → chuyển bước (tới bước 3: Nhận diện bo mạch chủ)', hd1.dem === 'Bước 3/13' && hd1.ten === 'Nhận diện bo mạch chủ', hd1);
    await p.evaluate(() => document.querySelector('#kpHd [data-hd-may="laptop"]').click());
    await sleep(300);
    const hd2 = await p.evaluate(() => ({ dem: document.querySelector('#kpHd .kp-hd-dem').textContent, chon: document.querySelector('#kpHd [data-hd-may="laptop"]').getAttribute('aria-selected'), src: document.querySelector('#kpHd .kp-hd-khung img').getAttribute('src') }));
    check('tab Laptop: về bước 1/8, ảnh laptop tháo rời', hd2.dem === 'Bước 1/8' && hd2.chon === 'true' && hd2.src === 'img/kham-pha/lt-tang.webp', hd2);
    await shot(p, 'kp-huong-dan-laptop.png');
    await p.keyboard.press('Escape'); await sleep(200);
    const dong = await p.evaluate(() => ({ mo: document.getElementById('kpHd').open, focus: document.activeElement?.dataset.hd || '' }));
    check('Esc đóng hộp, con trỏ bàn phím về lại nút đã bấm', !dong.mo && dong.focus === 'pc', dong);
    // Ảnh nhỏ trên thẻ chặng Bo mạch chủ: mở đúng bước có ảnh đó
    await den(p, 3);
    await p.evaluate(() => document.querySelector('.kp-c.is-on [data-xem-anh]').click()); await sleep(300);
    const nho = await p.evaluate(() => ({ mo: document.getElementById('kpHd').open, ten: document.querySelector('#kpHd h2').textContent, anh: document.querySelector('.kp-c.is-on .kp-anh-nho img').naturalWidth }));
    check('bấm ảnh thật nhỏ ở chặng Bo mạch chủ: mở đúng bước Nhận diện bo mạch chủ', nho.mo && nho.ten === 'Nhận diện bo mạch chủ' && nho.anh > 0, nho);
    await p.evaluate(() => EduKhamPhaHuongDan.dong());
    // Tự kiểm tra
    await den(p, 15);
    const q = await p.evaluate(() => {
      const bam = (i, c) => document.querySelector(`[data-cau="${i}"] [data-chon="${c}"]`).click();
      bam(0, 0); bam(1, 0); bam(2, 0); bam(3, 1); bam(4, 1); bam(5, 0);
      return { dung: document.querySelectorAll('.kp-quiz li.is-dung').length, sai: document.querySelector('[data-cau="1"]').innerText, diem: document.querySelector('.kp-diem').innerText, khoa: document.querySelector('[data-cau="0"] [data-chon="1"]').disabled,
        luu: JSON.parse(localStorage.getItem('eduquiz_khampha_v1')), luyen: document.querySelector('.kp-c.is-on a.kp-btn')?.getAttribute('href') };
    });
    check('tự kiểm tra: chấm ngay, câu sai nói đáp án đúng và giải thích, khoá câu đã trả lời', q.dung === 5 && /Chưa đúng, đáp án là Khối số học và logic \(ALU\)/.test(q.sai) && q.diem === 'Em đúng 5/6 câu.' && q.khoa, q);
    check('tiến độ lưu trên máy (đã xem tới chặng 16, xong bài, 5 câu đúng); nút Luyện bài Phần cứng mở đúng bài ở trang chủ', q.luu && q.luu.max === 15 && q.luu.xong === 1 && q.luu.cau === 5 && /^index\.html\?ct=IC3&cap=LV1&bai=B%C3%A0i%201\./.test(q.luyen), q);
    await shot(p, 'kp-kiem-tra.png');
    // Bấm chấm chặng trên đầu trang: nhảy về chặng đó
    await p.evaluate(() => document.querySelector('.kp-cham-list [data-den="1"]').click());
    check('bấm chấm chặng 2 trên đầu trang → cuộn về đúng chặng 2', await p.waitForFunction(() => document.querySelector('.kp-c.is-on')?.dataset.k === '1', { timeout: 6000 }).then(() => true, () => false));
    // Mở thẳng một chặng bằng #
    await p.goto(base + 'kham-pha-may-tinh.html#ram', { waitUntil: 'networkidle0' }); await sleep(900);
    check('mở kham-pha-may-tinh.html#ram → vào thẳng chặng RAM', await p.waitForFunction(() => document.querySelector('.kp-c.is-on')?.dataset.k === '5', { timeout: 6000 }).then(() => true, () => false));
    await p.reload({ waitUntil: 'networkidle0' }); await sleep(900);
    check('tải lại trang đang ở #ram → vẫn ở chặng RAM', await p.evaluate(() => document.querySelector('.kp-c.is-on')?.dataset.k === '5'));
    // Trang chủ (25/12/2026: màn rộng dời Khám phá máy tính vào ngăn "Thêm" của Luyện thêm): có lối vào, tiến độ đã lưu vẫn tính
    await p.goto(base + 'index.html', { waitUntil: 'networkidle0' }); await sleep(500);
    const lb = await p.evaluate(() => { const a = document.getElementById('lobbyKhamPha'); return a && { href: a.getAttribute('href'), tien: a.querySelector('.lobby-nav-tien').textContent, an: a.querySelector('.lobby-nav-tien').hidden, them: !!document.querySelector('#lobbyMorePanel a[href="kham-pha-may-tinh.html"]') }; });
    check('trang chủ: ngăn "Thêm" có lối vào Khám phá máy tính, đã làm xong thì ghi Xong', !!lb && lb.them && lb.href === 'kham-pha-may-tinh.html' && lb.tien === 'Xong' && !lb.an, lb);
    const ext = [...p.external].filter((h) => FIREBASE.test(h));
    check('không lỗi JS, không gọi Firebase/Apps Script', !p.errors.length && !ext.length, { errors: p.errors, ext });
    await p.closeAll();
  }

  // ── Cảnh sống: máy khởi động, gõ phím thật, tắt máy trước khi mở nắp, ngắt điện thử, chạy tự động phím A ──
  {
    const p = await page({ width: 1366, height: 650 });
    await p.goto(base + 'kham-pha-may-tinh.html', { waitUntil: 'domcontentloaded' });
    const may = (tt) => p.waitForFunction((tt) => document.querySelector('.kp-tg').dataset.may === tt, { timeout: 8000 }, tt).then(() => true, () => false);
    const st = () => p.evaluate(() => EduKhamPhaApp.song.state());
    const toiChang = (k) => p.evaluate(async (k) => { const c = document.querySelector('.kp-cuon'), m = EduKhamPhaApp.may; const het = performance.now() + 10000; while (Math.abs(m.fv() - k) > 1e-6) { if (performance.now() > het) throw new Error('không tới được chặng ' + (k + 1)); if (Math.abs(c.scrollTop - k * c.clientHeight) > 1) c.scrollTop = k * c.clientHeight; await new Promise(requestAnimationFrame); } }, k); // cuộn mượt của lần bấm trước có thể còn chạy: giữ đúng vị trí tới khi camera tới nơi
    const khoi = await may('khoi'), chay = await may('chay');
    check('vào trang: máy khởi động (dòng kiểm tra phần cứng) rồi vào màn hình soạn thảo', khoi && chay, { khoi, chay });
    await p.keyboard.type('lan', { delay: 20 });
    const nhan = await p.evaluate(() => ['KeyL', 'KeyA', 'KeyN'].every((m) => document.querySelector(`.kp-banphim [data-ma="${m}"]`).classList.contains('is-nhan')));
    await p.keyboard.press('Backspace');
    check('gõ phím thật: phím trong cảnh lún xuống, chữ hiện trên màn hình, Backspace xóa một chữ', nhan && await p.evaluate(() => document.querySelector('.kp-go').textContent) === 'la', { nhan, st: await st() });
    await toiChang(1);
    const o = await p.evaluate(() => { const r = document.querySelector('.kp-banphim [data-ma="KeyM"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.click(o[0], o[1]);
    check('bấm chuột vào phím M trong cảnh: chữ m hiện trên màn hình', (await st()).chu === 'lam', await st());
    await toiChang(0);
    await p.evaluate(() => document.querySelector('[data-nguon]').click());
    const tat = await p.evaluate(() => ({ may: document.querySelector('.kp-tg').dataset.may, nut: document.querySelector('[data-nguon]').textContent }));
    await p.keyboard.type('x');
    check('nút Tắt máy: màn hình tắt, nút đổi thành Bật máy, gõ phím không ra chữ', tat.may === 'tat' && tat.nut === 'Bật máy' && (await st()).chu === 'lam', tat);
    await p.evaluate(() => document.querySelector('[data-nguon]').click()); await may('chay');
    await toiChang(2);
    const dung = await p.waitForFunction(() => EduKhamPhaApp.song.state().quat === 0, { timeout: 8000 }).then(() => true, () => false);
    check('chặng Mở nắp: máy đã tắt, quạt chậm dần rồi dừng', (await st()).dien === false && dung, await st());
    const hdd = await p.evaluate(() => { const r = document.querySelector('[data-g="nguon"]').firstElementChild.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.click(hdd[0], hdd[1]);
    check('bấm vào bộ nguồn trong cảnh: tới chặng Card đồ họa và bộ nguồn', await p.waitForFunction(() => document.querySelector('.kp-c.is-on').id === 'kpC7', { timeout: 8000 }).then(() => true, () => false));
    await toiChang(5);
    const ram = await p.evaluate(() => { const b = document.querySelector('[data-ngat]'), t = document.querySelector('[data-thu]'), o = []; for (let i = 0; i < 4; i++) { o.push([t.dataset.tt || 'day', t.querySelector('p').textContent]); b.click(); } return o; });
    check('ngắt điện thử: RAM trống, SSD còn; có điện lại vẫn phải mở tệp', ram.map((x) => x[0]).join() === 'day,trong,lai,day' && /RAM trống, SSD vẫn giữ/.test(ram[1][1]) && /mở lại tệp/.test(ram[2][1]), ram);
    await toiChang(10); await may('chay');
    await p.evaluate(() => document.querySelector('.kp-c.is-on [data-go-a]').click());
    const giua = await p.waitForFunction(() => document.querySelector('.kp-cham-ten').textContent === 'RAM' && document.querySelector('.kp-cham-ma').textContent, { timeout: 12000 }).then((h) => h.jsonValue(), () => '');
    const cuoi = await p.waitForFunction(() => document.querySelector('.kp-man').classList.contains('co-chu') && !EduKhamPhaApp.song.state().tu, { timeout: 12000 }).then(() => true, () => false);
    const thay = await p.evaluate(() => { const a = document.querySelector('.kp-chuA').getBoundingClientRect(), t = document.querySelector('.kp-c.is-on .kp-the').getBoundingClientRect(); return { a: a.left, the: t.right, w: a.width }; });
    check('nút Gõ phím A: khối cam tự chạy, ở RAM mang mã 97, tới màn hình thì chữ a hiện và không bị thẻ chữ che', giua === '97' && cuoi && thay.w > 0 && thay.a > thay.the, { giua, cuoi, thay });
    check('cảnh sống: không lỗi JS, không gọi Firebase', !p.errors.length && ![...p.external].some((h) => FIREBASE.test(h)), p.errors);
    await p.closeAll();
  }
  // ── Máy đặt "giảm chuyển động": đứng yên nhưng đủ nội dung ──
  {
    const p = await page({ width: 1366, height: 650 });
    await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p.goto(base + 'kham-pha-may-tinh.html', { waitUntil: 'networkidle0' });
    await p.waitForFunction(() => document.querySelector('.kp-tg').dataset.may === 'chay', { timeout: 5000 });
    await den(p, 9);
    const r = await p.evaluate(() => ({ chay: document.getAnimations().filter((a) => a.playState === 'running').length, kq: getComputedStyle(document.querySelector('.kp-lenh small:last-child')).opacity }));
    check('giảm chuyển động: không hoạt ảnh nào chạy, thanh ghi vẫn hiện kết quả', r.chay === 0 && r.kq === '1', r);
    await p.closeAll();
  }

  // ── Điện thoại ──
  {
    const p = await page({ width: 390, height: 780 });
    await p.goto(base + 'index.html', { waitUntil: 'networkidle0' }); await sleep(400);
    const moi = await p.evaluate(() => ({ tien: document.querySelector('#lobbyKhamPha .lobby-nav-tien').hidden, hep: !!document.querySelector('#lobbyMorePanel a[href="kham-pha-may-tinh.html"]') }));
    check('điện thoại, em chưa xem: không ghi tiến độ; ngăn Thêm có lối vào Khám phá máy tính', moi.tien && moi.hep, moi);
    await p.goto(base + 'kham-pha-may-tinh.html', { waitUntil: 'networkidle0' }); await sleep(500);
    await den(p, 1);
    const dt = await p.evaluate(() => { const t = document.querySelector('.kp-c.is-on .kp-the'), r = t.getBoundingClientRect(); return { trong: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, duoi: r.top > innerHeight * 0.4, chu: Math.min(...[...t.querySelectorAll('p, h2, button')].map((e) => parseFloat(getComputedStyle(e).fontSize))), ngang: document.querySelector('.kp-cuon').scrollWidth - document.querySelector('.kp-cuon').clientWidth }; });
    check('điện thoại: thẻ chữ nằm trọn ở nửa dưới, chữ ≥ 14px, không tràn ngang', dt.trong && dt.duoi && dt.chu >= 14 && dt.ngang <= 0, dt);
    // Hộp hướng dẫn trên điện thoại: ảnh ở trên, chữ ≥ 14px, không tràn ngang
    await den(p, 14);
    await p.evaluate(() => document.querySelector('.kp-c.is-on [data-hd="laptop"]').click()); await sleep(600);
    const hdm = await p.evaluate(() => { const d = document.getElementById('kpHd'), r = d.getBoundingClientRect(), k = d.querySelector('.kp-hd-khung').getBoundingClientRect();
      return { mo: d.open, vua: r.left >= 0 && r.right <= innerWidth + 1, anh: k.width > 300 && k.top < innerHeight * 0.5, chu: Math.min(...[...d.querySelectorAll('.kp-hd-mo, .kp-hd-chu-thich li, .kp-hd-y li, button')].map((e) => parseFloat(getComputedStyle(e).fontSize))), ngang: d.scrollWidth - d.clientWidth }; });
    check('điện thoại: hộp hướng dẫn kín màn, ảnh ở nửa trên, chữ ≥ 14px, không tràn ngang', hdm.mo && hdm.vua && hdm.anh && hdm.chu >= 14 && hdm.ngang <= 0, hdm);
    await shot(p, 'kp-m-huong-dan.png');
    await p.keyboard.press('Escape');
    await den(p, 15);
    const kt = await p.evaluate(() => { const t = document.querySelector('.kp-c.is-on .kp-the'), r = t.getBoundingClientRect(); return { trong: r.top >= 0 && r.bottom <= innerHeight, cuon: t.scrollHeight > t.clientHeight ? getComputedStyle(t).overflowY : 'vua' }; });
    check('điện thoại: thẻ Tự kiểm tra nằm trong màn (dài thì cuộn trong thẻ)', kt.trong && (kt.cuon === 'vua' || kt.cuon === 'auto'), kt);
    await shot(p, 'kp-m.png');
    check('điện thoại: không lỗi JS', !p.errors.length, p.errors);
    await p.closeAll();
  }
}
