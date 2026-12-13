# Triển khai lên Cloudflare Workers bằng GitHub Actions

Nhánh `source` chứa toàn bộ mã nguồn. Mỗi lần có commit mới trên nhánh này, workflow `.github/workflows/deploy-cloudflare.yml` sẽ build và triển khai ứng dụng đầy đủ (đăng nhập Firebase, đồng bộ qua D1) lên Cloudflare Workers.

## Secrets cần có (Settings → Secrets and variables → Actions)

| Tên | Bắt buộc | Nội dung |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Có | Token tạo từ mẫu **Edit Cloudflare Workers**, thêm quyền **Account → D1 → Edit**. |
| `FIREBASE_WEB_CONFIG` | Có | Nguyên khối `firebaseConfig` của ứng dụng web trong Firebase console (Project settings → General → Your apps). |
| `CLOUDFLARE_ACCOUNT_ID` | Không | Chỉ cần khi token thấy nhiều tài khoản Cloudflare. |
| `ADMIN_GOOGLE_EMAIL` | Không | Email Google đã xác minh của tài khoản Admin duy nhất. |

Avatar và ảnh tải lên dùng R2. Khi R2 đã được bật trên tài khoản Cloudflare và token có thêm quyền **Account → Workers R2 Storage → Edit**, workflow tự tạo bucket `toi-tu-lap-uploads` và gắn vào Worker (đổi tên bằng biến `R2_BUCKET` ở tab Variables). Chưa có R2 thì ứng dụng vẫn được triển khai, chỉ báo "Kho ảnh chưa sẵn sàng" ở phần ảnh.

## Việc workflow làm

1. `npm ci` cho dự án và `mobile/`, rồi `npm run build`.
2. `scripts/cloudflare/deploy.mjs`: tạo D1 `toi-tu-lap-db` nếu chưa có, áp dụng các migration trong `drizzle/` (wrangler ghi nhớ migration đã chạy), gắn D1 và cấu hình Firebase vào Worker, rồi `wrangler deploy`.
3. Địa chỉ `https://toi-tu-lap.<tên-miền-con>.workers.dev` hiện trong phần tóm tắt của lần chạy.

Sau lần triển khai đầu, thêm tên miền `toi-tu-lap.<tên-miền-con>.workers.dev` vào Firebase → Authentication → Settings → Authorized domains.

Trang quản trị nội dung (`/quan-tri/noi-dung`) dựa vào đăng nhập của ChatGPT Sites nên không hoạt động trên Cloudflare; để trống `TTL_CONTENT_EDITOR_EMAIL` để nó luôn bị khóa.
