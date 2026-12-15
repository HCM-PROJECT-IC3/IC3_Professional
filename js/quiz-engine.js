/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║         EDUQUIZ IC3 — QUIZ ENGINE UPGRADE MODULE               ║
 * ║  Vanilla JS · Tương thích với cấu trúc index.html hiện có      ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * HƯỚNG DẪN TÍCH HỢP:
 * 1. Xóa khối <script> hiện tại trong index.html
 * 2. Thay bằng: <script src="quiz-engine-upgrade.js"></script>
 *    HOẶC: Copy toàn bộ nội dung file này vào trong thẻ <script> của index.html
 *
 * CÁC CẢI TIẾN SO VỚI VERSION CŨ:
 * ─────────────────────────────────────────────────────────────────
 * Task 1: fetch() quiz_data.json → window.quizRepository (toàn cục)
 * Task 2: Render danh mục + cấp độ + minitest từ JSON
 * Task 3: Xử lý đầy đủ 4 loại câu hỏi (single/multi/truefalse/matching)
 *           - Hiển thị image_file từ thư mục img/
 *           - Nút CÓ/KHÔNG hoặc ĐÚNG/SAI động theo label_true/label_false
 *           - Multi: kiểm tra đúng theo mảng correct (thứ tự không quan trọng)
 * Task 4: Giữ nguyên anti-cheat (tabSwitch, clicks, qTime)
 *           Chấm điểm chính xác theo cấu trúc JSON
 * BONUS:  window.quizRepository — truy xuất toàn cục từ console/devtools
 * ─────────────────────────────────────────────────────────────────
 */

'use strict';

/* ============================================================
   § 0 — GLOBAL QUIZ REPOSITORY (Task 1)
   Sau khi fetch, dữ liệu có thể truy xuất qua window.quizRepository
   ============================================================ */
window.quizRepository = null;

/* ============================================================
   § 0a — FETCH CÓ TIMEOUT + THỬ LẠI
   ────────────────────────────────────────────────────────────
   fetch() trần KHÔNG có timeout mặc định — trên mạng trường học chập
   chờn (wifi đông học sinh, 4G yếu), 1 request bị treo lơ lửng khiến
   màn hình kẹt mãi ở "Đang tải..." không có cách nào thoát ra, học sinh
   tưởng trang bị "sập". Helper này giới hạn thời gian chờ mỗi lần thử
   (AbortController) và tự thử lại 1 lần trước khi thật sự báo lỗi, để
   lỗi mạng tạm thời (1 gói tin rớt) không làm hỏng cả lượt tải.
   ============================================================ */
async function _fetchJsonWithTimeout(url, { cache = 'default', timeoutMs = 12000, retries = 1 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { cache, signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      clearTimeout(timer);
      lastErr = err?.name === 'AbortError'
        ? new Error(`Quá thời gian chờ (${timeoutMs / 1000}s): ${url}`)
        : err;
      // Thử lại NGAY (không delay) — lần đầu thất bại ở mạng trường học
      // thường do nghẽn tức thời, chờ thêm không giúp ích bằng gửi lại
      // request mới; nếu vẫn lỗi ở lần thử cuối mới thực sự throw.
    }
  }
  throw lastErr;
}

/* ============================================================
   § 0b — LAZY DATA LOADING (data/ic3/meta.json + data/ic3/<file>.json)
   ────────────────────────────────────────────────────────────
   Thay vì tải toàn bộ quiz_data.json (~1MB) ngay khi mở trang, ta:
     1. Tải data/ic3/meta.json (vài KB) → đủ để đổ 3 dropdown lobby
        và hiển thị số câu/loại câu hỏi (không cần câu hỏi thật).
     2. Chỉ khi học sinh bấm "Bắt đầu thi", mới tải file câu hỏi đầy
        đủ của ĐÚNG khối đang chọn (data/ic3/<cat>__<level>.json).
     3. Cache lại theo levelKey để đổi qua đổi lại minitest cùng khối
        không phải tải lại.
   Nếu vì lý do nào đó không tìm thấy meta.json (vd. dự án cũ chưa
   chạy scripts/split-quiz-data.py), tự động rơi về cách cũ: tải
   nguyên quiz_data.json — đảm bảo không phá vỡ trang đang chạy.
   ============================================================ */
const _levelCache   = new Map(); // "CAT__LV" → { minitests: {...} }   (bộ nhớ RAM, mất khi reload — KHÔNG lưu localStorage nữa, nên sửa file JSON là lần tải trang kế tiếp thấy ngay, không cần xoá cache tay)
const _levelPending  = new Map(); // "CAT__LV" → Promise                (chống fetch trùng khi bấm nhanh)

function _levelKey(catId, levelId) {
  return `${catId}__${levelId}`;
}

/**
 * Tải đầy đủ câu hỏi của 1 level, trả về { minitests }.
 * Thứ tự ưu tiên (mỗi bước chỉ tải đúng 1 lần, không tải thừa):
 *   1. _levelCache      — đã có sẵn trong RAM của lần thi trước đó cùng phiên (mất khi reload trang)
 *   2. fetch data/ic3/<file>.json — file gọn theo từng khối (lazy-load thật sự), luôn tải MỚI từ mạng
 *   3. quizFullData / quiz_data.json — chỉ dùng khi dự án chưa split dữ liệu
 * _levelPending đảm bảo nếu học sinh đổi qua đổi lại dropdown thật nhanh,
 * cùng 1 khối không bị gọi fetch() song song nhiều lần.
 *
 * LƯU Ý: trước đây có thêm 1 lớp cache bền trong localStorage (còn sống qua
 * nhiều lần ghé trang, chỉ hết hạn khi đổi field "version" trong meta.json).
 * Lớp này đã bị gỡ bỏ — vì khi sửa trực tiếp file JSON câu hỏi
 * (vd. chỉnh lại toạ độ % của câu hotspot) mà không tự tay cập nhật
 * "version" trong meta.json, trình duyệt vẫn âm thầm phát dữ liệu CŨ từ
 * localStorage, khiến tưởng như sửa hoài không lên. Giờ mỗi lần tải trang
 * mới sẽ luôn fetch() thẳng từ file JSON hiện tại trên server.
 */
async function _fetchLevelData(catId, levelId) {
  const key = _levelKey(catId, levelId);
  if (_levelCache.has(key)) return _levelCache.get(key);
  if (_levelPending.has(key)) return _levelPending.get(key); // đang tải rồi → chờ chung 1 promise

  const promise = (async () => {
    // ── lazy-load file gọn theo khối (dự án đã chạy split-quiz-data.py) ──
    const metaLevel = _findMetaLevel(catId, levelId);
    if (metaLevel?.file) {
      try {
        // 'no-cache' (không phải 'no-store'): luôn hỏi lại máy chủ nên vẫn thấy bản mới ngay, nhưng file
        // không đổi chỉ tốn 1 phản hồi 304 vài trăm byte — đỡ quota truyền tải của host (Firebase Hosting 360 MB/ngày).
        return await _fetchJsonWithTimeout(`data/ic3/${metaLevel.file}`, { cache: 'no-cache' });
      } catch (err) {
        console.warn(`[EduQuiz] Không tải được data/ic3/${metaLevel.file}, dùng dữ liệu rỗng`, err.message);
      }
    }

    // quiz_data.json (bản gộp cũ 04/09, ~3MB, đã lỗi thời so với data/ic3)
    // đã bị gỡ khỏi dự án — không còn bước dự phòng tải cả file nặng đó.
    return { minitests: {} };
  })();

  _levelPending.set(key, promise);
  const result = await promise;
  _levelCache.set(key, result);
  _levelPending.delete(key);
  return result;
}

/* ============================================================
   § 0c — LAZY-LOAD TỪNG MINITEST RIÊNG (thay vì cả file level)
   ────────────────────────────────────────────────────────────
   File data/ic3/<CAT>__<LV>.json gộp CHUNG mọi minitest của 1 khối
   (7 chủ đề + 8 "Tiết N" + 35 "Bài N") — sau khi thêm bộ "Theo Tên bài"
   cho cả 35 bài × 6 khối, mỗi file này nặng 0.5-1.2MB dù học sinh chỉ
   chọn ĐÚNG 1 bài (~15 câu, thường chỉ 10-50KB thật sự cần dùng). Học
   sinh mạng chậm/4G trường học phải tải cả file nặng đó trước khi được
   vào thi → đúng kiểu "file nặng, dễ lag/đứng hình" mà cần tối ưu.

   Khắc phục: scripts/split-minitests tách SẴN mỗi minitest ra 1 file
   JSON riêng nhỏ (data/ic3/minitests/<cat>_<lv>/<slug>.json), kèm 1
   file mục lục data/ic3/minitests-manifest.json ánh xạ
   "CAT__LV" → { "Tên minitest": "đường dẫn file nhỏ" }. Học sinh chọn
   minitest nào, CHỈ tải đúng file nhỏ đó — nhanh hơn 10-50 LẦN so với
   tải cả file level cho trường hợp phổ biến nhất (chọn 1 bài cụ thể).

   AN TOÀN NGƯỢC: nếu thiếu manifest, thiếu entry, hay fetch file nhỏ
   lỗi (404/mạng) — tự động rơi về _fetchLevelData() (cách cũ, luôn
   đúng) để không bao giờ làm học sinh KHÔNG vào thi được chỉ vì thiếu
   bước build. "Tổng hợp"/"Tổng hợp Vui" vẫn cần toàn bộ CÁC CHỦ ĐỀ
   THẬT (không cần Tiết N/Bài N) nên fetch song song đúng các file chủ
   đề nhỏ, vẫn nhẹ hơn nhiều so với tải cả file level.
   ============================================================ */
let _minitestManifestPromise = null;
function _loadMinitestManifest() {
  if (!_minitestManifestPromise) {
    _minitestManifestPromise = _fetchJsonWithTimeout('data/ic3/minitests-manifest.json', { cache: 'no-cache', timeoutMs: 8000 })
      .catch(() => ({})); // manifest là tối ưu "nice-to-have" — lỗi thì rơi về _fetchLevelData(), không chặn học sinh
  }
  return _minitestManifestPromise;
}

const _minitestCache = new Map(); // "CAT__LV__Tên minitest" → Promise<question[]>

/**
 * Tải CHỈ đúng 1 minitest (nhẹ) thay vì cả file level (nặng). Luôn trả
 * về mảng câu hỏi (rỗng nếu không tìm thấy ở cả 2 nguồn).
 */
async function _fetchMinitestQuestions(catId, levelId, name) {
  const cacheKey = `${catId}__${levelId}__${name}`;
  if (_minitestCache.has(cacheKey)) return _minitestCache.get(cacheKey);

  const promise = (async () => {
    try {
      const manifest = await _loadMinitestManifest();
      const relPath  = manifest?.[_levelKey(catId, levelId)]?.[name];
      if (relPath) {
        return await _fetchJsonWithTimeout(`data/ic3/${relPath}`, { cache: 'default', timeoutMs: 8000 });
      }
    } catch (err) {
      console.warn(`[EduQuiz] Không tải được minitest tách nhỏ cho "${name}", rơi về file level đầy đủ:`, err.message);
    }
    // ── Rơi về cách cũ: tải cả file level rồi lọc đúng minitest ──
    const fullLevel = await _fetchLevelData(catId, levelId);
    return fullLevel?.minitests?.[name] || [];
  })();

  _minitestCache.set(cacheKey, promise);
  return promise;
}

/**
 * Tải song song ĐÚNG các minitest "chủ đề thật" (loại Tiết N/Bài N) để
 * ghép bài "Tổng hợp"/"Tổng hợp Vui" — dùng meta.json (đã có sẵn trong
 * State.quizData, không cần fetch gì thêm) để biết DANH SÁCH tên chủ đề
 * trước, rồi mới tải đúng các file nhỏ tương ứng.
 */
async function _fetchTopicsForMix(catId, levelId) {
  const lv = _findCategory(catId)?.levels?.find(l => l.id === levelId);
  const topicNames = Object.keys(lv?.minitests || {}).filter(_isRealTopic);
  const entries = await Promise.all(topicNames.map(async (name) => [name, await _fetchMinitestQuestions(catId, levelId, name)]));
  return Object.fromEntries(entries);
}

/* § 5b — ĐỀ GIÁO VIÊN SOẠN (index.html?de=..., xem js/custom-exam-codec.js)
   Tải song song đúng các minitest nguồn (file tĩnh, 0 lượt Firestore) rồi
   lấy câu theo uid, đúng thứ tự giáo viên sắp. Câu nào đã bị xoá khỏi
   ngân hàng thì bỏ qua (đề vẫn làm được với các câu còn lại). */
async function _fetchCustomExamQuestions(ce) {
  const names = [...new Set(ce.items.filter((it) => !it.custom).map((it) => it.mt))];
  const lists = await Promise.all(names.map((n) => _fetchMinitestQuestions(ce.cat, ce.level, n)));
  const byKey = new Map();
  names.forEach((n, i) => (lists[i] || []).forEach((q) => { if (q.uid) byKey.set(`${n}\u0000${q.uid}`, q); }));
  // Link đề cũ trỏ tên bộ đã đổi (vd "Tiết 3" trước 10/2026, câu chuyển chủ đề) → tìm theo uid trong cả khối.
  const lost = ce.items.filter((it) => !it.custom && !byKey.has(`${it.mt}\u0000${it.uid}`));
  if (lost.length) {
    const block = await _fetchLevelData(ce.cat, ce.level).catch(() => null);
    const byUid = new Map();
    Object.values(block?.minitests || {}).forEach((list) => (list || []).forEach((q) => { if (q?.uid && !byUid.has(q.uid)) byUid.set(q.uid, q); }));
    lost.forEach((it) => { const q = byUid.get(it.uid); if (q) byKey.set(`${it.mt}\u0000${it.uid}`, q); });
  }
  // Câu giáo viên tự soạn: nội dung nằm sẵn trong link, đã escape ở
  // EduCustomExam.toEngineQuestion() (link ai cũng tạo được).
  const qs = ce.items.map((it, i) => (it.custom
    ? window.EduCustomExam.toEngineQuestion(it.custom, i)
    : byKey.get(`${it.mt}\u0000${it.uid}`))).filter(Boolean);
  if (qs.length < ce.items.length) {
    console.warn(`[EduQuiz] Đề giáo viên soạn: ${ce.items.length - qs.length} câu không còn trong ngân hàng, đã bỏ qua.`);
  }
  return qs;
}

async function _readCustomExamFromUrl() {
  try {
    const code = new URLSearchParams(location.search).get('de');
    if (!code || !window.EduCustomExam) return;
    State.customExam = await window.EduCustomExam.decode(code);
    if (!State.customExam) alert('Link đề không hợp lệ hoặc đã bị cắt mất 1 phần — hãy xin lại link từ giáo viên.');
  } catch (e) { /* URL lạ — bỏ qua, vào lobby bình thường */ }
}

/**
 * Tải trước (prefetch) ĐÚNG minitest đang được chọn sẵn trong dropdown,
 * ngay khi học sinh vừa chọn xong category/level (hoặc đổi lựa chọn
 * minitest) — tận dụng thời gian họ gõ tên/lớp/trường để tải ngầm, giúp
 * lúc bấm "Bắt đầu thi" gần như tức thì. Chỉ prefetch đúng 1 file nhỏ
 * (không phải cả file level) — nhẹ hơn hẳn bản cũ. Không throw lỗi ra
 * ngoài vì đây chỉ là tối ưu UX, không phải luồng chính.
 */
function _prefetchLevelData(catId, levelId, minitestName) {
  if (!catId || !levelId || !minitestName) return;
  if (minitestName === RANDOM_MIX_KEY || minitestName === RANDOM_MIX_PLAY_KEY) return; // mix tải lúc "Bắt đầu" là đủ
  _fetchMinitestQuestions(catId, levelId, minitestName).catch(() => {});
}

function _findMetaLevel(catId, levelId) {
  const cat = State.quizData?.categories?.find(c => c.id === catId);
  return cat?.levels?.find(l => l.id === levelId);
}

/**
 * State.quizData.minitests[name] có thể là:
 *  - mảng câu hỏi đầy đủ  → [{ type, question, ... }, ...]   (chế độ fallback/quiz_data.json)
 *  - object thống kê gọn  → { count: 45, types: { single: 11, ... } } (chế độ meta.json lazy-load)
 * 2 hàm dưới giúp phần render lobby dùng chung 1 code cho cả 2 dạng.
 */
function _mtCount(mt) {
  if (!mt) return 0;
  return Array.isArray(mt) ? mt.length : (mt.count || 0);
}
function _mtTypeCounts(mt) {
  if (!mt) return {};
  if (Array.isArray(mt)) {
    const counts = {};
    mt.forEach(q => { counts[q.type] = (counts[q.type] || 0) + 1; });
    return counts;
  }
  return mt.types || {};
}

/* ============================================================
   § 1b — MINITEST "TỔNG HỢP" (random, chia đều theo chủ đề)
   Không đụng tới quiz_data.json / data/ic3/*.json — chỉ trộn ở
   phía client mỗi lần học sinh bấm "Bắt đầu thi", nên luôn mới
   ngẫu nhiên và không cần chạy lại split-quiz-data.py.
   ============================================================ */
const RANDOM_MIX_KEY   = '__RANDOM_MIX__';
// "Tổng hợp Vui" — CÙNG bộ câu hỏi/CÙNG cách trộn với "Tổng hợp" ở
// trên (buildRandomMixQuestions), chỉ khác: cứ mỗi ~1/3 chặng đường lại
// chèn 1 màn mini-game nhanh (kiểu "power-up" giữa các round của
// Wayground/Quizizz) để đổi không khí — xem § 9b GAME BREAK bên dưới.
const RANDOM_MIX_PLAY_KEY = '__RANDOM_MIX_PLAY__';
const RANDOM_MIX_TOTAL_DEFAULT = 40; // fallback nếu không tra được số câu chuẩn bên dưới

/* ============================================================
   § 1c — CHẾ ĐỘ LÀM BÀI: ÔN LUYỆN vs KIỂM TRA
   2 chế độ dùng chung TOÀN BỘ bộ đề hiện có (Spark/IC3/MOS × LV1-3 ×
   Theo Tên bài/Ôn tập theo tiết/Kiểm tra theo tiết/Theo chủ đề/Tổng hợp) — không tách dữ liệu
   riêng, chỉ khác cách tính giờ khi vào làm bài:
     - 'practice' (Ôn luyện) → không giới hạn thời gian, không auto-nộp.
     - 'test'     (Kiểm tra) → đếm ngược theo State.testDurationMinutes
       (mặc định 50 phút, chọn được ở #examDurationToggle trong index.html
       — 35/45/50 phút hoặc nhập tay số phút khác để khớp đúng tiết học
       thật, KHÔNG còn cố định 50 phút cho mọi cấp như trước). Xem
       initLobby() § "Thời gian làm bài".
   ============================================================ */

// Số câu "Tổng hợp" theo ĐÚNG chuẩn đề thi thật (khớp bảng số câu/thời gian
// chính thức của từng khối) — key = "<categoryId>__<levelId>", vd "IC3__LV1".
const RANDOM_MIX_COUNTS = {
  'Spark__LV1': 31,
  'Spark__LV2': 36,
  'Spark__LV3': 42,
  'IC3__LV1':   45,
  'IC3__LV2':   45,
  'IC3__LV3':   40,
};

/** Lấy số câu "Tổng hợp" chuẩn cho đúng catId/levelId, fallback về mặc định nếu không có trong bảng. */
function _randomMixTotalFor(catId, levelId) {
  return RANDOM_MIX_COUNTS[`${catId}__${levelId}`] ?? RANDOM_MIX_TOTAL_DEFAULT;
}

function _shuffleArr(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Bộ theo TIẾT ÔN trong PPCT từng khối (scripts/generate-review-minitests.js, chỉ câu All Key):
//   "Ôn tập 1 (Tiết 11): …", "Luyện thi — Bài ôn số 1 (…)" → nhóm "Ôn tập theo tiết"
//   "Kiểm tra HK1 (Tiết 24)"                              → nhóm "Kiểm tra theo tiết"
// Đều trộn từ 7 chủ đề gốc nên KHÔNG phải 1 chủ đề thật — loại khỏi mọi chỗ tính "chia đều theo
// chủ đề" (nếu không, bài "Tổng hợp" sẽ tưởng có hơn 7 chủ đề, chia sai tỉ lệ).
// "Tiết N" = tên bộ cũ (trước 10/2026), giữ để lịch sử/link cũ vẫn được nhận ra.
const LESSON_KEY_RE = /^Tiết \d+$/;
const REVIEW_KEY_RE = /^(Ôn tập|Luyện thi)\s/;
const TEST_KEY_RE = /^Kiểm tra\s/;
// "Ôn tập cuối khóa — Tiết 1…8" (cũng chỉ câu All Key): Tiết 1–4 phủ đủ, Tiết 5–8 đề tổng hợp — nhóm riêng
const FINAL_KEY_RE = /^Ôn tập cuối khóa\s/;
// "Bài N. Tên bài" — bộ CỦNG CỐ bám sát 1 bài giảng (file Củng cố của giáo viên) — chỉ để
// dạy/luyện trên lớp: không trộn vào Tổng hợp/Ôn tập/Kiểm tra, không làm ở chế độ Kiểm tra.
const BAI_NAME_RE = /^Bài \d+[.:]/;
function _isRealTopic(name) {
  return !LESSON_KEY_RE.test(name) && !BAI_NAME_RE.test(name) && !REVIEW_KEY_RE.test(name) && !TEST_KEY_RE.test(name);
}

/**
 * Trộn câu hỏi TỔNG HỢP: chia đều số câu cho từng chủ đề (7 chủ đề IC3),
 * nếu 1 chủ đề không đủ câu thì phần thiếu được san sẻ ngẫu nhiên
 * cho các chủ đề khác còn dư (để vẫn cố gắng đạt đủ tổng số mong muốn).
 * @param {Object} minitestsFull - { "1. Căn bản...": [câu hỏi...], ... } (mảng ĐẦY ĐỦ, không phải bản đếm gọn)
 * @param {number} totalWanted   - tổng số câu muốn lấy
 * @returns {Array} mảng câu hỏi đã trộn ngẫu nhiên, sẵn sàng đưa vào prepareQuestions()
 */
function buildRandomMixQuestions(minitestsFull, totalWanted) {
  const topics = Object.keys(minitestsFull || {}).filter(_isRealTopic);
  if (topics.length === 0) return [];

  const avail = {};
  topics.forEach(t => { avail[t] = (minitestsFull[t] || []).length; });

  const base = Math.floor(totalWanted / topics.length);
  let remainder = totalWanted - base * topics.length;

  const want = {};
  topics.forEach(t => { want[t] = base; });
  _shuffleArr(topics).forEach(t => {
    if (remainder > 0) { want[t] += 1; remainder--; }
  });

  // Chủ đề không đủ câu → dồn phần thiếu, san sẻ lại cho chủ đề còn dư chỗ
  let deficit = 0;
  topics.forEach(t => {
    if (want[t] > avail[t]) { deficit += want[t] - avail[t]; want[t] = avail[t]; }
  });
  let guard = 0;
  while (deficit > 0 && guard < 1000) {
    guard++;
    const spare = topics.filter(t => avail[t] > want[t]);
    if (spare.length === 0) break;
    for (const t of _shuffleArr(spare)) {
      if (deficit <= 0) break;
      if (avail[t] > want[t]) { want[t] += 1; deficit--; }
    }
  }

  let pool = [];
  topics.forEach(t => {
    // _topic: để màn kết quả thống kê đúng/sai theo từng chủ đề (§ 19b).
    pool = pool.concat(_shuffleArr(minitestsFull[t] || []).slice(0, want[t]).map(q => Object.assign({}, q, { _topic: t })));
  });
  return _shuffleArr(pool);
}

/* ============================================================
   § 1 — STATE
   Giữ nguyên cấu trúc State để không phá vỡ anti-cheat
   ============================================================ */
const State = {
  quizData:  null,   // alias → window.quizRepository
  questions: [],
  answers:   {},     // qi → value (string | string[] | {j: 'true'|'false'})
  flags:     new Set(),
  // Ôn luyện: câu đã bấm "Kiểm tra đáp án" — qi → 'correct' | 'incorrect'. Mỗi câu kiểm tra ĐÚNG 1 lần, sau đó khoá đáp án
  // (không cho chọn lại rồi kiểm tra tiếp tới khi đúng). Lưu cùng bài làm dở (autosave) nên tải lại trang vẫn khoá.
  checked:   {},
  current:   0,
  timer:     null,
  timeLeft:  3000,
  // Mặc định 'practice' (Ôn luyện) — đa số học sinh vào để ôn lại sau
  // buổi học chứ không phải thi thật, để mặc định 'test' (Kiểm tra) buộc
  // hiện thêm khối "Thời gian làm bài" + cam kết chống gian lận ngay từ
  // đầu là thừa thao tác cho trường hợp phổ biến nhất. Khớp với nút
  // "Ôn luyện" đang mang class is-active trong index.html — đổi 1 trong 2
  // chỗ mà quên chỗ kia sẽ làm UI và State lệch nhau ngay lần tải đầu.
  examMode:  'practice', // 'practice' (không giới hạn giờ) | 'test' (đếm ngược, xem testDurationMinutes) — xem #examModeToggle
  testDurationMinutes: 50, // thời lượng "Kiểm tra" (phút) — chọn được ở #examDurationToggle, xem initLobby()
  matching:  {},     // qi → { left: right }
  matchSel:  {},
  hotspot:   {},     // qi → Set<areaId> đã bấm chọn
  list:      {},     // qi → { itemIndex: chosenOptionText }        (type = "list")
  classify:  {},     // qi → { itemText: zoneLabel }                (type = "classify")
  ordering:  {},     // qi → [itemText, ...] thứ tự hiện tại         (type = "ordering")
  fillblank: {},     // qi → { blankIndex: chosenText }             (type = "dragfill" | "selectfill")
  session:   {},
  // Đề giáo viên tự soạn (index.html?de=..., xem js/custom-exam-codec.js
  // + § 5b) — null = học sinh tự chọn bài như bình thường.
  customExam: null,
};

/* ============================================================
   § 1b — AUTOSAVE TIẾN ĐỘ BÀI ĐANG LÀM
   ────────────────────────────────────────────────────────────
   Trước đây State.answers/flags/timeLeft... chỉ tồn tại trong biến JS
   — F5, mất mạng, crash trình duyệt hay hết pin giữa bài KIỂM TRA làm
   mất trắng toàn bộ, học sinh phải làm lại từ đầu (không có cách nào
   khôi phục). Nay tự lưu định kỳ vào localStorage (không dùng
   sessionStorage vì cần sống sót cả qua trường hợp tắt máy đột ngột,
   không chỉ F5 trong cùng 1 tab).

   CHỈ lưu 1 bài đang làm tại 1 thời điểm dưới 1 KEY CỐ ĐỊNH — đúng bản
   chất "1 học sinh làm 1 bài trên 1 máy tại 1 thời điểm" — hoàn toàn
   TÁCH BIỆT với 'eduquiz_records' (lịch sử các bài ĐÃ NỘP, không đụng
   tới ở đây).
   ============================================================ */
const INPROGRESS_KEY = 'eduquiz_inprogress_v1';
const INPROGRESS_MAX_AGE_MS = 8 * 60 * 60 * 1000; // quá 8 giờ coi như đã bỏ dở hẳn, không hỏi lại nữa

/** Lưu (best-effort) toàn bộ tiến độ đang làm — gọi từ nhiều điểm nhỏ (điều
 * hướng câu, đánh dấu, mỗi vài giây khi đang đếm giờ) chứ không phải mỗi
 * lần chọn đáp án riêng lẻ theo từng loại câu hỏi, để không phải sửa lại
 * toàn bộ các hàm xử lý đáp án theo từng type. */
function saveInProgress() {
  // `State.submitted` chặn 1 bug thật đã bắt được khi test: sau khi nộp
  // bài, State.session vẫn còn nguyên (dùng để hiện màn kết quả) nên nếu
  // học sinh load lại trang NGAY SAU KHI NỘP, sự kiện 'beforeunload' (lưới
  // an toàn cuối) sẽ chạy saveInProgress() lần nữa và VÔ TÌNH TẠO LẠI
  // đúng bản autosave vừa bị clearInProgress() xoá trong submitExam() —
  // khiến lần mở trang kế tiếp lại hỏi "làm tiếp?" một bài ĐÃ NỘP XONG.
  if (!State.session || !State.session.startTime || !State.questions?.length || State.submitted) return;
  if (State.session.isRetry) return; // § 19b — "Luyện lại câu sai" không cần khôi phục
  try {
    const snapshot = {
      v: 1,
      savedAt: Date.now(),
      examMode: State.examMode,
      testDurationMinutes: State.testDurationMinutes,
      questions: State.questions, // đã shuffle sẵn — PHẢI lưu nguyên để answers khớp đúng thứ tự option khi khôi phục
      answers:   State.answers,
      flags:     [...State.flags],
      checked:   State.checked,
      current:   State.current,
      timeLeft:  State.timeLeft,
      matching:  State.matching,
      matchSel:  State.matchSel,
      hotspot:   Object.fromEntries(Object.entries(State.hotspot).map(([k, v]) => [k, v instanceof Set ? [...v] : v])),
      list:      State.list,
      classify:  State.classify,
      ordering:  State.ordering,
      fillblank: State.fillblank,
      session: Object.assign({}, State.session, {
        gameBreaksDone: [...(State.session.gameBreaksDone || [])],
      }),
    };
    localStorage.setItem(INPROGRESS_KEY, JSON.stringify(snapshot));
  } catch (e) {
    // Đầy dung lượng / bị chặn (chế độ ẩn danh)... — autosave là
    // "best effort", KHÔNG được làm hỏng trải nghiệm làm bài nếu thất bại.
    console.warn('[EduQuiz] Autosave tiến độ thất bại (không ảnh hưởng bài đang làm):', e.message);
  }
}

function clearInProgress() {
  try { localStorage.removeItem(INPROGRESS_KEY); } catch (e) { /* không sao — key sẽ tự bị ghi đè ở lần lưu kế tiếp */ }
}

/** Đọc bản autosave — tự dọn key nếu JSON hỏng thay vì để lỗi (hoặc trạng
 * thái "không nạp được") lặp lại âm ỉ ở mọi lần mở trang sau đó. */
function _readInProgress() {
  let raw;
  try { raw = localStorage.getItem(INPROGRESS_KEY); } catch (e) { return null; }
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.questions) || !data.questions.length || !data.session) {
      throw new Error('sai định dạng (thiếu questions/session)');
    }
    return data;
  } catch (e) {
    console.warn('[EduQuiz] Bản autosave tiến độ bị hỏng, đã dọn:', e.message);
    clearInProgress();
    return null;
  }
}

/**
 * Gọi từ initLobby() (SAU khi lobby đã dựng xong bình thường — xem chú
 * thích ở nơi gọi) — nếu phát hiện 1 bài đang làm dở còn "mới", hỏi học
 * sinh có muốn làm tiếp không, rồi khôi phục toàn bộ State và nhảy thẳng
 * vào màn hình thi nếu đồng ý.
 * @returns {boolean} true nếu đã khôi phục và chuyển sang màn hình thi.
 */
function tryResumeInProgress() {
  const data = _readInProgress();
  if (!data) return false;
  if (Date.now() - (data.savedAt || 0) > INPROGRESS_MAX_AGE_MS) {
    clearInProgress();
    return false;
  }

  const s = data.session || {};
  const minutesLeft = Number.isFinite(data.timeLeft) && data.timeLeft !== Infinity
    ? Math.max(0, Math.round(data.timeLeft / 60))
    : null;
  const msg = `Phát hiện bài làm dở dang:\n"${s.minitest || ''}" — ${s.studentName || ''} (${s.studentClass || ''})` +
    (minutesLeft !== null ? `\nCòn khoảng ${minutesLeft} phút.` : '') +
    `\n\nBấm OK để LÀM TIẾP, hoặc Cancel để bỏ qua và bắt đầu bài mới.`;
  if (!confirm(msg)) {
    clearInProgress();
    return false;
  }

  // ── Khôi phục State ────────────────────────────────────────
  State.questions = data.questions;
  State.answers   = data.answers || {};
  State.flags     = new Set(data.flags || []);
  State.checked   = (data.checked && typeof data.checked === 'object') ? data.checked : {};
  State.current   = data.current || 0;
  State.submitted = false; // § 1b — đang làm tiếp, chưa nộp, cho phép autosave tiếp
  State.timeLeft  = data.timeLeft;
  State.examMode  = data.examMode || 'test';
  State.testDurationMinutes = data.testDurationMinutes || State.testDurationMinutes;
  State.matching  = data.matching  || {};
  State.matchSel  = data.matchSel  || {};
  State.hotspot   = Object.fromEntries(Object.entries(data.hotspot || {}).map(([k, v]) => [k, new Set(v)]));
  State.list      = data.list      || {};
  State.classify  = data.classify  || {};
  State.ordering  = data.ordering  || {};
  State.fillblank = data.fillblank || {};
  State.session   = Object.assign({}, s, {
    gameBreaksDone: new Set(s.gameBreaksDone || []),
  });

  document.getElementById('lobby').style.display  = 'none';
  document.getElementById('exam').style.display   = 'flex';
  document.getElementById('result').style.display = 'none';
  document.getElementById('adminEntryLink')?.style.setProperty('display', 'none');

  const info = document.getElementById('topbarInfo');
  if (info) info.innerHTML = `<i class="fa-solid fa-user"></i> ${_acEscapeHtml(s.studentName)} · ${_acEscapeHtml(s.studentClass)} · ${_acEscapeHtml(s.minitest)}`;

  buildSidebar();
  renderQuestion(State.current);
  startTimer();
  if (State.examMode === 'test') acStartGuard();
  return true;
}

// Lưới an toàn cuối cùng: đóng tab/đóng trình duyệt cũng cố lưu 1 lần
// (không hiện hộp thoại xác nhận nào — chỉ tranh thủ ghi state trước khi
// unload, tách biệt hoàn toàn với listener 'beforeunload' chống gian lận
// ở trên vốn chỉ lo dọn tab-heartbeat, nhiều listener cùng loại vẫn chạy
// độc lập bình thường).
window.addEventListener('beforeunload', saveInProgress);

/* ============================================================
   § 2 — ANTI-CHEAT: VISIBILITY & CLICK TRACKING  (Task 4)
   Giữ nguyên 100% logic chống gian lận
   ============================================================ */
document.addEventListener('visibilitychange', () => {
  if (!State.session.startTime) return;
  if (document.hidden) {
    State.session.tabSwitches++;
    flushQTime(State.current);
  } else {
    State.session.qStart[State.current] = Date.now();
    // § Nhóm C — đồng hồ đã neo theo timerEndAt (Date.now()) nên tick kế
    // tiếp TỰ ĐỘNG đúng dù tab vừa bị ẩn bao lâu; đồng bộ lại NGAY khi
    // quay lại tab chỉ để số hiển thị không đợi tới tick giây kế tiếp
    // mới cập nhật (thuần UX, không ảnh hưởng tính đúng của thời gian).
    if (State.timerEndAt && State.examMode === 'test') {
      State.timeLeft = Math.max(0, Math.round((State.timerEndAt - Date.now()) / 1000));
      updateTimerDisplay();
    }
  }
});

window.addEventListener('blur', () => {
  if (State.session.startTime) flushQTime(State.current);
  // Mất focus cửa sổ (kể cả khi KHÔNG đổi tab — vd. alt-tab sang app khác
  // như điện thoại kết nối qua Link to Windows, ChatGPT desktop...) — tín
  // hiệu bổ sung riêng cho chế độ "Kiểm tra", xem § 2b bên dưới.
  if (_AC.active) State.session.appSwitches = (State.session.appSwitches || 0) + 1;
});

function flushQTime(qi) {
  const t = State.session.qStart?.[qi];
  if (!t) return;
  State.session.qTimes[qi] = (State.session.qTimes[qi] || 0) + Math.round((Date.now() - t) / 1000);
  delete State.session.qStart[qi];
}

function beginQTime(qi) {
  flushQTime(State.current);
  State.session.qStart[qi] = Date.now();
}

/* ============================================================
   § 2b — ANTI-CHEAT NÂNG CAO — CHỈ ÁP DỤNG CHẾ ĐỘ "KIỂM TRA"
   ────────────────────────────────────────────────────────────
   Giới hạn thành thật: đây là 1 trang web thuần chạy trong trình duyệt,
   KHÔNG có quyền hệ điều hành. Một số hành vi (vd. dùng ĐIỆN THOẠI/máy
   ảnh rời chụp màn hình rồi hỏi Google Lens/ChatGPT) xảy ra HOÀN TOÀN
   BÊN NGOÀI trình duyệt — không có API web nào phát hiện hay chặn được.
   Với nhóm này, hệ thống chỉ có thể:
     1. Bắt cam kết (checkbox) trước khi vào thi (xem #antiCheatPledge).
     2. Dán watermark tên/lớp/giờ làm bài để TRUY VẾT nếu ảnh bị phát tán.
     3. Ghi nhận các tín hiệu gián tiếp (mất focus, mở nhiều tab, thoát
        toàn màn hình, mở DevTools...) làm CĂN CỨ để giáo viên xem xét
        thủ công — không phải bằng chứng tuyệt đối chỉ dựa 1 mình nó.
   Những gì CHẶN ĐƯỢC thật sự (vì xảy ra trong chính trang này): mở
   ≥2 tab/cửa sổ trang này cùng lúc, thoát toàn màn hình, copy/paste,
   chuột phải, in trang, vài phím tắt DevTools.
   ============================================================ */

