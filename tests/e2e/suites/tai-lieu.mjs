// Tài liệu năm học: bài lân cận theo sổ lớp lưu trên máy (đã học / hôm nay / tiếp theo), 0 lượt Firebase.
import { seed, stubAuth, firebaseHosts } from './_helpers.mjs';

const dm = (d) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
const day = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return d; };
function csv(school, cls, gv, sess) {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    ['TRƯỜNG', school], ['LỚP:', cls], ['SĨ SỐ:', '1'], [],
    ['MÃ SỐ HS', 'HỌ & TÊN', '', '', 'TIẾT', ...sess.map((s, i) => String(i + 1))],
    ['', '', '', '', 'NGÀY', ...sess.map((s) => s[0])],
    ['', '', '', '', `TÊN GV ${gv}`],
    ['', '', '', '', 'BÀI DẠY', ...sess.map((s) => s[1])],
    ['', '', '', '', 'ĐÃ HOÀN THÀNH', ...sess.map((s) => (s[2] ? 'TRUE' : 'FALSE'))],
    ['IC3 - 1', 'An'],
  ];
  return lines.map((r) => r.map(q).join(',')).join('\n');
}

export default async function ({ base, page, check, shot }) {
  const p = await page({ width: 1500, height: 900 });
  const store = {
    me: 'Nguyễn Hoài Bảo', owner: 'u1',
    cache: {
      'a|1': { at: Date.now(), csv: csv('TiH Phong Phú 2', '8.3', 'Nguyễn Hoài Bảo', [[dm(day(-14)), 'Bài 12', true], [dm(day(-7)), 'Bài 13', true], [dm(day(0)), 'Bài 14', false], [dm(day(7)), 'Bài 15', false]]) },
      'a|2': { at: Date.now(), csv: csv('TiH Phong Phú 2', '8.4', 'Nguyễn Hoài Bảo', [[dm(day(-5)), 'Bài 9', true], [dm(day(2)), 'Bài 10', false]]) },
      'a|3': { at: Date.now(), csv: csv('TiH Phong Phú 2', '3.1', 'Người khác', [[dm(day(-5)), 'Bài 2', true], [dm(day(2)), 'Bài 3', false]]) },
    },
  };
  await seed(p, base, { eduquiz_solop_v1: store });
  p.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    if (/officeapps\.live\.com|drive\.google\.com|docs\.google\.com|usercontent\.google\.com/.test(r.url())) return r.abort();
  });
  await stubAuth(p, base, { uid: 'u1', role: 'teacher', approved: true, name: 'Nguyễn Hoài Bảo' });
  await p.goto(base + 'tai-lieu-nam-hoc.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !document.getElementById('slidesNear').hidden, { timeout: 15000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 400));

  const r = await p.evaluate(() => {
    const course = document.querySelector('.slides-course[aria-pressed="true"]');
    const rows = [...document.querySelectorAll('#slidesNear .near-row')].map((x) => x.innerText.replace(/\s+/g, ' ').trim());
    const marks = [...document.querySelectorAll('#slidesItems .slides-file')].filter((b) => b.querySelector('.slides-mark'))
      .map((b) => `${b.querySelector('.slides-file-name').textContent.slice(0, 7)}|${b.className.replace('slides-file', '').trim()}|${b.querySelector('.slides-mark').textContent}`);
    return { course: course && course.firstChild.textContent, dots: [...document.querySelectorAll('.slides-course.has-class')].map((b) => b.firstChild.textContent), now: document.getElementById('slidesNow').textContent, rows, marks };
  });
  check('Mở trang: tự chọn khoá IC3 LV3 (lớp 8 học hôm nay) và mở đúng Bài 14', r.course === 'IC3 LV3' && /^Bài 14\./.test(r.now), r);
  check('Chỉ khoá có lớp của tôi được đánh dấu (lớp 3.1 của GV khác bị bỏ)', JSON.stringify(r.dots) === '["IC3 LV3"]', r.dots);
  check('Lớp đang học: 8.3 Hôm nay (✓13 · 14 · 15) trước, rồi 8.4 (✓9 · 10 · 11)', /^8\.3 Hôm nay Bài 13 Bài 14 Bài 15$/.test(r.rows[0] || '') && /^8\.4 .+ Bài 9 Bài 10 Bài 11$/.test(r.rows[1] || ''), r.rows);
  check('Danh sách bài: Bài 14 "Hôm nay · 8.3", Bài 15 "Tiếp theo", Bài 12–13 đã học', r.marks.some((m) => /^Bài 14\.\|.*is-now\|Hôm nay · 8\.3/.test(m)) && r.marks.some((m) => /^Bài 15\.\|.*is-soon\|Tiếp theo · 8\.3/.test(m)) && r.marks.some((m) => /^Bài 12\.\|.*is-done\|$/.test(m)), r.marks);

  // Bấm "Bài 10" của 8.4 → mở bài đó
  await p.evaluate(() => [...document.querySelectorAll('#slidesNear .near-step')].find((b) => b.textContent.trim() === 'Bài 10').click());
  await new Promise((res) => setTimeout(res, 200));
  check('Bấm bước "Bài 10" mở Bài 10', /^Bài 10\./.test(await p.evaluate(() => document.getElementById('slidesNow').textContent)));

  // Đổi khoá khác không có lớp → không hiện khung
  await p.evaluate(() => [...document.querySelectorAll('.slides-course')].find((b) => b.firstChild.textContent === 'MOS Word').click());
  await new Promise((res) => setTimeout(res, 200));
  check('Khoá không có lớp: ẩn khung Lớp đang học', await p.evaluate(() => document.getElementById('slidesNear').hidden));
  await p.evaluate(() => [...document.querySelectorAll('.slides-course')].find((b) => b.firstChild.textContent === 'IC3 LV3').click());
  await new Promise((res) => setTimeout(res, 300));
  check('Quay lại IC3 LV3: mở thẳng bài đang học (Bài 14)', /^Bài 14\./.test(await p.evaluate(() => document.getElementById('slidesNow').textContent)));

  await shot(p, 'tai-lieu-bai-lan-can.png');
  check('Tài liệu năm học: 0 lượt Firebase', !firebaseHosts(p).length, firebaseHosts(p));
  check('Tài liệu năm học: không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();
}
