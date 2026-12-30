/* ic3-dashboard.html — JS riêng cho trang Dashboard (tách từ inline <script>) */
/* ========================================
   DATA STORE
   Không còn bộ đề viết cứng: 6 bộ "THCS – Khối 6/7/8, Tiểu học – Khối 3/4/5" cũ
   trỏ tới link ngoài wit.id.vn/20252026/... đã ngừng hoạt động → gỡ (26/10/2026).
   "Bộ đề của tôi" giờ chỉ gồm đề giáo viên soạn từ ngân hàng câu hỏi (js/exam-builder.js)
   và bộ đề tự thêm bằng link (lưu localStorage ic3_custom_sets).
   ======================================== */
const QUIZ_SETS = [];

/* Lượt làm bài (ic3_sessions) còn lưu trên máy của 6 bộ đề đã gỡ — dọn 1 lần cho gọn
   tab Báo cáo/Quản lý (không còn thẻ nào để xem các lượt này). */
const RETIRED_SET_IDS = ['class6', 'class7', 'class8', 'tiH3', 'tiH4', 'tiH5'];
(function pruneRetiredSessions() {
  try {
    const raw = localStorage.getItem('ic3_sessions');
    if (!raw) return;
    const list = JSON.parse(raw);
    const kept = Array.isArray(list) ? list.filter(x => !x || RETIRED_SET_IDS.indexOf(x.setId) === -1) : [];
    if (!Array.isArray(list) || kept.length !== list.length) localStorage.setItem('ic3_sessions', JSON.stringify(kept));
  } catch (e) { /* storage bị chặn/hỏng — bỏ qua */ }
})();

/* Load custom sets from localStorage */
function loadSets() {
  const saved = localStorage.getItem('ic3_custom_sets');
  if (saved) {
    try {
      const extra = JSON.parse(saved);
      // id nằm trong onclick của thẻ đề: chỉ nhận chữ, số, _ và - (bản sao lưu nhập từ file ngoài có thể chứa mã lạ).
      return [...QUIZ_SETS, ...extra.filter((s) => s && /^[\w-]{1,80}$/.test(String(s.id)))];
    } catch(e) {}
  }
  return [...QUIZ_SETS];
}

let allSets = loadSets();
let currentFilter = 'all';
let currentSearch = '';

/* ========================================
   RENDER CARDS
   ======================================== */
/* set.icon có thể là đường dẫn ảnh (img/*.png) hoặc 1 emoji do người dùng nhập khi tạo bộ đề
   mới (modal "Tạo bộ đề mới") — hàm này render đúng loại tương ứng. */
/** Màu bìa hiển thị: màu đầu của coverGradient đã lưu (bìa phẳng 1 màu). Chỉ đổi cách vẽ — dữ liệu bộ đề giữ nguyên. */
function coverColor(g) {
  const m = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/i.exec(String(g || ''));
  return m ? m[0] : '#e8ecff'; // chuỗi lạ thì dùng màu nền, không đưa thẳng vào thuộc tính style
}
function renderDeckIcon(set) {
  const icon = set.icon || '🎯';
  if (/\.(png|jpg|jpeg|webp|svg)$/i.test(icon)) {
    return `<img src="${escHtml(icon)}" alt="${escHtml(set.title)}" loading="lazy">`;
  }
  // Emoji đã lưu → vẽ thành biểu tượng nét phẳng (emoji màu trên Windows là hình 3D bóng)
  const FA = { '📝': 'fa-pen-to-square', '💻': 'fa-laptop', '🧠': 'fa-brain', '🚀': 'fa-rocket', '🎯': 'fa-bullseye', '🔐': 'fa-lock', '🌐': 'fa-globe', '📚': 'fa-book', '🧩': 'fa-puzzle-piece', '⭐': 'fa-star', '🏆': 'fa-trophy', '🎨': 'fa-palette', '📊': 'fa-chart-column', '🔬': 'fa-magnifying-glass', '💡': 'fa-lightbulb', '🎮': 'fa-gamepad' };
  if (FA[icon]) return `<span class="cover-icon-emoji"><i class="fa-solid ${FA[icon]}" aria-hidden="true"></i></span>`;
  return `<span class="cover-icon-emoji">${escHtml(icon)}</span>`;
}

/* Số "lượt" hiển thị trên thẻ = số phiên làm bài THẬT được ghi nhận
   trong localStorage (mỗi lần bấm "Bắt đầu làm bài" tạo 1 phiên) —
   trước đây là số hardcode cố định (124, 98...), không phản ánh gì
   thực tế. Không có endpoint nhận điểm thật từ link ngoài
   nên đây là số liệu THẬT duy nhất mà app tự ghi nhận được. */
function getAttemptCount(setId) {
  return getSessions().filter(s => s.setId === setId).length;
}

