# Giặt đồ — minh họa và gợi ý nhanh, 01/11/2026

## Kết quả

Thay toàn bộ minh họa nét vẽ ở các thẻ Nhãn & ủi đồ, tiêu đề và bốn bài trong Sổ tay tủ đồ bằng hệ minh họa 3D pastel cùng phong cách với các công cụ Giặt đồ. Dùng cùng hình tương ứng khi mở nội dung bài. Tái sử dụng care-v3.webp và label-v2.webp cho đúng chủ đề.

Gợi ý nhanh theo 4 nhóm đồ luôn hiện nội dung, không có accordion. Giữ bố cục bốn nút ở lưới hai cột, hướng dẫn ba bước phía dưới và hai thẻ lưu ý. Đồng bộ viền sáng, nền pastel, đổ bóng nhẹ, cỡ chữ, màu sáng/tối; nhóm đang chọn có viền và dấu kiểm rõ ràng. Không đổi nội dung chăm đồ và không thay bìa.

## Kiểm tra

- 9 kiểm thử đạt: Laundry UI, quick entry, Wardrobe care, upgrade và return UI. Bộ kiểm thử hiện có xác nhận cả bốn lựa chọn và phần gợi ý không còn nằm trong thẻ thu gọn.
- Build production đạt: kiểm nội dung, TypeScript, Vinext, Worker artifact.
- Trình duyệt: khung mobile 430 px, sáng/tối; không tràn ngang trong các mục chỉnh sửa. Đổi sang Đồ mỏng cập nhật đúng ba hướng dẫn. Mở bài Thiết bị ủi bạn đang dùng hiển thị minh họa tương ứng trong panel 170 px cao. Bốn hình trong thư viện tải thành công.
- Ảnh mới định dạng WebP 720 × 720, alpha (0–255), tổng 139.504 byte; có kích thước khai báo, lazy loading ở trang chính và tải lại từ cache khi dùng chung.
- Chưa kiểm thử trên điện thoại vật lý.

## Minh họa mới

Tạo bằng image_gen tích hợp, nền trong suốt. Tối ưu định dạng và kích thước bằng ImageMagick, giữ alpha. Các đường dẫn cuối cùng:

- /workspace/scratch/a981cac88b79/laundry-compact-cover/public/laundry-art/iron-kit-v5.webp
- /workspace/scratch/a981cac88b79/laundry-compact-cover/public/laundry-art/notebook-v5.webp
- /workspace/scratch/a981cac88b79/laundry-compact-cover/public/laundry-art/shirt-detail-v5.webp

## Bộ prompt đã sử dụng

Mỗi prompt gồm nguyên văn phần chung và phần chủ thể tương ứng bên dưới. `transparent_background: true`.

### Phần chung

Use case: stylized-concept. Asset type: small mobile app illustration for Vietnamese app Tôi Tự Lập laundry page. Create one polished, tactile 3D pastel still-life isolated as a transparent cutout. Style: soft rounded premium 3D, realistic fabric weave and seams with smooth matte clay/plastic props, gentle studio lighting from upper left, subtle ambient contact shadows only. Warm peach, lavender, cobalt blue, butter yellow and warm cream palette. Front three-quarter view, centered, compact composition occupying 84% of a square canvas with breathing room, readable at 80 px. No text, letters, numbers, logos, watermark, UI, platform, pedestal, frame or background. Not a line drawing, not flat vector. Genuine transparent alpha background. 

### iron-kit

Subject: a beautiful modern lilac and warm-cream steam iron standing safely upright beside one neatly folded peach cotton cloth with a small blank cream care tag and a cobalt loop. Iron soleplate tilted toward viewer, handle anatomically correct and clearly visible. Single clean simple arrangement, no steam plume, no loose cable, no burning, no check marks.

### notebook

Subject: a small open lavender-bound cloth-care notebook angled slightly, warm cream blank pages with a satin butter-yellow bookmark ribbon, one small cobalt pencil resting neatly diagonally across the right page and a folded peach fabric corner tucked behind the notebook. Minimal few objects, make the notebook the clear focal point. Pages entirely blank, no simulated writing or pictograms.

### shirt-detail

Subject: one peach long-sleeved cotton button-up shirt on a cobalt blue hanger, artfully folded at the lower edge with the collar, one cuff, shoulder seam, front placket, two small cream buttons and a neatly sewn chest pocket clearly visible. A small cream fabric-care tag hangs on a lavender loop alongside the collar. One shirt only, no human body, no hands, no text, no floating diagram arrows or magnifier.

## Ảnh kiểm tra

- laundry-care-art-1793543424423.jpg
- laundry-tips-dark-1793543373078.jpg
