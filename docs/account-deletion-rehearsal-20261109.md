# Diễn tập xoá tài khoản · 09/11/2026

Diễn tập chạy qua HTTP trên Worker đã build, dùng bộ mô phỏng D1 và R2 với dữ liệu dùng một lần. Dịch vụ đăng nhập được giả lập cục bộ và mọi kết nối đi ra ngoài luồng thử đều bị chặn. Không đăng nhập, ghi dữ liệu hay xoá tài khoản trên bản đang chạy.

Bản v518 đạt 2/6 ca ban đầu. Ba thứ tự chạy đồng thời giữa đăng ký và xoá làm lộ nguy cơ tạo hồ sơ mồ côi. Ca thứ tư cho thấy một danh tính không khớp có thể bị từ chối sau khi dữ liệu ứng dụng đã bị gỡ. Bản sửa đạt đủ 7 ca, có thêm kiểm tra khôi phục phiếu cũ trỏ sai hồ sơ.

| Ca | Kết quả trên bản sửa |
| --- | --- |
| A01 · Xác nhận | Từ chối sai chủ, sai nguồn, sai cụm từ và phiên đăng nhập cũ |
| A02 · Gián đoạn | Tiếp tục sau khi khởi động lại Worker; lỗi kho ảnh hoặc đăng nhập không được báo thành công; tài khoản B và ảnh của B còn nguyên |
| A03 · Đăng ký thắng | Buộc xác nhận lại với mã hồ sơ vừa tạo trước khi mở lượt xoá |
| A04 · Xoá thắng | Chặn ghi hồ sơ mới dù yêu cầu đăng ký đã vượt qua bước đọc trước đó |
| A05 · Xoá đã xong | Không cho yêu cầu đăng ký đã xác thực từ trước tạo lại hồ sơ |
| A06 · Danh tính đổi | Từ chối tiếp tục trước khi gỡ dữ liệu |
| A07 · Phiếu cũ | Yêu cầu xác nhận lại đúng chủ, vô hiệu hoá phiếu cũ rồi mới tiếp tục |

Thao tác mở lượt xoá đối chiếu hồ sơ ngay trong câu lệnh ghi. Khi hoàn tất, máy chủ tăng một bộ đếm chung cùng giao dịch với việc gỡ phiếu xoá. Yêu cầu đăng ký đang dở phải xác thực lại nếu bộ đếm đổi. Bộ đếm không chứa mã người dùng, email hoặc thông tin hồ sơ.

Có thể chạy lại bằng npm run build rồi npm run release:rehearse-deletion. Báo cáo JSON trong release/account-deletion-rehearsal.json lưu mã SHA-256 của Worker đã thử.

Kết quả này xác nhận các ca trên bản build cô lập. Mục accountDeletionLiveRehearsal vẫn để chưa đạt; bước riêng tiếp theo là dùng tài khoản dùng một lần trên một môi trường thử có Firebase thực và kiểm tra trạng thái sau xoá. Không sử dụng tài khoản cá nhân đang hoạt động để diễn tập.
