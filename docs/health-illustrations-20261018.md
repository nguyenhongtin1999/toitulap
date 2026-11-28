# Bộ minh hoạ Sức khoẻ — 18/10/2026

Dùng built-in image_gen qua kỹ năng imagegen. Tạo mới 14 ảnh riêng, nền trong suốt; chuyển sang WebP 512 × 512 để dùng trong ứng dụng. Không đổi nội dung y tế, bố cục, thao tác hoặc dữ liệu. Hai tệp ngoại lệ giữ nguyên từng byte.

## Hai ảnh giữ nguyên

- `public/health-art/care-your-way-v1.webp` — thẻ “Sức khoẻ của bạn”; SHA-256 `ab00616c0487d7a21490548c9f3b3831277f066e6297fccc1d94a1ff4f884c8b`.
- `public/health-art/quiet-night-v1.webp` — thẻ “Một nhịp ngủ dễ duy trì”; SHA-256 `83624c06d66da4c126be5a936ecc9fbe3c220bc5105bb4427d35ac6970ae28c1`.

## Tệp mới và nơi sử dụng

| Tệp | Chủ đề |
| --- | --- |
| `public/health-art/daily-studio-v5.webp` | Nhịp sống |
| `public/health-art/visit-studio-v5.webp` | Chuẩn bị đi khám |
| `public/health-art/online-studio-v5.webp` | Kênh hỗ trợ |
| `public/health-art/insurance-studio-v5.webp` | BHYT và giấy tờ |
| `public/health-art/medicine-studio-v5.webp` | Câu hỏi về thuốc |
| `public/health-art/prevent-studio-v5.webp` | Phòng bệnh |
| `public/health-art/emergency-studio-v5.webp` | Liên hệ khẩn cấp |
| `public/health-art/learn-studio-v5.webp` | Cẩm nang |
| `public/health-art/move-studio-v5.webp` | Vận động vừa sức |
| `public/health-art/food-studio-v5.webp` | Bữa ăn an toàn |
| `public/health-art/dengue-studio-v5.webp` | Phòng muỗi, sốt xuất huyết |
| `public/health-art/vaccine-studio-v5.webp` | Tiêm chủng |
| `public/health-art/privacy-studio-v5.webp` | Riêng tư sức khoẻ |
| `public/health-art/family-studio-v5.webp` | Đi khám cùng người thân |

Bản đồ ảnh ở `content/health-illustrations.ts` được dùng chung bởi thẻ tổng quan, bìa công cụ, phiếu đi khám, BHYT, bộ chuyển mục, tìm kiếm, thẻ bài và hộp bài đọc. Sáu chủ đề move, food, dengue, vaccine, privacy, family có hình riêng. Các bài khác sử dụng hình của nhóm công cụ tương ứng. Hai ảnh ngoại lệ không bị ghi đè.

## Bộ prompt chính xác

Mỗi prompt được ghép bằng đoạn phong cách chung dưới đây, tiếp theo chuỗi ` Subject: `, rồi nội dung chủ thể riêng. Tất cả lệnh dùng `transparent_background: true`; không đưa ảnh gốc vào lệnh sinh ảnh mới.

### Phong cách chung

```text
Use case: stylized-concept. Asset type: one isolated square illustration for the Vietnamese Tôi Tự Lập Health mobile app, readable at 60–145 pixels. Create a premium original 3D editorial still-life: smooth satin clay, polished frosted acrylic details, tactile rounded forms, crisp carefully modelled edges, bright clean studio lighting from upper left, restrained soft contact shadow. Visually cohesive with glossy coral, lavender, mint and lemon Health branding, with vivid cobalt and sky-blue accents. Subject large and centered, occupying about 80% of the square, complete objects fully visible and 8–10% transparent margins. Two or three meaningful objects at most. Transparent background with real alpha, no scenery, no floor plane, no background card, no coloured square, no text, no letters, no digits, no logo, no watermark, no medical claims or data. No noise or grain, no flat SVG look, no glassy unreadable low-contrast objects, no oversized toy proportions. 
```

### daily

```text
A fresh aqua reusable water bottle with a white lid, a soft peach folded hand towel and a single bright mandarin orange, a tidy everyday self-care kit.
```

