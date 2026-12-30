/* Kiểm thử firestore.rules trên Firestore emulator — quyền THẬT, không phải kiểm tra regex.
   Chạy (cần Java 21): cd tests/firestore-rules && npm install && npm test
   Trọng tâm: không truy cập chéo trường, không tự nâng quyền, school_admin, chuyển tiếp tên → schoolId,
   các collection đã đóng ghi. Dữ liệu mẫu ghi bằng withSecurityRulesDisabled trước mỗi test. */
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import {
  assertFails, assertSucceeds, initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';

let env;

const USERS = {
  admin1: { role: 'admin', approved: true, name: 'Admin', email: 'a@x' },
  coordA: { role: 'coordinator', approved: true, schools: ['THCS A'], name: 'Điều phối A', email: 'c@x' },
  schoolAdminA: { role: 'school_admin', approved: true, schools: ['THCS A'], schoolIds: ['thcs-a'], name: 'QT A', email: 's@x' },
  // Hồ sơ đã chuyển hẳn sang schoolId (không còn tên trường)
  schoolAdminIdOnly: { role: 'school_admin', approved: true, schools: [], schoolIds: ['thcs-a'], name: 'QT A2', email: 's2@x' },
  teacherA: { role: 'teacher', approved: true, schools: ['THCS A'], name: 'GV A', email: 't@x' },
  teacherPending: { role: 'teacher', approved: false, name: 'GV chờ', email: 'p@x' },
  tcoord: { role: 'teaching_coordinator', approved: true, name: 'ĐP GV', email: 'tc@x' },
};

const db = (uid) => (uid ? env.authenticatedContext(uid).firestore() : env.unauthenticatedContext().firestore());

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ic3',
    firestore: { rules: readFileSync(new URL('../../firebase/firestore.rules', import.meta.url), 'utf8') },
  });
});

after(async () => { if (env) await env.cleanup(); });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const fs = ctx.firestore();
    for (const [uid, data] of Object.entries(USERS)) await setDoc(doc(fs, 'users', uid), data);
    await setDoc(doc(fs, 'students_roster', 's1'), { name: 'An', className: '6A', school: 'THCS A', schoolId: 'thcs-a', teacherId: 'teacherA', status: 'active' });
    await setDoc(doc(fs, 'students_roster', 's2'), { name: 'Bình', className: '6A', school: 'THCS B', schoolId: 'thcs-b', teacherId: 'other', status: 'active' });
    // Bản ghi cũ chưa ghi bù schoolId
    await setDoc(doc(fs, 'students_roster', 's3'), { name: 'Chi', className: '6B', school: 'THCS A', teacherId: 'other', status: 'active' });
    await setDoc(doc(fs, 'quiz_results', 'r1'), { studentSchool: 'THCS A', studentName: 'An', score: 80 });
    await setDoc(doc(fs, 'quiz_results', 'r2'), { studentSchool: 'THCS B', studentName: 'Bình', score: 60 });
    await setDoc(doc(fs, 'schools', 'thcs-a'), { name: 'THCS A', status: 'active' });
    await setDoc(doc(fs, 'schools', 'thcs-b'), { name: 'THCS B', status: 'active' });
    await setDoc(doc(fs, 'questions', 'q1'), { question: 'cũ' });
  });
});

