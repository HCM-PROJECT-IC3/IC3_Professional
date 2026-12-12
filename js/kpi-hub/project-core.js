/* ============================================================
   js/kpi-hub/project-core.js — LOGIC THUẦN của "Dạy học dự án" trong KPI Hub: kho dự án gắn chủ đề IC3,
   lịch mốc theo tuần, chia nhóm, chấm theo tiêu chí, bản kế hoạch để xuất Word. Không DOM, không mạng.
   ============================================================ */
(function (global) {
  'use strict';

  const LIBRARY = [
    { id: 'an-toan', name: 'Cẩm nang an toàn trên mạng của lớp em', topic: 'An toàn và bảo mật', grades: '3, 4, 5', product: 'Bộ 6–8 trang chiếu hoặc tờ rơi in cho lớp khác', real: 'Phỏng vấn 3 bạn hoặc người thân về một lần gặp tin nhắn lạ, rồi viết lời khuyên cho đúng tình huống đó.',
      steps: ['Chọn tình huống và phỏng vấn', 'Tìm và ghi nguồn thông tin', 'Làm trang chiếu hoặc tờ rơi', 'Góp ý chéo và sửa', 'Trình bày cho lớp khác'] },
    { id: 'may-tinh', name: 'Phòng máy của trường em', topic: 'Căn bản về công nghệ', grades: '3, 4', product: 'Sơ đồ phòng máy có chú thích thiết bị và bảng nội quy', real: 'Quan sát phòng máy thật, đếm thiết bị, hỏi thầy cô cách bảo quản.',
      steps: ['Quan sát và ghi chép phòng máy', 'Phân loại thiết bị vào, ra, lưu trữ', 'Vẽ sơ đồ và viết nội quy', 'Kiểm tra lại với phòng máy thật', 'Treo sản phẩm, giới thiệu với lớp'] },
    { id: 'khao-sat', name: 'Khảo sát thói quen dùng thiết bị', topic: 'Quản lý thông tin', grades: '4, 5', product: 'Bảng tính có biểu đồ và 3 điều rút ra', real: 'Hỏi ít nhất 20 bạn trong trường về giờ dùng thiết bị mỗi ngày (không ghi tên người trả lời).',
      steps: ['Soạn 5 câu hỏi khảo sát', 'Thu thập số liệu', 'Nhập bảng tính, vẽ biểu đồ', 'Viết 3 điều rút ra', 'Trình bày và trả lời câu hỏi'] },
    { id: 'ban-tin', name: 'Bản tin số của lớp', topic: 'Sáng tạo nội dung', grades: '4, 5', product: 'Bản tin 2 trang có ảnh tự chụp và ghi nguồn', real: 'Đưa tin về một hoạt động thật của trường; xin phép trước khi dùng ảnh có mặt bạn khác.',
      steps: ['Phân vai và chọn tin', 'Lấy tin, chụp ảnh, xin phép dùng ảnh', 'Soạn và dàn trang', 'Soát lỗi, kiểm tra nguồn', 'Phát hành và nhận góp ý'] },
    { id: 'email', name: 'Thư mời ngày hội của lớp', topic: 'Giao tiếp', grades: '4, 5', product: 'Thư mời gửi thầy cô và lịch chương trình', real: 'Viết thư mời thật gửi một thầy cô trong trường và xử lý phần trả lời nhận được.',
      steps: ['Xác định người nhận và mục đích', 'Viết nháp thư mời', 'Góp ý cách xưng hô và nội dung', 'Gửi thư, ghi nhận trả lời', 'Tổng kết điều học được'] },
    { id: 'song-xanh', name: 'Một tuần sống xanh ở trường', topic: 'Hợp tác, cộng tác', grades: '3, 4, 5', product: 'Tài liệu chung của nhóm và bài trình bày 3 phút', real: 'Nhóm theo dõi lượng giấy hoặc nhựa bỏ đi của lớp trong 5 ngày và đề xuất một việc làm được ngay.',
      steps: ['Lập bảng theo dõi chung', 'Ghi số liệu 5 ngày', 'Cùng viết tài liệu chung', 'Đề xuất việc làm được ngay', 'Trình bày và cam kết thực hiện'] },
  ];
  const RUBRIC = [
    { id: 'noidung', name: 'Nội dung', weight: 30, good: 'Đúng chủ đề, có số liệu hoặc ví dụ thật, ghi nguồn' },
    { id: 'kynang', name: 'Kỹ năng số', weight: 30, good: 'Dùng đúng công cụ, lưu và đặt tên tập tin rõ ràng' },
    { id: 'hoptac', name: 'Hợp tác', weight: 20, good: 'Bạn nào cũng có phần việc, biết góp ý và sửa' },
    { id: 'trinhbay', name: 'Trình bày', weight: 20, good: 'Nói rõ ràng, trả lời được câu hỏi' },
  ];
  const LEVELS = ['Cần hỗ trợ', 'Đạt', 'Khá', 'Tốt'];

  const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); };
  /** Mốc dự án: mỗi bước 1 hạn, rải đều trong số tuần, bước cuối rơi đúng ngày cuối. */
  function schedule(steps, start, weeks) {
    const total = Math.max(1, weeks) * 7 - 1;
    return steps.map((name, i) => ({ name, due: addDays(start, Math.round((total * (i + 1)) / steps.length)), done: false }));
  }
  /** Danh sách dán vào: mỗi dòng 1 tên, bỏ số thứ tự đầu dòng, dòng trống (giữ cả 2 em trùng tên). */
  const names = (text) => String(text || '').split(/\r?\n/).map((l) => l.replace(/^\s*\d+[.)\t ]+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  /** Chia nhóm đều (lệch nhau tối đa 1 em). rng: hàm ngẫu nhiên [0,1). */
  function groups(list, size, rng) {
    const a = list.slice(), r = rng || Math.random;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    const n = Math.max(1, Math.round(a.length / Math.max(2, size)));
    const out = Array.from({ length: a.length ? n : 0 }, (_, i) => ({ name: 'Nhóm ' + (i + 1), members: [], scores: {} }));
    a.forEach((s, i) => out[i % n].members.push(s));
    return out;
  }
  /** Điểm nhóm thang 10; chưa chấm đủ tiêu chí → null. Mức 1–4 ↔ 4 cột LEVELS. */
  function score(g) {
    let sum = 0;
    for (const c of RUBRIC) { const v = +(g.scores || {})[c.id]; if (!(v >= 1 && v <= 4)) return null; sum += (v / 4) * c.weight; }
    return Math.round(sum) / 10;
  }
  function progress(p, todayIso) {
    const done = p.steps.filter((s) => s.done).length;
    return { done, total: p.steps.length, pct: p.steps.length ? Math.round((done / p.steps.length) * 100) : 0, late: p.steps.filter((s) => !s.done && s.due < todayIso).length };
  }
  const vn = (iso) => iso.split('-').reverse().join('/');
  /** Khối nội dung cho EduFormsCore.docxParts / toHtml. */
  function plan(p) {
    const out = [
      { kind: 'title', text: 'KẾ HOẠCH DẠY HỌC THEO DỰ ÁN' }, { kind: 'title', text: p.name }, { kind: 'gap' },
      { kind: 'p', text: `Lớp: ${p.className || '........'}    Chủ đề IC3: ${p.topic}    Thời gian: ${p.weeks} tuần, từ ${vn(p.start)}` },
      { kind: 'head', text: 'Sản phẩm' }, { kind: 'p', text: p.product },
      { kind: 'head', text: 'Trải nghiệm thực tế' }, { kind: 'p', text: p.real },
      { kind: 'head', text: 'Các mốc' }, { kind: 'table', widths: [900, 5950, 2500], rows: [['Mốc', 'Công việc', 'Hạn']].concat(p.steps.map((s, i) => [String(i + 1), s.name, vn(s.due)])) },
      { kind: 'head', text: 'Tiêu chí đánh giá' }, { kind: 'table', widths: [1900, 1300, 6150], rows: [['Tiêu chí', 'Tỉ trọng', 'Mức Tốt']].concat(RUBRIC.map((r) => [r.name, r.weight + '%', r.good])) },
    ];
    if (p.groups.length) {
      out.push({ kind: 'head', text: 'Nhóm' }, { kind: 'table', widths: [1500, 6350, 1500], rows: [['Nhóm', 'Thành viên', 'Điểm']].concat(p.groups.map((g) => { const s = score(g); return [g.name, g.members.join(', '), s == null ? '' : String(s).replace('.', ',')]; })) });
    }
    return out;
  }

  const api = { LIBRARY, RUBRIC, LEVELS, schedule, names, groups, score, progress, plan, vn };
  global.EduProjectCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
