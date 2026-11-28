# Sự Cố — v249 với Glassmorphism và Aurora

Đã triển khai lại bản lưu v249, sau đó khôi phục cây source về đúng `9e6cca4b20a6316bae79321978ebfcde61bb6b1a` trước khi thiết kế. Lịch sử vẫn nối tiếp source đã lưu; không viết lại lịch sử phiên bản. Thiết kế mới bao gồm trang danh mục Sự Cố và đủ 12 trang chi tiết.

## Thiết kế

- Nền Aurora tĩnh gồm tím, xanh lam, cyan và một lớp hồng nhạt. Giao diện Tối có nền xanh đêm và các vùng sáng tiết chế; giao diện Sáng dùng nền lạnh nhạt. Không có hiệu ứng tự chạy.
- Thẻ dùng mặt kính bán trong suốt, viền sáng 1px, bóng mềm và blur/saturate. Có mặt thẻ gần đặc khi blur không được hỗ trợ hoặc trình duyệt báo giảm độ trong suốt.
- Khối an toàn ở đầu trang có minh hoạ khiên kính SVG, cảnh báo màu hồng đỏ và nút danh bạ rõ ràng. SVG là thành phần vector viết trong mã, không thay cho nội dung hướng dẫn.
- Giữ danh mục hai cột; thay biểu tượng lớn đơn thuần bằng đủ 12 minh hoạ có sẵn, đặt trên đế kính nhỏ với màu ánh sáng theo nhóm. Tiêu đề và câu nên làm trước đọc trực tiếp, không cắt dòng ẩn nội dung. Ảnh có kích thước dự trữ và lazy loading.
- Bộ lọc có trạng thái chọn rõ, vùng chạm tối thiểu 44px và cuộn ngang. Các vùng theo dõi/phiếu dùng cùng chất liệu kính.
- Trang chi tiết dùng đúng component và CSS nền của v249. Lớp Aurora thêm bìa kính, tiêu đề toàn chiều ngang, khung kính sau ảnh, tab ghim, dải chuyển phần và timeline số trên một mặt kính. Các form, nút, theo dõi và trợ giúp dùng chung ngôn ngữ hiển thị.

## Phạm vi kỹ thuật

Thiết kế nằm trong `app/incident-aurora.css`, chỉ áp dụng dưới `.mini-app-screen.app-incident`. `components/incident-catalog-page.tsx` tách phần trình bày danh mục; state, bộ lọc, điều hướng, danh bạ, Spotlight và callback mở/tạo phiếu tiếp tục do `app/page.tsx` quản lý như v249. `app/layout.tsx` chỉ thêm import CSS mới.

`components/incident-detail-page.tsx` và `app/incident-detail.css` khớp byte v249. Các trang khác, danh mục nội dung, schema/key phiếu, lưu trữ, điều hướng và 12 tệp minh hoạ giữ nguyên. Tải TXT, ghi chú, mốc kiểm tra lại, đánh dấu bước và tự ghi nhận an toàn vẫn là chức năng hiện có. Không thêm chức năng tự xử lý hay tự xác minh an toàn.

## Xác minh trước build

- TypeScript qua `tsc --noEmit`.
- 43 bài kiểm tra mục tiêu qua. Gồm 24 trạng thái SSR/controller danh mục và 132 callback, cộng 120 trạng thái chi tiết và 240 callback trên 12 tình huống/hai giao diện màu.
- Xác minh bộ lọc, ánh xạ ảnh, câu hướng dẫn đầu tiên, mở danh bạ/Spotlight, theo dõi và điều hướng phiếu; giữ trạng thái an toàn tách biệt với số bước đã đánh dấu.
- CSS parse thành công: 112 rule trong phạm vi Sự Cố. Các mẫu màu chữ/nút mới kiểm tra có tương phản thấp nhất 5.31:1; đây không phải đánh giá toàn bộ giao diện WCAG.
- Đối chiếu byte với v249 cho component/CSS chi tiết, nội dung, schema, điều hướng, xuất TXT và 12 ảnh. Đối chiếu toàn bộ `app/page.tsx` ngoài phần tích hợp danh mục và import: không đổi. CSS và nội dung các trang Ăn mặc, Ví, Tâm trạng, Thú cưng không đổi.
- Điều kiện phát hành: build sạch, Worker/manifest hợp lệ, gzip đọc trọn, đủ 12 ảnh gốc, CSS và component Aurora trong gói; không lẫn tài nguyên thiết kế đã bỏ.

Không có browser-control được hỗ trợ trong phiên. Bố cục, blur trên thiết bị, cuộn, focus và bàn phím chưa được kiểm tra trực tiếp trong trình duyệt thật; kiểm tra SSR/controller không thay cho bước đó.
