# Ở ghép — thiết kế GenZ, 15/10/2026

Nâng cấp trang Ở ghép từ phiên bản v237, đồng bộ phong cách pastel, giấy màu và minh hoạ của các trang Mặc gì, Ví, Tâm trạng, Giặt đồ, Ghi nhanh và Đi lại.

## Thay đổi

- Bìa màu đào với tiêu đề “Ở cùng. Dễ thở hơn.”, góc nhà chung 3D và nhãn vàng “Chung nhà, riêng chất”.
- Bản ghi riêng đặt ngay trong bìa: số chủ đề và bốn đoạn chỉ báo lấy từ lựa chọn đã lưu. Chỉ đếm ID của bốn chủ đề hiện có, tránh ID lạ hoặc trùng làm số đếm vượt quá bốn. Nhãn vẫn nói rõ chưa có xác nhận từ tài khoản người ở cùng.
- Bốn thẻ chủ đề Giờ yên lặng, Bếp chung, Tiền chung và Khách ghé có minh hoạ SVG riêng. Giữ nguyên lời gợi ý hiện tại; người dùng có thể mở mẫu trong Soạn lời để sửa. Mỗi thẻ có nút Ghi nhận/Đã ghi nhận với aria-pressed và nút Soạn lời riêng, vùng chạm tối thiểu 46px.
- Hai lối mở công cụ: Chia hoá đơn đi tới Ví / bill; Việc nhà đi tới Nhà / chores bằng houseView. Chỉ điều hướng theo thao tác, không tạo hoá đơn hay công việc.
- Thẻ quyền riêng tư và phiếu tải bản ghi dùng nền giấy, viền cắt và chữ lớn hơn. Bản tải là tệp văn bản riêng theo các mục đã đánh dấu, với nội dung và tên tệp xuất giữ nguyên.
- Có giao diện sáng/tối, focus bàn phím, giảm chuyển động theo hệ điều hành và cài đặt hiện tại của ứng dụng. Khoảng lề nhỏ dùng biến gutter chung, thẻ và nút điều chỉnh khi vùng nội dung tối đa 305px.

## Luồng và dữ liệu

Trang trình bày được tách thành component không có state/effect riêng. Đối chiếu với commit v237: toàn bộ app/page.tsx ngoài import và nhánh render Ở ghép giữ nguyên, bao gồm mặc định quiet, hydration, khóa ttl-os-roommate-agreements, lưu trữ, toggleRoommateAgreement, bốn mẫu draftRoommateMessage và handoff của Soạn lời. Biểu thức xuất checklistText giữ nguyên.

Không đổi dữ liệu tài khoản, đồng bộ hoặc nội dung các trang khác. Không thêm yêu cầu mạng hay gửi tin nhắn. Danh sách ghi nhận vẫn thuộc tài khoản/khách hiện tại theo cơ chế lưu trữ có sẵn.

## Kiểm tra

- TypeScript và 50 bài kiểm tra hiện có về điều hướng, trở về checklist, handoff bản soạn, dữ liệu và bản xuất đã qua.
- 42 trạng thái render ngữ nghĩa: 19 bộ lựa chọn ở hai giao diện (gồm đủ 16 tổ hợp, ID trùng/lạ), cùng bốn minh hoạ. Kiểm tra 22 callback trực tiếp ở hai trạng thái lựa chọn; không có button lồng button và render không tự điều hướng hay ghi dữ liệu.
- Bản xuất văn bản khớp các lựa chọn ở cả 19 bộ dữ liệu. Đã đối chiếu nguyên văn root ngoài import/nhánh render và biểu thức xuất; các đích bill và chores đã kiểm tra.
- 82 cặp màu chữ/nền, bao gồm nền màu có alpha, đạt tối thiểu 5,70:1. CSS giới hạn theo class Ở ghép, hai cơ chế giảm chuyển động, không có chuyển động lặp vô hạn.
- Full build và kiểm tra gói triển khai được thực hiện trước khi lưu phiên bản.
- Phiên này không có công cụ trình duyệt được hỗ trợ: chưa kiểm tra hiển thị, bàn phím hoặc cử chỉ trực tiếp trên Safari/iPhone. Kiểm tra render ngữ nghĩa không thay thế kiểm tra bố cục trên trình duyệt thật.

## Minh hoạ

Tạo góc nhà bằng imagegen tích hợp, nền trong suốt. Tham chiếu Ghi nhanh dùng để giữ phong cách và bảng màu. Các hình chủ đề là SVG trong mã, mang tính trang trí, không thể hiện xác nhận của người ở cùng.

- Tệp: /workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/roommate-art/shared-corner-v1.png
- 1254 × 1254 px, RGBA, alpha 0–255, 1.526.047 byte.
- Tham chiếu: public/notes-art/quick-thought-v1.png.
- Prompt cuối:

```text
Create one premium playful 3D clay-render illustration for a Vietnamese Gen Z life app, a cozy shared-apartment corner representing two roommates. Use the attached image ONLY as style and palette reference: tactile matte clay, softly beveled forms, clean white die-cut rim, cobalt blue, butter yellow, warm cream and lilac, studio soft shadow, high-end app editorial illustration. New subject entirely: a compact isometric open room corner with a cream arched window, two distinct comfortable rounded seats (one cobalt blue, one lilac) facing a small butter-yellow shared coffee table. Include a tiny leaf-green houseplant and one plain cream mug. Two seats clearly legible; no people. Everything forms one unified compact sculptural sticker, asymmetrically balanced, generous transparent padding around the entire outline, clean simple silhouettes readable at 150 px. View slightly from above at a three-quarter isometric angle. Premium realistic miniature material and soft ambient occlusion, not flat vector. Restrained warm cozy tones, charming but professional. No text, letters, numbers, brands, UI, checkmarks or badges. Transparent background, retain small soft local contact shadow inside sticker footprint, no square backdrop. Square composition.
```

