# Chọn và giữ đúng hướng dẫn sự cố

Ngày cập nhật: 17/10/2026.

## Vấn đề còn lại

Một số tên tình huống như “Một việc đang tắc”, “Vẫn có thể đến”, “Tiền trừ, chưa nhận” chưa cho biết rõ chuyện gì đang xảy ra. Các lời dẫn ngoài danh sách còn dùng từ khác với nội dung vừa viết lại. Tệp tải xuống luôn gộp ba trường hợp, dù người dùng đang xử lý một trường hợp cụ thể.

## Thay đổi

- Đổi tên lựa chọn thành việc người dùng nhận ra: “Chờ thông tin / người duyệt”, “Tới muộn cuộc hẹn”, “Đã trừ tiền, nơi bán chưa nhận”, “Xin trả tiền trọ nhiều đợt”… Giữ nguyên 36 mã tình huống.
- Ba lựa chọn được trình bày theo hàng, chữ căn trái, vùng bấm tối thiểu 48 px và có dấu chỉ lựa chọn hiện tại. Hướng dẫn chi tiết vẫn chỉ hiện cho một tình huống.
- Viết lại 12 lời dẫn ở danh sách bằng cách nói cụ thể và thống nhất với trang chi tiết.
- Giữ tên cũ làm từ tìm kiếm công khai; bổ sung cách hỏi gần đời sống. Tìm chính xác tên tình huống được ưu tiên hơn đoạn văn khớp rời rạc. Tìm chính xác tiêu đề một bước hoặc điểm vướng vẫn mở đúng đoạn đó.
- Nút “Tải hướng dẫn này (TXT)” ghi rõ tình huống và truyền mã đang xem. Tệp chứa ba bước, điểm vướng, công cụ, mẫu tin và nguồn của đúng tình huống; không ghép hướng dẫn của hai tình huống còn lại.
- API xuất toàn bộ nội dung vẫn dùng được khi không chỉ định tình huống. Mã tải không hợp lệ bị từ chối; không âm thầm tải hướng dẫn khác.

## Kiểm tra

Kiểm tra tên mới, tên cũ và cách hỏi công khai cho đủ 36 tình huống, cả có dấu lẫn không dấu, kèm từ mở đầu “tôi đang”. Kết quả đầu tiên phải đến đúng nhóm và đúng tình huống. Kiểm tra từng tệp riêng có đủ hướng dẫn và không chứa bước, mẫu tin của tình huống khác; kiểm tra nút tải ở cả hai giao diện gọi đúng mã hiện tại. Các luồng tìm đúng bước, giữ bản nháp, phiếu cũ, lời nhắc và phân tách tài khoản tiếp tục dùng bộ kiểm tra hiện có.

CSS được phân tích và xuất cho Safari 16. Chưa kiểm tra trực quan, cuộn hoặc chạm trên iPhone thật hay trình duyệt.
