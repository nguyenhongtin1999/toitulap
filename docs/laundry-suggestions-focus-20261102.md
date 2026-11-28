# Giặt đồ — gợi ý tìm kiếm theo tương tác

Ngày kiểm tra: 02/11/2026. Nền: v498, 98dec3913a8d2e4ac2327373e32e086e6ffd6aac.

## Hành vi

- Mới vào trang: không hiện gợi ý. Chạm hoặc dùng bàn phím đưa focus vào ô tìm kiếm mới mở gợi ý khi chưa có kết quả.
- Chạm ra ngoài hoặc chuyển focus ra ngoài khu vực tìm kiếm sẽ đóng gợi ý. Chuyển nhóm hoặc thao tác bên trong không đóng sớm; cách xử lý không phụ thuộc việc nút có nhận focus trên iOS hay không.
- Chọn một gợi ý: điền từ khoá, đóng gợi ý và bỏ focus ô nhập. Kết quả giữ nguyên cách mở hướng dẫn và các bước kiểm tra nhãn/an toàn.
- Enter đóng gợi ý. Nút xoá đưa người dùng trở lại ô nhập và mở lại gợi ý; Escape xoá từ khoá, hoặc đóng dải nếu ô trống.

## Nội dung

24 thẻ duy nhất, gồm tám lựa chọn Hay gặp. Các thẻ còn lại được tổ chức theo Vết bẩn (8), Theo món (7), Máy & giặt (9); Hay gặp lấy tám lựa chọn từ ba nhóm này, không tạo nội dung trùng.

Thêm đồ lâu khô, dầu mỡ, cà phê/trà sữa, cổ áo bám bẩn, cặn trên đồ, xơ/xù lông, khăn tắm, chăn ga/vỏ gối, đồ tập, áo in/đồng phục, đồ lót/ren, đồ len, vệ sinh máy, giặt chung, gửi giặt tiệm và phiếu nhận đồ. Mỗi thẻ dẫn tới nội dung đã có; không tự tạo hướng dẫn chăm đồ mới.

## Xác minh

- 16/16 bài qua: `node --test tests/laundry-situations.test.mjs tests/laundry-extra-ui.test.mjs tests/laundry-ui.test.mjs`.
- Kiểm tra cả 24 truy vấn có kết quả đầu tiên đúng đích, không có ID trùng; các nhóm có đúng số thẻ.
- Controller kiểm tra ẩn ban đầu, mở khi focus, đổi nhóm, chọn thẻ, xoá, Enter và trạng thái không có kết quả. Các luồng giặt hiện hữu vẫn qua kiểm tra; CSS biên dịch cho Safari 16.
- Trình duyệt, khung mobile 430px: trước focus = 0 dải; sau chạm input = 1; chạm tiêu đề ngoài vùng = 0; chọn Dính dầu mỡ = 0 và có đúng thẻ Dầu ăn, mỡ thức ăn.
- Đã xem sáng/tối, chuyển nhóm, kiểm tra chữ nhập 16px và không tràn ngang. Bảy thẻ Theo món có scrollWidth bằng clientWidth, chữ không tràn thẻ.
- Ảnh minh chứng: `laundry-suggestions-open-20261102.jpg` và `laundry-suggestions-dark-20261102.jpg`.

Chưa thử trên iPhone vật lý. Build sản xuất được xác minh riêng khi đóng gói.
