# Mặc gì — băng gu và lịch khối chữ số

Tiếp tục từ v208, phát triển Lookbook và Đã lưu bằng hai kiểu vật thể khác nhau. Bộ 12 sticker, hình minh họa, dữ liệu người dùng, schema và các luồng xác nhận hiện có được giữ nguyên.

## Lookbook

- Băng cassette mô phỏng thân nhựa hai mặt dày 12 px, bốn mặt cạnh, cửa sổ, băng từ, ốc kim loại và hai cuộn có hai nắp cùng 20 mặt thành. Chuyển gu quay cuộn ngắn 420 ms rồi dừng, không có phát nhạc hoặc chuyển động vô hạn.
- Bộ chọn phong cách và hai nút chuyển nối với bộ lọc đang dùng. Số bộ theo gu tính trên danh sách khớp tìm kiếm, dịp và ghim trước lọc phong cách; mũi tên bỏ qua gu không có kết quả. Đổi gu giữ nguyên tìm kiếm, dịp và ghim; chọn gu có số 0 qua bộ chọn vẫn dùng trạng thái trống hiện có.
- Có gợi ý ngắn cho tám lựa chọn phong cách và nút xem nhanh một bộ thuộc đúng gu, đúng bộ lọc. Nút mở chi tiết bằng luồng hiện có, chưa áp dụng outfit.
- Sáu màu vỏ: lilac, mint, coral, xanh trời, vàng bơ và cobalt. Màu vỏ chỉ là trạng thái giao diện của phiên; không ghi thay đổi vào bản phối hay tủ đồ. Bộ chọn vật liệu ở các thành phần cũ vẫn mặc định bốn màu.

## Đã lưu

- Lịch khối có hai khối resin dày 38 px với sáu mặt, chữ số ngày, đế gỗ dày 14 px có vân và bảng tên kim loại. Khối nghiêng quanh cạnh dưới phía sau rồi trở về; các góc không xuyên vào đế.
- Ngày và thứ lấy từ ngày đã ghi trong các bản phối khớp bộ lọc, không dự đoán hôm nay, không tự lên kế hoạch. Cùng một ngày giữ tất cả bản phối, kể cả khi trùng tên. Chọn ngày hoặc dùng mũi tên giữ ID ngày, an toàn khi sắp xếp, đổi ngày hoặc xóa bản ghi.
- Mỗi bộ trong ngày có Mở bộ và Đổi ngày. Mở bộ giữ luồng xác nhận thay bản đang phối. Đổi ngày mở biểu mẫu hiện có.
- Các bộ chưa có ngày có bộ chọn riêng. Chọn ngày cho bộ này mở biểu mẫu; nếu đang xem một ngày thì chỉ điền sẵn ngày đó. `originalDay` giữ ngày gốc của board để kiểm tra thay đổi đồng thời khi lưu. Không có ghi kế hoạch tự động, sự kiện hoặc thông báo.
- Trạng thái chưa có ngày dùng hai dấu trống thay chữ số; không dựng một ngày giả. Danh sách sau lọc rỗng không hiện lịch; vẫn có trạng thái trống của album. Một ngày vô hiệu hóa hai mũi tên.
- Cả hai vật thể dùng màu của giao diện cho nội dung, màu vật liệu riêng cho thân, nút tối thiểu 44 px, bố cục hẹp, Giảm chuyển động của app và thiết bị. State được cách ly bằng khóa owner.

## Kiểm tra

- 75/75 kiểm tra Mặc gì đạt; TypeScript và diff đạt. Bản dựng được chạy trước xuất bản.
- Kiểm tra bộ lọc bằng ID, số bộ không đếm trùng, bỏ gu rỗng, preview đúng bộ và không thay đổi đầu vào.
- Kiểm tra ngày hợp lệ/nhuận, nhiều bộ cùng ngày, thứ giữ nguyên tại UTC+14 và UTC−11, con trỏ còn đúng sau đổi/xóa ngày.
- Kiểm tra hình học cuộn có thể tích, nằm trước thân; các góc khối số nằm trên mặt đế và trên vùng đỡ trong toàn bộ góc chuyển động.
- 144 tổ hợp render mới: hai vật thể, bộ lọc/ngày/rỗng, sáu màu, Sáng/Tối và bật/tắt chuyển động. Callback mở outfit, mở board, đổi ngày và điền sẵn ngày gửi đúng ID; chọn chưa ghi dữ liệu.
- Đối chiếu sticker với v208. Không thêm phụ thuộc hoặc tài nguyên ảnh.

Kiểm tra render là HTML/callback và hình học, chưa xác nhận bố cục qua trình duyệt. Chưa kiểm tra trực tiếp trên Safari/iPhone vì không có công cụ control-browser.
