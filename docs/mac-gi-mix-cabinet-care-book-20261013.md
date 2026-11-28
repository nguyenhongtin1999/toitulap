# Mặc gì — ngăn kéo phối đồ và sổ chăm đồ 3D

Tiếp tục từ v205. Hai vật thể mới nằm ở Phòng phối và Chăm đồ, dùng dữ liệu và các thao tác hiện có. Bộ 12 sticker giữ nguyên hình và các quy tắc CSS cũ; sổ thêm quy tắc đặt sticker “Đọc nhãn” vào phần bìa.

## Phòng phối: tủ ngăn kéo nhỏ

Thay dải chọn nhóm món bằng tủ kim loại sơn pastel có năm ngăn: áo/váy liền, phần dưới, lớp ngoài, giày và túi. Mỗi ngăn có mặt trước hai mặt dày 4 px, tay nắm kim loại, hai thành bên và khay lót vải nỉ. Ngăn hiển thị đúng món đang chọn, gồm ảnh cá nhân, dấu giữ và trạng thái đã ghi trong tủ.

- Chạm mặt ngăn để chọn nhóm; ngăn đang chọn trượt ra, ngăn trước trượt vào. “Đẩy vào/Kéo khay” chỉ thay cách xem, vẫn giữ nhóm đang phối.
- Năm ngăn dùng chung một vòng RAF với lò xo, khối lượng và giảm chấn. Hành trình giới hạn 0–54 px; khay sâu 60 px nên vẫn giữ 6 px bên trong ray khi mở hết. Mỗi lần chuyển động dừng khi ổn định hoặc sau 450 ms từ tương tác cuối.
- Chọn váy liền khóa ngăn phần dưới và đưa nhóm đang mở về áo/váy liền nếu cần. Các món “không thêm” không được tính là món cần chăm. Món cá nhân bị xóa không bị phục dựng bằng hiệu ứng.
- Nếu bản phối có món được ghi Đang giặt, nút chăm đồ chuyển sang đúng món theo ID trong Chăm đồ. Không tự đổi trạng thái.
- Các thao tác chọn món, giữ món, đổi phần không giữ, chỉ dùng đồ sẵn sàng, lưu và hoàn tác giữ nguyên cơ chế hiện có. Không thêm thao tác kéo dọc gây tranh chấp với cuộn trang.

## Chăm đồ: sổ giấy gáy kim loại

Sổ có bìa xanh xám mô phỏng vải, cạnh nhiều lớp giấy, hai vòng kim loại, lỗ gáy và trang hai mặt. Trang mới lật nhẹ quanh đường qua lỗ gáy rồi giảm chấn về vị trí; góc và độ sâu đã kiểm tra để mép giấy không cắt xuyên các lớp phía sau.

- Chế độ từng bước đọc lần lượt ba hướng dẫn trong mỗi nhóm hiện có: Sau một lần mặc, Denim, Len và gile, Giày và túi.
- Trang trước/tiếp chỉ đi trong các bước thực tế; nút bị vô hiệu hóa ở đầu/cuối. Sổ giữ bước đang xem của từng nhóm trong phiên mở; đổi tài khoản khởi tạo lại trạng thái xem.
- “Xem tất cả” mở lại toàn bộ hướng dẫn, phù hợp khi muốn đọc liền mạch. Không đổi nội dung chăm sóc theo nhãn hiện có, không suy đoán chất liệu từ ảnh hoặc tên món.
- Nút cẩm nang mở đúng bài Denim, Len hoặc Nhãn chăm sóc bằng luồng chi tiết hiện có; nút trở về giữ cơ chế phục hồi vị trí trước đó.
- Lật trang không tick việc, ghi Sẵn sàng hoặc tạo lịch giặt.

## Dữ liệu, hiển thị và kiểm tra

Giữ schema, dữ liệu, bản nháp, xung đột và quyền truy cập Site. Dùng ảnh cá nhân đang có; không thêm tài nguyên ảnh hoặc thư viện. Hỗ trợ Sáng/Tối, giảm chuyển động trong Mặc gì và theo thiết bị. Hai vật thể dùng DOM/CSS 3D cùng chuyển động hữu hạn; tắt chuyển động vẫn cho chọn nhóm và đọc hướng dẫn tức thời.

- 58/58 kiểm tra Mặc gì đạt, gồm trạng thái váy liền, món đã xóa, các ngăn rỗng, trạng thái thật, đảo chiều nhanh, ray giới hạn và dữ liệu số không hợp lệ.
- Smoke render toàn Mặc gì: 74 màn hình/biến thể, 944 nút có tên truy cập. Hai vật thể mới có thêm 56 biến thể render Sáng/Tối, mở/đóng và từng bước/toàn bộ.
- Kiểm tra trục giấy và khoảng hở đọc các góc từ keyframe CSS thực tế. Callback chăm đồ và cẩm nang dùng đúng ID.
- TypeScript và diff được kiểm tra; build và xuất bản dùng workflow Sites hiện tại.

Không có công cụ control-browser trong môi trường. Kiểm tra HTML, callback và hình học không xác minh cảm giác chuyển động, bố cục hoặc thao tác trực tiếp trên Safari/iPhone.
