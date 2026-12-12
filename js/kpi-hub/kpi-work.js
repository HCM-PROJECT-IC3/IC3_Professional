/* ============================================================
   js/kpi-hub/kpi-work.js — 3 thẻ công việc của KPI Hub:
     Cải tiến        sổ giải pháp theo năm học, căn cứ KPI 7, xuất báo cáo Word
     Biểu mẫu        tạo đơn nhanh từ mẫu có sẵn, mẫu tự soạn hoặc file Word có ô {{…}}
     Dạy học dự án   kế hoạch, mốc, chia nhóm, chấm tiêu chí, xuất Word
   Lưu chung kho kpihub_v1 (js/kpi-hub/kpi-app.js). 0 lượt Firebase, 0 lượt Apps Script.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduKpiApp, F = global.EduFormsCore, P = global.EduProjectCore, C = global.EduKpiCore;
  const { esc, toast, save, render, download } = A;
  const st = () => A.state();
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const isoToday = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const slug = (s) => String(s || 'tai-lieu').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60);
  const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  async function saveDocx(blocks, name) {
    await A.lib('zip');
    const z = new global.JSZip(), parts = F.docxParts(blocks);
    Object.keys(parts).forEach((p) => z.file(p, parts[p]));
    download(await z.generateAsync({ type: 'blob', mimeType: DOCX }), slug(name) + '.docx');
  }
  /** In hoặc lưu PDF bằng hộp thoại in của trình duyệt. */
  function print(blocks, name) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    f.srcdoc = `<!doctype html><html lang="vi"><meta charset="utf-8"><title>${esc(name)}</title><style>@page{size:A4;margin:20mm 18mm 20mm 25mm}body{font:13pt/1.5 "Times New Roman",serif;margin:0}p{margin:0 0 5pt}.c{text-align:center}.r{text-align:right}.gap{height:6pt}table{width:100%;border-collapse:collapse;margin:6pt 0}.sign td{width:50%;text-align:center;height:90pt;vertical-align:top}.grid td,.grid th{border:1px solid #666;padding:3pt 6pt;text-align:left;vertical-align:top}</style><body>${F.toHtml(blocks)}</body></html>`;
    f.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); };
    document.body.appendChild(f);
  }
  const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { console.warn('[KPI Hub]', e); toast(e.message || 'Có lỗi, thử lại.'); } };

  // ============================================================
  // CẢI TIẾN
  // ============================================================
  const STATUS = [['plan', 'Kế hoạch'], ['doing', 'Đang làm'], ['done', 'Đã triển khai']];
  const PRESET = {
    '26-27': [['Xây dựng EduQuiz IC3 Professional, hỗ trợ số hóa hoạt động ôn tập và kiểm tra.', 'done'], ['Phát triển công cụ hỗ trợ quản lý, tổng hợp kết quả và theo dõi tiến độ học sinh.', 'done'],
      ['Đề xuất giải pháp tạo đơn nhanh, giảm thao tác nhập liệu thủ công.', 'doing'], ['Ứng dụng công nghệ vào giảng dạy, tăng tính tương tác và thực hành.', 'done']],
    '27-28': [['Xây dựng KPI Hub tự động hóa việc cập nhật, tính toán và tổng hợp KPI.', 'plan'], ['Phát triển Dashboard theo dõi tiến độ và hiệu quả hoạt động Phòng Dự án.', 'plan'],
      ['Hoàn thiện công cụ tạo đơn nhanh và quản lý biểu mẫu tự động.', 'plan'], ['Nâng cấp EduQuiz IC3 với tính năng phân tích kết quả và hỗ trợ nhận xét học sinh.', 'plan'],
      ['Đổi mới phương pháp giảng dạy thông qua học tập theo dự án và trải nghiệm thực tế.', 'plan']],
  };
  const nextSy = (sy) => { const a = +sy.slice(0, 2) + 1; return `${a}-${a + 1}`; };
  const currentSy = () => { const d = new Date(), y = (d.getFullYear() % 100) - (d.getMonth() < 6 ? 1 : 0); return `${y}-${y + 1}`; };
  let sy = currentSy();

  function initiativeReport() {
    const out = [{ kind: 'title', text: 'BÁO CÁO ĐÓNG GÓP VÀ KẾ HOẠCH CẢI TIẾN' }, { kind: 'p', text: `Họ và tên: ${st().person || st().profile.ho_ten || '....................'}` }, { kind: 'gap' }];
    const label = (x) => STATUS.find((s) => s[0] === x.status)[1];
    const add = (title, list, plan) => {
      out.push({ kind: 'head', text: title });
      if (!list.length) out.push({ kind: 'p', text: 'Chưa có nội dung.' });
      list.forEach((x) => {
        out.push({ kind: 'p', text: `- ${x.title}${plan ? '' : ` (${label(x)}${x.approved ? ', đã được phê duyệt' : ''})`}` });
        if (x.effect) out.push({ kind: 'p', text: `  Hiệu quả: ${x.effect}` });
        if (x.evidence) out.push({ kind: 'p', text: `  Minh chứng: ${x.evidence}` });
      });
    };
    const list = st().initiatives, next = nextSy(sy);
    add(`1. Những đóng góp/cải tiến trong NH${sy}`, list.filter((x) => x.sy === sy && x.status !== 'plan'));
    add(`2. Kế hoạch cải tiến công việc trong NH${next}`, list.filter((x) => x.sy === next || (x.sy === sy && x.status === 'plan')), true);
    return out;
  }
  A.views.improve = (root) => {
    const all = st().initiatives, years = [...new Set([currentSy(), nextSy(currentSy()), sy].concat(all.map((x) => x.sy)))].sort();
    const list = all.filter((x) => x.sy === sy), n = C.initiativeCount(all, st().year), preset = PRESET[sy] && !list.length;
    root.innerHTML = `
      <div class="phead"><div class="grow"><h1>Cải tiến</h1><p>KPI 7 năm ${st().year} đang tính ${n} giải pháp: đã triển khai và đã được phê duyệt trong năm</p></div>
        <div class="seg" role="group" aria-label="Năm học">${years.map((y) => `<button type="button" data-sy="${y}" class="${y === sy ? 'on' : ''}" aria-pressed="${y === sy}">NH${y}</button>`).join('')}</div></div>
      <div class="stack">
        <div class="row"><button class="btn primary" id="kiAdd" type="button"><i class="fa-solid fa-plus" aria-hidden="true"></i> Thêm giải pháp</button>
          ${preset ? '<button class="btn" id="kiPreset" type="button">Nạp danh mục EduQuiz</button>' : ''}
          <span class="grow"></span><button class="btn" id="kiWord" type="button"><i class="fa-solid fa-file-word" aria-hidden="true"></i> Báo cáo Word</button><button class="btn" id="kiPrint" type="button"><i class="fa-solid fa-print" aria-hidden="true"></i> In hoặc lưu PDF</button></div>
        ${list.length ? `<div class="kh-list">${list.map((x) => `<div class="kh-item" data-id="${esc(x.id)}">
          <label class="field"><span>Giải pháp</span><textarea class="inp" rows="2" data-f="title">${esc(x.title)}</textarea></label>
          <div class="kh-item-row">
            <label class="field"><span>Trạng thái</span><select class="inp" data-f="status">${STATUS.map((s) => `<option value="${s[0]}"${s[0] === x.status ? ' selected' : ''}>${s[1]}</option>`).join('')}</select></label>
            <label class="field"><span>Tính vào KPI năm</span><input class="inp" type="number" min="2020" max="2099" data-f="year" value="${esc(x.year)}"></label>
            <label class="kh-check"><input type="checkbox" data-f="approved"${x.approved ? ' checked' : ''}> Đã được phê duyệt</label>
            <button class="btn ghost danger" type="button" data-del>Xoá</button></div>
          <div class="grid c2"><label class="field"><span>Hiệu quả đo được</span><input class="inp" data-f="effect" value="${esc(x.effect)}" placeholder="Ví dụ: 12 lớp dùng, giảm 2 giờ nhập điểm mỗi tuần"></label>
            <label class="field"><span>Link minh chứng</span><input class="inp" data-f="evidence" value="${esc(x.evidence)}" placeholder="https://"></label></div></div>`).join('')}</div>`
    : `<div class="panel empty"><b>Chưa có giải pháp nào trong NH${sy}</b>Ghi lại từng giải pháp khi bắt đầu làm, cuối năm chỉ cần xuất báo cáo.</div>`}
      </div>`;
    root.querySelectorAll('[data-sy]').forEach((b) => { b.onclick = () => { sy = b.dataset.sy; render(); }; });
    const make = (title, status, y = sy) => ({ id: uid(), sy: y, title, status, approved: false, year: 2000 + +y.slice(0, 2), effect: '', evidence: '' });
    root.querySelector('#kiAdd').onclick = () => { all.unshift(make('', sy === currentSy() ? 'doing' : 'plan')); save(); render(); document.querySelector('[data-f=title]').focus(); };
    if (preset) root.querySelector('#kiPreset').onclick = () => { Object.keys(PRESET).filter((y) => !all.some((x) => x.sy === y)).forEach((y) => PRESET[y].forEach((p) => all.push(make(p[0], p[1], y)))); save(); render(); toast('Đã nạp cả NH26-27 và NH27-28. Kiểm tra trạng thái và đánh dấu giải pháp đã được phê duyệt.'); };
    root.querySelector('#kiWord').onclick = guard(() => saveDocx(initiativeReport(), 'Bao cao cai tien NH' + sy));
    root.querySelector('#kiPrint').onclick = () => print(initiativeReport(), 'Báo cáo cải tiến NH' + sy);
    root.querySelectorAll('.kh-item').forEach((el) => {
      const x = all.find((i) => i.id === el.dataset.id);
      el.addEventListener('change', (e) => {
        const k = e.target.dataset.f; if (!k) return;
        x[k] = k === 'approved' ? e.target.checked : k === 'year' ? +e.target.value || x.year : e.target.value.trim();
        save(); if (k === 'approved' || k === 'status') render(); else if (k === 'year') A.renderLater();
      });
      el.querySelector('[data-del]').onclick = () => { if (!global.confirm('Xoá giải pháp này?')) return; st().initiatives = all.filter((i) => i !== x); save(); render(); };
    });
  };

  // ============================================================
  // BIỂU MẪU
  // ============================================================
  const MAX_DOCX = 600 * 1024; // mẫu Word giữ trong localStorage (~5 MB cho cả web)
  let open = null;             // { tpl, values, docId }
  const tpls = () => F.TEMPLATES.concat(st().templates);
  const b64 = (buf) => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };
  const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const WORD_XML = /^word\/(document|header\d*|footer\d*)\.xml$/;

  function startForm(t, values, docId) {
    const p = st().profile, v = Object.assign({}, values);
    F.fields(t.body).forEach((f) => {
      if (v[f.key]) return;
      if (f.key === 'hom_nay') v[f.key] = F.today(new Date());
      else if (p[f.key]) v[f.key] = p[f.key];
      else if (f.key === 'bo_phan') v[f.key] = 'Dự án HCM';
      else if (f.key === 'noi_lap') v[f.key] = 'TP. Hồ Chí Minh';
    });
    open = { tpl: t, values: v, docId: docId || null };
    render(); global.scrollTo(0, 0);
  }
  function keepDoc() {
    const s = st(), { tpl, values } = open;
    F.PROFILE.forEach((k) => { if (values[k]) s.profile[k] = values[k]; });
    const name = values.ten_giai_phap || values.lop || values.truong || values.nguoi_nhan || '';
    const doc = { id: open.docId || uid(), tpl: tpl.id, name: tpl.name, note: name, at: Date.now(), values: Object.assign({}, values) };
    s.docs = [doc].concat(s.docs.filter((d) => d.id !== doc.id)).slice(0, 50);
    open.docId = doc.id; save();
  }
  async function exportWord() {
    const { tpl, values } = open;
    const empty = F.fields(tpl.body).filter((f) => !String(values[f.key] || '').trim());
    keepDoc();
    if (tpl.docx) {
      await A.lib('zip');
      const z = await global.JSZip.loadAsync(unb64(tpl.docx));
      for (const p of Object.keys(z.files).filter((n) => WORD_XML.test(n))) z.file(p, F.fillXml(await z.file(p).async('string'), values));
      download(await z.generateAsync({ type: 'blob', mimeType: DOCX }), slug(tpl.name) + '.docx');
    } else await saveDocx(F.blocks(F.fill(tpl.body, values)), tpl.name);
    toast(empty.length ? `Đã tải file Word. Còn ${empty.length} ô để trống: ${empty.map((f) => f.label).slice(0, 4).join(', ')}.` : 'Đã tải file Word.');
  }
  async function addWordTemplate(file) {
    if (file.size > MAX_DOCX) throw new Error('File Word quá lớn (tối đa 600 KB). Bỏ bớt ảnh trong mẫu rồi thử lại.');
    await A.lib('zip');
    const buf = await file.arrayBuffer();
    let z; try { z = await global.JSZip.loadAsync(buf); } catch (e) { throw new Error('Chỉ nhận file .docx. Mở file .doc trong Word rồi lưu lại dạng .docx.'); }
    let body = '';
    for (const p of Object.keys(z.files).filter((n) => WORD_XML.test(n))) body += F.xmlText(await z.file(p).async('string')) + '\n';
    const n = F.fields(body).length;
    if (!n) throw new Error('Chưa thấy ô nào. Trong Word, gõ {{ho_ten}}, {{ngay_nghi}}… vào chỗ cần điền rồi nạp lại.');
    const t = { id: uid(), name: file.name.replace(/\.docx$/i, ''), hint: `Mẫu Word, ${n} ô cần điền`, body, docx: b64(buf) };
    st().templates.push(t);
    if (!save()) { st().templates.pop(); return; }
    toast(`Đã thêm mẫu, nhận ra ${n} ô cần điền.`); startForm(t, {});
  }

  function formList(root) {
    const s = st(), own = s.templates;
    root.innerHTML = `
      <div class="phead"><div class="grow"><h1>Biểu mẫu</h1><p>Điền một lần, xuất Word hoặc PDF. Họ tên, chức vụ, bộ phận được nhớ cho đơn sau.</p></div></div>
      <div class="stack">
        <div class="kh-cards">${F.TEMPLATES.map((t) => `<button class="kh-card" type="button" data-t="${t.id}"><b>${esc(t.name)}</b><small>${esc(t.hint)}</small></button>`).join('')}
          <a class="kh-card" href="teaching-schedule.html#nghi-phep"><b>Đơn xin nghỉ phép</b><small>Mẫu của công ty, ở Lịch giảng dạy</small></a>
          <a class="kh-card" href="teaching-schedule.html"><b>Phiếu công tác</b><small>Tự điền theo lịch tuần, ở Lịch giảng dạy</small></a></div>
        <section class="panel"><div class="panel-h"><h2 class="grow">Mẫu của tôi</h2><button class="btn" id="kfWord" type="button"><i class="fa-solid fa-upload" aria-hidden="true"></i> Nạp mẫu Word</button><button class="btn" id="kfNew" type="button"><i class="fa-solid fa-plus" aria-hidden="true"></i> Soạn mẫu mới</button><input type="file" id="kfFile" accept=".docx" hidden></div>
          <div class="panel-b">${own.length ? `<div class="mini">${own.map((t) => `<div><div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${esc(t.hint || 'Mẫu tự soạn')}</div></div>
            <button class="btn sm" type="button" data-t="${esc(t.id)}">Tạo đơn</button>${t.docx ? '' : `<button class="btn sm" type="button" data-edit="${esc(t.id)}">Sửa</button>`}<button class="btn sm ghost danger" type="button" data-rm="${esc(t.id)}">Xoá</button></div>`).join('')}</div>`
    : '<p class="muted" style="margin:0">Có mẫu Word của công ty? Gõ <b>{{ho_ten}}</b>, <b>{{ngay_nghi}}</b>… vào chỗ cần điền rồi nạp vào đây. Định dạng của mẫu được giữ nguyên.</p>'}</div></section>
        ${s.docs.length ? `<section class="panel"><div class="panel-h"><h2>Đơn đã tạo</h2></div><div class="panel-b"><div class="mini">${s.docs.map((d) => `<div><div class="grow"><div class="t">${esc(d.name)}</div><div class="s">${esc([d.note, new Date(d.at).toLocaleDateString('vi-VN')].filter(Boolean).join(' · '))}</div></div>
          <button class="btn sm" type="button" data-doc="${esc(d.id)}">Mở</button><button class="btn sm" type="button" data-dup="${esc(d.id)}">Nhân bản</button><button class="btn sm ghost danger" type="button" data-rmdoc="${esc(d.id)}">Xoá</button></div>`).join('')}</div></div></section>` : ''}
      </div>`;
    const on = (sel, fn) => root.querySelectorAll(sel).forEach((b) => { b.onclick = () => fn(Object.values(b.dataset)[0]); });
    on('[data-t]', (id) => startForm(tpls().find((t) => t.id === id), {}));
    on('[data-edit]', (id) => { editor = Object.assign({}, own.find((t) => t.id === id)); render(); });
    on('[data-rm]', (id) => { if (global.confirm('Xoá mẫu này? Các đơn đã tạo từ mẫu sẽ không mở lại được.')) { s.templates = own.filter((t) => t.id !== id); save(); render(); } });
    on('[data-rmdoc]', (id) => { if (global.confirm('Xoá đơn này?')) { s.docs = s.docs.filter((d) => d.id !== id); save(); render(); } });
    const reopen = (id, dup) => {
      const d = s.docs.find((x) => x.id === id), t = tpls().find((x) => x.id === d.tpl);
      if (!t) { toast('Mẫu của đơn này đã bị xoá.'); return; }
      startForm(t, Object.assign({}, d.values, dup ? { hom_nay: '' } : {}), dup ? null : d.id);
    };
    on('[data-doc]', (id) => reopen(id, false)); on('[data-dup]', (id) => reopen(id, true));
    root.querySelector('#kfNew').onclick = () => { editor = { id: '', name: '', body: '# TIÊU ĐỀ ĐƠN\n\nKính gửi: {{nguoi_nhan}}\nTôi tên là: {{ho_ten}}. Bộ phận: {{bo_phan}}.\nNội dung: {{noi_dung*}}\n\n> {{noi_lap}}, {{hom_nay}}\n|| Người duyệt | Người lập' }; render(); };
    const pick = root.querySelector('#kfFile');
    root.querySelector('#kfWord').onclick = () => pick.click();
    pick.onchange = guard(async () => { if (pick.files[0]) await addWordTemplate(pick.files[0]); });
  }

  let editor = null;
  function formEditor(root) {
    root.innerHTML = `<div class="phead"><div class="grow"><h1>${editor.id ? 'Sửa mẫu' : 'Soạn mẫu mới'}</h1><p>Chỗ cần điền đặt trong {{ }}. Thêm dấu * để có ô nhiều dòng, ví dụ {{ly_do*}}. Ô bắt đầu bằng "ngay_" là ô chọn ngày.</p></div></div>
      <div class="kh-split"><div class="stack"><label class="field"><span>Tên mẫu</span><input class="inp" id="keName" value="${esc(editor.name)}"></label>
        <label class="field"><span>Nội dung</span><textarea class="inp" id="keBody" rows="18" spellcheck="false">${esc(editor.body)}</textarea></label>
        <p class="kh-hint">Đầu dòng: "# " tiêu đề giữa, "## " đề mục đậm, "> " canh phải, "|| Trái | Phải" phần ký tên.</p>
        <div class="row"><button class="btn primary" id="keSave" type="button">Lưu mẫu</button><button class="btn" id="keBack" type="button">Huỷ</button></div></div>
        <div class="kh-paper" id="kePrev"></div></div>`;
    const name = root.querySelector('#keName'), body = root.querySelector('#keBody');
    const draw = () => { editor.name = name.value; editor.body = body.value; root.querySelector('#kePrev').innerHTML = F.toHtml(F.blocks(F.fill(body.value, {}))); };
    name.oninput = draw; body.oninput = draw; draw();
    root.querySelector('#keBack').onclick = () => { editor = null; render(); };
    root.querySelector('#keSave').onclick = () => {
      if (!name.value.trim()) { toast('Nhập tên mẫu.'); name.focus(); return; }
      if (!F.fields(body.value).length) { toast('Mẫu cần ít nhất 1 ô trong {{ }}.'); body.focus(); return; }
      const s = st(), t = { id: editor.id || uid(), name: name.value.trim(), hint: 'Mẫu tự soạn', body: body.value }, i = s.templates.findIndex((x) => x.id === t.id);
      if (i >= 0) s.templates[i] = t; else s.templates.push(t);
      editor = null; if (save()) toast('Đã lưu mẫu.'); render();
    };
  }
  function formFill(root) {
    const { tpl, values } = open, fs = F.fields(tpl.body);
    root.innerHTML = `<div class="phead"><div class="grow"><h1>${esc(tpl.name)}</h1><p>${tpl.docx ? 'Bản xem trước chỉ hiện chữ. File Word tải về giữ nguyên định dạng của mẫu.' : esc(tpl.hint || '')}</p></div><button class="btn" id="ffBack" type="button"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Danh sách mẫu</button></div>
      <div class="kh-split"><div class="panel"><div class="panel-b"><div class="grid c2">${fs.map((f) => {
        const a = `class="inp" data-k="${esc(f.key)}"`, v = values[f.key] || '';
        return `<label class="field"${f.type === 'long' ? ' style="grid-column:1/-1"' : ''}><span>${esc(f.label)}</span>${f.type === 'long' ? `<textarea ${a} rows="3">${esc(v)}</textarea>` : `<input ${a} type="${f.type === 'date' ? 'date' : 'text'}" value="${esc(v)}">`}</label>`;
      }).join('')}</div><div class="row" style="margin-top:18px"><button class="btn primary" id="ffWord" type="button"><i class="fa-solid fa-file-word" aria-hidden="true"></i> Tải Word</button>
        ${tpl.docx ? '' : '<button class="btn" id="ffPrint" type="button"><i class="fa-solid fa-print" aria-hidden="true"></i> In hoặc lưu PDF</button>'}<button class="btn" id="ffSave" type="button">Lưu nháp</button></div></div></div>
        <div class="kh-paper" id="ffPrev"></div></div>`;
    const draw = () => { root.querySelector('#ffPrev').innerHTML = F.toHtml(tpl.docx ? F.fill(tpl.body, values).split('\n').map((t) => ({ kind: t.trim() ? 'p' : 'gap', text: t })) : F.blocks(F.fill(tpl.body, values))); };
    root.querySelectorAll('[data-k]').forEach((i) => { i.oninput = () => { values[i.dataset.k] = i.value; draw(); }; });
    root.querySelector('#ffBack').onclick = () => { open = null; render(); };
    root.querySelector('#ffWord').onclick = guard(exportWord);
    root.querySelector('#ffSave').onclick = () => { keepDoc(); toast('Đã lưu nháp.'); };
    if (!tpl.docx) root.querySelector('#ffPrint').onclick = () => { keepDoc(); print(F.blocks(F.fill(tpl.body, values)), tpl.name); };
    draw();
  }
  A.views.forms = (root) => (editor ? formEditor(root) : open ? formFill(root) : formList(root));

  // ============================================================
  // DẠY HỌC DỰ ÁN
  // ============================================================
  let project = null, draft = null; // id dự án đang mở · bản đang tạo
  /** Lớp + học sinh từ sổ lớp trang Điểm danh đã đọc trên máy này (đúng tài khoản). */
  function rosters() {
    try {
      const s = JSON.parse(localStorage.getItem('eduquiz_solop_v1')) || {}, u = global.EduCurrentUser && global.EduCurrentUser.uid;
      return s.owner && s.owner !== u ? [] : global.EduSdbSources.fromSoLop(s, global.EduSoLop);
    } catch (e) { return []; }
  }
  const num1 = (n) => String(n).replace('.', ',');
  function projectNew(root) {
    const cls = rosters(), b = P.LIBRARY.find((x) => x.id === draft.base);
    root.innerHTML = `<div class="phead"><div class="grow"><h1>Dự án mới</h1><p>Chọn một dự án mẫu rồi sửa cho hợp lớp mình</p></div><button class="btn" id="pnBack" type="button"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Danh sách dự án</button></div>
      <div class="stack"><div class="kh-cards">${P.LIBRARY.map((x) => `<button class="kh-card${x.id === draft.base ? ' on' : ''}" type="button" data-b="${x.id}" aria-pressed="${x.id === draft.base}"><b>${esc(x.name)}</b><small>${esc(x.topic)} · Khối ${esc(x.grades)}</small></button>`).join('')}</div>
      <section class="panel"><div class="panel-b stack">
        <div class="grid c2"><label class="field"><span>Tên dự án</span><input class="inp" id="pnName" value="${esc(draft.name || b.name)}"></label>
          <label class="field"><span>Lớp</span><input class="inp" id="pnClass" list="pnClasses" value="${esc(draft.className)}" placeholder="Ví dụ 4A1"><datalist id="pnClasses">${cls.map((c) => `<option value="${esc(c.cls)}">${esc(c.school)}</option>`).join('')}</datalist></label></div>
        <label class="field"><span>Sản phẩm</span><textarea class="inp" id="pnProduct" rows="2">${esc(draft.product || b.product)}</textarea></label>
        <label class="field"><span>Trải nghiệm thực tế</span><textarea class="inp" id="pnReal" rows="2">${esc(draft.real || b.real)}</textarea></label>
        <label class="field"><span>Các bước, mỗi dòng một bước</span><textarea class="inp" id="pnSteps" rows="5">${esc(draft.steps || b.steps.join('\n'))}</textarea></label>
        <div class="grid c3"><label class="field"><span>Ngày bắt đầu</span><input class="inp" type="date" id="pnStart" value="${esc(draft.start)}"></label>
          <label class="field"><span>Số tuần</span><input class="inp" type="number" min="1" max="12" id="pnWeeks" value="${esc(draft.weeks)}"></label>
          <label class="field"><span>Số em mỗi nhóm</span><input class="inp" type="number" min="2" max="10" id="pnSize" value="${esc(draft.size)}"></label></div>
        <label class="field"><span>Danh sách học sinh, mỗi dòng một em</span><textarea class="inp" id="pnNames" rows="6" placeholder="${cls.length ? 'Nhập đúng tên lớp ở trên để lấy danh sách từ sổ lớp, hoặc dán vào đây' : 'Dán danh sách từ Excel'}">${esc(draft.names)}</textarea></label>
        <div><button class="btn primary" id="pnSave" type="button">Tạo dự án</button></div></div></section></div>`;
    const v = (id) => root.querySelector(id);
    const keep = () => Object.assign(draft, { className: v('#pnClass').value.trim(), start: v('#pnStart').value, weeks: v('#pnWeeks').value, size: v('#pnSize').value, names: v('#pnNames').value });
    root.querySelectorAll('[data-b]').forEach((x) => { x.onclick = () => { keep(); draft.base = x.dataset.b; render(); }; });
    v('#pnBack').onclick = () => { draft = null; render(); };
    v('#pnClass').onchange = () => {
      const k = global.EduSdbSources.normClass(v('#pnClass').value), hit = cls.filter((c) => c.key === k);
      if (hit.length === 1 && !v('#pnNames').value.trim()) { v('#pnNames').value = hit[0].students.map((s) => s.name).join('\n'); toast(`Đã lấy ${hit[0].students.length} em từ sổ lớp ${hit[0].cls}.`); }
      else if (hit.length > 1) toast('Có nhiều trường cùng tên lớp này, hãy dán danh sách.');
    };
    v('#pnSave').onclick = () => {
      keep();
      const steps = P.names(v('#pnSteps').value), weeks = Math.min(12, Math.max(1, parseInt(draft.weeks, 10) || 4));
      if (!v('#pnName').value.trim() || !steps.length || !draft.start) { toast('Cần tên dự án, ngày bắt đầu và ít nhất 1 bước.'); return; }
      const p = { id: uid(), name: v('#pnName').value.trim(), className: draft.className, topic: b.topic, product: v('#pnProduct').value.trim(), real: v('#pnReal').value.trim(), start: draft.start, weeks,
        steps: P.schedule(steps, draft.start, weeks), groups: P.groups(P.names(draft.names), Math.min(10, Math.max(2, parseInt(draft.size, 10) || 4))) };
      st().projects.unshift(p); save(); draft = null; project = p.id; render(); global.scrollTo(0, 0);
    };
  }
  function projectOpen(root, p) {
    const today = isoToday(), g = P.progress(p, today);
    root.innerHTML = `<div class="phead"><div class="grow"><h1>${esc(p.name)}</h1><p>${esc([p.className && 'Lớp ' + p.className, p.topic, `${p.weeks} tuần từ ${P.vn(p.start)}`].filter(Boolean).join(' · '))}</p></div>
        <button class="btn" id="poBack" type="button"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Danh sách dự án</button><button class="btn" id="poWord" type="button"><i class="fa-solid fa-file-word" aria-hidden="true"></i> Tải kế hoạch Word</button></div>
      <div class="stack"><div class="grid c2">
        <section class="panel"><div class="panel-h"><h2 class="grow">Các mốc</h2><span class="muted sm-t">${g.done}/${g.total} xong${g.late ? `, ${g.late} trễ hạn` : ''}</span></div><div class="panel-b"><ul class="kh-steps">${p.steps.map((s, i) => `<li><input type="checkbox" id="ps${i}" data-s="${i}"${s.done ? ' checked' : ''}><label for="ps${i}">${esc(s.name)}</label><span class="sm-t ${!s.done && s.due < today ? 'late' : 'faint'}">${!s.done && s.due < today ? 'Trễ, hạn ' : ''}${P.vn(s.due)}</span></li>`).join('')}</ul></div></section>
        <section class="panel"><div class="panel-h"><h2>Sản phẩm và trải nghiệm</h2></div><div class="panel-b"><p style="margin-top:0">${esc(p.product)}</p><p class="muted" style="margin-bottom:0">${esc(p.real)}</p></div></section></div>
        <section class="panel"><div class="panel-h"><h2 class="grow">Nhóm và điểm</h2>${p.groups.length ? '<button class="btn sm" id="poShuffle" type="button"><i class="fa-solid fa-shuffle" aria-hidden="true"></i> Chia lại nhóm</button>' : ''}</div>
          ${p.groups.length ? `<div class="tw"><table class="t kh-score"><thead><tr><th>Nhóm</th>${P.RUBRIC.map((r) => `<th title="Mức Tốt: ${esc(r.good)}">${esc(r.name)} ${r.weight}%</th>`).join('')}<th class="n">Điểm</th></tr></thead><tbody>
            ${p.groups.map((x, i) => { const s = P.score(x); return `<tr><td><b>${esc(x.name)}</b><span class="kh-note">${esc(x.members.join(', '))}</span></td>${P.RUBRIC.map((r) => `<td><select class="inp" data-g="${i}" data-r="${r.id}" aria-label="${esc(x.name + ', ' + r.name)}"><option value="">Chưa chấm</option>${P.LEVELS.map((l, k) => `<option value="${k + 1}"${+x.scores[r.id] === k + 1 ? ' selected' : ''}>${l}</option>`).join('')}</select></td>`).join('')}<td class="n"><b>${s == null ? '–' : num1(s)}</b></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="panel-b muted">Dự án này chưa có danh sách học sinh.</div>'}</section>
        <div><button class="btn ghost danger" id="poDel" type="button">Xoá dự án</button></div></div>`;
    const v = (id) => root.querySelector(id);
    v('#poBack').onclick = () => { project = null; render(); };
    v('#poWord').onclick = guard(() => saveDocx(P.plan(p), 'Ke hoach du an ' + p.name));
    v('#poDel').onclick = () => { if (!global.confirm('Xoá dự án này cùng điểm các nhóm?')) return; st().projects = st().projects.filter((x) => x !== p); project = null; save(); render(); };
    if (v('#poShuffle')) v('#poShuffle').onclick = () => {
      if (p.groups.some((x) => Object.values(x.scores).some(Boolean)) && !global.confirm('Chia lại nhóm sẽ xoá điểm đã chấm. Tiếp tục?')) return;
      const all = p.groups.flatMap((x) => x.members); p.groups = P.groups(all, all.length / p.groups.length); save(); render();
    };
    root.querySelectorAll('[data-s]').forEach((c) => { c.onchange = () => { p.steps[+c.dataset.s].done = c.checked; save(); render(); }; });
    root.querySelectorAll('[data-g]').forEach((s) => { s.onchange = () => { p.groups[+s.dataset.g].scores[s.dataset.r] = s.value ? +s.value : null; save(); render(); }; });
  }
  A.views.project = (root) => {
    if (draft) { projectNew(root); return; }
    const p = st().projects.find((x) => x.id === project);
    if (p) { projectOpen(root, p); return; }
    const list = st().projects, today = isoToday();
    root.innerHTML = `<div class="phead"><div class="grow"><h1>Dạy học dự án</h1><p>Học sinh làm sản phẩm thật theo chủ đề IC3: lập kế hoạch, chia nhóm, theo mốc, chấm theo tiêu chí</p></div><button class="btn primary" id="pjNew" type="button"><i class="fa-solid fa-plus" aria-hidden="true"></i> Tạo dự án</button></div>
      ${list.length ? `<div class="kh-cards">${list.map((x) => { const g = P.progress(x, today); return `<button class="kh-card" type="button" data-p="${esc(x.id)}"><b>${esc(x.name)}</b><small>${esc([x.className && 'Lớp ' + x.className, x.groups.length && x.groups.length + ' nhóm'].filter(Boolean).join(' · '))}</small><span class="bar" role="img" aria-label="Xong ${g.pct}%" style="flex:none;margin-top:6px"><i style="width:${g.pct}%"></i></span><small>${g.done}/${g.total} mốc xong${g.late ? `, ${g.late} trễ hạn` : ''}</small></button>`; }).join('')}</div>`
    : `<div class="panel empty"><b>Chưa có dự án nào</b>Có sẵn ${P.LIBRARY.length} dự án mẫu theo chủ đề IC3 để bắt đầu.</div>`}`;
    root.querySelector('#pjNew').onclick = () => { draft = { base: P.LIBRARY[0].id, className: '', start: today, weeks: 4, size: 4, names: '' }; render(); global.scrollTo(0, 0); };
    root.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { project = b.dataset.p; render(); global.scrollTo(0, 0); }; });
  };
})(window);
