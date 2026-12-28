/* ============================================================
   js/arena/arena-doi-song-core.js — lõi của "đời sống sân trường": đường đi, trò dân gian, mạch chuyện của Mia.
   Hàm thuần, chạy được trong Node. Giao diện ở arena-doi-song.js. 0 mạng, 0 Firebase.
     duong(khu, a, b)      → [[x, y]…] đường từ a tới b, vòng qua khung thành, rào, lưới, bồn cây (toạ độ tranh 1280 × 430)
     choTrong(khu, tranh, rng, gan) → [x, y] một chỗ dạo chơi còn trống, cách mọi điểm trong tranh ít nhất 58
     vong(tam, s)          → [x, y] điểm trên vòng rồng rắn sau quãng s
     OAQ                   luật ô ăn quan (xem dưới)
     CHUYEN                8 chuyện nhỏ, mỗi chuyện vài bước và một tấm bưu thiếp Việt – Anh
     nay(p, homNay)        → { i, so, c, b, buoc, nghi } chuyện đang kể và bước đang làm; nghi: hôm nay đủ rồi, mai kể tiếp
     tien(p, homNay)       xong một bước → { xongChuyen, the } ; lưu ở p.ds (hồ sơ biệt danh trên máy)
   ============================================================ */
(function (global) {
  'use strict';
  // ── ĐƯỜNG ĐI ── hai lối: lối trong (gần bậc thềm) và lối ngoài (gần mắt người xem); vật cản là hình chữ nhật [x1, y1, x2, y2]
  const Y_MIN = 330, Y_MAX = 413;
  const CAN = {
    san: [[96, 312, 204, 366], [240, 270, 330, 316], [260, 324, 350, 380], [596, 280, 684, 318], [806, 341, 910, 407], [998, 346, 1032, 410], [1000, 270, 1092, 324], [1240, 300, 1280, 376]],
    cong: [[0, 300, 190, 413], [236, 300, 350, 338], [1140, 300, 1220, 338]],
  };
  const BUOC_RE = [0, 30, 60, 110, 170, 240], LOI = [413, 338], MEP = { san: [30, 1236], cong: [206, 1226] };
  const kep = (v, a, b) => Math.max(a, Math.min(b, v));
  const cat = (khu, a, b) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    for (let i = 0; i <= n; i++) {
      const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n;
      if ((CAN[khu] || []).some((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3])) return true;
    }
    return false;
  };
  const trong = (khu, x, y) => !(CAN[khu] || []).some((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
  const dai = (ds) => ds.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - ds[i - 1][0], (p[1] - ds[i - 1][1]) * 1.6) : 0), 0);
  function duong(khu, a, b) {
    const d = [a, b];
    if (!cat(khu, a, b)) return d;
    let tot = null;
    const h = Math.sign(b[0] - a[0]) || 1, xa = Math.abs(b[0] - a[0]);
    LOI.forEach((y) => BUOC_RE.forEach((l1) => BUOC_RE.forEach((l2) => [1, -1].forEach((c1) => [1, -1].forEach((c2) => {
      if ((c1 < 0 && !l1) || (c2 < 0 && !l2) || (xa < l1 + l2 && c1 > 0 && c2 > 0 && l1 + l2)) return;
      const m = MEP[khu] || [24, 1256], p = [kep(a[0] + h * l1 * c1, m[0], m[1]), y], q = [kep(b[0] - h * l2 * c2, m[0], m[1]), y];
      if (cat(khu, a, p) || cat(khu, p, q) || cat(khu, q, b)) return;
      const t = [a, p, q, b], L = dai(t); if (!tot || L < tot.L) tot = { t, L };
    })))));
    return tot ? tot.t.filter((p, i) => !i || Math.hypot(p[0] - tot.t[i - 1][0], p[1] - tot.t[i - 1][1]) > 2) : d;
  }
  /** Chỗ dạo chơi còn trống: không sát ai, không nằm trong vật cản. gan: điểm xuất phát, chỗ mới cách đó 110 tới 460. */
  function choTrong(khu, tranh, rng, gan) {
    const m = MEP[khu] || MEP.san; let xau = null;
    for (let i = 0; i < 40; i++) {
      const x = m[0] + 20 + rng() * (m[1] - m[0] - 40), y = 342 + rng() * (Y_MAX - 346);
      if (!trong(khu, x, y)) continue;
      const xa = gan ? Math.abs(x - gan[0]) : 200; if (xa < 110 || xa > 460) continue;
      xau = [x, y];
      if (tranh.every((t) => Math.hypot(t[0] - x, (t[1] - y) * 1.6) > 58)) return xau;
    }
    return xau;
  }
  // Rồng rắn: đi vòng bầu dục quanh thầy thuốc
  const RX = 132, RY = 27;
  const VONG = (() => { const ds = [[0, 0]]; let s = 0, cu = [RX, 0]; for (let i = 1; i <= 120; i++) { const g = i / 120 * Math.PI * 2, p = [Math.cos(g) * RX, Math.sin(g) * RY]; s += Math.hypot(p[0] - cu[0], (p[1] - cu[1]) * 1.6); cu = p; ds.push([s, g]); } return ds; })();
  const CHU_VI = VONG[120][0];
  function vong(tam, s) {
    const u = ((s % CHU_VI) + CHU_VI) % CHU_VI; let i = 1; while (i < 120 && VONG[i][0] < u) i++;
    const a = VONG[i - 1], b = VONG[i], g = a[1] + (b[1] - a[1]) * ((u - a[0]) / (b[0] - a[0] || 1));
    return [tam[0] + Math.cos(g) * RX, tam[1] + Math.sin(g) * RY];
  }

  // ── Ô ĂN QUAN ── 12 ô: 0 và 6 là ô quan; 1..5 là năm ô dân của em (trái sang phải), 7..11 là năm ô dân của bạn (phải sang trái).
  //   Quan tính 10 điểm, mỗi viên dân 1 điểm. chieu 1: rải theo chiều tăng số ô (em rải sang phải), -1: ngược lại.
  const QUAN = 10, laQuan = (o) => o === 0 || o === 6, ke = (o, c) => (o + c + 12) % 12;
  const OAQ = {
    QUAN, laQuan,
    moi: () => ({ dan: [0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5], quan: { 0: 1, 6: 1 }, an: [0, 0], luot: 0, het: false }),
    cuaBen: (ben) => (ben ? [7, 8, 9, 10, 11] : [1, 2, 3, 4, 5]),
    diem: (b, o) => b.dan[o] + (b.quan[o] ? QUAN : 0),
    duoc: (b) => (b.het ? [] : OAQ.cuaBen(b.luot).filter((o) => b.dan[o] > 0)),
    /** Rải từ ô o theo chiều c. Trả { ban: bàn mới, buoc: [{ loai: 'boc' | 'rai' | 'an' | 'vay', o, dan, quan }], an: điểm vừa ăn }. */
    rai(b0, o, c) {
      const b = { dan: b0.dan.slice(), quan: { 0: b0.quan[0], 6: b0.quan[6] }, an: b0.an.slice(), luot: b0.luot, het: b0.het }, buoc = [];
      let tay = b.dan[o], k = o, an = 0; if (!tay || laQuan(o)) return { ban: b, buoc, an };
      b.dan[o] = 0; buoc.push({ loai: 'boc', o, dan: tay });
      for (let vongLap = 0; vongLap < 200; vongLap++) {
        while (tay) { k = ke(k, c); b.dan[k]++; tay--; buoc.push({ loai: 'rai', o: k }); }
        const n = ke(k, c), co = OAQ.diem(b, n);
        if (co && !laQuan(n)) { tay = b.dan[n]; b.dan[n] = 0; k = n; buoc.push({ loai: 'boc', o: n, dan: tay }); continue; } // còn quân ở ô dân kế tiếp: bốc lên rải tiếp
        if (co) break; // gặp ô quan: hết lượt
        let tr = n; // ô trống, ô sau có quân thì ăn; cứ cách một ô trống lại ăn tiếp
        while (OAQ.diem(b, tr) === 0) {
          const m = ke(tr, c), d = OAQ.diem(b, m); if (!d) break;
          buoc.push({ loai: 'an', o: m, dan: b.dan[m], quan: b.quan[m] ? 1 : 0 }); an += d; b.dan[m] = 0; if (laQuan(m)) b.quan[m] = 0;
          tr = ke(m, c);
        }
        break;
      }
      b.an[b.luot] += an; b.luot = 1 - b.luot; OAQ.xet(b, buoc);
      return { ban: b, buoc, an };
    },
    /** Hết quan thì tàn dân, thu quân; tới lượt mà năm ô đều trống thì bỏ ra 5 quân đã ăn, mỗi ô một quân (thiếu thì vay, tính âm). */
    xet(b, buoc) {
      if (OAQ.diem(b, 0) === 0 && OAQ.diem(b, 6) === 0) { b.het = true; [0, 1].forEach((x) => OAQ.cuaBen(x).forEach((o) => { b.an[x] += b.dan[o]; b.dan[o] = 0; })); return; }
      const ds = OAQ.cuaBen(b.luot); if (ds.some((o) => b.dan[o])) return;
      b.an[b.luot] -= 5; ds.forEach((o) => { b.dan[o] = 1; }); buoc.push({ loai: 'vay', ben: b.luot });
    },
    ketSom(b) { const r = { dan: b.dan.slice(), quan: { 0: 0, 6: 0 }, an: b.an.slice(), luot: b.luot, het: true }; [0, 1].forEach((x) => OAQ.cuaBen(x).forEach((o) => { r.an[x] += r.dan[o]; r.dan[o] = 0; })); r.dan[0] = r.dan[6] = 0; return r; },
    /** Lan chọn nước: hay chọn nước ăn được nhiều, thỉnh thoảng đi ngẫu hứng cho em còn thắng được. */
    may(b, rng) {
      const ds = []; OAQ.duoc(b).forEach((o) => [1, -1].forEach((c) => ds.push({ o, c, an: OAQ.rai(b, o, c).an })));
      if (!ds.length) return null;
      if (rng() < .3) return ds[Math.floor(rng() * ds.length)];
      const m = Math.max(...ds.map((d) => d.an)), t = ds.filter((d) => d.an === m); return t[Math.floor(rng() * t.length)];
    },
  };

  // ── CHUYỆN CỦA MIA ── bạn mới từ nước ngoài sang học; em dắt bạn đi quanh trường, mỗi chuyện được một tấm bưu thiếp.
  //   loai: 'noi' nói chuyện · 'chon' chọn cách cư xử (chưa hợp thì nghe giải thích rồi chọn lại, không trừ gì) · 'lam' làm một việc.
  //   Nguồn đã đối chiếu 28/12/2026 (sửa lời thì đối chiếu lại):
  //   chào, chữ "ạ": culturalatlas.sbs.com.au (greetings), demystifyinglanguage.fordham.edu · trống: tienphong.vn, baophapluat.vn "Tiếng trống trường"
  //   ô ăn quan: en.wikipedia.org Ô_ăn_quan, mancala.fandom.com (luật mỗi nơi có thể khác) · trực nhật: giaoduc.net.vn, hoatieu.vn
  //   rồng rắn: loigiaihay.com, vnexpress.net (lời có dị bản theo vùng) · áo dài: en.wikipedia.org Áo_dài, sggp.org.vn, vnexpress.net
  //   bánh mì: en.wikipedia.org Bánh_mì, theworld.org (Oxford, tháng 3/2011) · 20/11: Quyết định 167-HĐBT năm 1982; "Tiên học lễ": baoquocte.vn
  const CHUYEN = [
    { id: 'chao', ten: 'Chào theo vai', buoc: [
      { loai: 'noi', ai: 'mia', ngan: 'Làm quen với Mia', chu: 'Xin chào. Mình là Mia, mình từ Úc sang học cùng các bạn một học kỳ. Mình thấy bạn nào gặp thầy cô cũng khoanh tay. Bạn chỉ mình chào với nhé?', nut: 'Đi, mình chỉ cho' },
      { loai: 'chon', ai: 'tpt', ngan: 'Cùng Mia chào cô Tổng phụ trách', chu: 'Cô đây. Hai em muốn chào cô thì nói thế nào nhỉ?', chon: [['Em chào cô ạ', 1, 'Cô chào hai em. Mia khoanh tay đúng lắm rồi.'], ['Chào bạn', 0, '"Chào bạn" là để nói với bạn cùng tuổi. Với thầy cô, các em nói "Em chào cô ạ".']] },
    ], the: { vi: 'Người Việt chào nhau theo vai: thầy, cô, bác, anh, chị, bạn. Gặp người lớn, học sinh hay khoanh tay và thêm chữ "ạ" để tỏ lòng kính trọng.', en: 'In Vietnam, how you say hello depends on who you are greeting. With older people, students often fold their arms and add the polite word "ạ".' } },
    { id: 'trong', ten: 'Tiếng trống trường', buoc: [
      { loai: 'noi', ai: 'mia', ngan: 'Mia hỏi về cái trống', chu: 'Ở trường cũ của mình, giờ ra chơi báo bằng chuông. Ở đây lại có cái trống to thật to. Trống đó để làm gì vậy bạn?', nut: 'Ra xem trống nhé' },
      { loai: 'lam', viec: 'trong', ngan: 'Đánh ba tiếng trống', cho: [744, 340] },
    ], the: { vi: 'Nhiều trường ở Việt Nam báo giờ vào lớp và ra chơi bằng trống. Đầu tháng 9, tiếng trống khai giảng mở đầu năm học mới.', en: 'Many schools in Vietnam use a big drum to mark class time and break time. In early September, a drumbeat opens the new school year.' } },
    { id: 'oaq', ten: 'Ô ăn quan', buoc: [
      { loai: 'noi', ai: 'mia', ngan: 'Mia thấy ô vẽ trên sân', chu: 'Các bạn vẽ ô bằng phấn rồi rải sỏi, nhìn hay quá. Bạn chơi với Lan một ván cho mình xem luật nhé?', nut: 'Ra chỗ ô ăn quan' },
      { loai: 'lam', viec: 'oaq', ngan: 'Chơi một ván ô ăn quan', cho: [470, 392] },
    ], the: { vi: 'Ô ăn quan là trò chơi dân gian: vẽ mười ô dân, hai ô quan rồi rải sỏi từng ô một. Người chơi vừa tính nhẩm vừa nhìn trước vài nước.', en: 'Ô ăn quan is a folk game played with pebbles on a board drawn in chalk. Players sow the stones one by one and plan a few moves ahead.' } },
    { id: 'sach', ten: 'Sân sạch là của chung', buoc: [
      { loai: 'noi', ai: 'quet', ngan: 'Hỏi cô lao công xem giúp được gì', chu: 'Hai đứa muốn giúp cô à? Vậy nhặt giúp cô sáu món rác còn sót trên sân nhé. Lá rụng thì để cô quét.', nut: 'Dạ, tụi em nhặt ạ' },
      { loai: 'lam', viec: 'rac', can: 6, ngan: 'Nhặt rác trên sân' },
      { loai: 'noi', ai: 'quet', ngan: 'Báo với cô lao công', chu: 'Sân sạch hẳn rồi. Cô cảm ơn hai đứa. Ai cũng nhặt một chút thì sân lúc nào cũng đẹp.', nut: 'Dạ, tụi em chào cô ạ' },
    ], the: { vi: 'Ở nhiều trường Việt Nam, học sinh thay nhau trực nhật: quét lớp, lau bảng, tưới cây, nhặt rác. Lớp sạch là việc của tất cả mọi người.', en: 'In many Vietnamese schools, students take turns to sweep the classroom, clean the board and water the plants. A clean school is everyone\'s job.' } },
    { id: 'rong', ten: 'Rồng rắn lên mây', buoc: [
      { loai: 'noi', ai: 'mia', ngan: 'Mia muốn chơi cùng cả nhóm', chu: 'Các bạn nối đuôi nhau thành hàng dài, vừa đi vừa hát. Mình muốn chơi quá. Bạn rủ cả nhóm nhé?', nut: 'Rủ các bạn vào hàng' },
      { loai: 'lam', viec: 'rong', ngan: 'Vào hàng rồng rắn, đi hết bài hát' },
    ], the: { vi: 'Rồng rắn lên mây: các bạn nối đuôi nhau đi vòng quanh, hát đồng dao và đối đáp với "thầy thuốc". Cuối bài, bạn ở đuôi hàng phải né thật khéo.', en: 'In "Rồng rắn lên mây" (dragon-snake up to the clouds), children form a long line, sing a folk rhyme and talk with a "doctor", who then tries to catch the tail.' } },
    { id: 'aodai', ten: 'Tà áo dài', buoc: [
      { loai: 'noi', ai: 'mia', ngan: 'Mia khen áo của cô', chu: 'Cô chủ nhiệm mặc áo dài đẹp quá. Mình muốn hỏi cô mà ngại. Bạn đi cùng mình nhé?', nut: 'Mình đi cùng bạn' },
      { loai: 'chon', ai: 'cn', ngan: 'Hỏi cô chủ nhiệm về áo dài', chu: 'Cô cảm ơn hai em. Cô đố nhé, ở trường mình hay thấy áo dài nhất vào dịp nào?', chon: [['Ngày lễ, ngày khai giảng', 1, 'Đúng rồi. Ngày lễ, nhiều thầy cô mặc áo dài cho trang trọng. Có trường cấp ba, các chị nữ sinh còn mặc vào sáng thứ Hai.'], ['Giờ thể dục', 0, 'Giờ thể dục phải chạy nhảy, tà áo dài sẽ vướng. Em nghĩ tới những ngày trang trọng xem.']] },
    ], the: { vi: 'Áo dài là trang phục truyền thống của người Việt: hai tà dài, mặc cùng quần dài. Mọi người hay mặc áo dài vào ngày lễ, ngày Tết và ngày khai giảng.', en: 'The áo dài is Vietnam\'s traditional dress: a long tunic with two panels, worn over trousers. People often wear it at Tết, at ceremonies and on the first day of school.' } },
    { id: 'banhmi', ten: 'Ổ bánh mì trước cổng', buoc: [
      { loai: 'noi', ai: 'mia', ngan: 'Mia ngửi thấy mùi bánh nướng', chu: 'Thơm quá. Hình như mùi bánh nướng ở ngoài cổng. Bạn ra đó với mình nhé?', nut: 'Ra cổng trường' },
      { loai: 'chon', ai: 'bm', khu: 'cong', ngan: 'Ra cổng, mua bánh mì', chu: 'Bánh mì nóng đây. Hai cháu muốn mua thì nói với cô thế nào?', chon: [['Cô ơi, cho cháu hai ổ bánh mì ạ', 1, 'Của hai cháu đây, vỏ còn giòn. Hai cháu nói năng lễ phép quá.'], ['Hai ổ, nhanh lên', 0, 'Cô vẫn bán, nhưng thêm "cô ơi" và "ạ" thì ai nghe cũng vui. Cháu nói lại nhé.']] },
    ], the: { vi: 'Bánh mì Việt Nam vỏ giòn, kẹp thịt hoặc chả, đồ chua và rau thơm. Từ năm 2011, chữ "banh mi" có trong từ điển tiếng Anh Oxford.', en: 'Vietnamese bánh mì is a crisp baguette filled with meat, pickles and fresh herbs. "Banh mi" has been in the Oxford English Dictionary since 2011.' } },
    { id: 'thay', ten: 'Tiên học lễ, hậu học văn', buoc: [
      { loai: 'noi', ai: 'mia', ngan: 'Mia hỏi dòng chữ trên cổng', chu: 'Dòng chữ trên cổng mình đọc được rồi: Tiên học lễ, hậu học văn. Nhưng mình chưa hiểu nghĩa.', nut: 'Đi hỏi thầy nhé' },
      { loai: 'noi', ai: 'tt2', ngan: 'Hỏi thầy Phòng Truyền thống', chu: 'Câu đó nhắc mình học lễ phép, học cách làm người trước, rồi học kiến thức. Ngày 20 tháng 11 hằng năm, học trò cả nước chúc mừng thầy cô.', nut: 'Em cảm ơn thầy ạ' },
      { loai: 'noi', ai: 'mia', ngan: 'Xem Mia làm gì với các tấm bưu thiếp', chu: 'Mình sẽ gửi tám tấm bưu thiếp này cho lớp cũ, để các bạn ấy biết trường mình. Cảm ơn bạn đã dắt mình đi khắp nơi.', nut: 'Cất vào sổ' },
    ], the: { vi: '"Tiên học lễ, hậu học văn": trước học lễ phép, học làm người, sau học kiến thức. Ngày Nhà giáo Việt Nam là 20 tháng 11, dịp học trò cảm ơn thầy cô.', en: '"First learn good conduct, then learn knowledge" is written in many Vietnamese schools. On 20 November, Teachers\' Day, students thank their teachers.' } },
  ];
  const MOI_NGAY = 2; // mỗi ngày kể nhiều nhất hai chuyện: còn thời gian học, và mai có cớ quay lại
  const XU = 5;
  function dsOf(p) { if (!p.ds || typeof p.ds !== 'object') p.ds = {}; const d = p.ds; if (!Array.isArray(d.the)) d.the = []; d.the = d.the.filter((id, i, a) => CHUYEN.some((c) => c.id === id) && a.indexOf(id) === i); if (!Number.isInteger(d.b) || d.b < 0) d.b = 0; return d; }
  function nay(p, homNay) {
    const d = dsOf(p), i = CHUYEN.findIndex((c) => !d.the.includes(c.id));
    if (i < 0) return { i: CHUYEN.length, so: CHUYEN.length, c: null, buoc: null, nghi: false };
    const c = CHUYEN[i], b = Math.min(d.b, c.buoc.length - 1);
    return { i, so: CHUYEN.length, c, b, buoc: c.buoc[b], dem: d.dem || 0, nghi: b === 0 && d.ngay === homNay && (d.n || 0) >= MOI_NGAY };
  }
  function tien(p, homNay) {
    const d = dsOf(p), v = nay(p, homNay); if (!v.c || v.nghi) return null;
    d.dem = 0;
    if (v.b + 1 < v.c.buoc.length) { d.b = v.b + 1; return { xongChuyen: false }; }
    d.b = 0; d.the.push(v.c.id); if (d.ngay !== homNay) { d.ngay = homNay; d.n = 0; } d.n = (d.n || 0) + 1;
    p.coins = (p.coins || 0) + XU; return { xongChuyen: true, the: v.c, xu: XU };
  }
  /** Đếm thêm một (nhặt rác). Trả { co, can, du }. */
  function dem(p, homNay) { const d = dsOf(p), v = nay(p, homNay); if (!v.buoc || !v.buoc.can) return null; d.dem = Math.min(v.buoc.can, (d.dem || 0) + 1); return { co: d.dem, can: v.buoc.can, du: d.dem >= v.buoc.can }; }
  /** Ván ô ăn quan có xu: mỗi ngày một ván. */
  function oaqXu(p, homNay) { const d = dsOf(p); if (d.oaq === homNay) return 0; d.oaq = homNay; p.coins = (p.coins || 0) + XU; return XU; }

  // ── LỜI NÓI HẰNG NGÀY ── [người hỏi, người đáp]
  const TRO_CHUYEN = [
    ['Cho mình mượn cục tẩy nhé.', 'Đây, dùng xong đưa mình.'], ['Bà mình mới gửi xoài lên.', 'Thích thế, bà bạn ở quê à?'], ['Chiều nay bạn có đi bơi không?', 'Có, mẹ mình đưa đi.'],
    ['Bài hôm qua mình chưa hiểu.', 'Lát mình chỉ cho.'], ['Tết này bạn về quê nào?', 'Mình về quê ngoại gói bánh chưng.'], ['Con mèo nhà mình đẻ ba con.', 'Cho mình sang xem với.'],
    ['Bạn vẽ báo tường xong chưa?', 'Còn thiếu cái khung hoa.'], ['Trưa nay ăn gì nhỉ?', 'Hình như có canh chua.'], ['Mưa to thế, bạn có áo mưa không?', 'Có, đi chung với mình.'],
    ['Mai trực nhật tổ nào?', 'Tổ mình, nhớ đi sớm nhé.'], ['Bạn tập đàn bầu lâu chưa?', 'Mới hai tháng, khó mà hay.'], ['Mình thuộc bài đồng dao rồi.', 'Đọc mình nghe thử đi.'],
    ['Hôm nay sinh nhật em mình.', 'Chúc em bạn mau lớn nhé.'], ['Bạn làm rơi khăn quàng này.', 'Mình cảm ơn bạn nhé.'],
  ];
  const THAY_TRO = [['Em chào {ai} ạ.', 'Chào em.'], ['Em gửi {ai} quyển vở ạ.', 'Cảm ơn em nhé.'], ['{Ai} ơi, em xách giúp ạ.', 'Em ngoan quá.']];
  const RONG = { hat: ['Rồng rắn lên mây', 'Có cây lúc lắc', 'Hỏi thăm thầy thuốc', 'Có nhà hay không?'], vang: 'Thầy thuốc đi chơi rồi.', doi: [['thay', 'Rồng rắn đi đâu?'], ['dau', 'Đi lấy thuốc cho con.'], ['thay', 'Xin khúc đuôi.'], ['dau', 'Tha hồ mà đuổi.']] };
  /** Kiểm dữ liệu chuyện: không dấu chấm than, đủ trường, mỗi câu chọn có đúng một cách hợp. */
  function kiem() {
    const loi = [];
    CHUYEN.forEach((c) => {
      if (!c.the || !c.the.vi || !c.the.en) loi.push(c.id + ': thiếu lời bưu thiếp');
      c.buoc.forEach((b, i) => { if (!b.ngan) loi.push(c.id + i + ': thiếu ngan'); if (b.loai === 'lam' ? !b.viec : !b.ai || !b.chu) loi.push(c.id + i + ': thiếu người hoặc lời'); if (b.loai === 'chon' && b.chon.filter((x) => x[1]).length !== 1) loi.push(c.id + i + ': cần đúng một cách hợp'); });
    });
    if (/!/.test(JSON.stringify([CHUYEN, TRO_CHUYEN, THAY_TRO, RONG]))) loi.push('có dấu chấm than');
    return loi;
  }
  global.EduArenaDoiSongCore = { CAN, MEP, Y_MIN, Y_MAX, duong, cat, dai, choTrong, vong, CHU_VI, OAQ, CHUYEN, MOI_NGAY, XU, nay, tien, dem, oaqXu, TRO_CHUYEN, THAY_TRO, RONG, kiem };
})(typeof window !== 'undefined' ? window : globalThis);
