/* js/modern-ui.js — thanh trạng thái nổi dùng chung cho index.html và arena.html (05/12/2026).
   • Mất mạng / có mạng lại: viên thuốc báo "Đang offline" (đỏ, giữ tới khi có mạng) rồi "Đã có mạng" (xanh, 2,5 giây).
   • Cài lên màn hình chính: bắt sự kiện beforeinstallprompt của trình duyệt, hiện nút "Cài đặt"; bấm × thì 14 ngày sau mới hỏi lại.
   • Đấu trường (máy chiếu): khi phòng cả lớp (#arRoom) hoặc ván chơi (#arGame) mở → gỡ nút cài đặt, giữ màn hình
     không tự tắt (Screen Wake Lock), tự xin lại khi quay lại tab. Trình duyệt không hỗ trợ thì bỏ qua, không báo lỗi.
   Không gọi mạng, không đụng Firebase. Không hiện nút cài đặt khi học sinh đang làm bài / đang chơi (#exam hiện, #arGame hoặc #arRoom không hidden), hay đang ở Sân trường trên điện thoại. */
(function (global) {
  'use strict';
  var doc = global.document;
  var DISMISS_KEY = 'mu_install_dismissed_at';
  var DISMISS_MS = 14 * 24 * 3600 * 1000;
  var dock = null;
  var deferredInstall = null;
  var installPill = null;

  function busy() {
    var exam = doc.getElementById('exam');
    if (exam && global.getComputedStyle(exam).display !== 'none') return true;
    if (shown('arGame') || shown('arRoom')) return true;
    /* Điện thoại đang ở Sân trường: viên thuốc che hàng nút Bản đồ dưới khung sân. Trang chủ vẫn hỏi cài. */
    var home = doc.getElementById('arHome');
    return !!(home && !home.hidden && home.dataset.role === 'san' && global.innerWidth <= 700);
  }
  function shown(id) {
    var el = doc.getElementById(id);
    return !!(el && !el.hidden);
  }

  function getDock() {
    if (dock) return dock;
    dock = doc.createElement('div');
    dock.className = 'mu-dock';
    dock.setAttribute('role', 'status');
    dock.setAttribute('aria-live', 'polite');
    doc.body.appendChild(dock);
    return dock;
  }

  function pill(kind, text) {
    var el = doc.createElement('div');
    el.className = 'mu-pill' + (kind ? ' is-' + kind : '');
    var dot = doc.createElement('i');
    dot.className = 'mu-dot';
    dot.setAttribute('aria-hidden', 'true');
    var span = doc.createElement('span');
    span.textContent = text;
    el.appendChild(dot);
    el.appendChild(span);
    return el;
  }

  function remove(el) {
    if (!el || !el.parentNode) return;
    el.classList.add('is-out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
  }

  /* ── Mạng ── */
  var netPill = null;
  var netTimer = 0;
  function showNet(online) {
    clearTimeout(netTimer);
    remove(netPill);
    netPill = null;
    if (online && !netPill && !global.__muWasOffline) return;
    if (!online) {
      global.__muWasOffline = true;
      netPill = pill('warn', 'Đang offline — bài đã tải vẫn làm được');
    } else {
      global.__muWasOffline = false;
      netPill = pill('ok', 'Đã có mạng trở lại');
      var p = netPill;
      netTimer = setTimeout(function () { remove(p); if (netPill === p) netPill = null; }, 2500);
    }
    getDock().appendChild(netPill);
  }
  global.addEventListener('offline', function () { showNet(false); });
  global.addEventListener('online', function () { showNet(true); });

  /* ── Cài ứng dụng ── */
  function dismissedRecently() {
    try {
      var t = Number(global.localStorage.getItem(DISMISS_KEY) || 0);
      return t && Date.now() - t < DISMISS_MS;
    } catch (e) { return false; }
  }
  function showInstall() {
    if (!deferredInstall || dismissedRecently() || busy()) return;
    var el = pill('', 'Cài lên màn hình chính để mở nhanh');
    installPill = el;
    var ok = doc.createElement('button');
    ok.type = 'button';
    ok.textContent = 'Cài đặt';
    var x = doc.createElement('button');
    x.type = 'button';
    x.className = 'mu-x';
    x.setAttribute('aria-label', 'Để sau');
    x.textContent = '×';
    el.appendChild(ok);
    el.appendChild(x);
    ok.addEventListener('click', function () {
      var ev = deferredInstall;
      deferredInstall = null;
      remove(el);
      if (ev && ev.prompt) { ev.prompt(); }
    });
    x.addEventListener('click', function () {
      deferredInstall = null;
      remove(el);
      try { global.localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* bỏ qua */ }
    });
    getDock().appendChild(el);
  }
  global.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    setTimeout(showInstall, 4000);
  });
  global.addEventListener('appinstalled', function () { deferredInstall = null; });

  /* ── Giữ màn hình sáng khi chiếu / chơi ── */
  var wake = null;
  function syncWake() {
    var nav = global.navigator;
    if (!nav || !nav.wakeLock) return;
    var want = (shown('arRoom') || shown('arGame')) && doc.visibilityState === 'visible';
    if (want && !wake) {
      nav.wakeLock.request('screen').then(function (l) {
        wake = l;
        l.addEventListener('release', function () { if (wake === l) wake = null; });
      }).catch(function () { /* bị từ chối (tiết kiệm pin…): bỏ qua */ });
    } else if (!want && wake) {
      var l = wake;
      wake = null;
      l.release().catch(function () { /* bỏ qua */ });
    }
  }

  doc.addEventListener('visibilitychange', syncWake);

  /* Lời mời cài ứng dụng hiện ở sảnh rồi em vào trận ngay: gỡ đi, đừng nằm đè góc màn suốt trận. */
  function syncScreens() {
    syncWake();
    if (installPill && busy()) { remove(installPill); installPill = null; }
  }

  /* Đang mất mạng ngay lúc mở trang; theo dõi #arRoom / #arGame ẩn-hiện (chỉ có ở arena.html). */
  function init() {
    if (global.navigator && global.navigator.onLine === false) showNet(false);
    if (global.MutationObserver) {
      var mo = new global.MutationObserver(syncScreens);
      ['arRoom', 'arGame'].forEach(function (id) {
        var el = doc.getElementById(id);
        if (el) mo.observe(el, { attributes: true, attributeFilter: ['hidden'] });
      });
    }
    syncScreens();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})(window);
