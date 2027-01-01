// Dễ tiếp cận: axe-core đo WCAG 2.2 mức A + AA trên mọi trang trong trang/ (máy tính, điện thoại), sảnh khi em đã chọn tên,
// màn làm bài và trang Tự học, nền sáng / tối. Theo quy trình skill "accessibility" (addyosmani/web-quality-skills, MIT): đo trang thật rồi sửa chỗ lỗi.
// Trang cần đăng nhập chỉ đo được phần trước đăng nhập. Máy chỉ bắt được một phần lỗi, không thay cho người dùng thử bàn phím và máy đọc màn hình.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import duongDan from '../../../scripts/duong-dan.js';
import { seed } from './_helpers.mjs';
import { SCHOOL_CODE_SEED } from './trang-chu.mjs';

const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const LUAT = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
// Màu quy ước theo file Excel lịch giảng dạy của trường (hàng tiêu đề cam, ô loại hình): giữ nguyên, không tính lỗi tương phản
const NGOAI_LE = [['.dash-matrix th'], ['.dash-chip']];
// live-quiz.html chỉ chuyển sang arena.html
const BO = new Set(['live-quiz.html']);
const nay = Date.now(), EM = { eduquiz_school_code_v1: SCHOOL_CODE_SEED, eduquiz_me_v1: { s: 'TH Thử Nghiệm', c: '4A1', at: nay, n: 'Học sinh B', nAt: nay } };

/** Mở thẳng màn làm bài bằng câu giả, đã chọn một đáp án. */
const lamBai = (p) => p.evaluate(() => {
  const raw = [{ type: 'single', question: 'Thiết bị nào dùng để gõ chữ?', options: ['Bàn phím', 'Màn hình', 'Loa', 'Máy in'], correct: ['Bàn phím'] }, { type: 'single', question: 'Câu thứ hai', options: ['Một', 'Hai'], correct: ['Một'] }];
  State.questions = prepareQuestions(raw, { keepOrder: true }); State.examMode = 'practice'; State.session = { qTimes: {}, qStart: {}, clicks: 0, gameBreakPoints: [], gameBreaksDone: new Set() };
  document.getElementById('lobby').style.display = 'none'; document.getElementById('exam').style.display = 'flex'; buildSidebar(); renderQuestion(0); document.querySelector('#exam .option-btn').click();
});

export default async function ({ base, root, page, check, sleep }) {
  const viec = [];
  for (const w of [1366, 375]) {
    for (const f of duongDan.cacTrang(root).filter((x) => !BO.has(x))) viec.push({ ten: f, w });
    for (const nen of ['light', 'dark']) { viec.push({ ten: 'index.html', w, nen, them: 'đã chọn tên' }); viec.push({ ten: 'index.html', w, nen, them: 'làm bài', lam: lamBai }); }
    for (const h of ['#lop-3', '#lop-3-bai-1', '#phu-huynh']) for (const t of ['tu-hoc.html', 'tu-hoc-toan.html']) viec.push({ ten: t + h, w });
  }
  const tong = viec.length, hong = [];
  const chay = async () => {
    for (let v; (v = viec.shift());) {
      const p = await page({ width: v.w, height: 768 });
      try {
        if (v.nen) await seed(p, base, { ...EM, eduquiz_theme: v.nen });
        await p.goto(base + v.ten, { waitUntil: 'load', timeout: 60000 }); await sleep(1500);
        if (v.lam) { await v.lam(p); await sleep(600); }
        await p.waitForFunction(() => !document.getElementById('edu-guard-overlay'), { timeout: 8000 }).catch(() => {}); // màn kiểm tra đăng nhập mờ dần
      // Hiệu ứng hiện dần làm chữ mờ tạm: chờ xong mới đo (hiệu ứng lặp mãi thì bỏ qua)
      await p.evaluate(() => Promise.race([Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished)), new Promise((r) => setTimeout(r, 3000))]));
      await p.evaluate(AXE);
        const doLoi = () => p.evaluate(async (l, bo) => (await axe.run({ include: [document], exclude: bo }, { runOnly: l, resultTypes: ['violations'] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 15).map((n) => `${n.target.join(' ')} (${((n.any[0] || n.all[0] || n.none[0])?.message || '').slice(0, 130)})`).join(' | ')}`), LUAT, NGOAI_LE);
        // Sân trường có người đi lại, có lúc đứng trước một nút: một ván ô ăn quan đứng yên hơn 8 giây. Chỉ tính nút còn nguyên lỗi đó sau 6 lần đo lại, cách nhau 3 giây (hết lỗi thì dừng ngay)
        let loi = await doLoi();
        for (let k = 0; k < 6 && loi.length && v.ten === 'arena.html'; k++) { await sleep(3000); const sau = await doLoi(), nut = (x) => x.slice(x.indexOf(': ') + 2).split(' | '), ten = (n) => n.split(' (')[0]; loi = loi.map((x) => { const luat = x.split(':')[0], y = sau.find((z) => z.split(':')[0] === luat), co = new Set(y ? nut(y).map(ten) : []), con = nut(x).filter((n) => co.has(ten(n))); return con.length ? `${luat}: ${con.join(' | ')}` : ''; }).filter(Boolean); }
        // axe chỉ báo nút nhỏ khi có người đứng cạnh: đo thẳng mọi chỗ bấm trong sân để không lúc báo lúc không
        if (v.ten === 'arena.html') { const nho = await p.evaluate(() => [...document.querySelectorAll('.sn-cho')].map((b) => [b.dataset.cho, b.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 24 || r.height < 24)).map(([id, r]) => `${id} ${Math.round(r.width)}x${Math.round(r.height)}`)); if (nho.length) loi.push('chỗ bấm dưới 24px: ' + nho.join(', ')); }
        if (loi.length) hong.push([[v.ten, v.w, v.nen, v.them].filter(Boolean).join(' '), ...loi]);
      } catch (e) { hong.push([v.ten, v.w, 'không đo được: ' + e.message.slice(0, 120)]); }
      await p.closeAll();
    }
  };
  await Promise.all([chay(), chay(), chay()]);
  if (process.env.E2E_SHOTS) fs.writeFileSync(process.env.E2E_SHOTS + '/tiep-can.json', JSON.stringify(hong, null, 1)); // báo cáo đầy đủ
  check(`axe WCAG 2.2 A + AA: ${tong} lượt đo, không có lỗi`, !hong.length, hong);
}
