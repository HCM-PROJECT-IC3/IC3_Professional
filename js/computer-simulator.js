/* ════════════════════════════════════════════════════════════
   js/computer-simulator.js — trò "Máy Tính Ảo".
   Học sinh thao tác trên 1 "máy tính ảo" (cây thư mục
   mô phỏng) để hoàn thành nhiệm vụ: Tạo thư mục, Đổi tên, Di chuyển,
   Sao chép, Xoá, Tìm kiếm file — đúng các kỹ năng "File Management"
   thuộc chủ đề IC3 "1. Căn bản về công nghệ" / "3. Quản lý thông tin".

   PHẠM VI (có chủ đích, không code hết cùng lúc): chỉ 6 thao
   tác quản lý TỆP TIN mà spec liệt kê (Create Folder/Rename/Move/Copy/
   Delete/Search) — đây cũng chính là VÍ DỤ MISSION mẫu trong yêu cầu
   gốc (IC3 → Level 1 → Documents/Images). 4 thao tác còn lại
   (Download/Upload/Open Browser/Email/Password management) cần mô
   phỏng ứng dụng khác hẳn (trình duyệt/hộp thư) — để lại cho 1 phase
   mở rộng sau, không ép vào chung 1 file.

   Kiến trúc chia 2 lớp rõ ràng:
   - FS: các hàm THUẦN (pure) thao tác trên cây thư mục trong bộ nhớ —
     không đụng DOM, test độc lập được bằng Node thường (xem cách file
     này được require trong môi trường test).
   - UI: state + render + event handler, chỉ gọi vào FS, không tự ý
     thao tác trực tiếp lên cây.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  // ────────────────────────────────────────────────────────────
  // LỚP FS — thao tác cây thư mục thuần, không phụ thuộc DOM.
  // ────────────────────────────────────────────────────────────
  var FS = {};
  var _idCounter = 1;
  function _nextId() { return 'n' + (_idCounter++); }

  FS.folder = function (name, children) {
    return { id: _nextId(), name: name, type: 'folder', children: children || [] };
  };
  FS.file = function (name) {
    return { id: _nextId(), name: name, type: 'file' };
  };

  /** Nhân bản sâu 1 node, sinh id MỚI cho toàn bộ cây con (dùng khi Sao chép). */
  FS.cloneDeep = function (node) {
    var copy = { id: _nextId(), name: node.name, type: node.type };
    if (node.type === 'folder') copy.children = node.children.map(FS.cloneDeep);
    return copy;
  };

  FS.findById = function (root, id) {
    if (root.id === id) return root;
    if (root.type !== 'folder') return null;
    for (var i = 0; i < root.children.length; i++) {
      var found = FS.findById(root.children[i], id);
      if (found) return found;
    }
    return null;
  };

  /** Tìm node cha trực tiếp chứa node có id cho trước (null nếu id là root hoặc không tìm thấy). */
  FS.findParentOf = function (root, id) {
    if (root.type !== 'folder') return null;
    for (var i = 0; i < root.children.length; i++) {
      if (root.children[i].id === id) return root;
      var found = FS.findParentOf(root.children[i], id);
      if (found) return found;
    }
    return null;
  };

  FS.findChildByName = function (folderNode, name) {
    if (!folderNode || folderNode.type !== 'folder') return null;
    for (var i = 0; i < folderNode.children.length; i++) {
      if (folderNode.children[i].name === name) return folderNode.children[i];
    }
    return null;
  };

  /** Đi theo 1 đường dẫn tên thư mục từ root (vd. ['IC3','Level 1']) → trả node cuối hoặc null. */
  FS.findByPath = function (root, pathNames) {
    var cur = root;
    for (var i = 0; i < pathNames.length; i++) {
      cur = FS.findChildByName(cur, pathNames[i]);
      if (!cur) return null;
    }
    return cur;
  };

  /** true nếu node `id` nằm trong (hoặc chính là) cây con của `node` — dùng để chặn Di chuyển 1 thư mục vào chính nó/con cháu nó. */
  FS._containsId = function (node, id) {
    if (!node || !node.id) return false;
    if (node.id === id) return true;
    if (node.type !== 'folder') return false;
    for (var i = 0; i < node.children.length; i++) {
      if (FS._containsId(node.children[i], id)) return true;
    }
    return false;
  };

  FS.removeNode = function (root, id) {
    var parent = FS.findParentOf(root, id);
    if (!parent) return false;
    var idx = parent.children.findIndex(function (c) { return c.id === id; });
    if (idx === -1) return false;
    parent.children.splice(idx, 1);
    return true;
  };

  FS.addChild = function (folderNode, node) {
    folderNode.children.push(node);
  };

  FS.renameNode = function (node, newName) {
    node.name = newName;
  };

  /** Tên chưa ai dùng trong thư mục: "Anh.png" đã có thì thành "Anh (2).png". */
  FS.freeName = function (folderNode, name) {
    var m = /^(.+)(\.[^.]+)$/.exec(name) || ['', name, ''], out = name, n = 2;
    while (FS.findChildByName(folderNode, out)) out = m[1] + ' (' + (n++) + ')' + m[2];
    return out;
  };

  /** Tìm tất cả node (file+folder) có tên khớp 1 phần, không phân biệt hoa/thường — trả kèm đường dẫn hiển thị. Root ảo ("Máy tính của tôi") không bao giờ được tính là kết quả — chỉ tìm trong `root.children` trở xuống. */
  FS.searchAll = function (root, query) {
    var q = (query || '').trim().toLowerCase();
    var results = [];
    if (!q) return results;
    function walk(node, path) {
      if (node.name.toLowerCase().indexOf(q) !== -1) {
        results.push({ node: node, path: path.length ? path.join(' / ') : '/' });
      }
      if (node.type === 'folder') {
        node.children.forEach(function (child) { walk(child, path.concat([node.name])); });
      }
    }
    root.children.forEach(function (child) { walk(child, []); });
    return results;
  };

  // ────────────────────────────────────────────────────────────
  // 5 NHIỆM VỤ — mỗi nhiệm vụ tự dựng cây ban đầu + tự kiểm tra kết
  // quả bằng hàm `check(root)` RIÊNG (không dùng 1 thuật toán so
  // sánh cây cứng nhắc chung, vì tiêu chí đúng/sai của mỗi nhiệm vụ
  // khác nhau — có nhiệm vụ cần "còn tồn tại", có nhiệm vụ cần
  // "không còn tồn tại nữa").
  // ────────────────────────────────────────────────────────────
  function buildInitial1() {
    return FS.folder('Máy tính của tôi', [
      FS.file('Ghi_chu.txt'),
      FS.folder('Anh', []),
    ]);
  }
  function buildInitial2() {
    return FS.folder('Máy tính của tôi', [
      FS.file('Ghi_chu.txt'),
    ]);
  }
  function buildInitial3() {
    return FS.folder('Máy tính của tôi', [
      FS.file('BaoCao(1).docx'),
      FS.file('Anh_bia.png'),
      FS.folder('Documents', []),
    ]);
  }
  function buildInitial4() {
    return FS.folder('Máy tính của tôi', [
      FS.folder('Images', [FS.file('Logo_Truong.png')]),
      FS.folder('Backup', []),
    ]);
  }
  function buildInitial5() {
    return FS.folder('Máy tính của tôi', [
      FS.file('notes.txt'),
      FS.file('temp1.tmp'),
      FS.file('temp2.tmp'),
      FS.file('cache.tmp'),
      FS.folder('Documents', []),
    ]);
  }

  var MISSIONS = [
    {
      id: 'mission-1',
      title: 'Tạo thư mục bài tập',
      instruction: 'Tạo 1 thư mục mới tên chính xác "Bai_Tap" ngay trong "Máy tính của tôi" (thư mục gốc).',
      buildInitial: buildInitial1,
      check: function (root) {
        var f = FS.findChildByName(root, 'Bai_Tap');
        if (!f) return { passed: false, message: 'Chưa tìm thấy thư mục "Bai_Tap" ở thư mục gốc.' };
        if (f.type !== 'folder') return { passed: false, message: '"Bai_Tap" phải là thư mục, không phải tệp.' };
        return { passed: true, message: 'Đã tạo đúng thư mục "Bai_Tap".' };
      },
    },
    {
      id: 'mission-2',
      title: 'Tạo cấu trúc thư mục lồng nhau',
      instruction: 'Tạo cấu trúc: IC3 → Level 1 → (2 thư mục con: Documents và Images).',
      buildInitial: buildInitial2,
      check: function (root) {
        var ic3 = FS.findChildByName(root, 'IC3');
        if (!ic3 || ic3.type !== 'folder') return { passed: false, message: 'Chưa có thư mục "IC3" ở gốc.' };
        var level1 = FS.findChildByName(ic3, 'Level 1');
        if (!level1 || level1.type !== 'folder') return { passed: false, message: 'Trong "IC3" chưa có thư mục con "Level 1".' };
        var docs = FS.findChildByName(level1, 'Documents');
        var imgs = FS.findChildByName(level1, 'Images');
        if (!docs || docs.type !== 'folder') return { passed: false, message: 'Trong "Level 1" chưa có thư mục con "Documents".' };
        if (!imgs || imgs.type !== 'folder') return { passed: false, message: 'Trong "Level 1" chưa có thư mục con "Images".' };
        return { passed: true, message: 'Cấu trúc IC3 → Level 1 → (Documents, Images) đã đúng.' };
      },
    },
    {
      id: 'mission-3',
      title: 'Đổi tên và sắp xếp file',
      instruction: 'Đổi tên tệp "BaoCao(1).docx" thành "BaoCao_Cuoi_Ky.docx", sau đó di chuyển tệp đó vào thư mục "Documents".',
      buildInitial: buildInitial3,
      check: function (root) {
        var stillOld = FS.findChildByName(root, 'BaoCao(1).docx');
        if (stillOld) return { passed: false, message: 'Tệp "BaoCao(1).docx" (tên cũ) vẫn còn ở thư mục gốc: cần đổi tên rồi di chuyển hẳn đi.' };
        var docs = FS.findChildByName(root, 'Documents');
        if (!docs || docs.type !== 'folder') return { passed: false, message: 'Thiếu thư mục "Documents" ở gốc.' };
        var renamed = FS.findChildByName(docs, 'BaoCao_Cuoi_Ky.docx');
        if (!renamed) return { passed: false, message: 'Chưa thấy tệp "BaoCao_Cuoi_Ky.docx" trong thư mục "Documents".' };
        var pic = FS.findChildByName(root, 'Anh_bia.png');
        if (!pic) return { passed: false, message: '"Anh_bia.png" không được di chuyển/xoá khỏi thư mục gốc.' };
        return { passed: true, message: 'Đã đổi tên và di chuyển đúng tệp vào Documents.' };
      },
    },
    {
      id: 'mission-4',
      title: 'Sao lưu ảnh quan trọng',
      instruction: 'Sao chép tệp "Logo_Truong.png" từ thư mục "Images" sang thư mục "Backup" (giữ nguyên bản gốc trong Images).',
      buildInitial: buildInitial4,
      check: function (root) {
        var images = FS.findChildByName(root, 'Images');
        var backup = FS.findChildByName(root, 'Backup');
        if (!images || !backup) return { passed: false, message: 'Thiếu thư mục "Images" hoặc "Backup" ở gốc.' };
        var origStillThere = FS.findChildByName(images, 'Logo_Truong.png');
        if (!origStillThere) return { passed: false, message: 'Bản gốc "Logo_Truong.png" trong "Images" đã biến mất: việc này cần sao chép (giữ bản gốc), không phải di chuyển.' };
        var copyThere = FS.findChildByName(backup, 'Logo_Truong.png');
        if (!copyThere) return { passed: false, message: 'Chưa thấy "Logo_Truong.png" trong thư mục "Backup".' };
        return { passed: true, message: 'Đã sao chép đúng, giữ nguyên bản gốc trong Images.' };
      },
    },
    {
      id: 'mission-5',
      title: 'Dọn dẹp file rác',
      instruction: 'Dùng công cụ Tìm kiếm để tìm tất cả tệp có đuôi ".tmp", sau đó xoá toàn bộ chúng. Giữ lại "notes.txt" và thư mục "Documents".',
      buildInitial: buildInitial5,
      check: function (root) {
        var stillHasTmp = root.children.some(function (c) { return c.type === 'file' && /\.tmp$/i.test(c.name); });
        if (stillHasTmp) return { passed: false, message: 'Vẫn còn ít nhất 1 tệp ".tmp" chưa được xoá.' };
        var notes = FS.findChildByName(root, 'notes.txt');
        if (!notes) return { passed: false, message: '"notes.txt" đã bị xoá nhầm: chỉ được xoá tệp ".tmp".' };
        var docs = FS.findChildByName(root, 'Documents');
        if (!docs) return { passed: false, message: 'Thư mục "Documents" đã bị xoá nhầm: chỉ được xoá tệp ".tmp".' };
        return { passed: true, message: 'Đã dọn sạch toàn bộ tệp rác, không xoá nhầm gì khác.' };
      },
    },
  ];

  global.EduComputerSim = global.EduComputerSim || {};
  global.EduComputerSim.FS = FS;
  global.EduComputerSim.MISSIONS = MISSIONS;

  // ────────────────────────────────────────────────────────────
  // LỚP UI — màn hình máy tính: cửa sổ quản lý tệp, cây thư mục bên
  // trái, Thùng rác, thanh tác vụ. Kéo thả, bấm chuột phải, F2, Delete
  // như máy thật; nút trên thanh công cụ làm được mọi việc (điện thoại).
  // Chỉ chạy khi có DOM (phần FS/MISSIONS ở trên vẫn require được khi test).
  // ────────────────────────────────────────────────────────────
  if (typeof document === 'undefined') return;

  var state = {
    root: null,
    currentFolderId: null,
    selectedId: null,
    mission: null,
    creatingFolder: false,
    renamingId: null,
    pendingAction: null, // 'move' | 'copy' — đang mở hộp chọn thư mục đích
    submitted: false,
    sessionStartedAtMs: 0,
    mistakeCount: 0,
    bin: [],             // Thùng rác: [{ node, parentId }]
    inBin: false,        // đang xem Thùng rác
    dragId: null,
    newId: null,         // mục vừa tạo/chép tới: hiện lên có chuyển động
  };

  var el = {};
  function qs(id) { return document.getElementById(id); }
  function still() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  function cacheEls() {
    ['MissionTitle', 'MissionInstruction', 'RestartBtn', 'Breadcrumb', 'Content', 'NewFolderBtn', 'RenameBtn', 'MoveBtn', 'CopyBtn', 'DeleteBtn',
      'RestoreBtn', 'SearchInput', 'SearchResults', 'CheckBtn', 'Feedback', 'MissionOverlay', 'MissionList', 'PickerOverlay', 'PickerTree', 'PickerConfirmBtn',
      'PickerCancelBtn', 'PickerTitle', 'ResultOverlay', 'ResultTitle', 'ResultDesc', 'NextMissionBtn', 'Tree', 'Bin', 'Menu', 'Status', 'Clock', 'Window', 'WindowTitle', 'UpBtn']
      .forEach(function (k) { el[k.charAt(0).toLowerCase() + k.slice(1)] = qs('cs' + k); });
  }

  // ── Biểu tượng tệp, thư mục: hình phẳng tự vẽ, phân biệt theo đuôi tệp như máy thật ──
  var FOLDER = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 6h15l4 5h23v25H3z" fill="#c98f1f"/><path d="M3 14h42v22H3z" fill="#f2c14e"/></svg>';
  function icon(node) {
    if (node.type === 'folder') return FOLDER;
    var ext = (/\.([a-z0-9]+)$/i.exec(node.name) || ['', ''])[1].toLowerCase();
    var page = '<path d="M8 2h22l10 10v34H8z" fill="#ffffff" stroke="#3d4a59" stroke-width="2"/><path d="M30 2v10h10" fill="#dfe6ed" stroke="#3d4a59" stroke-width="2"/>';
    var lines = '<path d="M14 18h20M14 24h20M14 30h13" stroke="#8593a3" stroke-width="2.4"/>';
    var body = /^(png|jpg|jpeg|gif)$/.test(ext) ? '<path d="M13 17h22v17H13z" fill="#b9dcf2"/><path d="M13 34l7-9 5 5 4-4 6 8z" fill="#4f9a62"/><circle cx="30" cy="21" r="2.4" fill="#f2c14e"/>' : lines;
    var color = { docx: '#2f6fb3', txt: '#5d6b7a', tmp: '#9a5b12' }[ext] || '#2b7d4b';
    return '<svg viewBox="0 0 48 48" aria-hidden="true">' + page + body + (ext ? '<path d="M4 36h' + (ext.length * 6 + 8) + 'v10H4z" fill="' + color + '"/><text x="8" y="44" font-size="8.5" font-weight="700" fill="#ffffff">' + ext.toUpperCase() + '</text>' : '') + '</svg>';
  }

  function say(text, wrong) {
    el.feedback.textContent = text || '';
    el.feedback.className = 'cs-feedback' + (wrong ? ' is-wrong' : '');
  }

  function buildMissionOverlay() {
    el.missionList.innerHTML = '';
    MISSIONS.forEach(function (m) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cs-mission-btn';
      btn.textContent = m.title;
      btn.addEventListener('click', function () { startMission(m); });
      el.missionList.appendChild(btn);
    });
  }

  function startMission(missionDef) {
    state.mission = missionDef;
    state.root = missionDef.buildInitial();
    state.currentFolderId = state.root.id;
    state.selectedId = null;
    state.submitted = false;
    state.mistakeCount = 0;
    state.bin = []; state.inBin = false; state.creatingFolder = false; state.renamingId = null;
    state.sessionStartedAtMs = Date.now();
    if (window.EduMiniArena) EduMiniArena.live(0); // Đấu trường: bắt đầu tính thưởng tốc độ

    el.missionOverlay.hidden = true;
    el.resultOverlay.hidden = true;
    el.missionTitle.textContent = missionDef.title;
    el.missionInstruction.textContent = missionDef.instruction;
    say('');
    el.searchInput.value = '';
    el.searchResults.innerHTML = '';
    render();
    if (!still() && el.window.animate) el.window.animate([{ transform: 'translateY(40px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }

  function currentFolder() {
    // Thư mục đang mở vừa bị xoá (vd xoá từ ô Tìm kiếm) → quay về gốc thay vì vẽ lỗi.
    var f = FS.findById(state.root, state.currentFolderId);
    if (!f) { state.currentFolderId = state.root.id; f = state.root; }
    return f;
  }
  function openFolder(id) {
    state.currentFolderId = id; state.inBin = false; state.selectedId = null; state.renamingId = null;
    render();
  }
  function openBin() {
    if (!state.root) return;
    state.inBin = true; state.selectedId = null; state.renamingId = null; state.creatingFolder = false;
    render();
  }

  function render() {
    if (!state.root) return; // chưa chọn nhiệm vụ (nút bấm bằng bàn phím xuyên lớp phủ)
    closeMenu();
    renderTree();
    renderBreadcrumb();
    renderContent();
    updateToolbarState();
    state.newId = null;
  }

  function pathToFolder(id) {
    // Trả mảng node từ root tới id (bao gồm cả 2 đầu).
    var chain = [];
    (function walk(node, acc) {
      var next = acc.concat([node]);
      if (node.id === id) { chain = next; return true; }
      return node.type === 'folder' && node.children.some(function (c) { return walk(c, next); });
    })(state.root, []);
    return chain;
  }

  function renderTree() {
    el.tree.innerHTML = '';
    (function walk(node, depth) {
      if (node.type !== 'folder') return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-tree-row' + (!state.inBin && node.id === state.currentFolderId ? ' is-open' : '');
      b.style.paddingLeft = (8 + depth * 14) + 'px';
      b.dataset.folder = node.id;
      b.innerHTML = FOLDER + '<span>' + escapeHtml(node.name) + '</span>';
      b.addEventListener('click', function () { openFolder(node.id); });
      dropTarget(b, node.id);
      el.tree.appendChild(b);
      node.children.forEach(function (c) { walk(c, depth + 1); });
    })(state.root, 0);
    el.bin.classList.toggle('has-items', state.bin.length > 0);
    el.bin.classList.toggle('is-open', state.inBin);
    el.bin.querySelector('b').textContent = state.bin.length ? 'Thùng rác (' + state.bin.length + ')' : 'Thùng rác';
  }

  function renderBreadcrumb() {
    el.breadcrumb.innerHTML = '';
    var chain = state.inBin ? [] : pathToFolder(state.currentFolderId);
    el.windowTitle.textContent = state.inBin ? 'Thùng rác' : chain[chain.length - 1].name;
    el.upBtn.disabled = !state.inBin && chain.length < 2;
    if (state.inBin) { el.breadcrumb.textContent = 'Thùng rác'; return; }
    chain.forEach(function (node, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-breadcrumb-item';
      b.textContent = node.name;
      b.addEventListener('click', function () { openFolder(node.id); });
      el.breadcrumb.appendChild(b);
      if (idx < chain.length - 1) {
        var sep = document.createElement('span');
        sep.className = 'cs-breadcrumb-sep';
        sep.textContent = '›';
        el.breadcrumb.appendChild(sep);
      }
    });
  }

  function viewNodes() {
    if (state.inBin) return state.bin.map(function (b) { return b.node; });
    return currentFolder().children.slice().sort(function (a, b) {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, 'vi');
    });
  }

  function renderContent() {
    var nodes = viewNodes();
    el.content.innerHTML = '';
    nodes.forEach(function (node) { el.content.appendChild(renderItem(node)); });
    if (state.creatingFolder) el.content.appendChild(renderNewFolderInput());
    if (!nodes.length && !state.creatingFolder) {
      var p = document.createElement('p');
      p.className = 'cs-empty';
      p.textContent = state.inBin ? 'Thùng rác đang trống.' : 'Thư mục này đang trống.';
      el.content.appendChild(p);
    }
    el.status.textContent = nodes.length + ' mục';
  }

  /** Ô nhập tên: Enter hoặc bấm ra ngoài là xong, Esc là bỏ; chỉ chốt đúng 1 lần (gỡ ô khỏi trang cũng phát blur). */
  function nameInput(value, onDone) {
    var input = document.createElement('input'), done = false;
    input.type = 'text';
    input.className = 'cs-rename-input';
    input.value = value;
    input.setAttribute('aria-label', 'Tên');
    function end(ok) { if (done) return; done = true; onDone(ok ? input.value.trim() : ''); }
    input.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') end(true);
      if (e.key === 'Escape') end(false);
    });
    input.addEventListener('blur', function () { end(true); });
    setTimeout(function () {
      input.focus();
      var dot = value.lastIndexOf('.'); // tệp: bôi phần tên, chừa đuôi như máy thật
      input.setSelectionRange(0, dot > 0 ? dot : value.length);
    }, 0);
    return input;
  }

  function renderItem(node) {
    var item = document.createElement('div');
    item.className = 'cs-item' + (node.id === state.selectedId ? ' is-selected' : '') + (node.id === state.newId ? ' is-new' : '');
    item.dataset.id = node.id;
    item.innerHTML = '<div class="cs-item-icon">' + icon(node) + '</div>';

    if (state.renamingId === node.id) {
      item.appendChild(nameInput(node.name, function (val) {
        state.renamingId = null;
        if (val && val !== node.name) {
          if (FS.findChildByName(currentFolder(), val)) say('Trong thư mục này đã có mục tên "' + val + '".', true);
          else { FS.renameNode(node, val); say('Đã đổi tên thành "' + val + '".'); }
        }
        render();
      }));
      return item;
    }

    item.insertAdjacentHTML('beforeend', '<div class="cs-item-name">' + escapeHtml(node.name) + '</div>');
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', (node.type === 'folder' ? 'Thư mục ' : 'Tệp ') + node.name);
    function choose() {
      state.selectedId = node.id;
      el.content.querySelectorAll('.cs-item').forEach(function (x) { x.classList.toggle('is-selected', x === item); });
      updateToolbarState();
    }
    item.addEventListener('click', choose);
    item.addEventListener('focus', choose);
    item.addEventListener('contextmenu', function (e) { e.preventDefault(); e.stopPropagation(); choose(); openMenu(e.clientX, e.clientY, node); });
    if (state.inBin) return item;
    if (node.type === 'folder') {
      item.addEventListener('dblclick', function () { openFolder(node.id); });
      dropTarget(item, node.id);
    }
    item.draggable = true;
    item.addEventListener('dragstart', function (e) {
      state.dragId = node.id; choose();
      e.dataTransfer.effectAllowed = 'copyMove';
      e.dataTransfer.setData('text/plain', node.name);
      item.classList.add('is-dragging');
    });
    item.addEventListener('dragend', function () { state.dragId = null; item.classList.remove('is-dragging'); });
    return item;
  }

  function renderNewFolderInput() {
    var item = document.createElement('div');
    item.className = 'cs-item is-editing';
    item.innerHTML = '<div class="cs-item-icon">' + FOLDER + '</div>';
    item.appendChild(nameInput('Thư mục mới', function (val) {
      state.creatingFolder = false;
      if (val) {
        var parent = currentFolder();
        if (FS.findChildByName(parent, val)) say('Trong thư mục này đã có mục tên "' + val + '".', true);
        else {
          var f = FS.folder(val, []);
          FS.addChild(parent, f);
          state.newId = f.id; state.selectedId = f.id;
          say('Đã tạo thư mục "' + val + '".');
        }
      }
      render();
    }));
    return item;
  }

  function escapeHtml(s) {
    var d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  function updateToolbarState() {
    var off = !state.selectedId || state.inBin;
    [el.renameBtn, el.moveBtn, el.copyBtn, el.deleteBtn].forEach(function (b) { b.disabled = off; });
    el.newFolderBtn.disabled = state.inBin;
    el.restoreBtn.hidden = !state.inBin;
    el.restoreBtn.disabled = !state.selectedId;
  }

  // ── Di chuyển, sao chép, xoá, khôi phục ──

  /** Hình mục bay từ chỗ cũ tới nơi đến (thư mục, hàng trong cây hoặc Thùng rác). */
  function fly(node, to) {
    var from = el.content.querySelector('[data-id="' + node.id + '"] .cs-item-icon');
    if (still() || !from || !to || !from.animate) return;
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (!b.width) return;
    var g = document.createElement('div');
    g.className = 'cs-ghost';
    g.innerHTML = icon(node);
    g.style.cssText = 'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
    document.body.appendChild(g);
    var dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    var an = g.animate([{ transform: 'none' }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 24) + 'px) scale(.85)', offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.35)' }], { duration: 380, easing: 'ease-in-out' });
    an.onfinish = an.oncancel = function () { g.remove(); };
  }
  function seat(id) { // nơi đang nhìn thấy thư mục id: ô trong cửa sổ, không có thì hàng trong cây
    return el.content.querySelector('[data-id="' + id + '"]') || el.tree.querySelector('[data-folder="' + id + '"]');
  }

  function transfer(action, id, targetId) {
    var target = FS.findById(state.root, targetId), node = FS.findById(state.root, id), parent = FS.findParentOf(state.root, id);
    if (!target || !node || !parent || target.type !== 'folder') return;
    if (FS._containsId(node, targetId)) { if (id !== targetId) say('Không thể đưa một thư mục vào chính nó.', true); return; }
    if (action === 'move' && parent === target) return;
    if (parent !== target && FS.findChildByName(target, node.name)) { say('Trong "' + target.name + '" đã có mục tên "' + node.name + '".', true); return; }
    fly(node, seat(targetId));
    if (action === 'move') {
      FS.removeNode(state.root, id);
      FS.addChild(target, node);
      state.newId = node.id;
      if (state.currentFolderId !== targetId) state.selectedId = null;
    } else {
      var copy = FS.cloneDeep(node);
      copy.name = FS.freeName(target, node.name);
      FS.addChild(target, copy);
      state.newId = copy.id;
    }
    say((action === 'move' ? 'Đã di chuyển "' : 'Đã sao chép "') + node.name + '" vào "' + target.name + '".');
    render();
  }

  function trash(id) {
    var node = FS.findById(state.root, id), parent = FS.findParentOf(state.root, id);
    if (!node || !parent) return;
    fly(node, el.bin);
    FS.removeNode(state.root, id);
    state.bin.push({ node: node, parentId: parent.id });
    if (state.selectedId === id) state.selectedId = null;
    say('Đã đưa "' + node.name + '" vào Thùng rác. Mở Thùng rác để khôi phục.');
    render();
    if (el.searchInput.value) onSearchInput();
  }
  function restore() {
    var i = state.bin.findIndex(function (b) { return b.node.id === state.selectedId; });
    if (i < 0) return;
    var b = state.bin.splice(i, 1)[0], home = FS.findById(state.root, b.parentId) || state.root;
    b.node.name = FS.freeName(home, b.node.name);
    FS.addChild(home, b.node);
    state.selectedId = null;
    say('Đã khôi phục "' + b.node.name + '" về "' + home.name + '".');
    render();
  }

  // ── Kéo thả: thả là di chuyển, giữ Ctrl là sao chép (như máy thật) ──
  function dropTarget(node, folderId) {
    node.addEventListener('dragover', function (e) {
      if (!state.dragId || state.dragId === folderId) return;
      e.preventDefault(); e.stopPropagation();
      e.dataTransfer.dropEffect = folderId === 'bin' ? 'move' : e.ctrlKey ? 'copy' : 'move';
      node.classList.add('is-drop');
    });
    node.addEventListener('dragleave', function () { node.classList.remove('is-drop'); });
    node.addEventListener('drop', function (e) {
      e.preventDefault(); e.stopPropagation();
      node.classList.remove('is-drop');
      var id = state.dragId; state.dragId = null;
      if (!id) return;
      if (folderId === 'bin') trash(id); else transfer(e.ctrlKey ? 'copy' : 'move', id, folderId);
    });
  }

  // ── Bấm chuột phải ──
  function closeMenu() { el.menu.hidden = true; }
  function openMenu(x, y, node) {
    var list = state.inBin ? (node ? [['Khôi phục', restore]] : [])
      : node ? [node.type === 'folder' && ['Mở', function () { openFolder(node.id); }], ['Đổi tên', onRename, 'F2'], ['Di chuyển tới', onMove], ['Sao chép tới', onCopy], ['Xoá', onDelete, 'Delete']].filter(Boolean)
        : [['Thư mục mới', onNewFolder]];
    if (!list.length) return;
    el.menu.innerHTML = '';
    list.forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'menuitem');
      b.innerHTML = '<span>' + m[0] + '</span>' + (m[2] ? '<small>' + m[2] + '</small>' : '');
      b.addEventListener('click', function () { closeMenu(); m[1](); });
      el.menu.appendChild(b);
    });
    el.menu.hidden = false;
    el.menu.style.left = Math.max(4, Math.min(x, window.innerWidth - el.menu.offsetWidth - 6)) + 'px';
    el.menu.style.top = Math.max(4, Math.min(y, window.innerHeight - el.menu.offsetHeight - 6)) + 'px';
    el.menu.firstChild.focus();
  }

  // ── Thanh công cụ ──
  function onNewFolder() {
    if (!state.root || state.inBin) return;
    state.creatingFolder = true;
    render();
  }
  function onRename() {
    if (!state.selectedId || state.inBin) return;
    state.renamingId = state.selectedId;
    render();
  }
  function onDelete() { if (state.selectedId && state.root && !state.inBin) trash(state.selectedId); }
  function onMove() { openPicker('move'); }
  function onCopy() { openPicker('copy'); }

  function openPicker(action) {
    if (!state.selectedId || !state.root || state.inBin) return;
    state.pendingAction = action;
    el.pickerTitle.textContent = action === 'move' ? 'Di chuyển tới thư mục nào?' : 'Sao chép tới thư mục nào?';
    el.pickerTree.innerHTML = '';
    el.pickerTree.dataset.chosenId = '';
    buildPickerTree(state.root, el.pickerTree, 0);
    el.pickerConfirmBtn.disabled = true;
    el.pickerOverlay.hidden = false;
    var first = el.pickerTree.querySelector('button:not(:disabled)');
    if (first) first.focus();
  }
  function closePicker() { el.pickerOverlay.hidden = true; state.pendingAction = null; }

  function buildPickerTree(node, container, depth) {
    if (node.type !== 'folder') return;
    // Không cho chọn chính mục đang chuyển/chép hoặc thư mục con của nó.
    var forbidden = FS._containsId(FS.findById(state.root, state.selectedId), node.id);
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'cs-picker-row' + (forbidden ? ' is-disabled' : '');
    row.disabled = forbidden;
    row.style.paddingLeft = (8 + depth * 18) + 'px';
    row.innerHTML = FOLDER + '<span>' + escapeHtml(node.name) + '</span>';
    row.addEventListener('click', function () {
      container.querySelectorAll('.cs-picker-row').forEach(function (r) { r.classList.toggle('is-chosen', r === row); });
      container.dataset.chosenId = node.id;
      el.pickerConfirmBtn.disabled = false;
    });
    container.appendChild(row);
    node.children.forEach(function (child) { buildPickerTree(child, container, depth + 1); });
  }

  function confirmPicker() {
    var targetId = el.pickerTree.dataset.chosenId, action = state.pendingAction;
    if (!targetId) return;
    closePicker();
    transfer(action, state.selectedId, targetId);
  }

  // ── Tìm kiếm ──
  function onSearchInput() {
    if (!state.root) return;
    var q = el.searchInput.value;
    el.searchResults.innerHTML = '';
    if (!q.trim()) return;
    var results = FS.searchAll(state.root, q);
    if (!results.length) {
      var empty = document.createElement('div');
      empty.className = 'cs-search-empty';
      empty.textContent = 'Không tìm thấy mục nào.';
      el.searchResults.appendChild(empty);
      return;
    }
    results.forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'cs-search-row';
      row.innerHTML =
        '<span class="cs-search-icon">' + icon(r.node) + '</span>' +
        '<span class="cs-search-name">' + escapeHtml(r.node.name) + '</span>' +
        '<span class="cs-search-path">' + escapeHtml(r.path || '/') + '</span>' +
        '<button type="button" class="cs-search-del-btn" aria-label="Xoá ' + escapeHtml(r.node.name).replace(/"/g, '&quot;') + '">Xoá</button>';
      row.querySelector('.cs-search-del-btn').addEventListener('click', function () { trash(r.node.id); });
      el.searchResults.appendChild(row);
    });
  }

  // ── Kiểm tra kết quả nhiệm vụ ──
  function onCheck() {
    if (state.submitted || !state.mission) return;
    var result = state.mission.check(state.root);
    if (result.passed) {
      state.submitted = true;
      finishMission(result.message);
    } else {
      state.mistakeCount += 1;
      if (window.EduSFX) EduSFX.play('wrong');
      say(result.message, true);
    }
  }

  function finishMission(message) {
    // Điểm: 100 nếu nộp đúng ngay lần đầu, trừ dần theo số lần kiểm tra sai
    // (khuyến khích đọc kỹ nhiệm vụ, không bấm "Kiểm tra" liên tục để dò).
    var scorePct = Math.max(40, 100 - state.mistakeCount * 15);
    if (window.EduSFX) EduSFX.play('win');
    el.resultTitle.textContent = 'Xong việc: ' + state.mission.title;
    el.resultDesc.textContent = message + '\nSố lần kiểm tra chưa đúng: ' + state.mistakeCount + '\nĐiểm: ' + scorePct;
    el.resultOverlay.hidden = false;
    el.nextMissionBtn.focus();
    recordSessionIfPossible(scorePct);
  }

  /** Ghi 1 lượt chơi vào js/gamification.js § recordGameSession. Im lặng bỏ qua nếu thiếu EduGamification. */
  function recordSessionIfPossible(scorePct) {
    try {
      if (typeof EduGamification === 'undefined' || !EduGamification.recordGameSession) return;
      var student = null;
      try { student = JSON.parse(localStorage.getItem('eduquiz_current_student') || 'null'); }
      catch (e) { student = null; }
      student = student || {}; // XP chỉ lưu trên máy (js/gamification.js) — chưa chọn học sinh ở lobby vẫn được cộng

      EduGamification.recordGameSession('computer-simulator', {
        score: scorePct,
        scoreType: 'percent',
        accuracy: scorePct,
        correctAnswers: 1,
        wrongAnswers: state.mistakeCount,
        topic: '1. Căn bản về công nghệ',
        arena: { mistakes: state.mistakeCount }, // Đấu trường (js/arena/arena-mini-core.js)
        difficulty: null,
        durationSec: Math.max(0, Math.round((Date.now() - state.sessionStartedAtMs) / 1000)),
        studentName: student.name || '',
        studentClass: student.class || '',
        studentSchool: student.school || '',
      });
    } catch (e) { /* ghi XP là phụ — không được làm hỏng màn kết quả */ }
  }

  function chooseMission() { el.resultOverlay.hidden = true; el.missionOverlay.hidden = false; }

  function onKey(e) {
    if (e.key === 'Escape') { closeMenu(); if (!el.pickerOverlay.hidden) closePicker(); return; }
    if (!state.root || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|BUTTON)$/.test(e.target.tagName)) return;
    if (!el.missionOverlay.hidden || !el.resultOverlay.hidden || !el.pickerOverlay.hidden) return;
    var node = state.selectedId && !state.inBin && FS.findById(state.root, state.selectedId);
    if (e.key === 'F2') { e.preventDefault(); onRename(); }
    else if (e.key === 'Delete') onDelete();
    else if (e.key === 'Enter' && node && node.type === 'folder') openFolder(node.id);
    else if (e.key === 'Backspace') { e.preventDefault(); goUp(); }
  }
  function goUp() {
    if (!state.root) return;
    if (state.inBin) { openFolder(state.root.id); return; }
    var p = FS.findParentOf(state.root, state.currentFolderId);
    if (p) openFolder(p.id);
  }
  function tick() {
    var d = new Date();
    el.clock.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function init() {
    cacheEls();
    buildMissionOverlay();
    tick(); setInterval(tick, 20000);

    el.newFolderBtn.addEventListener('click', onNewFolder);
    el.renameBtn.addEventListener('click', onRename);
    el.moveBtn.addEventListener('click', onMove);
    el.copyBtn.addEventListener('click', onCopy);
    el.deleteBtn.addEventListener('click', onDelete);
    el.restoreBtn.addEventListener('click', restore);
    el.upBtn.addEventListener('click', goUp);
    el.bin.addEventListener('click', openBin);
    dropTarget(el.bin, 'bin');
    el.searchInput.addEventListener('input', onSearchInput);
    el.checkBtn.addEventListener('click', onCheck);
    el.pickerConfirmBtn.addEventListener('click', confirmPicker);
    el.pickerCancelBtn.addEventListener('click', closePicker);
    el.restartBtn.addEventListener('click', chooseMission);
    el.nextMissionBtn.addEventListener('click', chooseMission);
    el.content.addEventListener('contextmenu', function (e) { if (state.root) { e.preventDefault(); openMenu(e.clientX, e.clientY, null); } });
    document.addEventListener('pointerdown', function (e) { if (!el.menu.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', onKey);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : global);
