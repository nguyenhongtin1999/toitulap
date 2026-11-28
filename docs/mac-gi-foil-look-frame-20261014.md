# Mặc gì — vé foil mở nhanh và khung outfit hai mặt

Tiếp tục từ v209. Bổ sung đường vào các tính năng ngay gần đầu trang và làm chi tiết outfit có tương tác chọn món hữu ích. Giữ 12 sticker, mọi quy tắc CSS sticker cũ, ảnh, schema và dữ liệu hiện có.

## Góc thử gu

- Đặt dưới tiêu đề Gu hôm nay, trước dải phong cách. Bốn vé foil: Băng gu, Chơi màu, Mặc lại và Lịch mặc. Nền xanh/hồng/mint/vàng bơ, ánh phản chiếu theo thao tác trên bề mặt kim loại, đường xé và cuống vé; kiểu này khác hình sticker.
- Băng gu mở Lookbook, Chơi màu mở Tông màu, Mặc lại mở đúng chi tiết hiện có. Lịch mặc chọn tab Bản phối và bỏ bộ lọc album để không mở vào danh sách ghim hoặc kết quả rỗng do lọc.
- Số outfit, bảng màu và bản phối lấy từ dữ liệu thực. Chưa có bộ lưu thì vé nói rõ cần lưu một bộ để chọn ngày; không dựng một lịch hoặc số liệu giả.
- Dải ngang dùng cuộn native, nút có tên truy cập và viền focus tối trên nền sáng. Bề mặt dùng hệ lò xo giới hạn hiện có, có Giảm chuyển động.

## Chi tiết outfit

- Giữ tiêu đề, ghi chú, màu và các thao tác ghim/phối/tủ đồ/tips. Đưa nhận diện outfit trước khung mới.
- Khung kim loại có hai mặt dày 10 px, cạnh bên, trục dưới và đế dày 12 px. Mặt trước là ảnh bộ nguyên bản, mặt sau là món đang chọn cùng tên và màu; sáu màu viền hiện có. Lật ngang trong 420 ms và hỗ trợ Giảm chuyển động. Hình là minh họa, không phải thử đồ trên người.
- Bộ chọn chỉ dùng các món thực sự mặc theo catalog; không hiển thị phần dưới ẩn bởi váy liền hoặc lựa chọn không thêm. Chọn món đưa khung sang mặt sau. Con trỏ theo ID và có fallback khi món không còn.
- Giữ món & tự phối gọi luồng giữ món hiện có, giữ nguyên khóa/váy liền/chỉ đồ sẵn sàng/xử lý lỗi. Không tự ghi sở hữu. Đang bật chỉ đồ sẵn sàng thì món đang giặt/chưa ghi bị chặn.
- Món đang giặt mở Chăm đồ đúng ID; món chưa ghi mở đúng nhóm trong Tủ đồ. Lỗi giữ món hiện tại khung, không mất thay đổi cũ.
- State của khung được cách ly bằng owner và ID outfit; đường trở về và xác nhận thay bản phối giữ nguyên.

## Kiểm tra

- Kiểm tra ID và trạng thái, váy liền, món không còn, bộ rỗng và không thay đổi đầu vào.
- Kiểm tra hình học 0–180°: khung quay vẫn nằm trên đế, trục chạm đúng đáy khung và mặt đế. Mặt ẩn dùng `inert`/`aria-hidden` của khối sáu mặt hiện có.
- 144 tổ hợp render mới: hai mặt, sáu màu, Sáng/Tối, bật/tắt chuyển động và ba trạng thái đồ. Callback giữ/chăm/mở tủ theo ID; lỗi giữ được chuyển về UI; bốn vé gửi đúng đích.
- 79/79 kiểm tra Mặc gì, TypeScript, diff và đối chiếu bộ sticker đạt. Bản dựng được chạy trước xuất bản. Không thêm phụ thuộc hoặc ảnh.

Kiểm tra render là HTML/callback/hình học. Chưa xác nhận trực tiếp bố cục và hiệu ứng trên Safari/iPhone vì không có công cụ control-browser.
