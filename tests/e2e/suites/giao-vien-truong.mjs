// Trang giáo viên theo TRƯỜNG: máy dùng chung không lộ bộ đề / key AI của giáo viên trước; Đề chung của trường (chỉ trường
// được gán) lấy về được; Cài đặt đề có "Ai dùng được đề"; Tổng quan hiện sổ lớp của trường + sổ đầu bài của tài khoản.
// Apps Script giả (không gọi mạng); Firebase bị chặn.
import { seed, stubAuth } from './_helpers.mjs';

const FAKE = `window.__calls = [];
  window.EduAppsScript = Object.assign({}, window.EduAppsScript, { call: async (a, body) => {
    window.__calls.push(a);
    const shared = { id: 'de_1', scope: 'truong', school: 'THCS X', title: 'Đề chung X', count: 10, type: 'middle', byName: 'Cô C', at: '2026-12-10', own: false };
    if (a === 'examSets') return { mine: [], school: [shared], schools: ['THCS X'] };
    if (a === 'examSetGet') return Object.assign({}, shared, { link: 'index.html?de=2jabc' });
    if (a === 'examSetSave') return { id: 'de_2', mine: [], school: [shared], schools: ['THCS X'] };
    if (a === 'mySchoolCodes') return { all: false, schools: ['THCS X'], codes: [{ code: 'K7P2QX', school: 'THCS X', classes: 12, count: 410, at: '16/12/2026' }] };
    if (a === 'classBooks') return { all: false, schools: ['THCS X'], books: [{ id: 'f1', school: 'THCS X', title: 'FORM X', tabs: [{ gid: '1', name: '6A1' }, { gid: '2', name: '6A2' }], own: false }] };
    throw Object.assign(new Error('không có'), { code: 'not-found' });
  } });`;

