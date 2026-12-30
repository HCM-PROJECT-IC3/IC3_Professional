// Đo lượt đọc Firestore thật sự phát sinh (Firestore giả trong trình duyệt, 0 request tới Firebase thật). Thêm 13/12/2026.
// Portfolio: 2 feed (Chứng chỉ, Hoạt động) × 12 bài — mở lần đầu đọc 1 doc likes/{uid} mỗi bài; mở lại thì 0 (nhớ trên máy).
// Dữ liệu giả: 2 feed trùng mã bài (p0…p11). Feed dưới chỉ mở khi cuộn tới nên dùng lại kết quả của feed trên: 12 lượt cho 12 bài.
import { gaLoader } from './_helpers.mjs';

const FAKE = `(function(){
  window.__reads = []; // đường dẫn mỗi lần .get() 1 document / 1 truy vấn
  const posts = Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, data: () => ({ category: 'activity', title: 'Bài ' + i, text: 'Nội dung ' + i,
    authorUid: 'a1', authorName: 'Cô A', likeCount: i % 3, commentCount: 0, createdAt: { toMillis: () => Date.now() - i * 6e4, toDate: () => new Date() } }) }));
  const snapOf = (path) => /gvlab_posts$/.test(path)
    ? { empty: false, docs: posts, size: posts.length, forEach(f) { posts.forEach(f); }, docChanges: () => [] }
    : { empty: true, docs: [], size: 0, exists: false, forEach() {}, data: () => ({}), docChanges: () => [] };
  function node(path) {
    return new Proxy(function(){}, {
      get(t, k) {
        if (k === 'then') return undefined;
        if (k === 'collection' || k === 'doc') return (id) => node(path + '/' + (id || 'auto'));
        if (k === 'onSnapshot') return (next) => { setTimeout(() => next(snapOf(path)), 0); return () => {}; };
        if (k === 'get') return () => { window.__reads.push(path); return Promise.resolve(snapOf(path)); };
        if (k === 'id') return 'x'.repeat(20);
        return node(path);
      },
      apply() { return node(path); },
    });
  }
  const root = node('');
  window.EduFirebaseLoader = {
    ensure() { window.EduFirebase = { db: root, auth: root, countSnap() {} }; window.firebase = root; return Promise.resolve(window.EduFirebase); },
    hasStoredSession: () => Promise.resolve(true), newDocId: () => 'x'.repeat(20) };
})();`;
const AUTH = `window.EduAuth = { ROLE_LABEL: { teacher: 'Giáo viên' }, logoutUser: async () => {},
  onAuthReady(cb) { setTimeout(() => cb({ uid: 'gv1', email: 'gv@example.test' }, { uid: 'gv1', role: 'teacher', approved: true, name: 'Cô Thử' }), 0); } };`;

async function open(p, base) {
  await p.goto(base + 'portfolio.html', { waitUntil: 'networkidle0' });
  await p.evaluate(() => [...document.querySelectorAll('button, a')].find((b) => /Hoạt động|Xem bài đăng/.test(b.textContent))?.click());
  await new Promise((r) => setTimeout(r, 1200));
  // Khối nào cuộn tới mới đọc (js/portfolio.js § liveQuery)
  for (const x of ['#gvCertsGrid', '[data-feed="certification"]', '[data-feed="life"]']) { await p.evaluate((q) => document.querySelector(q).scrollIntoView({ block: 'start', behavior: 'instant' }), x); await new Promise((r) => setTimeout(r, 200)); }
  await new Promise((r) => setTimeout(r, 600));
  return p.evaluate(() => ({ likes: window.__reads.filter((x) => /\/likes\//.test(x)).length, all: window.__reads.length, btns: document.querySelectorAll('[data-like-btn]').length }));
}

export default async function ({ base, page, check }) {
  const p = await page({ width: 1280, height: 800 });
  await gaLoader(p, FAKE);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    const u = r.url();
    if (u === base + 'js/auth.js') return r.respond({ status: 200, contentType: 'text/javascript', body: AUTH });
    if (!u.startsWith(base)) return r.abort();
    r.continue();
  });
  const first = await open(p, base);
  const again = await open(p, base);
  console.log('    lượt đọc "đã thích" — mở lần đầu:', first.likes, '· mở lại:', again.likes, '· nút Thích:', first.btns);
  check('Portfolio: 2 feed hiện đủ 24 bài có nút Thích', first.btns === 24, first);
  check('Portfolio: mở lần đầu đọc trạng thái Thích đúng 1 lượt/bài', first.likes === 12, first);
  check('Portfolio: mở lại → 0 lượt đọc trạng thái Thích (nhớ trên máy)', again.likes === 0, again);
  check('Portfolio: không lỗi JS', !p.errors.length, p.errors);
  await p.closeAll();
}
