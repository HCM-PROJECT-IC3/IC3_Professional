/* node js/arena/__tests__/arena-toa-nha-core.test.js — mặt bằng, va chạm, tìm đường của toà nhà 4 tầng */
'use strict';
const assert = require('assert'); const K = require('../arena-toa-nha-core.js');
let dem = 0; const ok = (d, t) => { assert.ok(d, t); dem++; };
const loi = [];

// Phòng: đủ loại đã hứa, không chồng nhau, đồ nằm gọn trong phòng
['lop', 'tin', 'stem', 'khoahoc', 'amnhac', 'mithuat', 'thuvien', 'yte', 'cantin', 'nhaan', 'thethao', 'hoitruong'].forEach((l) => ok(K.PHONG.some((p) => p.loai === l), `thiếu phòng ${l}`));
ok(K.PHONG.filter((p) => p.loai === 'lop').length >= 8, 'ít lớp học'); ok(new Set(K.PHONG.map((p) => p.id)).size === K.PHONG.length, 'trùng mã phòng');
K.PHONG.forEach((a) => K.PHONG.forEach((b) => { if (a !== b && a.tang === b.tang && a.x0 < b.x1 - .01 && b.x0 < a.x1 - .01 && a.z0 < b.z1 - .01 && b.z0 < a.z1 - .01) loi.push(`${a.id} chồng ${b.id}`); }));
K.PHONG.forEach((p) => K.doDac(p.id).forEach((a) => { if (a.r[0] < p.x0 - .02 || a.r[2] > p.x1 + .02 || a.r[1] < p.z0 - .02 || a.r[3] > p.z1 + .02) loi.push(`${p.id}: ${a.loai} lòi ra ngoài phòng ${a.r.map((v) => v.toFixed(2))}`); }));
/* đồ đứng trên sàn không đè lên nhau */
const de = (a, b) => a.r[0] < b.r[2] - .03 && b.r[0] < a.r[2] - .03 && a.r[1] < b.r[3] - .03 && b.r[1] < a.r[3] - .03;
const xetDe = (id) => { const d = K.doDac(id).filter((a) => !a.treo); d.forEach((a, i) => d.slice(i + 1).forEach((b) => { if (de(a, b)) loi.push(`${id} (${K.kieuXep(id)}): ${a.loai} đè ${b.loai}`); })); };
K.PHONG.forEach((p) => xetDe(p.id));

// Từ sân vào được mọi phòng và từ mọi phòng ra được sân, bằng cả hai loại thang
const san = { x: 0, z: 15, tang: 1 };
const chamTuong = (d) => d.doan.every((s) => s.ds.every(([x, z]) => K.can(s.tang).every((r) => { const nx = Math.max(r[0], Math.min(r[2], x)), nz = Math.max(r[1], Math.min(r[3], z)); return Math.hypot(x - nx, z - nz) >= K.R - .02; })));
K.PHONG.forEach((p) => { const c = K.truocCua(p.id); ['bo', 'may'].forEach((cach) => { const v = K.duong(san, c, cach), r = K.duong(c, san, cach); if (!v || !r) loi.push(`không có đường tới ${p.id} (${cach})`); else if (!chamTuong(v)) loi.push(`đường tới ${p.id} xuyên tường`); else { const e = v.doan[v.doan.length - 1].ds.slice(-1)[0]; if (Math.hypot(e[0] - c.x, e[1] - c.z) > .6) loi.push(`${p.id}: cửa bị chặn, dừng cách ${Math.hypot(e[0] - c.x, e[1] - c.z).toFixed(1)} m`); } }); });
// Mỗi thiết bị đều tới gần được; mỗi ghế có lối vào, cả ba kiểu xếp bàn
let soTB = 0; K.PHONG.forEach((p) => K.thietBi(p.id).forEach((t) => { soTB++; ok(t.ten && t.chu && t.nhom, `${t.id} thiếu chữ`); const d = K.duong(K.truocCua(p.id), { x: t.dx, z: t.dz, tang: p.tang }); const e = d && d.doan[0].ds.slice(-1)[0]; if (!e || Math.hypot(e[0] - t.dx, e[1] - t.dz) > .3 || Math.hypot(t.x - t.dx, t.z - t.dz) > 3.4) loi.push(`${t.id} không tới gần được`); }));
ok(soTB > 100, 'ít thiết bị');
ok(K.thietBi('3a').length >= 8, 'lớp học phải có ít nhất 8 thiết bị');
Object.keys(K.KIEU).forEach((k) => { ok(K.datXep('3a', k), k); const g = K.ghe('3a'); ok(g.length >= 22, `${k}: ${g.length} chỗ`); xetDe('3a'); g.forEach((c) => { const e = K.gan(2, c.x, c.z); if (!e || Math.hypot(e[0] - c.x, e[1] - c.z) > .7) loi.push(`${k}: ghế ${c.so} bị kẹt`); else if (!K.trongTang(2, ...Object.values(K.truocCua('3a')).slice(0, 2), c.x, c.z)) loi.push(`${k}: không ra được ghế ${c.so}`); }); });
ok(!K.datXep('3a', 'tron') && !K.datXep('thuvien', 'u'), 'kiểu lạ phải bị từ chối'); K.datXep('3a', 'day');
ok(K.ghe('tin1').length === 24, 'phòng máy 24 chỗ'); ok(K.ghe('nhaan').length === 0, 'nhà ăn không có sơ đồ chỗ');

