# Rà soát mạng, SDK và quyền của bản Android — 13/12/2026

Phạm vi: bản Android chế độ khách hiện tại (Capacitor 8.6.0). Rà mã nguồn và quét tên miền trong gói đã build (`mobile` → `vite build`). Chưa đo lưu lượng thật trên thiết bị, nên mục `nativeNetworkAndSdkAudit` trong `release/readiness.json` vẫn để chưa đạt cho đến khi bản native cuối (đã nối đăng nhập/API) được đo lại.

## Kết quả

| Hạng mục | Kết quả |
| --- | --- |
| Quyền Android | Chỉ `INTERNET`. Không vị trí, camera, micro, danh bạ, bộ nhớ rộng |
| Cấu hình WebView | `cleartext:false`, `allowMixedContent:false`, `webContentsDebuggingEnabled:false`, `CapacitorHttp` tắt, không `server.url` |
| Plugin native | `@capacitor/app` (nút Back), `filesystem` (ghi vào thư mục riêng của app), `share` (người dùng tự chọn nơi gửi) |
| SDK quảng cáo/phân tích/theo dõi | Không có |
| Script bên thứ ba chạy trong app | Không có. Đã xoá `explore-video-player.tsx` (không dùng, từng tải `youtube.com/iframe_api` vào app) |
| Firebase Auth (JS) | Có trong gói nhưng không khởi tạo ở bản khách (`auth-config` trả `ready:false`), không gửi yêu cầu |
| Gọi mạng từ thiết bị | `api.open-meteo.com` với toạ độ cố định của 6 thành phố, không GPS. Nội dung biên tập: GET tới origin cấu hình, không cookie/khoá |
| Khung nhúng | `youtube-nocookie.com` và `open.spotify.com/embed`, chỉ tải khi người dùng mở video/podcast |
| Liên kết ngoài | Nguồn tham khảo mở bằng trình duyệt hệ thống khi bấm (không tính là thu thập) |
| API máy chủ | Bị chặn ở bản khách (503). Tài khoản, cộng đồng, giá xăng, AI chưa nối trên native |

## Đã sửa

- Trang Quyền riêng tư: thêm Open-Meteo, YouTube, Spotify vào mục dịch vụ ngoài và nguồn chính sách; thêm mục dữ liệu Báo cáo, chặn & Điều khoản cộng đồng.
- `release/data-inventory.json`: thêm nhà cung cấp trình phát nhúng, bảng kiểm duyệt; bỏ hai mục đã xác minh (chủ thể vận hành, URL công khai).
- Test `tests/native-network-audit.test.mjs` chặn việc thêm script bên thứ ba, SDK quảng cáo/phân tích, quyền Android mới hoặc dịch vụ ngoài chưa khai báo.

## Cần làm trước khi nộp

1. Khi nối đăng nhập/API cho native: đo lưu lượng trên thiết bị thật và cập nhật mục này.
2. iOS: Apple 4.8 yêu cầu thêm một cách đăng nhập bảo vệ riêng tư (như Sign in with Apple) nếu app có đăng nhập Google. Cần thêm tệp kê khai quyền riêng tư (PrivacyInfo.xcprivacy) khi tạo dự án iOS.
3. Open-Meteo bản miễn phí chỉ cho mục đích phi thương mại; nếu app có gói trả phí hoặc quảng cáo cần chuyển sang gói trả phí hoặc nguồn khác.
4. Gỡ thanh "Bản thử Android" (Đồng bộ/Giữ bản sao) và đổi mã ứng dụng `vn.toitulap.prototype` trước bản phát hành.