const _AC = {
  active:        false,
  multiTabTimer: null,
  devtoolsTimer: null,
  wasDevtoolsOpen: false,
};

/** Escape HTML tối thiểu cho nội dung chèn vào khối khoá màn hình
 * (_acShowLock) — nội dung hiện tại đều do chính code tạo ra (không có
 * input tự do từ học sinh), nhưng vẫn escape cho chắc. */
function _acEscapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// "Có mặt trên trang" — MỌI tab đang mở index.html (bất kể đang ở lobby
// hay đang thi) tự ghi nhịp tim vào localStorage để tab khác biết. Chạy
// SUỐT vòng đời trang (không chỉ lúc thi) vì chi phí rất nhẹ (1 lần
// đọc/ghi localStorage mỗi 2s) — nhờ vậy lúc bấm "Bắt đầu thi" (Kiểm
// tra) là phát hiện được NGAY nếu đã có sẵn 1 tab khác mở từ trước,
// không cần đợi tab kia cũng đang thi.
const SITE_TAB_HEARTBEAT_KEY = 'eduquiz_site_tabs';
const SITE_TAB_HEARTBEAT_MS  = 2000;
const SITE_TAB_STALE_MS      = 6000;
const _siteTabId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function _acReadTabMap() {
  try { return JSON.parse(localStorage.getItem(SITE_TAB_HEARTBEAT_KEY) || '{}'); }
  catch { return {}; }
}
function _acWriteTabMap(map) {
  try { localStorage.setItem(SITE_TAB_HEARTBEAT_KEY, JSON.stringify(map)); } catch {}
}
function _acPruneStale(map) {
  const now = Date.now();
  Object.keys(map).forEach(id => { if (now - (map[id] || 0) > SITE_TAB_STALE_MS) delete map[id]; });
  return map;
}
function _acBeat() {
  const map = _acPruneStale(_acReadTabMap());
  map[_siteTabId] = Date.now();
  _acWriteTabMap(map);
}
function _acOtherTabCount() {
  return Object.keys(_acPruneStale(_acReadTabMap())).filter(id => id !== _siteTabId).length;
}
_acBeat();
setInterval(_acBeat, SITE_TAB_HEARTBEAT_MS);
window.addEventListener('beforeunload', () => {
  const map = _acReadTabMap();
  delete map[_siteTabId];
  _acWriteTabMap(map);
});
// 'storage' chỉ nổ ở CÁC TAB KHÁC (không nổ ở tab vừa ghi) → phát hiện
// gần như tức thì thay vì phải đợi tick định kỳ của _acStartMultiTabWatch().
window.addEventListener('storage', (e) => {
  if (e.key !== SITE_TAB_HEARTBEAT_KEY || !_AC.active) return;
  const others = _acOtherTabCount();
  if (others > 0) _acFlagMultiTab(others); else _acHideLock('multitab');
});

function _acFlagMultiTab(otherCount) {
  State.session.multiTabHits = (State.session.multiTabHits || 0) + 1;
  _acShowLock('multitab', {
    icon:  '<i class="fa-solid fa-clone"></i>',
    title: 'Phát hiện mở nhiều tab/cửa sổ',
    message: `Hệ thống phát hiện trang IC3 đang mở ở ${otherCount + 1} tab/cửa sổ cùng lúc. ` +
              `Vui lòng đóng bớt, chỉ giữ lại đúng 1 tab đang làm bài để tiếp tục.`,
    actionLabel: 'Tôi đã đóng các tab khác',
    onAction: () => {
      const others = _acOtherTabCount();
      if (others > 0) {
        showNotification('Vẫn còn tab khác đang mở. Vui lòng đóng hết rồi thử lại.', 'warning');
      } else {
        _acHideLock('multitab');
      }
    },
  });
}

function _acStartMultiTabWatch() {
  const others = _acOtherTabCount();
  if (others > 0) _acFlagMultiTab(others);
  _AC.multiTabTimer = setInterval(() => {
    if (!_AC.active) return;
    const n = _acOtherTabCount();
    if (n > 0) _acFlagMultiTab(n); else _acHideLock('multitab');
  }, SITE_TAB_HEARTBEAT_MS);
}
function _acStopMultiTabWatch() {
  clearInterval(_AC.multiTabTimer);
  _AC.multiTabTimer = null;
}

/** Yêu cầu vào toàn màn hình — PHẢI gọi ngay trong hàm xử lý click (trước
 * bất kỳ await nào) vì Fullscreen API chỉ cho phép khi còn "user gesture"
 * gần đó, xem onStartExamClick(). */
function _acRequestFullscreen() {
  const el  = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  try { req?.call(el)?.catch?.(() => {}); } catch {}
}
function _acExitFullscreen() {
  const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
  try { if (document.fullscreenElement) exit?.call(document)?.catch?.(() => {}); } catch {}
}
function _acOnFullscreenChange() {
  if (!_AC.active) return;
  if (!document.fullscreenElement) {
    State.session.fullscreenExits = (State.session.fullscreenExits || 0) + 1;
    _acShowLock('fullscreen', {
      icon:  '<i class="fa-solid fa-desktop"></i>',
      title: 'Bạn đã thoát toàn màn hình',
      message: `Bài Kiểm tra yêu cầu làm bài ở chế độ toàn màn hình. ` +
                `Đã ghi nhận ${State.session.fullscreenExits} lần thoát.`,
      actionLabel: 'Quay lại toàn màn hình',
      onAction: () => { _acRequestFullscreen(); },
    });
  } else {
    _acHideLock('fullscreen');
  }
}
function _acStartFullscreenWatch() {
  document.addEventListener('fullscreenchange', _acOnFullscreenChange);
  document.addEventListener('webkitfullscreenchange', _acOnFullscreenChange);
  // Nếu trình duyệt/thiết bị không hỗ trợ Fullscreen API (vd Safari iOS)
  // thì document.fullscreenElement luôn undefined → không ép được, bỏ qua
  // êm re thay vì khoá nhầm học sinh dùng thiết bị không hỗ trợ.
}
function _acStopFullscreenWatch() {
  document.removeEventListener('fullscreenchange', _acOnFullscreenChange);
  document.removeEventListener('webkitfullscreenchange', _acOnFullscreenChange);
}

/** Heuristic phát hiện DevTools đang mở: khi DevTools "docked" (ghim vào
 * cửa sổ trình duyệt thay vì tách rời), chênh lệch outerWidth/Height so
 * với innerWidth/Height sẽ tăng vọt. Không bắt được DevTools tách cửa sổ
 * rời hoàn toàn, nhưng đó là đánh đổi chấp nhận được cho 1 tín hiệu miễn
 * phí, không cần thư viện ngoài. */
function _acStartDevtoolsWatch() {
  _AC.wasDevtoolsOpen = false;
  _AC.devtoolsTimer = setInterval(() => {
    if (!_AC.active) return;
    const wDiff = window.outerWidth  - window.innerWidth;
    const hDiff = window.outerHeight - window.innerHeight;
    const open  = wDiff > 160 || hDiff > 160;
    if (open && !_AC.wasDevtoolsOpen) {
      State.session.devtoolsHits = (State.session.devtoolsHits || 0) + 1;
      showNotification('Phát hiện dấu hiệu mở DevTools/công cụ kiểm tra mã nguồn — đã ghi nhận vi phạm.', 'warning');
    }
    _AC.wasDevtoolsOpen = open;
  }, 2000);
}
function _acStopDevtoolsWatch() {
  clearInterval(_AC.devtoolsTimer);
  _AC.devtoolsTimer = null;
}

/** Khoá 1 số phím tắt hay dùng để lấy/lộ đề: copy, in, lưu trang, xem mã
 * nguồn, DevTools, PrintScreen. Không thể chặn tuyệt đối (vd DevTools mở
 * qua menu chuột phải "Kiểm tra"/đã tắt chuột phải riêng bên dưới, hoặc
 * phím tắt hệ điều hành như Win+Shift+S không lọt tới trình duyệt), chỉ
 * là lớp cản + ghi nhận thêm. */
function _acOnKeydown(e) {
  if (!_AC.active) return;
  const key = e.key;
  const ctrlOrMeta = e.ctrlKey || e.metaKey;
  const isDevtoolsCombo =
    key === 'F12' ||
    (ctrlOrMeta && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(key)) ||
    (ctrlOrMeta && ['U', 'u'].includes(key));
  const isCopyPrintSave =
    ctrlOrMeta && !e.shiftKey && ['C', 'c', 'X', 'x', 'P', 'p', 'S', 's'].includes(key);
  const isPrintScreen = key === 'PrintScreen';

  if (!isDevtoolsCombo && !isCopyPrintSave && !isPrintScreen) return;

  e.preventDefault();
  e.stopPropagation();
  State.session.shortcutBlocks = (State.session.shortcutBlocks || 0) + 1;
  if (isPrintScreen) {
    showNotification('Đã ghi nhận thao tác chụp màn hình (Print Screen) trong lúc Kiểm tra.', 'warning');
  } else {
    showNotification('Thao tác này bị khoá trong lúc Kiểm tra.', 'warning');
  }
}
function _acBindKeyGuards() { document.addEventListener('keydown', _acOnKeydown, true); }
function _acUnbindKeyGuards() { document.removeEventListener('keydown', _acOnKeydown, true); }

/** Khoá chuột phải + copy/cut trong PHẠM VI màn hình thi (#exam) — không
 * đụng tới dragstart vì các câu dạng kéo-thả (dragfill/classify/matching)
 * dùng đúng cơ chế HTML5 drag-and-drop này để trả lời. */
function _acOnContextMenu(e) {
  if (!_AC.active) return;
  e.preventDefault();
  showNotification('Không dùng chuột phải trong lúc Kiểm tra.', 'warning');
}
function _acOnCopyCut(e) {
  if (!_AC.active) return;
  e.preventDefault();
  showNotification('Không sao chép nội dung trong lúc Kiểm tra.', 'warning');
}
function _acBindCopyGuards() {
  const examEl = document.getElementById('exam');
  examEl?.addEventListener('contextmenu', _acOnContextMenu);
  examEl?.addEventListener('copy', _acOnCopyCut);
  examEl?.addEventListener('cut', _acOnCopyCut);
}
function _acUnbindCopyGuards() {
  const examEl = document.getElementById('exam');
  examEl?.removeEventListener('contextmenu', _acOnContextMenu);
  examEl?.removeEventListener('copy', _acOnCopyCut);
  examEl?.removeEventListener('cut', _acOnCopyCut);
}

function _acOnBeforePrint() {
  if (!_AC.active) return;
  State.session.printAttempts = (State.session.printAttempts || 0) + 1;
  showNotification('Không thể in bài Kiểm tra (xem @media print trong style.css).', 'warning');
}

/** Cảnh báo native của trình duyệt khi học sinh cố đóng tab/reload lúc
 * đang Kiểm tra — không chặn được tuyệt đối (học sinh vẫn có thể bấm
 * "Rời khỏi trang"), nhưng là rào cản hợp lệ duy nhất mà Web API cho
 * phép (không có API nào chặn đóng tab hoàn toàn, kể cả để chống gian
 * lận). */
function _acOnBeforeUnloadWarn(e) {
  if (!_AC.active) return;
  e.preventDefault();
  e.returnValue = '';
}

/** Watermark tên/lớp/giờ làm bài — 1 dòng chữ nhỏ, mờ, đặt gọn ở góc dưới
 * trái màn hình thi (không đè lên câu hỏi/nút bấm). KHÔNG ngăn được việc
 * chụp ảnh màn hình (điện thoại/máy ảnh rời), chỉ giúp TRUY VẾT nguồn nếu
 * ảnh bị phát tán ra ngoài — đổi lại ĐÚNG 1 dòng nhỏ, không rối mắt, không
 * che nội dung (bản trộn kín màn hình trước đây gây rối, đã bỏ theo phản
 * hồi thực tế). */
function _acMountWatermark() {
  const examEl = document.getElementById('exam');
  if (!examEl) return;
  let wm = document.getElementById('examWatermark');
  if (!wm) {
    wm = document.createElement('div');
    wm.id = 'examWatermark';
    wm.className = 'exam-watermark';
    wm.setAttribute('aria-hidden', 'true');
    examEl.appendChild(wm);
  }
  const s     = State.session;
  const stamp = new Date().toLocaleString('vi-VN');
  wm.textContent = `${s.studentName || ''} · ${s.studentClass || ''} · ${stamp}`;
}
function _acUnmountWatermark() {
  document.getElementById('examWatermark')?.remove();
}

/** Khối khoá màn hình dùng chung cho vi phạm "thoát toàn màn hình" và
 * "mở nhiều tab" — che kín thao tác bài thi cho tới khi khắc phục. */
function _acShowLock(kind, opts) {
  let el = document.getElementById(`acLock-${kind}`);
  if (el) {
    const msgEl = el.querySelector('.ac-lock-msg');
    if (msgEl) msgEl.textContent = opts.message;
    return;
  }
  el = document.createElement('div');
  el.id = `acLock-${kind}`;
  el.className = 'modal-overlay ac-lock-overlay';
  el.innerHTML = `
    <div class="modal-box ac-lock-box">
      <h3>${opts.icon} ${_acEscapeHtml(opts.title)}</h3>
      <p class="ac-lock-msg">${_acEscapeHtml(opts.message)}</p>
      <button type="button" class="ac-lock-action">${_acEscapeHtml(opts.actionLabel)}</button>
    </div>`;
  el.querySelector('.ac-lock-action').addEventListener('click', () => opts.onAction?.());
  document.body.appendChild(el);
}
function _acHideLock(kind) {
  document.getElementById(`acLock-${kind}`)?.remove();
}

/** Bật toàn bộ lớp bảo vệ trên — gọi từ startExam() SAU KHI đã chuyển
 * sang màn hình thi (#exam hiển thị), CHỈ khi State.examMode === 'test'. */
function acStartGuard() {
  if (_AC.active) return; // đã bật rồi (vd double-click nút Bắt đầu) → khỏi bật lại
  _AC.active = true;
  State.session.appSwitches     = 0;
  State.session.fullscreenExits = 0;
  State.session.multiTabHits    = 0;
  State.session.devtoolsHits    = 0;
  State.session.shortcutBlocks  = 0;
  State.session.printAttempts   = 0;

  document.getElementById('exam')?.classList.add('exam-locked');
  _acMountWatermark();
  _acStartMultiTabWatch();
  _acStartFullscreenWatch();
  _acStartDevtoolsWatch();
  _acBindKeyGuards();
  _acBindCopyGuards();
  window.addEventListener('beforeprint', _acOnBeforePrint);
  window.addEventListener('beforeunload', _acOnBeforeUnloadWarn);
}

/** Tắt toàn bộ lớp bảo vệ — gọi khi nộp bài (submitExam/autoSubmit) hoặc
 * thoát ngang giữa chừng (backToLobby). An toàn khi gọi nhiều lần. */
function acStopGuard() {
  if (!_AC.active) return;
  _AC.active = false;
  _acStopMultiTabWatch();
  _acStopFullscreenWatch();
  _acStopDevtoolsWatch();
  _acUnbindKeyGuards();
  _acUnbindCopyGuards();
  window.removeEventListener('beforeprint', _acOnBeforePrint);
  window.removeEventListener('beforeunload', _acOnBeforeUnloadWarn);
  _acHideLock('fullscreen');
  _acHideLock('multitab');
  _acUnmountWatermark();
  document.getElementById('exam')?.classList.remove('exam-locked');
  _acExitFullscreen();
}

/* ============================================================
   § 3 — LOAD DATA  (Task 1 — Fetch + window.quizRepository)
   ============================================================ */

/**
 * Nạp dữ liệu từ quiz_data.json vào window.quizRepository và State.quizData.
 * Nếu fetch thất bại → dùng DEMO_DATA dự phòng.
 */
async function loadData() {
  // Hiển thị trạng thái loading (nếu cần)
  _setLoadingState(true);

  try {
    // ── Ưu tiên: meta.json nhẹ (vài KB) để dựng lobby ─────────
    const meta = await _fetchJsonWithTimeout('data/ic3/meta.json', { cache: 'no-cache' }); // luôn kiểm bản mới; không đổi → 304

    window.quizRepository = meta;
    State.quizData = meta;

    console.info(
      `%c[EduQuiz] meta.json nạp thành công (lazy-load câu hỏi theo khối)!`,
      'color:#00c9a0;font-weight:700'
    );
    _logRepositorySummary(meta);

  } catch (err) {
    // ── Dự phòng: dữ liệu demo để trang không trắng (mạng hỏng/thiếu file).
    //    quiz_data.json cũ (~3MB, lỗi thời) đã gỡ — không tải nữa.
    console.warn('[EduQuiz] ⚠ Không tải được data/ic3/meta.json. Dùng DEMO_DATA.', err.message);
    window.quizRepository = DEMO_DATA;
    State.quizData = DEMO_DATA;
  }

  _setLoadingState(false);
  await _readCustomExamFromUrl();
  initLobby();
}

/** In tóm tắt cấu trúc dữ liệu ra console để debug dễ hơn */
function _logRepositorySummary(data) {
  let totalQ = 0;
  data.categories?.forEach(cat => {
    cat.levels?.forEach(lv => {
      Object.values(lv.minitests || {}).forEach(mt => { totalQ += _mtCount(mt); });
    });
  });
  const categories = data.categories?.map(c => c.name).join(', ');
  console.info(
    `%c[EduQuiz] ${data.categories?.length} danh mục · ${totalQ} câu hỏi\n` +
    `  Danh mục: ${categories}\n` +
    `  Truy xuất tại: window.quizRepository`,
    'color:#6c63ff'
  );
}

function _setLoadingState(isLoading) {
  const btn = document.getElementById('btnStart');
  if (!btn) return;
  if (isLoading) {
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tải dữ liệu...';
    btn.disabled = true;
  }
  // Trạng thái enabled/disabled sau load sẽ do refreshMeta() quyết định
}

/* ============================================================
   § 4 — LOBBY: RENDER MENU  (Task 2)
   Tự động sinh danh sách Category → Level → Minitest từ JSON
   ============================================================ */

function initLobby() {
  const catSel   = document.getElementById('categorySelect');
  const lvlSel   = document.getElementById('levelSelect');
  const mtSel    = document.getElementById('minitestSelect');
  const modeWrap = document.getElementById('mtModeToggle');

  // ── Chế độ làm bài: Ôn luyện (không giới hạn giờ) / Kiểm tra (đếm ngược,
  // thời lượng chọn ở #examDurationToggle) ── Áp dụng cho MỌI bộ đề bên
  // dưới (không lọc/ẩn Chương trình-Cấp độ-Minitest nào cả) — chỉ đổi cách
  // tính giờ lúc bấm "Bắt đầu thi", xem startExam() và startTimer().
  const examModeWrap   = document.getElementById('examModeToggle');
  const examTestBtn    = document.getElementById('examModeTestBtn');
  const pledgeWrap      = document.getElementById('antiCheatPledgeWrap');
  const pledgeCheckbox  = document.getElementById('antiCheatPledge');
  const durationWrap    = document.getElementById('examDurationWrap');
  const durationToggle  = document.getElementById('examDurationToggle');
  const durationCustom  = document.getElementById('examDurationCustom');

  // Đổi nhãn nút "Kiểm tra — N phút/bài" theo đúng số phút đang chọn, thay
  // vì để cứng "50 phút" như bản cũ (giờ có thể là 35/45/tuỳ chỉnh).
  const applyExamDurationLabel = () => {
    if (examTestBtn) {
      // 2 dòng (tên chế độ to + số phút nhỏ) — khớp nút "Ôn luyện" trong index.html.
      examTestBtn.innerHTML = `<i class="fa-solid fa-stopwatch"></i> <b>Kiểm tra</b><small>${State.testDurationMinutes} phút/bài</small>`;
    }
  };

  // Chọn 1 mốc thời gian (giới hạn 5-180 phút để tránh gõ nhầm số âm/số
  // khổng lồ) — dùng chung cho cả bấm nút preset lẫn gõ tay ở "Tuỳ chỉnh".
  const setExamDuration = (minutes) => {
    const n = Math.min(180, Math.max(5, parseInt(minutes, 10) || 50));
    State.testDurationMinutes = n;
    applyExamDurationLabel();
  };

  if (durationToggle) {
    durationToggle.querySelectorAll('.mt-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        durationToggle.querySelectorAll('.mt-mode-btn').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (btn.dataset.duration === 'custom') {
          durationCustom.hidden = false;
          durationCustom.value = durationCustom.value || State.testDurationMinutes;
          durationCustom.focus();
          setExamDuration(durationCustom.value);
        } else {
          durationCustom.hidden = true;
          setExamDuration(btn.dataset.duration);
        }
      });
    });
  }
  durationCustom?.addEventListener('input', () => setExamDuration(durationCustom.value));
  applyExamDurationLabel();

  // Cam kết chống gian lận VÀ khối chọn thời gian chỉ áp dụng/hiện ở chế độ
  // "Kiểm tra" — ẩn hẳn ở "Ôn luyện" vì không có ràng buộc/đếm giờ gì.
  // refreshMeta() (khai báo bên dưới) đọc lại checkbox này mỗi lần chạy để
  // bật/tắt nút "Bắt đầu".
  const applyExamModeUI = () => {
    if (pledgeWrap) pledgeWrap.hidden = State.examMode !== 'test';
    if (durationWrap) durationWrap.hidden = State.examMode !== 'test';
  };

  if (examModeWrap) {
    applyExamModeUI();
    examModeWrap.querySelectorAll('.mt-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.examMode;
        if (mode === State.examMode) return;
        State.examMode = mode;
        examModeWrap.querySelectorAll('.mt-mode-btn').forEach(b => {
          b.classList.toggle('is-active', b.dataset.examMode === mode);
        });
        // Đổi qua lại chế độ → bắt tick lại cam kết từ đầu, tránh trường
        // hợp tick sẵn ở Kiểm tra rồi lỡ tay đổi đi đổi lại vẫn coi là hợp lệ.
        if (pledgeCheckbox) pledgeCheckbox.checked = false;
        applyExamModeUI();
        refreshMeta();
      });
    });
  }
  // Bọc trong arrow function (thay vì truyền thẳng refreshMeta) vì
  // refreshMeta được khai báo (const) ở PHÍA DƯỚI trong cùng hàm này —
  // truyền thẳng tên hàm ở đây sẽ đọc biến ngay lập tức và dính lỗi TDZ
  // "Cannot access 'refreshMeta' before initialization". Bọc closure thì
  // chỉ đọc biến LÚC checkbox đổi (đã chắc chắn refreshMeta tồn tại).
  pledgeCheckbox?.addEventListener('change', () => refreshMeta());

  // Bộ "Bài N" (câu Củng cố theo bài học) chỉ để dạy/luyện trên lớp → khoá chế độ "Kiểm tra"
  // khi đang chọn nhóm "Bài học" của Spark/IC3 (MOS chỉ có bộ "Bài N" nên không khoá).
  // Đề giáo viên soạn (?de=) tự chốt chế độ → không đụng tới. Nút mờ là đủ, không thêm dòng giải thích.
  const applyBaiLock = (lock) => {
    if (!examModeWrap || State.customExam) return;
    const testBtn = examModeWrap.querySelector('[data-exam-mode="test"]');
    if (lock && State.examMode === 'test') examModeWrap.querySelector('[data-exam-mode="practice"]')?.click();
    if (testBtn) {
      testBtn.disabled = lock; testBtn.title = lock ? 'Bài học chỉ làm ở chế độ Ôn luyện' : '';
      // Lý do nằm ngay trong nút (không thêm dòng chữ bên dưới)
      const sm = testBtn.querySelector('small');
      if (sm) sm.textContent = lock ? 'Không có ở Bài học' : `${State.testDurationMinutes} phút/bài`;
    }
  };

  // "Chế độ" đang chọn ở khối chọn Minitest — nhớ giữa các lần đổi Level
  // (nếu vẫn còn hợp lệ) để không giật lại chế độ mặc định mỗi lần bấm
  // chọn linh tinh. 'bai' (Bài học — củng cố đúng 1 bài vừa học) làm
  // mặc định khi có sẵn; cấp/chương trình nào chưa có bộ "Bài N" thì
  // rơi về modes[0].
  let mtMode = 'bai';

  // ── Đổ danh mục (categories) ───────────────────────────────
  catSel.innerHTML = '';
  (State.quizData?.categories || []).forEach(cat => {
    const opt = new Option(cat.name, cat.id);
    // Màu theo category nếu có
    if (cat.color) opt.style.color = cat.color;
    catSel.appendChild(opt);
  });

  // ── Hàm cập nhật Level khi đổi Category ───────────────────
  const refreshLevels = () => {
    const cat = _findCategory(catSel.value);
    lvlSel.innerHTML = '';
    (cat?.levels || []).forEach(lv => {
      lvlSel.appendChild(new Option(lv.name, lv.id));
    });
    refreshMinitests();
    _prefetchLevelData(catSel.value, lvlSel.value, mtSel.value); // tải ngầm ĐÚNG minitest đang chọn sẵn, trước khi bấm "Bắt đầu thi"
  };

  // ── Hàm cập nhật Minitest khi đổi Level ───────────────────
  // Chọn theo 2 BƯỚC thay vì 1 dropdown dài: bấm nút "chế độ" (Theo Tên
  // bài / Ôn tập · Kiểm tra theo tiết / Theo chủ đề / Tổng hợp) để LỌC trước, select
  // bên dưới chỉ hiện đúng nhóm đó (tối đa 8 dòng thay vì 16) — dễ thao
  // tác hơn hẳn trên di động, không phải cuộn 1 danh sách dài để tìm
  // đúng mục.
  const refreshMinitests = () => {
    const cat = _findCategory(catSel.value);
    const lv  = cat?.levels?.find(l => l.id === lvlSel.value);

    const minitests   = lv?.minitests || {};
    // Bỏ bộ chưa có câu nào (vd MOS Excel "Bài 1" còn trống) — chọn vào chỉ ra bài làm rỗng.
    const allNames    = Object.keys(minitests).filter(n => _mtCount(minitests[n]) > 0);
    // Sắp theo đúng thứ tự số bài (Bài 5, Bài 6, Bài 7, …) thay vì thứ tự
    // xuất hiện ngẫu nhiên trong JSON, để select bên dưới đọc từ trên
    // xuống là đúng mạch chương trình.
    const baiNames    = allNames.filter(n => BAI_NAME_RE.test(n))
      .sort((a, b) => (parseInt(a.match(/\d+/)?.[0], 10) || 0) - (parseInt(b.match(/\d+/)?.[0], 10) || 0));
    // Ôn tập / Kiểm tra theo tiết: giữ thứ tự trong file (đã xếp theo tiết PPCT)
    const finalNames  = allNames.filter(n => FINAL_KEY_RE.test(n) || LESSON_KEY_RE.test(n));
    const reviewNames = allNames.filter(n => REVIEW_KEY_RE.test(n) && !FINAL_KEY_RE.test(n));
    const testNames   = allNames.filter(n => TEST_KEY_RE.test(n));
    const topicNames  = allNames.filter(_isRealTopic);

    // "Tổng hợp" — random chia đều các CHỦ ĐỀ THẬT (KHÔNG tính "Tiết N"
    // hay "Bài N. …" là 1 chủ đề — xem _isRealTopic).
    const totalAvail = topicNames.reduce((s, n) => s + _mtCount(minitests[n]), 0);
    const mixWanted  = topicNames.length > 1
      ? Math.min(_randomMixTotalFor(catSel.value, lvlSel.value), totalAvail)
      : 0;

    // 4 nhóm, xếp theo lộ trình: Bài học (củng cố ngay sau buổi học) → Ôn tập
    // (theo tiết PPCT + cuối khóa, câu All Key) → Kiểm tra theo tiết → Chủ đề
    // (7 chủ đề + bài trộn). Trong mỗi nhóm, <optgroup> tách các loại bài.
    const modes = [];
    const grp = (label, names) => ({ label, names });
    if (baiNames.length) modes.push({ id: 'bai', label: '<i class="fa-solid fa-graduation-cap"></i> Bài học', groups: [grp('', baiNames)] });
    if (reviewNames.length || finalNames.length) modes.push({ id: 'lesson', label: '<i class="fa-solid fa-flag-checkered"></i> Ôn tập', groups: [
      grp(finalNames.length && reviewNames.length ? 'Ôn tập theo tiết' : '', reviewNames),
      grp('Ôn tập cuối khóa', finalNames),
    ] });
    if (testNames.length) modes.push({ id: 'exam', label: '<i class="fa-solid fa-file-signature"></i> Kiểm tra', groups: [grp('', testNames)] });
    // "Tổng hợp Vui" cần ít nhất 6 câu để chia được 3 chặng kèm mini-game (xem _computeGameBreakPoints).
    const mixNames = mixWanted > 0 ? (mixWanted >= 6 ? [RANDOM_MIX_KEY, RANDOM_MIX_PLAY_KEY] : [RANDOM_MIX_KEY]) : [];
    if (topicNames.length) modes.push({ id: 'topic', label: '<i class="fa-solid fa-book-open"></i> Chủ đề', groups: [
      grp(mixNames.length ? 'Từng chủ đề' : '', topicNames),
      grp('Trộn nhiều chủ đề', mixNames),
    ] });

    // Giữ nguyên chế độ đang chọn nếu Level mới vẫn có (vd đổi Level
    // trong cùng Chương trình, vẫn có "Ôn tập theo tiết") — không thì rơi về
    // chế độ đầu tiên sẵn có (vd MOS không có "Ôn tập theo tiết").
    if (!modes.find(m => m.id === mtMode)) mtMode = modes[0]?.id;

    const renderModeButtons = () => {
      modeWrap.innerHTML = modes.map(m =>
        `<button type="button" class="mt-mode-btn${m.id === mtMode ? ' is-active' : ''}" data-mode="${m.id}">${m.label}</button>`
      ).join('');
      // Chỉ 1 chế độ (vd MOS chỉ có "Theo chủ đề") → ẩn hẳn thanh nút,
      // không cần bấm chọn khi chẳng có gì để lọc.
      modeWrap.hidden = modes.length <= 1;
      modeWrap.querySelectorAll('.mt-mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (btn.dataset.mode === mtMode) return;
          mtMode = btn.dataset.mode;
          renderModeButtons();
          renderOptions();
        });
      });
    };

    // Nhãn ngắn trong ô chọn: bỏ phần đã có ở tên nhóm (optgroup) và chữ chỉ người soạn đề cần.
    const optionLabel = (name, group) => {
      if (name === RANDOM_MIX_KEY) return `Tổng hợp ${topicNames.length} chủ đề (${mixWanted} câu)`;
      if (name === RANDOM_MIX_PLAY_KEY) return `Tổng hợp Vui — có mini-game (${mixWanted} câu)`;
      let text = name;
      if (group && FINAL_KEY_RE.test(name)) {
        text = name.replace(FINAL_KEY_RE, '').replace(/^—\s*/, '')
          .replace(/phủ đủ câu All Key\s*\((phần [^)]+)\)/, '$1')
          .replace(/(đề tổng hợp)\s+\d+\s+câu/, '$1');
      }
      return text.replace(/\s*\(\d+\s*câu\)\s*$/i, '');
    };

    const renderOptions = () => {
      mtSel.innerHTML = '';
      const mode = modes.find(m => m.id === mtMode);
      applyBaiLock(mtMode === 'bai' && topicNames.length > 0);
      (mode?.groups || []).forEach(g => {
        if (!g.names.length) return;
        // new Option(...) chỉ render chữ thuần — không nhét icon được.
        const parent = g.label ? mtSel.appendChild(Object.assign(document.createElement('optgroup'), { label: g.label })) : mtSel;
        g.names.forEach(name => parent.appendChild(new Option(optionLabel(name, g.label), name)));
      });
      refreshMeta();
    };

    renderModeButtons();
    renderOptions();
  };

  // ── Cập nhật chip thống kê + nút Bắt đầu ──────────────────
  const refreshMeta = () => {
    const cat = _findCategory(catSel.value);
    const lv  = cat?.levels?.find(l => l.id === lvlSel.value);
    const isRandomMix = mtSel.value === RANDOM_MIX_KEY || mtSel.value === RANDOM_MIX_PLAY_KEY;
    // Học sinh vừa đổi sang 1 minitest cụ thể khác (vd đổi "Bài 5" →
    // "Bài 9") → tranh thủ tải ngầm luôn file nhỏ của lựa chọn MỚI, không
    // đợi đến lúc bấm "Bắt đầu thi" mới tải.
    _prefetchLevelData(catSel.value, lvlSel.value, mtSel.value);
    const minitests   = lv?.minitests || {};
    const mt    = isRandomMix ? null : minitests[mtSel.value];
    const count = State.customExam
      ? State.customExam.items.length
      : isRandomMix
      ? Math.min(_randomMixTotalFor(catSel.value, lvlSel.value), Object.keys(minitests).reduce((s, n) => s + _mtCount(minitests[n]), 0))
      : _mtCount(mt);
    const el  = document.getElementById('minitestMeta');

    if (count) {
      // Minitest có câu hỏi — xoá cảnh báo đỏ (nếu còn sót từ lần chọn
      // trước đó có 0 câu), không hiện lại chip số câu/phân loại vì tên
      // minitest trong dropdown đã có sẵn "(N câu)".
      el.innerHTML = '';
    } else {
      el.innerHTML = '<span class="chip" style="color:var(--red)"><i class="fa-solid fa-triangle-exclamation"></i> Không có câu hỏi</span>';
    }

    // Kích hoạt nút Bắt đầu chỉ khi đủ thông tin — riêng chế độ "Kiểm tra"
    // còn bắt buộc tick cam kết chống gian lận (#antiCheatPledge) trước.
    const name    = document.getElementById('studentName')?.value.trim();
    const cls     = document.getElementById('studentClass')?.value.trim();
    const school  = document.getElementById('studentSchool')?.value.trim();
    const pledged = State.examMode !== 'test' || !!document.getElementById('antiCheatPledge')?.checked;
    const btn     = document.getElementById('btnStart');
    if (btn) {
      btn.disabled = !(count && name && cls && school && pledged);
      // fa-beat (https://docs.fontawesome.com/web/style/animate) — paused
      // mặc định, chỉ chạy khi hover (xem #btnStart i.fa-beat trong
      // style.css); refreshMeta() chạy lại mỗi khi đổi lựa chọn nên phải
      // giữ nguyên class này, không được rơi về plain fa-play.
      btn.innerHTML = '<i class="fa-solid fa-play fa-beat"></i> Bắt đầu';
    }

    // Hiện/ẩn nút "Ôn luyện MOS" ngay trong
    // form chọn bài, tuỳ theo Chương trình/Cấp độ đang chọn — xem
    // js/main.js § updateMosInlinePractice(). Đặt ở cuối refreshMeta() vì
    // hàm này CHẮC CHẮN chạy sau mọi thay đổi catSel/lvlSel lẫn lần tải
    // trang đầu tiên (initLobby() gọi refreshLevels() → ... → refreshMeta()).
    window.updateMosInlinePractice?.(catSel.value, lvlSel.value);
  };

  // ── Tự chọn Chương trình + Cấp độ + thời gian Kiểm tra theo Lớp (yêu
  // cầu người dùng: "hạn chế học sinh nhầm bài") — lấy số khối đầu tiên
  // trong tên lớp (VD "8A1" -> 8, "4a2" -> 4).
  //   Lớp 3-5 (Tiểu học) -> Spark + 35 phút
  //   Lớp 6-8 (THCS)     -> IC3 (đề GS6) + 45 phút
  //   Cấp độ theo chu kỳ 3 lớp/level, khớp thứ tự khối thực tế:
  //     Lớp 3 & 6 -> LV1 · Lớp 4 & 7 -> LV2 · Lớp 5 & 8 -> LV3
  // Học sinh/GV vẫn đổi tay lại được sau đó (đây chỉ là GIÁ TRỊ MẶC ĐỊNH,
  // không khoá cứng).
  const studentClassSel = document.getElementById('studentClass');
  const applyClassGradeDefaults = () => {
    const grade = parseInt((studentClassSel?.value || '').match(/\d+/)?.[0], 10);
    if (!grade) return;
    // Đề giáo viên soạn đã chốt sẵn Chương trình/Cấp độ/thời gian — không tự đổi theo lớp.
    if (State.customExam) return;
    const isElementary = grade <= 5;

    const desiredCat = isElementary ? 'Spark' : 'IC3';
    if (catSel.value !== desiredCat && [...catSel.options].some((o) => o.value === desiredCat)) {
      catSel.value = desiredCat;
      refreshLevels(); // đổ lại Cấp độ theo Chương trình mới, xem bên dưới để chọn ĐÚNG LV theo lớp
    }

    if (grade >= 3 && grade <= 8) {
      const desiredLevel = 'LV' + (((grade - 3) % 3) + 1); // 3,6->LV1 · 4,7->LV2 · 5,8->LV3
      if (lvlSel.value !== desiredLevel && [...lvlSel.options].some((o) => o.value === desiredLevel)) {
        lvlSel.value = desiredLevel;
        refreshMinitests();
        _prefetchLevelData(catSel.value, lvlSel.value, mtSel.value);
      }
    }

    if (durationToggle) {
      const desiredDuration = String(isElementary ? 35 : 45);
      const btn = durationToggle.querySelector(`.mt-mode-btn[data-duration="${desiredDuration}"]`);
      if (btn && !btn.classList.contains('is-active')) {
        durationToggle.querySelectorAll('.mt-mode-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (durationCustom) durationCustom.hidden = true;
        setExamDuration(desiredDuration);
      }
    }
  };
  studentClassSel?.addEventListener('change', applyClassGradeDefaults);

  // ── Gắn sự kiện ───────────────────────────────────────────
  catSel.addEventListener('change', refreshLevels);
  lvlSel.addEventListener('change', refreshMinitests);
  mtSel .addEventListener('change', refreshMeta);
  // Trường/Lớp/Họ và tên giờ là <select> đổ từ roster thật (js/lobby-roster.js)
  // thay vì gõ tay — lắng nghe cả 'change' lẫn 'input' cho chắc chắn.
  ['studentName', 'studentClass', 'studentSchool'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', refreshMeta);
    document.getElementById(id)?.addEventListener('input', refreshMeta);
  });

  // Khởi tạo lần đầu
  refreshLevels();

  // "Góc học tập" → nút "Ôn ngay": chọn sẵn đúng Chương trình/Cấp độ/Minitest
  // trên sảnh (cùng logic 2 bước chế độ lọc + select như học sinh bấm tay).
  window.lobbySelectMinitest = (catId, lvlId, name) => {
    if (State.customExam) return false;
    if (![...catSel.options].some((o) => o.value === catId)) return false;
    catSel.value = catId; refreshLevels();
    if (![...lvlSel.options].some((o) => o.value === lvlId)) return false;
    lvlSel.value = lvlId;
    mtMode = BAI_NAME_RE.test(name) ? 'bai' : TEST_KEY_RE.test(name) ? 'exam'
      : (FINAL_KEY_RE.test(name) || LESSON_KEY_RE.test(name) || REVIEW_KEY_RE.test(name)) ? 'lesson' : 'topic';
    refreshMinitests();
    if (![...mtSel.options].some((o) => o.value === name)) return false;
    mtSel.value = name;
    mtSel.dataset.chonSan = name; // bài được mở đích danh: lobby-today-lesson.js không chọn đè
    refreshMeta();
    return true;
  };

  // § 5b — mở bằng link đề giáo viên soạn: chốt Chương trình/Cấp độ, ẩn
  // khối chọn Minitest, đặt sẵn chế độ Kiểm tra + số phút giáo viên chọn.
  if (State.customExam) {
    const ce = State.customExam;
    if (ce.cat && [...catSel.options].some((o) => o.value === ce.cat)) { catSel.value = ce.cat; refreshLevels(); }
    if (ce.level && [...lvlSel.options].some((o) => o.value === ce.level)) { lvlSel.value = ce.level; refreshMinitests(); }
    catSel.closest('.form-row')?.setAttribute('hidden', '');
    mtSel.closest('.form-group')?.setAttribute('hidden', '');
    const banner = document.createElement('div');
    banner.className = 'custom-exam-banner';
    banner.innerHTML = `<i class="fa-solid fa-file-pen"></i><div><b></b><span></span></div>`;
    banner.querySelector('b').textContent = ce.title;
    banner.querySelector('span').textContent = (ce.desc ? ce.desc + ' · ' : '') + `${ce.items.length} câu`
      + (ce.duration ? ` · Kiểm tra ${ce.duration} phút` : '');
    // Giao bài có hạn nộp (js/exam-builder.js § Cài đặt đề) — chỉ nhắc, không
    // khoá: làm sau hạn vẫn được, bài ghi "(nộp muộn)" để giáo viên thấy.
    if (ce.deadline) {
      const late = Date.now() > ce.deadline;
      const due = document.createElement('div');
      due.className = 'custom-exam-due' + (late ? ' is-late' : '');
      due.innerHTML = `<i class="fa-solid ${late ? 'fa-triangle-exclamation' : 'fa-calendar-check'}"></i> `;
      due.append(late ? `Đã quá hạn nộp (${new Date(ce.deadline).toLocaleString('vi-VN')}) — vẫn làm được, bài sẽ ghi "nộp muộn".`
        : `Hạn nộp: ${new Date(ce.deadline).toLocaleString('vi-VN')}`);
      banner.querySelector('div').appendChild(due);
    }
    // Đặt ngay trong bước "2 Chọn bài" (ô Chương trình/Bài đã ẩn) — form cũ không có bước → trước nút Bắt đầu.
    const step2 = document.getElementById('lobbyStep2');
    if (step2) step2.after(banner); else document.getElementById('btnStart')?.before(banner);
    if (ce.duration) {
      examModeWrap?.querySelector('[data-exam-mode="test"]')?.click();
      const preset = durationToggle?.querySelector(`.mt-mode-btn[data-duration="${ce.duration}"]`);
      if (preset) preset.click();
      else if (durationToggle) {
        durationToggle.querySelector('.mt-mode-btn[data-duration="custom"]')?.click();
        if (durationCustom) durationCustom.value = ce.duration;
        setExamDuration(ce.duration);
      }
      // Giáo viên đã chốt thời gian → khoá, không cho học sinh đổi chế độ/số phút.
      examModeWrap?.querySelectorAll('.mt-mode-btn').forEach((b) => { b.disabled = true; });
      durationToggle?.querySelectorAll('.mt-mode-btn').forEach((b) => { b.disabled = true; });
      if (durationCustom) durationCustom.disabled = true;
    }
    refreshMeta();
  }

  // § 1c — link mở thẳng 1 bài (app 2.0 /app/#/lo-trinh): index.html?ct=<catId>&cap=<levelId>&bai=<tên bài>
  _selectMinitestFromUrl();

  // § 1b — dựng lobby XONG như bình thường trước (để khi học sinh nộp bài
  // dở dang này xong và bấm "Quay lại trang chọn bài", lobby vẫn hoạt
  // động đầy đủ — backToLobby() không gọi lại initLobby()), rồi MỚI kiểm
  // tra có bài làm dở đang lưu không; nếu có và học sinh đồng ý, che lobby
  // lại và nhảy thẳng vào màn hình thi.
  tryResumeInProgress();
}

