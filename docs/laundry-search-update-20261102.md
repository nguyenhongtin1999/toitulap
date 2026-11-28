# Giặt đồ — tìm kiếm và gợi ý nhanh

Ngày kiểm tra: 02/11/2026. Bản gốc: v497, commit b180f2fbd3acbf20d1e73f850875814f05fe1b98.

## Thay đổi

- Ô tìm kiếm một viền, phản hồi focus trên toàn ô; bỏ outline và giao diện tìm kiếm mặc định bên trong. Chữ nhập 16px, vùng chạm tối thiểu 44px.
- Tám thẻ gợi ý có biểu tượng, xếp hai hàng cuộn ngang: đồ có mùi, máy không vắt, cần mặc gấp, áo lem màu, khăn giấy bám, đọc nhãn, đong nước giặt và quần jean.
- Kết quả có số lượng, nhãn loại và biểu tượng; giữ giới hạn sáu kết quả ban đầu cùng nút xem tất cả. Trạng thái không có kết quả có ví dụ, gợi ý và lối trở lại công cụ.
- Nhận từ không dấu, dấu câu và cách gọi quen thuộc như “cafe”, “quần bò”; bỏ các từ đệm trong câu hỏi. Ghép theo từ để tránh “bò” khớp nhầm “bột”. Không suy diễn thêm hướng dẫn chăm đồ.
- Nút xoá nằm trong ô nhập; Escape chỉ xoá từ khoá; Enter giữ kết quả và bỏ focus để người dùng xem kết quả. Chọn kết quả tiếp tục mở công cụ hiện có và giữ các bước kiểm tra nhãn/an toàn.

## Kiểm tra

- 16/16 bài kiểm tra qua `node --test tests/laundry-situations.test.mjs tests/laundry-extra-ui.test.mjs tests/laundry-ui.test.mjs`.
- Bao gồm ánh xạ cả tám gợi ý; tìm không dấu/câu hỏi; kết quả rỗng; mở đúng công cụ; xoá/Escape; và các luồng giặt đã có.
- CSS vẫn giới hạn trong Giặt đồ và biên dịch cho Safari 16.
- Kiểm tra trình duyệt trên khung mobile 430px, cả sáng/tối: ô tìm cao 56px; input 44px, chữ 16px, border 0px, outline none. Trang không tràn ngang; dải gợi ý có vùng cuộn riêng.
- Đã mở “Máy dừng giữa chừng” từ gợi ý “Máy không vắt”, đóng panel và xác nhận từ khoá được giữ lại. Câu “áo bị dính cà phê” ra đúng thẻ cà phê. “khong vat” ra đúng công cụ; Enter bỏ focus và không điều hướng. Kết quả không tồn tại có đường quay lại đầy đủ.
- Ảnh: `laundry-search-light-20261102.jpg`, `laundry-search-dark-20261102.jpg`.

Giới hạn: chưa kiểm tra trực tiếp bằng bàn phím và trình duyệt trên iPhone vật lý. Bản build sản xuất được kiểm tra riêng trong quy trình đóng gói.
