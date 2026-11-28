# Checklist và Khám phá — 04/10/2026

Giao diện được xây từ bản v41 đã khôi phục. Nội dung bảng tin cũ chuyển từ page 2 vào ứng dụng Khám phá; page 2 mang tên Checklist, dòng nhỏ “Việc nhỏ, nhớ đủ”.

## Điều hướng và nội dung

- Page 2: Hôm nay, Tuần này, Thư viện, Của tôi. Công cụ đời sống, tìm công cụ và các tình huống mở nhanh vẫn ở đúng page 2.
- Khám phá: Bảng tin giữ nội dung và thao tác của v41 — cộng đồng, bạn bè, bài biên tập, video, hai trò chơi, podcast, lưu, đăng bài, bình luận, kết nối. Cẩm nang giữ đầy đủ thư viện hướng dẫn cũ, ghi chú, tiến độ và các liên kết từ Spotlight/Đã lưu.
- Checklist có 24 mẫu thuộc sáu nhóm: Đời sống, Nhà & bếp, Công việc, Tiền bạc, Cá nhân, An toàn; có nhịp ngày, tuần, tháng hoặc khi cần.
- Tờ hôm nay dùng bố cục giấy báo và ô đánh dấu trực tiếp; kế hoạch tuần dùng thẻ tối. Thư viện phối giấy kẻ, giấy màu, thẻ hồ sơ và vé nhắc; có tìm không dấu, lọc chủ đề/nhịp, xem thêm.
- Mẫu có thể ghim, tạo bản riêng, chỉnh tên và từng dòng, chọn kiểu giấy. Tối đa 20 mẫu riêng, 20 mục mỗi mẫu và 150 lượt ghi. Xóa từng lượt có xác nhận; không tự dọn lịch sử.
- Khi mở công cụ và quay lại, giữ mục, bộ lọc và vị trí đọc trong phiên. Bản nháp chỉnh checklist được giữ trong phiên, tách theo tài khoản.

## Lưu tiến độ

Khóa `ttl-os-checklists-v1` đi qua cơ chế dữ liệu tài khoản hiện có. Thành viên đồng bộ vào D1; khách lưu trên thiết bị theo hành vi hiện có của app. Khóa mới được xác thực ở server và được nhận diện trong xuất/nhập bản sao. Không tạo thêm bảng, không thay đổi schema hay các migration đã xuất bản.

Lượt ngày chuyển lúc 0h giờ Việt Nam. Tuần bắt đầu thứ Hai; lượt tháng theo tháng Việt Nam. Các lượt cũ giữ nguyên. “Mở lượt mới” cất bản trước vào lịch sử, không xóa dấu tích trước đó. Mỗi lượt giữ bản chụp các dòng để việc chỉnh mẫu không làm thay đổi bản ghi cũ.

Dấu tích chỉ là ghi nhận của người dùng; không chuyển tiền, gửi tin, đặt lịch hoặc thao tác tài khoản thay người dùng.

## Kiểm chứng

- TypeScript không lỗi; 392 kiểm tra tự động đạt.
- Kiểm tra chuyển ngày/tuần/tháng theo giờ Việt Nam, giữ lượt trước, mở lượt mới, chuẩn hóa dữ liệu và nhập bản sao.
- API tài khoản chạy với SQLite kiểm tra lưu/đọc qua phiên mới, tách hai tài khoản, từ chối ghi nhầm tài khoản và dữ liệu không hợp lệ.
- Preview: đánh dấu trực tiếp, mở chi tiết, tạo và ghim bản riêng theo tuần, chọn giấy kẻ, tìm “tien” và lọc Tiền bạc/Mỗi tuần, mở Ví rồi quay lại giữ bộ lọc, tải lại giữ dấu tích và mẫu riêng.
- Khám phá: bảng tin và các vùng video/podcast/trò chơi nằm trong app; Cẩm nang hiển thị 25 hướng dẫn. Thử bong bóng tăng từ 0/20 lên 1/20.
- Giao diện sáng/tối: vùng Checklist rộng 374px và scrollWidth 374px, không tràn ngang. Có hỗ trợ giảm chuyển động.
- Không tạo tài khoản hay đăng bài thật để kiểm thử. Lưu phía máy chủ được kiểm tra bằng API trong môi trường SQLite cô lập.

Ảnh: [Checklist hôm nay](checklist-home-20261004.jpg), [Tuần này giao diện tối](checklist-week-dark-20261004.jpg).
