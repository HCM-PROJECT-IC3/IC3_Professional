/* ========================================
   TRÍ NHỚ THIẾT BỊ: năm hộp bài trên bàn, chia bài, lật hai lá tìm cặp.
   Cặp đúng về chồng bài của em kèm một câu công dụng (FACTS).
   Ảnh ở img/memory-game/. Không thư viện ngoài, không gọi mạng.
   ======================================== */
(function () {
  var CATEGORIES = [
    {
      id: 'hardware',
      mau: '#1f5fa8',
      name: 'Thiết bị phần cứng',
      items: [
        { id: 'keyboard',   label: 'Bàn phím',        img: 'img/memory-game/keyboard.png' },
        { id: 'mouse',      label: 'Chuột',            img: 'img/memory-game/mouse.png' },
        { id: 'headphones', label: 'Tai nghe',         img: 'img/memory-game/headphones.png' },
        { id: 'printer',    label: 'Máy in',           img: 'img/memory-game/printer.png' },
        { id: 'tower',      label: 'Thùng máy',  img: 'img/memory-game/tower.png' },
        { id: 'monitor',    label: 'Màn hình',         img: 'img/memory-game/monitor.png' },
        { id: 'extdrive',   label: 'Ổ đĩa quang rời',   img: 'img/memory-game/ext-drive.png' },
        { id: 'cpu',        label: 'CPU',              img: 'img/memory-game/cpu.png' },
        { id: 'laptop',     label: 'Laptop',           img: 'img/memory-game/laptop.webp' },
        { id: 'audio',      label: 'Loa',              img: 'img/memory-game/audio.png' }
      ]
    },
    {
      id: 'office',
      mau: '#2f7a45',
      name: 'Phần mềm văn phòng',
      items: [
        { id: 'word',        label: 'Word',        img: 'img/memory-game/word.webp' },
        { id: 'excel',       label: 'Excel',        img: 'img/memory-game/excel.webp' },
        { id: 'powerpoint',  label: 'PowerPoint',   img: 'img/memory-game/powerpoint.png' },
        { id: 'outlook',     label: 'Outlook',      img: 'img/memory-game/outlook.webp' },
        { id: 'illustrator', label: 'Illustrator',  img: 'img/memory-game/illustrator.webp' },
        { id: 'photoshop',   label: 'Photoshop',    img: 'img/memory-game/photoshop.webp' }
      ]
    },
    {
      id: 'os',
      mau: '#b5471f',
      name: 'Hệ điều hành',
      items: [
        { id: 'windows', label: 'Windows 11', img: 'img/memory-game/windown_11.webp' },
        { id: 'macos',   label: 'macOS',       img: 'img/memory-game/mac_os.webp' },
        { id: 'linux',   label: 'Linux',       img: 'img/memory-game/linux.webp' },
        { id: 'ios',     label: 'iOS',         img: 'img/memory-game/ios.webp' },
        { id: 'android', label: 'Android',     img: 'img/memory-game/adroid.webp' }
      ]
    },
    {
      id: 'web',
      mau: '#8a5a00',
      name: 'Trình duyệt & Liên lạc',
      items: [
        { id: 'chrome', label: 'Chrome',       img: 'img/memory-game/chrome.webp' },
        { id: 'edge',   label: 'Edge',         img: 'img/memory-game/edge.webp' },
        { id: 'gmail',  label: 'Gmail',        img: 'img/memory-game/gmail.webp' },
        { id: 'yahoo',  label: 'Yahoo Mail',   img: 'img/memory-game/yahoo.webp' },
        { id: 'teams',  label: 'Teams',        img: 'img/memory-game/teams.webp' },
        { id: 'zoom',   label: 'Zoom',         img: 'img/memory-game/zoom.webp' },
        { id: 'meet',   label: 'Google Meet',  img: 'img/memory-game/meet.webp' }
      ]
    },
    {
      id: 'ai',
      mau: '#5b4a9c',
      name: 'Trợ lý AI',
      items: [
        { id: 'chatgpt',  label: 'ChatGPT',   img: 'img/memory-game/chatgpt.webp' },
        { id: 'claude',   label: 'Claude',    img: 'img/memory-game/claude.webp' },
        { id: 'copilot',  label: 'Copilot',   img: 'img/memory-game/copilot.webp' },
        { id: 'gemini',   label: 'Gemini',    img: 'img/memory-game/gemini.webp' },
        { id: 'siri',     label: 'Siri',      img: 'img/memory-game/siri.webp' }
      ]
    }
  ];

  // Một câu cho mỗi cặp vừa tìm được: chơi xong nhớ cả tên lẫn công dụng.
  var FACTS = {
    keyboard: 'Thiết bị nhập. Đưa chữ, số và lệnh vào máy.',
    mouse: 'Thiết bị nhập. Trỏ, bấm và kéo thả.',
    headphones: 'Thiết bị xuất. Nghe riêng, không làm ồn người khác.',
    printer: 'Thiết bị xuất. Đưa tài liệu trong máy ra giấy.',
    tower: 'Bên trong có bo mạch chủ, CPU, RAM, ổ cứng và nguồn.',
    monitor: 'Thiết bị xuất. Hiện hình ảnh cho em xem.',
    extdrive: 'Đọc đĩa CD, DVD. Cắm vào máy qua cổng USB.',
    cpu: 'Bộ xử lý trung tâm, thực hiện các lệnh của chương trình.',
    laptop: 'Có pin nên mang đi dùng được khi không cắm điện.',
    audio: 'Thiết bị xuất. Phát âm thanh cho nhiều người cùng nghe.',
    word: 'Soạn văn bản. Tệp có đuôi .docx.',
    excel: 'Bảng tính, tính toán bằng công thức. Tệp có đuôi .xlsx.',
    powerpoint: 'Làm bài trình chiếu. Tệp có đuôi .pptx.',
    outlook: 'Gửi, nhận thư điện tử và xếp lịch hẹn.',
    illustrator: 'Vẽ hình vectơ, phóng to không bị vỡ.',
    photoshop: 'Chỉnh sửa ảnh chụp.',
    windows: 'Hệ điều hành của Microsoft cho máy tính.',
    macos: 'Hệ điều hành của Apple cho máy Mac.',
    linux: 'Hệ điều hành mã nguồn mở, ai cũng xem được mã.',
    ios: 'Hệ điều hành của Apple cho iPhone.',
    android: 'Hệ điều hành của Google, có trên điện thoại nhiều hãng.',
    chrome: 'Trình duyệt web của Google.',
    edge: 'Trình duyệt web của Microsoft, có sẵn trong Windows.',
    gmail: 'Dịch vụ thư điện tử của Google.',
    yahoo: 'Dịch vụ thư điện tử của Yahoo.',
    teams: 'Nhắn tin, họp và làm việc nhóm. Của Microsoft.',
    zoom: 'Họp trực tuyến có hình và tiếng.',
    meet: 'Họp trực tuyến của Google, mở ngay trong trình duyệt.',
    chatgpt: 'Trợ lý AI của OpenAI. Câu trả lời vẫn cần kiểm tra lại.',
    claude: 'Trợ lý AI của Anthropic. Câu trả lời vẫn cần kiểm tra lại.',
    copilot: 'Trợ lý AI của Microsoft. Câu trả lời vẫn cần kiểm tra lại.',
    gemini: 'Trợ lý AI của Google. Câu trả lời vẫn cần kiểm tra lại.',
    siri: 'Trợ lý giọng nói của Apple trên iPhone, iPad và Mac.'
  };

  var pickerEl, playEl, subtitleEl, boardEl, movesEl, matchesEl, timerEl, pileEl, factEl,
      overlayEl, overlayFanEl, overlayIconEl, overlayTitleEl, overlaySubEl;
  var state = { items: [], cards: [], flipped: [], matched: 0, moves: 0, lock: false, startTs: 0, timerId: null, catId: null };

  function sfx(name) { if (window.EduSFX) window.EduSFX.play(name); }

  var BEST_KEY = 'eduquiz_memory_best'; // { <catId>: { moves, seconds } } — kỷ lục ÍT lượt lật nhất mỗi chủ đề, tạo động lực chơi lại để phá kỷ lục.
  function loadBests() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); } catch (e) { return {}; }
  }
  /** So kỷ lục theo SỐ LƯỢT LẬT trước (thước đo chính của trí nhớ), thời gian chỉ để tham khảo. */
  function saveBestIfBetter(catId, moves, seconds) {
    var bests = loadBests();
    var prev = bests[catId];
    if (prev != null && prev.moves <= moves) return false;
    bests[catId] = { moves: moves, seconds: seconds };
    try { localStorage.setItem(BEST_KEY, JSON.stringify(bests)); } catch (e) { /* ignore */ }
    return true;
  }
  /** Xếp hạng sao dựa trên số lượt lật so với mức lý tưởng (đúng bằng số cặp — lật đâu trúng đó). */
  function starRating(moves, pairCount) {
    if (moves <= pairCount * 1.3) return 3;
    if (moves <= pairCount * 1.8) return 2;
    return 1;
  }
  /** Dựng HTML 3 sao, mỗi sao 1 <span> riêng để CSS pop-in LẦN LƯỢT (xem .mg-star trong memory-game.css). */
  function buildStarsHtml(filled) {
    var html = '';
    for (var i = 0; i < 3; i++) html += '<span class="mg-star' + (i < filled ? '' : ' is-empty') + '"><i class="fa-solid fa-star" aria-hidden="true"></i></span>';
    return html;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function buildDeck(items) {
    var deck = [];
    items.forEach(function (item) {
      deck.push({ item: item, key: item.id + '-a' });
      deck.push({ item: item, key: item.id + '-b' });
    });
    return shuffle(deck);
  }

  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function startTimer() {
    state.startTs = Date.now();
    clearInterval(state.timerId);
    state.timerId = setInterval(function () {
      timerEl.textContent = fmtTime(daQua());
    }, 1000);
  }
  function daQua() { return Math.floor((Date.now() - state.startTs) / 1000); }
  function stopTimer() { clearInterval(state.timerId); }

  /* ── Màn chọn: năm hộp bài trên bàn, mấy lá thò ra ngoài là ảnh thật trong bộ đó ── */
  function renderPicker() {
    pickerEl.innerHTML = '';
    var bests = loadBests();
    CATEGORIES.forEach(function (cat) {
      var best = bests[cat.id];
      var box = document.createElement('button');
      box.type = 'button';
      box.className = 'mg-hop';
      box.dataset.cat = cat.id;
      box.style.setProperty('--mau', cat.mau);
      box.innerHTML =
        '<span class="mg-hop-la" aria-hidden="true">' + cat.items.slice(0, 3).map(function (it) {
          return '<span><img src="' + it.img + '" alt=""></span>';
        }).join('') + '</span>' +
        '<span class="mg-hop-vo">' +
          '<b>' + cat.name + '</b>' +
          '<span>' + cat.items.length + ' cặp</span>' +
          '<i>' + (best ? 'Ít nhất ' + best.moves + ' lượt, ' + fmtTime(best.seconds) : 'Chưa chơi') + '</i>' +
        '</span>';
      box.addEventListener('click', function () { sfx('click'); startCategory(cat); });
      pickerEl.appendChild(box);
    });
  }

  function showPicker() {
    van++;
    stopTimer();
    renderPicker(); // kỷ lục vừa lập hiện ngay trên hộp
    playEl.hidden = true;
    pickerEl.hidden = false;
    subtitleEl.textContent = 'Chọn một hộp bài';
  }

  function startCategory(cat) {
    state.items = cat.items;
    state.catId = cat.id;
    pickerEl.hidden = true;
    playEl.hidden = false;
    playEl.style.setProperty('--mau', cat.mau);
    subtitleEl.textContent = cat.name;
    resetGame();
  }

  /* ── Bàn chơi ── */
  var van = 0; // số thứ tự ván: hẹn giờ của ván cũ thấy số khác thì bỏ, không đụng vào ván mới
  var giamDong = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function hen(ms, fn) { var v = van; setTimeout(function () { if (v === van) fn(); }, giamDong ? Math.min(ms, 350) : ms); }
  function chuyen(el, khung, opt) { return giamDong || !el.animate ? null : el.animate(khung, opt); }

  /** Chọn số cột sao cho lá bài to nhất mà cả bàn vẫn nằm trọn trong khung. */
  function xepCot(n, w, h, ke) {
    var tot = { cot: 1, rong: 0 };
    for (var c = 2; c <= n; c++) {
      var r = Math.ceil(n / c);
      var rong = Math.min((w - ke * (c - 1)) / c, (h - ke * (r - 1)) / r * 0.75, 168);
      if (rong > tot.rong + 0.5) tot = { cot: c, rong: rong };
    }
    return tot;
  }
  function doBan() {
    if (playEl.hidden || !state.cards.length) return;
    var kh = boardEl.parentNode, ke = kh.clientWidth < 520 ? 7 : 12;
    var x = xepCot(state.cards.length, kh.clientWidth, kh.clientHeight, ke);
    boardEl.style.setProperty('--cot', x.cot);
    boardEl.style.setProperty('--rong', Math.max(62, Math.floor(x.rong)) + 'px');
    boardEl.style.setProperty('--ke', ke + 'px');
  }

  function renderBoard() {
    boardEl.innerHTML = '';
    state.cards.forEach(function (card, idx) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'mg-card';
      el.dataset.index = idx;
      el.setAttribute('aria-label', 'Lá ' + (idx + 1) + ', đang úp');
      el.style.setProperty('--lech', ((Math.random() * 3 - 1.5).toFixed(2)) + 'deg'); // đặt tay nên không thẳng tắp
      el.innerHTML =
        '<span class="mg-card-inner">' +
          '<span class="mg-card-face mg-card-back"></span>' +
          '<span class="mg-card-face mg-card-front">' +
            '<img src="' + card.item.img + '" alt="" draggable="false">' +
            '<span>' + card.item.label + '</span>' +
          '</span>' +
        '</span>';
      el.addEventListener('click', function () { onCardClick(idx, el); });
      boardEl.appendChild(el);
    });
    doBan();
  }

  /** Chia bài: từng lá bay từ chồng bài ra chỗ của nó. Chia xong mới tính giờ. */
  function chiaBai() {
    var o = pileEl.getBoundingClientRect(), la = boardEl.children, nhip = Math.min(70, 1100 / la.length);
    state.lock = true;
    for (var i = 0; i < la.length; i++) {
      var r = la[i].getBoundingClientRect();
      chuyen(la[i], [
        { transform: 'translate(' + (o.left + o.width / 2 - r.left - r.width / 2) + 'px,' + (o.top + o.height / 2 - r.top - r.height / 2) + 'px) rotate(-40deg) scale(.6)', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 }
      ], { duration: 380, delay: i * nhip, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'backwards' });
      if (!giamDong && i % 3 === 0) hen(i * nhip, function () { sfx('flip'); });
    }
    hen(giamDong ? 0 : la.length * nhip + 380, function () { state.lock = false; startTimer(); });
  }

  function nhac(el) { // nhấc lá bài khỏi mặt bàn trong lúc lật
    chuyen(el, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-12px) scale(1.07)' }, { transform: 'translateY(0) scale(1)' }], { duration: 400, easing: 'ease-in-out' });
  }

  /** Cặp đúng: hai lá chập vào nhau rồi về chồng bài của em. */
  function thuBai(a, b) {
    var item = a.card.item, dich = pileEl.getBoundingClientRect(), xong = 0;
    var ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect();
    var gx = (ra.left + rb.left) / 2, gy = (ra.top + rb.top) / 2;
    function ve(el, r, nghieng) {
      var het = function () {
        el.classList.add('is-matched');
        if (++xong === 2) themLa(item);
      };
      el.style.zIndex = 5;
      var an = chuyen(el, [
        { transform: 'translate(0,0)' },
        { transform: 'translate(' + (gx - r.left + nghieng * 3) + 'px,' + (gy - r.top) + 'px) rotate(' + nghieng + 'deg) scale(1.08)', offset: 0.4 },
        { transform: 'translate(' + (gx - r.left + nghieng * 3) + 'px,' + (gy - r.top) + 'px) rotate(' + nghieng + 'deg) scale(1.08)', offset: 0.58 },
        { transform: 'translate(' + (dich.left + dich.width / 2 - r.left - r.width / 2) + 'px,' + (dich.top + dich.height / 2 - r.top - r.height / 2) + 'px) rotate(0) scale(' + (dich.width / r.width).toFixed(3) + ')' }
      ], { duration: 820, easing: 'cubic-bezier(.4,0,.3,1)' });
      var v = van;
      if (an) an.onfinish = function () { if (v === van) het(); }; else het();
    }
    ve(a.el, ra, -5); ve(b.el, rb, 5);
  }

  function themLa(item) {
    var la = document.createElement('span');
    la.className = 'mg-pile-la';
    la.style.transform = 'rotate(' + (Math.random() * 12 - 6).toFixed(1) + 'deg)';
    la.innerHTML = '<img src="' + item.img + '" alt="">';
    pileEl.appendChild(la);
  }

  function noiVe(item) { factEl.innerHTML = '<b>' + item.label + '</b>' + (FACTS[item.id] || ''); factEl.classList.remove('is-moi'); void factEl.offsetWidth; factEl.classList.add('is-moi'); }

  function onCardClick(idx, el) {
    if (state.lock) return;
    var card = state.cards[idx];
    if (el.classList.contains('is-flipped') || el.classList.contains('is-matched')) return;
    if (state.flipped.length >= 2) return;

    sfx('flip');
    nhac(el);
    el.classList.add('is-flipped');
    el.setAttribute('aria-label', 'Lá ' + (idx + 1) + ': ' + card.item.label);
    state.flipped.push({ idx: idx, el: el, card: card });
    if (state.flipped.length < 2) return;

    state.moves++;
    movesEl.textContent = state.moves;
    state.lock = true;
    var a = state.flipped[0], b = state.flipped[1];
    if (a.card.item.id === b.card.item.id) {
      hen(430, function () { // chờ lá thứ hai lật xong mới báo
        sfx('match');
        state.matched++;
        matchesEl.textContent = state.matched + '/' + state.items.length;
        if (window.EduMiniArena) EduMiniArena.live(state.matched / state.items.length);
        noiVe(a.card.item);
        a.el.disabled = b.el.disabled = true;
        thuBai(a, b);
        state.flipped = [];
        state.lock = false;
        if (state.matched === state.items.length) { state.lock = true; stopTimer(); var sec = daQua(); hen(1500, function () { onWin(sec); }); }
      });
    } else {
      hen(430, function () { sfx('wrong'); a.el.classList.add('is-mismatch'); b.el.classList.add('is-mismatch'); });
      hen(1150, function () { // đủ lâu để em kịp nhớ hai lá
        [a, b].forEach(function (x) {
          x.el.classList.remove('is-flipped', 'is-mismatch');
          x.el.setAttribute('aria-label', 'Lá ' + (x.idx + 1) + ', đang úp');
          nhac(x.el);
        });
        state.flipped = [];
        state.lock = false;
      });
    }
  }

  function onWin(sec) {
    var stars = starRating(state.moves, state.items.length);
    var isNewBest = saveBestIfBetter(state.catId, state.moves, sec);
    sfx(isNewBest ? 'win' : 'match');
    overlayIconEl.innerHTML = buildStarsHtml(stars);
    overlayFanEl.innerHTML = state.items.map(function (it, i) {
      var g = i - (state.items.length - 1) / 2;
      return '<span style="--g:' + (g * Math.min(9, 60 / state.items.length)).toFixed(1) + 'deg;--t:' + i * 45 + 'ms"><img src="' + it.img + '" alt=""></span>';
    }).join('');
    overlayTitleEl.textContent = isNewBest ? 'Kỷ lục mới của máy này' : 'Gom đủ bộ bài';
    overlaySubEl.textContent = state.items.length + ' cặp, ' + state.moves + ' lượt lật, ' + fmtTime(sec) + '.';
    overlayEl.classList.add('show');
    document.getElementById('mgOverlayRestartBtn').focus({ preventScroll: true });
    recordSession(stars, sec);
  }

  /** Cộng XP/nhiệm vụ ngày qua js/gamification.js (chỉ lưu trên máy) — cùng
   *  pattern các mini-game khác. XP theo số sao: 1★ = 25, 2★ = 35, 3★ = 45. */
  function recordSession(stars, sec) {
    try {
      if (typeof EduGamification === 'undefined' || !EduGamification.recordGameSession) return;
      var student = null;
      try { student = JSON.parse(localStorage.getItem('eduquiz_current_student') || 'null'); }
      catch (e) { student = null; }
      student = student || {};
      EduGamification.recordGameSession('memory-game', {
        xp: 15 + stars * 10,
        score: stars,
        scoreType: 'stars',
        topic: state.catId || null,
        durationSec: sec,
        arena: { stars: stars, pairs: state.items.length, matched: state.matched, moves: state.moves }, // Đấu trường (js/arena/arena-mini-core.js)
        studentName: student.name || '',
        studentClass: student.class || '',
        studentSchool: student.school || '',
      });
    } catch (e) { /* XP là phụ — không làm hỏng màn kết quả */ }
  }

  function resetGame() {
    van++;
    stopTimer();
    state.cards = buildDeck(state.items);
    state.flipped = [];
    state.matched = 0;
    state.moves = 0;
    state.lock = false;
    movesEl.textContent = '0';
    matchesEl.textContent = '0/' + state.items.length;
    timerEl.textContent = '00:00';
    overlayEl.classList.remove('show');
    pileEl.innerHTML = '';
    factEl.textContent = 'Lật hai lá giống nhau thì được giữ cả cặp.';
    renderBoard();
    chiaBai();
  }

  function init() {
    pickerEl = document.getElementById('mgPicker');
    playEl = document.getElementById('mgPlay');
    subtitleEl = document.getElementById('mgSubtitle');
    boardEl = document.getElementById('mgBoard');
    movesEl = document.getElementById('mgMoves');
    matchesEl = document.getElementById('mgMatches');
    timerEl = document.getElementById('mgTimer');
    pileEl = document.getElementById('mgPile');
    factEl = document.getElementById('mgFact');
    overlayFanEl = document.getElementById('mgOverlayFan');
    overlayEl = document.getElementById('mgOverlay');
    overlayIconEl = document.getElementById('mgOverlayIcon');
    overlayTitleEl = document.getElementById('mgOverlayTitle');
    overlaySubEl = document.getElementById('mgOverlaySub');
    if (!pickerEl) return;

    document.getElementById('mgRestartBtn').addEventListener('click', resetGame);
    document.getElementById('mgOverlayRestartBtn').addEventListener('click', resetGame);
    document.getElementById('mgPickerBtn').addEventListener('click', showPicker);
    document.getElementById('mgOverlayPickerBtn').addEventListener('click', showPicker);

    window.addEventListener('resize', doBan);
    showPicker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
