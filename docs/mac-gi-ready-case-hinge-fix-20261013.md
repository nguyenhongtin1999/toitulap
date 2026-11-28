# Mặc gì — sửa nắp hộp Chuẩn bị từ video iPhone

Tiếp tục từ bản đang chạy v204. Video `ScreenRecording_10-13-2026 22-44-03_1.mov` dài khoảng 7 giây cho thấy nắp hộp “Một lượt. Sáu điều.” mở gần như nằm ngang; khi đóng, các ô bên trong cắt xuyên mặt nắp và chữ. Lỗi nằm ở góc xoay X âm: cạnh tự do đi xuống dưới mặt lòng hộp trong quá trình mở/đóng.

## Bản sửa

- Nắp nâng lên với góc mở 112°, xoay quanh trục cố định tại mép sau. Vị trí và chiều sâu bản lề dùng chung thông số với nắp.
- Lòng hộp sâu 18 px; tâm nắp ở 22 px, nắp dày 6 px. Mặt dưới nắp đóng ở 19 px, cao hơn miệng hộp. Chuyển động nâng cạnh tự do lên thay vì cắt xuyên khay.
- Mặt trong xoay theo trục X như nắp. Chữ đọc đúng chiều khi mở, không dùng góc xoay Z bù.
- Thêm thành sau; thu các mặt cạnh vào phần thẳng để không kéo cạnh hình chữ nhật qua góc bo tròn.
- Chốt có hai phần: móc trên nắp đi theo nắp, phần gài trên thân giữ nguyên vị trí. Cả hai căn giữa hộp.
- Mở/đóng chuyển động 0,48 giây, không lặp, không đổi thứ tự lớp đột ngột. CSS transition có thể đảo chiều khi bấm lại; chế độ giảm chuyển động vẫn đổi trạng thái tức thời.
- Nhãn số mục trên nắp chuyển thành “n / 6 MỤC ĐÃ KIỂM TRA”. Mở/đóng không thay dấu kiểm; “Kiểm tra tiếp” vẫn đưa đến mục chưa kiểm tra.

Giữ nguyên 12 sticker, ví chọn dịp, bản phối, tủ đồ, dữ liệu và quyền truy cập Site. Không đổi schema hay dữ liệu lưu.

## Kiểm tra trước xuất bản

- 53/53 kiểm tra Mặc gì đạt.
- Kiểm tra hồi quy đọc transform từ CSS thực tế, lấy mẫu 225 vị trí mở và 225 vị trí đóng: trục cố định, nắp khớp kích thước thân, hai mặt không cắt qua miệng hộp.
- Smoke render 74 màn hình/biến thể, 934 nút có tên truy cập; hộp mở/đóng với 0, 2 và 6 dấu kiểm hoạt động theo callback hiện có. Đây là kiểm tra render HTML và logic, không phải kiểm tra hình ảnh trên trình duyệt.
- TypeScript đạt; diff không có lỗi khoảng trắng. Build và gói triển khai được kiểm tra trong luồng xuất bản.

Môi trường không có công cụ control-browser, nên chưa xác minh bản sửa bằng hình ảnh/chạm trực tiếp trên Safari/iPhone. Phân tích khung hình của video gốc và kiểm tra hình học không thay thế bước kiểm tra trên thiết bị thật.
