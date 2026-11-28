# Mặc gì — phát triển tiếp từ giao diện v188

Phạm vi: Mặc gì. Giữ nguyên các mini app khác, onboarding, hình nền, điều hướng
ngoài mini app, dữ liệu tài khoản và quyền truy cập Site.

## Hướng thiết kế

- Giữ bìa chia đôi “Đồ quen. Gu mới.” cùng 8 ảnh flatlay gốc của v188.
- Tinh chỉnh tỷ lệ bìa, khoảng cách, chữ, nền giấy và thẻ bo tròn; đồng bộ font
  và các biến giao diện Sáng/Tối với ứng dụng.
- Đổi bộ ngay trên thẻ bìa; chọn gu bằng dải nút ngang.
- Thẻ lookbook có màu gợi ý, nút ghim và ảnh mở chi tiết. Giữ rail ngang và
  bố cục hai cột lệch nhịp thay vì lặp toàn bộ nội dung thành danh sách.
- Chọn dịp bằng sáu ô biểu tượng; chọn điều kiện trong dải nút thay vì select.
- Gợi ý lọc đúng dịp và gu đang chọn. Nếu chưa có bộ phù hợp, giải thích rõ
  và cho đổi gu; không tự chèn bộ không khớp để lấp chỗ trống.
- Các công cụ thành thẻ nhỏ; bổ sung thẻ “Mặc lại. Vẫn khác.” mở hướng dẫn.

## Thao tác

- Outfit và cẩm nang mở thành màn hình nội dung trong Mặc gì, không ép vào
  panel nhỏ. Trở về khôi phục vị trí cuộn, tiêu điểm và từ khóa tìm kiếm.
- Phòng phối dùng dải năm phần và các ô chọn món bằng hình. Giữ món ảnh hưởng
  đúng phần bị khóa khi đổi bộ; phần dưới tạm khóa khi dùng váy liền.
- Bộ trùng mẫu hiển thị đúng ảnh gốc. Bộ tùy chỉnh hiển thị minh họa từng món,
  không giả làm ảnh thử đồ hoặc suy ra ảnh cơ thể người dùng.
- Chỉ dùng đồ sẵn sàng: bộ chọn không đưa món đang giặt vào danh sách. Cảnh báo
  khi bản đang phối còn món chưa sẵn sàng; không tự đánh dấu sở hữu.
- Trang đầu có lối tiếp tục bộ đang phối. Lưu bộ vẫn giữ tên, ghi chú và ngày
  dự định mặc, không tự tạo lịch hay thông báo.
- Tủ đồ phân biệt món của bạn và món mẫu. Có thể thêm, sửa, chọn màu, trạng
  thái và ảnh tùy chọn; tối đa 16 món riêng. Thêm xong mở đúng nhóm vừa thêm.
- Không cho bỏ món còn dùng trong bộ đang phối hoặc bản đã lưu. Mất khả năng
  lưu vẫn giữ draft, có cảnh báo thoát và xuất bản sao như cơ chế trước.

## Tương thích và quyền riêng tư

Dùng cơ chế LifeWorkspace sẵn có. Giữ schema version 1 và các trường tùy chọn
để đọc được dữ liệu v188 cũng như món riêng đã thêm ở các bản sau. Không chuyển
ảnh hay dữ liệu lên tài khoản nếu chưa bật đồng bộ riêng cho Mặc gì.
Đổi chủ sở hữu xóa trạng thái giao diện cũ và các panel; không tái sử dụng bộ
đang phối của chủ trước. Quyền truy cập Site được giữ nguyên.

Điều kiện thời tiết trong trang do người dùng chọn; không giới thiệu là dữ
liệu dự báo trực tiếp. Nội dung vẫn là 8 outfit, 6 bảng màu và 20 cẩm nang
đang có, không tuyên bố xu hướng theo thời gian thực.

## Kiểm tra

Kiểm tra TypeScript; render 20 trường hợp màn hình Sáng/Tối, các trạng thái
có dữ liệu/chưa tải/xung đột, tên truy cập của nút và mô tả ảnh. Kiểm tra
callback của chọn dịp/điều kiện, chọn món, bộ lọc đồ sẵn sàng, khóa phần dưới
khi mặc váy, chi tiết outfit và 20 cẩm nang. Kiểm tra dữ liệu v188, đồ cá nhân,
lưu/khôi phục/xuất, consent và giới hạn dữ liệu bằng các bài kiểm tra sẵn có.

CSS có nhánh khung nhỏ dưới 325px, vùng chạm chính từ 44px, khoảng cuối trang
tránh dock, trạng thái focus và giảm chuyển động. Chưa kiểm tra bố cục trực
quan/thao tác bằng Safari hoặc iPhone thực tế: control-browser không có trong
môi trường Sites hiện tại. Render máy chủ không thay cho kiểm tra trình duyệt.

Kết quả: TypeScript đạt; 20 kiểm tra riêng Mặc gì đạt. Bộ render bao phủ 20
trường hợp màn hình và 392 nút có tên truy cập. Toàn bộ dự án 842/843 đạt;
kiểm tra Checklist `checklist-outcomes-ui` vẫn không tìm được câu
“Đã lưu 1 kết quả”, cùng lỗi đã ghi trong tài liệu v188 và v191. Không thay
đổi mã Checklist hoặc sửa kiểm tra ngoài phạm vi để che lỗi này.
