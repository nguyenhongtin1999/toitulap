# Health overview refinements — 18/10/2026 (Việt Nam)

Phạm vi: tám minh hoạ trong “Hôm nay, bạn cần gì?”, ba nút lối tắt, dải cấp cứu trên Tổng quan và thẻ phiếu. Giữ nguyên các phần còn lại của v306, gồm header, bố cục, BHYT, Góc chăm mình, widget và toàn bộ màn hình chi tiết.

- Thẻ công cụ giữ lưới hai cột, tên, mô tả và hành động. Hình mới dùng component riêng trên home; bìa và biểu tượng trong chi tiết giữ nguyên.
- Ghi nước / Phiếu khám / Đọc nhanh: nền kính, icon ngay ngắn, màu dịu, không xoay kể cả lúc hover / nhấn; giữ ba cột và các callback cũ.
- Dải “Cần cấp cứu? Đừng chờ tư vấn online” chỉ ẩn với view home. Khẩn cấp và các view khác giữ nguyên dải / số 115 / hành động. Lối vào Khẩn cấp trong thẻ và dock vẫn còn.
- Thẻ “Mang theo điều muốn hỏi” dùng lại markup, CSS, hình và hành động v303. Bỏ các override v306 của thẻ, đường xé, hai khuyết tròn và trạng thái hover / focus để CSS v303 áp dụng. Hàng BHYT giữ giao diện v306.

## Minh hoạ

Sáu hình tái sử dụng từ bộ 3D đã tạo bằng built-in image_gen trong commit 929f016a4c63ef086d08bcbfb3e8562c0a1bf364: daily (bình nước / khăn), visit (hồ sơ / ống nghe), online (điện thoại / sổ liên hệ), insurance (ví giấy tờ), medicine (hộp thuốc / tờ hướng dẫn), prevent (xà phòng / khăn). Hai hình learn và emergency được tạo mới bằng built-in image_gen qua skill imagegen; không dùng CLI/API fallback.

Chỉ chuyển định dạng và thu nhỏ về 384 × 384, giữ alpha; không sửa nội dung hình. Ảnh trang trí có alt rỗng, tải lazy, giải mã async. Các ảnh cũ vẫn giữ nguyên cho bìa / phiếu / bài đọc.

### Tệp tích hợp

- `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/health-art/daily-card-v4.webp`
- `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/health-art/visit-card-v4.webp`
- `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/health-art/online-card-v4.webp`
- `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/health-art/insurance-card-v4.webp`
- `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/health-art/medicine-card-v4.webp`
- `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/health-art/prevent-card-v4.webp`
- `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/health-art/emergency-card-v4.webp`
- `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/health-art/learn-card-v4.webp`

### Prompt mới chính xác

#### learn

Use case: stylized-concept. Asset type: isolated illustration for a small Health handbook app card in the Vietnamese Tôi Tự Lập app. Subject: one open ivory book with blank gently curved pages, a cobalt blue rounded cover, a lavender bookmark, and simple reading glasses resting beside it. Professional playful Gen Z soft 3D product illustration, tactile satin ceramic and translucent lavender details, same scale and visual clarity as a healthcare stationery collection. Compact centered square composition, large recognizable silhouette, generous transparent margins, soft studio lighting from upper left, subtle contact shadow. Palette ivory, lavender, deep cobalt, very small warm peach accent. No people, no medical instructions, no letters, numbers, labels, icons on the pages, no logo, no watermark. True transparent background.

#### emergency

Use case: stylized-concept. Asset type: isolated illustration for an emergency contacts app card in the Vietnamese Tôi Tự Lập app. Subject: a clearly recognizable warm coral red telephone handset resting on a compact ivory rounded telephone base, accompanied by one small coral first-aid pouch with a simple ivory heart emblem. Professional reassuring soft 3D product illustration, tactile satin ceramic and subtly translucent details, refined healthcare stationery collection. Compact centered square composition, objects large and readable at 78 pixels, generous transparent margins, soft studio lighting from upper left and subtle contact shadow. Palette ivory and warm coral red with a small lavender detail. Calm, serious, no cute character face, no siren or flashing lights, no white-cross-on-red symbol, no person, no text, no numbers, no logo, no watermark. True transparent background.

## Kiểm tra

61 kiểm tra đạt. Bộ Health có 86 lần dựng SSR/controller và 78 thao tác trên 9 view ở hai theme, ảnh theo từng công cụ, ẩn dải cấp cứu riêng trên home, điều hướng công cụ và ba lối tắt, phiếu và các panel. CSS có phạm vi riêng, biên dịch đích Safari 16 không cảnh báo. Các kiểm tra điều hướng, dialog, cử chỉ Back, Laundry và Shopping cũng đạt.

Kiểm tra nguồn so với v303 / v306 xác nhận nội dung, CSS gốc, header và các phần ngoài yêu cầu giữ nguyên. Tám ảnh mới tổng cộng 221.468 byte, đều 384 × 384 và có alpha. Build triển khai thực hiện qua native Sites workflow.

Môi trường không có control-browser nên chưa kiểm tra trực quan layout, cuộn, focus hoặc các hành động thiết bị trên iPhone / Safari. SSR và phân tích CSS không thay cho kiểm tra trực tiếp trên thiết bị.

