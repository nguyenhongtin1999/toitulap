# Hôm nay, Nhật ký hoạt động và Lịch

Hôm nay ưu tiên gợi ý đời sống theo giờ Việt Nam, hoặc lịch sinh hoạt người dùng tự chọn. Thẻ nổi bật, hai lựa chọn ảnh và các gợi ý ngắn mở đúng công cụ hoặc hướng dẫn. Các mục “Tiếp phần đang dở” và “Dùng nhanh” đã được gỡ khỏi trang này; gợi ý buổi chiều không chèn lại việc đang dở. Danh sách mở rộng giữ đủ nội dung khi người dùng chọn tìm món ăn. Giữa đêm và giờ nghỉ sau ca vẫn là các khung yên, không chèn việc nhà hoặc kế hoạch phải hoàn thành.

Nhật ký là bản xem lại hoạt động theo ngày/buổi. Lịch đọc cùng dữ liệu và đánh dấu ngày có hoạt động hoặc ghi chú. Ghi chú tự viết nằm trong mục phụ, giữ nguyên các ghi chú trước đây. Thêm/sửa/xem lời nhắc, lịch lặp và xuất ICS vẫn hoạt động.

## Dữ liệu thật và cách ghi

- `activityRows` chỉ đọc dấu đã lưu, không viết vì mở trang. Không dùng `updatedAt` chung, ngày đến hạn, mẫu gợi ý hoặc tên ID để đoán ngày đã thực hiện.
- Bữa ăn/nước có ngày vẫn được xem lại kể cả khi bản trước chưa có giờ. Thời điểm hoàn thành của Việc và `confirmedAt` của Checklist là mốc riêng; lượt cũ không có xác nhận không bị đoán từ `updatedAt`.
- `withActivity` tạo mốc khi có thay đổi ăn, uống, đánh dấu mua, xếp đồ, xác nhận đủ đồ, bước Nhà, khoản trả hoặc lời nhắc đã xem. Mốc chỉ trở thành dữ liệu khi cùng bản nguồn đã được lưu thành công. Xem lời nhắc không có nghĩa đã đến hẹn hoặc làm việc đó.
- `activity` là trường tuỳ chọn ngay trong sáu công cụ nguồn. Mỗi bản chứa loại thao tác, ID nguồn, ngày và giờ ghi; không sao chép nội dung riêng sang Nhật ký. Lựa chọn đồng bộ từng công cụ, tài khoản chủ sở hữu và quy trình D1 hiện tại được giữ nguyên. Không tự bật quyền đồng bộ.
- Nạp dữ liệu, nhập bản sao hoặc mở lại bản Soạn đồ không tạo dấu thực hiện mới. Snapshot chuyến đi không nhân bản lịch sử; đổi danh sách giữ lịch sử nguồn.
- Hoàn tác dấu trong ngày gỡ mốc tương ứng của ngày này; dấu ở ngày trước vẫn được giữ khi đổi trạng thái cho chu kỳ mới. Xoá bữa/nước hoặc mục mua không để lại mốc nguồn sai. Dữ liệu hiện có không bị tự dọn để nhường chỗ.

## Khảo sát nhìn lại

Các câu về bữa ăn, giấc ngủ, học/làm, khoảng nghỉ, di chuyển và buổi tối cho phép chọn/bỏ qua/sửa. Đây là thông tin người dùng tự xác nhận, tách khỏi dấu từ ứng dụng. Lựa chọn muốn nghe nhạc, nghỉ hoặc đang cần gì chỉ là ý định, không thành hoạt động đã làm.

`recordRhythmReview` giữ ngày được chọn và thời điểm xác nhận riêng, có `origin: 'review'`. Không cho tạo dữ liệu cho ngày tương lai. Câu nhìn lại cho hôm nay chỉ mở khi đã đến khoảng phù hợp; câu đã được tự ghi trước đó vẫn có thể sửa. Câu cũ và thống kê nhịp ngày dùng chung một bản ghi theo ngày/câu, có kiểm tra bản gốc khi sửa. Không biến câu trả lời “ăn rồi” thành một bữa ăn khác trong Thực đơn, không tạo Việc hoặc điểm sức khoẻ.

## Giới hạn và phục hồi

Mỗi công cụ giữ tối đa 240 mốc tự động trong giới hạn JSON đang có. Nếu không còn chỗ cho mốc, thay đổi chính vẫn được lưu khi còn dung lượng; thông báo chỉ rõ lần đó chưa vào Nhật ký. Người dùng có thể tải bản sao công cụ và chủ động xoá từng mốc trong “Nguồn & bản ghi của bạn”. Xoá mốc giờ không xoá dữ liệu nguồn, nên bản nguồn có ngày vẫn có thể xuất hiện theo ngày ấy. Khảo sát giữ giới hạn 540 câu và cơ chế xuất/xoá hiện tại; ghi chú cũ được giữ nguyên.

Định dạng xuất/nhập công cụ, bản thiết bị và bản tài khoản đều giữ trường mới. Nhập bản sao không nhập phiên đăng nhập hoặc tự bật lựa chọn đồng bộ. Xung đột công cụ được đối chiếu trước khi sửa; bản đang cần lựa chọn không được dùng làm số liệu hoạt động.

## Kiểm tra

Kiểm tra tự động gồm: ranh giới ngày Việt Nam; không ghi giả từ việc mở/nạp; mốc ăn/uống/mua/xếp/Nhà/trả/xem; hoàn tác; nguồn cũ chưa có giờ; xác nhận ngày cũ, ngày tương lai, bản sửa đã đổi; thống kê và bản sao; chủ sở hữu/đồng bộ; dung lượng và lịch sử Soạn đồ. Kiểm tra cấu trúc React dùng dữ liệu kiểm tra, không thay cho thử trên trình duyệt. Không có ảnh chụp điện thoại thực tế khi công cụ xem thử bắt buộc của môi trường không khả dụng.
