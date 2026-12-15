/* ============================================================
   js/so-lop/diem-danh.js — trang "Điểm danh & tiến độ" (diem-danh.html).
   Giáo viên dạy nhiều trường: mỗi trường 1 Điều phối đào tạo, 1 hoặc nhiều Google Sheet "FORM QUẢN LÝ LỚP"
   (mỗi tab 1 lớp). Đọc bằng 2 link công khai của Google (có CORS — đọc thẳng từ trình duyệt):
     /htmlview                     → tên file + danh sách tab (gid)
     /export?format=csv&gid=<tab>  → nguyên bảng của lớp (giữ đủ chữ, không bị đoán kiểu như gviz)
   Trang chỉ cho giáo viên + admin (auth-guard → chạy init khi "edu:ready"). Đọc Sheet không dùng Firebase. Link thư mục
   Drive không đọc được từ trình duyệt (Google chặn) → lưu để mở nhanh, giáo viên chép link các file FORM trong đó rồi dán thêm.
   Tải mạng: mở 1 lớp = 1 lần đọc tab đó (bản lưu dùng lại tới khi bấm "Tải lại"); "Cập nhật tất cả" (bảng
   tổng quan) đọc mọi tab, 3 tab một lúc, bỏ qua tab đã đọc trong 6 giờ.
   Đồng bộ 2 chiều: "Ghi vào Sheet" (Apps Script classSheetWrite — điểm danh, ô NGÀY trống, ô Đã hoàn thành), xong đọc lại;
   lớp đang mở tự đọc lại Sheet 2 phút/lần khi đang xem. Dự phòng: "Sao chép cột" + "Mở Sheet ở ô" để dán tay (Ctrl+V).
   "Dùng cho Gọi tên": đánh dấu vắng hôm nay + chọn tiết/bài cho Bốc thử thách trong localStorage của goi-ten.html.
   "Ghi sổ đầu bài": gửi lớp, ngày, bài, tên vắng qua localStorage (sodaubai_handoff) rồi mở so-dau-bai.html?ghi=1. Thẻ Lịch dạy đọc sổ trên máy
   để báo buổi nào chưa ghi sổ. Không có gì đi qua mạng.
   Giao diện 4 thẻ (showTab): Lịch dạy · Các lớp · Điểm danh · Cài đặt — bộ lọc Trường/GV dùng chung cho 2 thẻ đầu.
   Đỡ việc tay: mở trang tự đọc lại các lớp của tôi đã cũ hơn 6 giờ · "Bảng công tháng" dán Excel · "Tin nhắn báo vắng"
   dán Zalo · "Học sinh cần chú ý" (vắng nhiều/vắng liền) gom từ mọi lớp đã đọc.
   Sổ dùng chung theo trường (Apps Script classBooks — apps/src/49-class-books.gs): 1 giáo viên dán link, mọi giáo viên được
   Admin gán trường đó có sổ trên mọi máy; trường khác không nhận được mã file. S.links = đúng danh sách máy chủ trả;
   sổ dán từ bản trước chưa lên trường nằm ở S.pending (không hiện ở lịch/lớp) tới khi bấm "Đưa lên trường".
   Hỏi máy chủ tối đa 30 phút/lần khi mở trang (0 lượt Firestore), nút "Đồng bộ ngay" hỏi liền. Đổi tài khoản trên cùng máy → xoá sổ của người trước.
   Sổ đã tắt link công khai: đọc thẳng không được thì đọc qua Apps Script (classSheetRead, ghi nhớ ở S.via), gộp cả sổ 1 lượt khi "Cập nhật tất cả",
   lớp đang mở tự đọc lại 10 phút/lần thay vì 2 phút để không chiếm lượt chạy của bài nộp.
   Lưu trên tài khoản (thẻ Cài đặt): js/services/teacher-sync.js — sổ chờ, thư mục Drive, tên GV, lớp của tôi vào 1 document teacher_sync/{uid}.
   Chống lệch dữ liệu: nháp theo lớp ĐANG HIỆN (clsKey) và kèm tên học sinh (Sheet chèn/xoá dòng → bỏ nháp dòng lệch);
   lần mở lớp cũ về muộn bị bỏ (showSeq); 2 tab cùng mở nhận bản lưu của nhau (onStorage) để không lưu đè bản cũ;
   1 tab đang đọc dở thì các nơi khác dùng chung lượt đọc đó (reading); lớp đọc lỗi đọc lại riêng ("Đọc lại lớp này").
   ============================================================ */
