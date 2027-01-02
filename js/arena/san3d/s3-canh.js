/* ============================================================
   js/arena/san3d/s3-canh.js — dựng hai khu của Sân trường 3D: sân trong (dãy lớp cấp bốn, cột cờ, trống, bảng tin) và cổng ra phố.
     EduSan3D.canhSan(o), EduSan3D.canhCong(o)  → { nhom, co: cờ để lay, den: [đèn điểm], trong, can: [vòng không đi qua được], xay(id) }
       o: { canh, mo: {phòng: đã mở}, xay: [công trình đã xây], L: ánh sáng của EduSan3D.sang() }
   Vị trí theo đúng toạ độ trò chơi (EduArenaSanArt.PHONG, KHU trong arena-san.js), đổi sang mét bằng X(), Z().
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const X = S3.X, Z = S3.Z, PI = Math.PI;
  const VOI = '#f7f5f0', VOI2 = '#e0dcd3', CHAN = '#4b5056', XANH = '#3f7363', XANH2 = '#2f5a4d', GO = '#b98552', SAT = '#8d9398', DO_NGOI = '#9c4f36';
  const PHONG = { lop: ['LỚP HỌC', '#a53a2b'], tin: ['PHÒNG TIN HỌC', '#2b5f8e'], tv: ['THƯ VIỆN', '#33704a'], tt: ['PHÒNG TRUYỀN THỐNG', '#6b4278'] };
  const PX = { lop: 145, tin: 375, tv: 905, tt: 1135 };
  const toiTuong = (y0, hien) => (s, t, v) => { const y = v.y - y0; return (1 - .34 * Math.exp(-y * 4.5)) * (hien ? 1 - .42 * Math.max(0, (y - 1.6) / 1.2) : 1); };

  /** Tường có ô cửa: ô = [[x1, x2, y1, y2], ...]. z: mặt trước; day: bề dày. */
  function tuong(lo, x1, x2, y1, y2, z, o, mau, hien, day, vach) {
    const moc = [...new Set([x1, x2, ...o.flatMap((c) => [c[0], c[1]])])].sort((a, b) => a - b), toi = toiTuong(y1, hien); day = day || .20;
    for (let i = 0; i < moc.length - 1; i++) {
      const a = moc[i], b = moc[i + 1], g = (a + b) / 2, cua = o.filter((c) => c[0] < g && c[1] > g).sort((p, q) => p[2] - q[2]); let y = y1;
      const manh = (ya, yb) => { if (yb - ya < .01) return; lo.tam('tuong', [a, ya, z], [b - a, 0, 0], [0, yb - ya, 0], mau, Math.ceil((b - a) / .8), Math.ceil((yb - ya) / .35), toi); if (ya < y1 + .5) { const h = Math.min(vach ? vach.cao : .82, yb - ya); lo.tam('tuong', [a, ya, z + .012], [b - a, 0, 0], [0, h, 0], vach ? vach.mau : CHAN, Math.ceil((b - a) / .8), 4, toi); lo.hop('tuong', g, ya + h, z + .012, b - a, .045, .05, vach ? '#2b2f33' : '#d9b98a'); } };
      cua.forEach((c) => { manh(y, c[2]); y = c[3]; }); manh(y, y2);
    }
    o.forEach((c) => { const w = c[1] - c[0], h = c[3] - c[2]; // má cửa: thấy bề dày tường
      lo.tam('tuong', [c[0], c[2], z], [0, 0, -day], [0, h, 0], mau, 1, 2, () => .78); lo.tam('tuong', [c[1], c[2], z - day], [0, 0, day], [0, h, 0], mau, 1, 2, () => .88); lo.tam('tuong', [c[0], c[3], z - day], [0, 0, day], [w, 0, 0], mau, 1, 1, () => .5); if (c[2] > y1 + .1) lo.hop('tuong', (c[0] + c[1]) / 2, c[2] - .05, z + .02, w + .16, .07, .30, VOI2); });
  }
  /** Cánh cửa chớp: khung và nan nghiêng thật. */
  function chop(lo, x, y, z, w, h, ry, mau, ban) {
    const g0 = lo.g.clone(); lo.g = g0.clone().multiply(S3.mt(x, y, z, 0, ry, 0)); const s = ban || 1, cx = s * w / 2;
    lo.hop('son', cx, 0, 0, w, .07, .035, mau); lo.hop('son', cx, h - .07, 0, w, .07, .035, mau); lo.hop('son', cx, h / 2 - .03, 0, w, .06, .035, mau); [.028, w - .028].forEach((a) => lo.hop('son', s * a, 0, 0, .056, h, .038, mau));
    const n = Math.floor((h - .2) / .062); for (let i = 0; i < n; i++) lo.hop('son', cx, .085 + i * (h - .17) / n, 0, w - .1, .010, .052, mau, [.62, 0, 0]); lo.g = g0;
  }
  /** Mái ngói hai dốc, viền đầu ngói, bờ nóc trát vữa. Mọi phần của mái ở nhóm riêng mai, maiS, maiT, maiN (cùng vật liệu sơn, tường,
      ngói tròn): Bản đồ kiểu nhà búp bê (s3-may.js) nhấc cả mái lên để nhìn vào phòng. */
  function mai(lo, x1, x2, yDia, zDia, yNoc, zNoc, zSau, o) {
    o = o || {}; const w = x2 - x1, n = Math.ceil(w / 2);
    lo.tam('mai', [x1, yDia, zDia], [w, 0, 0], [0, yNoc - yDia, zNoc - zDia], '#ffffff', n, 6, (s, t) => .86 + .18 * t); lo.tam('mai', [x2, yDia, zSau], [-w, 0, 0], [0, yNoc - yDia, zNoc - zSau], '#ffffff', n, 4);
    lo.tam('maiS', [x2, yDia - .05, zDia - .02], [-w, 0, 0], [0, yNoc - yDia, zNoc - zDia], '#5d4634', n, 2, () => .55); // mặt dưới mái
    const doc = Math.atan2(yNoc - yDia, zDia - zNoc), buoc = o.buoc || .19; for (let i = 0; i < w / buoc; i++) lo.hinh('maiN', S3.DAU_NGOI || (S3.DAU_NGOI = new T.CylinderGeometry(.052, .058, .30, 7, 1, false, PI * .5, PI)), S3.mt(x1 + (i + .5) * buoc, yDia + .030, zDia - .06, PI / 2 + doc, 0, 0), ['#9b4a31', '#8a3f2a', '#a85a3e', '#7c3b2a'][(i * 7) % 4]);
    lo.hop('maiS', (x1 + x2) / 2, yDia - .13, zDia - .035, w, .14, .035, '#6d4f3a'); lo.hop('maiT', (x1 + x2) / 2, yNoc - .05, zNoc, w + .1, .17, .24, '#d8cbb0'); for (let i = 0; i < w / .34; i++) lo.hinh('maiN', S3.NOC || (S3.NOC = new T.CylinderGeometry(.085, .095, .36, 8, 1, false, 0, PI)), S3.mt(x1 + (i + .5) * .34, yNoc + .10, zNoc, 0, PI / 2, PI / 2), DO_NGOI);
  }

  S3.mai = mai;
  /** Mái bằng mỏng kiểu trường mới: tấm sàn mái trắng (maiT), viền mép xám đậm (maiN), trần hiên ốp gỗ có đèn âm trần (maiS).
      Cùng tên nhóm với mai(): Bản đồ kiểu nhà búp bê vẫn nhấc được. o.tran: mặt tường trước, phần nhô ra từ đó tới zTruoc là trần hiên. */
  function maiBang(lo, x1, x2, y, zTruoc, zSau, o) {
    o = o || {}; const w = x2 - x1, d = zTruoc - zSau, tran = o.tran != null ? o.tran : zSau, sau = zTruoc - tran, cx = (x1 + x2) / 2;
    lo.hop('maiT', cx, y, (zTruoc + zSau) / 2, w, .30, d, VOI); lo.hop('maiT', cx, y + .30, (zTruoc + zSau) / 2, w - .3, .04, d - .3, '#d6d3cc');
    lo.hop('maiN', cx, y + .30, zTruoc - .06, w, .12, .12, '#3d4247'); lo.hop('maiN', cx, y - .02, zTruoc + .002, w, .05, .02, '#3d4247');
    lo.tam('maiS', [x2, y - .005, zTruoc], [-w, 0, 0], [0, 0, -sau], GO, Math.ceil(w / 2), 2, () => .8);
    for (let i = 0; i < w / .16; i++) lo.hop('maiS', x1 + (i + .5) * .16, y - .03, tran + sau / 2, .02, .025, sau, '#7d5434');
    for (let x = x1 + 1.3; x < x2 - .6; x += 2.6) lo.hop(o.den ? 'sang' : 'son', x, y - .045, tran + sau * .55, .16, .015, .16, o.den ? '#fff3d6' : '#f2efe6');
  }
  /** Ô kính khung nhôm: x1–x2, y1–y2 tại mặt z. ngang: các độ cao có song ngang; dung: số ô theo chiều ngang. */
  function kinhKhung(lo, x1, x2, y1, y2, z, mau, ngang, dung) {
    const w = x2 - x1, h = y2 - y1, c = .045;
    lo.hop('kinh', (x1 + x2) / 2, y1, z, w - .02, h, .012, '#ffffff');
    [x1 + c / 2, x2 - c / 2].forEach((x) => lo.hop('sat', x, y1, z, c, h, .06, mau)); [y1, y2 - c].forEach((y) => lo.hop('sat', (x1 + x2) / 2, y, z, w, c, .06, mau));
    for (let i = 1; i < (dung || 1); i++) lo.hop('sat', x1 + w * i / dung, y1, z, .035, h, .05, mau);
    (ngang || []).forEach((y) => lo.hop('sat', (x1 + x2) / 2, y, z, w, .035, .05, mau));
  }

  // ── Đồ đạc trong phòng nhìn qua cửa sổ ──
  /** Biển "Lối ra" xanh treo trên cửa, nhìn từ trong phòng: đứng đâu cũng biết cửa ở đâu; thảm chùi chân ngay cửa. */
  function loiRa(lo, nhom, x, y, z, san) {
    const b = S3.tamVe(.86, .24, (g, W, H) => { g.fillStyle = '#1f7a4d'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.font = `700 ${H * .62}px "Be Vietnam Pro", Arial, sans-serif`; g.textBaseline = 'middle'; g.fillText('LỐI RA', W * .27, H * .54); g.beginPath(); g.moveTo(W * .13, H * .84); g.lineTo(W * .06, H * .48); g.lineTo(W * .1, H * .48); g.lineTo(W * .1, H * .16); g.lineTo(W * .16, H * .16); g.lineTo(W * .16, H * .48); g.lineTo(W * .2, H * .48); g.fill(); }, { sang: true });
    b.position.set(x, y, z - .035); b.rotation.y = PI; nhom.add(b); lo.hop('sat', x, y - .14, z - .014, .92, .28, .03, '#dfe3e2'); lo.hop('vai', x, san + .006, z - .55, 1.3, .012, .7, '#4d6a5b');
  }
  /** Máy lạnh treo tường, đồng hồ, loa: phòng nào cũng có. ve: tường 't' (trái) hay 'p' (phải). */
  function mayLanh(lo, x, y, z, s) { lo.bo('nhua2', x + s * .13, y, z, .24, .28, .92, '#f7f8f8', .03); lo.hop('son', x + s * .255, y + .03, z, .008, .03, .8, '#aab3b8'); lo.hop('sang', x + s * .255, y + .2, z + .36, .006, .02, .05, '#5ccf86'); }
  /** Màn hình tương tác trên tường sau: khung mảnh, đang mở một bài học (hình phẳng). kieu: nội dung màn. */
  function manTuongTac(lo, nhom, x, y, z, w, h, tieu, kieu) {
    lo.bo('nhua2', x, y, z, w + .1, h + .1, .06, '#23282d', .02); lo.hop('sat', x, y - .1, z + .05, w * .5, .035, .09, '#8c959b');
    const m = S3.tamVe(w, h, (g, W, H) => { g.fillStyle = '#f7f9fa'; g.fillRect(0, 0, W, H); g.fillStyle = '#23699e'; g.fillRect(0, 0, W, H * .17); g.fillStyle = '#fff'; g.font = `700 ${H * .1}px "Be Vietnam Pro", Arial, sans-serif`; g.fillText(tieu, W * .04, H * .125);
      if (kieu === 'bai') { ['#e9b44c', '#5a9bb8', '#6da06f'].forEach((c, i) => { g.fillStyle = c; g.fillRect(W * (.05 + i * .31), H * .27, W * .27, H * .34); g.fillStyle = '#ffffff'; g.font = `700 ${H * .2}px Arial`; g.textAlign = 'center'; g.fillText(['1/2', '1/3', '1/4'][i], W * (.185 + i * .31), H * .51); g.textAlign = 'left'; }); g.fillStyle = '#3b4650'; g.font = `600 ${H * .085}px "Be Vietnam Pro", Arial`; g.fillText('Phần nào lớn nhất?', W * .05, H * .79); }
      else if (kieu === 'may') { g.fillStyle = '#dbe6ee'; g.fillRect(W * .04, H * .25, W * .22, H * .66); for (let i = 0; i < 5; i++) { g.fillStyle = i === 1 ? '#23699e' : '#9fb3c2'; g.fillRect(W * .06, H * (.3 + i * .12), W * .18, H * .06); } g.fillStyle = '#ffffff'; g.fillRect(W * .3, H * .25, W * .66, H * .66); g.fillStyle = '#3b4650'; for (let i = 0; i < 4; i++) g.fillRect(W * .34, H * (.33 + i * .13), W * (.54 - (i % 2) * .16), H * .04); }
      else { g.fillStyle = '#cfe0ea'; g.fillRect(W * .04, H * .24, W * .92, H * .68); g.strokeStyle = '#c4473a'; g.lineWidth = H * .02; g.setLineDash([H * .05, H * .04]); g.beginPath(); [[.12, .78], [.24, .55], [.38, .66], [.52, .42], [.66, .6], [.78, .38], [.9, .52]].forEach(([a, b], i) => (i ? g.lineTo(W * a, H * b) : g.moveTo(W * a, H * b))); g.stroke(); g.setLineDash([]); [[.12, .78], [.24, .55], [.38, .66], [.52, .42], [.66, .6], [.78, .38], [.9, .52]].forEach(([a, b]) => { g.fillStyle = '#c4473a'; g.beginPath(); g.arc(W * a, H * b, H * .035, 0, 7); g.fill(); }); }
    }, { sang: true, px: 220 }); m.position.set(x, y + .05 + h / 2, z + .036); nhom.add(m);
  }
  /** Ghế nhựa chân sắt; q: hướng ngồi (0 = nhìn về tường sau). */
  function gheHS(lo, x, y, z, mau, q) { const g0 = lo.g.clone(); lo.g = g0.clone().multiply(S3.mt(x, y, z, 0, q || 0, 0)); lo.bo('nhua2', 0, .4, 0, .36, .035, .34, mau, .012); lo.bo('nhua2', 0, .56, .16, .35, .24, .03, mau, .012); [[-.15, -.14], [.15, -.14], [-.15, .15], [.15, .15]].forEach(([a, b]) => lo.hop('sat', a, 0, b, .022, b > 0 ? .6 : .4, .022, '#9aa3a8')); lo.g = g0; }
  /** Đồ dùng hiện đại theo từng phòng. Tủ, máy đặt sát tường và nửa trái, chừa đúng lối đi của s3-mat-bang.js (diDuoc). */
  function doMoi(lo, nhom, id, x, z, y, L) {
    const zs = z - 4.2, xt = x - 2.75, xp = x + 2.75, sangM = L.dem ? '#8ac4e6' : '#7fb4d2';
    mayLanh(lo, xt, y + 2.25, z - 1.5, 1); lo.hinh('nhua2', new T.CylinderGeometry(.16, .16, .03, 28), S3.mt(xp - .02, y + 2.3, z - 1.2, 0, 0, PI / 2), '#ffffff'); lo.hop('son', xp - .04, y + 2.3, z - 1.2, .006, .1, .012, '#23282d'); lo.hop('son', xp - .04, y + 2.295, z - 1.165, .006, .012, .08, '#23282d');
    if (id === 'lop') {
      manTuongTac(lo, nhom, x - .9, y + 1.02, zs + .07, 1.7, .96, 'Toán: phân số', 'bai'); [-1, 1].forEach((s) => { const m = S3.tamVe(.62, 1.02, (g, W, H) => { g.fillStyle = '#24503f'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8efe6'; g.font = `600 ${H * .085}px "Be Vietnam Pro", Arial`; (s < 0 ? ['Thứ Tư', 'Sĩ số: 32', 'Vắng: 0'] : ['Việc hôm nay', '1. Ôn bài', '2. Làm nhóm', '3. Dọn lớp']).forEach((t, i) => g.fillText(t, W * .08, H * (.15 + i * .17))); }); m.position.set(x - .9 + s * 1.24, y + 1.55, zs + .05); nhom.add(m); });
      for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const bx = x - 2 + k * 1.15, bz = z - 1.1 - r * 1.3; gheHS(lo, bx, y, bz + .42, ['#3f7fae', '#e0a63a', '#5a9a6b'][(k + r) % 3]); lo.bo('nhua2', bx - .12, y + .662, bz - .02, .25, .012, .18, '#2b3238', .005); lo.hop('sang', bx - .12, y + .675, bz - .02, .22, .002, .15, sangM); lo.hop('son', bx + .24, y + .662, bz, .16, .02, .22, ['#c4574a', '#4a7fa8', '#e2b64b'][(r * 3 + k) % 3]); }
      lo.bo('ban', x + 1.55, y + .74, zs + .62, 1.15, .04, .52, '#d8b184', .01); lo.hop('ban', x + 1.55, y, zs + .85, 1.05, .72, .03, '#b98f62'); lo.bo('nhua2', x + 1.4, y + .78, zs + .62, .34, .015, .24, '#4a5258', .005); lo.hop('nhua2', x + 1.4, y + .79, zs + .74, .34, .23, .012, '#4a5258', [.25, 0, 0]);
      lo.tru('sat', x + 1.9, y + .78, zs + .6, .06, .06, .02, '#e8ebec', 14); lo.thanh('sat', [x + 1.9, y + .79, zs + .6], [x + 1.9, y + 1.12, zs + .6], .012, '#e8ebec', 6); lo.bo('nhua2', x + 1.84, y + 1.1, zs + .6, .18, .05, .06, '#e8ebec', .01);
      /* tủ sạc máy tính bảng, kệ sách lớp, chậu cây ở tường phải và góc trong */
      lo.bo('sat', x + 2.42, y, zs + .34, .5, 1.1, .5, '#dfe4e6', .02); for (let i = 0; i < 6; i++) { lo.hop('son', x + 2.42, y + .14 + i * .15, zs + .595, .4, .09, .008, '#46525a'); lo.hop('sang', x + 2.58, y + .17 + i * .15, zs + .602, .02, .02, .004, '#5ccf86'); }
      [['#e9b44c', 'GÓC SẢN PHẨM'], ['#5a9bb8', 'NỘI QUY LỚP']].forEach(([c, t], i) => { const m = S3.tamVe(.95, .7, (g, W, H) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, W, H); g.fillStyle = c; g.fillRect(0, 0, W, H * .24); g.fillStyle = '#22303a'; g.font = `700 ${H * .13}px "Be Vietnam Pro", Arial`; g.fillText(t, W * .05, H * .165); if (i) { g.font = `500 ${H * .095}px "Be Vietnam Pro", Arial`; ['Đến lớp đúng giờ', 'Giơ tay khi muốn nói', 'Giữ bàn ghế sạch', 'Giúp bạn khi bạn cần'].forEach((q, k) => g.fillText(q, W * .06, H * (.4 + k * .15))); } else for (let k = 0; k < 6; k++) { g.fillStyle = ['#cfe0ea', '#f3d9b8', '#d5e6cf', '#f0cfc8', '#dcd5ea', '#fae7a8'][k]; g.fillRect(W * (.05 + (k % 3) * .31), H * (.32 + Math.floor(k / 3) * .33), W * .27, H * .28); } }); m.rotation.y = -PI / 2; m.position.set(xp - .02, y + 1.55, z - 2.2 - i * 1.15); nhom.add(m); });
      lo.hop('go', xt + .14, y, z - 3.0, .26, .9, 1.5, '#c39c6c'); for (let j = 0; j < 16; j++) lo.hop('son', xt + .2, y + .5, z - 2.36 - j * .083, .2, .24 + (j * 7 % 4) * .03, .066, ['#a9483a', '#3f7fae', '#5a9a6b', '#d9a441', '#6d5c8a'][j * 3 % 5]);
    } else if (id === 'tin') {
      manTuongTac(lo, nhom, x - .9, y + 1.05, zs + .07, 1.8, 1.0, 'Tin học: tệp và thư mục', 'may');
      for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const bx = x - 2.2 + k * .95, bz = z - .9 - r * 1.5; gheHS(lo, bx, y, bz + .56, r ? '#5a9a6b' : '#3f7fae'); lo.bo('nhua2', bx + .34, y + .1, bz - .06, .15, .42, .38, '#2f363c', .01); lo.hop('sang', bx + .34, y + .44, bz + .135, .03, .02, .004, '#5ccf86'); lo.bo('nhua2', bx + .21, y + .7, bz + .15, .06, .022, .09, '#2f363c', .008); lo.hinh('nhua2', new T.TorusGeometry(.075, .012, 6, 18, PI), S3.mt(bx - .3, y + .78, bz + .05), '#c4574a'); [-.075, .075].forEach((d) => lo.bo('nhua2', bx - .3 + d, y + .7, bz + .05, .035, .08, .07, '#2b3238', .01)); }
      /* góc sau bên phải: máy in 3D trên bàn, tủ mạng nhỏ; dây mạng đi trong máng */
      lo.bo('ban', x + 1.75, y + .72, zs + .32, 1.7, .035, .5, '#e6e2d8', .01); [-.78, .78].forEach((d) => lo.hop('sat', x + 1.75 + d, y, zs + .32, .04, .72, .44, '#8c959b')); lo.hop('sat', x + 1.3, y + .755, zs + .3, .46, .03, .4, '#2b3238'); [[-.21, -.17], [.21, -.17], [-.21, .17], [.21, .17]].forEach(([a, b]) => lo.hop('sat', x + 1.3 + a, y + .78, zs + .3 + b, .025, .46, .025, '#e0863a')); lo.hop('sat', x + 1.3, y + 1.22, zs + .3, .46, .03, .4, '#2b3238'); lo.hop('sat', x + 1.3, y + 1.0, zs + .3, .42, .02, .02, '#c9d0d4'); lo.hop('son', x + 1.3, y + .785, zs + .3, .12, .11, .12, '#3f7fae');
      lo.bo('nhua2', x + 2.15, y + .755, zs + .3, .5, .22, .38, '#eef0f1', .02); lo.hop('son', x + 2.15, y + .86, zs + .495, .34, .012, .01, '#46525a'); lo.hop('son', x + 2.15, y + .79, zs + .52, .3, .008, .12, '#ffffff');
      lo.bo('sat', x + 1.95, y + 1.55, zs + .16, .6, .5, .28, '#3a444b', .01); for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) lo.hop(j % 3 ? 'sang' : 'son', x + 1.73 + j * .062, y + 1.66 + i * .12, zs + .305, .03, .03, .006, j % 3 ? '#5ccf86' : '#1d2226');
      { const m = S3.tamVe(1.3, .8, (g, W, H) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, W, H); g.fillStyle = '#23699e'; g.fillRect(0, 0, W, H * .22); g.fillStyle = '#ffffff'; g.font = `700 ${H * .12}px "Be Vietnam Pro", Arial`; g.fillText('NỘI QUY PHÒNG MÁY', W * .05, H * .15); g.fillStyle = '#22303a'; g.font = `500 ${H * .092}px "Be Vietnam Pro", Arial`; ['Để dép ngoài hiên', 'Không ăn uống cạnh máy', 'Giữ kín mật khẩu của mình', 'Lưu bài rồi mới tắt máy'].forEach((q, k) => { g.fillStyle = '#23699e'; g.fillRect(W * .05, H * (.33 + k * .155), W * .03, H * .05); g.fillStyle = '#22303a'; g.fillText(q, W * .11, H * (.385 + k * .155)); }); }); m.rotation.y = -PI / 2; m.position.set(xp - .02, y + 1.5, z - 2.5); nhom.add(m); }
    } else if (id === 'tv') {
      /* kệ thấp dọc tường phải, thảm đọc sách, đệm ngồi, máy tra sách, xe đẩy sách */
      lo.hop('go', xp - .13, y, z - 2.4, .24, 1.1, 2.6, '#c39c6c'); for (let r = 0; r < 2; r++) for (let j = 0; j < 28; j++) lo.hop('son', xp - .2, y + .12 + r * .48, z - 1.18 - j * .089, .16, .27 + ((j * 7 + r) % 5) * .025, .072, ['#a9483a', '#3f7fae', '#5a9a6b', '#d9a441', '#6d5c8a', '#e8dcc0'][(j * 5 + r) % 6]);
      lo.hinh('vai', new T.CylinderGeometry(1.0, 1.0, .012, 40), S3.mt(x - 1.1, y + .012, z - 1.7), '#7fa88f'); lo.hinh('vai', new T.CylinderGeometry(.72, .72, .014, 40), S3.mt(x - 1.1, y + .014, z - 1.7), '#e9dfc4'); [[-2.45, -.8, '#c4574a'], [-2.45, -2.5, '#3f7fae']].forEach(([a, b, c]) => { lo.cau('vai', x + a, y + .16, z + b, .24, .17, .24, c); });
      lo.bo('sat', x + 1.75, y, zs + .3, .42, 1.0, .34, '#e4e8ea', .02); lo.hop('nhua2', x + 1.75, y + 1.0, zs + .3, .5, .36, .035, '#23282d', [-.3, 0, 0]); lo.hop('sang', x + 1.75, y + 1.02, zs + .325, .45, .31, .01, sangM, [-.3, 0, 0]); { const m = S3.bien(.9, .2, 'TRA SÁCH', '#23699e', '#ffffff', { co: .56 }); m.position.set(x + 1.75, y + 1.62, zs + .03); nhom.add(m); }
      { const m = S3.tamVe(1.7, .8, (g, W, H) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, W, H); g.fillStyle = '#3b6c4a'; g.fillRect(0, 0, W, H * .22); g.fillStyle = '#ffffff'; g.font = `700 ${H * .13}px "Be Vietnam Pro", Arial`; g.fillText('SÁCH CÁC BẠN KHUYÊN ĐỌC', W * .04, H * .155); ['#a9483a', '#3f7fae', '#d9a441', '#5a9a6b', '#6d5c8a'].forEach((c, k) => { const a = W * (.05 + k * .187); g.fillStyle = c; g.fillRect(a, H * .32, W * .15, H * .56); g.fillStyle = '#fbf8ef'; g.fillRect(a + W * .02, H * .42, W * .11, H * .05); g.fillRect(a + W * .02, H * .51, W * .07, H * .04); }); }); m.rotation.y = -PI / 2; m.position.set(xp - .02, y + 1.72, z - 2.75); nhom.add(m); }
      { const m = S3.bien(2.6, .34, 'MỖI NGÀY MỘT TRANG SÁCH', '#3b6c4a', '#f7f2e2', { co: .5 }); m.position.set(x - .9, y + 2.42, zs + .04); nhom.add(m); }
    } else {
      /* tủ kính trưng cúp dọc tường phải, màn hình bản đồ Hành trình, ảnh khung gỗ */
      manTuongTac(lo, nhom, x + 1.45, y + 1.05, zs + .07, 1.5, .85, 'Hành trình 7 vùng', 'ban'); lo.hop('go', xp - .14, y, z - 2.3, .26, .75, 2.4, '#8d6a48'); lo.hop('kinh', xp - .14, y + .76, z - 2.3, .25, .8, 2.36, '#ffffff'); lo.hop('sat', xp - .14, y + 1.56, z - 2.3, .27, .03, 2.4, '#33383d');
      [-.9, -.3, .3, .9].forEach((d, i) => { const m = i % 2 ? '#d8a552' : '#c9ced1'; lo.hop('go', xp - .14, y + .76, z - 2.3 + d, .14, .08, .14, '#4b3626'); lo.tru('sat', xp - .14, y + .84, z - 2.3 + d, .03, .02, .12, m, 10); lo.tru('sat', xp - .14, y + .96, z - 2.3 + d, .04, .1, .2, m, 16); });
      ['#7fa3b8', '#b8976a', '#7fa884'].forEach((c, i) => { lo.hop('go', xt + .03, y + 1.25, z - 2.35 - i * .72, .03, .5, .62, '#6f4e33'); lo.hop('son', xt + .05, y + 1.3, z - 2.35 - i * .72, .008, .4, .52, '#f4efe2'); lo.hop('son', xt + .056, y + 1.33, z - 2.35 - i * .72, .006, .2, .44, c); lo.cau('son', xt + .058, y + 1.55, z - 2.45 - i * .72, .004, .05, .05, '#e9c98a'); });
    }
  }
  function trongPhong(lo, nhom, id, x, z, y, L) {
    // G3: đi vào được nên trong phòng phải sạch như trường mới: tường sơn trắng ấm (không vết ố của tường ngoài), sàn gạch men sáng
    const s1 = x - 2.75, s2 = x + 2.75, den = L.dem ? 1 : .86, m = L.dem ? '#ffdca0' : '#f3efe7';
    lo.tam('sonT', [s1, y, z - 4.2], [5.5, 0, 0], [0, 2.9, 0], m, 3, 3, () => den); lo.tam('sonT', [s1, y, z], [0, 0, -4.2], [0, 2.9, 0], m, 3, 3, () => den * .86); lo.tam('sonT', [s2, y, z - 4.2], [0, 0, 4.2], [0, 2.9, 0], m, 3, 3, () => den * .93); lo.tam('gach', [s1, y + .005, z], [5.5, 0, 0], [0, 0, -4.2], '#ebe7e0', 6, 5, (s, t) => 1 - .1 * t);
    /* mặt trong của tường trước (tường ngoài chỉ vẽ một mặt): chừa đúng ô cửa sổ và cửa kính của dayPhong, có gờ dày nối ra mặt ngoài */
    const tr = (a, b, c, d) => lo.tam('sonT', [b, y + c, z], [a - b, 0, 0], [0, d - c, 0], m, 1, 1, () => den * .8), w1 = x - 2.55, w2 = x - .45, c1 = x + .2, c2 = x + 1.8;
    tr(s1, w1, 0, 2.86); tr(w2, c1, 0, 2.86); tr(c2, s2, 0, 2.86); tr(w1, w2, 0, .08); tr(w1, w2, 2.58, 2.86); tr(c1, c2, 2.58, 2.86);
    // G3: phòng đi vào được nên cần trần: trần thạch cao trắng, hai dải đèn âm trần chạy dọc phòng, chân tường sau ốp gỗ ấm (sàn sáng hơn)
    lo.tam('sonT', [s1, y + 2.86, z], [0, 0, -4.2], [5.5, 0, 0], '#f6f4ef', 2, 2, () => .9);
    [-1.2, 1.2].forEach((d) => lo.hop('sang', x + d, y + 2.835, z - 2.1, .07, .02, 3.6, L.dem ? '#fff1cf' : '#f7f3e6'));
    lo.hop('go', x, y, z - 4.17, 5.5, .82, .035, GO);
    const b = (w, h, mau, bx, by) => lo.hop('son', bx, by, z - 4.15, w, h, .05, mau);
    loiRa(lo, nhom, x + 1.0, y + 2.71, z, y); doMoi(lo, nhom, id, x, z, y, L);
    if (id === 'lop') { for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const bx = x - 2 + k * 1.15, bz = z - 1.1 - r * 1.3; lo.hop('go', bx, y + .62, bz, .95, .04, .42, '#d8b184'); [-.42, .42].forEach((a) => lo.hop('go', bx + a, y, bz, .04, .62, .38, '#b98f62')); } }
    else if (id === 'tin') for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const bx = x - 2.2 + k * .95, bz = z - .9 - r * 1.5; lo.hop('go', bx, y + .66, bz, .92, .035, .55, '#cfb08a'); lo.hop('son', bx, y + .70, bz - .05, .05, .12, .05, '#2a2d31'); lo.hop('son', bx, y + .80, bz - .05, .48, .30, .035, '#24272b'); lo.hop('sang', bx, y + .82, bz - .028, .44, .26, .006, L.dem ? '#8ac4e6' : '#6fa9c9'); lo.hop('son', bx - .04, y + .70, bz + .15, .36, .018, .13, '#34383d'); }
    else if (id === 'tv') for (let k = 0; k < 3; k++) { const bx = x - 2 + k * 1.1; lo.hop('go', bx, y, z - 3.9, 1.04, 2.1, .3, '#8d6a48'); for (let r = 0; r < 4; r++) { lo.hop('go', bx, y + .12 + r * .5, z - 3.72, .98, .03, .26, '#c39c6c'); for (let j = 0; j < 12; j++) { const h = .26 + ((j * 7 + r * 3 + k) % 5) * .030; lo.hop('son', bx - .44 + j * .08, y + .15 + r * .5, z - 3.70, .068, h, .18, ['#8f3527', '#2f5f84', '#3b6c4a', '#b58434', '#5d4c74', '#cbbd9c'][(j * 5 + r + k) % 6]); } } }
    else { lo.hinh('sat', new T.CylinderGeometry(.62, .62, .06, 36), S3.mt(x - 1.5, y + 1.65, z - 4.1, PI / 2), '#a77b3a'); [.52, .36, .2].forEach((r) => lo.hinh('sat', new T.TorusGeometry(r, .012, 6, 36), S3.mt(x - 1.5, y + 1.65, z - 4.06), '#d8a552')); lo.hop('son', x - .2, y + 1.35, z - 4.15, 1.1, .74, .03, '#b92a20'); const sao = new T.Mesh(new T.ShapeGeometry(saoGeo(.22)), new T.MeshBasicMaterial({ color: '#f0bd2c' })); sao.position.set(x - .2, y + 1.72, z - 4.12); nhom.add(sao); lo.hop('go', x - 1, y, z - 3.5, 2.8, .85, .5, '#7d5a3a'); }
    if (id !== 'tin') lo.hop('son', x - 1.4, y + 2.45, z - 1.8, .5, .03, .12, '#e6e4dc');
  }
  /* ── G7: hai phòng khu sau (khung trong s3-mat-bang.js: x1..x2, tường trước z -11.0, tường sau z -15.1), vào bằng lối thông giữa.
     Nhà một tầng mái bằng như dãy trước: tường trắng, chân tường xám, cửa kính trượt giữa, hai ô kính lớn hai bên, mái hiên ốp gỗ có đèn.
     mo: nhánh kỹ năng đủ bậc thì cửa mở (arena-rpg-core.js); chưa mở thì cửa đóng, trên kính có biển "Mở theo kỹ năng". ── */
  const SAU = { mang: [-5.5, -.6, 'PHÒNG MẠNG MÁY TÍNH', '#256a74'], dt: [.6, 5.5, 'PHÒNG ĐIỀU TRA', '#7a3e2c'] };
  function phongSau(lo, nhom, id, L, mo) {
    const [x1, x2, ten, mau] = SAU[id], x = (x1 + x2) / 2, zT = -11.0, zB = -15.1, S = .12, MAI = 3.0, KHUNG = '#33383d', H = MAI - S - .05;
    const cs1 = [x1 + .35, x - 1.05], cs2 = [x + 1.05, x2 - .35], cd = [x - .75, x + .75], yK = S + .9, yC = S + 2.45;
    lo.hop('tuong', x, 0, (zT + zB) / 2, x2 - x1 + .12, S, zT - zB + .12, '#c9c6bf');
    tuong(lo, x1, x2, S, MAI, zT, [[cs1[0], cs1[1], yK, yC], [cd[0], cd[1], S, yC], [cs2[0], cs2[1], yK, yC]], VOI, false, .2, { mau: CHAN, cao: .42 });
    lo.tam('tuong', [x1, 0, zB], [0, 0, zT - zB], [0, MAI, 0], VOI, 4, 4, toiTuong(0)); lo.tam('tuong', [x2, 0, zT], [0, 0, zB - zT], [0, MAI, 0], VOI, 4, 4, toiTuong(0)); lo.tam('tuong', [x2, 0, zB], [x1 - x2, 0, 0], [0, MAI, 0], VOI, 4, 4, toiTuong(0));
    maiBang(lo, x1 - .25, x2 + .25, MAI, zT + .8, zB - .25, { tran: zT, den: L.dem });
    // trong phòng: sơn trắng ấm, trần thạch cao, dải đèn âm trần, sàn gạch
    const s1 = x1 + .2, s2 = x2 - .2, zf = zT - .2, zb = zB + .2, den = L.dem ? 1 : .86, m = L.dem ? '#ffdca0' : '#f3efe7';
    lo.tam('sonT', [s1, S, zb], [s2 - s1, 0, 0], [0, H, 0], m, 3, 3, () => den); lo.tam('sonT', [s1, S, zf], [0, 0, zb - zf], [0, H, 0], m, 3, 3, () => den * .88); lo.tam('sonT', [s2, S, zb], [0, 0, zf - zb], [0, H, 0], m, 3, 3, () => den * .93);
    const truoc = (a, b, ya, yb) => { if (b - a > .01 && yb - ya > .01) lo.tam('sonT', [b, ya, zf], [a - b, 0, 0], [0, yb - ya, 0], m, 1, 1, () => den * .8); };
    truoc(s1, cs1[0], S, S + H); truoc(cs1[1], cd[0], S, S + H); truoc(cd[1], cs2[0], S, S + H); truoc(cs2[1], s2, S, S + H); [cs1, cs2].forEach((c) => { truoc(c[0], c[1], S, yK); truoc(c[0], c[1], yC, S + H); }); truoc(cd[0], cd[1], yC, S + H);
    lo.tam('gach', [s1, S + .005, zf], [s2 - s1, 0, 0], [0, 0, zb - zf], id === 'mang' ? '#d9dde0' : '#ebe7e0', 6, 5, (u, t) => 1 - .1 * t);
    lo.tam('sonT', [s1, S + H, zf], [0, 0, zb - zf], [s2 - s1, 0, 0], '#f6f4ef', 2, 2, () => .9);
    [-1, 1].forEach((d) => lo.hop('sang', x + d * 1.1, S + H - .025, (zf + zb) / 2, .07, .02, 3.2, L.dem ? '#fff1cf' : '#f7f3e6'));
    // kính: hai ô lớn, cửa hai cánh trượt (mở thì lùi vào trong tường)
    [cs1, cs2].forEach((c) => kinhKhung(lo, c[0], c[1], yK, yC, zT - .08, KHUNG, [S + 2.05], 2));
    const g = x, w = (cd[1] - cd[0]) / 2;
    [-1, 1].forEach((k) => { const a = mo ? g + k * (w - .12) : g, b = a + k * w; kinhKhung(lo, Math.min(a, b), Math.max(a, b), S, yC, mo ? zT - .16 : zT - .06, KHUNG, [S + 2.05], 1); if (!mo) lo.hop('sat', g + k * .09, S + .85, zT - .02, .025, .55, .04, '#c9ccce'); });
    lo.hop('sat', g, yC, zT - .1, cd[1] - cd[0] + .08, .06, .14, KHUNG);
    const bn = S3.bien(2.6, .40, ten, mau, '#ffffff', { co: .56, bong: true }); bn.position.set(x, S + 2.73, zT + .03); nhom.add(bn);
    if (!mo) { const k = S3.bien(1.25, .30, 'MỞ THEO KỸ NĂNG', '#4b5056', '#ffffff', { co: .5 }); k.position.set(g, S + 1.55, zT + .01); nhom.add(k); }
    loiRa(lo, nhom, x, S + 2.6, zf, S);
    if (id === 'mang') {
      // tủ máy chủ sát tường sau, đèn trạng thái xanh, vàng; khay cáp trên cao; bàn trực sát tường trái; tủ mạng treo tường phải
      [-1.35, -.45, .45, 1.35].forEach((dx, i) => { const rx = x + dx; lo.hop('son', rx, S, -14.5, .74, 2.05, .78, '#2a2f35'); lo.hop('son', rx, S + .08, -14.1, .66, 1.9, .02, '#353b42');
        for (let r = 0; r < 9; r++) { lo.hop('son', rx, S + .22 + r * .19, -14.085, .58, .1, .01, '#1d2126'); lo.hop('sang', rx - .22, S + .26 + r * .19, -14.075, .03, .025, .006, (r + i) % 4 ? '#5ccf86' : '#f2b13c'); lo.hop('sang', rx - .16, S + .26 + r * .19, -14.075, .03, .025, .006, (r * 3 + i) % 5 ? '#5ccf86' : '#5ccf86'); } });
      lo.hop('sat', x, S + 2.42, -14.45, 3.6, .04, .34, SAT); for (let i = 0; i < 4; i++) lo.thanh('tron', [x - 1.35 + i * .9, S + 2.42, -14.35], [x - 1.35 + i * .9, S + 2.05, -14.35], .018, ['#2f6fb3', '#e0b23a', '#3d8a52', '#c4473a'][i], 5);
      lo.hop('ban', x1 + .55, S + .72, -12.5, .62, .04, 1.6, '#cfb08a'); [-.7, .7].forEach((d) => lo.hop('son', x1 + .55, S, -12.5 + d, .58, .72, .04, '#8a8f95'));
      lo.hop('son', x1 + .32, S + .76, -12.5, .04, .05, .1, '#2a2d31'); lo.hop('son', x1 + .32, S + .82, -12.5, .03, .34, .58, '#24272b'); lo.hop('sang', x1 + .345, S + .84, -12.5, .006, .30, .54, L.dem ? '#8ac4e6' : '#cfe6f3');
      lo.hop('son', x2 - .27, S + 1.25, -12.9, .14, .62, .62, '#3a4048'); for (let i = 0; i < 6; i++) lo.hop('sang', x2 - .345, S + 1.42 + (i % 2) * .12, -13.1 + Math.floor(i / 2) * .2, .006, .03, .03, '#5ccf86');
      lo.hop('nhua2', x, S + 2.3, zb + .12, 1.1, .3, .24, '#f2f2ee');
    } else {
      // bảng ghim manh mối trên tường sau: thẻ giấy, ảnh, dây đỏ nối; tủ thấp dưới bảng; bàn soi dấu vết sát tường phải (máy tính xách tay, kính lúp, đèn bàn)
      lo.hop('go', x, S + .95, zb + .03, 3.5, 1.42, .04, '#6f4e33'); lo.hop('go', x, S + 1.0, zb + .055, 3.36, 1.32, .02, '#c99a62');
      const the = [[-1.4, 1.95, '#f7f3e6'], [-.75, 2.05, '#9fb4c4'], [-.1, 1.85, '#fde9a8'], [.6, 2.08, '#f7f3e6'], [1.35, 1.9, '#9fb4c4'], [-1.2, 1.35, '#fde9a8'], [-.35, 1.3, '#f7f3e6'], [.45, 1.4, '#9fb4c4'], [1.2, 1.28, '#f7f3e6']];
      the.forEach(([dx, y, c]) => { lo.hop('son', x + dx, S + y - .12, zb + .07, .34, .26, .008, c); lo.cau('son', x + dx, S + y + .1, zb + .08, .018, .018, .012, '#c62f25'); });
      [[0, 1], [1, 2], [2, 7], [3, 4], [5, 6], [6, 7], [7, 8], [2, 3]].forEach(([a, b]) => lo.thanh('tron', [x + the[a][0], S + the[a][1] + .1, zb + .085], [x + the[b][0], S + the[b][1] + .1, zb + .085], .004, '#c62f25', 4));
      lo.hop('ban', x, S, zb + .25, 3.0, .7, .45, '#a5794e'); lo.hop('ban', x, S + .7, zb + .25, 3.06, .03, .5, '#c39c6c');
      lo.hop('ban', x2 - .55, S + .72, -12.5, .62, .04, 1.7, '#cfb08a'); [-.75, .75].forEach((d) => lo.hop('son', x2 - .55, S, -12.5 + d, .58, .72, .04, '#8a8f95'));
      lo.hop('nhua2', x2 - .55, S + .76, -12.3, .28, .02, .38, '#3a3f45'); lo.hop('nhua2', x2 - .72, S + .78, -12.3, .02, .24, .36, '#3a3f45'); lo.hop('sang', x2 - .705, S + .8, -12.3, .004, .2, .32, L.dem ? '#8ac4e6' : '#cfe6f3');
      lo.hinh('sat', new T.TorusGeometry(.07, .012, 6, 20), S3.mt(x2 - .5, S + .765, -12.85, PI / 2), '#c8a050'); lo.thanh('go', [x2 - .5, S + .765, -12.92], [x2 - .5, S + .765, -13.1], .012, '#5b3a26', 6);
      lo.tru('sat', x2 - .5, S + .74, -13.2, .07, .07, .02, '#2a2d31', 12); lo.thanh('sat', [x2 - .5, S + .76, -13.2], [x2 - .62, S + 1.12, -13.2], .01, '#2a2d31', 5); lo.hop('sang', x2 - .7, S + 1.08, -13.2, .12, .05, .12, '#ffe7b0');
    }
  }
  function saoGeo(r) { const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, R = i % 2 ? r * .382 : r; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } return h; }
  S3.saoGeo = saoGeo;

  /** Lá cờ đỏ sao vàng: lưới mềm, lay theo gió ở khung(). */
  function laCo(w, h) {
    const px = 300, c = S3.khungVe(px * 1.5, px), g = c.getContext('2d'); g.fillStyle = '#c9211a'; g.fillRect(0, 0, 450, 300); g.fillStyle = '#f5c92f'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, R = i % 2 ? 88 * .382 : 88; g[i ? 'lineTo' : 'moveTo'](225 + Math.cos(a) * R, 152 + Math.sin(a) * R); } g.fill();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(w, h, 18, 8), new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .75 })); m.castShadow = true; m.userData.w = w; m.userData.g0 = m.geometry.attributes.position.array.slice(); return m;
  }
  S3.laCo = laCo;
  S3.layCo = (m, t, gio) => { const p = m.geometry.attributes.position, g = m.userData.g0, w = m.userData.w; for (let i = 0; i < p.count; i++) { const x = g[i * 3], y = g[i * 3 + 1], u = x / w + .5; p.setXYZ(i, x - u * u * .10 * w, y - u * u * .12 * w + Math.sin(u * 5 - t * 3.2) * .018 * u * w, (Math.sin(u * 6.2 - t * 4.6 + y * 1.4) * .13 + Math.sin(u * 11 - t * 7) * .035) * u * w * gio); } p.needsUpdate = true; m.geometry.computeVertexNormals(); };

  // ── Dãy lớp học, dùng ở cả hai khu (khu cổng nhìn từ xa). z0: mặt tường trước ──
  function dayLop(lo, nhom, o, z0, xa) {
    // 12/2026: dãy phòng kiểu trường hiện đại: tường trắng, chân tường xám, cửa sổ và cửa kính khung nhôm cao gần sát trần,
    // lam gỗ giữa các phòng, mái bằng mỏng có trần hiên ốp gỗ và đèn âm trần, cổng giữa dạng khung chữ nhật (vẫn giữ hai vế đối)
    const S = .30, TR = z0, HI = z0 + 2.15, xT = -16.8, xP = 16.8, cua = [], L = o.L, MAI = 3.24, KHUNG = '#33383d';
    Object.keys(PX).forEach((id) => { const x = X(PX[id]); cua.push([x - 2.55, x - .45, S + .08, S + 2.58], [x + .2, x + 1.8, S, S + 2.58]); });
    const loi = [-1.62, 1.62], vach = { mau: CHAN, cao: .42 };
    tuong(lo, xT, loi[0], S, MAI, TR, cua.filter((c) => c[1] < 0), VOI, true, 0, vach); tuong(lo, loi[1], xP, S, MAI, TR, cua.filter((c) => c[0] > 0), VOI, true, 0, vach);
    lo.hop('tuong', 0, 2.75, TR - .12, 3.24, MAI - 2.75, .24, VOI); // dầm trên lối thông
    [loi[0], loi[1]].forEach((x, i) => { lo.tam('tuong', i ? [x, S, TR - 5.4] : [x, S, TR], i ? [0, 0, 5.4] : [0, 0, -5.4], [0, 2.6, 0], VOI, 5, 5, (s, t) => .66 + .12 * t); });
    lo.tam('son', [loi[0], 2.76, TR - 5.4], [3.24, 0, 0], [0, 0, 5.4], GO, 1, 1, () => .55); lo.tam('gach', [loi[0], S, TR], [3.24, 0, 0], [0, 0, -5.6], '#e4e1da', 2, 6, () => .8);
    lo.tam('tuong', [xT, 0, TR], [0, 0, -5.4], [0, MAI, 0], VOI, 4, 4, toiTuong(0)); lo.tam('tuong', [xP, 0, TR - 5.4], [0, 0, 5.4], [0, MAI, 0], VOI, 4, 4, toiTuong(0)); lo.tam('tuong', [xT, 0, TR - 5.4], [0, 0, 5.4], [0, MAI, 0], VOI, 4, 4, toiTuong(0));
    // hiên: nền lát gạch men sáng, viền đá xám, bậc rộng; cột thép mảnh sơn xám đậm
    lo.tam('gach', [xT, S, HI], [xP - xT, 0, 0], [0, 0, TR - HI], '#efede8', 40, 5, (s, t) => 1 - .16 * t); lo.hop('tuong', 0, 0, HI - .10, xP - xT, S - .035, .20, '#c9c6bf'); lo.hop('tuong', 0, S - .035, HI - .02, xP - xT, .035, .16, '#a9a69f');
    lo.hop('san', 0, 0, HI + .38, 4.4, .10, .80, '#e4e1da'); lo.hop('san', 0, .10, HI + .20, 4.0, .10, .42, '#e4e1da');
    const cot = [14, 254, 488, 552, 728, 780, 1014, 1254].map(X); cot.forEach((x) => { lo.hop('sat', x, S, HI - .24, .14, MAI - S, .14, KHUNG); });
    // lam gỗ đứng ở mảng tường giữa các phòng (và hai đầu dãy): nhịp gỗ ấm trên nền trắng
    const lam = (a, b) => { const n = Math.floor((b - a - .1) / .13); for (let i = 0; i < n; i++) lo.hop('go', a + .1 + (i + .5) * (b - a - .2) / n, S + vach.cao, TR + .05, .055, MAI - S - vach.cao - .02, .07, i % 3 ? GO : '#9c6a40'); };
    const ra = Object.keys(PX).map((id) => X(PX[id])).sort((a, b) => a - b);
    lam(xT, ra[0] - 2.55); lam(ra[0] + 1.8, ra[1] - 2.55); lam(ra[1] + 1.8, loi[0]); lam(loi[1], ra[2] - 2.55); lam(ra[2] + 1.8, ra[3] - 2.55); lam(ra[3] + 1.8, xP);
    maiBang(lo, xT - .6, xP + .6, MAI, HI + .55, TR - 6.1, { tran: TR, den: L.dem });
    // cổng giữa: khung chữ nhật trắng nhô ra, mặt trước có hai vế đối, trên cùng là đồng hồ tròn
    [-1, 1].forEach((s) => { lo.hop('tuong', s * 1.92, S, HI + .1, .42, 4.3 - S, .56, '#fbfaf6'); lo.hop('go', s * 1.92, S + .5, HI + .385, .2, 2.6, .02, GO); });
    lo.hop('tuong', 0, MAI + .34, HI + .1, 4.26, 4.3 - MAI - .34, .56, '#fbfaf6'); lo.hop('sat', 0, MAI + .34, HI + .385, 3.42, .035, .02, KHUNG);
        const b1 = S3.bien(1.7, .40, 'TIÊN HỌC LỄ', '#9a2c22', '#f6e7c0', { co: .58 }), b2 = S3.bien(1.7, .40, 'HẬU HỌC VĂN', '#9a2c22', '#f6e7c0', { co: .58 }); b1.position.set(-.92, 3.95, HI + .40); b2.position.set(.92, 3.95, HI + .40); nhom.add(b1, b2);
    Object.keys(PX).forEach((id) => {
      const x = X(PX[id]), mo = o.mo && o.mo[id], cs = [x - 2.55, x - .45], cd = [x + .2, x + 1.8], sang = L.dem;
      if (!xa) trongPhong(lo, nhom, id, x, TR - .2, S, L);
      else lo.tam('tuong', [x - 2.7, S, TR - 1.2], [5.4, 0, 0], [0, 2.6, 0], sang ? '#f0cf8c' : '#5d4c38', 1, 1);
      // cửa sổ kính lớn: khung nhôm, một song đứng, một song ngang ở tầm cửa trên
      kinhKhung(lo, cs[0], cs[1], S + .08, S + 2.58, TR - .08, KHUNG, [S + 2.05], 2);
      // cửa kính hai cánh trượt: mở thì hai cánh lùi vào trong tường, chừa lối đi giữa
      const g = (cd[0] + cd[1]) / 2, w = (cd[1] - cd[0]) / 2;
      [-1, 1].forEach((s) => { const a = mo ? g + s * (w - .12) : g, b = a + s * w; kinhKhung(lo, Math.min(a, b), Math.max(a, b), S, S + 2.58, mo ? TR - .16 : TR - .06, KHUNG, [S + 2.05], 1); if (!mo) lo.hop('sat', g + s * .09, S + .85, TR - .02, .025, .55, .04, '#c9ccce'); });
      lo.hop('sat', g, S + 2.58, TR - .1, cd[1] - cd[0] + .08, .06, .14, KHUNG);
      const b = S3.bien(3.1, .46, PHONG[id][0], PHONG[id][1], '#ffffff', { co: .56, bong: true }); b.position.set(x, 2.62, HI - .06); nhom.add(b); lo.hop('sat', x, 2.38, HI - .085, 3.14, .49, .03, KHUNG); [-1.2, 1.2].forEach((a) => lo.thanh('sat', [x + a, 2.86, HI - .07], [x + a, MAI, HI - .07], .008, '#777'));
      if (id === 'tin') [[-.02, '#2f5f86'], [.16, '#a34a36'], [.42, '#3f7352'], [.62, '#5d4c74'], [-.28, '#2a2625']].forEach(([a, m], k) => [0, .085].forEach((d) => lo.hinh('tron', new T.SphereGeometry(1, 8, 5), new T.Matrix4().compose(new T.Vector3(x + .6 + a + d, S + .018, TR + .34 + (k % 2) * .05), new T.Quaternion().setFromEuler(new T.Euler(0, (k - 2) * .12, 0)), new T.Vector3(.034, .014, .078)), m)));
    });
    return { S, TR, HI };
  }

  /** Nhà ống, đồi, hàng cây phía xa. */
  function phoXa(lo, nhom, L, z0, o) {
    const q = S3.ngau(o.hat), mau = ['#c8b48a', '#a9b7b0', '#c79f88', '#b9c2cb', '#d2c6a8', '#9fb09a', '#c9b3ae'];
    for (let i = 0; i < o.n; i++) {
      const w = 3.2 + q() * 1.4, x = -o.r + i * (2 * o.r / o.n) + (q() - .5) * 1.6, z = z0 - q() * 9, tang = 2 + Math.floor(q() * 3), h = tang * 3.1, m = mau[i % 7]; if (Math.abs(x) < (o.ho || 0)) continue;
      lo.hop('tuong', x, 0, z, w, h, 8, m); lo.hop('tuong', x, h, z + 3.9, w, .75, .14, '#d8d0bf');
      for (let t = 0; t < tang; t++) { const y = t * 3.1; lo.hop('tuong', x, y + 2.95, z + 4.3, w, .14, .7, '#cfc6b3'); if (t) { for (let k = 0; k < 9; k++) lo.hop('sat', x - w / 2 + .15 + k * (w - .3) / 8, y + .05, z + 4.62, .03, .85, .03, '#57626a'); lo.hop('sat', x, y + .9, z + 4.62, w - .2, .05, .05, '#57626a'); } [-1, 1].forEach((s) => { const den = L.dem && q() > .42; lo.hop(den ? 'sang' : 'son', x + s * w * .23, y + .8, z + 4.02, w * .32, 1.6, .04, den ? ['#d9a75a', '#c9b98a', '#e0b66a'][Math.floor(q() * 3)] : '#39474c'); lo.hop('son', x + s * w * .23, y + 1.58, z + 4.04, w * .32, .05, .04, '#d8d4c8'); }); }
      if (q() > .5) { lo.tru('sat', x + (q() - .5), h + .5, z + 1, .55, .55, 1.3, '#aeb6ba', 14); lo.hop('sat', x, h, z + 1, 1, .5, 1, '#6d7478'); }
      if (q() > .55) { lo.tam('mai', [x - w / 2 - .2, h + .1, z + 4.2], [w + .4, 0, 0], [0, 1.2, -2.4], '#ffffff'); }
    }
    const doi = (r, cao, m, h) => { const s = new T.Shape(), p = S3.ngau(h); const a = [p() * 6, p() * 6]; s.moveTo(-160, -4); for (let i = 0; i <= 60; i++) { const x = -160 + i * 5.334; s.lineTo(x, cao * (.45 + .32 * Math.sin(x * .031 + a[0]) + .20 * Math.sin(x * .077 + a[1]) + .05 * Math.sin(x * .21))); } s.lineTo(160, -4); const g = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: m, fog: false })); g.position.set(0, 0, -r); nhom.add(g); };
    const pha = (m, k) => new T.Color(L.suong).lerp(new T.Color(m), k); const g0 = L.dem ? '#0f1a22' : '#5d7a5c'; doi(150, 34, pha(g0, .24), 3); doi(118, 20, pha(g0, .42), 8);
  }

  /** Lá rụng, cánh hoa trên sân (nằm thật trên đất, dày quanh gốc cây). */
  function laRung(nhom, goc, mua, zMax) {
    const m = { thu: ['#a67c2e', '#8f6427', '#b99442'], dong: ['#94442a', '#743320', '#a8623c'], xuan: ['#d995a5', '#8fa35a', '#c9b27a'], he: ['#b03322', '#c4472c', '#7d9048'] }[mua] || ['#8f6427'], q = S3.ngau(77), n = 240, hinh = new T.Shape(); hinh.moveTo(0, -.5); hinh.bezierCurveTo(.34, -.2, .30, .25, 0, .5); hinh.bezierCurveTo(-.30, .25, -.34, -.2, 0, -.5);
    const g = new T.ShapeGeometry(hinh, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .35 + p.getY(i) ** 2 * .3); g.computeVertexNormals();
    const im = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .8, side: T.DoubleSide }), n), M = new T.Matrix4(), e = new T.Euler(), qt = new T.Quaternion(), c = new T.Color();
    for (let i = 0; i < n; i++) { const a = goc[i % goc.length], r = (q() + q() + q() - 1.5) * 5.6, x = a[0] + r, z = Math.max(.5, a[1] + Math.abs(q() + q() - .6) * zMax * .5), s = mua === 'he' ? .035 + q() * .03 : mua === 'xuan' ? .03 + q() * .03 : .08 + q() * .09; e.set(-PI / 2 + (q() - .5) * .35, (q() - .5) * .3, q() * 6.28); M.compose(new T.Vector3(x, .008 + q() * .01, z), qt.setFromEuler(e), new T.Vector3(s * .7, s, s)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(m[i % 3]).multiplyScalar(.7 + q() * .5)); }
    im.receiveShadow = true; im.castShadow = true; im.frustumCulled = false; nhom.add(im);
  }
  const phan = (w, h, ve) => S3.tamVe(w, h, ve, { trong: true, px: 90, nham: 1 });
  const namDat = (m, x, z) => { m.rotation.x = -PI / 2; m.position.set(x, .012, z); m.castShadow = false; return m; };

  // ── Trang trí ngày lễ ──
  const DIP = { tet: ['CHÚC MỪNG NĂM MỚI', '#a82a20', '#f3cb5e'], khaigiang: ['CHÀO MỪNG NĂM HỌC MỚI', '#a82a20', '#f3cb5e'], nhagiao: ['CHÀO MỪNG NGÀY NHÀ GIÁO VIỆT NAM 20-11', '#2a5f8c', '#f7f2e2'],
    tetduong: ['CHÀO NĂM MỚI', '#a82a20', '#f3cb5e'], phunu: ['MỪNG NGÀY QUỐC TẾ PHỤ NỮ 8-3', '#8f3557', '#f9ead2'], phunuvn: ['MỪNG NGÀY PHỤ NỮ VIỆT NAM 20-10', '#8f3557', '#f9ead2'], doan: ['MỪNG NGÀY THÀNH LẬP ĐOÀN 26-3', '#2a5f8c', '#f7f2e2'],
    thongnhat: ['MỪNG NGÀY THỐNG NHẤT 30-4', '#a82a20', '#f3cb5e'], bacho: ['MỪNG SINH NHẬT BÁC HỒ 19-5', '#a82a20', '#f3cb5e'], quockhanh: ['MỪNG QUỐC KHÁNH 2-9', '#a82a20', '#f3cb5e'], thieunhi: ['VUI TẾT THIẾU NHI 1-6', '#2f6f9e', '#f7e9b8'], trungthu: ['VUI TẾT TRUNG THU', '#a82a20', '#f3cb5e'], giangsinh: ['GIÁNG SINH AN LÀNH', '#2d5a42', '#f3e3b4'] };
  /** Cờ Tổ quốc nhỏ cắm nghiêng dọc hàng hiên. */
  function coHien(nhom, lo, z) { [-15.2, -11.2, -7.2, -3.4, 3.4, 7.2, 11.2, 15.2].forEach((x, i) => { lo.thanh('tron', [x, 2.45, z - .25], [x + .1, 3.25, z + .50], .014, '#d9cfae', 6); const c = laCo(.72, .48); c.position.set(x + .46, 2.98, z + .44); c.rotation.set(0, -.18 + (i % 3) * .1, -.10); S3.layCo(c, i * 1.7, .8); nhom.add(c); }); }
  /** Cây thông dựng ở góc sân: tầng lá kim, dây đèn, quả châu, sao trên ngọn. */
  function cayThong(lo, x, z, L) {
    const q = S3.ngau(51), sang = L.dem ? 'sang' : 'son'; lo.tru('son', x, 0, z, .34, .28, .34, '#8f3b2f', 20); lo.tru('vo', x, .3, z, .07, .05, .5, '#a08468', 10);
    for (let t = 0; t < 13; t++) { const y = .62 + t * .205, r = 1.02 * (1 - t / 13.6); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + t * .4, d = r * (.80 + q() * .28), k = q(); lo.hinh('tron', new T.CylinderGeometry(.004, .085 * (.6 + r * .5), d, 4, 1, true), S3.mt(x + Math.cos(a) * d * .5, y - d * .16, z + Math.sin(a) * d * .5, 0, -a, PI / 2 - .34 + PI), ['#2c4f36', '#345c3d', '#274630'][k * 3 | 0]); } }
    for (let i = 0; i < 64; i++) { const u = i / 64, y = .62 + u * 2.45, r = 1.0 * (1 - u * .93) + .03, a = u * 6.283 * 6.2; if (i % 3) lo.cau(sang, x + Math.cos(a) * r, y - r * .22, z + Math.sin(a) * r, .020, .024, .020, ['#ffd98a', '#f08a70', '#9fd0e8', '#b9e0a0'][i % 4]); else lo.cau('sat', x + Math.cos(a) * r, y - r * .24, z + Math.sin(a) * r, .055, .055, .055, ['#b03028', '#c9a03c', '#a8b4ba'][i % 9 / 3 | 0]); }
    lo.hinh(L.dem ? 'sang' : 'sat', new T.ExtrudeGeometry(saoGeo(.17), { depth: .04, bevelEnabled: false }), S3.mt(x, 3.30, z - .02), '#e8bf52');
    [[.62, .5, .34, '#a5372c'], [-.55, .62, .28, '#2f6f9e'], [.1, .86, .24, '#c9a03c']].forEach(([dx, dz, k, m]) => { lo.hop('vai', x + dx, 0, z + dz, k, k * .8, k, m); lo.hop('vai', x + dx, .001, z + dz, k * 1.01, k * .805, k * .16, '#efe4c4'); lo.hop('vai', x + dx, .001, z + dz, k * .16, k * .805, k * 1.01, '#efe4c4'); });
  }
  function dayDen(lo, a, b, n, vong, L) { const M = ['#ffd98a', '#f08a70', '#9fd0e8', '#b9e0a0']; let tr = null; for (let i = 0; i <= n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.abs(Math.sin(t * PI * 5)) * vong, a[2]]; if (tr) lo.thanh('tron', tr, p, .005, '#33402f', 3); lo.cau(L.dem ? 'sang' : 'son', p[0], p[1] - .05, p[2], .032, .042, .032, M[i % 4]); tr = p; } }
  function bongBay(lo, x, y, z) { [['#b8342a', 0, .5], ['#dfb03a', .26, .32], ['#3877a6', -.24, .28], ['#4b8a5c', .05, .05]].forEach(([m, dx, dy]) => { lo.cau('nhua2', x + dx, y + dy, z, .155, .19, .155, m); lo.thanh('tron', [x + dx, y + dy - .19, z], [x, y - .85, z], .004, '#cfc6b0', 3); }); }
  function bangRon(nhom, lo, x, y, z, w, chu, nen, mau) { const m = S3.bien(w, .52, chu, nen, mau, { co: .56, hai: true }); const g = new T.PlaneGeometry(w, .52, 24, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2; p.setY(i, p.getY(i) - (1 - u * u) * .07); p.setZ(i, Math.sin(u * 7) * .02); } g.computeVertexNormals(); m.geometry = g; m.position.set(x, y, z); m.castShadow = true; nhom.add(m); [-1, 1].forEach((s) => lo.thanh('tron', [x + s * w / 2, y + .2, z], [x + s * (w / 2 + .7), y + .5, z - .1], .008, '#5d5040', 4)); }
  function longDen(lo, x, y, z, L) { lo.thanh('tron', [x, y + .55, z], [x, y + .24, z], .006, '#4b3a2c', 4); const sang = L.dem ? 'sang' : 'tron', m = L.dem ? '#d8432a' : '#b02c20'; for (let i = 0; i < 12; i++) lo.hinh(sang, new T.SphereGeometry(1, 3, 10, i / 12 * 6.283, 6.283 / 12), new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(.20, .21, .20)), i % 2 ? m : L.dem ? '#e05a38' : '#bd3a2a'); [.2, -.23].forEach((d) => lo.tru('son', x, y + d, z, .085, .085, .04, '#c99b3a', 12)); for (let i = 0; i < 7; i++) lo.thanh('tron', [x + Math.cos(i) * .03, y - .23, z + Math.sin(i) * .03], [x + Math.cos(i) * .04, y - .48, z + Math.sin(i) * .04], .005, '#c7973a', 3); }
  /** Tối ở sân trường: dây đèn lồng giấy căng ngang sân, võng theo từng nhịp. Trả về chỗ treo đèn để rải vệt sáng xuống gạch. */
  function dayLongDen(lo, a, b, n, vong) {
    const M = ['#ffd27a', '#ffb45e', '#ffe0a0', '#f0784a'], d = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(PI * t) * vong, a[2] + (b[2] - a[2]) * t], cho = [];
    for (let i = 0; i < 18; i++) lo.thanh('tron', d(i / 18), d((i + 1) / 18), .009, '#2e2a30', 3);
    for (let i = 0; i < n; i++) { const p = d((i + .5) / n), to = i % 3 === 1 ? 1.2 : 1, y = p[1] - .24 * to, o = lo.ngan('sang'), dau = o.c.length; lo.hinh('sang', new T.SphereGeometry(1, 14, 10), S3.mt(p[0], y, p[2]).scale(new T.Vector3(.15 * to, .17 * to, .15 * to)), M[i % 4]); for (let j = dau; j < o.c.length; j += 3) { const h = Math.abs(o.p[j + 1] - y) / (.17 * to), k = 1.18 - .62 * h * h; o.c[j] *= k; o.c[j + 1] *= k * (1 - .30 * h); o.c[j + 2] *= k * (1 - .45 * h); } /* ruột sáng, hai đầu sẫm cam: ra khối tròn */ [.165, -.165].forEach((h) => lo.tru('son', p[0], y + h * to - .015, p[2], .06, .06, .03, '#7a3322', 8)); [-.06, .06].forEach((h) => lo.hinh('sang', new T.TorusGeometry((.148 - Math.abs(h) * .2) * to, .004, 4, 16), S3.mt(p[0], y + h * to, p[2], PI / 2), '#b8642c')); lo.thanh('tron', [p[0], y - .19 * to, p[2]], [p[0], y - .36 * to, p[2]], .008, '#c8452c', 4); cho.push([p[0], p[2]]); }
    return cho;
  }
  /** Dải đèn vàng dưới mái hiên buổi tối (uDen ở s3-nen.js): z giữa dải, bề rộng, độ cao, độ sáng. Ban ngày độ sáng bằng 0. */
  const vangHien = (L, z, rong, y, luc) => S3.chung.uDen.value.set(z, rong, y, L.dem ? luc : 0).clone();
  /** Vệt đèn trên mặt gạch: mọi vệt chung một hình, một lần vẽ, không thêm đèn thật nên máy yếu vẫn nhẹ. */
  function vetDen(ds) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(.7, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: '#ff9a45', transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), ds.length), x = new T.Matrix4(), q = new T.Quaternion(), mau = new T.Color(); ds.forEach(([a, z, rong, dai, k, y], i) => { m.setMatrixAt(i, x.compose(new T.Vector3(a, (y || 0) + .016, z), q, new T.Vector3(rong, 1, dai))); m.setColorAt(i, mau.setScalar(k)); }); m.frustumCulled = false; m.renderOrder = 1; return m;
  }
  S3.dayLongDen = dayLongDen; S3.vetDen = vetDen;
  function ongSao(lo, x, y, z, L, m) { const h = saoGeo(.30), t = L.dem ? 'sang' : 'tron'; lo.thanh('tron', [x, y + .55, z], [x, y + .30, z], .006, '#4b3a2c', 4); lo.hinh(t, new T.ExtrudeGeometry(h, { depth: .05, bevelEnabled: true, bevelThickness: .05, bevelSize: .0, bevelSegments: 1 }), S3.mt(x, y, z - .03), m); for (let i = 0; i < 5; i++) { const a = PI / 2 + i * 1.2566, b = a + 2 * 1.2566; lo.thanh('tron', [x + Math.cos(a) * .31, y + Math.sin(a) * .31, z + .08], [x + Math.cos(b) * .31, y + Math.sin(b) * .31, z + .08], .009, '#c9a05c', 4); } lo.hinh('tron', new T.TorusGeometry(.315, .011, 6, 36), S3.mt(x, y, z), '#c9a05c'); for (let i = 0; i < 24; i++) lo.hop('tron', x + Math.cos(i * .2618) * .345, y + Math.sin(i * .2618) * .345 - .02, z, .03, .04, .01, ['#d8432a', '#e3b53c', '#3f7f9a'][i % 3]); }
  function dayCo(lo, a, b, n, vong) { const M = ['#b92a20', '#e0b23a', '#2f6f9e', '#3d7a52'], d = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(PI * t) * vong, a[2] + (b[2] - a[2]) * t]; const h = new T.Shape(); h.moveTo(-.11, 0); h.lineTo(.11, 0); h.lineTo(0, -.26); h.closePath(); const g = new T.ShapeGeometry(h); for (let i = 0; i < n; i++) { const p = d(i / n), r = d((i + 1) / n), m = d((i + .5) / n); lo.thanh('tron', p, r, .005, '#5d5040', 4); lo.hinh('tron', g, S3.mt(m[0], m[1], m[2], .12, 0, Math.sin(i * 3) * .08), M[i % 4]); } }

  /** Toà nhà học 4 tầng sau dãy phòng (vào bằng cổng giữa, arena-toa-nha.js): tường trắng, dải kính, lam gỗ, thang máy kính. Chỉ là vỏ nhìn từ sân. */
  function nhaCao(lo, nhom, L) {
    const zT = -20, D = 9, C = 3.5, w = 34, K = L.dem ? '#e3bd76' : '#4f7488', X0 = -w / 2;
    lo.hop('tuong', 0, 0, zT - D / 2, w, C * 4 + .5, D, VOI);
    for (let t = 0; t < 4; t++) { const y = t * C; lo.hop('tuong', 0, y + C - .12, zT + .55, w + .6, .26, 1.3, '#ffffff'); lo.hop('sat', 0, y + C + .9, zT + 1.12, w + .4, .05, .05, '#4a545b'); for (let i = 0; i < 40; i++) lo.hop('sat', X0 + i * w / 39, y + C + .14, zT + 1.12, .03, .78, .03, '#6a757c');
      for (let k = 0; k < 10; k++) { const x = X0 + 1.9 + k * 3.36, sang = L.dem && (k * 7 + t * 3) % 5; if (Math.abs(x) < 2.6) continue; lo.hop(sang ? 'sang' : 'son', x, y + .75, zT + .03, 2.5, 1.95, .05, sang ? K : L.dem ? '#26333b' : K); lo.hop('sat', x, y + .75, zT + .07, .05, 1.95, .03, '#e9ecec'); lo.hop('sat', x, y + 2.1, zT + .07, 2.5, .05, .03, '#e9ecec'); } }
    [-1, 1].forEach((s) => { for (let i = 0; i < 9; i++) lo.hop('go', s * (w / 2 - 1.0) + (i - 4) * .2, .4, zT + 1.2, .07, C * 4 - .2, .1, i % 3 ? GO : '#9c6a40'); });
    lo.hop('kinh', 0, 0, zT + 1.0, 4.6, C * 4 + 1.6, 2, '#ffffff'); lo.hop('son', 0, 0, zT + .1, 4.4, C * 4 + 1.5, .08, L.dem ? '#7d8d97' : '#a9c3d0'); for (let i = 0; i <= 4; i++) lo.hop('sat', 0, i * C + (i === 4 ? 1.5 : 0), zT + 2.02, 4.7, .1, .06, '#33383d'); [-2.3, 0, 2.3].forEach((a) => lo.hop('sat', a, 0, zT + 2.02, .08, C * 4 + 1.6, .06, '#33383d')); lo.hop('sat', 1.15, C * 2 + .1, zT + 1.2, 1.7, 2.5, 1.2, '#dfe5e7'); lo.hop('sang', 1.15, C * 2 + 2.45, zT + 1.82, 1.3, .06, .02, '#fff3d6');
    lo.hop('tuong', 0, C * 4 + .5, zT - D / 2, w + .8, .3, D + 1, '#ffffff'); lo.hop('sat', 0, C * 4 + .8, zT + .1, w + .8, .1, .1, '#3d4247');
    const b = S3.bien(9, 1.1, 'TOÀ NHÀ HỌC 4 TẦNG', '#23699e', '#ffffff', { co: .56, px: 60 }); b.position.set(-8.4, C * 4 + 1.5, zT + .3); nhom.add(b); [-3.6, 3.6].forEach((a) => lo.hop('sat', -8.4 + a, C * 4 + .6, zT + .2, .08, 1.4, .08, '#3d4247'));
    for (let i = 0; i < 6; i++) lo.hop('son', 5 + i * 1.9, C * 4 + 1.0, zT - 1.5, 1.7, .05, 1.1, '#2c4a66', [-.4, 0, 0]);
  }
  /** Phía trước sân khi quay lại nhìn: tường rào, cổng, đường, dãy nhà. Nhóm riêng, chỉ vẽ lúc máy quay hướng ra cổng (s3-may.js). */
  function phiaCong(L) {
    const g = new T.Group(), lo = new S3.Lo(), Z1 = 11.4, KH = '#33383d'; g.visible = false;
    [-1, 1].forEach((s) => { lo.hop('tuong', s * 10.9, 0, Z1, 15.4, .8, .24, VOI); lo.hop('tuong', s * 10.9, .8, Z1, 15.5, .07, .34, '#a9a69f'); for (let i = 0; i < 52; i++) lo.hop('sat', s * (3.4 + i * .295), .87, Z1, .035, .95, .035, KH); lo.hop('sat', s * 10.9, 1.74, Z1, 15.3, .05, .05, KH); lo.hop('tuong', s * 2.75, 0, Z1, .7, 3.5, .7, '#fbfaf6'); lo.hop('go', s * 2.75, .5, Z1 - .36, .34, 2.5, .03, GO); for (let i = 0; i < 9; i++) lo.hop('sat', s * (.24 + i * .26), .1, Z1 + .1, .035, 1.9, .035, KH); lo.hop('sat', s * 1.25, 1.95, Z1 + .1, 2.4, .05, .05, KH); });
    lo.hop('tuong', 0, 3.5, Z1, 7.4, .5, 1.1, '#fbfaf6'); const b = S3.bien(4.6, .4, 'HẸN GẶP LẠI CÁC EM', '#23699e', '#ffffff', { co: .56 }); b.rotation.y = PI; b.position.set(0, 3.75, Z1 - .57); g.add(b);
    lo.tam('nhua', [-60, .012, 21], [120, 0, 0], [0, 0, -7], '#8b8f92', 1, 1); for (let i = 0; i < 16; i++) lo.hop('son', -30 + i * 4, .02, 17.5, 1.8, .004, .12, '#f4f1e6'); lo.hop('san', 0, 0, 22, 120, .14, 2, '#d8d4cb');
    lo.g = S3.mt(0, 0, 0, 0, PI, 0); const xa = new T.Group(); xa.rotation.y = PI; g.add(xa); phoXa(lo, xa, L, -27, { n: 12, r: 40, hat: 17 }); lo.g = new T.Matrix4(); lo.xong(g, { khongBong: true }); return g;
  }
  // ══ SÂN TRONG ══
  S3.canhSan = function (o) {
    const can0 = []; // vật thêm ở sân không đi xuyên qua được
    const nhom = new T.Group(), lo = new S3.Lo(), L = o.L, c0 = o.canh || {}, c = DIP[c0.sk] ? Object.assign({}, c0, { dip: c0.sk }) : c0, mua = c.mua || 'he'; S3.boLa();
    const d = dayLop(lo, nhom, o, -2.4), HI = d.HI, CG = [[X(284), .62], [X(1046), .62]];
    lo.tam('san', [-30, 0, 34], [60, 0, 0], [0, 0, -34.25], '#ffffff', 40, 24, (s, t, v) => 1 - .30 * Math.exp(-Math.max(0, v.z) * 2.4)); lo.tam('co', [-60, -.03, 60], [120, 0, 0], [0, 0, -130], '#ffffff', 8, 8);
    // tường rào hai bên sân, cây và nhà phía sau
    [-1, 1].forEach((s) => { const x = s * 18.6; lo.hop('tuong', x, 0, 8, .22, 1.9, 26, VOI); lo.hop('tuong', x, 1.9, 8, .34, .09, 26, '#b7a07a'); for (let i = 0; i < 8; i++) lo.hop('tuong', x, 0, -4 + i * 3.4, .36, 2.1, .36, VOI2); S3.bui(x + s * 2.3, 2.0, 2, 1.9, 46, 41 + s); S3.bui(x + s * 3, 2.4, 7, 2.3, 50, 45 + s); S3.bui(x + s * 2.4, 1.7, 12, 1.8, 40, 49 + s); });
    S3.cau(lo, -19.8, -6, 6.4, 5); S3.cau(lo, 20.2, -5, 6.9, 6); S3.cau(lo, -21.5, 4, 6.1, 7); S3.cau(lo, 21.4, 3, 6.6, 8);
    // vườn sau nhìn qua lối thông: chuối, giếng, cau; sau mái là tre và cau cao
    // G7: khu sau có hai phòng mới; chuối, giếng dời ra hai bên, lối lát gạch nối lối thông với hai cửa; tường sau dãy phòng (nhìn từ vườn)
    S3.chuoi(lo, -7.2, -10.6, 3, 1.05); S3.chuoi(lo, -6.7, -13.3, 4, 1.2); S3.chuoi(lo, 7.1, -11.4, 5, 1); lo.tru('tuong', 7.3, 0, -8.7, .55, .55, .62, '#b9ae98', 22); lo.tru('son', 7.3, .60, -8.7, .42, .42, .03, '#26302e', 20);
    lo.tam('gach', [-5.9, .008, -7.8], [11.8, 0, 0], [0, 0, -3.2], '#e4e1da', 8, 3, () => .86); [-5.0, 5.0].forEach((x, k) => { lo.hop('tuong', x, 0, -9.4, 1.2, .42, .7, '#d8d4cb'); S3.bui(x, .9, -9.4, .62, 22, 95 + k); }); /* sân sau: hai bồn cây thấp ở hai đầu */ [-16.8, 1.62].forEach((a) => lo.hop('tuong', a + (15.18) / 2, 0, -7.9, 15.18, 3.24, .2, VOI));
    ['mang', 'dt'].forEach((id) => phongSau(lo, nhom, id, L, !!(o.mo && o.mo[id]))); lo.tam('san', [-6, .004, -7.8], [12, 0, 0], [0, 0, -8.6], '#b7a58a', 1, 1);
    [[-13.5, 7.6, 21], [-8.6, 8.4, 22], [-8.0, 7.9, 23], [8.4, 8.6, 24], [9.4, 7.7, 25], [14.2, 8.5, 26]].forEach(([x, h, s]) => S3.cau(lo, x, -11 - (s % 3), h, s)); S3.tre(lo, -11, -12.5, 9, 7.8, 31); S3.tre(lo, 7.2, -13, 9, 8.2, 32); S3.tre(lo, 17, -12, 8, 7.6, 33);
    phoXa(lo, nhom, L, -30, { n: 14, r: 48, hat: 5, ho: 20 }); nhaCao(lo, nhom, L);
    // bàng, phượng trong bồn gạch
    CG.forEach(([x, z], k) => { lo.hinh('tuong', new T.CylinderGeometry(.92, .95, .42, 30, 1, true), S3.mt(x, .21, z), '#b98a68'); lo.hinh('hien', new T.TorusGeometry(.90, .075, 8, 32), S3.mt(x, .42, z, PI / 2), '#ffcdb0'); lo.tru('co', x, .32, z, .86, .86, .02, '#8a6a4a', 24); S3.cayTo(nhom, lo, x, z, { kieu: k ? 'phuong' : 'bang', mua, cao: k ? 7.6 : 7.9, rong: k ? 3.9 : 3.3, hat: k ? 12 : 4, than: .22, day: mua === 'dong' && !k ? .62 : 1 }); });
    // cột cờ inox trên bệ, dây kéo cờ
    const zc = .42; lo.hop('san', 0, 0, zc, 1.5, .16, 1.1, '#efe7d8'); lo.hop('san', 0, .16, zc, 1.0, .16, .74, '#efe7d8'); lo.hop('tuong', 0, .32, zc, .36, .30, .36, '#d8cbb0'); lo.tru('sat', 0, .6, zc, .052, .032, 7.6, '#c9ced1', 14); lo.cau('sat', 0, 8.24, zc, .075, .075, .075, '#d8b24a'); lo.thanh('tron', [.07, .9, zc + .03], [.06, 8.1, zc + .03], .006, '#e6e2d6', 4);
    const co = laCo(1.95, 1.3); co.position.set(1.02, 7.35, zc); nhom.add(co);
    // trống trường trên giá
    const xt = X(744), zt = -1.05, tr = new T.Group(), lt = new S3.Lo(); lt.hinh('son', (() => { const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push(new T.Vector2(.36 + .095 * Math.sin(PI * t), (t - .5) * .84)); } return new T.LatheGeometry(p, 34); })(), S3.mt(0, 0, 0, PI / 2), '#8f2d20'); [-1, 1].forEach((s) => { lt.hinh('son', new T.CylinderGeometry(.35, .35, .015, 34), S3.mt(0, 0, s * .425, PI / 2), '#dccaa0'); lt.hinh('sat', new T.TorusGeometry(.366, .018, 6, 36), S3.mt(0, 0, s * .39), '#b58a3a'); for (let i = 0; i < 24; i++) lt.cau('sat', Math.cos(i * .2618) * .372, Math.sin(i * .2618) * .372, s * .36, .014, .014, .014, '#d8b45c'); }); lt.xong(tr); tr.position.set(xt, d.S + .98, zt); nhom.add(tr);
    [-1, 1].forEach((s) => [-1, 1].forEach((k) => lo.thanh('go', [xt + s * .46, d.S, zt + k * .30], [xt + s * .30, d.S + .78, zt + k * .18], .030, '#8a5f42', 8))); lo.hop('go', xt, d.S + .40, zt + .24, .86, .05, .05, '#8a5f42'); lo.hop('go', xt, d.S + .40, zt - .24, .86, .05, .05, '#8a5f42'); lo.thanh('go', [xt + .42, d.S + .56, zt + .36], [xt - .02, d.S + .60, zt + .40], .018, '#b08558', 8);
    if (!DIP[c.dip]) { const b = S3.tamVe(1.15, .82, (g, W, H) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, W, H); g.fillStyle = '#9a2c22'; g.fillRect(0, 0, W, H * .30); g.fillStyle = '#f3cb5e'; g.textAlign = 'center'; g.font = `700 ${H * .105}px Arial`; g.fillText('5 ĐIỀU BÁC HỒ DẠY', W / 2, H * .13); g.font = `700 ${H * .095}px Arial`; g.fillText('THIẾU NIÊN, NHI ĐỒNG', W / 2, H * .25); g.fillStyle = '#4a3222'; g.textAlign = 'left'; g.font = `600 ${H * .074}px Arial`; ['1. Yêu Tổ quốc, yêu đồng bào', '2. Học tập tốt, lao động tốt', '3. Đoàn kết tốt, kỷ luật tốt', '4. Giữ gìn vệ sinh thật tốt', '5. Khiêm tốn, thật thà, dũng cảm'].forEach((t, i) => g.fillText(t, W * .06, H * (.42 + i * .122))); }, { px: 260 }); b.position.set(X(722) + .35, 1.95, -2.36); nhom.add(b); lo.hop('go', X(722) + .35, 1.52, -2.385, 1.22, .88, .03, '#7d5a3a'); }
    // 12/2026: Phòng thay đồ (Tủ đồ dời từ cổng vào trong sân), sát tường giữa lối thông và Thư viện
    phongThay(lo, nhom, X(803), d.S, -1.95);
    // bảng tin
    const xb = X(548), zb = -.02; [-1, 1].forEach((s) => lo.hop('sat', xb + s * .98, 0, zb, .07, 2.02, .07, '#33383d')); lo.hop('go', xb, .78, zb, 2.0, 1.08, .06, GO); lo.hop('sat', xb, 2.0, zb + .05, 2.4, .06, .62, '#33383d'); lo.hop('son', xb, 1.995, zb + .05, 2.3, .01, .52, '#f2efe6'); /* mái che phẳng thép mảnh */
    const bt = S3.tamVe(1.84, .94, (g, W, H) => { const q = S3.ngau(4); g.fillStyle = '#2d5544'; g.fillRect(0, 0, W, H); g.fillStyle = '#9a2c22'; g.fillRect(0, 0, W, H * .2); g.fillStyle = '#f6e7bd'; g.font = `700 ${H * .145}px Arial`; g.textAlign = 'center'; g.fillText('BẢNG TIN', W / 2, H * .155); const to = (x, y, w, h, m, a) => { g.save(); g.translate(x * W, y * H); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(3, 4, w * W, h * H); g.fillStyle = m; g.fillRect(0, 0, w * W, h * H); g.fillStyle = '#5b5348'; for (let i = 0; i < 6; i++) g.fillRect(w * W * .1, h * H * (.2 + i * .12), w * W * (.5 + q() * .3), 2.5); g.fillStyle = '#b3342a'; g.beginPath(); g.arc(w * W / 2, 6, 4, 0, 7); g.fill(); g.restore(); }; to(.05, .28, .20, .58, '#efe8d6', -.03); to(.29, .26, .20, .40, '#e6cf8a', .03); to(.53, .28, .19, .55, '#dfe7e8', -.02); to(.76, .26, .19, .36, '#e6b9a2', .04); to(.30, .70, .18, .22, '#f2ecdc', -.04); to(.76, .66, .18, .26, '#efe8d6', -.02); }, { px: 240 }); bt.position.set(xb, 1.33, zb + .034); nhom.add(bt);
    // sân chơi: ô ăn quan, lò cò vẽ phấn, sỏi
    nhom.add(namDat(phan(2.5, 1.0, (g, W, H) => { g.strokeStyle = '#efe9da'; g.lineWidth = 3.4; g.globalAlpha = .8; const a = W * .2, b = W * .8, y1 = H * .15, y2 = H * .85; g.strokeRect(a, y1, b - a, y2 - y1); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(a + (b - a) * i / 5, y1); g.lineTo(a + (b - a) * i / 5, y2); g.stroke(); } g.beginPath(); g.moveTo(a, H / 2); g.lineTo(b, H / 2); g.stroke(); g.beginPath(); g.arc(a, H / 2, (y2 - y1) / 2, PI / 2, PI * 1.5); g.stroke(); g.beginPath(); g.arc(b, H / 2, (y2 - y1) / 2, -PI / 2, PI / 2); g.stroke(); }), X(472), Z(404)));
    { const q = S3.ngau(6); for (let i = 0; i < 46; i++) lo.cau('son', X(472) - .62 + (i % 5) * .30 + (q() - .5) * .18, .012, Z(404) + (i % 2 ? .18 : -.18) + (q() - .5) * .2, .018 + q() * .012, .012, .016 + q() * .01, ['#7a756b', '#a39c8e', '#5f5b54'][i % 3]); }
    nhom.add(namDat(phan(1.1, 3.0, (g, W, H) => { g.strokeStyle = '#efe9da'; g.lineWidth = 3.2; g.globalAlpha = .72; g.fillStyle = '#efe9da'; g.font = `${W * .22}px Arial`; g.textAlign = 'center'; const h = H / 7.2, o2 = (x, y, w, n) => { g.strokeRect(x, y, w, h); g.fillText(n, x + w / 2, y + h * .68); }; o2(W * .28, H - h - 4, W * .44, 1); o2(W * .28, H - h * 2 - 4, W * .44, 2); o2(W * .06, H - h * 3 - 4, W * .44, 3); o2(W * .50, H - h * 3 - 4, W * .44, 4); o2(W * .28, H - h * 4 - 4, W * .44, 5); o2(W * .06, H - h * 5 - 4, W * .44, 6); o2(W * .50, H - h * 5 - 4, W * .44, 7); g.beginPath(); g.arc(W / 2, H - h * 5 - 6, W * .40, PI, 0); g.stroke(); }), X(772), Z(372)));
    { const q = S3.ngau(15); for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; S3.co(s * (2.6 + q() * 14), .02 + q() * .10, 60 + i, .6 + q() * .7); } for (let i = 0; i < 16; i++) S3.co((i % 2 ? 18.3 : -18.3) + (q() - .5) * .4, q() * 12, 120 + i, 1.1); CG.forEach(([x, z], k) => { for (let i = 0; i < 9; i++) S3.co(x + Math.cos(i * .7) * .62, z + Math.sin(i * .7) * .6, 160 + i + k * 10, .5); }); }
    // góc cầu lông của Nam và Bống: vạch sơn, lưới thấp căng giữa (đấu cầu lông thì sang sân thật, s3-cau.js)
    if (!o.khongLuoi) {
      const xc = X(1014), z0 = Z(370), z1 = Z(402), w = 2.5;
      nhom.add(namDat(phan(w * 2, z1 - z0, (g, W, H) => { g.fillStyle = 'rgba(47,122,96,.82)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f4f1e6'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16); g.beginPath(); [.3, .7].forEach((t) => { g.moveTo(W * t, 8); g.lineTo(W * t, H - 8); }); g.moveTo(8, H / 2); g.lineTo(W * .3, H / 2); g.moveTo(W * .7, H / 2); g.lineTo(W - 8, H / 2); g.stroke(); }), xc, (z0 + z1) / 2));
      const cao = 1.12; [z0 - .06, z1 + .06].forEach((z) => { lo.tru('sat', xc, 0, z, .028, .022, cao + .02, '#e6e9e8', 10); lo.hop('son', xc, 0, z, .30, .05, .30, '#2d4a63'); });
      lo.thanh('son', [xc, cao, z0 - .06], [xc, cao, z1 + .06], .022, '#f6f5ef', 6); for (let i = 1; i < 6; i++) lo.thanh('tron', [xc, cao - i * .09, z0 - .06], [xc, cao - i * .09, z1 + .06], .006, '#2a3136', 4); for (let i = 1; i < 26; i++) { const z = z0 + (z1 - z0) * i / 26; lo.thanh('tron', [xc, cao, z], [xc, cao - .45, z], .006, '#2a3136', 4); }
    }
    // góc bóng rổ của Bống, góc nhảy dây của Vy (vào chơi thì sang sân thật, s3-the-thao.js)
    if (!o.khongLuoi) {
      const xr = X(1262), zr = Z(366); nhom.add(namDat(phan(3.6, 2.9, (g, W, H) => { g.fillStyle = 'rgba(59,111,140,.80)'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(184,104,58,.9)'; g.fillRect(W * .58, H * .3, W * .42, H * .4); g.strokeStyle = '#f4f1e6'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12); g.strokeRect(W * .58, H * .3, W * .42, H * .4); g.beginPath(); g.arc(W * .86, H / 2, H * .44, PI * .62, PI * 1.38); g.stroke(); }), xr - 1.95, zr));
      lo.hop('son', xr, 0, zr, .7, .16, .8, '#3a5a70'); lo.tru('son', xr, .16, zr, .06, .05, 2.1, '#2d6478', 12); lo.thanh('son', [xr, 2.2, zr], [xr - .5, 2.35, zr], .045, '#2d6478', 8); lo.bo('son', xr - .52, 1.98, zr, .05, .78, 1.05, '#f5f3ec', .02);
      [[1.98, .05], [2.71, .05]].forEach(([y, h]) => lo.hop('son', xr - .55, y, zr, .012, h, 1.05, '#2b5d8a')); [-1, 1].forEach((s) => { lo.hop('son', xr - .55, 1.98, zr + s * .5, .012, .78, .05, '#2b5d8a'); lo.hop('son', xr - .552, 2.16, zr + s * .19, .012, .30, .03, '#d2692c'); }); [2.16, 2.44].forEach((y) => lo.hop('son', xr - .552, y, zr, .012, .03, .40, '#d2692c'));
      lo.hinh('son', new T.TorusGeometry(.21, .013, 8, 30), S3.mt(xr - .79, 2.12, zr, PI / 2), '#e0602a'); for (let i = 0; i < 12; i++) { const a = i * PI / 6, b = a + PI / 6; [[a, b], [b, a]].forEach(([p, q]) => lo.thanh('tron', [xr - .79 + Math.cos(p) * .21, 2.11, zr + Math.sin(p) * .21], [xr - .79 + Math.cos(q) * .13, 1.78, zr + Math.sin(q) * .13], .005, '#f6f6f0', 3)); }
      lo.cau('son', xr - 2.5, .115, zr + .7, .115, .115, .115, '#d06a2a'); can0.push([xr, zr, .55]);
      const xd = X(270), zd2 = Z(374), a = [xd, .82, zd2], b = [X(342) - .22, .74, zd2 + .10]; lo.tru('go', xd, 0, zd2, .05, .045, 1.05, '#a9805a', 10); lo.cau('go', xd, 1.06, zd2, .06, .05, .06, '#8a6438'); can0.push([xd, zd2, .22]);
      let p0 = a; for (let i = 1; i <= 16; i++) { const t = i / 16, p = [a[0] + (b[0] - a[0]) * t, Math.max(.02, a[1] + (b[1] - a[1]) * t - Math.sin(PI * t) * .76), a[2] + (b[2] - a[2]) * t + Math.sin(PI * t) * .10]; lo.thanh('tron', p0, p, .012, '#d8562c', 6); p0 = p; }
    }
    // 12/2026: sân bóng mini và đường chạy vượt rào chuyển từ ngoài cổng vào trong sân (vào chơi thì sang sân thật, s3-the-thao.js)
    if (!o.khongLuoi) {
      const x = X(150), z = Z(350), w = 1.2, h = 1.05, m = '#f7f6f0'; [-1, 1].forEach((s) => { lo.tru('son', x + s * w, 0, z, .032, .032, h, m, 10); lo.thanh('sat', [x + s * w, h, z], [x + s * w, .02, z - .6], .014, '#dfe3e4', 6); lo.thanh('sat', [x + s * w, .02, z], [x + s * w, .02, z - .6], .014, '#dfe3e4', 6); }); lo.thanh('son', [x - w, h, z], [x + w, h, z], .032, m, 10); lo.thanh('sat', [x - w, .02, z - .6], [x + w, .02, z - .6], .014, '#dfe3e4', 6);
      for (let i = 1; i < 16; i++) { const a = x - w + i * w / 8; lo.thanh('tron', [a, h, z], [a, .02, z - .6], .005, '#eef0ec', 3); } for (let i = 1; i < 8; i++) { const t = i / 8; lo.thanh('tron', [x - w, h * (1 - t), z - .6 * t], [x + w, h * (1 - t), z - .6 * t], .005, '#eef0ec', 3); }
      nhom.add(namDat(phan(3.2, 1.6, (g, W, H) => { g.strokeStyle = '#efe9da'; g.lineWidth = 4; g.globalAlpha = .75; g.strokeRect(W * .06, 4, W * .88, H * .62); g.beginPath(); g.arc(W / 2, H * .82, 3, 0, 7); g.stroke(); }), x, z + .78));
      lo.cau('son', x + .55, .11, z + 1.0, .11, .11, .11, '#f0efe8'); for (let i = 0; i < 5; i++) lo.cau('son', x + .55 + Math.cos(i * 1.257 + .5) * .062, .155 + Math.sin(i * 1.257 + .5) * .045, z + 1.066, .024, .024, .014, '#2a2e34');
      can0.push([x - w, z - .2, .3], [x, z - .3, .6], [x + w, z - .2, .3]);
      const xc = X(858), za = Z(338), zb = Z(404); [-1.15, 0, 1.15].forEach((d) => lo.hop('son', xc + d, .012, (za + zb) / 2, .05, .006, zb - za, '#f4f1e6')); lo.hop('son', xc, .012, zb, 2.4, .006, .07, '#f4f1e6');
      [Z(356), Z(382)].forEach((z) => [-.575, .575].forEach((d) => { const x = xc + d; [-1, 1].forEach((s) => { lo.hop('son', x + s * .45, 0, z, .05, .44, .05, '#e9e6da'); lo.hop('son', x + s * .45, 0, z + .12, .06, .04, .36, '#e9e6da'); }); for (let i = 0; i < 5; i++) lo.hop('son', x - .36 + i * .18, .33, z, .18, .13, .035, i % 2 ? '#f6f4ea' : '#2f6f9e'); can0.push([x, z, .4]); }));
    }
    // dịp lễ
    const hien = [240, 468, 812, 1040].map(X), zd = HI + .12;
    if (c.dip === 'tet') { hien.forEach((x) => longDen(lo, x, 2.30, zd, L)); S3.chauCay(lo, X(566), 0, HI + .95, 71, 'hoadao', nhom); S3.chauCay(lo, X(716) + .25, 0, HI + .95, 72, 'hoamai', nhom); }
    else if (c.dip === 'trungthu') hien.forEach((x, k) => ongSao(lo, x, 2.30, zd, L, ['#c22d20', '#dba92e'][k % 2])); else if (c.dip === 'khaigiang') { dayCo(lo, [-16.5, 2.9, HI + .55], [-2.8, 2.9, HI + .55], 42, .5); dayCo(lo, [2.8, 2.9, HI + .55], [16.5, 2.9, HI + .55], 42, .5); } else if (c.dip === 'nhagiao') { S3.chauCay(lo, X(566), 0, HI + .95, 71, 'hoadao', nhom); S3.chauCay(lo, X(716) + .25, 0, HI + .95, 72, 'hoamai', nhom); }
    if (/^(quockhanh|thongnhat|bacho|doan)$/.test(c.dip)) coHien(nhom, lo, HI + .3);
    else if (/^(tetduong|thieunhi)$/.test(c.dip)) { dayCo(lo, [-16.5, 2.9, HI + .55], [-2.8, 2.9, HI + .55], 42, .5); dayCo(lo, [2.8, 2.9, HI + .55], [16.5, 2.9, HI + .55], 42, .5); }
    else if (/^phunu/.test(c.dip)) { S3.chauCay(lo, X(566), 0, HI + .95, 71, 'hoadao', nhom); S3.chauCay(lo, X(716) + .25, 0, HI + .95, 72, 'hoamai', nhom); }
    else if (c.dip === 'giangsinh') { dayDen(lo, [-16.6, 2.95, HI + .5], [-2.7, 2.95, HI + .5], 60, .22, L); dayDen(lo, [2.7, 2.95, HI + .5], [16.6, 2.95, HI + .5], 60, .22, L); lo.tai(X(1000), 0, 1.5, 0, .70); cayThong(lo, 0, 0, L); lo.tai(); }
    if (/^(thieunhi|khaigiang)$/.test(c.dip)) [X(258), X(1022)].forEach((x) => bongBay(lo, x + .3, 2.3, HI + .9));
    if (DIP[c.dip]) bangRon(nhom, lo, 0, 2.62, HI + .34, DIP[c.dip][0].length > 24 ? 5.4 : 4.5, ...DIP[c.dip]);
    if (L.dem) { /* dây đèn: hàng trên căng giữa hai cây, hàng dưới sát mái hiên */
      const cho = [[[-9.6, 4.7, 1.5], [0, 5.3, 1.1], 9, .95], [[0, 5.3, 1.1], [9.6, 4.7, 1.5], 9, .95], [[-16.6, 3.5, 2.6], [-9.6, 4.7, 1.5], 6, .6], [[9.6, 4.7, 1.5], [16.6, 3.5, 2.6], 6, .6]].flatMap((x) => dayLongDen(lo, ...x));
      nhom.add(vetDen(cho.filter((x, i) => i % 2 === 0).map(([x, z], i) => [x, z + .9 + (i % 3) * .5, 4.0, 3.0, .12]).concat(Object.keys(PX).map((id) => [X(PX[id]), HI + 1.1, 5.6, 3.4, .24]))));
    }
    if (L.dem) { Object.keys(PX).forEach((id) => { lo.cau('sang', X(PX[id]), 2.72, -1.2, .07, .07, .07, '#ffe2a8'); }); }
    laRung(nhom, CG.map((g) => [g[0], g[1]]), mua, 11);
    const can = CG.map(([x, z]) => [x, z, 1.02]).concat([[0, zc, .80], [xb, zb, .42]], can0);
    (o.xay || []).forEach((id) => dungXay(id, lo, nhom, L, can, HI, d.S));
    lo.xong(nhom); S3.xongLa(nhom, mua);
    const nam = phiaCong(L); nhom.add(nam);
    return { nhom, nam, co: [co], vang: vangHien(L, -1.3, 1.9, 1.5, .62), trong: tr, can, caoNen: (z) => (z < HI - .02 ? d.S : 0), HI };
  };

  // ── Năm công trình em góp xu xây ──
  function dungXay(id, lo, nhom, L, can, HI, S) {
    if (id === 'hoa') { const x = X(284), z = .62, q = S3.ngau(8); for (let i = 0; i < 90; i++) { const a = q() * 6.283, r = .34 + q() * .50, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = .44 + q() * .14; lo.thanh('tron', [px, .33, pz], [px + (q() - .5) * .03, h, pz], .004, '#62803c', 3); const m = ['#c9506c', '#e0aa34', '#efe9dc', '#b9382a', '#a65aa0'][i % 5]; for (let k = 0; k < 5; k++) lo.cau('tron', px + Math.cos(k * 1.257) * .024, h, pz + Math.sin(k * 1.257) * .024, .020, .008, .020, m); lo.cau('tron', px, h + .008, pz, .012, .009, .012, '#d9a52c'); } for (let i = 0; i < 16; i++) S3.bui(x + Math.cos(i * .39) * .62, .42, z + Math.sin(i * .39) * .62, .13, 3, 300 + i); }
    if (id === 'chau') [52, 246, 276, 476, 808, 838, 1004, 1236].forEach((x, i) => S3.chauCay(lo, X(x), S, HI - .55, 210 + i));
    if (id === 'ghe') { const x = X(1136), z = 1.28; [-1, 1].forEach((s) => lo.hop('san', x + s * .52, 0, z, .14, .40, .36, '#d8d2c4')); lo.hop('san', x, .40, z, 1.5, .075, .44, '#f2ecdf'); lo.hop('san', x, .50, z - .20, 1.5, .42, .07, '#f2ecdf', [-.10, 0, 0]); can.push([x - .4, z, .38], [x + .4, z, .38]); }
    if (id === 'cay') { const x = X(800), z = .30; lo.hinh('tuong', new T.CylinderGeometry(.55, .58, .22, 24, 1, true), S3.mt(x, .11, z), '#b98a68'); lo.tru('co', x, .16, z, .52, .52, .02, '#8a6a4a', 20); S3.cayTo(nhom, lo, x, z, { kieu: 'bang', cao: 2.7, rong: .95, hat: 17, than: .045, day: .50, la: .50, mua: 'xuan' }); [-1, 1].forEach((s) => lo.thanh('tron', [x + s * .24, .1, z], [x + s * .16, 1.35, z], .020, '#b59a5c', 6)); lo.thanh('tron', [x - .2, 1.1, z], [x + .2, 1.1, z], .014, '#b59a5c', 5); can.push([x, z, .60]); }
    if (id === 'den') [X(490), X(772)].forEach((x) => { const z = .12; lo.tru('sat', x, 0, z, .11, .09, .35, '#3b4448', 14); lo.tru('sat', x, .3, z, .048, .036, 3.5, '#3b4448', 12); lo.hop('sat', x, 3.78, z, .34, .05, .34, '#3b4448'); lo.hinh(L.dem ? 'sang' : 'son', new T.CylinderGeometry(.16, .11, .34, 8), S3.mt(x, 3.98, z), L.dem ? '#ffe0a0' : '#e6dfca'); lo.hinh('sat', new T.CylinderGeometry(.02, .23, .16, 8), S3.mt(x, 4.23, z), '#3b4448'); can.push([x, z, .2]); }); if (id === 'den' && L.dem) nhom.add(vetDen([X(490), X(772)].map((x) => [x, 1.1, 7, 5.2, .5])));
  }

  // ══ CỔNG TRƯỜNG ══
  S3.canhCong = function (o) {
    const nhom = new T.Group(), lo = new S3.Lo(), L = o.L, c = o.canh || {}, mua = c.mua || 'he', zT = -1.5; S3.boLa();
    const d = dayLop(lo, nhom, Object.assign({}, o, { mo: { lop: 1, tin: 1, tv: 1, tt: 1 } }), -19.5, true);
    lo.tam('san', [-22, 0, zT], [44, 0, 0], [0, 0, -17.6], '#ffffff', 10, 8); lo.tam('via', [-34, .002, 26], [68, 0, 0], [0, 0, -27.6], '#ffffff', 34, 20, (s, t, v) => 1 - .30 * Math.exp(-Math.max(0, v.z - zT) * 2) * (Math.abs(v.x) > 3 ? 1 : 0));
    lo.tam('co', [-70, -.04, 60], [140, 0, 0], [0, 0, -140], '#ffffff', 6, 6);
    { const g = new T.Shape(); g.moveTo(-2.75, 1.5); g.lineTo(2.75, 1.5); g.lineTo(5.4, -26); g.lineTo(-5.4, -26); g.closePath(); lo.hinh('nhua', new T.ShapeGeometry(g, 1), S3.mt(0, .012, 0, -PI / 2), '#ffffff'); [-1, 1].forEach((s) => lo.hinh('san', new T.BoxGeometry(.16, .09, 27.6), S3.mt(s * 4.08, .035, 12.25, 0, s * .0961), '#efe8da')); for (let i = 0; i < 9; i++) lo.hop('san', 0, .013, .6 + i * 2.1, .12, .004, 1.1, '#f4efe2'); }
    // tường rào có hoa bê tông, trụ
    [[-34, -3.0], [3.0, 34]].forEach(([a, b]) => { lo.tam('tuong', [a, 0, zT], [b - a, 0, 0], [0, 2.05, 0], VOI, 30, 7, toiTuong(0)); lo.tam('tuong', [a, 0, zT + .015], [b - a, 0, 0], [0, .55, 0], CHAN, 30, 3, toiTuong(0)); lo.hop('tuong', (a + b) / 2, 2.05, zT - .08, b - a, .10, .34, VOI2); lo.hop('tuong', (a + b) / 2, .55, zT + .02, b - a, .05, .05, '#2b2f33'); });
    [-25, -18.5, -10.3, 12.9, 19.5, 26].forEach((x) => { lo.hop('tuong', x, 0, zT, .46, 2.35, .46, VOI2); lo.hop('sat', x, 2.35, zT, .52, .06, .52, '#3d4247'); });
    // trụ cổng, mái ngói, biển tên trường
    [-1, 1].forEach((s) => { lo.hop('tuong', s * 3.3, 0, zT, .78, 3.65, .78, VOI2, null, (x, y) => 1 - .2 * Math.max(0, -y)); lo.hop('tuong', s * 3.3, 0, zT, .92, .55, .92, CHAN); lo.hop('go', s * 3.3, 1.1, zT + .395, .42, 2.3, .03, GO); }); lo.hop('tuong', 0, 3.50, zT, 7.6, .62, .50, VOI2); lo.hop('sat', 0, 4.12, zT, 9.0, .10, 2.0, '#3d4247'); lo.hop('son', 0, 4.115, zT, 8.8, .01, 1.8, GO); /* mái che cổng phẳng, mặt dưới ốp gỗ */
    const b = S3.bien(6.2, .62, 'TRƯỜNG TIỂU HỌC', '#27567f', '#f5e6bb', { co: .62, bong: true }); b.position.set(0, 3.80, zT + .34); nhom.add(b); lo.hop('son', 0, 3.47, zT + .30, 6.3, .68, .05, '#2a3a48');
    /* G6: điểm đưa đón trước cổng (kiểu sân trước trường hiện đại): mái sảnh phẳng trắng, trần gỗ nan, đèn âm trần (sáng lên buổi tối), vòng quay đầu sơn trên đường */
    lo.hop('tuong', 0, 2.92, zT + 1.45, 5.6, .16, 2.6, '#f4f2ee'); lo.hop('go', 0, 2.895, zT + 1.45, 5.4, .025, 2.4, GO);
    [-2.45, 2.45].forEach((x) => lo.hop('sat', x, 0, zT + 2.6, .1, 2.92, .1, '#3d4247'));
    [-1.8, 0, 1.8].forEach((x) => [zT + .85, zT + 2.05].forEach((z) => lo.tru(L.dem ? 'sang' : 'tuong', x, 2.875, z, .1, .1, .02, L.dem ? '#fff1cf' : '#f3efe6', 14)));
    for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; lo.hinh('son', new T.BoxGeometry(.42, .01, .09), S3.mt(Math.cos(a) * 2.5, .018, 7 + Math.sin(a) * 2.5, 0, -a + PI / 2), '#e9c14a'); }
    { const bd = S3.bien(2.3, .44, 'ĐIỂM ĐÓN TRẢ HỌC SINH', '#27567f', '#ffffff', { co: .34 }); bd.position.set(4.3, 2.05, 1.2); nhom.add(bd); lo.tru('sat', 4.3, 0, 1.18, .035, .035, 1.85, '#3d4247', 8); }
    if (L.dem) { /* dây đèn hai bên cổng, cùng kiểu đèn trong sân */
      const cho = [[[-3.5, 3.9, zT + .5], [-14, 3.5, zT + .7], 8, .7], [[3.5, 3.9, zT + .5], [X(868), 4.6, -.6], 3, .3], [[X(868), 4.6, -.6], [17, 3.6, zT + .7], 8, .7]].flatMap((x) => dayLongDen(lo, ...x)); nhom.add(vetDen(cho.filter((x, i) => i % 2 === 0).map(([x]) => [x, .6, 4.4, 2.6, .15]).concat([[0, 1.2, 6.4, 4, .24], [X(372), .9, 4.6, 3, .3], [X(1004), .9, 5, 3, .34], [X(176), .8, 4, 2.6, .2], [X(98), 7, 4.4, 3.4, .24], [-5, -12, 9, 7, .4], [5, -12, 9, 7, .4]]))); }
    // cánh cổng sắt mở vào trong
    [-1, 1].forEach((s) => { const g0 = lo.g.clone(); lo.g = S3.mt(s * 2.86, 0, zT - .1, 0, s * 1.28); const dx = -s, w = 2.5; [.08, 1.15, 2.35].forEach((y) => lo.hop('son', dx * w / 2, y, 0, w, .06, .05, '#3d4247')); for (let i = 0; i <= 14; i++) { const t = i / 14; lo.tru('son', dx * w * t, .08, 0, i % 14 ? .014 : .035, i % 14 ? .014 : .035, 2.3 + .28 * Math.sin(PI * t), '#3d4247', 7); if (i % 14) lo.hinh('son', new T.CylinderGeometry(.001, .024, .10, 6), S3.mt(dx * w * t, 2.43 + .28 * Math.sin(PI * t), 0), '#c9a64a'); } lo.hinh('son', new T.CylinderGeometry(.34, .34, .02, 28), S3.mt(dx * w / 2, 1.72, .02, PI / 2), '#27567f'); lo.g = g0; });
    // sân trong nhìn qua cổng: cột cờ, cây
    lo.tru('sat', 0, 0, -15.8, .06, .035, 8, '#c9ced1', 12); const co = laCo(1.95, 1.3); co.position.set(1.02, 7.2, -15.8); nhom.add(co); S3.cayTo(nhom, lo, -8.2, -14, { kieu: 'bang', mua, cao: 7.6, rong: 3.2, hat: 4, day: .7 }); S3.cayTo(nhom, lo, 9.4, -13.6, { kieu: 'phuong', mua, cao: 7.4, rong: 3.8, hat: 12, day: .6 });
    [[-16, 8], [-12.4, 8.8], [12.8, 8.4], [17, 9]].forEach(([x, h], k) => S3.cau(lo, x, -9 - k, h, 81 + k)); S3.bui(-21, 2.6, -5, 2.5, 46, 91); S3.bui(22, 2.6, -5, 2.6, 46, 92); S3.bui(-16, 2.2, -4.2, 1.7, 36, 93); S3.bui(16.4, 2.1, -4.2, 1.6, 34, 94);
    phoXa(lo, nhom, L, -31, { n: 16, r: 52, hat: 9 }); // nhà phố hai bên, sau tường trường
    [[-29, 4], [-33.5, 3], [29.5, 3], [34, 4]].forEach(([x, t], k) => { lo.hop('tuong', x, 0, -6.5, 4.2, t * 3.1, 8, ['#c9b184', '#a5b5ae', '#c49a82', '#b5bfc8'][k]); for (let i = 0; i < t; i++) { lo.hop('tuong', x, i * 3.1 + 2.95, -2.2, 4.2, .14, .8, '#cfc6b3'); [-1, 1].forEach((s) => lo.hop(L.dem && (i + k) % 2 ? 'sang' : 'son', x + s, i * 3.1 + .8, -2.48, 1.3, 1.6, .04, L.dem && (i + k) % 2 ? '#d9a75a' : '#35444a')); } });
    // cột điện bê tông, dây chằng chịt, loa phường
    const xc = X(868), zc = -.72; lo.hinh('san', new T.CylinderGeometry(.10, .17, 8.6, 10), S3.mt(xc, 4.3, zc), '#e6e0d4'); [7.9, 7.3].forEach((y, k) => { lo.hop('sat', xc, y, zc, 1.5 - k * .3, .07, .07, '#757b7e'); for (let i = -2; i <= 2; i++) lo.tru('son', xc + i * .3 * (1 - k * .2), y + .07, zc, .035, .03, .11, '#8a4a38', 8); }); lo.hop('son', xc + .02, 5.2, zc + .22, .42, .56, .24, '#7d878a'); lo.hinh('sat', new T.TorusGeometry(.26, .014, 5, 24), S3.mt(xc - .16, 6.5, zc + .12, .2, .2), '#2c2d2e'); lo.hinh('sat', new T.TorusGeometry(.22, .014, 5, 24), S3.mt(xc - .12, 6.45, zc + .14, .1, -.1), '#2c2d2e');
    for (let k = 0; k < 9; k++) { const y = 7.95 - (k % 4) * .22, ds = [], dx = (k % 5 - 2) * .12; for (let i = 0; i <= 10; i++) { const t = i / 10; ds.push([-36 + t * (xc + 36) + dx, y + .9 - Math.sin(PI * t) * (1.2 + k * .13) - .9 * t, zc + (k % 3) * .10]); } const ds2 = []; for (let i = 0; i <= 8; i++) { const t = i / 8; ds2.push([xc + dx + t * 30, y - Math.sin(PI * t) * (.9 + k * .1) + .4 * t, zc + (k % 3) * .10]); } [ds, ds2].forEach((a) => lo.hinh('tron', new T.TubeGeometry(new T.CatmullRomCurve3(a.map((p) => new T.Vector3(...p))), 26, .012, 4), null, '#26282a')); }
    [-1, 1].forEach((s) => lo.hinh('tron', (() => { const p = [[.05, 0], [.06, .12], [.11, .26], [.24, .40], [.27, .42]].map((a) => new T.Vector2(a[0], a[1])); return new T.LatheGeometry(p, 24); })(), S3.mt(xc + s * .14, 5.95, zc + .16, .9, 0, -s * 1.15), '#8f999c'));
    xeBanhMi(lo, nhom, X(372), -.30, L); cangTin(lo, nhom, X(1004), -.62, L); tramXe(lo, nhom, X(176), -.55); xeDap(lo, X(462), -.72, .12); xeMay(lo, X(1226), .55, -.35, '#8a2c24'); xeMay(lo, X(1262), .30, -.40, '#2f4f6e'); traDa(lo, X(98), 7.2);
    S3.cayTo(nhom, lo, X(16), 1.2, { kieu: 'bang', mua, cao: 7.6, rong: 3.4, hat: 33, than: .25 }); lo.hinh('tuong', new T.CylinderGeometry(.8, .84, .3, 26, 1, true), S3.mt(X(16), .15, 1.2), '#b9ae98'); lo.tru('co', X(16), .22, 1.2, .78, .78, .02, '#8a6a4a', 20);
    { const q = S3.ngau(25); for (let i = 0; i < 46; i++) { const x = (i % 2 ? 1 : -1) * (3.9 + q() * 22); S3.co(x, zT + .10 + q() * .12, 400 + i, .6 + q() * .9); } }
    // nét phấn trẻ con vẽ trên tường
    { const m = phan(1.5, .7, (g, W, H) => { g.strokeStyle = '#f6f0de'; g.lineWidth = 4; g.globalAlpha = .75; g.beginPath(); g.arc(W * .16, H * .34, H * .15, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * .785; g.beginPath(); g.moveTo(W * .16 + Math.cos(a) * H * .2, H * .34 + Math.sin(a) * H * .2); g.lineTo(W * .16 + Math.cos(a) * H * .28, H * .34 + Math.sin(a) * H * .28); g.stroke(); } g.beginPath(); g.moveTo(W * .42, H * .9); g.lineTo(W * .42, H * .5); g.lineTo(W * .56, H * .22); g.lineTo(W * .70, H * .5); g.lineTo(W * .70, H * .9); g.closePath(); g.stroke(); g.strokeRect(W * .52, H * .62, W * .08, H * .28); g.font = `${H * .22}px Arial`; g.fillStyle = '#f6f0de'; g.fillText('A B C', W * .76, H * .8); }); m.position.set(4.6, 1.05, zT + .03); m.castShadow = false; nhom.add(m); }
    if (c.dip === 'tet') { longDen(lo, -2.5, 3.05, zT + .5, L); longDen(lo, 2.5, 3.05, zT + .5, L); S3.chauCay(lo, -4.2, 0, -.7, 71, 'hoadao', nhom); S3.chauCay(lo, 4.3, 0, -.7, 72, 'hoamai', nhom); } else if (c.dip === 'trungthu') { ongSao(lo, -2.4, 3.0, zT + .5, L, '#c22d20'); ongSao(lo, 2.4, 3.0, zT + .5, L, '#dba92e'); } else if (c.dip === 'khaigiang') { dayCo(lo, [-3.5, 3.6, zT + .5], [-16, 3.6, .4], 38, .7); dayCo(lo, [3.5, 3.6, zT + .5], [16, 3.6, .4], 38, .7); }
    if (c.dip === 'khaigiang' || c.dip === 'nhagiao') bangRon(nhom, lo, 0, 3.08, zT + .46, 5, c.dip === 'nhagiao' ? 'CHÀO MỪNG 20-11' : DIP.khaigiang[0], DIP[c.dip][1], DIP[c.dip][2]);
    if (L.dem) [[X(372), 2.3, .5, 8], [X(1004), 2.3, .5, 12], [0, 3.3, .4, 10], [X(176), 2.5, .4, 5], [X(98), 2.2, 7, 6], [-5, 4.2, -12, 26], [5, 4.2, -12, 26]].forEach(([x, y, z]) => { lo.cau('sang', x, y, z - .3, .06, .06, .06, '#ffe3ac'); });
    laRung(nhom, [[X(16), 1.2], [-9, -.5], [8, -.5]], mua, 10);
    lo.xong(nhom); S3.xongLa(nhom, mua);
    return { nhom, co: [co], vang: vangHien(L, -.7, 1.9, 1.7, .36), trong: null, can: [[X(16), 1.2, .95], [X(98), 7.2, .55], [X(54), Z(392), .35], [X(140), Z(398), .35]], caoNen: () => 0, HI: d.HI };
  };

  function xeBanhMi(lo, nhom, x, z, L) {
    const c = '#d9dcd8'; lo.hop('sat', x, .52, z, 1.75, .72, .78, '#cfd3d2'); lo.hop('son', x, .52, z + .40, 1.75, .70, .02, '#ece7da'); lo.hop('son', x, .50, z, 1.80, .06, .84, '#a83226'); lo.hop('sat', x, 1.24, z, 1.85, .04, .88, c);
    [[-.9, .41], [.9, .41], [-.9, -.41], [.9, -.41]].forEach(([a, b]) => lo.hop('sat', x + a, 1.26, z + b, .035, 1.1, .035, c)); lo.hop('kinh', x, 1.28, z + .40, 1.76, .52, .012, '#fff'); lo.hop('kinh', x - .89, 1.28, z, .012, .52, .78, '#fff'); lo.hop('kinh', x + .89, 1.28, z, .012, .52, .78, '#fff'); lo.hop('sat', x, 1.80, z, 1.84, .03, .86, c);
    const q = S3.ngau(3); for (let i = 0; i < 16; i++) { const a = x - .70 + (i % 8) * .115 + (q() - .5) * .02, m = ['#b87333', '#c98a45', '#a9632a'][i % 3]; lo.hinh('tron', new T.SphereGeometry(1, 10, 8), new T.Matrix4().compose(new T.Vector3(a, 1.33 + (i > 7 ? .07 : 0), z + .12 + (i > 7 ? -.02 : 0)), new T.Quaternion().setFromEuler(new T.Euler(0, (q() - .5) * .3, 0)), new T.Vector3(.050, .042, .16)), m); }
    ['#b23c2a', '#6f8f3e', '#d8c489', '#c9772a', '#8a4a32'].forEach((m, i) => { lo.hop('sat', x + .30 + (i % 3) * .2, 1.28, z + .16 - Math.floor(i / 3) * .24, .17, .10, .20, '#b9c0c2'); lo.cau('tron', x + .30 + (i % 3) * .2, 1.38, z + .16 - Math.floor(i / 3) * .24, .075, .03, .09, m); });
    [-.55, .55].forEach((a) => [-.36, .36].forEach((b) => { lo.hinh('son', new T.TorusGeometry(.27, .028, 8, 28), S3.mt(x + a, .30, z + b), '#2a2827'); for (let i = 0; i < 9; i++) lo.thanh('sat', [x + a, .30, z + b], [x + a + Math.cos(i * .698) * .26, .30 + Math.sin(i * .698) * .26, z + b], .005, '#aab0b2', 3); lo.hinh('sat', new T.CylinderGeometry(.035, .035, .07, 10), S3.mt(x + a, .30, z + b, PI / 2), '#8d9396'); })); lo.thanh('sat', [x + .9, 1.05, z - .3], [x + 1.3, 1.08, z - .3], .018, c, 8); lo.thanh('sat', [x + .9, 1.05, z + .3], [x + 1.3, 1.08, z + .3], .018, c, 8); lo.thanh('sat', [x + 1.3, 1.08, z - .3], [x + 1.3, 1.08, z + .3], .018, c, 8);
    for (let i = 0; i < 10; i++) { const m = i % 2 ? '#e6dcc2' : '#356b4a', a = x - 1.05 + i * .21; lo.tam('tron', [a, 2.06, z + .86], [.21, 0, 0], [0, .34, -.62], m); lo.tam('tron', [a, 1.90, z + .87], [.21, 0, 0], [0, .16, -.01], m); } lo.tam('tron', [x - 1.05, 2.40, z + .24], [2.1, 0, 0], [0, -.14, -.72], '#356b4a');
    const b = S3.bien(1.45, .36, 'BÁNH MÌ', '#ece7da', '#a52c20', { co: .78 }); b.position.set(x, .90, z + .415); nhom.add(b); lo.hop('tron', x + .72, 1.84, z - .1, .26, .34, .26, '#3f6f93');
  }
  function cangTin(lo, nhom, x, z, L) {
    const w = 4.5; [-1, 1].forEach((s) => lo.hop('tuong', x + s * (w / 2 - .12), 0, z, .24, 2.75, 1.5, VOI)); lo.hop('tuong', x, 2.25, z, w, .55, 1.5, VOI); lo.tam('son', [x - w / 2 + .2, 0, z - .7], [w - .4, 0, 0], [0, 2.4, 0], L.dem ? '#8a6238' : '#4a382a'); lo.hop('go', x, .02, z + .62, w - .5, .86, .10, '#a9805a'); for (let i = 0; i < 12; i++) lo.hop('go', x - w / 2 + .45 + i * .33, .04, z + .68, .02, .82, .02, '#7d5a3c'); lo.hop('go', x, .88, z + .58, w - .3, .05, .52, '#cfa473');
    const q = S3.ngau(12); for (let r = 0; r < 2; r++) { const y = 1.18 + r * .5; lo.hop('go', x, y, z - .4, w - .6, .035, .4, '#b58c62'); for (let i = 0; i < 24; i++) { const a = x - w / 2 + .5 + i * .155, m = ['#b87f2c', '#9c3324', '#3c7350', '#2f6488', '#cdbf9e', '#7a4c86'][(i * 5 + r) % 6]; if ((i + r) % 3 === 0) lo.tru('tron', a, y + .035, z - .34, .048, .048, .22, m, 10); else lo.hop('son', a, y + .035, z - .34, .10, .16 + q() * .14, .12, m); } }
    ['#c99a2e', '#b5432e', '#7fa6b5', '#c98a4a', '#6f8f3e'].forEach((m, i) => { const a = x - 1.5 + i * .52; lo.hinh('kinh', new T.CylinderGeometry(.10, .10, .24, 16), S3.mt(a, 1.06, z + .55), '#fff'); for (let k = 0; k < 9; k++) lo.cau('tron', a + (q() - .5) * .12, .96 + q() * .13, z + .55 + (q() - .5) * .12, .028, .024, .028, m); lo.tru('son', a, 1.18, z + .55, .085, .085, .035, '#a83226', 14); });
    for (let i = 0; i < 9; i++) { const a = x + .55 + i * .16; lo.thanh('tron', [a, 2.26, z + .62], [a, 2.02, z + .62], .004, '#ddd', 3); lo.hop('tron', a, 1.78, z + .62, .12, .22, .03, ['#c2452e', '#d8b03c', '#3c7350'][i % 3]); }
    lo.hop('sat', x, 2.8, z + .2, w + .7, .12, 2.6, '#3d4247'); lo.hop('son', x, 2.795, z + .2, w + .5, .01, 2.4, GO); /* mái phẳng */ const b = S3.bien(2.7, .50, 'CĂN-TIN', '#2a5a40', '#f0dfa9', { co: .68, bong: true }); b.position.set(x, 3.20, z + 1.30); nhom.add(b); lo.hop('son', x, 2.94, z + 1.27, 2.76, .54, .04, '#2b241d'); lo.hop('son', x + 1.95, .0, z + 1.1, .42, .58, .42, '#3b6f93');
  }
  /** Trạm xe buýt tham quan trước cổng: mái tôn xanh, vách kính, tranh danh lam, ghế chờ, biển XE BUÝT. */
  function tramXe(lo, nhom, x, z) {
    const sat = '#5b6670'; [-1.4, 1.4].forEach((a) => lo.tru('sat', x + a, 0, z, .05, .05, 2.5, sat, 10)); lo.hop('son', x, 2.5, z + .1, 3.3, .09, 1.35, '#2c6490'); lo.hop('son', x, 2.46, z + .76, 3.3, .05, .05, '#245478');
    lo.hop('son', x, .5, z - .46, 2.76, 1.7, .03, '#cfe3ea'); lo.hop('son', x, .42, z - .12, 2.2, .06, .42, '#a8754a'); [-.9, .9].forEach((a) => lo.hop('sat', x + a, 0, z - .12, .05, .42, .34, sat));
    const t = S3.tamVe(1.0, 1.2, (g, W, H) => { g.fillStyle = '#f7efd8'; g.fillRect(0, 0, W, H); g.fillStyle = '#b3342a'; g.fillRect(0, 0, W, H * .2); g.fillStyle = '#fff6dc'; g.font = `700 ${H * .1}px Arial`; g.textAlign = 'center'; g.fillText('THAM QUAN', W / 2, H * .14);
      g.fillStyle = '#9fd4e8'; g.fillRect(W * .08, H * .26, W * .84, H * .5); g.fillStyle = '#3b8156'; g.beginPath(); g.moveTo(W * .08, H * .76); g.lineTo(W * .32, H * .4); g.lineTo(W * .5, H * .6); g.lineTo(W * .66, H * .46); g.lineTo(W * .92, H * .76); g.fill(); g.fillStyle = '#f2c14f'; g.beginPath(); g.arc(W * .74, H * .34, H * .05, 0, 7); g.fill();
      g.fillStyle = '#2c6490'; g.font = `700 ${H * .08}px Arial`; g.fillText('Chọn cảnh đấu', W / 2, H * .9); });
    t.position.set(x - .6, 1.4, z - .44); nhom.add(t);
    lo.tru('sat', x + 1.85, 0, z + .55, .035, .035, 2.6, sat, 8); const b = S3.bien(.86, .34, 'XE BUÝT', '#2c6490', '#fff6dc', { co: .6 }); b.position.set(x + 1.85, 2.45, z + .59); nhom.add(b);
  }
  /** Phòng thay đồ trong sân: gian gỗ sơn xanh sát tường, mái ngói, rèm sọc kéo một bên, trong treo áo. */
  function phongThay(lo, nhom, x, y0, z) {
    const w = .9, h = 2.0, d = .8; lo.hop('go', x, y0, z, w, h, d, '#5d9cc6'); lo.hop('sat', x, y0 + h, z, w + .26, .06, d + .3, '#33383d');
    const zf = z + d / 2; lo.hop('son', x, y0, zf, .66, 1.5, .02, '#2c3a46'); lo.hop('son', x + .16, y0 + .8, zf + .015, .3, .42, .02, '#d0342a'); lo.hop('son', x + .16, y0 + 1.2, zf + .015, .05, .08, .02, '#8a8f94');
    [0, 1, 2, 3].forEach((k) => lo.hop('son', x - .29 + k * .085, y0 + .02, zf + .03 + (k % 2) * .02, .085, 1.46, .02, k % 2 ? '#e0a43a' : '#f2c14f')); lo.thanh('sat', [x - .36, y0 + 1.5, zf + .05], [x + .36, y0 + 1.5, zf + .05], .015, '#6b5a44', 6);
    const b = S3.bien(.84, .3, 'THAY ĐỒ', '#2c6490', '#fff6dc', { co: .6 }); b.position.set(x, y0 + 1.75, zf + .02); nhom.add(b);
  }
  function xeDap(lo, x, z, ry) {
    const g0 = lo.g.clone(), m = '#2f6f86'; lo.g = S3.mt(x, 0, z, -.10, ry); [-.52, .52].forEach((a) => { lo.hinh('son', new T.TorusGeometry(.31, .018, 7, 32), S3.mt(a, .33, 0), '#262524'); for (let i = 0; i < 12; i++) lo.thanh('sat', [a, .33, 0], [a + Math.cos(i * .5236) * .30, .33 + Math.sin(i * .5236) * .30, 0], .003, '#b9bfc0', 3); lo.hinh('son', new T.TorusGeometry(.345, .012, 5, 20, PI * .8), S3.mt(a, .33, 0, 0, 0, .3), m); });
    [[[-.52, .33], [-.18, .78]], [[-.18, .78], [.34, .80]], [[-.06, .33], [-.20, .88]], [[-.06, .33], [.36, .74]], [[-.52, .33], [-.06, .33]], [[.52, .33], [.34, .92]]].forEach(([a, b]) => lo.thanh('son', [a[0], a[1], 0], [b[0], b[1], 0], .019, m, 8)); lo.thanh('sat', [.34, .92, -.26], [.34, .94, .26], .012, '#b9bfc0', 6); lo.cau('son', -.21, .91, 0, .13, .035, .085, '#2a2320'); lo.hop('sat', -.52, .70, 0, .42, .02, .16, '#8d9396'); for (let i = 0; i < 4; i++) lo.hop('tron', .60, .60 + i * .07, 0, .32, .055, .30, i % 2 ? '#b08c50' : '#9c7a42'); lo.hinh('sat', new T.CylinderGeometry(.085, .085, .02, 18), S3.mt(-.06, .33, .04, PI / 2), '#8d9396'); lo.thanh('sat', [-.4, .32, .05], [-.62, .02, .20], .011, '#8d9396', 5); lo.g = g0;
  }
  function xeMay(lo, x, z, ry, m) {
    const g0 = lo.g.clone(); lo.g = S3.mt(x, 0, z, 0, ry); [-.60, .62].forEach((a) => { lo.hinh('son', new T.TorusGeometry(.235, .055, 10, 30), S3.mt(a, .29, 0), '#1f1e1e'); lo.hinh('sat', new T.CylinderGeometry(.17, .17, .05, 20), S3.mt(a, .29, 0, PI / 2), '#9aa1a4'); }); lo.cau('son', -.36, .62, 0, .48, .16, .15, m); lo.cau('son', -.62, .58, 0, .24, .12, .13, m); lo.cau('son', .32, .64, 0, .13, .33, .20, m); lo.cau('son', .34, .64, .02, .09, .28, .22, '#d9d6cc'); lo.hop('son', .02, .30, 0, .62, .08, .26, '#2b2a2a'); lo.cau('son', -.28, .79, 0, .42, .065, .145, '#1f1c1b'); lo.cau('son', .42, 1.0, 0, .12, .10, .13, m); lo.cau('sang', .52, .99, 0, .035, .055, .07, '#e9e2c8'); lo.thanh('sat', [.40, 1.06, -.32], [.40, 1.06, .32], .015, '#33363a', 8); [-.2, .2].forEach((b) => { lo.thanh('sat', [.42, 1.06, b], [.36, 1.26, b * 1.4], .006, '#222', 4); lo.cau('son', .36, 1.28, b * 1.4, .02, .04, .065, '#1f1f20'); }); lo.thanh('sat', [.44, .95, .06], [.62, .29, .07], .022, '#a9afb1', 8); lo.thanh('sat', [.44, .95, -.06], [.62, .29, -.07], .022, '#a9afb1', 8); lo.thanh('sat', [-.2, .24, .14], [-.82, .32, .15], .035, '#b9bfc1', 10); lo.hop('sat', -.12, .26, 0, .30, .22, .20, '#7f8689'); lo.hop('sat', -.76, .74, 0, .20, .03, .20, '#8d9396'); lo.hop('son', -.86, .52, 0, .02, .14, .20, '#e9e7df'); lo.thanh('sat', [-.05, .24, .1], [-.16, .02, .26], .012, '#777', 5); lo.g = g0;
  }
  function traDa(lo, x, z) {
    const ghe = (a, b, m) => { lo.hinh('tron', new T.CylinderGeometry(.14, .145, .035, 18), S3.mt(a, .285, b), m); for (let i = 0; i < 4; i++) { const g = i * 1.571 + .78; lo.thanh('tron', [a + Math.cos(g) * .11, .27, b + Math.sin(g) * .11], [a + Math.cos(g) * .155, 0, b + Math.sin(g) * .155], .018, m, 6); } }; ghe(X(54), Z(392) - .02, '#2d5f8c'); ghe(X(140), Z(398) - .02, '#a8352a'); ghe(x + .25, z - .75, '#2d5f8c'); lo.hop('tron', x, .40, z, .88, .035, .58, '#3a6f96'); [-1, 1].forEach((s) => [-1, 1].forEach((k) => lo.thanh('tron', [x + s * .36, .40, z + k * .22], [x + s * .42, 0, z + k * .26], .020, '#2f5c7d', 6)));
    lo.hinh('sat', (() => new T.LatheGeometry([[0, 0], [.095, .0], [.115, .06], [.095, .14], [.05, .17], [.05, .19], [0, .20]].map((a) => new T.Vector2(a[0], a[1])), 22))(), S3.mt(x - .2, .436, z), '#a9b1b4'); lo.thanh('sat', [x - .1, .52, z], [x + .02, .62, z], .012, '#a9b1b4', 6); lo.hinh('sat', new T.TorusGeometry(.09, .008, 5, 16, PI), S3.mt(x - .2, .60, z), '#8d9396'); for (let i = 0; i < 5; i++) { lo.hinh('kinh', new T.CylinderGeometry(.034, .027, .10, 12), S3.mt(x + .08 + (i % 3) * .10, .486, z - .12 + Math.floor(i / 3) * .16), '#fff'); lo.tru('tron', x + .08 + (i % 3) * .10, .440, z - .12 + Math.floor(i / 3) * .16, .025, .029, .065, '#b07f34', 10); } lo.tru('kinh', x - .02, .436, z + .18, .07, .07, .16, '#fff', 14); for (let i = 0; i < 10; i++) lo.cau('tron', x - .02 + Math.cos(i * 2) * .035, .46 + (i % 4) * .03, z + .18 + Math.sin(i * 2) * .035, .022, .014, .022, '#c79a4e');
  }
})(window);
