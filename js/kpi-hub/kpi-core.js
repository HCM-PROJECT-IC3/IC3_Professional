/* ============================================================
   js/kpi-hub/kpi-core.js — LOGIC THUẦN (Domain) của KPI Hub (kpi-hub.html). Không DOM, không mạng.
   Luật lấy từ "Hướng dẫn KPI" của Phòng Dự án:
     • KPI 1, 5, 6, 8, 9: điền hàng tháng · KPI 2, 3: tháng cuối quý · KPI 4, 7, 10: tháng 12 (ô tím).
     • KPI 1, 2, 5 cùng nằm trong file "KPI_All_DA HCM…": mỗi KPI tách 1 file minh chứng.
     • Tháng không phải cuối quý: thư mục minh chứng KHÔNG có KPI_3.
   Đầu vào là trang tính đã chuyển thành { name, rows: [[ô…]…] } (js/kpi-hub/kpi-xlsx.js), không phụ thuộc thư viện Excel.
   Nguyên tắc: ô nguồn TRỐNG = chưa có số liệu, không bao giờ tự coi là 0 hay 100.
   ============================================================ */
(function (global) {
  'use strict';

  const KPIS = [
    { id: 1, name: 'Số lỗi vi phạm tuân thủ từ mức 3 trở lên', group: 'KPI áp all', when: 'month', unit: '', src: 'all' },
    { id: 2, name: '% lỗi được khắc phục sau khi phát hiện', group: 'KPI áp all', when: 'quarter', unit: '%', src: 'all' },
    { id: 3, name: 'Tỷ lệ đạt sát hạch và ứng dụng sau đào tạo', group: 'KPI áp all', when: 'quarter', unit: '%', src: 'k3' },
    { id: 4, name: 'Điểm thực hiện hành vi VHDN (áp cho CBNV)', group: 'KPI áp all', when: 'year', unit: '', src: 'manual' },
    { id: 5, name: 'Số lần bị khách hàng phàn nàn, khiếu nại', group: 'Phân bổ từ KPI Phòng ban', when: 'month', unit: '', src: 'all' },
    { id: 6, name: '% dữ liệu báo cáo đảm bảo cập nhật đầy đủ, kịp thời và tin cậy', group: 'Phân bổ từ KPI Phòng ban', when: 'month', unit: '%', src: 'k6' },
    { id: 7, name: 'Số lượng đề xuất xây dựng/cải tiến và triển khai các giải pháp tăng cường chất lượng dịch vụ', group: 'Phân bổ từ KPI Phòng ban', when: 'year', unit: '', src: 'initiative' },
    { id: 8, name: 'Tỷ lệ hoàn thành bài giảng, bàn giao tài liệu giảng dạy đầy đủ kịp thời', group: 'Chức năng nhiệm vụ', when: 'month', unit: '%', src: 'k8' },
    { id: 9, name: 'Số lần sai sót, chậm trễ trong công tác quản lý lớp học', group: 'Chức năng nhiệm vụ', when: 'month', unit: '', src: 'k9' },
    { id: 10, name: 'Tỷ lệ học sinh thi đạt chứng chỉ trên tổng số học sinh tham gia thi', group: 'Chức năng nhiệm vụ', when: 'year', unit: '%', src: 'exam' },
  ];
  const SOURCES = {
    all: 'Tổng hợp lỗi vi phạm, khắc phục, phàn nàn (KPI 1, 2, 5)',
    k6: 'Dữ liệu báo cáo kịp thời, đầy đủ (KPI 6)',
    k3: 'Sát hạch và ứng dụng sau đào tạo (KPI 3)',
    k8: 'Hoàn thành bài giảng, bàn giao tài liệu (KPI 8)',
    k9: 'Sai sót trong quản lý lớp học (KPI 9)',
    bm03: 'Ảnh/PDF báo cáo BM03 trên 1Office (minh chứng KPI 6)',
  };

  /** Bỏ dấu, chữ thường, chỉ giữ chữ và số: "Nguyễn Hoài  Bảo" → "nguyenhoaibao". */
  const norm = (s) => String(s == null ? '' : s).replace(/[đĐ]/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const has = (v) => v != null && String(v).trim() !== '';
  const round = (n) => Math.round(n * 100) / 100;

  /** Ô Excel → số, hoặc null khi trống / không phải số. "95%" → 0.95. */
  function num(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    if (!has(v) || typeof v === 'boolean' || v instanceof Date) return null;
    const m = String(v).trim().replace(',', '.').match(/^(-?\d+(?:\.\d+)?)\s*(%?)$/);
    return m ? (m[2] ? +m[1] / 100 : +m[1]) : null;
  }
  /** Tỉ lệ trong Excel (1 = 100%) → phần trăm; số > 1 coi như đã là phần trăm. */
  function percent(v) { const n = num(v); return n == null ? null : round(n <= 1 ? n * 100 : n); }

  const quarterOf = (m) => Math.ceil(m / 3);
  function isDue(kpi, month) { return kpi.when === 'month' || (kpi.when === 'quarter' ? month % 3 === 0 : month === 12); }

  const monthOfName = (s) => { const m = norm(s).match(/^(?:thang|t)0?(\d{1,2})(?!\d)/); return m && +m[1] >= 1 && +m[1] <= 12 ? +m[1] : null; };
  const quarterOfName = (s) => { const m = norm(s).match(/^(?:quy|q)([1-4])$/); return m ? +m[1] : null; };

  /** Dòng tiêu đề có cột họ tên (tìm trong 6 dòng đầu) → { r, name } hoặc null. */
  function headerOf(rows) {
    for (let r = 0; r < Math.min(rows.length, 6); r++) {
      const c = (rows[r] || []).findIndex((v) => /^(hovaten|hoten)$/.test(norm(v)));
      if (c >= 0) return { r, name: c };
    }
    return null;
  }
  const colOf = (row, re) => (row || []).findIndex((v) => re.test(norm(v)));

  // ── Nhận dạng file ──
  function labelsOf(sheet) { return sheet.rows.slice(0, 14).map((r) => norm((r || [])[0])); }
  function sheetType(sheet) {
    const h = headerOf(sheet.rows);
    if (h) {
      const row = sheet.rows[h.r];
      if (colOf(row, /viphamtuanthu|khacphuc|phannan/) >= 0) return 'all';
      if (colOf(row, /^bm03/) >= 0) return 'k6';
      if (quarterOfName(sheet.name)) return 'k3';
      return null;
    }
    const L = labelsOf(sheet);
    if (L.some((x) => x.startsWith('itiendo')) && L.some((x) => x.startsWith('iichatluong'))) return 'k8';
    if (L.some((x) => x.startsWith('isolansaisot'))) return 'k9';
    return null;
  }
  /** → 'all' | 'k6' | 'k3' | 'k8' | 'k9' | null */
  function detect(sheets) {
    for (const s of sheets) { const t = sheetType(s); if (t) return t; }
    return null;
  }
  /** Tháng/năm trong tên ảnh BM03: "BM03_T11.2026.png" → { month: 11, year: 2026 }; không ghi thì null. */
  function periodOfName(fileName) {
    const m = /(?:^|[^A-Za-z])T(?:H[AÁ]NG)?[ _.]?0?(\d{1,2})(?!\d)(?:[._ -]*(20\d\d))?/i.exec(String(fileName || ''));
    return m && +m[1] >= 1 && +m[1] <= 12 ? { month: +m[1], year: m[2] ? +m[2] : null } : { month: null, year: null };
  }
  /** File KPI_1.xlsx… là minh chứng đã tách ở tháng trước: chỉ dùng để bù tháng còn thiếu. */
  const isCopy = (fileName) => /^KPI_\d+\b/i.test(String(fileName || ''));

  // ── Đọc từng loại file ──
  /** Vị trí cột của 1 trang KPI_All (tháng 11 bỏ cột KPI 2 → k2 = -1). */
  function allColumns(sheet) {
    const h = headerOf(sheet.rows);
    if (!h) return null;
    const row = sheet.rows[h.r];
    return { header: h.r, name: h.name, team: colOf(row, /^team$/), 1: colOf(row, /viphamtuanthu/), 2: colOf(row, /khacphuc/), 5: colOf(row, /phannan/), confirm: colOf(row, /xacnhan/) };
  }
  function parseAll(sheets) {
    const months = {};
    sheets.forEach((s) => {
      const m = monthOfName(s.name), c = m && allColumns(s);
      if (!c) return;
      const at = (r, i) => (i >= 0 ? r[i] : null);
      months[m] = s.rows.slice(c.header + 1).filter((r) => r && has(r[c.name])).map((r) => ({
        name: String(r[c.name]).trim(), team: has(at(r, c.team)) ? String(r[c.team]).trim() : '',
        1: num(at(r, c[1])), 2: percent(at(r, c[2])), 5: num(at(r, c[5])),
        ok: c.confirm < 0 ? null : has(at(r, c.confirm)),
      }));
    });
    return months;
  }
  function parseK6(sheets) {
    const months = {};
    sheets.forEach((s) => {
      const m = monthOfName(s.name), h = headerOf(s.rows);
      if (!m || !h) return;
      const row = s.rows[h.r], b = colOf(row, /^bm03/), k = colOf(row, /^baocaokpi/), ok = colOf(row, /xacnhan/);
      months[m] = s.rows.slice(h.r + 1).filter((r) => r && has(r[h.name])).map((r) => ({
        name: String(r[h.name]).trim(), bm03: percent(r[b]), report: k < 0 ? null : percent(r[k]), ok: ok < 0 ? null : has(r[ok]),
      }));
    });
    return months;
  }
  /** KPI 6 = trung bình 2 cột BM03 và Báo cáo KPI; thiếu 1 cột → chưa kết luận. */
  const k6Value = (p) => (p && p.bm03 != null && p.report != null ? round((p.bm03 + p.report) / 2) : null);

  /** KPI 3: trung bình các khoá CÓ điểm của từng người (giống hàm AVERAGE trong file, ô trống bỏ qua). */
  function parseK3(sheets) {
    const quarters = {};
    sheets.forEach((s) => {
      const q = quarterOfName(s.name), h = headerOf(s.rows);
      if (!q || !h) return;
      const row = s.rows[h.r], courses = [];
      row.forEach((v, i) => { if (i > h.name && has(v) && !/^(tb|trungbinh|ghichu|.*xacnhan)$/.test(norm(v))) courses.push(i); });
      quarters[q] = s.rows.slice(h.r + 1).filter((r) => r && has(r[h.name])).map((r) => {
        const list = courses.map((i) => percent(r[i])).filter((x) => x != null);
        return { name: String(r[h.name]).trim(), courses: list.length, value: list.length ? round(list.reduce((a, b) => a + b, 0) / list.length) : null };
      });
    });
    return quarters;
  }

  /** "HCM0001_NguyenVanA" / "Nguyễn Văn A" → khoá tên để so với người đang chọn. */
  const sheetPerson = (name) => norm(String(name).replace(/^[^_.]*\d[^_.]*[_.]/, ''));
  function monthColumns(sheet) {
    for (let r = 0; r < Math.min(sheet.rows.length, 4); r++) {
      const cols = {};
      (sheet.rows[r] || []).forEach((v, i) => { const m = i > 0 ? monthOfName(v) : null; if (m) cols[m] = i; });
      if (Object.keys(cols).length) return cols;
    }
    return {};
  }
  function rowBy(sheet, prefix) { return sheet.rows.find((r) => r && norm(r[0]).startsWith(prefix)) || []; }
  /** → { khoá tên: { tháng: { value, task, due, note } } } */
  function parseK8(sheets) {
    const out = {};
    sheets.filter((s) => sheetType(s) === 'k8').forEach((s) => {
      const cols = monthColumns(s), months = {};
      const A = rowBy(s, 'itiendo'), B = rowBy(s, 'iichatluong'), T = rowBy(s, 'noidungphutrach'), D = rowBy(s, 'ngayyeucau'), K = rowBy(s, 'diemkpi');
      Object.keys(cols).forEach((m) => {
        const i = cols[m], a = num(A[i]), b = num(B[i]), shown = num(K[i]);
        if (a == null && b == null && !has(T[i])) return;
        const value = a == null || b == null ? null : round(a + b);
        months[m] = { value, task: has(T[i]) ? String(T[i]).trim() : '', due: D[i] instanceof Date ? D[i].toISOString().slice(0, 10) : '', note: value != null && shown != null && shown !== value ? `File ghi điểm KPI ${shown}, cộng lại là ${value}` : '' };
      });
      out[sheetPerson(s.name)] = months;
    });
    return out;
  }
  function parseK9(sheets) {
    const out = {};
    sheets.filter((s) => sheetType(s) === 'k9').forEach((s) => {
      const cols = monthColumns(s), months = {};
      const A = rowBy(s, 'isolansaisot'), B = rowBy(s, 'iisolanvipham'), C = s.rows.find((r) => r && /xacnhan/.test(norm(r[0]))) || [];
      Object.keys(cols).forEach((m) => {
        const a = num(A[cols[m]]), b = num(B[cols[m]]);
        if (a == null && b == null) return;
        months[m] = { value: a == null || b == null ? null : a + b, ok: has(C[cols[m]]) };
      });
      out[sheetPerson(s.name)] = months;
    });
    return out;
  }
  const PARSERS = { all: parseAll, k6: parseK6, k3: parseK3, k8: parseK8, k9: parseK9 };

  /** Đọc 1 file → { type, data } (type null = không nhận ra). */
  function parse(sheets) { const type = detect(sheets); return { type, data: type ? PARSERS[type](sheets) : null }; }

  /** Gộp vào dữ liệu đã lưu. copy = file minh chứng cũ: không ghi đè số từ file tổng hợp. */
  function merge(old, type, data, copy) {
    const out = Object.assign({}, old), cur = out[type] || {};
    const join = (a, b) => (copy ? Object.assign({}, b, a) : Object.assign({}, a, b));
    if (type === 'k8' || type === 'k9') {
      const people = Object.assign({}, cur);
      Object.keys(data).forEach((p) => { people[p] = join(cur[p] || {}, data[p]); });
      out[type] = people;
    } else out[type] = join(cur, data);
    return out;
  }

  const find = (list, name) => (list || []).find((p) => norm(p.name) === norm(name)) || null;
  function personMonths(map, name) {
    const k = norm(name);
    if (!map || !k) return null;
    return map[k] || null;
  }

  /** KPI 7: giải pháp đã triển khai VÀ đã được phê duyệt trong năm. */
  const initiativeCount = (list, year) => (list || []).filter((x) => x.status === 'done' && x.approved && +x.year === +year).length;

  /**
   * 1 ô KPI → { value, state, note }.
   * state: 'ready' có số · 'unconfirmed' có số nhưng chưa xác nhận · 'missing' đến hạn mà chưa có · 'off' không phải điền.
   * ctx: { data, manual: { '7-12': {value} }, initiatives, year }
   */
  function cell(id, month, name, ctx) {
    const kpi = KPIS[id - 1], due = isDue(kpi, month), d = ctx.data || {};
    const typed = ctx.manual && ctx.manual[id + '-' + month];
    let value = null, ok = null, note = '';
    if (typed && has(typed.value)) { value = typed.value; note = typed.note || 'Nhập tay'; }
    else if (kpi.src === 'all') {
      const list = d.all && d.all[month], p = find(list, name);
      if (p) { value = p[id]; ok = p.ok; if (value == null) note = 'File tháng này không có cột của KPI ' + id; }
      else note = list ? 'Không thấy tên trong file tổng hợp' : 'Chưa có trang Tháng ' + month + ' trong file tổng hợp';
    } else if (id === 6) {
      const list = d.k6 && d.k6[month], p = find(list, name);
      if (p) { value = k6Value(p); ok = p.ok; if (value == null) note = 'Thiếu điểm BM03 hoặc Báo cáo KPI'; }
      else note = list ? 'Không thấy tên trong file KPI 6' : 'File KPI 6 chưa có trang Tháng ' + month;
    } else if (id === 3) {
      const q = quarterOf(month), list = d.k3 && d.k3[q], p = find(list, name);
      if (p) { value = p.value; note = p.courses ? p.courses + ' khoá có điểm' : 'Chưa có điểm khoá nào'; }
      else note = list ? 'Không thấy tên trong Quý ' + q : 'Chưa có trang Quý ' + q;
    } else if (id === 8 || id === 9) {
      const map = personMonths(d['k' + id], name), p = map && map[month];
      if (p) { value = p.value; note = p.note || ''; if (id === 9) ok = p.ok; if (value == null) note = 'File còn ô trống ở tháng ' + month; }
      else note = map ? 'Chưa điền tháng ' + month : 'Chưa có file KPI ' + id + ' mang tên bạn';
    } else if (id === 7) {
      const n = initiativeCount(ctx.initiatives, ctx.year);
      if (n) { value = n; note = 'Đếm từ thẻ Cải tiến'; } else note = 'Chưa có giải pháp nào đã triển khai và được phê duyệt trong năm';
    } else note = 'Nhập tay khi có kết quả';
    const state = value == null ? (due ? 'missing' : 'off') : !due ? 'off' : ok === false ? 'unconfirmed' : 'ready';
    return { id, month, due, value, state, note };
  }
  const monthRows = (month, name, ctx) => KPIS.map((k) => cell(k.id, month, name, ctx));
  function summary(rows) {
    const due = rows.filter((r) => r.due);
    return { due: due.length, ready: due.filter((r) => r.state === 'ready').length, unconfirmed: due.filter((r) => r.state === 'unconfirmed').length, missing: due.filter((r) => r.state === 'missing').length };
  }
  /** 10 dòng để dán vào cột Txx-TH; KPI không đến hạn hoặc chưa có số để trống. */
  const columnText = (rows) => rows.map((r) => (r.due && r.value != null ? String(r.value) : '')).join('\n');

  /** File minh chứng cần có trong thư mục THANG mm. */
  function evidenceFor(month, data) {
    const list = [{ id: 1, src: 'all' }, { id: 2, src: 'all' }, { id: 5, src: 'all' }, { id: 6, src: 'k6' }, { id: 6, src: 'bm03' }, { id: 8, src: 'k8' }, { id: 9, src: 'k9' }];
    if (month % 3 === 0) list.splice(2, 0, { id: 3, src: 'k3' });
    // Tháng giữa quý mà file tổng hợp bỏ cột KPI 2 (từ tháng 11/2026) → không cần minh chứng KPI 2.
    const people = data && data.all && data.all[month];
    const noK2 = people && people.length && people.every((p) => p[2] == null);
    return list.filter((e) => !(e.id === 2 && noK2 && month % 3 !== 0)).map((e) => ({ id: e.id, src: e.src, file: 'KPI_' + e.id + (e.src === 'bm03' ? '.pdf' : '.xlsx') }));
  }
  const folderName = (month) => 'THANG ' + String(month).padStart(2, '0');

  // ── Dashboard Phòng Dự án ──
  function monthsWithData(data) { return [...new Set(Object.keys((data && data.all) || {}).concat(Object.keys((data && data.k6) || {})).map(Number))].sort((a, b) => a - b); }
  /**
   * Bảng cả phòng 1 tháng. Người lấy từ file tổng hợp (gốc) + ai chỉ có ở file KPI 6.
   * issues: lỗi tuân thủ, phàn nàn, thiếu tên ở file kia, chưa xác nhận.
   */
  function department(data, month, team) {
    const all = (data && data.all && data.all[month]) || null, k6 = (data && data.k6 && data.k6[month]) || null;
    const k3 = month % 3 === 0 ? (data && data.k3 && data.k3[quarterOf(month)]) || null : null;
    const rows = (all || []).map((p) => ({ name: p.name, team: p.team, 1: p[1], 2: p[2], 5: p[5], ok: p.ok }));
    (k6 || []).forEach((p) => { if (!find(rows, p.name)) rows.push({ name: p.name, team: '', 1: null, 2: null, 5: null, ok: null, onlyK6: true }); });
    const teams = [...new Set(rows.map((r) => r.team).filter(Boolean))];
    // File KPI 6 và KPI 3 chỉ lập cho tổ giáo viên: chỉ nhắc "thiếu tên" với tổ có người trong file đó.
    const teamsIn = (list) => new Set(rows.filter((r) => find(list, r.name)).map((r) => r.team));
    const t6 = teamsIn(k6), t3 = teamsIn(k3);
    rows.forEach((r) => {
      const a = find(k6, r.name), b = find(k3, r.name);
      r[6] = k6Value(a); r[3] = b ? b.value : null;
      r.issues = [];
      if (r[1] > 0) r.issues.push({ lv: 'bad', t: r[1] + ' lỗi tuân thủ mức 3 trở lên' });
      if (r[5] > 0) r.issues.push({ lv: 'bad', t: r[5] + ' lần khách hàng phàn nàn' });
      if (r[2] != null && r[2] < 100) r.issues.push({ lv: 'bad', t: 'Mới khắc phục ' + r[2] + '% lỗi' });
      if (r[6] != null && r[6] < 100) r.issues.push({ lv: 'bad', t: 'Báo cáo đạt ' + r[6] + '%' });
      if (r.onlyK6 && all) r.issues.push({ lv: 'warn', t: 'Thiếu tên trong file tổng hợp' });
      if (!r.onlyK6 && k6 && !a && t6.has(r.team)) r.issues.push({ lv: 'warn', t: 'Thiếu tên trong file KPI 6' });
      if (k3 && !b && t3.has(r.team)) r.issues.push({ lv: 'warn', t: 'Thiếu tên trong file KPI 3' });
      if (r.ok === false) r.issues.push({ lv: 'warn', t: 'Chưa xác nhận' });
      if (a && a.ok === false) r.issues.push({ lv: 'warn', t: 'Teamlead chưa xác nhận KPI 6' });
      if (all && !r.onlyK6 && (r[1] == null || r[5] == null)) r.issues.push({ lv: 'warn', t: 'Còn ô trống trong file tổng hợp' });
    });
    const shown = team ? rows.filter((r) => r.team === team) : rows;
    const sum = (k) => shown.reduce((s, r) => s + (r[k] || 0), 0);
    const clean = shown.filter((r) => !r.issues.length).length;
    return { rows: shown, teams, has: { all: !!all, k6: !!k6, k3: !!k3 }, total: shown.length, clean, 
      // Thiếu hẳn 1 file nguồn của tháng → chưa thể nói "không có vấn đề".
      cleanPct: shown.length && all && k6 ? Math.round((clean / shown.length) * 100) : null, errors: all ? sum(1) : null, complaints: all ? sum(5) : null };
  }
  function trend(data, team) {
    return monthsWithData(data).map((m) => { const d = department(data, m, team); return { month: m, total: d.total, cleanPct: d.cleanPct, errors: d.errors, complaints: d.complaints }; }).filter((x) => x.total);
  }

  const api = { KPIS, SOURCES, norm, num, percent, quarterOf, isDue, monthOfName, quarterOfName, periodOfName, headerOf, allColumns, monthColumns, sheetPerson, sheetType, detect, isCopy, parse, merge, find, cell, monthRows, summary, columnText, evidenceFor, folderName, monthsWithData, department, trend, initiativeCount };
  global.EduKpiCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