/**
 * Link mở thẳng 1 bài: index.html?ct=<catId>&cap=<levelId>&bai=<tên minitest> (app 2.0 "Lộ trình học").
 * Chỉ CHỌN SẴN trên sảnh qua lobbySelectMinitest — y như học sinh bấm tay / nút "Ôn ngay" của Góc học tập:
 * không tự bắt đầu thi, không đụng chấm điểm / nộp bài. Link đề giáo viên (?de=) được ưu tiên → bỏ qua.
 * Đọc xong thì xoá 3 tham số khỏi URL (F5 không chọn lại; giữ nguyên tham số khác).
 * Link hỏng (bài/cấp không còn) → lobbySelectMinitest trả false, sảnh giữ mặc định.
 */
function _selectMinitestFromUrl() {
  try {
    const p = new URLSearchParams(location.search);
    const cat = p.get('ct'), lvl = p.get('cap'), bai = p.get('bai');
    if (!cat || !lvl || !bai) return;
    ['ct', 'cap', 'bai'].forEach((k) => p.delete(k));
    history.replaceState(history.state, '', location.pathname + (p.toString() ? '?' + p : '') + location.hash);
    if (!State.customExam && typeof window.lobbySelectMinitest === 'function') window.lobbySelectMinitest(cat, lvl, bai);
  } catch (e) { /* URL lạ — vào sảnh bình thường */ }
}

/** Tìm category theo id từ quizRepository */
function _findCategory(catId) {
  return State.quizData?.categories?.find(c => c.id === catId);
}

/* ============================================================
   § 5 — START EXAM  (Task 3 — nạp đúng minitest từ JSON)
   ============================================================ */

/**
 * Wrapper gắn vào onclick của nút "Bắt đầu" thay vì gọi thẳng startExam().
 * Lý do: Fullscreen API chỉ cho request thành công khi còn "user gesture"
 * (transient activation) — nếu gọi SAU 1 await (như startExam() có await
 * fetch dữ liệu câu hỏi) thì gesture có thể đã hết hạn ở vài trình duyệt,
 * khiến vào toàn màn hình thất bại âm thầm. Gọi request đồng bộ NGAY tại
 * đây (trước mọi await) để chắc chắn còn gesture hợp lệ.
 */
function onStartExamClick() {
  if (State.examMode === 'test') _acRequestFullscreen();
  startExam();
}

async function startExam() {
  const name   = document.getElementById('studentName')?.value.trim();
  const cls    = document.getElementById('studentClass')?.value.trim();
  const school = document.getElementById('studentSchool')?.value.trim();
  const catId  = document.getElementById('categorySelect')?.value;
  const lvlId  = document.getElementById('levelSelect')?.value;
  const mtName = document.getElementById('minitestSelect')?.value;

  if (!name || !cls || !school) {
    alert('Vui lòng điền đầy đủ thông tin học sinh!');
    return;
  }

  const cat = _findCategory(catId);
  const lv  = cat?.levels?.find(l => l.id === lvlId);

  // ── Tải ĐÚNG minitest cần dùng (lazy-load từng minitest, KHÔNG tải cả
  // file level nặng — xem § 0c _fetchMinitestQuestions/_fetchTopicsForMix).
  // "Tổng hợp"/"Tổng hợp Vui" vẫn cần nhiều chủ đề cùng lúc nên tải song
  // song đúng các chủ đề thật, vẫn nhẹ hơn nhiều so với cả file level.
  const btn = document.getElementById('btnStart');
  const btnPrevText = btn?.innerHTML;
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tải câu hỏi...'; }

  const customExam  = State.customExam;
  const isGameBreak = !customExam && mtName === RANDOM_MIX_PLAY_KEY;
  const isRandomMix = !customExam && (mtName === RANDOM_MIX_KEY || isGameBreak);
  let rawQs = customExam
    ? await _fetchCustomExamQuestions(customExam)
    : isRandomMix
    ? buildRandomMixQuestions(await _fetchTopicsForMix(catId, lvlId), _randomMixTotalFor(catId, lvlId))
    : await _fetchMinitestQuestions(catId, lvlId, mtName);

  if (btn) { btn.disabled = false; btn.innerHTML = btnPrevText; }

  if (!rawQs || rawQs.length === 0) {
    alert('Không tìm thấy câu hỏi cho bài này. Vui lòng kiểm tra dữ liệu trong data/ic3/.');
    return;
  }

  // Tên minitest hiển thị/ghi log — dùng tên thân thiện thay vì key nội bộ.
  // KHÔNG nhét icon HTML vào đây — chuỗi này còn được LƯU THẲNG vào
  // State.session.minitest (báo cáo/Firestore) lẫn hiện qua textContent
  // (dòng topbarInfo bên dưới, không render được HTML).
  // Đếm số CHỦ ĐỀ THẬT từ meta (đã có sẵn trong `lv`, không cần fetch gì
  // thêm) — trước đây đếm nhầm TOÀN BỘ khoá (gồm cả "Tiết N"/"Bài N"),
  // sau khi thêm 35 "Bài N"/khối số này sai lệch rất xa (vd in ra "50 chủ
  // đề" thay vì đúng 7).
  const topicCountForLabel = Object.keys(lv?.minitests || {}).filter(_isRealTopic).length;
  const mtDisplayName = customExam
    ? customExam.title + (customExam.deadline && Date.now() > customExam.deadline ? ' (nộp muộn)' : '')
    : isGameBreak
    ? `Tổng hợp Vui — ngẫu nhiên (${rawQs.length} câu, chia đều ${topicCountForLabel} chủ đề, xen kẽ mini-game)`
    : isRandomMix
    ? `Tổng hợp — ngẫu nhiên (${rawQs.length} câu, chia đều ${topicCountForLabel} chủ đề)`
    : mtName;

  // Bộ Ôn tập/Kiểm tra/cuối khóa ghi số chủ đề ở "tp" (scripts/generate-review-minitests.js)
  // → gắn _topic để màn kết quả có bảng "Kết quả theo chủ đề" như bài Tổng hợp.
  const topicNamesForTp = Object.keys(lv?.minitests || {}).filter(_isRealTopic);
  rawQs = rawQs.map(q => (q.tp && !q._topic
    ? { ...q, _topic: topicNamesForTp.find(n => n.startsWith(q.tp + '.')) }
    : q));

  // ── Deep clone + chuẩn bị (shuffle order & options) ───────
  State.questions = prepareQuestions(rawQs,{ keepOrder: !!customExam && !customExam.shuffle });
  State.answers   = {};
  State.flags     = new Set();
  State.checked   = {};
  State.current   = 0;
  State.submitted = false; // § 1b — bài MỚI, cho phép autosave lại từ đầu
  State.matching  = {};
  State.matchSel  = {};
  State.hotspot   = {};
  State.list      = {};
  State.classify  = {};
  State.ordering  = {};
  State.fillblank = {};
  // 'test' (Kiểm tra) → đếm ngược theo số phút chọn ở #examDurationToggle
  // (State.testDurationMinutes, mặc định 50 — xem initLobby()). 'practice'
  // (Ôn luyện) → không giới hạn giờ, xem startTimer().
  State.timeLeft  = State.examMode === 'practice'
    ? Infinity
    : (State.testDurationMinutes || 50) * 60;

  // ── Khởi tạo session (dữ liệu anti-cheat) ─────────────────
  State.session = {
    studentName:   name,
    studentClass:  cls,
    studentSchool: school,
    category:      customExam && !customExam.cat ? 'Đề tự soạn' : (cat?.name || catId),
    level:         customExam && !customExam.level ? '' : (lv?.name || lvlId),
    // Giữ lại ID "thô" (khớp đúng key data/ic3/minitests-manifest.json,
    // ví dụ "IC3__LV1") bên cạnh category/level (tên hiển thị thân thiện
    // ở trên) — để mini-game "Chim Vượt Ải" tái sử dụng ĐÚNG file câu hỏi
    // IC3 của chủ đề vừa thi (không tự suy ngược từ tên hiển thị, dễ sai
    // lệch dấu câu/khoảng trắng). Xem _writeMiniGameContext() + § 9b.
    catId:         catId,
    levelId:       lvlId,
    // Tên minitest gốc (khoá trong meta.json) — chỉ có với bài 1 minitest cụ thể;
    // "Góc học tập" (js/learning-hub.js) dùng để nút "Ôn ngay" chọn lại đúng bài.
    mtKey:         (customExam || isRandomMix) ? '' : mtName,
    minitest:      mtDisplayName,
    isRandomMix:   isRandomMix, // true = bài "Tổng hợp" (ngẫu nhiên chia đều chủ đề) — dùng để xét mở khóa Khu Vui Chơi
    examMode:      State.examMode, // 'practice' | 'test' — ghi lại để lịch sử/báo cáo phân biệt được 2 dạng
    startTime:     Date.now(),
    totalTime:     State.timeLeft,
    tabSwitches:   0,
    clicks:        0,
    qTimes:        {},
    qStart:        { 0: Date.now() },
    timedOut:      false,
    // "Tổng hợp Vui" — mốc câu hỏi (0-based, "current" NGAY TRƯỚC khi
    // bấm Câu tiếp) sẽ chèn 1 mini-game giải lao — xem § 9b GAME BREAK.
    gameBreakPoints: isGameBreak ? _computeGameBreakPoints(State.questions.length) : [],
    gameBreaksDone:  new Set(),
  };

  // ── Chuyển màn hình ────────────────────────────────────────
  document.getElementById('lobby').style.display  = 'none';
  document.getElementById('exam').style.display   = 'flex';
  document.getElementById('result').style.display = 'none';
  document.getElementById('adminEntryLink')?.style.setProperty('display', 'none');

  const info = document.getElementById('topbarInfo');
  // innerHTML (không phải textContent) để icon Font Awesome render được —
  // name/cls/mtDisplayName đều do học sinh tự gõ/chọn nên PHẢI escape qua
  // _acEscapeHtml() trước, tránh mở lỗ hổng XSS khi đổi sang innerHTML.
  if (info) info.innerHTML = `<i class="fa-solid fa-user"></i> ${_acEscapeHtml(name)} · ${_acEscapeHtml(cls)} · ${_acEscapeHtml(mtDisplayName)}`;

  buildSidebar();
  _restoreSidebarState();
  renderQuestion(0);
  startTimer();

  // Bật lớp bảo vệ chống gian lận CHỈ cho chế độ "Kiểm tra" (§ 2b) — Ôn
  // luyện không bị ràng buộc gì, giữ nguyên trải nghiệm thoải mái.
  if (State.examMode === 'test') acStartGuard();
  _maybeShowKeyHint();
}

/* ============================================================
   § 6 — PREPARE QUESTIONS
   Shuffle thứ tự câu hỏi và options, giữ nguyên correct[]
   ============================================================ */

/** Chữ IN HOA toàn bộ ("ĐÚNG", "KHÔNG") → viết hoa chữ đầu cho tiêu đề cột. */
function _twoColLabel(w) {
  const s = String(w).trim();
  return s === s.toUpperCase() && s !== s.toLowerCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s;
}

/**
 * Câu "mỗi dòng chọn 1 trong 2" (list, hoặc selectfill/dragfill dạng mỗi dòng
 * 1 chỗ trống) → câu phân loại kéo thả vào 2 cột. Trả về câu classify mới,
 * hoặc null nếu không đúng dạng. Chấm điểm theo chữ của dòng nên các dòng
 * phải khác nhau.
 */
function _toTwoColumnClassify(q) {
  let rows = null, choices = null;
  if (q.type === 'list' && Array.isArray(q.items) && q.items.length > 1) {
    choices = [...new Set(q.items.flatMap(it => it.options || []))];
    rows = q.items.map((it, j) => ({ text: String(it.text || '').trim(), zone: it.correct, key: j }));
  } else if ((q.type === 'selectfill' || q.type === 'dragfill') && Array.isArray(q.segments) && Array.isArray(q.blanks)) {
    const lines = _splitFillBlankLines(q.segments, q.blanks.length);
    if (lines.length < 2 || !lines.every(l => l.filter(t => t.type === 'blank').length === 1)) return null;
    choices = [...new Set([...(q.wordBank || []), ...q.blanks])];
    rows = lines.map(l => ({
      text: l.filter(t => t.type === 'text').map(t => t.value).join('').trim(),
      zone: q.blanks[l.find(t => t.type === 'blank').index],
      key: l.find(t => t.type === 'blank').index,
    }));
  }
  if (!rows || choices.length !== 2 || rows.length > 8) return null;
  if (rows.some(r => !r.text || !choices.includes(r.zone))) return null;
  if (new Set(rows.map(r => r.text)).size !== rows.length) return null;

  // Đúng/Có luôn ở cột trái; cặp khác giữ thứ tự xuất hiện trong dữ liệu.
  const yes = /^(đúng|có)$/i;
  const zones = choices.slice().sort((a, b) => (yes.test(b) ? 1 : 0) - (yes.test(a) ? 1 : 0)).map(_twoColLabel);
  const out = { ...q, type: 'classify', zones, items: rows.map(r => ({ text: r.text, zone: _twoColLabel(r.zone) })), _fixedZones: true };
  // Nguồn gốc (wireAnswerOf): dòng → chỉ số dòng/chỗ trống của câu gốc, nhãn cột → giá trị gốc.
  const labelToValue = Object.fromEntries(choices.map(c => [_twoColLabel(c), c]));
  if (Object.keys(labelToValue).length === choices.length) {
    out._wire = { type: q.type, byText: Object.fromEntries(rows.map(r => [r.text, r.key])), labelToValue };
  }
  ['segments', 'blanks', 'wordBank', 'hint'].forEach(k => delete out[k]);
  return out;
}

/**
 * Bỏ câu hướng dẫn thao tác trong đề gốc ("(Nhấp vào vị trí…)", "Để trả lời,
 * hãy kéo…", "…từ danh sách thả xuống") và ghi chú người soạn ("(Đã sửa ngày…)").
 * Giao diện tự chỉ cách làm, và lời dặn gốc nhiều khi sai với giao diện
 * (vd nói "thả xuống" trong khi ở đây là nút bấm hay kéo vào cột).
 */
function _stripHowTo(s) {
  return String(s ?? '')
    .replace(/\s*\((?:để trả lời|để hoàn thành|hãy kéo|hãy di chuyển|kéo (?:hình|tên|từng|các|mục)|nhấp (?:vào|chọn)|bấm (?:vào|chọn))[^()]*\)/gi, '')
    .replace(/\s*\(Đã sửa[^()]*\)/gi, '')
    .replace(/(^|[.?!:]\s*)\s*Để (?:trả lời|hoàn thành câu hỏi)\s*,[^.?!]*[.?!]?/g, '$1')
    .replace(/(^|[.?!:]\s*)\s*Hãy (?:di chuyển|kéo)[^.?!]*(?:bên phải|bên trái|bên dưới|bên trên)[^.?!]*[.?!]?/g, '$1')
    .replace(/\s+(?:từ|trong) (?:mỗi |các |từng )?(?:danh sách|menu) thả xuống(?! sau)/gi, '')
    .replace(/(?<!\.)([.?!])\s*\.(?!\.)/g, '$1')
    .replace(/[ \t]+([,?!;:])(?=\s|$)/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Câu Đúng/Sai sinh từ câu nhiều lựa chọn: mọi phát biểu lặp lại nguyên đề
 * ("Đây là phương án ĐÚNG cho câu hỏi: "…" — Slide Zoom"). Cắt phần chung,
 * chỉ để lại phần khác nhau sau dấu "—".
 */
function _trimSharedStatementPrefix(statements) {
  const texts = statements.map(st => String(st.text || ''));
  if (texts.length < 2) return;
  let n = 0;
  while (n < texts[0].length && texts.every(t => t[n] === texts[0][n])) n++;
  const cut = texts[0].lastIndexOf('—', n);
  if (n < 30 || cut < 20) return;
  const rest = texts.map(t => t.slice(cut + 1).trim());
  if (rest.some(r => !r) || new Set(rest).size !== rest.length) return;
  statements.forEach((st, i) => { st.text = rest[i]; });
}

function prepareQuestions(rawQs, { keepOrder = false } = {}) {
  const cloned = JSON.parse(JSON.stringify(rawQs)).map(q => _toTwoColumnClassify(q) || q);
  const qs = keepOrder ? cloned : shuffle(cloned);

  qs.forEach(q => {
    if (q.question) q.question = _stripHowTo(q.question);
    if (q.type === 'truefalse' && Array.isArray(q.statements)) _trimSharedStatementPrefix(q.statements);

    // Xử lý imageUrl từ image_file nếu chưa có
    if (!q.imageUrl && q.image_file) {
      q.imageUrl = `img/${q.image_file}`;
    }

    // Shuffle options cho single và multi
    if ((q.type === 'single' || q.type === 'multi') && Array.isArray(q.options)) {
      q.options = shuffle(q.options);
      // correct[] tham chiếu theo nội dung text → vẫn đúng sau shuffle
    }

    // Shuffle statements cho truefalse
    if (q.type === 'truefalse' && Array.isArray(q.statements)) {
      q.statements.forEach((st, j) => { st._o = j; }); // chỉ số gốc — wireAnswerOf
      q.statements = shuffle(q.statements);
    }

    // Chuẩn bị cột nối cho matching
    if (q.type === 'matching' && Array.isArray(q.pairs) && q.pairs.length > 0) {
      q._leftShuffled  = shuffle(q.pairs.map(p => p.left));
      q._rightShuffled = shuffle([...new Set(q.pairs.map(p => p.right))]);
    }

    // Xáo thứ tự các dòng cho "list" (mỗi dòng tự có options riêng, không ảnh hưởng đáp án)
    if (q.type === 'list' && Array.isArray(q.items)) {
      q.items.forEach((it, j) => { it._o = j; }); // chỉ số gốc — wireAnswerOf
      q.items = shuffle(q.items);
    }

    // "classify": xáo thứ tự item cần phân loại + thứ tự hiển thị zone
    // q.distractors (nếu có): thẻ "mồi nhử" không thuộc khung nào — không
    // tính vào chấm điểm, chỉ trộn chung vào khay để hiển thị cho tự nhiên.
    if (q.type === 'classify' && Array.isArray(q.items)) {
      q.items      = shuffle(q.items);
      // Mỗi zone có thể là chuỗi (chữ) HOẶC object {label, image_file} (ảnh minh
      // họa thay cho tiêu đề chữ — vd. hình cổng kết nối phía trên ô đích).
      // "label" luôn là khoá định danh (data-zone), không nhất thiết hiển thị.
      const zs = Array.isArray(q.zones) ? q.zones.map(z => (typeof z === 'string' ? { label: z } : z)) : [];
      q._zonesShow = q._fixedZones ? zs : shuffle(zs);
      q._poolShow  = shuffle(q.items.concat(Array.isArray(q.distractors) ? q.distractors : []));
    }

    // "ordering": items là THỨ TỰ ĐÚNG (nguồn dữ liệu gốc) — tạo bản xáo trộn
    // riêng để hiển thị ban đầu, đáp án đúng luôn so với q.items nguyên bản.
    if (q.type === 'ordering' && Array.isArray(q.items)) {
      q._displayOrder = shuffle(q.items);
    }

    // "dragfill" / "selectfill": xáo thứ tự wordBank hiển thị (không ảnh
    // hưởng đáp án vì chấm điểm so sánh theo NỘI DUNG chữ của từng chỗ trống)
    if ((q.type === 'dragfill' || q.type === 'selectfill') && Array.isArray(q.wordBank)) {
      q._wordBankShuffled = shuffle(q.wordBank);
    }
  });

  return qs;
}

/* ============================================================
   § 7 — TIMER
   ============================================================ */

function startTimer() {
  clearInterval(State.timer);

  // Chế độ "Ôn luyện" → không đếm ngược, không auto-nộp khi hết giờ (vì
  // không có "hết giờ"). Ẩn hẳn khối đồng hồ trên topbar để khỏi gây hiểu
  // lầm là vẫn đang bị tính giờ.
  const wrap = document.getElementById('timerWrap');
  if (State.examMode === 'practice') {
    if (wrap) wrap.hidden = true;
    return;
  }
  if (wrap) wrap.hidden = false;

  // § Nhóm C — neo đồng hồ theo MỐC THỜI GIAN TUYỆT ĐỐI (Date.now()),
  // không cộng dồn qua từng tick setInterval. Lý do: nếu chỉ
  // "State.timeLeft--" mỗi tick, trình duyệt có thể trì hoãn/gộp tick khi
  // tab bị ẩn/nền hoá hoặc máy yếu quá tải — khiến đồng hồ "đứng hình"
  // so với thời gian thật đã trôi qua (học sinh vô tình được cộng thêm
  // giờ làm bài). Neo theo timerEndAt thì MỖI LẦN tick đều tự tính lại
  // đúng số giây còn lại theo đồng hồ thật, dù tick có bị trễ/gộp thế
  // nào — và cũng tự đúng luôn khi startTimer() được gọi lại lúc khôi
  // phục bài làm dở dang (§ 1b) vì tính lại timerEndAt mới mỗi lần gọi.
  State.timerEndAt = Date.now() + State.timeLeft * 1000;

  updateTimerDisplay();
  State.timer = setInterval(() => {
    State.timeLeft = Math.max(0, Math.round((State.timerEndAt - Date.now()) / 1000));
    updateTimerDisplay();
    if (State.timeLeft % 5 === 0) saveInProgress(); // § 1b — tự lưu mỗi ~5s, không chặn UI
    if (State.timeLeft <= 0) { clearInterval(State.timer); autoSubmit(); }
  }, 1000);
}

function updateTimerDisplay() {
  const el = document.getElementById('timer-display');
  if (!el) return;
  const m = Math.floor(State.timeLeft / 60);
  const s = State.timeLeft % 60;
  el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  el.className = State.timeLeft <= 60 ? 'danger' : State.timeLeft <= 180 ? 'warning' : '';
}

/* ============================================================
   § 8 — SIDEBAR
   ============================================================ */

function buildSidebar() {
  const grid = document.getElementById('qGrid');
  if (!grid) return;
  grid.innerHTML = '';
  State.questions.forEach((_, i) => {
    const b = document.createElement('button');
    b.className   = 'q-btn';
    b.id          = `qbtn-${i}`;
    b.textContent = i + 1;
    b.onclick     = () => jumpTo(i);
    grid.appendChild(b);
  });
  _watchQGridFit();
  fitQGrid();
}

/**
 * Cột số câu dọc (máy tính, máy tính bảng ngang): ô số câu tự chọn số cột + cỡ ô cho VỪA chiều cao cột
 * — ít câu thì ô to (tới 60px, chữ to), nhiều câu thì ô nhỏ dần (không dưới 34px) rồi mới cho cuộn.
 * Thu gọn: 1 cột ô to; đề dài thì 2–3 cột (cột rộng theo ô) thay vì ô bé 27px phải cuộn.
 * Dải ngang (điện thoại, tablet dọc) giữ luật CSS cũ. Chỉ đo DOM, không đọc/ghi gì khác.
 */
const _Q_FIT_MQ = '(min-width: 1025px) and (min-height: 481px), (min-width: 721px) and (orientation: landscape) and (min-height: 481px)';
function fitQGrid() {
  const sb = document.getElementById('examSidebar'), grid = document.getElementById('qGrid');
  if (!sb || !grid) return;
  const body = sb.parentElement;
  const n = grid.children.length;
  if (!n || !window.matchMedia(_Q_FIT_MQ).matches || !body || getComputedStyle(body).flexDirection === 'column') {
    sb.classList.remove('is-fit'); return;
  }
  sb.classList.add('is-fit');
  const gcs = getComputedStyle(grid);
  const H = grid.clientHeight - parseFloat(gcs.paddingTop) - parseFloat(gcs.paddingBottom) - 1;
  if (H <= 0) return; // đang ẩn (chưa vào bài) — ResizeObserver gọi lại khi hiện
  const collapsed = sb.classList.contains('collapsed');
  const gap = collapsed ? 6 : 8, MAX = collapsed ? 48 : 60, MIN = 34;
  const fitRows = (rows) => (H - (rows - 1) * gap) / rows;
  let cols, size;
  if (collapsed) {
    // ít cột nhất mà ô vẫn ≥ 38px
    for (cols = 1; cols <= 3; cols++) { size = Math.min(MAX, fitRows(Math.ceil(n / cols))); if (size >= 38) break; }
    if (cols > 3) { cols = 3; size = Math.max(30, Math.min(MAX, fitRows(Math.ceil(n / 3)))); } // đề dài: 3 cột, ô ≥ 30px (chữ 14px vẫn đủ 2 chữ số)
  } else {
    const W = grid.clientWidth - parseFloat(gcs.paddingLeft) - parseFloat(gcs.paddingRight);
    let best = null;
    for (let c = 3; c <= 6; c++) {
      const sz = Math.min(MAX, (W - (c - 1) * gap) / c, fitRows(Math.ceil(n / c)));
      if (!best || sz > best.size + 0.5) best = { cols: c, size: sz };
    }
    ({ cols, size } = best);
    if (size < MIN) { size = MIN; cols = Math.max(3, Math.floor((W + gap) / (MIN + gap))); } // quá nhiều câu: ô 34px, cuộn
  }
  size = Math.floor(size);
  grid.style.setProperty('--q-cols', cols);
  grid.style.setProperty('--q-size', size + 'px');
  grid.style.setProperty('--q-gap', gap + 'px');
  grid.style.setProperty('--q-font', Math.max(14, Math.min(20, Math.round(size * 0.38))) + 'px');
}
let _qFitRO = null;
function _watchQGridFit() {
  if (_qFitRO || typeof ResizeObserver !== 'function') return;
  const body = document.querySelector('#exam .exam-body');
  if (!body) return;
  let raf = 0;
  _qFitRO = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fitQGrid); });
  _qFitRO.observe(body);
}

/**
 * Thu gọn/mở rộng sidebar danh sách câu hỏi (desktop: co hẹp còn dải icon;
 * điện thoại: ép chiều cao về 0 để nhường không gian dọc cho ảnh câu hỏi).
 * Trạng thái được nhớ lại (localStorage) để không phải bấm lại mỗi lần thi.
 */
function toggleSidebar() {
  const sb = document.getElementById('examSidebar');
  if (!sb) return;
  sb.classList.toggle('collapsed');
  fitQGrid();
  try { localStorage.setItem('ic3_sidebar_collapsed', sb.classList.contains('collapsed') ? '1' : '0'); }
  catch (e) { /* localStorage có thể bị chặn — bỏ qua, không ảnh hưởng chức năng */ }
  // ResizeObserver đã tự bắt được thay đổi kích thước .hsq-stage trong
  // suốt quá trình animation thu/mở sidebar — gọi thêm 1 lần sau khi
  // animation kết thúc (300ms) để đảm bảo khớp chính xác lần cuối.
  setTimeout(() => { if (typeof fitHotspotImage === 'function') fitHotspotImage(); }, 300);
}

function _restoreSidebarState() {
  const sb = document.getElementById('examSidebar');
  if (!sb) return;
  try {
    if (localStorage.getItem('ic3_sidebar_collapsed') === '1') sb.classList.add('collapsed');
  } catch (e) { /* ignore */ }
  fitQGrid();
}

function updateSidebar() {
  State.questions.forEach((_, i) => {
    const b = document.getElementById(`qbtn-${i}`);
    if (!b) return;
    let cls = 'q-btn';
    if (i === State.current) cls += ' active';
    if (isAnswered(i))       cls += ' answered';
    else if (isPartial(i))   cls += ' partial'; // làm dở (chưa đủ đáp án) — viền đứt + dấu "!" để HS nhìn là biết
    if (State.flags.has(i))  cls += ' flagged';
    if (State.checked[i])    cls += State.checked[i] === 'correct' ? ' checked-ok' : ' checked-bad';
    b.className = cls;
    b.setAttribute('aria-label', `Câu ${i + 1}${isAnswered(i) ? ', đã làm' : (isPartial(i) ? ', làm dở, chưa đủ đáp án' : ', chưa làm')}${State.flags.has(i) ? ', đánh dấu' : ''}${State.checked[i] ? (State.checked[i] === 'correct' ? ', kiểm tra: đúng' : ', kiểm tra: sai') : ''}`);
  });
  const done = State.questions.filter((_, i) => isAnswered(i)).length;
  const fill = document.getElementById('progressFill');
  if (fill) fill.style.width = `${(done / State.questions.length) * 100}%`;
  const counter = document.getElementById('qCounter');
  if (counter) counter.textContent = `Câu ${State.current + 1}/${State.questions.length}`;
  const setNum = (id, n) => { const el = document.getElementById(id); if (el) el.textContent = n; };
  setNum('legendAnswered', done);
  setNum('legendFlagged', State.flags.size);
  setNum('legendLeft', State.questions.length - done);
  // Nút Nộp bài cho biết còn bao nhiêu câu chưa làm (không phải mở danh sách câu mới biết)
  const left = State.questions.length - done, sub = document.querySelector('#exam .btn-submit-top');
  if (sub) {
    let tag = sub.querySelector('.submit-left');
    if (!tag) { tag = document.createElement('small'); tag.className = 'submit-left'; sub.appendChild(tag); }
    tag.textContent = left ? `còn ${left}` : '';
    tag.hidden = !left;
    sub.title = left ? `Còn ${left} câu chưa làm` : 'Đã làm hết — nộp bài';
  }
  _updateSidebarTools();
  _scrollActiveQBtnIntoView();
  // Chờ renderer vẽ xong (nhiều chỗ gọi updateSidebar() TRƯỚC khi vẽ lại câu).
  requestAnimationFrame(_updatePendingChip);
  // js/kid-mode.js: cập nhật dòng "Em đã chọn…" (gọi sau mỗi lần dựng câu / đổi đáp án, mọi dạng câu).
  window.dispatchEvent(new CustomEvent('edu:quiz-updated'));
}

/** Khối dưới lưới số câu (index.html #sbTools): Ôn luyện → "Đã kiểm tra: x đúng · y sai"; nút "Tới câu chưa làm"
 * nhảy tới câu chưa làm KẾ TIẾP sau câu đang xem (vòng lại từ đầu) — khỏi dò từng ô trong lưới 50 câu. */
function _updateSidebarTools() {
  const n = State.questions.length;
  const tally = document.getElementById('sbTally');
  if (tally) {
    const vals = Object.values(State.checked || {});
    const ok = vals.filter((v) => v === 'correct').length, bad = vals.length - ok;
    tally.hidden = State.examMode !== 'practice' || !vals.length;
    tally.innerHTML = `Đã kiểm tra <b>${vals.length}</b> câu: <span class="sb-ok">${ok} đúng</span> · <span class="sb-bad">${bad} sai</span>`;
  }
  const next = document.getElementById('sbNext');
  if (!next) return;
  let target = -1;
  for (let k = 1; k <= n; k++) {
    const j = (State.current + k) % n;
    if (!isAnswered(j) && j !== State.current) { target = j; break; }
  }
  next.hidden = target < 0;
  if (target < 0) return;
  next.innerHTML = `Tới câu chưa làm <b>${target + 1}</b> <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>`;
  next.onclick = () => jumpTo(target);
}

/** Danh sách câu dài (49 câu) tự cuộn → ô câu đang làm luôn nằm trong khung
 * nhìn. Chỉ cuộn riêng .sidebar (không dùng scrollIntoView vì nó cuộn cả khu câu hỏi). */
function _scrollActiveQBtnIntoView() {
  const sb = document.getElementById('examSidebar');
  const b = document.getElementById(`qbtn-${State.current}`);
  if (!sb || !b || !b.offsetParent) return;
  const s = sb.getBoundingClientRect(), r = b.getBoundingClientRect(), pad = 14;
  const legend = sb.querySelector('.legend--counts');
  const top = s.top + pad + (legend && legend.offsetParent ? legend.offsetHeight : 0); // chú thích dính đầu danh sách
  if (r.top < top)                  sb.scrollTop  -= top - r.top;
  else if (r.bottom > s.bottom - pad) sb.scrollTop  += r.bottom - (s.bottom - pad);
  if (r.left < s.left + pad)        sb.scrollLeft -= (s.left + pad) - r.left;
  else if (r.right > s.right - pad) sb.scrollLeft += r.right - (s.right - pad);
}

