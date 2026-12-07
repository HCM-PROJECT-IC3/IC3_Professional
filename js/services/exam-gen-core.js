/* ============================================================
   js/services/exam-gen-core.js — soạn đề TỰ ĐỘNG từ nội dung giáo viên dán vào (hàm THUẦN: không DOM, không mạng).
   Dùng bởi trình soạn đề (js/exam-builder.js → hộp "Nhập nhanh" và "Tạo câu từ thuật ngữ").

   Nguyên tắc: chỉ ghép/xáo từ CHÍNH dữ liệu giáo viên đưa, không tự bịa nội dung →
   mọi câu sinh ra đều có đáp án đúng duy nhất, đáp án nhiễu lấy từ các mục khác của cùng danh sách và
   luôn khác đáp án đúng (so không phân biệt hoa/thường, dấu cách thừa).

   1) parseGlossary(text)      "Thuật ngữ – Định nghĩa" (mỗi dòng 1 mục; Tab, " – ", " - ", " = " hoặc ":") → { rows, skipped }
   2) glossaryToChoice(rows)   → câu trắc nghiệm 4 đáp án (hỏi khái niệm từ định nghĩa, hoặc ngược lại)
   3) glossaryToMatching(rows) → các câu nối cặp (mỗi câu 3-8 cặp)
   4) parseSpecialBlock(lines) cú pháp Word cho 3 dạng mới của "Nhập nhanh":
        Đúng/Sai nhiều ý:  "ĐS: câu dẫn" rồi mỗi dòng "+ ý đúng" / "- ý sai"
        Phân loại:         "PL: câu dẫn" rồi mỗi dòng "Tên nhóm: mục 1; mục 2"
        Điền chỗ trống:    câu có [[đáp án]] ở chỗ trống; dòng "Nhiễu: a; b" (tuỳ chọn); mở đầu "[KÉO]" = kéo-thả
   Câu trả về ở dạng "nháp của trình soạn" (xem blankCustom trong exam-builder.js).
   Test: node js/services/__tests__/exam-gen-core.test.js
   ============================================================ */
