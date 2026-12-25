/* ============================================================
   js/arena/arena-rpg-core.js — lớp nhập vai của Đấu trường (G4, docs/PROMPT-NANG-CAP-3D-RPG.md). Hàm thuần: không DOM, không lưu.
   Chỉ số lấy từ việc học có thật, không bày thêm việc ngoài học:
     • Kinh nghiệm = số câu đúng (đếm từ khi có lớp nhập vai, p.rpg.dung) + 10 cho mỗi sao Hành trình đã có (để em cũ không bắt đầu từ 0).
     • Cấp theo kinh nghiệm, đường cong tăng dần (cấp sau cần nhiều câu hơn cấp trước).
     • 7 nhánh kỹ năng = 7 vùng chủ đề IC3 (EduArenaQuestCore.REGIONS): bậc của nhánh theo số sao vùng đó trên mọi bản đồ (mọi cấp Spark / IC3).
     • Mốc của nhánh mở phòng mới trong trường (khu sau, s3-mat-bang.js): nhánh Quản lý thông tin mở Phòng Mạng máy tính,
       nhánh An toàn và bảo mật mở Phòng Điều tra. Không có điểm cộng vào bài kiểm tra, không chiến đấu, không thanh máu.
     EduArenaRpgCore.cong(p, n)        cộng n câu đúng → { truoc, sau, lenCap: số cấp vừa lên, moi: [id phòng vừa mở] }
     EduArenaRpgCore.chiSo(p)          → { xp, cap, tu, den, phan, danhHieu, nhanh: [{ id, ten, sao, bac, toiDa, tiep }], phong: { mang, dt } }
     EduArenaRpgCore.capOf(xp)         cấp của một số kinh nghiệm;  nguong(cap): kinh nghiệm cần để đạt cấp đó
   p = hồ sơ biệt danh (players[nick]); p.quest là dữ liệu Hành trình (arena-quest.js). 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const Q = () => global.EduArenaQuestCore;
  const CAP_MAX = 30, SAO_XP = 10;
  /** Kinh nghiệm cần để đạt cấp L: 0, 30, 90, 180, 300, ... (mỗi cấp cần thêm 30 câu so với cấp trước). */
  const nguong = (L) => 15 * (L - 1) * L;
  const capOf = (xp) => { let L = 1; while (L < CAP_MAX && xp >= nguong(L + 1)) L++; return L; };
  /** Danh hiệu theo cấp: lời khen cho việc học, không mượn tên trò chơi nào. */
  const DANH = [[1, 'Học sinh mới'], [3, 'Học sinh chăm'], [6, 'Bạn nhỏ hiểu máy'], [10, 'Trợ thủ phòng máy'], [15, 'Người dẫn đường số'], [21, 'Chuyên gia nhỏ IC3']];
  const danhHieu = (L) => DANH.filter((d) => L >= d[0]).pop()[1];
  /** Bậc nhánh theo số sao vùng: 1, 3, 6, 10, 15 sao → bậc 1..5. */
  const BAC = [1, 3, 6, 10, 15];
  const bacOf = (sao) => BAC.filter((m) => sao >= m).length;
  /** Phòng mới mở theo nhánh: [id phòng (s3-mat-bang.js), vùng, bậc cần]. */
  const MO_PHONG = { mang: ['r3', 2], dt: ['r7', 2] };

  const rpgOf = (p) => { if (!p.rpg || typeof p.rpg !== 'object') p.rpg = { dung: 0 }; if (!Number.isFinite(p.rpg.dung)) p.rpg.dung = 0; return p.rpg; };
  /** Sao của vùng trên mọi bản đồ (mỗi cấp Spark / IC3 một bản đồ). */
  function saoVung(p, id) {
    const q = Q(); if (!q || !p || !p.quest) return 0;
    const ds = q.nodesOf(id), keys = Object.keys(p.quest.maps || {}), k0 = keys[0] || '';
    // sao câu hỏi: mỗi bản đồ (mỗi cấp) một bộ; sao mini-game dùng chung mọi bản đồ nên chỉ cộng một lần
    return ds.reduce((s, n) => s + (n.kind === 'mini' ? q.starsOf(p.quest, k0, n.id) : keys.reduce((t, k) => t + q.starsOf(p.quest, k, n.id), 0)), 0);
  }
  function tongSao(p) { const q = Q(); return q ? q.REGIONS.reduce((s, r) => s + saoVung(p, r.id), 0) : 0; }
  function chiSo(p) {
    p = p || {};
    const q = Q(), r = (p.rpg && Number.isFinite(p.rpg.dung)) ? p.rpg.dung : 0;
    const xp = r + SAO_XP * tongSao(p), cap = capOf(xp), tu = nguong(cap), den = cap >= CAP_MAX ? tu : nguong(cap + 1);
    const nhanh = (q ? q.REGIONS.filter((x) => !x.final) : []).map((x) => { const sao = saoVung(p, x.id), bac = bacOf(sao); return { id: x.id, no: x.no, ten: x.name, sao, bac, toiDa: BAC.length, tiep: bac < BAC.length ? BAC[bac] - sao : 0 }; });
    const phong = {}; Object.keys(MO_PHONG).forEach((id) => { const [vung, can] = MO_PHONG[id], n = nhanh.find((x) => x.id === vung); phong[id] = { mo: !!n && n.bac >= can, vung, can, ten: n ? n.ten : '' }; });
    return { xp, cap, tu, den, phan: den > tu ? Math.min(1, (xp - tu) / (den - tu)) : 1, danhHieu: danhHieu(cap), capMax: CAP_MAX, nhanh, phong };
  }
  /** Cộng câu đúng; trả cấp trước, sau và phòng vừa mở (để báo cho em). */
  function cong(p, n) {
    const truoc = chiSo(p);
    rpgOf(p).dung += Math.max(0, Math.floor(Number(n) || 0));
    const sau = chiSo(p);
    return { truoc: truoc.cap, sau: sau.cap, lenCap: sau.cap - truoc.cap, moi: Object.keys(sau.phong).filter((id) => sau.phong[id].mo && !truoc.phong[id].mo), danhHieu: sau.danhHieu, danhMoi: sau.danhHieu !== truoc.danhHieu };
  }
  /** So hai lần chụp chỉ số (trước và sau một trận Hành trình có thêm sao): phòng nào vừa mở. */
  const moiMo = (a, b) => Object.keys(b.phong).filter((id) => b.phong[id].mo && !(a.phong[id] && a.phong[id].mo));

  const API = { CAP_MAX, SAO_XP, BAC, MO_PHONG, nguong, capOf, danhHieu, bacOf, chiSo, cong, moiMo, saoVung };
  global.EduArenaRpgCore = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
