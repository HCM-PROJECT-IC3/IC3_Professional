/* ============================================================
   js/services/school-roster.js — danh sách lớp cho trang GIÁO VIÊN (Gọi tên, Sổ đầu bài).

   roster.mode = 'public-json' (cũ): đọc file tĩnh data/roster/students-active.json như trước.
   Các chế độ mã (school-code / class-code): file công khai không còn tên học sinh → lấy theo tài khoản:
     mySchoolCodes (đăng nhập — chỉ mã của trường được gán; Admin: mọi trường)
     → rosterBySchoolCode từng mã (máy chủ đệm sẵn, không mở Sheet, 0 Firestore).
   Nhớ trên máy 6 giờ theo tài khoản (tài khoản khác mở máy này thì bỏ bản cũ) → mở trang nhiều lần không hỏi lại.
   Kết quả cùng dạng file cũ: { students: [{ school, className, name }] }.
   ============================================================ */
(function (global) {
  'use strict';

  const KEY = 'edu_school_roster_v1';
  const MAX_AGE = 6 * 3600e3;
  const JSON_URL = 'data/roster/students-active.json';

  const mode = () => (global.EduBackend && global.EduBackend.roster && global.EduBackend.roster.mode) || 'public-json';

  /** Đợi đăng nhập xong (auth-guard bắn edu:ready) — tối đa 20 giây. */
  function signedIn() {
    if (global.EduCurrentUser) return Promise.resolve(global.EduCurrentUser);
    return new Promise((ok, fail) => {
      const t = setTimeout(() => fail(Object.assign(new Error('Chưa đăng nhập.'), { code: 'unauthenticated' })), 20000);
      global.addEventListener('edu:ready', (e) => { clearTimeout(t); ok((e.detail && e.detail.user) || global.EduCurrentUser); }, { once: true });
    });
  }

  function readCache(uid) {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      if (!c || c.uid !== uid) { if (c) localStorage.removeItem(KEY); return null; }
      if (Date.now() - c.at > MAX_AGE) return null;
      return { students: c.s.map(([school, className, name]) => ({ school, className, name })) };
    } catch (e) { return null; }
  }

  async function fromCodes() {
    const A = global.EduAppsScript;
    if (!A) throw new Error('Thiếu js/services/apps-script-client.js');
    const r = await A.call('mySchoolCodes', {}, { timeoutMs: 45e3 });
    const all = await Promise.all((r.codes || []).map((c) => A.call('rosterBySchoolCode', { code: c.code }, { auth: false, timeoutMs: 45e3 })));
    const students = [];
    all.forEach((d) => Object.keys(d.classes || {}).forEach((cls) => (d.classes[cls] || []).forEach((name) => students.push({ school: d.school, className: cls, name }))));
    return { students, codes: (r.codes || []).length };
  }

  let busy = null;
  /** → { students } — mode cũ: file tĩnh; mode mã: theo trường được gán của tài khoản đang đăng nhập. */
  async function load() {
    if (mode() === 'public-json') return (await fetch(JSON_URL, { cache: 'no-cache' })).json();
    const user = await signedIn();
    const uid = (user && user.uid) || '';
    const hit = readCache(uid);
    if (hit) return hit;
    if (!busy) {
      busy = fromCodes().then((data) => {
        try { localStorage.setItem(KEY, JSON.stringify({ uid, at: Date.now(), s: data.students.map((x) => [x.school, x.className, x.name]) })); } catch (e) { /* đầy: lần sau hỏi lại */ }
        return data;
      }).finally(() => { busy = null; });
    }
    return busy;
  }

  global.EduSchoolRoster = { load, mode };
})(typeof window !== 'undefined' ? window : globalThis);