// Thang bộ: đi lên rồi đi xuống, cao độ liền mạch, đúng tầng
const p = { x: -3.95, z: -2.55, y: 0 }; let buoc = 0;
const theo = (ds) => ds.forEach(([x, z]) => { for (let i = 0; i < 400; i++) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .04) break; const y = p.y, s = Math.min(.05, d); K.di(p, dx / d * s, dz / d * s); buoc = Math.max(buoc, Math.abs(p.y - y)); } });
for (let t = 1; t < K.TANG; t++) { theo(K.buocThang(true)); ok(K.tangCua(p.y) === t + 1 && Math.abs(p.y - t * K.H) < .001, `lên tầng ${t + 1}: y=${p.y}`); theo([[-3.95, -2.55]]); }
theo([[-3.95, -6]]); ok(Math.abs(p.y - 3 * K.H) < .001 && p.z > -3.3, 'tầng 4 không lên thêm được');
theo([[-1.7, -2.55]]); for (let t = K.TANG; t > 1; t--) { theo(K.buocThang(false)); ok(K.tangCua(p.y) === t - 1, `xuống tầng ${t - 1}`); theo([[-1.7, -2.55]]); }
theo([[-1.7, -6]]); ok(p.y === 0 && p.z > -3.3, 'tầng 1 không xuống thêm được'); ok(buoc < .06, `thang giật ${buoc}`);

// Không xuyên tường khi chạy nhanh; đứng đâu cũng biết mình ở đâu
{ let h = 7; const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647; K.PHONG.forEach((q) => { const c = K.truocCua(q.id), v = { x: c.x, z: c.z, y: (q.tang - 1) * K.H }; for (let i = 0; i < 400; i++) { const a = rnd() * 6.283; for (let j = 0; j < 6; j++) K.di(v, Math.cos(a) * .3, Math.sin(a) * .3); } if (v.x < K.X0 || v.x > K.GYM || v.z < -K.SAU || v.z > K.SAN.z1 || !K.oDau(v.x, v.z, v.y)) loi.push(`${q.id}: lọt ra ngoài ${JSON.stringify(v)}`); }); }
ok(K.oDau(0, 15, 0).id === 'san' && K.oDau(-20, -6, K.H).id === '3a' && K.oDau(10, 0, K.H).id === 'hl' && K.oDau(-3, -6, 1).id === 'thang', 'nhận sai chỗ đứng');
ok(K.tia(2, -20, 0, 0, -1, 9) < 2 && K.tia(2, -20, 0, 1, 0, 9) === 9, 'máy quay xuyên tường');
ok(K.duong(san, K.truocCua('3a')).cach === 'bo' && K.duong(san, K.truocCua('5a')).cach === 'may', 'chọn thang chưa hợp');

// Sơ đồ, tìm phòng
for (let t = 1; t <= K.TANG; t++) { const s = K.svg(t, { em: { x: 0, z: 0, q: 0 }, duong: K.duong(san, K.truocCua('5a')) }); ok(K.cuaTang(t).every((q) => s.includes(`data-ph="${q.id}"`)) && !/NaN|undefined/.test(s), `sơ đồ tầng ${t}`); }
ok((K.svgLop('3a', 5).match(/data-ghe=/g) || []).length === 24 && K.svgLop('3a', 5).includes('chỗ của em'), 'sơ đồ lớp'); ok(K.tim('can tin').length === 1 && K.tim('Tin học').length >= 2 && K.tim('đoàn')[0].id === 'doandoi', 'tìm không dấu');
assert.deepStrictEqual(loi, []);
console.log(`arena-toa-nha-core: ${dem} kiểm tra đạt, ${K.PHONG.length} phòng, ${soTB} thiết bị`);
