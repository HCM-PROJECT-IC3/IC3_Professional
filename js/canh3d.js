/* ============================================================
   js/canh3d.js — bộ dựng cảnh 3D bằng CSS + camera đi theo cuộn trang (kể chuyện theo cuộn), dùng chung cho
   "Tham quan phòng" của Đấu trường (js/arena/arena-tq.js) và trang Khám phá máy tính (js/kham-pha/kp-app.js).
   Khối một màu, viền mảnh: không gradient mượt, không ảnh, không phát sáng. 0 mạng, 0 Firebase.

   Toạ độ (đơn vị ~ px của cảnh): x sang phải, y lên trên, z về phía người xem. cam = [x, y, z, quay phải (độ), cúi xuống (độ)].
     EduCanh3D.mat(x, y, z, w, h, mau, o)        mặt phẳng tâm (x, y, z); o: ry, rx, g, cls, bg, html, k, id
     EduCanh3D.hop(x, y, z, w, h, d, mau, o)     khối hộp, tâm đáy (x, z), đáy ở độ cao y; o: gon, sau, ry, g, cls, id
     EduCanh3D.nhan(x, y, z, chu, g, ry, s)      nhãn tên (s: cỡ, mặc định .1), chân nhãn ở (x, y, z), chỉ hiện ở chặng có nhóm g
     EduCanh3D.camAt(ds, f) / chuongAt(n, f)     camera ở vị trí cuộn f, chặng đang đọc
     EduCanh3D.chay({ cuon, canh, tg, ds, ... }) bộ máy: nghe cuộn, tính phối cảnh, camera trôi êm, sáng nhóm đồ vật theo chặng
   ============================================================ */
