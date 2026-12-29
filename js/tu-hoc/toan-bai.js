/* ============================================================
   js/tu-hoc/toan-bai.js — nội dung trang Tự học Toán (tu-hoc-toan.html): 9 lớp, mỗi lớp 8 bài trọng tâm.
   Câu hỏi do máy ra số mới mỗi lần, đáp án do máy TÍNH, câu sai lấy từ lỗi hay gặp. Hàm thuần, không gọi mạng.
   L(tên, [3 ý chính], việc nhỏ, hoạt động Thử, r => câu) ; r.n(a, b) số nguyên bất kỳ, r.c([..]) chọn một.
   so() câu có đáp án là số · ps() là phân số · ch() là chữ. Phân số viết {3/4}, trang vẽ thành hai tầng.
   Hoạt động có `giai`: vẽ ở js/tu-hoc/toan-thu.js, em kéo tới đúng các số trong `giai` là xong.
   Test: js/tu-hoc/__tests__/toan.test.js (tính lại đáp án bằng cách khác)
   ============================================================ */
(function (global) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const H = node ? require('./toan-hinh.js') : global.TuHocToanHinh;
  const S = node ? require('./soan-bai.js') : global.TuHocSoan;

  // ── Cách viết số kiểu Việt Nam ──
  const NB = '\u00a0', tron = (x) => Math.round(x * 1e6) / 1e6;
  function f(x) {
    const [a, b] = String(Math.abs(tron(x))).split('.');
    return (x < 0 ? '−' : '') + a.replace(/\B(?=(\d{3})+$)/g, NB) + (b ? ',' + b : '');
  }
  const ngoac = (x) => (x < 0 ? `(${f(x)})` : f(x));
  const mu = (n) => String(n).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const ucln = (a, b) => (b ? ucln(b, a % b) : Math.abs(a));
  const bcnn = (a, b) => a * b / ucln(a, b);
  const pso = (t, m) => (m === 1 ? f(t) : `{${t}/${m}}`);
  const gon = (t, m) => { const u = ucln(t, m); return pso(t / u, m / u); };
  /** x² + bx + c viết gọn: hệ số 1 và 0 không ghi. */
  const bac2 = (b, c) => 'x²' + (b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : f(Math.abs(b))}x` : '') + (c ? ` ${c < 0 ? '−' : '+'} ${f(Math.abs(c))}` : '');
  const bac1 = (a, b) => `${a === 1 ? '' : a === -1 ? '−' : f(a)}x` + (b ? ` ${b < 0 ? '−' : '+'} ${f(Math.abs(b))}` : '');

  // ── Dựng câu hỏi ──
  const ch = (hoi, dung, sai, vi, hinh) => ({ hoi, dung, sai: [...new Set(sai)].filter((x) => x !== dung).slice(0, 3), vi, hinh: hinh || '' });
  /** Đáp án là số. Thiếu câu sai thì thêm số gần đó. dv = đơn vị viết sau số. */
  function so(hoi, dung, sai, vi, dv = '', hinh = '') {
    const le = (String(tron(dung)).split('.')[1] || '').length, b = 10 ** -le;
    const ds = [...new Set([...sai, dung + b, dung - b, dung + 2 * b, dung + 10 * b, dung + 3 * b].map(tron))].filter((x) => Number.isFinite(x) && x !== tron(dung) && (dung < 0 || x >= 0 || sai.includes(x)));
    const w = (x) => f(x) + (dv ? NB + dv : '');
    return { hoi, dung: w(dung), sai: ds.slice(0, 3).map(w), vi, hinh };
  }
  /** Đáp án là phân số [tử, mẫu] (rút gọn khi hiện). Câu sai bằng giá trị với đáp án thì bỏ. */
  function ps(hoi, [t, m], sai, vi) {
    const gt = new Set([t / m]), ds = [];
    for (const [a, b] of [...sai, [t + 1, m], [t + 2, m], [t, m + 1], [t + 3, m]]) if (b > 0 && a > 0 && !gt.has(a / b)) { gt.add(a / b); ds.push(gon(a, b)); }
    return { hoi, dung: gon(t, m), sai: ds.slice(0, 3), vi, hinh: '' };
  }

  const L = (ten, hoc, chuanBi, thu, ra) => ({ ten, hoc, chuanBi, thu, ra });
  const n = (hoi, nhom, mon) => ({ kieu: 'nhom', hoi, nhom, mon });
  const t = (hoi, buoc) => ({ kieu: 'thuTu', hoi, buoc });
  const keo = (kieu, hoi, giai, xong, them) => ({ kieu, hoi, giai, xong, ...them });
  const BO3 = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25]];
  const nhanBang = (ds) => (r) => { const a = r.c(ds), b = r.n(2, 10); return so(`${a} × ${b} = ?`, a * b, [a * (b + 1), a * (b - 1), a + b], `${a} × ${b} là ${b} lần số ${a}. ${a} × ${b - 1} = ${a * (b - 1)}, thêm ${a} nữa là ${a * b}.`); };
  const dau = (a, b) => (a > b ? '>' : a < b ? '<' : '=');

  const LOP = {
    1: [['Số và phép tính', 6], ['Hình và giờ', 8]],
    2: [['Phép tính', 6], ['Đo lường', 8]],
    3: [['Phép tính', 6], ['Hình học', 8]],
    4: [['Số tự nhiên', 4], ['Phân số', 6], ['Hình học và bài toán có lời', 8]],
    5: [['Phân số và số thập phân', 5], ['Hình học và chuyển động', 8]],
    6: [['Số tự nhiên', 4], ['Số nguyên và phân số', 7], ['Xác suất', 8]],
    7: [['Số hữu tỉ, số thực', 5], ['Hình học', 7], ['Biểu thức', 8]],
    8: [['Đa thức và phương trình', 4], ['Hàm số', 5], ['Hình học', 7], ['Xác suất', 8]],
    9: [['Phương trình và hàm số', 5], ['Hình học', 8]],
  };

  const BAI = {
    1: [
      L('Đếm các số đến 10', ['Đếm từng vật một, mỗi vật chỉ đếm một lần', 'Số cuối cùng em đếm là số vật có tất cả', 'Đếm thêm một thì được số liền sau'], 'Đếm số bậc thang hoặc số ghế trong nhà',
        keo('tach', 'Kéo để có 7 chấm xanh.', [7], 'Có 7 chấm xanh và 3 chấm vàng. Tất cả là 10.', { tong: 10 }),
        (r) => { const a = r.n(1, 10); return so('Có bao nhiêu chấm tròn?', a, [a + 1, a - 1, a + 2], `Em chỉ vào từng chấm và đếm. Đếm đến ${a} là hết.`, '', H.cham(a)); }),
      L('So sánh hai số', ['Số nào đếm sau thì lớn hơn', 'Dấu > là lớn hơn, dấu < là bé hơn, dấu = là bằng nhau', 'Đầu nhọn của dấu chỉ vào số bé'], 'Tìm hai nhóm đồ vật, xem nhóm nào nhiều hơn',
        n('Số này bé hơn 5 hay lớn hơn 5?', ['Bé hơn 5', 'Lớn hơn 5'], [['3', 0, 'Đếm 3 trước rồi mới tới 5.'], ['8', 1, 'Đếm qua 5 rồi mới tới 8.'], ['0', 0, '0 là không có gì.'], ['6', 1, '6 đứng ngay sau 5.'], ['4', 0, '4 đứng ngay trước 5.'], ['10', 1, 'Đếm qua 5 rồi mới tới 10.']]),
        (r) => { const a = r.n(0, 10), b = r.c([a, r.n(0, 10), r.n(0, 10), r.n(0, 10)]); return ch(`Dấu nào đúng? ${a} … ${b}`, dau(a, b), ['>', '<', '='], a === b ? 'Hai số giống nhau nên dùng dấu =.' : `Đếm tới ${Math.min(a, b)} trước, tới ${Math.max(a, b)} sau. Vậy ${Math.max(a, b)} lớn hơn.`); }),
      L('Tách số trong phạm vi 10', ['Một số tách được thành hai phần', 'Gộp hai phần lại thì được số ban đầu', 'Có nhiều cách tách một số'], 'Lấy 6 chiếc thìa, chia vào hai cốc theo nhiều cách',
        keo('tach', 'Tách 8 chấm thành 5 chấm xanh và 3 chấm vàng.', [5], '8 gồm 5 và 3.', { tong: 8 }),
        (r) => { const a = r.n(3, 10), b = r.n(1, a - 1); return so(`${a} gồm ${b} và mấy?`, a - b, [a - b + 1, a - b - 1, a + b], `Có ${a}, bớt ra ${b} thì còn ${a - b}. Gộp lại: ${b} + ${a - b} = ${a}.`); }),
      L('Phép cộng trong phạm vi 10', ['Cộng là gộp lại', 'Đếm tiếp từ số lớn thì nhanh hơn', 'Đổi chỗ hai số, tổng không đổi'], 'Đếm số người nhà ngồi hai bên bàn ăn rồi cộng lại',
        keo('tia', 'Đang ở số 4. Cộng thêm 3 thì tới số nào? Kéo tới đó.', [7], '4 + 3 = 7. Từ 4 nhảy ba bước tới 7.', { min: 0, max: 10, buoc: 1, tu: 4 }),
        (r) => { const a = r.n(1, 9), b = r.n(1, 10 - a); return so(`${a} + ${b} = ?`, a + b, [a + b + 1, a + b - 1, Math.abs(a - b)], `Từ ${Math.max(a, b)} em đếm tiếp ${Math.min(a, b)} số nữa thì tới ${a + b}.`); }),
      L('Phép trừ trong phạm vi 10', ['Trừ là bớt đi', 'Đếm lùi để tìm số còn lại', 'Trừ đi 0 thì số không đổi'], 'Có 5 quả, ăn 2 quả thì còn mấy quả?',
        keo('tia', 'Đang ở số 9. Bớt đi 4 thì về số nào? Kéo tới đó.', [5], '9 − 4 = 5. Từ 9 lùi bốn bước về 5.', { min: 0, max: 10, buoc: 1, tu: 9 }),
        (r) => { const a = r.n(2, 10), b = r.n(1, a); return so(`${a} − ${b} = ?`, a - b, [a - b + 1, a - b - 1, a + b], `Từ ${a} em đếm lùi ${b} số thì tới ${a - b}. Thử lại: ${a - b} + ${b} = ${a}.`); }),
      L('Các số đến 100', ['10 đơn vị là 1 chục', 'Số bên trái chỉ chục, số bên phải chỉ đơn vị', 'So sánh hai số thì xem chục trước'], 'Bó bút chì thành từng chục rồi đếm',
        keo('chuc', 'Xếp số 34: mấy chục, mấy đơn vị?', [0, 3, 4], '34 gồm 3 chục và 4 đơn vị.'),
        (r) => { const a = r.n(1, 9), b = r.n(1, 9); return so(`Số gồm ${a} chục và ${b} đơn vị là số nào?`, a * 10 + b, [b * 10 + a, a + b, a * 10 + b + 10], `${a} chục là ${a * 10}. Thêm ${b} đơn vị thì được ${a * 10 + b}.`); }),
      L('Hình tròn, hình vuông, hình tam giác', ['Hình tam giác có 3 cạnh', 'Hình vuông có 4 cạnh dài bằng nhau', 'Hình tròn không có cạnh, lăn được'], 'Tìm trong nhà 3 vật có dạng hình tròn',
        n('Vật này giống hình gì?', ['Hình tròn', 'Hình vuông', 'Hình tam giác'], [['Mặt đồng xu', 0, 'Đồng xu tròn.'], ['Viên gạch lát nền có 4 cạnh bằng nhau', 1, 'Bốn cạnh bằng nhau là hình vuông.'], ['Lá cờ có 3 cạnh', 2, 'Ba cạnh là hình tam giác.'], ['Bánh xe đạp', 0, 'Bánh xe tròn nên lăn được.'], ['Ô trên bàn cờ', 1, 'Mỗi ô có 4 cạnh bằng nhau.']]),
        (r) => { const k = r.c(['tron', 'vuong', 'tamgiac', 'chunhat']), T = { tron: 'Hình tròn', vuong: 'Hình vuông', tamgiac: 'Hình tam giác', chunhat: 'Hình chữ nhật' }, V = { tron: 'Hình này tròn đều, không có cạnh.', vuong: 'Hình này có 4 cạnh dài bằng nhau và 4 góc vuông.', tamgiac: 'Hình này có 3 cạnh.', chunhat: 'Hình này có 4 góc vuông, hai cạnh dài và hai cạnh ngắn.' }; return ch('Đây là hình gì?', T[k], Object.keys(T).filter((x) => !(k === 'vuong' && x === 'chunhat')).map((x) => T[x]), V[k], H.dang(k, r.c([0, 1, 2, 3]))); }),
      L('Xem giờ đúng', ['Kim ngắn chỉ giờ, kim dài chỉ phút', 'Kim dài chỉ số 12 là giờ đúng', 'Kim ngắn chỉ số nào thì là giờ đó'], 'Xem đồng hồ lúc em đi ngủ',
        keo('dongHo', 'Chỉnh đồng hồ thành 7 giờ.', [7, 0], 'Kim ngắn chỉ số 7, kim dài chỉ số 12: 7 giờ.', { gioDung: true }),
        (r) => { const g = r.n(1, 12); return ch('Đồng hồ chỉ mấy giờ?', `${g} giờ`, [`${g % 12 + 1} giờ`, `${(g + 10) % 12 + 1} giờ`, g === 12 ? '6 giờ' : '12 giờ'], `Kim dài chỉ số 12. Kim ngắn chỉ số ${g}. Vậy là ${g} giờ.`, H.dongHo(g, 0)); }),
    ],
    2: [
      L('Cộng có nhớ trong phạm vi 20', ['Tách một số để làm tròn 10', 'Lấy 10 cộng phần còn lại', 'Ví dụ 8 + 5 = 8 + 2 + 3 = 13'], 'Nhẩm 9 + 6 bằng cách làm tròn 10',
        keo('tia', 'Tính 8 + 5. Từ 8 đi 2 bước tới 10, rồi đi thêm 3 bước.', [13], '8 + 2 = 10, 10 + 3 = 13.', { min: 0, max: 20, buoc: 1, tu: 8 }),
        (r) => { const a = r.n(6, 9), b = r.n(11 - a, 9), k = 10 - a; return so(`${a} + ${b} = ?`, a + b, [a + b - 1, a + b + 1, a + b - 10], `Tách ${b} thành ${k} và ${b - k}. ${a} + ${k} = 10, 10 + ${b - k} = ${a + b}.`); }),
      L('Trừ có nhớ trong phạm vi 20', ['Trừ để về 10 trước', 'Rồi trừ tiếp phần còn lại', 'Thử lại bằng phép cộng'], 'Nhẩm 15 − 8 rồi thử lại bằng phép cộng',
        keo('tia', 'Tính 13 − 5. Từ 13 lùi 3 bước về 10, rồi lùi thêm 2 bước.', [8], '13 − 3 = 10, 10 − 2 = 8.', { min: 0, max: 20, buoc: 1, tu: 13 }),
        (r) => { const a = r.n(11, 18), k = a - 10, b = r.n(k + 1, 9); return so(`${a} − ${b} = ?`, a - b, [a - b + 1, a - b - 1, 10 - k + b], `${a} − ${k} = 10. Còn phải trừ ${b - k}: 10 − ${b - k} = ${a - b}.`); }),
      L('Các số đến 1000', ['10 chục là 1 trăm, 10 trăm là 1 nghìn', 'Đọc từ trái sang: trăm, chục, đơn vị', 'So sánh thì xem hàng trăm trước'], 'Đọc số trang của một cuốn sách dày',
        keo('chuc', 'Xếp số 253.', [2, 5, 3], '253 gồm 2 trăm, 5 chục và 3 đơn vị.'),
        (r) => { const a = r.n(1, 9), b = r.n(0, 9), c = r.n(1, 9); return so(`Số gồm ${a} trăm, ${b} chục và ${c} đơn vị là số nào?`, a * 100 + b * 10 + c, [a * 100 + c * 10 + b, c * 100 + b * 10 + a, a * 10 + b + c], `${a * 100} + ${b * 10} + ${c} = ${a * 100 + b * 10 + c}.${b ? '' : ' Không có chục nào thì viết số 0 ở giữa.'}`); }),
      L('Cộng, trừ có nhớ trong phạm vi 100', ['Đặt thẳng cột: đơn vị dưới đơn vị, chục dưới chục', 'Tính cột đơn vị trước', 'Nhớ 1 sang cột chục khi đủ 10'], 'Cộng tuổi của hai người trong nhà',
        t('Tính 47 + 25. Bấm các bước theo thứ tự.', ['Viết 25 dưới 47 cho thẳng cột', 'Cộng cột đơn vị: 7 + 5 = 12', 'Viết 2, nhớ 1 sang cột chục', 'Cộng cột chục: 4 + 2 + 1 = 7', 'Đọc kết quả: 72']),
        (r) => { if (r.n(0, 1)) { const a = r.n(1, 6) * 10 + r.n(3, 9), d = a % 10, b = r.n(1, 9 - Math.floor(a / 10) - 1) * 10 + r.n(10 - d, 9); return so(`${a} + ${b} = ?`, a + b, [a + b - 10, a + b + 10, a + b + 1], `Cột đơn vị: ${d} + ${b % 10} = ${d + b % 10}, viết ${(d + b % 10) % 10} nhớ 1. Cột chục cộng thêm 1. Kết quả là ${a + b}.`); }
          const c = r.n(3, 9) * 10 + r.n(0, 7), e = r.n(1, Math.floor(c / 10) - 1) * 10 + r.n(c % 10 + 1, 9); return so(`${c} − ${e} = ?`, c - e, [c - e + 10, c - e + 1, c - e - 1], `${c % 10} không trừ được ${e % 10}, lấy ${10 + c % 10} − ${e % 10} = ${10 + c % 10 - e % 10}, nhớ 1. Kết quả là ${c - e}.`); }),
      L('Bảng nhân 2 và bảng nhân 5', ['Nhân là cộng nhiều số bằng nhau', '2 × 4 là lấy số 2 bốn lần', 'Kết quả bảng 5 luôn kết thúc bằng 0 hoặc 5'], 'Đếm số ngón tay của 4 bàn tay bằng phép nhân',
        keo('bang', 'Xếp 4 hàng, mỗi hàng 5 ô.', [5, 4], '5 × 4 = 20. Lấy 5 bốn lần.'), nhanBang([2, 5])),
      L('Bảng chia 2 và bảng chia 5', ['Chia là chia đều', 'Chia ngược lại với nhân', 'Biết 5 × 3 = 15 thì 15 : 5 = 3'], 'Chia 10 viên kẹo cho 2 người',
        keo('bang', 'Có 15 ô, mỗi hàng 5 ô. Được mấy hàng?', [5, 3], '15 : 5 = 3 vì 5 × 3 = 15.'),
        (r) => { const a = r.c([2, 5]), b = r.n(1, 10); return so(`${a * b} : ${a} = ?`, b, [b + 1, b - 1, a * b - a], `Vì ${a} × ${b} = ${a * b} nên ${a * b} : ${a} = ${b}.`); }),
      L('Mét, đề-xi-mét, xăng-ti-mét', ['1 m = 10 dm = 100 cm', '1 dm = 10 cm', 'Chọn đơn vị hợp với vật cần đo'], 'Đo chiều dài quyển vở bằng thước',
        n('Đo vật này bằng đơn vị nào thì hợp?', ['Xăng-ti-mét', 'Mét'], [['Cái tẩy', 0, 'Cái tẩy ngắn, đo bằng cm.'], ['Chiều dài lớp học', 1, 'Lớp học dài nhiều mét.'], ['Bút chì', 0, 'Bút chì dài chừng 18 cm.'], ['Cây bàng ở sân', 1, 'Cây cao nhiều mét.'], ['Quyển vở', 0, 'Vở dài hơn 20 cm một chút.'], ['Sân bóng', 1, 'Sân bóng rất dài.']]),
        (r) => { const a = r.n(2, 9), [x, y, k] = r.c([['dm', 'cm', 10], ['m', 'dm', 10], ['m', 'cm', 100]]); return so(`${a} ${x} = ? ${y}`, a * k, [a, a * (k === 10 ? 100 : 10), a + 10], `1 ${x} = ${k} ${y}. Vậy ${a} ${x} = ${a} × ${k} = ${a * k} ${y}.`, y); }),
      L('Xem đồng hồ: 15 phút, 30 phút', ['1 giờ có 60 phút', 'Kim dài chỉ số 3 là 15 phút', 'Kim dài chỉ số 6 là 30 phút, còn gọi là rưỡi'], 'Ghi lại giờ em bắt đầu và kết thúc bữa tối',
        keo('dongHo', 'Chỉnh đồng hồ thành 8 giờ 30 phút.', [8, 30], '8 giờ 30 phút, còn gọi là 8 giờ rưỡi.'),
        (r) => { const g = r.n(1, 12), p = r.c([15, 30]), v = (a, b) => `${a} giờ ${b} phút`; return ch('Đồng hồ chỉ mấy giờ?', v(g, p), [v(g, 45 - p), v(g % 12 + 1, p), v((g + 10) % 12 + 1, p)], `Kim dài chỉ số ${p / 5} là ${p} phút. Kim ngắn ${p === 30 ? `ở giữa số ${g} và số ${g % 12 + 1}` : `vừa đi qua số ${g}`}. Vậy là ${v(g, p)}.`, H.dongHo(g, p)); }),
    ],
    3: [
      L('Bảng nhân 3, 4, 6', ['Mỗi lần thêm một hàng là cộng thêm một số', 'Đổi chỗ hai số, tích không đổi', 'Quên thì lấy phép tính gần đó rồi cộng thêm'], 'Đọc bảng nhân 6 cho người nhà nghe',
        keo('bang', 'Xếp hình 6 × 7: mỗi hàng 6 ô, có 7 hàng.', [6, 7], '6 × 7 = 42.'), nhanBang([3, 4, 6])),
      L('Bảng nhân 7, 8, 9', ['Tách số lớn ra để nhẩm: 8 × 7 = 8 × 5 + 8 × 2', 'Nhân 9 thì nhân 10 rồi bớt đi một lần', 'Tích của bảng 9 có tổng các chữ số bằng 9'], 'Nhẩm 9 × 6 bằng cách lấy 60 bớt 6',
        keo('bang', 'Xếp hình 8 × 7: mỗi hàng 8 ô, có 7 hàng.', [8, 7], '8 × 7 = 8 × 5 + 8 × 2 = 40 + 16 = 56.'), nhanBang([7, 8, 9])),
      L('Phép chia có dư', ['Số dư là phần còn lại không chia đều được', 'Số dư luôn bé hơn số chia', 'Thử lại: thương × số chia + số dư = số bị chia'], 'Chia 17 viên bi cho 3 bạn, còn dư mấy viên?',
        t('Tính 17 : 5. Bấm các bước theo thứ tự.', ['Tìm trong bảng nhân 5 số gần 17 nhất mà không vượt quá', '5 × 3 = 15, vậy được 3', 'Lấy 17 − 15 = 2', 'Xem 2 có bé hơn 5 không', 'Kết luận: 17 : 5 = 3 dư 2']),
        (r) => { const b = r.n(3, 9), q = r.n(2, 9), d = r.n(1, b - 1), v = (x, y) => `${x} dư ${y}`; return ch(`${b * q + d} : ${b} = ?`, v(q, d), [v(q - 1, d + b), v(q, d === 1 ? 2 : d - 1), v(q + 1, d)], `${b} × ${q} = ${b * q}. ${b * q + d} − ${b * q} = ${d}. Số dư ${d} bé hơn ${b}, vậy là đúng.`); }),
      L('Một phần mấy', ['Chia đều thành mấy phần thì mỗi phần là một phần mấy', '{1/4} là một trong bốn phần bằng nhau', 'Tìm {1/4} của một số thì lấy số đó chia cho 4'], 'Gấp tờ giấy thành 4 phần bằng nhau, tô một phần',
        keo('phanSo', 'Tô {1/4} của thanh có 12 ô.', [3], '12 : 4 = 3. Tô 3 ô là {1/4} của 12 ô.', { mau: 12, dich: [1, 4] }),
        (r) => { const m = r.n(2, 9), k = r.n(2, 9); return so(`{1/${m}} của ${m * k} là bao nhiêu?`, k, [m * k - m, k + 1, m], `Chia ${m * k} thành ${m} phần bằng nhau: ${m * k} : ${m} = ${k}.`); }),
      L('Tính giá trị biểu thức', ['Có ngoặc thì tính trong ngoặc trước', 'Nhân, chia làm trước; cộng, trừ làm sau', 'Chỉ có cộng trừ thì tính từ trái sang phải'], 'Tự viết một biểu thức có cả nhân và cộng rồi tính',
        n('Phép tính nào làm trước?', ['Cộng hoặc trừ trước', 'Nhân hoặc chia trước'], [['5 + 3 × 2', 1, 'Không có ngoặc nên nhân trước.'], ['(5 + 3) × 2', 0, 'Phép cộng nằm trong ngoặc.'], ['20 − 12 : 4', 1, 'Chia trước, trừ sau.'], ['(20 − 12) : 4', 0, 'Phép trừ nằm trong ngoặc.'], ['6 × 4 + 1', 1, 'Nhân trước, cộng sau.']]),
        (r) => { const a = r.n(2, 20), b = r.n(2, 9), c = r.n(2, 9); return r.n(0, 1) ? so(`${a} + ${b} × ${c} = ?`, a + b * c, [(a + b) * c, a + b + c, a * b + c], `Nhân trước: ${b} × ${c} = ${b * c}. Rồi cộng: ${a} + ${b * c} = ${a + b * c}.`) : so(`(${a} + ${b}) × ${c} = ?`, (a + b) * c, [a + b * c, a + b + c, a * c + b], `Trong ngoặc trước: ${a} + ${b} = ${a + b}. Rồi nhân: ${a + b} × ${c} = ${(a + b) * c}.`); }),
      L('Nhân số có hai chữ số với số có một chữ số', ['Tách thành chục và đơn vị rồi nhân từng phần', 'Cộng hai kết quả lại', 'Khi đặt tính, nhân từ phải sang trái, nhớ sang cột bên'], 'Tính 24 × 3 bằng cách tách 20 và 4',
        keo('tachNhan', 'Tính 14 × 6. Kéo vạch để tách 14 thành 10 và 4.', [10], '10 × 6 = 60, 4 × 6 = 24. Cộng lại được 84.', { a: 14, b: 6 }),
        (r) => { const c = r.n(1, 9), d = r.n(2, 9), b = r.n(3, 9), a = c * 10 + d; return so(`${a} × ${b} = ?`, a * b, [c * 10 * b + d, a * b - 10, a * b + b], `${c * 10} × ${b} = ${c * 10 * b}, ${d} × ${b} = ${d * b}. Cộng lại: ${a * b}.`); }),
      L('Chu vi hình chữ nhật', ['Chu vi là độ dài đi một vòng quanh hình', 'Hình chữ nhật có 2 cạnh dài và 2 cạnh rộng', 'Chu vi = (dài + rộng) × 2, cùng đơn vị đo'], 'Đo rồi tính chu vi mặt bàn học',
        t('Tính chu vi hình chữ nhật dài 8 cm, rộng 5 cm.', ['Xem hai số đo đã cùng đơn vị chưa', 'Cộng dài và rộng: 8 + 5 = 13', 'Nhân 2: 13 × 2 = 26', 'Ghi đơn vị: 26 cm']),
        (r) => { const b = r.n(2, 9), a = r.n(b + 1, 15); return so(`Hình chữ nhật dài ${a} cm, rộng ${b} cm. Chu vi là bao nhiêu?`, (a + b) * 2, [a + b, a * b, a * 2 + b], `(${a} + ${b}) × 2 = ${(a + b) * 2}. Nhớ nhân 2 vì có hai cạnh dài và hai cạnh rộng.`, 'cm'); }),
      L('Diện tích hình chữ nhật', ['Diện tích là phần mặt mà hình che kín', 'Đếm số ô vuông 1 cm² xếp kín hình', 'Diện tích = dài × rộng'], 'Đếm số viên gạch trên nền phòng bằng phép nhân',
        keo('bang', 'Xếp hình chữ nhật dài 9 ô, rộng 4 ô.', [9, 4], 'Có 9 × 4 = 36 ô. Diện tích là 36 cm².'),
        (r) => { const b = r.n(2, 9), a = r.n(b + 1, 12); return so(`Hình chữ nhật dài ${a} cm, rộng ${b} cm. Diện tích là bao nhiêu?`, a * b, [(a + b) * 2, a + b, a * b + b], `${a} × ${b} = ${a * b}. Mỗi hàng ${a} ô vuông, có ${b} hàng.`, 'cm²'); }),
    ],
    4: [
      L('Giá trị của chữ số trong số lớn', ['Mỗi chữ số có giá trị theo hàng nó đứng', 'Dịch sang trái một hàng thì gấp 10 lần', 'Tách từng lớp ba chữ số cho dễ đọc'], 'Đọc to giá tiền của một món đồ đắt',
        n('Chữ số 5 đứng ở hàng nào?', ['Hàng nghìn', 'Hàng chục nghìn', 'Hàng trăm nghìn'], [['5 214', 0, '5 214 có 5 nghìn.'], ['52 140', 1, '52 140 có 5 chục nghìn.'], ['521 400', 2, '521 400 có 5 trăm nghìn.'], ['345 012', 0, 'Lớp nghìn là 345, số 5 ở cuối lớp nên là hàng nghìn.'], ['159 300', 1, 'Lớp nghìn là 159, số 5 ở giữa.']]),
        (r) => { const cs = S.xao([1, 2, 3, 4, 5, 6, 7, 8, 9], r.so).slice(0, 6), v = r.n(1, 5), k = 10 ** (5 - v), N = +cs.join(''); return so(`Trong số ${f(N)}, chữ số ${cs[v]} có giá trị là bao nhiêu?`, cs[v] * k, [cs[v] * k * 10, k === 1 ? cs[v] * 100 : cs[v] * k / 10, k === 1 ? cs[v] * 1000 : cs[v]], `Chữ số ${cs[v]} đứng ở hàng ${['đơn vị', 'chục', 'trăm', 'nghìn', 'chục nghìn'][5 - v]}, nên có giá trị ${f(cs[v] * k)}.`); }),
      L('Nhân với số có hai chữ số', ['Tách số nhân thành chục và đơn vị', 'Nhân từng phần rồi cộng lại', 'Tích riêng thứ hai lùi sang trái một cột'], 'Tính 23 × 14 bằng hai cách',
        keo('tachNhan', 'Tính 23 × 14. Kéo vạch để tách 23 thành 20 và 3.', [20], '20 × 14 = 280, 3 × 14 = 42. Cộng lại được 322.', { a: 23, b: 14 }),
        (r) => { const a = r.n(12, 49), c = r.n(1, 3), d = r.n(2, 9), b = c * 10 + d; return so(`${a} × ${b} = ?`, a * b, [a * d + a * c, a * b + 10, a * b - a], `${a} × ${d} = ${f(a * d)}, ${a} × ${c * 10} = ${f(a * c * 10)}. Cộng lại: ${f(a * b)}.`); }),
      L('Chia cho số có hai chữ số', ['Ước lượng thương bằng cách làm tròn số chia', 'Nhân thử lại xem có vượt quá không', 'Số dư luôn bé hơn số chia'], 'Lấy 96 : 24, đoán trước rồi tính',
        t('Tính 161 : 23. Bấm các bước theo thứ tự.', ['Làm tròn: 160 : 20 được khoảng 8', 'Thử 23 × 8 = 184, lớn hơn 161', 'Bớt xuống 7: 23 × 7 = 161', 'Lấy 161 − 161 = 0, chia hết', 'Kết quả là 7']),
        (r) => { const b = r.n(12, 45), q = r.n(3, 25); return so(`${f(b * q)} : ${b} = ?`, q, [q + 1, q - 1, q + 10], `Thử lại: ${b} × ${q} = ${f(b * q)}. Vậy thương là ${q}.`); }),
      L('Trung bình cộng', ['Cộng tất cả lại rồi chia cho số các số', 'Trung bình cộng là mức khi chia đều', 'Trung bình cộng nằm giữa số bé nhất và số lớn nhất'], 'Tính trung bình số trang em đọc trong 3 ngày',
        t('Tìm trung bình cộng của 6, 9 và 12.', ['Đếm xem có mấy số: 3 số', 'Cộng lại: 6 + 9 + 12 = 27', 'Chia cho 3: 27 : 3 = 9', 'Kiểm tra: 9 nằm giữa 6 và 12']),
        (r) => { const m = r.n(8, 40), d = r.n(1, 7), e = r.n(1, 7), a = m - d, b = m + e, c = m + d - e; return so(`Trung bình cộng của ${a}, ${b} và ${c} là bao nhiêu?`, m, [3 * m, b, m + 2], `${a} + ${b} + ${c} = ${3 * m}. Có 3 số nên ${3 * m} : 3 = ${m}.`); }),
      L('Phân số bằng nhau', ['Nhân cả tử và mẫu với cùng một số thì phân số không đổi', 'Chia cả tử và mẫu cho cùng một số cũng vậy', 'Rút gọn là chia tới khi không chia được nữa'], 'Tìm 3 phân số bằng {1/2}',
        keo('phanSo', 'Tô sao cho bằng {2/3}. Thanh có 12 ô.', [8], '{8/12} = {2/3}, vì 2 × 4 = 8 và 3 × 4 = 12.', { mau: 12, dich: [2, 3] }),
        (r) => { const b = r.n(3, 9), a = r.n(1, b - 1), k = r.n(2, 5); return ch(`Phân số nào bằng {${a}/${b}}?`, `{${a * k}/${b * k}}`, [`{${a + k}/${b + k}}`, `{${a * k}/${b}}`, `{${a}/${b * k}}`], `Nhân cả tử và mẫu với ${k}: {${a}/${b}} = {${a * k}/${b * k}}.`); }),
      L('Cộng, trừ phân số cùng mẫu', ['Các phần bằng nhau thì đếm chung được', 'Cộng hoặc trừ tử số, giữ nguyên mẫu số', 'Rút gọn kết quả nếu được'], 'Cắt bánh thành 8 phần, ăn {2/8} rồi {3/8}, tất cả là bao nhiêu?',
        keo('phanSo', 'Tô kết quả của {2/8} + {3/8}.', [5], '2 phần thêm 3 phần là 5 phần. Mỗi phần vẫn là {1/8}.', { mau: 8 }),
        (r) => { const m = r.n(5, 15); if (r.n(0, 1)) { const a = r.n(1, m - 2), b = r.n(1, m - 1 - a); return ps(`{${a}/${m}} + {${b}/${m}} = ?`, [a + b, m], [[a + b, 2 * m], [a + b + 1, m]], `Giữ mẫu ${m}, cộng tử: ${a} + ${b} = ${a + b}. Kết quả là {${a + b}/${m}}${ucln(a + b, m) > 1 ? `, rút gọn được ${gon(a + b, m)}` : ''}.`); }
          const a = r.n(3, m - 1), b = r.n(1, a - 1); return ps(`{${a}/${m}} − {${b}/${m}} = ?`, [a - b, m], [[a + b, m], [a - b, 2 * m]], `Giữ mẫu ${m}, trừ tử: ${a} − ${b} = ${a - b}. Kết quả là {${a - b}/${m}}${ucln(a - b, m) > 1 ? `, rút gọn được ${gon(a - b, m)}` : ''}.`); }),
      L('Góc nhọn, góc vuông, góc tù, góc bẹt', ['Góc vuông bằng 90°', 'Góc nhọn bé hơn 90°, góc tù lớn hơn 90° và bé hơn 180°', 'Góc bẹt bằng 180°, hai cạnh thẳng hàng'], 'Tìm 3 góc vuông trong phòng',
        keo('goc', 'Mở góc thành góc tù 120°.', [120], '120° lớn hơn 90° và bé hơn 180° nên là góc tù.'),
        (r) => { const g = r.c([90, 180, r.n(3, 17) * 5, r.n(3, 17) * 5, r.n(19, 34) * 5, r.n(19, 34) * 5]), T = ['Góc nhọn', 'Góc vuông', 'Góc tù', 'Góc bẹt'], k = g < 90 ? 0 : g === 90 ? 1 : g < 180 ? 2 : 3; return ch(`Góc ${g}° là góc gì?`, T[k], T, ['Góc này bé hơn 90°.', 'Góc 90° là góc vuông, như góc quyển vở.', 'Góc này lớn hơn 90° và bé hơn 180°.', 'Hai cạnh tạo thành đường thẳng.'][k], H.goc(g)); }),
      L('Tìm hai số khi biết tổng và hiệu', ['Số lớn = (tổng + hiệu) : 2', 'Số bé = (tổng − hiệu) : 2', 'Thử lại bằng cách cộng hai số'], 'Hai người nhà hơn kém nhau mấy tuổi? Tính từ tổng và hiệu',
        t('Tổng hai số là 20, hiệu là 4. Tìm hai số.', ['Bớt phần hơn: 20 − 4 = 16', 'Giờ hai phần bằng nhau, chia 2: 16 : 2 = 8', 'Số bé là 8', 'Số lớn: 8 + 4 = 12', 'Thử lại: 12 + 8 = 20']),
        (r) => { const b = r.n(5, 40), d = r.n(2, 20), a = b + d, lon = r.n(0, 1); return so(`Tổng hai số là ${a + b}, hiệu là ${d}. Số ${lon ? 'lớn' : 'bé'} là bao nhiêu?`, lon ? a : b, [lon ? b : a, a + b - d, lon ? a + d : b + d], lon ? `(${a + b} + ${d}) : 2 = ${a}.` : `(${a + b} − ${d}) : 2 = ${b}.`); }),
    ],
    5: [
      L('Cộng phân số khác mẫu', ['Phải đổi về cùng mẫu số trước', 'Rồi cộng tử số, giữ nguyên mẫu', 'Không cộng mẫu với mẫu'], 'Tính {1/2} + {1/4} rồi vẽ hình để kiểm tra',
        keo('phanSo', 'Tô kết quả của {1/2} + {1/3}. Đổi về mẫu 6 trước.', [5], '{3/6} + {2/6} = {5/6}.', { mau: 6 }),
        (r) => { const b = r.n(2, 6), d = r.c([2, 3, 4, 5, 6, 7].filter((x) => x !== b)), a = r.n(1, b - 1), c = r.n(1, d - 1), m = bcnn(b, d), x = a * m / b, y = c * m / d; return ps(`{${a}/${b}} + {${c}/${d}} = ?`, [x + y, m], [[a + c, b + d], [a + c, m], [x + y + 1, m]], `Đổi về mẫu ${m}: {${x}/${m}} + {${y}/${m}} = {${x + y}/${m}}${ucln(x + y, m) > 1 ? ` = ${gon(x + y, m)}` : ''}.`); }),
      L('Số thập phân', ['Sau dấu phẩy là phần mười, phần trăm, phần nghìn', 'So sánh phần nguyên trước, rồi từng hàng sau dấu phẩy', 'Thêm 0 vào cuối phần thập phân thì số không đổi'], 'Tìm 3 số thập phân trên nhãn hàng hoá',
        keo('tia', 'Kéo tới số 0,7.', [0.7], '0,7 là {7/10}, nằm giữa 0,5 và 1.', { min: 0, max: 1, buoc: 0.1 }),
        (r) => { if (r.n(0, 1)) { const a = r.n(11, 99); return so(`Viết {${a}/100} thành số thập phân.`, a / 100, [a / 10, a / 1000, a], `Mẫu 100 có hai chữ số 0 nên phần thập phân có hai chữ số: ${f(a / 100)}.`); }
          const x = r.n(1, 9), a = x / 10, b = r.n(x * 10 - 8, x * 10 + 9) / 100; return ch(`Dấu nào đúng? ${f(a)} … ${f(b)}`, dau(a, b), ['>', '<', '='], `Viết ${f(a)} thành 0,${x}0 để hai số cùng có hai chữ số sau dấu phẩy, rồi so sánh.`); }),
      L('Cộng, trừ số thập phân', ['Đặt dấu phẩy thẳng cột', 'Thiếu chữ số thì thêm 0 vào cuối', 'Tính như số tự nhiên rồi hạ dấu phẩy xuống'], 'Cộng giá hai món đồ có số thập phân trên hoá đơn',
        t('Tính 2,5 + 1,34.', ['Viết 2,5 thành 2,50', 'Đặt dấu phẩy thẳng cột', 'Cộng: 250 + 134 = 384', 'Hạ dấu phẩy thẳng cột: 3,84']),
        (r) => { const a = r.n(12, 95), b = r.n(101, 899); if (r.n(0, 1)) return so(`${f(a / 10)} + ${f(b / 100)} = ?`, tron(a / 10 + b / 100), [tron((a + b) / 100), tron(a / 10 + b / 100 + 0.1), tron((a + b) / 10)], `Viết ${f(a / 10)} thành ${Math.floor(a / 10)},${a % 10}0 rồi cộng thẳng cột: ${f(a / 10 + b / 100)}.`);
          const x = r.n(50, 95) / 10, y = r.n(101, 489) / 100; return so(`${f(x)} − ${f(y)} = ?`, tron(x - y), [tron(x - y + 0.1), tron(x - y + 1), tron(x + y)], `Viết thêm 0 vào ${f(x)} rồi trừ thẳng cột: ${f(x - y)}. Thử lại: ${f(x - y)} + ${f(y)} = ${f(x)}.`); }),
      L('Nhân số thập phân', ['Nhân như số tự nhiên trước', 'Đếm tất cả chữ số sau dấu phẩy ở hai thừa số', 'Tách ở tích bấy nhiêu chữ số từ phải sang'], 'Tính tiền 1,5 kg cam khi biết giá 1 kg',
        t('Tính 1,2 × 0,3.', ['Bỏ dấu phẩy: 12 × 3 = 36', 'Đếm chữ số sau dấu phẩy: 1 và 1, tất cả 2', 'Tách 2 chữ số từ phải sang: 0,36', 'Kiểm tra: 0,3 bé hơn 1 nên tích bé hơn 1,2']),
        (r) => { const a = r.n(11, 49), b = r.n(2, 9), d = a * b / 100; return so(`${f(a / 10)} × ${f(b / 10)} = ?`, tron(d), [tron(d * 10), tron(d / 10), a * b], `${a} × ${b} = ${a * b}. Có 2 chữ số sau dấu phẩy nên được ${f(d)}.`); }),
      L('Tỉ số phần trăm', ['1% là {1/100}', 'Tìm 20% của một số: lấy số đó × 20 : 100', '50% là một nửa, 25% là một phần tư'], 'Tính giá một món đồ sau khi giảm 20%',
        keo('phanSo', 'Tô 30% của thanh có 10 ô.', [3], '30% = {30/100} = {3/10}.', { mau: 10, dich: [3, 10] }),
        (r) => { const p = r.c([10, 20, 25, 30, 40, 50, 75]), a = r.n(2, 20) * 20; return so(`${p}% của ${a} là bao nhiêu?`, a * p / 100, [a - p, a * p / 10, a - a * p / 100], `${a} × ${p} : 100 = ${f(a * p / 100)}.`); }),
      L('Diện tích hình tam giác', ['Hình tam giác bằng nửa hình bình hành cùng đáy và chiều cao', 'Diện tích = đáy × chiều cao : 2', 'Chiều cao phải vuông góc với đáy'], 'Cắt đôi tờ giấy theo đường chéo để thấy hai tam giác bằng nhau',
        keo('dtTamGiac', 'Kéo để đáy bằng 8 và chiều cao bằng 5.', [8, 5], '8 × 5 : 2 = 20. Tam giác chiếm đúng một nửa hình chữ nhật.'),
        (r) => { const a = r.n(3, 15), h = a % 2 ? r.n(2, 7) * 2 : r.n(3, 12); return so(`Tam giác có đáy ${a} cm, chiều cao ${h} cm. Diện tích là bao nhiêu?`, a * h / 2, [a * h, a + h, (a + h) * 2], `${a} × ${h} : 2 = ${a * h / 2}. Nhớ chia 2.`, 'cm²'); }),
      L('Thể tích hình hộp chữ nhật', ['Thể tích là số khối 1 cm³ xếp đầy hộp', 'Đếm một lớp trước, rồi nhân với số lớp', 'Thể tích = dài × rộng × cao'], 'Đo ba kích thước của một hộp sữa và tính thể tích',
        keo('hop', 'Xếp hộp dài 4, rộng 3, cao 2.', [4, 3, 2], 'Mỗi lớp 4 × 3 = 12 khối. Có 2 lớp nên 24 khối.'),
        (r) => { const a = r.n(3, 10), b = r.n(2, 8), c = r.n(2, 6); return so(`Hộp dài ${a} cm, rộng ${b} cm, cao ${c} cm. Thể tích là bao nhiêu?`, a * b * c, [a + b + c, a * b, (a * b + b * c + a * c) * 2], `Một lớp có ${a} × ${b} = ${a * b} khối. ${c} lớp là ${a * b} × ${c} = ${a * b * c}.`, 'cm³'); }),
      L('Vận tốc, quãng đường, thời gian', ['Vận tốc = quãng đường : thời gian', 'Quãng đường = vận tốc × thời gian', 'Đơn vị phải khớp nhau: km với giờ, m với giây'], 'Hỏi người lớn: từ nhà tới trường bao xa, đi mấy phút?',
        n('Bài toán này dùng phép tính nào?', ['Nhân', 'Chia'], [['Biết vận tốc và thời gian, tìm quãng đường', 0, 'Quãng đường = vận tốc × thời gian.'], ['Biết quãng đường và thời gian, tìm vận tốc', 1, 'Vận tốc = quãng đường : thời gian.'], ['Biết quãng đường và vận tốc, tìm thời gian', 1, 'Thời gian = quãng đường : vận tốc.'], ['Xe chạy 40 km mỗi giờ trong 3 giờ, đi được bao xa?', 0, '40 × 3 = 120 km.']]),
        (r) => { const v = r.n(3, 12) * 5, g = r.n(2, 6); return r.n(0, 1) ? so(`Xe đi ${v * g} km trong ${g} giờ. Vận tốc là bao nhiêu?`, v, [v * g - g, v + 5, v * 2], `${v * g} : ${g} = ${v}. Mỗi giờ xe đi ${v} km.`, 'km/giờ') : so(`Xe đi với vận tốc ${v} km/giờ trong ${g} giờ. Quãng đường dài bao nhiêu?`, v * g, [v + g, v * g + v, v * (g - 1)], `${v} × ${g} = ${v * g}. Mỗi giờ ${v} km, đi ${g} giờ.`, 'km'); }),
    ],
    6: [
      L('Luỹ thừa với số mũ tự nhiên', ['aⁿ là tích của n thừa số a', '2³ = 2 × 2 × 2 = 8, không phải 2 × 3', 'a² đọc là a bình phương, a³ đọc là a lập phương'], 'Gấp đôi tờ giấy 5 lần rồi đếm số lớp',
        n('Kết quả này bằng luỹ thừa nào?', ['2³', '3²', '2⁴'], [['2 × 2 × 2', 0, 'Có 3 thừa số 2.'], ['9', 1, '3 × 3 = 9.'], ['16', 2, '2 × 2 × 2 × 2 = 16.'], ['8', 0, '2 × 2 × 2 = 8.'], ['3 × 3', 1, 'Có 2 thừa số 3.']]),
        (r) => { const a = r.n(2, 10), k = a > 5 ? 2 : r.n(2, 4); return so(`${a}${mu(k)} bằng bao nhiêu?`, a ** k, [a * k, a + k, a ** (k - 1), a ** k + a], `${a}${mu(k)} = ${Array(k).fill(a).join(' × ')} = ${f(a ** k)}.`); }),
      L('Dấu hiệu chia hết cho 2, 5, 3, 9', ['Chia hết cho 2: tận cùng là 0, 2, 4, 6, 8. Cho 5: tận cùng là 0 hoặc 5', 'Chia hết cho 3: tổng các chữ số chia hết cho 3', 'Chia hết cho 9: tổng các chữ số chia hết cho 9'], 'Xem biển số nhà mình có chia hết cho 3 không',
        n('Số này chia hết cho 3 không?', ['Có', 'Không'], [['123', 0, '1 + 2 + 3 = 6, chia hết cho 3.'], ['214', 1, '2 + 1 + 4 = 7.'], ['450', 0, '4 + 5 + 0 = 9.'], ['301', 1, '3 + 0 + 1 = 4. Có chữ số 3 không có nghĩa là chia hết cho 3.'], ['777', 0, '7 + 7 + 7 = 21.']]),
        (r) => { const d = r.c([2, 3, 5, 9]), a = d * r.n(Math.ceil(100 / d), Math.floor(990 / d)), sai = []; for (let i = 0; sai.length < 3 && i < 99; i++) { const x = a + r.n(-60, 60); if (x % d && x > 99 && !sai.includes(x)) sai.push(x); } const tc = String(a).split('').join(' + '), tg = String(a).split('').reduce((x, y) => x + +y, 0); return ch(`Số nào chia hết cho ${d}?`, f(a), sai.map(f), d === 2 || d === 5 ? `${a} tận cùng là ${a % 10} nên chia hết cho ${d}.` : `${tc} = ${tg}, chia hết cho ${d}. Vậy ${a} chia hết cho ${d}.`); }),
      L('Ước chung lớn nhất', ['Ước chung là số mà cả hai số cùng chia hết cho nó', 'Phân tích ra thừa số nguyên tố, lấy thừa số chung với số mũ nhỏ nhất', 'Dùng ƯCLN để rút gọn phân số một lần là xong'], 'Tìm cách chia 12 bút và 18 vở thành nhiều phần quà nhất',
        t('Tìm ƯCLN(12, 18).', ['Phân tích 12 = 2² × 3 và 18 = 2 × 3²', 'Chọn thừa số chung: 2 và 3', 'Lấy số mũ nhỏ nhất: 2¹ và 3¹', 'Nhân lại: 2 × 3 = 6']),
        (r) => { const g = r.n(2, 12), [a, b] = r.c([[2, 3], [3, 4], [3, 5], [2, 5], [4, 5], [2, 7]]); return so(`ƯCLN(${g * a}, ${g * b}) bằng bao nhiêu?`, g, [g * a * b, g * 2, 1], `${g * a} : ${g} = ${a}, ${g * b} : ${g} = ${b}. ${a} và ${b} không còn ước chung nào ngoài 1.`); }),
      L('Bội chung nhỏ nhất', ['Bội chung là số chia hết cho cả hai số', 'Lấy các thừa số chung và riêng với số mũ lớn nhất', 'Dùng BCNN để quy đồng mẫu số'], 'Hai xe buýt chạy 6 phút và 8 phút một chuyến, sau bao lâu lại gặp nhau?',
        t('Tìm BCNN(4, 6).', ['Phân tích 4 = 2² và 6 = 2 × 3', 'Chọn thừa số chung và riêng: 2 và 3', 'Lấy số mũ lớn nhất: 2² và 3', 'Nhân lại: 4 × 3 = 12']),
        (r) => { const g = r.n(2, 6), [a, b] = r.c([[2, 3], [3, 4], [1, 2], [2, 5], [1, 3], [3, 5]]), x = g * a, y = g * b, m = g * a * b; return so(`BCNN(${x}, ${y}) bằng bao nhiêu?`, m, [x * y, g, 2 * m], `${m} : ${x} = ${b}, ${m} : ${y} = ${a}. Không có số nào nhỏ hơn chia hết cho cả hai.`); }),
      L('Cộng, trừ số nguyên', ['Cùng dấu thì cộng phần số, giữ dấu', 'Khác dấu thì trừ phần số, lấy dấu của số có phần số lớn hơn', 'Trừ một số là cộng với số đối của nó'], 'Nhiệt độ −2°C tăng thêm 5°C thì là bao nhiêu?',
        keo('tia', 'Tính (−3) + 5. Bắt đầu ở −3, đi sang phải 5 bước.', [2], '(−3) + 5 = 2.', { min: -6, max: 6, buoc: 1, tu: -3 }),
        (r) => { const a = -r.n(1, 15), b = r.c([-1, 1]) * r.n(1, 15); if (r.n(0, 1)) return so(`${ngoac(a)} + ${ngoac(b)} = ?`, a + b, [-(a + b), a - b, b - a], b < 0 ? `Cùng dấu âm: ${-a} + ${-b} = ${-a - b}, giữ dấu trừ.` : `Khác dấu: lấy phần số lớn trừ phần số bé, giữ dấu của số có phần số lớn hơn. Kết quả là ${f(a + b)}.`); return so(`${ngoac(a)} − ${ngoac(b)} = ?`, a - b, [a + b, b - a, -(a + b)], `Trừ ${ngoac(b)} là cộng với ${ngoac(-b)}: ${ngoac(a)} + ${ngoac(-b)} = ${f(a - b)}.`); }),
      L('Nhân, chia số nguyên', ['Cùng dấu thì tích dương', 'Khác dấu thì tích âm', 'Quy tắc dấu của phép chia giống phép nhân'], 'Đặt một bài toán có (−4) × 3 bằng lời, ví dụ về tiền nợ',
        n('Kết quả là số dương hay số âm?', ['Dương', 'Âm'], [['(−3) × (−4)', 0, 'Hai số cùng dấu.'], ['(−3) × 4', 1, 'Hai số khác dấu.'], ['5 × (−2)', 1, 'Hai số khác dấu.'], ['(−12) : (−3)', 0, 'Chia cũng như nhân: cùng dấu thì dương.'], ['(−1) × (−1) × (−1)', 1, 'Có 3 dấu trừ, là số lẻ nên kết quả âm.']]),
        (r) => { const a = r.c([-1, 1]) * r.n(2, 12), b = (a > 0 ? -1 : r.c([-1, 1])) * r.n(2, 9), c = a * b; return r.n(0, 1) ? so(`${ngoac(a)} × ${ngoac(b)} = ?`, c, [-c, a + b, c + Math.abs(a)], `${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(c)}. Hai số ${a * b > 0 ? 'cùng dấu nên kết quả dương' : 'khác dấu nên kết quả âm'}.`) : so(`${ngoac(c)} : ${ngoac(b)} = ?`, a, [-a, a + 1, c - b], `Thử lại: ${ngoac(a)} × ${ngoac(b)} = ${f(c)}.`); }),
      L('Nhân, chia phân số', ['Nhân: tử nhân tử, mẫu nhân mẫu', 'Chia: nhân với phân số đảo ngược', 'Rút gọn trước khi nhân cho số nhỏ'], 'Tìm {2/3} của {1/2} chiếc bánh bằng hình vẽ',
        t('Tính {2/3} : {4/5}.', ['Đảo ngược phân số chia: {4/5} thành {5/4}', 'Đổi chia thành nhân: {2/3} × {5/4}', 'Nhân tử với tử, mẫu với mẫu: {10/12}', 'Rút gọn: {5/6}']),
        (r) => { const b = r.n(2, 7), a = r.n(1, b - 1), d = r.n(2, 7), c = r.n(1, d - 1); return r.n(0, 1) ? ps(`{${a}/${b}} × {${c}/${d}} = ?`, [a * c, b * d], [[a * d, b * c], [a + c, b + d], [a * c, b + d]], `Tử: ${a} × ${c} = ${a * c}. Mẫu: ${b} × ${d} = ${b * d}. Kết quả ${gon(a * c, b * d)}.`) : ps(`{${a}/${b}} : {${c}/${d}} = ?`, [a * d, b * c], [[a * c, b * d], [b * c, a * d]], `Đảo phân số thứ hai rồi nhân: {${a}/${b}} × {${d}/${c}} = ${gon(a * d, b * c)}.`); }),
      L('Xác suất thực nghiệm', ['Làm thử nhiều lần và đếm số lần xảy ra', 'Xác suất thực nghiệm = số lần xảy ra : tổng số lần thử', 'Thử càng nhiều, kết quả càng ổn định'], 'Tung đồng xu 20 lần và ghi lại số lần ngửa',
        { kieu: 'dongXu', hoi: 'Tung đồng xu nhiều lần. Em xem tỉ lệ mặt ngửa thay đổi thế nào.' },
        (r) => { const N = r.c([20, 25, 30, 40, 50]), k = r.n(Math.ceil(N * 0.3), Math.floor(N * 0.7)); return ps(`Tung đồng xu ${N} lần, có ${k} lần ngửa. Xác suất thực nghiệm của mặt ngửa là bao nhiêu?`, [k, N], [[N - k, N], [k, N - k], [1, N]], `Lấy số lần ngửa chia tổng số lần tung: {${k}/${N}}${ucln(k, N) > 1 ? ` = ${gon(k, N)}` : ''}.`); }),
    ],
    7: [
      L('Số hữu tỉ', ['Số hữu tỉ viết được dưới dạng {a/b} với a, b nguyên, b khác 0', 'Số âm luôn bé hơn số dương', 'Hai số âm: số nào gần 0 hơn thì lớn hơn'], 'Viết 0,75 và −1,2 thành phân số',
        keo('tia', 'Kéo tới −{3/4}.', [-0.75], '−{3/4} = −0,75, nằm giữa −1 và −{1/2}.', { min: -1, max: 1, buoc: 0.25 }),
        (r) => { const b = r.n(2, 8), a = r.n(1, b - 1), d = r.n(2, 8), c = r.n(1, d - 1), m = r.n(0, 2) ? -1 : 1; return ch(`Dấu nào đúng? ${m < 0 ? '−' : ''}{${a}/${b}} … ${m < 0 ? '−' : ''}{${c}/${d}}`, dau(m * a * d, m * c * b), ['>', '<', '='], `Quy đồng mẫu ${b * d}: ${m < 0 ? 'so sánh ' + f(-a * d) + ' với ' + f(-c * b) + '. Số âm nào gần 0 hơn thì lớn hơn.' : 'so sánh ' + a * d + ' với ' + c * b + '.'}`); }),
      L('Luỹ thừa của một số hữu tỉ', ['Nhân cùng cơ số: giữ cơ số, cộng số mũ', 'Chia cùng cơ số: giữ cơ số, trừ số mũ', 'Luỹ thừa của luỹ thừa: nhân hai số mũ'], 'Kiểm tra 2³ × 2² = 2⁵ bằng cách tính ra số',
        n('Với hai số mũ, em làm phép tính gì?', ['Cộng', 'Trừ', 'Nhân'], [['3⁴ × 3²', 0, 'Nhân cùng cơ số thì cộng số mũ.'], ['3⁴ : 3²', 1, 'Chia cùng cơ số thì trừ số mũ.'], ['(3⁴)²', 2, 'Luỹ thừa của luỹ thừa thì nhân số mũ.'], ['5⁶ : 5', 1, '5 là 5¹, vậy 6 − 1 = 5.'], ['7 × 7³', 0, '7 là 7¹, vậy 1 + 3 = 4.']]),
        (r) => { const a = r.n(2, 9), b = r.n(2, 5), m = r.n(b + 1, 9), w = (k) => `${a}${mu(k)}`, k = r.n(0, 2); return k === 0 ? ch(`${w(m)} × ${w(b)} = ?`, w(m + b), [w(m * b), w(m - b), `${a * a}${mu(m + b)}`], `Giữ cơ số ${a}, cộng số mũ: ${m} + ${b} = ${m + b}.`) : k === 1 ? ch(`${w(m)} : ${w(b)} = ?`, w(m - b), [w(m + b), w(m * b), `1${mu(m - b)}`], `Giữ cơ số ${a}, trừ số mũ: ${m} − ${b} = ${m - b}.`) : ch(`(${w(m)})${mu(b)} = ?`, w(m * b), [w(m + b), w(m - b), w(m * b + 1)], `Giữ cơ số ${a}, nhân số mũ: ${m} × ${b} = ${m * b}.`); }),
      L('Căn bậc hai số học và số vô tỉ', ['√a là số không âm mà bình phương lên thì được a', '√2 là số vô tỉ: phần thập phân kéo dài mãi, không lặp lại', 'Ước lượng √a bằng hai số chính phương gần nhất'], 'Bấm máy tính xem √2 bằng khoảng bao nhiêu',
        keo('vuong', 'Kéo cạnh để hình vuông có diện tích 49.', [7], '√49 = 7 vì 7² = 49.'),
        (r) => { const a = r.n(2, 14); if (r.n(0, 1)) return so(`√${a * a} bằng bao nhiêu?`, a, [a * a / 2, a * 2, a + 1], `${a}² = ${a * a} nên √${a * a} = ${a}.`); const x = a * a + r.n(1, 2 * a), v = (y) => `${y} và ${y + 1}`; return ch(`√${x} nằm giữa hai số nguyên liên tiếp nào?`, v(a), [v(a - 1), v(a + 1), v(a + 2)], `${a}² = ${a * a} và ${a + 1}² = ${(a + 1) ** 2}. ${x} nằm giữa hai số đó.`); }),
      L('Tỉ lệ thức', ['Tỉ lệ thức là hai tỉ số bằng nhau', 'Nhân chéo: từ {a/b} = {c/d} suy ra a × d = b × c', 'Muốn tìm số chưa biết: nhân chéo rồi chia'], 'Pha nước chanh theo tỉ lệ rồi tính cho gấp 3 lần',
        t('Tìm x biết {x/6} = {5/3}.', ['Nhân chéo: x × 3 = 6 × 5', 'Tính vế phải: x × 3 = 30', 'Chia hai vế cho 3: x = 10', 'Thử lại: {10/6} = {5/3}']),
        (r) => { const c = r.n(2, 9), d = r.c([2, 3, 4, 5, 6, 7].filter((z) => z !== c)), k = r.n(2, 6); return so(`Tìm x biết {x/${d * k}} = {${c}/${d}}.`, c * k, [d * k - d + c, c * d * k, c * k + d], `Nhân chéo: x × ${d} = ${d * k} × ${c} = ${c * d * k}. Chia cho ${d}: x = ${c * k}.`); }),
      L('Đại lượng tỉ lệ thuận, tỉ lệ nghịch', ['Tỉ lệ thuận: thương {y/x} không đổi', 'Tỉ lệ nghịch: tích x × y không đổi', 'Thuận thì cùng tăng, nghịch thì một tăng một giảm (với hệ số dương)'], 'Tìm một ví dụ tỉ lệ nghịch khi đi học',
        n('Hai đại lượng này tỉ lệ thế nào?', ['Tỉ lệ thuận', 'Tỉ lệ nghịch'], [['Số quyển vở và số tiền mua', 0, 'Gấp đôi vở thì gấp đôi tiền.'], ['Số người làm và số ngày xong việc', 1, 'Nhiều người hơn thì ít ngày hơn.'], ['Vận tốc và thời gian đi hết một quãng đường', 1, 'Đi nhanh gấp đôi thì thời gian còn một nửa.'], ['Quãng đường và thời gian khi đi đều', 0, 'Đi lâu gấp đôi thì xa gấp đôi.'], ['Cạnh hình vuông và chu vi', 0, 'Chu vi luôn gấp 4 lần cạnh.']]),
        (r) => { const a = r.n(2, 6), k = r.n(2, 5), b = r.n(2, 9); return r.n(0, 1) ? so(`${a} quyển vở giá ${a * b} nghìn đồng. ${a * k} quyển như vậy giá bao nhiêu nghìn đồng?`, a * b * k, [a * b + k, a * b + a * k, b * k], `Một quyển giá ${b} nghìn. ${a * k} quyển là ${a * k} × ${b} = ${a * b * k} nghìn.`) : so(`${a} người làm xong việc trong ${b * k} ngày. ${a * k} người làm (cùng sức) xong trong mấy ngày?`, b, [b * k * k, b * k, b + k], `Số người gấp ${k} lần nên số ngày giảm ${k} lần: ${b * k} : ${k} = ${b}.`); }),
      L('Tổng ba góc của tam giác', ['Ba góc của mọi tam giác cộng lại bằng 180°', 'Biết hai góc thì tìm được góc thứ ba', 'Tam giác vuông có hai góc nhọn cộng lại bằng 90°'], 'Xé ba góc của một tam giác giấy rồi ghép lại',
        keo('tamGiac', 'Kéo để góc A bằng 50° và góc B bằng 70°. Em xem tổng có đổi không.', [50, 70], 'Góc C = 180° − 50° − 70° = 60°. Tổng luôn là 180°.'),
        (r) => { const a = r.n(6, 16) * 5, b = r.n(5, 16) * 5, c = 180 - a - b; return so(`Tam giác ABC có góc A = ${a}°, góc B = ${b}°. Góc C bằng bao nhiêu độ?`, c, [a + b, Math.abs(c - 10), 360 - a - b], `180 − ${a} − ${b} = ${c}.`); }),
      L('Hai đường thẳng song song', ['Đường thẳng cắt hai đường song song: hai góc so le trong bằng nhau', 'Hai góc đồng vị cũng bằng nhau', 'Hai góc trong cùng phía cộng lại bằng 180°'], 'Tìm góc so le trong trên khung cửa sổ',
        n('Hai góc này bằng nhau hay bù nhau (tổng 180°)?', ['Bằng nhau', 'Bù nhau'], [['So le trong', 0, 'Hai đường song song thì so le trong bằng nhau.'], ['Đồng vị', 0, 'Hai góc ở cùng vị trí thì bằng nhau.'], ['Trong cùng phía', 1, 'Cộng lại bằng 180°.'], ['Đối đỉnh', 0, 'Hai góc đối đỉnh luôn bằng nhau.'], ['Kề bù', 1, 'Hai góc ghép lại thành góc bẹt.']]),
        (r) => { const g = r.n(7, 17) * 5, k = r.c([['so le trong', g], ['đồng vị', g], ['trong cùng phía', 180 - g]]); return so(`Hai đường thẳng song song bị một đường thẳng cắt. Một góc bằng ${g}°. Góc ${k[0]} với nó bằng bao nhiêu độ?`, k[1], [180 - k[1], 90 - g > 0 ? 90 - g : g - 90, 360 - g], k[1] === g ? `Hai góc ${k[0]} bằng nhau nên góc kia cũng là ${g}°.` : `Hai góc trong cùng phía bù nhau: 180 − ${g} = ${180 - g}.`); }),
      L('Giá trị của biểu thức đại số', ['Thay chữ bằng số đã cho', 'Số âm thì để trong ngoặc', 'Làm luỹ thừa trước, rồi nhân chia, sau cùng là cộng trừ'], 'Viết biểu thức tính tiền mua x quyển vở và 2 cây bút',
        t('Tính 3x² − 5 khi x = −2.', ['Thay x bằng (−2): 3 × (−2)² − 5', 'Tính luỹ thừa: (−2)² = 4', 'Nhân: 3 × 4 = 12', 'Trừ: 12 − 5 = 7']),
        (r) => { const a = r.n(2, 6), b = r.n(1, 9), x = r.c([-4, -3, -2, 2, 3, 4]); return r.n(0, 1) ? so(`Tính ${a}x − ${b} khi x = ${f(x)}.`, a * x - b, [-a * x - b, a * x + b, a + x - b], `${a} × ${ngoac(x)} − ${b} = ${f(a * x)} − ${b} = ${f(a * x - b)}.`) : so(`Tính ${a}x² + ${b} khi x = ${f(x)}.`, a * x * x + b, [(a * x) ** 2 + b, a * x * 2 + b, -a * x * x + b], `${ngoac(x)}² = ${x * x}. ${a} × ${x * x} + ${b} = ${a * x * x + b}. Chỉ x được bình phương, ${a} thì không.`); }),
    ],
    8: [
      L('Nhân đa thức với đa thức', ['Nhân mỗi hạng tử của đa thức này với từng hạng tử của đa thức kia', 'Cộng các tích lại', 'Thu gọn các hạng tử đồng dạng'], 'Vẽ hình chữ nhật cạnh x + 2 và x + 3, chia thành 4 mảnh',
        t('Tính (x + 2)(x + 3).', ['Nhân x với x và 3: x² + 3x', 'Nhân 2 với x và 3: 2x + 6', 'Cộng lại: x² + 3x + 2x + 6', 'Thu gọn: x² + 5x + 6']),
        (r) => { const a = r.n(1, 8), b = r.c([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((z) => z !== a)), m = r.n(0, 1) ? 1 : -1; return ch(`(x + ${a})(x ${m > 0 ? '+' : '−'} ${b}) = ?`, bac2(a + m * b, m * a * b), [bac2(0, m * a * b), bac2(m * a * b, a + m * b), bac2(a - m * b, m * a * b), bac2(a + m * b, -m * a * b)], `x² ${m > 0 ? '+' : '−'} ${b > 1 ? b : ""}x + ${a > 1 ? a : ""}x ${m > 0 ? '+' : '−'} ${a * b}. Thu gọn: ${bac2(a + m * b, m * a * b)}.`); }),
      L('Bình phương của một tổng, một hiệu', ['(a + b)² = a² + 2ab + b²', '(a − b)² = a² − 2ab + b²', 'Đừng quên 2ab: (a + b)² khác a² + b²'], 'Tính nhẩm 21² bằng (20 + 1)²',
        keo('vuongTong', 'Kéo để a = 7. Hình vuông luôn gồm bốn mảnh nào?', [7], 'Một mảnh a², hai mảnh ab, một mảnh b².'),
        (r) => { const a = r.n(2, 12), m = r.n(0, 1) ? 1 : -1; return ch(`(x ${m > 0 ? '+' : '−'} ${a})² = ?`, bac2(m * 2 * a, a * a), [bac2(0, a * a), bac2(m * a, a * a), bac2(m * 2 * a, -a * a), bac2(m * 2 * a, 2 * a)], `Bình phương số thứ nhất, ${m > 0 ? 'cộng' : 'trừ'} hai lần tích, cộng bình phương số thứ hai: 2 × x × ${a} = ${2 * a}x, ${a}² = ${a * a}.`); }),
      L('Hiệu hai bình phương', ['a² − b² = (a − b)(a + b)', 'Dùng để tính nhanh: 51² − 49² = 2 × 100', 'Dùng để phân tích thành nhân tử'], 'Tính nhẩm 101² − 99²',
        n('Phân tích được bằng hiệu hai bình phương không?', ['Được', 'Không'], [['x² − 9', 0, 'x² − 3² = (x − 3)(x + 3).'], ['x² + 9', 1, 'Đây là tổng, không phải hiệu.'], ['25 − y²', 0, '5² − y² = (5 − y)(5 + y).'], ['4x² − 1', 0, '(2x)² − 1² = (2x − 1)(2x + 1).'], ['x² − 2x', 1, 'Bài này đặt x làm nhân tử chung.']]),
        (r) => { if (r.n(0, 1)) { const a = r.n(2, 12); return ch(`x² − ${a * a} = ?`, `(x − ${a})(x + ${a})`, [`(x − ${a})²`, `(x + ${a})²`, `(x − ${a * a})(x + ${a * a})`], `${a * a} = ${a}². Vậy x² − ${a}² = (x − ${a})(x + ${a}).`); } const m = r.n(2, 6) * 10, d = r.n(1, 4), a = m + d, b = m - d; return so(`${a}² − ${b}² = ?`, a * a - b * b, [(a - b) ** 2, a + b, (a + b) * 2 * (a - b)], `(${a} − ${b}) × (${a} + ${b}) = ${a - b} × ${a + b} = ${a * a - b * b}.`); }),
      L('Phương trình bậc nhất một ẩn', ['Chuyển vế thì đổi dấu', 'Chia hai vế cho hệ số của x', 'Thay nghiệm vào phương trình để thử lại'], 'Đặt một bài đố tuổi rồi giải bằng phương trình',
        t('Giải 3x + 5 = 20.', ['Chuyển 5 sang vế phải, đổi dấu: 3x = 20 − 5', 'Tính: 3x = 15', 'Chia hai vế cho 3: x = 5', 'Thử lại: 3 × 5 + 5 = 20']),
        (r) => { const a = r.n(2, 9), x = r.c([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7]), b = r.c([-1, 1]) * r.n(1, 12), c = a * x + b; return so(`Giải phương trình ${bac1(a, b)} = ${f(c)}. Tìm x.`, x, [-x, a * x, x + b], `${a}x = ${f(c)} ${b < 0 ? '+' : '−'} ${Math.abs(b)} = ${f(a * x)}. Chia cho ${a}: x = ${f(x)}.`); }),
      L('Hàm số bậc nhất y = ax + b', ['Đồ thị là một đường thẳng', 'a là hệ số góc: a dương thì đường đi lên từ trái sang phải', 'b là chỗ đường thẳng cắt trục tung'], 'Vẽ y = x + 1 qua hai điểm',
        keo('duong', 'Kéo để có đường thẳng y = 2x − 1.', [2, -1], 'Đường đi lên, cắt trục tung ở −1.'),
        (r) => { const a = r.c([-4, -3, -2, 2, 3, 4]), b = r.c([-1, 1]) * r.n(1, 9), x = r.c([-3, -2, -1, 1, 2, 3]), k = r.n(0, 2); return k === 0 ? so(`Cho y = ${bac1(a, b)}. Khi x = ${f(x)} thì y bằng bao nhiêu?`, a * x + b, [a * x - b, -a * x + b, a + x + b], `${f(a)} × ${ngoac(x)} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${f(a * x + b)}.`) : k === 1 ? so(`Đường thẳng y = ${bac1(a, b)} có hệ số góc bằng bao nhiêu?`, a, [b, -a, a + b], `Hệ số góc là số đứng trước x: ${f(a)}.`) : so(`Đường thẳng y = ${bac1(a, b)} cắt trục tung tại điểm có tung độ bằng bao nhiêu?`, b, [a, -b, a + b], `Trên trục tung x = 0, nên y = ${f(b)}.`); }),
      L('Định lí Pythagore', ['Trong tam giác vuông: cạnh huyền² = tổng bình phương hai cạnh góc vuông', 'Cạnh huyền là cạnh dài nhất, đối diện góc vuông', 'Chiều ngược lại dùng để kiểm tra góc vuông'], 'Kiểm tra một góc phòng bằng ba độ dài 3, 4, 5',
        keo('pitago', 'Kéo để hai cạnh góc vuông là 6 và 8.', [6, 8], '36 + 64 = 100, cạnh huyền bằng 10.'),
        (r) => { const [a, b, c] = r.c(BO3); return r.n(0, 1) ? so(`Tam giác vuông có hai cạnh góc vuông ${a} cm và ${b} cm. Cạnh huyền dài bao nhiêu?`, c, [a + b, c + 1, b - a], `${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c} = ${c}².`, 'cm') : so(`Tam giác vuông có cạnh huyền ${c} cm, một cạnh góc vuông ${a} cm. Cạnh còn lại dài bao nhiêu?`, b, [c - a, c + a, b + 1], `${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b} = ${b}².`, 'cm'); }),
      L('Tam giác đồng dạng', ['Các góc tương ứng bằng nhau', 'Các cạnh tương ứng tỉ lệ với nhau', 'Tỉ số k thì diện tích gấp k² lần'], 'Đo bóng của em và bóng của cây để tính chiều cao cây',
        n('Hai tam giác này có đồng dạng không?', ['Có', 'Chưa chắc'], [['Cạnh 3, 4, 5 và 6, 8, 10', 0, 'Các cạnh cùng gấp 2 lần.'], ['Hai cặp góc bằng nhau', 0, 'Trường hợp góc – góc.'], ['Chỉ một cặp góc bằng nhau', 1, 'Cần thêm một điều kiện nữa.'], ['Hai tam giác đều', 0, 'Góc nào cũng 60°.'], ['Hai tam giác cân', 1, 'Góc ở đỉnh có thể khác nhau.']]),
        (r) => { const k = r.n(2, 5), a = r.n(3, 8), b = r.n(4, 11); return so(`Tam giác ABC đồng dạng với tam giác DEF. AB = ${a}, DE = ${a * k}, BC = ${b}. Tính EF.`, b * k, [b + a * k - a, b + k, a * k], `Tỉ số: ${a * k} : ${a} = ${k}. EF = ${b} × ${k} = ${b * k}.`); }),
      L('Xác suất của biến cố', ['Đếm số kết quả có thể xảy ra và đồng khả năng', 'Xác suất = số kết quả thuận lợi : số kết quả có thể', 'Xác suất nằm từ 0 đến 1'], 'Gieo xúc xắc 12 lần, đếm số lần ra mặt 6',
        n('Gieo một con xúc xắc. Biến cố này thế nào?', ['Chắc chắn', 'Có thể', 'Không thể'], [['Ra số bé hơn 7', 0, 'Xúc xắc chỉ có từ 1 đến 6.'], ['Ra số 6', 1, 'Xác suất là {1/6}.'], ['Ra số 8', 2, 'Xúc xắc không có mặt 8.'], ['Ra số chẵn', 1, 'Có 3 trong 6 mặt là số chẵn.'], ['Ra số lớn hơn 0', 0, 'Mặt nào cũng lớn hơn 0.']]),
        (r) => { const a = r.n(1, 8), b = r.n(1, 8); return ps(`Hộp có ${a} bi đỏ và ${b} bi xanh cùng cỡ. Lấy ngẫu nhiên một viên. Xác suất lấy được bi đỏ là bao nhiêu?`, [a, a + b], [[b, a + b], [a, b], [1, a + b]], `Có tất cả ${a + b} viên, ${a} viên đỏ. Xác suất là ${gon(a, a + b)}.`); }),
    ],
    9: [
      L('Hệ hai phương trình bậc nhất', ['Nghiệm phải đúng với cả hai phương trình', 'Cộng đại số: cộng hoặc trừ hai vế để mất một ẩn', 'Thế: rút một ẩn rồi thay vào phương trình kia'], 'Đố bạn: tổng hai số là 15, hiệu là 3, tìm hai số',
        t('Giải hệ x + y = 7 và x − y = 3.', ['Cộng hai phương trình: 2x = 10', 'Chia cho 2: x = 5', 'Thay vào x + y = 7: 5 + y = 7', 'Tìm y = 2', 'Thử lại: 5 − 2 = 3']),
        (r) => { const x = r.n(1, 9), y = r.c([-4, -3, -2, 1, 2, 3, 4, 5].filter((z) => z !== x)), a = r.n(1, 3), v = (p, q) => `(${f(p)}; ${f(q)})`, w = (k) => (k === 1 ? '' : k); return ch(`Nghiệm (x; y) của hệ ${w(a)}x + y = ${f(a * x + y)} và x − y = ${f(x - y)} là gì?`, v(x, y), [v(y, x), v(x, -y), v(x + 1, y - a), v(x + 1, y + 1)], `Cộng hai vế: ${a + 1}x = ${f((a + 1) * x)}, x = ${x}. Thay vào: y = ${f(y)}.`); }),
      L('Rút gọn căn thức bậc hai', ['√(a × b) = √a × √b với a, b không âm', 'Tìm thừa số chính phương để đưa ra ngoài dấu căn', '√(a + b) khác √a + √b'], 'Rút gọn √50 rồi bấm máy kiểm tra',
        t('Rút gọn √12 + √27.', ['Tách 12 = 4 × 3 và 27 = 9 × 3', 'Đưa ra ngoài: √12 = 2√3 và √27 = 3√3', 'Cộng: 2√3 + 3√3', 'Kết quả: 5√3']),
        (r) => { const a = r.n(2, 7), b = r.c([2, 3, 5, 6, 7]); return ch(`Rút gọn √${a * a * b}.`, `${a}√${b}`, [`${a * a}√${b}`, `${b}√${a}`, `${a * b}`, `${a + 1}√${b}`], `${a * a * b} = ${a * a} × ${b}. √${a * a} = ${a} nên được ${a}√${b}.`); }),
      L('Phương trình bậc hai', ['Tính Δ = b² − 4ac', 'Δ > 0: hai nghiệm; Δ = 0: nghiệm kép; Δ < 0: vô nghiệm', 'Nghiệm x = {−b ± √Δ/2a}'], 'Giải x² − 5x + 6 = 0 bằng công thức nghiệm',
        n('Phương trình này có mấy nghiệm?', ['Hai nghiệm', 'Nghiệm kép', 'Vô nghiệm'], [['x² − 5x + 6 = 0', 0, 'Δ = 25 − 24 = 1.'], ['x² − 4x + 4 = 0', 1, 'Δ = 16 − 16 = 0.'], ['x² + x + 1 = 0', 2, 'Δ = 1 − 4 = −3.'], ['x² − 9 = 0', 0, 'Δ = 36. Nghiệm là 3 và −3.'], ['x² + 4 = 0', 2, 'Δ = −16. Bình phương không thể âm.']]),
        (r) => { const p = r.c([-4, -3, -2, -1, 1, 2, 3, 4]), q = p + r.n(1, 5) || 6, v = (a, b) => `x = ${f(Math.min(a, b))} hoặc x = ${f(Math.max(a, b))}`; const s = p + q, D = (p - q) ** 2; return ch(`Giải phương trình ${bac2(-s, p * q)} = 0.`, v(p, q), [v(-p, -q), v(p, -q), v(-p, q), v(p + 1, q + 1)], `Δ = ${ngoac(-s)}² − 4 × ${ngoac(p * q)} = ${D}, √Δ = ${Math.abs(p - q)}. Hai nghiệm là ${f(Math.min(p, q))} và ${f(Math.max(p, q))}.`); }),
      L('Định lí Viète', ['Với ax² + bx + c = 0 có nghiệm: x₁ + x₂ = −{b/a}', 'Tích hai nghiệm: x₁x₂ = {c/a}', 'Dùng để nhẩm nghiệm, nhưng phải chắc phương trình có nghiệm'], 'Nhẩm nghiệm của x² − 7x + 10 = 0',
        t('Nhẩm nghiệm của x² − 7x + 10 = 0.', ['Tính Δ = 49 − 40 = 9, lớn hơn 0 nên có hai nghiệm', 'Tổng hai nghiệm là 7, tích là 10', 'Tìm hai số có tích 10: 1 và 10, 2 và 5', 'Chọn cặp có tổng 7: 2 và 5']),
        (r) => { const p = r.n(1, 9), q = r.c([-5, -4, -3, -2, 2, 3, 4, 5].filter((z) => z !== -p && z !== p)), s = p + q, P = p * q; return r.n(0, 1) ? so(`Phương trình ${bac2(-s, P)} = 0 có hai nghiệm. Tổng hai nghiệm bằng bao nhiêu?`, s, [-s, P, -P], `Tổng = −{b/a} = ${f(s)}. Nhớ đổi dấu hệ số của x.`) : so(`Phương trình ${bac2(-s, P)} = 0 có hai nghiệm. Tích hai nghiệm bằng bao nhiêu?`, P, [-P, s, -s], `Tích = {c/a} = ${f(P)}. Tích thì không đổi dấu.`); }),
      L('Hàm số y = ax²', ['Đồ thị là đường parabol, đỉnh ở gốc toạ độ, nhận trục tung làm trục đối xứng', 'a dương thì parabol quay lên, a âm thì quay xuống', 'x và −x cho cùng một giá trị y'], 'Lập bảng giá trị của y = 2x² với x từ −2 đến 2',
        keo('parabol', 'Kéo để có parabol y = −2x².', [-2], 'a = −2 âm nên parabol quay xuống.'),
        (r) => { const a = r.c([-3, -2, 2, 3, 4]), x = r.c([-4, -3, -2, 1, 2, 3, 5]); return r.n(0, 2) ? so(`Cho y = ${f(a)}x². Khi x = ${f(x)} thì y bằng bao nhiêu?`, a * x * x, [-a * x * x, 2 * a * x, (a * x) ** 2], `${ngoac(x)}² = ${x * x}. ${f(a)} × ${x * x} = ${f(a * x * x)}.`) : so(`Parabol y = ax² đi qua điểm (${f(x)}; ${f(a * x * x)}). Tìm a.`, a, [-a, a * x, a * x * x], `a = ${f(a * x * x)} : ${ngoac(x)}² = ${f(a * x * x)} : ${x * x} = ${f(a)}.`); }),
      L('Tỉ số lượng giác của góc nhọn', ['sin = đối : huyền, cos = kề : huyền', 'tan = đối : kề, cot = kề : đối', 'sin của góc này bằng cos của góc phụ với nó'], 'Tính chiều cao cây khi biết khoảng cách và góc nhìn',
        n('Đây là tỉ số nào?', ['sin', 'cos', 'tan'], [['Cạnh đối : cạnh huyền', 0, 'sin là đối trên huyền.'], ['Cạnh kề : cạnh huyền', 1, 'cos là kề trên huyền.'], ['Cạnh đối : cạnh kề', 2, 'tan là đối trên kề.'], ['Bằng cos của góc phụ', 0, 'sin 30° = cos 60°.'], ['Bằng sin : cos của cùng một góc', 2, 'tan = sin : cos.']]),
        (r) => { const [x, y, c] = r.c(BO3), [a, b] = r.n(0, 1) ? [x, y] : [y, x], k = r.c(['sin', 'cos', 'tan']), d = k === 'sin' ? [b, c] : k === 'cos' ? [a, c] : [b, a]; return ps(`Tam giác ABC vuông tại A, AB = ${a}, AC = ${b}, BC = ${c}. ${k} B bằng bao nhiêu?`, d, [[a, c], [b, c], [b, a], [a, b]], `Với góc B: cạnh đối là AC = ${b}, cạnh kề là AB = ${a}, cạnh huyền BC = ${c}. ${k} B = ${gon(d[0], d[1])}.`); }),
      L('Góc nội tiếp', ['Đỉnh của góc nội tiếp nằm trên đường tròn', 'Góc nội tiếp bằng nửa góc ở tâm cùng chắn một cung', 'Góc nội tiếp chắn nửa đường tròn là góc vuông'], 'Vẽ đường tròn, đo góc nội tiếp chắn đường kính',
        keo('noiTiep', 'Kéo điểm M tới vị trí 120° trên cung lớn. Em xem góc M có đổi không.', [120], 'M đi đâu trên cung lớn, góc M vẫn bằng nửa góc ở tâm.'),
        (r) => { const g = r.n(4, 17) * 10; return r.n(0, 1) ? so(`Góc ở tâm AOB bằng ${g}°. Góc nội tiếp AMB cùng chắn cung nhỏ AB bằng bao nhiêu độ?`, g / 2, [g, g * 2, 180 - g], `Góc nội tiếp bằng nửa góc ở tâm: ${g} : 2 = ${g / 2}.`) : so(`Góc nội tiếp AMB bằng ${g / 2}°. Góc ở tâm AOB cùng chắn cung đó bằng bao nhiêu độ?`, g, [g / 2, g / 4, 180 - g], `Góc ở tâm gấp đôi góc nội tiếp: ${g / 2} × 2 = ${g}.`); }),
      L('Thể tích hình trụ, hình nón, hình cầu', ['Hình trụ: V = πr²h', 'Hình nón: V = {1/3}πr²h, bằng một phần ba hình trụ cùng đáy, cùng cao', 'Hình cầu: V = {4/3}πr³'], 'Đo bán kính và chiều cao một lon nước rồi tính thể tích',
        keo('tru', 'Kéo để bán kính r = 3 và chiều cao h = 5.', [3, 5], 'V = π × 3² × 5 = 45π.'),
        (r) => { const a = r.n(2, 6), h = r.n(1, 4) * 3, k = r.n(0, 2), dv = 'cm³', v = (x) => `${f(x)}π${NB}${dv}`; return k === 0 ? ch(`Hình trụ có r = ${a} cm, h = ${h} cm. Thể tích là bao nhiêu?`, v(a * a * h), [v(2 * a * h), v(a * h), v(a * a * h / 3), v(a * a * h + a)], `π × ${a}² × ${h} = ${a * a * h}π.`) : k === 1 ? ch(`Hình nón có r = ${a} cm, h = ${h} cm. Thể tích là bao nhiêu?`, v(a * a * h / 3), [v(a * a * h), v(a * h), v(a * a * h / 3 + 3), v(a * a * h / 3 + 1)], `{1/3} × π × ${a}² × ${h} = ${a * a * h / 3}π.`) : ch(`Hình cầu có r = ${a * 3} cm. Thể tích là bao nhiêu?`, v(36 * a ** 3), [v(27 * a ** 3), v(36 * a * a), v(12 * a * a)], `{4/3} × π × ${a * 3}³ = ${f(36 * a ** 3)}π.`); }),
    ],
  };

  /** Ra đủ câu cho một bài: 7 câu khác nhau. Cùng hạt thì cùng bộ câu. */
  function motBai(lop, soBai, hat) {
    const b = BAI[lop][soBai - 1], sinh = S.maySo(hat), r = { so: sinh, n: (x, y) => x + Math.floor(sinh() * (y - x + 1)), c: (ds) => ds[Math.floor(sinh() * ds.length)] };
    const da = new Set(), ds = [];
    for (let i = 0; ds.length < 7 && i < 600; i++) { const q = b.ra(r), k = q.hoi + q.hinh + (q.hoi.startsWith('Số nào') ? q.dung : ''); if (q.sai.length >= 2 && !da.has(k)) { da.add(k); ds.push(q); } }
    const cau = (q) => ({ hoi: q.hoi, hinh: q.hinh, nhieu: false, dung: [q.dung], chon: S.xao([q.dung, ...q.sai], sinh), vi: q.vi });
    const [doan, sua, ...luyen] = ds.map(cau);
    sua.sai = ds[1].sai[0]; sua.chon = sua.chon.filter((x) => x !== sua.sai);
    /* Dấu >, <, = để theo thứ tự quen, khỏi xáo */
    [doan, sua, ...luyen].forEach((c) => { if (c.dung[0].length === 1 && '><='.includes(c.dung[0])) c.chon.sort((x, y) => '><='.indexOf(x) - '><='.indexOf(y)); });
    return { doan, suaLoi: sua, luyen };
  }

  const API = { LOP, BAI, motBai, f, ucln };
  global.TuHocToanBai = API;
  if (node) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
