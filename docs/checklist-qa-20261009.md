# Checklist: kiểm tra lưu và phục hồi

Theo đề xuất người dùng duyệt ngày 09/10/2026: tập trung kiểm tra các luồng đã có, sửa lỗi thực tế và giữ yêu cầu giao diện hiện tại. Tiêu đề phụ vẫn là “Theo dõi tiến độ”; hai nút trên cùng vẫn là “Checklist của bạn” và “Tạo danh sách riêng”. Không thêm panel Đã xong, thẻ Nên bắt đầu từ đây hay các tiêu đề đã yêu cầu bỏ.

## Hai lỗi đã sửa

1. Khi việc, ghi chú hoặc lời nhắc đang chọn không còn trong danh sách hợp lệ, phần nhập trước đây có thể ẩn luôn ô chọn. Ô chọn nay giữ đúng giá trị cũ, báo bản ghi không còn trong danh sách và cho phép người dùng chủ động chọn lại hoặc ghi mới. Không tự đổi sang bản ghi khác và không xoá nội dung đang nhập. Việc chọn nhiều mục có nút bỏ các lựa chọn không còn hợp lệ, giữ nguyên các lựa chọn còn dùng được.
2. “Tải lại dữ liệu công cụ” trước đây chỉ cập nhật mốc kiểm tra từ dữ liệu đang hiển thị; bản công cụ sửa ở cửa sổ khác chưa được đọc lại. Nút này nay đọc đúng nhóm công cụ từ bản trên thiết bị, cập nhật dữ liệu hiển thị cùng mốc kiểm tra rồi mới cho thử lưu. Đọc lại không ghi dữ liệu, không tự chọn một trong hai bản đang xung đột tài khoản, và từ chối bản hỏng. Nội dung biểu mẫu vẫn được giữ. Bản tài khoản hợp lệ chỉ làm nguồn dự phòng khi công cụ đã bật đồng bộ và chưa có nhóm tương ứng trên thiết bị.

## Kiểm tra tự động

- `tests/checklist-storage.test.mjs` dùng các hàm lưu thật của ứng dụng với vùng lưu mô phỏng trong Node. Tám loại kết quả đi qua lưu nguồn, lưu liên kết, đọc lại và thay đổi bản ghi trong công cụ; Checklist đọc đúng trạng thái mới mà không viết lại lượt kiểm tra.
- Kiểm tra lỗi lưu nguồn, lỗi lưu riêng liên kết, thử lại nội dung giống nhau, giữ định danh và không tạo bản ghi trùng.
- Kiểm tra nguồn công cụ được thay đổi ở cửa sổ khác: từ chối ghi đè bản cũ, đọc bản mới, giữ nhóm công cụ khác và cho lưu lại có chủ đích. Bản JSON hỏng hoặc nhóm không hợp lệ không bị thay bằng mặc định.
- Kiểm tra hàng chờ tài khoản khi mất kết nối: nguồn cùng liên kết giữ được qua đọc lại; chỉ hết chờ khi bản từ xa khớp; bản khác trên thiết bị khác tạo xung đột thay vì tự ghi đè. Đây là kiểm tra hàm xử lý hàng chờ, không phải thử kết nối dịch vụ thật.
- `tests/checklist-outcomes-ui.test.mjs` kiểm tra bộ chọn dùng trong biểu mẫu khi bản ghi đang chọn biến mất, giữ nội dung nháp, và chỉ thay lựa chọn sau thao tác rõ ràng. Các kiểm tra mở đúng bản ghi và trạng thái trung thực tiếp tục được giữ.
- Xác nhận toàn bộ bộ kiểm tra, TypeScript và bản xây dựng trước khi cập nhật Site.

## Phần chưa kiểm chứng

Chưa thao tác trực tiếp trên iPhone/Safari, chưa thử bàn phím, cuộn và bố cục bằng trình duyệt, và chưa kiểm tra đồng bộ tài khoản trên hai thiết bị thật. Môi trường không có kỹ năng `control-browser` mà quy trình Sites yêu cầu trước thao tác trình duyệt. Không dùng kiểm tra tự động ở trên để tuyên bố các phần này đã đạt.