/** Đáp án ngắn (không ảnh, ≤ 70 ký tự) → xếp 2 cột để 4 đáp án chỉ chiếm 2
 * hàng, vừa 1 màn hình mà không phải cuộn. Khu câu hỏi hẹp thì CSS tự về 1 cột
 * (css/quiz-play.css, container query). */
function _shortOptions(q) {
  const opts = q.options || [];
  return opts.length >= 3 && opts.every(o => String(o).replace(/<[^>]*>/g, '').length <= 70);
}
/** Câu có hình, đáp án ngắn (≤ 40 ký tự, ≥ 4 đáp án): vẫn chia 2 cột — 1 cột dài đẩy đáp án cuối xuống dưới thanh nút.
 * Hình đặt cạnh đáp án (khu rộng, .q-card.has-img) thì CSS tự về 1 cột. */
function _shortImgOptions(q) {
  const opts = q.options || [];
  return opts.length >= 4 && opts.every((o) => String(o).replace(/<[^>]*>/g, '').length <= 40);
}
/** Đáp án rất ngắn (1–2 từ như "Crop", "Trim") → giữ 2 cột cả trên điện thoại. */
function _tinyOptions(q) {
  return (q.options || []).every(o => String(o).replace(/<[^>]*>/g, '').length <= 16);
}

/**
 * Kiểm tra xem câu qi đã được trả lời chưa (đủ điều kiện cho thanh tiến độ)
 */
function isAnswered(i) {
  const q = State.questions[i];
  if (!q) return false;

  switch (q.type) {
    case 'matching':
      if (!q.pairs || q.pairs.length === 0) return false;
      return Object.keys(State.matching[i] || {}).length > 0;

    case 'hotspot': {
      const areas = q.areas || [];
      const totalCorrect = areas.filter(a => a.correct).length || areas.length;
      return (State.hotspot[i]?.size || 0) === totalCorrect;
    }

    case 'truefalse':
      // Phải trả lời ĐỦ tất cả statements
      return Object.keys(State.answers[i] || {}).length === (q.statements?.length || 0);

    case 'list':
      return Object.keys(State.list[i] || {}).length === (q.items?.length || 0);

    case 'classify': {
      // Chỉ đếm các item BẮT BUỘC (bỏ qua thẻ mồi nhử trong q.distractors,
      // nếu có, vì chúng không cần được xếp vào nhóm nào để tính là đã trả lời).
      const ans = State.classify[i] || {};
      const req = q.items || [];
      return req.length > 0 && req.every(it => ans[it.text] !== undefined);
    }

    case 'ordering':
      return (State.ordering[i]?.length || 0) === (q.items?.length || 0);

    case 'dragfill':
    case 'selectfill':
      return Object.keys(State.fillblank[i] || {}).length === (q.blanks?.length || 0);

    case 'multi': {
      const arr = State.answers[i];
      if (!Array.isArray(arr)) return false;
      // Nếu đề bài quy định số lượng đáp án cần chọn (q.correct) thì phải
      // chọn ĐỦ đúng số đó (không thiếu, không thừa) mới tính là đã trả lời.
      return q.correct?.length ? arr.length === q.correct.length : arr.length > 0;
    }

    default: {
      const a = State.answers[i];
      return a !== undefined && a !== null && (Array.isArray(a) ? a.length > 0 : true);
    }
  }
}

/**
 * Câu đã bắt đầu làm nhưng CHƯA đủ (vd. câu chọn 3 đáp án mới chọn 1, nối thiếu cặp,
 * Đúng/Sai thiếu dòng...). Chỉ dùng để CẢNH BÁO — không bao giờ chặn nộp bài.
 */
function isPartial(i) {
  const q = State.questions[i];
  if (!q || isAnswered(i)) return false;
  const n = o => (o && typeof o === 'object') ? (o.size !== undefined ? o.size : Object.keys(o).length) : 0;
  switch (q.type) {
    case 'matching':  return n(State.matching[i]) > 0;
    case 'hotspot':   return n(State.hotspot[i]) > 0;
    case 'truefalse': return n(State.answers[i]) > 0;
    case 'list':      return n(State.list[i]) > 0;
    case 'classify':  return n(State.classify[i]) > 0;
    case 'dragfill':
    case 'selectfill': return n(State.fillblank[i]) > 0;
    case 'multi':     return Array.isArray(State.answers[i]) && State.answers[i].length > 0;
    default:          return false;
  }
}

/* ============================================================
   § 9 — NAVIGATION
   ============================================================ */

function jumpTo(i) {
  beginQTime(i);
  State.current = i;
  renderQuestion(i);
  saveInProgress(); // § 1b — mỗi lần đổi câu là 1 điểm chốt tự nhiên để autosave
}

function prevQ() { if (State.current > 0) jumpTo(State.current - 1); }

/** Bấm sidebar (jumpTo trực tiếp) hoặc "Nộp bài" nhảy tới câu chưa làm
 * KHÔNG bị chặn bởi game break — chỉ luồng "Câu tiếp →" tự nhiên mới
 * chèn mini-game, giống cấu trúc "round" của Wayground/Quizizz. */
function nextQ() {
  if (State.current >= State.questions.length - 1) return;
  if (_warnPartialBeforeNext()) return;
  const points = State.session?.gameBreakPoints;
  if (points && points.length) {
    const done = State.session.gameBreaksDone || (State.session.gameBreaksDone = new Set());
    if (points.includes(State.current) && !done.has(State.current)) {
      done.add(State.current);
      showGameBreak(() => jumpTo(State.current + 1));
      return;
    }
  }
  jumpTo(State.current + 1);
}

/* ============================================================
   § 9a — CÒN THIẾU DÒNG NÀO? (câu nhiều dòng: Đúng/Sai, chọn từng
   dòng, chọn/kéo điền, nối, phân loại)
   Câu dài phải cuộn → học sinh nhỏ dễ chọn thiếu dòng cuối mà không biết.
   Chip trên thanh nút đáy luôn báo "Còn N dòng chưa chọn", bấm vào thì
   cuộn tới dòng đầu tiên còn thiếu và nháy viền. Bấm "Câu tiếp" khi mới
   làm dở 1 câu → nhắc 1 lần, bấm lần nữa thì cho đi tiếp.
   ============================================================ */
function _pendingInfo() {
  const q = State.questions[State.current];
  const body = document.getElementById('q-body');
  if (!q || !body) return null;
  const pick = (all, isDone, unit, verb = 'chọn') => ({ total: all.length, els: all.filter(el => !isDone(el)), unit, verb });
  const $$ = sel => [...body.querySelectorAll(sel)];
  let info = null;
  switch (q.type) {
    // Nhiều đáp án / Bấm vào hình: chip thay cho dòng "Hãy chọn đúng 2 đáp án",
    // "Bấm vào đúng 1 vị trí" (đã bỏ khỏi thẻ câu hỏi cho đỡ rối mắt).
    case 'multi': {
      const need = q.correct?.length || 0;
      const got = $$('.option-btn.selected').length;
      const list = body.querySelector('.options-list');
      if (!need || !list) return null;
      return { total: need, els: Array(Math.max(0, need - got)).fill(list), unit: 'đáp án', verb: 'chọn',
               start: `Chọn ${need} đáp án`, more: n => `Chọn thêm ${n} đáp án` };
    }
    case 'hotspot': {
      const need = (q.areas || []).filter(a => a.correct).length || (q.areas || []).length;
      const got = State.hotspot[State.current]?.size || 0;
      const stage = body.querySelector('.hsq-stage');
      if (!need || !stage) return null;
      return { total: need, els: Array(Math.max(0, need - got)).fill(stage), unit: 'chỗ trên hình', verb: 'bấm',
               start: `Bấm ${need} chỗ đúng trên hình`, more: n => `Bấm thêm ${n} chỗ trên hình` };
    }
    case 'truefalse':
      info = pick($$('.tf-row'), r => r.classList.contains('is-true') || r.classList.contains('is-false'), 'dòng'); break;
    case 'list':
      info = pick($$('.list-q-row'), r => !!r.querySelector('.list-opt-btn.selected'), 'dòng'); break;
    case 'selectfill': case 'dragfill': {
      const inRows = !!body.querySelector('.tf-list');
      info = pick($$('.fillblank-slot[data-bi]'), el => el.classList.contains('filled'), inRows ? 'dòng' : 'chỗ trống', q.type === 'dragfill' ? 'điền' : 'chọn'); break;
    }
    case 'matching': {
      const slots = $$('.match-drop-slot');
      info = slots.length
        ? pick(slots, el => el.classList.contains('filled'), 'ô', 'nối')
        : pick($$('.match2col-left .match2col-item'), el => el.classList.contains('linked'), 'mục', 'nối');
      break;
    }
    case 'classify': {
      const placed = State.classify[State.current] || {};
      const items = q.items || [];
      const left = items.filter(it => placed[it.text] === undefined).length;
      const pool = body.querySelector('.drag-pool');
      info = { total: items.length, els: left && pool ? Array(left).fill(pool) : [], unit: 'thẻ', verb: 'xếp' };
      break;
    }
  }
  return info && info.total > 1 ? info : null; // 1 dòng thì nhìn là thấy, khỏi nhắc
}

function _flashPending(els) {
  [...new Set(els)].forEach(el => {
    el.classList.remove('q-pending-flash');
    void el.offsetWidth; // chạy lại animation nếu đang nháy dở
    el.classList.add('q-pending-flash');
    setTimeout(() => el.classList.remove('q-pending-flash'), 1700);
  });
}

function goToPending() {
  const info = _pendingInfo();
  if (!info || !info.els.length) return;
  info.els[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
  _flashPending(info.els);
}

function _updatePendingChip() {
  const nav = document.querySelector('#qPanel .q-nav');
  if (!nav) return;
  let chip = nav.querySelector('.q-pending');
  const info = _pendingInfo();
  if (!info) { if (chip) chip.remove(); return; }
  if (!chip) {
    chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'q-pending';
    chip.setAttribute('aria-live', 'polite');
    chip.onclick = goToPending;
    nav.appendChild(chip); // luôn sau 3 nút đầu — js/a11y-assistant.js bấm hộ theo vị trí
  }
  const left = info.els.length;
  const start = left === info.total; // chưa làm gì → nhắc nhẹ (trung tính), làm dở mới tô đỏ
  chip.classList.toggle('is-done', left === 0);
  chip.classList.toggle('is-start', start);
  chip.disabled = left === 0;
  chip.innerHTML = left === 0
    ? `<i class="fa-solid fa-circle-check"></i> Đã ${info.verb} đủ ${info.total}/${info.total}`
    : start && info.start
      ? `<i class="fa-solid fa-hand-pointer"></i> ${info.start}`
      : info.more
        ? `<i class="fa-solid fa-arrow-down"></i> ${info.more(left)}`
        : `<i class="fa-solid fa-arrow-down"></i> Còn ${left} ${info.unit} chưa ${info.verb}`;
}

function _warnPartialBeforeNext() {
  const info = _pendingInfo();
  const left = info ? info.els.length : 0;
  if (!left || left === info.total || State._partialWarnedAt === State.current) return false;
  State._partialWarnedAt = State.current;
  goToPending();
  showNotification(`${info.more ? `Câu này cần ${info.verb} ${info.total} ${info.unit}, em còn thiếu ${left}` : `Câu này em còn ${left} ${info.unit} chưa ${info.verb}`}. Bấm "Câu tiếp" lần nữa nếu em muốn bỏ qua.`, 'warning');
  return true;
}

/* ============================================================
   § 9b — GAME BREAK ("Tổng hợp Vui" — xen kẽ mini-game kiểu Wayground)
   Cứ khoảng mỗi 1/3 chặng đường của bài "Tổng hợp Vui" lại chèn 1 màn
   mini-game NHẸ, chọn ngẫu nhiên trong vài game đã có sẵn của dự án
   (js/memory-game.js — dùng lại NGUYÊN
   VẸN qua <iframe>, không đụng gì tới code riêng của từng game), rồi
   quay lại làm tiếp — giống "power-up round" giữa các câu hỏi trong
   Wayground/Quizizz, chỉ để đổi không khí, KHÔNG có yêu cầu thắng/thua
   hay giới hạn thời gian chơi — học sinh tự bấm "Tiếp tục bài" khi
   muốn quay lại làm bài.
   ============================================================ */
const GAME_BREAK_GAMES = [
  { file: 'memory-game.html', label: '<i class="fa-solid fa-brain"></i> Trí Nhớ Thiết Bị' },
  { file: 'mario-flappy.html', label: '<i class="fa-solid fa-dove"></i> Chim Vượt Ải' },
];

/**
 * Ghi "bối cảnh" bài thi ĐANG/VỪA làm vào localStorage để mini-game mở ra
 * sau đó (qua <iframe>, cùng origin) tự đọc lại — KHÔNG tạo bộ câu hỏi
 * riêng cho mini-game: Chim Vượt Ải dùng key này để biết đúng
 * category/level/topic vừa thi, rồi tự tải lại ĐÚNG file câu hỏi IC3 nhỏ
 * tương ứng trong data/ic3/minitests/ (xem _fetchMinitestQuestions() ở
 * trên) cho "cổng câu hỏi" trong game — y hệt cách js/game-zone-gate.js
 * đã dùng 'eduquiz_current_student' để truyền học sinh đang chọn.
 * @param {string} source — 'gamebreak' (giữa bài, chưa có điểm) | 'result' (sau khi nộp bài, có điểm)
 * @param {Object} [extra] — override thêm (vd. scorePercent/correct/total lúc source='result')
 */
function _writeMiniGameContext(source, extra) {
  const s = State.session || {};
  const ctx = Object.assign({
    source,
    catId:        s.catId || '',
    levelId:      s.levelId || '',
    topic:        s.minitest || '',
    isRandomMix:  !!s.isRandomMix,
    enableKnowledgeGate: false, // mặc định TẮT — mini-game chỉ để giải trí, không bắt làm quiz lại; bật lại ở extra nếu muốn
    updatedAt:    Date.now(),
  }, extra || {});
  try { localStorage.setItem('eduquiz_minigame_context', JSON.stringify(ctx)); }
  catch (e) { /* không chặn mở mini-game chỉ vì ghi context thất bại */ }
}

/** Mốc (các) câu hỏi (0-based, tính theo "current" NGAY TRƯỚC khi bấm
 * Câu tiếp) để chèn mini-game — chia bài làm 3 chặng ~đều nhau (~1/3 và
 * ~2/3). Bài dưới 6 câu thì bỏ qua (đã lọc từ lúc hiện chế độ trong
 * lobby, kiểm tra lại ở đây cho chắc — xem refreshMinitests()). */
function _computeGameBreakPoints(n) {
  if (!n || n < 6) return [];
  const raw = [Math.floor(n / 3) - 1, Math.floor((2 * n) / 3) - 1];
  return [...new Set(raw)].filter(p => p >= 0 && p < n - 1).sort((a, b) => a - b);
}

let _gameBreakStyleInjected = false;
function _ensureGameBreakStyle() {
  if (_gameBreakStyleInjected) return;
  _gameBreakStyleInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    .game-break-overlay{position:fixed;inset:0;background:rgba(10,14,25,.78);
      display:none;align-items:center;justify-content:center;
      z-index:9999;padding:16px;}
    .game-break-overlay.show{display:flex;}
    .game-break-card{background:#12172a;border-radius:16px;width:min(960px,96vw);
      height:min(680px,90vh);display:flex;flex-direction:column;overflow:hidden;
      box-shadow:0 20px 60px rgba(0,0,0,.5);}
    .game-break-header{display:flex;align-items:center;justify-content:space-between;
      gap:12px;padding:12px 16px;background:#5b6ee8;color:#fff;
      flex-wrap:wrap;}
    .game-break-title{font-weight:800;font-size:1.05rem;}
    .game-break-continue{background:#fff;color:#4338ca;border:none;border-radius:999px;
      padding:.55rem 1.1rem;font-weight:700;cursor:pointer;white-space:nowrap;}
    .game-break-continue:hover{filter:brightness(.95);}
    .game-break-frame{flex:1;border:0;width:100%;background:#fff;}
  `;
  document.head.appendChild(style);
}

function _ensureGameBreakOverlay() {
  let ov = document.getElementById('gameBreakOverlay');
  if (ov) return ov;
  _ensureGameBreakStyle();
  ov = document.createElement('div');
  ov.id = 'gameBreakOverlay';
  ov.className = 'game-break-overlay';
  ov.innerHTML = `
    <div class="game-break-card">
      <div class="game-break-header">
        <span class="game-break-title" id="gameBreakTitle"><i class="fa-solid fa-gamepad"></i> Giải lao chút nhé!</span>
        <button type="button" class="game-break-continue" id="gameBreakContinueBtn">Tiếp tục bài ôn tập →</button>
      </div>
      <iframe id="gameBreakFrame" class="game-break-frame" title="Mini-game giải lao"></iframe>
    </div>`;
  document.body.appendChild(ov);
  return ov;
}

/** Hiện 1 mini-game ngẫu nhiên toàn màn hình; gọi onContinue() khi học
 * sinh bấm "Tiếp tục bài ôn tập →" (chỉ khi đó mới thật sự sang câu tiếp
 * theo — xem nextQ()). */
function showGameBreak(onContinue) {
  const ov = _ensureGameBreakOverlay();
  const pick = GAME_BREAK_GAMES[Math.floor(Math.random() * GAME_BREAK_GAMES.length)];
  // innerHTML (không phải textContent) — pick.label chứa sẵn thẻ <i> Font
  // Awesome (đọc từ GAME_BREAK_GAMES, hằng số tự viết, an toàn).
  document.getElementById('gameBreakTitle').innerHTML = `<i class="fa-solid fa-gamepad"></i> Giải lao chút nhé! — ${pick.label}`;
  _writeMiniGameContext('gamebreak'); // bài đang làm dở — chưa có điểm, chỉ truyền chủ đề (xem _writeMiniGameContext())
  const frame = document.getElementById('gameBreakFrame');
  frame.src = pick.file;
  ov.classList.add('show');
  document.body.style.overflow = 'hidden';

  const btn = document.getElementById('gameBreakContinueBtn');
  const onClick = () => {
    ov.classList.remove('show');
    document.body.style.overflow = '';
    frame.src = 'about:blank'; // dừng hẳn game (âm thanh/animation...) khi đóng
    btn.removeEventListener('click', onClick);
    onContinue();
  };
  btn.addEventListener('click', onClick);
}

/* ============================================================
   § 10 — RENDER QUESTION  (Task 3 — xử lý linh hoạt theo type)
   ============================================================ */

/**
 * Hàm chính render câu hỏi — phân phối xuống render con theo type.
 * Xử lý:
 *   - Hiển thị imageUrl / image_file (img/) nếu có
 *   - Điều phối renderSingle / renderMulti / renderTrueFalse / renderMatching
 */
// Dạng câu mà hình minh hoạ đặt được CẠNH đáp án ở khu rộng (css/quiz-play.css .q-card.has-img). Nối/phân loại/kéo thả
// cần trọn bề ngang cho các cột của chúng nên giữ hình phía trên (hình tự co theo _fitQuestion).
const _SIDE_IMG_TYPES = ['single', 'multi', 'truefalse', 'list', 'ordering'];

function renderQuestion(idx) {
  State.current = idx;
  const q = State.questions[idx];
  if (!q) return;
  _preloadNextImage(idx);

  const panel = document.getElementById('qPanel');
  if (!panel) return;

  panel.classList.toggle('q-panel--hotspot', q.type === 'hotspot');


  // Thanh nút cố định ở đáy (css/quiz-play.css). Thứ tự trong DOM giữ nguyên
  // Câu trước → Câu tiếp/Nộp bài → Đánh dấu vì js/a11y-assistant.js bấm hộ theo
  // vị trí; nút Kiểm tra đáp án (chỉ Ôn luyện) thêm ở cuối, CSS tự xếp lại.
  // Chữ trong .nav-label: điện thoại ẩn chữ của nút phụ, chỉ còn icon.
  const navPrev = `<button type="button" class="btn-nav btn-prev" onclick="prevQ()" title="Câu trước (phím ←)" aria-label="Câu trước" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-left"></i><span class="nav-label">Câu trước</span></button>`;
  const navNext = idx < State.questions.length - 1
    ? `<button type="button" class="btn-nav btn-next-primary" onclick="nextQ()" title="Câu tiếp (phím →)"><span class="nav-label">Câu tiếp</span><i class="fa-solid fa-arrow-right"></i></button>`
    : `<button type="button" class="btn-nav btn-submit-last" onclick="confirmSubmit()"><span class="nav-label">Nộp bài</span><i class="fa-solid fa-check"></i></button>`;
  const navFlag = `<button type="button" class="btn-nav btn-flag ${State.flags.has(idx) ? 'flagged' : ''}" onclick="toggleFlag(${idx})" title="Đánh dấu để xem lại (phím F)" aria-pressed="${State.flags.has(idx)}" aria-label="${State.flags.has(idx) ? 'Bỏ đánh dấu' : 'Đánh dấu'}">
    ${State.flags.has(idx) ? '<i class="fa-solid fa-flag"></i><span class="nav-label">Bỏ đánh dấu</span>' : '<i class="fa-regular fa-flag"></i><span class="nav-label">Đánh dấu</span>'}
  </button>`;

  // Hình ảnh — ưu tiên imageUrl (từ image_file), sau đó SVG minh họa
  // (câu hotspot tự vẽ ảnh + vùng bấm bên trong renderHotspot() → không dùng block chung)
  const imgBlock = q.type === 'hotspot' ? '' : _buildImageBlock(q);

  // Nút "Kiểm tra đáp án" — CHỈ hiện ở chế độ "Ôn luyện" (State.examMode
  // === 'practice'), không có ở "Kiểm tra" (đúng tinh thần thi thật —
  // không biết đúng/sai cho tới lúc nộp bài). Xem checkCurrentAnswer()
  // ở § 6b — mỗi lần đổi câu, panel bị dựng lại từ đầu nên kết quả kiểm
  // tra của câu trước KHÔNG còn sót lại (id trùng nhưng nội dung rỗng).
  const practiceCheckBlock = State.examMode === 'practice'
    ? `<div class="q-check-wrap">
         <div class="q-check-result" id="qCheckResult"></div>
       </div>`
    : '';
  const navCheck = State.examMode === 'practice'
    ? (State.checked[idx]
      ? `<button type="button" class="btn-check-answer is-done" disabled aria-disabled="true" title="Mỗi câu chỉ kiểm tra 1 lần — đáp án đã khoá"><i class="fa-solid fa-lock"></i><span>Đã<span class="nav-label"> kiểm tra</span></span></button>`
      : `<button type="button" class="btn-check-answer" onclick="checkCurrentAnswer()" title="Mỗi câu chỉ kiểm tra được 1 lần — sau đó không đổi đáp án được"><i class="fa-solid fa-circle-check"></i><span>Kiểm tra<span class="nav-label"> đáp án</span></span></button>`)
    : '';

  panel.innerHTML = `
    <div class="q-card${q.type === 'hotspot' ? ' q-card--hotspot' : ''}${imgBlock && _SIDE_IMG_TYPES.includes(q.type) ? ' has-img' : ''}" data-qtype="${q.type}">
      <div class="q-header">
        <div class="q-badge">${idx + 1}</div>
        <div class="q-meta">
          <div class="q-text${String(q.question || '').length > 260 ? ' q-text--long' : ''}">${q.question}</div>
        </div>
      </div>
      ${imgBlock}
      <div id="q-body"></div>
      ${practiceCheckBlock}
    </div>
    <div class="q-nav">${navPrev}${navNext}${navFlag}${navCheck}</div>`;

  // Gọi render theo type
  const renderers = {
    single:    renderSingle,
    multi:     renderMulti,
    truefalse: renderTrueFalse,
    matching:  renderMatching,
    hotspot:   renderHotspot,
    list:      renderList,
    classify:  renderClassify,
    ordering:  renderOrdering,
    dragfill:  renderFillBlank,
    selectfill:renderFillBlank,
  };
  (renderers[q.type] || (() => {}))(q, idx);

  // Mọi câu có hình đều có nút phóng to riêng, kể cả hotspot/matching/classify.
  _attachQuestionImageZoom(panel);

  if (State.examMode === 'practice' && State.checked[idx]) {
    _lockCheckedAnswer();
    if (window.EduGrading) _renderCheckResult(_buildQuestionDetail(q, idx));
    else _ensureGrading();
  }

  updateSidebar();
  panel.scrollTop = 0;
  _fitQuestion(panel);
}

/* ── Co giãn theo chỗ trống: câu ngắn thì chữ và ô đáp án to ra cho dễ đọc,
   câu dài giữ cỡ gọn. Thử từ mức to nhất (fit-3) xuống, lấy mức đầu tiên vừa
   khung; fit-s là nấc nhỉnh hơn cỡ gọn một chút. Đáp án 2 cột thử thêm bản
   1 cột (fit-1col) khi còn đủ chỗ. ── */
const _FIT_STEPS = [[3, true], [3, false], [2, true], [2, false], [1, true], [1, false], ['s', true], ['s', false], [0, false], ['t', false]]; // 't': nấc gọn cuối, chỉ khi không nấc nào vừa

function _fitClear(card) {
  card.classList.remove('fit-s', 'fit-t', 'fit-1', 'fit-2', 'fit-3', 'fit-1col');
}

function _fitApply(card, level, oneCol) {
  _fitClear(card);
  if (level) card.classList.add('fit-' + level);
  if (oneCol) card.classList.add('fit-1col');
}

function _fitOverflows(panel) {
  return panel.scrollHeight - panel.clientHeight > 2;
}

function _fitQuestion(panel, from = 0) {
  const card = panel?.querySelector('.q-card');
  if (!card || card.classList.contains('q-card--hotspot') || !panel.clientHeight) return;
  _capCheckColumn(panel, card);
  if (from === 0) card.classList.remove('q-side'); // xoay máy / đổi cỡ: tính lại từ đầu
  const has2col = !!card.querySelector('.options-list--2col');
  // Thử mọi nấc còn lại, chọn nấc vừa khung mà câu cao nhất (lấp chỗ trống nhiều nhất).
  const bestStep = () => {
    let best = -1, bestH = -1;
    for (let i = from; i < _FIT_STEPS.length; i++) {
      const [level, oneCol] = _FIT_STEPS[i];
      if (oneCol && !has2col) continue;
      _fitApply(card, level, oneCol);
      if (_fitOverflows(panel)) continue;
      if (card.offsetHeight > bestH + 4) { best = i; bestH = card.offsetHeight; }
    }
    return best;
  };
  // Câu có hình (12/2026): trước đây chỉ chữ co lại, hình giữ tới 64% màn → đáp án bị đẩy xuống dưới thanh nút, phải
  // cuộn mới thấy (dễ sót đáp án). Nay hình cũng co từng nấc: lấy hình TO NHẤT mà cả đề + đáp án vẫn vừa khung với
  // chữ từ cỡ "s" trở lên; không được thì ưu tiên chữ cỡ thường (hình nhỏ hơn) trước nấc gọn 't'; vẫn không vừa thì
  // hình nhỏ nhất + chữ gọn nhất (cuộn là đường cuối).
  const caps = from === 0 ? _imgCaps(card) : [card.style.getPropertyValue('--qimg-max')];
  const rank = (b) => (_FIT_STEPS[b][0] === 't' ? 2 : _FIT_STEPS[b][0] === 0 ? 1 : 0);
  const setCap = (cap) => { if (cap) card.style.setProperty('--qimg-max', cap); else card.style.removeProperty('--qimg-max'); };
  const search = () => {
    let pick = -1, fallback = null;
    for (const cap of caps) {
      setCap(cap);
      const b = bestStep();
      if (b < 0) continue;
      if (rank(b) === 0) return { cap, b, r: 0, over: 0 };
      if (!fallback || rank(b) < fallback.r) fallback = { cap, b, r: rank(b), over: 0 };
    }
    if (fallback) return fallback;
    pick = _FIT_STEPS.length - 1; // không nấc nào vừa: chữ gọn nhất, hình nhỏ nhất (nấc cuối của vòng trên)
    _fitApply(card, ..._FIT_STEPS[pick]);
    return { cap: caps[caps.length - 1], b: pick, r: 3, over: panel.scrollHeight - panel.clientHeight };
  };
  // Điện thoại xoay ngang (màn thấp, bề ngang dư): thử cả bố cục ĐỀ (+ hình) bên trái – ĐÁP ÁN bên phải (.q-side) lẫn
  // xếp chồng; giữ cách vừa khung hơn (chữ to hơn, hoặc phần bị khuất ít hơn). Câu có hình thử bố cục 2 cột trước.
  let res = null;
  if (from === 0 && _sideFitAllowed(panel, card)) {
    for (const side of card.classList.contains('has-img') && innerHeight <= 500 ? [true, false] : [false, true]) {
      card.classList.toggle('q-side', side);
      const r = search(); r.side = side;
      if (!res || r.r < res.r || (r.r === res.r && r.over < res.over)) res = r;
      if (res.r === 0) break;
    }
    card.classList.toggle('q-side', res.side);
  } else res = search();
  setCap(res.cap);
  _fitApply(card, ..._FIT_STEPS[res.b]);
  card.dataset.fitStep = res.b;
  if (from === 0) _fitWatch(panel, card);
  _updateMoreHint(panel);
}

/** Bố cục đề trái – đáp án phải (.q-side): chỉ thử ở màn ngang (rộng hơn cao) đủ bề ngang. Câu có hình ở khu ≥860px đã có
 * bố cục hình trái – đáp án phải riêng (css/quiz-play.css .has-img). */
function _sideFitAllowed(panel, card) {
  if (card.classList.contains('has-check') || innerWidth <= innerHeight || panel.clientWidth < 560) return false;
  return !(card.classList.contains('has-img') && panel.clientWidth >= 860);
}

/** Màn quá thấp (điện thoại, nhất là xoay ngang) mà co hết cỡ vẫn không vừa: nhãn nổi "Còn phần bên dưới" ngay trên
 * hàng nút đáy để em không bỏ sót đáp án bị khuất; bấm thì cuộn xuống, kéo hết thì tự ẩn. Nằm CUỐI .q-nav —
 * js/a11y-assistant.js chỉ dùng 3 nút đầu. */
function _updateMoreHint(panel) {
  const nav = panel?.querySelector('.q-nav');
  if (!nav) return;
  let hint = nav.querySelector('.q-more-hint');
  const hidden = panel.scrollHeight - panel.clientHeight - panel.scrollTop > 12;
  if (!hint) {
    if (!hidden) return;
    hint = document.createElement('button');
    hint.type = 'button';
    hint.className = 'q-more-hint';
    hint.innerHTML = '<i class="fa-solid fa-arrow-down" aria-hidden="true"></i> Còn phần bên dưới — kéo xuống xem hết';
    hint.addEventListener('click', () => panel.scrollBy({ top: Math.round(panel.clientHeight * 0.7), behavior: 'smooth' }));
    nav.appendChild(hint);
  }
  hint.hidden = !hidden;
  if (!panel.dataset.moreHintBound) {
    panel.dataset.moreHintBound = '1';
    let raf = 0;
    panel.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => _updateMoreHint(panel)); }, { passive: true });
  }
}

/** Các nấc chiều cao tối đa của hình minh hoạ (lớn → nhỏ). '' = cỡ mặc định trong CSS. Không có hình: chỉ 1 nấc. */
function _imgCaps(card) {
  const img = card.querySelector('.img-illus-custom img');
  if (!img) return [''];
  const base = Math.min(innerHeight * 0.64, 680);
  // Điện thoại: cho hình nhỏ thêm (dọc tới 90px, xoay ngang ≤500px tới 64px) — đã có nút kính lúp phóng to, còn hơn đáp
  // án bị khuất. Chỉ xuống tới đó khi các cỡ hình lớn hơn đều không vừa (vòng lặp _fitQuestion thử từ to tới nhỏ).
  const low = innerHeight <= 500, phone = low || innerWidth <= 720, min = low ? 64 : phone ? 90 : 110;
  const steps = phone ? [0.78, 0.6, 0.46, 0.34, 0.26, 0.2, 0.15] : [0.78, 0.6, 0.46, 0.34, 0.26];
  return ['', ...new Set(steps.map((f) => Math.max(min, Math.round(base * f)) + 'px'))];
}

// Nội dung đổi sau khi đã co giãn (ảnh tải xong, thẻ được kéo vào nhóm, cửa sổ
// đổi cỡ) → nếu tràn thì hạ tiếp từ nấc hiện tại. Chỉ đi xuống nên không lặp vô hạn.
let _fitObserver = null;
let _fitResizeBound = false;
function _fitWatch(panel, card) {
  if (typeof ResizeObserver === 'function') {
    _fitObserver?.disconnect();
    // Đổi lớp ở khung hình sau (rAF), không đổi ngay trong callback — tránh vòng lặp đo của trình duyệt.
    // Theo dõi cả hàng nút đáy: chip "Còn N dòng chưa chọn" hiện SAU lần co đầu → hàng nút cao thêm ~40px, khu câu hỏi
    // thấp lại mà thẻ câu không đổi cỡ (trước: đáp án cuối bị khuất ~18px trên điện thoại). Hàng nút đổi cao → co lại từ đầu.
    const nav = panel.querySelector('.q-nav');
    let navH = nav ? nav.offsetHeight : 0;
    _fitObserver = new ResizeObserver(() => requestAnimationFrame(() => {
      if (!card.isConnected) return;
      _updateMoreHint(panel);
      if (nav && nav.offsetHeight !== navH) { navH = nav.offsetHeight; _fitQuestion(panel); return; }
      if (!_fitOverflows(panel)) return;
      const cur = +card.dataset.fitStep || 0;
      if (cur < _FIT_STEPS.length - 1) _fitQuestion(panel, cur + 1);
    }));
    _fitObserver.observe(card);
    if (nav) _fitObserver.observe(nav);
  }
  card.querySelectorAll('img').forEach(img => {
    if (!img.complete) img.addEventListener('load', () => _fitQuestion(panel), { once: true });
  });
  if (!_fitResizeBound) {
    _fitResizeBound = true;
    let t = null;
    window.addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => { const p = document.getElementById('qPanel'); if (p && p.offsetParent) _fitQuestion(p); }, 150);
    });
  }
}

/* ============================================================
   § 6b — "KIỂM TRA ĐÁP ÁN" NGAY TRONG LÚC LÀM — CHỈ CHẾ ĐỘ ÔN LUYỆN
   ────────────────────────────────────────────────────────────
   Tái dùng NGUYÊN VẸN phần chấm điểm (_buildQuestionDetail(), § 16) và
   phần dựng HTML đúng/sai (js/review-detail.js — vốn dùng cho màn "Xem
   chi tiết" SAU KHI nộp bài) để hiện đúng/sai + giải thích NGAY khi học
   sinh bấm nút, không cần đợi nộp cả bài — đúng tinh thần "Ôn luyện":
   biết ngay mình đúng/sai ở đâu và VÌ SAO để hiểu chứ không chỉ để biết
   điểm. Ở chế độ "Kiểm tra" không có nút này (không được xem đáp án
   giữa chừng — giữ đúng tính chất 1 bài thi thật).
   ============================================================ */

/** Chấm + hiện đúng/sai + giải thích cho ĐÚNG câu đang xem — gọi từ nút
 * "Kiểm tra đáp án" (chỉ render ở chế độ 'practice', xem renderQuestion()).
 * MỖI CÂU CHỈ KIỂM TRA 1 LẦN (11/2026): trước đây bấm lại được (Ẩn kết quả → đổi đáp án → kiểm tra tiếp) nên học sinh
 * thử lần lượt từng đáp án tới khi "Chính xác". Nay kiểm tra xong là ghi State.checked, khoá phần trả lời
 * (_lockCheckedAnswer) và nút thành "Đã kiểm tra". Chưa chọn đáp án thì KHÔNG tính lượt (chỉ nhắc chọn trước). */
function checkCurrentAnswer() {
  if (State.examMode !== 'practice') return; // phòng hờ — nút này vốn không tồn tại ở chế độ Kiểm tra
  const i = State.current;
  const q = State.questions[i];
  if (!q || State.checked[i]) return;

  if (!window.EduGrading) { // xem _ensureGrading()
    _ensureGrading();
    showNotification('Đang tải bộ chấm điểm — thử lại sau vài giây.', 'warning');
    return;
  }
  const d = _buildQuestionDetail(q, i);
  if (d.status === 'skipped') {
    // Chưa trả lời: không tốn lượt, không dựng khung kết quả (bố cục câu giữ nguyên) — chỉ nhắc + nháy chip "Còn N…".
    showNotification('Em chưa chọn đáp án — chọn xong rồi bấm Kiểm tra nhé.', 'warning');
    const chip = document.querySelector('#exam .q-nav > .q-pending');
    if (chip) { chip.classList.remove('q-pending-flash'); void chip.offsetWidth; chip.classList.add('q-pending-flash'); }
    return;
  }
  _renderCheckResult(d);

  State.checked[i] = d.status === 'correct' ? 'correct' : 'incorrect';
  _lockCheckedAnswer();
  const btn = document.querySelector('.btn-check-answer');
  if (btn) {
    btn.disabled = true; btn.setAttribute('aria-disabled', 'true'); btn.classList.add('is-done');
    btn.title = 'Mỗi câu chỉ kiểm tra 1 lần — đáp án đã khoá';
    btn.innerHTML = '<i class="fa-solid fa-lock"></i><span>Đã<span class="nav-label"> kiểm tra</span></span>';
  }
  saveInProgress(); // tải lại trang vẫn giữ khoá
  updateSidebar();
  _showCheckResult(); // sau khoá + updateSidebar: dòng "Em đã chọn…" đã ẩn, đo đúng chiều cao thật
}

