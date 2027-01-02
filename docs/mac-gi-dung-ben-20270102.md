# Đồ nam ra đồ nam, đồ nữ ra đồ nữ (02/01/2027)

Người dùng báo: “trong trang Mặc gì vẫn còn một số trang phục và phụ kiện bị lẫn lộn đồ nam và đồ nữ với nhau. Cần kiểm tra lại toàn trang.”

## Lẫn ở đâu

Việc lọc theo bên (từ 26/12) không sót món nào. Chỗ lẫn nằm ở **hình** và **lời** của những món dùng chung:

1. Hơn mười món hai bên cùng có chỉ có một tấm ảnh, mà tấm đó cắt theo dáng của một bên: quần jean, quần tây, quần xếp ly, áo cổ lọ, cardigan, măng tô là dáng nữ; polo, bốt buộc dây là dáng nam.
2. Phụ kiện dùng chung cũng vậy: dây mặt tim, thẻ ảnh hồng, lắc đồng hồ vàng, trâm ngọc trai hiện ở bên nam; cà vạt và dây xích to hiện ở bên nữ.
3. 18 bộ nữ giống hệt bộ nam, 27 bộ nữ không có món nào của đồ nữ. Vài bộ khác có món nữ nhưng nằm khuất dưới áo khoác (khoác gió, jean đen, balo), nhìn ra vẫn như đồ nam.
4. Hình cẩm nang, hình cứu nguy, ảnh minh hoạ ở trang chụp đồ vẽ trên món của bên kia; lời các gu ở bên nam nhắc chân váy, nơ, kẹp tóc.
5. “Túi canvas sáng” là một chiếc túi xách tay quai ngắn. Bên nam có 29 bộ mang nó, 12 bộ trên người mẫu: trông như cầm túi của nữ.
6. “Hẹn màu chụp ảnh”: người khác giới trong nhóm được vẽ bằng dáng đồ của người đang dùng máy.

## Cách giữ cho đúng

- **Một mã món, mỗi bên một hình.** Dữ liệu chỉ ghi mã (`jean-blue`), hình chọn theo bên đang xem (`jean-blue-nam.webp`). Tủ đồ, bộ đã lưu, lịch mặc không phải đổi gì. Cỡ nằm trong `CUT`, `CUT_OPEN` (khoá `<mã>-nam`, `<mã>-nu`); dáng trắng để tô màu nằm trong `SIDE_FAMILY` của `lib/clothing-fit.mjs`.
- **Món mang dấu bên bằng `Symbol`** (`WORN`): `wornPiece(piece, who)`, `wearerCatalog(who, personal)`, `wearerPiece(id, who)`. Dấu này không đi vào JSON nên không lẫn vào dữ liệu lưu. Trang nào bày hình đồ thì lấy danh mục từ `wearerCatalog`, đừng dùng thẳng `CLOTHING_PIECES`.
- **Phụ kiện**: `EXTRA_SIDES` trong `content/clothing-extras.ts` ghi mẫu riêng của từng bên (hình, màu, lời dặn). Lấy bằng `clothingExtra(id, who)`, `wearerExtras(who)`, nhóm bằng `extraGroups(who)`. Cà vạt là của bên nam; bên nữ có nơ cổ đen và nơ cổ kẻ.
- **Lời**: gu có `side`, công thức có `side`, bước cẩm nang có `nam`, hình cứu nguy nằm trong `RESCUE_NAM`.
- **Bộ nữ**: bộ nào cũng có ít nhất một món của đồ nữ và không trùng bộ nam. Riêng bộ `office` giữ nguyên vì có ảnh người mẫu nữ mặc thật.

- **Túi canvas**: bên nam là túi đeo chéo vải bố (`canvas-cream-nam`), bên nữ vẫn là túi xách tay. Người mẫu nam trong Phối đồ đeo chéo, không cầm tay; túi chưa rõ kiểu của bên nam cũng vẽ bằng túi đeo chéo (`shape-bag-nam`). Ảnh túi người dùng tự chụp thì giữ đúng tấm đó.

Thêm món dùng chung mới thì tự hỏi: dáng này hai bên có mặc giống nhau không. Khác thì thêm hình thứ hai, đừng dùng chung một tấm.

## Khoá chống lẫn

`tests/clothing-sides.test.mjs` kiểm: mỗi món chung có đủ hình đúng cỡ của từng bên; dấu của bên không lọt vào dữ liệu; bộ mẫu, gợi ý theo ngày, công thức, gu, ảnh nhóm đều đúng bên; bên nam không có chữ váy, nơ, kẹp tóc, bên nữ không có chữ cà vạt; hình cẩm nang và cứu nguy có đủ bản nam.

## Hình làm lại

- 21 món dùng chung có hình thứ hai (18 món cho bên nam, 3 món cho bên nữ), 6 món nắn lại dáng ngay trên hình cũ. Nguồn là ảnh CC0 (`public/licenses/clothing-photos.txt`), phóng nét, nắn dáng và nhuộm màu trong xưởng ngoài kho mã.
- 9 phụ kiện, đôi guốc nam và túi canvas nam dựng bằng mô hình ba chiều của app.
- 33 bộ nữ phối lại: 30 bộ đổi món, 3 bộ chỉ đổi cà vạt thành nơ. Bên nam hai bộ đi biển đổi túi sang balo.
- 29 bộ người mẫu mặc thử dựng lại: bên nữ 12 bộ, bên nam 17 bộ (12 bộ đổi túi, còn lại đổi mặt dây, đồng hồ, quai guốc).
- 55 hình cẩm nang và cứu nguy, 4 ảnh minh hoạ ở trang chụp đồ, 4 ảnh xếp đồ của bên nam (đổi chiếc túi).
- Chỗ trống vẽ mờ ở trang chính và “Bảy ngày tới mặc gì”: bên nữ là chân váy, bên nam là quần.
