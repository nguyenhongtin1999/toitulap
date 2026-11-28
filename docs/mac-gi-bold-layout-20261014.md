# Mặc gì — UI theo bộ sticker

Thiết kế lấy bảng màu và đường nét từ 12 sticker đang có: vàng, cobalt, lilac, lime, peach và xanh nhạt; chữ đen đậm, viền trắng và bóng lệch nhẹ. Nền chức năng và dữ liệu giữ v214. Nguồn trước thay đổi là v221, commit `f7dcd1b1afae4be2909d58c65ff79996cb459bc2`.

## Màu và hình khối

| Thành phần | Cách dùng màu sticker |
| --- | --- |
| Nút phối, Chơi màu | Cobalt `#345bdd`, chữ trắng như sticker Chơi màu |
| Gu được chọn, thumbnail đang chọn, dock đang mở | Vàng `#ffd51e`, chữ đen như Gu riêng |
| Mặc lại | Lime `#dbe6ad`, sticker Mặc lại gốc |
| Lookbook | Lilac `#ddd1fc`, sticker Remix gốc |
| Lịch mặc | Xanh `#bedcff`, sticker Ready rồi gốc |
| Tủ đồ cá nhân và ảnh bộ sưu tập | Peach `#f6d4ce`, lilac và lime |

Thẻ dùng nét viền mảnh và mép trắng 2–3px, bóng lệch và bóng mềm. Nhãn gu trên outfit có khấc như vé. Chơi màu dùng góc bo bất đối xứng. Nền giấy ấm có chấm in rất nhẹ, tiêu đề dày hơn và chữ chức năng rõ ràng. Những màu của món đồ trong ảnh và các mẫu màu vẫn lấy từ dữ liệu thật.

Các sticker trong thẻ công cụ dùng chính ClothingSticker, giữ hình vẽ, màu và góc. Kích thước chữ theo từng sticker được cân theo khung; style chữ của nhãn công cụ không áp vào chữ trong sticker.

## Bố cục

- Giữ dải chọn gu v211 ngay trên thẻ Đồ quen. Cách mới. Thành phần, hình thẻ, số bộ, sticker và callback chọn gu không đổi.
- Ảnh outfit chính cao tối đa 170px, giảm còn 152px ở container dưới 325px, rộng tối đa 144px. Thẻ giữ tên bộ, ghi chú, tông màu thật và nút phối bên cạnh ảnh.
- Giữ dải ảnh phối ngang: thumbnail cao 73px, thẻ rộng 65–69px, thứ tự ổn định, bộ đang chọn có aria-pressed. Chạm ảnh, nút mũi tên và vuốt ảnh chính chọn đúng bộ. Pool chỉ có một bộ không tạo ảnh lấp chỗ.
- Ảnh cách mặc chỉ dùng khi bộ đó có wearImage. Mặt ảnh các món và thumbnail dùng editorialImage/image của đúng bộ.
- Chơi màu vẫn hiển thị ba màu đầu và tên bảng đang chọn. Ba công cụ Mặc lại, Lookbook, Lịch mặc giữ bốn đường dẫn hiện có, số liệu thật và trạng thái chưa có bộ đã lưu.
- Lookbook giữ hai cột, rail nhỏ và khung ảnh tối đa 180px. Tủ đồ, phòng phối, đã lưu và cẩm nang nhận cùng hệ màu, mép thẻ và chữ. Thanh điều hướng dùng trạng thái vàng; ba nút tiện ích dùng lilac, peach và xanh nhạt.

## Sáng/Tối và bảo toàn

Light dùng nền giấy ấm, mực đen, màu sticker. Dark dùng nền graphite và chữ sáng; các thẻ công cụ pastel vẫn dùng chữ đen để gần với sticker và giữ tương phản. Dải chọn gu tiếp tục dùng màu theme chung như v211.

Giữ chế độ tĩnh, prefers-reduced-motion, hiệu ứng hữu hạn, nút thay cho vuốt và vùng chạm tối thiểu 44px. Trang trí không chặn thao tác. Không thêm hiệu ứng tự chạy.

Giữ hai chế độ Đổi món / Lưu bộ, lưu đúng món đã áp dụng, khóa món, đồ sẵn sàng, đồ đang giặt, hoàn tác, bảo vệ bản chưa lưu và phân tách chủ tài khoản. Catalog, bản ghi, kiểu dữ liệu, module sample bench, stylesheet gốc và hosting manifest không đổi. Giữ 12 sticker gốc, Site, audience, D1/R2 và lịch sử Git. Không thêm dependency hoặc ảnh thay thế.

## Xác minh

Kiểm tra hồi quy Mặc gì và TypeScript; bản dựng và gói triển khai được kiểm tra trước khi xuất bản. Kiểm tra bao gồm thứ tự dải gu, ảnh và callback đúng ID, pool theo gu, dải ảnh ổn định, các bảng màu thật, lưu đúng bản đã áp dụng và tương phản của nhãn trên màu sticker trong cả Sáng/Tối.

Browser control không có trong môi trường này; chưa xác minh trực tiếp bố cục/cảm ứng trên Safari/iPhone.
