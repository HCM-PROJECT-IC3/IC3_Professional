/* ============================================================
   js/teacher/student-comment-core.js — LOGIC THUẦN: phân tích bài nộp của 1 học sinh → nháp nhận xét cho giáo viên.
   Viết theo mẫu câu cố định, không gọi AI, không mạng. Câu nào cũng dựa trên số liệu có thật trong phạm vi lọc;
   thiếu bài thì nói rõ là chưa đủ để kết luận. Giáo viên đọc lại và sửa trước khi gửi.
   ============================================================ */
(function (global) {
  'use strict';

  const PASS = 70, STRONG = 85;
  const lessonOf = (t) => String(t || '').split(' › ').pop().replace(/\s*\(nộp muộn\)$/, '').trim();
  const mean = (a) => Math.round(a.reduce((s, x) => s + x, 0) / a.length);
  const given = (n) => String(n || '').trim().split(/\s+/).pop() || 'Em';
  const join = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' và ' + a[a.length - 1]);
  const quote = (a) => join(a.map((x) => `"${x}"`));

  /** h: ExamHistory { studentName, studentClass, attempts: [{ testName, score, submittedAtMs, skipped, total, integrityOk }] } */
  function analyze(h) {
    const all = h.attempts || [];
    const ok = all.filter((r) => typeof r.score === 'number' && r.integrityOk !== false).sort((a, b) => (a.submittedAtMs || 0) - (b.submittedAtMs || 0));
    const by = new Map();
    ok.forEach((r) => { const k = lessonOf(r.testName) || 'Bài không tên'; const v = by.get(k) || { name: k, best: 0, n: 0 }; v.best = Math.max(v.best, r.score); v.n++; by.set(k, v); });
    const lessons = [...by.values()];
    const scores = ok.map((r) => r.score), half = Math.floor(scores.length / 2);
    const sk = ok.reduce((s, r) => s + (r.skipped || 0), 0), q = ok.reduce((s, r) => s + (r.total || 0), 0);
    return {
      count: ok.length, excluded: all.filter((r) => r.integrityOk === false).length, avg: scores.length ? mean(scores) : null,
      delta: scores.length >= 3 ? mean(scores.slice(half)) - mean(scores.slice(0, half)) : null,
      strong: lessons.filter((l) => l.best >= STRONG).sort((a, b) => b.best - a.best).slice(0, 2),
      weak: lessons.filter((l) => l.best < PASS).sort((a, b) => a.best - b.best).slice(0, 2),
      retried: lessons.filter((l) => l.n > 1 && l.best >= PASS).length, skipPct: q ? Math.round((sk / q) * 100) : 0,
    };
  }

  /** → { text, level: 'excel'|'good'|'support'|'few', facts } */
  function comment(h) {
    const a = analyze(h), n = given(h.studentName), s = [];
    if (!a.count) return { text: `${n} chưa có bài nộp hợp lệ trong thời gian này, chưa đủ căn cứ để nhận xét.`, level: 'few', facts: a };
    if (a.count === 1) s.push(`${n} mới làm 1 bài, đạt ${a.avg}%, nên nhận xét dưới đây chỉ là bước đầu.`);
    else if (a.avg >= STRONG) s.push(`${n} nắm bài rất tốt, điểm trung bình ${a.avg}% qua ${a.count} bài.`);
    else if (a.avg >= PASS) s.push(`${n} nắm được kiến thức chính, điểm trung bình ${a.avg}% qua ${a.count} bài.`);
    else s.push(`${n} đang cần thêm thời gian luyện tập, điểm trung bình ${a.avg}% qua ${a.count} bài.`);
    if (a.delta >= 10) s.push(`Các bài gần đây tăng ${a.delta} điểm so với trước, em đang tiến bộ rõ.`);
    else if (a.delta != null && a.delta <= -10) s.push(`Các bài gần đây giảm ${-a.delta} điểm so với trước, thầy cô và gia đình nên hỏi thăm em.`);
    if (a.strong.length) s.push(`Em làm tốt ${quote(a.strong.map((l) => l.name))}.`);
    if (a.weak.length) s.push(`Em nên ôn lại ${quote(a.weak.map((l) => l.name))}.`);
    if (a.skipPct >= 10) s.push(`Em còn bỏ trống khoảng ${a.skipPct}% số câu, cần đọc hết đề và trả lời đủ trước khi nộp.`);
    if (a.retried) s.push(`Em chịu khó làm lại bài để đạt kết quả tốt hơn.`);
    if (!a.weak.length && a.count > 1) s.push(a.avg >= STRONG ? 'Em có thể thử các đề tổng hợp khó hơn.' : 'Em tiếp tục luyện đều mỗi tuần để chắc kiến thức.');
    return { text: s.join(' '), level: a.count === 1 ? 'few' : a.avg >= STRONG ? 'excel' : a.avg >= PASS ? 'good' : 'support', facts: a };
  }

  const api = { analyze, comment, lessonOf };
  global.EduStudentComment = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
