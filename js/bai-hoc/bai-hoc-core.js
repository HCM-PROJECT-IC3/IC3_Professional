/* ============================================================
   js/bai-hoc/bai-hoc-core.js — bài vừa học · bài hôm nay · bài chuẩn bị của 1 lớp.
   Hàm thuần, không gọi mạng (test: js/bai-hoc/__tests__/bai-hoc-core.test.js). Hai nguồn, ưu tiên từ trên xuống:
     1. Sổ lớp: tiến độ lưu lúc thầy cô ghi điểm danh (Apps Script lessonProgress, apps/src/52-lesson-progress.gs)
        rec = { n: tiết, d: 'YYYY-MM-DD', b: [vừa học, buổi đó, buổi tới, buổi sau nữa] } — chữ y như ô BÀI DẠY
        b[4] (nếu có) = bài 2 tiết mới dạy xong tiết đầu, buổi sau học tiếp
     2. Phân phối chương trình: data/ic3/lich-hoc.json (ngày → tiết) + khối 3–5: ppct-so.json (đúng bảng của sổ điểm danh),
        khối 6–8: ppct-lessons.json (tiết → bài)
   Một mục (item) = { bai: 7 } | { kind: 'on' | 'kt', title: 'Ôn tập 1' }.
     classKey · periodFor · planByTiet · itemsOf(chữ trên sổ) · planByProgress · describe(item, …) · hinhOf(tên bài)
   ============================================================ */
