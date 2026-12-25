/* ============================================================
   js/arena/arena-rpg.js — bảng Nhân vật của Đấu trường (G4, docs/PROMPT-NANG-CAP-3D-RPG.md).
   Mở bằng phím C hoặc nút "Nhân vật" ở sân trường. Vẽ chỉ số từ EduArenaRpgCore (arena-rpg-core.js):
   cấp, kinh nghiệm, danh hiệu, 7 nhánh kỹ năng (7 vùng IC3), túi đồ (xu, vé, linh vật), phòng mới ở khu sau.
   bao(): so cấp và phòng với lần báo trước (p.rpg.bao) rồi báo một dòng, gọi sau mỗi trận (arena.js addDaily) và khi hồ sơ đổi.
   Chỉ đọc và ghi hồ sơ trên máy (localStorage qua EduArena.api.save). 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const R = () => global.EduArenaRpgCore, A = () => global.EduArena && global.EduArena.api;
  const $ = (id) => document.getElementById(id);
  /** Trang của phòng mới ở khu sau (mở khi nhánh đủ bậc). */
  const TRANG = { mang: ['pz-defense.html', 'Phòng thủ dữ liệu: giữ máy chủ an toàn'], dt: ['cyber-detective.html', 'Thám tử mạng: lần dấu vết lừa đảo'] };
  const TEN_PHONG = { mang: 'Phòng Mạng máy tính', dt: 'Phòng Điều tra' };

  function html() {
    const a = A(), p = a.profile(), c = R().chiSo(p), esc = a.esc;
    const con = c.cap >= c.capMax ? 0 : c.den - c.xp;
    const nhanh = c.nhanh.map((n) => `<li class="rp-nhanh">
        <span class="rp-nhanh-ten"><b>${n.no}.</b> ${esc(n.ten)}</span>
        <span class="rp-bac" role="img" aria-label="Bậc ${n.bac} trên ${n.toiDa}">${Array.from({ length: n.toiDa }, (_, i) => `<i class="${i < n.bac ? 'is-co' : ''}"></i>`).join('')}</span>
        <span class="rp-nhanh-phu">${n.sao} sao${n.tiep ? ` · thêm ${n.tiep} sao lên bậc ${n.bac + 1}` : ' · bậc cao nhất'}</span></li>`).join('');
    const phong = Object.keys(c.phong).map((id) => { const o = c.phong[id], t = TRANG[id];
      return `<li class="rp-phong${o.mo ? ' is-mo' : ''}"><b>${esc(TEN_PHONG[id])}</b>${o.mo
        ? `<span>Đã mở ở khu sau trường.</span><a class="ar-btn" href="${t[0]}">${esc(t[1])}</a>`
        : `<span>Mở khi nhánh ${esc(o.ten)} đạt bậc ${o.can}.</span>`}</li>`; }).join('');
    const linhVat = Object.keys(p.owned || {}).length;
    return `<section class="rp-dau">
        <div class="rp-ten"><span class="rp-cap">Cấp ${c.cap}</span><div><h3>${esc(a.nickName())}</h3><p>${esc(c.danhHieu)}</p></div></div>
        <div class="rp-xp"><div class="rp-thanh" role="progressbar" aria-label="Kinh nghiệm" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(c.phan * 100)}"><i style="width:${(c.phan * 100).toFixed(1)}%"></i></div>
          <p>${c.xp} kinh nghiệm${con ? ` · còn ${con} câu đúng nữa lên cấp ${c.cap + 1}` : ' · cấp cao nhất'}</p></div>
        <p class="rp-ghi">Mỗi câu đúng được 1 kinh nghiệm, mỗi sao Hành trình được ${R().SAO_XP}. Cấp chỉ để em thấy mình tiến bộ, không cộng điểm bài kiểm tra.</p>
      </section>
      <section class="rp-tui"><h3>Túi đồ</h3><ul>
        <li><b>${p.coins || 0}</b><span>xu</span></li><li><b>${p.tickets || 0}</b><span>vé mở hộp</span></li><li><b>${linhVat}</b><span>linh vật</span></li></ul>
        <button type="button" class="ar-btn ar-btn-ghost" data-rp-tu>Tới Phòng thay đồ</button></section>
      <section class="rp-cay"><h3>Nhánh kỹ năng</h3><p class="rp-ghi">Mỗi nhánh là một vùng của Hành trình IC3. Thêm sao ở vùng đó để lên bậc.</p><ol>${nhanh}</ol></section>
      <section class="rp-moi"><h3>Phòng mới ở khu sau</h3><ul>${phong}</ul></section>`;
  }
  function mo() {
    const d = $('arRpg'); if (!d || !R() || !A()) return;
    $('arRpgBody').innerHTML = html();
    if (!d.open) d.showModal();
  }
  /** Báo khi lên cấp, có danh hiệu mới hoặc mở phòng mới (so với lần báo trước, lưu ở p.rpg.bao). */
  function bao(cho) {
    if (!R() || !A()) return;
    const a = A(), p = a.profile(), c = R().chiSo(p);
    if (!p.rpg) p.rpg = { dung: 0 };
    const truoc = p.rpg.bao;
    const moNay = Object.keys(c.phong).filter((id) => c.phong[id].mo);
    if (!truoc) { p.rpg.bao = { cap: c.cap, mo: moNay }; a.save(); return; } /* lần đầu: ghi mốc, không báo dồn */
    const moi = moNay.filter((id) => !(truoc.mo || []).includes(id)), len = c.cap > truoc.cap;
    if (!len && !moi.length) return;
    p.rpg.bao = { cap: Math.max(c.cap, truoc.cap), mo: moNay }; a.save();
    const loi = moi.length ? `Em vừa mở ${TEN_PHONG[moi[0]]} ở khu sau trường. Đi qua lối thông giữa dãy phòng là tới.` : `Em lên cấp ${c.cap}: ${c.danhHieu}`;
    setTimeout(() => { a.toast(loi); a.sfx && a.sfx('win'); }, cho ? 2700 : 0); /* chờ dòng báo nhiệm vụ ngày tắt trước */
  }
  function moDau() {
    const d = $('arRpg'); if (!d) return;
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('[data-rp-dong]')) { d.close(); return; }
      if (e.target.closest('[data-rp-tu]')) { d.close(); const S = global.EduArenaSan; if (S && S.moThang) S.moThang('san', 'tu'); }
    });
    document.addEventListener('arena:vi', () => { if (d.open) $('arRpgBody').innerHTML = html(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', moDau); else moDau();
  global.EduArenaRpg = { mo, bao, html };
})(window);
