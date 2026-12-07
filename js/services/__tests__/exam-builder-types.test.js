/* Test: trình soạn đề (js/exam-builder.js) với 3 dạng câu mới tfs · classify · fill.
   Nạp file trong sandbox (DOM giả tối thiểu), kiểm tra: lỗi nhập thiếu, làm sạch, đổi sang câu trang làm bài,
   nạp lại từ link, bảng đáp án in đề, và CHUYỂN TOÀN BỘ câu ngân hàng data/ic3 dạng Đúng/Sai (bảng) · Phân loại ·
   Điền chỗ trống thành câu tự soạn rồi chấm lại — câu chuyển được phải chấm đúng và giữ nguyên số ý / nhóm / chỗ trống.
   Chạy: node js/services/__tests__/exam-builder-types.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..', '..', '..');
let failures = 0;
function eq(label, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + (pass ? '' : '  =>  ' + JSON.stringify(actual) + '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}

// ── Sandbox: window + DOM giả (chỉ đủ để file nạp xong; không vẽ giao diện) ──
const fakeEl = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'style' || k === 'classList' || k === 'dataset' ? fakeEl() : fakeEl()), apply: () => fakeEl(), set: () => true });
const sandbox = {
  console, setTimeout, clearTimeout, TextEncoder, TextDecoder, btoa, atob, Uint8Array, Promise, JSON, Math, Set, Map, Date, Array, Object, String, Number, RegExp, Error, URL,
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  DOMParser: class { parseFromString(html) { return { body: { textContent: String(html).replace(/<[^>]*>/g, '') } }; } },
  document: { getElementById: () => null, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: fakeEl, body: fakeEl(), documentElement: fakeEl(), readyState: 'complete' },
  location: { href: 'http://localhost/ic3-dashboard.html' },
  navigator: {},
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);
['js/core/grading.js', 'js/custom-exam-codec.js', 'js/services/exam-gen-core.js', 'js/exam-builder.js'].forEach((f) => {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
});
const T = sandbox.EduExamBuilder._test;
const E = sandbox.EduCustomExam;
const Gr = sandbox.EduGrading;
const plain = (v) => JSON.parse(JSON.stringify(v)); // thoát khỏi realm của sandbox để so sánh JSON
const slide = (c) => ({ custom: c });
const errs = (c) => T.slideErrors(slide(c));
const grades = (q) => Gr.questionStatus(q, Gr.correctAnswerOf(q)) === 'correct';

// ── Câu mới tạo (trống) phải báo lỗi, không lọt qua ──
['tfs', 'classify', 'fill'].forEach((type) => {
  const c = T.blankCustom(type);
  c.q = c.q || 'Câu hỏi';
  eq(`${type}: câu mới tạo còn trống → có lỗi`, errs(c).length > 0, true);
});

// ── Đúng/Sai nhiều ý ──
const tfs = T.blankCustom('tfs');
Object.assign(tfs, { q: 'Chọn Đúng/Sai', items: ['Có thể mang theo', 'Kết nối không dây', ''], flags: [1, 0, null] });
eq('tfs: ý trống bị bỏ khi làm sạch, giữ đúng cờ của các ý còn lại', [T.cleanCustom(tfs).items, T.cleanCustom(tfs).flags], [['Có thể mang theo', 'Kết nối không dây'], [1, 0]]);
eq('tfs: đủ ý + đủ Đúng/Sai → hợp lệ', errs(tfs), []);
eq('tfs: 1 ý chưa chọn Đúng/Sai → báo đúng ý', errs({ ...tfs, flags: [1, null, null] }), ['Chưa chọn Đúng/Sai cho ý 2']);
eq('tfs: bỏ ý ở giữa không làm lệch cờ', T.cleanCustom({ ...tfs, items: ['a', '', 'c'], flags: [1, 1, 0] }).flags, [1, 0]);

// ── Phân loại ──
const cls = T.blankCustom('classify');
Object.assign(cls, { q: 'Xếp nhóm', zones: ['Phần cứng', 'Phần mềm'], pairs: [['Chuột', 0], ['Word', 1], ['Bàn phím', 0]] });
eq('classify: hợp lệ', errs(cls), []);
eq('classify: làm sạch đổi chỉ số nhóm thành tên nhóm', T.cleanCustom(cls).pairs, [['Chuột', 'Phần cứng'], ['Word', 'Phần mềm'], ['Bàn phím', 'Phần cứng']]);
eq('classify: mục chưa chọn nhóm → báo', errs({ ...cls, pairs: [['Chuột', 0], ['Word', 1], ['Loa', null]] }), ['Mục “Loa” chưa chọn nhóm']);
eq('classify: nhóm chưa có mục → báo', errs({ ...cls, pairs: [['Chuột', 0], ['Bàn phím', 0]] }), ['Nhóm “Phần mềm” chưa có mục nào']);
eq('classify: 2 nhóm trùng tên → báo', errs({ ...cls, zones: ['A', 'a'] }).includes('Có 2 nhóm trùng tên'), true);
eq('classify: 2 mục trùng chữ → báo', errs({ ...cls, pairs: [['x', 0], ['X', 1]] }).includes('Có 2 mục trùng chữ — học sinh không phân biệt được'), true);

// ── Điền chỗ trống ──
const fill = T.blankCustom('fill');
Object.assign(fill, { text: 'HTTP là [[giao thức]] của [[web]].', extra: 'mạng; FTP' });
eq('fill: hợp lệ + tách đáp án nhiễu theo dấu ;', [errs(fill), T.cleanCustom(fill).extra], [[], ['mạng', 'FTP']]);
eq('fill: chưa có chỗ trống → báo', errs({ ...fill, text: 'chưa có' }), ['Chưa có chỗ trống — đặt đáp án đúng trong [[ ]]']);
eq('fill: 1 chỗ trống không nhiễu → báo thiếu lựa chọn', errs({ ...fill, text: 'A là [[b]]', extra: '' }), ['Cần thêm ít nhất 1 đáp án nhiễu để học sinh có lựa chọn']);
eq('fill: ngoặc lẻ → báo', errs({ ...fill, text: 'A [[b]] [[c' }).includes('Dấu [[ ]] chưa đúng cặp'), true);

// ── Làm sạch → link → nạp lại → vẫn hợp lệ, chấm đúng ──
(async () => {
  const exam = { title: 't', cat: 'IC3', level: 'LV1', duration: 0, shuffle: false, theme: null, deadline: 0,
    items: [tfs, cls, fill].map((c) => ({ custom: plain(T.cleanCustom(c)) })) };
  const back = await E.decode(await E.encode(exam));
  const reloaded = back.items.map((it) => T.fixLoaded(plain(Object.assign(T.blankCustom(it.custom.type), it.custom))));
  eq('nạp lại từ link: cả 3 câu vẫn hợp lệ', reloaded.map((c) => errs(c)), [[], [], []]);
  eq('nạp lại từ link: classify trở về chỉ số nhóm', reloaded[1].pairs, [['Chuột', 0], ['Word', 1], ['Bàn phím', 0]]);
  eq('nạp lại từ link: fill giữ đáp án nhiễu dạng chuỗi', reloaded[2].extra, 'mạng; FTP');
  eq('3 câu → câu trang làm bài chấm đúng', reloaded.map((c) => grades(E.toEngineQuestion(plain(T.cleanCustom(c)), 0))), [true, true, true]);

  // ── In đề: câu tự soạn → dạng ngân hàng + bảng đáp án ──
  const keys = reloaded.map((c) => T.keyOf(T.customAsBankQ(c)));
  eq('bảng đáp án: tfs "ĐS" · classify "1a 2b 3a" · fill "1.giao thức; 2.web"', keys, ['ĐS', '1a 2b 3a', '1.giao thức; 2.web']);

  // ── Chuyển TOÀN BỘ câu ngân hàng 4 dạng sang câu tự soạn rồi chấm lại ──
  const want = { truefalse: 'tfs', classify: 'classify', selectfill: 'fill', dragfill: 'fill' };
  const stat = { total: 0, converted: 0, bad: [] };
  const walk = (o, cb) => { if (Array.isArray(o)) o.forEach((v) => walk(v, cb)); else if (o && typeof o === 'object') { if (o.type && o.question && want[o.type]) cb(o); Object.values(o).forEach((v) => walk(v, cb)); } };
  const dir = path.join(ROOT, 'data', 'ic3');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !/manifest|reassign|allkey|ppct|topic/i.test(f));
  files.forEach((f) => {
    let data; try { data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { return; }
    walk(data, (q) => {
      stat.total++;
      const c = T.bankToCustom({ q: plain(q) });
      if (!c) return;
      stat.converted++;
      const clean = plain(T.cleanCustom(Object.assign(T.blankCustom(c.type), c)));
      const e = E.toEngineQuestion(clean, 0);
      const sameShape = e && e.type.replace('dragfill', 'fill').replace('selectfill', 'fill') !== undefined && (
        q.type === 'truefalse' ? e.statements.length === q.statements.length && e.statements.every((s, i) => s.answer === q.statements[i].answer)
        : q.type === 'classify' ? e.zones.length === q.zones.length && e.items.length === q.items.length
        : e.blanks.length === q.blanks.length);
      if (!e || !grades(e) || !sameShape || e.type !== (q.type === 'truefalse' ? 'truefalse' : q.type)) stat.bad.push(q.uid || q.question.slice(0, 40));
    });
  });
  console.log(`INFO  ngân hàng: ${stat.total} câu 3 dạng này, chuyển được ${stat.converted} (${stat.total - stat.converted} câu chỉ dùng nguyên bản: có ảnh trong thẻ / vượt giới hạn)`);
  eq('ngân hàng: mọi câu chuyển được đều chấm đúng và giữ nguyên số ý / nhóm / chỗ trống', stat.bad.slice(0, 5), []);
  eq('ngân hàng: chuyển được phần lớn câu (> 80%)', stat.converted / Math.max(1, stat.total) > 0.8, true);
  process.exit(failures ? 1 : 0);
})();
