// Sự kiện trong năm ở trang chủ (js/season-core.js lich + js/arena/arena-entry.js): thẻ "Sắp tới · còn N ngày" trong dải
// Sân trường, tranh sân trang trí theo dịp, nền trang có họa tiết nhạt. Xem trước bằng ?ngay=YYYY-MM-DD hoặc ?canh=<sự kiện>.
// Kèm: khung "Xác minh trường" gọn (2 cột) — Sân trường + 4 ô dưới vẫn vừa 1 màn.
import { seed } from './_helpers.mjs';

export default async function ({ base, page, check, shot }) {
  const doc = (p) => p.evaluate(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
    const sk = document.querySelector('#lobbySan .ls-sk');
    const svg = document.querySelector('#lobbySan .ls-canh svg')?.outerHTML || '';
    return {
      id: sk?.dataset.sk || '', label: sk?.querySelector('.ls-sk-chu small')?.textContent || '', ten: sk?.querySelector('.ls-sk-chu b')?.textContent || '',
      dem: sk?.querySelector('.ls-sk-dem')?.textContent.replace(/\s+/g, ' ').trim() || '', nen: document.getElementById('lobby').dataset.skNen || '',
      bad: /NaN|undefined/.test(svg) || !document.querySelector('#lobbySan .ls-anh')?.naturalWidth, banner: (document.querySelector('#lobbySan .ls-anh')?.src.match(/sk-(\w+)-/) || [])[1] || '', // ảnh sân 3D đã treo băng rôn của dịp đó
      san: r(document.getElementById('lobbySan')), card: r(sk), canh: r(document.querySelector('#lobbySan .ls-canh')), di: r(document.querySelector('#lobbySan .ls-di')),
      chu: r(document.querySelector('#lobbySan .ls-chu')),
      small: sk ? [...sk.querySelectorAll('small, span, b')].filter((x) => x.offsetParent && parseFloat(getComputedStyle(x).fontSize) < 14 && x.textContent.trim()).map((x) => x.textContent) : [],
      scrollX: document.documentElement.scrollWidth > innerWidth, vh: innerHeight,
      extras: r(document.querySelector('.lobby-extras')), title: document.getElementById('lobbySan')?.title || '',
    };
  });
  const overlap = (a, b) => a && b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;

  // Hôm nay 16/12/2026: sắp Giáng sinh, còn 9 ngày
  const cases = [
    ['2026-12-16', 'light', 'giangsinh', 'Sắp tới', 'còn 9 ngày', 'tuyet', 'GIÁNG SINH AN LÀNH', 'su-kien-giang-sinh.png'],
    ['2026-12-29', 'dark', 'tetduong', 'Sắp tới', 'còn 3 ngày', 'sao', 'CHÀO NĂM 2027', 'su-kien-nam-moi.png'],
    ['2027-01-25', 'light', 'tet', 'Sắp tới', 'còn 12 ngày', 'hoa', 'CHÚC MỪNG NĂM MỚI', 'su-kien-tet.png'],
    ['2027-09-15', 'dark', 'trungthu', 'Hôm nay', 'Hôm nay', 'sao', 'VUI TẾT TRUNG THU', 'su-kien-trung-thu.png'],
    ['2027-11-15', 'light', 'nhagiao', 'Sắp tới', 'còn 5 ngày', 'tim', 'TRI ÂN THẦY CÔ', 'su-kien-20-11.png'],
    ['2027-05-28', 'light', 'thieunhi', 'Sắp tới', 'còn 4 ngày', 'bong', 'VUI TẾT THIẾU NHI', ''],
    ['2027-07-10', 'light', 'he', 'Đang diễn ra', '', 'bong', '', ''],
    ['2026-10-01', 'light', 'phunuvn', 'Sự kiện tiếp theo', 'còn 19 ngày', '', '', 'su-kien-ngoai-dip.png'],
  ];
  const p = await page({ width: 1528, height: 697 });
  for (const [ngay, theme, id, label, dem, nen, banner, name] of cases) {
    await seed(p, base, { eduquiz_theme: theme });
    await p.goto(base + 'index.html?ngay=' + ngay, { waitUntil: 'networkidle0' });
    await p.waitForSelector('#lobbySan');
    const s = await doc(p);
    check(`${ngay}: thẻ ${id} "${label}" ${dem || '(không đếm)'}, nền ${nen || 'thường'}, băng rôn ${banner || '—'}`,
      s.id === id && s.label === label && s.dem === dem && s.nen === nen && s.banner === (banner ? id : '') && !s.bad && s.title.includes(s.ten), s);
    check(`${ngay} 1528px: thẻ sự kiện nằm gọn trong dải, không đè tranh / chữ "Sân trường" / nút "Vào sân"; chữ ≥14px; 4 ô dưới vừa màn`,
      s.card && s.card.l >= s.san.l && s.card.r <= s.san.r && !overlap(s.card, s.canh) && !overlap(s.card, s.di) && !overlap(s.card, s.chu)
        && s.canh.h > 40 && !s.small.length && !s.scrollX && s.extras.b <= s.vh + 1, s);
    if (name) await shot(p, name);
  }

  // Hạt rơi: tuyết Giáng sinh trong tranh + sau nền trang (dưới các khung, không bắt chuột); bớt chữ thừa
  await seed(p, base, { eduquiz_theme: 'dark' });
  await p.goto(base + 'index.html?ngay=2026-12-16', { waitUntil: 'networkidle0' });
  await p.waitForSelector('#lobbySan .roi-tranh');
  const fx = await p.evaluate(() => {
    const nen = document.querySelector('#lobby > .roi-nen'), tr = document.querySelector('#lobbySan .roi-tranh');
    const box = document.querySelector('.lobby-col-2').getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + 30);
    const run = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.roi-lop')).length;
    return { nen: nen?.className, tr: tr?.className, nNen: nen?.children.length, nTr: tr?.children.length, z: nen && getComputedStyle(nen).zIndex,
      pe: nen && getComputedStyle(nen).pointerEvents, hitRoi: !!hit?.closest('.roi-lop'), run,
      sideHint: /Chọn họ tên để xem/.test(document.getElementById('lobbyMe')?.innerText || ''), loi: !!document.querySelector('.ls-sk-chu > span'),
      chuW: document.querySelector('#lobbySan .ls-chu').getBoundingClientRect().width, chuTxt: document.querySelector('#lobbySan .ls-chu').textContent };
  });
  check('Giáng sinh: tuyết rơi trong tranh + sau nền trang (đang chạy), nằm dưới các khung, không bắt chuột',
    /roi-tuyet/.test(fx.nen) && /roi-tuyet/.test(fx.tr) && /is-chay/.test(fx.nen) && fx.nNen >= 20 && fx.nTr >= 12 && fx.z === '-1' && fx.pe === 'none' && !fx.hitRoi && fx.run > 20, fx);
  check('Bớt chữ: không dòng "Chọn họ tên để xem kết quả", thẻ sự kiện không có câu nhắc dài, chữ "Sân trường" chỉ còn cho trình đọc màn hình',
    !fx.sideHint && !fx.loi && fx.chuW <= 1 && fx.chuTxt === 'Sân trường', fx);
  // Hết giờ (máy để yên) → dừng; em rê chuột → rơi tiếp
  const thuc = await p.evaluate(async () => {
    document.querySelectorAll('.roi-lop').forEach((l) => l.classList.remove('is-chay'));
    await new Promise((r) => setTimeout(r, 50));
    const dung = document.getAnimations().filter((a) => a instanceof CSSAnimation && a.playState === 'running' && a.effect?.target?.closest?.('.roi-lop')).length; // bỏ qua lúc mờ dần (transition)
    document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 50));
    return { dung, lai: [...document.querySelectorAll('.roi-lop')].every((l) => l.classList.contains('is-chay')) };
  });
  check('Máy để yên thì hạt dừng hẳn (0 chuyển động); rê chuột thì rơi tiếp', thuc.dung === 0 && thuc.lai, thuc);
  await p.mouse.move(700, 120);
  await new Promise((r) => setTimeout(r, 1500));
  await shot(p, 'su-kien-tuyet-roi.png');
  const kinds = [];
  for (const [q, tranh, nen] of [['?ngay=2027-01-25', 'dao', 'dao'], ['?ngay=2027-09-15', 'la', 'la'], ['?ngay=2026-10-01', 'la', 'la'], ['?ngay=2027-07-10', 'phuong', 'phuong'],
    ['?ngay=2027-05-28', 'giay', 'giay'], ['?ngay=2027-04-28', 'co', 'co'], ['?canh=xuan,mua,khong&ngay=2027-03-15', 'mua', '']]) {
    await p.goto(base + 'index.html' + q, { waitUntil: 'networkidle0' });
    await p.waitForSelector('#lobbySan');
    const k = await p.evaluate(() => ({ tr: (document.querySelector('#lobbySan .roi-tranh')?.className.match(/roi-(tuyet|dao|la|phuong|canh|giay|co|mua)\b/) || [])[1] || '',
      nen: (document.querySelector('#lobby > .roi-nen')?.className.match(/roi-(tuyet|dao|la|phuong|canh|giay|co|mua)\b/) || [])[1] || '' }));
    if (k.tr !== tranh || k.nen !== nen) kinds.push({ q, k, tranh, nen });
  }
  check('Hạt theo dịp: cánh đào Tết, lá Trung thu / mùa thu, cánh phượng hè, giấy màu 1/6, cờ 30/4; ngày mưa: mưa trong tranh, nền không mưa', !kinds.length, kinds);
  {
    const q = await page({ width: 1280, height: 720 });
    await q.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await seed(q, base, { eduquiz_theme: 'light' });
    await q.goto(base + 'index.html?ngay=2026-12-16', { waitUntil: 'networkidle0' });
    await q.waitForSelector('#lobbySan');
    const rm = await q.evaluate(() => [...document.querySelectorAll('.roi-lop')].map((l) => getComputedStyle(l).display));
    check('Máy bật "giảm chuyển động": không có hạt rơi', rm.length && rm.every((d) => d === 'none'), rm);
  }

  // Mọi sự kiện trong năm vẽ được (?canh=<id>), buổi tối cũng vậy
  const all = ['tetduong', 'tet', 'phunu', 'doan', 'thongnhat', 'bacho', 'thieunhi', 'quockhanh', 'khaigiang', 'trungthu', 'phunuvn', 'nhagiao', 'giangsinh', 'he'];
  const bad = [];
  for (const id of all) for (const buoi of ['sang', 'toi']) {
    await p.goto(base + `index.html?canh=${id},${buoi}`, { waitUntil: 'networkidle0' });
    await p.waitForSelector('#lobbySan');
    const s = await doc(p);
    if (s.id !== id || s.bad || overlap(s.card, s.di) || overlap(s.card, s.canh)) bad.push({ id, buoi, s });
  }
  check('14 sự kiện × sáng/tối: tranh vẽ đủ (không NaN), thẻ đúng sự kiện, không đè', !bad.length, bad.slice(0, 2));
  await p.goto(base + 'index.html?canh=giangsinh,toi', { waitUntil: 'networkidle0' });
  await shot(p, 'su-kien-giang-sinh-dem.png');

  // Màn khác: 1920×888 (ảnh thầy gửi), 1280×720, điện thoại 360
  for (const [w, h, name] of [[1920, 888, 'su-kien-1920.png'], [1280, 720, ''], [1100, 800, ''], [768, 1024, ''], [360, 740, 'su-kien-dt.png']]) {
    const q = await page({ width: w, height: h });
    await seed(q, base, { eduquiz_theme: 'light' });
    await q.goto(base + 'index.html?ngay=2026-12-16', { waitUntil: 'networkidle0' });
    await q.waitForSelector('#lobbySan');
    const s = await doc(q);
    check(`${w}×${h}: thẻ Giáng sinh hiện đủ, không tràn ngang, không đè tranh/nút, chữ ≥14px`,
      s.id === 'giangsinh' && s.card.w > 150 && s.card.r <= w && !s.scrollX && !overlap(s.card, s.canh) && !overlap(s.card, s.di) && !s.small.length, s);
    if (name) await shot(q, name);
  }

  // Khung "Xác minh trường" (chưa có mã): gọn, Sân trường + 4 ô vẫn vừa 1 màn (trước đây 4 ô bị đẩy khỏi màn 1920×888)
  for (const [w, h, theme, name] of [[1920, 888, 'dark', 'su-kien-cong-1920.png'], [1528, 697, 'light', 'su-kien-cong.png']]) {
    const q = await page({ width: w, height: h });
    await seed(q, base, { eduquiz_theme: theme, eduquiz_school_code_v1: null });
    await q.goto(base + 'index.html?ngay=2026-12-16', { waitUntil: 'networkidle0' });
    await q.waitForSelector('#lobbySan');
    const g = await q.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { gate: !document.getElementById('codeGate').hidden, gateH: r('#codeGate').height, extrasB: r('.lobby-extras').bottom, vh: innerHeight,
        canhH: r('#lobbySan .ls-canh').height, sanH: r('#lobbySan').height, canhW: r('#lobbySan .ls-canh').width, sanW: r('#lobbySan').width, form: r('.gate-form').left > r('.gate-intro').right - 1 };
    });
    check(`${w}×${h} chưa có mã: khung xác minh 1 hàng gọn (≤ 170px); tranh Sân trường lấp gần hết dải (cao ≥ 80%, rộng ≥ 60%; trời kéo dài lên trên); 4 ô dưới vừa màn`,
      g.gate && g.form && g.gateH <= 170 && g.canhH >= g.sanH * .8 && g.canhW >= g.sanW * .6 && g.extrasB <= g.vh + 1, g);
    await shot(q, name);
  }
}
