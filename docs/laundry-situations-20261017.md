# Giặt đồ — tình huống, tìm nhanh và so chi phí

Ngày 17/10/2026. Phát triển từ v302 của Tôi Tự Lập. Giữ bìa, hệ màu Aurora/Glass, Sáng/Tối, thanh đầu trang dùng chung và thao tác Back từ mép trái.

## Nội dung và công cụ mới

| Phần mới | Việc người dùng làm được |
| --- | --- |
| Cần đồ mặc gấp | Chọn đúng tình trạng món cần mặc. Đã khô, có mùi hoặc còn vết thì đi thẳng tới bước phù hợp. Với đồ ẩm / ướt, xét mốc cần dùng và quyền sấy trên nhãn; dẫn tới cách phơi / nhãn hoặc Mặc gì để chọn đồ dự phòng. |
| Máy dừng giữa chừng | Phân biệt cửa khoá, không cấp nước, không xả hết, không vắt và mất điện. Kiểm tra dấu hiệu cần dừng trước; chỉ hướng dẫn quan sát bên ngoài và phần sách máy cho phép. Soạn bản báo từ mã / vị trí / ghi nhận người dùng nhập; không gửi tin. |
| Máy chung hay tiệm? | Tính lượt × giá máy chung, tổng sấy, chất giặt và phí còn thiếu; so với báo giá tiệm cộng khoản chưa gồm. Phải đối chiếu cùng lượng đồ và kết quả giặt / sấy. Có thể lấy tạm tính từ công cụ kg của tiệm qua nút bấm rõ ràng. |
| Tìm trong Giặt đồ | Tìm không dấu trên 13 công cụ, 14 tình huống và 8 nhóm chăm đồ. Hiển thị 6 kết quả đầu, có mở tất cả. Chọn hướng dẫn vẫn phải qua bước nhãn chăm sóc; không bỏ chặn len / lụa. |
| Khăn giấy vụn bám cả mẻ | Nhặt mảnh lớn, xử lý xơ rời theo nhãn, kiểm tra phần máy được phép vệ sinh; không thêm chất giặt để mong giấy tan. |
| Xơ bám hay áo bị xù lông? | Phân biệt xơ nằm rời với hạt còn dính vào sợi áo. Gỡ nhẹ, dừng khi kéo sợi, tách khăn khỏi món dễ bắt xơ ở mẻ sau. |

Mốc dưới 1 giờ / hôm nay / sáng mai là thông tin người dùng để lựa chọn phương án, không dự báo giờ khô. Không dùng số phút chung hoặc mặc định nhiệt cao để cứu đồ gấp. Không tự giải nghĩa mã lỗi giữa các hãng / đời máy.

Giá do người dùng nhập; không tự tra biểu giá hoặc quy số món thành kg. Các khoản bắt buộc bỏ trống là chưa biết, 0 là không mất phí. Giới hạn 20 lượt, 1 tỷ đồng mỗi ô; chỉ số nguyên không phân cách. Thời gian tự lo là mục tuỳ chọn riêng, không thay thời gian máy chạy hay lời hẹn trả của tiệm.

Các biểu mẫu mới chỉ giữ bản nháp trong phiên trang hiện tại. Theo công cụ liên quan rồi Back giữ nguyên lựa chọn và bước nguồn. Back từ kết quả về câu hỏi trước; kết quả dừng sớm về câu hỏi thật sự đã trả lời. Tạo việc đi qua bước xác nhận hiện có; không tự tạo hẹn giờ, gửi tin, đặt dịch vụ hoặc sửa máy.

## Thiết kế

