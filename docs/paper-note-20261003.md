# Giấy ghi chú ý tưởng · 03/10/2026

Panel mở từ **Tiện ích → Ghi ý tưởng** nay là một tờ giấy có bề mặt sợi mảnh, đường kẻ, băng giấy bán trong, góc gấp và bóng đổ. Nền ứng dụng được làm mờ 13 px; các phần phía sau không nhận thao tác khi panel mở. Hiệu ứng mở/đóng tôn trọng thiết lập giảm chuyển động. Phần giấy cuộn riêng; công cụ và nút lưu nằm ngoài vùng cuộn. Bố cục tự thu gọn khi chiều cao khả dụng giảm do bàn phím mở.

## Công cụ

- Tiêu đề tối đa 80 ký tự, nội dung tối đa 2.000 ký tự.
- Định dạng vùng chữ chọn: đậm, nghiêng, gạch chân, màu mực và tô sáng. Phông Hiện đại/Cổ điển/Viết tay, cỡ 16/18/21 và căn lề áp dụng cho phần nội dung. Biểu tượng nhanh được thêm như chữ vào vị trí nhập.
- Bút mực, bút đánh dấu bán trong, tẩy theo nét, ba độ dày và màu sắc. Nét dùng hệ tọa độ rộng 1.000 đơn vị; phép nghịch đảo ma trận SVG giữ con trỏ đúng vị trí cả khi giấy nghiêng. Tối đa 48 nét và 1.600 điểm trên một tờ.
- Hoàn tác/làm lại chữ, nét vẽ và lựa chọn giấy. Một lần kéo tẩy là một thao tác hoàn tác. Thao tác bị hủy không để lại nét vẽ chưa hoàn thành.
- Giấy vàng/kem/hồng/xanh lá/xanh trời; kẻ dòng, giấy trơn hoặc ô vuông.
- Đóng/Để sau giữ bản nháp trong phiên đang mở. **Lưu ý tưởng/Lưu thay đổi** lưu đầy đủ định dạng và nét vẽ. Bản nháp chưa lưu không được cam kết giữ qua tải lại trang.

## Tích hợp dữ liệu

Trường `paper` có phiên bản trong `PersonalTask`, cùng nhóm `ttl-os-quick-captures`. Không tạo kho dữ liệu song song. Lưu, đồng bộ tài khoản và bản sao JSON dùng cùng bộ kiểm tra; dung lượng tổng 140.000 ký tự của nhóm giữ nguyên. Nếu lưu thất bại, panel giữ nội dung và báo lỗi.

Không lưu HTML. Chữ lưu bằng các đoạn có định dạng được cho phép; khi mở lại chỉ tạo text node và kiểu chữ hợp lệ. Dán nhận chữ thuần, không nhận ảnh/HTML. Nét vẽ là các điểm số hữu hạn với màu và kích thước giới hạn. Ghi chú cũ không có `paper` vẫn hợp lệ và có thể mở trên giấy từ Hộp ghi nhanh. Thông tin ngày, nhãn, đưa vào Việc, lưu trữ và xóa vẫn ở **Chi tiết ghi chú**.

Widget giữ nội dung mời ghi mới; sau lưu chỉ số lượng góc trên phải tăng. Phần giá xăng, chọn món, nhạc, sức khỏe và dải dự báo không thay đổi.

## Sửa xung đột thao tác

`HomePager` bỏ qua các sự kiện đến từ portal ngoài DOM của bộ trang, và bỏ qua ô nhập/contenteditable/dialog. Vì sự kiện React từ portal vẫn đi qua cây React của trang, chỉ chặn sự kiện ở backdrop chưa đủ: bộ vuốt từng bắt giữ con trỏ và chuyển trang trong lúc vẽ. Sửa này bảo vệ cả vẽ và chọn chữ. Lắng nghe kết thúc/hủy con trỏ ở document giúp hoàn tất hoặc hủy đúng khi con trỏ rời vùng vẽ.

## Kiểm chứng

13 kiểm tra cho giấy ghi chú và quản lý việc đã qua: lưu/khôi phục, đồng bộ, bản sao JSON, ghi chú cũ, bản phác thảo không chữ, giới hạn dữ liệu, tọa độ và tẩy đoạn thưa điểm. Toàn bộ 367 kiểm tra dự án cũng đã qua. TypeScript không phát hiện lỗi. Kiểm tra trình duyệt: định dạng chữ chọn; đổi phông/màu giấy/kiểu giấy; kéo bút; đánh dấu màu; tẩy–hoàn tác–làm lại; đóng/viết tiếp; tăng số lượng widget; mở lại giấy đã lưu và sửa tiêu đề. Sau tải lại ứng dụng, tiêu đề đã sửa, cả hai đoạn chữ, màu mực/tô sáng, phông Cổ điển, giấy vàng kẻ dòng và ba nét vẽ đều còn nguyên. Dải công cụ không tràn ngang (chiều rộng và scrollWidth đều 378 px trong khung kiểm chứng); nền dùng `blur(13px) saturate(0.78)` ở cả hai giao diện.

Ảnh: [giấy ghi chú giao diện sáng](paper-note-light-20261003.png), [giấy ghi chú giao diện tối](paper-note-dark-20261003.png).

Đã tham khảo tài liệu API của MDN về [chỉnh vùng chữ và lịch sử chỉnh sửa](https://developer.mozilla.org/en-US/docs/Web/API/Document/execCommand) và [bắt giữ con trỏ](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture). Các lệnh chỉnh chữ chỉ nhận thao tác cố định và giá trị trong bảng màu; không nhận lệnh hoặc HTML từ dữ liệu nhập.
