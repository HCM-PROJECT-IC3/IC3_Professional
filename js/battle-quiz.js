/* ════════════════════════════════════════════════════════════
   js/battle-quiz.js — trò Đấu Boss (Player vs AI).

   Cơ chế:
   - Mỗi câu hỏi type "single" (đọc thật từ ngân hàng câu hỏi tĩnh
     data/ic3/minitests, KHÔNG bịa câu hỏi mới) có 1 mốc thời gian trả lời (bqCONFIG.timePerQuestionSec).
   - Trả lời ĐÚNG → tấn công AI. Combo càng cao, sát thương càng lớn:
       combo 1-2  → Tấn công thường   (10 dmg)
       combo 3-4  → Combo Attack      (16 dmg)
       combo 5-9  → Critical          (26 dmg)
       combo 10+  → Ultimate          (45 dmg)
   - Trả lời SAI hoặc hết giờ → mất combo, AI phản công (12 dmg cố định).
   - Ai về 0 HP trước thua; hết câu hỏi mà chưa ai về 0 → so HP còn lại.

   KHÔNG tạo Question Engine mới và KHÔNG gọi Firebase: đọc đúng các file
   data/ic3/minitests-manifest.json + data/ic3/minitests/*.json mà
   js/quiz-engine.js / mario-flappy.js đang dùng (file tĩnh trên GitHub
   Pages — 0 lượt đọc Firestore, trình duyệt tự cache).
   ════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CONFIG = {
    startHp: 100,
    maxQuestionsPerMatch: 15,
    dmg: { normal: 10, combo: 16, critical: 26, ultimate: 45 },
    comboTier: function (combo) {
      if (combo >= 10) return { label: 'Chuỗi 10: đòn tối đa', dmg: CONFIG.dmg.ultimate, sfx: 'critical' };
      if (combo >= 5) return { label: 'Chuỗi 5: đòn mạnh', dmg: CONFIG.dmg.critical, sfx: 'critical' };
      if (combo >= 3) return { label: 'Chuỗi 3: đòn kép', dmg: CONFIG.dmg.combo, sfx: 'combo' };
      return { label: 'Trúng', dmg: CONFIG.dmg.normal, sfx: 'correct' };
    },
  };

  // ── Dãy đối thủ (boss ladder) — dùng lại đúng bộ ảnh "zombie mối đe doạ
  // mạng" tự vẽ (img/malware/, scripts/build-malware-art.mjs), xếp theo mức độ nguy
  // hiểm tăng dần để vừa tạo cảm giác "lên hạng" khi thắng liên tiếp, vừa
  // ôn lại đúng các khái niệm An toàn & bảo mật (chủ đề 7 IC3). Thắng 1
  // trận → tiến 1 bậc (lưu localStorage, KHÔNG lùi hạng khi thua) — đây là
  // động lực "chơi lại để lên hạng tiếp" thay vì luôn gặp lại đúng 1 đối
  // thủ y hệt mọi ván như bản cũ.
  var ENEMIES = [
    { id: 'adware',       name: 'Adware: Quảng cáo độc hại',   img: 'img/malware/adware.svg',       hp: 70,  counterDmg: 8,  timePerQ: 15 },
    { id: 'spyware',      name: 'Spyware: Phần mềm gián điệp', img: 'img/malware/spyware.svg',      hp: 85,  counterDmg: 9,  timePerQ: 14 },
    { id: 'virus',        name: 'Virus máy tính',                img: 'img/malware/virus.svg',        hp: 100, counterDmg: 10, timePerQ: 14 },
    { id: 'worm',         name: 'Worm: Sâu máy tính',           img: 'img/malware/worm.svg',         hp: 112, counterDmg: 11, timePerQ: 13 },
    { id: 'trojan',       name: 'Trojan: Ngựa thành Troy',      img: 'img/malware/trojan.svg',       hp: 124, counterDmg: 12, timePerQ: 13 },
    { id: 'phishing',     name: 'Phishing: Lừa đảo trực tuyến', img: 'img/malware/phishing.svg',     hp: 136, counterDmg: 13, timePerQ: 12 },
    { id: 'sqlinjection', name: 'SQL Injection',                 img: 'img/malware/sqlinjection.svg', hp: 148, counterDmg: 14, timePerQ: 12 },
    { id: 'rootkit',      name: 'Rootkit',                       img: 'img/malware/rootkit.svg',      hp: 160, counterDmg: 15, timePerQ: 11 },
    { id: 'logicbomb',    name: 'Logic Bomb: Bom logic',        img: 'img/malware/logicbomb.svg',    hp: 172, counterDmg: 16, timePerQ: 11 },
    { id: 'ransomware',   name: 'Ransomware: Tống tiền dữ liệu',img: 'img/malware/ransom.svg',       hp: 188, counterDmg: 18, timePerQ: 10 },
    { id: 'botnet',       name: 'Botnet',                        img: 'img/malware/botnet.svg',       hp: 205, counterDmg: 20, timePerQ: 10 },
    { id: 'ddos',         name: 'DDoS: Trùm cuối',              img: 'img/malware/ddos.svg',         hp: 230, counterDmg: 24, timePerQ: 9  },
  ];
  var PROGRESS_KEY = 'eduquiz_battlequiz_progress'; // { enemyIndex: number, wins: number }

  function sfx(name) { if (window.EduSFX) window.EduSFX.play(name); }

  function loadProgress() {
    try {
      var p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
      return { enemyIndex: p.enemyIndex || 0, wins: p.wins || 0 };
    } catch (e) { return { enemyIndex: 0, wins: 0 }; }
  }
  function saveProgress(p) {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
  }
  function currentEnemy() {
    var p = loadProgress();
    return ENEMIES[Math.min(p.enemyIndex, ENEMIES.length - 1)];
  }
  function isLastEnemy(enemy) {
    return ENEMIES.indexOf(enemy) === ENEMIES.length - 1;
  }
  function advanceProgressAfterWin() {
    var p = loadProgress();
    if (p.enemyIndex < ENEMIES.length - 1) p.enemyIndex += 1;
    p.wins += 1;
    saveProgress(p);
  }

  // ── State ──
  var tran = 0; // số thứ tự trận: hẹn giờ và lượt tải của trận cũ thấy số khác thì bỏ
  var state = {
    playerHp: CONFIG.startHp,
    enemy: null,
    enemyHp: CONFIG.startHp,
    score: 0,
    xp: 0,
    combo: 0,
    maxCombo: 0, // (bugfix qua test) theo dõi riêng combo CAO NHẤT — không dùng state.combo lúc kết thúc vì nó thường về 0 khi thua ở câu cuối
    correctCount: 0,
    wrongCount: 0,
    questions: [],
    qIndex: 0,
    topic: null, // null = tổng hợp ngẫu nhiên
    timerHandle: null,
    timeLeftMs: 0,
    over: false,
    sessionStartedAtMs: 0,
  };

  // ── DOM refs (gán trong init()) ──
  var el = {};

  function qs(id) { return document.getElementById(id); }

  function cacheEls() {
    el.score = qs('bqScore');
    el.combo = qs('bqCombo');
    el.xp = qs('bqXp');
    el.restartBtn = qs('bqRestartBtn');
    el.playerHpFill = qs('bqPlayerHpFill');
    el.playerHpText = qs('bqPlayerHpText');
    el.enemyHpFill = qs('bqEnemyHpFill');
    el.enemyHpText = qs('bqEnemyHpText');
    el.enemyHpMax = qs('bqEnemyHpMax');
    el.enemyName = qs('bqEnemyName');
    el.enemyImg = qs('bqEnemyImg');
    el.enemyPreview = qs('bqEnemyPreview');
    el.day = qs('bqDay');
    el.playerAvatar = document.querySelector('.bq-fighter-player .bq-fighter-avatar');
    el.enemyAvatar = document.querySelector('.bq-fighter-enemy .bq-fighter-avatar');
    el.floaterLayer = qs('bqFloaterLayer');
    el.timerFill = qs('bqTimerFill');
    el.questionText = qs('bqQuestionText');
    el.options = qs('bqOptions');
    el.topicOverlay = qs('bqTopicOverlay');
    el.topicGrid = qs('bqTopicGrid');
    el.resultOverlay = qs('bqResultOverlay');
    el.resultIcon = qs('bqResultIcon');
    el.resultTitle = qs('bqResultTitle');
    el.resultStats = qs('bqResultStats');
    el.bookNote = qs('bqBookNote');
    el.playAgainBtn = qs('bqPlayAgainBtn');
    el.leaderboardBtn = qs('bqLeaderboardBtn');
    el.viewLeaderboardBtn = qs('bqViewLeaderboardBtn');
    el.closeLeaderboardBtn = qs('bqCloseLeaderboardBtn');
    el.leaderboardOverlay = qs('bqLeaderboardOverlay');
    el.leaderboardList = qs('bqLeaderboardList');
  }

  // ── Nạp câu hỏi (file tĩnh, không tốn Firebase) ──

  var _manifestPromise = null;
  var _fileCache = {}; // path -> Promise<Array> (dùng lại giữa các ván trong cùng phiên)

  function fetchJson(url) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 10000);
    return fetch(url, { signal: controller.signal })
      .then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); })
      .finally(function () { clearTimeout(timer); });
  }

  function loadManifest() {
    if (!_manifestPromise) {
      _manifestPromise = fetchJson('data/ic3/minitests-manifest.json').catch(function (e) { _manifestPromise = null; throw e; });
    }
    return _manifestPromise;
  }

  function loadTopicFile(path) {
    if (!_fileCache[path]) {
      _fileCache[path] = fetchJson('data/ic3/' + path).catch(function () { delete _fileCache[path]; return []; });
    }
    return _fileCache[path];
  }

  // Câu "single" + câu "multi" chỉ có 1 đáp án đúng (cùng cách mario-flappy.js lọc).
  function isPlayable(q) {
    if (!q || !Array.isArray(q.options) || q.options.length < 2 || !Array.isArray(q.correct)) return false;
    return q.type === 'single' || (q.type === 'multi' && q.correct.length === 1);
  }

  /** topic = 1 trong 7 chủ đề chuẩn (lấy ở mọi chương trình Spark/IC3) hoặc null = ngẫu nhiên. */
  function loadFromStaticMinitests(topic) {
    return loadManifest().then(function (manifest) {
      var paths = [];
      Object.keys(manifest).forEach(function (program) {
        var topics = manifest[program];
        Object.keys(topics).forEach(function (name) {
          if (topic ? name === topic : /^\d+\.\s/.test(name)) paths.push(topics[name]);
        });
      });
      if (!topic) paths = shuffle(paths).slice(0, 6); // ngẫu nhiên: 6 file chủ đề là đủ 15 câu, không tải cả ngân hàng
      return Promise.all(paths.map(loadTopicFile));
    }).then(function (lists) {
      var out = [];
      lists.forEach(function (list) { (list || []).forEach(function (q) { if (isPlayable(q)) out.push(q); }); });
      return out;
    });
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function loadQuestions(topic) {
    return loadFromStaticMinitests(topic).then(function (list) {
      var shuffled = shuffle(list).slice(0, CONFIG.maxQuestionsPerMatch);
      // Xáo cả thứ tự đáp án trong mỗi câu, giữ nguyên nội dung.
      return shuffled.map(function (q) {
        var options = shuffle(q.options || []);
        return Object.assign({}, q, { options: options });
      });
    });
  }

  // ── Màn chọn chủ đề ──

  function renderEnemyPreview() {
    var p = loadProgress();
    var enemy = currentEnemy();
    el.enemyPreview.innerHTML =
      '<img src="' + enemy.img + '" alt="" class="bq-enemy-preview-img">' +
      '<div><div class="bq-enemy-preview-name">' + enemy.name + '</div>' +
        '<div>Máu ' + enemy.hp + '. Mỗi câu em có ' + enemy.timePerQ + ' giây.</div>' +
        (p.wins ? '<div>Em đã thắng ' + p.wins + ' trận.</div>' : '') +
      '</div>';
    // Boss chưa gặp chỉ hiện bóng
    var nay = ENEMIES.indexOf(enemy);
    el.day.innerHTML = ENEMIES.map(function (e, i) {
      var tt = i < nay ? ['is-ha', 'đã hạ'] : i === nay ? ['is-nay', 'đang chờ'] : ['', 'chưa gặp'];
      return '<li class="' + tt[0] + '"><img src="' + e.img + '" alt="' + (tt[0] ? e.name : 'Boss ' + (i + 1)) + ', ' + tt[1] + '"></li>';
    }).join('');
  }

  function buildTopicOverlay() {
    renderEnemyPreview();
    var topics = (window.EduGameEngine && window.EduGameEngine.QuestionTopicMap)
      ? window.EduGameEngine.QuestionTopicMap.CANONICAL_TOPICS
      : ['1. Căn bản về công nghệ', '2. Công dân số', '3. Quản lý thông tin', '4. Sáng tạo nội dung', '5. Giao tiếp', '6. Hợp tác, cộng tác', '7. An toàn và bảo mật'];
    el.topicGrid.innerHTML = '';
    var randomBtn = document.createElement('button');
    randomBtn.type = 'button';
    randomBtn.className = 'bq-topic-btn bq-topic-random';
    randomBtn.innerHTML = 'Mọi chủ đề';
    randomBtn.addEventListener('click', function () { startMatch(null); });
    el.topicGrid.appendChild(randomBtn);

    topics.forEach(function (t) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bq-topic-btn';
      btn.textContent = t.replace(/^\d+\.\s*/, ''); // bỏ số thứ tự cho gọn nút
      btn.addEventListener('click', function () { startMatch(t); });
      el.topicGrid.appendChild(btn);
    });
  }

  // ── Vòng đời ván đấu ──

  function resetState() {
    state.playerHp = CONFIG.startHp;
    state.enemy = currentEnemy();
    state.enemyHp = state.enemy.hp;
    el.enemyImg.src = state.enemy.img;
    el.enemyImg.alt = '';
    el.enemyAvatar.classList.remove('bq-guc', 'bq-hit', 'bq-lao');
    el.enemyName.textContent = state.enemy.name;
    el.enemyHpMax.textContent = state.enemy.hp;
    state.score = 0;
    state.xp = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.correctCount = 0;
    state.wrongCount = 0;
    state.log = [];
    state.qIndex = 0;
    state.over = false;
    state.sessionStartedAtMs = Date.now();
    updateHud();
  }

  function startMatch(topic) {
    var t = ++tran;
    state.topic = topic;
    el.topicOverlay.hidden = true;
    el.resultOverlay.hidden = true;
    resetState();
    el.questionText.textContent = 'Đang tải câu hỏi…';
    el.options.innerHTML = '';
    loadQuestions(topic).then(function (qs2) {
      if (t !== tran) return;
      if (!qs2.length) {
        el.questionText.textContent = 'Chủ đề này chưa có câu hỏi. Em bấm Chơi lại rồi chọn "Mọi chủ đề".';
        return;
      }
      state.questions = qs2;
      showQuestion();
    }).catch(function (err) {
      el.questionText.textContent = 'Không tải được câu hỏi. Em kiểm tra mạng rồi bấm Chơi lại.';
      console.error('[BattleQuiz] loadQuestions lỗi:', err);
    });
  }

  function showQuestion() {
    if (state.over) return;
    if (state.qIndex >= state.questions.length || state.playerHp <= 0 || state.enemyHp <= 0) {
      return endMatch();
    }
    var q = state.questions[state.qIndex];
    el.questionText.textContent = q.question || '(câu hỏi trống)';
    el.options.innerHTML = '';
    (q.options || []).forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bq-option-btn';
      btn.textContent = opt;
      btn.addEventListener('click', function () { handleAnswer(opt, btn); });
      el.options.appendChild(btn);
    });
    startTimer();
  }

  function startTimer() {
    clearInterval(state.timerHandle);
    state.timePerQuestionMs = state.enemy.timePerQ * 1000;
    state.timeLeftMs = state.timePerQuestionMs;
    var tickMs = 100;
    updateTimerBar();
    state.timerHandle = setInterval(function () {
      state.timeLeftMs -= tickMs;
      updateTimerBar();
      if (state.timeLeftMs <= 0) {
        clearInterval(state.timerHandle);
        handleAnswer(null, null); // hết giờ = coi như trả lời sai
      }
    }, tickMs);
  }

  function updateTimerBar() {
    var pct = Math.max(0, state.timeLeftMs / state.timePerQuestionMs) * 100;
    el.timerFill.style.width = pct + '%';
    el.timerFill.classList.toggle('bq-timer-low', pct < 30);
  }

  function handleAnswer(selectedText, btnEl) {
    if (state.over) return;
    clearInterval(state.timerHandle);
    var q = state.questions[state.qIndex];
    var correctAnswers = q.correct || [];
    var isCorrect = selectedText !== null && correctAnswers.indexOf(selectedText) !== -1;
    if (state.log) state.log.push({ q: q, ok: isCorrect });

    // Khoá toàn bộ nút + tô màu đúng/sai để phản hồi trực quan.
    var buttons = el.options.querySelectorAll('.bq-option-btn');
    buttons.forEach(function (b) {
      b.disabled = true;
      if (correctAnswers.indexOf(b.textContent) !== -1) b.classList.add('bq-correct');
      else if (b === btnEl) b.classList.add('bq-wrong');
    });

    if (isCorrect) {
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.correctCount += 1;
      var tier = CONFIG.comboTier(state.combo);
      state.enemyHp = Math.max(0, state.enemyHp - tier.dmg);
      state.score += 10 + state.combo;
      sfx(tier.sfx);
      showFloater(tier.label + ' -' + tier.dmg, 'bq-floater-dmg', true);
      nemDia(Math.min(3, state.combo));
      dong(el.enemyAvatar, state.enemyHp <= 0 ? 'bq-guc' : 'bq-hit', '.26s');
    } else {
      state.combo = 0;
      state.wrongCount += 1;
      var counterDmg = state.enemy.counterDmg;
      state.playerHp = Math.max(0, state.playerHp - counterDmg);
      sfx('wrong');
      showFloater((selectedText === null ? 'Hết giờ ' : 'Sai ') + '-' + counterDmg, 'bq-floater-dmg', false);
      dong(el.enemyAvatar, 'bq-lao');
      dong(el.playerAvatar, 'bq-hit', '.26s');
    }

    updateHud();

    var t = tran;
    setTimeout(function () {
      if (t !== tran) return;
      state.qIndex += 1;
      if (state.playerHp <= 0 || state.enemyHp <= 0 || state.qIndex >= state.questions.length) {
        endMatch();
      } else {
        showQuestion();
      }
    }, 1100);
  }

  function showFloater(text, cls, onEnemySide) {
    var f = document.createElement('div');
    f.className = 'bq-floater ' + cls;
    f.textContent = text;
    f.style.left = onEnemySide ? '60%' : '40%';
    f.style.top = '38%';
    el.floaterLayer.appendChild(f);
    setTimeout(function () { f.remove(); }, 1000);
  }

  function dong(node, lop, cho) { // chạy lại chuyển động dù bấm liên tiếp
    node.classList.remove('bq-hit', 'bq-lao');
    node.style.setProperty('--cho', cho || '0s');
    void node.offsetWidth;
    node.classList.add(lop);
  }

  /** Em ném đĩa dữ liệu sang boss: đúng liên tiếp càng nhiều thì càng nhiều đĩa (tối đa 3). */
  function nemDia(so) {
    if (!el.floaterLayer.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var g = el.floaterLayer.getBoundingClientRect(), a = el.playerAvatar.getBoundingClientRect(), b = el.enemyAvatar.getBoundingClientRect();
    for (var i = 0; i < so; i++) {
      var d = document.createElement('i');
      d.className = 'bq-dan';
      d.style.left = (a.right - g.left) + 'px';
      d.style.top = (a.top + a.height / 2 - g.top) + 'px';
      el.floaterLayer.appendChild(d);
      var dx = b.left + b.width / 2 - a.right;
      d.animate([
        { transform: 'translate(0,0) rotate(0deg)' },
        { transform: 'translate(' + dx / 2 + 'px,' + (-34 + i * 22) + 'px) rotate(260deg)' },
        { transform: 'translate(' + dx + 'px,0) rotate(540deg)' }
      ], { duration: 280, delay: i * 70, easing: 'linear', fill: 'backwards' }).onfinish = (function (x) { return function () { x.remove(); }; })(d);
    }
  }

  function updateHud() {
    el.score.textContent = state.score;
    el.combo.textContent = state.combo;
    el.xp.textContent = state.xp;
    if (window.EduMiniArena && !state.over) EduMiniArena.live(state.score);
    if (window.EduFX) { EduFX.pop(el.score); if (state.combo > 0) EduFX.pop(el.combo); }
    el.playerHpFill.style.width = state.playerHp + '%';
    el.playerHpText.textContent = state.playerHp;
    el.enemyHpFill.style.width = Math.max(0, (state.enemyHp / state.enemy.hp) * 100) + '%';
    el.enemyHpText.textContent = state.enemyHp;
  }

  function endMatch() {
    state.over = true;
    clearInterval(state.timerHandle);
    var win = state.enemyHp <= 0 || (state.playerHp > state.enemyHp && state.playerHp > 0);
    var totalAnswered = state.correctCount + state.wrongCount;
    var accuracyPct = totalAnswered ? Math.round((state.correctCount / totalAnswered) * 100) : 0;

    // XP: base theo % chính xác, không phụ thuộc thắng/thua tuyệt đối —
    // khuyến khích trả lời đúng nhiều hơn là "ăn may" thắng với ít câu.
    // Tối thiểu 10 XP/ván: thua vẫn có thưởng nhỏ để muốn chơi lại.
    state.xp = Math.max(10, Math.round(accuracyPct * 0.5) + (win ? 20 : 0));
    updateHud();

    var rankUpNote = '';
    if (win) {
      var wasLast = isLastEnemy(state.enemy);
      advanceProgressAfterWin();
      sfx('win');
      if (window.EduFX) {
        EduFX.confetti({ x: 0.3, count: wasLast ? 80 : 55 });
        if (wasLast) setTimeout(function () { EduFX.confetti({ x: 0.7, count: 80 }); }, 200);
      }
      if (wasLast) {
        rankUpNote = '\n\nEm đã hạ boss cuối cùng. Chơi lại để nâng điểm.';
      } else {
        var next = currentEnemy();
        rankUpNote = '\n\nBoss tiếp theo: ' + next.name + ', máu ' + next.hp + '.';
      }
    } else {
      sfx('lose');
      if (window.EduFX) EduFX.shake(el.resultOverlay);
    }

    var recordRank = state.score > 0 ? saveRecord({
      score: state.score, accuracy: accuracyPct, maxCombo: state.maxCombo,
      enemy: state.enemy.name, win: win, at: Date.now(),
    }) : 0;
    if (recordRank === 1) rankUpNote += '\n\nKỷ lục mới trên máy này.';
    else if (recordRank > 1) rankUpNote += '\n\nLọt top ' + recordRank + ' kỷ lục của em.';

    // XP thật = XP game + thưởng điểm cao/nhiệm vụ ngày do js/gamification.js cộng thêm.
    var reward = recordSessionIfPossible(win, accuracyPct);
    if (reward) { state.xp = reward.xpGained; updateHud(); }

    el.resultIcon.innerHTML = '<img src="' + state.enemy.img + '" alt="">';
    el.resultIcon.classList.toggle('is-thang', win);
    el.resultTitle.textContent = win ? 'Thắng ' + state.enemy.name : 'Thua ' + state.enemy.name;
    el.resultStats.textContent =
      'Điểm: ' + state.score + '\n' +
      'Đúng ' + state.correctCount + ', sai ' + state.wrongCount + ' (' + accuracyPct + '%)\n' +
      'Đúng liên tiếp nhiều nhất: ' + state.maxCombo + '\n' +
      'XP: +' + state.xp +
      rankUpNote;
    paintBookNote(toWrongbook());
    el.resultOverlay.hidden = false;
  }

  // ── Sổ tay câu sai (js/services/wrongbook-store.js, 12/12/2026) ──
  // Câu sai trong trận vào Sổ tay của em như ở Đấu trường: có lịch ôn cách quãng ở Góc học tập.
  // Câu đã có trong sổ mà trả lời đúng đúng hạn thì lên hộp. 0 Firebase, 0 Apps Script, chỉ localStorage.
  function toWrongbook() {
    var W = window.EduWrongbook;
    if (!W || !state.log || !state.log.length) return null;
    var student = null;
    try { student = JSON.parse(localStorage.getItem('eduquiz_current_student') || 'null'); } catch (e) { student = null; }
    var name = student && String(student.name || '').trim();
    if (!name) return null; // chưa chọn tên ở trang chủ: không biết ghi vào sổ của ai
    var st = { name: name, cls: student.class || '', school: student.school || '' };
    try {
      var r = W.record(st, state.log.map(function (x) { return { q: x.q, ok: x.ok, topic: state.topic || '' }; }),
        { src: 'Battle Quiz' + (state.topic ? ': ' + state.topic : ''), dueOnly: true });
      r.st = st;
      return r;
    } catch (e) { return null; }
  }
  function paintBookNote(r) {
    var box = el.bookNote;
    if (!box) return;
    if (!r || !(r.added || r.up || r.mastered)) { box.hidden = true; box.textContent = ''; return; }
    var bits = [];
    if (r.added) bits.push('ghi ' + r.added + ' câu sai mới');
    if (r.up) bits.push(r.up + ' câu ôn đúng hạn được lên hộp');
    if (r.mastered) bits.push(r.mastered + ' câu đã thuộc');
    box.textContent = 'Sổ tay câu sai: ' + bits.join(', ') + '. ';
    var a = document.createElement('a');
    a.href = 'index.html?goc=sotay' + (r.st && r.st.key ? '&hs=' + encodeURIComponent(r.st.key) : '');
    a.target = '_top';
    a.textContent = 'Mở Sổ tay để ôn';
    box.appendChild(a);
    box.hidden = false;
  }

  /**
   * Ghi 1 lượt chơi vào js/gamification.js § recordGameSession
   * — giống hệt pattern đã dùng ở pz-defense.js. Im lặng bỏ qua nếu thiếu
   * EduGamification hoặc chưa chọn học sinh nào ở lobby.
   */
  function recordSessionIfPossible(win, accuracyPct) {
    try {
      if (typeof EduGamification === 'undefined' || !EduGamification.recordGameSession) return;
      var student = null;
      try { student = JSON.parse(localStorage.getItem('eduquiz_current_student') || 'null'); }
      catch (e) { student = null; }
      student = student || {}; // XP chỉ lưu trên máy (js/gamification.js) — chưa chọn học sinh ở lobby vẫn được cộng

      return EduGamification.recordGameSession('battle-quiz', {
        xp: state.xp,
        score: accuracyPct,
        scoreType: 'percent',
        accuracy: accuracyPct,
        correctAnswers: state.correctCount,
        wrongAnswers: state.wrongCount,
        topic: state.topic || null,
        difficulty: null,
        durationSec: Math.max(0, Math.round((Date.now() - state.sessionStartedAtMs) / 1000)),
        arena: { score: state.score, win: !!win, hp: Math.max(0, state.playerHp) }, // Đấu trường (js/arena/arena-mini-core.js)
        studentName: student.name || '',
        studentClass: student.class || '',
        studentSchool: student.school || '',
      });
    } catch (e) { /* ghi XP là phụ — không được làm hỏng màn kết quả */ }
    return null;
  }

  // ── Kỷ lục cá nhân (lưu trên máy, không tốn Firebase) ──
  // Bảng xếp hạng liên thiết bị trước đây đọc "game_sessions" — firestore.rules
  // chỉ cho admin đọc nên học sinh luôn thấy "tạm khóa". Thay bằng top 10 ván
  // hay nhất CỦA MÁY NÀY (điểm, độ chính xác, combo, đối thủ) để có mục tiêu phá kỷ lục.
  var RECORDS_KEY = 'eduquiz_battlequiz_records';
  var MAX_RECORDS = 10;

  function loadRecords() {
    try {
      var list = JSON.parse(localStorage.getItem(RECORDS_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  /** Lưu ván vừa chơi, trả về hạng của ván đó (1..10) hoặc 0 nếu không lọt top. */
  function saveRecord(rec) {
    var list = loadRecords();
    list.push(rec);
    list.sort(function (a, b) { return (b.score - a.score) || (b.accuracy - a.accuracy) || (b.at - a.at); });
    list = list.slice(0, MAX_RECORDS);
    try { localStorage.setItem(RECORDS_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
    return list.indexOf(rec) + 1;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderLeaderboard(rows) {
    if (!rows || !rows.length) {
      el.leaderboardList.innerHTML = '<div class="bq-leaderboard-empty">Chưa có ván nào. Thắng hay thua đều được ghi vào đây.</div>';
      return;
    }
    el.leaderboardList.innerHTML = rows.map(function (r, i) {
      var rank = i + 1;
      var medal = String(rank); // hạng 1–3 tô màu bằng .bq-leaderboard-top3 (không dùng huy chương emoji)
      var cls = 'bq-leaderboard-row' + (rank <= 3 ? ' bq-leaderboard-top3' : '');
      var date = new Date(r.at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
      return '<div class="' + cls + '">' +
        '<div class="bq-leaderboard-rank">' + medal + '</div>' +
        '<div class="bq-leaderboard-name">' + (r.win ? 'Thắng ' : 'Thua ') + escapeHtml(r.enemy || '') +
          ' <span class="bq-leaderboard-meta">Đúng ' + r.accuracy + '%, liên tiếp ' + r.maxCombo + ' câu, ngày ' + date + '</span></div>' +
        '<div class="bq-leaderboard-score">' + r.score + '</div>' +
        '</div>';
    }).join('');
  }

  function openLeaderboard() {
    el.leaderboardOverlay.hidden = false;
    renderLeaderboard(loadRecords());
  }

  function closeLeaderboard() {
    el.leaderboardOverlay.hidden = true;
  }

  // ── Init ──

  function init() {
    cacheEls();
    buildTopicOverlay();
    el.restartBtn.addEventListener('click', function () {
      tran++;
      clearInterval(state.timerHandle);
      renderEnemyPreview();
      el.resultOverlay.hidden = true;
      el.topicOverlay.hidden = false;
    });
    el.playAgainBtn.addEventListener('click', function () {
      renderEnemyPreview();
      el.resultOverlay.hidden = true;
      el.topicOverlay.hidden = false;
    });
    el.leaderboardBtn.addEventListener('click', openLeaderboard);
    el.viewLeaderboardBtn.addEventListener('click', openLeaderboard);
    el.closeLeaderboardBtn.addEventListener('click', closeLeaderboard);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