/** Cột kết quả bên phải (khu rộng) cao tối đa bằng phần nhìn thấy, dài hơn thì tự cuộn RIÊNG cột đó: câu sắp xếp/phân
 * loại có danh sách đáp án dài không đẩy cả câu phải cuộn, và không làm _fitQuestion thu nhỏ chữ đáp án bên trái. */
function _capCheckColumn(panel, card) {
  const wrap = card.querySelector('.q-check-wrap');
  if (!wrap) return;
  wrap.style.maxHeight = '';
  if (!card.classList.contains('has-check') || getComputedStyle(card).display !== 'grid') return;
  const nav = panel.querySelector('.q-nav');
  const top = wrap.getBoundingClientRect().top + panel.scrollTop - panel.getBoundingClientRect().top;
  const avail = panel.clientHeight - (nav ? nav.offsetHeight : 0) - top - 28; // 28: đệm đáy thẻ + lề
  wrap.style.maxHeight = Math.max(220, Math.round(avail)) + 'px';
}

/** Kết quả kiểm tra phải hiện NGAY, cùng lúc với các đáp án vừa tô xanh/đỏ — không bắt em kéo xuống, mà cũng không
 * cuộn đáp án ra khỏi màn hình (trước 12/2026: cuộn tới phần giải thích → "Đáp án đúng là ô màu xanh" mà không thấy ô nào).
 * Khu câu hỏi rộng: kết quả sang cột phải cạnh đáp án (css/quiz-play.css .q-card.has-check). Sau đó co giãn lại cỡ chữ
 * cho CẢ câu + kết quả vừa 1 khung. Vẫn tràn (điện thoại) thì chỉ cuộn vừa đủ cho dòng Đúng/Sai lộ ra ở đáy. */
function _showCheckResult() {
  const panel = document.getElementById('qPanel');
  const card = panel?.querySelector('.q-card');
  if (!card) return;
  _fitQuestion(panel);
  // Câu nối 2 cột: đường nối vẽ theo toạ độ đo — cột trái vừa hẹp lại nên vẽ lại sau khi bố cục xong.
  if (State.questions[State.current]?.type === 'matching') requestAnimationFrame(() => drawMatchLines(State.current));
  const banner = document.querySelector('#qCheckResult .q-check-banner');
  if (banner && _fitOverflows(panel)) {
    const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    banner.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  }
}

/** Khoá phần trả lời của câu đang xem (đã kiểm tra): inert + chặn ở pha capture mọi click/chạm/kéo/phím —
 * kể cả .click() do phím tắt 1–9/A–E gọi (inert không chặn click từ code). Panel dựng lại mỗi lần đổi câu
 * nên khoá chỉ sống tới khi rời câu; renderQuestion() gọi lại cho câu đã kiểm tra. */
const _LOCK_EVENTS = ['click', 'pointerdown', 'mousedown', 'touchstart', 'dragstart', 'drop', 'keydown', 'change', 'input'];
function _blockLocked(e) { e.stopPropagation(); e.preventDefault(); }
function _lockCheckedAnswer() {
  const body = document.getElementById('q-body');
  if (!body || body.dataset.locked === '1') return;
  body.dataset.locked = '1';
  body.classList.add('is-locked');
  body.setAttribute('inert', '');
  body.setAttribute('aria-disabled', 'true');
  _LOCK_EVENTS.forEach((t) => body.addEventListener(t, _blockLocked, true));
}

/** Vẽ banner Đúng/Sai/Chưa trả lời + phần giải thích (tái dùng
 * _rdBuildDetailBody() của js/review-detail.js) vào #qCheckResult. */
function _renderCheckResult(d) {
  const el = document.getElementById('qCheckResult');
  if (!el) return;
  el.closest('.q-card')?.classList.add('has-check'); // khu rộng: kết quả sang cột phải cạnh đáp án

  if (d.status === 'skipped') {
    el.innerHTML = `<div class="q-check-banner q-check-skip">
      <i class="fa-solid fa-hand"></i> Bạn chưa trả lời câu này — hãy chọn đáp án rồi bấm lại "Kiểm tra đáp án" nhé.
    </div>`;
    window.dispatchEvent(new CustomEvent('edu:answer-checked', { detail: d }));
    return;
  }

  const isCorrect = d.status === 'correct';
  const banner = `<div class="q-check-banner ${isCorrect ? 'q-check-correct' : 'q-check-wrong'}">
    ${isCorrect ? '<i class="fa-solid fa-circle-check"></i> Chính xác! Làm tốt lắm.' : '<i class="fa-solid fa-circle-xmark"></i> Chưa đúng — xem đáp án đúng và giải thích để hiểu vì sao nhé.'}
  </div>`;
  // showQuestionText:false vì đề bài đã hiển thị sẵn ngay phía trên trong
  // .q-header — lặp lại lần nữa ở đây sẽ dư thừa (khác với review-detail.js
  // dùng ở màn kết quả, nơi câu hỏi CHƯA hiển thị ở đâu khác).
  const body = (typeof _rdBuildDetailBody === 'function')
    ? _rdBuildDetailBody(d, { showQuestionText: false })
    : '';
  el.innerHTML = banner + body;
  // js/kid-mode.js: tô đúng/sai ngay trên đáp án + thẻ "Nhớ nhé" cho học sinh tiểu học.
  window.dispatchEvent(new CustomEvent('edu:answer-checked', { detail: d }));
}

/**
 * Xây dựng khối hình ảnh cho câu hỏi.
 * Task 3: ưu tiên img/ từ image_file, sau đó SVG tự động.
 */
/** Ảnh câu hỏi lỗi (mạng yếu/ảnh thiếu): hiện thông báo + nút "Tải lại hình" thay vì
 *  ẩn lặng lẽ — nếu ẩn, học sinh không biết câu hỏi đang thiếu hình để trả lời. */
function _imgLoadFailed(img) {
  const box = img.parentElement;
  if (!box || box.dataset.imgFailed) return;
  box.dataset.imgFailed = '1';
  const src = img.getAttribute('src');
  img.style.display = 'none';
  const note = document.createElement('div');
  note.style.cssText = 'padding:.75rem;border:2px dashed var(--border);border-radius:8px;font-size:.9rem;';
  note.innerHTML = '<i class="fa-solid fa-image"></i> Chưa tải được hình minh họa. ' +
    '<button type="button" class="btn-nav" style="margin-left:.5rem">Tải lại hình</button>';
  note.querySelector('button').addEventListener('click', () => {
    delete box.dataset.imgFailed;
    note.remove();
    img.style.display = '';
    img.src = src + (src.indexOf('?') === -1 ? '?' : '&') + 'r=' + Date.now();
  });
  box.appendChild(note);
}

/** Tải trước hình của câu kế tiếp (+1) để chuyển câu không phải chờ ảnh. */
function _preloadNextImage(idx) {
  try {
    const next = State.questions[idx + 1];
    if (!next || next.type === 'hotspot') return;
    const src = next.imageUrl || (next.image_file ? `img/${next.image_file}` : '');
    if (src) { const im = new Image(); im.decoding = 'async'; im.src = src; }
  } catch (e) { /* tải trước chỉ là tối ưu, bỏ qua lỗi */ }
}

function _buildImageBlock(q) {
  // Ưu tiên 1: imageUrl đã set sẵn trong JSON (ví dụ: "img/Picture56.png")
  if (q.imageUrl) {
    return `
      <div class="img-illus-custom" style="margin:.5rem 0 1rem;text-align:center;">
        <img src="${q.imageUrl}"
             alt="Hình minh họa câu hỏi ${q.id || ''}"
             decoding="async"
             style="width:auto;max-width:100%;max-height:min(52vh,520px);
                    border:2px solid var(--border);box-shadow:var(--shadow);"
             onerror="_imgLoadFailed(this)"/>
      </div>`;
  }

  // Ưu tiên 2: image_file có nhưng chưa có imageUrl
  if (q.image_file) {
    const url = `img/${q.image_file}`;
    return `
      <div class="img-illus-custom" style="margin:.5rem 0 1rem;text-align:center;">
        <img src="${url}"
             alt="Hình minh họa"
             decoding="async"
             style="width:auto;max-width:100%;max-height:min(52vh,520px);
                    border:2px solid var(--border);box-shadow:var(--shadow);"
             onerror="_imgLoadFailed(this)"/>
      </div>`;
  }

  // Ưu tiên 3: SVG minh họa tự động (gọi getImageIllustration nếu tồn tại)
  if (q.image) {
    if (typeof getImageIllustration === 'function') {
      return getImageIllustration(q);
    }
  }

  return '';
}

/* ============================================================
   § 11 — RENDER SINGLE  (type = "single")
   Chỉ cho chọn 1 đáp án, so khớp với correct[0]
   ============================================================ */

function _attachQuestionImageZoom(panel) {
  if (!panel) return;

  panel.querySelectorAll('.q-card img').forEach(img => {
    // Ảnh tương tác (hotspot) có nút phóng to riêng bên ngoài sân khấu.
    // Không được bọc lại bằng thumbnail cạnh ảnh vì sẽ làm co ảnh và lệch
    // toàn bộ hệ toạ độ hotspot.
    if (img.dataset.hotspotImage === '1') return;
    // Ảnh trong câu "Phân loại" (classify) ĐÃ có sẵn nút phóng to riêng
    // gắn trực tiếp trong renderClassify() + CSS giới hạn kích thước nhỏ
    // gọn (.classify-chip-img img / .classify-zone-chip-img img). Nếu bọc
    // lại lần 2 ở đây, ảnh sẽ bị đổi sang CSS .q-image-zoom-wrap > img
    // (max-width:100%; height:auto) — mất giới hạn kích thước, ảnh phồng
    // to gần bằng kích thước gốc và tràn khỏi màn hình.
    if (img.dataset.classifyImage === '1') return;
    // Không xử lý ảnh đang nằm trong overlay phóng to.
    if (img.closest('.img-zoom-overlay')) return;
    if (img.dataset.zoomReady === '1') return;
    if (img.closest('[data-zoom-wrap="1"]')) return;

    img.dataset.zoomReady = '1';

    // THUMBNAILS MODE:
    // Tách kính lúp thành một thumbnail điều khiển nằm NGOÀI ảnh.
    // Không dùng position:absolute nên sẽ không thể đè lên chữ, đáp án
    // hoặc các phần tử khác; đồng thời tự co giãn tốt trên desktop/mobile.
    const wrap = document.createElement('span');
    wrap.className = 'q-image-zoom-wrap';
    wrap.setAttribute('data-zoom-wrap', '1');

    img.parentNode.insertBefore(wrap, img);
    wrap.appendChild(img);

    const thumb = document.createElement('span');
    thumb.className = 'q-image-zoom-thumb';
    thumb.title = 'Phóng to hình';
    thumb.setAttribute('aria-label', 'Phóng to hình');
    thumb.setAttribute('role', 'button');
    thumb.setAttribute('tabindex', '0');
    thumb.innerHTML = '<span class="q-image-zoom-thumb-icon" aria-hidden="true"><i class="fa-solid fa-magnifying-glass"></i></span>';

    const open = e => {
      e.preventDefault();
      e.stopPropagation();
      openImgZoom(img.currentSrc || img.src, img.alt || 'Hình minh họa');
    };
    thumb.addEventListener('click', open);
    thumb.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') open(e);
    });

    // Đặt thumbnail ở cuối wrapper, bên ngoài vùng ảnh.
    wrap.appendChild(thumb);
  });
}

function _hasImage(q) {
  return !!(q?.imageUrl || q?.image_file);
}

function renderSingle(q, qi) {
  const current = State.answers[qi];
  const ALPHA   = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const noMarker = _hasImage(q); // câu có ảnh minh hoạ → ẩn nhãn A/B/C/D, chỉ còn nội dung để click

  const useGrid = noMarker ? _shortImgOptions(q) : _shortOptions(q);

  document.getElementById('q-body').innerHTML = `
    <div class="options-list${useGrid ? ' options-list--2col' : ''}${useGrid && _tinyOptions(q) ? ' options-list--tiny' : ''}">
      ${(q.options || []).map((opt, j) => `
        <button class="option-btn ${noMarker ? 'no-marker' : ''} ${current === opt ? 'selected' : ''}"
                data-qi="${qi}"
                data-val="${encodeURIComponent(opt)}"
                onclick="selectSingle(this)">
          ${noMarker ? '' : `<div class="option-marker">${ALPHA[j] ?? (j + 1)}</div>`}
          <span>${opt}</span>
        </button>`).join('')}
    </div>`;
}

function selectSingle(el) {
  const qi  = parseInt(el.dataset.qi);
  const val = decodeURIComponent(el.dataset.val);
  State.answers[qi] = val;
  State.session.clicks++;
  document.querySelectorAll('#q-body .option-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  animatePick(el);
  updateSidebar();
}

/* ============================================================
   § 12 — RENDER MULTI  (type = "multi")
   Cho chọn nhiều đáp án — so khớp toàn bộ mảng correct[]
   ============================================================ */

function renderMulti(q, qi) {
  const current = State.answers[qi] || [];
  const ALPHA   = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const COLORS  = ['c0','c1','c2','c3','c4','c5'];
  const noMarker = _hasImage(q);

  // Gợi ý số lượng cần chọn
  const hint = q.correct?.length
    ? `Hãy chọn đúng <strong>${q.correct.length}</strong> đáp án`
    : 'Chọn tất cả đáp án đúng';

  // Nhiều lựa chọn (>4) hoặc đáp án ngắn → chia 2 cột để vừa màn hình, đỡ cuộn dài
  // (xem .options-list--2col trong style.css). Ảnh minh hoạ (noMarker)
  // thường đi kèm chú thích dài hơn nên vẫn giữ 1 cột cho dễ đọc.
  const useGrid = noMarker ? _shortImgOptions(q) : ((q.options || []).length > 4 || _shortOptions(q));

  document.getElementById('q-body').innerHTML = `
    <div class="multi-hint" style="
        background:var(--purple-lt);border:1.5px solid rgba(79,107,255,.25);
        border-radius:10px;padding:.55rem 1rem;margin-bottom:.8rem;
        font-size:.85rem;font-weight:700;color:var(--purple-ink);">
      <i class="fa-solid fa-square-check"></i> ${hint}
      <span id="multi-counter-${qi}" style="color:${q.correct?.length ? (current.length === q.correct.length ? 'var(--teal)' : 'var(--yellow)') : 'var(--muted)'};font-weight:600;margin-left:.5rem;">
        (Đã chọn: <span id="multi-count-${qi}">${current.length}</span>/${q.correct?.length || '?'})
      </span>
    </div>
    <div class="options-list${useGrid ? ' options-list--2col' : ''}">
      ${(q.options || []).map((opt, j) => {
        const cc  = COLORS[j % COLORS.length];
        const sel = current.includes(opt) ? `selected ${cc}` : '';
        return `<button class="option-btn multi-style ${noMarker ? 'no-marker' : ''} ${sel}"
                        data-qi="${qi}"
                        data-val="${encodeURIComponent(opt)}"
                        data-cc="${cc}"
                        onclick="selectMulti(this)">
          ${noMarker ? '' : `<div class="option-marker">${ALPHA[j] ?? (j + 1)}</div>`}
          <span>${opt}</span>
        </button>`;
      }).join('')}
    </div>`;
}

function selectMulti(el) {
  const qi  = parseInt(el.dataset.qi);
  const val = decodeURIComponent(el.dataset.val);
  const cc  = el.dataset.cc;
  const q   = State.questions[qi];
  const need = q?.correct?.length || 0;

  if (!State.answers[qi]) State.answers[qi] = [];
  const arr = State.answers[qi];
  const idx = arr.indexOf(val);

  if (idx >= 0) {
    arr.splice(idx, 1);
    el.classList.remove('selected', 'c0','c1','c2','c3','c4','c5');
  } else {
    // Chặn chọn quá số lượng yêu cầu — cảnh báo thay vì cho chọn thêm.
    if (need > 0 && arr.length >= need) {
      showNotification(`Chỉ được chọn tối đa ${need} đáp án cho câu này. Bỏ chọn bớt trước khi chọn đáp án khác.`, 'warning');
      return;
    }
    arr.push(val);
    el.classList.add('selected', cc);
    animatePick(el);
  }

  State.session.clicks++;

  // Cập nhật bộ đếm đã chọn
  const counter = document.getElementById(`multi-count-${qi}`);
  if (counter) counter.textContent = arr.length;
  const counterWrap = document.getElementById(`multi-counter-${qi}`);
  if (counterWrap && need > 0) counterWrap.style.color = arr.length === need ? 'var(--teal)' : 'var(--yellow)';

  updateSidebar();
}

/* ============================================================
   § 13 — RENDER TRUEFALSE  (type = "truefalse")
   Hiển thị bảng statements — nút label_true / label_false động
   ============================================================ */

function renderTrueFalse(q, qi) {
  const current = State.answers[qi] || {};

  // Label động: lấy từ JSON, mặc định ĐÚNG/SAI
  const lT = q.label_true  || 'ĐÚNG';
  const lF = q.label_false || 'SAI';

  let stmts = q.statements || [];

  // Fallback: nếu statements rỗng hoặc placeholder, parse từ question text
  const PLACEHOLDER_RE = /có \/ không cho từng|đúng \/ sai cho từng|đúng\/sai cho từng/i;
  if (stmts.length === 1 && PLACEHOLDER_RE.test(stmts[0]?.text || '')) {
    const lines = q.question.split(/\n/).map(l => l.trim()).filter(l => /^[-•\d]/.test(l));
    if (lines.length > 0) {
      stmts = lines.map(l => ({
        text:   l.replace(/^[-•\d]+[.)\s]*/, '').trim(),
        answer: stmts[0].answer || 'true'
      }));
    }
  }

  // Đếm đã trả lời bao nhiêu / tổng
  const answeredCount = Object.keys(current).length;

  document.getElementById('q-body').innerHTML = `
    <div class="tf-toolbar">
      <div id="tf-counter-${qi}" class="tf-counter" data-total="${stmts.length}">
        <i class="fa-solid fa-list-check"></i> Trả lời từng câu (${answeredCount}/${stmts.length} đã chọn)
      </div>
    </div>
    <div class="tf-list">
      ${stmts.map((st, j) => `
        <div class="tf-row ${
              current[j] === 'true'  ? 'is-true' :
              current[j] === 'false' ? 'is-false' : ''
            }" id="tf-row-${qi}-${j}">
          <div class="tf-row-main">
            <span class="tf-row-num">${j + 1}</span>
            <span class="tf-row-text">${st.text}</span>
          </div>
          <div class="tf-row-actions">
            <button class="tf-btn tf-btn-true ${current[j] === 'true' ? 'selected-true' : ''}"
                    data-qi="${qi}" data-j="${j}" data-v="true"
                    onclick="selectTF(this)">${lT}</button>
            <button class="tf-btn tf-btn-false ${current[j] === 'false' ? 'selected-false' : ''}"
                    data-qi="${qi}" data-j="${j}" data-v="false"
                    onclick="selectTF(this)">${lF}</button>
          </div>
        </div>`).join('')}
    </div>`;
}

function selectTF(el) {
  const qi = parseInt(el.dataset.qi);
  const j  = parseInt(el.dataset.j);
  const v  = el.dataset.v;

  if (!State.answers[qi]) State.answers[qi] = {};
  State.answers[qi][j] = v;
  State.session.clicks++;

  // Cập nhật UI row
  const row = el.closest('.tf-row');
  if (row) {
    row.querySelectorAll('.tf-btn').forEach(b => b.classList.remove('selected-true','selected-false'));
    el.classList.add(v === 'true' ? 'selected-true' : 'selected-false');
    row.classList.remove('is-true','is-false');
    row.classList.add(v === 'true' ? 'is-true' : 'is-false');
  }

  // Cập nhật bộ đếm "x/y đã chọn" ở đầu câu (trước đây bị bỏ sót, khiến
  // bộ đếm luôn đứng yên ở 0 dù đã trả lời hết — xem ảnh lỗi báo cáo).
  const counterEl = document.getElementById(`tf-counter-${qi}`);
  if (counterEl) {
    const total = parseInt(counterEl.dataset.total, 10) || 0;
    const count = Object.keys(State.answers[qi] || {}).length;
    counterEl.innerHTML = `<i class="fa-solid fa-list-check"></i> Trả lời từng câu (${count}/${total} đã chọn)`;
  }

  updateSidebar();
}

/* ============================================================
   § 14 — RENDER MATCHING  (type = "matching")
   • Câu có ảnh + vùng bấm (q.regions)         → renderMatchingRegions
     (giữ nguyên cơ chế kéo-thả / nhấn-chip cũ, vì đáp án nằm trên ảnh)
   • Câu thuần chữ (không có regions)          → renderMatchingTwoCol
     (giao diện NỐI 2 CỘT: nhấn 1 ô trái → nhấn 1 ô phải, có
     đường nối SVG vẽ trực tiếp giữa 2 ô, giống bài tập "nối cột"
     truyền thống thay vì kéo chip vào ô trống)
   ============================================================ */

function renderMatching(q, qi) {
  const body = document.getElementById('q-body');
  if (!body) return;

  if (!q.pairs || q.pairs.length === 0) {
    body.innerHTML = `<div class="q-img-notice"><i class="fa-regular fa-image"></i> Câu nối cột này dùng hình ảnh — vui lòng xem đề thi in.</div>`;
    return;
  }

  if (!State.matching[qi]) State.matching[qi] = {};
  const matched    = State.matching[qi];
  const leftItems  = q._leftShuffled || q.pairs.map(p => p.left);
  const hasRegions = _hasRegions(q);

  if (hasRegions) {
    renderMatchingRegions(q, qi, matched, leftItems, body);
  } else {
    renderMatchingTwoCol(q, qi, matched, leftItems, body);
  }
}

/* ── Nhánh cũ: nối cột trên ẢNH (kéo-thả / nhấn-chip → nhấn vùng ảnh) ── */
function renderMatchingRegions(q, qi, matched, leftItems, body) {
  // Nếu pairs có "right_img", đáp án được hiển thị dạng HÌNH ẢNH thay vì chữ
  // (ví dụ: nối mô tả với ký hiệu lưu đồ). Map: right-text → đường dẫn ảnh.
  const rightImgMap = {};
  q.pairs.forEach(p => { if (p.right_img) rightImgMap[p.right] = p.right_img; });
  const _chipContent = r => rightImgMap[r]
    ? `<img class="match-shape-img" src="${rightImgMap[r]}" alt="${r}" draggable="false">`
    : r;

  // Đếm số lần mỗi right value CẦN dùng
  const rightCount = {};
  q.pairs.forEach(p => { rightCount[p.right] = (rightCount[p.right] || 0) + 1; });

  // Đếm số lần đã đặt
  const placedCount = {};
  Object.values(matched).forEach(r => { placedCount[r] = (placedCount[r] || 0) + 1; });

  const uniqueRights = q._rightShuffled || [...new Set(q.pairs.map(p => p.right))];

  // Tạo pool chips: mỗi right còn lại (chưa đặt)
  const poolChips = [];
  uniqueRights.forEach(r => {
    const remain = Math.max(0, (rightCount[r] || 0) - (placedCount[r] || 0));
    for (let i = 0; i < remain; i++) {
      poolChips.push({ r, id: `chip-${qi}-${encodeURIComponent(r)}-${i}` });
    }
  });

  const answeredPairs = Object.keys(matched).length;

  body.innerHTML = `
    <div class="match-hint">
      <i class="fa-solid fa-arrow-pointer"></i> Kéo thả hoặc <strong>nhấn chip → nhấn ô</strong> để nối cột
      <span class="match-hint-count">${answeredPairs}/${leftItems.length} đã nối</span>
    </div>

    <div class="drag-pool-title"><i class="fa-solid fa-box-archive"></i> Đáp án — kéo hoặc nhấn để chọn:</div>
    <div class="drag-pool" id="dragPool-${qi}">
      ${poolChips.length > 0
        ? poolChips.map(({ r, id }) => `
            <div class="drag-chip ${rightImgMap[r] ? 'drag-chip-img' : ''}"
                 draggable="true"
                 data-right="${encodeURIComponent(r)}"
                 data-qi="${qi}"
                 id="${id}">${rightImgMap[r] ? '' : '<i class="fa-solid fa-grip-vertical"></i> '}${_chipContent(r)}</div>`).join('')
        : `<span class="pool-done"><i class="fa-solid fa-circle-check"></i> Đã điền hết — nhấn <i class="fa-solid fa-xmark"></i> để thay đổi</span>`}
    </div>

    <div class="matching-container">
      <div class="matching-col">
        <div class="matching-col-title">Cột trái</div>
        ${_buildRegionPicker(q, qi, matched)}
      </div>
      <div class="match-arrow">→</div>
      <div class="match-right-col">
        <div class="matching-col-title">Kéo đáp án vào đây</div>
        ${leftItems.map((left, idx) => `
          <div class="match-drop-slot ${matched[left] ? 'filled' : 'empty-hint'}"
               data-qi="${qi}"
               data-left="${encodeURIComponent(left)}"
               id="slot-${qi}-${idx}">
            <span class="slot-label">${left.length > 22 ? left.slice(0,22)+'…' : left} →</span>
            ${matched[left]
              ? `<span class="slot-content">${_chipContent(matched[left])}</span>
                 <button class="slot-remove"
                         data-qi="${qi}" data-left="${encodeURIComponent(left)}"
                         onclick="removeMatchDrop(this)"><i class="fa-solid fa-xmark"></i></button>`
              : ''}
          </div>`).join('')}
      </div>
    </div>`;

  // Gắn drag & drop events
  body.querySelectorAll('.drag-chip').forEach(chip => {
    chip.addEventListener('dragstart', onDragStart);
    chip.addEventListener('dragend',   onDragEnd);
    chip.addEventListener('click',     onChipTap);
  });
  body.querySelectorAll('.match-drop-slot').forEach(slot => {
    slot.addEventListener('dragover',  onDragOver);
    slot.addEventListener('dragleave', onDragLeave);
    slot.addEventListener('drop',      onDrop);
    slot.addEventListener('click',     onSlotTap);
  });
  body.querySelectorAll('.match-region-hotspot').forEach(hotspot => {
    hotspot.addEventListener('click',    onRegionTap);
    hotspot.addEventListener('dragover', onDragOver);
    hotspot.addEventListener('dragleave',onDragLeave);
    hotspot.addEventListener('drop',     onRegionDrop);
  });
}

/* ── Nhánh mới: NỐI 2 CỘT bằng đường kẻ SVG ─────────────────────
   Nhấn 1 ô cột trái rồi nhấn 1 ô cột phải (hoặc ngược lại) để nối;
   nhấn lại 1 ô trái đã nối để gỡ. Hỗ trợ right value trùng lặp
   (một ô phải có thể nhận nhiều đường nối, hiện đếm x/y). ── */
/** Cột nào chữ dài hơn thì rộng hơn (trong khoảng 0,75–1,6 lần) — đỡ bị bóp thành cột chữ cao ngất trên điện thoại. */
function _match2colRatio(leftItems, rights, imgMap) {
  const avg = arr => arr.reduce((s, t) => s + String(t).length, 0) / Math.max(1, arr.length);
  const l = avg(leftItems), r = rights.some(x => imgMap[x]) ? 20 : avg(rights);
  const ratio = Math.min(1.6, Math.max(0.75, Math.sqrt(l / r)));
  return `--m2-left:${ratio.toFixed(2)};--m2-right:1`;
}

function renderMatchingTwoCol(q, qi, matched, leftItems, body) {
  const rightImgMap = {};
  q.pairs.forEach(p => { if (p.right_img) rightImgMap[p.right] = p.right_img; });
  const _chipContent = r => rightImgMap[r]
    ? `<img class="match-shape-img" src="${rightImgMap[r]}" alt="${r}">`
    : r;

  const rightCount = {};
  q.pairs.forEach(p => { rightCount[p.right] = (rightCount[p.right] || 0) + 1; });

  const placedCount = {};
  Object.values(matched).forEach(r => { placedCount[r] = (placedCount[r] || 0) + 1; });

  const uniqueRights   = q._rightShuffled || [...new Set(q.pairs.map(p => p.right))];
  const answeredPairs  = Object.keys(matched).length;
  const sel             = _m2State;
  const isSelected = (side, key) => sel.qi === qi && sel.side === side && sel.key === key;

  body.innerHTML = `
    <div class="match-hint">
      <i class="fa-solid fa-arrow-pointer"></i> Nhấn 1 ô bên trái rồi nhấn ô tương ứng bên phải để nối
      <span class="match-hint-count">${answeredPairs}/${leftItems.length} đã nối</span>
    </div>

    <div class="match2col-wrap" id="match2col-${qi}" style="${_match2colRatio(leftItems, uniqueRights, rightImgMap)}">
      <svg class="match2col-svg" id="matchSvg-${qi}"></svg>

      <div class="match2col-col match2col-left">
        ${leftItems.map((left, idx) => `
          <button type="button"
                  class="match2col-item ${matched[left] ? 'linked' : ''} ${isSelected('left', left) ? 'selected' : ''}"
                  data-qi="${qi}" data-side="left" data-key="${encodeURIComponent(left)}">
            <span class="match2col-num">${idx + 1}</span>
            <span class="match2col-text">${left}</span>
            <span class="match2col-dot"></span>
          </button>`).join('')}
      </div>

      <div class="match2col-col match2col-right">
        ${uniqueRights.map(r => {
          const used = placedCount[r] || 0;
          const cap  = rightCount[r]  || 0;
          const full = used >= cap;
          return `
          <button type="button"
                  class="match2col-item match2col-right-item ${full && !isSelected('right', r) ? 'full' : ''} ${isSelected('right', r) ? 'selected' : ''} ${rightImgMap[r] ? 'has-img' : ''}"
                  data-qi="${qi}" data-side="right" data-key="${encodeURIComponent(r)}">
            <span class="match2col-dot"></span>
            <span class="match2col-text">${_chipContent(r)}</span>
            ${cap > 1 ? `<span class="match2col-cap">${used}/${cap}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
    </div>`;

  body.querySelectorAll('.match2col-item').forEach(el => {
    el.addEventListener('click', onMatch2ColClick);
    el.addEventListener('pointerdown', _m2DragStart);
  });

  _m2ActiveQi = qi;
  requestAnimationFrame(() => drawMatchLines(qi));
  _bindMatch2ColResize();
}

// ── Trạng thái lựa chọn hiện tại cho giao diện nối 2 cột ──────
let _m2State       = { qi: null, side: null, key: null };
let _m2ActiveQi     = null;
let _m2ResizeBound  = false;

function _bindMatch2ColResize() {
  if (_m2ResizeBound) return;
  _m2ResizeBound = true;
  window.addEventListener('resize', () => {
    if (_m2ActiveQi !== null) drawMatchLines(_m2ActiveQi);
  });
}

function onMatch2ColClick(e) {
  if (_m2SuppressClick) return;
  const el   = e.currentTarget;
  const qi   = parseInt(el.dataset.qi);
  const side = el.dataset.side;
  const key  = decodeURIComponent(el.dataset.key);
  const q    = State.questions[qi];
  if (!q) return;
  if (!State.matching[qi]) State.matching[qi] = {};
  const matched = State.matching[qi];

  const rightCount = {};
  q.pairs.forEach(p => { rightCount[p.right] = (rightCount[p.right] || 0) + 1; });
  const placedCount = {};
  Object.values(matched).forEach(r => { placedCount[r] = (placedCount[r] || 0) + 1; });
  const isFull = r => (placedCount[r] || 0) >= (rightCount[r] || 0);

  // 1) Nhấn 1 ô TRÁI đã nối → gỡ đường nối, bỏ chọn
  if (side === 'left' && matched[key]) {
    delete matched[key];
    State.session.clicks++;
    _m2State = { qi: null, side: null, key: null };
    updateSidebar();
    renderMatching(q, qi);
    return;
  }

  // 2) Chưa chọn gì trong câu này → chọn ô vừa nhấn (bỏ qua ô phải đã đầy)
  if (_m2State.qi !== qi || !_m2State.side) {
    if (side === 'right' && isFull(key)) return;
    _m2State = { qi, side, key };
    renderMatching(q, qi);
    return;
  }

  // 3) Nhấn lại đúng ô đang chọn → bỏ chọn
  if (_m2State.side === side && _m2State.key === key) {
    _m2State = { qi: null, side: null, key: null };
    renderMatching(q, qi);
    return;
  }

  // 4) Nhấn ô khác CÙNG bên đang chọn → đổi lựa chọn sang ô đó
  if (_m2State.side === side) {
    if (side === 'right' && isFull(key)) return;
    _m2State = { qi, side, key };
    renderMatching(q, qi);
    return;
  }

  // 5) Nhấn ô ở BÊN CÒN LẠI → hoàn tất nối
  const left  = side === 'left' ? key : _m2State.key;
  const right = side === 'right' ? key : _m2State.key;
  if (isFull(right)) {
    _m2State = { qi: null, side: null, key: null };
    renderMatching(q, qi);
    return;
  }
  matched[left] = right;
  State.session.clicks++;
  _m2State = { qi: null, side: null, key: null };
  updateSidebar();
  renderMatching(q, qi);
}

// ── Kéo dây nối: giữ 1 ô rồi kéo sang ô bên kia (chuột lẫn cảm ứng) ──
// Chạm rồi thả tại chỗ vẫn là "bấm" như cũ (onMatch2ColClick). Màn cảm ứng
// giữ cuộn dọc (touch-action: pan-y), kéo ngang mới là nối.
let _m2Drag = null;
let _m2SuppressClick = false;

function _m2DragStart(e) {
  if (e.button !== 0) return;
  const el = e.currentTarget;
  const qi = parseInt(el.dataset.qi);
  const wrap = document.getElementById(`match2col-${qi}`);
  if (!wrap) return;
  _m2Drag = { el, qi, wrap, side: el.dataset.side, key: decodeURIComponent(el.dataset.key),
              x0: e.clientX, y0: e.clientY, on: false, pid: e.pointerId, over: null };
  el.addEventListener('pointermove', _m2DragMove);
  el.addEventListener('pointerup', _m2DragEnd);
  el.addEventListener('pointercancel', _m2DragCancel);
}

function _m2Target(d, x, y) {
  const hit = document.elementFromPoint(x, y)?.closest('.match2col-item');
  return hit && d.wrap.contains(hit) && hit.dataset.side !== d.side ? hit : null;
}

function _m2DragMove(e) {
  const d = _m2Drag;
  if (!d) return;
  if (!d.on) {
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
    d.on = true;
    try { d.el.setPointerCapture(d.pid); } catch (err) { /* trình duyệt cũ: vẫn kéo được */ }
    d.wrap.classList.add('m2-dragging', `m2-from-${d.side}`);
    d.el.classList.add('m2-drag-src');
  }
  const over = _m2Target(d, e.clientX, e.clientY);
  if (over !== d.over) {
    d.over?.classList.remove('m2-drop-over');
    over?.classList.add('m2-drop-over');
    d.over = over;
  }
  // Dây tạm từ chấm của ô nguồn tới đầu ngón tay/chuột
  const svg = document.getElementById(`matchSvg-${d.qi}`);
  if (!svg) return;
  const wr = d.wrap.getBoundingClientRect();
  const dot = (d.el.querySelector('.match2col-dot') || d.el).getBoundingClientRect();
  const x1 = (d.side === 'left' ? dot.right : dot.left) - wr.left, y1 = dot.top + dot.height / 2 - wr.top;
  const x2 = e.clientX - wr.left, y2 = e.clientY - wr.top, mx = (x1 + x2) / 2;
  let tmp = svg.querySelector('.match2col-line--drag');
  if (!tmp) {
    tmp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tmp.setAttribute('class', 'match2col-line match2col-line--drag');
    svg.appendChild(tmp);
  }
  tmp.setAttribute('d', `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`);
}

function _m2DragStop() {
  const d = _m2Drag;
  _m2Drag = null;
  if (!d) return null;
  ['pointermove', 'pointerup', 'pointercancel'].forEach((t, i) =>
    d.el.removeEventListener(t, [_m2DragMove, _m2DragEnd, _m2DragCancel][i]));
  d.wrap.classList.remove('m2-dragging', 'm2-from-left', 'm2-from-right');
  d.el.classList.remove('m2-drag-src');
  d.over?.classList.remove('m2-drop-over');
  document.getElementById(`matchSvg-${d.qi}`)?.querySelector('.match2col-line--drag')?.remove();
  return d;
}

function _m2DragCancel() { _m2DragStop(); }

function _m2DragEnd(e) {
  const d = _m2DragStop();
  if (!d || !d.on) return;              // chưa kéo → để sự kiện click xử lý như bấm
  _m2SuppressClick = true;              // click phát sinh ngay sau khi thả: bỏ qua
  setTimeout(() => { _m2SuppressClick = false; }, 0);
  const target = _m2Target(d, e.clientX, e.clientY);
  const q = State.questions[d.qi];
  if (!target || !q) { drawMatchLines(d.qi); return; }
  const tKey = decodeURIComponent(target.dataset.key);
  const left  = d.side === 'left' ? d.key : tKey;
  const right = d.side === 'left' ? tKey : d.key;
  if (!State.matching[d.qi]) State.matching[d.qi] = {};
  const matched = State.matching[d.qi];
  const cap = q.pairs.filter(p => p.right === right).length;
  const used = Object.entries(matched).filter(([l, r]) => r === right && l !== left).length;
  if (used >= cap) { drawMatchLines(d.qi); return; }
  matched[left] = right;                // kéo từ ô đã nối = đổi sang ô mới
  State.session.clicks++;
  _m2State = { qi: null, side: null, key: null };
  updateSidebar();
  renderMatching(q, d.qi);
}

/** Vẽ các đường nối SVG giữa ô trái ↔ ô phải đã ghép cho câu qi. */
function drawMatchLines(qi) {
  const wrap = document.getElementById(`match2col-${qi}`);
  const svg  = document.getElementById(`matchSvg-${qi}`);
  if (!wrap || !svg) return;

  const wrapRect = wrap.getBoundingClientRect();
  svg.setAttribute('width',  wrapRect.width);
  svg.setAttribute('height', wrapRect.height);
  svg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);

  const matched  = State.matching[qi] || {};
  const leftEls  = [...wrap.querySelectorAll('.match2col-left .match2col-item')];
  const rightEls = [...wrap.querySelectorAll('.match2col-right .match2col-item')];

  const dotPos = (el, side) => {
    const dot = el.querySelector('.match2col-dot') || el;
    const r = dot.getBoundingClientRect();
    return {
      x: (side === 'left' ? r.right : r.left) - wrapRect.left,
      y: (r.top + r.height / 2) - wrapRect.top
    };
  };

  let inner = '';
  Object.entries(matched).forEach(([left, right]) => {
    const leftEl  = leftEls.find(el  => decodeURIComponent(el.dataset.key) === left);
    const rightEl = rightEls.find(el => decodeURIComponent(el.dataset.key) === right);
    if (!leftEl || !rightEl) return;
    const p1 = dotPos(leftEl, 'left');
    const p2 = dotPos(rightEl, 'right');
    const midX = (p1.x + p2.x) / 2;
    inner += `<path class="match2col-line" d="M ${p1.x} ${p1.y} C ${midX} ${p1.y}, ${midX} ${p2.y}, ${p2.x} ${p2.y}"/>`;
    inner += `<circle class="match2col-node" cx="${p1.x}" cy="${p1.y}" r="4.5"/>`;
    inner += `<circle class="match2col-node" cx="${p2.x}" cy="${p2.y}" r="4.5"/>`;
  });
  svg.innerHTML = inner;
}