describe('users — không tự nâng quyền', () => {
  const selfProfile = (role, approved, extra = {}) => Object.assign({
    name: 'Mới', email: 'new@x', role, approved, requestedRole: role, createdAt: serverTimestamp(),
  }, extra);

  test('tự đăng ký học sinh / giáo viên chờ duyệt: được', async () => {
    await assertSucceeds(setDoc(doc(db('new1'), 'users', 'new1'), selfProfile('student', true)));
    await assertSucceeds(setDoc(doc(db('new2'), 'users', 'new2'), selfProfile('teacher', false)));
  });
  test('tự đăng ký admin / school_admin / coordinator / giáo viên đã duyệt: bị chặn', async () => {
    await assertFails(setDoc(doc(db('new3'), 'users', 'new3'), selfProfile('admin', true)));
    await assertFails(setDoc(doc(db('new4'), 'users', 'new4'), selfProfile('school_admin', true)));
    await assertFails(setDoc(doc(db('new5'), 'users', 'new5'), selfProfile('coordinator', true)));
    await assertFails(setDoc(doc(db('new6'), 'users', 'new6'), selfProfile('teacher', true)));
  });
  test('tự đăng ký kèm schools/schoolIds: bị chặn', async () => {
    await assertFails(setDoc(doc(db('new7'), 'users', 'new7'), selfProfile('teacher', false, { schoolIds: ['thcs-b'] })));
  });
  test('tự sửa tên: được; tự sửa role / schools / schoolIds: bị chặn', async () => {
    await assertSucceeds(updateDoc(doc(db('teacherA'), 'users', 'teacherA'), { name: 'Tên mới' }));
    await assertFails(updateDoc(doc(db('teacherA'), 'users', 'teacherA'), { role: 'admin' }));
    await assertFails(updateDoc(doc(db('teacherA'), 'users', 'teacherA'), { schools: ['THCS B'] }));
    await assertFails(updateDoc(doc(db('schoolAdminA'), 'users', 'schoolAdminA'), { schoolIds: ['thcs-a', 'thcs-b'] }));
  });
  test('đọc hồ sơ người khác: chỉ admin', async () => {
    await assertFails(getDoc(doc(db('coordA'), 'users', 'teacherA')));
    await assertSucceeds(getDoc(doc(db('admin1'), 'users', 'teacherA')));
  });
  test('liệt kê: nhân sự chỉ list được giáo viên đã duyệt; admin list được hết', async () => {
    const teachers = (fs) => query(collection(fs, 'users'), where('role', '==', 'teacher'), where('approved', '==', true), limit(1000));
    await assertSucceeds(getDocs(teachers(db('schoolAdminA'))));
    await assertSucceeds(getDocs(teachers(db('coordA'))));
    await assertFails(getDocs(query(collection(db('coordA'), 'users'), limit(1000))));
    await assertSucceeds(getDocs(query(collection(db('admin1'), 'users'), limit(1000))));
  });
});

describe('students_roster — chỉ đọc phần thay đổi (scopedRoster)', () => {
  const since = new Date(0);
  const changed = (uid, ...cond) => getDocs(query(collection(db(uid), 'students_roster'), ...cond, where('updatedAt', '>', since), limit(5000)));
  test('giáo viên hỏi được phần thay đổi của lớp mình, không hỏi được của người khác', async () => {
    await assertSucceeds(changed('teacherA', where('teacherId', '==', 'teacherA')));
    await assertFails(changed('teacherA', where('teacherId', '==', 'other')));
  });
  test('điều phối hỏi được trường mình, không hỏi được trường khác', async () => {
    await assertSucceeds(changed('coordA', where('school', 'in', ['THCS A'])));
    await assertFails(changed('coordA', where('school', 'in', ['THCS B'])));
  });
});

describe('roster_snapshots — bản chụp danh sách, chỉ Admin', () => {
  test('Admin ghi cả lô, đọc danh sách có giới hạn, ghi dấu xoá', async () => {
    const f = db('admin1');
    const b = writeBatch(f);
    for (let i = 0; i < 3; i++) b.set(doc(f, 'roster_snapshots', 'phan-' + i), { gen: 'g', i, n: 3, count: 1, fullAt: 1, watermark: null, data: 'ệ'.repeat(300000) });
    await assertSucceeds(b.commit());
    await assertSucceeds(setDoc(doc(f, 'roster_snapshots', 'da-xoa'), { ids: { s1: 1 } }, { merge: true }));
    await assertSucceeds(getDocs(query(collection(f, 'roster_snapshots'), limit(20))));
    await assertFails(getDocs(collection(f, 'roster_snapshots')));
  });
  test('vai trò khác và khách: không đọc, không ghi', async () => {
    for (const uid of ['coordA', 'schoolAdminA', 'teacherA', 'tcoord', null]) {
      await assertFails(getDoc(doc(db(uid), 'roster_snapshots', 'phan-0')));
      await assertFails(getDocs(query(collection(db(uid), 'roster_snapshots'), limit(20))));
      await assertFails(setDoc(doc(db(uid), 'roster_snapshots', 'phan-0'), { data: '[]' }));
    }
  });
});

