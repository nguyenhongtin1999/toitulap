# Checklist riêng: chọn cách lưu từng mục

Theo đề xuất người dùng duyệt ngày 09/10/2026. Giữ tiêu đề phụ “Theo dõi tiến độ”, hai nút trên cùng, thư viện hai cột và giao diện Sáng/Tối hiện có.

## Hành vi

- Vẫn nhập nhanh danh sách bằng mỗi dòng một mục. Phần “Chọn cách lưu từng mục” có bốn lựa chọn: kiểm tra trực tiếp, ghi nhớ trong Ghi nhanh, tạo việc trong Việc của tôi, đặt lịch trong Lịch.
- Tạo hoặc chỉnh mẫu chỉ lưu lựa chọn; chưa tạo bản ghi trong công cụ. Khi dùng mục, người dùng kiểm tra nội dung rồi lưu kết quả qua cơ chế hiện có.
- Ghi nhớ yêu cầu nội dung thực tế hoặc lựa chọn ghi chú đang có; không tự biến tên mục thành kết quả. Việc và lời nhắc dùng tên mục làm nội dung ban đầu có thể sửa.
- Việc mới chưa xong và không tự có ngày. Ngày dự kiến là tùy chọn. Chọn việc có sẵn giữ ngày đang có, trừ các hành động của mẫu thư viện chủ đích chọn hôm nay hoặc ngày mai.
- Đặt lịch cần ngày và giờ hợp lệ. Việc thực tế vẫn do người dùng làm. Ghi nhớ, việc và lời nhắc đều có liên kết mở đúng bản ghi, trạng thái hiện tại và thời điểm lưu.
- Khay trống không hiện lựa chọn bản ghi có sẵn. Các mục kiểm tra trực tiếp vẫn dùng dấu tích; khảo sát vẫn dùng Có / Chưa / Không áp dụng.

## Giữ dữ liệu

Trường `item.action` tùy chọn chỉ nhận `note`, `task`, `reminder`, giữ định dạng v1. Lượt mới chụp lựa chọn của từng mục. Dữ liệu cũ không bị chuyển loại khi đọc; sao lưu và tài khoản giữ các lựa chọn cùng liên kết kết quả.

Sửa chữ hoặc sắp xếp lại các dòng giữ lựa chọn với mục tương ứng; dòng thêm mới mặc định kiểm tra trực tiếp. Đổi cách lưu ở mục đã đánh dấu, hoặc chỉnh mẫu đã có ghi chú/kết quả/ghi nhận lợi ích, cất lượt hiện tại vào lịch sử. Các lượt thuộc kỳ trước không bị sửa.

Tái sử dụng kiểm tra dung lượng, xung đột, dữ liệu nguồn thay đổi và cơ chế thử lại liên kết sau khi công cụ lưu thành công. Không ghi kết quả Checklist trước khi bản ghi nguồn lưu thành công; thử lại không tạo trùng bản ghi.

## Kiểm tra và giới hạn

`tests/checklist-custom.test.mjs` kiểm tra ba đầu ra, tải lại qua định dạng tài khoản, sao lưu, kỳ mới theo giờ Việt Nam, dữ liệu cũ, sửa loại mục, giữ lịch sử, ngày của việc có sẵn, giờ bắt buộc, chống trùng, sai loại kết quả và dữ liệu nguồn thay đổi.

`tests/checklist-outcomes-ui.test.mjs` kiểm tra lựa chọn đầu ra, biểu mẫu gọn, trường ghi nhớ không được điền giả bằng tên mục, và callback chỉ chạy sau thao tác rõ ràng của người dùng.

Không có kiểm thử trực tiếp trên iPhone/Safari hoặc thao tác trình duyệt. Môi trường không có kỹ năng `control-browser` mà quy trình Sites yêu cầu. Kiểm tra tự động không xác nhận chất lượng bàn phím, cuộn trang, bố cục trực quan hay đồng bộ trên thiết bị thật.
