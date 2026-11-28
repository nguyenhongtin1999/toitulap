# Quản trị cẩm nang và kênh đọc bản cài

- Soạn 90 cẩm nang có sẵn trong Khám phá, Nhà ở, Mặc gì, Ăn uống. Bài mới được tạo trong bốn khu vực này dưới dạng nháp riêng tư.
- Biên tập văn bản có cấu trúc, các bước, checklist, ảnh, lưu ý, nguồn và ngày rà soát. Thứ tự từng dòng có thể đổi. Giữ nguyên định danh gốc và nháp đã lưu.
- Xuất bản tạo phiên bản mới; ẩn bỏ khỏi danh sách nhưng giữ liên kết mở bài; thu hồi bỏ thân bài và ảnh khỏi kênh đọc hiện tại; khôi phục tạo revision mới và giữ nháp.
- Người quản trị cần kiểm tra nội dung, xác nhận ngày rà soát và dùng mã xác thực. Mọi thao tác đổi bản hiện hành kiểm tra revision để tránh ghi đè.
- Web và bản cài có hai bước riêng: xuất bản web, sau đó gửi đúng phiên bản đến bản cài. Thẻ Máy không vắt tiếp tục dùng v1; v2 hỗ trợ các thẻ ứng dụng, gợi ý và cẩm nang.
- Khi bản cài chưa có mạng, vẫn đọc bản hợp lệ gần nhất. Thu hồi áp dụng khi đồng bộ lại. Không thể xoá tệp đã tải ra ngoài ứng dụng.
- Môi trường có thể build giao diện và đồng bộ Capacitor. APK cần SDK Platform 36 và JDK 21, kiểm tra bằng npm run android:check trong mobile. Bản APK cũ không đọc v2.

Không tự xuất bản bài hay đưa dữ liệu kiểm thử lên kho đang chạy. Nội dung đầy đủ của các mini app ngoài phạm vi trên chưa được đưa vào trình soạn này.

Giới hạn: mỗi bài tối đa 16 KB văn bản có cấu trúc, ảnh raster tối đa 256 KB, 100 bài mới mỗi khu vực. Cấu hình quyền truy cập và khoá runtime hiện có được giữ nguyên.