- Một cụm ba lựa chọn Cần mặc gấp / Máy dừng / So chi phí, chỉ hiện một thẻ minh hoạ tại một thời điểm để trang không bị kéo dài bởi ba thẻ lớn.
- Khi đang tìm, phần danh sách dài được thay bằng kết quả; xoá tìm kiếm để trở lại bố cục chính.
- Mỗi lần chỉ hỏi một điều; lựa chọn đủ rộng để đọc trên màn hình nhỏ. Kết quả là các bước ngắn, điều tránh và liên kết tiếp theo.
- So chi phí có hai thẻ tổng và chi tiết các khoản, không giấu tiền sấy hoặc phí giao nhận trong một con số.
- CSS chỉ thuộc Laundry; dùng biến màu hiện tại, nền đặc dự phòng khi không hỗ trợ blur / giảm trong suốt và quy tắc giảm chuyển động đang có.

## Nguồn chính đã đối chiếu

- Samsung Việt Nam — cửa khoá khi hoạt động: https://www.samsung.com/vn/support/home-appliances/how-can-i-open-the-door-of-my-washing-machine-during-operation/
- Samsung — máy không xả: https://www.samsung.com/us/support/troubleshoot/TSG10007110/
- Samsung — không cấp / xả nước: https://www.samsung.com/my/support/home-appliances/what-to-do-when-my-washing-machine-does-not-fill-up-or-drain/
- Samsung — máy không vắt: https://www.samsung.com/uk/support/home-appliances/what-to-do-if-your-washing-machine-is-not-spinning/
- LG — vật lạ / giấy và xơ trên đồ: https://www.lg.com/us/support/help-library/lg-front-load-washing-machine-foreign-objects-there-are-foreign-objects-stuck-on-the-laundry-CT10000012-20154629490059
- Whirlpool — xơ bám, phân loại và tải giặt: https://producthelp.whirlpool.com/Laundry/Washers/Top_Load_Washer/Cleaning_Performance/Lint_on_Clothing
- Whirlpool — dùng cây lăn bụi để gỡ xơ rời: https://www.whirlpool.com/blog/washers-and-dryers/how-to-remove-lint-from-clothes.html
- Electrolux Việt Nam — dùng máy sấy theo đồ / nhãn / chương trình: https://www.electrolux.vn/blog/cach-su-dung-may-say-quan-ao/

Giữ các nguồn GINETEX, ACI, Electrolux và hãng vải đã có cho nhãn, vết bẩn, phơi và chăm từng món. Tổng 29 liên kết nguồn trong danh mục. Không chuyển các bước tháo lọc / mở cửa khẩn cấp cho từng mã máy thành quy trình chung. Ngữ cảnh phòng trọ, KTX, máy theo lượt, đi học / đi làm, giao nhận tiệm là lựa chọn biên tập áp dụng nguyên tắc nguồn vào Việt Nam, không phải khảo sát giá hay tuyên bố chuẩn địa phương. Liên kết nguồn nằm trong từng kết quả để người dùng xem thêm.

## Minh hoạ và prompt

Dùng built-in image_gen qua skill imagegen. Đã xem ba ảnh gốc; chỉ đổi định dạng / giảm kích thước để đưa vào web, không sửa nội dung ảnh. Nền trong suốt, satin 3D, vải có chi tiết, cobalt / lilac / peach / vàng bơ. Đây là minh hoạ trang trí, không dùng làm sơ đồ máy hoặc bảng thông số chính xác.

| Tệp tích hợp | Kích thước | Dung lượng |
| --- | --- | --- |
| /workspace/scratch/6ea60a691da4/ttl-laundry-next/public/laundry-art/urgent-v4.webp | 720 × 720, alpha | 60.298 byte |
| /workspace/scratch/6ea60a691da4/ttl-laundry-next/public/laundry-art/rescue-v4.webp | 720 × 720, alpha | 53.052 byte |
| /workspace/scratch/6ea60a691da4/ttl-laundry-next/public/laundry-art/compare-v4.webp | 720 × 720, alpha | 67.814 byte |

Tổng 181.164 byte mới, tải lười và giải mã bất đồng bộ. Cả bộ giữ 12 WebP và bìa PNG hiện có.

