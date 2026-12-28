// Chạy thử "mã trường" (index.html?ma-truong): không tải danh sách cả hệ thống; nhập mã trường → chỉ hiện lớp + tên
// của đúng trường đó; mã sai báo lỗi; mở lại trang vẫn nhớ trường. Apps Script giả (không gọi mạng).
import { seed } from './_helpers.mjs';

const FAKE = () => {
  window.__calls = [];
  window.EduAppsScript = Object.assign({}, window.EduAppsScript, { call: async (a, body) => {
    window.__calls.push([a, body && body.code]);
    if (a === 'rosterBySchoolCode' && body.code === 'K7P2QX') return { school: 'TH Phong Phú 2', classes: { '4A6': ['Nguyễn An', 'Trần Bình'], '5A1': ['Lê Chi'] } };
    if (a === 'rosterBySchoolCode' && body.code === 'BGSC34') return { school: 'TH Ba Khối', classes: Object.fromEntries([3, 4, 5].flatMap((k) => [1, 2, 3].map((i) => [`${k}A${i}`, ['Ngô Tâm', 'Hồ Phúc']]))) };
    if (a === 'rosterBySchoolCode') throw Object.assign(new Error('Không tìm thấy trường với mã này.'), { code: 'not-found' });
    throw new Error('không có');
  } });
};

