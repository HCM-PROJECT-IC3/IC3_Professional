/* ============================================================
   js/arena/san3d/s3-tran.js — người và vật trong trận (Chơi một mình) vẽ 3D, chồng lên ảnh nền chụp sẵn img/tran3d/*.webp.
   Nạp SAU s3-nguoi.js, s3-anh.js. Luật chơi, vị trí, lời thoại vẫn ở arena-scene.js; file này chỉ đọc lại mà vẽ. 0 mạng, 0 Firebase.
     EduSan3D.TRAN[chế độ]      góc máy: yh = đường chân trời, hc = máy cao mấy mét, gy = mặt đất (toạ độ dải sân khấu 1000 × 300)
     EduSan3D.mayTran(cam, t, khung)      đặt máy quay khớp toạ độ dải sân khấu (chup-tranh-tran.mjs chụp nền cũng dùng hàm này)
     EduSan3D.tran(S, G, o)     → { sut, ca, qua, bo }   S: cảnh đang chạy của arena-scene.js
   Em đang đọc câu hỏi (is-yen) thì người đứng yên và ngừng vẽ, máy yếu không phải gánh.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D, BC = global.EduArenaBanCore;
  if (!T || !S3) return;
  const F = 1800, SANG = { buoi: 'sang', troi: 'nang' }, CHIEU = { buoi: 'chieu', troi: 'nang' }, TOI = { buoi: 'toi', troi: 'nang' };
  const THUONG = { yh: 118, hc: 1.42, gy: 264, canh: SANG };
  S3.TRAN = {
    speed: THUONG, gold: Object.assign({}, THUONG, { canh: CHIEU }), survival: THUONG, fish: THUONG, tug: THUONG, dino: Object.assign({}, THUONG, { canh: CHIEU }), spell: Object.assign({}, THUONG, { canh: CHIEU }),
    heist: { yh: 100, hc: 1.43, gy: 236, canh: SANG }, moon: { yh: 118, hc: 1.42, gy: 272, canh: TOI }, boss: { yh: 112, hc: 1.48, gy: 264, canh: { buoi: 'trua', troi: 'may' }, nha: 1 },
    goal: { yh: -2, hc: 2.72, gy: 270, canh: SANG }, race: { yh: -200, hc: 8.4, gy: 272, canh: SANG },
  };
  /** px mỗi mét tại vạch y của mặt đất; khoảng cách tới máy. */
  const tiLe = (t, y) => (y - t.yh) / t.hc, xa = (t, y) => F / tiLe(t, y);
  /** Điểm trên dải sân khấu → điểm trên mặt đất. Gốc z = 0 ở vạch gy. */
  const dat = (t, x, y, cao) => { const k = tiLe(t, y); return [(x - 500) / k, cao || 0, xa(t, t.gy) - F / k]; };
  S3.datTran = dat;
  S3.mayTran = (cam, t, k) => {
    const n = .5, f = 900; cam.matrixAutoUpdate = true; cam.position.set(0, t.hc, xa(t, t.gy)); cam.rotation.set(0, 0, 0); cam.near = n; cam.far = f; cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective((k.x0 - 500) / F * n, (k.x1 - 500) / F * n, (t.yh - k.y0) / F * n, (t.yh - k.y1) / F * n, n, f); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  };

  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /** Đúng đường cong cubic-bezier(.45,.05,.35,1) của CSS để người đi khớp bảng tên. */
  function cong(x) { let a = 0, b = 1, t = x; for (let i = 0; i < 14; i++) { t = (a + b) / 2; const u = 1 - t; if (3 * u * u * t * .45 + 3 * u * t * t * .35 + t * t * t < x) a = t; else b = t; } const u = 1 - t; return 3 * u * u * t * .05 + 3 * u * t * t + t * t * t; }
  const non = (r, h, n) => new T.CylinderGeometry(0, r, h, n);
  const bo3 = (g) => { g.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.userData.rieng) m.material.dispose(); }); if (g.parent) g.parent.remove(g); };
  const luoi = (geo, o) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial(o)); m.castShadow = true; m.receiveShadow = true; m.userData.rieng = true; return m; };
  /** Ống thân thú: tiết diện bầu dục chạy theo các mốc [x, y, rộng, cao]; mau(u, v) → màu. */
  function ong(moc, nu, nv, mau, sanSui) {
    const cv = new T.CatmullRomCurve3(moc.map((m) => new T.Vector3(m[0], m[1], 0))), rr = new T.CatmullRomCurve3(moc.map((m) => new T.Vector3(m[2], m[3], 0))), p = [], c = [], ix = [], _c = new T.Color();
    for (let j = 0; j <= nv; j++) { const v = j / nv, q = cv.getPoint(v), h = cv.getTangent(v), r = rr.getPoint(v);
      for (let i = 0; i <= nu; i++) { const a = i / nu * 6.2832, s = 1 + (sanSui || 0) * Math.sin(a * 9 + j * 1.7) * Math.sin(j * 2.3 + a * 5), ca = Math.cos(a) * r.y * s, sa = Math.sin(a) * r.x * s; p.push(q.x - h.y * ca, q.y + h.x * ca, sa); _c.set(mau(Math.cos(a), v, a)); c.push(_c.r, _c.g, _c.b); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const tron = (a, b, t) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, t)));

  /** Khủng long ăn thịt non cao 1,6 m: da sần, bụng sáng, vằn lưng; hàm dưới rời để há miệng. */
  function khungLong() {
    const g = new T.Group(), v = { vertexColors: true, roughness: .82, side: T.DoubleSide }, q = S3.ngau(7), mau = (c, vv, a) => { const van = Math.sin(vv * 46 + Math.sin(a * 2) * 1.4) > .35 && c > -.1 ? .42 : 0; return tron(tron('#c8b98c', '#6d7446', sm(-.75, .05, c)), '#39402a', van + q() * .16); };
    const than = luoi(ong([[1.75, .86, .012, .012], [1.25, .90, .045, .055], [.75, .93, .10, .13], [.25, .96, .20, .25], [-.15, 1.02, .235, .29], [-.50, 1.14, .17, .21], [-.72, 1.34, .105, .135], [-.86, 1.50, .10, .13], [-1.02, 1.555, .105, .12], [-1.22, 1.53, .075, .080], [-1.40, 1.505, .055, .052], [-1.47, 1.50, .008, .008]], 30, 96, mau, .018), v);
    g.add(than);
    const ham = new T.Group(); ham.position.set(-.93, 1.465, 0); ham.add(luoi(ong([[.06, .0, .07, .04], [-.12, -.005, .078, .036], [-.32, .0, .056, .026], [-.48, .012, .006, .006]], 16, 20, (c) => tron('#b9a982', '#77784d', sm(-.2, .6, c)), .01), v)); g.add(ham);
    const rang = non(.008, .034, 5); for (let i = 0; i < 9; i++) [-1, 1].forEach((s) => { const t = i / 8, z = s * (.066 - .030 * t * t), a = luoi(rang, { color: '#eee6d0', roughness: .4 }); a.position.set(-1.08 - t * .33, 1.452, z); a.rotation.x = Math.PI; g.add(a); const b = luoi(rang, { color: '#eee6d0', roughness: .4 }); b.position.set(-.15 - t * .30, .040, z * .9); ham.add(b); });
    [-1, 1].forEach((s) => {
      const mi = luoi(new T.SphereGeometry(.028, 14, 10), { color: '#5b603a', roughness: .8 }); mi.scale.set(1.5, .7, .6); mi.position.set(-1.06, 1.618, s * .084); g.add(mi);
      const mat = luoi(new T.SphereGeometry(.021, 16, 12), { color: '#c98a1e', roughness: .12 }); mat.position.set(-1.07, 1.594, s * .089); g.add(mat); const dong = luoi(new T.SphereGeometry(.010, 10, 8), { color: '#0d0b08', roughness: .1 }); dong.scale.set(.5, 1.5, .6); dong.position.set(-1.073, 1.594, s * .106); g.add(dong);
      const chan = new T.Group(); chan.position.set(.02 + s * .09, 0, s * .17); const mc = (c) => tron('#a89c70', '#5f673e', sm(-.6, .4, c));
      [[[0, .98, .12, .20], [-.10, .72, .10, .155], [-.16, .52, .066, .085]], [[-.16, .54, .064, .080], [.02, .34, .046, .056], [.09, .20, .036, .042]], [[.09, .21, .036, .042], [.03, .10, .034, .036], [-.02, .035, .042, .034]]].forEach((m) => chan.add(luoi(ong(m, 16, 12, mc, .01), v)));
      [-.35, 0, .35].forEach((a) => { const n = new T.Group(); n.rotation.y = a; n.add(luoi(ong([[0, .035, .030, .030], [-.12, .026, .022, .022], [-.21, .014, .010, .010]], 10, 8, mc), v)); const vu = luoi(non(.011, .05, 7), { color: '#2b2620', roughness: .4 }); vu.rotation.z = 1.9; vu.position.set(-.225, .014, 0); n.add(vu); chan.add(n); }); g.add(chan);
      const tay = new T.Group(); tay.position.set(-.50, 1.02, s * .14); tay.add(luoi(ong([[0, 0, .034, .045], [.03, -.12, .024, .030], [-.07, -.20, .016, .018], [-.13, -.21, .008, .008]], 10, 14, mc), v)); g.add(tay);
    });
    g.userData.ham = ham; return g;
  }
  /** Vi rút phóng to như mẫu trong sách khoa học: vỏ sần, gai đạm hình nấm. */
  function viRut() {
    const g = new T.Group(), R = .56, n = new T.SphereGeometry(R, 96, 64), p = n.attributes.position, c = [], v = new T.Vector3(), a = new T.Color();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const s = Math.sin(v.x * 17 + 1) * Math.sin(v.y * 19) * Math.sin(v.z * 18 + 2), k = Math.sin(v.x * 41) * Math.sin(v.y * 37) * Math.sin(v.z * 43); v.multiplyScalar(R * (1 + s * .035 + k * .018)); p.setXYZ(i, v.x, v.y, v.z); a.copy(tron('#39452f', '#8d9a6c', .5 + s * .55 + k * .2)); c.push(a.r, a.g, a.b); }
    n.setAttribute('color', new T.Float32BufferAttribute(c, 3)); n.computeVertexNormals(); g.add(luoi(n, { vertexColors: true, roughness: .46 }));
    const N = 74, cuong = new T.InstancedMesh(new T.CylinderGeometry(.013, .021, .17, 8), new T.MeshStandardMaterial({ color: '#7d3b32', roughness: .6 }), N), mu = new T.InstancedMesh(new T.SphereGeometry(.046, 12, 8), new T.MeshStandardMaterial({ color: '#a5382c', roughness: .45 }), N * 3), q = new T.Quaternion(), U = new T.Vector3(0, 1, 0), E = new T.Vector3(1, 1, 1);
    for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), f = i * 2.39996; v.set(Math.cos(f) * r, y, Math.sin(f) * r); q.setFromUnitVectors(U, v); cuong.setMatrixAt(i, new T.Matrix4().compose(v.clone().multiplyScalar(R + .07), q, E)); for (let k = 0; k < 3; k++) { const w = new T.Vector3(Math.cos(k * 2.094) * .032, 0, Math.sin(k * 2.094) * .032).applyQuaternion(q); mu.setMatrixAt(i * 3 + k, new T.Matrix4().compose(v.clone().multiplyScalar(R + .165).add(w), q, new T.Vector3(1, .72, 1))); } }
    [cuong, mu].forEach((m) => { m.castShadow = true; m.frustumCulled = false; m.userData.rieng = true; g.add(m); }); return g;
  }
  /** Tên lửa mô hình cao 0,68 m. */
  function tenLua(mau) {
    const g = new T.Group(), P = (a) => a.map((x) => new T.Vector2(x[0], x[1]));
    g.add(luoi(new T.LatheGeometry(P([[.062, .06], [.074, .12], [.078, .30], [.072, .44]]), 30), { color: '#e6e4dd', roughness: .32, metalness: .15 }), luoi(new T.LatheGeometry(P([[.072, .44], [.060, .53], [.036, .62], [.006, .68], [0, .68]]), 30), { color: mau, roughness: .35 }), luoi(new T.LatheGeometry(P([[.030, .10], [.036, .05], [.052, .0]]), 24), { color: '#4b4f55', roughness: .3, metalness: .8, side: T.DoubleSide }));
    const vong = luoi(new T.TorusGeometry(.030, .008, 10, 26), { color: '#8b9096', roughness: .25, metalness: .8 }); vong.position.set(0, .36, .070); g.add(vong); const kinh = luoi(new T.CircleGeometry(.028, 22), { color: '#22394c', roughness: .06 }); kinh.position.set(0, .36, .076); g.add(kinh); [.16, .42].forEach((y) => { const v = luoi(new T.CylinderGeometry(.0765, .0765, .022, 30, 1, true), { color: mau, roughness: .4 }); v.position.y = y; g.add(v); });
    const h = new T.Shape(); h.moveTo(0, .20); h.quadraticCurveTo(.085, .13, .095, -.02); h.quadraticCurveTo(.05, .03, 0, .05); for (let i = 0; i < 3; i++) { const c = luoi(new T.ExtrudeGeometry(h, { depth: .012, bevelEnabled: false }), { color: mau, roughness: .4 }); const b = new T.Group(); c.position.set(.068, .02, -.006); b.rotation.y = i * 2.094 + .5; b.add(c); g.add(b); }
    const lua = new T.Group(); [['#ff9a3c', .040, .26], ['#ffe2a0', .022, .16]].forEach(([m, r, d]) => { const l = new T.Mesh(non(r, d, 16), new T.MeshBasicMaterial({ color: m, transparent: true, opacity: .85 })); l.rotation.x = Math.PI; l.position.y = -d / 2 + .01; l.userData.rieng = true; lua.add(l); }); lua.visible = false; g.add(lua); g.userData.lua = lua; return g;
  }
  /** Cá chép dài 0,42 m. */
  function caChep(k) {
    const g = new T.Group(), m = ['#b5683a', '#8f8a62', '#c9803c'][k % 3], mau = (c, v, a) => tron(tron('#e8dcbc', m, sm(-.7, .1, c)), '#3b3222', (Math.sin(v * 70) * Math.sin(a * 12) > .3 ? .28 : 0) * (v > .25 ? 1 : 0));
    g.add(luoi(ong([[-.21, 0, .006, .006], [-.17, .002, .030, .038], [-.07, .006, .044, .066], [.05, .004, .034, .050], [.14, 0, .014, .022], [.17, 0, .006, .018]], 20, 40, mau), { vertexColors: true, roughness: .28, side: T.DoubleSide }));
    const v = { color: m, roughness: .5, side: T.DoubleSide }, vay = (ds, x, y, z, r) => { const h = new T.Shape(); ds.forEach((d, i) => h[i ? 'lineTo' : 'moveTo'](d[0], d[1])); h.closePath(); const l = luoi(new T.ShapeGeometry(h), v); l.position.set(x, y, z); if (r) l.rotation.set(...r); g.add(l); return l; };
    g.userData.duoi = vay([[0, .016], [.09, .070], [.065, 0], [.09, -.070], [0, -.016]], .160, 0, 0); vay([[-.07, 0], [-.04, .050], [.06, .012], [.08, -.01]], -.02, .060, 0); [-1, 1].forEach((s) => { vay([[0, 0], [.07, -.035], [.05, .012]], -.10, -.020, s * .036, [s * .6, 0, 0]); const o = luoi(new T.SphereGeometry(.007, 10, 8), { color: '#14110c', roughness: .1 }); o.position.set(-.165, .012, s * .028); g.add(o); }); return g;
  }
  /** Quả bóng đá: mảng đen theo 12 đỉnh khối hai mươi mặt. */
  function bong() {
    const g = new T.SphereGeometry(.11, 64, 44), p = g.attributes.position, c = [], D = [], v = new T.Vector3(); [-1, 1].forEach((a) => [-1.618, 1.618].forEach((b) => D.push(new T.Vector3(0, a, b).normalize(), new T.Vector3(a, b, 0).normalize(), new T.Vector3(b, 0, a).normalize())));
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = Math.max(...D.map((x) => x.dot(v))) > .935 ? .035 : .86; c.push(k, k, k); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return luoi(g, { vertexColors: true, roughness: .38 });
  }

  /** Tấm trong suốt chỉ nhận bóng đổ (bản three.js rút gọn không có ShadowMaterial). */
  function vlBong(dam) {
    const m = new T.MeshLambertMaterial({ transparent: true, depthWrite: false });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `gl_FragColor = vec4( .08, .06, .04, ${dam.toFixed(2)} * ( 1. - getShadowMask() ) );`); if (!s.fragmentShader.includes('shadowmask_pars_fragment')) s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>'); };
    m.customProgramCacheKey = () => 's3bong' + dam; return m;
  }

  /** Băng rôn vải và dây cờ của chủ đề đang dùng (arena-viet.js), căng giữa hai cây tre phía sau mọi người. Màu: [nền, chữ, cờ, cờ]. */
  const MAU_DIP = { biendao: ['#1f5f8c', '#f6ecd0', '#2f7fb0', '#f2ede0'], chuyendoiso: ['#245a86', '#f6ecd0', '#3a7fae', '#d9a52e'], nammoi: ['#2a4f7c', '#f4e3ae', '#b92a20', '#d9a52e'], he: ['#2f7050', '#f6ecd0', '#d9a52e', '#4b9a6c'], thieunhi: ['#c8782a', '#fff6df', '#2f7fb0', '#4b9a6c'], sach: ['#33704a', '#f6ecd0', '#c8782a', '#f2ede0'], doan: ['#245a86', '#f6ecd0', '#b92a20', '#3a7fae'], giangsinh: ['#2a6142', '#f6ecd0', '#b8342a', '#f2ede0'], phunu: ['#a04468', '#fdeef0', '#e0a9ba', '#d9a52e'], nhagiao: ['#8c3a52', '#fbeed2', '#d9a52e', '#e0a9ba'], quandoi: ['#4c5e38', '#f4e3ae', '#b92a20', '#d9a52e'], ghengo: ['#8a4a24', '#f6e6b4', '#d9a52e', '#33704a'], trungthu: ['#b0421f', '#fbe7ad', '#d9a52e', '#c8782a'] };
  function bangDip(mode, t, dip) {
    const g = new T.Group(), m = MAU_DIP[dip.id] || ['#b02a1e', '#f5dd8c', '#d9a52e', '#b92a20'], [x, z, cao, w] = { race: [0, dat(t, 500, 82)[2], 2.2, 9], boss: [-3.9, -4.6, 2.62, 4.4], goal: [-8.6, dat(t, 500, 172)[2] - 4.6, 2.7, 6], moon: [-3.2, -5, 2.55, 4.6], heist: [0, -4.6, 2.5, 5.4] }[mode] || [0, -4.6, 2.62, 5.4], h = w * .105;
    const b = S3.bien(w, h, dip.ten.toUpperCase(), m[0], m[1], { co: .58, hai: true }), gp = new T.PlaneGeometry(w, h, 30, 2), p = gp.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w; p.setY(i, p.getY(i) - (.25 - u * u) * .34); p.setZ(i, Math.sin(u * 19) * .022 + Math.sin(u * 7 + 1) * .03); } gp.computeVertexNormals(); b.geometry.dispose(); b.geometry = gp; b.position.set(x, cao - h / 2, z); b.castShadow = true; b.userData.rieng = true; g.add(b);
    const ve = (a, c, r, mau) => { const A = new T.Vector3(...a), d = new T.Vector3(...c).sub(A), l = luoi(new T.CylinderGeometry(r, r, d.length(), 7), { color: mau, roughness: .8 }); l.position.copy(A).addScaledVector(d, .5); l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.add(l); };
    const co = [[], []]; [-1, 1].forEach((s) => { const xx = x + s * (w / 2 + .08); if (!t.nha) ve([xx, 0, z], [xx, cao + .28, z], .034, '#a08a52'); else ve([xx, cao, z], [xx, cao + 1, z], .008, '#8d9499');
      const dai = w * .8, d = (k) => [xx + s * dai * k, cao + .12 - Math.sin(k * Math.PI) * .30, z]; for (let i = 0; i < 12; i++) { ve(d(i / 12), d((i + 1) / 12), .006, '#d8d2c2'); const a = d((i + .5) / 12), r = .10; co[i % 2].push(a[0] - r, a[1], a[2], a[0] + .02, a[1] - .28, a[2] + .03, a[0] + r, a[1], a[2]); } if (!t.nha) ve([xx + s * dai, 0, z], [xx + s * dai, cao + .2, z], .030, '#a08a52'); });
    co.forEach((v, i) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); g.add(luoi(q, { color: m[2 + i], roughness: .85, side: T.DoubleSide })); }); return g;
  }

  S3.vatTran = { khungLong, viRut, tenLua, caChep, bong, bangDip }; // ảnh thẻ chế độ, tranh chủ đề chụp bằng chính các hình này
  const nenNho = {};
  S3.tran = function (S, G, o) {
    o = o || {}; const t = S3.TRAN[G.mode], P = S3.phuVe(), L = S3.sang(t.canh), sc = new T.Scene(), cam = new T.PerspectiveCamera(), yen = !!o.yen, D0 = xa(t, t.gy);
    const khoaTroi = JSON.stringify(t.canh); let tr = nenNho[khoaTroi]; if (!tr || tr.ren !== P.ren) { const a = S3.troi(P.ren, L); tr = nenNho[khoaTroi] = { env: a.env, ren: P.ren }; a.nen.dispose(); }
    sc.environment = tr.env; sc.environmentIntensity = t.nha ? .75 : L.dem ? 1.5 : .85;
    const mt = new T.DirectionalLight(L.nang, t.nha ? 1.5 : L.dem ? 2.6 : Math.min(3.1, L.luc)), hg = t.nha ? new T.Vector3(.15, .95, .42).normalize() : L.huong, rong = G.mode === 'race' ? 15 : 8;
    mt.position.copy(hg).multiplyScalar(24); mt.castShadow = true; mt.shadow.mapSize.set(2048, 2048); Object.assign(mt.shadow.camera, { left: -rong, right: rong, top: rong, bottom: -rong, near: 1, far: 60 }); mt.shadow.bias = -.0004; mt.shadow.normalBias = .02; mt.shadow.radius = t.nha ? 5 : 2.5; if (G.mode === 'race') { mt.target.position.z = -10; mt.position.z -= 10; }
    sc.add(mt, mt.target, new T.HemisphereLight(L.troi, L.dat, L.dem ? 1.9 : 1.05));
    const nen = new T.Mesh(new T.PlaneGeometry(90, 120), vlBong(t.nha ? .34 : L.dem ? .40 : .46)); nen.rotation.x = -Math.PI / 2; nen.position.set(0, .004, -40); nen.receiveShadow = true; if (G.mode !== 'moon') sc.add(nen);

    const cv = document.createElement('canvas'), g2 = cv.getContext('2d'); cv.className = 'ar-sc-3d'; cv.setAttribute('aria-hidden', 'true');
    const ds = G.players.filter((p) => !p.ghost), moon = G.mode === 'moon', V = {}, tam = []; let raf = 0, t0 = performance.now(), het = false, dem = 0, chamDem = 0, khoaK = '';
    ds.forEach((p, k) => {
      const s = S.sp[p.id]; if (!s) return; let n;
      if (moon) { n = { goc: tenLua(p.me ? '#b8342a' : ['#2f6f9e', '#d08a2a', '#4b8a5c', '#7a5a9a', '#c0627a'][k % 5]) }; }
      else {
        const l = Object.assign({}, p.me && o.em ? BC.norm(o.em) : BC.ofName(p.name + p.id)); if (G.mode === 'tug') l.ao = p.team === 'red' ? 'codo' : 'theduc'; else if (!p.me && (G.mode === 'goal' || G.mode === 'race') && !/theduc|daban/.test(l.ao)) l.ao = k % 2 ? 'theduc' : 'daban'; if (G.mode === 'fish' || G.mode === 'tug') l.tay = 'khong';
        n = S3.nguoi(BC.norm(l), { hat: k * 3 + 2, net: .72 });
        if (G.mode === 'fish') { const can = luoi(new T.CylinderGeometry(.005, .013, 2.1, 7), { color: '#a8854a', roughness: .6 }); can.position.set(-.02, 1.30, .78); can.rotation.x = .82; const day = luoi(new T.CylinderGeometry(.0022, .0022, 1.9, 4), { color: '#e9e6da', roughness: .8 }); day.position.set(-.02, 1.06, 1.55); n.goc.add(can, day); }
      }
      sc.add(n.goc); V[p.id] = { p, s, n, x: s.x, y: s.y, dx: s.x, dy: s.y, tw: null, co: {}, nhay: 0 };
    });
    // đạo cụ
    let long = null, vi = null, gk = null, day = null, quaBong = null; const lan = new T.Group(); sc.add(lan);
    if (G.mode === 'dino' && S.dino) { long = khungLong(); sc.add(long); }
    if (G.mode === 'boss' && S.boss) { vi = viRut(); sc.add(vi); }
    if (G.mode === 'goal') { gk = S3.nguoi(BC.norm({ toc: 'ngan', da: 'b', ao: 'daban', dau: 'khong' }), { hat: 9, cao: 1.14 }); gk.tu = 'dung'; sc.add(gk.goc); quaBong = bong(); quaBong.visible = false; sc.add(quaBong); }
    if (G.mode === 'tug') {
      const d = [], N = 26, cc = new T.CatmullRomCurve3(Array.from({ length: N }, (_, i) => new T.Vector3((i / (N - 1) - .5) * 8.6, .80 - .03 * Math.sin(i / (N - 1) * Math.PI) + .004 * Math.sin(i * 1.9), .02))); day = new T.Group(); day.add(luoi(new T.TubeGeometry(cc, 160, .021, 10), { color: '#b18a55', roughness: .95 })); for (let i = 0; i < 150; i++) d.push(i);
      const xoan = new T.InstancedMesh(new T.TorusGeometry(.0205, .0042, 5, 12), new T.MeshStandardMaterial({ color: '#8a6638', roughness: 1 }), d.length), mm = new T.Object3D(); d.forEach((i) => { const u = (i + .5) / d.length; mm.position.copy(cc.getPoint(u)); mm.rotation.set(0, Math.PI / 2 + .6, 0); mm.updateMatrix(); xoan.setMatrixAt(i, mm.matrix); }); xoan.userData.rieng = true; xoan.frustumCulled = false; day.add(xoan);
      const no = luoi(new T.SphereGeometry(.042, 14, 10), { color: '#b92a20', roughness: .7 }); no.position.set(0, .775, .02); const dai = luoi(new T.PlaneGeometry(.055, .30, 2, 6), { color: '#b92a20', roughness: .8, side: T.DoubleSide }); dai.position.set(.01, .62, .03); dai.rotation.set(.06, .5, .05); day.add(no, dai); sc.add(day);
    }
    const bang = o.dip && o.dip.ten && o.dip.id !== 'lang' ? bangDip(G.mode, t, o.dip) : null; if (bang) { sc.add(bang); cv.dataset.dip = o.dip.id; }
    /** Vạch sân theo đúng toạ độ dải sân khấu: làn chạy, vạch đích, vạch giữa. */
    function tamDat(x1, y1, x2, y2, mau, cao) { const a = dat(t, x1, y1, cao), b = dat(t, x2, y1, cao), c = dat(t, x2, y2, cao), d = dat(t, x1, y2, cao), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...d, ...c, ...a, ...c, ...b], 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: mau, roughness: .95, transparent: true, opacity: .86, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; m.userData.rieng = true; lan.add(m); }
    function veVach(K) {
      while (lan.children.length) bo3(lan.children[0]);
      if (G.mode === 'race') {
        const ys = ds.map((p) => S.sp[p.id].y), b = ys.length > 1 ? (ys[ys.length - 1] - ys[0]) / (ys.length - 1) : 40, yy = [ys[0] - b * .62, ...ys.map((y) => y + b * .38)];
        yy.forEach((y) => { if (y < 298) tamDat(K.x0, y, K.x1, y + 1.7, '#efeadd', .006); }); const o2 = 8; let i = 0; for (let y = yy[0]; y < 300; y += o2, i++) [0, 1].forEach((k) => tamDat(872 + k * 9, y, 881 + k * 9, Math.min(300, y + o2), (i + k) % 2 ? '#1c1b1a' : '#f2efe6', .008));
      } else if (G.mode === 'tug') tamDat(497, 244, 503, 292, '#efeadd', .006);
    }

    function kich(v, k, f) { const co = v.s.el.classList.contains(k); if (co && !v.co[k]) f(); v.co[k] = co; return co; }
    function nguoiKhung(v, dt, now) {
      const s = v.s, n = v.n;
      if (s.x !== v.dx || s.y !== v.dy) { const ms = yen ? 0 : (s.ms || 0); v.tw = ms ? { x: v.x, y: v.y, t: now, ms } : null; v.dx = s.x; v.dy = s.y; if (!ms) { v.x = s.x; v.y = s.y; } }
      let chay = false, vx = 0, vy = 0;
      if (v.tw) { const u = Math.min(1, (now - v.tw.t) / v.tw.ms), k = cong(u), x = v.tw.x + (v.dx - v.tw.x) * k, y = v.tw.y + (v.dy - v.tw.y) * k; vx = (x - v.x) / Math.max(dt, .004); vy = (y - v.y) / Math.max(dt, .004); v.x = x; v.y = y; chay = u < 1; if (u >= 1) v.tw = null; }
      let ban = chay; const K = tiLe(t, v.y);
      if (moon) {
        const k = tiLe(t, t.gy); n.goc.position.set((v.x - 500) / k, (t.gy - v.y) / k, 0); n.goc.userData.lua.visible = chay && vy < -2; if (chay) n.goc.userData.lua.scale.set(1, .8 + Math.random() * .5, 1);
        kich(v, 'is-hit', () => { v.rung = now; }); kich(v, 'is-happy', () => { v.rung = now - 300; }); const r = v.rung ? Math.max(0, 1 - (now - v.rung) / 700) : 0; n.goc.rotation.z = Math.sin(now * .045) * .12 * r; return ban || r > 0;
      }
      const q = dat(t, v.x, v.y), vm = Math.hypot(vx / K, vy / K * 4);
      const ra = kich(v, 'is-out', () => {}), keo = s.el.classList.contains('is-pull');
      kich(v, 'is-happy', () => { v.nhay = now; n.dien(G.mode === 'boss' ? 'nem' : 'mung', G.mode === 'boss' ? 700 : 1000); if (G.mode === 'boss') v.nhay = 0; });
      kich(v, 'is-scared', () => n.dien('so', 1100)); kich(v, 'is-hit', () => n.dien('trung', 800)); kich(v, 'is-wave', () => n.dien('vay', 1100)); kich(v, 'is-heave', () => { v.giat = now; }); if (v.lenh) { n.dien(...v.lenh); v.lenh = null; }
      if (keo) { n.tu = 'keo'; n.quay(s.el.classList.contains('is-left') ? -1.5 : 1.5, dem < 3); n.luc = v.giat ? Math.max(0, 1 - (now - v.giat) / 600) : 0; if (n.luc) ban = true; }
      else if (ra) { n.tu = 'xom'; n.quay(.4); }
      else if (chay && vm > .25) { n.tu = 'di'; n.v = Math.min(5.2, Math.max(1.2, vm)); n.ph += dt * (3.2 + n.v * 2.1); n.quay(Math.atan2(vx, Math.abs(vy) * 3 + 60)); }
      else { n.tu = G.mode === 'fish' ? 'cau' : 'dung'; n.quay(G.mode === 'fish' ? 2.45 : G.mode === 'boss' ? .95 : G.mode === 'race' ? 1.15 : G.mode === 'goal' ? .2 : ((v.x - 500) / 500) * -.35); }
      const nh = v.nhay ? (now - v.nhay) / 450 : 9, cao = nh < 2 ? Math.abs(Math.sin(nh * Math.PI)) * .20 : 0; n.goc.position.set(q[0], cao, q[2]);
      n.khung(dem < 3 ? .4 : dt); return ban || !!n.lam || nh < 2;
    }
    function ve(now) {
      raf = 0; if (het) return; if (!cv.isConnected) { bo(); return; }
      raf = requestAnimationFrame(ve); if (document.hidden) { t0 = now; return; }
      const el = S.el, cw = el.clientWidth, ch = el.clientHeight; if (!cw || !ch) { t0 = now; return; }
      const k = Math.min(cw / 1000, ch / 300), m = (cw / k - 1000) / 2, K = { x0: -m, x1: 1000 + m, y0: 300 - ch / k, y1: 300 }, dpr = Math.min(document.body.classList.contains('is-lite') ? 1 : 2, global.devicePixelRatio || 1), w = Math.round(cw * dpr), h = Math.round(ch * dpr), kk = [w, h, ds.map((p) => Math.round(S.sp[p.id].y)).join()].join('|');
      const doi = kk !== khoaK; if (doi) { khoaK = kk; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } Object.assign(cv.style, { left: K.x0 + 'px', top: K.y0 + 'px', width: K.x1 - K.x0 + 'px', height: K.y1 - K.y0 + 'px' }); if (G.mode === 'race') veVach(K); else if (!dem) veVach(K); dem = Math.min(dem, 1); }
      // máy yếu (is-lite): vẽ cách khung; em đang đọc câu hỏi và không ai cử động: thôi vẽ
      if (document.body.classList.contains('is-lite') && ++chamDem % 2) return;
      const dt = Math.min(.05, (now - t0) / 1000), game = document.getElementById('arGame'), doc = yen || (game && game.classList.contains('is-yen')); t0 = now;
      if (P.ban) return;
      let ban = doi || dem < 24; Object.values(V).forEach((v) => { if (!doc || ban || v.tw || v.n.lam || v.s.x !== v.dx || v.s.y !== v.dy || /is-(happy|scared|hit|wave|heave)/.test(v.s.el.className) || v.nhay || v.giat || v.rung) { if (nguoiKhung(v, dt, now)) ban = true; else { v.nhay = 0; v.giat = 0; v.rung = 0; } } });
      if (long) { const e = S.dino.el.classList, c = e.contains('is-chomp'), hit = e.contains('is-sniff'), q = dat(t, S.dino.x, S.dino.y - 8), z = c ? Math.sin(now * .012) : 0; long.position.set(q[0] + (c ? -.22 * Math.abs(z) : 0), 0, q[2] - .3); long.rotation.y = .38 + (doc ? 0 : Math.sin(now * .0006) * .06); long.rotation.z = (c ? .06 : 0) + (doc ? 0 : Math.sin(now * .0016) * .010); long.userData.ham.rotation.z = c ? .12 + .30 * Math.abs(Math.sin(now * .018)) : hit ? .10 : .035; if (c || hit) ban = true; }
      if (vi) { const e = S.boss.el.classList, ko = e.contains('is-ko'), dau = e.contains('is-hurt') || e.contains('is-crit'), q = dat(t, S.boss.x, S.boss.y - 6); v0 += ((ko ? 1 : 0) - v0) * Math.min(1, dt * 2.2); if (!doc || dau) xoayVi += dt * .35; vi.position.set(q[0] + (dau ? Math.sin(now * .06) * .05 : 0), 1.02 + (doc ? 0 : Math.sin(now * .0013) * .045) - v0 * .60, q[2]); vi.rotation.set(.3, xoayVi, v0 * .5); vi.scale.setScalar((dau ? .95 : 1) * (1 - v0 * .45) * (e.contains('is-p2') ? 1.10 : 1)); if (dau || (v0 > .01 && v0 < .99)) ban = true; }
      if (day) { const a = V[ds[0].id], goc = a.p.team === 'red' ? 330 : 670; const cung = ds.filter((p) => p.team === a.p.team).indexOf(a.p), n1 = ds.filter((p) => p.team === 'red').length, n2 = ds.length - n1, gap = Math.min(94, 300 / Math.max(1, n1, n2)); day.position.x = (a.x - (goc + (a.p.team === 'red' ? -1 : 1) * cung * gap)) / tiLe(t, t.gy); }
      if (gk) {
        const b = S.gk, e = b.el.classList, l = e.contains('is-dive-l') ? -1 : e.contains('is-dive-r') ? 1 : 0; if (l && !gkV.l) gkV.t = now; gkV.l = l; gkV.x += (b.x - gkV.x) * Math.min(1, dt * (l ? 9 : 3)); const q = dat(t, gkV.x, b.y), u = l ? (now - gkV.t) / 900 : 1, d = l ? sm(0, .28, u) * sm(1, .72, u) : 0;
        gk.goc.position.set(q[0], .34 * d * (1 - sm(.2, .6, u)), q[2]); if (l && !gk.lam) gk.dien('mung', 900); gk.khung(doc && !l ? 0 : dt); gk.goc.rotation.set(0, 0, -l * 1.15 * d); if (l) ban = true;
      }
      for (let i = tam.length - 1; i >= 0; i--) { ban = true; if (tam[i](now, dt)) tam.splice(i, 1); }
      if (doc && !ban && veXong) return; dem++; veXong = doc && !ban;
      S3.mayTran(cam, t, K); P.ren.setPixelRatio(1); if (P.cv.width !== w || P.cv.height !== h) P.ren.setSize(w, h, false); P.ren.toneMappingExposure = L.phoi * (L.dem ? 1.3 : 1); P.ren.render(sc, cam); g2.clearRect(0, 0, w, h); g2.drawImage(P.cv, 0, 0);
    }
    let v0 = 0, xoayVi = .6, veXong = false; const gkV = { x: 500, t: 0, l: 0 };
    function bo() { het = true; cancelAnimationFrame(raf); Object.values(V).forEach((v) => (v.n.bo ? (v.n.goc.children.forEach((m) => { if (m.userData.rieng) m.material.dispose(); }), v.n.bo()) : bo3(v.n.goc))); if (gk) gk.bo(); phu3.forEach((n) => n.bo()); [long, vi, day, quaBong, lan, bang].forEach((x) => x && bo3(x)); nen.geometry.dispose(); nen.material.dispose(); mt.shadow.dispose(); cv.remove(); }
    const phu3 = [];
    raf = requestAnimationFrame(ve);
    return {
      cv, bo, V,
      /** Cú sút: bóng bay từ chân người sút tới điểm (x, y) trên mặt phẳng khung thành; arena-scene.js giữ luật và thời gian. */
      sut(s, den, vao) {
        if (!quaBong) return; const v = V[s.id], a = dat(t, s.x + 18, s.y - 4), kz = tiLe(t, 172), z = dat(t, 500, 172)[2], b = [(den[0] - 500) / kz, (172 - den[1]) / kz, z - (vao ? .5 : 0)], bd = performance.now(); if (v) v.lenh = ['da', 620];
        tam.push((now) => { const u = Math.min(1, (now - bd) / 560), e = 1 - (1 - u) ** 1.7; quaBong.visible = true; quaBong.position.set(a[0] + (b[0] - a[0]) * e, .11 + (b[1] - .11) * e + Math.sin(e * Math.PI) * .45, a[2] + (b[2] - a[2]) * e); quaBong.rotation.x = -u * 14; if (now - bd < 1000) { if (u >= 1) quaBong.position.y = Math.max(.11, b[1] - ((now - bd - 560) / 1000) ** 2 * 9.8); return false; } quaBong.visible = false; return true; });
      },
      /** Câu được cá: cá vọt lên khỏi ao, bay vào tay. */
      ca(s, i) {
        const c = caChep(i || 0), k = tiLe(t, s.y), x1 = (s.x - 500) / k, z1 = dat(t, s.x, s.y)[2], x0 = x1 + .5, z0 = z1 - 3.2, bd = performance.now(); sc.add(c);
        tam.push((now) => { const u = Math.min(1, (now - bd) / 800); c.position.set(x0 + (x1 + .16 - x0) * u, .05 + .85 * u + Math.sin(u * Math.PI) * 1.0, z0 + (z1 + .22 - z0) * u); c.rotation.set(0, .3, u < 1 ? -1.2 + u * 2.2 : 1.35); c.userData.duoi.rotation.y = Math.sin(now * .04) * .6; if (now - bd < 1700) return false; bo3(c); return true; });
      },
      /** Cao trào: một tốp bạn cầm cờ chạy ngang phía sau. */
      qua() {
        if (yen || t.nha || moon || phu3.length) return; const M = ['dinh.b.codo.khong.khong.co', 'bim.a.codo.khong.khong.co', 'ngan.c.codo.khong.khong.co', 'duoi.b.codo.khong.khong.co'], y = t.gy - (G.mode === 'goal' ? 112 : G.mode === 'race' ? 208 : 52), q = dat(t, 0, Math.max(y, t.yh + 30)), k = tiLe(t, Math.max(y, t.yh + 30)), R = (-S.edge - 60) / k - 500 / k, dai = -2 * R + 4; let bd = 0, i = 0;
        const dung = () => { if (het) return; if (i < M.length) { const n = S3.nguoi(BC.norm(M[i]), { hat: i + 20, net: .6 }); n.tu = 'di'; n.v = 4.6; n.ph = i * 1.7; n.quay(Math.PI / 2, true); n.goc.visible = false; sc.add(n.goc); phu3.push(n); i++; requestAnimationFrame(dung); return; } bd = performance.now(); cv.dataset.qua = '1'; tam.push((now, dt) => { const u = (now - bd) / 4200; phu3.forEach((n, j) => { n.goc.visible = true; n.goc.position.set(R - j * 1.1 + dai * u + 0, 0, q[2] - (j % 2) * .5); n.ph += dt * 13; n.khung(dt); }); if (u < 1.08) return false; phu3.forEach((n) => n.bo()); phu3.length = 0; delete cv.dataset.qua; return true; }); };
        requestAnimationFrame(dung);
      },
    };
  };
})(window);
