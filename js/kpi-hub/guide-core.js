/* ============================================================
   js/kpi-hub/guide-core.js — LOGIC THUẦN của thẻ "Làm KPI tháng". Không DOM, không mạng.
     RULES     chuẩn làm từng KPI, lấy từ "Hướng dẫn KPI" và cột Cách đo lường trong file KPI cá nhân
     steps     6 bước của tháng, trạng thái suy từ dữ liệu thật (không bắt người dùng tự đánh dấu, trừ bước nộp)
     deadline  hạn nộp = ngày đã đặt của tháng kế tiếp · ics: lịch nhắc hàng tháng
   ============================================================ */
(function (global) {
  'use strict';
  const C = global.EduKpiCore || (typeof require === 'function' ? require('./kpi-core.js') : null);
  const S = global.EduKpiScore || (typeof require === 'function' ? require('./score-core.js') : null);

  const RULES = {
    1: { from: 'File tổng hợp "KPI_All_DA HCM…", cột Số lỗi vi phạm, trang của tháng.', how: 'Điền tổng số lỗi từ mức 3 trở lên. Không có lỗi thì điền 0.', proof: 'KPI_1.xlsx: lọc đúng tên mình, ẩn cột KPI 2 và KPI 5, ẩn các tháng khác.', avoid: 'Để trống khi không có lỗi. Ô trống được tính là chưa báo cáo.' },
    2: { from: 'File tổng hợp "KPI_All_DA HCM…", cột % lỗi được khắc phục.', how: 'Chỉ điền ở tháng cuối quý: 3, 6, 9, 12.', proof: 'KPI_2.xlsx: lọc đúng tên mình, chỉ hiện cột KPI 2.', avoid: 'Điền số ở tháng giữa quý.' },
    3: { from: 'File sát hạch và ứng dụng sau đào tạo, trang của quý.', how: 'Chỉ điền ở tháng cuối quý. Lấy trung bình các khoá có điểm, ô trống bỏ qua. Theo file KPI, một khoá đạt sát hạch khi được từ 80% trở lên.', proof: 'KPI_3.xlsx: ẩn các quý khác, lọc đúng tên mình.', avoid: 'Đưa KPI_3 vào thư mục của tháng giữa quý.' },
    4: { from: 'Điểm hành vi văn hoá do bộ phận Nhân sự cung cấp.', how: 'Chỉ điền ở tháng 12, số điểm được công bố.', proof: 'Link hoặc file kết quả được cung cấp.', avoid: 'Tự ước lượng điểm khi chưa có kết quả.' },
    5: { from: 'File tổng hợp "KPI_All_DA HCM…", cột Số lần bị khách hàng phàn nàn.', how: 'Điền số lần trong tháng. Không có thì điền 0.', proof: 'KPI_5.xlsx: lọc đúng tên mình, ẩn cột KPI 1 và KPI 2.', avoid: 'Gắn link của KPI_1, KPI_2 hoặc của file tổng hợp vào ô KPI 5.' },
    6: { from: 'File KPI 6 (cột BM03 và Báo cáo KPI) cùng báo cáo BM03 trên 1Office.', how: 'Trung bình của cột BM03 và cột Báo cáo KPI.', proof: 'KPI_6.xlsx ẩn các tháng khác, và KPI_6.pdf là ảnh chụp BM03 của đúng tháng.', avoid: 'Đổi đuôi ảnh .png thành .pdf (không mở được), hoặc dùng lại ảnh của tháng trước.' },
    7: { from: 'Sổ giải pháp ở thẻ Cải tiến.', how: 'Chỉ điền ở tháng 12. Đếm giải pháp đã triển khai và đã được Ban TGĐ phê duyệt.', proof: 'Báo cáo giải pháp kèm văn bản phê duyệt. Thẻ Cải tiến xuất được báo cáo Word.', avoid: 'Đếm giải pháp mới đề xuất, chưa được duyệt.' },
    8: { from: 'File KPI 8, trang mang mã và tên bạn.', how: 'Điểm tiến độ (tối đa 30) cộng điểm chất lượng (tối đa 70).', proof: 'KPI_8.xlsx: chỉ hiện trang của bạn và cột của tháng.', avoid: 'Để trống một trong hai điểm.' },
    9: { from: 'File KPI 9, trang mang mã và tên bạn.', how: 'Số lần sai sót quản lý lớp cộng số lần vi phạm tác phong. Không có thì điền 0.', proof: 'KPI_9.xlsx: chỉ hiện trang của bạn và cột của tháng, đã có xác nhận.', avoid: 'Nộp khi ô xác nhận còn trống.' },
    10: { from: 'Kết quả thi do điều phối đào tạo thống kê.', how: 'Chỉ điền ở tháng 12. Số em đạt chứng chỉ chia tổng số em dự thi của cá nhân bạn.', proof: 'Bảng kết quả thi.', avoid: 'Tính cả học sinh đăng ký nhưng không dự thi.' },
  };

  /** File nguồn cần cho tháng: [{ key, text, ok }]. have: { own, bm03 } (đã chọn hay chưa). */
  function sources(month, person, data, have) {
    const d = data || {}, mine = (k) => { const p = d[k] && d[k][C.norm(person)]; return !!(p && p[month]); };
    const list = [
      { key: 'all', ok: !!(d.all && d.all[month]), text: `File tổng hợp KPI 1, 2, 5 có trang Tháng ${month}` },
      { key: 'k6', ok: !!(d.k6 && d.k6[month]), text: `File KPI 6 có trang Tháng ${month}` },
      { key: 'k8', ok: mine('k8'), text: `File KPI 8 của bạn đã điền tháng ${month}` },
      { key: 'k9', ok: mine('k9'), text: `File KPI 9 của bạn đã điền tháng ${month}` },
      { key: 'bm03', ok: !!have.bm03, text: `Ảnh BM03 tháng ${month}, tên có ghi tháng (ví dụ BM03_T${month}.png)` },
      { key: 'own', ok: !!have.own, text: 'File KPI cá nhân .xlsm bản mới nhất' },
    ];
    if (month % 3 === 0) list.splice(2, 0, { key: 'k3', ok: !!(d.k3 && d.k3[C.quarterOf(month)]), text: `File KPI 3 có trang Quý ${C.quarterOf(month)}` });
    return list;
  }

  /**
   * 6 bước của tháng → [{ key, title, state: 'done'|'now'|'todo', notes: [] }]. 'now' = bước đầu tiên chưa xong.
   * x: { month, person, data, have, rows (EduKpiCore.monthRows), book, source, log: { miss: [câu nói rõ file nào, vì sao] } | null, sent }
   */
  function steps(x) {
    const m = x.month, src = sources(m, x.person, x.data, x.have), lack = src.filter((s) => !s.ok);
    const due = x.rows.filter((r) => r.due), miss = due.filter((r) => r.state === 'missing'), unsure = due.filter((r) => r.state === 'unconfirmed');
    const au = x.book ? S.audit(x.book, m, x.source).filter((a) => a.m === m) : [];
    const about = (re) => au.filter((a) => re.test(a.text)), say = (l) => l.map((a) => `KPI ${a.id}: ${a.text}`);
    const linkRe = /minh chứng|link/i, links = about(linkRe), values = au.filter((a) => !linkRe.test(a.text) && a.text !== 'Chưa điền kết quả'), blank = about(/^Chưa điền kết quả$/);
    const ids = (l) => l.map((r) => 'KPI ' + r.id).join(', ');
    const log = x.log;
    const list = [
      { key: 'source', title: 'Gom file nguồn', done: !!x.person && !lack.length, notes: (x.person ? [] : ['Chưa chọn tên của bạn']).concat(lack.map((s) => 'Còn thiếu: ' + s.text)) },
      { key: 'check', title: 'Kiểm tra số liệu', done: !!x.person && !miss.length && !unsure.length && !values.length, notes: (miss.length ? [`Chưa có số: ${ids(miss)}`] : []).concat(unsure.length ? [`File nguồn chưa được xác nhận: ${ids(unsure)}`] : [], say(values)) },
      { key: 'proof', title: 'Tạo bộ minh chứng', done: !!(log && !log.miss.length), notes: !log ? [`Cần ${C.evidenceFor(m, x.data).length} file trong thư mục ${C.folderName(m)}`] : log.miss },
      { key: 'fill', title: 'Điền file KPI cá nhân', done: !!x.book && !blank.length, notes: !x.book ? ['Chưa đọc file KPI cá nhân'] : blank.length ? [`Còn trống: ${ids(blank)}`] : [] },
      { key: 'link', title: 'Gắn link minh chứng', done: !!x.book && !blank.length && !links.length, notes: !x.book || blank.length ? ['Làm sau khi đã điền số và đưa minh chứng lên SharePoint'] : say(links) },
      { key: 'send', title: 'Nộp', done: !!x.sent, notes: x.sent ? [] : ['Đưa file lên SharePoint, mở lại xem đủ số và link, rồi đánh dấu đã nộp'] },
    ];
    let first = true;
    return list.map((s) => { const state = s.done ? 'done' : first ? 'now' : 'todo'; if (!s.done) first = false; return { key: s.key, title: s.title, state, notes: s.done ? [] : s.notes }; });
  }

  // ── Thư mục KPI ──
  /** "THANG 09", "Tháng 9" → 9; tên khác → 0. */
  const monthOfFolder = (name) => { const m = /^thang0?(\d{1,2})$/.exec(C.norm(name)); return m && +m[1] >= 1 && +m[1] <= 12 ? +m[1] : 0; };
  /** "DA_GVTH_HCM0001_Tran Van Dat" → "Tran Van Dat". */
  const personOfFolder = (name) => { const m = /(?:^|_)[A-Z]+\d+_(.+)$/i.exec(String(name || '')); return m ? m[1].replace(/_/g, ' ').trim() : ''; };
  /** Tên có ghi năm và là năm khác: "KPI 2025" khi đang làm 2026. */
  const otherYear = (name, year) => { const l = String(name).match(/20\d\d/g); return !!l && !l.includes(String(year)); };
  /** Minh chứng tháng m chỉ đáng tin tới tháng m: bỏ số của các tháng sau. */
  function upToMonth(type, data, m) {
    const cut = (o, max) => Object.keys(o).filter((k) => +k <= max).reduce((r, k) => { r[k] = o[k]; return r; }, {});
    if (type === 'k8' || type === 'k9') return Object.keys(data).reduce((r, p) => { r[p] = cut(data[p], m); return r; }, {});
    return cut(data, type === 'k3' ? C.quarterOf(m) : m);
  }
  /**
   * Tình trạng thư mục THANG mm → [{ id, src, file, need, path, name, lv, notes }].
   * tree: { 'THANG 09/KPI_1.xlsx': { lv, notes, v } } · value(id) = số mới nhất. Ảnh KPI_6.png thay được KPI_6.pdf.
   */
  function evidenceStatus(m, data, tree, value) {
    const dir = C.folderName(m) + '/', have = Object.keys(tree).filter((p) => p.startsWith(dir)).map((p) => ({ path: p, name: p.slice(dir.length) })), used = new Set();
    const out = C.evidenceFor(m, data).map((e) => {
      const re = e.src === 'bm03' ? /^KPI_6\.(pdf|png|jpe?g)$/i : new RegExp('^' + e.file.replace('.', '\\.') + '$', 'i');
      const hits = have.filter((h) => re.test(h.name)), hit = hits.find((h) => !tree[h.path].lv) || hits[0];
      hits.forEach((h) => used.add(h.path));
      if (!hit) return Object.assign({ need: true, path: '', name: e.file, lv: 'bad', notes: ['Chưa có file'] }, e);
      const r = tree[hit.path], now = e.src === 'bm03' ? null : value(e.id), notes = (r.notes || []).slice(); let lv = r.lv || '';
      if (r.v != null && now != null && r.v !== now) { lv = 'bad'; notes.unshift(`Trong file là ${r.v}, số mới nhất là ${now}`); }
      return Object.assign({ need: true, path: hit.path, name: hit.name, lv, notes }, e);
    });
    have.filter((h) => !used.has(h.path)).forEach((h) => {
      const wrong = (tree[h.path].notes || []).filter((t) => /nhầm tên/.test(t));
      out.push({ id: 0, src: '', file: h.name, need: false, path: h.path, name: h.name, lv: 'warn', notes: [`Tháng ${m} không cần file này`].concat(wrong) });
    });
    return out;
  }

  /** Hạn nộp KPI tháng m: ngày `day` của tháng sau. → { date, left } (left < 0 = quá hạn) hoặc null khi chưa đặt. */
  function deadline(year, month, day, now) {
    if (!(day >= 1 && day <= 28)) return null;
    const d = new Date(year, month, day), t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return { date: d, left: Math.round((d - t) / 864e5) };
  }
  const p2 = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
  /** Lịch nhắc lặp hàng tháng, nhập được vào Google Calendar, Outlook, điện thoại. Nhắc trước 3 ngày và 1 ngày. */
  function ics(day, url, now) {
    const start = new Date(now.getFullYear(), now.getMonth() + (now.getDate() > day ? 1 : 0), day);
    const t = (s) => String(s).replace(/([\\;,])/g, '\\$1');
    const alarm = (n) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t('Sắp đến hạn nộp KPI'), `TRIGGER:-P${n}D`, 'END:VALARM'];
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EduQuiz//KPI Hub//VI', 'BEGIN:VEVENT', 'UID:kpi-hub-nhac-han@eduquiz', `DTSTAMP:${ymd(now)}T000000Z`,
      `DTSTART:${ymd(start)}T080000`, `DTEND:${ymd(start)}T083000`, `RRULE:FREQ=MONTHLY;BYMONTHDAY=${day}`, 'SUMMARY:' + t('Hạn nộp KPI tháng trước'),
      'DESCRIPTION:' + t('Mở KPI Hub, làm lần lượt 6 bước: ' + url), ...alarm(3), ...alarm(1), 'END:VEVENT', 'END:VCALENDAR'];
    // RFC 5545: dòng tối đa 75 byte; chữ Việt tối đa 3 byte/ký tự.
    const bytes = (l) => encodeURIComponent(l).replace(/%../g, '.').length;
    return lines.map((l) => (bytes(l) <= 75 ? l : l.match(/.{1,24}/gu).join('\r\n '))).join('\r\n') + '\r\n';
  }
  /** Tháng cần làm khi mở trang: sang tháng mới thì tự chuyển tới tháng vừa kết thúc. seen = 'YYYY-MM' của lần mở trước. */
  function autoMonth(seen, now) {
    const key = `${now.getFullYear()}-${p2(now.getMonth() + 1)}`;
    if (seen === key) return null;
    const p = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return { seen: key, year: p.getFullYear(), month: p.getMonth() + 1 };
  }

  const api = { RULES, sources, steps, monthOfFolder, personOfFolder, otherYear, upToMonth, evidenceStatus, deadline, ics, autoMonth };
  global.EduKpiGuide = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
