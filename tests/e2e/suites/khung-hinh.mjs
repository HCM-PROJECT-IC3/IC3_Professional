// Đa màn hình — đo TỪNG PHẦN TỬ (24/12/2026). Bộ responsive chỉ xem cả trang có tràn ngang không; bộ này tìm lỗi
// người dùng thấy được: chữ bị cắt cụt, ảnh/nhân vật bị ép méo, chữ quá nhỏ, phần tử lòi ra ngoài màn hình.
// Màn: điện thoại dọc 360×640, điện thoại ngang 740×360, máy phòng tin 1366×768, màn rộng 1920×1080.
// Chạy riêng: npm test -- khung-hinh  ·  KH_VP=740,1366 (chỉ vài màn)   ·   KH_ONLY=arena,index npm test -- khung-hinh   ·   KH_VERBOSE=1 để in hết.
import fs from 'node:fs';
import { gotoSettled } from './_helpers.mjs';

const VIEWPORTS = [[360, 640, 'điện thoại dọc'], [740, 360, 'điện thoại ngang'], [1366, 768, 'máy phòng tin'], [1920, 1080, 'màn rộng']];
const APP = ['', 'lo-trinh', 'so-tay', 'tro-choi', 'thanh-tich', 'the-gioi', 'the-gioi/nhan-vat', 'the-gioi/dau-truong'];

export function probe() {
  const W = innerWidth;
  const out = { off: [], clip: [], squish: [], tiny: [] };
  const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const shown = (el, r) => {
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
    for (let a = el; a; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.display === 'none' || +s.opacity < 0.05) return false;
      if (a.hasAttribute('aria-hidden') && a.getAttribute('aria-hidden') === 'true' && a !== document.body) return false;
    }
    return true;
  };
  // Nằm trong vùng cuộn ngang có chủ đích (thanh tab cuộn, bảng rộng) → không tính là "lòi ra".
  const inScroller = (el) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (/(auto|scroll|hidden|clip)/.test(s.overflowX) && a.getBoundingClientRect().right <= W + 1) return true;
      if (s.position === 'fixed' && a.getBoundingClientRect().right <= W + 1) return false;
    }
    return false;
  };
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
  const all = document.querySelectorAll('body *:not(script):not(style):not(svg *):not(canvas):not(noscript):not(template)');
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight * 4) continue;
    if (!shown(el, r)) continue;
    const cs = getComputedStyle(el);
    if (r.right > W + 2 && r.left < W && cs.position !== 'fixed' && !inScroller(el) && (ownText(el) || el.tagName === 'IMG' || el.tagName === 'BUTTON'))
      out.off.push(name(el) + ` (${Math.round(r.right - W)}px)`);
    if (ownText(el)) {
      const fs = parseFloat(cs.fontSize);
      if (fs < 11 && !el.closest('[class*="badge"],sup,sub,.kbd,kbd')) out.tiny.push(name(el) + ` ${fs}px "${el.textContent.trim().slice(0, 20)}"`);
      const clipX = /(hidden|clip)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis' && cs.whiteSpace !== 'normal';
      const clipY = /(hidden|clip)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4 && !cs.webkitLineClamp?.match(/\d/) && el.clientHeight > 0;
      if (clipX || clipY) out.clip.push(name(el) + ` "${el.textContent.trim().slice(0, 24)}"`);
    }
    if (el.tagName === 'IMG' && el.complete && el.naturalWidth > 0 && r.width > 16 && r.height > 16) {
      const fit = cs.objectFit;
      if (fit === 'fill' || fit === '') {
        const nat = el.naturalWidth / el.naturalHeight, got = r.width / r.height;
        if (Math.abs(got / nat - 1) > 0.06) out.squish.push(name(el) + ` ${el.getAttribute('src')?.slice(-28)} ${nat.toFixed(2)}→${got.toFixed(2)}`);
      }
    }
  }
  out.pageWide = document.documentElement.scrollWidth > W + 1 ? document.documentElement.scrollWidth : 0;
  return out;
}

