# Giặt đồ — cân chỉnh bìa và thẻ lưu ý, 01/11/2026

- Chữ bìa tăng 26,4 → 28,8 px; cân lại khoảng cách dưới tiêu đề.
- Minh họa tăng 12% bằng scale, giữ nguyên kích thước bố cục thẻ.
- Đối chiếu bản production v495 với bản xem trước ở khung 430 px: cả hai thẻ bìa đều 374 × 186 CSS px; offsetWidth/offsetHeight cũng bằng 374 × 186.
- Khung minh họa và ba ô số trong 02 / Gợi ý chăm đồ đều transform: none; hai thẻ lưu ý căn thẳng.
- Nên nhớ dùng nền sage #E8F1ED, chữ #31584D. Khoan vội dùng nền be #F4EADB, chữ #725633. Có biến thể tối riêng, đã xem và đối chiếu màu trong trình duyệt.
- Giữ bốn ảnh nhóm đồ và nội dung luôn hiển thị.

Kiểm tra CSS scoped và biên dịch Safari 16 đạt. Build production hoàn tất: nội dung, TypeScript, Vinext, Worker artifact. Không tràn ngang trong phần được chỉnh ở cả sáng/tối khi kiểm tra. Chưa kiểm tra trên điện thoại vật lý.

Ảnh kiểm tra đã lưu cùng mã nguồn: laundry-guide-tuned-1793547117025.jpg