(function (global) {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => { try { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  // ── Bộ dựng (trả chuỗi HTML) ──
  const tron = (c, t, k) => { const a = parseInt(c.slice(1), 16), b = parseInt(t.slice(1), 16); return '#' + [16, 8, 0].map((s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k).toString(16).padStart(2, '0')).join(''); };
  const toi = (c, k) => tron(c, '#000000', k), sang = (c, k) => tron(c, '#ffffff', k);
  const them = (o) => (o.g ? ` data-g="${o.g}"` : '') + (o.id ? ` data-id="${o.id}"` : '');
  /** Mặt phẳng. k: vẽ chữ to k lần rồi thu lại (chữ nét khi camera lại gần). */
  function mat(x, y, z, w, h, mau, o) {
    o = o || {};
    const k = o.k || 1, tf = `translate3d(${x}px,${-y}px,${z}px)${o.ry ? ` rotateY(${o.ry}deg)` : ''}${o.rx ? ` rotateX(${o.rx}deg)` : ''}${o.rz ? ` rotateZ(${o.rz}deg)` : ''}${k !== 1 ? ` scale(${1 / k})` : ''}`;
    return `<span class="c3-m${o.cls ? ' ' + o.cls : ''}${o.g ? ' c3-g' : ''}"${them(o)} style="width:${w * k}px;height:${h * k}px;margin:${-h * k / 2}px 0 0 ${-w * k / 2}px;background:${o.bg || mau};transform:${tf}">${o.html || ''}</span>`;
  }
  /** Khối hộp: mặt trước, trên, 2 bên (o.gon: chỉ trước + trên; o.sau: thêm mặt sau; o.duoi: thêm mặt đáy). o.mat: HTML mặt trước. */
  function hop(x, y, z, w, h, d, mau, o) {
    o = o || {};
    const f = (W, H, tf, c, html) => `<span class="c3-f" style="width:${W}px;height:${H}px;margin:${-H / 2}px 0 0 ${-W / 2}px;background:${c};transform:${tf}">${html || ''}</span>`;
    let s = f(w, h, `translateZ(${d / 2}px)`, mau, o.mat) + f(w, d, `rotateX(90deg) translateZ(${h / 2}px)`, sang(mau, 0.16));
    if (!o.gon) s += f(d, h, `rotateY(90deg) translateZ(${w / 2}px)`, toi(mau, 0.14)) + f(d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, toi(mau, 0.2));
    if (o.sau) s += f(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, toi(mau, 0.26));
    if (o.duoi) s += f(w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, toi(mau, 0.3));
    return `<span class="c3-o${o.cls ? ' ' + o.cls : ''}${o.g ? ' c3-g' : ''}"${them(o)} style="transform:translate3d(${x}px,${-(y + h / 2)}px,${z}px)${o.ry ? ` rotateY(${o.ry}deg)` : ''}">${s}</span>`;
  }
  /** s: cỡ nhãn so với chữ 50px (cảnh nhỏ, camera gần: .1; cảnh lớn, camera xa: .3 trở lên). */
  const nhan = (x, y, z, chu, g, ry, s) => `<span class="c3-nhan c3-g" data-g="${g}" style="transform:translate3d(${x}px,${-y}px,${z}px)${ry ? ` rotateY(${ry}deg)` : ''} scale(${s || 0.1}) translate(-50%,-100%)">${esc(chu)}</span>`;

  // ── Camera theo cuộn ──
  const keo = (a, lo, hi) => Math.min(hi, Math.max(lo, a));
  const em = (u) => u * u * (3 - 2 * u);
  function camAt(ds, f) {
    if (!ds || !ds.length) return [0, 0, 0, 0, 0];
    const n = ds.length, x = keo(Number(f) || 0, 0, n - 1);
    if (n === 1) return ds[0].cam.slice();
    const i = Math.min(n - 2, Math.floor(x)), u = em(x - i), a = ds[i].cam, b = ds[i + 1].cam;
    return a.map((v, k) => v + (b[k] - v) * u);
  }
  const chuongAt = (n, f) => keo(Math.round(Number(f) || 0), 0, Math.max(0, n - 1));

  /** Bộ máy cuộn. o = { cuon (khung cuộn), canh (khung phối cảnh), tg (thế giới), ds (chặng), goc (đổi P), onChang(k), onKhung(f), onVe(fv) }.
      onVe chạy mỗi khung hình camera còn trôi, với vị trí cuộn đã làm mượt: dùng để di chuyển đồ vật theo cuộn.
      Mỗi chặng cao đúng 1 khung cuộn: f = scrollTop / clientHeight. Trả { den(k), coLai(), dung(), f(), k(), cam() }. */
  function chay(o) {
    const S = { f: 0, fv: 0, k: -1, raf: 0, t: 0, P: 800, cam: camAt(o.ds, 0), muc: null }; // fv: vị trí cuộn đã làm mượt (đi cùng camera)
    S.muc = S.cam.slice();
    const g = [...o.tg.querySelectorAll('.c3-g')].map((el) => [el, el.dataset.g.split(' ')]);
    const ve = () => {
      const [x, y, z, quay, cui] = S.cam;
      o.tg.style.transform = `translateZ(${S.P}px) rotateX(${(-cui).toFixed(3)}deg) rotateY(${quay.toFixed(3)}deg) translate3d(${(-x).toFixed(2)}px,${y.toFixed(2)}px,${(-z).toFixed(2)}px)`;
      if (o.onVe) o.onVe(S.fv);
    };
    function chang(k) {
      S.k = k;
      const nh = o.ds[k].g ? o.ds[k].g.split(' ') : [];
      g.forEach(([el, ds]) => el.classList.toggle('is-sang', ds.some((x) => nh.includes(x))));
      if (o.onChang) o.onChang(k);
    }
    function troi(t) {
      const dt = S.t ? Math.min(0.05, (t - S.t) / 1000) : 0.016; S.t = t;
      const a = 1 - Math.exp(-dt * 9);
      let xa = 0;
      S.cam = S.cam.map((v, i) => { const nv = v + (S.muc[i] - v) * a; xa = Math.max(xa, Math.abs(S.muc[i] - nv)); return nv; });
      S.fv += (S.f - S.fv) * a; xa = Math.max(xa, Math.abs(S.f - S.fv) * 100);
      if (xa < 0.05) { S.cam = S.muc.slice(); S.fv = S.f; }
      ve();
      S.raf = xa < 0.05 ? 0 : requestAnimationFrame(troi);
    }
    function cuon() {
      const h = o.cuon.clientHeight || 1;
      S.f = o.cuon.scrollTop / h;
      S.muc = camAt(o.ds, S.f);
      const k = chuongAt(o.ds.length, S.f);
      if (k !== S.k) chang(k);
      if (o.onKhung) o.onKhung(S.f);
      if (reduced()) { S.cam = S.muc.slice(); S.fv = S.f; ve(); return; }
      if (!S.raf) { S.t = 0; S.raf = requestAnimationFrame(troi); }
    }
    /** Góc nhìn ngang như nhau trên máy tính và điện thoại. */
    function coLai() {
      const w = o.canh.clientWidth || 1, h = o.canh.clientHeight || 1;
      S.P = Math.round(o.goc ? o.goc(w, h) : Math.max(w * 0.6, h * 0.55));
      o.canh.style.perspective = S.P + 'px';
      cuon(); ve();
    }
    const scrollFn = () => cuon();
    o.cuon.addEventListener('scroll', scrollFn, { passive: true });
    global.addEventListener('resize', coLai);
    coLai();
    return {
      den(k) { o.cuon.scrollTo({ top: keo(k, 0, o.ds.length - 1) * o.cuon.clientHeight, behavior: reduced() ? 'auto' : 'smooth' }); },
      coLai, f: () => S.f, fv: () => S.fv, k: () => S.k, cam: () => S.cam, muc: () => S.muc,
      dung() { cancelAnimationFrame(S.raf); o.cuon.removeEventListener('scroll', scrollFn); global.removeEventListener('resize', coLai); },
    };
  }

  global.EduCanh3D = { esc, reduced, tron, toi, sang, mat, hop, nhan, camAt, chuongAt, chay };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.EduCanh3D;
})(typeof window !== 'undefined' ? window : globalThis);
