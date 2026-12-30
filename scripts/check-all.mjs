#!/usr/bin/env node
/* ============================================================
   scripts/check-all.mjs — chạy ĐÚNG các bước của job "check" trong .github/workflows/ci.yml ngay trên máy,
   thêm vài kiểm tra vệ sinh repo (repo public). Không gọi Firebase/Apps Script, không cần mạng.
   Các bước đọc thẳng từ ci.yml, nên thêm bước vào CI là lệnh này tự chạy theo.
   Chạy:  node scripts/check-all.mjs           (≈ 1 phút)
          node scripts/check-all.mjs --e2e     (thêm kiểm thử trình duyệt tests/e2e + ui-audit, cần Chrome)
   Kết quả: mỗi bước PASS/FAIL; bước hỏng in 40 dòng log cuối. Có bước hỏng → thoát mã 1.
   ============================================================ */
import { spawnSync, execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CI = ['.github/workflows/ci.yml', 'workflows/ci.yml'].map((f) => path.join(ROOT, f)).find(existsSync);
const withE2e = process.argv.includes('--e2e');

/** Các bước có `run:` của một job trong ci.yml (đủ cho cách viết của file này, không phải trình đọc YAML đầy đủ). */
function ciSteps(job) {
  const lines = readFileSync(CI, 'utf8').split(/\r?\n/);
  let i = lines.findIndex((l) => l === `  ${job}:`);
  if (i < 0) throw new Error(`Không thấy job "${job}" trong ${CI}`);
  const steps = [];
  let cur = null;
  for (i++; i < lines.length && !/^ {2}\S/.test(lines[i]); i++) {
    const l = lines[i];
    let m;
    if ((m = l.match(/^ {6}- name: (.*)$/))) { cur = { name: m[1].trim(), run: null }; steps.push(cur); continue; }
    if (cur && (m = l.match(/^ {8}run: (.*)$/))) {
      if (m[1].trim() !== '|') { cur.run = m[1].trim(); continue; }
      const body = [];
      while (i + 1 < lines.length && (/^ {10}/.test(lines[i + 1]) || lines[i + 1].trim() === '')) body.push(lines[++i].slice(10));
      cur.run = body.join('\n').trim();
    }
  }
  return steps.filter((s) => s.run);
}

/** bash của Git for Windows (không dùng bash.exe của WSL trong System32). */
function findBash() {
  if (process.platform !== 'win32') return 'bash';
  try {
    const exec = execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim();
    const bash = path.resolve(exec, '..', '..', '..', 'bin', 'bash.exe');
    if (existsSync(bash)) return bash;
  } catch { /* không có git */ }
  return null;
}

const BASH = findBash();
const results = [];

function step(name, fn) {
  const t = Date.now();
  let ok, log;
  try { ({ ok, log } = fn()); } catch (e) { ok = false; log = String(e && e.stack || e); }
  results.push({ name, ok });
  const sec = ((Date.now() - t) / 1000).toFixed(1);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${sec}s)`);
  if (!ok && log) console.log(log.trim().split('\n').slice(-40).map((l) => '      ' + l).join('\n'));
}

/** Máy không có bash: tự chạy bước dạng `for t in js/*\/__tests__/*.test.js; do … node "$t" … done`. Dạng khác → null. */
function forNode(cmd, cwd) {
  const m = cmd.match(/^for (\w+) in (\S+); do\n(?:\s*echo [^\n]*\n)?\s*node "\$(\w+)"\n\s*done$/);
  if (!m || m[1] !== m[3]) return null;
  let ds = [''];
  for (const p of m[2].split('/')) {
    const re = new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    ds = ds.flatMap((d) => (p.includes('*')
      ? (existsSync(path.join(cwd, d)) ? readdirSync(path.join(cwd, d)) : []).filter((x) => re.test(x) && !x.startsWith('.')).sort()
      : [p]).map((x) => (d ? d + '/' : '') + x)).filter((x) => existsSync(path.join(cwd, x)));
  }
  if (!ds.length) return { ok: false, log: 'Không có file nào khớp ' + m[2] };
  for (const f of ds) {
    const r = spawnSync(process.execPath, [f], { cwd, encoding: 'utf8', maxBuffer: 64 << 20 });
    if (r.status !== 0) return { ok: false, log: `▶ ${f}\n${r.stdout || ''}${r.stderr || ''}` };
  }
  return { ok: true, log: '' };
}

function sh(cmd, cwd = ROOT) {
  const multi = /\n|\bfor\b|\$\(/.test(cmd);
  if (multi && !BASH) return forNode(cmd, cwd) || { ok: false, log: 'Bước này cần bash (cài Git for Windows).' };
  const r = multi
    ? spawnSync(BASH, ['--noprofile', '--norc', '-eo', 'pipefail', '-c', cmd], /* như GitHub Actions: lệnh hỏng giữa vòng for cũng FAIL */{ cwd, encoding: 'utf8', maxBuffer: 64 << 20 })
    : spawnSync(cmd, { cwd, shell: true, encoding: 'utf8', maxBuffer: 64 << 20 });
  return { ok: r.status === 0, log: (r.stdout || '') + (r.stderr || '') + (r.error ? String(r.error) : '') };
}

console.log(`Theo ${path.relative(ROOT, CI)} — job "check"\n`);
for (const s of ciSteps('check')) step(s.name, () => sh(s.run));

console.log('\nThêm (chỉ chạy tại máy):\n');
step('CSS không "kiểu AI" (gradient mượt, bóng phát sáng)', () => sh('node scripts/check-ai-look.js'));

step('Không lộ đường dẫn máy cá nhân (C:\\Users\\<tên>\\...) trong file theo dõi', () => {
  const r = spawnSync('git', ['grep', '-nIE', '[A-Za-z]:[/\\\\]Users[/\\\\][A-Za-z]', '--', '*.js', '*.mjs', '*.py', '*.md', '*.html', '*.json', '*.gs', ':!**/node_modules/**', ':!package-lock.json'], { cwd: ROOT, encoding: 'utf8' });
  if (r.error || r.status > 1) return { ok: false, log: 'Không chạy được git nên chưa kiểm tra được. ' + (r.error || r.stderr) };
  const hits = (r.stdout || '').trim();
  return { ok: !hits, log: hits };
});

if (withE2e) {
  console.log('\nTrình duyệt (tests/e2e):\n');
  const cwd = path.join(ROOT, 'tests/e2e');
  step('Kiểm thử trình duyệt (npm test)', () => sh('npm test', cwd));
  step('Giao diện phẳng + nhẹ (ui-audit --strict)', () => sh('node ui-audit.mjs --strict', cwd));
}

const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length}/${results.length} bước FAIL: ${failed.map((f) => f.name).join('; ')}` : `\nTất cả ${results.length} bước PASS.`);
process.exit(failed.length ? 1 : 0);
