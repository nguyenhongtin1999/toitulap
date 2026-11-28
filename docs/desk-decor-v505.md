# Bàn làm việc trong Nhà ở — decor góc sống

## Định hướng

Bàn làm việc là một góc để tìm cảm hứng và thử cách trang trí, tạo bầu không khí cho bàn thật của người dùng. Thay luồng “Chuẩn bị chỗ làm” bằng “Một góc bàn. Một chất riêng.”, cùng chất liệu thẻ, chữ, màu và minh họa của Nhà ở.

## Hành vi mới

- Sáu phong cách khởi đầu: Gỗ ấm, Gọn & sáng, Chút xanh, Mềm pastel, Đậm cá tính, Góc hoài niệm.
- Phối cảnh thay đổi theo bảng màu, mặt bàn, ánh sáng, vị trí trong phòng, bố cục và năm chi tiết trang trí.
- Ưu tiên đồ đang có. Có bốn gợi ý ngắn để chuyển cảm hứng thành cách bày góc bàn thật; không biến tương tác trên app thành xác nhận kết quả ngoài đời.
- Lưu tên và ghi chú riêng cho bản phối. Bản đang thử và bản đã giữ độc lập; chỉ nút Lưu mới cập nhật bản đã giữ.
- Bản đã giữ là nội dung gốc loại `desk-decor/current` của Nhà ở, có thể thêm vào thư mục thẻ. Đã lưu và Bộ sưu tập mở đúng bản đã giữ trong Nhà ở.
- Không tạo mục Việc, phiên Focus, đồng hồ hoặc món mua từ luồng decor.
- Các ý tưởng bàn trong thư viện hiện có cũng đã điều chỉnh nội dung về màu, ánh sáng và bố cục decor; giữ nguyên ID để các mục đã ghim còn hoạt động.

## Dữ liệu và tương thích

`home.deskDecor` là trường tùy chọn trong bản Nhà ở đang có, được kiểm tra ở cửa đọc/ghi/sao lưu. Giữ nguyên `home.workspace` của phiên bản chuẩn bị chỗ làm cũ và giữ trong xuất bản sao; trạng thái `workspace.open` không tự mở giao diện chuẩn bị cũ nữa.

Bản nháp được giữ qua lần mở lại, còn danh mục nội dung đã lưu chỉ lấy bản có thao tác Lưu rõ ràng. Các thay đổi nháp không làm đổi nội dung hoặc thời điểm của bản đã giữ. Khi ghi thất bại có cảnh báo, thử lại, xuất bản sao và bảo vệ khi rời trang.

Panel dùng hệ LifeDialog với header và nút đóng 44px, phần nội dung cuộn riêng, footer lưu cố định. Phép đo giới hạn màn hình của panel decor tính theo phần trong khung điện thoại; mở panel không làm nhảy vị trí cuộn của khung.

## Căn cứ thiết kế nội dung

Tham khảo nguyên tắc phối màu cá nhân, các lớp sáng, nhóm đồ trang trí và sự hài hòa giữa góc bàn với phòng. Nội dung được biên soạn lại ngắn theo ứng dụng, không sao chép bài gốc hay gợi ý mua hàng.

- IKEA: https://www.ikea.com.tr/en/ideas/how-to-decorate-a-workspace
- IKEA: https://www.ikea.com/au/en/rooms/bedroom/how-to/how-to-set-up-a-desk-area-in-your-bedroom-pub4ceed4c0/

## Kiểm tra

- 19 kiểm tra tập trung về model decor, giữ bản cũ, nguồn thư mục, không phát sinh việc/mua, giao diện House, danh mục và CSS Safari: đạt.
- 3 kiểm tra tiếp theo về LifeDialog viewport và tích hợp House/Focus sau chỉnh panel: đạt.
- Các nhóm tương thích collection-native, saved-library, task-hub và desk-workspace đã đạt trong lượt kiểm tra ban đầu; lỗi SSR thiếu AccountProvider của test mới đã sửa ở test harness.
- Trình duyệt: chọn pastel, đổi sang sáng ngày/cạnh cửa sổ, thêm cây; lưu tên/ghi chú; đổi nháp khác nhưng bản lưu không đổi; tạo thư mục và giữ bản phối; mở qua Tôi → Đã lưu → nội dung gốc trở về đúng bản; kiểm tra sáng/tối.
- Mobile khung 410px: vùng cuộn không tràn ngang (scrollWidth = clientWidth = 410px). Panel decor sau sửa có mép dưới 900px, trong giới hạn nội dung khung 912px, nút đóng 44×44px.

Ảnh kiểm chứng: `desk-decor-dark.jpg`, `desk-decor-controls.jpg`, `desk-decor-guide.jpg` trong thư mục này.
