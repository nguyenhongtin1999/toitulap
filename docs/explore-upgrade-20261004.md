# Khám phá — nâng cấp ngày 04/10/2026

Nâng cấp page 2 trên nền giao diện v41 đã được khôi phục. Các trang Hôm nay, Tiện ích, hình nền, ghi chú và công cụ đời sống giữ nguyên mã nguồn của v41.

## Trải nghiệm

- Bốn mục luôn hiện: Cho bạn, Học nhanh, Kết nối, Thư giãn. Bộ sưu tập nằm ở biểu tượng dấu trang trên tiêu đề.
- Cho bạn có tối đa năm lựa chọn ngắn: mẹo nổi bật, một mẹo tiếp theo, một video, một trò chơi và một podcast. Gợi ý đổi theo ngày Việt Nam và ưu tiên tối đa ba chủ đề đã chọn.
- Học nhanh có tám mẹo, mỗi mẹo đúng ba bước, thời gian làm ước lượng và nút mở công cụ phù hợp. Lọc theo sáu chủ đề; ban đầu hiện bốn mẹo rồi có thể mở rộng.
- Video dùng ảnh bìa từ đúng video YouTube, tên tác giả, ba ý chính và đường dẫn nguồn. Trình phát tải khi mở, không tự phát, yêu cầu phụ đề tiếng Việt khi video hỗ trợ. Thời lượng chỉ hiện sau khi YouTube cung cấp giá trị thật.
- Podcast có tên tập, kênh, gợi ý lúc nghe, trình phát Spotify và liên kết nguồn. Ảnh địa phương được ghi rõ là minh họa.
- Kết nối chứa bảng tin cộng đồng, bảng tin bạn bè và ô đăng bài. Bài dài có Đọc tiếp; tác giả có thể sửa nội dung nhưng giữ nguyên chủ đề và người được xem.
- Bộ sưu tập có tìm kiếm và lọc mẹo/video/podcast/bài viết. Khách được hướng dẫn đăng nhập để lưu vào tài khoản.
- Có Ẩn nội dung này, Ít nội dung như này và Hiện lại tất cả. Khi mở công cụ từ mẹo rồi quay về, mục, bộ lọc và vị trí đọc được giữ trong phiên.

## Dữ liệu và quyền

Bài viết, bình luận, tương tác, kết nối và nội dung đã lưu dùng D1 và tài khoản hiện có. Chủ đề ưu tiên, nội dung ẩn và lựa chọn ít tương tự là thiết lập trên thiết bị, có khóa riêng cho khách hoặc từng tài khoản. Bộ nhớ mục/vị trí đọc chỉ tồn tại trong phiên.

Migration bổ sung `drizzle/0003_rich_carnage.sql` chỉ tạo bảng báo cáo cùng hai chỉ mục. Các migration trước không thay đổi. Báo cáo giữ bản chụp nội dung tại thời điểm gửi, không xuất hiện trong bảng tin. Chỉ quản trị viên được xác thực ở server có quyền đọc hoặc xử lý. Gỡ bài xóa bài và các mục lưu liên quan; bản báo cáo vẫn được giữ theo khóa ngoại nullable.

## Kiểm chứng

- `npx tsc --noEmit`: đạt.
- `node --test tests/*.test.mjs`: 388 kiểm tra đạt, không lỗi. Bao gồm kiểm tra SQLite cho sửa bài, giữ phạm vi người xem, báo cáo riêng tư, chống báo cáo trùng, phân quyền quản trị và xử lý giữ/gỡ bài.
- Bản dựng đã xác thực bằng helper `build-site.mjs`, gồm kiểm tra nội dung và artifact Worker. Sáu kiểm tra `tests/rendered-html.test.mjs` chạy lại trên bản dựng mới đều đạt.
- Migration 0003 áp dụng thành công vào D1 cục bộ.
- Giao diện preview: kiểm tra bốn mục, chọn tối đa ba chủ đề, lọc Nhà cửa, mẹo ba bước, mở công cụ và quay về, ẩn nội dung qua tải lại, khôi phục gợi ý, bộ sưu tập cho khách, cộng đồng/bạn bè trống, một chạm bong bóng và giao diện sáng/tối.
- YouTube tải đúng video tài chính và cung cấp thời lượng 15:39. Spotify tải đúng tập Nỗi sợ trưởng thành và tuổi tác. Không kiểm chứng phát hết video/podcast hoặc đăng nhập dịch vụ ngoài.
- Khung Khám phá không tràn ngang: `clientWidth` và `scrollWidth` cùng 374px trong preview.

Ảnh kiểm chứng: [sáng](explore-upgrade-20261004-light.jpg), [tối](explore-upgrade-20261004-dark.jpg), [video](explore-upgrade-20261004-video.jpg).

## Nguồn nội dung ngoài

- [The Present Writer — 5 điều quản lý tài chính làm thay đổi cuộc đời tôi](https://thepresentwriter.com/5-dieu-quan-ly-tai-chinh-lam-thay-doi-cuoc-doi-toi/)
- [The Present Writer — hướng dẫn The Present Day Planner](https://thepresentwriter.com/day-planner-how-to/)
- [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)
- [Spotify — Nỗi sợ trưởng thành và tuổi tác](https://open.spotify.com/episode/29aZqWEIR2NIfnJswp9Ehm)
- [Spotify — Tiếng vỡ của tâm hồn](https://open.spotify.com/episode/005ORCiLzIcTc7aREkVXCw)

Các mẹo và tóm tắt được ghi rõ là biên tập của Tôi Tự Lập. Không tạo tài khoản, bài viết, số tương tác hoặc thời lượng giả.
