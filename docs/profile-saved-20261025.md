# Đã lưu trên trang cá nhân Tôi

Thêm thẻ Đã lưu ngay dưới Bộ sưu tập và trước Khảo sát của tôi, nằm ngoài các tab nội dung trang cá nhân. Thẻ dùng minh hoạ khay lưu trữ hiện có, tiêu đề, mô tả ngắn “Cẩm nang, món ăn và nội dung đã giữ” và mũi tên mở. Nền nhẹ, viền, góc bo và kiểu chữ theo các thẻ trang cá nhân; có màu sáng/tối và trạng thái focus.

Thẻ mở chính SavedWorkspace đang được dùng trong Cài đặt và hoạt động, qua callback onSaved. Không tạo nguồn dữ liệu hoặc bản sao Đã lưu mới; bộ lọc loại trừ lối tắt mini app tiếp tục giữ nguyên. Lối vào từ Cài đặt tiếp tục tồn tại.

Màn hình Đã lưu nhớ nguồn mở: nếu mở từ trang cá nhân, tiêu đề phụ và nhãn trở về chỉ về Trang cá nhân; nút trở về, Escape và thao tác trở về hệ thống dùng cùng quyết định đóng. Khi trở lại trang cá nhân, phục hồi vị trí cuộn và focus vào thẻ Đã lưu. Vị trí chỉ được giữ trong bộ nhớ, kèm chủ tài khoản; không ghi vào dữ liệu người dùng. Lối vào từ Cài đặt vẫn trở về Cài đặt.

Kiểm tra bằng dữ liệu khách xem thử: thẻ nằm đúng thứ tự, ảnh tải được; chạm mở màn hình Đã lưu, trở về giữ scrollTop 541 và focus đúng thẻ; Escape cũng trở lại trang cá nhân. Kiểm tra mở Đã lưu từ Cài đặt và trở về đúng Cài đặt. Giao diện sáng 390 px, tối 320 px: thẻ và chữ vừa chiều ngang, ảnh rõ. Không tạo, sửa hoặc bỏ lưu nội dung trong quá trình kiểm tra. Hai bộ kiểm tra hiện có system-back và saved-library đạt 16/16.
