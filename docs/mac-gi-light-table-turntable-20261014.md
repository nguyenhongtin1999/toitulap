# Mặc gì — bàn đèn acrylic và đĩa xoay ý tưởng

Tiếp tục từ v207, đưa vật thể vật lý nhiều màu vào So sánh outfit và Mặc lại một món. Giữ bộ 12 sticker và mọi quy tắc CSS sticker trước đó.

## So sánh outfit

- Bàn đèn acrylic có đế dày 18 px, hai khung ảnh hai mặt dày 8 px, mép cạnh, bản lề kim loại, bề mặt kính phản sáng và bóng tiếp xúc. Chọn Bộ A/B nâng và nghiêng nhẹ khung đó; Cả hai đưa về vị trí cạnh nhau.
- Lilac, mint, coral và xanh trời có sắc cạnh/lớp lót riêng. Các nút dùng bề mặt nhựa và bóng nhấn; màu vỏ là lựa chọn giao diện trong phiên, không đổi màu đồ.
- “Tỉ lệ sẵn sàng cao hơn” so sánh số món được ghi sẵn sàng trên tổng món thực sự mặc, bằng nhân chéo. Ví dụ 2/3 được chọn trước 3/5. “Bộ có ít món hơn” dùng số món thực tế, bỏ các phần không thêm/váy liền ẩn phần dưới. Hai bộ bằng nhau giữ cả hai và thông báo lý do.
- Tên, màu, số món, các trạng thái và thao tác phối đều dùng đúng outfit. Chọn khung chưa đổi bản phối. Món chung và bảng so sánh theo nhóm giữ nguyên, cùng luồng xác nhận thay bản phối và đường trở về.

## Mặc lại một món

- Đĩa xoay có hai mặt tròn và 40 mặt cạnh quanh trụ dày 14 px. Một thẻ giấy hai mặt dày 4 px đặt trên chốt kim loại; đế màu có thể tích và núm điều chỉnh mô phỏng.
- Chuyển ý tưởng xoay đĩa 42 độ rồi về nghỉ, thẻ nghiêng và hồi lại trong 420 ms. Không có chuyển động lặp vô hạn; bề mặt tương tác dùng lò xo có giới hạn hiện tại. Tôn trọng Giảm chuyển động của app và thiết bị.
- Mũi tên/bộ chọn chỉ chuyển qua các bộ thực sự dùng cùng ID món. Bộ mẫu và bộ đã lưu có ID phân biệt theo nguồn. Khi sắp xếp/xóa bản ghi, con trỏ giữ ID còn tồn tại hoặc trở về bản ghi hợp lệ đầu tiên.
- Chọn Bộ tham khảo/Bộ đã lưu nằm trước vật thể. Mở ý tưởng gửi đúng outfit hoặc board về luồng hiện có. Giữ món vẫn dùng quy tắc khóa, váy liền và chỉ dùng đồ sẵn sàng. Món đang giặt có đường Chăm đồ đúng ID. Trống/một ý tưởng vô hiệu hóa mũi tên; không tự tạo lịch sử mặc hay ghi trạng thái.
- Hình trên đĩa là ảnh hoặc minh họa bản phối; hình món là minh họa từ màu/ảnh khai báo, không nhận diện vật liệu từ ảnh. Các bản phối bên dưới vẫn có thể xem cùng lúc.
- Màu vỏ, khung đang xem và ý tưởng đang xem chỉ thuộc phiên mở, được cách ly bằng khóa owner, không ghi vào schema hay dữ liệu người dùng.

## Kiểm tra

- Kiểm tra tỉ lệ sẵn sàng, hòa, bộ rỗng, số món; bộ dùng đúng ID, bỏ phần dưới ẩn bởi váy liền, không trùng ID giữa nguồn và không thay đổi đầu vào.
- Kiểm tra hình học: mặt cạnh nối vòng đầy đủ; mặt dưới đĩa nằm trên mặt đế; cả hai mép dưới của thẻ không xuyên mặt đĩa ở các trạng thái của chuyển động.
- 96 tổ hợp render mới: ba vị trí bàn đèn, đĩa có bộ mẫu/bộ cá nhân/rỗng, bốn màu vỏ, Sáng/Tối và bật/tắt chuyển động. Callback phối/giữ/chăm/mở board đúng ID; hạn chế đồ sẵn sàng giữ nguyên. Render là kiểm tra HTML và callback, chưa xác nhận bố cục bằng trình duyệt.
- 69/69 kiểm tra Mặc gì đạt; bộ kiểm tra mới bao gồm 96 tổ hợp render. Đối chiếu với v207 xác nhận mọi quy tắc CSS sticker và hình sticker còn nguyên. TypeScript, kiểm tra diff và bản dựng được chạy trước khi xuất bản.

Chưa kiểm tra trực tiếp hiệu ứng và thao tác trên Safari/iPhone do không có công cụ control-browser. Không thêm phụ thuộc, ảnh, schema hoặc thay đổi quyền truy cập Site.