/**
 * Câu nối cột có ảnh + toạ độ vùng bấm (q.regions) → cho phép học sinh
 * bấm trực tiếp lên đúng vị trí trên ảnh thay vì đọc danh sách chữ.
 * Định dạng: q.regions = [{ value, x, y, w, h }] — x/y/w/h là % so với
 * kích thước ảnh gốc (0-100), value phải khớp CHÍNH XÁC 1 chuỗi trong
 * q.pairs[].left. Item nào không có vùng tương ứng vẫn hiện ở dạng chữ
 * bên dưới ảnh để không mất đáp án.
 */
function _hasRegions(q) {
  return Array.isArray(q.regions) && q.regions.length > 0 && (q.imageUrl || q.image_file);
}

function _buildRegionPicker(q, qi, matched) {
  const src = q.imageUrl || `img/${q.image_file}`;
  const leftItems = q._leftShuffled || q.pairs.map(p => p.left);
  const regionValues = new Set(q.regions.map(r => r.value));
  const unmapped = leftItems.filter(l => !regionValues.has(l));

  const hotspots = q.regions.map((r, i) => {
    const isMatched = !!matched[r.value];
    return `<button type="button"
              class="match-region-hotspot ${isMatched ? 'matched' : ''}"
              style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%;"
              data-qi="${qi}"
              data-left="${encodeURIComponent(r.value)}"
              title="${r.value}"
              aria-label="${r.value}"></button>`;
  }).join('');

  const unmappedList = unmapped.length
    ? `<div class="match-region-extra-hint">Đáp án khác (không có trên ảnh):</div>
       ${unmapped.map(left => `
        <div class="match-left-item ${matched[left] ? 'matched' : ''}">
          <div class="match-dot"></div><span>${left}</span>
        </div>`).join('')}`
    : '';

  return `
    <div class="match-region-wrap">
      <img src="${src}" alt="Bấm trực tiếp vào hình để chọn đáp án" loading="lazy"
           onerror="this.parentElement.style.display='none'">
      ${hotspots}
    </div>
    <div class="match-region-tip"><i class="fa-regular fa-hand-point-up"></i> Bấm trực tiếp vào đúng vị trí trên hình</div>
    ${unmappedList}
  `;
}

function onRegionTap(e) {
  if (!_tapChip || !_dragRight) return;
  const hotspot = e.currentTarget;
  const qi = parseInt(hotspot.dataset.qi);
  if (qi !== _dragQi) return;
  const left = decodeURIComponent(hotspot.dataset.left);
  if (!State.matching[qi]) State.matching[qi] = {};
  State.matching[qi][left] = _dragRight;
  State.session.clicks++;
  document.querySelectorAll('.drag-chip.tap-selected').forEach(c => c.classList.remove('tap-selected'));
  _tapChip = null; _dragRight = null; _dragQi = null;
  updateSidebar();
  renderMatching(State.questions[qi], qi);
}

function onRegionDrop(e) {
  e.preventDefault();
  const hotspot = e.currentTarget;
  hotspot.classList.remove('drag-over');
  const qi   = parseInt(hotspot.dataset.qi);
  const left = decodeURIComponent(hotspot.dataset.left);
  const right = _dragRight;
  if (!right || qi !== _dragQi) return;
  if (!State.matching[qi]) State.matching[qi] = {};
  State.matching[qi][left] = right;
  State.session.clicks++;
  updateSidebar();
  renderMatching(State.questions[qi], qi);
}

// ── Drag state ──────────────────────────────────────────────
let _dragRight  = null;
let _dragQi     = null;
let _dragChipEl = null;

function onDragStart(e) {
  _dragRight  = decodeURIComponent(e.currentTarget.dataset.right);
  _dragQi     = parseInt(e.currentTarget.dataset.qi);
  _dragChipEl = e.currentTarget;
  e.currentTarget.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', _dragRight);
}

function onDragEnd(e) { e.currentTarget.classList.remove('dragging'); }

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.classList.add('drag-over');
}

function onDragLeave(e) { e.currentTarget.classList.remove('drag-over'); }

function onDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  const qi    = parseInt(e.currentTarget.dataset.qi);
  const left  = decodeURIComponent(e.currentTarget.dataset.left);
  const right = _dragRight;
  if (!right || qi !== _dragQi) return;
  if (!State.matching[qi]) State.matching[qi] = {};
  State.matching[qi][left] = right;
  State.session.clicks++;
  updateSidebar();
  renderMatching(State.questions[qi], qi);
}

function removeMatchDrop(el) {
  const qi   = parseInt(el.dataset.qi);
  const left = decodeURIComponent(el.dataset.left);
  if (State.matching[qi]) delete State.matching[qi][left];
  State.session.clicks++;
  updateSidebar();
  renderMatching(State.questions[qi], qi);
}

// ── Tap-to-place (mobile) ─────────────────────────────────
let _tapChip = null;

function onChipTap(e) {
  const chip = e.currentTarget;
  const qi   = parseInt(chip.dataset.qi);
  document.querySelectorAll('.drag-chip.tap-selected').forEach(c => c.classList.remove('tap-selected'));
  if (_tapChip === chip) { _tapChip = null; _dragRight = null; _dragQi = null; return; }
  _tapChip   = chip;
  _dragRight = decodeURIComponent(chip.dataset.right);
  _dragQi    = qi;
  chip.classList.add('tap-selected');
}

function onSlotTap(e) {
  if (!_tapChip || !_dragRight) return;
  const slot = e.currentTarget;
  const qi   = parseInt(slot.dataset.qi);
  if (qi !== _dragQi) return;
  const left = decodeURIComponent(slot.dataset.left);
  if (!State.matching[qi]) State.matching[qi] = {};
  State.matching[qi][left] = _dragRight;
  State.session.clicks++;
  document.querySelectorAll('.drag-chip.tap-selected').forEach(c => c.classList.remove('tap-selected'));
  _tapChip = null; _dragRight = null; _dragQi = null;
  updateSidebar();
  renderMatching(State.questions[qi], qi);
}

// Stubs giữ tương thích
function selectMatchLeft()  {}
function selectMatchRight() {}
function removeMatch(el)    { removeMatchDrop(el); }

/* ============================================================
   § 14b — RENDER HOTSPOT  (type = "hotspot")
   Bấm trực tiếp lên đúng (các) vị trí trên hình. Dữ liệu q.areas
   là danh sách vùng (x/y/w/h tính theo % kích thước ảnh gốc, góc
   trên-trái) — mỗi vùng có cờ correct true/false. Học sinh cần
   bấm chọn đúng toàn bộ vùng correct:true (không thừa, không thiếu)
   thì câu mới được tính là đúng — giống hệt cách chấm của "multi".
   ============================================================ */

function renderHotspot(q, qi) {
  const body = document.getElementById('q-body');
  if (!body) return;

  if (!State.hotspot[qi]) State.hotspot[qi] = new Set();
  const sel = State.hotspot[qi];
  const src = q.imageUrl || (q.image_file ? `img/${q.image_file}` : '');
  const areas = q.areas || [];
  const totalCorrect = areas.filter(a => a.correct).length || areas.length;

  if (!src || areas.length === 0) {
    body.innerHTML = `<div class="q-img-notice"><i class="fa-regular fa-image"></i> Câu hỏi này thiếu dữ liệu hình ảnh — vui lòng báo cho giáo viên/quản trị viên.</div>`;
    return;
  }

  const areasHtml = areas.map(a => {
    const isSel = sel.has(a.id);
    const shapeCls = a.shape === 'oval' ? 'hotspot-oval' : 'hotspot-rect';
    return `<button type="button"
              class="hotspot-area ${shapeCls} ${isSel ? 'selected' : ''}"
              style="left:${a.x}%;top:${a.y}%;width:${a.w}%;height:${a.h}%;"
              data-qi="${qi}" data-id="${a.id}"
              onclick="toggleHotspot(this)"
              aria-label="Khu vực ${a.id}"></button>`;
  }).join('');

  body.innerHTML = `
    <div class="match-hint" style="
        font-size:.82rem;font-weight:700;color:var(--muted);margin-bottom:.5rem;
        background:var(--yellow-lt);border:1.5px solid rgba(255,179,0,.25);
        border-radius:10px;padding:.4rem .9rem;">
      <i class="fa-solid fa-bullseye"></i> Bấm vào đúng <strong>${totalCorrect}</strong> vị trí trên hình
      <span id="hotspot-counter-${qi}" style="margin-left:.75rem;color:${sel.size === totalCorrect ? 'var(--teal)' : 'var(--yellow)'};">
        Đã chọn: <span id="hotspot-count-${qi}">${sel.size}</span>/${totalCorrect}
      </span>
    </div>
    <div class="hsq-stage">
      <img class="hsq-image-el" src="${src}" data-hotspot-image="1"
           alt="Bấm trực tiếp vào hình để chọn đáp án" loading="lazy"
           onload="fitHotspotImage()"
           onerror="this.parentElement.innerHTML='<div class=&quot;q-img-notice&quot;><i class=&quot;fa-regular fa-image&quot;></i> Không tải được hình ảnh.</div>'">
      <div class="hotspot-wrap">${areasHtml}</div>
    </div>
    <div class="hsq-stage-tools">
      <button type="button" class="q-image-zoom-thumb q-image-zoom-thumb--hotspot"
              title="Phóng to hình" aria-label="Phóng to hình"
              onclick="openImgZoom('${escapeAttr(src)}','${escapeAttr(q.question || 'Hình minh họa')}')">
        <span class="q-image-zoom-thumb-icon" aria-hidden="true"><i class="fa-solid fa-magnifying-glass"></i></span>
      </button>
    </div>
    <div class="match-region-tip"><i class="fa-regular fa-hand-point-up"></i> Bấm trực tiếp vào vị trí đúng trên hình. Bấm lại để bỏ chọn, hoặc bấm sang vị trí khác để tự động đổi lựa chọn.</div>`;

  // Ảnh nền dùng object-fit:contain thuần CSS (luôn hiện trọn ảnh, giữ
  // đúng tỉ lệ, không cắt/không cover, không phụ thuộc timing JS) — chỉ
  // còn cần JS tính lại đúng VÙNG ẢNH THẬT đang hiển thị (có thể bị
  // letterbox 2 bên hoặc trên/dưới) để đặt khung .hotspot-wrap khớp
  // chính xác, vì object-fit:contain không tự báo cho CSS biết vùng ảnh
  // thật nằm ở đâu bên trong khung.
  const _hsqImg = body.querySelector('.hsq-image-el');
  if (_hsqImg && _hsqImg.complete) fitHotspotImage();
  requestAnimationFrame(fitHotspotImage);
  _bindHotspotResizeObserver();
}

/**
 * Tính chính xác vùng ảnh THẬT đang hiển thị bên trong .hsq-stage khi
 * dùng object-fit:contain (ảnh có thể bị letterbox 2 bên hoặc trên/dưới
 * nếu tỉ lệ khung khác tỉ lệ ảnh gốc), rồi đặt khung .hotspot-wrap khớp
 * TUYỆT ĐỐI với vùng đó bằng left/top/width/height tính bằng px. Nhờ
 * vậy toạ độ % của từng .hotspot-area (đặt theo đúng ảnh gốc trong
 * hotspot-editor) luôn rơi đúng vị trí thật trên ảnh, ở MỌI kích thước
 * màn hình (đã kiểm tra logic đúng ở mọi tỉ lệ khung/ảnh, tương đương
 * 1366×768, 1440×900, 1920×1080 và các kích thước khác).
 */
function fitHotspotImage() {
  const stage = document.querySelector('.hsq-stage');
  const img   = stage ? stage.querySelector('.hsq-image-el') : null;
  const wrap  = stage ? stage.querySelector('.hotspot-wrap') : null;
  if (!stage || !img || !wrap) return;
  if (!img.naturalWidth || !img.naturalHeight) return; // ảnh chưa tải xong
  // Khung lấy đúng tỉ lệ ảnh (css/quiz-play.css) → ảnh rộng hết thẻ, không bị
  // ép co theo chiều cao còn lại của màn hình. Đổi cỡ khung thì ResizeObserver gọi lại hàm này.
  stage.style.setProperty('--hsq-ar', String(img.naturalWidth / img.naturalHeight));

  const cw = stage.clientWidth;
  const ch = stage.clientHeight;
  if (!cw || !ch) return;

  const containerRatio = cw / ch;
  const imageRatio = img.naturalWidth / img.naturalHeight;

  let w, h;
  if (imageRatio > containerRatio) {
    // Ảnh "dẹt" hơn khung ⇒ bám khít theo chiều rộng, letterbox trên/dưới
    w = cw;
    h = cw / imageRatio;
  } else {
    // Ảnh "đứng" hơn khung ⇒ bám khít theo chiều cao, letterbox 2 bên
    h = ch;
    w = ch * imageRatio;
  }

  wrap.style.left   = Math.round((cw - w) / 2) + 'px';
  wrap.style.top    = Math.round((ch - h) / 2) + 'px';
  wrap.style.width  = Math.round(w) + 'px';
  wrap.style.height = Math.round(h) + 'px';

  adjustHotspotHitAreas();
}

/**
 * Theo dõi thay đổi kích thước thật của .hsq-stage (co dãn cửa sổ, thu
 * gọn/mở rộng sidebar, xoay màn hình, đổi zoom trình duyệt...) bằng
 * ResizeObserver — chính xác và tức thời hơn nhiều so với chỉ lắng nghe
 * sự kiện "resize" của window, vì ResizeObserver bắt được MỌI thay đổi
 * kích thước của chính phần tử .hsq-stage, kể cả khi do sidebar/layout
 * xung quanh thay đổi chứ không phải do đổi cỡ cửa sổ. Re-bind lại mỗi
 * lần renderHotspot() chạy vì .hsq-stage bị thay thế hoàn toàn (innerHTML).
 */
let _hsqResizeObserver = null;
function _bindHotspotResizeObserver() {
  const stage = document.querySelector('.hsq-stage');
  if (!stage) return;
  if (_hsqResizeObserver) _hsqResizeObserver.disconnect();
  if (typeof ResizeObserver === 'undefined') return; // fallback: window resize bên dưới vẫn còn tác dụng
  _hsqResizeObserver = new ResizeObserver(() => fitHotspotImage());
  _hsqResizeObserver.observe(stage);
}


/**
 * Trước đây các vùng hotspot (.hotspot-area) bị ép min-width/min-height
 * cố định (32px, 40px trên điện thoại) để dễ bấm — nhưng khi ảnh thu nhỏ
 * lại trên màn hình hẹp, việc ép kích thước cố định này khiến các vùng
 * nằm sát nhau trên ảnh gốc (VD: nút đóng tab, ô địa chỉ, nút "≡"...) bị
 * phóng to đè/chồng lên nhau, vừa rối mắt vừa dễ bấm nhầm.
 *
 * Cách khắc phục: khung nhìn (viền chấm) luôn giữ ĐÚNG kích thước % gốc
 * (không bao giờ bị phóng to ⇒ không bao giờ chồng hình ảnh lên nhau).
 * Để vẫn dễ chạm trên điện thoại, mỗi vùng được cộng thêm một "vùng bấm"
 * vô hình (pseudo-element ::after, điều khiển bằng biến CSS --hit-slop)
 * mở rộng ra xung quanh — nhưng KHÔNG BAO GIỜ vượt quá 1/2 khoảng cách
 * tới vùng hotspot gần nhất, nên 2 vùng bấm liền kề không bao giờ đè lên
 * nhau, bất kể ảnh nhỏ tới đâu.
 */
function adjustHotspotHitAreas() {
  const wrap = document.querySelector('.hotspot-wrap');
  if (!wrap) return;
  const areas = Array.from(wrap.querySelectorAll('.hotspot-area'));
  if (areas.length === 0) return;

  const wrapRect = wrap.getBoundingClientRect();
  if (!wrapRect.width || !wrapRect.height) return;

  // Kích thước "vùng bấm" mong muốn mỗi bên — ưu tiên lớn hơn trên điện
  // thoại vì thao tác bằng ngón tay kém chính xác hơn chuột.
  const desiredSlop = window.innerWidth <= 720 ? 14 : 9;
  const buffer = 1.5; // khoảng hở an toàn, tránh 2 vùng bấm chạm sát mép nhau

  const rects = areas.map(el => {
    const r = el.getBoundingClientRect();
    return {
      left:   r.left   - wrapRect.left,
      top:    r.top    - wrapRect.top,
      right:  r.right  - wrapRect.left,
      bottom: r.bottom - wrapRect.top,
    };
  });

  areas.forEach((el, i) => {
    const a = rects[i];
    let slop = desiredSlop;

    rects.forEach((b, j) => {
      if (i === j) return;
      const dx = Math.max(b.left - a.right, a.left - b.right, 0);
      const dy = Math.max(b.top - a.bottom, a.top - b.bottom, 0);
      let gap;
      if (dx > 0 && dy > 0) gap = Math.sqrt(dx * dx + dy * dy); // lệch chéo
      else gap = dx > 0 ? dx : (dy > 0 ? dy : 0); // trùng trục, hoặc đã chồng nhau sẵn

      slop = Math.min(slop, Math.max(0, gap / 2 - buffer));
    });

    el.style.setProperty('--hit-slop', `${Math.round(slop)}px`);
  });
}
if (!window.__hsqResizeBound) {
  window.__hsqResizeBound = true;
  let _hsqResizeT = null;
  window.addEventListener('resize', () => {
    clearTimeout(_hsqResizeT);
    _hsqResizeT = setTimeout(() => { if (typeof fitHotspotImage === 'function') fitHotspotImage(); }, 120);
  });
}

function toggleHotspot(el) {
  const qi = parseInt(el.dataset.qi);
  const id = el.dataset.id;
  if (!State.hotspot[qi]) State.hotspot[qi] = new Set();
  const sel = State.hotspot[qi];
  const q = State.questions[qi];
  const areas = q?.areas || [];
  const totalCorrect = areas.filter(a => a.correct).length || areas.length;

  if (sel.has(id)) {
    sel.delete(id);
  } else {
    // Đã chọn đủ số vị trí yêu cầu: tự động bỏ chọn (các) vị trí đã chọn
    // TRƯỚC ĐÓ (theo đúng thứ tự đã bấm — Set giữ thứ tự insertion) để
    // nhường chỗ cho vị trí mới, thay vì chặn lại và bắt học sinh phải tự
    // bấm lại đáp án cũ để bỏ chọn trước.
    while (sel.size >= totalCorrect && sel.size > 0) {
      sel.delete(sel.values().next().value);
    }
    sel.add(id);
  }

  State.session.clicks++;
  // Đồng bộ lại class "selected" cho TOÀN BỘ vùng của câu này (không chỉ
  // vùng vừa bấm) vì thao tác trên có thể vừa tự bỏ chọn (các) vùng khác.
  document.querySelectorAll(`.hotspot-area[data-qi="${qi}"]`).forEach(a => {
    a.classList.toggle('selected', sel.has(a.dataset.id));
  });
  const counter = document.getElementById(`hotspot-count-${qi}`);
  if (counter) counter.textContent = sel.size;
  const counterWrap = document.getElementById(`hotspot-counter-${qi}`);
  if (counterWrap) counterWrap.style.color = sel.size === totalCorrect ? 'var(--teal)' : 'var(--yellow)';
  animatePick(el);
  updateSidebar();
}

/* ============================================================
   § 14c — RENDER LIST  (type = "list")
   Bảng nhiều dòng, MỖI DÒNG có bộ lựa chọn riêng (khác truefalse vì
   không cố định 2 lựa chọn Đúng/Sai — có thể 2..n lựa chọn tuỳ dòng).
   q.items = [{ text, options: [...], correct: "..." }, ...]
   ============================================================ */

function renderList(q, qi) {
  const body = document.getElementById('q-body');
  if (!body) return;
  const current = State.list[qi] || {};
  const items = q.items || [];

  body.innerHTML = `
    <div class="list-q-rows">
      ${items.map((it, j) => `
        <div class="list-q-row" id="list-row-${qi}-${j}">
          <div class="list-q-text"><span style="font-weight:700;color:var(--muted);margin-right:.4rem;">${j + 1}.</span>${it.text}</div>
          <div class="list-q-opts">
            ${(it.options || []).map(opt => `
              <button type="button"
                      class="list-opt-btn ${current[j] === opt ? 'selected' : ''}"
                      data-qi="${qi}" data-j="${j}" data-val="${encodeURIComponent(opt)}"
                      onclick="selectListOpt(this)">${opt}</button>`).join('')}
          </div>
        </div>`).join('')}
    </div>`;
}

function selectListOpt(el) {
  const qi  = parseInt(el.dataset.qi);
  const j   = parseInt(el.dataset.j);
  const val = decodeURIComponent(el.dataset.val);
  if (!State.list[qi]) State.list[qi] = {};
  State.list[qi][j] = val;
  State.session.clicks++;

  const row = document.getElementById(`list-row-${qi}-${j}`);
  if (row) row.querySelectorAll('.list-opt-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  animatePick(el);
  updateSidebar();
  renderList(State.questions[qi], qi); // cập nhật lại bộ đếm "đã chọn"
}

/* ============================================================
   § 14d — RENDER CLASSIFY  (type = "classify")
   Phân loại: kéo/nhấn từng item (chữ) vào đúng nhóm (zone).
   q.zones = ["Google","Microsoft",...]  q.items = [{text, zone}]
   Dùng lại cơ chế "nhấn chip → nhấn ô" giống matching để đồng nhất
   trải nghiệm & không phải viết lại toàn bộ code kéo-thả.
   ============================================================ */

function renderClassify(q, qi) {
  const body = document.getElementById('q-body');
  if (!body) return;
  if (!State.classify[qi]) State.classify[qi] = {};
  const placed = State.classify[qi];
  const items  = q.items || [];
  const pool   = q._poolShow || items.concat(Array.isArray(q.distractors) ? q.distractors : []);
  const zones  = q._zonesShow || (q.zones || []).map(z => (typeof z === 'string' ? { label: z } : z));

  const unplaced = pool.filter(it => !placed[it.text]);
  // Đếm số item BẮT BUỘC (không tính thẻ mồi nhử) đã được xếp đúng-hay-sai
  // để hiển thị tiến độ nhất quán với logic chấm điểm (chỉ dựa trên q.items).
  const answeredCount = items.filter(it => placed[it.text] !== undefined).length;

  body.innerHTML = `
    ${q.hint ? `<div class="q-hint-line"><i class="fa-solid fa-lightbulb"></i> ${q.hint}</div>` : ''}
    <div class="match-hint">
      <i class="fa-solid fa-hand"></i> Kéo-thả (hoặc bấm chọn rồi bấm vào nhóm) để phân loại
      <span class="match-hint-count">${answeredCount}/${items.length} đã phân loại</span>
    </div>
    <div class="drag-pool-title"><i class="fa-solid fa-box-archive"></i> Các mục cần phân loại:</div>
    <div class="drag-pool" id="classifyPool-${qi}">
      ${unplaced.length > 0
        ? unplaced.map(it => `
            <div class="drag-chip classify-chip${it.image_file ? ' classify-chip-img' : ''}" data-qi="${qi}" draggable="true"
                 data-text="${encodeURIComponent(it.text)}"
                 onclick="onClassifyChipTap(this)">${it.image_file
                   ? `<span class="classify-thumb-image">
                        <img src="img/${it.image_file}" alt="${it.text}" loading="lazy" data-classify-image="1">
                        <span class="img-zoom-btn img-zoom-thumb" role="button" tabindex="0" title="Xem hình lớn" aria-label="Xem hình lớn"
                              onclick="event.stopPropagation();openImgZoom('img/${it.image_file}','${escapeAttr(it.text)}')"
                              onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();openImgZoom('img/${it.image_file}','${escapeAttr(it.text)}')}"><i class="fa-solid fa-magnifying-glass"></i></span>
                      </span>`
                   : `<i class="fa-solid fa-grip-vertical"></i> ${it.text}`}</div>`).join('')
        : answeredCount >= items.length
          ? `<span class="pool-done"><i class="fa-solid fa-circle-check"></i> Đã phân loại hết — nhấn <i class="fa-solid fa-xmark"></i> trong nhóm để thay đổi</span>`
          : ''}
    </div>
    <div class="classify-zones${zones.some(z => z.image_file) ? ' classify-zones-img' : zones.length === 2 ? ' classify-zones--two' + (items.some(it => String(it.text).length > 60) ? ' is-long' : '') : ''}">
      ${zones.map(z => `
        <div class="classify-zone" data-qi="${qi}" data-zone="${encodeURIComponent(z.label)}" onclick="onClassifyZoneTap(this)">
          <div class="classify-zone-title">${z.image_file
              ? `<span class="classify-zone-img-wrap"><img src="img/${z.image_file}" alt="" loading="lazy" class="classify-zone-img" data-classify-image="1">
                   <span class="img-zoom-btn img-zoom-thumb" role="button" tabindex="0" title="Xem hình lớn" aria-label="Xem hình lớn"
                         onclick="event.stopPropagation();openImgZoom('img/${z.image_file}','')"
                         onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();openImgZoom('img/${z.image_file}','')}"><i class="fa-solid fa-magnifying-glass"></i></span></span>`
              : z.label}</div>
          <div class="classify-zone-items">
            ${pool.filter(it => placed[it.text] === z.label).map(it => `
              <span class="classify-zone-chip${it.image_file ? ' classify-zone-chip-img' : ''}">${it.image_file
                  ? `<span class="classify-thumb-image">
                       <img src="img/${it.image_file}" alt="${it.text}" loading="lazy" data-classify-image="1">
                       <span class="img-zoom-btn img-zoom-thumb" role="button" tabindex="0" title="Xem hình lớn" aria-label="Xem hình lớn"
                             onclick="event.stopPropagation();openImgZoom('img/${it.image_file}','${escapeAttr(it.text)}')"
                             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();openImgZoom('img/${it.image_file}','${escapeAttr(it.text)}')}"><i class="fa-solid fa-magnifying-glass"></i></span>
                     </span>`
                  : it.text}
                <button type="button" class="slot-remove" data-qi="${qi}" data-text="${encodeURIComponent(it.text)}"
                        onclick="event.stopPropagation();removeClassifyItem(this)"><i class="fa-solid fa-xmark"></i></button>
              </span>`).join('')}
          </div>
        </div>`).join('')}
    </div>`;

  // Gắn drag & drop events — kéo-thả thật (thiếu ở bản trước), song song
  // với bấm-chọn cũ để vẫn dùng tốt trên điện thoại (không có HTML5 drag).
  body.querySelectorAll('.classify-chip').forEach(chip => {
    chip.addEventListener('dragstart', onClassifyDragStart);
    chip.addEventListener('dragend',   onClassifyDragEnd);
  });
  body.querySelectorAll('.classify-zone').forEach(zone => {
    zone.addEventListener('dragover',  onClassifyDragOver);
    zone.addEventListener('dragleave', onClassifyDragLeave);
    zone.addEventListener('drop',      onClassifyDrop);
  });
}

// ── Classify tap-select state (bấm chọn rồi bấm vào nhóm — dự phòng
//    cho điện thoại/máy tính bảng, nơi HTML5 drag không hoạt động) ──
let _classifyTapChip = null;
let _classifyTapText = null;
let _classifyTapQi   = null;

function onClassifyChipTap(el) {
  document.querySelectorAll('.classify-chip.tap-selected').forEach(c => c.classList.remove('tap-selected'));
  if (_classifyTapChip === el) { _classifyTapChip = null; _classifyTapText = null; _classifyTapQi = null; return; }
  _classifyTapChip = el;
  _classifyTapText = decodeURIComponent(el.dataset.text);
  _classifyTapQi   = parseInt(el.dataset.qi);
  el.classList.add('tap-selected');
}

function onClassifyZoneTap(el) {
  if (!_classifyTapChip || _classifyTapText === null) return;
  const qi = parseInt(el.dataset.qi);
  if (qi !== _classifyTapQi) return;
  const zone = decodeURIComponent(el.dataset.zone);
  if (!State.classify[qi]) State.classify[qi] = {};
  State.classify[qi][_classifyTapText] = zone;
  State.session.clicks++;
  _classifyTapChip = null; _classifyTapText = null; _classifyTapQi = null;
  updateSidebar();
  renderClassify(State.questions[qi], qi);
}

// ── Classify drag state (kéo-thả thẻ vào nhóm) ──────────────
let _classifyDragText = null;
let _classifyDragQi   = null;

function onClassifyDragStart(e) {
  _classifyDragText = decodeURIComponent(e.currentTarget.dataset.text);
  _classifyDragQi    = parseInt(e.currentTarget.dataset.qi);
  e.currentTarget.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', _classifyDragText);
}

function onClassifyDragEnd(e) {
  e.currentTarget.classList.remove('dragging');
}

function onClassifyDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.classList.add('drag-over');
}

function onClassifyDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

function onClassifyDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  const qi   = parseInt(e.currentTarget.dataset.qi);
  const zone = decodeURIComponent(e.currentTarget.dataset.zone);
  // Ưu tiên state kéo-thả nội bộ; nếu trống (vd. thẻ được kéo từ nguồn
  // khác) thì lấy lại text đã set qua dataTransfer khi bắt đầu kéo.
  const text = _classifyDragText || decodeURIComponent(e.dataTransfer.getData('text/plain') || '');
  if (!text || qi !== _classifyDragQi) return;
  if (!State.classify[qi]) State.classify[qi] = {};
  State.classify[qi][text] = zone;
  State.session.clicks++;
  _classifyDragText = null; _classifyDragQi = null;
  document.querySelectorAll('.classify-chip.tap-selected').forEach(c => c.classList.remove('tap-selected'));
  _classifyTapChip = null; _classifyTapText = null; _classifyTapQi = null;
  updateSidebar();
  renderClassify(State.questions[qi], qi);
}

function removeClassifyItem(el) {
  const qi   = parseInt(el.dataset.qi);
  const text = decodeURIComponent(el.dataset.text);
  if (State.classify[qi]) delete State.classify[qi][text];
  State.session.clicks++;
  updateSidebar();
  renderClassify(State.questions[qi], qi);
}

// ── Xem hình phóng to (dùng cho các hình thu nhỏ trong câu "phân loại") ──
function escapeAttr(str) {
  return String(str ?? '').replace(/'/g, '&#39;').replace(/"/g, '&quot;');
}

function openImgZoom(src, alt) {
  closeImgZoom();
  const overlay = document.createElement('div');
  overlay.className = 'img-zoom-overlay';
  overlay.id = 'imgZoomOverlay';
  overlay.onclick = (e) => { if (e.target === overlay) closeImgZoom(); };
  overlay.innerHTML = `
    <button type="button" class="img-zoom-close" onclick="closeImgZoom()"><i class="fa-solid fa-xmark"></i></button>
    <img src="${src}" alt="${alt || ''}">`;
  document.body.appendChild(overlay);
  document.addEventListener('keydown', _imgZoomEscHandler);
}

function closeImgZoom() {
  const el = document.getElementById('imgZoomOverlay');
  if (el) el.remove();
  document.removeEventListener('keydown', _imgZoomEscHandler);
}

function _imgZoomEscHandler(e) {
  if (e.key === 'Escape') closeImgZoom();
}

/* ============================================================
   § 14e — RENDER ORDERING  (type = "ordering")
   Sắp xếp lại các mục cho đúng thứ tự — điều khiển bằng nút mũi tên
   lên/xuống (an toàn cho cả desktop lẫn điện thoại, không cần cài
   thêm thư viện kéo-thả cho danh sách dọc).
   q.items = [text, ...] theo ĐÚNG thứ tự (nguồn sự thật để chấm điểm)
   ============================================================ */

function renderOrdering(q, qi) {
  const body = document.getElementById('q-body');
  if (!body) return;
  if (!State.ordering[qi]) State.ordering[qi] = [...(q._displayOrder || q.items || [])];
  const order = State.ordering[qi];

  // Không hiện gợi ý chữ: tay nắm ⋮⋮ + mũi tên đã tự nói cách làm (css/quiz-play.css).
  body.innerHTML = `
    <div class="ordering-list" id="orderingList-${qi}">
      ${order.map((text, j) => `
        <div class="ordering-row" data-j="${j}">
          <span class="ordering-handle" title="Giữ và kéo để đổi chỗ" aria-hidden="true"
                onpointerdown="startOrderingDrag(event, ${qi})"><i class="fa-solid fa-grip-vertical"></i></span>
          <span class="ordering-num">${j + 1}</span>
          <span class="ordering-text">${text}</span>
          <div class="ordering-arrows">
            <button type="button" class="ordering-arrow-btn" ${j === 0 ? 'disabled' : ''} aria-label="Đưa bước ${j + 1} lên trên"
                    data-qi="${qi}" data-j="${j}" data-dir="-1" onclick="moveOrderingItem(this)"><i class="fa-solid fa-chevron-up"></i></button>
            <button type="button" class="ordering-arrow-btn" ${j === order.length - 1 ? 'disabled' : ''} aria-label="Đưa bước ${j + 1} xuống dưới"
                    data-qi="${qi}" data-j="${j}" data-dir="1" onclick="moveOrderingItem(this)"><i class="fa-solid fa-chevron-down"></i></button>
          </div>
        </div>`).join('')}
    </div>`;
}

/** Kéo-thả hàng bằng tay nắm (chuột + cảm ứng, Pointer Events): hàng đang kéo
 * đổi chỗ trong DOM ngay khi đi qua giữa hàng bên cạnh; thả tay thì ghi thứ tự
 * mới vào State.ordering và vẽ lại. Mũi tên ▲▼ vẫn giữ cho ai không kéo được. */
function startOrderingDrag(e, qi) {
  if (e.button !== undefined && e.button !== 0) return;
  const row = e.target.closest('.ordering-row');
  const list = row && row.parentElement;
  if (!row || !list) return;
  e.preventDefault();
  const handle = e.currentTarget;
  try { handle.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  row.classList.add('is-dragging');
  list.classList.add('is-sorting');
  const startOrder = [...list.children].map(r => r.dataset.j).join();

  const onMove = ev => {
    const y = ev.clientY;
    for (const other of list.children) {
      if (other === row) continue;
      const r = other.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      const otherBelow = row.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING;
      if (otherBelow && y > mid) { list.insertBefore(row, other.nextSibling); break; }
      if (!otherBelow && y < mid) { list.insertBefore(row, other); break; }
    }
    // Kéo sát mép trên/dưới khu câu hỏi → tự cuộn
    const panel = document.getElementById('qPanel');
    if (panel) {
      const pr = panel.getBoundingClientRect();
      if (y < pr.top + 40) panel.scrollTop -= 12;
      else if (y > pr.bottom - 110) panel.scrollTop += 12;
    }
  };
  const onUp = () => {
    handle.removeEventListener('pointermove', onMove);
    handle.removeEventListener('pointerup', onUp);
    handle.removeEventListener('pointercancel', onUp);
    row.classList.remove('is-dragging');
    list.classList.remove('is-sorting');
    const ids = [...list.children].map(r => r.dataset.j);
    if (ids.join() === startOrder) return;
    const old = State.ordering[qi];
    State.ordering[qi] = ids.map(j => old[+j]);
    State.session.clicks++;
    updateSidebar();
    renderOrdering(State.questions[qi], qi);
  };
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onUp);
}

function moveOrderingItem(el) {
  const qi  = parseInt(el.dataset.qi);
  const j   = parseInt(el.dataset.j);
  const dir = parseInt(el.dataset.dir);
  const order = State.ordering[qi];
  const k = j + dir;
  if (!order || k < 0 || k >= order.length) return;
  [order[j], order[k]] = [order[k], order[j]];
  State.session.clicks++;
  updateSidebar();
  renderOrdering(State.questions[qi], qi);
}

/* ============================================================
   § 14f — RENDER FILL-BLANK  (type = "dragfill" | "selectfill")
   Điền vào chỗ trống trong đoạn văn. Dữ liệu chuẩn hoá:
   q.segments = [text0, text1, ..., textN]  (N = số chỗ trống, đoạn
                 text bao quanh mỗi chỗ trống, segments.length = blanks.length+1)
   q.blanks   = [correctText0, correctText1, ...]  (đáp án đúng của
                 từng chỗ trống, dùng để chấm điểm — SO SÁNH THEO CHỮ,
                 không theo vị trí trong wordBank, nên xáo trộn
                 wordBank không ảnh hưởng chấm điểm)
   q.wordBank = [text, ...]  (toàn bộ lựa chọn hiển thị cho học sinh,
                 có thể trùng lặp nếu 1 đáp án được dùng nhiều lần)
   dragfill  → kéo/nhấn chip (tái dùng cơ chế giống renderMatching)
   selectfill→ dropdown <select> tại mỗi chỗ trống
   ============================================================ */

/** selectfill ít lựa chọn ngắn (Có/Không, Đúng/Sai…) → hiện thẳng các nút bấm
 * thay cho <select>: không có menu xổ xuống che dòng bên dưới, học sinh nhỏ
 * nhìn thấy ngay mọi lựa chọn. Câu dạng đoạn văn chỉ dùng nút khi lựa chọn
 * rất ngắn để không xé câu. Trả về danh sách lựa chọn, hoặc null = giữ <select>. */
function _fillChoiceWords(q, inRows) {
  if (q.type !== 'selectfill') return null;
  const words = (q.wordBank || []).filter((w, idx, arr) => arr.indexOf(w) === idx);
  const maxN = inRows ? 5 : 3, maxLen = inRows ? 40 : 16;
  if (!words.length || words.length > maxN || words.some(w => String(w).length > maxLen)) return null;
  return words;
}

/** Nội dung bên trong 1 ô chỗ trống (dùng chung cho cả 2 layout bên dưới). */
function _fillBlankSlotHtml(q, qi, i, filled, isDrag, inRows) {
  const choices = _fillChoiceWords(q, inRows);
  if (choices) {
    return `
    <span class="fillblank-slot fillblank-slot--choices ${filled[i] ? 'filled' : 'empty-hint'}" data-qi="${qi}" data-bi="${i}"
          role="group" aria-label="Chỗ trống ${i + 1}">
      ${choices.map(w => `<button type="button" class="tf-btn fb-choice ${filled[i] === w ? 'selected-true' : ''}"
          aria-pressed="${filled[i] === w}" data-qi="${qi}" data-bi="${i}" data-val="${encodeURIComponent(w)}"
          onclick="selectFillChoice(this)">${w}</button>`).join('')}
    </span>`;
  }
  return `
    <span class="fillblank-slot ${filled[i] ? 'filled' : 'empty-hint'}"
          data-qi="${qi}" data-bi="${i}"
          onclick="${q.type === 'selectfill' ? '' : 'onFillSlotTap(this)'}">
      ${q.type === 'selectfill'
        ? `<select class="fillblank-select" data-qi="${qi}" data-bi="${i}" onchange="onSelectFillChange(this)">
             <option value="">— Chọn —</option>
             ${(q._wordBankShuffled || q.wordBank || []).filter((w, idx, arr) => arr.indexOf(w) === idx).map(w =>
               `<option value="${encodeURIComponent(w)}" ${filled[i] === w ? 'selected' : ''}>${w}</option>`).join('')}
           </select>`
        : (filled[i]
            ? `<span class="fillblank-slot-value">${filled[i]}</span>
               <button type="button" class="slot-remove" data-qi="${qi}" data-bi="${i}" onclick="event.stopPropagation();removeFillBlank(this)"><i class="fa-solid fa-xmark"></i></button>`
            : `<span class="fillblank-slot-placeholder">${isDrag ? '<i class="fa-solid fa-arrow-down"></i> Thả đáp án vào đây' : '… chọn đáp án'}</span>`)}
    </span>`;
}

/**
 * Tách segments/blanks thành từng "dòng" theo ký tự "\n" trong dữ liệu —
 * KHÔNG quan tâm \n nằm ở đầu hay cuối segment nào (dữ liệu thật không
 * đồng nhất, có câu để \n ở đầu segment sau, có câu để ở cuối segment
 * trước — xem data/ic3/*.json). Mỗi dòng trả về gồm các token
 * {type:'text'|'blank', ...} theo đúng thứ tự xuất hiện.
 */
function _splitFillBlankLines(segments, blanksLen) {
  const lines = [[]];
  segments.forEach((seg, i) => {
    String(seg || '').split('\n').forEach((part, pi) => {
      if (pi > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ type: 'text', value: part });
    });
    if (i < blanksLen) lines[lines.length - 1].push({ type: 'blank', index: i });
  });
  return lines.filter(line => line.length > 0);
}

