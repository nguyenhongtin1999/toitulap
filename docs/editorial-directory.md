# Biên tập Thư viện ứng dụng và Cẩm nang

Mở **Cài đặt và hoạt động → Quản trị nội dung** với tài khoản quản trị. Chọn **Loại nội dung**, sau đó xem hoặc chọn **Nơi hiển thị**.

| Loại nội dung → Nơi hiển thị | Phạm vi | Phần được chỉnh |
| --- | --- | --- |
| Thư viện ứng dụng → Thư viện ứng dụng | 27 mini app, theo 8 nhóm sẵn có | Tên hiển thị, mô tả kết quả tìm kiếm, từ khóa bổ sung và vị trí trong nhóm |
| Thẻ gợi ý → Giặt đồ | 4 thẻ gợi ý nhanh | Xem [hướng dẫn Giặt đồ](editorial-pilot.md) |
| Cẩm nang → Khám phá / Nhà ở / Mặc gì / Ăn uống | 25 / 24 / 20 / 21 cẩm nang | Tiêu đề, mô tả, từ khóa bổ sung, vị trí trong nhóm và ảnh minh họa |

Hàng chọn loại nội dung gồm ba nhóm cùng cấp. Các trang ứng dụng xuất hiện ở **Nơi hiển thị** theo nội dung hiện có. Khi chỉ có một nơi, trường này hiển thị cố định; với cẩm nang, có thể chọn giữa bốn nơi và hệ thống nhớ lựa chọn khi đổi loại nội dung.

Chọn khu vực, lọc theo nhóm hoặc tìm tên gốc, rồi mở một thẻ. Dùng **Đang chỉnh / Bản web** để xem trước, **Lưu nháp** để lưu riêng và **Xuất bản trên web** khi đã rà xong. Nếu chuyển thẻ khi đang soạn, chọn **Lưu nháp và chuyển**. Lịch sử và khôi phục được quản lý theo từng thẻ; khôi phục tạo một phiên bản mới. Xuất bản và khôi phục cần mã xác thực.

Danh mục hiển thị trạng thái theo từng khu vực; có thể kết hợp trạng thái với nhóm và tìm kiếm. Số trên mỗi bộ lọc tính theo nhóm và từ khóa đang chọn:

| Trạng thái | Ý nghĩa |
| --- | --- |
| Nội dung gốc | Chưa có nháp hay phiên bản đã xuất bản |
| Nháp đã lưu | Có nháp, chưa xuất bản lần nào |
| Nháp có thay đổi | Có phiên bản trên web và nháp khác phiên bản đó |
| Đã xuất bản | Đã có phiên bản trên web, không có thay đổi trong nháp đã lưu |

Tìm kiếm hỗ trợ tên gốc, tên nháp và tên trên web. Trạng thái chỉ tính bản đã lưu; phần đang nhập được bảo vệ riêng khi chuyển thẻ. Danh mục tự làm mới sau lưu nháp, xuất bản, khôi phục và khi quay lại tab; nút **Làm mới** kiểm tra lại thủ công. Khi lỗi tải, các thẻ gốc vẫn mở được và không bị gán nhầm là chưa chỉnh. Dữ liệu trạng thái chỉ người quản trị được đọc, không lưu vào trình duyệt hay gửi sang kho bản cài.

Biểu tượng, đích mở và tác vụ nhấn giữ của mini app dùng theo danh mục gốc. Các bước, nguồn, lưu ý, mã và đích mở của cẩm nang không sửa qua trang này. Các thay đổi ở hai danh mục mới áp dụng trên web; kênh riêng của bản cài v522 tiếp tục chỉ đọc “Máy không vắt”.

Các nhóm hiện có không đổi. Nếu nhiều thẻ chọn cùng một vị trí, hệ thống ưu tiên thứ tự gốc giữa các thẻ cùng vị trí và lấp các vị trí còn lại theo thứ tự. Các từ khóa gốc vẫn tìm được. Khi web mất kết nối, thư viện dùng bản đọc hợp lệ gần nhất trên trình duyệt, hoặc nội dung có sẵn.

Sau khi thay đổi danh mục gốc trong mã nguồn, chạy `node scripts/generate-editorial-directory.mjs` để cập nhật danh mục quản trị. Bước build kiểm tra hai danh mục còn khớp với nhau.

Nếu phiên quản trị hết hạn hoặc không còn quyền, trang ẩn phần biên tập và yêu cầu đăng nhập lại. Lỗi mạng tạm thời không xoá nội dung đang nhập.
