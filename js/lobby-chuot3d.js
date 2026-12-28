/* ============================================================
   js/lobby-chuot3d.js — con chuột voxel 3D thật (three.js) làm "cái ná" ở cổng Xác minh trường, 25/12/2026.
   js/lobby-slingshot.js nạp file này (sau js/vendor/three-san.min.js, chung bản với Đấu trường nên máy đã vào Đấu trường
   thì có sẵn trong bộ nhớ đệm) chỉ khi máy có card hình thật và không bật giảm chuyển động; còn lại giữ ảnh
   img/lobby/chuot-vox.webp (cùng hình, dựng bằng scripts/blender/chuot-vox.py).
   Lưới voxel giống hệt script Blender: thân oval, rãnh hai nút, bánh xe vàng, nút DPI, nút bên, dải đèn 3 màu, hai chốt móc dây.
   Mỗi tầng là một lớp giấy (màu xen kẽ), đế tối rộng hơn thân 1 ô làm viền → khối voxel kiểu giấy cắt.
   Chuột đung đưa nhẹ; em kéo phím đạn thì chuột ngả theo, quay về hướng nhắm, dây cao su 3D căng tới phím; thả tay thì giật lại.
   Phím đạn vẫn là nút HTML #ssBall (bấm, bàn phím, máy đọc màn hình như cũ): file này chỉ đặt nó đúng chỗ giữa hai chốt.
   Chỉ vẽ khi cổng đang hiện, tab đang mở và còn trong hạn thuc(ms); hết hạn thì vẽ nốt tới khi lò xo đứng yên rồi nghỉ. 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE;
  if (!T) return;

  const S = 0.1, SZ = 0.085, NX = 25, NY = 37, C = 12, NUT_Y = 21;
  const MAU = {
    de: 0x34404f, vo: 0xf7f9fc, vo2: 0xe2e9f2, nut: 0xd6e9f9, nut2: 0xb7d4ee, ranh: 0x7f9bb7,
    banh: 0xf2c94c, banh2: 0xc99a1e, dpi: 0x2f7fc4, ben: 0x8fa3b8, cam: 0xe8664f, lam: 0x2f7fc4, luc: 0x3f9a62, chot: 0xf2c94c,
  };
  const inside = (i, y) => { const xc = i - C, yc = y + 0.5, ax = 11.6 - Math.max(0, yc - 16) * 0.12; return Math.abs(xc / ax) ** 2.3 + Math.abs((yc - 18) / 18) ** 2.3 <= 1; };
  const height = (i, y) => { const xc = i - C, yc = y + 0.5, v = 1 - (xc / 13) ** 2 - ((yc - 13) / 23) ** 2; return Math.max(4, 2 + Math.round(8 * Math.sqrt(Math.max(0, v)))); };

  /** Lưới voxel → BufferGeometry (chỉ mặt lộ ra, màu theo đỉnh). Trả thêm toạ độ hai đầu chốt và chỗ phím đạn nằm. */
  function dung() {
    const cells = new Map(), key = (i, y, z) => i + ',' + y + ',' + z;
    const put = (i, y, z, tag) => cells.set(key(i, y, z), tag || '');
    for (let y = 0; y < NY; y++) for (let i = 0; i < NX; i++) {
      if (!inside(i, y)) continue;
      let h = height(i, y);
      if (i === C && y >= NUT_Y) h -= 1;
      for (let z = 0; z < h; z++) put(i, y, z);
      if (i === C && y >= 25 && y <= 29) { put(i, y, h); put(i, y, h + 1); }
      if (i === C && (y === 22 || y === 23)) put(i, y, h);
    }
    for (let y = -1; y <= NY; y++) for (let i = -1; i <= NX; i++) {
      if (cells.has(key(i, y, 0))) continue;
      let gan = false; for (let a = -1; a <= 1 && !gan; a++) for (let b = -1; b <= 1; b++) if (inside(i + a, y + b)) { gan = true; break; }
      if (gan) put(i, y, 0, 'de');
    }
    for (let y = 12; y < 20; y++) if (y !== 16) { put(0, y, 3, 'ben'); put(0, y, 4, 'ben'); }
    const chot = [];
    for (const sx of [-1, 1]) {
      const ci = C + sx * 7, top = Math.max(height(ci, 31), height(ci + sx, 31));
      for (const a of [0, sx]) for (const b of [31, 32]) for (let z = top; z < top + 5; z++) put(ci + a, b, z, 'chot');
      chot.push([ci - C + sx * 0.5, 32, top + 5]);
    }
    const edge = (i, y) => !inside(i + 1, y) || !inside(i - 1, y) || !inside(i, y + 1) || !inside(i, y - 1);
    const mau = (i, y, z) => {
      const tag = cells.get(key(i, y, z)); if (tag) return tag;
      if (z === 0) return 'de';
      const h = height(i, y);
      if (i === C && y >= 25 && y <= 29 && z >= h - 1) return y % 2 ? 'banh' : 'banh2';
      if (i === C && (y === 22 || y === 23) && z >= h - 1) return 'dpi';
      if ((z === 1 || z === 2) && edge(i, y)) { const a = ((Math.atan2(y - 18, i - C) * 180 / Math.PI) + 360) % 360; return a > 20 && a < 160 ? 'luc' : (a >= 160 && a < 300 ? 'lam' : 'cam'); }
      if (i === C && y >= NUT_Y && z === h - 2) return 'ranh';
      if (y >= NUT_Y) return z % 2 ? 'nut' : 'nut2';
      return z % 2 ? 'vo' : 'vo2';
    };
    /* voxel (i, y, z) → three: x sang phải, y lên trên (tầng), z âm là phía đầu chuột */
    const P = (i, y, z) => [(i - C - 0.5) * S, z * SZ, -(y) * S];
    const DIR = [[1, 0, 0, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [-1, 0, 0, [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
      [0, 1, 0, [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
      [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0, 0, -1, [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]];
    const pos = [], col = [], nor = [], c = new T.Color();
    for (const k of cells.keys()) {
      const [i, y, z] = k.split(',').map(Number);
      const hx = MAU[mau(i, y, z)];
      for (const [dx, dy, dz, q] of DIR) {
        if (cells.has(key(i + dx, y + dy, z + dz))) continue;
        /* độ sáng tô sẵn theo hướng mặt (như scripts/blender/chuot-vox.py SANG): trên 1, mặt sau (phía em) .8, hai bên .9, đáy .6 */
        const k = dz > 0 ? 1 : dz < 0 ? 0.6 : dy < 0 ? 0.8 : 0.9;
        c.setRGB((hx >> 16 & 255) / 255 * k, (hx >> 8 & 255) / 255 * k, (hx & 255) / 255 * k, T.SRGBColorSpace);
        const v = q.map(([a, b, cc]) => P(i + a, y + b, z + cc));
        for (const n of [0, 1, 2, 0, 2, 3]) { pos.push(...v[n]); col.push(c.r, c.g, c.b); nor.push(dx, dz, -dy); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    /* đổi trục Blender (z lên) → three (y lên) là một phép quay: thứ tự đỉnh (mặt trước) giữ nguyên */
    const tip = chot.map(([x, y, z]) => new T.Vector3(x * S, z * SZ, -y * S));
    const rest = new T.Vector3(0, 5 * SZ, -32 * S);
    return { g, tip, rest };
  }

  /** Lò xo tắt dần cho một số: x tiến về đích, có vượt nhẹ rồi về (cảm giác dây cao su). */
  const loXo = (k, d) => ({ x: 0, v: 0, t: 0, step(dt) { this.v += (this.t - this.x) * k * dt; this.v *= Math.pow(d, dt * 60); this.x += this.v * dt;
    if (!Number.isFinite(this.x) || Math.abs(this.x) > 3) { this.x = this.t; this.v = 0; } /* chốt an toàn: không bao giờ văng xa */ return this.x; } });

  function mount(aim, ball) {
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return null; }
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const cv = renderer.domElement; cv.className = 'ss-3d-cv'; cv.setAttribute('aria-hidden', 'true');
    aim.insertBefore(cv, aim.firstChild);

    const scene = new T.Scene();
    const { g, tip, rest } = dung();
    g.computeBoundingBox(); const tam = new T.Vector3(); g.boundingBox.getCenter(tam);
    g.translate(-tam.x, 0, -tam.z); tip.forEach((p) => p.sub(new T.Vector3(tam.x, 0, tam.z))); rest.sub(new T.Vector3(tam.x, 0, tam.z));
    const chuot = new T.Group(), than = new T.Group(); chuot.add(than); scene.add(chuot);
    than.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true }))); /* màu phẳng giấy cắt, không cần đèn */
    /* bóng phẳng dưới chuột (đĩa mờ), như tờ giấy đổ bóng */
    const bong = new T.Mesh(new T.CircleGeometry(1.45, 40), new T.MeshBasicMaterial({ color: 0x1e3c5a, transparent: true, opacity: 0.13, depthWrite: false }));
    bong.rotation.x = -Math.PI / 2; bong.scale.set(1, 1.3, 1); bong.position.set(0.12, -0.02, -0.1); chuot.add(bong);
    /* hai dây cao su: trụ mảnh nối đầu chốt → phím đạn */
    /* luôn vẽ đè lên thân chuột (dây căng phía trên chuột, như ná thật) */
    const day = [0, 1].map(() => { const m = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1, 6), new T.MeshBasicMaterial({ color: 0x34404f, depthTest: false })); m.renderOrder = 5; scene.add(m); return m; });
    const mauDay = () => day.forEach((m) => m.material.color.setHex(document.documentElement.dataset.theme === 'dark' ? 0xc9d6e3 : 0x34404f));
    mauDay();

    const cam = new T.PerspectiveCamera(26, 1, 0.1, 50);
    const GOC = 46 * Math.PI / 180, XA = 10.2, NHIN = new T.Vector3(0, 0.25, 0.05);
    cam.position.set(0, NHIN.y + Math.cos(GOC) * XA, NHIN.z + Math.sin(GOC) * XA); cam.lookAt(NHIN);

    let W = 0, H = 0, ox = 0, oy = 0;
    const size = () => {
      const r = cv.getBoundingClientRect(), a = aim.getBoundingClientRect();
      W = r.width; H = r.height; ox = r.left - a.left; oy = r.top - a.top;
      if (!W || !H) return;
      renderer.setPixelRatio(Math.min((global.devicePixelRatio || 1) * ((a.width / aim.offsetWidth) || 1), 2.5)); /* nét theo cả hệ số phóng của khối */
      renderer.setSize(W, H, false);
      cam.aspect = W / H; cam.updateProjectionMatrix();
    };
    const ro = global.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(aim); size();

    const ngua = loXo(140, 0.86), quay = loXo(120, 0.86), nhun = loXo(160, 0.84);
    let keo = null, t0 = performance.now(), raf = 0, chay = false, lan = 0, toi = 0, tg = 0, doLai = true, zf = 1, bx0 = -1e4, by0 = -1e4;
    const v = new T.Vector3(), w = new T.Vector3(), nd = new T.Vector2(), ray = new T.Raycaster(), mp = new T.Plane(), up = new T.Vector3(0, 1, 0);
    const toScreen = (p) => { v.copy(p).project(cam); return [(v.x + 1) / 2 * W + ox, (1 - v.y) / 2 * H + oy]; };
    const noi = (m, a, b) => { w.subVectors(b, a); const L = w.length(); m.position.copy(a).addScaledVector(w, 0.5); m.scale.set(1, Math.max(L, 0.001), 1); m.quaternion.setFromUnitVectors(up, w.normalize()); };

    function frame(now) {
      raf = 0; if (!chay) return;
      const nhanh = keo || lan < 3 || dangRung();
      if (!nhanh && now - t0 < 30) { raf = requestAnimationFrame(frame); return; } /* chỉ đung đưa: 30 khung/giây là đủ mượt */
      const dt = Math.max(0, Math.min(0.05, (now - t0) / 1000)); t0 = now; /* mốc rAF có thể sớm hơn performance.now() lúc start(): dt âm làm lò xo văng (đã gặp) */
      /* khối cổng đổi zoom (lobby-slingshot.js vua()) thì ResizeObserver không báo: tự đo lại, mỗi 15 khung hoặc khi được báo (doLai). Không đo mỗi khung: đọc bố cục xen với ghi kiểu làm máy yếu tính lại nhiều lần */
      if (doLai || lan % 15 === 0) { doLai = false; const r = cv.getBoundingClientRect(), q = aim.getBoundingClientRect();
        if (Math.abs(r.width - W) > 0.5 || Math.abs(r.height - H) > 0.5) size(); else { ox = r.left - q.left; oy = r.top - q.top; } zf = (q.width / aim.offsetWidth) || 1; }
      tg += dt; const t = tg; /* đồng hồ riêng: nghỉ rồi chạy tiếp không giật */
      /* đích của lò xo: kéo thì ngả về phía em + quay theo hướng nhắm; thả thì về 0 (lò xo tự vượt nhẹ = giật lại) */
      if (keo) { ngua.t = keo.dy * 0.32; quay.t = -keo.dx * 0.45; nhun.t = -Math.hypot(keo.dx, keo.dy) * 0.05; }
      else { ngua.t = 0; quay.t = Math.sin(t * 0.8) * 0.09; nhun.t = 0; }
      chuot.rotation.x = ngua.step(dt);
      chuot.rotation.y = quay.step(dt);
      chuot.rotation.z = -quay.x * 0.18;
      than.position.y = nhun.step(dt) + (keo ? 0 : Math.sin(t * 1.7) * 0.025);
      chuot.updateMatrixWorld(true);
      /* phím đạn nằm giữa hai chốt: đặt nút HTML đúng chỗ (lúc kéo, lobby-slingshot.js dời nó bằng transform) */
      const [rx, ry] = toScreen(v.copy(rest).applyMatrix4(than.matrixWorld));
      /* zf: khối cổng đang phóng/thu (CSS zoom). Lệch dưới 0,3px thì để yên, khỏi tính lại bố cục */
      const bx = rx / zf, by = ry / zf;
      if (Math.abs(bx - bx0) > 0.3 || Math.abs(by - by0) > 0.3) { bx0 = bx; by0 = by; ball.style.left = bx + 'px'; ball.style.top = by + 'px'; }
      /* đầu dây ở phím: tia từ máy quay qua tâm nút cắt mặt phẳng đứng qua chỗ phím nằm */
      if (keo) { const br = ball.getBoundingClientRect(), cr = cv.getBoundingClientRect(); nd.set(((br.left + br.width / 2 - cr.left) / W) * 2 - 1, -(((br.top + br.height / 2 - cr.top) / H) * 2 - 1)); }
      else nd.set(((rx - ox) / W) * 2 - 1, -(((ry - oy) / H) * 2 - 1)); /* không kéo: tâm phím chính là chỗ vừa đặt */
      ray.setFromCamera(nd, cam);
      const restW = rest.clone().applyMatrix4(than.matrixWorld);
      mp.setFromNormalAndCoplanarPoint(cam.getWorldDirection(w).negate(), restW);
      const end = ray.ray.intersectPlane(mp, new T.Vector3()) || restW;
      tip.forEach((p, k) => noi(day[k], p.clone().applyMatrix4(than.matrixWorld), end));
      if (++lan % 30 === 0) mauDay();
      renderer.render(scene, cam);
      if (lan === 2) aim.classList.add('ss-3d'); /* có hình 3D rồi mới ẩn ảnh phẳng */
      if (keo || lan < 3 || now < toi || dangRung()) raf = requestAnimationFrame(frame);
    }
    /* lò xo còn chuyển động rõ (vừa thả tay) thì chưa nghỉ */
    const dangRung = () => Math.abs(ngua.v) > 0.02 || Math.abs(nhun.v) > 0.02 || Math.abs(ngua.x) > 0.01;
    const goi = () => { if (chay && !raf) { t0 = performance.now(); raf = requestAnimationFrame(frame); } };
    const api = {
      start() { if (chay) return; chay = true; toi = Math.max(toi, performance.now() + 1200); size(); goi(); },
      stop() { chay = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      /** Vẽ thêm ms mili giây (kể từ bây giờ) rồi nghỉ; 0 = nghỉ ngay khi lò xo đứng yên. */
      thuc(ms) { doLai = true; toi = ms ? Math.max(toi, performance.now() + ms) : 0; if (ms) goi(); },
      /** dx, dy ∈ [-1, 1]: độ kéo đã chia cho bán kính kéo tối đa */
      pull(dx, dy) { keo = { dx, dy }; goi(); },
      release(shot) { keo = null; if (shot) { ngua.v -= 9; nhun.v += 1.2; } goi(); },
      kick() { ngua.v -= 6; goi(); },
    };
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); api.stop(); aim.classList.remove('ss-3d'); cv.remove(); });
    return api;
  }

  global.EduChuot3D = { mount };
})(window);
