/* ============================================================
   js/lobby-today-lesson.js — bài vừa học · bài hôm nay · bài chuẩn bị của lớp em, và chọn sẵn bài hôm nay.
   Nguồn (js/bai-hoc/bai-hoc-core.js): 1. sổ lớp — ngày dạy và bài dạy trong sổ điểm danh; 2. phân phối chương trình của
   chính sổ đó (data/ic3/ppct-so.json, khối 3–5) + ngày trong lich-hoc.json. Em đã tự chọn bài thì không chọn đè nữa.
   Chi phí: file tĩnh + 1 lần gọi Apps Script lessonProgress cho mỗi lớp ngồi vào máy, giữ lại trên máy 3 giờ (lớp đã điểm
   danh hôm nay: 12 giờ). 0 lượt Firestore. Gọi lỗi / chưa triển khai → dùng phân phối chương trình.
   Báo cho giao diện: sự kiện 'edu:bai-hom-nay' (window); EduBaiHomNay.xem() → kế hoạch đang dùng · .chon('vua'|'nay'|'toi').
   ============================================================ */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const sel = $('minitestSelect'), level = $('levelSelect'), modes = $('mtModeToggle'), B = window.EduBaiHoc;
  if (!sel || !level || !modes || !B) return;
  const STORE = 'eduquiz_tien_do_v1', GIO = 36e5;
  let data = null, touched = false, applying = false, tienDo = null, dangGoi = false;
  const guides = {};

  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const levelKey = () => (level.options[level.selectedIndex]?.text || '').trim().replace(/\s+LV/, '__LV');
  const lop = () => $('studentClass')?.value || '';
  const dangThi = () => { const e = $('exam'); return !!e && getComputedStyle(e).display !== 'none'; };
  /** Cấp độ mặc định của khối (quiz-engine.js applyClassGradeDefaults). Em đổi sang cấp khác → sổ lớp không còn đúng cấp. */
  const capCuaLop = (c) => { const g = B.gradeOf(c); return g >= 3 && g <= 8 ? `${g < 6 ? 'Spark' : 'IC3'}__LV${((g - 3) % 3) + 1}` : ''; };
  const namesOf = (key) => { const out = {}; Object.keys((data && data.mini[key]) || {}).forEach((n) => { const m = n.match(/^Bài (\d+)[.:]/); if (m && !out[m[1]]) out[m[1]] = n; }); return out; };

  // ── Sổ lớp ──
  const code = () => (read('eduquiz_school_code_v1') || {}).code || '';
  const ngay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const recOf = (c) => (tienDo && tienDo.classes && tienDo.classes[B.classKey(c)]) || null;
  function conMoi(t) {
    if (!t || t.code !== code() || !(t.at <= Date.now())) return false;
    const r = t.classes && t.classes[B.classKey(lop())];
    if (!t.loi && !r && !(t.hoi && t.hoi[B.classKey(lop())])) return false; // chưa hỏi cho lớp này
    const luc = Math.max(t.at, (t.hoi && t.hoi[B.classKey(lop())]) || 0);
    const giu = t.loi ? t.loi : r && r.d === ngay(new Date()) ? 12 * GIO : 3 * GIO;
    return Date.now() - luc < giu;
  }
  function hoiSo() {
    if (!lop() || !code() || dangGoi || !window.EduAppsScript) return;
    const luu = read(STORE);
    if (luu && luu.code === code() && tienDo !== luu) { tienDo = luu; chay(); }
    if (conMoi(tienDo) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return; // chạy thử trên máy / kiểm thử: không gọi máy chủ thật
    dangGoi = true;
    const c = code(), l = lop();
    // Cả lớp mở máy cùng lúc: mỗi máy chờ ngẫu nhiên vài giây, khỏi dồn vào Apps Script
    setTimeout(async () => {
      const cu = tienDo && tienDo.code === c ? tienDo : {}, t = { code: c, at: Date.now(), classes: cu.classes || {}, hoi: Object.assign({}, cu.hoi) };
      try { t.classes = Object.assign({}, t.classes, (await window.EduAppsScript.call('lessonProgress', { code: c, lop: l }, { auth: false, timeoutMs: 20000 })).classes); t.hoi[B.classKey(l)] = Date.now(); }
      catch (e) { t.loi = e && e.code === 'not-found' ? 24 * GIO : GIO / 2; }
      dangGoi = false;
      if (c !== code()) return hoiSo();
      tienDo = t;
      try { localStorage.setItem(STORE, JSON.stringify(t)); } catch (e) { /* đầy bộ nhớ: lần sau hỏi lại */ }
      chay();
      if (l !== lop()) hoiSo();
    }, 300 + Math.random() * 5000);
  }

  // ── Kế hoạch ──
  let dangXem = null;
  function tinh() {
    const key = levelKey(), rows = data && data.ppct[key] && data.ppct[key].rows;
    if (!rows) return null;
    const names = namesOf(key), c = lop();
    let plan = null, nguon = 'lich';
    if (c && capCuaLop(c) === key) { plan = B.planByProgress(recOf(c), rows, names, new Date(), window.EduSoLop); if (plan) nguon = 'so'; }
    const tong = B.tongTiet(rows), rec = recOf(c);
    let tiet = plan ? Math.min(tong, plan.tiep || (rec.d !== ngay(new Date())) ? rec.n + 1 : rec.n) : 0;
    if (!plan) { tiet = B.periodFor(new Date(), data.so[key] ? data.marksSo : data.marks); plan = B.planByTiet(rows, tiet); }
    const ta = (it) => (it ? B.describe(it, rows, names, guides[key]) : null);
    return { key, rows, names, nguon: plan ? nguon : '', tiet, tong, lop: c, plan, ta,
      vua: plan ? ta(plan.vua[plan.vua.length - 1]) : null, nay: plan ? ta(plan.nay[0]) : null, toi: plan ? ta(plan.toi[0]) : null,
      them: plan ? plan.nay.slice(1).map(ta) : [] };
  }
  function moBai(b) {
    if (!b) return false;
    applying = true;
    const mode = modes.querySelector(`[data-mode="${b.mode}"]`);
    if (mode && !mode.classList.contains('is-active')) mode.click();
    const o = [...sel.options].find((x) => b.tim(x.value));
    if (o && sel.value !== o.value) { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    applying = false;
    return !!o;
  }
  function chay() {
    if (!data || applying || dangThi()) return;
    const key = levelKey();
    if (!guides[key] && data.ppct[key]) { guides[key] = {}; get(`data/ic3/huong-dan/${key}.json`).then((g) => { guides[key] = g; chay(); }).catch(() => {}); }
    dangXem = tinh();
    // mở từ Lộ trình / Ôn ngay (chonSan): giữ đúng bài đó
    if (dangXem && dangXem.nay && !touched && !sel.closest('[hidden]') && !(sel.dataset.chonSan && sel.dataset.chonSan === sel.value)) moBai(dangXem.nay);
    window.dispatchEvent(new CustomEvent('edu:bai-hom-nay'));
  }
  window.EduBaiHomNay = { xem: () => dangXem, chon(k) { if (!dangXem || !dangXem[k]) return false; touched = k !== 'nay'; return moBai(dangXem[k]); } };

  // Em tự bấm nhóm bài hoặc tự chọn bài → tôn trọng lựa chọn đó.
  modes.addEventListener('click', (e) => { if (e.isTrusted) touched = true; });
  sel.addEventListener('change', () => { if (!applying) touched = true; });
  const later = () => setTimeout(chay, 0);
  new MutationObserver(later).observe(sel, { childList: true, subtree: true });
  // Đổi lớp / đổi học sinh → chọn lại theo hôm nay.
  ['studentSchool', 'studentClass'].forEach((id) => $(id)?.addEventListener('change', () => { touched = false; setTimeout(() => { chay(); hoiSo(); }, 60); }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) hoiSo(); });

  Promise.all([get('data/ic3/lich-hoc.json'), get('data/ic3/ppct-lessons.json'), get('data/ic3/minitests-manifest.json'), get('data/ic3/ppct-so.json').catch(() => ({}))])
    .then(([lich, ppct, mini, so]) => { data = { marks: lich.moc || [], marksSo: lich.mocSo || lich.moc || [], so, ppct: Object.assign({}, ppct, so), mini }; chay(); hoiSo(); setTimeout(hoiSo, 1500); })
    .catch(() => { /* không có lịch: học sinh tự chọn bài */ });
})();
