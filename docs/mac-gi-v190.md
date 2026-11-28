# Mặc gì — v190

Người dùng bác bỏ v189 vì giao diện còn xấu hơn bản trước. Bản này đổi lại hướng trình bày, không khôi phục toàn bộ phiên bản cũ hay bỏ các tính năng / dữ liệu đã thêm.

## Bố cục và ngôn ngữ thị giác

- Ảnh từng món trở lại làm hình ảnh chính, nhất quán với lookbook trước v189. Ảnh mặc chỉ còn trong mục mở rộng của chi tiết bộ.
- Một bộ nổi bật theo dịp đã chọn, kèm tông màu và nút Phối từ bộ này. Các lựa chọn khác ở hàng cuộn nhỏ hơn; không ưu tiên một bộ chỉ vì có ảnh người mẫu.
- Hai nguồn Gợi ý phối / Từ đồ của tôi là nút phân đoạn; nhóm dịp mặc là một hàng điều khiển.
- Tông xanh dùng cho điều hướng và lựa chọn, vàng thương hiệu cho thao tác chính; lavender và vàng nhạt chỉ dùng cho hai lối vào không gian riêng.
- Tủ đồ và Đã lưu hiện số liệu thực; thêm món vẫn là thao tác chủ động. Bản đang phối vẫn có lối tiếp tục.
- Điều kiện mặc và thời tiết gom trong khu mở rộng. Tông màu có dải màu; Chăm đồ, Chuẩn bị, Cẩm nang có ba lối vào gọn.
- Rút ngắn tiêu đề phụ và bỏ các dải nhãn tiếng Anh in hoa trên màn chức năng. Giữ chrome, Sáng/Tối và hệ thống icon của ứng dụng.
- Dock Khám phá / Phối đồ / Tủ đồ / Đã lưu; ba tiện ích nằm chung một cụm, giữ tìm kiếm, điều khiển và tất cả công cụ.
- Trạng thái trống, dữ liệu đang mở và xung đột không được thay bằng nội dung mẫu giả là dữ liệu người dùng.

## Phạm vi bảo toàn

Không sửa schema, ID bộ / món, kho ảnh, giới hạn, owner isolation, consent hay API lưu. Tủ riêng, ảnh món của người dùng, lọc loại trang phục, giặt / sẵn sàng, bản phối, ngày mặc, xuất dữ liệu, guard bản chưa lưu và thời tiết của v189 vẫn giữ nguyên. Không thay onboarding hoặc các trang khác.

## Kiểm tra

Kiểm tra SSR cho 20 màn / theme, tên điều khiển, ảnh thay thế, tủ riêng và trạng thái tải / xung đột. Kiểm tra CSS, màu chữ, kích thước chạm, bố cục hẹp và reduced motion ở cấp mã; không thay thế kiểm tra thị giác.

Toàn bộ suite: 842 / 843 đạt. Một thất bại đã có trước ở `tests/checklist-outcomes-ui.test.mjs` (nhãn “Đã lưu 1 kết quả”), ngoài phạm vi Mặc gì. Kiểm tra TypeScript, Mặc gì, account, bản sao và thời tiết tiếp tục chạy trong bước đóng gói.

Không có control-browser trong môi trường Sites; không khởi động preview hay dùng đường trình duyệt khác. Chưa kiểm tra trực tiếp bố cục, cuộn và thao tác trên Safari / iPhone.
