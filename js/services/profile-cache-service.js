/* ============================================================
   js/services/profile-cache-service.js
   Cache BỀN (IndexedDB) + ĐỒNG BỘ DELTA cho collection "gvlab_profiles"
   (ảnh đại diện/trạng thái/tiểu sử của Trang Social Media).

   VÌ SAO CẦN FILE NÀY:
   portfolio.js và teaching-schedule.js trước đây đọc NGUYÊN collection
   gvlab_profiles MỖI lần mở trang (mỗi hồ sơ kèm avatar base64 tới
   ~300KB) — N lượt đọc + vài MB băng thông/lần F5. dashboard-page.js,
   teacher/dashboard.js, teaching-schedule.js còn đọc thêm 1 document
   gvlab_profiles/{uid} chỉ để hiện avatar trên topbar.

   CÁCH LÀM:
   - Lần đầu: đọc toàn bộ 1 lần, lưu vào IndexedDB (localStorage ~5MB
     không đủ chứa avatar base64).
   - Các lần sau: chỉ hỏi Firestore những hồ sơ có updatedAt MỚI HƠN mốc
     đã đồng bộ (portfolio.js luôn ghi updatedAt = serverTimestamp() khi
     lưu hồ sơ) → thường chỉ tốn 1 lượt đọc (query rỗng vẫn tính 1).
   - Trong FRESH_MS sau lần đồng bộ gần nhất: KHÔNG gọi mạng.
   - Mỗi FULL_RESYNC_MS đọc lại toàn bộ 1 lần để bắt hồ sơ bị xoá/hồ sơ
     cũ chưa có updatedAt.
   IndexedDB bị chặn (ẩn danh Safari...) → tự lùi về cache trong RAM.

   Nạp file này SAU js/firebase-config.js.
   ============================================================ */
