# Thư viện Những điều đã giữ

Phần nội dung của trang Đã lưu chuyển từ hàng nhỏ đồng dạng sang các dải thẻ theo nguồn, cùng cách duyệt thư viện Việc. Giữ nguyên thẻ tiêu đề, tìm kiếm, bộ lọc, bộ sưu tập và các thao tác lưu hiện có.

- Dùng lại ChecklistLibraryCard, RecipeCard, ClothingSavedCard, NotesCard và LaundryReceiptCard. RecipeCard được tách từ trang Ăn uống; các thao tác lưu của trang gốc giữ nguyên.
- Cẩm nang, tài liệu, ảnh, đường dẫn và bản ghi dùng bề mặt SourceContentCard chung với Việc. Bài viết giữ tác giả, avatar hiện tại, nội dung và ảnh được phép xem.
- Mỗi nguồn có tối đa bốn thẻ xem nhanh, cuộn ngang, chỉ báo mép cuộn và Xem tất cả. Kết quả tìm kiếm hoặc nguồn đã chọn chuyển sang lưới. Không tràn chiều ngang trên điện thoại.
- Tuỳ chọn và liên kết thư mục nằm ngoài nút mở thẻ. Mở thẻ đi tới nội dung gốc; không ghi dữ liệu khi duyệt. Một nội dung trong nhiều thư mục chỉ hiện một lần. Nguồn không còn tồn tại có trạng thái cần kiểm tra.
- Tiếp tục loại trừ mini app khỏi nội dung Đã lưu, kể cả dấu lưu cũ.

Kiểm tra: TypeScript, bộ kiểm tra dữ liệu Đã lưu, thao tác React với thẻ thực, và hành vi thư viện Việc sau khi chia sẻ thành phần. Dữ liệu minh hoạ kiểm thử tách khỏi dữ liệu tài khoản.

Xác minh ngày 26/10/2026: 54 bài kiểm tra liên quan đạt; TypeScript và bản dựng đạt. Kiểm tra trình duyệt với dữ liệu minh hoạ ở 390 px sáng/tối và 320 px: không tràn trang, không có nút lồng nhau, tìm không dấu trả đúng tệp, cuộn thẻ và chuyển nguồn đúng vị trí. Sửa nút mở bản phối ở trạng thái chỉ đọc để không bị bó chiều ngang. Ảnh kiểm tra: `qa/saved-native-library-20261026.jpg`.

## Hoàn thiện thẻ Khám phá

Chia sẻ GuideCard và các thẻ bài đọc, video, podcast giữa trang gốc và Đã lưu. Giữ bìa, chủ đề, tác giả và tên tập từ danh mục hiện hành. Thẻ xem trước không khởi chạy trình phát. Các nút lưu ở trang gốc tiếp tục hoạt động độc lập với nút mở; bản xem trong Đã lưu dùng menu đã có.

Khi tiếp tục một bản ghi video, podcast hoặc bài đọc, mở đúng mục trong Khám phá qua mã nội dung đã kiểm tra. Các mã không tồn tại không mở trình phát. Vị trí cuộn ngang của mỗi nguồn được giữ khi vào Xem tất cả rồi quay lại, và được giới hạn theo kích thước dải thẻ.

Kiểm tra bổ sung: 19 kiểm tra liên quan đạt, gồm thẻ dùng chung, các nút lưu tại trang gốc, mã nội dung hợp lệ, tiến độ cẩm nang và khôi phục vị trí cuộn. Dữ liệu kiểm thử không được ghi vào tài khoản.

Rà soát trình duyệt bổ sung: 390 px sáng/tối và 320 px đều không tràn trang, không có nút lồng nhau hoặc trình phát tự mở. Vị trí ngang 498 px được khôi phục nguyên vẹn sau Xem tất cả → Mọi nguồn. Vị trí tiêu đề nguồn tính cả khoảng đệm dành cho thanh tiêu đề và hiệu ứng mờ của khung app. Ảnh kiểm tra: `qa/saved-discovery-cards-20261026.jpg`.
