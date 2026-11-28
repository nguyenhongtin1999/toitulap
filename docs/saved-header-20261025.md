# Đã lưu · cập nhật phần đầu trang

Theo ảnh IMG_2802.jpeg, phần đầu trang được rút gọn: bỏ nhãn “GÓC ĐỂ DÀNH CỦA BẠN” và bỏ đoạn mô tả phụ. Tiêu đề dùng đúng nội dung “Mục đã lưu_Dễ tìm lại”, chia thành hai dòng với gạch dưới màu vàng làm dấu phân cách. Dòng chính đậm hơn, dòng phụ nhỏ và nhẹ hơn.

Minh hoạ mới là khay lưu trữ ba chiều với tài liệu, thẻ ảnh, ghi chú và kính lúp. Ảnh nền trong suốt dùng chung cho sáng/tối, không chứa chữ để tránh sai dấu tiếng Việt. Tài nguyên giao diện: `public/images/saved-library/saved-inbox-v1.webp` (384 × 384, khoảng 23 KB). Ảnh được tạo bằng công cụ image_gen tích hợp rồi tối ưu định dạng để dùng trong app; bản ảnh sinh gốc được giữ riêng.

Prompt tạo ảnh:

Use case: stylized-concept. Asset type: transparent cutout illustration for the right side of the 'Saved items' header in the Vietnamese mobile app Tôi Tự Lập. Create a single polished miniature 3D keepsake inbox / document tray in warm butter yellow, with three neatly layered saved pieces peeking out: one ivory document with just two subtle embossed lines and a golden bookmark ribbon, one small mint photo card with a simple landscape, one soft lilac note card. A small elegant cream-and-yellow magnifying glass rests diagonally at the front-right of the tray, communicating easy retrieval. Soft matte ceramic / smooth clay materials, refined slightly rounded edges, subtle realistic bevels, warm soft studio light from upper left, gentle ambient occlusion and delicate contact shadows. Three-quarter front view from slightly above. Compact coherent composition, the entire object fully visible, centered and occupying 88% of a square canvas, designed to read clearly at 112px wide. Restrained premium mobile-product illustration, visually crisp, charming but professional. Palette: butter yellow #FFE58A, warm ivory #F7F6F1, a little muted mint and lavender, small ink-dark details #101114. Genuine transparent background, no ground plane, no solid background. No lettering, words, numbers, logo, watermark, UI frame, buttons, emoji, extra decorative stars, people, oversized floating objects or scattered pieces.

Đã kiểm tra phần đầu trang ở 320 px: cả hai dòng vừa trong cột, không chạm minh hoạ, hình tải thành công; nhãn và mô tả cũ không còn. Dữ liệu và các chức năng của Đã lưu không thay đổi. Bộ kiểm tra saved-library hiện có đạt (10 kiểm tra); bản dựng phát hành kiểm tra TypeScript và nội dung trước khi đóng gói.


Kiểm tra trực quan bổ sung: sáng/tối ở 320 px và sáng ở 390 px đều hiển thị rõ; ảnh giữ nền trong suốt, tiêu đề không bị cắt hoặc đè lên minh hoạ.

## Điều chỉnh theo IMG_2803.jpeg

Tiêu đề trở lại kiểu chữ đậm, cùng cỡ trên hai dòng như thiết kế trước: “Mục đã lưu” / “Dễ tìm lại”. Bỏ dấu gạch dưới và mọi gạch chân của tiêu đề. Giữ minh hoạ khay lưu trữ mới.

Hai số liệu Nội dung và Bộ sưu tập cùng nút Giữ thêm nằm trong một thẻ bo góc chung. Số đặt trên nhãn, hai số liệu có vạch phân cách nhẹ; nút vàng nằm bên phải với vùng chạm tối thiểu 44 px. Thẻ dùng màu nền và viền theo giao diện sáng/tối; số liệu và hành động mở bảng thêm nội dung vẫn lấy từ nguồn hiện có.

Kiểm tra giao diện: ở 320 px hai dòng tiêu đề đều cỡ 30 px, độ đậm 750, không gạch chân hoặc dấu gạch dưới; thẻ và các thành phần không tràn chiều ngang. Nút Giữ thêm mở đúng bảng chọn nội dung. Thẻ tối ở 390 px dùng nền tối và vẫn vừa chiều ngang.

## Gộp thành một thẻ tổng quan

Tiêu đề, minh hoạ và hàng thống kê/nút Giữ thêm nay cùng nằm trong một thẻ bo góc chung. Phần trên đặt tiêu đề hai dòng cạnh minh hoạ; phần dưới có hai số liệu và nút vàng, ngăn bằng một đường kẻ nhẹ. Bỏ khung thẻ riêng của hàng thống kê để tránh lồng nhiều khung. Giảm kích thước minh hoạ và khoảng cách dọc để toàn bộ phần đầu gọn hơn. Màu nền, viền và bóng dùng theo giao diện sáng/tối. Nội dung tiêu đề và hành động vẫn giữ cấu trúc đã duyệt ở lần trước.
