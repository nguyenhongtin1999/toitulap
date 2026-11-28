# Bố cục biểu mẫu Checklist

Theo hai ảnh người dùng gửi ngày 09/10/2026: ô Ngày chồng lên ô Bữa trong phần Chọn bữa vào Thực đơn; ô Ngày dự kiến tràn khỏi khung Chọn lại kết quả.

## Thay đổi

- Khóa cột bên trong biểu mẫu, nhãn và các dòng lồng nhau bằng `minmax(0,1fr)` để kích thước nội tại của ô nhập không kéo rộng cột.
- Ô nhập, danh sách chọn và vùng ghi nội dung có giới hạn chiều rộng bằng khung chứa, tính cả viền và khoảng đệm.
- Các hàng nhiều trường tự xuống hàng theo chiều rộng thật của biểu mẫu. Hàng Ngày/Bữa và Ngày/Giờ có khoảng rộng tối thiểu lớn hơn; trong thẻ Checklist trên điện thoại mỗi trường chiếm một hàng. Quy tắc này cũng áp dụng khi khung điện thoại được hiển thị trong cửa sổ máy tính rộng.
- Giới hạn hộp giá trị ngày/giờ của WebKit, căn trái và giữ chiều cao ổn định khi chưa có giá trị. Giữ nguyên loại ô nhập ngày/giờ và bộ chọn của thiết bị.
- Áp dụng giới hạn ngày/giờ tương tự cho biểu mẫu thông tin phiếu Checklist. Khung biểu mẫu không cắt viền lấy nét của trường nhập.

Không thay đổi xử lý lưu kết quả hay giá trị ngày, giờ, bữa và trạng thái Checklist. Tiêu đề phụ, bản Checklist duy nhất và đường trở về Checklist tiếp tục dùng bản trước.

## Kiểm tra

Chạy các kiểm tra giao diện kết quả và thông tin phiếu hiện có, TypeScript và xây dựng Site. Các kiểm tra giao diện dùng kết xuất HTML và kiểm tra hành vi; không xác nhận bố cục thực tế trên Safari.

Cần đối chiếu trên iPhone/Safari: Ngày/Bữa, Ngày/Giờ, Ngày dự kiến (cả phần tùy chọn đang mở), ngày giấy tờ, ngày phiếu; ô rỗng và có giá trị; chế độ sáng/tối; mở bộ chọn và lưu lại đúng ngày. Phiên này không có kỹ năng control-browser mà quy trình Sites yêu cầu, nên chưa kiểm tra bằng trình duyệt thực tế.

Tham khảo: [MDN về ô ngày](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/date) giải thích bộ chọn phụ thuộc thiết bị, chuỗi hiển thị phụ thuộc ngôn ngữ trình duyệt và nên dùng CSS để định kích thước. Nguyên nhân cụ thể trong ảnh được suy luận từ bố cục lưới hiện tại và kích thước ô ngày hiển thị.
