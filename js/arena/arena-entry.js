/* ============================================================
   js/arena/arena-entry.js — nút "Đấu trường" và dải "Sân trường" ở sảnh index.html.
   Nút mở arena.html với ĐÚNG bộ câu đang chọn ở sảnh (Chương trình / Cấp độ /
   Bài), hoặc đề giáo viên nếu trang đang mở bằng link ?de= → vào thẳng Phòng Tin học.
   Dải Sân trường: nhân vật và "Việc của em" đọc từ hồ sơ Đấu trường trên máy này
   (localStorage eduquiz_arena_v1, cùng luật arena-ban-core.js) → bấm là vào sân.
   Chỉ đọc localStorage, 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';

  const MIX = /^__RANDOM_MIX/; // "Tổng hợp" ở sảnh → Đấu trường trộn mọi chủ đề
  function arenaUrl() {
    const de = new URLSearchParams(location.search).get('de');
    if (de) return 'arena.html?de=' + encodeURIComponent(de);
    const v = (id) => (document.getElementById(id)?.value || '');
    const p = new URLSearchParams();
    if (v('categorySelect')) p.set('cat', v('categorySelect'));
    if (v('levelSelect')) p.set('lvl', v('levelSelect'));
    const mt = v('minitestSelect');
    if (mt) p.set('mt', MIX.test(mt) ? '__ALL__' : mt);
    const q = p.toString();
    return 'arena.html' + (q ? '?' + q : '');
  }
  function mount() {
    const more = document.getElementById('lobbyMoreBtn');
    if (!more || document.getElementById('arenaBtn')) return;
    const a = document.createElement('a');
    a.id = 'arenaBtn';
    a.className = 'btn-secondary arena-open';
    a.href = 'arena.html';
    a.innerHTML = '<span class="ls-t"><b>Đấu trường</b><small>Luyện bài đang chọn</small></span>';
    a.title = 'Chơi bài đang chọn theo kiểu game: Tốc độ, Săn vàng, Đua về đích, sưu tập Linh vật';
    // Cập nhật href ngay lúc bấm/trỏ chuột → luôn đúng bài đang chọn (mở tab mới bằng chuột giữa cũng đúng).
    const sync = () => { a.href = arenaUrl(); };
    ['pointerdown', 'focus', 'mouseenter'].forEach((ev) => a.addEventListener(ev, sync));
    a.addEventListener('click', sync);
    more.before(a);
    // Dòng nhỏ: tên ngắn của bài đang chọn ("Luyện Bài 18") để em biết sẽ chơi bài nào
    const ten = () => {
      const s = document.getElementById('minitestSelect'), o = s && s.selectedOptions && s.selectedOptions[0];
      const m = o && !MIX.test(s.value) && /^\s*((?:Bài|Đề|Chủ đề|Ôn tập)\s*[\w-]{1,6})\b/u.exec(o.textContent || '');
      a.querySelector('small').textContent = m ? 'Luyện ' + m[1] : 'Luyện bài đang chọn';
    };
    ['categorySelect', 'levelSelect', 'minitestSelect'].forEach((id) => document.getElementById(id)?.addEventListener('change', () => setTimeout(ten, 0)));
    const mt = document.getElementById('minitestSelect');
    if (mt) new MutationObserver(() => setTimeout(ten, 0)).observe(mt, { childList: true }); // đổi thẻ Bài học / Ôn tập… → danh sách đổ lại
    ten();
    san();
  }

  // ── Dải Sân trường: cùng nhân vật, cùng nhiệm vụ với Đấu trường ──
  const nickKey = (n) => String(n || '').trim().toLowerCase() || 'khach';
  const homNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function hoSo() {
    try {
      const s = JSON.parse(localStorage.getItem('eduquiz_arena_v1') || '{}'), ten = String(s.last || '').trim();
      return { ten, p: (s.players && s.players[nickKey(ten)]) || {} };
    } catch (e) { return { ten: '', p: {} }; }
  }
  function san() {
    const BC = global.EduArenaBanCore, B = global.EduArenaBan, col = document.querySelector('.lobby-col-more');
    if (!BC || !B || !col || document.getElementById('lobbySan')) return;
    const { ten, p } = hoSo(), d = p.daily && p.daily.day === homNay() ? p.daily.correct || 0 : 0;
    const nv = BC.nhiemVu(p, { correct: Math.min(20, d), goal: 20 });
    const a = document.createElement('a');
    a.id = 'lobbySan';
    a.className = 'ls-san';
    a.href = 'arena.html';
    a.innerHTML = `<span class="ls-em" aria-hidden="true">${B.head(BC.lookOf(p, ten || 'Em'))}</span>`
      + `<span class="ls-chu"><b>Sân trường</b><span></span></span><span class="ls-di">Vào sân</span>`;
    a.querySelector('.ls-chu span').textContent = (nv.phong ? 'Việc của em: ' : '') + nv.viec;
    a.title = 'Mở Đấu trường ở Sân trường: Lớp học, Phòng Tin học, Thư viện, Phòng Truyền thống';
    col.prepend(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  global.EduArenaEntry = { arenaUrl };
})(window);
