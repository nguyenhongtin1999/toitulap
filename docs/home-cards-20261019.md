# Dải thẻ màn hình chính — v354

Giữ nguyên “Lịch nhỏ đời sống”, gồm tuần 7 ngày, hai lời nhắc và nút mở. Dải vẫn có năm thẻ, cuộn vòng và điều khiển hiện có; bốn thẻ mới cho xem và chọn nội dung cụ thể của các trang.

| Thẻ | Cách trình bày | Tương tác |
| --- | --- | --- |
| Bữa này, ăn gì? | Hai hàng món ngang có ảnh nhỏ, tên và thời gian ước tính | Mở chính công thức đó; hoặc toàn bộ món trong Ăn uống |
| Trước khi ra ngoài | Túi đồ minh hoạ lớn, ba biểu tượng gốc của màn hình chính | Mở Soạn đồ, Mặc gì hoặc Giấy tờ |
| Góc nhỏ, dễ chịu hơn | Ảnh góc sống phủ thẻ, chữ trắng/vàng và hai lựa chọn | Mở Decor hoặc Vệ sinh trong Nhà |
| Chuyện phát sinh? | Bốn nút tình huống với ảnh của trang Sự Cố | Mở đúng chi tiết Khóa & chìa phòng, Sửa xe & cứu hộ, Mất giấy tờ, Lỡ hẹn/trễ lịch; hoặc toàn bộ Sự Cố |

Tên món và thời gian lấy trực tiếp từ `RECIPES`, ảnh lấy từ `MEAL_STARTER_PICKS`; tên đầy đủ của tình huống lấy từ `INCIDENT_BY_ID`. Không sao chép số liệu người dùng vào thẻ. Không tự tạo bữa, nhiệm vụ hoặc đánh dấu tình huống đã xử lý khi mở. Tất cả hành động dùng điều hướng gốc; callback cũ sau khi đổi tài khoản bị bỏ qua.

Dùng lại ảnh đã có trong các trang để giữ ngôn ngữ hình ảnh thống nhất: `public/meal-discovery/rice-egg-v1.webp`, `public/meal-discovery/tofu-tomato-v1.webp`, `public/packing-art/weekender-v1.png`, `public/house-assets/desk.webp` và bốn ảnh `public/incident-art/`. Không tạo ảnh mới cho lần cập nhật này.

Các thẻ giữ chiều cao 200px/196px. Vùng nội dung chừa phần điều khiển cuộn ở dưới; ảnh món và nút tình huống dùng lưới co theo chiều rộng. Thẻ sáng/tối dùng màu riêng; chữ trên ảnh góc sống có lớp phủ bảo đảm tương phản. Biểu tượng của ba công cụ chuẩn bị dùng cùng `AppGlyph` và dữ liệu ứng dụng như màn hình chính.

Phiên bản tuỳ chỉnh `home-moments-v3` chuyển bộ thẻ trước sang năm thẻ này một lần. Những lần sau giữ thứ tự/thẻ ẩn hợp lệ, bỏ mã trùng/lạ và có mặc định cho dữ liệu rỗng/hỏng. Không sửa nội dung các mini app hoặc chức năng Hoạt động gần đây.

Kiểm tra: chuyển bộ thẻ cũ và giữ tuỳ chỉnh mới; tên/thời gian đồng bộ công thức; bấm toàn bộ lựa chọn mở đúng mã công thức, trang, mục trong Nhà hoặc bản ghi Sự Cố; chặn callback tài khoản cũ; ảnh tồn tại; bản sao cuộn inert; giữ nguyên mã thẻ lịch; điều hướng hệ thống và tình huống Sự Cố. Build đầy đủ qua quy trình Sites.

Chưa kiểm tra trực quan trên Safari/iPhone thực vì môi trường không có control-browser.

## Điều chỉnh theo ảnh chụp v351

