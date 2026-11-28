# Thú cưng — căn cước và trang cá nhân

Tiếp tục từ source v241, `30fd0f50c776a646ec83d95d3ae0786aa1dc4096`. Không đổi quyền truy cập Site hoặc danh sách ứng dụng mặc định trên trang chính.

## Trải nghiệm

- Căn cước đặt đầu trang; ảnh bên trái có đúng tỉ lệ 3×4. Khung trống là nút tải ảnh có icon và lời nhắc. Chọn ảnh, kéo hoặc chỉnh zoom/ngang/dọc rồi lưu. Ảnh được nén JPEG ngay trên thiết bị, bỏ metadata, tối đa 18.000 ký tự data URL mỗi bé.
- Tên, giới tính, sinh nhật, loài/giống, màu lông, đặc điểm nhận dạng và mã thẻ ổn định. Sửa thông tin cơ bản dùng chung với hồ sơ cũ.
- Sáu mẫu: Dâu sữa, Bơ non, Mây xanh, Tím mơ, Nắng nhỏ, Đêm sao. Mẫu chọn riêng theo từng bé. Thiết kế có dấu chân, con dấu, nền chấm và khung thẻ.
- QR thật ở góc phải, bấm để phóng to. QR ngoại tuyến chứa mã thẻ, tên, loài, giới tính, ngày sinh và trạng thái tưởng nhớ khi có. Không dẫn đến URL riêng tư. Dữ liệu là bản tại lúc tạo, không phải hồ sơ trực tuyến cập nhật.
- Hàng thao tác Chỉnh sửa / Chia sẻ / Khác. Khác có Sao chép thông tin, Tải ảnh thẻ xuống (PNG toàn thẻ), tải riêng ảnh chân dung 3×4 khi có, Tưởng nhớ, Xoá thẻ.
- Chia sẻ có bản xem trước, chủ động chọn nơi gửi bằng Web Share khi thiết bị hỗ trợ, hoặc tải ảnh PNG. Số điện thoại mặc định không được đưa vào thẻ chia sẻ/QR; người dùng có thể chọn kèm số. Thay lựa chọn sẽ vô hiệu hóa ảnh cũ ngay, đợi đúng bản mới.
- Xoá thẻ cần xác nhận, bỏ ảnh và mẫu thẻ, giữ thông tin hồ sơ cùng lịch sử và kỷ niệm; có nút Tạo lại thẻ. Xoá toàn bộ hồ sơ vẫn là thao tác riêng trong trình chỉnh sửa hồ sơ.
- Tưởng nhớ có ngày tùy chọn, lời gửi bé và có thể chuyển lại hồ sơ thường. Chế độ này thay nhịp chăm hằng ngày bằng góc tưởng nhớ; dữ liệu chăm cũ được giữ.
- Trang cá nhân có avatar, tên ở nhà, lời giới thiệu, sinh nhật, ngày về nhà, thành phố, điều bé thích/cần nhẹ nhàng, tổng kỷ niệm và câu chuyện mới nhất. Giữ nguyên các phần Sổ nhỏ / Kỷ niệm / Đi vắng / Khám phá.

## Lưu trữ và tương thích

`PetProfile.identity` là phần mở rộng tùy chọn, có schema chặt và giới hạn. Bản cũ vẫn hợp lệ; mở trang hoặc đọc giá trị mặc định không tự ghi bản lưu. Tất cả ảnh và dữ liệu mới nằm trong nhóm pets hiện có, theo lựa chọn lưu thiết bị/tài khoản và đồng ý riêng. Sao lưu/phục hồi cùng nhóm; không gửi vào ngữ cảnh Cò Vàng. Không thêm API ảnh công khai, quyền truy cập hoặc migration DB.

Các thay đổi căn cước dùng dữ liệu hiện tại của đúng pet ID, giữ dữ liệu của bé khác và các nhóm khác. Lưu thất bại giữ bản nháp. Chọn ảnh và biểu mẫu cùng dùng chặn rời trang khi chưa lưu; tác vụ ảnh bị hủy khi component hoặc tài khoản thay đổi.

## Kiểm tra

- 221/221 kiểm thử mục tiêu: căn cước, ảnh thật, giới hạn, dữ liệu cũ, trạng thái tưởng nhớ, xóa/khôi phục thẻ, QR Unicode, consent, backup, server account round-trip với ảnh, cách ly chủ sở hữu và các luồng ứng dụng liên quan.
- Harness điều khiển/SSR: 72 trạng thái dựng HTML, 54 thao tác, 14 lần ghi riêng nhóm pets; đổi sáu mẫu, sửa hồ sơ, lỗi lưu, giữ nháp, tưởng nhớ/chuyển lại, thêm kỷ niệm, xóa/tạo lại thẻ, QR, chia sẻ, tải, năm phần, xung đột và chuyển bé. Đây không phải kiểm tra trình duyệt.
- Canvas: tạo thật sáu ảnh PNG 1600×1020, hai trường hợp căn ảnh 3×4, tên/nội dung dài. Bộ giải mã độc lập jsQR đọc lại đúng từng QR xuất trên PNG. Kiểm tra hình trực tiếp bản xuất; native Canvas QA dùng DejaVu Sans thay Geist vì không hỗ trợ CSS unicode-range của bộ font chia nhỏ.
- CSS phân tích thành công: 430 rule có phạm vi Thú cưng, 24 cặp màu chữ/thẻ đạt tối thiểu 5,74:1. Giữ focus, vùng chạm, cỡ nhập liệu và giảm chuyển động.
- TypeScript đã qua. Build và xác thực gói triển khai được chạy bởi workflow đóng gói.
- Không có browser-control được hỗ trợ trong môi trường này; chưa kiểm tra giao diện trực tiếp trên trình duyệt hoặc hộp chia sẻ native trên điện thoại.
