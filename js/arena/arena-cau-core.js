/* ============================================================
   js/arena/arena-cau-core.js — LOGIC THUẦN của Sân cầu lông (js/arena/arena-cau.js). Không DOM, không mạng → kiểm được trong Node.
   Đơn vị: mét, giây. x sang phải, y lên trời, z: phía em dương, phía bạn âm, lưới ở z = 0.
   Luật: trả lời đúng câu hỏi thì em giao cầu, sai thì bạn giao. Chỉ bên giao cầu ghi được điểm (luật cầu lông cũ), nên phải học mới thắng.
     bay(p, v, gio)                    đường cầu bay từ p với vận tốc v → { ds: [[x, y, z], ...] mỗi NHIP giây, luoi, roi: [x, z], t }
     danh(p, dich, kieu, gio, manh)    tìm cú đánh từ p rơi đúng chỗ dich = [x, z], qua lưới
     diem(d, tu, x, z, phia)           thời điểm đánh tốt nhất của người đứng ở (x, z)
     nhip(lech, muc)                   bấm lệch bao nhiêu giây → 'dep' | 'tot' | 'yeu' | ''
     chonCu(nut, cao, phia, huong, chat, rng)   nút bấm + độ cao cầu → kiểu đánh và chỗ rơi
   ============================================================ */
