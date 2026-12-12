/* ============================================================
   js/kpi-hub/forms-core.js — LOGIC THUẦN của "Biểu mẫu" trong KPI Hub: mẫu đơn dạng chữ có ô {{tên_ô}},
   dựng file Word (chuỗi XML) và điền vào mẫu Word có sẵn. Không DOM, không mạng.
   Cú pháp mẫu:  "# " tiêu đề giữa, đậm · "## " đề mục đậm · "> " canh phải, nghiêng · "|| A | B" hai cột ký tên · còn lại: đoạn văn.
   Đơn nghỉ phép và Phiếu công tác có mẫu riêng của công ty ở Lịch giảng dạy, không làm lại ở đây.
   ============================================================ */
(function (global) {
  'use strict';

  const HEAD = 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc'.split('\n').map((x) => '# ' + x).join('\n');
  const FOOT = (left) => `\n> {{noi_lap}}, {{hom_nay}}\n|| ${left} | Người lập`;
  const TEMPLATES = [
    { id: 'cai-tien', name: 'Đề xuất giải pháp cải tiến', hint: 'Dùng làm căn cứ cho KPI 7',
      body: `${HEAD}\n\n# ĐỀ XUẤT GIẢI PHÁP CẢI TIẾN\n\nKính gửi: {{nguoi_nhan}}\nTôi tên là: {{ho_ten}}. Chức vụ: {{chuc_vu}}. Bộ phận: {{bo_phan}}.\n## 1. Tên giải pháp\n{{ten_giai_phap}}\n## 2. Hiện trạng và vấn đề\n{{hien_trang*}}\n## 3. Nội dung đề xuất\n{{noi_dung*}}\n## 4. Hiệu quả dự kiến\n{{hieu_qua*}}\n## 5. Thời gian thực hiện\nTừ ngày {{ngay_bat_dau}} đến ngày {{ngay_ket_thuc}}.\nKính mong được xem xét và phê duyệt.${FOOT('Người phê duyệt')}` },
    { id: 'doi-tiet', name: 'Đơn xin đổi tiết, nhờ dạy thay', hint: 'Gửi điều phối trước buổi dạy',
      body: `${HEAD}\n\n# ĐƠN XIN ĐỔI TIẾT, NHỜ DẠY THAY\n\nKính gửi: {{nguoi_nhan}}\nTôi tên là: {{ho_ten}}. Bộ phận: {{bo_phan}}. Số điện thoại: {{so_dien_thoai}}.\nTôi xin đổi tiết hoặc nhờ dạy thay như sau:\n- Trường: {{truong}}\n- Lớp: {{lop}}. Tiết: {{tiet}}. Ngày dạy: {{ngay_day}}\n- Giáo viên dạy thay: {{nguoi_day_thay}}\n- Ngày dạy bù (nếu có): {{ngay_day_bu}}\n- Bài dạy và tài liệu bàn giao: {{noi_dung_ban_giao*}}\nLý do: {{ly_do*}}\nTôi cam kết bàn giao đầy đủ nội dung để lớp học không bị gián đoạn.${FOOT('Điều phối xác nhận')}` },
    { id: 'ban-giao', name: 'Biên bản bàn giao tài liệu giảng dạy', hint: 'Dùng làm minh chứng cho KPI 8',
      body: `${HEAD}\n\n# BIÊN BẢN BÀN GIAO TÀI LIỆU GIẢNG DẠY\n\nNgày bàn giao: {{ngay_ban_giao}}. Hạn yêu cầu: {{ngay_yeu_cau}}.\nBên giao: {{ho_ten}}. Bộ phận: {{bo_phan}}.\nBên nhận: {{nguoi_nhan}}\n## Danh mục tài liệu\n{{danh_muc_tai_lieu*}}\n## Nơi lưu trữ\n{{noi_luu_tru}}\n## Ghi chú\n{{ghi_chu*}}\nHai bên thống nhất nội dung bàn giao như trên.${FOOT('Bên nhận')}` },
    { id: 'phong-may', name: 'Phiếu báo sự cố phòng máy', hint: 'Gửi nhà trường hoặc bộ phận kỹ thuật',
      body: `# PHIẾU BÁO SỰ CỐ PHÒNG MÁY\n\nKính gửi: {{nguoi_nhan}}\nNgười báo: {{ho_ten}}. Số điện thoại: {{so_dien_thoai}}.\nTrường: {{truong}}. Phòng: {{phong}}. Ngày phát hiện: {{ngay_phat_hien}}.\n## Máy hoặc thiết bị gặp sự cố\n{{thiet_bi*}}\n## Mô tả\n{{mo_ta*}}\n## Ảnh hưởng tới tiết dạy\n{{anh_huong*}}\nĐề nghị hỗ trợ trước ngày {{ngay_can_xong}}.${FOOT('Người tiếp nhận')}` },
    { id: 'thiet-bi', name: 'Giấy đề nghị mượn thiết bị', hint: 'Máy chiếu, tai nghe, bộ phát Wi-Fi…',
      body: `${HEAD}\n\n# GIẤY ĐỀ NGHỊ MƯỢN THIẾT BỊ\n\nKính gửi: {{nguoi_nhan}}\nTôi tên là: {{ho_ten}}. Bộ phận: {{bo_phan}}.\nTôi đề nghị được mượn thiết bị sau:\n{{thiet_bi*}}\nMục đích: {{muc_dich*}}\nThời gian mượn: từ ngày {{ngay_muon}} đến ngày {{ngay_tra}}.\nTôi chịu trách nhiệm bảo quản và hoàn trả đúng hạn.${FOOT('Người duyệt')}` },
  ];
  const LABELS = {
    ho_ten: 'Họ và tên', chuc_vu: 'Chức vụ', bo_phan: 'Bộ phận', so_dien_thoai: 'Số điện thoại', noi_lap: 'Nơi lập', hom_nay: 'Ngày lập', nguoi_nhan: 'Người nhận', truong: 'Trường', lop: 'Lớp', tiet: 'Tiết', phong: 'Phòng',
    ten_giai_phap: 'Tên giải pháp', hien_trang: 'Hiện trạng và vấn đề', noi_dung: 'Nội dung đề xuất', hieu_qua: 'Hiệu quả dự kiến', ngay_bat_dau: 'Ngày bắt đầu', ngay_ket_thuc: 'Ngày kết thúc', ngay_day: 'Ngày dạy', nguoi_day_thay: 'Giáo viên dạy thay',
    ngay_day_bu: 'Ngày dạy bù', noi_dung_ban_giao: 'Bài dạy và tài liệu bàn giao', ly_do: 'Lý do', ngay_ban_giao: 'Ngày bàn giao', ngay_yeu_cau: 'Hạn yêu cầu', danh_muc_tai_lieu: 'Danh mục tài liệu', noi_luu_tru: 'Nơi lưu trữ', ghi_chu: 'Ghi chú',
    ngay_phat_hien: 'Ngày phát hiện', thiet_bi: 'Thiết bị', mo_ta: 'Mô tả', anh_huong: 'Ảnh hưởng tới tiết dạy', ngay_can_xong: 'Cần xong trước ngày', muc_dich: 'Mục đích', ngay_muon: 'Ngày mượn', ngay_tra: 'Ngày trả',
  };
  /** Ô điền 1 lần, tự nhớ cho mọi đơn sau. */
  const PROFILE = ['ho_ten', 'chuc_vu', 'bo_phan', 'so_dien_thoai', 'noi_lap'];

  const FIELD = /\{\{\s*([^{}*]+?)\s*(\*?)\s*\}\}/g;
  const keyOf = (s) => String(s).trim();
  /** Danh sách ô trong mẫu: [{ key, label, type: 'text'|'date'|'long' }] theo thứ tự xuất hiện, không trùng. */
  function fields(text) {
    const seen = new Map();
    String(text || '').replace(FIELD, (_, k, star) => {
      const key = keyOf(k);
      if (!seen.has(key)) seen.set(key, { key, label: LABELS[key] || key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), type: star ? 'long' : /^ng[aà]y[_ ]/i.test(key) ? 'date' : 'text' });
      return '';
    });
    return [...seen.values()];
  }
  function today(d) { const p = (n) => String(n).padStart(2, '0'); return `ngày ${p(d.getDate())} tháng ${p(d.getMonth() + 1)} năm ${d.getFullYear()}`; }
  const show = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v == null ? '' : v); };
  const BLANK = '....................';
  const fill = (text, values) => String(text).replace(FIELD, (_, k) => show(values[keyOf(k)]) || BLANK);

  /** Chữ đã điền → khối: { kind: 'title'|'head'|'right'|'sign'|'p'|'gap'|'table', text, cells, rows } */
  function blocks(text) {
    return String(text).split('\n').map((l) => {
      if (!l.trim()) return { kind: 'gap' };
      if (l.startsWith('## ')) return { kind: 'head', text: l.slice(3) };
      if (l.startsWith('# ')) return { kind: 'title', text: l.slice(2) };
      if (l.startsWith('> ')) return { kind: 'right', text: l.slice(2) };
      if (l.startsWith('|| ')) return { kind: 'sign', cells: l.slice(3).split('|').map((x) => x.trim()) };
      return { kind: 'p', text: l };
    });
  }

  const x = (s) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const runText = (t) => x(t).split('\n').join('</w:t><w:br/><w:t xml:space="preserve">');
  const run = (t, b, i) => `<w:r><w:rPr>${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}</w:rPr><w:t xml:space="preserve">${runText(t)}</w:t></w:r>`;
  const para = (inner, jc, after) => `<w:p><w:pPr><w:spacing w:after="${after == null ? 100 : after}" w:line="300" w:lineRule="auto"/>${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr>${inner}</w:p>`;
  function table(rows, border, widths) {
    const n = Math.max(...rows.map((r) => r.length)), W = 9350;
    const ws = widths || Array.from({ length: n }, () => Math.floor(W / n));
    const b = border ? 'single' : 'nil';
    const edges = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((e) => `<w:${e} w:val="${b}" w:sz="4" w:space="0" w:color="808080"/>`).join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${edges}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${
      rows.map((r, ri) => `<w:tr>${ws.map((w, i) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${para(run(r[i] == null ? '' : r[i], border ? ri === 0 : true), border ? '' : 'center', border ? 40 : 1400)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
  }
  /** Khối → nội dung word/document.xml */
  function documentXml(list) {
    const body = list.map((b) => {
      if (b.kind === 'title') return para(run(b.text, true), 'center');
      if (b.kind === 'head') return para(run(b.text, true));
      if (b.kind === 'right') return para(run(b.text, false, true), 'right');
      if (b.kind === 'sign') return table([b.cells], false);
      if (b.kind === 'table') return table(b.rows, true, b.widths) + para('');
      if (b.kind === 'gap') return para('', '', 0);
      return para(run(b.text), 'both');
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}${/<\/w:tbl>$/.test(body) ? para('') : ''}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  }
  /** Các file trong gói .docx (đường dẫn → nội dung). */
  function docxParts(list) {
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/', M = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', D = 'document';
    return {
      '[Content_Types].xml': `${H}<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/${D}.xml" ContentType="${M}${D}.main+xml"/><Override PartName="/word/styles.xml" ContentType="${M}styles+xml"/></Types>`,
      '_rels/.rels': `${H}<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/${D}.xml"/></Relationships>`,
      [`word/_rels/${D}.xml.rels`]: `${H}<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
      'word/styles.xml': `${H}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`,
      [`word/${D}.xml`]: documentXml(list),
    };
  }
  /** Khối → HTML để xem trước và in/lưu PDF. */
  function toHtml(list) {
    const br = (t) => x(t).replace(/\n/g, '<br>');
    return list.map((b) => {
      if (b.kind === 'title') return `<p class="c"><b>${br(b.text)}</b></p>`;
      if (b.kind === 'head') return `<p><b>${br(b.text)}</b></p>`;
      if (b.kind === 'right') return `<p class="r"><i>${br(b.text)}</i></p>`;
      if (b.kind === 'sign') return `<table class="sign"><tr>${b.cells.map((c) => `<td><b>${br(c)}</b></td>`).join('')}</tr></table>`;
      if (b.kind === 'table') return `<table class="grid">${b.rows.map((r, i) => `<tr>${r.map((c) => (i ? `<td>${br(c)}</td>` : `<th>${br(c)}</th>`)).join('')}</tr>`).join('')}</table>`;
      if (b.kind === 'gap') return '<p class="gap"></p>';
      return `<p>${br(b.text)}</p>`;
    }).join('');
  }

  // ── Điền mẫu Word có sẵn ──
  const unx = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const T = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  const PARA = /<w:p(?:\s[^>]*)?>(?:(?!<w:p[\s>])[\s\S])*?<\/w:p>/g;
  /** Chữ của từng đoạn trong word/*.xml (Word hay cắt 1 ô {{…}} thành nhiều mẩu chữ). */
  function xmlText(xml) { return (xml.match(PARA) || []).map((p) => [...p.matchAll(T)].map((m) => unx(m[1])).join('')).join('\n'); }
  /** Thay {{ô}} trong XML của Word, giữ nguyên định dạng của mẩu chữ đầu tiên. */
  function fillXml(xml, values) {
    return xml.replace(PARA, (p) => {
      const parts = [...p.matchAll(T)].map((m) => unx(m[1]));
      const full = parts.join('');
      FIELD.lastIndex = 0;
      if (!FIELD.test(full)) { FIELD.lastIndex = 0; return p; }
      FIELD.lastIndex = 0;
      const out = parts.map(() => ''), start = []; let n = 0;
      parts.forEach((t) => { start.push(n); n += t.length; });
      const partAt = (i) => { let k = 0; while (k + 1 < start.length && start[k + 1] <= i) k++; return k; };
      const copy = (a, b) => { for (let i = a; i < b; i++) out[partAt(i)] += full[i]; };
      let at = 0;
      for (const m of full.matchAll(FIELD)) { copy(at, m.index); out[partAt(m.index)] += show(values[keyOf(m[1])]) || BLANK; at = m.index + m[0].length; }
      copy(at, full.length);
      let k = 0;
      return p.replace(T, () => `<w:t xml:space="preserve">${runText(out[k++])}</w:t>`);
    });
  }

  const api = { TEMPLATES, PROFILE, LABELS, fields, fill, today, show, blocks, documentXml, docxParts, toHtml, xmlText, fillXml };
  global.EduFormsCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
