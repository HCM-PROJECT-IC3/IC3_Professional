/* ============================================================
   js/arena/arena-hype.js — "bình luận viên" cho trận Đấu trường (Chơi một mình). Chỉ tính chữ, không đụng DOM.
     rivalLine(G, order)            mục tiêu trước mắt: "Còn 437 điểm nữa là vượt Mèo Wifi" / "Em dẫn đầu, hơn ..."
     commentary(G, before, order)   sau mỗi lượt: { text, climax, taunt: { id, text } } — lời bình hợp với từng trò,
                                    climax = khoảnh khắc cao trào (mỗi trận hiện 1 lần), taunt = bạn máy vừa vượt / bị vượt nói 1 câu
     before(G, order)               chụp hạng + người dẫn đầu TRƯỚC khi chấm câu để so
     CLIMAX                         chữ lớn cho từng cao trào
     say(kind, seed)                1 lời ngắn theo tình huống (TREND) — dùng chung cho Phòng cả lớp
   order = danh sách người chơi đã xếp hạng (arena.js ranked), không có bóng ma kỷ lục.
   Không mạng, không lưu gì.
   ============================================================ */
(function (global) {
  'use strict';

  const C = global.EduArenaCore;
  // Thước đo hiện cho em: [trường, đơn vị]
  const MEASURE = {
    speed: ['score', 'điểm'], gold: ['gold', 'vàng'], race: ['pos', 'bước'], survival: ['score', 'điểm'], fish: ['kg', 'kg'],
    spell: ['hp', 'máu'], heist: ['gems', 'đá quý'], dino: ['fossils', 'hoá thạch'], moon: ['km', 'nghìn km'], goal: ['goals', 'bàn thắng'],
  };
  // Khoảng cách coi là "sát nút" giữa em và người kế bên
  const CLOSE = { speed: 250, gold: 40, race: 1, survival: 250, fish: 4, spell: 10, heist: 15, dino: 20, moon: 25, goal: 1 };
  const CLIMAX = {
    race: { title: 'Nước rút', icon: 'fa-flag-checkered', tone: 'final', sub: 'Có bạn sắp về đích' },
    moon: { title: 'Sắp tới Mặt Trăng', icon: 'fa-rocket', tone: 'speed', sub: 'Còn chặng cuối' },
    tug: { title: 'Dây sắp về một bên', icon: 'fa-hand-fist', tone: 'fire', sub: 'Câu này có thể phân thắng bại' },
    duel: { title: 'Chỉ còn 2 bạn', icon: 'fa-khanda', tone: 'fire', sub: '' },
    boss: { title: 'Virus sắp hết máu', icon: 'fa-virus', tone: 'up', sub: 'Câu này có thể hạ được' },
    final3: { title: 'Còn 3 câu', icon: 'fa-hourglass-half', tone: 'final', sub: '' },
  };
  // Lời ngắn theo tình huống. Giọng thầy cô nói với học sinh tiểu học: cụ thể, một ý, không hô khẩu hiệu, không emoji.
  // Câu sai/hết giờ luôn chỉ việc nên làm tiếp (đọc đáp án, canh giờ), không chê.
  const TREND = {
    correct: ['Đúng rồi.', 'Em nhớ bài đấy.', 'Chuẩn.', 'Chắc kiến thức.', 'Câu này em nắm rồi.'],
    fast: ['Vừa nhanh vừa đúng.', 'Bấm nhanh thật.', 'Đọc đề nhanh ghê.'],
    streak3: ['3 câu liền rồi.', 'Đang vào nhịp.', 'Đúng 3 câu liên tiếp.'],
    streak5: ['5 câu chưa sai câu nào.', 'Cả lớp để ý bạn này nhé.', 'Giữ nhịp này nhé.'],
    streak8: ['Cả chuỗi dài không sai.', 'Hiếm ai đúng liền nhiều thế này.'],
    wrong: ['Đọc lại đáp án một lượt nhé.', 'Nhớ câu này, lát nữa có thể gặp lại.', 'Nhầm chỗ này nhiều bạn cũng nhầm.', 'Xem giải thích rồi sang câu sau.'],
    timeout: ['Hết giờ mất rồi.', 'Câu sau đọc đề xong bấm luôn nhé.', 'Canh đồng hồ ở góc trên.'],
    rankup: ['Vừa vượt mấy bạn liền.', 'Lên hạng rồi.', 'Đang đuổi kịp nhóm đầu.'],
    leader: ['Em đang đứng đầu.', 'Vừa lên hạng 1.'],
    out: ['Hết tim, nhưng em vẫn trả lời tiếp để ôn bài được.', 'Em cứ trả lời tiếp, câu sai vẫn được ghi vào Sổ tay.'],
    heal: ['Được hồi 1 tim.', 'Đúng 3 câu liền nên hồi tim.'],
    endWin: ['Hạng nhất của phòng.', 'Cả phòng không ai hơn điểm em.'],
    endTop: ['Em đứng trong 3 bạn đầu.', 'Được lên bục rồi.'],
    endGood: ['Em đúng phần lớn số câu.', 'Bài này em nắm khá chắc.'],
    endTry: ['Xem lại các câu sai ở dưới rồi luyện lại một lượt nhé.', 'Luyện lại câu sai, lần sau sẽ khác.'],
  };
  /** 1 lời ngắn theo tình huống; seed để mỗi lượt đổi câu nhưng tải lại trang vẫn ra như cũ. */
  function say(kind, seed) { const l = TREND[kind]; return l ? l[Math.abs(Math.round(seed || 0)) % l.length] : ''; }

  const TAUNT_UP = ['Vượt rồi nhé!', 'Theo kịp không?', 'Tớ lên đây!', 'Hì hì, xin vượt!'];
  const TAUNT_DOWN = ['Ơ kìa!', 'Không thể nào!', 'Nhanh thế!', 'Để xem câu sau!'];
  /* Giọng riêng theo tính cách bạn máy (EduArenaCore.PERSONAS) — mỗi bạn nói kiểu của mình, không lặp một câu chung.
     up: vừa vượt em · down: vừa bị em vượt · late: nghĩ quá giờ · broke: đứt chuỗi đúng ≥ 3. */
  const VOICE = {
    'can-than': {
      up: ['Chậm mà chắc nhé.', 'Đọc kỹ đề là lên thôi.', 'Từ từ rồi tới.'],
      down: ['Ừm, em nhanh thật.', 'Để tớ đọc kỹ lại…', 'Câu sau tớ không chậm nữa.'],
      late: ['Tớ còn đang đọc phương án cuối…', 'Kỹ quá thành lỡ giờ mất rồi.'],
      broke: ['Tớ đọc sót một chữ…', 'Lần này cẩn thận chưa đủ.'],
    },
    'hap-tap': {
      up: ['Bấm trước nghĩ sau, vẫn đúng!', 'Nhanh như chớp!', 'Lên luôn!'],
      down: ['Ơ, tớ bấm vội quá!', 'Sao em nhanh hơn tớ được?', 'Không được, phải gỡ!'],
      late: ['Ơ, đang phân vân thì hết giờ!', 'Lần này lại chậm, lạ thật.'],
      broke: ['Bấm vội quá rồi…', 'Tay nhanh hơn não mất rồi!'],
    },
    'deu-tay': {
      up: ['Đều đều thôi mà.', 'Tớ lên một bậc.', 'Cứ thế mà đi.'],
      down: ['Được đấy!', 'Em chơi chắc tay thật.', 'Ván còn dài.'],
      late: ['Câu này khó, tớ chịu.', 'Hết giờ rồi à…'],
      broke: ['Trượt một câu, không sao.', 'Câu này lừa ghê.'],
    },
    'bung-no': {
      up: ['Đang vào phom!', 'Nóng tay rồi đây!', 'Không ai cản được!'],
      down: ['Hừ, chờ tớ bùng lại!', 'Em giỏi đấy, nhưng chưa xong đâu!', 'Tớ sẽ quay lại!'],
      late: ['Tụt phom mất rồi…', 'Đang hăng mà lại hết giờ!'],
      broke: ['Đứt chuỗi rồi, tiếc quá!', 'Mất nhịp mất rồi!'],
    },
  };
  /** Câu nói theo tính cách; tránh lặp đúng câu vừa nói (G.lastTaunt). */
  function voice(G, p, kind, fallback) {
    const v = VOICE[p.persona];
    const list = (v && v[kind]) || fallback;
    if (!list || !list.length) return '';
    let s = pick(list, G.i + p.name.length);
    if (s === G.lastTaunt && list.length > 1) s = list[(list.indexOf(s) + 1) % list.length];
    G.lastTaunt = s;
    return s;
  }

  const fmt = (n) => Math.round(n).toLocaleString('vi-VN');
  const nm = (p) => `${p.face} ${p.name}`;
  const pick = (list, seed) => list[Math.abs(seed) % list.length];
  const outOf = (G, p) => (G.mode === 'survival' || G.mode === 'spell' || G.mode === 'boss') && !(p.hp > 0);
  const val = (G, p) => Number(p[MEASURE[G.mode][0]]) || 0;

  function before(G, order) {
    const rank = {};
    order.forEach((p, i) => { rank[p.id] = i + 1; });
    return { rank, leader: order[0] && order[0].id };
  }

  function rivalLine(G, order) {
    const me = G.me;
    if (G.mode === 'tug') {
      const r = G.rope || 0;
      return r === 0 ? 'Dây đang ở giữa' : `Dây lệch về ${r > 0 ? 'Đội Đỏ (đội em)' : 'Đội Xanh'} ${Math.abs(r)}/${C.TUG_GOAL} vạch`;
    }
    if (G.mode === 'boss') return G.boss && G.boss.hp > 0 && G.boss.hp < G.boss.max ? `Trùm Virus còn ${Math.ceil((G.boss.hp / G.boss.max) * 100)}% máu` : '';
    if (!MEASURE[G.mode] || outOf(G, me) || !(G.log && G.log.length)) return ''; // chưa trả lời câu nào: chưa có gì để so
    const unit = MEASURE[G.mode][1];
    const list = order.filter((p) => p.me || !outOf(G, p));
    const i = list.indexOf(me);
    if (i < 0) return '';
    const toGoal = G.mode === 'race' ? ` · còn ${Math.max(0, G.goal - me.pos)} bước về đích`
      : G.mode === 'moon' ? ` · còn ${Math.max(0, C.MOON_KM - me.km)} nghìn km` : '';
    if (i > 0) {
      const t = list[i - 1];
      if (G.mode === 'survival' && t.hp > me.hp) return `${nm(t)} hơn em ${t.hp - me.hp} tim`;
      if (G.mode === 'spell') return t.hp > me.hp ? `${nm(t)} nhiều hơn em ${t.hp - me.hp} máu` : `Em đang ngang máu ${nm(t)}`;
      const gap = val(G, t) - val(G, me);
      return gap <= 0 ? `Em đang ngang ${nm(t)}`
        : `Còn ${fmt(gap)} ${unit} nữa là vượt ${nm(t)}${i === 1 ? ' để dẫn đầu' : ` (hạng ${i})`}`;
    }
    if (list.length < 2) return toGoal ? `Em dẫn đầu${toGoal}` : '';
    const lead = val(G, me) - val(G, list[1]);
    return lead > 0 ? `Em dẫn đầu, hơn ${nm(list[1])} ${fmt(lead)} ${unit}${toGoal}` : `Em đang bằng ${nm(list[1])}${toGoal}`;
  }

  /** Lời bình sau lượt. Ưu tiên: cao trào của trò → đổi ngôi đầu → em và bạn kế bên sát nút. */
  function commentary(G, b, order) {
    const me = G.me, out = { text: '', climax: '', taunt: null };
    const alive = G.players.filter((p) => !p.ghost && !outOf(G, p));
    const left = G.mode === 'race' || G.mode === 'moon' ? -1 : G.maxRounds - G.i - 1; // số câu còn lại sau câu này

    if (G.mode === 'race') {
      const top = alive.slice().sort((x, y) => y.pos - x.pos)[0];
      const d = top ? G.goal - top.pos : 99;
      if (d > 0 && d <= 2) {
        const close = alive.filter((p) => G.goal - p.pos <= 2);
        out.climax = 'race';
        out.text = close.length > 1 && close.includes(me) ? `Em và ${nm(close.find((p) => !p.me))} cùng sắp về đích`
          : top.me ? `Em còn ${d} bước nữa là về đích` : `${nm(top)} còn ${d} bước nữa là về đích`;
      }
    } else if (G.mode === 'moon') {
      const top = alive.filter((p) => p.km < C.MOON_KM).sort((x, y) => y.km - x.km)[0];
      if (top && top.km >= C.MOON_KM * 0.75) {
        out.climax = 'moon';
        out.text = `${top.me ? 'Em' : nm(top)} chỉ còn ${C.MOON_KM - top.km} nghìn km nữa là tới Mặt Trăng`;
      }
    } else if (G.mode === 'tug') {
      const r = G.rope || 0;
      if (Math.abs(r) >= C.TUG_GOAL * 0.7 && Math.abs(r) < C.TUG_GOAL) {
        out.climax = 'tug';
        out.text = r > 0 ? `Đội Đỏ chỉ còn ${C.TUG_GOAL - r} vạch nữa là thắng`
          : `Đội Xanh còn ${C.TUG_GOAL + r} vạch nữa là thắng`;
      } else if (r) out.text = r > 0 ? 'Đội Đỏ đang hơn' : 'Đội Xanh đang hơn. Trả lời nhanh thì kéo gấp đôi';
    } else if (G.mode === 'boss') {
      const pct = G.boss.max ? G.boss.hp / G.boss.max : 1;
      if (G.boss.hp > 0 && pct <= 0.25) { out.climax = 'boss'; out.text = `Virus chỉ còn ${Math.ceil(pct * 100)}% máu`; }
      else if (me.hp === 1) out.text = 'Em còn 1 tim, đọc kỹ đề nhé';
      else if (G.boss.lastHeal) out.text = 'Virus vừa hồi máu vì đội đúng chưa tới một nửa';
    } else if ((G.mode === 'survival' || G.mode === 'spell') && !outOf(G, me)) {
      if (alive.length === 2 && G.players.filter((p) => !p.ghost).length > 2) {
        out.climax = 'duel';
        out.text = `Chỉ còn em và ${nm(alive.find((p) => !p.me))} trụ lại`;
      } else if (G.mode === 'survival' && me.hp === 1) out.text = 'Em còn 1 tim. Đúng liền 3 câu thì hồi 1 tim';
      else if (G.mode === 'spell' && me.hp <= 30) out.text = 'Máu em đang thấp, nên dùng Khiên hoặc Hồi phục';
    }

    if (!out.climax && left === 3 && G.maxRounds >= 6) { out.climax = 'final3'; out.text = out.text || 'Còn 3 câu'; }

    // Đổi ngôi đầu giữa 2 bạn máy (em lên/mất ngôi đầu đã có chữ lớn riêng)
    const lead = order[0];
    if (!out.text && lead && b.leader && lead.id !== b.leader && !lead.me && b.leader !== 'me' && G.mode !== 'tug' && G.mode !== 'boss') {
      out.text = `${nm(lead)} vừa lên dẫn đầu`;
    }
    // Có người bám sát SAU LƯNG em (người phía trên đã có ở dòng mục tiêu; em đứng đầu thì dòng mục tiêu đã nói người thứ 2)
    if (!out.text && CLOSE[G.mode] !== undefined && !outOf(G, me)) {
      const i = order.indexOf(me), nb = order[i + 1];
      const gap = nb && !outOf(G, nb) ? val(G, me) - val(G, nb) : Infinity;
      if (i > 0 && gap <= CLOSE[G.mode]) {
        out.text = gap <= 0 ? `${nm(nb)} đang ngang em`
          : `${nm(nb)} chỉ kém em ${fmt(gap)} ${MEASURE[G.mode][1]}`;
      }
    }

    // Bạn máy vừa vượt em / bị em vượt → nói 1 câu trên đầu
    if (G.mode !== 'tug' && G.mode !== 'boss' && b.rank.me) {
      const myNow = order.indexOf(me) + 1;
      const passedMe = order.find((p) => p.bot && b.rank[p.id] > b.rank.me && order.indexOf(p) + 1 < myNow);
      const passedByMe = order.find((p) => p.bot && b.rank[p.id] < b.rank.me && order.indexOf(p) + 1 > myNow);
      if (passedMe) out.taunt = { id: passedMe.id, text: voice(G, passedMe, 'up', TAUNT_UP), hot: false };
      else if (passedByMe) out.taunt = { id: passedByMe.id, text: voice(G, passedByMe, 'down', TAUNT_DOWN), hot: true };
    }
    // Không ai vượt ai: thỉnh thoảng (câu chẵn) 1 bạn máy than thở chuyện của chính mình — nghĩ quá giờ, đứt chuỗi đúng.
    // G.plan (arena.js planBots): kết quả câu vừa rồi; p.run = chuỗi đúng TRƯỚC câu này (botMood cập nhật ở câu sau).
    if (!out.taunt && G.plan && G.plan.i === G.i && G.i % 2 === 0) {
      const bots = G.players.filter((p) => p.bot && !p.ghost && !outOf(G, p) && G.plan.by[p.id]);
      const late = bots.find((p) => G.plan.by[p.id].timeout);
      const broke = bots.find((p) => (p.run || 0) >= 3 && !G.plan.by[p.id].correct);
      if (broke) out.taunt = { id: broke.id, text: voice(G, broke, 'broke'), hot: false };
      else if (late) out.taunt = { id: late.id, text: voice(G, late, 'late'), hot: false };
      if (out.taunt && !out.taunt.text) out.taunt = null;
    }
    return out;
  }

  global.EduArenaHype = { before, rivalLine, commentary, say, CLIMAX, MEASURE, TREND, VOICE };
})(typeof window !== 'undefined' ? window : globalThis);
