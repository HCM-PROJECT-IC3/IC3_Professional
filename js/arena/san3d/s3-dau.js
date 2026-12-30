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
  const MX = .0335, MY = -.004, HAM = .17, HMU = 2.5, CAM = .105, RM = .0800; // HAM, HMU, CAM: độ thon má, cằm học sinh (26/12, lần 2: mặt người thật, má bầu, cằm tròn nhỏ) // mắt: lệch ngang, độ cao so với tâm đầu, bán kính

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
    if (ban) { const nam = ['dinh', 'ngan', 're', 'xoan', 'khoi'], bo = nam.includes(ten) ? nam : ['bob', 'bim', 'duoi', 'dai', 'kim']; let z = h ^ (h >>> 16); z = Math.imul(z, 0x45d9f3b); z = Math.imul(z ^ (z >>> 15), 0x2c1b3c6d); z ^= z >>> 14; g.goc = bo[(z >>> 0) % 5]; /* trộn kỹ để năm khung mặt chia đều */ const h2 = Object.assign({}, MAC, GUONG[g.goc]); for (const k in MAC) g[k] += (h2[k] - g[k]) * .72; }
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
    const toi = tronMau(da, '#7a3422', .36), hong = tronMau(da, o.lon ? '#d8543f' : '#ea6a72', .50), sang = tronMau(da, '#fff1de', .40);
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
    nu: { ex: .0345, ey: -.0185, co: .00120, cao: 1.12, mi: .74, canh: .75, may: 1.45, mayY: -1.6, my: -.0708, mw: .0156, muy: -.0462 },
    nam: { ex: .0345, ey: -.0185, co: .00117, cao: 1.05, mi: .60, canh: .15, may: 2.2, mayY: -2.6, my: -.0708, mw: .0164, muy: -.0462 },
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
          i=mix(i,uT1*.62,smoothstep(-2.6,-.6,vien)); i=mix(i,uT1*.34,smoothstep(soft,-soft,bd(sau+vec2(0.,.4),vec2(3.9,4.0)*uKb.w)));
        c=mix(c,i,trong_); c*=mix(vec3(1.),vec3(.66,.62,.68),smoothstep(4.2,0.,tren-p.y));
        float qua=ng.x*5.2+ng.y*3.1, l1=.5+.5*sin(qua+.6), l2=.5+.5*sin(qua*1.4+2.6);
        float sang=smoothstep(.45,-.45,bd(mat-vec2(-3.2,3.4),vec2(1.9,1.7)*uKb.w)); /* đốm sáng to: cùng một phía ở cả hai mắt như ánh cửa sổ */
        sang=max(sang,trong_*(.35+.65*l1*l1)*smoothstep(.4,-.4,length(sau-vec2(4.4,-4.9))-1.15)*.75); sang=max(sang,trong_*.35*l2*l2*smoothstep(.3,-.3,length(sau-vec2(-4.8,-4.4))-.95));
        de(o,mix(c,vec3(1.),sang),mo);
      }
      /* mí dưới: nét mảnh, rõ dưới tròng, nhạt về phía mũi */
      de(o,vec3(.47,.27,.22),phu(abs(p.y-duoi)-max(.34,.45*px1))*step(-13.5,p.x)*step(p.x,19.4)*mix(.18,.62,smoothstep(10.,4.,abs(p.x-2.)))*(1.-nham));
      /* nếp mí đôi */
      float nm=(p.x+14.)/32.; if(nm>0.&&nm<1.){ float cn=(3.4+2.6*uRc.x+1.5*sin(nm*3.14))*mix(1.,.55,nham), dn=p.y-(tren+cn); de(o,vec3(.50,.29,.23),phu(abs(dn)-max(.50*sin(nm*3.14),.3*px1))*(.10+.62*min(1.,uRc.x))*smoothstep(0.,.25,nm)*(1.-.9*nham)); de(o,vec3(.55,.33,.27),.20*smoothstep(3.6,0.,abs(dn+.6))*smoothstep(0.,.3,nm)*smoothstep(1.,.75,nm)); }
      if(uRe.y>.3){ float tb=(p.x+12.)/28.; if(tb>0.&&tb<1.) de(o,vec3(.50,.30,.25),.40*uRe.y*phu(abs(p.y-(duoi-3.6-1.2*sin(tb*3.14)))-.34*sin(tb*3.14))); } /* bọng mắt người có tuổi */
      /* mi trên: một mảng mực, dày dần ra ngoài rồi nhọn; đuôi mi và hai sợi hất */
      float het=mix(20.4,23.2-3.*xa,uKb.z), day=(2.0+1.1*uKb.z)*uKb.y*clamp((p.x+17.)/25.,0.,1.)*clamp((het-p.x)/7.,0.,1.)*mix(1.,.62,nham)+.25;
      float lx=max(0.,p.x-17.), mi=max(p.y-tren-day,tren-.35-p.y); mi=max(mi,max(-14.3-p.x,p.x-het)); mi=max(mi,-(p.y-(tren-.35)-.22*lx*uKb.z*(1.-nham)));
      vec2 e1=vec2(3.0,2.0), w1=p-vec2(13.6,tren+day*.55); float h1=clamp(dot(w1,e1)/dot(e1,e1),0.,1.), s1=length(w1-e1*h1)-.85*(1.-.85*h1);
      if(uKb.z>.6&&nham<.5) mi=min(mi,s1);
      { /* từng sợi mi, dài dần ra khoé ngoài */ float sh=mix(-.55,1.05,k), xs=p.x-(p.y-tren)*sh, o1=floor(xs/2.1), fx=(fract(xs/2.1)-.5+(nh(vec2(o1,3.))-.5)*.35)*2.1, hh=p.y-tren-day*.4, Lm=(1.5+3.5*k)*uRc.y*(.65+.6*nh(vec2(o1,9.))); if(hh>0.&&hh<Lm&&xs>-12.&&xs<20.) de(o,vec3(.10,.065,.06),phu(abs(fx)-.50*(1.-hh/Lm))*.80*(1.-nham)*smoothstep(1.4,.5,px1)); }
      de(o,mix(vec3(.115,.070,.068),vec3(.32,.15,.11),smoothstep(12.,23.,p.x)*.7),phu(mi));
      { /* mi dưới: hàng sợi rất mảnh ở nửa ngoài */ float xs=p.x+(p.y-duoi)*.7, o1=floor(xs/2.3), fx=(fract(xs/2.3)-.5)*2.3, hh=duoi-p.y, Lm=(1.0+1.3*k)*uRc.y; if(hh>.2&&hh<Lm&&p.x>2.&&p.x<17.) de(o,vec3(.20,.12,.10),phu(abs(fx)-.26*(1.-hh/Lm))*.55*(1.-nham)*smoothstep(1.,.4,px1)); }
      if(uKb.z>9.){ vec2 a=vec2(10.4,khoe-24.4*cao*.44), w=p-a, e=vec2(1.3,-1.8); float h=clamp(dot(w,e)/dot(e,e),0.,1.); float m2=length(w-e*h)-.55*(1.-.7*h); w=p-(a+vec2(3.2,1.9)); h=clamp(dot(w,e)/dot(e,e),0.,1.); m2=min(m2,length(w-e*h)-.5*(1.-.7*h)); de(o,vec3(.2,.11,.10),phu(m2)*(1.-nham)*.85*(1.-xa)); }
    }
    vec4 netMat(){
      vec4 o=vec4(0.); float ben=vM.x<0.?-1.:1.; vec2 ng=clamp(vNh.xy/max(.45,vNh.z),-1.2,1.2);
      vec2 p=vec2(abs(vM.x)-uKa.x,vM.y-uKa.y)/uKa.z; float pm=.5*(length(dFdx(vM))+length(dFdy(vM))); px1=max(pm/uKa.z,.001);
      if(abs(p.x)<30.&&p.y>-17.&&p.y<19.) veMat(o,p,ben,ng);
      { /* lông mày: thon hai đầu, nhướn theo nét mặt */ p.x-=uRe.x; float t=(p.x+17.5)/39., y=20.6+uLiec.z+uKc.y+3.4*uRc.w*sin(clamp(t*.92+.06,0.,1.)*3.1416)-1.6*t-1.2*uNet.x+1.5*uRb.x*(t-.45)+.9*uNet.z; float d=abs(p.y-y)-max(uKc.x*pow(clamp(sin(3.1416*pow(clamp(t,0.,1.),.62)),0.,1.),.55),.4*px1);
        d=max(d,max(-17.5-p.x,p.x-21.5)); /* sợi mày chếch ra ngoài, đầu mày thưa, bụng mày dày */ float gx=smoothstep(1.0,.35,px1), sm=ns((p.x-(p.y-y)*(1.6-1.1*t))*1.9,5.), sm2=ns((p.x-(p.y-y)*(1.2-.7*t))*4.1,8.); float me=phu(d-(sm-.5)*1.7*gx)*mix(1.,mix(.45,1.,smoothstep(.10,.62,sm*.65+sm2*.45))*(.55+.45*smoothstep(0.,.30,t)),gx); de(o,uMay,.86*me); de(o,uMay,.46*smoothstep(1.8,-1.,d)*(1.-gx*.3)); p.x+=uRe.x; }
      vec2 q=vec2(vM.x,vM.y)*1000.; px1=max(pm*1000.,.001); float mo2=smoothstep(1.25,.95,abs(ng.x));
      { /* lỗ mũi, khoé cánh mũi: tối mềm, theo bề rộng mũi từng người */ vec2 n0=q-vec2(3.2*clamp(ng.x,-.7,.7),uKb.x*1000.); float bm=n0.x<0.?-1.:1., an=smoothstep(.95,.30,bm*ng.x); vec2 n1=vec2(abs(n0.x),n0.y)-vec2(3.5*uRd.x,-3.0); n1.y-=.30*n1.x; de(o,vec3(.30,.13,.10),.62*an*mo2*smoothstep(1.,.25,length(n1/vec2(2.0*(.6+.4*uRd.x),.95))));
        vec2 n2_=vec2(abs(n0.x),n0.y)-vec2(5.4*uRd.x,.2); float ar=abs(length(n2_*vec2(1.,.80))-3.0)-.32; ar=max(ar,-n2_.x-n2_.y*.2+.6); de(o,vec3(.52,.27,.21),.30*an*mo2*phu(ar)*smoothstep(3.6,1.0,abs(n2_.y))); }
      { /* mũi: một vệt hồng mềm về phía khuất, nét ngắn dưới chóp */ vec2 n=q-vec2(4.2*clamp(ng.x,-.7,.7),uKb.x*1000.); de(o,uMoi*vec3(.93,.80,.76)+vec3(.05),.34*mo2*smoothstep(1.,.35,length((n-vec2(-.9,1.4))/vec2(2.3,3.6))));
        vec2 e=vec2(2.4,-.35), w=n-vec2(-1.3,-2.2); float h=clamp(dot(w,e)/dot(e,e),0.,1.); de(o,vec3(.50,.24,.19),.22*mo2*phu(length(w-e*h)-.44*(1.-.5*h))); de(o,vec3(1.,.97,.93),.55*mo2*smoothstep(1.,.35,length((n-vec2(1.0,1.9))/vec2(1.25,.95)))); }
      { /* miệng */ float vui=uNet.z, ha=uNet.w, w=uKc.z*1000.*(1.+.22*vui)*(1.-.18*ha*(1.-vui)), x=q.x/w, y0=q.y-uMy;
        float cong=(.8+5.0*vui)*pow(abs(x),1.85)*(1.+.28*uRa.y*x)+uRa.y*1.15*x*vui-1.7*vui-.30*(1.-vui)*exp(-x*x*22.), tr=cong+1.6*ha*(1.-x*x), du=cong-13.5*ha*pow(max(0.,1.-x*x),.60);
        if(abs(x)<1.6&&abs(y0)<16.){
          { /* môi có khối: môi trên hình cung, môi dưới dày hơn, vân môi dọc, vệt ướt */ float ax=clamp(abs(x),0.,1.), dam=mix(.74,1.,uMn)*mo2*smoothstep(1.03,.96,abs(x)), vm=.82+.30*ns(q.x*1.7,2.)*smoothstep(.8,.3,px1); float hT=2.35*uRd.y*(1.-pow(ax,2.0))*(1.-.34*exp(-x*x*34.)+.10*exp(-pow((ax-.22)*7.,2.)))*(1.-.25*vui), hD=3.0*uRd.z*pow(max(0.,1.-ax*ax),.75)*(1.-.18*vui);
            float mT=smoothstep(-.55,.35,(tr+hT)-y0)*smoothstep(-.3,.3,y0-tr), mD=smoothstep(-.70,.45,y0-(du-hD))*smoothstep(-.3,.3,du-y0); de(o,uMoi*.74*vm,dam*.86*mT); de(o,uMoi*vm*mix(1.02,.90,smoothstep(0.,-hD,y0-du)),dam*.78*mD); de(o,vec3(1.,.93,.90),.30*dam*mD*smoothstep(1.,.2,length(vec2((x+.12)/.34,(y0-du+hD*.42)/(.20*hD+.2))))); de(o,vec3(.48,.26,.21),.26*mo2*smoothstep(1.,.2,length(vec2(x/.55,(y0-du+hD+1.0)/1.3)))); }
          if(ha>.02){ float tg=max(max(y0-tr,du-y0),abs(q.x)-w); vec3 c=vec3(.40,.12,.13); c=mix(c,vec3(.90,.52,.49),smoothstep(.5,-.5,length(vec2(x/.62,(y0-du)/(3.6*ha+.01)))-1.)); float rg=3.7*min(1.,ha*1.7)*(1.-.35*x*x)+(uRa.z>.5&&uRa.z<1.5?1.5*smoothstep(.17,.0,abs(x-.46)):0.); c=mix(c,vec3(1.,.985,.96),smoothstep(-.3,.3,y0-(tr-rg-.3*x*x))*step(.10,ha)); if(uRa.z>1.5) c=mix(c,vec3(.62,.30,.28),phu(max(abs(q.x)-.32,tr-rg-y0))*step(.10,ha)); de(o,c,phu(tg)); }
          else if(uRa.z>.5&&uRa.z<1.5){ float rk=max(abs(x-.46)*w-1.25+(cong-y0)*.62,max(y0-cong,cong-2.1-y0)); de(o,vec3(1.,.985,.96),phu(rk)*mo2); } /* ngậm miệng vẫn ló răng khểnh */
          float net=abs(y0-tr)-max((.30+.26*smoothstep(.15,.85,abs(x)))*smoothstep(1.08,.80,abs(x)),.40*px1); net=max(net,abs(q.x)-w*1.03); de(o,vec3(.34,.13,.11),phu(net)*mix(.62,1.,smoothstep(.1,.7,abs(x)+ha))*.92);
          if(ha>.05) de(o,vec3(.45,.17,.15),.7*phu(max(abs(y0-du)-.4,abs(q.x)-w*.93)));
          { float kx=(abs(x)-1.05)*w, ky=y0-(cong+.2); float tick=max(abs(length(vec2(kx+2.2,ky))-2.6)-.34,max(-kx,abs(ky)-1.7)); if(uRb.y<1.5||uRb.y>2.5) de(o,vec3(.62,.30,.24),.16*vui*mo2*phu(tick)); } /* nếp khoé miệng khi cười */
          if(uRb.y>1.5&&uRb.y<2.5){ float lx=abs(q.x)-w-3.6; float lm=max(abs(length(vec2(lx+2.4,y0-3.4))-2.4)-.40,max(-lx-.5,abs(y0-3.4)-1.3)); de(o,vec3(.70,.36,.29),.6*vui*mo2*phu(lm)); de(o,uMoi,.16*vui*mo2*smoothstep(1.,.2,length(vec2(lx-.4,y0-3.4)/3.2))); } /* lúm đồng tiền */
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
    /* miệng nằm giữa mũi và cằm, cằm ngắn dài thì miệng xê theo */ const u = { uNet: { value: new V4(0, 0, .3, 0) }, uLiec: { value: new T.Vector3() }, uKa: { value: new V4(K.ex + G.cach, K.ey, K.co * (lon ? .92 : .835) * G.to, K.cao * .94 * (net.mo || 1)) }, uKb: { value: new V4(K.muy + G.muiY + .0006 * G.hech, K.mi, K.canh, (lon ? .98 : 1.06) * G.iris) }, uKc: { value: new V4(K.may * (net.may || 1), K.mayY + (lon ? 0 : .8), K.mw * (net.mieng || 1), lon) },
      uT1: { value: srgb(tr[0]) }, uT2: { value: srgb(tr[1]) }, uT3: { value: srgb(tr[2]) }, uMoi: { value: srgb(tronMau(da, o.nu ? '#c8464e' : '#b04c46', o.nu ? .58 : .46)) }, uMay: { value: srgb(o.bac ? '#8d8880' : tronMau('#2a1a15', da, .08)) }, uMy: { value: (K.my - .085 * .125 * G.cam * .45) * 1000 }, uMn: { value: o.nu ? 1 : 0 },
      uRa: { value: new V4(net.xech || 0, net.lech || 0, net.rang === 'khenh' ? 1 : net.rang === 'thua' ? 2 : 0, 0) }, uRc: { value: new V4(G.mi, G.long * (o.nu ? 1 : .62), 0, G.cong) }, uRd: { value: new V4(G.rong, G.moiT, G.moiD, 0) }, uRe: { value: new V4(G.gan, G.tuoi, G.rau, 0) }, uRb: { value: new V4(net.mayN || 0, lon ? 0 : { tan: 1, lum: 2, ruoi: 3, bang: 4 }[net.dau] || 0, 0, 0) } };
    const vl = new T.MeshStandardMaterial({ roughness: .52, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    vl.onBeforeCompile = (s) => { DINH(s, '1.'); Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; varying vec3 vNh;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvM=uv; vNh=normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-vec3(0.,${DY.toFixed(3)},0.));`);
      s.fragmentShader = '#define MAT_MAT\n' + s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMy, uMn;' + NET_MAT).replace('#include <map_fragment>', 'vec4 netV=netMat(); if(netV.a<.004) discard; diffuseColor=vec4(pow(max(netV.rgb,vec3(0.)),vec3(2.2)),netV.a);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.08;'); };
    vl.customProgramCacheKey = () => 's3net6';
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
      float laToc=smoothstep(1.4,1.6,vCh), laDa=smoothstep(.4,.6,vCh)*(1.-laToc), laVai=1.-smoothstep(.4,.6,vCh);
      float goc0=atan(vBd.x,vBd.z), min0=laToc*(1.-smoothstep(.12,.55,fwidth(vBd.x*380.)+fwidth(vBd.z*380.))); float ganT=laToc*smoothstep(.85,.22,fwidth(vTo.x)), sT1=n2(vec2(vTo.x,vTo.y*2.3)), sT2=n2(vec2(vTo.x*2.7+9.,vTo.y*3.1)), soiT=mix(mix(.5,n2(vec2(goc0*34.,vBd.y*7.)),min0*.85),sT1*.62+sT2*.38,ganT);
      if(laToc>.5&&vTo.y>.7&&vTo.y<1.5){ float nx=n2(vec2(vTo.x*.62+31.,1.))*.85+.15-(vTo.y-.74)*3.3*smoothstep(1.1,.5,fwidth(vTo.x)); diffuseColor.a=clamp(nx/max(fwidth(nx),.02)+.5,0.,1.); if(diffuseColor.a<.25) discard; } /* ngọn lọn tưa ra từng sợi, không nhọn hoắt như bẹ nhựa */
      diffuseColor.rgb*=mix(1.,.62+.76*soiT,ganT); { vec3 tx=dFdx(-vViewPosition), ty=dFdy(-vViewPosition); float hx=soiT*.0009*ganT; vec2 dh=vec2(dFdx(hx),dFdy(hx)); vec3 r1=cross(ty,normal), r2=cross(normal,tx); float dt=dot(tx,r1); if(ganT>.01) normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2)*faceDirection); } /* tóc anime (26/12/2026): mảng trơn, bớt nhiễu sợi */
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
        vec3 nhuom=laDa*vec3(1.03,.90,.86)+laVai*vec3(.93,.95,1.05)+laToc*vec3(.90,.93,1.07);
        vec3 toi0=xq*mix(nhuom,vec3(1.),sang0)*1.05, nang0=diffuseColor.rgb*Lc0*RECIPROCAL_PI*.92*sang0;
        outgoingLight=toi0+nang0+(reflectedLight.directSpecular*.55+reflectedLight.indirectSpecular*.6)*(1.-.86*laToc)+totalEmissiveRadiance; /* tóc: bỏ lớp bóng nhựa làm tóc loang nâu */
      }
      #endif
      { /* khối trên da: một nguồn sáng dịu chếch trên trái, để sống mũi, gò má, môi, cằm nổi lên kể cả khi đứng trong bóng */ float kh=dot(normal,normalize(vec3(-.52,.50,.70))); outgoingLight*=mix(vec3(1.),mix(vec3(.66,.58,.555),vec3(1.05,1.04,1.03),smoothstep(-.05,.90,kh)),laDa); }
      outgoingLight+=xq*ven*(laDa*vec3(.55,.40,.34)+laVai*.42+laToc*.22);
      { float sk=clamp(dot(xq,vec3(.33))*2.2,0.,1.); outgoingLight+=sk*pow(1.-nv,2.4)*(laDa*vec3(.26,.18,.15)+laVai*vec3(.15,.17,.21)+laToc*vec3(.012,.013,.018)); } /* viền sáng mềm quanh dáng người (26/12/2026): tách khỏi nền như ảnh hoạt hình 3D; theo sáng trời nên ban đêm dịu */
      #if NUM_DIR_LIGHTS > 0
        vec3 Ld=directionalLights[0].direction, Lc=directionalLights[0].color; float nl=dot(normal,Ld), co=smoothstep(.0,.10,dot(reflectedLight.directDiffuse,vec3(.33))/max(.001,dot(diffuseColor.rgb*Lc,vec3(.33))));
        outgoingLight+=laDa*diffuseColor.rgb*Lc*vec3(.070,.024,.014)*smoothstep(-.45,.10,nl)*(1.-smoothstep(.10,.75,nl));
        vec3 truc=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), t0=normalize(truc-normal*dot(truc,normal)+1e-4), H=normalize(Ld+V);
        float a1=dot(normalize(t0+normal*(soiT-.5)*.42),H), a2=dot(normalize(t0+normal*((soiT-.5)*.5-.18)),H);
        outgoingLight+=laToc*co*Lc*(diffuseColor.rgb*.55+vec3(.016,.013,.012))*(.25+1.1*soiT)*pow(max(0.,1.-a1*a1),46.)*smoothstep(-.1,.5,nl); outgoingLight+=laToc*co*Lc*diffuseColor.rgb*.40*soiT*pow(max(0.,1.-a2*a2),14.)*smoothstep(-.2,.5,nl)*.6; /* hai lớp bóng tóc: lớp trên trắng gọn, lớp dưới theo màu tóc */
        { /* vệt sáng tóc (28/12/2026): mảng nhạt vẽ quanh đầu, mép trên dưới tưa như đầu cọ, trượt nhẹ theo độ cao người xem */
          float ngang=n2(vec2(goc0*3.6+3.,1.)), tua=n2(vec2(goc0*22.,5.))*.020+n2(vec2(goc0*61.,9.))*.009, yb=vBd.y-(vCh>2.2?1.206:1.240)-.014*dot(truc,V)+.010*cos(goc0*2.);
          float dai=smoothstep(-.012-tua*.9,-.002-tua*.7,yb)*(1.-smoothstep(.000+tua*.8,.009+tua*.9,yb))*smoothstep(.16,.52,ngang); dai=max(dai,.45*smoothstep(-.031-tua*.6,-.026-tua*.6,yb)*(1.-smoothstep(-.023-tua*.5,-.018-tua*.5,yb))*smoothstep(.42,.62,ngang)); /* thêm một sợi sáng mảnh phía dưới */ outgoingLight+=laToc*.45*dai*mix(1.,.10+.75*soiT*soiT,ganT)*(min(diffuseColor.rgb*1.6,vec3(.12))+vec3(.050,.042,.044))*(Lc*.22*(.35+.65*sang1)+clamp(dot(xq,vec3(.33))*8.,0.,.8)); }
      #endif
      }\n#include <opaque_fragment>`); };
  let mNg = null;
  function vlNguoi() { if (!mNg) { mNg = new T.MeshStandardMaterial({ alphaToCoverage: true, roughness: .84, vertexColors: true, side: T.DoubleSide }); mNg.onBeforeCompile = (s) => DINH(s); mNg.customProgramCacheKey = () => 's3nguoi9'; } return mNg; }
  function vlMat(map) { const m = new T.MeshStandardMaterial({ map, roughness: .52, vertexColors: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 }); /* mặt tự sáng nhẹ: cảnh đêm, góc khuất vẫn thấy rõ nét mặt, không tối sầm */ m.onBeforeCompile = (s) => { DINH(s, '1.'); s.fragmentShader = '#define MAT_MAT\n' + s.fragmentShader; }; m.customProgramCacheKey = () => 's3mat8'; return m; }

  // ══ TÓC ══ lớp nền ôm sọ, rồi từng lọn dày có ngọn nhọn xếp chồng lên
  const MAI = { ngan: .020, bob: .012, bim: .012, dai: .012, duoi: .022, re: .046, dinh: .034, xoan: .040, kim: .014, khoi: .018 }; /* mép bóng mái tóc trên trán */
  const NEN = { dinh: [57, 66, 124, .0080], ngan: [58, 68, 134, .0125], re: [56, 69, 134, .0130], xoan: [60, 70, 112, .0140], bob: [58, 88, 116, .0130], bim: [57, 80, 138, .0105], duoi: [55, 77, 138, .0100], dai: [58, 88, 114, .0130] };
  function toc(g, L, o) {
    const kim = L.toc === 'kim', khoi = L.toc === 'khoi', k = kim ? 'dai' : khoi ? 'ngan' : L.toc, K0 = NEN[k] || NEN.ngan, q = S3.ngau((o.hat || 3) * 31 + 5), non = o.non, mau0 = o.mau, B = o.B, lon = o.lon;
    g.loai = lon ? 2.4 : 2;
    const mau = (u, v, l) => { const s = Math.sin(u * 57 + (l || 0) * 9) * .5 + Math.sin(u * 23 + 2) * .5; return tronMau(tronMau(mau0, '#5a3c30', .05 + s * (lon ? .04 : .012) + (l || 0) * (lon ? .10 : .07)), v < .5 ? '#000000' : '#8a5a44', v < .5 ? .14 * (1 - v * 2) : .07 * (v * 2 - 1)); }; /* chân tóc sẫm, ngọn hơi ấm; không loang nâu xám */
    const bien = (az) => { const a = Math.abs(az), t1 = em(.55, 1.15, a), t2 = em(...(k === 'dinh' || k === 'ngan' || k === 're' ? [1.74, 2.05] : [1.20, 1.80]), a); /* tóc nam: chân tóc vòng ra sau tai */ let p = K0[0] + (K0[1] - K0[0]) * t1; p += (K0[2] - p) * t2; if (k === 'dinh' || k === 're' || k === 'ngan') p += 1.6 * Math.sin(az * 31); return p * rad; };
    const lat = !lon && o.G && o.G.lat ? -1 : 1; /* rẽ ngôi, xoáy, hướng mái: người bên trái, người bên phải */
    // điểm trên da đầu theo hướng (az, pol), nhô ra h
    const tren = (az, pol, h) => { const d = huong(az, pol), p = matDau(d[0], d[1], d[2] > 0 ? d[2] * .999 : d[2], false, lon ? null : o.G); if (lon) p[0] *= 1.0875; return [p[0] + d[0] * h, p[1] + DY + d[1] * h, p[2] + .006 + d[2] * h]; };
    g.mat(72, 22, true, (u, v) => { let az = u * PI * 2; if (az > PI) az -= PI * 2; const pol = Math.max(.001, v * bien(az)); let day = K0[3] * (1 - .80 * Math.pow(v, 4)); if (non) day *= .42; return tren(az, pol, day); }, B.dau, (u, v) => tronMau(mau(u, v), '#000000', .22), { uv2: (u, v) => [Math.abs(u * 2 - 1) * 170, 2 + v * 4] });
    /** Lọn theo đường P(t) trên sọ: bản rộng w, dày d, phình ở giữa rồi vuốt nhọn. */
    const lonToc = (P, N, w, d, ww, l, nv, goc) => { const M = nv || 11, C = [], X = [], Y = []; for (let i = 0; i <= M; i++) { C.push(P(i / M)); Y.push(N(i / M)); }
      for (let i = 0; i <= M; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(M, i + 1)], t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), n = new T.Vector3(...Y[i]); X.push(t.cross(n).normalize()); }
      const be = (t) => Math.max(.02, (goc === undefined ? .55 : goc) + (1 - (goc === undefined ? .55 : goc)) * em(0, .35, t)) * (.015 + .985 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.5)), .92)); /* lọn rộng nhất ở giữa rồi thon dần về ngọn */
      /* lọn to tách thành ba lọn mảnh, dài ngắn và toả lệch nhau: mái tóc tơi như tóc thật, không thành từng miếng nhọn (31/12/2026) */
      const ba = w > .0085, SO = ba ? [-1, 0, 1] : [0], ngau = (j) => { const z = Math.sin((l * 37.7 + j * 5.3) * 12.9898) * 43758.5453; return z - Math.floor(z); };
      SO.forEach((j) => { const r1 = ngau(j + 2), r2 = ngau(j + 9), W = ba ? w * (.50 + .16 * r1) : w, H0 = ba ? d * (.72 + .25 * r2) : d, dl = ba ? .80 + .20 * (j === 0 ? .6 + .4 * r1 : r1) : 1, l2 = (l + (ba ? j * .13 + r2 * .1 : 0) + 1) % 1, toa = ba ? j * w * (.50 + .12 * r2) : 0;
        const tai = (A, v, k) => { const f = v * dl * M, i = Math.min(M - 1, Math.floor(f)), t = f - i; return A[i][k] + (A[i + 1][k] - A[i][k]) * t; };
        g.mat(ba ? 5 : 8, M, true, (u, v) => { const a = u * PI * 2, b = be(v), xx = tai(X, v, 'x'), xy = tai(X, v, 'y'), xz = tai(X, v, 'z'), n0 = tai(Y, v, 0), n1 = tai(Y, v, 1), n2 = tai(Y, v, 2); const s = Math.cos(a) * W * b + toa * (.55 + .45 * be(v * .8)) * (1 + .5 * (r2 - .5) * v), h = Math.sin(a) * H0 * Math.min(.35 + .65 * b, b * 2.6) + (ba ? (r1 - .5) * d * .5 : 0); return [tai(C, v, 0) + xx * s + n0 * h, tai(C, v, 1) + xy * s + n1 * h, tai(C, v, 2) + xz * s + n2 * h]; }, ww, (u, v) => tronMau(mau(u + l2, v, l2), '#050304', .24 * Math.pow(Math.abs(Math.cos(u * PI * 2)), 5) * (1 - .5 * v)), { uv2: (u, v) => [l2 * 211 + Math.abs(u * 2 - 1) * Math.max(6, W * 1500), v] }); }); }; /* hai mép lọn hơi sẫm, nhạt dần về ngọn: thấy từng lọn mà không thành răng lược */
    /** Lọn đi từ (az0, pol0) tới (az1, pol1) (độ), ngọn vểnh ra venh. */
    const vuot = (a0, p0, a1, p1, w, d, venh, day) => { if (Math.abs(a1) < 62 && p1 > 78) p1 = 78 + (p1 - 78) * .45; const l = q(), uon = (l - .5) * 9, D = (t) => [lat * (a0 + (a1 - a0) * (t * t * .45 + t * .55) + uon * Math.sin(t * PI * 1.25) * t) * rad, (p0 + (p1 - p0) * t) * rad]; lonToc((t) => { const e = D(t); return tren(e[0], e[1], (day === undefined ? K0[3] : day) + venh * t * t * t); }, (t) => huong(...D(t)), w, d, B.dau, l); };
    /** Chỏm tóc con mọc ở đỉnh đầu (x, z): vươn lên rồi cong ngọn sang một bên (ng), cao h. */
    const chom = (x, z, ng, h, w) => { x *= lat; ng *= lat; const y0 = DY + .1115, l = q(); lonToc((t) => [x + Math.sin(ng) * h * (t * .55 + t * t * .75), y0 + h * (t * 1.15 - .62 * t * t), z - .012 * t * t - .004 * t], () => [.12, .1, 1], w, w * .55, B.dau, l, 9, .9); };
    const xoay = non ? 0 : 1;
    if (xoay) {
      if (!lon && (k === 'ngan' || k === 're')) { chom(-.004, -.020, -.45, .038, .0072); chom(.007, -.024, .50, .032, .0062); chom(.000, -.030, .05, .024, .0050); } /* chỏm tóc vểnh ở xoáy: nghịch ngợm, hết tròn vo như mũ */
      if (k === 'dinh') { // tóc ngắn dựng: lọn nhỏ toả từ xoáy, hàng trước vểnh lên
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 360 + q() * 8, tr = Math.cos(a * rad); vuot(a, 8 + q() * 10, a + 14, (tr > .3 ? 44 : 60) + q() * 10, .0125, .0062, tr > .3 ? .005 + q() * .004 : .002 + q() * .002); }
        for (let i = 0; i < 13; i++) { const a = -66 + i * 11 + q() * 4; vuot(a - 14, 30 + q() * 6, a + 10, 73 + q() * 11, .0115, .0062, .010 + q() * .006); }
        for (let i = 0; i < 20; i++) { const a = 74 + i * 11 + q() * 4; vuot(a, 46, a + 4, 76 + 42 * Math.max(0, -Math.cos(a * rad)) + q() * 6, .0125, .0050, .002, .006); }
      } else if (k === 'ngan' || k === 'xoan') {
        if (k === 'ngan') { for (let i = 0; i < 20; i++) { const a = i * 18 + q() * 8; vuot(a, 5, a + 22, 60, .0190, .0066, .001); }
          [[-54, 86, .017], [-43, 91, .019], [-33, 84, .010], [-22, 92, .021], [-9, 87, .015], [-1, 80, .009], [11, 90, .020], [24, 86, .016], [33, 92, .011], [45, 86, .018]].forEach(([a, e, w], i) => vuot(a - 26, 11 + (i * 5) % 8, a + 7, e, w, .0064, .006 + (i % 3) * .002)); [[-38, 80], [-14, 95], [17, 82], [38, 96]].forEach(([a, e]) => vuot(a - 16, 24, a + 10, e, .0070, .0046, .0125));
          for (let i = 0; i < 18; i++) { const a = 62 + i * 14 + q() * 5; vuot(a, 40, a + 4, 86 + 42 * Math.max(0, -Math.cos(a * rad)) + q() * 5, .0160, .0056, .002, .010); } }
        else for (let i = 0; i < 165; i++) { const y = 1 - i / 165 * 1.42, a = i * 2.39996, az = Math.atan2(Math.sin(a), Math.cos(a)), pol = Math.acos(Math.max(-1, y)); if (pol > bien(az) + .06) continue; const c = tren(az, pol, .004), r = .0056 + q() * .0030, n0 = huong(az, pol), x0 = q() * 6, l = q(), vg = 1.7 + q() * .9, dl = .026 + q() * .014, tr = new T.Vector3(n0[0] * .75 + (q() - .5) * .7, n0[1] * .75 - .50, n0[2] * .75 + (q() - .5) * .7).normalize(), n = [tr.x, tr.y, tr.z], e1 = new T.Vector3(-tr.z, .01, tr.x).normalize(), e2 = tr.clone().cross(e1); // tóc xoăn: mỗi lọn là một vòng lò xo cuộn từ da đầu ra
          const xo = (t) => { const g2 = x0 + t * vg * PI * 2, k2 = r * (.75 + .35 * Math.sin(t * PI)), a2 = Math.cos(g2) * k2, b2 = Math.sin(g2) * k2, h = dl * t; return [c[0] + n0[0] * .007 + e1.x * a2 + e2.x * b2 + n[0] * h, c[1] + n0[1] * .007 + e1.y * a2 + e2.y * b2 + n[1] * h, c[2] + n0[2] * .007 + e1.z * a2 + e2.z * b2 + n[2] * h]; };
          lonToc(xo, (t) => { const g2 = x0 + t * vg * PI * 2; return [e1.x * Math.cos(g2) + e2.x * Math.sin(g2), e1.y * Math.cos(g2) + e2.y * Math.sin(g2), e1.z * Math.cos(g2) + e2.z * Math.sin(g2)]; }, .0056, .0046, B.dau, l, 15, .9); }
      } else if (k === 're') { // rẽ ngôi bên phải
        const ng = 26; for (let i = 0; i < 6; i++) vuot(-14 - i * 9, 26, -40 - i * 8, 76 + (i % 3) * 4, .0150, .0050, .002);
        for (let i = 0; i < 9; i++) { const p0 = 4 + i * 5.4; vuot(ng - i * .4, p0, -62 + i * 5.5, 89 - i * 2.6, .0150, .0074, .004); vuot(ng + 2, p0, 84 - i * 3, 70 - i * 1.2, .0130, .0060, .002); }
        for (let i = 0; i < 19; i++) { const a = 62 + i * 13.2 + q() * 4; vuot(a - 5, 14, a + 5, 86 + 42 * Math.max(0, -Math.cos(a * rad)) + q() * 4, .0185, .0058, .001, .011); }
      } else { // các kiểu tóc nữ: mái thưa chẻ lọn, hai bên ôm mặt
        const mai = k === 'duoi' || kim ? 0 : 1, keo = k === 'duoi' || k === 'bim';
        for (let i = 0; i < 22; i++) { const a = i * 16.4 + q() * 5; vuot(a, 4, a + (keo ? 0 : 5), keo ? 78 + 40 * Math.max(0, -Math.cos(a * rad)) : 92 - 30 * Math.max(0, Math.cos(a * rad)) ** 3 + 34 * em(.35, -.35, Math.cos(a * rad)) + q() * 8, .0190, .0052, 0, .0098); }
                if (mai && k === 'bob') { [[-59, 100, .019], [-47, 96, .021], [-34, 95, .023], [-20, 93, .020], [-7, 94, .023], [8, 92, .019], [21, 95, .023], [35, 94, .020], [48, 98, .021], [60, 101, .018]].forEach(([a, e, w], i) => vuot(a * .42, 9, a, e - 1, w, .0066, .0075 + (i % 2) * .0014)); [[-27, 97], [1, 97], [28, 98]].forEach(([b, e]) => vuot(b * .5, 24, b + 3, e, .0062, .0040, .0115)); } /* mái ngang dày, đuôi mái cúp nhẹ */
        else if (mai && k === 'bim') { [[-50, 97, .018], [-39, 90, .021], [-26, 86, .019], [-13, 87, .022], [0, 84, .017], [12, 88, .021], [25, 91, .019], [38, 95, .018], [52, 100, .015]].forEach(([a, e, w], i) => vuot(a * .3 - 20, 9 + (i % 3) * 3, a + 5, e, w, .0062, .006 + (i % 3) * .002)); [[-32, 94], [8, 93]].forEach(([b, e]) => vuot(b * .4 - 14, 24, b + 8, e, .0062, .0040, .012)); } /* mái ngắn vuốt sang một bên, hở trán */
        else if (mai) { [[-6, 82, .010], [-15, 90, .017], [-25, 93, .020], [-36, 96, .019], [-47, 101, .018], [-58, 107, .015], [7, 84, .012], [16, 91, .018], [27, 93, .020], [38, 97, .018], [49, 102, .017], [59, 108, .014]].forEach(([a, e, w], i) => vuot(a * .26, 8 + (i % 3) * 3, a, e - 1, w, .0060, .006 + (i % 3) * .0014)); [[-20, 97], [21, 98]].forEach(([b, e]) => vuot(b * .4, 24, b + (b < 0 ? -3 : 3), e, .0060, .0040, .011)); } /* mái thưa rẽ giữa, dài dần ra hai bên ôm mặt */
        else { for (let i = 0; i < 7; i++) vuot(12 - i, 10 + i * 5, -62 + i * 9, 95 - i * 3.6, .0140, .0062, .008); for (let i = 0; i < 5; i++) vuot(15, 10 + i * 6, 64 - i * 9, 93 - i * 3.6, .0130, .0058, .006); vuot(8, 26, -10, 90, .0075, .0044, .013); } /* đuôi ngựa: mái rẽ hai bên */
        if (!lon && (k !== 'dai' || kim)) { chom(-.006, -.012, .30, .040, .0052); if (k !== 'bob') chom(.008, -.016, -.55, .028, .0040); }
        [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) vuot(s * (34 + i * 10), 30, s * (66 + i * 8), (lon ? 108 : keo ? 122 : 126) - i * 9, .0105, .0050, .007, .010); }); // tóc mai ôm má, thon ngọn
      }
    }
    if (non && !lon && k !== 'xoan') { const nuT = k === 'bob' || k === 'bim' || k === 'dai' || k === 'duoi'; for (let i = 0; i < 9; i++) vuot(-50 + i * 12.4, 52, -48 + i * 12, 78 + [5, 1, 6, 3, 7, 2, 6, 1, 5][i] - (nuT ? 0 : 3), .0135, .0040, .001, .0035); if (nuT) [-1, 1].forEach((s) => { for (let i = 0; i < 2; i++) vuot(s * (62 + i * 9), 60, s * (68 + i * 8), 122 - i * 8, .0095, .0044, .004, .004); }); else [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) vuot(s * (64 + i * 11), 56, s * (66 + i * 11), 98 - i * 3, .0120, .0040, .001, .003); }); } /* đội mũ: mái và tóc mai ló dưới vành */
    /* chỗ treo lò xo: T bên trái, P bên phải, S sau lưng; mỗi nhánh 2 khớp [x, y, z, y khớp dưới]. cha: khớp nối vào đầu hay ngực */
    const treo = { cha: 'dau', diem: {} };
    /** Lọn dài thả xuống lưng, vai. */
    const tha = (a, tu, dai, w, d, om, ww) => { const l = q(), s = Math.sin(a), c = Math.cos(a), y0 = DY + tu, lac = (q() - .5) * .012; const r = (t) => 1 - om * Math.pow(t, 2.2) + .035 * Math.sin(t * 5 + l * 6);
      lonToc((t) => [s * (lon ? .0905 : .0865) * r(t) * (.80 + .20 * em(0, .30, t)) + lac * t, y0 - dai * t, .002 + c * .1005 * r(t) * (.84 + .16 * em(0, .30, t)) - (c < 0 ? .016 * Math.sin(t * 2.2) : 0)], () => [s, .05, c], w, d, ww(a), l, 12, .85); };
    /** Trọng số một lọn thả: cả lọn theo một nhánh lò xo (trái, phải hoặc lưng). */
    const wL = (y0, y1, y2, day) => (a) => { const n = Math.cos(a) < -.45 ? 'S' : Math.sin(a) > 0 ? 'T' : 'P', b1 = B['toc' + n + '1'], b2 = b1 + 1; return (x, y) => { const t = em(y0, y1, y) * day, t2 = em(y1, y2, y); return [[B.dau, 1 - t], [b1, t * (1 - t2)], [b2, t * t2]]; }; };
    if (k === 'bob') { treo.diem = { T: [.080, 1.12, 0, 1.08], P: [-.080, 1.12, 0, 1.08], S: [0, 1.12, -.085, 1.08] }; for (let v = 0; v < 2; v++) for (let i = 0; i < 25; i++) { const a = 1.10 + (i + v * .5) / 24.5 * (PI * 2 - 2.2); tha(a, .030 - v * .01, .112 + q() * .012 + v * .004, .0175, .0078 - v * .002, .16, wL(1.13, 1.08, 1.04, .8)); } }
    if (k === 'dai') { const D = lon ? .285 : kim ? .30 : .265, A0 = lon ? 1.08 : 1.42; if (lon) treo.cha = 'nguc'; treo.diem = { T: [.082, 1.06, .01, .95], P: [-.082, 1.06, .01, .95], S: [0, 1.06, -.088, .95] }; for (let v = 0; v < 2; v++) for (let i = 0; i < 27; i++) { const a = A0 + (i + v * .5) / 26.5 * (PI * 2 - 2 * A0); tha(a, (lon ? .030 : .066) - v * .014, (D + (lon ? 0 : .036)) * (.90 + .14 * Math.sin(i * 1.7) ** 2) + (Math.cos(a) < 0 ? .02 : 0), .0175, .0078 - v * .002, .16, wL(1.07, .96, .86, .92)); } }
    if (khoi) { treo.diem = { T: [.080, 1.10, -.04, 1.05], P: [-.080, 1.10, -.04, 1.05], S: [0, 1.10, -.085, 1.04] }; for (let v = 0; v < 2; v++) for (let i = 0; i < 17; i++) { const a = 1.85 + (i + v * .5) / 16.5 * (PI * 2 - 3.7); tha(a, -.012 - v * .012, .105 + .035 * Math.sin(i * 2.1) ** 2, .0150, .0070, -.10, wL(1.12, 1.06, 1.0, .85)); } } /* tóc lượn: gáy dài, đuôi hất ra */
    /** Đuôi tóc, bím: vài lọn bện vào nhau quanh một trục cong. */
    const duoi = (x, y, z, dx, dz, dai, r, no, n) => { const b1 = B['toc' + n + '1'], y2 = y - dai * .45; treo.diem[n] = [x, y, z, y2]; const ww = (a, yy) => { const t = em(y + .004, y - .03, yy), t2 = em(y - dai * .25, y - dai * .75, yy); return [[B.dau, 1 - t], [b1, t * (1 - t2)], [b1 + 1, t * t2]]; };
      const tr = (t) => [x + dx * Math.sin(t * 1.6), y - dai * t, z + dz * Math.sin(t * 1.9)], R = (t) => r * (.38 + .62 * em(0, .28, t)) * (1 - .52 * t);
      for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2 + .3, l = q(), dl = .84 + q() * .20, xo = 1.15 + q() * .3; lonToc((t) => { const c = tr(t * dl), e = a + t * xo, k2 = R(t) * (.64 + .10 * Math.sin(i * 2.3)); return [c[0] + Math.sin(e) * k2, c[1], c[2] + Math.cos(e) * k2]; }, (t) => [Math.sin(a + t * xo), .1, Math.cos(a + t * xo)], r * .40, r * .28, ww, l, 10, .5); } /* nhiều lọn mảnh, dài ngắn khác nhau, xoắn nhẹ như tóc buộc thật */
      g.loai = 0; g.hinh(new T.TorusGeometry(r * .50, r * .26, 8, 18), S3.mt(x, y + .002, z, PI / 2 - .3), B.dau, no || '#b8322a'); g.loai = lon ? 2.4 : 2; };
    if (k === 'bim') [-1, 1].forEach((s) => duoi(s * .087, DY - .034, -.026, s * .026, .014, .175, .0275, 0, s > 0 ? 'T' : 'P'));
    if (k === 'duoi') { if (non) duoi(0, DY - .055, -.092, 0, -.020, .20, .027, '#2c2523', 'S'); else duoi(0, DY + .034, -.110, 0, -.040, lon ? .25 : .255, .035, lon ? '#3a3232' : '#b8322a', 'S'); }
    g.loai = 0; return treo;
  }

  /* viền người giấy: vỏ lộn ngược đẩy ra theo pháp tuyến, nét dày gần như đều trên màn hình (xa thì đẩy nhiều hơn), màu là màu chỗ đó pha sẫm như nét bút chì màu */
  let mVien = null;
  function vlVien() {
    if (!mVien) {
      mVien = new T.MeshBasicMaterial({ vertexColors: true, color: '#7d6250', side: T.BackSide });
      mVien.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float chat;').replace('#include <project_vertex>', '#include <project_vertex>\n  { vec3 nV = normalize(normalMatrix * objectNormal); mvPosition.xyz += nV * (clamp(-mvPosition.z * .0014 / projectionMatrix[1][1], .0004, .0015)); gl_Position = chat > 1.5 ? vec4(2., 2., 2., 1.) : projectionMatrix * mvPosition; }'); }; /* tóc (chat 2) và gọng kính (chat 3) không vẽ viền: không bị nét đen chen khe hay cục đen ở ngọn tóc, kính không thành vòng dày. 26/12/2026: nét mảnh còn ~một nửa, gọn như hoạt hình 3D hiện nay */
      mVien.customProgramCacheKey = () => 's3vien5';
    }
    return mVien;
  }
  S3.Dau = { DY, MY, MAI, guong, KIEU_MAT, em, tronMau, docMau, huong, matDau, veMat, doiMat, toc, vlNguoi, vlMat, vlVien };
})(window);
