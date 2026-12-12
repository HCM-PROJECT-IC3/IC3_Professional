#!/usr/bin/env node
/* ============================================================
   scripts/check-ai-look.js — chặn "giao diện kiểu AI" ngay trong CSS (không cần mở trình duyệt).
   Bắt 3 thứ dễ làm trang trông như mẫu AI (thứ 3: trang nào cũng phải vẽ emoji dạng nét một màu, xem cuối file):
   - gradient MƯỢT (màu loang dần). Dải cắt thẳng (#a 0 50%, #b 50% 100%), vạch đứt, sọc kẻ = màu phẳng → cho qua.
   - bóng PHÁT SÁNG: box-shadow / text-shadow không lệch mà mờ ≥ 12px ("0 0 26px #ffd34d", "inset 0 0 70px …").
   Mỗi lần thấy, in file:dòng + đoạn CSS. Có vi phạm → thoát mã 1.
   Chỗ cần giữ (tranh vẽ, bản đồ…): thêm chú thích CSS "ai-look: giữ (lý do)" trên cùng dòng.
   Chạy: node scripts/check-ai-look.js
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const files = ['style.css', ...fs.readdirSync(path.join(ROOT, 'css')).filter((f) => f.endsWith('.css')).map((f) => 'css/' + f), 'mos/css/mos.css'];

const COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|color-mix\((?:[^()]|\([^)]*\))*\)|var\(--[\w-]+(?:,[^)]*)?\)|\btransparent\b|\bcurrentColor\b|\b(?:white|black|red|blue|green|yellow|orange|gold)\b/gi;

function inner(s, i) { let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') { if (!d) return s.slice(i, j); d--; } } return s.slice(i); }
function split(g) { const out = []; let d = 0, c = ''; for (const ch of g) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(c.trim()); c = ''; } else c += ch; } out.push(c.trim()); return out; }

/** Gradient mượt: hai điểm màu liền nhau khác màu mà không cùng vị trí. */
function smooth(value) {
  let i = 0;
  while ((i = value.indexOf('gradient(', i)) >= 0) {
    const kind = value.slice(Math.max(0, i - 16), i);
    const g = inner(value, i + 9); i += 9 + g.length;
    const stops = split(g).filter((p, n) => !(n === 0 && /^(to\s|at\s|circle|ellipse|closest|farthest|from\s|-?[\d.]+(deg|turn|rad)\b)/.test(p))).map((p) => {
      const cols = p.match(COLOR); if (!cols) return null;
      const col = cols[0].replace(/\s/g, '').toLowerCase();
      const rest = p.replace(cols[0], '').trim();
      const pos = rest.match(/var\([^)]*\)|calc\((?:[^()]|\([^)]*\))*\)|-?[\d.]+(?:%|px|deg|em|rem)?/g) || [];
      return { col, pos };
    }).filter(Boolean);
    if (stops.length < 2) continue;
    for (let k = 1; k < stops.length; k++) {
      const a = stops[k - 1], b = stops[k];
      if (a.col === b.col) continue;
      const pa = a.pos[a.pos.length - 1], pb = b.pos[0];
      if (pa == null || pb == null) return true;
      if (pa === pb) continue; // cùng vị trí (kể cả var(--p)) → dải cắt thẳng
      if (parseFloat(pa) === parseFloat(pb) && pa.replace(/[\d.-]/g, '') === pb.replace(/[\d.-]/g, '')) continue;
      if (/conic/.test(kind) && Math.abs(parseFloat(pb) - parseFloat(pa)) <= 1) continue;
      if (Math.abs(parseFloat(pb) - parseFloat(pa)) <= 2 && pa.endsWith('%') && pb.endsWith('%')) continue; // mép khử răng cưa 1–2%
      return true;
    }
  }
  return false;
}
/** Bóng phát sáng: lớp bóng không lệch (0 0) mà mờ ≥ 12px. */
function glow(value) {
  return split(value).some((sh) => { const m = sh.replace(/inset\s*/, '').match(/^\s*0(?:px)?\s+0(?:px)?\s+(\d+(?:\.\d+)?)px/); return m && +m[1] >= 12; });
}

