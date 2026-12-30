/* Bản chụp danh sách học sinh dùng chung giữa các máy Admin (js/services/roster-cache-service.js § publishSnapshot).
   Chạy: node js/services/__tests__/roster-snapshot.test.js — Firestore giả, đếm từng lượt đọc/ghi. */
'use strict';
const assert = require('assert');

globalThis.window = globalThis;
let now = 1.8e12;
Date.now = () => now;
class Ts {
  constructor(s, n) { this.seconds = s; this.nanoseconds = n; }
  static fromMillis(ms) { return new Ts(Math.floor(ms / 1000), (ms % 1000) * 1e6); }
}
const sau = (a, b) => !!a && (a.seconds - b.seconds || a.nanoseconds - b.nanoseconds) > 0;
const giay = () => Math.floor(now / 1000);
globalThis.firebase = { firestore: { Timestamp: Ts, FieldPath: { documentId: () => '__id' }, FieldValue: { serverTimestamp: () => new Ts(giay(), 0) } } };

const kho = { students_roster: new Map(), roster_snapshots: new Map() };
let doc = 0;
let ghi = 0;
let tuChoi = false;
const luotDoc = () => { const n = doc; doc = 0; return n; };
const chan = (ten) => { if (tuChoi && ten === 'roster_snapshots') throw Object.assign(new Error('từ chối'), { code: 'permission-denied' }); };
const dat = (ten, id, d, o) => {
  const cu = (o && o.merge && kho[ten].get(id)) || {};
  const moi = { ...cu, ...d };
  if (cu.ids && d.ids) moi.ids = { ...cu.ids, ...d.ids };
  ghi++;
  kho[ten].set(id, moi);
};
const khop = (d, f, o, v) => {
  if (o === '==') return d[f] === v;
  if (o === '!=') return d[f] !== undefined && d[f] !== v;
  return sau(d[f], v);
};
function truyVan(ten, loc = [], gioiHan = Infinity, tu = null) {
  return {
    where: (f, o, v) => truyVan(ten, loc.concat([[f, o, v]]), gioiHan, tu),
    orderBy: () => truyVan(ten, loc, gioiHan, tu),
    limit: (n) => truyVan(ten, loc, n, tu),
    startAfter: (id) => truyVan(ten, loc, gioiHan, id),
    doc: (id) => ({ ten, id, set: async (d, o) => { chan(ten); dat(ten, id, d, o); } }),
    get: async () => {
      chan(ten);
      const ds = [...kho[ten]].filter(([, d]) => loc.every(([f, o, v]) => khop(d, f, o, v)))
        .sort((a, b) => (a[0] < b[0] ? -1 : 1)).filter(([id]) => tu === null || id > tu).slice(0, gioiHan);
      doc += Math.max(1, ds.length);
      return { metadata: { fromCache: false }, docs: ds.map(([id, d]) => ({ id, data: () => ({ ...d }) })) };
    },
  };
}
globalThis.EduFirebase = {
  countSnap() {},
  db: {
    collection: (ten) => truyVan(ten),
    batch: () => {
      const viec = [];
      return { set: (r, d) => viec.push([r, d]), commit: async () => { chan('roster_snapshots'); viec.forEach(([r, d]) => dat(r.ten, r.id, d)); } };
    },
  },
};
require('../../models/school.model.js');

/** Mỗi lần gọi = một máy khác: bản đệm trống, mô-đun nạp mới. */
function mayMoi() {
  const nho = new Map();
  globalThis.EduDataCache = {
    getAsync: async (k, giu, cu) => { const e = nho.get(k); return e && (cu || now <= e.het) ? JSON.parse(JSON.stringify(e.v)) : null; },
    setAsync: async (k, v, ttl) => { nho.set(k, { v, het: now + ttl }); },
  };
  delete require.cache[require.resolve('../roster-cache-service.js')];
  require('../roster-cache-service.js');
  return globalThis.EduRosterCache;
}
const cho = () => new Promise((r) => setTimeout(r, 20));

