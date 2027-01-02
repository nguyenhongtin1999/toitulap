# Bìa “Lựa chọn” trên đầu trang Mặc gì (02/01/2027)

Người dùng chọn mẫu **1231 “Bìa tạp chí”** trong mười lăm mẫu (1226 tới 1240) cho phần đầu trang, với ba yêu cầu: ấn tượng và chuyên nghiệp hơn, giữ nguyên kiểu chữ và màu sắc, thêm tiêu đề lớn “Lựa chọn”. Bìa thay cho câu “Hôm nay đi chơi, trời mưa 31°, thích mặc kiểu nào cũng được”. Trang chính và trang Đi đâu dùng chung.

## Trên bìa có gì

- Tên **Lựa chọn** to gần hết bề ngang, người mẫu đứng chen giữa hai chữ, tóc nhô khỏi mép thẻ.
- Người mẫu mặc đúng bộ đang gợi ý ngay bên dưới. Đổi ngày, buổi, trời, kiểu, bấm xem bộ khác hay chạm một món để đổi thử thì người mẫu thay đồ theo. Ở Đi đâu, vuốt tới thẻ nào thì mặc bộ của thẻ đó.
- Bốn viên chọn: buổi (vàng) bên trái; ngày (trắng), trời (cam), kiểu (xanh) bên phải. Góc trái là thành phố và giờ cập nhật dự báo. Lịch trong app gợi ra buổi nào thì có một dòng dưới đáy bìa.
- Không thêm nút nào. Người mẫu chỉ để nhìn, không nhận chạm; thỉnh thoảng chớp mắt, và liếc sang phía các viên khi vừa đổi một lựa chọn (`docs/mac-gi-guong-mat-20270102.md`).

## Cách dựng

- `components/clothing-front.tsx`: `ClothingFront`. Chữ ẩn nối các viên lại, nên trình đọc màn hình vẫn đọc thành một câu.
- `components/clothing-dresser.tsx`: `DresserFront` vẽ bằng đúng người mẫu của Phối đồ, luôn nhìn thẳng. Lướt nhanh qua nhiều bộ thì chờ 160 mili giây rồi mới vẽ bộ cuối; hình cũ đứng yên tới khi hình mới xong. Mất mạng hoặc trình duyệt không cho đọc canvas thì bày hình phẳng của bộ đó, không hiện câu báo lỗi.
- `app/clothing-now.css`, khối “1231, Bìa tạp chí”: tên và người mẫu đo bằng `--k` (một điểm của máy rộng 414) nên máy nào cũng đúng tỉ lệ. Viên chọn giữ cỡ chữ 19px, cao 38px, vùng chạm đủ 44px.
- Chữ trên viên trời viết ngắn để đứng một dòng: “chưa rõ trời”, “có thể mưa”, “ngồi máy lạnh”. Chữ chỉ xuống hai dòng khi màn hình rất hẹp.
- Bảng chọn mở ngay dưới viên. Lúc đó những viên nằm dưới bảng lui đi để mũi tên rõ; không vẽ dải màu che như ở trang Vali và Hẹn màu, vì dải đó đè lên người mẫu. Bảng dài thì trang nhích lên cho đủ chỗ; đóng bảng xong trang về lại chỗ cũ, để thấy trọn người mẫu vừa thay đồ và liếc sang.
- Lớp `cl-say` vẫn là thẻ tím nhạt chung với Vali và Hẹn màu; riêng bìa có thêm `cl-front`.

## Đã đo

- Lần đầu mở trang tải thêm chừng 90 KB cho người mẫu, kể cả các khung mắt, hình hiện sau khoảng 0,4 giây; máy chậm gấp bốn thì khoảng 1 giây. Đổi món chỉ tải thêm lớp của món đó.
- Đã thử ở bề ngang 414, 375, 360, 320, chữ lớn và rất lớn, sáng và tối, đồ nam và đồ nữ, chữ dài nhất của từng viên, lúc có lịch, lúc chưa có dự báo và lúc mất mạng: không viên nào đè nhau.
- Bìa cao hơn câu cũ 113px ở máy rộng 414, nên nút “Mặc bộ này” nằm thấp hơn chừng đó.

## Áo khoác gió xanh phối xám

Món này hay được gợi ý ngày mưa, mà trước đó lên người mẫu chỉ một màu xanh. Lớp `wind-blue` trong `public/clothing-assets/mac-do` được tô từ lớp `wind` (mũ và cầu vai xám, thân xanh, hai sọc ở gấu và cổ tay), ba góc cho cả nam và nữ, nên Phối đồ cũng đúng theo. Món mẫu nào có lớp mang đúng mã món thì người mẫu dùng lớp đó, không nhuộm.