function renderFillBlank(q, qi) {
  const body = document.getElementById('q-body');
  if (!body) return;
  if (!State.fillblank[qi]) State.fillblank[qi] = {};
  const filled = State.fillblank[qi];
  const segments = q.segments || [];
  const blanks   = q.blanks || [];
  const answeredCount = Object.keys(filled).length;
  const isDrag = q.type === 'dragfill';

  // Dạng "mỗi dòng đúng 1 phát biểu + 1 chỗ trống" (dữ liệu đóng gói
  // nhiều câu true/false độc lập vào chung 1 câu selectfill/dragfill) →
  // hiển thị theo hàng, chỗ trống thẳng cột bên phải như bảng Đúng/Sai.
  // Khác với chỗ trống nằm GIỮA 1 câu liền mạch (kể cả câu có 2-3 chỗ
  // trống trong cùng 1 dòng, xem data/ic3/IC3__LV3.json câu AND/OR/NOT)
  // — dạng đó BẮT BUỘC vẫn phải trôi nổi theo chữ (passage) như cũ, nếu
  // ép vào layout hàng sẽ xé câu ra khỏi ngữ nghĩa. Trước đây render
  // passage cho cả dạng "nhiều dòng" khiến chỗ trống bị đẩy xuống dòng
  // riêng, bỏ trống cả phần còn lại của dòng — xem ảnh báo lỗi.
  const fbLines = _splitFillBlankLines(segments, blanks.length);
  const isStatementList = fbLines.length > 1 &&
    fbLines.every(line => line.filter(t => t.type === 'blank').length === 1);

  const poolHtml = isDrag ? `
    <div class="drag-pool-title"><i class="fa-solid fa-box-archive"></i> Đáp án — kéo thả hoặc nhấn chip rồi nhấn vào chỗ trống:</div>
    <div class="drag-pool" id="fillPool-${qi}">
      ${_fillPoolChips(q, qi).map(({ w, id }) => `
        <div class="drag-chip fill-chip" draggable="true" data-qi="${qi}" data-text="${encodeURIComponent(w)}"
             id="${id}" onclick="onFillChipTap(this)"><i class="fa-solid fa-grip-vertical"></i> ${w}</div>`).join('')}
    </div>` : '';

  const bodyHtml = isStatementList
    ? `<div class="tf-list">
        ${fbLines.map((line, li) => {
          const text = line.filter(t => t.type === 'text').map(t => t.value).join('').trim();
          const blankTok = line.find(t => t.type === 'blank');
          return `
          <div class="tf-row" id="fb-row-${qi}-${li}">
            <div class="tf-row-main">
              <span class="tf-row-num">${li + 1}</span>
              <span class="tf-row-text">${text}</span>
            </div>
            <div class="tf-row-actions">
              ${_fillBlankSlotHtml(q, qi, blankTok.index, filled, isDrag, true)}
            </div>
          </div>`;
        }).join('')}
      </div>`
    : `<div class="fillblank-passage">${segments.map((seg, i) =>
        `${seg}${i < blanks.length ? _fillBlankSlotHtml(q, qi, i, filled, isDrag) : ''}`).join('')}</div>`;

  // Dữ liệu gốc ghi "Bấm mở dropdown…" — khi đã đổi sang nút bấm (_fillChoiceWords) thì nói đúng cách làm.
  const hint = q.hint && _fillChoiceWords(q, isStatementList) && /dropdown|thả xuống/i.test(q.hint)
    ? (isStatementList ? 'Bấm chọn 1 đáp án ở mỗi dòng.' : 'Bấm chọn đáp án ở mỗi chỗ trống.')
    : q.hint;

  body.innerHTML = `
    ${hint ? `<div class="q-hint-line"><i class="fa-solid fa-lightbulb"></i> ${hint}</div>` : ''}
    <div class="tf-toolbar">
      <div id="fb-counter-${qi}" class="tf-counter">
        ${isDrag ? '<i class="fa-solid fa-puzzle-piece"></i>' : '<i class="fa-solid fa-caret-down"></i>'} Đã điền: ${answeredCount}/${blanks.length}
      </div>
    </div>
    ${poolHtml}
    ${bodyHtml}`;

  if (isDrag) {
    body.querySelectorAll('.fill-chip').forEach(chip => {
      chip.addEventListener('dragstart', onFillChipDragStart);
      chip.addEventListener('dragend',   onFillChipDragEnd);
    });
    body.querySelectorAll('.fillblank-slot[data-bi]').forEach(slot => {
      slot.addEventListener('dragover',  onFillSlotDragOver);
      slot.addEventListener('dragleave', onFillSlotDragLeave);
      slot.addEventListener('drop',      onFillSlotDrop);
    });
  }
}

/** Danh sách chip còn lại trong pool (dragfill) — trừ đi những cái đã dùng */
function _fillPoolChips(q, qi) {
  const filled = State.fillblank[qi] || {};
  const usedCount = {};
  Object.values(filled).forEach(w => { usedCount[w] = (usedCount[w] || 0) + 1; });

  const totalCount = {};
  (q.wordBank || []).forEach(w => { totalCount[w] = (totalCount[w] || 0) + 1; });

  const bank = q._wordBankShuffled || q.wordBank || [];
  const chips = [];
  const seenIdx = {};
  bank.forEach(w => {
    seenIdx[w] = (seenIdx[w] || 0) + 1;
    const remain = (totalCount[w] || 0) - (usedCount[w] || 0);
    if (seenIdx[w] <= remain) chips.push({ w, id: `fillchip-${qi}-${encodeURIComponent(w)}-${seenIdx[w]}` });
  });
  return chips;
}

let _fillTapChip = null;
let _fillTapText = null;
let _fillTapQi   = null;

function onFillChipTap(el) {
  document.querySelectorAll('.fill-chip.tap-selected').forEach(c => c.classList.remove('tap-selected'));
  if (_fillTapChip === el) { _fillTapChip = null; _fillTapText = null; _fillTapQi = null; return; }
  _fillTapChip = el;
  _fillTapText = decodeURIComponent(el.dataset.text);
  _fillTapQi   = parseInt(el.dataset.qi);
  el.classList.add('tap-selected');
}

function onFillSlotTap(el) {
  if (!_fillTapChip || _fillTapText === null) return;
  const qi = parseInt(el.dataset.qi);
  if (qi !== _fillTapQi) return;
  const bi = parseInt(el.dataset.bi);
  if (!State.fillblank[qi]) State.fillblank[qi] = {};
  State.fillblank[qi][bi] = _fillTapText;
  State.session.clicks++;
  _fillTapChip = null; _fillTapText = null; _fillTapQi = null;
  updateSidebar();
  renderFillBlank(State.questions[qi], qi);
}

// ── Kéo-thả thật (chuột/trackpad) cho dragfill ───────────────
// Song song với cơ chế "nhấn chip → nhấn ô" ở trên để vẫn dùng
// được trên di động (HTML5 drag-and-drop không hoạt động trên
// cảm ứng theo mặc định).
let _fillDragText   = null;
let _fillDragQi     = null;
let _fillDragChipEl = null;

function onFillChipDragStart(e) {
  _fillDragText   = decodeURIComponent(e.currentTarget.dataset.text);
  _fillDragQi     = parseInt(e.currentTarget.dataset.qi);
  _fillDragChipEl = e.currentTarget;
  e.currentTarget.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', _fillDragText);
}

function onFillChipDragEnd(e) {
  e.currentTarget.classList.remove('dragging');
}

function onFillSlotDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.classList.add('drag-over');
}

function onFillSlotDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

function onFillSlotDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  const qi   = parseInt(e.currentTarget.dataset.qi);
  const bi   = parseInt(e.currentTarget.dataset.bi);
  const text = _fillDragText;
  if (text === null || qi !== _fillDragQi) return;
  if (!State.fillblank[qi]) State.fillblank[qi] = {};
  State.fillblank[qi][bi] = text;
  State.session.clicks++;
  _fillDragText = null; _fillDragQi = null; _fillDragChipEl = null;
  updateSidebar();
  renderFillBlank(State.questions[qi], qi);
}

function removeFillBlank(el) {
  const qi = parseInt(el.dataset.qi);
  const bi = parseInt(el.dataset.bi);
  if (State.fillblank[qi]) delete State.fillblank[qi][bi];
  State.session.clicks++;
  updateSidebar();
  renderFillBlank(State.questions[qi], qi);
}

/** Bấm 1 nút lựa chọn (xem _fillChoiceWords) — bấm lại nút đang chọn để bỏ chọn. */
function selectFillChoice(el) {
  const qi = parseInt(el.dataset.qi);
  const bi = parseInt(el.dataset.bi);
  const val = decodeURIComponent(el.dataset.val);
  if (!State.fillblank[qi]) State.fillblank[qi] = {};
  if (State.fillblank[qi][bi] === val) delete State.fillblank[qi][bi];
  else State.fillblank[qi][bi] = val;
  State.session.clicks++;
  renderFillBlank(State.questions[qi], qi);
  updateSidebar();
}

function onSelectFillChange(el) {
  const qi = parseInt(el.dataset.qi);
  const bi = parseInt(el.dataset.bi);
  const val = el.value ? decodeURIComponent(el.value) : null;
  if (!State.fillblank[qi]) State.fillblank[qi] = {};
  if (val) State.fillblank[qi][bi] = val;
  else delete State.fillblank[qi][bi];
  State.session.clicks++;
  updateSidebar();
  // Không render lại toàn bộ (mất focus dropdown) — chỉ cập nhật bộ đếm dòng trên
  const q = State.questions[qi];
  const counterLine = document.getElementById(`fb-counter-${qi}`);
  if (counterLine) {
    const answeredCount = Object.keys(State.fillblank[qi] || {}).length;
    counterLine.innerHTML = `${q.type === 'dragfill' ? '<i class="fa-solid fa-puzzle-piece"></i>' : '<i class="fa-solid fa-caret-down"></i>'} Đã điền: ${answeredCount}/${(q.blanks||[]).length}`;
  }
}

/* ============================================================
   § 15 — FLAG
   ============================================================ */

function toggleFlag(i) {
  if (State.flags.has(i)) State.flags.delete(i);
  else                    State.flags.add(i);
  renderQuestion(i);
  saveInProgress(); // § 1b
}

/* ============================================================
   § 16 — SUBMIT & GRADING  (Task 4)
   Chấm điểm chính xác theo từng type câu hỏi
   ============================================================ */

function confirmSubmit() {
  if (State.submitted) return;
  if (document.getElementById('submitWarnOverlay')) return; // đang mở hộp thoại
  // QUY TẮC: chỉ CẢNH BÁO, KHÔNG BAO GIỜ chặn nộp bài (câu trống / câu nhiều đáp án chọn chưa đủ vẫn nộp được).
  const all = State.questions.map((_, i) => i);
  const partial = all.filter(i => isPartial(i));
  const blank   = all.filter(i => !isAnswered(i) && !isPartial(i));
  const flagged = [...State.flags].filter(i => i < State.questions.length).sort((a, b) => a - b);
  const groups = [
    { list: blank,   label: 'Chưa làm',                         cls: 'sw-blank'   },
    { list: partial, label: 'Làm dở (chưa chọn đủ đáp án)',      cls: 'sw-partial' },
    { list: flagged, label: 'Đã đánh dấu để xem lại',            cls: 'sw-flag'    },
  ].filter(g => g.list.length);
  const firstIssue = [...blank, ...partial, ...flagged].sort((a, b) => a - b)[0];

  const ov = document.createElement('div');
  ov.id = 'submitWarnOverlay';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = `
    <div class="sw-box">
      <h3 class="sw-title">${groups.length ? 'Em kiểm tra lại trước khi nộp nhé' : 'Em chắc chắn muốn nộp bài?'}</h3>
      ${groups.map(g => `
        <div class="sw-group ${g.cls}">
          <div class="sw-label">${g.label}: <b>${g.list.length}</b> câu</div>
          <div class="sw-nums">${g.list.map(i => `<button type="button" class="sw-num" data-qi="${i}">${i + 1}</button>`).join('')}</div>
        </div>`).join('')}
      ${groups.length ? '<p class="sw-note">Em vẫn có thể nộp bài ngay. Câu chưa làm hoặc chọn thiếu sẽ không được điểm.</p>' : ''}
      <div class="sw-actions">
        <button type="button" class="sw-btn sw-back">${firstIssue !== undefined ? `Quay lại xem (câu ${firstIssue + 1})` : 'Quay lại làm tiếp'}</button>
        <button type="button" class="sw-btn sw-submit">Nộp bài ngay</button>
      </div>
    </div>`;
  const close = () => ov.remove();
  ov.addEventListener('click', (e) => {
    if (e.target === ov) { close(); return; }
    const n = e.target.closest('.sw-num');
    if (n) { close(); jumpTo(parseInt(n.dataset.qi, 10)); return; }
    if (e.target.closest('.sw-back')) { close(); if (firstIssue !== undefined) jumpTo(firstIssue); return; }
    if (e.target.closest('.sw-submit')) { close(); submitExam(); }
  });
  ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  try {
    document.body.appendChild(ov);
    ov.querySelector('.sw-submit').focus();
  } catch (e) {
    ov.remove();
    submitExam(); // không dựng được hộp thoại → vẫn nộp, không để học sinh kẹt
  }
}

function autoSubmit() {
  if (State.submitted) return; // đã nộp tay rồi — không hiện thêm "Hết giờ!" thừa
  State.session.timedOut = true;
  alert('Hết giờ! Bài thi được nộp tự động.');
  submitExam();
}

/** Câu trả lời dạng câu gốc + file khối — chỉ khi bật serverGrading 'verify'. Lỗi → null (bài vẫn nộp). */
function _wireForServer() {
  const sg = window.EduBackend && window.EduBackend.serverGrading;
  if (!sg || sg.mode !== 'verify') return null;
  try {
    return {
      bank: (_findMetaLevel(State.session.catId, State.session.levelId) || {}).file || '',
      answers: State.questions.map((q, i) => [q.uid || '', wireAnswerOf(q, i)]),
    };
  } catch (err) {
    console.warn('[EduQuiz] Không dựng được câu trả lời để máy chủ chấm lại:', err.message);
    return null;
  }
}

/** Bộ chấm js/core/grading.js — trang HTML cũ trong bản lưu (Service Worker) có thể chưa có thẻ script. */
function _ensureGrading() {
  if (window.EduGrading || document.querySelector('script[data-edu-grading]')) return;
  const s = document.createElement('script');
  s.src = 'js/core/grading.js';
  s.dataset.eduGrading = '1';
  document.head.appendChild(s);
}

function submitExam() {
  // Chưa có bộ chấm (hiếm: HTML cũ + JS mới lúc vừa cập nhật) → chưa đánh dấu đã nộp, báo nộp lại.
  if (!window.EduGrading) {
    _ensureGrading();
    showNotification('Đang tải bộ chấm điểm — bấm "Nộp bài" lại sau vài giây.', 'warning');
    return;
  }
  // Chặn nộp trùng (double-click "Nộp bài", hoặc hết giờ tự nộp đúng lúc
  // đang nộp tay...): submitExam() không có await nào bên trong nên chạy
  // trọn vẹn 1 lượt đồng bộ — chỉ cần CHECK-rồi-SET cờ này làm dòng ĐẦU
  // TIÊN của hàm là đủ chặn mọi lần gọi lại sau đó, không cần khoá phức
  // tạp hơn. Cờ này TÁI SỬ DỤNG State.submitted (vốn đã có sẵn từ § 1b để
  // chặn autosave "hồi sinh" sau khi nộp) vì đúng ý nghĩa: "đã/đang nộp
  // rồi, đừng làm gì thêm".
  if (State.submitted) return;
  State.submitted = true;
  document.getElementById('submitWarnOverlay')?.remove();
  clearInterval(State.timer);
  clearInProgress(); // đã nộp thật sự, không cần hỏi "làm tiếp" nữa lần sau mở trang
  flushQTime(State.current);
  acStopGuard(); // tắt lớp bảo vệ chống gian lận (nếu chế độ Kiểm tra có bật)
  const elapsed   = Math.round((Date.now() - State.session.startTime) / 1000);
  const result    = gradeExam();
  const integrity = computeIntegrity(result, elapsed);
  const isRetry = !!State.session.isRetry;
  const gameResult = isRetry ? null : saveRecord(result, elapsed, integrity);
  showResult(result, integrity);
  // "Góc học tập" (js/learning-hub.js): gom câu sai vào Sổ tay / cập nhật lịch ôn
  // lặp lại ngắt quãng — chỉ ghi localStorage, 0 lượt Firebase.
  window.dispatchEvent(new CustomEvent('edu:exam-graded', {
    detail: { questions: State.questions, details: result.details, session: State.session },
  }));
  // § 19b — lượt "Luyện lại câu sai" chỉ để ôn: không ghi lịch sử, XP, Google Sheet hay Firestore.
  if (isRetry) return;

  // ── Thẻ phần thưởng: +XP, thanh cấp độ, lên cấp, huy hiệu mới, chuỗi ngày ──
  if (gameResult && window.EduGamification?.showGameReward) {
    setTimeout(() => {
      try { window.EduGamification.showGameReward(gameResult); } catch (e) { /* chỉ là phụ */ }
    }, 900);
  } else if (gameResult?.newBadges?.length) {
    gameResult.newBadges.forEach((badge, i) => {
      setTimeout(() => showNotification(`Huy hiệu mới: ${badge.label}`, 'success'), 600 * (i + 1));
    });
  }

  // Lưu bài: dựng payload + chọn đích (Google Sheet / Firestore theo
  // js/backend-config.js) + hàng đợi gửi lại — xem js/services/result-submitter.js.
  if (window.EduResultSubmitter) {
    window.EduResultSubmitter.submitQuiz({
      session: State.session, result, integrity, elapsed, questions: State.questions, wire: _wireForServer(),
    });
  } else {
    console.warn('[EduQuiz] Thiếu js/services/result-submitter.js — bài nộp chỉ lưu trên máy.');
  }
}

/**
 * Chấm điểm chính xác theo từng type (Task 4):
 *
 * single:    correct[0] so với State.answers[i] (string)
 * multi:     so sánh mảng đã sort (thứ tự không quan trọng)
 * truefalse: every statement phải đúng answer
 * matching:  every pair phải đúng
 */
/**
 * Chấm điểm + dựng "detail" (dữ liệu review đúng/sai) cho ĐÚNG 1 câu hỏi.
 * Tách riêng khỏi gradeExam() để dùng chung cho 2 nơi:
 *   1. gradeExam() — chấm cả bài lúc nộp (mọi chế độ).
 *   2. checkCurrentAnswer() — chấm 1 câu ngay khi đang làm (chỉ chế độ
 *      "Ôn luyện", xem § 6b bên dưới).
 */
/** Câu trả lời của câu i dạng gửi được qua mạng (JSON) — đầu vào của EduGrading.questionStatus. */
function _answerOf(q, i) {
  switch (q.type) {
    case 'matching': return State.matching[i];
    case 'hotspot':  return State.hotspot[i] ? [...State.hotspot[i]] : undefined;
    case 'list':     return State.list[i];
    case 'classify': return State.classify[i];
    case 'ordering': return State.ordering[i];
    case 'dragfill':
    case 'selectfill': return State.fillblank[i];
    default:         return State.answers[i]; // single / multi / truefalse
  }
}

/**
 * Câu trả lời câu i theo DẠNG CÂU GỐC trong data/ic3 (chỉ số trước khi xáo, loại câu trước khi
 * đổi sang "phân loại 2 cột") — máy chủ chấm lại bằng câu gốc (docs/architecture/SERVER-GRADING.md).
 * EduGrading.questionStatus(câuGốc, wireAnswerOf(q, i)) === trạng thái chấm trên máy
 * (js/core/__tests__/grading-wire.test.js kiểm trên toàn bộ ngân hàng).
 */
function wireAnswerOf(q, i) {
  const ans = _answerOf(q, i);
  if (q._wire) { // classify sinh từ list / selectfill / dragfill
    const out = {};
    Object.entries(ans || {}).forEach(([text, label]) => {
      if (text in q._wire.byText) out[q._wire.byText[text]] = label in q._wire.labelToValue ? q._wire.labelToValue[label] : label;
    });
    return out;
  }
  if ((q.type === 'truefalse' && Array.isArray(q.statements)) || (q.type === 'list' && Array.isArray(q.items))) {
    const rows = q.type === 'truefalse' ? q.statements : q.items;
    const out = {};
    Object.entries(ans || {}).forEach(([j, v]) => { const r = rows[j]; out[r && r._o !== undefined ? r._o : j] = v; });
    return out;
  }
  return ans;
}

function _buildQuestionDetail(q, i) {
  const ua = State.answers[i];   // user answer
  const ma = State.matching[i];  // user matching
  // Luật chấm: js/core/grading.js (dùng chung với bản Apps Script apps/src/77-grading.gs).
  const status = window.EduGrading.questionStatus(q, _answerOf(q, i));

  return {
    num:         i + 1,
    qId:         q.id,
    uid:         q.uid || '',
    type:        q.type,
    text:        q.question.slice(0, 60) + (q.question.length > 60 ? '…' : ''),
    fullText:    q.question,
    imageUrl:    q.imageUrl || '',
    explanation: q.explanation || '',
    status,
    // Dữ liệu thô để js/review-detail.js dựng phần "xem chi tiết" —
    // không dùng để chấm điểm (đã chấm ở switch phía trên).
    raw: {
      options:    q.options   || null,   // single/multi
      correct:    q.correct   || null,   // single/multi
      userAns:    q.type === 'single' ? (ua ?? null)
                : q.type === 'multi'  ? (ua || [])
                : null,
      statements: q.type === 'truefalse' ? (q.statements || []) : null,
      userTF:     q.type === 'truefalse' ? (ua || {}) : null,
      labelTrue:  q.label_true  || 'Đúng',
      labelFalse: q.label_false || 'Sai',
      pairs:      q.type === 'matching' ? (q.pairs || []) : null,
      userMatch:  q.type === 'matching' ? (ma || {}) : null,
      areas:      q.type === 'hotspot' ? (q.areas || []) : null,
      userAreas:  q.type === 'hotspot' ? [...(State.hotspot[i] || [])] : null,
      listItems:  q.type === 'list' ? (q.items || []) : null,
      userList:   q.type === 'list' ? (State.list[i] || {}) : null,
      classifyItems: q.type === 'classify' ? (q.items || []) : null,
      userClassify:  q.type === 'classify' ? (State.classify[i] || {}) : null,
      orderCorrect:  q.type === 'ordering' ? (q.items || []) : null,
      orderUser:     q.type === 'ordering' ? (State.ordering[i] || []) : null,
      segments:   (q.type === 'dragfill' || q.type === 'selectfill') ? (q.segments || []) : null,
      blanks:     (q.type === 'dragfill' || q.type === 'selectfill') ? (q.blanks || []) : null,
      userBlanks: (q.type === 'dragfill' || q.type === 'selectfill') ? (State.fillblank[i] || {}) : null,
    },
  };
}

function gradeExam() {
  let correct = 0, incorrect = 0, skipped = 0;
  const details = State.questions.map((q, i) => {
    const d = _buildQuestionDetail(q, i);
    if (d.status === 'correct') correct++;
    else if (d.status === 'incorrect') incorrect++;
    else skipped++;
    return d;
  });

  return { correct, incorrect, skipped, total: State.questions.length, details };
}

/* ============================================================
   § 17 — ANTI-CHEAT: INTEGRITY CHECK  (Task 4 — giữ nguyên)
   ============================================================ */

function computeIntegrity(result, elapsedSec) {
  const flags = [];
  const s     = State.session;
  const answered = result.correct + result.incorrect;

  // 1. Tốc độ làm bài
  const avgSec = answered > 0 ? elapsedSec / answered : 0;
  if (answered > 3 && avgSec < 3) {
    flags.push(`Tốc độ làm bài quá nhanh (TB ${avgSec.toFixed(1)}s/câu)`);
  }

  // 2. Chuyển tab
  if (s.tabSwitches >= 3) {
    flags.push(`Rời khỏi tab ${s.tabSwitches} lần`);
  }

  // 3. Không có click nhưng có đáp án
  if (s.clicks === 0 && answered > 0) {
    flags.push('Không có thao tác bấm nhưng có đáp án — dữ liệu bất thường');
  }

  // 4. Trả lời dưới 1 giây
  const ultraFast = Object.entries(s.qTimes || {}).filter(([qi, t]) => {
    return t < 1 && isAnswered(parseInt(qi));
  });
  if (ultraFast.length > Math.max(2, result.total * 0.25)) {
    flags.push(`${ultraFast.length} câu trả lời trong dưới 1 giây`);
  }

  // 5-9. Vi phạm ghi nhận riêng cho chế độ "Kiểm tra" (§ 2b) — chỉ có giá
  // trị khi s.examMode === 'test', các trường này luôn 0/undefined ở "Ôn
  // luyện" nên không bao giờ tự sinh cờ ở đó.
  if (s.multiTabHits > 0) {
    flags.push(`Mở nhiều tab/cửa sổ trong lúc thi (${s.multiTabHits} lần phát hiện)`);
  }
  if (s.fullscreenExits >= 1) {
    flags.push(`Thoát toàn màn hình ${s.fullscreenExits} lần`);
  }
  if (s.appSwitches >= 5) {
    flags.push(`Chuyển sang ứng dụng/cửa sổ khác ${s.appSwitches} lần`);
  }
  if (s.devtoolsHits > 0) {
    flags.push(`Có dấu hiệu mở DevTools ${s.devtoolsHits} lần`);
  }
  if (s.shortcutBlocks > 0) {
    flags.push(`Cố dùng phím tắt sao chép/in/xem mã nguồn/chụp màn hình ${s.shortcutBlocks} lần`);
  }

  return {
    flags,
    valid:       flags.length === 0,
    tabSwitches: s.tabSwitches,
    clicks:      s.clicks,
    elapsedSec,
    avgSecPerQ:  parseFloat(avgSec.toFixed(1)),
    timedOut:    s.timedOut,
    // Vi phạm nâng cao (chỉ áp dụng chế độ "Kiểm tra" — xem § 2b)
    multiTabHits:    s.multiTabHits    || 0,
    fullscreenExits: s.fullscreenExits || 0,
    appSwitches:     s.appSwitches     || 0,
    devtoolsHits:    s.devtoolsHits    || 0,
    shortcutBlocks:  s.shortcutBlocks  || 0,
    printAttempts:   s.printAttempts   || 0,
  };
}

/* ============================================================
   § 18 — SAVE RECORD (localStorage)
   ============================================================ */

/**
 * Đọc 'eduquiz_records' AN TOÀN — tự dọn key nếu JSON hỏng thay vì để
 * MỌI lần lưu/xem lịch sử sau đó đều âm thầm thất bại vĩnh viễn.
 *
 * Bug thật đã bắt được: trước đây mỗi nơi đọc key này (saveRecord,
 * renderRecords, exportCSV) tự try/catch riêng rồi BỎ QUA lỗi — nếu
 * value từng bị ghi dở dang (đầy dung lượng/tab crash giữa lúc
 * setItem), JSON.parse ném lỗi CHO ĐẾN KHI có người xoá tay key này.
 * saveRecord() cụ thể là: catch nuốt lỗi ở BƯỚC ĐỌC, nên dòng
 * `all.unshift(rec)` không bao giờ chạy được nữa — nghĩa là 1 lần
 * hỏng dữ liệu làm học sinh mất khả năng lưu lịch sử VĨNH VIỄN trên
 * máy đó, không có cách nào tự phục hồi.
 */
function _readRecordsSafe() {
  let raw;
  try { raw = localStorage.getItem('eduquiz_records'); } catch (e) { return []; }
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.warn('[EduQuiz] Lịch sử bài làm (eduquiz_records) bị hỏng, đã dọn để lưu tiếp được:', e.message);
    try { localStorage.removeItem('eduquiz_records'); } catch (e2) { /* không sao */ }
    return [];
  }
}

function saveRecord(result, elapsedSec, integrity) {
  const s   = State.session;
  const pct = Math.round((result.correct / result.total) * 100);
  const rec = {
    // Date.now() thô có thể TRÙNG nếu 2 tab/thiết bị cùng nộp bài trong
    // đúng cùng 1 mili-giây (vd. 2 tab cùng F5 lại trang gần như đồng
    // thời) — rec.id còn được dùng làm KHOÁ SO SÁNH (vd.
    // js/game-zone-gate.js § latestRandomMixRecord() sort theo
    // `(b.id||0)-(a.id||0)` để tìm bài Tổng hợp GẦN NHẤT) nên 2 bản ghi
    // trùng id có thể khiến bài làm sau bị coi "cùng lúc" với bài trước,
    // sai lệch thứ tự. Nhân thêm 1000 + số ngẫu nhiên 0-999 để giữ
    // NGUYÊN tính chất số + thứ tự tăng dần theo thời gian (vẫn trừ được
    // bình thường) nhưng giảm xác suất trùng từ "gần như chắc chắn" (2
    // request cùng 1ms) xuống còn 1/1000 — không đổi kiểu dữ liệu (vẫn
    // là number) nên không cần sửa bất kỳ chỗ nào khác đang đọc rec.id.
    id:            Date.now() * 1000 + Math.floor(Math.random() * 1000),
    studentName:   s.studentName,
    studentClass:  s.studentClass  || '',
    studentSchool: s.studentSchool || '',
    category:      s.category,
    level:         s.level,
    minitest:      s.minitest,
    catId:         s.catId  || '',  // chỉ lưu ở máy (lịch sử) — Firestore/Sheet tự dựng payload riêng
    levelId:       s.levelId || '',
    mtKey:         s.mtKey  || '',
    isRandomMix:   !!s.isRandomMix, // chỉ bài "Tổng hợp" mới được tính để mở khóa Khu Vui Chơi
    examMode:      s.examMode || 'test', // 'practice' (Ôn luyện) | 'test' (Kiểm tra)
    date:          new Date().toLocaleString('vi-VN'),
    score:         pct,
    correct:       result.correct,
    incorrect:     result.incorrect,
    skipped:       result.skipped,
    total:         result.total,
    elapsedSec,
    tabSwitches:   s.tabSwitches,
    clicks:        s.clicks,
    avgSecPerQ:    integrity.avgSecPerQ,
    timedOut:      s.timedOut,
    integrityOk:   integrity.valid,
    flags:         integrity.flags,
    // Vi phạm nâng cao chỉ có ý nghĩa ở chế độ "Kiểm tra" — xem § 2b
    multiTabHits:    integrity.multiTabHits,
    fullscreenExits: integrity.fullscreenExits,
    appSwitches:     integrity.appSwitches,
    devtoolsHits:    integrity.devtoolsHits,
    shortcutBlocks:  integrity.shortcutBlocks,
    printAttempts:   integrity.printAttempts,
    details:       result.details,
  };

  try {
    const all = _readRecordsSafe();
    all.unshift(rec);
    if (all.length > 500) all.length = 500;
    localStorage.setItem('eduquiz_records', JSON.stringify(all));
  } catch (e) {
    // Đầy dung lượng / bị chặn (chế độ ẩn danh)... — không làm hỏng màn
    // hình kết quả đang hiện cho học sinh nếu bước lưu lịch sử thất bại.
    console.warn('[EduQuiz] Lưu lịch sử thất bại:', e);
  }

  // ── Gamification: cập nhật XP / streak / huy hiệu (js/gamification.js) ──
  let gameResult = null;
  if (typeof window.EduGamification?.recordResult === 'function') {
    gameResult = window.EduGamification.recordResult(rec);
  }

  // ── Báo cho các module khác (vd. js/game-zone-gate.js) biết vừa có
  //    1 bản ghi kết quả mới được lưu, để tự tính lại trạng thái
  //    khóa/mở Khu Vui Chơi (yêu cầu ≥90% điểm) mà không cần đụng vào
  //    quiz-engine.js thêm lần nữa. ──
  window.dispatchEvent(new CustomEvent('edu:record-saved', { detail: rec }));

  return gameResult;
}

/* ============================================================
   § 18b — VÒNG TRÒN % ĐIỂM + THANH TỈ LỆ + SO SÁNH LẦN TRƯỚC
   (UI thuần SVG/CSS, không thêm thư viện chart nào vào trang học sinh)
   ============================================================ */
const RESULT_RING_CIRC = 2 * Math.PI * 54; // khớp bán kính r=54 của <circle> trong index.html

/** Tô vòng tròn % điểm — màu đổi theo mốc điểm giống logo/emoji kết quả. */
function applyResultRing(pct) {
  const ring = document.getElementById('resultRingProgress');
  if (!ring) return;
  const clamped = Math.max(0, Math.min(100, pct));
  ring.style.strokeDasharray  = `${RESULT_RING_CIRC}`;
  ring.style.strokeDashoffset = `${RESULT_RING_CIRC * (1 - clamped / 100)}`;
  // Màu theo biển phòng ở Sân trường/trang chủ: xanh lá giỏi, xanh dương khá, vàng đạt, đỏ chưa đạt
  ring.style.stroke =
    clamped >= 90 ? '#3f9a62' :
    clamped >= 70 ? '#2f7fc4' :
    clamped >= 50 ? '#e2a42c' : '#c8402f';
}

