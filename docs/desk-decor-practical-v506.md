# Bàn làm việc — cách bày cho góc thật

## Kết quả

Bỏ nút “Về các góc sống” khỏi nội dung. Thanh tiêu đề chung hiển thị “Bàn làm việc / Decor · Nhà ở” cùng nút mũi tên trở về Nhà ở. Nút Home vẫn thực hiện thoát về Màn hình chính như các mini app khác.

Đăng ký hành động Back cục bộ khi trang decor thực sự đang mở. Cả nút thanh tiêu đề và Back hệ thống ưu tiên quay về Nhà ở, sau đó mới trở về trang nguồn nếu có. Đường Back đi qua cơ chế giữ bản chưa lưu hiện có. Dock Góc sống cũng trở về thư viện Nhà ở.

## Hữu ích ngoài đời

- “Xem cách bày ở góc thật”: ba gợi ý theo đúng màu, mặt bàn, bố cục, vị trí và ánh sáng đã chọn. Có danh sách các món sẽ bày và ghi chú của người dùng.
- Trong Bố trí có bốn điều kiện tùy chọn: Mặt bàn nhỏ, Không khoan tường, Bàn dùng chung, Ít sáng tự nhiên. Panel cách bày thêm các lưu ý tương ứng.
- Trong Đồ bày, thao tác chọn món để bày và ghi món đã có là hai thao tác riêng. Món chưa ghi không bị coi là chưa có hoặc cần mua. Đổi phong cách không làm mất ghi nhận đồ sẵn có hay điều kiện phòng.
- Chọn Không khoan tường sẽ chuyển khung ảnh minh họa sang dạng đặt trên bàn.
- Có bản văn bản để sao chép hoặc tải qua TextExport hiện có, gồm các lựa chọn, đồ đã ghi sẵn có, cách bày và lưu ý theo góc thật.
- “Phối tiếp từ bản này” lấy bản đã giữ làm điểm bắt đầu. Nếu bản đang thử khác bản đã giữ, panel cho phép giữ bản đang thử hoặc xác nhận thay bằng bản đã giữ. Bản đã giữ được giữ nguyên.

Không phát sinh tác vụ, phiên Focus, lượt thực hành hoặc món mua từ thao tác decor. Đây là cảm hứng bố cục để người dùng tự thử ngoài đời; không mô phỏng đúng kích thước phòng hay xác nhận kết quả thực tế.

## Tương thích dữ liệu

Thêm hai trường tùy chọn `conditions` và `owned` vào thiết kế. Bản v505 không có hai trường này vẫn đọc, lưu và xuất sao lưu được. So sánh nháp/bản đã giữ chuẩn hóa các lựa chọn tùy chọn trống và thứ tự các tập lựa chọn. Các mảng được sao chép riêng khi lưu hoặc chuyển mẫu.

Nguồn Bộ sưu tập/Đã lưu vẫn lấy bản đã giữ với thời điểm lưu rõ ràng. Thay đổi bản đang thử không sửa bản đã giữ hoặc tạo nội dung lưu mới. Dữ liệu Nhà ở và chỗ làm cũ tiếp tục được giữ.

## Xác minh

- `desk-decor.test.mjs`: preset, nháp/bản lưu, kiểm tra dữ liệu, sao lưu, nguồn Bộ sưu tập, điều kiện thực tế, đồ sẵn có, nội dung văn bản và CSS Safari đạt.
- `desk-focus-ui.test.mjs`: thực thi HouseWorkspace thật, callback Back trên thanh tiêu đề, chặn rời khi ghi thất bại, ở lại rồi thử lưu thành công, dữ liệu cũ và không phát sinh việc/mua đạt. Các kiểm tra Focus cũ đạt.
- `app-navigation.test.mjs` và `app-header.test.mjs`: Back cục bộ trước liên kết nguồn, điều hướng liên mini app và 118 trạng thái thanh tiêu đề sáng/tối đạt.
- `house-genz.test.mjs`, `collection-native.test.mjs`, `saved-library.test.mjs`: trình bày Nhà ở và các nguồn nội dung đang có đạt.
- TypeScript đã kiểm tra đạt trước bước đóng gói.
- Trình duyệt dùng dữ liệu lưu từ v505: Back về Nhà ở đúng; không còn nút trở về trong nội dung; ba điều kiện và hai món sẵn có được phản ánh trong cách bày; sao chép báo thành công; hủy phối tiếp giữ nháp; xác nhận phối tiếp lấy đúng bản đã giữ.
- Mobile: vùng nội dung rộng 410px không tràn ngang. Panel rộng 364px, phần cuộn hoạt động với nội dung dài; mép dưới 900px nằm trong khung 922px. Giao diện sáng và tối đã kiểm tra trực quan.

Ảnh kiểm chứng: `desk-decor-v506-header.jpg`, `desk-decor-v506-plan-light.jpg`, `desk-decor-v506-plan-dark.jpg`.
