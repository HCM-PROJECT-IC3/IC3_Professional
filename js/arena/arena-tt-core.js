/* ============================================================
   js/arena/arena-tt-core.js — luật và chuyển động của 4 môn thể thao: bóng rổ, nhảy dây (trong sân), sút phạt đền, chạy vượt rào (cả 4 môn trong sân, 12/2026).
   Không đụng DOM, không mạng; chạy được bằng node (js/arena/__tests__/arena-tt-core.test.js). Người vẽ chỉ đọc trạng thái P.
     tranMoi({ mon, muc })         → T { em, ban, cau, toiDa, dung, log }
     luot(T, dung, rng)            → P  một lượt sau câu hỏi; dung: trả lời đúng thì lượt dễ hơn, nhiều cơ hội hơn
     buoc(T, P, dt, N, rng)        một nhịp; N = { x, y, giu, nhan }: hướng, đang giữ nút, vừa bấm nút. P.ev: việc vừa xảy ra, P.xong: hết lượt
     het(T), ketQua(T), ghi(p, T)  kết thúc, thắng thua, xu và kỷ lục ở p.tt[mon]
     thuThach(ngay)                thử thách trong ngày, cùng ngày thì mọi máy như nhau; ghi(p, T, ngay) cộng thêm THU_XU một lần trong ngày
   Đơn vị: mét, giây. x sang phải, y lên, -z là phía trước mặt em.
   ============================================================ */
