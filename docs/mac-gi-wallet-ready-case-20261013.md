# Mặc gì — ví thẻ chọn dịp và hộp trước khi đi

Tiếp tục từ v201. Giữ nguyên 12 sticker, album, thẻ treo, bộ mẫu màu và các thao tác đang có. Mã nguồn SVG, bộ chọn và mọi quy tắc CSS sticker đã đối chiếu với v201, không thay đổi.

## Ví vải ở Đi đâu

Phần chọn dịp trở thành ví vải cobalt có vân dệt, chỉ may, hai thành bên, lớp lót và nút bấm kim loại. Sáu thẻ giấy pastel tương ứng đúng sáu dịp hiện có. Thẻ có mặt trước, mặt sau và cạnh giấy trong không gian CSS 3D; thẻ đang chọn được rút lên trước, các thẻ còn lại xếp lệch phía sau.

“Gấp ví / Mở ví” xoay nắp quanh nếp gấp phía trên; thẻ thu vào hoặc trượt ra. Chọn dịp bằng sáu nút bên dưới, ví mở và đưa đúng thẻ lên. Nội dung ưu tiên lấy từ mục kiểm tra của dịp đang chọn. Các điều kiện nơi đến vẫn do người dùng chọn, không được trình bày như dự báo thời tiết.

Đổi dịp / điều kiện dùng callback và cơ chế lưu hiện có của Mặc gì. Bộ đã lưu theo dịp, gợi ý outfit và lượt tự kiểm tra cập nhật theo ngữ cảnh như trước. Gấp / mở ví chỉ đổi trạng thái xem, không ghi một kế hoạch hoặc tự thay bản phối.

## Hộp kim loại ở Chuẩn bị

Hộp có đáy, ba thành bên có chiều sâu, nắp hai mặt dày 6 px, bản lề, đinh tán và chốt. Lòng hộp chứa sáu ô biểu tượng tương ứng với sáu mục tự kiểm tra hiện có. Ô chuyển màu và dấu kiểm theo lựa chọn thật của người dùng.

Nắp xoay quanh bản lề phía trên. Mặt ngoài dùng kim loại sơn pastel, mặt trong mô phỏng kim loại xước; phản sáng thay đổi theo độ nghiêng. Bề mặt dùng profile lò xo / giảm chấn kim loại hiện có; ví dùng profile vải. Không tạo animation chạy lặp.

“Kiểm tra tiếp” tìm mục đầu tiên chưa đánh dấu, mở nắp và cuộn / focus đúng ô kiểm tra đó. Nút không tick thay người dùng. Khi đã đánh dấu đủ, nút bị vô hiệu hóa và trạng thái ghi rõ đây là những mục người dùng tự kiểm tra. “Bắt đầu lượt kiểm tra mới” dùng luồng xóa dấu kiểm chuẩn bị hiện có, không ảnh hưởng các dịp hoặc trạng thái Tủ đồ.

Các ô checkbox và nút chính luôn nằm ngoài hình hộp đang xoay. Đóng nắp không làm mất khả năng đọc, kiểm tra hoặc thay đổi dấu kiểm. Sticker “ready”, thanh số mục và các liên kết Soạn đồ nhanh / Lịch vẫn giữ nguyên.

## Chuyển động, dữ liệu và khả năng truy cập

Hai vật thể dùng các mặt và cạnh DOM / CSS 3D, không dùng ảnh vật thể phẳng làm mô hình. Khi rê chuột hoặc nhấn, bề mặt phản ứng bằng hệ khối lượng, lò xo và giảm chấn hiện có. Các bước số và góc có giới hạn; mỗi đợt RAF dừng khi ổn định hoặc sau tối đa 450 ms kể từ tương tác cuối. Nắp / thẻ dùng chuyển động hữu hạn dưới 0,5 giây.

Hình vật thể là phần trang trí có `aria-hidden`; các nút bên ngoài mang tên và trạng thái thật. Vùng chạm tối thiểu 44 px. Chế độ giảm chuyển động trong Mặc gì và của thiết bị dừng JS và transition, vẫn đổi trạng thái tức thời qua nút. Focus “Kiểm tra tiếp” dùng cuộn tức thời khi giảm chuyển động được bật.

Mỗi vật thể khởi tạo lại khi đổi tài khoản. Không thêm schema, trường lưu, ảnh upload, dữ liệu sở hữu hoặc ngày mặc; dùng `occasion`, `weather` và `checks.prepare` hiện có. Bản v188 vẫn hợp lệ. Giữ nguyên cơ chế bản nháp, consent và conflict của Mặc gì cùng audience của Site.

## Kiểm tra

- 49/49 kiểm tra Mặc gì đạt. TypeScript và kiểm tra diff đạt.
- Smoke render 74 màn hình / biến thể Sáng/Tối với 934 nút có tên truy cập. Bao gồm sáu dịp, ví mở / đóng, hộp mở / đóng và dấu kiểm rỗng / một phần / đầy đủ.
- Kiểm tra callback đổi đúng dịp / điều kiện, mở nắp không sửa dữ liệu, dấu kiểm dùng đúng nhãn và mục tiếp theo bỏ qua nhãn không hợp lệ. Tọa độ thẻ hữu hạn và nằm trong giới hạn.
- Toàn ứng dụng: 871/872 đạt. Lỗi cũ của `checklist-outcomes-ui.test.mjs`, liên quan chuỗi “Đã lưu 1 kết quả”; không chỉnh Checklist trong lần này.
- Chưa kiểm tra hình ảnh, hiệu ứng 3D và thao tác chạm trực tiếp trên Safari/iPhone vì công cụ trình duyệt của môi trường không khả dụng. Các kiểm tra trên không thay thế kiểm tra trên thiết bị thật.
