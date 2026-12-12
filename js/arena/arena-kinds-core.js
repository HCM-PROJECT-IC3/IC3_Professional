/* ============================================================
   js/arena/arena-kinds-core.js — LOGIC THUẦN của 4 dạng câu không phải trắc nghiệm (nạp TRƯỚC arena-core.js):
     sort  Vuốt thẻ       mỗi ý là 1 thẻ, vuốt/bấm vào đúng nhóm:  { rows, imgs?, options: tên nhóm, correct:[nhóm của từng thẻ] }
     fill  Điền từ        bấm từ vào chỗ trống trong câu:          { segs, options: kho từ, correct:[từ của từng chỗ], reuse }
     spot  Bấm vào hình   ghim đúng chỗ trên ảnh:                  { pic, areas:[{x,y,w,h,ok,oval}] (phần trăm), need, options: [] }
     word  Ghép chữ       xếp chữ cái (hoặc phím) thành đáp án:    { options: các ô, correct:[ô theo thứ tự], gaps, unit: 'chu'|'phim', need }
   Câu trả lời luôn là mảng số nguyên, để gửi qua phòng và kiểm tra như các dạng cũ:
     sort a[i] = nhóm · fill a[i] = từ · spot mỗi ghim = x*1000 + y (phần nghìn) · word = các ô theo thứ tự bấm.
   Nguồn là câu có sẵn trong data/ic3, không soạn thêm: truefalse/list/selectfill/classify → sort · dragfill/selectfill → fill ·
   hotspot → spot · câu chọn 1 có đáp án ngắn và đề tự đứng được → word.
   ============================================================ */
