# Giặt đồ: đồng bộ theo dõi và cẩm nang — 01/11/2026

- Gỡ nút “Căn cứ & nguồn hướng dẫn” khỏi trang chính. Giữ nguồn đối chiếu trong từng hướng dẫn.
- Theo dõi từng món: thẻ pastel cùng hệ giao diện, minh họa giỏ đồ, nhãn tùy chọn rõ ràng, mở/đóng bằng details. Mặc định thu gọn; giữ toàn bộ bản ghi và luồng xử lý.
- Nhãn & ủi đồ: đồng bộ tiêu đề, hình minh họa, hai thẻ thiết bị/đọc nhãn, viền và khoảng cách.
- Sổ tay tủ đồ: bốn thẻ bài viết dạng danh sách có minh họa; đọc được toàn bộ tên và mô tả, không phụ thuộc kéo ngang.
- CSS chỉ áp dụng trong Laundry; không thay kiểu thẻ của Mặc gì. Giữ bìa gọn theo v490 và bố cục minh họa đang dùng.

## Kiểm tra

12 kiểm thử đạt: laundry-ui, laundry-flow-ui, laundry-quick-entry-ui, wardrobe-care-ui, wardrobe-upgrade-ui, wardrobe-return-ui và laundry-flow-connections. Bao gồm 263 lần render, 173 thao tác của trình điều khiển giao diện, xử lý lưu lỗi, bản nháp, trở lại đúng nguồn và phân tách tài khoản.

Bản dựng production hoàn tất: kiểm nội dung, TypeScript, Vinext và Worker artifact. Cảnh báo chia bundle lớn hiện có không chặn build.

Bản xem trước được kiểm tra trong trình duyệt với khung mobile 430 px ở hai chế độ sáng/tối: không có tràn ngang trong ba mục; theo dõi mở/đóng được, mở panel Máy của bạn và bài Đọc chỉ dẫn ủi của một món thành công. Không tạo dữ liệu theo dõi mới khi kiểm tra.

Ảnh: laundry-polish-light-1793541724405.jpg, laundry-polish-dark-1793541637630.jpg. Đây là kiểm tra khung mobile trên trình duyệt, chưa phải kiểm tra trên điện thoại vật lý.
