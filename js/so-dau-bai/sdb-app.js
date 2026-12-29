/* ============================================================
   js/so-dau-bai/sdb-app.js — Sổ đầu bài điện tử (so-dau-bai.html).
   Dữ liệu sổ lưu trong localStorage của trình duyệt — không lên Firebase, không gọi Apps Script.
   Mỗi tài khoản, mỗi trường 1 sổ riêng: sodaubai_v1 (sổ đầu tiên), sodaubai_v1:<mã> (sổ khác). Mọi hàm chỉ làm việc với sổ đang mở (S, KEY).
   Lớp + học sinh lấy từ dữ liệu có sẵn của web (js/so-dau-bai/sdb-sources.js): sổ lớp Điều phối đã đọc ở
   trang Điểm danh, hoặc data/roster/students-active.json. Tiết đã ghi hôm nay gửi sang Gọi tên (vắng + bài).
   Tiết để ghi: theo TKB, hoặc theo ngày dạy trên sổ lớp nếu chưa nhập TKB (weekItems). Nút "Ghi sổ đầu bài" ở Điểm danh mở thẳng
   khung ghi qua sodaubai_handoff (takeHandoff) — tên học sinh đi qua bộ nhớ máy, không đưa lên URL.
   ============================================================ */
'use strict';

const BOOK0 = 'sodaubai_v1';              // sổ đầu tiên; sổ khác: sodaubai_v1:<mã>
const CUR_KEY = 'sodaubai_cur';           // { uid: khoá sổ đang mở }
const HANDOFF_KEY = 'sodaubai_handoff';   // Điểm danh → khung ghi tiết (dùng 1 lần)
let KEY = BOOK0;
let ME = '';                              // uid đang đăng nhập (edu:ready)
const SOLOP_KEY = 'eduquiz_solop_v1';   // sổ lớp Điều phối đã đọc (js/so-lop/diem-danh.js)
const GOITEN_KEY = 'eduquiz_goiten_v1'; // trang Gọi tên (js/name-picker/name-picker.js)
const ROSTER_URL = 'data/roster/students-active.json';
const SRC = window.EduSdbSources;
const UI_KEY = 'sodaubai_ui';
const BUOI = ['Sáng', 'Chiều'];
const DOW = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const DOW_FULL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const DEFAULT_UU = ['Hào hứng, tích cực phát biểu.', 'Nắm được nội dung chính của bài.', 'Thực hành nhanh, chính xác.', 'Làm việc nhóm hiệu quả.', 'Liên hệ thực tế tốt.'];
const DEFAULT_HC = ['Một số HS chưa tập trung.', 'Còn nói chuyện riêng.', 'Thao tác còn chậm.', 'Chưa quen nề nếp phòng máy.', 'Một số em ghi nhớ chưa chắc.'];
const BACKUP_DAYS = 7;
const OFF_REASONS = ['Nghỉ lễ', 'Trường tổ chức hoạt động chung', 'GV nghỉ phép (dạy bù sau)', 'HS kiểm tra / thi', 'Sự cố phòng máy'];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const IC = {
  home: '<path d="M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-4.2v-6h-5.6v6H5A1.5 1.5 0 0 1 3.5 19z"/>',
  book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9 7.5h6M9 11h4"/>',
  grid: '<rect x="3.5" y="4" width="17" height="16.5" rx="2"/><path d="M3.5 9h17M9.5 9v11.5M15 9v11.5M8 2.5v3M16 2.5v3"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5a6 6 0 0 1 12 0"/><path d="M15.5 4.8a3.2 3.2 0 0 1 0 6.4M17.5 13.6a6 6 0 0 1 3.5 5.9"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4 6.5h1M4 12h1M4 17.5h1"/>',
  printer: '<path d="M7 8V3.5h10V8"/><rect x="3.5" y="8" width="17" height="8.5" rx="2"/><path d="M7 13.5h10v7H7z"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  left: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  right: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  upload: '<path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  download: '<path d="M12 4v11.5M7.5 11 12 15.5l4.5-4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  trash: '<path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l1 13h9l1-13"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  pause: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>',
  edit: '<path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="m13 7 4 4"/>',
  save: '<path d="M5 3.5h11l3.5 3.5v13.5H5z"/><path d="M8.5 3.5v5h6v-5M8.5 20.5v-6h7v6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
  chev: '<path d="m9.5 6 6 6-6 6"/>',
  clip: '<path d="M9 3.5h6v3H9z"/><path d="M15 5h3.5v15.5h-13V5H9"/><path d="m9 13 2 2 4-4"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  mega: '<path d="M4 10v4h3l7 4.5v-13L7 10z"/><path d="M17.5 9a4.2 4.2 0 0 1 0 6"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* ---------- ngày tháng ---------- */
const pad = n => String(n).padStart(2, '0');
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const vnDate = s => { const d = parseD(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
const shortDate = s => vnDate(s).slice(0, 5);
const longDate = s => { const d = parseD(s); return `${DOW_FULL[d.getDay()]}, ${d.getDate()} tháng ${d.getMonth() + 1}`; };
const thu = s => DOW[parseD(s).getDay()];
const today = () => iso(new Date());
const weekOf = s => Math.floor(Math.round((parseD(s) - parseD(S.settings.week1)) / 864e5) / 7) + 1;
const weekMonday = n => addDays(S.settings.week1, (n - 1) * 7);
const weekDates = n => { const m = weekMonday(n); return [0, 1, 2, 3, 4, 5].map(i => addDays(m, i)); };
const curWeek = () => Math.max(1, weekOf(today()));
/** Ngày dạy cuối tuần theo Cài đặt (mặc định T2–T6 → thứ Sáu), như dòng "Từ ngày … đến ngày …" của mẫu trường. */
const lastDay = d => d[Math.min(d.length - 1, Math.max(...(S.settings.days || [6])) - 2)] || d[d.length - 1];

/* ---------- lớp ---------- */
const normClass = s => String(s ?? '').trim().replace(/^(\d+)\s*[Aa.\/_-]\s*(\d+)$/, '$1.$2');
const isClass = s => /^\d+\.\d+$/.test(normClass(s));
const gradeOf = c => parseInt(c, 10);
const gcls = c => [3, 4, 5].includes(gradeOf(c)) ? 'g' + gradeOf(c) : 'g0';
const clsBadge = (c, sm) => `<span class="cls ${gcls(c)} ${sm ? 'sm' : ''}">${esc(c)}</span>`;
const cmpClass = (a, b) => { const [a1, a2] = a.split('.').map(Number), [b1, b2] = b.split('.').map(Number); return a1 - b1 || a2 - b2 || a.localeCompare(b); };
const slotOrder = e => `${e.date}|${BUOI.indexOf(e.buoi)}|${pad(e.tiet || 0)}`;
const bySlot = (a, b) => slotOrder(a).localeCompare(slotOrder(b));

/* ---------- trạng thái ---------- */
let S = load() || seed();
fixBook();
let UI = Object.assign({ view: 'home', week: null, day: null, cls: null, weekCls: '', ppctProg: null, ppctGrade: null }, loadUI());
// Link bảng tuần lưu trong sổ (có trong tệp Sao lưu): máy mới / xoá bộ nhớ trình duyệt vẫn nhớ link sau khi khôi phục sổ
if (!UI.wkLink && S.settings && S.settings.wkLink) UI.wkLink = S.settings.wkLink;
if (UI.view === 'dash') UI.view = 'home';
if (!UI.week) UI.week = curWeek();

function seed() {
  const ppct = {};
  for (const g of [3, 4, 5]) ppct['QT|' + g] = ((window.PPCT_SEED || {})['IC3_K' + g] || []).map(([t, topic, name]) => ({ t, topic, name }));
  // Web dùng chung nhiều giáo viên: sổ mới để trống lớp/TKB/tên — lớp + học sinh lấy ở mục Học sinh,
  // tên giáo viên lấy từ tài khoản đăng nhập (fillFromProfile)
  return {
    v: 1,
    settings: {
      ubnd: '', school: '', year: '2026-2027',
      reportTitle: 'BẢNG THEO DÕI, NHẬN XÉT TÌNH HÌNH GIẢNG DẠY, HỌC TẬP MÔN TIN HỌC QUỐC TẾ IC3',
      teacher: '', toTruong: '', pht: '',
      week1: '2026-09-07', periods: { 'Sáng': 5, 'Chiều': 4 }, days: [2, 3, 4, 5, 6], absentAlert: 3,
    },
    programs: [{ id: 'QT', name: 'Tin học quốc tế' }, { id: '2018', name: 'Tin học CTGDPT 2018' }],
    classes: [], students: {}, srcSchool: {}, ppct, tkb: [{ dow: 2, buoi: 'Sáng', tiet: 1, label: 'Chào cờ' }], entries: [],
  };
}
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v ? s : null; } catch { return null; } }
function fixBook() {
  if (!S.srcSchool) S.srcSchool = {};
  // Giờ vào tiết (đoán buổi/tiết theo giờ điểm danh khi TKB chưa có lớp đó) — sổ cũ chưa có thì lấy giờ phổ biến tiểu học
  S.settings.bell = Object.assign({ 'Sáng': '07:15', 'Chiều': '14:00', len: 35, gap: 5, recess: 20 }, S.settings.bell);
} // lớp → trường trong dữ liệu nguồn (để khớp danh sách Gọi tên)
function loadUI() { try { return JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch { return {}; } }
/** Bộ nhớ đầy (bản CSV của Điểm danh chiếm phần lớn): bỏ dần bản đọc cũ — đọc lại được — để tiết vừa ghi không bị mất. */
function save() {
  const text = JSON.stringify(S);
  do { try { localStorage.setItem(KEY, text); return; } catch { /* thử bỏ bớt */ } } while (SRC.trimSoLop(localStorage, 10));
  toast('Trình duyệt không cho lưu – hãy tải bản sao lưu.');
}
function saveUI() { try { localStorage.setItem(UI_KEY, JSON.stringify(UI)); } catch { } }

/* ---------- sổ theo tài khoản + trường ---------- */
function rememberBook() {
  if (!ME) return;
  let cur = {}; try { cur = JSON.parse(localStorage.getItem(CUR_KEY)) || {}; } catch { }
  cur[ME] = KEY;
  try { localStorage.setItem(CUR_KEY, JSON.stringify(cur)); } catch { }
}
function useBook(key) { KEY = key; S = load() || seed(); fixBook(); UI.cls = null; UI.weekCls = ''; if (S.settings.wkLink) UI.wkLink = S.settings.wkLink; solopMemo = sheetMemo = null; rememberBook(); }
/** Sổ của tài khoản: sổ mở lần trước → sổ đầu tiên. Máy dùng chung: sổ người khác giữ nguyên, người mới có sổ trống. Sổ bản trước chưa có chủ thì thuộc người mở đầu tiên. */
function bindOwner(me) {
  ME = me; solopMemo = sheetMemo = null;
  const mine = SRC.listBooks(localStorage, me);
  let cur = {}; try { cur = JSON.parse(localStorage.getItem(CUR_KEY)) || {}; } catch { }
  const hit = mine.find(b => b.key === cur[me]) || mine.find(b => b.owner === me) || mine[0];
  useBook(hit ? hit.key : localStorage.getItem(BOOK0) == null ? BOOK0 : `${BOOK0}:${uid()}`);
  if (S.owner !== me) { S.owner = me; save(); }
}
/** Sổ mới cho trường khác: giữ người dạy, môn, PPCT, cách tính tuần; lớp, TKB, tiết đã ghi để trống. */
function addBook(school) {
  const o = S, b = seed();
  b.owner = ME; b.programs = o.programs; b.ppct = o.ppct;
  b.settings = Object.assign({}, o.settings, { ubnd: '', school, toTruong: '', pht: '' });
  KEY = `${BOOK0}:${uid()}`; S = b; fixBook(); UI.cls = null; UI.weekCls = ''; solopMemo = sheetMemo = null;
  save(); rememberBook();
}
/** Mở đúng sổ của trường; chưa có thì dùng sổ chưa đặt tên trường, không nữa thì tạo sổ mới. */
function goSchool(school) {
  if (!school || SRC.sameSchool(S.settings.school, school)) return;
  const hit = SRC.bookForSchool(SRC.listBooks(localStorage, ME), school);
  if (hit) return useBook(hit.key);
  if (!S.settings.school) { S.settings.school = school; sheetMemo = null; return save(); }
  addBook(school); toast(`Đã tạo sổ riêng cho ${school}`);
}

/* ---------- sổ lớp đã đọc ở Điểm danh (cùng máy) ---------- */
let solopMemo = null, sheetMemo = null;
function soLop() {
  if (solopMemo) return solopMemo;
  let s = {}; try { s = JSON.parse(localStorage.getItem(SOLOP_KEY)) || {}; } catch { }
  return solopMemo = s.owner && ME && s.owner !== ME ? {} : s; // sổ lớp của người khác trên máy dùng chung thì bỏ qua
}
/* ---------- đồng bộ điểm danh từ sổ lớp của Điều phối (link CSV công khai của Google; 0 Firebase, 0 Apps Script) ---------- */
const ATT_FRESH = 30 * 60e3;   // bản đọc mới hơn 30 phút thì dùng lại, không tải
let attSync = { at: 0, busy: false, n: 0, fail: 0, auto: false };
/** Đọc lại các tab sổ lớp của lớp tôi dạy hôm nay nếu đã cũ. Sổ riêng tư (không công khai) thì bỏ qua — mở trang Điểm danh để đọc. */
async function syncAttendance(force) {
  if (attSync.busy || !window.EduSoLop) return;
  const cls = [...new Set(weekItems(curWeek()).filter(it => it.cls && it.date === today()).map(it => it.cls))];
  if (!cls.length) return;
  const keys = SRC.staleKeys(soLop(), window.EduSoLop, cls, Date.now(), force ? 0 : ATT_FRESH, S.settings.school);
  if (!keys.length) { attSync.at = attSync.at || Date.now(); return; }
  attSync = { ...attSync, busy: true, n: 0, fail: 0 }; paintSync();
  let store; try { store = JSON.parse(localStorage.getItem(SOLOP_KEY)) || {}; } catch { store = {}; }
  await pool(keys, 3, async k => {
    const [id, gid] = k.split('|');
    try {
      const r = await fetch(`${sheetBase(id)}/export?format=csv&gid=${gid}`, { cache: 'no-store', credentials: 'omit' });
      const csv = r.ok ? await r.text() : '';
      if (!csv || /^\s*<(!doctype|html)/i.test(csv)) throw new Error('closed');
      if (store.cache && store.cache[k]) store.cache[k] = { ...store.cache[k], at: Date.now(), csv };
      attSync.n++;
    } catch { attSync.fail++; }
  });
  try { localStorage.setItem(SOLOP_KEY, JSON.stringify(store)); } catch { /* bộ nhớ đầy: lần sau đọc lại */ }
  solopMemo = sheetMemo = null;
  attSync = { ...attSync, busy: false, at: Date.now() };
  if (UI.view === 'home' && !dialogOpen()) render(); else paintSync();
}
function paintSync() {
  const el = document.getElementById('syncLine'); if (!el) return;
  const hm = d => `${pad(new Date(d).getHours())}:${pad(new Date(d).getMinutes())}`;
  el.innerHTML = attSync.busy ? 'Đang cập nhật điểm danh từ sổ lớp của Điều phối…'
    : `Điểm danh lấy từ sổ lớp của Điều phối${attSync.at ? ` · cập nhật ${hm(attSync.at)}` : ''}${attSync.fail ? ` · <span style="color:var(--amber)">${attSync.fail} sổ riêng tư chưa đọc được: mở <a href="diem-danh.html">Điểm danh</a> để đọc</span>` : ''} <button type="button" class="btn sm ghost" id="syncNow">Cập nhật ngay</button>`;
}
/** Tiết có ngày trên sổ lớp của trường đang mở; mine = tiết của giáo viên này. */
function sheetRows() {
  const teacher = soLop().me || S.settings.teacher || '', k = `${S.settings.school}|${teacher}`;
  if (sheetMemo && sheetMemo.k === k) return sheetMemo.rows;
  const rows = !window.EduSoLop ? [] : SRC.sheetSessions(soLop(), window.EduSoLop, { teacher, ref: new Date() })
    .filter(r => SRC.sameSchool(r.school, S.settings.school) || SRC.sameSchool(r.school, S.srcSchool[r.cls]));
  sheetMemo = { k, rows };
  return rows;
}
/** Lớp chưa có danh sách → lấy luôn từ sổ lớp, khỏi vào mục Học sinh. */
function ensureClass(cls, school) {
  if ((S.students[cls] || []).length || !window.EduSoLop) return;
  const want = school || S.srcSchool[cls] || S.settings.school;
  const c = SRC.fromSoLop(soLop(), window.EduSoLop).find(x => x.key === cls && SRC.sameSchool(x.school, want));
  if (!c) return;
  S.students[cls] = SRC.mergeStudents(S.students[cls], c.students).list;
  S.srcSchool[cls] = c.school;
  if (!S.classes.includes(cls)) S.classes.push(cls), S.classes.sort(cmpClass);
  save();
}

const progName = id => (S.programs.find(p => p.id === id) || { name: id }).name;
const ppctOf = (prog, cls) => S.ppct[`${prog}|${gradeOf(cls)}`] || [];
const lessonAt = (prog, cls, t) => (ppctOf(prog, cls).find(r => +r.t === +t) || {}).name || '';
/** TKB áp dụng ở tuần n: tuần thuộc một TKB cũ (đổi TKB "từ tuần N") dùng bản cũ, còn lại dùng TKB hiện tại. */
const tkbFor = n => ((S.tkbOld || []).find(v => n >= v.from && n <= v.to) || {}).tkb || S.tkb;
const tkbFrom = () => S.tkbFrom || 1;
/** Đặt TKB mới áp dụng từ tuần fromWeek; TKB đang dùng được giữ lại cho các tuần trước đó (tiết đã qua không bị đổi theo). */
function setTkb(list, fromWeek) {
  const w = Math.max(1, Math.floor(+fromWeek) || tkbFrom()), start = tkbFrom();
  const olds = (S.tkbOld || []).filter(v => v.from < w).map(v => ({ ...v, to: Math.min(v.to, w - 1) }));
  if (w > start && S.tkb.some(t => t.cls)) olds.push({ from: start, to: w - 1, tkb: S.tkb });
  S.tkbOld = olds.filter(v => v.from <= v.to).sort((a, b) => a.from - b.from);
  S.tkbFrom = w; S.tkb = list;
}
const multiProg = () => new Set(S.entries.map(e => e.prog).concat(S.tkb.filter(t => t.cls).map(t => t.prog))).size > 1;

/* ---------- tính toán ---------- */
function lastPPCT(prog, cls, before) {
  let best = 0;
  for (const e of S.entries) if (!e.off && e.prog === prog && e.cls === cls && (!before || slotOrder(e) < before) && +e.ppct > best) best = +e.ppct;
  return best;
}
// Tất cả tiết của tuần n: tiết theo TKB (kèm entry nếu đã ghi) + tiết ghi ngoài TKB
// + tiết của tôi có ngày trên sổ lớp mà TKB không có lớp đó hôm đó (chưa nhập TKB, dạy bù). Sheet không có giờ học nên tạm xếp từ tiết 1 buổi sáng, khung ghi mở sẵn ô đổi tiết.
function weekItems(n) {
  const dates = weekDates(n), out = [], used = new Set();
  for (const s of tkbFor(n)) {
    const date = dates[s.dow - 2]; if (!date) continue;
    if (!s.cls) { out.push({ ...s, date }); continue; }
    const e = S.entries.find(x => x.date === date && x.cls === s.cls && x.buoi === s.buoi && +x.tiet === +s.tiet);
    if (e) used.add(e.id);
    out.push({ date, cls: s.cls, prog: s.prog, buoi: s.buoi, tiet: s.tiet, entry: e });
  }
  for (const e of S.entries) if (e.date >= dates[0] && e.date <= dates[5] && !used.has(e.id)) out.push({ date: e.date, cls: e.cls, prog: e.prog, buoi: e.buoi, tiet: e.tiet, entry: e, extra: true });
  const need = new Map();
  for (const r of sheetRows()) if (r.mine && r.date >= dates[0] && r.date <= dates[5]) { const k = r.date + '|' + r.cls; (need.get(k) || need.set(k, []).get(k)).push(r); }
  for (const [k, rows] of need) {
    const [date, cls] = k.split('|'), same = out.filter(o => o.date === date && o.cls === cls);
    if (same.some(o => !o.extra)) continue;
    const at = attTime(rows);
    for (let i = same.length; i < rows.length; i++) {
      // Ô đã có lớp khác (TKB, tiết ghi thêm, lớp sổ lớp vừa xếp) thì không xếp chồng
      const taken = new Set(out.filter(o => o.date === date).map(o => o.buoi + '|' + +o.tiet));
      const g = guessSlot(date, cls, i, taken, at);
      out.push({ date, cls, prog: S.programs[0]?.id, buoi: g.buoi, tiet: g.tiet, sheet: i + 1, guess: g }); // sheet: tiết thứ mấy của buổi trên Sheet
    }
  }
  return out.sort(bySlot);
}
/** Tiết đang diễn ra lúc d theo giờ vào tiết ở Cài đặt (ra chơi sau tiết 2). Điểm danh thường làm đầu tiết, cho sớm 10 phút. */
function periodAt(d) {
  const b = S.settings.bell, hm = t => { const [h, m] = String(t || '').split(':').map(Number); return h * 60 + (m || 0); };
  const mins = d.getHours() * 60 + d.getMinutes();
  const buoi = (S.settings.periods['Chiều'] || 0) && mins >= hm(b['Chiều']) - 45 ? 'Chiều' : 'Sáng';
  let start = hm(b[buoi]), tiet = 1;
  for (let i = 1; i <= (S.settings.periods[buoi] || 1); i++) {
    if (mins >= start - 10) tiet = i;
    start += (+b.len || 35) + (+b.gap || 0) + (i === 2 ? +b.recess || 0 : 0);
  }
  return { buoi, tiet };
}
/**
 * Buổi + tiết cho tiết thứ k (0 = đầu) của lớp cls ngày date khi TKB của sổ không có lớp đó hôm đó. Chỉ dùng dữ liệu trên máy:
 *   1) lần gần nhất (8 tuần) đã ghi lớp này cùng thứ — gồm cả tiết lưu từ "Điền bảng tuần" của trường
 *   2) giờ điểm danh ở trang Điểm danh (at, cùng ngày): buổi theo giờ; tiết theo (1) nếu cùng buổi, không thì theo giờ vào tiết
 *   3) như trước: buổi sáng, tiết trống đầu tiên.
 * taken: Set 'Sáng|3' các tiết đã có lớp khác. Trả { buoi, tiet, by: 'hist' | 'clock' | '', from?: ngày lần trước, at? }.
 */
function guessSlot(date, cls, k, taken, at) {
  const free = (b, t) => t >= 1 && t <= (S.settings.periods[b] || 0) && !taken.has(b + '|' + t);
  const dow = parseD(date).getDay(), lim = parseD(date) - 56 * 864e5;
  const past = S.entries.filter(e => e.cls === cls && !e.off && e.date < date && parseD(e.date).getDay() === dow && parseD(e.date) >= lim);
  let hist = null;
  if (past.length) {
    const from = past.reduce((m, e) => (e.date > m ? e.date : m), ''), same = past.filter(e => e.date === from).sort(bySlot);
    const e = same[Math.min(k, same.length - 1)];
    hist = { buoi: e.buoi, tiet: +e.tiet + Math.max(0, k - same.length + 1), by: 'hist', from };
  }
  const clock = at && iso(new Date(at)) === date ? periodAt(new Date(at)) : null;
  if (clock) {
    if (hist && hist.buoi === clock.buoi && free(hist.buoi, hist.tiet)) return Object.assign(hist, { at });
    if (free(clock.buoi, clock.tiet + k)) return { buoi: clock.buoi, tiet: clock.tiet + k, by: 'clock', at };
  }
  if (hist && free(hist.buoi, hist.tiet)) return hist;
  let t = 1; while (taken.has('Sáng|' + t)) t++;
  return { buoi: 'Sáng', tiet: t, by: '' };
}
/** Giờ điểm danh (Điểm danh trên cùng máy) của lớp cls ngày date: nháp đang làm hoặc buổi đã ghi vào Sheet. */
function attTime(rows) {
  const sl = soLop(), ts = rows.map(r => ((sl.drafts || {})[`${r.key}|${r.col}`] || {}).t0 || (sl.attAt || {})[`${r.key}|${r.col}`]).filter(Boolean);
  return ts.length ? Math.min(...ts) : 0;
}
const SLOT_BY = { hist: f => `Buổi, tiết theo lần dạy lớp này ${thu(f.from)} ${shortDate(f.from)}`, clock: f => `Buổi, tiết theo giờ điểm danh ${pad(new Date(f.at).getHours())}:${pad(new Date(f.at).getMinutes())} (giờ vào tiết ở Cài đặt)` };
const isMissing = it => it.cls && !it.entry && it.date <= today();
/** Vị trí của tiết trong các tiết cùng lớp cùng ngày (tiết thứ 2 của buổi lấy bài thứ 2 trên Sheet). */
function slotIndex(c) {
  const order = slotOrder(c), dow = parseD(c.date).getDay() + 1;
  return Math.max(S.entries.filter(x => x.cls === c.cls && x.date === c.date && slotOrder(x) < order).length,
    tkbFor(weekOf(c.date)).filter(t => t.cls === c.cls && t.dow === dow && slotOrder({ date: c.date, buoi: t.buoi, tiet: t.tiet }) < order).length);
}
/** Bài gợi ý: theo Sheet ngày đó (ho = bài gửi từ Điểm danh), không có thì tiết kế tiếp của sổ. */
function suggestFor(c, ho, sheet) {
  const last = lastPPCT(c.prog, c.cls, slotOrder(c)), next = { ppct: last + 1, lesson: lessonAt(c.prog, c.cls, last + 1), fromSheet: false };
  if (!window.EduSoLop) return next;
  const list = ho && ho.cls === c.cls && ho.date === c.date ? ho.bai : sheetRows().filter(r => r.cls === c.cls && r.date === c.date).map(r => r.bai);
  const p = SRC.pickLesson(ppctOf(c.prog, c.cls), list[Math.min(sheet ? sheet - 1 : slotIndex(c), list.length - 1)], last, window.EduSoLop.lessonOf);
  return p ? { ppct: p.ppct ?? next.ppct, lesson: p.lesson, fromSheet: true } : next;
}
function absentCount(cls, name) {
  let P = 0, K = 0;
  for (const e of S.entries) if (e.cls === cls) for (const a of e.absent || []) if (a.name === name) a.type === 'K' ? K++ : P++;
  return { P, K, n: P + K };
}
function hotStudents() {
  const m = new Map();
  for (const e of S.entries) for (const a of e.absent || []) {
    const k = e.cls + '|' + a.name, o = m.get(k) || { cls: e.cls, name: a.name, P: 0, K: 0 };
    a.type === 'K' ? o.K++ : o.P++; m.set(k, o);
  }
  return [...m.values()].filter(o => o.P + o.K >= S.settings.absentAlert).sort((a, b) => (b.P + b.K) - (a.P + a.K));
}
function phraseFreq(field, defaults) {
  const m = new Map();
  for (const e of S.entries) { const v = (e[field] || '').trim(); if (v && v.length < 70) m.set(v, (m.get(v) || 0) + 1); }
  const top = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]);
  return [...new Set([...top, ...defaults])].slice(0, 14);
}
/** Rà soát nhận xét của các tiết đã ghi: thiếu Ưu điểm / Hạn chế, hai dòng giống nhau, "Hạn chế: Không". → [{ e, why }] */
function reviewIssues(entries) {
  const out = [], norm = x => String(x || '').trim().toLocaleLowerCase('vi').replace(/[.\s]+$/g, '');
  for (const e of entries) {
    if (e.off) continue;
    const why = [];
    if (e.auto) why.push('ghi tự động, chưa xem lại');
    if (!norm(e.uu)) why.push('thiếu Ưu điểm');
    if (!norm(e.hc)) why.push('thiếu Hạn chế');
    else if (/^(không|không có|chưa có|k)$/.test(norm(e.hc))) why.push('Hạn chế ghi “Không”');
    if (norm(e.uu) && norm(e.uu) === norm(e.hc)) why.push('Ưu điểm và Hạn chế giống nhau');
    if (why.length) out.push({ e, why });
  }
  return out;
}
// Cùng dạng bảng tuần của trường ("Ưu điểm: …" / "Hạn chế: …") — khung rà soát bảng tuần tìm đúng chữ "Ưu điểm:"
const commentText = e => [e.uu && `Ưu điểm: ${e.uu}`, e.hc && `Hạn chế: ${e.hc}`].filter(Boolean).join('\n');
const absentText = e => (e.absent || []).map(a => a.name + (a.type === 'K' ? ' (K)' : '')).join(', ');
function progressRows() {
  const rows = [];
  for (const prog of S.programs) {
    const list = [...new Set(S.entries.filter(e => e.prog === prog.id).map(e => e.cls).concat(S.tkb.filter(t => t.prog === prog.id && t.cls).map(t => t.cls)))].sort(cmpClass);
    const maxG = {};
    for (const c of list) maxG[gradeOf(c)] = Math.max(maxG[gradeOf(c)] || 0, lastPPCT(prog.id, c));
    for (const c of list) {
      const last = lastPPCT(prog.id, c), total = ppctOf(prog.id, c).reduce((m, r) => Math.max(m, +r.t), 0);
      rows.push({ prog: prog.id, cls: c, last, total, lag: maxG[gradeOf(c)] - last });
    }
  }
  return rows;
}

