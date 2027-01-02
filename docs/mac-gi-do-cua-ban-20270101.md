# Người mẫu mặc đồ của bạn (01/01/2027)

Mở **Phối đồ** là thấy một người mẫu mặc bản phối đang mở: món trong tủ được nhuộm đúng mã màu đã ghi ở Tủ đồ hay Điểm danh. Bảng dán và Vuốt hàng vẫn còn nguyên, bấm nút ở góc trên để đổi qua lại. Trang chính của Mặc gì không thêm nút nào.

## Trang này làm gì

- Chưa phối bao giờ mà tủ đã có áo và phần dưới: người mẫu mặc sẵn bộ hợp nhất ghép từ đồ trong tủ. Đã chọn món nào rồi thì giữ nguyên bản đang mở.
- Tủ chưa đủ một áo và một phần dưới: giữ nguyên khung đó, người mẫu là bóng nhạt, có lời mời Điểm danh và ba bộ mẫu thử được ngay.
- Ba hình nhỏ là ba bộ khác ghép từ tủ. Chạm là mặc, lùi lại được bằng nút quay lại một bước.
- Dưới hình là từng món với chấm màu; bấm Đổi thì hàng món mở ra ngay tại chỗ. Áo khoác và túi thêm được từ đây.
- **Sơ vin**: trang tự chọn theo món (chân váy, sơ mi với quần đứng thì nhét gấu; quần jean thì thả ngoài), người dùng đổi được. Đổi áo hay phần dưới thì trang tự chọn lại. Không lưu lựa chọn này.
- Vuốt ngang hoặc bấm nút tròn để xem ba góc: trước, chéo, sau.
- Món tự chụp lên người mẫu theo dáng và màu đã ghi; hình in trên vải chưa hiện, trang nói rõ điều đó. Túi cầm tay thì dùng chính ảnh bạn chụp.
- Phụ kiện của bộ vẫn xem ở Bảng dán.

## Hình được ghép thế nào

Không có hình dựng sẵn cho từng bộ. Mỗi **dáng** đồ là một lớp chưa nhuộm, dựng trên cùng một người đứng yên; máy của người dùng chồng các lớp lại và nhuộm màu. Không gửi gì đi đâu, không lưu gì xuống máy.

- `public/clothing-assets/mac-do/<nam|nu>/<dáng>-<góc>.webp`: mỗi tệp là một ảnh ghép nhiều ô xếp dọc.
  1. Ô chính, đúng cỡ: độ sáng của vải (hoặc màu thật với món có hoạ tiết), kênh trong suốt là độ phủ.
  2. Ô nửa cỡ bên trái: khoảng cách tới máy ảnh (0 là 4,25 m, 255 là 5,15 m). Bên phải: ánh bóng, phần không đổi theo màu.
  3. Nếu có cờ 1: ô nửa cỡ đánh dấu phần ống tay.
  4. Nếu có cờ 2: ô đúng cỡ đánh dấu chỗ nhìn thấy mặt trong của vải.
