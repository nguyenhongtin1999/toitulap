# Mặc gì: mảng màu phẳng và ảnh quần áo thật (26/12/2026)

Trang Mặc gì được dựng lại theo sáu mẫu đã chọn: 1158, 1161, 1167, 1169, 1170, 1174, thêm 1159 và 1163 ở chỗ cần tới. Dữ liệu cũ mở ra đủ, không cần chuyển đổi.

## Mỗi mục một cách bày

| Mục | Mẫu | Việc chính |
|---|---|---|
| Khám phá | 1158 | Chạm một món trên người để đổi món đó |
| Đi đâu | 1161 | Một câu có ba chỗ trống: dịp, thời tiết, gu |
| Phối đồ | 1167 | Bảng dán: kéo, xoay, phóng từng món; đổi nền, dán nhãn, đặt tên |
| Phối đồ, Vuốt hàng | 1159 | Ba hàng áo, phần dưới, giày; vuốt từng hàng |
| Tông màu | 1169 | Thang màu từ sáng đến tối, mỗi dải một món |
| Tủ đồ | 1170 | Thanh treo; món ở giữa là món đang xem |
| Đã lưu | 1174 | Bảy ngày tới và album |
| Lookbook | 1163 | Quẹt phải để ghim, quẹt trái để bỏ qua |

Xem kỹ một bộ, so sánh, mặc lại, chuẩn bị, chăm đồ, cẩm nang và các bảng mở từ đáy theo cùng kiểu.

## Quy ước màu

- Mỗi mảng màu là một sân khấu cho đồ. Chữ trên sân khấu luôn đậm (`--cl-ink`), phần trang quanh sân khấu mới đổi theo giao diện sáng, tối.
- `data-tone` trên phần tử chọn màu sân khấu, `data-cl-tone` trên `.app-clothing` chọn màu đầu trang. Màu đầu trang phải đi theo nội dung cuộn, không đặt làm nền đứng yên của màn hình.
- Giao diện tối: sân khấu thu vào 8px và bo góc, màu trầm hơn, nền trang tối.
- Tiêu đề dùng Bricolage Grotesque 800, chỉ tải khi mở Mặc gì; giấy phép ở `public/fonts/bricolage-OFL.txt`.

## Ảnh

- `public/clothing-assets/cut/` là ảnh cắt từ chính các ảnh minh họa có sẵn của app (xem `clothing-assets-20261003.json`): 30 ảnh món đồ, 4 ảnh người mặc cả bộ (`wear-*`) và 7 dáng trống (`shape-*`).
- Món tự thêm không có ảnh thì tô màu người dùng chọn lên dáng trống. Món có ảnh thì hiện đúng ảnh đó trong khung bo góc; app chưa tự xóa nền.
- `sporty.webp` cũ còn nhãn hiệu giày thật nên đã thay bằng `sporty-v203.webp`. Đừng đưa ảnh cũ trở lại.
- Chỉ bốn bộ có ảnh người mặc. Đổi một món trên các bộ này thì hình chuyển sang bộ ghép từ ảnh món.

## Dữ liệu

Hai khóa tùy chọn trên từng bộ đã lưu, không thêm khóa nào ở tầng ngoài:

- `layout`: `{tone, items: {top|bottom|layer|shoes|bag|sticker: [x, y, cỡ, góc]}, sticker?}`, toàn số nguyên. Kiểm bằng `validClothingLayout`.
- `wornOn`: ngày đã mặc, dạng `2026-12-26`.

“Mặc bộ này” lưu bộ với ngày hôm nay, dùng lại bản trùng nếu có. “Đã giặt xong” đi qua `wardrobeChange` để dấu việc cần giặt được gỡ đúng; món còn cần ủi hoặc sửa thì mở phần chăm đồ.

## Tệp

- `lib/clothing-fit.mjs`: tỉ lệ ảnh, xếp bộ đồ, thang màu, bảy ngày, bố cục bảng dán.
- `components/clothing-now|ask|studio|rail|week|detail|fit.tsx`: các màn.
- `app/clothing-now.css`: toàn bộ kiểu dáng mới; phải có trong cả `app/layout.tsx` và `web-pages/app-styles.ts`.
- Các tệp `clothing-atelier`, `-bold`, `-color-desk`, `-day-station`, `-departure`, `-look-studio`, `-retro-desk`, `-sample-bench`, `-style-lab`, `-volumes` không còn được trang gọi tới, giữ lại để tái sử dụng.

## Kiểm

`tests/clothing-now.test.mjs` chạy luật tính toán và một lượt thao tác thật trên trang. Khi sửa giao diện, xem lại ở bề ngang 320 đến 430px, chữ rất to, hai giao diện, lúc tủ còn trống và lúc đã cuộn xuống.
