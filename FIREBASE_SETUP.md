# Kích hoạt Google, email và số điện thoại

Bản v28 đã có giao diện và tích hợp Firebase Authentication. Nếu chưa có cấu hình, ứng dụng vẫn chạy ở chế độ xem thử và khóa các nút gửi thông tin đăng nhập. Chưa có email hay SMS nào được gửi từ bản chưa cấu hình.

## 1. Tạo hoặc chọn dự án Firebase

Mở https://console.firebase.google.com/, chọn dự án của bạn, rồi thêm ứng dụng **Web** trong **Project settings → General → Your apps**. Sao chép bốn giá trị trong `firebaseConfig`:

| Giá trị Firebase | Biến môi trường của ứng dụng |
| --- | --- |
| `apiKey` | `FIREBASE_API_KEY` |
| `authDomain` | `FIREBASE_AUTH_DOMAIN` |
| `projectId` | `FIREBASE_PROJECT_ID` |
| `appId` | `FIREBASE_APP_ID` |

Quyền Admin thử nghiệm được cấp riêng bằng biến `ADMIN_GOOGLE_EMAIL` trên Sites, là email Google đã xác minh của chủ sở hữu. Không đưa giá trị này vào mã nguồn hay hồ sơ người dùng. Chỉ phiên Firebase đăng nhập bằng **Google** với đúng email cấu hình mới nhận vai trò Admin; email/mật khẩu và số điện thoại không tự nhận quyền dù cùng địa chỉ. Để thu hồi quyền, xóa biến môi trường rồi triển khai lại. Vai trò được kiểm tra tại server ở mỗi phiên, không được lấy từ dữ liệu do trình duyệt gửi lên.

Admin dùng được các tính năng hiện đã triển khai, kể cả lưu khung Avatar Plus/Pro đang ở trạng thái xem trước cho người dùng thường. Đây không phải gói thuê bao thương mại và không mở quyền xem dữ liệu tài khoản khác hoặc quản lý người dùng. Trên bản v78, chủ sở hữu đăng nhập Google và hoàn tất tên hiển thị lần đầu để tạo tài khoản ứng dụng; đăng nhập Firebase Console không tự tạo tài khoản trong ứng dụng.

Đây là cấu hình ứng dụng web, không phải mật khẩu hay khóa service account. Không cần gửi mật khẩu Google, mã OTP hoặc tệp khóa quản trị. Không thay đổi projectId sau khi đã có người dùng: tài khoản và dữ liệu gắn với dự án Firebase đó.

## 2. Bật các phương thức xác thực

Trong **Authentication → Sign-in method**, bật **Google**, **Email/Password** và **Phone**. Chọn email hỗ trợ cho Google. Đặt chính sách mật khẩu tối thiểu 12 ký tự trong Firebase để thực thi cả khi người dùng gọi trực tiếp dịch vụ. Bật chống dò email (email enumeration protection).

Trong **Settings → Authorized domains**, thêm:

`toi-tu-lap-v78.hongtinh.chatgpt.site`

Bản đang chạy dùng dự án Firebase `toi-tu-lap` và ứng dụng web `Toi Tu Lap Web`. Khi triển khai sang một địa chỉ khác, thêm chính tên miền mới vào danh sách được phép trước khi thử đăng nhập Google hoặc điện thoại. Các tên miền của bản cũ có thể được giữ nếu bản đó vẫn được sử dụng.

Giữ authDomain do Firebase cấp; không tự đổi nó thành tên miền ứng dụng. Google sử dụng cửa sổ xác thực của Firebase. Nếu cửa sổ bị chặn, cần cho phép pop-up hoặc mở bằng trình duyệt thông thường.

Đối với SMS, cấu hình **SMS region policy** cho Việt Nam và các nước cần hỗ trợ. Firebase yêu cầu cấu hình thanh toán/hạn mức phù hợp để gửi SMS thật; kiểm tra chi phí trên trang Firebase trước khi bật. Ứng dụng dùng reCAPTCHA thật và không có mã OTP mặc định. Có thể dùng số thử nghiệm được cấu hình trong Firebase để kiểm thử trước khi mở SMS thật.

Trong **Templates**, đặt tên người gửi và nội dung email xác minh/khôi phục là Tôi Tự Lập. Giữ trình xử lý liên kết do Firebase cung cấp. Liên kết sau xác minh/quên mật khẩu quay lại `/tai-khoan`.

## 3. Nạp cấu hình

Trên Sites, lưu bốn biến ở phần môi trường chạy, rồi triển khai lại. Không đặt khóa vào `.openai/hosting.json`. Sau khi kết nối, mở lại ứng dụng hoặc bấm **Thử lại** trên màn hình tài khoản.

Khi phát triển trên máy: sao chép `.env.example` thành `.dev.vars`, điền các giá trị và khởi động lại Vite. Không đưa `.dev.vars` vào Git/ZIP. Chỉ kiểm thử xác thực trên tên miền đã được cho phép; luồng SMS có hạn chế đối với localhost.

Server gọi Identity Toolkit `accounts:lookup` bằng API key để xác thực token. Nếu key đang bị giới hạn HTTP referrer cho trình duyệt, lời gọi từ server sẽ bị từ chối; cấu hình key phù hợp cho cả luồng này và giới hạn API sử dụng tới Firebase Authentication/Identity Toolkit, Secure Token. API key không thay thế kiểm tra danh tính.

## 4. Phân biệt quyền truy cập website và tài khoản ứng dụng

Đăng nhập bên trong ứng dụng đã chuyển sang Firebase. Quyền truy cập đường dẫn Sites là một lớp riêng: bản đang giữ chế độ riêng tư của chủ sở hữu. Muốn người dùng bên ngoài vào bằng Google/email/số điện thoại mà không gặp cửa vào của Work, chủ sở hữu phải cho phép công khai website. Việc đó không công khai dữ liệu cá nhân; API vẫn kiểm tra từng tài khoản Firebase.

Không tự gộp tài khoản cũ bằng email. Các bản ghi cũ được giữ nguyên trong D1. Việc chuyển dữ liệu từ tài khoản cũ cần bước chứng minh quyền sở hữu riêng; v28 chưa cung cấp công cụ chuyển tài khoản cũ hay liên kết thêm phương thức đăng nhập trong giao diện.

## 5. Kiểm tra sau khi kích hoạt

- Google: đăng nhập, hoàn tất tên hiển thị và vào hồ sơ; đăng xuất rồi đăng nhập lại.
- Email: tạo tài khoản, gửi email xác minh, mở liên kết, bấm **Tôi đã xác minh**, hoàn tất hồ sơ; thử quên mật khẩu.
- Điện thoại: đồng ý nhận SMS, hoàn tất reCAPTCHA, nhập mã 6 số; thử mã sai và gửi lại.
- Thay avatar, ghi chú/checklist, đợi **Đã đồng bộ**, mở cùng tài khoản trên thiết bị khác.
- Dùng tài khoản thứ hai để xác nhận không thấy dữ liệu tài khoản thứ nhất. Kiểm tra lại cả luồng xem thử.

Kiểm thử tự động dùng phản hồi Firebase giả lập trong môi trường kiểm thử cô lập. Chúng không thay thế việc kiểm tra Google, email và SMS với cấu hình Firebase thật.

Tài liệu gốc:
- https://firebase.google.com/docs/auth/web/google-signin
- https://firebase.google.com/docs/auth/web/password-auth
- https://firebase.google.com/docs/auth/web/phone-auth
- https://firebase.google.com/docs/auth/web/manage-users
- https://firebase.google.com/docs/reference/rest/auth