(function (global) {
  'use strict';

  const KINDS = ['sort', 'fill', 'spot', 'word'];
  const LABEL = { sort: 'Vuốt thẻ', fill: 'Điền từ', spot: 'Bấm vào hình', word: 'Ghép chữ' };
  const UNIT = { sort: 'thẻ', fill: 'chỗ trống', spot: 'vị trí', word: 'ô' };
  // Nhiều thao tác hơn bấm 1 ô → được thêm giờ (nhân với số giây thầy cô/em đã chọn)
  const TIME = { sort: 1.6, fill: 1.6, spot: 1, word: 1.5, match: 1.4, order: 1.4 };
  const MAX_ROWS = 6, MAX_BINS = 4, MAX_BANK = 8, PAD = 1.5; // PAD: ghim lệch mép vùng đúng 1,5% ảnh vẫn tính

  const clean = (h) => String(h ?? '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\*\*/g, '').replace(/[ \t\r]+/g, ' ');
  const lead = (h) => strip(h).replace(/^_{2,}\s*(?=[\p{Lu}\d"“])/u, ''); // đề giấy chừa "____" ở đầu ý để viết Đúng/Sai; lên thẻ thì thừa
  const strip = (h) => clean(String(h ?? '').replace(/<br\s*\/?>/gi, ' ')).replace(/\s+/g, ' ').trim();
  const uniq = (a) => [...new Set(a)];
  const low = (s) => s.normalize('NFC').toLowerCase();
  const imgPath = (f) => (f && /^[\w\-./]+$/.test(f) && !f.includes('..') ? 'img/' + f : '');
  const ints = (a, n) => Array.isArray(a) && a.every((v) => Number.isInteger(v) && v >= 0 && v < n);

  // ── Câu ngân hàng → câu Đấu trường ──
  function sortOf(text, rows, bins, answers, extra) {
    if (!text || rows.length < 3 || rows.length > MAX_ROWS || bins.length < 2 || bins.length > MAX_BINS) return null;
    if (rows.some((r, i) => !r && !(extra && extra.imgs && extra.imgs[i])) || bins.some((b) => !b)) return null;
    if (uniq(bins).length !== bins.length || (!extra && uniq(rows).length !== rows.length)) return null;
    let options = bins;
    // Đúng / Sai, Có / Không: Sai bên trái, Đúng bên phải, câu nào cũng vậy để tay quen hướng vuốt
    const NO = ['sai', 'không'], YES = ['đúng', 'có'];
    if (options.length === 2 && YES.includes(low(options[0])) && NO.includes(low(options[1]))) options = [options[1], options[0]];
    const correct = answers.map((a) => options.indexOf(a));
    if (correct.some((v) => v < 0)) return null;
    return Object.assign({ kind: 'sort', text, rows, options, correct }, extra);
  }
  function lines(q) {
    const out = [[]], n = (q.blanks || []).length;
    (q.segments || []).forEach((s, i) => {
      clean(String(s || '').replace(/<br\s*\/?>/gi, '\n')).split('\n').forEach((p, k) => { if (k) out.push([]); if (p.trim()) out[out.length - 1].push(p.trim()); });
      if (i < n) out[out.length - 1].push(i);
    });
    return out.filter((l) => l.length);
  }
  const KEYS = { ctrl: 'Ctrl', shift: 'Shift', alt: 'Alt', tab: 'Tab', enter: 'Enter', esc: 'Esc', delete: 'Delete', home: 'Home', end: 'End', windows: 'Windows' };
  // Đề phải nhìn các phương án mới trả lời được, hoặc nhiều đáp án cùng đúng → không đổi sang Ghép chữ
  const NEEDS_OPTIONS = /sau đây|dưới đây|phương án|lựa chọn|không phải|không đúng|không thuộc|không nên|ngoại trừ|trong các|trong số|đâu là|một trong|ví dụ|phát biểu|nhận định|tham khảo|trong hình|hình ảnh|hình bên|những gì|hành động|nên làm|thể hiện|nội dung|thuộc loại nào/i;
  const ODD_ANSWER = /^(một|hành vi|thẻ|cả|trên|công thức|kẻ) /i; // đáp án viết kiểu chọn phương án, xếp chữ nghe gượng
  function wordOf(text, answer) {
    const a = answer.normalize('NFC').replace(/\s*\([^)]*\)\s*$/, '').replace(/^(nhấn|bấm)\s+/i, '').trim();
    if (!text || text.length > 190 || NEEDS_OPTIONS.test(text) || text.includes('KHÔNG') || ODD_ANSWER.test(a)) return null;
    if (low(text).includes(low(a))) return null; // đề đã lộ đáp án
    if (/\+/.test(a)) {
      const keys = a.split('+').map((x) => x.trim()).map((x) => KEYS[x.toLowerCase()] || (/^[a-z0-9]$/i.test(x) || /^F\d{1,2}$/i.test(x) ? x.toUpperCase() : ''));
      return keys.length >= 2 && keys.length <= 3 && keys.every(Boolean) && uniq(keys).length === keys.length ? { kind: 'word', unit: 'phim', text, tokens: keys, gaps: [keys.length] } : null;
    }
    if (!/^[\p{L}][\p{L}\d]*( [\p{L}\d]+){0,2}$/u.test(a)) return null;
    const words = a.toUpperCase().split(' '), tokens = words.join('').split('');
    if (tokens.length < 3 || tokens.length > 12 || uniq(tokens).length < Math.min(4, tokens.length - 1)) return null;
    return { kind: 'word', unit: 'chu', text, tokens, gaps: words.map((w) => w.length) };
  }

  /** 1 câu ngân hàng → [câu dạng mới] hoặc [] (giữ cách đổi cũ của arena-core). want = Set các dạng đang bật, null = tất cả. */
  function convert(q, want) {
    const on = (k) => !want || want.has(k);
    if (!q || typeof q !== 'object') return [];
    const base = { uid: q.uid || '', expl: strip(q.explanation), img: '' };
    const src = q.imageUrl || (q.image_file ? 'img/' + q.image_file : '');
    const pic = /^(img\/[\w\-./]+|https:\/\/[^\s"'<>`\\]+)$/i.test(src) && !src.includes('..') ? src : '';
    const text = strip(q.question);
    const done = (c, img) => (c ? [Object.assign(c, base, { img: img === undefined ? pic : img })] : []);
    if (q.type === 'truefalse' && on('sort')) {
      const st = q.statements || [], t = q.label_true || 'Đúng', f = q.label_false || 'Sai';
      if (st.some((s) => s.answer !== 'true' && s.answer !== 'false')) return [];
      return done(sortOf(text, st.map((s) => lead(s.text)), [f, t], st.map((s) => (s.answer === 'true' ? t : f))));
    }
    if (q.type === 'list' && on('sort')) {
      const it = q.items || [];
      const sets = it.map((x) => (x && x.options || []).map(strip));
      if (!sets.length || sets.some((s) => s.slice().sort().join('\u0001') !== sets[0].slice().sort().join('\u0001'))) return [];
      return done(sortOf(text, it.map((x) => lead(x.text)), sets[0], it.map((x) => strip(x.correct))));
    }
    if (q.type === 'classify' && on('sort')) {
      const zones = q.zones || [], bins = zones.map((z) => strip(z && z.label || z)), it = q.items || [];
      const rows = it.map((x) => lead(x && x.text));
      // Hình nằm ở thẻ, hoặc nằm ở nhóm (kéo tên vào hình) → hình luôn thành thẻ, tên thành nhóm
      const zoneImg = zones.map((z) => imgPath(z && z.image_file));
      const imgs = zoneImg.length && zoneImg.every(Boolean) ? it.map((x) => zoneImg[bins.indexOf(strip(x && x.zone))] || '') : it.map((x) => imgPath(x && x.image_file));
      const hasImg = imgs.length > 0 && imgs.every(Boolean);
      if (!hasImg && rows.every((r) => bins.includes(r))) return []; // thẻ trùng tên nhóm mà không có hình: tự lộ đáp án
      // Thẻ có hình thì bỏ chữ (chữ thường chính là tên nhóm)
      return done(sortOf(text, hasImg ? rows.map(() => '') : rows, bins, it.map((x) => strip(x && x.zone)), hasImg ? { imgs } : undefined));
    }
    if (q.type === 'selectfill' || q.type === 'dragfill') {
      const bank = uniq((q.wordBank || []).map(strip).filter(Boolean)), blanks = (q.blanks || []).map(strip), L = lines(q);
      if (!text || blanks.some((b) => !bank.includes(b))) return [];
      const one = L.every((l) => l.filter(Number.isInteger).length === 1);
      if (q.type === 'selectfill' && one && on('sort')) {
        const c = sortOf(text, L.map((l) => lead(l.map((t) => (Number.isInteger(t) ? '_____' : t)).join(' ').replace(/\s*_____\s*$/, ''))), bank, L.map((l) => blanks[l.find(Number.isInteger)]));
        if (c) return done(c);
      }
      if (on('fill') && blanks.length >= 2 && blanks.length <= MAX_ROWS && bank.length >= 2 && bank.length <= MAX_BANK) {
        // segs: chuỗi chữ xen với số thứ tự chỗ trống; '\n' = xuống dòng
        const segs = [];
        L.forEach((l, k) => { if (k) segs.push('\n'); l.forEach((t) => segs.push(t)); });
        return done({ kind: 'fill', text, segs, options: bank, correct: blanks.map((b) => bank.indexOf(b)), reuse: uniq(blanks).length < blanks.length });
      }
      return [];
    }
    if (q.type === 'hotspot' && on('spot')) {
      const areas = (q.areas || []).map((a) => ({ x: +a.x, y: +a.y, w: +a.w, h: +a.h, ok: !!a.correct, oval: a.shape === 'oval' }));
      const need = areas.filter((a) => a.ok).length;
      if (!text || !pic || !need || need > 4 || areas.some((a) => ![a.x, a.y, a.w, a.h].every(Number.isFinite) || a.w <= 0 || a.h <= 0)) return [];
      return done({ kind: 'spot', text, pic, areas, need, options: [], correct: areas.map((a, i) => (a.ok ? i : -1)).filter((i) => i >= 0) }, '');
    }
    if (q.type === 'single' && on('word') && !pic && (q.correct || []).length === 1) return done(wordOf(text, strip(q.correct[0])), '');
    return [];
  }

  // ── Xáo trộn lúc vào trận ──
  const shuffle = (arr, rng) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const EXTRA_KEYS = ['Ctrl', 'Shift', 'Alt', 'Enter', 'A', 'B', 'C', 'D', 'F', 'H', 'P', 'S', 'V', 'X', 'Z'];
  function finalize(c, rng) {
    const m = { kind: c.kind, text: c.text, img: c.img || '', uid: c.uid, expl: c.expl };
    if (c.kind === 'sort') {
      const p = shuffle(c.rows.map((_, i) => i), rng);
      return Object.assign(m, { rows: p.map((i) => c.rows[i]), options: c.options.slice(), correct: p.map((i) => c.correct[i]) }, c.imgs ? { imgs: p.map((i) => c.imgs[i]) } : {});
    }
    if (c.kind === 'fill') {
      const p = shuffle(c.options.map((_, i) => i), rng);
      return Object.assign(m, { segs: c.segs.slice(), options: p.map((i) => c.options[i]), correct: c.correct.map((i) => p.indexOf(i)), reuse: !!c.reuse });
    }
    if (c.kind === 'spot') return Object.assign(m, { pic: c.pic, areas: c.areas.map((a) => Object.assign({}, a)), need: c.need, options: [], correct: c.correct.slice() });
    // word: phím tắt luôn thêm phím gây nhiễu (xếp 2, 3 phím có sẵn thì quá dễ); từ ngắn thêm 2 chữ
    const t = c.tokens;
    const more = c.unit === 'phim' ? shuffle(EXTRA_KEYS.filter((k) => !t.includes(k)), rng).slice(0, 6 - t.length)
      : shuffle('ABCDEGHIKLMNOPRSTUV'.split('').filter((k) => !t.includes(k)), rng).slice(0, t.length <= 6 ? 2 : 0);
    const all = t.concat(more);
    let p = shuffle(all.map((_, i) => i), rng);
    for (let k = 0; k < 8 && p.slice(0, t.length).map((i) => all[i]).join('') === t.join(''); k++) p = shuffle(p, rng);
    return Object.assign(m, { unit: c.unit, gaps: c.gaps.slice(), need: t.length, options: p.map((i) => all[i]), correct: t.map((_, i) => p.indexOf(i)) });
  }
  /** Câu đang chơi → dạng gốc, để xáo lại (Luyện câu sai). */
  function rebuild(q) {
    if (q.kind === 'word') return Object.assign({}, q, { tokens: q.correct.map((i) => q.options[i]) });
    return q;
  }

  // ── Kiểm tra khuôn + chấm ──
  function isAnswer(q, a) {
    const n = (q.options || []).length;
    if (q.kind === 'sort') return ints(a, n) && a.length === (q.rows || []).length;
    if (q.kind === 'fill') return ints(a, n) && a.length === (q.segs || []).filter(Number.isInteger).length;
    if (q.kind === 'word') return ints(a, n) && a.length === q.need && uniq(a).length === a.length;
    if (q.kind === 'spot') return ints(a, 1000 * 1000) && a.length === q.need && uniq(a).length === a.length;
    return false;
  }
  const at = (pin) => ({ x: Math.floor(pin / 1000) / 10, y: (pin % 1000) / 10 }); // ghim → phần trăm ảnh
  const pinOf = (x, y) => { const c = (v) => Math.max(0, Math.min(999, Math.round(v * 10))); return c(x) * 1000 + c(y); };
  function inArea(p, r, pad) {
    const x = r.x - pad, y = r.y - pad, w = r.w + 2 * pad, h = r.h + 2 * pad;
    if (p.x < x || p.x > x + w || p.y < y || p.y > y + h) return false;
    if (!r.oval) return true;
    const dx = (p.x - x - w / 2) / (w / 2), dy = (p.y - y - h / 2) / (h / 2);
    return dx * dx + dy * dy <= 1;
  }
  /** Vùng mà ghim rơi vào: vùng nào chứa hẳn ghim thì lấy (vùng nhỏ nhất), không có mới xét mép nới thêm PAD. −1 = ngoài mọi vùng. */
  function areaOf(q, pin) {
    const p = at(pin), L = (q.areas || []).map((a, i) => ({ a, i })).sort((u, v) => u.a.w * u.a.h - v.a.w * v.a.h);
    const hit = L.find((x) => inArea(p, x.a, 0)) || L.find((x) => x.a.ok && inArea(p, x.a, PAD));
    return hit ? hit.i : -1;
  }
  /** Đúng từng phần: mảng true/false theo thẻ, chỗ trống, ô chữ hoặc từng ghim. */
  function marks(q, a) {
    if (!isAnswer(q, a)) return (q.correct || []).map(() => false);
    if (q.kind === 'word') return q.correct.map((k, i) => q.options[a[i]] === q.options[k]); // 2 ô cùng chữ thì ô nào cũng được
    if (q.kind === 'spot') { const used = new Set(); return a.map((p) => { const k = areaOf(q, p); const ok = k >= 0 && q.areas[k].ok && !used.has(k); used.add(k); return ok; }); }
    return q.correct.map((v, i) => a[i] === v);
  }
  const grade = (q, a) => isAnswer(q, a) && marks(q, a).every(Boolean);
  function partial(q, a) { const m = marks(q, a); return { right: m.filter(Boolean).length, of: m.length }; }

  // ── Viết thành chữ (xem lại, bảng điểm, thẻ lật) ──
  const join = (q, idx) => {
    const t = idx.map((i) => q.options[i]);
    if (q.unit === 'phim') return t.join(' + ');
    let k = 0;
    return (q.gaps || [t.length]).map((n) => t.slice(k, k += n).join('')).join(' ');
  };
  function say(q, a) {
    if (q.kind === 'sort') return q.rows.map((r, i) => `${r || `Hình ${i + 1}`} → ${q.options[a[i]]}`);
    if (q.kind === 'word') return [join(q, a)];
    if (q.kind === 'spot') return [];
    const out = ['']; // fill: cả câu với từ đã điền
    q.segs.forEach((s) => { if (s === '\n') out.push(''); else out[out.length - 1] += (out[out.length - 1] ? ' ' : '') + (Number.isInteger(s) ? `[${q.options[a[s]]}]` : s); });
    return out.map((x) => x.replace(/ ([.,;:!?)])/g, '$1'));
  }
  const answerLines = (q) => (q.kind === 'spot' ? [q.need > 1 ? `${q.need} chỗ khoanh trên hình` : 'Chỗ khoanh trên hình'] : say(q, q.correct));
  const chosenLines = (q, a) => (q.kind === 'spot' ? [`đúng ${partial(q, a).right}/${q.need} vị trí`] : say(q, a));

  /** Các trường gửi kèm câu hỏi cho học sinh (KHÔNG có đáp án); full = lúc công bố, gửi thêm vùng đúng. */
  function fields(q, full) {
    const o = {};
    ['rows', 'imgs', 'segs', 'reuse', 'pic', 'need', 'unit', 'gaps'].forEach((k) => { if (q[k] !== undefined) o[k] = q[k]; });
    if (full && q.areas) o.areas = q.areas;
    return o;
  }

  /**
   * Xếp thứ tự bộ câu đã xáo để các dạng xen nhau: không để trắc nghiệm chiếm hết trận khi bộ còn dạng khác.
   * Không bỏ câu nào, chỉ đổi thứ tự. list: [{ kind? }].
   */
  const WEIGHT = { choice: 2, multi: 1.2, order: 1.2, match: 1.4, sort: 2, fill: 1.4, spot: 1.8, word: 1.6 };
  function mix(list, rng) {
    const by = {};
    list.forEach((c) => { const k = c.kind || 'choice'; (by[k] = by[k] || []).push(c); });
    // Dạng chỉ có 1, 2 câu thì ra thưa hơn, kẻo trận nào cũng gặp đúng câu đó
    const w = {};
    Object.keys(by).forEach((k) => { w[k] = (WEIGHT[k] || 1) * Math.min(1, by[k].length / 6); });
    const out = [];
    let last = '';
    while (out.length < list.length) {
      let ks = Object.keys(by).filter((k) => by[k].length);
      if (ks.length > 1) ks = ks.filter((k) => k !== last);
      let r = rng() * ks.reduce((s, k) => s + w[k], 0);
      const k = ks.find((x) => { r -= w[x]; return r < 0; }) || ks[ks.length - 1];
      out.push(by[k].shift());
      last = k;
    }
    return out;
  }

  const api = { KINDS, LABEL, UNIT, has: (k) => KINDS.includes(k), timeFactor: (k) => TIME[k] || 1, convert, finalize, rebuild, isAnswer, grade, partial, marks, answerLines, chosenLines, fields, mix, at, pinOf, areaOf };
  global.EduArenaKindsCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
