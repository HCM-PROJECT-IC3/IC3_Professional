/* ============================================================
   js/arena/san3d/s3-dau.js — phần đầu và chất liệu của nhân vật 3D: hộp sọ, khuôn mặt, nét mặt vẽ bằng shader (mắt, mày, mũi, miệng cử động được), tóc từng lọn, da / tóc / vải.
   Nạp SAU s3-nen.js, TRƯỚC s3-nguoi.js (js/arena/arena-san.js tự thêm khi cần phần 'nguoi'). 0 mạng, 0 Firebase.
     S3.Dau.mat(da)            hình đầu theo hướng nhìn            S3.Dau.veMat(da, o)     tranh da mặt: má hồng, môi, lông mày
     S3.Dau.doiMat(da, o)      { goc, chop(k), net, liec, bo } nét mặt    S3.Dau.toc(g, L, o)     dựng tóc vào lưới người, trả về chỗ treo lò xo tóc
     S3.Dau.vlNguoi, vlMat     vật liệu; thuộc tính đỉnh chat: 0 vải, 1 da, 2 tóc
   Tỉ lệ mặt, cách vẽ mắt từ đường cong, vệt sáng tóc, tóc lò xo: theo phương pháp của anime-pilot (MIT, (c) 2026 Andrew DiZenzo,
   github.com/andrewtdiz/anime-pilot), viết lại cho bộ dựng người này.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const PI = Math.PI, DY = 1.162, rad = PI / 180; // DY: độ cao tâm đầu
  const em = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* Đọc mã màu "#rrggbb" một lần rồi nhớ: dựng một người gọi hàng nghìn lần với vài chục màu (đo 29/12/2026: 0,8 giây trên máy chậm) */
  const khoMau = new Map(), _tron = new T.Color();
  const docMau = (s) => { if (typeof s !== 'string') return new T.Color(s); let c = khoMau.get(s); if (!c) { if (khoMau.size > 4000) khoMau.clear(); khoMau.set(s, c = new T.Color(s)); } return c; }; /* màu trả về dùng chung: chỉ đọc, không sửa */
  const tronMau = (a, b, t) => '#' + _tron.copy(docMau(a)).lerp(docMau(b), Math.max(0, Math.min(1, t))).getHexString();
  const gs = (x, y, x0, y0, sx, sy) => Math.exp(-(((x - x0) / sx) ** 2) - (((y - y0) / sy) ** 2));
  const huong = (az, pol) => [Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)];
  const MX = .0335, MY = -.004, HAM = .235, HMU = 2.2, CAM = .106, RM = .0775; // HAM, HMU, CAM: độ thon má, cằm học sinh (26/12, lần 2: mặt người thật, má bầu, cằm tròn nhỏ) // mắt: lệch ngang, độ cao so với tâm đầu, bán kính

  // ── Hộp sọ: trán tròn, má phính, cằm nhỏ, mũi tẹt nhẹ, hốc mắt ôm lấy nhãn cầu ──
  /* Bộ nét riêng của từng người (31/12/2026). Hình mặt: ham hàm bạnh / thon, cam cằm dài, nhon cằm nhọn, ma má bầu / hóp, go gò má. Mũi: song sống mũi cao, rong cánh mũi, hech chóp hếch, muiY cao thấp.
     Môi: moiT, moiD độ dày trên dưới. Mắt: cach hai mắt xa nhau (m), dai mắt dài, iris tròng to, mi 0 một mí .. 1 hai mí rõ, long mi dài. Mày: cong, gan (âm: hai mày gần nhau). Tai: taiTo, venh, thuy dái tai.
     net: nét cử động như NET của arena-ban-core.js (người lớn). tuoi 0..1: nếp nhăn, bọng mắt. rau: 1 ria, 2 ria và chòm cằm. chan: chân râu cạo. */
  const MAC = { ham: 0, cam: 0, nhon: 0, ma: 0, go: 0, song: 1, rong: 1, hech: 0, muiY: 0, moiT: 1, moiD: 1, cach: 0, dai: 1, to: 1, iris: 1, mi: .8, long: 1, cong: 1, gan: 0, taiTo: 1, venh: 1, thuy: 1, tuoi: 0, rau: 0, chan: 0 };
  const GUONG = (global.EduArenaBanCore || {}).GUONG || {}; /* bảng khuôn mặt: arena-ban-core.js, bản tranh dùng chung */
  /** Nét riêng = nét của kiểu tóc (hoặc của thầy cô) + chút xê dịch theo người (khoa: chuỗi bất kỳ, cùng người thì cùng chuỗi). */
  function guong(ten, khoa, ban) {
    const g = Object.assign({}, MAC, GUONG[ten]); if (!khoa) return g; let h = 2166136261; for (const c of String(khoa)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const q = S3.ngau((h >>> 0) % 99991 + 3), le = (b) => (q() * 2 - 1) * b; q(); q();
    /* bạn học: khung mặt mượn của một kiểu khác, nên cùng kiểu tóc vẫn hai khuôn mặt */
    if (ban) { const nam = ['dinh', 'ngan', 're', 'xoan', 'khoi'], bo = nam.includes(ten) || ten === 'kiem' ? nam : ['bob', 'bim', 'duoi', 'dai', 'kim']; let z = h ^ (h >>> 16); z = Math.imul(z, 0x45d9f3b); z = Math.imul(z ^ (z >>> 15), 0x2c1b3c6d); z ^= z >>> 14; g.goc = bo[(z >>> 0) % 5]; /* trộn kỹ để năm khung mặt chia đều */ const h2 = Object.assign({}, MAC, GUONG[g.goc]); for (const k in MAC) g[k] += (h2[k] - g[k]) * .72; }
    [['ham', .75], ['cam', .55], ['nhon', .6], ['ma', .8], ['go', .6], ['song', .35], ['rong', .24], ['hech', .6], ['muiY', .0012], ['moiT', .35], ['moiD', .35], ['cach', .0009], ['to', .075], ['iris', .03], ['mi', .35], ['long', .2], ['cong', .25], ['gan', .8], ['taiTo', .08], ['venh', .4], ['thuy', .25]].forEach(([k, b]) => { g[k] += le(b); });
    g.mi = Math.max(0, Math.min(1.25, g.mi)); g.cam = Math.max(-.6, g.cam); g.lat = q() < .5; g.xe = le(1); g.trong = Math.floor(q() * 4); return g;
  }
  function matDau(x, y, z, lon, G) {
    G = G || MAC; const d = Math.max(0, -y), ham = lon ? 1 - .27 * Math.pow(d, 2.1) : 1 - HAM * Math.pow(d, HMU) + .045 * Math.sin(Math.min(1, d * 1.25) * PI); /* học sinh (26/12/2026): mặt anime thon, cằm nhọn V-line */
    let X = (lon ? .0815 : RM * (y > 0 ? 1 + .085 * Math.sin(y * PI) : 1)) * x * ham, Y = (y > 0 ? .112 : lon ? .114 : CAM) * y, Z = .093 * (lon || z < 0 ? z : Math.pow(z, .80)) * (z < 0 ? 1.05 : 1 - .10 * d * d); const dH = z > -.3 ? em(-.3, .2, z) : 0; if (d > 0 && dH) { X *= 1 + dH * (.125 * G.ham * Math.exp(-(((d - .70) / .24) ** 2)) + .080 * G.ma * Math.exp(-(((d - .48) / .20) ** 2)) + .040 * G.go * Math.exp(-(((d - .26) / .14) ** 2)) - .15 * G.nhon * em(.70, 1, d)); Y *= 1 + .125 * G.cam * em(.35, 1, d); } const yC = .085 * .125 * G.cam, muiY = G.muiY, sr = G.rong; /* học sinh: mặt trước gần phẳng ngang hai mắt, quặt nhanh ở thái dương: quay nghiêng mắt bên kia không bị bẹp */
    if (z > 0) {
      const f = em(.12, .6, z);
      if (lon) Z += f * ((.0135 + .0020 * (G.song - 1)) * gs(X, Y, 0, -.030 + muiY + .0012 * G.hech, .0080 * (.5 + .5 * sr), .0085) + .0036 * sr * (gs(X, Y, .0088 * sr, -.0335 + muiY, .0048, .0048) + gs(X, Y, -.0088 * sr, -.0335 + muiY, .0048, .0048)) + .0080 * G.song * gs(X, Y, 0, -.012, .0066, .020) /* mũi, cánh mũi, sống mũi */
        - .0046 * (gs(X, Y, MX, MY, .0172, .0150) + gs(X, Y, -MX, MY, .0172, .0150)) + .0030 * (gs(X, Y, .034, .026, .020, .008) + gs(X, Y, -.034, .026, .020, .008)) /* hốc mắt, gờ mày */
        + .0012 * (gs(X, Y, .043, -.036, .018, .016) + gs(X, Y, -.043, -.036, .018, .016)) + .62 * (.0042 * G.moiT * gs(X, Y, 0, -.0548, .014, .0040) + .0044 * G.moiD * gs(X, Y, 0, -.0632, .0115, .0042) - .0026 * gs(X, Y, 0, -.0590, .020, .0017)) + .0022 * G.go * (gs(X, Y, .050, -.026, .014, .010) + gs(X, Y, -.050, -.026, .014, .010)) + .0026 * G.ma * (gs(X, Y, .040, -.050, .018, .016) + gs(X, Y, -.040, -.050, .018, .016))
        - .0022 * gs(X, Y, 0, -.071, .016, .005) + .0072 * gs(X, Y, 0, -.085 - yC, .017, .012));
      else Z += f * ((.0142 + .0024 * (G.song - 1)) * gs(X, Y, 0, -.0446 + muiY + .0014 * G.hech, .0076 * (.45 + .55 * sr), .0080) + .0046 * sr * (gs(X, Y, .0092 * sr, -.0478 + muiY, .0046, .0050) + gs(X, Y, -.0092 * sr, -.0478 + muiY, .0046, .0050)) + .0084 * G.song * gs(X, Y, 0, -.026, .0064, .019) - .0046 * (gs(X, Y, .0340, -.0180, .0165, .0125) + gs(X, Y, -.0340, -.0180, .0165, .0125)) + .0015 * (gs(X, Y, .038, .004, .020, .008) + gs(X, Y, -.038, .004, .020, .008)) /* mũi nhỏ hếch, sống mũi: chỉ thấy khi nhìn nghiêng */
        + (.0020 + .0024 * G.ma) * (gs(X, Y, .043, -.050, .018, .016) + gs(X, Y, -.043, -.050, .018, .016)) + .0018 * G.go * (gs(X, Y, .052, -.040, .013, .010) + gs(X, Y, -.052, -.040, .013, .010)) + .0030 * G.moiT * gs(X, Y, 0, -.0668, .0135, .0036) + .0034 * G.moiD * gs(X, Y, 0, -.0750, .0120, .0042) - .0018 * gs(X, Y, 0, -.0708, .017, .0015) - .0026 * gs(X, Y, 0, -.0825, .014, .0045) + .0058 * gs(X, Y, 0, -.0945 - yC, .015, .010)); /* má, môi, rãnh cằm, chóp cằm */
    }
    return [X, Y, Z];
  }

  /** Tranh da mặt (1 khung 512): sắc da đổi theo vùng, má, chóp mũi ửng hồng, môi, lông mày. Mắt vẽ riêng (tranhMat) trên mảnh dán. */
  function veMat(da, o) {
    const W = 512, c = S3.khungVe(W, W), g = c.getContext('2d'), q = S3.ngau(o.hat || 5);
    const toi = tronMau(da, '#a04a56', .34), hong = tronMau(da, o.lon ? '#d8543f' : '#ea6a72', .50), sang = tronMau(da, '#fff1de', .40);
    const px = (x) => W / 2 + x / .2 * W, py = (y) => W / 2 - y / .26 * W;
    g.fillStyle = da; g.fillRect(0, 0, W, W);
    const vet = (x, y, rx, ry, m, a) => { g.save(); g.translate(px(x), py(y)); g.scale(rx / .2 * W, ry / .26 * W); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, m); r.addColorStop(.5, m + '80'); r.addColorStop(1, m + '00'); g.globalAlpha = a; g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    const Gm = o.G || MAC, Km = KIEU_MAT[(o.lon ? 'lon' : '') + (o.nu ? 'nu' : 'nam')], mY = Km.muy + Gm.muiY; Gm.tuoi = Math.max(0, Gm.tuoi);
    /* sắc da không phẳng lì: đốm đậm nhạt rất nhẹ */ for (let i = 0; i < 420; i++) { const x = (q() - .5) * .19, y = (q() - .5) * .24, r = .0012 + q() * .0042; vet(x, y, r, r * 1.2, q() < .55 ? hong : q() < .5 ? toi : sang, .05 + q() * .07); }
    [-1, 1].forEach((s) => { vet(s * .0095 * Gm.rong, mY + .010, .0048, .016, toi, .13 + .05 * Gm.song); vet(s * .0118 * Gm.rong, mY - .001, .0042, .0058, toi, .20); /* sườn mũi, cánh mũi */ vet(s * (Km.ex - .012), Km.ey + .015, .012, .007, toi, .14); vet(s * Km.ex, Km.ey - .0185, .017, .0050, toi, .12 + .26 * Gm.tuoi); /* hốc mắt, dưới mắt */ vet(s * .030, Km.my + .001, .005, .006, toi, .13); });
    vet(0, mY - .0085, .012 * Gm.rong, .0040, toi, .24); vet(0, (mY + Km.my) / 2 - .001, .0032, .0060, toi, .13); vet(0, Km.my - .0118, .013, .0036, toi, .20); vet(0, mY + .017, .0036, .018, sang, .22 * Gm.song); vet(0, mY + .003, .0050, .0045, sang, .22);
    if (Gm.chan) { g.save(); for (let i = 0; i < 2600; i++) { const x = (q() - .5) * .17, y = -.036 - q() * .085, h = Math.min(1, Math.max(0, (-y - .040 + Math.abs(x) * .22) / .022)); if (Math.abs(x) < .021 && y > Km.my - .012 && y < Km.my + .004) continue; if (Math.abs(x) > .030 && y > -.046) continue; g.globalAlpha = .30 * Gm.chan * h * (.4 + .6 * q()); g.fillStyle = tronMau(da, '#26303a', .75); g.fillRect(px(x), py(y), 1.5, 2.1); } g.restore(); } /* chân râu cạo */
    if (o.lon) {
      vet(0, .058, .058, .036, sang, .45); vet(0, -.012, .007, .024, sang, .35); vet(0, -.084, .020, .014, sang, .25);
      [-1, 1].forEach((s) => { vet(s * .050, -.036, .030, .022, hong, .26); vet(s * .078, -.02, .018, .07, toi, .20); vet(s * .024, -.057, .006, .008, toi, .16); });
      vet(0, -.041, .014, .005, toi, .26); vet(0, -.072, .016, .004, toi, .20); vet(0, -.104, .05, .014, toi, .34);
    } else { /* học sinh: da phẳng sạch, má hồng thấp dưới mắt, chóp mũi ửng */
      vet(0, .02, .07, .05, sang, .30); vet(0, -.092, .022, .014, sang, .22);
      [-1, 1].forEach((s) => { vet(s * .052, -.0500, .024, .0130, hong, Math.min(1, (o.nu ? .46 : .34) * (o.net ? o.net.ma : 1))); vet(s * .078, -.03, .014, .07, toi, .08); });
      vet(0, -.047, .008, .006, hong, .30); [-1, 1].forEach((s) => vet(s * .084, -.030, .010, .020, hong, .30)); /* vành tai, mang tai ửng hồng */ vet(0, -.108, .05, .010, toi, .10);
      /* bóng mái tóc đổ xuống trán: mép gọn, màu da ấm hơn chứ không xám */
      if (o.mai) { g.save(); g.globalAlpha = .10; g.fillStyle = tronMau(da, '#c8654e', .40); g.beginPath(); g.moveTo(px(-.1), py(.13)); g.lineTo(px(-.1), py(o.mai)); for (let i = 0; i <= 12; i++) { const x = -.078 + i * .013; g.quadraticCurveTo(px(x - .0065), py(o.mai - .007 + .003 * Math.sin(i * 2.1)), px(x), py(o.mai + .003 * Math.sin(i * 1.7))); } g.lineTo(px(.1), py(.13)); g.closePath(); g.fill(); g.restore(); }
    }
    g.globalAlpha = 1; g.lineCap = 'round';
    if (Gm.tuoi > .3) { g.globalAlpha = .46 * Gm.tuoi; g.strokeStyle = toi; g.lineWidth = 2.6; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(px(s * .018), py(-.034)); g.quadraticCurveTo(px(s * .034), py(-.050), px(s * .031), py(-.068)); g.stroke(); [0, 1, 2].forEach((k) => { g.beginPath(); g.moveTo(px(s * .058), py(MY + .006 - k * .005)); g.lineTo(px(s * .067), py(MY + .012 - k * .010)); g.stroke(); }); }); [.058, .068].forEach((y) => { g.beginPath(); g.moveTo(px(-.036), py(y)); g.quadraticCurveTo(px(0), py(y + .004), px(.036), py(y)); g.stroke(); }); g.globalAlpha = 1; }
    g.globalAlpha = 1;
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  // ── Nét mặt (28/12/2026): mắt, mày, mũi, miệng, nét riêng (tàn nhang, răng khểnh...) vẽ từ đường cong ngay trong shader trên một mảnh da mỏng phủ mặt trước.
  //    Luôn nét khi lại gần; mí khép dần, tròng liếc, miệng cười / nói được, đốm sáng trong mắt trượt theo góc nhìn. 1 lượt vẽ mỗi người như trước.
  const KIEU_MAT = { /* ex ey tâm tròng; co: 1 đơn vị nét vẽ dài bao nhiêu; cao: độ mở mắt; mi: bản mi trên; canh: đuôi mi; may: bản mày, độ cao mày; my mw: miệng cao, nửa rộng; muy: chóp mũi */
    nu: { ex: .0372, ey: -.0235, co: .00156, cao: 1.50, mi: 1.02, canh: 1.0, may: .85, mayY: 1.6, my: -.0745, mw: .0112, muy: -.0500 },
    nam: { ex: .0370, ey: -.0230, co: .00152, cao: 1.44, mi: .90, canh: .60, may: 1.35, mayY: -.4, my: -.0745, mw: .0124, muy: -.0496 },
    lonnu: { ex: .0350, ey: -.0085, co: .00104, cao: 1.02, mi: .66, canh: .8, may: 1.5, mayY: 1.5, my: -.0590, mw: .0150, muy: -.0335 },
    lonnam: { ex: .0350, ey: -.0085, co: .00100, cao: .92, mi: .50, canh: .1, may: 2.7, mayY: .5, my: -.0590, mw: .0160, muy: -.0335 },
  };
  /* màu tròng: dưới mí, giữa, đáy hứng sáng. Nâu là chính, mỗi bạn hơi khác nhau */
  const TRONG = [['#1f110b', '#4a2918', '#8a5530'], ['#160d0a', '#371f15', '#6b4229'], ['#22150c', '#523318', '#8f6533'], ['#120d0c', '#2c1e1a', '#5c4234'], ['#16304a', '#36719f', '#9ccbe0'], ['#173634', '#35807a', '#a3d3c4']]; /* hai màu cuối: xanh dương, xanh ngọc cho kiểu tóc và bộ đồ phố */
  const NET_MAT = `
    uniform vec4 uNet, uKa, uKb, uKc, uRa, uRb, uRc, uRd, uRe; uniform vec3 uLiec, uT1, uT2, uT3, uMoi, uMay; varying vec2 vM; varying vec3 vNh;
    float px1; float phu(float d){ return clamp(.5-d/px1,0.,1.); }
    float bd(vec2 p, vec2 c){ float k=length(p/c); return k<.01?-min(c.x,c.y):k*(k-1.)/length(p/(c*c)); }
    void de(inout vec4 o, vec3 c, float a){ float r=a+o.a*(1.-a); o.rgb=r>0.?(c*a+o.rgb*o.a*(1.-a))/r:c; o.a=r; }
    float nh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float ns(float x, float s){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(nh(vec2(i,s)),nh(vec2(i+1.,s)),f); }
    float nv(float x, float m, float s){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(nh(vec2(mod(i,m),s)),nh(vec2(mod(i+1.,m),s)),f); } /* nhiễu quấn vòng, cho vân tròng mắt */
    /* uRc: mí, dài mi, -, mày cong. uRd: rộng mũi, môi trên, môi dưới. uRe: mày gần/xa, tuổi, râu */
    /* uNet: nhắm, mắt cười, vui, há miệng. p: đơn vị nét vẽ, gốc ở giữa tròng, x về phía khoé ngoài */
    void veMat(inout vec4 o, vec2 p, float ben, vec2 ng){
      float nham=uNet.x, xx=p.x*p.x, cao=uKa.w, lon=uKc.w, xa=smoothstep(.35,.80,-ben*ng.x), soft=max(.35,.7*px1);
      float t=(p.x+14.8)/34.5, k=clamp(t,0.,1.), khoe=mix(-1.7,2.3+1.8*uRa.x,t), duongN=mix(-7.2+.018*xx, 1.2-.026*xx, uNet.y);
      float tren=mix(khoe+15.6*cao*sqrt(k)*pow(1.-k,.66), duongN, nham), duoi=mix(khoe-(15.6*cao-3.4*uNet.z*smoothstep(-.1,.9,k))*sqrt(k*(1.-k)), duongN, nham);
      float ho=max(max(p.y-tren,duoi-p.y),max(-14.8-p.x,p.x-19.7)), mo=phu(ho)*smoothstep(1.,.86,nham);
      if(mo>0.){
        float vanh=1.6*cao-.0095*xx-12.*nham;
        vec3 c=mix(vec3(.955,.945,.940),vec3(.74,.70,.72),smoothstep(-2.6,3.0,p.y-vanh)); c=mix(c,vec3(.86,.66,.62),.30*smoothstep(11.,19.5,p.x)+.22*smoothstep(-6.,-12.,p.x)); c=mix(c,vec3(.83,.50,.47),.85*smoothstep(-11.2,-13.0,p.x)); c+=vec3(.10)*phu(abs(p.y-duoi-1.1)-.45); /* khoé trong hồng, hai góc ửng, viền ướt mí dưới */ /* lòng trắng, bóng mí đổ xuống */
        vec2 s=vec2((p.x-1.9)*ben,p.y)-uLiec.xy, /* tròng đặt giữa kẽ mắt: hai mắt nhìn thẳng, không chụm vào mũi */ sau=s-ng*vec2(1.1,.9), mat=(sau*=1.32)-ng*vec2(3.2,2.4); /* tròng nằm sau giác mạc nên trôi theo người xem, đốm sáng trôi ngược lại */
        vec2 co=vec2(10.2,10.4)*uKb.w; float vien=bd(sau-vec2(0.,.3),co), trong_=phu(vien), sx=sau.x*sau.x;
        vec3 i=mix(uT2*.86,uT1,smoothstep(0.,8.,sau.y)); i=mix(i,uT2*1.10,smoothstep(-soft-.6,soft+.6,.1-.018*sx-sau.y)); i=mix(i,uT3,smoothstep(-soft-.8,soft+.8,-4.0-.010*sx-sau.y));
        i=mix(i,mix(uT3,vec3(1.,.93,.80),.25),.30*smoothstep(soft+.5,-soft-.5,max(abs(sau.x+ng.x*2.4)-3.2-.45*(-7.4-sau.y),sau.y+7.4)));
        { /* vân tròng toả từ con ngươi, hai lớp dày mảnh */ float g0=atan(sau.y,sau.x)/6.28318+.5, rr=length(sau/co), ro=smoothstep(1.1,.35,px1); float v1=nv(g0*46.+rr*1.2,46.,1.), v2=nv(g0*96.-rr*.8,96.,7.); i*=mix(1.,.58+.62*v1+.26*v2,ro*smoothstep(.30,.50,rr)*smoothstep(1.02,.80,rr)); i=mix(i,uT3*.92,.42*ro*smoothstep(.16,.0,abs(rr-.44))*(.5+.8*v1)); }
          i+=(1.-lon)*uT3*.42*smoothstep(.55,1.,length(sau/co))*smoothstep(-1.5,-8.5,sau.y); /* đáy tròng hứng sáng hình trăng khuyết */ i=mix(i,uT1*.55,smoothstep(-2.2,-.5,vien)); i=mix(i,uT1*.34,smoothstep(soft,-soft,bd(sau+vec2(0.,.4),vec2(3.9,4.0)*uKb.w)));
        c=mix(c,i,trong_); c*=mix(vec3(1.),vec3(.66,.62,.68),smoothstep(4.2,0.,tren-p.y));
        float qua=ng.x*5.2+ng.y*3.1, l1=.5+.5*sin(qua+.6), l2=.5+.5*sin(qua*1.4+2.6);
        float sang=smoothstep(.45,-.45,bd(mat-vec2(-3.0,3.7),mix(vec2(2.45,2.25),vec2(1.9,1.7),lon)*uKb.w)); /* đốm sáng to: cùng một phía ở cả hai mắt như ánh cửa sổ */
        sang=max(sang,trong_*(.35+.65*l1*l1)*smoothstep(.4,-.4,length(sau-vec2(4.4,-4.9))-mix(1.75,1.15,lon))*.85); sang=max(sang,trong_*.35*l2*l2*smoothstep(.3,-.3,length(sau-vec2(-4.8,-4.4))-.95));
        de(o,mix(c,vec3(1.),sang),mo);
      }
      /* mí dưới: nét mảnh, rõ dưới tròng, nhạt về phía mũi */
      de(o,vec3(.47,.27,.22),phu(abs(p.y-duoi)-max(.34,.45*px1))*step(-13.5,p.x)*step(p.x,19.4)*mix(.18,.62,smoothstep(10.,4.,abs(p.x-2.)))*(1.-nham));
      /* nếp mí đôi */
      float nm=(p.x+14.)/32.; if(nm>0.&&nm<1.){ float cn=(3.4+2.6*uRc.x+1.5*sin(nm*3.14))*mix(1.,.55,nham), dn=p.y-(tren+cn); de(o,vec3(.50,.29,.23),phu(abs(dn)-max(.50*sin(nm*3.14),.3*px1))*(.10+.62*min(1.,uRc.x))*smoothstep(0.,.25,nm)*(1.-.9*nham)); de(o,vec3(.55,.33,.27),.20*smoothstep(3.6,0.,abs(dn+.6))*smoothstep(0.,.3,nm)*smoothstep(1.,.75,nm)); }
      if(uRe.y>.3){ float tb=(p.x+12.)/28.; if(tb>0.&&tb<1.) de(o,vec3(.50,.30,.25),.40*uRe.y*phu(abs(p.y-(duoi-3.6-1.2*sin(tb*3.14)))-.34*sin(tb*3.14))); } /* bọng mắt người có tuổi */
      /* mi trên: một mảng mực, dày dần ra ngoài rồi nhọn; đuôi mi và hai sợi hất */
      float het=mix(20.4,23.2-3.*xa,uKb.z), day=(2.0+1.1*uKb.z+.9*(1.-lon))*uKb.y*clamp((p.x+17.)/25.,0.,1.)*clamp((het-p.x)/7.,0.,1.)*mix(1.,.62,nham)+.25;
      float lx=max(0.,p.x-17.), mi=max(p.y-tren-day,tren-.35-p.y); mi=max(mi,max(-14.3-p.x,p.x-het)); mi=max(mi,-(p.y-(tren-.35)-.22*lx*uKb.z*(1.-nham)));
      vec2 e1=vec2(3.0,2.0), w1=p-vec2(13.6,tren+day*.55); float h1=clamp(dot(w1,e1)/dot(e1,e1),0.,1.), s1=length(w1-e1*h1)-.85*(1.-.85*h1);
      if(uKb.z>.6&&nham<.5) mi=min(mi,s1);
      { /* từng sợi mi, dài dần ra khoé ngoài */ float sh=mix(-.55,1.05,k), xs=p.x-(p.y-tren)*sh, o1=floor(xs/2.1), fx=(fract(xs/2.1)-.5+(nh(vec2(o1,3.))-.5)*.35)*2.1, hh=p.y-tren-day*.4, Lm=(1.1+2.1*k)*uRc.y*(.65+.6*nh(vec2(o1,9.))); if(hh>0.&&hh<Lm&&xs>-12.&&xs<20.) de(o,vec3(.10,.065,.06),phu(abs(fx)-.34*(1.-hh/Lm))*.62*(1.-nham)*smoothstep(1.4,.5,px1)); }
      de(o,mix(vec3(.115,.070,.068),vec3(.32,.15,.11),smoothstep(12.,23.,p.x)*.7),phu(mi));
      { /* mi dưới: hàng sợi rất mảnh ở nửa ngoài */ float xs=p.x+(p.y-duoi)*.7, o1=floor(xs/2.3), fx=(fract(xs/2.3)-.5)*2.3, hh=duoi-p.y, Lm=(1.0+1.3*k)*uRc.y; if(hh>.2&&hh<Lm&&p.x>2.&&p.x<17.) de(o,vec3(.20,.12,.10),phu(abs(fx)-.26*(1.-hh/Lm))*.55*(1.-nham)*smoothstep(1.,.4,px1)); }
      if(uKb.z>9.){ vec2 a=vec2(10.4,khoe-24.4*cao*.44), w=p-a, e=vec2(1.3,-1.8); float h=clamp(dot(w,e)/dot(e,e),0.,1.); float m2=length(w-e*h)-.55*(1.-.7*h); w=p-(a+vec2(3.2,1.9)); h=clamp(dot(w,e)/dot(e,e),0.,1.); m2=min(m2,length(w-e*h)-.5*(1.-.7*h)); de(o,vec3(.2,.11,.10),phu(m2)*(1.-nham)*.85*(1.-xa)); }
    }
    vec4 netMat(){
      vec4 o=vec4(0.); float ben=vM.x<0.?-1.:1.; vec2 ng=clamp(vNh.xy/max(.45,vNh.z),-1.2,1.2);
      vec2 p=vec2(abs(vM.x)-uKa.x,vM.y-uKa.y)/uKa.z; float pm=.5*(length(dFdx(vM))+length(dFdy(vM))); px1=max(pm/uKa.z,.001);
      if(abs(p.x)<30.&&p.y>-17.&&p.y<19.) veMat(o,p,ben,ng);
      { /* lông mày: thon hai đầu, nhướn theo nét mặt */ p.x-=uRe.x; float t=(p.x+17.5)/39., y=20.6+uLiec.z+uKc.y+3.4*uRc.w*sin(clamp(t*.92+.06,0.,1.)*3.1416)-1.6*t-1.2*uNet.x+1.5*uRb.x*(t-.45)+.9*uNet.z; float d=abs(p.y-y)-max(uKc.x*pow(clamp(sin(3.1416*pow(clamp(t,0.,1.),.62)),0.,1.),.55),.4*px1);
        d=max(d,max(-17.5-p.x,p.x-21.5)); /* sợi mày chếch ra ngoài, đầu mày thưa, bụng mày dày */ float gx=smoothstep(1.0,.35,px1), sm=ns((p.x-(p.y-y)*(1.6-1.1*t))*1.9,5.), sm2=ns((p.x-(p.y-y)*(1.2-.7*t))*4.1,8.); gx*=uKc.w; float me=phu(d-(sm-.5)*1.7*gx)*mix(1.,mix(.45,1.,smoothstep(.10,.62,sm*.65+sm2*.45))*(.55+.45*smoothstep(0.,.30,t)),gx); de(o,uMay,.86*me); de(o,uMay,.46*smoothstep(1.8,-1.,d)*(1.-gx*.3)); p.x+=uRe.x; }
      vec2 q=vec2(vM.x,vM.y)*1000.; px1=max(pm*1000.,.001); float mo2=smoothstep(1.25,.95,abs(ng.x));
      { /* lỗ mũi, khoé cánh mũi: tối mềm, theo bề rộng mũi từng người */ vec2 n0=q-vec2(3.2*clamp(ng.x,-.7,.7),uKb.x*1000.); float bm=n0.x<0.?-1.:1., an=smoothstep(.95,.30,bm*ng.x); vec2 n1=vec2(abs(n0.x),n0.y)-vec2(3.5*uRd.x,-3.0); n1.y-=.30*n1.x; de(o,vec3(.30,.13,.10),mix(.16,.62,uKc.w)*an*mo2*smoothstep(1.,.25,length(n1/vec2(2.0*(.6+.4*uRd.x),.95))));
        vec2 n2_=vec2(abs(n0.x),n0.y)-vec2(5.4*uRd.x,.2); float ar=abs(length(n2_*vec2(1.,.80))-3.0)-.32; ar=max(ar,-n2_.x-n2_.y*.2+.6); de(o,vec3(.52,.27,.21),mix(.05,.30,uKc.w)*an*mo2*phu(ar)*smoothstep(3.6,1.0,abs(n2_.y))); }
      { /* mũi: một vệt hồng mềm về phía khuất, nét ngắn dưới chóp */ vec2 n=q-vec2(4.2*clamp(ng.x,-.7,.7),uKb.x*1000.); de(o,uMoi*vec3(.93,.80,.76)+vec3(.05),.34*mo2*smoothstep(1.,.35,length((n-vec2(-.9,1.4))/vec2(2.3,3.6))));
        vec2 e=vec2(2.4,-.35), w=n-vec2(-1.3,-2.2); float h=clamp(dot(w,e)/dot(e,e),0.,1.); de(o,vec3(.50,.24,.19),.22*mo2*phu(length(w-e*h)-.44*(1.-.5*h))); de(o,vec3(1.,.97,.93),.55*mo2*smoothstep(1.,.35,length((n-vec2(1.0,1.9))/vec2(1.25,.95)))); }
      { /* miệng */ float vui=uNet.z, ha=uNet.w, w=uKc.z*1000.*(1.+.22*vui)*(1.-.18*ha*(1.-vui)), x=q.x/w, y0=q.y-uMy;
        float cong=(.8+5.0*vui)*pow(abs(x),1.85)*(1.+.28*uRa.y*x)+uRa.y*1.15*x*vui-1.7*vui-.30*(1.-vui)*exp(-x*x*22.), tr=cong+1.6*ha*(1.-x*x), du=cong-13.5*ha*pow(max(0.,1.-x*x),.60);
        if(abs(x)<1.6&&abs(y0)<16.){
          { /* môi có khối: môi trên hình cung, môi dưới dày hơn, vân môi dọc, vệt ướt */ float ax=clamp(abs(x),0.,1.), dam=mix(.74,1.,uMn)*mix(.55,1.,uKc.w)*mo2*smoothstep(1.03,.96,abs(x)), vm=.82+.30*ns(q.x*1.7,2.)*smoothstep(.8,.3,px1); float hT=2.35*uRd.y*(1.-pow(ax,2.0))*(1.-.34*exp(-x*x*34.)+.10*exp(-pow((ax-.22)*7.,2.)))*(1.-.25*vui), hD=3.0*uRd.z*pow(max(0.,1.-ax*ax),.75)*(1.-.18*vui);
            float mT=smoothstep(-.55,.35,(tr+hT)-y0)*smoothstep(-.3,.3,y0-tr), mD=smoothstep(-.70,.45,y0-(du-hD))*smoothstep(-.3,.3,du-y0); de(o,uMoi*.74*vm,dam*.86*mT); de(o,uMoi*vm*mix(1.02,.90,smoothstep(0.,-hD,y0-du)),dam*.78*mD); de(o,vec3(1.,.93,.90),.30*dam*mD*smoothstep(1.,.2,length(vec2((x+.12)/.34,(y0-du+hD*.42)/(.20*hD+.2))))); de(o,vec3(.48,.26,.21),.26*mo2*smoothstep(1.,.2,length(vec2(x/.55,(y0-du+hD+1.0)/1.3)))); }
          if(ha>.02){ float tg=max(max(y0-tr,du-y0),abs(q.x)-w); vec3 c=vec3(.40,.12,.13); c=mix(c,vec3(.90,.52,.49),smoothstep(.5,-.5,length(vec2(x/.62,(y0-du)/(3.6*ha+.01)))-1.)); float rg=3.7*min(1.,ha*1.7)*(1.-.35*x*x)+(uRa.z>.5&&uRa.z<1.5?1.5*smoothstep(.17,.0,abs(x-.46)):0.); c=mix(c,vec3(1.,.985,.96),smoothstep(-.3,.3,y0-(tr-rg-.3*x*x))*step(.10,ha)); if(uRa.z>1.5) c=mix(c,vec3(.62,.30,.28),phu(max(abs(q.x)-.32,tr-rg-y0))*step(.10,ha)); de(o,c,phu(tg)); }
          else if(uRa.z>.5&&uRa.z<1.5){ float rk=max(abs(x-.46)*w-1.25+(cong-y0)*.62,max(y0-cong,cong-2.1-y0)); de(o,vec3(1.,.985,.96),phu(rk)*mo2); } /* ngậm miệng vẫn ló răng khểnh */
          float net=abs(y0-tr)-max((.30+.26*smoothstep(.15,.85,abs(x)))*smoothstep(1.08,.80,abs(x)),.40*px1); net=max(net,abs(q.x)-w*1.03); de(o,vec3(.34,.13,.11),phu(net)*mix(.62,1.,smoothstep(.1,.7,abs(x)+ha))*.92);
          if(ha>.05) de(o,vec3(.45,.17,.15),.7*phu(max(abs(y0-du)-.4,abs(q.x)-w*.93)));
          { float kx=(abs(x)-1.05)*w, ky=y0-(cong+.2); float tick=max(abs(length(vec2(kx+2.2,ky))-2.6)-.34,max(-kx,abs(ky)-1.7)); if(uRb.y<1.5||uRb.y>2.5) de(o,vec3(.62,.30,.24),.16*vui*mo2*phu(tick)); } /* nếp khoé miệng khi cười */
          if(uRb.y>1.5&&uRb.y<2.5){ float lx=abs(q.x)-w-3.6; float lm=max(abs(length(vec2(lx+2.4,y0-3.4))-2.4)-.40,max(-lx-.5,abs(y0-3.4)-1.3)); de(o,vec3(.70,.36,.29),.26*vui*mo2*phu(lm)); de(o,uMoi,.16*vui*mo2*smoothstep(1.,.2,length(vec2(lx-.4,y0-3.4)/3.2))); } /* lúm đồng tiền */
        }
      }
      if(uRe.z>.5){ /* ria, chòm râu cằm: từng sợi rẽ hai bên */ float w=uKc.z*1000., y0=q.y-uMy, ax=abs(q.x), sr=ns((ax-(y0-6.)*.9)*1.5,4.), sr2=ns((ax-(y0-6.)*.6)*3.3,6.), vi2=.35+.65*smoothstep(.15,.6,sr*.6+sr2*.5); float r1=abs(y0-(7.2-.016*ax*ax))-(2.9*(1.-pow(min(1.,ax/(w*1.22)),2.5))*smoothstep(-.4,1.6,ax)+.1); r1=max(r1,ax-w*1.22); de(o,uMay,.88*mo2*phu(r1-(sr-.5)*1.3)*vi2); if(uRe.z>1.5){ float r2=length(vec2(q.x/9.5,(y0+19.)/9.0))-1.; float sd=ns(q.x*1.6+.4*sin(y0*.4),11.); de(o,uMay,.86*mo2*smoothstep(.10,-.25,r2-(sd-.5)*.35)*(.45+.55*sd)); } }
      if(uRb.y>.5&&uRb.y<1.5){ /* tàn nhang: vài chấm nhỏ to không đều trên má và sống mũi */ float f=1e3; vec2 m2=vec2(abs(q.x),q.y); float le=q.x<0.?1.:0.;
        f=min(f,length(m2-vec2(27.5+le,-46.2))-.95); f=min(f,length(m2-vec2(33.2,-48.6-le*.8))-1.15); f=min(f,length(m2-vec2(38.6-le*1.4,-46.0))-.85); f=min(f,length(m2-vec2(30.4+le*2.,-51.4))-.75); f=min(f,length(m2-vec2(42.6,-49.8+le))-.8); f=min(f,length(q-vec2(-6.4,-38.6))-.7); f=min(f,length(q-vec2(7.2,-40.0))-.65);
        de(o,vec3(.62,.36,.24),.62*phu(f)); }
      if(uRb.y>2.5&&uRb.y<3.5) de(o,vec3(.24,.13,.11),.9*phu(length(q-vec2(46.5,-44.5))-1.05)); /* nốt ruồi dưới khoé mắt */
      if(uRb.y>3.5){ /* băng cá nhân dán chéo trên má */ vec2 bq=q-vec2(-46.,-51.); bq=vec2(.906*bq.x+.423*bq.y,-.423*bq.x+.906*bq.y); vec2 bd2=abs(bq)-vec2(7.4,2.5); float bn=length(max(bd2+1.6,0.))+min(max(bd2.x+1.6,bd2.y+1.6),0.)-1.6; de(o,vec3(.62,.40,.27),phu(bn-.45)); de(o,vec3(.96,.80,.62),phu(bn)); de(o,vec3(.99,.92,.82),phu(max(abs(bq.x)-2.6,abs(bq.y)-2.1))); vec2 lo2=vec2(abs(abs(bq.x)-4.9),abs(bq.y)-.9); de(o,vec3(.80,.58,.42),phu(length(lo2)-.38)); }
      return o;
    }`;
  /** Mảnh da mỏng phủ mặt trước, uốn theo mặt; uv mang thẳng toạ độ nhìn từ trước (đơn vị đầu) cho shader. */
  function manhMat(lon, G) {
    const p = [], u = [], c = [], ix = [], na = 52, np = 40;
    for (let j = 0; j <= np; j++) for (let i = 0; i <= na; i++) {
      const az = (i / na * 2 - 1) * 1.16, pol = 1.12 + j / np * 1.42, d = huong(az, pol), q = matDau(d[0], d[1], d[2], lon, G);
      p.push(q[0] + d[0] * .0007, q[1] + DY + d[1] * .0007, q[2] + .006 + d[2] * .0007); u.push(q[0], q[1]); c.push(1, 1, 1);
    }
    for (let j = 0; j < np; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; ix.push(a, b + 1, a + 1, a, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const srgb = (m) => { const n = parseInt(m.slice(1), 16); return new T.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
  function doiMat(da, o) {
    const K = KIEU_MAT[(o.lon ? 'lon' : '') + (o.nu ? 'nu' : 'nam')], G = o.G || MAC, tr = TRONG[o.trong || (G.trong === undefined ? (o.lon ? 1 : (o.hat || 0) % 4) : G.trong)], sup = o.sup || 0, lon = o.lon ? 1 : 0, V4 = T.Vector4, net = o.net || {};
    /* miệng nằm giữa mũi và cằm, cằm ngắn dài thì miệng xê theo */ const u = { uNet: { value: new V4(0, 0, .3, 0) }, uLiec: { value: new T.Vector3() }, uKa: { value: new V4(K.ex + G.cach, K.ey, K.co * (lon ? .92 : .835) * G.to, K.cao * .94 * (net.mo || 1)) }, uKb: { value: new V4(K.muy + G.muiY + .0006 * G.hech, K.mi, K.canh, (lon ? 1.02 : 1.46) * G.iris) }, uKc: { value: new V4(K.may * (net.may || 1), K.mayY + (lon ? 0 : .8), K.mw * (net.mieng || 1), lon) },
      uT1: { value: srgb(tr[0]) }, uT2: { value: srgb(tr[1]) }, uT3: { value: srgb(tr[2]) }, uMoi: { value: srgb(tronMau(da, o.lon ? (o.nu ? '#c8464e' : '#b04c46') : '#e2606a', o.nu ? .58 : .42)) }, uMay: { value: srgb(o.bac ? '#8d8880' : tronMau(o.mauToc && !o.lon ? tronMau('#2a1a15', o.mauToc, .55) : '#2a1a15', da, .08)) }, uMy: { value: (K.my - .085 * .125 * G.cam * .45) * 1000 }, uMn: { value: o.nu ? 1 : 0 },
      uRa: { value: new V4(net.xech || 0, net.lech || 0, net.rang === 'khenh' ? 1 : net.rang === 'thua' ? 2 : 0, 0) }, uRc: { value: new V4(G.mi, G.long * (o.nu ? 1 : .62), 0, G.cong) }, uRd: { value: new V4(G.rong, G.moiT, G.moiD, 0) }, uRe: { value: new V4(G.gan, G.tuoi, G.rau, 0) }, uRb: { value: new V4(net.mayN || 0, lon ? 0 : { tan: 1, lum: 2, ruoi: 3, bang: 4 }[net.dau] || 0, 0, 0) } };
    const vl = new T.MeshStandardMaterial({ roughness: .52, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    vl.onBeforeCompile = (s) => { DINH(s, '1.'); Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; varying vec3 vNh;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvM=uv; vNh=normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-vec3(0.,${DY.toFixed(3)},0.));`);
      s.fragmentShader = '#define MAT_MAT\n' + s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMy, uMn;' + NET_MAT).replace('#include <map_fragment>', 'vec4 netV=netMat(); netV.a*=step(.004,netV.a); diffuseColor=vec4(pow(max(netV.rgb,vec3(0.)),vec3(2.2)),netV.a);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.08;'); };
    vl.customProgramCacheKey = () => 's3net11';
    const goc = new T.Group(), mg = manhMat(!!o.lon, G), m = new T.Mesh(mg, vl); m.renderOrder = 2; m.receiveShadow = true; goc.add(m);
    return { goc, sup, chop: (k) => { u.uNet.value.x = Math.max(k, sup); }, net: u.uNet.value, liec: u.uLiec.value, bo: () => { vl.dispose(); mg.dispose(); } };
  }

  // ── Vật liệu: một lưới, ba chất. Da có ánh hồng ở ranh sáng tối, tóc có vòng sáng theo sợi, vải có nếp và lông tơ ở rìa ──
  const DINH = (s, chatCung) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${chatCung ? '' : 'attribute float chat;'} varying float vCh; varying vec3 vBd; varying vec2 vTo;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvTo=uv; vCh=${chatCung || 'chat'}; vBd=position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vCh; varying vec3 vBd; varying vec2 vTo;
      float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
      float nep(vec3 p){ float a=p.x*11.+p.z*8., w=n2(vec2(a,p.y*7.))*2.2; return n2(vec2(a*.9+w,p.y*21.+w*1.6))*.62+n2(vec2(a*2.1-w,p.y*39.+3.))*.24; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${chatCung ? 'const float laToc=0., laDa=1., laVai=0.;' /* lưới chỉ có da: nói thẳng cho card hình bỏ hẳn phần tóc, vải; không thì riêng chất liệu nét mặt dịch mất 3 tới 4 giây */ : 'float laToc=smoothstep(1.4,1.6,vCh), laDa=smoothstep(.4,.6,vCh)*(1.-laToc), laVai=1.-smoothstep(.4,.6,vCh);'}
      float goc0=atan(vBd.x,vBd.z), min0=laToc*(1.-smoothstep(.12,.55,fwidth(vBd.x*380.)+fwidth(vBd.z*380.))); float ganT=laToc*smoothstep(.85,.22,fwidth(vTo.x)), sT1=n2(vec2(vTo.x,vTo.y*2.3)), sT2=n2(vec2(vTo.x*2.7+9.,vTo.y*3.1)), soiT=mix(mix(.5,n2(vec2(goc0*34.,vBd.y*7.)),min0*.85),sT1*.62+sT2*.38,ganT);
      ${chatCung ? '' : `if(laToc>.5&&vTo.y>.7&&vTo.y<1.5){ float nx=n2(vec2(vTo.x*.62+31.,1.))*.85+.15-(vTo.y-.74)*3.3*smoothstep(1.1,.5,fwidth(vTo.x)); diffuseColor.a=clamp(nx/max(fwidth(nx),.02)+.5,0.,1.); if(diffuseColor.a<.25) discard; } /* ngọn lọn tưa ra từng sợi, không nhọn hoắt như bẹ nhựa */`}
      diffuseColor.rgb*=mix(1.,.84+.32*soiT,ganT); { vec3 tx=dFdx(-vViewPosition), ty=dFdy(-vViewPosition); float hx=soiT*.00035*ganT; vec2 dh=vec2(dFdx(hx),dFdy(hx)); vec3 r1=cross(ty,normal), r2=cross(normal,tx); float dt=dot(tx,r1); if(ganT>.01) normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2)*faceDirection); } /* tóc anime (26/12/2026): mảng trơn, bớt nhiễu sợi */
      if(laVai>.5&&vBd.y<1.06){ float na=vBd.x*27.+vBd.z*19., nw=n2(vec2(na*.6,vBd.y*5.))*1.7, nf=n2(vec2(na+nw,vBd.y*3.4+nw*.5)); float ne=smoothstep(.60,.70,nf)*(1.-smoothstep(.70,.95,nf)*.7); diffuseColor.rgb*=vec3(1.)-ne*vec3(.20,.16,.09)*(.55+1.1*dot(diffuseColor.rgb,vec3(.33))); } /* nếp gấp vẽ như phim hoạt hình: một mép gọn, một mép tan */
      { float cao=laVai*nep(vBd)*.0045+laDa*.00016*(n2(vBd.xy*1500.)+.6*n2(vBd.xy*640.+7.))*smoothstep(.9,.3,fwidth(vBd.x*1500.)+fwidth(vBd.y*1500.)); /* lỗ chân lông: chỉ hiện khi lại gần */ /* nếp vải nhẹ lại khi tô cel (26/12/2026), không loang */ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec2 dh=vec2(dFdx(cao),dFdy(cao)); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2); normal=normalize(abs(dt)*normal-gr*faceDirection); }`)
      .replace('#include <lights_fragment_begin>', S3.HAI_BONG)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,vCh>1.5?.50:.52,step(.5,vCh));')
      .replace('#include <opaque_fragment>', `{ float sang1=1.; vec3 V=normalize(vViewPosition); float nv=clamp(dot(normal,V),0.,1.), ven=pow(1.-nv,3.); vec3 xq=reflectedLight.indirectDiffuse;
      #if NUM_DIR_LIGHTS > 0
      { /* cel shading (26/12/2026, theo video mẫu người dùng gửi): ánh nắng chia hai mảng sáng / tối, ranh gọn; mảng tối có màu riêng
           (da ngả hồng cam, vải ngả lam tím, tóc ngả lam) thay vì xám đục. Bóng đổ vẫn giữ (đã nằm trong directDiffuse). */
        vec3 Lc0=directionalLights[0].color; float r0=dot(reflectedLight.directDiffuse,vec3(.33))/max(.0005,dot(diffuseColor.rgb*Lc0,vec3(.33)))*PI;
        float sang0=mix(smoothstep(-.02,.92,r0),smoothstep(-.20,.64,r0),laDa); /* 26/12/2026 (nhìn như người thật, dễ thương): sáng chuyển mềm như phim hoạt hình 3D, không chia mảng cel; da quấn sáng rộng như da thật xuyên sáng */ /* da: ngưỡng thấp, mép mềm → mặt sáng sạch, chỉ phía khuất mới tối (như mặt nhân vật hoạt hình) */ /* 2 bậc + một vệt sáng nhỏ ở chỗ hứng nắng thẳng */
        sang1=sang0;
        #ifdef MAT_MAT
        sang0=mix(.26,1.,sang0); /* mặt (26/12/2026): gần như luôn sáng như mặt nhân vật anime, chỉ tối nhẹ khi đứng trong bóng */
        #endif
        vec3 nhuom=laDa*vec3(1.06,.95,.96)+laVai*vec3(.93,.95,1.05)+laToc*vec3(.90,.93,1.07);
        vec3 toi0=xq*mix(nhuom,vec3(1.),sang0)*1.05, nang0=diffuseColor.rgb*Lc0*RECIPROCAL_PI*.92*sang0;
        outgoingLight=toi0+nang0+(reflectedLight.directSpecular*.55+reflectedLight.indirectSpecular*.6)*(1.-.86*laToc)+totalEmissiveRadiance; /* tóc: bỏ lớp bóng nhựa làm tóc loang nâu */
      }
      #endif
      { /* khối trên da: một nguồn sáng dịu chếch trên trái, để sống mũi, gò má, môi, cằm nổi lên kể cả khi đứng trong bóng */ float kh=dot(normal,normalize(vec3(-.52,.50,.70))); outgoingLight*=mix(vec3(1.),mix(vec3(.86,.755,.775),vec3(1.05,1.045,1.04),smoothstep(-.05,.80,kh)),laDa);
        outgoingLight*=mix(vec3(1.),mix(vec3(.80,.845,.935),vec3(1.),smoothstep(-.10,.72,kh)),laVai*.85); /* vải: mặt khuất ngả lam nhạt, áo trắng vẫn thấy khối */ }
      outgoingLight+=xq*ven*(laDa*vec3(.55,.40,.34)+laVai*.42+laToc*.22);
      { float sk=clamp(dot(xq,vec3(.33))*2.2,0.,1.); outgoingLight+=sk*pow(1.-nv,2.4)*(laDa*vec3(.26,.18,.15)+laVai*vec3(.15,.17,.21)+laToc*vec3(.012,.013,.018)); } /* viền sáng mềm quanh dáng người (26/12/2026): tách khỏi nền như ảnh hoạt hình 3D; theo sáng trời nên ban đêm dịu */
      #if NUM_DIR_LIGHTS > 0
        vec3 Ld=directionalLights[0].direction, Lc=directionalLights[0].color; float nl=dot(normal,Ld), co=smoothstep(.0,.10,dot(reflectedLight.directDiffuse,vec3(.33))/max(.001,dot(diffuseColor.rgb*Lc,vec3(.33))));
        outgoingLight+=laDa*diffuseColor.rgb*Lc*vec3(.058,.022,.026)*smoothstep(-.45,.10,nl)*(1.-smoothstep(.10,.75,nl));
        vec3 truc=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), t0=normalize(truc-normal*dot(truc,normal)+1e-4), H=normalize(Ld+V);
        float a1=dot(normalize(t0+normal*(soiT-.5)*.42),H), a2=dot(normalize(t0+normal*((soiT-.5)*.5-.18)),H);
        outgoingLight+=laToc*co*Lc*(diffuseColor.rgb*.55+vec3(.016,.013,.012))*(.25+1.1*soiT)*pow(max(0.,1.-a1*a1),46.)*smoothstep(-.1,.5,nl); outgoingLight+=laToc*co*Lc*diffuseColor.rgb*.40*soiT*pow(max(0.,1.-a2*a2),14.)*smoothstep(-.2,.5,nl)*.6; /* hai lớp bóng tóc: lớp trên trắng gọn, lớp dưới theo màu tóc */
        { /* vệt sáng tóc (28/12/2026): mảng nhạt vẽ quanh đầu, mép trên dưới tưa như đầu cọ, trượt nhẹ theo độ cao người xem */
          float ngang=n2(vec2(goc0*3.6+3.,1.)), tua=n2(vec2(goc0*22.,5.))*.020+n2(vec2(goc0*61.,9.))*.009, yb=vBd.y-(vCh>2.2?1.206:1.226)-.014*dot(truc,V)+.010*cos(goc0*2.);
          float dai=smoothstep(-.012-tua*.9,-.002-tua*.7,yb)*(1.-smoothstep(.000+tua*.8,.009+tua*.9,yb))*smoothstep(.16,.52,ngang); dai=max(dai,.45*smoothstep(-.031-tua*.6,-.026-tua*.6,yb)*(1.-smoothstep(-.023-tua*.5,-.018-tua*.5,yb))*smoothstep(.42,.62,ngang)); /* thêm một sợi sáng mảnh phía dưới */ outgoingLight+=laToc*(vCh>2.2?.45:.85)*dai*mix(1.,.35+.65*soiT,ganT)*(min(diffuseColor.rgb*2.2,vec3(.16))+vec3(.046,.042,.052))*(Lc*.22*(.35+.65*sang1)+clamp(dot(xq,vec3(.33))*8.,0.,.8)); }
      #endif
      }\n#include <opaque_fragment>`); };
  let mNg = null;
  function vlNguoi() { if (!mNg) { mNg = new T.MeshStandardMaterial({ alphaToCoverage: true, roughness: .84, vertexColors: true, side: T.DoubleSide }); mNg.onBeforeCompile = (s) => DINH(s); mNg.customProgramCacheKey = () => 's3nguoi12'; } return mNg; }
  function vlMat(map) { const m = new T.MeshStandardMaterial({ map, roughness: .52, vertexColors: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 }); /* mặt tự sáng nhẹ: cảnh đêm, góc khuất vẫn thấy rõ nét mặt, không tối sầm */ m.onBeforeCompile = (s) => { DINH(s, '1.'); s.fragmentShader = '#define MAT_MAT\n' + s.fragmentShader; }; m.customProgramCacheKey = () => 's3mat10'; return m; }

  // ══ TÓC (dựng lại 31/12/2026, nét anime / tiên hiệp) ══ lớp nền ôm sọ, rồi từng lọn bản rộng cong chữ S xếp chồng; đường đi mỗi lọn đặt bằng điểm điều khiển
  const MAI = { ngan: .010, bob: .008, bim: .010, dai: .010, duoi: .018, re: .030, dinh: .030, xoan: .034, kim: .012, khoi: .008, kiem: .020, tien: .022 }; /* mép bóng mái tóc trên trán */
  const NEN = { dinh: [55, 66, 124, .0080], ngan: [55, 68, 130, .0100], re: [54, 69, 130, .0100], xoan: [60, 70, 112, .0140], bob: [56, 88, 116, .0100], bim: [55, 80, 136, .0090], duoi: [53, 77, 136, .0090], dai: [55, 88, 114, .0100], kiem: [53, 76, 134, .0090], tien: [53, 80, 120, .0095] };
  /* màu ngọn: tóc đổi sắc nhẹ từ chân tới ngọn, mỗi kiểu một tông */
  const NGON = { dinh: '#4a4350', ngan: '#7a5236', re: '#9a6238', xoan: '#6e4632', bob: '#8e5046', bim: '#8a5a38', duoi: '#a8703e', dai: '#4c4668', kim: '#f3e6ee', khoi: '#9ccfd6', kiem: '#46506e', tien: '#6e4a62' };
  function toc(g, L, o) {
    const kim = L.toc === 'kim', khoi = L.toc === 'khoi', k = kim ? 'dai' : L.toc, q = S3.ngau((o.hat || 3) * 31 + 5), non = o.non, mau0 = o.mau, B = o.B, lon = o.lon, K0 = NEN[k] || NEN.ngan;
    g.loai = lon ? 2.4 : 2;
    const ngon = lon ? tronMau(mau0, '#8a5a44', .30) : NGON[L.toc] || mau0, sangT = tronMau(mau0, ngon, .16), toiT = tronMau(mau0, kim ? '#8a7488' : khoi ? '#28385e' : '#0b0710', kim || khoi ? .42 : .45);
    const mau = (v, l) => tronMau(tronMau(toiT, tronMau(mau0, sangT, l), em(-.05, .38, v)), ngon, (lon ? .5 : ['bob', 'dai', 'kim', 'khoi', 'tien', 'kiem', 'duoi', 'bim'].includes(k) ? .80 : .55) * em(.42, 1.05, v)); /* chân tóc sâu, thân lọn sáng, ngọn ngả màu */
    const nam = ['dinh', 'ngan', 're', 'khoi', 'kiem'].includes(k);
    const nhonT = !non && ['kiem', 'tien', 'duoi'].includes(k); /* chân tóc nhọn giữa trán */
    const bien = (az) => { const a = Math.abs(az), t1 = em(.55, 1.15, a), t2 = em(...(k === 'kiem' ? [1.42, 2.25] : nam ? [1.74, 2.05] : [1.20, 1.80]), a); let p = K0[0] - 11 * (1 - em(.25, 1.0, a)) + (K0[1] - K0[0]) * t1; p += (K0[2] - (nam ? 5 : 0) - p) * t2; if (nhonT) p += 5 * Math.exp(-((a / .13) ** 2)); return p * rad; }; /* tóc nam: chân tóc vòng ra sau tai */
    const lat = !lon && o.G && o.G.lat ? -1 : 1; /* rẽ ngôi, hướng mái: người bên trái, người bên phải */
    const bongT = non ? 0 : lon ? .5 : 1, bong = (az, pol) => bongT * (.0190 * Math.exp(-((pol / 1.0) ** 2)) + .0045 * Math.exp(-(((pol - 1.5) / .5) ** 2))); /* độ bồng: cao ở đỉnh, ôm lại ở thái dương */
    // điểm trên da đầu theo hướng (az, pol), nhô ra h
    const tren = (az, pol, h) => { const d = huong(az, pol), p = matDau(d[0], d[1], d[2] > 0 ? d[2] * .999 : d[2], false, lon ? null : o.G), h2 = h + bong(az, pol); if (lon) p[0] *= 1.0875; return [p[0] + d[0] * h2, p[1] + DY + d[1] * h2, p[2] + .006 + d[2] * h2]; };
    g.mat(96, 20, true, (u, v) => { let az = u * PI * 2; if (az > PI) az -= PI * 2; const pol = Math.max(.001, v * bien(az)); return tren(az, pol, (K0[3] * (non ? .42 : .8) + bong(az, pol) * -.25) * (1 - .80 * Math.pow(v, 4))); }, B.dau, () => tronMau(toiT, mau0, .45), { uv2: (u, v) => [Math.abs(u * 2 - 1) * 60, 2 + v * 4] });

    /** Một lọn: P(t) đường tâm, N(t) hướng ra ngoài. w nửa bề rộng, d độ dày. o2: goc (rộng ở gốc 0..1), nhon (số nhỏ: thon sớm), lech (ngọn quẹt sang bên), l (sắc độ), vong (độ khum). */
    const lonToc = (P, N, w, d, ww, o2) => { o2 = o2 || {}; const M = o2.M || 12, C = [], X = [], Y = [], l = o2.l === undefined ? q() : o2.l, g0 = o2.goc === undefined ? .45 : o2.goc, nh = o2.nhon || 2.3, lech = o2.lech || 0, vong = o2.vong === undefined ? .34 : o2.vong;
      for (let i = 0; i <= M; i++) { C.push(P(i / M)); const n = N(i / M), m = Math.hypot(n[0], n[1], n[2]) || 1; Y.push([n[0] / m, n[1] / m, n[2] / m]); }
      for (let i = 0; i <= M; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(M, i + 1)], t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), n = new T.Vector3(...Y[i]), x = t.clone().cross(n).normalize(); X.push(x); n.copy(x).cross(t).normalize(); Y[i] = [n.x, n.y, n.z]; }
      const be = (t) => (g0 + (1 - g0) * em(0, .34, t)) * (.012 + .988 * Math.pow(Math.max(0, 1 - Math.pow(t, nh)), .86));
      g.mat(8, M, true, (u, v) => { const i = Math.min(M, Math.round(v * M)), a = u * PI * 2, b = be(v) * (o2.rong ? o2.rong(v) : 1), c = Math.cos(a), s = c * w * b + lech * w * v * v * v, z = Math.sin(a), h = (z > 0 ? z * d : z * d * .35) * (.25 + .75 * b) - vong * c * c * w * b; return [C[i][0] + X[i].x * s + Y[i][0] * h, C[i][1] + X[i].y * s + Y[i][1] * h, C[i][2] + X[i].z * s + Y[i][2] * h]; }, ww,
        (u, v) => { const c = Math.abs(Math.cos(u * PI * 2)), duoiL = Math.sin(u * PI * 2) < -.1 ? .22 : 0; return tronMau(mau(v, l), toiT, Math.min(.8, .42 * (o2.ria || 1) * Math.pow(c, 4) * (1 - .55 * v) + duoiL)); }, { uv2: (u, v) => [l * 211 + Math.abs(u * 2 - 1) * Math.max(3, w * 520), v * .68] }); };
    /** Đường cong mềm qua các điểm. */
    const cong = (ds) => (t) => { const n = ds.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), x = f - i, a = ds[Math.max(0, i - 1)], b = ds[i], c = ds[i + 1], e = ds[Math.min(n, i + 2)]; return b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * x + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * x * x + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * x * x * x)); };
    /** Lọn nằm trên sọ, đi qua các điểm [az°, pol°, nhô ra]. */
    let soLe = 0; const cum = (ds, w, d, o2) => { const nang = o2 && o2.nhon >= 6 ? (soLe++ % 2) * .0034 : 0, D = cong(ds.map((p) => [lat * p[0] * rad, p[1] * rad, (p[2] + nang) * (non ? .35 : 1)])); lonToc((t) => { const e = D(t); return tren(e[0], Math.max(.01, e[1]), e[2]); }, (t) => { const e = D(t); return huong(e[0], Math.max(.01, e[1])); }, w, d, B.dau, o2); };
    /** Mái: các lọn toả từ đường ngôi [az, pol] tới từng ngọn [az, pol, w, cong ngọn, nhô ngọn]. */
    const mai = (ng, ds, cao) => ds.forEach(([a, p, w, cu, h], i) => { if (lon) p -= 13 * (1 - em(38, 62, Math.abs(a))); /* người lớn mắt cao hơn: mái ngắn lại */ const a0 = ng[0] + (a - ng[0]) * .16, p0 = ng[1] + (i % 3) * 3; cum([[a0, p0, .002], [a0 + (a - a0) * .42 - (cu || 0) * .5, p0 + (p - p0) * .36, (cao || .012) + (i % 2) * .002], [a0 + (a - a0) * .86 - (cu || 0) * .35, p0 + (p - p0) * .72, (cao || .012) + .003 - (i % 2) * .002], [a + (cu || 0), p, h === undefined ? .007 : h]], w, .0068, { nhon: 2.1, lech: (cu || 0) * .02, M: 17 }); });
    /** Tầng tóc bên và sau: n lọn từ pol p0 tới p1, ngọn vểnh ra h. */
    const tang = (n, a0, a1, p0, p1, w, h, xo, d) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (n > 1 ? i / (n - 1) : 0) + (q() - .5) * 6, sau = Math.max(0, -Math.cos(a * rad)), e = (typeof p1 === 'function' ? p1(a, sau) : p1) + (q() - .5) * 9, x = xo * (.6 + .8 * q()) * (Math.sin(a * rad) >= 0 ? 1 : -1), tr = p0 < 10 ? .0055 : 0; cum([[a - x * .7, p0, .001], [a - x * .1, p0 + (e - p0) * .38, .008 + tr], [a + x * .35, p0 + (e - p0) * .74, .0085 + tr], [a + x, e, h * (.6 + .7 * q()) + tr]], w * (.72 + .55 * q()), d || .0070); } };
    /** Lọn mai trước tai, buông theo má. */
    const maiTai = (a, p0, p1, w, h, cu) => [-1, 1].forEach((s) => cum([[s * (a - 22), p0, .004], [s * (a - 5), p0 + (p1 - p0) * .35, .011], [s * (a + 3), p0 + (p1 - p0) * .72, .009], [s * (a - (cu || 6)), p1 - (s > 0 ? 0 : 5), h]], w, .0058, { nhon: 1.9 }));

    /* chỗ treo lò xo: T bên trái, P bên phải, S sau lưng; mỗi nhánh 2 khớp [x, y, z, y khớp dưới]. cha: khớp nối vào đầu hay ngực */
    const treo = { cha: 'dau', diem: {} };
    /** Trọng số một lọn thả: cả lọn theo một nhánh lò xo (trái, phải hoặc lưng). */
    const wL = (y0, y1, y2, day) => (a) => { const n = Math.cos(a) < -.45 ? 'S' : Math.sin(a) > 0 ? 'T' : 'P', b1 = B['toc' + n + '1'], b2 = b1 + 1; return (x, y) => { const t = em(y0, y1, y) * day, t2 = em(y1, y2, y); return [[B.dau, 1 - t], [b1, t * (1 - t2)], [b2, t * t2]]; }; };
    /** Lọn dài: đi sát sọ từ xoáy (pol p0) tới ngang thái dương rồi buông xuống dai, lượn sóng cùng nhịp với lọn bên cạnh nên cả suối tóc chảy một dòng. */
    const tha = (a, dai, w, song, xoe, ww, o2) => { o2 = o2 || {}; const s = Math.sin(a), c = Math.cos(a), l = q(), pha = Math.abs(a) * 1.7 + (l - .5) * .8, p0 = o2.p0 === undefined ? 7 : o2.p0, p1 = 84, no2 = o2.no || .009, f = .0022 * (p1 - p0) / (.0022 * (p1 - p0) + dai), E = tren(a, p1 * rad, no2);
      lonToc((t) => { if (t < f) return tren(a, (p0 + (p1 - p0) * (t / f)) * rad, .002 + (no2 - .002) * em(0, .5, t / f)); const x = (t - f) / (1 - f), m = em(0, .5, x), lx = song * Math.sin(x * 5.6 + pha) * m, lz = song * .55 * Math.cos(x * 5.6 + pha) * m, R = xoe * x * x * .088 + .006 * Math.sin(Math.min(1, x * 3) * PI); return [E[0] + s * R + c * lx, E[1] - dai * x, E[2] + c * (R + lz) - s * lx]; }, (t) => (t < f ? huong(a, (p0 + (p1 - p0) * (t / f)) * rad) : [s, .05, c]), w, .0078, ww(a), Object.assign({ l, M: 19, goc: .22, nhon: 3.2 }, o2)); };
    /** Chải: lọn đi theo cung tròn trên sọ từ chân tóc A về chỗ buộc B ([az°, pol°]). */
    let lop = 0; const chai = (A, Bz, w, no2, o2) => { const a = new T.Vector3(...huong(lat * A[0] * rad, A[1] * rad)), b = new T.Vector3(...huong(lat * Bz[0] * rad, Bz[1] * rad)), gc = a.angleTo(b), sg = Math.sin(gc) || 1, nang = (lop++ % 2) * .0005, D = (t) => { const x = Math.min(.985, t), v = a.clone().multiplyScalar(Math.sin((1 - x) * gc) / sg).addScaledVector(b, Math.sin(x * gc) / sg).normalize(); return [Math.atan2(v.x, v.z), Math.acos(Math.max(-1, Math.min(1, v.y)))]; };
      lonToc((t) => { const e = D(t); return tren(e[0], Math.max(.01, e[1]), .001 + (no2 + nang) * em(0, .35, t)); }, (t) => { const e = D(t); return huong(e[0], Math.max(.01, e[1])); }, w, .0026, B.dau, Object.assign({ goc: .86, nhon: 12, vong: .07, ria: .5, M: 14, rong: (t) => Math.max(.24, Math.sin(Math.min(gc, (1 - t) * gc + .10))) }, o2)); }; /* càng về chỗ buộc lọn càng hẹp: các lọn nằm cạnh nhau, không chồng thành múi */
    const chan = (a) => bien((a > 180 ? a - 360 : a) * rad) / rad; /* chân tóc (độ) ở hướng a */
    /** Suối tóc: hai lớp lọn so le, dài ngắn khác nhau. */
    const suoi = (A0, n, dai, w, song, xoe, ww, bac, P0, o4) => { P0 = P0 || 6; for (let v = 0; v < 2; v++) for (let i = 0; i < n; i++) { const a = A0 + (i + v * .5) / (n - .5) * (PI * 2 - 2 * A0), sau = Math.max(0, -Math.cos(a)); tha(a, dai * (1 - (bac || .16) * (1 - sau)) * (v ? .86 : 1) * (.90 + .18 * q()), w * (.80 + .42 * q()), song, xoe + v * .05, ww, Object.assign({ p0: P0 + q() * (o4 ? 3 : 8), no: v ? .012 : .007 }, o4)); } };
    /** Đuôi tóc, bím: chùm lọn quanh một trục cong; phồng ở trên, thon dần rồi xoè ngọn. */
    const duoi = (x, y, z, dx, dz, dai, r, no, n, o3) => { o3 = o3 || {}; const b1 = B['toc' + n + '1'], y2 = y - dai * .45, len = o3.len || 0; treo.diem[n] = [x, y, z, y2]; const ww = (px, yy) => { const t = em(y + .004, y - .03, yy), t2 = em(y - dai * .25, y - dai * .75, yy); return [[B.dau, 1 - t], [b1, t * (1 - t2)], [b1 + 1, t * t2]]; };
      const tr = (t) => [x + dx * Math.sin(t * 1.7) + (o3.song || .010) * Math.sin(t * 5.2 + 1) * t, y - dai * t + len * Math.sin(Math.min(1, t * 2.6) * PI), z + dz * (Math.sin(Math.min(1.57, t * 4.2)) * .75 + .25 * Math.sin(t * 2.6))], R = (t) => r * (.30 + .95 * em(0, .24, t)) * (1 - .42 * t);
      for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2 + .3, dl = .74 + q() * .28, xo = .7 + q() * .5, kk = i % 3 ? .92 : .5; lonToc((t) => { const c = tr(t * dl), e = a + t * xo, k2 = R(t) * kk; return [c[0] + Math.sin(e) * k2, c[1], c[2] + Math.cos(e) * k2]; }, (t) => [Math.sin(a + t * xo), .1, Math.cos(a + t * xo)], r * .50, r * .24, ww, { M: 13, goc: .35, nhon: 2.0 }); }
      g.loai = 0; g.hinh(new T.TorusGeometry(r * .44, r * .20, 8, 18), S3.mt(x, y + .002, z, PI / 2 - (o3.nga === undefined ? .3 : o3.nga)), B.dau, no || '#b8322a'); g.loai = lon ? 2.4 : 2; };
    /** Dải lụa buộc tóc: hai dải mảnh bay theo đuôi tóc. */
    const lua = (x, y, z, dai, m, n) => { const b1 = B['toc' + n + '1'], ww = (px, yy) => { const t = em(y, y - .05, yy), t2 = em(y - dai * .3, y - dai * .8, yy); return [[B.dau, 1 - t], [b1, t * (1 - t2)], [b1 + 1, t * t2]]; }; g.loai = 0; [-1, 1].forEach((s) => { g.mat(3, 14, false, (u, v) => [x + s * (.012 + .040 * Math.sin(v * 1.9) + .010 * Math.sin(v * 7 + s)) + (u - .5) * .013 * (1 - .2 * v), y - dai * (v + .04 * s * v) + .018 * Math.sin(Math.min(1, v * 4) * PI), z - .030 - .024 * Math.sin(v * 2.4) + .008 * Math.sin(v * 8 + s * 2)], ww, (u, v) => (v > .95 ? tronMau(m, '#ffffff', .5) : m)); g.cau(x + s * .017, y + .008, z - .014, .018, .010, .008, B.dau, m, 8); }); g.cau(x, y + .004, z - .018, .008, .009, .007, B.dau, tronMau(m, '#000000', .2), 7); g.loai = 2; };

    if (non) { /* đội mũ: mái và tóc mai ló dưới vành */
      if (k !== 'xoan') { const nuT = !nam; for (let i = 0; i < 8; i++) { const a = -50 + i * 14; cum([[a - 4, 52, .001], [a, 66, .006], [a + 5, 82 + [5, 1, 6, 3, 7, 2, 6, 4][i] - (nuT ? 0 : 3), .006]], .0145, .0042, { goc: .8 }); } maiTai(70, 56, nuT ? 124 : 100, .0100, .012); if (nam) tang(9, 80, 280, 56, (a, s) => 88 + 40 * s, .0170, .006, 5, .0045); }
      /* phần tóc buông dưới vành mũ */
      if (k === 'bob') { treo.diem = { T: [.080, 1.12, 0, 1.08], P: [-.080, 1.12, 0, 1.08], S: [0, 1.12, -.085, 1.08] }; suoi(1.06, 13, .125, .0190, .006, -.12, wL(1.13, 1.08, 1.04, .8), .02, 62); }
      else if (k === 'dai' || k === 'tien') { if (lon) treo.cha = 'nguc'; treo.diem = { T: [.082, 1.06, .01, .94], P: [-.082, 1.06, .01, .94], S: [0, 1.06, -.088, .94] }; suoi(lon ? 1.10 : 1.30, 14, lon ? .29 : .33, .0190, .011, lon ? 0 : .08, wL(1.07, .95, .83, .92), .14, 62); }
      else if (k === 'khoi') { treo.diem = { T: [.080, 1.10, -.04, 1.05], P: [-.080, 1.10, -.04, 1.05], S: [0, 1.10, -.085, 1.04] }; suoi(1.72, 11, .120, .0165, .012, .30, wL(1.12, 1.06, 1.0, .85), .20, 64); }
      else if (k === 'kiem') duoi(0, DY - .050, -.090, .006, -.030, .30, .029, '#9c2f35', 'S');
    } else if (k === 'dinh') { /* tóc ngắn dựng: tua chĩa lên và hất ra trước, hai bên gọt gọn */
      tang(16, 60, 300, 40, (a, s) => 90 + 42 * em(0, .7, s), .0170, .006, 6, .0055); tang(14, 0, 335, 6, 58, .0200, .016, 10);
      [[-58, 72], [-44, 66], [-31, 76], [-17, 68], [-3, 78], [11, 67], [25, 77], [39, 68], [54, 74]].forEach(([a, p], i) => cum([[a * .55 - 12, 16 + (i % 3) * 6, .002], [a * .8 - 8, 36, .016], [a - 2, 56, .024], [a + 9, p, .020 + (i % 2) * .008]], .0165, .0075, { nhon: 1.8 }));
      [[-30, 30], [0, 24], [30, 30], [70, 34], [-70, 34]].forEach(([a, p]) => cum([[a, 6, .002], [a + 4, p * .6, .016], [a + 14, p + 10, .030]], .0135, .0070, { nhon: 1.7, M: 9 }));
      maiTai(74, 58, 96, .0085, .004, 2);
    } else if (k === 'ngan') { /* mái bằng tơi kiểu Hàn: lọn mềm phủ trán, ngọn cong vào */
      tang(17, 58, 302, 34, (a, s) => 98 + 36 * em(0, .7, s), .0190, .009, 7); tang(11, 68, 292, 6, (a, s) => 72 + 22 * s, .0215, .013, 12);
      mai([14, 8], [[-60, 100, .0150, 8], [-49, 91, .0185, 7], [-36, 97, .0170, 6], [-24, 88, .0195, 7], [-11, 96, .0165, 6], [2, 87, .0190, 6], [15, 95, .0170, 5], [28, 88, .0190, 3], [41, 97, .0170, -4], [54, 94, .0160, -6]]); mai([10, 14], [[-30, 82, .0110, 9, .014], [8, 80, .0100, -7, .014]], .017); maiTai(74, 50, 112, .0105, .008);
    } else if (k === 're') { /* rẽ ngôi 7/3: mái dài hất cong ra ngoài như diễn viên cổ trang */
      tang(17, 62, 298, 34, (a, s) => 98 + 36 * em(0, .7, s), .0190, .009, 7); tang(12, 70, 290, 6, (a, s) => 70 + 26 * s, .0215, .013, 12);
      mai([26, 10], [[-72, 106, .0170, -10, .018], [-60, 98, .0190, -10, .016], [-47, 90, .0200, -9, .015], [-34, 82, .0200, -9, .015], [-20, 74, .0185, -9, .014]], .020); mai([28, 12], [[56, 84, .0170, 10, .014], [68, 94, .0180, 9, .015], [80, 104, .0160, 8, .014]], .017); mai([26, 12], [[-6, 88, .0085, -9, .016]], .020); maiTai(78, 52, 108, .0100, .008);
    } else if (k === 'khoi') { /* tóc tỉa layer: đỉnh tơi, gáy dài hất ra */
      treo.diem = { T: [.080, 1.10, -.04, 1.05], P: [-.080, 1.10, -.04, 1.05], S: [0, 1.10, -.085, 1.04] }; suoi(1.72, 12, .130, .0165, .012, .36, wL(1.12, 1.06, 1.0, .85), .20);
      tang(10, 66, 294, 6, 64, .0205, .020, 14);
      mai([-6, 8], [[-62, 112, .0160, 9], [-48, 100, .0190, 8], [-34, 94, .0190, 9], [-20, 99, .0165, 8], [-7, 86, .0150, 9], [7, 98, .0170, -8], [21, 90, .0190, -8], [36, 98, .0190, -7], [51, 106, .0170, -8]], .014); mai([-6, 14], [[-26, 82, .0100, -10, .018], [16, 80, .0100, 10, .018]], .019); maiTai(76, 50, 122, .0110, .012);
    } else if (k === 'kiem') { /* kiếm khách: tóc buộc cao, dải lụa, hai lọn dài buông trước má */
      for (let v = 0; v < 2; v++) for (let i = 0; i < 26; i++) { const a = (i + v * .5) * 360 / 26; chai([a, chan(a) - 4 - v * 6], [180, 40], .0175, .0055 + v * .0014); }
      duoi(0, DY + .090, -.082, .012, -.075, lon ? .34 : .40, .036, '#9c2f35', 'S', { len: .030, song: .018, nga: .75 }); lua(0, DY + .092, -.090, .30, '#b8323a', 'S');
      mai([6, 30], [[-54, 126, .0125, 8, .010], [-41, 106, .0135, 9, .012], [-26, 92, .0110, 10, .014], [30, 96, .0115, -10, .014], [44, 110, .0135, -9, .012], [57, 130, .0125, -8, .010], [-8, 84, .0075, 8, .016]], .018); maiTai(72, 50, 134, .0100, .008);
    } else if (k === 'tien') { /* tiên nữ: rẽ giữa, nửa trên búi cài trâm, nửa dưới buông dài */
      const D = .43; treo.diem = { T: [.082, 1.06, .01, .93], P: [-.082, 1.06, .01, .93], S: [0, 1.06, -.088, .93] }; suoi(1.42, 13, D - .06, .0185, .014, .10, wL(1.07, .94, .80, .92), .12, 52, { goc: 1 }); /* gốc lọn rộng, luồn dưới lớp chải lên búi */
      for (let v = 0; v < 2; v++) [-1, 1].forEach((s) => { for (let i = 0; i < 9; i++) { const a = 3 + (i + v * .5) * 11.5; chai([s * a, chan(a) - 3 - v * 6], [180 - s * 6, 40], .0175, .0135 + v * .0014); } });
      { /* búi tóc hai vòng và trâm hoa */ const bx = 0, by = DY + .112, bz = -.070; [-1, 1].forEach((s) => { for (let j = 0; j < 4; j++) lonToc((t) => { const a = t * PI * 1.96 - .3, R = .027 + .0055 * Math.cos(j * 1.57); return [bx + s * (.017 + Math.sin(a) * R * .72), by + .022 - Math.cos(a) * R + .006 * Math.sin(j * 1.57), bz - .004 * j + .008 * Math.sin(j * 1.57)]; }, (t) => { const a = t * PI * 1.96 - .3; return [s * Math.sin(a), -Math.cos(a), .5]; }, .0105, .0080, B.dau, { M: 18, goc: .9, nhon: 9 }); });
        g.loai = 0; g.hinh(new T.CylinderGeometry(.0022, .0016, .150, 7), S3.mt(bx, by + .012, bz + .012, 0, 0, PI / 2 - .22), B.dau, '#d9b45a'); const hx = lat * .078, hy = by + .012 + lat * hx * .22 * lat, hz = bz + .014; for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.cau(hx + Math.cos(a) * .0092, hy + Math.sin(a) * .0092, hz + .003, .0078, .0078, .0036, B.dau, '#f4c9d2', 7); } g.cau(hx, hy, hz + .006, .0045, .0045, .0038, B.dau, '#d9b45a', 6); [0, 1, 2].forEach((i) => g.cau(hx + lat * .004, hy - .018 - i * .011, hz, .0032, .0046, .0032, B.dau, i === 2 ? '#e58fa4' : '#f2ead8', 6)); g.loai = 2; }
      mai([0, 24], [[-64, 128, .0125, 9, .012], [-50, 108, .0150, -8, .014], [-36, 90, .0145, -10, .015], [36, 90, .0145, 10, .015], [50, 108, .0150, 8, .014], [64, 128, .0125, -9, .012]], .017);
      [-1, 1].forEach((s) => tha(s * .98, .30, .0085, .012, .02, wL(1.10, .97, .86, .9), { nhon: 1.8 }));
    } else if (k === 'xoan') { /* xoăn: mỗi lọn một vòng lò xo to, tơi, sáng ngọn */
      for (let i = 0; i < 118; i++) { const y = 1 - i / 118 * 1.40, a = i * 2.39996, az = Math.atan2(Math.sin(a), Math.cos(a)), pol = Math.acos(Math.max(-1, y)); if (pol > bien(az) + .10) continue; const c = tren(az, pol, .002), r = .0088 + q() * .0040, n0 = huong(az, pol), x0 = q() * 6, l = q(), vg = 1.15 + q() * .5, dl = .024 + q() * .016, tr = new T.Vector3(n0[0] * .8 + (q() - .5) * .7, n0[1] * .8 - .55, n0[2] * .8 + (q() - .5) * .7).normalize(), e1 = new T.Vector3(-tr.z, .01, tr.x).normalize(), e2 = tr.clone().cross(e1), goc2 = (t) => x0 + t * vg * PI * 2;
        lonToc((t) => { const g2 = goc2(t), k2 = r * (.7 + .5 * Math.sin(t * PI)), a2 = Math.cos(g2) * k2, b2 = Math.sin(g2) * k2, h = dl * t; return [0, 1, 2].map((j) => c[j] + n0[j] * .008 + e1.getComponent(j) * a2 + e2.getComponent(j) * b2 + tr.getComponent(j) * h); }, (t) => { const g2 = goc2(t); return [0, 1, 2].map((j) => e1.getComponent(j) * Math.cos(g2) + e2.getComponent(j) * Math.sin(g2)); }, .0092, .0062, B.dau, { l, M: 14, goc: .8, nhon: 3 }); }
    } else { /* các kiểu tóc nữ */
      const keo = k === 'duoi' || k === 'bim';
      if (keo) { /* chải về chỗ buộc */
        if (k === 'duoi') for (let v = 0; v < 2; v++) for (let i = 0; i < 26; i++) { const a = (i + v * .5) * 360 / 26; chai([a, chan(a) - 4 - v * 6], [180, 62], .0175, .0055 + v * .0014); }
        else for (let v = 0; v < 2; v++) [-1, 1].forEach((s) => { for (let i = 0; i < 13; i++) { const x = (i + v * .5) / 12.5, y = -46 + x * 172; chai([y < 0 ? s * 2 : 180 - s * 2, Math.abs(y)], [s * 101, 98], .0180, .008 + v * .003, { goc: .4 }); } for (let i = 0; i < 6; i++) chai([s * (40 + i * 24), chan(40 + i * 24) + 2], [s * 101, 98], .0160, .005); }); }
      if (k === 'bob') { /* tóc ngắn ngang cằm: thân phồng, ngọn cúp vào */ treo.diem = { T: [.080, 1.12, 0, 1.08], P: [-.080, 1.12, 0, 1.08], S: [0, 1.12, -.085, 1.08] }; suoi(1.06, 15, .125, .0190, .006, -.12, wL(1.13, 1.08, 1.04, .8), .02);
        mai([-8, 8], [[-62, 118, .0165, 5, .010], [-50, 101, .0190, 5], [-37, 95, .0195, 4], [-24, 98, .0180, 5], [-11, 93, .0195, 4], [2, 97, .0180, 4], [15, 93, .0195, -4], [28, 98, .0180, -5], [41, 95, .0195, -4], [53, 102, .0185, -5], [64, 118, .0165, -5, .010]], .014); }
      else if (k === 'bim') mai([4, 10], [[-62, 122, .0135, 8, .010], [-49, 104, .0175, 7], [-36, 94, .0185, 7], [-23, 97, .0170, 7], [-10, 90, .0180, 7], [3, 95, .0160, 6], [16, 90, .0180, -6], [30, 97, .0180, -6], [44, 103, .0175, -7], [60, 122, .0135, -8, .010]], .014);
      else if (k === 'duoi') { mai([18, 12], [[-66, 126, .0130, 9, .012], [-54, 108, .0165, -7, .014], [-42, 97, .0185, -8, .014], [-29, 88, .0185, -8, .014], [-15, 80, .0160, -8, .014], [48, 94, .0165, 9, .014], [60, 112, .0155, 7, .013], [70, 128, .0120, -7, .011]], .018); mai([14, 14], [[-6, 90, .0080, -9, .017]], .019); }
      else { const D = lon ? .34 : kim ? .40 : .37; if (lon) treo.cha = 'nguc'; treo.diem = { T: [.082, 1.06, .01, .94], P: [-.082, 1.06, .01, .94], S: [0, 1.06, -.088, .94] }; suoi(lon ? 1.10 : 1.30, 15, D - .05, .0190, lon ? .007 : kim ? .017 : .010, lon ? 0 : kim ? .16 : .08, wL(1.07, .95, .83, .92), .14);
        if (kim) mai([-14, 10], [[-64, 130, .0150, 9, .012], [-50, 110, .0180, -8, .015], [-36, 95, .0185, -9, .015], [10, 82, .0160, 9, .016], [24, 90, .0185, 9, .016], [38, 101, .0190, 8, .015], [52, 113, .0170, 7, .014], [66, 130, .0140, -8, .011]], .020);
        else mai([0, 9], [[-64, 126, .0150, 7, .010], [-51, 106, .0180, 6], [-38, 97, .0190, 6], [-25, 94, .0185, 6], [-12, 97, .0165, 6], [0, 91, .0140, 4], [12, 97, .0165, -6], [25, 94, .0185, -6], [38, 97, .0190, -6], [51, 106, .0180, -6], [64, 126, .0150, -7, .010]], .014);
        if (!lon) [-1, 1].forEach((s) => { tha(s * 1.06, .27, .0115, .010, .03, wL(1.10, .97, .86, .9), { nhon: 1.9 }); tha(s * 1.24, .33, .0130, .012, .04, wL(1.10, .97, .86, .9), { nhon: 2 }); }); }
      if (keo) maiTai(70, 48, k === 'duoi' ? 128 : 120, .0095, .010);
    }
    if (k === 'bim') [-1, 1].forEach((s) => duoi(s * .092, DY - .026, -.024, s * .034, .020, .235, .030, 0, s > 0 ? 'T' : 'P', { song: .014, len: .006 }));
    if (k === 'duoi') { if (non) duoi(0, DY - .055, -.092, 0, -.030, .24, .029, '#2c2523', 'S'); else duoi(0, DY + (lon ? .034 : .062), lon ? -.108 : -.104, .008, lon ? -.040 : -.060, lon ? .27 : .33, lon ? .032 : .037, lon ? '#3a3232' : '#b8322a', 'S', { len: lon ? .008 : .020, song: .014, nga: .5 }); }
    g.loai = 0; return treo;
  }

  S3.Dau = { DY, MY, MAI, guong, KIEU_MAT, em, tronMau, docMau, huong, matDau, veMat, doiMat, toc, vlNguoi, vlMat };
})(window);
