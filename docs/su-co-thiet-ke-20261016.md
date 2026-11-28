# Sự cố — đồng bộ giao diện trang chi tiết với trang chính

Nền v248, source `50fd59622edaa33c74fc298944c144b2807dc2c8`. Giữ Site và audience hiện có.

- Bỏ nút “Tất cả sự cố” ở đầu nội dung trang chi tiết. Cơ chế điều hướng qua header ứng dụng vẫn xử lý lịch sử và khôi phục danh sách.
- Dùng các biến giao diện chung của trang chính: nền kính, viền sáng, bóng mềm, màu chữ và màu xanh chủ đạo; áp dụng Sáng/Tối chung. Bìa có sắc nhấn theo từng tình huống và ảnh minh hoạ thay cho thẻ icon đơn lẻ.
- Bộ ảnh 3D nền trong suốt được tích hợp từ `public/incident-art/<id>-v1.webp`, mỗi trang tải một ảnh của chính tình huống đó. Kích thước vùng ảnh được dành sẵn, ảnh dùng contain để không cắt nội dung, không có hoạt ảnh chạy tự động.
- Các nút nhảy nhanh đặt gọn trước nội dung. Khối việc ưu tiên dùng sắc cảnh báo, ba bước nằm trong một bề mặt kính với dấu nối và nhãn số màu nhẹ. Phần cần tránh, theo dõi và trợ giúp dùng bố cục khác nhau để đọc nhanh.
- Phiếu theo dõi dùng cùng hệ giao diện. Nội dung hướng dẫn, dữ liệu, đánh dấu, tự xác nhận an toàn, tải TXT và danh bạ không đổi logic.

## Kiểm tra

- TypeScript đã qua; 42 tests mục tiêu đã qua cho nội dung UI, điều hướng và ranh giới hành động.
- Kiểm tra SSR/controller: 120 trạng thái và 240 callback trên 12 sự cố và hai giao diện màu. Xác nhận không còn nút “Tất cả sự cố”, mỗi trang tham chiếu đúng ảnh và nội dung hướng dẫn/phiếu đầy đủ.
- CSS: 119 rules trong phạm vi trang chi tiết. Tính trên các nền kính/điểm nhấn sáng tối chính, độ tương phản chữ thấp nhất theo mô hình phối màu thận trọng là 4,86:1.
- Đã xem trực tiếp 12/12 ảnh; mỗi ảnh WebP lossless RGBA 1254×1254, có alpha 0–255. Tổng dung lượng 7.733.906 byte; mỗi trang chỉ tham chiếu ảnh của chính tình huống đó. Bộ minh hoạ cùng prompt và phương thức tạo được ghi trong `incident-illustration-prompts-20261016.md`.
- Điều kiện phát hành: build thành công, manifest và Worker hợp lệ, gói gzip đọc trọn vẹn và có đủ 12 ảnh minh hoạ.
- Phiên không có browser-control được hỗ trợ; chưa xác minh trực tiếp bố cục, cuộn sticky, focus hay bàn phím ảo trên trình duyệt thật.