export default async function ({ base, page, check, shot, sleep }) {
  const p = await page({ width: 1528, height: 697 });
  await seed(p, base, { eduquiz_theme: 'light', eduquiz_school_code_v1: null });
  const json = [];
  p.on('request', (r) => { if (/students-active\.json/.test(r.url())) json.push(r.url()); });
  await p.goto(base + 'index.html?ma-truong', { waitUntil: 'networkidle0' });
  await p.evaluate(FAKE);
  await sleep(300);

  const st = () => p.evaluate(() => {
    const opts = (id) => [...document.getElementById(id).options].map((o) => o.value).filter(Boolean);
    return {
      group: !document.getElementById('codeGate').hidden,
      label: document.getElementById('classCodeLabel').textContent,
      status: document.getElementById('classCodeStatus').textContent,
      schools: opts('studentSchool'), school: document.getElementById('studentSchool').value,
      classes: opts('studentClass'), schoolOff: document.getElementById('studentSchool').disabled,
      calls: window.__calls,
      gate: !document.getElementById('codeGate').hidden,
      gateText: document.getElementById('codeGate').innerText,
      cols: ['.lobby-col-1', '.lobby-col-2', '.lobby-col-3'].map((s) => getComputedStyle(document.querySelector(s)).display !== 'none'),
      summary: document.getElementById('classCodeSummary')?.innerText || '',
    };
  });
  const a = await st();
  check('Mã trường: hiện ô "Mã trường", chưa có trường/lớp/tên nào, không tải file danh sách công khai',
    a.group && a.label === 'Mã trường' && a.schoolOff && !a.schools.length && !json.length, { a, json });
  check('Chưa có mã: chỉ hiện khung "Xác minh trường" (không có chữ "thầy cô phát"), ẩn cả 3 bước trường/lớp/tên, chọn bài, bắt đầu',
    a.gate && /Xác minh trường/.test(a.gateText) && !/thầy cô phát/.test(a.gateText) && a.cols.join() === 'false,false,false', a);
  await shot(p, 'ma-truong-khoa.png');

  const slots = () => p.evaluate(() => ({
    chars: [...document.querySelectorAll('#codeGateCode .gate-slots span')].map((s) => s.textContent).join(''),
    filled: document.querySelectorAll('#codeGateCode .gate-slots span.is-filled').length,
    cur: [...document.querySelectorAll('#codeGateCode .gate-slots span')].findIndex((s) => s.classList.contains('is-cur')),
    bad: document.getElementById('codeGateCode').classList.contains('is-bad'),
    gateTxt: document.getElementById('codeGate').innerText,
  }));
  await p.click('#classCode');
  await p.type('#classCode', 'zz-z');
  const s1 = await slots();
  check('6 ô mã: gõ tới đâu hiện chữ in hoa tới đó (bỏ dấu gạch), ô kế tiếp đang chờ gõ; khung gọn: không dải bước, không dòng giải thích',
    s1.chars === 'ZZZ' && s1.filled === 3 && s1.cur === 3 && !/Em là ai|Chọn bài|Nhập mã trường để hiện/.test(s1.gateTxt), s1);
  await p.type('#classCode', 'zzz');
  await sleep(300);
  const b = await st();
  const s2 = await slots();
  check('Mã trường: mã sai → báo không tìm thấy, vẫn không hiện danh sách', /Không tìm thấy trường/.test(b.status) && !b.schools.length, b);
  check('Mã sai: các ô viền đỏ, rung nhẹ', s2.bad && s2.chars === 'ZZZZZZ', s2);
  await shot(p, 'ma-truong-sai.png');

  await p.click('#classCode', { clickCount: 3 });
  await p.type('#classCode', 'k7p2qx');
  await sleep(300);
  const c = await st();
  check('Mã trường: mã đúng → chỉ trường đó, đủ lớp, đã chọn sẵn trường',
    c.schools.join() === 'TH Phong Phú 2' && c.school === 'TH Phong Phú 2' && c.classes.join() === '4A6,5A1' && /2 lớp, 3 học sinh/.test(c.status), c);
  check('Mã đúng: khung xác minh đóng, hiện 3 bước; bước 1 ghi gọn tên trường + "Đã xác minh" (không in mã lên màn hình chung), nút Đổi mã',
    !c.gate && c.cols.join() === 'true,true,true' && /TH Phong Phú 2/.test(c.summary) && !/K7P2QX/.test(c.summary) && /Đã xác minh mã trường/.test(c.summary) && /Đổi mã/.test(c.summary), c);
  const hi = await p.evaluate(() => document.getElementById('classCodeSummary').classList.contains('is-welcome'));
  check('Mã đúng: dòng trường sáng xanh lá kèm dấu ✓ (vừa vào cổng)', hi, hi);
  await shot(p, 'ma-truong-da-xac-minh.png');
  await p.select('#studentClass', '4A6');
  const names = await p.evaluate(() => [...document.getElementById('studentName').options].map((o) => o.value).filter(Boolean));
  check('Mã trường: chọn lớp → đúng tên của lớp', names.join() === 'Nguyễn An,Trần Bình', names);
  await shot(p, 'ma-truong.png');

  // Đổi mã: mở lại khung xác minh, có nút quay lại trường đang dùng
  await p.evaluate(() => document.querySelector('#classCodeSummary .code-change').click());
  const ch = await st();
  const back = await p.evaluate(() => !document.getElementById('codeGateBack').hidden);
  await p.evaluate(() => document.getElementById('codeGateBack').click());
  const bk = await st();
  check('Đổi mã: mở lại khung xác minh (có nút quay lại); quay lại giữ nguyên trường', ch.gate && back && !bk.gate && bk.school === 'TH Phong Phú 2', { ch: ch.gate, back, bk: bk.gate });

  await p.reload({ waitUntil: 'networkidle0' });
  await p.evaluate(FAKE);
  await sleep(300);
  const d = await st();
  check('Mã trường: mở lại trang → nhớ trường trên máy, không gọi máy chủ lại', d.school === 'TH Phong Phú 2' && d.classes.length === 2 && !d.calls.length && !json.length, d);

  // Link giáo viên chép ở Trang giáo viên: index.html?ma-truong=K7P2QX → máy mới mở là thấy trường, không phải gõ mã
  const p2 = await page({ width: 1528, height: 697 });
  await seed(p2, base, { eduquiz_theme: 'dark', eduquiz_school_code_v1: null });
  await p2.evaluateOnNewDocument(`(${FAKE})(); const f = window.EduAppsScript;
    Object.defineProperty(window, 'EduAppsScript', { configurable: true, get: () => f, set: (v) => { Object.keys(v || {}).forEach((k) => { if (k !== 'call') f[k] = v[k]; }); } });`);
  await p2.goto(base + 'index.html?ma-truong=k7p2qx', { waitUntil: 'networkidle0' });
  await sleep(300);
  const l = await p2.evaluate(() => ({ code: document.getElementById('classCode').value, school: document.getElementById('studentSchool').value,
    status: document.getElementById('classCodeStatus').textContent, calls: window.__calls }));
  check('Link có sẵn mã: tự điền mã, mở đúng trường (1 lượt hỏi máy chủ)', l.code === 'K7P2QX' && l.school === 'TH Phong Phú 2' && /2 lớp, 3 học sinh/.test(l.status) && l.calls.length === 1, l);
  await shot(p2, 'ma-truong-link.png');

  // Không có ?ma-truong: mặc định vẫn bắt nhập mã (roster.mode = 'school-code'); file công khai không còn tên
  const p3 = await page({ width: 1528, height: 697 });
  await seed(p3, base, { eduquiz_theme: 'light', eduquiz_school_code_v1: null });
  await p3.goto(base + 'index.html', { waitUntil: 'networkidle0' });
  const e = await p3.evaluate(async () => ({ code: !document.getElementById('codeGate').hidden, locked: getComputedStyle(document.querySelector('.lobby-col-2')).display === 'none',
    pub: (await (await fetch('data/roster/students-active.json')).json()).students.length }));
  check('Trang chủ mặc định: bắt xác minh mã trường, ẩn chọn bài; file danh sách công khai rỗng', e.code && e.locked && e.pub === 0, e);

  // Khung xác minh: nền tối + điện thoại 360px — 6 ô vừa 1 hàng, chữ ≥14px, không tràn ngang
  for (const [w, h, theme, name] of [[1528, 697, 'dark', 'ma-truong-khoa-toi.png'], [360, 740, 'light', 'ma-truong-khoa-dt.png']]) {
    const q = await page({ width: w, height: h });
    await seed(q, base, { eduquiz_theme: theme, eduquiz_school_code_v1: null });
    await q.goto(base + 'index.html', { waitUntil: 'networkidle0' });
    await q.click('#classCode');
    await q.type('#classCode', 'ab');
    const m = await q.evaluate(() => {
      const sp = [...document.querySelectorAll('#codeGateCode .gate-slots span')];
      const r = sp.map((s) => s.getBoundingClientRect());
      const small = [...document.querySelectorAll('#codeGate .gate-title, #codeGate .gate-go')]
        .filter((x) => parseFloat(getComputedStyle(x).fontSize) < 14).map((x) => x.className);
      return { oneRow: sp.every((x) => x.offsetTop === sp[0].offsetTop), /* offsetTop: hồng tâm đung đưa (transform) không tính là lệch hàng */ right: Math.max(...r.map((x) => x.right)), vw: innerWidth,
        scrollX: document.documentElement.scrollWidth > innerWidth, small };
    });
    check(`Khung xác minh ${w}px ${theme}: 6 ô trên 1 hàng, không tràn ngang, chữ ≥14px`, m.oneRow && m.right <= m.vw && !m.scrollX && !m.small.length, m);
    await shot(q, name);
  }

  // ── Cổng ná bắn (js/lobby-slingshot.js, 25/12/2026): chưa xác minh thì phủ cả trang; bắn chữ vào 6 ô; đúng mã → chọn Lớp, Tên
  //    trong hộp "Xác minh thành công"; mở lại trang không phải nhập lại (0 lượt hỏi máy chủ) ──
  {
    const q = await page({ width: 1366, height: 768 });
    await seed(q, base, { eduquiz_theme: 'light', eduquiz_school_code_v1: null });
    await q.goto(base + 'index.html', { waitUntil: 'networkidle0' });
    await q.evaluate(FAKE);
    await sleep(300);
    const g = await q.evaluate(() => { const e = document.getElementById('codeGate'), r = e.getBoundingClientRect(), mid = document.elementFromPoint(innerWidth / 2, innerHeight - 30);
      return { fixed: getComputedStyle(e).position === 'fixed', phu: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, trong: e.contains(mid),
        keys: [...document.querySelectorAll('.ss-key')].map((k) => k.textContent).join(''), ball: !!document.getElementById('ssBall'), gv: !!e.querySelector('a[href="login.html"]') }; });
    check('Cổng ná bắn: chưa có mã thì phủ cả trang (không bấm được gì phía sau), có ná, 32 chữ không có I O 0 1, có lối thầy cô đăng nhập',
      g.fixed && g.phu && g.trong && g.keys === 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' && g.ball && g.gv, g);
    // 28/12/2026: robot Ram đứng trên mái trường, bảng treo 3 bước — không đè thẻ mã, bàn phím, không ra ngoài màn
    await q.waitForSelector('.ss-ram > .ram.is-song', { timeout: 8000 }).catch(() => {});
    const ram = await q.evaluate(() => { const h = (s) => document.querySelector(s)?.getBoundingClientRect(), de = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const loi = h('.ss-loi'), bang = h('.ss-bang ol'), the = h('#codeGate .gate-box .gate-title')?.width ? h('.ss-full #codeGate .gate-title') : null, o = [...document.querySelectorAll('#codeGateCode .gate-slots span')].map((s) => s.getBoundingClientRect()), phim = [...document.querySelectorAll('.ss-key')].map((s) => s.getBoundingClientRect());
      return { song: !!document.querySelector('.ss-ram > .ram.is-song'), trong: [loi, bang].every((r) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight), de: [loi, bang].some((r) => [...o, ...phim, ...(the ? [the] : [])].some((x) => de(r, x))), tren: h('.ss-ram > .ram').top >= loi.bottom - 40,
        fs: Math.min(...[...document.querySelectorAll('.ss-loi b, .ss-loi p, .ss-loi button, .ss-bang li, .ss-bang small')].map((e) => parseFloat(getComputedStyle(e).fontSize))), chu: document.querySelector('.ss-bang small').textContent }; });
    check('Cổng: robot Ram đứng dưới bong bóng lời, bảng 3 bước bên phải; nằm trong màn, không đè ô mã và bàn phím, chữ ≥14px', ram.song && ram.trong && !ram.de && ram.tren && ram.fs >= 14 && /0 trên 6/.test(ram.chu), ram);
    await q.evaluate(() => { [...document.querySelectorAll('.ss-loi button')].find((b) => /Nhập mã thế nào/.test(b.textContent)).click(); });
    const dong = await q.evaluate(() => new Promise((ok) => { const e = document.querySelector('.ss-ram > .ram'), k = new Set(), t0 = performance.now(); const f = () => { k.add(e.style.backgroundPosition); if (performance.now() - t0 < 900) requestAnimationFrame(f); else ok({ khung: k.size, loi: document.querySelector('.ss-loi [aria-live]').innerText }); }; f(); }));
    check('Hỏi Ram ở cổng "Nhập mã thế nào?": Ram cử động (đổi khung hình) và trả lời cách nhập, không dùng chữ "bắn"', dong.khung >= 4 && /[Bb]ấm vào từng chữ/.test(dong.loi) && !/bắn/i.test(dong.loi), dong);
    await shot(q, 'ma-truong-na.png');
    // kéo viên đạn rồi thả: bắn đúng chữ đang nhắm vào ô đầu
    const bb = await (await q.$('#ssBall')).boundingBox();
    await q.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await q.mouse.down();
    await q.mouse.move(bb.x + bb.width / 2 + 30, bb.y + bb.height / 2 + 40, { steps: 6 });
    const nham = await q.evaluate(() => document.querySelector('.ss-key.is-aim').textContent);
    await q.mouse.up();
    const ban = await q.waitForFunction(() => document.getElementById('classCode').value, { timeout: 3000 }).then((h) => h.jsonValue(), () => '');
    check('Kéo viên đạn để nhắm, thả tay → chữ đang nhắm bay vào ô mã đầu tiên', ban === nham && ban.length === 1, { nham, ban });
    await q.evaluate(() => document.getElementById('ssDel').click());
    const xoa = await q.evaluate(() => document.getElementById('classCode').value);
    const bam = async (ma) => { for (const c of ma) await q.evaluate((c) => [...document.querySelectorAll('.ss-key')].find((k) => k.textContent === c).click(), c); }; /* chạm liên tiếp như em bấm nhanh: các phát xếp hàng */
    await bam('ZZZZZZ');
    const sai = await q.waitForFunction(() => /nhập lại từ đầu/.test(document.getElementById('classCodeStatus').textContent), { timeout: 6000 }).then(() => q.evaluate(() => ({ code: document.getElementById('classCode').value, full: document.body.classList.contains('ss-full') })), () => null);
    await sleep(150);
    const ramSai = await q.evaluate(() => document.querySelector('.ss-loi [aria-live]').innerText);
    check('Sai mã: Ram giữ câu báo sai sau khi cổng xoá 6 ô, không quay lại lời chào', !/Chào em/.test(ramSai) && /sai|chưa đúng|xem lại/i.test(ramSai), ramSai);
    check('Nút Xoá chữ cuối; sai mã → báo "nhập lại từ đầu", xoá 6 ô, cổng vẫn khoá', xoa === '' && sai && sai.code === '' && sai.full, { xoa, sai });
    await bam('K7P2QX');
    const ok = await q.waitForFunction(() => document.querySelector('.ss-ok'), { timeout: 8000 }).then(() => q.evaluate(() => ({ t: document.querySelector('.ss-ok h2').textContent, lop: [...document.querySelectorAll('.ss-ok [data-c]')].map((b) => b.textContent).join(), full: document.body.classList.contains('ss-full'), go: !document.querySelector('.ss-ok [data-go]'), buoc: [...document.querySelectorAll('.ss-ok .ss-step')].map((b) => b.querySelector('span').childNodes[0].textContent.trim()).join('|'), khoi: !!document.querySelector('.ss-ok [data-k]') })), () => null);
    check('Bắn đúng mã → cổng mở, hộp "Xác minh thành công": thanh bước Lớp › Tên (ít lớp thì bỏ bước Khối), bia lớp 4A6, 5A1, chưa có nút Vào hệ thống', ok && ok.t === 'Xác minh thành công' && ok.lop === '4A6,5A1' && !ok.full && ok.go && ok.buoc === 'Lớp|Tên' && !ok.khoi, ok);
    await q.evaluate(() => document.querySelector('.ss-ok [data-c="4A6"]').click());
    const trung = await q.evaluate(() => !!document.querySelector('.ss-ok [data-c="4A6"].is-trung'));
    await q.waitForSelector('.ss-ok [data-n]', { timeout: 3000 }).catch(() => {});
    const ten = await q.evaluate(() => ({ ds: [...document.querySelectorAll('.ss-ok [data-n]')].map((b) => b.dataset.n).join(), xong: [...document.querySelectorAll('.ss-ok .ss-step.is-done')].map((b) => b.textContent.trim()).join('|') }));
    check('Bấm bia lớp 4A6 → "trúng bia" rồi sang bước Tên (thẻ tên lớp 4A6), thanh bước ghi Lớp 4A6', trung && ten.ds === 'Nguyễn An,Trần Bình' && /Lớp\s*4A6/.test(ten.xong), { trung, ten });
    await q.evaluate(() => document.querySelector('.ss-ok [data-n="Trần Bình"]').click());
    const chao = await q.evaluate(() => ({ t: document.querySelector('.ss-ok .ss-chao-t')?.textContent, go: !!document.querySelector('.ss-ok [data-go]'), back: !!document.querySelector('.ss-ok .ss-ok-nut [data-back="ten"]') }));
    check('Chọn tên → "Chào Bình!" + nút Vào hệ thống + "Không phải em"', chao.t === 'Chào Bình!' && chao.go && chao.back, chao);
    // bấm "Lớp" trên thanh bước → quay lại chọn lớp; chọn lại như cũ
    await q.evaluate(() => document.querySelector('.ss-ok .ss-step[data-back="lop"]').click());
    const lai1 = await q.evaluate(() => !!document.querySelector('.ss-ok [data-c="5A1"]') && !document.querySelector('.ss-ok [data-n]'));
    check('Thanh bước bấm được: bấm Lớp → quay lại chọn lớp', lai1);
    await q.evaluate(() => document.querySelector('.ss-ok [data-c="4A6"]').click());
    await q.waitForSelector('.ss-ok [data-n="Trần Bình"]', { timeout: 3000 }).catch(() => {});
    await q.evaluate(() => document.querySelector('.ss-ok [data-n="Trần Bình"]').click());
    await shot(q, 'ma-truong-na-ok.png');
    await q.evaluate(() => document.querySelector('.ss-ok [data-go]').click());
    const vao = await q.evaluate(() => ({ hop: !!document.querySelector('.ss-ok'), c: document.getElementById('studentClass').value, n: document.getElementById('studentName').value, chao: document.getElementById('meCard')?.innerText || '', oChon: !!document.getElementById('studentName').closest('.form-group').offsetParent }));
    check('Vào hệ thống → bước 1 gọn thành 1 thẻ "Trần Bình · Lớp 4A6 · trường", ẩn các ô chọn', !vao.hop && vao.c === '4A6' && vao.n === 'Trần Bình' && /Trần Bình/.test(vao.chao) && /Lớp 4A6 · TH Phong Phú 2/.test(vao.chao) && !vao.oChon, vao);
    await q.reload({ waitUntil: 'networkidle0' });
    await q.evaluate(FAKE);
    await sleep(400);
    const lai = await q.evaluate(() => ({ full: document.body.classList.contains('ss-full'), c: document.getElementById('studentClass').value, n: document.getElementById('studentName').value, chao: !document.getElementById('meCard')?.hidden, calls: window.__calls.length }));
    check('Mở lại trang: không còn cổng, tự chọn sẵn lớp và tên, không hỏi máy chủ lần nào', !lai.full && lai.c === '4A6' && lai.n === 'Trần Bình' && lai.chao && lai.calls === 0, lai);
    await q.evaluate(() => document.querySelector('#meCard .code-change').click());
    const khac = await q.evaluate(() => ({ n: document.getElementById('studentName').value, me: localStorage.getItem('eduquiz_me_v1'), chao: !document.getElementById('meCard') || document.getElementById('meCard').hidden, oChon: !!document.getElementById('studentClass').closest('.form-group').offsetParent }));
    check('Bấm "Không phải em" → bỏ tên đã nhớ, em tự chọn lại', khac.n === '' && khac.me === null && khac.chao && khac.oChon, khac);
    check('Cổng ná bắn: không lỗi JS', !q.errors.length, q.errors);
  }
  // Trường nhiều lớp (3 khối × 3 lớp): bước Khối trước — thẻ to mỗi khối một màu, bấm Khối 4 thì chỉ còn bia lớp khối 4
  {
    const q = await page({ width: 1366, height: 768 });
    await seed(q, base, { eduquiz_theme: 'dark', eduquiz_school_code_v1: null });
    await q.goto(base + 'index.html', { waitUntil: 'networkidle0' });
    await q.evaluate(FAKE);
    await q.evaluate(() => { const i = document.getElementById('classCode'); i.value = 'BGSC34'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await q.waitForSelector('.ss-ok [data-k]', { timeout: 8000 }).catch(() => {});
    const k = await q.evaluate(() => ({ k: [...document.querySelectorAll('.ss-ok [data-k]')].map((b) => b.dataset.k).join(), mau: new Set([...document.querySelectorAll('.ss-ok [data-k]')].map((b) => getComputedStyle(b).backgroundColor)).size,
      buoc: [...document.querySelectorAll('.ss-ok .ss-step')].map((b) => b.querySelector('span').childNodes[0].textContent.trim()).join('|'), chu: Math.min(...[...document.querySelectorAll('.ss-ok [data-k] span, .ss-ok [data-k] small')].map((e) => parseFloat(getComputedStyle(e).fontSize))) }));
    await shot(q, 'ma-truong-khoi.png');
    await q.evaluate(() => document.querySelector('.ss-ok [data-k="4"]').click());
    const l = await q.evaluate(() => [...document.querySelectorAll('.ss-ok [data-c]')].map((b) => b.dataset.c).join());
    check('Trường 9 lớp: bước Khối (3 thẻ, 3 màu, chữ ≥14px) › Lớp › Tên; bấm Khối 4 → chỉ bia 4A1, 4A2, 4A3', k.k === '3,4,5' && k.mau === 3 && k.buoc === 'Khối|Lớp|Tên' && k.chu >= 14 && l === '4A1,4A2,4A3', { k, l });
    check('Hộp 3 bước: không lỗi JS', !q.errors.length, q.errors);
  }
  for (const [w, h, theme] of [[360, 740, 'light'], [1528, 697, 'dark']]) {
    const q = await page({ width: w, height: h });
    await seed(q, base, { eduquiz_theme: theme, eduquiz_school_code_v1: null });
    await q.goto(base + 'index.html', { waitUntil: 'networkidle0' });
    const m = await q.evaluate(() => { const ks = [...document.querySelectorAll('.ss-key')], r = ks.map((k) => k.getBoundingClientRect());
      return { co: Math.min(...ks.map((k) => parseFloat(getComputedStyle(k).fontSize))), right: Math.max(...r.map((x) => x.right)), vw: innerWidth, w: Math.min(...r.map((x) => x.width)),
        tran: document.getElementById('codeGate').scrollWidth > innerWidth }; });
    check(`Cổng ná bắn ${w}px ${theme}: chữ trên hàng bắn ≥14px, nút ≥36px, không tràn ngang`, m.co >= 14 && m.w >= 36 && m.right <= m.vw && !m.tran, m);
    await shot(q, `ma-truong-na-${w}-${theme}.png`);
  }

  // Máy bật giảm chuyển động: Ram là ảnh đứng yên, không tải tấm 60 khung. Điện thoại: ẩn Ram và bảng ở cổng, không tải ảnh lớn khi chưa cần
  {
    const q = await page({ width: 1366, height: 768 }), anh = [];
    await q.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    q.on('request', (r) => { if (/ram\.webp/.test(r.url())) anh.push(r.url()); });
    await seed(q, base, { eduquiz_theme: 'light', eduquiz_school_code_v1: null });
    await q.goto(base + 'index.html', { waitUntil: 'networkidle0' });
    await sleep(600);
    const y = await q.evaluate(() => ({ co: !!document.querySelector('.ss-ram > .ram'), song: !!document.querySelector('.ram.is-song') }));
    check('Giảm chuyển động: Ram đứng yên, không tải ảnh động', y.co && !y.song && !anh.length, { y, anh });
  }

  // ── Chuột 3D (js/lobby-chuot3d.js): ?3d=0 (như máy không có card hình) giữ ảnh phẳng, không nạp three.js; ?3d=1 ép bật ──
  {
    const q = await page({ width: 1528, height: 697 });
    await seed(q, base, { eduquiz_theme: 'light', eduquiz_school_code_v1: null });
    await q.goto(base + 'index.html?3d=0', { waitUntil: 'networkidle0' });
    const phang = await q.evaluate(() => ({ cv: !!document.querySelector('.ss-3d-cv'), three: !!window.THREE }));
    await q.goto(base + 'index.html?3d=1', { waitUntil: 'networkidle0' });
    await q.evaluate(FAKE);
    const co = await q.waitForSelector('.ss-aim.ss-3d', { timeout: 8000 }).then(() => true, () => false);
    await q.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))); /* khối vừa đổi zoom: phím được đặt lại ở khung kế tiếp */
    const vt = await q.evaluate(() => { const b = document.getElementById('ssBall').getBoundingClientRect(), a = document.querySelector('.ss-aim').getBoundingClientRect(), img = getComputedStyle(document.querySelector('.ss-sling')).visibility;
      return { trong: b.left >= a.left - 40 && b.right <= a.right + 40 && b.top >= a.top - 40 && b.bottom <= a.top + a.height * .5, img, a: [a.left, a.top, a.width, a.height].map(Math.round), b: [b.left, b.top, b.width].map(Math.round), st: document.getElementById('ssBall').style.cssText, cv: (() => { const c = document.querySelector('.ss-3d-cv'); if (!c) return null; const r = c.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); })(), z: document.querySelector('#codeGate .gate-box').style.zoom, cls: document.getElementById('ssBall').className, ok: !!document.querySelector('.ss-ok') }; });
    const bb = await (await q.$('#ssBall')).boundingBox();
    await q.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await q.mouse.down();
    await q.mouse.move(bb.x + bb.width / 2 - 30, bb.y + bb.height / 2 + 50, { steps: 6 });
    const nham = await q.evaluate(() => document.querySelector('.ss-key.is-aim').textContent);
    await q.mouse.up();
    const ban = await q.waitForFunction(() => document.getElementById('classCode').value, { timeout: 3000 }).then((h) => h.jsonValue(), () => '');
    check('?3d=0 (máy không có card hình): không nạp three.js, giữ ảnh chuột phẳng; ?3d=1: chuột 3D hiện (ẩn ảnh phẳng), phím đạn nằm giữa hai chốt ở nửa trên, kéo thả vẫn bắn đúng chữ, không lỗi JS',
      !phang.cv && !phang.three && co && vt.trong && vt.img === 'hidden' && ban === nham && !q.errors.length, { phang, co, vt, nham, ban, err: q.errors });
    await shot(q, 'ma-truong-3d.png');
  }
}
