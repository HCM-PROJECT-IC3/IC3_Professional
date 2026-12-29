// Đấu trường: 4 dạng câu không phải trắc nghiệm (Vuốt thẻ, Điền từ, Bấm vào hình, Ghép chữ). Dùng câu thật trong data/ic3,
// mỗi dạng 1 câu làm đúng + 1 câu làm sai bằng chuột, phím, tay kéo; xem nút Chốt có nằm trong màn 1366×650 và điện thoại không.
import fs from 'fs';
import { createRequire } from 'module';
import { openRoom } from './_arena-room-kit.mjs';

const KINDS = ['sort', 'fill', 'spot', 'word'];
const BANK = { sort: ['IC3', 'LV1'], fill: ['IC3', 'LV3'], spot: ['Spark', 'LV1'], word: ['IC3', 'LV1'] };

export default async function (ctx) {
  const { check, base, page, sleep } = ctx;
  const start = async (p, kind, extra) => {
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' });
    await p.evaluate((k, x) => { localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', prefs: Object.assign({ mode: 'speed', count: 10, secs: 60, kinds: [k] }, x), players: {} })); localStorage.setItem('eduquiz_arena_canh_v1', 'lang'); }, kind, extra || {});
    await p.goto(`${base}arena.html?vai=solo&cat=${BANK[kind][0]}&lvl=${BANK[kind][1]}`, { waitUntil: 'networkidle0' });
    await p.waitForFunction(() => !document.getElementById('arPlay').disabled, { timeout: 20000 });
    await p.evaluate(() => document.getElementById('arPlay').click());
    await p.waitForSelector('#arGame .ar-intro', { timeout: 10000 });
    await p.keyboard.press('Enter');
    await ready(p);
  };
  const ready = async (p) => { await p.waitForFunction(() => EduArena._state() && EduArena._state().phase === 'q' && document.querySelector('#arAnswers .ar-kind-go'), { timeout: 15000 }); await sleep(250); };
  /** Làm câu đang mở qua giao diện. good = đúng hết; không thì sai 1 ý. */
  const solve = async (p, good) => {
    const q = await p.evaluate(() => { const G = EduArena._state(); const x = G.deck[G.i % G.deck.length]; return { kind: x.kind, unit: x.unit, options: x.options, correct: x.correct, areas: x.areas, need: x.need, rows: x.rows && x.rows.length }; });
    if (q.kind === 'sort') {
      for (let i = 0; i < q.rows; i++) {
        const k = good || i ? q.correct[i] : (q.correct[i] + 1) % q.options.length;
        const two = q.options.length === 2;
        if (two && i === 0) { // vuốt thật bằng chuột
          const r = await p.evaluate(() => { const b = document.querySelector('.ak-card.is-top').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
          await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.x + (k ? 60 : -60), r.y, { steps: 4 }); await p.mouse.move(r.x + (k ? 160 : -160), r.y + 5, { steps: 6 }); await p.mouse.up();
        } else if (two && i === 1) await p.keyboard.press(k ? 'ArrowRight' : 'ArrowLeft');
        else await p.evaluate((n) => document.querySelector(`.ak-bin[data-bin="${n}"]`).click(), k);
        // Chờ thẻ thật sự vào ô (nút "Chốt (n/5)" đếm lên, hoặc đủ thẻ thì nút mở) thay cho chờ cứng 330 ms:
        // máy bận thì cú bấm kế tiếp rơi vào lúc thẻ trước còn bay và bị bỏ qua (13/12/2026: kẹt ở 4/5).
        await p.waitForFunction((n) => { const b = document.querySelector('.ar-kind-go'); return !b || !b.disabled || b.textContent.includes('(' + n + '/'); }, { timeout: 4000 }, i + 1).catch(() => {});
        await sleep(260);
      }
    } else if (q.kind === 'fill') {
      const w = q.correct.slice(); // sai: đổi chỗ 2 từ khác nhau đầu tiên
      if (!good) { const j = w.findIndex((v) => v !== w[0]); [w[0], w[j]] = [w[j], w[0]]; }
      for (const k of w) await p.evaluate((n) => document.querySelector(`[data-w="${n}"]`).click(), k);
    } else if (q.kind === 'spot') {
      const spots = q.areas.filter((a) => a.ok === good).slice(0, q.need);
      const bad = [{ x: 0, y: 0, w: 1, h: 1 }, { x: 98, y: 0, w: 1, h: 1 }, { x: 0, y: 98, w: 1, h: 1 }];
      for (const a of (spots.length === q.need ? spots : bad.slice(0, q.need))) {
        await p.waitForFunction(() => { const i = document.querySelector('.ak-pic img'); return i.complete && i.naturalWidth > 0; }, { timeout: 8000 });
        const r = await p.evaluate(() => { const b = document.querySelector('.ak-pic').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
        await p.mouse.click(r.x + r.w * (a.x + a.w / 2) / 100, r.y + r.h * (a.y + a.h / 2) / 100);
        await sleep(80);
      }
    } else if (good && q.unit === 'chu') { // gõ bằng bàn phím
      for (const k of q.correct) { await p.evaluate((c) => document.dispatchEvent(new KeyboardEvent('keydown', { key: c, bubbles: true })), q.options[k]); }
    } else {
      const order = good ? q.correct : q.correct.slice().reverse();
      for (const k of order) await p.evaluate((n) => document.querySelector(`[data-t="${n}"]`).click(), k);
    }
    await sleep(200);
    return q;
  };

  for (const kind of KINDS) {
    const p = await page({ width: 1366, height: 650 });
    await start(p, kind);
    await ctx.shot(p, `dang-${kind}-q.png`, { fullPage: false });
    const seen = [];
    for (const good of [true, false]) {
      const lim = await p.evaluate(() => EduArena._state().limitMs);
      await solve(p, good);
      const fit = await p.evaluate(() => { const b = document.querySelector('.ar-kind-go'), r = b.getBoundingClientRect(); return { on: !b.disabled, below: Math.round(r.bottom - innerHeight), wide: document.documentElement.scrollWidth - innerWidth }; });
      await ctx.shot(p, `dang-${kind}-${good ? 'xong' : 'sai0'}.png`, { fullPage: false });
      await p.evaluate(() => document.querySelector('.ar-kind-go').click());
      await p.waitForFunction(() => !document.getElementById('arFeedback').hidden, { timeout: 8000 }).catch(async (e) => {
        await ctx.shot(p, `dang-${kind}-ket.png`, { fullPage: false });
        throw new Error('Kẹt sau khi bấm Chốt: ' + JSON.stringify(await p.evaluate(() => { const G = EduArena._state(), b = document.querySelector('.ar-kind-go'); return { i: G.i, log: G.log.length, kind: G.deck[G.i % G.deck.length].kind, go: b && [b.textContent, b.disabled], box: document.querySelector('.ar-qbox').className, body: document.getElementById('arGame').className }; })) + ' | ' + p.errors.join(' / '));
      });
      await sleep(900);
      const res = await p.evaluate(() => { const G = EduArena._state(), L = G.log[G.log.length - 1]; return { ok: L.ok, head: document.querySelector('#arFeedback .ar-fb-head').textContent.trim().slice(0, 60), marks: document.querySelectorAll('#arAnswers .is-bad').length, areas: document.querySelectorAll('#arAnswers .ak-area').length }; });
      await ctx.shot(p, `dang-${kind}-${good ? 'dung' : 'sai'}.png`, { fullPage: false });
      seen.push({ good, lim, fit, res });
      if (good) { await p.waitForSelector('#arNext', { timeout: 8000 }); await p.evaluate(() => document.getElementById('arNext').click()); await ready(p); }
    }
    check(`${kind}: làm đúng được chấm đúng, làm sai chấm sai, sai thì tô chỗ sai`, seen[0].res.ok && !seen[1].res.ok && (seen[1].res.marks > 0) && !p.errors.length, { seen, errors: p.errors });
    check(`${kind}: nút Chốt bật khi làm đủ, nằm trong màn 1366×650, không tràn ngang`, seen.every((s) => s.fit.on && s.fit.below <= 0 && s.fit.wide <= 0), seen.map((s) => s.fit));
    await p.closeAll();

    const m = await page({ width: 375, height: 740 });
    await start(m, kind);
    const mob = await m.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('.ak button:not([hidden])')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 36).length }));
    await ctx.shot(m, `dang-${kind}-m.png`, { fullPage: false });
    check(`${kind}: điện thoại không tràn ngang, nút đủ to để bấm`, mob.wide <= 0 && mob.small === 0, mob);
    await m.closeAll();
  }

  // Bộ trộn: trắc nghiệm không còn chiếm hết trận
  const p = await page({ width: 1366, height: 650 });
  await p.goto(base + 'arena.html?vai=solo', { waitUntil: 'networkidle0' });
  const mix = await p.evaluate(() => { const A = EduArena.api, C = EduArenaCore, out = []; const qs = A.deckSource().questions; for (let s = 1; s <= 20; s++) out.push(C.buildDeck(qs, C.rngFrom(s), 10, A.kinds()).map(C.kindOf)); return { choice: out.flat().filter((k) => k === 'choice').length / out.flat().length, kinds: new Set(out.flat()).size }; });
  check('trận 10 câu: trắc nghiệm dưới một nửa, có từ 4 dạng trở lên', mix.choice < 0.5 && mix.kinds >= 4, mix);
  const old = await p.evaluate(() => { EduArena._store().prefs.kinds = ['choice', 'multi', 'order', 'match']; const all = EduArena.api.kinds().length; EduArena._store().prefs.kindsV = 2; return [all, EduArena.api.kinds().length]; });
  check('máy đã lưu "tất cả dạng" từ bản cũ vẫn có dạng mới; tự tắt ở bản mới thì giữ ý em', old[0] === 8 && old[1] === 4, old);
  await p.closeAll();
  await room(ctx);
}

/** Bộ 4 câu thật, mỗi dạng 1 câu, dựng bằng chính lõi của Đấu trường. */
function realDeck() {
  const root = new URL('../../../', import.meta.url), require = createRequire(import.meta.url);
  const X = require(new URL('js/arena/arena-kinds-core.js', root).pathname.replace(/^\/([A-Z]:)/i, '$1'));
  const all = [];
  const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x.type && x.question !== undefined) all.push(x); else Object.values(x).forEach(walk); } };
  ['Spark__LV1', 'IC3__LV3', 'IC3__LV1'].forEach((f) => walk(JSON.parse(fs.readFileSync(new URL(`data/ic3/${f}.json`, root), 'utf8'))));
  let n = 7;
  const rng = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  return KINDS.map((k) => X.finalize(all.map((q) => X.convert(q, new Set([k]))[0]).find((c) => c && (k !== 'fill' || !c.reuse) && (k !== 'sort' || c.rows.length >= 4)), rng));
}

