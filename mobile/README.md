# Tôi Tự Lập — app Android (Capacitor)

Đã dựng từ giao diện hiện tại, giữ Sức khoẻ/Tâm trạng theo v517 và các cập nhật riêng tư mới. Đây là **bản thử chế độ khách**, không phải AAB/IPA đã ký hoặc bản đủ điều kiện nộp kho.

## Đã làm và đã kiểm tra

- Tạo dự án Capacitor 8.6.0 cho Android, mã ứng dụng chính thức `toitulap.app` (không đổi được sau khi đăng lên cửa hàng).
- Build React/Vite thành tài sản cục bộ trong `mobile/dist`; đồng bộ vào Android. Không có `server.url` trỏ tới website đang chạy.
- Đóng gói lại minh hoạ, font và nội dung có sẵn; dùng lại công cụ/logic hiện tại.
- Chế độ khách rõ ràng; các API tài khoản, cộng đồng và phân tích trực tuyến không được nối trong prototype. Không sao chép cookie hoặc khoá máy chủ sản xuất vào app.
- Cầu nối nút Back Android; xuất bản sao dữ liệu khách vào thư mục riêng của app, rồi mở bảng chia sẻ do người dùng chọn.
- AndroidManifest chỉ có INTERNET. Không thêm quyền danh bạ, vị trí, micro, ảnh toàn bộ máy hoặc quyền đọc bộ nhớ rộng.
- Kiểm tra `npm run verify` đã đạt. Phần giao diện đã build; đồng bộ Capacitor đã đạt. Chưa chạy plugin trên thiết bị thật.

## Mở bằng Android Studio trên máy của bạn

1. Cài Android Studio phiên bản tương thích Capacitor 8 (tối thiểu 2025.2.1), SDK Platform 36, Build Tools và dùng JDK đi kèm phù hợp (21 trở lên).
2. Tại thư mục gốc dự án: `npm ci`. Tại `mobile`: `npm ci`.
3. Trong `mobile`, chạy `npm run build`, `npm run sync`, rồi `npm run android`.
4. Trong Android Studio, chờ Gradle sync; chọn điện thoại Android đã bật USB debugging, rồi Run. Máy sẽ yêu cầu bạn cho phép kết nối USB.
5. Kiểm tra mở lại sau khi đóng tiến trình, dữ liệu khách, đổi sáng/tối, âm thanh, mô hình, bàn phím và Back. Dùng dữ liệu thử trước.

Có thể kiểm tra môi trường bằng `npm run android:check`. Khi đủ SDK/JDK, trên Linux/macOS chạy `npm run android:debug`; trên Windows có thể build trực tiếp trong Android Studio hoặc dùng `gradlew.bat assembleDebug` tại `mobile/android` sau build/sync.

## Nội dung qua máy chủ

Build bằng VITE_TTL_CONTENT_ORIGIN=https://ttl-noi-dung-ban-cai.hongtinh.chatgpt.site npm run build rồi npm run sync.

- Giữ nguyên thẻ Máy không vắt qua API v1.
- Trình đọc v2 hỗ trợ cẩm nang Khám phá, Nhà ở, Mặc gì, Ăn uống và thẻ ứng dụng, thẻ gợi ý đã xuất bản rồi chọn gửi.
- Khi mất mạng vẫn dùng bản hợp lệ gần nhất. Sau khi đồng bộ, áp dụng bản mới và lệnh thu hồi; không hồi sinh bản cũ. Bản xuất ngoại tuyến được tải riêng không tự bị xoá.
- Không kèm cookie, khoá ghi hoặc danh tính máy chủ. Chỉ cho GET các endpoint đọc và ảnh trên origin cấu hình.
- Bản APK cũ cần build và cài lại để dùng trình đọc v2.

## Giới hạn cần hoàn thiện trước production

- Môi trường tạo dự án chỉ có JDK 17 và không có Android SDK 36; chưa tạo được APK/AAB ở đây.
- Chưa có đăng nhập Google/Apple native, API origin/cross-origin và cơ chế token native. Chưa thay đổi chính sách cùng nguồn của máy chủ web.
- Dữ liệu công cụ/nhạc vẫn dùng localStorage/IndexedDB của WebView; chưa hoàn tất di chuyển sang kho native bền vững, mã hoá, phục hồi hoặc lưu nhạc nền.
- Tệp tải xuống từ web (thẻ `<a download>` với blob/data) được ghi vào thư mục riêng của app rồi mở bảng chia sẻ của hệ thống. Cần thử từng nút tải trên máy thật.
- Chưa có kiểm thử thiết bị thật, app icon/splash production, ký phát hành hoặc đăng ký package chính thức.
- iOS chưa được tạo/biên dịch; cần môi trường macOS/Xcode và thiết bị kiểm thử.
- Tài khoản kho, pháp nhân phù hợp phạm vi sức khoẻ, chính sách hoàn chỉnh, khai báo dữ liệu, UGC và nghiệm thu vẫn là điều kiện mở.

