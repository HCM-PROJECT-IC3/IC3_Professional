/* ============================================================
   js/ve-phong.js — sợi dây nối các trang học với Toà nhà học của Đấu trường.
   Em đang ở một phòng (arena.html, js/arena/arena-toa-nha.js), bấm vào việc của phòng thì sang trang khác (Tự học, Máy tính ảo, Thám tử mạng...).
   Trang đó nạp file này: thấy sessionStorage.ve_phong thì hiện nút "Về phòng ...", làm xong việc thì nút báo Xong.
   Mở trang theo đường khác: không có ve_phong, không hiện gì. 0 mạng, 0 Firebase.
   dem(ma, doc, p): đếm một việc đã làm bao nhiêu lần, đọc đúng chỗ từng trang đang lưu. Test: js/arena/__tests__/arena-mach-core.test.js
   ============================================================ */
(function (global) {
  'use strict';
  const KHOA = 've_phong', HAN = 3 * 3600e3, so = (v) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);
  const tong = (o) => (o && typeof o === 'object' ? Object.keys(o).reduce((s, k) => s + so(o[k]), 0) : 0);
  /** doc(khoá): đọc JSON trong localStorage, hỏng hay chưa có thì null. p: hồ sơ Đấu trường (việc trong Đấu trường mới cần). */
  function dem(ma, doc, p) {
    const [loai, ten] = String(ma).split(':'), tt = (p && p.tt) || {};
    if (loai === 'hoc') return tong(doc('tuhoc_v1')) + tong(doc('tuhoc_toan_v1'));
    if (loai === 'tro') return so(((doc('eduquiz_gamestate') || {}).gameCounts || {})[ten]);
    if (loai === 'khampha') return so((doc('eduquiz_khampha_v1') || {}).lan);
    if (loai === 'tran') return so(p && p.games);
    if (loai === 'hanhtrinh') return so(p && p.quest && p.quest.day && p.quest.day.nodes);
    if (loai === 'thethao') return Object.keys(tt).reduce((s, k) => s + so(tt[k] && tt[k].tran), 0) + so(p && p.cau && p.cau.tran);
    return 0;
  }
  const doc = (k) => { try { return JSON.parse(global.localStorage.getItem(k)); } catch (e) { return null; } };
  const lay = () => { try { const x = JSON.parse(global.sessionStorage.getItem(KHOA)); return x && /^[a-z0-9]{2,12}$/.test(x.id) && Date.now() - x.luc < HAN ? x : null; } catch (e) { return null; } };
  const dat = (x) => { try { global.sessionStorage.setItem(KHOA, JSON.stringify(Object.assign({ luc: Date.now() }, x))); } catch (e) { /* máy chặn lưu: em dùng nút về của trang */ } };
  const xoa = () => { try { global.sessionStorage.removeItem(KHOA); } catch (e) { /* như trên */ } };
  const url = (id) => `arena.html?vao=toanha&toi=${encodeURIComponent(id)}&tiep=1`;
  const API = { dem, doc, lay, dat, xoa, url };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  global.EduVePhong = API;

  // ── Nút trên trang học ──
  const x = lay(); if (!x || global.top !== global || document.getElementById('arHome')) return;
  const CSS = '.ve-phong{position:fixed;left:12px;bottom:12px;z-index:2147482000;display:flex;max-width:calc(100vw - 24px);box-sizing:border-box;border:2px solid #20272c;border-radius:8px;background:#fbfaf6;overflow:hidden;font:600 16px/1.3 "Be Vietnam Pro",Inter,system-ui,sans-serif}'
    + '.ve-phong a,.ve-phong button{display:flex;align-items:center;min-height:44px;box-sizing:border-box;padding:6px 14px;margin:0;border:0;border-radius:0;background:none;color:#20272c;font:inherit;text-decoration:none;cursor:pointer;box-shadow:none}'
    + '.ve-phong a:hover,.ve-phong button:hover{background:#e3eef5}.ve-phong a:focus-visible,.ve-phong button:focus-visible{outline:3px solid #1f6a9c;outline-offset:-3px}.ve-phong button{border-left:2px solid #20272c;font-weight:500}'
    + '.ve-phong.is-xong a{background:#1f6a9c;color:#fff}.ve-phong.is-xong a:hover{background:#17557f}.ve-phong.o-tren{bottom:auto;top:12px}.ve-phong.o-giua{bottom:auto;top:12px;left:50%;transform:translateX(-50%);width:max-content}.ve-phong .vp-gon{display:none}'
    + /* điện thoại: chữ ngắn, và tránh nút Tiếp của Khám phá máy tính, thanh khối của Thế giới khối */ '@media (max-width:700px){.ve-phong .vp-gon{display:inline}.ve-phong .vp-dai{display:none}.ve-phong a,.ve-phong button{padding:6px 11px}.ve-phong.dt-tren{bottom:auto;left:auto;right:8px;top:64px}.ve-phong.o-giua{top:70px}.ve-phong.dt-tren2{bottom:auto;left:auto;right:8px;top:92px}}@media print{.ve-phong{display:none}}';
  function gan() {
    const st = document.createElement('style'), d = document.createElement('div'), a = document.createElement('a'), b = document.createElement('button'); st.textContent = CSS; document.head.appendChild(st);
    const tr = global.location.pathname, cho = [[/quiz-shelf/, 'o-giua'], [/kham-pha-may-tinh/, 'dt-tren'], [/the-gioi-khoi/, 'dt-tren2'], [/\/(index(\.html)?)?$/, 'o-tren']].find((c) => c[0].test(tr)), chu = (dai, gon) => { a.textContent = ''; [['vp-dai', dai], ['vp-gon', gon]].forEach(([c, s]) => { const e = document.createElement('span'); e.className = c; e.textContent = s; a.appendChild(e); }); a.setAttribute('aria-label', dai); };
    d.className = 've-phong' + (cho ? ' ' + cho[1] : ''); /* trang chủ có bàn phím chữ, kệ sách có tên sách ở góc dưới */ d.setAttribute('role', 'navigation'); d.setAttribute('aria-label', 'Về toà nhà học'); a.href = url(x.id); chu(`Về ${x.ten}`, 'Về phòng'); b.type = 'button'; b.textContent = 'Ẩn'; b.onclick = () => d.remove(); d.append(a, b); document.body.appendChild(d);
    let xong = false; const kiem = () => { if (xong || !x.ma || dem(x.ma, doc) <= x.moc) return; xong = true; d.classList.add('is-xong'); chu(`Xong rồi, về ${x.ten}`, 'Xong, về phòng'); if (!d.isConnected) document.body.appendChild(d); };
    /* trang học ghi kết quả ngay sau một lần bấm, hoặc khi ván tự hết giờ */
    document.addEventListener('click', () => setTimeout(kiem, 500)); document.addEventListener('visibilitychange', kiem); const G = global.EduGamification, cu = G && G.recordGameSession; if (typeof cu === 'function') G.recordGameSession = function () { const r = cu.apply(this, arguments); setTimeout(kiem, 0); return r; };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', gan); else gan();
})(typeof window !== 'undefined' ? window : globalThis);