/* =========================================================
   KHUNG GIAO DIỆN
   ========================================================= */
const NAV = [
  { head: 'Hằng ngày' },
  { v: 'home', label: 'Hôm nay', short: 'Hôm nay', icon: 'home' },
  { v: 'dd', label: 'Lịch dạy & điểm danh', short: 'Điểm danh', icon: 'check' },
  { v: 'week', label: 'Sổ đầu bài', short: 'Sổ tuần', icon: 'book' },
  { v: 'fill', label: 'Điền bảng tuần', short: 'Bảng tuần', icon: 'clip' },
  { v: 'report', label: 'In & xuất file', short: 'In', icon: 'printer' },
  { head: 'Thiết lập' },
  { v: 'tkb', label: 'Thời khóa biểu', short: 'TKB', icon: 'grid' },
  { v: 'classes', label: 'Học sinh', short: 'Học sinh', icon: 'users' },
  { v: 'ppct', label: 'Chương trình', short: 'PPCT', icon: 'list' },
  { v: 'settings', label: 'Cài đặt', short: 'Cài đặt', icon: 'sliders' },
];
const VIEWS = { dd: viewDD, home: viewHome, week: viewWeek, fill: viewFill, tkb: viewTKB, classes: viewClasses, ppct: viewPPCT, report: viewReport, settings: viewSettings };
let CARDS = [];

function go(v) { UI.view = v; saveUI(); render(); window.scrollTo(0, 0); }
function render() {
  const due = weekItems(curWeek()).filter(isMissing).length;
  $('#nav').innerHTML = NAV.map(n => n.head ? `<div class="nav-h">${n.head}</div>` :
    `<button type="button" data-v="${n.v}" class="${UI.view === n.v ? 'on' : ''}">${ic(n.icon)}${n.label}${n.v === 'week' && due ? `<span class="badge" title="Tiết chưa ghi">${due}</span>` : ''}</button>`).join('');
  $('#bottomnav').innerHTML = NAV.filter(n => n.v).map(n => `<button type="button" data-v="${n.v}" class="${UI.view === n.v ? 'on' : ''}">${ic(n.icon)}${n.short}</button>`).join('');
  $('#brandSub').textContent = `Năm học ${S.settings.year}`;
  $('#me').innerHTML = `<b>${esc(S.settings.teacher)}</b><span class="faint">${esc(S.settings.school)}</span>`;
  $('#crumb').innerHTML = `<b>Tuần ${pad(curWeek())}</b><span class="crumb-date"> · ${longDate(today())}</span>`;
  const books = ME ? SRC.listBooks(localStorage, ME) : [], bs = $('#bookSel');
  bs.hidden = books.length < 2;
  bs.innerHTML = books.map(b => `<option value="${esc(b.key)}" ${b.key === KEY ? 'selected' : ''}>${esc(b.school || 'Sổ chưa đặt tên trường')}</option>`).join('');
  $('#newEntry').innerHTML = `${ic('plus')}<span>Ghi tiết dạy</span>`;
  $('#themeBtn').innerHTML = document.documentElement.dataset.theme === 'dark' ? `${ic('sun')}Sáng` : `${ic('moon')}Tối`;
  $('#quickBackup').innerHTML = `${ic('save')}Sao lưu`;
  CARDS = [];
  const root = $('#view'); root.innerHTML = '';
  if (!VIEWS[UI.view]) UI.view = 'home';
  root.hidden = UI.view === 'dd'; $('#ddHost').hidden = UI.view !== 'dd';
  VIEWS[UI.view](root);
}
/* ---------- Lịch dạy & điểm danh: trang Điểm danh nhúng trong Sổ đầu bài (1 trang cho cả 2 việc) ---------- */
let ddFrame = null, ddReady = false;
const ddQueue = [];
/** Nhờ khung Lịch dạy & điểm danh làm 1 việc: mở lớp (dd-open), mở thẻ (dd-tab). Khung chưa tải xong thì đợi. */
function ddSend(msg) {
  if (!ddFrame || !ddReady) { ddQueue.push(msg); return; }
  try { ddFrame.contentWindow.postMessage(msg, location.origin); } catch { /* khung đã đóng */ }
}
function viewDD() {
  const host = $('#ddHost');
  if (!ddFrame) { // tải lần đầu khi mở mục này (không mở thì không tốn lượt đọc nào)
    ddFrame = document.createElement('iframe');
    ddFrame.src = 'diem-danh.html?embed=1'; ddFrame.title = 'Lịch dạy & điểm danh'; ddFrame.className = 'dd-frame';
    ddFrame.addEventListener('load', () => { ddReady = true; ddPost(); ddQueue.splice(0).forEach(m => ddSend(m)); });
    host.appendChild(ddFrame);
  } else ddPost();
}
/** Khung Lịch dạy & điểm danh theo sổ đang mở: cùng trường + giáo viên của sổ (đổi sổ ở đầu trang là lịch đổi theo). */
function ddPost() {
  try { ddFrame.contentWindow.postMessage({ type: 'dd-refresh', school: S.settings.school || '', teacher: S.settings.teacher || '' }, location.origin); } catch { /* khung chưa sẵn sàng */ }
}
// Điểm danh (trong khung) nhờ mở 1 việc của Sổ đầu bài: ?auto=1 ghi tự động · ?ghi=1 khung ghi tiết · ?tkb=1 lấy TKB trường
window.addEventListener('message', ev => {
  if (ev.origin !== location.origin || !ev.data || ev.data.type !== 'sdb-open') return;
  const url = String(ev.data.url || '');
  if (!/^so-dau-bai\.html(\?(auto|ghi|tkb)=1)?$/.test(url)) return;
  history.replaceState(null, '', url);
  UI.view = 'home'; saveUI(); render(); window.scrollTo(0, 0);
  takeHandoff();
});
// Link cũ tới diem-danh.html trong sổ → mở mục Lịch dạy & điểm danh ngay trong trang
document.addEventListener('click', ev => {
  const a = ev.target.closest && ev.target.closest('a[href^="diem-danh.html"]');
  if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault(); go('dd');
  if (a.dataset.cls) ddSend({ type: 'dd-open', cls: a.dataset.cls, school: a.dataset.school || '', date: a.dataset.date || '' });
});

$('#nav').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); });
$('#bottomnav').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); });
// Sáng/tối dùng chung công tắc của web (ic3_theme) — đổi ở đây thì các trang khác cũng đổi theo
$('#themeBtn').onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  try { localStorage.setItem('ic3_theme', dark ? 'dark' : 'light'); } catch { }
  render();
};
$('#logoutBtn').onclick = async () => {
  try { if (window.EduAuth) await window.EduAuth.logoutUser(); } catch { /* vẫn chuyển trang */ }
  location.href = 'login.html';
};
$('#quickBackup').onclick = () => downloadBackup();
$('#bookSel').onchange = ev => { useBook(ev.target.value); saveUI(); render(); };
$('#newEntry').onclick = () => {
  const d = weekDates(UI.view === 'week' ? UI.week : curWeek());
  openEntry({ date: d.includes(today()) ? today() : (UI.view === 'home' && UI.day) || d[0] });
};
$('#drawerForm').addEventListener('submit', e => e.preventDefault());
$('#modalForm').addEventListener('submit', e => e.preventDefault());
document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close(); });
// thẻ tiết dạy (dùng chung cho mọi trang)
$('#view').addEventListener('click', ev => {
  const c = ev.target.closest('[data-ci]'); if (!c) return;
  const it = CARDS[+c.dataset.ci], b = ev.target.closest('[data-act]');
  const act = b ? b.dataset.act : it.entry ? 'edit' : null;
  if (!act) return;
  if (act === 'pick') sendToPicker(it.entry);
  else if (act === 'edit') openEntry(it.entry);
  else openEntry({ date: it.date, cls: it.cls, buoi: it.buoi, tiet: it.tiet, prog: it.prog, off: act === 'off', sheet: it.sheet, guess: it.guess });
});

function toast(msg, action) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) $('button', t).onclick = () => { t.classList.remove('show'); action.fn(); };
  t.classList.add('show'); clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.remove('show'), action ? 6000 : 2800);
}
function ask({ title, body = '', ok = 'Đồng ý', cancel = 'Hủy', danger = false }) {
  return new Promise(res => {
    const m = $('#modal'); m.className = 'modal';
    $('#modalForm').innerHTML = `<div class="mh"><h2>${esc(title)}</h2></div><div class="mb">${body}</div>
      <div class="mf"><button type="button" class="btn" data-a="0">${esc(cancel)}</button><button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-a="1">${esc(ok)}</button></div>`;
    $('#modalForm').onclick = e => { const b = e.target.closest('[data-a]'); if (b) { m.close(); res(b.dataset.a === '1'); } };
    m.addEventListener('cancel', () => res(false), { once: true });
    m.showModal();
    $('[data-a="1"]', m).focus();
  });
}
function modal(title, body, foot, wide) {
  const m = $('#modal'); m.className = 'modal' + (wide ? ' wide' : '');
  $('#modalForm').onclick = null;
  $('#modalForm').innerHTML = `<div class="mh"><h2>${esc(title)}</h2></div><div class="mb">${body}</div><div class="mf">${foot}</div>`;
  m.showModal();
  return m;
}
const phead = (title, sub, actions = '') => `<div class="phead"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><span class="grow"></span><div class="row gap-s">${actions}</div></div>`;
const emptyBox = (icon, title, text = '') => `<div class="empty">${ic(icon)}<b>${title}</b>${text}</div>`;
function weekNav(n) {
  return `<div class="row gap-s noprint"><button type="button" class="btn icon" data-wk="-1" aria-label="Tuần trước">${ic('left')}</button>
    <div style="min-width:96px;text-align:center"><b>Tuần ${pad(n)}</b></div>
    <button type="button" class="btn icon" data-wk="1" aria-label="Tuần sau">${ic('right')}</button>
    ${n !== curWeek() ? '<button type="button" class="btn sm" data-wk="0">Về tuần này</button>' : ''}</div>`;
}
function bindWeekNav(root) {
  $$('[data-wk]', root).forEach(b => b.onclick = () => {
    const d = +b.dataset.wk; UI.week = d === 0 ? curWeek() : Math.max(1, UI.week + d); saveUI(); render();
  });
}

/* ---------- thẻ tiết dạy ---------- */
/** Điểm danh của lớp trong ngày, đọc từ sổ lớp Điều phối đã lưu trên máy (0 mạng). Chỉ cho ngày đã tới. */
function attBadge(it) {
  if (!it.cls || it.date > today() || !window.EduSoLop || !isClass(it.cls)) return '';
  let a = null;
  try { a = SRC.attendanceOn(soLop(), window.EduSoLop, { school: (S.srcSchool || {})[it.cls] || S.settings.school, cls: it.cls, date: parseD(it.date) }); } catch { a = null; }
  if (!a) return `<a class="tag warn att-go" href="diem-danh.html" data-cls="${esc(it.cls)}" data-school="${esc((S.srcSchool || {})[it.cls] || S.settings.school || '')}" data-date="${esc(it.date)}" title="Mở điểm danh lớp này (sổ lớp của Điều phối) — vắng tự điền vào sổ">Chưa điểm danh</a>`;
  return `<span class="tag ok" title="Lấy từ sổ lớp của Điều phối, mở Ghi sổ là vắng tự điền">Đã điểm danh · ${a.absent.length ? `vắng ${a.absent.length}` : 'đủ sĩ số'}</span>`;
}
// Tiết vừa ghi: dấu "Đã ghi" được tích bằng nét bút ở lần vẽ kế tiếp, để thấy ngay tiết nào mới vào sổ
const VUA_GHI = new Set();
function lessonCard(it, { comment = false } = {}) {
  if (it.label) return `<div class="lesson label"><div class="when"><b>Tiết ${it.tiet}</b><span>${it.buoi}</span></div><div>${esc(it.label)}</div></div>`;
  const i = CARDS.push(it) - 1, e = it.entry;
  // Tiết từ sổ lớp: buổi/tiết đoán được (lần dạy trước cùng thứ / giờ điểm danh) thì hiện kèm dấu "?", không thì "chưa rõ tiết"
  const when = it.sheet ? (it.guess && it.guess.by ? `<div class="when is-guess" title="${esc(SLOT_BY[it.guess.by](it.guess))}"><b>Tiết ${it.tiet}?</b><span>${it.buoi}</span></div>` : '<div class="when"><b>Sổ lớp</b><span>chưa rõ tiết</span></div>') : `<div class="when"><b>Tiết ${it.tiet}</b><span>${it.buoi}</span></div>`;
  const prog = multiProg() ? `<span>${esc(progName(it.prog))}</span>` : '';
  if (!e) {
    const { ppct: next, lesson: name, fromSheet } = suggestFor(it, null, it.sheet);
    const late = it.date < today();
    return `<article class="lesson todo" data-ci="${i}">${when}${clsBadge(it.cls)}
      <div class="what"><div class="ttl">${name ? esc(name) : 'Chưa ghi sổ'}</div>
        <div class="sub"><span>Gợi ý tiết PPCT ${next}${fromSheet ? ' theo sổ lớp' : ''}</span>${prog}${late ? '<span class="tag warn">Chưa ghi</span>' : ''}${attBadge(it)}</div></div>
      <div class="act"><button type="button" class="btn ghost" data-act="off">${ic('pause')}Nghỉ</button><button type="button" class="btn primary lg" data-act="write">${ic('edit')}Ghi sổ</button></div></article>`;
  }
  const abs = (e.absent || []);
  return `<article class="lesson click ${e.off ? 'off' : ''}" data-ci="${i}">${when}${clsBadge(it.cls)}
    <div class="what"><div class="ttl">${e.off ? '<span class="tag warn">Nghỉ</span> ' : ''}${esc(e.lesson)}</div>
      <div class="sub">${e.off ? '' : `<span>Tiết PPCT ${esc(e.ppct)}</span>`}${e.auto ? '<span class="tag brand">Tự động</span>' : ''}${prog}${it.extra ? '<span>Ngoài TKB</span>' : ''}
        ${e.off ? '' : abs.length ? `<span style="color:var(--amber)">Vắng ${abs.length}: ${esc(absentText(e))}</span>` : '<span>Đủ sĩ số</span>'}</div>
      ${comment && commentText(e) ? `<div class="cmt">${esc(commentText(e))}</div>` : ''}</div>
    <div class="act">${!e.off && it.date === today() ? `<button type="button" class="btn" data-act="pick" title="Mở Gọi tên: bỏ qua bạn vắng, câu hỏi theo bài này">${ic('mega')}Gọi tên</button>` : ''}<span class="done-mark${VUA_GHI.has(e.id) ? ' vua-ghi' : ''}">${ic('check')}Đã ghi</span></div></article>`;
}

/* =========================================================
   HÔM NAY
   ========================================================= */
/** Bảng 3 bước cho sổ mới, ẩn khi đã xong hoặc đã có tiết đã ghi. */
/* ---------- TKB của sổ ↔ Lịch giảng dạy (bản đã lưu trên máy khi mở Lịch dạy & điểm danh / Lịch giảng dạy: 0 lượt đọc) ---------- */
function lgdSlots() {
  const T = window.EduSoLopTkb, L = window.EduSoLop;
  if (!T || !T.peek || !L) return null;
  let w = null;
  try { w = T.peek(S.settings.teacher || soLop().me || '', window.EduCurrentProfile || null, L.mondayOf(new Date())); } catch { w = null; }
  if (!w) return null;
  return L.tkbCells(w.days, null).filter(c => !c.school || !S.settings.school || SRC.sameSchool(c.school, S.settings.school))
    .map(c => ({ dow: c.dow + 1, buoi: c.b === 'm' ? 'Sáng' : 'Chiều', tiet: c.tiet, cls: normClass(c.cls) }));
}
const slotSig = list => list.filter(t => t.cls).map(t => `${t.dow}|${t.buoi}|${+t.tiet}|${normClass(t.cls)}`).sort().join(',');
/** Lịch giảng dạy tuần này khác TKB của sổ (và chưa "Để sau") → { list, sig } | null. */
function lgdDiff() {
  const l = lgdSlots();
  if (!l || !l.length) return null;
  const sig = slotSig(l);
  return sig === slotSig(tkbFor(curWeek())) || sig === UI.lgdSkip ? null : { list: l, sig };
}
function lgdStrip() {
  const d = lgdDiff();
  if (!d) return '';
  const cls = [...new Set(d.list.map(t => t.cls))].sort(cmpClass);
  return `<section class="setup-strip" aria-label="Đồng bộ TKB"><span class="ss-t">TKB của sổ khác Lịch giảng dạy tuần này (${d.list.length} tiết: ${esc(cls.join(', '))}).</span>
    <button type="button" class="btn sm primary" id="lgdUse">Cập nhật theo Lịch giảng dạy</button><button type="button" class="btn sm ghost" id="lgdSkip">Để sau</button></section>`;
}
function wireLgd(root) {
  const use = root.querySelector('#lgdUse'), skip = root.querySelector('#lgdSkip');
  if (use) use.onclick = () => {
    const d = lgdDiff(); if (!d) return;
    const def = S.programs[0]?.id;
    d.list.forEach(t => { if (!S.classes.includes(t.cls)) S.classes.push(t.cls); });
    S.classes.sort(cmpClass);
    setTkb(d.list.map(t => ({ ...t, prog: (S.tkb.find(x => x.cls === t.cls) || {}).prog || def })), curWeek()); // tuần trước giữ TKB cũ
    save(); render(); toast(`Đã cập nhật TKB theo Lịch giảng dạy (${d.list.length} tiết, từ tuần ${curWeek()})`);
  };
  if (skip) skip.onclick = () => { const d = lgdDiff(); if (d) { UI.lgdSkip = d.sig; saveUI(); render(); } };
}
function setupCard() {
  if (S.entries.length) return '';
  const hasStu = Object.values(S.students).some(l => l.length), mine = sheetRows().some(r => r.mine);
  const steps = [
    { ok: !!(S.settings.school && S.settings.teacher), t: 'Tên trường và giáo viên', s: 'In ở đầu sổ', go: 'settings', b: 'Mở Cài đặt' },
    { ok: hasStu, t: 'Lớp và học sinh', s: 'Lấy từ sổ lớp đã đọc ở Điểm danh hoặc danh sách của hệ thống', go: 'classes', b: 'Mở Học sinh' },
    { ok: S.tkb.some(t => t.cls) || mine, t: 'Lịch dạy', s: mine ? 'Đang dùng ngày dạy trên sổ lớp' : 'Nhập TKB, hoặc bỏ qua nếu sổ lớp ở Điểm danh đã có ngày dạy và đúng tên giáo viên', go: 'tkb', b: 'Mở TKB' },
  ];
  const todo = steps.filter(x => !x.ok);
  if (!todo.length || UI.hideSetup) return '';
  // Gọn: 1 dòng, chỉ bước còn thiếu; "Ẩn" nhớ trên máy.
  return `<section class="setup-strip" aria-label="Bắt đầu sổ mới"><span class="ss-t">Còn ${todo.length}/3 bước để sổ tự chạy:</span>
    ${todo.map(x => `<button type="button" class="btn sm" data-go="${x.go}" title="${esc(x.s)}">${x.t}</button>`).join('')}
    <span class="grow"></span><button type="button" class="btn ghost sm" id="hHideSetup" title="Ẩn gợi ý này">Ẩn</button></section>`;
}
/** Dữ liệu chỉ ở máy này nên nhắc sao lưu; không sao lưu cũng không chặn việc gì. */
function backupCard() {
  if (!S.entries.length) return '';
  const days = S.backupAt ? Math.floor((Date.now() - S.backupAt) / 864e5) : null;
  if (days != null && days < BACKUP_DAYS) return '';
  return `<section class="panel"><div class="panel-b mini"><div><div class="grow"><div class="t">${days == null ? 'Sổ chưa được sao lưu' : `Đã ${days} ngày chưa sao lưu`}</div><div class="s">Sổ chỉ nằm trên máy này. Xóa dữ liệu trình duyệt là mất.</div></div><button type="button" class="btn sm" id="hBackup">${ic('save')}Sao lưu</button></div></div></section>`;
}
/** Một ngày nghỉ chung (lễ, trường có việc): đánh dấu mọi tiết chưa ghi của ngày trong 1 lần. */
/* ---------- Ghi tự động: điểm danh (sổ lớp của Điều phối) + bài + nhận xét → tiết đã ghi, chỉ còn xem lại ---------- */
const attOf = it => { try { return SRC.attendanceOn(soLop(), window.EduSoLop, { school: (S.srcSchool || {})[it.cls] || S.settings.school, cls: it.cls, date: parseD(it.date) }); } catch { return null; } };
/** Tiết đã tới, chưa ghi sổ, mà sổ lớp đã có buổi của lớp đó (đã điểm danh). */
const autoCandidates = items => items.filter(it => it.cls && !it.entry && !it.label && it.date <= today() && window.EduSoLop && attOf(it));
function autoEntry(it) {
  const a = attOf(it); if (!a) return null;
  ensureClass(it.cls, a.school);
  const e = { id: uid(), date: it.date, cls: it.cls, prog: it.prog || S.programs[0]?.id, buoi: it.buoi, tiet: it.tiet, ppct: '', lesson: '', absent: [], uu: '', hc: '', teacher: S.settings.teacher, note: '', off: false, auto: true };
  const sg = suggestFor(e, { cls: it.cls, date: it.date, bai: a.bai }, it.sheet);
  if (!sg.lesson) return null; // chưa biết bài: để thầy/cô ghi tay
  e.ppct = sg.ppct; e.lesson = sg.lesson;
  const byLow = new Map((S.students[e.cls] || []).map(x => [x.name.toLocaleLowerCase('vi'), x.name]));
  e.absent = a.absent.map(n => ({ name: byLow.get(n.toLocaleLowerCase('vi')) || n, type: 'P' }));
  if (window.SDB_COMMENT_BANK) { const r = autoComment({ cls: e.cls, date: e.date, tiet: e.tiet, lesson: e.lesson, ppct: e.ppct }, e.absent.length, (S.students[e.cls] || []).length, 0); e.uu = r.uu; e.hc = r.hc; }
  return e;
}
function autoWrite(items) {
  const todo = autoCandidates(items).sort((x, y) => slotOrder(x) - slotOrder(y)), added = [];
  for (const it of todo) { const e = autoEntry(it); if (e) { S.entries.push(e); added.push(e); } } // đẩy ngay để tiết sau của cùng lớp lấy PPCT kế tiếp
  if (!added.length) return toast('Chưa tiết nào đủ dữ liệu (cần bài trong sổ lớp hoặc PPCT) — ghi tay các tiết còn lại');
  save(); added.forEach(e => VUA_GHI.add(e.id)); render(); VUA_GHI.clear();
  const abs = added.reduce((n, e) => n + e.absent.length, 0);
  toast(`Đã ghi tự động ${added.length} tiết (${abs} lượt vắng). Xem lại ở khung “Nhận xét cần xem lại”.`, { label: 'Hoàn tác', fn: () => { S.entries = S.entries.filter(e => !added.includes(e)); save(); render(); } });
}
function offDay(date, items) {
  modal(`Nghỉ cả ngày ${thu(date)}, ${shortDate(date)}`, `<p style="margin-top:0">${items.length} tiết chưa ghi của ngày này sẽ được đánh dấu nghỉ, không tính vào tiến độ. Tiết đã ghi giữ nguyên.</p>
    <div class="chips" id="odChips">${OFF_REASONS.map(r => `<button type="button" class="chip">${esc(r)}</button>`).join('')}</div>
    <label class="field" style="margin-top:12px"><span>Lý do</span><input class="inp" type="text" id="odReason" placeholder="Chọn ở trên hoặc tự gõ"></label>`,
    `<button type="button" class="btn" data-close>Hủy</button><button type="button" class="btn primary" id="odOk">${ic('check')}Đánh dấu nghỉ</button>`);
  $('#odChips').onclick = ev => { const c = ev.target.closest('.chip'); if (c) { $('#odReason').value = c.textContent; $$('.chip', $('#odChips')).forEach(x => x.classList.toggle('on', x === c)); } };
  $('#odOk').onclick = () => {
    const lesson = $('#odReason').value.trim() || 'Nghỉ';
    const added = items.map(it => ({ id: uid(), date, cls: it.cls, prog: it.prog, buoi: it.buoi, tiet: it.tiet, ppct: '', lesson, absent: [], uu: '', hc: '', teacher: S.settings.teacher, note: '', off: true }));
    S.entries.push(...added); save(); $('#modal').close(); render();
    toast(`Đã đánh dấu nghỉ ${added.length} tiết`, { label: 'Hoàn tác', fn: () => { S.entries = S.entries.filter(e => !added.includes(e)); save(); render(); } });
  };
}

