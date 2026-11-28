# Dùng nhanh: nội dung và hành vi

Luồng chuẩn bị nằm trong trang Trợ lý, cùng mascot Cò Vàng và phần trao đổi theo tình huống có thể mở khi cần. Các trao đổi cũ được giữ, có ô nhập để tiếp tục và nút mở công cụ liên quan. Màn hình chính, các widget và bảng hỏi lần đầu giữ nguyên như phiên bản 69.

## Từ dữ liệu của người dùng

Trong Trợ lý, hiển thị một việc ưu tiên và tối đa hai việc tiếp theo: lời nhắc đã đến giờ, việc đã đến ngày, khoản cần dành vượt số dư, món tiếp theo đang soạn, đồ cần mua, góc đang dọn, bản nháp đang viết. Bỏ qua dữ liệu đã xong, bản lưu đang xung đột và lời nhắc trong giờ yên tĩnh. Không tạo công việc hay số liệu giả khi dữ liệu trống.

“Đã làm”, “Đã xếp”, “Đã kiểm tra” và “Đã xem” đều cần người dùng nhấp xác nhận. Có hoàn tác; hoàn tác không ghi đè thay đổi mới hơn.

## Các câu được hỗ trợ

| Câu mẫu | Kết quả |
| --- | --- |
| Mai 8h nhắc mang hồ sơ | Điền lời nhắc, ngày, giờ và kiểu lặp để lưu một lần |
| Chia 360k cho 3 người | Tính chia đều, sao chép hoặc lưu vào bảng Ví đang trống |
| Soạn đồ công tác 3 ngày | Chuẩn bị danh sách theo thời lượng; lưu chuyến cũ trước khi mở chuyến mới |
| Dọn bếp, chỉ 2 phút | Chuẩn bị bước nhẹ của góc bếp; giữ các bước đã đánh dấu |
| Soạn tin báo trễ 15 phút | Bản nháp có thể sửa, sao chép hoặc tải |
| Mua sữa, bánh và trứng | Tạo danh sách món; bỏ qua món đang có |
| Việc mai nộp bài | Điền nội dung và ngày dự kiến; không tự bật lời nhắc |
| Ý tưởng làm một góc đọc sách | Ghi chú, chưa phải nhiệm vụ |

Đây là bộ nhận dạng câu giới hạn và các mẫu biên soạn sẵn trên thiết bị, không phải mô hình hiểu mọi yêu cầu. Câu ngoài phạm vi được chuyển tới công cụ hiện có hoặc giữ làm ghi chú. Các khoản chia phức tạp được chuyển sang bảng tính đầy đủ, không bỏ qua phí hay phần đã trả. Không suy ra thời tiết từ tên địa điểm.

Ngày giờ dùng múi giờ Việt Nam. Giá trị gợi ý được hiển thị để sửa. Lời nhắc hiện khi mở app; sau khi lưu có thể tải ICS và tự thêm vào lịch điện thoại. Không hứa gửi push khi app đóng.

## Bảo toàn dữ liệu

- Dùng chính kho dữ liệu tài khoản/khách và lựa chọn đồng bộ hiện có.
- Chỉ lưu khi người dùng xác nhận; giữ bản đang chỉnh nếu việc lưu thất bại.
- Chặn lời nhắc và nhiệm vụ trùng; giữ số lượng các món mua đã có.
- Bảng chia tiền hoặc bản nháp khác đang có không bị thay thế. Kết quả mới vẫn có thể sao chép/tải.
- Danh sách soạn đồ cũ được lưu nguyên trạng. Khi đủ 8 chuyến lưu, yêu cầu dọn bớt trong công cụ trước khi tạo tiếp.
- Không tự gửi tin nhắn, đặt hàng, chuyển tiền hoặc đánh dấu hoàn thành việc ngoài đời.

## Kiểm tra

Bộ kiểm tra `tests/quick-start.test.mjs` bao phủ ngày giờ và dấu tiếng Việt, đơn vị tiền, chia số dư, dữ liệu trống, giờ yên tĩnh, xung đột bản lưu, chống trùng và bảo toàn bảng/danh sách cũ. Kiểm tra kiểu TypeScript và build được thực hiện cùng bộ kiểm tra toàn dự án. Kiểm tra render máy chủ bổ sung cho trạng thái chờ, trống và có dữ liệu; không thay thế kiểm tra hình ảnh trên trình duyệt.