(function (global) {
  'use strict';

  const COLLECTION = 'gvlab_profiles';
  const FRESH_MS = 2 * 60 * 1000;
  const FULL_RESYNC_MS = 7 * 24 * 60 * 60 * 1000; // sửa hồ sơ đã có updatedAt → delta thấy; đọc toàn bộ chỉ để bắt hồ sơ bị xoá
  const SINGLE_TTL_MS = 10 * 60 * 1000;
  const MISSING_TTL_MS = 6 * 60 * 60 * 1000; // uid chưa có hồ sơ (chỉ ảnh hưởng ảnh đại diện)

  const IDB_NAME = 'eduProfileCache';
  const IDB_STORE = 'kv';
  const IDB_KEY = COLLECTION;

  function emptyState() {
    // docs: uid -> dữ liệu hồ sơ (Timestamp đã đổi sang mili-giây)
    // docAt: uid -> lúc đọc lẻ 1 document (khi chưa có bản đọc toàn bộ)
    // watermark: updatedAt lớn nhất (giờ SERVER) đã thấy — mốc cho delta
    return { docs: {}, docAt: {}, watermark: 0, syncedAt: 0, fullAt: 0 };
  }

  // ── IndexedDB tối giản (1 store key-value) ──
  let idbPromise = null;
  function openIdb() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve) => {
      try {
        const req = global.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (e) { resolve(null); }
    });
    return idbPromise;
  }

  async function idbGet() {
    const idb = await openIdb();
    if (!idb) return null;
    return new Promise((resolve) => {
      try {
        const req = idb.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(IDB_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  }

  async function idbPut(value) {
    const idb = await openIdb();
    if (!idb) return;
    // Chờ ghi xong (tab khác đang đợi khoá sẽ đọc lại ngay sau đó)
    await new Promise((resolve) => {
      try {
        const tx = idb.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, IDB_KEY);
        tx.oncomplete = tx.onerror = tx.onabort = () => resolve();
      } catch (e) { resolve(); /* hết quota/bị chặn — cache RAM vẫn chạy */ }
    });
  }

  let statePromise = null;
  function loadState() {
    if (!statePromise) {
      statePromise = idbGet().then((s) => {
        if (!s || !s.docs) return emptyState();
        // Bản đệm lưu trước khi có bộ lọc ảnh: lọc lại lúc đọc
        Object.keys(s.docs).forEach((uid) => { const d = s.docs[uid]; if (d && d.avatar) d.avatar = anhAnToan(d.avatar); });
        return Object.assign(emptyState(), s);
      });
    }
    return statePromise;
  }

  function saveState(state) { return idbPut(state); }

  /** Ảnh do người dùng gửi lên chỉ được là ảnh base64. Chuỗi khác (vd chứa dấu " để chèn thuộc tính HTML) → ''. */
  function anhAnToan(s) {
    return typeof s === 'string' && /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(s) ? s : '';
  }

  function toMillis(v) {
    return v && typeof v.toMillis === 'function' ? v.toMillis() : null;
  }

  /** Đổi Timestamp → mili-giây để lưu được vào IndexedDB (structured clone
   *  làm mất prototype Timestamp) và so sánh mốc delta. */
  function toPlain(data) {
    const out = {};
    Object.keys(data || {}).forEach((k) => {
      const ms = toMillis(data[k]);
      out[k] = ms !== null ? ms : data[k];
    });
    if ('avatar' in out) out.avatar = anhAnToan(out.avatar);
    return out;
  }

  function db() {
    if (!global.EduFirebase || !global.EduFirebase.db) throw new Error('[EduProfileCache] Firestore chưa sẵn sàng.');
    return global.EduFirebase.db;
  }

  function absorb(state, snap) {
    snap.forEach((doc) => {
      const data = toPlain(doc.data());
      state.docs[doc.id] = data;
      if (typeof data.updatedAt === 'number' && data.updatedAt > state.watermark) state.watermark = data.updatedAt;
    });
  }

  async function fullSync(state) {
    const snap = await db().collection(COLLECTION).limit(500).get();
    if (global.EduFirebase.countSnap) global.EduFirebase.countSnap('gvlab_profiles (toàn bộ)', snap);
    const fresh = emptyState();
    absorb(fresh, snap);
    fresh.syncedAt = fresh.fullAt = Date.now();
    return fresh;
  }

  async function deltaSync(state) {
    const since = firebase.firestore.Timestamp.fromMillis(state.watermark);
    const snap = await db().collection(COLLECTION).where('updatedAt', '>', since).limit(500).get();
    if (global.EduFirebase.countSnap) global.EduFirebase.countSnap('gvlab_profiles (thay đổi)', snap);
    absorb(state, snap);
    state.syncedAt = Date.now();
    return state;
  }

  let inflight = null;

  /**
   * Toàn bộ hồ sơ: { uid: { avatar, status, bio, updatedAt(ms), ... } }.
   * @param {{force?: boolean}} [opts] force=true → đọc lại toàn bộ từ Firestore.
   */
  function getAll(opts) {
    const force = !!(opts && opts.force);
    if (inflight && !force) return inflight;
    const C = global.EduDataCache;
    // Mở DỒN (08/11/2026): nhiều tab cùng mở khi bản đệm trống → 1 tab đọc gvlab_profiles (ảnh tới ~300KB/hồ sơ), tab
    // khác đợi khoá rồi đọc lại bản đệm vừa lưu.
    const lock = C && C.exclusive ? (fn) => C.exclusive('gvlab_profiles', fn) : (fn) => fn();
    const run = (async () => {
      const state = await loadState();
      if (!force && state.fullAt && Date.now() - state.syncedAt < FRESH_MS) return state.docs;
      return lock(() => sync(force));
    })();
    inflight = run;
    run.then(() => { if (inflight === run) inflight = null; }, () => { if (inflight === run) inflight = null; });
    return run;
  }

  async function sync(force) {
    statePromise = null; // đọc lại từ IndexedDB: tab khác có thể vừa lưu trong lúc chờ khoá
    let state = await loadState();
    const now = Date.now();
    if (!force && state.fullAt && now - state.syncedAt < FRESH_MS) return state.docs;
    if (force || !state.fullAt || now - state.fullAt > FULL_RESYNC_MS) {
      state = await fullSync(state);
    } else {
      try {
        state = await deltaSync(state);
      } catch (e) {
        console.warn('[EduProfileCache] Đồng bộ delta lỗi, đọc lại toàn bộ:', e.message);
        state = await fullSync(state);
      }
    }
    statePromise = Promise.resolve(state);
    await saveState(state);
    return state.docs;
  }

  /**
   * 1 hồ sơ theo uid (vd. avatar trên topbar). Đã có bản đọc toàn bộ thì
   * dùng getAll() (0 lượt đọc nếu còn mới, ~1 lượt nếu cần delta); chưa có
   * thì đọc đúng 1 document và nhớ trong SINGLE_TTL_MS.
   */
  async function get(uid) {
    if (!uid) return null;
    if (inflight) return (await inflight)[uid] || null;
    const state = await loadState();
    if (state.fullAt) return (await getAll())[uid] || null;
    // Nhớ cả kết quả "chưa có hồ sơ" (đa số giáo viên chưa tạo Trang Social Media): trước đây
    // chỉ nhớ khi CÓ hồ sơ → mỗi lần mở ic3-dashboard/teacher-dashboard/teaching-schedule tốn
    // 1 lượt đọc. Chính người đó tạo hồ sơ thì put() cập nhật cache ngay.
    const age = Date.now() - (state.docAt[uid] || 0);
    if (state.docAt[uid] && (state.docs[uid] ? age < SINGLE_TTL_MS : age < MISSING_TTL_MS)) return state.docs[uid] || null;
    const snap = await db().collection(COLLECTION).doc(uid).get();
    const data = snap.exists ? toPlain(snap.data()) : null;
    // Lấy lại state HIỆN TẠI (getAll() có thể vừa thay state mới trong lúc
    // chờ mạng) — ghi vào state cũ rồi lưu sẽ đè mất bản đọc toàn bộ.
    const cur = await loadState();
    if (data) cur.docs[uid] = data; else delete cur.docs[uid];
    cur.docAt[uid] = Date.now();
    saveState(cur);
    return data;
  }

  /** Cập nhật cache NGAY sau khi chính người dùng lưu hồ sơ (portfolio.js),
   *  không cần chờ lần đồng bộ sau. Các field FieldValue (serverTimestamp)
   *  bị bỏ qua — lần delta kế tiếp sẽ lấy giá trị thật từ server. */
  async function put(uid, partial) {
    if (inflight) await inflight.catch(() => {});
    const state = await loadState();
    const clean = {};
    Object.keys(partial || {}).forEach((k) => {
      const v = partial[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.isEqual === 'function') return;
      clean[k] = v;
    });
    state.docs[uid] = Object.assign({}, state.docs[uid], clean);
    state.docAt[uid] = Date.now(); // vừa ghi → bản mới nhất, get() không cần hỏi lại
    saveState(state);
  }

  global.EduProfileCache = { getAll, get, put, anhAnToan };
})(window);
