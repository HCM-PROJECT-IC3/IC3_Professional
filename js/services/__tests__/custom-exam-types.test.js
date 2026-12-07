/* Test: 3 dạng câu tự soạn mới trong js/custom-exam-codec.js (tfs · classify · fill).
   Mỗi câu đổi sang câu của trang làm bài phải CHẤM ĐÚNG khi trả lời đúng đáp án (đối chiếu js/core/grading.js)
   và link phải mã hoá → giải mã nguyên vẹn. Chạy: node js/services/__tests__/custom-exam-types.test.js */
'use strict';
const path = require('path');
global.window = global;
require(path.join(__dirname, '..', '..', 'custom-exam-codec.js'));
const E = global.EduCustomExam;
const Gr = require(path.join(__dirname, '..', '..', 'core', 'grading.js'));
let failures = 0;
function eq(label, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + (pass ? '' : '  =>  ' + JSON.stringify(actual) + '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
const grades = (q) => Gr.questionStatus(q, Gr.correctAnswerOf(q)) === 'correct';
const grid = (q) => Object.fromEntries((q.statements || []).map((s, j) => [j, s.answer === 'true' ? 'false' : 'true']));

// ── Đúng/Sai nhiều ý ──
const tfs = { type: 'tfs', q: 'Chọn Đúng/Sai', items: ['Có thể mang theo', 'Kết nối không dây'], flags: [1, 0], expl: 'USB' };
const qt = E.toEngineQuestion(tfs, 0);
eq('tfs → truefalse, 2 ý đúng thứ tự', [qt.type, qt.statements.map((s) => s.answer)], ['truefalse', ['true', 'false']]);
eq('tfs: trả lời đúng → "correct"; trả lời ngược → "incorrect"', [grades(qt), Gr.questionStatus(qt, grid(qt))], [true, 'incorrect']);
eq('tfs: thiếu Đúng/Sai ở 1 ý → câu lỗi (null)', E.toEngineQuestion({ ...tfs, flags: [1, null] }, 0), null);
eq('tfs: 2 ý trùng chữ → null', E.toEngineQuestion({ ...tfs, items: ['a', 'A'], flags: [1, 0] }, 0), null);
eq('tfs: chỉ 1 ý → null', E.toEngineQuestion({ ...tfs, items: ['a'], flags: [1] }, 0), null);

// ── Phân loại ──
const cls = { type: 'classify', q: 'Xếp nhóm', zones: ['Phần cứng', 'Phần mềm'], pairs: [['Chuột', 'Phần cứng'], ['Word', 'Phần mềm'], ['Bàn phím', 'Phần cứng']] };
const qc = E.toEngineQuestion(cls, 1);
eq('classify: nhóm + mục đúng nhóm', [qc.type, qc.zones, qc.items.map((i) => i.zone)], ['classify', ['Phần cứng', 'Phần mềm'], ['Phần cứng', 'Phần mềm', 'Phần cứng']]);
eq('classify: chấm đúng', grades(qc), true);
eq('classify: mục gán nhóm không tồn tại bị bỏ → còn < 2 mục → null', E.toEngineQuestion({ ...cls, pairs: [['a', 'X'], ['b', 'Phần cứng']] }, 0), null);
eq('classify: 2 mục trùng chữ → null (chấm theo chữ sẽ sai)', E.toEngineQuestion({ ...cls, pairs: [['a', 'Phần cứng'], ['A', 'Phần mềm']] }, 0), null);
eq('classify: 1 nhóm → null', E.toEngineQuestion({ ...cls, zones: ['Phần cứng'] }, 0), null);

// ── Điền chỗ trống ──
const fill = { type: 'fill', q: 'Điền', text: 'HTTP là [[giao thức]] của [[web]].', extra: ['mạng'], mode: 'select' };
const qs = E.toEngineQuestion(fill, 2);
eq('fill select: đoạn văn + chỗ trống + ngân hàng từ', [qs.type, qs.segments, qs.blanks, qs.wordBank], ['selectfill', ['HTTP là ', ' của ', '.'], ['giao thức', 'web'], ['giao thức', 'web', 'mạng']]);
eq('fill: chấm đúng', grades(qs), true);
eq('fill drag: type dragfill', E.toEngineQuestion({ ...fill, mode: 'drag' }, 2).type, 'dragfill');
eq('fill: không có chỗ trống → null', E.toEngineQuestion({ ...fill, text: 'không có chỗ trống' }, 0), null);
eq('fill: chỉ 1 lựa chọn (1 chỗ trống, không nhiễu) → null', E.toEngineQuestion({ ...fill, text: 'A là [[b]]', extra: [] }, 0), null);
eq('fill: đáp án nhiễu trùng đáp án đúng chỉ tính 1 lần', E.toEngineQuestion({ ...fill, extra: ['WEB', 'mạng'] }, 0).wordBank, ['giao thức', 'web', 'mạng']);
eq('fill: parseFill tách đúng', E.parseFill('a [[b]] c [[d]]'), { segments: ['a ', ' c ', ''], blanks: ['b', 'd'] });

// ── An toàn: nội dung bị escape (link ai cũng tạo được) ──
const evil = E.toEngineQuestion({ type: 'fill', q: '<img src=x onerror=alert(1)>', text: 'x [[<b>y</b>]]', extra: ['<i>z</i>'], mode: 'select' }, 0);
eq('escape: không còn thẻ HTML trong câu hỏi / đoạn văn / từ', /[<>]/.test(JSON.stringify([evil.question, evil.segments, evil.blanks, evil.wordBank])), false);
eq('escape: câu chấm vẫn đúng sau escape', grades(evil), true);

// ── Không dùng được cho "Chơi trực tiếp" (chỉ trắc nghiệm 1 đáp án) ──
eq('toLiveQuestion: 3 dạng mới → null', [tfs, cls, fill].map((c) => E.toLiveQuestion({ custom: c })), [null, null, null]);

// ── Link: mã hoá → giải mã nguyên vẹn, kèm dạng cũ ──
(async () => {
  const exam = { title: 'Thử', desc: '', cat: 'IC3', level: 'LV1', duration: 0, shuffle: false, theme: null, deadline: 0,
    items: [{ custom: tfs }, { custom: cls }, { custom: fill }, { custom: { type: 'single', q: 'q?', options: ['a', 'b'], correct: [1] } }] };
  const back = await E.decode(await E.encode(exam));
  eq('link: giữ đủ 4 câu', back.items.length, 4);
  eq('link: tfs giữ items + flags', [back.items[0].custom.items, back.items[0].custom.flags], [tfs.items, tfs.flags]);
  eq('link: classify giữ nhóm + cặp', [back.items[1].custom.zones, back.items[1].custom.pairs], [cls.zones, cls.pairs]);
  eq('link: fill giữ chữ + nhiễu + chế độ', [back.items[2].custom.text, back.items[2].custom.extra, back.items[2].custom.mode], [fill.text, fill.extra, 'select']);
  eq('link: câu dạng cũ không đổi', back.items[3].custom, { type: 'single', q: 'q?', options: ['a', 'b'], correct: [1] });
  // Link bị sửa tay: loại không hợp lệ bị bỏ, không làm hỏng cả đề
  const o = { v: 2, t: 'x', c: 'IC3', l: 'LV1', du: 0, s: 0, m: [], q: [{ t: 'zzz', q: 'x' }, { t: 'fill', q: 'ok', x: 'a [[b]]', d: ['c'] }] };
  const raw = '2j' + Buffer.from(JSON.stringify(o)).toString('base64url');
  const dec = await E.decode(raw);
  eq('link lạ: bỏ loại không biết, giữ câu hợp lệ', dec.items.map((i) => i.custom.type), ['fill']);
  process.exit(failures ? 1 : 0);
})();
