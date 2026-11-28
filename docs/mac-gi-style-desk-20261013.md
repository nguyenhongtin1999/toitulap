# Mặc gì — Style Desk, so sánh và mặc lại

Tiếp tục từ v198. Giữ nguyên toàn bộ 12 sticker, hình vector, chữ, màu, bộ chọn và hiệu ứng hiện tại. Đối chiếu mã sticker và các quy tắc CSS với source v198: không thay đổi.

## Thiết kế bổ sung

- **Polaroid:** khung ảnh sáng, phần ghi chú bên dưới và góc xoay nhẹ cho các bộ được đặt cạnh nhau. Ảnh vẫn dùng asset minh họa hiện có.
- **Nhãn vải:** nhãn chữ hình chữ nhật với đường chỉ và vân dệt nhẹ. Dùng để nhận diện A/B, món giữ lại và album; không thêm sticker mới.
- **Kẹp giấy:** chi tiết kim loại nhỏ trên khung giấy, không chặn nút hoặc nhận focus.
- **Giấy ghi chú gấp góc:** hai thẻ công cụ ở Style Desk và trạng thái trống của các kết quả lọc. Không dùng chuyển động lặp hoặc carousel tự chạy.
- Màu và chữ kế thừa theme sáng/tối. Các bố cục có quy tắc cho bề rộng dưới 325 px; nút và trường chọn giữ vùng chạm tối thiểu 44 px.

## So sánh hai outfit

Trong Lookbook, chọn tối đa hai bộ bằng nút “So sánh” trên mỗi thẻ. Khay chọn hiển thị tên bộ A/B, cho bỏ từng bộ và chỉ mở so sánh khi đủ hai bộ. Chọn bộ thứ ba không làm mất cặp đang xem.

Trang so sánh có hai ảnh Polaroid, phong cách, màu, dịp sử dụng, số món và số món đã ghi sẵn sàng/đang giặt/chưa ghi. Món chung tính từ các món thật trong danh mục; không tính lựa chọn “Không thêm” hoặc đếm thêm phần dưới của váy liền. Bảng các nhóm đồ dùng cấu trúc table với tiêu đề hàng/cột cho trình đọc màn hình.

“Phối bộ A/B” đi qua luồng thay bản phối hiện có, gồm xác nhận khi cần. Việc xem so sánh không tự sửa tủ hoặc lưu bản phối. Trang có nút trở về, khôi phục vị trí cuộn và focus theo cơ chế chi tiết hiện có.

## Mặc lại một món

Mở từ Style Desk hoặc Tủ đồ. Chọn nhóm áo/váy, phần dưới, lớp ngoài, giày hoặc túi; chọn món mẫu hoặc đồ cá nhân đã thêm.

- Kết quả tham khảo và bộ đã lưu chỉ gồm bộ thực sự dùng món đang chọn. Không suy đoán món tương tự từ ảnh hoặc màu của đồ cá nhân.
- Đồ cá nhân có ảnh được hiển thị đúng ảnh. Khi mở với áo cá nhân đang phối, ưu tiên tab bộ đã lưu.
- “Giữ món & mở Phòng phối” đưa món vào bản phối và giữ nhóm đó để thử các phần còn lại. Giữ nguyên tên, ghi chú, ngày mặc, tủ và bản phối đã lưu.
- Thay giữa váy liền và áo/phần dưới rời phải tạo đủ các phần chính. Không thay phần đối ứng đang được giữ. Khi chỉ dùng đồ sẵn sàng, không chèn thêm món chưa ghi hoặc đang giặt.
- Nếu món đang giặt, mở Chăm đồ và chọn đúng món trong danh sách đang giặt.
- Mở một bộ đã lưu hoặc thử bộ tham khảo vẫn dùng luồng xác nhận thay bản phối hiện có. Không có nút giả hoặc nút xóa/đổi ngày trong kết quả chỉ để mở bộ.

## Album đã lưu

Tìm theo tên, ghi chú, dịp hoặc ngày dạng ISO và ngày/tháng/năm. Tìm không dấu và nhiều từ; lọc theo dịp. Sắp xếp theo thứ tự lưu hiện có, ngày mặc đã chọn hoặc tên. Những bộ chưa có ngày nằm sau các bộ đã chọn ngày khi sắp theo ngày.

Số kết quả và dải ngày tính đúng tập đang lọc. Trạng thái không khớp có nút xem lại toàn album. Bộ lọc là trạng thái của phiên mở, không ghi vào dữ liệu tài khoản hoặc URL. Tìm và sắp xếp không làm đổi mảng bản phối gốc.

## Kiểm tra

- 37/37 kiểm tra Mặc gì đạt. Bao gồm mọi cặp bộ/món để kiểm tra việc giữ món, váy liền, khóa, đồ sẵn sàng, tìm bộ chứa đồ cá nhân và tìm/sắp xếp album không làm đổi dữ liệu gốc.
- Smoke render 26 màn hình/biến thể, 538 nút có tên truy cập, sáng/tối, ảnh cá nhân, trạng thái trống và các callback mới.
- TypeScript và kiểm tra định dạng diff đạt; bộ sticker và các quy tắc CSS sticker không thay đổi.
- Toàn ứng dụng: 859/860 đạt. Lỗi đã có ở `checklist-outcomes-ui.test.mjs`, liên quan chuỗi “Đã lưu 1 kết quả”; không thay mã Checklist.
- Chưa kiểm tra trực tiếp trên Safari/iPhone vì công cụ trình duyệt của môi trường không khả dụng. Cần xem lại khay so sánh khi cuộn, khung ảnh hai cột, nút trở về và focus trên thiết bị thật.

Không đổi schema version 1, giới hạn dữ liệu, ảnh hoặc bản phối. Các thao tác ghi dùng cơ chế tài khoản, bản nháp khi lưu lỗi và đồng bộ hiện có. Bản production được build qua quy trình Sites trước khi xuất bản; chỉ báo hoàn tất khi deployment trả về thành công.
