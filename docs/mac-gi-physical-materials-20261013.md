# Mặc gì — vật liệu và chuyển động vật lý

Tiếp tục từ v199. Giữ nguyên toàn bộ 12 sticker: mã nguồn SVG, chữ, màu, bộ chọn và các quy tắc CSS sticker đã được đối chiếu với v199 và không thay đổi.

## Ảnh outfit như một tấm ảnh thật

Ảnh trên bìa có khung giấy nhiều lớp, độ dày viền, lớp phản sáng và bóng đổ. Khi tương tác, vị trí ánh sáng và độ dài bóng thay đổi theo độ nghiêng và độ nâng của bề mặt.

Chuyển động dùng mô hình khối lượng tương đối, lò xo và giảm chấn cho các trục dịch chuyển, nghiêng, xoay và nâng. Không chạy animation lặp. Mỗi đợt cập nhật dừng khi ổn định hoặc sau tối đa 450 ms kể từ tương tác cuối; chia bước thời gian để frame trễ không làm ảnh văng khỏi giới hạn.

- Kéo ngang rõ ràng để xem outfit tiếp theo hoặc trước đó. Chỉ đổi cảm hứng đang xem, không tự thay bản phối, ghim hoặc ghi tủ.
- Kéo ngắn chưa đủ ngưỡng: ảnh trở về. Cuộn dọc, kéo chéo và kéo với vận tốc ngược hướng không tự đổi outfit.
- Không bắt pointer khi người dùng mới đặt tay. Chỉ capture sau khi xác định ý định kéo ngang; `touch-action: pan-y` giữ cuộn dọc.
- Sau khi kéo, chặn cú nhấp tương ứng trên ảnh để không mở chi tiết ngoài ý muốn. Không chặn nút ghim hoặc kích hoạt bằng bàn phím.
- Nút mũi tên cũ vẫn hoạt động. Khi chỉ có một bộ trong gu đang chọn, không bật kéo để đổi bộ.
- Hủy gesture, rời bề mặt khi chưa kéo, mất pointer capture và thay ảnh đều đưa bề mặt về trạng thái phù hợp.

## Giấy ghi chú và kẹp kim loại

Hai công cụ ở Style Desk vẫn mở so sánh outfit và mặc lại một món. Bề mặt giấy phản ứng với vị trí chuột, hơi nghiêng và nâng theo lò xo, ép xuống khi nhấn. Bóng đổ thay đổi theo độ nâng. Góc giấy có nếp gấp; kẹp dùng lớp sáng/tối kim loại và phản sáng thay đổi theo độ nghiêng.

Không thay callback, nội dung công cụ hoặc bộ sticker trên trang.

## Bộ mẫu màu có chốt xoay

Sáu bảng màu hiện có được thể hiện thành sáu thẻ mẫu giấy với màu, vân dệt và chốt kim loại. “Trải mẫu / Gấp lại” xoay thẻ quanh cùng một chốt, có độ trễ nhỏ giữa các thẻ và độ nảy ngắn. Có thể chọn bảng màu bằng các nút rõ ràng phía dưới; bộ đang chọn được đưa lên trước.

Ba mảnh màu trong bảng đang chọn có mô phỏng sợi vải, đường chỉ và mép vải. Bề mặt nâng/nghiêng theo tương tác, giữ đúng màu, tên và mã màu tham khảo. Đây là mô phỏng chất liệu cho giao diện, không suy đoán vải của món đồ cá nhân.

## Sổ ghi chú bản phối

Ô ghi chú trong Phòng phối trở thành trang sổ có dòng kẻ, vòng gáy kim loại, giấy nhiều lớp và góc gấp. Có nút gấp/mở và bản xem nhanh khi gấp; nội dung không mất khi đóng sổ.

Vẫn dùng trường `note` hiện có, giới hạn 500 ký tự và luồng lưu/bản nháp của Mặc gì. Không tự đổi ghi chú của các bộ đã lưu. Khi đổi tài khoản, trạng thái sổ được khởi tạo lại.

## Giảm chuyển động và kiểm tra

Lựa chọn tắt hiệu ứng trong Mặc gì và cài đặt giảm chuyển động của thiết bị đều tắt hiệu ứng JavaScript. Dừng RAF, hủy gesture và đưa bề mặt về vị trí nghỉ ngay khi cài đặt thay đổi; CSS cũng chặn transform động. Nội dung và các nút tiếp tục dùng được. Bộ mẫu màu vẫn có thể trải/gấp tức thời. Không có âm thanh hoặc rung.

- 42/42 kiểm tra Mặc gì đạt, TypeScript và kiểm tra diff đạt.
- Năm kiểm tra mới xác minh lò xo ổn định, giá trị số có giới hạn, frame trễ, phân biệt hướng kéo, ngăn cú nhấp sau kéo và ưu tiên giảm chuyển động.
- Smoke render 26 màn hình/biến thể với 542 nút có tên truy cập; kiểm tra trạng thái trải/gấp mẫu màu, màu thực tế, gấp/mở sổ và callback đổi outfit.
- Toàn ứng dụng: 864/865 đạt. Lỗi đã có ở `checklist-outcomes-ui.test.mjs`, liên quan chuỗi “Đã lưu 1 kết quả”; không thay mã Checklist.
- Chưa kiểm tra thao tác chạm và hình ảnh trực tiếp trên Safari/iPhone vì công cụ trình duyệt của môi trường không khả dụng. Các kết quả trên là kiểm tra hàm, callback, render và build, không phải xác nhận bố cục hay cảm giác kéo trên thiết bị thật.

Không thay schema version 1, giới hạn ảnh/tủ/bản phối, quyền đồng bộ hoặc audience của Site. Chỉ báo xuất bản hoàn tất khi hệ thống trả deployment thành công.
