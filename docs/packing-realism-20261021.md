# Soạn đồ: vật liệu và mô phỏng vali

Bản này tiếp nối mô hình 3D v380. Vỏ vali có các tiết diện bo liên tục, lớp lót dệt, đường viền, răng và đầu khoá kéo, bảo vệ góc, cùng bốn cụm bánh xe cũ. Các vật dụng được dựng lại theo 20 loại có trong bộ nhận dạng nguồn; ảnh trong thanh chọn và màn giới thiệu được xuất trực tiếp từ cùng mô hình bằng `node scripts/render-packing-assets.mjs`. Không dùng ảnh phẳng thay vật thể 3D.

Chất liệu cotton, denim, nylon, da, nhựa, cao su và kim loại dùng bề mặt khác nhau. Các bản đồ nhỏ được tạo cục bộ và giải phóng cùng mô hình. Ánh sáng phản chiếu lấy từ RoomEnvironment/PMREM của Three, không tải HDR hoặc nội dung người dùng ra ngoài.

`cannon-es@0.20.0` dùng mét, kilôgam, giây; mô hình hiển thị dùng centimét. Vật được nâng qua mép rồi thả theo trọng lực -9,81 m/s², bước 1/180 giây. Hai nửa vali có sàn và thành va chạm; vật có khối lượng, ma sát và độ nảy riêng. Va chạm vật dụng dùng hộp bao theo kích thước mesh và tâm thực tế, không phải va chạm tam giác chi tiết. Vải có nếp gấp, đường may và đáp ứng đàn hồi giảm chấn trên các đỉnh độc lập khi hạ xuống; đây là xấp xỉ vải gấp, chưa phải mô phỏng vải tự va chạm đầy đủ.

Khi đóng và dựng vali, đồ đã ổn định được giữ theo nửa vali bằng dây/ngăn. Nút Rung nhẹ chỉ tác động mô phỏng. Không có vòng lặp khi đứng yên, không cập nhật vật lý trong nền. Nội dung được giải ổn định khi rời vùng nhìn, mở hộp thoại, giảm chuyển động hoặc chuyển tab. Mất ngữ cảnh WebGL dùng lại giao diện SVG hiện có và cho thử lại.

Danh sách Soạn đồ vẫn là nguồn duy nhất. Không có bản lưu vật lý hay schema mới; xoay, thu phóng, chọn ngăn và rung không đánh dấu xếp. Mỗi loại có một vật đại diện; nhãn số lượng vẫn tính tất cả bản ghi hợp lệ. Minh hoạ không tính sức chứa hay đánh giá an toàn của đồ thật. Các thay đổi bên ngoài, hoàn tác và đổi chuyến đi được đối chiếu với nguồn.

Kiểm tra gồm trọng lực độc lập khối lượng, chặn xuyên đáy với frame trễ, hai nửa vali, 20 loại cùng va chạm/ổn định, biến dạng và hồi phục vải, lựa chọn không đặt lại vị trí, chuyển chuyến, nguồn/lưu một lần, xoay/thu phóng, mất WebGL và dọn tài nguyên. Kiểm tra ảnh offline dùng các tam giác và bộ đệm độ sâu thực; ánh sáng xấp xỉ, không thay cho kiểm tra PBR/WebGL trên iPhone thật.

## Khắc phục phản hồi không thấy thay đổi (v382)

Đã đối chiếu Sites: v381 được triển khai thành công. Chưa có bằng chứng về phiên bản thực tế hoặc khả năng WebGL trong phiên iPhone của người dùng, nên không kết luận trình duyệt của họ bị cache hoặc lỗi GPU. Hai hạn chế có thể xác nhận từ mã: hình dáng/màu vỏ khi đóng còn quá giống v380, và đường SVG dự phòng chưa được đổi thiết kế.

Bản sửa dùng chung bảng màu ngà/graphite và gân ngang cho mô hình, SVG dự phòng và ảnh bìa. Ảnh của bản mới nằm trong `/packing-items/realistic-v2/`, tránh tái sử dụng URL ảnh cũ. Thanh chọn có ảnh lớn hơn. Nút Xem gần tách một mesh vật dụng để xoay và thu phóng, giữ camera vali trước đó khi trở lại, không thêm bản ghi hoặc dấu xếp; khi không có GPU, chế độ này dùng ảnh xuất từ cùng mesh.

PMREM/RoomEnvironment là lớp phản chiếu bổ sung. Lỗi tạo render target của lớp này được xử lý riêng để mô hình vẫn dùng ánh sáng có sẵn, thay vì làm toàn bộ 3D thất bại. Kiểm tra nguồn, camera, inspect và mô phỏng lỗi phản chiếu đã được chạy; chưa kiểm tra GPU hoặc trình duyệt iPhone thực.

