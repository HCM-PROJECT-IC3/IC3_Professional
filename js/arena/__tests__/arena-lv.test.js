/* Tranh Linh vật của Đấu trường: con nào cũng có hình, emoji nào hiện trong Đấu trường cũng có hình thay, SVG không hỏng.
   Chạy: node js/arena/__tests__/arena-lv.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const stub = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : stub()), apply: () => stub(), set: () => true });
global.document = { readyState: 'loading', addEventListener() {}, createElementNS: stub, createElement: stub, body: null, querySelector: () => null, querySelectorAll: () => [] };
global.MutationObserver = class { observe() {} disconnect() {} takeRecords() { return []; } };
require('../arena-core.js');
for (const f of ['arena-lv-art.js', 'arena-lv-mua.js', 'arena-lv.js']) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
const C = global.EduArenaCore, LV = global.EduArenaLv;
let bad = 0, n = 0;
const ok = (name, v, info) => { n++; if (!v) { bad++; console.error('✗ ' + name + (info === undefined ? '' : ': ' + JSON.stringify(info))); } };
/** Thẻ mở/đóng của SVG khớp nhau, không có số hỏng. */
const sound = (svg) => {
  const st = [];
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g)) { if (m[4]) continue; if (m[1]) { if (st.pop() !== m[2]) return false; } else st.push(m[2]); }
  return !st.length && !/undefined|NaN|\[object/.test(svg);
};
const all = C.ALL_PACKS.flatMap((p) => p.blooks);
ok('đủ Linh vật trong mọi hộp', all.length >= 72, all.length);
ok('Linh vật nào cũng có hình riêng', all.every((b) => LV.has(b)), all.filter((b) => !LV.has(b)).map((b) => b.id));
ok('không có 2 Linh vật dùng chung hình', new Set(all.map(LV.keyOf)).size === all.length);
ok('hình lớn hợp lệ', all.every((b) => sound(LV.full(b))), all.filter((b) => !sound(LV.full(b))).map((b) => b.id));
ok('hình lớn có người đứng trong trận', all.every((b) => /<svg/.test(LV.san(b.emoji))), all.filter((b) => !LV.san(b.emoji)).map((b) => b.id));
ok('hộp nào cũng có nắp rời để bật', C.ALL_PACKS.every((p) => /lv-nap/.test(LV.box(p)) && sound(LV.box(p))));
ok('mặt máy chơi cùng đều có hình', C.makeBots(4, Math.random).every((b) => /<svg/.test(LV.san(b.face))));
ok('emoji lạ thì trả rỗng, không vẽ bừa', LV.san('🧿') === '' && LV.mini('🧿') === '');

// Emoji viết trong mã Đấu trường → phải có hình thay, không thì Windows vẽ icon 3D
const skip = new Set(['©', '®', '™', '▶', '◀', '⏸', '↔', '↕', '✓', '✗', '★', '☆', '✕', '✔', '✖']);
const bare = (e) => e.replace(/️/g, '');
const miss = {};
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && !/^arena-lv/.test(f));
for (const f of files) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  for (const [e] of src.matchAll(/\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}️?|\p{Emoji_Modifier})*/gu)) if (!skip.has(bare(e)) && !LV.MAP[bare(e)]) (miss[e] = miss[e] || new Set()).add(f);
}
ok('mọi emoji trong mã Đấu trường đều có hình thay', !Object.keys(miss).length, Object.entries(miss).map(([e, s]) => e + ' ' + [...s].join(',')));
console.log(bad ? `${bad}/${n} hỏng` : `OK ${n} kiểm tra Linh vật`);
process.exit(bad ? 1 : 0);
