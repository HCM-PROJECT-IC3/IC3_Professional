/* node js/tu-hoc/__tests__/toan.test.js — trang Tự học Toán: đủ bài, và TÍNH LẠI đáp án từ chính câu hỏi (không dùng lại code ra đề). */
'use strict';
const assert = require('assert');
const { LOP, BAI, motBai } = require('../toan-bai.js');

/** Đọc số viết kiểu Việt Nam, kể cả phân số {a/b} và đơn vị phía sau. Không phải số → NaN. */
function so(s) {
  const t = String(s).replace(/\u00a0(?=\d{3})/g, '').replace(/−/g, '-').replace(/,(?=\d)/g, '.').trim();
  let m = t.match(/^(-?)\{(\d+)\/(\d+)\}$/); if (m) return (m[1] ? -1 : 1) * m[2] / m[3];
  m = t.match(/^(-?\d+(?:\.\d+)?)(?:[\s\u00a0]*(?:cm|dm|m|km|cm²|cm³|km\/giờ))?$/); return m ? +m[1] : NaN;
}
const MU = '⁰¹²³⁴⁵⁶⁷⁸⁹', gan = (a, b) => Math.abs(a - b) < 1e-9;
/** Chữ trong đề → biểu thức JS. */
function tinh(s, x) {
  const e = s.replace(/\u00a0/g, '').replace(/−/g, '-').replace(/(\d),(?=\d)/g, '$1.').replace(/\{(\d+)\/(\d+)\}/g, '($1/$2)').replace(/×/g, '*').replace(/:/g, '/')
    .replace(new RegExp(`[${MU}]+`, 'g'), (c) => `**${[...c].map((k) => MU.indexOf(k)).join('')}`).replace(/√(\d+)/g, 'Math.sqrt($1)').replace(/(\d)x/g, '$1*x').replace(/(\d|\))\(/g, '$1*(').replace(/\bx\b/g, `(${x})`);
  assert(/^[\d\s.+\-*/()Mathsqr]*$/.test(e), 'không đọc được: ' + s);
  return Function(`return ${e.replace(/(^|[^\d)])-(\d+)\*\*/g, '$1-1*$2**')}`)();
}
const soTrong = (s) => (s.replace(/\u00a0/g, '').replace(/−/g, '-').match(/-?\d+(?:,\d+)?/g) || []).map((v) => +v.replace(',', '.'));

