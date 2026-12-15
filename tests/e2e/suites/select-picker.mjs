// Ô chọn có tìm kiếm (js/ui/select-picker.js): danh sách bài thi dài → nhóm theo chương trình, gõ không dấu để lọc,
// bàn phím, select gốc vẫn là nguồn giá trị (code cũ gán .value / thay option → nút cập nhật).
const EXAMS = [
  'IC3 (GS6) › IC3 LV1 › Bài 1. Tìm hiểu phần cứng cơ bản của máy tính', 'IC3 (GS6) › IC3 LV1 › Bài 16. Các mạng truyền thông xã hội phổ biến',
  'IC3 (GS6) › IC3 LV1 › Bài 21. Phòng chống và giảm thiểu rủi ro', 'IC3 (GS6) › IC3 LV1 › Bài 23. Máy tính và sức khỏe',
  'IC3 (GS6) › IC3 LV2 › Bài 1. Phần cứng máy tính', 'IC3 (GS6) › IC3 LV3 › 1. Căn bản về công nghệ', 'MOS › Word › Bài 2: Thao tác với văn bản',
  ...Array.from({ length: 16 }, (_, i) => `Spark (GS6) › Spark LV1 › Bài ${i + 1}. Bài học số ${i + 1}`),
];

async function build(p, base, theme) {
  await p.goto(base + 'robots.txt');
  await p.evaluate((exams, theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    document.head.innerHTML = '<link rel="stylesheet" href="css/theme.css"><link rel="stylesheet" href="lib/fontawesome/css/fa.min.css"><link rel="stylesheet" href="css/select-picker.css">';
    document.body.innerHTML = `<div style="padding:20px;max-width:420px;font-family:sans-serif;background:var(--bg);color:var(--text);min-height:90vh">
      <label for="f-exam">Bài thi</label><select id="f-exam" data-picker><option value="">Tất cả</option>${exams.map((e, i) => `<option value="e${i}">${e}</option>`).join('')}</select>
      <label for="f-range">Khoảng</label><select id="f-range"><option>7 ngày</option></select></div>`;
    window.__changes = [];
    document.getElementById('f-exam').addEventListener('change', (e) => window.__changes.push(e.target.value));
  }, EXAMS, theme);
  await p.addScriptTag({ url: base + 'js/ui/select-picker.js' });
  await new Promise((r) => setTimeout(r, 300));
}

export default async function ({ base, page, check, shot }) {
  const p = await page({ width: 1280, height: 800 });
  await build(p, base, 'dark');
  const st = await p.evaluate(() => ({
    btn: !!document.querySelector('.sp-wrap .sp-btn'), plain: !document.getElementById('f-range').closest('.sp-wrap'),
    label: document.querySelector('label').htmlFor === document.querySelector('.sp-btn').id,
  }));
  check('Chỉ ô có data-picker được thay; nhãn trỏ vào nút mới', st.btn && st.plain && st.label, st);

  await p.click('.sp-btn');
  await new Promise((r) => setTimeout(r, 150));
  const open = await p.evaluate(() => ({
    focus: document.activeElement.classList.contains('sp-search'),
    groups: [...document.querySelectorAll('.sp-group')].map((g) => g.textContent),
    first: document.querySelectorAll('.sp-opt')[1].textContent,
    popH: Math.round(document.querySelector('.sp-pop').getBoundingClientRect().height),
  }));
  check('Mở: con trỏ ở ô tìm, nhóm theo chương trình (IC3 LV1/LV2/LV3, MOS Word, Spark LV1), dòng chỉ còn tên bài',
    open.focus && open.groups.join('|') === 'IC3 (GS6) › IC3 LV1|IC3 (GS6) › IC3 LV2|IC3 (GS6) › IC3 LV3|MOS › Word|Spark (GS6) › Spark LV1' && /^Bài 1\. Tìm hiểu/.test(open.first) && open.popH < 470, open);
  await shot(p, 'select-picker-open.png');

  await p.keyboard.type('lv1 suc khoe');
  await new Promise((r) => setTimeout(r, 100));
  const found = await p.evaluate(() => [...document.querySelectorAll('.sp-opt')].map((o) => o.textContent));
  check('Gõ không dấu "lv1 suc khoe" → đúng 1 bài', found.length === 1 && /sức khỏe/.test(found[0]), found);
  await p.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 100));
  const picked = await p.evaluate(() => ({ v: document.getElementById('f-exam').value, ch: window.__changes, txt: document.querySelector('.sp-btn').innerText.replace(/\s+/g, ' ').trim(), closed: document.querySelector('.sp-pop').hidden, focus: document.activeElement.classList.contains('sp-btn') }));
  check('Enter: chọn vào select gốc + phát change 1 lần, nút ghi nhóm + tên bài, đóng và trả focus', picked.v === 'e3' && picked.ch.join() === 'e3' && /IC3 \(GS6\) › IC3 LV1 Bài 23/.test(picked.txt) && picked.closed && picked.focus, picked);

  // Bàn phím: ↓ mở, ↓↓ Enter; Esc đóng không đổi
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Escape');
  check('Esc: đóng, không đổi lựa chọn', await p.evaluate(() => document.querySelector('.sp-pop').hidden && document.getElementById('f-exam').value === 'e3'));

  // Code cũ: gán .value / thay danh sách
  const ext = await p.evaluate(() => {
    const s = document.getElementById('f-exam');
    s.value = '';
    const a = document.querySelector('.sp-btn').innerText.trim();
    s.innerHTML = '<option value="">Tất cả</option><option value="x">Đề tự soạn</option>';
    s.value = 'x';
    return { a, b: document.querySelector('.sp-btn').innerText.trim() };
  });
  check('Code cũ gán .value / thay option → nút cập nhật ngay', ext.a === 'Tất cả' && ext.b === 'Đề tự soạn', ext);
  const hid = await p.evaluate(() => { const s = document.getElementById('f-exam'); s.hidden = true; return new Promise((r) => setTimeout(() => r(s.closest('.sp-wrap').offsetParent === null), 50)); });
  check('Ô gốc bị ẩn → nút ẩn theo', hid);
  check('Ô chọn: không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();

  // Điện thoại: khung chọn thành tấm dưới đáy màn hình, chữ ≥ 14px
  const m = await page({ width: 390, height: 780 });
  await build(m, base, 'light');
  await m.click('.sp-btn');
  await new Promise((r) => setTimeout(r, 150));
  const mob = await m.evaluate(() => {
    const r = document.querySelector('.sp-pop').getBoundingClientRect();
    return { left: Math.round(r.left), right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom), fs: parseFloat(getComputedStyle(document.querySelector('.sp-opt')).fontSize) };
  });
  check('Điện thoại: tấm chọn sát đáy, rộng gần hết màn hình, chữ ≥ 14px', mob.left <= 16 && mob.right <= 16 && mob.bottom <= 16 && mob.fs >= 14, mob);
  await shot(m, 'select-picker-phone.png');
  await m.closeAll();
}