(function (root, factory) { const M = factory(); if (typeof module === 'object' && module.exports) module.exports = M; else root.EduArenaTTCore = M; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const G = 9.8, kep = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;
  const MON = {
    ro: { ten: 'Bóng rổ', noi: 'san', soCau: 6, chu: 'Đúng thì được ném 3 quả, sai thì 1 quả. Vào rổ được 2 điểm, ném từ ngoài vạch cong được 3 điểm.', phim: 'Mũi tên để chọn chỗ đứng. Giữ phím cách để lấy lực, vạch chạy tới vùng vàng thì thả.', cham: 'Kéo nửa trái màn hình để chọn chỗ đứng. Giữ nút Ném, vạch chạy tới vùng vàng thì thả.', nut: 'Ném', nutPhu: 'giữ rồi thả' },
    day: { ten: 'Nhảy dây', noi: 'san', soCau: 5, chu: 'Đúng thì dây quay chậm hơn và được vướng dây 1 lần. Mỗi lượt nhảy nhiều nhất 20 cái, càng nhảy dây càng nhanh.', phim: 'Bấm phím cách ngay trước khi dây chạm đất.', cham: 'Bấm nút Nhảy ngay trước khi dây chạm đất.', nut: 'Nhảy', nutPhu: 'khi dây sắp chạm đất' },
    sut: { ten: 'Sút phạt đền', noi: 'san', soCau: 5, chu: 'Mỗi lượt em sút một quả rồi làm thủ môn đỡ một quả. Đúng thì tâm ngắm vững và biết trước hướng bóng của bạn.', phim: 'Mũi tên để ngắm. Giữ phím cách lấy lực, tới vùng vàng thì thả. Làm thủ môn: mũi tên để chạy, phím cách để bay người.', cham: 'Kéo nửa trái màn hình để ngắm và chạy. Giữ nút Sút, tới vùng vàng thì thả. Làm thủ môn: bấm nút để bay người.', nut: 'Sút', nutPhu: 'giữ rồi thả' },
    chay: { ten: 'Chạy vượt rào', noi: 'san', soCau: 5, chu: 'Đường chạy có 5 chặng. Đúng thì xuất phát nhanh, sai thì xuất phát chậm. Vấp rào là mất đà.', phim: 'Mũi tên trái, phải để đổi làn. Phím cách để nhảy qua rào thấp. Thùng cao thì phải tránh.', cham: 'Vuốt trái, phải để đổi làn. Bấm nút Nhảy để qua rào thấp. Thùng cao thì phải tránh.', nut: 'Nhảy', nutPhu: 'qua rào thấp' },
  };
  const MUC = { de: { ten: 'Bống', chu: 'Mới tập' }, vua: { ten: 'Nam', chu: 'Chơi quen tay' }, kho: { ten: 'Minh', chu: 'Đội tuyển trường' } };
  const chon = (T, a, b, c) => ({ de: a, vua: b, kho: c }[T.muc]);

  function tranMoi(o) {
    const mon = MON[o.mon] ? o.mon : 'ro', muc = MUC[o.muc] ? o.muc : 'de';
    const T = { mon, muc, em: 0, ban: 0, cau: 0, toiDa: MON[mon].soCau, dung: 0, log: [], dep: 0 };
    if (mon === 'day') T.ban = { de: 45, vua: 70, kho: 90 }[muc]; // mốc cần nhảy qua
    if (mon === 'chay') { T.d1 = 0; T.d2 = 0; T.vap = 0; }
    return T;
  }

  // ══ BÓNG RỔ ══ rổ thiếu nhi cao 2,6 m
  const RO = { rim: [0, 2.6, -4.2], r: .235, bong: .12, bang: -4.60, bangW: .60, bangY: [2.45, 3.35], vong3: 4.7, dep: .62 };
  const xaRo = (x, z) => Math.hypot(x - RO.rim[0], z - RO.rim[2]);
  /** Vận tốc cần để bóng từ p rơi đúng tâm rổ. Góc ném chọn sao cho bóng luôn rơi xuống vành dốc khoảng 48 độ, đứng gần thì ném bổng hơn. */
  function nemChuan(p) { const dx = RO.rim[0] - p[0], dz = RO.rim[2] - p[2], d = Math.hypot(dx, dz), h = RO.rim[1] - p[1], goc = Math.atan(2 * h / d + 1.12), c = Math.cos(goc), v = Math.sqrt(G * d * d / (2 * c * c * (d * Math.tan(goc) - h))); return { v, goc, dx: dx / d, dz: dz / d }; }
  function nem(P, ai, luc, vung, rng) {
    const n = P[ai], p = [n.x, 1.62, n.z - .15], c = nemChuan(p), le = luc - RO.dep, trong = Math.abs(le) <= vung, sai = trong ? le * .16 : le * .42 + Math.sign(le) * .012, v = c.v * (1 + sai), ng = trong ? 0 : (rng() - .5) * .09;
    const vx = c.dx * Math.cos(ng) - c.dz * Math.sin(ng), vz = c.dz * Math.cos(ng) + c.dx * Math.sin(ng), h = v * Math.cos(c.goc);
    P.bong = { x: p[0], y: p[1], z: p[2], vx: vx * h, vy: v * Math.sin(c.goc), vz: vz * h, bay: true, vao: false, cham: 0, t: 0, ai, diem: xaRo(n.x, n.z) > RO.vong3 ? 3 : 2, sach: true };
  }
  /** Bóng bay, dội bảng, dội vành, lọt lưới. Trả về 'vao' lúc lọt. */
  function bongBuoc(b, dt) {
    let kq = ''; const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const y0 = b.y; b.vy -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.t += h;
      if (b.z < RO.bang + RO.bong && b.vz < 0 && b.z > RO.bang - .15 && Math.abs(b.x) < RO.bangW + .06 && b.y > RO.bangY[0] && b.y < RO.bangY[1] + .06) { b.z = RO.bang + RO.bong; b.vz *= -.58; b.sach = false; kq = kq || 'bang'; }
      if (!b.vao) {
        const dx = b.x - RO.rim[0], dz = b.z - RO.rim[2], l = Math.hypot(dx, dz) || 1e-6, ex = b.x - (RO.rim[0] + dx / l * RO.r), ey = b.y - RO.rim[1], ez = b.z - (RO.rim[2] + dz / l * RO.r), e = Math.hypot(ex, ey, ez);
        if (e < RO.bong + .008) { const a = ex / e, c = ey / e, g = ez / e, vn = b.vx * a + b.vy * c + b.vz * g; if (vn < 0) { const m = -(1.52) * vn; b.vx += a * m; b.vy += c * m; b.vz += g * m; b.sach = false; kq = kq || 'vanh'; } }
        if (y0 >= RO.rim[1] && b.y < RO.rim[1] && l < RO.r - .02) { b.vao = true; b.vx *= .25; b.vz *= .25; b.vy *= .55; kq = 'vao'; }
      }
      if (b.y < RO.bong) { b.y = RO.bong; if (b.vy < 0) { b.vy *= -.62; b.vx *= .8; b.vz *= .8; b.cham++; } }
    }
    return kq;
  }
  function luotRo(T, dung) { return { con: dung ? 3 : 1, tong: dung ? 3 : 1, phase: 'em', em: { x: 0, y: 0, z: 0, vx: 0, vz: 0 }, ban: { x: 2.6, y: 0, z: .4, vx: 0, vz: 0 }, luc: 0, nap: false, bong: null, cho: 0, vung: chon(T, .075, .055, .042), banNem: 0 }; }
  function buocRo(T, P, dt, N, rng) {
    const e = P.em;
    if (P.bong) { const b = P.bong, k = bongBuoc(b, dt); if (k === 'vao') { T[b.ai] += b.diem; if (b.ai === 'em' && b.sach) T.dep++; if (b.ai === 'em' && b.diem === 3) T.ba = (T.ba || 0) + 1; P.ev.push({ k: 'vao', ai: b.ai, diem: b.diem, sach: b.sach }); } else if (k) P.ev.push({ k }); if (b.cham >= 1 || b.t > 4) { if (!b.vao) P.ev.push({ k: 'truot', ai: b.ai }); P.bong = null; P.cho = .55; if (b.ai === 'em') { P.con--; if (P.con <= 0) { P.phase = 'ban'; P.cho = .9; } } else if (P.banNem < 2) P.cho = .8; else P.xong = true; } }
    else P.cho -= dt;
    if (P.phase === 'em') {
      const v = P.bong || P.nap ? 0 : 2.6, l = Math.hypot(N.x, N.y) || 1; e.vx += (N.x / Math.max(1, l) * v - e.vx) * Math.min(1, dt * 12); e.vz += (-N.y / Math.max(1, l) * v - e.vz) * Math.min(1, dt * 12);
      e.x = kep(e.x + e.vx * dt, -3.2, 3.2); e.z = kep(e.z + e.vz * dt, -2.3, 2.4);
      if (!P.bong && P.cho <= 0) {
        if (N.nhan) { P.nap = true; P.tg = 0; }
        if (P.nap) { P.tg += dt; const t = (P.tg / chon(T, .95, .82, .72)) % 2; P.luc = t < 1 ? t : 2 - t; if (!N.giu) { P.nap = false; P.ev.push({ k: 'nem', ai: 'em', dep: Math.abs(P.luc - RO.dep) <= P.vung }); nem(P, 'em', P.luc, P.vung, rng); } }
        else P.luc = 0;
      }
    } else { // bạn ném một quả
      const lui = -1.7 - e.x; e.vx = Math.abs(lui) > .05 && !P.bong ? kep(lui * 4, -2.4, 2.4) : 0; e.vz = 0; e.x += e.vx * dt; const b = P.ban, // em lùi sang trái nhường chỗ
        dx = .9 - b.x; if (Math.abs(dx) > .05) { b.vx = kep(dx * 4, -2.2, 2.2); b.x += b.vx * dt; } else b.vx = 0;
      if (!P.bong && P.cho <= 0 && P.banNem < 2 && Math.abs(dx) <= .3) { P.banNem++; const trung = rng() < chon(T, .38, .55, .68); P.ev.push({ k: 'nem', ai: 'ban' }); nem(P, 'ban', trung ? RO.dep : RO.dep + (rng() < .5 ? -1 : 1) * (.16 + rng() * .15), .08, rng); }
    }
  }

  // ══ NHẢY DÂY ══ th: góc dây, qua PI là lúc dây quét đất
  const DAY = { toi: 20, bat: 1.95 };
  function luotDay(T, dung) { return { th: 0, w: dung ? 4.0 : 5.6, dem: 0, mang: dung ? 1 : 0, em: { x: 0, y: 0, z: 0, vx: 0, vz: 0 }, vy: 0, vap: 0, phase: 'nhay' }; }
  const caoDay = (th) => .03 + .98 * (1 + Math.cos(th)); // độ cao giữa dây
  function buocDay(T, P, dt, N) {
    const e = P.em; if (P.vap > 0) { P.vap -= dt; e.y = Math.max(0, e.y - dt * 2); if (P.vap <= 0) { if (P.gay) { P.xong = true; return; } P.th = 0; } return; }
    if (N.nhan && e.y <= 0) { P.vy = DAY.bat; e.y = .001; P.ev.push({ k: 'nhay' }); }
    if (e.y > 0) { P.vy -= G * dt; e.y = Math.max(0, e.y + P.vy * dt); if (e.y <= 0) P.vy = 0; }
    const t0 = P.th; P.th += P.w * dt;
    if (t0 < PI && P.th >= PI) {
      if (e.y > .055) { P.dem++; T.em++; const dep = e.y > .12; if (dep) T.dep++; P.w = Math.min(chon(T, 7.6, 9.2, 10.8), P.w + chon(T, .17, .25, .33)); P.ev.push({ k: 'qua', dem: P.dem, dep }); if (P.dem >= DAY.toi) { P.xong = true; T.du = (T.du || 0) + 1; P.ev.push({ k: 'du' }); } }
      else { P.vap = 1.0; P.gay = P.mang <= 0; if (P.mang > 0) P.mang--; P.w = Math.max(3.6, P.w * .8); P.ev.push({ k: 'vap', con: !P.gay }); }
    }
    if (P.th >= PI * 2) P.th -= PI * 2;
  }

  // ══ SÚT PHẠT ĐỀN ══ khung thành thiếu nhi 4,4 × 2 m, cách 7 m
  const SUT = { w: 2.2, h: 2.0, z: -7, vung: [.55, .84] };
  function luotSut(T, dung) { return { phase: 'ngam', biet: dung, rung: dung ? .06 : .34, ngam: { x: 0, y: .8 }, luc: 0, nap: false, t: 0, em: { x: 0, y: 0, z: .9, vx: 0, vz: 0 }, tm: { x: 0, y: 0, z: SUT.z + .25, vx: 0, vz: 0, bay: 0 }, ban: { x: 0, y: 0, z: .9, vx: 0, vz: 0 }, bong: { x: 0, y: .11, z: 0 }, dich: null, kq: '' }; }
  /** Kết quả một cú sút tới (x, y): ngoài khung, trúng cột, hay vào vùng thủ môn phải đỡ. */
  const xetSut = (x, y) => (Math.abs(x) > SUT.w + .06 || y > SUT.h + .06 ? 'ngoai' : Math.abs(x) > SUT.w - .07 || y > SUT.h - .07 ? 'cot' : '');
  function buocSut(T, P, dt, N, rng) {
    P.t += dt; const b = P.bong, e = P.em;
    if (P.phase === 'ngam') {
      const v = P.nap ? .9 : 2.3; P.ngam.x = kep(P.ngam.x + N.x * v * dt, -2.5, 2.5); P.ngam.y = kep(P.ngam.y + N.y * v * .7 * dt, .15, 2.2);
      P.tam = { x: P.ngam.x + Math.sin(P.t * 2.3) * P.rung, y: Math.max(.12, P.ngam.y + Math.sin(P.t * 3.1 + 1) * P.rung * .55) };
      P.tm.x = Math.sin(P.t * 1.7) * .35; P.tm.vx = Math.cos(P.t * 1.7) * .6;
      if (N.nhan) { P.nap = true; P.tg = 0; }
      if (P.nap) { P.tg += dt; P.luc = Math.min(1, P.tg / 1.0); if (!N.giu || P.luc >= 1) { P.nap = false; P.phase = 'chaySut'; P.t = 0; P.dich = { x: P.tam.x, y: P.tam.y + Math.max(0, P.luc - SUT.vung[1]) * 8 }; } }
    } else if (P.phase === 'chaySut') { // lấy đà ngắn rồi chạm bóng
      e.z = .9 - .62 * Math.min(1, P.t / .34); e.vz = -1.8;
      if (P.t > .34) { P.phase = 'bay'; P.t = 0; e.vz = 0; P.tb = 1.02 - .50 * P.luc; const d = P.dich, manh = P.luc >= SUT.vung[0] && P.luc <= SUT.vung[1], dung = rng() < chon(T, .48, .70, .78), ben = Math.sign(d.x) || 1; const giua = Math.abs(d.x) < .55; P.tmDich = giua ? (rng() < .55 ? d.x : ben * 1.5) : dung ? d.x : -d.x; const voi = chon(T, 1.25, 1.55, 1.80) * (P.luc < .4 ? 1.35 : 1);
        P.kq = xetSut(d.x, d.y) || (Math.abs(P.tmDich - d.x) < .3 && Math.abs(d.x) < voi && (d.y < 1.45 || P.luc < .4 || Math.abs(d.x) < .5) && !(manh && Math.abs(d.x) > voi * .86) ? 'bat' : 'vao'); P.ev.push({ k: 'sut', ai: 'em', manh }); }
    } else if (P.phase === 'bay') {
      const u = Math.min(1, P.t / P.tb), d = P.dich, dz = SUT.z - (P.kq === 'bat' ? -.35 : 0); b.x = d.x * u; b.z = dz * u; b.y = .11 + (d.y - .11) * u + Math.sin(u * PI) * .22; const k = Math.min(1, Math.max(0, (P.t - .12) / (P.tb - .12))); P.tm.x += (P.tmDich * .82 - P.tm.x) * Math.min(1, dt * 7); P.tm.bay = Math.sign(P.tmDich) * (Math.abs(P.tmDich) > .5 ? k : 0); P.tm.y = Math.sin(k * PI * .6) * .35 * Math.abs(P.tm.bay);
      if (u >= 1) { P.phase = 'nghi1'; P.t = 0; if (P.kq === 'vao') { T.em++; if (Math.abs(d.x) > 1.5 && d.y > 1.1) T.dep++; } P.ev.push({ k: P.kq, ai: 'em' }); P.bv = P.kq === 'vao' ? [d.x * .1, -.5, -1.6] : P.kq === 'ngoai' ? [d.x * .8, 1, -7] : [d.x * 1.4, 1.2, 3.4]; }
    } else if (P.phase === 'nghi1' || P.phase === 'nghi2') {
      const v = P.bv; v[1] -= G * dt; b.x += v[0] * dt; b.y = Math.max(.11, b.y + v[1] * dt); b.z += v[2] * dt; if (b.y <= .111) { v[1] *= -.45; v[0] *= .8; v[2] *= .8; } if (P.phase === 'nghi1' && P.kq === 'vao') b.z = Math.max(SUT.z - .85, b.z);
      if (P.t > 1.5) { if (P.phase === 'nghi2') { P.xong = true; return; } P.phase = 'thu'; P.t = 0; P.kq = ''; P.tm.bay = 0; P.tm.y = 0; P.tm.x = 0; Object.assign(b, { x: 0, y: .11, z: 0 }); e.x = 0; e.z = SUT.z + .3; e.y = 0; P.lao = null; const s = rng() < .5 ? -1 : 1; P.dich = { x: s * (.6 + rng() * chon(T, 1.0, 1.2, 1.35)), y: .25 + rng() * 1.15 }; P.ev.push({ k: 'thu' }); }
    } else if (P.phase === 'thu' || P.phase === 'bay2') { // em làm thủ môn, nhìn từ sau lưng em ra phía bóng
      if (P.lao) { P.lao.t += dt; const u = Math.min(1, P.lao.t / .30); e.x = kep(P.lao.x + P.lao.s * .95 * u, -2.5, 2.5); e.y = Math.sin(Math.min(1, P.lao.t / .55) * PI) * .28; e.bay = P.lao.s * u; e.vx = 0; }
      else { e.vx += (N.x * 2.5 - e.vx) * Math.min(1, dt * 14); e.x = kep(e.x + e.vx * dt, -2, 2); e.bay = 0; if (N.nhan) P.lao = { s: Math.abs(N.x) > .2 ? Math.sign(N.x) : 0, t: 0, x: e.x }; }
      const da = 1.35, chu = chon(T, .86, .70, .58); P.lo = P.biet ? P.t > 1.15 || P.phase === 'bay2' : P.phase === 'bay2';
      if (P.phase === 'thu') { P.ban.z = .9 + .9 * Math.max(0, 1 - P.t / da) - .55 * Math.max(0, (P.t - da + .3) / .3); P.ban.vz = P.t > da - .55 ? -2.2 : 0; if (P.t >= da) { P.phase = 'bay2'; P.t = 0; P.ban.vz = 0; P.ev.push({ k: 'sut', ai: 'ban' }); } }
      else {
        const u = Math.min(1, P.t / chu), d = P.dich; b.x = d.x * u; b.z = (SUT.z + .35) * u; b.y = .11 + (d.y - .11) * u + Math.sin(u * PI) * .2;
        if (u >= 1) { const tay = e.x + (P.lao ? P.lao.s * .55 : 0), voi = P.lao ? .60 : .42, dung = Math.abs(tay - d.x) < voi && (d.y < 1.55 || P.lao || Math.abs(e.x - d.x) < .4); P.kq = dung ? 'bat' : 'vao'; if (!dung) T.ban++; else { T.dep++; T.do = (T.do || 0) + 1; } P.ev.push({ k: P.kq, ai: 'ban' }); P.phase = 'nghi2'; P.t = .2; P.bv = dung ? [Math.sign(d.x) * 1.2, 1.4, 3.2] : [d.x * .1, -.4, -1.4]; }
      }
    }
  }

  // ══ CHẠY VƯỢT RÀO ══ 5 chặng, mỗi chặng 60 m, ba làn; hai bạn chạy hai bên
  const CHAY = { dai: 60, lan: 1.25, chang: 5 };
  function luotChay(T, dung, rng) {
    const ds = []; let z = 13; const cach = chon(T, 10, 8.4, 7);
    while (z < CHAY.dai - 6) { // luôn chừa ít nhất một làn qua được
      const k = rng(), trong = Math.floor(rng() * 3); for (let l = 0; l < 3; l++) { if (l === trong && k < .72) continue; const loai = k >= .72 ? 'rao' : rng() < .5 ? 'rao' : 'thung'; ds.push({ z, l: l - 1, loai, qua: false }); } z += cach + rng() * 2.5;
    }
    return { s: 0, v: dung ? 7.4 : 3.2, da: dung ? 2.6 : 0, l: 0, em: { x: 0, y: 0, z: 0, vx: 0, vz: -4 }, vy: 0, vap: 0, ds, d1: T.d1, d2: T.d2, goc: T.cau * CHAY.dai, phase: 'chay', nhip1: rng() * 6, nhip2: rng() * 6, t: 0 };
  }
  function buocChay(T, P, dt, N) {
    P.t += dt; const e = P.em, toi = 6.6; if (N.trai && P.l > -1) { P.l--; P.ev.push({ k: 'lan' }); } if (N.phai && P.l < 1) { P.l++; P.ev.push({ k: 'lan' }); }
    if (N.nhan && e.y <= 0 && P.vap <= 0) { P.vy = 3.5; e.y = .001; P.ev.push({ k: 'nhay' }); }
    if (e.y > 0) { P.vy -= G * dt; e.y = Math.max(0, e.y + P.vy * dt); }
    P.da = Math.max(0, P.da - dt); const muon = P.vap > 0 ? 2.0 : toi + (P.da > 0 ? 1.2 : 0); P.vap = Math.max(0, P.vap - dt); P.v += kep(muon - P.v, -12 * dt, 3.6 * dt);
    const s0 = P.s; P.s += P.v * dt; const x0 = e.x; e.x += (P.l * CHAY.lan - e.x) * Math.min(1, dt * 11); e.vx = (e.x - x0) / Math.max(dt, 1e-4); e.z = -P.s; e.vz = -P.v;
    for (const o of P.ds) { if (o.qua || o.z > P.s + .25 || o.z < s0 - .3) continue; if (Math.abs(e.x - o.l * CHAY.lan) > .62) { if (o.z < P.s - .2) o.qua = true; continue; } o.qua = true; if (o.loai === 'rao' && e.y > .20) { T.dep++; P.ev.push({ k: 'quaRao' }); } else { o.do = 1; P.vap = .55; P.v = Math.min(P.v, 2.2); T.vap++; P.ev.push({ k: 'vap' }); } }
    const pace = chon(T, 6.05, 6.5, 6.85), f = (n) => pace * (1 + .12 * Math.sin(P.t * .9 + n)) * Math.min(1, .3 + P.t * .7); T.d1 += f(P.nhip1) * dt; T.d2 += f(P.nhip2) * .955 * dt; P.d1 = T.d1; P.d2 = T.d2;
    T.em = P.goc + P.s; if (P.s >= CHAY.dai) { T.em = P.goc + CHAY.dai; P.xong = true; P.ev.push({ k: 'chang' }); }
  }
  const hang = (T) => 1 + (T.d1 > T.em ? 1 : 0) + (T.d2 > T.em ? 1 : 0);

  // ══ CHUNG ══
  const LUOT = { ro: luotRo, day: luotDay, sut: luotSut, chay: luotChay }, BUOC = { ro: buocRo, day: buocDay, sut: buocSut, chay: buocChay };
  function luot(T, dung, rng) { if (dung) T.dung++; const P = LUOT[T.mon](T, dung, rng); P.mon = T.mon; P.ev = []; P.xong = false; T.cau++; return P; }
  /** Cảnh lúc chọn trận, đọc câu hỏi: mọi người ở chỗ xuất phát, chưa tính gì vào trận. */
  function cho(T) { const P = LUOT[T.mon](T, true, () => .5); P.mon = T.mon; P.ev = []; P.xong = false; P.cho0 = true; if (T.mon === 'chay') P.ds = []; return P; }
  function buoc(T, P, dt, N, rng) { if (!P.xong) BUOC[T.mon](T, P, dt, N, rng); }
  const het = (T) => T.cau >= T.toiDa;
  const ketQua = (T) => (T.mon === 'chay' ? (hang(T) === 1 ? 'thang' : 'thua') : T.mon === 'day' ? (T.em >= T.ban ? 'thang' : 'thua') : T.em > T.ban ? 'thang' : T.em < T.ban ? 'thua' : 'hoa');
  /** Kỷ lục: bóng rổ, sút, nhảy dây lấy số cao nhất; chạy lấy số lần về nhất. */
  /** Thử thách hôm nay: mỗi ngày một môn, một việc cần làm. Chỉ lưu trên máy (p.ttNgay), không gọi mạng. */
  const THU_XU = 15, THU = {
    ro: [['ghi 2 quả sạch lưới', (T) => T.dep >= 2], ['thắng một trận', (T, kq) => kq === 'thang']],
    day: [['nhảy qua mốc', (T, kq) => kq === 'thang'], ['nhảy qua mốc ở mức Quen tay trở lên', (T, kq) => kq === 'thang' && T.muc !== 'de']],
    sut: [['thắng một trận', (T, kq) => kq === 'thang'], ['ghi ít nhất 3 bàn', (T) => T.em >= 3]],
    chay: [['về nhất', (T, kq) => kq === 'thang'], ['về đích không vấp rào nào', (T) => !T.vap]],
  }, CHUNG = ['trả lời đúng hết các câu hỏi', (T) => T.log.length > 0 && T.dung === T.log.length];
  function thuThach(ngay) {
    let h = 7; for (const c of String(ngay)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const mon = ['ro', 'day', 'sut', 'chay'][h % 4], ds = THU[mon].concat([CHUNG]), v = ds[(h >>> 4) % ds.length];
    return { mon, chu: v[0], xet: v[1], ngay, xu: THU_XU };
  }
  /** Thử thách trận: 2 việc học (tỉ lệ đúng, đúng liền) + 1 việc của môn, đổi theo số trận đã chơi môn đó. Mỗi việc đạt thêm TRAN_XU xu.
      Mỗi việc: { id, ten, can }. het: chỉ chấm được khi hết trận. */
  const TRAN_XU = 2, TRAN = {
    ro: [{ id: 'ba', ten: 'Ghi 1 quả 3 điểm', can: 1 }, { id: 'sach', ten: '2 quả sạch lưới', can: 2 }],
    day: [{ id: 'du', ten: 'Một lượt nhảy đủ 20 cái', can: 1 }, { id: 'moc', ten: 'Nhảy qua mốc', can: 0, het: 1 }],
    sut: [{ id: 'ban', ten: 'Ghi ít nhất 3 bàn', can: 3 }, { id: 'do', ten: 'Đỡ được 2 quả', can: 2 }],
    chay: [{ id: 'nhat', ten: 'Về nhất', can: 0, het: 1 }, { id: 'vap', ten: 'Không vấp rào nào', can: 0, het: 1 }],
  };
  function thuTran(T, n) { return [{ id: 'tl', ten: 'Đúng từ 80% số câu', can: 80, het: 1 }, { id: 'lien', ten: 'Đúng liền 3 câu', can: 3 }, TRAN[T.mon][(n || 0) % 2]]; }
  const lienMax = (T) => { let m = 0, c = 0; T.log.forEach((x) => { c = x.ok ? c + 1 : 0; m = Math.max(m, c); }); return m; };
  /** { co, dat }: co là số đang có (để hiện tiến độ). */
  function tienDoTran(T, x, het) {
    const n = T.log.length, tl = n ? Math.round(T.dung / n * 100) : 0, kq = het ? ketQua(T) : '';
    const co = { tl, lien: lienMax(T), ba: T.ba || 0, sach: T.dep, du: T.du || 0, moc: T.em, ban: T.em, do: T.do || 0, nhat: hang(T), vap: T.vap || 0 }[x.id] || 0;
    const dat = x.id === 'tl' ? het && n >= 4 && tl >= x.can : x.id === 'moc' || x.id === 'nhat' ? het && kq === 'thang' : x.id === 'vap' ? het && !T.vap : co >= x.can;
    return { co, dat: !!dat };
  }
  function ghi(p, T, ngay) {
    const kq = ketQua(T), xu = T.dung * 3 + (kq === 'thang' ? { de: 3, vua: 5, kho: 8 }[T.muc] : kq === 'hoa' ? 2 : 1), tt = (p.tt = p.tt || {}), m = (tt[T.mon] = Object.assign({ tran: 0, thang: 0, ky: 0 }, tt[T.mon])), cu = m.ky;
    m.tran++; if (kq === 'thang') m.thang++; if (T.mon !== 'chay') m.ky = Math.max(m.ky, T.em); else m.ky = m.thang; m.muc = T.muc; p.coins = (p.coins || 0) + xu;
    let thu = 0; if (ngay) { const t = thuThach(ngay); if (t.mon === T.mon && !(p.ttNgay && p.ttNgay.ngay === ngay) && t.xet(T, kq)) { thu = t.xu; p.ttNgay = { ngay }; p.coins += thu; } }
    const ds = (T.thu || []).map((x) => Object.assign({}, x, tienDoTran(T, x, true))), xuTT = ds.filter((x) => x.dat).length * TRAN_XU; p.coins += xuTT; m.thu = (m.thu || 0) + 1;
    return { kq, xu: xu + thu + xuTT, thu, tt: ds, kyMoi: T.mon !== 'chay' && m.ky > cu && cu > 0, hang: T.mon === 'chay' ? hang(T) : 0 };
  }
  return { MON, MUC, RO, DAY, SUT, CHAY, TRAN_XU, thuTran, tienDoTran, tranMoi, luot, cho, buoc, het, ketQua, ghi, thuThach, hang, xaRo, nemChuan, caoDay, xetSut };
});
