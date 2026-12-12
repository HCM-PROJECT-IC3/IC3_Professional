// Phòng cả lớp (Đấu trường) không cần mạng: thay PeerJS bằng kênh BroadcastChannel giữa các tab cùng hồ sơ,
// tắt đường dự phòng Firestore, bỏ qua bước đăng nhập giáo viên. Mọi thứ khác là mã thật của js/arena/.

/** Chạy trong trang TRƯỚC mọi script: window.Peer giả (js/arena/arena-room.js thấy đã có Peer thì không tải thư viện). */
function fakePeer() {
  const bus = new BroadcastChannel('fake-peerjs');
  const emitter = () => {
    const h = {};
    return { on(e, f) { (h[e] = h[e] || []).push(f); return this; }, emit(e, a) { (h[e] || []).slice().forEach((f) => f(a)); } };
  };
  function conn(id, post) {
    const c = emitter();
    c.open = false; c.id = id;
    c.send = (m) => post({ k: 'data', m: JSON.parse(JSON.stringify(m)) });
    c.close = () => { if (!c.open) return; c.open = false; post({ k: 'close' }); c.emit('close'); };
    return c;
  }
  window.Peer = class {
    constructor(id, opts) {
      Object.assign(this, emitter());
      this.id = typeof id === 'string' ? id : 'p' + Math.random().toString(36).slice(2);
      void opts;
      this.open = false; this.destroyed = false; this.conns = new Map();
      bus.addEventListener('message', this.h = (e) => this.recv(e.data));
      setTimeout(() => { this.open = true; this.emit('open', this.id); }, 10);
    }
    make(other, id) { const c = conn(id, (x) => bus.postMessage({ to: other, from: this.id, id, ...x })); this.conns.set(id, c); return c; }
    recv(d) {
      if (d.to !== this.id || this.destroyed) return;
      let c = this.conns.get(d.id);
      if (d.k === 'hi') { c = this.make(d.from, d.id); this.emit('connection', c); c.open = true; bus.postMessage({ to: d.from, from: this.id, id: d.id, k: 'ok' }); c.emit('open'); return; }
      if (!c) return;
      if (d.k === 'ok') { c.open = true; c.emit('open'); }
      if (d.k === 'data') c.emit('data', d.m);
      if (d.k === 'close' && c.open) { c.open = false; c.emit('close'); }
    }
    connect(to) { const id = Math.random().toString(36).slice(2); const c = this.make(to, id); setTimeout(() => bus.postMessage({ to, from: this.id, id, k: 'hi' }), 10); return c; }
    reconnect() {}
    destroy() { this.destroyed = true; this.conns.forEach((c) => c.close()); bus.removeEventListener('message', this.h); }
  };
}

const DECK = [
  ['Để đóng một thẻ trình duyệt, em có thể dùng tổ hợp phím nào?', ['Ctrl + Tab', 'Ctrl + D', 'Ctrl + T', 'Ctrl + W'], 3, 'Để đóng thẻ trình duyệt, em nhấp vào dấu X hoặc dùng Ctrl + W.'],
  ['Để di chuyển giữa các thẻ trình duyệt, em có thể dùng tổ hợp phím nào?', ['Ctrl + T', 'Ctrl + W', 'Ctrl + D', 'Ctrl + Tab'], 3, 'Để di chuyển giữa các thẻ, em nhấp vào thẻ muốn đến hoặc dùng Ctrl + Tab.'],
  ['Phần mềm nào dùng để soạn thảo văn bản?', ['Microsoft Word', 'Microsoft Excel', 'Paint', 'Máy tính bỏ túi'], 0, 'Microsoft Word là phần mềm soạn thảo văn bản.'],
  ['Khi nhận được một liên kết lạ từ người không quen, em nên làm gì?', ['Bấm vào xem thử cho biết', 'Gửi tiếp cho các bạn trong lớp', 'Không bấm và báo cho thầy cô hoặc bố mẹ', 'Nhập mật khẩu của em để kiểm tra'], 2, 'Liên kết lạ có thể dẫn tới trang lừa đảo.'],
].map(([text, options, correctIdx, expl], i) => ({ uid: 'e2e' + i, kind: 'choice', text, options, correctIdx, expl, img: '' }));

const NAMES = ['NHƯ', 'Lê Đình Thiên Phúc', 'THANH TÚ', 'khoi', 'võ anh kiệt', 'tiên', 'trường', 'Châu', 'Minh An', 'khang haha67', 'Ha My ne', 'an nguyên', 'a n h',
  'NGUYEN HOANG LONG', 'huybakhi', 'nguyễn trương thùy tiên', 'Quybff', 'Nguyễn Gia Linh', 'nguyen tuan kiet', 'Huỳnh Ngọc Khánh Linh', 'tran ngoc gia han', 'THYbeo',
  'tho', 'nguyeng thi huyen my', 'bao duy', 'lam an67 67 67', 'Le Thai dieu linh', 'Nguyên pham HẢI ĐĂNG', 'Dausy'];

// Tab không đứng trước vẫn phải chạy như đang hiện (hẹn giờ, requestAnimationFrame); chờ bằng nhịp 100 ms cho chắc.
async function keepAwake(p) { const c = await p.createCDPSession(); await c.send('Emulation.setFocusEmulationEnabled', { enabled: true }); }
export const waitSel = (p, sel, timeout = 10000) => p.waitForFunction((s) => !!document.querySelector(s), { timeout, polling: 100 }, sel);