function renderCards() {
  const track = document.getElementById('carouselTrack');
  const dotsWrap = document.getElementById('carouselDots');
  const countLabel = document.getElementById('cardsCount');
  if (!track) return;
  let sets = allSets;

  // Filter by type
  if (currentFilter !== 'all') {
    sets = sets.filter(s => s.type === currentFilter);
  }
  // Search
  if (currentSearch) {
    sets = sets.filter(s => s.title.toLowerCase().includes(currentSearch.toLowerCase()));
  }

  if (countLabel) countLabel.textContent = `${sets.length} bộ đề`;

  if (carouselObserver) { carouselObserver.disconnect(); carouselObserver = null; }

  if (sets.length === 0) {
    track.innerHTML = allSets.length === 0
      // Chưa có bộ đề nào (không phải do lọc/tìm kiếm) → mời soạn đề đầu tiên
      ? `<div class="no-results no-sets"><span class="emoji"><i class="fa-solid fa-book-open"></i></span>
          <p><b>Chưa có bộ đề nào.</b><br>Soạn đề từ ngân hàng câu hỏi IC3/Spark, hoặc lấy ngay 1 bộ Ôn tập / Kiểm tra theo tiết có sẵn, rồi gửi link cho học sinh làm bài.</p>
          <div class="no-sets-actions"><button type="button" class="btn-create" onclick="openExamBuilder({ fresh: true })"><i class="fa-solid fa-plus"></i> Soạn đề đầu tiên</button><button type="button" class="btn-create btn-create-ghost" onclick="EduExamBuilder.quickCreate()"><i class="fa-solid fa-layer-group"></i> Lấy đề Ôn tập / Kiểm tra có sẵn</button></div></div>`
      : `<div class="no-results"><span class="emoji"><i class="fa-solid fa-magnifying-glass"></i></span><p>Không tìm thấy bộ đề nào phù hợp.</p></div>`;
    if (dotsWrap) dotsWrap.innerHTML = '';
    track.style.paddingLeft = track.style.paddingRight = '';
    return;
  }

  // Mỗi thẻ gốc (.quiz-card, GIỮ NGUYÊN markup/hành vi cũ) giờ bọc thêm 1
  // lớp .carousel-item — lớp này chịu trách nhiệm phóng to/thu nhỏ theo vị
  // trí trong dải trượt (xem initCarouselObserver()), tách biệt với hiệu
  // ứng hover translateY sẵn có trên .quiz-card để 2 transform không đụng nhau.
  track.innerHTML = sets.map(set => `
    <div class="carousel-item" data-id="${set.id}">
      <div class="quiz-card" data-id="${set.id}" data-type="${set.type}">
        <div class="card-cover">
          <div class="cover-front" style="background:${coverColor(set.coverGradient)};">
            <div class="cover-icon-wrap" style="color:${coverColor(set.iconColor || '#5B8DEF')};">${renderDeckIcon(set)}</div>
          </div>
        </div>
        <div class="card-body">
          <div class="card-header">
            <div class="card-title">${escHtml(set.title)}</div>
            <span class="badge ${set.type === 'elementary' ? 'badge-elementary' : 'badge-middle'}">
              ${set.type === 'elementary' ? '<i class="fa-solid fa-seedling"></i> Tiểu học' : '<i class="fa-solid fa-graduation-cap"></i> THCS'}
            </span>
          </div>
          <div class="card-stats">
            <div class="stat-item stat-qcount"><span><i class="fa-solid fa-file-lines"></i></span><span>${escHtml(set.questions)} câu hỏi</span></div>
            <div class="stat-item"><span><i class="fa-solid fa-users"></i></span><span>${getAttemptCount(set.id)} lượt</span></div>
          </div>
          <div class="card-actions">
            <button class="btn-play" onclick="openStartModal('${set.id}', event)"><i class="fa-solid fa-play"></i> Bắt đầu làm bài</button>
            <button class="btn-manage" onclick="openManageModal('${set.id}', event)" title="Quản lý bộ đề"><i class="fa-solid fa-gear"></i></button>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  if (dotsWrap) {
    dotsWrap.innerHTML = sets.map((set, i) => `<button type="button" class="carousel-dot" data-index="${i}" aria-label="Đi tới ${escHtml(set.title)}" onclick="carouselGoTo(${i})"></button>`).join('');
  }

  // Bấm THẲNG vào thẻ 2 bên (chưa phải thẻ chính giữa) để đưa nó vào giữa
  // luôn — trước đây CHỈ chọn được bằng cách kéo trượt tay/chuột hoặc bấm
  // đúng chấm nhỏ bên dưới (9px, khó bấm trúng), khiến cảm giác "khó tương
  // tác để chọn bộ đề". 2 nút "Bắt đầu làm bài"/bên trong thẻ đã tự
  // event.stopPropagation() (xem openStartModal()/openManageModal()) nên
  // không xung đột với click chọn thẻ ở đây.
  track.querySelectorAll('.carousel-item').forEach((item, i) => {
    item.addEventListener('click', () => { if (!item.classList.contains('is-active')) carouselGoTo(i); });
  });

  updateCarouselEdgePadding();
  track.scrollLeft = 0; // về đầu dải mỗi lần đổi bộ lọc/tìm kiếm, tránh "lạc" giữa danh sách mới
  initCarouselObserver();
}

/** Đặt padding-left/right CỦA #carouselTrack để thẻ ĐẦU/CUỐI khi cuộn tới
 * cũng canh được gần giữa khung nhìn giống mọi thẻ khác, không bị dồn sát
 * mép. Đo bằng JS (px thật sau khi layout xong) thay vì calc(%) trong CSS
 * — xem chú thích trong css/dashboard.css lý do %-padding trên 1 flex item
 * bị lỗi phình khung.
 * CHẶN TRẦN padding ở 60% bề rộng thẻ (thay vì đúng công thức "canh giữa
 * tuyệt đối" = (khung nhìn − thẻ)/2) — trên màn hình RỘNG, khung nhìn lớn
 * hơn thẻ (cỡ tối đa 340px) rất nhiều, canh giữa tuyệt đối tạo ra khoảng
 * trống 2 bên khổng lồ ("chỗ bị trống") trong khi lẽ
 * ra màn rộng phải thấy được NHIỀU thẻ liền kề hơn. Có trần, thẻ đầu/cuối
 * chỉ lệch nhẹ khỏi tâm (không còn tuyệt đối giữa) nhưng đổi lại lộ thêm
 * hàng xóm — đúng cảm giác carousel "phủ kín" thay vì carousel "1 thẻ giữa
 * biển trống". */
function updateCarouselEdgePadding() {
  const track = document.getElementById('carouselTrack');
  const firstItem = track && track.querySelector('.carousel-item');
  if (!track || !firstItem) return;
  const itemWidth = firstItem.getBoundingClientRect().width;
  const idealPad = (track.clientWidth - itemWidth) / 2;
  const pad = Math.max(16, Math.min(idealPad, itemWidth * 0.6));
  track.style.paddingLeft = pad + 'px';
  track.style.paddingRight = pad + 'px';
}

/* ========================================
   CAROUSEL "BỘ ĐỀ CỦA TÔI" — điều hướng mũi tên/chấm + tự nhận diện
   thẻ đang nằm GIỮA khung nhìn để phóng to (đổi .is-active, xem
   css/dashboard.css mục "CAROUSEL"). Dùng IntersectionObserver với
   rootMargin thu hẹp còn 1 dải MỎNG ở giữa khung nhìn — thẻ nào chạm dải
   đó (chỉ 1 thẻ tại 1 thời điểm, nhờ scroll-snap canh giữa) coi là đang
   "active", không cần tự tính toán khoảng cách bằng tay trên mỗi sự kiện
   scroll (đỡ tốn CPU hơn hẳn so với lắng nghe 'scroll' trực tiếp).
   ======================================== */
let carouselObserver = null;

function carouselItems() {
  const track = document.getElementById('carouselTrack');
  return track ? Array.from(track.querySelectorAll('.carousel-item')) : [];
}

/** Gắn .is-active cho ĐÚNG 1 thẻ tại index (+ chấm tương ứng) — tách khỏi
 * callback IntersectionObserver để dùng lại được ở phần "chốt ở 2 đầu dải"
 * bên dưới (xem chú thích trong initCarouselObserver()). */
function setActiveCarouselIndex(idx) {
  const items = carouselItems();
  if (idx < 0 || idx >= items.length) return;
  items.forEach((el) => el.classList.remove('is-active'));
  items[idx].classList.add('is-active');
  document.querySelectorAll('#carouselDots .carousel-dot').forEach((d, i) => {
    d.classList.toggle('is-active', i === idx);
  });
}

function initCarouselObserver() {
  const track = document.getElementById('carouselTrack');
  const items = carouselItems();
  if (!track || !items.length) return;

  const shrink = Math.max(0, track.getBoundingClientRect().width * 0.36);
  carouselObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const idx = items.indexOf(entry.target);
      if (idx === -1) return;
      setActiveCarouselIndex(idx);
    });
  }, { root: track, rootMargin: `0px -${shrink}px 0px -${shrink}px`, threshold: 0.6 });

  items.forEach((item) => carouselObserver.observe(item));

  // Đánh dấu thẻ đầu tiên "active" ngay lập tức — observer có thể mất 1
  // nhịp mới bắn callback đầu tiên, tránh khoảnh khắc chưa thẻ nào nổi bật.
  items[0].classList.add('is-active');
  const firstDot = document.querySelector('#carouselDots .carousel-dot');
  if (firstDot) firstDot.classList.add('is-active');
}

/** BUG THẬT đã sửa: padding 2 đầu #carouselTrack (updateCarouselEdgePadding())
 * CỐ TÌNH kẹp trần ở 60% bề rộng thẻ (thay vì đúng công thức canh giữa
 * tuyệt đối) để tránh khoảng trắng 2 bên quá lớn trên màn hình rộng — hệ
 * quả phụ: trên màn RỘNG (padding cần thiết > trần cho phép), thẻ ĐẦU/CUỐI
 * dải KHÔNG BAO GIỜ cuộn tới được vị trí thật sự nằm giữa khung nhìn, nên
 * IntersectionObserver phía trên (chỉ nhận thẻ đạt ≥60% giao nhau với dải
 * giữa hẹp) không bao giờ bắn active cho thẻ đó — mũi tên/dải trượt coi như
 * "kẹt", bộ đề cuối cùng không sao bấm tới được dù track.scrollLeft đã tới
 * đúng maxScroll (giới hạn cuộn thật của trình duyệt, không cuộn thêm được
 * nữa). Sửa: theo dõi thêm sự kiện 'scroll' của track, hễ cuộn TỚI SÁT 2
 * ĐẦU DẢI (không thể cuộn xa hơn) thì CHỐT LUÔN thẻ đầu/cuối là active,
 * không phụ thuộc observer có bắn kịp hay không. */
let carouselScrollEndTimer = null;
(function bindCarouselScrollEdges() {
  const track = document.getElementById('carouselTrack');
  if (!track) return;
  track.addEventListener('scroll', () => {
    clearTimeout(carouselScrollEndTimer);
    carouselScrollEndTimer = setTimeout(() => {
      const items = carouselItems();
      if (!items.length) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (track.scrollLeft <= 2) setActiveCarouselIndex(0);
      else if (track.scrollLeft >= maxScroll - 2) setActiveCarouselIndex(items.length - 1);
    }, 120);
  });
})();

function carouselGoTo(index) {
  const track = document.getElementById('carouselTrack');
  const items = carouselItems();
  const item = items[index];
  if (!track || !item) return;
  // KHÔNG dùng item.scrollIntoView({inline:'center'}) — nó cuộn CẢ các
  // ancestor scrollable khác (kể cả <body>, vì overflow:hidden vẫn nhận
  // scrollLeft qua JS) chứ không chỉ track, khiến toàn bộ trang bị đẩy
  // ngang, lộ khoảng trống bên phải và cắt mất sidebar bên trái (bug "mất
  // 1 đoạn giao diện khi nhấn mũi tên"). Tự tính offset rồi cuộn ĐÚNG 1
  // mình track bằng scrollTo() để không ảnh hưởng ancestor nào khác.
  // Dùng getBoundingClientRect() thay vì item.offsetLeft — offsetLeft tính
  // theo offsetParent GẦN NHẤT có position khác static, mà đó chưa chắc là
  // track (vd .carousel-wrap mới là positioned ancestor), nên offsetLeft có
  // thể lệch. rect trừ rect luôn ra đúng khoảng cách thật giữa 2 phần tử.
  const itemRect = item.getBoundingClientRect();
  const trackRect = track.getBoundingClientRect();
  const targetLeft = track.scrollLeft + (itemRect.left - trackRect.left) - (track.clientWidth - item.clientWidth) / 2;
  track.scrollTo({ left: targetLeft, behavior: 'smooth' });
}

// Bề rộng dải giữa (rootMargin) tính theo px tại thời điểm render — đổi cỡ
// cửa sổ (xoay ngang điện thoại, thu nhỏ trình duyệt...) thì tính lại cho
// đúng, không thì thẻ có thể bị "kẹt" không phóng to dù đã cuộn tới giữa.
let carouselResizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(carouselResizeTimer);
  carouselResizeTimer = setTimeout(() => {
    if (document.getElementById('carouselTrack') && carouselItems().length) {
      updateCarouselEdgePadding();
      initCarouselObserver();
    }
  }, 200);
});

/* ========================================
   FILTERS & SEARCH
   ======================================== */
function setFilter(btn, filter) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = filter;
  renderCards();
}

function filterCards() {
  currentSearch = document.getElementById('searchInput').value;
  renderCards();
}

/* ========================================
   3D SHELF VIEW (Working Volumes embed)
   Chuyển đổi giữa lưới bộ đề dạng thẻ (mặc định)
   và trải nghiệm kệ sách 3D, cùng nằm trong khu vực
   #cardsViewport. Iframe chỉ được nạp (lazy) ở lần
   bấm đầu tiên để không ảnh hưởng tốc độ tải trang.
   ======================================== */
let shelfViewActive = false;

function toggleShelfView() {
  const section = document.getElementById('section-my-sets');
  const toolbar = section ? section.querySelector('.toolbar') : null;
  const grid = document.getElementById('cardsGrid');
  const dots = document.getElementById('carouselDots');
  const promo = document.getElementById('shelfPromoCard');
  const shelf = document.getElementById('shelfEmbed');
  const frame = document.getElementById('shelfFrame');
  if (!grid || !shelf) return;

  shelfViewActive = !shelfViewActive;

  if (shelfViewActive) {
    if (frame && frame.dataset.src && frame.getAttribute('src') === 'about:blank') {
      frame.setAttribute('src', frame.dataset.src);
    }
    // .hidden KHÔNG dùng được cho toolbar/grid/dots/promo — mỗi phần tử
    // này đều có sẵn 1 rule CSS đặt thẳng "display" (vd .carousel-wrap
    // {display:flex}) trong stylesheet CỦA TRANG (author), mà theo thứ tự
    // ưu tiên cascade, CSS của trang LUÔN thắng CSS mặc định trình duyệt
    // "[hidden]{display:none}" BẤT KỂ độ đặc hiệu (specificity) — nên gán
    // .hidden=true chỉ đổi ĐÚNG thuộc tính HTML, không hề ẩn đi trên màn
    // hình thật (lỗi đã gặp: 3 khối này vẫn hiện đè lên trên kệ sách 3D,
    // đẩy kệ sách xuống phải cuộn mới thấy). Đặt thẳng style.display để
    // CSS inline (ưu tiên cao nhất, thắng mọi rule trong stylesheet) mới
    // chắc chắn ẩn được.
    if (toolbar) toolbar.style.display = 'none';
    grid.style.display = 'none';
    if (dots) dots.style.display = 'none';
    if (promo) promo.style.display = 'none';
    shelf.hidden = false;
    // "Kệ sách 3D" giờ CHIẾM GẦN TRỌN chiều cao còn lại của màn hình (ẩn
    // bớt toolbar/carousel phía trên để có chỗ) thay vì 1 khung nhúng cỡ
    // cố định nằm DƯỚI carousel — trước đây phải cuộn xuống mới thấy hết,
    // giờ hiện ngay không cần cuộn (xem applyShelfFullscreenSize()).
    if (section) section.classList.add('section-shelf-fullscreen');
    applyShelfFullscreenSize();
  } else {
    shelf.hidden = true;
    if (toolbar) toolbar.style.display = '';
    grid.style.display = '';
    if (dots) dots.style.display = '';
    if (promo) promo.style.display = '';
    if (section) {
      section.classList.remove('section-shelf-fullscreen');
      section.style.height = '';
    }
  }
}

/** Đo chiều cao THẬT còn lại từ đỉnh #section-my-sets tới đáy viewport
 * (đã trừ topbar/padding phía trên qua getBoundingClientRect(), không
 * cần đoán cứng số px của từng phần tử phía trên) rồi gán làm chiều cao
 * của section — .shelf-embed/.shelf-embed-frame bên trong đã đặt flex:1
 * (xem css/dashboard.css) nên tự giãn lấp đầy hết chỗ này. */
function applyShelfFullscreenSize() {
  const section = document.getElementById('section-my-sets');
  if (!section || !section.classList.contains('section-shelf-fullscreen')) return;
  const top = section.getBoundingClientRect().top;
  const available = Math.max(360, window.innerHeight - top - 20);
  section.style.height = available + 'px';
}

let shelfResizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(shelfResizeTimer);
  shelfResizeTimer = setTimeout(applyShelfFullscreenSize, 200);
});

/* ========================================
   SESSION & QUIZ START (Anti-cheat)
   ======================================== */
/* Trước đây dùng prompt() (hộp thoại trình duyệt xấu, chặn thao tác)
   để xin tên học sinh — giờ dùng modal sẵn có của trang cho đồng bộ
   giao diện. */
function openStartModal(id, event) {
  event && event.stopPropagation();
  const set = allSets.find(s => s.id === id);
  if (!set) return;

  document.getElementById('modal-title').innerHTML = `<i class="fa-solid fa-play"></i> Bắt đầu – ${escHtml(set.title)}`;
  document.getElementById('modal-footer').innerHTML = `
    <button class="btn-cancel" onclick="closeModal()">Huỷ bỏ</button>
    <button class="btn-save" onclick="confirmStartQuiz('${id}')"><i class="fa-solid fa-play"></i> Mở bài làm</button>
  `;
  document.getElementById('modal-body').innerHTML = `
    <div class="form-group">
      <label>Tên học sinh *</label>
      <input id="startStudentName" type="text" placeholder="VD: Nguyễn Văn A" value="Học sinh">
    </div>
    <p style="font-size:12px;color:var(--text-muted);margin-top:-4px;">
      Bài làm sẽ mở ở đường link ngoài của bộ đề này. Đây chỉ là ghi nhận cục bộ trên máy này để theo dõi
      ai đã bắt đầu — điểm số cần nhập tay ở mục "<i class="fa-solid fa-gear"></i> Quản lý" sau khi học sinh làm xong.
    </p>
  `;
  openModalEl();
  document.getElementById('startStudentName')?.focus();
}

function confirmStartQuiz(id) {
  const set = allSets.find(s => s.id === id);
  if (!set) return;
  const nameInput = document.getElementById('startStudentName');
  const studentName = (nameInput?.value || '').trim() || 'Học sinh';

  const session = {
    id: 'sess_' + Date.now(),
    studentName,
    setId: id,
    setTitle: set.title,
    startTime: new Date().toLocaleString('vi-VN'),
    status: 'Đang làm',
    score: null,
    locked: true // can't be manually edited
  };

  saveSession(session);
  closeModal();
  showToast(`Ghi nhận: ${session.studentName} – ${set.title}`, 'fa-thumbtack');
  renderCards();

  window.open(set.link, '_blank', 'noopener,noreferrer');
  updateReportTab();
}

function saveSession(session) {
  let sessions = getSessions();
  sessions.push(session);
  try { localStorage.setItem('ic3_sessions', JSON.stringify(sessions)); } catch (e) { console.warn('[EduQuiz] Không ghi được ic3_sessions (bộ nhớ đầy):', e.message); } // vẫn mở link bài
}

function getSessions() {
  try { return JSON.parse(localStorage.getItem('ic3_sessions') || '[]'); } catch { return []; }
}

/* Bộ đề dùng link ngoài nên app không có cách nào nhận điểm
   thật tự động — trước đây có 1 hàm simulateScore() BỊA điểm ngẫu nhiên
   sau 5s để demo, trông như thật nhưng hoàn toàn giả. Đã bỏ hàm đó;
   thay vào đó giáo viên tự nhập điểm thật (recordScore, gọi từ modal
   "Quản lý") sau khi học sinh làm xong ở link ngoài. */
function recordScore(sessionId, score) {
  score = Math.max(0, Math.min(100, Math.round(score)));
  const sessions = getSessions();
  const idx = sessions.findIndex(s => s.id === sessionId);
  if (idx === -1) return;
  sessions[idx].score = score;
  sessions[idx].status = 'Hoàn thành';
  try { localStorage.setItem('ic3_sessions', JSON.stringify(sessions)); } catch (e) { console.warn('[EduQuiz] Không ghi được ic3_sessions (bộ nhớ đầy):', e.message); }
  const set = allSets.find(s => s.id === sessions[idx].setId);
  if (set) openManageModal(set.id);
  updateReportTab();
}

/* ========================================
   REPORT TAB — dữ liệu thật từ Firestore (collection "quiz_results")
   ======================================== */
let _reportRawDocs   = null;  // cache toàn bộ bản ghi tải từ Firestore (chưa lọc)
let _reportFiltered  = [];    // bản ghi sau khi áp bộ lọc (dùng để xuất CSV)
let _reportCharts    = {};    // instance Chart.js đang hiển thị (để destroy trước khi vẽ lại)
let _reportFiltersBuilt = false;

// Cache phụ (sessionStorage, TTL ngắn) qua js/services/data-cache-service.js
// — SỐNG QUA F5/mở lại trang, khác với _reportRawDocs (chỉ là biến JS, mất
// ngay khi tải lại trang). Đây là nguyên nhân từng gây đột biến lượt đọc
// Firestore: mỗi lần F5 tab "Báo cáo kết quả" đều đọc lại TOÀN BỘ collection
// "quiz_results" (không có where, tới 10.000 bản ghi) dù dữ liệu chưa đổi.
// TTL 3 phút khớp đúng quy ước RESULTS_CACHE_TTL_MS của
// coordinator/teacher data-loader.js cho cùng collection này.
const REPORT_CACHE_KEY = 'ic3_dashboard_report_quiz_results';
const REPORT_CACHE_TTL_MS = 3 * 60 * 1000;
// Bản tải tăng dần giữ 7 ngày trong IndexedDB (trước: 12 giờ → mỗi ngày mở tab này
// lần đầu là đọc lại toàn bộ tới 10.000 lượt = 20% hạn mức đọc/ngày của Spark).
// Mỗi lần mở vẫn hỏi bài MỚI nên dữ liệu luôn tươi; 7 ngày để bỏ bài đã xoá ở máy khác.
const REPORT_KEEP_MS = 7 * 24 * 60 * 60 * 1000;

/** Khoá cache theo nguồn (Firestore / Google Sheet) — 2 nguồn không trộn lẫn. */
/* Khoá theo tài khoản + trường (như teacher/coordinator data-loader): trước đây 1 khoá chung cho
   cả máy → admin mở Báo cáo (bài của MỌI trường, lưu 7 ngày) rồi điều phối trường khác đăng nhập
   cùng máy thấy luôn bài của mọi trường (thấy bằng Chrome headless, 29/10/2026). */
function reportCacheKey() {
  const p = window.EduCurrentProfile || {};
  const schools = Array.isArray(p.schools) ? p.schools.filter(Boolean).slice().sort().join('|') : '';
  const scope = p.role === 'admin' ? 'admin-all-schools' : (p.uid || p.id || 'unknown') + ':' + schools;
  return REPORT_CACHE_KEY + (window.EduSheetResults && window.EduSheetResults.enabled() ? ':sheet' : '') + ':' + scope;
}

// Bản đệm khoá chung cũ (trước khi tách theo tài khoản) — xoá 1 lần, không còn ai đọc.
if (window.EduDataCache) [REPORT_CACHE_KEY, REPORT_CACHE_KEY + ':sheet'].forEach((k) => window.EduDataCache.clear(k, true));

function saveReportCache(fetchedAt) {
  if (window.EduDataCache) window.EduDataCache.setAsync(reportCacheKey(), { docs: _reportRawDocs, fetchedAt }, REPORT_KEEP_MS, true);
}

/**
 * Tải dữ liệu (nếu chưa có cache) rồi áp bộ lọc + vẽ lại toàn bộ báo cáo.
 * @param {boolean} [forceRefresh] true khi bấm nút "Làm mới" — bỏ qua cả
 *   cache trong biến JS lẫn cache sessionStorage, luôn đọc lại từ Firestore.
 */
async function updateReportTab(forceRefresh = false) {
  const body = document.getElementById('reportBody');

  if (!window.EduFirebase || !window.EduFirebase.db) {
    body.innerHTML = `<tr><td colspan="6" class="table-empty-cell"><i class="fa-solid fa-triangle-exclamation"></i> Chưa kết nối được Firestore.</td></tr>`;
    return;
  }

  // Tải TĂNG DẦN (như listRecentCached): lần đầu đọc tối đa 10.000 bản ghi rồi lưu cache
  // (localStorage, sống qua nhiều lần mở tab); các lần sau — kể cả bấm làm mới — chỉ đọc
  // những bài nộp SAU bản ghi mới nhất đã có rồi gộp vào. Trước đây mỗi lần cache hết
  // hạn (3 phút) là đọc lại toàn bộ tới 10.000 lượt (20% hạn mức đọc/ngày của Spark).
  const entry = window.EduDataCache ? await window.EduDataCache.getAsync(reportCacheKey(), true) : null;
  // Bản đã quá 7 ngày chỉ dùng khi Firebase hết lượt/mất mạng (xem nhánh catch bên dưới).
  const staleEntry = !entry && window.EduDataCache ? await window.EduDataCache.getAsync(reportCacheKey(), true, /* allowStale */ true) : null;
  const freshMs = forceRefresh ? 15 * 1000 : REPORT_CACHE_TTL_MS;
  if (entry && Array.isArray(entry.docs) && Date.now() - entry.fetchedAt < freshMs) {
    _reportRawDocs = entry.docs;
  } else if (_reportRawDocs === null || forceRefresh || entry) {
    body.innerHTML = `<tr><td colspan="8" class="table-empty-cell">Đang tải dữ liệu...</td></tr>`;
    try {
      const base = entry && Array.isArray(entry.docs) && entry.docs.length ? entry.docs : null;
      const fromSheet = window.EduSheetResults && window.EduSheetResults.enabled();
      let query = window.EduFirebase.db.collection('quiz_results');
      if (base) {
        const lastMs = base.reduce((m, d) => Math.max(m, d.submittedAtMs || 0), 0);
        query = query.where('submittedAt', '>', firebase.firestore.Timestamp.fromMillis(Math.max(0, lastMs - 1)));
      }
      // Trần 10.000 là mức tối đa Firestore cho phép cho 1 query (20.000 từng bị từ chối).
      let snap;
      let sheetRows = null;
      let failed = false;
      try {
        if (fromSheet) {
          // Google Sheet qua Apps Script (js/services/sheet-results-api.js) — 0 lượt đọc Firebase.
          const lastMs = base ? base.reduce((m, d) => Math.max(m, d.submittedAtMs || 0), 0) : 0;
          sheetRows = await window.EduSheetResults.list({ sinceMs: lastMs, limit: 10000 });
        } else {
          // Điều phối đào tạo: firestore.rules chỉ cho đọc bài thuộc trường được gán → query PHẢI
          // lọc where('studentSchool','in',…) (≤10 giá trị/lần), không thì bị từ chối cả query.
          const p = window.EduCurrentProfile || {};
          const schools = p.role === 'admin' ? null : (Array.isArray(p.schools) ? p.schools.filter(Boolean) : []);
          if (schools && !schools.length) throw Object.assign(new Error('Tài khoản chưa được Admin gán trường nào (Quản lý tài khoản → Trường được xem/hỗ trợ).'), { code: 'no-schools' });
          const parts = schools ? Array.from({ length: Math.ceil(schools.length / 10) }, (_, i) => schools.slice(i * 10, i * 10 + 10)) : [null];
          const snaps = await Promise.all(parts.map((part) => (part ? query.where('studentSchool', 'in', part) : query)
            .orderBy('submittedAt', 'desc').limit(10000).get()));
          // SDK offline (mất mạng / hết lượt đọc → SDK tự chuyển offline) trả về cache máy
          // thay vì báo lỗi — coi như thất bại để không ghi đè cache bằng dữ liệu thiếu.
          if (snaps.some((s) => s.metadata && s.metadata.fromCache)) throw Object.assign(new Error('offline'), { code: 'unavailable' });
          snaps.forEach((s) => window.EduFirebase.countSnap && window.EduFirebase.countSnap('quiz_results (báo cáo' + (base ? ', phần mới' : ', lần đầu') + ')', s));
          snap = { docs: snaps.flatMap((s) => s.docs) };
        }
      } catch (err) {
        // Apps Script bản cũ chưa có listResults → đánh dấu rồi tải lại từ Firestore.
        if (fromSheet && window.EduSheetResults.noteError(err)) return updateReportTab(forceRefresh);
        // Hết lượt đọc trong ngày / mất mạng: dùng dữ liệu đã lưu nếu có (kể cả bản đã
        // quá hạn), thay vì báo lỗi trắng.
        const fallback = base || (staleEntry && Array.isArray(staleEntry.docs) ? staleEntry.docs : null);
        if (!fallback || err.code === 'no-schools') throw err;
        console.warn('[EduQuiz] Không tải được bài nộp mới, dùng dữ liệu đã lưu:', err.message);
        const quota = window.EduFirebase.isQuotaOrOffline && window.EduFirebase.isQuotaOrOffline(err);
        if (typeof showToast === 'function') showToast(quota ? window.EduFirebase.QUOTA_HINT + ' — đang hiện dữ liệu đã lưu' : 'Chưa tải được bài nộp mới — đang hiện dữ liệu đã lưu', 'fa-triangle-exclamation');
        _reportRawDocs = fallback;
        failed = true;
      }
      if (!failed) {
        const fresh = sheetRows || snap.docs.map(doc => {
          // KHÔNG giữ field "submittedAt" thô (Timestamp mất .toMillis() sau JSON.stringify).
          const { submittedAt, ...d } = doc.data();
          return Object.assign({ id: doc.id }, d, {
            submittedAtMs: submittedAt && submittedAt.toMillis ? submittedAt.toMillis() : Date.now(),
          });
        });
        if (base) {
          const byId = new Map(base.map(d => [d.id, d]));
          fresh.forEach(d => byId.set(d.id, d));
          _reportRawDocs = Array.from(byId.values())
            .sort((x, y) => (y.submittedAtMs || 0) - (x.submittedAtMs || 0))
            .slice(0, 10000);
        } else {
          _reportRawDocs = fresh;
        }
        saveReportCache(Date.now());
      }
    } catch (err) {
      console.error('[EduQuiz] Lỗi tải báo cáo Firestore:', err);
      body.innerHTML = `<tr><td colspan="6" class="table-empty-cell"><i class="fa-solid fa-circle-xmark"></i> Không tải được dữ liệu: ${(window.eduErrorText ? eduErrorText(err) : err.message)}</td></tr>`;
      return;
    }
  }

  buildReportFilterOptions(_reportRawDocs);
  applyReportFiltersAndRender();
}

/** Đổ dữ liệu lớp / bài thi vào 2 dropdown lọc (chỉ dựng 1 lần khi có dữ liệu mới). */
function buildReportFilterOptions(docs) {
  if (_reportFiltersBuilt) return;
  const classSel = document.getElementById('filterClass');
  const testSel  = document.getElementById('filterTest');

  const classes = [...new Set(docs.map(d => d.studentClass).filter(Boolean))].sort();
  // So theo SỐ "Bài N" thay vì bảng chữ cái (tránh Bài 1, Bài 10, Bài 11,
  // Bài 2...) — dùng chung window.EduAnalytics.compareNatural() với
  // coordinator/teacher dashboard thay vì tự viết lại. .sort() mặc định
  // (so chuỗi) là lưới an toàn nếu analytics-service.js chưa kịp nạp.
  const tests   = [...new Set(docs.map(d => d.testName).filter(Boolean))].sort(window.EduAnalytics?.compareNatural);

  classes.forEach(c => classSel.insertAdjacentHTML('beforeend', `<option value="${escHtml(c)}">${escHtml(c)}</option>`));
  tests.forEach(t => testSel.insertAdjacentHTML('beforeend', `<option value="${escHtml(t)}">${escHtml(t)}</option>`));

  [classSel, testSel, document.getElementById('filterRange')].forEach(sel => {
    sel.addEventListener('change', applyReportFiltersAndRender);
  });
  _reportFiltersBuilt = true;
}

/** Áp bộ lọc hiện tại (lớp / bài thi / khoảng thời gian) lên _reportRawDocs rồi vẽ lại UI. */
function applyReportFiltersAndRender() {
  const classVal = document.getElementById('filterClass').value;
  const testVal  = document.getElementById('filterTest').value;
  const rangeVal = document.getElementById('filterRange').value;

  const now = Date.now();
  const rangeMs = { '7': 7, '30': 30, '90': 90 }[rangeVal];
  const cutoff = rangeMs ? now - rangeMs * 86400000 : null;

  _reportFiltered = (_reportRawDocs || []).filter(d =>
    (!classVal || d.studentClass === classVal) &&
    (!testVal || d.testName === testVal) &&
    (!cutoff || d.submittedAtMs >= cutoff)
  );

  renderReportStats(_reportFiltered);
  renderReportTable(_reportFiltered);
  renderReportCharts(_reportFiltered);
  if (window.EduWrongQuestions) window.EduWrongQuestions.setContext(reportWrongScope(classVal, testVal, rangeMs));
}

/** Bộ lọc tab Báo cáo → phạm vi "Câu học sinh hay sai" (Apps Script wrongStats, 0 Firebase).
 *  Apps Script tự giới hạn theo quyền người gọi; Admin = mọi trường. */
function reportWrongScope(classVal, testVal, rangeDays) {
  const p = window.EduCurrentProfile || {};
  const now = Date.now();
  return {
    schools: p.role === 'admin' ? undefined : (Array.isArray(p.schools) ? p.schools.filter(Boolean) : []),
    classes: classVal ? [classVal] : undefined,
    // Làm tròn giờ như 2 dashboard kia → đổi tab qua lại không bắt phân tích lại
    sinceMs: rangeDays ? now - rangeDays * 86400000 - (now % 3600000) : undefined,
    testName: testVal || '',
    label: [classVal ? 'Lớp ' + classVal : 'Mọi lớp', testVal ? testVal.split(' › ').pop() : 'mọi bài',
      rangeDays ? rangeDays + ' ngày qua' : 'toàn bộ'].join(' · '),
  };
}

function renderReportStats(rows) {
  // Điểm TB / Tỉ lệ đạt DÙNG CHUNG js/services/analytics-service.js (đúng
  // hàm EduAnalytics.avgScore()/passRate() mà Dashboard điều phối/Dashboard
  // giáo viên đang dùng) thay vì tự tính lại — chỉ "Điểm cao nhất" (Math.max
  // đơn giản) và "Tổng lượt làm" là giữ tính tại chỗ vì chưa có hàm dùng
  // chung tương ứng trong analytics-service.
  const scores = rows.map(r => r.score).filter(x => typeof x === 'number');
  const avgScoreRaw = window.EduAnalytics.avgScore(rows);
  const avgScore = avgScoreRaw === null ? null : Math.round(avgScoreRaw);
  const topScore = scores.length ? Math.max(...scores) : null;
  const passRate = window.EduAnalytics.passRate(rows);

  document.getElementById('totalSessions').textContent = rows.length;
  document.getElementById('totalDone').textContent = passRate !== null ? passRate + '%' : '—';
  document.getElementById('avgScore').textContent = avgScore !== null ? avgScore + '%' : '—';
  document.getElementById('topScore').textContent = topScore !== null ? topScore + '%' : '—';
}

// ID các lượt làm bài đang được tick chọn trong bảng chi tiết (để xoá hàng loạt).
// Reset mỗi lần lọc lại/render lại bảng (chọn ở lần lọc trước không còn ý nghĩa
// vì hàng đó có thể không còn hiển thị).
let _reportSelectedIds = new Set();

function renderReportTable(rows) {
  const body = document.getElementById('reportBody');
  document.getElementById('reportTableCount').textContent = rows.length;
  _reportSelectedIds = new Set();
  updateReportSelectionUI();

  if (rows.length === 0) {
    body.innerHTML = `<tr><td colspan="8" class="table-empty-cell">Chưa có dữ liệu phù hợp bộ lọc. Học sinh bắt đầu làm bài để xem kết quả.</td></tr>`;
    return;
  }
  // KHÔNG còn .slice(0, 200) — cần thấy ĐẦY ĐỦ số lượt
  // làm bài khớp bộ lọc hiện tại, không bị cắt bớt.
  body.innerHTML = rows.map(r => {
    const dateStr = new Date(r.submittedAtMs).toLocaleString('vi-VN');
    const ok = r.integrityOk !== false;
    return `
    <tr data-row-id="${escHtml(r.id)}">
      <td><input type="checkbox" class="report-row-check" data-id="${escHtml(r.id)}" aria-label="Chọn lượt của ${escHtml(r.studentName || 'Ẩn danh')}"></td>
      <td><strong>${escHtml(r.studentName || 'Ẩn danh')}</strong></td>
      <td>${escHtml(r.studentClass || '—')}</td>
      <td>${escHtml(r.testName || '—')}</td>
      <td style="color:var(--text-muted);font-size:12px;">${dateStr}</td>
      <td>
        <div class="score-bar-wrap">
          <div class="score-bar"><div class="score-bar-fill" style="width:${r.score}%"></div></div>
          <span class="score-label">${r.score}%</span>
        </div>
      </td>
      <td class="${ok ? 'status-done' : 'status-progress'}">${ok ? '<i class="fa-solid fa-circle-check"></i> Hợp lệ' : '<i class="fa-solid fa-triangle-exclamation"></i> Nghi vấn'}</td>
      <td><button type="button" class="row-delete-btn" data-id="${escHtml(r.id)}" title="Xoá lượt này" aria-label="Xoá lượt của ${escHtml(r.studentName || 'Ẩn danh')}"><i class="fa-solid fa-trash"></i></button></td>
    </tr>`;
  }).join('');

  body.querySelectorAll('.report-row-check').forEach(cb => {
    cb.addEventListener('change', () => {
      if (cb.checked) _reportSelectedIds.add(cb.dataset.id);
      else _reportSelectedIds.delete(cb.dataset.id);
      updateReportSelectionUI();
    });
  });
  body.querySelectorAll('.row-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteReportRows([btn.dataset.id]));
  });
}

/** Cập nhật checkbox "chọn tất cả" + hiện/ẩn nút xoá hàng loạt theo số dòng đang tick. */
function updateReportSelectionUI() {
  const selectAll = document.getElementById('reportSelectAll');
  const deleteBtn = document.getElementById('deleteSelectedRowsBtn');
  const countEl = document.getElementById('selectedRowsCount');
  const total = _reportFiltered.length;
  const selected = _reportSelectedIds.size;
  if (selectAll) {
    selectAll.checked = total > 0 && selected === total;
    selectAll.indeterminate = selected > 0 && selected < total;
  }
  if (countEl) countEl.textContent = selected;
  if (deleteBtn) deleteBtn.hidden = selected === 0;
  const allBtn = document.getElementById('selectAllRowsBtn');
  if (allBtn) { allBtn.hidden = total === 0; allBtn.textContent = selected === total ? 'Bỏ chọn' : `Chọn hết ${total.toLocaleString('vi-VN')} lượt đang lọc`; }
}

function selectAllReportRows(on) {
  _reportSelectedIds = on ? new Set(_reportFiltered.map(r => r.id)) : new Set();
  document.querySelectorAll('.report-row-check').forEach(cb => { cb.checked = on; });
  updateReportSelectionUI();
}
document.getElementById('reportSelectAll')?.addEventListener('change', (e) => selectAllReportRows(e.target.checked));
document.getElementById('selectAllRowsBtn')?.addEventListener('click', () => selectAllReportRows(_reportSelectedIds.size !== _reportFiltered.length));

document.getElementById('deleteSelectedRowsBtn')?.addEventListener('click', () => {
  deleteReportRows([..._reportSelectedIds]);
});

/** Xoá 1 hoặc nhiều lượt làm bài (collection "quiz_results") khỏi Firestore
 * + khỏi 2 mảng cache cục bộ (_reportRawDocs/_reportFiltered), rồi vẽ lại
 * bảng/thống kê/biểu đồ. Cần quyền isAdmin() hoặc isCoordinator() theo
 * firestore.rules — báo lỗi rõ ràng nếu bị từ chối thay vì im lặng. */
let _reportDeleting = false;
async function deleteReportRows(ids) {
  if (!ids.length || _reportDeleting) return;
  const chon = new Set(ids), rows = _reportFiltered.filter(r => chon.has(r.id));
  if (ids.length === 1) {
    if (!confirm('Xoá vĩnh viễn lượt làm bài này? Không thể hoàn tác.')) return;
  } else {
    const ok = await EduXoaNhieu.hoi({
      so: ids.length, ten: 'lượt làm bài',
      mau: rows.map(r => `${r.studentName || 'Ẩn danh'} · ${r.studentClass || '—'} · ${r.testName || '—'} · ${r.score}%`),
      canhBao: ids.length === (_reportRawDocs || []).length ? ['Đây là toàn bộ kết quả đang tải, không chỉ một lớp.'] : [],
    });
    if (!ok) return;
    downloadReportCsv(rows, 'IC3_SaoLuuTruocKhiXoa_');
  }

  const btn = document.getElementById('deleteSelectedRowsBtn'), nhan = btn && btn.innerHTML;
  const tienDo = (n) => { if (btn && ids.length > 1) btn.textContent = `Đang xoá ${n}/${ids.length}…`; };
  /** Bỏ khỏi bảng đúng những lượt máy chủ đã nhận xoá */
  const boKhoiBang = async (xong) => {
    if (!xong.length) return;
    const idSet = new Set(xong);
    _reportRawDocs = (_reportRawDocs || []).filter(d => !idSet.has(d.id));
    // Ghi lại cache tăng dần — nếu không, lần mở trang sau bài vừa xoá lại hiện ra
    // (tải tăng dần chỉ hỏi bài MỚI, không biết bài cũ đã bị xoá).
    const cached = window.EduDataCache ? await window.EduDataCache.getAsync(reportCacheKey(), true) : null;
    saveReportCache(cached ? cached.fetchedAt : 0);
  };
  _reportDeleting = true; if (btn) btn.disabled = true; tienDo(0);
  let done = [];
  try {
    if (window.EduSheetResults && window.EduSheetResults.enabled()) {
      // Đang đọc từ Google Sheet → xoá dòng trong Sheet (Apps Script kiểm tra quyền).
      await window.EduSheetResults.remove(ids, tienDo);
      done = ids;
    } else {
      const db = window.EduFirebase.db;
      while (done.length < ids.length) { // 1 lô Firestore tối đa 500 lệnh
        const lo = ids.slice(done.length, done.length + 400), batch = db.batch();
        lo.forEach(id => batch.delete(db.collection('quiz_results').doc(id)));
        await batch.commit();
        done = done.concat(lo); tienDo(done.length);
      }
    }
    if (ids.length > 1) showToast(`Đã xoá ${ids.length} lượt làm bài`, 'fa-trash');
  } catch (err) {
    console.error('[EduQuiz] Lỗi xoá lượt làm bài:', err);
    done = err.doneIds || done;
    // alert(): hộp thoại của trình duyệt, chỉ hiện chữ thuần
    alert(`Xoá chưa xong${ids.length > 1 ? ` (được ${done.length}/${ids.length} lượt)` : ''}: ` + (window.eduErrorText ? eduErrorText(err) : err.message) + '\n(Cần quyền Admin/Điều phối đào tạo — kiểm tra lại tài khoản đăng nhập.)');
  } finally {
    _reportDeleting = false;
    if (btn) { btn.disabled = false; btn.innerHTML = nhan; }
  }
  await boKhoiBang(done);
  applyReportFiltersAndRender();
}

/** Hiện thông báo lỗi thân thiện thay cho canvas trắng khi Chart.js không tải được
 *  (bị chặn mạng, tracking prevention, adblock...). Không im lặng bỏ qua. */
function showChartLibUnavailable(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !canvas.parentElement) return;
  canvas.style.display = 'none';
  let msg = canvas.parentElement.querySelector('.chart-lib-error');
  if (!msg) {
    msg = document.createElement('div');
    msg.className = 'chart-lib-error chart-empty';
    msg.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:100%;min-height:180px;text-align:center;color:var(--text-muted);font-size:13px;padding:16px;';
    msg.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Không tải được thư viện biểu đồ (Chart.js).<br>Có thể do trình chặn theo dõi (Tracking Prevention), adblock, hoặc mất mạng.' +
      '<button type="button" class="btn-retry-chart" style="margin-top:6px;padding:6px 14px;border-radius:8px;border:1px solid var(--border,#ddd);background:#fff;cursor:pointer;"><i class="fa-solid fa-arrow-rotate-right"></i> Thử lại</button>';
    canvas.parentElement.appendChild(msg);
    msg.querySelector('.btn-retry-chart').addEventListener('click', () => {
      msg.innerHTML = 'Đang thử tải lại…';
      const s = document.createElement('script');
      s.src = 'js/vendor/chart.umd.min.js?lai=' + Date.now();
      s.onload = () => renderReportCharts(_reportFiltered);
      s.onerror = () => { location.reload(); };
      document.body.appendChild(s);
    });
  }
  msg.style.display = 'flex';
}

function hideChartLibUnavailable(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !canvas.parentElement) return;
  canvas.style.display = '';
  const msg = canvas.parentElement.querySelector('.chart-lib-error');
  if (msg) msg.style.display = 'none';
}

// Style tooltip dùng chung cho cả 3 biểu đồ — to hơn, bo góc, đổ bóng nhẹ,
// giống tooltip của các dashboard BI doanh nghiệp (PowerBI/Looker) thay vì
// tooltip mặc định nhỏ/phẳng của Chart.js.
const PROFESSIONAL_TOOLTIP = {
  backgroundColor: 'rgba(20,22,34,.92)',
  titleFont: { weight: '800', size: 13 },
  bodyFont: { size: 12.5 },
  padding: 12,
  cornerRadius: 10,
  displayColors: true,
  boxPadding: 4,
};

function renderReportCharts(rows) {
  if (typeof Chart === 'undefined') {
    // Thư viện chưa tải xong / bị chặn mạng — hiện cảnh báo rõ ràng ở cả 3
    // card thay vì để trắng trơn không rõ lý do (đúng nguyên nhân trong ảnh
    // console: cdnjs.cloudflare.com bị Tracking Prevention chặn).
    ['chartPassFail', 'chartByClass', 'chartTrend'].forEach(showChartLibUnavailable);
    return;
  }
  ['chartPassFail', 'chartByClass', 'chartTrend'].forEach(hideChartLibUnavailable);

  Object.values(_reportCharts).forEach(c => c && c.destroy());
  _reportCharts = {};

  const scores = rows.map(r => r.score).filter(x => typeof x === 'number');
  const passed = scores.filter(s => s >= 70).length;
  const failed = scores.length - passed;

  // 1) Đạt / Chưa đạt — doughnut 3D (xem js/charts-3d.js: plugin edu3dPie tự
  // vẽ thêm "đáy trụ" dày hơn phía dưới). Cần chừa padding-bottom cho phần
  // đáy đó không bị cắt bởi vùng clip mặc định của Chart.js.
  _reportCharts.passFail = new Chart(document.getElementById('chartPassFail'), {
    type: 'doughnut',
    data: {
      labels: ['Đạt (≥70%)', 'Chưa đạt (<70%)'],
      datasets: [{ data: [passed, failed], backgroundColor: ['#21b36b', '#f0483e'], borderWidth: 0, hoverOffset: 10 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      layout: { padding: { bottom: 12 } },
      plugins: {
        legend: { position: 'bottom', labels: { font: { weight: '700' }, padding: 16 } },
        tooltip: PROFESSIONAL_TOOLTIP,
      },
    },
  });

  // 2) Điểm trung bình theo lớp — DÙNG CHUNG EduAnalytics.groupAvgBy() (đúng
  // hàm js/coordinator/charts.js!renderBar() đang dùng để vẽ biểu đồ y hệt
  // ý nghĩa ở Dashboard điều phối/Dashboard giáo viên) thay vì tự nhóm/tính
  // trung bình lại lần nữa ở đây.
  const byClass = window.EduAnalytics.groupAvgBy(rows, 'studentClass');
  const classLabels = Object.keys(byClass).sort();
  const classAverages = classLabels.map(k => Math.round(byClass[k] ?? 0));

  // Bar 3D (plugin edu3dBar tự vẽ thêm mặt bên + nắp trên, xem
  // js/charts-3d.js) — bỏ borderRadius (mặt phẳng bo tròn không khớp được
  // với mặt bên/nắp hình bình hành), chừa padding top/right cho phần khối
  // nhô thêm không bị cắt.
  _reportCharts.byClass = new Chart(document.getElementById('chartByClass'), {
    type: 'bar',
    data: {
      labels: classLabels,
      datasets: [{ label: 'Điểm TB (%)', data: classAverages, backgroundColor: '#4f6bff', maxBarThickness: 56 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      layout: { padding: { top: 16, right: 16 } },
      plugins: { legend: { display: false }, tooltip: PROFESSIONAL_TOOLTIP },
      scales: {
        y: { beginAtZero: true, max: 100, grid: { color: 'rgba(0,0,0,.06)' } },
        x: { grid: { display: false } },
      },
    },
  });

  // 3) Xu hướng điểm trung bình theo ngày — DÙNG CHUNG EduAnalytics.trendByDay()
  // (đúng hàm js/coordinator/charts.js!renderLine() đang dùng) — hàm này gom
  // theo ngày kiểu ISO (yyyy-mm-dd, ổn định để sort tăng dần) rồi trả sẵn
  // {date, avg}, chỉ cần đổi "date" sang định dạng vi-VN để hiển thị nhãn
  // trục X giống hệt bản cũ.
  const dayEntries = window.EduAnalytics.trendByDay(rows)
    .map((e) => ({ day: new Date(e.date).toLocaleDateString('vi-VN'), avg: Math.round(e.avg ?? 0) }));

  // Line "nổi khối" nhẹ (đổ bóng dưới đường viền, xem plugin edu3dLineShadow
  // ở js/charts-3d.js) + gradient đậm dần xuống đáy vùng tô thay vì màu
  // phẳng đơn sắc — trông có chiều sâu hơn mà biểu đồ xu hướng vẫn dễ đọc
  // (khác bar/pie, line 3D thật sự sẽ rối mắt nên không vẽ khối 3D thật).
  _reportCharts.trend = new Chart(document.getElementById('chartTrend'), {
    type: 'line',
    data: {
      labels: dayEntries.map(e => e.day),
      datasets: [{
        label: 'Điểm TB theo ngày (%)',
        data: dayEntries.map(e => e.avg),
        borderColor: '#17b3a3',
        backgroundColor: 'rgba(23,179,163,.14)', // vùng tô 1 màu phẳng (trước: loang dọc)
        fill: true, tension: 0.35, pointRadius: 4, pointHoverRadius: 6,
        pointBackgroundColor: '#17b3a3', pointBorderColor: '#fff', pointBorderWidth: 2,
        borderWidth: 3,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      layout: { padding: { bottom: 10 } },
      plugins: { legend: { display: false }, tooltip: PROFESSIONAL_TOOLTIP },
      scales: {
        y: { beginAtZero: true, max: 100, grid: { color: 'rgba(0,0,0,.06)' } },
        x: { grid: { display: false } },
      },
    },
  });
}

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ========================================
   MANAGE MODAL
   ======================================== */
function openManageModal(id, event) {
  event && event.stopPropagation();
  const set = allSets.find(s => s.id === id);
  if (!set) return;

  const sessions = getSessions().filter(s => s.setId === id);
  document.getElementById('modal-title').innerHTML = `<i class="fa-solid fa-gear"></i> Quản lý – ${escHtml(set.title)}`;
  // Bộ đề tự tạo (lưu ở localStorage) có thêm Sửa/Link/Xoá; đề soạn từ
  // ngân hàng (set.builder, xem js/exam-builder.js) mở lại được trong "Soạn đề".
  const isCustom = !QUIZ_SETS.some(s => s.id === id);
  document.getElementById('modal-footer').innerHTML = `
    ${isCustom ? `<button class="btn-cancel" style="margin-right:auto;color:var(--red-ink);white-space:nowrap" onclick="deleteCustomSet('${id}')"><i class="fa-solid fa-trash"></i> Xoá</button>` : ''}
    ${set.builder ? `<button class="btn-cancel" style="white-space:nowrap" title="Sao chép link làm bài cho học sinh" onclick="EduExamBuilder.copySetLink('${id}')"><i class="fa-solid fa-link"></i> Link</button>
      <button class="btn-save" style="white-space:nowrap" onclick="closeModal();openExamBuilder({ editSetId: '${id}' })"><i class="fa-solid fa-pen"></i> Sửa đề</button>` : ''}
    <button class="btn-cancel" onclick="closeModal()">Đóng</button>`;

  const items = sessions.length === 0
    ? `<div style="text-align:center;color:var(--text-muted);padding:24px 0;">Chưa có học sinh nào làm bài này.</div>`
    : sessions.map((s, i) => {
        // Icon avatar XOAY VÒNG cho mỗi học sinh (chỉ để phân biệt trực quan
        // giữa các hàng, không mang nghĩa gì) — đổi từ emoji (...) sang
        // Font Awesome cho đồng bộ giao diện, tránh cảm giác "vườn thú emoji"
        // thường thấy ở web tự sinh bằng AI.
        const icons = ['fa-face-smile','fa-star','fa-bolt','fa-heart','fa-gem','fa-fire','fa-crown','fa-certificate'];
        const colors = ['#f59e0b','#10b981','#6366f1','#ef4444','#ec4899','#14b8a6','#f97316','#8b5cf6'];
        return `<div class="progress-item">
          <div class="progress-avatar" style="background:${colors[i%colors.length]}22;color:${colors[i%colors.length]}"><i class="fa-solid ${icons[i%icons.length]}"></i></div>
          <div class="progress-info">
            <div class="progress-name">${escHtml(s.studentName)}</div>
            <div class="progress-meta">${escHtml(s.startTime)}</div>
          </div>
          ${s.score !== null
            ? `<div class="progress-score" style="color:#6366f1">${escHtml(s.score)}%</div>`
            : `<form class="progress-score-form" onsubmit="event.preventDefault();recordScore('${String(s.id).replace(/[^\w-]/g, '')}', this.querySelector('input').value)">
                 <input type="number" min="0" max="100" placeholder="%" required>
                 <button type="submit" title="Lưu điểm học sinh này"><i class="fa-solid fa-check"></i> Lưu</button>
               </form>`}
        </div>`;
      }).join('');

  document.getElementById('modal-body').innerHTML = `
    <div style="display:flex;gap:16px;margin-bottom:4px;">
      <div style="background:var(--input-bg);border-radius:10px;padding:12px 18px;flex:1;text-align:center;">
        <div style="font-size:22px;font-weight:900;font-family:'Baloo 2',cursive;">${sessions.length}</div>
        <div style="font-size:11px;font-weight:700;color:var(--text-muted)">Lượt làm</div>
      </div>
      <div style="background:var(--input-bg);border-radius:10px;padding:12px 18px;flex:1;text-align:center;">
        <div style="font-size:22px;font-weight:900;font-family:'Baloo 2',cursive;">${sessions.filter(s=>s.status==='Hoàn thành').length}</div>
        <div style="font-size:11px;font-weight:700;color:var(--text-muted)">Hoàn thành</div>
      </div>
      <div style="background:var(--input-bg);border-radius:10px;padding:12px 18px;flex:1;text-align:center;">
        <div style="font-size:22px;font-weight:900;font-family:'Baloo 2',cursive;">${escHtml(set.questions)}</div>
        <div style="font-size:11px;font-weight:700;color:var(--text-muted)">Câu hỏi</div>
      </div>
    </div>
    <div style="font-weight:800;font-size:13px;color:var(--text-secondary);margin-bottom:6px;">Danh sách học sinh</div>
    <div class="progress-student-list">${items}</div>
  `;

  openModalEl();
}

/* ========================================
   CREATE MODAL
   ======================================== */
function openModal(type) {
  document.getElementById('modal-title').innerHTML = '<i class="fa-solid fa-plus"></i> Tạo bộ đề mới';
  document.getElementById('modal-footer').innerHTML = `
    <button class="btn-cancel" onclick="closeModal()">Huỷ bỏ</button>
    <button class="btn-save" onclick="saveNewSet()"><i class="fa-solid fa-floppy-disk"></i> Lưu bộ đề</button>
  `;
  document.getElementById('modal-body').innerHTML = `
    <div class="form-group">
      <label>Tên bộ đề *</label>
      <input id="newSetName" type="text" placeholder="VD: THCS – Khối 9">
    </div>
    <div class="form-group">
      <label>Cấp học *</label>
      <select id="newSetType">
        <!-- <option> chỉ render được TEXT THUẦN (thẻ <i> Font Awesome bị hiện
             thành chữ nếu nhét vào đây) — bỏ hẳn emoji thay vì để lọt icon "vỡ". -->
        <option value="elementary">Tiểu học</option>
        <option value="middle">THCS</option>
      </select>
    </div>
    <div class="form-group">
      <label>Số câu hỏi</label>
      <input id="newSetQuestions" type="number" min="1" max="200" placeholder="30" value="30">
    </div>
    <div class="form-group">
      <label>Link ôn tập *</label>
      <input id="newSetLink" type="url" placeholder="https://...">
    </div>
    <div class="form-group">
      <label>Biểu tượng (emoji)</label>
      <input id="newSetIcon" type="text" placeholder="🎯" maxlength="2" value="🎯">
    </div>
  `;
  openModalEl();
}

function openModalEl() {
  document.getElementById('modal-overlay').classList.add('open');
}
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  const box = document.getElementById('modal-box');
  if (box) box.className = 'modal'; // bỏ cỡ riêng của hộp vừa đóng (vd Cài đặt đề rộng hơn)
}
function closeModalOnOverlay(e) {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
}

function saveNewSet() {
  const name = document.getElementById('newSetName')?.value?.trim();
  const type = document.getElementById('newSetType')?.value;
  const link = document.getElementById('newSetLink')?.value?.trim();
  const questions = parseInt(document.getElementById('newSetQuestions')?.value || 30);
  const icon = document.getElementById('newSetIcon')?.value?.trim() || '🎯';

  if (!name || !link) {
    alert('Vui lòng nhập đầy đủ Tên bộ đề và Link ôn tập!');
    return;
  }

  const gradients = [
    'linear-gradient(135deg, #CFE3FF 0%, #EAF3FF 100%)',
    'linear-gradient(135deg, #C9F3E6 0%, #E9FBF5 100%)',
    'linear-gradient(135deg, #E4D6FF 0%, #F3EBFF 100%)',
    'linear-gradient(135deg, #D4F5DC 0%, #EEFBF1 100%)',
    'linear-gradient(135deg, #FFECC2 0%, #FFF8E6 100%)',
    'linear-gradient(135deg, #FFDCCF 0%, #FFEFE8 100%)',
  ];

  const newSet = {
    id: 'custom_' + Date.now(),
    title: name,
    subtitle: type === 'elementary' ? 'IC3 GS5 – Tiểu học' : 'IC3 GS5 – THCS',
    questions: questions || 30,
    type: type,
    icon: icon,
    coverGradient: gradients[Math.floor(Math.random() * gradients.length)],
    link: link
  };

  // Save to localStorage — bộ nhớ đầy / bản lưu hỏng: báo rõ, giữ hộp thoại (trước: ném lỗi giữa chừng, mất bộ đề vừa soạn)
  const saved = readCustomSets();
  saved.push(newSet);
  if (!writeCustomSets(saved)) return;

  allSets = loadSets();
  renderCards();
  closeModal();
  showToast('Đã tạo bộ đề: ' + name, 'fa-circle-check');
}

/** Bộ đề tự soạn trên máy. Bản lưu hỏng (sửa tay / ghi dở) → cất nguyên văn sang ic3_custom_sets_hong để còn cứu, trả []. */
function readCustomSets() {
  const raw = localStorage.getItem('ic3_custom_sets');
  try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; }
  catch (e) { try { localStorage.setItem('ic3_custom_sets_hong', raw); } catch (e2) { /* bỏ qua */ } return []; }
}
function writeCustomSets(list) {
  try { localStorage.setItem('ic3_custom_sets', JSON.stringify(list)); return true; }
  catch (e) { showToast('Không lưu được: bộ nhớ trình duyệt đầy — xoá bớt bộ đề cũ hoặc dữ liệu web rồi thử lại', 'fa-triangle-exclamation'); return false; }
}

/* ========================================
   TOAST NOTIFICATION
   ======================================== */
/** iconClass: tên icon Font Awesome (vd "fa-circle-check") — "toast-text"
 * vẫn dùng textContent (KHÔNG innerHTML) vì msg có thể chứa tên bộ đề/học
 * sinh do người dùng tự gõ, an toàn hơn là escape tay mỗi lần gọi; icon
 * vì vậy phải là 1 <i> RIÊNG (không nhét vào chuỗi msg) mới hiện được. */
function showToast(msg, iconClass) {
  const toast = document.getElementById('session-toast');
  const iconEl = toast.querySelector('.toast-icon i');
  if (iconEl) {
    // Icon đứng yên (trước: fa-bounce nhún khi thành công, xem giao diện phẳng).
    iconEl.className = 'fa-solid ' + (iconClass || 'fa-circle-info');
  }
  document.getElementById('toast-text').textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

/* ========================================
   NAVIGATION
   ======================================== */
// 3 giá trị TĨNH, tự viết (không nội suy dữ liệu người dùng) nên an toàn
// gán qua innerHTML — cần innerHTML (thay vì textContent như code cũ) để
// thẻ <i> Font Awesome bên trong thật sự RENDER thành icon.
const SECTION_TITLES = {
  'overview': '<i class="fa-solid fa-chart-line"></i> Tổng quan',
  'my-sets': '<i class="fa-solid fa-book-open"></i> Bộ đề của tôi',
  'builder': '<i class="fa-solid fa-file-pen"></i> Soạn đề',
  'reports': '<i class="fa-solid fa-chart-column"></i> Kết quả',
  'settings': '<i class="fa-solid fa-gear"></i> Cài đặt hệ thống'
};

/* Mở tab "Soạn đề" (js/exam-builder.js) — từ nút "Soạn đề mới" ({fresh:true})
   hoặc "Sửa đề" trong modal Quản lý ({editSetId}). */
let _builderOpenOpts = null;
function openExamBuilder(opts) {
  _builderOpenOpts = opts || {};
  document.getElementById('navBuilder')?.click();
}

/** Đọc lại bộ đề tự tạo từ localStorage rồi vẽ lại carousel (gọi sau khi lưu đề). */
function refreshSetsFromStorage() {
  allSets = loadSets();
  renderCards();
}

function deleteCustomSet(id) {
  const set = allSets.find(s => s.id === id);
  if (!set || !confirm(`Xoá bộ đề "${set.title}"? Link làm bài đã gửi cho học sinh vẫn dùng được, chỉ mất khỏi danh sách này.`)) return;
  const saved = readCustomSets().filter(s => s.id !== id);
  if (!writeCustomSets(saved)) return;
  refreshSetsFromStorage();
  closeModal();
  showToast('Đã xoá bộ đề: ' + set.title, 'fa-trash');
}

document.querySelectorAll('.nav-item[data-section]').forEach(item => {
  // Mục chuyển mục là <div> → cho bấm được bằng bàn phím (Tab rồi Enter/Space) như nút thật.
  item.tabIndex = 0;
  item.setAttribute('role', 'button');
  item.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); }
  });
  item.addEventListener('click', () => {
    const section = item.dataset.section;

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));

    item.classList.add('active');
    if (section === 'builder') document.getElementById('navMySets')?.classList.add('active'); // Soạn đề thuộc Bộ đề
    document.getElementById('section-' + section).classList.add('active');
    document.getElementById('topbar-title').innerHTML = SECTION_TITLES[section];

    if (section === 'reports') updateReportTab();
    if (section === 'builder') { window.EduExamBuilder?.show(_builderOpenOpts || {}); _builderOpenOpts = null; }

    // Close sidebar on mobile
    if (window.innerWidth <= 900) closeSidebar();
  });
});

/* ========================================
   THEME TOGGLE
   ======================================== */
document.getElementById('themeToggle').addEventListener('click', toggleTheme);

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  localStorage.setItem('ic3_theme', isDark ? 'light' : 'dark');
  const sd = document.getElementById('settingsDark');
  if (sd) sd.classList.toggle('on', !isDark);
}

function toggleThemeFromSettings(btn) {
  btn.classList.toggle('on');
  const isDark = btn.classList.contains('on');
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  localStorage.setItem('ic3_theme', isDark ? 'dark' : 'light');
}

// Restore theme
(function() {
  const saved = localStorage.getItem('ic3_theme');
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
    const sd = document.getElementById('settingsDark');
    if (sd && saved === 'dark') sd.classList.add('on');
  }
})();

/* ========================================
   SIDEBAR — TOGGLE (điện thoại: trượt ẩn/hiện off-canvas kiểu cũ; desktop:
   thu gọn còn dải icon 76px, xem khối ".collapsed" trong css/dashboard.css)
   ======================================== */
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (window.matchMedia('(max-width: 900px)').matches) {
    sidebar.classList.toggle('open');
    document.getElementById('sidebar-overlay').classList.toggle('open');
    return;
  }
  sidebar.classList.toggle('collapsed');
  document.getElementById('main-wrapper').classList.toggle('sidebar-collapsed');
  try {
    localStorage.setItem('ic3_sidebar_collapsed', sidebar.classList.contains('collapsed') ? '1' : '0');
  } catch (e) { /* localStorage có thể bị chặn — bỏ qua, không ảnh hưởng chức năng */ }
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}
document.getElementById('sidebar-overlay').addEventListener('click', closeSidebar);

// Nhớ lại trạng thái thu gọn desktop giữa các lần vào trang (không áp
// dụng cho điện thoại — .open off-canvas luôn bắt đầu đóng mỗi lần nạp
// trang, không cần nhớ).
(function restoreSidebarCollapsed() {
  try {
    if (localStorage.getItem('ic3_sidebar_collapsed') === '1' && window.matchMedia('(min-width: 901px)').matches) {
      document.getElementById('sidebar').classList.add('collapsed');
      document.getElementById('main-wrapper').classList.add('sidebar-collapsed');
    }
  } catch (e) { /* ignore */ }
})();

/* ========================================
   EXPORT REPORT — xuất CSV từ dữ liệu Firestore thật (đã áp bộ lọc hiện tại)
   ======================================== */
/**
 * Escape 1 ô CSV — 2 lỗi thật đã sửa cùng lúc:
 *   1) Bản cũ KHÔNG escape dấu " lồng bên trong giá trị (khác với
 *      quiz-engine.js đã có .replace(/"/g,'""')) — 1 giá trị chứa dấu "
 *      (vd tên bộ đề gõ tự do) sẽ làm VỠ cấu trúc CSV từ ô đó trở đi.
 *   2) Không chống CSV/Formula Injection — Excel/Sheets có thể THỰC THI
 *      nội dung ô bắt đầu bằng =, +, -, @ như công thức khi mở file.
 *      Thêm dấu nháy đơn phía trước để ép hiển thị dạng văn bản thuần
 *      (khuyến nghị OWASP CSV Injection Prevention).
 */
function _csvSafeCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s.replace(/"/g, '""');
}
function exportReport() {
  const rows = _reportFiltered;
  if (!rows || rows.length === 0) { alert('Chưa có dữ liệu để xuất (theo bộ lọc hiện tại)!'); return; }
  downloadReportCsv(rows, 'IC3_BaoCao_');
  showToast('Đã xuất báo cáo CSV!', 'fa-download');
}
function downloadReportCsv(rows, tenFile) {
  const csv = ['Học sinh,Lớp,Trường,Bộ đề,Thời gian nộp,Điểm (%),Đúng/Tổng,Trạng thái',
    ...rows.map(r => {
      const dateStr = new Date(r.submittedAtMs).toLocaleString('vi-VN');
      const status = r.integrityOk !== false ? 'Hợp lệ' : 'Nghi vấn: ' + (r.flags || []).join('; ');
      return [r.studentName || '', r.studentClass || '', r.studentSchool || '', r.testName || '',
        dateStr, r.score ?? '', `${r.correct ?? ''}/${r.total ?? ''}`, status]
        .map(v => `"${_csvSafeCell(v)}"`).join(',');
    })
  ].join('\n');
  const blob = new Blob(['\ufeff' + csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = tenFile + new Date().toLocaleDateString('vi-VN').replace(/\//g,'_') + '.csv';
  a.click();
}

function clearAllData() {
  if (!confirm('Xoá TOÀN BỘ dữ liệu phiên? Hành động này không thể hoàn tác!')) return;
  localStorage.removeItem('ic3_sessions');
  localStorage.removeItem('ic3_custom_sets');
  allSets = loadSets();
  renderCards();
  updateReportTab();
  if (typeof renderLocalDataInfo === 'function') renderLocalDataInfo();
  showToast('Đã xoá toàn bộ dữ liệu!', 'fa-trash');
}

/* ========================================
   INIT
   ======================================== */
renderCards();
// Báo cáo (Firestore) chỉ được tải khi vào tab "Báo cáo kết quả" (xem
// listener .nav-item ở trên) — vừa tránh gọi Firestore trước khi đăng
// nhập hoàn tất, vừa đỡ tốn quota khi người dùng không xem tab này.
