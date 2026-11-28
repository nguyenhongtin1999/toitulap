# Mặc gì — hướng biên tập cá tính, tiếp tục từ v192

Hướng mặc định: nền sạch, ảnh là trọng tâm, điểm nhấn vàng của ứng dụng cùng
một số nền lilac/olive nhẹ. Không dùng bảng màu dày đặc, không đổi giao diện
Sáng/Tối hoặc phần khung iPhone chung. Phạm vi chỉ là Mặc gì.

## Giao diện

- Header “Gu hôm nay.” và dải gu có dấu màu lấy từ bộ mẫu tương ứng.
- Bìa moodboard: ảnh flatlay chính, hai ảnh nhỏ để chọn cảm hứng, ghim,
  bộ đếm thật và nút phối bộ. Không thêm ảnh thử đồ hoặc ảnh người mẫu mới.
- Khối chọn dịp thu gọn: thấy ngay dịp/điều kiện đã chọn, mở khi cần chỉnh.
  Điều kiện do người dùng cung cấp, không phải dự báo thời tiết.
- Ba bộ sưu tập Ngày đến lớp / Buổi đi làm / Ra phố cuối tuần, có số bộ thật;
  mở đúng bộ lọc và không tự thay đồ đang phối.
- Lookbook ảnh hai cột và rail ngang; thẻ tông màu, tủ đồ và chuẩn bị tạo
  nhịp khác nhau. Không lặp lại công cụ Đi đâu/Tông màu trong lưới cuối trang.
- Đã lưu thành album ảnh: mở bộ, xem ghi chú, chọn ngày mặc và bỏ bộ riêng.
- Font, màu chữ, khung, focus và Sáng/Tối tiếp tục dùng các biến của ứng dụng.
  Dock chọn mục dùng vàng thương hiệu; có nhánh khung dưới 325px, vùng chạm
  chính 44px và giảm chuyển động, bao gồm hiệu ứng hover.

## Tính năng và ranh giới

- Remix nhanh chỉ đổi giày, túi hoặc lớp ngoài. Không đổi các phần khác,
  không mở khóa món đang giữ, không nhận diện cơ thể hoặc hứa phối đẹp tự động.
- Khi bật chỉ dùng đồ sẵn sàng, món thay thế phải được ghi Sẵn sàng; món
  tùy chọn Không dùng là ngoại lệ hợp lệ, không suy ra sở hữu đồ chưa ghi.
- Kết quả hiện ngay tại khối remix và chọn đúng nhóm món vừa đổi.
- Hoàn tác chỉ áp dụng nếu bộ chưa bị sửa tiếp và món cũ vẫn tồn tại; không
  ghi đè chỉnh sửa mới, không khôi phục món cá nhân đã bị xóa.
- Mở bộ đã lưu có hỏi trước nếu bộ hiện tại chưa được lưu riêng; có lựa chọn
  lưu bộ cũ rồi đổi bằng một lần ghi. Bộ được mở giữ tên/ghi chú/ngày của nó.
- Chọn ngày mặc cần nhấn Lưu ngày. Chỉ sửa trường day của đúng bản phối;
  không tạo lịch/nhắc nhở. Ngày không hợp lệ, bản đã mất hoặc ngày đã đổi
  trong lúc mở bảng chọn đều không được ghi đè.
- Giữ cơ chế draft khi lưu thất bại; đổi chủ sở hữu đóng panel, xóa trạng
  thái tạm, kiểm tra chủ của callback và không dùng lại bộ của chủ trước.
- Không thay schema version 1, consent, API, dữ liệu lưu trữ hoặc các mini
  app khác. Dữ liệu v188 và món cá nhân ở các bản sau vẫn được kiểm tra.

## Kiểm tra

TypeScript đạt. 27 kiểm tra Mặc gì bao gồm dữ liệu, đồng bộ/consent, remix,
hoàn tác, ngày mặc và render giao diện. Render bao phủ 20 trường hợp màn hình
Sáng/Tối và 408 nút có tên truy cập; callback của moodboard, bộ sưu tập, album,
remix, 8 bộ mẫu và 20 cẩm nang được kiểm tra bằng mã.

Chưa kiểm tra trực tiếp bố cục, thao tác hoặc ảnh chụp trên Safari/iPhone:
control-browser không có trong môi trường Sites hiện tại. Render máy chủ
không được coi là kiểm tra hình thức hoặc hành vi trình duyệt thực tế.

Toàn bộ dự án: 849/850 kiểm tra đạt. Kiểm tra `checklist-outcomes-ui` vẫn
không tìm được câu “Đã lưu 1 kết quả”, cùng lỗi đã ghi ở v188 và v192.
Không sửa mã Checklist hay điều chỉnh kiểm tra ngoài phạm vi Mặc gì.
