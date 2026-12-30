/* Tìm học sinh trùng trong danh sách đã tải (luật thuần, không đọc Firestore).
   Hai em được xếp chung nhóm khi CÙNG TRƯỜNG và: cùng lớp + cùng họ tên, hoặc cùng lớp + cùng MSSV, hoặc cùng MSSV + cùng họ tên.
   MSSV một mình không đủ: file "FORM QUẢN LÝ LỚP" đánh số lại từ IC3 - 1 ở mỗi lớp. Họ tên so CÓ DẤU (Bảo khác Bão). */
(function (global) {
  'use strict';
  const gon = (s) => String(s == null ? '' : s).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  const giay = (t) => (t && (t.seconds || t._seconds)) || (t && t.toMillis ? t.toMillis() / 1000 : 0) || Infinity;

  const LOAI = {
    chac: 'Giống hệt: cùng tên, lớp, MSSV',
    ten: 'Cùng tên, cùng lớp',
    lop: 'Cùng tên, cùng MSSV, khác lớp',
    maKhac: 'Cùng tên, cùng lớp, MSSV khác nhau: có thể là hai em',
    tenKhac: 'Cùng MSSV trong một lớp nhưng khác tên',
  };

  function xepLoai(em) {
    const khac = (f) => new Set(em.map(f).filter(Boolean)).size;
    if (khac((s) => gon(s.name)) > 1) return 'tenKhac';
    if (khac((s) => gon(s.mssv)) > 1) return 'maKhac';
    if (khac((s) => gon(s.className)) > 1) return 'lop';
    return em.every((s) => gon(s.mssv)) ? 'chac' : 'ten';
  }

  /** Bản nên giữ: đang học, đã gắn lớp, có MSSV, tạo sớm nhất. */
  const nenGiu = (a, b) => (b.status === 'active') - (a.status === 'active') || !!b.classId - !!a.classId || !!b.mssv - !!a.mssv || giay(a.createdAt) - giay(b.createdAt) || 0;

  /** @returns {{loai:string, em:object[]}[]} em[0] là bản nên giữ; nhóm chắc chắn trùng xếp trước. */
  function tim(students) {
    const cha = students.map((_, i) => i), goc = (i) => { while (cha[i] !== i) { cha[i] = cha[cha[i]]; i = cha[i]; } return i; };
    const thay = new Map();
    students.forEach((s, i) => {
      const tr = gon(s.school), lop = gon(s.className), ten = gon(s.name), ma = gon(s.mssv);
      [ten && lop && ['t', tr, lop, ten], ma && lop && ['m', tr, lop, ma], ma && ten && ['x', tr, ma, ten]].filter(Boolean).forEach((k) => {
        const key = k.join('|');
        if (thay.has(key)) cha[goc(i)] = goc(thay.get(key)); else thay.set(key, i);
      });
    });
    const nhom = new Map();
    students.forEach((s, i) => { const g = goc(i); if (!nhom.has(g)) nhom.set(g, []); nhom.get(g).push(s); });
    const thuTu = Object.keys(LOAI), ss = (a, b) => String(a || '').localeCompare(String(b || ''), 'vi', { numeric: true });
    return [...nhom.values()].filter((em) => em.length > 1).map((em) => ({ loai: xepLoai(em), em: em.slice().sort(nenGiu) }))
      .sort((a, b) => thuTu.indexOf(a.loai) - thuTu.indexOf(b.loai) || ss(a.em[0].school, b.em[0].school) || ss(a.em[0].className, b.em[0].className) || ss(a.em[0].name, b.em[0].name));
  }

  /** Em đã có trong danh sách với cùng trường, lớp, họ tên (dùng khi thêm một em mới). */
  function daCo(students, moi, boQuaId) {
    return students.find((s) => s.id !== boQuaId && gon(s.name) === gon(moi.name) && gon(s.className) === gon(moi.className) && gon(s.school) === gon(moi.school)) || null;
  }

  global.EduModels = global.EduModels || {};
  global.EduModels.RosterDuplicate = { tim, daCo, LOAI };
})(window);
