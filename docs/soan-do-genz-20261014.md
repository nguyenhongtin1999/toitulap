# Soạn đồ — thiết kế GenZ

Ngày cập nhật: 14/10/2026. Tiếp nối bản v231 của Tôi Tự Lập.

## Thiết kế

- Bìa lilac “Gọn túi. Nhẹ đầu.”, túi cobalt 3D và nhãn giấy vàng. Cùng bảng màu, chất liệu và viền sticker của Mặc gì, Ví, Tâm trạng, Hôm nay, Nhật ký và Lịch.
- Năm ô chọn hoàn cảnh có minh hoạ; lựa chọn chỉ thay bản đang chỉnh, lưu khi bấm Tạo/Cập nhật danh sách.
- Ba vòng được đánh số, với minh hoạ và mô tả riêng. Danh sách có nhãn trạng thái bằng chữ, màu nền nhẹ, nút đánh dấu và nút mở chi tiết kích thước 44px.
- Bìa hiển thị tên và thời lượng thật. Tiến độ đếm món đang hoạt động đã xếp ở vòng 0–1; mẫu số bỏ món Không mang và vòng kiểm tra 2. Món Có ở nơi đến vẫn giữ trạng thái riêng, không được gọi là Đã xếp. Xác nhận Đủ để đi vẫn do người dùng thực hiện.
- Mục bản đã cất và các hộp chỉnh sửa dùng giấy sáng/tối, nút cobalt và trường nhập dễ đọc. Luồng thêm món, sáu trạng thái, số lượng, ghi chú, khôi phục, hoàn tác, bản cất, mua sắm và lưu theo tài khoản giữ nguyên.

## Kiểm tra

- TypeScript: đạt.
- 42 bài kiểm tra hiện có: life-tools, moving-packing, clothing-departure và day-activity — đạt.
- 54 trạng thái render: 5 hoàn cảnh, 3 vòng, 6 trạng thái món đồ; danh sách mới, đang mở, xung đột, xác nhận đủ, món ẩn, chuyến dài, tất cả đã xếp/có ở nơi đến/không mang, vòng trống, 8 bản đã cất và lỗi lưu. Không có thao tác lưu ngầm hoặc thay dữ liệu khi render; đường dẫn ảnh đều có tệp; không có nút lồng nhau.
- 64 cặp màu chữ/nền sáng–tối: tỷ lệ thấp nhất 5,70:1. CSS giới hạn trong trang và hộp chỉnh sửa Soạn đồ, hỗ trợ tuỳ chọn giảm chuyển động.
- Chưa kiểm tra bố cục thực tế bằng trình duyệt hoặc Safari/iPhone vì môi trường không có control-browser. Kiểm tra render không thay thế kiểm tra bố cục trên thiết bị.

## Minh hoạ

Dùng công cụ tạo ảnh tích hợp, chế độ tạo mới với ảnh tham chiếu chất liệu từ `public/today-art/day-desk-v2.png`. Tệp production: `public/packing-art/weekender-v1.png`, RGBA 1254 × 1254, giữ alpha, 1.756.635 byte. Minh hoạ chỉ trang trí, không biểu thị tiến độ thực.

Prompt cuối cùng:

```
Use case: stylized-concept. Asset type: production transparent 3D illustration for the Vietnamese Gen Z packing mini app in an established sticker scrapbook design. Input image 1 is a style reference only, not an edit target: match the tactile soft 3D materials, studio light, cobalt/lilac/lemon/lime/peach palette and ivory die-cut sticker border. Primary request: a compact, delightful packing still life with a dominant open cobalt blue soft weekender bag, cream handles and lilac lining; two neatly folded cream and peach shirts peeking from the opening; one lemon yellow small zip pouch, one short pale lime water bottle alongside and one silver key with a simple lilac loop in front. Composition: grouped square three-quarter view, bag occupies about 70% of the silhouette, all objects together as one readable cluster, minimal padding around the outer sticker, crisp edges, fully visible handle and bottle; realistic enough to feel polished yet rounded and playful, a professional product illustration readable at 150 pixels. Lighting: soft upper-left studio lighting, small contained shadow within the cutout. Backdrop: genuine transparency. Give the entire cluster one clean, continuous opaque warm ivory die-cut border with a subtle shadow. Constraints: no scene, no floor, no scenery, no lettering, no labels, no logos, no numbers, no dates, no checkmarks, no UI, no watermark, no unrelated props, no sparkle particles or speckled edges. The image is decorative and must not imply any actual packing completion.
```

