# Giặt đồ: tra cứu trước, ghi nhớ khi cần

Ngày rà soát: 01/11/2026. Thay đổi theo phản hồi người dùng về “Mẻ giặt của bạn”.

## Vấn đề và hành vi mới

Màn hình trước đưa bản theo dõi mẻ lên trước công cụ tra cứu. Người chỉ muốn biết cách giặt hoặc đặt giờ có thể tưởng phải khai báo từng món và hoàn thành cả quy trình.

Màn hình mới ưu tiên bốn nhu cầu: tra nhãn và cách giặt; tính lượng chất giặt; xử lý vết bẩn; phơi đồ đỡ ẩm mùi. Các công cụ mở trực tiếp, không tạo mẻ hoặc thay đổi tình trạng đồ. Tra nhãn có đường sang hướng dẫn cách giặt cho một món; quay lại giữ nội dung công cụ.

“Ghi giờ kiểm tra” là lối vào riêng, tùy chọn. Nhập hoặc chọn số phút rồi bắt đầu một lần; không cần chọn quần áo. Bộ đếm không xác nhận máy hoàn tất, đồ sạch hay khô, và không hứa thông báo nền sau khi đóng tab. Tạm dừng giữ phần chỉnh mở; tiếp tục giữ số giây còn lại. Chỉ bắt đầu thời gian mới khi người dùng thay giá trị hợp lệ. Đồng hồ của bản theo dõi cũ vẫn được ưu tiên để tránh hai đồng hồ cạnh tranh.

Theo dõi chi tiết nằm trong “Theo dõi từng món”, mặc định thu gọn và giải thích dành cho người muốn ghi chép. Mẻ đang theo dõi, lịch sử, hồ sơ máy, liên kết từ Việc/Hôm nay/Đã lưu/Bộ sưu tập và bảo vệ nháp được giữ. Không đổi định dạng dữ liệu, không xóa mẻ và không tự cập nhật trạng thái quần áo.

Công cụ bổ sung, mô hình máy giặt, cẩm nang chăm/ủi và gợi ý nhóm đồ có lối mở riêng. Các thành phần vẫn được giữ trong cây giao diện khi thu gọn/tìm kiếm để không mất nháp; mô hình tạm ngưng khi chưa mở hoặc đang xem công cụ.

## Kiểm chứng

- 126 kiểm thử tự động đạt, gồm công cụ giặt, bản theo dõi và nháp lỗi lưu, trả về đúng món, thư viện nội dung, task hub, mẫu thực hành và bộ đếm nhanh.
- Kiểm thử React thực cho nhập 90/60 phút, chặn 0 phút, giữ phần chỉnh khi tạm dừng và không phát sinh ghi vào tủ đồ.
- TypeScript, kiểm tra nội dung, build phát hành và kiểm tra Worker artifact đạt.
- Trình duyệt bản xem trước: bốn lối vào trực tiếp, tra nhãn → cách giặt, bộ đếm 90/60/15 phút, chặn 0 phút, tạm dừng giữ mở, giao diện sáng/tối, không tràn ngang ở khung 430px (vùng nội dung 410px).
- Chưa kiểm tra trên iPhone/Safari thật, bàn phím iOS hoặc VoiceOver. Chưa có thử nghiệm người dùng mới; không khẳng định thay đổi này đã làm việc giặt ngoài đời nhanh hơn.

## Tiêu chí kiểm tra với người dùng tiếp theo

Quan sát người dùng có hiểu mỗi lựa chọn để làm gì và tìm được câu trả lời mà không cần giải thích hay không. Đánh giá công sức nhập liệu và giá trị thực tế của lời hướng dẫn, không dùng số lần bấm hoàn tất trong ứng dụng làm bằng chứng đã giặt xong.
