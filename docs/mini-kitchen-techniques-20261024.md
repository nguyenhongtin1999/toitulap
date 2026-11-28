# Bếp nhỏ — học các kiểu chế biến

Bản cập nhật dựa trên toàn bộ mã nguồn v425 (`a10191674a51568b9cd01bf5181066d003e68ae8`), theo lần khôi phục gần nhất. Các thử nghiệm Khám phá của v426–v427 không được đưa trở lại. Phần mũi tên mở, số người ăn và 5 món ăn của v425 giữ nguyên.

## Phần bổ sung

Thư viện 10 kiểu: Chiên, Hấp, Xào, Nướng, Hầm, Kho, Luộc, Áp chảo, Rim, Rang. Nút vào nằm trong thẻ Bếp nhỏ, bên dưới thư viện món ăn. Bộ lọc: Tất cả / Nhiệt khô / Nước & hơi / Cô & thấm. Thẻ nhỏ hai cột, minh hoạ đúng dụng cụ, tiêu đề dẫn bằng kết quả. Thư viện giới hạn chiều cao cuộn; cẩm nang mặc định đóng.

Mỗi kiểu có mẫu thực phẩm cụ thể, chuẩn bị, dầu và nước, mốc kiểm tra, cách phân biệt với kiểu gần giống, hai lỗi thường gặp và cách sửa. Đây là các mẻ minh hoạ, không phải công thức đã kiểm nghiệm cho mọi thiết bị. Mốc thực tế luôn tách khỏi hoạt ảnh tua nhanh.

## Hành vi

- Chọn dụng cụ và mức nhiệt trước khi tiếp tục; lựa chọn sai được giải thích, không tăng tiến trình.
- Nối các nút hướng dẫn với thao tác trên vật thể; lời dẫn tiếng Việt dùng cùng hướng dẫn hiện tại và vẫn cần người dùng chủ động bật.
- Nguyên liệu đi từ vật chứa; nước và dầu có nguồn rót; phần lấy ra không được nhân bản.
- Hấp có xửng nằm trên nước và nắp; luộc nằm trong nước; rang khô không hiện dầu, nước hoặc hơi nước.
- Nướng dùng lò rỗng có rãnh khay, cửa bản lề dưới và khay đi qua cửa trước; bếp từ vẫn tắt. Khay lấy ra đặt trên đế chịu nhiệt.
- Chiên và áp chảo có bước cho cả mặt thứ hai sau khi trở.
- Tắt nguồn được ưu tiên ngay trong hoạt ảnh đun; dừng giữa chừng giữ đúng bước và cung cấp đường bật lại. Nhiệt dư vẫn được giữ.
- Cuối bài có chọn dấu hiệu kết quả; không chấm điểm hoặc tạo streak. Dấu hiệu này không xác nhận độ chín của món thật.
- Tắt tab, khuất trang, modal hoặc reduced motion tiếp tục dùng cơ chế dừng/thu gọn hoạt ảnh hiện có.
- Thực hành cục bộ tạm thời; không ghi bữa ăn, tồn kho, hồ sơ hoặc tài khoản. Thoát khôi phục lượt tự khám phá trước đó.

## Tham khảo

Truy cập 24/10/2026:

- Health Canada: https://www.canada.ca/en/health-canada/services/food-guide/eating-support/cooking/healthy-cooking-methods.html — nhiệt khô, hấp, xào.
- Purdue Extension: https://extension.purdue.edu/nep/eat/cooking/cooking-basics-tips.html — sôi nhẹ, hấp, hầm, xào và thuật ngữ.
- Centre for Food Safety: https://www.cfs.gov.hk/english/consumer_zone/safefood_all/home_cooking.html — kiểm soát nhiệt, tránh dầu bốc khói và cháy sẫm.
- FoodSafety.gov: https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures — nhiệt độ tâm khi áp dụng với thịt, cá hoặc đồ hâm lại.

Tên gọi Việt Nam, ví dụ, trình tự thao tác ngắn, lượng và mốc tham khảo là nội dung biên soạn của ứng dụng. Không gán các mẻ mẫu cụ thể là công thức của các nguồn trên. Nguồn được mở trong cẩm nang, có mục nhiệt kế riêng cho món có thịt/cá.

## Kiểm tra

- 7 kiểm tra riêng: hoàn tất 10 bài, thao tác sai, tắt/bật lại, bảo toàn phần nguyên liệu, khác biệt thiết bị, SVG/mesh đồng bộ, vòng xoay và giới hạn tài nguyên.
- Mở rộng kiểm tra React hiện có cho 10 kiểu: lọc, chọn, bước, chạm nguyên liệu, chọn sai, lời dẫn, kết quả và khôi phục trạng thái; chạy với cả SVG và mô hình native (chỉ giả lập biên GPU).
- Kiểm tra hồi quy bếp nhỏ, 5 món, trình chiếu, số người ăn, mũi tên mở và tủ bếp.
- TypeScript, kiểm tra khoảng trắng và build Sites chuẩn.
- Có bản dựng vector ngoại tuyến từ SVG và mesh để kiểm tra bố trí; không phải ảnh chụp WebGL trong trình duyệt. Chưa xác nhận trên iPhone/Safari thật.
