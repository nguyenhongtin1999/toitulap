# Dáng chụp và thẻ gửi người cầm máy trong Mặc gì (01/01/2027)

Trên trang của một bộ, ngay dưới hai nút Mặc bộ này và Phối lại, có dải **Chụp bộ này**. Mỗi ô là một dáng hợp với chính bộ đó, kèm điều dáng ấy khoe được. Chạm một ô thì mở trang của dáng: người mẫu hai góc nhìn, ba dòng ngắn (chân, tay, máy), nút **Gửi bạn cầm máy** và nút **Dáng khác**. Trang chính của Mặc gì không thêm nút nào.

## Dữ liệu

- `content/clothing-poses.ts`: `CLOTHING_POSES`, mười dáng cho đồ nữ, mười dáng cho đồ nam. Mỗi dáng có ba dòng chân, tay, máy; tên hai góc nhìn; bề ngang, đỉnh đầu và đế giày của hình; phần `shot` ghi máy cách mấy bước, cao ngang đâu, lấy cả người hay từ giữa đùi, và ba dòng cho người cầm máy.
- Dáng Soi gương không có `shot`: tự chụp một mình nên không có thẻ.
- `public/clothing-assets/dang/<mã dáng>-<góc>.webp`, góc 0 và 1, cùng khung máy và cùng tỉ lệ với `mac-thu`. Dáng ngồi vì vậy trông thấp hơn dáng đứng.

## Chọn dáng cho từng bộ

`lib/clothing-poses.mjs`, hàm `posesFor`. Mỗi dáng có một điều kiện đọc từ bộ đồ: lớp ngoài, quần hay váy, giày, phụ kiện. Điều kiện trả về điểm và lý do in dưới ô; không hợp thì bỏ hẳn. Vài nguyên tắc:

- Không trộn đồ nam và đồ nữ. Dáng tự chụp luôn đứng cuối.
- Chân váy ngắn và váy liền thì không đưa ra dáng ngồi. Đang đội mũ thì không đưa ra dáng vén tóc. Không có áo khoác thì không có dáng nắm ve.
- Áo dài đi với dáng áo dài: chắp tay trước, giữ vành nón, một tay sau lưng.
- Bộ để đi viếng thì không hiện dải này. Đi lễ chùa, đi phỏng vấn chỉ còn những dáng chỉn chu.

## Thẻ gửi người cầm máy

- Vẽ ngay trên máy bằng canvas (`drawShotCard` trong `lib/clothing-card.ts`), 1080 × 1350: khung ngắm có lưới chia ba và người mẫu đúng cỡ cần lấy, hình nhìn từ bên cạnh cho biết máy cao tới đâu và cách mấy bước, rồi ba dòng dặn.
- Mở trang là vẽ luôn vì iPhone chỉ cho gửi ảnh trong đúng cú chạm. Ảnh chỉ rời máy khi người dùng tự bấm gửi hoặc lưu, không kèm tên hay tài khoản.

## Dáng đã lưu

- Dấu trang trên trang một dáng ghi mã dáng vào sổ trong ngày (`ttl-clothing-day-v1`, trường `poses`), chỉ ở trên máy. Trang Đã lưu hiện dải “Dáng đã lưu” khi có ít nhất một dáng của bên đang xem.
- Ô tìm trong Mặc gì tìm được dáng theo tên, hoặc gõ “dáng chụp” là ra cả danh sách.

## Khi thêm dáng mới

- Thêm một mục vào `CLOTHING_POSES`, hai tệp hình, một dòng trong `RULES`. `tests/clothing-poses.test.mjs` kiểm độ dài câu, thẻ nói cùng một điều với hình bên cạnh, cỡ tệp, và bộ nào cũng còn ít nhất năm dáng.
- Cơ thể mẫu là dữ liệu MakeHuman, CC0 1.0 (`public/licenses/clothing-figures.txt`). Hình dựng ngoài app; bộ mã dựng hình không nằm trong kho mã này.
