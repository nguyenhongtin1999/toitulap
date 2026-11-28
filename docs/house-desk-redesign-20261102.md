# Bàn làm việc / Chuẩn bị chỗ làm — 02/11/2026

## Thay đổi
- Thẻ mở và màn chuẩn bị dùng chung nền giấy, xanh cobalt, vàng, pastel, viền thẻ và bộ minh họa của Nhà ở.
- Bìa hai cột gọn hơn; bộ chọn chỗ làm và dải sáu bước cuộn ngang tách rõ. Thẻ bước có trạng thái do người dùng ghi nhận; nhãn biểu mẫu rõ, chữ nhập 16px và nút chạm tối thiểu 44px.
- Nhóm hỗ trợ gom thành một thẻ với các hàng biểu tượng pastel; giữ nội dung hướng dẫn hiện có.
- Năm panel dùng thiết kế riêng thuộc Nhà ở, tiêu đề và nút đóng cố định, thân cuộn độc lập. Panel mục tiêu, nơi cất đồ, món bổ trợ và bỏ chỗ làm có vùng hành động cố định phía dưới.
- CSS chỉ áp dụng cho house-desk, house-desk-entry và house-desk-panel. Focus và các panel dùng chung giữ nguyên.
- Không thay schema, ID bước, bản ghi, thao tác lưu, ghi chú hoặc cách chuyển tới nguồn gốc.

## Xác minh
- 24 kiểm tra chức năng đạt: workspace, UI và chuyển giao Nhà ở/Focus, bộ đếm, các màn Nhà ở và màu sáng/tối.
- Stylesheet biên dịch thành công cho Safari 17 bằng lightningcss.
- Kiểm tra trực tiếp: chuyển bước, minh họa tư thế, panel mục tiêu, nơi cất đồ, giấy tờ và món bổ trợ; chế độ sáng/tối.
- Vùng nội dung có clientWidth = scrollWidth = 376px, các trường nhập và thẻ không tràn ngang; chữ nhập 16px.
- Panel mục tiêu: thân cuộn 701px / nội dung 1165px; cuộn 464px không đổi vị trí tiêu đề (60px) và đáy footer (912px); không tràn ngang.
- Ảnh: house-desk-dark-20261102.jpg, house-desk-panel-20261102.jpg, house-desk-entry-20261102.jpg.
