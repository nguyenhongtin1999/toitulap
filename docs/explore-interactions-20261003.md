# Khám phá — hoàn thiện thao tác, 03/10/2026

## Các lỗi đã khắc phục

- Yêu cầu bảng tin luôn có giới hạn 12 giây, kể cả khi trang truyền tín hiệu hủy riêng. Rời trang vẫn hủy yêu cầu ngay; mất mạng và phản hồi không đọc được có thông báo tiếng Việt để thử lại.
- Bản nháp bài viết và từng cuộc trò chuyện được giữ trong bộ nhớ của phiên ứng dụng khi mở công cụ khác rồi quay lại. Nội dung chưa đăng không được lưu lên máy chủ. Đóng hoặc tải lại ứng dụng sẽ kết thúc bản nháp của phiên này.
- Thao tác ghi chỉ có một yêu cầu đang xử lý trong cùng phiên, kể cả khi đóng panel hoặc mở lại trang. Tài khoản mới có vùng bản nháp riêng.
- Phản hồi đăng thành công chỉ xóa đúng phần đã gửi nếu người dùng chưa sửa tiếp nội dung, chủ đề hoặc phạm vi chia sẻ. Bản nháp bình luận của cuộc trò chuyện khác được giữ nguyên.
- Phản hồi tải thêm và tải bình luận cũ không thay thế nội dung hoặc báo lỗi vào bộ lọc/cuộc trò chuyện vừa mở. Việc đăng bình luận thành công được phân biệt với lỗi tải lại danh sách.
- Nút viết bài/kết nối chờ thông tin hồ sơ cộng đồng trước khi chọn panel phù hợp.

## Kiểm tra

- 382 ca kiểm tra tự động đạt, gồm 10 ca mới cho giới hạn kết nối, hủy yêu cầu, bản nháp, phản hồi trễ và gửi lặp.
- TypeScript không có lỗi.
- Kiểm tra giao diện trên bản xem thử: chuyển sang Khám phá, tải bảng tin Cộng đồng, mở Soạn đồ nhanh rồi trở lại và mở lại Khám phá. Không có lỗi ứng dụng trong nhật ký trình duyệt.
- Ảnh kiểm tra: `explore-interactions-20261003.jpg`.

Giao diện trang Khám phá, các nội dung cộng đồng/video/podcast/mini game và các trang còn lại được giữ theo phiên bản đã xuất bản trước đó.