function viewHome(root) {
  const wk = curWeek(), dates = weekDates(wk), items = weekItems(wk);
  const teachDays = S.settings.days.map(d => dates[d - 2]).filter(Boolean);
  if (dates.includes(today()) && !teachDays.includes(today())) teachDays.push(today()); // hôm nay luôn có ô
  teachDays.sort();
  if (!UI.day || !dates.includes(UI.day)) {
    const has = d => items.some(it => it.date === d && it.cls);
    UI.day = (teachDays.includes(today()) && has(today())) ? today()
      : (items.find(isMissing) || {}).date || (teachDays.includes(today()) ? today() : teachDays.filter(d => d <= today()).pop() || teachDays[0]);
  }
  const dayItems = items.filter(it => it.date === UI.day);
  const dayTodo = dayItems.filter(it => it.cls && !it.entry);
  const real = items.filter(it => it.cls);
  const missing = real.filter(isMissing), catchUp = missing.filter(it => it.date !== UI.day); // tiết của ngày đang xem đã hiện ở cột trái
  const absences = real.reduce((a, it) => a + ((it.entry && it.entry.absent) || []).length, 0);
  const hot = hotStudents();
  const autoN = autoCandidates(real).length;
  const prog = progressRows();

  root.innerHTML = `${phead(longDate(UI.day), `Tuần ${pad(wk)} · ${vnDate(dates[0])} – ${vnDate(dates[5])}`)}
  ${setupCard()}
  ${lgdStrip()}
  <p class="faint sm-t" id="syncLine" style="margin:0 0 12px"></p>
  <div class="layout-home">
    <div>
      ${autoN ? `<section class="panel" style="margin-bottom:14px"><div class="panel-b row" style="gap:14px;flex-wrap:wrap"><div class="grow"><b>${autoN} tiết đã có điểm danh, chưa ghi sổ</b><div class="faint sm-t">Ghi tự động: vắng lấy từ sổ lớp của Điều phối, bài theo sổ lớp/PPCT, nhận xét gợi ý theo bài. Ghi xong chỉ cần xem lại.</div></div><button type="button" class="btn primary lg" id="hAuto">${ic('check')}Ghi tự động ${autoN} tiết</button></div></section>` : ''}
      <div class="days" style="grid-template-columns:repeat(${teachDays.length},minmax(0,1fr))">${teachDays.map(d => {
        const its = items.filter(it => it.date === d && it.cls), done = its.every(it => it.entry);
        const st = !its.length ? '' : done ? 'done' : d <= today() ? 'miss' : 'future';
        return `<button type="button" class="day ${st} ${d === UI.day ? 'on' : ''} ${d === today() ? 'today' : ''}" data-day="${d}" title="${its.length} tiết">
          <div class="dw">${thu(d).replace('Thứ ', 'T')}</div><div class="dn">${parseD(d).getDate()}</div><span class="dc">${its.length ? its.length + ' tiết' : '—'}</span></button>`;
      }).join('')}</div>
      <div class="lessons">${dayItems.length ? dayItems.map(it => lessonCard(it)).join('')
        : (() => {
          const withLes = [...new Set(items.filter(it => it.cls).map(it => it.date))];
          const near = withLes.filter(d => d > UI.day)[0] || withLes.filter(d => d < UI.day).pop();
          const hasPlan = S.tkb.some(t => t.cls) || sheetRows().some(r => r.mine);
          return `<div class="panel empty-day"><div class="ed-t">${ic('book')}<div><b>${UI.day === today() ? 'Hôm nay' : thu(UI.day)} không có tiết theo lịch</b>
            <span>${hasPlan ? 'Dạy bù hoặc ngoài lịch thì ghi tay.' : 'Chưa có lịch dạy — nhập TKB để sổ tự xếp tiết mỗi ngày.'}</span></div></div>
            <div class="row gap-s">${near ? `<button type="button" class="btn sm primary" data-day="${near}">Xem ${thu(near)}, ${shortDate(near)}</button>` : ''}
            <button type="button" class="btn sm" id="hNew">${ic('plus')}Ghi tiết dạy</button>
            ${hasPlan ? '' : '<button type="button" class="btn sm ghost" data-go="tkb">Nhập TKB</button>'}</div></div>`;
        })()}</div>
      ${dayTodo.length > 1 ? `<div class="row" style="margin-top:12px"><button type="button" class="btn ghost sm" id="hOffDay">${ic('pause')}Nghỉ cả ngày (${dayTodo.length} tiết)</button></div>` : ''}
      ${catchUp.length ? `<section class="panel catchup"><div class="panel-h"><h2>Cần ghi bổ sung</h2><span class="grow"></span><span class="badge">${catchUp.length} tiết</span></div><div class="panel-b">
        ${[...new Set(catchUp.map(it => it.date))].map(d => `<div class="cu-day"><button type="button" class="cu-date" data-day="${d}" title="Mở ngày này">${thu(d)}, ${shortDate(d)}</button>
          <div class="cu-list">${catchUp.filter(it => it.date === d).map(it => `<button type="button" class="cu-it" data-ci="${CARDS.push(it) - 1}" data-act="write" title="Ghi tiết ${it.tiet} buổi ${it.buoi.toLowerCase()} lớp ${esc(it.cls)}">${clsBadge(it.cls, true)}<span>T${it.tiet}${it.buoi === 'Chiều' ? ' chiều' : ''}</span></button>`).join('')}</div></div>`).join('')}
      </div></section>` : ''}
    </div>
    <div class="stack home-side">
      ${backupCard()}
      <section class="panel"><div class="panel-h"><h2>Tuần này</h2></div><div class="panel-b">
        <div class="summary"><div><b>${real.filter(it => it.entry).length}<span class="faint" style="font-size:16px">/${real.length}</span></b><span>tiết đã ghi</span></div>
        <div><b style="color:${missing.length ? 'var(--amber)' : 'var(--green)'}">${missing.length}</b><span>chưa ghi</span></div>
        <div><b>${absences}</b><span>lượt vắng</span></div></div></div></section>
      ${(() => {
        const iss = reviewIssues(real.map(it => it.entry).filter(Boolean));
        if (!iss.length) return '';
        return `<section class="panel" id="reviewBox"><div class="panel-h"><h2>Nhận xét cần xem lại</h2><span class="grow"></span>${S.entries.some(e => e.auto) ? '<button type="button" class="btn sm" id="rvOk" title="Đã đọc các tiết ghi tự động, không cần sửa">Xác nhận đã xem</button> ' : ''}<span class="badge">${iss.length}</span></div><div class="panel-b mini">
          ${iss.slice(0, 5).map(x => `<div>${clsBadge(x.e.cls, true)}<div class="grow"><div class="t">${thu(x.e.date)} ${shortDate(x.e.date)} · tiết ${x.e.tiet}</div><div class="s">${esc(x.why.join(', '))}</div></div><button type="button" class="btn sm" data-ci="${CARDS.push({ date: x.e.date, cls: x.e.cls, entry: x.e }) - 1}">Sửa</button></div>`).join('')}
          ${iss.length > 5 ? `<div><span class="faint sm-t">Còn ${iss.length - 5} tiết nữa.</span></div>` : ''}</div></section>`;
      })()}
      <section class="panel"><div class="panel-h"><h2>Học sinh cần chú ý</h2></div><div class="panel-b mini">
        ${hot.length ? hot.slice(0, 6).map(o => `<div>${clsBadge(o.cls, true)}<div class="grow"><div class="t">${esc(o.name)}</div><div class="s">Vắng ${o.P + o.K} buổi (${o.P} P, ${o.K} K)</div></div><span class="tag bad">Báo GVCN</span></div>`).join('')
          : '<div><span class="faint sm-t">Chưa có học sinh vắng nhiều.</span></div>'}
      </div></section>
      <section class="panel"><div class="panel-h"><h2>Tiến độ chương trình</h2></div><div class="panel-b mini">
        ${prog.length ? prog.map(r => `<div>${clsBadge(r.cls, true)}<div class="grow"><div class="row gap-s" style="flex-wrap:nowrap"><div class="bar ${r.lag >= 2 ? 'lag' : ''}"><i style="width:${r.total ? Math.min(100, r.last / r.total * 100) : 0}%"></i></div><span class="s" style="min-width:48px;text-align:right">${r.last}${r.total ? '/' + r.total : ''}</span></div>
          ${r.lag >= 2 ? `<div class="s" style="color:var(--amber)">Chậm ${r.lag} tiết so với lớp cùng khối</div>` : ''}</div></div>`).join('')
          : '<div><span class="faint sm-t">Chưa có dữ liệu.</span></div>'}
      </div></section>
    </div>
  </div>`;
  $$('[data-day]', root).forEach(b => b.onclick = () => { UI.day = b.dataset.day; saveUI(); render(); });
  if ($('#hNew', root)) $('#hNew', root).onclick = () => $('#newEntry').click();
  if ($('#hAuto', root)) $('#hAuto', root).onclick = () => autoWrite(real);
  if ($('#rvOk', root)) $('#rvOk', root).onclick = () => { S.entries.forEach(e => { delete e.auto; }); save(); render(); toast('Đã xác nhận các tiết ghi tự động'); };
  paintSync();
  if ($('#syncNow', root)) $('#syncNow', root).onclick = () => syncAttendance(true);
  if (!attSync.auto) { attSync.auto = true; setTimeout(() => syncAttendance(false), 300); } // mở sổ lần đầu: tự cập nhật nếu bản đọc đã cũ
  if ($('#hHideSetup', root)) $('#hHideSetup', root).onclick = () => { UI.hideSetup = true; saveUI(); render(); toast('Đã ẩn — các bước vẫn ở Cài đặt, Học sinh, Thời khóa biểu'); };
  $$('[data-go]', root).forEach(b => b.onclick = () => go(b.dataset.go));
  wireLgd(root);
  const od = $('#hOffDay', root); if (od) od.onclick = () => offDay(UI.day, dayTodo);
  const bk = $('#hBackup', root); if (bk) bk.onclick = () => { downloadBackup(); render(); };
}

/* =========================================================
   SỔ ĐẦU BÀI THEO TUẦN
   ========================================================= */
function viewWeek(root) {
  const n = UI.week, dates = weekDates(n);
  const real = weekItems(n).filter(it => it.cls);
  const classes = [...new Set(real.map(it => it.cls))].sort(cmpClass);
  if (UI.weekCls && !classes.includes(UI.weekCls)) UI.weekCls = '';
  const shown = real.filter(it => !UI.weekCls || it.cls === UI.weekCls);
  const missing = real.filter(isMissing).length, offs = real.filter(it => it.entry && it.entry.off).length;
  const absences = real.reduce((a, it) => a + ((it.entry && it.entry.absent) || []).length, 0);

  root.innerHTML = `${phead('Sổ đầu bài', `${vnDate(dates[0])} – ${vnDate(dates[5])}`, weekNav(n))}
  <div class="panel" style="margin-bottom:22px"><div class="panel-b row">
    <div class="summary"><div><b>${real.filter(it => it.entry && !it.entry.off).length}</b><span>tiết đã dạy</span></div>
      <div><b style="color:${missing ? 'var(--amber)' : 'inherit'}">${missing}</b><span>chưa ghi</span></div>
      <div><b>${offs}</b><span>tiết nghỉ</span></div><div><b>${absences}</b><span>lượt vắng</span></div></div>
    <span class="grow"></span>
    <button type="button" class="btn" id="wPrint">${ic('printer')}Xem bản in</button>
  </div></div>
  ${classes.length > 1 ? `<div class="chips" style="margin-bottom:22px"><button type="button" class="chip ${UI.weekCls ? '' : 'on'}" data-wc="">Tất cả lớp</button>${classes.map(c => `<button type="button" class="chip ${UI.weekCls === c ? 'on' : ''}" data-wc="${esc(c)}">Lớp ${esc(c)}</button>`).join('')}</div>` : ''}
  <div id="wDays"></div>`;
  const days = [...new Set(shown.map(it => it.date))];
  $('#wDays', root).innerHTML = days.length ? days.map(d => `<section class="day-group"><h3><b>${thu(d)}</b>${vnDate(d)}</h3><div class="lessons">${shown.filter(it => it.date === d).map(it => lessonCard(it, { comment: true })).join('')}</div></section>`).join('')
    : `<div class="panel">${emptyBox('book', 'Tuần này chưa có tiết nào', '<div>Hãy nhập thời khóa biểu, hoặc bấm “Ghi tiết dạy”.</div>')}</div>`;
  bindWeekNav(root);
  $('#wPrint').onclick = () => go('report');
  $$('[data-wc]', root).forEach(b => b.onclick = () => { UI.weekCls = b.dataset.wc; saveUI(); render(); });
}

/* =========================================================
   KHUNG GHI TIẾT DẠY
   ========================================================= */
function openEntry(src) {
  const isNew = !src.id, { ho, sheet, guess, ...rest } = src; // ho: buổi gửi từ Điểm danh · sheet: tiết lấy từ sổ lớp, chưa rõ tiết TKB · guess: buổi/tiết đoán (guessSlot)
  const e = Object.assign({ id: uid(), date: today(), cls: '', prog: S.programs[0]?.id, buoi: 'Sáng', tiet: 1, ppct: '', lesson: '', absent: [], uu: '', hc: '', teacher: S.settings.teacher, note: '', off: false }, structuredClone(rest));
  if (isNew && e.cls) ensureClass(e.cls, ho && ho.school);
  if (isNew && e.cls && !e.off && !e.ppct) { const sg = suggestFor(e, ho, sheet); e.ppct = sg.ppct; e.lesson = e.lesson || sg.lesson; }
  const prefilled = !!src.cls && !sheet; // tiết từ sổ lớp (không có trong TKB): mở sẵn ô buổi/tiết để kiểm tra
  const form = $('#drawerForm');
  form.innerHTML = `
  <div class="dh"><span id="dBadge"></span><div class="grow"><h2>${isNew ? 'Ghi tiết dạy' : 'Sửa tiết dạy'}</h2><p id="dSub"></p></div>
    <button type="button" class="btn icon ghost" data-close aria-label="Đóng">${ic('x')}</button></div>
  <div class="db">
    <details class="sec more" id="slotBox" ${prefilled ? '' : 'open'}><summary>${ic('chev')}${prefilled ? 'Đổi ngày, lớp hoặc tiết' : 'Thông tin tiết dạy'}</summary>
      <p class="slot-hint ${guess && guess.by ? '' : 'is-warn'}" id="slotHint" ${sheet ? '' : 'hidden'}>${guess && guess.by ? esc(SLOT_BY[guess.by](guess)) + ' — kiểm tra lại.' : 'TKB chưa có lớp này hôm nay — chọn đúng buổi và tiết.'}</p>
      <div class="grid c2" style="margin-top:14px">
        <label class="field"><span>Ngày dạy</span><input class="inp" type="date" name="date" value="${e.date}"></label>
        <label class="field"><span>Lớp</span><input class="inp" type="text" name="cls" list="clsList" value="${esc(e.cls)}" placeholder="vd 3.3"></label>
        <label class="field"><span>Buổi</span><select class="inp" name="buoi">${BUOI.map(b => `<option ${b === e.buoi ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
        <label class="field"><span>Tiết theo TKB</span><input class="inp" type="number" name="tiet" min="1" max="10" value="${e.tiet}"></label>
        ${S.programs.length > 1 ? `<label class="field" style="grid-column:1/-1"><span>Chương trình</span><select class="inp" name="prog">${S.programs.map(p => `<option value="${esc(p.id)}" ${p.id === e.prog ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>` : `<input type="hidden" name="prog" value="${esc(e.prog)}">`}
      </div>
      <datalist id="clsList">${S.classes.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    </details>
    <div class="sec"><label class="switch"><input type="checkbox" name="off" ${e.off ? 'checked' : ''}><span><b style="font-weight:500">Tiết này không dạy</b><br><span class="faint sm-t">Nghỉ lễ, hoạt động chung… không tính vào tiến độ chương trình.</span></span></label>
      <div id="offBox" style="margin-top:14px">
        <div class="chips" id="offChips">${OFF_REASONS.map(r => `<button type="button" class="chip ${e.off && e.lesson === r ? 'on' : ''}">${esc(r)}</button>`).join('')}</div>
        <label class="field" style="margin-top:12px"><span>Lý do</span><input class="inp" type="text" name="offReason" value="${e.off ? esc(e.lesson) : ''}" placeholder="Chọn ở trên hoặc tự gõ"></label>
      </div>
    </div>
    <div id="teachBox">
      <div class="sec"><div class="sec-h"><h3>Bài dạy</h3></div>
        <div class="row lesson-row" style="align-items:flex-end;flex-wrap:nowrap">
          <div class="field"><span>Tiết PPCT</span><div class="step"><button type="button" data-st="-1" aria-label="Giảm">−</button><input type="number" name="ppct" min="0" value="${esc(e.ppct)}" aria-label="Tiết PPCT"><button type="button" data-st="1" aria-label="Tăng">+</button></div></div>
          <label class="field grow"><span>Tên bài dạy, nội dung công việc</span><input class="inp" type="text" name="lesson" list="lessonList" value="${e.off ? '' : esc(e.lesson)}"></label>
        </div>
        <datalist id="lessonList"></datalist>
        <div class="hintline" id="ppctHint"></div>
      </div>
      <div class="sec"><div class="sec-h"><h3>Học sinh vắng</h3><span class="grow"></span><span class="muted sm-t" id="absSum"></span></div>
        <div class="hintline" id="absSrc" style="margin:0 0 8px"></div>
        <div id="rosterBox"></div>
        <div class="row gap-s" style="margin-top:10px;flex-wrap:nowrap"><input class="inp" type="text" id="absIn" list="stuList" placeholder="Thêm tên học sinh vắng…"><button type="button" class="btn" id="absAdd">Thêm</button></div>
        <datalist id="stuList"></datalist>
        <div class="absent-sum" id="absExtra"></div>
      </div>
      <div class="sec"><div class="sec-h"><h3>Nhận xét</h3><span class="grow"></span><button type="button" class="btn sm" id="cmtNext" title="Đổi sang câu nhận xét khác theo bài này">Gợi ý khác</button></div>
        <div class="hintline" id="cmtSrc" style="margin:0 0 8px"></div>
        <label class="field"><span>Ưu điểm</span><textarea class="inp" name="uu" rows="2">${esc(e.uu)}</textarea></label>
        <div class="chips" id="uuChips" style="margin-top:8px"></div>
        <label class="field" style="margin-top:16px"><span>Hạn chế</span><textarea class="inp" name="hc" rows="2">${esc(e.hc)}</textarea></label>
        <div class="chips" id="hcChips" style="margin-top:8px"></div>
      </div>
    </div>
    <details class="sec more"><summary>${ic('chev')}Giáo viên dạy &amp; ghi chú</summary>
      <div class="grid c2" style="margin-top:14px">
        <label class="field"><span>Giáo viên dạy</span><input class="inp" type="text" name="teacher" value="${esc(e.teacher)}"></label>
        <label class="field"><span>Ghi chú</span><input class="inp" type="text" name="note" value="${esc(e.note)}"></label>
      </div></details>
  </div>
  <div class="df">${isNew ? '' : `<button type="button" class="btn danger" id="dDel">${ic('trash')}Xóa</button>`}
    <span class="grow faint sm-t"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> để lưu</span>
    <button type="button" class="btn" data-close>Hủy</button>
    <button type="button" class="btn primary lg" id="dSave">${ic('check')}Lưu tiết dạy</button></div>`;

  const F = n => form.querySelector(`[name=${n}]`);
  const cur = () => ({ cls: normClass(F('cls').value), prog: F('prog').value, date: F('date').value, buoi: F('buoi').value, tiet: +F('tiet').value || 1 });

  const header = () => {
    const c = cur();
    $('#dBadge').innerHTML = isClass(c.cls) ? clsBadge(c.cls) : '';
    $('#dSub').textContent = c.date ? `${thu(c.date)}, ${vnDate(c.date)} · Tiết ${c.tiet} buổi ${c.buoi.toLowerCase()}${S.programs.length > 1 ? ' · ' + progName(c.prog) : ''}` : '';
  };
  const drawAbsent = () => {
    const roster = S.students[cur().cls] || [];
    const st = n => (e.absent.find(a => a.name === n) || {}).type;
    $('#rosterBox').innerHTML = roster.length
      ? `<div class="roster">${roster.map((s, i) => { const t = st(s.name); return `<button type="button" class="stu ${t || ''}" data-n="${esc(s.name)}"><span class="no">${i + 1}</span><span>${esc(s.name)}</span>${t ? `<span class="st">${t}</span>` : ''}</button>`; }).join('')}</div>
         <div class="hintline">Bấm vào tên: 1 lần = vắng có phép (P) · 2 lần = không phép (K) · 3 lần = bỏ chọn.</div>`
      : '<div class="hintline" style="margin-top:0">Lớp này chưa có danh sách học sinh – nhập ở mục <b>Học sinh</b> để chọn nhanh, hoặc gõ tên bên dưới.</div>';
    $('#stuList').innerHTML = roster.map(s => `<option value="${esc(s.name)}">`).join('');
    const extra = e.absent.filter(a => !roster.some(s => s.name === a.name));
    $('#absExtra').innerHTML = extra.map(a => `<button type="button" class="stu ${a.type === 'K' ? 'K' : 'P'}" data-n="${esc(a.name)}"><span>${esc(a.name)}</span><span class="st">${a.type === 'K' ? 'K' : 'P'}</span></button>`).join('');
    const P = e.absent.filter(a => a.type !== 'K').length, K = e.absent.length - P;
    if (auto.uu && F('uu').value.trim() === auto.uu && F('hc').value.trim() === auto.hc) suggestCmt(false);
    $('#absSum').innerHTML = e.absent.length ? `<span class="tag warn">Vắng ${e.absent.length} · ${P} P, ${K} K</span>` : (roster.length ? `Đủ sĩ số ${roster.length}/${roster.length}` : '');
  };
  const refresh = () => {
    const c = cur(), list = ppctOf(c.prog, c.cls);
    $('#lessonList').innerHTML = list.map(r => `<option value="${esc(r.name)}">Tiết ${r.t}${r.topic ? ' · ' + esc(r.topic) : ''}</option>`).join('');
    const last = c.cls ? lastPPCT(c.prog, c.cls, isNew ? slotOrder(c) : slotOrder(e)) : 0;
    $('#ppctHint').textContent = !isClass(c.cls) ? '' : (last ? `Tiết trước của lớp ${c.cls}: tiết ${last} – ${lessonAt(c.prog, c.cls, last) || '…'}` : `Đây là tiết đầu tiên của lớp ${c.cls}.`)
      + (isNew && suggestFor(c, ho, sheet).fromSheet ? ' · Bài lấy theo sổ lớp.' : '') + (list.length ? '' : ' · Chưa có PPCT cho khối này.');
    header(); drawAbsent();
  };
  // Điểm danh 1 lần: lớp đã điểm danh ở trang Điểm danh (sổ lớp của Điều phối) → điền sẵn học sinh vắng.
  // Chỉ cho tiết mới, tới khi giáo viên tự bấm tên (touched) thì thôi không ghi đè.
  let touched = !isNew || e.absent.length > 0, fromSheet = false;
  const prefillAbsent = () => {
    const c = cur(), box = $('#absSrc');
    if (touched || !window.EduSoLop || !isClass(c.cls) || !c.date) return;
    let a = ho && ho.cls === c.cls && ho.date === c.date ? ho : null;
    if (!a) try { a = SRC.attendanceOn(soLop(), window.EduSoLop, { school: (S.srcSchool || {})[c.cls] || S.settings.school, cls: c.cls, date: parseD(c.date) }); } catch { a = null; }
    if (fromSheet && !a) { e.absent = []; fromSheet = false; box.textContent = ''; drawAbsent(); }
    if (!a) {
      const known = SRC.fromSoLop(soLop(), window.EduSoLop).some(x => x.key === c.cls && (SRC.sameSchool(x.school, S.srcSchool[c.cls]) || SRC.sameSchool(x.school, S.settings.school)));
      box.innerHTML = known ? 'Sổ lớp chưa có buổi ngày này. <a href="diem-danh.html">Điểm danh trước</a> thì danh sách vắng tự điền, hoặc bấm tên bên dưới.' : '';
      return;
    }
    const byLow = new Map((S.students[c.cls] || []).map(s => [s.name.toLocaleLowerCase('vi'), s.name]));
    e.absent = a.absent.map(n => ({ name: byLow.get(n.toLocaleLowerCase('vi')) || n, type: 'P' }));
    fromSheet = true;
    const at = new Date(a.at);
    box.textContent = `Lấy từ Điểm danh (cập nhật ${pad(at.getHours())}:${pad(at.getMinutes())} ${pad(at.getDate())}/${pad(at.getMonth() + 1)}): `
      + (a.absent.length ? `${a.absent.length} bạn vắng` : 'đủ sĩ số') + (a.bai.length ? ` · Sheet ghi “${a.bai.join(', ')}”` : '') + '. Bấm tên để sửa.';
    drawAbsent();
  };
  const cycle = name => {
    touched = true;
    const i = e.absent.findIndex(a => a.name === name);
    if (i < 0) e.absent.push({ name, type: 'P' });
    else if (e.absent[i].type !== 'K') e.absent[i].type = 'K';
    else e.absent.splice(i, 1);
    drawAbsent();
  };
  const addAbs = name => { name = name.trim(); if (name && !e.absent.some(a => a.name === name)) touched = true, e.absent.push({ name, type: 'P' }); drawAbsent(); };
  $('#rosterBox').onclick = ev => { const b = ev.target.closest('[data-n]'); if (b) cycle(b.dataset.n); };
  $('#absExtra').onclick = ev => { const b = ev.target.closest('[data-n]'); if (b) cycle(b.dataset.n); };
  $('#absAdd').onclick = () => { addAbs($('#absIn').value); $('#absIn').value = ''; };
  $('#absIn').addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.ctrlKey) { ev.preventDefault(); $('#absAdd').click(); } });

  const chipBox = (sel, field, items) => {
    const box = $(sel);
    const draw = all => {
      box.innerHTML = (all ? items : items.slice(0, 6)).map(t => `<button type="button" class="chip">${esc(t)}</button>`).join('')
        + (field === 'hc' ? '<button type="button" class="chip" data-abs="1">+ HS vắng cần bổ sung bài</button>' : '')
        + (!all && items.length > 6 ? `<button type="button" class="chip" data-more="1" style="border-style:dashed">Thêm ${items.length - 6} gợi ý…</button>` : '');
    };
    draw(false);
    box.onclick = ev => {
      const c = ev.target.closest('.chip'); if (!c) return;
      if (c.dataset.more) return draw(true);
      const ta = F(field);
      const add = c.dataset.abs ? `${e.absent.length} HS vắng cần bổ sung bài.` : c.textContent;
      ta.value = ta.value.trim() ? ta.value.trim().replace(/\.?$/, '; ') + add.charAt(0).toLowerCase() + add.slice(1) : add;
    };
  };
  chipBox('#uuChips', 'uu', phraseFreq('uu', DEFAULT_UU));
  chipBox('#hcChips', 'hc', phraseFreq('hc', DEFAULT_HC));

  // Nhận xét gợi ý theo bài (ngân hàng nhận xét IC3 + "Kiến thức cần đạt" đã lưu trên máy) — cùng cách "Điền bảng tuần".
  // Chỉ điền vào ô còn trống hoặc ô đang là câu gợi ý trước đó; thầy/cô đã gõ thì không ghi đè. Không gọi mạng.
  let turn = 0, auto = { uu: '', hc: '' };
  const suggestCmt = force => {
    const c = cur(), lesson = F('lesson').value.trim();
    if (!window.SDB_COMMENT_BANK || !isClass(c.cls) || !lesson || F('off').checked) { $('#cmtSrc').textContent = ''; $('#cmtNext').hidden = true; return; }
    $('#cmtNext').hidden = false;
    const r = autoComment({ cls: c.cls, date: c.date, tiet: c.tiet, lesson, ppct: F('ppct').value }, e.absent.length, (S.students[c.cls] || []).length, turn);
    let used = false;
    for (const f of ['uu', 'hc']) {
      const box = F(f), mine = box.value.trim() && box.value.trim() !== auto[f];
      if (!mine || force) { box.value = r[f]; used = true; }
      auto[f] = r[f];
    }
    $('#cmtSrc').textContent = used ? `Gợi ý theo bài${goalOf({ cls: c.cls, lesson, ppct: F('ppct').value }) ? ' (Kiến thức cần đạt của bài)' : ''} — sửa lại cho đúng lớp mình.` : '';
  };
  $('#cmtNext').onclick = () => { turn++; suggestCmt(true); };
  F('lesson').addEventListener('change', () => suggestCmt(false));

  const setPPCT = n => { F('ppct').value = n; const name = lessonAt(F('prog').value, cur().cls, n); if (name) F('lesson').value = name; };
  const applySuggest = () => { const sg = suggestFor(cur(), ho, sheet); F('ppct').value = sg.ppct; if (sg.lesson) F('lesson').value = sg.lesson; };
  $$('[data-st]', form).forEach(b => b.onclick = () => setPPCT(Math.max(0, (+F('ppct').value || 0) + +b.dataset.st)));
  F('ppct').addEventListener('input', () => setPPCT(F('ppct').value));
  F('lesson').addEventListener('change', () => { const r = ppctOf(F('prog').value, cur().cls).find(r => r.name === F('lesson').value); if (r) F('ppct').value = r.t; });
  ['buoi', 'tiet'].forEach(n => F(n).addEventListener('change', () => { $('#slotHint').hidden = true; })); // đã tự chọn → bỏ dòng "đoán"
  const onSlot = () => { if (isNew && isClass(cur().cls)) { ensureClass(cur().cls); applySuggest(); } refresh(); prefillAbsent(); suggestCmt(false); };
  ['cls', 'prog', 'date', 'buoi', 'tiet'].forEach(n => F(n).addEventListener('change', onSlot));
  const toggleOff = () => { const off = F('off').checked; $('#offBox').classList.toggle('hide', !off); $('#teachBox').classList.toggle('hide', off); };
  F('off').addEventListener('change', toggleOff);
  $('#offChips').onclick = ev => { const c = ev.target.closest('.chip'); if (c) { F('offReason').value = c.textContent; $$('.chip', $('#offChips')).forEach(x => x.classList.toggle('on', x === c)); } };
  toggleOff(); refresh(); prefillAbsent();
  if (isNew && !e.uu && !e.hc) suggestCmt(false); else $('#cmtNext').hidden = !window.SDB_COMMENT_BANK; // sửa tiết cũ: chỉ đổi khi bấm "Gợi ý khác"

  const doSave = async () => {
    const c = cur(), off = F('off').checked;
    if (!c.date || !isClass(c.cls)) { $('#slotBox').open = true; F(c.date ? 'cls' : 'date').focus(); return toast('Cần nhập ngày và lớp (vd 3.3)'); }
    const lesson = off ? (F('offReason').value.trim() || 'Nghỉ') : F('lesson').value.trim();
    if (!lesson) { F('lesson').focus(); return toast('Cần nhập tên bài dạy'); }
    if ($('#absIn').value.trim()) addAbs($('#absIn').value);
    const dup = S.entries.find(x => x.id !== e.id && x.date === c.date && x.cls === c.cls && x.buoi === c.buoi && +x.tiet === c.tiet);
    if (dup && !await ask({ title: 'Tiết này đã được ghi', body: `Lớp ${esc(c.cls)} đã có tiết ${c.tiet} buổi ${c.buoi.toLowerCase()} ngày ${vnDate(c.date)} (“${esc(dup.lesson)}”). Vẫn lưu thêm một tiết?`, ok: 'Vẫn lưu' })) return;
    Object.assign(e, c, {
      off, auto: false, ppct: off ? '' : F('ppct').value, lesson, absent: off ? [] : e.absent,
      uu: off ? '' : F('uu').value.trim(), hc: off ? '' : F('hc').value.trim(), teacher: F('teacher').value.trim(), note: F('note').value.trim(),
    });
    S = load() || S; fixBook(); // tab khác có thể vừa ghi lúc khung này đang mở
    if (!S.classes.includes(c.cls)) S.classes.push(c.cls), S.classes.sort(cmpClass);
    const i = S.entries.findIndex(x => x.id === e.id);
    i >= 0 ? (S.entries[i] = e) : S.entries.push(e);
    save(); $('#drawer').close(); VUA_GHI.add(e.id); render(); VUA_GHI.clear();
    // Lớp 2 tiết/buổi: mở tiếp tiết còn lại của buổi, giữ danh sách vắng Điểm danh gửi sang
    const next = off ? null : weekItems(weekOf(c.date)).find(it => it.cls === c.cls && it.date === c.date && !it.entry);
    toast(off ? `Đã đánh dấu nghỉ – lớp ${c.cls}` : `Đã lưu tiết dạy lớp ${c.cls}`,
      next ? { label: 'Ghi tiết tiếp', fn: () => openEntry({ date: next.date, cls: next.cls, buoi: next.buoi, tiet: next.tiet, prog: next.prog, sheet: next.sheet, guess: next.guess, ho }) } : undefined);
  };
  $('#dSave').onclick = doSave;
  form.onkeydown = ev => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); doSave(); } };
  if (!isNew) $('#dDel').onclick = async () => {
    if (!await ask({ title: 'Xóa tiết dạy?', body: `Tiết “${esc(e.lesson)}” của lớp ${esc(e.cls)} sẽ bị xóa khỏi sổ.`, ok: 'Xóa', danger: true })) return;
    const idx = S.entries.findIndex(x => x.id === e.id), old = S.entries[idx];
    S.entries.splice(idx, 1); save(); $('#drawer').close(); render();
    toast('Đã xóa tiết dạy', { label: 'Hoàn tác', fn: () => { S.entries.splice(idx, 0, old); save(); render(); } });
  };
  $('#drawer').showModal();
  $('.db', form).scrollTop = 0;
  if (!prefilled) F('cls').focus();
}

