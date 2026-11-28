# Đi lại — thiết kế GenZ, 15/10/2026

Nâng cấp mini-app Đi lại từ bản v236, đồng bộ phong cách của Mặc gì, Ví, Tâm trạng, Soạn đồ, Giặt đồ và Ghi nhanh. Phạm vi là giao diện, minh hoạ và nhãn trình bày.

## Thay đổi

- Bìa nền xanh lá pastel, xe tay ga 3D, sticker vé màu vàng và tiêu đề “Ra ngoài. Nhẹ đầu.”. Hai lối vào trực tiếp: Tính chuyến đi và Chuẩn bị trước khi đi.
- Hai thẻ ưu tiên dẫn tới Sửa xe và Sự cố. Chỉ mở công cụ, không tự gọi điện hay gửi yêu cầu.
- Tám thẻ tiện ích có minh hoạ vector riêng: Giá xăng, Chuyến đi, Sửa xe, Sự cố, Xe của tôi, Công cộng, Trước khi đi và Cẩm nang. Các minh hoạ cũng xuất hiện ở tiêu đề, tìm kiếm và danh sách tiện ích gần đây.
- Thẻ nhìn nhanh vẫn có ba trạng thái Giá tham khảo / Chuyến đi / Chăm xe. Thay chấm nhỏ bằng nút có tên và giữ nút chuyển lần lượt. Giá hiển thị rõ kỳ 01/10/2026; giá E10 lấy từ bản tham khảo có sẵn thay cho số lặp trong JSX. Ngày hiệu lực, nhãn không cập nhật trực tiếp và cảnh báo giá cũ tiếp tục hiện theo logic hiện tại. Không cập nhật giá hoặc giả lập kết nối trực tiếp trong đợt thiết kế này.
- Các biểu mẫu, bảng kết quả, hạng mục báo giá, mốc chăm xe, checklist, hướng dẫn, phần tìm kiếm và bảng thông tin dùng giấy màu, viền cắt, chữ và nút đồng bộ. Giá trị trống tiếp tục là chưa tính, không tự coi là 0.
- Bìa sửa xe đổi sang minh hoạ cờ lê/bánh xe, thẻ công cộng dùng minh hoạ xe buýt và hình vé. Không thay nội dung xử lý sự cố hay đưa thêm hướng dẫn kỹ thuật.
- Dock và ba nút nổi vẫn dùng điều hướng hiện tại, với trạng thái đang chọn màu vàng. Giữ header và khung ứng dụng chung. Có sáng/tối, focus bàn phím và hai cơ chế giảm chuyển động. Nhóm hai ô nhập chuyển một cột khi vùng nội dung tối đa 305px; khoảng lề nhỏ điều chỉnh qua biến gutter chung.

## Luồng và dữ liệu

Đối chiếu nguyên văn với v236: toàn bộ state, phép tính, handler, effect, bản xuất văn bản và cảnh báo rời trang giữ bản tạm không đổi; các màn tính chuyến đi, giá nhiên liệu, sự cố, chăm xe, checklist và phần xuất/gọi giữ luồng cũ. Thư viện `transport-os.mjs`, nội dung `transport-catalog.ts` và root `app/page.tsx` không đổi.

Không thêm lưu trữ, đồng bộ, GPS, đặt xe, đặt sửa chữa, cuộc gọi tự động hoặc yêu cầu mạng. Các phiếu vẫn là bản tạm trong lượt mở và có cảnh báo/xuất bản sao hiện tại. Liên kết Lịch, Ví, Giấy tờ và Soạn đồ được giữ nguyên.

## Kiểm tra

- TypeScript và 35 bài kiểm tra hiện có về số tiền, nhiên liệu/điện/vé, báo giá, mốc chăm xe, tìm kiếm, điều hướng và dữ liệu thiếu/giới hạn đã qua.
- 28 trạng thái SSR: chín màn hình, fallback màn không hợp lệ ở hai giao diện và tám minh hoạ; 13 callback mở công cụ/hướng dẫn đúng đích. Render không tự điều hướng hoặc ghi dữ liệu. Không có button lồng button.
- 64 cặp màu chữ/nền, tỷ lệ tối thiểu 5,07:1; CSS giới hạn theo class Đi lại, có giảm chuyển động và không có chuyển động lặp vô hạn. `git diff --check` đã qua. Full build được chạy khi đóng gói.
- Không có công cụ trình duyệt được hỗ trợ trong phiên này: chưa kiểm tra trực tiếp bố cục, bàn phím hoặc cử chỉ trên Safari/iPhone. SSR không thay thế kiểm tra hiển thị thật. Không chạy máy chủ xem trước hay dùng ảnh dựng làm kiểm tra trình duyệt.

## Minh hoạ 3D

Tạo bằng công cụ imagegen tích hợp, nền trong suốt. Tham chiếu Ghi nhanh chỉ dùng để giữ phong cách và bảng màu. Các minh hoạ công cụ là SVG viết trong mã, không phải bản đồ điều hướng hoặc tín hiệu trạng thái.

- Tệp: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/transport-art/ready-to-go-v1.png`
- 1254 × 1254 px, RGBA, alpha 0–255, 1.503.552 byte.
- Prompt cuối:

```text
Use case: stylized-concept
Asset type: transparent decorative cover illustration for the Vietnamese mobile app Tôi Tự Lập, page Đi lại (getting around).
Primary request: A compact polished tactile 3D still life of a small modern unbranded step-through motor scooter parked on its stand, a yellow open-face riding helmet with a visible chin strap resting beside it, and a small lilac folded paper map tucked near the front wheel. No rider. Nothing in motion.
Input images: Image 1 is a STYLE AND PALETTE reference only. Match the clean ivory die-cut contour, refined soft matte 3D rendering, tactile surfaces and warm studio lighting; do not copy its notebook or pencil subject.
Composition: one centered cohesive cluster on a square canvas, entire scooter and both wheels visible, three-quarter side view with a clearly readable scooter silhouette at 150px. The scooter is the main object, with helmet and folded paper secondary. Generous transparent margin, a thin warm-white die-cut edge around the outer silhouette, soft local contact shadows. Actual transparent alpha outside, no floor plane, background or scenery.
Color palette: warm cream #fffdf7 scooter body, cobalt #345bdd seat and lower body accents, charcoal tyres and small mechanical details, yellow #ffd51e helmet, lilac #ddd1fc paper. Soft satin materials, sculpted professional GenZ aesthetic, avoid shiny toy plastic.
Text: none. No lettering, brands, numbers, plates with text, labels, map place names, checklist marks, status lights, UI controls, watermark or floating symbols. Avoid people, faces, buildings, road scenes, excessive mechanical detail, heavy black outline and photorealistic clutter. This is a decorative asset, not a UI mockup or navigational map.
```

