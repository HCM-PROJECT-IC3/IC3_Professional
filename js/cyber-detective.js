/* ════════════════════════════════════════════════════════════
   js/cyber-detective.js: trò Thám Tử Mạng. Bàn điều tra có tủ hồ sơ, bảng ghim và sáu ảnh nghi phạm.
   Em lật từng vật chứng (email, trang web, mật khẩu, thiết bị, mạng, tệp) rồi kết luận nguyên nhân.

   6 nguyên nhân dùng đúng 6 trong 12 id tác nhân ở ZOMBIE_TYPES (js/pz-defense.js) và hình trong
   img/malware/*.svg. Cách phòng thủ lấy từ EduGameEngine.QuestionTopicMap.getWeaknessForEnemy().
   Nội dung riêng của trò: CASES bên dưới.
   ════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  // Nhãn hiển thị cho 6 nguyên nhân — CHỈ phục vụ UI (tên đầy đủ +
  // icon), không phải bản sao của ZOMBIE_TYPES (không có hp/dmg/
  // mechanic ở đây, những field đó chỉ Cyber Defense cần).
  var CAUSE_LABELS = {
    phishing: { name: 'Phishing',   desc: 'Lừa đảo qua thư và trang giả', img: 'img/malware/phishing.svg' },
    ransom:   { name: 'Ransomware', desc: 'Khoá tệp để đòi tiền chuộc',   img: 'img/malware/ransom.svg' },
    trojan:   { name: 'Trojan',     desc: 'Giả làm phần mềm vô hại',      img: 'img/malware/trojan.svg' },
    worm:     { name: 'Worm',       desc: 'Tự lây qua mạng và USB',       img: 'img/malware/worm.svg' },
    spyware:  { name: 'Spyware',    desc: 'Theo dõi, lấy cắp thông tin',  img: 'img/malware/spyware.svg' },
    ddos:     { name: 'DDoS',       desc: 'Làm ngập lụt máy chủ',         img: 'img/malware/ddos.svg' },
  };

  var CATEGORIES = [
    { id: 'email',    label: 'Email',      icon: 'fa-envelope' },
    { id: 'website',  label: 'Website',    icon: 'fa-globe' },
    { id: 'password', label: 'Mật khẩu',   icon: 'fa-key' },
    { id: 'device',   label: 'Thiết bị',   icon: 'fa-laptop' },
    { id: 'network',  label: 'Mạng',       icon: 'fa-wifi' },
    { id: 'files',    label: 'Tệp tin',    icon: 'fa-folder' },
  ];

  // 6 tình huống — nội dung dựa trên kịch bản mất an toàn thông tin
  // có thật trong đời sống số học sinh THCS. Mỗi category có 1-2 dòng
  // manh mối; `key: true` = manh mối THẬT SỰ chỉ ra nguyên nhân đúng,
  // còn lại là thông tin trung lập/gây nhiễu (không sai, chỉ không
  // liên quan) — đúng tinh thần "điều tra", không phải "đoán mò".
  var CASES = [
    {
      id: 'case-phishing-1',
      title: 'Tài khoản email bị đăng nhập từ thiết bị lạ',
      intro: 'Em nhận được thông báo: tài khoản email của em vừa được đăng nhập từ một thiết bị em không hề dùng. Kẻ lạ vào được bằng cách nào?',
      correctCause: 'phishing',
      clues: {
        email:    { text: '3 ngày trước, em nhận một email "khẩn cấp" từ "IC3 Support" yêu cầu đăng nhập lại ngay qua một đường link để "xác minh tài khoản".', key: true },
        website:  { text: 'Đường link trong email dẫn tới một trang đăng nhập trông giống hệt trang thật, nhưng tên miền lạ, sai chính tả một chữ cái.', key: true },
        password: { text: 'Mật khẩu tài khoản khá mạnh, có đủ chữ hoa/thường/số.' },
        device:   { text: 'Thiết bị đăng nhập lạ là một điện thoại, ở một vị trí địa lý khác xa nơi em sống.' },
        network:  { text: 'Mạng Wi-Fi đang dùng không có dấu hiệu bất thường.' },
        files:    { text: 'Không có tệp lạ nào được tải xuống gần đây.' },
      },
    },
    {
      id: 'case-ransom-1',
      title: 'Toàn bộ tệp trong máy bị khoá, xuất hiện thông báo đòi tiền chuộc',
      intro: 'Sáng nay mở máy lên, em thấy toàn bộ tệp quan trọng đã đổi đuôi lạ và không mở được nữa, kèm một thông báo yêu cầu trả tiền để lấy lại dữ liệu.',
      correctCause: 'ransom',
      clues: {
        files:    { text: 'Toàn bộ tệp .docx/.xlsx/.jpg đã bị đổi thành đuôi lạ (.locked), không mở được nữa; có một tệp "HUONG_DAN_TRA_TIEN.txt" xuất hiện ở mọi thư mục.', key: true },
        email:    { text: '2 ngày trước, có mở một tệp đính kèm "Bang_diem_hoc_ky.zip" gửi từ một địa chỉ lạ.', key: true },
        website:  { text: 'Không phát hiện trang web đáng ngờ nào được truy cập gần đây.' },
        password: { text: 'Không có dấu hiệu tài khoản bị đăng nhập trái phép.' },
        device:   { text: 'Máy chạy chậm bất thường ngay trước khi sự việc xảy ra.' },
        network:  { text: 'Ổ cứng ngoài dùng để sao lưu không được cắm vào máy suốt 2 tuần qua.' },
      },
    },
    {
      id: 'case-trojan-1',
      title: 'Máy tính chạy chậm bất thường, quạt tản nhiệt kêu to liên tục',
      intro: 'Máy tính của em tự nhiên chạy rất chậm, quạt kêu to liên tục dù em không mở ứng dụng nặng nào.',
      correctCause: 'trojan',
      clues: {
        files:    { text: 'Gần đây có cài một phần mềm "crack" tải từ một trang chia sẻ không rõ nguồn gốc để xem phim miễn phí.', key: true },
        device:   { text: 'Trình quản lý tác vụ cho thấy một tiến trình lạ dùng rất nhiều CPU dù không có ứng dụng nào đang mở.', key: true },
        website:  { text: 'Trang tải phần mềm crack đó yêu cầu tắt tạm thời phần mềm diệt virus trước khi cài đặt.' },
        network:  { text: 'Có lưu lượng mạng đi ra ngoài liên tục dù không mở trình duyệt nào.' },
        email:    { text: 'Không có email đáng ngờ nào gần đây.' },
        password: { text: 'Không có dấu hiệu liên quan tới mật khẩu.' },
      },
    },
    {
      id: 'case-worm-1',
      title: 'Nhiều máy trong phòng máy đồng loạt bất thường chỉ sau một đêm',
      intro: 'Sáng hôm sau, gần 10 máy trong phòng máy tính của trường cùng có dấu hiệu bất thường, dù tối qua không ai mở tệp gì.',
      correctCause: 'worm',
      clues: {
        network:  { text: 'Tất cả máy trong phòng dùng chung một mạng LAN nội bộ, không có tường lửa phân vùng giữa các máy với nhau.', key: true },
        device:   { text: 'Một máy trong phòng có cắm một USB lạ mượn từ lớp khác vào buổi chiều hôm trước.', key: true },
        files:    { text: 'Không phát hiện tệp đính kèm email nào được mở trên các máy này.' },
        email:    { text: 'Không có email đáng ngờ liên quan.' },
        website:  { text: 'Không có trang web đáng ngờ nào được ghi nhận truy cập.' },
        password: { text: 'Không có dấu hiệu liên quan tới mật khẩu.' },
      },
    },
    {
      id: 'case-spyware-1',
      title: 'Có người biết chính xác mật khẩu dù em chưa từng chia sẻ',
      intro: 'Em phát hiện tài khoản của mình bị người khác đăng nhập, dù chưa từng nói mật khẩu cho ai.',
      correctCause: 'spyware',
      clues: {
        device:   { text: 'Gần đây có dùng một máy tính công cộng ở quán net để in bài tập, và quên đăng xuất tài khoản sau khi dùng.', key: true },
        files:    { text: 'Máy tính ở quán net đó có cài sẵn một phần mềm "theo dõi bàn phím" để chủ quán quản lý giờ chơi, không phải do em cài.', key: true },
        password: { text: 'Mật khẩu tài khoản khá phức tạp, không dễ đoán.' },
        email:    { text: 'Không có email đáng ngờ nào gần đây.' },
        website:  { text: 'Không có trang web lạ nào được truy cập trên thiết bị cá nhân.' },
        network:  { text: 'Mạng ở nhà không có dấu hiệu bất thường.' },
      },
    },
    {
      id: 'case-ddos-1',
      title: 'Website của trường bị sập đúng giờ cao điểm nộp bài',
      intro: 'Đúng lúc cả trường cùng vào nộp bài online, website trường bất ngờ sập, không ai truy cập được.',
      correctCause: 'ddos',
      clues: {
        network:  { text: 'Lượng truy cập vào server tăng đột biến gấp hàng trăm lần bình thường, đến từ rất nhiều địa chỉ khác nhau cùng lúc.', key: true },
        website:  { text: 'Trang web không hề bị thay đổi nội dung hay giao diện, chỉ là không phản hồi được.', key: true },
        device:   { text: 'Máy chủ của trường vẫn bật bình thường, không có dấu hiệu bị xâm nhập trực tiếp.' },
        files:    { text: 'Không có tệp nào trên server bị thay đổi.' },
        email:    { text: 'Không có email đáng ngờ liên quan tới sự việc.' },
        password: { text: 'Không có dấu hiệu liên quan tới mật khẩu tài khoản quản trị.' },
      },
    },
  ];

  var state = {
    currentCase: null,
    revealed: {}, // { categoryId: true }
    selectedCause: null,
    submitted: false,
    sessionStartedAtMs: 0,
  };

  var el = {};
  function qs(id) { return document.getElementById(id); }

  function cacheEls() {
    el.caseTitle = qs('cdCaseTitle');
    el.revealedCount = qs('cdRevealedCount');
    el.restartBtn = qs('cdRestartBtn');
    el.intro = qs('cdIntro');
    el.board = qs('cdBoard');
    el.ban = qs('cdBan');
    el.day = qs('cdDay');
    el.causeGrid = qs('cdCauseGrid');
    el.submitBtn = qs('cdSubmitBtn');
    el.caseOverlay = qs('cdCaseOverlay');
    el.caseList = qs('cdCaseList');
    el.resultOverlay = qs('cdResultOverlay');
    el.resultIcon = qs('cdResultIcon');
    el.resultTitle = qs('cdResultTitle');
    el.resultDesc = qs('cdResultDesc');
    el.nextCaseBtn = qs('cdNextCaseBtn');
  }

  var giamDong = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var daPha = {}; // hồ sơ đã giải đúng trong lần mở trang này
  var LECH = [-1.6, 1.1, -0.7, 1.4, -1.2, 0.8]; // độ nghiêng từng vật chứng: ghim tay nên không thẳng hàng

  /* ── Tủ hồ sơ ── */
  function buildCaseOverlay() {
    el.caseList.innerHTML = '';
    CASES.forEach(function (c, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cd-case-btn';
      btn.innerHTML = '<span class="cd-case-giay" aria-hidden="true"></span><span class="cd-case-bia"><b>Hồ sơ ' + (i + 1) + '</b><span></span></span>';
      btn.querySelector('.cd-case-bia span').textContent = c.title;
      if (daPha[c.id]) btn.lastChild.insertAdjacentHTML('beforeend', '<em class="cd-dau">Đã phá</em>');
      btn.addEventListener('click', function () { if (window.EduSFX) EduSFX.play('flip'); startCase(c); });
      el.caseList.appendChild(btn);
    });
  }

  function startCase(caseDef) {
    state.currentCase = caseDef;
    state.revealed = {};
    state.selectedCause = null;
    state.submitted = false;
    state.sessionStartedAtMs = Date.now();
    if (window.EduMiniArena) EduMiniArena.live(0); // Đấu trường: bắt đầu tính thưởng tốc độ

    el.caseOverlay.hidden = true;
    el.resultOverlay.hidden = true;
    el.caseTitle.textContent = caseDef.title;
    el.intro.textContent = caseDef.intro;
    el.day.innerHTML = '';

    buildBoard();
    buildCauseGrid();
    updateRevealedCount();
    updateSubmitEnabled();
  }

  /* ── Bảng ghim ── */
  function buildBoard() {
    el.board.innerHTML = '';
    CATEGORIES.forEach(function (cat, i) {
      var clue = state.currentCase.clues[cat.id];
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'cd-clue-card';
      card.dataset.cat = cat.id;
      card.style.setProperty('--lech', LECH[i] + 'deg');
      card.style.setProperty('--tre', i * 70 + 'ms');
      card.innerHTML =
        '<span class="cd-ghim" aria-hidden="true"></span>' +
        '<span class="cd-clue-head"><span class="cd-clue-icon"><i class="fa-solid ' + cat.icon + '" aria-hidden="true"></i></span>' + cat.label + '</span>' +
        '<span class="cd-clue-hint">Mở phong bì</span>';
      card.addEventListener('click', function () { revealClue(cat, clue, card); });
      el.board.appendChild(card);
    });
  }

  // Phần đầu của vật chứng vẽ như nơi tìm ra nó. Chỉ là khung, không thêm thông tin về vụ án.
  var KHUNG = {
    email: '<span class="vc-dong"><u>Từ</u><s></s><u>Chủ đề</u><s class="dai"></s></span>',
    website: '<span class="vc-web"><em></em><em></em><em></em><s></s></span>',
    password: '<span class="vc-mk"><u>Mật khẩu</u><s>••••••••</s></span>',
    device: '<span class="vc-may"><em></em><s></s></span>',
    network: '<span class="vc-mang"><svg viewBox="0 0 120 22" preserveAspectRatio="none"><polyline points="0,16 12,14 20,17 30,9 40,15 52,12 62,16 72,7 84,14 96,11 106,16 120,12"/></svg></span>',
    files: '<span class="vc-tep"><em></em><em></em><em></em></span>',
  };

  function revealClue(cat, clue, card) {
    if (state.revealed[cat.id] || state.submitted) return; // đã mở rồi, không tính thêm lượt
    state.revealed[cat.id] = true;
    if (window.EduSFX) EduSFX.play('flip');
    function doi() {
      card.classList.add('is-open');
      if (clue.key) card.classList.add('has-key');
      card.querySelector('.cd-clue-hint').remove();
      card.insertAdjacentHTML('beforeend', '<span class="cd-vc" aria-hidden="true">' + KHUNG[cat.id] + '</span>');
      var body = document.createElement('span');
      body.className = 'cd-clue-body';
      body.textContent = clue.text;
      card.appendChild(body);
      if (clue.key) {
        var tag = document.createElement('span');
        tag.className = 'cd-clue-key-tag';
        tag.textContent = 'Quan trọng';
        card.appendChild(tag);
      }
    }
    if (giamDong || !card.animate) doi();
    else { // quay nửa vòng: lúc cạnh giấy hướng về mắt thì đổi mặt
      var ng = 'rotate(' + card.style.getPropertyValue('--lech') + ') perspective(700px) ';
      card.animate([{ transform: ng + 'rotateY(0deg)' }, { transform: ng + 'rotateY(90deg)' }], { duration: 150, easing: 'ease-in' }).onfinish = function () {
        doi();
        card.animate([{ transform: ng + 'rotateY(-90deg)' }, { transform: ng + 'rotateY(0deg)' }], { duration: 200, easing: 'ease-out' });
      };
    }
    updateRevealedCount();
  }

  /* ── Sợi dây đỏ: chỉ kéo lúc kết luận (lúc còn đọc mà có dây thì che chữ) ── */
  function veDay() {
    var goc = el.ban.getBoundingClientRect();
    function diem(x) { // tâm đinh ghim; dùng vị trí bố cục nên không lệch khi thẻ đang quay
      var l = x.offsetWidth / 2, t = 0;
      for (var n = x; n && n !== el.ban; n = n.offsetParent) { l += n.offsetLeft + (n === x ? 0 : n.clientLeft); t += n.offsetTop + (n === x ? 0 : n.clientTop); }
      return [l, t + 2];
    }
    var ghim = [].map.call(el.board.querySelectorAll('.cd-clue-card.has-key'), diem);
    ghim.push(diem(el.causeGrid.querySelector('.cd-cause-btn.is-selected')));
    el.day.setAttribute('viewBox', '0 0 ' + goc.width + ' ' + goc.height);
    var dangCo = !!el.day.firstChild, duong = []; // đổi cỡ màn hình thì vẽ lại, không kéo lại
    for (var i = 1; i < ghim.length; i++) {
      var a = ghim[i - 1], b = ghim[i], vong = 10 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.05; // dây hơi chùng
      duong.push('M' + a[0] + ' ' + a[1] + ' Q' + (a[0] + b[0]) / 2 + ' ' + ((a[1] + b[1]) / 2 + vong) + ' ' + b[0] + ' ' + b[1]);
    }
    el.day.innerHTML = duong.map(function (d, k) { return '<path d="' + d + '" pathLength="1"' + (dangCo ? '' : ' class="is-moi" style="animation-delay:' + k * 300 + 'ms"') + '/>'; }).join('');
  }

  function updateRevealedCount() {
    el.revealedCount.textContent = Object.keys(state.revealed).length + '/6';
  }

  function buildCauseGrid() {
    el.causeGrid.innerHTML = '';
    Object.keys(CAUSE_LABELS).forEach(function (causeId) {
      var info = CAUSE_LABELS[causeId];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cd-cause-btn';
      btn.dataset.cause = causeId;
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = '<span class="cd-ghim" aria-hidden="true"></span><img class="cd-cause-icon" src="' + info.img + '" alt=""><b>' + info.name + '</b><span class="cd-cause-mo">' + info.desc + '</span>';
      btn.addEventListener('click', function () { selectCause(causeId, btn); });
      el.causeGrid.appendChild(btn);
    });
  }

  function selectCause(causeId, btnEl) {
    if (state.submitted) return;
    state.selectedCause = causeId;
    el.causeGrid.querySelectorAll('.cd-cause-btn').forEach(function (b) {
      b.classList.toggle('is-selected', b === btnEl);
      b.setAttribute('aria-pressed', String(b === btnEl));
    });
    if (window.EduSFX) EduSFX.play('click');
    updateSubmitEnabled();
  }

  function updateSubmitEnabled() {
    el.submitBtn.disabled = !state.selectedCause || state.submitted;
  }

  function submitConclusion() {
    if (!state.selectedCause || state.submitted) return;
    state.submitted = true;
    var isCorrect = state.selectedCause === state.currentCase.correctCause;
    var revealedCount = Object.keys(state.revealed).length;

    // Điểm: đúng = 60 nền + thưởng hiệu quả (điều tra càng ít hướng mà
    // vẫn đúng thì càng nhiều điểm, tối đa +40 khi chỉ mở đúng 2 hướng
    // — vừa đủ để thấy cả 2 manh mối chính của mọi tình huống trong bộ
    // CASES). Sai = 0 điểm bất kể điều tra bao nhiêu.
    var scorePct = 0;
    if (isCorrect) {
      var efficiencyBonus = Math.max(0, 40 - (revealedCount - 2) * 8);
      scorePct = Math.min(100, 60 + efficiencyBonus);
    }

    var weakness = (window.EduGameEngine && window.EduGameEngine.QuestionTopicMap)
      ? window.EduGameEngine.QuestionTopicMap.getWeaknessForEnemy(state.currentCase.correctCause)
      : null;
    var that = CAUSE_LABELS[state.currentCase.correctCause];

    // Dây đỏ chạy tới nghi phạm em chọn, con dấu đóng xuống, rồi mới tới biên bản
    updateSubmitEnabled();
    veDay();
    var nghi = el.causeGrid.querySelector('.cd-cause-btn.is-selected');
    var dau = document.createElement('span');
    dau.className = 'cd-dau' + (isCorrect ? '' : ' is-sai');
    dau.textContent = isCorrect ? 'Đúng' : 'Không phải';
    nghi.appendChild(dau);
    if (!isCorrect) el.causeGrid.querySelector('[data-cause="' + state.currentCase.correctCause + '"]').classList.add('is-that');
    if (isCorrect) daPha[state.currentCase.id] = true;
    var giay = Math.max(0, Math.round((Date.now() - state.sessionStartedAtMs) / 1000));
    el.restartBtn.disabled = true; // hơn một giây chờ dây và dấu, chưa cho đổi vụ
    setTimeout(function () { if (window.EduSFX) EduSFX.play(isCorrect ? 'win' : 'wrong'); }, giamDong ? 0 : 900);

    el.resultIcon.innerHTML = '<img src="' + that.img + '" alt="">';
    el.resultTitle.textContent = isCorrect ? 'Phá án' : 'Chưa bắt đúng';
    el.resultDesc.innerHTML = '';
    [['Thủ phạm', that.name + '. ' + that.desc + '.'],
      ['Vật chứng', 'Đã mở ' + revealedCount + '/6.'],
      weakness && ['Phòng thủ', weakness.replace(/\s*—\s*/g, ', ')],
      isCorrect && ['Điểm', String(scorePct)]].forEach(function (d) {
      if (!d) return;
      var dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = d[0]; dd.textContent = d[1]; el.resultDesc.append(dt, dd);
    });
    setTimeout(function () {
      el.restartBtn.disabled = false;
      el.resultOverlay.hidden = false;
      el.nextCaseBtn.focus({ preventScroll: true });
      recordSessionIfPossible(isCorrect, scorePct, giay); // thẻ XP hiện cùng biên bản, không che con dấu
    }, giamDong ? 300 : 1800);
  }

  /**
   * Ghi 1 lượt chơi vào js/gamification.js §
   * recordGameSession — cùng pattern battle-quiz.js/pz-defense.js. Im
   * lặng bỏ qua nếu thiếu EduGamification hoặc chưa chọn học sinh nào.
   */
  function recordSessionIfPossible(isCorrect, scorePct, giay) {
    try {
      if (typeof EduGamification === 'undefined' || !EduGamification.recordGameSession) return;
      var student = null;
      try { student = JSON.parse(localStorage.getItem('eduquiz_current_student') || 'null'); }
      catch (e) { student = null; }
      student = student || {}; // XP chỉ lưu trên máy (js/gamification.js) — chưa chọn học sinh ở lobby vẫn được cộng

      EduGamification.recordGameSession('cyber-detective', {
        score: scorePct,
        scoreType: 'percent',
        accuracy: isCorrect ? 100 : 0,
        correctAnswers: isCorrect ? 1 : 0,
        wrongAnswers: isCorrect ? 0 : 1,
        topic: '7. An toàn và bảo mật',
        arena: { ok: !!isCorrect, revealed: Object.keys(state.revealed).length }, // Đấu trường (js/arena/arena-mini-core.js)
        difficulty: null,
        durationSec: giay,
        studentName: student.name || '',
        studentClass: student.class || '',
        studentSchool: student.school || '',
      });
    } catch (e) { /* ghi XP là phụ — không được làm hỏng màn kết quả */ }
  }

  function init() {
    cacheEls();
    buildCaseOverlay();
    el.submitBtn.addEventListener('click', submitConclusion);
    function veTu() { // về tủ hồ sơ
      state.currentCase = null;
      buildCaseOverlay();
      el.resultOverlay.hidden = true;
      el.caseOverlay.hidden = false;
    }
    el.restartBtn.addEventListener('click', veTu);
    el.nextCaseBtn.addEventListener('click', veTu);
    window.addEventListener('resize', function () { if (state.submitted && state.currentCase) veDay(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
