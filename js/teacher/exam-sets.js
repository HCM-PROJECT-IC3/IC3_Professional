/* ============================================================
   js/teacher/exam-sets.js — ĐỀ RIÊNG / ĐỀ CHUNG CỦA TRƯỜNG ở mục "Bộ đề của tôi" (ic3-dashboard.html).

   Máy chủ: apps/src/51-exam-sets.gs (tab DeGiaoVien) — chỉ giáo viên được gán CÙNG trường thấy đề chung, đề riêng chỉ
   người soạn thấy; trường khác không nhận được cả tên đề.
   Chi phí: 0 lượt Firestore. Apps Script: danh sách 1 lượt / 10 phút / máy (nhớ trong localStorage theo tài khoản),
   lưu/gỡ/lấy về mỗi thao tác 1 lượt. Không tự hỏi khi chưa mở mục Bộ đề.
   ============================================================ */
(function (global) {
  'use strict';

  const CACHE = 'edu_exam_sets_cache_v1'; // { uid, at, data: { mine, school, schools } } — tách theo tài khoản (account-local.js)
  const FRESH_MS = 10 * 60e3;
  const SETS_KEY = 'ic3_custom_sets';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => (global.EduCurrentUser && global.EduCurrentUser.uid) || '';
  const profile = () => global.EduCurrentProfile || {};
  const allowed = () => ['teacher', 'admin'].includes(profile().role) && !!global.EduAppsScript;
  const call = (action, body) => global.EduAppsScript.call(action, body || {}, { timeoutMs: 45e3 });
  const lsGet = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  let data = null, busy = false, tab = 'school', err = '';

  function cached() {
    const c = lsGet(CACHE, null);
    return c && c.uid === uid() && c.data ? c : null;
  }
  function keep(d) { data = d; lsSet(CACHE, { uid: uid(), at: Date.now(), data: d }); }

  /** Danh sách (bản nhớ ≤ 10 phút, force: hỏi lại). */
  async function list(force) {
    const c = cached();
    if (c && !force && Date.now() - c.at < FRESH_MS) { data = c.data; return data; }
    const r = await call('examSets');
    keep({ mine: r.mine || [], school: r.school || [], schools: r.schools || [] });
    return data;
  }

  /** Đưa 1 bộ đề trên máy lên tài khoản. share: { scope: 'rieng'|'truong', school } → { id } */
  async function push(set, share) {
    const me = profile();
    const r = await call('examSetSave', {
      id: set.remote && set.remote.id, scope: share.scope, school: share.school, title: set.title, count: set.questions,
      type: set.type, link: set.link, byName: me.displayName || me.name || '',
    });
    keep({ mine: r.mine || [], school: r.school || [], schools: r.schools || [] });
    paint();
    return r;
  }

  const localSets = () => lsGet(SETS_KEY, []);
  const localByRemote = () => new Map(localSets().filter((s) => s.remote && s.remote.id).map((s) => [s.remote.id, s]));

  /** Lấy 1 đề về "Bộ đề của tôi" trên máy này. */
  async function fetchInto(id) {
    const d = await call('examSetGet', { id });
    const sets = localSets();
    if (sets.some((s) => s.remote && s.remote.id === id)) return;
    sets.push({
      id: 'exam_' + Date.now(), title: d.title, questions: d.count, type: d.type === 'elementary' ? 'elementary' : 'middle',
      subtitle: d.own ? 'Đề của tôi (tài khoản)' : `Đề chung · ${d.school}${d.byName ? ' · ' + d.byName : ''}`,
      icon: '📝', coverGradient: '#e8ecff', link: d.link, updatedAt: Date.now(),
      remote: { id, scope: d.scope, school: d.school, own: !!d.own },
    });
    if (!lsSet(SETS_KEY, sets)) throw new Error('Bộ nhớ trình duyệt đầy — xoá bớt bộ đề cũ rồi thử lại.');
    if (typeof global.refreshSetsFromStorage === 'function') global.refreshSetsFromStorage();
  }

  async function remove(id) {
    const r = await call('examSetRemove', { id });
    keep({ mine: r.mine || [], school: r.school || [], schools: r.schools || [] });
    // Bản trên máy giữ lại (vẫn dùng được), chỉ bỏ liên kết tài khoản
    const sets = localSets();
    sets.forEach((s) => { if (s.remote && s.remote.id === id) delete s.remote; });
    lsSet(SETS_KEY, sets);
  }

  const toast = (m, ic) => (global.showToast ? global.showToast(m, ic || 'fa-circle-info') : null);
  const errText = (e) => (global.eduErrorText ? global.eduErrorText(e) : (e && e.message) || 'Lỗi không rõ');
  const day = (s) => { const d = new Date(s); return isNaN(d) ? '' : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`; };

  function paint() {
    const box = document.getElementById('examSetsPanel');
    if (!box) return;
    if (!allowed()) { box.hidden = true; return; }
    box.hidden = false;
    const have = localByRemote();
    const school = (data && data.school) || [], mine = ((data && data.mine) || []).filter((s) => !have.has(s.id) || s.scope === 'truong');
    const rows = tab === 'school' ? school : mine;
    const item = (s) => {
      const on = have.has(s.id);
      const meta = [`${s.count} câu`, s.scope === 'truong' ? esc(s.school) : 'Chỉ mình tôi', s.own ? '' : esc(s.byName), day(s.at)].filter(Boolean).join(' · ');
      return `<li><div class="xs-t"><b>${esc(s.title)}</b><small>${meta}</small></div>
        <div class="xs-a">${on ? '<span class="xs-have"><i class="fa-solid fa-check" aria-hidden="true"></i> Có trên máy</span>' : `<button type="button" class="xs-btn" data-get="${esc(s.id)}"><i class="fa-solid fa-download" aria-hidden="true"></i> Lấy về</button>`}
        ${s.own ? `<button type="button" class="xs-btn xs-ghost" data-del="${esc(s.id)}" title="Gỡ khỏi tài khoản (bản trên máy vẫn giữ)">Gỡ</button>` : ''}</div></li>`;
    };
    const empty = tab === 'school'
      ? (data && !(data.schools || []).length && profile().role !== 'admin' ? 'Tài khoản chưa được gán trường — nhờ Admin gán để thấy đề chung.' : 'Trường chưa có đề chung. Soạn đề, ở Cài đặt đề chọn "Giáo viên cùng trường" để chia sẻ.')
      : 'Đề của bạn trên tài khoản đều đã có trên máy này.';
    box.innerHTML = `<div class="xs-head"><div class="xs-tabs" role="tablist">
        <button type="button" role="tab" data-tab="school" aria-selected="${tab === 'school'}">Đề chung của trường <span>${school.length}</span></button>
        <button type="button" role="tab" data-tab="mine" aria-selected="${tab === 'mine'}">Đề của tôi ở máy khác <span>${mine.length}</span></button></div>
        <button type="button" class="xs-btn xs-ghost" data-reload${busy ? ' disabled' : ''}><i class="fa-solid fa-rotate${busy ? ' fa-spin' : ''}" aria-hidden="true"></i> Tải lại</button></div>
      ${err ? `<p class="xs-err">${esc(err)}</p>` : !data ? '<p class="xs-empty">Đang tải…</p>' : rows.length ? `<ul class="xs-list">${rows.map(item).join('')}</ul>` : `<p class="xs-empty">${empty}</p>`}`;
  }

  async function load(force) {
    if (!allowed() || busy) return paint();
    busy = true; err = ''; paint();
    try { await list(force); } catch (e) { err = /not-found|không hỗ trợ|unknown action/i.test(String(e && (e.code || e.message))) ? 'Máy chủ Apps Script chưa cập nhật bản có Đề chung — nhờ Admin dán apps/Code.gs và Deploy.' : 'Chưa tải được: ' + errText(e); }
    busy = false; paint();
  }

  function init() {
    const box = document.getElementById('examSetsPanel');
    if (!box || !allowed()) return;
    const c = cached(); if (c) data = c.data;
    box.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-tab]'), g = e.target.closest('[data-get]'), d = e.target.closest('[data-del]');
      if (t) { tab = t.dataset.tab; paint(); return; }
      if (e.target.closest('[data-reload]')) { load(true); return; }
      if (g) {
        g.disabled = true;
        try { await fetchInto(g.dataset.get); toast('Đã lấy đề về Bộ đề của tôi.', 'fa-circle-check'); } catch (x) { toast('Không lấy được đề: ' + errText(x), 'fa-triangle-exclamation'); }
        paint();
      } else if (d) {
        if (!global.confirm('Gỡ đề khỏi tài khoản? Giáo viên cùng trường sẽ không thấy đề này nữa. Bản trên máy này vẫn giữ.')) return;
        d.disabled = true;
        try { await remove(d.dataset.del); toast('Đã gỡ đề khỏi tài khoản.'); } catch (x) { toast('Không gỡ được: ' + errText(x), 'fa-triangle-exclamation'); }
        paint();
      }
    });
    // Chỉ hỏi máy chủ khi mục Bộ đề đang mở (mặc định mở sẵn) — bản nhớ 10 phút
    const section = document.getElementById('section-my-sets');
    const maybe = () => { if (section && section.classList.contains('active')) load(false); };
    if (section) new MutationObserver(maybe).observe(section, { attributes: true, attributeFilter: ['class'] });
    global.addEventListener('storage', (e) => { if (e.key === SETS_KEY) paint(); });
    maybe(); paint();
  }

  global.addEventListener('edu:ready', () => setTimeout(init, 0));
  global.EduExamSets = { list, push, fetchInto, remove, load, paint };
})(window);
