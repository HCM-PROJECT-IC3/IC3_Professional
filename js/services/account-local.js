/* ============================================================
   js/services/account-local.js — dữ liệu RIÊNG của từng tài khoản trên máy dùng chung (phòng tin, máy trường).

   Bộ đề tự soạn, bản nháp Soạn đề, key AI cá nhân, phiếu giao bài trước đây nằm chung 1 khoá localStorage cho
   cả máy: giáo viên B đăng nhập sau giáo viên A thấy nguyên bộ đề (kèm tên trường, tên lớp) và key AI của A.
   Nay mỗi lần một tài khoản KHÁC đăng nhập ("edu:ready"): cất dữ liệu của người trước vào ngăn riêng
   (edu_local_vault_v1[uid]) rồi trả lại ngăn của người vừa đăng nhập. Code cũ vẫn đọc/ghi đúng các khoá cũ.
   Dữ liệu có từ trước (chưa gắn chủ) thuộc về tài khoản đăng nhập đầu tiên.
   0 lượt Firebase, 0 lượt Apps Script — chỉ localStorage.
   Nạp NGAY SAU js/auth-guard.js (trước các script dùng các khoá này) để chạy trước khi trang vẽ.
   ============================================================ */
(function (global) {
  'use strict';

  const KEYS = ['ic3_custom_sets', 'ic3_exam_builder_draft', 'eduquiz_ai_v1', 'eduquiz_assign_v1', 'edu_exam_sets_cache_v1'];
  const OWNER = 'edu_local_owner';
  const VAULT = 'edu_local_vault_v1';

  /** Đổi ngăn sang tài khoản uid. → true nếu dữ liệu trên máy vừa đổi (trang cần vẽ lại). */
  function switchTo(uid, ls) {
    ls = ls || global.localStorage;
    if (!uid || !ls) return false;
    const owner = ls.getItem(OWNER);
    if (owner === uid) return false;
    if (!owner) { ls.setItem(OWNER, uid); return false; } // dữ liệu cũ chưa gắn chủ → của người đầu tiên
    let vault = {};
    try { vault = JSON.parse(ls.getItem(VAULT) || '{}') || {}; } catch (e) { vault = {}; }
    const out = {};
    KEYS.forEach((k) => { const v = ls.getItem(k); if (v != null) out[k] = v; ls.removeItem(k); });
    if (Object.keys(out).length) vault[owner] = out; else delete vault[owner];
    const mine = vault[uid] || {};
    delete vault[uid];
    // Ghi ngăn cất trước, rồi mới trả dữ liệu ra: bộ nhớ đầy giữa chừng cũng không mất dữ liệu của ai
    ls.setItem(VAULT, JSON.stringify(vault));
    Object.keys(mine).forEach((k) => { try { ls.setItem(k, mine[k]); } catch (e) { /* đầy: phần này nằm lại trong ngăn */ vault[uid] = vault[uid] || {}; vault[uid][k] = mine[k]; } });
    if (vault[uid]) ls.setItem(VAULT, JSON.stringify(vault));
    ls.setItem(OWNER, uid);
    return true;
  }

  function onReady(ev) {
    const uid = ev && ev.detail && ev.detail.user && ev.detail.user.uid;
    let changed = false;
    try { changed = switchTo(uid); } catch (e) { changed = false; }
    if (!changed) return;
    // Trang đã đọc dữ liệu cũ lúc nạp script → vẽ lại từ ngăn mới
    try { if (typeof global.refreshSetsFromStorage === 'function') global.refreshSetsFromStorage(); } catch (e) { /* bỏ qua */ }
    global.dispatchEvent(new CustomEvent('edu:account-local', { detail: { uid } }));
  }

  if (global.addEventListener) global.addEventListener('edu:ready', onReady);
  global.EduAccountLocal = { switchTo, KEYS, OWNER, VAULT };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.EduAccountLocal;
})(typeof window !== 'undefined' ? window : globalThis);
