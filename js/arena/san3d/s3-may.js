/* ============================================================
   js/arena/san3d/s3-may.js — máy quay và vòng vẽ của Sân trường 3D. Một bộ vẽ dùng chung cho cả trang, hai khu được giữ lại để qua cổng là hiện ngay.
     EduSan3D.may(o)          → M   o: { yeu(): máy quá chậm hoặc mất WebGL thì quay về tranh vẽ, moiKhung(dt): chạy trước mỗi khung hình }
       M.dat(khung, canh)     gắn vào khung, dựng (hoặc lấy lại) khu; canh: { khu, canh, mo, xay, nguoi, em, yen }
       M.S                    trạng thái trò chơi đọc mỗi khung hình: x, y, vx, vy, ban, khu
       M.chieu(X, Y, Z)       điểm trong cảnh → { x, y, d } trong khung (px), d: khoảng cách
       M.dam(px, py)          điểm trong khung → toạ độ trò chơi trên mặt sân
   Máy chậm thì tự bớt dần: độ nét, bóng đổ; vẫn chậm thì báo yeu(). Ẩn trang, cuộn khỏi khung, mở hộp thoại thì ngừng vẽ.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const X = S3.X, Z = S3.Z, PI = Math.PI, kep = (v, a, b) => Math.max(a, Math.min(b, v)), em = (u) => u * u * (3 - 2 * u);

  function May(o) {
    const M = { S: null, kho: {}, goc: 0, vaoTrong: 0, gocDich: 0, tien: 0, tienDich: 0, b: 0, nv: {}, muc: Math.max(S3.mucNho(), S3.dienThoai() ? 1 : 0), v: 0, nheMay: S3.dienThoai() }; /* nheMay: điện thoại hoặc khung nhỏ, bớt việc mỗi khung hình */
    const cv = document.createElement('canvas'); cv.className = 'sn-3d'; cv.setAttribute('aria-hidden', 'true');
    const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.outputColorSpace = T.SRGBColorSpace;
    const cam = new T.PerspectiveCamera(36, 2, .15, 420), tam = new T.Vector3(0, 1.3, 0), vt = new T.Vector3(0, 2.4, 12), _p = new T.Vector3(), _q = new T.Vector3(); let datNgay = true;
    M.cv = cv; M.ren = ren; M.cam = cam;
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); M.dung(); o.yeu('mat'); });

    // ── Cảnh: dựng một lần cho mỗi khu + mùa + buổi + công trình, đổi khu thì lấy lại ──
    function boCanh(C) { C.scene.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.map && m.material.map.isCanvasTexture && !m.material.alphaTest) m.material.map.dispose(); }); Object.values(C.nv).forEach((n) => n.bo()); C.khuon.forEach((d) => d.dispose()); C.troi.bo(); C.mt.shadow.dispose(); if (C.bong) C.bong.bo(); }
    const khoaCua = (c) => JSON.stringify([c.canh && [c.canh.mua, c.canh.buoi, c.canh.troi, c.canh.dip, c.canh.sk], c.mo, c.xay]);
    const sanCo = (c) => { const cu = M.kho[c.khu]; return cu && cu.khoa === khoaCua(c) ? cu : null; };
    const catKho = (c, C) => { const cu = M.kho[c.khu]; if (cu && cu !== C) boCanh(cu); return (M.kho[c.khu] = C); };
    /* dựng một mạch (đổi khu, đổi mùa); lần mở đầu dùng dungTruoc() */
    function canhCua(c) { const co = sanCo(c); if (co) return co; const b = dungCanh(c); let r; do r = b.next(); while (!r.done); return catKho(c, r.value); }
    /** Dựng cảnh từng phần, giữa các phần nhường cho trang (em vẫn bấm được sân dạng tranh). con(): false thì bỏ dở. Hứa trả true khi cảnh đã sẵn trong kho. */
    M.dungTruoc = (c, con) => new Promise((ok, hong) => {
      if (sanCo(c)) { ok(true); return; }
      const b = dungCanh(c);
      const buoc = () => { try {
        if (!con()) { ok(false); return; }
        const het = performance.now() + 12; let r; do r = b.next(); while (!r.done && performance.now() < het);
        if (!r.done) { setTimeout(buoc, 0); return; }
        if (sanCo(c)) boCanh(r.value); else catKho(c, r.value);
        ok(true);
      } catch (e) { hong(e); } };
      buoc();
    });
    /* ánh sáng môi trường tạm, khai đúng kiểu và cỡ bản thật (S3.troi 2048 × 1024 → khối 512, 7 nấc): chỉ để dịch chất liệu trước, không bao giờ vẽ bằng nó. Lệch kiểu thì mỗi chất liệu bị dịch hai lần: tests/e2e arena-san đếm */
    const moiGia = () => { const t = new T.CanvasTexture({ width: 512, height: 512 }); t.mapping = 301; /* CubeReflectionMapping */ t.isPMREMTexture = true; t.mipmaps = [512, 256, 128, 64, 32, 16, 8].map((c) => ({ width: c, height: c })); return t; };
    const khuonRt = new T.WebGLRenderTarget(4, 4);
    /* Từng bước (yield): dựng một mạch làm máy chậm đứng khoảng 4 giây */
    function* dungCanh(c) {
      const khoa = khoaCua(c), L = S3.sang(c.canh); S3.demNay = !!L.dem; const scene = new T.Scene(), tinh = []; scene.environment = moiGia(); scene.fog = new T.FogExp2(L.suong, L.mu);
      const mt = new T.DirectionalLight(L.nang, L.luc); mt.castShadow = true; mt.shadow.mapSize.setScalar(M.muc > 1 || M.nheMay ? 1024 : 2048); Object.assign(mt.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 70 }); mt.shadow.bias = -.0004; mt.shadow.normalBias = .030; mt.shadow.radius = L.xam ? 5 : 2; scene.add(mt, mt.target); mt.shadow.autoUpdate = false; const bong = M.nheMay ? null : S3.bongDong(scene, mt, tinh, { co: M.muc ? 1024 : 2048, ngang: 9, doc: 9, nhoe: L.xam ? 4 : 1.7 }); scene.add(new T.HemisphereLight(L.troi, L.dat, L.dem ? 1.7 : .95));
      /* đèn, sương đã đủ: đưa người và cảnh cho card hình dịch chất liệu ngay khi vừa dựng (việc này chạy song song), dựng xong là gần như dịch xong */
      const dich = (g) => { try { ren.compile(g, cam, scene); } catch (e) { /* để lượt dịch chính lo */ } };
      /* Khuôn đổ bóng: bình thường chỉ dịch ở lần vẽ bóng đầu, cái này xong mới tới cái kia (hơn 1 giây). Khai y như thư viện 3D khai (mặt, ảnh, ngưỡng trong suốt) rồi đưa dịch song song; khớp thì lần vẽ bóng dùng lại luôn */
      const khuon = new Map(), dichBong = (g) => { const cu = ren.getRenderTarget(), suong = scene.fog; ren.setRenderTarget(khuonRt); scene.fog = null; /* lượt vẽ bóng không có sương */ try { g.traverse((m) => { if (!m.isMesh || !m.castShadow || m.customDepthMaterial || Array.isArray(m.material)) return; const v = m.material, a = v.alphaToCoverage ? .5 : v.alphaTest, side = v.shadowSide !== null ? v.shadowSide : [T.BackSide, T.FrontSide, T.DoubleSide][v.side], k = [!!m.isSkinnedMesh, !!m.isInstancedMesh, !!m.instanceColor, side, v.map ? v.map.channel + '' + v.map.colorSpace : 0, a > 0, Object.keys(m.geometry.attributes).sort()].join(); if (khuon.has(k)) return; const d = new T.MeshDepthMaterial({ side, map: v.map, alphaTest: a }); khuon.set(k, d); m.material = d; try { ren.compile(m, cam, scene); } finally { m.material = v; } }); } catch (e) { /* để lượt vẽ bóng lo */ } scene.fog = suong; ren.setRenderTarget(cu); };
      const nguoi = (c.nguoi || []).map((a, i) => [a, i]), C0 = []; const themNguoi = ([a, i]) => { const n = S3.nguoi(a.look, { lon: a.lon, hat: i + 1, net: .72, cap: a.cap, cao: a.lon ? 1 : .95 + ((i * 37) % 11) / 100 }); const tu = a.dang === 'xom' ? 'xom' : a.dang === 'ngoi' || a.lon === 'ongba' ? 'ngoi' : 'dung'; n.tu = tu; n.doc = !!a.doc; n.ngoi = a.lon === 'ongba' ? .28 : a.doc ? .18 : .34; n.a = a; n.id = a.id || 'phu' + i; C0.push(n); scene.add(n.goc); return n; };
      if (nguoi.length) { const g = themNguoi(nguoi.shift()).goc; dich(g); dichBong(g); yield; }
      const troi = S3.troi(ren, L); yield; const D = (c.khu === 'san' ? S3.canhSan : S3.canhCong)({ canh: c.canh, mo: c.mo, xay: c.xay, L }); tinh.push(D.nhom); dich(D.nhom); dichBong(D.nhom); yield;
      scene.background = troi.nen; scene.environment = troi.env; scene.environmentIntensity = L.moi; scene.add(D.nhom);
      const C = { khoa, scene, troi, D, L, mt, bong, khuon, nv: {}, khu: c.khu, canh: c.canh };
      for (const x of nguoi) { themNguoi(x); yield; }
      C0.forEach((n) => { C.nv[n.id] = n; });
      /* nhà búp bê (Bản đồ): các phần mái (s3-canh.js mai) để nhấc lên, vật liệu tán lá (thuộc tính lay) để làm mờ */
      C.mai = []; C.la = new Set(); D.nhom.traverse((m) => { if (!m.isMesh) return; if (/^mai[STN]?$/.test(m.name)) C.mai.push(m); else if (m.geometry.attributes.lay) C.la.add(m.material); });
      C.hat = hat(C); C.bui = bui(scene); C.duong = duong(scene); C.bongTron = bongTron(C); C.cau = c.khu === 'san' ? cau(scene) : null; C.se = c.khu === 'san' ? chim(scene) : null;
      return C;
    }
    /** Mọi người về chỗ, về hướng ban đầu. */
    function veCho(C) {
      Object.values(C.nv).forEach((n) => { const a = n.a; n.X = X(a.x); n.Zz = Z(a.y); n.dich = null; n.tu0 = n.tu === 'di' ? 'dung' : n.tu; n.tu = n.tu0; let g = a.lung ? PI : a.trai ? -.55 : .55; if (a.huong !== undefined) g = a.huong; n.huong0 = g; n.quay(g, true); n.goc.position.set(n.X, C.D.caoNen(n.Zz), n.Zz); });
    }
    const huongNhin = new T.Vector3(); let emLook = '', emNv = null;
    M.dat = function (khung, c) {
      khung.insertBefore(cv, khung.firstChild); M.khung = khung;
      const C = M.C = canhCua(c); M.yen = c.yen; veCho(C); S3.chung.uUot.value = c.canh && /mua|phun/.test(c.canh.troi) ? (c.canh.troi === 'mua' ? 1 : .6) : 0;
      M.em(c.em, true); C.scene.add(emNv.goc); ren.toneMappingExposure = C.L.phoi; M.nv = C.nv; datNgay = true; M.co(); M.sach = true;
      if (C.cau) C.cau.o = 'nam';
      return C;
    };
    M.em = (look, giu) => { const k = JSON.stringify(look); if (emNv && k === emLook) return; const cu = emNv; emNv = M.emNv = S3.nguoi(look, { hat: 23, toi: 1, cap: true, mauCap: '#b5652c' }); emNv.quay(cu ? cu.gocQuay : PI * .12, true); emLook = k; if (cu) { cu.bo(); } if (M.C) M.C.scene.add(emNv.goc); M.sach = giu; };
    M.co = () => { const k = M.khung; if (!k || !k.clientWidth) return; const w = k.clientWidth, h = k.clientHeight, dpr = global.devicePixelRatio || 1, dp = Math.min(dpr, (w < 700 ? [1.5, 1.3, 1] : [1.5, 1, .78])[M.muc]); /* khung nhỏ ít điểm ảnh: giữ nét hơn mà vẫn nhẹ */ if (w === M.w && h === M.h && dp === M.dp) return; /* cỡ không đổi: đổi cỡ canvas là xoá trắng hình */ M.dp = dp; M.nheMay = S3.dienThoai() || w < 700; ren.setPixelRatio(dp); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); M.w = w; M.h = h; M.veLai = true; };

    // ── Chiếu điểm ──
    M.chieu = (x, y, z) => { _p.set(x, y, z); const d = _p.distanceTo(cam.position); _p.project(cam); return { x: (_p.x + 1) / 2 * M.w, y: (1 - _p.y) / 2 * M.h, d, sau: _p.z > 1 }; };
    const tia = new T.Raycaster(), dat0 = new T.Plane(new T.Vector3(0, 1, 0), 0);
    M.dam = (px, py) => { tia.setFromCamera(new T.Vector2(px / M.w * 2 - 1, 1 - py / M.h * 2), cam); const r = tia.ray.intersectPlane(dat0, _q); return r && Math.abs(r.z) < 60 ? { x: S3.ngX(r.x), y: S3.ngY(r.z) } : { x: M.S.x + (px / M.w - .5) * 500, y: 306 }; };

    // ── Hạt rơi, bụi, vạch đường, quả cầu, chim ──
    function hat(C) {
      const c = C.canh || {}, q = S3.ngau(5), g = new T.Group(); C.scene.add(g);
      if (/mua|phun/.test(c.troi)) {
        const n = c.troi === 'mua' ? 900 : 420, d = c.troi === 'mua' ? .42 : .12, v = []; for (let i = 0; i < n; i++) { v.push([(q() - .5) * 24, q() * 9, (q() - .5) * 18]); }
        const geo = new T.BufferGeometry();
        const l = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#dfe8ec', transparent: true, opacity: c.troi === 'mua' ? .34 : .26, depthWrite: false, side: T.DoubleSide })); l.frustumCulled = false; geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 9), 3)); g.add(l);
        return (dt) => { const a = geo.attributes.position, toc = c.troi === 'mua' ? 9.5 : 3.2, r = c.troi === 'mua' ? .0045 : .004; for (let i = 0; i < n; i++) { const k = v[i]; k[1] -= toc * dt; if (k[1] < 0) k[1] += 9; const x = cam.position.x + k[0] + (9 - k[1]) * .06, z = cam.position.z - 9.5 + k[2], y = k[1]; a.setXYZ(i * 3, x - r, y, z); a.setXYZ(i * 3 + 1, x + r, y, z); a.setXYZ(i * 3 + 2, x - .03 * d, y + d, z); } a.needsUpdate = true; };
      }
      const mau = { thu: ['#b98a34', '#9d6d2a'], dong: ['#a04c2e', '#7d3a24'], xuan: ['#e6aab8', '#efc9d0'], he: ['#c03a24', '#d55a38'] }[c.mua]; if (!mau || M.yen) return () => {};
      const n = c.troi === 'gio' ? 34 : 16, h = new T.Shape(); h.moveTo(0, -.5); h.bezierCurveTo(.34, -.2, .30, .25, 0, .5); h.bezierCurveTo(-.30, .25, -.34, -.2, 0, -.5); const im = new T.InstancedMesh(new T.ShapeGeometry(h, 4), new T.MeshStandardMaterial({ roughness: .8, side: T.DoubleSide }), n), ds = [], mx = new T.Matrix4(), e = new T.Euler(), qt = new T.Quaternion(), s = c.mua === 'he' || c.mua === 'xuan' ? .05 : .12; for (let i = 0; i < n; i++) { ds.push([(q() - .5) * 26, q() * 6, -1 + q() * 11, q() * 9, .5 + q() * .5]); im.setColorAt(i, new T.Color(mau[i % 2])); } im.frustumCulled = false; g.add(im);
      return (dt, t) => { const gio = c.troi === 'gio' ? 1.1 : .25; ds.forEach((k, i) => { k[1] -= dt * .55 * k[4]; k[0] += dt * gio; if (k[1] < 0) { k[1] = 5.5; k[0] = cam.position.x + (q() - .5) * 22; } e.set(t * 1.3 * k[4] + k[3], k[3] + t * .7, t * .9 + k[3]); mx.compose(_q.set(k[0] + Math.sin(t * 1.1 + k[3]) * .35, k[1], k[2] + Math.cos(t * .9 + k[3]) * .2), qt.setFromEuler(e), new T.Vector3(s * .7, s, s)); im.setMatrixAt(i, mx); }); im.instanceMatrix.needsUpdate = true; };
    }
    /** Khung nhỏ (điện thoại): bóng người là vệt tròn dưới chân, vẽ một lượt cho cả sân; bóng nhà, bóng cây vẫn đổ thật và chỉ vẽ lại khi em đi xa. */
    function bongTron(C) {
      const h = C.L.huong, dn = Math.hypot(h.x, h.z), xam = !!C.L.xam, dai = xam ? 0 : Math.min(1.25, .85 * dn / h.y), quay = Math.atan2(-h.x, -h.z), qt = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), quay), v0 = new T.Vector3(), co = new T.Vector3();
      const n = (Object.keys(C.nv).length + 1) * 2, im = new T.InstancedMesh(new T.CircleGeometry(.27, 16), new T.MeshBasicMaterial({ color: '#1a1712', transparent: true, opacity: C.L.dem ? .34 : .28, depthWrite: false }), n), mx = new T.Matrix4(); im.geometry.rotateX(-PI / 2); /* mỗi người hai mảng: vệt sát chân và bóng ngả theo hướng nắng, để thấy người đứng trên sân chứ không dán lên nền */ im.frustumCulled = false; im.visible = false; im.renderOrder = 1; C.scene.add(im);
      return (on) => { im.visible = on; if (!on) return; let j = 0; const dat = (v) => { mx.compose(v0.set(v.x, v.y + .03, v.z), qt, co.set(.85, 1, .7)); im.setMatrixAt(j++, mx); if (dai > .1) { const d = dai * .5; mx.compose(v0.set(v.x - h.x / dn * d, v.y + .028, v.z - h.z / dn * d), qt, co.set(.72, 1, .35 + dai * 1.9)); im.setMatrixAt(j++, mx); } }; for (const id in C.nv) if (!C.nv[id].khuat) dat(C.nv[id].goc.position); dat(emNv.goc.position); im.count = j; im.instanceMatrix.needsUpdate = true; };
    }
    let anhBui = null;
    function bui(scene) { if (!anhBui) { const c = S3.khungVe(64, 64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); anhBui = new T.CanvasTexture(c); } const ds = []; for (let i = 0; i < 18; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: anhBui, color: '#c9b899', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.userData.t = 9; m.renderOrder = 3; scene.add(m); ds.push(m); } let k = 0;
      return { them: (x, y, z, tre, to) => { const m = ds[k = (k + 1) % ds.length]; m.position.set(x, y + .05, z); m.userData.t = -(tre || 0); m.userData.s = to || 1; }, khung: (dt) => ds.forEach((m) => { const u = (m.userData.t += dt / .7); m.visible = u > 0 && u < 1; if (!m.visible) return; m.scale.setScalar((.14 + .34 * u) * m.userData.s); m.position.y += dt * .10; m.material.opacity = .30 * (1 - u) * (M.C.L.dem ? .4 : 1); m.quaternion.copy(cam.quaternion); }) }; }
    function duong(scene) { const n = 60, im = new T.InstancedMesh(new T.CircleGeometry(.075, 18), new T.MeshBasicMaterial({ color: '#ffdf7e', transparent: true, opacity: .92 }), n), mx = new T.Matrix4(); im.frustumCulled = false; im.count = 0; im.renderOrder = 1; scene.add(im); const vong = new T.Mesh(new T.TorusGeometry(.26, .022, 6, 36), new T.MeshBasicMaterial({ color: '#fff0b0' })); vong.rotation.x = -PI / 2; vong.visible = false; scene.add(vong);
      /* G5: vệt chân mờ theo đường đi của mặt bằng (s3-mat-bang.js): từng cặp dấu chân trái phải, nhạt màu, không phát sáng */
      const cg = new T.CircleGeometry(.1, 12); cg.scale(.58, 1, 1); const chan = new T.InstancedMesh(cg, new T.MeshBasicMaterial({ color: '#6b5a48', transparent: true, opacity: .6, depthWrite: false }), 90); chan.frustumCulled = false; chan.count = 0; chan.renderOrder = 1; scene.add(chan);
      const eu = new T.Euler(0, 0, 0, 'YXZ'), qq = new T.Quaternion(), mot = new T.Vector3(1, 1, 1), vp = new T.Vector3();
      const datChan = (ds) => { let j = 0; if (ds && ds.length > 1) { let du = .35, ben = 1; for (let i = 1; i < ds.length && j < 90; i++) { const [ax, az] = ds[i - 1], [bx, bz] = ds[i], d = Math.hypot(bx - ax, bz - az); if (d < .01) continue; const ux = (bx - ax) / d, uz = (bz - az) / d, h = Math.atan2(-ux, -uz); let t = du; while (t < d && j < 90) { const x = ax + ux * t - uz * .1 * ben, z = az + uz * t + ux * .1 * ben; eu.set(-PI / 2, h, 0); qq.setFromEuler(eu); vp.set(x, .045 + C0.D.caoNen(z), z); mx.compose(vp, qq, mot); chan.setMatrixAt(j++, mx); ben = -ben; t += .36; } du = t - d; } } chan.count = j; chan.instanceMatrix.needsUpdate = true; };
      let C0 = null;
      return { vong, chan, datChan: (ds, C) => { C0 = C; im.count = 0; datChan(ds); }, dat: (a, b) => { chan.count = 0; if (!a) { im.count = 0; return; } const ax = X(a.x), az = Z(a.y), bx = X(b.x), bz = Z(b.y), d = Math.hypot(bx - ax, bz - az), k = Math.min(n, Math.floor(d / .46)); const cx = (ax + bx) / 2, cz = Math.max(az, bz) + Math.min(1.1, d * .12); let j = 0; for (let i = 1; i <= k; i++) { const t = (i + .2) / (k + .6); if (t * d < .5) continue; const x = (1 - t) * (1 - t) * ax + 2 * t * (1 - t) * cx + t * t * bx, z = (1 - t) * (1 - t) * az + 2 * t * (1 - t) * cz + t * t * bz; mx.makeRotationX(-PI / 2); mx.setPosition(x, .022, z); im.setMatrixAt(j++, mx); } im.count = j; im.instanceMatrix.needsUpdate = true; } }; }
    function cau(scene) { const l = new S3.Lo(), g = new T.Group(); for (let i = 0; i < 4; i++) l.hop('tron', Math.sin(i * 1.57) * .014, .02, Math.cos(i * 1.57) * .014, .022, .11, .004, ['#b8331f', '#c9472c'][i % 2], [Math.cos(i * 1.57) * .3, i * 1.57, -Math.sin(i * 1.57) * .3]); l.tru('tron', 0, 0, 0, .024, .024, .016, '#2f5c80', 12); l.tru('tron', 0, -.012, 0, .020, .020, .012, '#d9b45a', 12); l.xong(g); const db = new T.Mesh(new T.CylinderGeometry(.062, .042, .17, 8), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); db.position.y = .03; db.castShadow = true; g.add(db); /* khối đổ bóng không hiện hình: quả cầu nhỏ hơn ô bản đồ bóng, không có nó thì bóng chỉ là chấm mờ */ scene.add(g); return { g, o: 'nam', bay: null }; }
    function chim(scene) { const ds = [[590, 368], [608, 375], [580, 381]].map(([x, y], i) => { const l = new S3.Lo(), g = new T.Group(); l.cau('tron', 0, .055, 0, .030, .032, .052, '#7d5a40'); l.cau('tron', 0, .048, .014, .024, .024, .036, '#c9b79c'); l.cau('tron', 0, .094, .040, .021, .020, .022, '#6b4630'); l.hinh('tron', new T.CylinderGeometry(.001, .006, .018, 5), S3.mt(0, .092, .066, PI / 2), '#2a2420'); l.hop('tron', 0, .055, -.066, .022, .006, .050, '#4d3626', [.25]); [-1, 1].forEach((s) => { l.thanh('tron', [s * .010, .03, .004], [s * .011, 0, .010], .0022, '#8a6a55', 3); l.cau('tron', s * .017, .098, .050, .0035, .0035, .0035, '#14100e'); }); l.xong(g); const c = [-1, 1].map((s) => { const m = new T.Mesh(new T.PlaneGeometry(.085, .05), new T.MeshStandardMaterial({ color: '#5f4331', side: T.DoubleSide })); m.geometry.translate(s * .0425, 0, 0); m.geometry.rotateX(-PI / 2); m.position.set(s * .018, .070, -.005); m.castShadow = true; g.add(m); return m; }); g.position.set(X(x), 0, Z(y)); g.rotation.y = i * 2.1 + .6; scene.add(g); return { g, c, x: X(x), z: Z(y), i, t: 9, h: 0 }; });
      let bay = false; return { bay: (b) => { if (b !== bay) { bay = b; ds.forEach((k) => { k.t = -k.i * .09; }); } }, khung: (dt, t) => ds.forEach((k) => { k.t += dt; const u = kep(k.t / (bay ? 1.5 : 1.8), 0, 1); k.g.visible = !(bay && u >= 1); const a = bay ? em(u) : 1 - em(u), bayNgay = u < 1 && k.t > 0; k.g.position.set(k.x - a * (3 + k.i * 1.2), a * (4.6 + k.i * .5), k.z - a * 4.5); if (bayNgay) { k.g.rotation.y = bay ? PI + .6 : .6; k.g.rotation.x = bay ? -.5 : .2; k.c.forEach((c, j) => { c.visible = true; c.rotation.z = (j ? 1 : -1) * Math.sin(t * 46 + k.i) * 1.1; }); } else { k.c.forEach((c) => { c.visible = false; }); const p = Math.sin(t * 1.7 + k.i * 2.2); k.g.rotation.x = p > .55 ? .75 * em(kep((p - .55) * 4, 0, 1)) * (Math.sin(t * 15) * .25 + .75) : 0; if (Math.sin(t * .6 + k.i * 1.9) > .985) k.g.rotation.y += dt * 5; } }) }; }

    // ── Cử chỉ của mọi người ──
    M.quayVe = (id, phai) => { const n = M.nv[id]; if (n && n.tu !== 'xom') n.quay(phai ? PI * .36 : -PI * .36); };
    M.dienEm = (kieu, ms) => { if (emNv) emNv.dien(kieu, ms); };
    M.nhinEm = (id) => { const n = M.nv[id]; if (n && emNv && n.tu !== 'xom') n.quay(Math.atan2(emNv.goc.position.x - n.X, emNv.goc.position.z - n.Zz)); };
    M.thoiNhin = (id) => { const n = M.nv[id]; if (n && n.tu !== 'di') n.quay(n.huong0); };
    M.dien = (id, kieu, ms) => { const n = M.nv[id]; if (n) n.dien(kieu, ms); };
    /** G7: người id đi theo chuỗi điểm ds = [[X, Z] mét] (đường của s3-mat-bang.js), tới nơi gọi xong(). dung(id, true) dừng tại chỗ, false đi tiếp. */
    M.diDuong = (id, ds, xong, toc) => { const n = M.nv[id]; if (!n || !ds || !ds.length) return false; n.dich = { ds: ds.map((p) => [p[0], p[1]]), xong, lai: 1, dung: false, toc: toc || .95 }; return true; };
    M.dungDi = (id, on) => { const n = M.nv[id]; if (n && n.dich && n.dich.lai) n.dich.dung = !!on; };
    M.viTriNv = (id) => { const n = M.nv[id]; return n ? [n.X, n.Zz, !!(n.dich && n.dich.lai)] : null; };
    M.di = (id, x, xong) => { const n = M.nv[id]; if (!n) { xong(); return; } n.dich = { X: X(x), xong }; };
    M.daCau = (tu, den, xong) => { const C = M.C, a = M.nv[tu], b = M.nv[den]; if (!C.cau || !a || !b) { xong(); return; } a.quay(Math.atan2(b.X - a.X, b.Zz - a.Zz)); b.quay(Math.atan2(a.X - b.X, a.Zz - b.Zz)); C.cau.bay = { t: -.45, a, b, xong, da: false, den }; };
    M.trong = () => { M.rung = .62 * 3; };

    // ── Một khung hình ──
    let t0 = 0, raf = 0, dem = 0, tb = 0, so = 0, tg = 0;
    function khung(t) {
      raf = 0; if (!M.chay) return;
      raf = requestAnimationFrame(khung);
      const thuc = (t - t0) / 1000; t0 = t; const C = M.C, S = M.S; if (!C || !S || !M.khung.isConnected || !M.w || !M.thay || (o.nghi && o.nghi())) return;
      const dt = kep(thuc, 0, .05); tg += dt; dem++;
      // đo tốc độ: bỏ qua lúc mới mở và lúc trình duyệt tạm ngừng trang
      if (thuc > 0 && thuc < .25) { so++; const bo = M.nheMay ? 25 : 50, het = M.nheMay ? 70 : 140; /* điện thoại: đo nhanh hơn, khỏi giật lâu */ if (so > bo) { tb += thuc; if (so >= het) { const tbinh = tb / (so - bo); so = 0; tb = 0; if (tbinh > .030 && M.tuDong !== false) { if (M.muc < 2) { M.muc++; S3.mucNho(M.muc); M.co(); if (M.muc === 2) { Object.values(M.kho).forEach((k) => { k.mt.shadow.mapSize.set(1024, 1024); if (k.mt.shadow.map) { k.mt.shadow.map.dispose(); k.mt.shadow.map = null; } }); } } else if (tbinh > .062 && !M.giu) { M.dung(); o.yeu('cham'); return; } } } } }
      o.moiKhung(dt);
      S3.chung.uGio.value = M.yen ? 0 : tg * (C.canh && C.canh.troi === 'gio' ? 1.7 : 1); const gio = C.canh && C.canh.troi === 'gio' ? 1.35 : 1;
      // em: vị trí theo trò chơi, bước chân theo quãng đường thật
      const ex = X(S.x), ez = Z(S.y), vx = (S.vx || 0) * S3.K, vz = (S.vy || 0) * S3.K, v = Math.hypot(vx, vz), g = emNv; const nhich = Math.hypot(ex - g.goc.position.x, ez - g.goc.position.z);
      const nen = C.D.caoNen ? C.D.caoNen(ez) : 0; g.yNen = g.yNen === undefined || nhich > 2 ? nen : g.yNen + (nen - g.yNen) * Math.min(1, dt * 14); /* bước lên hiên: lên mềm, không giật */
      g.goc.position.set(ex, g.yNen, ez); g.v += (v - g.v) * (1 - Math.exp(-dt * 12)); if (v > .25) { g.tu = 'di'; g.ph += Math.min(nhich, .5) / (v > 3 ? 1.75 : 1.15) * PI * 2; g.quay(Math.atan2(vx, vz)); const b = Math.floor(g.ph / PI); if (b !== g.b && v > 2.6 && !S3.chung.uUot.value) { C.bui.them(ex - vx * .04, 0, ez - vz * .04, 0, .7); } g.b = b; } else if (g.tu === 'di') { g.tu = 'dung'; g.ph = 0; }
      if (S.nhin && v < .25) { const n = M.nv[S.nhin]; if (n) g.quay(Math.atan2(n.X - ex, n.Zz - ez)); }
      g.khung(dt);
      for (const id in C.nv) { const n = C.nv[id]; if (n.dich && n.dich.ds) { const q = n.dich.ds[0], dX = q[0] - n.X, dZ = q[1] - n.Zz, l = Math.hypot(dX, dZ), b = n.dich.toc * dt; if (n.dich.dung) { n.tu = n.tu0; n.v = 0; } else if (l <= b) { n.X = q[0]; n.Zz = q[1]; n.dich.ds.shift(); if (!n.dich.ds.length) { const x = n.dich.xong; n.dich = null; n.tu = n.tu0; n.v = 0; if (x) x(); } } else { n.X += dX / l * b; n.Zz += dZ / l * b; n.tu = 'di'; n.v = n.dich.toc; n.ph += b / 1.05 * PI * 2; n.quay(Math.atan2(dX, dZ)); } } /* G7: đi theo chuỗi điểm của mặt bằng */ else if (n.dich) { const d = n.dich.X - n.X, b = 1.15 * dt; if (Math.abs(d) <= b) { n.X = n.dich.X; const x = n.dich.xong; n.dich = null; n.tu = n.tu0; n.v = 0; x(); } else { n.X += Math.sign(d) * b; n.tu = 'di'; n.v = 1.15; n.ph += b / 1.05 * PI * 2; n.quay(Math.sign(d) * PI / 2); } } n.goc.position.set(n.X, C.D.caoNen(n.Zz), n.Zz); if (!n.khuat && (Math.abs(n.X - tam.x) < 15 || M.b > .05)) { if ((M.nheMay || M.muc) && n.thua) { n.du = (n.du || 0) + dt; if ((dem + (n.hat || 0)) % 2) continue; n.khung(M.yen ? 0 : n.du); n.du = 0; } /* khung nhỏ hoặc máy yếu, đứng xa: tay chân tính nửa nhịp, vị trí vẫn theo từng khung */ else n.khung(M.yen ? 0 : dt); } }
      if (dem % 2 === 0 && !M.yen) C.D.co.forEach((c) => S3.layCo(c, tg, gio)); else if (M.yen && dem < 3) C.D.co.forEach((c) => S3.layCo(c, 1.2, 1));
      if (!M.yen) C.hat(dt, tg); C.bui.khung(dt); if (C.se) C.se.khung(dt, tg);
      if (C.cau) { const c = C.cau, n = C.nv[c.o], k = c.bay; if (k) { k.t += dt; if (k.t > -.22 && !k.da) { k.da = true; k.a.dien('da', 620); } const u = kep(k.t / 1.15, 0, 1), dau = (p, q2) => { const r = Math.atan2(q2.X - p.X, q2.Zz - p.Zz); return [p.X + Math.sin(r) * .42, p.Zz + Math.cos(r) * .42]; }, a = dau(k.a, k.b), b = dau(k.b, k.a); c.g.position.set(a[0] + (b[0] - a[0]) * u, .32 + 4 * u * (1 - u) * 2.3, a[1] + (b[1] - a[1]) * u); c.g.rotation.set(u * 5, u * 3, (1 - 2 * u) * .9); if (u >= 1) { c.bay = null; c.o = k.den; k.b.dien('da', 520); k.xong(); } } else if (n) { c.g.position.set(n.X + Math.sin(n.gocQuay) * .34, .03, n.Zz + Math.cos(n.gocQuay) * .34); c.g.rotation.set(0, 0, .5); } }
      if (M.rung > 0 && C.D.trong) { M.rung -= dt; const u = (M.rung % .62) / .62; C.D.trong.scale.set(1 + .035 * Math.sin(u * 30) * u, 1 + .035 * Math.sin(u * 30) * u, 1 - .06 * u * Math.abs(Math.sin(u * 22))); if (M.rung <= 0) C.D.trong.scale.setScalar(1); }
      const vg = C.duong.vong; if (S.cham) { vg.visible = true; vg.position.set(X(S.cham.x), .025, Z(S.cham.y)); } else vg.visible = false;
      S3.denHien(C.D.vang);
      mayQuay(dt, ex, ez, vx); if (o.sauMay) o.sauMay(); nheNguoi(C);
      // bóng nắng: khung bóng đi theo em từng nấc để mép bóng không rung
      const bx = Math.round(tam.x / 2) * 2, bz = M.b > .4 ? 2 : Math.round(ez / 4) * 4 - 1; C.mt.target.position.set(bx, 0, bz); C.mt.position.copy(C.L.huong).multiplyScalar(32).add(C.mt.target.position);
      // bóng nhà, cây chỉ đổi khi khung bóng nhảy nấc: lúc đó vẽ lại ngay; còn lại 2 tới 4 khung vẽ lại một lần cho bóng người
      const nhay = bx !== M.bx || bz !== M.bz; M.bx = bx; M.bz = bz;
      if (M.sach || nhay || (!M.nheMay && dem % [4, 6, 12][M.muc] === 0)) { C.mt.shadow.needsUpdate = true; M.sach = false; }
      if (C.bong) { C.bong.co(M.muc ? 1024 : 2048); const g = cam.getWorldDirection(huongNhin); C.bong.theo(ex + g.x * 3.5, 0, ez + g.z * 3.5, C.L.huong); if (M.muc > 1) C.bong.den.shadow.autoUpdate = false, C.bong.den.shadow.needsUpdate = nhay || dem % 2 === 0; }
      ren.render(C.scene, cam); if (C.bong) C.bong.xong(); { const dep = !M.muc && !M.nheMay && S3.dep(); if (dep && M.b < .5) { if (!M.khe) M.khe = S3.khe(ren); if (M.kheO !== C) { M.kheO = C; M.khe.quen(); } M.khe.ve(C.scene, cam); } S3.chinhMau(cv, dep); } C.daVe = true; if (M.lanDau) { const f = M.lanDau; M.lanDau = null; f(); }
    }
    /** Người là phần nặng nhất của cảnh: ai ngoài khung thì thôi vẽ (chừa 3,5 m cho bóng đổ vào khung), ai ở xa thì dùng lưới thưa. Lại gần đủ nét; chênh 1 m giữa hai ngưỡng để không đổi qua đổi lại. */
    const LE = 3.5;
    function nheNguoi(C) {
      const gan = [9, 7.5, 6][M.muc], doc = Math.tan(cam.fov * PI / 360), ngang = doc * cam.aspect, ld = LE * Math.hypot(1, doc), ln = LE * Math.hypot(1, ngang);
      for (const id in C.nv) {
        const n = C.nv[id]; _p.copy(n.goc.position); _p.y += .8; const d = _p.distanceTo(cam.position); _p.applyMatrix4(cam.matrixWorldInverse); const sau = -_p.z;
        n.khuatDi(sau < -LE || Math.abs(_p.x) > sau * ngang + ln || Math.abs(_p.y) > sau * doc + ld);
        if (!n.khuat) n.nhe(d > (n.thua ? gan - 1 : gan));
        n.boVien(M.nheMay && n.thua); n.coBong(!M.nheMay);
      }
      { const d = emNv.goc.position.distanceTo(cam.position), xa = M.nheMay && d > (emNv.thua ? gan - 1 : gan); emNv.nhe(xa); emNv.boVien(xa); emNv.coBong(!M.nheMay); }
      C.bongTron(M.nheMay);
    }
    /** Camera góc nhìn thứ ba: thấp ngang vai người lớn, theo sau em; Bản đồ thì bay lên cao; vào phòng thì tiến tới. */
    function mayQuay(dt, ex, ez, vx) {
      const S = M.S, k = datNgay ? 1 : 1 - Math.exp(-dt * 5.2), hep = M.w / M.h < 1.35, k2 = datNgay ? 1 : 1 - Math.exp(-dt * 4);
      M.b += ((S.ban ? 1 : 0) - M.b) * (M.yen ? 1 : k2); nha();
      if (M.bay && bayMay(dt)) return; M.tien += (M.tienDich - M.tien) * (datNgay ? 1 : 1 - Math.exp(-dt * 9)); const Sb = global.EduMatBang, trongNha = !!(Sb && S.khu === 'san' && ez < -2.45 && Sb.PHONG[Sb.khuCua(ex, ez)]); if (!M.keo) { while (M.gocDich > PI) { M.gocDich -= 2 * PI; M.goc -= 2 * PI; } while (M.gocDich < -PI) { M.gocDich += 2 * PI; M.goc += 2 * PI; } if (!trongNha && Math.hypot(S.vx || 0, S.vy || 0) > 20 && (S.dich || (Math.abs(vx) > .6 && Math.abs(M.gocDich) < .8))) M.gocDich *= Math.exp(-dt * (S.dich ? 1.6 : .7)); } /* tự đi thì máy về sau lưng; em đang xoay nhìn quanh thì giữ góc em chọn */ M.goc += (M.gocDich - M.goc) * (datNgay ? 1 : 1 - Math.exp(-dt * 8));
      // trong phòng (mặt bằng s3-mat-bang.js): máy theo em vào qua cửa, đứng sát tường trước phía trong, thấp hơn, góc rộng hơn; không xuyên tường
      const MB = global.EduMatBang, kv = MB && S.khu === 'san' && ez < -2.45 ? MB.khuCua(ex, ez) : null, ph = kv && MB.PHONG[kv] && !MB.PHONG[kv].ngoai ? MB.PHONG[kv] : null;
      M.vaoTrong += ((ph ? 1 : 0) - (M.vaoTrong || 0)) * (datNgay ? 1 : 1 - Math.exp(-dt * 4)); const tg = em(kep(M.vaoTrong, 0, 1));
      const oSau = !ph && MB && S.khu === 'san' && ez < -7.75; M.vaoSau = (M.vaoSau || 0) + ((oSau ? 1 : 0) - (M.vaoSau || 0)) * (datNgay ? 1 : 1 - Math.exp(-dt * 4)); const ts = em(kep(M.vaoSau, 0, 1)); /* G7: vườn sau */
      /* khung hẹp (điện thoại): lùi xa, lên cao, góc rộng hơn để luôn thấy khoảng 8,6 m bề ngang sân (trước 12/2026 chỉ 4,5 m); vào phòng, ra vườn sau thì về góc cũ */
      const ti = M.w / M.h, rong = hep ? (1 - tg) * (1 - ts) : 0, goc = kep(2 * Math.atan(.335 / ti) * 180 / PI, 44, 60), Dx = kep(8.6 / (2 * Math.tan(goc * PI / 360) * ti), 7.4, 13.5), xa = (Dx - 7.4) * rong;
      { const nh = hep && !M.yen ? kep((Math.hypot(M.S.vx || 0, M.S.vy || 0) * S3.K - 3) / 4, 0, 1) : 0; M.lui = (M.lui || 0) + (nh - (M.lui || 0)) * (datNgay ? 1 : 1 - Math.exp(-dt * 2.2)); } /* em chạy thì máy lùi thêm một chút, dừng lại thì về: cảm giác có khoảng cách, thấy đường phía trước */
      const D = ((hep ? 7.4 : 6.7) + xa + 1.5 * M.lui * rong + (M.h < 340 ? 3 * (1 - tg) * (1 - ts) : 0) /* điện thoại xoay ngang: khung thấp, lùi xa cho thấy cả người */) * (1 - .62 * M.tien), lim = 13.4 + 2.6 * tg, tx = kep(ex + kep(vx * .24, -1.1, 1.1), -lim, lim), g = M.goc - tx * .012 * (1 - tg), H = 2.05 + (M.h < 340 ? 1.1 * (1 - tg) : 0) + .52 * xa * (1 - .6 * M.tien) - .35 * M.tien - .3 * tg + .75 * ts, b = em(kep(M.b, 0, 1));
      /* máy lùi theo hướng em chọn tới khi chạm tường thì dừng: trong phòng là bốn bức tường, ngoài sân là mặt dãy phòng và hàng rào */
      const sg = Math.sin(g), cg = Math.cos(g), hop = ph ? (ph.du ? [ph.hop[0] + .52, -13.75 /* trước tủ máy chủ, bàn soi */, ph.hop[2] - .52, ph.hop[3] - .52] : [ph.tam - 2.4, ph.id === 'tv' ? -5.95 /* trước kệ sách */ : -6.4, ph.tam + 2.4, ph.hop[3] - .55 /* máy cách mặt tường hơn 30 cm: gần hơn thì góc khung hình nhìn lọt qua tường */]) : oSau ? [-5.7, -10.75, 5.7, -8.0] : ez < -2.3 ? [-1.38, -10.75 /* trước tường hai phòng khu sau */, 1.38, 99] : [-18.1, ez > 2.4 ? .8 : -2.05, 18.1, 99], /* đứng giữa sân mà quay ra cổng: máy dừng trước cột cờ và băng rôn */ gx = kep(tx, hop[0], hop[2]), gz = kep(ez, hop[1], hop[3]);
      let xaM = D; if (Math.abs(sg) > .001) xaM = Math.min(xaM, (sg > 0 ? hop[2] - gx : gx - hop[0]) / Math.abs(sg)); if (cg > .001) xaM = Math.min(xaM, (hop[3] - gz) / cg); else if (cg < -.001) xaM = Math.min(xaM, (gz - hop[1]) / -cg); xaM = Math.max(.02, xaM);
      let ax = gx + sg * xaM, az = gz + cg * xaM; if (ph) { ax = kep(gx + sg * D, hop[0], hop[2]); az = kep(gz + cg * D, hop[1], hop[3]); xaM = Math.hypot(ax - gx, az - gz); } /* trong phòng: chạm tường thì trượt dọc tường, vẫn giữ khoảng cách để thấy em và thấy phòng */
      M.gan = xaM; emNv.goc.visible = xaM > .62 || b > .02;
      M.phong = ph ? ph.id : ''; if (M.C.D.nam) M.C.D.nam.visible = b < .02 && cg < .55 && az < 10.2; /* cổng và phố phía trước: chỉ vẽ khi quay lại nhìn */
      if (oSau) ax *= 1 - .6 * Math.max(0, cg); /* G7: vườn sau: máy đứng dưới mái hiên sau của dãy phòng (cao, góc rộng, nhìn thấy cả hai cửa), không lùi vào lối thông, không xuyên tường */
      const bk = Math.max(1, 1.95 / (M.w / M.h)), bm = banMay(), sx = bm ? bm.vi[0] : 0, caoXa = 42 / ti, /* khung hẹp: nhìn dốc từ trên xuống, sân nằm giữa khung, đủ bề ngang trường */ sy = bm ? bm.vi[1] : hep ? caoXa * .84 : 14.5 * bk, sz = bm ? bm.vi[2] : hep ? caoXa * .54 - 2 : 21 * bk + 1.5;
      _p.set(ax + (sx - ax) * b, (H + (ph ? .32 * kep((1.7 - xaM) / 1.7, 0, 1) : 0)) * (1 - b) + sy * b, az + (sz - az) * b); _q.set((tx - Math.sin(g) * 2) * (1 - b) + (bm ? bm.nhin[0] : 0) * b, (1.52 - .1 * xa + .1 * M.tien) * (1 - b) + (bm ? bm.nhin[1] : .8) * b, (ez - Math.cos(g) * 2.4) * (1 - b) + (bm ? bm.nhin[2] : hep ? -2 : 1.2) * b);
      if (MB && S.khu === 'san' && b < .02) { const vk = datNgay ? 1 : k; if (MB.quaTuong(vt.x, vt.z, vt.x + (_p.x - vt.x) * vk, vt.z + (_p.z - vt.z) * vk)) { vt.copy(_p); tam.copy(_q); } } /* đoạn trôi cắt qua tường: cắt cảnh sang chỗ mới, không bay xuyên tường */
      vt.lerp(_p, b > .02 && b < .98 ? 1 : k); tam.lerp(_q, b > .02 && b < .98 ? 1 : k); datNgay = false; cam.position.copy(vt); cam.lookAt(tam); cam.fov = (hep ? 44 + (goc - 44) * rong : 38) + 16 * tg + 20 * ts + (bm ? (bm.goc - 38) * b : hep ? (50 - 44 - (goc - 44) * rong) * b : 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      M.C.scene.fog.density = M.C.L.mu * (1 + 1.5 * rong * (1 - b)); /* khung hẹp: nhà, cây ở xa nhạt dần vào trời, tách khỏi sân ở gần */
      if (M.C.L.dem) ren.toneMappingExposure = M.C.L.phoi * (1 + .12 * b); /* Bản đồ buổi tối: sáng dần theo máy quay, không loé lên một cái */
    }
    // Khung ngoài màn hình, trang ẩn, có hộp thoại mở: ngừng vẽ
    let io = null; M.thay = true;
    M.bat = () => { if (io) io.disconnect(); if (global.IntersectionObserver) { io = new IntersectionObserver((e) => { M.thay = e[e.length - 1].isIntersecting; }); io.observe(M.khung); } else M.thay = true; if (M.chay) return; M.chay = true; t0 = performance.now(); raf = requestAnimationFrame(khung); };
    M.dung = () => { M.chay = false; if (raf) cancelAnimationFrame(raf); raf = 0; };
    /** Vẽ ngay một khung (vừa gắn lại canvas, vừa đổi cỡ): không để lộ nền trống. */
    M.veNgay = () => { if (!M.chay || !M.C || !M.C.daVe) return; if (raf) cancelAnimationFrame(raf); khung(performance.now()); };
    M.bien = (f) => { M.lanDau = f; };
    /* ── Bản đồ kiểu nhà búp bê (giai đoạn 2, scripts/blender/may-quay.py) ──
       M.banDo = { vi, nhin, goc }: góc máy Bản đồ dựng trong Blender, chỉ dùng cho khung rộng ≥ 1.6:1 (khung hẹp giữ góc cũ, lùi xa hơn).
       Mở Bản đồ thì mái nhấc lên rồi ẩn, tán lá mờ đi để thấy vào trong phòng; đóng thì mái hạ xuống lại. */
    M.coNha = () => M.w / M.h >= 1.6;
    const banMay = () => (M.banDo && M.coNha() ? M.banDo : null);
    function nha() {
      const C = M.C; if (!C || !C.mai) return;
      const b = em(kep(M.b, 0, 1)); if (b === C.bb) return; C.bb = b;
      const len = 7 * b * b, hien = b < .93;
      C.mai.forEach((m) => { m.position.y = len; m.visible = hien; m.updateMatrix(); });
      if (b > 0 && !C.laT) { C.laT = true; C.la.forEach((v) => { v.transparent = true; v.needsUpdate = true; }); } /* một lần: lá chuyển sang lượt vẽ trong suốt */
      C.la.forEach((v) => { v.opacity = 1 - .72 * b; v.depthWrite = b < .05; });
      M.sach = true; /* bóng mái, bóng lá đổi theo */
    }
    /* ── Chuyến tham quan dựng bằng Blender (data/may-quay-blender.json, scripts/blender/may-quay.py) ──
       M.choiBay(d, o)  o: { chang(i, id): sang chặng mới, xong(): hết hoặc bỏ qua, yen: giảm chuyển động thì cắt cảnh, mỗi chặng đứng 5 giây }
       M.denChang(i)    nhảy tới chặng i;  M.thoiBay() dừng giữa chừng. Xong thì máy tự trôi mềm về sau lưng em. */
    M.choiBay = (d, o) => { M.bay = { d, o: o || {}, t: 0, i: -1 }; if (M.bay.o.yen) M.denChang(0); };
    M.denChang = (i) => { const B = M.bay; if (!B) return; const c = B.d.chuong[Math.max(0, Math.min(B.d.chuong.length - 1, i))]; B.t = (B.o.yen ? c.den : c.tu) / B.d.fps; B.dung = 0; };
    M.thoiBay = () => { const B = M.bay; if (!B) return; M.bay = null; if (B.o.yen) datNgay = true; if (B.o.xong) B.o.xong(); }; /* giảm chuyển động: về chỗ em ngay, không trôi */
    const _a = new T.Vector3(), _b = new T.Vector3();
    function bayMay(dt) {
      const B = M.bay, d = B.d, n = d.vi.length - 1, C = d.chuong;
      if (B.o.yen) { B.dung = (B.dung || 0) + dt; if (B.dung > 5) { const j = C.findIndex((c) => c.den / d.fps >= B.t - 1e-6); if (j < 0 || j >= C.length - 1) { M.thoiBay(); return false; } M.denChang(j + 1); } }
      else B.t += Math.min(dt, .1);
      const f = Math.min(n, B.t * d.fps), f0 = Math.floor(f), f1 = Math.min(n, f0 + 1), u = f - f0;
      let i = 0; C.forEach((c, k) => { if (c.tu <= f + 1e-6) i = k; });
      if (i !== B.i) { B.i = i; if (B.o.chang) B.o.chang(i, C[i].id); }
      if (!B.o.yen && f >= n) { M.thoiBay(); return false; }
      vt.copy(_a.fromArray(d.vi[f0]).lerp(_b.fromArray(d.vi[f1]), u)); tam.copy(_a.fromArray(d.nhin[f0]).lerp(_b.fromArray(d.nhin[f1]), u));
      /* đường bay dựng cho khung 16:9: khung hẹp hơn (điện thoại dọc) thì mở rộng góc nhìn dọc để vẫn thấy đủ bề ngang, tối đa 72° */
      const g = d.goc[f0] + (d.goc[f1] - d.goc[f0]) * u, a = M.w / M.h, rong = Math.max(1, (16 / 9) / a);
      cam.position.copy(vt); cam.lookAt(tam); cam.fov = Math.min(72, 2 * Math.atan(Math.tan(g * PI / 360) * rong) * 180 / PI); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); datNgay = false;
      return true;
    }
    /** Làm trước, từng ít một, những việc three.js dồn vào khung hình đầu: đưa ảnh lên card hình, tính khối bao của từng người. */
    const nongMay = (sc) => new Promise((ok) => {
      const viec = [], anh = new Set();
      sc.traverse((m) => {
        if (m.isSkinnedMesh && !m.boundingSphere) viec.push(() => { if (!m.boundingSphere) m.computeBoundingSphere(); });
        for (const v of [].concat(m.material || [])) for (const k in v) { const x = v[k]; if (x && x.isTexture && !x.isRenderTargetTexture && x.image && !anh.has(x)) { anh.add(x); viec.push(() => ren.initTexture(x)); } }
      });
      const buoc = () => { const het = performance.now() + 12; while (viec.length && performance.now() < het) viec.shift()(); if (viec.length) setTimeout(buoc, 0); else ok(); };
      buoc();
    });
    /* Vẽ nháp một khung bằng chất liệu trơn, sau lớp chữ "Đang dựng sân trường": bóng đổ, nền trời, khối hình lên card hình trong lúc còn chờ dịch chất liệu, khung thật đầu tiên khỏi khựng */
    const nhap = (C) => { if (C !== M.C || C.daVe || !M.S || !M.w) return; const tron = new T.MeshBasicMaterial({ colorWrite: false }), sc = C.scene; try { const ex = X(M.S.x), ez = Z(M.S.y); emNv.goc.position.set(ex, 0, ez); datNgay = true; mayQuay(0, ex, ez, 0); C.mt.target.position.set(Math.round(ex / 2) * 2, 0, Math.round(ez / 4) * 4 - 1); C.mt.position.copy(C.L.huong).multiplyScalar(32).add(C.mt.target.position); C.mt.shadow.needsUpdate = true; if (C.bong) C.bong.theo(ex, 0, ez - 3.5, C.L.huong); sc.overrideMaterial = tron; ren.render(sc, cam); sc.overrideMaterial = null; if (C.bong) C.bong.xong(); if (!M.muc && !M.nheMay && S3.dep()) { if (!M.khe) M.khe = S3.khe(ren); M.khe.ve(sc, cam); } } catch (e) { /* chỉ là làm trước */ } finally { sc.overrideMaterial = null; if (C.bong) C.bong.xong(); tron.dispose(); datNgay = true; M.sach = true; } };
    M.san = () => { const C = M.C, cho = S3.dichSan(ren, C.scene, cam); return Promise.all(S3.cho).then(() => nongMay(C.scene)).then(() => nhap(C)).then(() => cho); };
    M.thongTin = () => ({ tam: ren.info.render.triangles, goi: ren.info.render.calls, muc: M.muc, b: M.b });
    return M;
  }
  S3.may = May;
})(window);
