# Khám phá — thiết kế lại ngày 04/10/2026

## Phạm vi

Nền giao diện và các công cụ ngoài page 2 được đối chiếu với phiên bản v38 đang chạy (commit 72481aba). Tiêu đề page 2 dùng đúng nhịp của Tiện ích: “Dành cho bạn” / “Khám phá”. Bỏ tiêu đề Công cụ và toàn bộ thẻ DRIVE COLLECTION. Giữ tìm kiếm, sáu tình huống mở nhanh và tám lối tắt Hôm nay, Việc, Cò Vàng, Khám phá, Lịch, Soạn đồ, Mua vội và Ở ghép.

## Thiết kế

- Đưa bảng tin và nút viết bài vào màn hình đầu tiên. Hai hàng điều hướng hiển thị đầy đủ ba nhóm bảng tin và bốn nhóm đa phương tiện/lưu trữ, không cần kéo một dải tab bị khuất.
- Giữ nền màn hình chính. Chất liệu kính tập trung ở điều hướng; thẻ nội dung có nền dễ đọc, màu xanh làm điểm nhấn, bố cục và tương phản riêng cho chế độ tối.
- Bài của thành viên xuất hiện trước nội dung biên tập. Hai bài biên tập ghi rõ tác giả Tôi Tự Lập và Ban biên tập; bài nổi bật dùng ảnh ngang, bài tiếp theo dùng bố cục gọn.
- Video có khung hình, nút phát, chủ đề và tác giả. Podcast nhấn vào tên tập, giữ tên kênh và có nút phát/lưu riêng. Hai trò chơi dùng thẻ xanh và tím, không có điểm hay lượt xem giả.
- Chữ nội dung 16px, nhãn thường 14px, thông tin phụ 12px. Các nút thao tác độc lập có vùng bấm tối thiểu 44px. Container queries thu gọn bố cục khi khung nội dung hẹp; hỗ trợ giảm chuyển động.

## Chức năng và dữ liệu

Tái sử dụng phần cộng đồng đã có của dự án: xác thực tài khoản hiện hành, bảng tin cộng đồng/bạn bè, tên cộng đồng, kết nối qua mã, đăng bài, bình luận, thích, lưu và xóa bài của mình. D1 lưu dữ liệu bền vững. Không thay đổi migration 0002 đã áp dụng hoặc thiết lập quyền truy cập Site.

Bản nháp vẫn được giữ khi mở công cụ khác trong cùng phiên; phản hồi trễ không xóa phần vừa sửa và thao tác đang gửi không bị gửi lặp. Video/Spotify chỉ được tải khi mở panel, không tự phát; nhạc hiện tại tạm dừng khi mở media và iframe được gỡ khi đóng. Người dùng có liên kết tới nguồn gốc để xem/nghe trên nền tảng tương ứng.

## Nguồn nghiên cứu

- Apple, Meet Liquid Glass (WWDC25): https://developer.apple.com/videos/play/wwdc2025/219/ — dùng vật liệu cho điều hướng, giữ nội dung rõ ràng và tránh nhiều lớp kính chồng nhau.
- The Present Writer: https://thepresentwriter.com/5-dieu-quan-ly-tai-chinh-lam-thay-doi-cuoc-doi-toi/ và https://thepresentwriter.com/day-planner-how-to/ . Trình phát YouTube của video lập kế hoạch được mở và xác nhận đúng kênh.
- Hai tập podcast: https://open.spotify.com/episode/29aZqWEIR2NIfnJswp9Ehm và https://open.spotify.com/episode/005ORCiLzIcTc7aREkVXCw . Trình phát tập đầu đã mở đúng tên tập và kênh. Ảnh minh họa tái sử dụng từ dự án; không sao chép bản ghi âm/video.

## Kiểm chứng

- 382 kiểm tra tự động đạt; TypeScript không có lỗi; diff không có lỗi khoảng trắng.
- Đã kiểm tra màn hình sáng/tối, điều hướng nội dung, tên trang và việc bỏ thẻ cũ. Khung nội dung rộng 374px có scrollWidth 374px, không tràn ngang. Không có thông báo lỗi bảng tin trong lượt xem mặc định.
- Đã mở video và podcast, xác nhận iframe đúng nguồn và được gỡ khi đóng. Không đăng nhập hoặc ép phát nội dung của nền tảng ngoài trong kiểm tra.
- Bóp đủ 20 bong bóng, kiểm tra trạng thái hoàn thành và khay mới trở về 0/20. Ghép đôi ghi nhận lượt lật và chơi lại về 0 lượt.
- Nhóm bạn bè/đã lưu hiển thị đúng yêu cầu đăng nhập cho khách; kiểm tra tự động riêng bao phủ xác thực, quyền xem, kết nối và lưu dữ liệu.
- Công cụ Soạn đồ nhanh mở bình thường. Chuyển sang Tiện ích và trở về Khám phá hoạt động; mã và CSS Tiện ích giữ nguyên so với v38.
- Ảnh kiểm chứng: explore-redesign-20261004-light.jpg và explore-redesign-20261004-dark-podcast.jpg.
