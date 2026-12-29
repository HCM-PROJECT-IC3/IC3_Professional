/* ============================================================
   js/teaching-schedule-assist.js — Lịch giảng dạy: hộp "Dạy thay" và thanh báo trùng lớp.
   Chỉ đọc lịch tuần đang mở (EduTeachingScheduleUi.team()): 0 lượt Firestore, 0 lượt Apps Script. Xếp dạy thay mở hộp Sửa lịch
   với bản nháp; lưu hay không do người dùng bấm. Nạp SAU js/teaching-schedule.js.
   ============================================================ */
(function () {
  'use strict';
  const Ui = window.EduTeachingScheduleUi;
  const A = window.EduModels.TeachingAssist;
  const M = window.EduModels.TeachingSchedule;
  const $ = (id) => document.getElementById(id);
  if (!Ui || !A || !$('subModalOverlay')) return;
  const esc = Ui.esc;
  const SHOW = 12;

  const pick = { from: '', d: 2, s: 'morning', off: new Set(), all: false };
  let team = [];

  const nameOf = (code) => (team.find((t) => t.code === code) || {}).name || code;
  const dayText = (d) => { const x = Ui.dateOf(d); return `${M.WEEKDAY_LABELS[d]} ${x.getDate()}/${x.getMonth() + 1}`; };
  const teaching = (t, d, s) => A.cells(t, d, s).map((c, i) => ({ n: i + 1, lop: c.lop, truong: c.truong })).filter((c) => c.lop && c.n <= M.PERIODS_PER_SESSION);
  const sessionsOf = (t) => [].concat(...M.WEEKDAYS.map((d) => M.SESSIONS.map((s) => ({ d, s, list: teaching(t, d, s) })))).filter((x) => x.list.length);

  function open(code) {
    if (!Ui.weekKey()) { Ui.toast('Hãy chọn 1 tuần trước.'); return; }
    team = Ui.team();
    const busy = team.filter((t) => sessionsOf(t).length);
    if (!busy.length) { Ui.toast('Tuần này chưa ai có tiết dạy.'); return; }
    $('subFrom').innerHTML = '<option value="">Chọn giáo viên nghỉ…</option>' + busy.map((t) => `<option value="${esc(t.code)}">${esc(t.name)}</option>`).join('');
    const from = [code, Ui.myCode()].find((c) => busy.some((t) => t.code === c)) || '';
    $('subFrom').value = from;
    choose(from);
    $('subModalOverlay').classList.add('show');
    $('subFrom').focus();
  }
  const close = () => $('subModalOverlay').classList.remove('show');

  function choose(from) {
    pick.from = from;
    const t = team.find((x) => x.code === from);
    const list = t ? sessionsOf(t) : [];
    const today = Ui.today(); // Thứ hôm nay nếu đang xem tuần này, không thì null
    const first = list.find((x) => today && x.d >= today) || list[0];
    if (first) { pick.d = first.d; pick.s = first.s; }
    pick.off.clear();
    pick.all = false;
    render();
  }

  function render() {
    const t = team.find((x) => x.code === pick.from);
    $('subTitle').textContent = `Tìm người dạy thay · tuần ${Ui.weekLabel()}`;
    if (!t) { $('subSessions').innerHTML = ''; $('subPeriods').innerHTML = ''; $('subList').innerHTML = '<p class="sub-empty">Chọn giáo viên nghỉ để xem các buổi cần người dạy thay.</p>'; return; }
    $('subSessions').innerHTML = sessionsOf(t).map((x) => {
      const on = x.d === pick.d && x.s === pick.s;
      return `<button type="button" class="sub-sess${on ? ' active' : ''}" aria-pressed="${on}" data-d="${x.d}" data-s="${x.s}"><b>${dayText(x.d)}</b><span>${M.SESSION_LABELS[x.s]} · ${x.list.length} tiết</span></button>`;
    }).join('');
    const list = teaching(t, pick.d, pick.s);
    $('subPeriods').innerHTML = list.map((c) => `<label class="sub-tiet"><input type="checkbox" value="${c.n}" ${pick.off.has(c.n) ? '' : 'checked'}> Tiết ${c.n}: <b>${esc(c.lop)}</b>${c.truong ? ' · ' + esc(c.truong) : ''}</label>`).join('');
    const need = list.filter((c) => !pick.off.has(c.n));
    if (!need.length) { $('subList').innerHTML = '<p class="sub-empty">Tích ít nhất 1 tiết cần dạy thay.</p>'; return; }
    const found = A.substitutes(team, { d: pick.d, s: pick.s, tiet: need.map((c) => c.n), truong: need[0].truong, except: pick.from });
    if (!found.length) { $('subList').innerHTML = '<p class="sub-empty">Không còn ai trống các tiết này. Bỏ bớt tiết để chia cho nhiều người.</p>'; return; }
    const shown = pick.all ? found : found.slice(0, SHOW);
    $('subList').innerHTML = `<p class="sub-count">${found.length} người trống đúng các tiết này, người hợp nhất ở trên.</p>` + shown.map((x) => `<div class="sub-row">
        <div class="sub-who"><b>${esc(x.name)}</b><span>${esc(x.lyDo)}</span>
          <small>${x.cungBuoi ? 'Có mặt ở trường này trong ngày · ' : x.quen ? 'Có dạy trường này trong tuần · ' : ''}${x.soTiet} tiết cả tuần</small></div>
        <div class="sub-btns">
          <button type="button" class="btn btn-ghost" data-msg="${esc(x.code)}"><i class="fa-solid fa-copy" aria-hidden="true"></i> Chép tin nhắn</button>
          ${Ui.canEdit(x.code) ? `<button type="button" class="btn btn-primary" data-set="${esc(x.code)}">Xếp</button>` : ''}
        </div></div>`).join('')
      + (found.length > shown.length ? `<button type="button" class="btn btn-ghost" id="subMore">Xem thêm ${found.length - shown.length} người</button>` : '');
  }

  function needNow() {
    const t = team.find((x) => x.code === pick.from);
    return t ? teaching(t, pick.d, pick.s).filter((c) => !pick.off.has(c.n)) : [];
  }
  function message(code) {
    const parts = A.blocks(Array.from({ length: M.PERIODS_PER_SESSION }, (_, i) => needNow().find((c) => c.n === i + 1) || { lop: '', truong: '' }))
      .map((b) => `tiết ${b.from === b.to ? b.from : b.from + '–' + b.to} lớp ${b.lop}${b.truong ? ' (' + b.truong + ')' : ''}`);
    return `Nhờ ${nameOf(code)} dạy thay ${nameOf(pick.from)}: ${M.SESSION_LABELS[pick.s].toLowerCase()} ${dayText(pick.d)}, ${parts.join(', ')}.`;
  }
  async function copyMessage(code) {
    const text = message(code);
    try { await navigator.clipboard.writeText(text); Ui.toast('Đã chép tin nhắn. Dán vào Zalo để gửi.'); } catch (e) { window.prompt('Chép tin nhắn này:', text); }
  }
  /** Mở hộp Sửa lịch của người dạy thay với các tiết đã điền sẵn. Chưa lưu gì. */
  function assign(code) {
    const need = needNow(), t = team.find((x) => x.code === code);
    if (!need.length || !t) return;
    const bySchool = new Map();
    need.forEach((c) => { const k = c.truong; if (!bySchool.has(k)) bySchool.set(k, {}); bySchool.get(k)[c.n] = c.lop; });
    let days = t.days;
    bySchool.forEach((lops, truong) => { days = A.withSubstitute(days, { d: pick.d, s: pick.s, truong, lops }); });
    close();
    Ui.openSchedModal(code, days);
    Ui.toast(`Đã điền ${M.SESSION_LABELS[pick.s].toLowerCase()} ${dayText(pick.d)}. Xem lại rồi bấm Lưu lịch tuần.`);
  }

  $('subBtn').addEventListener('click', () => open());
  $('subFrom').addEventListener('change', (e) => choose(e.target.value));
  $('subModalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'subModalOverlay' || e.target.closest('[data-sub-close]')) return close();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.d) { pick.d = Number(b.dataset.d); pick.s = b.dataset.s; pick.off.clear(); pick.all = false; render(); }
    else if (b.dataset.msg) copyMessage(b.dataset.msg);
    else if (b.dataset.set) assign(b.dataset.set);
    else if (b.id === 'subMore') { pick.all = true; render(); }
  });
  $('subPeriods').addEventListener('change', (e) => {
    const n = Number(e.target.value);
    if (e.target.checked) pick.off.delete(n); else pick.off.add(n);
    render();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('subModalOverlay').classList.contains('show')) close(); });

  /** Thanh "trùng lớp": vẽ lại mỗi lần bảng tuần vẽ lại. Giáo viên chỉ thấy chỗ có mình. */
  function renderClashes() {
    const box = $('clashBar');
    team = Ui.weekKey() ? Ui.team() : [];
    let list = A.clashes(team);
    if (Ui.myCode()) list = list.filter((x) => x.codes.includes(Ui.myCode()));
    box.hidden = !list.length;
    if (!list.length) { box.innerHTML = ''; return; }
    const open = !!box.querySelector('details[open]');
    box.innerHTML = `<details${open ? ' open' : ''}><summary>${list.length} chỗ trùng: hai giáo viên cùng một lớp, cùng tiết</summary><ul>${list.map((x) => `<li><b>${dayText(x.d)}, ${M.SESSION_LABELS[x.s].toLowerCase()}, tiết ${A.periodText(x.tiet)}</b>: lớp ${esc(x.lop)}, ${esc(x.truong)}. ${x.codes.map((c) => (Ui.canEdit(c) ? `<button type="button" class="link-btn" data-fix="${esc(c)}">${esc(nameOf(c))}</button>` : esc(nameOf(c)))).join(' và ')}</li>`).join('')}</ul></details>`;
  }
  $('clashBar').addEventListener('click', (e) => { const b = e.target.closest('[data-fix]'); if (b) Ui.openSchedModal(b.dataset.fix); });
  window.addEventListener('edu:lich-tuan-ve', renderClashes);
  window.EduTeachingAssist = { open };
})();
