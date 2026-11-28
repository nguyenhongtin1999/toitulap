# Thú cưng — panel chỉnh sửa gọn và tiêu đề cố định

Nền: v243, source `e1c6cec4d43f5c39a38c8c7429ac6ca540bd17b5`. Giữ nguyên Site và audience custom.

## Giao diện

- Căn cước & trang cá nhân được chia thành bốn nhóm đóng/mở: Căn cước, Giới thiệu, Nếp chăm và Liên hệ. Mỗi lần mở một nhóm; các trường ngắn như loài/giới tính và hai ngày đặt cạnh nhau. Ngày chuyển về một cột ở panel hẹp.
- Ảnh thẻ đặt gọn trong nhóm Căn cước. Mọi nhóm vẫn được giữ trong DOM, dùng chung bản nháp ở PetWorkspace; đổi nhóm không lưu sớm hoặc bỏ ảnh đang căn.
- Lưu hồ sơ nằm trong thanh cuối panel, bên ngoài vùng cuộn. Lỗi lưu và hướng dẫn hoàn tất căn ảnh xuất hiện cạnh nút lưu; lỗi không đóng bản nháp. Xóa toàn bộ hồ sơ vẫn qua xác nhận riêng.
- Nút sửa giới thiệu mở đúng nhóm Giới thiệu; sửa liên hệ từ panel thú y mở đúng nhóm Liên hệ.
- Tất cả panel Thú cưng dùng tùy chọn scrollBody của LifeDialog: tiêu đề/nút X nằm ngoài vùng nội dung cuộn. Áp dụng cả chia sẻ, QR, tải ảnh, xem trước premium, lịch sử, xác nhận, nháp chưa lưu và bản xem trước Cần mua. Những nơi khác giữ mặc định cũ.
- Giữ cơ chế đóng bằng Escape, khóa nền, giữ focus trong dialog và trả focus khi đóng. Focus đầu tiên của biểu mẫu chọn trường đang hiển thị, bỏ qua trường ẩn, radio và input chọn tệp.
- Đổi lời chào thành “Xin chào, em là…”, tiêu đề mẫu thành “Chọn kiểu thẻ cho thú cưng”.

Không đổi schema, quyền gói, dữ liệu, lưu trữ, consent, QR hay nội dung ảnh thẻ xuất.

## Kiểm tra

- 77/77 tests mục tiêu cho Thú cưng, dữ liệu công cụ, trang chính và điều hướng đã qua.
- Harness controller/SSR: 123 lần render, 99 thao tác; chỉ thao tác trường đang hiển thị. Kiểm tra bốn nhóm giữ dữ liệu, nháp ảnh giữ khi chuyển nhóm, lưu lỗi, nút lưu ở ngoài vùng cuộn, liên kết mở đúng nhóm, các quyền mẫu thẻ và tính độc lập giữa các bé.
- TypeScript và kiểm tra khoảng trắng diff đã qua. Build và xác thực gói phát hành được chạy qua workflow Sites trước khi xuất bản.
- Phiên không có browser-control được hỗ trợ. Chưa kiểm tra bố cục cuộn, bàn phím ảo hoặc cảm ứng trên trình duyệt/thiết bị thật; kiểm tra controller và cấu trúc không thay thế browser QA.
