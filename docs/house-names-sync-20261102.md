# Đồng bộ tên mini app Nhà ở — 02/11/2026

## Phạm vi
- Dùng tên Nhà ở chung cho màn hình chính, Tìm kiếm/App Library, Việc, Đã lưu/Bộ sưu tập, Ví, Cò Vàng, lịch sử hoạt động và bản xuất dữ liệu.
- Cập nhật các nút chuyển trang, nhãn nguồn, nhãn trợ năng và cẩm nang liên quan.
- Tên cũ trong metadata đã lưu được hiển thị bằng tên mới, không ghi đè nội dung của người dùng. Giữ nguyên homecare, khóa dữ liệu, ID bản ghi và liên kết cũ.
- Giữ các câu nói thông thường về nhà, nhà mạng, nhà thuê, việc nhà và các nhóm chủ đề như Nhà cửa/Nhà & bếp.
- Tìm kiếm ưu tiên tên khớp theo từ để Nhà ở không bị đẩy khỏi danh sách đầu bởi các kết quả trùng chuỗi; vẫn nhận tên cũ Nhà dễ thở.

## Xác minh
- 294/294 kiểm tra liên quan đạt: task hub và giao diện, bộ sưu tập và nguồn gốc, thư viện Đã lưu và giao diện, trợ lý/định tuyến, kế hoạch/ngữ cảnh/hoạt động trong ngày, receipt, Nhà ở, workspace, ngoại tuyến và Ví.
- Bản ngoại tuyến được thực thi trong VM, hiển thị Nhà ở, xuất bản ghi home nguyên vẹn.
- Kiểm tra trực tiếp trong trình duyệt: truy vấn Nhà có Nhà ở ở đầu nhóm ứng dụng, mở đúng Nhà ở; nguồn công việc có Nhà ở; màn Đã lưu mở bình thường với bộ lọc hiện có (không tạo dữ liệu thử để lưu lên tài khoản).
- Ảnh kiểm tra: house-names-sync-20261102.jpg.
