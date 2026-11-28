# Sửa bố cục chuẩn bị chỗ làm trên mobile

Đối chiếu hai ảnh người dùng gửi (IMG_2862.jpeg, IMG_2863.jpeg), trên nền v479. Không thay đổi cấu trúc hay dữ liệu đã lưu.

## Nguyên nhân và sửa đổi

- Cột Grid tự động lấy chiều rộng nội dung tối thiểu từ phần chuẩn bị. Trong trình duyệt, cột Nhà rộng 438 px dù vùng chứa chỉ có 376 px; khung ghi chú và nút phải vì thế bị cắt. Chuyển cột sang `minmax(0,1fr)`, cho phần chuẩn bị co đúng vùng chứa và giới hạn các dải cuộn ở chiều rộng của chúng.
- Giữ nội dung dải bước cuộn ngang, đặt lại kích thước tối thiểu của fieldset và dùng hai cột bằng nhau cho Trước/Tiếp theo. Không giải quyết bằng cách che nội dung bị tràn.
- Khi chuyển bước, trang từng giữ vị trí cuộn cuối của bước trước: đầu bước mới ở y=-614 px, phía trên màn hình. Nay đưa đầu bước mới xuống dưới tiêu đề 12 px, chuyển focus vào tiêu đề và cuộn riêng dải bước để mục đang chọn nằm trong dải. Khôi phục bản đang làm vẫn dùng vị trí cuộn đã giữ, không tự nhảy tới đầu bước.
- Trong màn hình ngang thấp, chỉ phần Nhà đang mở chuẩn bị chỗ làm dùng khung vừa viewport; không giữ chiều cao tối thiểu của mô hình điện thoại desktop.

## Kiểm tra trình duyệt thật

Kiểm tra qua CUA trên Chrome, ứng dụng chạy trong iframe có viewport thật tương ứng. Đây không phải Safari/iPhone vật lý và không mô phỏng bàn phím iOS.

| Khung | Kết quả |
| --- | --- |
| 320 px | `scrollWidth=clientWidth=320`; khung nhập/fieldset/nút nằm trong màn; Trước/Tiếp theo rộng 124 px, cao 50 px. |
| 375 px | `scrollWidth=clientWidth=375`; hai nút rộng 144,5 px; không tràn. |
| 414 px | `scrollWidth=clientWidth=414`; hai nút rộng 164 px; không tràn. |
| 430 px | `scrollWidth=clientWidth=430`; hai nút rộng 172 px; không tràn. |
| Chữ lớn 20 px | Cả bốn chiều rộng trên không tràn; đáy vùng cuộn cách đầu thanh dưới 11 px. |
| Panel giao diện tối | Cả bốn chiều rộng trên: panel, trường nhập và các nút nằm trong khung; `scrollWidth=clientWidth`. |
| Ngang 844 × 390 | Khung ứng dụng rộng 844, cao 390; vùng cuộn rộng 844, cao 240; không kéo dài khung điện thoại ra ngoài viewport. |

Chuyển các bước 4–6: đầu thẻ ở y≈122 px trong khi tiêu đề trên kết thúc ở y=110 px; tiêu đề mới nhận focus; mục hiện tại nằm trọn trong dải cuộn. Ghi chú thử vẫn giữ sau chuyển bước, đổi kích thước và đổi sáng/tối. Tab từ ghi chú đưa đến Tiếp theo và nút được cuộn vào vùng nhìn.

Bộ kiểm tra liên quan: Nhà, dọn nhà, chuẩn bị chỗ làm, Focus và các kết nối dữ liệu. TypeScript và bản dựng được chạy trước khi đóng gói. Tệp HTML thử khung chỉ dùng tại preview và đã bỏ trước khi đóng gói.

Các phần Safari/iPhone vật lý và âm thanh thật trong bảng nghiệm thu v479 vẫn chưa được xác nhận; sửa này không tuyên bố hoàn tất toàn bộ 28 ca của tài liệu.
