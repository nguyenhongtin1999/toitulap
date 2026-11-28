# Mặc gì — khay mẫu vải và hộp thẻ nhiều màu

Tiếp tục từ v206. Hai phần mới ở Tông màu và Cẩm nang, tập trung vào bề mặt vải, nhựa màu, giấy dày và chi tiết kim loại. Giữ nguyên bộ 12 sticker, hình SVG và toàn bộ quy tắc CSS sticker cũ; chỉ thêm cách đặt sticker Chơi màu trong khay mới.

## Tông màu

- Khay nhựa 3D có nền lót, thành bên, cạnh trước và ba miếng mẫu vải hai mặt dày 4 px. Miếng đang chọn nâng lên 14 px và xoay nhẹ, có đường chỉ, vân dệt, bóng tiếp xúc và dấu chọn.
- Bốn màu vỏ: lilac, mint, coral, xanh trời; mỗi màu có sắc cạnh và lớp lót riêng. Đổi màu vỏ chỉ đổi giao diện của vật thể trong phiên mở, không đổi màu đồ.
- Chọn một màu tìm các món cùng màu trong dữ liệu người dùng đã ghi vào Tủ đồ. Chỉ lấy trạng thái Sẵn sàng/Đang giặt, bỏ các món “không thêm”, món không còn trong catalog và món chưa ghi.
- Món Sẵn sàng mở luồng giữ món để phối tiếp, dùng nguyên quy tắc giữ món, váy liền và hạn chế đồ sẵn sàng. Lỗi ghép do khóa hoặc thiếu món được hiển thị trên trang. Món Đang giặt chuyển đến đúng ID trong Chăm đồ; không tự ghi trạng thái.
- Có trạng thái trống và đường mở Tủ đồ. Ảnh không được dùng để suy đoán màu hay chất liệu.
- Thêm bốn bảng màu: Cobalt/trắng ngà/xám; Denim/đỏ trầm/trắng; Olive/navy/trắng ngà; Xanh nhạt/bạc/đen. Tổng cộng 10 bảng màu; sáu bảng cũ giữ nguyên ID và nội dung. Mọi mã màu và bộ tham khảo đều có trong catalog hiện tại.
- Bộ mẫu có chốt hiện tại vẫn giữ. Tổng độ xòe giới hạn 77,5° khi số mẫu tăng, thay vì giãn rộng thêm trên màn hình nhỏ.

## Cẩm nang

- Hộp thẻ có thân nhựa màu, cạnh dày, bảng tên kim loại và đinh tán. Thẻ đang chọn là giấy hai mặt; ba thẻ phía sau dùng hồng, mint và xanh tím. Có bốn màu vỏ giống khay.
- Hộp dùng đúng danh sách sau tìm kiếm/bộ lọc. Trước/tiếp và bộ chọn thẻ giữ ID, không dùng vị trí cũ để mở nhầm bài khi bộ lọc thay đổi. Một thẻ thì các nút chuyển bị vô hiệu hóa; kết quả trống giữ trạng thái tìm kiếm hiện có.
- “Đọc n bước” mở đúng chi tiết với đường trở về hiện tại. “Mở công cụ” đi thẳng đến công cụ gắn với hướng dẫn. Không tự thực hiện bước hay ghi việc hoàn tất.
- Có chế độ Lưới để đọc nhiều mục cùng lúc. Thẻ trượt lên ngắn; phần dưới nằm trong khe và được mặt trước hộp che, không xuyên ra đáy.

## Kiểm tra và giới hạn

- 64/64 kiểm tra Mặc gì đạt; TypeScript và diff đạt.
- Kiểm tra màu dựa trên dữ liệu khai báo, không suy đoán sở hữu từ ảnh; phân biệt Sẵn sàng/Đang giặt và bỏ món tùy chọn rỗng.
- Kiểm tra mã màu, tham chiếu outfit, độ tương phản nhãn trên bốn màu vật liệu, lựa chọn màu vỏ và callback đúng ID.
- Kiểm tra góc quạt ở 1/6/10/20/100 mẫu; kiểm tra thẻ còn nằm trong khe ở cả trạng thái vào và kết thúc chuyển động.
- Smoke render toàn Mặc gì và hai vật thể ở các bảng màu, màu vỏ, Sáng/Tối và hộp/lưới. Đây là kiểm tra HTML/callback, không phải kiểm tra bố cục qua trình duyệt.

Không đổi schema, dữ liệu, quyền truy cập Site, tài nguyên ảnh hoặc thư viện. Các bề mặt dùng hệ lò xo hiện có; chuyển động chọn thẻ/mẫu màu hữu hạn và hỗ trợ giảm chuyển động của app/thiết bị. Chưa kiểm tra trực tiếp hiển thị và thao tác trên Safari/iPhone do thiếu công cụ control-browser.