### Prompt urgent

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished premium 3D editorial still-life, isolated on genuinely transparent background. Satin molded plastic, fine realistic textile textures, restrained cobalt blue, lilac, peach, butter yellow and warm off-white. Sophisticated playful Gen Z art direction matching a cohesive laundry-care collection, soft studio lighting, crisp clean silhouette and gentle contact shadows immediately below objects. Square composition with 10% transparent padding, entire objects inside the frame. No text, numbers, logos, watermark, UI, borders or collage. A freshly folded off-white shirt draped partly over a cobalt blue clothes hanger, beside a small sculptural lilac alarm clock with a completely blank pale face, no digits and no hands. One translucent pale blue water drop and one tiny butter-yellow sparkle. Garment is the main subject, refined visual metaphor for clothes needed soon, no heating appliances.

### Prompt rescue

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished premium 3D editorial still-life, isolated on genuinely transparent background. Satin molded plastic, fine realistic textile textures, restrained cobalt blue, lilac, peach, butter yellow and warm off-white. Sophisticated playful Gen Z art direction matching a cohesive laundry-care collection, soft studio lighting, crisp clean silhouette and gentle contact shadows immediately below objects. Square composition with 10% transparent padding, entire objects inside the frame. No text, numbers, logos, watermark, UI, borders or collage. A compact warm off-white front-loading washing machine with its lilac round door firmly closed and a cobalt control panel without any labels or numbers. Beside it a small peach smartphone with a completely blank cream screen and a closed cobalt appliance manual with no printing. A tiny butter-yellow question-mark-shaped sculpture floats above the phone. Clear visual metaphor for checking a stopped machine and reporting the issue, no disassembly, no open panels, no exposed wiring or spilled water.

### Prompt compare

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished premium 3D editorial still-life, isolated on genuinely transparent background. Satin molded plastic, fine realistic textile textures, restrained cobalt blue, lilac, peach, butter yellow and warm off-white. Sophisticated playful Gen Z art direction matching a cohesive laundry-care collection, soft studio lighting, crisp clean silhouette and gentle contact shadows immediately below objects. Square composition with 10% transparent padding, entire objects inside the frame. No text, numbers, logos, watermark, UI, borders or collage. A small lilac pocket calculator with a completely blank cream display and neat unlabeled round buttons, beside a cobalt reusable laundry tote with one folded off-white shirt visible at the top, a short blank cream paper receipt, and two simple butter-yellow laundry-token discs with no markings. Balanced collectible object arrangement, visual metaphor for comparing laundry costs, no currency signs or monetary amounts.

## Xác minh

- TypeScript noEmit đạt.
- 110 bài kiểm tra chức năng / hồi quy đạt sau khi sửa một kỳ vọng sai tên nhãn trong bài UI. Gồm 9 bài mới kiểm tra nhánh mặc gấp / dừng máy, báo hiện tượng, tổng phí, giá chưa biết khác 0, giới hạn số và tìm không dấu.
- Hai bộ Laundry dựng 428 lần controller / SSR và 318 thao tác: cả hai theme, bước hỏi rút gọn, so phí, bản báo được escape, tìm nhanh, nhãn trước hướng dẫn, Back giữ nguồn và dữ liệu nhập. Đây không phải kiểm tra trình duyệt.
- Hồi quy Laundry cũ, phiếu và tài khoản, header, điều hướng, Back, Health và Shopping đạt.
- CSS kiểm tra phạm vi và biên dịch đích Safari 16 không cảnh báo. Ba WebP mới đúng 720 × 720 có alpha và dưới 250 KB tổng.
- Môi trường không có control-browser. Chưa kiểm tra layout, focus, bàn phím, cuộn, clipboard/download và gesture trên Safari / iPhone thực tế.
- Bản dựng triển khai được chạy bằng native Sites workflow sau các kiểm tra trên; mã nguồn và bản đóng gói phải khớp trước khi lưu phiên bản.

