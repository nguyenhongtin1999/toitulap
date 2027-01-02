# Gương mặt của người mẫu: nét hoạt hình, biết chớp mắt và liếc (02/01/2027)

Người dùng thấy gương mặt mờ không có mắt trông đáng sợ, rồi bỏ cả loạt mặt mắt to dễ thương. Yêu cầu chốt lại: mặt như hoạt hình Gen Z, cá tính, hợp với dáng người lớn. Trong mười mẫu (1251 tới 1260), người dùng ghép ba mẫu:

- **1251 Mắt mèo** là gương mặt thường: nhìn thẳng, đuôi mắt kẻ sắc, khoé miệng hơi nhếch.
- **1253 Liếc ngang** là lúc liếc sang một bên, một bên mày nhướng nhẹ.
- **1254** chỉ lấy đôi mắt khép, dùng cho lúc chớp; môi giữ như 1251.

## Dùng ở đâu

- Bìa “Lựa chọn” và Phối đồ: người mẫu chớp mắt thật nhanh, cách nhau bốn tới bảy giây, không đều. Vừa đổi một lựa chọn trên bìa hay đổi một món trong Phối đồ thì người mẫu liếc sang hơn một giây rồi nhìn thẳng lại. Không tự liếc liên tục.
- 88 bộ, 20 dáng chụp, 27 kiểu tóc là ảnh đứng yên, dùng mặt 1251. Năm dáng chụp (`nu-hong`, `nu-toc`, `nu-ngoi`, `nam-gay`, `nam-tuong`) liếc về phía ống kính cho đỡ giống nhau.
- Hai gương mặt, một nữ một nam, đều là người lớn. Nét vẽ riêng cho app, không theo người thật hay nhân vật nào. Không dùng mắt to tròn, không để mặt trống.

## Khi nào đứng yên

Người mẫu đứng yên với mặt 1251 khi máy hoặc app bật **Giảm chuyển động**, khi Mặc gì đang để hình đứng yên, khi trang bị ẩn, khi người mẫu nằm ngoài màn hình, khi nhìn từ sau và trong những hình nhỏ. Thiếu tệp khung mắt thì cũng chỉ đứng yên, không báo lỗi.

## Cách làm

- `lib/clothing-face.mjs` giữ nhịp: `BLINK` (hé, khép, hé, chưa tới một phần tư giây), `GLANCE`, `restFor`. Không biết gì về hình nên kiểm được bằng Node.
- `public/clothing-assets/mac-do/<nam|nu>/mat-<góc>.webp`: các khung mắt xếp dọc, chừng vài KB. Góc trước có năm khung, góc chéo có hai khung chớp. Kênh mờ chỉ phủ chỗ nét vẽ đổi nên da quanh mắt giữ nguyên từng điểm ảnh. `DRESSER_FACE` trong bảng kê ghi chỗ đặt và tên khung.
- `dressFigure` (`lib/clothing-dresser.mjs`) cho từng khung đi qua đúng phép chồng lớp của cả người, nên mái tóc vẫn rủ trước mắt và gọng đồ không bị vẽ đè. Mỗi lần chớp, trang chỉ vẽ lại một ô nhỏ bằng khuôn mặt.
- `components/clothing-dresser.tsx`: `Painted` nhận `cue`. Có `cue` thì gương mặt sống, `cue` đổi thì liếc; hình nhỏ không có `cue`.
- Trong xưởng dựng (ngoài kho mã): hình vẽ được in thẳng lên khối đầu 3D nên góc nào cũng đúng phối cảnh. Khối chỉ có mũi nhô nhẹ và miệng hơi đầy, cằm gọn hơn bản trước một chút.
- `tests/clothing-dresser.test.mjs` kiểm tệp khung mắt, phép chồng, nhịp chớp và lúc phải đứng yên.
