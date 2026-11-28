# Quản trị gợi ý nhanh: Giặt đồ

Mở /quan-tri/noi-dung bằng tài khoản ChatGPT của chủ Site. Lần đầu, liên kết ứng dụng xác thực bằng mã QR hoặc khóa hiển thị một lần, rồi xác nhận bằng mã 6 số. Mỗi lần xuất bản/khôi phục cần mã mới. Nếu đổi điện thoại, chuyển tài khoản trong ứng dụng xác thực trước khi bỏ điện thoại cũ. Việc đặt lại liên kết cần người vận hành xác minh chủ tài khoản và thực hiện riêng; không có nút bỏ xác thực.

1. Trong **Chọn thẻ để biên tập**, chọn “Máy không vắt”, “Đong nước giặt”, “Cần mặc gấp” hoặc “Khăn giấy bám”. Bạn có thể chỉnh tiêu đề, mô tả tìm kiếm, tối đa 6 cụm từ, vị trí hoặc ảnh. Khi chuyển thẻ, chọn **Lưu nháp và chuyển** để giữ phần đang soạn.
2. Dùng **Đang chỉnh / Bản web** trong khung điện thoại và mở **So sánh với bản web** để xem các trường đã đổi. Chọn **Lưu nháp**. Lưu nháp và tải ảnh không thay đổi nội dung người dùng đang thấy.
3. Chọn **Xuất bản trên web**, kiểm tra các mục thay đổi và xác nhận bằng mã từ ứng dụng xác thực.
4. Mở Giặt đồ trên web, chạm ô tìm kiếm và thử thẻ theo từ khóa mới và cũ. Nếu nhiều thẻ có cùng vị trí mong muốn, thứ tự có sẵn dùng để phân giải; khung xem trước hiển thị vị trí thực tế. Mỗi thẻ tiếp tục mở công cụ hoặc hướng dẫn đã có.
5. Để hoàn tác, chọn **Khôi phục** ở phiên bản cần dùng. Thao tác tạo một phiên bản xuất bản mới, giữ lịch sử và bản nháp.

Phạm vi: biên tập phần trình bày và tìm kiếm của bốn thẻ trong danh mục. Luồng hướng dẫn, nội dung an toàn, quyền truy cập và dữ liệu cá nhân do mã ứng dụng quản lý. Ba thẻ mới chỉ xuất bản trên web; Content OS minh họa không phải nguồn xuất bản.

## Vận hành

- D1 lưu nháp và lịch sử theo từng thẻ; cả bốn dùng chung liên kết xác thực của quản trị viên. Ảnh được phân vùng theo thẻ trong R2. API đọc không trả bản nháp, lịch sử quản trị hay thông tin chủ ứng dụng.
- Hai biến máy chủ TTL_CONTENT_EDITOR_EMAIL và TTL_CONTENT_MFA_KEY không được đưa vào mã nguồn hoặc bản cài. Phân quyền đọc danh tính do Site xác nhận. Khóa mã hóa 32 byte cần được giữ ổn định để chủ Site tiếp tục dùng ứng dụng xác thực đã liên kết.
- Máy khách giữ bản nội dung gần nhất hợp lệ, với bản đóng sẵn khi mở lần đầu hoặc chưa có mạng. Ảnh dùng bộ nhớ đệm của trình duyệt khi khả dụng; nếu chưa lấy được ảnh thì có biểu tượng mặc định.
- Không tự đổi chế độ chia sẻ Site. Bản Android và bản iOS tương lai cần một origin HTTPS đọc nội dung có thể truy cập theo chính sách phát hành. API đã tách GET nội dung khỏi API quản trị; chỉ khai báo origin trong bản dựng native khi có endpoint phù hợp. Trình đọc không gửi danh tính, lịch sử tìm kiếm, token Site, hay dữ liệu cá nhân tới nguồn nội dung.

## Gửi đến bản cài

- Với “Máy không vắt”, **Theo dõi xuất bản** phân biệt nội dung đang soạn, phiên bản web và phiên bản kho bản cài đang trả. **Kiểm tra lại** đọc kho riêng mà không sửa hoặc xuất bản nội dung. Kho trả phiên bản không có nghĩa mọi thiết bị đã tải bản đó.
- Xuất bản hoặc khôi phục trên web không tự gửi dữ liệu sang bản cài. Nút **Gửi đến bản cài** yêu cầu một mã xác thực mới rồi gửi đúng bản đang hiển thị, gồm thẻ và ảnh nếu có. Để hoàn tác trên bản cài, khôi phục trên web rồi gửi phiên bản khôi phục.
- Kho bản cài chỉ giữ phiên bản đã gửi gần nhất và ảnh của phiên bản đó. Bản nháp, lịch sử, danh tính, mã xác thực, và dữ liệu cá nhân không được gửi. Kết nối giữa hai máy chủ cần khóa riêng chỉ dùng để ghi kho đọc. Giữ trống hai biến TTL_NATIVE_EDITORIAL_ORIGIN và TTL_NATIVE_EDITORIAL_WRITE_KEY ở trang quản trị cho đến khi chủ ứng dụng chấp thuận mở kênh.
- Bản Android Studio 522 có nút **Đồng bộ** dưới cùng để kiểm tra kênh đọc. Khi kho chưa mở hoặc mất kết nối, ứng dụng vẫn mở được thẻ đã lưu gần nhất hoặc thẻ đóng sẵn.
