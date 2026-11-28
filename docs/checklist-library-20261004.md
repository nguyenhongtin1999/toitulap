# Thư viện Checklist — 04/10/2026

Page 2 mở thẳng thư viện hai cột, thay cho các màn kế hoạch ngày/tuần và tab Của tôi. Có 24 checklist dùng ngay và 4 khảo sát ngắn; mẫu riêng hiện có cũng nằm trong cùng danh sách. Không giới hạn sáu thẻ đầu hay yêu cầu tạo bản riêng trước khi dùng.

Dòng nhỏ: **Chọn nhanh, kiểm tra đủ**. Thanh lọc thời gian là hàng chữ gọn 40px với gạch dưới; tìm kiếm và nút lọc riêng. Chủ đề, loại nội dung, kiểu trình bày và nhịp tháng nằm trong sheet. Dấu trang lọc các mẫu đã ghim; menu ba chấm mở ghim, lịch sử và tùy chọn tạo danh sách riêng.

## Thiết kế

- Widget: vòng tiến độ, số mục, biểu tượng và trạng thái lưu.
- Card: hai mục xem trước, nhịp sử dụng và hành động kiểm tra.
- Card tập trung: mặt lưới xanh, bố cục công việc.
- Thẻ kế hoạch: nền xanh đậm, các ô tiến độ gắn với mục thật.
- Thẻ mềm: màu lavender, dấu tiến độ hoặc lựa chọn khảo sát.
- Giấy báo, giấy kẻ, vé nhắc: một phần nhỏ của thư viện, xen kẽ các card/widget.

Tất cả trong một grid hai cột. Ở khung nội dung iPhone 374px, cột rộng 181px, khoảng cách 12px; không tràn ngang ở giao diện sáng hoặc tối. Ở chiều rộng nhỏ hơn, vẫn giữ hai cột, giảm padding và khoảng cách. Card có nút mở và nút ghim tách riêng; không lồng nút tương tác.

## Tương tác và dữ liệu

Chọn thẻ mở trực tiếp các mục để đánh dấu. Dấu tích lưu ngay; xác nhận ghi lại thời điểm và đúng số mục đã kiểm tra, kể cả lượt chưa đánh dấu hết. Thay đổi dấu tích xóa trạng thái xác nhận để người dùng xác nhận lại. Không tự đánh dấu các mục còn lại.

Khảo sát có ba câu trả lời **Có / Chưa / Không áp dụng**. Mỗi câu giữ đúng lựa chọn; cả Chưa và Không áp dụng đều được tính là đã trả lời. Chỉ xác nhận khi đã trả lời toàn bộ câu hỏi. Không chấm điểm hoặc suy diễn kết quả.

Tạo bản riêng nằm trong tùy chọn hoặc dòng phụ cuối thư viện. Với mẫu có sẵn, thao tác này nằm trong mục thu gọn “Tùy chọn khác”; hành động chính là đánh dấu/trả lời và xác nhận. Mẫu riêng có thể chọn card, widget hoặc giấy và loại checklist/khảo sát.

Khóa dữ liệu, ID 24 mẫu cũ và ID từng mục được giữ nguyên. Trường loại khảo sát, câu trả lời và thời điểm xác nhận là tùy chọn, tương thích với dữ liệu trước đây. Tài khoản tiếp tục lưu qua D1 và cơ chế đồng bộ sẵn có; khách lưu trên thiết bị. Lịch sử từng ngày/tuần/tháng, mở lượt mới và xuất/nhập bản sao tiếp tục hoạt động. Không thay đổi migration hay thiết lập quyền truy cập.

Công cụ đời sống và tám lối tắt vẫn trên page 2. Nội dung Khám phá đã chuyển trong bản trước vẫn nằm trong ứng dụng Khám phá.

## Kiểm chứng

- `npx tsc --noEmit`: đạt.
- `node --test tests/*.test.mjs`: 394 kiểm tra đạt. Bao gồm đổi ngày/tuần theo giờ Việt Nam, lưu xác nhận một phần, chỉnh lại dấu tích, khảo sát ba loại câu trả lời, xuất/nhập bản sao, phiên tài khoản mới và cách ly tài khoản.
- Giao diện: mở thư viện ngay từ Trang 2, hai cột 181px, dấu tích cũ và mẫu riêng cũ còn nguyên; đánh dấu và xác nhận 2/3 mục rồi tải lại vẫn đúng 2/3.
- Giao diện: khảo sát bốn câu trả lời Có / Chưa / Không áp dụng / Có, xác nhận và xem lịch sử giữ đủ cả bốn lựa chọn.
- Bộ lọc widget trả đúng chín mẫu; tìm “chuyen phong” trả mẫu Trước ngày chuyển phòng; bỏ tìm kiếm trả về toàn bộ thư viện.
- Giao diện sáng/tối: kiểm tra bố cục, tương phản, nút lọc và sheet khảo sát.

Ảnh kiểm chứng: `checklist-library-light-20261004.jpg`, `checklist-library-dark-20261004.jpg`, `checklist-survey-20261004.jpg`.
