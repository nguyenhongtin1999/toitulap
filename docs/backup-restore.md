# Sao lưu và khôi phục dữ liệu

## Đang có gì

| Dữ liệu | Nơi lưu | Cách khôi phục |
| --- | --- | --- |
| Tài khoản, dữ liệu đồng bộ, cộng đồng, báo cáo | Cloudflare D1 `toi-tu-lap-db` | Time Travel: quay về bất kỳ thời điểm nào trong 30 ngày gần nhất |
| Ảnh đại diện, hình nền, ảnh kỷ niệm, ảnh món đồ của Mặc gì (khi người dùng bật lưu vào tài khoản), ảnh bài viết, ảnh biên tập | Cloudflare R2 `toi-tu-lap-uploads` | Bản sao mỗi giờ ở bucket `toi-tu-lap-uploads-backup`; ảnh đã xoá còn trong bản sao tối đa 30 ngày (xem dưới) |
| Danh tính đăng nhập | Firebase Authentication | Do Google quản lý |
| Dữ liệu chế độ khách | Trên máy người dùng | Người dùng tự xuất bản sao |

## Diễn tập (không đụng dữ liệu thật)

Đẩy nhánh `ops/restore-drill` để chạy workflow "Diễn tập sao lưu/khôi phục D1":

1. Đọc điểm khôi phục Time Travel hiện tại (chỉ đọc).
2. Xuất D1 thật ra tệp SQL tạm trên máy chạy GitHub Actions. Trong lúc xuất, D1 có thể chậm vài giây.
3. Tạo một D1 tạm, nạp cấu trúc trước rồi nạp dữ liệu từng bảng theo thứ tự bảng cha → con (D1 nạp tệp theo đợt nên không dựa vào `PRAGMA defer_foreign_keys`), so số dòng từng bảng.
4. Xoá D1 tạm và tệp SQL, kể cả khi lỗi.

Báo cáo `restore-drill-report.json` (tải ở trang Actions) chỉ có tên bảng và số dòng. Đạt khi mọi bảng khớp số dòng.

Trước khi xuất, workflow đếm `PRAGMA foreign_key_check` trên D1 thật (chỉ đọc). Dòng con mồ côi không nạp lại được khi khôi phục, nên con số này phải bằng 0.

### Kết quả lần diễn tập 13/12/2026

| Mục | Kết quả |
|---|---|
| Số bảng so sánh | 27, tất cả khớp số dòng |
| Dòng mồ côi (khoá ngoại) | 0 |
| Thời gian xuất | 3 giây |
| Thời gian nạp vào D1 tạm | 13 giây |
| D1 tạm | Đã xoá |
| Ghi vào D1 thật | Không |

Hai lần chạy đầu cùng ngày thất bại ở bước nạp (bảng con đứng trước bảng cha trong bản xuất); đã sửa bằng cách nạp theo thứ tự khoá ngoại. Thời gian khôi phục thực tế bằng Time Travel thường ngắn hơn vì không phải nạp lại từng dòng.

## Sao lưu ảnh (R2)

Worker có lịch chạy phút 17 mỗi giờ (`server/media-backup.ts`):

1. Đọc một đoạn tối đa 1.000 khoá của bucket chính theo thứ tự tên, so với bucket sao lưu.
2. Chép tệp mới hoặc đã đổi (tối đa 50 tệp mỗi lượt), giữ nguyên loại tệp và ghi `sourceEtag` để lượt sau bỏ qua tệp không đổi.
3. Tệp không còn ở bucket chính: giữ bản sao 30 ngày rồi xoá. Nếu tài khoản chủ ảnh đã bị xoá thì xoá bản sao ngay. Luồng xoá tài khoản cũng xoá bản sao cùng lúc với ảnh gốc.
4. Mỗi ngày đọc lại một bản sao, so MD5 với etag của ảnh gốc.
5. Không bao giờ ghi hay xoá ở bucket chính.

Kiểm tra nhanh: đẩy nhánh `ops/media-backup-status` (workflow "Kiểm tra sao lưu ảnh", chỉ in số liệu). Lượt đầu ngày 14/12/2026 lúc 00:17 giờ Việt Nam: đạt, bản sao khớp MD5.

Tiến độ nằm ở `_backup/state.json` trong bucket sao lưu (vòng đầy đủ gần nhất, số tệp, số tệp lỗi, lần kiểm tra đọc lại). Tệp này có tên khoá ảnh nên không in ra log công khai.

Lấy lại một ảnh xoá nhầm (biết khoá ảnh từ D1 `account_files.object_key`):

```
npx wrangler r2 object get toi-tu-lap-uploads-backup/<khoá> --remote --file anh.tmp
npx wrangler r2 object put toi-tu-lap-uploads/<khoá> --remote --file anh.tmp --content-type image/jpeg
```

Nếu dòng `account_files` cũng đã bị xoá, khôi phục D1 về thời điểm trước đó (Time Travel) rồi chép ảnh lại như trên.

## Khi cần khôi phục thật

Chỉ làm khi đã xác định thời điểm trước sự cố, vì thao tác ghi đè toàn bộ D1 hiện tại:

```
npx wrangler d1 time-travel info toi-tu-lap-db --timestamp=<thời điểm RFC3339>
npx wrangler d1 time-travel restore toi-tu-lap-db --timestamp=<thời điểm RFC3339>
```

Lệnh restore in ra mã điểm khôi phục trước đó; giữ lại để có thể quay ngược nếu chọn sai thời điểm. Sau khi khôi phục, kiểm tra đăng nhập, đồng bộ và bảng tin trên web.

## Kiểm tra sau khi xoá tài khoản

Đẩy nhánh `ops/deletion-audit` (workflow "Kiểm tra sau khi xoá tài khoản"). Chỉ đọc D1 và R2, chỉ in số đếm: dòng mồ côi, yêu cầu xoá dang dở, ảnh gốc hoặc bản sao ảnh của tài khoản không còn, ảnh không có dòng `account_files` và ngược lại. Diễn tập ngày 14/12/2026 trên web production: sạch.
