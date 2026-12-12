/* ============================================================
   js/kpi-hub/kpi-folder.js — tự động hoá qua thư mục KPI trên máy (File System Access, Chrome/Edge máy tính).
   Cấu trúc thư mục, giống trên SharePoint:
     KPI/                              ← thư mục được nối
       <file KPI cá nhân>.xlsm, file tổng hợp, ảnh BM03_T12.png…   (file nguồn, tên gì cũng được)
       DA DIEN/<file KPI cá nhân>.xlsm                             (trang ghi bản đã điền vào đây)
       DA_GVTH_<mã>_<Họ tên>/THANG 01…12/KPI_n.xlsx, KPI_6.pdf|png  (minh chứng; trang đọc, soát và bù file thiếu)
   Nối thẳng vào thư mục cá nhân cũng được. Có thể nối thêm 1 thư mục nguồn chung (chỉ đọc).
   File đã đọc được ghi nhớ theo dung lượng + giờ sửa (years[năm].tree), lần sau chỉ đọc file mới hoặc vừa sửa.
   Trang KHÔNG xoá file nào, không tự ghi đè file nào. 0 lượt Firebase, 0 lượt Apps Script.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduKpiApp, C = global.EduKpiCore, S = global.EduKpiScore, G = global.EduKpiGuide, X = global.EduKpiXlsx;
  const { toast, save, render } = A;
  const st = () => A.state(), yr = () => A.yr();
  const FILLED = 'DA DIEN', READABLE = /\.(xlsx|xlsm|pdf|png|jpe?g)$/i;
  const can = () => typeof global.showDirectoryPicker === 'function' && !!global.indexedDB;

  // ── Nhớ thư mục (IndexedDB: localStorage không giữ được quyền vào thư mục) ──
  function idb(mode, fn) {
    return new Promise((ok, no) => {
      const o = global.indexedDB.open('kpihub', 1);
      o.onupgradeneeded = () => o.result.createObjectStore('kv');
      o.onerror = () => no(o.error);
      o.onsuccess = () => { const t = o.result.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => { o.result.close(); ok(r && r.result); }; t.onerror = () => { o.result.close(); no(t.error); }; };
    });
  }
  const slot = () => 'folder:' + A.key();
  let link = null;      // { handle, name, year, src: { handle, name } | null }
  let granted = false, busy = false, home = null; // home: thư mục chứa THANG 01…12 → { handle, name, path }
  const usable = () => !!link && link.year === st().year;
  const ready = () => usable() && granted;
  const keep = () => idb('readwrite', (s) => s.put(link, slot()));
  async function permit(handle, mode, ask) {
    if (!handle.queryPermission) return true;
    if (await handle.queryPermission({ mode }) === 'granted') return true;
    return ask ? await handle.requestPermission({ mode }) === 'granted' : false;
  }
  async function allow(ask) {
    granted = await permit(link.handle, 'readwrite', ask);
    link.srcOk = !!link.src && await permit(link.src.handle, 'read', ask).catch(() => false);
    return granted;
  }

  // ── Liệt kê ──
  async function children(dir) { const o = []; for await (const h of dir.values()) if (!/^(\.|~\$)/.test(h.name)) o.push(h); return o; }
  async function listing() {
    const out = [], top = await children(link.handle), dirs = top.filter((h) => h.kind === 'directory');
    const src = (list, path) => list.forEach((h) => { if (h.kind === 'file' && READABLE.test(h.name)) out.push({ h, path: path + h.name, name: h.name }); });
    src(top, '');
    home = { handle: link.handle, name: link.name, path: '' };
    let months = dirs.filter((d) => G.monthOfFolder(d.name));
    if (!months.length) {
      const found = [];
      for (const d of dirs) { if (d.name === FILLED) continue; const c = await children(d), m = c.filter((x) => x.kind === 'directory' && G.monthOfFolder(x.name)); if (m.length) found.push({ d, c, m }); }
      const mine = found.find((f) => C.norm(G.personOfFolder(f.d.name)) === C.norm(st().person || A.me().name)) || (found.length === 1 ? found[0] : null);
      if (mine) { home = { handle: mine.d, name: mine.d.name, path: mine.d.name + '/' }; months = mine.m; src(mine.c, home.path); }
    }
    for (const d of months) {
      const m = G.monthOfFolder(d.name);
      (await children(d)).forEach((h) => { if (h.kind === 'file' && READABLE.test(h.name)) out.push({ h, path: C.folderName(m) + '/' + h.name, name: h.name, month: m }); });
    }
    const done = dirs.find((d) => d.name === FILLED);
    if (done) src(await children(done), FILLED + '/');
    if (link.srcOk) await shared(link.src.handle, 'nguon/', 0, out);
    return out;
  }
  /** Thư mục nguồn chung: chỉ Excel, sâu tối đa 2 cấp, bỏ qua file của năm khác. */
  async function shared(dir, path, depth, out) {
    for (const h of await children(dir)) {
      if (G.otherYear(h.name, link.year)) continue;
      if (h.kind === 'file' && /\.xlsx$/i.test(h.name)) out.push({ h, path: path + h.name, name: h.name, shared: true });
      else if (h.kind === 'directory' && depth < 2) await shared(h, path + h.name + '/', depth + 1, out);
    }
  }

  // ── Đọc ──
  /** Đọc file mới hoặc vừa sửa. → { read, made } */
  async function scan(opt) {
    const o = opt || {};
    if (!ready() || busy) return { read: 0, made: [] };
    busy = true;
    let read = 0, made = [];
    try {
      const list = await listing(), y = yr(), year = st().year;
      if (!st().person) { const p = G.personOfFolder(home.name); if (p) st().person = p; }
      const who = C.norm(st().person);
      if (y.treeFor !== who) { y.tree = {}; y.treeFor = who; }
      const paths = new Set(list.map((e) => e.path));
      Object.keys(y.tree).forEach((p) => {
        if (paths.has(p)) return;
        // Bản KPI cá nhân mới nhất bị gỡ khỏi thư mục: đọc lại các bản còn lại.
        if (y.tree[p].t === 'own') { Object.values(y.tree).forEach((r) => { if (r.t === 'own') r.sig = ''; }); Object.values(y.books).forEach((b) => { delete b.at; }); }
        delete y.tree[p];
      });
      const fresh = [];
      for (const e of list) {
        const f = await e.h.getFile(), sig = f.size + ':' + f.lastModified, rec = y.tree[e.path];
        e.at = f.lastModified; e.sig = sig; e.get = async () => (await e.h.getFile()).arrayBuffer();
        if (e.shared && f.lastModified < new Date(link.year, 1, 1).getTime()) continue; // số liệu năm này chỉ có từ tháng 2
        if (rec && rec.sig === sig) A.register(e, rec); else fresh.push(e);
      }
      // Minh chứng theo tháng tăng dần, rồi file tổng hợp cũ → mới (số mới đè số cũ).
      fresh.sort((a, b) => (b.month ? 1 : 0) - (a.month ? 1 : 0) || (a.month || 0) - (b.month || 0) || C.isCopy(b.name) - C.isCopy(a.name) || a.at - b.at);
      for (const e of fresh) {
        if (st().year !== year) return { read, made };
        if (fresh.length > 5 && read % 5 === 0) toast(`Đang đọc ${read + 1}/${fresh.length} file trong thư mục…`);
        y.tree[e.path] = Object.assign({ sig: e.sig }, await study(e));
        read++;
      }
      if (read) { A.fixPerson(); y.treeFor = C.norm(st().person); save(); }
    } finally { busy = false; }
    if (st().auto !== false && o.auto !== false) made = (await fillGaps([st().month], true)).made;
    if (read || made.length) {
      if (o.quiet) A.quietRender(); else render();
      toast(`Đã đọc ${read} file trong thư mục.${made.length ? ` Đã tự tạo ${made.join(', ')}.` : ''}`);
    }
    return { read, made };
  }
  /** Đọc 1 file: lấy số, và soát nếu là minh chứng trong THANG mm. → bản ghi lưu vào tree */
  async function study(e) {
    try {
      const buffer = await e.get(), kind = A.magic(buffer);
      const rec = await A.ingest(Object.assign({ buffer }, e), kind, true) || { t: '' };
      if (e.month) {
        if (kind === 'xlsx') await A.lib('excel');
        Object.assign(rec, await X.inspect(global.ExcelJS, { name: e.name, kind, buffer }, e.month, st().person));
      }
      return rec;
    } catch (err) { console.warn('[KPI Hub]', e.path, err); return { t: '', lv: e.month ? 'bad' : '', notes: ['Không đọc được file'] }; }
  }
  const trySafe = (fn) => async (...a) => {
    try { return await fn(...a); } catch (e) {
      console.warn('[KPI Hub]', e);
      toast(e.name === 'NotFoundError' ? 'Không còn thấy thư mục KPI đã nối. Hãy nối lại.' : e.name === 'NoModificationAllowedError' || e.name === 'InvalidStateError' ? 'Không ghi được, có thể file đang mở trong Excel. Đóng file rồi thử lại.' : e.message || 'Có lỗi, thử lại.');
      return null;
    }
  };

  // ── Ghi ──
  async function exists(dir, name) { try { await dir.getFileHandle(name); return true; } catch (e) { if (e.name === 'NotFoundError') return false; throw e; } }
  async function write(dir, name, data) { const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); try { await w.write(data); await w.close(); } catch (e) { await w.abort().catch(() => {}); throw e; } }
  /** Thư mục THANG mm đang có (tên có thể viết khác: "Tháng 9"), chưa có thì tạo. */
  async function monthDir(m) {
    for (const h of await children(home.handle)) if (h.kind === 'directory' && G.monthOfFolder(h.name) === m) return h;
    return home.handle.getDirectoryHandle(C.folderName(m), { create: true });
  }
  const status = (m) => G.evidenceStatus(m, yr().data, yr().tree || {}, (id) => C.cell(id, m, st().person, A.ctx()).value);
  /**
   * Tạo file minh chứng còn thiếu của các tháng, KHÔNG ghi đè. → { made: ['THANG 12/KPI_1.xlsx'], miss: [...] }
   * strict (chạy tự động): chỉ tạo khi số đã có và nguồn đã được xác nhận.
   */
  async function fillGaps(months, strict) {
    const made = [], miss = [];
    if (!ready() || !home || !st().person || busy) return { made, miss };
    busy = true;
    try {
      for (const m of months) {
        for (const s of status(m).filter((x) => x.need && !x.path)) {
          const where = C.folderName(m) + '/' + s.file;
          if (strict && (!A.hasSource(s, m) || (s.src !== 'bm03' && C.cell(s.id, m, st().person, A.ctx()).state !== 'ready'))) continue;
          try {
            if (!A.hasSource(s, m)) throw new Error('chưa có file nguồn');
            const data = await A.buildEvidence(s, m), dir = await monthDir(m);
            if (await exists(dir, s.file)) continue;
            await write(dir, s.file, data); made.push(where);
          } catch (e) { if (e.name && e.name !== 'Error') throw e; miss.push(`${where}: ${e.message}`); }
        }
      }
    } finally { busy = false; }
    if (made.length) await scan({ quiet: true, auto: false }); // soát luôn file vừa tạo
    return { made, miss };
  }
  /** Làm trọn bộ 1 tháng: bù file thiếu, làm lại file chưa đạt (hỏi trước), điền bản sao file KPI cá nhân vào DA DIEN. */
  async function runMonth() {
    await scan({ quiet: true, auto: false });
    const m = st().month, gap = await fillGaps([m], false), made = gap.made, miss = gap.miss;
    const redo = status(m).filter((x) => x.need && x.path && x.lv && A.hasSource(x, m));
    if (redo.length && global.confirm(`${C.folderName(m)} có file chưa đạt chuẩn: ${redo.map((x) => x.name).join(', ')}. Làm lại và ghi đè các file này?`)) {
      const dir = await monthDir(m);
      for (const r of redo) { try { await write(dir, r.file, await A.buildEvidence(r, m)); made.push(C.folderName(m) + '/' + r.file); } catch (e) { if (e.name !== 'Error') throw e; miss.push(`${r.file}: ${e.message}`); } }
    }
    const own = await A.share.build(); let filled = '';
    if (own) {
      await write(await link.handle.getDirectoryHandle(FILLED, { create: true }), own.name, own.data);
      made.push(FILLED + '/' + own.name); filled = `${own.cells} số, ${own.links} link`;
    }
    yr().log[m] = { files: made, miss, to: link.name, filled }; save();
    await scan({ quiet: true, auto: false });
    render();
    toast(made.length ? `Đã tạo ${made.length} file${miss.length ? `, còn ${miss.length} file chưa làm được` : ''}.` : miss.length ? `Còn ${miss.length} file chưa làm được, xem bước 3.` : `Tháng ${m} không còn file nào phải tạo.`);
  }

  // ── Nối, bỏ nối ──
  async function connect() {
    let handle; try { handle = await global.showDirectoryPicker({ id: 'kpihub', mode: 'readwrite' }); } catch (e) { if (e.name === 'AbortError') return; throw e; }
    link = { handle, name: handle.name, year: st().year, src: link && link.src || null }; yr().tree = {};
    await keep(); await allow(true);
    const r = await scan();
    if (!r.read) toast('Đã nối thư mục, chưa thấy file KPI nào trong đó.');
    render();
  }
  async function connectSource() {
    let handle; try { handle = await global.showDirectoryPicker({ id: 'kpihub-src', mode: 'read' }); } catch (e) { if (e.name === 'AbortError') return; throw e; }
    link.src = { handle, name: handle.name }; await keep(); await allow(true);
    await scan(); render();
  }
  async function forget() { link = null; granted = false; home = null; if (global.indexedDB) await idb('readwrite', (s) => s.delete(slot())).catch(() => {}); }
  async function start() {
    if (!can()) return;
    link = await idb('readonly', (s) => s.get(slot())).catch(() => null) || null;
    if (!link) return;
    await allow(false);
    if (granted) await scan({ quiet: true });
    A.quietRender();
  }
  // Quay lại trang sau khi sửa file trong Excel hoặc vừa tải file mới về: đọc phần thay đổi.
  const again = trySafe(() => scan({ quiet: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); });

  A.folder = {
    can, usable, ready, status, forget, start: trySafe(start), connect: trySafe(connect), connectSource: trySafe(connectSource), runMonth: trySafe(runMonth),
    allow: trySafe(async () => { if (await allow(true)) await scan(); else toast('Trình duyệt chưa cho phép đọc thư mục.'); render(); }),
    fillYear: trySafe(async (months) => {
      await scan({ quiet: true, auto: false });
      const r = await fillGaps(months, false); render();
      toast(r.made.length ? `Đã bù ${r.made.length} file.${r.miss.length ? ` Còn ${r.miss.length} file chưa có nguồn.` : ''}` : r.miss.length ? `Chưa bù được ${r.miss.length} file vì thiếu file nguồn.` : 'Không thiếu file nào.');
      return r;
    }),
    again, changed: again,
    info: () => (link ? { name: link.name, year: link.year, home: home && home.path ? home.name : '', src: link.src ? link.src.name : '', srcOk: !!link.srcOk } : null),
  };
})(window);
