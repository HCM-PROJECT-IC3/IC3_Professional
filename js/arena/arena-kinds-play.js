/* ============================================================
   js/arena/arena-kinds-play.js — giao diện 4 dạng câu không phải trắc nghiệm (logic + chấm: arena-kinds-core.js):
     Vuốt thẻ (sort) · Điền từ (fill) · Bấm vào hình (spot) · Ghép chữ / Bấm phím tắt (word)
   js/arena/arena-kinds.js gọi sang đây, nên Chơi một mình, Phòng cả lớp và Bảng điểm đều dùng chung.
     mount(box, q, { onAnswer })  → { key, type, submit, ready, hint, lock, result }   máy học sinh
     viewHtml(q, { reveal, parts, pins, total })                                       màn chiếu, không bấm được
     recapHtml(q, a)                                                                   xem lại câu vừa làm
   Câu q ở máy học sinh trong phòng KHÔNG có đáp án cho tới lúc công bố.
   ============================================================ */
(function (global) {
  'use strict';

  const X = global.EduArenaKindsCore;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => { try { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const sfx = (n) => { const A = global.EduArena; if (A && A.api) A.api.sfx(n); };
  const bare = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toUpperCase();

  function hint(q) {
    if (q.kind === 'sort') return q.options.length === 2 ? 'Vuốt thẻ sang trái hoặc phải' : 'Kéo thẻ vào đúng nhóm, hoặc bấm tên nhóm';
    if (q.kind === 'fill') return 'Bấm từ để điền vào chỗ trống';
    if (q.kind === 'spot') return q.need > 1 ? `Bấm ${q.need} chỗ trên hình` : 'Bấm đúng chỗ trên hình';
    return q.unit === 'phim' ? 'Bấm các phím theo thứ tự' : 'Bấm chữ cái để ghép đáp án';
  }
  const imgOf = (src) => `<img src="${esc(src)}" alt="Hình của thẻ" draggable="false">`;
  const face = (q, i) => (q.imgs && q.imgs[i] ? imgOf(q.imgs[i]) : `<span>${esc(q.rows[i])}</span>`);

  // ── Các mảnh dùng chung cho màn chiếu và xem lại ──
  function slotsHtml(q, filled, cls) {
    let k = 0;
    const sep = q.unit === 'phim' ? '<i class="ak-plus">+</i>' : '';
    return `<div class="ak-slots${q.unit === 'phim' ? ' is-keys' : ''}">${(q.gaps || [q.need]).map((n) => `<span class="ak-group">${Array.from({ length: n }, () => {
      const i = k++, v = filled ? filled[i] : undefined;
      return `${i && sep ? sep : ''}<span class="ak-slot-l${v !== undefined ? ' is-on' : ''}${cls ? ' ' + (cls(i) || '') : ''}" data-ls="${i}" style="--i:${i}">${v !== undefined ? esc(q.options[v]) : ''}</span>`;
    }).join('')}</span>`).join('')}</div>`;
  }
  function textHtml(q, blank) {
    let line = '<p>';
    q.segs.forEach((s) => { line += s === '\n' ? '</p><p>' : Number.isInteger(s) ? ' ' + blank(s) + ' ' : esc(s); });
    return `<div class="ak-text">${line}</p></div>`;
  }
  function picHtml(q, pins, mark) {
    const areas = mark && q.areas ? q.areas.filter((a) => a.ok).map((a) => `<span class="ak-area${a.oval ? ' is-oval' : ''}" style="left:${a.x}%;top:${a.y}%;width:${a.w}%;height:${a.h}%"></span>`).join('') : '';
    const ok = mark && pins && pins.length === q.need ? X.marks(q, pins) : null;
    return `<span class="ak-pic"><img src="${esc(q.pic)}" alt="Hình của câu hỏi" draggable="false">${areas}<span class="ak-pins">${(pins || []).map((p, i) => {
      const at = X.at(p), good = ok ? ok[i] : mark && q.areas ? (() => { const k = X.areaOf(q, p); return k >= 0 && q.areas[k].ok; })() : null;
      return `<i class="ak-pin${good === null ? '' : good ? ' is-ok' : ' is-bad'}" style="left:${at.x}%;top:${at.y}%;--i:${i % 12}"></i>`;
    }).join('')}</span></span>`;
  }

  // ── Máy học sinh ──
  function mount(box, q, opts) {
    const S = { a: [], locked: false, cur: 0 };
    box.className = 'ar-kind ak ak-' + q.kind;
    const ui = { sort, fill, spot, word }[q.kind](box, q, S);
    const go = box.querySelector('.ar-kind-go');
    function paint() {
      const n = ui.done();
      ui.paint();
      go.textContent = `Chốt (${n}/${ui.total})`;
      go.disabled = S.locked || n < ui.total;
      go.classList.toggle('is-ready', !go.disabled);
      box.classList.toggle('is-full', n === ui.total);
    }
    const submit = () => { if (!S.locked && ui.done() === ui.total) opts.onAnswer(ui.value()); };
    go.addEventListener('click', submit);
    const undo = box.querySelector('.ak-undo');
    if (undo) undo.addEventListener('click', () => { if (!S.locked) { ui.reset(); sfx('click'); paint(); } });
    paint();
    return {
      repaint: paint,
      key(n) { if (!S.locked && ui.key) { ui.key(n); paint(); } },
      /** Phím khác số: trả true nếu dùng được (Ghép chữ gõ bằng bàn phím, Vuốt thẻ dùng mũi tên). */
      type(e) { if (S.locked || !ui.type || e.ctrlKey || e.altKey || e.metaKey) return false; const r = ui.type(e); if (r) paint(); return !!r; },
      typing: q.kind === 'word' && q.unit !== 'phim',
      submit,
      ready: () => ui.done() === ui.total,
      /** Vật phẩm 50:50: làm hộ một nửa (cần câu có đáp án, chỉ ở Chơi một mình). false = dạng này không giúp được. */
      hint() { if (S.locked || !ui.hint || !q.correct) return false; ui.hint(); paint(); return true; },
      lock() { S.locked = true; box.querySelectorAll('button').forEach((b) => { b.disabled = true; }); box.classList.add('is-done'); paint(); },
      result(a, full) { this.lock(); box.classList.add('is-res'); ui.result(a, full || q); },
    };
  }
  const bar = (undo) => `<div class="ar-kind-bar"><button type="button" class="ar-btn ar-btn-play ar-kind-go" disabled></button>${undo ? `<button type="button" class="ar-btn ar-btn-ghost ak-undo">${undo}</button>` : ''}</div>`;

  /** Vuốt thẻ: xấp thẻ ở giữa, nhóm ở 2 bên (hoặc hàng dưới nếu 3, 4 nhóm). Xếp hết thì hiện danh sách để soát lại. */
  function sort(box, q, S) {
    const n = q.rows.length, two = q.options.length === 2;
    const bin = (k) => `<button type="button" class="ak-bin c${k}" data-bin="${k}"><b>${esc(q.options[k])}</b><span class="ak-pile" aria-hidden="true"></span><kbd>${two ? (k ? '→' : '←') : k + 1}</kbd></button>`;
    box.innerHTML = `<p class="ar-kind-hint">${hint(q)}</p>
      <div class="ak-table${two ? ' is-two' : ''} n${q.options.length}"><div class="ak-deck"><div class="ak-stack"></div><p class="ak-left" aria-live="polite"></p></div>${q.options.map((_, k) => bin(k)).join('')}</div>
      <ul class="ak-rows" hidden></ul>${bar('Xếp lại')}`;
    S.a = q.rows.map(() => null);
    const stack = box.querySelector('.ak-stack'), rows = box.querySelector('.ak-rows'), table = box.querySelector('.ak-table');
    const bins = [...box.querySelectorAll('.ak-bin')];
    const next = () => S.a.indexOf(null);
    let shown = -1, drag = null;
    function put(k, from) {
      const i = next();
      if (S.locked || i < 0 || k < 0 || k >= q.options.length) return;
      const card = stack.querySelector('.is-top');
      S.a[i] = k;
      sfx('flip');
      if (card && !reduced() && card.animate) { // thẻ bay vào nhóm
        const c = card.getBoundingClientRect(), b = bins[k].getBoundingClientRect(), g = card.cloneNode(true);
        g.classList.add('is-fly');
        Object.assign(g.style, { left: c.left + 'px', top: c.top + 'px', width: card.offsetWidth + 'px', height: card.offsetHeight + 'px', transform: 'none' });
        document.body.appendChild(g);
        g.animate([{ transform: from || 'none', opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - c.left - c.width / 2}px, ${b.top + b.height / 2 - c.top - c.height / 2}px) scale(.25) rotate(${k ? 14 : -14}deg)`, opacity: .3 }], { duration: 260, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => g.remove();
        setTimeout(() => g.remove(), 500);
      }
      bins[k].classList.remove('is-hit'); void bins[k].offsetWidth; bins[k].classList.add('is-hit');
    }
    bins.forEach((b, k) => b.addEventListener('click', () => { put(k); paintAll(); }));
    const paintAll = () => box.dispatchEvent(new Event('ak:paint'));
    // Kéo thẻ bằng tay hoặc chuột
    const aim = (e) => {
      const el = bins.findIndex((b) => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
      if (el >= 0 || !two || !drag) return el;
      const dx = e.clientX - drag.x;
      return Math.abs(dx) < 70 ? -1 : dx > 0 ? 1 : 0;
    };
    const end = (e, drop) => {
      if (!drag) return;
      const d = drag, k = drop ? aim(e) : -1;
      drag = null;
      bins.forEach((b) => b.classList.remove('is-aim'));
      if (k >= 0) { put(k, d.el.style.transform); paintAll(); } else { d.el.style.transition = 'transform .2s'; d.el.style.transform = ''; }
    };
    stack.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.is-top');
      if (!el || S.locked) return;
      drag = { x: e.clientX, y: e.clientY, el };
      el.style.transition = 'none';
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* trình duyệt cũ */ }
    });
    stack.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.el.style.transform = `translate(${dx}px, ${two ? dy * .3 : dy}px) rotate(${Math.max(-12, Math.min(12, dx / 16))}deg)`;
      const k = aim(e);
      bins.forEach((b, i) => b.classList.toggle('is-aim', i === k));
    });
    stack.addEventListener('pointerup', (e) => end(e, true));
    stack.addEventListener('pointercancel', (e) => end(e, false));
    rows.addEventListener('click', (e) => {
      const b = e.target.closest('[data-row]');
      if (!b || S.locked) return;
      const i = +b.dataset.row;
      S.a[i] = (S.a[i] + 1) % q.options.length;
      sfx('click');
      paintAll();
    });
    const rowsHtml = (mark) => q.rows.map((_, i) => {
      const k = S.a[i], ok = mark ? mark.correct[i] === k : null;
      return `<li><button type="button" class="ak-row${ok === null ? '' : ok ? ' is-ok' : ' is-bad'}" data-row="${i}"${mark ? ' disabled' : ` title="Bấm để đổi nhóm"`}>${face(q, i)}<em class="c${mark ? mark.correct[i] : k}">${esc(q.options[mark ? mark.correct[i] : k] ?? '')}</em></button></li>`;
    }).join('');
    return {
      total: n, done: () => S.a.filter((v) => v !== null).length, value: () => S.a.slice(), reset() { S.a = q.rows.map(() => null); shown = -1; },
      key: (k) => put(k - 1),
      type(e) {
        if (two && next() >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { put(e.key === 'ArrowLeft' ? 0 : 1); return true; }
        return false;
      },
      hint() { // xếp hộ một nửa số thẻ còn lại
        const left = S.a.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
        left.slice(0, Math.max(1, Math.floor(left.length / 2))).forEach((i) => { S.a[i] = q.correct[i]; });
        S.a.forEach((v, i) => { if (v !== null && v !== q.correct[i]) S.a[i] = q.correct[i]; });
        shown = -1;
      },
      paint() {
        const i = next(), full = i < 0;
        table.hidden = full || S.locked; rows.hidden = !(full || S.locked);
        box.querySelector('.ak-undo').hidden = S.locked || (!full && i === 0);
        if (full) { rows.innerHTML = rowsHtml(null); return; }
        bins.forEach((b, k) => { b.querySelector('.ak-pile').innerHTML = '<i></i>'.repeat(S.a.filter((v) => v === k).length); });
        box.querySelector('.ak-left').textContent = `Thẻ ${i + 1}/${n}`;
        if (shown === i) return;
        shown = i;
        const after = S.a.indexOf(null, i + 1);
        stack.innerHTML = `${after >= 0 ? `<div class="ak-card is-under" aria-hidden="true">${face(q, after)}</div>` : ''}<div class="ak-card is-top">${face(q, i)}</div>`;
      },
      result(a, full) { S.a = Array.isArray(a) ? a.slice() : q.rows.map(() => null); table.hidden = true; rows.hidden = false; rows.innerHTML = rowsHtml(full); },
    };
  }

  function fill(box, q, S) {
    const slots = q.segs.filter(Number.isInteger);
    box.innerHTML = `<p class="ar-kind-hint">${hint(q)}</p>${textHtml(q, (i) => `<button type="button" class="ak-blank" data-slot="${i}"></button>`)}
      <div class="ak-bank">${q.options.map((w, k) => `<button type="button" class="ak-tok" data-w="${k}">${esc(w)}<kbd>${k + 1}</kbd></button>`).join('')}</div>${bar('Xoá hết')}`;
    S.a = slots.map(() => null);
    const blanks = [...box.querySelectorAll('[data-slot]')], words = [...box.querySelectorAll('[data-w]')];
    const redraw = () => box.dispatchEvent(new Event('ak:paint'));
    function put(k) {
      if (S.locked || k < 0 || k >= q.options.length) return;
      if (!q.reuse) { const o = S.a.indexOf(k); if (o >= 0) S.a[o] = null; }
      S.a[S.cur] = k;
      sfx('click');
      const after = S.a.findIndex((v, i) => v === null && i > S.cur), any = S.a.indexOf(null);
      if (after >= 0) S.cur = after; else if (any >= 0) S.cur = any;
    }
    blanks.forEach((b) => b.addEventListener('click', () => { if (S.locked) return; S.cur = +b.dataset.slot; S.a[S.cur] = null; sfx('click'); redraw(); }));
    words.forEach((b, k) => b.addEventListener('click', () => { put(k); redraw(); }));
    return {
      total: slots.length, done: () => S.a.filter((v) => v !== null).length, value: () => S.a.slice(), reset() { S.a = slots.map(() => null); S.cur = 0; },
      key: (k) => put(k - 1),
      type(e) { if (e.key !== 'Backspace') return false; const i = S.a.map((v) => v !== null).lastIndexOf(true); if (i >= 0) { S.a[i] = null; S.cur = i; } return true; },
      hint() { for (let i = 0; i < Math.ceil(slots.length / 2); i++) S.a[i] = q.correct[i]; S.a.forEach((v, i) => { if (v !== null && v !== q.correct[i]) S.a[i] = null; }); S.cur = Math.max(0, S.a.indexOf(null)); },
      paint() {
        blanks.forEach((b) => { const i = +b.dataset.slot, v = S.a[i]; b.textContent = v === null ? '' : q.options[v]; b.classList.toggle('is-on', v !== null); b.classList.toggle('is-cur', !S.locked && i === S.cur); b.setAttribute('aria-label', v === null ? `Chỗ trống ${i + 1}` : `Chỗ trống ${i + 1}: ${q.options[v]}`); });
        words.forEach((b, k) => b.classList.toggle('is-used', !q.reuse && S.a.includes(k)));
      },
      result(a, full) {
        const m = X.marks(full, a);
        blanks.forEach((b) => { const i = +b.dataset.slot; b.classList.add(m[i] ? 'is-ok' : 'is-bad'); b.textContent = full.options[full.correct[i]]; });
        box.querySelector('.ak-bank').hidden = true;
      },
    };
  }

  /** Bấm vào hình: bấm chỗ nào cắm ghim chỗ đó, bấm gần ghim cũ thì gỡ. Bàn phím: mũi tên dời tâm, dấu cách cắm ghim. */
  function spot(box, q, S) {
    box.innerHTML = `<p class="ar-kind-hint">${hint(q)}</p><div class="ak-picbox" tabindex="0" role="application" aria-label="Hình của câu hỏi. Mũi tên để di chuyển, dấu cách để cắm ghim">${picHtml(q, [], false)}<span class="ak-cross" hidden></span></div>${bar('')}`;
    const pic = box.querySelector('.ak-pic'), pins = box.querySelector('.ak-pins'), cross = box.querySelector('.ak-cross');
    pic.appendChild(cross);
    const at = { x: 50, y: 50 };
    // Câu hỏi dài ngắn khác nhau → hình cao vừa khít phần màn hình còn lại, đáy hình không chui xuống dưới nút Chốt
    const img = pic.querySelector('img'), go = box.querySelector('.ar-kind-bar');
    function fit() {
      if (!pic.isConnected || S.locked) { global.removeEventListener('resize', fit); return; }
      const left = global.innerHeight - (pic.getBoundingClientRect().top + global.scrollY) - go.offsetHeight - 40;
      img.style.maxHeight = Math.max(170, Math.round(left)) + 'px';
      const over = document.documentElement.scrollHeight - global.innerHeight; // còn phải cuộn: bớt đúng phần thừa
      if (over > 0) img.style.maxHeight = Math.max(170, Math.round(img.getBoundingClientRect().height - over)) + 'px';
    }
    img.addEventListener('load', fit); global.addEventListener('resize', fit);
    requestAnimationFrame(fit); setTimeout(fit, 700); // lần 2: sau khi đề mở ra xong
    function drop(x, y) {
      const r = pic.getBoundingClientRect();
      const near = S.a.findIndex((p) => { const t = X.at(p); return Math.hypot((t.x - x) / 100 * r.width, (t.y - y) / 100 * r.height) < 16; });
      if (near >= 0) S.a.splice(near, 1);
      else { if (S.a.length >= q.need) S.a.shift(); const v = X.pinOf(x, y); if (!S.a.includes(v)) S.a.push(v); }
      sfx('click');
    }
    pic.addEventListener('click', (e) => {
      if (S.locked) return;
      const r = pic.getBoundingClientRect();
      drop((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
      box.dispatchEvent(new Event('ak:paint'));
    });
    return {
      total: q.need, done: () => S.a.length, value: () => S.a.slice(),
      type(e) {
        const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
        if (d) { at.x = Math.max(0, Math.min(99.9, at.x + d[0])); at.y = Math.max(0, Math.min(99.9, at.y + d[1])); cross.hidden = false; cross.style.left = at.x + '%'; cross.style.top = at.y + '%'; return true; }
        if (e.key === ' ' && !cross.hidden) { drop(at.x, at.y); return true; }
        return false;
      },
      paint() { pins.innerHTML = S.a.map((p) => { const t = X.at(p); return `<i class="ak-pin" style="left:${t.x}%;top:${t.y}%"></i>`; }).join(''); if (S.locked) cross.hidden = true; },
      result(a, full) { box.querySelector('.ak-picbox').innerHTML = picHtml(Object.assign({}, full, { pic: q.pic }), Array.isArray(a) ? a : [], true); },
    };
  }

  function word(box, q, S) {
    const keys = q.unit === 'phim';
    box.innerHTML = `<p class="ar-kind-hint">${hint(q)}</p><div class="ak-word-slots">${slotsHtml(q)}</div>
      <div class="ak-tiles${keys ? ' is-keys' : ''}">${q.options.map((t, k) => `<button type="button" class="ak-tile" data-t="${k}" style="--i:${k}">${esc(t)}</button>`).join('')}</div>${bar('Xoá hết')}`;
    const tiles = [...box.querySelectorAll('[data-t]')], slots = [...box.querySelectorAll('[data-ls]')];
    const redraw = () => box.dispatchEvent(new Event('ak:paint'));
    const add = (k) => { if (S.locked || S.a.includes(k) || S.a.length >= q.need) return false; S.a.push(k); sfx('click'); return true; };
    tiles.forEach((b, k) => b.addEventListener('click', () => { add(k); redraw(); }));
    slots.forEach((s) => s.addEventListener('click', () => { const i = +s.dataset.ls; if (S.locked || i >= S.a.length) return; S.a.splice(i, 1); sfx('click'); redraw(); }));
    return {
      total: q.need, done: () => S.a.length, value: () => S.a.slice(), reset() { S.a = []; },
      type(e) {
        if (e.key === 'Backspace') { S.a.pop(); return true; }
        if (keys || e.key.length !== 1 || !/[\p{L}\d]/u.test(e.key)) return false;
        const c = e.key.toUpperCase(), free = (f) => q.options.findIndex((t, k) => !S.a.includes(k) && f(t));
        const k = free((t) => t === c) >= 0 ? free((t) => t === c) : free((t) => bare(t) === bare(c)); // gõ không dấu cũng nhận
        if (k < 0) return false;
        add(k);
        return true;
      },
      hint() { S.a = q.correct.slice(0, Math.ceil(q.need / 2)); },
      paint() {
        slots.forEach((s, i) => { const v = S.a[i]; s.textContent = v === undefined ? '' : q.options[v]; s.classList.toggle('is-on', v !== undefined); s.classList.toggle('is-cur', !S.locked && i === S.a.length); });
        tiles.forEach((b, k) => b.classList.toggle('is-used', S.a.includes(k)));
      },
      result(a, full) {
        const m = X.marks(full, a);
        S.a = Array.isArray(a) ? a.slice() : [];
        this.paint();
        slots.forEach((s, i) => { s.classList.remove('is-cur'); s.classList.add(m[i] ? 'is-ok' : 'is-bad'); });
        box.querySelector('.ak-tiles').hidden = true;
        if (!m.every(Boolean)) box.querySelector('.ak-word-slots').insertAdjacentHTML('beforeend', slotsHtml(full, full.correct, () => 'is-key'));
      },
    };
  }

  // ── Màn chiếu (giáo viên) ──
  function viewHtml(q, o) {
    const opt = o || {}, rv = opt.reveal;
    const cnt = (i) => (rv && opt.parts && opt.total ? `<small class="ak-cnt">${opt.parts[i]}/${opt.total} em đúng</small>` : '');
    const head = `<p class="ar-kind-hint">${hint(q)}</p>`;
    if (q.kind === 'sort') {
      return `${head}<div class="ak-legend">${q.options.map((t, k) => `<span class="c${k}">${esc(t)}</span>`).join('')}</div><ul class="ak-rows is-view">${q.rows.map((_, i) => `<li><div class="ak-row">${face(q, i)}${cnt(i)}${rv ? `<em class="c${q.correct[i]}">${esc(q.options[q.correct[i]])}</em>` : ''}</div></li>`).join('')}</ul>`;
    }
    if (q.kind === 'fill') {
      return `${head}${textHtml(q, (i) => (rv ? `<b class="ak-blank is-on is-ok">${esc(q.options[q.correct[i]])}${cnt(i)}</b>` : '<b class="ak-blank"></b>'))}${rv ? '' : `<div class="ak-bank">${q.options.map((w) => `<span class="ak-tok">${esc(w)}</span>`).join('')}</div>`}`;
    }
    if (q.kind === 'spot') return `${head}<div class="ak-picbox">${picHtml(q, rv ? opt.pins || [] : [], rv)}</div>`;
    return `${head}<div class="ak-word-slots">${slotsHtml(q, rv ? q.correct : null, rv ? () => 'is-ok' : null)}</div>${rv ? '' : `<div class="ak-tiles${q.unit === 'phim' ? ' is-keys' : ''}">${q.options.map((t, k) => `<span class="ak-tile" style="--i:${k}">${esc(t)}</span>`).join('')}</div>`}`;
  }

  /** Xem lại câu vừa làm: đáp án đúng, chỗ nào em làm sai thì ghi rõ em đã chọn gì. a = null: chưa trả lời. */
  function recapHtml(q, a) {
    const has = X.isAnswer(q, a), m = X.marks(q, a);
    if (q.kind === 'spot') return `<span class="ak-picbox">${picHtml(q, has ? a : [], true)}</span>`;
    if (q.kind === 'sort') return `<ul class="ak-rows is-view">${q.rows.map((_, i) => `<li><div class="ak-row${has ? (m[i] ? ' is-ok' : ' is-bad') : ''}">${face(q, i)}<em class="c${q.correct[i]}">${esc(q.options[q.correct[i]])}</em></div></li>`).join('')}</ul>`;
    if (q.kind === 'fill') return textHtml(q, (i) => `<b class="ak-blank is-on ${!has ? '' : m[i] ? 'is-ok' : 'is-bad'}">${esc(q.options[q.correct[i]])}</b>${has && !m[i] ? `<s>${esc(q.options[a[i]])}</s>` : ''}`);
    return `<div class="ak-word-slots">${has && !m.every(Boolean) ? slotsHtml(q, a, (i) => (m[i] ? 'is-ok' : 'is-bad')) : ''}${slotsHtml(q, q.correct, () => (has && m.every(Boolean) ? 'is-ok' : 'is-key'))}</div>`;
  }

  global.EduArenaKindsPlay = { hint, viewHtml, recapHtml, mount(box, q, opts) {
    // Bấm/kéo trong khung → vẽ lại qua sự kiện 'ak:paint' (khung bị thay mới mỗi câu nên gỡ nghe của câu trước)
    if (box._akOff) box._akOff();
    let ctl = null;
    const h = () => { if (ctl) ctl.repaint(); };
    box.addEventListener('ak:paint', h);
    box._akOff = () => box.removeEventListener('ak:paint', h);
    ctl = mount(box, q, opts);
    return ctl;
  } };
})(window);
