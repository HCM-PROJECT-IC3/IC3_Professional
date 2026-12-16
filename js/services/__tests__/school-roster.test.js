/* Chạy: node js/services/__tests__/school-roster.test.js — danh sách lớp cho Gọi tên / Sổ đầu bài ở chế độ mã trường. */
'use strict';
const assert = require('assert');
const path = require('path');

let pass = 0;
const store = {};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
global.addEventListener = () => {};
let fetched = 0;
global.fetch = async () => { fetched++; return { json: async () => ({ students: [{ school: 'S', className: 'C', name: 'Công khai' }] }) }; };
const calls = [];
global.EduAppsScript = {
  call: async (a, body, opts) => {
    calls.push([a, body.code || '', !!(opts && opts.auth === false)]);
    if (a === 'mySchoolCodes') return { codes: [{ code: 'AAAAAA' }, { code: 'BBBBBB' }] };
    if (a === 'rosterBySchoolCode' && body.code === 'AAAAAA') return { school: 'TH X', classes: { '4A1': ['An', 'Bình'] } };
    if (a === 'rosterBySchoolCode') return { school: 'TH Y', classes: { '5A1': ['Chi'] } };
    throw new Error('lạ');
  },
};
global.EduBackend = { roster: { mode: 'school-code' } };
global.EduCurrentUser = { uid: 'gv1' };
require(path.join(__dirname, '..', 'school-roster.js'));
const R = global.EduSchoolRoster;

function ok(name, fn) {
  return Promise.resolve().then(fn).then(() => { pass++; console.log('PASS  ' + name); });
}

(async () => {
  await ok('mã trường: lấy theo trường được gán, gộp đúng dạng file cũ, không đọc file công khai', async () => {
    const d = await R.load();
    assert.deepStrictEqual(d.students, [
      { school: 'TH X', className: '4A1', name: 'An' }, { school: 'TH X', className: '4A1', name: 'Bình' },
      { school: 'TH Y', className: '5A1', name: 'Chi' }]);
    assert.strictEqual(fetched, 0);
    assert.deepStrictEqual(calls.map((c) => c[0]), ['mySchoolCodes', 'rosterBySchoolCode', 'rosterBySchoolCode']);
    assert.ok(calls.filter((c) => c[0] === 'rosterBySchoolCode').every((c) => c[2]), 'tra mã không cần token');
  });
  await ok('mở lại trang: dùng bản nhớ trên máy, không gọi máy chủ', async () => {
    calls.length = 0;
    const d = await R.load();
    assert.strictEqual(d.students.length, 3);
    assert.strictEqual(calls.length, 0);
  });
  await ok('tài khoản khác trên cùng máy: bỏ bản của người trước, hỏi lại máy chủ', async () => {
    global.EduCurrentUser = { uid: 'gv2' };
    calls.length = 0;
    await R.load();
    assert.strictEqual(calls[0][0], 'mySchoolCodes');
    assert.strictEqual(JSON.parse(store.edu_school_roster_v1).uid, 'gv2');
  });
  await ok('chế độ cũ public-json: đọc file tĩnh như trước', async () => {
    global.EduBackend.roster.mode = 'public-json';
    const d = await R.load();
    assert.strictEqual(fetched, 1);
    assert.strictEqual(d.students[0].name, 'Công khai');
  });
  console.log('\nTất cả PASS (' + pass + ')');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
