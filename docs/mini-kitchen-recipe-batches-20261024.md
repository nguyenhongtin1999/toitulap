# Bếp nhỏ — định lượng, nhiều mẻ và đồng hồ của món Việt

Nền v430, commit `b7d5e3538f41fb4566eebc9c22662143af5d847e`. Phạm vi là 5 món Việt trong Bếp nhỏ, cùng bộ đồng hồ của chính mô hình này.

## Vấn đề và kết quả

Ở v430, chọn 4 người cho Đậu hũ sốt cà chua cho tổng 500 g và gợi ý 2 mẻ, nhưng bước cho đậu vẫn đọc/hiển thị 500 g. Lượt thực hành chỉ hoàn thành một lần và bị coi là xong toàn bộ; đồng hồ của món không thuộc bản lưu nên bị đặt lại khi tải lại ứng dụng.

Khay giới thiệu tiếp tục thể hiện tổng nguyên liệu cho cả bữa. `portionKitchenBatch` tạo một góc nhìn dùng chung cho một mẻ, không sửa dữ liệu công thức gốc. Với ví dụ trên, các bước, lời dẫn và đồ mẫu khi đang nấu đều dùng 250 g/mẻ, phần sốt mỗi mẻ giữ 80 ml nước + 5 ml nước tương + 2 g đường. Tổng đã chuẩn bị vẫn nhìn thấy trong danh sách để đối chiếu.

Hỗn hợp trứng được chia sau khi đánh: 3 người dùng tổng 5 trứng đã làm tròn, chia 2 phần hỗn hợp; không yêu cầu đập 2,5 quả trứng riêng mỗi mẻ. Các thành phần định lượng bên trong vẫn cộng đúng về tổng. Nhiệt, cách cắt và mốc kiểm tra của công thức được giữ, không nhân thời gian theo số người.

Mỗi mẻ có số thứ tự. Chỉ khi phần mẫu đã được dọn ra và nguồn mẫu tắt mới được chuyển mẻ. Sau đó chảo vẫn nằm trên vùng nấu, còn ký hiệu nhiệt dư; ứng dụng chỉ đưa phần nguyên liệu tiếp theo vào vị trí chuẩn bị, không minh hoạ nhấc chảo nóng về đế rồi đặt lên lại. Mẻ mới bắt đầu ở bước thêm phần dầu đã chia. Phần trình chiếu thành phẩm ghi đúng mẻ vừa thực hành, còn bao nhiêu mẻ và cho tiếp tục hoặc trở lại góc bếp. Không tự chạy mẻ sau.

## Tiến trình và đồng hồ

Checkpoint món Việt giờ có mẻ và đồng hồ của bước, dùng cùng khoá lưu riêng thiết bị của v430. Hoàn thành một mẻ vẫn nhớ mẻ còn lại ở đúng bước chuẩn bị; hoàn thành mẻ cuối mới xoá bản lưu. Tái dựng không tự bật nhiệt hoặc phát lời dẫn. Bản lưu v430 thiếu mẻ/đồng hồ vẫn mở như mẻ 1; dữ liệu mẻ hoặc bước không hợp lệ bị bỏ qua.

Đồng hồ tính theo deadline thực. Có bắt đầu, dừng, đặt lại và thêm một phút. Khi tải lại, thời gian đã trôi được tính và đồng hồ dừng để người dùng xem lại; không tự tiếp tục nấu. Hết giờ chỉ nhắc kiểm tra, không chuyển bước hoặc xác nhận độ chín. Chuyển bước chủ động kết thúc đồng hồ cũ. Không hứa thông báo khi đóng ứng dụng.

`useKitchenClock` dùng chung cho đồng hồ món và cách nấu: cập nhật theo deadline, làm mới khi thay đổi trạng thái hiển thị và ngừng lên lịch cập nhật khi hết giờ; dọn toàn bộ bộ hẹn giờ khi rời bài. Nút điều khiển đồng hồ nằm thành hàng riêng để không ép tràn phần thời gian trên màn hình nhỏ.

Nhãn bản lưu hiển thị cùng số bước với hướng dẫn, sửa lệch một bước của món Việt. Không thêm dữ liệu vào đồng bộ tài khoản, kho thực phẩm, bữa ăn hoặc cơ sở dữ liệu.

## Kiểm tra

Bộ kiểm tra gồm 72 kiểm tra: 66 kiểm tra hiện có và 6 nhóm mới về bảo toàn định lượng theo mẻ cho mọi khẩu phần, dữ liệu nguồn trong cảnh 3D/SVG, giới hạn chuyển mẻ, đồng hồ không tự chuyển bước, tái dựng từng bước của từng mẻ và tương thích bản lưu cũ. Kiểm tra React thực chạy cả native 3D với ranh giới GPU thay thế và SVG: tổng nguyên liệu, lời dẫn theo mẻ, hỗn hợp trứng, thay tab/tải lại giữa canh giờ, hết giờ ngừng lên lịch, mở mẻ còn lại, hoàn thành mẻ cuối và dọn tài nguyên.

TypeScript, diff và build Sites chuẩn là các bước chốt phát hành. Kiểm tra DOM/hình học không thay cho kiểm thử trực quan trên iPhone/Safari và GPU thật. Giới hạn truy cập trình duyệt đã ghi ở các bản trước được giữ nguyên.
