# Sao lưu và khôi phục dữ liệu

## Đang có gì

| Dữ liệu | Nơi lưu | Cách khôi phục |
| --- | --- | --- |
| Tài khoản, dữ liệu đồng bộ, cộng đồng, báo cáo | Cloudflare D1 `toi-tu-lap-db` | Time Travel: quay về bất kỳ thời điểm nào trong 30 ngày gần nhất |
| Ảnh đại diện, hình nền, ảnh kỷ niệm, ảnh bài viết | Cloudflare R2 | Chưa có bản sao riêng. Ảnh bị xoá nhầm không lấy lại được |
| Danh tính đăng nhập | Firebase Authentication | Do Google quản lý |
| Dữ liệu chế độ khách | Trên máy người dùng | Người dùng tự xuất bản sao |

## Diễn tập (không đụng dữ liệu thật)

Đẩy nhánh `ops/restore-drill` để chạy workflow "Diễn tập sao lưu/khôi phục D1":

1. Đọc điểm khôi phục Time Travel hiện tại (chỉ đọc).
2. Xuất D1 thật ra tệp SQL tạm trên máy chạy GitHub Actions. Trong lúc xuất, D1 có thể chậm vài giây.
3. Tạo một D1 tạm, nạp tệp vào, so số dòng từng bảng.
4. Xoá D1 tạm và tệp SQL, kể cả khi lỗi.

Báo cáo `restore-drill-report.json` (tải ở trang Actions) chỉ có tên bảng và số dòng. Đạt khi mọi bảng khớp số dòng.

## Khi cần khôi phục thật

Chỉ làm khi đã xác định thời điểm trước sự cố, vì thao tác ghi đè toàn bộ D1 hiện tại:

```
npx wrangler d1 time-travel info toi-tu-lap-db --timestamp=<thời điểm RFC3339>
npx wrangler d1 time-travel restore toi-tu-lap-db --timestamp=<thời điểm RFC3339>
```

Lệnh restore in ra mã điểm khôi phục trước đó; giữ lại để có thể quay ngược nếu chọn sai thời điểm. Sau khi khôi phục, kiểm tra đăng nhập, đồng bộ và bảng tin trên web.
