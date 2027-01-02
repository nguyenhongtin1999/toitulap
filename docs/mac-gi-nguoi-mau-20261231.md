# Người mẫu mặc thử trong Mặc gì (31/12/2026)

Trên trang của một bộ, sân khấu có nút **Phẳng | Mặc**. Phẳng là hình ghép từ ảnh từng món như trước. Mặc là người mẫu đang mặc đúng bộ đó, xem được ba góc: phía trước, nghiêng, phía sau. Trang chính của Mặc gì không thêm nút nào.

## Dữ liệu

- `content/clothing-worn.ts`: `CLOTHING_WORN` ghi mã bộ và bề ngang của hình. Bộ nào không có tên ở đây thì trang chỉ có hình phẳng.
- `public/clothing-assets/mac-thu/<mã bộ>-<góc>.webp`, góc 0, 1, 2. Mọi hình cao 1060 điểm ảnh, cùng một khung máy, nên đổi góc hay đổi bộ thì người mẫu đứng yên một chỗ. Ba góc của một bộ cắt cùng bề ngang.
- Đợt đầu: 80 bộ Douyin và K-pop, cùng tám bộ dùng năm áo dài.
- Bốn bộ có ảnh người mặc thật (`CLOTHING_WEAR`) giữ nguyên ảnh đó, không có nút đổi.

## Cách trang chạy

- `components/clothing-worn.tsx` giữ ba phần: `useWorn` (kiểu xem, góc), `WornPicture` (ba hình chồng nhau, chỉ hiện một), `WornSwitch` (nút đổi và ba góc).
- Mở trang là hình phẳng, chưa tải hình nào của người mẫu. Chạm Mặc mới tải ba tệp (khoảng 100 KB một bộ). Trong lúc tải vẫn thấy hình phẳng.
- Trong một lượt dùng app, mở bộ khác thì nhớ kiểu xem vừa chọn. Không ghi gì xuống máy và không có khoá lưu mới.
- Không tải được thì trang quay về hình phẳng và nói một câu.
- Vuốt ngang trên người mẫu cũng đổi góc; vuốt dọc vẫn cuộn trang.
- Người mẫu đeo sẵn phụ kiện của bộ mẫu. Người dùng thêm hay bớt phụ kiện thì trang nhắc xem ở hình Phẳng.

## Nguồn

- Cơ thể mẫu: dữ liệu MakeHuman, CC0 1.0 (`public/licenses/clothing-figures.txt`). Chi tiết cơ thể đã làm trơn như ma-nơ-canh, gương mặt không giống người nào.
- Quần áo, giày, tóc, túi dựng riêng theo ảnh từng món của app. Túi xách tay dùng chính ảnh món trong app.
- Từ 01/01/2027 tóc của người mẫu lấy từ bộ kiểu tóc của app (`docs/mac-gi-kieu-toc-20270101.md`). Từ 02/01/2027 gương mặt có mũi nhọn, mày và miệng mờ, không có mắt, tất cả cùng một màu với da.
- Hình dựng ngoài app; bộ mã dựng hình không nằm trong kho mã này.

## Gương mặt (từ 02/01/2027)

- Mờ như ma-nơ-canh ở tiệm đồ: không có mắt, chỉ còn hai hõm mắt rất nông; mũi nhỏ và nhọn kiểu anime; mày và miệng mờ. Tất cả cùng một màu với da, không trang điểm. Hai gương mặt, một nữ một nam, dùng chung cho 88 bộ, 20 dáng chụp, 27 kiểu tóc và người mẫu của Phối đồ.
- Nét mặt tạc riêng cho app, không theo gương mặt của người thật nào và không theo nhân vật nào.
- Lúc xuất ảnh, nét mặt được kéo nhẹ tương phản để ở cỡ nhỏ vẫn nhận ra mũi và miệng. Sắc da giữ nguyên như cổ và tay.
- Mái của bốn kiểu hush cut ngang vai, xoăn Boho, hime layer và bob uốn rối dừng ngang mày, đúng như lời tả trong trang kiểu tóc.
- Chỉ vùng mặt được dựng lại rồi ghép vào ảnh cũ; quần áo, dáng, tóc phía sau và cổ giữ nguyên.

## Khi thêm hay đổi bộ mẫu

- Đổi món của một bộ đã có người mẫu thì hình không tự đổi theo: phải dựng lại, hoặc bỏ mã bộ đó khỏi `CLOTHING_WORN` và xoá ba tệp.
- `tests/clothing-worn.test.mjs` kiểm ba góc, cỡ tệp, tệp thừa và cách trang chạy.
