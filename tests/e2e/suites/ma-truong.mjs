// Chạy thử "mã trường" (index.html?ma-truong): không tải danh sách cả hệ thống; nhập mã trường → chỉ hiện lớp + tên
// của đúng trường đó; mã sai báo lỗi; mở lại trang vẫn nhớ trường. Apps Script giả (không gọi mạng).
import { seed } from './_helpers.mjs';

const FAKE = () => {
  window.__calls = [];
  window.EduAppsScript = Object.assign({}, window.EduAppsScript, { call: async (a, body) => {
    window.__calls.push([a, body && body.code]);
    if (a === 'rosterBySchoolCode' && body.code === 'K7P2QX') return { school: 'TH Phong Phú 2', classes: { '4A6': ['Nguyễn An', 'Trần Bình'], '5A1': ['Lê Chi'] } };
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
      return { oneRow: r.every((x) => Math.abs(x.top - r[0].top) < 1), right: Math.max(...r.map((x) => x.right)), vw: innerWidth,
        scrollX: document.documentElement.scrollWidth > innerWidth, small };
    });
    check(`Khung xác minh ${w}px ${theme}: 6 ô trên 1 hàng, không tràn ngang, chữ ≥14px`, m.oneRow && m.right <= m.vw && !m.scrollX && !m.small.length, m);
    await shot(q, name);
  }
}
