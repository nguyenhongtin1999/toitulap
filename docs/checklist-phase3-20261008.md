# Checklist — đợt 3: Cá nhân hóa và đánh giá

Nối tiếp bản v123, theo kế hoạch đã chấp thuận: gợi ý theo câu trả lời, bản rà ngắn, cải thiện lịch sử và giữ dữ liệu lâu dài, đo giá trị bằng ghi nhận có cơ sở. Giữ nguyên thư viện hai cột, hình minh họa, bốn loại nội dung và hệ giao diện Sáng/Tối hiện có.

## Hành vi

- Mỗi câu “Chưa” trong bốn khảo sát có một bước tiếp theo phù hợp. Khi mở mẫu, các mục liên quan được chỉ rõ; gợi ý không tự tạo lượt, việc hoặc dấu tích. Lượt đang dở được ưu tiên trước gợi ý mới. Gợi ý tự động chỉ đọc khảo sát của kỳ hiện tại, dừng khi tắt dùng lịch sử. Câu đã đổi nội dung và khảo sát riêng không bị gán vào quy tắc của thư viện.
- Rà ngắn là lựa chọn hiển thị của người dùng cho những mẫu có phần có thể thu gọn. Tiến độ và hoàn tất vẫn tính đủ các mục. Mục cần xử lý, đang chờ và liên quan tới câu trả lời luôn hiện. Phiếu an toàn, tài chính, thực phẩm, chuyến đi và mẫu riêng/đã đổi lời giữ nguyên phạm vi. Nút xem đủ ghi rõ mục chưa rà ở phần đang ẩn.
- Nút Lịch sử đặt cạnh Đã xong và Tạo danh sách ở đầu trang. Tìm theo tên, nội dung đã lưu, ghi chú và ngày; lọc theo trạng thái, bốn loại nội dung và tháng. Lượt được nhóm theo tháng/năm, hiển thị ngày giờ Việt Nam; mỗi lần hiện 20 lượt và có nút xem thêm. Ghi nhận lợi ích sau đó không đổi ngày của lượt rà.
- “Lượt này giúp gì cho bạn?” là phần tùy chọn, ban đầu đóng. Người dùng có thể ghi mức hữu ích; chọn đúng mục phát hiện bỏ sót/đã xử lý; ghi lần thực tế phải chuẩn bị lại; và ghi thời gian/tiền tiết kiệm khi có cơ sở xác nhận. Không tự suy ra lợi ích từ dấu tích, lượt mở lại hoặc thời gian dùng ứng dụng. Bỏ trống là chưa biết; số 0 chỉ có khi người dùng nhập. Có thể sửa hoặc bỏ ghi nhận mà giữ nguyên phiếu.
- Bản tổng hợp trong Lịch sử chỉ cộng số đã ghi, kèm số lượt có dữ liệu cho từng chỉ tiêu. Không chấm điểm cuộc sống, tạo chuỗi thành tích hay hiển thị tiết kiệm ước lượng.
- Xuất bản sao toàn bộ Checklist ngay trong Lịch sử. Tệp tương thích với phục hồi JSON có xem trước ở Cài đặt và hoạt động → Dữ liệu của tôi. Không tự xóa lượt cũ; gần đầy có hướng dẫn xuất trước khi xóa từng lượt. Giới hạn hiện có: 150 lượt, 20 mẫu riêng, 140.000 ký tự cho nhóm Checklist; không hứa lưu vô hạn.

## Bảo toàn dữ liệu

Giữ khóa `ttl-os-checklists-v1` và định dạng `version: 1`. `run.feedback` là trường tùy chọn có phiên bản và ngày riêng; validator kiểm tra loại, giới hạn số, ID mục thuộc lượt và độ dài ghi chú. Dữ liệu v120–v123 không được di chuyển hoặc sửa lời khi đọc. Cập nhật ghi nhận không đổi `items`, `context`, `updatedAt` của lượt hoặc `confirmedAt`. Chỉnh mẫu riêng đã có ghi nhận cất lượt cũ để giữ toàn bộ mối liên hệ với mục đã ghi.

Tái sử dụng lưu và đồng bộ theo chủ tài khoản của ứng dụng; không thêm khóa dùng chung, nguồn phân tích hay cơ sở dữ liệu mới. Lịch sử chỉ tìm nội dung trong bản Checklist đã lưu. Tên, dữ liệu nguồn đang sống và ghi nhận riêng không được thêm vào ngữ cảnh Trợ lý.

## Kiểm tra

- Bộ ca nghiệp vụ mới: 16 câu khảo sát; tắt dùng lịch sử/kỳ mới; gộp các mục liên quan; tiến độ bản rà ngắn; các mục không được ẩn; ghi nhận tự nguyện; phân biệt chưa biết và số 0; báo cáo không hợp lệ; giữ ngày rà; tìm/lọc lịch sử theo giờ Việt Nam; sao lưu/phục hồi cả dữ liệu cũ và phiếu riêng; giữ nguyên 150 lượt khi hết dung lượng.
- Kiểm tra render và thao tác: bản ngắn/đầy đủ, toàn bộ câu khảo sát, trường nhập và lựa chọn lợi ích, số liệu chưa biết, ghi nhận có sửa/xóa, lịch sử nhóm tháng và phân trang. Render không ghi dữ liệu hoặc điều hướng; callback chỉ chạy khi người dùng thao tác.
- Kiểm tra TypeScript, bản xây dựng Worker và toàn bộ bộ kiểm tra của ứng dụng qua quy trình xuất bản.
- Chưa kiểm tra trực quan bằng trình duyệt hoặc điện thoại thật: môi trường không cung cấp kỹ năng điều khiển trình duyệt bắt buộc cho preview. Không dùng đường dẫn hoặc công cụ thay thế để vượt giới hạn đó.
