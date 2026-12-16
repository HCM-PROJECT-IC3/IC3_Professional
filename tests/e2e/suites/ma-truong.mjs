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
  await seed(p, base, { eduquiz_theme: 'light' });
  const json = [];
  p.on('request', (r) => { if (/students-active\.json/.test(r.url())) json.push(r.url()); });
  await p.goto(base + 'index.html?ma-truong', { waitUntil: 'networkidle0' });
  await p.evaluate(FAKE);
  await sleep(300);

  const st = () => p.evaluate(() => {
    const opts = (id) => [...document.getElementById(id).options].map((o) => o.value).filter(Boolean);
    return {
      group: !document.getElementById('classCodeGroup').hidden,
      label: document.getElementById('classCodeLabel').textContent,
      status: document.getElementById('classCodeStatus').textContent,
      schools: opts('studentSchool'), school: document.getElementById('studentSchool').value,
      classes: opts('studentClass'), schoolOff: document.getElementById('studentSchool').disabled,
      calls: window.__calls,
    };
  });
  const a = await st();
  check('Mã trường: hiện ô "Mã trường", chưa có trường/lớp/tên nào, không tải file danh sách công khai',
    a.group && a.label === 'Mã trường' && a.schoolOff && !a.schools.length && !json.length, { a, json });

  await p.type('#classCode', 'zzzzzz');
  await sleep(300);
  const b = await st();
  check('Mã trường: mã sai → báo không tìm thấy, vẫn không hiện danh sách', /Không tìm thấy trường/.test(b.status) && !b.schools.length, b);

  await p.click('#classCode', { clickCount: 3 });
  await p.type('#classCode', 'k7p2qx');
  await sleep(300);
  const c = await st();
  check('Mã trường: mã đúng → chỉ trường đó, đủ lớp, đã chọn sẵn trường',
    c.schools.join() === 'TH Phong Phú 2' && c.school === 'TH Phong Phú 2' && c.classes.join() === '4A6,5A1' && /2 lớp, 3 học sinh/.test(c.status), c);
  await p.select('#studentClass', '4A6');
  const names = await p.evaluate(() => [...document.getElementById('studentName').options].map((o) => o.value).filter(Boolean));
  check('Mã trường: chọn lớp → đúng tên của lớp', names.join() === 'Nguyễn An,Trần Bình', names);
  await shot(p, 'ma-truong.png');

  await p.reload({ waitUntil: 'networkidle0' });
  await p.evaluate(FAKE);
  await sleep(300);
  const d = await st();
  check('Mã trường: mở lại trang → nhớ trường trên máy, không gọi máy chủ lại', d.school === 'TH Phong Phú 2' && d.classes.length === 2 && !d.calls.length && !json.length, d);

  // Link giáo viên chép ở Trang giáo viên: index.html?ma-truong=K7P2QX → máy mới mở là thấy trường, không phải gõ mã
  const p2 = await page({ width: 1528, height: 697 });
  await seed(p2, base, { eduquiz_theme: 'dark' });
  await p2.evaluateOnNewDocument(`(${FAKE})(); const f = window.EduAppsScript;
    Object.defineProperty(window, 'EduAppsScript', { configurable: true, get: () => f, set: (v) => { Object.keys(v || {}).forEach((k) => { if (k !== 'call') f[k] = v[k]; }); } });`);
  await p2.goto(base + 'index.html?ma-truong=k7p2qx', { waitUntil: 'networkidle0' });
  await sleep(300);
  const l = await p2.evaluate(() => ({ code: document.getElementById('classCode').value, school: document.getElementById('studentSchool').value,
    status: document.getElementById('classCodeStatus').textContent, calls: window.__calls }));
  check('Link có sẵn mã: tự điền mã, mở đúng trường (1 lượt hỏi máy chủ)', l.code === 'K7P2QX' && l.school === 'TH Phong Phú 2' && /2 lớp, 3 học sinh/.test(l.status) && l.calls.length === 1, l);
  await shot(p2, 'ma-truong-link.png');

  // Không có ?ma-truong: vẫn như cũ (danh sách công khai, ô mã ẩn)
  await p.goto(base + 'index.html', { waitUntil: 'networkidle0' });
  const e = await p.evaluate(() => document.getElementById('classCodeGroup').hidden);
  check('Không bật mã trường: trang chủ giữ cách cũ (ô mã ẩn)', e, e);
}
