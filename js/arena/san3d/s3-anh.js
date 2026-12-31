/* ============================================================
   js/arena/san3d/s3-anh.js — bộ vẽ phụ của Sân trường 3D: chụp chân dung người mẫu và chụp toàn cảnh sân.
   Dùng cho Tủ đồ, sân trên màn chiếu của phòng cả lớp, tranh trang chủ. Nạp SAU s3-nguoi.js. 0 mạng, 0 Firebase.
     EduSan3D.phuVe()                     → { ren, cv }  bộ vẽ phụ dùng chung (Tham quan phòng cũng vẽ bằng bộ này)
     EduSan3D.chanDung(look, o)           → Promise<địa chỉ ảnh>; o: { kieu: 'nguoi' | 'nua' | 'dau', lon, xoay }. Chụp lần lượt, có nhớ ảnh cũ
     EduSan3D.mauSong(khungVe, look)      → { doi(look), dung(), xoay(rad), dien('vay') }  người mẫu đứng thật trong Tủ đồ, kéo để xoay
     EduSan3D.anhSan(canh, o)             → Promise<địa chỉ ảnh> toàn cảnh sân; o: { w, h, mat: [x, y, z], nhin: [x, y, z], goc, xay, nguoi: [{ look | lon, x, z, quay, tu }] }
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  let phu = null;
  S3.phuVe = function () {
    if (phu) return phu;
    const cv = document.createElement('canvas'), ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.outputColorSpace = T.SRGBColorSpace; ren.setClearColor(0, 0);
    phu = { cv, ren, ban: false };
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); phu = null; xuong = null; });
    return phu;
  };

  // ── Phòng chụp: ánh sáng buổi sáng, nền trong suốt, bóng mềm dưới chân ──
  let xuong = null;
  function phongChup() {
    if (xuong) return xuong;
    const P = S3.phuVe(), L = S3.sang({ buoi: 'sang', troi: 'nang' }), sc = new T.Scene(), tr = S3.troi(P.ren, L);
    sc.environment = tr.env; sc.environmentIntensity = .85;
    const mt = new T.DirectionalLight(L.nang, 3.1); mt.position.set(-2.2, 3.4, 3.4); mt.target.position.set(0, .8, 0); mt.castShadow = true; mt.shadow.mapSize.set(1024, 1024); Object.assign(mt.shadow.camera, { left: -.9, right: .9, top: 1, bottom: -1, near: .5, far: 9 }); mt.shadow.normalBias = .012; mt.shadow.bias = -.0004; mt.shadow.radius = 3;
    const ven = new T.DirectionalLight('#cfe0f2', .9); ven.position.set(2.6, 2.2, -2.4);
    sc.add(mt, mt.target, ven, new T.HemisphereLight(L.troi, L.dat, .7));
    const c = S3.khungVe(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(30,20,12,.62)'); r.addColorStop(.5, 'rgba(30,20,12,.26)'); r.addColorStop(1, 'rgba(30,20,12,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const bong = new T.Mesh(new T.PlaneGeometry(.74, .50), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); bong.rotation.x = -Math.PI / 2; bong.position.y = .003; sc.add(bong);
    return (xuong = { sc, bong, cam: new T.PerspectiveCamera(15, .62, .5, 30), phoi: L.phoi });
  }
  function ngam(kieu, w, h, lon) {
    const x = phongChup(), P = S3.phuVe(), c = x.cam, dau = kieu === 'dau', nua = kieu === 'nua', cao = dau ? (lon ? .60 : .58) : nua ? .98 : lon ? 1.86 : 1.62, y = dau ? (lon ? 1.40 : 1.20) : nua ? .92 : lon ? .86 : .745, /* dau học sinh (26/12/2026): đầu anime nhỏ hơn nên khung chụp sát hơn, mặt to rõ trên thẻ */ D = cao / 2 / Math.tan(c.fov * Math.PI / 360); /* nua: nửa người trên, thấy rõ đồ cầm tay */
    c.aspect = w / h; c.position.set(0, y + (dau ? .03 : nua ? .10 : .22), D); c.lookAt(0, y, 0); c.updateProjectionMatrix(); x.bong.visible = !dau && !nua;
    if (P.cv.width !== w || P.cv.height !== h) { P.ren.setPixelRatio(1); P.ren.setSize(w, h, false); }
    P.ren.toneMappingExposure = x.phoi; return x;
  }
  const nho = new Map(), hang = [], nghi = (ms) => new Promise((r) => setTimeout(r, ms || 0));
  let dangChup = false;
  async function mot(v) {
    const w = v.kieu === 'dau' ? 220 : v.kieu === 'nua' ? 240 : 250, h = v.kieu === 'dau' ? 220 : v.kieu === 'nua' ? 260 : 406, x = ngam(v.kieu, w, h, v.lon), P = S3.phuVe(), n = S3.nguoi(v.look, { lon: v.lon, hat: 5 });
    n.tinh = true; /* ảnh chụp: không bắt trúng lúc đang gãi đầu */ n.quay(v.xoay, true); for (let i = 0; i < 30; i++) n.khung(.05); n.chopMi(0);
    /* biên dịch shader ở nền rồi mới vẽ: tấm đầu tiên không làm đứng trang. Trong lúc chờ, chỗ khác có thể đã đổi khung bộ vẽ nên ngắm lại; bộ vẽ bị mất hoặc bận thì để lượt sau */
    try {
      if (P.ren.compileAsync) { await P.ren.compileAsync(n.goc, x.cam, x.sc); for (let i = 0; phu === P && P.ban && i < 100; i++) await nghi(400); }
      if (phu !== P) throw new Error('mất bộ vẽ phụ');
      x.sc.add(n.goc); ngam(v.kieu, w, h, v.lon); P.ren.render(x.sc, x.cam); return P.cv.toDataURL('image/webp', .9);
    } finally { x.sc.remove(n.goc); n.bo(); }
  }
  async function chay() {
    const v = hang[0]; if (!v) { dangChup = false; return; }
    if (phu && phu.ban) { setTimeout(chay, 400); return; } // Tham quan phòng đang dùng bộ vẽ
    hang.shift();
    try { if (!nho.has(v.khoa)) nho.set(v.khoa, await mot(v)); v.xong(nho.get(v.khoa)); } catch (e) { v.hong(e); }
    requestAnimationFrame(chay);
  }
  S3.chanDung = (look, o) => new Promise((xong, hong) => {
    o = o || {}; const v = { look, kieu: o.kieu || 'nguoi', lon: o.lon, xoay: o.xoay === undefined ? .32 : o.xoay, xong, hong }; v.khoa = JSON.stringify([look, v.kieu, v.lon, v.xoay]);
    if (nho.has(v.khoa)) { xong(nho.get(v.khoa)); return; }
    hang.push(v); if (!dangChup) { dangChup = true; requestAnimationFrame(chay); }
  });

  /** Người mẫu đứng thật (thở, nhìn quanh); kéo ngang hoặc phím mũi tên để xoay. */
  S3.mauSong = function (cv, look, yen) {
    const g = cv.getContext('2d'), tl = Math.min(2, global.devicePixelRatio || 1); let n = null, raf = 0, t0 = performance.now(), xoay = .32, dich = .32, keo = null, dem = 0;
    const doi = (l) => { if (n) n.bo(); n = S3.nguoi(l, { hat: 5, toi: 1 }); n.giay = 12; /* động tác Blender kiểu phim cắt giấy */ n.quay(xoay, true); for (let i = 0; i < 30; i++) n.khung(.05); dem = 0; if (!raf) raf = requestAnimationFrame(ve); };
    function ve(t) {
      raf = 0; if (!cv.isConnected || !n) { dung(); return; }
      const dt = Math.min(.05, (t - t0) / 1000); t0 = t; dem++;
      const w = Math.round(cv.clientWidth * tl), h = Math.round(cv.clientHeight * tl);
      if (w && h && !document.hidden && (!yen || dem < 3 || keo || Math.abs(dich - xoay) > .002)) {
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        xoay += (dich - xoay) * (1 - Math.exp(-dt * 10)); n.quay(xoay, true); n.khung(yen ? 0 : dt);
        const x = ngam('nguoi', w, h); x.sc.add(n.goc); S3.phuVe().ren.render(x.sc, x.cam); x.sc.remove(n.goc); g.clearRect(0, 0, w, h); g.drawImage(S3.phuVe().cv, 0, 0);
      }
      raf = requestAnimationFrame(ve);
    }
    const dung = () => { cancelAnimationFrame(raf); raf = 0; if (n) n.bo(); n = null; };
    cv.addEventListener('pointerdown', (e) => { keo = { x: e.clientX, g: dich }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (keo) dich = keo.g + (e.clientX - keo.x) * .014; });
    ['pointerup', 'pointercancel'].forEach((k) => cv.addEventListener(k, () => { keo = null; }));
    cv.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { dich += e.key === 'ArrowLeft' ? -.5 : .5; e.preventDefault(); } });
    doi(look);
    /* nút trong Tủ đồ: xoay nửa vòng tay, làm một động tác ngắn */
    const xoayB = (v) => { dich += v; }, dienB = (k) => { if (n) { n.dien(k, 1700); dem = 0; } };
    return { doi, dung, xoay: xoayB, dien: dienB };
  };

  // ── Toàn cảnh sân trường, chụp một tấm rồi bỏ cảnh ──
  const nhoSan = new Map();
  S3.anhSan = async function (canh, o) {
    o = o || {}; const khoa = JSON.stringify([canh && [canh.mua, canh.buoi, canh.troi, canh.dip, canh.sk], o]);
    if (nhoSan.has(khoa)) return nhoSan.get(khoa);
    const P = S3.phuVe(), L = S3.sang(canh); const sc = new T.Scene(), tr = S3.troi(P.ren, L); await nghi(); /* nhường máy giữa các phần nặng, trang vẫn bấm được */ S3.demNay = !!L.dem; const D = S3.canhSan({ canh, mo: o.mo || { lop: 1, tin: 1, tv: 1, tt: 1, bt: 1 }, xay: o.xay || [], L });
    sc.background = tr.nen; sc.environment = tr.env; sc.environmentIntensity = L.moi; sc.fog = new T.FogExp2(L.suong, L.mu * .55); sc.add(D.nhom);
    const mt = new T.DirectionalLight(L.nang, L.luc); mt.castShadow = true; mt.shadow.mapSize.set(4096, 4096); Object.assign(mt.shadow.camera, { left: -23, right: 23, top: 20, bottom: -18, near: 1, far: 80 }); mt.shadow.bias = -.0004; mt.shadow.normalBias = .035; mt.shadow.radius = L.xam ? 5 : 2; mt.position.copy(L.huong).multiplyScalar(36); sc.add(mt, mt.target, new T.HemisphereLight(L.troi, L.dat, L.dem ? 1.7 : .95));
    S3.chung.uUot.value = canh && /mua|phun/.test(canh.troi) ? (canh.troi === 'mua' ? 1 : .6) : 0; D.co.forEach((c) => S3.layCo(c, 1.2, 1));
    await nghi();
    const ng = (o.nguoi || []).map((a, i) => { const n = S3.nguoi(a.look ? global.EduArenaBanCore.norm(a.look) : null, { lon: a.lon, hat: i + 2, net: .6 }); n.tu = a.tu || 'dung'; n.ngoi = a.ngoi || 0; if (a.tu === 'di') { n.v = a.v || 1.3; n.ph = i * 1.9 + 1; } n.goc.position.set(a.x, D.caoNen(a.z), a.z); n.quay(a.quay || 0, true); if (a.dien) n.dien(a.dien, 4000); for (let k = 0; k < 40; k++) n.khung(.04); sc.add(n.goc); return n; });
    const cam = new T.PerspectiveCamera(o.goc || 30, o.w / o.h, .2, 420); cam.position.set(...o.mat); cam.lookAt(...o.nhin); if (o.lech) cam.setViewOffset(o.w, o.h, o.lech[0] * o.w, o.lech[1] * o.h, o.w, o.h); cam.updateMatrixWorld();
    await Promise.all(S3.cho); if (P.ren.compileAsync) await P.ren.compileAsync(sc, cam);
    S3.chung.uUot.value = canh && /mua|phun/.test(canh.troi) ? (canh.troi === 'mua' ? 1 : .6) : 0;
    P.ren.setPixelRatio(1); P.ren.setSize(o.w, o.h, false); P.ren.toneMappingExposure = L.phoi * (L.dem ? 1.4 : 1); P.ren.render(sc, cam);
    const a = P.cv.toDataURL('image/webp', o.net || .84), diem = (o.diem || []).map((d) => { const v = new T.Vector3(...d).project(cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; });
    ng.forEach((n) => n.bo()); sc.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.map && m.material.map.isCanvasTexture && !m.material.alphaTest) m.material.map.dispose(); }); tr.bo(); mt.shadow.dispose();
    const kq = { anh: a, diem }; nhoSan.set(khoa, kq); return kq;
  };
})(window);
