/* ============================================================
   js/arena/arena-nv-core.js — chuỗi nhiệm vụ kể chuyện và việc phụ của Sân trường (G5, docs/PROMPT-NANG-CAP-3D-RPG.md).
   Hàm thuần, chạy được trong Node. Dữ liệu ở data/nhiem-vu/*.json (tải một lần, tệp tĩnh), giao diện ở arena-san.js.
   Việc chính vẫn do EduArenaBanCore.nhiemVu quyết định (mỗi lúc MỘT việc); tệp này chỉ thêm lời kể, lựa chọn và việc phụ.
     kiem(d)               → [] nếu dữ liệu hợp lệ, không thì danh sách lỗi (dùng trong kiểm thử)
     ke(d, nv, p)          → { ai, chu, chon: [[nhãn, lệnh]] } lời kể cho việc chính nv (lệnh: di | them | dong | ghi:khoá:giá trị) hoặc null
                             bước có lai: { 'khoá:giá trị': { ke, chon } } thì sau khi em đã chọn, lời và nút đổi theo lựa chọn đó
     gop(ds, p)            → dữ liệu của các chương đang mở, ghép theo thứ tự: chương đầu luôn mở; chương sau có mo = id việc
                             (p.sanDi[mo]) thì mở khi em đã làm việc đó, và chỉ khi chương trước nó đã mở. Bước cùng id: lời chương
                             sau thay; việc phụ, lịch, đi lại: cộng thêm (cùng id thì chương sau thay)
     ghi(p, lenh)          ghi lựa chọn "ghi:khoá:giá trị" vào p.nv.chon; trả khoá:giá trị
     phuCua(d, p, aiId, mo) → việc phụ người này có thể giao (phòng đã mở, chưa nhận, chưa xong) hoặc null
     nhan(p, id) / dangLam(p, id) / xong(p, id, d) → nhận việc phụ, hỏi đang làm, xong việc (thưởng xu MỘT lần) → số xu
     lich(d, buoi)         → { aiId: [x, y] } chỗ đứng theo buổi của cảnh
     diLai(d)              → { aiId: [id nút mặt bằng] } G7: thầy cô lần lượt đi ra các chỗ này (s3-mat-bang.js NUT) rồi về chỗ đứng
   Lưu trên hồ sơ biệt danh: p.nv = { chon: {}, phu: { id: 1 đang làm | 2 xong } }. 0 mạng ngoài tệp tĩnh, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const nvOf = (p) => { if (!p.nv || typeof p.nv !== 'object') p.nv = {}; if (!p.nv.chon) p.nv.chon = {}; if (!p.nv.phu) p.nv.phu = {}; return p.nv; };
  const LENH = /^(di|them|dong|ghi:[a-z]+:[a-z]+)$/;

  function kiem(d) {
    const loi = [];
    if (!d || typeof d !== 'object') return ['không có dữ liệu'];
    if (d.mo !== undefined && !(typeof d.mo === 'string' && /^[a-z]+$/.test(d.mo))) loi.push('mo phải là id một việc chính');
    const kiemChon = (id, b, ds) => (ds || []).forEach((c) => { if (!Array.isArray(c) || !LENH.test(c[1])) loi.push(id + ': lệnh lạ ' + JSON.stringify(c)); else { if (c[1] === 'them' && !b.them) loi.push(id + ': có "them" mà không có lời'); if (/^ghi:/.test(c[1]) && !(b.dap && b.dap[c[1].slice(4)])) loi.push(id + ': thiếu lời đáp ' + c[1]); } });
    Object.entries(d.buoc || {}).forEach(([id, b]) => {
      if (!b.ai || !b.ke) loi.push(id + ': thiếu ai hoặc ke');
      kiemChon(id, b, b.chon);
      Object.entries(b.lai || {}).forEach(([k, v]) => { if (!/^[a-z]+:[a-z]+$/.test(k) || !v || !v.ke || !Array.isArray(v.chon) || !v.chon.length) loi.push(id + ': lời lại sai ' + k); else kiemChon(id, b, v.chon); });
    });
    Object.entries(d.phu || {}).forEach(([id, v]) => {
      if (!v.ai || !v.phong || !v.loi || !v.xong || !Array.isArray(v.vat) || v.vat.length !== 4) loi.push('phụ ' + id + ': thiếu trường');
      if (!(v.xu >= 0 && v.xu <= 10)) loi.push('phụ ' + id + ': xu phải từ 0 đến 10');
      (v.cau || []).forEach((q, i) => { if (!q.hoi || !Array.isArray(q.chon) || !(q.dung >= 0 && q.dung < q.chon.length)) loi.push('phụ ' + id + ' câu ' + i + ' sai'); });
    });
    Object.entries(d.diLai || {}).forEach(([id, v]) => { if (id !== 'ghi' && (!Array.isArray(v) || !v.length || !v.every((n) => typeof n === 'string' && /^[a-zA-Z_]+$/.test(n)))) loi.push('đi lại ' + id + ': cần danh sách id nút'); });
    const chu = JSON.stringify(d);
    if (/!/.test(chu.replace(/"ghi":"[^"]*"/g, ''))) loi.push('có dấu chấm than');
    if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u.test(chu)) loi.push('có emoji');
    return loi;
  }
  function ke(d, nv, p) {
    const b = d && nv && d.buoc && d.buoc[nv.id];
    if (!b) return null;
    const chon = nvOf(p || {}).chon, co = (k) => chon[k.split(':')[0]] === k.split(':')[1];
    const them = b.theo ? Object.keys(b.theo).filter(co).map((k) => b.theo[k]).join(' ') : '', lai = b.lai && Object.keys(b.lai).find(co), g = lai ? b.lai[lai] : b;
    return { ai: b.ai, chu: g.ke + (them ? ' ' + them : ''), chon: (g.chon || []).slice(), them: b.them || '', dap: b.dap || {} };
  }
  function ghi(p, lenh) { const m = /^ghi:([a-z]+):([a-z]+)$/.exec(lenh || ''); if (!m) return ''; nvOf(p).chon[m[1]] = m[2]; return m[1] + ':' + m[2]; }
  const dangLam = (p, id) => !!p && !!p.nv && !!p.nv.phu && p.nv.phu[id] === 1;
  const daXong = (p, id) => !!p && !!p.nv && !!p.nv.phu && p.nv.phu[id] === 2;
  function phuCua(d, p, aiId, mo) {
    const ds = Object.entries((d && d.phu) || {}).filter(([id, v]) => v.ai === aiId && !daXong(p, id) && (!mo || mo(v.phong)));
    return ds.length ? Object.assign({ id: ds[0][0] }, ds[0][1]) : null;
  }
  function nhan(p, id) { const n = nvOf(p); if (n.phu[id] !== 2) n.phu[id] = 1; return n.phu[id]; }
  function xong(p, id, d) {
    const n = nvOf(p); if (n.phu[id] === 2) return 0;
    n.phu[id] = 2;
    const xu = Math.max(0, Math.min(10, (d && d.phu && d.phu[id] && d.phu[id].xu) || 0));
    p.coins = (p.coins || 0) + xu;
    return xu;
  }
  function diLai(d) { const o = {}; Object.entries((d && d.diLai) || {}).forEach(([id, v]) => { if (id !== 'ghi' && Array.isArray(v) && v.length) o[id] = v.slice(); }); return o; }
  function gop(ds, p) {
    const di = (p && p.sanDi) || {}, o = { id: '', ten: '', chuong: [], buoc: {}, phu: {}, lich: {}, diLai: {} };
    for (let i = 0; i < (ds || []).length; i++) {
      const d = ds[i];
      if (!d || (i > 0 && !(d.mo && di[d.mo]))) break; /* chương này chưa mở thì các chương sau cũng chưa */
      o.id = d.id || ''; o.ten = d.ten || ''; o.chuong.push(o.id);
      Object.assign(o.buoc, d.buoc); Object.assign(o.phu, d.phu); Object.assign(o.diLai, d.diLai);
      Object.entries(d.lich || {}).forEach(([b, v]) => { o.lich[b] = typeof v === 'object' ? Object.assign({}, o.lich[b], v) : v; });
    }
    return o.chuong.length ? o : null;
  }
  function lich(d, buoi) { return (d && d.lich && d.lich[buoi] && typeof d.lich[buoi] === 'object') ? d.lich[buoi] : {}; }

  const API = { kiem, ke, gop, ghi, phuCua, nhan, dangLam, daXong, xong, lich, diLai };
  global.EduArenaNvCore = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
