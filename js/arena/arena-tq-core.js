/* ============================================================
   js/arena/arena-tq-core.js — "Tham quan phòng": kể chuyện 3D theo cuộn trang cho 4 phòng chức năng
   của Sân trường (Lớp học, Phòng Tin học là phòng máy vi tính, Thư viện, Phòng Truyền thống).
   Hàm thuần, chạy được trong Node (test: js/arena/__tests__/arena-tq-core.test.js). Cảnh và hộp thoại ở arena-tq.js.
     EduArenaTqCore.PHONG                   id → { ten, mau, vao } các phòng có tham quan
     EduArenaTqCore.chuong(id, ctx)         các chặng: [{ nhan (tên ngắn trên nút chặng), ten, chu, cam: [x, y, z, quay, cui], g }]
         ctx = { goal, correct, games, khoa, moSau, vung: [{ name, lead }] } (thiếu thì dùng mặc định)
     EduArenaTqCore.camAt(ds, f)            camera ở vị trí cuộn f (0 … số chặng - 1), chuyển êm giữa 2 chặng
     EduArenaTqCore.chuongAt(n, f)          chặng đang đọc (làm tròn, kẹp trong 0 … n - 1)
     EduArenaTqCore.tuDong(id, p)           true khi em vào phòng này lần đầu (tự mở tham quan; Lớp học thì không)
   Toạ độ (đơn vị ~ cm): x sang phải, y lên trên (sàn = 0), z ra phía cửa (tường cuối ở z = -800).
   cam = [x, y, z, quay sang phải (độ), cúi xuống (độ)]. 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';

  const PHONG = {
    lop: { ten: 'Lớp học', mau: '#c8402f', vao: 'Vào lớp' },
    tin: { ten: 'Phòng Tin học', mau: '#2f7fc4', vao: 'Vào phòng máy' },
    tv: { ten: 'Thư viện', mau: '#3f9a62', vao: 'Vào Thư viện' },
    tt: { ten: 'Phòng Truyền thống', mau: '#8a4f9e', vao: 'Vào Phòng Truyền thống' },
  };
  // 7 vùng của Hành trình IC3 (js/arena/arena-quest-core.js REGIONS); arena-tq.js đưa bản thật vào ctx.vung khi có
  const VUNG = ['Căn bản về công nghệ', 'Công dân số', 'Quản lý thông tin', 'Sáng tạo nội dung', 'Giao tiếp', 'Hợp tác, cộng tác', 'An toàn và bảo mật']
    .map((name) => ({ name, lead: '' }));
  const TONG = [0, 230, 380, 0, 14];   // đứng ở cửa nhìn vào cả phòng
  const CUOI = [0, 270, 170, 0, 22];   // lùi ra, nhìn từ trên cao (phòng có chỗ của em ở bên trái thì lệch camera sang đó)

  /** Các chặng của phòng id. Câu chữ ngắn, đúng như phòng thật làm được (không hứa thứ phòng không có). */
  function chuong(id, ctx) {
    const c = ctx || {}, goal = c.goal || 10, ok = Math.max(0, c.correct || 0), v = (c.vung && c.vung.length ? c.vung : VUNG);
    const het = c.khoa
      ? { ten: 'Phòng chưa mở', chu: `${PHONG[id].ten} mở khi em đã luyện ${c.moSau} trận ở Phòng Tin học. Em đang có ${c.games || 0} trận.` }
      : null;
    if (id === 'tin') return [
      { nhan: 'Cả phòng', ten: 'Phòng máy vi tính', cam: TONG, chu: 'Đây là Phòng Tin học của trường. Mỗi bạn ngồi một máy, thầy Tin học ở bàn giáo viên cạnh bảng.' },
      { nhan: 'Bộ máy tính', ten: 'Một bộ máy tính có gì', cam: [-232, 150, -128, -6, 20], g: 'may', chu: 'Màn hình là thiết bị ra. Bàn phím và chuột là thiết bị vào. Thân máy chứa CPU, RAM và ổ cứng. Đây là bài đầu tiên của IC3.' },
      { nhan: 'Màn hình', ten: 'Trên màn hình là câu hỏi', cam: [-260, 110, -196, 0, 2], g: 'man', chu: 'Vào phòng, em chọn bài rồi luyện từng câu và đấu với các bạn máy. Mỗi câu đúng được xu để mua đồ ở Tủ đồ.' },
      { nhan: 'Bảng', ten: 'Việc hôm nay trên bảng', cam: [110, 190, -230, -20, 4], g: 'bang', chu: `Việc hôm nay là trả lời đúng ${goal} câu, em đã đúng ${Math.min(ok, goal)} câu. Thầy cô cũng chiếu bài giảng lên bảng này.` },
      { nhan: 'Nội quy', ten: 'Nội quy phòng máy', cam: [100, 180, -300, 90, 0], g: 'noiquy', chu: 'Không mang đồ ăn, nước uống vào phòng. Không tự tháo dây. Học xong thì tắt máy đúng cách: Start, rồi Shut down.' },
      Object.assign({ nhan: 'Chỗ của em', ten: 'Chỗ của em', cam: [-170, 260, 150, 0, 24], g: 'cho', chu: 'Máy của em đã bật sẵn. Bấm Vào phòng máy để chọn bài và bắt đầu luyện.' }, het),
    ];
    if (id === 'tv') return [
      { nhan: 'Cả phòng', ten: 'Thư viện', cam: TONG, chu: 'Thư viện là nơi ôn lại. Ở đây yên tĩnh, không tính giờ, không có đối thủ.' },
      { nhan: 'Kệ sách', ten: 'Kệ sách', cam: [60, 170, -170, 0, 2], g: 'ke', chu: 'Câu nào em làm sai, cô thủ thư cất lại trên kệ, xếp theo từng bài. Câu sai ở bài nào thì em ôn bài đó.' },
      { nhan: 'Sổ tay', ten: 'Sổ tay câu sai', cam: [-200, 196, -258, 0, 42], g: 'so', chu: 'Mở Sổ tay, mỗi thẻ là một câu em từng làm sai. Em lật thẻ, tự nhớ đáp án rồi xem lại lời giải.' },
      { nhan: 'Hộp ôn', ten: 'Ôn cách quãng', cam: [178, 180, -190, 0, 25], g: 'hop', chu: 'Thẻ trả lời đúng chuyển sang hộp sau: ôn lại sau 1 ngày, 3 ngày, rồi 7 ngày. Trả lời sai thì thẻ về hộp đầu.' },
      Object.assign({ nhan: 'Vào ôn', ten: 'Vào ôn bài', cam: CUOI, g: 'cho', chu: 'Ôn vài thẻ mỗi ngày là đủ. Bấm Vào Thư viện để mở Sổ tay câu sai của em.' }, het),
    ];
    if (id === 'tt') return [
      { nhan: 'Cả phòng', ten: 'Phòng Truyền thống', cam: TONG, chu: 'Phòng Truyền thống giữ lại hành trình của các bạn đã học IC3 ở trường mình.' },
      { nhan: 'Bảy vùng', ten: 'Bảy vùng đất', cam: [120, 196, -120, 0, 0], g: 'vung', chu: `Hành trình IC3 đi qua ${v.length} vùng, mỗi vùng là một chủ đề, từ ${v[0].name} tới ${v[v.length - 1].name}. Cuối cùng là trận Trùm cuối trộn cả ${v.length} chủ đề.` },
      { nhan: 'Vùng 1', ten: `Vùng 1: ${v[0].name}`, cam: [-390, 190, -560, 0, 0], g: 'v1', chu: `${v[0].lead ? v[0].lead + ' ' : ''}Mỗi vùng là một trận ngắn, mỗi vùng một cách chơi khác nhau. Chặng nào em cũng vào được, không cần đi theo thứ tự.` },
      { nhan: 'Tủ kỷ vật', ten: 'Tủ kỷ vật', cam: [-196, 182, -222, 0, 22], g: 'tu', chu: 'Mỗi chặng được 1 đến 3 sao. Đủ sao cả vùng thì mở rương xu. Xu đổi được hộp Linh vật ở căn-tin.' },
      Object.assign({ nhan: 'Lên đường', ten: 'Lên đường', cam: [90, 236, 60, 0, 10], g: 'cho', chu: 'Bản đồ gợi ý chặng em nên đi tiếp. Bấm Vào Phòng Truyền thống để mở bản đồ.' }, het),
    ];
    if (id === 'lop') return [
      { nhan: 'Cả phòng', ten: 'Lớp học', cam: TONG, chu: 'Lớp học là nơi cả lớp chơi cùng nhau trong giờ học, theo phòng thầy cô mở.' },
      { nhan: 'Bảng', ten: 'Mã phòng trên bảng', cam: [40, 188, -370, 0, -3], g: 'bang', chu: 'Thầy cô chiếu mã phòng 6 ký tự lên bảng. Mã không có số 0, 1 và chữ O, I, L nên em đừng lo nhầm.' },
      { nhan: 'Bàn của em', ten: 'Bàn của em', cam: [-226, 160, -112, 0, 26], g: 'ban', chu: 'Em nhập họ tên và mã phòng là vào cùng cả lớp. Cả lớp trả lời cùng một câu, kết quả hiện trên màn chiếu.' },
      Object.assign({ nhan: 'Vào lớp', ten: 'Vào lớp', cam: [-150, 260, 150, 0, 24], g: 'cho', chu: 'Khi thầy cô đã chiếu mã, bấm Vào lớp rồi nhập mã.' }, het),
    ];
    return [];
  }

  const keo = (a, lo, hi) => Math.min(hi, Math.max(lo, a));
  const em = (u) => u * u * (3 - 2 * u); // smoothstep: đi chậm ở đầu và cuối mỗi đoạn
  /** Camera ở vị trí cuộn f: nội suy êm giữa chặng i và i + 1. */
  function camAt(ds, f) {
    if (!ds || !ds.length) return [0, 0, 0, 0, 0];
    const n = ds.length, x = keo(Number(f) || 0, 0, n - 1), i = Math.min(n - 2, Math.floor(x));
    if (n === 1) return ds[0].cam.slice();
    const u = em(x - i), a = ds[i].cam, b = ds[i + 1].cam;
    return a.map((v, k) => v + (b[k] - v) * u);
  }
  const chuongAt = (n, f) => keo(Math.round(Number(f) || 0), 0, Math.max(0, n - 1));
  /** Lần đầu vào phòng (chưa xem) thì tự mở tham quan; Lớp học thì không (vào theo mã của thầy cô, cần nhanh). */
  const tuDong = (id, p) => !!PHONG[id] && id !== 'lop' && !((p && p.tqXem) || {})[id];

  const API = { PHONG, VUNG, chuong, camAt, chuongAt, tuDong };
  global.EduArenaTqCore = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