/** Tính lại đáp án từ câu chữ; trả về undefined nếu dạng này không có cách tính lại. */
function giai(q) {
  const { hoi } = q; let m; const v = soTrong(hoi);
  if ((m = hoi.match(/^(.+) = \?$/)) && !/x/.test(m[1])) { if (/dư/.test(q.dung[0])) return `${Math.floor(v[0] / v[1])} dư ${v[0] % v[1]}`; if (/[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(q.dung[0])) return { so: tinh(m[1]), doc: tinh }; if (/^\d+ dm|^\d+ m/.test(m[1])) return undefined; return tinh(m[1]); }
  if ((m = hoi.match(/^(.+) = \? cm|^(.+) = \? dm/))) return v[0] * (/ m = \? cm/.test(hoi) ? 100 : 10);
  if ((m = hoi.match(/^Dấu nào đúng\? (.+) … (.+)$/))) { const a = tinh(m[1]), b = tinh(m[2]); return gan(a, b) ? '=' : a > b ? '>' : '<'; }
  if ((m = hoi.match(/^(\S+) bằng bao nhiêu\?$/))) return tinh(m[1]);
  if (/gồm \d+ và mấy/.test(hoi)) return v[0] - v[1];
  if (/chục và .*trăm|trăm, /.test(hoi)) return v[0] * 100 + v[1] * 10 + v[2];
  if (/chục và/.test(hoi)) return v[0] * 10 + v[1];
  if (/chấm tròn/.test(hoi)) return (q.hinh.match(/<circle/g) || []).length;
  if (/của \d+ là bao nhiêu/.test(hoi)) return /%/.test(hoi) ? v[0] / 100 * v[1] : v[2] / v[1];
  if (/^Hình chữ nhật/.test(hoi)) return /Chu vi/.test(hoi) ? v[0] + v[0] + v[1] + v[1] : v[0] * v[1];
  if (/^Trung bình cộng/.test(hoi)) return (v[0] + v[1] + v[2]) / 3;
  if (/^Tổng hai số là/.test(hoi)) return (v[0] + (/Số lớn/.test(hoi) ? v[1] : -v[1])) / 2;
  if (/^Viết/.test(hoi)) return v[0] / v[1];
  if (/^Tam giác có đáy/.test(hoi)) return v[0] * v[1] / 2;
  if (/^Hộp dài/.test(hoi)) return v[0] * v[1] * v[2];
  if (/^Xe đi với/.test(hoi)) return v[0] * v[1]; if (/^Xe đi/.test(hoi)) return v[0] / v[1];
  if (/^ƯCLN/.test(hoi)) { let d = Math.min(...v); while (v[0] % d || v[1] % d) d--; return d; }
  if (/^BCNN/.test(hoi)) { let d = Math.max(...v); while (d % v[0] || d % v[1]) d++; return d; }
  if (/^Tung đồng xu/.test(hoi)) return v[1] / v[0];
  if (/^Tìm x biết/.test(hoi)) return v[0] * v[1] / v[2];
  if (/quyển vở giá/.test(hoi)) return v[1] / v[0] * v[2]; if (/người làm xong/.test(hoi)) return v[0] * v[1] / v[2];
  if (/^Tam giác ABC có góc/.test(hoi)) return 180 - v[0] - v[1];
  if (/song song/.test(hoi)) return /cùng phía/.test(hoi) ? 180 - v[0] : v[0];
  if ((m = hoi.match(/^Tính (.+) khi x = (.+)\.$/))) return tinh(m[1], so(m[2]));
  if ((m = hoi.match(/^Giải phương trình (.+) = (.+)\. Tìm x\.$/))) { for (let x = -50; x <= 50; x++) if (gan(tinh(m[1], x), so(m[2]))) return x; }
  if ((m = hoi.match(/^Cho y = (.+)\. Khi x = (.+) thì/))) return tinh(m[1], so(m[2]));
  if ((m = hoi.match(/^Đường thẳng y = (.+?) (có hệ|cắt)/))) return m[2] === 'cắt' ? tinh(m[1], 0) : tinh(m[1], 1) - tinh(m[1], 0);
  if (/cạnh huyền \d/.test(hoi)) return Math.sqrt(v[0] ** 2 - v[1] ** 2); if (/^Tam giác vuông/.test(hoi)) return Math.hypot(v[0], v[1]);
  if (/đồng dạng/.test(hoi)) return v[2] * v[1] / v[0];
  if (/^Hộp có/.test(hoi)) return v[0] / (v[0] + v[1]);
  if (/^Parabol/.test(hoi)) { const [x, y] = v; return y / x ** 2; }
  if (/^Góc ở tâm/.test(hoi)) return v[0] / 2; if (/^Góc nội tiếp/.test(hoi)) return v[0] * 2;
  if (/vuông tại A/.test(hoi)) return /sin B/.test(hoi) ? v[1] / v[2] : /cos B/.test(hoi) ? v[0] / v[2] : v[1] / v[0];
  if (/^Góc \d+° là/.test(hoi)) return v[0] < 90 ? 'Góc nhọn' : v[0] === 90 ? 'Góc vuông' : v[0] < 180 ? 'Góc tù' : 'Góc bẹt';
  if ((m = hoi.match(/^Phương trình (.+) = 0 có hai nghiệm\. (Tổng|Tích)/))) { const n = nghiem(m[1]); return m[2] === 'Tổng' ? n[0] + n[1] : n[0] * n[1]; }
  return undefined;
}
function nghiem(bt) { const n = []; for (let x = -60; x <= 60; x++) if (gan(tinh(bt, x), 0)) n.push(x); assert.strictEqual(n.length, 2, 'phải có 2 nghiệm nguyên: ' + bt); return n; }

/** Dạng đáp án là chữ: lựa chọn `o` có đúng với đề không? null = không thuộc dạng này. */
function dungChu(q, o) {
  const { hoi } = q; let m;
  if ((m = hoi.match(/^(.+x.*) = \?$/))) return [-3, 2, 5, 11].every((x) => gan(tinh(m[1], x), tinh(o, x)));
  if ((m = hoi.match(/^Giải phương trình (x².+) = 0\.$/))) { const v = soTrong(o).sort((a, b) => a - b); return JSON.stringify(v) === JSON.stringify(nghiem(m[1])); }
  if ((m = hoi.match(/của hệ (\d?)x \+ y = (.+) và x − y = (.+) là gì/))) { const [x, y] = o.slice(1, -1).split('; ').map(so); return gan((+m[1] || 1) * x + y, so(m[2])) && gan(x - y, so(m[3])); }
  if ((m = hoi.match(/^Rút gọn √(\d+)/))) return gan(o.includes('√') ? tinh(o.replace('√', '*√')) : so(o), Math.sqrt(m[1]));
  if ((m = hoi.match(/^√(\d+) nằm giữa/))) { const [a, b] = soTrong(o); return a * a < +m[1] && +m[1] < b * b; }
  if ((m = hoi.match(/^Số nào chia hết cho (\d)/))) return so(o) % m[1] === 0;
  if ((m = hoi.match(/^Phân số nào bằng (.+)\?/))) return gan(so(o), so(m[1]));
  if ((m = hoi.match(/^Hình (trụ|nón|cầu) có r = (\d+) cm(?:, h = (\d+))?/))) { const r = +m[2], h = +m[3], v = m[1] === 'trụ' ? r * r * h : m[1] === 'nón' ? r * r * h / 3 : 4 * r ** 3 / 3; return gan(so(o.replace(/π.*/, '')), v); }
  return null;
}

let soCau = 0; const khongTinh = {};
for (const l of Object.keys(LOP)) {
  assert.strictEqual(BAI[l].length, 8, 'lớp ' + l); assert.strictEqual(LOP[l][LOP[l].length - 1][1], 8);
  BAI[l].forEach((b, i) => {
    const ten = `lớp ${l} bài ${i + 1} (${b.ten})`;
    assert(b.hoc.length === 3 && b.chuanBi && b.thu.hoi, ten);
    if (b.thu.kieu === 'nhom') b.thu.nhom.forEach((g, k) => assert(b.thu.mon.some((x) => x[1] === k && x[2]), `${ten}: nhóm ${g}`));
    for (let k = 0; k < 60; k++) {
      const r = motBai(l, i + 1, `thu:${k}`), het = [r.doan, r.suaLoi, ...r.luyen];
      assert.strictEqual(het.length, 7, `${ten}: đủ 7 câu, có ${het.length}`);
      for (const q of het) {
        const cho = `${ten}: ${q.hoi} → ${q.dung[0]} | ${q.chon.join(' ; ')}`; soCau++;
        assert(!/NaN|undefined|Infinity/.test(JSON.stringify(q)), cho);
        const chon = q === r.suaLoi ? [...q.chon, q.sai] : q.chon;
        assert(chon.length >= 3 && new Set(chon).size === chon.length && chon.includes(q.dung[0]) && q.vi, cho);
        const kq = giai(q), d = q.dung[0];
        if (kq === undefined) {
          const c = chon.map((o) => dungChu(q, o)); if (c[0] === null) { khongTinh[ten] = q.hoi; continue; }
          c.forEach((x, j) => assert.strictEqual(x, chon[j] === d, `${cho} (xem lại "${chon[j]}")`));
        } else if (typeof kq === 'string') assert.strictEqual(d, kq, cho);
        else { const gt = (o) => (typeof kq === 'object' ? tinh(o) : so(o)), v = typeof kq === 'object' ? kq.so : kq; chon.forEach((o) => { assert(!Number.isNaN(gt(o)), `${cho}: không đọc được ${o}`); assert.strictEqual(Math.abs(gt(o) - v) < 1e-9 * Math.max(1, Math.abs(v)), o === d, `${cho} (máy tính lại: ${v}, xem "${o}")`); }); }
      }
    }
  });
}
console.log(`✓ 72 bài Toán, ${soCau} câu, tính lại đáp án đều khớp.`);
console.log('  Dạng xem hình / đọc hàng, không tính lại bằng máy:', Object.keys(khongTinh).join(' · '));