describe('students_roster — cách ly theo trường', () => {
  test('điều phối A: đọc học sinh trường A, không đọc trường B', async () => {
    await assertSucceeds(getDoc(doc(db('coordA'), 'students_roster', 's1')));
    await assertFails(getDoc(doc(db('coordA'), 'students_roster', 's2')));
  });
  test('quản trị trường A: như điều phối A', async () => {
    await assertSucceeds(getDoc(doc(db('schoolAdminA'), 'students_roster', 's1')));
    await assertSucceeds(getDoc(doc(db('schoolAdminA'), 'students_roster', 's3')));
    await assertFails(getDoc(doc(db('schoolAdminA'), 'students_roster', 's2')));
  });
  test('hồ sơ chỉ có schoolIds: đọc bản ghi có schoolId, không đọc bản ghi cũ chỉ có tên', async () => {
    await assertSucceeds(getDoc(doc(db('schoolAdminIdOnly'), 'students_roster', 's1')));
    await assertFails(getDoc(doc(db('schoolAdminIdOnly'), 'students_roster', 's3')));
    await assertFails(getDoc(doc(db('schoolAdminIdOnly'), 'students_roster', 's2')));
  });
  test('query theo trường mình: được; xin trường khác: bị chặn', async () => {
    await assertSucceeds(getDocs(query(collection(db('coordA'), 'students_roster'), where('school', 'in', ['THCS A']), limit(100))));
    await assertFails(getDocs(query(collection(db('coordA'), 'students_roster'), where('school', 'in', ['THCS B']), limit(100))));
    await assertFails(getDocs(query(collection(db('coordA'), 'students_roster'), limit(100))));
  });
  test('ghi: điều phối A thêm học sinh trường A được, trường B bị chặn; giáo viên chỉ đọc', async () => {
    const st = (school) => ({ name: 'Mới', className: '6A', school, status: 'active' });
    await assertSucceeds(setDoc(doc(db('coordA'), 'students_roster', 'n1'), st('THCS A')));
    await assertFails(setDoc(doc(db('coordA'), 'students_roster', 'n2'), st('THCS B')));
    await assertFails(updateDoc(doc(db('coordA'), 'students_roster', 's1'), { school: 'THCS B' }));
    await assertFails(setDoc(doc(db('teacherA'), 'students_roster', 'n3'), st('THCS A')));
  });
  test('sửa: không ghi đè, không kéo học sinh trường khác về trường mình (kể cả khi biết mã hồ sơ)', async () => {
    const keo = { school: 'THCS A', schoolId: 'thcs-a' };
    for (const uid of ['coordA', 'schoolAdminA', 'schoolAdminIdOnly']) {
      await assertFails(updateDoc(doc(db(uid), 'students_roster', 's2'), keo));
      await assertFails(setDoc(doc(db(uid), 'students_roster', 's2'), { name: 'Đè', className: '6A', status: 'active', ...keo }));
      await assertFails(setDoc(doc(db(uid), 'students_roster', 's2'), keo, { merge: true })); // đường nạp Excel
      await assertFails(deleteDoc(doc(db(uid), 'students_roster', 's2')));
    }
    await assertFails(updateDoc(doc(db('coordA'), 'students_roster', 's2'), { name: 'Đổi tên' }));
  });
  test('sửa: học sinh trường mình vẫn sửa, nạp lại, xoá được; bản ghi cũ ghi bù schoolId được', async () => {
    await assertSucceeds(updateDoc(doc(db('coordA'), 'students_roster', 's1'), { className: '6B' }));
    await assertSucceeds(setDoc(doc(db('schoolAdminA'), 'students_roster', 's1'), { name: 'An', school: 'THCS A' }, { merge: true }));
    await assertSucceeds(updateDoc(doc(db('schoolAdminIdOnly'), 'students_roster', 's1'), { status: 'inactive' }));
    await assertSucceeds(updateDoc(doc(db('coordA'), 'students_roster', 's3'), { schoolId: 'thcs-a' }));
    await assertSucceeds(deleteDoc(doc(db('coordA'), 'students_roster', 's3')));
  });
  test('phụ trách hai trường: chuyển học sinh giữa hai trường đó được; Admin chuyển trường nào cũng được', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'users', 'coordAB'), { role: 'coordinator', approved: true, schools: ['THCS A', 'THCS B'], name: 'ĐP AB', email: 'ab@x' }));
    await assertSucceeds(updateDoc(doc(db('coordAB'), 'students_roster', 's2'), { school: 'THCS A', schoolId: 'thcs-a' }));
    await assertSucceeds(updateDoc(doc(db('admin1'), 'students_roster', 's1'), { school: 'THCS B', schoolId: 'thcs-b' }));
  });
  test('giáo viên: đọc học sinh mình phụ trách (teacherId), không đọc em khác', async () => {
    await assertSucceeds(getDoc(doc(db('teacherA'), 'students_roster', 's1')));
    await assertFails(getDoc(doc(db('teacherA'), 'students_roster', 's3')));
    await assertFails(getDoc(doc(db('teacherPending'), 'students_roster', 's1')));
  });
  test('điều phối giáo viên / chưa đăng nhập: không đọc roster', async () => {
    await assertFails(getDoc(doc(db('tcoord'), 'students_roster', 's1')));
    await assertFails(getDoc(doc(db(null), 'students_roster', 's1')));
  });
});

