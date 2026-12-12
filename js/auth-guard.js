/* ============================================================
   js/auth-guard.js
   Chặn truy cập trang cho tới khi xác định được người dùng đã đăng
   nhập VÀ có vai trò phù hợp. Dùng trên các trang quản trị (dashboard,
   image-manager, admin-users...).

   Cách dùng — khai báo TRƯỚC khi nạp script này:
     <script>window.EDU_ALLOWED_ROLES = ['admin','teacher'];</script>
     <script src="js/firebase-config.js"></script>
     <script src="js/auth.js"></script>
     <script src="js/auth-guard.js"></script>

   Trang sẽ được ẩn (bằng cách thêm class "edu-guard-locked" vào <html>)
   cho tới khi guard xác nhận hợp lệ, lúc đó class được gỡ và sự kiện
   "edu:ready" được bắn ra kèm { user, profile }.

   MÀN HÌNH CHỜ/TỪ CHỐI — dùng đúng ảnh động người dùng cung cấp (img/anim/):
   loading.gif cho lúc "đang kiểm tra đăng nhập", 404.gif (nhân vật hang
   động) cho lúc "từ chối truy cập" — khung màn hình (#edu-guard-screen)
   phóng to hơn bản trước để ảnh rõ hơn.
   ============================================================ */
