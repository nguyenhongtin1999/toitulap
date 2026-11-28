# Nội dung chi tiết sự cố: viết để người dùng làm được việc

Ngày cập nhật: 17/10/2026.

## Vấn đề và cách sửa

Nội dung trước đây thường gộp nhiều việc vào một đoạn và dùng những từ khó hình dung như “đối soát”, “đầu mối”, “phạm vi”. Người đọc có thể biết cần liên hệ nhưng chưa rõ phải hỏi gì hoặc nhận được điều gì mới đi tiếp.

- Viết lại 36 tình huống của 12 nhóm sự cố, đủ 108 bước và 72 trường hợp bị vướng.
- Mỗi tình huống nói rõ khi nào nên chọn; mỗi bước có hai việc ngắn và điều kiện cụ thể để biết đã làm đủ. Danh sách dùng phần tử HTML `ul/li`, không cắt câu bằng CSS hoặc rút gọn mất nội dung.
- Thay các đoạn chung chung bằng việc cần hỏi người nào, thông tin cần gửi và câu trả lời cần có. Các ví dụ nêu đúng việc như chọn tháng để làm biểu đồ, chia tiền phòng, ghi số công tơ hoặc hỏi món phải giữ trước khi bỏ.
- Viết lại tiêu đề, mô tả và ô nhập của biểu mẫu; mẫu tin cho đủ 36 tình huống; việc gợi ý hỏi lại; cách đọc nguồn chính thức. “Tra soát”, “BHYT”, “BHXH” được giải thích ở phần cần dùng.
- Dùng cùng danh sách thao tác cho màn hình, tìm kiếm và TXT. TXT hiển thị từng việc theo dòng thay vì ghép lại thành một đoạn; phần mở đầu lấy từ hướng dẫn hiện hành.
- Nút Soạn tin dùng đúng tên mẫu của tình huống đang chọn. Kết quả tìm kiếm gọi là “Bước” thống nhất với trang chi tiết; vẫn nhận các cách gọi quen thuộc từ nội dung cũ.

## Những điểm phải giữ đúng

- Nhận yêu cầu kiểm tra tiền khác với tiền đã về tài khoản; gửi tin xin đổi hạn khác với bên kia đã đồng ý.
- Khóa máy, khóa SIM và bảo vệ tài khoản ngân hàng là các việc cần xác nhận riêng.
- Giấy hẹn, bản chụp giấy tờ hoặc lỗi thẻ điện tử chưa tự quyết định giấy nào được chấp nhận, mức BHYT hay khoản được hoàn.
- Danh sách thiệt hại hoặc phép tính hóa đơn chưa quyết định người có lỗi, người phải trả tiền hoặc đơn giá hợp pháp.
- Không tự dùng thuốc, đổi liều, nhịn ăn hoặc dừng thuốc theo biểu mẫu; hỏi cơ sở khám cho chính buổi hẹn.

Giữ nguyên toàn bộ mã nhóm, 36 mã tình huống, 72 mã điểm vướng, vị trí bước và 116 mã ô nhập đã có. Không đổi cấu trúc dữ liệu riêng đã lưu, dấu tích cũ, cách xác nhận lưu/thay thế hoặc cách phân tách tài khoản. Các hướng dẫn không tự tạo phiếu, gửi tin, gọi thợ, thanh toán, nộp hồ sơ hay đánh dấu sự cố đã giải quyết.

## Kiểm tra

- TypeScript; kiểm tra nội dung; kiểm tra CSS với mục tiêu Safari 16; kiểm tra khác biệt Git.
- Bộ kiểm tra sự cố, tài khoản, giới hạn thao tác thực tế và chuyển bản nháp sang Soạn lời. Các kiểm tra nội dung/TXT đọc từng mục thao tác để phù hợp cách trình bày danh sách mới.
- Đối chiếu trước/sau mã tình huống, mã điểm vướng và mã ô nhập; xác nhận 108 danh sách, mỗi danh sách hai việc. Mục thao tác dài nhất 138 ký tự.
- Các nguồn Apple, Google, BHXH, ngân hàng và Bộ luật Dân sự được mở đối chiếu lại khi biên tập; URL nguồn giữ trong ứng dụng.

Chưa kiểm tra hình ảnh, cuộn, tiêu điểm và chạm trên iPhone thật hoặc trình duyệt. Môi trường hiện tại không có khả năng kiểm tra trình duyệt được Sites hỗ trợ; không dùng kiểm tra SSR/CSS để khẳng định đã đạt kiểm tra trực quan.