/** Thanh tỉ lệ Đúng/Sai/Bỏ qua — trực quan hơn 3 con số thô ở trên. */
function applyResultBar(correct, incorrect, skipped, total) {
  const safeTotal = total || (correct + incorrect + skipped) || 1;
  const pctOf = (n) => `${(n / safeTotal * 100).toFixed(1)}%`;
  const elC = document.getElementById('resultBarCorrect');
  const elI = document.getElementById('resultBarIncorrect');
  const elS = document.getElementById('resultBarSkipped');
  if (elC) elC.style.width = pctOf(correct);
  if (elI) elI.style.width = pctOf(incorrect);
  if (elS) elS.style.width = pctOf(skipped);
}

/**
 * So điểm lần này với lần làm GẦN NHẤT của ĐÚNG cùng học sinh + cùng
 * Chương trình/Cấp độ/Minitest — đọc từ lịch sử local 'eduquiz_records'
 * (không cần tài khoản). saveRecord() đã unshift bản ghi VỪA LƯU lên
 * đầu mảng TRƯỚC KHI showResult() chạy, nên phải bỏ qua phần tử [0]
 * (chính là bài vừa nộp) khi tìm "lần trước" — nếu không sẽ luôn so
 * sánh 1 bài với chính nó (chênh lệch = 0).
 */
function renderResultCompare(currentPct) {
  const el = document.getElementById('resultCompare');
  if (!el) return;
  const s = State.session || {};
  const records = _readRecordsSafe();
  const prev = records.slice(1).find(r =>
    r.studentName === s.studentName &&
    r.category === s.category &&
    r.level === s.level &&
    r.minitest === s.minitest
  );

  if (!prev) { el.hidden = true; el.innerHTML = ''; return; }

  const diff = currentPct - prev.score;
  const iconClass = diff > 0 ? 'fa-arrow-up rc-up' : diff < 0 ? 'fa-arrow-down rc-down' : 'fa-equals rc-same';
  const diffText  = diff === 0 ? 'bằng lần trước' : `${diff > 0 ? '+' : ''}${diff} điểm so với lần trước`;
  el.hidden = false;
  el.innerHTML = `<i class="fa-solid ${iconClass}"></i> Lần trước: ${prev.score}% — ${diffText}`;
}

/* ============================================================
   § 19 — SHOW RESULT
   ============================================================ */

function showResult(result, integrity) {
  const { correct, incorrect, skipped, total, details } = result;

  document.getElementById('exam').style.display   = 'none';
  document.getElementById('result').style.display = 'flex';

  const pct = Math.round((correct / total) * 100);
  // Lưu lại để openMarioFlappyReward() (nút "Giải lao: Chim Vượt Ải" ở
  // màn Kết quả) dùng — không đọc lại từ 'eduquiz_records' vì bản ghi đó
  // còn lẫn các trường nội bộ (integrity/flags...) không cần cho mini-game.
  State.lastResultSummary = { correct, incorrect, skipped, total, scorePercent: pct };
  applyResultRing(pct);
  applyResultBar(correct, incorrect, skipped, total);
  if (!State.session.isRetry) renderResultCompare(pct);
  else document.getElementById('resultCompare')?.setAttribute('hidden', '');
  _renderTopicStats(details);
  _updateRetryWrongButton(details);

  document.getElementById('resultScore').textContent = `${pct}%`;
  document.getElementById('rCorrect').textContent    = correct;
  document.getElementById('rIncorrect').textContent  = incorrect;
  document.getElementById('rSkipped').textContent    = skipped;

  // innerHTML (không phải textContent) để icon Font Awesome render được —
  // 4 nhánh đều là chuỗi TĨNH tự viết, an toàn.
  document.getElementById('resultEmoji').innerHTML =
    pct >= 90 ? '<i class="fa-solid fa-trophy"></i>' : pct >= 70 ? '<i class="fa-solid fa-face-laugh-beam"></i>' : pct >= 50 ? '<i class="fa-solid fa-thumbs-up"></i>' : '<i class="fa-solid fa-book"></i>';

  document.getElementById('resultLabel').textContent =
    `Đúng ${correct}/${total} câu. ` +
    (correct === total ? 'Không sai câu nào.' :
     pct >= 90 ? 'Rất tốt, chỉ còn vài câu cần xem lại.' :
     pct >= 70 ? 'Khá. Xem lại các câu sai bên dưới.' :
     pct >= 50 ? 'Đạt. Nên luyện lại các câu sai.' :
                 'Chưa đạt. Luyện lại các câu sai rồi làm lại bài.');

  const badge = document.getElementById('integrityBadge');
  badge.removeAttribute('style'); // lượt trước có thể là cảnh báo (style inline) — xoá trước khi tô lại
  badge.classList.toggle('is-ok', !!integrity.valid);
  badge.classList.toggle('is-warn', !integrity.valid);
  if (integrity.valid) {
    // Kiểu dáng ở css/result-flat.css (.is-ok): một dòng chữ nhỏ có dấu khiên, không khung viên thuốc
    badge.innerHTML = '<i class="fa-solid fa-shield-halved"></i> Bài làm hợp lệ';
  } else {
    // 1 khối chữ duy nhất (khung là flex hàng ngang — trước: mỗi dòng cảnh báo thành 1 cột hẹp).
    badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> <span><b>Cảnh báo:</b>${integrity.flags.map(f =>
      `<span style="display:block">${f}</span>`).join('')}</span>`;
    Object.assign(badge.style, {
      color: 'var(--accent4)',
      background: 'rgba(255,209,102,.07)',
      borderColor: 'rgba(255,209,102,.3)',
      textAlign: 'left',
      borderRadius: '10px',
    });
  }

  // Danh sách xem lại đúng/sai (bấm từng câu để mở rộng chi tiết)
  // → tách riêng trong js/review-detail.js, không gộp vào file này.
  if (typeof renderReviewList === 'function') {
    renderReviewList(details);
  } else {
    // Dự phòng tối thiểu nếu review-detail.js chưa được nạp
    document.getElementById('reviewList').innerHTML = details.map(d => `
      <div class="review-item ${d.status}">
        <span class="ri-num">${d.num}</span>
        <span class="ri-icon">${d.status === 'correct' ? '<i class="fa-solid fa-check"></i>' : d.status === 'incorrect' ? '<i class="fa-solid fa-xmark"></i>' : '–'}</span>
        <span class="ri-text">${d.text}</span>
      </div>`).join('');
  }

  if (pct >= 70) launchConfetti();
}

/* ============================================================
   § 19b — KẾT QUẢ THEO CHỦ ĐỀ + "LUYỆN LẠI CÂU SAI"
   ────────────────────────────────────────────────────────────
   Hoàn toàn chạy trên máy — KHÔNG thêm lượt đọc/ghi Firebase:
   - Bảng theo chủ đề dựng từ chính kết quả vừa chấm (câu bài "Tổng hợp"
     được gắn _topic trong buildRandomMixQuestions()).
   - Lượt "Luyện lại câu sai" là phiên Ôn luyện (có "Kiểm tra đáp án",
     không đếm giờ, không chống gian lận) và KHÔNG ghi Firestore/Google
     Sheet/lịch sử/XP (xem State.session.isRetry trong submitExam(),
     saveInProgress()) — bài thật đã được ghi đúng 1 lần lúc nộp.
   ============================================================ */

function _renderTopicStats(details) {
  let box = document.getElementById('resultTopics');
  const byTopic = new Map();
  details.forEach((d, i) => {
    const topic = State.questions[i]?._topic;
    if (!topic) return;
    const t = byTopic.get(topic) || { correct: 0, total: 0 };
    t.total++;
    if (d.status === 'correct') t.correct++;
    byTopic.set(topic, t);
  });
  if (byTopic.size < 2) { if (box) box.hidden = true; return; }

  if (!box) {
    box = document.createElement('div');
    box.id = 'resultTopics';
    box.className = 'result-topics';
    // Dưới phiếu điểm, trên "Làm tiếp" (thanh tỉ lệ nay nằm trong cột hẹp bên phải vòng điểm)
    (document.querySelector('#result .rc-head') || document.getElementById('resultBar'))?.insertAdjacentElement('afterend', box);
  }
  const rows = [...byTopic.entries()]
    .map(([name, t]) => ({ name, ...t, pct: Math.round((t.correct / t.total) * 100) }))
    .sort((a, b) => a.pct - b.pct || a.name.localeCompare(b.name, 'vi'));
  // Tối đa 2 chủ đề yếu nhất → nút mở thẳng bộ "Chủ đề" đó ở sảnh (câu đã sắp yếu nhất lên đầu).
  const weak = rows.filter(r => r.pct < 70).slice(0, 2);
  const canOpen = !State.customExam && !!State.session?.catId && typeof window.lobbySelectMinitest === 'function';

  box.hidden = false;
  box.innerHTML = `
    <div class="rt-title"><i class="fa-solid fa-chart-column"></i> Kết quả theo chủ đề</div>
    ${rows.map(r => `
      <div class="rt-row ${r.pct >= 70 ? 'good' : r.pct >= 50 ? 'mid' : 'low'}">
        <span class="rt-name">${_acEscapeHtml(r.name)}</span>
        <span class="rt-track"><span class="rt-fill" style="width:${r.pct}%"></span></span>
        <span class="rt-val">${r.correct}/${r.total}</span>
      </div>`).join('')}
    ${weak.length
      ? `<div class="rt-actions">${weak.map(r => canOpen
          ? `<button type="button" class="rt-practice" data-topic="${encodeURIComponent(r.name)}"><i class="fa-solid fa-book-open"></i> Ôn chủ đề ${_acEscapeHtml(r.name.replace(/^\d+\.\s*/, ''))}</button>`
          : `<span class="rt-weak"><i class="fa-solid fa-book-open"></i> Nên ôn: ${_acEscapeHtml(r.name.replace(/^\d+\.\s*/, ''))}</span>`).join('')}</div>`
      : '<div class="rt-hint"><i class="fa-solid fa-star"></i> Chủ đề nào cũng đạt từ 70%.</div>'}`;
  box.querySelectorAll('.rt-practice').forEach(btn => btn.addEventListener('click', () => {
    const { catId, levelId } = State.session;
    backToLobby();
    const ok = window.lobbySelectMinitest(catId, levelId, decodeURIComponent(btn.dataset.topic));
    document.getElementById('btnStart')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!ok && typeof showNotification === 'function') showNotification('Không mở được bộ chủ đề này.', 'warning');
  }));
}

/** Câu sai/bỏ qua của lượt vừa nộp, ở dạng "gốc" (bỏ field _ do prepareQuestions tạo, giữ _topic). */
function _wrongQuestionsOf(details) {
  return details
    .map((d, i) => (d.status === 'correct' ? null : State.questions[i]))
    .filter(Boolean)
    .map(q => {
      const clone = JSON.parse(JSON.stringify(q));
      Object.keys(clone).forEach(k => { if (k.startsWith('_') && k !== '_topic') delete clone[k]; });
      return clone;
    });
}

function _updateRetryWrongButton(details) {
  let btn = document.getElementById('btnRetryWrong');
  const wrong = _wrongQuestionsOf(details);
  State.lastWrongQuestions = wrong;
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnRetryWrong';
    btn.className = 'btn-retry btn-retry-wrong';
    btn.addEventListener('click', startRetryWrong);
    document.querySelector('#result .btn-retry')?.insertAdjacentElement('beforebegin', btn);
  }
  btn.hidden = wrong.length === 0;
  // Tiêu đề + dòng phụ (css/result-flat.css .rc-bt): không còn mảnh "· không tính điểm" rơi thành cột riêng
  btn.innerHTML = `<i class="fa-solid fa-rotate-left" aria-hidden="true"></i><span class="rc-bt"><b>Luyện lại câu sai</b><small>${wrong.length} câu, không tính điểm</small></span>`;
}

function startRetryWrong() {
  const wrong = State.lastWrongQuestions || [];
  if (!wrong.length) return;
  // Phiên luyện lại luôn là "Ôn luyện" — nhớ lựa chọn ở sảnh để trả lại khi về sảnh.
  if (State._lobbyExamMode === undefined) State._lobbyExamMode = State.examMode;
  State.examMode = 'practice';

  const prev = State.session || {};
  State.questions = prepareQuestions(wrong);
  State.answers   = {};
  State.flags     = new Set();
  State.checked   = {};
  State.current   = 0;
  State.submitted = false;
  State.matching  = {};
  State.matchSel  = {};
  State.hotspot   = {};
  State.list      = {};
  State.classify  = {};
  State.ordering  = {};
  State.fillblank = {};
  State.timeLeft  = Infinity;
  const baseName = String(prev.minitest || '').replace(/ — Luyện lại câu sai$/, '');
  State.session = Object.assign({}, prev, {
    minitest:     `${baseName} — Luyện lại câu sai`,
    isRetry:      true,
    isRandomMix:  false,
    examMode:     'practice',
    startTime:    Date.now(),
    totalTime:    Infinity,
    tabSwitches:  0,
    clicks:       0,
    qTimes:       {},
    qStart:       { 0: Date.now() },
    timedOut:     false,
    gameBreakPoints: [],
    gameBreaksDone:  new Set(),
  });

  document.getElementById('result').style.display = 'none';
  document.getElementById('exam').style.display   = 'flex';
  const info = document.getElementById('topbarInfo');
  if (info) info.innerHTML = `<i class="fa-solid fa-rotate-left"></i> ${_acEscapeHtml(prev.studentName || '')} · Luyện lại ${State.questions.length} câu sai (không tính điểm)`;

  buildSidebar();
  _restoreSidebarState();
  renderQuestion(0);
  startTimer();
  showNotification('Luyện lại các câu sai — bấm "Kiểm tra đáp án" để xem đúng/sai từng câu. Lượt này không tính điểm.', 'info');
}

/**
 * § 19b' — Ôn "Sổ tay câu sai" (js/learning-hub.js) ngay từ sảnh: phiên
 * Ôn luyện không tính điểm, giống "Luyện lại câu sai" (isRetry → không ghi
 * lịch sử/XP/Google Sheet/Firestore). Kết quả từng câu chỉ dùng để dời lịch
 * ôn (hộp Leitner) trong localStorage.
 */
function startWrongbookReview(qs, student) {
  if (!qs || !qs.length) return;
  if (State._lobbyExamMode === undefined) State._lobbyExamMode = State.examMode;
  State.examMode = 'practice';
  State.questions = prepareQuestions(qs);
  State.answers   = {};
  State.flags     = new Set();
  State.checked   = {};
  State.current   = 0;
  State.submitted = false;
  State.matching  = {};
  State.matchSel  = {};
  State.hotspot   = {};
  State.list      = {};
  State.classify  = {};
  State.ordering  = {};
  State.fillblank = {};
  State.timeLeft  = Infinity;
  State.session = {
    studentName:   (student && student.name) || 'Học sinh',
    studentClass:  (student && student.cls) || '',
    studentSchool: (student && student.school) || '',
    category: 'Góc học tập', level: '', minitest: 'Ôn Sổ tay câu sai',
    isRetry: true, isWrongbook: true, isRandomMix: false, examMode: 'practice',
    startTime: Date.now(), totalTime: Infinity, tabSwitches: 0, clicks: 0,
    qTimes: {}, qStart: { 0: Date.now() }, timedOut: false,
    gameBreakPoints: [], gameBreaksDone: new Set(),
  };
  document.getElementById('lobby').style.display  = 'none';
  document.getElementById('result').style.display = 'none';
  document.getElementById('exam').style.display   = 'flex';
  document.getElementById('adminEntryLink')?.style.setProperty('display', 'none');
  const info = document.getElementById('topbarInfo');
  if (info) info.innerHTML = `<i class="fa-solid fa-book-bookmark"></i> ${_acEscapeHtml(State.session.studentName)} · Ôn ${State.questions.length} câu trong Sổ tay (không tính điểm)`;
  buildSidebar();
  _restoreSidebarState();
  renderQuestion(0);
  startTimer();
  showNotification('Ôn Sổ tay câu sai — bấm "Kiểm tra đáp án" ở từng câu. Câu trả lời đúng sẽ được hẹn ôn lại thưa dần.', 'info');
}

/* ============================================================
   § 19c — PHÍM TẮT KHI LÀM BÀI
   ← / →   câu trước / câu tiếp
   1–9, A–E chọn đáp án (câu 1 đáp án / nhiều đáp án)
   F       gắn / bỏ cờ câu hiện tại
   Bỏ qua khi đang gõ trong ô nhập, có phím Ctrl/Alt/Meta, hoặc đã nộp bài.
   ============================================================ */
const KEY_HINT_SHOWN = 'eduquiz_key_hint_shown';

function _onExamKeydown(e) {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
  const exam = document.getElementById('exam');
  if (!exam || exam.style.display === 'none' || State.submitted || !State.questions?.length) return;
  const tag = (e.target && e.target.tagName) || '';
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || e.target?.isContentEditable) return;
  if (document.querySelector('.game-modal-overlay.show, #imgZoomOverlay, .game-break-overlay.show, #submitWarnOverlay')) return;

  if (e.key === 'ArrowRight') { e.preventDefault(); nextQ(); return; }
  if (e.key === 'ArrowLeft') { e.preventDefault(); prevQ(); return; }
  if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFlag(State.current); return; }
  // Enter: Ôn luyện — kiểm tra câu đang làm, đã kiểm tra thì sang câu tiếp; Kiểm tra — đã chọn thì sang câu tiếp.
  // (Đang đứng trên 1 nút khác thì để nút đó tự xử lý Enter.)
  if (e.key === 'Enter' && !(e.target && e.target.tagName === 'BUTTON' && !e.target.classList.contains('option-btn'))) {
    if (!isAnswered(State.current)) return;
    e.preventDefault();
    if (State.examMode === 'practice' && !State.checked[State.current]) checkCurrentAnswer();
    else if (State.current < State.questions.length - 1) nextQ();
    return;
  }

  let idx = -1;
  if (/^[1-9]$/.test(e.key)) idx = Number(e.key) - 1;
  else if (/^[a-eA-E]$/.test(e.key)) idx = e.key.toUpperCase().charCodeAt(0) - 65;
  if (idx < 0) return;
  if (State.checked[State.current]) return; // câu đã kiểm tra: đáp án khoá
  const opts = document.querySelectorAll('#q-body .option-btn');
  if (opts[idx] && !opts[idx].disabled) { e.preventDefault(); opts[idx].click(); opts[idx].focus({ preventScroll: true }); }
}
document.addEventListener('keydown', _onExamKeydown);

function _maybeShowKeyHint() {
  try {
    if (localStorage.getItem(KEY_HINT_SHOWN)) return;
    localStorage.setItem(KEY_HINT_SHOWN, '1');
  } catch (e) { return; }
  if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return; // máy cảm ứng — không có bàn phím
  // Chỉ máy có bàn phím + chuột (điện thoại/máy tính bảng không có phím để dùng mẹo này).
  const hasKeyboard = !window.matchMedia || window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hasKeyboard) setTimeout(() => showNotification('Phím tắt: A–E chọn đáp án, Enter sang câu tiếp, F đánh dấu.', 'info'), 1200);
}

/**
 * Nút "Giải lao: Chim Vượt Ải" ở màn Kết quả (xem index.html, gần
 * #openGameZoneBtn) — KHÔNG bị khóa như Khu Vui Chơi (không yêu cầu
 * ≥90%/bài Tổng hợp), vì đây chỉ là gợi ý giải trí tùy chọn sau MỌI bài
 * thi, không phải phần thưởng cần "mở khóa".
 *
 * QUAN TRỌNG: KHÔNG được bấm hộ nút gốc #openMarioFlappyBtn (dù nút đó
 * đã có sẵn toàn bộ logic mở modal/nạp iframe qua js/game-modal.js) — nút
 * đó còn nằm trong GAME_BTN_IDS của js/game-zone-gate.js, vốn gắn thêm 1
 * listener "click" riêng để TIÊU THỤ lượt mở khóa Khu Vui Chơi (single-use,
 * cần ≥90% bài Tổng hợp) mỗi khi nó được bấm. Nếu gọi `.click()` ở đây,
 * 1 học sinh VỪA đạt ≥90% (đang ở trạng thái "đã mở khóa, CHƯA dùng") mà
 * bấm nút "Giải lao" này sẽ bị tiêu mất lượt mở khóa Khu Vui Chơi oan —
 * dù họ chưa hề mở Khu Vui Chơi. Vì vậy tự mở modal/nạp iframe TRỰC TIẾP ở
 * đây (y hệt logic openModal() không-persist của js/game-modal.js) thay vì
 * tái dùng nút gốc, để 2 lối vào (Khu Vui Chơi vs "Giải lao" ở đây) hoàn
 * toàn độc lập với nhau.
 */
function openMarioFlappyReward() {
  const r = State.lastResultSummary;
  _writeMiniGameContext('result', r ? {
    scorePercent: r.scorePercent,
    correct:      r.correct,
    total:        r.total,
  } : null);

  const overlay = document.getElementById('marioFlappyModalOverlay');
  const frame    = document.getElementById('marioFlappyModalFrame');
  if (!overlay || !frame) return;
  if (frame.dataset.src) frame.setAttribute('src', frame.dataset.src); // luôn nạp lại (persist:false, ván chơi mới mỗi lần mở)
  overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

/* ============================================================
   § 20 — RECORDS MODAL
   ============================================================ */

function showRecords() {
  document.getElementById('recordsModal').style.display = 'flex';
  renderRecords();
}

function closeRecords() {
  document.getElementById('recordsModal').style.display = 'none';
}

function closeModalBg(e) {
  if (e.target.id === 'recordsModal') closeRecords();
}

function renderRecords() {
  const el = document.getElementById('recordsContent');
  const records = _readRecordsSafe();

  if (!records.length) {
    el.innerHTML = '<div class="no-records"><i class="fa-solid fa-inbox"></i> Chưa có bài làm nào được lưu.</div>';
    return;
  }

  el.innerHTML = `
    <table class="records-table">
      <thead><tr>
        <th>#</th><th>Học sinh</th><th>Lớp</th><th>Trường</th><th>Bài thi</th>
        <th>Chế độ</th>
        <th>Điểm</th><th>Đúng/Tổng</th>
        <th>T.gian</th><th>Tab</th><th>Click</th>
        <th>Vi phạm (Kiểm tra)</th>
        <th>Tính hợp lệ</th><th>Ngày làm</th>
      </tr></thead>
      <tbody>
        ${records.map((r, i) => `
          <tr>
            <td style="color:var(--muted)">${i + 1}</td>
            <td><strong>${r.studentName}</strong></td>
            <td style="font-size:.85rem">${r.studentClass || '–'}</td>
            <td style="font-size:.8rem">${r.studentSchool || '–'}</td>
            <td style="font-size:.8rem">${r.minitest}<br>
                <span style="color:var(--muted)">${r.level}</span></td>
            <td style="font-size:.8rem">${r.examMode === 'practice' ? '<i class="fa-solid fa-dove"></i> Ôn luyện' : '<i class="fa-solid fa-stopwatch"></i> Kiểm tra'}</td>
            <td class="${r.score >= 70 ? 'pass' : 'fail'}">${r.score}%</td>
            <td>${r.correct}/${r.total}</td>
            <td style="font-family:'Space Mono',monospace;font-size:.8rem">${fmtTime(r.elapsedSec)}</td>
            <td class="${r.tabSwitches >= 3 ? 'warn' : ''}">${r.tabSwitches}</td>
            <td>${r.clicks ?? '–'}</td>
            <td style="font-size:.72rem;white-space:nowrap">${_acFmtViolationBadges(r)}</td>
            <td class="${r.integrityOk ? 'pass' : 'warn'}">
              ${r.integrityOk ? '<i class="fa-solid fa-circle-check"></i> Hợp lệ' : '<i class="fa-solid fa-triangle-exclamation"></i> ' + (r.flags?.[0] || 'Nghi vấn')}
            </td>
            <td style="font-size:.75rem;color:var(--muted)">${r.date}</td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

/** Gộp các bộ đếm vi phạm nâng cao (§ 2b) thành vài badge gọn cho bảng
 * lịch sử — chỉ hiện mục nào > 0, trả về "–" nếu bài làm sạch (hoặc là
 * bài "Ôn luyện", vốn không bật các bộ đếm này). */
function _acFmtViolationBadges(r) {
  const parts = [];
  if (r.multiTabHits)    parts.push(`<i class="fa-solid fa-clone"></i>×${r.multiTabHits}`);
  if (r.fullscreenExits) parts.push(`<i class="fa-solid fa-desktop"></i>×${r.fullscreenExits}`);
  if (r.appSwitches)     parts.push(`<i class="fa-solid fa-shuffle"></i>×${r.appSwitches}`);
  if (r.devtoolsHits)    parts.push(`<i class="fa-solid fa-screwdriver-wrench"></i>×${r.devtoolsHits}`);
  if (r.shortcutBlocks)  parts.push(`<i class="fa-solid fa-keyboard"></i>×${r.shortcutBlocks}`);
  if (r.printAttempts)   parts.push(`<i class="fa-solid fa-print"></i>×${r.printAttempts}`);
  return parts.length ? parts.join(' ') : '–';
}

function clearRecords() {
  if (!confirm('Xóa toàn bộ lịch sử? Hành động này không thể hoàn tác.')) return;
  localStorage.removeItem('eduquiz_records');
  renderRecords();
}

/**
 * Trả về 1 ô ĐÃ SẴN SÀNG đặt vào giữa cặp dấu " " trong dòng CSV (đã
 * escape đủ, gọi 1 lần là xong, không cần escape thêm gì ở caller):
 *   1) Chống CSV/Formula Injection — Excel/Sheets có thể THỰC THI nội
 *      dung 1 ô bắt đầu bằng =, +, -, @ như công thức khi mở file (vd 1
 *      học sinh có tên/lớp gõ nhầm/cố ý thành "=cmd|'/c calc'!A1" trong
 *      roster). Thêm dấu nháy đơn phía trước để Excel/Sheets hiển thị
 *      dạng VĂN BẢN THUẦN — đúng khuyến nghị OWASP CSV Injection
 *      Prevention.
 *   2) Escape dấu " lồng bên trong giá trị (nhân đôi thành "") — nếu
 *      không, 1 giá trị chứa dấu " sẽ làm vỡ cấu trúc CSV từ ô đó trở đi.
 */
function _csvSafeCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s.replace(/"/g, '""');
}

function exportCSV() {
  const records = _readRecordsSafe();
  if (!records.length) { alert('Không có dữ liệu để xuất.'); return; }

  const h = ['STT','Học sinh','Lớp','Trường','Danh mục','Cấp độ','Bài thi','Chế độ','Ngày','Điểm%',
             'Đúng','Sai','Bỏ qua','Tổng','Thời gian(s)','Chuyển tab',
             'Số lần click','TB giây/câu','Hết giờ',
             'Mở nhiều tab','Thoát toàn màn hình','Chuyển ứng dụng','Mở DevTools','Phím tắt bị chặn','Cố in bài',
             'Hợp lệ','Cờ cảnh báo'];
  const rows = records.map((r, i) => [
    i + 1, r.studentName, r.studentClass || '', r.studentSchool || '',
    r.category, r.level, r.minitest,
    r.examMode === 'practice' ? 'Ôn luyện' : 'Kiểm tra', r.date,
    r.score, r.correct, r.incorrect ?? r.total - r.correct - r.skipped,
    r.skipped, r.total, r.elapsedSec, r.tabSwitches, r.clicks ?? 0,
    (r.avgSecPerQ || 0).toFixed(1), r.timedOut ? 'Có' : 'Không',
    r.multiTabHits || 0, r.fullscreenExits || 0, r.appSwitches || 0,
    r.devtoolsHits || 0, r.shortcutBlocks || 0, r.printAttempts || 0,
    r.integrityOk ? 'Hợp lệ' : 'Nghi vấn', (r.flags || []).join('; ')
  ]);

  const csv  = [h, ...rows].map(row =>
    row.map(v => `"${_csvSafeCell(v)}"`).join(',')
  ).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const a    = Object.assign(document.createElement('a'), {
    href:     URL.createObjectURL(blob),
    download: `EduQuiz_${new Date().toISOString().slice(0,10)}.csv`
  });
  a.click();
  URL.revokeObjectURL(a.href);
}

function fmtTime(s) {
  const sec = s || 0;
  return `${String(Math.floor(sec / 60)).padStart(2,'0')}:${String(sec % 60).padStart(2,'0')}`;
}

/* ============================================================
   § 21 — BACK TO LOBBY
   ============================================================ */

function backToLobby() {
  clearInterval(State.timer);
  if (State._lobbyExamMode !== undefined) { State.examMode = State._lobbyExamMode; State._lobbyExamMode = undefined; }
  acStopGuard(); // an toàn khi gọi lại dù submitExam() đã gọi trước đó (no-op nếu đã tắt)
  document.getElementById('exam').style.display    = 'none';
  document.getElementById('result').style.display  = 'none';
  document.getElementById('lobby').style.display   = 'grid';
  document.getElementById('adminEntryLink')?.style.setProperty('display', 'flex');
  // Quay lại từ bài thi/kết quả → luôn về màn Form (chọn bài tiếp theo),
  // bất kể lần trước học sinh đang xem màn Giới thiệu ở màn hình hẹp.
  if (typeof setLobbyView === 'function') setLobbyView('form');
  if (window.EduGamification) EduGamification.renderInto('#lobbyGameStrip');
}

/**
 * Nút "← Quay lại trang chọn bài" trong sidebar khi đang làm bài dở dang —
 * hỏi xác nhận trước vì thoát ngang chừng sẽ KHÔNG lưu/nộp bài đang làm.
 */
function confirmBackToLobby() {
  const ok = confirm('Thoát về trang chọn bài? Bài làm hiện tại sẽ không được lưu và không tính là đã nộp.');
  if (ok) backToLobby();
}

/* ============================================================
   § 22 — CONFETTI
   ============================================================ */

function launchConfetti() {
  const COLORS = ['#4f6bff','#17b3a3','#f6a723','#ff8a3d','#2e8cf0','#dd4fa6'];
  for (let i = 0; i < 60; i++) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.cssText =
        `left:${Math.random() * 100}vw;` +
        `width:${6 + Math.random() * 8}px;height:${10 + Math.random() * 14}px;` +
        `background:${COLORS[Math.floor(Math.random() * COLORS.length)]};` +
        `animation-duration:${1.5 + Math.random() * 2}s;` +
        `animation-delay:${Math.random() * 0.5}s;` +
        `transform:rotate(${Math.random() * 360}deg)`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 4000);
    }, i * 30);
  }
}

/* ============================================================
   § 23 — UTILS
   ============================================================ */

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function animatePick(el) {
  el.style.transform = 'scale(0.97) translateX(3px)';
  setTimeout(() => el.style.transform = '', 150);
}

/* ============================================================
   § 24 — DEMO DATA (dự phòng khi không tải được JSON)
   ============================================================ */

const DEMO_DATA = {
  categories: [{
    id: 'DEMO', name: 'Demo – IC3', color: '#6c63ff',
    levels: [{
      id: 'LV1', name: 'Level Demo', grade: 'K6',
      minitests: {
        'Demo Test': [
          {
            id: 1, type: 'single', image: false,
            question: 'Đâu là hệ điều hành phổ biến nhất trên máy tính để bàn?',
            options: ['Android', 'iOS', 'Windows', 'ChromeOS'],
            correct: ['Windows'],
            uid: 'demo__k6__mt1__q1'
          },
          {
            id: 2, type: 'multi', image: false,
            question: 'Chọn 2 trình duyệt web phổ biến: (Chọn 2)',
            options: ['Microsoft Word', 'Google Chrome', 'Firefox', 'Notepad'],
            correct: ['Google Chrome', 'Firefox'],
            uid: 'demo__k6__mt1__q2'
          },
          {
            id: 3, type: 'truefalse', image: false,
            question: 'Với mỗi phát biểu hãy chọn Đúng hoặc Sai:',
            statements: [
              { text: 'Email là viết tắt của Electronic Mail', answer: 'true' },
              { text: 'RAM là bộ nhớ không mất khi tắt máy',  answer: 'false' }
            ],
            label_true: 'ĐÚNG', label_false: 'SAI',
            uid: 'demo__k6__mt1__q3'
          },
          {
            id: 4, type: 'matching', image: false,
            question: 'Nối hệ điều hành với công ty phát triển:',
            pairs: [
              { left: 'Windows', right: 'Microsoft' },
              { left: 'iOS',     right: 'Apple'     },
              { left: 'Android', right: 'Google'    }
            ],
            uid: 'demo__k6__mt1__q4'
          }
        ]
      }
    }]
  }]
};

/* ============================================================
   § 25 — GOOGLE SHEET INTEGRATION
   Giữ nguyên cấu hình từ file index.html gốc
   (Phần này để trống — module gốc trong index.html vẫn hoạt động)
   ============================================================ */

// Stub nếu hàm chưa được định nghĩa ở nơi khác
if (typeof submitToGoogleSheet !== 'function') {
  window.submitToGoogleSheet = async function (result, elapsedSec, integrity) {
    console.log('[EduQuiz] submitToGoogleSheet: hàm chưa được cấu hình.');
  };
}

/* ============================================================
   § 26 — DARK / LIGHT MODE TOGGLE
   ============================================================ */

// Nút đổi giờ vẽ mặt trời/mặt trăng hoàn toàn bằng CSS (::after +
// data-theme, xem .theme-toggle/.theme-toggle-exam trong style.css) —
// trước đây set icon emoji (/) qua textContent, đổi tức thời không
// animate được. JS giờ CHỈ còn việc đổi attribute + lưu localStorage.
function toggleTheme() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const next   = isDark ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('eduquiz_theme', next); } catch {}
}

// Áp dụng theme đã lưu khi tải trang
(function applyTheme() {
  let saved = 'light';
  try { saved = localStorage.getItem('eduquiz_theme') || 'light'; } catch {}
  if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
})();

/* ============================================================
   § 27 — NOTIFICATIONS (Toast UI)
   ============================================================ */

function showNotification(message, type = 'info') {
  let container = document.getElementById('gs-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'gs-toast-container';
    container.style.cssText =
      // top 76px: dưới thanh đầu trang làm bài (trước 20px: che nút "Nộp bài" / "Chữ to").
      'position:fixed;top:76px;right:20px;z-index:9999;' +
      'display:flex;flex-direction:column;gap:10px;pointer-events:none;';
    document.body.appendChild(container);
  }

  const colors = {
    success: { bg: '#1b5e20', border: '#4caf50' },
    error:   { bg: '#7f0000', border: '#f44336' },
    warning: { bg: '#bf360c', border: '#ff9800' },
    info:    { bg: '#0d47a1', border: '#2196f3' },
  };
  const c = colors[type] || colors.info;
  const toast = document.createElement('div');
  toast.style.cssText =
    `background:${c.bg};border:1px solid ${c.border};border-left:4px solid ${c.border};` +
    'color:#fff;padding:12px 18px;border-radius:10px;' +
    "font-family:'Baloo 2',sans-serif;font-size:14px;font-weight:700;" +
    'max-width:360px;box-shadow:0 4px 20px rgba(0,0,0,.5);pointer-events:auto;' +
    'cursor:pointer;opacity:0;transform:translateX(40px);' +
    'transition:opacity .3s ease,transform .3s ease;line-height:1.5;' +
    'display:flex;align-items:flex-start;gap:8px;';
  // Icon Font Awesome THEO TYPE (thay vì mỗi lời gọi tự nhét 1 emoji khác
  // nhau vào đầu message như trước — vừa đồng bộ hơn, vừa tránh phải
  // escape HTML thủ công cho "message" (dùng textNode thay innerHTML nên
  // an toàn ngay cả khi message có ký tự đặc biệt). */
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
  const icon = document.createElement('i');
  icon.className = 'fa-solid ' + (icons[type] || icons.info);
  // fa-shake/fa-bounce (https://docs.fontawesome.com/web/style/animate):
  // - fa-shake: "Shaking an icon back and forth" cho "denial/attention" —
  //   CHỈ gắn warning/error, đúng ngữ nghĩa "từ chối/cảnh báo" tài liệu mô
  //   tả (vd chặn nộp bài khi chưa làm hết, phát hiện gian lận).
  // - fa-bounce: "Visually bouncing an icon up and down" — gắn cho
  //   success (lưu thành công, mở khóa huy hiệu mới...) để tạo cảm giác
  //   "ăn mừng" nhẹ nhàng thay vì chỉ đứng yên.
  // Cố tình KHÔNG gắn animation cho info — giữ 1 mức "trung tính" làm đối
  // chứng, tránh mọi toast đều nhấp nháy (đúng khuyến nghị "complementary
  // way rather than the only way" của tài liệu).
  if (type === 'warning' || type === 'error') icon.classList.add('fa-shake');
  else if (type === 'success') icon.classList.add('fa-bounce');
  icon.style.cssText = 'flex-shrink:0;margin-top:2px;';
  toast.appendChild(icon);
  toast.appendChild(document.createTextNode(message));
  toast.onclick = () => {
    toast.style.opacity = '0'; toast.style.transform = 'translateX(40px)';
    setTimeout(() => toast.remove(), 300);
  };
  container.appendChild(toast);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    toast.style.opacity = '1'; toast.style.transform = 'translateX(0)';
  }));
  setTimeout(() => {
    toast.style.opacity = '0'; toast.style.transform = 'translateX(40px)';
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

/* ============================================================
   ██ BOOT — Gọi loadData() sau khi DOM sẵn sàng
   ============================================================ */
_ensureGrading();
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadData);
} else {
  loadData();
}