`npm run android:release` phải qua kiểm tra `release/readiness.json`; Gradle của prototype cũng chặn bundleRelease/assembleRelease. Cần một cấu hình production riêng sau khi các điều kiện được xác minh, không sửa trạng thái thành đạt khi chưa có bằng chứng.

Nguồn chính thức: https://capacitorjs.com/docs/getting-started/environment-setup và https://capacitorjs.com/docs/config .

## Đăng nhập trong app (email, số điện thoại, Google)

App gọi máy chủ bằng token Firebase trong header `Authorization`, không dùng cookie. Máy chủ chỉ nhận gọi chéo nguồn từ `https://localhost` (Android) và `capacitor://localhost` (iOS).

1. Build với địa chỉ máy chủ: `VITE_TTL_API_ORIGIN=https://toi-tu-lap.nguyenhongtin1999.workers.dev npm run build`, rồi `npm run sync`. Không có biến này thì app chạy chế độ khách như trước.
2. Email và số điện thoại dùng ngay. Kiểm tra trong Firebase Console › Authentication › Settings › Authorized domains có `localhost` (mặc định có sẵn) để mã SMS chạy trong app.
3. Google (Credential Manager):
   - Cài plugin trong thư mục `mobile`: `npm install @capgo/capacitor-social-login@^8` rồi `npx cap sync android`.
   - Google Cloud Console (cùng dự án Firebase) › Credentials › tạo OAuth client loại **Android**: package `toitulap.app`, SHA-1 của khoá debug (`./gradlew signingReport`) và sau này của khoá Play App Signing.
   - Lấy **Web client ID** (OAuth client loại Web, Firebase tự tạo) và build thêm `VITE_TTL_GOOGLE_WEB_CLIENT_ID=<web client id>`. Đây là mã công khai nhưng không lưu trong repo.
   - Không có plugin hoặc biến này thì nút Google tự ẩn; email/số điện thoại vẫn dùng được.
4. Thử trên máy thật: đăng nhập, đăng xuất, tắt mở lại app (phiên giữ trong IndexedDB), đăng bài có ảnh, xem ảnh đại diện. Lỗi `[28444] Developer console is not set up correctly` thường do sai package, SHA-1 hoặc Web client ID.

## Bản phát hành (AAB cho Google Play)

Cách nhanh trên Windows: đóng gói bằng `python3 scripts/package-studio-pilot.py --output <zip> --origin https://toi-tu-lap.nguyenhongtin1999.workers.dev --version-code <YYMMDDHH>` (sau khi build với `VITE_TTL_API_ORIGIN`/`VITE_TTL_CONTENT_ORIGIN` và `npm run sync`), rồi trên máy Windows chạy `TAO_BAN_KY_THU.cmd`: tạo khoá ký một lần ở `%USERPROFILE%\ToiTuLap-khoa-ky` (TAO_KHOA_KY.ps1) và build bản ký thử kín đã kiểm tra chữ ký.


1. Tạo khoá upload một lần và cất an toàn (mất khoá là không cập nhật được app nếu chưa bật Play App Signing):
   `keytool -genkeypair -v -keystore toi-tu-lap-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`
2. Tạo `mobile/android/keystore.properties` (đã nằm trong .gitignore, không đưa lên repo):
   ```
   storeFile=/đường/dẫn/toi-tu-lap-upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```
3. Build: trong `mobile`, chạy `npm run build && npm run sync`, rồi trong `mobile/android`: `./gradlew bundleRelease -PttlVersionCode=1 -PttlVersionName=1.0.0`. Mỗi lần tải lên Play tăng `ttlVersionCode`.
4. Gradle từ chối build bản phát hành khi `release/readiness.json` còn mục chưa đạt hoặc thiếu khoá ký.
   - `-PttlTrack=testing`: bản cho thử nội bộ/thử kín trên Google Play, chỉ cần các mục phải xong trước khi giao app cho người thử (`TESTING_GATES` trong `app/build.gradle`). Các mục còn lại (tài khoản cửa hàng, khai báo dữ liệu, thử thiết bị thật, kiểm tra mạng native) làm trên chính bản thử này.
   - Lên Production: build lại không có `ttlTrack` (mặc định production, mọi mục phải đạt). Không "promote" bản thử.
   - Tài khoản Google Play cá nhân mới phải chạy thử kín với ít nhất 12 người thử, liên tục 14 ngày, trước khi xin quyền Production.
   - `-PttlKeystoreProperties=<đường dẫn>`: đọc khoá ký ở ngoài dự án.
5. Ảnh cho trang cửa hàng: `release/store-assets/play-icon-512.png` và `release/store-assets/play-feature-1024x500.png`.