let bad = 0;
for (const f of files) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const lines = text.split('\n');
  // Bỏ chú thích nhưng giữ số dòng
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const re = /(background(?:-image)?|box-shadow|text-shadow)\s*:\s*([^;{}]*)/g;
  let m;
  while ((m = re.exec(clean))) {
    const [, prop, val] = m;
    const hit = prop.startsWith('background') ? /gradient\(/.test(val) && smooth(val) : glow(val);
    if (!hit) continue;
    const line = clean.slice(0, m.index).split('\n').length;
    if (/ai-look:\s*giữ/.test(lines[line - 1] || '')) continue;
    bad++;
    console.log(`  ${f}:${line}  ${prop}: ${val.replace(/\s+/g, ' ').trim().slice(0, 110)}`);
  }
}
// ── CSS viết trong JS (chuỗi style chèn lúc chạy): cùng luật gradient mượt / bóng phát sáng ──
const jsFiles = [];
(function walk(d) { for (const f of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const r = d + '/' + f.name; if (f.isDirectory()) { if (!/__tests__|vendor|node_modules/.test(f.name)) walk(r); } else if (f.name.endsWith('.js')) jsFiles.push(r); } })('js');
for (const f of jsFiles) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const lines = text.split('\n');
  const re2 = /(background(?:-image)?|box-shadow|text-shadow)\s*:\s*([^;'"`{}]*)/g;
  let m;
  while ((m = re2.exec(text))) {
    const [, prop, val] = m;
    if (/\$\{/.test(val)) continue; // giá trị dựng lúc chạy (biểu đồ tròn conic…) — không đoán
    const hit = prop.startsWith('background') ? /gradient\(/.test(val) && smooth(val) : glow(val);
    if (!hit) continue;
    const line = text.slice(0, m.index).split('\n').length;
    if (/ai-look:\s*giữ/.test(lines[line - 1] || '')) continue;
    bad++;
    console.log(`  ${f}:${line}  ${prop}: ${val.replace(/\s+/g, ' ').trim().slice(0, 110)}`);
  }
}

// ── Emoji: mọi trang phải vẽ emoji dạng nét một màu (font-variant-emoji: text) — emoji màu trên Windows là hình 3D bóng.
//    Emoji còn nằm trong JS (thông báo trò chơi, dữ liệu Linh vật…) nhờ vậy vẫn phẳng. Đấu trường thêm bộ đổi emoji → tranh tự vẽ (arena-lv.js).
let emo = 0;
const pages = [...fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')), 'mos/index.html'];
for (const h of pages) {
  const html = fs.readFileSync(path.join(ROOT, h), 'utf8');
  if (/http-equiv="refresh"/i.test(html)) continue; // trang cũ chỉ chuyển hướng
  const css = [...html.matchAll(/href="([^"]+\.css)"/g)].map((m) => path.posix.join(path.posix.dirname(h), m[1])).filter((c) => !/^(lib\/|https?:)/.test(c));
  const co = /font-variant-emoji:\s*text/.test(html) || css.some((c) => { try { return /font-variant-emoji:\s*text/.test(fs.readFileSync(path.join(ROOT, c), 'utf8')); } catch (e) { return false; } });
  if (!co) { emo++; console.log(`  ${h}: thiếu "font-variant-emoji: text" (emoji sẽ hiện thành hình 3D bóng)`); }
  if (h === 'arena.html' && !/js\/arena\/arena-lv\.js/.test(html)) { emo++; console.log('  arena.html: thiếu bộ đổi emoji → tranh tự vẽ (js/arena/arena-lv.js)'); }
}
if (bad || emo) { console.log(`✗ Còn ${bad} chỗ gradient mượt / bóng phát sáng trong CSS, ${emo} trang chưa vẽ emoji phẳng.`); process.exit(1); }
console.log(`✓ ${files.length} file CSS + ${jsFiles.length} file JS: không gradient mượt, không bóng phát sáng. ${pages.length} trang: emoji vẽ dạng nét một màu.`);
