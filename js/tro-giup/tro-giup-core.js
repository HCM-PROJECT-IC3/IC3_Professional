/* ============================================================
   js/tro-giup/tro-giup-core.js — phần trả lời của khung "Hỏi Ram" (trang chủ + lúc làm bài).
   Hàm thuần: câu hỏi của em + tình huống → câu trả lời. Không gọi mạng, không AI, không tốn lượt nào
   (test: js/tro-giup/__tests__/tro-giup-core.test.js). Giao diện: js/tro-giup/tro-giup.js.
     traLoi(chữ, ctx) → { id, t: [các dòng], goi: [câu gợi ý hỏi tiếp], lam?, mau? }     lam: việc giao diện bấm hộ được · mau: bài mẫu ở lam-mau.js
     goiY(ctx) → các câu gợi ý ban đầu · chao(ctx) → lời mở đầu
   ctx = { noi: 'sanh' | 'bai' | 'cong' (cổng Xác minh trường: n chữ đã có, sai), kt: đang Kiểm tra?, ten: đã chọn tên?, thieu: 'Bước 1: …' (việc còn thiếu),
           bai: { vua, nay, toi } (describe của bai-hoc-core), nguon: 'so' | 'lich', lop, loai: dạng câu đang mở,
           tuChon: em đang mở bài ngoài 3 thẻ?, q: { i, n, xong, co }, tra: [{ nhan, ten, hoc }] (mọi bài của cấp, để tìm bài theo từ khoá) }
   Lời: Ram xưng "Ram", gọi "em"; câu đủ ý, đúng chính tả, không tiếng lóng, không chê (test kiểm từng câu).
   Luật: không bao giờ nói đáp án của câu đang làm. Đang Kiểm tra thì chỉ nói cách bấm, không nhắc nội dung bài.
   ============================================================ */