(function (global) {
  'use strict';

  const DAY = 864e5, WEEK = 7 * DAY;
  const MAX_OLD_DAYS = 35; // sổ lớp quá lâu không ghi (nghỉ Tết dài, thầy cô thôi điểm danh trên web) → về lịch năm học

  /** "Lớp 4/2" = "4A2" → "4.2" — giống lessonClassKey_ ở Apps Script và EduSoLop.classKey. */
  function classKey(s) {
    const t = String(s == null ? '' : s).replace(/^\s*lớp\s*/i, '').replace(/\s+/g, '').toUpperCase();
    const m = /^(\d{1,2})[^\d]{0,3}?(\d{1,2})$/.exec(t);
    return m ? `${+m[1]}.${+m[2]}` : t.slice(0, 20);
  }
  const gradeOf = (cls) => parseInt((String(cls || '').match(/\d+/) || [])[0], 10) || 0;

  const dayOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const monday = (d) => { const x = dayOf(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  /** Tiết PPCT của tuần chứa `date` theo các mốc trong lich-hoc.json. Ngoài năm học → 0. */
  function periodFor(date, marks) {
    const t = monday(date).getTime();
    const m = (marks || []).map((x) => ({ at: monday(new Date(x.ngay + 'T00:00')).getTime(), tiet: x.tiet })).sort((a, b) => a.at - b.at);
    if (!m.length || t < m[0].at || t > m[m.length - 1].at + 2 * WEEK) return 0;
    for (let i = 1; i < m.length; i++) {
      if (t <= m[i].at) return Math.round(m[i - 1].tiet + (m[i].tiet - m[i - 1].tiet) * (t - m[i - 1].at) / (m[i].at - m[i - 1].at));
    }
    return m[m.length - 1].tiet;
  }

  const covers = (text, n) => { const [a, b] = String(text).split(/[-+]/).map(Number); return n >= a && n <= (b || a); };
  const item = (r) => (r.bai ? { bai: r.bai } : { kind: r.kind === 'kt' ? 'kt' : 'on', title: r.title });
  const same = (a, b) => !!a && !!b && (a.bai ? a.bai === b.bai : !b.bai && a.kind === b.kind && a.title === b.title);
  const at = (rows, it) => rows.findIndex((r) => same(item(r), it));

  /** Mục ngay trước / ngay sau trong PPCT ([] nếu hết). */
  const before = (rows, it) => { const i = at(rows, it); return i > 0 ? [item(rows[i - 1])] : []; };
  const after = (rows, it) => { const i = at(rows, it); return i >= 0 && rows[i + 1] ? [item(rows[i + 1])] : []; };

  /** Kế hoạch theo số tiết: { vua, nay, toi } (mỗi phần là danh sách mục). PPCT bỏ trống tiết đó thì lấy mục kế tiếp;
      đã dạy hết chương trình thì ôn cuối khoá. */
  function planByTiet(rows, tiet) {
    const hit = [];
    (rows || []).forEach((r, i) => { if (covers(r.tiet, tiet)) hit.push(i); });
    if (!hit.length) { const i = (rows || []).findIndex((r) => parseInt(r.tiet, 10) > tiet); if (!tiet || !rows || !rows.length) return null; if (i < 0) return { vua: [item(rows[rows.length - 1])], nay: [{ kind: 'on', title: 'Ôn tập cuối khóa' }], toi: [] }; hit.push(i); }
    const a = hit[0], b = hit[hit.length - 1];
    return { vua: a > 0 ? [item(rows[a - 1])] : [], nay: hit.map((i) => item(rows[i])), toi: rows[b + 1] ? [item(rows[b + 1])] : [] };
  }

  /** Chữ ở ô BÀI DẠY → các mục. SL = EduSoLop (lessonOf, matchName; js/so-lop/so-lop-core.js); names = { N: tên bài };
      near = bài gần nhất đã biết (tên bài trùng nhau thì lấy bài sau nó). Không hiểu chữ → []. */
  function itemsOf(text, rows, names, SL, near) {
    const t = String(text || '').trim();
    if (!t) return [];
    const l = SL ? SL.lessonOf(t) : { bai: [...t.matchAll(/Bài\s*(\d+)/gi)].map((m) => +m[1]), review: /ôn\s*tập|kiểm\s*tra/i.test(t) };
    const known = l.bai.filter((n) => names[n]);
    if (known.length) return known.map((n) => ({ bai: n }));
    if (l.review) {
      const so = /ôn\s*tập\s*(?:cđ|chủ\s*đề)?\s*(\d+)/i.exec(t), dung = so && rows.find((x) => x.title === `Ôn tập ${+so[1]}`);
      if (dung) return [item(dung)]; // "Ôn tập CĐ3" → đúng Ôn tập 3
      const kind = /kiểm\s*tra/i.test(t) && !/^ôn/i.test(t) ? 'kt' : 'on';
      // Ôn tập / Kiểm tra gần bài vừa dạy nhất về phía sau; không có thì mục đầu tiên cùng loại
      const from = near ? at(rows, near) : -1;
      const r = rows.slice(from + 1).find((x) => !x.bai && x.kind === kind) || rows.find((x) => !x.bai && x.kind === kind);
      return [r ? item(r) : { kind, title: t.slice(0, 60) }];
    }
    const n = SL ? SL.matchName(t, names, near && near.bai) : 0;
    return n && names[n] ? [{ bai: n }] : [];
  }

  /**
   * Kế hoạch theo sổ lớp. Buổi ghi gần nhất là hôm nay → buổi đó là "hôm nay"; là hôm trước → buổi đó thành "vừa học",
   * buổi kế tiếp thành "hôm nay". Điều phối chưa xếp bài kế tiếp thì lấy tiếp theo PPCT. Sổ cũ quá → null.
   */
  function planByProgress(rec, rows, names, now, SL) {
    if (!rec || !rec.n || !rows || !rows.length) return null;
    const p = String(rec.d || '').split('-').map(Number), d = new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
    const old = Math.round((dayOf(now) - dayOf(d)) / DAY);
    if (!(old >= 0 && old <= MAX_OLD_DAYS)) return null;
    const b = rec.b || [], theoTiet = planByTiet(rows, rec.n);
    let truoc = itemsOf(b[0], rows, names, SL), buoi = itemsOf(b[1], rows, names, SL, truoc[truoc.length - 1]);
    if (!buoi.length && theoTiet) buoi = theoTiet.nay;
    if (!buoi.length) return null;
    const cuoi = (x) => x[x.length - 1];
    if (!truoc.length) truoc = before(rows, buoi[0]);
    let toi = itemsOf(b[2], rows, names, SL, cuoi(buoi)); if (!toi.length) toi = after(rows, cuoi(buoi));
    if (old === 0) return { vua: truoc, nay: buoi, toi };
    // Bài 2 tiết mới xong tiết đầu → hôm nay học tiếp bài đó
    const tiep = itemsOf(b[4], rows, names, SL, truoc[truoc.length - 1]);
    if (tiep.length) { const xong = buoi.filter((x) => !tiep.some((y) => same(x, y))); return { vua: xong.length ? xong : truoc, nay: tiep, toi, tiep: true }; }
    if (!toi.length) return null; // hết chương trình
    let sau = itemsOf(b[3], rows, names, SL, cuoi(toi)); if (!sau.length) sau = after(rows, cuoi(toi));
    return { vua: buoi, nay: toi, toi: sau };
  }

  const tongTiet = (rows) => (rows && rows.length ? Math.max(...rows.map((r) => +String(r.tiet).split(/[-+]/).pop())) : 0);
  /** Các bài mà tiết Ôn tập / Kiểm tra này hỏi lại (từ sau tiết ôn trước tới đây). */
  function baiCuaTietOn(rows, it) {
    const i = at(rows, it), out = [];
    for (let k = i - 1; k >= 0 && (rows[k].bai || !out.length); k--) if (rows[k].bai) out.unshift(rows[k].bai);
    return out;
  }

  /**
   * 1 mục → chữ để hiện. guides = data/ic3/huong-dan/<cấp>.json ({ N: { hoc: [3 ý], chuanBi } }).
   * → { id, nhan: 'Bài 7', ten: 'Mạng', hoc: [..], chuanBi, mode: 'bai' | 'lesson' | 'exam', tim: hàm nhận ra <option> }
   */
  function describe(it, rows, names, guides) {
    if (!it) return null;
    if (it.bai) {
      const g = (guides && guides[it.bai]) || {}, full = names[it.bai] || `Bài ${it.bai}`;
      return { id: 'bai' + it.bai, nhan: `Bài ${it.bai}`, ten: String(full).replace(/^Bài\s*\d+\s*[.:]\s*/, '').replace(/\s*\(\d+\s*câu\)\s*$/i, ''),
        hoc: g.hoc || [], chuanBi: g.chuanBi || '', mode: 'bai', tim: (v) => new RegExp(`^Bài ${it.bai}[.:]`).test(v) };
    }
    const bai = baiCuaTietOn(rows, it), kt = it.kind === 'kt', r = rows[at(rows, it)] || {};
    const pham = r.ca ? 'các bài của cả năm' : bai.length ? (bai.length > 1 ? `Bài ${bai[0]} đến Bài ${bai[bai.length - 1]}` : `Bài ${bai[0]}`) : 'các bài đã học';
    return {
      id: it.kind + it.title, nhan: kt ? 'Kiểm tra' : 'Ôn tập', ten: it.title, chuDe: r.chuDe || '',
      hoc: kt ? [`Hỏi lại ${pham}`, 'Đọc hết câu hỏi rồi mới chọn, để ý chữ KHÔNG', 'Câu khó thì đánh dấu, làm câu khác trước rồi quay lại']
        : [`Ôn lại ${pham}`, 'Câu nào sai thì đọc lời giải thích ngay', 'Ghi ra giấy bài nào em còn hay nhầm'],
      chuanBi: `Xem lại ${pham}, chú ý những câu em từng làm sai`, mode: r.mode || (kt ? 'exam' : 'lesson'),
      tim: (v) => String(v).includes(r.tim || it.title),
    };
  }

  // Tranh nhỏ cho từng chủ đề (js/bai-hoc/tranh-bai.js). Xét lần lượt: từ khoá riêng trước, chung sau.
  const HINH = [
    ['bangtinh', /excel|bảng tính/i], ['chieu', /powerpoint|trình chiếu|trang chiếu|hiệu ứng|slide/i],
    ['bieudo', /biểu đồ|trực quan|flowchart|sơ đồ|dữ liệu, thông tin|máy học/i],
    ['suckhoe', /sức khỏe|công thái|ánh sáng xanh/i], ['banquyen', /bản quyền|sở hữu|creative|sáng chế|nhãn hiệu|trích dẫn|giấy phép|cấp phép|phạm vi công cộng/i],
    ['khoa', /mật khẩu|bảo mật|virus|riêng tư|tin tặc|rủi ro|bắt nạt|gây hại|bất hợp pháp|thu thập|đăng nhập|không phù hợp|đặt lại/i],
    ['timkiem', /tìm kiếm(?! và)|đánh giá|kiểm chứng|nguồn thông tin|toán tử|quan điểm|thông tin trực tuyến/i],
    ['thu', /thư điện tử|hộp thư|giao tiếp|truyền thông|thông điệp|cuộc họp|ứng xử|mạng xã hội|môi trường số|môi trường kĩ thuật số/i],
    ['nhom', /cộng tác|dự án|phản hồi|nghi thức/i],
    ['web', /trình duyệt|url|web|tài nguyên thống nhất|đánh dấu trang|dấu trang|trực tuyến|danh tính|dấu chân|công dân/i],
    ['tep', /tập tin|thư mục|lưu trữ|sao lưu|quản lí thông tin/i], ['mang', /mạng|internet|kết nối/i],
    ['vanban', /word|văn bản|tài liệu|style|hình ảnh|chú thích|bullets|track changes|nút lệnh|tìm kiếm và|office|sáng tạo nội dung/i],
  ];
  const hinhOf = (ten) => (HINH.find(([, re]) => re.test(ten || '')) || ['may'])[0];

  const API = { tongTiet, classKey, gradeOf, periodFor, planByTiet, itemsOf, planByProgress, baiCuaTietOn, describe, hinhOf, same, MAX_OLD_DAYS };
  global.EduBaiHoc = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