/** Mở 1 phòng: trang giáo viên + các trang học sinh thật (`students`) + `virtual` em giả lập ngay trong máy người dẫn. */
export async function openRoom(ctx, { mode = 'speed', students = ['QUÔC MANH .'], virtual = 29, size = { width: 1366, height: 650 }, deck = DECK, secs = 20 } = {}) {
  const { base, page } = ctx;
  const host = await page(size);
  await keepAwake(host);
  await host.evaluateOnNewDocument(fakePeer);
  await host.goto(base + 'arena.html', { waitUntil: 'domcontentloaded' });
  await host.evaluate(() => {
    localStorage.setItem('eduquiz_arena_relay_off', '1');
    localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: '', players: {}, prefs: { mode: 'speed', count: 10 } }));
  });
  await host.goto(base + 'arena.html', { waitUntil: 'networkidle0' });
  // Mã thật của nút "Tiếp tục điều khiển": đặt phòng đã dựng vào chỗ lưu rồi khôi phục → không phụ thuộc ngân hàng câu.
  const code = await host.evaluate((o) => {
    window.EduArenaTeacher.ok = () => true;
    const R = window.EduArenaRoomCore;
    const room = R.createRoom({ code: 'G2GB42', mode: o.mode, deck: o.deck, count: o.deck.length, secs: o.secs, maxPlayers: 60, title: 'Bài 18. Làm quen với phần mềm soạn thảo' });
    o.names.forEach((name, k) => R.join(room, { cid: 'v' + k, name, face: k % 7 === 1 ? '🐼' : '🙂' }));
    localStorage.setItem('eduquiz_arena_room_host', JSON.stringify({ at: Date.now(), room }));
    window.EduArena.api.setRole('teacher', false);
    document.dispatchEvent(new CustomEvent('arena:mode'));
    document.querySelector('#arRoomResume [data-act="resume"]').click();
    return room.code;
  }, { mode, deck, secs, names: NAMES.slice(0, virtual) });
  await waitSel(host, '#arRoomBody .ar-room-bigcode', 10000);
  // Khôi phục phòng đặt mọi người về "mất kết nối"; em giả lập thì cho nối lại ngay.
  await host.evaluate(() => { const r = window.EduArenaRoom._host().room; Object.values(r.players).forEach((p) => { p.online = true; }); });

  const pupils = [];
  for (const name of students) {
    const p = await host.browserContext().newPage();
    await p.setViewport(size);
    p.errors = [];
    p.external = new Set();
    p.on('pageerror', (e) => p.errors.push(e.message));
    p.on('dialog', (d) => d.dismiss().catch(() => {}));
    p.on('request', (r) => { const u = r.url(); if (/^https?:/.test(u) && !u.startsWith(base)) p.external.add(new URL(u).host); });
    await keepAwake(p);
    await p.evaluateOnNewDocument(fakePeer);
    await p.goto(base + 'arena.html?phong=' + code, { waitUntil: 'networkidle0' });
    await p.evaluate((n) => { const i = document.getElementById('arJoinName'); i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('arJoinForm').requestSubmit(); }, name);
    await waitSel(p, '#arPLobbyCount', 10000);
    pupils.push(p);
  }

  const room = {
    code, host, pupils,
    /** Bấm Bắt đầu / Câu tiếp, đợi cả lớp thấy câu. */
    async next() {
      await host.bringToFront();
      await host.evaluate(() => document.querySelector('#arRoomBody [data-act="next"]').click());
      await Promise.all(pupils.map((p) => waitSel(p, '#arPAnswers :is([data-pk], [data-kk], .ar-kind-go)', 8000)));
    },
    /** Em giả lập trả lời: pick(k, đáp án đúng, số thứ tự câu) → chỉ số phương án, hoặc null = chưa trả lời. */
    virtual(pickSrc, msOf) {
      return host.evaluate((src, msSrc) => {
        const R = window.EduArenaRoomCore, r = window.EduArenaRoom._host().room;
        const pick = new Function('k', 'ok', 'i', 'return (' + src + ')'), ms = new Function('k', 'return (' + msSrc + ')');
        r.order.filter((id) => /^v\d+$/.test(id)).forEach((id) => {
          const k = +id.slice(1), v = pick(k, R.current(r).correctIdx, r.i);
          if (v !== null && v !== undefined) R.submit(r, id, r.i, v, r.qStartAt + ms(k));
        });
      }, pickSrc, msOf || '1500 + k * 450');
    },
    answer: (p, k) => p.evaluate((n) => document.querySelector(`#arPAnswers [data-pk="${n}"]`).click(), k),
    /** Chốt câu rồi đợi qua nhịp "Đáp án là...". */
    async reveal() {
      await host.evaluate(() => { const b = document.querySelector('#arRoomBody [data-act="reveal"]'); if (b) b.click(); });
      await waitSel(host, '#arRoomBody [data-act="next"]', 8000);
      await Promise.all(pupils.map((p) => waitSel(p, '.ar-room-result', 8000)));
      await ctx.sleep(1600);
    },
    close: () => host.closeAll(),
  };
  return room;
}
