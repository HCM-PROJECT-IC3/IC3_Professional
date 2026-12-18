/* ============================================================
   js/kham-pha/kp-anh.js: ảnh chụp thật của trang Khám phá máy tính và hướng dẫn tháo lắp PC, laptop.
   Dữ liệu thuần, chạy được trong Node (test: js/kham-pha/__tests__/kp-anh.test.js). Giao diện ở kp-huong-dan.js.
     EduKhamPhaAnh.ANH           id → { w, h, tg (tác giả), gp (giấy phép), gpUrl, nguon (trang Wikimedia Commons) }
     EduKhamPhaAnh.src(id)       đường dẫn ảnh trong repo: img/kham-pha/<id>.webp
     EduKhamPhaAnh.HUONG_DAN     { pc: { ten, buoc: [...] }, laptop: {...} }; mỗi bước { ten, anh, chu, y: [ý chính], diem: [[x%, y%, 'nhãn']] }
     EduKhamPhaAnh.THE_ANH       ảnh nhỏ ở thẻ chữ của từng chặng 3D: chặng id → ảnh id
     EduKhamPhaAnh.ghiCong(id)   dòng ghi công tác giả, giấy phép
   Ảnh lấy từ Wikimedia Commons (giấy phép CC BY, CC BY-SA, CC0), tải về một lần, thu nhỏ còn rộng 960 px và đổi sang WebP,
   lưu trong img/kham-pha/ (khoảng 1,8 MB). Trang không gọi Commons khi chạy: 0 mạng ngoài, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';

  const ANH = {
    'pc-tang': { w: 960, h: 1032, tg: 'Gustavb', gp: 'CC BY 2.5', gpUrl: 'https://creativecommons.org/licenses/by/2.5', nguon: 'https://commons.wikimedia.org/wiki/File:Personal_computer,_exploded_5,_unlabeled.svg' },
    'pc-vong': { w: 960, h: 720, tg: 'Kms', gp: 'CC BY 3.0', gpUrl: 'https://creativecommons.org/licenses/by/3.0', nguon: 'https://commons.wikimedia.org/wiki/File:Antistatic_wrist_strap.jpg' },
    'pc-bo': { w: 960, h: 798, tg: 'PantheraLeo1359531', gp: 'CC BY 4.0', gpUrl: 'https://creativecommons.org/licenses/by/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Asus-ROG-Strix-Z390-F-Gaming-Motherboard_20201120_DSC6025.jpg' },
    'pc-socket': { w: 960, h: 1170, tg: 'D-Kuru', gp: 'CC BY-SA 3.0 AT', gpUrl: 'https://creativecommons.org/licenses/by-sa/3.0/at/deed.en', nguon: 'https://commons.wikimedia.org/wiki/File:AMD_AM3_CPU_Socket-top_open_PNr%C2%B00298.jpg' },
    'pc-tan': { w: 960, h: 888, tg: 'Ashley Pomeroy', gp: 'CC BY 4.0', gpUrl: 'https://creativecommons.org/licenses/by/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Thermal_Paste_9648.jpg' },
    'pc-ram': { w: 960, h: 368, tg: 'ElooKoN', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:RAM_Module_(SDRAM-DDR4).jpg' },
    'pc-m2': { w: 960, h: 684, tg: 'Phiarc', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:M.2_2230_M-key_SSD_in_comparison_with_Micro-SD_card.jpg' },
    'pc-gpu': { w: 960, h: 459, tg: 'Vitaly Zdanevich', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Amd-radeon-rx6800xt-from2020year-front.jpg' },
    'pc-psu': { w: 960, h: 682, tg: 'Dmitry Makeev', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:ATX_Computer_power_supply_unit.jpg' },
    'pc-24pin': { w: 960, h: 419, tg: 'Jacek Halicki', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:2023_Z%C5%82%C4%85cze_zasilania_ATX.jpg' },
    'pc-tanlap': { w: 960, h: 640, tg: 'Blackcat', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Arctic_Freezer_13_heatsink.jpg' },
    'pc-daydien': { w: 960, h: 720, tg: 'Tim Sheerman-Chase', gp: 'CC BY 4.0', gpUrl: 'https://creativecommons.org/licenses/by/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Back_of_Be_Quiet_PC_Case_Interior.jpg' },
    'pc-cong': { w: 960, h: 400, tg: 'Jacek Halicki', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:2023_Z%C5%82%C4%85cza_wej%C5%9Bcia-wyj%C5%9Bcia_p%C5%82yty_g%C5%82%C3%B3wnej_PC.jpg' },
    'lt-tang': { w: 960, h: 567, tg: 'Siarhei V', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Disassembled_Lenovo_ThinkPad_X220_with_components_laid_out.jpg' },
    'lt-nap': { w: 960, h: 443, tg: 'Siarhei Besarab', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:ThinkPad_X220_RAM_compartment_cover_(FRU_04W6948).jpg' },
    'lt-trong': { w: 960, h: 723, tg: 'Ogidya', gp: 'CC BY 4.0', gpUrl: 'https://creativecommons.org/licenses/by/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Framework_Laptop_13_-_2023_AMD_Ryzen_-_Internal_motherboard_and_component_view.jpg' },
    'lt-thaoram': { w: 720, h: 960, tg: 'Augustin Wafflart', gp: 'CC BY 4.0', gpUrl: 'https://creativecommons.org/licenses/by/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Laptop_Repair.jpg' },
    'lt-ram': { w: 960, h: 640, tg: 'Kreuzschnabel', gp: 'CC BY-SA 3.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/3.0', nguon: 'https://commons.wikimedia.org/wiki/File:SO_DIMM_inserted_in_a_Thinkpad_T60.jpg' },
    'lt-bo': { w: 960, h: 648, tg: 'Siarhei Besarab', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Lenovo_ThinkPad_X220_Motherboard_(FRU_04W3286)_with_16GB_Crucial_RAM.jpg' },
    'lt-keo': { w: 960, h: 387, tg: 'System76', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:S76-tech-docs_oryp10_thermal-paste-removal.webp' },
    'lt-quat': { w: 960, h: 540, tg: 'Solutionservice21', gp: 'CC BY-SA 4.0', gpUrl: 'https://creativecommons.org/licenses/by-sa/4.0', nguon: 'https://commons.wikimedia.org/wiki/File:Laptop_open_servicing.jpg' },
  };
  const src = (id) => 'img/kham-pha/' + id + '.webp';
  const ghiCong = (id) => { const a = ANH[id]; return a ? `Ảnh: ${a.tg}, ${a.gp}, Wikimedia Commons (đã thu nhỏ)` : ''; };

  // Hướng dẫn: thứ tự LẮP. Tháo máy thì làm ngược lại, từ bước cuối lên.
  const HUONG_DAN = {
    pc: { ten: 'Máy tính để bàn (PC)', buoc: [
      { ten: 'Các tầng của một bộ PC', anh: 'pc-tang',
        chu: 'Thân máy là cái vỏ. Lớp trong là bo mạch chủ, gắn vào vách thân máy. Trên bo mạch chủ cắm CPU, RAM, card mở rộng. Ổ đĩa và bộ nguồn nằm trong khoang riêng, nối vào bo mạch chủ bằng cáp.',
        y: ['Lắp từ trong ra ngoài: bo mạch chủ trước, linh kiện cắm lên sau, cáp nối cuối cùng.', 'Tháo thì ngược lại: rút cáp, gỡ linh kiện, rồi mới tháo bo mạch chủ.'],
        diem: [[47, 36, 'Bo mạch chủ'], [42, 10, 'CPU'], [37, 23, 'RAM'], [25, 33, 'Card mở rộng'], [11, 54, 'Bộ nguồn'], [45, 65, 'Ổ đĩa quang'], [45, 78, 'Ổ cứng'], [24, 80, 'Thân máy'], [72, 62, 'Màn hình'], [76, 86, 'Bàn phím'], [94, 79, 'Chuột']] },
      { ten: 'Chuẩn bị an toàn', anh: 'pc-vong',
        chu: 'Tắt máy, rút dây nguồn khỏi ổ điện, bấm giữ nút nguồn vài giây để xả điện còn lại. Đeo vòng chống tĩnh điện, kẹp đầu kẹp vào phần kim loại của thân máy.',
        y: ['Tĩnh điện từ tay có thể làm hỏng chip mà mắt không thấy.', 'Làm trên bàn gỗ, không làm trên thảm hay giường.', 'Ở trường: chỉ tháo máy khi có thầy cô hướng dẫn.'] },
      { ten: 'Nhận diện bo mạch chủ', anh: 'pc-bo',
        chu: 'Bo mạch chủ có đế cắm CPU, khe RAM, khe PCIe cho card đồ họa, khe M.2 cho SSD, đầu cắm nguồn và pin CMOS giữ giờ cho BIOS.',
        y: ['Mỗi khe có hình dạng riêng, linh kiện chỉ cắm được vào đúng khe của nó.'],
        diem: [[35, 43, 'Đế cắm CPU'], [34, 21, 'Khe RAM'], [40, 11, 'Đầu nguồn 24 chân'], [14, 69, 'Nguồn CPU 8 chân'], [53, 37, 'Khe M.2'], [61, 57, 'Khe PCIe x16'], [67, 58, 'Pin CMOS'], [26, 79, 'Cổng phía sau']] },
      { ten: 'Lắp CPU vào đế', anh: 'pc-socket',
        chu: 'Nâng cần gạt của đế cắm lên. Đặt CPU sao cho dấu tam giác ở góc CPU trùng dấu trên đế, thả nhẹ cho CPU tự lọt vào, rồi hạ cần gạt xuống.',
        y: ['Không ấn mạnh, không chạm vào chân tiếp xúc.', 'Ảnh là đế cắm AMD: chân nằm trên CPU. Đế Intel thì chân nằm trên đế.'] },
      { ten: 'Keo tản nhiệt và tản nhiệt CPU', anh: 'pc-tan',
        chu: 'Keo tản nhiệt lấp khe hở giữa CPU và đế tản nhiệt để nhiệt truyền đi tốt. Tản nhiệt mới thường có sẵn keo, như lớp xám trên đế đồng trong ảnh. Đặt tản lên, vặn vít theo đường chéo, cắm dây quạt vào chân CPU_FAN.',
        y: ['Chỉ cần lượng keo bằng hạt đậu.', 'Quên cắm quạt: CPU quá nóng, máy tự tắt.'] },
      { ten: 'Lắp RAM', anh: 'pc-ram',
        chu: 'Mở lẫy hai đầu khe RAM. Khấc ở chân RAM lệch về một phía, xoay cho khớp với gờ trong khe. Ấn thẳng xuống bằng hai ngón cái đến khi lẫy tự bật kêu tách.',
        y: ['Có 2 thanh: cắm vào khe thứ 2 và thứ 4 (xem sách bo mạch) để chạy kênh đôi, nhanh hơn.'] },
      { ten: 'Lắp SSD M.2', anh: 'pc-m2',
        chu: 'SSD M.2 nhỏ như thanh kẹo cao su. Cắm nghiêng khoảng 30 độ vào khe M.2, ấn đầu kia xuống và vặn một con vít nhỏ giữ lại.',
        y: ['Ảnh so SSD M.2 loại ngắn với thẻ nhớ micro SD.', 'SSD M.2 NVMe chạy qua đường PCIe nên nhanh hơn SSD SATA nhiều lần.'] },
      { ten: 'Đặt bo mạch chủ vào thân máy', anh: 'pc-tanlap',
        chu: 'Gắn tấm chắn cổng (I/O shield) vào lỗ phía sau thân máy. Vặn các cọc đỡ bằng đồng vào vách, đặt bo mạch chủ lên cho lỗ vít trùng cọc, rồi vặn vít.',
        y: ['Cọc đỡ giữ bo mạch không chạm vách kim loại, tránh chập điện.', 'Ảnh: bo mạch đã ở trong thân máy, tản nhiệt tháp có ống đồng và lá tản.'] },
      { ten: 'Lắp card đồ họa', anh: 'pc-gpu',
        chu: 'Tháo tấm che khe ở mặt sau thân máy. Cắm card vào khe PCIe x16 dài nhất, gần CPU nhất, ấn đến khi lẫy khóa. Vặn vít giữ tai card, cắm dây nguồn phụ nếu card có ổ cắm nguồn.',
        y: ['Màn hình cắm vào cổng của card đồ họa, không cắm vào cổng của bo mạch chủ.'] },
      { ten: 'Lắp bộ nguồn', anh: 'pc-psu',
        chu: 'Bộ nguồn đặt ở đáy hoặc nóc thân máy, quạt hướng ra chỗ thoáng. Vặn 4 vít ở mặt sau. Bộ nguồn đổi điện 220 V xoay chiều thành 12 V, 5 V, 3,3 V một chiều.',
        y: ['Không bao giờ mở vỏ bộ nguồn: bên trong có tụ điện giữ điện áp cao kể cả khi đã rút điện.'] },
      { ten: 'Cắm dây nguồn vào bo mạch chủ', anh: 'pc-24pin',
        chu: 'Đầu 24 chân cấp điện cho cả bo mạch chủ, đầu 8 chân ở góc trên cấp riêng cho CPU. Đầu cắm có lẫy và chân hình vuông, hình lục giác nên chỉ cắm được một chiều.',
        y: ['Cắm thấy kẹt: xoay lại đầu cắm, không ép mạnh.'] },
      { ten: 'Đi dây và đóng nắp', anh: 'pc-daydien',
        chu: 'Luồn cáp ra phía sau vách bo mạch, buộc gọn bằng dây rút. Cắm dây nút nguồn, cổng USB mặt trước, ổ đĩa SATA. Kiểm tra lại rồi đóng nắp hông.',
        y: ['Dây gọn thì gió đi thông, máy mát hơn.'] },
      { ten: 'Cổng phía sau và bật thử', anh: 'pc-cong',
        chu: 'Cắm màn hình, bàn phím, chuột, mạng vào cổng phía sau. Bật máy: nếu thấy màn hình BIOS là các linh kiện đã nhận đủ, tiếp theo là cài hệ điều hành.',
        y: ['Cổng xanh dương là USB 3, nhanh hơn cổng đen USB 2.', 'Lỗ tròn có màu là cổng âm thanh: xanh lá cho loa, hồng cho micro.'] },
    ] },
    laptop: { ten: 'Laptop', buoc: [
      { ten: 'Các tầng của một chiếc laptop', anh: 'lt-tang',
        chu: 'Laptop xếp thành nhiều tầng mỏng: vỏ đáy, bo mạch chủ cùng pin, quạt, RAM, ổ lưu trữ; khung sườn; bàn phím và kê tay; cuối cùng là màn hình gắn bản lề.',
        y: ['Mọi thứ phải gọn trong vài centimet nên nhiều linh kiện được hàn chết lên bo mạch.'],
        diem: [[12, 26, 'Bo mạch chủ'], [6, 12, 'Quạt và tản nhiệt'], [17, 8, 'RAM'], [29, 16, 'Ổ cứng 2,5 inch'], [26, 30, 'Card Wi-Fi'], [46, 52, 'Pin'], [17, 61, 'Vỏ đáy'], [83, 53, 'Khung sườn'], [82, 80, 'Bàn phím'], [18, 90, 'Kê tay, touchpad'], [82, 22, 'Tấm màn hình'], [50, 78, 'Nắp lưng màn hình'], [43, 26, 'Nắp khoang RAM']] },
      { ten: 'Chuẩn bị và mở nắp đáy', anh: 'lt-nap',
        chu: 'Tắt hẳn máy (không phải chế độ ngủ), rút sạc, gập màn hình, lật úp lên khăn mềm. Tháo các vít ở nắp đáy hoặc nắp khoang RAM, dùng miếng nhựa mỏng cạy nhẹ quanh mép.',
        y: ['Để vít theo thứ tự trên tờ giấy: mỗi lỗ có thể dùng vít dài ngắn khác nhau.', 'Không cạy bằng tua vít kim loại, dễ làm gãy lẫy nhựa.'] },
      { ten: 'Nhìn vào bên trong, rút cáp pin', anh: 'lt-trong',
        chu: 'Pin chiếm gần nửa thân máy. Việc đầu tiên khi mở nắp là rút đầu cáp pin khỏi bo mạch, để không còn điện chạy khi thao tác.',
        y: ['Quạt và ống đồng dẫn nhiệt từ CPU ra khe thoát gió.', 'RAM của máy này nằm dưới tấm che, SSD M.2 và card Wi-Fi cắm ngay trên bo mạch.'],
        diem: [[51, 77, 'Pin'], [35, 39, 'Quạt'], [53, 30, 'Ống dẫn nhiệt'], [43, 55, 'SSD M.2'], [69, 39, 'RAM (dưới tấm che)'], [84, 56, 'Card Wi-Fi'], [14, 80, 'Loa'], [50, 18, 'Cáp màn hình']] },
      { ten: 'Tháo RAM laptop', anh: 'lt-thaoram',
        chu: 'RAM laptop (SO-DIMM) nằm ngang, giữ bằng hai lẫy kim loại hai bên. Banh nhẹ hai lẫy ra, thanh RAM tự bật nghiêng lên, cầm hai mép rút ra.',
        y: ['Cầm ở mép, không chạm vào chân mạ vàng.'],
        diem: [[49, 23, 'RAM'], [36, 52, 'Pin'], [64, 57, 'Quạt'], [57, 45, 'SSD M.2'], [70, 35, 'Ống dẫn nhiệt'], [52, 67, 'Card Wi-Fi']] },
      { ten: 'Lắp RAM laptop', anh: 'lt-ram',
        chu: 'Cắm thanh RAM nghiêng khoảng 30 độ vào khe, khấc khớp với gờ. Ấn mép trên xuống cho phẳng đến khi hai lẫy bật vào giữ chặt.',
        y: ['Một số laptop mỏng hàn RAM chết lên bo mạch, không nâng cấp được.'] },
      { ten: 'Bo mạch chủ laptop', anh: 'lt-bo',
        chu: 'Bo mạch laptop nhỏ, nhiều lớp, có CPU hàn thẳng lên bo. Ống đồng nối từ CPU tới quạt. Khe RAM, khe ổ cứng, khe card mạng nằm sát nhau.',
        y: ['PC thay được CPU, laptop gần như không: muốn mạnh hơn thì chọn đúng cấu hình khi mua.'] },
      { ten: 'Vệ sinh tản nhiệt, thay keo', anh: 'lt-keo',
        chu: 'Sau vài năm keo tản nhiệt khô lại, máy nóng và quạt kêu to. Tháo cụm tản nhiệt, lau sạch keo cũ trên chip bằng cồn, tra keo mới bằng hạt đậu rồi lắp lại.',
        y: ['Ảnh trên: chip trước và sau khi lau keo. Ảnh dưới: cụm tản nhiệt hai quạt.'] },
      { ten: 'Thổi bụi quạt, lắp lại', anh: 'lt-quat',
        chu: 'Bụi bám ở khe lá tản làm gió không ra được. Giữ cánh quạt đứng yên rồi thổi bụi. Lắp lại theo thứ tự ngược, cắm cáp pin cuối cùng, đóng nắp đáy rồi mới cắm sạc.',
        y: ['Không để cánh quạt quay tít khi thổi: quay quá nhanh làm hỏng ổ trục quạt.'],
        diem: [[22, 68, 'Quạt'], [40, 30, 'Ống dẫn nhiệt'], [32, 25, 'Giá ép tản lên CPU'], [66, 65, 'Card Wi-Fi'], [73, 84, 'Đầu cắm pin']] },
    ] },
  };

  // Ảnh nhỏ trên thẻ chữ của các chặng 3D (bấm để xem to và ghi công)
  const THE_ANH = { mo: 'pc-daydien', bo: 'pc-bo', cpu: 'pc-socket', ram: 'pc-ram', luu: 'pc-m2', gpu: 'pc-gpu', pctang: 'pc-tang', laptop: 'lt-trong' };

  const API = { ANH, HUONG_DAN, THE_ANH, src, ghiCong };
  global.EduKhamPhaAnh = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
