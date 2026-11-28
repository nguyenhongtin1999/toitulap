# Mặc gì — xây lại toàn bộ v191

Người dùng bác bỏ v188, v189 và v190; yêu cầu xây dựng và thiết kế lại toàn bộ trang. Không tiếp tục chỉnh trang gợi ý v190. Hệ trình bày mới lấy thẻ kính / pastel, lối vào rõ và mật độ đọc ngắn của Sự Cố trong chính ứng dụng làm chuẩn.

## Những màn đã xây lại

- Màn chính: thẻ chọn bộ theo buổi sắp tới, bốn lối vào chính, hai widget tông màu / chăm đồ, bản đang phối, ảnh cảm hứng, thời tiết và hướng dẫn ngắn. Không còn bộ nổi bật dạng split-card của v190.
- Lookbook: thẻ ảnh liền khối với chú thích và ghim ở chân thẻ; tìm kiếm, dải phong cách và bộ lọc theo dịp / đã ghim.
- Phối đồ: khu xem trước, năm nhóm món, giữ món khi đổi nhanh, bộ chọn trực quan, một lựa chọn bằng danh sách cho nhóm đang mở; tên / ngày / ghi chú ở khu mở rộng.
- Chọn theo dịp: sáu thẻ hoàn cảnh, loại trang phục, điều kiện do người dùng chọn, hai nguồn thư viện / tủ và gợi ý thực từ từng nguồn.
- Tủ đồ: lọc nhóm / trạng thái, thẻ món riêng, thêm / sửa / bỏ có xác nhận, trạng thái sẵn sàng / đang giặt. Danh mục mẫu và các trạng thái cũ được giữ riêng, không biến mẫu thành sở hữu tự suy đoán.
- Đã lưu: bản phối theo ảnh xem trước, ngày mặc sửa được, bộ đã ghim, xuất dữ liệu, bỏ bản phối và hoàn tác.
- Tông màu: một bảng màu đang chọn với bộ liên quan và thư viện sáu bảng; không còn sáu khối nội dung dài nối tiếp.
- Chăm đồ: nhóm chăm đồ, hướng dẫn từng bước, nguồn và lối mở Giặt đồ.
- Chuẩn bị: tiến độ của các mục tự đánh dấu, kiểm tra theo bộ thật, mở Lịch / Soạn đồ nhanh. Không tự xác nhận đã chuẩn bị xong ngoài đời.
- Cẩm nang: tìm kiếm, nhóm nội dung, thẻ mẹo và hướng dẫn ngắn.
- Chi tiết outfit và cẩm nang: màn nội dung đầy đủ, không nằm trong hộp thoại. Trở về phục hồi nguồn mở / vị trí cuộn; hộp xác nhận đổi bộ không làm mất màn chi tiết phía sau.
- Tìm kiếm, điều khiển, bộ chuyển công cụ, các hộp xác nhận và biểu mẫu thêm món dùng chung hệ trình bày mới. Hai tiện ích nổi và dock Mặc gì / Phối đồ / Tủ đồ / Đã lưu.

## Hình ảnh và dữ liệu

Ảnh từng món của bộ mẫu chỉ dùng trong xem trước khi cả năm ID chọn khớp chính xác một preset. Bộ tự ghép hiển thị từng món và tên món; ảnh người dùng được giữ đúng nguồn, món không có ảnh dùng hình minh hoạ, không giả nhận diện / thử đồ. Ảnh mặc v189 còn trong mục mở rộng của chi tiết, ghi rõ là người mẫu tham khảo.

Không sửa schema, API, consent, tài khoản, ID preset / món, ảnh đã lưu hay giới hạn. Lưu local, đồng bộ tự chọn, guard bản chưa lưu, xung đột, xuất, khôi phục và thời tiết vẫn dùng cơ chế hiện có. Các hộp chứa dữ liệu không hiển thị khi đang mở dữ liệu hoặc còn xung đột. Dùng gợi ý từ tủ giữ chế độ đổi bằng món sẵn sàng; đổi bộ đang phối vẫn cần xác nhận.

Không thay các trang khác, quyền truy cập Site, onboarding hoặc thương hiệu.

## Kiểm tra

- SSR 20 trạng thái màn / theme; dữ liệu đang tải, xung đột, tủ riêng và bản phối cũ.
- Điều khiển có tên truy cập, ảnh có mô tả; nội dung chi tiết / hướng dẫn nằm ngoài dialog.
- Callback sử dụng outfit, đánh dấu từng món, trở về và công cụ của 20 hướng dẫn đều là thao tác chủ động; render không tự thực hiện.
- Xem trước khớp preset đúng ID, bộ tự ghép không nhận ảnh preset khác; ảnh riêng không bị đổi thành ảnh thư viện.
- CSS, màu chữ, bố cục hẹp, thao tác chạm, reduced motion, khu đóng / mở; kiểm tra TypeScript và build.
- Toàn bộ suite giữ 842 / 843 đạt. Một lỗi cũ ở `tests/checklist-outcomes-ui.test.mjs`, nhãn “Đã lưu 1 kết quả”, ngoài phạm vi Mặc gì.

Không có control-browser trong môi trường Sites. Không khởi động preview, cài trình duyệt hay dùng đường điều khiển khác; kiểm tra thị giác / cuộn / thao tác trực tiếp trên Safari hoặc iPhone chưa được thực hiện. Kiểm tra mã không được xem là nghiệm thu thị giác.
