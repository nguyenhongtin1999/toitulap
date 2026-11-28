# Nối luồng chỗ ở, chuyển phòng và soạn đồ

Ngày 28/09/2026 · kế thừa v65 (`46e13210c4f71ca55f857c7c8de0584f56e0e764`). Đây là đợt tiếp nối phần Đ2 của kế hoạch nguồn, không thay đổi xác thực, DNS, thanh toán hoặc quyền xem Site.

## Đã triển khai

- **Chỗ ở & chuyển phòng** có trong Thư viện → Đời sống, Khám phá và kết quả tìm kiếm. Bảng tối đa sáu phòng lưu tiền thuê, phụ phí, đi lại, cọc, thời gian di chuyển, sáu tiêu chí tự đối chiếu và ghi chú riêng. Tiêu chí ưu tiên được đưa lên đầu; không có xếp hạng tự động hoặc giá thị trường giả định. Trường chưa nhập và “Chưa kiểm tra” không bị coi là 0/không phù hợp.
- **Chuẩn bị chuyển** lưu ngày dự kiến, khoản chi, cọc cần có và cọc chờ nhận. Tổng cần chuẩn bị chỉ tính phần chi/cọc chưa hoàn tất, không khấu trừ tiền cọc chưa nhận. Có mẫu tên khoản chưa có giá và lấy tiền thuê/cọc từ phòng người dùng chọn; không tự đặt ngày chuyển hoặc kết luận thuê.
- **Nối Ví** có xem trước/chọn từng dòng. Khoản chi/cọc đi vào phần cần dành; cọc chờ nhận đi vào lịch thu và không thay số dư. Dòng dùng ID ổn định để nhập lại không nhân đôi. Dòng đã có không được chọn sẵn; chọn cập nhật là thay nội dung/ngày/trạng thái của dòng đó. Đây là bản sao theo hành động người dùng, không đồng bộ ngầm giữa hai công cụ.
- **Nối công cụ**: danh sách đồ cần thêm → Cần mua có xem trước; mục bàn giao → Việc có bước chọn/chống trùng; báo chuyển → Soạn lời có bản gợi ý chứa ngày đã nhập, chỉ thay bản nháp khi người dùng chọn dùng; Soạn đồ mở danh sách đang chuẩn bị để tiếp tục hoặc tạo mẫu ra riêng.
- **Bàn giao** gồm checklist sửa/thêm/xóa được, ghi chú và nơi tự giữ ảnh/tài liệu. Có bản văn bản xem trước để sao chép/tải. Không tải ảnh giấy tờ, ký biên bản, gửi chủ nhà hoặc bảo đảm hoàn cọc.
- **Soạn đồ** giữ danh sách cũ tương thích. Có tên, cất bản, mở lại, chọn giữ danh sách đang mở và xóa một bản; tối đa tám bản đã cất ngoài bản đang mở, đồng thời giữ giới hạn dung lượng. Bản mới bắt đầu trống dấu tích, bản mở lại giữ tiến độ. Kho lưu không lồng bản lưu vào nhau.
- **Mẫu soạn đồ**: đi chơi/du lịch, công tác, về quê, túi hằng ngày, ra riêng/chuyển phòng. Mỗi món vẫn sửa/bỏ được. Nội dung dùng đồ thực sự cần, không bắt mua mới hoặc chứa thông tin thuốc/liều điều trị.
- **Khám phá** có thêm ba hướng dẫn: tiền chuyển phòng, đi xem phòng, chuẩn bị bàn giao; tổng 25. Kho 93 điểm nguồn có ghi trạng thái triển khai riêng cho các điểm liên quan. Bản nháp chuyên sâu không tự được xuất bản.

## Dữ liệu

`ttl-life-moving-v1` là nhóm riêng tư mới, mặc định trên thiết bị. Đồng bộ cần đồng ý riêng; quyền bật Finance/Packing trước đây không cấp quyền Moving. Nhóm tham gia xuất, nhập có chọn, xóa, pending backup và kiểm tra chủ sở hữu hiện hữu. Không cần migration D1 mới.

Packing thêm trường tùy chọn `title` và `trips`; bản v65 thiếu hai trường vẫn đọc được. Mỗi bản cất lưu snapshot không có `trips` bên trong. Gói HTML ngoại tuyến có thể giữ các bản đã cất khi người dùng chọn nhóm Soạn đồ; màn ngoại tuyến chỉ sửa danh sách đang mở. Nhãn tải đã nêu rõ phạm vi dữ liệu đó.

Giới hạn Moving: 6 phòng, 80 khoản, 30 mục bàn giao, 140 KB. Packing: 120 món mỗi danh sách, 8 bản cất, tổng 140 KB. API vẫn áp dụng tổng tài khoản 450 KB. Nội dung quá giới hạn bị từ chối với trạng thái lỗi lưu; không cắt ngầm danh sách riêng. Bản trên máy không được mã hóa bởi PIN.

## Kiểm chứng và phạm vi còn lại

Bộ kiểm thử mới kiểm tra phép cộng/ô chưa biết, không trừ cọc chưa nhận, chuyển khoản theo lựa chọn/không trùng, tương thích dữ liệu cũ, snapshot độc lập, đổi chuyến giữ tiến độ, giới hạn bản cất, JSON xuất/nhập và API với hai chủ sở hữu/đồng ý riêng. Chạy cùng kiểm thử cũ, kiểm tra TypeScript và build Worker.

Chưa kiểm thử tương tác trên điện thoại thật; kết nối preview trước đây bị chặn bởi chính sách truy cập, không dùng địa chỉ sản xuất làm đường kiểm thử thay thế. Bảng so sánh cuộn ngang trong vùng riêng, các thành phần dùng màu sáng/tối và dialog có quản lý focus hiện hữu. Cần kiểm tra bàn phím iOS/Android và bố cục chữ lớn trên thiết bị thật.

Chưa có định giá/xác minh phòng thật, lời mời nhóm ở ghép, tài liệu ký/xử lý tranh chấp hoặc lưu ảnh hiện trạng. Nội dung chuyên môn, AI/OCR, push nền và cộng đồng vẫn cần đợt triển khai và điều kiện riêng đã ghi trong kế hoạch.
