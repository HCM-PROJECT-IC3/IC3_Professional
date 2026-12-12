/* Câu không phải trắc nghiệm của Đấu trường: đổi từ ngân hàng thật, chấm, trộn, không lộ đáp án.
   Chạy: node js/arena/__tests__/arena-kinds-core.test.js */
const fs = require('fs'), path = require('path');
const X = global.EduArenaKindsCore = require('../arena-kinds-core.js');
require('../arena-core.js'); require('../arena-room-core.js');
const C = global.EduArenaCore;
const R = global.EduArenaRoomCore;
let bad = 0, n = 0;
const ok = (name, v, info) => { n++; if (!v) { bad++; console.error('✗ ' + name + (info === undefined ? '' : ': ' + JSON.stringify(info))); } };
const one = (q, k) => X.convert(q, new Set([k]))[0];

// Đổi dạng
const tf = one({ type: 'truefalse', question: 'Chọn Đúng hoặc Sai', statements: [{ text: '_____ Chuột là thiết bị vào', answer: 'true' }, { text: 'Loa là thiết bị vào', answer: 'false' }, { text: 'Máy in là thiết bị ra', answer: 'true' }] }, 'sort');
ok('đúng/sai thành vuốt thẻ, Sai bên trái', tf && tf.options.join() === 'Sai,Đúng' && tf.correct.join() === '1,0,1', tf);
ok('bỏ gạch dưới thừa ở đầu thẻ', (tf.rows || [])[0] === 'Chuột là thiết bị vào', tf.rows);
const single = (question, a) => ({ type: 'single', question, options: [a, 'x', 'y', 'z'], correct: [a] });
ok('1 đáp án ngắn thành ghép chữ', (one(single('Thiết bị nào dùng để gõ chữ?', 'Bàn phím'), 'word') || {}).gaps.join() === '3,4');
ok('phím tắt thành ghép phím', (one(single('Tổ hợp phím nào để sao chép?', 'Ctrl + C'), 'word') || {}).tokens.join() === 'Ctrl,C');
ok('câu phải nhìn phương án thì giữ trắc nghiệm', !one(single('Thiết bị nào sau đây là thiết bị vào?', 'Bàn phím'), 'word'));
ok('đề đã lộ đáp án thì không ghép chữ', !one(single('Bàn phím dùng để làm gì?', 'Bàn phím'), 'word'));

// Bấm vào hình
const spot = { kind: 'spot', need: 2, options: [], correct: [0, 1], areas: [{ x: 0, y: 0, w: 10, h: 10, ok: true }, { x: 50, y: 50, w: 10, h: 10, ok: true }, { x: 80, y: 0, w: 10, h: 10, ok: false }] };
const pin = X.pinOf;
ok('2 ghim đúng 2 vùng, thứ tự nào cũng được', X.grade(spot, [pin(55, 55), pin(5, 5)]));
ok('2 ghim chung 1 vùng không được tính đúng', !X.grade(spot, [pin(4, 4), pin(6, 6)]));
ok('ghim sai vùng', !X.grade(spot, [pin(5, 5), pin(85, 5)]) && X.partial(spot, [pin(5, 5), pin(85, 5)]).right === 1);
// Ghép chữ: 2 ô cùng chữ thì ô nào cũng được
const word = { kind: 'word', options: ['A', 'B', 'A'], correct: [0, 1, 2], need: 3, gaps: [3], unit: 'chu' };
ok('chữ trùng nhau đổi chỗ vẫn đúng', X.grade(word, [2, 1, 0]) && !X.grade(word, [1, 0, 2]));
[null, [], [0], [0, 1, 9], ['0', 1, 2], 'abc', [0, 0, 0]].forEach((a) => ok('đáp án hỏng không làm lỗi ' + JSON.stringify(a), X.grade(word, a) === false && X.partial(word, a).right <= 3));

// Cả ngân hàng: câu nào đổi được cũng tự chấm đúng, gửi cho học sinh không kèm đáp án
const all = [], dir = path.join(__dirname, '../../../data/ic3');
const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x.type && x.question !== undefined) all.push(x); else Object.values(x).forEach(walk); } };
fs.readdirSync(dir).filter((f) => f.endsWith('.json')).forEach((f) => walk(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))));
const rng = C.rngFrom(5), cnt = {};
let wrong = 0, leak = 0, empty = 0;
all.forEach((q) => X.KINDS.forEach((k) => X.convert(q, new Set([k])).forEach((c) => {
  const m = X.finalize(c, rng); cnt[k] = (cnt[k] || 0) + 1;
  const right = k === 'spot' ? m.correct.map((i) => pin(m.areas[i].x + m.areas[i].w / 2, m.areas[i].y + m.areas[i].h / 2)) : m.correct;
  if (!X.grade(m, right)) wrong++;
  const pub = X.fields(m, false);
  if (['correct', 'areas', 'tokens', 'expl'].some((f) => f in pub)) leak++;
  if (!m.text || (m.rows && m.rows.some((r, i) => !r && !(m.imgs && m.imgs[i])))) empty++;
})));
ok('mỗi câu tự chấm đáp án của mình là đúng', wrong === 0, wrong);
ok('dữ liệu gửi học sinh không có đáp án', leak === 0, leak);
ok('không có thẻ trống', empty === 0, empty);
ok('đủ 4 dạng từ ngân hàng', X.KINDS.every((k) => cnt[k] > 0), cnt);

// Trộn: trắc nghiệm không chiếm hết trận, trận nào cũng đủ số câu
let choice = 0, total = 0;
for (let s = 1; s <= 40; s++) { const d = C.buildDeck(all, C.rngFrom(s), 10, C.KINDS); ok('đủ 10 câu', d.length === 10, d.length); d.forEach((q) => { total++; if (C.kindOf(q) === 'choice') choice++; }); }
ok('trắc nghiệm dưới một nửa', choice / total < 0.5, choice / total);
ok('chỉ bật trắc nghiệm thì chỉ ra trắc nghiệm', C.buildDeck(all, C.rngFrom(3), 10, ['choice']).every((q) => C.kindOf(q) === 'choice'));
ok('phòng chơi nạp được lõi dạng câu mới', typeof R.limitMs === 'function');

console.log(bad ? `✗ ${bad}/${n} sai` : `✓ ${n} kiểm tra đạt`);
if (bad) process.exitCode = 1;