export default async function ({ base, root, page, check }) {
  const only = (process.env.KH_ONLY || '').split(',').filter(Boolean);
  let urls = [...fs.readdirSync(root).filter((f) => f.endsWith('.html')).sort(), ...APP.map((r) => 'app/#/' + r)];
  if (only.length) urls = urls.filter((u) => only.some((o) => u.includes(o)));
  const verbose = !!process.env.KH_VERBOSE;
  const vp = (process.env.KH_VP || '').split(',').filter(Boolean);
  for (const [w, h, label] of VIEWPORTS.filter(([w]) => !vp.length || vp.includes(String(w)))) {
    const p = await page({ width: w, height: h });
    const bad = { off: [], clip: [], squish: [], tiny: [], wide: [] };
    for (const u of urls) {
      await gotoSettled(p, base + u).catch(() => {});
      if (u.startsWith('app/')) await p.reload({ waitUntil: 'networkidle0' }).catch(() => {});
      await new Promise((r) => setTimeout(r, 600));
      const r = await p.evaluate(probe).catch(() => null);
      if (!r) continue;
      if (r.pageWide) bad.wide.push(`${u} ${r.pageWide}px`);
      for (const k of ['off', 'clip', 'squish', 'tiny']) for (const x of [...new Set(r[k])].slice(0, verbose ? 50 : 4)) bad[k].push(`${u}: ${x}`);
    }
    check(`${label} ${w}×${h}: cả trang không tràn ngang`, !bad.wide.length, bad.wide);
    check(`${label}: không phần tử lòi ra ngoài màn`, !bad.off.length, bad.off);
    check(`${label}: không chữ bị cắt cụt`, !bad.clip.length, bad.clip);
    check(`${label}: không ảnh/nhân vật bị ép méo`, !bad.squish.length, bad.squish);
    check(`${label}: không chữ nhỏ hơn 11px`, !bad.tiny.length, bad.tiny);
    if (verbose) console.log(JSON.stringify(bad, null, 1));
    await p.closeAll();
  }
  if ((only.length || vp.length) && !process.env.KH_THEM) return; // KH_THEM=1 KH_VP=0: chỉ chạy các kiểm tra dưới
  // Lỗi "đè nhau" mà phép đo chung không thấy (24/12/2026)
  {
    const p = await page({ width: 740, height: 360 });
    await gotoSettled(p, base + 'quiz-shelf.html');
    const t = await p.waitForFunction(() => { const e = document.getElementById('selection-title'); return e && e.offsetParent && parseFloat(getComputedStyle(e).fontSize); }, { timeout: 20000 }).then((h) => h.jsonValue(), () => 0);
    check('kệ sách, điện thoại ngang 740×360: tiêu đề tính theo chiều cao màn (≤ 40px), không đè bìa sách', t > 0 && t <= 40, t);
    await p.closeAll();
  }
  {
    const p = await page({ width: 360, height: 640 });
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' });
    await p.evaluate(() => { localStorage.setItem('arena_san_3d', '0'); localStorage.setItem('eduquiz_arena_v1', JSON.stringify({ last: 'Bin', players: { bin: Object.assign(window.EduArenaCore.newProfile(), { coins: 50 }) } })); });
    await p.goto(base + 'arena.html', { waitUntil: 'networkidle0' });
    await p.evaluate(() => window.EduArenaBan.openTu());
    const tab = await p.evaluate(() => { const d = document.getElementById('arTuDo'), k = d.querySelector('.tu-ngan').getBoundingClientRect(); return [...d.querySelectorAll('.tu-ngan [data-ngan]')].map((b) => { const r = b.getBoundingClientRect(); return r.left >= k.left - 1 && r.right <= k.right + 1; }); });
    check('Phòng thay đồ trên điện thoại 360px: thấy đủ 6 ngăn đồ, không ngăn nào khuất ở mép', tab.length === 6 && tab.every(Boolean), tab);
    await p.closeAll();
  }
}