export default async function ({ base, page, check, shot, sleep }) {
  const p = await page({ width: 1528, height: 697 });
  // Máy phòng tin: giáo viên A (trường khác) vừa dùng — bộ đề + key AI của A còn trên máy
  await seed(p, base, {
    ic3_theme: 'dark', edu_local_owner: 'gvA',
    ic3_custom_sets: [{ id: 'exam_a', title: 'Đề lớp 6A1 của A', questions: 5, type: 'middle', link: 'index.html?de=2jx' }],
    eduquiz_ai_v1: { key: 'KEY-CUA-A' },
  });
  p.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    if (/firestore\.googleapis|identitytoolkit|securetoken|firebaseinstallations/.test(r.url())) return r.abort();
  });
  await stubAuth(p, base, { uid: 'gvB', role: 'teacher', approved: true, name: 'Cô B', schools: ['THCS X'] }, FAKE);
  await p.goto(base + 'ic3-dashboard.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.EduCurrentProfile && document.querySelector('#examSetsPanel .xs-list'), { timeout: 20000 }).catch(() => {});
  await sleep(500);

  const r = await p.evaluate(() => ({
    cards: [...document.querySelectorAll('#carouselTrack .card-title')].map((e) => e.textContent.trim()),
    sets: localStorage.getItem('ic3_custom_sets'), ai: localStorage.getItem('eduquiz_ai_v1'),
    vault: Object.keys(JSON.parse(localStorage.getItem('edu_local_vault_v1') || '{}')),
    panel: document.getElementById('examSetsPanel')?.innerText || '',
  }));
  check('Máy dùng chung: giáo viên B không thấy bộ đề và key AI của giáo viên A (cất riêng cho A)',
    !r.cards.includes('Đề lớp 6A1 của A') && r.sets === null && r.ai === null && r.vault.join() === 'gvA', r);
  check('Bộ đề: thấy "Đề chung của trường" do đồng nghiệp cùng trường chia sẻ', /Đề chung X/.test(r.panel) && /THCS X/.test(r.panel), r.panel);

  await p.evaluate(() => document.querySelector('#examSetsPanel [data-get="de_1"]').click());
  await sleep(600);
  const got = await p.evaluate(() => ({
    local: JSON.parse(localStorage.getItem('ic3_custom_sets') || '[]').map((s) => [s.title, s.remote && s.remote.id]),
    have: !!document.querySelector('#examSetsPanel .xs-have'),
    card: [...document.querySelectorAll('#carouselTrack .card-title')].some((e) => e.textContent.trim() === 'Đề chung X'),
  }));
  check('Lấy về: đề chung vào Bộ đề của tôi trên máy này, khung báo "Có trên máy"', JSON.stringify(got.local) === '[["Đề chung X","de_1"]]' && got.have && got.card, got);
  await shot(p, 'giao-vien-bo-de.png');

  // Soạn đề › Cài đặt đề: Ai dùng được đề
  await p.evaluate(() => window.openExamBuilder({ fresh: true }));
  await p.waitForFunction(() => document.getElementById('ebSetTitle'), { timeout: 10000 }).catch(() => {});
  if (!(await p.evaluate(() => !!document.getElementById('ebSetTitle')))) await p.evaluate(() => document.getElementById('ebIdentity')?.click());
  await p.waitForSelector('#ebSetTitle', { timeout: 10000 });
  await p.evaluate(() => document.querySelector('[data-share="truong"]').click());
  const sh = await p.evaluate(() => ({
    opts: [...document.querySelectorAll('[data-share]')].map((b) => b.textContent.trim()),
    on: document.querySelector('[data-share="truong"]').getAttribute('aria-checked'),
    school: !document.getElementById('ebSetShareWrap').hidden && document.getElementById('ebSetShareWrap').innerText.trim(),
  }));
  check('Cài đặt đề: "Ai dùng được đề" — Chỉ mình tôi / Giáo viên cùng trường (trường được gán)', sh.opts.join('|') === 'Chỉ mình tôi|Giáo viên cùng trường' && sh.on === 'true' && sh.school === 'THCS X', sh);
  await p.evaluate(() => { document.getElementById('ebSetTitle').value = 'Đề thử'; document.getElementById('ebSetOk').click(); });
  await sleep(300);

  // Tổng quan: chưa đọc sổ lớp trên máy → sổ lớp của trường (máy chủ, chỉ trường được gán) + sổ đầu bài của tài khoản
  await p.evaluate(() => document.getElementById('navOverview').click());
  await p.waitForFunction(() => /THCS X/.test(document.getElementById('overviewRoot').innerText), { timeout: 8000 }).catch(() => {});
  const ov = await p.evaluate(() => document.getElementById('overviewRoot').innerText);
  check('Tổng quan: thấy "Sổ lớp của trường" (THCS X · 2 lớp) và "Sổ đầu bài"', /Sổ lớp của trường/.test(ov) && /THCS X/.test(ov) && /2 lớp/.test(ov) && /Sổ đầu bài/.test(ov), ov.slice(0, 400));
  await shot(p, 'giao-vien-tong-quan.png');
  const mc = await p.evaluate(() => {
    const c = document.getElementById('ovSchoolCodes');
    return { text: c ? c.innerText : '', code: c?.querySelector('.ov-code')?.textContent, links: [...(c?.querySelectorAll('[data-copy]') || [])].map((b) => b.dataset.copy) };
  });
  check('Mã trường của tôi: mã của trường được gán (THCS X · 12 lớp · 410 học sinh), nút chép mã + chép link mở sẵn trường',
    mc.code === 'K7P2QX' && /THCS X/.test(mc.text) && /12 lớp · 410 học sinh/.test(mc.text) && mc.links[0] === 'K7P2QX' && /index\.html\?ma-truong=K7P2QX$/.test(mc.links[1]), mc);
  await p.evaluate(() => document.querySelector('#ovSchoolCodes [data-copy]').click());
  await sleep(200);
  check('Mã trường của tôi: bấm Chép mã → nút báo "Đã chép"', await p.evaluate(() => document.querySelector('#ovSchoolCodes [data-copy]').textContent) === 'Đã chép');
  // Mở lại Tổng quan nhiều lần: dùng mã đã nhớ, không hỏi máy chủ lại
  for (let k = 0; k < 3; k++) { await p.evaluate(() => document.getElementById('navOverview').click()); await sleep(100); }
  const calls = await p.evaluate(() => window.__calls);
  check('Apps Script: danh sách đề 1 lượt, sổ lớp 1 lượt, mã trường 1 lượt (không hỏi lặp)', calls.filter((a) => a === 'examSets').length === 1 && calls.filter((a) => a === 'classBooks').length === 1 && calls.filter((a) => a === 'mySchoolCodes').length === 1, calls);
  check('Trang giáo viên: không lỗi JS', !p.errors.length, p.errors);

  // Tên bộ đề (đồng nghiệp chia sẻ, file sao lưu) và tên học sinh có mã HTML: chỉ hiện thành chữ, không chạy
  const doc = '<img src=x onerror="window.__doc=1">';
  await p.evaluate((d) => {
    window.__doc = 0;
    localStorage.setItem('ic3_custom_sets', JSON.stringify([
      { id: 'exam_doc', title: 'Đề ' + d, icon: d, iconColor: 'red" onmouseover="window.__doc=1', coverGradient: '"><img src=x onerror="window.__doc=1">', questions: d, type: 'middle', link: 'index.html?de=2jx' },
      { id: "x');window.__doc=1;('", title: 'Mã lạ', questions: 1, type: 'middle', link: '#' }]));
    localStorage.setItem('ic3_sessions', JSON.stringify([{ id: 's1', setId: 'exam_doc', studentName: 'Em ' + d, startTime: d, status: 'Hoàn thành', score: 80 }]));
    allSets = loadSets(); renderCards(); openManageModal('exam_doc');
  }, doc);
  await sleep(500);
  const xss = await p.evaluate(() => ({ chay: window.__doc, the: [...document.querySelectorAll('#carouselTrack .card-title')].map((e) => e.textContent), ten: document.querySelector('#modal-body .progress-name')?.textContent,
    la: document.querySelectorAll('#carouselTrack img[onerror], #modal-body img[onerror], #carouselTrack [onmouseover]').length }));
  await p.evaluate(() => openStartModal('exam_doc')); await sleep(300);
  xss.chay2 = await p.evaluate(() => window.__doc);
  check('Tên bộ đề, tên học sinh có mã HTML: hiện nguyên chữ, không chạy; bộ đề có mã lạ bị bỏ qua', !xss.chay && !xss.chay2 && !xss.la && xss.the.length === 1 && xss.the[0] === 'Đề ' + doc && xss.ten === 'Em ' + doc, xss);

  // Khung "Apps Script chưa cập nhật" (chỉ Admin): gọn ở đầu trang, không thành cột đẩy nội dung ra ngoài
  for (const [trang, w, h] of [['ic3-dashboard.html', 1366, 768], ['ic3-dashboard.html', 375, 740], ['teacher-dashboard.html', 1366, 768]]) {
    const q = await page({ width: w, height: h });
    q.on('request', (r) => { if (!r.isInterceptResolutionHandled() && /firestore\.googleapis|identitytoolkit|securetoken|firebaseinstallations|script\.google/.test(r.url())) r.abort(); });
    await stubAuth(q, base, { uid: 'a1', role: 'admin', approved: true, name: 'Quản trị' }, "localStorage.setItem('edu_backend_version_check', JSON.stringify({ at: Date.now(), want: EduBackend.expectedBackendVersion, stale: [{ url: 'https://script.google.com/macros/s/THU_NGHIEM_KHONG_CO_THAT_0123456789/exec', got: '2026-01-01' }] }));");
    await q.goto(base + trang, { waitUntil: 'domcontentloaded' });
    await q.waitForSelector('[data-bao-ban-cu]', { timeout: 15000 }).catch(() => {});
    await sleep(400);
    const k = await q.evaluate(() => { const b = document.querySelector('[data-bao-ban-cu]'), r = b && b.getBoundingClientRect(), n = document.querySelector('main') || document.body, c = n.getBoundingClientRect(); return { co: !!b, cao: r && Math.round(r.height), trai: r && Math.round(r.left), phai: r && Math.round(r.right), noiDung: Math.round(c.width), rong: innerWidth, ngang: document.documentElement.scrollWidth - innerWidth }; });
    check(`Báo Apps Script cũ, ${trang} ${w}px: khung gọn, nội dung giữ nguyên chỗ, không tràn ngang`, k.co && k.cao < (w < 500 ? 330 : 130) && k.trai >= 0 && k.phai <= w && k.noiDung > w * .6 && k.ngang <= 0, k);
    await shot(q, `bao-ban-cu-${trang.split('.')[0]}-${w}.png`, { fullPage: false });
    await q.evaluate(() => document.querySelector('[data-bao-ban-cu] button').click());
    check(`Báo Apps Script cũ, ${trang} ${w}px: bấm Ẩn thì mất`, !(await q.$('[data-bao-ban-cu]')));
    await (q.closeAll ? q.closeAll() : q.close());
  }
}