(function (global) {
  'use strict';
  const DAI = 5.2, RONG = 2.35, LUOI = 1.32, GIAO = 1.55; // nửa dài, nửa rộng sân mini; cao lưới; vạch giao cầu ngắn
  const NHIP = 1 / 60, G = 9.8, CAN = 0.12;               // CAN: sức cản không khí, cầu lông bay chậm dần rồi rơi dốc
  const TAM = 1.25, TAM_LAO = 2.35, CAO_MAX = 2.45;       // tầm với khi đứng, khi lao người; cao nhất với tới (có nhảy)
  const kep = (v, a, b) => Math.max(a, Math.min(b, v));

  // ── Mức đấu. chay: tốc độ bạn chạy; nghi: chậm phản xạ; hong: khả năng đánh hỏng; cua: khung giờ canh nhịp của em; do: máy đưa em tới chỗ cầu rơi ──
  const MUC = {
    de: { ten: 'Bống', chu: 'Mới tập', chay: 2.3, nghi: .46, hong: .13, dap: .15, hiem: .35, cua: [.12, .28, .46], do: 1, em: 4.2 },
    vua: { ten: 'Nam', chu: 'Chơi quen tay', chay: 3.0, nghi: .30, hong: .09, dap: .38, hiem: .62, cua: [.09, .22, .38], do: .55, em: 4.2 },
    kho: { ten: 'Minh', chu: 'Đội tuyển trường', chay: 3.2, nghi: .25, hong: .08, dap: .42, hiem: .75, cua: [.075, .19, .34], do: .3, em: 4.4 },
  };
  // ── Sân. gio: gió nền (m/s) [ngang, dọc]; giat: đổi theo từng pha cầu; mo: số trận thắng để mở ──
  const SAN = {
    nha: { ten: 'Nhà đa năng', chu: 'Trong nhà, không gió', gio: [0, 0], giat: 0, mo: 0 },
    san: { ten: 'Sân trường', chu: 'Gió nhẹ, đổi hướng', gio: [0, 0], giat: .8, mo: 0 },
    bien: { ten: 'Bãi biển', chu: 'Gió biển thổi ngang', gio: [1.3, 0], giat: .4, mo: 2 },
    dinh: { ten: 'Sân đình đêm hội', chu: 'Gió giật từng pha', gio: [0, 0], giat: 1.7, mo: 5 },
  };
  const daMo = (p, id) => !!SAN[id] && ((p && p.cau && p.cau.thang) || 0) >= SAN[id].mo;
  function gioCua(id, rng) {
    const s = SAN[id] || SAN.nha, r = () => (rng() * 2 - 1) * s.giat;
    return [s.gio[0] + r(), s.gio[1] + r() * .5];
  }

  // ── Đường bay ──
  /** nhanh: chỉ cần chỗ rơi, không giữ từng mẫu (dùng khi dò cú đánh, đỡ rác bộ nhớ, đỡ giật hình lúc chạm cầu). */
  function bay(p, v, gio, nhanh) {
    let [x, y, z] = p, [a, b, c] = v; const w = gio || [0, 0], ds = nhanh ? null : [[x, y, z]]; let luoi = null, cham = false, t = 0;
    while (y > 0 && t < 6) {
      const ra = a - w[0], rc = c - w[1], toc = Math.hypot(ra, b, rc), k = CAN * toc;
      a -= k * ra * NHIP; b -= (G + k * b) * NHIP; c -= k * rc * NHIP;
      const z0 = z, y0 = y, x0 = x; x += a * NHIP; y += b * NHIP; z += c * NHIP; t += NHIP;
      if (!cham && luoi === null && z0 * z <= 0 && z0 !== z) {
        const u = z0 / (z0 - z); luoi = y0 + (y - y0) * u;
        if (luoi < LUOI && Math.abs(x0 + (x - x0) * u) < RONG + .35) { cham = true; z = Math.sign(z0) * .06; x = x0; a *= .1; c = Math.sign(z0) * .35; b = Math.min(0, b * .2); } // vướng lưới: rơi xuống phía người đánh
      }
      if (ds) ds.push([x, Math.max(0, y), z]);
    }
    return { ds, luoi, cham, roi: [x, z], t, v0: Math.hypot(...v) };
  }
  // góc: độ ngẩng (rad) hoặc null = bay căng: tìm góc thấp nhất vừa qua lưới. toc: tốc độ tối đa
  const KIEU = {
    bong: { ten: 'Bổng', goc: .92 }, nang: { ten: 'Nâng cầu', goc: 1.12 }, nho: { ten: 'Bỏ nhỏ', goc: .30, qua: .16 }, luoi: { ten: 'Gài lưới', goc: 1.05, qua: .10 },
    dap: { ten: 'Đập', cang: 23 }, tat: { ten: 'Tạt', cang: 15 }, day: { ten: 'Đẩy', goc: .52, qua: .15 },
    giaocao: { ten: 'Giao cầu cao', goc: 1.0 }, giaongan: { ten: 'Giao cầu ngắn', goc: .62, qua: .12 },
  };
  /** Tốc độ để cầu rơi cách gốc một đoạn d theo góc g (tìm nhị phân, không gió). */
  function tocRoi(p, h, d, g, goi) {
    let lo = goi ? goi * .8 : 1, hi = goi ? goi * 1.5 : 70; /* goi: tốc độ vừa tìm ở góc gần đó, dò quanh nó cho nhanh */
    for (let i = 0, n = goi ? 15 : 22; i < n; i++) { const m = (lo + hi) / 2, b = bay([0, p[1], 0], [m * Math.cos(g), m * Math.sin(g), 0], null, 1); if (b.roi[0] < d) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  /** Độ cao cầu khi qua mặt lưới (không gió), dùng để nâng góc cho qua lưới. */
  function quaLuoi(p, u, v) { const b = bay(p, [u[0] * v[0], v[1], u[1] * v[0]], null, 1); return b.luoi === null ? -1 : b.luoi; }
  function danh(p, dich, kieu, gio, manh) {
    const K = KIEU[kieu], dx = dich[0] - p[0], dz = dich[1] - p[2], d = Math.max(.3, Math.hypot(dx, dz)), u = [dx / d, dz / d];
    let g, s;
    if (K.cang) {
      // Đánh căng: giữ tốc độ, tìm góc cắm xuống đúng chỗ; vướng lưới thì ngẩng dần lên
      s = K.cang * (manh || 1); let lo = -1.2, hi = .5;
      for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, b = bay([0, p[1], 0], [s * Math.cos(m), s * Math.sin(m), 0], null, 1); if (b.roi[0] < d) lo = m; else hi = m; }
      g = (lo + hi) / 2;
      for (let i = 0; i < 60 && quaLuoi(p, u, [s * Math.cos(g), s * Math.sin(g)]) < LUOI + .07; i++) g += .012;
      // ngẩng lên thì cầu bay dài: giảm tốc cho khỏi ra ngoài
      const xa = (Math.sign(dz) * (DAI - .35) - p[2]) / (u[1] || 1e-6);
      for (let i = 0; i < 40; i++) { const b = bay([0, p[1], 0], [s * Math.cos(g), s * Math.sin(g), 0], null, 1); if (b.roi[0] <= Math.max(d, Math.abs(xa))) break; s *= .96; for (let j = 0; j < 30 && quaLuoi(p, u, [s * Math.cos(g), s * Math.sin(g)]) < LUOI + .07; j++) g += .012; }
    } else {
      g = K.goc; s = tocRoi(p, 0, d, g);
      for (let i = 0; i < 40 && g < 1.45 && quaLuoi(p, u, [s * Math.cos(g), s * Math.sin(g)]) < LUOI + (K.qua || .3); i++) { g += .03; s = tocRoi(p, 0, d, g, s); }
    }
    return Object.assign(bay(p, [u[0] * s * Math.cos(g), s * Math.sin(g), u[1] * s * Math.cos(g)], gio), { kieu });
  }

  // ── Chỗ đánh cầu ──
  /** Mẫu đẹp nhất để người ở (x, z) đánh, kể từ mẫu tu: gần người, cao vừa tầm. phia: 1 em, -1 bạn. Trả { i, xa, cao } hoặc null. */
  function diem(d, tu, x, z, phia, tam) {
    let tot = null, min = Infinity; const R = tam || TAM;
    for (let i = Math.max(0, Math.ceil(tu)); i < d.ds.length; i++) {
      const q = d.ds[i]; if (q[2] * phia < .12 || q[1] > CAO_MAX || q[1] < .12) continue;
      const xa = Math.hypot(q[0] - x, q[2] - z); if (xa > R) continue;
      const phi = xa + Math.abs(q[1] - 1.55) * .28; if (phi < min) { min = phi; tot = { i, xa, cao: q[1] }; }
    }
    return tot;
  }
  /** Chỗ nên đứng để đón cầu: ngay sau điểm cầu xuống ngang tầm cao (muốn đập) hoặc ngang ngực. */
  function choDon(d, tu, phia, cao) {
    let i = Math.max(0, Math.ceil(tu)), k = -1;
    for (; i < d.ds.length; i++) { const q = d.ds[i]; if (q[2] * phia > .35 && q[1] <= cao) { k = i; break; } }
    if (k < 0) k = d.ds.length - 1;
    const q = d.ds[k]; return { i: k, x: kep(q[0], -RONG - .8, RONG + .8), z: phia * kep(q[2] * phia + .12, .5, DAI + .9) };
  }
  /** lech > 0: bấm sớm; < 0: bấm muộn. Muộn khó cứu hơn sớm. */
  function nhip(lech, muc) {
    const c = (MUC[muc] || MUC.vua).cua, a = lech < 0 ? -lech * 1.35 : lech;
    return a <= c[0] ? 'dep' : a <= c[1] ? 'tot' : a <= c[2] ? 'yeu' : '';
  }

  /** nut: 'bong' | 'nho' | 'dap'. huong: [-1..1 ngang, -1..1: lên là đánh sâu]. phia: phía người đánh. */
  function chonCu(nut, cao, z, phia, huong, chat, rng) {
    const h = huong || [0, 0], gan = z * phia < 1.9, le = chat === 'dep' ? .12 : chat === 'tot' ? .30 : .75; // le: sai số chỗ rơi
    let kieu, sau, manh = 1;
    if (nut === 'nho') { kieu = gan && cao < 1.5 ? 'luoi' : 'nho'; sau = gan ? .75 : 1.25; }
    else if (nut === 'dap') { kieu = cao > 1.72 ? 'dap' : cao > .85 ? 'tat' : 'day'; sau = kieu === 'dap' ? 3.5 : kieu === 'tat' ? 4.0 : 3.4; manh = chat === 'dep' ? 1.14 : chat === 'tot' ? 1 : .72; }
    else { kieu = cao < 1.0 ? 'nang' : 'bong'; sau = 4.45; }
    sau += h[1] * (nut === 'nho' ? .35 : .5);
    const bien = RONG - (chat === 'dep' ? .22 : .45), r = () => (rng() * 2 - 1) * le;
    let x = h[0] ? h[0] * bien : 0; x += r(); let zz = sau + r() * (nut === 'nho' ? .5 : 1);
    if (chat === 'yeu') { if (nut === 'dap') kieu = cao > .85 ? 'day' : 'nang'; else if (nut === 'nho') zz += .7; else zz -= 1.3; }
    return { kieu, manh, dich: [kep(x, -RONG - .3, RONG + .3), -phia * kep(zz, .45, DAI + (chat === 'yeu' ? .4 : -.12))] };
  }
  const trong = (r, phia) => Math.abs(r[0]) <= RONG + .04 && r[1] * phia >= 0 && Math.abs(r[1]) <= DAI + .04;

  // ── Bạn máy ──
  /** Bạn chọn cú trả: em đứng ở (ex, ez) thì đánh vào chỗ trống, mức càng cao càng hiểm. */
  function banChon(muc, q, ex, ez, dai, rng) {
    const M = MUC[muc] || MUC.vua, cao = q[1], hiem = rng() < M.hiem, r = rng();
    let nut = 'bong';
    if (cao > 1.72 && rng() < M.dap) nut = 'dap'; else if (hiem ? ez > 3.1 : r < .28) nut = 'nho'; else if (cao > .9 && r > .86) nut = 'dap';
    const nx = hiem ? (ex > 0 ? -1 : 1) * (.55 + rng() * .45) : (rng() * 2 - 1) * .6;
    const chat = rng() < M.hiem * .5 ? 'dep' : rng() < .8 ? 'tot' : 'yeu';
    return { nut, huong: [nx, hiem && nut === 'bong' ? .5 : 0], chat };
  }
  /** Pha cầu càng dài, cầu càng nhanh thì bạn càng dễ đánh hỏng: không có pha bất tận. */
  const banHong = (muc, soCu, toc, rng) => rng() < (MUC[muc] || MUC.vua).hong + Math.max(0, soCu - 6) * .022 + (toc > 17 ? .16 * (1.25 - (MUC[muc] || MUC.vua).hiem) : 0);

  // ── Trận đấu ──
  const DIEM = [5, 7, 11];
  /** Trận mới. dich: điểm cần chạm; soCau: số câu hỏi có trong bộ. */
  const tranMoi = (o) => ({ muc: MUC[o.muc] ? o.muc : 'de', san: SAN[o.san] ? o.san : 'nha', dich: DIEM.includes(o.dich) ? o.dich : 5, toiDa: Math.min(o.soCau, (DIEM.includes(o.dich) ? o.dich : 5) * 3 + 1), em: 0, ban: 0, cau: 0, dung: 0, suc: 0, chuoi: 0, chuoiMax: 0, ep: false, dep: 0, dai: 0, pha: 0, giao: '', log: [] });
  /** Trả lời một câu: đúng thì em giao cầu và có thêm 1 cú đập mạnh (giữ tối đa 3). */
  /** Đúng liền từ EP câu thì bạn bị dồn ở pha cầu ngay sau đó (ep): phản xạ chậm hơn, dễ hỏng hơn. Học kỹ là lợi thế trên sân. */
  const EP = 3;
  function traLoi(T, dung) { T.cau++; T.giao = dung ? 'em' : 'ban'; if (dung) { T.dung++; T.chuoi++; T.chuoiMax = Math.max(T.chuoiMax || 0, T.chuoi); T.suc = Math.min(3, T.suc + 1); } else T.chuoi = 0; T.ep = dung && T.chuoi >= EP; return T.giao; }
  /** Điểm quyết định: bên đang giao chỉ còn 1 điểm là thắng. Trả 'em' | 'ban' | ''. */
  const diemQuyet = (T) => (T.giao && T[T.giao] === T.dich - 1 ? T.giao : '');

  // ── Thử thách trận: 3 việc, việc đầu luôn là học. Mỗi việc đạt thêm 2 xu ──
  /** Danh sách thử thách cho trận thứ n (đổi lần lượt để mỗi trận có mục tiêu khác). */
  function thuThach(T, n) {
    const dai = T.dich >= 11 ? 9 : T.dich >= 7 ? 7 : 6, dep = T.dich >= 11 ? 6 : T.dich >= 7 ? 4 : 3, lien = T.dich >= 7 ? 5 : 4;
    const phu = [{ id: 'dep', ten: `${dep} cú đánh đúng nhịp`, can: dep }, { id: 'dai', ten: `Một pha cầu ${dai} lần chạm`, can: dai }, { id: 'giu', ten: 'Không để bạn ghi điểm nào', can: 0 }];
    return [{ id: 'tl', ten: 'Đúng từ 80% số câu', can: 80 }, { id: 'lien', ten: `Đúng liền ${lien} câu`, can: lien }, phu[(n || 0) % phu.length]];
  }
  /** Tiến độ một thử thách lúc này: { co, dat }. het: trận đã xong (mới chấm được việc chỉ biết khi hết trận). */
  function tienDo(T, x, het) {
    const n = T.log.length, tl = n ? Math.round(T.dung / n * 100) : 0;
    if (x.id === 'tl') return { co: tl, dat: het && n >= 4 && tl >= x.can };
    if (x.id === 'lien') return { co: T.chuoiMax || 0, dat: (T.chuoiMax || 0) >= x.can };
    if (x.id === 'dep') return { co: T.dep, dat: T.dep >= x.can };
    if (x.id === 'dai') return { co: T.dai, dat: T.dai >= x.can };
    if (x.id === 'giu') return { co: T.mat || 0, dat: het && n >= 4 && !(T.mat || 0) };
    return { co: 0, dat: false };
  }
  /** Hết pha cầu: thang = 'em' | 'ban'. Trả { diem: ai ghi điểm ('' nếu chỉ cắt giao cầu), het }. */
  function xongPha(T, thang, soCu) {
    T.pha++; T.dai = Math.max(T.dai, soCu || 0);
    const diem = thang === T.giao ? thang : ''; if (diem) T[diem]++; if (diem === 'ban') T.mat = (T.mat || 0) + 1; T.ep = false;
    return { diem, het: het(T) };
  }
  const het = (T) => T.em >= T.dich || T.ban >= T.dich || T.cau >= T.toiDa;
  const ketQua = (T) => (T.em > T.ban ? 'thang' : T.em < T.ban ? 'thua' : 'hoa');
  /** Ghi kết quả vào hồ sơ biệt danh; trả { xu, moi: [sân vừa mở], chuoi }. Xu theo số câu đúng, thắng thưởng thêm theo mức. */
  function ghi(p, T) {
    const c = p.cau = Object.assign({ tran: 0, thang: 0, chuoi: 0, dai: 0, muc: {} }, p.cau), kq = ketQua(T), truoc = c.thang;
    c.tran++; c.dai = Math.max(c.dai, T.dai);
    if (kq === 'thang') { c.thang++; c.chuoi++; c.muc = Object.assign({}, c.muc, { [T.muc]: (c.muc[T.muc] || 0) + 1 }); } else if (kq === 'thua') c.chuoi = 0;
    const tt = (T.thu || []).map((x) => Object.assign({}, x, tienDo(T, x, true))), datTT = tt.filter((x) => x.dat).length;
    const n = T.log.length, tl = n ? Math.round(T.dung / n * 100) : 0, ky = c.ky = Object.assign({ dai: 0, lien: 0, tl: 0 }, c.ky), moi = [];
    if (T.dai > ky.dai && T.dai >= 4) { moi.push(['dai', T.dai]); ky.dai = T.dai; } if ((T.chuoiMax || 0) > ky.lien && T.chuoiMax >= 3) { moi.push(['lien', T.chuoiMax]); ky.lien = T.chuoiMax; } if (n >= 5 && tl > ky.tl) { if (ky.tl) moi.push(['tl', tl]); ky.tl = tl; }
    c.thu = (c.thu || 0) + 1;
    const xu = T.dung ? Math.min(46, T.dung * 3 + (kq === 'thang' ? { de: 2, vua: 4, kho: 6 }[T.muc] : 0) + datTT * 2) : 0; /* xu chủ yếu từ câu đúng; thắng và thử thách chỉ thêm chút */
    p.coins = (p.coins || 0) + xu; p.games = (p.games || 0) + (T.log.length >= 3 ? 1 : 0); // trận trả lời dưới 3 câu không tính để mở phòng
    return { xu, kq, chuoi: c.chuoi, tt, ky: moi, moi: Object.keys(SAN).filter((s) => SAN[s].mo > truoc && SAN[s].mo <= c.thang) };
  }

  const API = { DAI, RONG, LUOI, GIAO, NHIP, TAM, TAM_LAO, CAO_MAX, MUC, SAN, KIEU, DIEM, EP, daMo, diemQuyet, thuThach, tienDo, gioCua, bay, danh, diem, choDon, nhip, chonCu, trong, banChon, banHong, tranMoi, traLoi, xongPha, het, ketQua, ghi };
  global.EduArenaCauCore = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