Giữ nguyên thẻ 1 (Lịch nhỏ đời sống), 4 (Góc sống), 5 (Sự Cố), bộ cuộn và danh sách/thứ tự đã tuỳ chỉnh. Thẻ 2 được làm lại thành hai hàng món với ảnh nhỏ trong khung riêng, tên món luôn ở vùng chữ, thời gian ở dòng dưới và nút mũi tên. Vùng hai hàng có giới hạn trên/dưới rõ ràng, chừa 37px ở cuối cho thanh cuộn; ảnh đặt tuyệt đối trong ô ảnh nên không dùng kích thước gốc của ảnh để đẩy nội dung xuống. Tên thẻ đổi thành “Bữa này, ăn gì?”. Liên kết tới công thức giữ nguyên.

Thẻ 3 giữ tiêu đề, màu, ba biểu tượng và ba công cụ. Mô tả rút về một dòng “Đồ dùng, trang phục, giấy tờ.”; cân lại cỡ tiêu đề và ảnh túi để hàng nút không che chữ. Các sửa CSS chỉ tác động thẻ 2/3; mã thẻ lịch, mã thẻ 4/5, style dùng chung, danh sách/thứ tự và phiên bản tuỳ chỉnh không đổi.

## Dải điều khiển v352

Thay bảy nút số/mũi tên bằng một thanh kính bo tròn với năm nút chấm. Thanh mặc định rộng 130px, cao 28px, có nền bán trong suốt, làm mờ hậu cảnh, viền sáng mảnh và bóng nhẹ. Điểm đang chọn dài 14px; các điểm còn lại 4px. Nút có vùng chạm 24 × 24px, nhãn đầy đủ cho trình đọc màn hình và trạng thái `aria-current`. Chạm chấm vẫn chuyển đúng thẻ; vuốt, cuộn vòng, nhịp tự chuyển và tạm dừng khi tương tác giữ nguyên. Hiệu ứng điểm chọn tôn trọng cài đặt giảm chuyển động hiện có. Bảng màu sáng/tối dựa vào giao diện của chính khung ứng dụng.

Nội dung, bố cục, chiều cao và thứ tự của năm thẻ không thay đổi. Chưa kiểm tra hiệu ứng kính trên Safari/iPhone thực trong môi trường này.

## Dải điều khiển v353

Thay dải chấm bằng thanh kính ba phần: nút trước, bộ đếm vị trí “1/5”, nút tiếp theo. Kích thước mặc định 102 × 28px. Nền kính có lớp sáng chéo, viền mảnh và bóng nhẹ; màu tự đổi trên thẻ ảnh góc sống để số và mũi tên rõ. Chạm bộ đếm mở bộ chọn thẻ gốc của trình duyệt, có đầy đủ tên của từng thẻ, nên vẫn chọn trực tiếp được cả năm vị trí. Bộ chọn có nhãn cho trình đọc màn hình và chỉ báo focus bàn phím; carousel tạm dừng khi bộ chọn nhận focus. Nút trước/sau cuộn vòng, bị vô hiệu khi chỉ còn một thẻ. Vuốt, chu kỳ tự chuyển, cơ chế cuộn vòng, phần nội dung và tuỳ chỉnh các thẻ giữ nguyên.

Đã kiểm tra bộ chọn, vị trí hiện tại, các nút, giới hạn thay đổi CSS và build. Chưa kiểm tra trực tiếp bộ chọn và hiệu ứng kính trên Safari/iPhone thực.

## Điều khiển v354

Bỏ hoàn toàn nền kính, viền, bóng và làm mờ hậu cảnh của thanh điều khiển. Bỏ bộ chọn thẻ, mũi tên thả xuống và các đường chia; phần “1/5” chỉ hiển thị vị trí. Giữ hai nút trước/sau và thao tác vuốt. Mũi tên tăng từ 13px/nét 2 lên 16px/nét 3; số tăng lên 12px với độ đậm 800–850. Dùng xanh navy trầm trên nền sáng, màu sáng trên giao diện tối và thẻ ảnh. Vùng chạm hai mũi tên 28 × 28px, tổng dải 100 × 28px. Nội dung, bố cục và thứ tự năm thẻ cùng cơ chế tự cuộn giữ nguyên.

Kiểm tra các nút, bộ đếm, không còn bộ chọn, giữ mã/nội dung thẻ và CSS ngoài thanh điều khiển; build đầy đủ. Chưa kiểm tra trực tiếp giao diện trên Safari/iPhone thực.
