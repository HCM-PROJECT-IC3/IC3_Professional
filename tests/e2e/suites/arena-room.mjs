// Phòng cả lớp (Đấu trường): 1 trang giáo viên + trang học sinh thật + 29 em giả lập, qua PeerJS giả (_arena-room-kit.mjs).
// Cỡ màn 1366×650 = máy phòng lab 1366×768 trừ thanh trình duyệt.
import { openRoom, waitSel } from './_arena-room-kit.mjs';

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;
const text = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
/** Phần dư phải cuộn (dọc) và tràn ngang, tính bằng px. */
const over = (p) => p.evaluate(() => { const d = document.documentElement; return [d.scrollHeight - d.clientHeight, d.scrollWidth - d.clientWidth]; });
const FIREBASE = /firestore|firebaseio|identitytoolkit|script\.google/;

export default async function (ctx) {
  const { check, sleep } = ctx;
  const shot = async (p, f) => { await p.bringToFront(); await sleep(150); await ctx.shot(p, f, { fullPage: false }); };
  const clean = (tag, r) => {
    const errs = [r.host, ...r.pupils].flatMap((p) => p.errors);
    check(`${tag}: không lỗi JS`, !errs.length, errs);
    const ext = [r.host, ...r.pupils].flatMap((p) => [...p.external]).filter((h) => FIREBASE.test(h));
    check(`${tag}: không gọi Firebase/Apps Script`, !ext.length, ext);
  };

  // ── Tốc độ: đi hết một trận ──
  {
    const r = await openRoom(ctx);
    const { host } = r, s = r.pupils[0];
    await sleep(600);
    const pic = await s.evaluate(() => { const b = document.querySelector('.vn-plob'), i = b && b.querySelector('img'); return b && { w: b.clientWidth, h: b.clientHeight, ok: i.complete && i.naturalWidth > 0, canh: EduArenaViet.id() }; });
    check('sảnh học sinh có tranh cùng cảnh với máy thầy cô', pic && pic.w > 300 && pic.h > 80 && pic.ok && pic.canh === await host.evaluate(() => EduArenaViet.id()), pic);
    await shot(host, 'room-host-lobby.png'); await shot(s, 'room-pupil-lobby.png');
    check('sảnh: tên viết hoa toàn bộ / viết thường được sửa lại', /Thanh Tú/.test(await text(host, '#arRPlayers, .ar-room-players')) && /Anh Kiệt/.test(await text(host, '.ar-room-players')), await text(host, '.ar-room-players'));
    check('học sinh thấy tên mình ở sảnh', (await text(s, '#arPMe')) === 'Quôc Manh', await text(s, '#arPMe'));
    const pills = await host.evaluate(() => [...document.querySelectorAll('body > *')].filter((e) => getComputedStyle(e).position === 'fixed' && e.offsetParent !== null && e.innerText.trim() && e.getBoundingClientRect().width < 500).map((e) => e.innerText.slice(0, 50)));
    check('không có nút nổi che góc màn chiếu', !pills.length, pills);

    // Sửa tên từ máy giáo viên → máy em đổi theo
    await host.evaluate(() => [...document.querySelectorAll('#arRoomPlayers [data-who]')].find((b) => /Quôc Manh/.test(b.title || b.innerText)).click());
    check('bấm tên → mở hộp sửa tên', await host.evaluate(() => document.getElementById('arWho').open));
    await host.evaluate(() => { document.getElementById('arWhoName').value = 'Quốc Mạnh'; document.querySelector('#arWhoForm [value="save"]').click(); });
    await s.waitForFunction(() => document.getElementById('arPMe') && document.getElementById('arPMe').textContent === 'Quốc Mạnh', { timeout: 4000, polling: 100 }).catch(() => {});
    check('sửa tên: máy học sinh hiện tên mới', (await text(s, '#arPMe')) === 'Quốc Mạnh', await text(s, '#arPMe'));

    await r.next(); await sleep(1700);
    check('câu hỏi: vừa 1 màn, không phải cuộn (cả 2 máy)', [...await over(host), ...await over(s)].every((n) => n <= 1), [await over(host), await over(s)]);
    await shot(s, 'room-pupil-q.png');
    await r.virtual('k === 3 ? null : (k % 3 ? ok : 1)'); await sleep(400);
    const wait = await text(host, '.ar-roster-wait');
    check('còn 2 em chưa trả lời → nêu đúng tên', /Khoi/.test(wait) && /Quốc Mạnh/.test(wait), wait);
    await shot(host, 'room-host-q.png');

    const left0 = +(await text(s, '#arPSecs')).replace(/\D/g, '') || 0;
    await host.evaluate(() => document.querySelector('#arRoomBody [data-act="more"]').click());
    await sleep(700);
    const st = await host.evaluate(() => ({ extra: window.EduArenaRoom._host().room.extra }));
    const left1 = +(await text(s, '#arPSecs')).replace(/\D/g, '') || 0;
    check('+10 giây: đồng hồ máy học sinh tăng theo', st.extra === 10000 && left1 >= left0 + 8, { st, left0, left1 });

    // Gõ phím B thay cho bấm chuột; Ctrl + B thì không được tính
    await s.bringToFront();
    await s.keyboard.down('Control'); await s.keyboard.press('b'); await s.keyboard.up('Control');
    const early = await s.evaluate(() => !!document.querySelector('#arPAnswers .is-picked, #arPAnswers [aria-pressed="true"]') || document.querySelector('#arPAnswers [data-pk]').disabled);
    await s.keyboard.press('b'); await sleep(400);
    const got = await host.evaluate(() => { const m = window.EduArenaRoom._host().room; const id = m.order.find((x) => !/^v\d+$/.test(x)); return m.answers[id] ? m.answers[id].k : null; });
    check('phím B chọn đáp án B, Ctrl + B thì không', !early && got === 1, { early, got });
    await shot(s, 'room-pupil-sent.png');

    await r.reveal();
    check('kết quả: học sinh đọc lại được câu hỏi và đáp án đúng', /Để đóng một thẻ trình duyệt/.test(await text(s, '.ar-recap')) && /Ctrl \+ W/.test(await text(s, '.ar-recap .is-key')), await text(s, '.ar-recap'));
    check('kết quả: em ngoài Top 5 vẫn thấy dòng của mình', /Quốc Mạnh/.test(await text(s, '.ar-room-top5 .is-me')), await text(s, '.ar-room-top5'));
    check('kết quả: vừa 1 màn (cả 2 máy)', [...await over(host), ...await over(s)].every((n) => n <= 1), [await over(host), await over(s)]);
    check('màn chiếu nêu chỗ cả lớp hay nhầm', /Hay nhầm \d+ em chọn B/.test(await text(host, '.ar-story')), await text(host, '.ar-story'));
    const words = (await text(host, '.ar-story')) + (await text(s, '.ar-res-main'));
    check('lời trên màn kết quả: không emoji, không hô khẩu hiệu', !EMOJI.test(words) && !/!/.test(words), words);
    await shot(s, 'room-pupil-wrong.png'); await shot(host, 'room-host-reveal.png');

    await r.next(); await r.virtual('k % 4 ? ok : 0'); await r.answer(s, 3); await r.reveal();
    check('trả lời đúng: ghi "Đúng" và điểm cộng', /^Đúng \+/.test(await text(s, '.ar-res-verdict')), await text(s, '.ar-res-verdict'));
    await shot(s, 'room-pupil-right.png');
    for (let i = 0; i < 2; i++) { await r.next(); await r.reveal(); }
    await host.evaluate(() => document.querySelector('#arRoomBody [data-act="next"]').click());
    await waitSel(s, '.ar-pend'); await sleep(3000);
    check('hết trận: học sinh thấy hạng và số câu đúng', /Em đứng/.test(await text(s, '.ar-pend h2')) && /1\/4/.test(await text(s, '.ar-pend-stats')), await text(s, '.ar-pend'));
    check('hết trận: tên em cần hỏi thăm không hiện sẵn lên màn chiếu', await host.evaluate(() => { const d = document.querySelector('.ar-room-help'); return !d || !d.open; }));
    await shot(s, 'room-pupil-end.png'); await shot(host, 'room-host-end.png');

    await host.evaluate(() => document.querySelector('#arRoomBody [data-act="rematch"]').click());
    await waitSel(s, '#arPLobbyCount', 8000).catch(() => {});
    check('đấu lại câu sai: cả lớp về sảnh, vẫn mã cũ', !!(await text(s, '#arPLobbyCount')) && (await text(host, '.ar-room-bigcode')) === r.code);
    await r.next();
    check('đấu lại: câu đầu mở được trên máy học sinh', !!(await text(s, '#arPAnswers')));
    clean('Tốc độ', r);
    await r.close();
  }

  // ── 5 chế độ còn lại: 1 em sai + 1 em đúng, rồi sang câu 2 ──
  for (const mode of ['race', 'survival', 'tug', 'spell', 'heist']) {
    const r = await openRoom(ctx, { mode, students: ['Gia Hân', 'Minh Khôi'], virtual: 12 });
    const [a, b] = r.pupils;
    await r.next(); await r.virtual('k % 3 ? ok : 1'); await r.answer(a, 3); await r.answer(b, 1); await sleep(300);
    const q = [await over(r.host), await over(a)];
    await shot(r.host, `room-${mode}-host-q.png`); await shot(a, `room-${mode}-pupil-q.png`);
    await r.reveal();
    const rv = [await over(r.host), await over(b)];
    check(`${mode}: không tràn ngang, câu hỏi không phải cuộn`, q.every((o) => o[0] <= 1 && o[1] <= 1) && rv.every((o) => o[1] <= 1), { q, rv });
    check(`${mode}: đúng/sai hiện đúng máy`, /^Đúng/.test(await text(a, '.ar-res-verdict')) && /^Chưa đúng/.test(await text(b, '.ar-res-verdict')),
      [await text(a, '.ar-res-verdict'), await text(b, '.ar-res-verdict'), await r.host.evaluate(() => { const m = window.EduArenaRoom._host().room; return { i: m.i, answers: Object.entries(m.answers).filter(([id]) => !/^v\d+$/.test(id)), who: Object.values(m.players).slice(-2) }; })]);
    if (mode === 'spell' || mode === 'heist') {
      await a.evaluate(() => document.querySelector('.ar-room-result [data-spell], .ar-room-result [data-heist="mine"]').click());
      await sleep(500);
      check(`${mode}: máy giáo viên nhận lựa chọn của em`, /^[1-9]/.test(await text(r.host, '#arRSpells')), await text(r.host, '#arRSpells'));
    }
    await shot(r.host, `room-${mode}-host-reveal.png`); await shot(a, `room-${mode}-pupil-right.png`); await shot(b, `room-${mode}-pupil-wrong.png`);
    await r.next(); await r.virtual('ok'); await r.answer(a, 3); await r.reveal();
    await shot(r.host, `room-${mode}-host-reveal2.png`);
    clean(mode, r);
    await r.close();
  }

  // ── Câu chọn nhiều, sắp thứ tự, ghép cặp, câu có hình ──
  {
    const deck = [
      { uid: 'k1', kind: 'multi', text: 'Những thiết bị nào là thiết bị nhập? (chọn 2)', options: ['Bàn phím', 'Máy in', 'Chuột', 'Loa'], correct: [0, 2], expl: 'Bàn phím và chuột đưa dữ liệu vào máy.', img: '' },
      { uid: 'k2', kind: 'order', text: 'Sắp xếp các bước lưu một tệp văn bản mới', options: ['Đặt tên tệp', 'Mở bảng chọn Tệp', 'Bấm Lưu', 'Chọn Lưu thành'], correct: [1, 3, 0, 2], expl: '', img: '' },
      { uid: 'k3', kind: 'match', text: 'Ghép mỗi phần mềm với việc nó làm', left: ['Word', 'Excel', 'PowerPoint'], options: ['Tính toán trên bảng', 'Soạn thảo văn bản', 'Trình chiếu'], correct: [1, 0, 2], expl: '', img: '' },
      { uid: 'k4', kind: 'choice', text: 'Trong hình là bộ phận nào của máy tính?', options: ['CPU', 'RAM', 'Ổ cứng', 'Nguồn'], correctIdx: 0, expl: '', img: 'img/cpu.png' },
    ];
    const r = await openRoom(ctx, { deck, secs: 60, students: ['Gia Hân'], virtual: 10 });
    const a = r.pupils[0];
    for (const q of deck) {
      const kind = q.img ? 'image' : q.kind;
      await r.next(); await sleep(1500);
      const o = [await over(r.host), await over(a)];
      await shot(a, `kind-${kind}-pupil-q.png`); await shot(r.host, `kind-${kind}-host-q.png`);
      await a.evaluate((x) => {
        if (x.kind === 'choice') { document.querySelector(`#arPAnswers [data-pk="${x.correctIdx}"]`).click(); return; }
        x.correct.forEach((k) => document.querySelector(`#arPAnswers [data-kk="${k}"]`).click());
        document.querySelector('#arPAnswers .ar-kind-go').click();
      }, q);
      await sleep(300); await r.reveal();
      const verdict = await text(a, '.ar-res-verdict'), recap = await text(a, '.ar-recap');
      const want = q.kind === 'choice' ? q.options[q.correctIdx] : q.options[q.correct[0]];
      check(`câu ${kind}: trả lời đúng được chấm đúng, xem lại có đáp án`, /^Đúng/.test(verdict) && recap.includes(want), { verdict, recap });
      check(`câu ${kind}: không tràn ngang`, o.every((x) => x[1] <= 0), o);
      await shot(a, `kind-${kind}-pupil-res.png`); await shot(r.host, `kind-${kind}-host-res.png`);
    }
    clean('các dạng câu', r);
    await r.close();
  }

  // ── Điện thoại 375px và nền tối ──
  {
    const r = await openRoom(ctx, { students: ['Bảo Ngọc'], size: { width: 375, height: 667 }, virtual: 29 });
    await Promise.all([r.host, r.pupils[0]].map((p) => p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; })));
    await shot(r.host, 'room-m-host-lobby.png');
    await r.next(); await r.virtual('k % 3 ? ok : 1'); await sleep(1500);
    const [hq, pq] = [await over(r.host), await over(r.pupils[0])];
    await shot(r.pupils[0], 'room-m-pupil-q.png'); await shot(r.host, 'room-m-host-q.png');
    await r.answer(r.pupils[0], 1); await r.reveal();
    const [hr, pr] = [await over(r.host), await over(r.pupils[0])];
    await shot(r.pupils[0], 'room-m-pupil-wrong.png'); await shot(r.host, 'room-m-host-reveal.png');
    check('375px: không tràn ngang; học sinh thấy đủ 4 đáp án không cần cuộn', [hq, pq, hr, pr].every((o) => o[1] <= 0) && pq[0] <= 1, { hq, pq, hr, pr });
    clean('375px', r);
    await r.close();
  }
}