(function () {
  'use strict';

  const allowedRoles = window.EDU_ALLOWED_ROLES || ['admin', 'teacher', 'student'];
  document.documentElement.classList.add('edu-guard-locked');

  // CSS ẩn toàn bộ nội dung trong lúc chờ xác thực, tránh "nháy" nội dung nhạy cảm
  const style = document.createElement('style');
  style.textContent = `
    html.edu-guard-locked body { visibility: hidden !important; }
    #edu-guard-overlay {
      position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center;
      justify-content: center; overflow: hidden;
      font-family: 'Baloo 2', sans-serif; visibility: visible !important;
      color: #333;
      /* 10/2026: nền phẳng cùng màu --bg như login.html (trước là nền pastel
         loang màu trôi). */
      background: #f3f5fc;
    }
    /* Kích thước card/khung ảnh dùng clamp() để to hơn hẳn bản trước
       (theo đúng vùng khung vàng người dùng khoanh — to gần gấp đôi)
       nhưng vẫn RESPONSIVE: co giãn theo vw giữa 1 mức sàn (không nhỏ
       hơn bản gốc) và 1 mức trần (không to vượt quá trên màn hình lớn),
       + có media query riêng cho di động ở dưới để không bị to quá tay
       trên màn hình hẹp. */
    #edu-guard-card {
      position: relative; z-index: 1;
      display: flex; flex-direction: column; align-items: center; gap: .9rem;
      padding: clamp(2.1rem, 4vw, 3.1rem) clamp(2rem, 4vw, 2.9rem);
      background: #fff;
      border-radius: 18px;
      box-shadow: 0 0 0 1px #e1e6f4, 0 8px 24px rgba(16,24,40,.06);
      animation: edu-guard-card-in .45s cubic-bezier(.16,1,.3,1) both;
      width: 100%;
      max-width: clamp(460px, 62vw, 760px);
      margin: 0 1.2rem;
      box-sizing: border-box;
    }
    @keyframes edu-guard-card-in {
      from { opacity: 0; transform: translateY(16px) scale(.96) }
      to   { opacity: 1; transform: translateY(0) scale(1) }
    }
    /* Khung "màn hình" phẳng (nền nhạt + viền mảnh, không bóng lõm neumorphism) chứa
       ảnh/video minh họa — dùng chung cho cả 2 trạng thái chờ/từ chối,
       chỉ đổi nội dung media bên trong qua crossfade (xem #edu-guard-media
       + hàm swapMedia trong JS). */
    #edu-guard-screen {
      position: relative; width: 100%; max-width: 260px; aspect-ratio: 4 / 3; /* màn chờ: hình SVG nhỏ, tự vẽ */
      border-radius: 16px; overflow: hidden;
      background: #f4f6fb;
      border: 1px solid #e1e6f4;
      display: flex; align-items: center; justify-content: center;
    }
    #edu-guard-screen.is-denied { max-width: clamp(360px, 52vw, 640px); } /* ảnh 404 giữ cỡ lớn như trước */
    #edu-guard-media {
      width: 100%; height: 100%; object-fit: contain;
      animation: edu-guard-media-in .4s cubic-bezier(.16,1,.3,1) both;
    }
    @keyframes edu-guard-media-in {
      from { opacity: 0; transform: scale(.94) }
      to   { opacity: 1; transform: scale(1) }
    }
    #edu-guard-screen.denied-shake { animation: edu-guard-shake .5s ease; }
    @keyframes edu-guard-shake {
      0%, 100% { transform: translateX(0) }
      20%      { transform: translateX(-6px) }
      40%      { transform: translateX(5px) }
      60%      { transform: translateX(-4px) }
      80%      { transform: translateX(3px) }
    }
    /* 3 chấm loading dùng ĐÚNG bộ 3 màu thương hiệu IIG (cam/xanh lá/xanh
       dương — đồng bộ .btn-submit + .tab-indicator trong css/login.css),
       nảy lệch pha thay cho vòng xoay spinner cũ. */
    #edu-guard-dots { display: flex; gap: .4rem; }
    #edu-guard-dots span {
      width: 8px; height: 8px; border-radius: 50%;
      animation: edu-guard-dot 1.1s ease-in-out infinite both;
    }
    #edu-guard-dots span:nth-child(1) { background: #5d933d; animation-delay: 0s }
    #edu-guard-dots span:nth-child(2) { background: #ff8f1f; animation-delay: .15s }
    #edu-guard-dots span:nth-child(3) { background: #2f40b2; animation-delay: .3s }
    @keyframes edu-guard-dot {
      0%, 80%, 100% { transform: translateY(0); opacity: .5 }
      40%           { transform: translateY(-7px); opacity: 1 }
    }
    #edu-guard-overlay .msg {
      font-weight: 700; font-size: clamp(.92rem, 1.4vw, 1.08rem); color: #555; text-align: center;
      line-height: 1.45; animation: edu-guard-msg-in .4s .1s cubic-bezier(.16,1,.3,1) both;
    }
    @keyframes edu-guard-msg-in {
      from { opacity: 0; transform: translateY(6px) }
      to   { opacity: 1; transform: translateY(0) }
    }
    /* Nút chính navy đặc như nút "Đăng nhập" ở login.html (không gradient 3 màu, không bóng
       phát sáng). File này tự viết CSS riêng (chạy trước khi theme.css tải xong) nên không dùng
       được var(--purple): đổi màu thương hiệu thì sửa cả css/login.css + css/theme.css. */
    #edu-guard-overlay .btn {
      background: #2f40b2;
      color: #fff; border: none; border-radius: 10px; padding: clamp(.7rem, 1.4vw, .85rem) clamp(1.4rem, 3vw, 1.7rem);
      font-weight: 800; font-size: clamp(.88rem, 1.3vw, .98rem); cursor: pointer; font-family: inherit;
      transition: background-color .15s ease;
      animation: edu-guard-msg-in .4s .2s cubic-bezier(.16,1,.3,1) both;
    }
    #edu-guard-overlay .btn:hover { background: #24338f; }
    #edu-guard-overlay .btn:focus-visible { outline: 3px solid #ff8f1f; outline-offset: 2px; }
    /* Di động — quay lại kích thước gốc (không dùng clamp trần lớn) để
       card/khung ảnh không choán hết màn hình nhỏ, vẫn chừa lề thoáng. */
    @media (max-width: 560px) {
      #edu-guard-card { max-width: calc(100% - 2.4rem); padding: 1.8rem 1.4rem; border-radius: 22px; }
      #edu-guard-screen { max-width: 100%; }
      #edu-guard-overlay .msg { font-size: .88rem; }
      #edu-guard-overlay .btn { font-size: .84rem; padding: .65rem 1.3rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      #edu-guard-overlay::before, #edu-guard-card, #edu-guard-media, #edu-guard-screen,
      #edu-guard-dots span, #edu-guard-overlay .msg, #edu-guard-overlay .btn {
        animation: none !important; transition: none !important;
      }
    }
  `;
  document.head.appendChild(style);

  // Dựng bằng createElement + gán thuộc tính trực tiếp thay vì innerHTML
  // string (img chèn qua innerHTML ở 1 số trình duyệt/điều kiện không
  // tự hiện ngay) — cách này đáng tin cậy hơn.
  function buildImg(src) {
    const el = document.createElement('img');
    el.id = 'edu-guard-media';
    el.alt = '';
    el.src = src;
    return el;
  }

  const overlay = document.createElement('div');
  overlay.id = 'edu-guard-overlay';
  overlay.innerHTML = `
    <div id="edu-guard-card">
      <div id="edu-guard-screen"></div>
      <div class="msg">Đang kiểm tra đăng nhập...</div>
    </div>`;
  overlay.querySelector('#edu-guard-screen').appendChild(buildImg('img/guard-loading.svg'));
  // Chỉ gắn nếu CHƯA mở khoá: đăng nhập có thể được xác nhận trước DOMContentLoaded (phiên
  // có sẵn, máy nhanh) — unlock() gỡ overlay lúc nó chưa nằm trong trang, rồi gắn vào sau
  // sẽ che kín dashboard mãi ở "Đang kiểm tra đăng nhập...".
  document.addEventListener('DOMContentLoaded', () => { if (!unlockedUid) document.body.appendChild(overlay); });

  function showDenied(message, needsSignOut) {
    const btnLabel = needsSignOut ? 'Đăng xuất & về trang đăng nhập' : 'Về trang đăng nhập';
    // Tìm trong overlay (không qua document): auth có thể trả lời TRƯỚC DOMContentLoaded,
    // lúc overlay chưa gắn vào trang → getElementById trả null và trang kẹt ở màn chờ.
    const card = overlay.querySelector('#edu-guard-card');
    card.innerHTML = `
      <div id="edu-guard-screen"></div>
      <div class="msg">${message}</div>
      <button class="btn" id="edu-guard-back">${btnLabel}</button>`;
    const screen = overlay.querySelector('#edu-guard-screen');
    screen.classList.add('is-denied');
    screen.appendChild(buildImg('img/anim/404.webp'));
    // Rung nhẹ khung màn hình 1 lần khi vừa hiện lỗi, rồi tự tắt animation
    // (khỏi lặp lại mỗi lần re-render) — báo hiệu "có gì đó sai" rõ ràng
    // hơn là đứng yên hoàn toàn.
    screen.classList.add('denied-shake');
    screen.addEventListener('animationend', () => screen.classList.remove('denied-shake'), { once: true });
    const back = async () => {
      // QUAN TRỌNG: phải đăng xuất trước khi quay về login.html — nếu không,
      // login.html sẽ thấy phiên đăng nhập cũ vẫn còn, tự động điều hướng
      // ngược lại trang này, và trang này lại từ chối → tạo vòng lặp
      // "đẩy ra đẩy vào" vô hạn, khiến người dùng không thể đổi tài khoản.
      if (needsSignOut && window.EduAuth) {
        try { await EduAuth.logoutUser(); } catch (e) { /* ignore */ }
      }
      window.location.href = 'login.html?next=' + encodeURIComponent(location.pathname + location.search);
    };
    overlay.querySelector('#edu-guard-back')?.addEventListener('click', back);
    document.documentElement.classList.remove('edu-guard-locked');
    overlay.style.visibility = 'visible';
  }

  // onAuthStateChanged có thể bắn lại cho CÙNG 1 người dùng (khôi phục phiên, đổi trạng thái
  // mạng/App Check...). Nếu cứ bắn lại "edu:ready" thì mọi trang chạy lại toàn bộ khởi tạo
  // (dashboard nhảy về "Đang tải...", tải lại dữ liệu, gắn thêm listener) — trông như bị
  // reload. Chỉ mở khoá + bắn sự kiện MỘT lần cho mỗi tài khoản.
  let unlockedUid = null;

  // ── F5 liên tục (08/11/2026) ──
  // Đo (scripts/measure-firestore/burst.py): F5 8 lần lúc trang đang tải = mỗi lần gửi truy vấn (đã tính phí) rồi chết trước
  // khi kịp lưu bản đệm — Lịch dạy 8 × ~250 lượt, Quản lý tài khoản 8 × ~3.000. Trang này vừa được mở lại trong cùng tab
  // cách < RAPID_RELOAD_MS → hoãn "edu:ready" (lúc các trang bắt đầu đọc dữ liệu) thêm RELOAD_SETTLE_MS: bấm F5 dồn dập
  // không tốn lượt nào, chỉ lần tải cuối mới đọc. Mở trang bình thường không bị chậm.
  const RAPID_RELOAD_MS = 4000;
  const RELOAD_SETTLE_MS = 1500;
  const settleMs = (() => {
    const key = 'edu:guard:lastLoad:' + location.pathname;
    let prev = 0;
    try {
      prev = Number(sessionStorage.getItem(key)) || 0;
      sessionStorage.setItem(key, String(Date.now()));
    } catch (e) { return 0; }
    const gap = Date.now() - prev;
    return prev && gap >= 0 && gap < RAPID_RELOAD_MS ? RELOAD_SETTLE_MS : 0;
  })();

  function unlock(user, profile) {
    if (unlockedUid === user.uid) {
      window.EduCurrentUser = user;
      window.EduCurrentProfile = profile;
      return;
    }
    unlockedUid = user.uid;
    window.EduCurrentUser = user;
    window.EduCurrentProfile = profile;
    // Chờ mọi <script> đồng bộ của trang chạy xong mới mở khoá + bắn "edu:ready". Hồ sơ lấy từ
    // cache phiên (vừa mở trang quản trị khác) → onAuthReady có thể xong TRƯỚC khi các script
    // nạp sau auth-guard.js (vd. js/coordinator/dashboard.js) kịp gắn listener → trang treo
    // mãi ở "Đang tải dữ liệu..." (thấy thật trên coordinator-dashboard, 26/10/2026).
    const fire = () => {
      document.documentElement.classList.remove('edu-guard-locked');
      overlay.remove();
      window.dispatchEvent(new CustomEvent('edu:ready', { detail: { user: window.EduCurrentUser, profile: window.EduCurrentProfile } }));
    };
    const go = settleMs ? () => setTimeout(fire, settleMs) : fire;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
    else go();
  }

  function boot() {
    if (!window.EduFirebase || !window.EduAuth) {
      console.error('[EduGuard] Thiếu firebase-config.js / auth.js — phải nạp trước auth-guard.js');
      return;
    }
    EduAuth.onAuthReady((user, profile) => {
      if (!user) {
        setTimeout(() => showDenied('Bạn cần đăng nhập để xem trang này.', false), 300);
        return;
      }
      if (!profile) {
        setTimeout(() => showDenied('Không tìm thấy hồ sơ tài khoản. Liên hệ quản trị viên.', true), 300);
        return;
      }
      if (!allowedRoles.includes(profile.role)) {
        setTimeout(() => showDenied('Tài khoản của bạn không có quyền truy cập trang này.', true), 300);
        return;
      }
      if (profile.role === 'teacher' && profile.approved === false) {
        setTimeout(() => showDenied('Tài khoản giáo viên của bạn đang chờ quản trị viên duyệt.', true), 300);
        return;
      }
      unlock(user, profile);
    });
  }

  boot();
})();
