/* ============================================================
   js/kpi-hub/kpi-xlsx.js — đọc file KPI bằng ExcelJS và tạo file minh chứng đúng "Hướng dẫn KPI":
     KPI_1/2/5  lọc tên mình, chỉ hiện cột của KPI đó, ẩn các tháng khác
     KPI_3      ẩn các quý khác, lọc tên mình · KPI_6 ẩn các tháng khác
     KPI_8/9    ẩn trang của người khác và cột các tháng khác
     KPI_6.pdf  ảnh chụp BM03 đặt vào PDF thật (đổi đuôi .png thành .pdf thì không mở được)
   Chạy hoàn toàn trên máy. File gốc người dùng chọn không bị sửa.
   ============================================================ */
(function (global) {
  'use strict';
  const C = global.EduKpiCore || (typeof require === 'function' ? require('./kpi-core.js') : null);

  function plain(v) {
    if (v == null) return null;
    if (v instanceof Date || typeof v !== 'object') return v;
    if ('formula' in v || 'sharedFormula' in v) return v.result == null || (typeof v.result === 'object' && !(v.result instanceof Date)) ? null : v.result;
    if (v.richText) return v.richText.map((t) => t.text).join('');
    if ('text' in v) return plain(v.text);
    return null; // ô lỗi (#DIV/0!…)
  }
  function toSheet(ws) {
    const rows = [], links = {}; // links: 'dòng:cột' (từ 0) → địa chỉ
    const nc = Math.min(ws.columnCount, 120), nr = Math.min(ws.rowCount, 500); // file KPI cá nhân rộng ~100 cột
    for (let r = 1; r <= nr; r++) {
      const row = ws.getRow(r), a = [];
      for (let c = 1; c <= nc; c++) { const cell = row.findCell(c), v = cell ? cell.value : null; a.push(plain(v)); if (v && v.hyperlink) links[(r - 1) + ':' + (c - 1)] = String(v.hyperlink); }
      rows.push(a);
    }
    return { name: ws.name, rows, links };
  }
  async function open(ExcelJS, buffer) { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buffer); return wb; }
  /** Mở để ĐỌC: nhớ file vừa mở, vì file trong thư mục được đọc số rồi soát ngay sau đó. Không dùng khi sẽ sửa workbook. */
  let last = { buffer: null, book: null };
  async function peek(ExcelJS, buffer) {
    if (last.buffer !== buffer) { const wb = await open(ExcelJS, buffer); last = { buffer, book: wb.worksheets.map((ws) => ({ ws, sheet: toSheet(ws) })) }; }
    return last.book;
  }
  /** Có JSZip thì bù lại các công thức ra số 0 (xem EduKpiScore.zeroCells). */
  async function read(ExcelJS, buffer, JSZip) {
    const sheets = (await peek(ExcelJS, buffer)).map((x) => x.sheet);
    if (!JSZip) return sheets;
    const S = global.EduKpiScore || require('./score-core.js'), zip = await JSZip.loadAsync(buffer);
    const text = (p) => (p && zip.file(p) ? zip.file(p).async('string') : '');
    const wb = await text('xl/workbook.xml'), wr = await text('xl/_rels/workbook.xml.rels');
    for (const s of sheets) S.zeroCells(await text(S.sheetPath(wb, wr, s.name))).forEach(([r, c]) => { if (s.rows[r] && s.rows[r][c] == null && c < s.rows[r].length) s.rows[r][c] = 0; });
    return sheets;
  }

  /** Chỉ để hiện 1 trang; trang đó là trang mở ra đầu tiên. */
  function only(wb, keep) {
    wb.worksheets.forEach((ws) => { ws.state = ws === keep ? 'visible' : 'hidden'; });
    const i = wb.worksheets.indexOf(keep);
    wb.views = [Object.assign({ x: 0, y: 0, width: 20000, height: 12000 }, (wb.views || [])[0], { firstSheet: i, activeTab: i, visibility: 'visible' })];
    wb.worksheets.forEach((ws) => { ws.views = (ws.views && ws.views.length ? ws.views : [{}]).map((v) => Object.assign({}, v, { tabSelected: ws === keep })); });
  }
  function filterPerson(ws, sheet, header, nameCol, person) {
    let hit = 0;
    for (let r = header + 1; r < sheet.rows.length; r++) {
      const v = sheet.rows[r][nameCol];
      const mine = C.norm(v) === C.norm(person);
      if (mine) hit++;
      ws.getRow(r + 1).hidden = !mine;
    }
    return hit;
  }

  /** → ArrayBuffer của file minh chứng; ném lỗi tiếng Việt khi file nguồn không có dữ liệu cần. */
  async function evidence(ExcelJS, buffer, id, month, person) {
    const wb = await open(ExcelJS, buffer);
    const sheets = wb.worksheets.map((ws) => ({ ws, sheet: toSheet(ws) }));
    const fail = (t) => { throw new Error(t); };
    if (id === 1 || id === 2 || id === 5) {
      const s = sheets.find((x) => C.monthOfName(x.sheet.name) === month) || fail(`File tổng hợp chưa có trang Tháng ${month}`);
      const c = C.allColumns(s.sheet) || fail('Không đọc được dòng tiêu đề');
      if (c[id] < 0) fail(`Trang Tháng ${month} không có cột KPI ${id}`);
      if (!filterPerson(s.ws, s.sheet, c.header, c.name, person)) fail(`Không thấy "${person}" ở trang Tháng ${month}`);
      [1, 2, 5].forEach((k) => { if (c[k] >= 0) s.ws.getColumn(c[k] + 1).hidden = k !== id; }); // nguồn có thể là minh chứng cũ đang ẩn cột này
      s.ws.autoFilter = { from: { row: c.header + 1, column: 1 }, to: { row: s.sheet.rows.length, column: Math.max(c.confirm, c.name, c[id]) + 1 } };
      only(wb, s.ws);
    } else if (id === 3) {
      const q = C.quarterOf(month), s = sheets.find((x) => C.quarterOfName(x.sheet.name) === q), h = s && C.headerOf(s.sheet.rows);
      if (!h) fail(`File KPI 3 chưa có dữ liệu Quý ${q}`);
      if (!filterPerson(s.ws, s.sheet, h.r, h.name, person)) fail(`Không thấy "${person}" ở trang Quý ${q}`);
      only(wb, s.ws);
    } else if (id === 6) {
      const s = sheets.find((x) => C.monthOfName(x.sheet.name) === month) || fail(`File KPI 6 chưa có trang Tháng ${month}`);
      only(wb, s.ws);
    } else if (id === 8 || id === 9) {
      const s = sheets.find((x) => C.sheetType(x.sheet) === 'k' + id && C.sheetPerson(x.sheet.name) === C.norm(person)) || fail(`File KPI ${id} không có trang mang tên "${person}"`);
      const cols = C.monthColumns(s.sheet);
      if (cols[month] == null) fail(`Trang không có cột Tháng ${month}`);
      Object.keys(cols).forEach((m) => { s.ws.getColumn(cols[m] + 1).hidden = +m !== month; });
      only(wb, s.ws);
    }
    return wb.xlsx.writeBuffer();
  }

  /** buffers: dữ liệu hoặc hàm trả về dữ liệu (chỉ đọc khi cần). Có nhiều file cùng loại (vd bản tổng hợp cũ và mới): thử lần lượt, lấy file đầu tiên có đủ dữ liệu. */
  async function evidenceFrom(ExcelJS, buffers, id, month, person) {
    let err = null; // báo lỗi của file đầu tiên (mới nhất)
    for (const b of buffers) { try { return await evidence(ExcelJS, typeof b === 'function' ? await b() : b, id, month, person); } catch (e) { err = err || e; } }
    throw err || new Error('Chưa chọn file nguồn');
  }

  /**
   * Soát 1 file minh chứng đã có (thường là làm tay). f: { name, kind: loại theo nội dung thật, buffer }.
   * → { lv: '' đạt | 'warn' | 'bad', notes }
   */
  async function inspect(ExcelJS, f, month, person) {
    const bad = [], warn = [], done = () => ({ lv: bad.length ? 'bad' : warn.length ? 'warn' : '', notes: bad.concat(warn) });
    if (/^KPI_6\.(png|jpe?g)$/i.test(f.name)) { if (f.kind !== 'png' && f.kind !== 'jpeg') bad.push('Không mở được ảnh'); return done(); } // ảnh BM03 để nguyên cũng được
    const n = /^KPI_(\d+)\.(xlsx|pdf)$/i.exec(f.name), ext = (/\.(\w+)$/.exec(f.name) || [])[1];
    if (!n) { bad.push('Tên file phải theo mẫu KPI_1.xlsx'); return done(); }
    if (f.kind !== ext.toLowerCase()) { bad.push(/png|jpeg/.test(f.kind) ? `Đây là ảnh bị đổi đuôi thành .${ext}, không mở được. Hãy tạo lại thành file thật` : `Nội dung không phải file .${ext}`); return done(); }
    if (f.kind === 'pdf') { if (+n[1] !== 6) warn.push('Chỉ KPI 6 dùng file PDF'); return done(); }
    const id = +n[1], quarter = id === 3;
    let book; try { book = await peek(ExcelJS, f.buffer); } catch (e) { bad.push('Không mở được file Excel'); return done(); }
    const shown = book.filter((x) => x.ws.state === 'visible');
    if (id === 8 || id === 9) {
      const mine = shown.filter((x) => C.sheetPerson(x.sheet.name) === C.norm(person));
      if (!mine.length) { bad.push(`Không hiện trang mang tên "${person}"`); return done(); }
      if (C.sheetType(mine[0].sheet) !== 'k' + id) bad.push(`Nội dung không phải file KPI ${id}`);
      if (shown.length > mine.length) warn.push('Còn hiện trang của người khác hoặc trang khác');
      const cols = C.monthColumns(mine[0].sheet), on = Object.keys(cols).map(Number).filter((m) => !mine[0].ws.getColumn(cols[m] + 1).hidden);
      if (!on.includes(month)) bad.push(`Không hiện cột Tháng ${month}`);
      if (on.some((m) => m !== month)) warn.push('Còn hiện cột của tháng khác');
      return done();
    }
    const want = quarter ? C.quarterOf(month) : month, of = (x) => (quarter ? C.quarterOfName(x.sheet.name) : C.monthOfName(x.sheet.name)), label = quarter ? 'Quý' : 'Tháng';
    const hit = shown.find((x) => of(x) === want);
    if (!hit) { bad.push(`Không hiện trang ${label} ${want}`); return done(); }
    if (shown.length > 1) warn.push(`Còn hiện ${shown.length - 1} trang khác ngoài ${label} ${want}`);
    if (id === 6) { if (C.sheetType(hit.sheet) !== 'k6') bad.push('Nội dung không phải file KPI 6'); return done(); }
    const h = C.headerOf(hit.sheet.rows);
    if (!h) { bad.push('Không thấy cột Họ và tên'); return done(); }
    const names = hit.sheet.rows.map((r, i) => ({ v: r[h.name], i })).filter((x) => x.i > h.r && C.norm(x.v) && !hit.ws.getRow(x.i + 1).hidden);
    if (!names.some((x) => C.norm(x.v) === C.norm(person))) bad.push(`Không hiện dòng của "${person}"`);
    const others = names.filter((x) => C.norm(x.v) !== C.norm(person)).length;
    if (others) warn.push(`Còn hiện ${others} người khác`);
    if (id === 1 || id === 2 || id === 5) {
      const c = C.allColumns(hit.sheet), off = (k) => c[k] < 0 || hit.ws.getColumn(c[k] + 1).hidden;
      const extra = [1, 2, 5].filter((k) => k !== id && !off(k));
      if (off(id)) bad.push(extra.length === 1 ? `File đang hiện KPI ${extra[0]}, có thể đặt nhầm tên` : `Không hiện cột của KPI ${id}`);
      else if (extra.length) warn.push(`Còn hiện cột của KPI ${extra.join(', ')}`);
    }
    return done();
  }

  /** Ảnh BM03 → PDF 1 trang A4 ngang. img: { dataUrl, width, height, format }. */
  function imagePdf(JsPDF, img) {
    const doc = new JsPDF({ orientation: img.width >= img.height ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), k = Math.min((W - 48) / img.width, (H - 48) / img.height);
    doc.addImage(img.dataUrl, img.format, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k, undefined, 'FAST');
    return doc.output('arraybuffer');
  }

  global.EduKpiXlsx = { read, evidence, evidenceFrom, inspect, imagePdf };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.EduKpiXlsx;
})(typeof window !== 'undefined' ? window : globalThis);