/* =========================================================
   THỜI KHÓA BIỂU
   ========================================================= */
function viewTKB(root) {
  const days = S.settings.days, P = S.settings.periods, def = S.programs[0]?.id;
  const cellText = (dow, buoi, tiet) => {
    const s = S.tkb.find(x => x.dow === dow && x.buoi === buoi && +x.tiet === tiet);
    return s ? (s.label || `${s.cls}${s.prog !== def ? ' ' + s.prog : ''}`) : '';
  };
  const cellCls = v => { const m = v.trim().match(/^(\S+)/); return !v.trim() ? '' : m && isClass(m[1]) ? gcls(normClass(m[1])) : 'lbl'; };
  let rows = '';
  for (const buoi of BUOI) {
    if (!P[buoi]) continue;
    rows += `<tr class="bh"><td colspan="${days.length + 1}">Buổi ${buoi.toLowerCase()}</td></tr>`;
    for (let t = 1; t <= P[buoi]; t++) rows += `<tr><th class="r">Tiết ${t}</th>${days.map(d => { const v = cellText(d, buoi, t); return `<td><input class="${cellCls(v)}" data-d="${d}" data-b="${buoi}" data-t="${t}" value="${esc(v)}" aria-label="${DOW[d - 1]} tiết ${t} buổi ${buoi.toLowerCase()}"></td>`; }).join('')}</tr>`;
  }
  const count = S.tkb.filter(s => s.cls).length;
  root.innerHTML = `${phead('Thời khóa biểu', `${esc(S.settings.teacher)} · ${count} tiết mỗi tuần`, `<span class="tag warn hide" id="tDirty">Chưa lưu</span><button type="button" class="btn" id="tSchool">${ic('link')}Lấy TKB của trường</button><button type="button" class="btn primary" id="tSave">${ic('check')}Lưu thời khóa biểu</button>`)}
  ${lgdStrip()}
  <div class="panel"><div class="panel-b tw"><table class="tkb"><thead><tr><th></th>${days.map(d => `<th>${DOW[d - 1]}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>
  <div class="panel" style="margin-top:16px"><div class="panel-b sm-t" style="line-height:1.8">
    <label class="row gap-s" for="tFrom" style="flex-wrap:wrap"><b>TKB này áp dụng từ tuần</b><input class="inp" id="tFrom" type="number" min="1" max="60" value="${tkbFrom()}" style="width:5.5em"><span class="muted">Đổi sang TKB mới giữa năm thì nhập tuần bắt đầu dùng: các tuần trước đó vẫn theo TKB cũ nên tiết đã dạy không bị tính thiếu.</span></label>
    ${(S.tkbOld || []).length ? `<div class="muted" style="margin-top:6px">TKB cũ được giữ: ${(S.tkbOld || []).map(v => `tuần ${v.from}${v.to > v.from ? '–' + v.to : ''} (${v.tkb.filter(t => t.cls).length} tiết)`).join(' · ')}.</div>` : ''}
  </div></div>
  <div class="panel" style="margin-top:16px"><div class="panel-b muted sm-t" style="line-height:1.8">
    Gõ tên lớp vào ô, ví dụ <b>4.6</b> hoặc <b>4A6</b>. Ô có chữ khác (như <b>Chào cờ</b>) chỉ để hiển thị.
    ${S.programs.length > 1 ? `<br>Lớp học chương trình khác thì thêm mã sau tên lớp, ví dụ <b>3.2 ${esc(S.programs[1].id)}</b>. Mã: ${S.programs.map((p, i) => `<b>${esc(p.id)}</b> = ${esc(p.name)}${i === 0 ? ' (mặc định)' : ''}`).join(' · ')}` : ''}
  </div></div>`;
  root.oninput = ev => { if (ev.target.matches('.tkb input, #tFrom')) { if (ev.target.matches('.tkb input')) ev.target.className = cellCls(ev.target.value); $('#tDirty').classList.remove('hide'); } };
  $('#tSchool').onclick = () => openSchoolTkb();
  wireLgd(root);
  $('#tSave').onclick = async () => {
    const out = [], bad = [];
    for (const inp of $$('.tkb input')) {
      const v = inp.value.trim(); if (!v) continue;
      const base = { dow: +inp.dataset.d, buoi: inp.dataset.b, tiet: +inp.dataset.t };
      const m = v.match(/^(\S+)(?:\s+(.+))?$/);
      if (m && isClass(m[1])) {
        let prog = def;
        if (m[2]) { const p = S.programs.find(p => p.id.toLowerCase() === m[2].toLowerCase() || p.name.toLowerCase() === m[2].toLowerCase()); if (p) prog = p.id; else bad.push(v); }
        out.push({ ...base, cls: normClass(m[1]), prog });
        if (!S.classes.includes(normClass(m[1]))) S.classes.push(normClass(m[1]));
      } else out.push({ ...base, label: v });
    }
    if (bad.length && !await ask({ title: 'Không nhận ra mã chương trình', body: `Các ô ${bad.map(esc).join(', ')} sẽ dùng chương trình mặc định “${esc(progName(def))}”.`, ok: 'Tiếp tục lưu' })) return;
    S.classes.sort(cmpClass); setTkb(out, $('#tFrom').value); save(); render(); toast(tkbFrom() > 1 ? `Đã lưu thời khóa biểu, áp dụng từ tuần ${tkbFrom()}` : 'Đã lưu thời khóa biểu');
  };
}

/* =========================================================
   HỌC SINH
   ========================================================= */
function viewClasses(root) {
  if (!UI.cls || !S.classes.includes(UI.cls)) UI.cls = S.classes.find(c => (S.students[c] || []).length) || S.classes[0] || null;
  const cls = UI.cls, roster = S.students[cls] || [];
  root.innerHTML = `${phead('Học sinh', 'Danh sách lớp và theo dõi chuyên cần', `<button type="button" class="btn" id="cAdd">${ic('plus')}Thêm lớp</button><button type="button" class="btn" id="cImport">${ic('upload')}Nhập từ Excel</button><button type="button" class="btn primary" id="cSrc">${ic('link')}Lấy từ dữ liệu trường</button>`)}
  <div class="cls-tiles" style="margin-bottom:22px">${S.classes.map(c => { const n = (S.students[c] || []).length; return `<button type="button" class="cls-tile ${c === cls ? 'on' : ''}" data-c="${esc(c)}">${clsBadge(c, true)}<span>${n ? n + ' HS' : '<span class="faint">trống</span>'}</span></button>`; }).join('')}</div>
  ${cls ? `<div class="panel"><div class="panel-h">${clsBadge(cls)}<div><h2>Lớp ${esc(cls)}</h2><div class="faint sm-t">Sĩ số ${roster.length}</div></div><span class="grow"></span>
    ${roster.length > 10 ? '<input class="inp" type="search" id="cSearch" placeholder="Tìm học sinh…" style="max-width:220px">' : ''}
    <button type="button" class="btn" id="cPaste">${ic('clip')}Dán danh sách</button><button type="button" class="btn icon ghost danger" id="cDel" aria-label="Xóa lớp" title="Xóa lớp">${ic('trash')}</button></div>
    ${roster.length ? `<div class="tw"><table class="t"><thead><tr><th class="n">STT</th><th>Họ và tên</th><th>Ngày sinh</th><th class="n">Vắng P</th><th class="n">Vắng K</th><th></th></tr></thead><tbody id="cRows">
      ${roster.map((s, i) => { const a = absentCount(cls, s.name); return `<tr data-name="${esc(s.name.toLowerCase())}"><td class="n faint">${i + 1}</td><td><b style="font-weight:500">${esc(s.name)}</b></td><td class="muted">${esc(s.dob)}</td><td class="n">${a.P || '<span class="faint">–</span>'}</td><td class="n">${a.K || '<span class="faint">–</span>'}</td><td>${a.n >= S.settings.absentAlert ? '<span class="tag bad">Vắng nhiều</span>' : ''}</td></tr>`; }).join('')}
    </tbody></table></div>` : emptyBox('users', 'Lớp chưa có danh sách học sinh', '<div>Bấm “Lấy từ dữ liệu trường”, “Nhập từ Excel” (file FORM QUẢN LÝ LỚP) hoặc “Dán danh sách”.</div>')}</div>`
    : `<div class="panel">${emptyBox('users', 'Chưa có lớp nào', '<div>Bấm “Lấy từ dữ liệu trường” để lấy lớp và học sinh đã có trên web.</div>')}</div>`}`;

  $$('[data-c]', root).forEach(b => b.onclick = () => { UI.cls = b.dataset.c; saveUI(); render(); });
  $('#cImport').onclick = () => pickFile('.xlsx,.xls', importRoster);
  $('#cSrc').onclick = openSourcePicker;
  $('#cAdd').onclick = () => {
    modal('Thêm lớp', '<label class="field"><span>Tên lớp</span><input class="inp" id="nc" placeholder="vd 3.1 hoặc 3A1"></label>',
      '<button type="button" class="btn" data-close>Hủy</button><button type="button" class="btn primary" id="ncOk">Thêm lớp</button>');
    $('#nc').focus();
    const ok = () => { const c = normClass($('#nc').value); if (!isClass(c)) return toast('Tên lớp dạng 3.1 hoặc 3A1'); if (!S.classes.includes(c)) S.classes.push(c), S.classes.sort(cmpClass); UI.cls = c; save(); $('#modal').close(); render(); };
    $('#ncOk').onclick = ok; $('#nc').onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } };
  };
  if (!cls) return;
  const sr = $('#cSearch'); if (sr) sr.oninput = () => { const q = sr.value.trim().toLowerCase(); $$('#cRows tr').forEach(tr => tr.classList.toggle('hide', !!q && !tr.dataset.name.includes(q))); };
  $('#cDel').onclick = async () => {
    if (!await ask({ title: `Xóa lớp ${cls}?`, body: 'Danh sách học sinh của lớp sẽ bị xóa. Các tiết đã ghi trong sổ vẫn được giữ nguyên.', ok: 'Xóa lớp', danger: true })) return;
    S.classes = S.classes.filter(c => c !== cls); delete S.students[cls]; save(); render();
  };
  $('#cPaste').onclick = () => {
    modal(`Dán danh sách lớp ${cls}`, `<p style="margin-top:0">Mỗi dòng một học sinh. Dán thẳng từ Excel 3 cột <b>Mã HS · Họ tên · Ngày sinh</b>, hoặc chỉ cột Họ tên.</p><textarea class="inp" id="pasteTA" rows="14">${esc(roster.map(s => [s.code, s.name, s.dob].join('\t')).join('\n'))}</textarea>`,
      '<button type="button" class="btn" data-close>Hủy</button><button type="button" class="btn primary" id="pOk">Lưu danh sách</button>', true);
    $('#pOk').onclick = () => {
      S.students[cls] = $('#pasteTA').value.split('\n').map(l => l.split('\t').map(x => x.trim())).filter(c => c.some(Boolean))
        .map(c => c.length >= 2 ? { code: c[0], name: c[1], dob: c[2] || '' } : { code: '', name: c[0], dob: '' });
      save(); $('#modal').close(); render(); toast(`Đã lưu ${S.students[cls].length} học sinh`);
    };
  };
}

/* ---------- đọc Excel ---------- */
function pickFile(accept, handler) {
  const fp = $('#filePick'); fp.accept = accept; fp.value = '';
  fp.onchange = () => { const f = fp.files[0]; if (f) handler(f); };
  fp.click();
}
async function readWB(file) {
  if (!window.XLSX) { toast('Chưa tải được thư viện Excel – kiểm tra kết nối mạng'); throw new Error('no xlsx'); }
  return XLSX.read(await file.arrayBuffer(), { type: 'array' });
}
const cellV = (ws, r, c) => { const x = ws[XLSX.utils.encode_cell({ r, c })]; return !x ? undefined : typeof x.v === 'string' ? x.v.normalize('NFC') : x.v; };
const serialToISO = v => { const d = XLSX.SSF.parse_date_code(v); return d ? `${d.y}-${pad(d.m)}-${pad(d.d)}` : ''; };
const strToISO = s => { const m = String(s).match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); return m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : ''; };

async function importRoster(file) {
  const wb = await readWB(file); let nCls = 0, nStu = 0;
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name]; if (!ws['!ref']) continue;
    const R = XLSX.utils.decode_range(ws['!ref']);
    let hr = -1, cName = -1, cCode = -1, cDob = -1;
    for (let r = R.s.r; r <= Math.min(R.e.r, 30) && hr < 0; r++) for (let c = R.s.c; c <= Math.min(R.e.c, 15); c++) {
      const v = String(cellV(ws, r, c) ?? '').toUpperCase().replace(/\s+/g, ' ').trim();
      if (/^HỌ (&|VÀ) TÊN|^HỌ TÊN/.test(v)) { hr = r; cName = c; }
    }
    if (hr < 0) continue;
    for (let c = R.s.c; c <= Math.min(R.e.c, 15); c++) {
      const v = String(cellV(ws, hr, c) ?? '').toUpperCase();
      if (/MÃ/.test(v)) cCode = c; if (/NGÀY SINH/.test(v)) cDob = c;
    }
    let cls = normClass(name);
    if (!isClass(cls)) for (let r = 0; r < hr; r++) for (let c = 0; c < 6; c++) if (/^LỚP/i.test(String(cellV(ws, r, c) ?? ''))) { const n = normClass(String(cellV(ws, r, c + 1) ?? '')); if (isClass(n)) cls = n; }
    if (!isClass(cls)) continue;
    const list = [];
    for (let r = hr + 1; r <= R.e.r; r++) {
      const nm = cellV(ws, r, cName); if (typeof nm !== 'string') continue;
      const name2 = nm.replace(/\s+/g, ' ').trim(), code = cCode >= 0 ? String(cellV(ws, r, cCode) ?? '').trim() : '';
      const dobV = cDob >= 0 ? cellV(ws, r, cDob) : '';
      const dob = typeof dobV === 'number' && dobV > 3000 ? vnDate(serialToISO(dobV)) : (typeof dobV === 'string' ? dobV : '');
      if (name2.split(' ').length < 2 || name2 === name2.toUpperCase()) continue;
      if (!/\d/.test(code) && !dob) continue;
      list.push({ code, name: name2, dob });
    }
    if (!list.length) continue;
    S.students[cls] = list; nCls++; nStu += list.length;
    if (!S.classes.includes(cls)) S.classes.push(cls);
  }
  S.classes.sort(cmpClass); save(); render();
  toast(nCls ? `Đã nhập ${nStu} học sinh của ${nCls} lớp` : 'Không tìm thấy sheet danh sách lớp phù hợp');
}

/* =========================================================
   CHƯƠNG TRÌNH (PPCT)
   ========================================================= */
function viewPPCT(root) {
  if (!S.programs.some(p => p.id === UI.ppctProg)) UI.ppctProg = S.programs[0]?.id;
  const grades = [...new Set(S.classes.map(gradeOf).concat(Object.keys(S.ppct).filter(k => k.startsWith(UI.ppctProg + '|')).map(k => +k.split('|')[1])))].filter(Boolean).sort((a, b) => a - b);
  if (!grades.includes(+UI.ppctGrade)) UI.ppctGrade = grades[0] || 3;
  const key = `${UI.ppctProg}|${UI.ppctGrade}`;
  const list = (S.ppct[key] || []).slice().sort((a, b) => a.t - b.t);
  const cog = S.classes.filter(c => gradeOf(c) === +UI.ppctGrade);
  const lasts = Object.fromEntries(cog.map(c => [c, lastPPCT(UI.ppctProg, c)]));

  let topic = null, body = '';
  for (const r of list) {
    if (r.topic && r.topic !== topic) { topic = r.topic; body += `<tr class="topic"><td colspan="3">${esc(topic)}</td></tr>`; }
    body += `<tr><td class="n"><b>${r.t}</b></td><td>${esc(r.name)}</td><td><div class="row gap-s">${cog.filter(c => lasts[c] >= r.t).map(c => clsBadge(c, true)).join('')}</div></td></tr>`;
  }
  root.innerHTML = `${phead('Chương trình', 'Phân phối chương trình và tiến độ từng lớp', `<button type="button" class="btn" id="pPaste">${ic('clip')}Dán PPCT</button><button type="button" class="btn primary" id="pImport">${ic('upload')}Nhập từ Excel</button>`)}
  <div class="row" style="margin-bottom:20px">
    ${S.programs.length > 1 ? `<div class="seg">${S.programs.map(p => `<button type="button" data-pp="${esc(p.id)}" class="${p.id === UI.ppctProg ? 'on' : ''}">${esc(p.name)}</button>`).join('')}</div>` : ''}
    <div class="seg">${grades.map(g => `<button type="button" data-pg="${g}" class="${g === +UI.ppctGrade ? 'on' : ''}">Khối ${g}</button>`).join('')}</div>
    <button type="button" class="btn sm ghost" id="pNewG">${ic('plus')}Khối khác</button>
  </div>
  ${cog.length ? `<div class="panel" style="margin-bottom:16px"><div class="panel-b row">${cog.map(c => `<div class="row gap-s">${clsBadge(c, true)}<span class="sm-t">${lasts[c] ? `đã dạy đến tiết ${lasts[c]}` : '<span class="faint">chưa dạy</span>'}</span></div>`).join('')}</div></div>` : ''}
  <div class="panel"><div class="panel-h"><h2>${esc(progName(UI.ppctProg))} · Khối ${UI.ppctGrade}</h2><span class="grow"></span><span class="faint sm-t">${list.length} tiết</span></div>
    ${list.length ? `<div class="tw"><table class="t"><thead><tr><th class="n" style="width:70px">Tiết</th><th>Tên bài học</th><th style="width:34%">Lớp đã dạy</th></tr></thead><tbody>${body}</tbody></table></div>`
      : emptyBox('list', 'Chưa có phân phối chương trình', '<div>Nhập từ Excel (sheet BÁO GIẢNG) hoặc dán từ bảng tính.</div>')}</div>`;

  $$('[data-pp]', root).forEach(b => b.onclick = () => { UI.ppctProg = b.dataset.pp; saveUI(); render(); });
  $$('[data-pg]', root).forEach(b => b.onclick = () => { UI.ppctGrade = +b.dataset.pg; saveUI(); render(); });
  $('#pNewG').onclick = () => {
    modal('Thêm khối', '<label class="field"><span>Khối lớp</span><input class="inp" type="number" id="ng" min="1" max="12" placeholder="vd 6"></label>',
      '<button type="button" class="btn" data-close>Hủy</button><button type="button" class="btn primary" id="ngOk">Thêm</button>');
    $('#ng').focus();
    $('#ngOk').onclick = () => { const g = +$('#ng').value; if (!g) return; UI.ppctGrade = g; S.ppct[`${UI.ppctProg}|${g}`] ||= []; save(); saveUI(); $('#modal').close(); render(); };
  };
  $('#pImport').onclick = () => pickFile('.xlsx,.xls', f => importPPCT(f, key));
  $('#pPaste').onclick = () => {
    modal(`PPCT ${progName(UI.ppctProg)} – khối ${UI.ppctGrade}`, `<p style="margin-top:0">Mỗi dòng: <b>Tiết</b> ⇥ <b>Chủ đề</b> ⇥ <b>Tên bài</b> (dán thẳng từ Excel), hoặc chỉ <b>Tiết</b> ⇥ <b>Tên bài</b>. Tiết dạng “23-24” hoặc “9+10” sẽ được tách thành từng tiết.</p>
      <textarea class="inp" id="pTA" rows="16">${esc(list.map(r => [r.t, r.topic, r.name].join('\t')).join('\n'))}</textarea>`,
      '<button type="button" class="btn" data-close>Hủy</button><button type="button" class="btn primary" id="pOk">Lưu PPCT</button>', true);
    $('#pOk').onclick = () => {
      const out = []; let tp0 = '';
      for (const line of $('#pTA').value.split('\n')) {
        const c = line.split('\t').map(x => x.trim()); if (!c[0]) continue;
        const [t, tp, nm] = c.length >= 3 ? c : [c[0], '', c[1] || ''];
        if (tp) tp0 = tp;
        for (const n of expandTiet(t)) out.push({ t: n, topic: tp0, name: nm });
      }
      S.ppct[key] = out; save(); $('#modal').close(); render(); toast(`Đã lưu ${out.length} tiết`);
    };
  };
}
function expandTiet(t) {
  // Excel hay tự đổi “9-10” thành ngày 09/10 → đọc lại thành khoảng tiết
  if (typeof t === 'number' && t > 1000 && window.XLSX) { const d = XLSX.SSF.parse_date_code(t); t = `${d.d}-${d.m}`; }
  const m = String(t).trim().match(/^(\d+)\s*[-+]\s*(\d+)$/);
  if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; }
  return /^\d+$/.test(String(t).trim()) ? [+t] : [];
}
async function importPPCT(file, key) {
  const wb = await readWB(file);
  const name = wb.SheetNames.find(n => /BÁO GIẢNG|PPCT|PHÂN PHỐI/i.test(n)) || wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' });
  const hi = rows.findIndex(r => r.some(v => /TÊN BÀI/i.test(String(v))));
  if (hi < 0) return toast('Không thấy cột “Tên bài học” trong sheet ' + name);
  const H = rows[hi].map(v => String(v).toUpperCase());
  const cT = H.findIndex(v => /^TIẾT/.test(v.trim())), cN = H.findIndex(v => /TÊN BÀI/.test(v)), cTp = H.findIndex(v => /CHỦ ĐỀ/.test(v));
  const out = []; let topic = '';
  for (const r of rows.slice(hi + 1)) {
    if (cTp >= 0 && String(r[cTp]).trim()) topic = String(r[cTp]).trim();
    const nm = String(r[cN] ?? '').replace(/\s+/g, ' ').trim(); if (!nm) continue;
    for (const n of expandTiet(r[cT])) out.push({ t: n, topic, name: nm });
  }
  if (!out.length) return toast('Không đọc được tiết nào');
  S.ppct[key] = out; save(); render(); toast(`Đã nhập ${out.length} tiết từ sheet “${name}”`);
}

/* =========================================================
   IN & XUẤT FILE
   ========================================================= */
function weekSummary(entries) {
  let P = 0, K = 0;
  for (const e of entries) for (const a of e.absent || []) a.type === 'K' ? K++ : P++;
  return { P, K, n: P + K };
}
function printHTML(n) {
  const st = S.settings, d = weekDates(n);
  const inWeek = S.entries.filter(e => e.date >= d[0] && e.date <= d[5]);
  const sum = weekSummary(inWeek);
  const sections = S.programs.map((p, i) => {
    const rows = inWeek.filter(e => e.prog === p.id).sort((a, b) => cmpClass(a.cls, b.cls) || bySlot(a, b));
    if (!rows.length && i > 0) return '';
    return `<div class="sec2">${i + 1}. ${esc(p.name)}</div>
    <table class="form"><thead>
      <tr><th rowspan="2" style="width:9%">Thứ, ngày</th><th rowspan="2" style="width:5%">Lớp dạy</th><th rowspan="2" style="width:6%">Tiết dạy theo TKB</th><th rowspan="2" style="width:5%">Tiết dạy theo PPCT</th><th rowspan="2" style="width:20%">Tên bài dạy, nội dung công việc</th><th colspan="2">Học sinh vắng</th><th rowspan="2" style="width:24%">Nhận xét (Ưu điểm, hạn chế) và đánh giá</th><th rowspan="2" style="width:10%">Giáo viên dạy ký tên (ký, ghi rõ họ và tên)</th><th rowspan="2" style="width:6%">Ghi chú</th></tr>
      <tr><th style="width:4%">Số lượng</th><th style="width:11%">Tên</th></tr></thead><tbody>
      ${rows.length ? rows.map(e => `<tr><td>${thu(e.date)}\n${vnDate(e.date)}</td><td style="text-align:center">${esc(e.cls)}</td><td style="text-align:center">${e.tiet} (${e.buoi})</td><td style="text-align:center">${e.off ? '' : esc(e.ppct)}</td><td>${esc(e.lesson)}</td><td style="text-align:center">${(e.absent || []).length}</td><td>${esc(absentText(e))}</td><td>${esc(commentText(e))}</td><td>${esc(e.teacher)}</td><td>${esc(e.note)}</td></tr>`).join('')
        : '<tr><td colspan="10" style="text-align:center;height:28px">Không có tiết dạy</td></tr>'}
    </tbody></table>`;
  }).join('');
  return `<table class="hdr"><tr><td style="width:40%">${esc(st.ubnd)}<br>${esc(st.school)}<br>———</td><td></td><td style="width:45%">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br><u>Độc lập - Tự do - Hạnh phúc</u></td></tr></table>
  <div class="ttl">${esc(st.reportTitle)}<br>NĂM HỌC ${esc(st.year)}</div>
  <div style="text-align:center;margin:4px 0 8px;font-style:italic">Tuần: ${pad(n)} &nbsp; Từ ngày ${vnDate(d[0])} đến ngày ${vnDate(lastDay(d))}</div>
  ${sections}
  <div class="sec2">TỔNG KẾT TUẦN</div>
  <div>- Số tiết đã dạy: ${inWeek.filter(e => !e.off).length}${inWeek.some(e => e.off) ? `; tiết nghỉ: ${inWeek.filter(e => e.off).length}` : ''}.</div>
  <div>- Vắng: ${sum.n} trong đó: ${sum.P} P; ${sum.K} K.</div>
  <table class="sig"><tr><td>GVBM</td><td>TỔ TRƯỞNG</td><td>PHÓ HIỆU TRƯỞNG</td></tr>
  <tr><td style="height:70px"></td><td></td><td></td></tr>
  <tr><td>${esc(st.teacher)}</td><td>${esc(st.toTruong)}</td><td>${esc(st.pht)}</td></tr></table>`;
}
function viewReport(root) {
  const byCls = {};
  for (const e of S.entries) {
    const o = byCls[e.cls + '|' + e.prog] ||= { cls: e.cls, prog: e.prog, n: 0, off: 0, P: 0, K: 0 };
    e.off ? o.off++ : o.n++;
    for (const a of e.absent || []) a.type === 'K' ? o.K++ : o.P++;
  }
  const stats = Object.values(byCls).sort((a, b) => cmpClass(a.cls, b.cls)), mp = multiProg();
  root.innerHTML = `${phead('In & xuất file', 'Bản in đúng mẫu sổ của trường – khổ A4 ngang', weekNav(UI.week))}
  <div class="row noprint" style="margin-bottom:20px">
    <button type="button" class="btn primary lg" id="rPrint">${ic('printer')}In / Lưu PDF</button>
    <button type="button" class="btn lg" id="rXlsx">${ic('download')}Excel tuần ${pad(UI.week)}</button>
    <button type="button" class="btn lg" id="rXlsxAll">${ic('download')}Excel cả năm</button>
    ${UI.wkLink ? `<button type="button" class="btn lg" id="rSync" title="Đọc lại tab tuần của trường (link ở Điền bảng tuần): tiết, vắng, nhận xét, tên ký">${ic('download')}Lấy từ bảng tuần</button>` : ''}
    <span class="faint" id="rSyncInfo"></span>
  </div>
  <div class="paper" tabindex="0" role="region" aria-label="Bản in sổ đầu bài, cuộn ngang được">${printHTML(UI.week)}</div>
  <div class="panel noprint" style="margin-top:24px"><div class="panel-h"><h2>Thống kê cả năm theo lớp</h2></div>
    ${stats.length ? `<div class="tw"><table class="t"><thead><tr><th>Lớp</th>${mp ? '<th>Chương trình</th>' : ''}<th class="n">Số tiết đã dạy</th><th class="n">Tiết nghỉ</th><th class="n">Tiết PPCT gần nhất</th><th class="n">Lượt vắng P</th><th class="n">Lượt vắng K</th></tr></thead><tbody>
    ${stats.map(o => `<tr><td>${clsBadge(o.cls, true)}</td>${mp ? `<td>${esc(progName(o.prog))}</td>` : ''}<td class="n">${o.n}</td><td class="n">${o.off || '<span class="faint">–</span>'}</td><td class="n">${lastPPCT(o.prog, o.cls) || '–'}</td><td class="n">${o.P}</td><td class="n">${o.K}</td></tr>`).join('')}</tbody></table></div>`
      : emptyBox('printer', 'Chưa có dữ liệu')}</div>`;
  bindWeekNav(root);
  const sync = async (auto) => {
    const b = $('#rSync'), info = $('#rSyncInfo');
    if (!b) return;
    b.disabled = true;
    try {
      const r = await wkSync(UI.wkLink, t => { info.textContent = t; });
      const wk = WK.sheet.rows.length ? weekOf(WK.sheet.rows[0].date) : 0;
      if (wk && wk !== UI.week) { UI.week = wk; saveUI(); }
      render();
      toast(`Đã lấy ${r.fills.size} tiết của ${WK.teacher} từ bảng tuần ${pad(wk)}${r.added ? ` (${r.added} tiết mới)` : ''}`);
    } catch (err) {
      b.disabled = false; info.textContent = '';
      if (!auto) toast((window.eduErrorText ? eduErrorText(err) : err.message) === 'PRIVATE' ? 'Không đọc được Sheet qua link – vào Điền bảng tuần, dán cả bảng' : ((window.eduErrorText ? eduErrorText(err) : err.message) || 'Không đọc được bảng tuần'));
    }
  };
  if ($('#rSync')) $('#rSync').onclick = () => sync(false);
  // Tuần đang xem chưa có tiết nào mà đã có link bảng tuần → tự lấy 1 lần (mỗi tuần, mỗi lần mở trang)
  const d = weekDates(UI.week);
  if (UI.wkLink && !S.entries.some(e => e.date >= d[0] && e.date <= d[5]) && !viewReport.tried?.has(UI.week)) {
    (viewReport.tried ||= new Set()).add(UI.week);
    sync(true);
  }
  $('#rPrint').onclick = () => window.print();
  $('#rXlsx').onclick = () => exportXlsx([UI.week]);
  $('#rXlsxAll').onclick = () => {
    const ws = [...new Set(S.entries.map(e => weekOf(e.date)))].filter(n => n > 0).sort((a, b) => a - b);
    ws.length ? exportXlsx(ws) : toast('Chưa có dữ liệu');
  };
}
function exportXlsx(weeks) {
  if (!window.XLSX) return toast('Chưa tải được thư viện Excel – kiểm tra kết nối mạng');
  const st = S.settings, wb = XLSX.utils.book_new();
  for (const n of weeks) {
    const d = weekDates(n), inWeek = S.entries.filter(e => e.date >= d[0] && e.date <= d[5]);
    const A = [], M = [], mg = (r, c1, c2, r2 = r) => M.push({ s: { r, c: c1 }, e: { r: r2, c: c2 } });
    A.push([st.ubnd, '', '', '', '', '', '', 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM']); mg(0, 0, 3); mg(0, 7, 9);
    A.push([st.school, '', '', '', '', '', '', 'Độc lập - Tự do - Hạnh phúc']); mg(1, 0, 3); mg(1, 7, 9);
    A.push([]);
    A.push([st.reportTitle]); mg(3, 0, 9);
    A.push([`NĂM HỌC ${st.year}`]); mg(4, 0, 9);
    A.push([`Tuần: ${pad(n)} Từ ngày ${vnDate(d[0])} đến ngày ${vnDate(lastDay(d))}`]); mg(5, 0, 9);
    S.programs.forEach((p, i) => {
      const rows = inWeek.filter(e => e.prog === p.id).sort((a, b) => cmpClass(a.cls, b.cls) || bySlot(a, b));
      if (!rows.length && i > 0) return;
      A.push([`${i + 1}. ${p.name}`]); mg(A.length - 1, 0, 3);
      const h = A.length;
      A.push(['Thứ, ngày', 'Lớp dạy', 'Tiết dạy\ntheo TKB', 'Tiết dạy\ntheo PPCT', 'Tên bài dạy, nội dung công việc', 'Học sinh vắng', '', 'Nhận xét (Ưu điểm, hạn chế) và đánh giá', 'Giáo viên dạy ký tên\n(ký, ghi rõ họ và tên)', 'Ghi chú']);
      A.push(['', '', '', '', '', 'Số lượng', 'Tên']);
      [0, 1, 2, 3, 4, 7, 8, 9].forEach(c => mg(h, c, c, h + 1)); mg(h, 5, 6);
      for (const e of rows) A.push([`${thu(e.date)}\n${vnDate(e.date)}`, e.cls, `${e.tiet} (${e.buoi})`, e.off ? '' : (e.ppct === '' ? '' : +e.ppct), e.lesson, (e.absent || []).length, absentText(e), commentText(e), e.teacher, e.note]);
    });
    const sum = weekSummary(inWeek);
    A.push([]);
    A.push(['TỔNG KẾT TUẦN']); mg(A.length - 1, 0, 2);
    A.push([`- Vắng: ${sum.n} trong đó: ${sum.P} P; ${sum.K} K.`]); mg(A.length - 1, 0, 5);
    A.push(['GVBM', '', '', '', 'TỔ TRƯỞNG', '', '', '', 'PHÓ HIỆU TRƯỞNG']); mg(A.length - 1, 0, 1); mg(A.length - 1, 4, 6);
    A.push([]); A.push([]); A.push([]);
    A.push([st.teacher, '', '', '', st.toTruong, '', '', '', st.pht]); mg(A.length - 1, 0, 1); mg(A.length - 1, 4, 6);
    const ws = XLSX.utils.aoa_to_sheet(A);
    ws['!merges'] = M;
    ws['!cols'] = [14, 8, 10, 9, 38, 8, 24, 44, 20, 12].map(w => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws, `Tuần ${pad(n)}`);
  }
  XLSX.writeFile(wb, weeks.length === 1 ? `So_dau_bai_Tuan_${pad(weeks[0])}.xlsx` : `So_dau_bai_${st.year}.xlsx`);
}

/* =========================================================
   CÀI ĐẶT
   ========================================================= */
function viewSettings(root) {
  const st = S.settings;
  const fld = (k, label, type = 'text') => `<label class="field"><span>${label}</span><input class="inp" type="${type}" data-k="${k}" value="${esc(st[k])}"></label>`;
  const sl = soLop(), nLinks = (sl.links || []).length, nCls = (sl.links || []).reduce((a, f) => a + ((f.tabs || []).length), 0);
  root.innerHTML = `${phead('Cài đặt', 'Thông tin in trên sổ, năm học và dữ liệu')}
  <div class="stack">
  <section class="panel"><div class="panel-h"><h2>Sổ lớp của Điều phối (điểm danh)</h2></div><div class="panel-b row" style="gap:12px;flex-wrap:wrap">
    <div class="grow muted sm-t">${nLinks ? `${nLinks} sổ · ${nCls} lớp. Link sổ lớp, "Tên của tôi", đồng bộ tài khoản.` : 'Chưa có sổ lớp. Dán link sổ lớp điều phối gửi để điểm danh, vắng tự điền vào sổ.'}</div>
    <button type="button" class="btn${nLinks ? '' : ' primary'}" id="sDdSetup">${nLinks ? 'Mở cài đặt sổ lớp' : 'Thêm sổ lớp'}</button></div></section>
  <section class="panel"><div class="panel-h"><h2>Trường &amp; người ký</h2></div><div class="panel-b">
    <div class="grid c3">${fld('ubnd', 'Cơ quan chủ quản')}${fld('school', 'Tên trường')}${fld('year', 'Năm học')}</div>
    <div class="grid" style="margin-top:14px">${fld('reportTitle', 'Tiêu đề bảng khi in')}</div>
    <div class="grid c3" style="margin-top:14px">${fld('teacher', 'Giáo viên bộ môn')}${fld('toTruong', 'Tổ trưởng')}${fld('pht', 'Phó hiệu trưởng')}</div>
  </div></section>
  <section class="panel"><div class="panel-h"><h2>Năm học &amp; tiết học</h2></div><div class="panel-b">
    <div class="grid c4">${fld('week1', 'Thứ Hai của Tuần 01', 'date')}
      <label class="field"><span>Số tiết buổi sáng</span><input class="inp" type="number" min="1" max="6" id="pS" value="${st.periods['Sáng']}"></label>
      <label class="field"><span>Số tiết buổi chiều</span><input class="inp" type="number" min="0" max="6" id="pC" value="${st.periods['Chiều']}"></label>
      ${fld('absentAlert', 'Cảnh báo khi vắng từ (buổi)', 'number')}</div>
    <div class="grid c4" style="margin-top:14px">
      <label class="field"><span>Vào tiết 1 buổi sáng</span><input class="inp" type="time" id="bS" value="${esc(st.bell['Sáng'])}"></label>
      <label class="field"><span>Vào tiết 1 buổi chiều</span><input class="inp" type="time" id="bC" value="${esc(st.bell['Chiều'])}"></label>
      <label class="field"><span>Phút mỗi tiết</span><input class="inp" type="number" min="20" max="60" id="bL" value="${esc(st.bell.len)}"></label>
      <label class="field"><span>Ra chơi sau tiết 2 (phút)</span><input class="inp" type="number" min="0" max="45" id="bR" value="${esc(st.bell.recess)}"></label></div>
    <p class="faint sm-t" style="margin:6px 0 0">Lớp chưa có trong TKB: khung ghi tiết đoán buổi và tiết theo giờ thầy/cô điểm danh ở trang Điểm danh.</p>
    <div class="field" style="margin-top:16px"><span>Ngày dạy trong tuần</span><div class="chips">${[2, 3, 4, 5, 6, 7].map(d => `<button type="button" class="chip ${st.days.includes(d) ? 'on' : ''}" data-day="${d}">${DOW[d - 1]}</button>`).join('')}</div></div>
    <div class="row" style="margin-top:20px"><span class="grow"></span><button type="button" class="btn primary" id="sSave">${ic('check')}Lưu cài đặt</button></div>
  </div></section>
  <section class="panel"><div class="panel-h"><h2>Môn học / chương trình</h2></div><div class="panel-b">
    <p class="muted sm-t" style="margin-top:0">Giáo viên môn khác (Toán, Tiếng Anh, Khoa học…) chỉ cần đổi tên hoặc thêm môn ở đây. Mỗi môn là một mục riêng trong sổ khi in.</p>
    <div id="progs" class="stack" style="gap:8px"></div>
    <div class="row gap-s" style="margin-top:14px;flex-wrap:nowrap"><input class="inp" type="text" id="npId" placeholder="Mã, vd TA" style="width:120px"><input class="inp" type="text" id="npName" placeholder="Tên, vd Tiếng Anh"><button type="button" class="btn" id="npAdd">${ic('plus')}Thêm</button></div>
  </div></section>
  <section class="panel"><div class="panel-h"><h2>Dữ liệu</h2><span class="grow"></span><span class="faint sm-t">${S.entries.length} tiết · ${S.classes.length} lớp · ${Object.values(S.students).reduce((a, l) => a + l.length, 0)} học sinh</span></div><div class="panel-b">
    <p class="muted sm-t" style="margin-top:0">Dữ liệu chỉ lưu trong trình duyệt trên máy này. Nên tải bản sao lưu mỗi tuần; dùng file sao lưu để chuyển sang máy khác. Dạy nhiều trường thì mỗi trường 1 sổ riêng, đổi sổ ở ô trên cùng; sao lưu theo từng sổ.</p>
    <div class="row">
      <button type="button" class="btn" id="bImportOld">${ic('upload')}Nhập sổ cũ (Excel)</button>
      <button type="button" class="btn" id="bBackup">${ic('download')}Tải bản sao lưu</button>
      <button type="button" class="btn" id="bRestore">${ic('upload')}Khôi phục từ bản sao lưu</button>
      <button type="button" class="btn" id="bNewBook">${ic('plus')}Thêm sổ cho trường khác</button>
      <span class="grow"></span>
      <button type="button" class="btn danger" id="bReset">${ic('trash')}Xóa sổ này</button></div>
  </div></section>
  </div>`;

  $$('[data-day]', root).forEach(b => b.onclick = () => b.classList.toggle('on'));
  const drawProgs = () => {
    $('#progs').innerHTML = S.programs.map((p, i) => `<div class="row gap-s" style="flex-wrap:nowrap"><span class="tag brand" style="min-width:64px;justify-content:center">${esc(p.id)}</span>
      <input class="inp" type="text" data-pi="${i}" value="${esc(p.name)}" aria-label="Tên chương trình ${esc(p.id)}">
      <button type="button" class="btn icon" data-up="${i}" ${i ? '' : 'disabled'} aria-label="Đưa lên trước" title="Đưa lên trước">↑</button>
      <button type="button" class="btn icon ghost danger" data-del="${i}" aria-label="Xóa">${ic('trash')}</button></div>`).join('');
  };
  drawProgs();
  $('#progs').addEventListener('change', ev => { const i = ev.target.dataset.pi; if (i != null) { S.programs[i].name = ev.target.value.trim() || S.programs[i].name; save(); toast('Đã đổi tên'); } });
  $('#progs').addEventListener('click', async ev => {
    const up = ev.target.closest('[data-up]'), del = ev.target.closest('[data-del]');
    if (up) { const i = +up.dataset.up; [S.programs[i - 1], S.programs[i]] = [S.programs[i], S.programs[i - 1]]; save(); drawProgs(); }
    if (del) {
      const p = S.programs[+del.dataset.del], n = S.entries.filter(e => e.prog === p.id).length;
      if (S.programs.length === 1) return toast('Cần ít nhất một môn / chương trình');
      if (!await ask({ title: `Xóa “${p.name}”?`, body: n ? `Có <b>${n} tiết</b> đã ghi thuộc chương trình này, chúng sẽ bị xóa theo.` : 'Chương trình chưa có tiết nào.', ok: 'Xóa', danger: true })) return;
      S.programs.splice(+del.dataset.del, 1); S.entries = S.entries.filter(e => e.prog !== p.id); S.tkb = S.tkb.filter(t => t.prog !== p.id); save(); drawProgs();
    }
  });
  $('#npAdd').onclick = () => {
    const id = $('#npId').value.trim().replace(/\s+/g, ''), name = $('#npName').value.trim();
    if (!id || !name) return toast('Nhập mã và tên');
    if (S.programs.some(p => p.id.toLowerCase() === id.toLowerCase())) return toast('Mã đã tồn tại');
    S.programs.push({ id, name }); save(); drawProgs(); $('#npId').value = $('#npName').value = '';
  };
  $('#sSave').onclick = () => {
    $$('[data-k]', root).forEach(i => st[i.dataset.k] = i.type === 'number' ? +i.value : i.value.trim());
    st.periods = { 'Sáng': +$('#pS').value || 4, 'Chiều': +$('#pC').value || 0 };
    st.bell = Object.assign({}, st.bell, { 'Sáng': $('#bS').value || '07:15', 'Chiều': $('#bC').value || '14:00', len: +$('#bL').value || 35, recess: +$('#bR').value || 0 });
    st.days = $$('[data-day].on', root).map(x => +x.dataset.day);
    save(); render();
    toast(parseD(st.week1).getDay() !== 1 ? 'Đã lưu – lưu ý: ngày Tuần 01 nên là thứ Hai' : 'Đã lưu cài đặt');
  };
  $('#bBackup').onclick = downloadBackup;
  $('#bRestore').onclick = () => pickFile('.json', async f => {
    let d; try { d = JSON.parse(await f.text()); if (!d.v || !Array.isArray(d.entries)) throw 0; } catch { return toast('File sao lưu không hợp lệ'); }
    if (!await ask({ title: 'Khôi phục dữ liệu?', body: `Dữ liệu hiện tại sẽ được thay bằng bản sao lưu (${d.entries.length} tiết).`, ok: 'Khôi phục' })) return;
    S = d; S.owner = ME; fixBook(); sheetMemo = null; save(); render(); toast('Đã khôi phục');
  });
  $('#bReset').onclick = async () => {
    if (!await ask({ title: 'Xóa sổ này?', body: `Mọi tiết đã ghi, danh sách học sinh và cài đặt của sổ ${esc(S.settings.school || 'này')} sẽ bị xóa. <b>Không thể hoàn tác</b> – hãy tải bản sao lưu trước.`, ok: 'Xóa sổ', danger: true })) return;
    const other = SRC.listBooks(localStorage, ME).find(b => b.key !== KEY);
    if (other) { localStorage.removeItem(KEY); useBook(other.key); } else { S = seed(); S.owner = ME; fixBook(); sheetMemo = null; save(); }
    render();
  };
  $('#bNewBook').onclick = () => {
    const have = SRC.listBooks(localStorage, ME), names = SRC.groupBySchool(SRC.fromSoLop(soLop(), window.EduSoLop || {})).map(g => g.school).filter(n => !SRC.bookForSchool(have, n));
    modal('Thêm sổ cho trường khác', `<p style="margin-top:0">Sổ mới giữ tên giáo viên, môn học và PPCT. Lớp, học sinh và TKB của trường đó nhập riêng.</p>
      <label class="field"><span>Tên trường</span><input class="inp" id="nbName" list="nbList" placeholder="vd TiH Phong Phú 2"></label><datalist id="nbList">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`,
      '<button type="button" class="btn" data-close>Hủy</button><button type="button" class="btn primary" id="nbOk">Tạo sổ</button>');
    $('#nbName').focus();
    $('#nbOk').onclick = () => {
      const school = $('#nbName').value.trim(); if (!school) return toast('Nhập tên trường');
      const hit = SRC.bookForSchool(have, school);
      if (hit) useBook(hit.key); else addBook(school);
      $('#modal').close(); go('home'); toast(hit ? `Đã mở sổ ${hit.school}` : `Đã tạo sổ ${school}`);
    };
  };
  $('#bImportOld').onclick = () => pickFile('.xlsx,.xls', importOldBook);
  $('#sDdSetup', root).onclick = () => { go('dd'); ddSend({ type: 'dd-tab', tab: 'setup' }); };
}
function downloadBackup() {
  S.backupAt = Date.now(); save();
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  const tag = SRC.schoolKey(S.settings.school).replace(/\s+/g, '-');
  a.download = `sodaubai_saoluu_${tag ? tag + '_' : ''}${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Đã tải bản sao lưu');
}

/* ---------- nhập sổ đầu bài Excel theo mẫu cũ ---------- */
async function importOldBook(file) {
  const wb = await readWB(file);
  let added = 0, skipped = 0;
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name]; if (!ws['!ref']) continue;
    const R = XLSX.utils.decode_range(ws['!ref']);
    let prog = null;
    for (let r = R.s.r; r <= R.e.r; r++) {
      const a = cellV(ws, r, 0);
      const as = typeof a === 'string' ? a.trim() : '';
      if (/^TỔNG KẾT/i.test(as)) break;
      const sec = as.match(/^\d+\.\s*(.+)$/);
      if (sec) {
        const nm = sec[1].trim();
        prog = S.programs.find(p => p.name.toLowerCase() === nm.toLowerCase());
        if (!prog) { prog = { id: nm.match(/\d{4}/) ? nm.match(/\d{4}/)[0] : nm.split(/\s+/).map(w => w[0]).join('').toUpperCase(), name: nm }; if (S.programs.some(p => p.id === prog.id)) prog.id += S.programs.length; S.programs.push(prog); }
        continue;
      }
      if (!prog) continue;
      const lesson = cellV(ws, r, 4);
      if (typeof lesson !== 'string' || !lesson.trim() || /Tên bài dạy/i.test(lesson)) continue;
      const date = typeof a === 'number' ? serialToISO(a) : strToISO(as);
      if (!date) continue;
      const b = cellV(ws, r, 1);
      const cls = typeof b === 'number' && b > 3000 ? (() => { const d = XLSX.SSF.parse_date_code(b); return `${d.d}.${d.m}`; })() : normClass(b);
      const cm = String(cellV(ws, r, 2) ?? '').match(/(\d+)\s*\(?\s*(Sáng|Chiều)?/i);
      const tiet = cm ? +cm[1] : 1, buoi = cm && /chi/i.test(cm[2] || '') ? 'Chiều' : 'Sáng';
      const names = String(cellV(ws, r, 6) ?? '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
      const absent = names.map(n => ({ name: n.replace(/\s*\((K|P)\)\s*$/i, ''), type: /\(K\)\s*$/i.test(n) ? 'K' : 'P' }));
      const cmt = String(cellV(ws, r, 7) ?? '');
      const mm = cmt.match(/^\s*(?:Ư|U)u(?: điểm)?\s*:\s*([\s\S]*?)\s*(?:Hạn chế\s*:\s*([\s\S]*))?$/i);
      const e = {
        id: uid(), date, cls, prog: prog.id, buoi, tiet, off: false,
        ppct: cellV(ws, r, 3) ?? '', lesson: lesson.replace(/\s+/g, ' ').trim(), absent,
        uu: mm ? mm[1].trim() : cmt.trim(), hc: mm && mm[2] ? mm[2].trim() : '',
        teacher: String(cellV(ws, r, 8) ?? '').trim(), note: String(cellV(ws, r, 9) ?? '').trim(),
      };
      if (S.entries.some(x => x.date === e.date && x.cls === e.cls && x.buoi === e.buoi && +x.tiet === e.tiet && x.prog === e.prog)) { skipped++; continue; }
      S.entries.push(e); added++;
      if (isClass(cls) && !S.classes.includes(cls)) S.classes.push(cls);
    }
  }
  S.classes.sort(cmpClass); save(); render();
  toast(`Đã nhập ${added} tiết${skipped ? `, bỏ qua ${skipped} tiết trùng` : ''}`);
}

/* =========================================================
   DỮ LIỆU CÓ SẴN CỦA WEB (sdb-sources.js) — chỉ đọc localStorage + 1 file tĩnh,
   0 lượt Firebase, 0 lượt Apps Script
   ========================================================= */
let rosterData = null; // students-active.json — đọc 1 lần mỗi lần mở trang, chỉ khi cần
// Chế độ mã trường: danh sách lấy qua tài khoản (chỉ trường được gán) — js/services/school-roster.js
const rosterJson = async () => rosterData || (rosterData = window.EduSchoolRoster ? await window.EduSchoolRoster.load()
  : await (await fetch(ROSTER_URL, { cache: 'no-cache' })).json());
async function loadSources() {
  let solop = [], roster = [];
  try { if (window.EduSoLop) solop = SRC.fromSoLop(soLop(), window.EduSoLop); } catch { }
  try { roster = SRC.fromRoster(await rosterJson()); } catch { }
  return { solop: SRC.groupBySchool(solop), roster: SRC.groupBySchool(roster) };
}

async function openSourcePicker() {
  S.srcSchool = S.srcSchool || {};
  modal('Lấy lớp và học sinh từ dữ liệu trường', '<p class="muted" style="margin:0">Đang đọc dữ liệu…</p>', '<button type="button" class="btn" data-close>Đóng</button>', true);
  const body = () => $('.mb', $('#modal'));
  const src = await loadSources();
  const kinds = [
    { id: 'solop', label: 'Sổ lớp của Điều phối', note: 'Sổ lớp đã đọc ở trang Điểm danh trên máy này — có mã học sinh, ngày sinh; bỏ học sinh đã nghỉ luôn.' },
    { id: 'roster', label: 'Danh sách học sinh của hệ thống', note: 'Danh sách học sinh đang học do admin quản lý — chỉ có họ tên.' },
  ].filter(k => src[k.id].length);
  if (!kinds.length) {
    body().innerHTML = emptyBox('users', 'Chưa có dữ liệu lớp trên máy này',
      '<div>Mở mục <a href="diem-danh.html">Lịch dạy &amp; điểm danh</a>, dán link sổ lớp và bấm “Cập nhật tất cả”, rồi quay lại đây.</div>');
    return;
  }
  // Mặc định: nguồn có trường của sổ này, ưu tiên sổ lớp Điều phối (đủ thông tin hơn)
  const hasMine = k => src[k.id].some(g => SRC.sameSchool(g.school, S.settings.school));
  let kind = (kinds.find(hasMine) || kinds[0]).id;
  let school = null, picked = new Set();
  const groups = () => src[kind];
  const pickSchool = () => {
    const gs = groups();
    const g = gs.find(x => x.school === school) || gs.find(x => SRC.sameSchool(x.school, S.settings.school)) || gs[0];
    school = g.school;
    // Đánh dấu sẵn các lớp sổ đang có; sổ mới thì lấy cả trường
    const mine = g.classes.filter(c => S.classes.includes(c.key));
    picked = new Set((mine.length ? mine : g.classes).map(c => c.key));
    return g;
  };
  const draw = () => {
    const g = pickSchool();
    body().innerHTML = `
      ${kinds.length > 1 ? `<div class="seg" id="srcKind">${kinds.map(k => `<button type="button" data-k="${k.id}" class="${k.id === kind ? 'on' : ''}">${esc(k.label)}</button>`).join('')}</div>` : `<b style="font-weight:500">${esc(kinds[0].label)}</b>`}
      <div class="hintline">${esc(kinds.find(k => k.id === kind).note)} Chỉ đọc dữ liệu đã có, không gửi gì đi.</div>
      <label class="field" style="margin-top:14px"><span>Trường</span><select class="inp" id="srcSchool">${groups().map(x => `<option ${x.school === school ? 'selected' : ''}>${esc(x.school)}</option>`).join('')}</select></label>
      <div class="row" style="margin-top:14px"><b style="font-weight:500">Chọn lớp (${g.classes.length})</b><span class="grow"></span>
        <button type="button" class="btn sm" id="srcAll">Chọn tất cả</button><button type="button" class="btn sm ghost" id="srcNone">Bỏ chọn</button></div>
      <div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th></th><th>Lớp</th><th class="n">Sĩ số nguồn</th><th class="n">Đang có trong sổ</th></tr></thead><tbody>
        ${g.classes.map(c => { const n = (S.students[c.key] || []).length; return `<tr><td><input type="checkbox" data-pk="${esc(c.key)}" ${picked.has(c.key) ? 'checked' : ''} aria-label="Lớp ${esc(c.key)}"></td><td>${clsBadge(c.key, true)}${c.cls !== c.key ? ` <span class="faint sm-t">${esc(c.cls)}</span>` : ''}</td><td class="n">${c.students.length}</td><td class="n">${n || '<span class="faint">–</span>'}</td></tr>`; }).join('')}
      </tbody></table></div>
      <div class="hintline">Lớp đã có danh sách sẽ được thay bằng danh sách mới (giữ mã HS, ngày sinh đã nhập). Các tiết đã ghi và số buổi vắng không đổi.</div>`;
    const kb = $('#srcKind'); if (kb) kb.onclick = ev => { const b = ev.target.closest('[data-k]'); if (b) { kind = b.dataset.k; school = null; draw(); } };
    $('#srcSchool').onchange = ev => { school = ev.target.value; draw(); };
    $$('[data-pk]', body()).forEach(x => x.onchange = () => x.checked ? picked.add(x.dataset.pk) : picked.delete(x.dataset.pk));
    $('#srcAll').onclick = () => { g.classes.forEach(c => picked.add(c.key)); $$('[data-pk]', body()).forEach(x => x.checked = true); };
    $('#srcNone').onclick = () => { picked.clear(); $$('[data-pk]', body()).forEach(x => x.checked = false); };
  };
  draw();
  $('.mf', $('#modal')).innerHTML = `<button type="button" class="btn" data-close>Hủy</button><button type="button" class="btn primary" id="srcOk">${ic('check')}Lấy các lớp đã chọn</button>`;
  $('#srcOk').onclick = () => {
    const g = groups().find(x => x.school === school), list = g.classes.filter(c => picked.has(c.key));
    if (!list.length) return toast('Chọn ít nhất một lớp');
    let added = 0, removed = 0;
    for (const c of list) {
      const r = SRC.mergeStudents(S.students[c.key], c.students);
      S.students[c.key] = r.list; added += r.added; removed += r.removed.length;
      S.srcSchool[c.key] = g.school;
      if (!S.classes.includes(c.key)) S.classes.push(c.key);
    }
    S.classes.sort(cmpClass);
    if (!S.settings.school) S.settings.school = g.school;
    if (!list.some(c => c.key === UI.cls)) UI.cls = list[0].key;
    save(); saveUI(); $('#modal').close(); render();
    toast(`Đã lấy ${list.length} lớp · ${added} học sinh mới${removed ? ` · ${removed} tên không còn trong danh sách` : ''}`);
  };
}

/* =========================================================
   ĐIỀN BẢNG TUẦN CỦA TRƯỜNG (js/so-dau-bai/sdb-weekly.js)
   Tab tuần Google Sheet đã có ngày/lớp/tiết/bài/GV → điền Số lượng vắng, Tên vắng, Nhận xét cho các dòng của mình,
   sao chép 1 khối F:H để dán vào Sheet. Đọc qua link CSV công khai (trình duyệt tự tải, không qua máy chủ) hoặc
   giáo viên tự dán bảng (Sheet không công khai). 0 Firebase, 0 Apps Script; bản điền cũng lưu vào sổ đầu bài.
   ========================================================= */
const WKL = window.EduSdbWeekly;
let WK = null; // { src, raw, sheet, at, teacher, edit: { [r]: { names?, uu?, hc?, turn } } }
/* Sổ lớp của Điều phối (FORM QUẢN LÝ LỚP 3/4/5): link lấy ở trang Điểm danh (eduquiz_solop_v1.links) + link dán ở đây.
   Lưu trên máy (sodaubai_solop): danh sách tab mỗi file (7 ngày) và "Kiến thức cần đạt" của tab BÁO GIẢNG (7 ngày).
   Bảng lớp (có ngày sinh HS) chỉ giữ trong bộ nhớ trang; dùng lại bản Điểm danh đã đọc nếu mới hơn 30 phút. */
const BOOKS_KEY = 'sodaubai_solop';
const BOOK_TTL = 7 * 864e5, TAB_FRESH = 30 * 60e3;
let BK = { cls: {}, grades: {}, errs: [], fail: [], at: 0 }; // cls '3.1' → { c, key }; grades 3 → mục tiêu từng bài; fail: tab đọc lỗi
function booksStore() { try { const s = JSON.parse(localStorage.getItem(BOOKS_KEY)); return s && s.books ? s : { added: [], books: {}, goals: {} }; } catch { return { added: [], books: {}, goals: {} }; } }
function booksSave(s) { try { localStorage.setItem(BOOKS_KEY, JSON.stringify(s)); } catch { /* bộ nhớ đầy: lần sau đọc lại */ } }
const sheetBase = id => `https://docs.google.com/spreadsheets/d/${id}`;
async function getPublic(url) {
  const r = await fetch(url, { cache: 'no-store', credentials: 'omit' });
  const t = r.ok ? await r.text() : '';
  if (!t || /^\s*<(!doctype|html)/i.test(t) && !/htmlview/.test(url)) throw new Error('closed');
  return t;
}
async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }
/** Sổ lớp dùng cho trường của bảng tuần: link của Điểm danh cùng trường + link dán ở đây. */
function bookIds(school) {
  const st = booksStore(), sl = soLop();
  const fromDD = (sl.links || []).filter(f => !school || !f.school || SRC.sameSchool(f.school, school) || SRC.sameSchool(f.label, school)).map(f => f.id);
  return [...new Set([...fromDD, ...st.added])];
}
/**
 * Đọc tab lớp + BÁO GIẢNG của mọi sổ → BK. Gọi khi đọc bảng tuần / bấm "Đọc sổ lớp"; onStep(n, tổng) để hiện tiến độ.
 * only: Set 'id|gid' → chỉ đọc lại các tab đó (tab lỗi lần trước), giữ nguyên các lớp đã đọc được — không đọc lại cả 21 tab.
 */