(function (global) {
  'use strict';

  const L = global.EduSoLop;
  const LS = global.EduNamePickerLessons;
  const $ = (id) => document.getElementById(id);
  const STORE = 'eduquiz_solop_v1';
  const GOITEN = 'eduquiz_goiten_v1';
  const SRC = global.EduSdbSources;
  const HANDOFF = 'sodaubai_handoff';
  const MAX_CACHE = 80;          // tab lớp lưu tạm (mỗi tab ~20–40KB CSV)
  const FRESH_MS = 6 * 3600e3;   // bảng tổng quan dùng lại bản đọc trong 6 giờ
  const POLL_MS = 2 * 60e3;      // lớp đang mở: đọc lại Sheet 2 phút/lần khi đang xem (1 file CSV, không Firebase)
  const BOOKS_MS = 30 * 60e3;    // danh sách sổ của trường: mở trang hỏi Apps Script tối đa 30 phút/lần
  const VIA_POLL_MS = 10 * 60e3; // sổ riêng tư: mỗi lần đọc lại là 1 lượt Apps Script
  const VIA_BATCH = 30;          // khớp CLASS_READ_MAX_TABS (apps/src/49-class-books.gs)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sheetUrl = (id) => `https://docs.google.com/spreadsheets/d/${id}`;
  const lower = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('vi');
  const byText = (a, b) => a.localeCompare(b, 'vi', { numeric: true });
  const fmtDate = (d) => (d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}` : '');

  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  // links: [{ id, title, school, label, tabs, shared, own }] · pending: sổ chờ đưa lên trường · folders: [{ id, url, label }] · mine: { 'id|gid': true } · me: tên GV
  // owner: uid chủ dữ liệu trên máy · booksAt: lần cuối nhận danh sách sổ từ máy chủ (0 = chưa, chạy theo link dán tay như bản trước)
  // schoolsOk: trường được gán · allSchools: Admin · via: { mã file: true } sổ phải đọc qua Apps Script
  // slots: { 'id|gid|thứ': 'm' | 'a' } buổi Sáng/Chiều GV tự xếp cho lớp (Sheet không có giờ) — chỉ máy này, không đồng bộ
  const S = Object.assign({ links: [], pending: [], folders: [], folder: '', sel: '', drafts: {}, cache: {}, mine: {}, me: '', scope: 'all', tab: '', owner: '', booksAt: 0, schoolsOk: [], allSchools: false, via: {}, slots: {} }, load());
  if (!S.slots || typeof S.slots !== 'object' || Array.isArray(S.slots)) S.slots = {};
  if (S.scope !== 'mine') S.scope = 'all'; // bản trước có "Hôm nay dạy" — nay đã nằm ở thẻ Lịch dạy
  // Bản cũ chỉ có 1 thư mục chung, không gắn trường → gắn vào trường của sổ có sẵn từ bản cũ (fillSchools)
  if (S.folder && !S.folders.length) S.folders.push({ id: S.folder.split('/').pop().split('?')[0], url: S.folder, label: '', old: true });
  delete S.folder;
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {
      // Đầy bộ nhớ: bỏ dần bản lưu cũ nhất, giữ link + bản nháp
      const keys = Object.keys(S.cache).sort((a, b) => S.cache[a].at - S.cache[b].at);
      while (keys.length) {
        delete S.cache[keys.shift()];
        try { localStorage.setItem(STORE, JSON.stringify(S)); return; } catch (e2) { /* tiếp tục bỏ */ }
      }
    }
  }
  /** act = { label, fn }: thêm 1 nút ngay trên thông báo (vd. "Ghi sổ đầu bài" sau khi ghi điểm danh), giữ lâu hơn để kịp bấm. */
  /** Mở 1 việc của Sổ đầu bài: đang nằm trong Sổ đầu bài thì nhờ trang đó mở ngay tại chỗ, mở riêng thì mở tab sổ. */
  const EMBED = global.parent !== global && document.documentElement.classList.contains('dd-embed');
  function openSdb(url) {
    if (EMBED) { try { global.parent.postMessage({ type: 'sdb-open', url }, global.location.origin); return; } catch (e) { /* mở tab như cũ */ } }
    global.open(url, 'eduquiz-sodaubai');
  }
  if (EMBED) {
    // Link tới Sổ đầu bài trong trang (Ghi tự động, Lấy TKB của trường…) → mở trong trang Sổ đầu bài chứa khung này
    document.addEventListener('click', (ev) => {
      const a = ev.target.closest && ev.target.closest('a[href^="so-dau-bai.html"]');
      if (!a || ev.ctrlKey || ev.metaKey) return;
      ev.preventDefault(); openSdb(a.getAttribute('href'));
    });
    // Quay lại mục Lịch dạy & điểm danh: vẽ lại từ bộ nhớ trên máy (sổ vừa ghi), không đọc mạng
    global.addEventListener('message', (ev) => {
      if (ev.origin !== global.location.origin || !ev.data) return;
      // Sổ đầu bài nhờ: mở thẻ (Cài đặt nằm ở Cài đặt của sổ) · mở đúng lớp cần điểm danh (nhãn "Chưa điểm danh")
      if (ev.data.type === 'dd-tab') { showTab(String(ev.data.tab || 'week')); return; }
      if (ev.data.type === 'dd-open') { openWant = { cls: String(ev.data.cls || ''), school: String(ev.data.school || ''), date: String(ev.data.date || '') }; openFromBook(); return; }
      if (ev.data.type !== 'dd-refresh') return;
      bookWant = (ev.data.school || ev.data.teacher) ? { school: String(ev.data.school || ''), teacher: String(ev.data.teacher || '') } : null;
      try { if (!(bookWant && followBook())) paintWeek(); } catch (e) { /* chưa nạp xong: áp ở lần vẽ đầu */ }
    });
  }
  function toast(msg, act) {
    const t = $('ddToast');
    t.textContent = msg; t.hidden = false;
    if (act) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dd-tbtn is-main'; b.style.marginLeft = '10px'; b.textContent = act.label;
      b.addEventListener('click', () => { t.hidden = true; act.fn(); });
      t.appendChild(b);
    }
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { t.hidden = true; }, act ? 12000 : 3600);
  }
  const status = (msg) => { $('ddStatus').textContent = msg; };
  async function copyText(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg); return; } catch (e) { /* thử cách cũ */ }
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* ignore */ }
    ta.remove();
    toast(ok ? okMsg : 'Trình duyệt chặn sao chép — thử lại bằng Chrome/Edge.');
  }

  async function getText(url) {
    const r = await fetch(url, { cache: 'no-store', credentials: 'omit' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
  }
  function keepTab(id, gid, csv) {
    const key = `${id}|${gid}`;
    S.cache[key] = { at: Date.now(), csv: L.compactCSV(csv) }; // bỏ ô trống cuối dòng: bản lưu nhỏ → ít bị xoá vì đầy bộ nhớ
    failed.delete(key);
    const keys = Object.keys(S.cache).sort((a, b) => S.cache[b].at - S.cache[a].at);
    keys.slice(MAX_CACHE).forEach((k) => delete S.cache[k]);
    return S.cache[key];
  }
  const serverTabs = async (id, gids) => (await bookCall('classSheetRead', { sheetId: id, gids })).tabs;
  /** Sổ không đọc thẳng được: file riêng tư bị Google chuyển sang trang đăng nhập (trình duyệt báo lỗi mạng) hoặc 401/403/404.
      429/5xx là lỗi tạm, không chuyển qua Apps Script. */
  const isClosed = (e) => !/^HTTP (?!40[134])/.test(e.message);
  async function getCSV(url) {
    const t = await getText(url);
    if (/^\s*<(!doctype|html)/i.test(t)) throw new Error('HTTP 403');
    return t;
  }
  /** CSV 1 tab lớp — dùng bản lưu nếu còn mới (maxAge), không thì đọc lại từ Google (sổ riêng tư: qua Apps Script).
      Cùng 1 tab đang đọc dở (mở lớp + "Cập nhật tất cả" + tự đọc lại cùng lúc) → dùng chung 1 lượt, không đọc trùng. */
  const reading = new Map();
  const failed = new Map(); // key → lỗi lần đọc gần nhất (chỉ trong phiên) — bảng Các lớp cho đọc lại riêng lớp đó
  function tabCSV(id, gid, maxAge) {
    const key = `${id}|${gid}`, c = S.cache[key];
    if (c && maxAge != null && Date.now() - c.at < maxAge) return Promise.resolve(c);
    if (reading.has(key)) return reading.get(key);
    const p = readTab(id, gid).catch((e) => { failed.set(key, (e && e.message) || 'lỗi'); throw e; }).finally(() => reading.delete(key));
    reading.set(key, p);
    return p;
  }
  async function readTab(id, gid) {
    if (!S.via[id]) {
      try { return keepTab(id, gid, await getCSV(`${sheetUrl(id)}/export?format=csv&gid=${gid}`)); } catch (e) {
        if (!isClosed(e) || !S.links.some((f) => f.id === id && f.shared)) throw e;
      }
    }
    const csv = (await serverTabs(id, [gid]))[gid];
    if (csv == null) throw new Error('no-tab');
    S.via[id] = true;
    return keepTab(id, gid, csv);
  }

  // ── Tên bộ "Bài N." theo cấp (để hiện tên bài + khớp bài chỉ ghi tên) ──
  const namesMemo = {};
  async function namesFor(clsName) {
    const lv = LS ? LS.levelForClass(clsName) : '';
    if (!lv) return {};
    if (!namesMemo[lv]) namesMemo[lv] = LS.lessonSets(lv).catch(() => ({}));
    return namesMemo[lv];
  }
  const lessonText = (l, names) => {
    if (!l) return '';
    if (l.bai.length === 1 && names[l.bai[0]]) return names[l.bai[0]].name;
    if (l.bai.length) return 'Bài ' + l.bai.join(' + ');
    return l.review ? 'Ôn tập' : '';
  };

  // ============================================================
  // LINK SỔ LỚP · TRƯỜNG
  // ============================================================
  const schoolOf = (f) => f.school || f.label || f.title || 'Sổ lớp';
  /** Sổ thêm từ bản trước (chưa lưu tên trường) → lấy ô TRƯỜNG từ tab đã đọc trên máy; chưa có tab nào thì đọc 1 tab.
      Trả true nếu có sổ vừa được điền tên trường. */
  async function fillSchools(fetchMissing) {
    let changed = false;
    for (const f of S.links) {
      if (f.school) continue;
      const t = f.tabs.find((x) => S.cache[`${f.id}|${x.gid}`]);
      try {
        const csv = t ? S.cache[`${f.id}|${t.gid}`].csv : fetchMissing && f.tabs[0] ? (await tabCSV(f.id, f.tabs[0].gid, FRESH_MS)).csv : '';
        const c = csv && L.parseClass(L.parseCSV(csv));
        if (c && c.school) { f.school = c.school; changed = true; }
      } catch (e) { /* mất mạng — giữ tên file, lần sau điền */ }
    }
    const first = S.links[0];
    S.folders.forEach((d) => { if (d.old && !d.label && first && first.school) { d.label = first.school; delete d.old; changed = true; } });
    if (changed) save();
    return changed;
  }
  /** Đọc 1 file Sheet: danh sách tab lớp + tên trường (ô TRƯỜNG của tab lớp đầu — đọc luôn vào bản lưu). */
  async function readSheet(id, label) {
    let info = null;
    try { info = L.parseTabs(await getText(`${sheetUrl(id)}/htmlview`)); } catch (e) {
      if (!S.booksAt || !isClosed(e)) throw e;
    }
    if (!info || !info.tabs.length) {
      if (!S.booksAt) throw new Error('no-tabs');
      const r = await bookCall('classSheetInfo', { sheetId: id });
      S.via[id] = true;
      return { id, title: r.title || 'Sổ lớp', school: r.school, label: label || '', tabs: r.tabs.filter((t) => L.isClassTab(t.name)).sort((a, b) => byText(a.name, b.name)) };
    }
    delete S.via[id]; // đọc thẳng được (điều phối mở lại link) → thôi đi qua Apps Script
    const tabs = info.tabs.filter((t) => L.isClassTab(t.name));
    if (!tabs.length) throw new Error('no-tabs');
    let school = '';
    try { const c = L.parseClass(L.parseCSV((await tabCSV(id, tabs[0].gid, FRESH_MS)).csv)); school = c ? c.school : ''; } catch (e) { /* để trống — dùng nhãn */ }
    return { id, title: info.title || 'Sổ lớp', school, label: label || '', tabs: tabs.sort((a, b) => byText(a.name, b.name)) };
  }
  async function addLinks() {
    const p = L.parsePaste($('ddLinkInput').value);
    if (!p.sheets.length && !p.folders.length) { toast('Chưa thấy link Google Sheet hay thư mục Drive nào trong ô.'); return; }
    $('ddLinkAdd').disabled = true;
    const picked = $('ddLinkSchool').value, send = [];
    p.folders.forEach((f) => {
      const old = S.folders.find((x) => x.id === f.id);
      if (old) { if (f.label) old.label = f.label; } else S.folders.push(f);
    });
    let ok = 0, bad = 0, wait = 0, badMsg = '';
    for (const sh of p.sheets) {
      status(`Đang đọc sổ lớp ${ok + bad + wait + 1}/${p.sheets.length}...`);
      try {
        const rec = await readSheet(sh.id, sh.label);
        const i = S.links.findIndex((x) => x.id === sh.id);
        if (S.booksAt) {
          const school = schoolFor(rec, picked);
          if (school) { send.push(Object.assign(rec, { school })); ok++; } else { addPending([rec]); wait++; }
        } else {
          if (i >= 0) { rec.label = rec.label || S.links[i].label; S.links[i] = rec; } else S.links.push(rec);
          ok++;
        }
      } catch (e) { bad++; if (e.source === 'apps-script') badMsg = e.message; }
    }
    let saveErr = '';
    if (send.length) {
      try { await saveBooks(send); } catch (e) { addPending(send); saveErr = e.message; wait += ok; ok = 0; }
    }
    $('ddLinkAdd').disabled = false;
    save();
    const msg = [ok && `Đã thêm ${ok} sổ lớp${S.booksAt ? ' cho trường' : ''}`, p.folders.length && `lưu ${p.folders.length} thư mục`, bad && `${bad} link không đọc được${badMsg ? ': ' + badMsg : ' (kiểm tra quyền chia sẻ của file)'}`,
      wait && (saveErr || `${wait} sổ chưa rõ trường — chọn trường ở mục "Sổ chờ đưa lên trường"`)].filter(Boolean).join(' · ');
    toast(msg + '.');
    if (!bad && !wait) $('ddLinkInput').value = '';
    status('');
    paintLinks(); paintPick();
    if (ok && !S.sel) { const f = S.links[0]; S.sel = `${f.id}|${f.tabs[0].gid}`; save(); paintPick(); openClass(false); }
    if (ok) { $('ddOverview').hidden = false; paintOverview(); }
    if (ok && !bad && !wait && !p.folders.length) showTab('week');
  }

  // ── Sổ dùng chung theo trường (Apps Script classBooks) ──
  const sameSchool = (a, b) => plain(a).replace(/[^a-z0-9]+/g, '') === plain(b).replace(/[^a-z0-9]+/g, '');
  /** Trường của sổ: ô chọn → nhãn "Tên trường: link" / ô TRƯỜNG trên Sheet khớp trường được gán. Admin lấy thẳng tên đó. */
  function schoolFor(rec, picked) {
    if (picked) return picked;
    const names = [rec.label, rec.school].filter(Boolean);
    if (S.allSchools) return names[0] || '';
    return S.schoolsOk.find((n) => names.some((x) => sameSchool(n, x))) || '';
  }
  function addPending(list) {
    list.forEach((f) => {
      const i = S.pending.findIndex((x) => x.id === f.id);
      const rec = { id: f.id, title: f.title, school: f.school, label: f.label, tabs: f.tabs };
      if (i >= 0) S.pending[i] = rec; else S.pending.push(rec);
    });
  }
  /** Sổ không có dấu của máy chủ (tải từ tài khoản / tệp sao lưu bản cũ) → chờ, không hiện ở lịch và lớp. */
  function splitLegacy() {
    if (!S.booksAt) return;
    addPending(S.links.filter((f) => !f.shared));
    S.links = S.links.filter((f) => f.shared);
    if (!selFile()) S.sel = '';
  }
  /** Nhận danh sách từ máy chủ: S.links = đúng danh sách đó. Sổ từng chia sẻ mà nay không còn (bị gỡ, thôi dạy trường) thì bỏ hẳn cả bản lưu. */
  async function applyBooks(r) {
    const hadNone = !S.links.length;
    const old = new Map(S.links.map((f) => [f.id, f])), ids = new Set(r.books.map((b) => b.id));
    addPending(S.links.filter((f) => !f.shared && !ids.has(f.id)));
    S.pending = S.pending.filter((f) => !ids.has(f.id));
    S.links = r.books.map((b) => ({ id: b.id, title: b.title, school: b.school, label: (old.get(b.id) || {}).label || '', tabs: b.tabs, shared: true, own: !!b.own }));
    S.schoolsOk = r.schools || []; S.allSchools = !!r.all; S.booksAt = Date.now();
    const keep = new Set([...ids, ...S.pending.map((f) => f.id)]);
    Object.keys(S.cache).forEach((k) => { if (!keep.has(k.split('|')[0])) delete S.cache[k]; });
    ovMemo.clear();
    if (S.sel && !selFile()) {
      S.sel = ''; cls = null; clsKey = ''; status('');
      ['ddProgress', 'ddAttend', 'ddStats'].forEach((id) => { $(id).hidden = true; });
    }
    const first = !S.sel && S.links.find((f) => f.tabs.length);
    if (first) S.sel = `${first.id}|${first.tabs[0].gid}`;
    save(); paintLinks(); paintPick();
    if (hadNone && S.links.length && S.tab === 'setup') showTab('week');
    if (first) openClass(false);
    await paintOverview();
  }
  const bookCall = (action, body) => global.EduAppsScript.call(action, body, { timeoutMs: 60e3 });
  const saveBooks = async (list) => applyBooks(await bookCall('classBookSave', { books: list.map((f) => ({ id: f.id, school: f.school, title: f.title, tabs: f.tabs })) }));
  /** Hỏi máy chủ danh sách sổ (force: bỏ qua giãn cách). Apps Script chưa deploy bản này (not-found) → giữ link dán tay như cũ. */
  async function syncBooks(force) {
    if (!global.EduAppsScript || (!force && Date.now() - S.booksAt < BOOKS_MS)) return;
    try { await applyBooks(await bookCall('classBooks', {})); } catch (e) {
      if (e.code !== 'not-found' && !S.links.length) toast('Chưa tải được sổ lớp của trường — kiểm tra mạng rồi bấm "Đồng bộ ngay" ở thẻ Cài đặt.');
    }
  }
  /** Đưa các sổ chờ đã chọn trường lên máy chủ. */
  async function sharePending() {
    const list = [...$('ddPending').querySelectorAll('[data-pend]')].filter((s) => s.value)
      .map((s) => Object.assign({}, S.pending.find((f) => f.id === s.dataset.pend), { school: s.value }));
    if (!list.length) { toast('Chọn trường cho sổ trước.'); return; }
    $('ddPendShare').disabled = true;
    try { await saveBooks(list); toast(`Đã đưa ${list.length} sổ lên trường — giáo viên của trường đăng nhập máy nào cũng thấy.`); autoRefresh(); }
    catch (e) { toast((window.eduErrorText ? eduErrorText(e) : e.message)); }
    finally { $('ddPendShare').disabled = false; }
  }
  /** Gom file + thư mục theo trường. Thư mục khớp trường theo nhãn hoặc tên trường đọc được từ Sheet. */
  function schools() {
    const map = new Map();
    const get = (name) => { const k = lower(name); if (!map.has(k)) map.set(k, { name, files: [], folders: [] }); return map.get(k); };
    S.links.forEach((f) => get(schoolOf(f)).files.push(f));
    S.folders.forEach((d) => {
      const hit = [...map.values()].find((s) => d.label && (lower(s.name) === lower(d.label) || s.files.some((f) => lower(f.label) === lower(d.label))));
      (hit || get(d.label || 'Thư mục chưa đặt tên')).folders.push(d);
    });
    return [...map.values()].sort((a, b) => byText(a.name, b.name));
  }
  function paintLinks() {
    const n = S.links.reduce((a, f) => a + f.tabs.length, 0), sc = schools();
    $('ddLinkCount').textContent = S.links.length || S.folders.length ? `${sc.length} trường · ${S.links.length} sổ · ${n} lớp` : '';
    $('ddSchools').innerHTML = sc.map((s) => `<div class="dd-school"><h3>${esc(s.name)}</h3>
      ${s.files.map((f) => `<div class="dd-file"><b>${esc(f.title)}</b> <small>${f.tabs.map((t) => esc(t.name)).join(', ')}</small>
        <a class="dd-small dd-a" href="${sheetUrl(f.id)}/edit" target="_blank" rel="noopener">Mở</a>
        <button type="button" class="dd-small" data-relink="${f.id}" title="Đọc lại danh sách lớp (điều phối thêm tab mới)">Cập nhật lớp</button>
        ${!f.shared || S.allSchools || f.own ? `<button type="button" class="dd-x" data-unlink="${f.id}" aria-label="Bỏ sổ ${esc(f.title)}">×</button>` : ''}</div>`).join('')}
      ${s.folders.map((d) => `<div class="dd-file is-folder"><i class="fa-brands fa-google-drive" aria-hidden="true"></i> <b>Thư mục giảng dạy</b>
        <small>${s.files.length ? 'mở để lấy thêm file khi điều phối thêm lớp/khối mới' : 'chưa có sổ lớp — mở thư mục, chép link các file FORM QUẢN LÝ LỚP rồi dán vào ô trên'}</small>
        <a class="dd-small dd-a" href="${esc(d.url)}" target="_blank" rel="noopener">Mở thư mục</a>
        <button type="button" class="dd-x" data-unfolder="${esc(d.id)}" aria-label="Bỏ thư mục">×</button></div>`).join('')}</div>`).join('');
    const opts = (f) => [...new Set(S.schoolsOk.concat(S.allSchools && f.school ? [f.school] : []))];
    $('ddLinkSchool').innerHTML = '<option value="">Tự nhận theo tên trường</option>' + S.schoolsOk.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
    $('ddLinkSchoolWrap').hidden = !S.schoolsOk.length;
    $('ddPendingCard').hidden = !S.pending.length;
    $('ddPending').innerHTML = S.pending.map((f) => {
      const hit = schoolFor(f, ''), o = opts(f);
      return `<div class="dd-file"><b>${esc(f.title)}</b> <small>${esc(f.school || f.label || '')} · ${f.tabs.length} lớp</small>
        ${o.length ? `<select class="dd-input dd-pend" data-pend="${f.id}" aria-label="Trường của sổ ${esc(f.title)}"><option value="">— Chọn trường —</option>${o.map((n) => `<option value="${esc(n)}"${n === hit ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}
        <button type="button" class="dd-x" data-unpend="${f.id}" aria-label="Bỏ sổ ${esc(f.title)}">×</button></div>`;
    }).join('');
    $('ddPendShare').hidden = !S.schoolsOk.length && !S.allSchools;
    $('ddPendHint').textContent = $('ddPendShare').hidden
      ? 'Tài khoản chưa được gán trường nào — nhờ Admin gán trường, rồi bấm "Đồng bộ ngay" ở dưới.'
      : 'Sổ dán từ trước, mới chỉ có trên tài khoản của thầy/cô. Đưa lên trường thì mọi giáo viên của trường đó dùng chung; chưa đưa thì sổ không hiện ở Lịch dạy, Các lớp, Điểm danh.';
    $('ddMe').value = S.me || '';
    $('ddNoLinks').hidden = !!S.links.length || S.tab === 'setup';
    $('ddNoLinksNote').textContent = S.pending.length ? ` Có ${S.pending.length} sổ đang chờ đưa lên trường.`
      : S.booksAt && !S.schoolsOk.length && !S.allSchools ? ' Tài khoản chưa được gán trường nào — nhờ Admin gán trường.' : '';
    $('ddToolbar').hidden = !S.links.length || (S.tab !== 'week' && S.tab !== 'classes');
  }

  // ── Thẻ ──
  const TABS = ['week', 'classes', 'class', 'setup'];
  function showTab(tab) {
    if (!TABS.includes(tab)) tab = 'week';
    S.tab = tab; save();
    document.querySelectorAll('#ddTabs [data-tab]').forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== tab; });
    $('ddToolbar').hidden = !S.links.length || (tab !== 'week' && tab !== 'classes');
    $('ddNoLinks').hidden = !!S.links.length || tab === 'setup';
  }

  // ============================================================
  // CHỌN LỚP · TẢI TAB
  // ============================================================
  const fileOf = (key) => S.links.find((f) => String(key || '').startsWith(f.id + '|')) || null;
  const tabOf = (key) => { const f = fileOf(key), gid = String(key || '').split('|')[1]; return f ? f.tabs.find((t) => t.gid === gid) || null : null; };
  const selFile = () => fileOf(S.sel);
  const selTab = () => tabOf(S.sel);
  function paintPick() {
    const keep = selFile() ? lower(schoolOf(selFile())) : '';
    const sc = schools().filter((s) => s.files.length && (!S.fSchool || lower(s.name) === S.fSchool || lower(s.name) === keep)); // lọc theo ô Trường; lớp đang mở vẫn hiện
    $('ddClass').innerHTML = sc.length
      ? sc.map((s) => `<optgroup label="${esc(s.name)}">${s.files.flatMap((f) => f.tabs.map((t) => ({ f, t }))).sort((a, b) => byText(a.t.name, b.t.name))
        .map(({ f, t }) => `<option value="${f.id}|${t.gid}">${esc(t.name)} — ${esc(s.name)}</option>`).join('')}</optgroup>`).join('')
      : '<option value="">— Thêm link sổ lớp trước —</option>';
    $('ddClass').value = S.sel;
    $('ddClass').disabled = $('ddReload').disabled = !S.links.length;
    const f = selFile(), t = selTab();
    $('ddOpenSheet').hidden = !f;
    if (f) $('ddOpenSheet').href = `${sheetUrl(f.id)}/edit#gid=${t ? t.gid : ''}`;
    const folder = f ? (schools().find((s) => s.files.includes(f)) || { folders: [] }).folders[0] : null;
    $('ddOpenFolder').hidden = !folder;
    if (folder) $('ddOpenFolder').href = folder.url;
  }

  let cls = null;       // lớp đang xem (EduSoLop.parseClass)
  let clsKey = '';      // 'file|gid' của lớp đang hiện — nháp và "Ghi vào Sheet" theo lớp ĐANG HIỆN, không theo ô chọn
                        // (chọn lớp khác khi lớp đó còn đang tải: bấm tên ở danh sách cũ không ghi nhầm sang lớp mới)
  let showSeq = 0;      // lần hiện gần nhất — lần cũ về muộn (đang chờ tên bài) thì bỏ
  let lessons = [];     // bài từng tiết (EduSoLop.lessonsOf)
  let names = {};       // tên bộ "Bài N." của cấp lớp đó
  let attendCol = -1;   // tiết đầu của buổi đang điểm danh
  /** Mở lớp đang chọn: có bản lưu thì hiện ngay; fresh=true hoặc chưa có thì đọc từ Sheet. */
  async function openClass(fresh) {
    const f = selFile(), t = selTab();
    if (!f || !t) return;
    const key = S.sel, cached = S.cache[key];
    if (cached && !fresh) { await show(cached, key); return; }
    status(`Đang tải lớp ${t.name} từ Sheet...`);
    setLoading(clsKey && clsKey !== key);
    $('ddReload').disabled = true;
    try {
      const c = await tabCSV(f.id, t.gid, null);
      save();
      if (S.sel === key) await show(c, key, clsKey === key ? attendCol : null);
      paintOverview();
    } catch (e) {
      if (S.sel !== key) return; // đã chọn lớp khác — lỗi lớp này không đụng tới lớp đang xem
      if (cached) { await show(cached, key, clsKey === key ? attendCol : null); toast('Mất mạng — đang dùng bản đã lưu trên máy.'); }
      else { setLoading(false); status('Không tải được lớp này — kiểm tra mạng hoặc quyền chia sẻ của file, rồi bấm "Tải lại từ Sheet".'); }
    } finally { $('ddReload').disabled = false; }
  }
  /** Đang tải lớp khác: làm mờ danh sách cũ để không nhầm (thao tác vẫn ghi đúng lớp đang hiện — clsKey). */
  function setLoading(on) { ['ddProgress', 'ddAttend', 'ddStats'].forEach((id) => $(id).classList.toggle('is-loading', !!on)); }
  /** Hiện 1 bản đọc (c = { csv, at }) của lớp key. keepCol: giữ buổi đang điểm danh nếu còn trên Sheet.
      Trả false nếu đã có lần hiện mới hơn hoặc đã chọn lớp khác (bản này bỏ). */
  async function show(c, key, keepCol) {
    const seq = ++showSeq;
    const p = L.parseClass(L.parseCSV(c.csv));
    if (!p) {
      cls = null; clsKey = ''; setLoading(false);
      status('Tab này không đúng mẫu FORM QUẢN LÝ LỚP (không thấy dòng TIẾT / BÀI DẠY).'); ['ddProgress', 'ddAttend', 'ddStats'].forEach((id) => { $(id).hidden = true; }); return false;
    }
    const nm = await namesFor(p.cls);
    if (seq !== showSeq || S.sel !== key) return false;
    cls = p; clsKey = key; names = nm; setLoading(false);
    const when = new Date(c.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
    status(`Đã đọc lúc ${when} · bấm "Tải lại từ Sheet" sau khi điều phối/thầy cô cập nhật Sheet.`);
    const sf = fileOf(key);
    if (sf && !sf.school && cls.school) { sf.school = cls.school; save(); paintLinks(); paintPick(); paintOverview(); }
    lessons = L.lessonsOf(cls.sessions, names);
    const today = L.todaySession(cls.sessions), next = L.nextSession(cls.sessions);
    attendCol = keepCol != null && cls.sessions.some((s) => s.col === keepCol) ? keepCol : (today || next || cls.sessions[0] || { col: -1 }).col;
    paintProgress(); paintSessionSelect(); paintAttend(); paintStats();
    return true;
  }

  // ============================================================
  // TIẾN ĐỘ
  // ============================================================
  function paintProgress() {
    $('ddProgress').hidden = false;
    const sm = L.summary(cls, lessons), me = lower(S.me).replace(/\s+/g, '');
    const gvs = [...new Set(cls.sessions.map((s) => s.gv).filter(Boolean))];
    $('ddClassInfo').textContent = [cls.cls, cls.school, cls.teacher ? 'GV ' + cls.teacher : gvs.length > 1 ? `${gvs.length} GV dạy luân phiên` : gvs[0] && 'GV ' + gvs[0],
      `sĩ số ${cls.size}`, sm.daysText && `học ${sm.daysText}`, sm.perDay === 2 && '2 tiết/buổi'].filter(Boolean).join(' · ');
    const pct = sm.total ? Math.round((sm.done / sm.total) * 100) : 0;
    $('ddBar').setAttribute('aria-valuemax', String(sm.total));
    $('ddBar').setAttribute('aria-valuenow', String(sm.done));
    $('ddBar').firstElementChild.style.width = pct + '%';
    const nx = sm.next;
    const nxText = nx ? `<b>Tiết ${nx.tiet} · ${esc(nx.bai ? lessonText(sm.nextLesson, names) || nx.bai : sm.nextLesson ? `dự kiến ${lessonText(sm.nextLesson, names)}` : 'điều phối chưa ghi bài')}</b>${nx.ngay ? ` (${esc(nx.thu)} ${esc(nx.ngay)})` : ''}` : '';
    $('ddNext').innerHTML = `Đã dạy <b>${sm.done}/${sm.total}</b> tiết${sm.planned > sm.done ? ` (điều phối đã xếp bài tới tiết ${sm.planned})` : ''}${sm.last ? ` · gần nhất ${esc(sm.last.ngay || '')}` : ''}.`
      + (nx ? ` Tiết tiếp theo: ${nxText}.` : ' Đã hoàn thành các tiết điều phối đã xếp.');
    const shown = cls.sessions.filter((s) => s.bai || s.done || s === nx);
    $('ddSessions').innerHTML = shown.map((s) => {
      const l = lessons[cls.sessions.indexOf(s)], mine = me && lower(s.gv).replace(/\s+/g, '').includes(me);
      const label = s.bai || (s === nx && sm.nextLesson ? `dự kiến ${lessonText(sm.nextLesson, names)}` : '—');
      return `<li class="${s.done ? 'is-done' : ''}${s === nx ? ' is-next' : ''}${mine ? ' is-me' : ''}" title="${esc([lessonText(l, names), s.gv && 'GV ' + s.gv].filter(Boolean).join(' · '))}">
        <b>Tiết ${s.tiet}</b><span>${esc(label)}</span><small>${s.done ? '<i class="fa-solid fa-check" aria-hidden="true"></i> ' : ''}${esc(s.ngay || (s === nx ? 'tiếp theo' : ''))}${s.gv ? ` · ${esc(s.gv.split(' ').pop())}` : ''}</small></li>`;
    }).join('');
  }

  // ============================================================
  // ĐIỂM DANH
  // ============================================================
  const draftKey = () => `${clsKey}|${attendCol}`;
  const group = () => { const s = cls.sessions.find((x) => x.col === attendCol); return L.sessionGroup(cls.sessions, s); };
  /** Ký hiệu đang dùng: bản nháp → Sheet → NL nếu đã nghỉ luôn trước đó → có mặt. */
  function markOf(st) {
    const dm = L.draftMark(S.drafts[draftKey()], st);
    if (dm != null) return dm;
    const m = st.marks[attendCol];
    if (m && m !== '?') return m;
    const before = cls.sessions.filter((s) => s.col < attendCol).some((s) => st.marks[s.col] === 'nl');
    return before ? 'nl' : 'x';
  }
  /** Ghi nháp nhiều bạn rồi lưu 1 lần (bản lưu gồm cả CSV các lớp, vài MB — không lưu theo từng bạn). */
  function setMarks(list) {
    if (!cls || !clsKey) return;
    const k = draftKey(), d = S.drafts[k] || (S.drafts[k] = { at: Date.now(), marks: {}, names: {} });
    if (!d.names) d.names = {};
    const nameOf = new Map(cls.students.map((st) => [st.row, st.name]));
    list.forEach(([row, m]) => { d.marks[row] = m; d.names[row] = nameOf.get(row) || ''; });
    d.at = Date.now();
    if (!d.t0) d.t0 = d.at; // lúc bắt đầu điểm danh buổi này — Sổ đầu bài đoán buổi/tiết theo giờ (attAt)
    Object.keys(S.drafts).forEach((x) => { if (Date.now() - (S.drafts[x].at || 0) > 45 * 864e5) delete S.drafts[x]; });
    save();
  }
  const setMark = (row, m) => setMarks([[row, m]]);
  /** Có mặt của 1 bạn ở buổi đang chọn: học sinh Mới giữ ký hiệu Mới trên Sheet. */
  const presentMark = (st) => (st.marks[attendCol] === 'moi' ? 'moi' : 'x');
  const flip = (st) => { const m = markOf(st); return m === 'x' || m === 'moi' ? 'v' : presentMark(st); };
  function paintSessionSelect() {
    $('ddAttend').hidden = false;
    const today = L.todaySession(cls.sessions), next = L.nextSession(cls.sessions);
    $('ddSession').innerHTML = cls.sessions.filter((s) => s.bai || s.ngay || s.done || s === next || s.col === attendCol).map((s) =>
      `<option value="${s.col}">Tiết ${s.tiet}${s.bai ? ' · ' + esc(s.bai) : ''}${s.ngay ? ' · ' + esc(s.ngay) : ''}${today && s.col === today.col ? ' (hôm nay)' : ''}</option>`).join('');
    $('ddSession').value = String(attendCol);
  }
  const LABEL = { x: 'Có mặt', v: 'Vắng', nl: 'Nghỉ luôn', moi: 'Mới' };
  function paintAttend() {
    const st = L.stats(cls);
    const vang = new Map(st.students.map((x) => [x.name, x.vang]));
    let co = 0, v = 0;
    $('ddList').innerHTML = cls.students.map((s, i) => {
      const m = markOf(s);
      if (m === 'x' || m === 'moi') co++; else if (m === 'v') v++;
      const n = vang.get(s.name) || 0;
      return `<li class="m-${esc(m)}"><button type="button" class="dd-name" data-flip="${s.row}"><small>${i + 1}</small> ${esc(s.name)}${n ? ` <em title="Số buổi vắng trên Sheet">vắng ${n}</em>` : ''}</button>
        <span class="dd-seg" role="radiogroup" aria-label="${esc(s.name)}">${[presentMark(s), 'v', 'nl'].map((k) => `<button type="button" role="radio" aria-checked="${m === k}" data-row="${s.row}" data-m="${k}">${LABEL[k]}</button>`).join('')}</span></li>`;
    }).join('');
    $('ddCount').textContent = `Có mặt ${co} · Vắng ${v}`;
    applyFind();
    const g = group(), f = fileOf(clsKey), t = tabOf(clsKey), ref = cls.students.length ? L.cellRef(attendCol, cls.students[0].row) : '';
    $('ddOpenCell').href = f && t ? `${sheetUrl(f.id)}/edit#gid=${t.gid}&range=${ref}` : '#';
    $('ddOpenCell').lastChild.textContent = ` Mở Sheet ở ô ${ref}`;
    paintWrite(g);
    $('ddPasteHint').innerHTML = g.length
      ? `Cách dán: bấm <b>Sao chép cột</b> → <b>Mở Sheet ở ô ${ref}</b> → bấm vào ô ${ref} → <kbd>Ctrl</kbd>+<kbd>V</kbd>.`
        + (g.length > 1 ? ` Lớp học <b>${g.length} tiết/buổi</b> nên dán 1 lần điền luôn Tiết ${g.map((x) => x.tiet).join(' và ')}.` : '')
        + ' Ngày dạy và ô "Đã hoàn thành" thầy cô chọn trên Sheet như cũ.'
      : '';
  }
  /** Ô tìm học sinh: ẩn bạn không khớp (không phân biệt dấu, hoa thường). */
  const plain = (s) => lower(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  function applyFind() {
    const q = plain($('ddFind').value);
    let n = 0;
    [...$('ddList').children].forEach((li) => { const b = li.querySelector('.dd-name'); li.hidden = !!q && !(b && plain(b.textContent).includes(q)); if (!li.hidden) n++; });
    $('ddNoFind').hidden = !q || n > 0;
  }
  /** Ô chọn khi ghi: điền ngày (chỉ khi ô NGÀY của buổi đang trống) · tick Đã hoàn thành (khi chưa tick). */
  function paintWrite(g) {
    const d = new Date();
    $('ddWNgayWrap').hidden = !g.length || g.some((s) => s.ngay);
    $('ddWNgayText').textContent = `Điền ngày dạy ${fmtDate(d)} vào ô NGÀY`;
    $('ddWDoneWrap').hidden = !g.length || g.every((s) => s.done);
    const n = L.draftChanges(cls, S.drafts[draftKey()], attendCol);
    $('ddDraftInfo').textContent = n ? `${n} thay đổi chưa ghi vào Sheet` : '';
  }
  let writing = false;
  async function writeSheet() {
    if (writing || !cls) return;
    const key = clsKey, f = fileOf(key), t = tabOf(key), g = group();
    if (!f || !t || !g.length) return;
    if (!global.EduAppsScript) { toast('Trang chưa nạp được Apps Script — dùng "Sao chép cột".'); return; }
    writing = true; $('ddWriteBtn').disabled = true;
    const col = attendCol, d = new Date();
    const body = {
      sheetId: f.id, gid: t.gid, cols: g.map((s) => ({ col: s.col, tiet: s.tiet })),
      marks: cls.students.map((st) => ({ row: st.row, name: st.name, m: markOf(st) })),
      ngay: !$('ddWNgayWrap').hidden && $('ddWNgay').checked ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '',
      done: !$('ddWDoneWrap').hidden && $('ddWDone').checked,
    };
    // Sheet đã y hệt (mọi ô mọi tiết của buổi đã có đúng giá trị, không điền ngày/tick hoàn thành)
    // → không gọi Apps Script (trước: bấm "Ghi" lần 2 vẫn tốn 1 lượt chạy + ghi lại cả cột).
    const same = !body.ngay && !body.done
      && g.every((s) => body.marks.every((x, i) => cls.students[i].marks[s.col] === x.m));
    // Nháp lúc bấm ghi: ghi xong chỉ xoá nếu chưa bị sửa tiếp trong lúc chờ (ghi mất ~5–20 giây, thầy cô vẫn bấm được)
    // → bỏ các ô đã gửi đúng như hiện tại, giữ ô sửa thêm/sửa lại.
    const dk = `${key}|${col}`, sentMarks = Object.assign({}, (S.drafts[dk] || {}).marks), sent = JSON.stringify(sentMarks);
    const dropDraft = () => {
      const d0 = S.drafts[dk];
      if (d0 && d0.marks) {
        Object.keys(sentMarks).forEach((r) => { if (d0.marks[r] === sentMarks[r]) { delete d0.marks[r]; if (d0.names) delete d0.names[r]; } });
        if (!Object.keys(d0.marks).length) delete S.drafts[dk];
      }
      save();
    };
    if (same) {
      writing = false; $('ddWriteBtn').disabled = false;
      dropDraft();
      toast('Sheet đã đúng như vậy rồi — không cần ghi lại.');
      return;
    }
    status(`Đang ghi Tiết ${g.map((s) => s.tiet).join(', ')} vào Sheet...`);
    try {
      const r = await global.EduAppsScript.call('classSheetWrite', body, { timeoutMs: 60e3 });
      // Giờ điểm danh của buổi (chỉ trên máy, vài chục byte): Sổ đầu bài dùng để điền buổi Sáng/Chiều + tiết khi TKB chưa có lớp này
      const t0 = (S.drafts[dk] || {}).t0 || Date.now();
      S.attAt = S.attAt || {};
      g.forEach((s) => { const k2 = `${key}|${s.col}`; if (!S.attAt[k2]) S.attAt[k2] = t0; });
      Object.keys(S.attAt).forEach((k2) => { if (Date.now() - S.attAt[k2] > 14 * 864e5) delete S.attAt[k2]; });
      const edited = JSON.stringify(Object.assign({}, (S.drafts[dk] || {}).marks)) !== sent;
      dropDraft();
      toast(`Đã ghi vào Sheet: ${r.written} ô điểm danh${r.ngay ? ' · ngày dạy' : ''}${r.done ? ' · Đã hoàn thành' : ''}.${edited ? ' Phần vừa sửa trong lúc ghi vẫn là nháp — bấm Ghi lần nữa.' : ''}`,
        edited || !cls || clsKey !== key ? null : { label: 'Ghi sổ tự động', fn: () => openSdb('so-dau-bai.html?auto=1') });
      // Đọc lại để thấy đúng như trên Sheet, giữ buổi đang xem (có thể đã đổi buổi trong lúc ghi)
      try { const n = await tabCSV(f.id, t.gid, null); save(); if (S.sel === key) await show(n, key, clsKey === key ? attendCol : col); } catch (e2) { /* lần đọc sau sẽ cập nhật */ }
    } catch (e) {
      const msg = e.code === 'not-found' && /action/i.test(e.message) ? 'Apps Script chưa cập nhật bản có chức năng ghi sổ lớp — nhờ admin deploy lại apps/Code.gs. Tạm dùng "Sao chép cột".'
        : e.code === 'unauthenticated' ? 'Phiên đăng nhập hết hạn — tải lại trang rồi ghi lại.'
        : e.source === 'apps-script' && (e.code === 'unavailable' || e.code === 'deadline-exceeded') ? 'Không kết nối được Apps Script — bản nháp vẫn giữ trên máy, thử lại sau hoặc dùng "Sao chép cột".'
        : e.message;
      status(''); toast(msg);
    } finally { writing = false; $('ddWriteBtn').disabled = false; }
  }
  async function copyColumn() {
    const marks = {};
    cls.students.forEach((s) => { marks[s.row] = markOf(s); });
    const g = group(), text = L.pasteText(cls.students, marks, g.length);
    const ref = L.cellRef(attendCol, cls.students[0].row);
    await copyText(text, `Đã sao chép ${text.split('\n').length} dòng × ${g.length} cột — mở Sheet và dán vào ô ${ref}.`);
  }
  /** Tin nhắn báo vắng buổi đang chọn (gửi GVCN / điều phối qua Zalo). */
  function noticeText() {
    const g = group(), s = g[0] || {}, d = L.dateOf(s.ngay) || new Date();
    const by = { v: [], nl: [] };
    let co = 0;
    cls.students.forEach((st) => { const m = markOf(st); if (by[m]) by[m].push(st.name); else co++; });
    const bai = g.map((x) => x.bai).filter(Boolean).join(' + ') || lessonText(L.summary(cls, lessons).nextLesson, names);
    const watch = L.watchList(cls).filter((x) => !by.v.includes(x.name));
    return [
      `Lớp ${cls.cls}${cls.school ? ' – ' + cls.school : ''}`,
      `${L.THU[d.getDay()]} ${fmtDate(d)} · Tiết ${g.map((x) => x.tiet).join(', ')}${bai ? ' · ' + bai : ''}: có mặt ${co}/${co + by.v.length}.`,
      by.v.length ? `Vắng (${by.v.length}): ${by.v.join(', ')}.` : 'Không có bạn nào vắng.',
      by.nl.length && `Đã nghỉ luôn: ${by.nl.join(', ')}.`,
      watch.length && `Cần nhắc chuyên cần: ${watch.map((x) => `${x.name} (vắng ${x.vang} tiết)`).join(', ')}.`,
    ].filter(Boolean).join('\n');
  }

  // ============================================================
  // CHUYÊN CẦN
  // ============================================================
  function paintStats() {
    $('ddStats').hidden = false;
    const st = L.stats(cls);
    const tot = st.sessions.reduce((a, x) => [a[0] + x.comat, a[1] + x.comat + x.vang], [0, 0]);
    $('ddRate').textContent = tot[1] ? `${st.sessions.length} tiết đã điểm danh · có mặt ${Math.round((tot[0] / tot[1]) * 100)}%` : 'chưa có buổi nào';
    const list = st.students.filter((x) => x.vang || x.nl).sort((a, b) => b.vang - a.vang || b.lien - a.lien);
    const tiets = (name) => { const s = cls.students.find((x) => x.name === name); return cls.sessions.filter((x) => s.marks[x.col] === 'v').map((x) => x.tiet); };
    $('ddAbsent').innerHTML = list.length ? list.map((x) => `<li class="${x.vang >= 3 || x.lien >= 2 ? 'is-warn' : ''}">
        <b>${esc(x.name)}</b> <span>${x.nl ? 'Nghỉ luôn' : `vắng ${x.vang} tiết`}${x.lien >= 2 ? ` · ${x.lien} tiết liền` : ''}</span>
        ${x.vang ? `<small>Tiết ${tiets(x.name).join(', ')}</small>` : ''}</li>`).join('')
      : '<li class="dd-empty">Chưa bạn nào vắng. Tuyệt vời!</li>';
    // Bản đồ vắng: các bạn có vắng × các tiết đã điểm danh gần nhất (chỉ đọc sổ lớp đã tải)
    const m = L.absenceMap(cls, 20);
    $('ddMap').innerHTML = m.rows.length ? `<details class="dd-map"><summary>Bản đồ vắng · ${m.rows.length} bạn × ${m.sessions.length} tiết gần nhất</summary><div class="dd-map-w"><table>
      <thead><tr><th>Học sinh</th>${m.sessions.map((s) => `<th title="${esc(s.ngay)}">${s.tiet}</th>`).join('')}<th>Vắng</th></tr></thead>
      <tbody>${m.rows.map((r) => `<tr class="${r.vang >= 3 ? 'is-warn' : ''}"><td>${esc(r.name)}</td>${r.cells.map((c) => `<td class="${c === 'v' ? 'is-v' : ''}" aria-label="${c === 'v' ? 'vắng' : c === 'x' ? 'có mặt' : 'chưa điểm danh'}">${c === 'v' ? 'V' : ''}</td>`).join('')}<td><b>${r.vang}</b></td></tr>`).join('')}</tbody></table></div></details>` : '';
  }

  // ============================================================
  // TỔNG QUAN CÁC LỚP (nhiều trường)
  // ============================================================
  const allTabs = () => S.links.flatMap((f) => f.tabs.map((t) => ({ f, t, key: `${f.id}|${t.gid}` })));
  // key → { at, row } (khỏi phân tích lại CSV mỗi lần vẽ). Không giữ tên trường trong đây — lấy lúc vẽ từ sổ (schoolOf),
  // để đổi/điền tên trường thì mọi lớp của sổ đó cùng chuyển nhóm.
  const ovMemo = new Map();
  async function ovRow(x) {
    const c = S.cache[x.key];
    if (!c) return { ...x, missing: true };
    const m = ovMemo.get(x.key);
    if (m && m.at === c.at) return { ...m.row, f: x.f, t: x.t }; // sổ có thể vừa được đọc lại (bản ghi mới)
    const p = L.parseClass(L.parseCSV(c.csv));
    if (!p) return { ...x, bad: true };
    const nm = await namesFor(p.cls), ls = L.lessonsOf(p.sessions, nm), sm = L.summary(p, ls);
    const row = { ...x, at: c.at, p, sm, nm, mineByName: L.isMine(p, S.me) };
    ovMemo.set(x.key, { at: c.at, row });
    return row;
  }
  let ovBusy = false;
  /** only: Set key lớp cần đọc (tự cập nhật lớp của tôi khi mở trang) — bỏ trống = mọi lớp. */
  async function loadAll(only) {
    if (ovBusy) return;
    ovBusy = true;
    $('ddOvLoad').disabled = true;
    const list = allTabs().filter((x) => !(only instanceof Set) || only.has(x.key));
    const todo = list.filter((x) => !S.cache[x.key] || Date.now() - S.cache[x.key].at >= FRESH_MS);
    let done = 0, fail = 0;
    const worker = async () => {
      while (todo.length) {
        const x = todo.shift();
        if (S.via[x.f.id]) {
          // Sổ riêng tư: các lớp cùng sổ đi chung 1 lượt Apps Script
          const same = [x].concat(todo.filter((y) => y.f.id === x.f.id)).slice(0, VIA_BATCH);
          same.forEach((y) => { const i = todo.indexOf(y); if (i >= 0) todo.splice(i, 1); });
          try {
            const tabs = await serverTabs(x.f.id, same.map((y) => y.t.gid));
            same.forEach((y) => { if (tabs[y.t.gid] != null) keepTab(x.f.id, y.t.gid, tabs[y.t.gid]); else { fail++; failed.set(y.key, 'no-tab'); } });
          } catch (e) { fail += same.length; same.forEach((y) => failed.set(y.key, (e && e.message) || 'lỗi')); }
          done += same.length;
        } else {
          try { await tabCSV(x.f.id, x.t.gid, FRESH_MS); } catch (e) { fail++; }
          done++;
        }
        $('ddOvInfo').textContent = `đang đọc ${done}/${done + todo.length} lớp${only instanceof Set ? ' của tôi' : ''}...`;
      }
    };
    try { await Promise.all([worker(), worker(), worker()]); } finally {
      if (!(only instanceof Set)) S.fullAt = Date.now(); // đã đọc cả bộ ít nhất 1 lần (máy mới) — xem autoRefresh
      save();
      ovBusy = false;
      $('ddOvLoad').disabled = false;
    }
    if (fail) toast(`${fail} lớp không đọc được — bấm "Đọc lại lớp này" ở dòng lớp đó (thẻ Các lớp), không cần cập nhật tất cả.`);
    else if (only instanceof Set && done) toast(`Đã cập nhật ${done} lớp của tôi từ Sheet.`);
    await paintOverview();
    // Lớp đang mở cũng vừa được đọc lại: hiện bản mới, giữ buổi đang điểm danh
    if (done && cls && clsKey === S.sel && S.cache[S.sel]) show(S.cache[S.sel], S.sel, attendCol);
  }
  /** Đọc lại đúng 1 lớp (lớp lỗi / chưa đọc ở bảng Các lớp) — không đụng các lớp khác. */
  async function readOne(key) {
    const f = fileOf(key), t = tabOf(key);
    if (!f || !t) return;
    $('ddOvInfo').textContent = `đang đọc lớp ${t.name}...`;
    try { await tabCSV(f.id, t.gid, null); save(); toast(`Đã đọc lớp ${t.name}.`); } catch (e) { toast(`Lớp ${t.name} vẫn chưa đọc được — kiểm tra quyền chia sẻ của file hoặc mạng.`); }
    await paintOverview();
    if (cls && clsKey === key && S.sel === key && S.cache[key]) show(S.cache[key], key, attendCol);
  }
  /** Mở trang: lớp của tôi (★ hoặc có tên trên Sheet) đọc lần cuối hơn 6 giờ trước → tự đọc lại, khỏi bấm "Cập nhật tất cả". */
  function autoRefresh() {
    if (navigator.onLine === false) return;
    if (S.links.length && !lastRows.some((r) => r.p)) {
      // Máy mới (chưa từng đọc cả bộ): đọc luôn, khỏi bấm. Máy đã đọc rồi mà nay trống (bộ nhớ đầy / Sổ đầu bài dọn bản cũ)
      // → chỉ đọc lại lớp của tôi, KHÔNG tự đọc lại cả 40–80 lớp mỗi lần mở trang (sổ riêng tư: mỗi lượt là Apps Script).
      if (!S.fullAt) { loadAll(); return; }
      const have = new Set(allTabs().map((x) => x.key));
      const mine = new Set(Object.keys(Object.assign({}, S.mineAuto, S.mine)).filter((k) => have.has(k)));
      if (mine.size) loadAll(mine);
      return;
    }
    const keys = new Set(lastRows.filter((r) => (S.mine[r.key] || r.mineByName) && r.at && Date.now() - r.at >= FRESH_MS).map((r) => r.key));
    if (keys.size) loadAll(keys);
  }
  /** Trong Sổ đầu bài: lọc theo trường + giáo viên của sổ đang mở (chỉ khi đổi sổ — chọn tay sau đó vẫn giữ). */
  let bookWant = null, bookSeen = '', bookTeacher = '', openWant = null;
  /** Mở lớp Sổ đầu bài nhờ (tên lớp + trường + ngày 'YYYY-MM-DD'): đúng buổi hôm đó nếu Sheet đã có ngày. */
  function openFromBook() {
    const w = openWant;
    if (!w || !lastRows.some((r) => r.p)) return false;
    openWant = null;
    const k = L.classKey(w.cls);
    const r = lastRows.find((x) => x.p && [x.t && x.t.name, x.p.cls].some((n) => n && L.classKey(n) === k) && (!w.school || SRC.sameSchool(schoolOf(x.f), w.school)))
      || lastRows.find((x) => x.p && [x.t && x.t.name, x.p.cls].some((n) => n && L.classKey(n) === k));
    if (!r) { showTab('classes'); toast(`Chưa thấy sổ lớp ${w.cls} — kiểm tra link sổ lớp ở Cài đặt.`); return true; }
    const [y, m, d] = w.date.split('-').map(Number), day = y ? new Date(y, m - 1, d).toDateString() : '';
    const s = day && r.p.sessions.find((x) => { const dt = L.dateOf(x.ngay, new Date()); return dt && dt.toDateString() === day; });
    selectClass(r.key, s ? s.col : undefined);
    return true;
  }
  function followBook() {
    const d = bookWant;
    if (!d || !lastRows.some((r) => r.p)) return false;
    bookWant = null;
    const sig = `${lower(d.school)}|${lower(d.teacher)}`;
    if (sig === bookSeen) return false;
    bookSeen = sig;
    let changed = false;
    const sch = d.school && [...new Set(lastRows.map((r) => schoolOf(r.f)))].find((n) => SRC.sameSchool(n, d.school));
    if (sch && lower(sch) !== S.fSchool) { S.fSchool = lower(sch); changed = true; }
    bookTeacher = d.teacher || ''; // GV của sổ khác GV đang xem → lịch tuần có nút "Xem lịch" (không tự đổi)
    if (changed) { save(); paintOverview(); }
    return changed;
  }
  let ovSeq = 0;
  async function paintOverview() {
    if (!S.links.length) { ['ddOverview', 'ddWeek', 'ddToday'].forEach((id) => { $(id).hidden = true; }); return; }
    $('ddOverview').hidden = false;
    document.querySelectorAll('#ddScope [data-scope]').forEach((b) => { const on = b.dataset.scope === S.scope; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
    const seq = ++ovSeq;
    const rows = await Promise.all(allTabs().map(ovRow));
    if (seq !== ovSeq) return; // lần vẽ mới hơn đã chạy (bấm lọc liên tục / đọc xong nhiều lớp cùng lúc) — bỏ bản cũ
    if (await fillSchools(false)) { paintLinks(); paintPick(); }
    if (seq !== ovSeq) return;
    lastRows = rows;
    if (bookWant && followBook()) return; // sổ vừa đổi: vẽ lại theo trường + GV của sổ
    if (openWant) setTimeout(openFromBook, 0); // Sổ đầu bài nhờ mở 1 lớp lúc khung mới tải
    // Nhớ lớp có tên mình trên Sheet (vài chục byte) — bản đọc bị dọn vẫn biết lớp nào là của tôi để đọc lại đúng lớp đó
    const auto = {};
    // Lịch giảng dạy (đã có trên máy) là nguồn chính của "Lớp của tôi": lớp có trong lịch tuần này. Chưa có lịch → theo tên trên Sheet
    const who = curTeacher() || S.me;
    needTkb(who, L.mondayOf(new Date()));
    const tk = tkbNow(who), lgd = !!(tk && tk.lgd);
    const inTkb = (r) => !!(tk && tk.own && tk.own.length && L.tkbDaysText(tk.own, [r.t.name, r.p && r.p.cls], schoolOf(r.f), sameSch));
    rows.forEach((r) => { r.mineByTkb = inTkb(r); if (r.mineByTkb || (!lgd && r.mineByName)) auto[r.key] = 1; });
    if (rows.some((r) => r.p) && JSON.stringify(auto) !== JSON.stringify(S.mineAuto || {})) { S.mineAuto = auto; save(); }
    paintFilters(rows);
    const today = new Date().getDay(), loaded = rows.filter((r) => r.sm);
    const isMine = (r) => S.mine[r.key] || r.mineByTkb || (!lgd && r.mineByName);
    let shown = filtered(rows);
    if (S.scope === 'mine') shown = shown.filter(isMine);
    const bad = rows.filter((r) => r.missing && failed.has(r.key)).length, missing = rows.filter((r) => r.missing).length - bad;
    $('ddOvInfo').textContent = `${loaded.length}/${rows.length} lớp đã đọc${bad ? ` · ${bad} lớp lỗi — bấm "Đọc lại lớp này" ở thẻ Các lớp` : ''}${missing ? ` · ${missing} lớp chưa đọc — bấm "Cập nhật tất cả"` : ''}`;
    // Gộp theo trường không phân biệt hoa thường ("TiH Phong Phú 2" = "TIH PHONG PHÚ 2")
    const by = new Map();
    shown.forEach((r) => { const k = lower(schoolOf(r.f)); if (!by.has(k)) by.set(k, { name: schoolOf(r.f), rows: [] }); by.get(k).rows.push(r); });
    const empty = S.scope === 'mine' ? 'Chưa đánh dấu lớp của tôi — bấm ☆ ở cột đầu (chọn "Tất cả"), hoặc nhập "Tên của tôi" ở thẻ Cài đặt.' : 'Chưa có lớp.';
    $('ddOv').innerHTML = shown.length ? [...by.values()].sort((a, b) => byText(a.name, b.name)).map(({ name: school, rows: rs }) => `<h3>${esc(school)}</h3>
      <table class="dd-table"><thead><tr><th scope="col"><span class="sr-only">Lớp của tôi</span></th><th scope="col">Lớp</th><th scope="col">Đã dạy</th><th scope="col">Gần nhất</th><th scope="col">Tiếp theo</th><th scope="col">Lịch</th></tr></thead>
      <tbody>${rs.sort((a, b) => byText(a.t.name, b.t.name)).map((r) => {
        const sm = r.sm, star = isMine(r) ? '★' : '☆';
        const starTip = S.mine[r.key] ? 'Lớp của tôi (đã đánh dấu)' : r.mineByTkb ? 'Có trong Lịch giảng dạy' : isMine(r) ? 'Có tên thầy cô trên Sheet' : 'Đánh dấu lớp của tôi';
        if (!sm) {
          const why = r.bad ? 'không đúng mẫu FORM' : failed.has(r.key) ? 'không đọc được lần trước' : 'chưa đọc';
          return `<tr class="${failed.has(r.key) ? 'is-fail' : ''}"><td><button type="button" class="dd-star" data-star="${r.key}" aria-pressed="${!!S.mine[r.key]}" title="Lớp của tôi">${star}</button></td><td><button type="button" class="dd-link" data-open="${r.key}">${esc(r.t.name)}</button></td><td colspan="4" class="dd-muted">${why}${r.bad ? '' : ` <button type="button" class="dd-tbtn" data-read="${r.key}">Đọc lại lớp này</button>`}</td></tr>`;
        }
        const nx = sm.next, nxText = nx ? `Tiết ${nx.tiet} · ${nx.bai ? lessonText(sm.nextLesson, r.nm) || nx.bai : sm.nextLesson ? 'dự kiến ' + lessonText(sm.nextLesson, r.nm) : '—'}` : 'xong';
        const stale = sm.lastDate && (Date.now() - sm.lastDate) > 9 * 864e5 && nx;
        // Cột Lịch: theo TKB (Lịch giảng dạy / sổ) khi có; không có trong TKB thì ghi mờ các thứ đã dạy gần đây
        const tkbDays = tk && tk.cells ? L.tkbDaysText(tk.cells, [r.t.name, r.p.cls], schoolOf(r.f), sameSch) : '';
        const dayCell = tkbDays ? `<b>${esc(tkbDays)}</b>` : sm.daysText ? `<span class="dd-muted" title="Không có trong ${lgd ? 'Lịch giảng dạy' : 'TKB'} tuần này — các thứ đã dạy gần đây">${esc(sm.daysText)}</span>` : '—';
        const todayRow = tkbDays ? tkbDays.includes(L.THU[today] + ' ') : sm.days.includes(today);
        return `<tr class="${todayRow ? 'is-today' : ''}"><td><button type="button" class="dd-star" data-star="${r.key}" aria-pressed="${!!S.mine[r.key]}" title="${starTip}">${star}</button></td>
          <td><button type="button" class="dd-link" data-open="${r.key}">${esc(r.t.name)}</button></td>
          <td><span class="dd-mini" style="--p:${sm.total ? Math.round((sm.done / sm.total) * 100) : 0}%"></span> ${sm.done}/${sm.total}</td>
          <td class="${stale ? 'is-stale' : ''}" title="${stale ? 'Hơn 9 ngày chưa có tiết mới — kiểm tra lịch hoặc nhắc cập nhật Sheet' : ''}">${esc(sm.last ? `${sm.last.ngay} · ${sm.last.bai}` : '—')}</td>
          <td>${esc(nxText)}</td><td>${dayCell}${sm.perDay === 2 ? ' · 2 tiết' : ''}</td></tr>`;
      }).join('')}</tbody></table>`).join('') : `<p class="dd-hint">${esc(empty)}</p>`;
    paintWatch(shown);
    paintWeek();
  }

  /** Học sinh cần chú ý ở các lớp đang hiện (đã đọc): vắng ≥3 tiết hoặc 2 tiết liền. */
  let watchText = '';
  function paintWatch(rows) {
    const items = rows.filter((r) => r.p).map((r) => ({ r, w: L.watchList(r.p) })).filter((x) => x.w.length)
      .sort((a, b) => byText(schoolOf(a.r.f), schoolOf(b.r.f)) || byText(a.r.t.name, b.r.t.name));
    const n = items.reduce((a, x) => a + x.w.length, 0);
    $('ddWatchN').textContent = n ? `${n} bạn` : '';
    $('ddWatchCopy').hidden = !n;
    const why = (x) => (x.lien >= 2 && x.lien === x.vang ? `vắng ${x.vang} tiết liền` : x.lien >= 2 ? `vắng ${x.vang} tiết, ${x.lien} tiết liền gần nhất` : `vắng ${x.vang} tiết`);
    $('ddWatchList').innerHTML = n ? items.map(({ r, w }) => `<li><button type="button" class="dd-link" data-open="${r.key}">${esc(r.t.name)}</button> <small>${esc(schoolOf(r.f))}</small>
        <span>${w.map((x) => `<b>${esc(x.name)}</b> (${esc(why(x))})`).join(' · ')}</span></li>`).join('')
      : '<li class="dd-muted">Chưa có bạn nào vắng nhiều trong các lớp đang xem.</li>';
    watchText = items.map(({ r, w }) => `${r.t.name} – ${schoolOf(r.f)}: ${w.map((x) => `${x.name} (${why(x)})`).join('; ')}`).join('\n');
  }

  // ============================================================
  // LỌC THEO TRƯỜNG · GIÁO VIÊN — LỊCH GIẢNG DẠY THEO TUẦN
  // ============================================================
  let lastRows = [];
  let weekOff = 0; // 0 = tuần này
  let weekPlanText = '', monthText = '';
  const curTeacher = () => S.fTeacherName || '';
  const filtered = (rows) => rows.filter((r) => (!S.fSchool || lower(schoolOf(r.f)) === S.fSchool)
    && (!S.fTeacher || (r.p && L.teachersOf(r.p)[S.fTeacher])));
  const planInput = (rows) => rows.filter((r) => r.p).map((r) => ({ key: r.key, school: schoolOf(r.f), cls: r.p, sm: r.sm }));
  /** Ô chọn Trường + Giáo viên (GV lấy từ ô TÊN GV của các lớp đã đọc, theo trường đang chọn). */
  function paintFilters(rows) {
    const sc = new Map();
    rows.forEach((r) => { const k = lower(schoolOf(r.f)); if (!sc.has(k)) sc.set(k, schoolOf(r.f)); });
    // Lần đầu: chọn sẵn trường của Sổ đầu bài (khỏi lọc tay trong danh sách mọi trường, mọi lớp)
    if (!S.fInit && sc.size) {
      S.fInit = true;
      try {
        const bk = SRC.listBooks(localStorage, (global.EduCurrentUser && global.EduCurrentUser.uid) || '').find((b) => b.school);
        const hit = bk && [...sc.entries()].find(([, n]) => SRC.sameSchool(n, bk.school));
        if (hit && !S.fSchool) { S.fSchool = hit[0]; save(); paintPick(); }
      } catch (e) { /* không có sổ đầu bài: giữ Tất cả trường */ }
    }
    if (S.fSchool && !sc.has(S.fSchool)) S.fSchool = '';
    $('ddFSchool').innerHTML = '<option value="">Tất cả trường</option>' + [...sc.entries()].sort((a, b) => byText(a[1], b[1]))
      .map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join('');
    $('ddFSchool').value = S.fSchool || '';
    const tc = new Map();
    rows.forEach((r) => {
      if (!r.p || (S.fSchool && lower(schoolOf(r.f)) !== S.fSchool)) return;
      // Gộp tên cùng một người ("Hoài Bảo" + "Nguyễn Hoài Bảo"): mỗi lớp tính 1 lần cho người đó, hiện tên đầy đủ nhất
      const seen = new Set();
      Object.entries(L.teachersOf(r.p)).forEach(([k, v]) => {
        let key = [...tc.keys()].find((x) => L.sameName(x, k)) || k;
        const e = tc.get(key) || { name: v.name, classes: 0, tiet: 0 };
        if (v.name.length > e.name.length) { tc.delete(key); key = lower(v.name); e.name = v.name; }
        if (![...seen].some((x) => L.sameName(x, key))) { e.classes++; seen.add(key); }
        e.tiet += v.tiet; tc.set(key, e);
      });
    });
    if (S.fTeacher && !tc.has(S.fTeacher)) { const k2 = [...tc.keys()].find((x) => L.sameName(x, S.fTeacher)); if (k2) { S.fTeacher = k2; S.fTeacherName = tc.get(k2).name; save(); } }
    if (S.fTeacher && !tc.has(S.fTeacher)) { S.fTeacher = ''; S.fTeacherName = ''; }
    // Tôi ("Tên của tôi") đứng đầu danh sách, các thầy cô khác theo tên
    const isMe = (n) => !!(S.me && L.sameName(n, S.me));
    $('ddFTeacher').innerHTML = `<option value="">Tất cả giáo viên${tc.size ? ` (${tc.size})` : ''}</option>` + [...tc.entries()].sort((a, b) => isMe(b[1].name) - isMe(a[1].name) || byText(a[1].name, b[1].name))
      .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)}${isMe(v.name) ? ' (tôi)' : ''} — ${v.classes} lớp${v.tiet ? ` · ${v.tiet} tiết đã dạy` : ''}</option>`).join('');
    $('ddFTeacher').value = S.fTeacher || '';
  }
  const KIND = { done: 'Đã dạy', planned: 'Chưa tick hoàn thành', expected: 'Dự kiến', missing: 'Sheet chưa cập nhật', tkb: 'Chưa có sổ lớp' };
  const BUOI = { m: 'Sáng', a: 'Chiều', '': '' }, BUOI_ORD = { m: 0, a: 1, '': 2 };
  // ── Buổi, tiết, giờ dạy tự động theo Lịch giảng dạy (js/so-lop/tkb-source.js: Lịch tuần + TKB lớp + Giờ tiết,
  //    2 lượt đọc/tuần đang xem, lưu trên máy) ──
  const TKB = global.EduSoLopTkb;
  let profile = null;
  const tkbMemo = new Map(); // 'tên gv|weekKey' → { cells, from, fallback } | { none, code } | { loading }
  const tkbKey = (who, mon) => `${lower(who)}|${TKB ? TKB.weekKeyOf(mon) : ''}`;
  /** Chưa có TKB của GV + tuần này trong phiên → đọc (nền), xong thì vẽ lại lịch từ bản đã có. Mỗi cặp chỉ 1 lần/phiên. */
  function needTkb(who, mon) {
    if (!TKB || !who) return;
    const k = tkbKey(who, mon);
    if (tkbMemo.has(k)) return;
    // 1) Vẽ ngay từ bản trên máy (0 lượt đọc): TKB trong Sổ đầu bài + TKB trường đã lấy. own = ô TKB riêng của GV này.
    let local = null;
    try {
      const uid = (global.EduCurrentUser && global.EduCurrentUser.uid) || (profile && profile.uid) || '';
      const cells = SRC.cellsFromBooks(localStorage, uid, mon, who);
      const more = SRC.cellsFromSchoolTkb(localStorage, uid, mon, new Set(cells.map((c) => c.cls)));
      if (cells.length || more.length) local = { cells: cells.concat(more), own: cells, sdb: true, school: !cells.length };
    } catch (e) { /* không có sổ */ }
    tkbMemo.set(k, local ? Object.assign({ loading: true }, local) : { loading: true });
    // 2) Lịch giảng dạy (nguồn chính: lớp, thứ, tiết, giờ thật, cả trường khác). Bản đọc lưu trên máy theo tuần nên
    //    mở lại không đọc lại; chỉ tuần đang xem + "Hôm nay". Lớp không có trong Lịch giảng dạy vẫn theo bản trên máy.
    (async () => {
      const code = await TKB.codeOf(who, profile);
      const [w, raw] = code ? await Promise.all([TKB.week(code, mon), TKB.periods(code)]) : [null, null];
      const TT = global.EduModels && global.EduModels.TeachingTimetable;
      const times = TT && TT.normalizePeriodTimesDoc ? TT.normalizePeriodTimesDoc(raw) : (raw && raw.byDay) || null;
      const lgd = w ? L.tkbCells(w.days, times) : [];
      if (lgd.length) {
        const has = new Set(lgd.map((c) => c.cls));
        const rest = local ? local.cells.filter((c) => !has.has(c.cls)) : [];
        tkbMemo.set(k, { cells: lgd.concat(rest), own: lgd.concat(local ? local.own.filter((c) => !has.has(c.cls)) : []), lgd: true, from: w.from, fallback: w.fallback });
      } else tkbMemo.set(k, local || { none: true, code: code == null ? '?' : code });
    })().catch(() => { tkbMemo.set(k, local || { none: true, code: '?' }); }).then(() => paintOverview()); // cả thẻ Các lớp (cột Lịch, Lớp của tôi)
  }
  /** Buổi của 1 mục lịch: TKB khớp lớp + thứ (+ trường) trước; không khớp (dạy bù, chưa có TKB) → buổi GV tự xếp. */
  function slotOf(e, who) {
    if (e.part) return { b: e.part, tiet: e.partTiet, time: e.partTime, tkb: true }; // nửa sáng / nửa chiều đã tách (splitByTkb)
    const m = tkbMemo.get(tkbKey(who, L.mondayOf(e.date)));
    if (m && m.cells) {
      const r = lastRows.find((x) => x.key === e.key);
      for (const n of [r && r.t ? r.t.name : '', e.cls && e.cls.cls]) {
        const h = n ? L.tkbFor(m.cells, n, e.school, e.date, SRC.sameSchool) : null;
        if (h) return { b: h.b, tiet: h.tiet, m: h.m, a: h.a, time: h.time[h.b] || '', times: h.time, tkb: true };
      }
    }
    return { b: L.buoiOf(S.slots, e.key, e.date), tiet: [], tkb: false };
  }
  /** Lịch tuần theo TKB (L.tkbPlan): có Lịch giảng dạy thì theo đúng lịch đó — lớp ngoài lịch không đoán "Dự kiến",
      lớp trong lịch chưa có sổ lớp vẫn hiện (thẻ "Chưa có sổ lớp"). Chưa có TKB nào → đoán theo các buổi đã dạy. */
  const sameSch = (a, b) => SRC.sameSchool(a, b) || lower(a) === lower(b);
  const namesOf = (c) => { const r = lastRows.find((x) => x.key === c.key); return [r && r.t ? r.t.name : '', c.cls && c.cls.cls]; };
  function planWeek(input, who, mon, now) {
    const m = tkbMemo.get(tkbKey(who, mon)) || {};
    return L.tkbPlan(input, who, mon, now, { cells: m.cells || [], own: m.own || [], namesOf, same: sameSch, strict: !!m.lgd });
  }
  /** Bản TKB tuần này của GV đang xem (đã có trên máy) — cột Lịch + "Lớp của tôi" ở thẻ Các lớp. */
  const tkbNow = (who) => (who ? tkbMemo.get(tkbKey(who, L.mondayOf(new Date()))) : null) || null;
  const slotOrder = (x) => BUOI_ORD[x.b] * 100 + (x.tiet[0] || 99);
  /** TKB cho lớp dạy cả sáng lẫn chiều cùng ngày (vd 4/1 tiết 3 + tiết 7) và Sheet có đủ tiết hôm đó → 2 thẻ:
      các tiết đầu vào buổi sáng, phần còn lại vào buổi chiều. Sheet ít tiết hơn TKB thì giữ 1 thẻ (ghi đủ tiết TKB). */
  function splitByTkb(plan, who) {
    return plan.flatMap((e) => {
      const s = slotOf(e, who);
      if (!s.tkb || !s.m || !s.a || !s.m.length || !s.a.length || e.sessions.length < s.m.length + s.a.length) return [e];
      const k = s.m.length;
      return [Object.assign({}, e, { sessions: e.sessions.slice(0, k), part: 'm', partTiet: s.m, partTime: s.times.m }),
        Object.assign({}, e, { sessions: e.sessions.slice(k), part: 'a', partTiet: s.a, partTime: s.times.a })];
    });
  }
  // "Sáng 07:30–08:05" (có giờ tiết) · "Sáng tiết 2" (chưa có giờ) · "Sáng" (xếp tay)
  const partText = (b, tiet, time) => BUOI[b] + (time ? ' ' + time : tiet && tiet.length ? ' tiết ' + tiet.join(', ') : '');
  const slotText = (x) => (!x.b ? '' : x.m && x.m.length && x.a && x.a.length ? `${partText('m', x.m, x.times.m)} · ${partText('a', x.a, x.times.a)}`
    : partText(x.b, x.tiet, x.time));
  function tkbNote(who, mon) {
    const m = tkbMemo.get(tkbKey(who, mon));
    if (!TKB || !m) return '';
    if (m.loading && !m.cells) return 'Đang đọc Lịch giảng dạy...';
    if (m.lgd) return m.fallback ? `Tuần này Lịch giảng dạy chưa có lịch — xếp theo tuần ${esc(m.from.split('-').reverse().slice(0, 2).join('/'))} (gần nhất). Bài, tiết PPCT và điểm danh lấy từ sổ lớp của Điều phối.` : 'Lớp, buổi, tiết, giờ theo Lịch giảng dạy của thầy/cô · bài, tiết PPCT và điểm danh lấy từ sổ lớp của Điều phối.';
    if (m.sdb) return m.school ? 'Buổi, tiết, giờ dạy theo TKB của trường đã lấy ở Sổ đầu bài (lấy lại khi trường đổi TKB: Sổ đầu bài → Thời khóa biểu).' : 'Buổi, tiết, giờ dạy theo thời khóa biểu trong Sổ đầu bài của thầy/cô (sửa ở Sổ đầu bài → Thời khóa biểu).';
    if (m.cells) return m.fallback ? `Tuần này Lịch giảng dạy chưa có lớp — xếp theo Lịch tuần ${esc(m.from.split('-').reverse().slice(0, 2).join('/'))} (TKB gần nhất).` : 'Buổi, tiết, giờ dạy theo Lịch tuần + Giờ tiết ở Lịch giảng dạy.';
    if (m.code === '?') return 'Không đọc được Lịch giảng dạy (mạng hoặc quyền — chi tiết ở Console) — đang dùng buổi xếp tay.';
    const go = ' <a href="so-dau-bai.html?tkb=1" target="eduquiz-sodaubai"><b>Lấy TKB của trường</b></a> (dán link tab TKB giáo viên bộ môn, 1 lần) để lịch tự xếp đúng buổi, tiết.';
    if (!m.code) return `Chưa có TKB của "${esc(who)}" (Sổ đầu bài chưa có TKB, Lịch giảng dạy không thấy tên).${go}`;
    return `Chưa có TKB của giáo viên này ở Sổ đầu bài và Lịch giảng dạy.${go}`;
  }
  function weekText(e, nm) {
    if (e.kind === 'missing') return 'Ngày thường dạy — chưa có buổi trên Sheet';
    if (e.kind === 'tkb') return 'Theo Lịch giảng dạy';
    if (!e.sessions.length) return 'Tiết kế tiếp';
    const ss = e.sessions, tiet = ss.map((x) => x.tiet).join(', ');
    let bai = ss.map((x) => x.bai).filter(Boolean).join(' · ');
    if (!bai && e.kind === 'expected' && e.first) {
      const sm = (lastRows.find((r) => r.key === e.key) || {}).sm;
      if (sm && sm.nextLesson) bai = 'dự kiến ' + lessonText(sm.nextLesson, nm || {});
    }
    return `Tiết ${tiet}${bai ? ' · ' + bai : ''}`;
  }
  /** Lịch tuần của GV đang lọc (hoặc "Tên của tôi"): Thứ 2 → Thứ 7, mỗi ô là các lớp dạy hôm đó. */
  /** Hôm nay (lịch của GV hôm nay) + Việc cần làm (tiết đã qua chưa tick Hoàn thành, ngày thường dạy Sheet chưa có buổi). */
  function paintToday(rows, who) {
    const now = new Date();
    $('ddToday').hidden = !who || !rows.length;
    if ($('ddToday').hidden) return;
    const input = planInput(rows), name = (key, c) => { const r = rows.find((x) => x.key === key); return r && r.t ? r.t.name : c.cls; };
    const tietOf = (ss) => ss.length ? `Tiết ${ss.map((x) => x.tiet).join(', ')}` : '';
    // main = đã điểm danh xong: 1 chạm ghi luôn (vắng + bài + nhận xét tự điền, chỉ cần xem lại), không qua khung nhập
    const bookBtn = (key, col, main) => `<button type="button" class="dd-tbtn${main ? ' is-main' : ''}" data-book="${key}" data-col="${col}"${main ? ' data-auto="1" title="Ghi luôn vào Sổ đầu bài: vắng, bài, nhận xét tự điền — chỉ cần xem lại"' : ''}>${main ? 'Ghi sổ tự động' : 'Ghi sổ'}</button>`;
    const item = (key, col, title, sub, btn, more, tag, st) => `<li${st === 'now' || st === 'next' ? ` class="is-${st}"` : st === 'past' ? ' class="is-past"' : ''}><div><b>${esc(title)}</b>${tag || ''}<small>${esc(sub)}</small></div>
      <span class="dd-task-acts">${more || ''}${btn ? `<button type="button" class="dd-tbtn${more && more.includes('is-main') ? '' : ' is-main'}" data-open="${key}"${col >= 0 ? ` data-col="${col}"` : ''}>${btn}</button>` : ''}</span></li>`;
    // Trạng thái điểm danh buổi đó: nháp trên máy · đã có trên Sheet · chưa (đọc từ bản đã lưu, không mạng)
    const attTag = (key, ss) => {
      const r = rows.find((x) => x.key === key);
      if (!r || !r.p || !ss.length) return '';
      if (ss.some((s) => L.draftChanges(r.p, S.drafts[`${key}|${s.col}`], s.col))) return '<em class="dd-tag is-draft">nháp chưa ghi</em>';
      const n = r.p.students.filter((st) => ss.some((s) => st.marks[s.col])).length;
      return n ? `<em class="dd-tag is-ok">đã điểm danh</em>` : '<em class="dd-tag">chưa điểm danh</em>';
    };
    // Sổ đầu bài cùng máy: chỉ nhắc khi thầy/cô đang dùng sổ (đã có tiết ghi), đọc localStorage, không qua mạng
    const books = SRC.listBooks(localStorage, S.owner), usesBook = books.some((b) => b.entries.length);
    const unwritten = (e) => usesBook && e.sessions.length > 0 && SRC.bookEntries(books, e.school, e.cls.cls, SRC.isoDay(e.date)) < e.sessions.length;
    // Đã điểm danh xong → nút chính đổi sang "Ghi sổ" (bước kế tiếp), khỏi bấm 2 nút ngang hàng
    const attDone = (e) => { const r = rows.find((x) => x.key === e.key); return !!(r && r.p && e.sessions.length && r.p.students.some((st) => e.sessions.some((x) => st.marks[x.col]))); };
    $('ddTodayDate').textContent = `${L.THU[now.getDay()]} ${fmtDate(now)}`;
    const today = planWeek(input, who, L.mondayOf(now), now).filter((e) => e.date.toDateString() === now.toDateString() && e.kind !== 'missing')
      .map((e, i) => ({ e, i, s: slotOf(e, who) })).sort((x, y) => slotOrder(x.s) - slotOrder(y.s) || x.i - y.i).map((x) => x.e);
    // Theo giờ TKB: tiết đang dạy / sắp tới gần nhất (dưới 3 giờ nữa) — nhìn là biết lớp cần lo trước
    const stt = L.dayStatus(today.map((e) => slotText(slotOf(e, who))), now);
    const nowTag = (i) => { const x = stt[i]; return x.st === 'now' ? '<em class="dd-tag is-now">Đang dạy</em>' : x.st === 'next' && x.mins <= 180 ? `<em class="dd-tag is-next">${x.mins < 60 ? x.mins + ' phút nữa' : `${Math.floor(x.mins / 60)} giờ${x.mins % 60 ? ' ' + (x.mins % 60) + ' phút' : ''} nữa`}</em>` : ''; };
    $('ddTodayList').innerHTML = today.length ? today.map((e, i) => item(e.key, e.sessions[0] ? e.sessions[0].col : -1, name(e.key, e.cls),
      [slotText(slotOf(e, who)), e.school, weekText(e, (rows.find((r) => r.key === e.key) || {}).nm), e.kind === 'done' ? 'đã tick hoàn thành' : '', usesBook && e.sessions.length && !unwritten(e) ? 'đã ghi sổ đầu bài' : ''].filter(Boolean).join(' · '),
      e.key ? 'Điểm danh' : '', e.sessions[0] && (!usesBook || unwritten(e)) ? bookBtn(e.key, e.sessions[0].col, attDone(e)) : '', nowTag(i) + attTag(e.key, e.sessions), stt[i].st)).join('')
      : nextDayHtml(input, who, now, name, item);
    const unt = L.untickedSessions(input, who, now, 30);
    const miss = planWeek(input, who, L.mondayOf(now), now).filter((e) => e.kind === 'missing');
    const title = (e) => `${name(e.key, e.cls)} · ${L.THU[e.date.getDay()]} ${fmtDate(e.date)}`;
    // Điểm danh nháp chưa ghi vào Sheet (nháp chỉ nằm trên máy này, dễ quên nhất nên xếp đầu)
    const drafts = rows.flatMap((r) => Object.keys(S.drafts).filter((k) => k.startsWith(r.key + '|')).map((k) => {
      const col = +k.slice(r.key.length + 1), s = r.p.sessions.find((x) => x.col === col), n = L.draftChanges(r.p, S.drafts[k], col);
      return s && n ? item(r.key, col, `${r.t.name} · Tiết ${s.tiet}`, `${schoolOf(r.f)} · ${n} ô điểm danh chưa ghi vào Sheet`, 'Mở') : '';
    })).filter(Boolean);
    const past = planWeek(input, who, L.mondayOf(now), now).filter((e) => e.date.toDateString() !== now.toDateString() && e.date < now && unwritten(e));
    const todo = drafts.concat(unt.map((e) => item(e.key, e.sessions[0].col, title(e), `${e.school} · ${tietOf(e.sessions)} chưa tick "Đã hoàn thành"`, 'Mở')))
      .concat(miss.map((e) => item(e.key, -1, title(e), `${e.school} · ngày thường dạy nhưng Sheet chưa có buổi — điểm danh và ghi ngày`, 'Mở')))
      .concat(past.map((e) => item(e.key, e.sessions[0].col, title(e), `${e.school} · ${tietOf(e.sessions)} chưa ghi sổ đầu bài`, '', bookBtn(e.key, e.sessions[0].col))));
    $('ddTodoN').textContent = todo.length ? `${todo.length}` : '';
    $('ddAutoLink').hidden = !past.length; // có tiết đã dạy chưa ghi sổ đầu bài → ghi tự động 1 lần (vắng + bài + nhận xét)
    const TODO_SHOW = 5, more = todo.length - TODO_SHOW;
    $('ddTodoList').innerHTML = todo.length ? todo.slice(0, TODO_SHOW).join('')
      + (more > 0 ? `<li class="dd-more"><details><summary>Xem thêm ${more} việc</summary><ul class="dd-tasks">${todo.slice(TODO_SHOW).join('')}</ul></details></li>` : '') : '<li class="dd-muted"><i class="fa-solid fa-check" aria-hidden="true"></i> Không còn việc tồn — Sheet đã cập nhật đủ.</li>';
  }
  /** Ngày dạy gần nhất sau hôm nay (tuần này + 2 tuần tới) — để "Hôm nay" trống vẫn có việc để bấm. */
  function nextDayHtml(input, who, now, name, item) {
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    for (let w = 0; w < 3; w++) {
      const mon = L.mondayOf(now, w);
      const es = planWeek(input, who, mon, now).filter((e) => e.date > end && e.kind !== 'missing').sort((a, b) => a.date - b.date);
      if (!es.length) continue;
      const day = es[0].date.toDateString(), list = es.filter((e) => e.date.toDateString() === day);
      const d = list[0].date;
      return `<li class="dd-muted">Hôm nay không có lớp. Buổi dạy tới: <b>${L.THU[d.getDay()]} ${fmtDate(d)}</b> · ${list.length} lớp</li>`
        + list.map((e) => item(e.key, e.sessions[0] ? e.sessions[0].col : -1, name(e.key, e.cls), [e.school, weekText(e, null)].join(' · '), e.key ? 'Mở' : '')).join('');
    }
    return '<li class="dd-muted">Hôm nay và 2 tuần tới chưa có lớp nào theo lịch trên Sheet.</li>';
  }
  /** Lớp của tôi chưa có bản đọc (lỗi mạng / quyền / bộ nhớ bị dọn) thì không có trên lịch — báo ngay trên lịch kèm nút
      đọc lại ĐÚNG các lớp đó, khỏi bấm "Cập nhật tất cả" (đọc lại 40–80 lớp, sổ riêng tư mỗi lượt là Apps Script). */
  let warnKeys = [];
  function paintWeekWarn() {
    const mine = Object.assign({}, S.mineAuto, S.mine);
    const miss = lastRows.filter((r) => r.missing && mine[r.key] && (!S.fSchool || lower(schoolOf(r.f)) === S.fSchool));
    warnKeys = miss.map((r) => r.key);
    const w = $('ddWeekWarn');
    w.hidden = !miss.length;
    if (!miss.length) return;
    const names = miss.slice(0, 6).map((r) => esc(r.t.name)).join(', ') + (miss.length > 6 ? ` và ${miss.length - 6} lớp khác` : '');
    w.innerHTML = `<span>${miss.length} lớp của tôi chưa đọc được nên chưa có trên lịch: <b>${names}</b>.</span>
      <button type="button" class="dd-tbtn" id="ddWeekReread"${ovBusy ? ' disabled' : ''}>Đọc lại ${miss.length === 1 ? 'lớp này' : miss.length + ' lớp này'}</button>`;
  }
  function paintWeek() {
    $('ddToday').hidden = true; // paintToday mở lại khi đã biết GV + có lớp đã đọc
    const card = $('ddWeek');
    card.hidden = !S.links.length;
    if (!lastRows.some((r) => r.p)) {
      $('ddWeekWarn').hidden = true;
      $('ddWeekGrid').innerHTML = '<p class="dd-hint">Chưa đọc lớp nào trên máy này — bấm <b>Cập nhật tất cả</b> ở trên để đọc các lớp rồi xem lịch.</p>';
      $('ddMonth').textContent = ''; weekPlanText = ''; monthText = ''; $('ddMonthCopy').hidden = true;
      return;
    }
    const who = curTeacher() || S.me;
    const mon = L.mondayOf(new Date(), weekOff), sun = new Date(mon); sun.setDate(sun.getDate() + 6);
    $('ddWeekRange').textContent = `${fmtDate(mon)} – ${fmtDate(sun)}${weekOff === 0 ? ' (tuần này)' : ''}`;
    $('ddWeekWho').textContent = who ? `GV ${who}${S.fSchool ? ' · ' + $('ddFSchool').selectedOptions[0].textContent : ''}` : '';
    // Sổ đầu bài đang mở là của thầy/cô khác → 1 chạm xem lịch của người đó
    const other = bookTeacher && !(who && L.sameName(who, bookTeacher)) && lastRows.some((r) => r.p && Object.values(L.teachersOf(r.p)).some((v) => L.sameName(v.name, bookTeacher)));
    if (other) $('ddWeekWho').insertAdjacentHTML('beforeend', ` <button type="button" class="dd-tbtn" id="ddWeekBook" title="Sổ đang mở là của ${esc(bookTeacher)}">Xem lịch ${esc(bookTeacher)}</button>`);
    if (!who) {
      $('ddWeekWarn').hidden = true;
      $('ddWeekGrid').innerHTML = '<p class="dd-hint">Chọn giáo viên ở ô "Giáo viên" phía trên (hoặc nhập "Tên của tôi" ở thẻ Cài đặt) để xem lịch giảng dạy.</p>';
      $('ddMonth').textContent = ''; weekPlanText = ''; monthText = ''; $('ddMonthCopy').hidden = true;
      return;
    }
    const rows = lastRows.filter((r) => r.p && (!S.fSchool || lower(schoolOf(r.f)) === S.fSchool));
    needTkb(who, L.mondayOf(new Date())); // "Hôm nay"
    needTkb(who, mon);
    paintToday(rows, who);
    paintWeekWarn();
    const plan = splitByTkb(planWeek(planInput(rows), who, mon, new Date()), who);
    const rowOf = (key) => rows.find((r) => r.key === key) || {};
    const today = new Date().toDateString();
    const days = [];
    for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(d.getDate() + i); days.push(d); }
    const on = (d) => plan.filter((e) => e.date.toDateString() === d.toDateString());
    const cols = days.filter((d, i) => i < 6 || on(d).length);
    // Lưới kiểu TKB: hàng Sáng / Chiều (+ "Chưa xếp buổi" khi còn lớp chưa xếp) × cột Thứ
    const slot = new Map(plan.map((e) => [e, slotOf(e, who)]));
    const grid = L.buoiGrid(plan, (e) => slot.get(e).b, cols), hasU = grid.u.some((c) => c.length);
    ['m', 'a'].forEach((r) => grid[r].forEach((c) => c.sort((x, y) => slotOrder(slot.get(x)) - slotOrder(slot.get(y))))); // theo tiết TKB
    const nameOf = (e) => (rowOf(e.key).t ? rowOf(e.key).t.name : e.cls.cls);
    const ev = (e, b) => {
      const sk = `${e.key}|${e.date.getDay()}`, to = b === 'm' ? 'chiều' : 'sáng', sl = slot.get(e);
      const ctl = sl.tkb ? `<i class="dd-ev-tkb" title="${esc(BUOI[sl.b])} · tiết TKB ${sl.tiet.join(', ')} theo Lịch giảng dạy (khác tiết PPCT trên Sheet)">${esc(sl.time || 'TKB tiết ' + sl.tiet.join(', '))}</i>`
        : b ? `<button type="button" class="dd-ev-mv" data-buoi="${esc(sk)}" data-to="${b === 'm' ? 'a' : 'm'}" title="Chuyển ${esc(nameOf(e))} (${L.THU[e.date.getDay()]}) sang buổi ${to}" aria-label="Chuyển sang buổi ${to}">⇅</button>`
        : `<span class="dd-ev-set"><button type="button" data-buoi="${esc(sk)}" data-to="m">Sáng</button><button type="button" data-buoi="${esc(sk)}" data-to="a">Chiều</button></span>`;
      if (!e.key) return `<div class="dd-ev k-tkb"><div class="dd-ev-main" title="Lớp có trong Lịch giảng dạy, chưa dán link sổ lớp"><b>${esc(nameOf(e))}</b>${S.fSchool ? '' : `<small>${esc(e.school)}</small>`}<span>${esc(weekText(e))}</span><em>${esc(KIND.tkb)}</em></div>${ctl}</div>`;
      return `<div class="dd-ev k-${e.kind}"><button type="button" class="dd-ev-main" data-open="${e.key}"${e.sessions[0] ? ` data-col="${e.sessions[0].col}"` : ''} title="${esc(KIND[e.kind])} — bấm để mở đúng buổi này">
        <b>${esc(nameOf(e))}</b>${S.fSchool ? '' : `<small>${esc(e.school)}</small>`}<span>${esc(weekText(e, rowOf(e.key).nm))}</span>${e.kind === 'done' ? '' : `<em>${esc(KIND[e.kind])}</em>`}</button>${ctl}</div>`;
    };
    // Gọn: bỏ hàng Sáng/Chiều trống cả tuần (giữ ít nhất 1 hàng); ngày không có lớp thu thành cột hẹp.
    const filled = (r) => grid[r].some((c) => c.length);
    const main = [['m', 'Sáng'], ['a', 'Chiều']].filter(([r]) => filled(r));
    const rowsOf = (main.length ? main : [['m', 'Sáng']]).concat(hasU ? [['u', 'Chưa xếp buổi']] : []);
    const emptyDay = cols.map((d, i) => !['m', 'a', 'u'].some((r) => grid[r][i] && grid[r][i].length));
    const tpl = `64px ${emptyDay.map((e) => (e ? '58px' : 'minmax(150px, 1fr)')).join(' ')}`;
    const isT = (d) => (d.toDateString() === today ? ' is-today' : '');
    $('ddWeekGrid').innerHTML = `<div class="dd-tkb-scroll"><div class="dd-tkb" style="--cols:${cols.length};grid-template-columns:${tpl}" role="table" aria-label="Lịch tuần theo buổi">
      <div class="dd-tkb-row" role="row"><span class="dd-tkb-corner" role="columnheader"></span>${cols.map((d) => `<span class="dd-tkb-head${isT(d)}${emptyDay[cols.indexOf(d)] ? ' is-empty' : ''}" role="columnheader" title="${emptyDay[cols.indexOf(d)] ? 'Không có lớp' : ''}">${L.THU[d.getDay()]} <small>${fmtDate(d)}</small></span>`).join('')}</div>
      ${rowsOf.map(([r, label]) => `<div class="dd-tkb-row is-${r}" role="row"><span class="dd-tkb-side" role="rowheader">${label}</span>${grid[r].map((es, i) => `<div class="dd-tkb-cell${isT(cols[i])}${emptyDay[i] ? ' is-empty' : ''}" role="cell">${es.map((e) => ev(e, r === 'u' ? '' : r)).join('')}</div>`).join('')}</div>`).join('')}
    </div></div><p class="dd-hint dd-tkb-note">${[tkbNote(who, mon), hasU ? 'Lớp không có trong TKB: bấm <b>Sáng</b> hoặc <b>Chiều</b> ở hàng cuối, xếp 1 lần các tuần sau tự theo (chỉ lưu trên máy này).' : ''].filter(Boolean).join(' ')}</p>`;
    const cnt = L.monthCount(planInput(rows), who, mon.getFullYear(), mon.getMonth());
    const tot = Object.values(cnt).reduce((a, b) => a + b, 0);
    $('ddMonth').textContent = tot
      ? `Tháng ${mon.getMonth() + 1}: đã dạy ${tot} tiết — ${Object.entries(cnt).sort((a, b) => byText(a[0], b[0])).map(([k, v]) => `${k} ${v}`).join(' · ')} (tiết đã tick Hoàn thành trên Sheet).`
      : `Tháng ${mon.getMonth() + 1}: chưa có tiết nào đã tick Hoàn thành.`;
    // Bảng công: mỗi dòng 1 tiết, cột cách nhau bằng Tab → dán thẳng vào Excel / Google Sheet
    const log = L.monthLog(planInput(rows), who, mon.getFullYear(), mon.getMonth());
    $('ddMonthCopy').hidden = !log.length;
    monthText = log.length ? [`Bảng công tháng ${mon.getMonth() + 1}/${mon.getFullYear()} — GV ${who}`, ['STT', 'Ngày', 'Thứ', 'Trường', 'Lớp', 'Tiết', 'Bài dạy'].join('\t')]
      .concat(log.map((e, i) => [i + 1, `${fmtDate(e.date)}/${e.date.getFullYear()}`, L.THU[e.date.getDay()], e.school, rowOf(e.key).t ? rowOf(e.key).t.name : e.cls, e.tiet, e.bai].join('\t')))
      .concat(['', ...Object.entries(cnt).sort((a, b) => byText(a[0], b[0])).map(([k, v]) => ['', '', '', k, '', v, 'tiết'].join('\t')), ['', '', '', 'Tổng', '', tot, 'tiết'].join('\t')]).join('\n') : '';
    weekPlanText = [`Lịch giảng dạy GV ${who} — tuần ${fmtDate(mon)}–${fmtDate(sun)}`].concat(cols.map((d) => {
      const es = on(d).filter((e) => e.kind !== 'missing');
      const one = (e) => `${slot.get(e).time ? slot.get(e).time + ' ' : ''}${nameOf(e)} (${e.school}) ${weekText(e, rowOf(e.key).nm)}`;
      const part = (k) => es.filter((e) => slot.get(e).b === k).sort((x, y) => slotOrder(slot.get(x)) - slotOrder(slot.get(y)));
      const txt = ['m', 'a', ''].map((k) => (part(k).length ? (BUOI[k] ? BUOI[k] + ': ' : '') + part(k).map(one).join('; ') : '')).filter(Boolean).join(' | ');
      return es.length ? `${L.THU[d.getDay()]} ${fmtDate(d)}: ${txt}` : '';
    }).filter(Boolean)).join('\n');
  }

  // ============================================================
  // GỬI SANG GỌI TÊN (localStorage của goi-ten.html — cùng máy)
  // ============================================================
  /** Tiết PPCT (np-lessons) ứng với bài của buổi đang chọn: "Bài N" → tiết đầu tiên có Bài N;
      "Ôn tập" → tiết ôn đầu tiên sau bài gần nhất đã dạy. */
  function ppctTiet(periods, sess) {
    const i = cls.sessions.indexOf(sess);
    let want = lessons[i] || { bai: [], review: false };
    if (!sess.bai && !sess.done) want = L.summary(cls, lessons).nextLesson || want; // chưa ghi bài → bài dự kiến
    if (want.bai.length) { const p = periods.find((x) => x.items.includes(`Bài ${want.bai[0]}`)); return p ? p.tiet : 0; }
    if (!want.review) return 0;
    const prev = lessons.slice(0, i).reduce((a, l) => a.concat(l.bai), []).pop();
    const at = prev ? periods.findIndex((x) => x.items.includes(`Bài ${prev}`)) : -1;
    const p = periods.slice(at + 1).find((x) => x.items.some((it) => !/^Bài \d+$/.test(it)));
    return p ? p.tiet : 0;
  }
  async function toPicker() {
    let g;
    try { g = JSON.parse(localStorage.getItem(GOITEN)) || {}; } catch (e) { g = {}; }
    const out = cls.students.filter((s) => { const m = markOf(s); return m === 'v' || m === 'nl'; }).map((s) => s.name);
    // Lớp có trong danh sách lớp của trang (data/roster) → dùng luôn lớp đó; không có → dán danh sách từ Sheet
    let hit = null;
    try { hit = SRC.rosterHit(await (await fetch('data/roster/students-active.json', { cache: 'no-cache' })).json(), cls.school, cls.cls); } catch (e) { /* không đọc được danh sách lớp → dán danh sách */ }
    const sess = cls.sessions.find((s) => s.col === attendCol);
    let lessonNote = '', tiet = 0, level = '';
    if (LS && sess) {
      level = LS.levelForClass(cls.cls);
      const ppct = await LS.load(), periods = (ppct[level] && ppct[level].periods) || [];
      tiet = periods.length ? ppctTiet(periods, sess) : 0;
      if (tiet) lessonNote = ` · câu hỏi theo ${sess.bai || lessonText(L.summary(cls, lessons).nextLesson, names)}`;
    }
    const r = SRC.goitenPatch(g, { names: cls.students.map((s) => s.name), absent: out, hit, tiet, level, day: SRC.goitenDay(new Date()) });
    try { localStorage.setItem(GOITEN, JSON.stringify(r.g)); } catch (e) { toast('Không lưu được sang Gọi tên (bộ nhớ trình duyệt bị chặn).'); return; }
    toast(`Đã gửi sang Gọi tên: ${r.absent} bạn vắng${lessonNote}.${r.miss ? ` ${r.miss} tên không khớp danh sách lớp.` : ''}`);
    global.open('goi-ten.html', 'eduquiz-goiten');
  }

  /** Mở khung ghi tiết của Sổ đầu bài cho 1 buổi. Tên học sinh đi qua localStorage (không để trên URL); buổi chưa có ngày trên Sheet tính là hôm nay. */
  function toBook(p, key, col, extraBai) {
    const s = p.sessions.find((x) => x.col === +col), g = L.sessionGroup(p.sessions, s);
    if (!g.length) return;
    const bai = g.map((x) => x.bai).filter(Boolean);
    const ho = {
      at: Date.now(), school: p.school, cls: p.cls, date: SRC.isoDay(L.dateOf(s.ngay) || new Date()),
      bai: bai.length ? bai : [extraBai].filter(Boolean), absent: SRC.absentOf(p, key, g, S.drafts),
      // giờ điểm danh buổi này (nháp đang làm hoặc đã ghi vào Sheet) → Sổ đầu bài đoán buổi + tiết khi TKB chưa có lớp
      attAt: g.map((x) => (S.drafts[`${key}|${x.col}`] || {}).t0 || (S.attAt || {})[`${key}|${x.col}`]).find(Boolean) || 0,
    };
    try { localStorage.setItem(HANDOFF, JSON.stringify(ho)); } catch (e) { toast('Bộ nhớ trình duyệt đầy — mở Sổ đầu bài và ghi tay.'); return; }
    openSdb('so-dau-bai.html?ghi=1');
  }

  // ── Sheet → web: lớp đang mở tự đọc lại khi đang xem (điều phối/thầy cô khác sửa trên Sheet) ──
  async function pollClass(minAge) {
    if (document.hidden || S.tab !== 'class' || !S.sel || writing || navigator.onLine === false) return;
    const f = selFile(), t = selTab(), c = S.cache[S.sel];
    const every = S.via[f && f.id] ? VIA_POLL_MS : minAge;
    if (!f || !t || (c && Date.now() - c.at < every - 5e3)) return;
    const key = S.sel, before = c ? L.compactCSV(c.csv) : ''; // bản lưu trước bản này chưa rút gọn
    try {
      const n = await tabCSV(f.id, t.gid, null);
      save();
      if (S.sel === key && n.csv !== before) { if (await show(n, key, clsKey === key ? attendCol : null)) toast('Sheet vừa có thay đổi — đã cập nhật.'); }
      else if (S.sel === key) status(`Đã đọc lúc ${new Date(n.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · tự đọc lại ${S.via[f.id] ? 10 : 2} phút/lần khi đang xem.`);
    } catch (e) { /* mất mạng — lần sau thử lại */ }
  }

  // ============================================================
  // SỰ KIỆN
  // ============================================================
  /** Mở điểm danh 1 lớp; col = cột tiết cần mở sẵn (từ Hôm nay / Việc cần làm). */
  async function selectClass(key, col) {
    S.sel = key; save(); paintPick();
    showTab('class');
    global.scrollTo({ top: 0, behavior: 'smooth' });
    await openClass(false);
    if (cls && col != null && cls.sessions.some((s) => s.col === +col)) { attendCol = +col; paintSessionSelect(); paintAttend(); }
  }
  /** Tài khoản đang đăng nhập (auth-guard): chip tên ở thanh trên + tự điền "Tên của tôi" lần đầu. */
  function paintAccount(detail) {
    const p = (detail && detail.profile) || {}, u = (detail && detail.user) || {};
    const nm = p.name || p.displayName || u.email || '';
    $('ddWho').textContent = nm ? `${nm}${global.EduAuth && global.EduAuth.ROLE_LABEL[p.role] ? ' · ' + global.EduAuth.ROLE_LABEL[p.role] : ''}` : '';
    $('ddAvatar').textContent = nm ? nm.trim().split(/\s+/).pop().charAt(0).toUpperCase() : '';
    if (!S.me && p.role === 'teacher' && p.name) { S.me = p.name.trim(); save(); }
  }
  // Thanh thẻ dính ngay dưới thanh trên cùng (cao khác nhau khi chữ xuống dòng trên màn hình hẹp)
  function fitTop() { const t = document.querySelector('.topbar'); if (t) document.documentElement.style.setProperty('--dd-top', t.offsetHeight + 'px'); }
  // ── Lưu trên tài khoản (js/services/teacher-sync.js): 1 document / giáo viên, 1 đọc khi mở, ghi gộp khi đổi ──
  const hhmm = (t) => (t ? new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '');
  function paintSync(st) {
    const el = $('ddSync');
    if (!el) return;
    if (!st || !st.on) { el.textContent = 'Chưa kết nối được tài khoản — dữ liệu vẫn nằm trên máy này. Dùng "Tải tệp sao lưu" để giữ một bản.'; return; }
    const parts = [];
    if (st.err) parts.push(`Chưa lưu được (${st.err === 'permission-denied' ? 'quy tắc Firestore chưa cập nhật — trang tạm ngừng tự thử 30 phút' : st.err}) — dữ liệu vẫn an toàn trên máy này. Bấm "Đồng bộ ngay" để thử lại.`);
    else if (st.dirty) parts.push('Có link mới chưa gửi lên tài khoản (vẫn lưu trên máy này) — tự gửi trong vài phút, khi rời trang, hoặc bấm "Đồng bộ ngay".');
    else parts.push('Đã lưu hết.');
    if (st.pushedAt) parts.push(`Lần lưu gần nhất: ${hhmm(st.pushedAt)}.`);
    el.textContent = parts.join(' ');
  }
  /** Dữ liệu vừa tải từ tài khoản → nạp lại trang 1 lần (S đã đọc lúc mở trang). Chặn vòng lặp trong 30 giây. */
  function onSyncApplied() {
    Object.assign(S, load()); // save() sau đó không ghi đè bằng bản cũ trong bộ nhớ
    let last = 0;
    try { last = +sessionStorage.getItem('edu_sync_reload') || 0; } catch (e) { /* ignore */ }
    if (Date.now() - last < 30e3) { toast('Đã tải dữ liệu từ tài khoản — tải lại trang (F5) để thấy.'); return; }
    try { sessionStorage.setItem('edu_sync_reload', String(Date.now())); } catch (e) { /* ignore */ }
    global.location.reload();
  }
  function initSync() {
    const T = global.EduTeacherSync;
    if (!T) { paintSync(null); return; }
    T.autoStart({ onApplied: onSyncApplied, onStatus: paintSync }).then((r) => { if (r === null) paintSync(null); });
    $('ddSyncNow').addEventListener('click', async () => {
      // Bấm liên tục không tốn thêm: mỗi lần là 1 lượt đọc Firestore + 1 lượt Apps Script → khoá nút 20 giây
      const btn = $('ddSyncNow');
      btn.disabled = true; setTimeout(() => { btn.disabled = false; }, 20e3);
      save(); // ghi S hiện tại vào máy trước khi gửi
      const { saved: ok, applied } = await T.syncNow();
      paintSync(T.status());
      if (applied.length) { toast('Đã tải link mới từ tài khoản — đang tải lại trang...'); onSyncApplied(); return; }
      await syncBooks(true);
      autoRefresh();
      toast(ok ? 'Đã lưu lên tài khoản.' : ok === null ? 'Đã đồng bộ — không có gì mới.' : 'Chưa lưu được — thử lại sau.');
    });
    $('ddSyncExport').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([T.exportText()], { type: 'application/json' }));
      a.download = `sao-luu-link-so-lop-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });
    $('ddSyncImportBtn').addEventListener('click', () => $('ddSyncImport').click());
    $('ddSyncImport').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const n = T.importText(await f.text());
        toast(`Đã nhập ${n} phần — đang tải lại trang...`);
        setTimeout(() => global.location.reload(), 900);
      } catch (err) { toast((window.eduErrorText ? eduErrorText(err) : err.message) || 'Tệp không đọc được.'); }
    });
  }

  /** 2 tab Điểm danh (hoặc Sổ đầu bài dọn bộ nhớ) cùng máy: tab kia vừa lưu → nhận bản mới vào S. Không có bước này
      thì tab cũ lưu đè (mất nháp vừa điểm danh ở tab kia; link cũ bị coi là "thay đổi" và gửi lên tài khoản = 1 lượt
      ghi Firestore đè mất link mới). Giữ phần riêng của tab: thẻ đang mở, lớp đang chọn, bộ lọc. */
  const TAB_ONLY = ['tab', 'sel', 'scope', 'fSchool', 'fTeacher', 'fTeacherName'];
  let crossT = 0;
  function onStorage(e) {
    if (e.key !== STORE || !e.newValue) return;
    let n;
    try { n = JSON.parse(e.newValue); } catch (err) { return; }
    if (!n || typeof n !== 'object') return;
    Object.keys(n).forEach((k) => { if (!TAB_ONLY.includes(k)) S[k] = n[k]; });
    ['links', 'pending', 'folders'].forEach((k) => { if (!Array.isArray(S[k])) S[k] = []; });
    ['drafts', 'cache', 'mine', 'via'].forEach((k) => { if (!S[k] || typeof S[k] !== 'object') S[k] = {}; });
    clearTimeout(crossT);
    crossT = setTimeout(() => { // gộp nhiều lần lưu liền nhau thành 1 lần vẽ
      paintLinks(); paintPick(); paintOverview();
      if (cls && clsKey && fileOf(clsKey)) paintAttend();
    }, 300);
  }

  /** Máy dùng chung: người khác đăng nhập → bỏ sổ và bản đọc của người trước (giữ điểm danh nháp, thẻ, giao diện). */
  function bindOwner(user) {
    const uid = user && user.uid;
    if (!uid) return;
    if (S.owner && S.owner !== uid) {
      Object.assign(S, { links: [], pending: [], folders: [], cache: {}, mine: {}, me: '', sel: '', booksAt: 0, schoolsOk: [], allSchools: false, via: {}, fSchool: '', fTeacher: '', fTeacherName: '' });
    }
    S.owner = uid;
    save();
  }

  function init(ev) {
    bindOwner(ev && ev.detail && ev.detail.user);
    splitLegacy();
    profile = (ev && ev.detail && ev.detail.profile) || null;
    paintAccount(ev && ev.detail);
    initSync();
    global.addEventListener('storage', onStorage);
    fitTop(); global.addEventListener('resize', fitTop);
    paintLinks(); paintPick();
    $('ddTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
    $('ddTabs').addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const i = TABS.indexOf(S.tab) + (e.key === 'ArrowRight' ? 1 : -1);
      showTab(TABS[(i + TABS.length) % TABS.length]);
      document.querySelector(`#ddTabs [data-tab="${S.tab}"]`).focus();
    });
    document.querySelector('[data-goto="setup"]').addEventListener('click', () => showTab('setup'));
    $('ddLinkAdd').addEventListener('click', addLinks);
    $('ddPendShare').addEventListener('click', sharePending);
    $('ddPending').addEventListener('click', (e) => {
      const b = e.target.closest('[data-unpend]');
      if (!b || !global.confirm('Bỏ sổ này khỏi tài khoản? (Sheet trên Google không bị ảnh hưởng)')) return;
      const id = b.dataset.unpend;
      S.pending = S.pending.filter((f) => f.id !== id);
      [S.cache, S.drafts, S.mine, S.slots].forEach((o) => Object.keys(o).forEach((k) => { if (k.startsWith(id + '|')) delete o[k]; }));
      save(); paintLinks();
    });
    $('ddMe').addEventListener('change', () => { S.me = $('ddMe').value.trim(); save(); ovMemo.clear(); paintOverview(); if (cls) paintProgress(); });
    $('ddSchools').addEventListener('click', async (e) => {
      const un = e.target.closest('[data-unlink]'), re = e.target.closest('[data-relink]'), uf = e.target.closest('[data-unfolder]');
      if (un) {
        const id = un.dataset.unlink;
        if (S.links.some((f) => f.id === id && f.shared)) {
          if (!global.confirm('Gỡ sổ này khỏi trường? Mọi giáo viên của trường sẽ không thấy sổ nữa. (Sheet trên Google không bị ảnh hưởng)')) return;
          try { await applyBooks(await bookCall('classBookRemove', { id })); toast('Đã gỡ sổ khỏi trường.'); } catch (err) { toast((window.eduErrorText ? eduErrorText(err) : err.message)); }
          return;
        }
        if (!global.confirm('Bỏ sổ lớp này khỏi máy? (Sheet trên Google không bị ảnh hưởng)')) return;
        S.links = S.links.filter((f) => f.id !== id);
        [S.cache, S.drafts, S.mine, S.slots].forEach((o) => Object.keys(o).forEach((k) => { if (k.startsWith(id + '|')) delete o[k]; }));
        if (S.sel.startsWith(id + '|')) S.sel = '';
        save(); paintLinks(); paintPick(); paintOverview();
      } else if (uf) {
        S.folders = S.folders.filter((d) => d.id !== uf.dataset.unfolder); save(); paintLinks(); paintPick();
      } else if (re) {
        const f = S.links.find((x) => x.id === re.dataset.relink);
        const name = f && (f.shared ? f.school : f.label);
        $('ddLinkInput').value = `${name ? name + ': ' : ''}${sheetUrl(re.dataset.relink)}`; addLinks();
      }
    });
    $('ddClass').addEventListener('change', () => { S.sel = $('ddClass').value; save(); paintPick(); openClass(false); });
    $('ddReload').addEventListener('click', () => openClass(true));
    $('ddOvLoad').addEventListener('click', () => loadAll());
    $('ddFSchool').addEventListener('change', () => { S.fSchool = $('ddFSchool').value; save(); paintOverview(); paintPick(); });
    $('ddFTeacher').addEventListener('change', () => {
      S.fTeacher = $('ddFTeacher').value;
      S.fTeacherName = S.fTeacher ? $('ddFTeacher').selectedOptions[0].textContent.split(' — ')[0].replace(/ \(tôi\)$/, '') : '';
      save(); paintOverview();
    });
    $('ddWeekWho').addEventListener('click', (e) => {
      if (!e.target.closest('#ddWeekBook')) return;
      const t = lastRows.map((r) => r.p && Object.values(L.teachersOf(r.p)).find((v) => L.sameName(v.name, bookTeacher))).find(Boolean);
      if (!t) return;
      S.fTeacher = L.teacherKey(t.name); S.fTeacherName = t.name; save(); paintOverview();
    });
    $('ddWeekPrev').addEventListener('click', () => { weekOff--; paintWeek(); });
    $('ddWeekNext').addEventListener('click', () => { weekOff++; paintWeek(); });
    $('ddWeekNow').addEventListener('click', () => { weekOff = 0; paintWeek(); });
    $('ddWeekGrid').addEventListener('click', (e) => {
      const m = e.target.closest('[data-buoi]'), b = e.target.closest('[data-open]');
      if (m) {
        // Xếp buổi: chỉ ghi localStorage rồi vẽ lại từ bản đã đọc — không đọc Sheet, không qua mạng
        const k = m.dataset.buoi;
        S.slots[k] = m.dataset.to; save(); paintWeek();
        const back = [...document.querySelectorAll('#ddWeekGrid [data-buoi]')].find((x) => x.dataset.buoi === k);
        if (back) back.focus();
      } else if (b) selectClass(b.dataset.open, b.dataset.col);
    });
    $('ddWeekWarn').addEventListener('click', (e) => {
      const b = e.target.closest('#ddWeekReread');
      if (!b || !warnKeys.length) return;
      if (ovBusy) { toast('Đang đọc các lớp khác — chờ xong rồi bấm lại.'); return; }
      b.disabled = true;
      loadAll(new Set(warnKeys));
    });
    $('ddToday').addEventListener('click', (e) => {
      const k = e.target.closest('[data-book]'), b = e.target.closest('[data-open]');
      if (k && k.dataset.auto) openSdb('so-dau-bai.html?auto=1');
      else if (k) { const r = lastRows.find((x) => x.key === k.dataset.book); if (r && r.p) toBook(r.p, r.key, k.dataset.col); }
      else if (b) selectClass(b.dataset.open, b.dataset.col);
    });
    $('ddFind').addEventListener('input', applyFind);
    $('ddFind').addEventListener('keydown', (e) => {
      // Enter: đổi Có mặt ↔ Vắng cho bạn duy nhất đang hiện rồi xoá ô tìm (điểm danh bằng bàn phím)
      if (e.key !== 'Enter' || !cls) return;
      const vis = [...$('ddList').children].filter((li) => !li.hidden);
      if (vis.length !== 1) return;
      const st = cls.students.find((s) => s.row === +vis[0].querySelector('[data-flip]').dataset.flip);
      setMark(st.row, flip(st)); $('ddFind').value = ''; paintAttend();
      toast(`${st.name}: ${LABEL[markOf(st)]}`);
    });
    $('ddLogout').addEventListener('click', async () => {
      try { if (global.EduAuth) await global.EduAuth.logoutUser(); } catch (e) { /* vẫn chuyển trang */ }
      global.location.href = 'login.html';
    });
    $('ddWeekCopy').addEventListener('click', () => {
      if (!weekPlanText) { toast('Chọn giáo viên trước.'); return; }
      copyText(weekPlanText, 'Đã sao chép lịch tuần — dán vào Zalo/tin nhắn được.');
    });
    $('ddMonthCopy').addEventListener('click', () => { if (monthText) copyText(monthText, 'Đã sao chép bảng công — mở Excel/Google Sheet, bấm ô A1 rồi Ctrl+V.'); });
    $('ddWatchCopy').addEventListener('click', () => { if (watchText) copyText(watchText, 'Đã sao chép danh sách học sinh cần chú ý.'); });
    $('ddWatchList').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) selectClass(b.dataset.open); });
    $('ddNotice').addEventListener('click', () => { if (cls) copyText(noticeText(), 'Đã sao chép tin nhắn báo vắng — dán vào Zalo gửi GVCN/điều phối.'); });
    $('ddScope').addEventListener('click', (e) => { const b = e.target.closest('[data-scope]'); if (!b) return; S.scope = b.dataset.scope; save(); paintOverview(); });
    $('ddOv').addEventListener('click', (e) => {
      const st = e.target.closest('[data-star]'), op = e.target.closest('[data-open]');
      const rd = e.target.closest('[data-read]');
      if (st) { const k = st.dataset.star; if (S.mine[k]) delete S.mine[k]; else S.mine[k] = true; save(); paintOverview(); paintPick(); }
      else if (rd) { rd.disabled = true; readOne(rd.dataset.read); }
      else if (op) selectClass(op.dataset.open);
    });
    $('ddSession').addEventListener('change', () => { if (!cls) return; attendCol = +$('ddSession').value; paintAttend(); });
    $('ddList').addEventListener('click', (e) => {
      if (!cls) return;
      const b = e.target.closest('[data-m]'), f = e.target.closest('[data-flip]');
      if (b) setMark(+b.dataset.row, b.dataset.m);
      else if (f) { const st = cls.students.find((s) => s.row === +f.dataset.flip); setMark(st.row, flip(st)); }
      else return;
      paintAttend();
    });
    $('ddAllIn').addEventListener('click', () => { if (!cls) return; setMarks(cls.students.filter((s) => markOf(s) !== 'nl').map((s) => [s.row, presentMark(s)])); paintAttend(); });
    $('ddCopy').addEventListener('click', () => { if (cls) copyColumn(); });
    $('ddWriteBtn').addEventListener('click', writeSheet);
    setInterval(() => pollClass(POLL_MS - 5e3), POLL_MS);
    document.addEventListener('visibilitychange', () => pollClass(60e3));
    $('ddToPicker').addEventListener('click', () => { if (cls) toPicker(); });
    $('ddToBook').addEventListener('click', () => { if (cls) toBook(cls, clsKey, attendCol, lessonText(L.summary(cls, lessons).nextLesson, names)); });
    $('ddTheme').addEventListener('click', () => {
      const dark = document.documentElement.getAttribute('data-theme') !== 'dark';
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      try { localStorage.setItem('ic3_theme', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
    });
    // Mở đúng thẻ: chưa có sổ → Cài đặt; có rồi → thẻ lần trước (mặc định Lịch dạy)
    showTab(S.links.length ? (S.tab || 'week') : 'setup');
    save(); // ghi lại dạng mới (folders) nếu là bản cũ
    paintOverview().then(() => syncBooks(false)).then(autoRefresh);
    // Sổ thêm từ bản trước chưa có tên trường → điền (đọc 1 tab nếu máy chưa có bản lưu nào của sổ đó)
    fillSchools(true).then((ch) => { if (ch) { paintLinks(); paintPick(); paintOverview(); } });
    if (S.sel) openClass(false);
  }
  // auth-guard bắn "edu:ready" khi đã xác nhận giáo viên/admin; học sinh bị chặn nên trang không đọc gì.
  if (global.EduAuth) global.addEventListener('edu:ready', init, { once: true });
  else init();
})(window);
