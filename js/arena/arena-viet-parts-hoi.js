/* ============================================================
   js/arena/arena-viet-parts-hoi.js — hình bổ sung để mỗi dịp có điểm nhấn riêng, không cảnh nào trùng cảnh nào
   (nạp sau arena-viet-parts.js và arena-viet-parts-year.js, thêm vào bảng P).
     Tết:        nhaxua (nhà ba gian, câu đối) · quat (chậu quất)
     Trung thu:  mamco (mâm cỗ, đèn kéo quân) · cachep (đèn cá chép bay)
     Năm học:    xehoa (xe đạp chở hoa) · giasach (giá sách) · trongdoi · codoi · cautruot · xichdu
     Rừng, biển: lantrai (lán trong rừng) · cayrung · laucat (lâu đài cát) · thung (thuyền thúng)
     Giáng sinh: quatang
     Vẽ lại cho có hồn: lan (lân múa) · chimlac (chim Lạc trên trống đồng) · bocau (bồ câu ngậm cành) · cotrang (cò bay) · mucdong (trâu và chú bé thổi sáo)
   Cùng quy tắc: SVG mảng phẳng, viền mực, gốc (0,0) ở giữa chân hình, không <defs>, không gradient, không id.
   ============================================================ */
(function (global) {
  'use strict';
  const { P, INK, o, rep, at, R1, star } = global.EduArenaVietParts;
  const W = '#fffdf6';
  /** Nét viền mực rồi nét màu đè lên: lông trắng, râu, viền sáng. */
  const duo = (d, c, w) => `<path d="${d}" stroke="${INK}" stroke-width="${w + 2.4}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;

  // ── Tết: nhà ba gian mái ngói, câu đối đỏ, đèn lồng hiên ──
  P.nhaxua = () => `<g><path d="M-160 0v-10h320V0z" fill="#cbbfa9" ${o()}/><path d="M-142-10v-7h284v7z" fill="#b9ab90" ${o(1.2)}/>
    <rect x="-134" y="-90" width="268" height="73" fill="#f1d89a" ${o(1.8)}/>
    ${[-89, 0, 89].map((x) => `<rect x="${x - 29}" y="-78" width="58" height="61" fill="#9a5a32" ${o(1.4)}/><path d="M${x - 14.5}-78v61M${x}-78v61M${x + 14.5}-78v61M${x - 29}-58h58M${x - 29}-38h58" stroke="#6b3a1e" stroke-width="1.6"/>`).join('')}
    ${[-134, -44.5, 44.5, 134].map((x) => `<rect x="${x - 4.5}" y="-90" width="9" height="73" fill="#7a4424" ${o(1.2)}/>`).join('')}
    <rect x="-41" y="-80" width="10" height="54" fill="#d8372c" ${o(1)}/><rect x="31" y="-80" width="10" height="54" fill="#d8372c" ${o(1)}/><path d="M-36-74v42M36-74v42" stroke="#f2c94c" stroke-width="2.4" stroke-dasharray="4 4"/>
    <rect x="-30" y="-89" width="60" height="9" fill="#d8372c" ${o(1)}/><path d="M-22-84.500h44" stroke="#f2c94c" stroke-width="2.2" stroke-dasharray="5 3"/>
    <path d="M-178-84Q-162-90-150-90H150Q162-90 178-84L142-138H-142z" fill="#a8452c" ${o(2)}/>
    <path d="M-160-98h320M-154-108h308M-149-118h298M-144-128h288" stroke="#7e2f1c" stroke-width="1.6" stroke-dasharray="11 4"/>
    <path d="M-148-138H148" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M-148-138H148" stroke="#8c3a22" stroke-width="6" stroke-linecap="round"/>
    ${duo('M-150-138q-18-2-22-18M150-138q18-2 22-18', '#8c3a22', 4)}${duo('M-178-84q-10-4-12-14M178-84q10-4 12-14', '#8c3a22', 3)}
    ${at(P.denlong(), -89, -90, .82)}${at(P.denlong('#f2b632'), 89, -90, .82)}</g>`;
  P.quat = () => `<g><path d="M-26 0h52l7-32h-66z" fill="#3f6fa8" ${o(1.6)}/><path d="M-28-21h56" stroke="#dfe9f5" stroke-width="3"/><path d="M-12-12h24" stroke="#dfe9f5" stroke-width="2"/>
    <path d="M0-32v-18" stroke="#6b4327" stroke-width="6"/><circle cy="-82" r="38" fill="#3f8a3a" ${o(1.8)}/><path d="M-22-100q8-10 20-8M12-60q10-2 16-10M-30-76q0-10 6-16" stroke="#5fae4c" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${[[-22, -94], [4, -108], [24, -92], [-28, -72], [-6, -80], [16, -66], [30, -76], [-12, -60], [8, -94], [-16, -112], [26, -108]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#f29a1e" ${o(1)}/>`).join('')}
    <rect x="-20" y="-72" width="8" height="12" fill="#d8372c" ${o(.9)}/><rect x="14" y="-100" width="8" height="12" fill="#d8372c" ${o(.9)}/></g>`;

  // ── Trung thu: mâm cỗ có đèn kéo quân, đèn cá chép ──
  P.mamco = () => `<g><path d="M-108 0l6-40M108 0l-6-40M-88 0l4-40M88 0l-4-40" stroke="#6b4327" stroke-width="7" stroke-linecap="round"/>
    <rect x="-126" y="-50" width="252" height="10" fill="#8a5a32" ${o(1.6)}/><path d="M-122-40h244l-8 19H-114z" fill="#d8372c" ${o(1.5)}/><path d="M-112-25h224" stroke="#f2c94c" stroke-width="3" stroke-dasharray="4 3"/>
    <ellipse cx="-76" cy="-52" rx="40" ry="6" fill="#e9e2cf" ${o(1.2)}/>
    <circle cx="-90" cy="-63" r="13" fill="#c8843a" ${o(1.4)}/><circle cx="-90" cy="-63" r="7.5" fill="none" stroke="#8a5222" stroke-width="1.6"/><path d="M-90-70.500v15M-97.500-63h15" stroke="#8a5222" stroke-width="1.2"/>
    <circle cx="-62" cy="-63" r="13" fill="#d4934a" ${o(1.4)}/><path d="${star(-62, -63, 8, 4, .45)}" fill="none" stroke="#8a5222" stroke-width="1.5"/>
    <circle cx="44" cy="-59" r="9.500" fill="#f08a24" ${o(1.3)}/><path d="M39-68h10" stroke="#3c9a48" stroke-width="3.4" stroke-linecap="round"/>
    <ellipse cx="82" cy="-70" rx="24" ry="20" fill="#9cc24a" ${o(1.6)}/><path d="M72-80q6-4 12-2M66-66q4 6 10 8" stroke="#c4dc7a" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M82-90q-2-8 4-12" ${o(2.2)} fill="none"/><path d="M84-98q12-6 18 2-8 4-18-2z" fill="#3c9a48" ${o(1.2)}/>
    <path d="M-40-50h80l-7-9h-66z" fill="#8a5a32" ${o(1.3)}/>
    <rect x="-36" y="-132" width="72" height="73" fill="#f7b24a" ${o(1.7)}/><rect x="-14" y="-132" width="28" height="73" fill="#ffe08a"/><path d="M-14-132v73M14-132v73" ${o(1.4)}/><rect x="-36" y="-132" width="72" height="73" fill="none" ${o(1.7)}/>
    <path d="M-8-86q2-10 9-10l3-6 3 5q6 1 7 8l-4 2v9h-3v-7h-9v7h-3zM-30-80q4-12 12-8l2 10h-3l-1-5-4 5h-3zM20-78q6-8 12-2v8h-3v-4h-6v4h-3z" fill="#6b3a1e"/>
    <path d="M-44-132h88l-16-18h-56z" fill="#d8372c" ${o(1.6)}/><path d="M0-150v-10" ${o(2)}/><circle cy="-163" r="4.400" fill="#f2c94c" ${o(1.1)}/>
    <path d="M-44-132l-2 16M44-132l2 16M-36-59l-2 14M36-59l2 14" stroke="#d8372c" stroke-width="3" stroke-linecap="round"/><circle cx="-46" cy="-114" r="2.800" fill="#f2c94c"/><circle cx="46" cy="-114" r="2.800" fill="#f2c94c"/></g>`;
  P.cachep = () => `<g class="vn-swing"><path d="M-58-2q-20-20-34-16 9 11 9 18-9 7-9 17 14 4 34-15z" fill="#f2b632" ${o(1.5)}/><path d="M-80-8q8 2 14 6M-80 10q8-4 14-8" stroke="#d99a12" stroke-width="1.6" fill="none"/>
    <path d="M-6-28q12-16 30-6-14 2-18 10zM-4 22q10 14 24 6-12-2-14-10z" fill="#f2b632" ${o(1.3)}/>
    <path d="M-60 0q18-30 60-30 36 0 54 23 4 6 0 11-18 22-54 22-42 0-60-26z" fill="#e8462e" ${o(1.8)}/>
    <path d="${[-10, 4].map((y) => rep(5, (k) => `M${-44 + k * 14} ${y + (k % 2 ? 2 : 0)}q7 9 14 0`)).join('')}${rep(4, (k) => `M${-36 + k * 14} ${-22 + (k % 2 ? 2 : 0)}q7 9 14 0`)}" stroke="#f9c06a" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M30-26q6 24 0 48" stroke="#f2b632" stroke-width="5" fill="none"/><circle cx="41" cy="-9" r="5" fill="${W}" ${o(1.1)}/><circle cx="42" cy="-9" r="2.300" fill="#1d1713"/>
    <path d="M55 4q8 4 12 13M54-2q10-2 16 4" ${o(1.4)} fill="none"/></g>`;

  // ── Năm học ──
  P.xehoa = () => {
    const banh = (x) => `<circle cx="${x}" cy="-27" r="26" fill="none" stroke="${INK}" stroke-width="3.6"/><path d="${rep(6, (k) => { const a = (k * Math.PI) / 3; return `M${x} -27l${R1(Math.cos(a) * 24)} ${R1(Math.sin(a) * 24)}`; })}" stroke="#8d97a3" stroke-width="1.3"/><circle cx="${x}" cy="-27" r="3.400" fill="${INK}"/>`;
    const bo = (pts, s) => pts.map(([x, y], k) => at(P.hoa(['#f48fb1', '#f2b632', '#f25c54', '#fbd0df', '#fffdf6'][k % 5], ['#c2406e', '#d99a12', '#a8281e', '#d8487c', '#c9b8a0'][k % 5]), x, y, s)).join('');
    return `<g>${banh(-64)}${banh(60)}<path d="M-64-27H-24L8-64M-24-27L-40-64H8L60-27M8-64l8-20M-40-64l-4-10" stroke="#2f7a6a" stroke-width="4.400" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M6-84h22" ${o(4.400)}/><path d="M-52-75h-18" ${o(6)}/>
      <path d="M-126-62h72l-6 32h-60z" fill="#c99a5a" ${o(1.6)}/><path d="M-122-52h64M-120-41h60M-104-62v32M-88-62v32M-72-62v32" stroke="#8a6232" stroke-width="1.5"/>
      <path d="M-120-62q-14-38 6-50 22-14 44 0 18 12 6 50z" fill="#4f9a3a" ${o(1.5)}/>${bo([[-116, -72], [-100, -86], [-84, -98], [-68, -86], [-58, -70], [-104, -66], [-90, -74], [-74, -70], [-96, -102], [-80, -112], [-110, -94], [-64, -100]], 2)}
      <path d="M16-80h40l-4 22H20z" fill="#c99a5a" ${o(1.5)}/><path d="M18-70h36" stroke="#8a6232" stroke-width="1.5"/>${bo([[22, -86], [34, -94], [46, -86], [52, -96], [28, -100], [40, -104]], 1.6)}</g>`;
  };
  P.giasach = () => {
    const C = ['#d8372c', '#2a7ab8', '#3c9a48', '#f2b632', '#8a4fa8', '#e8662c', '#4fb3d9'];
    const hang = (y, r) => { let x = -90, k = r * 3, s = ''; while (x < 84) { const w = 8 + ((k * 7) % 6), h = 26 + ((k * 5) % 8), c = C[k % C.length]; s += `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}" ${o(1.1)}/><path d="M${x + 2} ${y - h + 5}h${w - 4}M${x + 2} ${y - 6}h${w - 4}" stroke="${W}" stroke-width="1.4"/>`; x += w + 1; k++; } return s; };
    return `<g><rect x="-104" y="-176" width="208" height="176" fill="#a87442" ${o(2)}/><rect x="-94" y="-166" width="188" height="158" fill="#6b4327" ${o(1.2)}/>
      ${[-128, -88, -48, -8].map((y, r) => hang(y, r) + `<rect x="-96" y="${y}" width="192" height="7" fill="#c08a52" ${o(1.1)}/>`).join('')}
      <path d="M-104-176h208l-10-14h-188z" fill="#8a5a32" ${o(1.6)}/><path d="M60-190v-8" ${o(2)}/><circle cx="60" cy="-214" r="16" fill="#4fb3d9" ${o(1.6)}/><path d="M50-224q8 4 6 12 8 0 10 8M64-228q6 6 10 4" stroke="#3c9a48" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M52-198h16" ${o(3)}/>
      <path d="M-60-190l-14-22 30 2z" fill="${W}" ${o(1.4)}/><path d="M-60-190l16-20 14 22z" fill="#eef4f8" ${o(1.4)}/></g>`;
  };
  P.trongdoi = () => `<g><path d="M-44 0l16-44M44 0l-16-44M-34-22h68" ${o(4.400)} fill="none"/>
    <rect x="-56" y="-104" width="112" height="62" fill="${W}" ${o(1.8)}/><path d="M-56-104h112v11H-56zM-56-53h112v11H-56z" fill="#d8372c" ${o(1.4)}/>
    <path d="M-56-93${rep(7, () => 'l8 40 8-40')}" stroke="#d8372c" stroke-width="2.400" fill="none" stroke-linejoin="round"/>
    <ellipse cy="-104" rx="56" ry="11" fill="#f6ead0" ${o(1.6)}/><path d="M-34-106q34 8 68 0" stroke="#e2d2ac" stroke-width="2" fill="none"/>
    <path d="M-36-126l44 20M38-130l-42 22" stroke="#a87442" stroke-width="5.500" stroke-linecap="round"/><circle cx="-38" cy="-127" r="5" fill="#f6ead0" ${o(1.2)}/><circle cx="40" cy="-131" r="5" fill="#f6ead0" ${o(1.2)}/></g>`;
  P.codoi = (h) => `<g><path d="M0 0V${-h}" stroke="#7a4f2c" stroke-width="4.400" stroke-linecap="round"/><path d="M2 ${-h}q36-8 72 0v48q-36-8-72 0z" fill="#d8372c" ${o(1.5)}/><circle cx="38" cy="${-h + 22}" r="14" fill="#f2c94c" ${o(1.1)}/><path d="${star(38, -h + 24, 8.500, 5, .4)}" fill="#d8372c"/><path d="M33 ${-h + 33}q5 8 10 0" stroke="#3c9a48" stroke-width="2.400" fill="none"/></g>`;
  P.cautruot = () => `<g><path d="M-74 0l12-118M-48 0l12-118" stroke="#2a7ab8" stroke-width="5.500" stroke-linecap="round"/><path d="${rep(6, (k) => `M${R1(-72 + k * 1.9)} ${-14 - k * 18}h26`)}" stroke="#2a7ab8" stroke-width="4"/>
    <rect x="-68" y="-126" width="44" height="9" fill="#f2b632" ${o(1.4)}/><path d="M-66-126v-16M-26-126v-16M-66-140h40" stroke="#f2b632" stroke-width="4" fill="none"/>
    <path d="M-26-124q62 0 82 72 10 38 48 42V-2q-36-2-46-36-22-86-84-86z" fill="#d8372c" ${o(1.8)}/><path d="M-20-116q52 4 70 64" stroke="#f9a78f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M104 0v-12" ${o(2)}/></g>`;
  P.xichdu = () => `<g><path d="M-76 0l14-124 14 124M76 0L62-124 48 0M-62-124H62" stroke="#3c9a48" stroke-width="5.500" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    <g class="vn-swing"><path d="M-32-124v88M-6-124v88" ${o(1.4)}/><rect x="-38" y="-38" width="38" height="8" fill="#f2b632" ${o(1.2)}/></g><g class="vn-swing" style="animation-delay:-.8s"><path d="M14-124v74M40-124v74" ${o(1.4)}/><rect x="8" y="-52" width="38" height="8" fill="#d8372c" ${o(1.2)}/></g></g>`;

  // ── Rừng: lán trại của đội quân đầu tiên, cây rừng ──
  P.cayrung = () => `<g><path d="M-9 0q5-62-2-126h16q-6 62 5 126z" fill="#6b4a2c" ${o(1.6)}/><path d="M-4-60q-18-10-26-26M4-80q14-6 22-20" stroke="#6b4a2c" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M-66-112q-22-30 10-48 0-32 42-36 32-22 60 6 36 4 32 42 24 26-6 42-42 14-74 0-42 12-64-6z" fill="#2f6a3e" ${o(1.8)}/><path d="M-44-146q14-12 32-4M10-170q18-6 32 6M-12-118q22 6 42-4M30-132q14 2 22-6" stroke="#4d8f52" stroke-width="3.400" fill="none" stroke-linecap="round"/></g>`;
  P.lantrai = () => `<g><rect x="-92" y="-56" width="184" height="56" fill="#d9b779" ${o(1.7)}/><path d="${rep(15, (k) => `M${-80 + k * 11.5}-56v56`)}" stroke="#b08a4e" stroke-width="2"/><path d="M-92-30h184" stroke="#8a6232" stroke-width="3"/>
    <rect x="-18" y="-46" width="36" height="46" fill="#4b3a26" ${o(1.4)}/><rect x="40" y="-44" width="28" height="20" fill="#4b3a26" ${o(1.2)}/><path d="M54-44v20" stroke="#b08a4e" stroke-width="2"/>
    <path d="M-124-50L0-122 124-50z" fill="#9c8a4a" ${o(2)}/><path d="${rep(9, (k) => `M${-104 + k * 26}-56l${8 + k}-${18 + (k % 3) * 6}`)}" stroke="#7a6a34" stroke-width="2" fill="none"/><path d="M-124-50h248" stroke="#6b5a2a" stroke-width="5" stroke-linecap="round"/>
    <path d="M150 0v-152" stroke="#7a4f2c" stroke-width="4" stroke-linecap="round"/><rect x="152" y="-152" width="54" height="36" fill="#da251d" ${o(1.3)}/><path d="${star(179, -134, 11, 5, .382)}" fill="#ffde00"/></g>`;

  // ── Biển: lâu đài cát, thuyền thúng ──
  P.laucat = () => {
    const thap = (x, w, h) => `<rect x="${x - w / 2}" y="${-h}" width="${w}" height="${h - 10}" fill="#eccb86" ${o(1.6)}/><path d="M${x - w / 2 - 3} ${-h}h${w + 6}v-8h-${R1(w / 5)}v5h-${R1(w / 5)}v-5h-${R1(w / 5)}v5h-${R1(w / 5)}v-5h-${R1(w / 5)}v5h-6v-5z" fill="#eccb86" ${o(1.4)}/>`;
    return `<g><path d="M-96 0q12-16 96-16t96 16z" fill="#e6c27a" ${o(1.5)}/><rect x="-60" y="-62" width="120" height="52" fill="#e9c47c" ${o(1.7)}/>${thap(-62, 32, 96)}${thap(62, 32, 96)}${thap(0, 40, 124)}
      <path d="M-12-10v-26q12-16 24 0v26z" fill="#a8844a" ${o(1.3)}/><path d="M-62-70v-12q5-6 10 0v12zM58-70v-12q5-6 10 0v12z" fill="#a8844a" ${o(1.1)}/>
      <path d="${rep(16, (k) => `M${-80 + ((k * 37) % 160)} ${-20 - ((k * 23) % 90)}h.1`)}" stroke="#c9a35e" stroke-width="3" stroke-linecap="round"/>
      <path d="M0-132v-30" ${o(2)}/><path d="M2-162l22 7-22 7z" fill="#d8372c" ${o(1.2)}/><path d="M60 0q8-14 22-10 10 4 6 10z" fill="#f2a6b8" ${o(1.2)}/></g>`;
  };
  P.thung = () => `<g><path d="M-58-30q4 30 58 30t58-30z" fill="#7d5634" ${o(1.8)}/><ellipse cy="-30" rx="58" ry="11" fill="#a87442" ${o(1.6)}/><ellipse cy="-30" rx="46" ry="7" fill="#5a3a1e"/>
    <path d="M-52-20q52 14 104 0M-40-8q40 10 80 0" stroke="#5a3a1e" stroke-width="1.6" fill="none"/><path d="${rep(9, (k) => `M${-48 + k * 12}-22l5 ${k % 2 ? 16 : 19}`)}" stroke="#5a3a1e" stroke-width="1.3"/>
    <path d="M24-34l46-62" stroke="#a87442" stroke-width="4.400" stroke-linecap="round"/><path d="M66-98l12-9 7 11-13 6z" fill="#a87442" ${o(1.2)}/></g>`;

  // ── Giáng sinh: quà ──
  P.quatang = () => `<g>${[[-28, 0, 46, 42, '#d8372c', '#f2c94c'], [20, 0, 40, 32, '#2a7ab8', W], [-6, -42, 34, 28, '#3c9a48', '#f2c94c']].map(([x, y, w, h, c, r]) =>
    `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="${c}" ${o(1.5)}/><path d="M${x} ${y - h}v${h}M${x - w / 2} ${y - h / 2}h${w}" stroke="${r}" stroke-width="4.400"/><path d="M${x} ${y - h}q-12-12-15-2 4 7 15 2q12-12 15-2-4 7-15 2z" fill="${r}" ${o(1)}/>`).join('')}</g>`;

  // ── Vẽ lại: lân múa ──
  P.lan = () => {
    const vay = [[-88, -46, 5], [-76, -72, 7], [-63, -90, 8], [-50, -102, 9]].map(([y, x0, n], r) => rep(n, (k) => `M${x0 + k * 14 + (r % 2 ? 7 : 0)} ${y}q7 9 14 0`)).join('');
    const chan = (x, c) => `<path d="M${x - 7}-36l-3 30h13l3-30z" fill="#f2b632" ${o(1.6)}/><path d="M${x - 8.500}-18h14" stroke="#d8372c" stroke-width="4"/><path d="M${x - 14}-2q2-6 10-6h8l2 8z" fill="#2b2420" ${o(1.2)}/>`;
    return `<g class="vn-dance">${chan(-80)}${chan(-56)}${chan(6)}${chan(30)}
    <path d="M-108-42q-26-4-24-30 14 0 18 10 4-16 18-16-2 20-12 36z" fill="#f2b632" ${o(1.5)}/><path d="M-130-70q4-8 12-6M-118-82q6-4 12 0" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M26-96Q-22-110-70-88q-32 16-40 50l2 4h134z" fill="#d8372c" ${o(1.8)}/>
    <path d="${vay}" stroke="#f2c94c" stroke-width="2.200" fill="none" stroke-linecap="round"/>
    <path d="M-108-34${rep(10, () => 'q6.700 10 13.400 0')}V-28H-108z" fill="${W}" ${o(1.3)}/>
    <path d="M-104-50l-8-6 10-2M-90-72l-8-8 11 0M-72-86l-6-10 10 2M-52-96l-4-10 9 4M-30-102l-2-10 8 6M-8-102l2-10 6 8M12-100l4-9 4 9" fill="${W}" ${o(1.1)}/>
    <path d="M34-110q-8-26 14-30 2 16-4 28zM96-116q14-22 32-14-8 14-22 20z" fill="#3c9a48" ${o(1.5)}/>${duo('M36-112q2-12 8-18M100-116q8-8 18-10', W, 3)}
    <path d="M16-62q-10-46 28-66 32-14 62 4 26 16 22 50-2 18-14 28H30q-12-6-14-16z" fill="#f2b632" ${o(1.9)}/>
    <path d="M60-140q-3-14 6-22 4 12-1 22z" fill="#d8372c" ${o(1.3)}/><circle cx="64" cy="-126" r="9.500" fill="#cfe6f2" ${o(1.5)}/><circle cx="64" cy="-126" r="13" fill="none" stroke="#d8372c" stroke-width="3"/><path d="M60-130q3-3 6-2" stroke="${W}" stroke-width="2" fill="none"/>
    <path d="M24-80q-8 8 0 18M112-84q8 8 0 18M36-64q10 4 18 0M84-66q10 4 18 0" stroke="#b47a16" stroke-width="2.200" fill="none" stroke-linecap="round"/>
    <circle cx="46" cy="-92" r="13" fill="${W}" ${o(1.6)}/><circle cx="86" cy="-94" r="13" fill="${W}" ${o(1.6)}/><circle cx="48" cy="-90" r="6.500" fill="#1d1713"/><circle cx="88" cy="-92" r="6.500" fill="#1d1713"/><circle cx="50" cy="-92" r="2" fill="${W}"/><circle cx="90" cy="-94" r="2" fill="${W}"/>
    <path d="M32-96q14-18 28-2M72-98q14-18 28-2" fill="#d8372c" ${o(1.5)}/>${duo('M30-104q14-14 32-6M70-106q16-10 32 4', W, 5)}
    <circle cx="68" cy="-74" r="8.500" fill="#d8372c" ${o(1.5)}/><circle cx="65" cy="-77" r="2.400" fill="#f9a78f"/>
    <path d="M28-58q40 18 82-2-4 28-40 30-34 0-42-28z" fill="#8c1f18" ${o(1.7)}/><path d="M52-46q14 10 28 0-2 11-14 11t-14-11z" fill="#e8667a"/>
    <path d="M32-57l5 8 5-7 5 8 5-7 5 8 5-7 5 8 5-7 5 8 5-7 5 8 5-8 5 7 5-8" fill="${W}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
    <path d="M32-36q2 18 12 8 6 16 14 2 8 14 16-2 8 12 14-4 8 10 14-8-30 14-70 4z" fill="${W}" ${o(1.3)}/></g>`;
  };

  // ── Vẽ lại: chim Lạc kiểu hoa văn trống đồng (đồng thau, vòng tròn đồng tâm, lông đuôi dài) ──
  P.chimlac = () => {
    const B = '#b5793a', L = '#e3b46c', D = '#6d4520';
    return `<g><path d="M-62 0q-34-4-56 6M-62 3q-30 10-50 24M-62-3q-30-16-48-16" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-62 0q-34-4-56 6M-62 3q-30 10-50 24M-62-3q-30-16-48-16" stroke="${L}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="-118" cy="6" r="4" fill="${B}" ${o(1.2)}/><circle cx="-112" cy="27" r="4" fill="${B}" ${o(1.2)}/><circle cx="-110" cy="-19" r="4" fill="${B}" ${o(1.2)}/>
      <g class="vn-flap"><path d="M2 4q-8 32 24 46-4-16 6-28z" fill="${D}" ${o(1.5)}/></g>
      <path d="M-66 2q30-16 72-14 22 0 32-10l10 1q-4 12-18 17-42 14-96 6z" fill="${B}" ${o(1.8)}/>
      <path d="M-50 0q24-6 48-6" stroke="${L}" stroke-width="2.400" fill="none" stroke-dasharray="5 4"/>
      <path d="M40-22q8-6 16-2l52 12-52 2q-10 4-18-4z" fill="${B}" ${o(1.7)}/><path d="M56-18l50-1" stroke="${D}" stroke-width="1.4"/>
      <path d="M38-24q-14-22-38-26 18 10 26 22M42-26q-4-22-22-32 8 14 12 28M46-26q4-18-6-30 0 14 0 28" fill="${L}" ${o(1.3)}/>
      <circle cx="46" cy="-16" r="4.400" fill="${W}" ${o(1.2)}/><circle cx="46" cy="-16" r="1.800" fill="#1d1713"/>
      <g class="vn-flap"><path d="M-22-6q-12-56 42-84-8 30 6 46-14 22-48 38z" fill="${B}" ${o(1.7)}/><path d="M-12-14q8-30 28-54M-4-10q12-20 28-34M4-6q10-8 18-14" stroke="${D}" stroke-width="1.6" fill="none"/>
      ${[[-4, -34], [8, -52], [14, -28], [-8, -18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.400" fill="${L}" ${o(1)}/><circle cx="${x}" cy="${y}" r="1.600" fill="${D}"/>`).join('')}</g></g>`;
  };

  // ── Vẽ lại: bồ câu ngậm cành ô liu, cánh có lớp lông ──
  P.bocau = () => `<g><path d="M-30 2l-24-10 3 9-7 7 9 2-3 9z" fill="${W}" ${o(1.5)}/><path d="M-50-4l14 6M-50 12l14-8" stroke="#c9d6de" stroke-width="1.4"/>
    <g class="vn-flap"><path d="M0-4q-4-22 10-30 0 10 6 16z" fill="#e6eef2" ${o(1.3)}/></g>
    <path d="M-34 4q12-18 36-18 14-2 22-12 8-4 14 2 4 4 11 6-6 4-13 4-6 16-32 22-24 6-38-4z" fill="${W}" ${o(1.8)}/>
    <path d="M28-16l9 2-9 3z" fill="#f08a24" ${o(1)}/><circle cx="25" cy="-19" r="1.800" fill="#1d1713"/><path d="M14-12q4 4 2 8" stroke="#9ab8c8" stroke-width="1.6" fill="none"/>
    <path d="M36-14q12 4 18 16" stroke="#3c7a2c" stroke-width="2.200" fill="none" stroke-linecap="round"/>${[[42, -12, 30], [47, -6, 60], [51, 1, 30], [44, -4, -30]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="5.500" ry="2.400" transform="rotate(${a} ${x} ${y})" fill="#6aa84a" stroke="#2f6b22" stroke-width="1"/>`).join('')}
    <g class="vn-flap"><path d="M-10-6q-14-30 4-48 4 14 14 20 2 12 14 16-10 12-32 12z" fill="${W}" ${o(1.7)}/><path d="M-6-14q-4-14 2-26M2-10q0-12 6-20M10-8q4-8 10-12" stroke="#bccbd4" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></g>`;

  // ── Chú bé mục đồng ngồi lưng trâu thổi sáo (hình chạy của Làng quê) ──
  P.mucdong = () => `<g>${P.trau()}<g class="vn-bob"><path d="M-10-74q-6 14 0 24h7q-4-12 0-22z" fill="#3a3340" ${o(1.3)}/><path d="M-12-102h20q8 8 6 28h-32q-2-20 6-28z" fill="#8a5a32" ${o(1.5)}/>
    <circle cx="-2" cy="-112" r="9.500" fill="#f2c9a0" ${o(1.4)}/><circle cx="2" cy="-113" r="1.400" fill="#1d1713"/><path d="M-22-114L-2-134 18-114q-20 5-40 0z" fill="#e9d39a" ${o(1.5)}/><path d="M-12-117l10-12 10 12" stroke="#c9b06a" stroke-width="1.3" fill="none"/>
    <path d="M4-106l28 7" stroke="#a87442" stroke-width="3.400" stroke-linecap="round"/><path d="M-4-96q8 2 14-6M2-94q10 0 18-4" stroke="#f2c9a0" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M38-118v-11l9-2v10M48-128v-9" ${o(1.6)} fill="none"/><circle cx="36" cy="-118" r="2.600" fill="${INK}"/><circle cx="45" cy="-121" r="2.600" fill="${INK}"/></g></g>`;

  // ── Cò trắng bay qua ao sen ──
  P.cotrang = () => `<g><path d="M-30 4l-46 6M-30 6l-44 12" stroke="${INK}" stroke-width="2.400" stroke-linecap="round"/>
    <g class="vn-flap"><path d="M-2 0q-6 26 18 38-2-14 6-24z" fill="#e6eef2" ${o(1.4)}/></g>
    <path d="M-38 4q14-16 40-14 14 0 22-6 6-10 14-10 6 0 6 6-8 2-10 8-4 14-30 20-24 6-42-4z" fill="${W}" ${o(1.7)}/>
    <path d="M48-20l34 6-34-1z" fill="#f2b632" ${o(1.2)}/><circle cx="43" cy="-19" r="1.800" fill="#1d1713"/>
    <g class="vn-flap"><path d="M-12-6q-12-40 20-58 2 20 14 26-4 18-34 32z" fill="${W}" ${o(1.7)}/><path d="M8-64l6-10 4 12M16-58l10-6 0 12" fill="${W}" ${o(1.2)}/><path d="M-4-16q0-20 10-36M4-12q4-14 14-24" stroke="#c9d6de" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></g>`;

  // ── Hình chạy ngang riêng cho từng dịp còn lại ──
  /** Cờ Tổ quốc tung bay trên cán (Quốc khánh): nền đỏ, sao vàng 5 cánh, tỉ lệ 2:3. */
  P.cotoquoc = () => `<g><path d="M0 0v-176" stroke="#7a4f2c" stroke-width="5" stroke-linecap="round"/><circle cy="-178" r="5" fill="#f2c94c" ${o(1.2)}/>
    <g class="vn-wave"><path d="M3-172q30-10 60 0t60 0v80q-30-10-60 0t-60 0z" fill="#da251d" ${o(1.6)}/><path d="${star(63, -132, 22, 5, .382)}" fill="#ffde00"/></g></g>`;
  /** Cành đào Phú Xuân bay ra Thăng Long (Đống Đa), cánh hoa rơi theo. */
  P.daobay = () => `<g class="vn-swing"><path d="M-60 10q30-6 52-22 24-16 58-14M-20-4q4-18 18-26M18-22q14 2 22 14" stroke="#6b4327" stroke-width="4.400" fill="none" stroke-linecap="round"/>
    ${[[-44, 4], [-26, -6], [-6, -18], [-2, -32], [16, -22], [34, -28], [42, -10], [52, -30], [-14, 2]].map(([x, y], k) => at(P.hoa(k % 3 ? '#f48fb1' : '#fbd0df', '#d8487c'), x, y, 1.9)).join('')}
    ${[[-74, 18], [-86, 4], [-70, -10]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.400" fill="#f48fb1" stroke="#d8487c" stroke-width=".8"/>`).join('')}</g>`;
  /** Chim én báo mùa (Quân đội đi giữa mùa xuân chiến thắng). */
  P.chimen = () => `<g><path d="M-30 2l-30-12 8 8zM-30 4l-28 10 9-9z" fill="#24356b" ${o(1.3)}/>
    <g class="vn-flap"><path d="M-2 2q-2 22 30 30-10-14-16-30z" fill="#1c2a55" ${o(1.3)}/></g>
    <path d="M-34 3q20-16 48-12 12-4 18 2-6 4-12 4-16 14-54 6z" fill="#24356b" ${o(1.7)}/><path d="M-20 6q16 4 32-4" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M28-6l9 2-9 3z" fill="#f2b632" ${o(1)}/><circle cx="24" cy="-8" r="1.800" fill="${W}"/><path d="M20-2q4 4 8 2" stroke="#d8372c" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g class="vn-flap"><path d="M-6-4q-14-30-52-40 34 2 62 30z" fill="#24356b" ${o(1.6)}/><path d="M-12-14q-14-12-32-20" stroke="#4a5c94" stroke-width="1.6" fill="none"/></g></g>`;
  /** Cá heo nhảy khỏi mặt sóng (Biển đảo). */
  P.caheo = () => `<g><path d="M-62 14q22-44 74-36 32 6 42 22l15 3-15 5q-10 12-32 12-42 2-84-6z" fill="#6c8fb0" ${o(1.8)}/><path d="M-40 14q36 10 72 0 4 6-6 8-30 6-66-8z" fill="#dfe9f2"/>
    <path d="M-4-20q2-18 14-22-2 12 4 22z" fill="#6c8fb0" ${o(1.5)}/><path d="M-62 14l-18-14 4 14-6 14z" fill="#6c8fb0" ${o(1.5)}/><path d="M6 10q-2 14 12 18-2-10 4-16z" fill="#577a9c" ${o(1.3)}/>
    <circle cx="44" cy="-2" r="2.400" fill="#1d1713"/><path d="M50 8q6 2 12 0" ${o(1.3)} fill="none"/>
    <path d="M-70 34q8-8 16 0M-30 38q8-8 16 0M20 36q8-8 16 0" stroke="#4fb3d9" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="-48" cy="26" r="3" fill="#a8e0f0" ${o(.9)}/><circle cx="34" cy="26" r="2.400" fill="#a8e0f0" ${o(.9)}/></g>`;
  /** Cuốn sách mở vỗ trang như cánh chim (Ngày Sách). */
  P.sachbay = () => `<g><g class="vn-flap"><path d="M0 4q-22-26-60-22 6 20 2 32 32-8 58-10z" fill="${W}" ${o(1.6)}/><path d="M-10-4q-18-12-40-12M-10 2q-18-8-38-8" stroke="#bfc8d0" stroke-width="1.6" fill="none"/><path d="M-60-18l-6 34 8-2" stroke="#2a7ab8" stroke-width="5" fill="none" stroke-linejoin="round"/></g>
    <g class="vn-flap"><path d="M0 4q22-26 60-22-6 20-2 32-32-8-58-10z" fill="${W}" ${o(1.6)}/><path d="M10-4q18-12 40-12M10 2q18-8 38-8" stroke="#bfc8d0" stroke-width="1.6" fill="none"/><path d="M60-18l6 34-8-2" stroke="#2a7ab8" stroke-width="5" fill="none" stroke-linejoin="round"/></g>
    <path d="M0 4v12" ${o(2)}/><path d="M-4 18l4 10 4-10z" fill="#d8372c" ${o(1)}/></g>`;
  /** Khăn quàng đỏ bay trong gió (Ngày thành lập Đội). */
  P.khanquang = () => `<g class="vn-swing"><path d="M-62-12q34-8 56 6 24-12 58-4-22 8-36 30-6-14-22-22-18 6-34 22-8-18-22-32z" fill="#da251d" ${o(1.7)}/><path d="M-12-12h12v12h-12z" fill="#b51d17" ${o(1.3)}/><path d="M-46-8q18-2 32 6M14-8q16-4 30 0" stroke="#f56a5c" stroke-width="2.400" fill="none" stroke-linecap="round"/></g>`;
  /** Chong chóng giấy quay (Quốc tế Thiếu nhi). */
  P.chongchong = () => `<g><path d="M0 0v60" stroke="#a87442" stroke-width="4" stroke-linecap="round"/><g class="vn-spin">${['#d8372c', '#f2b632', '#2a7ab8', '#3c9a48'].map((c, k) => `<path d="M0 0L0-40Q20-36 22-18z" fill="${c}" ${o(1.5)} transform="rotate(${k * 90})"/>`).join('')}<circle r="4.400" fill="${W}" ${o(1.3)}/></g></g>`;
  /** Lá thư điện tử có cánh bay (Chuyển đổi số). */
  P.thu = () => `<g><path d="M-56 8q-12 4-24 0M-60 20q-12 4-22 0" stroke="#8fc6e8" stroke-width="3.400" fill="none" stroke-linecap="round" stroke-dasharray="6 5"/>
    <g class="vn-flap"><path d="M-6-14q-10-24-34-28 4 12 0 20 18 2 34 8z" fill="#e6eef2" ${o(1.4)}/></g>
    <rect x="-38" y="-14" width="76" height="48" rx="4" fill="${W}" ${o(1.8)}/><path d="M-38-12l38 26 38-26" fill="none" ${o(1.6)}/><circle cy="12" r="7" fill="#2a7ab8" ${o(1.2)}/><path d="M-3 12l2 3 5-6" stroke="${W}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g class="vn-flap"><path d="M6-14q10-24 34-28-4 12 0 20-18 2-34 8z" fill="#e6eef2" ${o(1.4)}/></g></g>`;
  /** Vẽ lại hải âu: thân trắng, cánh xám đầu đen, mỏ vàng (thay 2 nét cong). Gốc ở giữa thân, vẫn vừa khung cũ. */
  P.hauau = () => `<g><path d="M-14 2l-12-3 2 4-3 3z" fill="${W}" ${o(.9)}/><g class="vn-flap"><path d="M-2 0q-6-14-26-16-2 0 0 3 14 4 18 13z" fill="#aeb9c2" ${o(1)}/><path d="M-26-16q-3 1-4 4 3 0 4-1z" fill="#2b2b2b"/></g>
    <path d="M-16 2q8-7 20-6 6-4 10 0 2 3-2 4-6 6-18 6-8 0-10-4z" fill="${W}" ${o(1.1)}/><path d="M13-2l7 1-7 2z" fill="#f2b632" stroke="${INK}" stroke-width=".6"/><circle cx="10" cy="-2" r=".9" fill="#1d1713"/>
    <g class="vn-flap"><path d="M2-1q8-14 26-17 2 0 0 3-14 5-20 15z" fill="#c4ced6" ${o(1)}/><path d="M28-18q3 1 3 4-3 0-4-1z" fill="#2b2b2b"/></g></g>`;

  // ── Bóng đổ dưới chân (mảng tối phẳng, không mờ nhoè): vật đứng trên đất có khối, không còn "dán" lên nền ──
  const BONG = { nhaxua: 170, quat: 34, mamco: 126, xehoa: 98, giasach: 112, trongdoi: 52, cautruot: 96, xichdu: 84, lantrai: 130, cayrung: 46, laucat: 98, thung: 62, quatang: 54, trau: 58, voi: 84, dinh: 180, truong: 198, nhasan: 128, da: 64, nhatho: 120, banhchung: 30, trongho: 42 };
  Object.keys(BONG).forEach((k) => {
    const ve = P[k];
    if (!ve) return;
    P[k] = (...a) => `<ellipse cy="1" rx="${BONG[k]}" ry="${R1(Math.max(4, BONG[k] * .09))}" fill="#2a1e14" opacity=".16"/>${ve(...a)}`;
  });
  // Mảng sáng trên lưng trâu (vệt sáng cắt gọn, như ánh nắng chiếu xiên)
  const trau = P.trau;
  P.trau = () => trau().replace(/<\/g>$/, `<path d="M-44-66q22-9 50-6" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".28"/></g>`);
})(typeof window !== 'undefined' ? window : globalThis);