async function loadBooks(school, onStep, only) {
  const st = booksStore(), sl = soLop(), ids = bookIds(school), errs = [];
  if (only) BK.fail = [];
  else BK = { cls: {}, grades: {}, errs, fail: [], at: Date.now() };
  if (!ids.length || !window.EduSoLop) return;
  const L = window.EduSoLop, now = Date.now();
  if (!only) await pool(ids, 3, async id => {
    const b = st.books[id];
    if (b && now - b.at < BOOK_TTL) return;
    try { const info = L.parseTabs(await getPublic(`${sheetBase(id)}/htmlview`)); if (!info.tabs.length) throw new Error('closed'); st.books[id] = { title: info.title, tabs: info.tabs, at: now }; }
    catch { errs.push((b && b.title) || (sl.links || []).find(f => f.id === id)?.title || 'Sổ lớp ' + id.slice(0, 6)); }
  });
  const jobs = [];
  for (const id of ids) {
    const b = st.books[id]; if (!b) continue;
    for (const t of b.tabs) {
      if (only && !only.has(`${id}|${t.gid}`)) continue;
      if (L.isClassTab(t.name)) jobs.push({ id, t, kind: 'cls' });
      else if (/b[áa]o\s*gi[ảa]ng/i.test(t.name)) jobs.push({ id, t, kind: 'bg' });
    }
  }
  let done = 0;
  await pool(jobs, 4, async j => {
    const key = `${j.id}|${j.t.gid}`;
    try {
      if (j.kind === 'bg') {
        const g = st.goals[key];
        const list = g && now - g.at < BOOK_TTL ? g.list : WKL.parseGoals(L.parseCSV(await getPublic(`${sheetBase(j.id)}/export?format=csv&gid=${j.t.gid}`)));
        if (!g || g.list !== list) st.goals[key] = { at: now, list };
        const grade = (st.books[j.id].tabs.find(t => L.isClassTab(t.name)) || {}).name?.match(/^\d+/)?.[0] || (st.books[j.id].title.match(/LỚP\s*(\d+)/i) || [])[1];
        if (grade && list.length) BK.grades[grade] = list;
      } else {
        const hit = (sl.cache || {})[key];
        const csv = hit && now - hit.at < TAB_FRESH ? hit.csv : await getPublic(`${sheetBase(j.id)}/export?format=csv&gid=${j.t.gid}`);
        const c = L.parseClass(L.parseCSV(csv));
        if (c && (!school || !c.school || SRC.sameSchool(c.school, school))) BK.cls[SRC.normClass(c.cls || j.t.name)] = { c, key };
      }
    } catch { BK.fail.push({ key, name: j.t.name }); /* tab lỗi: lớp đó dùng nguồn khác, bấm "Đọc lại tab lỗi" để đọc riêng tab này */ }
    onStep && onStep(++done, jobs.length);
  });
  booksSave(st);
}
/** TKB của trường (tab giáo viên bộ môn Tin học): link tab hoặc bảng dán → tiết dạy của tôi vào TKB + tên GV từng lớp để đối chiếu bảng tuần. */
async function schoolTkbLoad(text, fromWeek) {
  const src = WKL.readSource(text);
  if (!src) throw new Error('Chưa nhận ra link Google Sheet hoặc bảng dán vào.');
  let raw;
  if (src.kind === 'paste') raw = WKL.parseTSV(text);
  else {
    let r;
    try { r = await fetch(`https://docs.google.com/spreadsheets/d/${src.id}/export?format=csv&gid=${src.gid}`, { cache: 'no-store', credentials: 'omit' }); } catch { r = null; }
    const body = r && r.ok ? await r.text() : '';
    if (!body || /^\s*<(!doctype|html)/i.test(body)) throw new Error('PRIVATE');
    raw = window.EduSoLop.parseCSV(body);
  }
  const blocks = WKL.parseSchoolTkb(raw);
  if (!blocks.length) throw new Error('Không thấy khối “Thầy/Cô … (… tiết)” — đây có phải tab TKB giáo viên bộ môn của trường không?');
  const me = S.settings.teacher || soLop().me || '';
  const mine = WKL.teacherPeriods(blocks, me);
  if (!mine.length) throw new Error(`Không thấy tiết của “${me || 'chưa nhập tên giáo viên'}” trong tab này. Các GV trong tab: ${blocks.map(b => b.name).join(', ')}. Sửa tên ở Cài đặt rồi thử lại.`);
  const school = (raw.flat().map(c => String(c || '').trim()).find(c => /^trường\s/i.test(c))) || '';
  const def = S.programs[0]?.id;
  // Tab có dòng "Áp dụng từ tuần N" thì theo đó; không thì theo ô tuần ở hộp lấy TKB
  const nd = /áp dụng từ tuần\s*(\d{1,2})/i.exec(raw.flat().map(c => String(c || '')).join(' '));
  setTkb(S.tkb.filter(t => !t.cls).concat(mine.map(x => ({ dow: x.dow, buoi: x.buoi, tiet: x.tiet, cls: x.cls, prog: def }))), nd ? +nd[1] : fromWeek);
  for (const x of mine) if (!S.classes.includes(x.cls)) S.classes.push(x.cls);
  S.classes.sort(cmpClass); save();
  const st = booksStore();
  st.schoolTkb = { school, at: Date.now(), teacher: me, map: WKL.schoolTkbPairs(blocks, me), owners: WKL.classTeachers(blocks), slots: WKL.classSlots(blocks) };
  booksSave(st);
  return mine.length;
}
/** Hộp "Lấy TKB của trường" — dùng ở mục Thời khóa biểu và tự mở khi tab tuần chưa có ngày/tiết. onDone chạy sau khi lấy xong. */
function openSchoolTkb(onDone) {
  const m = modal('Lấy TKB của trường', `<div class="stack" style="gap:12px"><div class="muted sm-t" style="line-height:1.7">Mở tab <b>THỜI KHÓA BIỂU GIẢNG DẠY CỦA GIÁO VIÊN … TIN HỌC</b> của trường, sao chép link trên thanh địa chỉ (hoặc Ctrl+A, Ctrl+C rồi dán cả bảng). Web chỉ lấy các tiết <b>QT</b> của <b>${esc(S.settings.teacher || 'giáo viên chưa nhập tên')}</b>, thay TKB hiện tại và nhớ tên giáo viên từng lớp để cảnh báo khi bảng tuần ghi sai tên.</div><label class="row gap-s muted sm-t" for="skFrom"><b>Áp dụng từ tuần</b><input class="inp" id="skFrom" type="number" min="1" max="60" value="${S.tkbFrom || (S.tkb.some(t => t.cls) ? curWeek() : 1)}" style="width:5.5em"><span>Tab có dòng “Áp dụng từ tuần N” thì web lấy số đó. Các tuần trước vẫn theo TKB cũ.</span></label><textarea class="inp" id="skSrc" rows="4" placeholder="https://docs.google.com/spreadsheets/d/…/edit#gid=…">${esc(UI.tkbLink || '')}</textarea><div class="faint sm-t hide" id="skMsg"></div></div>`,
    '<button type="button" class="btn ghost" id="skCancel">Hủy</button><button type="button" class="btn primary" id="skGo">Lấy TKB</button>');
  $('#skCancel').onclick = () => m.close();
  $('#skGo').onclick = async () => {
    const msg = $('#skMsg'), text = $('#skSrc').value.trim(); msg.classList.remove('hide'); msg.textContent = 'Đang đọc…';
    try {
      const n = await schoolTkbLoad(text, +$('#skFrom').value);
      if (WKL.readSource(text)?.kind === 'link') { UI.tkbLink = text; saveUI(); }
      m.close(); toast(`Đã lấy ${n} tiết/tuần từ TKB của trường`);
      if (onDone) onDone(); else render();
    } catch (e) { msg.textContent = (window.eduErrorText ? eduErrorText(e) : e.message) === 'PRIVATE' ? 'Sheet chưa mở công khai: trên Sheet bấm Ctrl+A, Ctrl+C rồi dán cả bảng vào ô này.' : (window.eduErrorText ? eduErrorText(e) : e.message); }
  };
}
/** TKB (Tiết dạy theo TKB) để tạo bảng tuần: tab tuần đang mở → TKB đã lưu từ tab tuần đọc lần trước → TKB của sổ. */
function genTkb() {
  const st = booksStore(), saved = st.tkb && (!st.tkb.school || SRC.sameSchool(st.tkb.school, S.settings.school)) ? st.tkb.map : {};
  const sk = st.schoolTkb && (!st.schoolTkb.school || SRC.sameSchool(st.schoolTkb.school, S.settings.school)) ? st.schoolTkb.map : {};
  const f = WKL.tkbMap(Object.assign({}, saved, sk, WK ? WKL.tkbPairs(WK.sheet) : {}));
  const g = (cls, dow, nth) => {
    const hit = f(cls, dow, nth); if (hit) return hit;
    const t = S.tkb.filter(x => x.cls === cls && x.dow === dow).sort((a, b) => BUOI.indexOf(a.buoi) - BUOI.indexOf(b.buoi) || a.tiet - b.tiet)[nth];
    return t ? `${t.tiet} (${t.buoi})` : '';
  };
  g.guess = f.guess;
  return g;
}
/** Tuần sẽ tạo: tuần đã chọn bằng mũi tên (trong tuần này), không thì tuần kế tiếp — sang tuần mới tự nhảy, khỏi chỉnh tay. */
const genN = () => (UI.wkGen && UI.wkGenOn === curWeek() ? UI.wkGen : curWeek() + 1);
/** "Kiến thức cần đạt" đã lưu trên máy từ lần đọc bảng tuần trước (sodaubai_solop, 7 ngày) — khung ghi tiết dùng, không đọc mạng. */
let goalsMemo = null;
function cachedGoals() {
  if (goalsMemo && Date.now() - goalsMemo.at < 5e3) return goalsMemo.g;
  const st = booksStore(), g = {};
  for (const [key, v] of Object.entries(st.goals || {})) {
    const b = st.books[key.split('|')[0]];
    if (!b || !v || !(v.list || []).length) continue;
    const grade = ((b.tabs || []).find(t => window.EduSoLop && window.EduSoLop.isClassTab(t.name)) || {}).name?.match(/^\d+/)?.[0] || (String(b.title).match(/LỚP\s*(\d+)/i) || [])[1];
    if (grade && !g[grade]) g[grade] = v.list;
  }
  goalsMemo = { at: Date.now(), g };
  return g;
}
const goalList = cls => BK.grades[gradeOf(cls)] || cachedGoals()[gradeOf(cls)] || [];
/** Buổi trên sổ lớp của 1 dòng bảng tuần (2 tiết cùng ngày: theo thứ tự buổi/tiết trên bảng tuần). */
function wkHit(x) {
  const b = BK.cls[x.cls]; if (!b || !window.EduSoLop) return null;
  const same = WK.sheet.rows.filter(y => y.cls === x.cls && y.date === x.date).sort((p, q) => (p.buoi === q.buoi ? p.tiet - q.tiet : p.buoi === 'Sáng' ? -1 : 1));
  const hit = WKL.sessionFor(b.c, x, same.indexOf(x), window.EduSoLop.dateOf, parseD(x.date));
  return hit && Object.assign(hit, { b });
}

