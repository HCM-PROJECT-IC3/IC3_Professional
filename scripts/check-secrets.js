#!/usr/bin/env node
/* ============================================================
   scripts/check-secrets.js — chặn khoá bí mật, dữ liệu cá nhân và file rác lọt vào repo (repo public).

   Quét mọi file git đang theo dõi, và file mới chưa bị .gitignore bỏ qua:
   1. Tên file: .env, khoá (.pem, .key, .p12), service account, log, __pycache__, file tạm của Office.
   2. Nội dung: khoá riêng, token GitHub / Slack / AWS / Telegram, khoá OpenAI / Anthropic,
      khoá Google (AIza…) ngoài cấu hình Firebase web, ID Google Sheet ngoài danh sách cho phép.
   3. data/roster/students-active.json phải rỗng.
   Chỉ in tên file và dòng, KHÔNG in giá trị tìm thấy (log CI là công khai).

   Chạy: node scripts/check-secrets.js   (CI job "check")
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const errors = [];

const BAD_NAMES = [
  [/(^|\/)\.env(\.(?!example$|sample$|template$)[^/]*)?$/i, 'tệp .env'],
  [/\.(pem|p12|pfx|key|jks|keystore)$/i, 'tệp khoá'],
  [/(service-?account|firebase-adminsdk|client_secret)[^/]*\.json$/i, 'khoá tài khoản dịch vụ'],
  [/(^|\/)__pycache__\/|\.pyc$/i, 'bộ nhớ tạm của Python'],
  [/\.log$/i, 'file log'],
  [/(^|\/)~\$[^/]+$/, 'file tạm của Office'],
];

/* Khoá Firebase web nằm trong trang nên ai cũng đọc được; quyền nằm ở firestore.rules. */
const FIREBASE_WEB = new Set(['js/firebase-config.js', 'mos/js/config.js']);
/* ID Sheet dữ liệu của Apps Script. Sheet phải để "Restricted" (docs/BAO-MAT.md). */
const SHEET_ID_OK = new Set(['apps/Code.gs', 'apps/src/00-config.gs']);

const PATTERNS = [
  ['khoá riêng', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/],
  ['token GitHub', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['token Slack', /\bxox[abprs]-[0-9A-Za-z-]{20,}/],
  ['khoá AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['token bot Telegram', /\b[0-9]{8,10}:AA[A-Za-z0-9_-]{33}\b/],
  ['khoá OpenAI / Anthropic', /\bsk-(?:ant-|proj-)?(?=[A-Za-z0-9_-]*[0-9])(?=[A-Za-z0-9_-]*[A-Z])[A-Za-z0-9_-]{32,}/],
  ['khoá Google (AIza…)', /\bAIza[0-9A-Za-z_-]{35}/, FIREBASE_WEB],
  ['ID Google Sheet', /spreadsheets\/d\/(?!SHEET_THU_NGHIEM)(?=[A-Za-z0-9_-]*[0-9])[A-Za-z0-9_-]{40,}|(['"`])1(?=[A-Za-z0-9_-]*[a-z])(?=[A-Za-z0-9_-]*[A-Z])[A-Za-z0-9_-]{43}\1/, SHEET_ID_OK],
];
const TEXT = /\.(js|mjs|cjs|ts|tsx|jsx|json|jsonc|html|css|md|txt|gs|py|ps1|sh|yml|yaml|xml|svg|csv|rules|webmanifest|example)$|(^|\/)(Dockerfile|VERSION|\.[a-z]+ignore|\.gitattributes)$/i;
/* Thư viện và bản build: chuỗi băm dài dễ báo nhầm. */
const SKIP = /(^|\/)package-lock\.json$|\.min\.(js|css)$|^js\/vendor\//;

const files = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 })
  .split('\0').filter((f) => f && fs.existsSync(path.join(ROOT, f)));

for (const f of files) {
  for (const [re, what] of BAD_NAMES) if (re.test(f)) errors.push(`${f}: ${what} không được đưa lên repo`);
  if (!TEXT.test(f) || SKIP.test(f)) continue;
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const [what, re, allowed] of PATTERNS) {
    if (allowed && allowed.has(f)) continue;
    const m = re.exec(text);
    if (m) errors.push(`${f}:${text.slice(0, m.index).split('\n').length}: có ${what}`);
  }
}

const roster = 'data/roster/students-active.json';
if (fs.existsSync(path.join(ROOT, roster))) {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, roster), 'utf8'));
  const list = Array.isArray(j) ? j : j.students;
  if (!Array.isArray(list) || list.length || j.count) errors.push(`${roster}: phải rỗng, danh sách học sinh không để công khai`);
}

if (errors.length) {
  console.error('✗ Bí mật / dữ liệu cá nhân / file rác:\n  - ' + errors.join('\n  - '));
  console.error('\nKhoá đã đẩy lên GitHub thì coi như lộ: thu hồi khoá trước, xoá sau. Xem docs/BAO-MAT.md.');
  process.exit(1);
}
console.log(`✓ ${files.length} file: không có khoá bí mật, ID Sheet lạ, danh sách học sinh hay file rác`);
