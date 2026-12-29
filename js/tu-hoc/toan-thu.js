/* ============================================================
   js/tu-hoc/toan-thu.js — hoạt động "Thử" của trang Tự học Toán: em kéo thanh, hình và phép tính đổi theo.
   Mỗi kiểu: { thanh: hd => [[tên, nhỏ nhất, lớn nhất, bước, lúc đầu], …], ve: (các số, hd) => [hình SVG, phép tính] }.
   Kéo tới đúng hd.giai là xong. Thêm vào TuHocThu (thu.js) để dùng chung với hoạt động nhóm, thứ tự.
   ============================================================ */
(function () {
  'use strict';
  const H = window.TuHocToanHinh, { f } = window.TuHocToanBai, { N, B, S, Y, C, G } = H.MAU, V = H.V.replace('"5"', '"4"'), svg = H.svg, chu = H.chu;
  const day = (n) => Array.from({ length: n }, (_, i) => i);
  const truc = (x0, y0, k) => `<path d="M10 ${y0}H350M${x0} 8V252" stroke="${N}" stroke-width="3"/>${[-4, -3, -2, -1, 1, 2, 3, 4].map((i) => `<path d="M${x0 + i * k} ${y0 - 5}v10M${x0 - 5} ${y0 - i * k}h10" stroke="${N}" stroke-width="2"/>`).join('')}${chu(x0 + k, y0 + 18, 1, 15)}${chu(x0 - 16, y0 - k, 1, 15)}`;
  /** Bốn mảnh / hai mảnh của phép nhân, tách ở vạch k. */
  const K = {
    tach: { thanh: (h) => [['Số chấm xanh', 0, h.tong, 1, 1]], ve: ([k], h) => [svg(360, 150, day(h.tong).map((i) => `<circle cx="${42 + (i % 5) * 69}" cy="${i > 4 ? 112 : 40}" r="27" fill="${i < k ? B : Y}" ${V}/>`).join('')), `${h.tong} = ${k} + ${h.tong - k}`] },
    tia: {
      thanh: (h) => [['Vị trí', h.min, h.max, h.buoc, h.tu ?? 0]],
      ve: ([v], h) => {
        const n = Math.round((h.max - h.min) / h.buoc), x = (a) => 24 + (a - h.min) / (h.max - h.min) * 432, thua = n > 12;
        const nhan = day(n + 1).filter((i) => !thua || i % 5 === 0).map((i) => { const a = h.min + i * h.buoc; return chu(x(a), 116, f(a), n > 9 && !thua ? 16 : 18); }).join('');
        const cung = h.tu != null && v !== h.tu ? `<path d="M${x(h.tu)} 74Q${(x(h.tu) + x(v)) / 2} ${-10} ${x(v)} 74" fill="none" stroke="${C}" stroke-width="5"/>` : '';
        return [svg(480, 134, `<path d="M10 84H470" ${V}/>${day(n + 1).map((i) => `<path d="M${x(h.min + i * h.buoc)} 74v20" ${V}/>`).join('')}${nhan}${cung}${h.tu != null ? `<circle cx="${x(h.tu)}" cy="84" r="8" fill="${Y}" ${V}/>` : ''}<circle cx="${x(v)}" cy="84" r="12" fill="${C}" ${V}/>`), h.tu != null ? `${f(h.tu)} ${v < h.tu ? '−' : '+'} ${f(Math.abs(v - h.tu))} = ${f(v)}` : f(v)];
      },
    },
    chuc: {
      thanh: (h) => [...(h.giai[0] ? [['Trăm', 0, 9, 1, 0]] : [['Trăm', 0, 0, 1, 0]]), ['Chục', 0, 9, 1, 0], ['Đơn vị', 0, 9, 1, 0]],
      ve: ([a, b, c]) => [svg(480, 130, day(a).map((i) => `<rect x="${8 + (i % 5) * 34}" y="${12 + Math.floor(i / 5) * 56}" width="28" height="48" fill="${C}" stroke="${N}" stroke-width="3"/>`).join('') + day(b).map((i) => `<rect x="${192 + i * 17}" y="14" width="11" height="102" fill="${B}" stroke="${N}" stroke-width="2"/>`).join('') + day(c).map((i) => `<rect x="${362 + (i % 5) * 22}" y="${36 + Math.floor(i / 5) * 24}" width="16" height="16" fill="${Y}" stroke="${N}" stroke-width="2"/>`).join('')), `${a ? a * 100 + ' + ' : ''}${b * 10} + ${c} = ${a * 100 + b * 10 + c}`],
    },
    bang: { thanh: () => [['Số ô mỗi hàng', 1, 10, 1, 2], ['Số hàng', 1, 10, 1, 1]], ve: ([a, b]) => [svg(300, 300, day(a * b).map((i) => `<rect x="${(i % a) * 29 + 5}" y="${Math.floor(i / a) * 29 + 5}" width="29" height="29" fill="${Math.floor(i / a) % 2 ? S : Y}" stroke="${N}" stroke-width="2"/>`).join('')), `${a} × ${b} = ${a * b}`] },
    tachNhan: {
      thanh: (h) => [['Vạch chia', 1, h.a - 1, 1, 3]],
      ve: ([k], h) => { const o = 420 / h.a, c = Math.min(220, o * h.b); return [svg(460, c + 44, `<rect x="20" y="34" width="${k * o}" height="${c}" fill="${S}" ${V}/><rect x="${20 + k * o}" y="34" width="${(h.a - k) * o}" height="${c}" fill="${Y}" ${V}/>${chu(20 + k * o / 2, 16, k, 20)}${chu(20 + (h.a + k) * o / 2, 16, h.a - k, 20)}${chu(20 + k * o / 2, 34 + c / 2, k * h.b, 22)}${chu(20 + (h.a + k) * o / 2, 34 + c / 2, (h.a - k) * h.b, 22)}`), `${h.a} × ${h.b} = ${k * h.b} + ${(h.a - k) * h.b} = ${h.a * h.b}`]; },
    },
    phanSo: {
      thanh: (h) => [['Số ô được tô', 0, h.mau, 1, 0]],
      ve: ([k], h) => { const w = 440 / h.mau, d = h.dich; return [svg(460, d ? 150 : 84, `${day(h.mau).map((i) => `<rect x="${10 + i * w}" y="10" width="${w}" height="60" fill="${i < k ? B : '#fff'}" stroke="${N}" stroke-width="3"/>`).join('')}${d ? day(d[1]).map((i) => `<rect x="${10 + i * 440 / d[1]}" y="88" width="${440 / d[1]}" height="50" fill="${i < d[0] ? Y : '#fff'}" stroke="${N}" stroke-width="3"/>`).join('') : ''}`), `Đã tô {${k}/${h.mau}}`]; },
    },
    dongHo: { thanh: (h) => [['Giờ', 1, 12, 1, 3], h.gioDung ? ['Phút', 0, 0, 1, 0] : ['Phút', 0, 55, 5, 0]], ve: ([g, p]) => [H.dongHo(g, p), `${g} giờ${p ? ` ${p} phút` : ''}`] },
    goc: { thanh: () => [['Độ mở', 10, 180, 5, 40]], ve: ([g]) => [H.goc(g), `${g}°: ${g < 90 ? 'góc nhọn' : g === 90 ? 'góc vuông' : g < 180 ? 'góc tù' : 'góc bẹt'}`] },
    dtTamGiac: { thanh: () => [['Đáy', 2, 12, 1, 4], ['Chiều cao', 2, 8, 1, 3]], ve: ([a, h]) => [svg(400, 230, `<rect x="20" y="${215 - h * 25}" width="${a * 30}" height="${h * 25}" fill="${S}" stroke="${N}" stroke-width="3" stroke-dasharray="9 7"/><path d="M20 215H${20 + a * 30}L${20 + a * 11} ${215 - h * 25}z" fill="${Y}" ${V}/><path d="M${20 + a * 11} ${215 - h * 25}V215" stroke="${C}" stroke-width="4"/>`), `${a} × ${h} : 2 = ${f(a * h / 2)}`] },
    hop: {
      thanh: () => [['Dài', 1, 5, 1, 1], ['Rộng', 1, 5, 1, 1], ['Cao', 1, 4, 1, 1]],
      ve: ([a, b, c]) => {
        const u = 30, P = (x, y, z) => [180 + (x - y) * u * 0.866, 130 + (x + y) * u * 0.5 - z * u].map((q) => q.toFixed(1)).join(' '), m = (mau, ...p) => `<path d="M${p.map((q) => P(...q)).join('L')}z" fill="${mau}" stroke="${N}" stroke-width="3" stroke-linejoin="round"/>`;
        let s = ''; day(c).forEach((z) => { day(a).forEach((x) => { s += m(z % 2 ? Y : B, [x, b, z], [x + 1, b, z], [x + 1, b, z + 1], [x, b, z + 1]); }); day(b).forEach((y) => { s += m(z % 2 ? C : G, [a, y, z], [a, y + 1, z], [a, y + 1, z + 1], [a, y, z + 1]); }); }); day(a).forEach((x) => day(b).forEach((y) => { s += m(S, [x, y, c], [x + 1, y, c], [x + 1, y + 1, c], [x, y + 1, c]); }));
        return [svg(360, 290, s), `${a} × ${b} × ${c} = ${a * b * c} khối`];
      },
    },
    tamGiac: {
      thanh: () => [['Góc A', 30, 80, 5, 30], ['Góc B', 30, 80, 5, 40]],
      ve: ([a, b]) => { const r = Math.PI / 180, h = 300 / (1 / Math.tan(a * r) + 1 / Math.tan(b * r)), cao = Math.min(1, 210 / h), w = 300 * cao, x = 180 - w / 2, y = 236, cx = x + h * cao / Math.tan(a * r); return [svg(360, 262, `<path d="M${x} ${y}H${x + w}L${cx.toFixed(1)} ${(y - h * cao).toFixed(1)}z" fill="${S}" ${V}/>${chu(x - 14, y, 'A')}${chu(x + w + 14, y, 'B')}${chu(cx, y - h * cao - 13, 'C')}`), `${a}° + ${b}° + ${180 - a - b}° = 180°`]; },
    },
    vuong: { thanh: () => [['Cạnh', 1, 12, 1, 3]], ve: ([a]) => [svg(260, 260, `<rect x="10" y="10" width="${a * 20}" height="${a * 20}" fill="${Y}" ${V}/>${day(a - 1).map((i) => `<path d="M${30 + i * 20} 10v${a * 20}M10 ${30 + i * 20}h${a * 20}" stroke="${N}" stroke-width="1"/>`).join('')}`), `${a}² = ${a * a}, vậy √${a * a} = ${a}`] },
    vuongTong: { thanh: () => [['a', 2, 8, 1, 4]], ve: ([a]) => { const x = a * 26, y = 260 - x; return [svg(290, 290, `<rect x="24" y="24" width="${x}" height="${x}" fill="${S}" ${V}/><rect x="${24 + x}" y="24" width="${y}" height="${x}" fill="${Y}" ${V}/><rect x="24" y="${24 + x}" width="${x}" height="${y}" fill="${Y}" ${V}/><rect x="${24 + x}" y="${24 + x}" width="${y}" height="${y}" fill="${C}" ${V}/>${chu(24 + x / 2, 24 + x / 2, 'a²')}${chu(24 + x + y / 2, 24 + x / 2, 'ab')}${chu(24 + x / 2, 24 + x + y / 2, 'ab')}${chu(24 + x + y / 2, 24 + x + y / 2, 'b²')}${chu(24 + x / 2, 11, 'a')}${chu(24 + x + y / 2, 11, 'b')}`), '(a + b)² = a² + 2ab + b²']; } },
    pitago: { thanh: () => [['Cạnh góc vuông thứ nhất', 3, 9, 1, 3], ['Cạnh góc vuông thứ hai', 3, 12, 1, 5]], ve: ([a, b]) => { const c2 = a * a + b * b, c = Math.sqrt(c2), k = Number.isInteger(c); return [svg(340, 240, `<path d="M30 210H${30 + b * 23}L30 ${210 - a * 21}z" fill="${S}" ${V}/><path d="M30 190h20v20" fill="none" ${V}/>${chu(14, 210 - a * 10.5, a)}${chu(30 + b * 11.5, 228, b)}`), `${a}² + ${b}² = ${c2}, cạnh huyền ${k ? '=' : '≈'} ${f(k ? c : Math.round(c * 100) / 100)}`]; } },
    duong: { thanh: () => [['a', -3, 3, 1, 1], ['b', -4, 4, 1, 0]], ve: ([a, b]) => [svg(360, 260, `${truc(180, 130, 28)}<path d="M${180 - 5 * 28} ${130 - (-5 * a + b) * 28}L${180 + 5 * 28} ${130 - (5 * a + b) * 28}" stroke="${B}" stroke-width="6"/><circle cx="180" cy="${130 - b * 28}" r="8" fill="${C}" ${V}/>`), a ? `y = ${a === 1 ? '' : a === -1 ? '−' : f(a)}x${b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b)}` : ''}` : `y = ${f(b)}`] },
    parabol: { thanh: () => [['a', -3, 3, 1, 1]], ve: ([a]) => [svg(360, 260, `${truc(180, 130, 28)}<path d="M${day(41).map((i) => { const x = -4 + i * 0.2; return `${(180 + x * 28).toFixed(1)} ${(130 - a * x * x * 28).toFixed(1)}`; }).join('L')}" fill="none" stroke="${B}" stroke-width="6"/>`), a ? `y = ${a === 1 ? '' : a === -1 ? '−' : f(a)}x²` : 'y = 0 (không phải hàm bậc hai)'] },
    noiTiep: { thanh: () => [['Vị trí của M', 20, 160, 10, 60]], ve: ([g]) => { const p = (z) => H.cuc(180, 130, 108, z), A = p(220), Bz = p(320), M = p(g), l = (...q) => 'M' + q.map((z) => z.join(' ')).join('L'); return [svg(360, 262, `<circle cx="180" cy="130" r="108" fill="#fff" ${V}/><path d="${l(A, [180, 130], Bz)}" fill="none" stroke="${C}" stroke-width="5" stroke-dasharray="10 7"/><path d="${l(A, M, Bz)}" fill="none" stroke="${B}" stroke-width="6" stroke-linejoin="round"/>${[A, Bz, M, [180, 130]].map((z) => `<circle cx="${z[0]}" cy="${z[1]}" r="7" fill="${N}"/>`).join('')}${chu(A[0] - 16, A[1] + 10, 'A')}${chu(Bz[0] + 16, Bz[1] + 10, 'B')}${chu(...H.cuc(180, 130, 121, g), 'M')}${chu(180, 112, 'O')}`), 'Góc ở tâm 100°, góc M = 50°']; } },
    tru: { thanh: () => [['Bán kính r', 1, 5, 1, 1], ['Chiều cao h', 1, 7, 1, 2]], ve: ([r, h]) => { const x = r * 26, y = h * 24, d = 215; return [svg(320, 250, `<path d="M${160 - x} ${d - y}V${d}A${x} ${x * 0.2} 0 0 0 ${160 + x} ${d}V${d - y}" fill="${S}" ${V}/><ellipse cx="160" cy="${d - y}" rx="${x}" ry="${x * 0.2}" fill="${Y}" ${V}/><path d="M160 ${d - y}h${x}" stroke="${C}" stroke-width="5"/>`), `V = π × ${r}² × ${h} = ${r * r * h}π`]; } },
  };

  const chuPS = (s) => window.TuHocMon.chu(s);
  for (const k of Object.keys(K)) {
    window.TuHocThu.them(k, (o, hd, xong) => {
      const T = K[k].thanh(hd); let roi = false;
      o.innerHTML = `<div class="th-hinh th-toan"></div><p class="th-phep" role="status"></p>${T.map((t) => `<label class="th-nhan"${t[1] === t[2] ? ' hidden' : ''}><span></span><input type="range" min="${t[1]}" max="${t[2]}" step="${t[3]}" value="${t[4]}"></label>`).join('')}<p class="th-loi" role="status"></p>`;
      const I = [...o.querySelectorAll('input')], L = [...o.querySelectorAll('.th-nhan span')], loi = o.querySelector('.th-loi');
      const ve = () => {
        const v = I.map((x) => Math.round(+x.value * 100) / 100), [hinh, phep] = K[k].ve(v, hd);
        o.querySelector('.th-toan').innerHTML = hinh; o.querySelector('.th-phep').innerHTML = chuPS(phep); L.forEach((x, i) => { x.textContent = `${T[i][0]}: ${f(v[i])}`; });
        const dat = v.every((x, i) => x === hd.giai[i]); loi.innerHTML = dat ? '✓ ' + chuPS(hd.xong) : ''; loi.className = 'th-loi' + (dat ? ' dung' : '');
        if (dat && !roi) { roi = true; xong(); }
      };
      I.forEach((x) => { x.oninput = ve; }); ve();
    });
  }

  window.TuHocThu.them('dongXu', (o, hd, xong) => {
    let n = 0, ng = 0, roi = false;
    o.innerHTML = `<div class="th-hinh th-toan"></div><p class="th-phep" role="status"></p><div class="th-nut"><button type="button" data-k="1">Tung 1 lần</button><button type="button" data-k="10">Tung 10 lần</button><button type="button" data-k="100">Tung 100 lần</button></div><p class="th-loi" role="status"></p>`;
    const ve = () => {
      const p = n ? ng / n : 0; o.querySelector('.th-toan').innerHTML = svg(420, 120, `<rect x="10" y="24" width="400" height="56" fill="#fff" ${V}/><rect x="10" y="24" width="${400 * p}" height="56" fill="${B}" ${V}/><path d="M210 12v80" stroke="${C}" stroke-width="4" stroke-dasharray="8 6"/>${chu(210, 108, 'một nửa', 16)}`);
      o.querySelector('.th-phep').textContent = n ? `${ng} lần ngửa trên ${n} lần tung, khoảng ${f(Math.round(p * 1000) / 10)}%` : 'Chưa tung lần nào';
    };
    o.querySelector('.th-nut').onclick = (e) => {
      const k = +e.target.closest('button')?.dataset.k; if (!k) return; for (let i = 0; i < k; i++) { n++; if (Math.random() < 0.5) ng++; } ve();
      const l = o.querySelector('.th-loi'); l.className = 'th-loi' + (n >= 100 ? ' dung' : ''); l.textContent = n < 100 ? 'Tung ít thì tỉ lệ còn lệch nhiều. Em tung thêm cho đủ 100 lần.' : '✓ Tung càng nhiều, tỉ lệ thường càng gần một nửa.';
      if (n >= 100 && !roi) { roi = true; xong(); }
    };
    ve();
  });
})();
