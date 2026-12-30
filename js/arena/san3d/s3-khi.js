/* ============================================================
   js/arena/san3d/s3-khi.js — không khí của cảnh 3D: bầu trời ảnh chụp thật, bóng tối ở khe góc, mặt nước soi bóng, thác nước.
   Nạp ngay sau s3-nen.js (arena-san.js tai3D). Ảnh trời: img/san3d/troi-*.webp (Poly Haven, CC0), chỉ nửa trên chân trời. 0 Firebase.
   Khe tối, nước soi cảnh chỉ bật ở mức 0 (máy khoẻ), điện thoại không chạy.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const PI = Math.PI;

  // ── Bầu trời ảnh thật ──
  /* u: chỗ mặt trời trong ảnh; nhan: hệ số màu. Đêm giữ trời sao vẽ bằng shader */
  const TROI = { ngay: { u: .595, nhan: [.98, 1.02, 1.10] }, chieu: { u: .604, nhan: [1.30, .98, .74] }, am: { u: .582, nhan: [.94, .96, .98] } }, anh = {};
  const loaiTroi = (c) => (!c || c.buoi === 'toi' ? '' : /may|mua|phun/.test(c.troi) ? 'am' : c.buoi === 'chieu' ? 'chieu' : 'ngay');
  /** Tải ảnh trời của lúc này. Mạng chậm quá 2,5 giây thì thôi, dùng trời vẽ. */
  S3.napTroi = (c) => { const k = loaiTroi(c); if (!k || anh[k]) return Promise.resolve(); return new Promise((ok) => { const h = setTimeout(ok, 2500); new T.TextureLoader().load(`img/san3d/troi-${k}.webp`, (t) => { t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; anh[k] = t; clearTimeout(h); ok(); }, undefined, () => { clearTimeout(h); ok(); }); }); };
  S3.anhTroi = (L) => { const k = loaiTroi(L.canh), t = k && anh[k]; if (!t) return null; return { t, nhan: new T.Vector3().fromArray(TROI[k].nhan), lech: TROI[k].u - (Math.atan2(L.huong.z, L.huong.x) / (2 * PI) + .5) }; };

  /** Phần đẹp thêm (khe tối, nước soi cảnh, chỉnh màu) có bật không. Máy không giữ được 45 hình mỗi giây thì tắt trước, rồi mới tới lượt giảm độ nét. Nhớ 3 ngày. */
  const KDEP = 'arena_dep_3d'; let dep = null, tL = 0, sT = 0, sN = 0;
  S3.dep = () => { if (dep === null) { let tat = 0; try { tat = +localStorage.getItem(KDEP) || 0; } catch (e) { /* máy chặn lưu */ } dep = !S3.dienThoai() && !S3.mucNho() && Date.now() - tat > 3 * 864e5; } return dep; };
  function doNhip() { const t = performance.now(), d = t - tL; tL = t; if (d > 250) { sN = sT = 0; return; } if (++sN > 30) sT += d; if (sN < 100) return; if (sT / (sN - 30) > 22) { dep = false; try { localStorage.setItem(KDEP, String(Date.now())); } catch (e) { /* máy chặn lưu */ } } sN = sT = 0; }

  // ── Vẽ phủ cả khung ──
  const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const manh = (m) => { const sc = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); return { sc, m, bo() { q.geometry.dispose(); m.dispose(); } }; };
  /** Vẽ phụ trong cùng khung: không chụp lại bóng, không đổi màu, trả mọi thứ về như cũ. */
  function phu(ren, viec) { const s = ren.shadowMap, a = s.autoUpdate, b = s.needsUpdate, i = ren.info.autoReset, rt = ren.getRenderTarget(), ac = ren.autoClear; s.autoUpdate = s.needsUpdate = false; ren.info.autoReset = false; try { viec(); } finally { s.autoUpdate = a; s.needsUpdate = b; ren.info.autoReset = i; ren.autoClear = ac; ren.setRenderTarget(rt); } }

  /** Bóng tối ở khe góc: chân tường, gầm bàn, dưới cằm. Chụp độ sâu bằng nửa khung, dò quanh từng điểm 12 hướng, rồi nhân lên khung hình đã vẽ. */
  S3.khe = function (ren, o) {
    o = Object.assign({ manh: .95, xa: 26, rong: .42 }, o); const t0 = { type: undefined, minFilter: 1003, magFilter: 1003, generateMipmaps: false }; delete t0.type;
    const sau = new T.WebGLRenderTarget(4, 4, t0), toi = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false }), vlSau = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), sz = new T.Vector2(), mau = new T.Color(), cam0 = new T.PerspectiveCamera();
    const A = manh(new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tS: { value: sau.texture }, pi: { value: new T.Matrix4() }, p: { value: new T.Matrix4() }, co: { value: new T.Vector2() }, xa: { value: o.xa }, r: { value: o.rong } }, vertexShader: VS,
      fragmentShader: `#include <packing>
        varying vec2 vUv; uniform sampler2D tS; uniform mat4 pi,p; uniform vec2 co; uniform float xa,r;
        vec3 vt(vec2 u){ float d=unpackRGBAToDepth(textureLod(tS,u,0.)); vec4 q=pi*vec4(vec3(u,d)*2.-1.,1.); return q.xyz/q.w; }
        void main(){ vec3 o=vt(vUv); if(-o.z>xa){ gl_FragColor=vec4(1.); return; }
          vec3 a=vt(vUv+vec2(co.x,0.))-o, b=o-vt(vUv-vec2(co.x,0.)), c=vt(vUv+vec2(0.,co.y))-o, d=o-vt(vUv-vec2(0.,co.y));
          vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
          vec2 g=mod(floor(gl_FragCoord.xy),4.); float x=(mod(g.x*2.+g.y*3.,4.)*4.+mod(g.x+g.y*2.+floor(g.x*.5),4.))/16.*6.2831853, k=0.; float R=r*p[1][1]/-o.z*.5; float tl=co.x/co.y; R=min(R,.16);
          for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; float w=x+float(i)*2.3999632; vec2 s=vec2(cos(w)*tl,sin(w))*R*sqrt(f); vec3 v=vt(vUv+s)-o; float l=dot(v,v); k+=max(0.,dot(v,n)-.012-.004*-o.z)/(l+.012)*smoothstep(r*r*2.2,r*r*.4,l)*r; }
          k=clamp(1.-k/12.*2.1,0.,1.); gl_FragColor=vec4(vec3(mix(k,1.,smoothstep(xa*.55,xa,-o.z))),1.); }` }));
    /* làm mịn: trung bình đúng 4 × 4 điểm, bằng một chu kì xoay của mẫu dò, nên hết vệt sọc */
    const min = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false }), M = manh(new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tT: { value: toi.texture }, co: A.m.uniforms.co }, vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform sampler2D tT; uniform vec2 co; void main(){ vec2 u=vUv+co*.5; float k=texture2D(tT,u+co*vec2(-1.,-1.)).r+texture2D(tT,u+co*vec2(1.,-1.)).r+texture2D(tT,u+co*vec2(-1.,1.)).r+texture2D(tT,u+co).r; gl_FragColor=vec4(vec3(k*.25),1.); }' }));
    /* Nhân màu: khe tối ngả xanh lam nhạt (chỗ khuất chỉ còn ánh trời), bốn góc khung dịu xuống một chút */
    const B = manh(new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: 5, blendEquation: 100, blendSrc: 200, blendDst: 202, uniforms: { tT: { value: min.texture }, co: A.m.uniforms.co, manh: { value: o.manh } }, vertexShader: VS,
      fragmentShader: `varying vec2 vUv; uniform sampler2D tT; uniform vec2 co; uniform float manh; void main(){ float k=texture2D(tT,vUv-co*.5).r; k=pow(k,manh); vec2 q=vUv-.5; float v=1.-.16*smoothstep(.22,.62,dot(q,q)*1.6); gl_FragColor=vec4(mix(vec3(.30,.31,.38),vec3(1.),k)*v,1.); }` }));
    let ds = null, hen = 0;
    return {
      ve(sc, cam) {
        doNhip();
        ren.getDrawingBufferSize(sz); const w = Math.max(2, sz.x >> 1), h = Math.max(2, sz.y >> 1); if (sau.width !== w || sau.height !== h) { sau.setSize(w, h); toi.setSize(w, h); min.setSize(w, h); A.m.uniforms.co.value.set(1 / w, 1 / h); }
        if (!ds || --hen < 0) { hen = 90; ds = []; sc.traverse((m) => { const v = m.material; if ((m.isMesh || m.isPoints || m.isLine) && v && !Array.isArray(v) && (v.transparent || v.alphaTest || v.depthWrite === false || m.isPoints || m.isLine || m.geometry.attributes.lay || m.userData.khongKhe)) ds.push(m); }); }
        const an = ds.filter((m) => m.visible), nen = sc.background, fog = sc.fog;
        phu(ren, () => {
          an.forEach((m) => { m.visible = false; }); sc.background = null; sc.fog = null; sc.overrideMaterial = vlSau; ren.getClearColor(mau); const al = ren.getClearAlpha(); ren.setClearColor('#ffffff', 1); ren.autoClear = true;
          try { ren.setRenderTarget(sau); ren.render(sc, cam); } finally { sc.overrideMaterial = null; sc.background = nen; sc.fog = fog; ren.setClearColor(mau, al); an.forEach((m) => { m.visible = true; }); }
          A.m.uniforms.p.value.copy(cam.projectionMatrix); A.m.uniforms.pi.value.copy(cam.projectionMatrixInverse); ren.setRenderTarget(toi); ren.render(A.sc, cam0); ren.setRenderTarget(min); ren.render(M.sc, cam0); ren.setRenderTarget(null); ren.autoClear = false; ren.render(B.sc, cam0);
        });
      },
      quen() { ds = null; },
      bo() { sau.dispose(); toi.dispose(); min.dispose(); M.bo(); vlSau.dispose(); A.bo(); B.bo(); },
    };
  };
  /** Chỉnh màu cuối: tương phản và độ tươi, chỉ máy khoẻ (trình duyệt làm bằng card hình). */
  S3.chinhMau = (cv, on) => { const f = on ? 'contrast(1.05) saturate(1.07)' : ''; if (cv.style.filter !== f) cv.style.filter = f; };

  // ── Mặt nước ──
  /** o: { rong, dai, song: cỡ sóng (m), nong, sau: màu, soi: 1 thì soi cảnh thật, bo: bán kính bo góc (m), roi: [x, z] chỗ thác đổ xuống }. Mặt phẳng nằm ngang, gốc ở giữa. */
  S3.nuoc = function (L, o) {
    o = Object.assign({ song: .5, nong: '#7fb6ae', sau: '#1f5a60', bo: 0 }, o); const u = { t: { value: 0 }, tG: { value: null }, coG: { value: 0 }, mG: { value: new T.Matrix4() }, nong: { value: new T.Color(o.nong) }, sau: { value: new T.Color(o.sau) }, troi: { value: new T.Color(o.troi || L.chan) }, dinh: { value: new T.Color(o.dinh || L.dinh) }, nang: { value: new T.Color(L.nang).multiplyScalar(L.xam ? .1 : L.dem ? .3 : 1) }, h: { value: L.huong }, sg: { value: o.song }, co: { value: new T.Vector3(o.rong / 2, o.dai / 2, o.bo) }, roi: { value: new T.Vector3(o.roi ? o.roi[0] : 0, o.roi ? o.roi[1] : 0, o.roi ? 1 : 0) }, fc: { value: new T.Color(o.xa ? L.suong : '#000000') }, fd: { value: o.xa || 0 } };
    const g = new T.PlaneGeometry(o.rong, o.dai); g.rotateX(-PI / 2);
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vW,vL; varying vec4 vG; uniform mat4 mG; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vG=mG*w; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW,vL; varying vec4 vG; uniform sampler2D tG; uniform float t,sg,coG,fd; uniform vec3 nong,sau,troi,dinh,nang,h,co,roi,fc;
        float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
        float cao(vec2 p){ float a=n2(p/sg+vec2(t*.35,t*.22))+.5*n2(p/sg*2.3-vec2(t*.5,t*.31))+.25*n2(p/sg*5.1+vec2(t*.8,-t*.6)); if(roi.z>.5){ float d=length(vL.xz-roi.xy); a+=sin(d*34.-t*7.)*.55*exp(-d*3.2); } return a; }
        void main(){ if(co.z>0.){ vec2 q=abs(vL.xz)-co.xy+co.z; if(length(max(q,0.))>co.z) discard; }
          vec3 v=cameraPosition-vW; float xa=length(v); v/=xa; float e=max(.012,xa*.0016)*(sg*2.), k0=cao(vW.xz); vec2 dd=vec2(cao(vW.xz+vec2(e,0.))-k0,cao(vW.xz+vec2(0.,e))-k0)/e*sg*.085; dd*=1./(1.+xa*.012);
          vec3 n=normalize(vec3(-dd.x,1.,-dd.y)); float F=.03+.97*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n); r.y=abs(r.y);
          vec3 s=mix(troi,dinh,1.-exp(-r.y*3.2)); 
          float mep=co.z>0.?smoothstep(0.,.34,min(co.x-abs(vL.x),co.y-abs(vL.z))):1.; vec3 day=mix(nong,sau,mep*(.45+.55*max(dot(n,v),0.)))*(.55+.35*k0*.6);
          float phan=clamp(F+.05,0.,1.); vec3 c=mix(day,s,coG>.5?0.:phan); c+=nang*pow(max(dot(r,h),0.),420.)*2.2; if(roi.z>.5){ float d=length(vL.xz-roi.xy); c=mix(c,vec3(.92,.97,.98),smoothstep(.20,.03,d-.10*n2(vW.xz*22.+t*3.))*.8); }
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          if(coG>.5){ vec4 q=vG; q.xy+=n.xz*q.w*.10; gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2DProj(tG,q).rgb,phan); }
          if(fd>0.) gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,1.-exp(-fd*fd*xa*xa)); }` })); m.userData.khongKhe = 1;
    let rt = null, dem = 0; const cg = new T.PerspectiveCamera(), pl = new T.Plane(), vt = new T.Vector3(), nh = new T.Vector3(), up = new T.Vector3(), cl = new T.Vector4(), q4 = new T.Vector4(), nua = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    return { hinh: m,
      khung(dt) { u.t.value += dt; },
      /** Soi bóng: dựng lại cảnh từ máy quay lật qua mặt nước. thua: số khung giữa hai lần chụp; an: thứ không cần soi. */
      soi(ren, sc, cam, thua, an) {
        if (!rt) { rt = new T.WebGLRenderTarget(o.soi || 512, (o.soi || 512) >> 1, { generateMipmaps: false, colorSpace: T.SRGBColorSpace }); rt.isXRRenderTarget = true; /* ra màu y như khung chính: dùng lại shader đã dịch, khỏi dịch hai bản (đo: đỡ 4 giây lúc mở) */ u.tG.value = rt.texture; } if (dem++ % (thua || 2)) return; u.coG.value = 1;
        const y = m.getWorldPosition(vt).y; cam.getWorldPosition(vt); cam.getWorldDirection(nh).add(vt); up.set(0, 1, 0).applyQuaternion(cam.quaternion); if (vt.y < y) return; cg.position.set(vt.x, 2 * y - vt.y, vt.z); cg.up.set(up.x, -up.y, up.z); cg.lookAt(nh.x, 2 * y - nh.y, nh.z); cg.updateMatrixWorld(); cg.projectionMatrix.copy(cam.projectionMatrix);
        u.mG.value.copy(nua).multiply(cg.projectionMatrix).multiply(cg.matrixWorldInverse);
        /* cắt xiên tại mặt nước: đáy bể không lọt vào ảnh soi */ pl.normal.set(0, 1, 0); pl.constant = -y - .002; pl.applyMatrix4(cg.matrixWorldInverse); cl.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = cg.projectionMatrix.elements; q4.set((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cl.multiplyScalar(2 / cl.dot(q4)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1; e[14] = cl.w; cg.projectionMatrixInverse.copy(cg.projectionMatrix).invert();
        const bo = [m].concat(an || []).filter((x) => x.visible); bo.forEach((x) => { x.visible = false; }); phu(ren, () => { ren.setRenderTarget(rt); ren.autoClear = true; ren.render(sc, cg); }); bo.forEach((x) => { x.visible = true; });
      },
      thoiSoi() { u.coG.value = 0; }, bo() { if (rt) rt.dispose(); g.dispose(); m.material.dispose(); } };
  };

  /** Thác nước: dòng nước là dải lưới chảy, quanh nó là giọt rơi đúng trọng lực rồi bắn lên khi chạm mặt nước. o: { cao, rong, giot, ra: đẩy ra trước (m) }. Gốc ở chân thác, đổ về +z. */
  S3.thac = function (o) {
    o = Object.assign({ cao: 1, rong: .3, giot: 260, ra: .16 }, o); const nh = new T.Group(), G = 9.8, tg = Math.sqrt(2 * o.cao / G), u = { t: { value: 0 } }, N = 14, p = [], uv = [], ix = [];
    for (let i = 0; i <= N; i++) { const a = i / N, z = o.ra * (a - 1); [-1, -.33, .33, 1].forEach((s, j) => { p.push(s * o.rong / 2 * (1 + .18 * a), o.cao * (1 - a * a), z + .02 * Math.cos(s * 1.5)); uv.push((s + 1) / 2, a); if (i < N && j < 3) { const k = i * 4 + j; ix.push(k, k + 4, k + 1, k + 1, k + 4, k + 5); } }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const dai = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vUv; uniform float t; float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
      void main(){ float y=sqrt(vUv.y); float a=n2(vec2(vUv.x*16.,y*5.-t*5.)), b=n2(vec2(vUv.x*38.+3.,y*9.-t*7.)); float m=smoothstep(.0,.16,vUv.x+a*.08-.04)*smoothstep(1.,.84,vUv.x-a*.08+.04); float k=.30+.55*smoothstep(.42,.80,a*.6+b*.5)+.25*vUv.y; gl_FragColor=vec4(mix(vec3(.66,.80,.84),vec3(.97,.99,1.),k),m*clamp(k,0.,.92)); }` })); dai.renderOrder = 2; nh.add(dai);
    const q = S3.ngau(41), n = o.giot, ds = [], im = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshStandardMaterial({ color: '#eef8fb', roughness: .06, envMapIntensity: 1.5, transparent: true, opacity: .8 }), n), mx = new T.Matrix4(), qt = new T.Quaternion(), vi = new T.Vector3(), co = new T.Vector3(); im.frustumCulled = false; nh.add(im);
    /* giọt: 55% rơi theo dòng, còn lại là giọt bắn lên ở chân thác */
    const moi = (d) => { d.roi = q() < .55; d.x = (q() - .5) * o.rong * (d.roi ? 1.25 : 1.05); if (d.roi) { d.y = o.cao; d.z = -o.ra; d.vx = (q() - .5) * .12; d.vy = -q() * .2; d.vz = o.ra / tg * (.8 + q() * .7); } else { d.y = 0; d.z = (q() - .5) * .08; const a = q() * 6.283, v = .25 + q() * .5; d.vx = Math.cos(a) * v; d.vz = Math.sin(a) * v * .8 + .1; d.vy = .7 + q() * 1.1; } d.s = .0035 + q() * .006; };
    for (let i = 0; i < n; i++) { const d = {}; moi(d); const t = q() * (d.roi ? tg : .3); d.y += d.vy * t - G * t * t / 2; d.vy -= G * t; d.x += d.vx * t; d.z += d.vz * t; ds.push(d); }
    return { nhom: nh, khung(dt) { dt = Math.min(dt, .05); u.t.value += dt; for (let i = 0; i < n; i++) { const d = ds[i]; d.vy -= G * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < 0) moi(d); mx.compose(vi.set(d.x, d.y, d.z), qt, co.set(d.s, d.s * (1 + Math.min(3, Math.abs(d.vy) * .7)), d.s)); im.setMatrixAt(i, mx); } im.instanceMatrix.needsUpdate = true; } };
  };

  /** Hòn non bộ: hai ngọn đá phủ rêu, khe giữa có thác đổ xuống bể. Trả { nhom, nuoc, thac, khung(dt) }. */
  S3.honNonBo = function (L, o) {
    const W = o.w, D = o.d, nh = new T.Group(), da = new T.Group(); nh.add(da);
    /* vách bể đá rửa, miệng bể bo tròn */
    const vien = (w, d, r) => { const s = new T.Shape(), x = w / 2, z = d / 2; s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z); return s; };
    const R = .22, ng = vien(W, D, R); ng.holes.push(vien(W - .2, D - .2, R - .06)); const be = new T.ExtrudeGeometry(ng, { depth: .40, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 10 }); be.rotateX(-PI / 2); const mDa = S3.phu(new T.MeshStandardMaterial({ color: '#b9b2a4', roughness: .82 }), 'da'), b = new T.Mesh(be, mDa); b.position.y = .015; const day = new T.Mesh(new T.PlaneGeometry(W - .16, D - .16), new T.MeshStandardMaterial({ color: '#39595a', roughness: .9 })); day.rotation.x = -PI / 2; day.position.y = .05; da.add(b, day);
    /* đá: khối cầu nắn theo nhiễu nhiều lớp, có gờ sắc và khe nứt dọc; rêu bám mặt trên */
    const q = S3.ngau(9), ha = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, no = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, e = (t) => t * t * (3 - 2 * t), l = (a, b, t) => a + (b - a) * t, a = e(f), b2 = e(g), c = e(h); return l(l(l(ha(i, j, k), ha(i + 1, j, k), a), l(ha(i, j + 1, k), ha(i + 1, j + 1, k), a), b2), l(l(ha(i, j, k + 1), ha(i + 1, j, k + 1), a), l(ha(i, j + 1, k + 1), ha(i + 1, j + 1, k + 1), a), b2), c); };
    const mNui = S3.phu(new T.MeshStandardMaterial({ roughness: .93, vertexColors: true }), 'da'), c1 = new T.Color('#8d877b'), c2 = new T.Color('#5d5a53'), c3 = new T.Color('#6d8448'), c4 = new T.Color();
    const nui = (x, z, rx, cao, rz, hat) => { const g = new T.SphereGeometry(1, 44, 34, 0, PI * 2, 0, PI * .62), p = g.attributes.position, mau = []; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = no(X * 1.6 + hat, Y * 1.3, Z * 1.6), k = 1 - Math.abs(no(X * 4 + hat, Y * 1.6, Z * 4 + 3) * 2 - 1), v = no(X * 9 + hat, Y * 7, Z * 9), y = Math.max(0, (Y + .37) / 1.37), th = .42 + .58 * Math.pow(1 - y, .62), r = (.66 + .62 * a - .22 * k * k + .10 * v) * th; p.setXYZ(i, X * r * 1.25, Math.pow(y, .86) * (.86 + .28 * a) + .03 * v, Z * r * 1.25); mau.push(k, v, a); } g.scale(rx, cao, rz); g.computeVertexNormals(); const n = g.attributes.normal, c = []; for (let i = 0; i < p.count; i++) { const reu = Math.max(0, Math.min(1, (n.getY(i) - .38) * 2.4)) * Math.min(1, mau[i * 3 + 1] * 1.7); c4.copy(c1).lerp(c2, mau[i * 3] * .75).multiplyScalar(.75 + .45 * mau[i * 3 + 2]).lerp(c3, reu * .85); c.push(c4.r, c4.g, c4.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const m = new T.Mesh(g, mNui); m.position.set(x, .10, z); m.rotation.y = hat; da.add(m); };
    const zN = -D * .16; nui(-W * .24, zN, .36, 1.45, .30, 1.3); nui(W * .23, zN - .02, .32, 1.12, .29, 4.1); nui(-.02, zN - .10, .30, .98, .18, 7.7); nui(-W * .37, zN + .20, .19, .50, .18, 2.2); nui(W * .36, zN + .18, .17, .42, .16, 5.9); nui(W * .13, zN + .34, .12, .30, .11, 8.8); nui(-W * .10, zN + .36, .10, .26, .10, 3.6);
    /* cây si nhỏ, dương xỉ, lá súng */
    const la = new T.MeshStandardMaterial({ color: '#5c8a44', roughness: .75, side: T.DoubleSide }), than = new T.MeshStandardMaterial({ color: '#6b5139', roughness: .9 }), LA = new T.PlaneGeometry(1, 1, 1, 2); { const p = LA.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) > .4) p.setX(i, p.getX(i) * .12); }
    const nL = 230, iL = new T.InstancedMesh(LA, la, nL), e = new T.Object3D(); let j = 0; const tan = (x, y, z, r, n, co) => { for (let i = 0; i < n; i++) { const a = q() * 6.28, b = Math.acos(1 - q() * 1.5), k = r * (.5 + .5 * q()); e.position.set(x + Math.sin(b) * Math.cos(a) * k, y + Math.cos(b) * k * .7, z + Math.sin(b) * Math.sin(a) * k); e.rotation.set(q() * 3, q() * 6, q() * 3); e.scale.set(co * .55, co, 1); e.updateMatrix(); iL.setColorAt(j, c4.setScalar(.75 + q() * .55)); iL.setMatrixAt(j++, e.matrix); } };
    tan(-W * .30, 1.50, zN + .05, .20, 80, .075); tan(-W * .18, 1.34, zN + .10, .13, 45, .065); tan(W * .27, 1.22, zN + .06, .15, 55, .07); tan(W * .38, .58, zN + .20, .10, 25, .06); tan(-W * .39, .66, zN + .22, .11, 25, .06); iL.count = j; da.add(iL);
    [[-W * .24, 1.28, -W * .30, 1.50], [-W * .24, 1.28, -W * .18, 1.36], [W * .23, 1.0, W * .27, 1.24]].forEach(([a, b, c, d]) => { const t = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(a, b - .12, zN), new T.Vector3(a, (b + d) / 2, zN + .05), new T.Vector3(c, d, zN + .06)), 8, .016, 6), than); da.add(t); });
    const mS = new T.MeshStandardMaterial({ color: '#4f8a4a', roughness: .55, side: T.DoubleSide }), gS = new T.CircleGeometry(1, 20, .25, PI * 2 - .5); gS.rotateX(-PI / 2); [[W * .30, D * .28, .10, 1], [W * .20, D * .34, .07, 3], [-W * .33, D * .30, .09, 5]].forEach(([x, z, r, a]) => { const m = new T.Mesh(gS, mS); m.position.set(x, .338, z); m.rotation.y = a; m.scale.setScalar(r); da.add(m); });
    const xT = -.01, zT = zN + .30, nuoc = S3.nuoc(L, { rong: W - .18, dai: D - .18, song: .16, bo: .14, roi: [xT, zT], soi: 512, troi: '#e6e4de', dinh: '#cfd3d4' }), thac = S3.thac({ cao: .74, rong: .26, giot: o.giot || 260, ra: .20 }); nuoc.hinh.position.y = .33; thac.nhom.position.set(xT, .335, zT); nh.add(nuoc.hinh, thac.nhom);
    da.traverse((m) => { if (m.isMesh) { m.castShadow = m !== day; m.receiveShadow = true; m.userData.bong = m !== day; } });
    return { nhom: nh, da, nuoc, thac, khung(dt) { nuoc.khung(dt); thac.khung(dt); } };
  };
})(window);