(function (root) {
  'use strict';

  const MAX_TEXT = 300;      // khớp maxlength ô đáp án của trình soạn
  const MAX_ROWS = 8;        // số cặp nối tối đa / câu
  const MAX_BLANKS = 6;
  const MAX_ZONES = 4;
  const MAX_CLASSIFY_ITEMS = 10;

  const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const norm = (s) => clean(s).toLowerCase();
  const FILL_RE = /\[\[([^\[\]]+?)\]\]/g; // giống js/custom-exam-codec.js → parseFill
  const fillCount = (text) => (String(text || '').match(FILL_RE) || []).length;

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor((rng || Math.random)() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ── 1) Danh sách thuật ngữ ──
  function splitLine(line) {
    if (line.includes('\t')) { const p = line.split('\t'); return [p[0], p.slice(1).join(' ')]; }
    for (const sep of [' – ', ' — ', ' - ', ' = ', ':']) {
      const i = line.indexOf(sep);
      if (i > 0) return [line.slice(0, i), line.slice(i + sep.length)];
    }
    return null;
  }
  /** Mỗi dòng 1 mục "thuật ngữ – định nghĩa". Bỏ dòng thiếu 1 vế, trùng thuật ngữ HOẶC trùng định nghĩa
   *  (trùng thì câu hỏi có 2 đáp án đúng → mơ hồ). skipped = số dòng bị bỏ. */
  function parseGlossary(text) {
    const rows = [];
    const terms = new Set();
    const defs = new Set();
    let skipped = 0;
    String(text || '').replace(/\r/g, '').split('\n').forEach((line) => {
      if (!line.trim()) return;
      const m = splitLine(line);
      const term = m && clean(m[0]).replace(/^(?:[-*•]\s*|\d+\s*[.)]\s*)/, '');
      const def = m && clean(m[1]);
      if (!term || !def || term.length > MAX_TEXT || def.length > MAX_TEXT || terms.has(norm(term)) || defs.has(norm(def))) { skipped++; return; }
      terms.add(norm(term));
      defs.add(norm(def));
      rows.push({ term, def });
    });
    return { rows, skipped };
  }

  // ── 2) Trắc nghiệm từ thuật ngữ ──
  /** direction: 'def2term' (cho định nghĩa, chọn khái niệm) | 'term2def' (cho khái niệm, chọn định nghĩa).
   *  Cần >= 3 mục; số đáp án = min(options, số mục). */
  function glossaryToChoice(rows, opts) {
    const o = Object.assign({ direction: 'def2term', options: 4, rng: Math.random }, opts || {});
    const list = (rows || []).filter((r) => r && r.term && r.def);
    if (list.length < 3) return [];
    const n = Math.max(3, Math.min(6, o.options, list.length));
    const out = [];
    list.forEach((r, idx) => {
      const ans = o.direction === 'term2def' ? r.def : r.term;
      const pool = list.filter((x, k) => k !== idx).map((x) => (o.direction === 'term2def' ? x.def : x.term)).filter((t) => norm(t) !== norm(ans));
      const wrong = shuffle(pool, o.rng).slice(0, n - 1);
      if (wrong.length < n - 1) return;
      const options = shuffle([ans, ...wrong], o.rng);
      out.push({
        type: 'single',
        q: o.direction === 'term2def' ? `“${r.term}” có nghĩa là gì?` : `Khái niệm nào được mô tả: “${r.def}”?`,
        options,
        correct: [options.indexOf(ans)],
        expl: `${r.term}: ${r.def}`.slice(0, 600),
      });
    });
    return out;
  }

  // ── 3) Nối cặp từ thuật ngữ ──
  /** Chia danh sách (đã xáo) thành các câu nối cặp ~size cặp; phần dư < 3 gộp vào câu trước (tối đa 8 cặp). */
  function glossaryToMatching(rows, opts) {
    const o = Object.assign({ size: 4, rng: Math.random }, opts || {});
    const list = shuffle((rows || []).filter((r) => r && r.term && r.def), o.rng);
    const size = Math.max(3, Math.min(MAX_ROWS, o.size));
    if (list.length < 3) return [];
    const groups = [];
    for (let i = 0; i < list.length; i += size) groups.push(list.slice(i, i + size));
    if (groups.length > 1 && groups[groups.length - 1].length < 3) {
      const last = groups.pop();
      const prev = groups[groups.length - 1];
      if (prev.length + last.length <= MAX_ROWS) prev.push(...last); else groups.push(last);
    }
    return groups.filter((g) => g.length >= 2).map((g) => ({
      type: 'matching', q: 'Nối mỗi khái niệm với mô tả đúng.', pairs: g.map((r) => [r.term, r.def]), expl: '',
    }));
  }

  // ── 4) Cú pháp Word cho 3 dạng mới ──
  const EXPL_RE = /^(giải thích|giai thich|gt)\s*[:：]\s*(.*)$/i;
  const TFS_RE = /^(đs|ds|đúng\s*\/\s*sai|dung\s*\/\s*sai)\s*[:：]\s*(.*)$/i;
  const CLS_RE = /^(pl|phân loại|phan loai)\s*[:：]\s*(.*)$/i;
  const EXTRA_RE = /^(nhiễu|nhieu|đáp án nhiễu|dap an nhieu)\s*[:：]\s*(.*)$/i;

  /** lines: các dòng đã trim, không rỗng của 1 khối. Trả:
   *   null = không phải dạng mới (để parser cũ xử lý) · { error: true } = đúng dạng nhưng thiếu/sai · { c } = câu hợp lệ. */
  function parseSpecialBlock(lines) {
    if (!lines || !lines.length) return null;
    let expl = '';
    const body = [];
    lines.forEach((l) => { const e = l.match(EXPL_RE); if (e) expl = e[2]; else body.push(l); });
    if (!body.length) return null;
    const first = body[0];

    let m = first.match(TFS_RE);
    if (m) {
      const items = [];
      const flags = [];
      body.slice(1).forEach((l) => {
        const x = l.match(/^([+\-−–])\s*(.+)$/);
        if (x) { items.push(clean(x[2])); flags.push(x[1] === '+' ? 1 : 0); }
      });
      if (!clean(m[2]) || items.length < 2 || items.length > MAX_ROWS) return { error: true };
      return { c: { type: 'tfs', q: clean(m[2]), items, flags, expl } };
    }

    m = first.match(CLS_RE);
    if (m) {
      const zones = [];
      const pairs = [];
      const seen = new Set();
      let bad = !clean(m[2]);
      body.slice(1).forEach((l) => {
        const i = l.indexOf(':') >= 0 ? l.indexOf(':') : l.indexOf('：');
        if (i <= 0) { bad = true; return; }
        const zone = clean(l.slice(0, i));
        if (!zone || zones.some((z) => norm(z) === norm(zone))) { bad = true; return; }
        zones.push(zone);
        l.slice(i + 1).split(/[;；]/).map(clean).filter(Boolean).forEach((t) => {
          if (seen.has(norm(t))) { bad = true; return; }
          seen.add(norm(t));
          pairs.push([t, zones.length - 1]);
        });
      });
      if (bad || zones.length < 2 || zones.length > MAX_ZONES || pairs.length < 2 || pairs.length > MAX_CLASSIFY_ITEMS) return { error: true };
      if (zones.some((z, zi) => !pairs.some((p) => p[1] === zi))) return { error: true };
      return { c: { type: 'classify', q: clean(m[2]), zones, pairs, expl } };
    }

    if (body.some((l) => l.includes('[['))) {
      let drag = false;
      let extra = '';
      const textLines = [];
      body.forEach((l) => {
        const x = l.match(EXTRA_RE);
        if (x) extra = x[2]; else textLines.push(l);
      });
      let text = textLines.join('\n');
      if (/^\[(kéo|keo|drag)\]\s*/i.test(text)) { drag = true; text = text.replace(/^\[(kéo|keo|drag)\]\s*/i, ''); }
      const n = fillCount(text);
      if (n < 1 || n > MAX_BLANKS || text.length > 1200) return { error: true };
      const extras = extra.split(/[;；]/).map(clean).filter(Boolean);
      return { c: { type: 'fill', q: drag ? 'Kéo từ thích hợp vào chỗ trống.' : 'Chọn từ thích hợp điền vào chỗ trống.', text, extra: extras.join('; '), mode: drag ? 'drag' : 'select', expl } };
    }
    return null;
  }

  const api = { parseGlossary, glossaryToChoice, glossaryToMatching, parseSpecialBlock, fillCount };
  root.EduExamGen = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