(function (global) {
  'use strict';

  /** Bỏ dấu, chữ thường, gọn khoảng trắng: em gõ không dấu vẫn hiểu. */
  const bo = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();

  const LOAI = {
    single: ['Một đáp án', ['Đọc hết câu hỏi, rồi bấm vào một đáp án em chọn.', 'Muốn đổi thì bấm đáp án khác, máy tự bỏ đáp án cũ.']],
    multi: ['Nhiều đáp án', ['Câu này chọn nhiều hơn 1 đáp án. Số cần chọn ghi ở hàng nút phía dưới.', 'Bấm lần nữa vào đáp án để bỏ chọn.']],
    truefalse: ['Đúng hay Sai', ['Đọc từng dòng một, bấm Đúng hoặc Sai ở cuối dòng đó.', 'Phải chọn đủ mọi dòng thì câu mới tính là đã làm.']],
    matching: ['Nối cột', ['Bấm 1 ô bên trái, rồi bấm ô hợp với nó bên phải. Giữ chuột kéo dây sang cũng được.', 'Nối nhầm thì bấm lại ô đó để nối sang ô khác.']],
    hotspot: ['Bấm trên hình', ['Tìm đúng chỗ câu hỏi nói tới, rồi bấm thẳng vào hình.', 'Bấm lại chỗ đó để bỏ chọn. Hình nhỏ quá thì phóng to trang bằng Ctrl và dấu cộng.']],
    list: ['Chọn trong danh sách', ['Mỗi dòng có vài lựa chọn. Chọn cho từng dòng.', 'Hàng nút phía dưới báo còn mấy dòng chưa chọn.']],
    classify: ['Xếp vào nhóm', ['Bấm 1 thẻ, rồi bấm vào nhóm của nó. Kéo thả cũng được.', 'Xếp nhầm thì lấy thẻ ra và xếp lại.']],
    ordering: ['Xếp thứ tự', ['Kéo từng dòng lên hoặc xuống cho đúng thứ tự các bước.', 'Tìm bước đầu tiên và bước cuối cùng trước, phần giữa sẽ dễ hơn.']],
    dragfill: ['Kéo chữ vào chỗ trống', ['Bấm 1 thẻ chữ, rồi bấm chỗ trống. Kéo thả cũng được.', 'Đọc lại cả câu xem có xuôi không.']],
    selectfill: ['Chọn chữ cho chỗ trống', ['Ở mỗi chỗ trống, bấm vào từ em chọn.', 'Đọc lại cả câu xem có xuôi không.']],
  };

  const baiCau = (b) => (b ? `${b.nhan}. ${b.ten}`.replace(/^(Ôn tập|Kiểm tra)\. /, '') : '');
  const nguonCau = (c) => (c.nguon === 'so' ? `Theo sổ lớp${c.lop ? ' ' + c.lop : ''} thầy cô ghi khi điểm danh.` : 'Theo phân phối chương trình của khối. Lớp em học khác thì em làm theo lời thầy cô.');
  const KT = { t: ['Em đang làm bài kiểm tra, nên Ram chỉ nói cách bấm, không nói về nội dung bài.', 'Câu nào khó thì đánh dấu, làm câu khác trước rồi quay lại.'], goi: ['Câu này làm thế nào?', 'Đánh dấu để làm gì?', 'Nộp bài ở đâu?'] };

  function phanBai(k, c) {
    const b = c.bai && c.bai[k];
    if (c.kt) return KT;
    if (!b) return { t: [c.ten ? 'Ram chưa biết bài này. Em bấm "Chọn bài khác" để tự chọn, hoặc hỏi thầy cô.' : 'Em chọn lớp và tên trước, rồi Ram cho em biết lớp đang học bài nào.'], goi: ['Bắt đầu từ đâu?'] };
    if (k === 'vua') return { t: [`Buổi trước: ${baiCau(b)}.`, ...b.hoc.map((x) => '• ' + x), 'Chưa nhớ phần nào, em bấm thẻ "Vừa học" và làm lại bài đó.'], goi: ['Hôm nay học gì?', 'Buổi sau chuẩn bị gì?'], lam: { chon: 'vua', chu: 'Mở bài vừa học' } };
    if (k === 'toi') return { t: [`Buổi sau: ${baiCau(b)}.`, `Việc chuẩn bị: ${b.chuanBi}.`, 'Em muốn xem trước thì bấm thẻ "Chuẩn bị".'], goi: ['Hôm nay học gì?', 'Bài trước học gì?'], lam: { chon: 'toi', chu: 'Xem trước bài này' } };
    return { t: [`Hôm nay: ${baiCau(b)}.`, ...b.hoc.map((x) => '• ' + x), nguonCau(c)], goi: ['Bài trước học gì?', 'Buổi sau chuẩn bị gì?', 'Có những dạng câu nào?'], lam: c.noi === 'sanh' ? { chon: 'nay', chu: 'Chọn bài hôm nay' } : undefined };
  }

  /** Mỗi chủ đề: từ khoá (không dấu) + câu trả lời. Khớp nhiều chữ nhất thì thắng. */
  const MUC = [
    { id: 'dap-an', k: ['dap an la gi', 'cho dap an', 'cho em dap an', 'chi dap an', 'dap an cau', 'giai giup', 'giai ho', 'lam ho', 'lam giup', 'chon cai nao', 'chon dap an nao', 'cau nao dung', 'dap an nao dung'],
      tl: (c) => (c.kt ? KT : { t: ['Ram không nói đáp án, vì em tự nghĩ ra thì sẽ nhớ lâu hơn.', 'Em thử loại những đáp án chắc chắn sai trước, rồi chọn trong các đáp án còn lại.', 'Chọn xong bấm "Kiểm tra đáp án" để xem đúng sai và lời giải thích.'], goi: ['Câu này làm thế nào?', 'Hôm nay học gì?'] }) },
    { id: 'cau-nay', k: ['cau nay lam the nao', 'cau nay lam sao', 'lam cau nay', 'cach lam cau nay', 'cau nay', 'khong biet lam cau', 'bam vao dau'], tl: (c) => (LOAI[c.loai] ? { t: [`Dạng câu: ${LOAI[c.loai][0]}.`, ...LOAI[c.loai][1]], goi: ['Kiểm tra đáp án ở đâu?', 'Đánh dấu để làm gì?'].slice(c.kt ? 1 : 0), mau: c.loai } : dangCau()) },
    { id: 'dang-cau', k: ['dang cau', 'cac dang', 'loai cau', 'kieu cau', 'nhung dang'], tl: () => dangCau() },
    { id: 'hom-nay', k: ['hom nay hoc gi', 'hom nay', 'bai hom nay', 'buoi nay', 'dang hoc bai nao', 'hoc bai nao', 'hoc toi dau', 'hoc den dau'], tl: (c) => phanBai('nay', c) },
    { id: 'vua-hoc', k: ['bai truoc', 'buoi truoc', 'vua hoc', 'vua roi', 'hom truoc', 'bai cu', 'tuan truoc'], tl: (c) => phanBai('vua', c) },
    { id: 'chuan-bi', k: ['chuan bi', 'buoi sau', 'bai sau', 'bai moi', 'bai ke tiep', 'tiep theo hoc', 'sap hoc', 'tuan sau', 'xem truoc'], tl: (c) => phanBai('toi', c) },
    { id: 'bat-dau', k: ['bat dau', 'bat dau tu dau', 'bat dau the nao', 'lam gi truoc', 'vao bai', 'bat dau lam bai', 'khong biet lam gi', 'huong dan'],
      tl: (c) => (c.noi === 'bai' ? { t: ['Em đang ở trong bài rồi. Đọc câu hỏi, chọn đáp án, rồi bấm "Câu tiếp".', 'Số câu ở bên trái cho biết câu nào đã làm.'], goi: ['Câu này làm thế nào?', 'Nộp bài ở đâu?'] }
        : c.thieu ? { t: [c.thieu + '.', 'Chọn đủ rồi thì nút Bắt đầu sáng lên, em bấm vào là làm bài.'], goi: ['Không thấy tên em', 'Mã trường là gì?'] }
          : { t: ['Bài của lớp đã được chọn sẵn cho em.', '1. Đọc ba ý ở phần "Cần nhớ".', '2. Bấm nút Bắt đầu.', '3. Làm từng câu, chọn xong thì bấm "Kiểm tra đáp án".'], goi: ['Hôm nay học gì?', 'Muốn làm bài khác', 'Có những dạng câu nào?'], lam: { bam: 'btnStart', chu: 'Chỉ nút Bắt đầu' }, mau: 'on' }) },
    { id: 'chon-bai', k: ['bai khac', 'doi bai', 'chon bai', 'lam bai khac', 'chu de', 'doi cap do', 'doi lop', 'lam lai bai'],
      tl: (c) => (c.noi === 'bai' ? { t: ['Bấm "Chọn bài khác" ở góc trên bên trái để về trang chủ.', c.kt ? 'Đang kiểm tra thì em làm xong rồi nộp, không thoát giữa chừng.' : 'Bài đang làm được giữ lại trên máy.'], goi: ['Nộp bài ở đâu?'] }
        : { t: ['Bấm "Chọn bài khác" ở cạnh nút Bắt đầu.', 'Có 4 nhóm: Bài học, Ôn tập, Kiểm tra, Chủ đề. Em chọn nhóm rồi chọn bài.', 'Muốn mở bài buổi trước hoặc buổi sau, em bấm thẻ "Vừa học" hoặc "Chuẩn bị".'], goi: ['Ôn luyện khác Kiểm tra thế nào?', 'Bắt đầu từ đâu?'], lam: { bam: 'lobbyDoiBai', chu: 'Chỉ nút Chọn bài khác' } }) },
    { id: 'on-kt', k: ['on luyen', 'khac kiem tra', 'on luyen khac kiem tra', 'che do', 'tinh gio', 'kiem tra khac'], tl: () => ({ t: ['Ôn luyện: không tính giờ, xem được đúng sai và giải thích sau từng câu.', 'Kiểm tra: có đồng hồ, nộp bài xong mới biết điểm. Trong lúc làm, em không rời khỏi trang.'], goi: ['Hết giờ thì sao?', 'Bắt đầu từ đâu?'], mau: 'thi' }) },
    { id: 'kiem-tra', k: ['kiem tra dap an', 'xem dung sai', 'xem dap an', 'biet dung sai', 'dung hay sai', 'xem giai thich', 'giai thich'], tl: (c) => (c.kt ? { t: ['Bài kiểm tra thì nộp xong mới xem được đúng sai.'], goi: ['Nộp bài ở đâu?'] } : { t: ['Chọn đáp án xong, bấm "Kiểm tra đáp án" ở hàng nút phía dưới.', 'Mỗi câu chỉ kiểm tra được một lần, nên em nghĩ kĩ rồi hãy bấm.'], goi: ['Câu này làm thế nào?', 'Nộp bài ở đâu?'] }) },
    { id: 'danh-dau', k: ['danh dau', 'la co', 'co nho', 'cau kho', 'bo qua', 'xem lai cau'], tl: () => ({ t: ['Câu nào chưa chắc thì bấm "Đánh dấu" (hoặc phím F), rồi làm câu khác.', 'Câu đã đánh dấu đổi màu ở danh sách số câu. Bấm vào số để quay lại câu đó.'], goi: ['Nộp bài ở đâu?', 'Chuyển câu thế nào?'] }) },
    { id: 'chuyen-cau', k: ['chuyen cau', 'chuyen sang cau', 'cau tiep', 'cau truoc', 'quay lai cau', 'sang cau', 'qua cau'], tl: () => ({ t: ['Bấm "Câu tiếp" hoặc "Câu trước". Trên bàn phím dùng mũi tên trái, phải.', 'Bấm số câu ở danh sách để nhảy thẳng tới câu đó.'], goi: ['Đánh dấu để làm gì?'] }) },
    { id: 'nop-bai', k: ['nop bai', 'nop o dau', 'xong roi', 'ket thuc', 'lam xong', 'gui bai'], tl: (c) => { const q = c.q || {}, con = q.n ? q.n - q.xong : 0; return { t: [...(c.noi === 'bai' && q.n ? [con ? `Em còn ${con} câu chưa làm. Em làm đủ rồi hãy nộp.` : `Em đã làm đủ ${q.n} câu, nộp được rồi.`] : []), 'Nút "Nộp bài" ở góc trên bên phải, và ở câu cuối cùng.', 'Nộp xong em thấy điểm và xem lại được từng câu.'], goi: ['Xem điểm cũ ở đâu?', 'Đánh dấu để làm gì?'] }; } },
    { id: 'het-gio', k: ['het gio', 'con bao nhieu phut', 'thoi gian', 'dong ho', 'may phut'], tl: () => ({ t: ['Đồng hồ ở trên cùng, chỉ có khi làm Kiểm tra.', 'Hết giờ thì máy tự nộp những câu em đã làm.'], goi: ['Nộp bài ở đâu?'] }) },
    { id: 'tien-do', k: ['con may cau', 'lam duoc may cau', 'tien do', 'con bao nhieu cau', 'da lam may'], tl: (c) => ({ t: [c.q && c.q.n ? `Em đã làm ${c.q.xong} trên ${c.q.n} câu${c.q.co ? `, có ${c.q.co} câu đánh dấu` : ''}.` : 'Vào bài rồi Ram mới đếm được số câu.'], goi: ['Nộp bài ở đâu?', 'Câu này làm thế nào?'] }) },
    { id: 'diem', k: ['xem diem', 'diem cu', 'lich su', 'ket qua', 'bai da lam', 'diem cua em'], tl: () => ({ t: ['Ở trang chủ, bấm "Thêm" rồi "Lịch sử bài làm".', 'Điểm được lưu trên máy em đang dùng. Nếu đổi máy, em hỏi thầy cô.'], goi: ['Làm lại câu sai ở đâu?'] }) },
    { id: 'cau-sai', k: ['cau sai', 'lam lai cau sai', 'on cau sai', 'luyen lai'], tl: () => ({ t: ['Nộp bài xong, bấm "Luyện lại câu sai" ở trang kết quả.', 'Hôm khác, em vào "Góc học tập" ở mục Luyện thêm. Máy nhắc những câu đến lúc cần ôn.'], goi: ['Xem điểm cũ ở đâu?'] }) },
    { id: 'ma-truong', k: ['ma truong', 'ma la gi', 'nhap ma', 'xac minh', 'sai ma'], tl: () => ({ t: ['Mã trường gồm 6 chữ và số, do thầy cô cho lớp em.', 'Máy chỉ hỏi một lần. Nếu nhập chưa đúng, em hỏi lại thầy cô.'], goi: ['Bắt đầu từ đâu?', 'Không thấy tên em'] }) },
    { id: 'cach-nhap', k: ['nhap the nao', 'nhap chu', 'ban the nao', 'cach ban', 'ban ma', 'nhap ma the nao', 'khong ban duoc', 'keo phim', 'ban na'], tl: () => ({ t: ['Bấm vào từng chữ trên bàn phím ở phía dưới, chữ sẽ bay lên ô.', 'Em cũng có thể gõ bằng bàn phím của máy, hoặc kéo phím vàng xuống rồi thả tay.', 'Nhầm chữ thì bấm Xoá.'], goi: ['Mã trường là gì?', 'Em không có mã'] }) },
    { id: 'khong-ma', k: ['khong co ma', 'quen ma', 'chua co ma', 'mat ma'], tl: () => ({ t: ['Em giơ tay hỏi thầy cô nhé. Cả trường dùng chung một mã.'], goi: ['Nhập mã thế nào?'] }) },
    { id: 'khong-ten', k: ['khong thay ten', 'khong co ten', 'sai ten', 'ten em', 'khong phai em', 'nham ten', 'thieu ten'], tl: () => ({ t: ['Xem lại em đã chọn đúng lớp chưa.', 'Nếu máy đang hiện tên bạn khác, em bấm "Không phải em" rồi chọn lại.', 'Nếu vẫn chưa có tên, em nhờ thầy cô thêm vào danh sách.'], goi: ['Bắt đầu từ đâu?'] }) },
    { id: 'chu-nho', k: ['chu nho', 'to chu', 'phong to', 'doc to', 'doc cho em', 'nghe', 'kho nhin', 'co chu', 'khong doc duoc'], tl: (c) => ({ t: ['Phóng to cả trang: giữ Ctrl và bấm dấu cộng.', c.kt ? 'Nếu mỏi mắt, em nhìn ra xa một lúc rồi làm tiếp.' : 'Lúc ôn luyện, nút hình người ở góc trên đọc to câu hỏi và đổi cỡ chữ giúp em.'], goi: ['Câu này làm thế nào?'] }) },
    { id: 'mat-mang', k: ['mat mang', 'khong co mang', 'mang yeu', 'bi dung', 'bi treo', 'tai lai', 'mat bai', 'tat may'], tl: () => ({ t: ['Em giữ nguyên trang. Bài đang làm được lưu trên máy.', 'Nếu trang bị tắt, em mở lại, máy sẽ hỏi em có làm tiếp không.', 'Nếu nộp chưa được vì mạng yếu, em nhờ thầy cô giúp.'], goi: ['Nộp bài ở đâu?'] }) },
    { id: 'choi', k: ['dau truong', 'choi game', 'tro choi', 'thu thach', 'goc hoc tap', 'luyen them', 'choi'], tl: () => ({ t: ['Em làm xong bài hôm nay rồi sang mục Luyện thêm nhé.', 'Thử thách hôm nay có vài câu mỗi ngày. Góc học tập giúp ôn câu sai. Đấu trường là trả lời câu hỏi trong sân trường.'], goi: ['Hôm nay học gì?'] }) },
    { id: 'cam-on', k: ['cam on', 'thank', 'hay qua', 'ok', 'hieu roi'], tl: () => ({ t: ['Ram rất vui vì giúp được em. Chúc em làm bài tốt!'], goi: [] }) },
    { id: 'chao', k: ['chao', 'hello', 'hi', 'ban la ai', 'ram la ai', 'ban ten gi', 'ten ban la gi', 'robot'], tl: (c) => ({ t: ['Chào em, Ram là robot giúp em học Tin học.', 'Tên Ram lấy từ RAM, bộ nhớ giữ những dữ liệu máy tính đang dùng.', 'Ram nhớ lớp em học đến bài nào và chỉ em cách làm bài.'], goi: goiY(c) }) },
  ];
  const TEN_LOAI = { single: ['mot dap an'], multi: ['nhieu dap an', 'chon nhieu'], truefalse: ['dung sai', 'cau dung sai'], matching: ['noi cot', 'cau noi', 'noi'], hotspot: ['bam hinh', 'tren hinh', 'bam vao hinh'], classify: ['phan loai', 'xep nhom', 'xep vao nhom'], ordering: ['thu tu', 'sap xep'], dragfill: ['keo chu', 'dien cho trong', 'dien tu'], selectfill: ['chon chu', 'cho trong'] };
  Object.keys(TEN_LOAI).forEach((l) => MUC.push({ id: 'loai-' + l, k: TEN_LOAI[l], tl: () => ({ t: [`Dạng câu: ${LOAI[l][0]}.`, ...LOAI[l][1]], goi: ['Có những dạng câu nào?'], mau: l }) }));

  function dangCau() {
    return { t: ['Hay gặp nhất:', '• Một đáp án: bấm 1 ô', '• Nhiều đáp án: bấm đủ số ô ghi ở dưới', '• Đúng hay Sai: chọn cho từng dòng', '• Nối cột: bấm ô trái rồi ô phải', '• Bấm trên hình, xếp nhóm, xếp thứ tự'], goi: ['Nối cột làm sao?', 'Xếp thứ tự làm sao?', 'Bắt đầu từ đâu?'] };
  }

  const STOP = new Set('la gi cua va cac ve trong mot so voi cho em bai hoc nhu the nao co khong lam sao cach dung de o'.split(' '));
  const tu = (s) => bo(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w));
  /** Em hỏi về nội dung ("bluetooth là gì") → bài có nhiều từ khớp nhất. */
  function timBai(q, tra) {
    const w = tu(q); let hay = null, diem = 0;
    if (!w.length) return null;
    (tra || []).forEach((b) => {
      const ten = new Set(tu(b.ten)), than = new Set(tu((b.hoc || []).join(' ')));
      const d = w.reduce((a, x) => a + (ten.has(x) ? 1.5 : than.has(x) ? 1 : 0), 0) / w.length;
      if (d > diem + 1e-9) { diem = d; hay = b; }
    });
    return diem >= 0.6 ? hay : null;
  }

  const coCum = (q, k) => (' ' + q + ' ').includes(' ' + k + ' ');
  function traLoi(raw, ctx) {
    const c = ctx || {}, q = bo(raw);
    let hay = null, dai = 0;
    MUC.forEach((m) => m.k.forEach((k) => { if (k.length > dai && coCum(q, k)) { dai = k.length; hay = m; } }));
    const so = /\bbai (\d{1,2})\b/.exec(q);
    if (so && !c.kt && (!hay || dai < 12)) {
      const b = (c.tra || []).find((x) => x.nhan === 'Bài ' + (+so[1]));
      if (b) return { id: 'bai', t: [`${baiCau(b)}.`, ...b.hoc.map((x) => '• ' + x)], goi: ['Hôm nay học gì?', 'Muốn làm bài khác'] };
    }
    // Từ khoá ngắn ("noi", "hi", "ok") dễ trúng nhầm khi em hỏi về nội dung → thử tìm bài trước
    if (!c.kt && dai < 5) {
      const b = timBai(raw, c.tra);
      if (b) return { id: 'bai', t: [`Phần này nằm ở ${baiCau(b)}.`, ...b.hoc.map((x) => '• ' + x)], goi: ['Hôm nay học gì?', 'Muốn làm bài khác'] };
    }
    if (hay) return Object.assign({ id: hay.id }, hay.tl(c));
    if (c.kt) return Object.assign({ id: 'kt' }, KT);
    return { id: 'khong-hieu', t: ['Ram chưa hiểu câu này. Em chọn một câu gợi ý, hoặc giơ tay hỏi thầy cô nhé.'], goi: goiY(c) };
  }

  function goiY(c) {
    if (c.noi === 'cong') return ['Nhập mã thế nào?', 'Mã trường là gì?', 'Em không có mã'];
    if (c.noi === 'bai') return c.kt ? ['Câu này làm thế nào?', 'Đánh dấu để làm gì?', 'Nộp bài ở đâu?', 'Hết giờ thì sao?'] : ['Câu này làm thế nào?', 'Bài này cần nhớ gì?', 'Kiểm tra đáp án ở đâu?', 'Nộp bài ở đâu?'];
    if (!c.ten) return ['Bắt đầu từ đâu?', 'Không thấy tên em', 'Có những dạng câu nào?', 'Ram là ai?'];
    return ['Hôm nay học gì?', 'Buổi sau chuẩn bị gì?', 'Các dạng câu', 'Nộp bài ở đâu?'];
  }
  function chao(c) {
    if (c.noi === 'cong') return c.sai ? 'Mã chưa đúng. Em xem lại từng chữ rồi nhập lại nhé.' : c.n >= 6 ? 'Đủ 6 chữ rồi. Ram đang kiểm tra mã.' : c.n ? `Tốt lắm! Còn ${6 - c.n} chữ nữa.` : 'Chào em! Em nhập đủ 6 chữ của mã trường để vào học nhé.';
    if (c.noi === 'bai') return c.kt ? 'Em đang làm bài kiểm tra, nên Ram chỉ hướng dẫn cách bấm.' : 'Em cần giúp chỗ nào thì hỏi Ram. Ram chỉ cách làm, không nói đáp án.';
    if (!c.ten) return c.thieu ? `Chào em! ${c.thieu}.` : 'Chào em! Em chọn lớp và tên trước nhé.';
    if (c.thieu) return `${c.thieu}, rồi bấm Bắt đầu.`;
    if (c.tuChon) return 'Em đang chọn bài khác. Muốn về bài của lớp, em bấm thẻ "Hôm nay".';
    const b = c.bai || {}, ten = (x) => x.nhan === 'Ôn tập' || x.nhan === 'Kiểm tra' ? x.ten : x.nhan;
    if (c.k === 'vua' && b.vua) return `Đây là bài vừa học, ${ten(b.vua)}. Em làm lại cho nhớ lâu nhé.`;
    if (c.k === 'toi' && b.toi) return `Đây là bài buổi sau, ${ten(b.toi)}. Em xem trước để vào lớp dễ hiểu hơn.`;
    return b.nay ? `Chào em! Hôm nay lớp em học ${ten(b.nay)}. Em đọc phần Cần nhớ rồi bấm Bắt đầu.` : 'Em bấm "Chọn bài khác" để chọn bài, rồi bấm Bắt đầu.';
  }
  MUC.push({ id: 'bai-nay', k: ['bai nay can nho gi', 'can nho gi', 'can nho', 'bai nay noi ve gi', 'bai nay'], tl: (c) => (c.kt ? KT : c.dangLam ? { t: [`${baiCau(c.dangLam)}.`, ...c.dangLam.hoc.map((x) => '• ' + x)], goi: ['Câu này làm thế nào?', 'Nộp bài ở đâu?'] } : phanBai('nay', c)) });

  /** Bấm vào Ram: mỗi lần một lời nhắc học đường. */
  const NHAC = ['Em ngồi thẳng lưng, mắt cách màn hình khoảng 50 cm nhé.', 'Đọc hết câu hỏi rồi mới chọn. Để ý chữ KHÔNG trong câu.', 'Câu khó thì đánh dấu, làm câu khác trước rồi quay lại.', 'Mỏi mắt thì em nhìn ra xa 20 giây.', 'Làm sai cũng không sao. Em đọc lời giải thích để lần sau nhớ.'];
  const API = { MUC, NHAC, bo, traLoi, goiY, chao, timBai, LOAI };
  global.EduTroGiup = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
