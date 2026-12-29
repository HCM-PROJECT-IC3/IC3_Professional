// Tiện ích chung cho các bộ E2E.

/** Ghi localStorage cho origin của app (mở /app/ trước để có đúng origin). */
// Trang chủ bắt xác minh mã trường (roster.mode = 'school-code'): mặc định mọi bộ coi như học sinh ĐÃ nhập mã của 1 trường
// giả (tên giả, không dùng danh sách thật). Bộ nào cần "chưa có mã" thì truyền eduquiz_school_code_v1: null.
export const TEST_SCHOOL = { code: 'TESTAA', data: { school: 'TH Thử Nghiệm', classes: {
  '3A1': ['An', 'Bảo', 'Chi'], '4A1': ['Nguyễn Minh An', 'Lê Hà', 'Phạm Khoa'], '4A2': ['Đỗ Lan', 'Vũ Nam'],
  '5A1': ['Hồ Phúc', 'Trịnh Quân'], '5A2': ['Trần Bảo Bình', 'Mai Sơn'], '6A1': ['Lê Minh An', 'Ngô Tâm'] } } };

export async function seed(p, base, data, { clear = true } = {}) {
  await p.goto(base + 'app/', { waitUntil: 'networkidle0' });
  const d = clear ? Object.assign({ eduquiz_school_code_v1: TEST_SCHOOL }, data) : data;
  await p.evaluate((d, c) => {
    if (c) localStorage.clear();
    for (const [k, v] of Object.entries(d)) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }
  }, d, clear);
}

/** Mở 1 trang và chờ "ổn định": DOM xong, rồi mạng rảnh 500 ms (tối đa 15 s, KHÔNG bắt buộc).
 *  networkidle0 không dùng được cho trang nhúng khung bên thứ ba giữ kết nối mãi (tai-lieu-nam-hoc.html nhúng
 *  PowerPoint Online: "load" ~28 s, mạng không bao giờ rảnh) — mã của trang vẫn chạy xong, lỗi JS vẫn bắt được. */
export async function gotoSettled(p, url) {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await p.waitForNetworkIdle({ idleTime: 500, timeout: 15000 }).catch(() => {});
}

/** Mở 1 route của app (nạp lại trang để index.html áp theme + đọc localStorage từ đầu). */
export async function openApp(p, base, hash) {
  await p.goto(base + 'app/' + hash, { waitUntil: 'networkidle0' });
  await p.reload({ waitUntil: 'networkidle0' });
}

/** Giá trị số của 1 thẻ số liệu theo nhãn (StatCard: <p>nhãn</p><p>giá trị</p>). */
export function stat(p, label) {
  return p.evaluate((l) => [...document.querySelectorAll('main p')].find((e) => e.textContent === l)?.nextElementSibling?.textContent ?? null, label);
}

export const mainText = (p) => p.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ') || '');
export const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth);

/** Host Firebase có tính lượt / dữ liệu (Firestore, Auth REST, token, installations).
 *  KHÔNG tính: www.gstatic.com (file SDK tĩnh), fonts.googleapis.com (phông chữ). */
export const firebaseHosts = (p) =>
  [...p.external].filter((h) => /^(firestore|identitytoolkit|securetoken|firebaseinstallations|firebase)\.googleapis\.com$|\.firebaseio\.com$/.test(h));

/**
 * Thay js/auth.js bằng bản giả: EduAuth.onAuthReady trả user/profile cho sẵn, KHÔNG đọc users/{uid}.
 * `patch` chạy ngay trước callback (sau khi mọi file js/ cũ đã nạp) — dùng để thay hàm tải dữ liệu bằng dữ liệu giả.
 */
export async function stubAuth(p, base, profile, patch = '') {
  // app 2.0 đăng ký sw.js → request js/auth.js đi QUA service worker, chặn ở tầng trang không bắt được.
  // Bỏ qua SW chỉ trong các kịch bản đăng nhập giả; sw.js thật được kiểm ở suites/offline.mjs.
  await p.setBypassServiceWorker(true);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    if (r.url() === base + 'js/auth.js') {
      return r.respond({
        status: 200,
        contentType: 'text/javascript',
        body: `window.EduAuth = { ROLE_LABEL: {}, logoutUser: async () => { window.__loggedOut = true; },
          onAuthReady(cb) { const chay = () => setTimeout(() => { ${patch}
            cb(${profile ? `{ uid: ${JSON.stringify(profile.uid || 'u1')}, email: 'test@example.test' }, ${JSON.stringify(profile)}` : 'null, null'}); }, 50);
            /* Máy chậm: các file js/ sau auth.js chưa nạp xong thì chờ, nếu không patch bị bỏ qua. */
            if (${!!patch} && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay, { once: true }); else chay(); } };`,
      });
    }
    r.continue();
  });
}

/** Đặt sẵn EduFirebaseLoader giả (ma: mã gán window.EduFirebaseLoader) trước mọi mã của trang và không cho ghi đè.
 *  Chặn theo tên file firebase-loader.js không đủ: bản rút gọn (E2E_ROOT=dist-hosting) gộp file đó vào bundles/. */
export const gaLoader = (p, ma) => p.evaluateOnNewDocument(`${ma}
  { const gia = window.EduFirebaseLoader; Object.defineProperty(window, 'EduFirebaseLoader', { configurable: true, get: () => gia, set() {} }); }`);

/** Ghi bản đệm IndexedDB bằng CHÍNH js/services/data-cache-service.js (đúng định dạng trang cũ lưu).
 *  entries: [[key, value, persist]] — persist=true: bản lưu bền (qua nhiều phiên). */
export async function seedCache(p, base, entries) {
  await p.goto(base + 'app/', { waitUntil: 'networkidle0' });
  await p.addScriptTag({ url: base + 'js/services/data-cache-service.js' });
  await p.evaluate(async (list) => {
    for (const [k, v, persist] of list) await window.EduDataCache.setAsync(k, v, 12 * 3600e3, persist !== false);
  }, entries);
}

/** Đợi cổng nhân sự xong (gồm hoãn 1,5 giây chống F5 dồn dập khi mở lại trang < 4 giây). */
export async function waitStaff(p) {
  await p.waitForFunction(() => {
    const t = document.querySelector('main')?.innerText || '';
    return t && !/Đang kiểm tra đăng nhập/.test(t);
  }, { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 300));
}
