/* ============================================================
   js/arena/san3d/s3-dau.js — phần đầu và chất liệu của nhân vật 3D: hộp sọ, khuôn mặt, mắt cầu có mí chớp, tóc từng lọn, da / tóc / vải.
   Nạp SAU s3-nen.js, TRƯỚC s3-nguoi.js (js/arena/arena-san.js tự thêm khi cần phần 'nguoi'). 0 mạng, 0 Firebase.
     S3.Dau.mat(da)            hình đầu theo hướng nhìn            S3.Dau.veMat(da, o)     tranh da mặt: má hồng, môi, lông mày
     S3.Dau.doiMat(da, o)      { goc, chop(k) } hai mắt, mí        S3.Dau.toc(g, L, o)     dựng tóc vào lưới người
     S3.Dau.vlNguoi, vlMat     vật liệu; thuộc tính đỉnh chat: 0 vải, 1 da, 2 tóc
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const PI = Math.PI, DY = 1.162, rad = PI / 180; // DY: độ cao tâm đầu
  const em = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const tronMau = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, t))).getHexString();
  const gs = (x, y, x0, y0, sx, sy) => Math.exp(-(((x - x0) / sx) ** 2) - (((y - y0) / sy) ** 2));
  const huong = (az, pol) => [Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)];
  const MX = .0335, MY = -.004, MR = .0190; // mắt: lệch ngang, độ cao so với tâm đầu, bán kính

  // ── Hộp sọ: trán tròn, má phính, cằm nhỏ, mũi tẹt nhẹ, hốc mắt ôm lấy nhãn cầu ──
  function matDau(x, y, z, lon) {
    const d = Math.max(0, -y), ham = 1 - (lon ? .27 : .17) * Math.pow(d, 2.1);
    let X = .0815 * x * ham, Y = (y > 0 ? .112 : lon ? .114 : .099) * y, Z = .093 * z * (z < 0 ? 1.05 : 1 - .10 * d * d);
    if (z > 0) {
      const f = em(.12, .6, z);
      const mui = lon ? 1.25 : 1; /* người lớn: mũi cao hơn, má phẳng, cằm rõ */
      Z += f * (.0140 * mui * gs(X, Y, 0, -.030, .0088, .0085) + .0045 * (gs(X, Y, .0085, -.033, .005, .005) + gs(X, Y, -.0085, -.033, .005, .005)) + .0050 * mui * gs(X, Y, 0, -.012, .0075, .020) // mũi, cánh mũi, sống mũi
        - .0088 * (gs(X, Y, MX, MY, .0172, .0150) + gs(X, Y, -MX, MY, .0172, .0150)) // hốc mắt
        + .0030 * (gs(X, Y, .034, .026, .020, .008) + gs(X, Y, -.034, .026, .020, .008)) // gờ mày
        + (lon ? .0012 : .0062) * (gs(X, Y, .043, -.036, .018, .016) + gs(X, Y, -.043, -.036, .018, .016)) // má
        + .0042 * gs(X, Y, 0, -.0545, .015, .0045) + .0040 * gs(X, Y, 0, -.0630, .012, .0045) - .0022 * gs(X, Y, 0, -.0588, .020, .0018) // hai môi, khe miệng
        - .0022 * gs(X, Y, 0, -.071, .016, .005) + (lon ? .0072 : .0052) * gs(X, Y, 0, -.085, .017, .012)); // rãnh cằm, cằm
    }
    return [X, Y, Z];
  }

  /** Tranh da mặt (1 khung 512): sắc da đổi theo vùng, má, chóp mũi ửng hồng, môi, lông mày. Mắt là khối thật nên không vẽ ở đây. */
  function veMat(da, o) {
    const W = 512, c = S3.khungVe(W, W), g = c.getContext('2d'), q = S3.ngau(o.hat || 5);
    const toi = tronMau(da, '#7a3422', .36), hong = tronMau(da, o.lon ? '#d8543f' : '#ea6a72', .50), sang = tronMau(da, '#fff1de', .40);
    const px = (x) => W / 2 + x / .2 * W, py = (y) => W / 2 - y / .26 * W;
    g.fillStyle = da; g.fillRect(0, 0, W, W);
    const vet = (x, y, rx, ry, m, a) => { g.save(); g.translate(px(x), py(y)); g.scale(rx / .2 * W, ry / .26 * W); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, m); r.addColorStop(.5, m + '80'); r.addColorStop(1, m + '00'); g.globalAlpha = a; g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    vet(0, .058, .058, .036, sang, .45); vet(0, -.012, .007, .024, sang, .35); vet(0, -.084, .020, .014, sang, .25);
    [-1, 1].forEach((s) => {
      vet(s * .050, -.036, .030, .022, hong, o.lon ? .26 : .70); vet(s * MX, MY + .007, .025, .012, toi, .20); vet(s * MX, MY - .013, .020, .006, toi, .10); g.save(); g.globalAlpha = o.lon ? .30 : .22; g.strokeStyle = toi; g.lineWidth = 2; g.beginPath(); g.moveTo(px(s * (MX - .017)), py(MY + .016)); g.quadraticCurveTo(px(s * (MX + .002)), py(MY + .025), px(s * (MX + .020)), py(MY + .015)); g.stroke(); g.restore(); /* nếp mí trên */ vet(s * .0082, -.0375, .0052, .0034, tronMau(da, '#4a1c12', .55), .85);
      vet(s * .078, -.02, .018, .07, toi, o.lon ? .22 : .10); vet(s * .024, -.057, .006, .008, toi, .28);
    });
    vet(0, -.029, .011, .009, hong, .34); vet(0, -.041, .014, .005, toi, .34); vet(0, -.072, .016, .004, toi, .30); vet(0, -.104, .05, .014, toi, o.lon ? .42 : .16); /* bóng cằm: học sinh nhạt (da nâu không còn sẫm như đeo khẩu trang) */
    for (let i = 0; i < (o.lon ? 420 : 120); i++) { g.globalAlpha = (o.lon ? .035 : .018) * q(); g.fillStyle = q() > .5 ? toi : sang; g.beginPath(); g.arc(q() * W, q() * W, 1 + q() * 2.4, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.lineCap = 'round';
    // lông mày: bản dày, nhiều sợi đi theo chiều mày
    const my = o.bac ? '#8d8880' : '#21140f';
    [-1, 1].forEach((s) => {
      for (let i = 0; i < 46; i++) { const t = i / 45, day = (o.lon ? (o.nu ? 2.6 : 4.2) : (o.nu ? 1.7 : 2.4)) * (1 - Math.pow(Math.abs(t - .35) / .75, 2)); for (let k = -1; k <= 1; k++) { const bx = px(s * (.0150 + t * .0365)), by = py(.0290 + Math.sin(t * 2.3) * .0062 - t * .0040) + k * day * .8; g.globalAlpha = (o.lon ? .55 : .42) * (1 - .5 * Math.abs(k)) * (t > .85 ? (1 - t) / .15 : 1); g.strokeStyle = my; g.lineWidth = 1.7; g.beginPath(); g.moveTo(bx, by + 1.2); g.lineTo(bx + s * 7, by - 2.4 + t * 5); g.stroke(); } }
    });
    g.globalAlpha = 1;
    // môi: cười mỉm, khoé hơi nhếch
    const mw = px(.0215) - px(0), mx = px(0), m0 = py(-.0588), moi = tronMau(da, '#c2473c', o.nu && o.lon ? .72 : .56);
    g.fillStyle = moi; g.beginPath(); g.moveTo(mx - mw, m0 - 4); g.quadraticCurveTo(mx - mw * .45, m0 - 12, mx, m0 - 9.5); g.quadraticCurveTo(mx + mw * .45, m0 - 12, mx + mw, m0 - 4); g.quadraticCurveTo(mx, m0 + 21, mx - mw, m0 - 4); g.fill();
    const lm = g.createLinearGradient(0, m0, 0, m0 + 10); lm.addColorStop(0, 'rgba(255,225,210,0)'); lm.addColorStop(.6, 'rgba(255,225,210,.38)'); lm.addColorStop(1, 'rgba(255,225,210,0)'); g.fillStyle = lm; g.beginPath(); g.ellipse(mx, m0 + 5.5, mw * .42, 3.4, 0, 0, 7); g.fill();
    g.strokeStyle = tronMau(da, '#3c120c', .62); g.lineWidth = 2.2; g.beginPath(); g.moveTo(mx - mw * 1.0, m0 - 6); g.quadraticCurveTo(mx, m0 + 6, mx + mw * 1.0, m0 - 6); g.stroke();
    if (o.gia) { g.globalAlpha = .40; g.strokeStyle = toi; g.lineWidth = 2.6; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(px(s * .018), py(-.034)); g.quadraticCurveTo(px(s * .034), py(-.050), px(s * .031), py(-.068)); g.stroke(); [0, 1, 2].forEach((k) => { g.beginPath(); g.moveTo(px(s * .058), py(MY + .006 - k * .005)); g.lineTo(px(s * .067), py(MY + .012 - k * .010)); g.stroke(); }); }); [.058, .068].forEach((y) => { g.beginPath(); g.moveTo(px(-.036), py(y)); g.quadraticCurveTo(px(0), py(y + .004), px(.036), py(y)); g.stroke(); }); g.globalAlpha = 1; }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  // ── Mắt: nhãn cầu bóng ướt, mống mắt có vân, hai đốm sáng; mí trên quay quanh trục ngang để chớp ──
  let anhMat = null;
  function tranhMat() {
    if (anhMat) return anhMat;
    const W = 256, c = S3.khungVe(W, W), g = c.getContext('2d'), q = S3.ngau(9), O = W / 2, vong = (x, y, r, m) => { g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const n = g.createRadialGradient(O, O, 30, O, O, O); n.addColorStop(0, '#fdfcfa'); n.addColorStop(.62, '#f4f0ec'); n.addColorStop(1, '#ddcdc4'); /* lòng trắng sáng, ấm (12/2026: bớt xám cho mắt trong) */ g.fillStyle = n; g.fillRect(0, 0, W, W);
    const R = 92; /* tròng đen to, gần kín khe mắt: mắt tròn kiểu hoạt hình, không trợn */ vong(O, O + 2, R + 3, 'rgba(30,14,8,.55)'); /* tròng đen bằng nửa nhãn cầu như mắt thật, hai bên còn lòng trắng */ const r = g.createRadialGradient(O, O + 26, 6, O, O, R); r.addColorStop(0, '#9a6034'); r.addColorStop(.5, '#4e2c1a'); r.addColorStop(1, '#170c08'); vong(O, O + 2, R, r);
    for (let i = 0; i < 90; i++) { const a = q() * 6.283, l = .5 + q() * .4; g.strokeStyle = q() > .5 ? 'rgba(190,120,70,.20)' : 'rgba(20,8,4,.25)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(O + Math.cos(a) * R * .44, O + 2 + Math.sin(a) * R * .44); g.lineTo(O + Math.cos(a) * R * l, O + 2 + Math.sin(a) * R * l); g.stroke(); }
    vong(O, O + 2, 40, '#070303'); const b = g.createLinearGradient(0, O - R, 0, O); b.addColorStop(0, 'rgba(8,4,3,.62)'); b.addColorStop(1, 'rgba(8,4,3,0)'); vong(O, O + 2, R, b);
    const mt = g.createLinearGradient(0, 70, 0, 118); mt.addColorStop(0, 'rgba(70,38,28,.16)'); mt.addColorStop(1, 'rgba(70,38,28,0)'); g.fillStyle = mt; g.fillRect(0, 0, W, 118); /* bóng mềm mí trên đổ ngang cả lòng trắng lẫn tròng */
    vong(O - 28, O - 26, 17, '#ffffff'); vong(O + 26, O + 28, 8, 'rgba(255,255,255,.85)'); /* hai đốm sáng: mắt long lanh */
    anhMat = new T.CanvasTexture(c); anhMat.colorSpace = T.SRGBColorSpace; anhMat.anisotropy = 8; return anhMat;
  }
  let gMat = null, mMat = null; const khoMi = {};
  const tamZ = (() => { const y = MY / .099, x = MX / (.0815 * (1 - .17 * Math.pow(-y, 2.1))), z = Math.sqrt(1 - x * x - y * y); return .093 * z + .006 - .0172; })();
  function cauMat() {
    if (gMat) return gMat; const p = [], u = [], ix = [], n = 20;
    [-1, 1].forEach((s) => { const g0 = p.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = (i / n - .5) * PI * .98, b = (j / n - .5) * PI * .98, x = Math.sin(a) * Math.cos(b), y = Math.sin(b), z = Math.cos(a) * Math.cos(b); p.push(s * MX + x * MR, y * MR, z * MR); u.push(.5 + (x - s * .07) * .5, .5 + y * .5); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = g0 + j * (n + 1) + i; ix.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } });
    gMat = new T.BufferGeometry(); gMat.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gMat.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); gMat.setIndex(ix); gMat.computeVertexNormals(); return gMat;
  }
  /** Mí: phần tư mặt cầu ôm nhãn cầu, viền mi đậm. tren: mí trên có hàng mi, đuôi mi cong. */
  function mi(da, tren, o) {
    const k = [da, tren, o.nu ? 1 : 0, o.lon ? 1 : 0].join(); if (khoMi[k]) return khoMi[k];
    const p = [], c = [], ix = [], n = 18, m = tren ? 9 : 6, D = new T.Color(tronMau(da, '#8a3c28', tren ? .16 : .12)), V = new T.Color(tren ? '#120a08' : tronMau(da, '#7a2c1e', .45)), mo = (o.lon ? 19 : 40) * rad, ha = -(o.lon ? 26 : 38) * rad, _ = new T.Color(); /* người lớn: mí trên chạm mép trên tròng đen; học sinh (12/2026): mắt mở to tròn, dễ thương, không lờ đờ */
    [-1, 1].forEach((s) => { const g0 = p.length / 3;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
        const f = (i / n - .5) * PI * .96, ngoai = Math.max(0, Math.sin(f) * s), t = j / m; // từ sau đỉnh mí tới mép mi
        const mep = tren ? mo - .10 * Math.max(0, -Math.sin(f) * s) + .05 * ngoai : ha + .06 * ngoai, dau = tren ? 120 * rad : -108 * rad, vien = tren ? j >= m - 1 : j === m;
        let e = dau + (mep - dau) * (j >= m - 1 && tren ? (j === m ? 1 : .955) : t * (tren ? .955 * m / (m - 1) : 1)), R = MR * (tren ? 1.075 : 1.050);
        if (tren && j === m) { R = MR * (o.nu ? 1.17 + .13 * ngoai * ngoai : 1.11); e += o.nu ? .05 + .14 * ngoai * ngoai : 0; }
        p.push(s * MX + Math.sin(f) * R, Math.cos(f) * Math.sin(e) * R, Math.cos(f) * Math.cos(e) * R); _.copy(vien ? V : D); c.push(_.r, _.g, _.b);
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = g0 + j * (n + 1) + i, b = a + n + 1; if (tren) ix.push(a, b, b + 1, a, b + 1, a + 1); else ix.push(a, b + 1, b, a, a + 1, b + 1); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('chat', new T.Float32BufferAttribute(new Float32Array(p.length / 3).fill(1), 1)); g.setIndex(ix); g.computeVertexNormals(); return (khoMi[k] = g);
  }
  function doiMat(da, o) {
    const goc = new T.Group(); if (!mMat) mMat = new T.MeshStandardMaterial({ map: tranhMat(), roughness: .10, emissive: '#ffffff', emissiveMap: tranhMat(), emissiveIntensity: .10 });
    const t = new T.Mesh(mi(da, true, o), vlNguoi()), d = new T.Mesh(mi(da, false, o), vlNguoi()), c = new T.Mesh(cauMat(), mMat); c.renderOrder = 0; goc.add(c, t, d); [c, t, d].forEach((x) => { x.receiveShadow = true; });
    goc.position.set(0, DY + MY, tamZ); goc.scale.setScalar(o.lon ? .92 : 1.08); const mo = (o.lon ? 19 : 40) * rad; /* mí trên phủ mép trên tròng đen như mắt người đang thả lỏng */
    return { goc, chop: (k) => { t.rotation.x = k * (mo + (o.lon ? 24 : 26) * rad); } };
  }

  // ── Vật liệu: một lưới, ba chất. Da có ánh hồng ở ranh sáng tối, tóc có vòng sáng theo sợi, vải có nếp và lông tơ ở rìa ──
  const DINH = (s, chatCung) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${chatCung ? '' : 'attribute float chat;'} varying float vCh; varying vec3 vBd;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvCh=${chatCung || 'chat'}; vBd=position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vCh; varying vec3 vBd;
      float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
      float nep(vec3 p){ float a=p.x*11.+p.z*8., w=n2(vec2(a,p.y*7.))*2.2; return n2(vec2(a*.9+w,p.y*21.+w*1.6))*.62+n2(vec2(a*2.1-w,p.y*39.+3.))*.24; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float laToc=smoothstep(1.4,1.6,vCh), laDa=smoothstep(.4,.6,vCh)*(1.-laToc), laVai=1.-smoothstep(.4,.6,vCh);
      float goc0=atan(vBd.x,vBd.z), min0=laToc*(1.-smoothstep(.12,.55,fwidth(vBd.x*380.)+fwidth(vBd.z*380.))); float soiT=mix(.5,n2(vec2(goc0*34.,vBd.y*7.)),min0);
      { float cao=laVai*nep(vBd)*.0105; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec2 dh=vec2(dFdx(cao),dFdy(cao)); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2); normal=normalize(abs(dt)*normal-gr*faceDirection); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,vCh>1.5?.50:.52,step(.5,vCh));')
      .replace('#include <opaque_fragment>', `{ vec3 V=normalize(vViewPosition); float nv=clamp(dot(normal,V),0.,1.), ven=pow(1.-nv,3.); vec3 xq=reflectedLight.indirectDiffuse;
      outgoingLight+=xq*ven*(laDa*vec3(.75,.42,.32)+laVai*.42+laToc*.22);
      #if NUM_DIR_LIGHTS > 0
        vec3 Ld=directionalLights[0].direction, Lc=directionalLights[0].color; float nl=dot(normal,Ld), co=smoothstep(.0,.10,dot(reflectedLight.directDiffuse,vec3(.33))/max(.001,dot(diffuseColor.rgb*Lc,vec3(.33))));
        outgoingLight+=laDa*diffuseColor.rgb*Lc*vec3(.13,.030,.014)*smoothstep(-.45,.10,nl)*(1.-smoothstep(.10,.75,nl));
        vec3 truc=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), t0=normalize(truc-normal*dot(truc,normal)+1e-4), H=normalize(Ld+V);
        float a1=dot(normalize(t0+normal*(soiT-.5)*.42),H), a2=dot(normalize(t0+normal*((soiT-.5)*.5-.18)),H);
        outgoingLight+=laToc*co*Lc*(vec3(.030,.026,.024)*pow(max(0.,1.-a1*a1),60.)+vec3(.020,.011,.006)*pow(max(0.,1.-a2*a2),14.))*smoothstep(-.1,.5,nl);
      #endif
      }\n#include <opaque_fragment>`); };
  let mNg = null;
  function vlNguoi() { if (!mNg) { mNg = new T.MeshStandardMaterial({ roughness: .84, vertexColors: true, side: T.DoubleSide }); mNg.onBeforeCompile = (s) => DINH(s); mNg.customProgramCacheKey = () => 's3nguoi2'; } return mNg; }
  function vlMat(map) { const m = new T.MeshStandardMaterial({ map, roughness: .52, vertexColors: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .16 }); /* mặt tự sáng nhẹ: cảnh đêm, góc khuất vẫn thấy rõ nét mặt, không tối sầm */ m.onBeforeCompile = (s) => DINH(s, '1.'); m.customProgramCacheKey = () => 's3mat2'; return m; }

  // ══ TÓC ══ lớp nền ôm sọ, rồi từng lọn dày có ngọn nhọn xếp chồng lên
  const NEN = { dinh: [57, 66, 104, .0080], ngan: [58, 68, 120, .0125], re: [56, 69, 120, .0130], xoan: [60, 70, 112, .0140], bob: [58, 88, 116, .0130], bim: [57, 80, 138, .0105], duoi: [55, 77, 138, .0100], dai: [58, 88, 114, .0130] };
  function toc(g, L, o) {
    const k = L.toc, K0 = NEN[k] || NEN.ngan, q = S3.ngau((o.hat || 3) * 31 + 5), non = o.non, mau0 = o.mau, B = o.B, lon = o.lon;
    g.loai = 2;
    const mau = (u, v, l) => { const s = Math.sin(u * 57 + (l || 0) * 9) * .5 + Math.sin(u * 23 + 2) * .5; return tronMau(tronMau(mau0, '#5a3a28', .06 + s * .05 + (l || 0) * .12), v < .5 ? '#000000' : '#c89a6e', v < .5 ? .16 * (1 - v * 2) : .10 * (v * 2 - 1)); }; /* chân tóc sẫm, ngọn hơi nhạt như tóc thật */
    const bien = (az) => { const a = Math.abs(az), t1 = em(.55, 1.15, a), t2 = em(1.20, 1.80, a); let p = K0[0] + (K0[1] - K0[0]) * t1; p += (K0[2] - p) * t2; if (k === 'dinh' || k === 're') p += 1.6 * Math.sin(az * 31); return p * rad; };
    // điểm trên da đầu theo hướng (az, pol), nhô ra h
    const tren = (az, pol, h) => { const d = huong(az, pol), p = matDau(d[0], d[1], d[2] > 0 ? d[2] * .999 : d[2], false); return [p[0] + d[0] * h, p[1] + DY + d[1] * h, p[2] + .006 + d[2] * h]; };
    g.mat(60, 16, true, (u, v) => { let az = u * PI * 2; if (az > PI) az -= PI * 2; const pol = Math.max(.001, v * bien(az)); let day = K0[3] * (1 - .80 * Math.pow(v, 4)); if (non) day *= .42; return tren(az, pol, day); }, B.dau, (u, v) => tronMau(mau(u, v), '#000000', .22));
    /** Lọn theo đường P(t) trên sọ: bản rộng w, dày d, phình ở giữa rồi vuốt nhọn. */
    const lonToc = (P, N, w, d, ww, l, nv, goc) => { const M = nv || 8, C = [], X = [], Y = []; for (let i = 0; i <= M; i++) { C.push(P(i / M)); Y.push(N(i / M)); }
      for (let i = 0; i <= M; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(M, i + 1)], t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), n = new T.Vector3(...Y[i]); X.push(t.cross(n).normalize()); }
      const be = (t) => Math.max(.02, (goc === undefined ? .55 : goc) + (1 - (goc === undefined ? .55 : goc)) * em(0, .35, t)) * (.34 + .66 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), .75)) * Math.sqrt(1 - em(.9, 1, t)); /* ngọn tóc cắt bằng, mềm như tóc thật, không nhọn hoắt */
      g.mat(8, M, true, (u, v) => { const i = Math.round(v * M), a = u * PI * 2, b = be(v), x = X[i], n = Y[i]; const s = Math.cos(a) * w * b, h = Math.sin(a) * d * (.35 + .65 * b); return [C[i][0] + x.x * s + n[0] * h, C[i][1] + x.y * s + n[1] * h, C[i][2] + x.z * s + n[2] * h]; }, ww, (u, v) => mau(u + l, v, l)); };
    /** Lọn đi từ (az0, pol0) tới (az1, pol1) (độ), ngọn vểnh ra venh. */
    const vuot = (a0, p0, a1, p1, w, d, venh, day) => { const l = q(), D = (t) => [(a0 + (a1 - a0) * (t * t * .45 + t * .55)) * rad, (p0 + (p1 - p0) * t) * rad]; lonToc((t) => { const e = D(t); return tren(e[0], e[1], (day === undefined ? K0[3] : day) + venh * t * t * t); }, (t) => huong(...D(t)), w, d, B.dau, l); };
    const xoay = non ? 0 : 1;
    if (xoay) {
      if (k === 'dinh') { // tóc ngắn dựng: lọn nhỏ toả từ xoáy, hàng trước vểnh lên
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 360 + q() * 8, tr = Math.cos(a * rad); vuot(a, 8 + q() * 10, a + 14, (tr > .3 ? 44 : 60) + q() * 10, .0125, .0062, tr > .3 ? .005 + q() * .004 : .002 + q() * .002); }
        for (let i = 0; i < 15; i++) { const a = -66 + i * 9.4 + q() * 4; vuot(a - 8, 34 + q() * 6, a + 8, 60 + q() * 5, .0098, .0060, .007 + q() * .005); }
        for (let i = 0; i < 20; i++) { const a = 74 + i * 11 + q() * 4; vuot(a, 46, a + 4, 74 + 24 * Math.max(0, -Math.cos(a * rad)) + q() * 6, .0125, .0050, .002, .006); }
      } else if (k === 'ngan' || k === 'xoan') {
        if (k === 'ngan') { for (let i = 0; i < 20; i++) { const a = i * 18 + q() * 8; vuot(a, 5, a + 22, 60, .0190, .0066, .001); }
          for (let i = 0; i < 9; i++) { const a = -46 + i * 11.5; vuot(a - 20, 16 + q() * 6, a + 5 + q() * 5, 65 + q() * 7 - Math.abs(i - 4) * .4, .0150, .0066, .006); }
          for (let i = 0; i < 18; i++) { const a = 62 + i * 14 + q() * 5; vuot(a, 40, a + 4, 84 + 26 * Math.max(0, -Math.cos(a * rad)) + q() * 5, .0160, .0056, .002, .010); } }
        else for (let i = 0; i < 185; i++) { const y = 1 - i / 185 * 1.42, a = i * 2.39996, az = Math.atan2(Math.sin(a), Math.cos(a)), pol = Math.acos(Math.max(-1, y)); if (pol > bien(az) + .06) continue; const c = tren(az, pol, .010 + q() * .010), r = .0095 + q() * .0065, n = huong(az, pol), x0 = q() * 6; // tóc xoăn: búi nhỏ cuộn
          g.mat(8, 6, true, (u, v) => { const e = huong(u * PI * 2, v * PI), f = r * (1 + .24 * Math.sin(u * 19 + v * 9 + x0)); return [c[0] + e[0] * f + n[0] * .002, c[1] + e[1] * f, c[2] + e[2] * f]; }, B.dau, (u, v) => mau(u, v, q())); }
      } else if (k === 're') { // rẽ ngôi bên phải
        const ng = 26;
        for (let i = 0; i < 9; i++) { const p0 = 4 + i * 5.4; vuot(ng - i * .4, p0, -62 + i * 5, 72 - i * 1.6, .0150, .0074, .004); vuot(ng + 2, p0, 84 - i * 3, 70 - i * 1.2, .0130, .0060, .002); }
        for (let i = 0; i < 19; i++) { const a = 62 + i * 13.2 + q() * 4; vuot(a - 5, 14, a + 5, 84 + 26 * Math.max(0, -Math.cos(a * rad)) + q() * 4, .0185, .0058, .001, .011); }
      } else { // các kiểu tóc nữ: mái thưa chẻ lọn, hai bên ôm mặt
        const mai = k === 'duoi' ? 0 : 1, keo = k === 'duoi' || k === 'bim';
        for (let i = 0; i < 22; i++) { const a = i * 16.4 + q() * 5; vuot(a, 4, a + (keo ? 0 : 5), keo ? 78 + 40 * Math.max(0, -Math.cos(a * rad)) : 92, .0190, .0052, 0, .0098); }
        if (mai) { for (let i = 0; i < 11; i++) { const a = -50 + i * 10, x = Math.abs(i - 5); vuot(a * .55 + 3, 14, a + (i % 2 ? 2 : -2), 66 + x * 1.5 + q() * 6, .0112, .0060, .004); } for (let i = 0; i < 9; i++) { const a = -40 + i * 10 + q() * 3; vuot(a * .55 + 2, 18, a + 1, 62 + q() * 7, .0072, .0040, .006); } } /* mái hai lớp: lọn dài ngắn không đều, vài sợi lơ thơ */
        else for (let i = 0; i < 6; i++) { vuot(14 - i, 16 + i * 6, -58 + i * 6, 70 - i * 2, .0135, .0066, .005); if (i < 4) vuot(16, 16 + i * 6, 62 - i * 5, 66 - i * 3, .0125, .0060, .004); }
        [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) vuot(s * (30 + i * 9), 30, s * (66 + i * 7), 96 + (keo ? 6 : 14) - i * 7, .0085, .0048, .006, .009); }); // tóc mai
      }
    }
    /** Lọn dài thả xuống lưng, vai. */
    const tha = (a, tu, dai, w, d, om, ww) => { const l = q(), s = Math.sin(a), c = Math.cos(a), y0 = DY + tu, lac = (q() - .5) * .012; const r = (t) => 1 - om * Math.pow(t, 2.2) + .035 * Math.sin(t * 5 + l * 6);
      lonToc((t) => [s * .0905 * r(t) * (.80 + .20 * em(0, .30, t)) + lac * t, y0 - dai * t, .002 + c * .1005 * r(t) * (.84 + .16 * em(0, .30, t)) - (c < 0 ? .016 * Math.sin(t * 2.2) : 0)], () => [s, .05, c], w, d, ww, l, 12, .85); };
    const wT = (x, y) => { const t = em(1.06, .93, y); return [[B.dau, 1 - t * .85], [B.nguc, t * .85]]; };
    if (k === 'bob') { for (let v = 0; v < 2; v++) for (let i = 0; i < 25; i++) { const a = 1.10 + (i + v * .5) / 24.5 * (PI * 2 - 2.2); tha(a, .030 - v * .01, .108 + q() * .010 + v * .004, .0170, .0078 - v * .002, .16, B.dau); } }
    if (k === 'dai') { const D = lon ? .285 : .245; for (let v = 0; v < 2; v++) for (let i = 0; i < 27; i++) { const a = 1.08 + (i + v * .5) / 26.5 * (PI * 2 - 2.16); tha(a, .030 - v * .012, D * (.90 + .14 * Math.sin(i * 1.7) ** 2) + (Math.cos(a) < 0 ? .02 : 0), .0170, .0078 - v * .002, .16, wT); } }
    /** Đuôi tóc, bím: vài lọn bện vào nhau quanh một trục cong. */
    const duoi = (x, y, z, dx, dz, dai, r, no) => { const ww = (a, yy) => { const t = em(y - .04, y - dai, yy) * .55; return [[B.dau, 1 - t], [B.nguc, t]]; };
      const tr = (t) => [x + dx * Math.sin(t * 1.6), y - dai * t, z + dz * Math.sin(t * 1.9)], R = (t) => r * (.38 + .62 * em(0, .28, t)) * (1 - .52 * t);
      for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2 + .3, l = q(), dl = .84 + q() * .20, xo = 1.15 + q() * .3; lonToc((t) => { const c = tr(t * dl), e = a + t * xo, k2 = R(t) * (.64 + .10 * Math.sin(i * 2.3)); return [c[0] + Math.sin(e) * k2, c[1], c[2] + Math.cos(e) * k2]; }, (t) => [Math.sin(a + t * xo), .1, Math.cos(a + t * xo)], r * .40, r * .28, ww, l, 10, .5); } /* nhiều lọn mảnh, dài ngắn khác nhau, xoắn nhẹ như tóc buộc thật */
      g.loai = 0; g.hinh(new T.TorusGeometry(r * .50, r * .26, 8, 18), S3.mt(x, y + .002, z, PI / 2 - .3), B.dau, no || '#b8322a'); g.loai = 2; };
    if (k === 'bim') [-1, 1].forEach((s) => duoi(s * .087, DY - .034, -.026, s * .026, .014, .160, .0265));
    if (k === 'duoi') { if (non) duoi(0, DY - .055, -.092, 0, -.020, .20, .027, '#2c2523'); else duoi(0, DY + .034, -.110, 0, -.040, lon ? .25 : .225, .034, lon ? '#3a3232' : '#b8322a'); }
    g.loai = 0;
  }

  /* viền người giấy: vỏ lộn ngược đẩy ra theo pháp tuyến, nét dày gần như đều trên màn hình (xa thì đẩy nhiều hơn), màu là màu chỗ đó pha sẫm như nét bút chì màu */
  let mVien = null;
  function vlVien() {
    if (!mVien) {
      mVien = new T.MeshBasicMaterial({ vertexColors: true, color: '#4a3226', side: T.BackSide });
      mVien.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float chat;').replace('#include <project_vertex>', '#include <project_vertex>\n  { vec3 nV = normalize(normalMatrix * objectNormal); mvPosition.xyz += nV * (chat > 1.5 ? -.004 : max(.0062, .0026 * min(-mvPosition.z, 9.))); gl_Position = projectionMatrix * mvPosition; }'); }; /* tóc (chat 2) thu vào trong: các lọn tóc không bị viền đen chen khe */
      mVien.customProgramCacheKey = () => 's3vien2';
    }
    return mVien;
  }
  S3.Dau = { DY, MY, em, tronMau, huong, matDau, veMat, doiMat, toc, vlNguoi, vlMat, vlVien };
})(window);