## Màu và trang trí vali (v383)

Thêm bảng Màu & trang trí theo cách trình bày của máy giặt: 12 màu, gồm 8 màu máy giặt, ngà nguyên bản, navy, graphite và bạc kim; 6 mẫu Nguyên bản / Vườn hoa / Y2K Pop / Lượn sóng / Confetti / Caro retro. Dùng lại danh mục và SVG mẫu gốc của máy giặt, không thay đổi chức năng hay lựa chọn đã lưu của máy giặt.

Lựa chọn nằm trong khóa `ttl-packing-case-look-v1` trên thiết bị; có Đặt lại, kiểm tra ID và cập nhật giữa các nơi hiển thị. Không thêm trường vào danh sách, hồ sơ tài khoản hoặc bản ghi chuyến đi. Khi đổi màu/mẫu, hình học, camera, đồ đã xếp và trạng thái vật lý giữ nguyên.

3D dùng hai vật liệu vỏ riêng. Hai mặt ngoài và từng gân có UV phẳng theo cùng tọa độ vỏ, nên hình in liên tục qua các gân và theo đúng nửa vali khi mở/đóng. Hoa văn SVG cục bộ được giải mã vào bitmap CanvasTexture 512 × 696; không tải ảnh bên ngoài. Vàng và bạc đổi cả metalness/roughness và có điểm sáng. Bộ đệm giữ tối đa 3 texture; kết quả trễ không thay lựa chọn hiện tại và được giải phóng khi mất ngữ cảnh hoặc đóng trang.

Hình dự phòng và ảnh giới thiệu khi đã chọn kiểu riêng dùng cùng màu/SVG mẫu hiện tại. Kiểm tra gồm 72 cách phối, UV trên hai mặt và các gân, khối lượng/trạng thái đồ không đổi, lưu/mở lại/đặt lại, tách riêng với máy giặt, mất/khôi phục WebGL, kết quả giải mã trễ và giới hạn bộ đệm. Ảnh QA dựng trực tiếp từ các mesh và cùng mẫu SVG; ánh sáng là xấp xỉ. Chưa kiểm tra GPU/iPhone thật.
# Vỏ vali đúc liền

Hai ảnh IMG_2744/2745 cho thấy các tấm góc vuông rời và các thanh gân ngang làm vali có cảm giác lắp từ khối hộp. Bản này bỏ hoàn toàn các tấm góc cùng miếng ốp sau, thay cả hai mặt ngoài bằng bề mặt bo có năm gân dọc đúc liền. Gân thu dần vào hai đầu; mặt sau có rãnh cho ống tay kéo. Biên dạng thuần nằm trong `packing-case-shell.mjs` để hình dự phòng dùng cùng hướng gân. UV theo toàn mặt 36 × 49 cm giữ hoa văn liền khi đổi màu, mở nắp và xoay.

Tay kéo nhỏ hơn, hai ống kim loại đi vào ống lồng; tay xách có chân gắn và đệm tối. Bốn cụm bánh giữ vị trí, bán kính và mặt tiếp xúc sàn cũ nhưng lốp chuyển sang hình tiện bo, thêm moay-ơ, càng và trục nhỏ. Khóa số và bảng tên được thu gọn. Ánh sáng studio bớt phẳng, bóng mặt đất nhạt và ngắn hơn; không thêm HDR hay ảnh bề mặt từ bên ngoài.

Ảnh bìa `/packing-items/realistic-v2/suitcase-sculpted-v3.png` được xuất lại từ chính mesh mới, dùng URL mới để tránh ảnh cũ trong cache. Hình dự phòng cũng có gân dọc và bóng mềm; trục chuyển sắc vuông góc với hướng chiếu của gân để không xuất hiện những mảng sáng ngắn khi đứng. Màu đã lưu, mẫu trang trí, cơ chế đứng → hạ → mở / đóng → đứng, camera, vật lý và dữ liệu soạn đồ giữ cùng cơ chế.

Kiểm tra: hình học liên tục/normal/UV, 4 bánh và các góc nhìn, 72 phối màu và mẫu, mất/khôi phục 3D, lưu và đặt lại kiểu, xếp/lấy đồ và vật lý. Renderer CPU được dùng để nhìn silhouette và hoa văn; ánh sáng chỉ xấp xỉ. Trình duyệt cloud ở lượt này không khởi tạo được WebGL2 sau một lần thử lại; chỉ kiểm tra được giao diện/SVG thực, chưa xác minh hình WebGL trên iPhone thật. Các kiểm tra vật lý phải chạy tuần tự: Cannon có giới hạn thời gian thực trong bước catch-up nên có thể chưa ngủ sau đúng số frame khi nhiều tiến trình tranh CPU.
