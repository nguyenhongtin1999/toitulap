# Onboarding — thử tinh chỉnh riêng chuỗi 4

Ngày: 12/10/2026. Bản đối chiếu: v184, commit `0c4b54071dcb33d8d6e7c1297ba98913a08394e2`.

Bộ PDF thiết kế lại toàn bộ đã bị người dùng loại. Lần này không triển khai phương án đó: chỉ tinh chỉnh CSS của chuỗi “Việc & lịch” trên giao diện gốc để đối chiếu trước khi mở rộng.

## Giữ nguyên

- Hero ở trên, phần giới thiệu ở dưới; header, footer và nội dung cả 5 chuỗi.
- Hình planner gốc, Checklist và sơ đồ 2 nhánh “Việc của tôi” / “Lịch”.
- Nhịp điền checkbox 550/1150 ms, vẽ tick sau 100 ms trong 320 ms.
- Hiện đường nối 1450 ms, hai nhánh 1650/1750 ms.
- Cơ chế giữ timeline khi trở về, reduced motion, thao tác vuốt và mở công cụ thật.
- Nút trở về chỉ icon; thanh tiến trình 5 mốc màu phẳng, khoảng cách 4/3 px, không nhãn phía dưới.
- Tài nguyên gốc và các chuỗi 1, 2, 3, 5.

## Tinh chỉnh có giới hạn

- Khung minh hoạ rộng tối đa 344 px thay vì 334 px, vẫn giới hạn theo vùng nội dung.
- Chữ checklist 12 px bình thường, 11 px ở màn hẹp/thấp; tăng tương phản bằng màu nội dung chính.
- Tiêu đề preview 20/18 px; tên ứng dụng 13 px và nhãn minh hoạ 10 px.
- Cân lại hình planner, padding và chiều cao hai thẻ nhánh; tên nhánh 12/11 px và mô tả 10 px.
- Giảm độ nghiêng lớp thẻ sau từ 3° xuống 1,5°; giảm bóng phụ, giữ pastel và minh hoạ 3D.
- Màn thấp thu gọn khoảng cách, hình và padding. Giữ cơ chế cuộn nội dung dọc nếu không đủ chỗ; không đè lên footer.

## Kiểm chứng

Kiểm tra hồi quy cho DOM, điều hướng, dữ liệu minh hoạ, trạng thái trở về, reduced motion và các mốc thời gian. Kiểm tra stylesheet xác nhận các thay đổi chỉ có scope `.onboarding-slide-work`; build xác nhận đóng gói được.

Kết quả: 4 bài kiểm tra onboarding đạt; 455 rule CSS gốc còn nguyên và theo đúng thứ tự, 43 rule mới chỉ thuộc chuỗi 4; component React không đổi. Build và kiểm tra artifact đạt. Toàn bộ bài kiểm tra còn 1 lỗi ở `checklist-outcomes-ui.test.mjs` (mong đợi chuỗi “Đã lưu 1 kết quả”); đã tái hiện cùng lỗi trên worktree sạch của commit v184. Không sửa phần Checklist trong đợt tinh chỉnh giao diện này.

Không có công cụ control-browser tương thích trong môi trường hiện tại, nên không khởi chạy preview hoặc dùng một trình duyệt thay thế. Chưa xác nhận bố cục hay chuyển động trên Safari/iPhone. Đây là bản đối chiếu để người dùng xem trực tiếp, không phải kết luận rằng thiết kế đã được duyệt hoặc đã tốt hơn.
