/* ============================================================
   js/export/teaching-schedule-cong-tac-pdf.js
   Xuất "PHIẾU CÔNG TÁC" (mẫu Word gốc: On_Tap_MOS/Phieu cong tac.doc) ra
   PDF, TỰ ĐỘNG điền theo đúng Lịch tuần (teaching_schedule) của 1 giáo
   viên — có thể GỘP NHIỀU TUẦN liên tiếp vào CHUNG 1 phiếu (vd "tuần vừa
   rồi" + "các ngày còn lại của tháng" cần đi công tác 1 đợt, xem
   weekEntries ở drawOnePage()/exportOne()/exportMany() — trước đây phải
   xuất riêng từng tuần rồi tự ghép 2 phiếu, khá lòng vòng) — thay vì phải
   mở file Word gõ tay từng tuần:
     - Logo IIG + tiêu đề       ← lấy đúng ảnh logo nhúng trong file Word
       gốc (xuất thử file gốc ra PDF rồi trích ảnh, xem LOGO_B64 bên dưới).
     - Họ và tên nhân viên  ← tên giáo viên.
     - Bộ phận              ← cố định "Dự Án HCM" (đúng mẫu gốc — team này
                              chỉ có 1 bộ phận, không cần chọn).
     - Tên khách hàng cần gặp ← các "Địa điểm/tên trường" (field `location`
       của Sáng/Chiều, mọi Thứ trong tuần) — GỘP TRÙNG (1 trường có thể
       dạy nhiều buổi/nhiều ngày trong tuần, chỉ liệt kê 1 lần), giữ đúng
       thứ tự xuất hiện đầu tiên (Thứ2 → Thứ7, Sáng → Chiều).
     - Thời gian            ← ĐƠN GIẢN, 1 dòng/NGÀY thật sự có dạy (không
       tách theo buổi Sáng/Chiều/loại hình/trường — chỉ
       cần gọn đúng mẫu giấy gốc): "Từ 08:00 đến 17:30, ngày {d} tháng {m}
       năm {y}" — khung giờ hành chính CỐ ĐỊNH (WORKDAY_START/END), CHỈ
       ngày là đổi theo Lịch tuần thật, không tính theo giờ tiết cụ thể
       (từng thử, ra giờ lẻ tẻ khác nhau mỗi ngày — không cần thiết).
     - Mục đích             ← CỐ ĐỊNH "Giảng dạy IC3" (hằng số PURPOSE,
       đúng nguyên văn file .doc gốc) — bản trước từng cho người dùng CHỌN
       giữa Giảng dạy/Ôn Thi qua modal, nhưng bỏ hẳn
       lựa chọn này, không hỏi gì thêm khi xuất nữa.
     - Chữ ký người đi công tác ← tên giáo viên (chữ in, không phải chữ ký
       tay thật — vẫn cần ký tay/đóng dấu sau khi in như quy trình cũ).
     - Ngày...tháng...năm   ← NGÀY XUẤT FILE (thời điểm bấm nút), không
       phải ngày đầu tuần lịch — đúng yêu cầu "chọn theo thời điểm xuất".

   FONT/CỠ CHỮ khớp ĐÚNG file Word gốc (trích bằng cách mở file .doc qua
   Word COM và đọc Range.Font.Name/Size của từng đoạn — xem lịch sử trò
   chuyện): toàn bộ nội dung Times New Roman 13, riêng tiêu đề "PHIẾU CÔNG
   TÁC" 14 Đậm, 2 dòng chú thích chữ ký ("Chữ ký người đi công tác"/"Xác
   nhận của Trưởng bộ phận") 13 Đậm, dòng ngày ký 13 Nghiêng.
   KHÔNG dùng thẳng font "Times New Roman" của Microsoft (độc quyền, không
   được phép đóng gói phân phối lại trong mã nguồn ứng dụng) — dùng "Tinos"
   (Google Fonts, SIL Open Font License 1.1), bản THAY THẾ MIỄN PHÍ tương
   thích số đo với Times New Roman, xem js/vendor/tinos-vietnamese-jspdf.js.

   Dùng lại đúng jsPDF đã nạp sẵn cho js/export/teaching-schedule-pdf.js —
   không thêm thư viện mới.
   Nạp SAU: js/vendor/jspdf.umd.min.js, js/vendor/tinos-vietnamese-jspdf.js.
   ============================================================ */
