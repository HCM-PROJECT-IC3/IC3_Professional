/* ============================================================
   js/arena/san3d/s3-mat-bang.js — mặt bằng trường (G1 của docs/PROMPT-NANG-CAP-3D-RPG.md): khu, phòng, cửa, đồ thị đường đi.
   Dữ liệu thuần, KHÔNG cần THREE: chạy được ở chế độ tranh vẽ, trong node (test) và trong Blender (scripts/blender/mat-bang-xam.py).
   0 mạng, 0 Firebase.
     EduMatBang.KHU, .PHONG, .NUT, .CANH       dữ liệu (mét, cùng hệ toạ độ với s3-nen.js: x sang phải, z về phía cổng, y lên trời)
     EduMatBang.duong(tu, den)                 → { nut: [id], diem: [[x, z]], dai } đường ngắn nhất trên đồ thị (Dijkstra); null nếu không tới được
     EduMatBang.duongTu(x, z, den)             → [[x, z], ...] đường từ một điểm bất kỳ (nút đầu cùng khu với điểm đó)
     EduMatBang.diDuoc(x, z, mo)               → em đứng được ở đó không (mo: phòng đang mở cửa)
     EduMatBang.timDuong(x, z, x2, z2, mo, can) → các điểm phải đi qua để không vướng tường, bàn ghế, bồn cây
     EduMatBang.ganNhat(x, z, loc)             → id nút gần điểm (x, z) nhất (loc(id) để lọc)
     EduMatBang.khuCua(x, z)                   → id khu chứa điểm (x, z)
     EduMatBang.tuNg(x, y) / veNg(X, Z)        đổi toạ độ trò chơi (tranh 1280 × 430) ↔ mét. Cùng công thức S3.X, S3.Z của s3-nen.js
     EduMatBang.svg(o)                         → chuỗi SVG mặt bằng (bản vẽ duyệt, bản đồ phẳng cho máy yếu)
   Toạ độ cũ → mới: sân trường cũ chỉ có dải đất y 306..416 của tranh, tức z 0.51..9.86 m. Mặt bằng giữ nguyên vị trí mọi thứ đã
   dựng (dãy phòng, cột cờ, sân chơi) nên KHU của arena-san.js vẫn đúng; phần mới là hiên (z -2.4..-0.25), trong phòng (z -7.8..-2.4),
   lối thông, khu sau. Ở y < 300 công thức S3.Z dùng hệ số 0.045, nên veNg() đổi ngược theo hai nhánh.
   ============================================================ */
