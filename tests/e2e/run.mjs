#!/usr/bin/env node
/* ============================================================
   tests/e2e/run.mjs — kiểm thử trình duyệt thật (Chrome headless) cho trang cũ + app 2.0.

   KHÔNG gọi Firebase thật: đăng nhập / tải dữ liệu nhân sự được THAY bằng bản giả ngay trong
   trình duyệt (chặn js/auth.js); học sinh, lộ trình, game chỉ dùng localStorage + file tĩnh.
   Mọi bộ đều kiểm "không request nào tới Firestore/Google" ở chỗ cần.

   Chạy:   cd tests/e2e && npm ci && npm test
           npm test -- learning deeplink        (chỉ chạy vài bộ)
           E2E_SHOTS=../../.e2e-shots npm test  (lưu ảnh chụp màn hình)
   Chrome: tự tìm ở chỗ cài mặc định (Windows/macOS/Linux) hoặc đặt CHROME_PATH.
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startServer } from './server.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// E2E_ROOT=../../dist-hosting: chạy cả bộ trên bản rút gọn cho Firebase Hosting (scripts/build-hosting.mjs).
const ROOT = process.env.E2E_ROOT ? path.resolve(process.env.E2E_ROOT) : path.resolve(HERE, '..', '..');
const SUITES = ['foundation', 'kpi', 'offline', 'student', 'learning', 'deeplink', 'plain-text', 'play', 'minigames', 'firebase-reads', 'lich-giang-day', 'lich-day-thay', 'lich-google-sheet', 'lich-excel-sharepoint', 'arena-room', 'arena-solo', 'arena-home', 'arena-viet', 'arena-kinds', 'arena-san', 'arena-cau', 'arena-the-thao', 'toa-nha', 'kham-pha', 'so-dau-bai-diem-danh', 'tai-lieu', 'soan-de', 'select-picker', 'giao-vien-truong', 'ma-truong', 'su-kien', 'trang-chu', 'lam-bai', 'tu-hoc', 'tu-hoc-toan', 'tiep-can', 'tiep-can-quan-tri', 'doi-song', 'pages', 'teacher', 'coordinator', 'admin', 'quan-ly', 'quan-tri', 'techrealm', 'responsive', 'khung-hinh'];

function findChrome() {
  const c = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const hit = c.find((p) => fs.existsSync(p));
  if (!hit) throw new Error('Không tìm thấy Chrome — đặt biến CHROME_PATH');
  return hit;
}

const only = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const skip = (process.env.E2E_SKIP || '').split(',').filter(Boolean); // E2E_SKIP=responsive,khung-hinh: bỏ vài bộ
let run = (only.length ? SUITES.filter((s) => only.includes(s)) : SUITES).filter((s) => !skip.includes(s));
// E2E_SHARD=k/n (CI): chia các bộ cho n máy chạy song song, máy k lấy phần của mình. Chia theo số giây đo được
// (SECS: đo trên máy có card hình 26/12/2026; bộ mới chưa có số coi như 30s): bộ nặng nhất đặt trước vào máy đang nhẹ nhất.
const SECS = {
  foundation: 5, kpi: 13, offline: 14, student: 7, learning: 8, deeplink: 37, 'plain-text': 4, play: 54, minigames: 83,
  'firebase-reads': 5, 'lich-giang-day': 13, 'lich-day-thay': 12, 'lich-google-sheet': 15, 'lich-excel-sharepoint': 25, 'arena-room': 139, 'arena-solo': 152, 'arena-home': 67, 'arena-viet': 133,
  'arena-kinds': 86, 'arena-san': 206, 'arena-cau': 109, 'arena-the-thao': 469, 'toa-nha': 110, 'kham-pha': 56, 'so-dau-bai-diem-danh': 65,
  'tai-lieu': 3, 'soan-de': 3, 'select-picker': 2, 'giao-vien-truong': 3, 'ma-truong': 61, 'su-kien': 76, 'trang-chu': 46,
  'lam-bai': 51, 'tu-hoc': 6, 'tu-hoc-toan': 15, 'tiep-can': 90, 'tiep-can-quan-tri': 120, 'doi-song': 150, pages: 127, teacher: 51, coordinator: 22, admin: 12, 'quan-ly': 14, 'quan-tri': 15, techrealm: 39, responsive: 2053, 'khung-hinh': 2094,
};
if (process.env.E2E_SHARD) {
  const [k, n] = process.env.E2E_SHARD.split('/').map(Number);
  if (!(n >= 1 && k >= 1 && k <= n)) throw new Error('E2E_SHARD phải dạng k/n, vd 2/4');
  const load = Array(n).fill(0), mine = new Set();
  for (const s of [...run].sort((a, b) => (SECS[b] || 30) - (SECS[a] || 30))) {
    const i = load.indexOf(Math.min(...load));
    load[i] += SECS[s] || 30;
    if (i === k - 1) mine.add(s);
  }
  run = run.filter((s) => mine.has(s));
  console.log(`Phần ${k}/${n}: ${run.join(', ')} (≈ ${Math.round(load[k - 1])}s)`);
}
const shots = process.env.E2E_SHOTS ? path.resolve(process.env.E2E_SHOTS) : null;
if (shots) fs.mkdirSync(shots, { recursive: true });

const { server, base } = await startServer(ROOT);
// E2E_NETLOG=<thư mục>: nhật ký mạng của CẢ Chrome (mọi trang, service worker, tiến trình nền), 1 file/bộ — để chứng
// minh bộ kiểm thử không chạm Firestore/Firebase Auth ở bất kỳ đâu (node netlog-check.mjs <thư mục>/*.json).
const netlog = process.env.E2E_NETLOG ? path.resolve(process.env.E2E_NETLOG) : null;
if (netlog) fs.mkdirSync(netlog, { recursive: true });
const chrome = findChrome();
// MỖI BỘ 1 Chrome RIÊNG (13/11/2026): chạy cả 11 bộ trên 1 Chrome (~40 hồ sơ, nhiều service worker) làm Chrome sập giữa
// chừng ("Connection closed") → mọi bộ sau hỏng dây chuyền — gặp ở CI (ít RAM) và tái hiện được trên máy.
const launch = (name) => puppeteer.launch({
  executablePath: chrome,
  headless: true,
  // Máy CI không có card hình: Chrome mới chỉ cho WebGL chạy bằng phần mềm (SwiftShader) khi bật cờ này → Đấu trường 3D mới dựng được.
  // E2E_CHROME_ARGS="--disable-gpu": giả máy CI ngay trên máy có card hình (chạy cùng E2E_GPU=0).
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', ...(process.env.E2E_CHROME_ARGS || '').split(' ').filter(Boolean),
    ...(netlog ? [`--log-net-log=${path.join(netlog, name + '.json')}`, '--net-log-capture-mode=Default'] : [])],
});
// Trên GitHub Actions: mỗi kiểm tra lỗi thành 1 annotation (::error) — đọc được qua API công khai, không cần tải log.
const gha = !!process.env.GITHUB_ACTIONS;
const ghaEscape = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');

// Chrome sập / promise không ai bắt: Node tự thoát mà không ghi gì đọc được từ ngoài. In lý do rồi mới thoát.
let dangChay = '';
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, (e) => {
  const loi = (e && (e.stack || e.message)) || String(e);
  console.log(`  ✗ ${dangChay}: tiến trình kiểm thử dừng đột ngột (${ev})\n      → ${loi}`);
  if (gha) console.log(`::error title=E2E ${dangChay}::${ghaEscape(`Dừng đột ngột (${ev}) → ${loi.slice(0, 1500)}`)}`);
  process.exit(1);
});

// E2E_CHAM=4: làm CPU của trang chậm 4 lần, để bắt tại máy những kiểm tra chỉ hỏng khi máy CI chậm.
const CHAM = Number(process.env.E2E_CHAM) || 1;

let failed = 0;
let total = 0;
const started = Date.now();
for (const name of run) {
  dangChay = name;
  const browser = await launch(name);
  const results = [];
  const check = (label, ok, info) => {
    results.push(ok);
    total++;
    if (!ok) failed++;
    const detail = ok || info === undefined ? '' : JSON.stringify(info).slice(0, 1500);
    console.log(`  ${ok ? '✓' : '✗'} ${label}${detail ? '\n      → ' + detail : ''}`);
    if (!ok && gha) console.log(`::error title=E2E ${name}::${ghaEscape(label + (detail ? ' → ' + detail : ''))}`);
  };
  // Máy CI không có card hình: WebGL chạy bằng CPU, Đấu trường thấy vẽ chậm thì tự về Tranh vẽ (đúng ý cho máy yếu thật),
  // nên các kiểm tra cần đi lại / quay máy trong cảnh 3D chỉ chạy ở máy có card hình. E2E_GPU=1 ép chạy, E2E_GPU=0 ép bỏ.
  const gpu = process.env.E2E_GPU ? process.env.E2E_GPU === '1' : !process.env.GITHUB_ACTIONS;
  const boQua = (label) => console.log(`  – ${label} (bỏ qua: máy không có card hình)`);
  const ctx = {
    base, root: ROOT, browser, check, gpu,
    /** Kiểm tra cần 3D chạy bằng card hình thật. */
    check3d: (label, ok, info) => (gpu ? check(label, ok, info) : boQua(label)),
    /** Mở đầu một khối kiểm tra cần 3D thật: `if (ctx.co3d('G2 đi bộ')) { ... }`. */
    co3d: (label) => gpu || (boQua(label), false),
    /** Trang mới trong 1 hồ sơ sạch (localStorage/IndexedDB riêng); gom lỗi JS + request ra ngoài. */
    async page({ width = 1366, height = 900 } = {}) {
      // Đóng 1 hồ sơ còn service worker (app 2.0 + sảnh cũ đều đăng ký sw.js) đôi khi làm lệnh tạo hồ sơ kế tiếp
      // báo "Session with given id not found" (phiên SW cũ của CDP) — lỗi của công cụ, thử lại là qua.
      let bc;
      for (let i = 0; ; i++) {
        try { bc = await browser.createBrowserContext(); break; } catch (e) {
          if (i >= 3 || !/Session with given id not found|Target closed/.test(e.message)) throw e;
          await new Promise((r) => setTimeout(r, 300));
        }
      }
      const p = await bc.newPage();
      await p.setViewport({ width, height });
      p.setDefaultNavigationTimeout(90000); // máy CI vẽ 3D bằng CPU: mở Đấu trường có lúc quá 30 giây mặc định
      if (CHAM > 1) await p.emulateCPUThrottling(CHAM);
      // Múi giờ trình duyệt = múi giờ của Node (TZ) → giờ trang và giờ dữ liệu giả luôn khớp, ở máy VN cũng như CI (UTC).
      if (process.env.TZ) await p.emulateTimezone(process.env.TZ);
      // Tham quan trường (arena-san.js) tự chạy ~20 giây ở lần đầu vào sân 3D: coi như đã xem, trừ khi bài kiểm tra đặt '0'
      await p.evaluateOnNewDocument(() => { try { if (localStorage.getItem('arena_tham_quan_v1') === null) localStorage.setItem('arena_tham_quan_v1', '1'); } catch (e) { /* trang không có localStorage */ } });
      p.errors = [];
      p.external = new Set();
      p.dialogs = [];
      p.on('pageerror', (e) => p.errors.push(e.message));
      p.on('dialog', (d) => { p.dialogs.push(p.url().replace(base, '')); d.dismiss().catch(() => {}); });
      p.on('request', (r) => {
        const u = r.url();
        if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) p.external.add(new URL(u).host);
      });
      p.closeAll = async () => {
        // gỡ service worker trước khi đóng hồ sơ — tránh phiên SW mồ côi ở CDP
        await p.evaluate(async () => {
          for (const r of (await navigator.serviceWorker?.getRegistrations?.()) || []) await r.unregister();
        }).catch(() => {});
        await bc.close().catch(() => {});
      };
      return p;
    },
    shot: async (p, file, opts = {}) => { if (shots) await p.screenshot({ path: path.join(shots, file), fullPage: true, ...opts }); },
    json: async (rel) => (await fetch(base + rel)).json(),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  };
  console.log(`\n▶ ${name}`);
  const t0 = Date.now();
  try {
    const mod = await import(`./suites/${name}.mjs`);
    await mod.default(ctx);
  } catch (e) {
    check(`${name}: chạy hết bộ không lỗi`, false, e.stack || e.message);
  }
  console.log(`  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  await browser.close().catch(() => {});
}

server.close();
console.log(`\n${failed ? '✗ FAIL' : '✓ PASS'} — ${total - failed}/${total} kiểm tra, ${run.length} bộ, ${((Date.now() - started) / 1000).toFixed(0)}s`);
process.exit(failed ? 1 : 0);
