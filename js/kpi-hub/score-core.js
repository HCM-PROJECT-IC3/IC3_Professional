/* ============================================================
   js/kpi-hub/score-core.js — LOGIC THUẦN của thẻ "Điểm KPI". Không DOM, không mạng.
   File "BẢNG KPI VÀ BÁO CÁO KẾT QUẢ KPI CÁ NHÂN" (.xlsm) có các nhóm cột theo tháng:
     CT chỉ tiêu · TH thực hiện · MC minh chứng · DG đánh giá của CBQL · HT mức hoàn thành · KQ điểm
   Điểm tính lại đúng công thức trong file (cột HT, KQ), đã so với Excel thật.
     • Điểm lấy theo cột DG; CBQL chưa sửa thì DG = TH.
     • Ô đến hạn để trống tính 0 điểm nhưng vẫn nằm trong mẫu số. KPS/CTK thì bỏ khỏi mẫu số.
   Điền file: sửa thẳng XML trong gói .xlsm (macro, khoá trang, công thức giữ nguyên), chỉ đụng cột TH và MC.
   ============================================================ */
(function (global) {
  'use strict';
  const C = global.EduKpiCore || (typeof require === 'function' ? require('./kpi-core.js') : null);
  const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
  const CAP = 1.33;

  // ── Đọc file ──
  const group = (v) => { const m = /^\s*(?:T(\d{1,2})|(Năm))\s*-\s*(CT|TH|MC|DG|HT|KQ)\s*$/i.exec(String(v == null ? '' : v).normalize('NFC')); return m ? { m: m[2] ? 13 : +m[1], g: m[3].toUpperCase() } : null; };
  const FIELDS = { stt: /^stt$/, name: /^tenkpi$/, unit: /^donvi$/, dir: /^loaikpi$/, min: /^min$/, accept: /^nguongchapnhan$/, target: /^chitieu$/, max: /^max$/, freq: /^tansuatbaocao$/, calc: /^hinhthuctinh$/, weight: /^tytrong$/ };
  function columns(sheet) {
    for (let r = 0; r < Math.min(sheet.rows.length, 8); r++) {
      const row = sheet.rows[r] || [], g = { CT: [], TH: [], MC: [], DG: [] }, f = {};
      row.forEach((v, c) => { const x = group(v); if (x) { if (g[x.g]) g[x.g][x.m] = c; } else Object.keys(FIELDS).forEach((k) => { if (f[k] == null && FIELDS[k].test(C.norm(v))) f[k] = c; }); });
      if (g.TH[1] != null && g.TH[12] != null && g.CT[1] != null && Object.keys(FIELDS).every((k) => f[k] != null)) return { header: r, f, g };
    }
    return null;
  }
  const detect = (sheets) => sheets.some((s) => !!columns(s));

  /** Giá trị ô kết quả: số, 'KPS', 'CTK' hoặc null (trống). Chữ khác → null, được báo ở audit. */
  function result(v) {
    const t = String(v == null ? '' : v).trim().toUpperCase();
    if (t === 'KPS' || t === 'CTK') return t;
    if (typeof v === 'string' && /%\s*$/.test(v)) return C.num(v.replace('%', ''));
    return C.num(v);
  }
  /** KPI trong file ứng với KPI số mấy của KPI Hub (theo tên); vị trí khác có bộ KPI khác → 0. */
  function coreId(name) {
    const n = C.norm(name), k = C.KPIS.find((x) => { const a = C.norm(x.name); return n && (n.startsWith(a) || a.startsWith(n)); });
    return k ? k.id : 0;
  }
  /** "3.8.DA_GVTH_HCM0001_Tran Van Dat.xlsm" → "Tran Van Dat"; tên file không theo mẫu → ''. */
  function personOfFile(fileName) {
    const m = /_[A-Z]+\d+_(.+?)(?:\s*\(\d+\))?(?:[ _-]+T\d{1,2})?\.xls[xm]$/i.exec(String(fileName || ''));
    return m ? m[1].replace(/_/g, ' ').trim() : '';
  }
  function parse(sheets) {
    const s = sheets.find((x) => columns(x)), col = s && columns(s);
    if (!col) return null;
    const rows = [];
    for (let r = col.header + 1; r < s.rows.length; r++) {
      const a = s.rows[r] || [], id = C.num(a[col.f.stt]);
      if (id == null || !String(a[col.f.name] || '').trim()) continue;
      const at = (g, m) => a[col.g[g][m]], f = (k) => a[col.f[k]];
      const name = String(f('name')).trim();
      rows.push({
        id, core: coreId(name), name, r, unit: String(f('unit') || '').trim(), down: C.norm(f('dir')) === 'nguoc',
        min: C.num(f('min')), accept: C.num(f('accept')), target: C.num(f('target')), max: C.num(f('max')), weight: C.num(f('weight')) || 0,
        freq: String(f('freq') || '').trim(), calc: C.norm(f('calc')),
        ct: MONTHS.map((m) => C.num(at('CT', m))), yearCt: C.num(at('CT', 13)),
        th: MONTHS.map((m) => result(at('TH', m))), dg: MONTHS.map((m) => (col.g.DG[m] == null ? null : result(at('DG', m)))),
        odd: MONTHS.filter((m) => String(at('TH', m) == null ? '' : at('TH', m)).trim() !== '' && result(at('TH', m)) == null),
        mc: MONTHS.map((m) => (s.links && s.links[r + ':' + col.g.MC[m]]) || ''),
        mcText: MONTHS.map((m) => !!String(at('MC', m) == null ? '' : at('MC', m)).trim()),
      });
    }
    return rows.length ? { sheet: s.name, header: col.header, cols: { TH: col.g.TH, MC: col.g.MC }, rows } : null;
  }

  // ── Tính điểm ──
  const isSkip = (v) => v === 'KPS' || v === 'CTK';
  /** Cột HT: mức hoàn thành (%) hoặc null. v = kết quả, ct = chỉ tiêu của kỳ. */
  function completion(row, v, ct) {
    if (typeof v !== 'number' || ct == null) return null;
    const { min: H, accept: I, target: J, max: K } = row;
    if (!row.down) {
      if (!J || !ct || J === H) return null;
      if (v < I * ct / J) return 0;
      return Math.min((v - ct * H / J) / (ct - ct * H / J), (K - H) / (J - H), CAP) * 100;
    }
    const k = J ? ct / J : 0, lim = J ? I * k : I, best = K * k, worst = J ? H * k : H;
    if (v > lim) return 0;
    if (J - K <= H - J && best <= v) return ct === worst ? null : Math.min((v - worst) / (ct - worst), CAP) * 100;
    if (J - K > H - J && best <= v && v <= I * k) return Math.min((ct - v) / (ct - best) + 1, CAP) * 100;
    return CAP * 100;
  }
  const actual = (row, i) => (row.dg[i] == null ? row.th[i] : row.dg[i]);
  /** Cột Năm-DG. */
  function yearValue(row, values) {
    const due = row.ct.filter((x) => x != null && x >= 0).length, n = (t) => values.filter((v) => v === t).length;
    if (due === n('CTK')) return 'CTK';
    if (due === n('KPS')) return 'KPS';
    const nums = values.filter((v) => typeof v === 'number');
    if (row.calc === 'trungbinh') return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
    if (row.calc === 'tiendo') { const l = values.filter((v) => v != null); return l.length ? l[l.length - 1] : 0; }
    return nums.reduce((a, b) => a + b, 0);
  }
  function total(list) {
    const den = list.reduce((s, x) => s + (x.ct != null && x.ct >= 0 && !isSkip(x.v) ? x.weight : 0), 0);
    const rows = list.map((x) => ({ id: x.id, value: x.v, done: x.done, points: x.done == null || !den ? null : x.done * x.weight / den }));
    return { rows, score: rows.reduce((s, x) => s + (x.points || 0), 0), weight: den };
  }
  /** Điểm 1 tháng (cột Txx-KQ). */
  const month = (book, m) => total(book.rows.map((r) => ({ id: r.id, weight: r.weight, ct: r.ct[m - 1], v: actual(r, m - 1), done: completion(r, actual(r, m - 1), r.ct[m - 1]) })));
  /** Điểm cả năm (cột Năm-KQ). fill(row, tháng) → giá trị giả định cho ô đến hạn còn trống; bỏ qua = để trống. */
  function year(book, fill) {
    return total(book.rows.map((r) => {
      const vals = MONTHS.map((m) => { const v = actual(r, m - 1); return v == null && fill && r.ct[m - 1] != null ? fill(r, m) : v; });
      const v = yearValue(r, vals), ct = r.yearCt == null ? r.target : r.yearCt;
      return { id: r.id, weight: r.weight, ct, v, done: completion(r, v, ct) };
    }));
  }
  const best = (r) => (r.down ? Math.min(r.target, r.max) : Math.max(r.target, r.max));
  const open = (r) => MONTHS.filter((m) => r.ct[m - 1] != null && actual(r, m - 1) == null);
  const hasMonth = (book, m) => book.rows.some((r) => actual(r, m - 1) != null);
  const monthsDone = (book) => MONTHS.filter((m) => hasMonth(book, m));
  const n2 = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
  const unitOf = (r) => (r.unit === '%' ? '%' : '');
  /** Câu nói rõ mốc mất điểm của KPI. */
  const floorText = (r) => (r.down ? `Trên ${n2(r.accept)}${unitOf(r)} là 0 điểm` : `Dưới ${n2(r.accept)}${unitOf(r)} là 0 điểm`);

  // ── Link minh chứng ──
  function urlOf(s) { try { const u = new URL(String(s || '').trim()); return u.protocol === 'https:' ? u : null; } catch (e) { return null; } }
  const fileOfLink = (link) => { const u = urlOf(link); return u ? (u.searchParams.get('file') || (/\.(xlsx|xlsm|pdf|docx)$/i.test(u.pathname) ? decodeURIComponent(u.pathname.split('/').pop()) : '')) : ''; };
  const docKey = (link) => { const u = urlOf(link); return u ? (u.searchParams.get('sourcedoc') || u.pathname).toLowerCase() : ''; };
  /**
   * Địa chỉ thư mục SharePoint → địa chỉ file KPI_n trong thư mục THANG mm.
   * Nhận địa chỉ trên thanh trình duyệt (…AllItems.aspx?id=/sites/…) hoặc địa chỉ thư mục trực tiếp.
   * Link chia sẻ dạng /:f:/s/… không chứa đường dẫn thật nên không suy ra được → ''.
   */
  function folderFile(folder, m, file) {
    const u = urlOf(folder);
    if (!u || /^\/:[a-z]:\//i.test(u.pathname)) return '';
    let p = u.searchParams.get('id') || u.searchParams.get('RootFolder') || '';
    if (!p) { if (/\.aspx$/i.test(u.pathname)) return ''; try { p = decodeURIComponent(u.pathname); } catch (e) { return ''; } }
    const seg = p.split('/').filter(Boolean);
    if (seg.length && /^th[aá]ng[ _]?\d{1,2}$/i.test(seg[seg.length - 1].normalize('NFC'))) seg.pop();
    if (seg.length < 2) return '';
    return `${u.origin}/${seg.concat(C.folderName(m), file).map(encodeURIComponent).join('/')}?web=1`;
  }

  // ── Soát lỗi ──
  /** source(coreId, tháng) → số theo file nguồn hoặc null. Trả về [{ lv, id, m, text }] tới hết tháng upTo. */
  function audit(book, upTo, source) {
    const out = [], seen = {}, add = (lv, r, m, text) => out.push({ lv, id: r.id, m, text });
    book.rows.forEach((r) => MONTHS.filter((m) => m <= upTo).forEach((m) => {
      const i = m - 1, th = r.th[i], link = r.mc[i], due = r.ct[i] != null;
      if (r.odd.includes(m)) add('bad', r, m, 'Ô kết quả có chữ lạ, chỉ nhận số, CTK hoặc KPS');
      else if (due && th == null) add('bad', r, m, 'Chưa điền kết quả');
      if (th != null && r.dg[i] != null && r.dg[i] !== th) add('warn', r, m, `CBQL ghi nhận ${n2k(r.dg[i])}, bạn báo cáo ${n2k(th)}`);
      const src = r.core && source && th != null ? source(r.core, m) : null;
      if (src != null && src !== th) add('bad', r, m, `File KPI ghi ${n2k(th)}, file nguồn là ${n2k(src)}`);
      if (th != null && !isSkip(th) && !link) add(r.mcText[i] ? 'warn' : 'bad', r, m, r.mcText[i] ? 'Ô minh chứng có chữ nhưng không có link' : 'Chưa gắn minh chứng');
      const f = link && r.core ? fileOfLink(link) : '', n = /^KPI[ _]?(\d+)/i.exec(f);
      if (n && +n[1] !== r.core) add('bad', r, m, `Link minh chứng mở file ${f}`);
      else if (f && !n && r.core !== 6) add('warn', r, m, `Link minh chứng mở file ${f}, chưa phải KPI_${r.core}.xlsx`);
      // KPI 6 dùng chung 1 file tổng hợp cho nhiều tháng nên không xét trùng.
      const key = link && r.core !== 6 ? docKey(link) : '';
      if (key && seen[key]) add('warn', r, m, `Dùng chung link với KPI ${seen[key].id} tháng ${seen[key].m}`);
      else if (key) seen[key] = { id: r.id, m };
    }));
    return out.sort((a, b) => b.m - a.m || a.id - b.id);
  }
  const n2k = (v) => (typeof v === 'number' ? n2(v) : v);

  // ── Điền vào file ──
  /**
   * Những ô sẽ ghi cho 1 tháng. Số: chỉ ghi ô đang trống. Link: người dùng tự dán thì ghi đè, link suy từ thư mục chỉ bù ô trống.
   * value(coreId) → số hoặc null · link(coreId) → { url, typed }
   */
  function plan(book, m, value, link) {
    const cells = [], links = [];
    book.rows.forEach((r) => {
      if (!r.core || r.ct[m - 1] == null) return;
      const v = r.th[m - 1] == null && !r.odd.includes(m) ? value(r.core) : null;
      if (v != null) cells.push({ id: r.id, ref: ref(book.cols.TH[m], r.r), value: v });
      const l = v != null || r.th[m - 1] != null ? link(r.core) : null;
      if (l && l.url && urlOf(l.url) && (l.typed ? l.url !== r.mc[m - 1] : !r.mc[m - 1] && !r.mcText[m - 1])) links.push({ id: r.id, ref: ref(book.cols.MC[m], r.r), url: l.url });
    });
    return { cells, links };
  }
  function letters(c) { let s = ''; for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; }
  const ref = (c, r) => letters(c) + (r + 1);
  const colNo = (a) => a.replace(/\d+/, '').split('').reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0);
  const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const unx = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const cellRe = (a) => new RegExp(`<c r="${a}"([^>]*?)(/>|>[\\s\\S]*?</c>)`);

  function setCell(xml, a, body, type, style) {
    const at = cellRe(a).exec(xml);
    if (at) {
      if (/<f[\s>]/.test(at[2])) throw new Error(`Ô ${a} đang có công thức, không ghi đè`);
      const s = style || (/\ss="(\d+)"/.exec(at[1]) || [])[1];
      return xml.slice(0, at.index) + `<c r="${a}"${s ? ` s="${s}"` : ''}${type}>${body}</c>` + xml.slice(at.index + at[0].length);
    }
    const n = a.replace(/\D+/, ''), row = new RegExp(`<row r="${n}"[^>]*?(?:/>|>[\\s\\S]*?</row>)`).exec(xml);
    if (!row || row[0].endsWith('/>')) throw new Error(`Không tìm thấy dòng ${n} trong file KPI`);
    const next = [...row[0].matchAll(/<c r="([A-Z]+\d+)"/g)].find((c) => colNo(c[1]) > colNo(a));
    const pos = row.index + (next ? next.index : row[0].length - '</row>'.length);
    return xml.slice(0, pos) + `<c r="${a}"${style ? ` s="${style}"` : ''}${type}>${body}</c>` + xml.slice(pos);
  }
  /** Sửa XML trang tính + file quan hệ. → { xml, rels } */
  function patch(xml, rels, cells, links) {
    cells.forEach((c) => {
      xml = typeof c.value === 'number' ? setCell(xml, c.ref, `<v>${c.value}</v>`, '') : setCell(xml, c.ref, `<is><t>${x(c.value)}</t></is>`, ' t="inlineStr"');
    });
    if (!links.length) return { xml, rels };
    // Kiểu chữ link: mượn của 1 ô minh chứng đã có link.
    const had = /<hyperlink ref="([A-Z]+\d+)"/.exec(xml), style = had && (/\ss="(\d+)"/.exec((cellRe(had[1]).exec(xml) || [])[1] || '') || [])[1];
    let n = Math.max(0, ...[...rels.matchAll(/Id="rId(\d+)"/g)].map((m) => +m[1])), els = '', rel = '';
    links.forEach((l) => {
      xml = setCell(xml, l.ref, '<is><t>Link minh chứng</t></is>', ' t="inlineStr"', style);
      xml = xml.replace(new RegExp(`<hyperlink ref="${l.ref}"[^>]*/>`), '');
      n++;
      els += `<hyperlink ref="${l.ref}" r:id="rId${n}"/>`;
      rel += `<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${x(l.url)}" TargetMode="External"/>`;
    });
    if (/<hyperlinks>/.test(xml)) xml = xml.replace('</hyperlinks>', () => els + '</hyperlinks>');
    else xml = xml.replace(/<(printOptions|pageMargins|pageSetup|headerFooter|drawing|legacyDrawing|tableParts|extLst)\b|<\/worksheet>/, (t) => `<hyperlinks>${els}</hyperlinks>${t}`);
    return { xml, rels: rels.replace('</Relationships>', () => rel + '</Relationships>') };
  }
  /** Buộc Excel tính lại mọi công thức khi mở. */
  function recalc(xml) {
    if (/<calcPr\b/.test(xml)) return xml.replace(/<calcPr\b([^>]*?)\/>/, (t, a) => `<calcPr${a.replace(/\sfullCalcOnLoad="[^"]*"/, '')} fullCalcOnLoad="1"/>`);
    return xml.replace(/<\/definedNames>|<\/sheets>(?![\s\S]*<\/definedNames>)/, (t) => t + '<calcPr fullCalcOnLoad="1"/>');
  }
  /** Đường dẫn XML của 1 trang tính trong gói Excel; không thấy → ''. */
  function sheetPath(wb, wr, name) {
    const tag = [...wb.matchAll(/<sheet\b[^>]*>/g)].map((m) => m[0]).find((t) => unx((/\sname="([^"]*)"/.exec(t) || [])[1] || '') === name);
    const id = tag && (/\sr:id="([^"]*)"/.exec(tag) || [])[1];
    const rel = [...wr.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((t) => t.includes(`Id="${id}"`));
    const target = rel && (/Target="([^"]*)"/.exec(rel) || [])[1];
    return !target ? '' : target.startsWith('/') ? target.slice(1) : 'xl/' + target;
  }
  /** Ô công thức có kết quả đúng bằng 0: ExcelJS đọc mất số 0 này, không phân biệt được với ô trống. → [[dòng, cột]] từ 0. */
  const zeroCells = (xml) => [...xml.matchAll(/<c r="([A-Z]+)(\d+)"[^>]*>(?:<f\b[^>]*\/>|<f\b[^>]*>[^<]*<\/f>)<v>-?0(?:\.0+)?<\/v><\/c>/g)].map((m) => [+m[2] - 1, colNo(m[1]) - 1]);
  /** → Uint8Array của bản sao đã điền. File gốc không bị sửa. */
  async function fill(JSZip, buffer, book, todo) {
    const zip = await JSZip.loadAsync(buffer), text = (p) => { const f = zip.file(p); if (!f) throw new Error('File KPI thiếu phần ' + p); return f.async('string'); };
    const wb = await text('xl/workbook.xml'), path = sheetPath(wb, await text('xl/_rels/workbook.xml.rels'), book.sheet);
    if (!path) throw new Error('Không tìm thấy trang KPI trong file');
    const relPath = path.replace(/([^/]+)$/, '_rels/$1.rels');
    const old = zip.file(relPath) ? await text(relPath) : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
    const p = patch(await text(path), old, todo.cells, todo.links);
    zip.file(path, p.xml); zip.file('xl/workbook.xml', recalc(wb));
    if (todo.links.length) zip.file(relPath, p.rels);
    return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  }

  const api = { MONTHS, columns, detect, parse, result, coreId, personOfFile, completion, yearValue, month, year, best, open, monthsDone, floorText, fileOfLink, folderFile, audit, plan, patch, recalc, sheetPath, zeroCells, fill };
  global.EduKpiScore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
