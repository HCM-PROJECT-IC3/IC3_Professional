/* ============================================================
   js/arena/arena-entry.js — nút "Đấu trường" và dải "Sân trường" ở sảnh index.html.
   Nút mở arena.html với ĐÚNG bộ câu đang chọn ở sảnh (Chương trình / Cấp độ /
   Bài), hoặc đề giáo viên nếu trang đang mở bằng link ?de= → vào thẳng Phòng Tin học.
   Dải Sân trường: nhân vật và "Việc của em" đọc từ hồ sơ Đấu trường trên máy này
   (localStorage eduquiz_arena_v1, cùng luật arena-ban-core.js) → bấm là vào sân.
   Chỉ đọc localStorage, 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';

  const MIX = /^__RANDOM_MIX/; // "Tổng hợp" ở sảnh → Đấu trường trộn mọi chủ đề
  function arenaUrl() {
    const de = new URLSearchParams(location.search).get('de');
    if (de) return 'arena.html?de=' + encodeURIComponent(de);
    const v = (id) => (document.getElementById(id)?.value || '');
    const p = new URLSearchParams();
    if (v('categorySelect')) p.set('cat', v('categorySelect'));
    if (v('levelSelect')) p.set('lvl', v('levelSelect'));
    const mt = v('minitestSelect');
    if (mt) p.set('mt', MIX.test(mt) ? '__ALL__' : mt);
    const q = p.toString();
    return 'arena.html' + (q ? '?' + q : '');
  }
  function mount() {
    const more = document.getElementById('lobbyMoreBtn');
    if (!more || document.getElementById('arenaBtn')) return;
    const a = document.createElement('a');
    a.id = 'arenaBtn';
    a.className = 'btn-secondary arena-open';
    a.href = 'arena.html';
    a.innerHTML = '<span class="ls-t"><b>Đấu trường</b><small>Luyện bài đang chọn</small></span>';
    a.title = 'Chơi bài đang chọn theo kiểu game: Tốc độ, Săn vàng, Đua về đích, sưu tập Linh vật';
    // Cập nhật href ngay lúc bấm/trỏ chuột → luôn đúng bài đang chọn (mở tab mới bằng chuột giữa cũng đúng).
    const sync = () => { a.href = arenaUrl(); };
    ['pointerdown', 'focus', 'mouseenter'].forEach((ev) => a.addEventListener(ev, sync));
    a.addEventListener('click', sync);
    more.before(a);
    // Dòng nhỏ: tên ngắn của bài đang chọn ("Luyện Bài 18") để em biết sẽ chơi bài nào
    const ten = () => {
      const s = document.getElementById('minitestSelect'), o = s && s.selectedOptions && s.selectedOptions[0];
      const m = o && !MIX.test(s.value) && /^\s*((?:Bài|Đề|Chủ đề|Ôn tập)\s*[\w-]{1,6})\b/u.exec(o.textContent || '');
      a.querySelector('small').textContent = m ? 'Luyện ' + m[1] : 'Luyện bài đang chọn';
    };
    ['categorySelect', 'levelSelect', 'minitestSelect'].forEach((id) => document.getElementById(id)?.addEventListener('change', () => setTimeout(ten, 0)));
    const mt = document.getElementById('minitestSelect');
    if (mt) new MutationObserver(() => setTimeout(ten, 0)).observe(mt, { childList: true }); // đổi thẻ Bài học / Ôn tập… → danh sách đổ lại
    ten();
    // season-core.js nạp defer SAU file này: chờ DOMContentLoaded (mọi file defer đã chạy) để vẽ đúng mùa, buổi
    // (thêm 'load' làm lưới an toàn: san() chỉ vẽ một lần, trang nào không nạp season-core vẫn có dải, cảnh mặc định)
    if (!global.EduSeason && document.readyState !== 'complete') { document.addEventListener('DOMContentLoaded', san, { once: true }); global.addEventListener('load', san, { once: true }); }
    else san();
  }

  // ── Dải Sân trường: cùng nhân vật, cùng nhiệm vụ với Đấu trường ──
  const nickKey = (n) => String(n || '').trim().toLowerCase() || 'khach';
  const homNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function hoSo() {
    try {
      const s = JSON.parse(localStorage.getItem('eduquiz_arena_v1') || '{}'), ten = String(s.last || '').trim();
      return { ten, p: (s.players && s.players[nickKey(ten)]) || {} };
    } catch (e) { return { ten: '', p: {} }; }
  }
  // ── Khung tranh nhỏ của sân (12/12/2026): mặt tiền dãy lớp, 4 biển phòng đúng màu như trong Đấu trường
  //    (css/arena-san, js/arena/arena-san-art.js PHONG), trời theo buổi và thời tiết, cây theo mùa (EduSeason).
  //    Phòng cần đến có mũi tên vàng, em đứng trước cửa phòng đó. Mảng phẳng, viền mảnh, không gradient, không chạy mãi.
  const PH = { lop: [38, '#c8402f'], tin: [76, '#2f7fc4'], tv: [134, '#3f9a62'], tt: [172, '#8a4f9e'], bt: [104, '#7a4e36'] };
  const LA = { xuan: '#6fae55', he: '#d8402f', thu: '#d1a93a', dong: '#c4572f' };
  function canhNho(c, dich) {
    c = c || { mua: 'he', buoi: 'sang', troi: 'nang', dip: '' };
    const dem = c.buoi === 'toi', xam = /mua|phun/.test(c.troi), may = c.troi === 'may';
    const R = (x, y, w, h, f, st) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${st ? ' stroke="#4a3a30" stroke-width=".8"' : ''}/>`;
    const troi = dem ? (xam ? '#1c2738' : '#22324f') : xam ? '#b4c4cc' : may ? '#c3d6de' : c.buoi === 'chieu' ? '#b9e0ea' : c.buoi === 'trua' ? '#9fd9ee' : '#a6e3ec';
    let v = R(0, 0, 200, 76, troi);
    if (dem) v += [[30, 6], [62, 10], [120, 5], [150, 9], [186, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#f4ead2"/>`).join('');
    if (!xam && !may) {
      const [sx, sy] = dem ? [178, 8] : c.buoi === 'sang' ? [24, 8] : c.buoi === 'trua' ? [150, 6] : [182, 9];
      v += dem ? `<circle cx="${sx}" cy="${sy}" r="4.2" fill="#f4ead2"/><circle cx="${sx + 2}" cy="${sy - 1.2}" r="3.6" fill="${troi}"/>`
        : `<circle cx="${sx}" cy="${sy}" r="4.6" fill="${c.buoi === 'chieu' ? '#f6b04a' : '#ffd23f'}" stroke="#4a3a30" stroke-width=".6"/>`;
    } else {
      const mc = dem ? '#3a4a68' : xam ? '#8fa0aa' : '#e6edf0';
      v += [[40, 7, 1], [130, 5, 1.2]].map(([x, y, k]) => `<path d="M${x} ${y + 4}q-1-4 4-4 2-4 7-3 4-3 8 1 5-1 6 3 4 0 4 3z" transform="scale(${k}) translate(${x * (1 / k - 1)} 0)" fill="${mc}"/>`).join('');
    }
    // cây phượng bên trái, màu lá theo mùa
    v += `<path d="M9 52q1-9-1-17l3 0q2 8 1 17z" fill="#6b4a3c"/><path d="M-6 30q-3-8 5-10 2-8 11-7 8-3 12 4 7 1 6 8 2 7-6 8-6 4-14 1-8 3-14-4z" fill="${LA[c.mua] || LA.he}" stroke="#4a3a30" stroke-width=".8"/>`;
    // mái, tường hai tầng, cửa tầng trên
    v += `<path d="M18 12h176l5 7H13z" fill="#c8472f" stroke="#4a3a30" stroke-width=".8"/>` + R(16, 19, 180, 32, '#e6c98c', 1) + R(16, 19, 180, 12, '#cfab69', 1);
    for (let k = 0; k < 9; k++) if (k !== 4) v += R(22 + k * 20, 21.5, 7, 8, dem && k % 3 !== 1 ? '#ffd96b' : '#8e5442');
    if (c.dip === 'tet') v += [38, 76, 134, 172].map((x) => `<circle cx="${x}" cy="20" r="1.8" fill="#d9352b"/>`).join('');
    if (c.dip === 'khaigiang') v += `<path d="M16 13Q60 22 104 13T196 13" fill="none" stroke="#da251d" stroke-width=".7" stroke-dasharray="2 2"/>`;
    // tầng trệt: biển phòng màu, cửa, sảnh giữa
    Object.keys(PH).forEach((id) => {
      if (id === 'bt') return;
      const [x, mau] = PH[id];
      v += R(x - 14, 33, 28, 6, mau, 1) + R(x - 4, 41, 8, 10, '#8e5442', 1) + R(x - 13, 41, 7, 6, dem ? '#ffd96b' : '#eadcc0', 1);
    });
    v += `<path d="M98 51v-9q6-4 12 0v9z" fill="#5b3d33" stroke="#4a3a30" stroke-width=".8"/>`;
    // mặt sân, cột cờ
    v += R(0, 51, 200, 25, dem ? '#7d7466' : '#b9aa95') + `<path d="M0 51.5h200" stroke="#9c8d79" stroke-width=".8"/>`
      + `<path d="M118 70V36" stroke="#a9b4bd" stroke-width="1.2"/><path d="M118.6 36.5h9l-1 5h-8z" fill="#da251d"/>`;
    if (xam) v += `<path d="M30 30l-2 6M70 22l-2 6M110 28l-2 6M150 24l-2 6M180 34l-2 6M50 56l-2 6M160 60l-2 6" stroke="#e9f2f6" stroke-width=".7" opacity=".8"/>`;
    if (dem) v += R(0, 0, 200, 76, '#0d1a33').replace('/>', ' opacity=".18"/>');
    // phòng cần đến: viền vàng quanh biển + mũi tên vàng phía trên
    if (dich && PH[dich]) {
      const x = PH[dich][0], y = dich === 'bt' ? 44 : 33;
      v += (dich === 'bt' ? R(x - 9, 46, 18, 11, '#2f5d46', 1) : `<rect x="${x - 15.5}" y="31.5" width="31" height="9" fill="none" stroke="#ffd23f" stroke-width="1.6"/>`)
        + `<path d="M${x - 4} ${y - 8}h8l-4 5z" fill="#ffd23f" stroke="#4a3a30" stroke-width=".7"/>`;
    }
    return `<svg viewBox="0 0 200 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${v}</svg>`;
  }
  function san() {
    const BC = global.EduArenaBanCore, B = global.EduArenaBan, col = document.querySelector('.lobby-col-more');
    if (!BC || !B || !col || document.getElementById('lobbySan')) return;
    const { ten, p } = hoSo(), d = p.daily && p.daily.day === homNay() ? p.daily.correct || 0 : 0;
    const nv = BC.nhiemVu(p, { correct: Math.min(20, d), goal: 20 });
    const c = global.EduSeason ? global.EduSeason.tuUrl(location.search) : null;
    const dich = nv.phong && PH[nv.phong] ? nv.phong : null;
    const a = document.createElement('a');
    a.id = 'lobbySan';
    a.className = 'ls-san';
    a.href = 'arena.html';
    // Em đứng trước cửa phòng cần đến (hết việc thì đứng giữa sân); vị trí theo % chiều ngang khung tranh
    const xEm = dich ? PH[dich][0] + 17 : 92; // đứng cạnh cửa, không che biển phòng và mũi tên
    a.innerHTML = `<span class="ls-canh" aria-hidden="true">${canhNho(c, dich)}<span class="ls-em" style="left:${(xEm / 2).toFixed(1)}%">${B.svg(BC.lookOf(p, ten || 'Em'))}</span></span>`
      + `<span class="ls-chu"><b>Sân trường</b></span><span class="ls-di">Vào sân</span>`;
    // Việc cần làm chỉ còn ở tên nút (đọc màn hình / rê chuột) — trên trang chỉ có tranh: em đứng trước phòng cần đến
    a.title = nv.phong ? `Vào Sân trường · Việc của em: ${nv.viec}` : 'Vào Sân trường: Lớp học, Phòng Tin học, Thư viện, Phòng Truyền thống';
    a.setAttribute('aria-label', a.title);
    col.prepend(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  global.EduArenaEntry = { arenaUrl };
})(window);
