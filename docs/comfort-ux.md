# Hôm nay và Việc: hữu ích trước khi yêu cầu tương tác

Ngày cập nhật: 05/10/2026.

## Căn cứ và giới hạn

- [PwC, Hopes and Fears 2025 – Vietnam highlights](https://www.pwc.com/vn/en/publications/2026/hopes-fears-vietnam-2025.pdf): khảo sát 1.040 người lao động Việt Nam ghi nhận mệt mỏi và áp lực tài chính. Mẫu này không đại diện cho toàn bộ người trẻ Việt Nam.
- [Decision Lab, Vietnam digital landscape Q3 2025](https://www.decisionlab.co/blog/vietnams-digital-landscape-q3-2025): mô tả nhu cầu sử dụng thuận tiện, khám phá và giá trị rõ ràng của công cụ số. Đây không phải bằng chứng mọi người dùng đều muốn cùng một cách dùng.
- [Nielsen Norman Group, 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/): hỗ trợ quyền kiểm soát, hoàn tác, nhận diện nội dung và giảm thông tin thừa.

Từ các nguồn này và yêu cầu của chủ sản phẩm, giả thuyết thiết kế là: cho thấy lợi ích cụ thể trước, cho phép đọc mà chưa hành động, và giảm bước nhập bắt buộc. Chưa có thử nghiệm người dùng chứng minh bản cập nhật tiết kiệm thời gian hoặc làm giảm căng thẳng.

## Nội dung và luồng đã xây dựng

**Hôm nay** mở ở “Khám phá nhẹ”. Mỗi lượt chỉ có hai thẻ, đổi sang cặp khác khi người dùng chọn; tổng cộng sáu nội dung. Mẹo ngắn hiện ngay, bài mở rộng gắn với cẩm nang đã xuất bản trong ứng dụng. Các chủ đề là nhà trọ, ở ghép, bữa ăn, báo chậm tiến độ, phí tự gia hạn và nhờ hỗ trợ cụ thể. Ảnh có nhãn minh hoạ. Người dùng có thể sao chép, mở công cụ hoặc đóng thẻ.

“Gỡ rối nhanh” mở bốn công cụ: bữa ăn, soạn lời, chia hoá đơn và soạn đồ. Trang vẫn giữ lối vào bản ghi, checklist đang dở, lịch, kế hoạch và nhật ký. Lợi ích hiển thị mô tả đúng công cụ hoặc dùng nguyên ghi chú đã lưu; không suy ra ý nghĩa từ tên việc. Một mốc đáng xem lại có thể xuất hiện từ dữ liệu thực; lựa chọn chỉ nhận gợi ý khi hỏi vẫn được tôn trọng.

Widget Hôm nay trên màn hình chính đổi từ việc dọn bàn có sẵn sang mẹo xem trước. Widget xem nhanh dùng số việc thật do người dùng chọn thay vì danh sách mẫu.

**Việc** có tên ổn định và mặc định chỉ hiện năm bản ghi, xem thêm khi muốn. “Ghi một dòng” chỉ cần nội dung; ghi chú và ngày được mở khi cần. Mặc định dòng này ở Ghi nhanh, chỉ vào Việc khi người dùng chọn rõ. Đọc chi tiết không mở bàn phím; chỉnh sửa là bước riêng.

Người dùng có thể chỉ xem một việc, dời ngày, tạm cất, mở lại và hoàn tác. Tạm cất giữ nguyên ID, nội dung, nguồn, ngày và ghi chú; không tạo bản sao. Các công cụ liên quan chỉ mở theo lựa chọn, không tự phân loại hay gửi nội dung ghi chú sang nơi khác.

## Dữ liệu và kiểm tra

Dùng trường lưu trữ hiện có `archivedAt`; không đổi định dạng tài khoản hoặc bản sao. Chỉ báo lưu thành công khi cơ chế lưu trả về thành công. Bản nháp giữ lại khi lưu lỗi; chỉnh sửa kiểm tra bản lưu có thay đổi; hoàn tác từ chối ghi đè thay đổi mới hơn. Giao diện ghi chú dạng giấy vẫn có quản lý ngày, nhãn và lưu trữ. Trạng thái đọc, bản nháp và hoàn tác được đặt lại theo tài khoản.

Cần tiếp tục quan sát với người dùng thật: họ có hiểu khác biệt Ghi nhanh/Việc, có nhận ra lợi ích trước khi mở thẻ và có tìm được công cụ cần dùng. Theo dõi bằng phiên thử có đồng ý, không lấy số việc hoàn thành hay số ngày dùng liên tục làm mục tiêu trải nghiệm.

## Tiếp nối ngữ cảnh khi mở công cụ

Thẻ khám phá có lối mở công cụ trực tiếp ngay trên bìa. Thẻ ở ghép, báo tiến độ và nhờ hỗ trợ đưa đúng mẫu vào phần xem trước của Soạn lời. Thẻ phí gia hạn mở một mẫu ghi chú chưa lưu; người dùng sửa và chọn lưu. Thẻ góc đặt đồ mở đúng khu vực lối ra. Lối vào bài đọc và lối vào công cụ được phân biệt bằng ID để không lẫn “xem nguyên liệu đang có” với “xem công thức”.

Trong Việc, thao tác mang nội dung sang Soạn lời là lựa chọn riêng, đưa đúng tiêu đề và phần chữ đang mở; không phân loại từ khoá, không tự viết thêm câu hoặc tạo nhiệm vụ. Phần bản gợi ý hiện trước các ô tạo mẫu. Người dùng có thể thêm vào cuối, xem lại trước khi thay thế, hoặc đóng mẫu. Thay thế bản đang viết cần một lần xác nhận riêng; hoàn tác từ chối ghi đè phần đã sửa tiếp. Bản gợi ý và bản đang viết giữ nguyên khi kết hợp vượt giới hạn ký tự.

Các mẫu chỉ hiện thành bản xem trước khi mở; không tự lưu hay gửi. Ngữ cảnh tạm thời gắn với tài khoản đang mở và được dùng một lần. Phần chữ đang gõ được giữ ở giao diện khi lưu lỗi để thử lại hoặc sao chép. Các ô tạo mẫu cũ vẫn có đủ tình huống, giọng, nội dung và thời điểm, đặt dưới phần tuỳ chọn.