(function (global) {
  'use strict';

  const BRAND = [79, 107, 255]; // #4f6bff — khớp --purple trong css/theme.css
  const TEAL = [14, 148, 136]; // cùng tông với dải màu 2 tông của Thời Khoá Biểu PDF
  const GRAY = [110, 110, 120];
  const MARGIN = 56;
  const DEPARTMENT = 'Dự Án HCM'; // cố định theo đúng mẫu Word gốc
  const FONT = 'Tinos';
  const BODY_SIZE = 13; // khớp Font.Size=13 của toàn bộ nội dung trong file .doc gốc
  const TITLE_SIZE = 14; // khớp Font.Size=14 của dòng "PHIẾU CÔNG TÁC" trong file .doc gốc

  // Khung giờ công tác CỐ ĐỊNH cho mọi ngày có dạy — ban đầu thử tính "Từ
  // ... đến ..." theo ĐÚNG giờ tiết thật của từng giáo viên (khung giờ
  // tiết ở tab "TKB lớp"), nhưng ra giờ lẻ tẻ khác nhau mỗi ngày (vd
  // "09:20 đến 09:55" nếu hôm đó chỉ dạy 1 tiết giữa buổi) — người dùng
  // phản hồi phiếu công tác chỉ cần 1 khung giờ hành chính CHUẨN, THỐNG
  // NHẤT mọi ngày, không cần khớp chính xác từng tiết. Cố định luôn
  // 08:00–17:30 (giờ hành chính chuẩn), không đọc từ periodTimes nữa.
  const WORKDAY_START = '08:00';
  const WORKDAY_END = '17:30';

  // "Mục đích" KHÔNG còn cho chọn nữa (bản trước có modal chọn Giảng dạy/
  // Ôn Thi — bỏ hẳn lựa chọn, luôn cố định đúng câu
  // chữ trong file .doc gốc "Mục đích : Giảng dạy IC3").
  const PURPOSE = 'Giảng dạy IC3';

  // Logo IIG — dùng chung window.EduIigLogo (xem js/export/iig-logo.js,
  // nạp TRƯỚC file này) thay vì tự nhúng lại chuỗi base64 ở đây.
  const LOGO_B64 = global.EduIigLogo.base64;
  const LOGO_ASPECT = global.EduIigLogo.aspect;

  /** Bỏ dấu tiếng Việt (NFD, lọc khối combining marks) — dùng cho tên file
   * tải về, KHÔNG dùng cho nội dung hiển thị trong PDF (PDF vẫn in có dấu
   * nhờ font Tinos). */
  function stripDiacritics(s) {
    let out = '';
    for (const ch of String(s).normalize('NFD')) {
      const code = ch.codePointAt(0);
      if (code < 0x0300 || code > 0x036f) out += ch;
    }
    return out;
  }
  function slugName(s) {
    return stripDiacritics(s || '')
      .replace(/đ/gi, 'd')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Giao_Vien';
  }

  /** Gộp mọi khoảng trắng LIÊN TIẾP (kể cả xuống dòng \n/\r lỡ dính trong
   * dữ liệu gõ tay) về đúng 1 dấu cách — bắt buộc phải qua hàm này trước
   * khi đưa TÊN GIÁO VIÊN vào PDF: jsPDF tự tách dòng theo ký tự "\n" y hệt
   * xuống dòng thật, nên nếu field `name` lỡ có 1 dấu xuống dòng (gõ nhầm/
   * dán từ Excel) thì tên sẽ bị RỚT DÒNG giữa chừng dù đủ chỗ hiển thị
   * trên 1 hàng. */
  function oneLine(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  /** Danh sách "Địa điểm/tên trường" đã dạy trong CẢ KỲ xuất (1 hoặc nhiều
   * tuần gộp lại, xem weekEntries ở drawOnePage()) — gộp trùng CẢ GIỮA CÁC
   * TUẦN (không phải chỉ trong 1 tuần), giữ đúng thứ tự xuất hiện đầu tiên
   * (tuần theo weekKey tăng dần, trong 1 tuần thì Thứ2→7, Sáng→Chiều). */
  function collectSchools(weekEntries, M) {
    const seen = new Set();
    const out = [];
    weekEntries.forEach(({ days }) => {
      M.WEEKDAYS.forEach((d) => {
        const day = (days && days[String(d)]) || M.emptyDay();
        M.SESSIONS.forEach((s) => {
          // Buổi dạy Ở 2 TRƯỜNG ("Trường A + Trường B") phải tách ra để liệt
          // kê ĐỦ CẢ 2 trường trong công văn công tác, không được coi cả cụm
          // ghép là 1 "địa điểm" duy nhất (xem M.splitLocations()).
          M.splitLocations(day[s] && day[s].location).forEach((raw) => {
            const loc = oneLine(raw);
            if (loc && !seen.has(loc)) { seen.add(loc); out.push(loc); }
          });
        });
      });
    });
    return out;
  }

  /** Ngày dương lịch cụ thể (Date) của 1 Thứ trong tuần — suy từ weekKey
   * (Thứ 2 đầu tuần, "YYYY-MM-DD") + số Thứ (2..7, Thứ2 lệch 0 ngày, Thứ7
   * lệch 5 ngày) — xem js/models/teaching-schedule.model.js (WEEKDAYS/
   * weekKey). Trả về null nếu thiếu weekKey (không chặn xuất PDF, chỉ bớt
   * 1 chi tiết + không sắp xếp được dòng đó theo ngày thật). */
  function dateObjForWeekday(weekKey, weekdayNum) {
    if (!weekKey) return null;
    const monday = new Date(`${weekKey}T00:00:00`);
    if (Number.isNaN(monday.getTime())) return null;
    const d = new Date(monday);
    d.setDate(monday.getDate() + (weekdayNum - 2));
    return d;
  }
  function formatVnDate(d) {
    return `ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
  }

  /** Danh sách NGÀY thật sự có dạy (bất kỳ tiết nào ở Sáng hoặc Chiều có mã
   * lớp/tích chọn) TRÊN CẢ KỲ xuất (weekEntries có thể gộp NHIỀU tuần liên
   * tiếp — vd "tuần vừa rồi + các ngày còn lại của tháng" xuất chung 1
   * phiếu thay vì phải xuất 2 lần), sắp theo ĐÚNG thứ tự ngày thật (không
   * theo thứ tự weekEntries được truyền vào, phòng khi gọi lệch tuần).
   * Dùng chung cho cả collectTimeLines() (in từng dòng) và drawOnePage()
   * (suy khoảng ngày đầu-cuối để ghi thêm vào "Mục đích" khi phiếu gộp
   * nhiều hơn 1 tuần — xem đó). */
  function collectTaughtDays(weekEntries, M) {
    const items = [];
    weekEntries.forEach(({ days, weekKey }) => {
      M.WEEKDAYS.forEach((d) => {
        const day = (days && days[String(d)]) || M.emptyDay();
        // Buổi Soạn bài / Nghỉ phép / Nghỉ lễ… không phải ngày đi công tác dù còn sót mã lớp (dữ liệu trước 12/2026).
        const hasTaughtPeriod = M.SESSIONS.some((s) => day[s] && !(M.isNonTeachingType && M.isNonTeachingType(day[s].type)) && (day[s].periods || []).some((p) => !!p));
        if (!hasTaughtPeriod) return;
        const date = dateObjForWeekday(weekKey, d);
        items.push({ date, weekdayNum: d, sortKey: date ? date.getTime() : Infinity });
      });
    });
    items.sort((a, b) => a.sortKey - b.sortKey);
    return items;
  }

  /** Danh sách dòng "Thời gian" — ĐƠN GIẢN, 1 dòng/NGÀY thật sự có dạy:
   * "Từ 08:00 đến 17:30, ngày {d} tháng {m} năm {y}" — khung giờ hành
   * chính CỐ ĐỊNH (WORKDAY_START/END), KHÔNG tính theo giờ tiết thật (từng
   * ra giờ lẻ tẻ khác nhau mỗi ngày, không cần thiết cho phiếu công tác).
   * @param {Array<{date: ?Date, weekdayNum: number}>} taughtDays Xem collectTaughtDays() */
  function collectTimeLines(taughtDays) {
    return taughtDays.map(({ date, weekdayNum }) => (
      `Từ ${WORKDAY_START} đến ${WORKDAY_END}, ${date ? formatVnDate(date) : `Thứ ${weekdayNum}`}`
    ));
  }

  /** "Nhãn: giá trị" trên ĐÚNG 1 hàng — value đã qua oneLine() ở nơi gọi
   * nên chắc chắn không tự rớt dòng giữa chừng; nếu value quá dài mới bọc
   * (splitTextToSize), nhưng KHÔNG BAO GIỜ xảy ra với các field ngắn như
   * họ tên/bộ phận/mục đích ở khổ A4 hiện tại. */
  function drawLabelValue(doc, label, value, x, y, maxWidth) {
    doc.setFont(FONT, 'normal');
    const lines = doc.splitTextToSize(label + value, maxWidth);
    doc.text(lines, x, y);
    return lines.length;
  }

  /** Vẽ 1 khối danh sách (numbered hoặc bullet "-"), tự xuống dòng theo bề
   * rộng in được, trả về Y ngay dưới khối vừa vẽ. */
  function drawList(doc, items, { x, y, maxWidth, lineHeight, marker }) {
    doc.setFont(FONT, 'normal');
    doc.setFontSize(BODY_SIZE);
    let curY = y;
    items.forEach((item, i) => {
      const bullet = typeof marker === 'function' ? marker(i) : marker;
      const bulletWidth = doc.getTextWidth(bullet);
      const lines = doc.splitTextToSize(item, maxWidth - bulletWidth - 4);
      doc.text(bullet, x, curY);
      doc.text(lines, x + bulletWidth + 4, curY);
      curY += lines.length * lineHeight;
    });
    return curY;
  }

  /** Trên điện thoại/tablet (dò bằng "pointer: coarse", không phải bề
   * rộng màn hình — tablet màn rộng vẫn dùng chạm), doc.save() KHÔNG lỗi
   * nhưng hành vi khác desktop: Safari iOS/iPadOS thường MỞ THẲNG PDF
   * trong tab mới thay vì tự tải xuống (cách Safari xử lý MỌI PDF trên
   * web, không riêng app này) — hiện gợi ý 1 lần/thiết bị (nhớ qua
   * localStorage) để người dùng không tưởng "bấm không có tác dụng". Lỗi
   * đọc localStorage (chế độ ẩn danh chặn) chỉ bỏ gợi ý, KHÔNG chặn xuất
   * PDF thật sự — xem cùng cơ chế trong js/export/teaching-schedule-pdf.js. */
  function maybeShowMobileSaveHint() {
    try {
      if (!(global.matchMedia && global.matchMedia('(pointer: coarse)').matches)) return;
      if (global.localStorage.getItem('eduPdfMobileHintShown')) return;
      global.localStorage.setItem('eduPdfMobileHintShown', '1');
    } catch (err) { return; }
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = 'Trên điện thoại/tablet, PDF thường mở ngay trong tab mới — bấm biểu tượng Chia sẻ rồi chọn "Lưu vào Files/Tải xuống" để lưu lại máy.';
    el.classList.add('show');
    clearTimeout(el._mobileHintT);
    el._mobileHintT = setTimeout(() => el.classList.remove('show'), 5200);
  }

  function ensureLibsLoaded() {
    if (typeof global.jspdf === 'undefined') {
      const el = document.getElementById('toast');
      if (el) {
        el.textContent = 'Không tải được thư viện PDF (jsPDF). Kiểm tra kết nối mạng rồi thử lại.';
        el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), 2800);
      }
      return false;
    }
    return true;
  }

  /** Vẽ 1 trang "Phiếu công tác" cho ĐÚNG 1 giáo viên, GỘP CHUNG mọi tuần
   * trong `weekEntries` vào `doc` đã có sẵn (dùng chung cho cả exportOne —
   * 1 trang duy nhất — và exportMany — nhiều trang, mỗi giáo viên 1 trang,
   * gọi addPage() trước khi vẽ nếu không phải trang đầu). weekEntries gộp
   * NHIỀU tuần cho phép xuất 1 phiếu DUY NHẤT cho cả kỳ dài hơn 1 tuần (vd
   * "tuần vừa rồi" + "các ngày còn lại của tháng" cần đi công tác chung 1
   * đợt) — thay vì phải bấm xuất riêng từng tuần rồi tự ghép/nộp 2 phiếu.
   * Tách riêng khỏi việc tạo jsPDF/lưu file để exportMany có thể gộp NHIỀU
   * giáo viên vào 1 file PDF DUY NHẤT thay vì tải về từng file lẻ (giống
   * hệt cách js/export/teaching-schedule-pdf.js đã làm với "Xuất PDF
   * tất cả" của Lịch tuần).
   * @param {{name:string, code?:string, id?:string}} teacher
   * @param {Array<{weekKey:string, days:Object}>} weekEntries Danh sách 1
   *   hoặc nhiều tuần cần gộp — mỗi phần tử là `days` của teaching_schedule
   *   (Lịch tuần) kèm `weekKey` (Thứ 2 đầu tuần "YYYY-MM-DD", dùng suy ra
   *   NGÀY DƯƠNG LỊCH CỤ THỂ của từng buổi trong mục "Thời gian" — có thể
   *   bỏ trống nếu không có, chỉ mất chi tiết ngày, KHÔNG chặn xuất PDF).
   * @param {Object} M      window.EduModels.TeachingSchedule
   */
  function drawOnePage(doc, teacher, weekEntries, M) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const contentWidth = pageWidth - MARGIN * 2;
    const teacherName = oneLine(teacher.name) || '(chưa rõ tên)';

    // Dải màu 2 tông ở mép trên — cùng ngôn ngữ thị giác với Thời Khoá
    // Biểu PDF (xem js/export/teaching-timetable-pdf.js). CHỈ đổi dải màu
    // trang trí này — toàn bộ nội dung bên dưới (tiêu đề/nhãn/giá trị/chữ
    // ký) giữ NGUYÊN khớp đúng mẫu "Phiếu công tác" .doc gốc, không đụng
    // vào để không phá fidelity với văn bản hành chính thật dùng để ký/nộp.
    doc.setFillColor(...BRAND);
    doc.rect(0, 0, pageWidth * 0.65, 5, 'F');
    doc.setFillColor(...TEAL);
    doc.rect(pageWidth * 0.65, 0, pageWidth * 0.35, 5, 'F');

    // Logo IIG — cùng cỡ tỉ lệ với file gốc, đặt lề trái ngay dưới dải màu
    // thương hiệu; tiêu đề canh giữa CẢ TRANG (không chỉ phần còn lại sau
    // logo) để giữ đúng cảm giác cân đối như bản Word gốc.
    const logoW = 64;
    const logoH = logoW * LOGO_ASPECT;
    const logoY = 16;
    doc.addImage(LOGO_B64, 'PNG', MARGIN, logoY, logoW, logoH);

    doc.setTextColor(20, 20, 30);
    doc.setFont(FONT, 'bold');
    doc.setFontSize(TITLE_SIZE);
    doc.text('PHIẾU CÔNG TÁC', pageWidth / 2, logoY + logoH / 2 + TITLE_SIZE / 3, { align: 'center' });

    let y = logoY + logoH + 30;
    doc.setTextColor(20, 20, 30);
    doc.setFontSize(BODY_SIZE);

    const lineH = 17; // khớp giãn dòng ~1.3× cỡ chữ 13 của file gốc

    let n = drawLabelValue(doc, 'Họ và tên nhân viên: ', teacherName, MARGIN, y, contentWidth);
    y += n * lineH + 4;

    n = drawLabelValue(doc, 'Bộ phận: ', DEPARTMENT, MARGIN, y, contentWidth);
    y += n * lineH + 8;

    doc.setFont(FONT, 'normal');
    doc.text('Tên khách hàng cần gặp:', MARGIN, y);
    y += lineH;
    const schools = collectSchools(weekEntries, M);
    if (schools.length) {
      y = drawList(doc, schools, {
        x: MARGIN + 14, y, maxWidth: contentWidth - 14, lineHeight: lineH,
        marker: (i) => `${i + 1}.`,
      });
    } else {
      doc.setTextColor(...GRAY);
      doc.text('(Chưa có lịch dạy trường nào trong kỳ này)', MARGIN + 14, y);
      doc.setTextColor(20, 20, 30);
      y += lineH;
    }
    y += 6;

    doc.setFont(FONT, 'normal');
    doc.setFontSize(BODY_SIZE);
    doc.text('Thời gian:', MARGIN, y);
    y += lineH;
    const taughtDays = collectTaughtDays(weekEntries, M);
    const timeLines = collectTimeLines(taughtDays);
    if (timeLines.length) {
      y = drawList(doc, timeLines, {
        x: MARGIN + 14, y, maxWidth: contentWidth - 14, lineHeight: lineH,
        marker: '-',
      });
    } else {
      doc.setTextColor(...GRAY);
      doc.text('(Chưa có tiết dạy nào trong kỳ này)', MARGIN + 14, y);
      doc.setTextColor(20, 20, 30);
      y += lineH;
    }
    y += 8;

    doc.setFontSize(BODY_SIZE);
    // GHI THÊM khoảng ngày công tác vào "Mục đích" khi phiếu GỘP NHIỀU TUẦN
    // (vd tuần vừa dạy xong + vài ngày còn lại dính qua tuần sau/tháng sau)
    // — cần thấy ngay khoảng ngày ở đây, không phải tự
    // dò lại từng dòng "Thời gian" mới biết phiếu này gộp từ ngày nào đến
    // ngày nào. CHỈ thêm khi thật sự gộp >1 tuần (weekEntries.length > 1)
    // — phiếu 1 tuần như cũ giữ nguyên "Mục đích: Giảng dạy IC3", không đổi.
    let purposeText = PURPOSE;
    if (weekEntries.length > 1 && taughtDays.length) {
      const first = taughtDays[0].date;
      const last = taughtDays[taughtDays.length - 1].date;
      if (first && last) {
        purposeText = `${PURPOSE} (từ ngày ${first.getDate()}/${first.getMonth() + 1} đến ngày ${last.getDate()}/${last.getMonth() + 1}/${last.getFullYear()})`;
      }
    }
    n = drawLabelValue(doc, 'Mục đích: ', purposeText, MARGIN, y, contentWidth);
    y += n * lineH + 30;

    // Ngày ký LẤY THEO THỜI ĐIỂM XUẤT FILE (không phải ngày đầu tuần lịch).
    const now = new Date();
    doc.setFont(FONT, 'italic');
    doc.setFontSize(BODY_SIZE);
    doc.text(
      `TP. Hồ Chí Minh, ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`,
      pageWidth - MARGIN, y, { align: 'right' },
    );
    y += 40;

    const colWidth = contentWidth / 2;
    doc.setFont(FONT, 'bold');
    doc.text('Chữ ký người đi công tác', MARGIN + colWidth / 2, y, { align: 'center' });
    doc.text('Xác nhận của Trưởng bộ phận', MARGIN + colWidth + colWidth / 2, y, { align: 'center' });

    y += 56; // chừa khoảng trống để ký tay thật sau khi in
    doc.setFont(FONT, 'normal');
    doc.text(teacherName, MARGIN + colWidth / 2, y, { align: 'center' });
  }

  /** Xuất "Phiếu công tác" cho ĐÚNG 1 giáo viên — 1 file PDF/1 trang, GỘP
   * CHUNG mọi tuần trong `weekEntries` vào cùng 1 phiếu (xem drawOnePage()).
   * @param {{name:string, code?:string, id?:string}} teacher
   * @param {Array<{weekKey:string, days:Object}>} weekEntries Xem drawOnePage()
   * @param {Object} M         window.EduModels.TeachingSchedule
   */
  function exportOne(teacher, weekEntries, M) {
    if (!ensureLibsLoaded()) return;
    maybeShowMobileSaveHint();
    const { jsPDF } = global.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
    drawOnePage(doc, teacher, weekEntries, M);
    const teacherName = oneLine(teacher.name);
    doc.save(`Phieu_Cong_Tac_${slugName(teacherName || teacher.code || teacher.id)}.pdf`);
  }

  /** Xuất "Phiếu công tác" của NHIỀU giáo viên (mỗi người có thể gộp
   * NHIỀU tuần riêng, xem weekEntries) thành 1 file PDF DUY NHẤT, mỗi giáo
   * viên 1 trang — nút "Xuất PDF tất cả" trên thanh công cụ (chỉ admin),
   * song song với "Xuất PDF tất cả" của Lịch tuần đã có sẵn.
   * @param {Array<{teacher, weekEntries}>} list Danh sách GV/dữ liệu kỳ đang hiển thị
   * @param {Object} M
   * @param {string} [fileSuffix] Hậu tố tên file (thường là nhãn kỳ đã slug hoá)
   */
  function exportMany(list, M, fileSuffix) {
    if (!ensureLibsLoaded()) return;
    if (!list.length) return;
    maybeShowMobileSaveHint();
    const { jsPDF } = global.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
    list.forEach(({ teacher, weekEntries }, i) => {
      if (i > 0) doc.addPage();
      drawOnePage(doc, teacher, weekEntries, M);
    });
    doc.save(`Phieu_Cong_Tac_Tat_Ca${fileSuffix ? `_${slugName(fileSuffix)}` : ''}.pdf`);
  }

  // Thư viện PDF tải khi bấm xuất lần đầu (teaching-schedule.html § EduPdfVendorScripts).
  const lazy = (fn) => (global.EduLazyLoad ? global.EduLazyLoad.lazyCall(global.EduPdfVendorScripts || [], fn) : fn);
  global.EduCongTacPdf = { exportOne: lazy(exportOne), exportMany: lazy(exportMany) };
})(window);
