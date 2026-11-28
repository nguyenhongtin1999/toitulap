# Rà soát và tiếp tục · 02/10/2026

Đã đọc metadata của Site đang hoạt động và mở lại nguồn của bản 20 trước khi sửa. Phiên cũ còn giữ nguồn bản 19 với thay đổi Mood chưa ghi nhận; phiên đó được giữ nguyên. Nguồn mới đã có đầy đủ phần nâng cấp chính được xuất bản ở bản 20. Không khôi phục lùi hoặc tạo Site khác.

## Đối chiếu yêu cầu gần đây

| Yêu cầu | Hiện trạng trong nguồn đã mở |
| --- | --- |
| Đổi Ăn gì thành Ăn uống, giữ Bếp nhỏ của bạn | Tên, header và mục màn hình chính dùng tên mới; không còn nhãn Ăn gì trong các thành phần hiển thị được tìm kiếm |
| Đổi Ví thành Ví tự lập và tiêu đề phụ phù hợp | Dùng Ví tự lập / Chủ động từng khoản tiền |
| Bổ sung Mặc gì, Đi lại, Tâm trạng và Sức khoẻ | Bốn biểu tượng đã nằm trong bộ 12 app trên màn hình chính, cùng thư viện/tìm kiếm/hoạt động gần đây |
| Ăn uống sáng/tối, bỏ mini app Hẹn giờ, căn giữa header | Có workspace và CSS riêng; không còn Hẹn giờ trong Meal. Bộ hẹn giờ Giặt đồ là tính năng của trang khác |
| Ví và Giấy tờ có bố cục theo chủ đề | Có workspace, bộ nội dung và stylesheet riêng. Giấy tờ có thư viện tám mẫu điền, preview A4 và xuất; không tự nộp hồ sơ |
| Sức khoẻ và Đi lại đủ các mini app OS và nội dung thiết yếu | Mỗi workspace có tám công cụ, nguồn/hướng dẫn, tìm kiếm, widget, dock và điều khiển; giữ giới hạn phiên và nguồn giá/ngày đọc thực |
| Tâm trạng, nội dung cho mình và bạn bè, ảnh/sticker và OS | Tám mini app, 16 cẩm nang, hai sticker, bộ đếm và âm thanh thật, lời nhắn/lời hẹn, Nhật ký, widget/dock/tìm kiếm/điều khiển đã có trong bản 20 |
| Dùng mẫu từ hai thư mục Drive được gửi | Reread hai listing và HTML block-901.html qua kết nối Drive. Mapping của các mẫu đã đọc nằm trong DRIVE_REUSE.md; không chạy script mẫu, không sửa Drive hoặc chia sẻ tệp |

Đây là đối chiếu yêu cầu đã nêu với nguồn đang hoạt động, không phải tuyên bố đã hoàn tất toàn bộ lộ trình nội dung 93 mục. Những nguồn nhạy cảm đang được giữ lại trong danh mục cũ không tự được mở chỉ vì công cụ cùng chủ đề đã xuất bản. Không kiểm thử lại đăng nhập Google/Firebase tương tác, tạo tài khoản Admin, gửi email/SMS, gọi cấp cứu hay nộp hồ sơ trong lượt này.

## Phần còn thiếu được hoàn thiện

1. Cảm xúc hoặc năng lượng đã chọn cũng được coi là bản ghi chưa lưu, kể cả ô ghi chú trống. Chỉ đúng bản đã lưu Nhật ký mới giải quyết cảnh báo; đổi lựa chọn tiếp tục là bản chưa lưu.
2. Lời hẹn giữ cả cách gặp, thời lượng và các câu muốn hỏi trước, kể cả khi chưa nhập giờ/chi phí. Các dấu chọn xuất dưới nhãn cá nhân “Điều mình muốn hỏi trước”, không giả định người bạn đã đồng ý. Sao chép đúng bản giải quyết cảnh báo; chỉnh sửa sau đó lại nhắc.
3. Chọn gợi ý Một bước khi đang có nội dung tự viết phải xem hai bản và chọn giữ hoặc thay. Đóng/Escape cũng giữ nội dung đang viết.
4. Preview Nhật ký có nút sao chép trực tiếp, vẫn dùng được khi chưa thể lưu vì trạng thái hoặc giới hạn hiện hữu.
5. Trung tâm điều khiển nói rõ bản trong lượt mở mất khi thoát, khóa app hoặc tải lại. Bảo vệ màn hình khóa vẫn thực thi ngay; không thêm lưu cảm xúc tự động hay đồng bộ mới.
6. README được cập nhật theo tám công cụ hiện tại của Sức khoẻ, Đi lại và Tâm trạng, thay cho mô tả sơ khai trước đó.

## Kiểm chứng

Các hàm phát hiện bản chưa lưu, lời hẹn và quyết định thay bước được dùng trực tiếp trong UI, có ba bài hồi quy mới trong tests/mood-os.test.mjs. Kiểm tra trình duyệt chỉ dùng dữ liệu giả trong preview, giữ nguyên dữ liệu/tài khoản trên bản chạy thật.

- Tái hiện lỗi cũ: chọn Buồn nhưng không nhập ghi chú rồi thoát không có cảnh báo. Sau sửa, cả lựa chọn cảm xúc riêng và năng lượng riêng đều mở “Giữ lại bản ghi?”, giữ đúng lựa chọn trong bản xem trước.
- Chọn Gọi online, 30 phút và “Mỗi người được bỏ qua câu hỏi”, không nhập giờ hoặc chi phí: cảnh báo có đủ ba lựa chọn; Tiếp tục viết giữ nguyên chúng.
- Một lần sao chép lời hẹn bị trình duyệt từ chối: UI báo chưa sao chép được và cảnh báo thoát vẫn còn. Không coi lần thử đó là thành công. Bản xem trước Nhật ký sau đó sao chép được; đã đối chiếu trực tiếp nội dung clipboard gồm ngày và năng lượng Ít sức. Không tạo mục Nhật ký thử trên bản chạy thật.
- “Giữ bước đang viết” và Escape giữ đúng chuỗi tự viết. “Dùng bước mới” thay bằng đúng gợi ý đã xem, không tạo bản ghi bền vững. Hộp xác nhận đã kiểm tra trực quan ở Sáng và Tối; ảnh nằm cùng tài liệu này.
- Sau kiểm tra, trả giao diện về Sáng và rời bản nháp kiểm thử bằng lựa chọn rõ ràng của UI. Không gọi, gửi lời nhắn, nộp hồ sơ hoặc thay quyền tài khoản.

Quy trình kiểm chứng cuối chạy TypeScript, build và toàn bộ test trước khi push, đóng gói rồi xuất bản đúng Site hiện tại. Quyền truy cập của chủ sở hữu được giữ nguyên.
