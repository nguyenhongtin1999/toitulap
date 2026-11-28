# Bếp nhỏ — từ thực hành mẫu đến áp dụng tại bếp

Nền: v429, commit `3f48b6c06bc087b55eed62e316681c1c1417f8cc`. Chỉ mở rộng phần Bếp nhỏ trong Ăn uống.

## Luồng dùng

- Mỗi cách nấu có phần chuẩn bị dùng chung: 1–6 người, dụng cụ nhỏ/vừa, phần cắt theo mẫu hoặc dày/to hơn. Số người luôn thấy được; định lượng và tuỳ chọn chi tiết nằm trong phần thu gọn để mô hình không bị đẩy xuống bởi một bài đọc dài.
- `mini-kitchen-method-plan.ts` là nguồn định lượng của tiêu đề, bảng chuẩn bị, lượng mỗi mẻ, lời dẫn, hướng dẫn theo bước và cẩm nang. Tổng thực phẩm theo số người; chảo/khay/xửng chia các mẻ gợi ý. Dầu phủ chảo đi theo dụng cụ/mẻ; dầu trộn khoai theo phần khoai. Nước hấp/luộc là mức nước ban đầu cần kiểm tra/bổ sung, không nhân thành tổng nước theo số mẻ. Sốt kho/rim giữ từng thành phần đã đong.
- Dụng cụ và số mẻ chỉ là gợi ý ban đầu cho mẫu. Hình học thực phẩm vẫn là phần minh hoạ một mẻ, không phải cân, phép đo thể tích hay mô phỏng nhiệt chính xác.
- Thời gian là mốc kiểm tra riêng của từng giai đoạn. Không nhân thời gian/nhiệt theo số người hoặc tự tính một hệ số thời gian giả cho miếng dày. Phần dày/to được nhắc kiểm tra phần giữa và tiếp tục nếu chưa đạt.
- Hai cách học: làm cùng hướng dẫn; tự làm thử với bảng thao tác độc lập, phản hồi theo bước còn thiếu và gợi ý có thể mở/ẩn. Tự làm không hiển thị sẵn hành động kế tiếp, mũi tên hoặc lời đọc đáp án.
- “Áp dụng cách này” mở món mẫu cụ thể của từng cách nấu. Người dùng làm tại bếp rồi xác nhận từng bước; hoạt ảnh không tự xác nhận việc ngoài đời. Nút tắt nhiệt mô hình không thay xác nhận tắt bếp/lò thật. Hấp, nướng, hầm… có chính món mẫu của mình; các liên kết sang Trứng chiên hành, Rau muống xào tỏi, Đậu hũ sốt cà chua chỉ xuất hiện khi nội dung phù hợp. Khi chuyển món giữ số người đã chọn.
- Mẻ kế tiếp bắt đầu bằng thao tác riêng và giữ phần chuẩn bị. Đặt lại về mẻ đầu để đổi thông số. Không nhân toàn bộ lượng vào một dụng cụ quá đầy.
- Đồng hồ kiểm tra dùng thời gian thực, có dừng, đặt lại, thêm một phút và tính thời gian khi đổi tab. Tạm dừng hoạt ảnh không dừng đồng hồ. Hết giờ chỉ nhắc kiểm tra; không chuyển bước hoặc kết luận món đã chín. Không hứa thông báo khi ứng dụng đã đóng.

## Mở lại bài đang dở

`ttl-mini-kitchen-practice-v1` chỉ lưu trên thiết bị và không thuộc danh sách đồng bộ tài khoản. Lưu một bài cách nấu hoặc món Việt ở ranh giới bước ổn định: mã bài, bước, phần chuẩn bị, cách học, mẻ và đồng hồ cách nấu nếu có. Không lưu trên mỗi khung hoạt ảnh, tồn kho, bữa ăn, dữ liệu thiết bị thật, điểm hoặc streak.

Sau khi tải lại, người dùng chủ động chọn “Mở lại bài”. Trạng thái được tái dựng bằng các thao tác đã hoàn thành; nguồn nhiệt mẫu tắt, hoạt ảnh dừng, lời dẫn không tự phát. Đồng hồ được tính phần thời gian đã trôi rồi đặt ở trạng thái dừng để người dùng xem lại. Đóng bài đang dở sẽ hiện nút mở lại ngay trong phiên hiện tại. Mẻ chưa bắt đầu tiếp theo vẫn được nhớ; hoàn tất mẻ cuối mới xoá bản lưu; có nút bỏ bản đang lưu. Đặt lại xoá mốc cũ và bắt đầu lại từ mẻ đầu. Dữ liệu sai định dạng/phiên bản, bài không tồn tại, bước hoặc khẩu phần không hợp lệ và dữ liệu quá 30 ngày bị bỏ qua. Nếu trình duyệt chặn lưu trữ, thực hành vẫn dùng được và có thông báo ngắn.

## Nội dung và kiểm tra

Các lượng là mức khởi đầu được biên soạn cho phần mẫu rau/đậu/hạt đang có. Giữ những mốc kiểm tra theo bước của v429; không thêm ngưỡng nhiệt an toàn mới. Đối chiếu nguyên tắc cắt đều, xếp một lớp, tránh chật khay và kiểm tra độ mềm với University of Minnesota Extension: https://reallifegoodfood.umn.edu/kitchen-skills-and-tips/how-cook-vegetables . Nguồn đã được thêm vào cẩm nang; các nguồn hiện có tiếp tục được giữ.

66 kiểm tra gồm 59 hồi quy và 7 nhóm kiểm tra mới: toàn bộ tổ hợp khẩu phần/cỡ dụng cụ/độ dày; định lượng và nước ban đầu; khoá phần chuẩn bị; xác nhận từng bước; thao tác tự làm; đồng hồ không tự chuyển bước; tái dựng từng bước của 10 cách nấu ở ba chế độ và 5 món Việt; dữ liệu hỏng/hết hạn; chặn ghi vào dữ liệu tài khoản.

React được kiểm tra ở cả SVG và native 3D với ranh giới GPU thay thế: chuyển sang công thức và giữ khẩu phần, lời dẫn không lộ gợi ý trong chế độ tự làm, tải lại/khôi phục bài, đồng hồ, nhiều mẻ, bỏ bản lưu và localStorage bị chặn. Bộ kiểm tra hiện có tiếp tục kiểm tra hình học, điểm chạm, khung hình mobile, giữ thao tác khi ẩn ứng dụng và khôi phục sau mất ngữ cảnh WebGL. TypeScript, kiểm tra diff và build Sites là các bước chốt bản phát hành.

Chưa kiểm tra trực quan trên iPhone/Safari thật hoặc GPU của thiết bị. Kiểm tra DOM và hình học không thay thế kiểm tra bố cục, giọng đọc tiếng Việt, thao tác đa chạm và vòng đời Safari trên máy thật. Giới hạn truy cập trình duyệt trước đó được giữ nguyên, không dùng tuyến khác để vượt qua.