describe('classes, courses — ghi theo trường; khoá học dùng chung chỉ Admin sửa', () => {
  const lop = (school, them = {}) => ({ name: '6A', school, courseId: 'k6', teacherId: '', teacherName: '', ...them });
  const NHAN_SU = ['coordA', 'schoolAdminA', 'schoolAdminIdOnly'];
  beforeEach(() => env.withSecurityRulesDisabled(async (ctx) => {
    const fs = ctx.firestore();
    await setDoc(doc(fs, 'classes', 'la'), lop('THCS A', { schoolId: 'thcs-a' }));
    await setDoc(doc(fs, 'classes', 'lb'), lop('THCS B', { schoolId: 'thcs-b' }));
    await setDoc(doc(fs, 'classes', 'cu'), { name: '6C' }); // lớp cũ thiếu trường
    await setDoc(doc(fs, 'courses', 'k6'), { name: 'Khoá học Khối 6', level: 'thcs' });
  }));

  test('lớp trường mình: thêm, sửa, nạp Excel điền giáo viên, xoá được', async () => {
    for (const uid of NHAN_SU) {
      await assertSucceeds(setDoc(doc(db(uid), 'classes', 'moi-' + uid), lop('THCS A', { schoolId: 'thcs-a', createdAt: serverTimestamp() })));
      await assertSucceeds(updateDoc(doc(db(uid), 'classes', 'la'), { name: '6A1' }));
      await assertSucceeds(setDoc(doc(db(uid), 'classes', 'la'), { teacherId: 'teacherA', teacherName: 'GV A' }, { merge: true }));
      await assertSucceeds(deleteDoc(doc(db(uid), 'classes', 'moi-' + uid)));
    }
  });
  test('lớp trường khác hoặc lớp cũ thiếu trường: không thêm, sửa, kéo về, xoá được', async () => {
    for (const uid of NHAN_SU) {
      const f = db(uid);
      await assertFails(setDoc(doc(f, 'classes', 'x-' + uid), lop('THCS B', { schoolId: 'thcs-b' })));
      await assertFails(updateDoc(doc(f, 'classes', 'lb'), { name: 'Đổi' }));
      await assertFails(updateDoc(doc(f, 'classes', 'lb'), { school: 'THCS A', schoolId: 'thcs-a' }));
      await assertFails(deleteDoc(doc(f, 'classes', 'lb')));
      await assertFails(updateDoc(doc(f, 'classes', 'la'), { school: 'THCS B', schoolId: 'thcs-b' }));
      await assertFails(updateDoc(doc(f, 'classes', 'cu'), { school: 'THCS A', schoolId: 'thcs-a' }));
    }
    await assertFails(updateDoc(doc(db('teacherA'), 'classes', 'la'), { name: 'x' }));
  });
  test('khoá học: nhân sự trường đọc, tạo được; sửa, xoá, thêm trường lạ bị chặn', async () => {
    const f = db('coordA');
    await assertSucceeds(getDocs(query(collection(f, 'courses'), limit(100))));
    await assertSucceeds(setDoc(doc(f, 'courses', 'k7'), { name: 'Khoá học Khối 7', level: 'thcs', createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(f, 'courses', 'k8'), { name: 'Khoá học Khối 8', level: 'thcs', la: 1 }));
    await assertFails(updateDoc(doc(f, 'courses', 'k6'), { name: 'Đổi' }));
    await assertFails(setDoc(doc(f, 'courses', 'k6'), { name: 'Đè', level: 'thcs' }));
    await assertFails(deleteDoc(doc(f, 'courses', 'k6')));
    await assertFails(setDoc(doc(db('teacherA'), 'courses', 'k9'), { name: 'x', level: 'thcs' }));
  });
  test('Admin: sửa lớp mọi trường, lớp cũ, khoá học', async () => {
    const f = db('admin1');
    await assertSucceeds(updateDoc(doc(f, 'classes', 'lb'), { school: 'THCS A' }));
    await assertSucceeds(updateDoc(doc(f, 'classes', 'cu'), { school: 'THCS A' }));
    await assertSucceeds(updateDoc(doc(f, 'courses', 'k6'), { name: 'Đổi' }));
    await assertSucceeds(deleteDoc(doc(f, 'courses', 'k6')));
  });
  test('nạp Excel lớn: một lô 400 lệnh (khoá học + lớp + học sinh, vừa tạo vừa sửa) vẫn trong giới hạn của rules', async () => {
    const tao = (sua) => {
      const f = db('schoolAdminIdOnly'), b = writeBatch(f), o = { school: 'THCS A', schoolId: 'thcs-a' };
      if (!sua) b.set(doc(f, 'courses', 'k9'), { name: 'Khoá học Khối 9', level: 'thcs' });
      for (let i = 0; i < 30; i++) b.set(doc(f, 'classes', 'c' + i), { ...lop('THCS A'), ...o, name: 'L' + i + sua }, { merge: true });
      for (let i = 0; i < 369; i++) b.set(doc(f, 'students_roster', 'e' + i), { name: 'Em ' + i + sua, className: '6A', status: 'active', ...o }, { merge: true });
      return b.commit();
    };
    await assertSucceeds(tao(''));
    await assertSucceeds(tao(' sửa'));
  });
});

describe('quiz_results — kết quả thi', () => {
  test('đọc theo trường: A thấy r1, không thấy r2', async () => {
    await assertSucceeds(getDoc(doc(db('coordA'), 'quiz_results', 'r1')));
    await assertFails(getDoc(doc(db('coordA'), 'quiz_results', 'r2')));
    await assertSucceeds(getDoc(doc(db('teacherA'), 'quiz_results', 'r1')));
    await assertFails(getDoc(doc(db('teacherA'), 'quiz_results', 'r2')));
  });
  test('không ai ngoài Admin sửa điểm', async () => {
    await assertFails(updateDoc(doc(db('coordA'), 'quiz_results', 'r1'), { score: 100 }));
    await assertFails(updateDoc(doc(db('schoolAdminA'), 'quiz_results', 'r1'), { score: 100 }));
    await assertFails(updateDoc(doc(db('teacherA'), 'quiz_results', 'r1'), { score: 100 }));
    await assertSucceeds(updateDoc(doc(db('admin1'), 'quiz_results', 'r1'), { score: 90 }));
  });
  test('xoá: quản trị trường A xoá bài trường A, không xoá trường B', async () => {
    await assertSucceeds(deleteDoc(doc(db('schoolAdminA'), 'quiz_results', 'r1')));
    await assertFails(deleteDoc(doc(db('schoolAdminA'), 'quiz_results', 'r2')));
  });
  test('học sinh không đăng nhập không tự ghi điểm (quizResultsOpen() = false)', async () => {
    await assertFails(addDoc(collection(db(null), 'quiz_results'), { studentName: 'X', studentSchool: 'THCS A', score: 100 }));
  });
});

describe('schools — danh mục trường', () => {
  test('nhân sự đọc được; chưa đăng nhập không đọc', async () => {
    await assertSucceeds(getDoc(doc(db('teacherA'), 'schools', 'thcs-a')));
    await assertSucceeds(getDocs(query(collection(db('schoolAdminA'), 'schools'), limit(1000))));
    await assertFails(getDoc(doc(db(null), 'schools', 'thcs-a')));
    await assertFails(getDoc(doc(db('teacherPending'), 'schools', 'thcs-a')));
  });
  test('quản trị trường sửa liên hệ trường mình (theo tên hoặc schoolId)', async () => {
    await assertSucceeds(updateDoc(doc(db('schoolAdminA'), 'schools', 'thcs-a'), { phone: '028', updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db('schoolAdminIdOnly'), 'schools', 'thcs-a'), { address: 'Q.1', updatedAt: serverTimestamp() }));
  });
  test('quản trị trường không đổi tên/trạng thái, không sửa trường khác', async () => {
    await assertFails(updateDoc(doc(db('schoolAdminA'), 'schools', 'thcs-a'), { name: 'Đổi', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db('schoolAdminA'), 'schools', 'thcs-a'), { status: 'inactive', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db('schoolAdminA'), 'schools', 'thcs-b'), { phone: '1', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db('schoolAdminA'), 'schools', 'thcs-a'), { phone: '1' })); // thiếu updatedAt
  });
  test('điều phối không sửa danh mục; chỉ admin tạo/xoá', async () => {
    await assertFails(updateDoc(doc(db('coordA'), 'schools', 'thcs-a'), { phone: '1', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db('schoolAdminA'), 'schools', 'thcs-c'), { name: 'THCS C', status: 'active' }));
    await assertSucceeds(setDoc(doc(db('admin1'), 'schools', 'thcs-c'), { name: 'THCS C', status: 'active', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db('admin1'), 'schools', 'thcs-d'), { name: 'THCS D', status: 'deleted' }));
    await assertFails(setDoc(doc(db('admin1'), 'schools', 'thcs-e'), { name: 'THCS E', status: 'active', hack: true }));
    await assertSucceeds(deleteDoc(doc(db('admin1'), 'schools', 'thcs-c')));
    await assertFails(deleteDoc(doc(db('schoolAdminA'), 'schools', 'thcs-a')));
  });
});

describe('collection đã đóng ghi', () => {
  test('mos_submissions: không ai tạo mới (web đã chuyển sang Apps Script)', async () => {
    await assertFails(addDoc(collection(db(null), 'mos_submissions'), { studentName: 'X', studentSchool: 'THCS A', score: 100 }));
    await assertFails(addDoc(collection(db('admin1'), 'mos_submissions'), { studentName: 'X', studentSchool: 'THCS A', score: 100 }));
  });
  test('questions: giáo viên không ghi; admin đọc và xoá được', async () => {
    await assertFails(setDoc(doc(db('teacherA'), 'questions', 'q2'), { question: 'mới' }));
    await assertFails(updateDoc(doc(db('admin1'), 'questions', 'q1'), { question: 'sửa' }));
    await assertFails(getDoc(doc(db('teacherA'), 'questions', 'q1')));
    await assertSucceeds(getDoc(doc(db('admin1'), 'questions', 'q1')));
    await assertSucceeds(deleteDoc(doc(db('admin1'), 'questions', 'q1')));
  });
});

describe('Social giáo viên (gvlab_*) — chỉ nhận đúng trường, đúng cỡ', () => {
  const post = (uid, extra = {}) => Object.assign({
    category: 'life', image: 'data:image/jpeg;base64,AAAA', caption: 'Xin chào', authorUid: uid,
    authorName: 'GV A', authorRole: 'teacher', likeCount: 0, createdAt: serverTimestamp(),
  }, extra);

  test('bài đăng đúng mẫu: được; thêm trường lạ: bị chặn', async () => {
    await assertSucceeds(addDoc(collection(db('teacherA'), 'gvlab_posts'), post('teacherA')));
    await assertFails(addDoc(collection(db('teacherA'), 'gvlab_posts'), post('teacherA', { junk: 'x'.repeat(1000) })));
  });
  test('ảnh cỡ thật (700 KB) đăng được; chuỗi không phải ảnh, ảnh quá cỡ, mạo vai trò: bị chặn', async () => {
    const dang = (extra) => addDoc(collection(db('teacherA'), 'gvlab_posts'), post('teacherA', extra));
    await assertSucceeds(dang({ image: 'data:image/jpeg;base64,' + 'A'.repeat(700000) }));
    await assertFails(dang({ image: 'data:image/jpeg;base64,' + 'A'.repeat(900000) }));
    await assertFails(dang({ image: 'x" onerror="alert(1)' }));
    await assertFails(dang({ image: 'https://example.com/theo-doi.png' }));
    await assertFails(dang({ authorRole: 'admin' }));
    await assertFails(setDoc(doc(db('teacherA'), 'gvlab_profiles', 'teacherA'), { avatar: 'x" onerror="alert(1)' }));
    await assertSucceeds(setDoc(doc(db('teacherA'), 'gvlab_profiles', 'teacherA'), { avatar: 'data:image/jpeg;base64,AAAA' }));
  });
  test('sửa bài đã đăng: chỉ chú thích và ±1 lượt thích, kể cả chủ bài', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'gvlab_posts', 'p1'), post('teacherA', { likeCount: 3 })));
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users', 'teacherB'), { role: 'teacher', approved: true, name: 'GV B', email: 'b@x' }));
    const cua = (uid) => doc(db(uid), 'gvlab_posts', 'p1');
    await assertSucceeds(updateDoc(cua('teacherA'), { caption: 'Sửa lời' }));
    await assertSucceeds(updateDoc(cua('teacherA'), { likeCount: 4 }));
    await assertSucceeds(updateDoc(cua('teacherB'), { likeCount: 5 }));
    for (const x of [{ likeCount: 9999 }, { authorUid: 'admin1' }, { authorName: 'Hiệu trưởng' }, { image: 'data:image/jpeg;base64,BBBB' }, { junk: 1 }, { caption: 'x'.repeat(501) }]) await assertFails(updateDoc(cua('teacherA'), x));
    await assertFails(updateDoc(cua('teacherB'), { caption: 'Sửa bài người khác' }));
    await assertFails(updateDoc(cua(null), { likeCount: 6 }));
  });
  test('tự sửa tên, email: đúng kiểu, đúng cỡ', async () => {
    const toi = doc(db('teacherA'), 'users', 'teacherA');
    await assertSucceeds(updateDoc(toi, { name: 'Tên mới' }));
    await assertFails(updateDoc(toi, { name: 'x'.repeat(201) }));
    await assertFails(updateDoc(toi, { name: { a: 1 } }));
  });
  test('chứng chỉ: đúng mẫu được, thêm trường lạ bị chặn', async () => {
    const cert = { teacherUid: 'teacherA', teacherName: 'GV A', title: 'IC3', image: 'data:image/jpeg;base64,AAAA', createdAt: serverTimestamp() };
    await assertSucceeds(addDoc(collection(db('teacherA'), 'gvlab_certs'), cert));
    await assertFails(addDoc(collection(db('teacherA'), 'gvlab_certs'), Object.assign({ junk: 1 }, cert)));
  });
  test('hồ sơ: đúng mẫu được; bio quá dài hoặc trường lạ bị chặn', async () => {
    const ref = doc(db('teacherA'), 'gvlab_profiles', 'teacherA');
    await assertSucceeds(setDoc(ref, { status: 'Vui', bio: 'Tin học', updatedAt: serverTimestamp() }, { merge: true }));
    await assertFails(setDoc(ref, { bio: 'x'.repeat(221) }, { merge: true }));
    await assertFails(setDoc(ref, { role: 'admin' }, { merge: true }));
  });
});
