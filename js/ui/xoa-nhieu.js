/* Hộp xác nhận xoá nhiều, dùng chung cho trang Kết quả và Danh sách học sinh. Phải gõ lại đúng số lượng mới bấm được Xoá.
   EduXoaNhieu.hoi({ so, ten, canhBao: string[], mau: string[] }) → Promise<boolean>. Trang gọi tự lo tải file sao lưu và lệnh xoá. */
(function (global) {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const so1 = (n) => Number(n).toLocaleString('vi-VN');

  function hop(html, lop) {
    const d = document.createElement('dialog');
    d.className = 'xn-hop' + (lop ? ' ' + lop : '');
    d.innerHTML = html;
    document.body.appendChild(d);
    d.addEventListener('close', () => d.remove());
    d.showModal();
    return d;
  }

  function hoi({ so, ten, canhBao = [], mau = [] }) {
    return new Promise((xong) => {
      const d = hop(`<form method="dialog">
        <h2 id="xnTieuDe">Xoá ${so1(so)} ${esc(ten)}?</h2>
        <p>Xoá rồi không lấy lại được trên web. Máy tải về một file sao lưu trước khi xoá, hãy giữ file đó.</p>
        ${mau.length ? `<p class="xn-mau">${mau.slice(0, 5).map(esc).join('<br>')}${so > 5 ? `<br>và ${so1(so - Math.min(5, mau.length))} ${esc(ten)} khác` : ''}</p>` : ''}
        ${canhBao.map((c) => `<p class="xn-canh">${esc(c)}</p>`).join('')}
        <label for="xnGo">Gõ số <b>${so}</b> để xác nhận</label>
        <input id="xnGo" type="text" inputmode="numeric" autocomplete="off">
        <div class="xn-nut"><button type="submit" class="xn-b" value="">Không xoá</button><button type="button" class="xn-b xn-do" id="xnXoa" disabled>Xoá ${so1(so)} ${esc(ten)}</button></div>
      </form>`);
      d.setAttribute('aria-labelledby', 'xnTieuDe');
      const go = d.querySelector('#xnGo'), nut = d.querySelector('#xnXoa');
      const dung = () => go.value.replace(/[.\s]/g, '') === String(so);
      go.addEventListener('input', () => { nut.disabled = !dung(); });
      go.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (dung()) d.close('xoa'); } });
      nut.addEventListener('click', () => { if (dung()) d.close('xoa'); });
      d.addEventListener('close', () => xong(d.returnValue === 'xoa'));
      go.focus();
    });
  }

  global.EduXoaNhieu = { hoi, hop };
})(window);
