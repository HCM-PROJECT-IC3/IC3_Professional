/* ============================================================
   js/kpi-hub/kpi-score.js — phần dùng file KPI cá nhân (.xlsm) của KPI Hub:
     thẻ "Điểm KPI"     điểm từng tháng, điểm năm hiện có, dự kiến, tối đa, danh sách cần soát lại
     A.share            khung "Đưa lên SharePoint" ở thẻ KPI của tôi: link minh chứng + tải file KPI đã điền
     A.staffPanel       điểm của nhiều người ở thẻ Phòng Dự án (chọn cùng lúc nhiều file .xlsm)
   Số đã đọc lưu ở kpihub_v1 → years[năm].books[khoá tên]. 0 lượt Firebase, 0 lượt Apps Script.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduKpiApp, C = global.EduKpiCore, S = global.EduKpiScore;
  const { esc, toast, save, render, renderLater, download, fmt } = A;
  const st = () => A.state(), yr = () => A.yr();
  const XLSM = 'application/vnd.ms-excel.sheet.macroEnabled.12', XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const n1 = (x) => (x == null ? '–' : String(Math.round(x * 10) / 10).replace('.', ','));
  const n2 = (x) => (typeof x === 'number' ? String(Math.round(x * 100) / 100).replace('.', ',') : x == null ? '' : x);
  const unit = (r) => (r.unit === '%' ? '%' : '');
  const isMe = (name) => C.norm(name) === C.norm(st().person);
  const book = () => yr().books[C.norm(st().person)] || null;
  /** Số theo file nguồn. Số nhập tay và sổ Cải tiến là của người đang chọn, không áp cho người khác. */
  const source = (name) => { const ctx = isMe(name) ? A.ctx() : { data: yr().data, manual: {}, initiatives: [], year: st().year }; return (id, m) => C.cell(id, m, name, ctx).value; };

  /** Lưu 1 file KPI cá nhân vừa đọc. → tên chủ file. newest: đọc từ thư mục, bản cũ không đè bản mới hơn đã đọc. */
  A.addBook = (sheets, item, newest) => {
    const b = S.parse(sheets);
    const name = S.personOfFile(item.name) || st().person || A.me().name;
    if (!b || !name) return '';
    const old = yr().books[C.norm(name)];
    if (!(newest && old && old.at > item.at)) yr().books[C.norm(name)] = Object.assign({ name, file: item.name, at: item.at }, b);
    return name;
  };
  const bookFile = () => (A.files.own || []).find((f) => f.owner === C.norm(st().person));

  // ============================================================
  // ĐIỂM KPI
  // ============================================================

  A.views.score = (root) => {
    const b = book(), m = st().month, T = 'T' + m;
    const head = (p) => `<div class="phead"><div class="grow"><h1>Điểm KPI</h1><p>${p}</p></div>${A.period()}</div>`;
    if (!b) {
      root.innerHTML = `${head('Tính theo tỷ trọng, chỉ tiêu và công thức trong file KPI cá nhân')}<div class="stack">${A.dropBox()}
        <div class="panel empty"><b>Chưa có file KPI cá nhân của ${esc(st().person || 'bạn')} cho năm ${st().year}</b>Tải file "Bảng KPI và báo cáo kết quả KPI cá nhân" (.xlsm) từ SharePoint rồi chọn ở trên.</div></div>`;
      A.wireCommon(root); return;
    }
    const src = source(st().person), typed = (yr().plan = yr().plan || {});
    const known = (r, k) => (r.core ? src(r.core, k) : null);
    const guess = (r, k) => (typed[r.id] != null ? typed[r.id] : known(r, k) != null ? known(r, k) : r.target);
    const now = S.year(b), plan = S.year(b, guess), top = S.year(b, (r, k) => (known(r, k) != null ? known(r, k) : S.best(r)));
    const mon = S.month(b, m), done = S.monthsDone(b), idx = (list, id) => list.rows.find((x) => x.id === id);
    const pending = b.rows.filter((r) => S.open(r).length).map((r) => ({ id: r.id, gap: (idx(plan, r.id).points || 0) - (idx(now, r.id).points || 0) })).filter((x) => x.gap > 0.05).sort((x, y) => y.gap - x.gap);
    const issues = S.audit(b, m, src);
    // Ô đã điền nhưng chưa có file nguồn để so (KPI 4, 7, 10 vốn nhập tay nên không nhắc).
    const blind = b.rows.filter((r) => r.core && ![4, 7, 10].includes(r.core)).flatMap((r) => S.MONTHS.filter((k) => k <= m && r.th[k - 1] != null && src(r.core, k) == null).map((k) => `KPI ${r.id} T${k}`));
    const chart = S.MONTHS.map((k) => ({ month: k, score: done.includes(k) ? Math.round(S.month(b, k).score * 10) / 10 : null }));
    root.innerHTML = `${head(`${esc(st().person)}, năm ${st().year}. Tính theo tỷ trọng, chỉ tiêu và công thức trong file ${esc(b.file)}`)}
      <div class="stack">
      <div class="kh-tiles">
        <div class="kh-tile"><b>${n1(now.score)}</b><span>Điểm năm nếu không điền thêm</span></div>
        <div class="kh-tile"><b id="ksPlan">${n1(plan.score)}</b><span>Điểm năm dự kiến</span></div>
        <div class="kh-tile"><b>${n1(top.score)}</b><span>Điểm năm cao nhất còn đạt được</span></div>
        <div class="kh-tile"><b>${done.includes(m) ? n1(mon.score) : '–'}</b><span>Điểm tháng ${m}</span></div></div>
      ${A.bars('Điểm từng tháng', chart, 'score', '', Math.max(100, ...chart.map((x) => x.score || 0)))}
      <section class="panel"><div class="panel-h"><h2 class="grow">Từng KPI trong năm</h2>${Object.keys(typed).length ? '<button class="btn" id="ksReset" type="button">Bỏ số giả định</button>' : ''}</div>
        <div class="panel-b"><p class="muted" style="margin:0">${pending.length ? `Điểm còn chờ kết quả nhiều nhất: ${pending.slice(0, 3).map((x) => `KPI ${x.id} (${n1(x.gap)} điểm)`).join(', ')}. ` : ''}Sửa cột Giả định để xem điểm năm thay đổi. Chưa sửa thì lấy số từ file nguồn, chưa có nữa thì coi như đạt chỉ tiêu.</p></div>
        <div class="tw"><table class="t ks-t"><thead><tr><th>KPI</th><th>Nội dung</th><th class="n">Tỷ trọng</th><th class="n">Chỉ tiêu</th><th class="n">Hiện có</th><th class="n">Điểm hiện có</th><th>Giả định phần còn trống</th><th class="n">Điểm dự kiến</th></tr></thead><tbody>
        ${b.rows.map((r) => {
          const o = S.open(r), a = idx(now, r.id), p = idx(plan, r.id), any = r.th.some((v) => v != null);
          return `<tr><td class="n">${r.id}</td><td>${esc(r.name)}<span class="kh-note">${esc(S.floorText(r))}</span></td><td class="n">${n2(r.weight)}%</td><td class="n">${n2(r.target)}${unit(r)}</td>
            <td class="n">${any ? n2(a.value) + (typeof a.value === 'number' ? unit(r) : '') : '–'}</td><td class="n">${any ? n1(a.points) : '–'}</td>
            <td>${o.length ? `<span class="ks-in"><input class="inp kh-val" data-plan="${r.id}" value="${esc(n2(typed[r.id]))}" placeholder="${esc(n2(guess(r, o[0])))}" aria-label="Số giả định KPI ${r.id}">${unit(r)}<small>${o.length > 3 ? o.length + ' tháng' : o.map((k) => 'T' + k).join(', ')}</small></span>` : '<span class="faint">Đã đủ</span>'}</td>
            <td class="n"><b>${n1(p.points)}</b></td></tr>`;
        }).join('')}</tbody></table></div></section>
      <section class="panel"><div class="panel-h"><h2 class="grow">Cần soát lại trong file, tới tháng ${m}</h2>${issues.length ? `<span class="tag ${issues.some((x) => x.lv === 'bad') ? 'bad' : 'warn'}">${issues.length} chỗ</span>` : ''}</div>
        ${issues.length ? `<div class="tw"><table class="t"><thead><tr><th>Ô</th><th>Vấn đề</th><th></th></tr></thead><tbody>${issues.map((x) => { const l = b.rows.find((r) => r.id === x.id).mc[x.m - 1]; return `<tr><td style="white-space:nowrap">KPI ${x.id}, T${x.m}</td><td class="ks-why">${esc(x.text)}</td><td>${/^https:/i.test(l) ? `<a class="btn sm" href="${esc(l)}" target="_blank" rel="noopener">Mở link</a>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`
  : `<div class="panel-b">Mọi ô đến hạn tới ${T} đã có kết quả và link minh chứng.</div>`}
        ${blind.length ? `<div class="panel-b"><p class="muted" style="margin:0">Chưa có file nguồn để đối chiếu ${blind.length} ô: ${esc(blind.slice(0, 8).join(', '))}${blind.length > 8 ? '…' : ''}.</p></div>` : ''}</section>
      ${A.dropBox()}</div>`;
    A.wireCommon(root);
    root.querySelectorAll('[data-plan]').forEach((i) => {
      i.onchange = () => {
        const t = i.value.trim().toUpperCase(), n = Number(t.replace(',', '.').replace('%', ''));
        if (!t) delete typed[i.dataset.plan];
        else if (t === 'KPS' || t === 'CTK') typed[i.dataset.plan] = t;
        else if (Number.isFinite(n) && n >= 0) typed[i.dataset.plan] = n;
        else toast('Chỉ nhận số, CTK hoặc KPS.');
        save(); renderLater();
      };
    });
    const rs = root.querySelector('#ksReset');
    if (rs) rs.onclick = () => { yr().plan = {}; save(); render(); };
  };

  // ============================================================
  // ĐƯA LÊN SHAREPOINT (thẻ KPI của tôi)
  // ============================================================
  /** Link của 1 KPI trong tháng đang mở: tự dán → suy từ địa chỉ thư mục. */
  function linkOf(id) {
    const typed = yr().links[id + '-' + st().month];
    if (typed) return { url: typed, typed: true };
    return { url: C.evidenceFor(st().month, yr().data).some((e) => e.id === id) ? S.folderFile(st().link, st().month, `KPI_${id}.xlsx`) : '', typed: false };
  }
  const todo = (b) => S.plan(b, st().month, (id) => source(st().person)(id, st().month), linkOf);
  A.share = {
    book, source: (id, m) => source(st().person)(id, m),
    /** Bản sao file KPI đã điền tháng đang mở → { name, data, cells, links }; không có gì để điền hoặc chưa đọc file → null. */
    async build() {
      const b = book(), f = bookFile(); if (!b || !f) return null;
      const t = todo(b); if (!t.cells.length && !t.links.length) return null;
      await A.lib('zip');
      return { name: f.name, data: await S.fill(global.JSZip, await f.get(), b, t), cells: t.cells.length, links: t.links.length };
    },
    /** Số đang ghi trong file KPI cá nhân cho 1 KPI của tháng đang mở; null = trống hoặc chưa chọn file. */
    written: (id) => { const b = book(), r = b && b.rows.find((x) => x.core === id); return r ? r.th[st().month - 1] : null; },
    html() {
      const b = book(), m = st().month, T = 'T' + String(m).padStart(2, '0'), due = C.KPIS.filter((k) => C.isDue(k, m));
      const t = b ? todo(b) : null, ready = !!(b && bookFile()), n = t ? t.cells.length + t.links.length : 0;
      const share = /^https:\/\/[^/]+\/:[a-z]:\//i.test(st().link);
      const say = !b ? 'Chọn file KPI cá nhân (.xlsm) ở khung trên để trang điền sẵn số và link vào file.'
        : !n ? `File KPI cá nhân đã đủ số và link của ${T}, không còn ô nào để điền.`
          : `Sẽ điền ${t.cells.length} số${t.cells.length ? ` (KPI ${t.cells.map((c) => c.id).join(', ')})` : ''} và ${t.links.length} link. Ô đã có số thì giữ nguyên.`;
      return `<section class="panel"><div class="panel-h"><h2 class="grow">Đưa lên SharePoint</h2>
          <button class="btn primary" id="ksFill" type="button"${ready && n ? '' : ` disabled title="${!b ? 'Chọn file KPI cá nhân trước' : !n ? 'Không còn ô nào để điền' : 'Chọn lại file KPI cá nhân: trang không lưu file gốc'}"`}><i class="fa-solid fa-download" aria-hidden="true"></i> Tải file KPI đã điền ${T}</button></div>
        <div class="panel-b stack">
          <ol class="ks-steps"><li>Giải nén bộ minh chứng vào thư mục ${C.folderName(m)} của bạn.</li><li>Điền cột ${T}-TH và ${T}-MC: tải file KPI đã điền rồi đưa lên thay bản cũ, hoặc tự dán cột đã chép.</li></ol>
          <p class="slot-hint" id="ksSay" style="margin:0">${esc(say)}${b && n && !ready ? ' Chọn lại file KPI cá nhân để tải.' : ''}${ready && n ? ' Hãy chắc đây là bản mới nhất trên SharePoint, vì bản tải lên sẽ thay bản cũ.' : ''}</p>
          <label class="field"><span>Địa chỉ thư mục minh chứng (chép từ thanh địa chỉ khi đang mở thư mục)</span><input class="inp" id="khLink" type="url" placeholder="https://" value="${esc(st().link)}"></label>
          ${share ? '<p class="kh-hint">Đây là link chia sẻ nên trang không suy ra link từng file được. Hãy mở thư mục rồi chép địa chỉ trên thanh trình duyệt.</p>' : ''}
          <details class="ks-links"${due.some((k) => yr().links[k.id + '-' + m]) ? ' open' : ''}><summary>Link minh chứng từng KPI tháng ${m}</summary>
            ${due.map((k) => { const l = linkOf(k.id); return `<div class="ks-link"><label for="ksL${k.id}">KPI ${k.id}</label><input class="inp" id="ksL${k.id}" data-link="${k.id}" type="url" value="${esc(l.typed ? l.url : '')}" placeholder="${esc(l.url ? 'Tự lấy từ thư mục: KPI_' + k.id + '.xlsx' : 'Dán link nếu có')}">${l.url ? `<a class="btn sm" href="${esc(l.url)}" target="_blank" rel="noopener">Mở thử</a>` : ''}</div>`; }).join('')}
          </details></div></section>`;
    },
    wire(root) {
      const q = (x) => root.querySelector(x), https = (v) => /^https:\/\/\S+$/i.test(v);
      q('#khLink').onchange = (e) => { const v = e.target.value.trim(); if (v && !https(v)) { toast('Địa chỉ phải bắt đầu bằng https://'); return; } st().link = v; save(); renderLater(); };
      root.querySelectorAll('[data-link]').forEach((i) => {
        i.onchange = () => {
          const key = i.dataset.link + '-' + st().month, v = i.value.trim();
          if (!v) delete yr().links[key]; else if (https(v)) yr().links[key] = v; else { toast('Link phải bắt đầu bằng https://'); return; }
          save(); renderLater();
        };
      });
      q('#ksFill').onclick = async (e) => {
        const btn = e.currentTarget; btn.disabled = true;
        try {
          const out = await A.share.build();
          if (!out) { toast('Không còn ô nào để điền.'); return; }
          download(out.data, out.name, /\.xlsm$/i.test(out.name) ? XLSM : XLSX);
          toast(`Đã điền ${out.cells} số và ${out.links} link vào bản sao. File gốc không đổi.`);
        } catch (err) { console.warn('[KPI Hub]', err); toast(err.message || 'Không điền được file.'); } finally { btn.disabled = false; }
      };
    },
  };

  // ============================================================
  // PHÒNG DỰ ÁN: điểm nhiều người
  // ============================================================
  A.staffPanel = () => {
    const list = Object.values(yr().books).map((b) => Object.assign({}, b, { name: A.fullName(b.name) })).sort((a, b) => a.name.localeCompare(b.name, 'vi')), m = st().month;
    if (list.length < 2) return '';
    return `<section class="panel"><div class="panel-h"><h2 class="grow">Điểm KPI cá nhân</h2><span class="muted sm-t">${list.length} file .xlsm đã đọc</span></div>
      <div class="tw"><table class="t"><thead><tr><th>Họ và tên</th><th class="n">Điểm T${m}</th><th class="n">Năm, hiện có</th><th class="n">Năm, nếu phần còn lại đạt chỉ tiêu</th><th class="n">Ô cần soát tới T${m}</th></tr></thead><tbody>
      ${list.map((b) => { const bad = S.audit(b, m, source(b.name)).length; return `<tr><td>${esc(b.name)}</td><td class="n">${S.monthsDone(b).includes(m) ? n1(S.month(b, m).score) : '–'}</td><td class="n">${n1(S.year(b).score)}</td><td class="n">${n1(S.year(b, (r) => r.target).score)}</td><td class="n">${bad ? `<span class="tag warn">${bad}</span>` : '0'}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  };
})(window);
