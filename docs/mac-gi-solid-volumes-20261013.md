# Mặc gì — album và thẻ treo có chiều sâu 3D

Tiếp tục từ v200. Giữ nguyên toàn bộ 12 sticker, gồm hình, chữ, màu, bộ chọn và các quy tắc CSS. Mã nguồn và CSS sticker đã được đối chiếu với v200, không thay đổi.

## Album bản phối

Album mở sẵn để thấy bản phối đang chọn. Bìa có vân vải, chữ in, đường may và góc bọc kim loại; gáy có vòng kim loại và các lớp giấy. Bìa dày 8 px và trang dày 4 px trong không gian CSS 3D: mặt trước, mặt sau cùng bốn mặt cạnh. Bìa mở quanh bản lề bên trái; lật trang để xem mặt ảnh hoặc mặt ghi chú.

- Xem bộ trước / tiếp theo, chọn trực tiếp một bộ theo tên, hoặc chuyển sang lưới ảnh hiện có.
- Ảnh dùng đúng selection của bộ đã lưu. Bộ tham khảo trùng hoàn toàn dùng ảnh tham khảo hiện có; bộ tự phối dùng các món thực tế đã chọn, bao gồm ảnh món cá nhân. Không tạo ảnh thử đồ giả.
- Mặt sau hiển thị tên, dịp, ghi chú và ngày đã chọn; bộ chưa chọn ngày ghi rõ “Chưa chọn ngày”. Ghi chú dài được xem nhanh trong trang; mở bản phối để xem và sửa đầy đủ.
- Mở bộ, chọn ngày mặc và xóa đều dùng các luồng hiện có: bảo vệ bản đang sửa, kiểm tra bản ghi khi lưu ngày, xác nhận xóa và hoàn tác.
- Bộ lọc tên / dịp / ngày và sắp xếp vẫn dùng được. Chọn bộ bằng ID nên tên trùng hoặc thay thứ tự không làm nút mở / ngày / xóa trỏ nhầm bộ.
- Khi bộ đang xem bị bỏ khỏi kết quả, chuyển an toàn sang bộ đầu tiên còn lại. Kết quả rỗng dùng trạng thái rỗng hiện có; không dựng bộ mẫu thay thế.

## Thẻ treo trong Tủ đồ

Thẻ dùng giấy có độ dày, mặt trước / sau, bốn mặt cạnh, khoen kim loại và dây treo nối đến một chốt cố định. Mặt trước hiển thị hình món, tên, màu và trạng thái đã ghi; mặt sau hiển thị ghi chú. Phân biệt rõ món cá nhân và mẫu tham khảo. Thẻ chỉ chứa các món khớp nhóm / trạng thái đang lọc.

Kéo ngang làm thẻ nghiêng và đung đưa quanh điểm treo, có lò xo và giảm chấn; thả tay để trở về. Dịch chuyển x/y/z luôn bằng 0 nên điểm treo không bị kéo khỏi chốt. Góc xoay có giới hạn; frame trễ không làm chuyển động văng ra. Mỗi đợt RAF dừng khi ổn định hoặc sau tối đa 450 ms kể từ tương tác cuối. Không có animation tự chạy lặp.

Cuộn dọc và kéo chéo giữ thao tác cuộn của trang. Chỉ capture pointer sau khi xác định ý định kéo ngang. Kéo thẻ không tự chọn món khác hoặc ghi trạng thái.

“Ghi trạng thái” cuộn đến và focus ô trạng thái của đúng ID món trong danh sách. Tên món không được ghép vào selector; hai món trùng tên vẫn được phân biệt. Món cá nhân có thêm nút sửa, mở trình sửa hiện có. Các lần mở, lật hoặc chọn xem không ghi dữ liệu.

## Khả năng truy cập và dữ liệu

Các nút hành động nằm ngoài mặt đang xoay, vùng chạm tối thiểu 44 px. Select giữ cỡ chữ 16 px. Mặt khuất dùng `aria-hidden` và `inert`; trang phía trong cũng ẩn khi đóng bìa. Có nhãn truy cập cho nút lật, mở, ngày, xóa và sửa. Tên dài xuống dòng hoặc rút gọn trong mặt xem nhanh.

Tắt hiệu ứng của Mặc gì và cài đặt giảm chuyển động của thiết bị đều dừng JS, hủy gesture và RAF. Bìa / mặt thẻ vẫn có thể đổi tức thời qua nút. Chuyển tài khoản khởi tạo lại album, thẻ treo và cách xem để không mang lựa chọn xem của người trước sang người sau.

Không đổi schema version 1, giới hạn dữ liệu, quyền đồng bộ hoặc audience của Site. Không tự tạo sự kiện, thông báo, ngày mặc hay trạng thái sở hữu.

## Kiểm tra

- 46/46 kiểm tra Mặc gì đạt; TypeScript và kiểm tra diff đạt.
- Kiểm tra số xác minh điểm treo cố định, góc có giới hạn, lò xo trở về vị trí nghỉ; kiểm tra cursor xác minh sắp xếp, xóa, tên trùng, một bộ, rỗng và 40 bộ.
- Smoke render 38 màn hình / biến thể ở hai theme với 604 nút có tên truy cập. Kiểm tra mặt trước / sau, bìa đóng / mở, dữ liệu thực, ảnh cá nhân và callback đúng ID.
- Toàn ứng dụng: 868/869 đạt. Lỗi cũ ở `checklist-outcomes-ui.test.mjs` liên quan chuỗi “Đã lưu 1 kết quả”; không thay mã Checklist.
- Chưa kiểm tra hình ảnh và thao tác chạm trực tiếp trên Safari/iPhone vì công cụ trình duyệt của môi trường không khả dụng. Kết quả trên là kiểm tra hàm, callback và render, không xác nhận cảm giác chuyển động hoặc bố cục trên thiết bị thật.
