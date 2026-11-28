# Mặc gì — Đi đâu, Chăm đồ và Chuẩn bị

Tiếp tục từ v197. Bản cập nhật bổ sung ba luồng sử dụng hằng ngày với thẻ giấy, sticker cắt viền, khoảng cách thoáng và màu nhấn đồng bộ với các phần đã được duyệt.

## Đi đâu

- Thẻ nơi đến hiển thị dịp, điều kiện và ngày dự định mặc do người dùng chọn. Không suy ra “hôm nay” hoặc đưa dự báo tự động.
- Lọc bản phối đã lưu đúng dịp, mở bằng luồng xác nhận thay bản phối hiện có. Hiển thị ngày đã ghi và số bộ thực tế.
- Mở Lookbook đúng dịp bằng một thao tác. Gợi ý mẫu và các mục tự kiểm tra theo dịp tiếp tục dùng danh mục hiện có.

## Chăm đồ

- Chọn giữa món đã ghi “Đang giặt” và các món trong bộ đang phối. Chưa chỉnh bộ thì ghi rõ “Bộ mẫu đang mở”.
- Hiển thị đúng tên, minh họa hoặc ảnh riêng của món. Không suy đoán chất liệu từ ảnh.
- Cập nhật từng món: “Đã sạch, khô · Sẵn sàng”, “Đánh dấu đang giặt”, hoặc xác nhận có món tương tự trước khi ghi trạng thái mới.
- Hoàn tác lần cập nhật gần nhất, giữ nguyên các món khác. Từ chối hoàn tác nếu trạng thái đã đổi tiếp hoặc món đã bị xóa. Trạng thái chưa ghi được hoàn tác bằng cách bỏ bản ghi trạng thái, không tạo trạng thái mới.
- Khi xử lý món cuối trong danh sách đang giặt, thông báo cập nhật nhận focus để người dùng bàn phím không mất vị trí. Không tự chuyển hàng loạt sang sẵn sàng.
- Mở hướng dẫn đọc nhãn từ món đang xem. Các hướng dẫn chăm theo nhóm giữ nguyên nội dung và nguồn đã có; trình bày bằng ba bước và sticker “Đọc nhãn”.

## Chuẩn bị

- Liệt kê đúng các món trong bộ đang mở, gồm ảnh cá nhân. Váy liền không bị đếm thêm phần dưới riêng.
- Phân biệt “Sẵn sàng”, “Đang giặt”, “Chưa ghi”. Chưa ghi không được diễn giải thành thiếu đồ.
- Mỗi món có lối mở trực tiếp nhóm tương ứng trong Phòng phối. Món đang giặt có thêm lối mở Chăm đồ và chọn đúng món.
- Sáu thẻ checkbox, tiến độ và nút bắt đầu lượt mới dùng bộ dữ liệu tự kiểm tra hiện có. Dấu kiểm giữ đến khi người dùng bắt đầu lượt mới, không phải xác nhận tự động đồ đã sẵn sàng.
- Giữ liên kết Soạn đồ nhanh và Lịch của mình.

## Sticker và chuyển động

Thêm bốn hình vector: mũi tên “Đi thôi”, trái tim “Giữ gu”, thẻ treo “Đọc nhãn”, cờ “Ready rồi”. Bộ chọn sticker trên bìa có tổng cộng 12 nhãn. Việc chọn sticker chỉ giữ trong phiên mở, không ghi vào bản phối.

Hiệu ứng đổi thẻ, nhấn và đánh dấu dài 0,16–0,24 giây; không chạy lặp. Ưu tiên cài đặt giảm chuyển động của thiết bị và lựa chọn tắt hiệu ứng trong ứng dụng. Sticker trang trí không nhận thao tác hoặc thay tên nút. Có giao diện sáng/tối, bố cục dưới 325 px và mục tiêu chạm tối thiểu 44 px.

## Dữ liệu và kiểm tra

Không thay schema version 1, giới hạn tủ, ảnh, bản phối hoặc nhóm đồng bộ. Các thay đổi trạng thái dùng luồng lưu, bản nháp lỗi và kiểm tra chủ tài khoản hiện có. Phạm vi thay đổi chỉ trong Mặc gì.

- 31 kiểm tra Mặc gì đạt; kiểm tra TypeScript đạt.
- Kiểm tra toàn ứng dụng: 853/854 đạt. Một lỗi đã có ở `checklist-outcomes-ui.test.mjs`, liên quan chuỗi “Đã lưu 1 kết quả”. Không thay mã Checklist.
- Smoke test render 20 màn hình/biến thể sáng tối, 466 nút có tên truy cập, ảnh, trạng thái trống, xung đột và các callback mới. Đây là kiểm tra render và dữ liệu, không phải đo bố cục trong trình duyệt.
- Chưa xác minh trực tiếp Safari/iPhone do công cụ kiểm tra trình duyệt của môi trường không khả dụng. Cần xem lại cuộn ngang, focus sau khi hoàn tác, ảnh riêng và checkbox trên thiết bị thật.

Quy trình xuất bản chạy build production qua helper Sites và kiểm tra gói trước khi lưu phiên bản. Chỉ báo hoàn tất sau khi hệ thống trả về deployment thành công.
