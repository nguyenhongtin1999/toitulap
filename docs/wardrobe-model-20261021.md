# Tủ quần áo — Mặc gì

Thêm duy nhất một thẻ `ClothingWardrobeModel` sau `ClothingBoldHero` trong màn Khám phá của Mặc gì. Ngoài dòng import và dòng gắn component mới, `clothing-workspace.tsx` giữ nguyên. Không sửa các thành phần, CSS, luồng điều hướng hoặc schema dữ liệu hiện có. CSS mới chỉ tác động bên trong `.wardrobe-figure`.

Mô hình Three gồm thân tủ có bề dày, hậu gỗ, hai cửa quay quanh bản lề, hai ngăn kéo rỗng với mặt/đáy/vách di chuyển đồng bộ, khoang treo, ba kệ, giỏ đồ giặt, tay nắm và móc treo. Áo, sơ mi, lớp ngoài, váy, quần gấp, giày và túi theo màu món đã ghi. Vải có tessellation, nếp rủ, normal, weave map và sheen; gỗ có grain map riêng. Kéo ngang xoay, hai ngón zoom/pan, nút zoom và đặt lại. Đóng cửa chặn chọn đồ phía sau qua raycast vào mặt thật.

Tồn kho chỉ đọc từ `os.wardrobe` và catalog hiện tại, gồm đồ cá nhân; không sao chép vào localStorage hay thêm bảng dữ liệu. Chỉ món `ready` nằm trong tủ; `laundry` ở giỏ. Chưa có món đã ghi thì tủ mẫu được ghi nhãn rõ, không tự tạo quyền sở hữu. Danh sách chia nhóm ba món và đi hết mọi món; mô hình giữ số mesh trong mỗi khoang có giới hạn, luôn đưa món được chọn vào hình xem trước.

Thêm món gọi `openItem`, Tủ đồ gọi `navigate('capsule')`, phối món gọi `choosePiece` rồi mở Phối đồ; đổi trạng thái gọi `setWardrobe`. Tất cả các bước lưu, lỗi lưu, bản nháp, phân tách tài khoản vẫn theo code hiện có. Không suy đoán danh tính món đồ từ phiếu gửi giặt theo nhóm.

Khi ghi món mẫu, đưa món đi giặt hoặc cất lại, giữ món vừa thao tác làm lựa chọn hiện tại, chuyển tới đúng bộ lọc và nhóm chứa món đó. Cất áo lại mở khoang treo, cất phần dưới mở ngăn kéo. Nội dung tồn kho vẫn lấy từ dữ liệu Mặc gì do callback hiện có cập nhật; không lưu thêm một bản tồn kho riêng trong mô hình.

3D được tải khi thẻ vào vùng nhìn thấy. Render theo yêu cầu, dừng khi ẩn trang/ra ngoài viewport, giải phóng geometry/material/texture/listener khi unmount. Chuyển động tôn trọng cài đặt Dừng chuyển động và reduced motion. Khi thiếu WebGL2 hoặc mất context, SVG và các nút vẫn hoạt động, có thử lại 3D.

Kiểm tra: trạng thái nguồn, tủ mẫu, phân trang 120 món, lựa chọn được đưa vào preview, cửa/ngăn chuyển động, raycast che khuất, fit 360°, cleanup và React qua ranh giới GPU giả lập. Các kiểm tra Mặc gì hiện có cũng chạy để kiểm tra phần còn lại. Renderer CPU nhìn trực tiếp mesh với ánh sáng xấp xỉ. Browser QA kiểm tra SVG cùng thao tác trên giao diện sáng/tối; trình duyệt cloud không mở được WebGL2, chưa kiểm thử GPU trên iPhone thật.
