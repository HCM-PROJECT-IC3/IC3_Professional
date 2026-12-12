/* ============================================================
   js/kpi-hub/kpi-guide.js — giao diện thẻ "Làm KPI tháng": tự động, 6 bước, kho minh chứng cả năm, hạn nộp, chuẩn từng KPI.
     Phần đọc/ghi thư mục: js/kpi-hub/kpi-folder.js. Chưa nối thư mục (hoặc trình duyệt không hỗ trợ): chọn file và tải .zip.
   0 lượt Firebase, 0 lượt Apps Script.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduKpiApp, C = global.EduKpiCore, S = global.EduKpiScore, G = global.EduKpiGuide, X = global.EduKpiXlsx;
  const { esc, toast, save, render, download } = A;
  const st = () => A.state(), yr = () => A.yr();
  /** Không có thư mục: gom minh chứng và file KPI đã điền vào 1 file .zip. */
  async function runZip() {
    if (!st().person) { toast('Chọn tên của bạn trước.'); return; }
    const set = await A.buildSet(), own = await A.share.build().catch((e) => { set.miss.push('file KPI cá nhân: ' + e.message); return null; });
    const out = set.files.concat(own ? [{ name: own.name, data: own.data }] : []), name = C.folderName(st().month);
    if (!out.length) { toast('Chưa tạo được file nào. Chọn file nguồn trước.'); return; }
    await A.lib('zip');
    const zip = new global.JSZip(), dir = zip.folder(name);
    out.forEach((f) => dir.file(f.name, f.data));
    download(await zip.generateAsync({ type: 'blob' }), name + '.zip');
    yr().log[st().month] = { files: out.map((f) => f.name), miss: set.miss, to: name + '.zip', filled: own ? `${own.cells} số, ${own.links} link` : '' };
    save(); render();
    toast(`Đã tạo ${out.length} file${set.miss.length ? `, còn ${set.miss.length} việc chưa xong` : ''}.`);
  }

  // ── Kiểm tra bộ minh chứng ──
  let report = null; // { key, list }
  async function inspect(list) {
    if (!st().person) { toast('Chọn tên của bạn trước.'); return; }
    toast('Đang kiểm tra…');
    await A.lib('excel');
    const shot = [...list].find((f) => /^KPI_6\.(png|jpe?g)$/i.test(f.name)); // ảnh BM03 để nguyên cũng được
    const want = C.evidenceFor(st().month, yr().data).map((e) => (e.src === 'bm03' && shot ? shot.name : e.file)), got = [], out = [];
    for (const f of list) {
      if (f.name.startsWith('~$') || /\.xlsm$/i.test(f.name)) continue;
      const buffer = await f.arrayBuffer();
      got.push(f.name.toLowerCase());
      if (/^KPI_\d+\.(xlsx|pdf)$/i.test(f.name) && !want.some((n) => n.toLowerCase() === f.name.toLowerCase())) { out.push({ name: f.name, lv: 'warn', notes: [`Tháng ${st().month} không cần file này`] }); continue; }
      out.push(Object.assign({ name: f.name }, await X.inspect(global.ExcelJS, { name: f.name, kind: A.magic(buffer), buffer }, st().month, st().person)));
    }
    want.filter((n) => !got.includes(n.toLowerCase())).forEach((name) => out.push({ name, lv: 'bad', notes: ['Chưa có trong bộ minh chứng'] }));
    report = { key: st().year + '-' + st().month, list: out }; render();
    const bad = out.filter((x) => x.lv).length;
    toast(bad ? `${bad} file cần xem lại.` : 'Bộ minh chứng đạt chuẩn.');
  }
  // ── Kho minh chứng cả năm (đã nối thư mục) ──
  const COLS = [[1, 'all'], [2, 'all'], [3, 'k3'], [5, 'all'], [6, 'k6'], [6, 'bm03'], [8, 'k8'], [9, 'k9']];
  function store() {
    const tree = yr().tree || {}, last = Math.max(st().month, 0, ...Object.keys(tree).map((p) => G.monthOfFolder(p.split('/')[0])));
    const months = S.MONTHS.filter((m) => m <= last), all = months.map((m) => ({ m, list: A.folder.status(m) }));
    const lack = all.flatMap((x) => x.list.filter((s) => s.need && !s.path)), odd = all.flatMap((x) => x.list.filter((s) => s.path && s.lv).map((s) => Object.assign({ m: x.m }, s)));
    const mark = (s) => (!s ? '' : !s.path ? '<span class="tag bad">Thiếu</span>' : s.lv ? `<span class="tag ${s.lv}">${s.lv === 'bad' ? 'Sửa' : 'Xem lại'}</span>` : '<i class="fa-solid fa-check kg-ok" aria-label="Đạt"></i>');
    return { months, html: `<section class="panel"><div class="panel-h"><h2 class="grow">Kho minh chứng ${st().year}</h2><button class="btn" id="kgGaps" type="button"${lack.length ? '' : ' disabled'}>${lack.length ? `Bù ${lack.length} file còn thiếu` : 'Đã đủ file'}</button></div>
      <div class="tw"><table class="t kh-year"><thead><tr><th>Thư mục</th>${COLS.map((c) => `<th>KPI ${c[0]}${c[1] === 'bm03' ? '<br>BM03' : ''}</th>`).join('')}</tr></thead><tbody>
      ${all.map((x) => `<tr><td><button type="button" data-month="${x.m}">${C.folderName(x.m)}</button></td>${COLS.map((c) => `<td>${mark(x.list.find((s) => s.need && s.id === c[0] && s.src === c[1]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${odd.length ? `<details class="kg-odd"><summary>${odd.length} file nên xem lại</summary><ul>${odd.reverse().map((s) => `<li><b>${esc(s.path)}</b>: ${esc(s.notes.join('. '))}</li>`).join('')}</ul></details>` : ''}</section>` };
  }

  // ── Giao diện ──
  const dmy = (d) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  const ACTION = { source: null, check: ['me', 'Xem số liệu'], proof: null, fill: ['me', 'Mở phần điền file'], link: ['score', 'Xem chỗ cần sửa'], send: null };
  A.views.guide = (root) => {
    const m = st().month, b = A.share.book(), rows = C.monthRows(m, st().person, A.ctx()), log = yr().log[m] || null, sent = !!yr().sent[m];
    const D = A.folder, on = D.ready(), inf = D.info(), kho = on ? store() : null, here = on ? D.status(m).filter((s) => s.need) : null;
    const proof = here ? { miss: here.filter((s) => s.lv).map((s) => `${s.path || C.folderName(m) + '/' + s.file}: ${s.notes.join('. ')}`) } : log && { miss: log.miss.map((t) => 'Chưa tạo được ' + t) };
    const shot = A.hasShot() || (here ? here.some((s) => s.src === 'bm03' && s.path) : !!log && log.files.includes('KPI_6.pdf'));
    const list = G.steps({ month: m, person: st().person, data: yr().data, have: { own: !!b, bm03: shot }, rows, book: b, source: A.share.source, log: proof, sent });
    const done = list.filter((s) => s.state === 'done').length, dl = G.deadline(st().year, m, +st().day, new Date());
    const when = !dl ? '' : sent ? '' : dl.left < 0 ? `, quá hạn ${-dl.left} ngày` : dl.left === 0 ? ', hạn nộp là hôm nay' : `, còn ${dl.left} ngày tới hạn ${dmy(dl.date)}`;
    const names = A.names(), rep = report && report.key === st().year + '-' + m ? report.list : null;
    const folder = !D.can() ? 'Trình duyệt này chưa cho nối thư mục. Dùng Chrome hoặc Edge trên máy tính, hoặc chọn file ở cuối trang; kết quả tải về dạng .zip.'
      : !inf ? 'Nối thư mục KPI trên máy (có file KPI cá nhân và thư mục DA_… chứa THANG 01 tới THANG 12). Chỉ làm một lần.'
        : !D.usable() ? `Đang nối thư mục "${inf.name}" của năm ${inf.year}. Nối thư mục khác cho năm ${st().year}.`
          : on ? `Đang nối "${inf.name}"${inf.home ? `, minh chứng ở "${inf.home}"` : ''}. File mới hoặc vừa sửa được đọc mỗi khi bạn mở hoặc quay lại trang.`
            : `Đã nhớ thư mục "${inf.name}". Trình duyệt cần bạn bấm cho phép đọc lại.`;
    const ask = inf && D.usable() && (!on || (inf.src && !inf.srcOk));
    root.innerHTML = `
      <div class="phead"><div class="grow"><h1>Làm KPI tháng ${m}</h1><p>${done} trong 6 bước đã xong${when}</p></div>
        <select class="inp" id="kgPerson" aria-label="Họ tên"><option value="">Chọn tên của bạn</option>${names.map((n) => `<option${n === st().person ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>${A.period()}</div>
      <div class="stack">
      <section class="panel"><div class="panel-h"><h2 class="grow">Tự động</h2>
          ${D.can() ? (ask ? '<button class="btn" id="kgAllow" type="button">Cho phép đọc thư mục</button>' : `<button class="btn" id="kgLink" type="button"><i class="fa-solid fa-folder-open" aria-hidden="true"></i> ${inf ? 'Đổi thư mục' : 'Nối thư mục KPI'}</button>`) : ''}
          <button class="btn primary" id="kgRun" type="button">Làm trọn bộ tháng ${m}</button></div>
        <div class="panel-b stack"><p class="muted" style="margin:0" id="kgFolder">${esc(folder)}</p>
          ${on ? `<label class="kh-check"><input type="checkbox" id="kgAuto"${st().auto === false ? '' : ' checked'}> Tự tạo file minh chứng còn thiếu của tháng ${m} khi đã có file nguồn. Không ghi đè file đang có.</label>
          <p class="muted" style="margin:0">Để có file nguồn tháng mới: bỏ file tải từ SharePoint vào thư mục "${esc(inf.name)}", tên gì cũng được. ${inf.src ? `Đang lấy thêm từ "${esc(inf.src)}".` : 'Nếu máy bạn đồng bộ thư mục Báo cáo KPI bằng OneDrive, hãy nối thêm thư mục đó để khỏi tải.'} <button class="btn sm" id="kgSrc" type="button">${inf.src ? 'Đổi thư mục nguồn' : 'Nối thêm thư mục nguồn'}</button></p>` : ''}
          <p class="muted" style="margin:0">Làm trọn bộ gồm: bù file minh chứng và điền số, link còn trống vào bản sao file KPI cá nhân${on ? ', lưu trong thư mục DA DIEN' : ''}.</p>
          ${log ? `<p class="slot-hint" style="margin:0">Lần gần nhất: ${log.files.length} file trong ${esc(log.to)}.${log.filled ? ` Đã điền ${esc(log.filled)} vào file KPI cá nhân.${on ? ' Đưa bản trong DA DIEN lên SharePoint thay bản cũ.' : ''}` : ''}</p>` : ''}</div></section>
      <section class="panel"><div class="panel-h"><h2>Các bước</h2></div><ol class="kg-steps">
        ${list.map((s, i) => `<li class="${s.state}"><span class="step-n${s.state === 'done' ? ' ok' : ''}">${s.state === 'done' ? '<i class="fa-solid fa-check" aria-label="Xong"></i>' : i + 1}</span>
          <div class="grow"><b>${s.title}</b>${s.notes.length ? `<ul>${s.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>
          ${s.key === 'send' ? `<label class="kh-check"><input type="checkbox" id="kgSent"${sent ? ' checked' : ''}> Đã nộp</label>` : s.state !== 'done' && ACTION[s.key] ? `<button class="btn sm" type="button" data-go="${ACTION[s.key][0]}">${ACTION[s.key][1]}</button>` : ''}</li>`).join('')}</ol></section>
      ${kho ? kho.html : `<section class="panel"><div class="panel-h"><h2 class="grow">Kiểm tra bộ minh chứng</h2><button class="btn" id="kgCheck" type="button">Kiểm tra ${C.folderName(m)}</button><input type="file" id="kgPick" multiple accept=".xlsx,.pdf,.png,.jpg,.jpeg" hidden></div>
        ${rep ? `<div class="tw"><table class="t"><thead><tr><th>File</th><th>Kết quả</th></tr></thead><tbody>${rep.map((x) => `<tr><td style="white-space:nowrap">${esc(x.name)}</td><td>${x.lv ? `<span class="tag ${x.lv}">${x.lv === 'bad' ? 'Phải sửa' : 'Nên xem lại'}</span> ${esc(x.notes.join('. '))}` : '<span class="tag ok">Đạt</span>'}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="panel-b"><p class="muted" style="margin:0">Dùng cho file tự làm bằng tay: kiểm tra đủ file, đúng tên, mở được, đúng tháng và chỉ hiện dữ liệu của bạn.</p></div>'}</section>`}
      <section class="panel"><div class="panel-h"><h2 class="grow">Hạn nộp</h2><button class="btn" id="kgIcs" type="button"${st().day ? '' : ' disabled title="Đặt ngày hạn trước"'}>Tải lịch nhắc</button></div>
        <div class="panel-b row"><label for="kgDay">Nộp KPI tháng trước vào ngày</label><input class="inp kh-val" id="kgDay" inputmode="numeric" value="${esc(st().day || '')}" placeholder="1–28"><span class="muted">hàng tháng. Mở file lịch bằng Google Calendar, Outlook hoặc điện thoại để được nhắc trước 3 ngày và 1 ngày.</span></div></section>
      <section class="panel"><div class="panel-h"><h2>Chuẩn làm từng KPI</h2></div><div class="kg-rules">
        ${C.KPIS.map((k) => { const r = G.RULES[k.id], on = C.isDue(k, m), w = b && b.rows.find((x) => x.core === k.id); return `<details><summary><span class="grow">${k.id}. ${esc(k.name)}</span><span class="tag${on ? ' brand' : ''}">${on ? 'Điền tháng ' + m : k.when === 'quarter' ? 'Cuối quý' : 'Tháng 12'}</span></summary>
          <dl><dt>Lấy số ở đâu</dt><dd>${esc(r.from)}</dd><dt>Cách điền</dt><dd>${esc(r.how)}</dd><dt>Minh chứng</dt><dd>${esc(r.proof)}</dd><dt>Tránh</dt><dd>${esc(r.avoid)}</dd>${w ? `<dt>Điểm</dt><dd>${String(w.weight).replace('.', ',')} điểm. ${esc(S.floorText(w))}.</dd>` : ''}</dl></details>`; }).join('')}</div></section>
      ${A.dropBox()}</div>`;
    A.wireCommon(root);
    const q = (s) => root.querySelector(s), guard = (fn) => (e) => Promise.resolve(fn(e)).catch((x) => { console.warn('[KPI Hub]', x); toast(x.message); });
    q('#kgPerson').onchange = (e) => { st().person = e.target.value; save(); render(); };
    const on1 = (id, fn) => { const x = q(id); if (x) x.onclick = guard(async () => { x.disabled = true; try { await fn(); } finally { x.disabled = false; } }); };
    on1('#kgLink', D.connect); on1('#kgAllow', D.allow); on1('#kgSrc', D.connectSource); on1('#kgRun', on ? D.runMonth : runZip);
    on1('#kgGaps', () => D.fillYear(kho.months));
    root.querySelectorAll('[data-month]').forEach((x) => { x.onclick = () => { st().month = +x.dataset.month; save(); render(); global.scrollTo(0, 0); }; });
    if (q('#kgAuto')) q('#kgAuto').onchange = (e) => { st().auto = e.target.checked; save(); if (e.target.checked) D.again(); };
    q('#kgSent').onchange = (e) => { if (e.target.checked) yr().sent[m] = new Date().toISOString().slice(0, 10); else delete yr().sent[m]; save(); render(); };
    root.querySelectorAll('[data-go]').forEach((x) => { x.onclick = () => A.go(x.dataset.go); });
    on1('#kgCheck', () => q('#kgPick').click());
    if (q('#kgPick')) q('#kgPick').onchange = guard((e) => inspect([...e.target.files]));
    q('#kgDay').onchange = (e) => {
      const v = e.target.value.trim(), n = Number(v);
      if (v && !(Number.isInteger(n) && n >= 1 && n <= 28)) { toast('Chọn ngày từ 1 tới 28 để tháng nào cũng có.'); return; }
      st().day = v ? n : 0; save(); A.renderLater();
    };
    q('#kgIcs').onclick = () => download(G.ics(+st().day, location.origin + location.pathname, new Date()), 'nhac-nop-kpi.ics', 'text/calendar;charset=utf-8');
  };
})(window);
