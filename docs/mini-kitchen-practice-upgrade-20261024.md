# Bếp nhỏ — tiếp tục nâng cấp trải nghiệm thực hành

Nền: v428, commit `7b0dddd87ad700af33e20cef17bf62f74c36fb9e`. Phạm vi là thư viện cách chế biến và mô hình Bếp nhỏ trong Ăn uống.

## Kết quả sử dụng

- Chọn theo kết quả: Tất cả / Vàng & thơm / Rau chín vừa / Mềm & thấm. Các nhóm phản ánh những mẻ mẫu hiện có, không phải quy tắc phân loại tuyệt đối.
- So sánh Chiên–Áp chảo, Hấp–Luộc, Kho–Rim, Hầm–Kho; nút ở mỗi bên mở đúng bài tương ứng. Phần so sánh mặc định thu gọn.
- Dừng để quan sát ngay giữa thao tác; tiếp tục từ đúng vị trí. Khi dừng vẫn xoay và thu phóng được mô hình. Có thể tắt nhiệt; tiếp tục bài không tự bật lại nguồn đã tắt.
- Nghe lại bước hoặc kết quả bằng lời dẫn tiếng Việt. Lời dẫn không khởi động lại chỉ vì hoạt ảnh vừa bắt đầu. Dừng bài giữ lựa chọn nghe đã bật, nhưng dừng âm thanh; tiếp tục đọc lại bước. Khuất trang hoặc modal vẫn dùng cơ chế ngắt lời dẫn hiện có.
- Thử mức nhiệt chưa phù hợp thay đổi màn hình, mức sôi/hơi mẫu hoặc độ sáng bộ nhiệt lò. Bước không được đánh dấu xong, nguyên liệu không bị dùng thêm; giải thích hướng chỉnh lại theo đúng phần mẫu. Các mức không đo hoặc dự đoán nhiệt độ món thật.
- Kiểm tra cuối bài dùng lỗi riêng của từng cách nấu thay cho cùng một lựa chọn chung.

## Chuyển động và hình học lò

Cửa mở hoàn toàn trước khi khay đi qua mặt trước. Khay đi ra vùng trống phía trước, di chuyển ngang ngoài thân lò rồi mới đặt về đế; đường vào là trình tự ngược. Chỉ minh hoạ trở khi khay đã ở ngoài. Đóng cửa sau khi khay đã vào hoặc ra hết.

Bài Nướng dùng mặt bàn trống phía trái để đặt đế chịu nhiệt, thay cho việc đặt khay lên bộ bếp từ thứ hai. Thoát bài khôi phục góc bếp bình thường. Đế, khay, chân lò và ray được căn theo bề mặt hình học thực. SVG không vẽ thêm một phần khoai ở muôi khi cả khay đang được mang ra.

## Trạng thái

`paused` và `heatTrial` chỉ thuộc lượt học tạm thời. Không ghi tồn kho, bữa ăn, lịch sử học, điểm, streak hoặc hồ sơ tài khoản. Các recipe, số người ăn và mũi tên nguyên liệu dùng luồng hiện có.

Mức nhiệt thử và tắt nhiệt được ưu tiên theo trạng thái; không chấp nhận giá trị ngoài 1/2/3. Khi paused, mọi hành động tiến bài đều bị chặn ngoài tiếp tục và tắt nguồn. Các cánh tủ vẫn dùng bộ điều khiển độc lập.

## Nguồn và nội dung

Các cách so sánh và phản hồi được biên soạn theo ngữ cảnh mẻ mẫu Việt Nam đã có. Đã đối chiếu lại ngày 24/10/2026:

- Purdue Extension — thuật ngữ nấu, hấp, luộc, hầm, chiên và đun sôi nhẹ: https://extension.purdue.edu/nep/eat/cooking/cooking-basics-tips.html
- CFS — điều chỉnh nhiệt, không giữ nhiệt cao suốt quá trình và tránh đun dầu đến bốc khói: https://www.cfs.gov.hk/english/consumer_zone/safefood_all/home_cooking.html

Các nguồn trong cẩm nang v428 tiếp tục được giữ. Không bổ sung mốc nhiệt an toàn hoặc thời gian nấu mới trong lần này.

## Kiểm tra

- 14 kiểm tra của thư viện cách nấu: toàn bộ 10 bài; sai thứ tự; bảo toàn nguyên liệu; dừng/tiếp tục; dừng và tắt; thử nhiệt; nhóm kết quả; so sánh; đường khay và hỗ trợ vật lý; điểm chạm 3D thực; React cả native và SVG.
- 45 kiểm tra hồi quy: các tình huống cũ, 5 món Việt, định lượng số người ăn, trình chiếu, mũi tên mở, tủ bếp và hướng dẫn thông minh.
- TypeScript, kiểm tra diff và build Sites chuẩn.
- Dựng và xem chuỗi SVG ngoại tuyến của khay nướng; đây không phải ảnh chụp trình duyệt hoặc kiểm tra iPhone/Safari thật.