(async () => {
  for (let i = 0; i < 2800; i++) {
    kho.students_roster.set('hs' + String(i).padStart(4, '0'), {
      name: 'Nguyễn Thị Mẫu ' + i + ' 😀', school: 'TH Mẫu', schoolId: 'th-mau', className: '4A' + (i % 9),
      status: i % 100 ? 'active' : 'inactive', teacherName: 'Giáo viên Mẫu', updatedAt: new Ts(giay() - 1e6 + i, 7),
    });
  }
  const dangHoc = 2772;

  let R = mayMoi();
  let ds = await R.activeAll();
  await cho();
  const dau = luotDoc();
  const soPhan = ghi;
  assert.strictEqual(ds.length, dangHoc);
  assert(dau >= dangHoc && dau < dangHoc + 5, 'máy đầu tiên đọc toàn bộ: ' + dau);
  assert(soPhan >= 2 && soPhan <= 6, 'cất thành vài document: ' + soPhan);
  for (const [, d] of kho.roster_snapshots) assert(Buffer.byteLength(d.data) < 1000000, 'mỗi phần dưới 1 MiB');

  R = mayMoi();
  ghi = 0;
  ds = await R.activeAll();
  await cho();
  const hai = luotDoc();
  assert.strictEqual(ds.length, dangHoc);
  assert(hai <= soPhan + 2, `máy thứ hai phải dùng bản chụp: ${hai} lượt`);
  assert.strictEqual(ghi, 0, 'máy thứ hai không ghi gì');
  assert.strictEqual(ds.find((s) => s.id === 'hs0001').name, 'Nguyễn Thị Mẫu 1 😀');

  // Sau khi chụp: 1 em đổi lớp, 1 em nghỉ, 1 em mới, 1 em bị xoá hẳn, 1 em xoá rồi thêm lại
  now += 7200e3;
  const sua = (id, d) => kho.students_roster.set(id, { ...kho.students_roster.get(id), ...d, updatedAt: new Ts(giay(), 0) });
  sua('hs0001', { className: '5B' });
  sua('hs0002', { status: 'inactive' });
  sua('moi', { name: 'Em mới', status: 'active' });
  kho.students_roster.delete('hs0003');
  await R.markDeleted(['hs0003']); // xoá nhiều: nhận cả mảng, 1 lượt ghi
  const giu = kho.students_roster.get('hs0004');
  kho.students_roster.delete('hs0004');
  await R.markDeleted('hs0004');
  now += 5000;
  kho.students_roster.set('hs0004', { ...giu, updatedAt: new Ts(giay(), 0) });
  R = mayMoi();
  luotDoc();
  ds = await R.activeAll();
  await cho();
  assert(luotDoc() <= soPhan + 8);
  assert.strictEqual(ds.find((s) => s.id === 'hs0001').className, '5B');
  const dung = [...kho.students_roster].filter(([, d]) => d.status === 'active').map(([id]) => id).sort();
  assert.deepStrictEqual(ds.map((s) => s.id).sort(), dung, 'khớp đúng máy chủ');

  // Trang Quản lý lớp (cần cả em đã nghỉ) trên máy mới
  R = mayMoi();
  luotDoc();
  const nen = await R.deltaFrom(await R.seedAllStatuses(), null, 'thử');
  assert.strictEqual(nen.students.length, kho.students_roster.size);
  assert(luotDoc() < 60, 'chỉ đọc bản chụp và em đã nghỉ');

  // Lẫn hai bản, thiếu phần, quá hạn, bị từ chối, tắt công tắc → đọc toàn bộ như trước, vẫn đủ dữ liệu
  const that = kho.roster_snapshots.get('phan-1');
  kho.roster_snapshots.set('phan-1', { ...that, gen: 'khac' });
  assert.strictEqual(await mayMoi().readSnapshot(), null, 'lẫn hai bản');
  kho.roster_snapshots.delete('phan-1');
  assert.strictEqual(await mayMoi().readSnapshot(), null, 'thiếu phần');
  kho.roster_snapshots.set('phan-1', that);
  assert(await mayMoi().readSnapshot(), 'đủ phần thì dùng được');
  tuChoi = true;
  const canhBao = console.warn;
  console.warn = () => {};
  luotDoc();
  ds = await mayMoi().activeAll();
  await cho();
  console.warn = canhBao;
  tuChoi = false;
  assert.strictEqual(ds.length, dung.length);
  assert(luotDoc() >= dung.length, 'bị từ chối: đọc như trước');
  now += 14 * 864e5;
  assert.strictEqual(await mayMoi().readSnapshot(), null, 'quá 14 ngày');
  globalThis.EduBackend = { rosterDeltaSync: false };
  assert.strictEqual(await mayMoi().readSnapshot(), null, 'tắt công tắc');
  console.log(`PASS Bản chụp danh sách: máy đầu ${dau} lượt đọc + ${soPhan} lượt ghi, máy sau ${hai} lượt đọc (trước đây ${dau})`);
})().catch((e) => { console.error(e); process.exit(1); });
