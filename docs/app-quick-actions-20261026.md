# Tác vụ nhanh khi nhấn giữ biểu tượng — 26/10/2026

Panel dùng danh mục riêng cho toàn bộ 27 ứng dụng. Bỏ hai mục Thêm/Bỏ khỏi Bộ nhanh và Mở mini app khỏi panel. Bộ nhanh vẫn được quản lý trong Cài đặt và hoạt động. Mỗi trang có 2–3 tác vụ thật cùng một lối tìm nội dung liên quan. Ví dụ:

- Sự Cố: tìm tình huống trong trang, phiếu đang xử lý, danh bạ trợ giúp.
- Giặt đồ: chọn cách giặt, đong nước giặt, phơi và làm khô.
- Mặc gì: phối đồ, chuẩn bị trang phục, bản phối đã lưu.
- Ví: ngân sách, thu chi/khoản cần trả, chia hoá đơn.
- Ăn uống: công thức, đồ đang có, lên bữa ăn.
- Giấy tờ: tủ giấy tờ, chuẩn bị hồ sơ, mẫu điền/bản nháp.
- Ghi nhanh, Lịch, Nhật ký, Cần mua: mở biểu mẫu gốc chưa lưu hoặc đúng bộ lọc.

Các lối tắt chỉ điều hướng/mở bản nháp, không tự lưu, tạo dữ liệu, bật Focus hay hẹn giờ giặt. Launch có nonce và owner, dùng cơ chế điều hướng/kiểm tra rời trang hiện có. Biểu mẫu được tiêu thụ một lần, chờ nguồn sẵn sàng. Tìm nội dung liên quan có ID riêng `related-search`, tránh trùng với tác vụ tìm tình huống của Sự Cố.

LauncherIconButton phân biệt chạm và giữ 520 ms. Giữ hoặc context menu chiếm quyền nhả tay và chặn mọi compatibility click cho đến một lần nhấn mới. Hủy giữ khi kéo quá 10 px, pointer cancel, mất capture, rời biểu tượng, mất focus hoặc chạm nhiều ngón. Context menu đến sau timer chỉ mở một lần. Hỗ trợ Shift+F10 và phím Context Menu.

Panel portal nằm ngoài account-underlay. Ghi nhận lần nhấn mới bắt đầu bên trong panel; chỉ lần nhấn/nhả hợp lệ mới kích hoạt nút hoặc nền để đóng. Bỏ các click do nhả tay của lần giữ mở panel, kể cả khi bị đổi đích sang nút/nền. Quyết định click được dùng ở cả capture và handler nút để không dựa vào thứ tự listener. Keyboard click dùng nút đang focus. Khóa tương tác dưới panel, giữ focus trong panel, khôi phục focus với preventScroll; Escape và Back đóng panel trước trang bên dưới. HomePages hủy gesture đang giữ khi panel xuất hiện. Khôi phục đúng inert trước đó khi quay về App Library.

Thiết kế giữ phong cách kính mờ và icon của trang; tăng chữ tiêu đề 17 px, nhãn tác vụ 14 px và mô tả 11 px. Panel giới hạn chiều cao, cuộn nội dung khi cần, tương thích sáng/tối và reduced motion.

Kiểm tra: TypeScript và build đạt; 32 kiểm tra Node về danh mục, view hiện hành, React nhấn giữ/context menu/click sau khi nhả, chạm mới, kéo cuộn, đa chạm, blur, focus/inert, Escape, Back, điều hướng và layout ứng dụng đạt. Kiểm tra mobile 320 px sáng và 390 px tối: tài liệu bằng viewport, không tràn ngang; panel có nội dung riêng theo trang. Đã thử giữ 850 ms và nhả tay, panel còn mở, không chuyển trang. Đong nước giặt mở đúng panel, hẹn giờ vẫn dừng; Chuẩn bị trang phục mở đúng view; Tìm tình huống mở đúng Tìm trong Sự Cố; ghi chú trắng có số lượng vẫn 0; lời nhắc và món cần mua mở bản nháp trống, nút lưu chưa được bật. Không thay dữ liệu tài khoản thật trong QA.
