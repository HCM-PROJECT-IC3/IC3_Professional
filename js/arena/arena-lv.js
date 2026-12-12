/* ============================================================
   js/arena/arena-lv.js — đưa tranh Linh vật (arena-lv-art.js, arena-lv-mua.js) vào Đấu trường:
     EduArenaLv.full(linhVat)          SVG cỡ lớn, có cử động (màn mở hộp)
     EduArenaLv.tile(linhVat)          SVG cỡ ô sưu tập
     EduArenaLv.box(hộp)               hộp quà vẽ theo màu từng hộp, nắp rời (lớp lv-nap)
   Emoji trong chữ ("🪙 +20", "🦊 Cáo Pixel") tự đổi thành hình nhỏ cùng bộ: 1 MutationObserver quét chữ vừa thêm,
   chạy trước khi trình duyệt vẽ nên không chớp. Dữ liệu gửi qua phòng vẫn là emoji như cũ, máy bản cũ đọc được.
   0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const { ART, KIT } = global.EduArenaLvArt;
  const CORE = global.EduArenaCore;
  const { K, W, C } = KIT;

  // ── Đồ vật nhỏ: khung 120, nét dày hơn vì thường hiện cỡ 20px ──
  const S = (d, f, w) => KIT.S(d, f, w || 8), L = (d, c, w) => KIT.L(d, c, w || 9), E = (x, y, a, b, f, w) => KIT.E(x, y, a, b, f, w === undefined ? 8 : w), R = (x, y, w, h, r, f, s) => KIT.R(x, y, w, h, r, f, s === undefined ? 8 : s), F = KIT.F;
  const face = (inner, c) => E(60, 60, 50, 50, c || C.vang) + inner;
  const khoa = (open) => S(open ? 'M34 58V36q0-24 24-24 20 0 24 18l-12 4q-3-9-12-9-11 0-11 12v21z' : 'M30 58V40q0-28 30-28t30 28v18H76V42q0-15-16-15T44 42v16z', C.xam) + R(18, 54, 84, 56, 10, open ? C.la : C.vang) + E(60, 78, 8, 8, K, 0) + F('M56 80h8l4 18H52z', K);
  const DO = {
    catgio: S('M30 18h60q0 26-24 42 24 16 24 42H30q0-26 24-42-24-16-24-42z', '#e8f4f8') + F('M42 34h36q-6 12-18 20-12-8-18-20zM38 98q4-18 22-26 18 8 22 26z', C.vang) + L('M22 14h76M22 106h76', K, 12),
    xu: E(60, 60, 50, 50, C.vang) + E(60, 60, 33, 33, '#e09b1f', 0) + F('M54 40h12v40H54z', '#fff3c9'),
    ngoc: S('M30 16h60l24 30-54 62L6 46z', '#4cc3e0') + F('M38 46h44L60 98z', '#a8e6f2') + L('M8 46h104M38 46l22-28 22 28-22 58z', K, 5),
    xuong: S('M36 46L74 84q-6 18 8 22 12 2 12-10 14-2 10-14-6-12-22-6L44 38q6-16-8-22-12-4-14 8-14 2-12 14 6 14 26 8z', W),
    bong: E(60, 60, 50, 50, W) + S('M60 40l20 15-8 23H48l-8-23z', K, 4) + L('M60 12v28M80 55l26-10M72 78l16 22M48 78l-16 22M40 55L14 45', K, 7),
    sao: S(KIT.star(60, 64, 54), C.vang),
    tialua: S('M60 6q6 44 54 54-48 10-54 54-6-44-54-54 48-10 54-54z', C.vang),
    phao: S('M10 110l26-70 44 44z', C.tim) + L('M22 76l24 24M30 56l34 34', C.vang, 7) + L('M64 40q4-18-6-28M80 56q18-4 28 6M72 48L100 18', C.do, 8) + E(96, 92, 6, 6, C.lam, 0) + E(34, 18, 6, 6, C.la, 0) + E(108, 40, 5, 5, C.cam, 0),
    lua: S('M62 4q6 24 24 38 22 18 20 40-4 32-46 32T14 82q-2-22 16-36 2 12 12 14Q40 24 62 4z', C.cam) + F('M60 108q-24 0-24-22 0-14 14-24 2 10 10 12 2-10 10-14 14 12 14 26 0 22-24 22z', C.vang),
    vo: S('M60 108C20 78 8 60 10 40 12 14 46 8 60 32 74 8 108 14 110 40c2 20-10 38-50 68z', '#b9474f') + S('M62 30L48 52l20 14-12 22', 'none', 8),
    tim: S('M60 108C20 78 8 60 10 40 12 14 46 8 60 32 74 8 108 14 110 40c2 20-10 38-50 68z', C.do),
    no: S('M60 4l12 26 28-16-8 30 26 10-24 18 14 28-32-4-8 22-18-20-28 14 6-30L4 66l26-14L20 20l30 10z', C.cam) + F('M60 34l8 16 16-4-6 16 12 10-18 2-4 16-12-12-16 6 6-16-12-10 16-4z', '#fff3c9'),
    set: S('M70 4L18 68h34l-10 48 60-70H66z', C.vang),
    khoa: khoa(false), mokhoa: khoa(true),
    cuoc: L('M30 108L76 40', K, 22) + L('M30 108L76 40', C.nau, 9) + S('M30 24q44-22 82 34-18-18-44-18Q50 26 30 24z', C.xam),
    bua: L('M30 108L68 52', K, 22) + L('M30 108L68 52', C.nau, 9) + S('M42 22l20-14 50 34-18 26-14-10z', C.xam),
    khien: S('M60 8q20 12 46 12 2 66-46 92Q12 86 14 20q26 0 46-12z', C.lam) + F('M60 20q16 8 34 9 0 50-34 70z', '#25659b'),
    kinh: L('M78 78l28 28', K, 24) + L('M78 78l28 28', C.nau, 11) + E(50, 50, 38, 38, '#d9f1f6', 10) + L('M34 44q4-12 16-14', W, 7),
    da: S('M14 96L26 46l34-26 36 18 14 52-18 12H24z', '#a3adb5') + L('M26 46l30 18 40-26M56 64l-8 36', '#6f7b85', 6),
    gio: L('M8 42h60q18 0 18-14T70 16M8 64h88q16 0 16 14T96 94M8 86h48', C.xam, 11),
    nuoc: S('M60 6q38 46 38 70 0 36-38 36T22 76q0-24 38-70z', '#57b0de') + L('M40 78q2 14 14 18', W, 7),
    co: L('M22 8v104', K, 11) + S('M26 14h82v54H26z', W) + F('M30 18h19v23H30zM68 18h19v23H68zM49 41h19v23H49zM87 41h17v23H87z', K),
    coi: S('M28 88V62q0-34 32-34t32 34v26z', C.do) + R(14, 86, 92, 22, 6, K, 0) + L('M60 16V4M22 34L12 24M98 34l10-10', C.cam, 8),
    suyt: face(E(42, 48, 5, 8, K, 0) + E(78, 48, 5, 8, K, 0) + S('M54 64h13v38q-6 6-13 0z', '#f6cdb0', 6)),
    cuoi: face(L('M30 48l14 8-14 6M90 48l-14 8 14 6', K, 7) + S('M32 70h56q-4 28-28 28T32 70z', '#7c1f2a', 6)),
    oa: face(E(42, 46, 6, 8, K, 0) + E(78, 46, 6, 8, K, 0) + E(60, 80, 11, 14, '#7c1f2a', 6)),
    vui: face(E(42, 48, 5, 8, K, 0) + E(78, 48, 5, 8, K, 0) + L('M36 70q24 22 48 0', K, 8)),
    tay: S('M30 64L50 18q12-4 12 10L56 44l26-22q12 0 8 12L72 54l24-12q10 4 4 14L80 74l14-2q8 6-2 14L66 106Q40 116 26 96z', '#f6cdb0'),
    bap: S('M20 100Q8 70 34 40l14-28 22 8-2 18-12 6q0 14 6 22 10-16 28-14 22 6 20 32-30 36-90 16z', '#f6cdb0') + L('M66 78q12-10 24-4', K, 6),
    doi: L('M18 46q8-28 42-28 24 0 36 18M102 74q-8 28-42 28-24 0-36-18', C.lam, 14) + S('M104 14v28H76zM16 106V78h28z', C.lam, 4),
    canhbao: S('M60 10l52 94H8z', C.vang) + F('M54 42h12l-3 34h-6z', K) + E(60, 88, 6, 6, K, 0),
    huychuong: S('M34 4h20l10 34H48zM86 4H66L56 38h16z', C.do) + E(60, 76, 36, 36, C.vang) + F(KIT.star(60, 77, 20), W),
    giay: S('M40 10h34v50q4 14 24 18 14 4 12 28H30z', C.nau) + F('M30 96h80v12H30z', K),
    gach: R(8, 22, 104, 76, 4, '#c8523c') + L('M10 47h100M10 73h100M60 24v22M34 48v24M86 48v24M60 74v22', K, 6),
    adn: L('M34 8q0 26 26 52t26 52M86 8q0 26-26 52T34 112', C.tim, 10) + L('M42 24h36M42 96h36M50 40h20M50 80h20', C.cam, 7),
    khunglong: S('M10 98q4-40 34-46V24q0-14 16-14h34q16 0 16 14v18H80v10h16v10H80q4 24-8 36v12H56V96H42v14H26l-2-16-14 14z', C.la) + E(76, 25, 5, 5, K, 0),
    thu: S('M8 24h104v74H8z', W) + S('M8 24l52 42 52-42z', C.do),
    ve: S('M8 34h104v16q-12 2-12 10t12 10v16H8V70q12-2 12-10T8 50z', C.vang) + L('M74 40v40', K, 5),
    do: E(60, 60, 46, 46, C.do), xanh: E(60, 60, 46, 46, C.lam),
    chuoi: L('M50 44l-20 20q-16 18 0 32t32 0l12-12M70 76l20-20q16-18 0-32t-32 0L46 36', C.lam, 15),
    abc: R(8, 8, 104, 104, 14, W) + S('M36 92l24-62 24 62M45 72h30', 'none', 11),
    ho: E(60, 70, 52, 30, '#8a6a4c') + E(60, 74, 36, 18, K, 0),
    trom: S('M14 40L22 8l26 14h24L98 8l8 32q8 70-46 70T14 40z', '#8f9aa3') + F('M14 48q46-18 92 0l-6 24q-40-12-80 0z', K) + E(42, 56, 8, 9, W, 0) + E(78, 56, 8, 9, W, 0) + E(44, 57, 4, 5, K, 0) + E(76, 57, 4, 5, K, 0) + E(60, 84, 8, 6, K, 0),
    timden: S('M60 108C20 78 8 60 10 40 12 14 46 8 60 32 74 8 108 14 110 40c2 20-10 38-50 68z', '#b9c2c9'),
    timxanh: S('M60 108C20 78 8 60 10 40 12 14 46 8 60 32 74 8 108 14 110 40c2 20-10 38-50 68z', C.la) + L('M60 46v30M45 61h30', W, 9),
    so: S('M60 8c32 0 48 20 48 44 0 18-8 28-18 32v22H30V84c-10-4-18-14-18-32C12 28 28 8 60 8z', W) + E(41, 54, 12, 14, K, 0) + E(79, 54, 12, 14, K, 0) + L('M50 92v14M70 92v14', K, 6) + F('M60 68l6 12H54z', K),
    cahe: S('M30 60L6 34q6 26 0 52z', C.cam) + S('M22 60q14-38 48-38 32 0 44 38-12 38-44 38-34 0-48-38z', C.cam) + F('M52 25q-10 35 0 70h14q-10-35 0-70zM88 30q-8 30 0 60l8-7q-6-23 0-46z', W) + E(98, 52, 5, 6, K, 0),
    canoc: L('M60 6v14M20 22l10 10M100 22L90 32M6 60h12M114 60h-12M20 98l10-10M100 98L90 88M60 114v-14', K, 7) + E(60, 60, 42, 42, '#f0cf6a') + F('M20 70q40 18 80 0-8 30-40 30T20 70z', W) + E(44, 50, 7, 9, K, 0) + E(76, 50, 7, 9, K, 0) + E(60, 70, 8, 6, '#7c1f2a', 5),
    muc: S('M60 4l34 40-6 34H32l-6-34z', '#e88a9c') + L('M36 80q-14 14-6 32M50 80q-4 18 2 32M70 80q4 18-2 32M84 80q14 14 6 32', K, 10) + E(46, 58, 8, 10, W, 5) + E(74, 58, 8, 10, W, 5) + E(47, 59, 3, 5, K, 0) + E(73, 59, 3, 5, K, 0),
    camap: S('M46 34L66 4l10 30z', '#7c93a1') + S('M26 62L4 32q16 4 26 18 30-22 60-14 20 6 26 24-12 34-56 34Q34 92 26 62z', '#7c93a1') + F('M36 78q34 4 76-14-12 26-52 26-16 0-24-12z', W) + L('M78 72l6 8 6-10 6 8 5-11', K, 5) + E(88, 52, 5, 5, K, 0),
    cavoi: S('M20 52Q2 46 6 24q12 2 18 12 4-12 18-12-2 18-12 28z', C.lam) + S('M22 48q10 22 34 10 44-22 58 14 2 34-44 34-50 0-48-58z', C.lam) + F('M44 98q40 0 68-20-2 24-42 24-16 0-26-4z', '#d8ecf5') + E(92, 70, 5, 6, K, 0) + L('M78 36V22M78 22q-10-12-18-4M78 22q10-12 18-4', '#57b0de', 7),
    keo: L('M34 34l52 60M86 34L34 94', K, 18) + L('M34 34l52 60M86 34L34 94', C.xam, 8) + E(26, 100, 14, 14, W) + E(94, 100, 14, 14, W) + E(60, 64, 4, 4, K, 0),
    xoay: L('M60 60q8-12 18-2 10 16-8 28-26 12-42-12-12-32 18-50 40-16 62 18', C.tim, 12),
    kiem: L('M20 20l66 66M100 20L34 86', K, 20) + L('M20 20l66 66M100 20L34 86', C.xam, 9) + L('M72 96l24-24M48 96L24 72M92 92l14 14M28 92l-14 14', C.nau, 11),
    lichsu: R(16, 12, 88, 98, 8, W) + L('M34 40h52M34 60h52M34 80h32', C.lam, 8),
  };
  const DOC = {
    '🪙': 'xu', '💎': 'ngoc', '🦴': 'xuong', '⚽': 'bong', '⭐': 'sao', '🌟': 'sao', '✨': 'tialua', '💠': 'ngoc', '🎉': 'phao', '🎊': 'phao', '🔥': 'lua', '💔': 'vo', '❤': 'tim', '💖': 'tim', '💜': 'tim', '💛': 'tim',
    '💥': 'no', '⚡': 'set', '🔒': 'khoa', '🔓': 'mokhoa', '⛏': 'cuoc', '🔨': 'bua', '🛡': 'khien', '🔍': 'kinh', '🪨': 'da', '💨': 'gio', '💦': 'nuoc', '💧': 'nuoc', '🏁': 'co', '🚨': 'coi', '🤫': 'suyt', '😂': 'cuoi', '😮': 'oa',
    '👏': 'tay', '💪': 'bap', '🔁': 'doi', '⚠': 'canhbao', '🎖': 'huychuong', '👢': 'giay', '🧱': 'gach', '🧬': 'adn', '🦖': 'khunglong', '🎫': 've', '🔴': 'do', '🔵': 'xanh', '🔗': 'chuoi', '🔤': 'abc', '📝': 'lichsu', '🙂': 'vui',
    '🕳': 'ho', '🦝': 'trom', '🔄': 'doi', '🖤': 'timden', '💀': 'so', '🐠': 'cahe', '🐡': 'canoc', '🦑': 'muc', '🦈': 'camap', '🐋': 'cavoi', '✂': 'keo', '🌀': 'xoay', '💚': 'timxanh', '🦕': 'khunglong', '⚔': 'kiem', '⏳': 'catgio',
  };
  // ── Linh vật: mã trong arena-core (hộp:con) → mã tranh ──
  const RIENG = { 'season-tet:cat': 'catt', 'season-summer:turtle': 'turtlesea' };
  const keyOf = (b) => RIENG[b.id] || String(b.id).split(':')[1];
  const MAT = { '🐰': 'rabbit', '🐻': 'bear', '🐿': 'squirrel', '🐟': 'fish', '🐢': 'turtle', '🐙': 'octopus', '🐘': 'elephant', '🐈': 'cat', '🧒': 'be', '🧑‍🎓': 'cunhan', '🧑‍🔧': 'tho', '🧑‍💻': 'tinhoc', '💂': 'linh', '👷': 'tho', '🕵': 'thamtu' };
  const bare = (e) => String(e).replace(/️/g, '');
  // Trong trận, 🛡 🔒 🎁... là đồ vật; chỉ ô sưu tập và màn mở hộp mới vẽ thành nhân vật (tile, full)
  const MAP = {};
  CORE.ALL_PACKS.forEach((p) => p.blooks.forEach((b) => { const e = bare(b.emoji); if (!MAP[e] && ART[keyOf(b)]) MAP[e] = { id: 'lv-' + keyOf(b), art: ART[keyOf(b)], k: keyOf(b) }; }));
  Object.keys(MAT).forEach((e) => { MAP[e] = { id: 'lv-' + MAT[e], art: ART[MAT[e]], k: MAT[e] }; });
  Object.keys(DOC).forEach((e) => { MAP[e] = { id: 'lvd-' + DOC[e], art: DO[DOC[e]] }; });

  // Emoji là MẶT của người chơi (ảnh đại diện, bảng xếp hạng, sân đấu): 🔒 ở đây là Linh vật Ổ Khoá chứ không phải cái khoá
  const MAT_CHOI = Object.assign({}, MAP);
  CORE.ALL_PACKS.slice().reverse().forEach((p) => p.blooks.forEach((b) => { const k = keyOf(b), e = bare(b.emoji); if (!MAT[e] && ART[k]) MAT_CHOI[e] = { id: 'lv-' + k, art: ART[k], k }; }));

  // Cỡ nhỏ chỉ lấy phần mặt cho dễ nhận
  const THU = new Set(['cat', 'dog', 'frog', 'fox', 'panda', 'tiger', 'unicorn', 'dragonpet', 'bear', 'rabbit', 'squirrel', 'elephant', 'deer', 'catt']);
  const NGUOI = new Set(['be', 'tho', 'cunhan', 'tinhoc', 'linh', 'thamtu', 'santa', 'owl', 'penguin', 'dragon', 'lion']);
  const khung = (m) => (!m.k ? '0 0 120 120' : THU.has(m.k) ? '10 -4 100 88' : NGUOI.has(m.k) ? '10 -2 100 88' : '2 -2 116 116');

  // ── Kho hình dùng chung: mỗi hình chỉ dựng 1 lần, lúc cần mới thêm ──
  let kho = null;
  function ref(m) {
    if (!kho) {
      kho = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      kho.setAttribute('aria-hidden', 'true');
      kho.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
      document.body.appendChild(kho);
    }
    if (!document.getElementById(m.id)) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.id = m.id; g.innerHTML = m.art;
      kho.appendChild(g);
    }
    return m.id;
  }
  const small = (m, cls) => `<svg class="lv${cls ? ' ' + cls : ''}" viewBox="${khung(m)}" aria-hidden="true" focusable="false"><use href="#${ref(m)}"/></svg>`;
  const tile = (b) => { const k = keyOf(b); return `<svg class="lv-o" viewBox="-4 -8 128 126" aria-hidden="true"><use href="#${ref({ id: 'lv-' + k, art: ART[k] })}"/></svg>`; };
  const full = (b) => `<svg class="lv-to" viewBox="-6 -10 132 126" aria-hidden="true">${ART[keyOf(b)]}</svg>`;

  /** Nhân vật trên sân đấu: cả người, chân sát đáy khung. '' nếu không có tranh cho mặt này. */
  function san(emoji) {
    const m = MAT_CHOI[bare(emoji)];
    return m && m.k && ART[m.k] && m.k !== 'be' ? `<svg class="lv-san" viewBox="0 -8 120 121" aria-hidden="true"><g class="lv-ng">${m.art}</g></svg>` : '';
  }

  /** Nhân vật đứng cả người: Linh vật, chưa chọn Linh vật thì là nhân vật học sinh (bộ đồ em gửi, không có thì theo tên). */
  const dung = (emoji, ten, ban) => san(emoji) || (global.EduArenaBan ? global.EduArenaBan.svg(ban || global.EduArenaBanCore.ofName(ten)) : '');

  // ── Hộp quà: thân + nắp rời, mỗi hộp 1 màu ──
  const MAU = { hardware: [C.ngoc, '#23786d'], internet: [C.lam, '#25659b'], security: [C.vang, '#d2951d'], pets: [C.cam, '#c96a12'], 'season-teacher': [C.tim, '#5c3f82'], 'season-noel': [C.la, '#33743b'], 'season-tet': [C.do, '#a92f1f'], 'season-summer': ['#57b0de', '#2f7fc1'] };
  function box(pk) {
    const [a, d] = MAU[pk.id] || MAU.hardware, s3 = KIT.S, r3 = KIT.R;
    return `<svg class="lv-hop" viewBox="0 0 120 120" aria-hidden="true"><g class="lv-than">${r3(18, 48, 84, 62, 3, a)}${F('M80 49.5h20.500v59H80z', d)}${F('M52 49.5h16v59H52z', W)}${KIT.L('M52 49v60M68 49v60', K, 2.4)}</g><g class="lv-nap">${s3('M60 30Q34 26 38 12q10-8 22 18 12-26 22-18 4 14-22 18z', W)}${r3(12, 30, 96, 20, 3, a)}${F('M86 31.500h20.500v17H86z', d)}${F('M52 31.500h16v17H52z', W)}${KIT.L('M52 31v18M68 31v18', K, 2.4)}</g></svg>`;
  }

  // ── Đổi emoji trong chữ thành hình ──
  const ESC = Object.keys(MAP).sort((a, b) => b.length - a.length).join('|');
  const RE = new RegExp(`(?:${ESC})\\uFE0F?`, 'g'), NHANH = /[☀-⯿\uD83C-\uD83E]/;
  const BO = /^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|TITLE|INPUT)$/;
  function doi(node) {
    const t = node.nodeValue;
    if (!t || !NHANH.test(t)) return;
    const cha = node.parentNode;
    if (!cha || cha.namespaceURI !== 'http://www.w3.org/1999/xhtml' || BO.test(cha.nodeName) || cha.isContentEditable) return;
    RE.lastIndex = 0;
    let m, at = 0, f = null;
    while ((m = RE.exec(t))) {
      f = f || document.createDocumentFragment();
      if (m.index > at) f.appendChild(document.createTextNode(t.slice(at, m.index)));
      const tam = document.createElement('template');
      tam.innerHTML = small(MAP[bare(m[0])]);
      f.appendChild(tam.content);
      at = m.index + m[0].length;
    }
    if (!f) return;
    if (at < t.length) f.appendChild(document.createTextNode(t.slice(at)));
    cha.replaceChild(f, node);
  }
  function quet(root) {
    if (root.nodeType === 3) { doi(root); return; }
    if (root.nodeType !== 1 || root.namespaceURI !== 'http://www.w3.org/1999/xhtml' || !NHANH.test(root.textContent)) return;
    const w = document.createTreeWalker(root, 4), ds = [];
    while (w.nextNode()) ds.push(w.currentNode);
    ds.forEach(doi);
  }
  function start() {
    quet(document.body);
    new MutationObserver((ms) => ms.forEach((m) => { if (m.type === 'characterData') doi(m.target); else m.addedNodes.forEach(quet); })).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (typeof document !== 'undefined' && document.body) start();

  global.EduArenaLv = { me: null, tile, full, san, dung, box, mini: (emoji) => (MAT_CHOI[bare(emoji)] ? small(MAT_CHOI[bare(emoji)]) : ''), keyOf, has: (b) => !!ART[keyOf(b)], MAP };
})(typeof window !== 'undefined' ? window : globalThis);
