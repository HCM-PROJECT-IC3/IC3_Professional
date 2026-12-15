/* Ngân hàng nhận xét chung (Ưu điểm / Hạn chế) cho "Điền bảng tuần" — js/so-dau-bai/sdb-weekly.js pickComment.
   Khoá chủ đề = tên chủ đề trong PPCT (js/so-dau-bai/ppct-ic3.js) viết thường, bỏ dấu. {bai} = tên bài bỏ "Bài N:".
   {n} = số học sinh vắng. Sửa câu ở đây là đổi cho mọi giáo viên; câu thầy cô sửa tay trên trang được giữ trong sổ. */
window.SDB_COMMENT_BANK = {
  common: {
    know: ['Nắm được nội dung chính của bài.', 'Trả lời được các câu hỏi về bài {bai}.', 'Hiểu kiến thức trọng tâm.'],
    uu: ['Lớp học nghiêm túc.', 'Nhiều em hăng hái phát biểu.', 'Giữ nề nếp phòng máy tốt.', 'Làm việc nhóm ăn ý.', 'Chú ý nghe giảng.', 'Thực hành đúng yêu cầu.'],
    hc: ['Vài em còn nói chuyện riêng.', 'Một số em thao tác còn chậm.', 'Một số em ngại phát biểu.'],
    absent: ['Vắng {n} HS, đã nhắc nhở.', 'Vắng {n} HS, nhờ GVCN nhắc chuyên cần.'],
  },
  kinds: {
    review: {
      uu: ['Nhớ được kiến thức đã học.', 'Đa số trả lời đúng câu ôn.', 'Tự giác làm bài ôn.'],
      hc: ['Vài em còn nhầm kiến thức giữa các bài.', 'Một số em đọc câu hỏi chưa kĩ.', 'Một số em nhớ chưa chắc.'],
    },
    test: {
      uu: ['Làm bài nghiêm túc, đúng giờ.', 'Nhiều em đạt điểm tốt.', 'Quen giao diện thi.'],
      hc: ['Một số em đọc đề vội.', 'Vài em chưa quen thao tác kéo thả.', 'Một số em điểm còn thấp, cần luyện thêm.'],
    },
    intro: {
      uu: ['Hào hứng với môn học mới.', 'Nắm được nội quy phòng máy.'],
      hc: ['Một số em chưa quen nề nếp phòng máy.', 'Vài em còn rụt rè.'],
    },
  },
  topics: {
    'can ban ve cong nghe': {
      uu: ['Gọi đúng tên các thiết bị trong bài.', 'Liên hệ được với máy tính ở nhà.', 'Phân biệt được các khái niệm cơ bản.'],
      hc: ['Vài em còn nhầm tên thiết bị.', 'Một số em lúng túng khi phân loại.'],
    },
    'an toan va bao mat': {
      uu: ['Nêu được cách giữ an toàn khi dùng Internet.', 'Nhận ra tình huống không an toàn.', 'Liên hệ bài {bai} với thực tế.'],
      hc: ['Một số em lúng túng khi xử lí tình huống.', 'Vài em chưa quen bảo vệ thông tin cá nhân.'],
    },
    'quan li thong tin': {
      uu: ['Dùng được trình duyệt để tìm thông tin.', 'Biết tìm kiếm thông tin ở mức cơ bản.'],
      hc: ['Một số em chưa biết đánh giá độ tin cậy của trang web.', 'Vài em gõ từ khoá chưa chuẩn.', 'Vài em thao tác trình duyệt còn chậm.'],
    },
    'sang tao noi dung': {
      uu: ['Làm được các thao tác cơ bản của bài.', 'Nhiều em làm sản phẩm đẹp, sáng tạo.', 'Thao tác nhanh.'],
      hc: ['Vài em thao tác chuột, bàn phím còn chậm.', 'Một số em chưa xong sản phẩm trong tiết.', 'Vài em nhầm vị trí nút lệnh.'],
    },
    'cong dan so': {
      uu: ['Phân biệt được hành vi đúng, sai khi trực tuyến.', 'Hiểu quyền và trách nhiệm trên môi trường số.'],
      hc: ['Một số em chưa phân biệt rõ hành vi phù hợp.', 'Vài em khó nêu ví dụ thực tế.'],
    },
    'giao tiep ki thuat so': {
      uu: ['Chọn được cách giao tiếp phù hợp.', 'Nắm quy tắc ứng xử khi trò chuyện trực tuyến.'],
      hc: ['Một số em nhầm giữa các cách giao tiếp.', 'Vài em chưa rõ các phần của thư điện tử.'],
    },
    'cong tac': {
      uu: ['Làm việc nhóm tích cực.', 'Phối hợp tốt, hoàn thành nhiệm vụ.'],
      hc: ['Một số nhóm phân công chưa hợp lí.', 'Vài em còn ỷ lại vào bạn.'],
    },
    'mo rong': {
      uu: ['Tiếp thu tốt phần mở rộng.', 'Thích thú với nội dung mới.'],
      hc: ['Một số em chưa theo kịp phần mở rộng.'],
    },
  },
};