/** Phòng cả lớp: câu dạng mới tới máy học sinh không kèm đáp án, chấm đúng, màn chiếu hiện ghim và số em đúng từng ý. */
async function room(ctx) {
  const { check, sleep } = ctx;
  const deck = realDeck();
  const r = await openRoom(ctx, { deck, virtual: 24, students: ['Bin'], secs: 20 });
  const { host } = r, s = r.pupils[0];
  for (const q of deck) {
    const kind = q.kind;
    await r.next(); await sleep(kind === 'spot' ? 900 : 400);
    const got = await s.evaluate(() => { const m = EduArenaRoom._player().q; return { keys: Object.keys(m).filter((k) => ['correct', 'areas', 'correctIdx', 'expl'].includes(k)), secs: m.secs }; });
    check(`phòng, ${kind}: máy học sinh không nhận được đáp án, thêm giờ theo dạng`, !got.keys.length && got.secs >= 20, got);
    const fit = async (p) => p.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]);
    const f1 = [await fit(host), await fit(s)];
    await s.bringToFront(); await ctx.shot(s, `phong-${kind}-hs.png`, { fullPage: false });
    const right = kind === 'spot' ? q.correct.map((i) => { const a = q.areas[i]; return Math.round((a.x + a.w / 2) * 10) * 1000 + Math.round((a.y + a.h / 2) * 10); }) : q.correct;
    await host.evaluate((ok, k) => { // 24 em giả lập: 2/3 đúng, còn lại sai
      const R = EduArenaRoomCore, rm = EduArenaRoom._host().room, opt = R.current(rm).options.length;
      rm.order.filter((id) => /^v\d+$/.test(id)).forEach((id, j) => {
        let a = ok.slice();
        if (j % 3 === 0) a = k === 'spot' ? a.map((v, t) => (100 + j * 30) * 1000 + 300 + t * 90 + j * 12) : k === 'word' ? a.slice().reverse() : a.map((v, t) => (t ? v : (v + 1) % opt));
        if (k === 'spot' && j % 3) a = a.map((v) => v + (j % 5) * 4);
        R.submit(rm, id, rm.i, a, rm.qStartAt + 2000 + j * 300);
      });
    }, right, kind);
    if (kind === 'spot') { const b = await s.evaluate(() => { const x = document.querySelector('.ak-pic').getBoundingClientRect(); return [x.left, x.top, x.width, x.height]; }); for (const v of right) await s.mouse.click(b[0] + b[2] * Math.floor(v / 1000) / 1000, b[1] + b[3] * (v % 1000) / 1000); }
    else for (const k of right) { await s.evaluate((n) => document.querySelector(`#arPAnswers :is([data-bin="${n}"], [data-w="${n}"], [data-t="${n}"])`).click(), k); await sleep(60); }
    await s.waitForFunction(() => { const b = document.querySelector('#arPAnswers .ar-kind-go'); return b && !b.disabled; }, { timeout: 5000 }).catch(() => {}); // máy bận: chờ chọn đủ
    await s.evaluate(() => document.querySelector('#arPAnswers .ar-kind-go').click());
    // Chờ máy giáo viên NHẬN câu trả lời của Bin rồi mới công bố (trước: chờ cứng 300 ms — máy bận thì
    // câu chưa tới nơi, Bin bị tính sai, cả lớp còn 16/25).
    await host.waitForFunction(() => { const R = EduArenaRoom._host().room; return Object.keys(R.answers).some((id) => R.players[id] && R.players[id].name === 'Bin'); }, { timeout: 8000 }).catch(() => {});
    await sleep(150);
    await host.bringToFront(); await ctx.shot(host, `phong-${kind}-chieu.png`, { fullPage: false });
    await r.reveal();
    const dbg = await s.evaluate(() => { const P = EduArenaRoom._player(); return { sent: P.sent, answered: P.answered, k: P.k || P.myK, go: document.querySelector('#arPAnswers .ar-kind-go')?.textContent }; }).catch((e) => e.message);
    const hostGot = await host.evaluate(() => { const R = EduArenaRoom._host().room; return Object.entries(R.answers).filter(([id]) => R.players[id] && R.players[id].name === 'Bin').map(([, a]) => a.k); });
    const out = { dbg, hostGot, pupil: await s.evaluate(() => document.querySelector('.ar-res-verdict b').textContent), last: await host.evaluate(() => { const L = EduArenaRoom._host().room.last; return { right: L.right, parts: L.parts, pins: L.pins && L.pins.length, shown: document.querySelectorAll('#arRoomBody .ak-pin').length, cnt: document.querySelectorAll('#arRoomBody .ak-cnt').length }; }), fit: [...f1, await fit(host), await fit(s)] };
    await ctx.shot(host, `phong-${kind}-chieu-kq.png`, { fullPage: false });
    await s.bringToFront(); await ctx.shot(s, `phong-${kind}-hs-kq.png`, { fullPage: false });
    check(`phòng, ${kind}: em làm đúng được tính đúng, cả lớp ${out.last.right}/25 em đúng`, out.pupil === 'Đúng' && out.last.right >= 15 && out.last.right < 25, out);
    check(`phòng, ${kind}: màn chiếu hiện ${kind === 'spot' ? 'ghim của cả lớp' : 'kết quả'}`, kind === 'spot' ? out.last.shown === out.last.pins && out.last.pins >= 25 : kind === 'word' || out.last.cnt === q.correct.length, out.last);
    check(`phòng, ${kind}: không tràn ngang, màn học sinh lúc trả lời không phải cuộn`, out.fit.every((f) => f[1] <= 0) && f1[1][0] <= 1, out.fit);
  }
  const errs = [host, s].flatMap((p) => p.errors);
  check('phòng: không lỗi JS', !errs.length, errs);
  await r.close();
}
