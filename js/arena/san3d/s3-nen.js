/* ============================================================
   js/arena/san3d/s3-nen.js — nền tảng của Sân trường 3D: quy đổi toạ độ, vật liệu, ánh sáng theo buổi, bầu trời, bộ gộp hình.
   Nạp khi cần (js/arena/arena-san.js gọi EduLazyLoad) SAU js/vendor/three-san.min.js. Ảnh vật liệu: img/san3d (CC0, ảnh chụp thật). 0 Firebase.
   Đơn vị: mét. x sang phải, y lên trời, z về phía người xem; toạ độ của trò chơi (0..1280, 306..416) đổi qua X(), Z().
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE;
  if (!T) return;
  const S3 = global.EduSan3D = global.EduSan3D || {};
  const K = 0.0266, KZ = 0.085;
  S3.K = K; S3.KZ = KZ;
  S3.X = (x) => (x - 640) * K;
  S3.Z = (y) => (y - 300) * (y < 300 ? 0.045 : KZ);
  S3.ngX = (X) => X / K + 640;
  S3.ngY = (Z) => Z / KZ + 300;
  S3.ngau = (s) => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const chung = S3.chung = { uGio: { value: 0 }, uUot: { value: 0 }, uTuyet: { value: 0 }, uNangS: { value: new T.Color(0, 0, 0) }, uHuongS: { value: new T.Vector3(0, 1, 0) }, uDen: { value: new T.Vector4(0, 1, 0, 0) } /* dải đèn hiên buổi tối: z giữa dải, bề rộng, độ cao, độ sáng */, uNgoai: { value: new T.Vector4(1, 1, 1, 0) } /* toà nhà buổi tối: nửa bề ngang khối lớp học, mép nhà thể thao, nửa bề sâu, độ đậm của đêm */ }; // dùng chung cho mọi vật liệu: gió, mặt đất ướt

  // ── Vật liệu ──
  const NHIEU = `
    float s3h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float s3n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(s3h(i),s3h(i+vec2(1.,0.)),f.x),mix(s3h(i+vec2(0.,1.)),s3h(i+vec2(1.,1.)),f.x),f.y); }
    float s3f(vec2 p){ return s3n(p)*.5+s3n(p*2.03+7.1)*.27+s3n(p*4.1+3.7)*.15+s3n(p*8.3+1.3)*.08; }`;
  /** Vết thời gian tính theo vị trí thật: tường ố nước mưa, rêu chân tường, mái loang, sân không lặp hoa văn. */
  const VET = {
    tuong: `float n=s3f(vWp.xy*.8+vWp.z*.5); float soc=s3f(vec2((vWp.x+vWp.z)*3.4,vWp.y*.3)); float cao=vWp.y;
      diffuseColor.rgb*=mix(.80,1.10,n); diffuseColor.rgb*=1.-.26*smoothstep(.50,.82,soc)*smoothstep(.6,2.9,cao);
      float am=smoothstep(1.0,.0,cao-.3-n*.75); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.61,.52),am*.75);`,
    son: `float n=s3f(vWp.xy*2.3+vWp.z); diffuseColor.rgb*=mix(.80,1.12,n);`,
    mai: `float n=s3f(vWp.xz*.45); float m=s3f(vWp.xz*1.7+9.); float v=s3h(floor(vec2(vWp.x*4.8,vWp.z*4.2)));
      diffuseColor.rgb*=mix(.62,1.22,n)*mix(.86,1.12,v); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.088,.05),smoothstep(.56,.80,m)*.55);`,
    dat: `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),.38); float n=s3f(vWp.xz*.23); float m=s3f(vWp.xz*1.15+4.); diffuseColor.rgb*=mix(.76,1.16,n)*mix(.90,1.07,m);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,.80,.60),smoothstep(.60,.82,m)*.45);
      float vung=smoothstep(.50,.66,s3f(vWp.xz*.34+2.)); s3uot=uUot*mix(.45,1.,vung); diffuseColor.rgb*=1.-.56*s3uot;`,
    vai: `float n=s3n(vWp.xy*95.+vWp.z*60.); diffuseColor.rgb*=mix(.94,1.04,n);`,
    nhe: `float n=s3f(vWp.xy*.9+vWp.z*.9); diffuseColor.rgb*=mix(.90,1.06,n);`,
    van: `float g=s3f(vec2(vWp.x*1.5+vWp.y*.2,vWp.z*24.+vWp.y*24.)); float b=s3f(vec2(vWp.x*.6+vWp.y,vWp.z*3.5)); diffuseColor.rgb*=mix(.70,1.16,g)*mix(.88,1.08,b);`,
    gach: `vec2 q=vWp.xz/.4; vec2 f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)), v=s3h(floor(q)+3.), n=s3f(vWp.xz*3.1+v*23.), ma=1.-smoothstep(.005,.013,e);
      diffuseColor.rgb*=mix(.94,1.04,v)*mix(.90,1.05,n); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.52,ma); s3uot=(1.-ma)*mix(.62,.80,n);`,
    cat: `float n=s3f(vWp.xz*.35), m=s3f(vWp.xz*2.1+5.), h=s3n(vWp.xz*34.), k=s3h(floor(vWp.xz*70.)); diffuseColor.rgb*=mix(.74,1.18,n)*mix(.86,1.10,m)*mix(.90,1.08,h)*mix(.93,1.05,k);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.66,.60),smoothstep(.58,.78,s3f(vWp.xz*.9+11.))*.5);`, // đất nện, cát
    tuoi: `float n=s3f(vWp.xz*.22), m=s3f(vWp.xz*1.3+4.); diffuseColor.rgb*=mix(.72,1.18,n)*mix(.86,1.10,m); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.02,.70),smoothstep(.52,.80,s3f(vWp.xz*.5+21.))*.6);`, // cỏ xanh, chỗ úa
    /* Toà nhà học: gạch bóng 60 × 60, sàn gỗ ván, trần thả 60 × 60, tường sơn lăn */
    gachN: `vec2 q=vWp.xz/.6; vec2 f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)), v=s3h(floor(q)+7.), n=s3f(vWp.xz*1.7+v*31.), h=s3n(vWp.xz*46.), ma=1.-smoothstep(.0025,.0065,e);
      diffuseColor.rgb*=mix(.965,1.025,v)*mix(.93,1.05,n)*mix(.975,1.015,h); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.60,ma); s3uot=(1.-ma)*mix(.42,.62,n);`,
    sanGo: `float hg=floor(vWp.z/.13); vec2 q=vec2(vWp.x/1.5+s3h(vec2(hg,3.))*7.,vWp.z/.13); vec2 f=fract(q); float v=s3h(floor(q)+2.), g=s3f(vec2(vWp.x*2.2+v*40.,vWp.z*62.)), b=s3f(vec2(vWp.x*.9+v*17.,vWp.z*9.));
      float e=min(min(f.x,1.-f.x)*1.5,min(f.y,1.-f.y)*.13), ma=1.-smoothstep(.0008,.0028,e); diffuseColor.rgb*=mix(.80,1.12,v)*mix(.84,1.10,g)*mix(.90,1.07,b); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45,ma); s3uot=(1.-ma)*.30;`,
    tranN: `vec2 q=vWp.xz/.6; vec2 f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)), v=s3h(floor(q)+5.), xa=1.-smoothstep(.010,.05,fwidth(q.x)+fwidth(q.y)), nep=(1.-smoothstep(.014,.020,e))*xa, khe=smoothstep(.018,.024,e)*(1.-smoothstep(.030,.045,e))*xa, lo=xa*smoothstep(.60,.78,s3n(vWp.xz*70.));
      diffuseColor.rgb*=mix(.985,1.005,v)*(1.-lo*.10*(1.-nep)); diffuseColor.rgb*=1.-khe*.26; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.03,nep);`,
    sonN: `float n=s3f(vec2(vWp.x+vWp.z,vWp.y)*.7), h=s3n(vec2(vWp.x+vWp.z,vWp.y)*120.); diffuseColor.rgb*=mix(.955,1.02,n)*mix(.975,1.012,h);`,
    da: `float n=s3f(vWp.xy*3.1+vWp.z*2.3), h=s3n(vWp.xz*48.+vWp.y*31.), k=s3f(vec2((vWp.x+vWp.z)*13.,vWp.y*3.)); diffuseColor.rgb*=mix(.66,1.22,n)*mix(.84,1.10,h)*mix(.80,1.10,k);`, // đá hòn non bộ
    '': '',
  };
  function phu(m, vet, o) {
    o = o || {};
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, chung);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uGio;' + (o.la ? ' attribute float lay; attribute vec3 phap;' : ''))
        .replace('#include <project_vertex>', (o.la ? `{ vec3 w0=(modelMatrix*vec4(transformed,1.)).xyz; float g=uGio*1.3+w0.x*.7+w0.z*.5; transformed.x+=lay*(sin(g)*.05+sin(g*2.7+w0.y*3.)*.018); transformed.y+=lay*sin(g*1.9+w0.x*2.)*.014; }\n` : '') + '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      if (o.la) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = phap;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uUot; uniform vec3 uNangS,uHuongS; uniform vec4 uDen,uNgoai; float s3uot=0.; float s3ng(vec3 p){ return max(abs(p.z)-uNgoai.z,max(-uNgoai.x-p.x,p.x-(p.y<7.4?uNgoai.y:uNgoai.x))); }' + NHIEU)
        .replace('#include <color_fragment>', '#include <color_fragment>\n{' + (VET[vet] || '') + '}')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.06,s3uot*.92);').replace('#include <lights_fragment_begin>', S3.HAI_BONG).replace('#include <opaque_fragment>', /* đèn hiên buổi tối tính bằng một công thức, không dùng đèn điểm: số đèn trong cảnh ngày và tối bằng nhau nên chất liệu chỉ dịch một lần */ `{ vec2 q=vec2((vWp.z-uDen.x)/(vWp.z<uDen.x?uDen.y*2.4:uDen.y),(vWp.y-uDen.z)/1.9); outgoingLight+=diffuseColor.rgb*vec3(1.,.66,.32)*uDen.w*exp(-dot(q,q))*(1.-smoothstep(15.,18.5,abs(vWp.x))); }\nif(uNgoai.w>0.){ float d=s3ng(vWp), n=smoothstep(.02,.07,d)*uNgoai.w, r=smoothstep(0.,.4,s3ng(cameraPosition))*uNgoai.w; vec2 c=(vWp.xz-vec2(0.,uNgoai.z+1.6))/vec2(4.6,3.4); float h=(.045+.17*(1.-smoothstep(1.,4.2,vWp.y)))*exp(-max(d,0.)/2.8)+.62*exp(-dot(c,c))*(1.-smoothstep(2.6,4.6,vWp.y)); outgoingLight=mix(outgoingLight*mix(vec3(1.),vec3(1.42,1.08,.60),r),outgoingLight*vec3(.20,.285,.56)+diffuseColor.rgb*vec3(1.,.64,.31)*h,n); } /* tối: ngoài nhà ngả xanh đêm, gần cửa có ánh đèn hắt ra; đứng ngoài nhìn vào thì phòng sáng vàng */\n#include <opaque_fragment>`).replace('#include <fog_fragment>', `#ifdef USE_FOG
        float s3ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth), s3g=pow(max(dot(normalize(vWp-cameraPosition),uHuongS)*.5+.5,0.),6.); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uNangS*s3g,s3ff);
        #endif`);
      // lá mỏng: nắng xuyên qua, mặt sau lá không tối đen
      if (o.la) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
        .replace('#include <opaque_fragment>', '#if NUM_DIR_LIGHTS > 0\n{ float x=pow(clamp(dot(normalize(vViewPosition),-directionalLights[0].direction)*.5+.5,0.,1.),2.); outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.9,1.,.35)*(.03+.07*x); }\n#endif\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 's3c' + vet + (o.la ? 'la' : '');
    return m;
  }
  S3.phu = phu;
  /* Đèn chính (số 0) giữ bóng nhà cửa, đồ đạc: chụp thưa. Đèn số 1 gần như không sáng, chỉ mang bóng của người và vật đang động: vẽ lại từng khung nên bóng khớp từng cử động. Hai bóng nhân vào nhau. */
  S3.HAI_BONG = `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
    float bongDong=receiveShadow?getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowIntensity,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]):1.;
    #define getShadow(a,b,c,d,e,f) (getShadow(a,b,c,d,e,f)*bongDong)
    #endif
    #include <lights_fragment_begin>`;
  /** Chất liệu trơn (nhựa, sắt, sơn, tấm chữ) cũng nhận bóng của người và vật đang động. */
  const nhanBong = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', S3.HAI_BONG); }; m.customProgramCacheKey = () => 's3hb'; return m; };
  /** mt: đèn chính; tinh: các nhóm đứng yên; o: { co: cỡ bản đồ, ngang, doc: nửa khung (m) }. Gọi theo() mỗi khung trước khi vẽ, xong() ngay sau khi vẽ. */
  S3.bongDong = (sc, mt, tinh, o) => {
    const d = new T.DirectionalLight('#ffffff', .0001), sh = d.shadow, c = sh.camera, tg = d.target.position, rt = (s) => { if (sh.mapSize.x === s) return; sh.mapSize.set(s, s); if (sh.map) { sh.map.dispose(); sh.map = null; } }; rt(o.co); d.castShadow = true; Object.assign(c, { left: -o.ngang, right: o.ngang, top: o.doc, bottom: -o.doc, near: .5, far: 40 }); c.updateProjectionMatrix(); sh.bias = -.0005; sh.normalBias = .012; sh.radius = o.nhoe || 1.6; sc.add(d, d.target);
    const dv = new T.Vector3(), nx = new T.Vector3(), ny = new T.Vector3(); let an = [];
    const cho = (dong) => { const la = new Set(tinh); an.forEach((m) => { m.visible = true; }); an = sc.children.filter((m) => m.visible && !m.isLight && la.has(m) === dong); an.forEach((m) => { m.visible = false; }); };
    const c1 = mt.shadow.updateMatrices, c2 = sh.updateMatrices; mt.shadow.updateMatrices = function () { cho(false); return c1.apply(this, arguments); }; sh.updateMatrices = function () { cho(true); return c2.apply(this, arguments); };
    mt.shadow.autoUpdate = false;
    return { den: d, co: rt,
      /** Khung bóng đi theo (x, y, z), nhảy theo đúng một điểm bóng nên mép bóng không rung. */
      theo(x, y, z, huong) { dv.copy(huong).normalize(); nx.set(0, 1, 0).cross(dv).normalize(); ny.copy(dv).cross(nx); const b = o.ngang * 2 / sh.mapSize.x; tg.set(x, y, z); const a = tg.dot(nx), e = tg.dot(ny); tg.addScaledVector(nx, Math.round(a / b) * b - a).addScaledVector(ny, Math.round(e / b) * b - e); d.position.copy(tg).addScaledVector(dv, 18); },
      xong() { an.forEach((m) => { m.visible = true; }); an = []; }, bo() { if (sh.map) sh.map.dispose(); } };
  };
  const tex = {};
  const nap = new T.TextureLoader();
  S3.cho = []; // lời hứa tải ảnh vật liệu
  function anh(ten, mau) {
    if (tex[ten]) return tex[ten];
    let xong; S3.cho.push(new Promise((r) => { xong = r; }));
    const t = tex[ten] = nap.load(`img/san3d/${ten}.webp`, xong, undefined, xong);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (mau) t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const kho = {};
  // ten: [ảnh, cỡ một ô lặp (m), màu nhân, độ nhám, kiểu vết, độ nổi, bù sáng: ảnh chụp tối hơn màu thật]
  const BANG = {
    tuong: ['tuong', 2.2, '#ffffff', .93, 'tuong', .8, 2.15], mai: ['ngoi', 1.5, '#fff0e6', .88, 'mai', 1.35, 1.25], san: ['san', 3.2, '#eeeae2', .9, 'dat', .9, 2.0],
    hien: ['hien', 1.35, '#ffffff', .62, 'dat', .8, 2.5], via: ['via', 2.3, '#f6efe6', .92, 'dat', 1, 1.55], nhua: ['nhua', 2.6, '#eeeae4', .95, 'dat', .7, 1.35],
    vo: ['vo', .9, '#d8cfc4', .96, '', 1.5, 1.2], co: ['co', 3, '#b9cf8a', 1, 'dat', 1], go: ['go', 1.1, '#ffffff', .72, 'son', .7, 3.2],
    coT: ['co', 3, '#a9cc62', 1, 'tuoi', 1, 2.0],
    tuongT: ['tuong', 2.2, '#ffffff', .94, 'nhe', .55, 2.15], // tường trong nhà: không ố nước mưa
  };
  const BI_DANH = { maiS: 'son', maiT: 'tuong', maiN: 'tron' }; // phần mái (s3-canh.js mai): nhóm riêng để nhấc mái, dùng chung vật liệu
  function vl(ten) {
    if (kho[ten]) return kho[ten];
    if (BI_DANH[ten]) return (kho[ten] = vl(BI_DANH[ten]));
    const b = BANG[ten];
    let m;
    if (b) {
      m = phu(new T.MeshStandardMaterial({ map: anh(b[0], true), normalMap: anh(b[0] + '-n'), color: b[2], roughness: b[3], vertexColors: true }), b[4]);
      m.normalScale.set(b[5], b[5]); m.color.multiplyScalar(b[6] || 1); m.userData.o = b[1];
    } else if (ten === 'son') m = phu(new T.MeshStandardMaterial({ roughness: .58, vertexColors: true }), 'son'); // gỗ, sắt sơn màu
    else if (ten === 'ban') m = phu(new T.MeshStandardMaterial({ roughness: .46, vertexColors: true }), 'van'); // gỗ đánh véc ni: bàn, kệ, ghế trong phòng
    else if (ten === 'gach') m = phu(new T.MeshStandardMaterial({ roughness: .62, vertexColors: true }), 'gach'); // gạch men 40 × 40
    else if (ten === 'nhua2') m = nhanBong(new T.MeshStandardMaterial({ roughness: .48, vertexColors: true })); // vỏ máy tính, nhựa cứng
    else if (ten === 'sonT') m = nhanBong(new T.MeshStandardMaterial({ roughness: .92, vertexColors: true, emissive: '#f4efe6', emissiveIntensity: .42 })); // G6: tường, trần trong phòng sơn nước trơn (trường mới), không vân ảnh
    else if (ten === 'gachN') m = phu(new T.MeshStandardMaterial({ roughness: .55, vertexColors: true }), 'gachN');
    else if (ten === 'sanGo') m = phu(new T.MeshStandardMaterial({ roughness: .5, vertexColors: true }), 'sanGo');
    else if (ten === 'tranN') m = phu(new T.MeshStandardMaterial({ roughness: .96, vertexColors: true, emissive: '#fbf8f0', emissiveIntensity: .30 }), 'tranN');
    else if (ten === 'sonN') m = phu(new T.MeshStandardMaterial({ roughness: .90, vertexColors: true, emissive: '#f4efe6', emissiveIntensity: .12 }), 'sonN');
    else if (ten === 'tron') m = phu(new T.MeshStandardMaterial({ roughness: .8, vertexColors: true, side: T.DoubleSide }), 'son');
    else if (ten === 'dat') m = phu(new T.MeshStandardMaterial({ roughness: .97, vertexColors: true }), 'cat'); // đất nện, bãi cát
    else if (ten === 'sat') m = nhanBong(new T.MeshStandardMaterial({ roughness: .38, metalness: .75, vertexColors: true }));
    else if (ten === 'vai') m = phu(new T.MeshStandardMaterial({ roughness: .86, vertexColors: true, side: T.DoubleSide }), 'vai');
    else if (ten === 'kinh') m = new T.MeshStandardMaterial({ color: '#a9c0c4', roughness: .08, metalness: 0, transparent: true, opacity: .32, envMapIntensity: 1.6 });
    else if (ten === 'kinhT') m = new T.MeshStandardMaterial({ color: '#dfeeee', roughness: .04, transparent: true, opacity: .09, envMapIntensity: 2.2, depthWrite: false }); // kính mỏng của tủ trưng bày
    else if (ten === 'sang') m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: true });
    return (kho[ten] = m);
  }
  S3.vl = vl;

  // ── Bộ gộp hình: mọi khối tĩnh cùng vật liệu gộp thành một lưới (ít lệnh vẽ, máy trường vẫn êm) ──
  const _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color(), _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(1, 1, 1), _p = new T.Vector3();
  /** Dịch sẵn shader cho cả vật đang ẩn (rào, thùng, vòng ngắm, đồ ở khu khác) để lần đầu chúng hiện ra không khựng. Chỉ gọi trước khi vòng vẽ chạy. */
  S3.dichSan = async (ren, sc, cam) => { if (!ren.compileAsync) return; const an = []; sc.traverse((m) => { if (!m.visible) { an.push(m); m.visible = true; } }); try { await ren.compileAsync(sc, cam); } finally { an.forEach((m) => { m.visible = false; }); } };
  S3.mt = (x, y, z, rx, ry, rz, s) => { _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); const k = s === undefined ? 1 : s; _s.set(k, k, k); return new T.Matrix4().compose(_p.set(x, y, z), _q, _s); };
  function Lo() { this.o = {}; this.g = new T.Matrix4(); }
  Lo.prototype.ngan = function (ten) { return this.o[ten] || (this.o[ten] = { p: [], n: [], u: [], c: [], i: [] }); };
  /** Đặt gốc cho các khối thêm sau đó (dựng một món ở gốc rồi đặt vào chỗ). */
  Lo.prototype.tai = function (x, y, z, ry, s) { this.g = S3.mt(x || 0, y || 0, z || 0, 0, ry || 0, 0, s); return this; };
  /** Thêm hình three.js; mau: màu hoặc hàm(x, y, z) → hệ số sáng nhân vào (tối góc, tối chân). */
  Lo.prototype.hinh = function (ten, geo, mt, mau, toi) {
    const b = this.ngan(ten), g = geo, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, goc = b.p.length / 3;
    _m.copy(this.g); if (mt) _m.multiply(mt);
    const nm = new T.Matrix3().getNormalMatrix(_m), o = BANG[ten] ? BANG[ten][1] : 1; _c.set(mau || '#ffffff');
    const met = geo.userData && geo.userData.met;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i); const k = toi ? toi(_v.x, _v.y, _v.z) : 1; _v.applyMatrix4(_m);
      _n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); b.c.push(_c.r * k, _c.g * k, _c.b * k);
      if (met && uv) b.u.push(uv.getX(i) / o, uv.getY(i) / o);
      else if (Math.abs(_n.y) > .7) b.u.push(_v.x / o, -_v.z / o); else if (Math.abs(_n.x) > .7) b.u.push(_v.z / o, _v.y / o); else b.u.push(_v.x / o, _v.y / o);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(goc + g.index.getX(i)); else for (let i = 0; i < pos.count; i++) b.i.push(goc + i);
    return this;
  };
  const HOP = new T.BoxGeometry(1, 1, 1);
  /** Hộp: tâm đáy (x, y, z), cỡ w × h × d. */
  Lo.prototype.hop = function (ten, x, y, z, w, h, d, mau, r, toi) {
    r = r || []; const m = S3.mt(x, y + h / 2, z, r[0], r[1], r[2]); m.scale(new T.Vector3(w, h, d));
    return this.hinh(ten, HOP, m, mau, toi);
  };
  const BOTRON = {};
  /** Hộp bo cạnh (đồ gỗ, vỏ máy): cạnh bắt sáng như thật. r: bán kính bo. */
  Lo.prototype.bo = function (ten, x, y, z, w, h, d, mau, r, q) {
    q = q || []; r = Math.min(r || .006, w * .45, h * .45, d * .45); const khoa = [w, h, d, r].join();
    let g = BOTRON[khoa];
    if (!g) {
      const s = [w / 2, h / 2, d / 2], p = [], n = [], ix = [];
      for (let t = 0; t < 3; t++) [-1, 1].forEach((dau) => {
        const a = (t + 1) % 3, b = (t + 2) % 3, goc = p.length / 3, ca = [-s[a], -s[a] + r, s[a] - r, s[a]], cb = [-s[b], -s[b] + r, s[b] - r, s[b]];
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
          const v = [0, 0, 0]; v[t] = dau * s[t]; v[a] = ca[i]; v[b] = cb[j];
          const lo = v.map((c, k) => Math.max(-s[k] + r, Math.min(s[k] - r, c))), e = v.map((c, k) => c - lo[k]), l = Math.hypot(...e) || 1;
          for (let k = 0; k < 3; k++) { p.push(lo[k] + e[k] / l * r); n.push(e[k] / l); }
        }
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const o = goc + j * 4 + i; if (dau > 0) ix.push(o, o + 1, o + 5, o, o + 5, o + 4); else ix.push(o, o + 5, o + 1, o, o + 4, o + 5); }
      });
      g = BOTRON[khoa] = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix);
    }
    return this.hinh(ten, g, S3.mt(x, y + h / 2, z, q[0], q[1], q[2]), mau);
  };
  /** Trụ đứng: tâm đáy, bán kính dưới / trên. */
  Lo.prototype.tru = function (ten, x, y, z, r1, r2, h, mau, n, r) { r = r || []; return this.hinh(ten, new T.CylinderGeometry(r2, r1, h, n || 12), S3.mt(x, y + h / 2, z, r[0], r[1], r[2]), mau); };
  /** Thanh nối hai điểm. */
  Lo.prototype.thanh = function (ten, a, b, r, mau, n) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), h = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return this.hinh(ten, new T.CylinderGeometry(r, r, h, n || 6), new T.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new T.Vector3(1, 1, 1)), mau);
  };
  Lo.prototype.cau = function (ten, x, y, z, rx, ry, rz, mau) { const m = S3.mt(x, y, z); m.scale(new T.Vector3(rx, ry, rz)); return this.hinh(ten, new T.SphereGeometry(1, 14, 10), m, mau); };
  /** Tấm chữ nhật đứng hoặc nằm, chia ô để tối dần theo toi(u, v). a: góc, u, v: hai cạnh (véc tơ). */
  Lo.prototype.tam = function (ten, a, u, v, mau, nu, nv, toi, lap) {
    nu = nu || 1; nv = nv || 1; const b = this.ngan(ten), goc = b.p.length / 3, o = BANG[ten] ? BANG[ten][1] : 1, U = new T.Vector3(...u), V = new T.Vector3(...v), lu = U.length(), lv = V.length();
    _n.crossVectors(U, V).normalize(); const N = _n.clone().transformDirection(this.g); _c.set(mau || '#ffffff');
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = j / nv; _v.set(...a).addScaledVector(U, s).addScaledVector(V, t);
      const k = toi ? toi(s, t, _v) : 1; _v.applyMatrix4(this.g);
      b.p.push(_v.x, _v.y, _v.z); b.n.push(N.x, N.y, N.z); b.c.push(_c.r * k, _c.g * k, _c.b * k); b.u.push((s * lu + (lap || 0)) / o, t * lv / o);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = goc + j * (nu + 1) + i, q = p + nu + 1; b.i.push(p, p + 1, q + 1, p, q + 1, q); }
    return this;
  };
  Lo.prototype.xong = function (cha, o) {
    o = o || {};
    Object.keys(this.o).forEach((ten) => {
      const b = this.o[ten], g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2));
      g.setIndex(b.i);
      const m = new T.Mesh(g, vl(ten)); m.name = ten; m.receiveShadow = ten !== 'sang'; m.castShadow = !['kinh', 'kinhT', 'sang', 'san', 'via', 'nhua', 'co', 'coT', 'dat', 'gach'].includes(ten) && !o.khongBong;
      m.matrixAutoUpdate = false; cha.add(m);
    });
    this.o = {};
  };
  S3.Lo = Lo;

  /** Mức vẽ máy này chịu được (0 đủ nét, 1, 2 nhẹ nhất). Nhớ 3 ngày để lần sau vào là êm ngay, khỏi giật vài giây rồi mới giảm; hết hạn thì thử lại mức đủ nét. */
  const KMUC = 'arena_muc_3d', HAN_MUC = 3 * 864e5;
  /** Điện thoại, máy tính bảng nhỏ: màn cảm ứng, cạnh ngắn dưới 820px. */
  S3.dienThoai = (() => { let k = null; return () => { if (k === null) { try { k = global.matchMedia('(pointer: coarse)').matches && Math.min(global.screen.width, global.screen.height) < 820; } catch (e) { k = false; } } return k; }; })();
  S3.mucNho = (v) => {
    try {
      if (v !== undefined) { localStorage.setItem(KMUC, JSON.stringify([v, Date.now()])); return v; }
      const [m, luc] = JSON.parse(localStorage.getItem(KMUC) || '[0,0]'); return Date.now() - luc < HAN_MUC ? Math.max(0, Math.min(2, m | 0)) : 0;
    } catch (e) { return v || 0; /* máy chặn lưu hoặc dữ liệu hỏng */ }
  };

  // ── Tấm chữ: biển sơn kẻ tay, có vết phai ──
  S3.khungVe = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tamVe(w, h, ve, o) {
    o = o || {};
    const px = o.px || 150, c = S3.khungVe(Math.round(w * px), Math.round(h * px)), g = c.getContext('2d');
    ve(g, c.width, c.height, px);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), o.sang ? new T.MeshBasicMaterial({ map: t }) : nhanBong(new T.MeshStandardMaterial({ map: t, roughness: o.nham || .6, transparent: !!o.trong, side: o.hai ? T.DoubleSide : T.FrontSide, polygonOffset: !!o.trong, polygonOffsetFactor: -2, depthWrite: !o.trong })));
    if (S3.demNay && !o.sang && !o.trong) { m.material.emissive.set('#ffffff'); m.material.emissiveMap = t; m.material.emissiveIntensity = .22; } // buổi tối biển chữ vẫn đọc được
    m.receiveShadow = true; m.castShadow = !!o.bong;
    return m;
  }
  S3.tamVe = tamVe;
  S3.bien = (w, h, chu, nen, mau, o) => tamVe(w, h, (g, W, H) => {
    const q = S3.ngau(chu.length * 97 + W);
    g.fillStyle = nen; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.globalAlpha = .05 * q(); g.fillStyle = q() > .5 ? '#fff' : '#000'; g.fillRect(q() * W, q() * H, q() * W * .18, 1 + q() * 2); }
    g.globalAlpha = 1; g.strokeStyle = mau; g.lineWidth = H * .028; g.strokeRect(H * .085, H * .085, W - H * .17, H - H * .17);
    let co = H * ((o && o.co) || .56); const ho = '"Be Vietnam Pro", "Roboto Condensed", "Arial Narrow", Arial, sans-serif'; g.font = `700 ${co}px ${ho}`;
    const r = g.measureText(chu).width; if (r > W - H * .5) { co *= (W - H * .5) / r; g.font = `700 ${co}px ${ho}`; }
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = mau; g.fillText(chu, W / 2, H / 2 + co * .33);
    // sơn bong, bụi bám mép dưới
    for (let i = 0; i < 46; i++) { g.globalAlpha = .10 * q(); g.fillStyle = '#3a2c1c'; g.fillRect(q() * W, H * (.75 + q() * .25), q() * 14, H * .25 * q()); }
    g.globalAlpha = 1;
  }, o);

  // ── Ánh sáng theo buổi và thời tiết ──
  const V3 = (a, b, c) => new T.Vector3(a, b, c).normalize();
  /** Dải đèn hiên của cảnh đang vẽ; cảnh không có hiên thì tắt. Nhiều cảnh dùng chung chất liệu nên mỗi khung hình đặt lại. */
  S3.denHien = (v) => { chung.uNgoai.value.w = 0; if (v) chung.uDen.value.copy(v); else chung.uDen.value.w = 0; };
  /** Toà nhà buổi tối: trong nhà sáng đèn, ngoài nhà là đêm. Gọi mỗi khung, sau denHien. */
  S3.demNgoai = (x, xa, z, luc) => chung.uNgoai.value.set(x, xa, z, luc);
  S3.sang = function (c) {
    S3.denHien(null);
    const b = c ? c.buoi : 'sang', xam = !!c && /mua|phun/.test(c.troi), may = !!c && c.troi === 'may';
    const A = {
      sang: { dinh: '#3f7fc4', chan: '#cfe2ee', huong: V3(-.62, .62, .60), nang: '#ffe2b8', luc: 3.9, troi: '#bcd8f2', dat: '#8b7a5c', moi: .78, suong: '#cbdde6', phoi: 1.0, mayS: '#ffffff', mayT: '#a9b9c8', phu: .50 },
      trua: { dinh: '#2f74c4', chan: '#c2def0', huong: V3(-.20, .93, .42), nang: '#fff3dc', luc: 4.0, troi: '#c4def5', dat: '#968769', moi: .80, suong: '#cfe2ec', phoi: .97, mayS: '#ffffff', mayT: '#b2c1cf', phu: .46 },
      chieu: { dinh: '#6f86b4', chan: '#f7cf9a', huong: V3(.58, .50, .64), nang: '#ffb870', luc: 4.6, troi: '#c9c4d6', dat: '#8f7355', moi: .72, suong: '#e6cfb0', phoi: 1.02, mayS: '#ffe6c4', mayT: '#b48f86', phu: .54 },
      toi: { dinh: '#14275a', chan: '#4d639c', huong: V3(-.45, .70, .55), nang: '#b3c9ff', luc: 1.9, troi: '#6d88c4', dat: '#5a463c', moi: 1, suong: '#2b3c66', phoi: 1.32, mayS: '#4a5c8c', mayT: '#1c2a50', phu: .42, dem: true },
    }[b];
    const r = Object.assign({}, A);
    if (xam || may) {
      const k = xam ? 1 : .6, d = r.dem;
      r.dinh = d ? '#0b1220' : xam ? '#8997a2' : '#8fa6ba'; r.chan = d ? '#1a2434' : xam ? '#bcc6ca' : '#cfd9de'; r.suong = d ? '#141c2c' : xam ? '#b3bec2' : '#c8d3d8';
      r.luc *= 1 - .84 * k; r.nang = d ? r.nang : '#eef0ee'; r.moi *= d ? 1 : 1 + .75 * k; r.phu = xam ? .98 : .80; r.mayS = d ? '#232d40' : '#e3e8ea'; r.mayT = d ? '#0d1422' : '#98a4ab';
      r.phoi *= d ? 1 : 1.04;
    }
    r.canh = c || { buoi: 'sang', troi: 'nang' }; r.xam = xam; r.mu = xam ? .020 : c && c.troi === 'phun' ? .03 : .0085;
    if (c && c.troi === 'phun') r.mu = .030;
    return r;
  };

  /** Bầu trời: mây nhiều lớp, quầng nắng, sao ban đêm; vẽ một lần ra ảnh toàn cảnh rồi dùng làm nền và ánh sáng môi trường. */
  S3.troi = function (ren, L, chiNen) {
    const rt = new T.WebGLRenderTarget(2048, 1024, { type: T.HalfFloatType, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    const C = (x) => new T.Color(x), A = S3.anhTroi ? S3.anhTroi(L) : null; chung.uHuongS.value.copy(L.huong); chung.uNangS.value.set(L.nang).multiplyScalar(L.xam || L.dem ? 0 : L.canh.buoi === 'chieu' ? .30 : .10);
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { dinh: { value: C(L.dinh) }, chan: { value: C(L.chan) }, nang: { value: C(L.nang) }, h: { value: L.huong }, mS: { value: C(L.mayS) }, mT: { value: C(L.mayT) }, phu: { value: L.phu }, dem: { value: L.dem ? 1 : 0 }, quang: { value: L.phu > .7 ? .12 : 1 }, coA: { value: A ? 1 : 0 }, tA: { value: A ? A.t : null }, nhan: { value: A ? A.nhan : new T.Vector3() }, lech: { value: A ? A.lech : 0 }, sg: { value: C(L.suong) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: (A ? '#define TROI_ANH\n' : L.dem ? '#define TROI_DEM\n' : '') + /* có ảnh trời thì mây vẽ bị đè hết: bỏ luôn, khỏi dịch hơn 1 giây */ `varying vec2 vUv; uniform vec3 dinh,chan,nang,h,mS,mT; uniform float phu,dem,quang,coA,lech; uniform sampler2D tA; uniform vec3 nhan,sg;
        float ha(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float no(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z); }
        float fb(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*no(p); p=p*2.04+vec3(3.1,1.7,5.3); a*=.5; } return s; }
        float may(vec3 d){ vec2 q=d.xz/(d.y+.16); float a=fb(vec3(q*1.15,2.)); return a+.30*fb(vec3(q*3.4+a*1.6,7.))-.15; }
        void main(){
          float ph=(vUv.x-.5)*6.2831853, th=(vUv.y-.5)*3.1415927; vec3 d=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph));
          float y=max(d.y,0.); vec3 c=mix(chan,dinh,1.-exp(-y*3.2)); float s=max(dot(d,h),0.);
          c+=nang*(pow(s,7.)*.20+pow(s,60.)*.45)*quang*(1.-dem*.8);
          if(dem>.5){ float st=step(.9986,ha(floor(d*210.))); c+=st*vec3(.75,.8,.9)*smoothstep(.05,.4,d.y)*(1.-smoothstep(.3,.6,phu-.1)); }
          #ifndef TROI_ANH
          #ifdef TROI_DEM /* mây đêm mờ: lấy một lượt nhiễu, khỏi tính mặt sáng mặt tối của mây; dịch nhanh hơn hẳn */
          if(d.y>0.){ vec2 q=d.xz/(d.y+.16); float m=fb(vec3(q*1.3,2.)), g=.62-phu*.30, k=smoothstep(g,g+.24,m)*smoothstep(.015,.16,d.y); c=mix(c,mix(mT,mS,smoothstep(g,g+.4,m)),k*.8); }
          #else
          if(d.y>0.){ float m=may(d), g=.80-phu*.55, k=smoothstep(g,g+.20,m); float b=smoothstep(g,g+.42,may(normalize(d+h*.07))); vec3 mc=mix(mS,mT,b*.85); mc+=nang*pow(s,5.)*.35*quang*(1.-b)*(1.-dem*.7);
            k*=smoothstep(.015,.16,d.y); c=mix(c,mc,k*.93); }
          #endif
          #endif
          if(dem>.5){ float tr=smoothstep(.99935,.9996,dot(d,normalize(vec3(.34,.36,-.86)))); c=mix(c,vec3(1.5,1.42,1.15),tr); c+=vec3(.20,.20,.17)*pow(max(dot(d,normalize(vec3(.34,.36,-.86))),0.),180.); }
          if(coA>.5&&d.y>=0.){ vec3 a=pow(texture2D(tA,vec2(vUv.x+lech,clamp((vUv.y-.5)*2.,.002,.998))).rgb,vec3(2.2)); a=a/max(vec3(1.)-a,vec3(.03)); c=mix(a*nhan,mix(chan,sg,.3),smoothstep(.10,.0,d.y)*.7); c+=nang*(pow(s,9.)*.10+pow(s,90.)*.5)*quang; }
          if(d.y<0.) c=mix(chan,chan*.42,smoothstep(0.,-.25,d.y));
          gl_FragColor=vec4(c,1.); }` });
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q);
    const cu = ren.getRenderTarget(), tm = ren.toneMapping; ren.toneMapping = T.NoToneMapping || 0; ren.setRenderTarget(rt); ren.render(sc, cam); ren.setRenderTarget(cu);
    rt.texture.mapping = T.EquirectangularReflectionMapping;
    let env = null; if (!chiNen) { const pm = new T.PMREMGenerator(ren); env = pm.fromEquirectangular(rt.texture); pm.dispose(); } ren.toneMapping = tm; m.dispose(); q.geometry.dispose();
    return { nen: rt.texture, env: env && env.texture, bo: () => { rt.dispose(); if (env) env.dispose(); } };
  };
})(window);
