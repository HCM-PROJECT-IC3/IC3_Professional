/* ============================================================
   js/kpi-hub/kpi-app.js — khung trang KPI Hub + 2 thẻ "KPI của tôi", "Phòng Dự án" (kpi-hub.html).
   Lưu localStorage "kpihub_v1:<uid>" trên máy này. 0 lượt Firebase, 0 lượt Apps Script.
   File Excel chỉ nằm trong bộ nhớ trang đang mở (cần để tạo minh chứng), mở lại trang thì chọn lại file.
   Thẻ Điểm KPI, khung Đưa lên SharePoint: js/kpi-hub/kpi-score.js · Cải tiến, Biểu mẫu, Dạy học dự án: js/kpi-hub/kpi-work.js (gắn qua EduKpiApp.views).
   ============================================================ */
(function (global) {
  'use strict';
  const C = global.EduKpiCore, X = global.EduKpiXlsx, S = global.EduKpiScore;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LIB = { excel: ['js/vendor/exceljs.min.js'], zip: ['js/vendor/jszip.min.js'], pdf: ['js/vendor/jspdf.umd.min.js'] };
  const lib = async (k) => { try { await global.EduLazyLoad.loadScripts(LIB[k]); } catch (e) { throw new Error('Không tải được thư viện. Kiểm tra mạng rồi thử lại.'); } };
  const NAV = [['guide', 'fa-list-check', 'Làm KPI tháng', 'Làm KPI'], ['me', 'fa-gauge', 'KPI của tôi', 'KPI'], ['score', 'fa-chart-line', 'Điểm KPI', 'Điểm'], ['dept', 'fa-people-group', 'Phòng Dự án', 'Phòng'], ['improve', 'fa-lightbulb', 'Cải tiến', 'Cải tiến'],
    ['forms', 'fa-file-signature', 'Biểu mẫu', 'Mẫu đơn'], ['project', 'fa-puzzle-piece', 'Dạy học dự án', 'Dự án']];

  let KEY = 'kpihub_v1', st = null, view = 'guide', me = { name: '' };
  const files = {};   // loại → [{ name, buffer, copy, at }] (mới nhất đứng đầu), chỉ của năm đang mở
  const bm03 = {};    // 'năm-tháng' → { name, buffer, type }
  const views = {};

  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3800); }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { toast('Bộ nhớ trình duyệt đầy, thay đổi vừa rồi chưa được lưu.'); return false; }
  }
  function blank() {
    const d = new Date(), prev = new Date(d.getFullYear(), d.getMonth() - 1, 1); // KPI tháng T báo cáo vào đầu tháng sau
    return { v: 1, person: '', year: prev.getFullYear(), month: prev.getMonth() + 1, link: '', years: {}, initiatives: [], profile: {}, templates: [], docs: [], projects: [] };
  }
  function adopt(raw) {
    const s = Object.assign(blank(), raw && typeof raw === 'object' ? raw : {});
    ['initiatives', 'templates', 'docs', 'projects'].forEach((k) => { if (!Array.isArray(s[k])) s[k] = []; });
    return s;
  }
  const yr = () => { const y = (st.years[st.year] = st.years[st.year] || {}); y.data = y.data || {}; y.manual = y.manual || {}; y.names = y.names || {}; y.books = y.books || {}; y.links = y.links || {}; y.log = y.log || {}; y.sent = y.sent || {}; y.tree = y.tree || {}; return y; };
  const ctx = () => ({ data: yr().data, manual: yr().manual, initiatives: st.initiatives, year: st.year });
  const clear = (o) => Object.keys(o).forEach((k) => delete o[k]);
  const pad = (n) => String(n).padStart(2, '0');
  function download(data, name, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function copy(text, msg) { try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { global.prompt('Trình duyệt chặn chép tự động, bấm Ctrl+C:', text); } }

  // ── Nạp file ──
  /** Loại file theo nội dung thật (ảnh chụp BM03 hay bị đổi đuôi .png thành .pdf). */
  function magic(buf) {
    const h = [...new Uint8Array(buf, 0, Math.min(8, buf.byteLength))].map((x) => x.toString(16).padStart(2, '0')).join('');
    return h.startsWith('504b0304') ? 'xlsx' : h.startsWith('25504446') ? 'pdf' : h.startsWith('89504e47') ? 'png' : h.startsWith('ffd8ff') ? 'jpeg' : '';
  }
  const copyName = (n) => C.isCopy(String(n || '').split('/').pop());
  /** Ghi nhớ file đã biết loại để dùng khi tạo minh chứng. e: { name, path?, at, month?, buffer? | get? }, rec: { t, owner, m, y, img } */
  function register(e, rec) {
    const path = e.path || e.name, item = { name: e.name, path, at: e.at, month: e.month || 0, copy: C.isCopy(e.name), get: e.get || (async () => e.buffer) };
    if (rec.t === 'bm03') { bm03[rec.y + '-' + rec.m] = Object.assign(item, { type: rec.img }); return; }
    if (!rec.t) return;
    const l = (files[rec.t] || []).filter((f) => f.path !== path);
    files[rec.t] = l.concat(rec.t === 'own' ? Object.assign(item, { owner: rec.owner }) : item)
      // File tổng hợp mới nhất trước; minh chứng các tháng đứng sau, tháng lớn trước vì chứa nhiều trang tháng hơn.
      .sort((a, b) => (rec.t === 'own' ? 0 : a.copy - b.copy || b.month - a.month) || b.at - a.at);
  }
  /** Đọc 1 file, gộp số vào năm đang mở. → bản ghi { t, … } hoặc null khi không nhận ra. it.month: file nằm trong thư mục THANG mm. */
  async function ingest(it, kind, folder) {
    let rec = null;
    if (kind === 'pdf' || kind === 'png' || kind === 'jpeg') {
      if (it.month && !/^KPI_6\./i.test(it.name)) return null;
      const p = it.month ? { month: it.month } : C.periodOfName(it.name), m = p.month || it.fallback;
      if (!m) return null;
      rec = { t: 'bm03', m, y: p.year || st.year, img: kind };
    } else if (kind === 'xlsx') {
      await lib('excel'); await lib('zip');
      const year = st.year, sheets = await X.read(global.ExcelJS, it.buffer, global.JSZip);
      if (st.year !== year) return null; // đã chuyển năm giữa chừng: không ghi số năm này vào năm kia
      if (S.detect(sheets)) {
        const name = it.shared ? '' : global.EduKpiApp.addBook(sheets, it, folder);
        if (!name) return null;
        rec = { t: 'own', owner: C.norm(name), name };
      } else {
        const r = C.parse(sheets); if (!r.type) return null;
        const y = yr(), isCopy = C.isCopy(it.name), master = y.names[r.type] && !copyName(y.names[r.type]);
        const data = it.month ? global.EduKpiGuide.upToMonth(r.type, r.data, it.month) : r.data;
        // Minh chứng trong THANG mm là số của tháng đó, chỉ nhường file tổng hợp. File KPI_n chọn lẻ thì chỉ bù tháng thiếu.
        y.data = C.merge(y.data, r.type, data, isCopy && (!it.month || !!master));
        if (!isCopy || !master) y.names[r.type] = it.path || it.name;
        rec = { t: r.type };
        const id = it.month && /^KPI_(\d+)\./i.exec(it.name);
        if (id && C.KPIS[id[1] - 1]) rec.v = C.cell(+id[1], it.month, st.person, { data: r.data, manual: {}, initiatives: [], year: st.year }).value;
      }
    }
    if (rec) register(it, rec);
    return rec;
  }
  /** Chọn sẵn tên: 1 file KPI cá nhân duy nhất thì là của mình; lấy cách viết có dấu trong file tổng hợp. */
  function fixPerson(owners) {
    if (!st.person && owners && owners.length === 1) st.person = owners[0];
    const p = people().find((n) => C.norm(n) === C.norm(st.person || me.name)); if (p) st.person = p;
  }
  async function addFiles(list) {
    const picked = [...list].filter((f) => !f.name.startsWith('~$'));
    if (!picked.length) return;
    toast(`Đang đọc ${picked.length} file…`);
    const items = await Promise.all(picked.map(async (f) => ({ name: f.name, at: f.lastModified || 0, buffer: await f.arrayBuffer(), fallback: picked.length === 1 ? st.month : 0 })));
    // File tổng hợp cũ trước, mới sau (số mới đè số cũ); file KPI_n đã tách đọc cuối, chỉ bù chỗ thiếu.
    items.sort((a, b) => C.isCopy(a.name) - C.isCopy(b.name) || a.at - b.at);
    const bad = [], owners = []; let ok = 0, noMonth = 0;
    for (const it of items) {
      try {
        const kind = magic(it.buffer), rec = await ingest(it, kind);
        if (rec) { ok++; if (rec.t === 'own') owners.push(rec.name); } else if (kind && kind !== 'xlsx') noMonth++; else bad.push(it.name);
      } catch (e) { console.warn('[KPI Hub]', it.name, e); bad.push(it.name); }
    }
    fixPerson(owners);
    const saved = save(); render();
    if (saved) toast(`Đã đọc ${ok} file.${bad.length ? ` Không nhận ra: ${bad.join(', ')}.` : ''}${noMonth ? ` ${noMonth} ảnh hoặc PDF không ghi tháng trong tên: mở đúng tháng rồi chọn riêng từng file.` : ''}`);
  }
  function people() {
    const d = yr().data, s = new Map(Object.values(yr().books).map((b) => [C.norm(b.name), b.name]));
    [d.all, d.k6, d.k3].forEach((m) => Object.values(m || {}).forEach((l) => l.forEach((p) => s.set(C.norm(p.name), p.name))));
    return [...s.values()].sort((a, b) => a.localeCompare(b, 'vi'));
  }
  const personNames = () => [...new Map([st.person, ...people()].filter(Boolean).map((n) => [C.norm(n), n])).values()];

  // ── Minh chứng ──
  const shot = (m) => bm03[st.year + '-' + (m || st.month)];
  const sourceOf = (e, m) => (e.src === 'bm03' ? shot(m) : (files[e.src] || [])[0]);
  async function buildEvidence(e, month) {
    const m = month || st.month;
    if (e.src !== 'bm03') { await lib('excel'); return X.evidenceFrom(global.ExcelJS, (files[e.src] || []).map((f) => f.get), e.id, m, st.person); }
    const f = shot(m);
    if (!f) throw new Error('Chưa chọn ảnh BM03 của tháng ' + m);
    const buffer = await f.get();
    if (f.type === 'pdf') return buffer;
    await lib('pdf');
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(new Blob([buffer], { type: 'image/' + f.type })); });
    const im = new Image(); im.src = url; await im.decode();
    return X.imagePdf(global.jspdf.jsPDF, { dataUrl: url, width: im.naturalWidth, height: im.naturalHeight, format: f.type === 'png' ? 'PNG' : 'JPEG' });
  }
  /** Mọi file minh chứng của tháng → { files: [{ name, data }], miss: ['KPI_n: lý do'] } */
  async function buildSet() {
    const out = [], miss = [];
    for (const e of C.evidenceFor(st.month, yr().data)) {
      try { if (!sourceOf(e)) throw new Error('chưa chọn file nguồn'); out.push({ name: e.file, data: await buildEvidence(e) }); } catch (err) { miss.push(`${e.file}: ${err.message}`); }
    }
    return { files: out, miss };
  }
  async function exportAll(btn) {
    if (!st.person) { toast('Chọn tên của bạn trước.'); return; }
    btn.disabled = true;
    try {
      await lib('zip');
      const zip = new global.JSZip(), dir = zip.folder(C.folderName(st.month)), { files: made, miss } = await buildSet(), n = made.length;
      made.forEach((f) => dir.file(f.name, f.data));
      if (!n) { toast('Chưa tạo được file nào. Chọn file nguồn trước.'); return; }
      download(await zip.generateAsync({ type: 'blob' }), C.folderName(st.month) + '.zip');
      yr().log[st.month] = { files: made.map((f) => f.name), miss, to: C.folderName(st.month) + '.zip', filled: '' }; save();
      lastMiss = { key: st.year + '-' + st.month, list: miss }; render();
      toast(miss.length ? `Đã tải ${n} file, còn thiếu ${miss.length} file (xem dưới bảng).` : `Đã tải đủ ${n} file minh chứng.`);
    } catch (e) { toast(e.message); } finally { btn.disabled = false; }
  }
  let lastMiss = null;

  // ── Thẻ KPI của tôi ──
  const STATE = { ready: ['ok', 'Có số liệu'], unconfirmed: ['warn', 'Chưa xác nhận'], missing: ['bad', 'Còn thiếu'], off: ['', 'Không cần điền'] };
  const fmt = (v) => (v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : v);
  const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
  const period = () => `<select class="inp" id="khMonth" aria-label="Tháng">${MONTHS.map((m) => `<option value="${m}"${st.month === m ? ' selected' : ''}>Tháng ${m}</option>`).join('')}</select>
    <select class="inp" id="khYear" aria-label="Năm">${[st.year - 1, st.year, st.year + 1].map((y) => `<option${y === st.year ? ' selected' : ''}>${y}</option>`).join('')}</select>`;
  const dropBox = () => `<div class="kh-drop" id="khDrop"><div class="grow"><b>Chọn các file KPI tải từ SharePoint</b>
      <span class="muted sm-t">Chọn cùng lúc nhiều file Excel và ảnh BM03, trang tự nhận loại. File chỉ đọc trên máy này và tính cho năm ${st.year}.</span></div>
    <button class="btn" id="khPick" type="button"><i class="fa-solid fa-folder-open" aria-hidden="true"></i> Chọn file</button><input type="file" id="khFiles" multiple accept=".xlsx,.xlsm,.pdf,.png,.jpg,.jpeg" hidden></div>`;
  function wireCommon(root) {
    const q = (s) => root.querySelector(s);
    q('#khMonth').onchange = (e) => { st.month = +e.target.value; save(); render(); };
    q('#khYear').onchange = (e) => { st.year = +e.target.value; clear(files); save(); render(); clear(bm03); global.EduKpiApp.folder.changed(); };
    const drop = q('#khDrop'), pick = q('#khFiles'), take = (l) => addFiles(l).catch((e) => toast(e.message));
    q('#khPick').onclick = () => pick.click();
    pick.onchange = () => take(pick.files);
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files); };
  }

  function kpiRow(r, ev) {
    const k = C.KPIS[r.id - 1], typed = yr().manual[r.id + '-' + st.month], exam = yr().exam || {}, mine = ev.filter((x) => x.id === r.id);
    const when = k.when === 'quarter' ? 'Điền ở tháng cuối quý' : 'Điền ở tháng 12';
    const w = r.due ? global.EduKpiApp.share.written(r.id) : null; // số đang có trong file KPI cá nhân
    const own = w == null ? '' : r.value == null ? `File KPI cá nhân đang ghi ${fmt(w)}, chưa có nguồn để đối chiếu` : w !== r.value ? `File KPI cá nhân đang ghi ${fmt(w)}, khác số ở đây` : 'Đã điền trong file KPI cá nhân';
    return `<tr class="${r.due ? '' : 'off'}"><td class="n">${r.id}</td>
      <td>${esc(k.name)}<span class="kh-note">${esc(r.due ? r.note : when)}</span>${own ? `<span class="kh-note${w === r.value ? '' : ' warn'}">${esc(own)}</span>` : ''}
        ${k.src === 'exam' && r.due ? `<span class="kh-pair"><input class="inp" id="khPass" inputmode="numeric" value="${esc(exam.pass)}" aria-label="Số em đạt chứng chỉ"> em đạt trong <input class="inp" id="khTotal" inputmode="numeric" value="${esc(exam.total)}" aria-label="Số em dự thi"> em dự thi</span>` : ''}</td>
      <td style="white-space:nowrap">${r.due ? `<input class="inp kh-val" data-kpi="${r.id}" value="${esc(fmt(r.value))}" aria-label="Số thực hiện KPI ${r.id}" title="${typed ? 'Đang dùng số nhập tay. Xoá trống để lấy lại số từ file.' : 'Sửa được. Nhận số, CTK hoặc KPS.'}">${k.unit}` : '–'}</td>
      <td><span class="tag ${STATE[r.state][0]}">${STATE[r.state][1]}</span></td>
      <td>${mine.map((x) => `<button class="btn sm" type="button" data-ev="${x.file}"${sourceOf(x) ? '' : ' disabled title="Chọn file nguồn trước"'}>${x.file}</button>`).join(' ') || '<span class="faint">–</span>'}</td></tr>`;
  }
  views.me = (root) => {
    const rows = C.monthRows(st.month, st.person, ctx()), s = C.summary(rows), ev = C.evidenceFor(st.month, yr().data), T = 'T' + pad(st.month);
    const names = personNames();
    const miss = lastMiss && lastMiss.key === st.year + '-' + st.month ? lastMiss.list : [];
    const book = yr().books[C.norm(st.person)];
    const sources = ['own', ...Object.keys(C.SOURCES)].map((k) => {
      const f = k === 'bm03' ? shot() : k === 'own' ? (files.own || []).find((x) => x.owner === C.norm(st.person)) : (files[k] || [])[0], old = k === 'own' ? book && book.file : yr().names[k];
      const note = f ? esc(f.name) : old ? `Đã lấy số liệu từ ${esc(old)}. Chọn lại file để ${k === 'own' ? 'điền' : 'tạo minh chứng'}.` : k === 'bm03' ? `Chưa có ảnh của tháng ${st.month}` : 'Chưa chọn';
      return `<li class="${f ? 'on' : ''}"><i class="fa-solid ${f ? 'fa-circle-check' : 'fa-minus'}" aria-hidden="true"></i><span>${esc(k === 'own' ? 'Bảng KPI cá nhân .xlsm (tính điểm, điền sẵn)' : C.SOURCES[k])}<small>${note}</small></span></li>`;
    }).join('');
    const yearRows = C.KPIS.map((k) => `<tr><td>${k.id}. ${esc(k.name)}</td>${MONTHS.map((m) => {
      const r = C.cell(k.id, m, st.person, ctx()), past = m <= st.month;
      return `<td class="${st.month === m ? 'sel ' : ''}${r.state === 'missing' && past ? 'miss' : ''}">${!r.due ? '' : r.value == null ? (past ? 'thiếu' : '') : esc(fmt(r.value))}</td>`;
    }).join('')}</tr>`).join('');
    root.innerHTML = `
      <div class="phead"><div class="grow"><h1>KPI của tôi</h1><p>${s.due} KPI cần điền trong tháng ${st.month}: ${s.ready} có số liệu${s.unconfirmed ? `, ${s.unconfirmed} chưa xác nhận` : ''}${s.missing ? `, ${s.missing} còn thiếu` : ''}</p></div>
        <select class="inp" id="khPerson" aria-label="Họ tên"><option value="">Chọn tên của bạn</option>${names.map((n) => `<option${n === st.person ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>${period()}</div>
      <div class="stack">${dropBox()}
        <section class="panel"><div class="panel-h"><h2 class="grow">Tháng ${st.month}/${st.year}</h2>
            <button class="btn" id="khCopy" type="button"><i class="fa-solid fa-copy" aria-hidden="true"></i> Chép cột ${T}-TH</button>
            <button class="btn primary" id="khZip" type="button"><i class="fa-solid fa-download" aria-hidden="true"></i> Tải bộ minh chứng</button></div>
          <div class="tw"><table class="t"><thead><tr><th>KPI</th><th>Chỉ tiêu</th><th>Số thực hiện</th><th>Trạng thái</th><th>Minh chứng</th></tr></thead><tbody>${rows.map((r) => kpiRow(r, ev)).join('')}</tbody></table></div>
          ${miss.length ? `<div class="panel-b"><b>Chưa có trong bộ minh chứng vừa tải</b><ul>${miss.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}</section>
        <div class="grid c2">
          <section class="panel"><div class="panel-h"><h2>File nguồn</h2></div><div class="panel-b"><ul class="kh-src">${sources}</ul></div></section>
          ${global.EduKpiApp.share.html()}</div>
        <section class="panel"><div class="panel-h"><h2>Cả năm ${st.year}</h2></div><div class="tw"><table class="t kh-year"><thead><tr><th>KPI</th>${MONTHS.map((m) => `<th class="${st.month === m ? 'sel' : ''}"><button type="button" data-m="${m}" aria-label="Mở tháng ${m}">T${m}</button></th>`).join('')}</tr></thead><tbody>${yearRows}</tbody></table></div></section></div>`;
    wireCommon(root);
    const q = (x) => root.querySelector(x);
    q('#khPerson').onchange = (e) => { st.person = e.target.value; lastMiss = null; save(); render(); };
    global.EduKpiApp.share.wire(root);
    q('#khCopy').onclick = () => copy(C.columnText(C.monthRows(st.month, st.person, ctx())), s.missing ? `Đã chép. Còn ${s.missing} KPI thiếu số, ô đó để trống.` : 'Đã chép 10 dòng, dán vào ô KPI 1 của tháng.');
    q('#khZip').onclick = (e) => exportAll(e.currentTarget);
    root.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { st.month = +b.dataset.m; save(); render(); }; });
    root.querySelectorAll('[data-ev]').forEach((b) => {
      b.onclick = async () => {
        if (!st.person) { toast('Chọn tên của bạn trước.'); return; }
        try { download(await buildEvidence(ev.find((x) => x.file === b.dataset.ev)), b.dataset.ev); } catch (e) { toast(e.message); }
      };
    });
    root.querySelectorAll('[data-kpi]').forEach((i) => {
      i.onchange = () => {
        const key = i.dataset.kpi + '-' + st.month, t = i.value.trim().toUpperCase(), n = Number(t.replace(',', '.').replace('%', ''));
        if (!t) delete yr().manual[key];
        else if (t === 'CTK' || t === 'KPS') yr().manual[key] = { value: t };
        else if (Number.isFinite(n) && n >= 0) yr().manual[key] = { value: n };
        else toast('Chỉ nhận số, CTK hoặc KPS.');
        save(); renderLater();
      };
    });
    const ps = q('#khPass'), tt = q('#khTotal');
    if (ps) {
      [ps, tt].forEach((i) => {
        i.onchange = () => {
          const a = Number(ps.value), b = Number(tt.value);
          yr().exam = { pass: ps.value.trim(), total: tt.value.trim() };
          if (ps.value.trim() && tt.value.trim()) {
            if (Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b > 0 && a <= b) yr().manual['10-12'] = { value: Math.round((a / b) * 10000) / 100, note: `${a}/${b} em đạt` };
            else { delete yr().manual['10-12']; toast('Số em đạt phải từ 0 tới số em dự thi.'); }
          }
          save(); renderLater();
        };
      });
    }
  };

  // ── Thẻ Phòng Dự án ──
  let team = '', onlyIssue = false;
  /** Biểu đồ cột 1 dãy số, số ghi ngay trên cột. null = tháng chưa đủ file nguồn. */
  // Cột chạy từ chiều cao lần vẽ trước tới chiều cao mới: đổi một số là thấy tháng nào lên, tháng nào xuống.
  const cotCu = new Map();
  let choChay = false;
  function chayCot() {
    if (choChay) return;
    choChay = true;
    requestAnimationFrame(() => {
      choChay = false;
      const dung = matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.querySelectorAll('.kh-bars[data-ten]').forEach((b) => {
        const cot = [...b.querySelectorAll('i')], moi = cot.map((i) => parseFloat(i.style.height) || 0), cu = cotCu.get(b.dataset.ten) || [];
        cotCu.set(b.dataset.ten, moi);
        if (!dung) cot.forEach((i, k) => { const tu = cu[k] || 0; if (tu !== moi[k]) i.animate([{ height: tu + 'px' }, { height: moi[k] + 'px' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)' }); });
      });
    });
  }
  function bars(title, data, key, unit, max) {
    chayCot();
    const top = max || Math.max(1, ...data.map((d) => d[key] || 0));
    const say = (d) => (d[key] == null ? 'chưa đủ số liệu' : fmt(d[key]) + unit);
    return `<section class="panel kh-chart"><div class="panel-b"><h3>${title}</h3><div class="kh-bars" data-ten="${esc(title)}" role="img" aria-label="${esc(`${title}: ${data.map((d) => `tháng ${d.month} ${say(d)}`).join(', ')}`)}">
      ${data.map((d) => `<div title="Tháng ${d.month}: ${say(d)}${d.total ? `, ${d.total} nhân sự` : ''}">${d[key] == null ? '–' : fmt(d[key])}<i style="height:${d[key] ? Math.max(3, Math.round((d[key] / top) * 104)) : 0}px"></i></div>`).join('')}</div>
      <div class="kh-axis" aria-hidden="true">${data.map((d) => `<span>T${d.month}</span>`).join('')}</div></div></section>`;
  }
  views.dept = (root) => {
    const data = yr().data, teams = C.department(data, st.month).teams;
    if (!teams.includes(team)) team = '';
    const d = C.department(data, st.month, team), tr = C.trend(data, team), q3 = st.month % 3 === 0;
    const rows = onlyIssue ? d.rows.filter((r) => r.issues.length) : d.rows;
    const lack = [!d.has.all && 'file tổng hợp KPI 1, 2, 5', !d.has.k6 && 'file KPI 6', q3 && !d.has.k3 && 'file KPI 3'].filter(Boolean);
    const c = (v, u) => (v == null ? '<span class="faint">–</span>' : fmt(v) + (u || ''));
    root.innerHTML = `
      <div class="phead"><div class="grow"><h1>Phòng Dự án</h1><p>KPI tháng ${st.month}/${st.year} của cả phòng, tính từ các file tổng hợp</p></div>
        <select class="inp" id="khTeam" aria-label="Team"><option value="">Mọi team</option>${teams.map((t) => `<option${t === team ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${period()}</div>
      <div class="stack">${dropBox()}
      ${d.total ? `
        ${lack.length ? `<p class="slot-hint is-warn">Tháng ${st.month} chưa có ${esc(lack.join(', '))}. Các cột liên quan để trống.</p>` : ''}
        <div class="kh-tiles"><div class="kh-tile"><b>${d.total}</b><span>Nhân sự</span></div><div class="kh-tile"><b>${d.total - d.clean}</b><span>Người cần xem lại</span></div>
          <div class="kh-tile"><b>${c(d.errors)}</b><span>Lỗi tuân thủ từ mức 3</span></div><div class="kh-tile"><b>${c(d.complaints)}</b><span>Lần khách hàng phàn nàn</span></div></div>
        <div class="kh-charts">${bars('Nhân sự không có việc cần xem lại (%)', tr, 'cleanPct', '%', 100)}${bars('Lỗi tuân thủ theo tháng', tr, 'errors', '')}${bars('Phàn nàn, khiếu nại theo tháng', tr, 'complaints', '')}</div>
        <section class="panel"><div class="panel-h"><h2 class="grow">Chi tiết tháng ${st.month}</h2><label class="kh-check"><input type="checkbox" id="khOnly"${onlyIssue ? ' checked' : ''}> Chỉ người cần xem lại</label><button class="btn" id="khCsv" type="button">Xuất CSV</button></div>
          <div class="tw"><table class="t"><thead><tr><th>Họ và tên</th><th>Team</th><th class="n">KPI 1</th><th class="n">KPI 2</th>${q3 ? '<th class="n">KPI 3</th>' : ''}<th class="n">KPI 5</th><th class="n">KPI 6</th><th>Cần xem lại</th></tr></thead><tbody>
          ${rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.team)}</td><td class="n">${c(r[1])}</td><td class="n">${c(r[2], '%')}</td>${q3 ? `<td class="n">${c(r[3], '%')}</td>` : ''}<td class="n">${c(r[5])}</td><td class="n">${c(r[6], '%')}</td>
            <td><div class="kh-issues">${r.issues.map((i) => `<span class="tag ${i.lv}">${esc(i.t)}</span>`).join('') || '<span class="faint">Không có</span>'}</div></td></tr>`).join('') || '<tr><td colspan="8" class="faint">Không có ai cần xem lại.</td></tr>'}</tbody></table></div></section>`
    : `<div class="panel empty"><b>Chưa có số liệu tháng ${st.month}/${st.year}</b>Chọn file "KPI_All_DA HCM…" và file KPI 6 để xem cả phòng.</div>`}${global.EduKpiApp.staffPanel()}</div>`;
    wireCommon(root);
    root.querySelector('#khTeam').onchange = (e) => { team = e.target.value; render(); };
    if (!d.total) return;
    root.querySelector('#khOnly').onchange = (e) => { onlyIssue = e.target.checked; render(); };
    root.querySelector('#khCsv').onclick = () => {
      const cell = (v) => { const s = String(v ?? ''); return '"' + (/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"'; };
      const out = [['Họ và tên', 'Team', 'KPI 1', 'KPI 2 (%)', 'KPI 3 (%)', 'KPI 5', 'KPI 6 (%)', 'Cần xem lại']]
        .concat(rows.map((r) => [r.name, r.team, r[1], r[2], r[3], r[5], r[6], r.issues.map((i) => i.t).join('; ')]));
      download('﻿' + out.map((l) => l.map(cell).join(',')).join('\r\n'), `Phong_Du_An_T${st.month}.${st.year}.csv`, 'text/csv;charset=utf-8');
    };
  };

  // ── Khung ──
  /** Phần tử đang chọn → bộ chọn CSS để chọn lại sau khi vẽ lại (người dùng bàn phím không mất chỗ). */
  function focusKey() {
    const el = document.activeElement;
    if (!el || !$('view').contains(el)) return null;
    if (el.id) return '#' + CSS.escape(el.id);
    const own = [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
    const box = el.closest('[data-id]');
    return own ? (box && box !== el ? `[data-id="${CSS.escape(box.dataset.id)}"] ` : '') + own : null;
  }
  function render() {
    const y = global.scrollY, key = focusKey();
    views[view]($('view'));
    const back = key && $('view').querySelector(key);
    if (back) back.focus({ preventScroll: true });
    [['nav', 2], ['bottomnav', 3]].forEach(([id, k]) => {
      $(id).innerHTML = NAV.map((n) => `<button type="button" data-v="${n[0]}" class="${n[0] === view ? 'on' : ''}"${n[0] === view ? ' aria-current="page"' : ''}><i class="fa-solid ${n[1]}" aria-hidden="true"></i><span>${n[k]}</span></button>`).join('');
    });
    global.scrollTo(0, y);
  }
  /** Vẽ lại sau khi ô nhập mất tiêu điểm: chờ nhả chuột xong để cú bấm vào nút hoặc ô kế tiếp không bị mất. */
  let pointer = false;
  ['pointerdown', 'pointerup', 'pointercancel'].forEach((t) => global.addEventListener(t, () => { pointer = t === 'pointerdown'; }, true));
  function renderLater() { if (pointer) global.addEventListener('pointerup', () => setTimeout(render, 0), { once: true }); else setTimeout(render, 0); }
  /** Vẽ lại do việc chạy nền: đang gõ trong ô nhập thì chờ rời ô, để chữ đang gõ không mất. */
  function quietRender() {
    const el = document.activeElement;
    if (el && $('view').contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(checkbox|file)$/.test(el.type)) el.addEventListener('blur', renderLater, { once: true });
    else render();
  }
  function go(v) { view = views[v] ? v : 'guide'; history.replaceState(null, '', '#' + view); render(); global.scrollTo(0, 0); }
  function init(detail) {
    const u = (detail && detail.user) || {}, p = (detail && detail.profile) || {};
    KEY = 'kpihub_v1' + (u.uid ? ':' + u.uid : '');
    me = { name: p.name || p.displayName || '' };
    let raw = null, text = null;
    try { text = localStorage.getItem(KEY); raw = JSON.parse(text); } catch (e) {
      try { localStorage.setItem(KEY + ':hong', text); } catch (x) { /* bộ nhớ đầy */ }
      toast('Bản lưu cũ bị hỏng, đã giữ lại một bản sao và mở trang mới.');
    }
    st = adopt(raw);
    const turn = global.EduKpiGuide.autoMonth(st.seen, new Date()); // sang tháng mới: mở sẵn tháng vừa kết thúc
    if (turn) { Object.assign(st, turn); save(); }
    if (!st.profile.ho_ten && me.name) st.profile.ho_ten = me.name;
    $('me').innerHTML = `<b>${esc(me.name)}</b>Dữ liệu lưu trên máy này`;
    ['nav', 'bottomnav'].forEach((id) => $(id).addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); }));
    $('backupBtn').onclick = () => download(JSON.stringify(st), 'kpi-hub.json', 'application/json');
    $('restoreBtn').onclick = () => $('restorePick').click();
    $('restorePick').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (!d || d.v !== 1 || !d.years) throw new Error('sai định dạng');
        if (!global.confirm('Thay toàn bộ dữ liệu KPI Hub trên máy này bằng bản sao lưu?')) return;
        st = adopt(d); clear(files); if (save()) toast('Đã khôi phục.'); render();
      } catch (err) { toast('File sao lưu không hợp lệ.'); } finally { e.target.value = ''; }
    };
    $('wipeBtn').onclick = () => {
      if (!global.confirm('Xoá mọi dữ liệu KPI Hub của bạn trên máy này (số liệu, cải tiến, biểu mẫu, dự án)? Không lấy lại được nếu chưa sao lưu.')) return;
      localStorage.removeItem(KEY); localStorage.removeItem(KEY + ':hong');
      st = adopt(null); clear(files); clear(bm03); global.EduKpiApp.folder.forget(); render(); toast('Đã xoá.');
    };
    $('logoutBtn').onclick = async () => { try { await global.EduAuth.logoutUser(); } finally { location.href = 'login.html'; } };
    global.addEventListener('hashchange', () => { if (location.hash.slice(1) !== view) go(location.hash.slice(1)); });
    go(location.hash.slice(1) || 'guide');
    global.EduKpiApp.folder.start();
  }
  global.EduKpiApp = { views, files, ingest, register, fixPerson, buildSet, buildEvidence, hasSource: (e, m) => !!sourceOf(e, m), magic, names: personNames, hasShot: () => !!shot(), key: () => KEY, view: () => view, quietRender, lib, esc, fmt, toast, save, download, copy, render, renderLater, go, yr, ctx, bars, period, dropBox, wireCommon, fullName: (n) => people().find((x) => C.norm(x) === C.norm(n)) || n, state: () => st, me: () => me };
  let started = false;
  global.addEventListener('edu:ready', (e) => { if (started) return; started = true; init(e.detail); });
})(window);
