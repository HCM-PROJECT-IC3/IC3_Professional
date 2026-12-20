// Mini-game cũ (battle-quiz, cyber-detective, computer-simulator, pz-defense): chữ đọc được, không emoji trong lúc chơi,
// câu sai Battle Quiz vào Sổ tay câu sai (localStorage, 0 Firebase). Thêm 12/12/2026.
import { overflow, seed } from './_helpers.mjs';

const EMO = /\p{Extended_Pictographic}/u;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function ({ base, page, check, shot }) {
  // ── Battle Quiz: chơi hết 1 trận, câu sai vào Sổ tay của em đang chọn ở trang chủ ──
  const p = await page();
  await seed(p, base, { eduquiz_current_student: { name: 'Nguyễn Văn Thử', class: '6A1', school: 'THCS Thử' } });
  await p.goto(base + 'battle-quiz.html', { waitUntil: 'networkidle0' });
  await p.click('.bq-topic-btn');
  await p.waitForSelector('.bq-option-btn');
  const floaters = new Set();
  for (let i = 0; i < 30; i++) {
    if (await p.evaluate(() => !document.getElementById('bqResultOverlay').hidden)) break;
    await p.evaluate(() => { const bs = [...document.querySelectorAll('.bq-option-btn:not(:disabled)')]; if (bs.length) bs[bs.length - 1].click(); });
    await wait(150);
    (await p.evaluate(() => [...document.querySelectorAll('.bq-floater')].map((f) => f.textContent))).forEach((t) => floaters.add(t));
    await wait(1500);
  }
  const res = await p.evaluate(() => ({
    over: !document.getElementById('bqResultOverlay').hidden,
    title: document.getElementById('bqResultTitle').textContent,
    note: document.getElementById('bqBookNote').hidden ? '' : document.getElementById('bqBookNote').textContent,
    link: document.querySelector('#bqBookNote a')?.getAttribute('href') || '',
    book: Object.values(JSON.parse(localStorage.getItem('eduquiz_wrongbook_v1') || '{}')),
  }));
  const items = res.book[0] ? Object.keys(res.book[0].items) : [];
  check('Battle Quiz: trận kết thúc', res.over, res);
  check('Battle Quiz: câu sai vào Sổ tay của đúng em, khoá theo uid ngân hàng', res.book.length === 1 && res.book[0].name === 'Nguyễn Văn Thử' && items.length > 0 && items.every((k) => k.startsWith('u:')), res.book.map((b) => b.name));
  check('Battle Quiz: màn kết quả báo số câu ghi vào sổ + link mở Sổ tay', /Sổ tay câu sai: ghi \d+ câu sai mới/.test(res.note) && /goc=sotay&hs=/.test(res.link), res.note);
  check('Battle Quiz: chữ trong trận và tiêu đề không emoji, không "!"', ![...floaters, res.title].some((t) => EMO.test(t) || t.includes('!')), [...floaters, res.title]);
  await shot(p, 'battle-quiz-result.png');
  check('Battle Quiz: không lỗi JavaScript', p.errors.length === 0, p.errors);

  // Chưa chọn tên ở trang chủ: không ghi sổ, không hiện dòng Sổ tay
  await seed(p, base, {});
  await p.goto(base + 'battle-quiz.html', { waitUntil: 'networkidle0' });
  await p.click('.bq-topic-btn');
  await p.waitForSelector('.bq-option-btn');
  for (let i = 0; i < 30; i++) {
    if (await p.evaluate(() => !document.getElementById('bqResultOverlay').hidden)) break;
    await p.evaluate(() => { const bs = [...document.querySelectorAll('.bq-option-btn:not(:disabled)')]; if (bs.length) bs[0].click(); });
    await wait(1650);
  }
  const anon = await p.evaluate(() => ({ hidden: document.getElementById('bqBookNote').hidden, book: localStorage.getItem('eduquiz_wrongbook_v1') }));
  check('Battle Quiz: chưa chọn tên → không ghi sổ, không hiện dòng Sổ tay', anon.hidden && !anon.book, anon);

  // Bấm Chơi lại ngay sau khi trả lời: hẹn giờ của trận cũ không được mở câu tiếp hay trừ máu phía sau màn chọn
  await p.goto(base + 'battle-quiz.html', { waitUntil: 'networkidle0' });
  await p.click('.bq-topic-btn');
  await p.waitForSelector('.bq-option-btn');
  const cu = await p.evaluate(() => { document.querySelector('.bq-option-btn').click(); document.querySelector('#bqRestartBtn').click(); return document.querySelector('#bqQuestionText').textContent; });
  await wait(1400);
  const sau = await p.evaluate(() => ({ cau: document.querySelector('#bqQuestionText').textContent, mo: document.querySelectorAll('.bq-option-btn:not(:disabled)').length, chon: !document.querySelector('#bqTopicOverlay').hidden, day: document.querySelectorAll('.bq-day li').length }));
  check('Battle Quiz: bấm Chơi lại giữa lượt thì trận cũ dừng hẳn; màn chọn có dãy 12 boss', sau.cau === cu && sau.mo === 0 && sau.chon && sau.day === 12, sau);
  await p.setViewport({ width: 390, height: 780 });
  await p.evaluate(() => document.querySelector('.bq-topic-btn').click());
  check('Battle Quiz trên điện thoại: không tràn ngang, nút Chơi lại không bị che', await p.evaluate(() => { const a = document.querySelector('#bqRestartBtn').getBoundingClientRect(), b = document.querySelector('#themeToggleQuick').getBoundingClientRect(); return document.documentElement.scrollWidth <= 390 && (a.right <= b.left || a.top >= b.bottom); }));
  await p.closeAll();

  // ── Cyber Detective: thẻ manh mối dùng icon phẳng, nền đặc (chữ không đè lên dãy phố) ──
  const c = await page();
  await c.goto(base + 'cyber-detective.html', { waitUntil: 'networkidle0' });
  await c.evaluate(() => document.querySelector('.cd-case-btn').click());
  await c.waitForSelector('.cd-clue-card');
  await c.evaluate(() => document.querySelector('.cd-clue-card').click());
  const cd = await c.evaluate(() => ({
    text: [...document.querySelectorAll('.cd-clue-card')].map((e) => e.textContent).join(' '),
    icons: document.querySelectorAll('.cd-clue-icon i.fa-solid').length,
    bg: getComputedStyle(document.querySelector('.cd-clue-card')).backgroundColor,
  }));
  check('Thám Tử Mạng: 6 vật chứng có icon phẳng, không emoji', cd.icons === 6 && !EMO.test(cd.text), cd);
  check('Thám Tử Mạng: vật chứng nền đặc', /^rgb\(/.test(cd.bg), cd.bg);
  // Mở hết vật chứng ở cả 6 hồ sơ: chữ không bị cắt, trang vừa một màn 1366×650
  await c.setViewport({ width: 1366, height: 650 });
  const cat = [];
  for (let n = 0; n < 6; n++) {
    await c.evaluate((k) => { document.querySelector('#cdRestartBtn').click(); document.querySelectorAll('.cd-case-btn')[k].click(); document.querySelectorAll('.cd-clue-card').forEach((x) => x.click()); }, n);
    await c.waitForFunction(() => document.querySelectorAll('.cd-clue-body').length === 6, { timeout: 5000 });
    cat.push(...await c.evaluate((k) => [...document.querySelectorAll('.cd-clue-body')].filter((e) => e.scrollHeight > e.clientHeight + 1).map((e) => `hồ sơ ${k + 1}: ${e.textContent.slice(0, 30)}`), n));
  }
  check('Thám Tử Mạng: 1366×650 không cuộn, chữ vật chứng không bị cắt', !cat.length && await c.evaluate(() => document.documentElement.scrollHeight <= 650), cat);
  const ketLuan = async (hoSo, nghi, vat) => {
    await c.evaluate((h, g, v) => {
      (document.querySelector('#cdResultOverlay').hidden ? document.querySelector('#cdRestartBtn') : document.querySelector('#cdNextCaseBtn')).click();
      document.querySelectorAll('.cd-case-btn')[h].click();
      v.forEach((k) => document.querySelector(`[data-cat="${k}"]`).click());
      document.querySelector(`[data-cause="${g}"]`).click();
    }, hoSo, nghi, vat);
    await c.waitForFunction((n) => document.querySelectorAll('.cd-clue-card.is-open').length === n, { timeout: 5000 }, vat.length);
    await c.evaluate(() => document.querySelector('#cdSubmitBtn').click());
    const day = await c.evaluate(() => ({ day: document.querySelectorAll('.cd-day path').length, dau: document.querySelector('.cd-cause-btn .cd-dau')?.textContent }));
    await c.waitForFunction(() => !document.querySelector('#cdResultOverlay').hidden, { timeout: 6000 });
    return { ...day, kq: await c.$eval('#cdResultOverlay', (e) => e.innerText) };
  };
  const dung = await ketLuan(0, 'phishing', ['email', 'website']);
  check('Thám Tử Mạng: mở đúng 2 vật chứng rồi kết luận đúng được 100 điểm, dây nối 2 vật chứng tới nghi phạm', dung.day === 2 && dung.dau === 'Đúng' && /Phá án/.test(dung.kq) && /\b100\b/.test(dung.kq) && !/—/.test(dung.kq), dung);
  const sai = await ketLuan(1, 'worm', ['files']);
  check('Thám Tử Mạng: kết luận sai thì chỉ ra thủ phạm thật, không có điểm', sai.dau === 'Không phải' && /Ransomware/.test(sai.kq) && !/Điểm/.test(sai.kq), sai);
  await c.evaluate(() => document.querySelector('#cdNextCaseBtn').click());
  check('Thám Tử Mạng: chỉ hồ sơ giải đúng có dấu "Đã phá"', await c.evaluate(() => [...document.querySelectorAll('.cd-case-btn')].map((b) => +!!b.querySelector('.cd-dau')).join('') === '100000'));
  await c.setViewport({ width: 390, height: 780 });
  check('Thám Tử Mạng trên điện thoại: không tràn ngang', await c.evaluate(() => { document.querySelector('.cd-case-btn').click(); return document.documentElement.scrollWidth <= 390; }));
  check('Thám Tử Mạng: không lỗi JavaScript', c.errors.length === 0, c.errors);
  await c.closeAll();

  // ── Trí Nhớ Thiết Bị: chia bài, lật, gom cặp ──
  const g = await page({ width: 1366, height: 650 });
  await g.goto(base + 'memory-game.html', { waitUntil: 'networkidle0' });
  const chiaXong = () => g.waitForFunction(() => !document.querySelector('#mgPlay').hidden && document.querySelector('#mgTimer').textContent !== '00:00', { timeout: 9000 });
  await g.evaluate(() => document.querySelector('.mg-hop[data-cat="hardware"]').click());
  await chiaXong();
  const vua = () => g.evaluate(() => { const r = [...document.querySelectorAll('.mg-card')].map((e) => e.getBoundingClientRect()); return { n: r.length, duoi: Math.max(...r.map((x) => x.bottom)), phai: Math.max(...r.map((x) => x.right)), chu: Math.min(...[...document.querySelectorAll('.mg-card-front span')].map((e) => parseFloat(getComputedStyle(e).fontSize))) }; });
  const to = await vua();
  check('Trí Nhớ: 20 lá nằm trọn màn 1366×650, chữ ≥ 14px', to.n === 20 && to.duoi <= 650 && to.phai <= 1366 && to.chu >= 14, to);
  check('Trí Nhớ: ảnh có khay đĩa ghi đúng "Ổ đĩa quang rời"', await g.evaluate(() => document.querySelector('.mg-card img[src*="ext-drive"]').nextElementSibling.textContent === 'Ổ đĩa quang rời'));
  await g.setViewport({ width: 390, height: 780 });
  await g.waitForFunction(() => Math.max(...[...document.querySelectorAll('.mg-card')].map((e) => e.getBoundingClientRect().right)) <= 390, { timeout: 3000 }).catch(() => {});
  const nho = await vua();
  check('Trí Nhớ trên điện thoại: đủ lá trong màn, chữ ≥ 14px', nho.duoi <= 780 && nho.phai <= 390 && nho.chu >= 14, nho);
  await g.setViewport({ width: 1366, height: 650 });
  // Đổi hộp ngay sau khi lật sai: hẹn giờ của ván cũ không được đụng vào ván mới
  await g.evaluate(() => {
    const la = [...document.querySelectorAll('.mg-card')], anh = (e) => e.querySelector('img').getAttribute('src');
    la[0].click(); la.find((e) => anh(e) !== anh(la[0])).click();
    document.querySelector('#mgPickerBtn').click(); document.querySelector('.mg-hop[data-cat="os"]').click();
  });
  await chiaXong();
  check('Trí Nhớ: đổi hộp giữa lượt thì ván mới bắt đầu từ 0', await g.evaluate(() => document.querySelector('#mgMoves').textContent === '0' && document.querySelectorAll('.mg-card').length === 10 && !document.querySelector('.is-flipped, .is-mismatch')));
  for (let k = 0; k < 5; k++) {
    await g.evaluate(() => { const la = [...document.querySelectorAll('.mg-card:not(.is-flipped)')], anh = (e) => e.querySelector('img').getAttribute('src'); la[0].click(); la.slice(1).find((e) => anh(e) === anh(la[0])).click(); });
    await g.waitForFunction((n) => document.querySelector('#mgMatches').textContent === `${n}/5`, { timeout: 4000 }, k + 1);
    if (!k) check('Trí Nhớ: tìm được cặp thì hiện công dụng', await g.evaluate(() => document.querySelector('#mgFact').textContent.length > 25 && !!document.querySelector('#mgFact b')));
  }
  await g.waitForSelector('.mg-overlay.show', { timeout: 6000 });
  const het = await g.evaluate(() => ({ chu: document.querySelector('#mgOverlay').innerText, pile: document.querySelectorAll('.mg-pile-la').length, sao: document.querySelectorAll('.mg-star:not(.is-empty)').length, best: JSON.parse(localStorage.getItem('eduquiz_memory_best') || '{}').os?.moves, tat: document.body.innerText }));
  check('Trí Nhớ: lật trúng hết thì 3 sao, gom đủ 5 cặp, lưu kỷ lục 5 lượt', het.pile === 5 && het.sao === 3 && het.best === 5 && !EMO.test(het.tat), het);
  check('Trí Nhớ: không lỗi JavaScript', g.errors.length === 0, g.errors);
  await g.closeAll();

  // ── Computer Simulator: nền sáng mặc định vẫn đọc được tiêu đề (trước: chữ trắng trên nền xám nhạt) ──
  const s = await page();
  await seed(s, base, { ic3_theme: 'light' });
  await s.goto(base + 'computer-simulator.html', { waitUntil: 'networkidle0' });
  const cs = await s.evaluate(() => {
    const t = document.querySelector('.cs-title');
    return { color: getComputedStyle(t).color, body: getComputedStyle(document.body).backgroundColor };
  });
  check('Computer Simulator: tiêu đề có màu (không trong suốt), nền trang tối', cs.color !== 'rgba(0, 0, 0, 0)' && cs.body !== 'rgb(233, 236, 242)', cs);
  check('Computer Simulator: không lỗi JavaScript', s.errors.length === 0, s.errors);
  await s.closeAll();

  // ── Máy Tính Ảo: màn hình máy tính thật, kéo thả, chuột phải, F2, Delete, Thùng rác ──
  const v = await page({ width: 1366, height: 650 });
  await v.goto(base + 'computer-simulator.html', { waitUntil: 'networkidle0' });
  const viec = (i) => v.evaluate((i) => { document.getElementById('csRestartBtn').click(); document.querySelectorAll('.cs-mission-btn')[i].click(); }, i);
  const nop = () => v.evaluate(() => { document.getElementById('csCheckBtn').click(); return { xong: !document.getElementById('csResultOverlay').hidden, loi: document.getElementById('csFeedback').textContent, diem: document.getElementById('csResultDesc').textContent }; });
  const ten = () => v.evaluate(() => [...document.querySelectorAll('.cs-content .cs-item-name')].map((e) => e.textContent));
  const muc = async (t) => v.evaluateHandle((t) => [...document.querySelectorAll('.cs-content .cs-item')].find((e) => e.textContent.trim().endsWith(t)), t);
  /** Kéo thả bằng sự kiện drag thật của trang (Ctrl: sao chép). */
  const keo = (tu, toi, ctrl) => v.evaluate((tu, toi, ctrl) => {
    const tim = (t) => t === 'bin' ? document.getElementById('csBin') : [...document.querySelectorAll('.cs-content .cs-item, .cs-tree-row')].find((e) => e.textContent.trim().endsWith(t));
    const a = tim(tu), b = tim(toi), d = new DataTransfer();
    const ban = (e, t) => e.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: d, ctrlKey: !!ctrl }));
    ban(a, 'dragstart'); ban(b, 'dragover'); ban(b, 'drop'); if (a.isConnected) ban(a, 'dragend');
  }, tu, toi, ctrl);
  await viec(0);
  const khung = await v.evaluate(() => ({ cuon: document.documentElement.scrollHeight - innerHeight, nut: document.getElementById('csCheckBtn').getBoundingClientRect().bottom <= innerHeight, dong: /^\d\d:\d\d$/.test(document.getElementById('csClock').textContent), chu: document.body.innerText }));
  check('Máy Tính Ảo: vừa một màn 1366×650, có đồng hồ; chữ không emoji, không "!"', khung.cuon <= 0 && khung.nut && khung.dong && !EMO.test(khung.chu) && !khung.chu.includes('!'), khung);
  await v.click('#csNewFolderBtn'); await v.waitForSelector('.cs-rename-input:focus'); await v.keyboard.type('Bai_Tap'); await v.keyboard.press('Enter');
  check('Máy Tính Ảo: tạo thư mục bằng Enter chỉ ra đúng một thư mục', (await ten()).filter((x) => x === 'Bai_Tap').length === 1, await ten());
  await v.click('#csNewFolderBtn'); await v.waitForSelector('.cs-rename-input:focus'); await v.keyboard.type('Nhap'); await v.keyboard.press('Escape');
  check('Máy Tính Ảo: bấm Esc khi đang đặt tên thì không tạo thư mục', !(await ten()).some((x) => /Nhap|Thư mục mới/.test(x)), await ten());
  await shot(v, 'may-tinh-ao.png');
  check('Máy Tính Ảo: việc 1 xong', (await nop()).xong);
  await viec(2);
  const bc = await muc('BaoCao(1).docx'); await bc.click(); await v.keyboard.press('F2'); await v.waitForSelector('.cs-rename-input:focus');
  const boi = await v.evaluate(() => { const i = document.activeElement; return i.value.slice(i.selectionStart, i.selectionEnd); });
  await v.keyboard.type('BaoCao_Cuoi_Ky'); await v.keyboard.press('Enter');
  await keo('BaoCao_Cuoi_Ky.docx', 'Documents');
  check('Máy Tính Ảo: F2 bôi sẵn phần tên (chừa đuôi .docx), kéo thả tệp vào thư mục là di chuyển', boi === 'BaoCao(1)' && (await nop()).xong, { boi, ten: await ten() });
  await viec(3);
  await v.evaluate(() => [...document.querySelectorAll('.cs-tree-row')].find((e) => e.textContent.trim() === 'Images').click());
  await keo('Logo_Truong.png', 'Backup', true);
  check('Máy Tính Ảo: giữ Ctrl khi thả là sao chép, bản gốc còn nguyên', (await ten()).includes('Logo_Truong.png') && (await nop()).xong, await ten());
  await viec(4);
  await keo('notes.txt', 'bin');
  const nham = await nop();
  await v.evaluate(() => document.getElementById('csBin').click());
  const rac = await ten();
  const n = await muc('notes.txt'); await n.click(); await v.click('#csRestoreBtn');
  await v.evaluate(() => document.querySelector('.cs-tree-row').click());
  check('Máy Tính Ảo: xóa nhầm thì tệp nằm trong Thùng rác và khôi phục về chỗ cũ được', !nham.xong && rac.join() === 'notes.txt' && (await ten()).includes('notes.txt'), { nham, rac });
  const tam = await muc('cache.tmp'); await tam.click({ button: 'right' });
  const menu = await v.evaluate(() => [...document.querySelectorAll('#csMenu button span')].map((e) => e.textContent));
  await v.evaluate(() => [...document.querySelectorAll('#csMenu button')].find((b) => b.textContent.startsWith('Xoá')).click());
  await v.type('#csSearchInput', '.tmp');
  for (let i = 0; i < 2; i++) await v.evaluate(() => document.querySelector('.cs-search-del-btn').click());
  const cuoi = await nop();
  check('Máy Tính Ảo: bấm chuột phải có thực đơn; tìm .tmp rồi xóa hết thì xong việc 5, trừ điểm lần kiểm tra sai', menu.includes('Đổi tên') && cuoi.xong && /Điểm: 85/.test(cuoi.diem), { menu, cuoi });
  await v.setViewport({ width: 390, height: 780 }); await viec(2);
  const dt = await v.evaluate(() => ({ ngang: document.documentElement.scrollWidth - innerWidth, nut: document.getElementById('csCheckBtn').getBoundingClientRect().bottom <= innerHeight, chu: Math.min(...[...document.querySelectorAll('.cs-wrap *')].filter((e) => e.offsetParent && [...e.childNodes].some((c) => c.nodeType === 3 && c.data.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))) }));
  check('Máy Tính Ảo trên điện thoại: không tràn ngang, nút Kiểm tra trong màn, chữ ≥ 13,5px', dt.ngang <= 0 && dt.nut && dt.chu >= 13.5, dt);
  await shot(v, 'may-tinh-ao-m.png');
  check('Máy Tính Ảo: không lỗi JavaScript', v.errors.length === 0, v.errors);
  await v.closeAll();

  // ── Phòng thủ dữ liệu: chữ hướng dẫn không emoji, nút "Chơi lại" không bị nút sáng/tối che ──
  const z = await page();
  await z.goto(base + 'pz-defense.html', { waitUntil: 'networkidle0' });
  await z.evaluate(() => { [...document.querySelectorAll('.pz-loadout-item')].slice(0, 7).forEach((e) => e.click()); document.getElementById('pzLoadoutStartBtn').click(); });
  await wait(800);
  const pz = await z.evaluate(() => {
    const a = document.getElementById('pzRestartBtn').getBoundingClientRect();
    const t = document.getElementById('themeToggleQuick')?.getBoundingClientRect();
    const hit = t && !(a.right <= t.left || a.left >= t.right || a.bottom <= t.top || a.top >= t.bottom);
    return { toast: document.getElementById('pzToast').textContent, sub: document.querySelector('.pz-subtitle').textContent, hit: !!hit };
  });
  check('Phòng thủ: chữ hướng dẫn và thông báo không emoji, không "Sun"', !EMO.test(pz.toast + pz.sub) && !/\bSun\b/.test(pz.toast + pz.sub), pz);
  check('Phòng thủ: nút "Chơi lại" không bị nút sáng/tối che', !pz.hit);
  await z.setViewport({ width: 375, height: 812 });
  check('Phòng thủ 375px: không tràn ngang', !(await overflow(z)));
  check('Phòng thủ: không lỗi JavaScript', z.errors.length === 0, z.errors);
  await z.closeAll();

  // ── Chim Vượt Ải: vừa một màn, bảng báo đọc được; Phòng Thủ: cầm dọc có lời nhắc xoay máy, có đạn và mã độc ──
  const m = await page({ width: 1366, height: 650 });
  await m.goto(base + 'mario-flappy.html', { waitUntil: 'networkidle0' });
  await m.evaluate(() => document.querySelector('#mfPicker button').click());
  check('Chim Vượt Ải: màn chơi vừa 1366×650', await m.evaluate(() => document.documentElement.scrollHeight <= 650), await m.evaluate(() => document.documentElement.scrollHeight));
  await m.waitForSelector('#mfGameOverOverlay.show', { timeout: 20000 });
  const bao = await m.evaluate(() => { const o = document.querySelector('#mfGameOverOverlay'), k = ['.mf-overlay-title', '.mf-overlay-sub', '.mf-overlay-stats', '.mf-footer'].map((x) => o.querySelector(x).getBoundingClientRect()); return { chong: k.some((x, n) => n && x.top < k[n - 1].bottom - 1), chu: o.innerText }; });
  check('Chim Vượt Ải: bảng "Hết mạng" các dòng không chồng lên nhau, không emoji', !bao.chong && !EMO.test(bao.chu), bao);
  check('Chim Vượt Ải: không lỗi JavaScript', m.errors.length === 0, m.errors);
  await m.setViewport({ width: 390, height: 780 });
  await m.goto(base + 'pz-defense.html', { waitUntil: 'networkidle0' });
  check('Phòng thủ cầm dọc: thấy lời nhắc xoay ngang', await m.evaluate(() => document.querySelector('.pz-rotate-text').getBoundingClientRect().height > 10));
  await m.closeAll();

  // ── Thế Giới Khối: bảng chữ đọc được, vào ván đi lại được, bảng Chế tạo không che nút trên điện thoại ──
  const k = await page({ width: 1366, height: 650 });
  await k.goto(base + 'the-gioi-khoi.html', { waitUntil: 'networkidle0' });
  const mo = await k.evaluate(() => { const e = document.querySelector('.modal'); return { chu: e.innerText, vua: e.getBoundingClientRect().bottom <= innerHeight, co: Math.min(...[...e.querySelectorAll('li, .note')].map((x) => parseFloat(getComputedStyle(x).fontSize))) }; });
  check('Thế Giới Khối: bảng mở đầu vừa màn, chữ từ 14px, không emoji, không "!"', mo.vua && mo.co >= 14 && !EMO.test(mo.chu) && !mo.chu.includes('!'), mo);
  await k.setViewport({ width: 390, height: 780 });
  await k.click('#tgkGo');
  await k.keyboard.press('c');
  await k.waitForSelector('#tgkCraft:not([hidden])');
  const ct = await k.evaluate(() => { const a = document.getElementById('tgkCraft').getBoundingClientRect(); return { che: [...document.querySelectorAll('.bar .btn')].some((b) => b.getBoundingClientRect().bottom > a.top && b.getBoundingClientRect().top < a.bottom), tran: document.documentElement.scrollWidth > 390 }; });
  check('Thế Giới Khối 390px: bảng Chế tạo không che nút, không tràn ngang', !ct.che && !ct.tran, ct);
  await wait(500);
  check('Thế Giới Khối: không lỗi JavaScript', k.errors.length === 0, k.errors);
  await k.closeAll();
}
