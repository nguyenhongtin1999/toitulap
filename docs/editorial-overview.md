# Tổng quan quản trị nội dung

Trang Quản trị nội dung mở ở Tổng quan. Bảng đọc trạng thái của các mục đã có trong danh mục biên tập: bốn nhóm cẩm nang, Thư viện ứng dụng và thẻ gợi ý Giặt đồ. Tìm không dấu, lọc khu vực/trạng thái, hoặc nhấn Mở biên tập để chuyển đến đúng mục.

- **Nháp cần xử lý**: bản nháp khác bản đã đăng, bản chưa đăng hoặc nháp thẻ cũ. Bản nháp cẩm nang thiếu thân bài, nguồn hoặc ngày rà soát có dấu hiệu riêng. Danh sách không tính phần chưa bấm lưu.
- **Đang hiện trên web**: đếm bản đã xuất bản qua quản trị đang hiển thị. Nội dung gốc, đã ẩn và đã thu hồi phân biệt riêng.
- **Cần gửi bản cài**: chọn Kiểm tra kho bản cài để so sánh phiên bản. Nếu kho chưa đọc được, không suy ra số mục cần gửi là 0. Cùng số phiên bản nhưng khác nội dung được báo là lệch. Bản thu hồi chưa gửi được ưu tiên đầu danh sách.
- Bảng nhìn thấy phiên bản **trong kho đọc**, không kiểm tra thiết bị của từng người dùng. Các thao tác xuất bản/gửi vẫn thực hiện trong trình biên tập và có xác thực hai bước.

Đổi giữa Tổng quan và Biên tập giữ lại form đang mở. Nếu chọn mục khác mà có nội dung chưa lưu, hệ thống hỏi trước khi thay trình biên tập. API tổng quan chỉ đọc, dành cho chủ biên tập; không lưu vào bộ nhớ lâu dài của trình duyệt và không tự xuất bản.

Không đổi schema, quyền chia sẻ, kênh bản cài hay APK trong lần này.