async function wkLoad(text) {
  const src = WKL.readSource(text);
  if (!src) throw new Error('Chưa nhận ra link Google Sheet hoặc bảng dán vào.');
  let raw;
  if (src.kind === 'paste') raw = WKL.parseTSV(text);
  else {
    let r;
    try { r = await fetch(`https://docs.google.com/spreadsheets/d/${src.id}/export?format=csv&gid=${src.gid}`, { cache: 'no-store', credentials: 'omit' }); } catch { r = null; }
    const body = r && r.ok ? await r.text() : '';
    if (!body || /^\s*<(!doctype|html)/i.test(body)) throw new Error('PRIVATE');
    raw = window.EduSoLop.parseCSV(body);
  }
  const sheet = WKL.parseWeekSheet(raw);
  if (sheet) learnFrom(sheet); // nhận xét thầy cô đã viết trong tab → gợi ý cho các lớp học cùng bài
  if (!sheet) throw new Error('Không thấy dòng tiêu đề “Thứ, ngày | Lớp dạy | … | Học sinh vắng | Nhận xét” — đây có phải tab bảng tuần không?');
  if (sheet.allRows.some(x => x.undated)) {
    // Sổ chưa có ngày/tiết (cột A, C trống): điền từ TKB của trường đã lấy ở mục Thời khóa biểu
    const tk = booksStore().schoolTkb;
    if (!tk || !tk.slots) throw Object.assign(new Error('Tab tuần này chưa có ngày và tiết dạy – cần TKB của trường để web tự điền.'), { needTkb: true });
    const r = WKL.datePlan(sheet, tk, sheet.teachers.concat(S.settings.teacher || []));
    sheet.warnings.push(`Ngày + tiết + giáo viên của ${r.assigned} dòng được điền theo TKB của trường (tab chưa có): sao chép các cột A, C, I ở dưới để dán vào Sheet.`);
    if (r.left.length) sheet.warnings.push(`Lớp ${r.left.join(', ')} không có tiết trong TKB của trường hoặc chưa biết ngày của tuần — điền tay các dòng này.`);
  }
  if (!sheet.rows.length) throw new Error('Tab này chưa có tiết nào.');
  const prev = WK && WK.src && WK.src.id === src.id && WK.src.gid === src.gid ? WK : null; // đọc lại cùng tab: giữ chữ đã sửa
  WK = { src: src.kind === 'link' ? src : null, raw, sheet, at: Date.now(), teacher: prev ? prev.teacher : '', edit: prev ? prev.edit : {} };
  if (sheet.school) goSchool(sheet.school);
  applySigners(sheet);
  if (!WK.teacher || !sheet.teachers.includes(WK.teacher)) {
    WK.teacher = sheet.teachers.find(t => WKL.sameTeacher(t, S.settings.teacher)) || sheet.teachers.find(t => WKL.sameTeacher(t, soLop().me)) || sheet.teachers[0] || '';
  }
  // Số tuần theo tiêu đề tab của trường ("Tuần: 10 (Từ ngày 09/11/2026…)") để "Tuần 11" của web trùng tab Tuần 11
  const w1 = WKL.week1From(sheet);
  if (w1 && w1 !== S.settings.week1) { S.settings.week1 = w1; save(); toast(`Đã chỉnh Tuần 01 theo tab tuần: bắt đầu ${vnDate(w1)}`); }
  // Nhớ Tiết TKB của tab này: tuần sau tạo bảng không cần đọc lại tab tuần (TKB mới đè TKB cũ, thứ cũ vẫn giữ để dự phòng)
  const st = booksStore(), old = st.tkb && (st.tkb.school === (sheet.school || '') || SRC.sameSchool(st.tkb.school, sheet.school)) ? st.tkb.map : {};
  st.tkb = { school: sheet.school || '', at: Date.now(), map: Object.assign({}, old, WKL.tkbPairs(sheet)) };
  booksSave(st);
  return src;
}
/** Tên ký cuối bảng tuần của trường (GVBM · Tổ trưởng · Phó hiệu trưởng) → Cài đặt của sổ, để bản in/Excel ký đúng người. */
function applySigners(sheet) {
  const sg = sheet.signers || {}, changed = [];
  // Đầu bản in: UBND + tên trường đầy đủ như Sheet (tên trường viết khác nhưng cùng trường thì sổ vẫn khớp — sameSchool)
  const want = { teacher: sg.gvbm, toTruong: sg.toTruong, pht: sg.pht, ubnd: sheet.ubnd,
    school: sheet.school && SRC.sameSchool(sheet.school, S.settings.school) ? sheet.school : '' };
  for (const [f, v] of Object.entries(want)) if (v && v !== S.settings[f]) { S.settings[f] = v; changed.push(f); }
  if (!changed.length) return;
  save();
  if (changed.some(f => /teacher|toTruong|pht/.test(f))) toast(`Tên ký theo bảng tuần: ${[sg.gvbm, sg.toTruong, sg.pht].filter(Boolean).join(' · ')}`);
}
/** Bảng tuần lệch sổ lớp (mọi GV): wrong = sai PPCT/bài (sửa tab tuần), undated = lớp sổ lớp chưa ghi ngày (nhờ điều phối). */
function wkChecks() {
  const wrong = [], undated = new Set();
  for (const x of WK.sheet.rows) {
    if (!BK.cls[x.cls]) continue;
    const hit = wkHit(x), msg = WKL.crossCheck(x, hit, window.EduSoLop.lessonOf);
    if (hit && hit.by === 'tiet') undated.add(x.cls);
    const rest = msg.split('; ').filter(m => !/chưa ghi ngày/.test(m)).join('; ');
    if (rest) wrong.push(`${x.cls} – ${shortDate(x.date)}: ${rest}`);
  }
  return { wrong, undated: [...undated].sort(cmpClass) };
}