- `content/clothing-dresser.generated.ts`: bảng kê do xưởng dựng sinh ra, không sửa tay. `DRESSER_KIT` ghi khung và cờ của từng góc, cùng độ sáng và độ bóng đo ở giữa món; `DRESSER_GRIP` ghi chỗ nắm tay cầm quai túi; `DRESSER_FACE` ghi các khung mắt để chớp và liếc (`docs/mac-gi-guong-mat-20270102.md`).
- `lib/clothing-dresser.mjs`: phép ghép, chạy được bằng Node.
  - Màu: `dyeOf` tìm độ nhuộm sao cho phần vải sáng trung bình hiện đúng mã đã ghi. Cùng một đường tông với hình 88 bộ.
  - Thứ tự: mỗi điểm ảnh lấy lớp gần máy ảnh nhất. Các món thả vải riêng nên có thể lẹm vào nhau vài xăng-ti-mét; `LEAD` cho món mặc ngoài được ưu tiên đúng chừng đó.
  - Mặt trong của vải (lưng áo sau gáy, lòng ống tay) nằm sau mọi lớp khác; riêng lòng áo khoác ở gần hơn cánh tay thì che cánh tay.
  - Mặc áo khoác có tay thì bỏ ống tay của áo trong; sơ mi khoác tay ngắn thì tay áo dài ở trong vẫn thấy; gile thì vai áo trong thấy trọn.
  - Áo trong hay quần phồng hơn món ngoài (tới 34 điểm ảnh) thì món ngoài được nối rộng ra cho ôm trọn, không để hở hay lòi vải. Quanh cổ thì cổ áo trong được lộ ra.
  - Sơ vin: phần áo nằm dưới cạp luôn bị quần hay váy che, kể cả khi áo phồng ra trước.
  - Quần dài (và quần đi với áo dài) trùm lên giày và cổ chân khi gấu chỉ nằm sau mũi giày một chút; nhìn từ sau thì trùm kín gót. Váy, quần ngắn thì để hở chân.
  - Quai túi đeo chéo và ba lô luôn nằm ngoài thân áo khoác, nhưng ống tay che được quai. Ngón tay nắm trước quai túi cầm tay thì nằm trên cùng.
  - Ngọn tóc chạm vai chuyển dần từ trước ra sau trong khoảng bốn xăng-ti-mét, mép tóc không vỡ. Tóc xoã ra ngoài cổ áo; áo có mũ thì tóc nằm trong mũ.
  - Bóng của món ngoài lên món trong tính ở cỡ một phần tư.
- `lib/clothing-dresser-kit.mjs`: món nào dùng lớp nào. Món mẫu có hoạ tiết dùng bản màu thật mang đúng mã món; món tự thêm dùng dáng của món mẫu “giống” nó rồi nhuộm.
- `components/clothing-dresser.tsx`: thử đọc lại một ô màu trước (trình duyệt chống theo dõi có thể trả điểm ảnh giả, khi đó bày hình phẳng), rồi tải, giải nén (giữ chừng bốn mươi tệp gần nhất), vẽ lên canvas. Mất mạng thì bày hình phẳng và có nút thử lại.

Một bộ ở một góc tải khoảng 55 đến 120 KB, thường gặp nhất là 80 KB. Hình góc trước hiện xong mới tải sẵn hai góc còn lại và ba hình nhỏ. Cả hai người mẫu có 165 dáng, mỗi dáng ba góc, tổng cộng chừng 7 MB nằm trên máy chủ; máy của người dùng chỉ tải những món đang mặc.

## Khi thêm món hay thêm dáng

- Món mẫu mới cùng dáng với món đã có và không có hoạ tiết: chỉ cần ghi nó vào đúng nhóm trong `FAMILIES` của `lib/clothing-fit.mjs`, người mẫu mặc được ngay.
- Dáng mới hoặc món có hoạ tiết (`print: true`): phải dựng thêm lớp trong xưởng rồi chạy lại bước xuất. Chưa có thì trang dùng dáng gần nhất (`NEAR`) và nói rõ.
- Món phối nhiều màu mà dáng đã có (như `wind-blue`, tô từ `wind`): chỉ cần thêm lớp màu thật mang đúng mã món, không cần đổi mã nguồn. Trong xưởng là tệp `phoi_gio.py`; sau mỗi lần chạy `xuat_do.py` thì chạy lại tệp này.
- Xưởng dựng (Blender) nằm ngoài kho mã này. Lưới da của người mẫu trong các lớp bỏ hẳn phần thân luôn nằm dưới quần áo.
- `tests/clothing-dresser.test.mjs` kiểm: bảng kê khớp tệp, món nào cũng có dáng, màu nhuộm đúng mã, thứ tự chồng lớp, và đường đi trên trang.

## Nguồn

Cơ thể mẫu lấy từ dữ liệu MakeHuman, CC0 1.0 (`public/licenses/clothing-figures.txt`). Quần áo, giày, tóc dựng riêng theo ảnh từng món của app.
