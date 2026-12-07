/* Test: js/services/exam-gen-core.js — soạn đề tự động từ thuật ngữ + cú pháp 3 dạng mới của "Nhập nhanh".
   Chạy: node js/services/__tests__/exam-gen-core.test.js — thuần, không mạng, không DOM. */
'use strict';
const path = require('path');
const G = require(path.join(__dirname, '..', 'exam-gen-core.js'));
let failures = 0;
function eq(label, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + (pass ? '' : '  =>  ' + JSON.stringify(actual) + '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
// rng cố định để test lặp lại được
function seeded(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

// ── parseGlossary ──
const g = G.parseGlossary('RAM - Bộ nhớ tạm\nROM: Bộ nhớ chỉ đọc\n1. CPU\tBộ xử lý trung tâm\n- USB = Cổng kết nối\nRAM - Trùng thuật ngữ\nGPU - Bộ nhớ tạm\nThiếu vế\n\nHDD – Ổ cứng');
eq('glossary: đọc 5 mục, bỏ 3 dòng (trùng thuật ngữ / trùng định nghĩa / thiếu vế)', [g.rows.length, g.skipped], [5, 3]);
eq('glossary: bỏ số thứ tự / gạch đầu dòng, hiểu Tab và dấu =', g.rows.map((r) => r.term), ['RAM', 'ROM', 'CPU', 'USB', 'HDD']);

// ── trắc nghiệm ──
const rows = g.rows;
const choice = G.glossaryToChoice(rows, { direction: 'def2term', rng: seeded(1) });
eq('choice: mỗi mục 1 câu', choice.length, rows.length);
eq('choice: đáp án đúng nằm trong lựa chọn và đúng khái niệm', choice.every((c, i) => c.options[c.correct[0]] === rows[i].term), true);
eq('choice: 4 đáp án, không trùng nhau', choice.every((c) => c.options.length === 4 && new Set(c.options.map((o) => o.toLowerCase())).size === 4), true);
const t2d = G.glossaryToChoice(rows, { direction: 'term2def', rng: seeded(2) });
eq('choice term2def: đáp án đúng là định nghĩa của mục', t2d.every((c, i) => c.options[c.correct[0]] === rows[i].def), true);
eq('choice: ít hơn 3 mục → không sinh câu', G.glossaryToChoice(rows.slice(0, 2)), []);
eq('choice: chỉ 3 mục → 3 đáp án', G.glossaryToChoice(rows.slice(0, 3), { rng: seeded(3) }).every((c) => c.options.length === 3), true);

// ── nối cặp ──
const many = [];
for (let i = 1; i <= 11; i++) many.push({ term: 'T' + i, def: 'D' + i });
const mt = G.glossaryToMatching(many, { size: 4, rng: seeded(4) });
eq('matching: 11 mục chia 4+4+3', mt.map((m) => m.pairs.length), [4, 4, 3]);
eq('matching: dùng đủ 11 mục, không mất không lặp', mt.flatMap((m) => m.pairs.map((p) => p[0])).sort(), many.map((r) => r.term).sort());
eq('matching: cặp giữ đúng thuật ngữ ↔ định nghĩa', mt.every((m) => m.pairs.every(([t, d]) => d === 'D' + t.slice(1))), true);
eq('matching: phần dư < 3 gộp vào câu trước (10 mục, size 4 → 4+6)', G.glossaryToMatching(many.slice(0, 10), { size: 4, rng: seeded(5) }).map((m) => m.pairs.length), [4, 6]);

// ── cú pháp 3 dạng mới ──
const tfs = G.parseSpecialBlock(['ĐS: Chọn Đúng hoặc Sai cho mỗi ý về USB.', '+ Có thể mang theo.', '+ Có không gian lưu trữ.', '- Kết nối không dây.', 'Giải thích: USB là thiết bị lưu trữ.']);
eq('tfs: đọc đúng ý và cờ Đúng/Sai', [tfs.c.type, tfs.c.items.length, tfs.c.flags, tfs.c.expl], ['tfs', 3, [1, 1, 0], 'USB là thiết bị lưu trữ.']);
eq('tfs: thiếu ý → lỗi', G.parseSpecialBlock(['ĐS: Câu dẫn', '+ chỉ một ý']), { error: true });
const cls = G.parseSpecialBlock(['PL: Xếp vào đúng nhóm.', 'Phần cứng: Bàn phím; Chuột', 'Phần mềm: Word; Excel']);
eq('classify: 2 nhóm, 4 mục, chỉ số nhóm đúng', [cls.c.zones, cls.c.pairs], [['Phần cứng', 'Phần mềm'], [['Bàn phím', 0], ['Chuột', 0], ['Word', 1], ['Excel', 1]]]);
eq('classify: mục trùng chữ giữa 2 nhóm → lỗi', G.parseSpecialBlock(['PL: x', 'A: a; b', 'B: b; c']), { error: true });
eq('classify: nhóm không có mục → lỗi', G.parseSpecialBlock(['PL: x', 'A: a; b', 'B:']), { error: true });
eq('classify: chỉ 1 nhóm → lỗi', G.parseSpecialBlock(['PL: x', 'A: a; b; c']), { error: true });
const fill = G.parseSpecialBlock(['Giao thức [[HTTP]] dùng để truyền [[trang web]].', 'Nhiễu: FTP; SMTP']);
eq('fill: giữ câu, nhiễu tách bằng dấu ;', [fill.c.type, fill.c.text, fill.c.extra, fill.c.mode], ['fill', 'Giao thức [[HTTP]] dùng để truyền [[trang web]].', 'FTP; SMTP', 'select']);
eq('fill: [KÉO] → chế độ kéo-thả, bỏ dấu hiệu', [G.parseSpecialBlock(['[KÉO] Máy tính có [[CPU]].']).c.mode, G.parseSpecialBlock(['[KÉO] Máy tính có [[CPU]].']).c.text], ['drag', 'Máy tính có [[CPU]].']);
eq('fill: quá 6 chỗ trống → lỗi', G.parseSpecialBlock(['[[a]] [[b]] [[c]] [[d]] [[e]] [[f]] [[g]]']), { error: true });
eq('khối thường (trắc nghiệm) → null để parser cũ xử lý', G.parseSpecialBlock(['Câu 1: x?', 'A. a', '*B. b']), null);

process.exit(failures ? 1 : 0);