/** Tiết của sổ ứng với dòng Sheet: đúng ngày + lớp + buổi + tiết; không thì lớp đó ngày đó chỉ có 1 tiết ở cả 2 bên. */
function wkEntry(x) {
  const hit = S.entries.find(e => e.date === x.date && e.cls === x.cls && e.buoi === x.buoi && +e.tiet === +x.tiet);
  if (hit) return hit;
  const same = S.entries.filter(e => e.date === x.date && e.cls === x.cls);
  return same.length === 1 && WK.sheet.rows.filter(y => y.date === x.date && y.cls === x.cls).length === 1 ? same[0] : null;
}

/** 1 dòng của tôi → nội dung sẽ điền. src: sl (sổ lớp vừa đọc) · dd (bản Điểm danh trên máy) · book (sổ đầu bài) · sheet (ô đã có) · '' (chưa có). */
function wkFill(x) {
  const ed = WK.edit[x.r] || {}, e = wkEntry(x);
  const future = x.date > today();
  let absent = [], known = false, src = '';
  const typed = n => ({ name: n, type: ((e && e.absent) || []).find(a => a.name === n)?.type || 'P' });
  const hit = wkHit(x);
  const sl = !future && hit ? WKL.absentAt(hit.b.c, hit.s, ((soLop().drafts || {})[`${hit.b.key}|${hit.s.col}`] || {}).marks, ((soLop().drafts || {})[`${hit.b.key}|${hit.s.col}`] || {}).names) : null;
  const att = !future && !(sl && sl.known) && window.EduSoLop ? SRC.attendanceOn(soLop(), window.EduSoLop, { school: WK.sheet.school || S.settings.school, cls: x.cls, date: parseD(x.date) }) : null;
  if (sl && sl.known) { absent = sl.names.map(typed); known = true; src = 'sl'; }
  else if (att) { absent = att.absent.map(typed); known = true; src = 'dd'; }
  else if (e && !e.noAtt) { absent = e.absent || []; known = true; src = 'book'; }
  else if (x.cur[0] || x.cur[1]) { absent = WKL.splitNames(x.cur[1]); known = true; src = 'sheet'; }
  if (ed.names != null) { absent = WKL.splitNames(ed.names); known = true; }
  let uu = '', hc = '', csrc = 'bank';
  if (e && (e.uu || e.hc) && !ed.turn) { uu = e.uu; hc = e.hc; csrc = 'book'; }
  else if (x.cur[2] && !ed.turn) {
    const m = x.cur[2].match(/^\s*(?:Ư|U)u(?: điểm)?\s*:\s*([\s\S]*?)\s*(?:(?:Hạn chế|Nhược điểm)\s*:\s*([\s\S]*))?$/i);
    uu = m ? m[1].trim() : x.cur[2].trim(); hc = m && m[2] ? m[2].trim() : ''; csrc = 'sheet';
  } else {
    // Tab tuần ghi khác bài sổ lớp → nhận xét theo bài đã dạy thật (sổ lớp), cảnh báo vẫn hiện để sửa tab tuần
    const L = window.EduSoLop, real = hit && L && L.lessonOf(hit.s.bai).bai.length && /bài ghi/.test(WKL.crossCheck(x, hit, L.lessonOf));
    const y = real ? Object.assign({}, x, { lesson: hit.s.bai, ppct: String(hit.s.tiet) }) : x;
    ({ uu, hc } = autoComment(y, absent.length, hit ? hit.b.c.students.length : 0, ed.turn));
    if (goalOf(y)) csrc = 'goal';
  }
  if (ed.uu != null) uu = ed.uu;
  if (ed.hc != null) hc = ed.hc;
  return { x, e, future, absent, known, src, uu, hc, csrc, check: hit ? WKL.crossCheck(x, hit, window.EduSoLop.lessonOf) : '' };
}
const goalOf = x => window.EduSoLop ? WKL.goalsFor(goalList(x.cls), x.lesson, x.ppct, window.EduSoLop.lessonOf) : null;
/** Nhận xét tự động: theo Kiến thức cần đạt của bài (BÁO GIẢNG) nếu có, không thì theo chủ đề PPCT. */
/* ---------- Nhận xét học từ bảng tuần của trường: câu giáo viên viết tay theo từng bài (0 lượt đọc thêm) ---------- */
const LEARN_KEY = 'sodaubai_cmt_learn';
function learnLoad() { try { return JSON.parse(localStorage.getItem(LEARN_KEY)) || {}; } catch { return {}; } }
function learnFrom(sheet) {
  const got = WKL.harvestComments(sheet && sheet.allRows);
  if (!Object.keys(got).length) return;
  const all = WKL.mergeLearned(learnLoad(), got);
  try { localStorage.setItem(LEARN_KEY, JSON.stringify(all)); } catch { /* bộ nhớ đầy: dùng ngân hàng câu chung */ }
}
function autoComment(x, nAbsent, size, turn) {
  const g = goalOf(x);
  const topic = (g && g.topic) || WKL.topicOf(ppctOf(S.programs[0]?.id, x.cls), x.lesson, window.EduSoLop && window.EduSoLop.lessonOf);
  return WKL.pickComment(window.SDB_COMMENT_BANK, { lesson: x.lesson, topic, goals: g && g.goals, cls: x.cls, date: x.date, tiet: x.tiet, absent: nAbsent, size: size || (S.students[x.cls] || []).length, turn: turn || 0, learned: WKL.learnedFor(learnLoad(), x.lesson) });
}
const wkMine = () => WK ? WK.sheet.rows.filter(x => x.teacher === WK.teacher) : [];

