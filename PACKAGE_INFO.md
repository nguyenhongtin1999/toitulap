# Gói mã nguồn Tôi Tự Lập OS v28

Giao diện tài khoản được thiết kế lại, thay ChatGPT bằng tích hợp Firebase cho Google, email/mật khẩu và OTP điện thoại. Có xác minh email, quên mật khẩu, đăng xuất, chế độ khách, hồ sơ riêng, D1 và avatar R2.

Gói gồm toàn bộ mã nguồn, tài nguyên, phông chữ kèm giấy phép, cấu hình mẫu, schema, hai migration, kiểm thử và khóa thư viện. Xem README.md để build bằng Node.js 24+ và FIREBASE_SETUP.md để kích hoạt xác thực thật. Chưa cấu hình Firebase thì chỉ dùng chế độ xem thử; không có tài khoản hoặc OTP mẫu trong mã chạy thật.

ZIP không chứa mật khẩu, dữ liệu riêng của người dùng, node_modules hay đầu ra build. Dữ liệu của bản chạy được lưu riêng trong D1/R2, không đóng gói cùng mã nguồn.
