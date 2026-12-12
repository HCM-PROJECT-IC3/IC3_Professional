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
  check('Cyber Detective: 6 hướng điều tra có icon phẳng, không emoji', cd.icons === 6 && !EMO.test(cd.text), cd);
  check('Cyber Detective: thẻ manh mối nền đặc', /^rgb\(/.test(cd.bg), cd.bg);
  check('Cyber Detective: không lỗi JavaScript', c.errors.length === 0, c.errors);
  await c.closeAll();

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
}
