/* ============================================================
   js/section-nav.js — thanh "đi tới phần" của các trang dài (teacher-dashboard, coordinator-dashboard).
   Phần nào còn ẩn (chưa có dữ liệu) thì nút của nó cũng ẩn. Không gọi mạng, không nghe sự kiện cuộn.
   ============================================================ */
(function () {
  'use strict';
  const nav = document.getElementById('secNav');
  if (!nav) return;
  const links = [...nav.querySelectorAll('a')].map((a) => ({ a, el: document.getElementById(a.hash.slice(1)) })).filter((x) => x.el);
  const topbar = document.querySelector('.topbar');

  function sync() {
    links.forEach(({ a, el }) => { a.hidden = el.hidden; });
    nav.hidden = links.filter(({ el }) => !el.hidden).length < 2;
  }
  // Thanh trên cùng dính khi cuộn: chừa đúng chiều cao của nó để tiêu đề phần không bị che.
  function measure() {
    const sticky = topbar && getComputedStyle(topbar).position === 'sticky';
    document.documentElement.style.setProperty('--topbar-h', (sticky ? topbar.offsetHeight : 0) + 'px');
  }
  const mo = new MutationObserver(sync);
  links.forEach(({ el }) => mo.observe(el, { attributes: true, attributeFilter: ['hidden'] }));
  nav.addEventListener('click', (e) => {
    const x = links.find(({ a }) => a === e.target.closest('a'));
    if (!x) return;
    e.preventDefault();
    measure();
    x.el.scrollIntoView({ block: 'start' });
    x.el.tabIndex = -1;
    x.el.focus({ preventScroll: true }); // người dùng bàn phím đi tiếp từ đúng phần vừa tới
  });
  window.addEventListener('resize', measure);
  measure();
  sync();
})();