(function (global) {
  'use strict';
  const K = 0.0266, KZ = 0.085;
  const tuNg = (x, y) => [(x - 640) * K, (y - 300) * (y < 300 ? 0.045 : KZ)];
  const veNg = (X, Z) => [X / K + 640, Z < 0 ? 300 + Z / 0.045 : 300 + Z / KZ];
  const r2 = (v) => Math.round(v * 100) / 100;
  /** Tâm phòng trên dãy (giống PX trong s3-canh.js): cửa kính trượt ở x + 0.2 .. x + 1.8, cửa sổ ở x - 2.55 .. x - 0.45. */
  const TAM = { lop: tuNg(145, 0)[0], tin: tuNg(375, 0)[0], tv: tuNg(905, 0)[0], tt: tuNg(1135, 0)[0] };
  const TRUOC = -2.4, SAU = -7.8, HIEN = -0.25, ZH = -1.3, CONG = 10.6; // tường trước, tường sau, mép hiên, giữa hiên, vạch cổng

  /** Khu: hop = [x1, z1, x2, z2]. tang = tầng (sân là 0, nhà một tầng mái bằng là 1). */
  const KHU = [
    { id: 'pho', ten: 'Phố trước cổng', hop: [-18.6, CONG, 18.6, 16], tang: 0, viec: 'phụ huynh đưa đón, xe bánh mì, trạm xe buýt' },
    { id: 'san', ten: 'Sân chính', hop: [-6, HIEN, 6, CONG], tang: 0, viec: 'cột cờ, trống trường, bảng tin, chào cờ đầu tuần' },
    { id: 'tay', ten: 'Sân thể thao phía tây', hop: [-18.6, HIEN, -6, CONG], tang: 0, viec: 'sân bóng mini, nhảy dây' },
    { id: 'dong', ten: 'Sân thể thao phía đông', hop: [6, HIEN, 18.6, CONG], tang: 0, viec: 'đường chạy, sân cầu lông, sân bóng rổ' },
    { id: 'hien', ten: 'Hiên dãy phòng', hop: [-16.8, TRUOC, 16.8, HIEN], tang: 1, viec: 'hành lang có mái nối mọi phòng, đi mưa không ướt' },
    { id: 'day', ten: 'Dãy phòng chức năng', hop: [-16.8, SAU, 16.8, TRUOC], tang: 1, viec: 'bốn phòng học và lối thông giữa' },
    { id: 'sau', ten: 'Vườn sau', hop: [-6, -16, 6, SAU], tang: 0, viec: 'vườn chuối, giếng, chỗ dựng phòng mới sau này' },
  ];
  /**
   * Phòng: hop trong nhà, cua = { x, z, huong } (huong = phía cửa mở ra: 'nam' là về phía sân), mo = số trận để mở (khớp
   * EduArenaBanCore.PHONG), ly = lý do đặt ở đây. Phòng có du = true là phòng khu sau: G7 dựng 3D (s3-canh.js
   * phongSau), cửa mở khi nhánh kỹ năng đủ bậc (arena-rpg-core.js). di = [x1, x2, z1]: lối đi trong phòng (tủ, bàn kê ngoài dải đó).
   */
  const PHONG = {
    tin: { ten: 'Phòng Tin học', hop: [-10.1, SAU, -1.62, TRUOC], tam: TAM.tin, mo: 0, ly: 'sát lối thông giữa, gần cổng nhất: việc đầu tiên của em là luyện câu hỏi ở đây' },
    tv: { ten: 'Thư viện', hop: [1.62, SAU, 10.1, TRUOC], tam: TAM.tv, mo: 1, ly: 'đối diện Phòng Tin học qua lối thông, cùng khoảng cách tới cổng: luyện xong đi dọc hiên có mái sang ôn câu sai' },
    tt: { ten: 'Phòng Truyền thống', hop: [10.1, SAU, 16.8, TRUOC], tam: TAM.tt, mo: 2, ly: 'cuối dãy phía đông, phòng rộng để treo bản đồ Hành trình 7 vùng; em tới khi đã quen trường' },
    lop: { ten: 'Lớp học', hop: [-16.8, SAU, -10.1, TRUOC], tam: TAM.lop, mo: 0, theoMa: true, ly: 'cuối dãy phía tây, yên tĩnh nhất; em vào theo mã thầy cô chiếu trên bảng, không cần tìm đường' },
    bt: { ten: 'Bảng tin', hop: [-3.4, -0.2, -1.4, .2], tam: tuNg(548, 0)[0], mo: 3, ngoai: true, ly: 'mép sân chính cạnh lối lên hiên, ai đi qua cũng thấy lịch ngày lễ' },
    tu: { ten: 'Phòng thay đồ', hop: [3.7, -2.4, 5.0, -1.5], tam: tuNg(803, 0)[0], mo: 0, ngoai: true, ly: 'trên hiên cạnh lối thông, giữa hai sân thể thao: thay đồ thể dục xong ra sân bên nào cũng gần' },
    mang: { ten: 'Phòng Mạng máy tính', hop: [-5.5, -15.1, -.6, -11.0], tam: -3.05, mo: 0, du: true, nhanh: 'mang', di: [-4.5, -1.0, -13.8], ly: 'khu sau, đi qua lối thông: phòng máy chủ cần yên và mát, xa sân chơi' },
    dt: { ten: 'Phòng Điều tra', hop: [.6, -15.1, 5.5, -11.0], tam: 3.05, mo: 0, du: true, nhanh: 'antoan', di: [1.0, 4.5, -13.8], ly: 'khu sau, cạnh Phòng Mạng: tìm dấu vết an toàn thông tin cần máy chủ bên cạnh' },
  };
  Object.keys(PHONG).forEach((id) => {
    const p = PHONG[id];
    p.id = id; p.tang = p.ngoai || p.du ? (p.du ? 0 : 1) : 1;
    if (!p.ngoai && !p.du) p.cua = { x: r2(p.tam + 1.0), z: TRUOC, huong: 'nam' };
    else if (p.du) p.cua = { x: r2(p.tam), z: p.hop[3], huong: 'nam' }; /* G7: cửa nhìn về phía dãy phòng trước, qua sân sau */
    else p.cua = { x: r2(p.tam), z: id === 'tu' ? -1.5 : .2, huong: 'nam' };
  });

  // ── Đồ thị đường đi: nút ở cổng, giữa sân, chân bậc hiên, trên hiên trước mỗi cửa, trong mỗi phòng, lối thông, khu sau ──
  const NUT = {
    pho: [0, 13.2], cong: [0, CONG], sanGiua: [0, 5.6], coDo: [1.6, 1.9], bac: [0, .4], hienGiua: [0, ZH],
    sanTay: [-9.5, 4.6], sanDong: [9.5, 4.6], hienTay: [-16.3, ZH], hienDong: [16.3, ZH],
    loi: [0, -4.6], sau: [0, -9.4],
    // chỗ chơi trên sân (đúng KHU.san.cho trong arena-san.js, đổi qua tuNg)
    sut: tuNg(150, 382), day: tuNg(304, 384), chay: tuNg(858, 410), cau: tuNg(1000, 366), ro: tuNg(1186, 378),
  };
  const CANH = [
    ['pho', 'cong'], ['cong', 'sanGiua'], ['sanGiua', 'coDo'], ['sanGiua', 'bac'], ['coDo', 'bac'], ['bac', 'hienGiua'],
    ['sanGiua', 'sanTay'], ['sanGiua', 'sanDong'], ['cong', 'sanTay'], ['cong', 'sanDong'],
    ['sanTay', 'sut'], ['sanTay', 'day'], ['sanDong', 'chay'], ['sanDong', 'cau'], ['sanDong', 'ro'], ['chay', 'cau'], ['cau', 'ro'],
    ['hienGiua', 'loi'], ['loi', 'sau'],
  ];
  // Trên hiên: một hàng nút trước mỗi cửa, nối liền từ đầu tây sang đầu đông; mỗi cửa có chân bậc ngay dưới (hiên chỉ cao 30 cm, bậc chạy suốt dãy)
  const hang = [['hienTay', NUT.hienTay[0]], ['hienGiua', 0]];
  Object.keys(PHONG).forEach((id) => {
    const p = PHONG[id], c = p.cua;
    if (p.du) { NUT['cua_' + id] = [c.x, c.z]; NUT['trong_' + id] = [r2(c.x + (c.x < 0 ? .45 : -.45)), r2(c.z - 1.3)]; /* G7: đứng ở lối đi, vào cửa được hai bước; tủ, bảng ở trước mặt */ CANH.push(['sau', 'cua_' + id], ['cua_' + id, 'trong_' + id]); return; }
    if (p.ngoai) { NUT['cua_' + id] = id === 'tu' ? [c.x, ZH] : [c.x, .5]; if (id === 'tu') hang.push(['cua_tu', c.x]); else CANH.push(['bac', 'cua_bt'], ['coDo', 'cua_bt']); return; }
    NUT['hien_' + id] = [c.x, ZH]; NUT['chan_' + id] = [c.x, tuNg(0, 306)[1]]; NUT['cua_' + id] = [c.x, TRUOC]; NUT['trong_' + id] = [r2(p.tam + 1.98), -4.3]; /* trong phòng: đứng ở lối đi bên phải, bàn ghế ở nửa trái */
    hang.push(['hien_' + id, c.x]);
    CANH.push(['chan_' + id, 'hien_' + id], ['hien_' + id, 'cua_' + id], ['cua_' + id, 'trong_' + id], [c.x < 0 ? 'sanTay' : 'sanDong', 'chan_' + id], ['sanGiua', 'chan_' + id]);
  });
  hang.push(['hienDong', NUT.hienDong[0]]);
  hang.sort((a, b) => a[1] - b[1]).forEach((h, i, ds) => { if (i) CANH.push([ds[i - 1][0], h[0]]); });
  Object.keys(NUT).forEach((k) => { NUT[k] = NUT[k].map(r2); });

  const kc = (a, b) => Math.hypot(NUT[a][0] - NUT[b][0], NUT[a][1] - NUT[b][1]);
  const KE = {}; Object.keys(NUT).forEach((k) => { KE[k] = []; });
  CANH.forEach(([a, b]) => { const d = kc(a, b); KE[a].push([b, d]); KE[b].push([a, d]); });

  /** Đường ngắn nhất (Dijkstra, đồ thị nhỏ nên quét mảng là đủ). tu / den: id nút, hoặc id phòng (đi tới chỗ đứng trong phòng / trước cửa). */
  function nutCua(id) { if (NUT[id]) return id; const p = PHONG[id]; if (!p) return null; return NUT['trong_' + id] ? 'trong_' + id : 'cua_' + id; }
  function duong(tu, den) {
    const a = nutCua(tu), b = nutCua(den);
    if (!a || !b) return null;
    const d = {}, truoc = {}, xong = {};
    Object.keys(NUT).forEach((k) => { d[k] = Infinity; }); d[a] = 0;
    for (;;) {
      let u = null; Object.keys(d).forEach((k) => { if (!xong[k] && d[k] < Infinity && (u === null || d[k] < d[u])) u = k; });
      if (u === null || u === b) break;
      xong[u] = 1; KE[u].forEach(([v, w]) => { if (d[u] + w < d[v]) { d[v] = d[u] + w; truoc[v] = u; } });
    }
    if (d[b] === Infinity) return null;
    const nut = [b]; while (nut[0] !== a) nut.unshift(truoc[nut[0]]);
    return { nut, diem: nut.map((k) => NUT[k].slice()), dai: r2(d[b]) };
  }
  function ganNhat(x, z, loc) {
    let tot = null, dt = Infinity;
    Object.keys(NUT).forEach((k) => { if (loc && !loc(k)) return; const v = Math.hypot(NUT[k][0] - x, NUT[k][1] - z); if (v < dt) { dt = v; tot = k; } });
    return tot;
  }
  const trongHop = (h, x, z) => x >= h[0] && x <= h[2] && z >= h[1] && z <= h[3];
  function khuCua(x, z) {
    const p = Object.keys(PHONG).find((id) => !PHONG[id].ngoai && trongHop(PHONG[id].hop, x, z));
    if (p) return p;
    const k = KHU.find((q) => trongHop(q.hop, x, z));
    return k ? k.id : null;
  }

  /**
   * Chỗ em đứng được (cảnh 3D): sân, bậc hiên chạy suốt dãy, hiên, khung cửa của phòng ĐANG MỞ, chỗ trống trong phòng, lối thông.
   * mo = { id phòng: true } (cửa kính trượt mở). (x, z) là tâm người, nên mặt tường chừa .25 m, đồ đạc chừa RB: vai, cặp sách không lấn vào tường, tủ.
   */
  const XM = 16.38, ZS = tuNg(0, 306)[1], ZY = tuNg(0, 416)[1], RB = .2;
  /** Đồ đặt trên sàn từng phòng: [x1, z1, x2, z2], x theo tâm phòng, khớp trongPhong, doMoi, phongSau trong s3-canh.js. Đổi đồ bên đó thì đổi ở đây. */
  const DO = { lop: [[1, -6.45, 2.13, -5.9], [-2.75, -5.21, .775, -3.49], [-2.75, -3.5, .48, -2.74]], tin: [[.9, -6.75, 2.6, -6.2], [-2.75, -5.275, 1.11, -3.225], [-2.75, -3.3, .83, -2.74]], /* hai ô cuối: hai dãy bàn, khe giữa và khe sau lưng ghế; khe quá hẹp nên không cho vào kẻo kẹt */ tv: [[-2.52, -6.8, .72, -6.19], [2.5, -6.3, 2.75, -3.7], [-2.7, -3.65, -2.2, -3.15], [-2.7, -5.35, -2.2, -4.85], [1.5, -6.7, 2, -6.3]], tt: [[2.48, -6.1, 2.75, -3.7], [-2.4, -6.35, .4, -5.85]],
    mang: [[-2.25, -13.32, -1.58, -11.68]], dt: [[1.59, -13.37, 2.21, -11.63]] };
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k < 3; k++) { const x = -2 + k * 1.15, z = -3.7 - r * 1.3; DO.lop.push([x - .475, z - .21, x + .475, z + .21], [x - .18, z + .21, x + .18, z + .6]); }
    for (let k = 0; k < 4; k++) { const x = -2.2 + k * .95, z = -3.5 - r * 1.5; DO.tin.push([x - .46, z - .275, x + .46, z + .275], [x - .18, z + .275, x + .18, z + .75]); }
  }
  const vuong = (id, x, z) => DO[id].some((o) => { const dx = Math.max(o[0] - x, 0, x - o[2]), dz = Math.max(o[1] - z, 0, z - o[3]); return dx * dx + dz * dz < RB * RB; });
  function diDuoc(x, z, mo) {
    if (!(Math.abs(x) <= XM)) return false;
    if (z >= ZS && z <= ZY) return true;
    if (z >= -.3 && z < ZS) return !(x > -3.5 && x < -1.3 && z < .25); /* bậc hiên, trừ chân bảng tin */
    if (z >= -2.15 && z < -.3) return !(x > 3.5 && x < 5.2 && z < -1.32); /* hiên, trừ Phòng thay đồ */
    if (z < -2.15 && z >= -8.05 && Math.abs(x) <= 1.35) return true; /* lối thông giữa, thông ra vườn sau (G7) */
    if (z < -8.05 && z >= -10.75) return Math.abs(x) <= 5.8; /* sân sau lát gạch trước hai phòng khu sau */
    for (const id of ['mang', 'dt']) {
      const p = PHONG[id];
      if (!mo || !mo[id] || z >= -10.75 || z < p.hop[1]) continue;
      if (z >= p.hop[3] - .45) { if (Math.abs(x - p.cua.x) <= .5) return true; continue; } /* khung cửa kính, tường dày .2 */
      if (z >= p.di[2] && x >= p.di[0] && x <= p.di[1] && !vuong(id, x - p.tam, z)) return true;
    }
    for (const id of ['lop', 'tin', 'tv', 'tt']) {
      const p = PHONG[id];
      if (!mo || !mo[id] || x < p.hop[0] || x > p.hop[2]) continue;
      if (z >= -2.85 && z < -2.15) return Math.abs(x - p.cua.x) <= .55 && !vuong(id, x - p.tam, z); /* khung cửa, tường dày .2 */
      if (z >= -6.0 && z < -2.85) return x >= p.tam - 2.5 && x <= p.tam + 2.5 && !vuong(id, x - p.tam, z);
    }
    return false;
  }

  // ── Tìm đường tránh tường, đồ đạc, bồn cây: lưới ô .15 m, loang từ chỗ em đứng rồi kéo thẳng ──
  const O = .15, GX = -16.5, GZ = -14, NX = 221, NZ = 160;
  const tuDo = (x, z, mo, can) => { if (!diDuoc(x, z, mo)) return false; for (let i = 0; can && i < can.length; i++) { const c = can[i]; if (Math.hypot(x - c[0], z - c[1]) < c[2] + .22) return false; } return true; };
  /** Đi thẳng từ (x1, z1) tới (x2, z2) có vướng gì không. */
  function thong(x1, z1, x2, z2, mo, can) {
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / .06));
    for (let i = 1; i <= n; i++) if (!tuDo(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, mo, can)) return false;
    return true;
  }
  /** Chỗ đứng được gần (x, z) nhất, trong vòng xa mét. */
  function choTrong(x, z, mo, can, xa) {
    if (tuDo(x, z, mo, can)) return [x, z];
    for (let r = .08; r <= (xa || 1.6); r += .08) for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (tuDo(u, v, mo, can)) return [u, v]; }
    return null;
  }
  /** Đường từ (x, z) tới (x2, z2): [[x, z], ...] không kể điểm đầu. Đích nằm trong tường, trong phòng khoá thì tới chỗ đứng được gần đích nhất. */
  function timDuong(x, z, x2, z2, mo, can) {
    if (thong(x, z, x2, z2, mo, can)) return [[x2, z2]];
    const g = new Int8Array(NX * NZ), cha = new Int32Array(NX * NZ).fill(-1), f = new Float32Array(NX * NZ).fill(1e9), P = (i) => [GX + (i % NX) * O, GZ + ((i / NX) | 0) * O];
    const mo1 = (i) => { if (!g[i]) { const p = P(i); g[i] = tuDo(p[0], p[1], mo, can) ? 1 : 2; } return g[i] === 1; };
    let dau = -1, bd = 1e9; const ci = Math.round((x - GX) / O), cj = Math.round((z - GZ) / O);
    for (let j = cj - 3; j <= cj + 3; j++) for (let i = ci - 3; i <= ci + 3; i++) { if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const k = j * NX + i, p = P(k), d = Math.hypot(p[0] - x, p[1] - z); if (d < bd && mo1(k) && (d < .12 || thong(x, z, p[0], p[1], mo, can))) { bd = d; dau = k; } }
    if (dau < 0) return null;
    /* loang theo thùng khoảng cách: mỗi bước dài 1 hoặc 1.414 ô */
    const thung = [[dau]]; f[dau] = 0; let tot = dau, td = 1e9;
    for (let b = 0; b < thung.length; b++) { const ds = thung[b]; for (let n = 0; ds && n < ds.length; n++) {
      const i = ds[n]; if (Math.floor(f[i]) !== b) continue; const ix = i % NX, iz = (i / NX) | 0, p = P(i), d = Math.hypot(p[0] - x2, p[1] - z2); if (d < td - 1e-6) { td = d; tot = i; }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const u = ix + dx, v = iz + dz; if ((!dx && !dz) || u < 0 || v < 0 || u >= NX || v >= NZ) continue; const k = v * NX + u, c = f[i] + (dx && dz ? 1.4142 : 1); if (c >= f[k] - 1e-4 || !mo1(k) || (dx && dz && (!mo1(iz * NX + u) || !mo1(v * NX + ix)))) continue; f[k] = c; cha[k] = i; const q = Math.floor(c); (thung[q] || (thung[q] = [])).push(k); }
    } if (td < O * .5) break; }
    const r = []; for (let i = tot; i >= 0; i = cha[i]) r.push(P(i)); r.push([x, z]); r.reverse();
    if (td < .4 && tuDo(x2, z2, mo, can) && thong(r[r.length - 1][0], r[r.length - 1][1], x2, z2, mo, can)) r.push([x2, z2]);
    const s = []; for (let i = 0; i < r.length - 1;) { let k = r.length - 1; while (k > i + 1 && !thong(r[i][0], r[i][1], r[k][0], r[k][1], mo, can)) k = k - i > 16 ? i + ((k - i) * .7 | 0) : k - 1; s.push(r[k]); i = k; }
    return s;
  }
  /** Máy quay đi từ (x1, z1) sang (x2, z2) có cắt qua tường không: tường trước, tường sau dãy phòng, tường trước hai phòng khu sau. Mỗi bức: [mặt sau, mặt trước, các khoảng cửa]. */
  const LO = [[-2.68, -2.32, [[-1.5, 1.5]].concat(['lop', 'tin', 'tv', 'tt'].map((id) => [TAM[id] + .3, TAM[id] + 1.7]))], [-7.9, -7.62, [[-1.5, 1.5]]], [-11.28, -10.9, [[-3.7, -2.4], [2.4, 3.7]]]];
  /** Đang ở ngăn nào sau tường trước: id phòng, 'loi' (lối thông), 'vach' (trong vách ngăn), '' (ngoài trời). */
  function ngan(x, z) {
    if (z <= -2.68 && z >= -7.62) { if (Math.abs(x) <= 1.55) return 'loi'; return ['lop', 'tin', 'tv', 'tt'].find((id) => Math.abs(x - TAM[id]) <= 2.7) || 'vach'; }
    if (z <= -11.28) return ['mang', 'dt'].find((id) => Math.abs(x - PHONG[id].tam) <= 2.2) || 'vach';
    return '';
  }
  function quaTuong(x1, z1, x2, z2) {
    const n1 = ngan(x1, z1), n2 = ngan(x2, z2); if (n2 === 'vach' || (n1 && n2 && n1 !== n2)) return true;
    return LO.some(([za, zb, cua]) => {
      if (Math.max(z1, z2) <= za || Math.min(z1, z2) >= zb) return false;
      const x = (z) => (Math.abs(z2 - z1) < 1e-6 ? x2 : x1 + (x2 - x1) * (z - z1) / (z2 - z1)), k = (z) => Math.max(za, Math.min(zb, z)), p = Math.abs(z2 - z1) < 1e-6 ? x1 : x(k(z1)), q = x(k(z2));
      return !cua.some((c) => Math.min(p, q) >= c[0] && Math.max(p, q) <= c[1]); /* đoạn nằm trong bề dày tường phải lọt trọn trong một khoảng cửa */
    });
  }

  /** Nút đầu tiên khi em đang đứng ở (x, z): chỉ chọn nút cùng khu (không "thấy" nút bên kia bức tường). */
  function nutDau(x, z) {
    const k = khuCua(x, z), trong = PHONG[k] && !PHONG[k].ngoai;
    if (trong) return ganNhat(x, z, (n) => n === 'trong_' + k || n === 'cua_' + k);
    if (k === 'sau' || (k === 'day' && z < -5.2 && Math.abs(x) <= 1.6)) return ganNhat(x, z, (n) => /^(loi|sau|cua_(mang|dt))$/.test(n)); /* G7: vườn sau */
    if (k === 'hien' || (k === 'day' && Math.abs(x) <= 1.6)) return ganNhat(x, z, (n) => /^(hien|cua_tu|loi)/.test(n) || (k === 'day' && n === 'loi'));
    return ganNhat(x, z, (n) => !/^(hien|cua_(lop|tin|tv|tt|tu|mang|dt)|trong_|loi|sau)/.test(n));
  }
  /** Đường từ điểm (x, z) tới nút / phòng den: [[x, z], ...] bắt đầu bằng chính điểm đó; bỏ nút đầu nếu nó nằm ngược hướng. */
  function duongTu(x, z, den) {
    const a = nutDau(x, z), r = a && duong(a, den);
    if (!r) return null;
    const d = r.diem.slice();
    if (d.length > 1 && Math.hypot(d[1][0] - x, d[1][1] - z) < Math.hypot(d[1][0] - d[0][0], d[1][1] - d[0][1])) d.shift();
    d.unshift([r2(x), r2(z)]);
    return d;
  }

  /** Bản vẽ SVG mặt bằng, nhìn từ trên xuống (bắc ở trên). o: { w, dau: [id phòng đã mở], noi: id nút "em đang ở", di: [id nút đường đi] } */
  function svg(o) {
    o = o || {};
    const x0 = -20, z0 = -17, x1 = 20, z1 = 16.5, s = (o.w || 960) / (x1 - x0), W = (x1 - x0) * s, H = (z1 - z0) * s;
    const P = (x, z) => `${r2((x - x0) * s)} ${r2((z - z0) * s)}`;
    const hop = (h, mau, net) => `<rect x="${r2((h[0] - x0) * s)}" y="${r2((h[1] - z0) * s)}" width="${r2((h[2] - h[0]) * s)}" height="${r2((h[3] - h[1]) * s)}" fill="${mau}" stroke="${net || '#4b5056'}" stroke-width="1.2"/>`;
    const chu = (x, z, t, c, dam) => `<text x="${r2((x - x0) * s)}" y="${r2((z - z0) * s)}" font-size="${c || 13}" text-anchor="middle" font-family="Arial, sans-serif" fill="#22313f"${dam ? ' font-weight="700"' : ''}>${t}</text>`;
    const MAU = { pho: '#e9e6df', san: '#eef4f8', tay: '#e3efe4', dong: '#e3efe4', hien: '#f7f5f0', day: '#ffffff', sau: '#e6efdc' };
    const mo = o.dau ? new Set(o.dau) : null;
    let g = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(W)} ${r2(H)}" width="${r2(W)}" height="${r2(H)}" role="img" aria-label="Mặt bằng trường">`;
    g += `<rect width="100%" height="100%" fill="#f4f8fb"/>`;
    KHU.forEach((k) => { g += hop(k.hop, MAU[k.id], '#b9c3cc'); });
    Object.keys(PHONG).forEach((id) => {
      const p = PHONG[id], khoa = mo && !mo.has(id) && !p.du;
      g += hop(p.hop, p.du ? '#f4f8fb' : khoa ? '#eceff2' : '#dcebf7', p.du ? '#9aa6b1' : '#2b5f8e');
      if (p.du) g = g.replace(/stroke-width="1.2"\/>$/, 'stroke-width="1.2" stroke-dasharray="5 4"/>');
      const cx = (p.hop[0] + p.hop[2]) / 2, cz = (p.hop[1] + p.hop[3]) / 2, nho = p.ngoai;
      if (!nho) g += chu(cx, cz, p.ten, p.du ? 12 : 14, 1);
      if (!nho && (p.du || khoa)) g += chu(cx, cz + 1.1, p.du ? 'mở theo kỹ năng' : 'còn khoá', 12);
      g += `<line x1="${r2((p.cua.x - .8 - x0) * s)}" y1="${r2((p.cua.z - z0) * s)}" x2="${r2((p.cua.x + .8 - x0) * s)}" y2="${r2((p.cua.z - z0) * s)}" stroke="#f4b740" stroke-width="4"/>`;
    });
    g += chu(PHONG.bt.tam, 1.3, 'Bảng tin', 12) + chu(PHONG.tu.tam + .2, -2.9, 'Phòng thay đồ', 12);
    CANH.forEach(([a, b]) => { g += `<path d="M${P(NUT[a][0], NUT[a][1])}L${P(NUT[b][0], NUT[b][1])}" stroke="#7aa9cf" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/>`; });
    if (o.di && o.di.length > 1) g += `<path d="M${o.di.map((k) => P(NUT[k][0], NUT[k][1])).join('L')}" stroke="#2b7bc0" stroke-width="3.5" fill="none" stroke-linejoin="round"/>`;
    Object.keys(NUT).forEach((k) => { g += `<circle cx="${r2((NUT[k][0] - x0) * s)}" cy="${r2((NUT[k][1] - z0) * s)}" r="${k === o.noi ? 6 : 2.6}" fill="${k === o.noi ? '#2b7bc0' : '#7aa9cf'}"/>`; });
    // cột cờ, cổng, tên khu
    g += `<circle cx="${r2((0 - x0) * s)}" cy="${r2((.42 - z0) * s)}" r="5" fill="#c62f25"/>` + chu(0, -.25 + 1.75, 'Cột cờ', 12);
    g += `<line x1="${r2((-3 - x0) * s)}" y1="${r2((CONG - z0) * s)}" x2="${r2((3 - x0) * s)}" y2="${r2((CONG - z0) * s)}" stroke="#4b5056" stroke-width="5"/>` + chu(0, CONG + 1.3, 'Cổng trường', 13, 1);
    [['pho', 0, 15.3], ['san', 0, 8], ['tay', -12, 9.6], ['dong', 12, 9.6], ['hien', -5, -.7], ['sau', 0, -16.2]].forEach(([id, x, z]) => { g += chu(x, z, KHU.find((k) => k.id === id).ten, 12); });
    return g + '</svg>';
  }

  const API = { KHU, PHONG, NUT, CANH, duong, duongTu, diDuoc, thong, choTrong, timDuong, quaTuong, DO, ganNhat, khuCua, tuNg, veNg, svg, MOC: { TRUOC, SAU, HIEN, ZH, CONG } };
  global.EduMatBang = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
