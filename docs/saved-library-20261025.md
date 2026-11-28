# Đã lưu · không gian tìm lại nội dung

## Vấn đề và thay đổi

Mục Đã lưu trong Cài đặt và hoạt động trước đây chỉ đọc dấu lưu lối tắt công cụ và hướng dẫn sự cố. Nó không phản ánh Bộ sưu tập, Checklist và các dấu yêu thích hiện có trong các mini app.

Đã lưu nay là một phép tổng hợp chỉ đọc trên các nguồn hiện hành. Không tạo một kho bản sao, không chuyển dữ liệu, không thay đổi cấu trúc dữ liệu tài khoản.

- Thư mục đang sử dụng và nội dung của chúng; thư mục trong thùng rác được loại khỏi danh sách.
- Lối tắt công cụ, hướng dẫn Sự Cố và Cẩm nang đã lưu từ trước.
- Checklist mẫu hoặc tự tạo đã được đánh dấu lưu.
- Công thức yêu thích trong Ăn uống; phối đồ được ghim và bộ phối do người dùng giữ trong Mặc gì.
- Hướng dẫn Thú cưng đã lưu, chuyến đi đã giữ trong Soạn đồ, bản nháp biểu mẫu trên thiết bị.
- Nội dung Khám phá đã lưu của thành viên, qua API hiện hành, có phân trang và kiểm tra chủ tài khoản.

Chỉ nội dung đã được lưu/giữ mới tự xuất hiện. Việc, nhật ký, hồ sơ sức khoẻ hoặc mọi bản ghi riêng tư khác không tự động trở thành dấu lưu; chúng có thể được liên kết khi người dùng chủ động giữ vào thư mục.

## Hành vi

Một tham chiếu gốc xuất hiện một lần dù có mặt ở nhiều thư mục và được đánh dấu yêu thích. Tên và trạng thái hiện tại được lấy từ bộ phân giải nội dung Bộ sưu tập. Ghi chú/tệp/ảnh được tạo độc lập trong thư mục vẫn là các mục riêng.

Bộ lọc gồm loại nội dung, nguồn mini app, từ khoá có/không dấu và sắp xếp. Thư mục dùng lại hình dạng, màu và chuyển động đã có. Mở một mục đi đến nội dung gốc; nội dung nội tuyến mở thư mục chứa nó. Mục “Giữ thêm” cung cấp bảng chọn nguồn và danh mục lối tắt.

Menu mỗi mục phân biệt dấu lưu của từng nguồn với liên kết trong thư mục. Bỏ dấu yêu thích không xoá nội dung gốc hoặc liên kết ở các thư mục. Bộ phối, chuyến đi và bản nháp không có nút xoá từ màn hình tổng hợp này. Bài viết cộng đồng mở trong Khám phá; chưa thêm chúng vào Bộ sưu tập vì mô hình nguồn hiện tại chưa hỗ trợ bài viết cộng đồng.

Danh sách dấu lưu cũ được bảo toàn, kể cả ID chưa nằm trong danh mục hiện tại. Dữ liệu không đọc được không bị thay bằng mảng trống khi ghi. Lỗi ghi, dữ liệu cần chọn bản và nguồn gốc không còn được hiển thị để kiểm tra. Nội dung Khám phá được giới hạn theo tài khoản, có huỷ yêu cầu khi đổi chủ tài khoản và vô hiệu hoá lượt đọc cũ sau khi bỏ lưu thành công.

Nút giữ nội dung trên thanh tiêu đề mini app tiếp tục được ẩn theo lựa chọn trước đó của người dùng.

## Kiểm tra

40 kiểm tra tự động trong các nhóm saved-library, personal-library, collection-native, collections và community-request đều đạt. Bao gồm hợp nhất nhiều thư mục, trạng thái nguồn gốc, xung đột dữ liệu, dữ liệu lỗi, dấu lưu cũ, tìm kiếm tiếng Việt, sắp xếp, phân trang cộng đồng và đường điều hướng thật.

Kiểm tra trình duyệt với dữ liệu xem thử được tạo qua giao diện:

- Lưu lối tắt Ăn uống và Cẩm nang; danh sách/các nhóm cập nhật ngay.
- Giữ công thức vào thư mục mới, mở lại bản gốc và mở đúng công thức trong Ăn uống.
- Lưu cùng công thức trong Ăn uống: chỉ một hàng, hai nơi giữ; bỏ dấu lưu tại Ăn uống vẫn giữ hàng trong thư mục.
- Lưu Checklist từ trang Checklist, xuất hiện đúng nhóm trong Đã lưu.
- Tìm tên thư mục không dấu, lọc nguồn, sắp xếp, trạng thái không có kết quả và xoá bộ lọc.
- Mở thư mục từ Đã lưu, giữ đúng nội dung đã tạo.
- Giao diện sáng/tối, chiều rộng 320 và 390 px; không tràn các hàng, ô tìm kiếm hoặc thanh lọc. Các nhóm cuộn ngang có mờ cạnh.

Kiểm tra trình duyệt dùng chế độ xem thử. Luồng thành viên Khám phá được kiểm tra ở mức hợp đồng API, bộ phân tích dữ liệu và giới hạn tài khoản; không đăng nhập tài khoản thật trong phiên QA.


## Cập nhật: chỉ lưu nội dung

Theo yêu cầu mới, Đã lưu không tổng hợp hoặc cho phép thêm lối tắt mini app. Dấu lưu cũ của mini app và tham chiếu công cụ nằm trong các thư mục được loại khỏi các hàng nội dung và tổng số của Đã lưu. Kho dữ liệu gốc được giữ nguyên.

Đã bỏ nhóm Mini app, nút thêm mini app vào Đã lưu trong Tác vụ nhanh, và danh mục lưu lối tắt công cụ. Giữ thêm nay có “Lưu một cẩm nang”; bảng chọn nội dung tại đây ẩn tab Mini app và chặn lựa chọn công cụ. Bộ nhanh và các bộ chọn trong Bộ sưu tập vẫn dùng hành vi riêng hiện có.

Kiểm tra tự động bổ sung xác nhận lối tắt cũ không xuất hiện, tham chiếu công cụ trong thư mục không được tính vào nội dung Đã lưu, công thức/Checklist/cẩm nang vẫn được giữ và mọi lần ghi dấu lưu mini app mới đều bị từ chối. Tổng cộng 41 kiểm tra trong bộ kiểm tra liên quan đạt.


Kiểm tra giao diện với dữ liệu xem thử cũ: tổng số giảm từ 4 xuống 3, lối tắt Ăn uống biến mất nhưng công thức của Ăn uống vẫn còn; Checklist và Cẩm nang vẫn xuất hiện. Danh mục “Lưu một cẩm nang” không tìm ra mini app; bảng “Nội dung từ mini app” chỉ có hai nhóm Của bạn / Có sẵn.
