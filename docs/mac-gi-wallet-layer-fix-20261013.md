# Mặc gì — sửa hiển thị và cấu trúc ví chọn dịp

Bản sửa tiếp tục từ v202, theo ảnh lỗi người dùng cung cấp. Ảnh cho thấy cạnh nắp cắt ngang thẻ và thẻ đang chọn nằm gần như hoàn toàn ngoài ví. Cách xếp các phần ví trong cùng không gian 3D khiến bề mặt nắp và thẻ có thể cắt nhau.

## Cấu trúc mới

- Tách các lớp vẽ của thân sau, khoang thẻ, mặt túi và nắp. Không cho trình dựng tự sắp lớp nắp xuyên qua khoang thẻ trong cùng một context 3D. Các mặt và cạnh của từng vật thể vẫn dùng CSS 3D, cùng hiệu ứng lò xo / giảm chấn hiện có.
- Nắp khi mở nằm sau khoang thẻ. Khi đóng, nắp nằm trước và che phần thẻ phía trên miệng túi.
- Khoang thẻ có vùng cắt riêng; phần giấy ở dưới đáy được giữ trong khoang, không trồi ra ngoài túi.
- Thẻ đang chọn luôn ở trước các thẻ khác. Ít nhất 20 px phần dưới thẻ vẫn nằm trong túi ở trạng thái mở; thẻ không còn như một tấm giấy nổi tách khỏi ví.
- Góc xòe giảm còn tối đa 4,5 độ; các thẻ sắp cân đối quanh thẻ đang chọn. Thẻ thu vào khi đóng; khi mở có khoảng trễ ngắn trước khi rút thẻ.
- Kích thước và các mốc miệng túi / khoang thẻ dùng chung trong tính toán và CSS để tránh lệch cấu trúc khi điều chỉnh.

## Chỉnh thiết kế và nội dung

Màu ví chuyển sang cobalt trầm hơn. Vân vải nhẹ hơn, đường may và phản sáng giảm tương phản; chữ trên thẻ gọn, ghi chú dễ đọc hơn. Nhãn vải ghi “GU CỦA MÌNH”.

Tiêu đề đổi thành “Chọn dịp. Chọn gu.”; thẻ ghi “DỊP 01 / 06” theo lựa chọn thực tế. Không gọi sáu lựa chọn mặc là sáu kế hoạch đã có. Nút “Đóng ví / Mở ví” phản ánh đúng trạng thái hiển thị.

Sáu nút chọn dịp, điều kiện nơi đến, các bản phối, tủ đồ và dữ liệu đã lưu giữ nguyên. Gấp / mở ví chỉ thay trạng thái xem. Giữ nguyên 12 sticker và các vật thể khác ở v202.

## Kiểm tra

- 50/50 kiểm tra Mặc gì đạt, gồm kiểm tra hình học mới cho phần thẻ nằm trong túi, nắp che thẻ khi đóng, thẻ đang chọn ở trước và vùng cắt đáy.
- Kiểm tra cấu trúc CSS xác nhận lớp thẻ, mặt túi, nắp mở / đóng có thứ tự rõ ràng.
- Smoke render 74 màn hình / biến thể với 934 nút có tên truy cập; đủ sáu dịp, hai trạng thái ví, hai theme và tùy chọn giảm chuyển động. Callback vẫn chọn đúng dịp / điều kiện.
- TypeScript và kiểm tra diff đạt. Mã nguồn SVG và CSS sticker đã đối chiếu với v202, không thay đổi.
- Toàn ứng dụng: 872/873 đạt; còn lỗi cũ của `checklist-outcomes-ui.test.mjs` liên quan “Đã lưu 1 kết quả”.
- Dùng ảnh người dùng làm bằng chứng cho lỗi cũ; chưa xác nhận hình ảnh bản sửa trực tiếp trên Safari/iPhone vì công cụ trình duyệt của môi trường không khả dụng. Các kiểm tra trên là kiểm tra tính toán, cấu trúc và render.
