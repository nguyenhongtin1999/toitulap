# Giặt đồ — thiết kế GenZ

Ngày cập nhật: 15/10/2026. Phát triển từ bản v234 của Tôi Tự Lập.

## Thiết kế và hành vi

- Bìa lilac “Giữ màu. Giữ form.” với máy giặt, giỏ đồ và kẹp phơi 3D. Dùng bảng màu cobalt/vàng/pastel, nền giấy và viền sticker đồng bộ với các trang vừa cập nhật.
- Đồng hồ cùng nút bật/tạm dừng/tiếp tục/khởi động lại nằm ngay trong bìa. Thời gian còn lại hiển thị cả khi đang dừng. Bộ đếm không biểu thị trạng thái thực tế của máy giặt.
- Bốn lựa chọn Áo màu, Áo trắng, Đồ mỏng, Chưa biết có minh hoạ riêng; lựa chọn đang xem thể hiện bằng màu và aria-pressed. Giá trị lựa chọn truyền về bộ lưu hiện có của ứng dụng.
- Hướng dẫn được trình bày thành ba dòng đánh số, ưu tiên nhãn chăm sóc của món đồ. Giữ nguyên toàn bộ 12 bước gợi ý và hai nội dung lưu ý từ v234; không thêm dấu xác nhận đã giặt.
- Trường hợp nhãn nhóm lưu từ bản cũ không còn hợp lệ hiển thị nhóm Chưa biết, không tự đổi bản lưu.
- Giao diện nhận seconds, chuỗi đồng hồ, trạng thái running và callback từ app shell. Giữ nguyên bộ đếm 35 phút, hành vi tạm dừng/tiếp tục, khởi động lại từ 0, phần lưu trạng thái và Live Activities/thông báo đang dùng. Chọn nhóm đồ không gọi nút hẹn giờ.
- Trạng thái hết giờ ghi rõ “Hết giờ đã đặt”. Chú thích về việc hẹn giờ không kết nối với máy giặt nằm ngay dưới nút.

## Kiểm tra

- TypeScript và git diff check: đạt.
- 28 bài kiểm tra hiện có: app-navigation, clothing-departure và clothing-os — đạt.
- 46 trạng thái render: 4 nhóm đồ × 5 khung hẹn giờ × Sáng/Tối, nhóm cũ không hợp lệ và chuyển tiếp đếm tại giây 0. Có 9 kiểm tra thao tác rõ ràng: 4 lựa chọn truyền đúng nhãn, 5 khung hẹn giờ gọi đúng callback.
- Render không tự chọn nhóm hoặc bật hẹn giờ; một trạng thái được chọn, một bộ đếm accessible, không có nút lồng nhau hoặc thanh tiến độ/checkbox biểu thị mẻ đã hoàn thành. Toàn bộ ảnh có tệp cục bộ.
- Đối chiếu nguồn với v234: giữ nguyên 12 bước chăm đồ, toggleLaundryTimer, effect đếm giây, dòng lưu tool-state, Live Activities và thông báo hẹn giờ.
- 60 cặp chữ/nền Sáng/Tối: tỷ lệ thấp nhất 5,70:1. CSS giới hạn trong Giặt đồ; hỗ trợ giảm chuyển động. Đồng hồ dùng role timer, tắt thông báo đọc mỗi giây.
- Chưa kiểm tra bố cục thực tế trên trình duyệt hoặc Safari/iPhone vì môi trường không có control-browser. Bộ kiểm tra render/callback không xác minh hành vi bộ đếm khi trình duyệt chạy nền.

## Minh hoạ

Tạo mới bằng công cụ tạo ảnh tích hợp, dùng minh hoạ Mua vội làm tham chiếu chất liệu. Tệp production: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/laundry-art/wash-day-v1.png`, RGBA 1254 × 1254, alpha 0–255, 1.579.950 byte. Minh hoạ chỉ trang trí, không mô tả trạng thái máy thực.

Prompt cuối cùng:

```
Use case: stylized-concept. Asset type: production transparent 3D sticker illustration for the Vietnamese Gen Z laundry mini app in the established Tôi Tự Lập design. Input image 1 is a style reference only, not an edit target: match the tactile soft 3D materials, ivory die-cut edge, cobalt/lilac/lemon/lime/peach palette, and polished upper-left studio light. Primary request: one compact playful laundry still life, dominated by a small warm cream front-loading washing machine with a chunky cobalt blue circular door frame and dark blue glass, a simple cobalt control knob and one tiny unmarked blank panel. In front to one side is a pale lime laundry basket holding a neatly folded peach shirt and a rolled cream towel; one lemon yellow clothespin rests against the basket. Composition: grouped square three-quarter view, washing machine occupies about 65% of the silhouette, fully visible with its top and feet, basket about one third of its height, objects close together and readable at 150 pixels, narrow transparent padding. Materials: softly rounded appliance enamel, tactile fabric folds, matte basket, subtle reflections. Genuine transparent background. Give the full group one clean continuous opaque warm ivory die-cut border with a subtle contained shadow. Constraints: no floor, no room, no scenery, no people, no detergent bottle or chemicals, no text, no numbers, no labels, no washing or care symbols, no timers or screen graphics, no logos, no watermark, no checkmarks, no sparkles, no speckled edges. This is decorative, and must not represent a real running appliance or a confirmed wash state.
```