### visit

```text
An open lavender document folder holding two clean ivory appointment question cards, a cobalt blue pen and a neatly coiled blue stethoscope with a polished silver chestpiece; a clear clinic preparation kit.
```

### online

```text
An upright lavender smartphone on a small ivory stand, a large translucent aqua speech bubble and one ivory contact card tucked behind; a trustworthy communication channel, no doctor portrait, no live consultation interface.
```

### insurance

```text
A cobalt blue and translucent lavender card wallet holding two blank ivory health-insurance-sized cards, one small embossed shield on the wallet, clean Vietnamese daily-life document storage; no checkmark, no official identity design, no chip, no logo.
```

### medicine

```text
One small amber glass medicine bottle with a closed white safety cap and a plain ivory label, one sealed silver blister pack with six modest neutral tablets and a small ivory question card. Serious, tidy, realistic pharmaceutical stationery, not candy-like, no dosage instructions, no pill names.
```

### prevent

```text
A mint green soap dispenser with a white pump, an ivory protective shield with a simple lavender leaf relief and a folded pale blue hand towel; everyday hygiene and prevention, calm and practical, no checkmark or guarantee.
```

### emergency

```text
A clearly recognizable coral-red telephone handset resting on a compact ivory rounded telephone base with three unmarked soft buttons and a small coral contact notebook. A clear calm emergency-contact illustration, no siren, no flashing lights, no medical cross, no emergency numbers inside the image.
```

### learn

```text
An open ivory handbook with gently curved blank pages and a vivid cobalt blue rounded cover, lavender ribbon bookmark and mint-framed reading glasses beside it; thoughtful accessible reading.
```

### move

```text
A pair of clean sky-blue and ivory everyday walking trainers beside a small lavender rolled exercise band; modest accessible movement in daily life, not professional sports.
```

### food

```text
A compact ivory meal box with mint rounded edges holding clearly separated cooked rice and colourful cooked vegetables, a small closed glass food container and simple dark blue chopsticks resting alongside; safe simple meals in a Vietnamese rented room, no raw meat.
```

### dengue

```text
A small cobalt window frame with a visibly fine mint mosquito mesh, a neatly covered ivory water container and one small recognizable dark mosquito outside the mesh. Clear calm mosquito prevention, practical Vietnamese daily-life context, no blood, no skin, no scary giant insect, no guarantee badge.
```

### vaccine

```text
A lavender personal immunization record booklet open to blank ivory pages, one small sealed vaccine vial with a blue cap and a capped medical syringe with its needle completely covered. Clean accurate medical equipment shown as still-life only, no injection action, no dose marks, no brand, no instruction.
```

### privacy

```text
An ivory and lavender smartphone beside a closed mint medical-record folder secured by a small cobalt padlock, simple readable silhouette for personal health privacy, no fingerprint or official government logo, no readable screen.
```

### family

```text
Two tasteful soft-3D adult figures with East Asian features, a young Vietnamese adult in a cobalt blue shirt gently accompanying an older adult in a warm peach shirt, standing together beside a compact lavender appointment folder; respectful realistic proportions, reassuring and mature, no chibi, no cartoon grin, no infant.
```

## Xác minh

14 ảnh WebP, mỗi ảnh 512 × 512 và có alpha thật; tổng 703,434 byte (~687 KiB). Đã đối chiếu SHA-256 hai ảnh ngoại lệ: giữ nguyên từng byte. Mười ảnh cũ không còn được sử dụng đã được loại khỏi gói ứng dụng. 13 kiểm tra Health đạt, gồm 86 lần dựng SSR/controller và 78 thao tác ở 9 view, các panel và mọi bài đọc trong Sáng/Tối. Các tham chiếu ảnh cũ được kiểm tra vắng mặt; ảnh mới có mặt trên thẻ và hộp bài đọc. Giữ nguyên nội dung y tế, dữ liệu, callback, cấu trúc trang và các thành phần ngoài phạm vi minh hoạ. Bản dựng và gói xuất bản được kiểm tra riêng trước khi triển khai. Không có control-browser trong môi trường này nên không xác nhận bố cục, cuộn, focus hoặc thao tác thiết bị qua iPhone/Safari thật.

