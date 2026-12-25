/* ============================================================
   js/canh3d.js — bộ dựng cảnh 3D bằng CSS + camera đi theo cuộn trang (kể chuyện theo cuộn), dùng chung cho
   "Tham quan phòng" của Đấu trường (js/arena/arena-tq.js) và trang Khám phá máy tính (js/kham-pha/kp-app.js).
   Khối một màu, viền mảnh: không gradient mượt, không ảnh, không phát sáng. 0 mạng, 0 Firebase.

   Toạ độ (đơn vị ~ px của cảnh): x sang phải, y lên trên, z về phía người xem. cam = [x, y, z, quay phải (độ), cúi xuống (độ)].
     EduCanh3D.mat(x, y, z, w, h, mau, o)        mặt phẳng tâm (x, y, z); o: ry, rx, g, cls, bg, html, k, id
     EduCanh3D.hop(x, y, z, w, h, d, mau, o)     khối hộp, tâm đáy (x, z), đáy ở độ cao y; o: gon, sau, ry, g, cls, id
     EduCanh3D.nhan(x, y, z, chu, g, ry, s)      nhãn tên (s: cỡ, mặc định .1), chân nhãn ở (x, y, z), chỉ hiện ở chặng có nhóm g
     EduCanh3D.camAt(ds, f) / chuongAt(n, f)     camera ở vị trí cuộn f, chặng đang đọc (chặng có duong: [[x, y, z, quay, cúi]…] thì đi theo đường đó)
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
    const i = Math.min(n - 2, Math.floor(x)), u = em(x - i), a = ds[i].cam, b = ds[i + 1].cam, m = ds[i].duong;
    if (m && m.length > 1) { const t = u * (m.length - 1), j = Math.min(m.length - 2, Math.floor(t)), w = t - j; return m[j].map((v, k) => v + (m[j + 1][k] - v) * w); } // đường cong dựng sẵn (Blender) từ chặng i tới i + 1
    return a.map((v, k) => v + (b[k] - v) * u);
  }
  const chuongAt = (n, f) => keo(Math.round(Number(f) || 0), 0, Math.max(0, n - 1));

  // ── Bỏ vẽ vật ngoài tầm nhìn (o.loc): cảnh lớn mà máy yếu vẫn cuộn êm ──
  /** Hình cầu bao một phần tử gốc của cảnh, tính từ transform viết sẵn của nó và các con: [x, y, z, bán kính] (toạ độ CSS, y xuống dưới). */
  function cauBao(el) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    (function di(e, m) {
      if (!e.style || e.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
      const M = e.style.transform ? m.multiply(new DOMMatrix(e.style.transform.replace(/translate\(-50%, ?-100%\)/, ''))) : m;
      const w = (parseFloat(e.style.width) || 0) / 2, h = (parseFloat(e.style.height) || 0) / 2;
      if (w || h || !e.children.length || e.classList.contains('c3-nhan')) [[-w, -h], [w, -h], [-w, h], [w, h]].forEach(([x, y]) => { const p = M.transformPoint(new DOMPoint(x, y, 0)); [p.x, p.y, p.z].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); });
      if (!w && !h) [...e.children].forEach((c) => di(c, M));
    })(el, new DOMMatrix());
    const c = lo.map((v, i) => (v + hi[i]) / 2);
    return [...c, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + (el.classList.contains('c3-nhan') ? 130 : 0)];
  }
  /** Hình cầu c (+ du) có lọt vào khung nhìn không. kh = { P, trai, phai, tren, duoi } (px từ tâm nhìn tới 4 mép). */
  function trongKhung(c, du, cam, kh) {
    const r = c[3] + du, q = cam[3] * Math.PI / 180, t = -cam[4] * Math.PI / 180;
    const dx = c[0] - cam[0], dy = c[1] + cam[1], dz = c[2] - cam[2];
    const x = dx * Math.cos(q) + dz * Math.sin(q), z1 = -dx * Math.sin(q) + dz * Math.cos(q);
    const y = dy * Math.cos(t) - z1 * Math.sin(t), s = -(dy * Math.sin(t) + z1 * Math.cos(t)); // s: khoảng cách phía trước camera
    if (s < -r) return false;
    const ngoai = (v, m) => v * kh.P - m * s > r * Math.hypot(kh.P, m);
    return !(ngoai(x, kh.phai) || ngoai(-x, kh.trai) || ngoai(y, kh.duoi) || ngoai(-y, kh.tren));
  }

  /** Bộ máy cuộn. o = { cuon (khung cuộn), canh (khung phối cảnh), tg (thế giới), ds (chặng), goc (đổi P), onChang(k), onKhung(f), onVe(fv), lia (độ nghiêng theo chuột, bỏ trống là tắt),
      loc(el) (số px vật có thể dời khỏi chỗ gốc, null là luôn vẽ; bỏ trống thì không lọc vật ngoài tầm nhìn) }.
      onVe chạy mỗi khung hình camera còn trôi, với vị trí cuộn đã làm mượt: dùng để di chuyển đồ vật theo cuộn.
      Mỗi chặng cao đúng 1 khung cuộn: f = scrollTop / clientHeight. Trả { den(k), coLai(), dung(), f(), k(), cam() }. */
  function chay(o) {
    const S = { lx: 0, ly: 0, mx: 0, my: 0, f: 0, fv: 0, k: -1, raf: 0, t: 0, P: 800, cam: camAt(o.ds, 0), muc: null }; // fv: vị trí cuộn đã làm mượt (đi cùng camera)
    S.muc = S.cam.slice();
    const g = [...o.tg.querySelectorAll('.c3-g')].map((el) => [el, el.dataset.g.split(' ')]);
    const vat = o.loc ? [...o.tg.children].map((el) => ({ el, du: o.loc(el), an: false })).filter((v) => v.du != null).map((v) => Object.assign(v, { c: cauBao(v.el) })) : [];
    function locVat(cam) {
      vat.forEach((v) => { const an = !trongKhung(v.c, v.du + 20, cam, S.kh); if (an !== v.an) { v.an = an; v.el.classList.toggle('is-ngoai', an); } });
    }
    const ve = () => {
      const [x, y, z] = S.cam, quay = S.cam[3] + S.lx, cui = S.cam[4] + S.ly;
      o.tg.style.transform = `translateZ(${S.P}px) rotateX(${(-cui).toFixed(3)}deg) rotateY(${quay.toFixed(3)}deg) translate3d(${(-x).toFixed(2)}px,${y.toFixed(2)}px,${(-z).toFixed(2)}px)`;
      if (vat.length) locVat([x, y, z, quay, cui]);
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
      if (o.lia) { S.lx += (S.mx - S.lx) * a; S.ly += (S.my - S.ly) * a; xa = Math.max(xa, Math.abs(S.mx - S.lx) * 5, Math.abs(S.my - S.ly) * 5); }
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
      S.kh = { P: S.P, trai: o.tg.offsetLeft, phai: w - o.tg.offsetLeft, tren: o.tg.offsetTop, duoi: h - o.tg.offsetTop }; // đo một lần, không đo lại mỗi khung hình
      cuon(); ve();
    }
    const scrollFn = () => cuon();
    // o.lia (độ): rê chuột thì góc nhìn nghiêng theo một chút, thấy được chiều sâu của cảnh. Chỉ với chuột thật.
    const liaFn = (e) => {
      if (e.pointerType !== 'mouse' || reduced()) return;
      S.mx = (e.clientX / (global.innerWidth || 1) - 0.5) * 2 * o.lia; S.my = (e.clientY / (global.innerHeight || 1) - 0.5) * o.lia;
      if (!S.raf) { S.t = 0; S.raf = requestAnimationFrame(troi); }
    };
    if (o.lia) global.addEventListener('pointermove', liaFn, { passive: true });
    o.cuon.addEventListener('scroll', scrollFn, { passive: true });
    global.addEventListener('resize', coLai);
    coLai();
    return {
      den(k) { o.cuon.scrollTo({ top: keo(k, 0, o.ds.length - 1) * o.cuon.clientHeight, behavior: reduced() ? 'auto' : 'smooth' }); },
      coLai, f: () => S.f, fv: () => S.fv, k: () => S.k, cam: () => S.cam, muc: () => S.muc, P: () => S.P,
      dung() { cancelAnimationFrame(S.raf); o.cuon.removeEventListener('scroll', scrollFn); global.removeEventListener('resize', coLai); global.removeEventListener('pointermove', liaFn); },
    };
  }

  global.EduCanh3D = { esc, reduced, tron, toi, sang, mat, hop, nhan, camAt, chuongAt, cauBao, trongKhung, chay };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.EduCanh3D;
})(typeof window !== 'undefined' ? window : globalThis);