function viewFill(root) {
  const zero = UI.wkZero !== false;
  const rows = WK ? wkMine().map(wkFill) : [];
  const done = rows.filter(f => !f.future), noAtt = done.filter(f => !f.known);
  const SRC_TAG = { sl: '<span class="tag ok">Sổ lớp</span>', dd: '<span class="tag ok">Điểm danh</span>', book: '<span class="tag brand">Sổ đầu bài</span>', sheet: '<span class="tag">Đã có trên Sheet</span>', goal: '<span class="tag ok" title="Theo Kiến thức cần đạt (tab BÁO GIẢNG)">Theo bài</span>' };
  const at = WK ? new Date(WK.at) : null;
  const nCls = Object.keys(BK.cls).length, grades = Object.keys(BK.grades).sort();
  const ids = WK ? bookIds(WK.sheet.school) : bookIds('');
  const checks = WK && nCls ? wkChecks() : { wrong: [], undated: [] };
  const warns = WK ? [...WK.sheet.warnings, ...(checks.wrong.length ? [`Tab tuần khác sổ lớp (${checks.wrong.length} tiết): ${checks.wrong.slice(0, 12).join(' · ')}${checks.wrong.length > 12 ? ' …' : ''}`] : []),
    ...(() => { const sk = booksStore().schoolTkb, w = sk && sk.owners ? WKL.checkTeachers(WK.sheet, sk.owners) : []; return w.length ? [`Cột GV khác TKB của trường (${w.length} lớp): ${w.slice(0, 12).join(' · ')}${w.length > 12 ? ' …' : ''}`] : []; })(),
    ...(() => { const w = WKL.reviewSheet(WK.sheet.rows, S.settings.teacher); return w.length ? [`Rà soát tuần (${w.length} chỗ): ${w.slice(0, 8).join(' · ')}${w.length > 8 ? ' …' : ''}`] : []; })(),
    ...(checks.undated.length ? [`Sổ lớp chưa ghi ô NGÀY (đã khớp theo tiết PPCT): lớp ${checks.undated.join(', ')} – nhờ điều phối điền để bảng tuần sau tạo được đủ lớp.`] : [])] : [];
  root.innerHTML = `${phead('Bảng tuần', 'Tạo bảng theo dõi giảng dạy của tuần từ sổ lớp – xuất Excel để in nộp trường')}
  <section class="panel" style="margin-bottom:20px"><div class="panel-b stack" style="gap:12px">
    <details class="wk-opt" ${WK ? 'open' : ''}><summary><b>Điền vào tab tuần có sẵn của trường</b> <span class="faint">(tuỳ chọn – khi trường đã tạo tab tuần trên Google Sheet)</span></summary>
    <div class="stack" style="gap:12px;margin-top:12px">
    <label class="field"><span>Link tab tuần (mở đúng tab tuần rồi sao chép link trên thanh địa chỉ) – hoặc dán cả bảng</span>
      <textarea class="inp" id="wkSrc" rows="2" placeholder="https://docs.google.com/spreadsheets/d/…/edit#gid=…">${esc(UI.wkLink || '')}</textarea></label>
    <div class="row gap-s">
      <button type="button" class="btn primary" id="wkRead">${ic('download')}${WK ? 'Đọc lại' : 'Đọc bảng tuần'}</button>
      <span class="faint" id="wkStatus">${WK ? `Đọc lúc ${pad(at.getHours())}:${pad(at.getMinutes())}${WK.src ? '' : ' (bảng dán)'}` : ''}</span>
    </div></div></details>
    <div class="wk-books">
      <div><b>Sổ lớp của Điều phối</b> <span class="faint">(FORM QUẢN LÝ LỚP – lấy vắng, kiểm tra PPCT, Kiến thức cần đạt)</span></div>
      <div class="faint">${ids.length ? `${ids.length} sổ${nCls ? ` · đã đọc ${nCls} lớp` : ''}${grades.length ? ` · Kiến thức cần đạt khối ${grades.join(', ')}` : ''}` : 'Chưa có link sổ lớp – dán ở dưới (hoặc thêm ở trang Điểm danh).'}
        ${BK.errs.length ? `<br><span style="color:var(--red)">Không đọc được: ${BK.errs.map(esc).join(', ')} (file không mở công khai)</span>` : ''}
        ${BK.fail.length ? `<br><span style="color:var(--red)">Tab lỗi mạng: ${BK.fail.map(f => esc(f.name)).join(', ')}</span>` : ''}</div>
      ${ids.length ? `<div class="row gap-s" style="margin-top:8px"><button type="button" class="btn sm" id="wkLoadBooks">${ic('download')}${nCls ? 'Đọc lại sổ lớp' : 'Đọc sổ lớp'}</button>
        ${BK.fail.length ? `<button type="button" class="btn sm" id="wkRetryTabs">Đọc lại ${BK.fail.length} tab lỗi</button>` : ''}
        <span class="faint" id="wkBookStatus">${nCls ? '' : 'Tạo bảng tuần các tuần sau chỉ cần đọc sổ lớp'}</span></div>` : ''}
      <details ${ids.length ? '' : 'open'}><summary class="faint">Thêm link sổ lớp</summary>
        <p class="faint" style="margin:8px 0">Trình duyệt không đọc được thư mục Drive – mở thư mục, chuột phải từng file FORM QUẢN LÝ LỚP 3/4/5 → Chia sẻ → Sao chép đường liên kết, dán tất cả vào đây.</p>
        <textarea class="inp" id="wkBooks" rows="3" placeholder="https://docs.google.com/spreadsheets/d/…"></textarea>
        <div class="row gap-s" style="margin-top:8px"><button type="button" class="btn sm" id="wkAddBooks">${ic('plus')}Thêm sổ</button></div>
      </details>
    </div>
    <details><summary class="faint">Sheet của trường không mở công khai?</summary>
      <p class="faint" style="margin-top:8px">Mở tab tuần trên Google Sheet → bấm vào ô A1 → <b>Ctrl+A</b> → <b>Ctrl+C</b> → dán (<b>Ctrl+V</b>) vào ô link rồi bấm “Đọc bảng tuần”. Web không cần quyền vào file.</p></details>
  </div></section>
  ${!WK ? (nCls ? genPanel() : emptyBox('clip', 'Chưa đọc sổ lớp', '<p>Bấm <b>Đọc sổ lớp</b> ở trên: bảng tuần được tạo từ sổ lớp của điều phối, rồi xuất Excel để in.</p>')) : `
  ${warns.length ? `<section class="panel" style="margin-bottom:20px;border-color:var(--amber)"><div class="panel-b stack" style="gap:6px">${warns.map(w => `<div><span class="tag warn">Kiểm tra</span> ${esc(w)}</div>`).join('')}</div></section>` : ''}
  <section class="panel" style="margin-bottom:20px"><div class="panel-h" style="flex-wrap:wrap">
      <h2>${esc(WK.sheet.school || 'Bảng tuần')}${rows.length ? ` · Tuần ${pad(weekOf(rows[0].x.date))}` : ''}</h2><span class="grow"></span>
      <label class="row gap-s"><span class="faint">Giáo viên</span><select class="inp" id="wkTeacher" style="width:auto">${WK.sheet.teachers.map(t => `<option ${t === WK.teacher ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    </div>
    <div class="panel-b">
      <p class="faint" style="margin:0 0 12px">${rows.length} tiết của thầy cô${noAtt.length ? ` · <b style="color:var(--amber)">${noAtt.length} tiết chưa điểm danh</b> (ô vắng để trống – <a href="diem-danh.html">mở Điểm danh</a> hoặc gõ tên vắng)` : ''}${rows.length - done.length ? ` · ${rows.length - done.length} tiết chưa đến ngày (không điền)` : ''}</p>
      <div class="wk-list">${rows.map(f => `<div class="wk-row${f.future ? ' wk-future' : ''}" data-r="${f.x.r}">
        <div class="wk-when">${clsBadge(f.x.cls, true)}<div><b>${thu(f.x.date)}, ${shortDate(f.x.date)}</b><div class="faint">Tiết ${f.x.tiet} (${f.x.buoi}) · PPCT ${esc(f.x.ppct)}</div></div></div>
        <div class="wk-lesson">${esc(f.x.lesson)}${f.check ? `<div><span class="tag bad">${esc(f.check)}</span></div>` : ''}</div>
        ${f.future ? '<div class="faint">Chưa đến ngày dạy</div>' : `
        <label class="field"><span>Vắng ${f.known ? `<b>${f.absent.length}</b>` : ''} ${SRC_TAG[f.src] || '<span class="tag warn">Chưa điểm danh</span>'}</span>
          <input class="inp" data-wn="${f.x.r}" value="${esc(WKL.namesText(f.absent))}" placeholder="${f.known ? 'Đủ' : 'Tên vắng, cách nhau dấu phẩy; (K) = không phép'}"></label>
        <div class="field"><span>Nhận xét ${SRC_TAG[f.csrc] || ''} <button type="button" class="btn sm ghost" data-wt="${f.x.r}" title="Chọn câu khác">↻ Đổi câu</button></span>
          <label class="wk-cmt"><b>Ưu điểm</b><textarea class="inp" rows="3" data-wu="${f.x.r}">${esc(f.uu)}</textarea></label>
          <label class="wk-cmt"><b>Hạn chế</b><textarea class="inp" rows="2" data-wh="${f.x.r}">${esc(f.hc)}</textarea></label></div>`}
      </div>`).join('') || emptyBox('users', 'Không có tiết nào của giáo viên này')}</div>
    </div>
    <div class="panel-b row gap-s" style="border-top:1px solid var(--line)">
      <button type="button" class="btn primary lg" id="wkCopy" ${done.length ? '' : 'disabled'}>${ic('clip')}Sao chép để dán vào Sheet</button>
      <label class="row gap-s"><input type="checkbox" id="wkZero" ${zero ? 'checked' : ''}> Lớp đủ ghi “0”</label>
    </div>
    ${WK && WK.sheet.allRows.some(x => x.derived || x.teacherOld !== undefined) ? `<div class="panel-b stack" style="gap:8px;border-top:1px solid var(--line)">
      <div><b>Điền các cột còn trống theo TKB của trường</b> <span class="faint">(bấm ô đầu cột rồi Ctrl+Shift+V)</span></div>
      <div class="row gap-s" style="flex-wrap:wrap">
        ${[['date', 'Thứ, ngày'], ['tkb', 'Tiết theo TKB'], ['teacher', 'Giáo viên ký']].map(([k, t]) => { const c = WKL.colClip(WK.sheet, WK.raw, k); return c ? `<button type="button" class="btn" data-wcol="${k}">${ic('clip')}Sao chép cột ${esc(t)} (${c.a1})</button>` : ''; }).join('')}
      </div></div>` : ''}
  </section>
  ${nCls ? genPanel() : ''}`}`;

  $('#wkRead').onclick = async () => {
    const text = $('#wkSrc').value.trim(), b = $('#wkRead'), st = $('#wkStatus');
    b.disabled = true;
    try {
      st.textContent = 'Đang đọc bảng tuần…';
      const src = await wkSync(text, t => { st.textContent = t; });
      if (src.noGid) toast('Link không có “gid” – đang đọc tab đầu tiên. Mở đúng tab tuần rồi sao chép lại link.');
      render();
    } catch (err) {
      b.disabled = false; st.textContent = '';
      if (err.needTkb) { toast('Tab tuần chưa có ngày và tiết – lấy TKB của trường trước, web sẽ đọc lại tab tuần ngay sau đó.'); openSchoolTkb(() => $('#wkRead') ? $('#wkRead').click() : render()); return; }
      if (err.message === 'PRIVATE') ask({ title: 'Không đọc được Sheet qua link', ok: 'Đã hiểu', cancel: 'Đóng', body: '<p>File không mở cho “Bất kỳ ai có đường liên kết”. Cách khác, không cần quyền:</p><p>Mở tab tuần → bấm ô A1 → <b>Ctrl+A</b>, <b>Ctrl+C</b> → dán vào ô link ở trang này → bấm “Đọc bảng tuần”.</p>' });
      else toast((window.eduErrorText ? eduErrorText(err) : err.message) || 'Không đọc được');
    }
  };
  $('#wkAddBooks').onclick = async () => {
    const text = $('#wkBooks').value, got = window.EduSoLop ? window.EduSoLop.parseLinks(text) : [];
    if (!got.length) return toast(/drive\.google\.com\/drive/.test(text) ? 'Đây là link thư mục – cần link từng file FORM QUẢN LÝ LỚP bên trong' : 'Chưa thấy link Google Sheet');
    const st = booksStore(); st.added = [...new Set([...(st.added || []), ...got])]; booksSave(st);
    toast(`Đã thêm ${got.length} sổ lớp`);
    if (WK) { $('#wkStatus').textContent = 'Đang đọc sổ lớp…'; await loadBooks(WK.sheet.school, (n, all) => { const s = $('#wkStatus'); if (s) s.textContent = `Đang đọc sổ lớp ${n}/${all}…`; }); }
    render();
  };
  const readBooks = async (b, only) => {
    b.disabled = true;
    const say = t => { const s = $('#wkBookStatus'); if (s) s.textContent = t; };
    say('Đang đọc sổ lớp…');
    await loadBooks(WK ? WK.sheet.school : S.settings.school, (n, all) => say(`Đang đọc ${n}/${all} tab…`), only);
    if (WK) wkSave();
    render();
  };
  const lb = $('#wkLoadBooks'); if (lb) lb.onclick = () => readBooks(lb);
  const rt = $('#wkRetryTabs'); if (rt) rt.onclick = () => readBooks(rt, new Set(BK.fail.map(f => f.key)));
  $$('[data-gw]', root).forEach(b => b.onclick = () => { UI.wkGen = Math.max(1, genN() + +b.dataset.gw); UI.wkGenOn = curWeek(); saveUI(); render(); });
  const g = $('#wkGen'); if (g) g.onclick = () => genCopy();
  const gx = $('#wkXlsx'); if (gx) gx.onclick = () => genXlsx(gx);
  const gp = $('#wkPush'); if (gp) gp.onclick = () => genPush(gp);
  if (!WK) return;
  $('#wkTeacher').onchange = ev => { WK.teacher = ev.target.value; render(); };
  $('#wkZero').onchange = ev => { UI.wkZero = ev.target.checked; saveUI(); };
  const ed = r => (WK.edit[r] ||= {});
  // Sửa chữ: nhớ ngay trong trang, rời ô thì lưu vào sổ (In/Excel dùng được luôn, khỏi bấm Sao chép)
  $$('[data-wn]', root).forEach(i => { i.oninput = () => { ed(i.dataset.wn).names = i.value; }; i.onchange = () => wkSave(); });
  $$('[data-wu]', root).forEach(i => { i.oninput = () => { ed(i.dataset.wu).uu = i.value; }; i.onchange = () => wkSave(); });
  $$('[data-wh]', root).forEach(i => { i.oninput = () => { ed(i.dataset.wh).hc = i.value; }; i.onchange = () => wkSave(); });
  $$('[data-wt]', root).forEach(b => b.onclick = () => { const o = ed(b.dataset.wt); o.turn = (o.turn || 0) + 1; delete o.uu; delete o.hc; wkSave(); render(); });
  $('#wkCopy').onclick = () => wkCopy();
  $$('[data-wcol]', root).forEach(b => b.onclick = async () => {
    const c = WKL.colClip(WK.sheet, WK.raw, b.dataset.wcol); if (!c) return;
    const ok = await clipWrite('<table>' + c.tsv.split('\n').map(l => `<tr><td>${esc(l)}</td></tr>`).join('') + '</table>', c.tsv);
    if (ok) toast(`Đã sao chép ${c.rows} dòng — dán vào ô ${c.a1}`);
    else modal('Sao chép thủ công', `<p>Bấm vào ô dưới, Ctrl+A, Ctrl+C rồi dán vào ô <b>${c.a1}</b>:</p><textarea class="inp" rows="8" readonly id="colTsv">${esc(c.tsv)}</textarea>`, '<button type="button" class="btn primary" data-close>Xong</button>');
    const ta = $('#colTsv'); if (ta) { ta.focus(); ta.select(); }
  });
}

async function clipWrite(html, tsv) {
  try {
    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([tsv], { type: 'text/plain' }) })]);
      return true;
    }
    if (navigator.clipboard) { await navigator.clipboard.writeText(tsv); return true; }
  } catch { /* trình duyệt chặn */ }
  return false;
}

/** Tiết đã qua của tôi trên bảng tuần → sổ đầu bài (để In/Excel có ngay): tiết có rồi chỉ cập nhật vắng + nhận xét.
    Gọi khi đọc bảng tuần, khi sửa chữ trên trang và khi sao chép. → { fills: Map dòng → [F, G, H], added } */
function wkSave() {
  const zero = UI.wkZero !== false, fills = new Map();
  let added = 0;
  if (!WK) return { fills, added };
  for (const f of wkMine().map(wkFill)) {
    if (f.future) continue;
    const cmt = commentText({ uu: f.uu.trim(), hc: f.hc.trim() });
    fills.set(f.x.r, [...WKL.absentCells(f.absent, f.known, zero), cmt]);
    const patch = { uu: f.uu.trim(), hc: f.hc.trim() };
    if (f.known) { patch.absent = f.absent; patch.noAtt = false; }
    if (f.e) Object.assign(f.e, patch, f.e.lesson ? {} : { lesson: f.x.lesson }, f.e.ppct === '' ? { ppct: f.x.ppct } : {});
    else {
      S.entries.push(Object.assign({ id: uid(), date: f.x.date, cls: f.x.cls, prog: S.programs[0]?.id, buoi: f.x.buoi, tiet: f.x.tiet, ppct: f.x.ppct, lesson: f.x.lesson, absent: [], noAtt: !f.known, teacher: WK.teacher, note: '', off: false }, patch));
      if (!S.classes.includes(f.x.cls)) S.classes.push(f.x.cls), S.classes.sort(cmpClass);
      added++;
    }
  }
  save();
  return { fills, added };
}
/** Đọc bảng tuần + sổ lớp rồi lưu luôn tiết vào sổ (nút Đọc bảng tuần, trang In). onStep(chữ) báo tiến độ. */
async function wkSync(text, onStep) {
  const src = await wkLoad(text);
  if (src.kind === 'link') { UI.wkLink = text; saveUI(); if (S.settings.wkLink !== text) { S.settings.wkLink = text; save(); } } // link lưu cả trong sổ → có trong tệp Sao lưu
  onStep && onStep('Đang đọc sổ lớp…');
  await loadBooks(WK.sheet.school, (n, all) => onStep && onStep(`Đang đọc sổ lớp ${n}/${all}…`));
  return Object.assign(src, wkSave());
}

/** Lưu vào sổ đầu bài rồi sao chép khối F:H. */
async function wkCopy() {
  const { fills, added } = wkSave();
  const blk = WKL.clipBlock(WK.sheet, fills, WK.raw);
  if (!blk) return toast('Không có tiết nào để điền');
  const ok = await clipWrite(blk.html, blk.tsv);
  const open = WK.src ? `<p><a class="btn" target="_blank" rel="noopener" href="${sheetBase(WK.src.id)}/edit#gid=${WK.src.gid}&range=${blk.a1}">Mở Sheet ở ô ${blk.a1}</a></p>` : '';
  const m = modal(ok ? 'Đã sao chép – dán vào Sheet' : 'Sao chép thủ công', `
    <ol style="padding-left:20px;line-height:1.7">
      <li>Mở tab tuần trên Google Sheet, bấm vào ô <b>${blk.a1}</b> (ô “Số lượng” của dòng tiết đầu tiên).</li>
      <li>Bấm <b>Ctrl+Shift+V</b> (dán giá trị – giữ nguyên khung kẻ, cỡ chữ của trường).</li>
    </ol>
    <p class="faint">Vùng dán ${blk.range}: ${blk.mine} tiết của thầy cô; ${blk.rows - blk.mine} dòng của đồng nghiệp giữ nguyên chữ đang có lúc đọc.
      Nếu đồng nghiệp vừa điền sau lúc đọc, bấm “Đọc lại” trước khi sao chép để không ghi đè phần của họ.</p>
    ${open}
    ${ok ? '' : `<p>Trình duyệt chặn sao chép tự động – bấm vào ô dưới, Ctrl+A, Ctrl+C:</p><textarea class="inp" rows="6" readonly id="wkTsv">${esc(blk.tsv)}</textarea>`}
    ${added ? `<p class="faint">Đã lưu thêm ${added} tiết vào sổ đầu bài.</p>` : ''}`,
    '<button type="button" class="btn primary" data-close>Xong</button>');
  const ta = $('#wkTsv', m); if (ta) { ta.focus(); ta.select(); }
}

/* ---------- Tạo bảng tuần mới từ sổ lớp (mọi lớp, mọi GV của trường) ---------- */
/** Tên bài như bảng tuần của trường: "Bài 9: …" theo BÁO GIẢNG, "Ôn tập CĐ1" → "Ôn tập 1". */
function genLesson(cls, s) {
  const L = window.EduSoLop, G = goalList(cls), l = L.lessonOf(s.bai);
  if (l.bai.length) { const g = G.find(x => /^bài\s*\d/i.test(x.name) && L.lessonOf(x.name).bai[0] === l.bai[0]); if (g) return g.name; }
  if (l.review) { const k = /(\d+)\s*$/.exec(s.bai); if (k) return 'Ôn tập ' + k[1]; }
  const g = G.find(x => x.t.includes(s.tiet));
  return g ? g.name.split('\n')[0] : (s.bai || lessonAt(S.programs[0]?.id, cls, s.tiet));
}
function genWeek(n) {
  const dates = weekDates(n), L = window.EduSoLop;
  const classes = Object.entries(BK.cls).map(([cls, b]) => ({ cls, c: b.c }));
  const r = WKL.buildWeek(classes, { dates, tkbOf: genTkb(), lessonOf: genLesson, dateOf: L.dateOf, ref: parseD(dates[0]) });
  for (const x of r.rows) {
    x.past = x.date <= today();
    const a = x.past ? WKL.absentAt(x.c, x.s) : { known: false, names: [] };
    x.absent = a.names.map(name => ({ name, type: 'P' })); x.known = a.known;
    x.cmt = x.past ? commentText(autoComment({ cls: x.cls, date: x.date, tiet: x.s.tiet, lesson: x.lesson, ppct: x.ppct }, a.names.length, x.c.students.length, 0)) : '';
  }
  return Object.assign(r, { n, dates });
}
function genPanel() {
  const n = genN(), g = genWeek(n);
  const per = {};
  g.rows.forEach(x => { const t = x.teacher || '(chưa ghi GV)'; per[t] = (per[t] || 0) + 1; });
  const nPlan = g.rows.filter(x => x.plan).length, nGuess = g.rows.filter(x => x.tkbGuess).length, nNo = g.rows.filter(x => !x.tkb).length;
  const st = booksStore(), hasTkb = !!WK || !!(st.tkb && Object.keys(st.tkb.map || {}).length);
  return `<section class="panel"><div class="panel-h" style="flex-wrap:wrap"><h2>Tạo bảng tuần từ sổ lớp</h2><span class="grow"></span>
      <div class="row gap-s"><button type="button" class="btn icon" data-gw="-1" aria-label="Tuần trước">${ic('left')}</button><b>Tuần ${pad(n)}</b>
      <button type="button" class="btn icon" data-gw="1" aria-label="Tuần sau">${ic('right')}</button></div></div>
    <div class="panel-b">
      <p class="faint" style="margin:0 0 12px">${vnDate(g.dates[0])} – ${vnDate(g.dates[4])} · ${g.rows.length} tiết${Object.keys(per).length ? ' · ' + Object.entries(per).map(([t, k]) => `${esc(t)}: ${k}`).join(' · ') : ''}.
        Ngày + bài theo sổ lớp của điều phối${nPlan ? `; ${nPlan} tiết sổ lớp chưa ghi ngày nên xếp theo lịch hằng tuần của lớp (<span class="tag">dự kiến</span>)` : ''}.
        Tiết TKB ${hasTkb ? 'theo tab tuần đã đọc gần nhất' : 'theo TKB của sổ – đọc 1 tab tuần của trường để lấy đúng tiết'}.</p>
      ${g.undated.length ? `<p><span class="tag warn">Không có tiết</span> Lớp ${g.undated.map(esc).join(', ')}: sổ lớp chưa ghi ngày dạy nào nên chưa biết lịch – nhờ điều phối ghi ô NGÀY rồi bấm Đọc lại sổ lớp.</p>` : ''}
      ${g.rows.length ? `<div class="tw"><table class="t wk-gen"><thead><tr><th>Ngày</th><th>Lớp</th><th>Tiết TKB</th><th class="n">PPCT</th><th>Bài</th><th class="n">Vắng</th><th>GV</th></tr></thead><tbody>
        ${g.rows.map(x => `<tr${x.plan ? ' class="is-plan"' : ''}><td>${thu(x.date)}, ${shortDate(x.date)}${x.plan ? ' <span class="tag" title="Sổ lớp chưa ghi ngày – xếp theo lịch hằng tuần của lớp">dự kiến</span>' : ''}</td><td>${clsBadge(x.cls, true)}</td>
          <td>${!x.tkb ? '<span class="tag warn">?</span>' : x.tkbGuess ? `<span class="tag warn" title="Lớp dạy thứ này lần đầu – lấy theo tiết thứ mấy trong tuần, kiểm tra lại">${esc(x.tkb)}?</span>` : esc(x.tkb)}</td>
          <td class="n">${esc(x.ppct)}</td><td>${esc(x.lesson)}</td><td class="n">${x.past ? (x.known ? x.absent.length : '<span class="faint">–</span>') : ''}</td><td>${esc(x.teacher)}</td></tr>`).join('')}
      </tbody></table></div>
      ${nGuess || nNo ? `<p class="faint" style="margin:10px 0 0">${nGuess ? `${nGuess} ô Tiết TKB có dấu ? là đoán (lớp đổi thứ dạy)` : ''}${nGuess && nNo ? ' · ' : ''}${nNo ? `${nNo} ô chưa biết tiết TKB (để trống khi dán)` : ''}.</p>` : ''}` : emptyBox('grid', 'Sổ lớp chưa có tiết nào trong tuần này')}
    </div>
    ${g.rows.length ? `<div class="panel-b row gap-s" style="border-top:1px solid var(--line)"><button type="button" class="btn primary" id="wkPush">${ic('upload')}Ghi tuần ${pad(n)} vào Google Sheet</button>
      <button type="button" class="btn" id="wkXlsx">${ic('download')}Xuất Excel</button>
      <button type="button" class="btn" id="wkGen">${ic('clip')}Sao chép để dán vào Sheet cũ</button>
      <span class="faint">Ghi thẳng: app tự tạo tab Tuần ${pad(n)} từ tab tuần trước trong Sheet của trường (cài 1 lần). File .xlsx in được ngay (A4 ngang, có quốc hiệu, viền, chữ ký). Cần link Google Sheet: tải file lên Drive → Mở bằng Google Trang tính.</span></div>` : ''}
  </section>`;
}
/** Bảng tuần từ sổ lớp → file Excel định dạng in (js/so-dau-bai/sdb-xlsx.js, ExcelJS tải khi bấm lần đầu). */
async function genXlsx(btn) {
  const zero = UI.wkZero !== false, g = genWeek(genN());
  if (!g.rows.length) return toast('Tuần này chưa có tiết nào');
  const per = {};
  g.rows.forEach(x => { if (x.teacher) per[x.teacher] = (per[x.teacher] || 0) + 1; });
  const meta = (WK && WK.sheet) || {};
  const school = meta.school || S.settings.school || '';
  const data = {
    ubnd: meta.ubnd || '', school, title: meta.title || 'Bảng theo dõi, nhận xét tình hình giảng dạy môn Tin học',
    weekText: `Tuần: ${pad(g.n)} (Từ ngày ${vnDate(g.dates[0])} đến ngày ${vnDate(g.rows.reduce((m, x) => (x.date > m ? x.date : m), g.dates[4]))})`, // có tiết Thứ 7 → ghi đến Thứ 7
    rows: g.rows.map(x => {
      const [absN, absNames] = WKL.absentCells(x.absent, x.past && x.known, zero);
      return { thu: thu(x.date), date: WKL.dmy(x.date), cls: x.cls, tkb: x.tkb, ppct: x.ppct, lesson: x.lesson, absN, absNames, cmt: x.cmt || '', teacher: x.teacher, note: x.plan ? 'Dự kiến' : '' };
    }),
    perTeacher: Object.entries(per), signName: S.settings.teacher || '', fileName: `Bang_tuan_${pad(g.n)}`,
  };
  const old = btn.innerHTML;
  btn.disabled = true; btn.textContent = 'Đang tạo file…';
  try { await window.EduSdbXlsx.exportWeek(data); toast(`Đã tải Bảng tuần ${pad(g.n)} (.xlsx)`); }
  catch (e) { toast((window.eduErrorText ? eduErrorText(e) : e.message) || 'Không tạo được file Excel'); }
  finally { btn.disabled = false; btn.innerHTML = old; }
}
/** Ghi thẳng bảng tuần vào Sheet của trường qua Apps Script gắn Sheet (js/so-dau-bai/apps-script/GhiBangTuan.gs). */
function genPushSetup(then) {
  const cfg = S.settings.wkPush || {};
  const m = modal('Kết nối Google Sheet bảng tuần', `
    <ol style="padding-left:20px;line-height:1.7">
      <li>Mở sổ đầu bài → <b>Tiện ích mở rộng → Apps Script</b> → dấu <b>+</b> cạnh Tệp → Tập lệnh, đặt tên GhiBangTuan, dán mã: <button type="button" class="btn sm" id="wpCode">${ic('clip')}Sao chép mã script</button></li>
      <li>Ở tệp mã cũ, trong hàm <b>doPost</b>, thêm dòng này ngay dưới dòng <code>if (p.action === 'week')</code>:<br><code>if (p.action === 'bangTuan') return out_(sdbBangTuan_(p));</code></li>
      <li>Lưu → <b>Triển khai → Quản lý các bản triển khai</b> → bút chì → Phiên bản mới → Triển khai. Chép URL kết thúc bằng /exec.</li>
    </ol>
    <label class="fld"><span>URL ứng dụng web</span><input class="inp" id="wpUrl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(cfg.url || '')}"></label>
    <label class="fld"><span>Mã bảo vệ (dòng TOKEN trong mã cũ)</span><input class="inp" id="wpTok" value="${esc(cfg.token || '')}"></label>`,
    '<button type="button" class="btn" data-close>Huỷ</button><button type="button" class="btn primary" id="wpSave">Lưu & ghi</button>');
  $('#wpCode', m).onclick = async () => {
    try { const t = await (await fetch('js/so-dau-bai/apps-script/GhiBangTuan.gs', { cache: 'no-cache' })).text(); await navigator.clipboard.writeText(t); toast('Đã sao chép mã – dán vào tệp mới trong Apps Script'); }
    catch { toast('Không tải hoặc không sao chép được mã script'); }
  };
  $('#wpSave', m).onclick = () => {
    const url = $('#wpUrl', m).value.trim(), token = $('#wpTok', m).value.trim();
    if (/docs\.google\.com\/spreadsheets/.test(url)) return toast('Đây là link của Sheet. Cần link ứng dụng web: trong Apps Script bấm Triển khai → Quản lý các bản triển khai → chép URL bắt đầu bằng script.google.com, kết thúc bằng /exec');
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) return toast('URL phải là link ứng dụng web Apps Script, kết thúc bằng /exec');
    if (!token) return toast('Nhập mã bảo vệ');
    S.settings.wkPush = { url, token }; save();
    m.querySelector('[data-close]').click(); then();
  };
}
async function genPush(btn, overwrite) {
  const cfg = S.settings.wkPush;
  if (!cfg || !cfg.url || !cfg.token) return genPushSetup(() => genPush(btn));
  const zero = UI.wkZero !== false, g = genWeek(genN());
  if (!g.rows.length) return toast('Tuần này chưa có tiết nào');
  const per = {};
  g.rows.forEach(x => { if (x.teacher) per[x.teacher] = (per[x.teacher] || 0) + 1; });
  const last = g.rows.reduce((m, x) => (x.date > m ? x.date : m), g.dates[4]);
  const body = {
    action: 'bangTuan', token: cfg.token, n: g.n, overwrite: !!overwrite, total: g.rows.length,
    weekText: `Tuần học thứ ${g.n} (Từ ngày ${WKL.dmy(g.dates[0])} đến ngày ${WKL.dmy(last)})`,
    rows: g.rows.map(x => [WKL.dmy(x.date), x.cls, x.tkb, x.ppct, x.lesson, ...WKL.absentCells(x.absent, x.past && x.known, zero), x.cmt || '', x.teacher, x.plan ? 'Dự kiến' : '']),
    plan: WKL.planBlock(g.rows, g.dates[0]), teachers: Object.entries(per),
  };
  const old = btn.innerHTML;
  btn.disabled = true; btn.textContent = 'Đang ghi vào Sheet…';
  try {
    // text/plain: không preflight CORS; Apps Script trả JSON qua chuyển hướng googleusercontent
    const r = await (await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })).json();
    if (r.exists) {
      const m = modal(`Sheet đã có tab Tuần ${pad(g.n)}`, '<p>Ghi đè tab đó bằng bảng tuần mới? Chữ đã sửa tay trong tab sẽ mất.</p>',
        '<button type="button" class="btn" data-close>Huỷ</button><button type="button" class="btn primary" id="wpOver">Ghi đè</button>');
      $('#wpOver', m).onclick = () => { m.querySelector('[data-close]').click(); genPush(btn, true); };
      return;
    }
    if (!r.ok) {
      if (/mã (kết nối|bảo vệ)/i.test(r.error || '')) { toast(r.error); return genPushSetup(() => genPush(btn)); }
      throw new Error(r.error || 'Apps Script báo lỗi');
    }
    const id = (/\/d\/([\w-]+)/.exec(UI.wkLink || '') || [])[1];
    toast(`Đã ghi ${r.sheet}: ${r.rows} tiết`);
    if (id) window.open(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=${r.gid}`, '_blank', 'noopener');
  } catch (e) {
    if (e instanceof TypeError) return toast('Google chặn yêu cầu: bản triển khai chưa mở cho “Bất kỳ ai”. Vào Triển khai → Quản lý các bản triển khai → bút chì → Ai có quyền truy cập: Bất kỳ ai → Triển khai. Mở thử URL /exec trên trình duyệt phải thấy {"ok":true…}');
    toast('Không ghi được vào Sheet: ' + ((window.eduErrorText ? eduErrorText(e) : e.message) || 'lỗi mạng') + ' – kiểm tra URL /exec (Truy cập: Bất kỳ ai)');
  } finally { btn.disabled = false; btn.innerHTML = old; }
}
async function genCopy() {
  const zero = UI.wkZero !== false, g = genWeek(genN());
  const grid = g.rows.map(x => [WKL.dmy(x.date), x.cls, x.tkb, x.ppct, x.lesson, ...WKL.absentCells(x.absent, x.past && x.known, zero), x.cmt, x.teacher, '']);
  const clip = WKL.gridClip(grid), ok = await clipWrite(clip.html, clip.tsv);
  const plan = WKL.planBlock(g.rows, g.dates[0]);
  const per = {};
  g.rows.forEach(x => { if (x.teacher) per[x.teacher] = (per[x.teacher] || 0) + 1; });
  const foot = [`Tuần: ${pad(g.n)} (Từ ngày ${vnDate(g.dates[0])} đến ngày ${vnDate(g.dates[4])})`, ...Object.entries(per).map(([t, k]) => `Số tiết GV ${t} dạy: ${pad(k)} tiết.`), `Tổng cộng: ${g.rows.length} tiết`].join('\n');
  const m = modal(ok ? `Đã sao chép bảng tuần ${pad(g.n)}` : 'Sao chép thủ công', `
    <ol style="padding-left:20px;line-height:1.7">
      <li>Trên Google Sheet: chuột phải tab tuần trước → <b>Tạo bản sao</b>, đổi tên thành Tuần ${pad(g.n)}.</li>
      <li>Xoá chữ các dòng tiết cũ (từ ô A9 tới cột J của dòng tiết cuối). Bảng mới có <b>${g.rows.length} dòng</b> – thêm/bớt dòng cho khớp.</li>
      <li>Bấm ô <b>A9</b> → <b>Ctrl+Shift+V</b>.</li>
      <li>Sửa dòng tiêu đề tuần và các dòng đếm tiết bên dưới theo khung này:</li>
    </ol>
    <textarea class="inp" rows="${Object.keys(per).length + 2}" readonly>${esc(foot)}</textarea>
    ${g.rows.some(x => !x.tkb || x.tkbGuess) ? `<p class="faint">Kiểm tra ô Tiết TKB của: ${esc(g.rows.filter(x => !x.tkb || x.tkbGuess).map(x => `${x.cls} ${shortDate(x.date)}`).join(', '))} (lớp đổi thứ dạy hoặc chưa có trong tab tuần đã đọc).</p>` : ''}
    ${g.rows.some(x => x.plan) ? '<p class="faint">Tiết “dự kiến”: sổ lớp chưa ghi ngày. Tuần có ngày nghỉ thì xoá dòng của ngày đó.</p>' : ''}
    <p style="margin-top:14px"><b>Khối báo giảng bên phải (ô K8)</b> – ngày đầu tuần, tiết PPCT, bài mỗi khối:</p>
    <div class="row gap-s"><button type="button" class="btn sm" id="wkPlanCopy">${ic('clip')}Sao chép khối K8:M${7 + plan.length}</button><span class="faint">bấm ô K8 → Ctrl+Shift+V</span></div>
    ${ok ? '' : `<p>Trình duyệt chặn sao chép tự động – bấm vào ô dưới, Ctrl+A, Ctrl+C:</p><textarea class="inp" rows="6" readonly id="wkTsv">${esc(clip.tsv)}</textarea>`}`,
    '<button type="button" class="btn primary" data-close>Xong</button>');
  const ta = $('#wkTsv', m); if (ta) { ta.focus(); ta.select(); }
  $('#wkPlanCopy', m).onclick = async () => { const c = WKL.gridClip(plan); toast(await clipWrite(c.html, c.tsv) ? 'Đã sao chép khối báo giảng – dán vào ô K8' : 'Trình duyệt chặn sao chép'); };
}

/** Tiết đã ghi hôm nay → Gọi tên (cùng máy): đúng lớp, bỏ qua bạn vắng, câu hỏi theo bài vừa dạy. */
async function sendToPicker(e) {
  const names = (S.students[e.cls] || []).map(s => s.name);
  let g; try { g = JSON.parse(localStorage.getItem(GOITEN_KEY)) || {}; } catch { g = {}; }
  let hit = null, tiet = 0, level = '';
  try { hit = SRC.rosterHit(await rosterJson(), (S.srcSchool || {})[e.cls] || S.settings.school, e.cls); } catch { /* không đọc được → dán danh sách của sổ */ }
  if (!hit && !names.length) return toast(`Lớp ${e.cls} chưa có danh sách học sinh – lấy ở mục Học sinh trước`);
  const LS = window.EduNamePickerLessons;
  if (LS && window.EduSoLop) {
    try {
      level = LS.levelForClass(e.cls);
      const ppct = await LS.load();
      tiet = SRC.tietForLesson((ppct[level] || {}).periods, e.lesson, window.EduSoLop.lessonOf);
    } catch { tiet = 0; }
  }
  const r = SRC.goitenPatch(g, { names, absent: (e.absent || []).map(a => a.name), hit, tiet, level, day: SRC.goitenDay(new Date()) });
  try { localStorage.setItem(GOITEN_KEY, JSON.stringify(r.g)); } catch { return toast('Không lưu được sang Gọi tên (bộ nhớ trình duyệt bị chặn)'); }
  toast(`Đã gửi lớp ${e.cls} sang Gọi tên: ${r.absent} bạn vắng${tiet ? ' · câu hỏi theo bài này' : ''}${r.miss ? ` · ${r.miss} tên vắng không khớp danh sách` : ''}`);
  window.open('goi-ten.html', 'eduquiz-goiten');
}

/** Nút "Ghi sổ đầu bài" ở Điểm danh: mở đúng sổ của trường rồi mở khung ghi của buổi đó. */
function takeHandoff() {
  if (new URLSearchParams(location.search).get('view') === 'dd') { // diem-danh.html cũ chuyển về đây
    history.replaceState(null, '', location.pathname);
    go('dd'); return;
  }
  if (new URLSearchParams(location.search).get('auto') === '1') { // từ Điểm danh: ghi tự động mọi tiết đã điểm danh trong tuần
    history.replaceState(null, '', location.pathname);
    UI.view = 'home'; saveUI(); render();
    syncAttendance(false).then(() => autoWrite(weekItems(curWeek()).filter(it => it.cls)));
    return;
  }
  if (new URLSearchParams(location.search).get('tkb') === '1') { // từ Điểm danh: chưa có TKB → mở thẳng hộp "Lấy TKB của trường"
    history.replaceState(null, '', location.pathname);
    UI.view = 'tkb'; saveUI(); render(); openSchoolTkb();
    return;
  }
  if (new URLSearchParams(location.search).get('ghi') !== '1') return;
  history.replaceState(null, '', location.pathname);
  let ho = null;
  try { ho = JSON.parse(localStorage.getItem(HANDOFF_KEY)); localStorage.removeItem(HANDOFF_KEY); } catch { }
  if (!ho || Date.now() - ho.at > 10 * 60e3) return;
  ho.cls = normClass(ho.cls);
  if (!isClass(ho.cls)) return toast(`Tên lớp “${ho.cls}” chưa có dạng 3.1 hoặc 3A1 – bấm “Ghi tiết dạy” để ghi tay`);
  goSchool(ho.school);
  ensureClass(ho.cls, ho.school);
  UI.view = 'home'; UI.day = ho.date; saveUI(); render();
  const day = weekItems(weekOf(ho.date)).filter(it => it.date === ho.date), items = day.filter(it => it.cls === ho.cls);
  const it = items.find(x => !x.entry);
  // Tiết lấy từ sổ lớp (TKB không có lớp này hôm đó): đoán lại buổi/tiết với giờ điểm danh Điểm danh vừa gửi kèm (ho.attAt)
  const reguess = (k, self) => guessSlot(ho.date, ho.cls, k, new Set(day.filter(o => o !== self).map(o => o.buoi + '|' + +o.tiet)), ho.attAt);
  if (it) {
    const g = it.sheet && ho.attAt ? reguess(it.sheet - 1, it) : it.guess;
    openEntry({ date: it.date, cls: it.cls, buoi: g ? g.buoi : it.buoi, tiet: g ? g.tiet : it.tiet, prog: it.prog, sheet: it.sheet, guess: g, ho });
  } else if (items.length) openEntry(items[0].entry);
  else { const g = reguess(0, null); openEntry({ date: ho.date, cls: ho.cls, buoi: g.buoi, tiet: g.tiet, sheet: true, guess: g, ho }); }
}

window.addEventListener('edu:ready', ev => {
  const p = (ev.detail && ev.detail.profile) || {}, id = ev.detail && ev.detail.user && ev.detail.user.uid;
  if (id) bindOwner(id);
  // Sổ mới chưa có tên giáo viên → lấy tên tài khoản (hồ sơ auth-guard đã đọc, không đọc thêm)
  if (!S.settings.teacher && p.name) { S.settings.teacher = String(p.name).trim(); save(); }
  render();
  takeHandoff();
});

// Tab khác vừa ghi: nạp lại để không ghi đè bằng bản cũ trong bộ nhớ. Đang mở khung ghi thì không vẽ lại (doSave tự nạp trước khi lưu).
let staleView = false;
const dialogOpen = () => $('#drawer').open || $('#modal').open;
window.addEventListener('storage', ev => {
  if (ev.key === SOLOP_KEY) { solopMemo = sheetMemo = null; staleView = true; }
  if (ev.key === KEY && ev.newValue && !dialogOpen()) { S = load() || S; fixBook(); staleView = true; }
  // Đang ở mục Lịch dạy & điểm danh: khung đó tự ghi bộ nhớ liên tục → không vẽ lại ở đây (vẽ khi chuyển sang mục khác)
  if (staleView && UI.view !== 'dd' && !document.hidden && !dialogOpen()) { staleView = false; render(); }
});
document.addEventListener('visibilitychange', () => { if (staleView && UI.view !== 'dd' && !document.hidden && !dialogOpen()) { staleView = false; render(); } });

render();
